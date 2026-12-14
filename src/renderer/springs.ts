import * as THREE from 'three';
import type { Radiance } from './radiance';
import { depthGLSL } from './depth';
import type { Quality } from '../types';

/** Positions are the lower pool surfaces. The bronze outlets are in
 * architecture.py and street.py. Rings on the pools use the same impacts. */
export const springs=[
  {center:new THREE.Vector3(42,213.98,0),radius:3.4,jets:16,outlet:1.15,fall:1.835,rise:1.06,
    reach:.81,variation:.08,spout:2.28},
  {center:new THREE.Vector3(281,.916,-5.3),radius:1.6,jets:6,outlet:.75,fall:1.407,rise:.037,
    reach:.4,variation:0,spout:1.464},
];
// The market well and the roadside trough are quiet pools. They share
// the mirror pass but have no jets. Match the exported water surfaces
// in cooperage.py, including each court's local paving height.
export const reflectingPools=[
  ...springs,
  {center:new THREE.Vector3(202.8*Math.cos(.64),71.104+.866,202.8*Math.sin(.64)),radius:.88},
  {center:new THREE.Vector3(1111,.766,-16.8),radius:1.415},
];
type Spring=typeof springs[number];

const vertex=/* glsl */`
  ${depthGLSL}
  attribute vec3 scatter;
  uniform float time, screenHeight, duration, fall, rise, outlet, spout;
  uniform vec2 reach;
  uniform float localTexel;
  uniform highp sampler2D localDepth;
  uniform mat4 localMatrix;
  varying vec4 drop;
  void main(){
    // Streams, secondary drops and the central upward plume all follow
    // free fall, y(t) = y0 + v0*t - g*t*t/2, with independent phase.
    float a=position.x, mode=position.z;
    vec2 axis=vec2(cos(a),sin(a));
    float radius=reach.x+reach.y*sin(3.*a);
    float k=scatter.x;
    float f=fract(position.y+time/duration);
    float diameter=.031;
    float opacity=.39;
    vec3 p;
    if(mode<.5){
      vec2 side=vec2(-axis.y,axis.x);
      float speed=rise-2.*(fall+rise)*f;
      float spread=.011+.018*f+.036*f*f*smoothstep(.31,.88,k);
      vec2 xz=axis*(outlet+f*radius)+(axis*scatter.y+side*scatter.z)*spread;
      float h=fall+rise*f-(fall+rise)*f*f;
      p=vec3(xz.x,h,xz.y);
      diameter*=mix(1.69,.5,k)*inversesqrt(1.+.75*abs(speed));
      opacity*=.44+.56*k;
    }else if(mode<1.5){
      float flight=.13+.24*k;
      f=fract(position.y+time/flight);
      vec2 xz=axis*(outlet+radius)+scatter.yz*(.046+.29*f);
      float h=.004+4.905*flight*flight*f*(1.-f);
      p=vec3(xz.x,h,xz.y);
      diameter=.009+.014*abs(scatter.y);
      opacity=.54-.29*f;
    }else if(mode>2.5){
      // Bare branch tips over the outer basin, in pool coordinates.
      // The pendant grows for part of a cycle, then separates and falls.
      // The same clock, offset and drop height drive the rings on the pool.
      float period=position.y;
      float elapsed=mod(time+position.x,period);
      float tip=scatter.y;
      p=scatter;
      f=clamp(elapsed/sqrt(tip/4.905),0.,1.);
      p.y=tip-4.905*elapsed*elapsed;
      if(elapsed>sqrt(tip/4.905)){
        p.y=tip;
        diameter=.025*smoothstep(.82,period,elapsed);
      }else{
        diameter=.025;
      }
      opacity=mode>3.5?.42:.91;
      if(mode>3.5)diameter*=.57;
    }else{
      float flight=.59+.18*k;
      f=fract(position.y+time/flight);
      vec2 xz=axis*(.012+.063*scatter.y+.27*f*k)+.035*f*scatter.yz;
      float h=spout+4.905*flight*flight*f*(1.-f)-(spout-fall)*f;
      p=vec3(xz.x,h,xz.y);
      diameter=.016+.039*(1.-k);
      opacity=.26;
    }
    vec4 world=modelMatrix*vec4(p,1.);
    float sun=1.;
    if(localTexel>0.){
      vec3 s=(localMatrix*world).xyz;
      if(max(abs(s.x-.5),abs(s.y-.5))<.49)
        sun=step(s.z-.0004,shadowRange(texture2D(localDepth,s.xy).r));
    }
    vec4 eye=viewMatrix*world;
    float size=.5*screenHeight*projectionMatrix[1][1]*diameter/max(.07,-eye.z);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(size,1.,52.);
    float sparkle=sin(34.*f+scatter.y*317.);
    drop=vec4(opacity*min(1.,size),sparkle,sun,mode);
  }`;

