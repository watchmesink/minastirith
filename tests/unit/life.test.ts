import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Portraits } from '../../src/portraits';
import { Radiance } from '../../src/renderer/radiance';
import { FountainSpray, springs } from '../../src/renderer/springs';
import { LifeSystem } from '../../src/life';
import { figure, Part } from '../../src/figures';
import { attend, conversations } from '../../src/conversation';
import type { PopulationData } from '../../src/life';

describe('conversations at street level',()=>{
  it('lights the moving horn lantern at dusk and removes its pool when the shop leaves the view',()=>{
    const scene=new THREE.Scene(),light=new Radiance(),camera=new THREE.PerspectiveCamera(54,1,.05,30);
    const data:PopulationData={
      version:1,
      paths:[{id:'bench',points:[[3,.18,-4]],closed:true},{id:'buyer',points:[[4.6,.18,-4]],closed:true}],
      agents:['lampwright','customer'].map((kind,i)=>({
        kind,path:i?'buyer':'bench',group:'shop',offset:0,speed:0,scale:1.04,tint:[1,1,1],yaw:i?-1.57:1.57,
      })),
    };
    camera.position.set(3.4,1.4,0);
    const life=new LifeSystem(scene,data,'balanced',camera,light);
    const lamp=light.handLamp.value;
    expect(lamp.w).toBe(0);
    light.dusk.value=1;
    life.update(0,0);
    expect(lamp.w).toBeCloseTo(.5);
    light.dusk.value=0;
    light.night.value=true;
    const heights=[];
    for(let i=0;i<120;i++){
      life.update(0,i*.085);
      heights.push(lamp.y);
      expect(lamp.w).toBeGreaterThan(.92);
      expect(lamp.w).toBeLessThan(1.08);
      expect(lamp.x).toBeGreaterThan(3.29);
      expect(lamp.x).toBeLessThan(3.65);
      expect(Math.abs(lamp.z+4)).toBeLessThan(.35);
    }
    expect(Math.max(...heights)-Math.min(...heights)).toBeGreaterThan(.11);
    camera.rotation.y=Math.PI;
    life.update(0);
    expect(lamp.w).toBe(0);
    camera.rotation.y=0;
    life.update(0);
    expect(lamp.w).toBeGreaterThan(.92);
    life.dispose();
    expect(lamp.w).toBe(0);
  });
  it('looks down from the gallery at all three road positions without speaking or nodding',()=>{
    const watch:PopulationData['agents'][number]={
      kind:'guard',path:'upper',yaw:Math.PI/2,offset:0,speed:0,scale:1,tint:[1,1,1],
      watch:[[100,0,0],[150,0,15],[150,1,-15]],
    };
    const focus=conversations([watch],new Map([['upper',{id:'upper',points:[[20,30,0]],closed:true}]]));
    const post=focus.get(watch)!;
    expect(post.bearings[0].yaw).toBeCloseTo(0);
    expect(post.bearings[0].pitch).toBeCloseTo(Math.atan2(31.61,80));
    const seen=new Set<number>();
    for(let i=0;i<500;i++){
      const gaze=attend(post,i*post.duration*.01,[0,0,0,0]);
      expect(gaze.slice(2)).toEqual([0,-1]);
      const target=post.bearings.findIndex(b=>b.yaw===gaze[0]&&b.pitch===gaze[1]);
      if(target>=0)seen.add(target);
    }
    expect(seen.size).toBe(3);
  });
  const people:PopulationData={
    version:1,
    paths:[
      {id:'seat-a',points:[[-.2,0,0]],closed:true},
      {id:'adult-b',points:[[.31,0,1.92]],closed:true},
      {id:'young-c',points:[[-1.42,0,1.3]],closed:true},
    ],
    agents:['seat-a','adult-b','young-c'].map((path,i)=>({
      kind:i===2?'child':'citizen',kit:i===0?'seated':undefined,group:'porch',path,speed:0,scale:i===2?.86:1,offset:0,
      yaw:[0,Math.PI,1.7][i],tint:[1,1,1],
    })),
  };
  it('alternates speakers and looks up from the seat or down to the child',()=>{
    const groups=conversations(people.agents,new Map(people.paths.map(p=>[p.id,p])));
    const actors=people.agents.map(a=>groups.get(a)!);
    expect(actors).toHaveLength(3);
    const {duration,start}=actors[0];
    for(let i=0;i<3;i++){
      const time=duration*(3+i+.381-start);
      const poses=actors.map(a=>attend(a,time,[0,0,0,0]));
      expect(poses.map(p=>p[2]>.5)).toEqual(actors.map((_,j)=>i===j));
      if(i===1){
        expect(poses[0][1]).toBeLessThan(-.073);
        expect(poses[0][0]).toBeLessThan(-.186);
      }
      if(i===2){
        expect(poses[0][1]).toBeGreaterThan(.073);
        expect(poses[0][0]).toBeGreaterThan(.5);
      }
      for(const actor of actors){
        const change=duration*(4+i-start);
        const a=attend(actor,change-.0001,[0,0,0,0]);
        const b=attend(actor,change+.0001,[0,0,0,0]);
        for(let i=0;i<4;i++)expect(a[i]).toBeCloseTo(b[i],9);
      }
    }
  });
  it('keeps all participants when reducing the density of a crowd',()=>{
    const scene=new THREE.Scene();
    const life=new LifeSystem(scene,people,'low');
    let active=0;
    scene.traverse(mesh=>{
      if(!(mesh instanceof THREE.InstancedMesh))return;
      const focus=mesh.geometry.getAttribute('attention');
      if(focus)for(let i=0;i<mesh.count;i++)if(focus.getW(i)>.5)active++;
    });
    expect(active).toBe(3);
    life.dispose();
  });
});

