// Place travellers on a repeating timetable, once at asset export. The
// viewer only measures distance along a lane. It needs no neighbourhood
// search and does not drop contacts when a street leaves the viewport.
import { readFileSync } from 'node:fs';
import { envelope } from './traffic-space.ts';
import { preparePath } from '../src/population-path.ts';

const period=9216;
const gcd=(a,b)=>b?gcd(b,a%b):a;
const mod=(x,y)=>x-y*Math.floor(x/y);
// Use the sampled street width class to choose one of two passing
// lanes in each direction. No fourth lane on the narrow approaches.
function lane(a){
  const p=a.path;
  if(p==='errand-riders')return .635;
  if(p==='grand-route')return .557;
  if(p==='east-road')return a.kind==='rider'?4.35:a.speed>1?1.564:.484;
  if(p.startsWith('street-')){
    const outer=a.lane>({'street-5':.71,'street-4':.96}[p]??1.09);
    if(p==='street-5')return outer?1.153:.539;
    if(p==='street-4')return outer?1.43:.54;
    return outer?1.66:.557;
  }
  if(p.startsWith('yard-'))return .78;
  return a.lane||0;
}

// A whole number of circuits on each line lets us solve all crossings
// over the full common repeat period, including the return to time zero.
function circuits(path,width,total,speed){
  if(!total||!speed)return 0;
  if(path==='errand-riders'||path==='grand-route')return 1;
  if(path==='east-road')return width>3?8:4;
  if(path==='deliveries')return 6;
  if(path==='street-1'||path==='street-1-outer-1')return 4;
  if(path==='street-2')return width>1?4:5;
  if(path==='street-3')return 5;
  if(path==='street-4')return 6;
  if(path==='street-5')return 7;
  if(path==='street-6')return 6;
  if(path.startsWith('cross-lane-'))return total>270?24:path.endsWith('-0')?36:48;
  if(path==='market-errands')return 48;
  if(path.startsWith('citadel-guard-round-'))return Math.round(speed*period/total/18)*18;
  return Math.max(1,Math.round(speed*period/total));
}

function itineraries(data,check){
  const paths=new Map(data.paths.map(p=>[p.id,p]));
  const lines=new Map();
  for(const a of data.agents){
    if(a.kind==='bird')continue;
    const width=check?(a.lane??0):lane(a);
    if(!check&&width)a.lane=width;
    const key=a.path+'@'+width;
    if(!lines.has(key)){
      const path=preparePath(paths.get(a.path),width);
      if(!path.closed||Boolean(path.total)!==Boolean(a.speed))
        throw new Error('Ground track must be a loop or a single post: '+key);
      const turns=check&&a.speed?Math.round(a.speed*period/path.total):
        circuits(a.path,width,path.total,a.speed);
      const speed=path.total*turns/period;
      lines.set(key,{key,path,turns,speed,items:[],w:0,l:0,h:0,obstacles:new Map()});
    }
    const line=lines.get(key);
    if(check&&(!Number.isFinite(a.speed)||Math.abs(line.speed-a.speed)>1e-12))
      throw new Error('Lane speed cannot repeat in the common period: '+key);
    if(!(a.scale>0&&a.offset>=0&&a.offset<1))
      throw new Error('Invalid scale or phase on '+key);
    const [x,z,h]=envelope(a.kit??a.kind,a.speed);
    line.w=Math.max(line.w,x*a.scale);
    line.l=Math.max(line.l,z*a.scale);
    line.h=Math.max(line.h,h*a.scale);
    line.items.push(a);
    if(!check)a.speed=line.speed;
  }
  return [...lines.values()];
}

// Bound the yaw interpolation used by travel() throughout one chord.
// Extend both transverse axes by the maximum rotation of its rectangle.
function segments(line){
  const {points,lengths,headings,turns,grades,total}=line.path;
  const pitched=line.items.some(a=>['rider','cart','wain','horse'].includes(a.kind));
  const speed=line.speed||1;
  return points.map((p,i)=>{
    const k=(i+1)%points.length;
    const dir=line.turns?headings[i]:line.items[0].yaw??0;
    const s=Math.sin(dir),c=Math.cos(dir);
    const drift=Math.sin(Math.max(Math.abs(turns[i]),Math.abs(turns[k])));
    // The pitch at either end blends with its adjoining chord. On a
    // ramp a mounted traveller occupies extra space downhill.
    const grade=pitched?Math.max(Math.abs(grades.at(i-1)),Math.abs(grades[i]),Math.abs(grades[k])):0;
    const drop=line.l*grade,reach=line.l+grade*line.h;
    const w=line.w+drift*reach,l=reach+drift*line.w;
    const q=points[k],x=w*Math.abs(c)+l*Math.abs(s),z=w*Math.abs(s)+l*Math.abs(c);
    return {line,p,d:q.clone().sub(p),s,c,w,l,drop,
      start:lengths[i]/speed,duration:((lengths[i+1]??total)-lengths[i])/speed,
      x0:Math.min(p.x,q.x)-x,x1:Math.max(p.x,q.x)+x,
      y0:Math.min(p.y,q.y)-drop,y1:Math.max(p.y,q.y)+line.h+drop,
      z0:Math.min(p.z,q.z)-z,z1:Math.max(p.z,q.z)+z};
  });
}

