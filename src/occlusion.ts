import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Quality } from './types';

// Read the depth resolved by the colour pass. This avoids drawing every house,
// tree and animated actor a second time with an override normal material.
const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;
const fragmentShader = `
uniform highp sampler2D sceneDepth;
uniform vec2 pixel;
uniform vec2 clipRange;
uniform vec2 tanFov;
uniform int taps;
varying vec2 vUv;

vec3 unproject(vec2 uv) {
  float depth = texture2D(sceneDepth, uv).x;
  float z = clipRange.x / (1. - depth * (1. - clipRange.x / clipRange.y));
  return vec3((2. * uv - 1.) * tanFov * z, -z);
}
vec3 tangentAt(vec3 p, vec2 stepUV) {
  vec3 a = unproject(vUv + stepUV) - p;
  vec3 b = p - unproject(vUv - stepUV);
  return abs(a.z) < abs(b.z) ? a : b;
}
void main() {
  vec3 p = unproject(vUv);
  float depth = -p.z;
  if (depth > 3800.) { gl_FragColor = vec4(1.,depth,0.,1.); return; }
  vec3 n = cross(tangentAt(p,vec2(pixel.x,0.)), tangentAt(p,vec2(0.,pixel.y)));
  n *= inversesqrt(max(dot(n,n),1.e-16));
  float radius = clamp(depth * .034, .48, 14.);
  vec2 extent = min(vec2(.12), radius / (2. * depth * tanFov));
  float angle = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir = vec2(cos(angle),sin(angle));
  float sum = 0.;
  for(int j=0; j<16; j++) {
    if(j >= taps) break;
    dir = mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 uv = vUv + dir * extent * ((float(j)+.5)/float(taps));
    vec3 delta = unproject(uv)-p;
    float dist2 = dot(delta,delta);
    float occluder = max(0.,dot(n,delta)*inversesqrt(max(.000001,dist2))-.09);
    sum += occluder*max(0.,1.-dist2/(radius*radius));
  }
  float ao = clamp(1.-sum*2.35/float(taps),.49,1.);
  gl_FragColor = vec4(mix(ao,1.,smoothstep(1800.,3800.,depth)),depth,0.,1.);
}`;

// Blend neighbouring half-resolution samples only on the same surface.
// The output pass already reads HDR colour, so compositing costs no extra pass.
export class StreetOcclusion extends Pass {
  private target = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType, format:THREE.RGFormat, depthBuffer:false,
    minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter,
  });
  private uniforms = {
    sceneDepth:{value:null as THREE.DepthTexture|null}, pixel:{value:new THREE.Vector2()},
    clipRange:{value:new THREE.Vector2()}, tanFov:{value:new THREE.Vector2()}, taps:{value:10},
  };
  private shader = new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniforms,
    depthTest:false,depthWrite:false,blending:THREE.NoBlending});
  private quad = new FullScreenQuad(this.shader);
  private strength = {value:1};

  constructor(private camera:THREE.PerspectiveCamera, output:OutputPass) {
    super();
    this.needsSwap = false;
    Object.assign(output.material.uniforms, {
      occlusion:{value:this.target.texture}, aoPixel:this.uniforms.pixel, aoStrength:this.strength,
    });
    output.material.fragmentShader = output.material.fragmentShader
      .replace('uniform sampler2D tDiffuse;', `uniform sampler2D tDiffuse;
        uniform highp sampler2D occlusion;
        uniform vec2 aoPixel;
        uniform float aoStrength;`)
      .replace('// tone mapping',`
        if (aoStrength > .0) {
          vec2 center = texture2D(occlusion,vUv).rg;
          float sum = center.x*2., weights = 2.;
          for(int i=0;i<4;i++) {
            vec2 offset = vec2(i < 2 ? -1. : 1., (i==0 || i==3) ? -1. : 1.);
            vec2 sampleAO = texture2D(occlusion,vUv+aoPixel*offset*1.6).rg;
            float w = 1.-smoothstep(.015,.07,abs(sampleAO.y-center.y)/max(.1,center.y));
            sum += w*sampleAO.x;
            weights += w;
          }
          gl_FragColor.rgb *= sum/weights;
        }
        vec2 screen = vUv-.5;
        gl_FragColor.rgb *= 1.035-.32*dot(screen,screen);
      `);
  }
  configure(quality:Quality,final:boolean):void {
    this.enabled = final && quality !== 'low';
    this.strength.value = this.enabled ? 1 : 0;
    this.uniforms.taps.value = quality === 'high' ? 16 : 10;
  }
  setSize(width:number,height:number):void {
    this.uniforms.pixel.value.set(1/width,1/height);
    this.target.setSize(Math.ceil(width/2),Math.ceil(height/2));
  }
  render(renderer:THREE.WebGLRenderer,_write:THREE.WebGLRenderTarget,read:THREE.WebGLRenderTarget):void {
    const m = this.camera.projectionMatrix.elements;
    this.uniforms.sceneDepth.value = read.depthTexture;
    this.uniforms.clipRange.value.set(this.camera.near,this.camera.far);
    this.uniforms.tanFov.value.set(1/m[0],1/m[5]);
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
  }
  dispose():void { this.quad.dispose(); this.shader.dispose(); this.target.dispose(); }
}
