import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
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
    life.update(1,.05);
    const after=new THREE.Matrix4();citizens.getMatrixAt(0,after);
    expect(after.elements[12]).toBeGreaterThan(before.elements[12]);
    life.setQuality('low');
    expect(citizens.count).toBe(2);
    life.dispose();
    expect(scene.children).toHaveLength(0);
  });
});