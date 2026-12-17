import * as THREE from 'three';
import { Shutter } from './shutter';
import { ScreenPass, surface } from './pass';
import type { Vec3 } from '../types';
import type { Radiance } from './radiance';
import { depthGLSL } from './depth';
import { cloudDisc } from './clouds';
import halationGLSL from './halation.glsl?raw';
import lensGLSL from './lens.glsl?raw';

const solar = /* glsl */ `
${depthGLSL}
${cloudDisc}
uniform vec3 meterPosition,sunDirection;
uniform highp sampler2D depthMap;
uniform sampler2D radiance, lastMeter;
uniform float adapt, focusDistance;
uniform bool night;
uniform vec2 sunUV;
uniform float radius, aspect, inFront;
float subject(vec2 offset){
  return clamp(abs(texture2D(radiance,vec2(.5)+offset).a),.82,36000.);
}
float median(float a,float b,float c){
  return max(min(a,b),min(max(a,b),c));
}
void main(){
  // Sample the actual disc once per frame, never the luminance of a white wall.
  vec2 axis=vec2(radius/aspect,radius);
  float visible=0.;
  for(int j=0;j<16;j++){
    float i=float(j), a=i*2.39996323;
    vec2 uv=sunUV+axis*vec2(cos(a),sin(a))*sqrt((i+.5)/16.);
    float d=texture2D(depthMap,uv).r;
    vec2 edge=min(uv,1.-uv);
    visible+=(atHorizon(d)?1.:0.)*smoothstep(0.,.012,min(edge.x,edge.y));
  }
  // Log-average a centre-weighted set of points at 1x1. Adaptation
  // state stays on the GPU and the shutter never waits for a readback.
  float meter=0.;
  for(int i=0;i<96;i++){
    float a=2.399963*float(i), r=(float(i)+.5)/96.;
    vec2 uv=vec2(.5)+vec2(.475,.426)*vec2(cos(a),sin(a))*pow(r,.72);
    vec3 x=texture2D(radiance,uv).rgb;
    meter+=log2(clamp(dot(x,vec3(.213,.715,.072)),.003,1.6));
  }
  // Hold a dark sky while still letting the eye adjust inside a room.
  float gain=night?.48*(1.-smoothstep(-7.45,-4.43,meter/96.)):1.-smoothstep(-5.82,-2.93,meter/96.);
  vec4 memory=texture2D(lastMeter,vec2(.5));
  // Median of three lines ignores an isolated leaf or an opening
  // between railings. Meter focus in reciprocal metres, on the GPU.
  float h=median(subject(vec2(-.068,0.)),subject(vec2(0.)),subject(vec2(.068,0.)));
  float top=median(subject(vec2(-.042,.062)),subject(vec2(0.,.062)),subject(vec2(.042,.062)));
  float base=median(subject(vec2(-.042,-.062)),subject(vec2(0.,-.062)),subject(vec2(.042,-.062)));
  float focus=focusDistance>0.?1./focusDistance:1./median(h,top,base);
  float previous=memory.b*memory.b*1.25;
  float next=focusDistance>0.?focus:mix(focus,previous,adapt*adapt*step(.5,memory.a));
  visible*=clearDisc(meterPosition,sunDirection);
  gl_FragColor=vec4(inFront*visible/16.,mix(gain,memory.g,adapt),sqrt(next*.8),1.);
}`;

const downsample = /* glsl */ `
varying vec2 vUv;
uniform sampler2D image;
uniform vec2 spread;
uniform bool extract, night;
vec3 sampleLight(vec2 delta){
  vec3 c=texture2D(image,vUv+spread*delta).rgb;
  if(!extract)return c;
  float b=max(c.r,max(c.g,c.b));
  // A candle behind a distant pane can cover only a fraction of a
  // pixel. Gather its amber light below the daytime bloom threshold.
  if(night&&c.r>c.b)return c*smoothstep(.034,.32,c.r-c.b)*min(3.8,2.8/max(.01,b));
  return c*smoothstep(.77,2.01,b)*min(1.,10./max(.01,b));
}
void main(){
  vec3 sum=sampleLight(vec2(0.))*4.;
  sum+=sampleLight(vec2(-1.,-1.))+sampleLight(vec2(-1.,1.))
     +sampleLight(vec2(1.,-1.))+sampleLight(vec2(1.,1.));
  sum+=sampleLight(vec2(0.,-1.))+sampleLight(vec2(0.,1.))
     +sampleLight(vec2(1.,0.))+sampleLight(vec2(-1.,0.));
  gl_FragColor=vec4(sum/12.,1.);
}`;

