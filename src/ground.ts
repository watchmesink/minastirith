import * as THREE from 'three';
import { belowTombs, nearShoulder, Talus } from './talus';
import { CartTrack, trackOffset, rutHeight, wear } from './track';
export { trackOffset } from './track';
import { course, nearBrook, streamLevel } from './streams';
import { GroundFrustum } from './renderer/ground-view';
import { Pasture } from './pasture';
import { Ithilien } from './ithilien';
import { flora, woodlandPlant, type Plant } from './glade';
import { StoneContact } from './stone-contact';
import { winterGrass, fellShelter, fellCushion } from './fell';
import { highPath } from './ascent';
import { fellGrass, floweringHerbs, meadowGrass, riverSedge, shortGrass } from './herbs';
import { eastRoadZ, northRoadX, harbourRoadZ, ridingWidth, southRoadEnd, riverCentre, riverScale } from './geography';
import type { Materials } from './materials';
import type { Quality, SceneManifest } from './types';

/** Index actual rendered triangles, including the river's overlapping
 * gravel banks and the fine/coarse seam. Use the highest surface at a
 * sample and keep the lookup independent of exporter vertex order. */
export class GroundIndex {
  private layers: GroundLayer[]=[];
  private blocks=new Map<number,GroundLayer[]>();
  private water: GroundLayer[]=[];
  private yards=new Map<number,{x:number;z:number;c:number;s:number}[]>();

  constructor(farms:SceneManifest['farmyards']=[]){
    for(const {position:[x,,z],yaw} of farms){
      const yard={x,z,c:Math.cos(yaw),s:Math.sin(yaw)};
      for(let i=Math.floor((x-26)/64);i<=Math.floor((x+26)/64);i++)
      for(let j=Math.floor((z-26)/64);j<=Math.floor((z+26)/64);j++){
        const key=i+65536*j;
        const list=this.yards.get(key)??[];
        list.push(yard);
        this.yards.set(key,list);
      }
    }
  }

  /** Planted tufts spread around the root. The larger distant clusters
   * need more clearance from the paved thresholds. */
  occupied(x:number,z:number,h:number,pad:number):boolean{
    if(highPath(x,z,pad))return true;
    // The street and paved burial courts extend west of the circular
    // city exclusion. Scatter on the rock below them can still be seen.
    if(x>=-425-pad&&x<=-257+pad&&Math.abs(z)<=31+pad&&h>146-pad)return true;
    const yards=this.yards.get(Math.floor(x/64)+65536*Math.floor(z/64));
    if(yards)for(const a of yards){
      const dx=x-a.x,dz=z-a.z;
      if(Math.abs(dx*a.c-dz*a.s)<14.08+pad&&Math.abs(dx*a.s+dz*a.c)<13.14+pad)return true;
    }
    for(const layer of this.water)if(layer.elevation(x,z,-Infinity)>h-.018)return true;
    return false;
  }
  nearby(point:THREE.Vector3,distance:number):boolean{
    return this.layers.some(surface=>surface.nearby(point,distance));
  }
  add(root:THREE.Object3D,material='MT_terrain'):void{
    root.updateWorldMatrix(true,true);
    root.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      if(material==='MT_terrain'&&node.material.name==='MT_rill')
        this.water.push(new GroundLayer(node.geometry,node.matrixWorld));
      if(node.material.name!==material)return;
      const layer=new GroundLayer(node.geometry,node.matrixWorld),{min,max}=layer.box;
      this.layers.push(layer);
      // Limit the broad phase to the index ranges crossing a 256 m
      // square. Terrain, waterline and a road can share the same cell.
      for(let i=Math.floor(min.x/256);i<=Math.floor(max.x/256);i++)
      for(let j=Math.floor(min.z/256);j<=Math.floor(max.z/256);j++){
        const key=i+65536*j;
        let list=this.blocks.get(key);
        if(!list)this.blocks.set(key,list=[]);
        list.push(layer);
      }
    });
  }
  elevation(x:number,z:number,normal?:THREE.Vector3):number{
    let y=-Infinity;
    const list=this.blocks.get(Math.floor(x/256)+65536*Math.floor(z/256));
    if(list)for(let i=0;i<list.length;i++)y=list[i].elevation(x,z,y,normal);
    return y;
  }
}

