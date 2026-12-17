import * as THREE from 'three';
import { horizonGLSL } from './renderer/depth';
import { cloudDisc } from './renderer/clouds';
import sun from '../assets/source/sun.json';
import type { LightPreset, Quality, SceneManifest } from './types';
import { outerCountry } from './renderer/country';
import { easternRange } from './renderer/ranges';
import { workshopLayer } from './renderer/workshop';
import { hallLayer } from './renderer/hall';
import { Radiance, skyGLSL } from './renderer/radiance';
import nightSky from './renderer/night-sky.glsl?raw';

// The directional light also casts the moon's shadows. Its colour and
// the hemisphere are in sRGB, their intensities in scene-linear units.
const illumination = {
  morning:  {key:0xffcc90, strength:5.35, sky:0xb0d5f5, ground:0xab967c, ambient:1.02, horizon:0xc3d9ed},
  daylight: {key:0xffe7c7, strength:6.59, sky:0xb0d5f5, ground:0xab967c, ambient:1.19, horizon:0xc3d9ed},
  evening:  {key:0xffae68, strength:5.17, sky:0x90a6d9, ground:0x96715f, ambient: .99, horizon:0xf4c89f},
  night:    {key:0xb7ccff, strength:1.08, sky:0x91aaf1, ground:0x888faf, ambient: .52, horizon:0x3c507c},
};

const vertex = /* glsl */ `
varying vec3 vDirection;
void main(){
  vDirection=position;
  // A rotation-only sky works in both the eye and the reflected camera.
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p;
  ${horizonGLSL}
}`;
const fragment = /* glsl */ `
varying vec3 vDirection;
${skyGLSL}
${cloudDisc}
${nightSky}
void main(){
  vec3 d=normalize(vDirection);
  if(night){
    vec3 sky=moonlitSky(d)+celestialLights(d);
    gl_FragColor=vec4(cloudRadiance(d,cameraPosition,0.,sky,horizon,max(0.,dot(d,sunDirection))),1.);
    return;
  }
  vec3 sky=skyRadiance(d,0.);
  // Solar diameter ~32 arcminutes. High radiance is retained through the
  // bloom and anamorphic passes, above the range of the display.
  float r=length(d-sunDirection);
  float edge=max(.00012,fwidth(r)*.75);
  if(r<.34){
    float direct=clearDisc(cameraPosition,sunDirection);
    vec3 veiled=horizon*.81+sunTint*.326;
    sky=mix(sky,veiled,(1.-direct)*(1.-smoothstep(.04,.34,r)));
    sky+=sunTint*85.*direct*(1.-smoothstep(.00465-edge,.00465+edge,r));
  }
  gl_FragColor=vec4(sky,1.);
}`;

export class Atmosphere {
  readonly sun = new THREE.DirectionalLight();
  readonly hemisphere = new THREE.HemisphereLight();
  readonly sky: THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
  readonly light = new Radiance();
  private readonly country:ReturnType<typeof outerCountry>;
  private readonly east:ReturnType<typeof easternRange>;
  preset: LightPreset = 'daylight';
  revision = 0;
  private districtDirty = false;
  closeToGround = false;
  private anchor = new THREE.Vector3(0,110,0);
  private readonly skies:{day:THREE.Texture;dusk:THREE.Texture};
  private skyVersion=0;
  private bankVersion=0;
  private shadeVersion=0;
  private focus = new THREE.Vector3();
  landscapeRevision=0;
  region?:SceneManifest['region'];
  hallRevision=0;

