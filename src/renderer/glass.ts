import * as THREE from 'three';
import { bindPassTarget } from './pass';
import { MirrorView } from './mirror-view';
import type { Atmosphere } from '../atmosphere';
import type { Quality } from '../types';
import type { CollisionWorld } from '../collision';
import { inHall } from './hall';

export interface Facade {
  normal:THREE.Vector3;
  h:number;
  score:number;
  crop:THREE.Box2;
}
type Blockers=Pick<CollisionWorld,'occluded'>;

/** Every pane has two UVs marking the ends of its sill. They survive
 * quantization, meshopt triangle reordering and sector instancing. Read the
 * streamed mesh directly so even a small fanlight has its own depth.
 * Only needed when the eye has stopped. */
export function windowPlanes(scene:THREE.Object3D,eye:THREE.PerspectiveCamera,blockers?:Blockers):Facade[]{
  const planes:Facade[]=[];
  const vp=new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(vp,eye.coordinateSystem,eye.reversedDepth);
  const axes=new THREE.Matrix3(),base=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
  const centre=new THREE.Vector3(),test=new THREE.Vector3(),normal=new THREE.Vector3();
  const sphere=new THREE.Sphere(),world=new THREE.Matrix4(),p=eye.position;
  const screen=new THREE.Vector2();
  function inspect(geometry:THREE.BufferGeometry):void{
    const bound=geometry.boundingSphere;
    if(bound){
      sphere.copy(bound).applyMatrix4(world);
      if(sphere.distanceToPoint(p)>37||!frustum.intersectsSphere(sphere))return;
    }
    const vertices=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
    const normals=geometry.getAttribute('normal'),tris=geometry.index;
    if(!vertices||!uv||!normals||!tris)return;
    axes.getNormalMatrix(world);
    const ids=tris.array;
    for(let i=0;i<ids.length;i+=3){
      let a=ids[i],b=ids[i+1],c=ids[i+2];
      // Orient the triangle by the first, horizontal edge. Rotating
      // indices leaves the original winding intact.
      if(uv.getX(a)>.002||uv.getX(b)<.998){
        if(uv.getX(b)<.002&&uv.getX(c)>.998){const t=a;a=b;b=c;c=t;}
        else if(uv.getX(c)<.002&&uv.getX(a)>.998){const t=c;c=b;b=a;a=t;}
        else continue;
      }
      const level=uv.getY(a);
      if((level>.002&&Math.abs(level-.55)>.002)||Math.abs(level-uv.getY(b))>.002)continue;
      base.fromBufferAttribute(vertices,a).applyMatrix4(world);
      if(base.distanceToSquared(p)>37*37)continue;
      normal.fromBufferAttribute(normals,a).applyNormalMatrix(axes);
      const h=normal.dot(base),gap=normal.dot(p)-h;
      if(gap<.19)continue;
      right.fromBufferAttribute(vertices,b).applyMatrix4(world).sub(base);
      const width=right.length();
      up.fromBufferAttribute(vertices,c).applyMatrix4(world).sub(base);
      const height=Math.min(10.,.45*up.y/Math.max(.001,uv.getY(c)-level));
      if(width<.18||height<.21)continue;
      centre.copy(base).addScaledVector(right,.5);centre.y+=height*.42;
      const distance=centre.distanceTo(p);
      if(distance>35||width*height<.00074*distance*distance)continue;
      test.copy(centre).applyMatrix4(vp);
      const margin=1.7*Math.max(width,height)/distance;
      if(test.z>1||eye.reversedDepth&&test.z<0||Math.max(Math.abs(test.x),Math.abs(test.y))>1+margin)continue;
      const priority=1/(1+test.x*test.x+test.y*test.y);
      // Glazing is often behind a mullion. Test the outer edge of
      // the reveal. The reflected camera still sits on the real pane.
      test.copy(centre).addScaledVector(normal,Math.min(.79,gap*.71));
      if(blockers?.occluded(p,test))continue;
      let plane=planes.find(w=>normal.dot(w.normal)>.99996&&Math.abs(w.normal.dot(centre)-w.h)<.056);
      if(!plane){
        plane={normal:normal.clone(),h,crop:new THREE.Box2(),score:0};
        planes.push(plane);
      }
      plane.score+=priority*width*height*gap/Math.max(.5,distance**3);
      for(let corner=0;corner<4;corner++){
        test.copy(base);
        if(corner&1)test.add(right);
        if(corner&2)test.y+=height;
        test.applyMatrix4(vp);
        // Reflection reverses screen X. Pad for the variation in the casting.
        plane.crop.expandByPoint(screen.set(-test.x,test.y));
      }
    }
  }
  scene.traverseVisible(object=>{
    if(!(object instanceof THREE.Mesh)||object.material.name!=='MT_glass')return;
    if(object instanceof THREE.InstancedMesh){
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,world);world.premultiply(object.matrixWorld);
        inspect(object.geometry);
      }
    }else{
      world.copy(object.matrixWorld);
      inspect(object.geometry);
    }
  });
  const edges=new THREE.Box2(new THREE.Vector2(-1.12,-1.12),new THREE.Vector2(1.12,1.12));
  return planes.filter(w=>w.score>.001&&
    !w.crop.expandByScalar(.11).intersect(edges).isEmpty()).sort((a,b)=>b.score-a.score);
}