export class Lens {
  private disc=surface('Sun visibility',THREE.UnsignedByteType);
  private previous=surface('Exposure memory',THREE.UnsignedByteType);
  private stamp=-Infinity;
  private blur:THREE.WebGLRenderTarget[];
  private veil:THREE.WebGLRenderTarget;
  private combine:ScreenPass;
  private sunlight={
    depthMap:{value:null as THREE.Texture|null},sunUV:{value:new THREE.Vector2()},
    radiance:{value:null as THREE.Texture|null},lastMeter:{value:null as THREE.Texture|null},adapt:{value:0},
    meterPosition:{value:new THREE.Vector3()},
    focusDistance:{value:0},radius:{value:.005},aspect:{value:1},inFront:{value:0},
  };
  private filter={
    image:{value:null as THREE.Texture|null},spread:{value:new THREE.Vector2()},extract:{value:false},
  };
  private still?:THREE.WebGLRenderTarget;
  private sensor={
    still:{value:null as THREE.Texture|null},mixShot:{value:1},prefilter:{value:false},
    sensor:{value:null as THREE.Texture|null},transmission:{value:this.disc.texture},
    solar:this.sunlight.sunUV, solarRadius:this.sunlight.radius, aspect:this.sunlight.aspect,
    focal:{value:0}, exposure:{value:1}, effects:{value:1},moving:{value:0},reproject:{value:false},texel:{value:new THREE.Vector2()},
  };
  private solar:ScreenPass;
  private bloom:ScreenPass;
  private film:ScreenPass;
  private shutter?:Shutter;
  private sunView=new THREE.Vector3();
  private aim=new THREE.Vector3();