class GroundLayer {
  // Each bin is one contiguous range of triangle numbers. Large, sparse
  // patches share a bin across several cells but retain exact cell bounds.
  private readonly starts:Uint32Array;
  private readonly ids:Uint16Array|Uint32Array;
  private readonly bounds?:Uint16Array|Uint32Array;
  private readonly xMin:number;
  private readonly zMin:number;
  private readonly columns:number;
  private readonly group:number;
  private triangles:Float32Array;
  private cell:number;
  readonly box:THREE.Box3;
  constructor(geometry:THREE.BufferGeometry,matrix:THREE.Matrix4,minCell=1){
    const p=geometry.getAttribute('position'),index=geometry.index;
    const n=(index?.count??p.count)/3;
    const a=new THREE.Vector3(),b=a.clone(),c=a.clone();
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    this.box=geometry.boundingBox!.clone().applyMatrix4(matrix);
    const span=this.box.getSize(a);
    // In the weathered part of the spur a 16 m square can contain
    // several thousand short edges. Match the bins to local density.
    const fine=Math.sqrt(13*span.x*span.z/Math.max(1,n));
    this.cell=span.x>16000?128:span.z>16000?42:THREE.MathUtils.clamp(fine,minCell,16);
    this.xMin=Math.floor(this.box.min.x/this.cell);
    this.zMin=Math.floor(this.box.min.z/this.cell);
    const width=n?Math.floor(this.box.max.x/this.cell)-this.xMin+1:0;
    const height=n?Math.floor(this.box.max.z/this.cell)-this.zMin+1:0;
    // The distant slopes have facets hundreds of metres across. Bound the
    // size of their directory without changing near-field bin membership.
    const group=this.group=Math.max(1,Math.ceil(Math.sqrt(width*height/Math.max(1,2*n))));
    const columns=this.columns=Math.ceil(width/group);
    const starts=this.starts=new Uint32Array(columns*Math.ceil(height/group)+1);
    const CellIndex=Math.max(width,height)<=65536?Uint16Array:Uint32Array;
    const bounds=new CellIndex(n*4);
    if(group>1)this.bounds=bounds;
    const get=(out:THREE.Vector3,i:number)=>out.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(matrix);
    const data=this.triangles=new Float32Array(n*10);
    for(let k=0;k<n;k++){
      get(a,k*3);get(b,k*3+1);get(c,k*3+2);
      // A transformed GLB box can round a boundary vertex to the next cell.
      const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)/this.cell)-this.xMin);
      const x1=Math.min(width-1,Math.floor(Math.max(a.x,b.x,c.x)/this.cell)-this.xMin);
      const z0=Math.max(0,Math.floor(Math.min(a.z,b.z,c.z)/this.cell)-this.zMin);
      const z1=Math.min(height-1,Math.floor(Math.max(a.z,b.z,c.z)/this.cell)-this.zMin);
      if(x0>x1||z0>z1)continue;
      b.sub(a);c.sub(a);
      const det=b.x*c.z-c.x*b.z;
      if(Math.abs(det)<1e-6)continue;
      const id=k*10;
      a.toArray(data,id);b.toArray(data,id+3);c.toArray(data,id+6);
      data[id+9]=1/det;
      const f=4*k;
      bounds[f]=x0;bounds[f+1]=x1;bounds[f+2]=z0;bounds[f+3]=z1;
      for(let z=Math.floor(z0/group);z<=Math.floor(z1/group);z++)
        for(let x=Math.floor(x0/group);x<=Math.floor(x1/group);x++)starts[z*columns+x]++;
    }
    // Prefix sums initially point just past each bin. Fill backwards so
    // ties on a shared edge keep the first face (and its surface normal).
    let count=0;
    for(let j=0;j<starts.length;j++){
      count+=starts[j];
      starts[j]=count;
    }
    const ids=this.ids=n<=65536?new Uint16Array(count):new Uint32Array(count);
    for(let k=n-1;k>=0;k--){
      if(data[k*10+9]===0)continue;
      const f=4*k;
      const x0=Math.floor(bounds[f]/group),x1=Math.floor(bounds[f+1]/group);
      const z0=Math.floor(bounds[f+2]/group),z1=Math.floor(bounds[f+3]/group);
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)ids[--starts[z*columns+x]]=k;
    }
  }
  nearby(point:THREE.Vector3,distance:number):boolean{
    return this.box.distanceToPoint(point)<distance;
  }
  elevation(x:number,z:number,h:number,normal?:THREE.Vector3):number {
    const box=this.box;
    if(x<box.min.x||x>box.max.x||z<box.min.z||z>box.max.z)return h;
    const ix=Math.floor(x/this.cell)-this.xMin,iz=Math.floor(z/this.cell)-this.zMin;
    const bin=Math.floor(iz/this.group)*this.columns+Math.floor(ix/this.group);
    const data=this.triangles,bounds=this.bounds,end=this.starts[bin+1];
    for(let k=this.starts[bin];k<end;k++){
      const face=this.ids[k];
      if(bounds){
        const f=face*4;
        if(ix<bounds[f]||ix>bounds[f+1]||iz<bounds[f+2]||iz>bounds[f+3])continue;
      }
      const i=face*10;
      const dx=x-data[i],dz=z-data[i+2],inv=data[i+9];
      const u=(dx*data[i+8]-dz*data[i+6])*inv;
      if(u<-.00002||u>1.00002)continue;
      const v=(dz*data[i+3]-dx*data[i+5])*inv;
      if(v<-.00002||u+v>1.00002)continue;
      const y=data[i+1]+u*data[i+4]+v*data[i+7];
      if(y<=h)continue;
      h=y;
      // The two barycentric derivatives give the exact slope of the
      // exposed triangle, including at a seam or above a buried surface.
      normal?.set((data[i+5]*data[i+7]-data[i+4]*data[i+8])*inv,1,
        (data[i+6]*data[i+4]-data[i+3]*data[i+7])*inv).normalize();
    }
    return h;
  }
}

