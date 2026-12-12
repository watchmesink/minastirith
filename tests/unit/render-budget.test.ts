import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Groves } from '../../src/groves';
import { LifeSystem } from '../../src/life';
import { StreetOcclusion } from '../../src/occlusion';

describe('visibility and detail budgets',()=>{
  it('culls per tree in world coordinates and restores all casters when the light changes',()=>{
    const root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,500);
    root.position.x=100;
    const trees=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),20);
    const m=new THREE.Matrix4();
    for(let i=0;i<20;i++) trees.setMatrixAt(i,m.makeTranslation(i*20-200,0,-12));
    root.add(trees);
    const grove=new Groves(root);
    grove.update(camera,false);
    expect(trees.count).toBe(1);
    trees.getMatrixAt(0,m);
    expect(m.elements[12]).toBe(-100);
    const revision=trees.instanceMatrix.version;
    grove.update(camera,false);
    expect(trees.instanceMatrix.version).toBe(revision);
    camera.position.x=60;
    grove.update(camera,false);
    trees.getMatrixAt(0,m);
    expect(m.elements[12]).toBe(-40);
    camera.rotation.y=Math.PI;
    grove.update(camera,false);
    expect(trees.visible).toBe(false);
    grove.update(camera,true);
    expect(trees.visible).toBe(true);
    expect(trees.count).toBe(20);
    for(let i=0;i<20;i++){
      trees.getMatrixAt(i,m);
      expect(m.elements[12]).toBe(i*20-200);
    }
    grove.update(camera,false);
    expect(trees.count).toBe(0);
  });

  it('uses the resolved depth texture and draws only a half-resolution quad for AO',()=>{
    const out=new OutputPass(),ao=new StreetOcclusion(new THREE.PerspectiveCamera(),out);
    const input=new THREE.WebGLRenderTarget(1279,719);
    input.depthTexture=new THREE.DepthTexture(input.width,input.height);
    const renderer={setRenderTarget:vi.fn(),render:vi.fn()};
    ao.configure('low',true);
    expect(ao.enabled).toBe(false);
    expect(out.material.uniforms.aoStrength.value).toBe(0);
    ao.configure('balanced',true);
    ao.setSize(input.width,input.height);
    ao.render(renderer as unknown as THREE.WebGLRenderer,input,input);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    const quad=renderer.render.mock.calls[0][0];
    expect(quad.material.uniforms.sceneDepth.value).toBe(input.depthTexture);
    expect(quad.material.uniforms.taps.value).toBe(10);
    const target=renderer.setRenderTarget.mock.calls[0][0];
    expect([target.width,target.height]).toEqual([640,360]);
    expect(out.material.uniforms.occlusion.value).toBe(target.texture);
    expect(out.material.fragmentShader).toContain('gl_FragColor.rgb *= sum/weights');
    ao.configure('high',true);
    expect(quad.material.uniforms.taps.value).toBe(16);
    ao.dispose();input.dispose();out.dispose();
  });

  it('switches actor geometry by distance and excludes off-camera residents',()=>{
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.1,5000);
    const paths=[-20,-75,-900,25].map(z=>({id:String(z),points:[[0,0,z]] as [number,number,number][],closed:false}));
    const agents=paths.map(p=>({kind:'citizen',path:p.id,offset:0,speed:0,scale:1,tint:[1,1,1] as [number,number,number]}));
    const life=new LifeSystem(scene,{version:1,agents,paths},'balanced',camera);
    const near=scene.getObjectByName('Population_citizen') as THREE.InstancedMesh;
    const far=scene.getObjectByName('Population_citizen_distant') as THREE.InstancedMesh;
    expect([near.count,far.count]).toEqual([1,1]);
    expect(near.geometry.index!.count).toBeGreaterThan(far.geometry.index!.count);
    life.setQuality('high');
    expect([near.count,far.count]).toEqual([2,1]);
    camera.rotation.y=Math.PI;
    life.update(1,.05);
    expect([near.count,far.count]).toEqual([1,0]);
    life.dispose();
  });
});
