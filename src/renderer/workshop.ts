import * as THREE from 'three';
import clay from '../../assets/source/jar.json' with {type:'json'};
import type { Atmosphere } from '../atmosphere';
import type { PopulationData } from '../life';
import type { Quality } from '../types';

export const workshopLayer=9;
interface Counter{centre:THREE.Vector3; angle:THREE.Vector2}

/** A single small HDR cube serves the nine stalls. Keep moving people out
 * of the static map and the jar and its handles inside the near plane.
 * As at the Tower, keep the faces in linear radiance until the lens pass. */
export class MarketProbe{
  private counters:Counter[]=[];
  private camera?:THREE.CubeCamera;
  private active?:Counter;
  private revision=-1;

  constructor(private type:THREE.TextureDataType){}

  setStands(data:PopulationData):void{
    const positions=new Map(data.paths.map(path=>[path.id,path.points[0]]));
    this.counters=[];
    for(const a of data.agents){
      if(!/^stall-\d+-trader$/.test(a.path))continue;
      const origin=positions.get(a.path);
      if(!origin||a.yaw===undefined)continue;
      const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
      const depth=clay.depth+clay.setback;
      this.counters.push({centre:new THREE.Vector3(s*depth,clay.base-clay.floor+.194,c*depth)
        .add(new THREE.Vector3(...origin)),angle:new THREE.Vector2(c,s)});
    }
    this.active=undefined;
  }

  render(device:THREE.WebGLRenderer,scene:THREE.Scene,eye:THREE.Camera,
         air:Atmosphere,quality:Quality,moving:boolean):void{
    const light=air.light;
    light.stallMap.value=null;
    light.stallBlend.value=0;
    let nearest:Counter|undefined,distance=100;
    for(const counter of this.counters){
      const d=counter.centre.distanceToSquared(eye.position);
      if(d<distance){distance=d;nearest=counter;}
    }
    if(!nearest||quality==='low'){
      if(this.camera&&(quality==='low'||this.camera.position.distanceToSquared(eye.position)>48**2))
        this.dispose();
      return;
    }
    const size=quality==='high'?192:128;
    // Do not pay for six views of every counter passed during a flight.
    // Once captured, a map remains valid through small hand-held moves.
    if(this.camera?.renderTarget.width!==size||this.revision!==air.revision||this.active!==nearest){
      if(moving)return;
      if(this.camera?.renderTarget.width!==size){
        this.dispose();
        const target=new THREE.WebGLCubeRenderTarget(size,{
          type:this.type,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
        });
        target.texture.name='Canopy and market street';
        this.camera=new THREE.CubeCamera(.205,43,target);
        this.camera.layers.set(workshopLayer);
      }
      this.camera.position.copy(nearest.centre);
      const pending=air.sun.shadow.needsUpdate;
      try{
        this.camera.update(device,scene);
      }finally{
        if(pending)air.sun.shadow.needsUpdate=true;
      }
      this.revision=air.revision;
      this.active=nearest;
    }
    light.stallMap.value=this.camera.renderTarget.texture;
    light.stallCentre.value.copy(nearest.centre);
    light.stallYaw.value.copy(nearest.angle);
    light.stallBlend.value=1-THREE.MathUtils.smoothstep(distance,25,100);
  }

  dispose():void{
    this.camera?.renderTarget.dispose();
    this.camera=undefined;
    this.active=undefined;
    this.revision=-1;
  }
}

export const stallSampling=/* glsl */ `
uniform highp samplerCube stallMap;
uniform vec3 stallCentre;
uniform vec2 stallYaw;
uniform float stallBlend;

vec3 clayReflection(vec3 point,vec3 ray,float lod,vec3 fallback){
  if(stallBlend<=0.)return fallback;
  vec3 offset=point-stallCentre;
  mat2 stall=mat2(stallYaw,vec2(-stallYaw.y,stallYaw.x));
  vec3 p=offset,d=ray;
  p.xz=stall*p.xz;
  d.xz=stall*d.xz;
  // The awning ends above the eye side of the table. Beyond its edge
  // a ray sees white masonry across the lane, or a gap of sky.
  vec3 lo=vec3(-2.78,-.2615,-2.14),hi=vec3(2.78,1.81,1.26);
  if(any(lessThan(p,lo))||any(greaterThan(p,hi)))return fallback;
  // Stretch the top of the box to the pitched linen in the local frame.
  float top=(1.69-p.y-.176*p.z)/max(.00001,d.y+.176*d.z);
  float bottom=(p.y-lo.y)/max(.00001,-d.y);
  vec2 sides=abs(mix(lo.xz,hi.xz,step(0.,d.xz))-p.xz)/max(abs(d.xz),vec2(.00001));
  float t=max(0.,min(min(sides.x,sides.y),min(top,bottom)));
  vec3 surroundings=textureLod(stallMap,offset+ray*t,lod).rgb;
  return mix(fallback,surroundings,stallBlend);
}
`;