function clump(bush=false):THREE.BufferGeometry {
  const geometry=new THREE.BufferGeometry();
  const p:number[]=[],uv:number[]=[],colors:number[]=[],idx:number[]=[];
  let seed=734;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const count=bush?8:3;
  for(let i=0;i<count;i++){
    const a=i*2.3999;
    const dx=Math.cos(a),dz=Math.sin(a),w=bush?.54:.62,r=bush?.32:.116;
    const b=p.length/3;
    const tint=.73+rand()*.36;
    for(const y of [0,1])for(const side of [-1,1]){
      const offset=(y===0?.06:r);
      p.push(dx*w*side+dz*offset,y===0?-.12:(bush?.75+rand()*.48:.37+rand()*.25),dz*w*side-dx*offset);
      uv.push((bush?0:.5)+(side>0?.493:.007),bush?(y?.49:.008):(y?.234:.009));
      const gain=(y===0?.21:1.32)*tint;
      colors.push(gain*(bush?.69:1.14),gain,gain*(bush?.71:.87));
    }
    idx.push(b,b+1,b+2,b+2,b+1,b+3);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  if(uv.length)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(idx);geometry.computeVertexNormals();
  return geometry;
}

function shingle():THREE.BufferGeometry {
  const g=new THREE.IcosahedronGeometry(1,0);
  const p=g.getAttribute('position'),tints=[];
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const noise=.95+.22*Math.sin(32*x+2.17*y+4.15*z);
    p.setXYZ(j,x*noise+.27*y,y*(.52+.12*z),z*noise*.73);
    const t=.67+Math.max(0.,y)*.53;
    tints.push(t,t,t);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  g.computeVertexNormals();
  return g;
}

class Scatter {
  readonly mesh:THREE.InstancedMesh;
  private color=new THREE.Color();
  private transform=new THREE.Matrix4();
  private up=new THREE.Vector3(0,1,0);
  private scale=new THREE.Vector3();
  private spin=new THREE.Quaternion();
  private align=new THREE.Quaternion();
  constructor(geometry:THREE.BufferGeometry,material:THREE.Material,private limit:number,private shared=false) {
    this.mesh=new THREE.InstancedMesh(geometry,material,limit);
    this.mesh.name='Pelennor · '+material.name;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0,this.color);
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled=false;
    this.mesh.receiveShadow=true;
    this.mesh.layers.enable(2);
    if(material.name==='MT_tufts'||material.name==='MT_bushes')this.mesh.layers.enable(4);
    if(['MT_shingle','MT_blades','MT_moss','MT_boulder'].includes(material.name))this.mesh.layers.enable(1);
    this.mesh.count=0;
  }
  add(x:number,y:number,z:number,r:number,h:number,rot:number,warm:number,light:number){
    const m=this.mesh;
    if(m.count>=this.limit)return;
    const t=m.count*16,a=m.instanceMatrix.array;
    const s=r*Math.sin(rot),c=r*Math.cos(rot);
    // A gravel slot may have carried a fully tilted stone last frame.
    a[t+1]=a[t+4]=a[t+6]=a[t+9]=0;
    a[t]=c;a[t+2]=s;a[t+5]=h;a[t+8]=-s;a[t+10]=c;
    a[t+12]=x;a[t+13]=y;a[t+14]=z;a[t+15]=1;
    this.color.setRGB(light*(.74+warm*.51),light*(1.03-warm*.12),light*(1.055-warm*.26));
    m.setColorAt(m.count++,this.color);
  }
  stone(x:number,y:number,z:number,r:number,h:number,rot:number,face:THREE.Vector3,tint:number){
    const m=this.mesh;
    if(m.count>=this.limit)return;
    this.spin.setFromAxisAngle(this.up,rot);
    this.align.setFromUnitVectors(this.up,face).multiply(this.spin);
    this.transform.makeRotationFromQuaternion(this.align).scale(this.scale.set(r,h,r)).setPosition(x,y,z);
    m.setMatrixAt(m.count,this.transform);
    m.setColorAt(m.count++,this.color.setRGB(tint,tint,tint));
  }
  upload(){
    const m=this.mesh;
    m.visible=m.count>0;
    for(const attr of [m.instanceMatrix,m.instanceColor!]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  dispose(){if(!this.shared)this.mesh.geometry.dispose();this.mesh.dispose();}
}

/** Fixed world-space seeds. Only populate tiles close enough for grass to
 * resolve. Each ring has its own density and fades before its last tile. */
export class GroundCover {
  readonly group=new THREE.Group();
  readonly ground:GroundIndex;
  woodland=0;
  readonly lawns=new GroundIndex();
  private paving=new GroundIndex();
  private flowers:Record<Plant,Scatter>;
  private herbs:Scatter;
  private sedges:Scatter;
  private alpine:Scatter;
  private fescue:Scatter;
  private cushion:Scatter;
  private sward:Scatter;
  private turf:Scatter;
  private eye=new GroundFrustum();
  private pasture:Pasture;
  private woods:Ithilien;
  private road:CartTrack;
  private talus:Talus;
  private lastGarden=false;
  private firstMeadow=true;
  private firstPatch=true;
  private bands:Scatter[];
  private stones:Scatter[]=[];
  private contact=new StoneContact(g=>new GroundLayer(g,new THREE.Matrix4(),.046));
  private cliffs:THREE.Object3D[]=[];
  private normal=new THREE.Vector3();
  private lastX=Infinity;
  private lastZ=Infinity;
  private lod?:Quality;
  constructor(scene:THREE.Scene,materials:Materials,terrain:THREE.Object3D[],landmarks?:THREE.Object3D,farms?:SceneManifest['farmyards'],occupied?:(x:number,z:number)=>boolean){
    this.ground=new GroundIndex(farms);
    this.woods=new Ithilien(scene,materials.texture('ithilien'),this.ground,occupied);
    this.bands=[
      new Scatter(clump(false),materials.get('tufts'),21600),
      new Scatter(meadowGrass(),materials.get('blades'),5200),
      new Scatter(clump(true),materials.get('bushes'),1800),
      new Scatter(shingle(),materials.get('shingle'),8100),
    ];
    this.sward=new Scatter(shortGrass(),materials.get('blades'),2120);
    this.sward.mesh.name='Court of the Fountain · short grass';
    this.sedges=new Scatter(riverSedge(),materials.get('herbs'),560);
    this.sedges.mesh.name='Anduin · sedge';
    this.alpine=new Scatter(fellGrass(),materials.get('herbs'),536);
    this.alpine.mesh.name='Mindolluin · fell grass';
    this.alpine.mesh.layers.enable(1);
    this.fescue=new Scatter(winterGrass(),materials.get('fescue'),6144);
    this.fescue.mesh.name='Mindolluin · fescue';
    this.fescue.mesh.layers.enable(1);
    this.cushion=new Scatter(fellCushion(),materials.get('fescue'),712);
    this.cushion.mesh.name='Mindolluin · rock garden';
    this.cushion.mesh.layers.enable(1);
    this.group.add(this.fescue.mesh,this.cushion.mesh);
    this.eye.add(this.cushion.mesh);
    this.eye.add(this.fescue.mesh);
    this.flowers=Object.fromEntries(flora.map(kind=>{
      const band=new Scatter(woodlandPlant(kind),materials.get('herbs'),kind==='sage'||kind==='asphodel'?420:850);
      band.mesh.name='Ithilien · '+kind;
      if(kind!=='litter')band.mesh.layers.enable(1);
      this.group.add(band.mesh);
      this.eye.add(band.mesh);
      return [kind,band];
    })) as Record<Plant,Scatter>;
    this.herbs=new Scatter(floweringHerbs(),materials.get('herbs'),820);
    this.turf=new Scatter(clump(false),materials.get('pasture'),46080);
    this.pasture=new Pasture(this.ground,this.turf);
    this.talus=new Talus(this.ground,materials.get('mountain'));
    scene.add(this.talus.mesh);
    this.road=new CartTrack(this.ground,materials.get('terrain'));
    this.group.add(this.turf.mesh,this.road.group);
    this.group.add(this.herbs.mesh,this.sedges.mesh,this.alpine.mesh,this.sward.mesh);
    if(landmarks)this.lawns.add(landmarks,'MT_garden');
    for(const surface of terrain){
      this.ground.add(surface);
      this.paving.add(surface,'MT_paving');
      // The overhanging surfaces are separate from the smooth terrain.
      // Defer their contact index until we fly up the mountain.
      for(const root of surface.children)if(root.name==='Exposed_strata_of_Mindolluin')this.cliffs.push(root);
    }
    for(const band of this.bands)this.group.add(band.mesh);
    for(const band of [this.bands[1],this.herbs,this.sward,this.alpine,this.sedges])this.eye.add(band.mesh);
    scene.add(this.group);
    this.group.visible=false;
  }
  refine(library:THREE.Object3D):void{
    if(this.bands.length>4)return;
    this.woods.refine(library);
    for(const [key,count] of [['fern',512],['hedge',480],['grass',1370]] as const){
      const prototype=library.getObjectByName(key);
      if(!(prototype instanceof THREE.Mesh))throw Error('Missing woodland mesh '+key);
      const band=new Scatter(prototype.geometry,prototype.material,count,true);
      this.bands.push(band);this.group.add(band.mesh);this.eye.add(band.mesh);
    }
    for(const name of ['moss_0','moss_2','moss_3','boulder_0']){
      const scan=library.getObjectByName(name);
      if(!(scan instanceof THREE.Mesh))throw Error('Missing stone '+name);
      const stone=new Scatter(scan.geometry,scan.material,224,true);
      this.stones.push(stone);this.group.add(stone.mesh);this.eye.add(stone.mesh);
    }
    this.lod=undefined;
  }
  update(camera:THREE.Camera,quality:Quality):void{
    const pos=camera.position;
    if(this.cliffs.length&&(nearShoulder(pos)||pos.x< -349&&pos.x> -2600&&pos.z> -1980&&pos.z<1380&&pos.y<1660)){
      for(const layer of this.cliffs)this.ground.add(layer,'MT_rock');
      this.cliffs.length=0;
    }
    this.talus.update(pos,quality);
    this.woods.update(pos,quality);
    const cx=Math.round(pos.x/4)*4,cz=Math.round(pos.z/4)*4;
    const central=Math.hypot(cx,cz)<303;
    const here=central?-Infinity:this.ground.elevation(pos.x,pos.z);
    const altitude=pos.y-here;
    const garden=this.lawns.nearby(pos,38);
    const visible=garden||!central&&altitude<49&&altitude> -3&&here<1460;
    this.group.visible=visible;
    // The survey fades naturally from a gap between the trees to a
    // dense wood. No old shadow projection follows the camera into town.
    const overhead=visible&&quality!=='low'&&!garden?this.woods.shade(pos.x,pos.z):-1;
    this.woodland=overhead>0?THREE.MathUtils.smoothstep(overhead,0,.12)*
      (.54+.46*overhead)*(1-THREE.MathUtils.smoothstep(altitude,5.,24.)):0;
    if(visible){this.pasture.update(pos,quality,!garden);this.road.update(pos,quality);}
    else if(altitude>=49&&altitude<137&&here<1460){
      this.road.update(pos,quality,true);
      // The first meadow needs to pack many thousands of matrices.
      // Split that work from the first draw in the water and sun views.
      // A teleport still assembles the entire patch on its first frame.
      if(this.firstMeadow&&altitude<73){
        this.pasture.update(pos,quality,true);this.firstMeadow=false;
      }else this.pasture.prepare(pos,quality);
    }
    if(!visible){
      if(!this.firstPatch||altitude<73||altitude>=88||here>=1460)return;
      this.firstPatch=false;
    }else if(!garden)this.firstMeadow=this.firstPatch=false;
    if(this.lastX===cx&&this.lastZ===cz&&quality===this.lod&&this.lastGarden===garden){
      this.eye.update(camera,false);return;
    }
    // A hidden patch may precede the last segment of the cart track.
    // Always refit its gravel and plant bounds when the ground appears.
    this.lastX=visible?cx:Infinity;this.lastZ=cz;this.lod=quality;
    const [tufts,blades,bushes,rocks,fern,hedge,grass]=this.bands;
    for(const kind of flora)this.flowers[kind].mesh.count=0;
    for(const b of this.bands)b.mesh.count=0;
    for(const b of this.stones)b.mesh.count=0;
    this.herbs.mesh.count=0;this.sedges.mesh.count=0;this.alpine.mesh.count=0;this.fescue.mesh.count=0;this.cushion.mesh.count=0;this.sward.mesh.count=0;
    this.lastGarden=garden;
    if(!garden)this.road.gravel(cx,cz,rocks.add.bind(rocks));
    const density=quality==='low'?.36:quality==='high'?1:.75;
    // 4 m tiles. A sparse outer ring, dense tufts inside it and a core
    // of curved blades. A new tile never changes seeds in a retained tile.
    for(let j=-16;j<=16;j++)for(let i=-16;i<=16;i++){
      const d2=i*i+j*j;
      if(d2>(garden?112:256))continue;
      const tx=cx+i*4,tz=cz+j*4;
      const stream=garden?undefined:nearBrook(tx,tz);
      const shade=garden?-1:this.woods.shade(tx,tz);
      let seed=Math.imul(tx+19,0x51a078a3)^Math.imul(tz-23,0x3510a34f);
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      const count=Math.ceil(density*(d2<16?127:d2<56?50:15));
      for(let k=0;k<count;k++){
        const x=tx+4*rnd()-2,z=tz+4*rnd()-2;
        const a=rnd(),b=rnd(),c=rnd(),e=rnd(),roll=b*6.283185;
        if(garden){
          // Project only onto exported lawns. A stone parapet, the
          // circular path and the upper bowl cannot seed grass.
          const y=this.lawns.elevation(x,z);
          if(!Number.isFinite(y))continue;
          const wards=y>170&&y<181;
          const patch=.5+.32*Math.sin(x*1.01+z*.77)+.18*Math.cos(z*1.68-x*.64);
          if(y>210){
            // The court is cut low. Keep even the outer blades off the
            // path and away from the inner lip. In the distance the
            // matching texture alone represents this part of the lawn.
            if(d2>=16||Math.hypot((x-38.5)/11.42,z/8.39)>.976)continue;
            const r=Math.hypot(x-42,z);
            if(r<3.35||Math.hypot(x-36,z)<.82)continue;
            const size=.78+.34*e;
            this.sward.add(x,y-.001,z,size,.55+.63*patch+.27*a,roll,c*.37,.73+.32*b+.18*patch);
            continue;
          }
          const h=(.083+.14*patch+.13*a)*(wards?1.35:.65);
          if(k<36)tufts.add(x,y-.002,z,.31+e*.27,h,roll,c*.47,.46+patch*.43);
          if(d2<12&&k>20)blades.add(x,y-.006,z,.5,h*.98,roll,e*.53,.79+c*.38);
          if(!wards)continue;
          if(quality!=='low'&&d2<54&&k<38&&patch>.42&&a<.53){
            const size=.42+.63*e;
            this.herbs.add(x,y,z,size,size,roll,c*.59,.68+b*.45);
          }
          if(fern&&a<.109&&k<22&&d2<51){
            fern.add(x,y-.03,z,.35+e*.28,.33+c*.31,roll,.17,.82);
          }
          if(hedge&&a>.953&&k<12&&d2<58&&patch>.56)
            hedge.add(x,y-.02,z,.38+b*.4,.39+c*.62,roll,e*.4,.72);
          continue;
        }
        const r=x*x+z*z;
        if(r<319*319||x>298&&x<371&&Math.abs(z)<29||Math.abs(x-1099)<23&&Math.abs(z+18)<17)continue;
        const road=x>316&&x<22700?Math.abs(z-eastRoadZ(x)):1e4;
        const lane=x-northRoadX(z);
        // Broken stone collects below the raised edge course, between
        // wheel paths and where the sloping bank meets the pavement. Use
        // the actual deck height, also on the arched stream crossings.
        if(quality!=='low'&&road<7.01&&x>370&&d2<63){
          const drift=.53+.27*Math.sin(x*1.436-z*.967)+.2*Math.cos(.581*x+.933*z);
          const edge=Math.abs(road-6.46);
          const gutter=1-THREE.MathUtils.smoothstep(edge,.07,.53);
          if(a<.018+.64*gutter*(.2+.8*drift)&&road<6.56){
            const h=this.paving.elevation(x,z,this.normal);
            if(Number.isFinite(h)&&this.normal.y>.84){
              const radius=(.008+.033*e*e)*(.61+gutter*.64);
              rocks.stone(x,h-.002,z,radius,radius*(.54+.62*c),roll,this.normal,.86+1.23*b);
            }
          }
        }
        if(road<7.153||Math.abs(lane)<5.5||Math.abs(z-harbourRoadZ(x))<4.9)continue;
        const ride=z>26&&z<southRoadEnd&&lane>5&&lane<5.1+ridingWidth;
        if(ride&&(k>10||Math.abs(Math.abs(lane-5-.5*ridingWidth)-1.59)<.87))continue;
        const track=x>375&&x<1520?Math.abs(trackOffset(x,z)):200;
        const brook=stream&&Math.abs(z-course(stream,x))<stream.width+5.2;
        const bank=brook||Math.abs(x-riverCentre(z))<348*riverScale(z);
        const face=this.normal;
        const y=this.ground.elevation(x,z,face)+(track<2.61&&quality!=='low'?rutHeight(x,trackOffset(x,z)):0);
        if(!Number.isFinite(y)||y< -4.81||y>1510||this.ground.occupied(x,z,y,.55))continue;
        const shingle=brook&&stream?y<streamLevel(stream,x)+.192:bank&&y< -3.51;
        const roadEdge=Math.abs(lane)<7.8||ride||road<9.7||Math.abs(z-harbourRoadZ(x))<7.;
        const verge=road<7.69+e*1.41;
        const sparse=track<1.12+a*.95||verge;
        // The wooded east bank rises well above the western fields. A
        // common 58 m limit would turn its low glades into mountain scree.
        const forest=shade>=0&&y>-.3&&y<720&&face.y>=.835&&!bank&&!roadEdge&&!sparse;
        const alpine=(!forest&&y>58)||face.y<.835;
        let sward=1;
        if(forest){
          // Broad, darker brakes give way to pools of colour only a
          // metre or two across. Evaluate at the root, never the camera.
          const shrub=.5+.233*Math.sin(x*.32+.268*z)+.187*Math.sin(z*.63-x*.251)+.08*Math.sin(z*1.73+.97*x);
          const light=.5+.267*Math.sin(x*.29-.654*z)+.172*Math.cos(z*.37+.81*x)+.061*Math.sin(z*2.08-x*1.54);
          const flowers=.5+.242*Math.sin(x*1.43+.921*z)+.161*Math.cos(z*1.67-.79*x)+.097*Math.sin(x*3.48-z*.683);
          const open=1.-shade;
          sward=.28+.38*light+.39*shrub+.108*open;
          // Mossy outcrops are small islands amongst the plants.
          if(k<4&&d2<63&&this.stones.length&&shrub>.62&&a<(shrub-.607)*1.44){
            const r=(.184+1.91*e*e)*(.38+shrub*.7);
            const t=this.stones[Math.floor(c*3)];
            t.stone(x,y-.067*r,z,r,(.39+.72*b)*r,roll,face,1.08+e*.72);
          }
          if(quality!=='low'&&d2<57&&k<34){
            const size=.68+.69*e;
            const patch=flowers+.18*open-.08*shrub;
            let plant:Scatter|undefined;
            if(a<.089+.18*shade&&b>.45&&d2<20)plant=this.flowers.litter;
            else if(patch>.61&&c<.31&&light>.36)
              plant=light+.16*shade>.725?this.flowers.primrose:this.flowers.anemone;
            else if(patch>.49&&c>.771&&b<.76&&light+open*.34>.84)
              plant=shrub>.5?this.flowers.sage:this.flowers.asphodel;
            if(plant){
              const flat=plant===this.flowers.litter;
              const gain=flat?.67+e*.95:.65+.54*b+.26*light;
              plant.stone(x,y+(flat?.001:-.002),z,size,size*(.85+.36*c),roll,face,gain);
            }
          }
          // Recruits occur in thickets, particularly beneath older trees.
          if(k<7&&d2<87&&shrub+.19*shade>.664&&a<.138+.22*shade){
            const r=(.6+1.94*e)*(.63+.67*shrub);
            const smallTree=quality!=='low'&&hedge&&d2<56?hedge:bushes;
            smallTree.add(x,y-.064,z,r,r*(.58+.74*c),roll,.08+.42*b,.49+.41*light);
          }
          if(k<24&&d2<54&&quality!=='low'&&fern&&c<.1&&light+.24*shade>.53){
            const r=.52+1.38*e;
            fern.stone(x,y-.02,z,r,r*(.72+.57*a),roll,face,.63+.43*b);
          }
        }
        if(shingle&&!brook&&d2<55&&k<18&&!roadEdge&&quality!=='low'){
          const marsh=.57*Math.cos(.71*x+.46*z)+.29*Math.cos(.53*x-.4*z)+.19*Math.sin(x*2.83-z*1.03);
          if(marsh>.29&&a<.64&&y< -3.94){
            const size=.63+.59*c;
            this.sedges.add(x,y-.013,z,size,size*(.49+.95*e),roll,b*.58,.77+.51*a);
          }
        }
        if(shingle&&!brook&&d2<63&&k>=15&&quality!=='low'){
          const wash=THREE.MathUtils.smoothstep(-y,3.75,4.68);
          const bar=.52+.27*Math.sin(.73*x-.42*z)+.21*Math.cos(.36*x+.57*z);
          if(c<.16+bar*.71+wash*.21){
            const radius=(.031+.109*e*e+.11*a**5)*(.7+.5*bar);
            rocks.stone(x,y-.008,z,radius,radius*(.56+c*.64),roll,face,1.04+b*1.4);
          }
        }
        // Large plates break up the near silhouette of the scarp.
        // Embed each plate along the normal of its own terrain triangle.
        const shoulder=belowTombs(x,y,z);
        const scarp=(y>87&&x< -485||shoulder)&&face.y<.79;
        if(scarp&&this.stones.length&&quality!=='low'&&k<(d2<18?4:1)&&d2<47){
          const bed=.51+.26*Math.sin(x*.41+z*.21)+.23*Math.cos(z*.82-y*.34);
          const angular=c>.54;
          const size=(.64+e*e*2.46)*(.69+.74*bed)*(shoulder?.59:1.);
          const inset=(.118+.151*a)*size;
          const scan=this.stones[angular?3:Math.floor((a*5%1)*3)];
          if((!shoulder||face.y>.26)&&(k===0||a<.37+.58*bed))
            scan.stone(x-inset*face.x,y-inset*face.y,z-inset*face.z,
              size,size*(.63+.48*c),roll,face,1.05+.56*b);
        }
        if(quality!=='low'&&this.stones.length&&x< -475&&y>89&&y<980&&d2<26&&k>=4&&k<21){
          const split=.53+.29*Math.sin(x*1.31+.71*z)+.21*Math.cos(z*.78-.92*y);
          if(c<.047+.426*split*split){
            const size=(.14+.591*a*a)*(.65+split*.56);
            const inset=size*(.039+.096*e);
            const stone=this.stones[Math.floor((b*19%1)*4)];
            stone.stone(x-inset*face.x,y-inset*face.y,z-inset*face.z,
              size,size*(.739+.56*e),roll,face,1.021+.69*a);
          }
        }
        if(quality!=='low'&&(shoulder||y>89&&y<954&&x< -475)&&d2<144&&face.y>.29){
          const hollow=fellShelter(x,y,z,face.y);
          // In the lee of a ridge, last year's leaves spread along the
          // prevailing wind. Scattered shoots take root in drier seams.
          if(k<26&&b<hollow*.31&&d2<80){
            const size=(.463+e*.831)*(.72+.65*hollow);
            this.cushion.stone(x-.014*face.x,y-.014*face.y,z-.014*face.z,
                size,size*(.52+.58*a),c*6.283,face,.51+.74*c);
          }
          if(a<hollow*.94+.018){
            const spread=(.72+.67*c)*(.73+.493*hollow);
            const lean=.31*Math.sin(.73*z+.24*y)+1.45*(e-.5);
            this.fescue.stone(x-.017*face.x,y-.017*face.y,z-.017*face.z,spread,
                spread*(.561+.473*b),lean,face,.51+.72*b);
          }else if(k<22&&a<.27&&d2<60){
            const r=.046+.226*e*e;
            rocks.stone(x-.021*face.x,y-.021*face.y,z-.021*face.z,r,
              r*(.54+.58*c),roll,face,.74+.71*b);
          }
        }
        if(quality!=='low'&&y>89&&y<934&&x< -475&&d2<35&&face.y>.27&&k<(d2<10?38:11)){
          // The rosette is seated in the local tangent plane. A card
          // planted vertically bridges over steep gulleys and can leave
          // the lower half of a blade above the air-facing side.
          const line=.48+.21*Math.sin(x*1.32+.57*z)+.22*Math.sin(.84*y+.38*z)+.13*Math.cos(x*4.12-z);
          if(a<.67*line*line*(.57+.62*face.y)){
            const size=(.44+.67*e)*(.69+.44*line);
            this.alpine.stone(x-.012*face.x,y-.012*face.y,z-.012*face.z,
                              size,size*(.43+.73*c),roll,face,.78+.64*b);
          }
        }
        if(!scarp&&!roadEdge&&!sparse&&(alpine||shingle)&&k<4&&d2<(quality==='low'?31:73)&&this.stones.length){
          const cluster=.47+.3*Math.sin(.7*tx+.31*tz)+.22*Math.cos(.27*tx-.77*tz);
          if(a<(alpine?.10+.46*cluster:.049+.28*cluster)){
            const size=(alpine?.22+e*e*1.42:brook?.12+e*e*.62:.09+e*e*.82)*(.75+.44*cluster);
            const n=c<(shingle?.52:.32)?3:Math.floor(3*(b*7%1));
            this.stones[n].stone(x,y,z,size,size*(.7+.51*c),roll,face,.77+a*.42+.22*b);
          }
        }
        // Wind-scoured faces get a little loose scree. Vegetation only
        // takes root on shallow ledges, with smaller tufts above the plain.
        if(!roadEdge&&alpine&&k<7&&b<.44){
          const radius=(.034+.35*e*e)*(scarp?1.6:1);
          rocks.stone(x,y-.01,z,radius,radius*(.46+c*.5),roll,face,.65+e*.46);
        }
        if(y>897||face.y<.835||alpine&&(k>23||e<.36||(shoulder||y>89&&x< -475)&&quality!=='low'))continue;
        const strip=track<.265+.247*b||track<1.87&&wear(x,trackOffset(x,z))<.062+.096*c||
          verge&&c<.31+THREE.MathUtils.smoothstep(road,7.26,9.12)*.69;
        const dry=.49+.23*Math.sin(x*.31+z*.76)+.23*Math.sin(z*.23-x*.098);
        const tone=.52+.43*b+.17*dry;
        const warmth=THREE.MathUtils.clamp(.49*a+.63*dry,0,1)*(forest?.67:1.);
        const base=c*.78+dry*.69;
        const tall=ride?.27:alpine?.42:bank?1.24:forest?.664*sward:.79;
        if(track<2.176&&quality!=='low'&&k<24&&d2<66&&b<.71){
          const radius=(.016+.044*e*e)*(track<.55?.8:1);
          rocks.add(x,y-radius*.14,z,radius,radius*(.59+c*.52),roll,.62*dry,.92+e*1.53);
        }
        // Low flowers in small patches on the dry verge. Restrict the
        // full root and the downwind heads to the outside of the ruts.
        if(!roadEdge&&!alpine&&!shingle&&!bank&&track>1.57&&track<3.68&&d2<39&&quality!=='low'){
          const patch=.49+.31*Math.sin(1.43*x+.34*z)+.27*Math.cos(1.09*z-.36*x);
          if(patch>.56&&a<.24*patch&&k<57){
            const size=.295+.414*e;
            this.herbs.add(x,y-.014,z,size,size*(.74+.57*c),roll,b*.57,.71+.43*c);
          }
        }
        if(!forest&&!roadEdge&&!alpine&&!shingle&&!bank&&!sparse&&d2<50&&k<38&&dry>.53&&b<.14&&quality!=='low'){
          const size=.48+.57*a;
          this.herbs.add(x,y-.01,z,size,size,roll,c*.83,.67+dry*.39);
        }
        if(!forest&&!roadEdge&&quality!=='low'&&fern&&d2<62&&track>1.954&&!sparse&&a<.116&&c<.55&&k<19&&y>-4.52){
          const size=.47+e*1.06;
          fern.add(x,y-.01,z,size,size,roll,.36*c,.79+dry*.38);
        }
        if(!roadEdge&&k<Math.ceil(density*15)){
          if(!alpine&&(shingle&&b<.62||a<.067||sparse&&c<.46)){
            const radius=shingle?.051+Math.pow(e,4)*.34:sparse?.022+e*.049:.049+e*.18;
            rocks.stone(x,y-.017,z,radius,radius*(.6+c),roll,face,.52+e*.69);
          }
          if(!forest&&!sparse&&track>2.043&&(!shingle||y> -4.23)&&a<(bank?.103:.023+.036*dry)&&r>333*333){
            const size=(.29+base*1.28)*(bank?1.31:1.);
            const shrub=quality!=='low'&&hedge&&d2<69?hedge:bushes;
            shrub.add(x,y-.045,z,size,size*(.47+.49*e),roll,c*.72,.38+.47*dry);
            continue;
          }
        }
        if(y< -4.46||shingle&&b<.72||sparse&&(!strip||a<.38)||base<.12)continue;
        const edge=THREE.MathUtils.smoothstep(track+.58*(dry-.52),1.15,2.97);
        const height=tall*(.12+base*.85)*(sparse?.31:.19+edge*.81)*(shingle?1.37:1.);
        if(k>=Math.ceil(density*50)){
          if(quality!=='low'){
            if(grass&&d2<9&&b<.65)grass.add(x,y-.023,z,.74+c*.54,height*1.37,roll,warmth,tone);
            // The broad footprint of a folded patch follows its support
            // triangle. At the verge its outer blades must stay off the road.
            if(b>.18||d2>=9||sparse){
              const span=verge?Math.min(.58,1.34*(road-7.)):(.71+b*.31)*(sparse?.58:1.);
              blades.stone(x,y-.004,z,span,height*(.76+.18*e),roll,face,tone*(.83+.24*dry));
            }
          }
        }else{
          const size=k<Math.ceil(density*15)?1.3:.72;
          if(verge)tufts.stone(x,y-.012,z,Math.min(.83,(road-7.)*1.43),height,roll,face,tone);
          else tufts.add(x,y-.014,z,size*(.65+c*.59),height,roll,warmth,tone);
        }
      }
    }
    if(this.alpine.mesh.count||this.fescue.mesh.count||this.cushion.mesh.count||
      flora.some(kind=>this.flowers[kind].mesh.count>0)){
      this.contact.clear();
      for(const stone of this.stones)this.contact.include(stone.mesh);
      for(const kind of flora){
        const {mesh}=this.flowers[kind];
        if(mesh.count)this.contact.prune(mesh,mesh.geometry.boundingBox!.max.y,.074);
      }
      this.contact.prune(this.cushion.mesh,.23,0);
      this.contact.prune(this.fescue.mesh,.21,.173);
      this.contact.prune(this.alpine.mesh,.37,.025);
    }
    for(const kind of flora)this.flowers[kind].upload();
    this.cushion.upload();this.fescue.upload();this.herbs.upload();this.sedges.upload();this.alpine.upload();this.sward.upload();
    for(const b of this.bands)b.upload();
    for(const b of this.stones)b.upload();
    this.eye.update(camera,true);
  }
  dispose(){this.group.removeFromParent();this.eye.dispose();this.talus.dispose();this.woods.dispose();this.road.dispose();this.turf.dispose();this.herbs.dispose();this.sedges.dispose();this.alpine.dispose();this.fescue.dispose();this.cushion.dispose();this.sward.dispose();for(const band of [...this.bands,...this.stones,...Object.values(this.flowers)])band.dispose();}
}
