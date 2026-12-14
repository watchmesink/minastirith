import { bindPassTarget } from './pass';
import { MirrorView } from './mirror-view';
import { floorLevel, hallLayer, inHall } from './hall';
import { reflectingPools } from './springs';
import { streamPlane } from '../streams';
import { riverCentre, riverScale } from '../geography';
import * as THREE from 'three';
import type { Atmosphere } from '../atmosphere';
import type { Quality } from '../types';
import { projectionDepth, shadowBias } from './depth';

/** Project the static envelope once. Changing the streamed detail beneath
 * it must not change an entire street's indirect light. Up is north (-Z). */
export class RoofHorizon {
  private camera=new THREE.OrthographicCamera(-384,384,384,-384,1,481);
  private depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false});
  private target=new THREE.WebGLRenderTarget(1,1,{format:THREE.RedFormat});
  constructor(){
    this.camera.layers.set(1);
    this.camera.position.set(0,400,0);
    this.camera.up.set(0,0,-1);
    this.camera.lookAt(0,0,0);
    this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    this.target.depthTexture.name='Roof height';
  }
  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,air:Atmosphere,quality:Quality,phase:number):void{
    const l=air.light;
    if(quality==='low'){l.skyPhase.value=-1;return;}
    if(this.target.width===1){
      projectionDepth(this.camera,!!renderer.capabilities?.reversedDepthBuffer);
      this.target.setSize(2048,2048);
      const old=scene.overrideMaterial;
      try{
        renderer.setRenderTarget(this.target);
        scene.overrideMaterial=this.depth;
        renderer.render(scene,this.camera);
      } finally {scene.overrideMaterial=old;}
    }
    l.roofDepth.value=this.target.depthTexture;l.skyPhase.value=phase;
  }
  dispose():void{this.depth.dispose();this.target.dispose();}
}

/** Separate depth draws for each cutout atlas. The scene contains both
 * distant tree clusters and finer, more transparent needles in the same
 * view. A single override map would select whichever was visited last. */
function foliageShadows(renderer:THREE.WebGLRenderer,scene:THREE.Scene,
                        camera:THREE.Camera,leaves:THREE.MeshDepthMaterial):void{
  const maps=new Map<number,THREE.Texture>();
  scene.traverseVisible(obj=>{
    if(!(obj instanceof THREE.Mesh)||!obj.material.map)return;
    if(obj.layers.isEnabled(4))maps.set(4,obj.material.map);
    if(obj.layers.isEnabled(6))maps.set(6,obj.material.map);
    if(obj.layers.isEnabled(7))maps.set(7,obj.material.map);
  });
  for(const [layer,map] of maps){
    leaves.map=map;scene.overrideMaterial=leaves;renderer.autoClear=false;
    camera.layers.set(layer);
    renderer.render(scene,camera);
  }
}

/** Two nested views share a depth texture. The left square covers the
 * mountains and riverbanks. The right resolves roots, clipped tree crowns
 * and shadows on the east road at < 0.8 m/texel on the balanced preset.
 * The remaining strip above the right square receives three parallel
 * views of the crossings with the same physical depth interval. */
export function valleyAtlas(quality:Quality,limit:number):[number,number] {
  const far=quality==='high'?3840:2816, near=quality==='high'?3072:2304;
  const fit=Math.min(1,limit/(far+near));
  return [Math.floor(far*fit),Math.floor(near*fit)];
}
export class ValleyShadow {
  private camera=new THREE.OrthographicCamera(-4530,4530,4530,-4530,1,14600);
  private depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false});
  private leaves=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false,alphaTest:.33});
  private target=new THREE.WebGLRenderTarget(1,1,{format:THREE.RedFormat});
  private anchor=new THREE.Vector3(2350,185,0);
  private revision=-1;

  constructor(){
    this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    this.target.depthTexture.name='Pelennor sunlight';
  }
  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,air:Atmosphere,quality:Quality):void{
    const l=air.light;
    if(quality==='low'){l.valleyTexel.value=0;return;}
    const [far,near]=valleyAtlas(quality,renderer.capabilities.maxTextureSize);
    if(this.revision!==air.landscapeRevision||this.target.height!==far){
      this.revision=air.landscapeRevision;
      this.target.setSize(far+near,far);
      const c=this.camera;
      projectionDepth(c,!!renderer.capabilities?.reversedDepthBuffer);
      c.position.copy(this.anchor).addScaledVector(l.sunDirection.value,7300);
      c.lookAt(this.anchor);
      c.updateMatrixWorld();
      const old=scene.overrideMaterial,clear=renderer.autoClear;
      const draw=(x:number,size:number,y=0,width=size)=>{
        this.target.viewport.set(x,y,width,size);
        renderer.setRenderTarget(this.target);
        renderer.autoClear=x===0;
        scene.overrideMaterial=this.depth;
        c.layers.set(3);
        renderer.render(scene,c);
        foliageShadows(renderer,scene,c,this.leaves);
      };
      try {
        c.left=c.bottom=-4530;c.right=c.top=4530;
        c.updateProjectionMatrix();
        l.valleyMatrix.value.copy(shadowBias(c.reversedDepth)).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
        draw(0,far);
        const centre=new THREE.Vector3(634,41,0).applyMatrix4(l.valleyMatrix.value);
        const x=(centre.x-.5)*9060, y=(centre.y-.5)*9060, extent=888;
        c.left=x-extent;c.right=x+extent;c.bottom=y-extent;c.top=y+extent;
        c.updateProjectionMatrix();
        l.innerValley.value.set(centre.x,centre.y,4530/extent,near);
        draw(far,near);
        if(air.region){
          // Reuse the vacant strip without allocating another depth texture.
          // All five light projections share the same basis, so each site
          // needs only the offset in the broad view and a new texel scale.
          const span=Math.min(far-near,Math.floor(near/4));
          const sites=[air.region.osgiliath,air.region.causeway,air.region.harlond];
          for(const [i,[east,south]] of sites.entries()){
            const anchor=new THREE.Vector3(east,12,south);
            const height=[976,364,520][i];
            const aspect=i===0?2:1;
            const uv=anchor.clone().applyMatrix4(l.valleyMatrix.value);
            l.outerValley.value[i].set(uv.x,uv.y,uv.z-7299/14599,9060/height);
            c.position.copy(anchor).addScaledVector(l.sunDirection.value,7300);
            c.left=-(c.right=height*aspect/2);
            c.bottom=-(c.top=height/2);
            c.updateMatrixWorld();
            c.updateProjectionMatrix();
            draw(far+(i===0?0:i+1)*span,span,near,span*aspect);
          }
        }else for(const v of l.outerValley.value)v.w=0;
      }finally{scene.overrideMaterial=old;renderer.autoClear=clear;}
    }
    l.valleyDepth.value=this.target.depthTexture;
    l.valleyTexel.value=1/far;
  }
  dispose():void {this.target.dispose();this.depth.dispose();this.leaves.dispose();}
}

