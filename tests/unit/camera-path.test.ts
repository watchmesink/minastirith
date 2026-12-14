import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { cameraPath, frameView } from '../../src/camera-path';
import { readFileSync } from 'node:fs';
import type { Viewpoint } from '../../src/types';

const views:Viewpoint[]=JSON.parse(readFileSync('assets/source/viewpoints.json','utf8'));
describe('Framing and travel',()=>{
  it('preserves the wide shot and reaches the separately composed portrait',()=>{
    for(const view of views){
      const wide=frameView(view,16/9),portrait=frameView(view,.4);
      expect(wide.position.toArray()).toEqual(view.position);
      expect(wide.fov).toEqual(view.fov);
      expect(portrait.fov).toBeGreaterThanOrEqual(wide.fov);
      expect(portrait.fov).toBeLessThanOrEqual(100);
      if(view.portrait){
        expect(portrait.position.toArray()).toEqual(view.portrait.position);
        expect(portrait.target.toArray()).toEqual(view.portrait.target);
        expect(portrait.fov).toBe(view.portrait.fov);
      }
    }
  });
  it('takes a clear arc over walls and does not dip into the surface',()=>{
    const from=new Vector3(0,9,0),to=new Vector3(230,4,0);
    const world={ready:true,radius:1.15,intersects:(p:Vector3)=>p.x>52&&p.x<63&&p.y<31};
    const {lift,dissolve}=cameraPath(from,to,world);
    expect(dissolve).toBe(false);
    expect(lift).toBeGreaterThan(0);
    for(let i=0;i<=512;i++){
      const a=i/512;
      const q=from.clone().lerp(to,a);q.y+=lift*4*a*(1-a);
      expect(world.intersects(q)).toBe(false);
    }
    expect(cameraPath(from,new Vector3(40,7,0),world)).toEqual({lift:0,dissolve:false});
  });
  it('cuts across blocked rooms, pending geometry and very long journeys',()=>{
    const from=new Vector3(),to=new Vector3(38,0,0);
    const world={ready:true,radius:1.15,intersects:(p:Vector3)=>Math.abs(p.x-12)<1.15};
    expect(cameraPath(from,to,world).dissolve).toBe(true);
    expect(cameraPath(from,to,{...world,ready:false,intersects:()=>false}).dissolve).toBe(true);
    expect(cameraPath(from,to.clone().setX(17800),{...world,intersects:()=>false}).dissolve).toBe(true);
  });
});
