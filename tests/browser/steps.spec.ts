import { test,expect } from '@playwright/test';
import { figure, Part } from '../../src/figures';
import { ballCentre,ballPart } from '../../src/play';
import { stature } from '../../src/stature';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Portraits } from '../../src/portraits';
import { studies } from '../../src/speech';
import type { PopulationData } from '../../src/life';
import green from '../../assets/source/green.json' with {type:'json'};
import { cadence, movementCode } from '../../src/renderer/pose';
import { poseBuffer } from './pose-buffer';

test('the lips seal in a pause and open only on the speaking face',async({page})=>{
  const data=await readFile('public/assets/figures.glb');
  const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const portraits=new Portraits(library.scene);
  for(const kind of [...studies.map(name=>'face-'+name),'matron','child','seated']){
    const shape=figure(kind,true,portraits);
    const p=shape.getAttribute('position'),rig=shape.getAttribute('joint');
    const pigment=shape.getAttribute('pigment'),lips=shape.getAttribute('lips');
    const edges=new Map<string,number[]>(),probe:number[]=[],tags:number[]=[],weights:number[]=[];
    for(let i=0;i<p.count;i++){
      if(lips.getY(i)!==0||!lips.getX(i))continue;
      const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
      const group=edges.get(key)??[];
      group.push(i);
      edges.set(key,group);
    }
    for(const pair of edges.values()){
      if(pair.length!==2||lips.getX(pair[0])*lips.getX(pair[1])>=0)continue;
      for(const i of pair.sort((a,b)=>lips.getX(b)-lips.getX(a))){
        probe.push(p.getX(i),p.getY(i),p.getZ(i),rig.getX(i),rig.getY(i),rig.getZ(i),rig.getW(i));
        tags.push(pigment.getW(i));
        weights.push(lips.getX(i),0);
      }
    }
    shape.dispose();
    expect(tags.length,kind).toBeGreaterThan(12);
    const buffer=await poseBuffer(page,probe,tags,weights);
    const report=await buffer.evaluate((pose,task)=>{
      let shut=0,peak=0,beats=0,open=false;
      for(let j=0;j<180;j++){
        for(const active of [0,.9]){
          const out=pose(j/60,1.9,0,0,task,0,1,[.4,-.14,active,1.06]);
          let gap=0;
          for(let k=0;k<out.length;k+=6)gap=Math.max(gap,out[k+1]-out[k+4]);
          if(!active)shut=Math.max(shut,gap);
          else{
            peak=Math.max(peak,gap);
            if(gap>.003&&!open){beats++;open=true;}
            if(gap<.0001)open=false;
          }
        }
      }
      return {shut,peak,beats};
    },kind==='seated'?6:1);
    await buffer.dispose();
    expect(report.shut,kind).toBeLessThan(.00001);
    expect(report.peak,kind).toBeGreaterThan(.005);
    expect(report.peak,kind).toBeLessThan(.009);
    expect(report.beats,kind).toBeGreaterThanOrEqual(4);
  }
});

test('the planted foot holds its ground on streets, ascents and descents',async({page})=>{
  for(const kind of ['merchant','child']){
    const g=figure(kind,true);
    const p=g.getAttribute('position'),j=g.getAttribute('joint');
    const probe:number[]=[];
    for(const side of [1,-1])for(let i=0;i<p.count;i++)if(p.getY(i)<.001&&j.getW(i)===side){
      probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),side);
    }
    g.dispose();
    expect(probe.length).toBeGreaterThan(100);
    const buffer=await poseBuffer(page,probe);
    const walks=[.32,.93,1.53].flatMap(speed=>[-.185,0,.185].map(grade=>{
      const scale=kind==='child'?.92:1.067;
      const [rate,length]=cadence(kind,speed,scale);
      return {speed,rate,length,grade,scale};
    }));
    const records=await buffer.evaluate((pose,walks)=>walks.map(({speed,rate,length,grade,scale})=>{
      let low=Infinity,air=0,lift=0,slip=0,error=0;
      const c=1/Math.hypot(grade,1),s=grade*c;
      const start=pose(0,0,rate,length,0,s);
      const rest=start[2]*c+start[1]*s;
      for(let frame=0;frame<128;frame++){
        const phase=frame*Math.PI/64;
        const verts=pose(phase/rate,0,rate,length,0,s);
        const half=verts.length/2;
        const above=(i:number)=>(verts[i]*c-verts[i+1]*s)*scale;
        let foot=Infinity,other=Infinity;
        for(let j=1;j<half;j+=3){
          foot=Math.min(foot,above(j));
          other=Math.min(other,above(j+half));
        }
        low=Math.min(low,foot,other);
        air=Math.max(air,Math.min(foot,other));
        lift=Math.max(lift,foot,other);
        // Undo forward travel along the incline to measure sliding in
        // the street frame. Check every vertex of the planted sole.
        const angle=phase>Math.PI?phase-2*Math.PI:phase;
        if(Math.abs(angle)<Math.PI/2+.001){
          const travel=verts[2]*c+verts[1]*s-rest;
          slip=Math.max(slip,Math.abs(travel*scale+speed*angle/rate));
          for(let i=1;i<half;i+=3)error=Math.max(error,Math.abs(above(i)));
        }
      }
      return {low,air,lift,slip,error};
    }),walks);
    await buffer.dispose();
    for(const r of records){
      expect(r.low).toBeGreaterThan(-.001);
      expect(r.air).toBeLessThan(.001);
      expect(r.slip).toBeLessThan(.001);
      expect(r.error).toBeLessThan(.001);
      expect(r.lift).toBeGreaterThan(.034);
    }
  }
});

