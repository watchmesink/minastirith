import { expect,test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Portraits } from '../../src/portraits';
import { figure } from '../../src/figures';
import { poseBuffer } from './pose-buffer';
import { cadence,movementCode } from '../../src/renderer/pose';
import { envelope } from '../../scripts/traffic-space';

test('the timetable envelopes contain both animated meshes including sleeves, capes and wheels',async({page})=>{
  const data=await readFile('public/assets/figures.glb');
  const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const portraits=new Portraits(library.scene);
  const walkers=['citizen','artisan','merchant','matron','customer','porter','clerk','child','soldier','guard','citadel'];
  const mounts=['horse','rider','cart','wain','goat','dog','cow'];
  for(const kind of [...walkers,...mounts,'potter'])for(const detail of [true,false]){
    const g=figure(kind,detail,portraits),p=g.getAttribute('position'),j=g.getAttribute('joint');
    const probe:number[]=[];
    for(let i=0;i<p.count;i++)probe.push(p.getX(i),p.getY(i),p.getZ(i),j.getX(i),j.getY(i),j.getZ(i),j.getW(i));
    const buffer=await poseBuffer(page,probe);
    const moving=kind==='potter'||kind==='cow'?[]:mounts.includes(kind)?[.29,1.04,2.25]:[.66,1.46];
    const still=kind==='potter'?[2]:kind==='merchant'?[5]:['matron','customer','clerk'].includes(kind)?[1,3]:
      ['citadel','guard'].includes(kind)?[4]:[0,3];
    const tasks=moving.map(speed=>({speed,action:movementCode(kind,{kind,speed,scale:1,path:''})}));
    if(!['rider','cart','wain','horse','dog'].includes(kind)){
      for(const action of still)tasks.push({speed:0,action});
    }
    for(const {speed,action} of tasks){
      const [rate,length]=cadence(kind,speed,1);
      const bounds=await buffer.evaluate((pose,{action,rate,length})=>{
        let horizontal=0,forward=0,top=0,floor=1;
        for(let i=0;i<48;i++){
          const phase=i*Math.PI/24;
          const t=rate?phase/rate:i*.227;
          const out=pose(t,(i%5)*Math.PI*.4,rate,length,action);
          for(let k=0;k<out.length;k+=3){
            horizontal=Math.max(horizontal,Math.abs(out[k]));
            top=Math.max(top,out[k+1]);floor=Math.min(floor,out[k+1]);
            forward=Math.max(forward,Math.abs(out[k+2]));
          }
        }
        return {horizontal,forward,top,floor};
      },{action,rate,length});
      const label=kind+' detail='+detail+' speed='+speed+' action='+action;
      const [x,z,y]=envelope(kind==='citadel'?'guard':kind,speed);
      expect.soft(bounds.horizontal,label).toBeLessThanOrEqual(x);
      expect.soft(bounds.forward,label).toBeLessThanOrEqual(z);
      expect.soft(bounds.top,label).toBeLessThanOrEqual(y);
      expect.soft(bounds.floor,label).toBeGreaterThanOrEqual(-.0001);
    }
    await buffer.dispose();
    g.dispose();
  }
});
