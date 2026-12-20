import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import clay from '../../assets/source/jar.json' with {type:'json'};
import gear from '../../assets/source/windlass.json' with {type:'json'};
import { figure, Part } from '../../src/figures';
import { bucketPart, linePart, wheelPart } from '../../src/windlass';
import { carriedPart, gripPoint, lampArm, wick } from '../../src/handheld';
import { cadence, movementCode } from '../../src/renderer/pose';
import { poseBuffer } from './pose-buffer';

type Agent={kind:string;kit?:string;path:string;speed:number;yaw:number;scale:number};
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
      c:Math.cos(angle),s:Math.sin(angle),task:movementCode(a.kit??a.kind,a)};
  });
  expect(traders.length).toBe(9);
  expect(people.length).toBe(27);
  for(const task of [5,1,2,11]){
    // All three shopper outfits share the same articulated sleeve.
    const geometry=figure(task===5?'merchant':task===1?'customer':task===11?'basket':'potter',true);
    const p=geometry.getAttribute('position'),j=geometry.getAttribute('joint');
    const probe:number[]=[];
    for(let i=0;i<p.count;i++)if(Math.abs(j.getW(i))===(task===2?9:10)||Math.abs(j.getW(i))===carriedPart){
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

test('both ends of a handle follow the knuckles in conversation and at a walk',async({page})=>{
  for(const [kind,speed] of [['basket',0],['basket',1.31],['lampwright',0]] as const)for(const detail of [true,false]){
    const shape=figure(kind,detail);
    const rig=shape.getAttribute('joint');
    const probe:number[]=[];
    for(const part of [-Part.Forearm,-carriedPart]){
      let i=0;
      while(i<rig.count&&rig.getW(i)!==part)i++;
      expect(i).toBeLessThan(rig.count);
      const pivot=[rig.getX(i),rig.getY(i),rig.getZ(i),part];
      for(const x of [-.047,0,.047])probe.push(gripPoint[0]+x,gripPoint[1],gripPoint[2],...pivot);
      if(part===-carriedPart)probe.push(gripPoint[0],gripPoint[1]-lampArm.drop,gripPoint[2],...pivot);
    }
    shape.dispose();
    const buffer=await poseBuffer(page,probe);
    const flame=kind==='lampwright'?Array.from({length:120},(_,i)=>{
      const t=i*.092;
      return wick(new Vector3(),t,1.691,.5+.5*Math.sin(1.7*t)).toArray();
    }):[];
    const report=await buffer.evaluate((pose,{task,flame,cycle:[frequency,reach]})=>{
      let gap=0,tilt=0,low=Infinity,high=0,slip=0;
      for(let i=0;i<120;i++){
        const t=i*.092;
        const out=pose(t,1.691,frequency,reach,task,0,1,reach?[0,0,0,0]:[-.39,.126,.5+.5*Math.sin(1.7*t),1.01]);
        // Three points on the hand, three corresponding points on the
        // bar, then the load suspended from its centre.
        for(const k of [0,3,6])
          gap=Math.max(gap,Math.hypot(out[k]-out[k+9],out[k+1]-out[k+10],out[k+2]-out[k+11]));
        tilt=Math.max(tilt,Math.atan2(Math.hypot(out[12]-out[18],out[14]-out[20]),out[13]-out[19]));
        if(flame.length){
          const [x,y,z]=flame[i];
          slip=Math.max(slip,Math.hypot(out[18]-x,out[19]-y,out[20]-z));
        }
        low=Math.min(low,out[4]);high=Math.max(high,out[4]);
      }
      return {gap,tilt,low,travel:high-low,slip};
    },{task:movementCode(kind,{kind,speed,path:'',scale:1}),flame,cycle:cadence(kind,speed,1)});
    await buffer.dispose();
    expect(report.gap,kind).toBeLessThan(.0001);
    expect(report.slip,kind).toBeLessThan(.0001);
    expect(report.tilt,kind).toBeLessThan(.065);
    expect(report.low,kind).toBeGreaterThan(.64);
    expect(report.travel,kind).toBeGreaterThan(kind==='basket'?.005:.11);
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

test('the windlass keeps its grip, line and water level throughout a complete draw',async({page})=>{
  const data=JSON.parse(await readFile('public/population.json','utf8')) as {agents:Agent[],paths:Route[]};
  const worker=data.agents.find(a=>a.path==='market-windlass')!;
  expect(worker.scale).toBe(1);
  const task=movementCode(worker.kind,worker);
  const here=data.paths.find(p=>p.id===worker.path)!.points[0];
  const geometry=figure(worker.kind,true);
  const p=geometry.getAttribute('position'),j=geometry.getAttribute('joint'),c=geometry.getAttribute('pigment');
  const probe:number[]=[],tags:number[]=[];
  for(let i=0;i<p.count;i++){
    const part=j.getW(i);
    const hand=part===-Part.Forearm&&c.getW(i)===2;
    const other=part===Part.Forearm||part===Part.Leg;
    const grip=part===wheelPart&&p.getX(i)<gear.x-gear.hand+.058;
    if(hand||other||grip||part===linePart||part===bucketPart){
      probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),part);
      tags.push(other?4:hand?0:grip?1:part===bucketPart?2:3);
    }
  }
  geometry.dispose();
  const buffer=await poseBuffer(page,probe);
  const report=await buffer.evaluate((pose,{tags,task,gear,here})=>{
    const axis=gear.axis-gear.step;
    let low=Infinity,high=-Infinity,contact=0,inner=Infinity,cord=-Infinity,rotation=0,clearance=Infinity;
    for(let i=0;i<=192;i++){
      const out=pose(9.6*i/192,2.1,0,0,task);
      let bottom=Infinity,top=-Infinity,y=0,z=0,count=0,free=Infinity;
      for(let j=0;j<tags.length;j++){
        const h=out[j*3+1];
        if(tags[j]===1){y+=h;z+=out[j*3+2];count++;}
        if(tags[j]===2){bottom=Math.min(bottom,h);top=Math.max(top,h);}
        if(tags[j]===3)free=Math.min(free,h);
        if(tags[j]===4){
          const radius=Math.hypot(gear.x-out[j*3],gear.z-out[j*3+2]);
          clearance=Math.min(clearance,Math.max(h+gear.step-1.018,radius-1.28));
        }
      }
      y/=count;z/=count;
      let distance=Infinity;
      for(let j=0;j<tags.length;j++)if(!tags[j])
        distance=Math.min(distance,Math.hypot(out[j*3+1]-y,out[j*3+2]-z));
      const angle=(bottom+gear.step-gear.low)/gear.drum;
      rotation=Math.max(rotation,Math.hypot(y-axis-Math.cos(angle)*gear.throw,z-gear.z+Math.sin(angle)*gear.throw));
      contact=Math.max(contact,distance-.024);inner=Math.min(inner,distance);
      cord=Math.max(cord,free-top);
      low=Math.min(low,here[1]+bottom);high=Math.max(high,here[1]+bottom);
    }
    return {low,high,inner,contact,cord,rotation,clearance};
  },{tags,task,gear,here});
  await buffer.dispose();
  expect(report.clearance).toBeGreaterThan(.005);
  expect(report.rotation).toBeLessThan(.0002);
  expect(report.contact).toBeLessThan(.002);
  expect(report.inner).toBeGreaterThan(.018);
  expect(report.cord).toBeLessThan(0);
  expect(report.low+.314).toBeLessThan(71.97);
  expect(report.high).toBeGreaterThan(here[1]-gear.step+1.018);
  expect(report.high-report.low).toBeCloseTo(gear.draw,4);
});
