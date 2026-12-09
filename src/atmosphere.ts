import * as THREE from 'three';
import type { LightPreset } from './types';

const vertex = `varying vec3 vDirection;
void main(){ vDirection=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const fragment = `
varying vec3 vDirection;
uniform vec3 zenith;uniform vec3 horizon;uniform vec3 sunDirection;uniform float warmth;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){
vec3 d=normalize(vDirection);float up=max(d.y,0.0);
vec3 color=mix(horizon,zenith,pow(up,.52));
float glow=pow(max(0.0,dot(d,sunDirection)),12.0);
color+=vec3(.10,.055,.015)*glow*(.4+warmth);
vec2 p=d.xz/max(.16,d.y+.12)*2.4;
float cloud=noise(p)*.53+noise(p*2.03)*.28+noise(p*4.07)*.12+noise(p*8.11)*.07;
cloud=smoothstep(.56,.78,cloud)*smoothstep(.0,.18,up)*.28;
color=mix(color,vec3(.84,.86,.82),cloud);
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
      uniforms:{zenith:{value:new THREE.Color(0x83b3db)},horizon:{value:new THREE.Color(0xdce3df)},sunDirection:{value:new THREE.Vector3(1,1,.7).normalize()},warmth:{value:0}},
      side:THREE.BackSide,depthWrite:false,
    });
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(29000,24,16),mat);
    this.sky.frustumCulled=false;this.sky.name='Atmospheric sky';this.sky.renderOrder=-100;
    scene.add(this.sky,this.hemisphere,this.sun,this.sun.target);
    this.sun.position.set(1100,1450,750);this.sun.target.position.set(0,110,0);
    this.sun.castShadow=true;
    const shadow=this.sun.shadow;
    shadow.mapSize.set(2048,2048);
    shadow.camera.left=shadow.camera.bottom=-640;
    shadow.camera.right=shadow.camera.top=640;
    shadow.camera.near=10;shadow.camera.far=5000;
    shadow.normalBias=.18;shadow.bias=-.00008;shadow.radius=2;
    shadow.autoUpdate=false;shadow.needsUpdate=true;
    scene.fog=new THREE.FogExp2(0xc5d0cc,.000058);
  }

  setPreset(preset: LightPreset): void {
    this.preset=preset;
    const evening=preset==='evening';
    this.sun.color.set(evening?0xffbf80:0xfff4e2);
    this.sun.intensity=evening?3.7:3.8;
    this.sun.position.set(evening?650:1100,evening?460:1450,evening?1600:750);
    this.hemisphere.color.set(evening?0xc4c7dc:0xc1d9ee);
    this.hemisphere.intensity=evening?1.1:1.15;
    this.sky.material.uniforms.zenith.value.set(evening?0x909db6:0x83b3db);
    this.sky.material.uniforms.horizon.value.set(evening?0xe5c9a6:0xdce3df);
    this.sky.material.uniforms.sunDirection.value.copy(this.sun.position).normalize();
    this.sky.material.uniforms.warmth.value=evening?1:0;
    (this.scene.fog as THREE.FogExp2).color.set(evening?0xd0bfa9:0xc5d0cc);
    this.renderer.toneMappingExposure=evening?.9:1.0;
    this.sun.shadow.needsUpdate=true;
  }

  update(camera: THREE.Camera): void { this.sky.position.copy(camera.position); }
  shadowsChanged(): void { this.sun.shadow.needsUpdate=true; }
  dispose(): void {
    this.sky.removeFromParent();this.hemisphere.removeFromParent();this.sun.removeFromParent();this.sun.target.removeFromParent();
    this.sky.geometry.dispose();this.sky.material.dispose();this.sun.dispose();
  }
}