// Clip the two independent chord parameters (u,v) by a half-plane.
// At the end the polygon contains precisely the pairs of positions
// at which the two bounding prisms overlap.
function clip(poly,a,b,k){
  const result=[];
  let p=poly.at(-1);
  if(!p)return result;
  let h=p[0]*a+p[1]*b-k;
  for(const q of poly){
    const g=q[0]*a+q[1]*b-k;
    if((g>0)!==(h>0)){
      const t=h/(h-g);
      result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
    }
    if(g<=0)result.push(q);
    h=g;p=q;
  }
  return result;
}
const unit=[[0,0],[1,0],[1,1],[0,1]];
function windowOfContact(a,b){
  const dx=a.p.x-b.p.x,dy=a.p.y-b.p.y,dz=a.p.z-b.p.z;
  let poly=unit;
  for(const axis of [a,b]){
    for(let i=0;i<2;i++){
      const x=i?axis.s:axis.c,z=i?axis.c:-axis.s;
      const span=t=>t.w*Math.abs(t.c*x-t.s*z)+t.l*Math.abs(t.c*z+t.s*x);
      const r=span(a)+span(b),d=dx*x+dz*z;
      const u=a.d.x*x+a.d.z*z,v=-b.d.x*x-b.d.z*z;
      poly=clip(clip(poly,u,v,r-d),-u,-v,r+d);
      if(!poly.length)return;
    }
  }
  poly=clip(clip(poly,a.d.y,-b.d.y,b.line.h-dy+a.drop+b.drop),-a.d.y,b.d.y,a.line.h+dy+a.drop+b.drop);
  if(!poly.length)return;
  let lo=Infinity,hi=-Infinity;
  for(const [u,v] of poly){
    const d=(a.start+u*a.duration)-(b.start+v*b.duration);
    lo=Math.min(lo,d);hi=Math.max(hi,d);
  }
  return [lo,hi];
}
function merged(ranges){
  const result=[];
  for(const r of ranges.sort((x,y)=>x[0]-y[0])){
    const p=result.at(-1);
    if(!p||p[1]<r[0])result.push([...r]);
    else p[1]=Math.max(p[1],r[1]);
  }
  return result;
}
function append(a,b,lo,hi){
  const m=a.obstacles;
  if(!m.has(b))m.set(b,[]);
  m.get(b).push([lo,hi]);
}
function conflicts(lines){
  const all=lines.flatMap(segments).sort((a,b)=>a.x0-b.x0);
  let pairs=0;
  for(let i=0;i<all.length;i++){
    const a=all[i];
    for(let j=i;j<all.length;j++){
      const b=all[j];
      if(b.x0>a.x1)break;
      if(a.z1<b.z0||a.z0>b.z1||a.y1<b.y0||a.y0>b.y1)continue;
      if(a.line===b.line&&a.line.items.length<2)continue;
      const range=windowOfContact(a,b);
      if(!range)continue;
      const [lo,hi]=range;
      append(a.line,b.line,lo,hi);
      append(b.line,a.line,-hi,-lo);
      pairs++;
    }
  }
  for(const a of lines)for(const [b,ranges] of a.obstacles)a.obstacles.set(b,merged(ranges));
  console.error(lines.length,'tracks,',all.length,'segments,',pairs,'windows before merging');
}

