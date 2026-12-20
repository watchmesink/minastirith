import { Box3, Object3D, Ray, Sphere, Triangle, Vector3 } from 'three';
import { Octree } from 'three/addons/math/Octree.js';
import type { Bounds } from './types';

interface Hierarchy {
  boxes:Float32Array;
  nodes:Int32Array;
  positions:Float32Array;
  blocks?:{offsets:Uint32Array; indices:Uint8Array};
}

// MTC1 version 2 adds a vertex count and byte indices local to runs of
// 64 triangles. Both formats keep the same node table and primitive order.
const prefix=20;
function indexLayout(buffer:ArrayBuffer) {
  const header=new DataView(buffer);
  if(buffer.byteLength<prefix||header.getUint32(0,true)!==0x3143544d)throw new Error('The collision index is invalid.');
  const version=header.getUint32(4,true);
  if(version!==1&&version!==2)throw new Error('The collision index version is unsupported.');
  const nodes=header.getUint32(8,true),triangles=header.getUint32(12,true);
  const start=version===2?prefix:16;
  const blocks=version===2?Math.ceil(triangles/64):0;
  const points=blocks?header.getUint32(16,true):triangles*3;
  const bytes=start+nodes*40+blocks*4+points*12+(blocks?triangles*3:0);
  if(!nodes||!triangles||points<blocks||points>triangles*3||bytes>256*1048576)
    throw new Error('Invalid collision index dimensions.');
  return {start,nodes,triangles,points,blocks,bytes};
}

function readTriangle({positions,blocks}:Hierarchy,i:number,t:Triangle) {
  if(blocks){
    const base=blocks.offsets[i>>>6],k=i*3;
    t.a.fromArray(positions,(base+blocks.indices[k])*3);
    t.b.fromArray(positions,(base+blocks.indices[k+1])*3);
    t.c.fromArray(positions,(base+blocks.indices[k+2])*3);
  }else{
    t.a.fromArray(positions,i*9);t.b.fromArray(positions,i*9+3);t.c.fromArray(positions,i*9+6);
  }
}

/** Some servers already decode the gzip response. Sniff two bytes without
 * cloning the response, then write each decoded chunk to its final offset. */
export async function readCollisionIndex(body:ReadableStream<Uint8Array>):Promise<ArrayBuffer> {
  const input=body.getReader();
  const head:number[]=[];
  let tail:Uint8Array|undefined;
  while(head.length<2){
    const chunk=await input.read();
    if(chunk.done)throw new Error('The collision index is missing.');
    const n=Math.min(2-head.length,chunk.value.length);
    head.push(...chunk.value.subarray(0,n));
    tail=chunk.value.subarray(n);
  }
  const bytes=new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller){
      controller.enqueue(new Uint8Array(head));
      if(tail?.length)controller.enqueue(tail as Uint8Array<ArrayBuffer>);
      tail=undefined;
    },
    async pull(controller){
      const chunk=await input.read();
      if(chunk.done)controller.close();
      else controller.enqueue(chunk.value as Uint8Array<ArrayBuffer>);
    },
    cancel:reason=>input.cancel(reason)
  });
  const raw=head[0]===0x1f&&head[1]===0x8b?bytes.pipeThrough(new DecompressionStream('gzip')):bytes;
  let dest=new Uint8Array(prefix),used=0;
  await raw.pipeTo(new WritableStream<Uint8Array>({
    write(chunk){
      if(used<prefix){
        const n=Math.min(prefix-used,chunk.length);
        dest.set(chunk.subarray(0,n),used);
        used+=n;
        if(used<prefix)return;
        const header=dest;
        dest=new Uint8Array(indexLayout(header.buffer).bytes);
        dest.set(header);
        chunk=chunk.subarray(n);
      }
      if(used+chunk.length>dest.length)throw new Error('The collision index is too long.');
      dest.set(chunk,used);
      used+=chunk.length;
    }
  }));
  if(used!==dest.length||used<prefix)throw new Error('The collision index is incomplete.');
  return dest.buffer;
}

/** A swept sphere, substepped to less than its radius, prevents thin-wall tunnelling. */
export class CollisionWorld {
  ready = false;

  private octree = new Octree();
  private sphere: Sphere;
  private step = new Vector3();
  private triangles: Triangle[] = [];
  private closest = new Vector3();
  private separation = new Vector3();
  private contact = { normal:new Vector3(), depth:0 };
  private hierarchy?:Hierarchy;
  private stack:number[]=[];
  private candidateIndices:number[]=[];
  private triangle=new Triangle();
  private sight=new Ray();
  private cell=new Box3();
  contacts = 0;

  constructor(private bounds: Bounds, readonly radius=1.15) {
    this.sphere=new Sphere(new Vector3(),radius);
  }

  build(root: Object3D): void {
    this.hierarchy=undefined;
    root.updateWorldMatrix(true, true);
    this.octree.fromGraphNode(root);
    this.ready = true;
  }

  loadIndex(buffer:ArrayBuffer):void {
    const {start,nodes,triangles,points,blocks,bytes}=indexLayout(buffer);
    if(buffer.byteLength!==bytes)throw new Error('The collision index is incomplete.');
    const table=start+nodes*40,coords=table+blocks*4;
    const hierarchy:Hierarchy={
      boxes:new Float32Array(buffer,start,nodes*6),
      nodes:new Int32Array(buffer,start+nodes*24,nodes*4),
      positions:new Float32Array(buffer,coords,points*3),
    };
    if(blocks){
      const offsets=new Uint32Array(buffer,table,blocks);
      const indices=new Uint8Array(buffer,coords+points*12,triangles*3);
      if(offsets[0]!==0)throw new Error('Invalid collision vertex table.');
      for(let b=0;b<blocks;b++){
        const count=(b+1<blocks?offsets[b+1]:points)-offsets[b];
        const first=b*192,end=Math.min(first+192,indices.length);
        if(count<1||count>end-first)throw new Error('Invalid collision vertex block.');
        for(let k=first;k<end;k++)if(indices[k]>=count)throw new Error('Invalid collision vertex index.');
      }
      hierarchy.blocks={offsets,indices};
    }
    this.hierarchy=hierarchy;
    this.ready=true;
  }

