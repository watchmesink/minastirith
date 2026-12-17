import type { BufferGeometry } from 'three';

interface Anchor {
  x:number; y:number; z:number;
  side:number;
  ground:number;
}
type Anchors=(Anchor|undefined)[];
const cache=new WeakMap<BufferGeometry,Anchors>();

// Horizontal cuts below the belly of each study, in metres. Connected
// components separate the four legs even where one crosses the body axis.
// A hanging tail has no contact with the ground and gets its own joint.
const cuts:Record<string,number>={horse:.722,goat:.267,dog:.222,cow:.37};
export function animalJoints(mesh:BufferGeometry,name:string):Anchors{
  const prior=cache.get(mesh);
  if(prior)return prior;
  const cut=cuts[name],p=mesh.getAttribute('position'),idx=mesh.index!;
  const parent=new Int32Array(p.count);
  for(let i=0;i<p.count;i++)parent[i]=p.getY(i)<cut?i:-1;
  function root(i:number){
    while(i!==parent[i]){
      parent[i]=parent[parent[i]];
      i=parent[i];
    }
    return i;
  }
  for(let k=0;k<idx.count;k+=3){
    for(let j=0;j<3;j++){
      const a=idx.getX(k+j),b=idx.getX(k+(j+1)%3);
      if(parent[a]!==-1&&parent[b]!==-1)parent[root(a)]=root(b);
    }
  }
  const parts=new Map<number,number[]>();
  for(let i=0;i<p.count;i++){
    if(parent[i]<0)continue;
    const k=root(i);
    if(!parts.has(k))parts.set(k,[]);
    parts.get(k)!.push(i);
  }
  const out:Anchors=new Array(p.count);
  for(const part of parts.values()){
    const ground=Math.min(...part.map(i=>p.getY(i)));
    const tail=ground>.01;
    if(tail&&p.getZ(part[0])>-.32)continue;
    const sole=part.filter(i=>p.getY(i)<ground+.05);
    const x=sole.reduce((sum,i)=>sum+p.getX(i),0)/sole.length;
    const z=sole.reduce((sum,i)=>sum+p.getZ(i),0)/sole.length;
    // Positive and negative signs pair diagonal legs. The dog and
    // the steer stand a few centimetres to the left of the origin.
    const side=x>(name==='dog'||name==='cow'?-.065:0)?1:-1;
    const anchor={x:tail?x:side*Math.max(.01,Math.abs(x)),y:cut,z,
      side:tail?0:side*Math.sign(z),ground:tail?0:ground};
    for(const i of part)out[i]=anchor;
  }
  cache.set(mesh,out);
  return out;
}
