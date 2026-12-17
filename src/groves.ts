import { DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, Mesh, Sphere, Vector3 } from 'three';
import type { Camera, Material, Object3D } from 'three';
import { crown } from './crowns';
import type { Quality } from './types';

class Batch {
  private order:Int32Array;
  private count=0;
  private dirty=false;
  constructor(readonly mesh:InstancedMesh){
    this.order=new Int32Array(mesh.count).fill(-1);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  }
  enqueue(original:Float32Array,index:number):void{
    const dest=this.count++;
    if(this.order[dest]===index)return;
    this.order[dest]=index;
    const data=this.mesh.instanceMatrix.array;
    for(let j=0;j<16;j++)data[dest*16+j]=original[index*16+j];
    this.dirty=true;
  }
  submit():void{
    this.mesh.visible=this.count>0;
    this.mesh.count=this.count;
    if(this.dirty){
      const matrices=this.mesh.instanceMatrix;
      matrices.clearUpdateRanges();
      matrices.addUpdateRange(0,this.count*16);
      matrices.needsUpdate=true;
    }
    this.count=0;this.dirty=false;
  }
}
interface Plot {
  sphere: Sphere;
  ids: number[];
}

interface Grove {
  distant:Batch;
  horizon?:Batch;
  herd:boolean;
  detailed?:Batch;
  original:Float32Array;
  locations:Float32Array;
  bounds:Sphere[];
  plots:Plot[];
}

/** All detail levels use exactly the same tree placements. Split
 * visible instances by distance and submit only changed matrix ranges. */
export class Groves {
  private batches:Grove[]=[];
  private roots=new Set<number>();

