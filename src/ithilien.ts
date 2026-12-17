import * as THREE from 'three';
import { eastRoadZ, riverCentre, riverScale } from './geography';
import type { GroundIndex } from './ground';
import type { Quality } from './types';

// This chart is also sampled in terrain.glsl. Projected foliage continues
// well beyond the maximum range of the individual instanced trees.
const species=['broad','pine_0','pine_1','cypress_1'];
const spacing=10, across=16, span=spacing*across;
const radius=1920;
const idOf=(i:number,j:number)=>i+65536*j;

interface Root {x:number;y:number;z:number;kind:number;scale:number;bearing:number;range:number}
type Heights=Pick<GroundIndex,'elevation'>;
interface Chart { read(x:number,z:number):number }

/** Read the small subset of the survey near the active camera. The
 * initial view of the city never needs a GPU readback or a copy of the
 * map. RGB bytes pack woodland coverage, conifer fraction and maturity. */
class Survey implements Chart {
  private patches=new Map<number,Uint8ClampedArray>();
  private paper=document.createElement('canvas');
  private brush:CanvasRenderingContext2D;
  constructor(private image:HTMLImageElement){
    this.paper.width=this.paper.height=256;
    this.brush=this.paper.getContext('2d',{willReadFrequently:true})!;
  }
  read(x:number,z:number):number {
    const u=Math.floor(x/16), v=Math.floor((z+20480)/16);
    if(u<0||v<0||u>=2048||v>=2048)return 0;
    const i=u>>8,j=v>>8,key=i+8*j;
    let data=this.patches.get(key);
    if(!data){
      this.brush.drawImage(this.image,i*256,j*256,256,256,0,0,256,256);
      data=this.brush.getImageData(0,0,256,256).data;
      if(this.patches.size>=12)this.patches.delete(this.patches.keys().next().value!);
      this.patches.set(key,data);
    }
    const k=4*((u&255)+256*(v&255));
    return data[k]|(data[k+1]<<8)|(data[k+2]<<16);
  }
}

/** Interpolate the same 16 m cell centres used for distant crown tinting.
 * A clearing can have little crown cover but still support woodland flowers.
 * The maturity channel fades at the road, wet margin and ruins. A negative
 * result means outside the surveyed woods (including the western atlas). */
export function forestShade(map:Chart,x:number,z:number):number {
  if(x<riverCentre(z)+425*riverScale(z)||x<22720&&Math.abs(z-eastRoadZ(x))<45)return -1;
  const u=x/16-.5,v=(z+20480)/16-.5;
  const sx=(Math.floor(u)+.5)*16,sz=(Math.floor(v)+.5)*16-20480;
  const dx=u-Math.floor(u),dz=v-Math.floor(v);
  const a=map.read(sx,sz),b=map.read(sx+16,sz),c=map.read(sx,sz+16),d=map.read(sx+16,sz+16);
  const sample=(bit:number)=>((1-dx)*((1-dz)*(a>>bit&255)+dz*(c>>bit&255))+
    dx*((1-dz)*(b>>bit&255)+dz*(d>>bit&255)))/255;
  if(sample(16)<.045)return -1;
  return sample(0);
}

function mixSeed(n:number){
  n=Math.imul(n^(n>>>16),0x21f0aaad);
  n=Math.imul(n^(n>>>15),0x735a2d97);
  return ((n^(n>>>15))>>>0)/4294967296;
}

/** Jittered cells are stable across tile reloads. The same root, species
 * and scale are retained from the twig meshes out to the last slice. */
export function plantTile(i:number,j:number,map:Chart,terrain:Heights,occupied?:(x:number,z:number)=>boolean):Root[] {
  const normal=new THREE.Vector3();
  const roots:Root[]=[];
  for(let z0=j*across;z0<(j+1)*across;z0++)for(let x0=i*across;x0<(i+1)*across;x0++){
    const key=Math.imul(x0,15823)^Math.imul(z0,78101);
    const x=spacing*(x0+.2+mixSeed(key+982)*.6);
    const z=spacing*(z0+.2+mixSeed(key+137)*.6);
    const code=map.read(x,z);
    const cover=code&255;
    if(cover<24||mixSeed(key+461)>.82*cover/255)continue;
    if(x<riverCentre(z)+425*riverScale(z)||x<22720&&Math.abs(z-eastRoadZ(x))<45)continue;
    if(occupied?.(x,z))continue;
    const y=terrain.elevation(x,z,normal);
    if(y<-.3||y>720||normal.y<.794||!Number.isFinite(y))continue;
    const kind=mixSeed(key+421)<((code>>8)&255)/257?
      (mixSeed(key+157)<.116?3:mixSeed(key+817)<.5?1:2):0;
    const size=.61+.65*(code>>16)/255+.61*mixSeed(key+319);
    roots.push({x,y:y-.166,z,kind,scale:size,bearing:6.283185*mixSeed(key+271),range:.76+.32*mixSeed(key+649)});
  }
  return roots;
}