  constructor(scene: THREE.Scene, texture:(path:string,color?:boolean)=>THREE.Texture) {
    // A planar mirror can cache the very first sky it sees for 245 ms.
    // Include both plates in the initial material barrier, even when
    // the first stop by the water is the first evening view.
    this.skies={day:texture('morning-sky'),dusk:texture('dusk-sky')};
    this.light.cumulusMap.value=texture('cumulus');
    // WebP may assign any RGB value to fully transparent pixels. Use
    // associated energy before minification to avoid dark or bright rims.
    this.light.cumulusMap.value.premultiplyAlpha=true;
    for(const sky of [...Object.values(this.skies),this.light.cumulusMap.value])
      sky.wrapT=THREE.ClampToEdgeWrapping;
    this.country=outerCountry(this.light,texture('country'),texture('meadow-color',true),texture('scree-color',true));
    this.east=easternRange(this.light,texture('ephel'),texture('meadow-color',true),texture('scree-color',true));
    const field=(path:string)=>{
      const atlas=texture(path);
      atlas.generateMipmaps=atlas.flipY=false;
      atlas.minFilter=THREE.LinearFilter;
      atlas.anisotropy=1;
      return atlas;
    };
    this.light.cumulusShade.value=field('cumulus-shade');
    const banks=field('river-light');
    banks.wrapS=banks.wrapT=THREE.ClampToEdgeWrapping;
    this.light.riverLight.value=banks;
    this.light.hallTransfer.value=field('hall-light');
    this.light.cityTransfer.value=field('city-light');
    const lamps=field('lamplight');
    lamps.minFilter=lamps.magFilter=THREE.NearestFilter;
    this.light.lamplight.value=lamps;
    const mat = new THREE.ShaderMaterial({
      vertexShader:vertex, fragmentShader:fragment, uniforms:{...this.light},
      side:THREE.BackSide,depthWrite:false,blending:THREE.NoBlending,
    });
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),mat);
    this.sky.frustumCulled=false;
    this.sky.name='Sky hemisphere';
    this.sky.renderOrder=10000;
    for(const obj of [this.sky,this.hemisphere,this.sun]){obj.layers.enable(2);obj.layers.enable(hallLayer);obj.layers.enable(workshopLayer);}
    this.east.layers.enable(hallLayer);
    this.country.layers.enable(hallLayer);
    scene.add(this.country,this.east,this.sky,this.hemisphere,this.sun,this.sun.target);
    this.sun.castShadow=true;
    const shadow=this.sun.shadow;
    shadow.camera.left=shadow.camera.bottom=-432;
    shadow.camera.right=shadow.camera.top=432;
    shadow.camera.near=2;shadow.camera.far=3300;
    shadow.normalBias=.13;shadow.bias=-.000035;shadow.radius=1.5;
    shadow.autoUpdate=false;
    this.setPreset('daylight');
  }

  setQuality(quality: Quality):void {
    const size=quality==='high'?4096:quality==='balanced'?3072:1536;
    const shadow=this.sun.shadow;
    if(shadow.mapSize.x===size) return;
    shadow.mapSize.set(size,size);
    shadow.normalBias=410/size;
    shadow.map?.dispose();shadow.map=null;
    this.landscapeChanged();
  }

  setPreset(preset: LightPreset): void {
    this.preset=preset;
    const evening=preset==='evening', night=preset==='night', l=this.light;
    const light=illumination[preset];
    const map=evening?this.skies.dusk:this.skies.day;
    this.skyVersion=map.version;
    this.bankVersion=l.cumulusMap.value!.version;
    this.shadeVersion=l.cumulusShade.value!.version;
    l.skyMap.value=map;
    l.dusk.value=evening?1:0;
    l.night.value=night;
    if(night)l.fillTint.value.setRGB(.091,.123,.234);
    else l.fillTint.value.setScalar(1);
    l.horizon.value.set(light.horizon);
    this.sun.color.set(light.key);
    this.sun.intensity=light.strength;
    l.sunTint.value.copy(this.sun.color).multiplyScalar(night?.098:1);
    const [bearing,elevation]=sun[preset];
    const azimuth=THREE.MathUtils.degToRad(bearing);
    l.skyAngles.value.set(elevation/90,(evening?4.6142578:47.878418)/90);
    l.sunDirection.value.set(Math.cos(azimuth),Math.tan(THREE.MathUtils.degToRad(elevation)),Math.sin(azimuth)).normalize();
    this.hemisphere.groundColor.set(light.ground);
    this.hemisphere.color.set(light.sky);
    this.hemisphere.intensity=light.ambient;
    this.placeSun();
  }
  private placeSun(following=false):void {
    this.sun.target.position.copy(this.anchor);
    this.sun.position.copy(this.anchor).addScaledVector(this.light.sunDirection.value,1650);
    if(following)this.shadowsChanged();else this.landscapeChanged();
  }
  update(camera:THREE.Camera,time:number):void {
    this.light.time.value=time;
    // A successful retry must also replace the recovery sky in cached
    // windows, pools, the interior cube and the temporal history.
    const active=this.light.skyMap.value;
    const bank=this.light.cumulusMap.value,shade=this.light.cumulusShade.value;
    if(active&&bank&&shade&&(this.skyVersion!==active.version||this.bankVersion!==bank.version||this.shadeVersion!==shade.version)){
      this.skyVersion=active.version;
      this.bankVersion=bank.version;
      this.shadeVersion=shade.version;
      this.hallRevision++;
      this.shadowsChanged();
    }
    // Keep the city projection stable while orbiting. Along the river,
    // move it in whole tiles only when the subject leaves the inner tile.
    // This pass casts the silhouettes of towers, bridges, quays and boats.
    const p=camera.position;
    if(p.x*p.x+p.z*p.z < 1870*1870){
      if(this.anchor.x===0&&this.anchor.z===0)return;
      this.anchor.set(0,110,0);
    }else {
      const push=THREE.MathUtils.clamp(85+Math.max(0,p.y)*1.55,84,1220);
      camera.getWorldDirection(this.focus).multiplyScalar(push).add(p);
      this.focus.y=THREE.MathUtils.clamp(this.focus.y,28,350);
      if(this.focus.distanceToSquared(this.anchor)<214*214)return;
      this.anchor.copy(this.focus).multiplyScalar(1/64).round().multiplyScalar(64);
    }
    this.placeSun(true);
  }
  landscapeChanged():void { this.landscapeRevision++;this.shadowsChanged(); }
  // A district swap keeps its main roofline. During the crossfade both
  // versions are present. Keep the sun's projection stable until the
  // first settled sample. The 82 m camera cascade still tracks movement.
  districtChanged():void {this.districtDirty=true;}
  settleDistricts():void {if(this.districtDirty)this.shadowsChanged();}
  shadowsChanged():void {
    this.districtDirty=false;
    this.sun.shadow.needsUpdate=true;
    this.revision++;
  }
  dispose():void {
    this.country.removeFromParent();this.country.geometry.dispose();this.country.material.dispose();
    this.east.removeFromParent();this.east.geometry.dispose();this.east.material.dispose();
    this.sky.removeFromParent();this.hemisphere.removeFromParent();this.sun.removeFromParent();this.sun.target.removeFromParent();
    this.sky.geometry.dispose();this.sky.material.dispose();this.sun.dispose();
  }
}