describe('standing inhabitants',()=>{
  // Measure the built meshes, including boots and fingertips. A correct
  // skeleton alone cannot catch outsized sleeves or missing distant hands.
  function measure(kind:string,detail:boolean){
    const body=figure(kind,detail);
    const p=body.getAttribute('position'),joint=body.getAttribute('joint');
    let hip=0,shoulder=0,span=0,height=0,sole=0,tip=Infinity,forward=0,width=0;
    for(let i=0;i<p.count;i++){
      const part=Math.abs(joint.getW(i)),y=p.getY(i);
      height=Math.max(height,y);
      if(part===Part.Leg){
        hip=joint.getY(i);
        if(y<.03)sole=Math.max(sole,2*Math.abs(p.getX(i)-joint.getX(i)));
      }
      if(part===Part.Forearm||part===Part.Arm)width=Math.max(width,2*Math.abs(p.getX(i)));
      if(part===Part.Forearm){
        shoulder=joint.getY(i);
        span=Math.max(span,2*Math.abs(joint.getX(i)));
        tip=Math.min(tip,y);
        forward=Math.max(forward,p.getZ(i));
      }
    }
    body.dispose();
    return {hip,shoulder,span,height,sole,tip,forward,width};
  }

  it.each(['citizen','artisan','clerk','porter','matron','customer','guard','child'])(
    'keeps the hips near mid-height and the hands beside the thighs for %s',kind=>{
      const near=measure(kind,true),far=measure(kind,false);
      for(const {hip,shoulder,height,tip,forward,sole,width} of [near,far]){
        expect(hip/height).toBeGreaterThan(.48);
        expect(hip/height).toBeLessThan(.54);
        expect(shoulder/height).toBeGreaterThan(.73);
        expect(width/height).toBeLessThan(.34);
        expect(tip/height).toBeGreaterThan(.35);
        expect(tip/height).toBeLessThan(.4);
        expect(forward/height).toBeLessThan(.07);
        expect(sole/height).toBeLessThan(.073);
      }
      expect(far.span).toBeCloseTo(near.span,5);
      expect(Math.abs(far.tip-near.tip)).toBeLessThan(.015);
      expect(Math.abs(far.height-near.height)).toBeLessThan(.025);
    });

  it('fits the shoulders to different frames at the same adult height',()=>{
    const narrow=measure('matron',true),middle=measure('citizen',true),broad=measure('guard',true);
    expect(narrow.shoulder).toBeCloseTo(broad.shoulder,5);
    expect(narrow.span).toBeLessThan(middle.span);
    expect(broad.span).toBeGreaterThan(middle.span);
  });
});

