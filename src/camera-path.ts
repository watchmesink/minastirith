import { MathUtils, Vector3 } from 'three';
import summit from '../assets/source/summit.json';
import type { Viewpoint } from './types';

// Limits of the orbit around the Anor-stone, in metres and radians.
export const chamberOrbit={
  target:new Vector3().fromArray(summit.centre), min:.852,max:1.208,polar:1.192,
};

/** Compose long-lens landscapes separately from eye-level street views.
 * Authored portrait framings can move the camera up the same hillside. */
export function frameView(view:Viewpoint,aspect:number) {
  const position=new Vector3().fromArray(view.position);
  const target=new Vector3().fromArray(view.target);
  const portrait=MathUtils.smoothstep(1.36-aspect,0,.87);
  const alt=view.portrait;
  if(alt&&portrait===1){
    position.fromArray(alt.position);
    target.fromArray(alt.target);
    return {position,target,fov:alt.fov};
  }
  if(alt&&portrait>0){
    position.lerp(new Vector3().fromArray(alt.position),portrait);
    target.lerp(new Vector3().fromArray(alt.target),portrait);
  }
  const broad=view.category==='panorama'||view.category==='survey'||view.category==='landscape';
  const suggested=MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(view.fov)*.5)*(broad?1.88:1.42)));
  const fov=MathUtils.lerp(view.fov,alt?.fov??Math.min(suggested,Math.max(79,view.fov)),portrait);
  return {position,target,fov};
}

type Geometry = { ready:boolean; radius:number; intersects(p:Vector3):boolean };

/** Sample a sweep using the exported collision mesh. Restrict the chord
 * length even on the steeper ends of a high arc. When both ends are in
 * different interiors, a dissolve is preferable to a wall crossing. */
export function cameraPath(from:Vector3,to:Vector3,world:Geometry) {
  const distance=from.distanceTo(to);
  if(distance<.01)return {lift:0,dissolve:false};
  if(world.ready && distance<3200){
    const probe=new Vector3();
    const clear=(lift:number)=>{
      const steps=Math.ceil((distance+4*lift)/Math.max(.25,world.radius*.94));
      for(let j=0;j<=steps;j++){
        const u=j/steps;
        probe.lerpVectors(from,to,u);
        probe.y+=lift*4*u*(1-u);
        if(world.intersects(probe))return false;
      }
      return true;
    };
    if(clear(0))return {lift:0,dissolve:false};
    for(let lift=12;lift<=Math.min(700,distance*.66);lift*=2.1){
      if(clear(lift))return {lift,dissolve:false};
    }
  }
  return {lift:0,dissolve:true};
}
