import * as THREE from 'three';
import { projectionDepth } from './depth';
import { surface, type ScreenPass } from './pass';
import type { StreetShadow } from './secondary';

/** Submit the real ground buffers, including their instance colours. The
 * pass is synchronous. Restore visibility, draw counts and scene order
 * before returning to the live camera, including on a failed upload. */
function borrowGround(scene:THREE.Scene,ground:THREE.Group):()=>void{
  const owner=ground.parent,index=owner?.children.indexOf(ground)??-1,visible=ground.visible;
  const previous=ground.children.map(o=>({
    o,visible:o.visible,count:o instanceof THREE.InstancedMesh?o.count:0,
    bounds:o instanceof THREE.InstancedMesh?o.boundingSphere:null,
  }));
  for(const {o} of previous){
    o.visible=o instanceof THREE.InstancedMesh;
    if(o instanceof THREE.InstancedMesh)o.count=Math.min(1,o.instanceMatrix.count);
  }
  ground.visible=true;
  scene.add(ground);
  return ()=>{
    ground.removeFromParent();
    if(owner){
      owner.add(ground);
      owner.children.splice(index,0,owner.children.pop()!);
    }
    ground.visible=visible;
    for(const {o,visible,count,bounds} of previous){
      o.visible=visible;
      if(o instanceof THREE.InstancedMesh){o.count=count;o.boundingSphere=bounds;}
    }
  };
}

/** A link alone doesn't always prepare the driver's render pipeline.
 * Submit one instance per format into a tiny, isolated copy of the eye
 * target. The real camera, streaming budget and temporal history stay put. */
export function primeFlight(device:THREE.WebGLRenderer,world:THREE.WebGLRenderTarget,
    fittings:THREE.Object3D, ground:THREE.Group|undefined, contact:THREE.InstancedMesh|undefined,
    spray:THREE.Points|undefined, street:StreetShadow, screens:ScreenPass[]):void {
  const target=surface('First flight',world.texture.type,true,world.depthTexture!.type);
  target.setSize(8,8);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(44,1,.1,24);
  projectionDepth(camera,device.capabilities.reversedDepthBuffer);
  camera.position.z=3;
  // Layer two holds the uncropped instances used in water reflections.
  camera.layers.enable(2);
  const sun=new THREE.DirectionalLight();
  sun.position.set(1,2,1);sun.castShadow=true;sun.shadow.mapSize.set(8,8);
  scene.add(sun,new THREE.HemisphereLight());
  const casters:THREE.Mesh[]=[];
  fittings.traverse(o=>{
    if(o instanceof THREE.Mesh){
      o.castShadow=true;
      casters.push(o);
    }
  });
  // A timber facade and a row of timber fittings share the same maps,
  // but use different vertex input layouts in the sun's depth buffer.
  const timber=casters.find(m=>m.material instanceof THREE.MeshStandardMaterial&&m.material.map);
  const facade=timber&&new THREE.Mesh(timber.geometry,timber.material);
  if(facade){facade.visible=false;facade.castShadow=true;scene.add(facade);}
  scene.add(fittings);
  const shade=contact&&new THREE.InstancedMesh(contact.geometry,contact.material,1);
  if(shade)scene.add(shade);
  if(spray)scene.add(new THREE.Points(spray.geometry,spray.material));
  const previous=device.getRenderTarget();
  const restore=ground&&borrowGround(scene,ground);
  try{
    device.setRenderTarget(target);
    device.render(scene,camera);
    // Shadow lights are resolved after the first depth draw. The
    // following pass also exercises textured, instanced architecture.
    if(facade){
      facade.visible=true;
      for(const mesh of casters)mesh.castShadow=mesh===timber;
      device.render(scene,camera);
    }
    if(ground)street.prime(device,scene,camera,ground);
    for(const pass of screens)pass.draw(device,target);
  }finally{
    device.setRenderTarget(previous);
    fittings.removeFromParent();
    restore?.();shade?.dispose();
    sun.dispose();target.dispose();
  }
}
