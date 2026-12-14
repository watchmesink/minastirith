import { MathUtils, Vector3 } from 'three';
import type { Vec3 } from './types';

export interface PopulationPath { id:string; points:Vec3[]; closed:boolean }
export interface PreparedPath {
  points:Vector3[];
  lengths:number[];
  headings:number[];
  turns:number[];
  grades:number[];
  total:number;
  closed:boolean;
}

function bearing(a:Vector3,b:Vector3):number{
  return Math.atan2(b.x-a.x,b.z-a.z);
}
function delta(a:number,b:number):number{
  return Math.atan2(Math.sin(b-a),Math.cos(b-a));
}

/** Construct the traveller's own lane once. Offsetting the current chord
 * during rendering leaves a gap at every join, up to two metres on the
 * switchbacks. The two sides of a bend are concentric, with a half circle
 * inscribed at each end of an out-and-back route. */
function lanePath(points:Vector3[],lane:number):Vector3[]{
  const out:Vector3[]=[];
  const n=points.length;
  for(let i=0;i<n;i++){
    const m=points[i],p=points[(i+n-1)%n],q=points[(i+1)%n];
    const a=bearing(p,m),b=bearing(m,q);
    const theta=delta(a,b);
    const u=Math.sin(a),v=Math.cos(a);
    const before=Math.hypot(m.x-p.x,m.z-p.z),after=Math.hypot(m.x-q.x,m.z-q.z);
    if(Math.abs(theta)>3.13){
      // The legs meet at an endpoint. The arc never runs beyond it.
      const r=Math.min(lane,before*.47,after*.47);
      for(let j=0;j<=20;j++){
        const t=j*Math.PI/20,d=(Math.sin(t)-1)*r,w=lane*Math.cos(t);
        out.push(new Vector3(m.x+u*d-v*w,m.y+d*(m.y-p.y)/before,m.z+v*d+u*w));
      }
      continue;
    }
    const half=Math.tan(.5*theta);
    if(Math.abs(theta)<.123){
      // Intersection of the two offset lines. The unmodified altitude
      // keeps corresponding points registered with the ramp surface.
      out.push(new Vector3(m.x-lane*(v-u*half),m.y,m.z+lane*(u+v*half)));
      continue;
    }
    const cut=Math.min(.455*before,.455*after,Math.abs(half)*Math.max(2.21,lane+1.87));
    const radius=-cut/half;
    const x=m.x-u*cut-v*radius,z=m.z-v*cut+u*radius;
    const y0=cut*(p.y-m.y)/before,y1=cut*(q.y-m.y)/after;
    const slices=Math.ceil(Math.abs(theta)*9);
    for(let j=0;j<=slices;j++){
      const t=j/slices,angle=a+theta*t;
      out.push(new Vector3(x+(radius-lane)*Math.cos(angle),
        m.y+(1-t)**2*y0+t*t*y1,z-(radius-lane)*Math.sin(angle)));
    }
  }
  return out;
}

export function preparePath(item:PopulationPath,lane=0):PreparedPath {
  if(!item.id||!Array.isArray(item.points)||!item.points.length||
    item.points.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))
    throw new Error('A population path has invalid coordinates.');
  const points:Vector3[]=[];
  for(const p of item.points){
    const v=new Vector3(...p);
    if(!points.length||v.distanceToSquared(points.at(-1)!)>1e-9)points.push(v);
  }
  const closed=item.closed;
  if(closed&&points.length>1&&points[0].distanceToSquared(points.at(-1)!)<1e-9)points.pop();
  const path=closed&&points.length>1&&lane>0?lanePath(points,lane):points;
  const lengths:number[]=[],headings:number[]=[],turns:number[]=[],grades:number[]=[];
  let total=0;
  for(let i=0;i<path.length;i++){
    lengths.push(total);
    const q=path[i+1]??(closed?path[0]:path[i]);
    headings.push(bearing(path[i],q));
    const length=path[i].distanceTo(q);
    grades.push(length?(q.y-path[i].y)/length:0);
    total+=length;
  }
  for(let i=0;i<path.length;i++){
    const end=!closed&&(i===0||i===path.length-1);
    turns.push(end?0:.5*delta(headings.at(i-1)!,headings[i]));
  }
  return {points:path,lengths,headings,turns,grades,total,closed};
}

/** Sample by the actual 3D length of the chosen lane. Blend the facing
 * through the angle bisector on both sides of each joint. This preserves
 * the speed along the ground and avoids a snap across the closing seam. */
export function travel(path:PreparedPath,distance:number,position:Vector3,tangent:Vector3,facing=0):number {
  const {points,lengths,headings,turns,grades,total,closed}=path;
  if(points.length===1||total<1e-5){
    position.copy(points[0]);tangent.set(0,0,0);
    return facing;
  }
  const phase=closed?distance%total:MathUtils.clamp(distance,0,total);
  const s=phase<0?phase+total:phase;
  let i=0,hi=points.length-1;
  while(i<hi){
    const mid=(i+hi+1)>>1;
    if(lengths[mid]>s)hi=mid-1;else i=mid;
  }
  if(!closed&&i===points.length-1)i--;
  const next=(i+1)%points.length;
  const left=s-lengths[i],right=(lengths[i+1]??total)-s;
  position.copy(points[i]).lerp(points[next],left/(left+right));
  const ease=Math.min(.73,.5*(left+right));
  const before=Math.max(0,1-left/ease),after=Math.max(0,1-right/ease);
  const yaw=headings[i]-turns[i]*before+turns[next]*after;
  // Roll from level paving onto a ramp with all four feet on the
  // same tangent plane. At each seam share both azimuth and pitch.
  const current=grades[i];
  const prev=!closed&&i===0?current:grades.at(i-1)!;
  const following=!closed&&next===points.length-1?current:grades[next];
  const slope=current+.5*(prev-current)*before+.5*(following-current)*after;
  const run=Math.sqrt(Math.max(0,1-slope*slope));
  tangent.set(run*Math.sin(yaw),slope,run*Math.cos(yaw));
  return yaw;
}
