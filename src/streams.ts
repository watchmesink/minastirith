import spec from '../assets/source/rills.json';
import { riverCentre, riverScale } from './geography';

// The same station equations as the terrain exporter (assets/source/rills.py).
// x increases eastwards down the channel. Distances and heads are in metres.
type Profile = typeof spec[number];

export function course(p:Profile,x:number):number {
  const i=p.phase;
  const z=p.z0+p.slope*x+80*Math.sin(x/226+i)+23*Math.sin(x/71+1.45*i)
    +6.32*Math.sin(x/19+i*2.3)+1.43*Math.sin(x/7+i);
  if(!p.outlet)return z;
  const [a,b,x0,z0,k]=p.outlet;
  const u=unit((x-a)/(b-a));
  return z+(z0+(x-x0)*k-z)*u*u*(3-2*u);
}

export const streams = spec.map(p=>{
  for(let end=0;end<18000;end+=4){
    const z=course(p,end);
    if(riverCentre(z)-end<144*riverScale(z))return {...p,end};
  }
  throw new Error('The stream misses Anduin');
});

function unit(t:number):number { return Math.max(0,Math.min(1,t)); }

export function streamLevel(p:typeof streams[number],x:number):number {
  const t=unit((x-p.start)/(p.end-p.start));
  const upland=Math.max(0,(p.foot-x)/(p.foot-p.start));
  const u=unit((x-p.end+872)/852);
  return p.rise*upland**2.19-.47-3.41*t-.83*u*u*(3-2*u);
}

/** Find the one stream within reach of a 4 m scatter cell. */
export function nearBrook(x:number,z:number){
  return streams.find(p=>x>p.start-4&&x<p.end+4&&Math.abs(z-course(p,x))<14);
}

/** At the river mouth favour the broad surface. On the steepest reaches
 * only a few metres share one mirror. Snap to 4 cm to reuse that pass
 * while the eye travels along a nearly level stretch of water. */
export function streamPlane({x,y,z}:{x:number;y:number;z:number}):number|null {
  if(y< -4.65||y>104||x< -1080||x>10880)return null;
  for(const p of streams){
    if(x<p.start||x>p.end-89||Math.abs(z-course(p,x))>95)continue;
    const level=Math.round(25*streamLevel(p,x))*.04;
    if(y>level+.055&&level> -4.6)return level;
  }
  return null;
}
