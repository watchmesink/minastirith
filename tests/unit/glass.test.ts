import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { projectionDepth } from '../../src/renderer/depth';
import { MirrorView } from '../../src/renderer/mirror-view';
import { WindowReflections, windowPlanes } from '../../src/renderer/glass';
import { Radiance } from '../../src/renderer/radiance';
import type { Atmosphere } from '../../src/atmosphere';

function street(){
  const scene=new THREE.Scene(),eye=new THREE.PerspectiveCamera(56,1.6,.12,48000);
  const g=new THREE.BufferGeometry(),m=new THREE.MeshBasicMaterial();
  m.name='MT_glass';
  g.setAttribute('position',new THREE.Float32BufferAttribute([-.7,0,0,.7,0,0,.7,2.1,0,-.7,2.1,0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,.55,1,.55,1,1,0,1],2));
  g.setIndex([2,0,1,3,0,2]);g.computeVertexNormals();g.computeBoundingSphere();
  for(const [x,z,r] of [[-1,0,0],[1,0,0],[3,-1,.23],[4,1,0],[.4,2,Math.PI],[0,-68,0]]){
    const mesh=new THREE.Mesh(g,m);
    mesh.rotation.y=r;mesh.position.set(x,0,z);scene.add(mesh);
  }
  eye.position.set(0,1.,7.1);eye.lookAt(.4,1.1,0);
  scene.updateMatrixWorld();eye.updateMatrixWorld();
  return {scene,eye};
}

describe('window reflections',()=>{
  it('groups coplanar lights and rejects distant, occluded and back-facing windows',()=>{
    const {scene,eye}=street();
    expect(windowPlanes(scene,eye)).toHaveLength(3);
    const visible=windowPlanes(scene,eye,{occluded:(_,p)=>p.x>3.5});
    expect(visible).toHaveLength(2);
    expect(visible[0].h).toBeCloseTo(0);
    expect(visible[0].crop.min.x).toBeLessThan(-.3);
    expect(visible[0].crop.max.x).toBeGreaterThan(.3);
    expect(visible[1].normal.x).toBeCloseTo(Math.sin(.23));
  });
  it.each([false,true])('clips the original glass in a cropped mirror (reverse = %s)',reverse=>{
    const {eye}=street(),receiver=new THREE.Vector3(2,1.7,0);
    projectionDepth(eye,reverse);
    const n=new THREE.Vector3(0,0,1),c=new MirrorView();
    const direct=receiver.clone().project(eye);
    const box=new THREE.Box2().setFromCenterAndSize(new THREE.Vector2(-direct.x,direct.y),new THREE.Vector2(.42,.69));
    expect(c.aim(eye,n,0,box)).toBe(true);
    const p=receiver.clone().project(c);
    expect(p.x).toBeCloseTo(0);expect(p.y).toBeCloseTo(0);
    const gap=(z:number)=>{
      const q=new THREE.Vector3(2,1.7,z).project(c);
      return reverse?1-q.z:q.z+1;
    };
    expect(c.reversedDepth).toBe(reverse);
    expect(gap(-1)).toBeLessThan(0);
    expect(gap(1)).toBeGreaterThan(0);
    expect(c.position.z).toBeCloseTo(-7.1);
  });
  it('staggers captures at rest and never samples the attachment being written',()=>{
    const {scene,eye}=street(),light=new Radiance();
    const cache=new WindowReflections(THREE.HalfFloatType);
    const air={light,revision:1} as unknown as Atmosphere;
    let target:THREE.Texture;
    const draw=vi.fn(()=>{
      expect(light.reflectedView.value).toBe(true);
      expect(light.paneMaps.value).not.toContain(target);
    });
    const device={setRenderTarget:(t:THREE.WebGLRenderTarget)=>target=t.texture,render:draw} as unknown as THREE.WebGLRenderer;
    const frame=(ms:number,moving=false)=>cache.render(device,scene,eye,air,'balanced',moving,ms);
    light.mirrorLevel.value=213.98;
    frame(0,true);
    expect(draw).not.toHaveBeenCalled();
    frame(153);expect(draw).toHaveBeenCalledTimes(1);
    frame(169);frame(212);expect(draw).toHaveBeenCalledTimes(2);
    expect(light.paneMaps.value.filter(Boolean)).toHaveLength(2);
    frame(702);expect(draw).toHaveBeenCalledTimes(3);
    expect(light.mirrorLevel.value).toBe(213.98);
    expect(light.reflectedView.value).toBe(false);
    eye.position.z+=1.6;eye.updateMatrixWorld();frame(722,true);
    expect(light.paneBlend.value).toBe(0);
    cache.dispose();
  });
});
