import * as THREE from 'three';
import type { LightPreset } from './types';

const vertex = `varying vec3 vDirection;
void main(){ vDirection=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww; }`;
const fragment = `
varying vec3 vDirection;
uniform vec3 zenith;uniform vec3 horizon;uniform vec3 sunDirection;uniform float warmth; uniform float drift;
float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){
vec3 d=normalize(vDirection);float up=max(d.y,0.0);
vec3 color=mix(horizon,zenith,1.-exp(-up*3.1));
float alignment=max(0.,dot(d,sunDirection));
vec3 tint=mix(vec3(1.,.86,.63),vec3(1.,.44,.14),warmth);
color+=tint*(.38*pow(alignment,9.)+1.6*pow(alignment,440.));
vec2 p=d.xz/max(.055,d.y+.085)*1.95+vec2(drift,.23*drift);
mat2 turn=mat2(1.63,1.28,-1.28,1.63);
float body=noise(p)*.51+noise(turn*p)*.26;
p=turn*turn*p;
float detail=noise(p)*.13+noise(turn*p)*.068+noise(turn*turn*p)*.032;
float cloud=smoothstep(.435,.68,body+detail)*smoothstep(.0,.13,up);
vec3 under=mix(zenith*.65,horizon,.38);
vec3 lit=mix(under,vec3(1.2,1.18,1.1)*tint,smoothstep(.42,.69,body+detail*.88));
lit+=tint*pow(alignment,11.)*(1.-cloud);
color=mix(color,lit,cloud*.89);
color+=tint*smoothstep(.999976,.999993,alignment)*13.*(1.-cloud);
gl_FragColor=vec4(color,1.0);
}`;

export class Atmosphere {
  readonly sun = new THREE.DirectionalLight(0xfff4e2, 3.8);
  readonly hemisphere = new THREE.HemisphereLight(0xc1d9ee, 0x6b7463, 1.15);
  readonly sky: THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
  preset: LightPreset = 'daylight';

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    const mat=new THREE.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,
      uniforms:{zenith:{value:new THREE.Color(0x83b3db)},horizon:{value:new THREE.Color(0xdce3df)},sunDirection:{value:new THREE.Vector3(1,1,.7).normalize()},warmth:{value:0},drift:{value:0}},
      side:THREE.BackSide,depthWrite:false,
    });
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(29000,24,16),mat);
    this.sky.frustumCulled=false;this.sky.name='Atmospheric sky';this.sky.renderOrder=10000;
    scene.add(this.sky,this.hemisphere,this.sun,this.sun.target);
    this.sun.position.set(1100,1450,750);this.sun.target.position.set(0,110,0);
    this.sun.castShadow=true;
    const shadow=this.sun.shadow;
    shadow.mapSize.set(2048,2048);
    shadow.camera.left=shadow.camera.bottom=-412;
    shadow.camera.right=shadow.camera.top=412;
    shadow.camera.near=10;shadow.camera.far=5000;
    shadow.normalBias=.12;shadow.bias=-.00004;shadow.radius=2;
    shadow.autoUpdate=false;shadow.needsUpdate=true;
    scene.fog=new THREE.FogExp2(0xc5d0cc,.000216);
  }

  setPreset(preset: LightPreset): void {
    this.preset=preset;
    const evening=preset==='evening';
    this.sun.color.set(evening?0xffad6b:0xffe6c6);
    this.sun.intensity=evening?3.65:4.15;
    this.sun.position.set(evening?650:1390,evening?520:1590,evening?1600:-820);
    this.hemisphere.groundColor.set(evening?0x78605b:0xb4a38c);
    this.hemisphere.color.set(evening?0x9db0d9:0xb6d5ff);
    this.hemisphere.intensity=evening?1.05:1.36;
    this.sky.material.uniforms.zenith.value.set(evening?0x616d9a:0x508bcc);
    this.sky.material.uniforms.horizon.value.set(evening?0xe5b78d:0xcad4d7);
    this.sky.material.uniforms.sunDirection.value.copy(this.sun.position).sub(this.sun.target.position).normalize();
    this.sky.material.uniforms.warmth.value=evening?1:0;
    (this.scene.fog as THREE.FogExp2).color.set(evening?0xe5b78d:0xcad4d7);
    this.renderer.toneMappingExposure= .94;
    this.sun.shadow.needsUpdate=true;
  }

  update(camera: THREE.Camera,time:number): void {
    this.sky.position.copy(camera.position);
    this.sky.material.uniforms.drift.value=time*.0022;
  }
  shadowsChanged(): void { this.sun.shadow.needsUpdate=true; }
  dispose(): void {
    this.sky.removeFromParent();this.hemisphere.removeFromParent();this.sun.removeFromParent();this.sun.target.removeFromParent();
    this.sky.geometry.dispose();this.sky.material.dispose();this.sun.dispose();
  }
}