/** A second, stable 82 m sun projection supplements the city-wide map.
 * Static opaque architecture uses layer 1. People have animated contact
 * shadows, and the main map retains the cutouts of the foliage. */
export class StreetShadow {
  private camera=new THREE.OrthographicCamera(-41,41,41,-41,1,960);
  private depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false});
  private target=new THREE.WebGLRenderTarget(1,1,{format:THREE.RedFormat});
  private leaves=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false,alphaTest:.34});
  private anchor=new THREE.Vector3(1e5,0,0);
  private focus=new THREE.Vector3();
  private revision=-1;

  constructor() {
    this.camera.layers.set(1);
    this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    this.target.depthTexture.name='Near sun depth';
  }
  /** The near sun also sees coloured grass instances, with and without cutouts. */
  prime(device:THREE.WebGLRenderer,sample:THREE.Scene,eye:THREE.Camera,ground:THREE.Group):void {
    const old=sample.overrideMaterial,mask=eye.layers.mask;
    try{
      eye.layers.set(1);
      sample.overrideMaterial=this.depth;
      device.render(sample,eye);
      const leaf=ground.children.find(o=>o.layers.isEnabled(4));
      if(leaf instanceof THREE.Mesh&&leaf.material.map){
        this.leaves.map=leaf.material.map;
        eye.layers.set(4);
        sample.overrideMaterial=this.leaves;
        device.render(sample,eye);
      }
    }finally{
      sample.overrideMaterial=old;eye.layers.mask=mask;
      this.leaves.map=null;
    }
  }
  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.PerspectiveCamera,
         air:Atmosphere,quality:Quality,moving:boolean):void {
    const l=air.light,p=eye.position;
    l.localTexel.value=0;
    if(quality==='low'||!air.closeToGround&&(p.y>326||p.x*p.x+p.z*p.z>510*510&&p.y>118))return;
    eye.getWorldDirection(this.focus).multiplyScalar(12).add(p);
    const size=quality==='high'?2048:1536;
    const step=l.woodland.value>0?(moving?11:8):(moving?24:13);
    const moved=this.anchor.distanceToSquared(this.focus)>step*step;
    if(this.revision!==air.revision||this.target.width!==size||moved){
      this.target.setSize(size,size);
      this.revision=air.revision;
      this.anchor.copy(this.focus).multiplyScalar(1/8).round().multiplyScalar(8);
      projectionDepth(this.camera,eye.reversedDepth);
      this.camera.position.copy(this.anchor).addScaledVector(l.sunDirection.value,520);
      this.camera.lookAt(this.anchor);
      this.camera.updateMatrixWorld();
      l.localMatrix.value.copy(shadowBias(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
      const old=scene.overrideMaterial,clear=renderer.autoClear;
      scene.overrideMaterial=this.depth;
      try {
        renderer.setRenderTarget(this.target);
        renderer.render(scene,this.camera);
        foliageShadows(renderer,scene,this.camera,this.leaves);
      } finally {
        this.camera.layers.set(1);
        scene.overrideMaterial=old;renderer.autoClear=clear;
      }
    }
    l.localDepth.value=this.target.depthTexture;
    l.localTexel.value=1/size;
  }
  dispose():void {this.target.dispose();this.depth.dispose();this.leaves.dispose();}
}

/** A real second view, clipped to the upper half-space of the selected
 * surface. Its world-to-texture matrix travels with the cached view. */
export class PlanarReflection {
  private normal=new THREE.Vector3(0,1,0);
  private camera=new MirrorView();
  private target:THREE.WebGLRenderTarget;
  private look=new THREE.Vector3();
  private frustum=new THREE.Frustum();
  private vp=new THREE.Matrix4();
  private sphere=new THREE.Sphere();
  private eyeMatrix=new THREE.Matrix4();
  private eyeProjection=new THREE.Matrix4();
  private revision=-1;
  private last=-1e5;
  private level=-1e4;
  private moving=false;

  constructor(type:THREE.TextureDataType) {
    this.target=new THREE.WebGLRenderTarget(1,1,{type,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
    this.target.texture.name='Clipped planar reflection';
  }

  private surface(eye:THREE.PerspectiveCamera):number|null {
    const p=eye.position;
    this.normal.set(0,1,0);
    if(inHall(p))return floorLevel;
    const stream=streamPlane(p);
    if(stream!==null)return stream;
    if(p.y>-4.6&&p.y<1600&&Math.abs(p.x-riverCentre(p.z))<2350*riverScale(p.z)){
      const x=riverCentre(p.z);
      eye.getWorldDirection(this.look);
      if(Math.abs(p.x-x)<238*riverScale(p.z)||this.look.x*(x-p.x)>0||this.look.y<-.68)return -4.7;
    }
    this.vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.vp,eye.coordinateSystem,eye.reversedDepth);
    for(const {center,radius} of reflectingPools){
      if(p.y<=center.y+.04||p.distanceToSquared(center)>radius*radius*610)continue;
      this.sphere.set(center,radius);
      if(this.frustum.intersectsSphere(this.sphere))return center.y;
    }
    // First circle. From the east the gate towers have a common planar
    // face. Elsewhere take a tangent to the cylindrical curtain at the
    // centre of the visible arc. The shader fades the approximation as
    // the surfaces separate. Keep a positive clearance at the near clip.
    const radius=316, r=Math.hypot(p.x,p.z);
    if(p.y>-2&&p.y<72&&r>radius+.45&&r<radius+128){
      const towerFace=radius+8;
      this.sphere.center.set(towerFace,13,0);this.sphere.radius=24;
      if(p.x>towerFace+.45&&Math.abs(p.z)<82&&this.frustum.intersectsSphere(this.sphere)){
        this.normal.set(1,0,0);return towerFace;
      }
      const n=this.normal.set(p.x/r,0,p.z/r);
      this.sphere.center.copy(n).multiplyScalar(radius);
      this.sphere.center.y=8;this.sphere.radius=47;
      eye.getWorldDirection(this.look);
      if(this.look.dot(n)<.16&&this.frustum.intersectsSphere(this.sphere))return radius;
    }
    return null;
  }

  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.PerspectiveCamera,
         air:Atmosphere,quality:Quality,moving:boolean,time:number,
         include?:(camera:THREE.Camera,index:number)=>void):void {
    const l=air.light,h=quality==='low'?null:this.surface(eye);
    if(h===null){l.mirrorLevel.value=-1e4;this.level=-1e4;return;}
    const inside=h===floorLevel;
    const pending=this.revision!==air.revision||h!==this.level||this.moving!==moving||
      (!moving&&!this.eyeProjection.equals(eye.projectionMatrix));
    if(!pending){
      // Animate reflections at a lower rate than the eye. Never re-use a
      // projection from a different water level, light or resized viewport.
      if(time-this.last<(inside?(moving?24:920):moving?82:245)&&
        (moving||this.eyeMatrix.equals(eye.matrixWorld)))return;
    }
    this.revision=air.revision;this.level=h;this.last=time;this.moving=moving;
    this.eyeMatrix.copy(eye.matrixWorld);this.eyeProjection.copy(eye.projectionMatrix);
    const c=this.camera;
    const axis=this.normal;
    if(!c.aim(eye,axis,h)){l.mirrorLevel.value=this.level=-1e4;return;}
    const width=inside?(quality==='high'?1280:896):quality==='high'?1024:640;
    this.target.setSize(width,Math.min(1024,Math.round(width/c.aspect)));
    // Exclude the water material itself and unbind its sampler to prevent
    // framebuffer feedback, including from wet paving in the reflection.
    l.mirror.value=null;l.mirrorLevel.value=-1e4;
    c.layers.set(inside?hallLayer:2);
    if(!inside)include?.(c,0);
    bindPassTarget(renderer,this.target);
    l.mirrorNormal.value.copy(axis);l.reflectedHeight.value=h;l.reflectedView.value=true;
    try { renderer.render(scene,c); } finally { l.reflectedView.value=false; }
    l.mirrorMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    l.mirror.value=this.target.texture;l.mirrorLevel.value=h;
  }
  invalidate():void {this.revision=-1;}
  dispose():void {this.target.dispose();}
}