  move(position: Vector3, displacement: Vector3, velocity?: Vector3): boolean {
    if (!this.ready) return false;
    const steps = Math.max(1, Math.ceil(displacement.length() / (this.radius * .55)));
    this.step.copy(displacement).divideScalar(steps);
    let collided = false;
    for (let i = 0; i < steps; i++) {
      position.add(this.step);
      for (let iteration = 0; iteration < 4; iteration++) {
        this.sphere.center.copy(position);
        const hit = this.intersection();
        if (!hit || hit.depth <= 0) break;
        collided = true; this.contacts++;
        position.addScaledVector(hit.normal, hit.depth + .002);
        const intoStep=this.step.dot(hit.normal);
        if(intoStep<0)this.step.addScaledVector(hit.normal,-intoStep);
        if (velocity) {
          const into = velocity.dot(hit.normal);
          if (into < 0) velocity.addScaledVector(hit.normal, -into);
        }
      }
    }
    const min = this.bounds.min, max = this.bounds.max;
    position.x = Math.max(min[0] + this.radius, Math.min(max[0] - this.radius, position.x));
    position.y = Math.max(-3.3, Math.min(max[1], position.y));
    position.z = Math.max(min[2] + this.radius, Math.min(max[2] - this.radius, position.z));
    return collided;
  }

  intersects(position: Vector3): boolean {
    if (!this.ready) return false;
    this.sphere.center.copy(position);
    return !!this.intersection();
  }

  /** Test the segment up to a landmark, including back-facing walls.
   * Use the persistent hierarchy so the answer is independent of LOD. */
  occluded(eye:Vector3,point:Vector3):boolean {
    const range=eye.distanceTo(point)-.065;
    if(!this.ready||range<=0)return false;
    const ray=this.sight,hit=this.closest,limit=range*range;
    ray.origin.copy(eye);
    ray.direction.subVectors(point,eye).normalize();
    if(!this.hierarchy){
      this.triangles.length=0;
      this.octree.getRayTriangles(ray,this.triangles);
      for(const {a,b,c} of this.triangles){
        if(ray.intersectTriangle(a,b,c,false,hit)&&eye.distanceToSquared(hit)<limit)return true;
      }
      return false;
    }
    const {boxes,nodes}=this.hierarchy,box=this.cell,t=this.triangle;
    this.stack.length=0;this.stack.push(0);
    while(this.stack.length){
      const node=this.stack.pop()!,b=node*6,n=node*4;
      box.min.fromArray(boxes,b);box.max.fromArray(boxes,b+3);
      if(!box.containsPoint(eye)&&(!ray.intersectBox(box,hit)||eye.distanceToSquared(hit)>limit))continue;
      if(nodes[n]>=0){this.stack.push(nodes[n],nodes[n+1]);continue;}
      for(let i=nodes[n+2],end=i+nodes[n+3];i<end;i++){
        readTriangle(this.hierarchy,i,t);
        if(ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&eye.distanceToSquared(hit)<limit)return true;
      }
    }
    return false;
  }

  /** Resolve the deepest face first so a coplanar triangle edge cannot snag flight. */
  private intersection():{normal:Vector3;depth:number}|false {
    this.contact.depth=0;
    if(this.hierarchy){
      const {boxes,nodes}=this.hierarchy,centre=this.sphere.center;
      this.stack.length=0;this.stack.push(0);this.candidateIndices.length=0;
      const r2=this.radius*this.radius;
      while(this.stack.length){
        const node=this.stack.pop()!,b=node*6,n=node*4;
        const dx=Math.max(boxes[b]-centre.x,0,centre.x-boxes[b+3]);
        const dy=Math.max(boxes[b+1]-centre.y,0,centre.y-boxes[b+4]);
        const dz=Math.max(boxes[b+2]-centre.z,0,centre.z-boxes[b+5]);
        if(dx*dx+dy*dy+dz*dz>r2)continue;
        if(nodes[n]>=0){this.stack.push(nodes[n],nodes[n+1]);continue;}
        for(let i=nodes[n+2],end=i+nodes[n+3];i<end;i++)this.candidateIndices.push(i);
      }
      const count=this.candidateIndices.length;
      for(let c=0;c<count;c++){
        const i=this.candidateIndices[c];
        readTriangle(this.hierarchy,i,this.triangle);
        this.testTriangle(this.triangle);
      }
      this.candidateIndices.length=0;
    }else{
      this.triangles.length=0;this.octree.getSphereTriangles(this.sphere,this.triangles);
      for(const triangle of this.triangles)this.testTriangle(triangle);
    }
    return this.contact.depth>1e-6?this.contact:false;
  }

  private testTriangle(triangle:Triangle):void {
      triangle.closestPointToPoint(this.sphere.center,this.closest);
      this.separation.subVectors(this.sphere.center,this.closest);
      const distance=this.separation.length(),depth=this.radius-distance;
      if(depth<=this.contact.depth)return;
      this.contact.depth=depth;
      if(distance>1e-7)this.contact.normal.copy(this.separation).divideScalar(distance);
      else triangle.getNormal(this.contact.normal);
  }
}
