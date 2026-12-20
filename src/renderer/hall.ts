import * as THREE from 'three';
import chamber from '../../assets/source/summit.json';
import type { Atmosphere } from '../atmosphere';
import type { Quality } from '../types';

// V.1. The paving is .91 local metres above the base of the Tower Hall.
// The planned 4:5 vertical scale of the nave is baked into the GLB.
export const floorLevel=213.36+.91*.8;
export const hallLayer=8;
const summit=new THREE.Vector3().fromArray(chamber.centre);
const stewards=new THREE.Vector3(-393,155.12,18);
export function inHall(p:THREE.Vector3):boolean {
  return p.y>floorLevel+.035&&p.y<235.1&&p.x> -42.4&&p.x<5.4&&Math.abs(p.z)<17.45;
}

/** The black shafts and metalwork surround a small, nearly static room.
 * A box-corrected reflection probe sees the tall lights and the vault, even
 * when they are behind the camera. Only the polished floor needs a second
 * perspective view. Capture once per light, furnishing or quality change. */
export class HallProbe {
  private camera?:THREE.CubeCamera;
  private revision=-1;
  private preset='';
  private room='';
  constructor(private type:THREE.TextureDataType){}
  render(device:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.Camera,air:Atmosphere,quality:Quality):void {
    const l=air.light;
    // Reuse a single cube. The three interiors never share a viewpoint.
    const above=eye.position.distanceToSquared(summit)<12*12;
    const tomb=eye.position.distanceToSquared(stewards)<32*32;
    if(quality==='low'||!above&&!tomb&&!inHall(eye.position)){
      l.hallLit.value=l.summitLit.value=l.stewardsLit.value=false;l.hallMap.value=null;
      if(this.camera&&(quality==='low'||eye.position.distanceToSquared(this.camera.position)>138*138))this.dispose();
      return;
    }
    const room=above?'Light beneath the summit':tomb?'House of the Stewards':'Tower Hall interior';
    const size=above?(quality==='high'?512:320):quality==='high'?384:256;
    if(this.camera?.renderTarget.width!==size||room!==this.room){
      this.dispose();
      const target=new THREE.WebGLCubeRenderTarget(size,{
        type:this.type,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
      });
      target.texture.name=room;
      this.camera=new THREE.CubeCamera(above?.036:.15,above?370:65,target);
      this.camera.position.copy(above?summit:tomb?stewards:l.hallCentre.value);
      this.camera.layers.set(hallLayer);
      this.room=room;
    }
    if(this.revision!==air.hallRevision||this.preset!==air.preset){
      l.hallMap.value=null;l.hallLit.value=l.summitLit.value=l.stewardsLit.value=false;
      this.camera.update(device,scene);
      this.revision=air.hallRevision;this.preset=air.preset;
    }
    l.hallMap.value=this.camera.renderTarget.texture;
    l.hallLit.value=!above&&!tomb;l.summitLit.value=above;l.stewardsLit.value=tomb;
  }
  dispose():void {
    this.camera?.renderTarget.dispose();
    this.camera=undefined;this.revision=-1;
  }
}

export const probeSampling=/* glsl */ `
uniform highp samplerCube hallMap;
uniform vec3 hallCentre;
uniform bool hallLit, summitLit, stewardsLit;
const vec3 anorCentre=vec3(${chamber.centre.map(v=>v.toFixed(5)).join(',')});
const float anorRadius=${chamber.radius};
vec3 topReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(!summitLit)return sky*vec3(.071,.077,.082);
  // Parallax correction to the eight walls, the ceiling and floor.
  vec3 h=p-anorCentre;
  float t=(r.y<0.?.878+h.y:5.634-h.y)/max(.00001,abs(r.y));
  vec2 a=vec2(.92387953,.38268343);
  for(int i=0;i<4;i++){
    float d=dot(r.xz,a);
    t=min(t,(${chamber.inner}-sign(d)*dot(h.xz,a))/max(.00001,abs(d)));
    a=mat2(.70710678,.70710678,-.70710678,.70710678)*a;
  }
  return textureLod(hallMap,h+max(0.,t)*r,lod).rgb;
}
vec3 naveReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(p.y>290.17&&p.y<297.1&&distance(p.xz,anorCentre.xz)<2.15)
    return topReflection(p,r,lod,sky);
  float inside=stewardsInterior(p);
  if(inside>0.){
    // Intersect the actual room bounds before looking up the cube. Use a
    // diffuse fallback while capturing the room and on low memory devices.
    vec3 fill=vec3(.056,.05,.043)*fillTint;
    if(stewardsLit){
      vec3 here=p-vec3(-393.,155.12,18.);
      vec3 bounds=vec3(6.96,r.y<0.?3.442:11.81,5.96);
      vec3 t=(bounds-sign(r)*here)/max(abs(r),vec3(.00001));
      vec3 hit=here+max(0.,min(min(t.x,t.y),t.z))*r;
      fill=textureLod(hallMap,hit,lod+1.23).rgb;
    }
    return mix(sky,fill,inside);
  }
  vec3 h=p-hallCentre;
  if(any(greaterThan(abs(h),vec3(23.,11.85,17.34))))return sky;
  // During capture and in the lightest preset the room encloses the
  // polished surfaces just the same. Do not light the floor with open sky.
  if(!hallLit)return sky*vec3(.148,.136,.119);
  vec3 extent=vec3(22.51,11.5,17.14);
  vec3 travel=(extent-sign(r)*h)/max(abs(r),vec3(1.e-5));
  vec3 delta=h+r*max(0.,min(min(travel.x,travel.y),travel.z));
  return textureLod(hallMap,delta,lod).rgb;
}
`;
