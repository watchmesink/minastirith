import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy,0.,1.);
}`;

/** Render targets start with empty storage. Generate the mip chain
 * after the first actual draw, avoiding a redundant read of an empty
 * attachment when WebGLRenderer allocates the target on first bind. */
export function bindPassTarget(renderer:THREE.WebGLRenderer,target:THREE.WebGLRenderTarget|null):void {
  if(!target?.texture.generateMipmaps){renderer.setRenderTarget(target);return;}
  target.texture.generateMipmaps=false;
  try{renderer.setRenderTarget(target);}
  finally{target.texture.generateMipmaps=true;}
}

/** One full-screen triangle. No automatic tone conversion, depth or blending. */
export class ScreenPass {
  readonly material: THREE.ShaderMaterial;
  private quad: FullScreenQuad;
  constructor(name:string, fragmentShader:string, uniforms:Record<string,THREE.IUniform>) {
    this.material = new THREE.ShaderMaterial({
      name, uniforms, vertexShader, fragmentShader, depthTest:false, depthWrite:false,
      blending:THREE.NoBlending, toneMapped:false,
    });
    this.quad=new FullScreenQuad(this.material);
  }
  draw(renderer:THREE.WebGLRenderer,target:THREE.WebGLRenderTarget|null):void {
    bindPassTarget(renderer,target);
    this.quad.render(renderer);
  }
  dispose():void { this.quad.dispose();this.material.dispose(); }
}

export function surface(name:string,type:THREE.TextureDataType,depth=false,
                        depthType:THREE.TextureDataType=THREE.UnsignedIntType):THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(1,1,{type,depthBuffer:depth,generateMipmaps:false});
  if(depth)target.depthTexture = new THREE.DepthTexture(1,1,depthType);
  target.texture.name = name;
  return target;
}