// Locations along a pair of lines can coincide again every gcd(P,Q)
// seconds in relative phase, where P and Q are their circuit times.
function blockedBy(a,b,time){
  const windows=a.obstacles.get(b);
  if(!windows)return [];
  const g=gcd(a.turns,b.turns);
  const count=b.turns/g,step=period/a.turns/count;
  const result=[];
  for(const [lo,hi] of windows){
    const d=mod(time+lo,step),len=hi-lo;
    for(let i=-1;i<=count;i++){
      const t=d+step*i;
      result.push([t,t+len]);
    }
  }
  return result;
}
function trySchedule(lines,walkers,riders){
  const active=lines.filter(x=>x.turns);
  // Reserve the ascent and the cross streets before distributing local
  // foot traffic. A crossing occupies several other lines at once.
  const order=line=>line.turns===1?-4:line.key.startsWith('cross-lane-')?-3:
    line.key.startsWith('deliveries')?-2:-line.obstacles.size/100;
  active.sort((a,b)=>order(a)-order(b));
  const placed=new Map();
  for(const a of active){
    const duration=period/a.turns;
    const blocked=[];
    for(const b of a.obstacles.keys()){
      for(const t of placed.get(b)??[])blocked.push(...blockedBy(a,b,t));
    }
    // The pair in the Healing garden alternate at its two ends. Find
    // a single opening long enough for both half-laps before assigning
    // either of them. Check their two phases again in verify().
    const pair=a.key.startsWith('healing-garden@')&&a.items.length===2;
    if(pair)for(const [lo,hi] of blocked.slice()){
      for(const sign of [-1,1])blocked.push([lo+sign*duration*.5,hi+sign*duration*.5]);
    }
    const group=[];
    const ordered=a.items.slice().sort((x,y)=>x.offset-y.offset);
    // Spread out the two long processions so they leave openings
    // for the more frequent local traffic. Keep the local groups.
    const stretch=a.key.startsWith('errand-')?riders:
      a.key.startsWith('grand-')?walkers:a.key.startsWith('street-') ? .52 : 0;
    for(const [i,item] of ordered.entries()){
      if(pair&&i===1){
        item.offset=mod(ordered[0].offset+.5,1);
        group.push(item.offset*duration);
        continue;
      }
      const prefer=item.offset;
      const want=(prefer+stretch*((i+.5)/ordered.length-prefer))*duration;
      const margin=.1; // seconds added on either side of each blocked interval
      let take=want,best=Infinity,cursor=0;
      const accept=(lo,hi)=>{
        if(hi<lo)return;
        const space=Math.min((hi-lo)*.35,4);
        const extra=stretch?space:0;
        for(const d of [-duration,0,duration]){
          const guess=Math.min(hi-extra,Math.max(lo+extra,want+d));
          const diff=Math.abs(guess-want-d)+(4-space)*(stretch?6:0);
          if(diff<best){best=diff;take=guess;}
        }
      };
      for(const [x,y] of merged(blocked)){
        if(x-margin>duration)break;
        accept(cursor,x-margin);
        cursor=Math.max(cursor,y+margin);
      }
      accept(cursor,duration);
      if(!Number.isFinite(best))return a.key;
      item.offset=mod(take/duration,1);
      group.push(take);
      blocked.push(...blockedBy(a,a,take));
    }
    placed.set(a,group);
  }
}

// A change on the main ascent can consume the last slot for a cart
// several streets away. Reuse the same contact windows while adjusting
// the spacing on the two longest routes. Restore local preferences on
// every attempt so the result does not depend on previous failures.
function arrange(lines){
  const travellers=lines.flatMap(line=>line.items);
  const preferred=travellers.map(a=>a.offset);
  let failed;
  for(let i=0;i<=20;i++)for(let j=0;j<=12;j++){
    travellers.forEach((a,k)=>{a.offset=preferred[k];});
    failed=trySchedule(lines,.90+.005*i,.75+.02*j);
    if(!failed)return;
  }
  throw new Error('Could not place all travellers, last blocked lane: '+failed);
}

// Test the published phases directly against every interval, including
// the wrap. Times differing by period / lcm(nA,nB) give exactly the same
// encounters. There is no time step here, even for crossing traffic.
function verify(lines){
  for(const a of lines){
    for(const [b,windows] of a.obstacles){
      if(!a.turns||!b.turns)throw new Error('Occupied post: '+a.key+' / '+b.key);
      const step=period*gcd(a.turns,b.turns)/(a.turns*b.turns);
      for(const p of a.items)for(const q of b.items){
        if(p===q)continue;
        const phase=period*(p.offset/a.turns-q.offset/b.turns);
        for(const [lo,hi] of windows){
          if(mod(phase-lo+.00001,step)<=hi-lo+.00002)
            throw new Error('Intersecting travellers: '+a.key+' / '+b.key);
        }
      }
    }
  }
  const report=check?console.log:console.error;
  report('Checked',lines.reduce((n,line)=>n+line.items.length,0),
    'ground actors over',period,'seconds.');
}

const check=process.argv.includes('--check');
const data=JSON.parse(readFileSync(check ? new URL('../public/population.json',import.meta.url) : 0,'utf8'));
const lines=itineraries(data,check);
conflicts(lines);
if(!check)arrange(lines);
verify(lines);
if(!check)process.stdout.write(JSON.stringify(data));
