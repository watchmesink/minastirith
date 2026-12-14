import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import clay from '../../assets/source/jar.json' with {type:'json'};
import { figure } from '../../src/figures';
import { movementCode } from '../../src/renderer/pose';
import { poseBuffer } from './pose-buffer';

type Agent={kind:string;path:string;speed:number;yaw:number;scale:number};
type Route={id:string;points:number[][]};

test('hands and sleeves clear all nine street counters during a complete gesture',async({page})=>{
  const data=JSON.parse(await readFile('public/population.json','utf8')) as {agents:Agent[],paths:Route[]};
  const here=new Map(data.paths.map(p=>[p.id,p.points[0]]));
  const traders=data.agents.filter(a=>/^stall-\d+-trader$/.test(a.path));
  const people=data.agents.filter(a=>a.path.startsWith('stall-')).map(a=>{
    const centre=traders.find(t=>t.path.split('-')[1]===a.path.split('-')[1])!;
    const [x,,z]=here.get(a.path)!,[u,,v]=here.get(centre.path)!;
    const c=Math.cos(centre.yaw),s=Math.sin(centre.yaw);
    const angle=a.yaw-centre.yaw;
    return {name:a.path,scale:a.scale,x:c*(x-u)-s*(z-v),z:s*(x-u)+c*(z-v)-.12,
      c:Math.cos(angle),s:Math.sin(angle),task:movementCode(a.kind,a)};
  });
  expect(traders.length).toBe(9);
  expect(people.length).toBe(27);
  for(const task of [5,1,2]){
    // All three shopper outfits share the same articulated sleeve.
    const geometry=figure(task===5?'merchant':task===1?'customer':'potter',true);
    const p=geometry.getAttribute('position'),j=geometry.getAttribute('joint');
    const probe:number[]=[];
    for(let i=0;i<p.count;i++)if(Math.abs(j.getW(i))===(task===2?9:10)){
      probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),j.getW(i));
    }
    expect(probe.length).toBeGreaterThan(4000);
    geometry.dispose();
    const buffer=await poseBuffer(page,probe);
    const report=await buffer.evaluate((pose,{task,actors})=>{
      let gap=Infinity,at='',min=Infinity,max=-Infinity;
      // The potter's two motions have rates 1.29 and 1.83. Their
      // common period includes 43 pitch cycles and 61 roll cycles.
      const count=task===2?1098:72;
      for(let frame=0;frame<count;frame++){
        const t=frame*2*Math.PI/(count*1.72*(task===2?.03:.77));
        const shared=task===2?null:pose(t,.414,0,0,task);
        for(const a of actors){
          const verts=shared??pose(t,.414,0,0,task,0,a.scale);
          for(let k=0;k<verts.length;k+=3){
            const x=a.x+(a.c*verts[k]+a.s*verts[k+2])*a.scale;
            // The stone apron lies 16 mm below the circle datum.
            const h=verts[k+1]*a.scale-.016;
            const z=a.z+(a.c*verts[k+2]-a.s*verts[k])*a.scale;
            const d=Math.max(Math.abs(x)-2.44,Math.abs(z-.69)-.56,h-1.0125);
            if(d<gap){gap=d;at=a.name+' frame '+frame+' xyz '+[x,h,z].map(n=>n.toFixed(3));}
            if(k===0&&a===actors[0]){min=Math.min(min,z);max=Math.max(max,z);}
          }
        }
      }
      return {gap,at,range:max-min};
    },{task,actors:people.filter(a=>a.task===task)});
    await buffer.dispose();
    expect(report.range).toBeGreaterThan(.001);
    expect.soft(report.gap,report.at).toBeGreaterThan(.001);
  }
});

test('both potters maintain the same contact patch throughout the turn',async({page})=>{
  const data=JSON.parse(await readFile('public/population.json','utf8')) as {agents:Agent[]};
  const scales=data.agents.filter(a=>a.kind==='potter').map(a=>a.scale);
  expect(scales.length).toBe(2);
  const geo=figure('potter',true);
  const p=geo.getAttribute('position'),j=geo.getAttribute('joint'),c=geo.getAttribute('pigment');
  const probe:number[]=[];
  for(let i=0;i<p.count;i++){
    if(Math.abs(j.getW(i))!==9||c.getW(i)!==2)continue;
    probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),j.getW(i));
  }
  geo.dispose();
  expect(probe.length/7).toBeGreaterThan(2000);
  const buffer=await poseBuffer(page,probe);
  const report=await buffer.evaluate((pose,{scales,clay})=>{
    const axis=clay.depth+clay.setback;
    let lo=Infinity,hi=-Infinity,min=Infinity,max=-Infinity;
    for(const scale of scales)for(let f=0;f<48;f++){
      const verts=pose(f*Math.PI*2/(48*1.72*1.29),.414,0,0,2,0,scale);
      const hand=[Infinity,Infinity];
      for(let k=0;k<verts.length;k+=3){
        const x=verts[k]*scale,h=verts[k+1]*scale+clay.floor-clay.base,z=verts[k+2]*scale;
        const radius=clay.radius*Math.sqrt(1-((h-clay.belly)/clay.rise)**2);
        const side=Number(x>0);
        hand[side]=Math.min(hand[side],Math.hypot(x,z-axis)-radius);
        if(k===0){min=Math.min(min,z);max=Math.max(max,z);}
      }
      lo=Math.min(lo,...hand);hi=Math.max(hi,...hand);
    }
    return {lo,hi,travel:max-min};
  },{scales,clay});
  await buffer.dispose();
  expect(report.lo).toBeGreaterThan(0);
  expect(report.hi).toBeLessThan(.0012);
  expect(report.travel).toBeGreaterThan(.018);
});
