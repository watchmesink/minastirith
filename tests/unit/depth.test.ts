import { Frustum, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { describe, it, expect } from 'vitest';
import { projectionDepth, shadowBias, reverseOpaque, reverseTransparent } from '../../src/renderer/depth';

describe('Depth from door hinges to the valley',()=>{
  it('keeps the gravel bed separate at 27 km after float32 projection and unprojection',()=>{
    const camera=new PerspectiveCamera(10.37,1.6,.15,48000);
    projectionDepth(camera,true);
    const m=camera.projectionMatrix.elements,f=Math.fround;
    const raw=(d:number)=>f(f(f(m[14])-f(f(m[10])*f(d)))/f(d));
    const ratio=f(camera.near/camera.far);
    const z=(depth:number)=>f(f(camera.near)/f(ratio+f(depth*f(1-ratio))));
    expect(camera.reversedDepth).toBe(true);
    for(const d of [.15,2.4,84,213.36,671,4000,24340,27228,47400]){
      expect(Math.abs(z(raw(d))-d)).toBeLessThan(.008);
      expect(raw(d)).toBeGreaterThan(raw(d+.029));
    }
  });

  it.each([true,false])('keeps culling and light distances consistent (reverse = %s)',reverse=>{
    const eye=new PerspectiveCamera(56,1.5,.15,48000);
    const light=new OrthographicCamera(-22,22,22,-22,.2,128);
    projectionDepth(eye,reverse);projectionDepth(light,reverse);
    const frustum=new Frustum().setFromProjectionMatrix(eye.projectionMatrix,eye.coordinateSystem,eye.reversedDepth);
    const point=(d:number)=>new Vector3(0,0,-d);
    for(const d of [-820,-.3,.1,48200])expect(frustum.containsPoint(point(d))).toBe(false);
    for(const d of [.151,2,900,27500,47999])expect(frustum.containsPoint(point(d))).toBe(true);
    for(const d of [.2,1.7,22,78,128]){
      const z=point(d).project(light).applyMatrix4(shadowBias(reverse)).z;
      expect(z).toBeCloseTo((d-.2)/127.8,9);
    }
  });

  it('orders haze, spray and smoke from the back in a reversed camera',()=>{
    const batch=[.52,.061,.935].map((z,id)=>({id,groupOrder:0,renderOrder:0,z,material:{id:3}}));
    expect(batch.sort(reverseOpaque).map(m=>m.id)).toEqual([2,0,1]);
    expect(batch.sort(reverseTransparent).map(m=>m.id)).toEqual([1,0,2]);
    batch[2].renderOrder=-1;
    expect(batch.sort(reverseTransparent).map(m=>m.id)).toEqual([2,1,0]);
  });
});
