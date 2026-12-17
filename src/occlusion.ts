import * as THREE from 'three';
import type { Quality } from './types';
import type { Radiance } from './renderer/radiance';
import { depthGLSL } from './renderer/depth';
import { ScreenPass, surface } from './renderer/pass';

const fragmentShader = /* glsl */ `
#include <packing>
${depthGLSL}
uniform highp sampler2D sceneDepth;
uniform highp sampler2D sunDepth;
uniform sampler2D radiance;
uniform bool inRoom,inGrove;
uniform highp sampler2D valleyDepth;
uniform mat4 viewToValley;
uniform float farSize;
uniform vec2 pixel, clipRange, tanFov;
uniform mat4 viewToSun;
uniform int taps, fogSteps;
uniform float rotation;
varying vec2 vUv;

vec3 unproject(vec2 uv) {
  // Work on exact texel centres. At half resolution vUv lies on a
  // boundary between full-res samples, which otherwise corrupts tangents.
  vec2 index=clamp(floor(uv/pixel),vec2(0.),1./pixel-1.);
  uv=(index+.5)*pixel;
  float depth=texelFetch(sceneDepth,ivec2(index),0).x;
  float z=eyeDistance(depth,clipRange);
  return vec3((2. * uv - 1.) * tanFov * z, -z);
}
vec3 tangentAt(vec3 p, vec2 stepUV) {
  vec2 centre=(floor(vUv/pixel)+.5)*pixel;
  vec3 a = unproject(centre + stepUV) - p;
  vec3 b = p - unproject(centre - stepUV);
  return abs(a.z) < abs(b.z) ? a : b;
}
// Inside a grove, the local 82 m sun map includes the holes between
// branches. Stop at the visible surface. Only the part inside the map
// contributes to the estimate. A screen edge cannot block the sun.
float throughBranches(vec3 ray,float jitter) {
  float len=length(ray);
  float limit=min(41.,len);
  vec3 increment=mat3(viewToSun)*ray*(limit/(len*float(fogSteps)));
  vec3 q=viewToSun[3].xyz+jitter*increment;
  float shadow=0.,weight=0.;
  for(int j=0;j<32;j++){
    if(j>=fogSteps)break;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    if(edge<.5&&q.z>0.&&q.z<1.){
      // Reduce the contribution near the edge of the cascade smoothly.
      float w=(1.-smoothstep(.428,.499,edge))*(1.-.39*(float(j)+jitter)/float(fogSteps));
      shadow+=w*step(shadowRange(textureLod(sunDepth,q.xy,0.).x)+.000042,q.z);
      weight+=w;
    }
    q+=increment;
  }
  return shadow/max(.001,weight);
}
// Integrate extinction through the cached city and landscape shadows.
// Samples share a random phase, so changing the count during flight
// never changes the start or end of the participating layer.
float lightPath(vec3 p,float jitter){
  if(fogSteps==0)return 0.;
  if(inGrove)return throughBranches(p,jitter);
  float len=length(p);
  float reach=min(inRoom?47.:4560.,len);
  vec3 stepRay=p*(reach/(len*float(fogSteps)));
  vec3 delta=mat3(viewToSun)*stepRay;
  vec3 q=viewToSun[3].xyz+delta*jitter;
  vec3 regional=mat3(viewToValley)*stepRay;
  vec3 v=viewToValley[3].xyz+regional*jitter;
  float shade=0.;
  for(int i=0;i<32;i++) {
    if(i>=fogSteps)break;
    float dark=0.;
    if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.&&q.z>0.&&q.z<1.) {
      vec4 value=textureLod(sunDepth,q.xy,0.);
      // Three projects native sun depth. The local cascade already uses physical range.
      dark=step(shadowRange(inRoom?value.r:unpackRGBAToDepth(value))+.000085,inRoom?q.z:shadowRange(q.z));
    }else if(inRoom)dark=1.;
    // Outside the city, the high mountain can still intercept the
    // sunlight. Use the wider projection of the same atlas used to
    // shade the fields. Its light-space Z spans 14,599 metres.
    if(!inRoom&&farSize>0.&&min(v.x,v.y)>0.&&max(v.x,v.y)<1.&&v.z>0.&&v.z<1.){
      float ground=shadowRange(texelFetch(valleyDepth,ivec2(v.xy*farSize),0).r);
      dark=max(dark,step(ground+.000139,v.z));
    }
    shade+=dark;
    q+=delta;v+=regional;
  }
  return shade/float(fogSteps);
}
void main() {
  vec3 p=unproject(vUv);
  float depth=-p.z;
  float seed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+rotation);
  float shadow=lightPath(p,seed);
  float ao=1., bounce=0.;
  // A ruin at 24 km can still span dozens of pixels through a long
  // lens. Fade contact shading with the footprint of a sensor pixel.
  float footprint=depth*2.*tanFov.y*pixel.y;
  float unresolved=min(smoothstep(2600.,5500.,depth),smoothstep(1.74,3.49,footprint));
  if(unresolved<1.&&depth<clipRange.y-.1) {
    vec3 n=cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y)));
    n*=inversesqrt(max(dot(n,n),1.e-16));
    // Half resolution is ample for the city. The actor layer does not
    // accumulate previous frames, so narrow the search to the head and
    // shoulders and use more independent directions in every exposure.
    bool subject=depth<8.&&texelFetch(radiance,ivec2(floor(vUv/pixel)),0).a<.1;
    int count=subject?16:taps;
    float radius=subject?clamp(depth*.093,.114,.64):clamp(depth*.046,.64,29.);
    if(subject)seed=fract(seed-rotation);
    vec2 extent=min(vec2(.17),radius/(2.*depth*tanFov));
    float angle=6.2831853*seed;
    vec2 dir=vec2(cos(angle),sin(angle));
    float sum=0.;
    for(int j=0;j<16;j++){
      if(j>=count)break;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      float t=(float(j)+.6)/float(count);
      vec2 uv=(floor(vUv/pixel)+.5)*pixel+dir*extent*t*(.4+.6*t);
      vec3 delta=unproject(uv)-p;
      float d2=dot(delta,delta);
      float d=max(0.,dot(n,delta)*inversesqrt(max(.000001,d2))-.084);
      float weight=d*max(0.,1.-d2/(radius*radius));
      sum+=weight;
      // A finite-radius, single diffuse bounce. Exclude the sky and clip
      // specular highlights so the river cannot light the opposite shore.
      vec3 colour=texture2D(radiance,uv).rgb;
      bounce+=weight*min(.85,dot(colour,vec3(.27,.59,.14)));
    }
    bounce*=2.4*(1.-smoothstep(180.,720.,depth))/float(count);
    ao=mix(clamp(1.-sum*(subject?2.64:3.37)/float(count),.32,1.),1.,unresolved);
  }
  gl_FragColor=vec4(ao,depth,shadow,bounce);
}`;