/** Each selected facade gets a small floating-point image. Capture one
 * per settled frame. Keeping the associated projector lets the eye turn
 * without dragging an old reflection across a different wall. */
export class WindowReflections {
  private camera=new MirrorView();
  private images:THREE.WebGLRenderTarget[]=[];
  private eye=new THREE.Vector3(1e5,0,0);
  private saved=new THREE.Vector3();
  private revision=-1;
  private selected:Facade[]=[];
  private cursor=0;
  private moved=true;
  private last=-1e5;
  constructor(private type:THREE.TextureDataType,private blockers?:Blockers){}

  invalidate():void {this.revision=-1;}

  render(device:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.PerspectiveCamera,
         air:Atmosphere,quality:Quality,moving:boolean,time:number,
         include?:(camera:THREE.Camera,index:number)=>void):void{
    const l=air.light;
    const p=eye.position;
    if(moving||quality==='low'||Math.abs(p.x)>368||Math.abs(p.z)>368||p.y>315||inHall(p)){
      const carry=moving&&this.revision===air.revision&&quality!=='low';
      l.paneBlend.value=carry?1-THREE.MathUtils.smoothstep(this.eye.distanceTo(p),.01,.97):0;
      if(!l.paneBlend.value)l.paneMaps.value.fill(null);
      this.moved=true;
      return;
    }
    if(this.moved||this.revision!==air.revision){
      this.moved=false;
      this.selected=windowPlanes(scene,eye,this.blockers).slice(0,quality==='high'?3:2);
      this.cursor=0;
      this.revision=air.revision;
      this.eye.copy(p);
      l.paneMaps.value.fill(null);
      for(const plane of l.panePlanes.value)plane.set(0,0,0,0);
    }
    l.paneBlend.value=this.selected.length?1:0;
    if(!this.selected.length||(this.cursor>=this.selected.length&&time-this.last<482))return;
    const i=this.cursor++%this.selected.length;
    const {normal,h,crop}=this.selected[i];
    const camera=this.camera;
    if(!camera.aim(eye,normal,h,crop))return;
    const size=quality==='high'?640:384;
    let image=this.images[i];
    if(!image){
      image=this.images[i]=new THREE.WebGLRenderTarget(size,size,{
        type:this.type,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true
      });
      image.texture.name='Glass reflection '+i;
    }
    image.setSize(size,size);
    this.last=time;
    // Do not feed a texture currently attached to the framebuffer back
    // into its own draw. Exclude reflections within reflections.
    camera.layers.set(2);
    include?.(camera,i+1);
    this.saved.copy(l.mirrorNormal.value);
    const level=l.reflectedHeight.value,mirror=l.mirrorLevel.value;
    l.paneMaps.value[i]=null;
    l.mirrorLevel.value=-1e4;
    l.mirrorNormal.value.copy(normal);
    l.reflectedHeight.value=h;
    l.reflectedView.value=true;
    bindPassTarget(device,image);
    try{device.render(scene,camera);}finally{
      l.reflectedView.value=false;
      l.mirrorNormal.value.copy(this.saved);
      l.mirrorLevel.value=mirror;
      l.reflectedHeight.value=level;
    }
    l.paneMatrices.value[i].multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    l.panePlanes.value[i].set(normal.x,normal.y,normal.z,h);
    l.paneMaps.value[i]=image.texture;
  }
  dispose():void{for(const image of this.images)image?.dispose();}
}

export const glassSampling=/* glsl */ `
uniform sampler2D paneMaps[3];
uniform vec4 panePlanes[3];
uniform mat4 paneMatrices[3];
uniform float paneBlend;

vec4 paneImage(sampler2D image,vec4 plane,mat4 projector,vec3 p,vec3 n,float facet,float lod){
  float gap=dot(plane.xyz,p)-plane.w;
  float align=dot(plane.xyz,n);
  if(align<.998||abs(gap)>.104)return vec4(0.);
  vec4 q=projector*vec4(p-gap*plane.xyz,1.);
  vec2 uv=.5+.5*q.xy/max(.01,q.w);
  vec2 rim=min(uv,1.-uv);
  float weight=smoothstep(.0,.026,min(rim.x,rim.y))*step(.01,q.w)*
               (1.-smoothstep(.057,.104,abs(gap)));
  if(weight<=0.)return vec4(0.);
  vec2 bend=vec2(facet*.011,.014*fract(facet*17.77))-vec2(.0055,.007);
  return vec4(textureLod(image,uv+bend,lod).rgb,weight);
}
`;
