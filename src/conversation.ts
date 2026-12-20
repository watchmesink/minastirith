import { MathUtils } from 'three';
import { stature } from './stature';
import type { PopulationData } from './life';
import type { PopulationPath } from './population-path';

type Person=PopulationData['agents'][number];
export type Exchange={
  seat:number;
  duration:number;
  start:number;
  bearings:{yaw:number;pitch:number}[];
};

function eyes(a:Person){
  const height=a.kind==='child'?1.61*stature.child:a.kit==='seated'?1.361:1.61;
  return height*a.scale;
}

function towards(actor:Person,[x,y,z]:number[],[u,h,v]:number[],height:number){
  const azimuth=(actor.yaw??0)-Math.atan2(u-x,v-z);
  return {
    yaw:MathUtils.clamp(Math.atan2(Math.sin(azimuth),Math.cos(azimuth)),-1.01,1.01),
    pitch:MathUtils.clamp(Math.atan2(y+eyes(actor)-h-height,Math.hypot(u-x,v-z)),-.5,.57),
  };
}

/** Measure the participants first, before batching by costume splits up a family.
 * Each group owns a clock. A look from the porch or a child's eye level can
 * follow a different vertical angle from that of the other participant. */
export function conversations(agents:Person[],paths:Map<string,PopulationPath>){
  const groups=new Map<string,Person[]>();
  for(const a of agents)if(a.group){
    const people=groups.get(a.group)??[];
    people.push(a);
    groups.set(a.group,people);
  }
  const exchanges=new Map<Person,Exchange>();
  for(const a of agents)if(a.watch?.length){
    const origin=paths.get(a.path)!.points[0];
    const bearings=a.watch.map(target=>towards(a,origin,target,0));
    const phase=Math.abs(origin[2]*.731+origin[1]*.162);
    // A watch has targets in place of speaking turns.
    exchanges.set(a,{seat:-1,duration:3.46+phase%2.1,start:phase,bearings});
  }
  for(const [key,people] of groups){
    if(people.length<2)continue;
    let seed=13;
    for(const ch of key)seed=(seed*31+ch.charCodeAt(0))%65521;
    const start=(seed*.754877666%1)*people.length;
    const duration=2.76+(seed*.618033989%1)*1.381;
    for(const [seat,actor] of people.entries()){
      const origin=paths.get(actor.path)!.points[0];
      const bearings=people.map(other=>towards(actor,origin,paths.get(other.path)!.points[0],eyes(other)));
      exchanges.set(actor,{seat,duration,start,bearings});
    }
  }
  return exchanges;
}

const ease=MathUtils.smoothstep;
export type Attention=[yaw:number,pitch:number,speech:number,nod:number];

/** Look towards the next speaker slightly before the turn changes.
 * A short gesture leads the reply. Listeners acknowledge it with a nod.
 * Evaluate only for visible people, once per frame, also for the shadow. */
export function attend(group:Exchange,time:number,out:Attention){
  const {start,seat,duration,bearings}=group;
  const moment=start+time/duration;
  const n=bearings.length;
  const turn=Math.floor(moment);
  const t=moment-turn;
  const speaker=turn%n;
  const talking=speaker===seat;
  const look=(i:number)=>{
    const source=i%n;
    return bearings[source===seat?(source+1)%n:source];
  };
  const old=look(turn),next=look(turn+1);
  const glance=ease(t,.817+.016*seat,.978+.01*seat);
  out[0]=old.yaw+(next.yaw-old.yaw)*glance;
  out[1]=old.pitch+(next.pitch-old.pitch)*glance;
  if(seat<0){
    out[2]=0;
    out[3]=-1;
    return out;
  }
  const beat=ease(t,.039,.223)*(1.-ease(t,.612,.898));
  out[2]=talking?beat*(.77+.154*Math.cos(21*t)+.061*Math.sin(10*t)):0;
  // The non-zero base distinguishes a listener from an ungrouped passer-by.
  const pause=t-.078*((seat+n-speaker)%n);
  out[3]=1+(talking?.033*beat*Math.sin(16*t):.102*ease(pause,.401,.498)*(1-ease(pause,.498,.59)));
  return out;
}