/** Half-resolution horizon and light integration, reusing the world depth buffer. */
export class StreetOcclusion {
  enabled=true;
  private target=surface('Visibility, depth and shadowed air',THREE.HalfFloatType);
  readonly uniforms={
    radiance:{value:null as THREE.Texture|null},
    sceneDepth:{value:null as THREE.DepthTexture|null}, sunDepth:{value:null as THREE.Texture|null},
    pixel:{value:new THREE.Vector2()}, clipRange:{value:new THREE.Vector2()},tanFov:{value:new THREE.Vector2()},
    valleyDepth:{value:null as THREE.DepthTexture|null},farSize:{value:0},viewToValley:{value:new THREE.Matrix4()},
    inRoom:{value:false},inGrove:{value:false},viewToSun:{value:new THREE.Matrix4()},taps:{value:10},fogSteps:{value:0},rotation:{value:0},
  };
  private pass=new ScreenPass('Street shadows and shafts',fragmentShader,this.uniforms);
  private quality:Quality='balanced';

  constructor(private camera:THREE.PerspectiveCamera){
    this.target.texture.magFilter=this.target.texture.minFilter=THREE.NearestFilter;
  }
  get texture():THREE.Texture { return this.target.texture; }
  configure(quality:Quality,final:boolean):void {
    this.enabled=final&&quality!=='low';
    this.quality=quality;
    this.uniforms.taps.value=quality==='high'?16:10;
  }
  setSize(width:number,height:number):void {
    this.uniforms.pixel.value.set(1/width,1/height);
    this.target.setSize(Math.ceil(width/2),Math.ceil(height/2));
  }
  render(renderer:THREE.WebGLRenderer,read:THREE.WebGLRenderTarget,sun:THREE.DirectionalLight,
         moving:boolean,rotation:number,air?:Radiance):void {
    const m=this.camera.projectionMatrix.elements,u=this.uniforms;
    u.sceneDepth.value=read.depthTexture;u.radiance.value=read.texture;
    u.clipRange.value.set(this.camera.near,this.camera.far);
    u.tanFov.value.set(1/m[0],1/m[5]);
    u.sunDepth.value=sun.shadow.map?.texture??null;
    u.viewToSun.value.multiplyMatrices(sun.shadow.matrix,this.camera.matrixWorld);
    u.valleyDepth.value=air?.valleyDepth.value??null;
    const texel=air?.valleyTexel.value??0;
    u.farSize.value=texel>0&&u.valleyDepth.value?Math.round(1/texel):0;
    if(air)u.viewToValley.value.multiplyMatrices(air.valleyMatrix.value,this.camera.matrixWorld);
    const field=u.farSize.value>0;
    u.fogSteps.value=!u.sunDepth.value ? 0 : moving ? (field?5:0)
      : this.quality==='high' ? (field?24:16) : (field?14:9);
    u.inRoom.value=!!air?.hallLit.value&&air.localTexel.value>0;
    u.inGrove.value=!!air&&air.woodland.value>0&&air.localTexel.value>0;
    if(u.inRoom.value||u.inGrove.value){
      u.sunDepth.value=air!.localDepth.value;
      u.viewToSun.value.multiplyMatrices(air!.localMatrix.value,this.camera.matrixWorld);
      u.fogSteps.value=moving?(u.inGrove.value?9:14):this.quality==='high'?32:24;
    }
    u.taps.value=moving?6:this.quality==='high'?16:10;
    u.rotation.value=rotation;
    this.pass.draw(renderer,this.target);
  }
  dispose():void {this.pass.dispose();this.target.dispose();}
}
