import * as THREE from 'three';
import { Atmosphere } from '../../src/atmosphere';
import { Radiance } from '../../src/renderer/radiance';
import { Lens } from '../../src/renderer/lens';
import { ScreenPass, surface } from '../../src/renderer/pass';

// Isolate the film stock from changes to the solar meter or the scene.
// A flash of radiance 4 for a quarter of the exposure must develop exactly
// like a steady radiance of 1, even though its peak exceeds display white.
export function expose(){
  const renderer=new THREE.WebGLRenderer({alpha:false});
  renderer.setSize(16,16);
  const gl=renderer.getContext();
  const camera=new THREE.PerspectiveCamera();
  const lens=new Lens(THREE.HalfFloatType,new Radiance());
  const plate=surface('Test radiance',THREE.HalfFloatType,true);
  const level={value:0};
  const source=new ScreenPass('Uniform flash',`
    uniform float level;
    void main(){gl_FragColor=vec4(vec3(level),1.);}
  `,{level});
  const sample=(light:number,dissolve=-1)=>{
    level.value=light;
    source.draw(renderer,plate);
    lens.render(renderer,camera,plate,plate.depthTexture!,false,false,false,1,dissolve);
  };
  const measure=()=>{
    const pixel=new Uint8Array(4);
    gl.readPixels(8,8,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return [...pixel].slice(0,3);
  };
  const record=(levels:number[],dissolve=-1)=>{
    lens.openShutter(levels.length);
    for(const light of levels)sample(light,dissolve);
    return measure();
  };
  try{
    sample(1);
    const steady=measure();
    sample(0);
    const black=measure();
    sample(4);
    const peak=measure();
    const first=record([4,0,0,0]);
    const last=record([0,0,0,4]);
    const eight=record([4,0,0,0,4,0,0,0]);
    const cleared=record([0]);
    sample(0,0);
    const dissolve=record([4,0,0,0],.5);
    return {steady,black,peak,first,last,eight,cleared,dissolve,autoClear:renderer.autoClear,error:gl.getError()};
  }finally{
    plate.dispose();source.dispose();lens.dispose();renderer.dispose();
  }
}


// Separate the direct light in the sky from the optics on a black field.
// Both must use the same projected cloud column, including on an ascent.
export function solarColumn(){
  const renderer=new THREE.WebGLRenderer({alpha:false});
  const size=129,mid=(size-1)/2;
  renderer.setSize(size,size);
  const gl=renderer.getContext();
  const camera=new THREE.PerspectiveCamera(26,1,.1,1000);
  const scene=new THREE.Scene();
  const textures:THREE.Texture[]=[];
  const air=new Atmosphere(new THREE.Scene(),()=>{
    const empty=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);
    empty.needsUpdate=true;
    textures.push(empty);
    return empty;
  });
  scene.add(air.sky);
  const light=air.light;
  const column=new Uint8Array([0,0,0,255]);
  const cloud=new THREE.DataTexture(column,1,1);
  light.cloudMap.value=cloud;
  light.cloudStrength.value=.64;
  const lens=new Lens(THREE.HalfFloatType,light);
  const plate=surface('Solar radiance',THREE.HalfFloatType,true);
  plate.setSize(size,size);
  const rgb=new Uint8Array(4),hdr=new Uint16Array(4);
  const read=(coverage:number,height:number)=>{
    camera.position.set(0,height,0);
    camera.lookAt(camera.position.clone().add(light.sunDirection.value));
    column[1]=coverage;
    cloud.needsUpdate=true;
    renderer.setRenderTarget(plate);
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(plate,mid,mid,1,1,hdr);
    renderer.clear();
    lens.render(renderer,camera,plate,plate.depthTexture!,false,false,true,1,-1);
    gl.readPixels(mid+23,mid,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
    const streak=rgb[2];
    gl.readPixels(mid+23,mid+23,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
    return {streak,offAxis:rgb[2],disc:THREE.DataUtils.fromHalfFloat(hdr[0])};
  };
  try{
    return {clear:read(0,0),half:read(128,0),covered:read(255,0),above:read(255,3000),error:gl.getError()};
  }finally{
    plate.dispose();lens.dispose();air.dispose();cloud.dispose();
    for(const t of textures)t.dispose();
    renderer.dispose();
  }
}