class Cluster {
  readonly mesh:THREE.InstancedMesh;
  constructor(library:THREE.Object3D,name:string,capacity:number){
    const sample=library.getObjectByName(name);
    if(!(sample instanceof THREE.Mesh))throw new Error('Missing woodland section '+name);
    const mesh=this.mesh=new THREE.InstancedMesh(sample.geometry,sample.material,capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name='Ithilien · '+name;
    mesh.frustumCulled=false;
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.layers.enable(2);
    mesh.layers.enable(name.endsWith('_sprays')?6:/_(wood|stem)$/.test(name)?1:7);
    mesh.count=0;
  }
  add(t:Root,scale:number):void {
    const mesh=this.mesh;
    const attr=mesh.instanceMatrix;
    if(mesh.count>=attr.count)return;
    const k=16*mesh.count++;
    const a=attr.array,c=Math.cos(t.bearing)*scale,s=Math.sin(t.bearing)*scale;
    a[k]=c;a[k+2]=-s;a[k+5]=scale;a[k+8]=s;a[k+10]=c;
    a[k+12]=t.x;a[k+13]=t.y;a[k+14]=t.z;
  }
  flush():void {
    const m=this.mesh;
    m.visible=m.count>0;
    if(!m.visible)return;
    m.instanceMatrix.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0,m.count*16);
    m.instanceMatrix.needsUpdate=true;
  }
}

/** A travelling window of real trees above the same projected woodland.
 * The region is too large to keep every trunk in the draw list. Group by
 * LOD and species so crossing a tile boundary never changes draw count. */
export class Ithilien {
  private group=new THREE.Group();
  private chart?:Survey;
  private parts:Cluster[][]=[];
  private patches=new Map<number,Root[]>();
  private previous=new THREE.Vector3(0,Infinity,0);
  private quality?:Quality;
  private library?:THREE.Object3D;
  constructor(scene:THREE.Scene,private field:THREE.Texture,private terrain:Heights,
              private occupied?:(x:number,z:number)=>boolean) {
    this.group.name='Ithilien';
    this.group.visible=false;
    scene.add(this.group);
  }
  refine(woodland:THREE.Object3D):void{this.library=woodland;}
  shade(x:number,z:number):number {
    if(!this.group.visible||!this.chart)return -1;
    return forestShade(this.chart,x,z);
  }
  private prepare():void {
    this.chart=new Survey(this.field.image as HTMLImageElement);
    this.parts=species.map((base,i)=>{
      const sections=['wood','sprays','middle','stem','far'];
      return sections.map((part,k)=>{
        const batch=new Cluster(this.library!,base+'_'+part,k<2?240:k<4?3100:i===0?45500:20000);
        this.group.add(batch.mesh);
        return batch;
      });
    });
  }
  update(p:THREE.Vector3,quality:Quality):void {
    // The right half holds the nearer planting on the Pelennor.
    if(!this.library||this.field.image?.width!==4096)return;
    // A bend runs very obliquely past the southern port. Use the
    // westernmost bank of the entire search disc for the early out.
    const left=Math.min(riverCentre(p.z-radius-340),riverCentre(p.z+radius+340));
    if(p.x+radius<left+315||p.z< -22400||p.z>14240||p.y>2760){
      this.group.visible=false;
      return;
    }
    if(this.group.visible&&this.quality===quality&&p.distanceToSquared(this.previous)<5.2*5.2)return;
    if(!this.chart)this.prepare();
    this.group.visible=true;
    this.previous.copy(p);
    this.quality=quality;
    const near=quality==='high'?71:quality==='balanced'?53:31;
    const mid=quality==='high'?253:quality==='balanced'?197:114;
    const outer=quality==='high'?radius:quality==='balanced'?1580:1130;
    for(const set of this.parts)for(const part of set)part.mesh.count=0;
    const here=Math.floor(p.x/span),there=Math.floor(p.z/span);
    const distance=Math.ceil(outer*1.08/span);
    const next=new Map<number,Root[]>();
    for(let j=there-distance;j<=there+distance;j++)for(let i=here-distance;i<=here+distance;i++){
      if(Math.hypot(p.x-(i+.5)*span,p.z-(j+.5)*span)>outer*1.08+span*.72)continue;
      const key=idOf(i,j);
      const tile=this.patches.get(key)??plantTile(i,j,this.chart!,this.terrain,this.occupied);
      next.set(key,tile);
      for(const t of tile){
        const dx=p.x-t.x,dz=p.z-t.z,dy=p.y-t.y;
        const d=Math.sqrt(dx*dx+dy*dy+dz*dz)/t.range;
        if(d>=outer)continue;
        const batch=this.parts[t.kind];
        if(d<near){batch[0].add(t,t.scale);batch[1].add(t,t.scale);}
        else if(d<mid){batch[2].add(t,t.scale);batch[3].add(t,t.scale);}
        else batch[4].add(t,t.scale*(1-THREE.MathUtils.smoothstep(d,outer*.69,outer)));
      }
    }
    for(const set of this.parts)for(const part of set)part.flush();
    this.patches=next;
  }
  dispose():void {
    this.group.removeFromParent();
    for(const set of this.parts)for(const part of set)part.mesh.dispose();
    this.patches.clear();
  }
}
