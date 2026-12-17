import { test,expect } from '@playwright/test';
import { figure } from '../../src/figures';
import { cadence } from '../../src/renderer/pose';
import { poseBuffer } from './pose-buffer';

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