test('both observers follow the ball from the step and the lawn through two passes',async({page})=>{
  const data:PopulationData=JSON.parse(await readFile('public/population.json','utf8'));
  const watchers=data.agents.filter(a=>a.path==='play-watching'||a.path==='play-friend');
  expect(watchers).toHaveLength(2);
  const centre=ballCentre.map(x=>x*stature.child);
  const ball=await poseBuffer(page,[...centre,...centre,ballPart]);
  const neck=stature.neck*stature.child;
  const face=await poseBuffer(page,[0,neck,0,0,neck,0,Part.Head,0,neck,.09,0,neck,0,Part.Head]);
  const path=await ball.evaluate((pose,game)=>Array.from({length:122},(_,i)=>{
    const out=pose(i*game.interval/60,1.21,0,0,8,0,game.scale);
    return [game.x,game.grassFloor+game.scale*out[1],game.grass+game.scale*out[2]];
  }),green);
  for(const a of watchers){
    const [x,y,z]=data.paths.find(p=>p.id===a.path)!.points[0];
    const action=movementCode(a.kit??a.kind,a);
    const result=await face.evaluate((pose,{a,root,dt,path,unit,action})=>{
      const [x,y,z,yaw]=root,c=Math.cos(yaw),s=Math.sin(yaw);
      let widest=0;
      for(const [i,[u,h,v]] of path.entries()){
        const out=pose(i*dt,1.437,0,0,action,0,a.scale,undefined,root);
        const dx=out[3]-out[0],dy=out[4]-out[1],dz=out[5]-out[2];
        const x1=c*(u-x)-s*(v-z),y1=h-y-1.593*a.scale*unit,z1=s*(u-x)+c*(v-z);
        const dot=(x1*dx+y1*dy+z1*dz)/(Math.hypot(dx,dy,dz)*Math.hypot(x1,y1,z1));
        widest=Math.max(widest,Math.acos(Math.min(1,dot)));
      }
      return widest;
    },{a,root:[x,y,z,a.yaw!] as [number,number,number,number],dt:green.interval/60,path,unit:stature.child,action});
    expect.soft(result,a.path).toBeLessThan(.165);
  }
  await ball.dispose();
  await face.dispose();
});

test('the pass crosses the steps under gravity and meets both pairs of hands',async({page})=>{
  const players=['pitcher','catcher'];
  const times=[0,.031,.2,.4,.6,.8,.987,1,1.14,1.71,2.1,2.47,2.72,green.interval-.001];
  const frames=[0,green.interval].flatMap(a=>times.map(t=>t+a));
  for(const detail of [true,false]){
    // Read back the fingers and the leather surface. Counting the raised
    // stitches again would shift the measured centre as the ball spins. A single
    // ball in the lower player's mesh makes the handoff independent of LOD.
    const probes=await Promise.all(players.map(async (kind,actor)=>{
      const g=figure(kind,detail);
      const p=g.getAttribute('position'),j=g.getAttribute('joint'),c=g.getAttribute('pigment');
      const vertices:number[]=[],tags:number[]=[];
      for(let i=0;i<p.count;i++){
        const part=j.getW(i),hand=Math.abs(part)===Part.Work&&c.getW(i)===2;
        if(!hand&&(part!==ballPart||c.getX(i)>.6))continue;
        vertices.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),part);
        tags.push(hand?Math.sign(part):0);
      }
      g.dispose();
      const buffer=await poseBuffer(page,vertices);
      const samples=await buffer.evaluate((pose,{frames,actor,green,tags})=>frames.map(t=>{
        const out=pose(t+1.971,actor*4.77,0,0,8+actor,0,green.scale);
        const point=(k:number)=>[out[k*3]*green.scale,out[k*3+1]*green.scale+(actor?green.porchFloor:green.grassFloor),
          (actor?green.porch:green.grass)+out[k*3+2]*green.scale*(actor?-1:1)];
        const left:number[][]=[],right:number[][]=[];
        let y=0,z=0,n=0;
        for(let i=0;i<tags.length;i++){
          const p=point(i);
          if(tags[i]){(tags[i]<0?left:right).push(p);continue;}
          y+=p[1];z+=p[2];n++;
        }
        return {hands:[left,right],y:y/n,z:z/n};
      }),{frames,actor,green,tags});
      await buffer.dispose();
      return samples;
    }));
    for(const [k,t] of frames.entries()){
      const {y,z}=probes[0][k];
      const q=t%green.interval;
      const which=t<green.interval?0:1;
      if(q>0&&q<green.flight){
        const {y:a,z:b}=probes[0][which*times.length];
        const dy=which?green.grassFloor-green.porchFloor:green.porchFloor-green.grassFloor;
        expect(y).toBeCloseTo(a+dy*q/green.flight+4.905*q*(green.flight-q),3);
        expect(z).toBeCloseTo(b+(green.porch+green.grass-2*b)*q/green.flight,3);
      }else{
        const owner=q===0?which:1-which;
        for(const hand of probes[owner][k].hands){
          const nearest=Math.min(...hand.map(([x,h,d])=>Math.hypot(x,h-y,d-z)));
          const gap=nearest-green.radius*green.scale*stature.child;
          expect.soft(gap,'player '+owner+' at '+t).toBeLessThan(.009);
          expect.soft(gap,'player '+owner+' at '+t).toBeGreaterThan(detail?-.011:-.025);
        }
      }
    }
  }
});