  // The planted orchards and riverside clumps take precedence over
  // procedurally filled woodland. Keep their complete, uncropped roots.
  occupied(x:number,z:number):boolean{
    const i=Math.floor(x/5),j=Math.floor(z/5);
    for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++)
      if(this.roots.has(x+z*65536))return true;
    return false;
  }

  private previous=new Matrix4();
  private view=new Matrix4();
  private frustum=new Frustum();
  private reflected=Array.from({length:4},()=>({vp:new Matrix4(),volume:new Frustum()}));
  private active=0;
  private eye?:Camera;
  private lastShadow=false;
  private quality?:Quality;

  constructor(root:Object3D,horizonWood:Material) {
    root.updateWorldMatrix(true,true);
    const local=new Matrix4(),base=new Vector3();
    root.traverse(mesh=>{
      if(!(mesh instanceof InstancedMesh)||mesh.instanceColor)return;
      // Each coat/pose only has eight instances, separated by kilometres.
      // Frustum testing the union submits all 64 high-detail animals.
      const herd=mesh.name.startsWith('pasture_');
      if(mesh.count<15&&!herd)return;
      const bounds:Sphere[]=[];
      const locations=new Float32Array(mesh.count*4);
      const cells=new Map<number,Plot>();
      mesh.geometry.computeBoundingSphere();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,local);
        local.premultiply(mesh.matrixWorld);
        const sphere=mesh.geometry.boundingSphere!.clone().applyMatrix4(local);
        bounds.push(sphere);
        base.setFromMatrixPosition(local);
        base.toArray(locations,4*i);
        locations[4*i+3]=.89+.17*Math.abs(local.elements[0]);
        // Short broad-phase cells on the crowded foot of the mountain.
        // At the far gates, groups are sparser and the same world-space
        // cell subtends a much smaller part of the picture.
        const near=Math.max(Math.abs(base.x),Math.abs(base.z))<4200;
        const pitch=near?289:1043;
        const key=Math.floor(base.x/pitch)+Math.floor(base.z/pitch)*65536+(near?0:1e8);
        let cell=cells.get(key);
        if(!cell){
          cell={sphere:new Sphere(),ids:[]};
          cells.set(key,cell);
        }
        cell.ids.push(i);
        // Include the root too. Distance tests for offscreen shadows,
        // mirrors and LOD transitions all refer to this point.
        cell.sphere.union(sphere).expandByPoint(base);
        if(!Array.isArray(mesh.material)&&mesh.material.name==='MT_bark'&&local.elements[12]>500)
          this.roots.add(Math.floor(local.elements[12]/5)+65536*Math.floor(local.elements[14]/5));
      }
      const original=new Float32Array(mesh.instanceMatrix.array);
      const distant=new Batch(mesh);
      const spec=/^grove_(broad|pine|cypress)_(\d)/.exec(mesh.name);
      let horizon:Batch|undefined;
      const thorn=/^thorn_(\d)/.exec(mesh.name);
      if((spec||thorn)&&!Array.isArray(mesh.material)){
        const part=mesh.material.name==='MT_bark'?'wood':'leaves';
        const geo=spec?crown(spec[1],part,Number(spec[2])):crown('thorn','leaves',Number(thorn![1]));
        const low=new InstancedMesh(geo,
          part==='wood'?horizonWood:mesh.material,mesh.count);
        low.name=mesh.name+'_horizon';
        low.layers.mask=mesh.layers.mask;low.castShadow=low.receiveShadow=true;
        mesh.parent!.add(low);
        horizon=new Batch(low);
      }
      this.batches.push({distant,original,locations,bounds,plots:Array.from(cells.values()),horizon,herd});
    });
  }

  /** The portrait library can arrive after the first cull. Refit from
   * the full immutable placement list, never the compacted draw buffer. */
  refitPastures():void {
    const local=new Matrix4();
    for(const {herd,distant,original,plots,bounds} of this.batches){
      if(!herd)continue;
      const mesh=distant.mesh;
      mesh.geometry.computeBoundingSphere();
      for(const {sphere,ids} of plots)for(const i of ids){
        local.fromArray(original,16*i).premultiply(mesh.matrixWorld);
        bounds[i].copy(mesh.geometry.boundingSphere!).applyMatrix4(local);
        sphere.union(bounds[i]);
      }
    }
    this.quality=undefined;
  }

  refine(library:Object3D):void {
    for(const grove of this.batches){
      const mesh=grove.distant.mesh;
      const match=/^grove_(broad|pine|cypress)_(\d)/.exec(mesh.name);
      if(!match||grove.detailed)continue;
      const key=match[1]==='broad'?'broad':match[1]+'_'+match[2];
      const part=!Array.isArray(mesh.material)&&mesh.material.name==='MT_bark'?'wood':'sprays';
      const source=library.getObjectByName(key+'_'+part);
      if(!(source instanceof Mesh))continue;
      const detail=new InstancedMesh(source.geometry,source.material,grove.bounds.length);
      detail.name=mesh.name+'_detailed';
      detail.castShadow=detail.receiveShadow=true;
      detail.layers.mask=mesh.layers.mask;
      if(part==='sprays'){detail.layers.disable(4);detail.layers.enable(6);}
      mesh.parent!.add(detail);
      grove.detailed=new Batch(detail);
      // The woodland package contains angular cross-sections baked from
      // these very trees. Keep the initial, lighter geometry if unavailable.
      const middle=library.getObjectByName(key+(part==='wood'?'_stem':'_middle'));
      if(middle instanceof Mesh){
        mesh.geometry.dispose();
        mesh.geometry=middle.geometry;mesh.material=middle.material;
        if(part==='sprays'){mesh.layers.disable(4);mesh.layers.enable(7);}
      }
      const horizon=grove.horizon?.mesh;
      const far=part==='sprays'&&library.getObjectByName(key+'_far');
      if(horizon&&far instanceof Mesh){
        horizon.geometry.dispose();
        horizon.geometry=far.geometry;horizon.material=far.material;
        horizon.layers.disable(4);horizon.layers.enable(7);
      }
    }
    this.quality=undefined;
  }

  update(camera:Camera,refreshShadow:boolean,quality:Quality='balanced'):void {
    camera.updateMatrixWorld();
    this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(this.lastShadow===refreshShadow&&this.quality===quality&&this.previous.equals(this.view))return;
    this.previous.copy(this.view);
    this.eye=camera;this.active=0;
    this.lastShadow=refreshShadow;
    this.quality=quality;
    this.frustum.setFromProjectionMatrix(this.view,camera.coordinateSystem,camera.reversedDepth);
    this.compact(camera,refreshShadow,quality);
  }

  /** A tree behind the eye can appear in glass or in water. Extend the
   * visible set only on a real capture. The oblique frusta stay valid
   * until the main camera changes. Slots 1–3 belong to individual panes. */
  includeReflection(camera:Camera,slot:number):void {
    const projection=this.reflected[slot];
    if(!projection||!this.eye||this.lastShadow||!this.quality)return;
    const flag=1<<slot;
    this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if((this.active&flag)&&projection.vp.equals(this.view))return;
    projection.vp.copy(this.view);
    projection.volume.setFromProjectionMatrix(this.view,camera.coordinateSystem,camera.reversedDepth);
    this.active|=flag;
    this.compact(this.eye,false,this.quality);
  }

  private mirrored(bounds:Sphere):boolean {
    for(let j=0;j<this.reflected.length;j++)
      if((this.active&(1<<j))&&this.reflected[j].volume.intersectsSphere(bounds))return true;
    return false;
  }

  private compact(camera:Camera,refreshShadow:boolean,quality:Quality):void {
    const radius=quality==='high'?128:quality==='balanced'?84:34;
    const p=camera.position;
    const panorama=quality==='high'?597:quality==='low'?226:372;
    for(const {distant,detailed,original,locations,bounds,plots,horizon,herd} of this.batches){
      // Objects outside the eye can still shade a nearby receiver.
      const localCaster=herd||!!detailed;
      // A fir standing against the sky retains individual branchlets
      // farther than the smaller, round-crowned orchard trees.
      const closeRadius=radius*(distant.mesh.name.startsWith('grove_pine')?1.51:1.);
      const limit=distant.mesh.name.startsWith('thorn_')?panorama*.54:panorama;
      for(let k=0;k<plots.length;k++){
        const {sphere,ids}=plots[k];
        const d2=sphere.center.distanceToSquared(p);
        if(!refreshShadow&&(!localCaster||d2>(83+sphere.radius)**2)&&!this.frustum.intersectsSphere(sphere)){
          if(!this.active||d2>(1470+sphere.radius)**2||!this.mirrored(sphere))continue;
        }
        for(let n=0;n<ids.length;n++){
          const i=ids[n],base=i*4;
          const dx=p.x-locations[base],dy=p.y-locations[base+1],dz=p.z-locations[base+2];
          const r2=dx*dx+dy*dy+dz*dz;
          if(!refreshShadow&&(!localCaster||r2>83*83)&&!this.frustum.intersectsSphere(bounds[i])){
            // The river switches to a sampled horizon beyond 1.47 km.
            if(!this.active||r2>1470*1470||!this.mirrored(bounds[i]))continue;
          }
          const variation=locations[base+3];
          const range=closeRadius*variation,outer=limit*variation;
          const batch=detailed&&r2<range*range?detailed:horizon&&r2>outer*outer?horizon:distant;
          batch.enqueue(original,i);
        }
      }
      distant.submit();detailed?.submit();horizon?.submit();
    }
  }
}