  constructor(type:THREE.TextureDataType, private light:Radiance){
    this.bloom=new ScreenPass('Anamorphic bloom pyramid',downsample,{...this.filter,night:light.night});
    this.solar=new ScreenPass('Visible solar disc',solar,{
      ...this.sunlight,sunDirection:light.sunDirection,cloudMap:light.cloudMap,cloudStrength:light.cloudStrength,night:light.night,
    });
    this.blur=Array.from({length:4},(_,i)=>surface('Glare '+i,type));
    const glare=Object.fromEntries(this.blur.map((t,i)=>['glare'+i,{value:t.texture}]));
    this.veil=surface('Combined glare',type);
    this.combine=new ScreenPass('Moving glare',halationGLSL+`
      varying vec2 vUv;
      void main(){gl_FragColor=vec4(halation(vUv),1.);}
    `,{...glare,aspect:this.sensor.aspect});
    this.film=new ScreenPass('Film print',halationGLSL+lensGLSL,{
      ...this.sensor,...glare,veilMap:{value:this.veil.texture},sunTint:light.sunTint,dusk:light.dusk,
    });
  }
  openShutter(samples:number){
    this.shutter??=new Shutter(this.film);
    this.shutter.open(samples);
  }
  render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,radiance:THREE.WebGLRenderTarget,
         depth:THREE.DepthTexture,moving:boolean,reproject:boolean,effects:boolean,exposure:number,dissolve:number,subject?:Vec3,still=false):void {
    const s=this.sunlight,f=this.sensor;
    f.sensor.value=radiance.texture;
    f.texel.value.set(1/radiance.width,1/radiance.height);
    f.moving.value=Number(moving);f.reproject.value=reproject;f.effects.value=Number(effects);
    f.exposure.value=exposure*(this.light.dusk.value?1.09:1.);
    s.aspect.value=camera.aspect;
    if(effects){
      // 18 mm sensor height and f/2.8. Focal length follows the live
      // vertical FOV, also on a cropped portrait viewport.
      f.focal.value=radiance.texture.type===THREE.UnsignedByteType?0:
        Math.min(.136,.009*camera.projectionMatrix.elements[5]);
      const d=this.sunView.copy(this.light.sunDirection.value).transformDirection(camera.matrixWorldInverse);
      const m=camera.projectionMatrix.elements;
      // In a close-up the autofocus rays can fall between the leaves.
      // Release the mark when the subject leaves the centre of the frame.
      s.focusDistance.value=0;
      if(subject){
        const p=this.aim.fromArray(subject).applyMatrix4(camera.matrixWorldInverse);
        if(-p.z>.82&&Math.max(Math.abs(p.x*m[0]),Math.abs(p.y*m[5]))<-.25*p.z)s.focusDistance.value=-p.z;
      }
      s.depthMap.value=depth;
      s.meterPosition.value.setFromMatrixPosition(camera.matrixWorld);
      s.inFront.value=!this.light.night.value&&d.z<-.04?1:0;
      s.sunUV.value.set(.5+.5*d.x*m[0]/Math.max(.04,-d.z),.5+.5*d.y*m[5]/Math.max(.04,-d.z));
      s.radius.value=.002325*m[5]/Math.max(.45,-d.z);
      const now=this.light.time.value;
      s.radiance.value=radiance.texture;
      // Meter a still directly from its integrated radiance. Do not
      // import adaptation from the previous view or seek the live clock.
      s.adapt.value=still?0:Math.exp(-5.65*Math.max(this.shutter?.active?0:.008,now-this.stamp));
      if(!still)this.stamp=now;
      const dst=this.previous;
      this.previous=this.disc;
      this.disc=dst;
      s.lastMeter.value=this.previous.texture;
      this.solar.draw(renderer,this.disc);
      f.transmission.value=this.disc.texture;
      let input=radiance;
      for(const [i,rt] of this.blur.entries()){
        const divisor=i===0?4:2;
        rt.setSize(Math.ceil(input.width/divisor),Math.ceil(input.height/divisor));
        this.filter.image.value=input.texture;
        this.filter.extract.value=i===0;
        this.filter.spread.value.set(1.35/input.width,.97/input.height).multiplyScalar(i===0?1:1.29);
        this.bloom.draw(renderer,rt);
        input=rt;
      }
      // The broadest source of radiance here is already four times
      // coarser than the display. Integrate it there while flying.
      // Keep disc ghosts, edges, defocus and grain at display resolution.
      f.prefilter.value=moving&&depth.image.width<radiance.width;
      if(f.prefilter.value){
        this.veil.setSize(this.blur[0].width,this.blur[0].height);
        this.combine.draw(renderer,this.veil);
      }
    }
    f.mixShot.value=dissolve>0&&this.still?dissolve:1;
    if(dissolve===0){
      // Store a single display-space print on the GPU. The window may
      // have an RGB backbuffer, which cannot be copied to RGBA on Metal.
      const {width,height}=renderer.domElement;
      this.still??=surface('Outgoing shot',THREE.UnsignedByteType);
      this.still.setSize(width,height);
      f.still.value=null;
      this.film.draw(renderer,this.still);
      f.still.value=this.still.texture;
      f.mixShot.value=0;
    }else if((dissolve<0||dissolve>=1)&&this.still){
      this.still.dispose();this.still=undefined;f.still.value=null;
    }
    if(this.shutter?.active)this.shutter.add(renderer);
    else this.film.draw(renderer,null);
  }
  dispose():void {
    this.shutter?.dispose();this.veil.dispose();this.combine.dispose();
    this.still?.dispose();this.blur.forEach(t=>t.dispose());this.disc.dispose();this.previous.dispose();
    this.solar.dispose();this.bloom.dispose();this.film.dispose();
  }
}
