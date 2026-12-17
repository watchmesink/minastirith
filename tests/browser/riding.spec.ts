import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Portraits } from '../../src/portraits';
import { figure } from '../../src/figures';
import { cadence,movementCode } from '../../src/renderer/pose';
import { poseBuffer } from './pose-buffer';

test('the actual GPU pose keeps both ends of the reins attached throughout a stride',async({page})=>{
  const data=await readFile('public/assets/figures.glb');
  const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const portraits=new Portraits(library.scene);
  for(const kind of ['rider','cart','wain']){
    const probe:number[]=[];
    const mounted=kind==='rider',rein=mounted?16:17,hand=mounted?12:14;
    const g=figure(kind,true,portraits),p=g.getAttribute('position'),j=g.getAttribute('joint');
    const coords=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)];
    expect([...g.getAttribute('normal').array].every(Number.isFinite)).toBeTruthy();
    for(const side of [-1,1])for(const end of [0,1]){
      // Find the nearest two surfaces in the exported study and the
      // generated costume. Exclude all vertices of the rein itself.
      const ref=end?[side*.093,1.511,mounted?1.302:2.902]:[side*.135,mounted?1.783:1.615,mounted?.458:-.139];
      const a:number[]=[],b:number[]=[];
      for(let i=0;i<p.count;i++){
        if(Math.hypot(...coords(i).map((x,k)=>x-ref[k]))>.072)continue;
        if(j.getW(i)===rein)a.push(i);
        if(j.getW(i)===(end?0:hand))b.push(i);
      }
      let pair:number[]=[],min=.07;
      for(const l of a)for(const r of b){
        const q=coords(r),d=Math.hypot(...coords(l).map((x,k)=>x-q[k]));
        if(d<min){pair=[l,r];min=d;}
      }
      expect(pair,kind+' side '+side+' end '+end).toHaveLength(2);
      for(const i of pair)probe.push(...coords(i),j.getX(i),j.getY(i),j.getZ(i),j.getW(i));
    }
    g.dispose();
    const buffer=await poseBuffer(page,probe);
    const speed=mounted?1.92:1.13,scale=1.05;
    const action=movementCode(kind,{kind,path:'',speed,scale});
    const [rate,length]=cadence(kind,speed,scale);
    const samples=await buffer.evaluate((pose,{rate,length,action})=>{
      let worst=0,lowest=Infinity,highest=-Infinity,down=Infinity,up=-Infinity;
      for(let i=0;i<48;i++){
        const out=pose(i*4*Math.PI/(rate*48),.73,rate,length,action);
        lowest=Math.min(lowest,out[1]);highest=Math.max(highest,out[1]);
        down=Math.min(down,out[7]);up=Math.max(up,out[7]);
        for(let j=0;j<out.length;j+=6)worst=Math.max(worst,
          Math.hypot(out[j]-out[j+3],out[j+1]-out[j+4],out[j+2]-out[j+5]));
      }
      return {worst,motion:highest-lowest,nod:up-down};
    },{rate,length,action});
    await buffer.dispose();
    expect(samples.motion,kind).toBeGreaterThan(mounted?.02:.006);
    expect(samples.nod,kind).toBeGreaterThan(.038);
    expect(samples.worst,kind).toBeLessThan(.012);
  }
});

test('four separate hooves or paws stay planted through stance at both detail levels',async({page})=>{
  const data=await readFile('public/assets/figures.glb');
  const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const portraits=new Portraits(library.scene);
  for(const kind of ['horse','cart','dog','goat','cow'])for(const close of [true,false]){
    const g=figure(kind,close,portraits),p=g.getAttribute('position'),j=g.getAttribute('joint');
    const feet=new Map<string,number>();
    for(let k=0;k<p.count;k++){
      if(Math.abs(j.getW(k))!==6)continue;
      const key=j.getX(k)+','+j.getZ(k);
      if(!feet.has(key)||p.getY(k)<p.getY(feet.get(key)!))feet.set(key,k);
    }
    expect(feet.size,kind).toBe(4);
    const probe:number[]=[];
    for(const i of feet.values())probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),j.getW(i));
    g.dispose();
    const buffer=await poseBuffer(page,probe);
    for(const speed of [.28,1.02,2.1]){
      const scale=kind==='dog'?.82:1.046;
      const [rate,length]=cadence(kind,speed,scale);
      const result=await buffer.evaluate((pose,{rate,length,speed,scale})=>{
        // A planted foot is stationary in road space while its local
        // coordinates move backwards. Inspect every pair of consecutive
        // contacts without assuming a particular phase or ordering.
        let min=1,max=0,slip=0;
        const counts=[0,0,0,0],lift=[0,0,0,0];
        const step=2*Math.PI/(96*rate);
        const prev:number[]=[];
        for(let i=0;i<=96;i++){
          const t=i*step,v=pose(t,0,rate,length,0);
          let floor=1;
          for(let n=0;n<4;n++){
            const h=v[n*3+1]*scale,z=t*speed+v[n*3+2]*scale;
            floor=Math.min(floor,h);
            lift[n]=Math.max(lift[n],h);
            if(h<1e-6){
              if(Number.isFinite(prev[n])){
                counts[n]++;
                slip=Math.max(slip,Math.abs(z-prev[n]));
              }
              prev[n]=z;
            }else prev[n]=NaN;
          }
          min=Math.min(min,floor);max=Math.max(max,floor);
        }
        return {min,max,slip,contact:Math.min(...counts),lift:Math.min(...lift)};
      },{rate,length,speed,scale});
      const label=kind+' '+close+' '+speed;
      expect(result.min,label).toBeGreaterThan(-.0001);
      expect(result.max,label).toBeLessThan(.0001);
      expect(result.lift,label).toBeGreaterThan(.019);
      expect(result.contact,label).toBeGreaterThan(43);
      expect(result.slip,label).toBeLessThan(.00002);
    }
    await buffer.dispose();
  }
});
