import * as THREE from 'three';
import chamber from '../../assets/source/summit.json';
import type { Atmosphere } from '../atmosphere';
import type { Quality } from '../types';

// V.1. The paving is .91 local metres above the base of the Tower Hall.
// The planned 4:5 vertical scale of the nave is baked into the GLB.
export const floorLevel=213.36+.91*.8;
export const hallLayer=8;
const summit=new THREE.Vector3().fromArray(chamber.centre);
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
  private atSummit=false;
  constructor(private type:THREE.TextureDataType){}
  render(device:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.Camera,air:Atmosphere,quality:Quality):void {
    const l=air.light;
    // The upper room and nave never overlap. Reuse a single cube, but
    // recapture it when the camera passes from one room to the other.
    const above=eye.position.distanceToSquared(summit)<12*12;
    if(quality==='low'||!above&&!inHall(eye.position)){
      l.hallLit.value=l.summitLit.value=false;l.hallMap.value=null;
      if(this.camera&&(quality==='low'||eye.position.distanceToSquared(l.hallCentre.value)>138*138))this.dispose();
      return;
    }
    const size=above?(quality==='high'?512:320):quality==='high'?384:256;
    if(this.camera?.renderTarget.width!==size){
      this.dispose();
      const target=new THREE.WebGLCubeRenderTarget(size,{
        type:this.type,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
      });
      target.texture.name=above?'Light beneath the summit':'Tower Hall interior';
      this.camera=new THREE.CubeCamera(above?.036:.15,above?370:65,target);
      this.camera.position.copy(above?summit:l.hallCentre.value);
      this.camera.layers.set(hallLayer);
    }
    if(this.revision!==air.hallRevision||this.preset!==air.preset||above!==this.atSummit){
      l.hallMap.value=null;l.hallLit.value=l.summitLit.value=false;
      this.atSummit=above;
      this.camera.update(device,scene);
      this.revision=air.hallRevision;this.preset=air.preset;
    }
    l.hallMap.value=this.camera.renderTarget.texture;
    l.hallLit.value=!above;l.summitLit.value=above;
  }
  dispose():void {
    this.camera?.renderTarget.dispose();
    this.camera=undefined;this.revision=-1;
  }
}

export const probeSampling=/* glsl */ `
uniform highp samplerCube hallMap;
uniform vec3 hallCentre;
uniform bool hallLit, summitLit;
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
