import * as THREE from 'three';
import { ScreenPass } from './pass';
import atmosphere from '../../assets/source/cumulus.json';
import { skyCoordinates, type Radiance } from './radiance';

const span=16384;
const base=1570;

// A compound projection, from the hemisphere onto a horizontal cloud base,
// then from there down the parallel sun rays to the y=0 reference plane.
// Reprojecting an elevated sample along that same ray yields the same UV.
const project=`
  varying vec2 vUv;
  uniform sampler2D skyMap,cumulusShade;
  uniform vec2 skyAngles;
  uniform vec3 sunDirection;
  uniform float dusk;
  ${skyCoordinates}
  void main(){
    vec2 p=(vUv-.5)*${span}.;
    vec2 upper=p+sunDirection.xz*(${base}./sunDirection.y);
    vec3 d=normalize(vec3(upper.x,${base}.,upper.y));
    vec2 uv=domeUV(d);
    // Use the blue deficit in the log HDR plate. The bright lining of
    // the cloud nearest the sun is translucent and the disc remains open.
    vec3 rgb=textureLod(skyMap,uv,1.65).rgb;
    float deficit=rgb.b-rgb.r;
    float gray=1.-smoothstep(.039,.142,deficit);
    float coverage=gray*smoothstep(.12,.342,rgb.r)*(1.-smoothstep(.498,.844,rgb.r));
    coverage=mix(coverage,.65*(1.-smoothstep(-.08,.04,deficit))*smoothstep(.3,.74,rgb.r),dusk);
    coverage*=smoothstep(.017,.076,length(d-sunDirection));
    coverage*=smoothstep(.031,.204,d.y);
    vec3 sheet=textureSize(cumulusShade,0).x>1?textureLod(cumulusShade,vUv,0.).rgb:vec3(0.);
    float bank=mix(mix(sheet.r,sheet.g,step(.38,sunDirection.y)),sheet.b,dusk);
    gl_FragColor=vec4(coverage,bank,0.,1.);
  }
`;

export const cloudDisc=`
  uniform sampler2D cloudMap;
  uniform float cloudStrength;
  float bankShadow(vec2 foot){
    vec2 uv=foot/${atmosphere.shadowSpan}.;
    float edge=max(abs(uv.x),abs(uv.y));
    return textureLod(cloudMap,uv+.5,.393).g*(1.-smoothstep(.451,.5,edge));
  }
  float clearDisc(vec3 eye,vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=eye.xz-sun.xz*(eye.y/max(.05,sun.y));
    return 1.-bankShadow(foot)*(1.-smoothstep(1340.,2760.,eye.y));
  }
`;

export const cloudSampling=`
  ${cloudDisc}
  float sunThroughCloud(vec3 p, vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=p.xz-sun.xz*(p.y/max(.05,sun.y));
    vec2 uv=foot/${span}.+.5;
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    float fade=1.-smoothstep(${base-286}.,${base+209}.,p.y);
    float depth=textureLod(cloudMap,uv,1.62).r*.52+textureLod(cloudMap,uv,3.22).r*.48;
    if(edge>.322){
      // The distant plain used to be completely sunlit beyond the
      // projection. Carry the same cloud bank over the upper river.
      // Two different scales and bearings keep the footprint continuous
      // through the transition to the sparsely sampled far horizon.
      vec2 wind=mat2(.747,-.665,.665,.747)*foot;
      vec2 across=vec2(.392,.571)+wind/55130.;
      vec2 along=vec2(.568,.367)+vec2(-wind.y,wind.x)/36910.;
      vec2 uv1=.5+.353*sin((across-.5)*3.692);
      vec2 uv2=.5+.378*sin((along-.5)*4.987);
      float sheet=textureLod(cloudMap,uv1,1.86).r;
      float cloud=textureLod(cloudMap,uv2,2.07).r;
      float bank=.18+.574*sheet+.477*cloud;
      depth=mix(depth,bank,smoothstep(.322,.485,edge));
      // The near weather gives way to the integrated cumulus shadows
      // as the valley opens out. Both project along the same solar ray.
      depth*=1.-smoothstep(.55,1.58,edge);
    }
    // Only the low evening sun can cast one of the remote banks as
    // far as the City. Keep the extra read off the usual near pass.
    float transmission=1.-cloudStrength*fade*smoothstep(.042,.97,depth);
    if(edge>.322||sun.y<.205){
      float influence=sun.y<.205?1.:smoothstep(.322,.55,edge);
      float shade=bankShadow(foot)*influence*(1.-smoothstep(1340.,2760.,p.y));
      transmission*=1.-.891*cloudStrength*shade;
    }
    return transmission;
  }
`;

/** The flight and all water reflections share this RG8 target.
 * Rebuild on a change of sun, sky photograph or volume projection. */
export class CloudShade {
  private target=new THREE.WebGLRenderTarget(1024,1024,{
    format:THREE.RGFormat,depthBuffer:false,generateMipmaps:true,
    minFilter:THREE.LinearMipmapLinearFilter,
  });
  private pass:ScreenPass;
  private lastSun=new THREE.Vector3();
  private lastAngles=new THREE.Vector2();
  private lastPlate?:THREE.Texture;
  private version=-1;
  private lastShade?:THREE.Texture|null;
  private shadeVersion=-1;
  strength=.64;
  constructor(private l:Radiance){
    this.target.texture.name='Cloud optical depth';
    this.pass=new ScreenPass('Cloud projection',project,{
      sunDirection:l.sunDirection,skyAngles:l.skyAngles,dusk:l.dusk,skyMap:l.skyMap,cumulusShade:l.cumulusShade,
    });
  }
  render(renderer:THREE.WebGLRenderer,enabled:boolean):void{
    const l=this.l, map=l.skyMap.value,shade=l.cumulusShade.value;
    // The projected shadows are baked for the three solar bearings.
    if(!enabled||l.night.value||!map||(map.image?.width??0)<16){l.cloudStrength.value=0;return;}
    if(this.lastPlate!==map||this.version!==map.version||
       this.lastShade!==shade||this.shadeVersion!==(shade?.version??-1)||
       !this.lastSun.equals(l.sunDirection.value)||!this.lastAngles.equals(l.skyAngles.value)){
      this.pass.draw(renderer,this.target);
      this.lastPlate=map;
      this.lastShade=shade;
      this.shadeVersion=shade?.version??-1;
      this.version=map.version;
      this.lastSun.copy(l.sunDirection.value);
      this.lastAngles.copy(l.skyAngles.value);
    }
    l.cloudMap.value=this.target.texture;
    l.cloudStrength.value=this.strength;
  }
  dispose():void{this.target.dispose();this.pass.dispose();}
}
