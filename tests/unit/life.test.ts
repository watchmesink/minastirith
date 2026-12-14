import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Radiance } from '../../src/renderer/radiance';
import { FountainSpray, springs } from '../../src/renderer/springs';
import { LifeSystem } from '../../src/life';

describe('instanced city life',()=>{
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
