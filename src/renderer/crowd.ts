import * as THREE from 'three';
import type { Quality } from '../types';
import { projectionDepth, shadowBias } from './depth';
import { poseGLSL, rigGLSL } from './pose';

/** A small, live sun view for moving occupants. Static stone and landscape
 * maps stay cached. Layer 5 contains only detailed, visible actor batches. */
export class CrowdShadow {
  private readonly depth=new THREE.WebGLRenderTarget(1,1,{format:THREE.RedFormat});
  private readonly camera=new THREE.OrthographicCamera(-22,22,22,-22,.2,128);
  private readonly focus=new THREE.Vector3();
  private readonly clock={value:0};
  private readonly material=new THREE.ShaderMaterial({
    uniforms:{lifeTime:this.clock},colorWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      ${rigGLSL}
      void main(){
        vec3 objectNormal=normal;
        ${poseGLSL}
        vec3 p=joint.xyz+local+vec3(0.,bob,0.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
  });
  readonly uniforms={
    peopleDepth:{value:null as THREE.DepthTexture|null},
    peopleMatrix:{value:new THREE.Matrix4()},peopleTexel:{value:0},
  };
  constructor(){
    this.camera.layers.set(5);
    this.depth.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    this.depth.depthTexture.name='Street life shadows';
  }

  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.Camera,sun:THREE.Vector3,
         quality:Quality,time?:number):void {
    const u=this.uniforms;
    u.peopleTexel.value=0;
    if(quality==='low'||time===undefined)return;
    this.clock.value=time;
    const w=quality==='high'?1536:1024;
    this.depth.setSize(w,w);
    eye.getWorldDirection(this.focus).multiplyScalar(11).add(eye.position);
    projectionDepth(this.camera,eye.reversedDepth);
    this.camera.position.copy(this.focus).addScaledVector(sun,64);
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
    u.peopleMatrix.value.copy(shadowBias(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
    const old=scene.overrideMaterial;
    try {
      scene.overrideMaterial=this.material;
      renderer.setRenderTarget(this.depth);
      renderer.render(scene,this.camera);
    } finally {scene.overrideMaterial=old;}
    u.peopleDepth.value=this.depth.depthTexture;
    u.peopleTexel.value=1/w;
  }
  dispose():void {this.material.dispose();this.depth.dispose();}
}
