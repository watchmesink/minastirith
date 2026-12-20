import { execFileSync } from 'node:child_process';
import { envelope } from '../../scripts/traffic-space';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { frameView } from '../../src/camera-path';
import { preparePath, travel, type PopulationPath } from '../../src/population-path';
import { defences, sequence } from '../../src/tour';
import type { SceneManifest } from '../../src/types';

const scene:SceneManifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
const population=JSON.parse(readFileSync('public/population.json','utf8'));
const routes=new Map((population.paths as PopulationPath[]).map(row=>[row.id,row]));

it('checks every pair of published ground tracks over their full common period',()=>{
  const result=execFileSync(process.execPath,['--experimental-strip-types','scripts/arrange-traffic.mjs','--check'],
    {encoding:'utf8',stdio:['ignore','pipe','pipe']});
  expect(result).toContain('Checked 872 ground actors over 9216 seconds.');
},12000);

it('joins the full outward and return legs at constant speed without a position or heading jump',()=>{
  const lanes=new Set<string>();
  const before=new Vector3(),after=new Vector3(),tangent=new Vector3();
  let joints=0;
  for(const agent of population.agents){
    if(agent.kind==='bird'||!agent.speed)continue;
    const id=agent.path+'@'+(agent.lane??0);
    if(lanes.has(id))continue;
    lanes.add(id);
    const path=preparePath(routes.get(agent.path)!,agent.lane);
    expect(path.closed).toBe(true);
    const delta=.0001;
    for(const length of path.lengths){
      const a=travel(path,length-delta,before,tangent);
      const slope=tangent.y;
      const b=travel(path,length+delta,after,tangent);
      // Each side is travelled at one metre per metre of arc length.
      // Even an exact about-face cannot span more than twice the step.
      if(!(before.distanceTo(after)<2.001*delta&&Math.cos(a-b)>Math.cos(.001)&&Math.abs(slope-tangent.y)<.001))
        throw Error('Discontinuity on '+id+' at '+length);
      joints++;
    }
  }
  expect(joints).toBeGreaterThan(18000);
});

it('keeps boots and skirts on the market apron through both turns, clear of the raised kerb',()=>{
  const people=population.agents.filter((a:{path:string})=>a.path==='market-errands');
  expect(people.some((a:{kit:string})=>a.kit==='basket')).toBe(true);
  expect(people.some((a:{kit:string})=>a.kit==='carrier')).toBe(true);
  const p=new Vector3(),t=new Vector3();
  for(const lane of new Set<number>(people.map((a:{lane:number})=>a.lane))){
    const path=preparePath(routes.get('market-errands')!,lane);
    let gap=Infinity;
    for(let d=0;d<path.total;d+=.04){
      travel(path,d,p,t);
      // Include a full step on the rounded return. The inner edge of
      // the apron is just beyond the 300 mm wide kerb at r=200.50.
      gap=Math.min(gap,Math.hypot(p.x,p.z)-.38-200.65);
      if(Math.abs(p.y-71.104)>.001)throw Error('Incorrect apron height');
    }
    expect(gap).toBeGreaterThan(.05);
  }
});

it('keeps the cameras outside the traffic, for both orientations and during the tour',()=>{
  const seen=new Set<string>(),eyes:{id:string;point:Vector3}[]=[];
  for(const view of scene.viewpoints){
    const shots=[...sequence,...defences].filter(s=>s.id===view.id);
    for(let j=0;j<=58;j++){
      const {position}=frameView(view,1.36-.015*j);
      const key=view.id+':'+position.toArray().join(',');
      if(seen.has(key))continue;
      seen.add(key);
      eyes.push({id:view.id,point:position});
      for(const shot of shots){
        const dolly=new Vector3(...shot.dolly);
        for(let i=1;i<=24;i++)eyes.push({id:view.id+' (tour)',point:position.clone().addScaledVector(dolly,i/24)});
      }
    }
  }
  eyes.sort((a,b)=>a.point.y-b.point.y);
  const pos=new Vector3(),tangent=new Vector3(),a=new Vector3(),b=new Vector3();
  let visited=0;
  const closest:Record<string,number>={};
  for(const agent of population.agents){
    if(agent.kind==='bird')continue;
    const path=preparePath(routes.get(agent.path)!,agent.lane);
    const [width,length,height]=envelope(agent.kit??agent.kind,agent.speed);
    const scale=agent.scale;
    const reach=Math.hypot(width,length)*scale+.56;
    const {points,lengths,total}=path;
    for(let k=0;k<points.length;k++){
      a.copy(points[k]);b.copy(points[k+1]??(path.closed?points[0]:a));
      const bottom=Math.min(a.y,b.y)-.24,top=Math.max(a.y,b.y)+height*scale+.24;
      const left=Math.min(a.x,b.x)-reach,right=Math.max(a.x,b.x)+reach;
      const north=Math.min(a.z,b.z)-reach,south=Math.max(a.z,b.z)+reach;
      let lo=0,hi=eyes.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(eyes[mid].point.y<bottom)lo=mid+1;else hi=mid;
      }
      for(let j=lo;j<eyes.length;j++){
        const {id,point}=eyes[j];
        if(point.y>top)break;
        if(point.x<left||point.x>right||point.z<north||point.z>south)continue;
        const start=lengths[k],span=(lengths[k+1]??total)-start;
        // Include both sides of the tight return arcs and the closing seam.
        const steps=Math.max(1,Math.ceil(span/.10));
        for(let i=0;i<=steps;i++){
          const d=start+(span&&i===0 ? .00001 : span*i/steps);
          const yaw=travel(path,d,pos,tangent,agent.yaw);
          const co=Math.cos(yaw),si=Math.sin(yaw);
          const dx=point.x-pos.x,dy=point.y-pos.y,dz=point.z-pos.z;
          const gap=Math.max(Math.abs(co*dx-si*dz)-width*scale,
            Math.abs(si*dx+co*dz)-length*scale,-dy,dy-height*scale);
          visited++;
          if(gap<.16){
            const key=id+' / '+agent.path;
            closest[key]=Math.min(closest[key]??1,Number(gap.toFixed(4)));
          }
        }
      }
    }
  }
  expect(visited).toBeGreaterThan(1000);
  expect(closest).toEqual({});
},15000);