describe('instanced city life',()=>{
  it.each([
    ['guard','watchman','clean','bearded',2],
    ['customer','basket','parted','silver',3],
    ['child','child','youth','braided',4],
  ] as const)('keeps the %s portrait and hat registered across the detail boundary',async(kind,kit,first,second,fit)=>{
    const data=await readFile('public/assets/figures.glb');
    const library=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    const portraits=new Portraits(library.scene);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(83,1,.3,1000);
    const paths=Array.from({length:16},(_,i)=>({id:'sentry-'+i,points:[[i%2,0,-12-i*4]],closed:false}));
    const agents=paths.map(({id})=>({kind,kit,group:'watch',path:id,
      speed:0,scale:1,offset:0,yaw:0,tint:[1,1,1] as [number,number,number]}));
    const life=new LifeSystem(scene,{version:1,paths,agents},'balanced',camera,undefined,portraits);
    const mesh=(name:string)=>scene.getObjectByName('Population_'+name) as THREE.InstancedMesh;
    const bodies=mesh(kit),heads=['face-'+first,'face-'+second].map(mesh);
    expect(heads.every(m=>m.count>1&&m.layers.isEnabled(5))).toBe(true);
    const blocks=new Map<number,number>();
    for(const z of [0,20,45,95,0]){
      camera.position.z=z;
      life.update(.04);
      expect(bodies.count+mesh(kit+'_distant').count).toBe(16);
      expect(heads[0].count+heads[1].count).toBe(bodies.count);
      const slots=new Set<number>();
      for(const h of heads)for(let i=0;i<h.count;i++){
        const row=Array.from({length:bodies.count},(_,j)=>j)
          .find(j=>bodies.instanceMatrix.array[j*16+14]===h.instanceMatrix.array[i*16+14]);
        expect(row).toBeDefined();
        slots.add(row!);
        const block=h===heads[0]?fit:1;
        expect(h.geometry.getAttribute('hatBlock').getX(i)).toBe(block);
        expect(bodies.geometry.getAttribute('hatBlock').getX(row!)).toBe(block);
        blocks.set(bodies.instanceMatrix.array[row!*16+14],block);
        for(const name of ['gait','attention','costume']){
          const x=h.geometry.getAttribute(name),y=bodies.geometry.getAttribute(name);
          for(let k=0;k<4;k++)expect(x.getComponent(i,k)).toBe(y.getComponent(row!,k));
        }
      }
      expect(slots.size).toBe(bodies.count);
      const far=mesh(kit+'_distant');
      for(let i=0;i<far.count;i++){
        const depth=far.instanceMatrix.array[i*16+14];
        if(blocks.has(depth))expect(far.geometry.getAttribute('hatBlock').getX(i)).toBe(blocks.get(depth));
      }
    }
    life.dispose();
  });
  it('shares meshes by actor kit, follows routes, reduces performance density, and disposes',()=>{
    const scene=new THREE.Scene();
    const data={version:1,paths:[
      {id:'street',points:[[0,0,0],[10,0,0]],closed:true},
      {id:'sky',points:[[0,8,2],[0,8,12]],closed:true},
    ],agents:[
      ...Array.from({length:4},()=>({kind:'citizen',path:'street',offset:0,speed:2,scale:1,tint:[1,1,1] as [number,number,number]})),
      {kind:'bird',path:'sky',offset:0,speed:1,scale:1,tint:[1,1,1] as [number,number,number]},
    ]};
    const life=new LifeSystem(scene,data,'balanced');
    const group=scene.children[0] as THREE.Group;
    const meshes=group.children.filter((child):child is THREE.InstancedMesh=>child instanceof THREE.InstancedMesh);
    expect(meshes).toHaveLength(3); // two actor kits plus one batched contact-shadow mesh
    const citizens=meshes.find(mesh=>mesh.name==='Population_citizen')!;
    expect(citizens.count).toBe(4);
    const before=new THREE.Matrix4();citizens.getMatrixAt(0,before);
    life.update(.05);
    const after=new THREE.Matrix4();citizens.getMatrixAt(0,after);
    expect(after.elements[12]).toBeGreaterThan(before.elements[12]);
    life.setQuality('low');
    expect(citizens.count).toBe(2);
    life.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('reserves the flowering Tree and winged helmets for the Citadel',()=>{
    const scene=new THREE.Scene();
    const ids=['hall-guard-1','tree-guard-2','citadel-guard-0','great-guard-1','ramp-guard-2'];
    const paths=ids.map((id,i)=>({id,points:[[i,0,0]],closed:false}));
    const agents=ids.map(path=>({kind:'guard',path,offset:0,speed:0,scale:1,tint:[1,1,1] as [number,number,number]}));
    const life=new LifeSystem(scene,{version:1,paths,agents},'high',undefined,new Radiance());
    const royal=scene.getObjectByName('Population_citadel') as THREE.InstancedMesh;
    const city=scene.getObjectByName('Population_guard') as THREE.InstancedMesh;
    expect(royal.count).toBe(3);
    expect(city.count).toBe(2);
    for(const mesh of [royal,city]){
      expect(mesh.layers.isEnabled(5)).toBe(true);
      mesh.geometry.computeBoundingBox();
      expect(mesh.geometry.boundingBox!.min.y).toBeCloseTo(0);
      expect([...mesh.geometry.getAttribute('normal').array].every(Number.isFinite)).toBe(true);
    }
    expect(royal.geometry.boundingBox!.max.y).toBeGreaterThan(city.geometry.boundingBox!.max.y+.09);
    expect(life.shadowTime).toBe(0);
    life.update(.04);
    expect(life.shadowTime).toBeCloseTo(.04);
    life.update(0,27.56);
    expect(life.shadowTime).toBeCloseTo(27.56);
    life.update(.05);
    expect(life.shadowTime).toBeCloseTo(.09);
    life.dispose();
  });

  it('keeps each flight inside its basin and reduces spray away from the court',()=>{
    const scene=new THREE.Scene(),light=new Radiance(),camera=new THREE.PerspectiveCamera();
    const water=new FountainSpray(scene,light);
    for(const [i,s] of springs.entries()){
      const jet=scene.children[i] as THREE.Points<THREE.BufferGeometry,THREE.ShaderMaterial>;
      expect(jet.position.equals(s.center)).toBe(true);
      expect(s.outlet+s.reach+s.variation).toBeLessThan(i?1.29:2.7);
      const travel=jet.material.uniforms.duration.value;
      expect(s.fall+s.rise-4.905*travel*travel).toBeCloseTo(0,6);
      camera.position.copy(s.center).addScalar(4);
      water.update(camera,'balanced',940);
      expect(jet.visible).toBe(true);
      expect(scene.children[1-i].visible).toBe(false);
      const full=jet.geometry.drawRange.count;
      water.update(camera,'low',940);
      expect(jet.geometry.drawRange.count).toBe(full/2);
      expect(jet.material.uniforms.time).toBe(light.time);
    }
    water.dispose();
    expect(scene.children.length).toBe(0);
  });
});