const fragment=/* glsl */`
  varying vec4 drop;
  uniform vec3 sunTint, sunDirection, horizon;
  void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float rr=dot(q,q);
    if(rr>1.)discard;
    vec3 n=vec3(q.x,-q.y,sqrt(max(.0001,1.-rr)));
    vec3 v=vec3(0.,0.,1.);
    vec3 light=mat3(viewMatrix)*sunDirection;
    float alignment=max(0.,dot(light,reflect(-v,n)));
    float glint=pow(alignment,48.)+pow(alignment,9.)*.27;
    float flicker=smoothstep(.88,1.,drop.y);
    float core=drop.w<.5?.23:.63;
    vec3 c=mix(vec3(.058,.102,.121),horizon,clamp(core+.31*n.y+.29*rr,.09,1.));
    c*=.45+.42*drop.z+.21*drop.y;
    c+=sunTint*drop.z*(glint*6.2+.47*flicker);
    float a=(1.-smoothstep(.36,1.,rr))*drop.x;
    gl_FragColor=vec4(c,a);
  }`;

function jet(source:Spring,light:Radiance) {
  // Interleave outlets so reducing the draw range affects density only.
  let state=4719;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const seed:number[]=[],scatter:number[]=[];
  if(source===springs[0]){
    // Two blunt ends, exported by city.white_tree at (41.20,216.34,1.38)
    // and (41.66,216.27,-1.74). Secondary beads follow by 37 ms.
    for(const t of [0,.037]){
      seed.push(.604-t,1.817,t?4:3, 1.239-t,2.224,t?4:3);
      scatter.push(-.8,2.36,1.38, -.34,2.29,-1.74);
    }
  }
  for(let j=0;j<512;j++){
    for(let k=0;k<source.jets;k++){
      const mode=j%8===0?1:j%8===1?2:0;
      const a=2*Math.PI*(k+(mode===2?random():0))/source.jets;
      seed.push(a,random(),mode);
      scatter.push(random(),random()*2-1,random()*2-1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(seed,3));
  geo.setAttribute('scatter',new THREE.Float32BufferAttribute(scatter,3));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.3,0),source.radius+.72);
  const material=new THREE.ShaderMaterial({
    name:'Fountain droplets',vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,uniforms:{
      time:light.time,sunDirection:light.sunDirection,sunTint:light.sunTint,horizon:light.horizon,
      localTexel:light.localTexel,localDepth:light.localDepth,localMatrix:light.localMatrix,
      screenHeight:{value:1},outlet:{value:source.outlet},spout:{value:source.spout},
      duration:{value:Math.sqrt((source.fall+source.rise)/4.905)},
      fall:{value:source.fall},rise:{value:source.rise},reach:{value:new THREE.Vector2(source.reach,source.variation)},
    }
  });
  const points=new THREE.Points(geo,material);
  points.name='Fountain water';
  points.position.copy(source.center);
  return points;
}

export class FountainSpray {
  private items:ReturnType<typeof jet>[];
  get sample():THREE.Points|undefined{return this.items[0];}
  constructor(scene:THREE.Scene,light:Radiance) {
    this.items=springs.map(source=>jet(source,light));
    scene.add(...this.items);
  }
  update(camera:THREE.Camera,quality:Quality,height:number):void {
    for(const obj of this.items){
      const d2=camera.position.distanceToSquared(obj.position);
      obj.visible=d2<145*145;
      if(!obj.visible)continue;
      obj.material.uniforms.screenHeight.value=height;
      const n=quality==='low'||d2>45*45?.5:1;
      obj.geometry.setDrawRange(0,obj.geometry.getAttribute('position').count*n);
    }
  }
  dispose():void {
    for(const obj of this.items){
      obj.geometry.dispose();obj.material.dispose();obj.removeFromParent();
    }
  }
}
