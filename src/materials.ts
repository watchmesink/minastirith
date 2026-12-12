import * as THREE from 'three';
import { assetURL } from './types';

const colors: Record<string, number> = {
  wall_dark: 0x585f64, stone: 0xd8d3c2, trim: 0xe3dfcf, roof: 0x555f61, roof_warm: 0x867166,
  dark: 0x222c2e, wood: 0x645141, metal: 0x626966, rock: 0xa5a69e,
  paving: 0xc5bdab, terrain: 0xffffff, water: 0x426c72, leaves: 0x687d50,
  bark: 0x625c4f, white_bark: 0xeeeae0, garden: 0x758357, banner: 0x253b43, mountain: 0xc8cecc, hide: 0xffffff,
  gold:0xb88c39, cloth:0xc2b89e, white_banner:0xe9e5d7, glow:0x493d32, lamp:0xe7ad53,
  flame:0xffc77a, silver:0xe4e8ea, patina:0x7f978c,
  verdigris:0x7fa596,
};
const surfaces: Record<string, string> = {
  garden: 'ground', wall_dark: 'rock', wood: 'oak', stone: 'limestone', trim: 'limestone', rock: 'rock', roof: 'slate',
  roof_warm: 'slate', paving: 'paving', terrain: 'ground', mountain: 'rock', patina: 'slate',
};

export class Materials {
  readonly cache = new Map<string, THREE.MeshStandardMaterial>();
  private textures = new Map<string, THREE.Texture>();
  private pending: Promise<unknown>[] = [];
  private night = false;
  private time = {value:0};
  private reflection = {value:new THREE.Color(0xb9d4ef)};

  constructor(private maxAnisotropy: number, private onError: (path: string, retry: () => Promise<void>) => void) {}

  private texture(path: string, color = false): THREE.Texture {
    const existing = this.textures.get(path);
    if (existing) return existing;
    const tex = new THREE.Texture();
    const placeholder=document.createElement('canvas');placeholder.width=placeholder.height=1;
    const context=placeholder.getContext('2d')!;
    context.fillStyle=path.endsWith('-normal')?'rgb(128,128,255)':'white';context.fillRect(0,0,1,1);
    tex.image=placeholder;tex.needsUpdate=true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, this.maxAnisotropy);
    tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    this.textures.set(path, tex);
    // Load explicitly as a promise as well so readiness and recovery are visible.
    const load = async () => {
      const image = await new THREE.ImageLoader().loadAsync(assetURL(`textures/${path}.webp`));
      // Reallocate storage when replacing the 1×1 recovery surface with the real image.
      tex.dispose();
      tex.image = image; tex.needsUpdate = true;
    };
    this.pending.push(load().catch(() => this.onError(`textures/${path}.webp`, load)));
    return tex;
  }

  get(name: string): THREE.MeshStandardMaterial {
    const key = name.replace(/^MT_/, '').replace(/\.\d+$/, '');
    const existing = this.cache.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      name: `MT_${key}`, color: colors[key] ?? 0xc5c1b3,
      roughness: key === 'water' ? .27 : key === 'silver' ? .28 : .88,
      metalness: key === 'water' ? .25 : key === 'metal' ? .65 : key === 'silver' ? .9 : 0,
      vertexColors: true,
    });
    mat.userData.runtimeShared=true;
    if(key==='glow')mat.emissive.set(0xffa43e);
    if(key==='dark'||key==='glow')mat.roughness=.42;
    if(key==='lamp')mat.emissive.set(0xd88631);
    // The Citadel's tunnel lamps burn by day as well as by night.
    if(key==='flame'){mat.emissive.set(0xffa040);mat.emissiveIntensity=1.3;}
    if (surfaces[key]) {
      const surface = surfaces[key];
      mat.map = this.texture(`${surface}-color`, true);
      mat.normalMap = this.texture(`${surface}-normal`);
      mat.roughnessMap = this.texture(`${surface}-roughness`);
      mat.normalScale.setScalar(key === 'rock' ? .8 : key === 'mountain' ? .24 : key === 'terrain' ? .13 : key === 'paving' ? .64 : .43);
      if (key === 'stone' || key === 'trim' || key === 'paving' || key === 'rock') {
        mat.aoMap = this.texture(`${surface}-ao`);
        mat.aoMapIntensity = .6;
      }
      // Albedo is in the authored texture; colour only provides restrained tint.
      if (key === 'garden') {
        mat.color.set(0xc4d89a);
        mat.normalScale.setScalar(.32);
      }
      if (key === 'wall_dark') {
        // A polished exterior, with only a trace of relief (V.4).
        mat.roughness=.53;
        mat.normalScale.setScalar(.085);
      }
      if (key === 'wood') mat.color.set(0xebe0cb);
      if (key === 'stone') mat.color.set(0xfffdf6);
      if (key === 'trim') mat.color.set(0xffffff);
      if (key === 'paving') mat.color.set(0xf0ede4);
      if (key === 'rock') mat.color.set(0xd8dcdb);
      if (key === 'mountain') mat.color.set(0xbec9d1);
      if (key === 'roof') mat.color.set(0xc3cbd2);
      if (key === 'roof_warm') mat.color.set(0xd8b9a6);
      // Weathered copper domes on towers and houses (Weta collectible); revision 3019.14.
      if (key === 'patina') mat.color.set(0x9cc4b2);
    }
    if (key === 'terrain' || key === 'mountain') this.landscape(mat, key === 'mountain');
    if (key === 'bark') {
      mat.normalMap=this.texture('rock-normal');mat.normalScale.set(.12,.30);mat.roughness=.98;
    }
    if (key === 'white_bark') {
      mat.normalMap=this.texture('rock-normal');mat.normalScale.set(.17,.30);mat.roughness=.96;
    }
    if (key === 'paving' || key === 'garden') {
      mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -1;
    }
    if (key === 'banner' || key === 'white_banner' || key === 'cloth' || key === 'leaves') mat.side = THREE.DoubleSide;
    if (key === 'water') {
      mat.normalMap = this.texture('ground-normal'); mat.normalScale.set(.1, .1);
      mat.color.set(0x466d73);
    }
    if (key === 'gold'||key === 'metal'||key === 'patina') {
      mat.roughness=key==='patina' ? .58 : .39;
      mat.metalness=key==='patina' ? .36 : .67;
    }
    this.finish(mat,key);
    this.cache.set(key, mat);
    return mat;
  }

  update(time:number):void { this.time.value=time; }

  /** Rain tracks, mineral staining, vegetation and grazing-angle sky reflections.
   * Reuse the rock map for multi-scale variation instead of more texture sets. */
  private finish(mat:THREE.MeshStandardMaterial, key:string):void {
    const stone=key==='stone'||key==='trim';
    const outer=key==='wall_dark';
    const recess=key==='dark'||key==='glow';
    const slate=key==='roof'||key==='roof_warm';
    const grass=key==='garden';
    const water=key==='water';
    const paving=key==='paving';
    const metal=['metal','gold','silver','patina','verdigris'].includes(key);
    const mottled=stone||outer||slate||grass||paving||key==='rock'||key==='leaves';
    if(!(mottled||water||metal||recess))return;
    const weather=this.texture('rock-color',true);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.weatherMap={value:weather};
      shader.uniforms.flowTime=this.time;
      shader.uniforms.skyTint=this.reflection;
      if(water||mottled)shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 worldPoint;')
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
          vec4 surfacePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            surfacePoint=instanceMatrix*surfacePoint;
          #endif
          worldPoint=(modelMatrix*surfacePoint).xyz;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        ${water||mottled?'varying vec3 worldPoint;':''}
        uniform sampler2D weatherMap;
        uniform float flowTime;
        uniform vec3 skyTint;`);
      if (mottled) {
        const surface=stone ? `
          float runoff=texture2D(weatherMap,vec2(worldPoint.x-.77*worldPoint.z,worldPoint.y*.14)*.23).g;
          float age = 1.-smoothstep(.24,.47,min(patchTone,runoff+.035));
          float floorHeight=clamp(floor((worldPoint.y+.1)/35.56),0.,6.)*35.56;
          float damp=(1.-smoothstep(.02,1.3+patchTone,worldPoint.y-floorHeight))*(1.-smoothstep(215.,220.,worldPoint.y));
          float crust=smoothstep(.35,.52,runoff);
          diffuseColor.rgb*=mix(vec3(1.035,1.027,1.01),vec3(.67,.66,.61),age*.71+damp*.51);
          diffuseColor.rgb*=mix(vec3(.94,.917,.88),vec3(.99,1.,1.035),crust);
        ` : outer ? `
          // Mineral clouds span adjoining blocks. The basalt tone is an
          // visual interpretation of the dark face described in V.4.
          float veil=texture2D(weatherMap,vec2(worldPoint.x+.57*worldPoint.z,worldPoint.y*.32)*.087).g;
          float wetFoot=1.-smoothstep(-.4,2.1+veil,worldPoint.y);
          diffuseColor.rgb*=mix(vec3(.68,.75,.81),vec3(1.09,1.04,.98),smoothstep(.29,.55,veil));
          diffuseColor.rgb*=1.-.41*wetFoot;
        ` : slate ? `
          float bloom=smoothstep(.32,.54,patchTone);
          diffuseColor.rgb*=mix(vec3(.69,.77,.84),vec3(1.19,1.11,1.01),bloom);
        ` : grass ? `
          float turf=smoothstep(.24,.56,patchTone);
          diffuseColor.rgb*=mix(vec3(.64,.74,.66),vec3(1.21,1.16,.83),turf);
        ` : paving ? `
          float wear=smoothstep(.25,.49,patchTone);
          float radius=length(worldPoint.xz);
          float highCourt=(1.-smoothstep(.025,.10,abs(worldPoint.y-213.61)))*(1.-smoothstep(81.,82.,radius));
          vec3 wornWay=mix(vec3(.70,.66,.58),vec3(1.1,1.095,1.08),wear);
          // The high court's worn white flags still show the same joints.
          diffuseColor.rgb*=mix(wornWay,vec3(1.42,1.55,1.77)*(.92+.11*wear),highCourt);
          // Polished wet margin immediately around the fountain.
          float splash=highCourt*(1.-smoothstep(4.05,5.25,length(worldPoint.xz-vec2(42.,0.))));
          diffuseColor.rgb*=1.-splash*.17;
        ` : key==='leaves' ? `
          diffuseColor.rgb*=mix(vec3(.38,.47,.35),vec3(1.18,1.1,.81),smoothstep(.27,.5,patchTone));
        ` : `
          vec2 beddingUV=vec2(worldPoint.x+worldPoint.z*.62,worldPoint.y+worldPoint.x*.24);
          float cleft=texture2D(weatherMap,beddingUV*vec2(.079,.026)).g;
          diffuseColor.rgb*=mix(vec3(.49,.54,.57),vec3(.97,.935,.86),smoothstep(.21,.54,cleft+patchTone*.45-.15));
        `;
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec2 weatherUV=worldPoint.xz+worldPoint.y*vec2(.53,-.79);
          float patchTone=texture2D(weatherMap,weatherUV*${key==='leaves'||grass?'.36':slate?'.157':'.052'}).g;
          ${surface}`);
      }
      if(paving||outer)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        ${paving?'roughnessFactor*=1.-.34*splash;':'roughnessFactor*=.82+.45*patchTone-.17*wetFoot;'}`);
      if(water){
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          vec2 rippleUV=worldPoint.xz+vec2(.31,1.)*worldPoint.y;
          vec2 swell=texture2D(normalMap,rippleUV*.22+vec2(.021,-.08)*flowTime).xy
                    +texture2D(normalMap,rippleUV.yx*.37+vec2(.051,.031)*flowTime).xy-1.;
          normal=normalize(normal+mat3(viewMatrix)*vec3(swell.x,0.,swell.y)*.21);`);
      }
      if(water||outer||metal||recess){
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 envView=normalize(vViewPosition);
          vec3 envDir=inverseTransformDirection(reflect(-envView,normal),viewMatrix);
          float fresnel=pow(1.-clamp(dot(envView,normal),0.,1.),4.);
          vec3 skyLight=mix(vec3(.1,.085,.067),skyTint,smoothstep(-.17,.54,envDir.y));
          outgoingLight+=skyLight*${water?'(.12+.76*fresnel)':metal?'(.17+.37*fresnel)*diffuseColor.rgb':outer?'(.008+.11*fresnel)':'(.044+.18*fresnel)'};
          #include <opaque_fragment>`);
      }
    };
    mat.customProgramCacheKey=()=>stone?'weather-stone':metal?'weather-metal':`weather-${key}`;
  }

  /** Shared world-space geology keeps rock meshes continuous with the terrain. */
  private landscape(mat: THREE.MeshStandardMaterial, rockOnly = false): void {
    const rock=this.texture('rock-color',true);
    mat.onBeforeCompile = shader => {
      shader.uniforms.rockAlbedo={value:rock};
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLandPosition;\nvarying vec3 vLandNormal;');
      shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLandPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvLandNormal=normalize(mat3(modelMatrix)*normal);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLandPosition;
        varying vec3 vLandNormal;
        uniform sampler2D rockAlbedo;
        float fieldHash(vec2 p) {
          vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
          v+=dot(v,v.yzx+33.33);
          return fract((v.x+v.y)*v.z);
        }
        float landNoise(vec2 p) {
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(fieldHash(i),fieldHash(i+vec2(1.,0.)),f.x),mix(fieldHash(i+vec2(0.,1.)),fieldHash(i+1.),f.x),f.y);
        }
        vec3 landRock(vec3 p, vec3 weights) {
          return texture2D(rockAlbedo,p.zy).rgb*weights.x
            +texture2D(rockAlbedo,p.xz).rgb*weights.y
            +texture2D(rockAlbedo,p.xy).rgb*weights.z;
        }
        vec2 landNoiseGradient(vec2 p) {
          vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
          float a=fieldHash(i),b=fieldHash(i+vec2(1.,0.));
          float c=fieldHash(i+vec2(0.,1.)),d=fieldHash(i+1.);
          return vec2(mix(b-a,d-c,u.y),mix(c-a,d-b,u.x))*du;
        }
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 ground = vLandPosition.xz;
        vec2 warped = ground + vec2(sin(ground.y*.0021)*34., sin(ground.x*.0018)*39.);
        vec2 parcel = mat2(.988,-.154,.154,.988)*warped/vec2(265.,220.);
        vec2 cell = floor(parcel), within = fract(parcel);
        float seed = fieldHash(cell);
        float border = min(min(within.x,1.-within.x), min(within.y,1.-within.y));
        float field = smoothstep(.012,.027,border);
        float region = smoothstep(560.,690.,length(ground))*smoothstep(430.,640.,ground.x);
        region *= 1.-smoothstep(.86,1.,dot((ground-vec2(2300.,0.))/vec2(3550.,5750.),(ground-vec2(2300.,0.))/vec2(3550.,5750.)));
        region *= 1.-smoothstep(5120.,5270.,ground.x);
        region *= 1.-smoothstep(18.,70.,vLandPosition.y);
        vec3 crop = mix(vec3(.72,.74,.40),vec3(1.10,.88,.47),seed);
        crop = mix(crop,vec3(.90,.73,.47),step(.86,seed));
        float furrowCoord = mix(ground.x,ground.y,step(.5,seed))*1.6;
        float furrow = sin(furrowCoord)*.035*(1.-smoothstep(.4,2.,fwidth(furrowCoord)));
        crop *= 1.+furrow;
        vec3 farmland = mix(vec3(.51,.56,.34),crop,field);
        float pasture=landNoise(ground/105.)*.54+landNoise(ground/29.)*.31+landNoise(ground/8.)*.15;
        vec3 meadow=mix(vec3(.44,.55,.42),vec3(1.43,1.23,.76),smoothstep(.22,.79,pasture));
        float cityEdge=1.-smoothstep(318.,365.,length(ground)+pasture*19.);
        meadow=mix(meadow,vec3(1.18,1.,.83)*(.52+pasture),cityEdge);
        diffuseColor.rgb *= mix(meadow,farmland*(.76+pasture*.42),region);
        vec3 landNormal=normalize(vLandNormal);
        vec3 rockWeight=pow(abs(landNormal),vec3(4.));
        rockWeight/=dot(rockWeight,vec3(1.));
        vec3 crag=mix(landRock(vLandPosition/23.,rockWeight),
          landRock(vLandPosition/91.+vec3(7.1,3.7,-2.8),rockWeight),.38);
        float slope=1.-abs(landNormal.y);
        // The Hill of Guard: paler stone, like the city carved from it, and
        // more of it bare than on the open foothills.
        float hillZone=(1.-smoothstep(380.,980.,length(ground-vec2(-170.,-20.))+landNoise(ground/140.)*160.))*(1.-smoothstep(330.,720.,vLandPosition.y))*step(ground.x,40.);
        // Bare rock follows the steep faces. Turf holds on benches and at the
        // foot of the slopes, and gives way to bare ground high on the mountain.
        float high=smoothstep(900.,1750.,vLandPosition.y+(landNoise(ground/310.)-.5)*300.);
        float steep=smoothstep(.13-.05*high,.31-.08*high,slope+(landNoise(ground/37.)-.5)*.07);
        float geology=${rockOnly ? '1.' : 'max(max(steep,high*.85),hillZone*smoothstep(.05,.22,slope))'};
        ${rockOnly ? '' : `// Darker scrub patches on the lower slopes, scree below the steep faces.
        float mountainGround=smoothstep(35.,150.,vLandPosition.y)*(1.-region);
        float scrub=mountainGround*(1.-smoothstep(520.,1050.,vLandPosition.y))*smoothstep(.02,.09,slope)
          *smoothstep(.48,.72,landNoise(ground/47.)+.25*landNoise(ground/13.));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.69,.50),scrub*(1.-geology)*.85);
        float scree=mountainGround*smoothstep(.09,.17,slope)*(1.-steep)*(1.-high*.5)
          *smoothstep(.32,.7,landNoise(ground/61.)+.3*landNoise(ground/19.));`}
        float fold=vLandPosition.y+ground.x*.17+ground.y*.09+landNoise(ground/240.)*48.;
        float bedding=landNoise(vec2(fold/22.,(ground.x-ground.y*.3)/440.));
        float seams=smoothstep(.57,.78,bedding)*.20;
        float ravine=landNoise(vec2((ground.x+ground.y*.28)/26.,vLandPosition.y/83.)
          +landNoise(ground/180.)*3.);
        float macro=.55+landNoise((ground+vLandPosition.y*.37)/190.)*.25+landNoise(ground/53.)*.17;
        macro*=mix(.76,1.05,smoothstep(.20,.67,ravine));
        vec3 strata=mix(vec3(.30,.34,.39),vec3(.44,.46,.48),seams);
        strata=mix(strata,vec3(.43,.42,.39)*(.92+seams*1.4),hillZone*.8);
        diffuseColor.rgb*=.90+landNoise(ground/85.)*.17;
        // Thin dipping strata stay legible in the shade of the back walls.
        float beds=landNoise(vec2((ground.x-ground.y)*.105,fold*.68));
        float closeRock=hillZone*(1.-smoothstep(450.,1150.,length(vViewPosition)));
        strata*=mix(1.,.98+.78*beds,closeRock);
        diffuseColor.rgb=mix(diffuseColor.rgb,crag*strata*macro,geology);
        ${rockOnly ? '' : `vec3 screeColor=vec3(.31,.30,.27)*(.86+.28*landNoise(ground/5.3))*(.75+.35*macro);
        diffuseColor.rgb=mix(diffuseColor.rgb,screeColor,scree*.7);`}
        // Moss and turf hold on ledges and the tops of fallen blocks.
        float moss=smoothstep(.66,.9,landNormal.y)*smoothstep(.32,.68,landNoise(ground/19.+vLandPosition.y*.031))*geology;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.33,.20)*(.8+.4*macro),moss*.85);
        float snowline=1450.+landNoise(ground/230.)*250.+landNoise(ground/61.)*110.;
        float snow=smoothstep(snowline,snowline+350.,vLandPosition.y);
        snow*=(1.-smoothstep(.22,.63,slope))*(.54+.46*smoothstep(-.3,.35,-landNormal.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.81),snow);
        float cloudCover=landNoise(ground/665.)*.71+landNoise(ground/225.)*.29;
        diffuseColor.rgb*=mix(.60,1.03,smoothstep(.21,.64,cloudCover));
        float valley=(1.-smoothstep(180.,850.,vLandPosition.y))*smoothstep(450.,2400.,length(vViewPosition));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.51,.58),valley*.14);
      `);
      // Analytic world-space relief avoids UV seams and unstable screen
      // derivatives on the thin, steep ridge silhouettes.
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 reliefPosition=vLandPosition/14.;
        vec2 reliefX=landNoiseGradient(reliefPosition.zy);
        vec2 reliefY=landNoiseGradient(reliefPosition.xz);
        vec2 reliefZ=landNoiseGradient(reliefPosition.xy);
        vec3 gradient=vec3(0.,reliefX.y,reliefX.x)*rockWeight.x
          +vec3(reliefY.x,0.,reliefY.y)*rockWeight.y
          +vec3(reliefZ.x,reliefZ.y,0.)*rockWeight.z;
        // Short, wind-eroded ledges break up the large smoothed ridges.
        vec2 groove=landNoiseGradient(vec2(fold*.38,(ground.x-ground.y)*.055));
        float nearRelief=1.-smoothstep(600.,1800.,length(vViewPosition));
        gradient+=vec3(.17*groove.x+.14*groove.y,groove.x,.09*groove.x-.14*groove.y)*nearRelief*.7;
        gradient*=.34*(1.-snow)*(1.-smoothstep(1600.,4500.,length(vViewPosition)));
        gradient-=landNormal*dot(gradient,landNormal);
        vec3 rockNormal=normalize(mat3(viewMatrix)*(landNormal-gradient));
        normal=normalize(mix(normal,rockNormal,geology));
      `);
    };
    mat.customProgramCacheKey = () => rockOnly ? 'mindolluin-cliff-v4' : 'pelennor-fields-v7';
  }

  apply(root: THREE.Object3D, shadows = true): void {
    const replaced=new Set<THREE.Material>();
    const textures=new Set<THREE.Texture>();
    const sharedMaterials=new Set(this.cache.values());
    const sharedTextures=new Set(this.textures.values());
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const old = Array.isArray(object.material) ? object.material : [object.material];
      const next = old.map(material => this.get(material.name));
      old.forEach(material=>{
        if(sharedMaterials.has(material))return;
        replaced.add(material);
        for(const value of Object.values(material))if(value&&typeof value==='object'&&'isTexture' in value&&value.isTexture)textures.add(value as THREE.Texture);
      });
      object.material = Array.isArray(object.material) ? next : next[0];
      object.castShadow = shadows && !next.some(m => /terrain|water/.test(m.name));
      object.receiveShadow = true;
      object.frustumCulled = true;
      object.geometry.computeBoundingSphere();
    });
    replaced.forEach(material=>material.dispose());
    textures.forEach(texture=>{if(!sharedTextures.has(texture))texture.dispose();});
    this.setNight(root,this.night);
  }

  setNight(root:THREE.Object3D,night:boolean):void {
    this.night=night;
    this.reflection.value.set(night?0xf9b082:0xb9d4ef);
    root.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      for(const value of Array.isArray(object.material)?object.material:[object.material]){
        const material=value as THREE.MeshStandardMaterial;
        if(material.name==='MT_glow')material.emissiveIntensity=night?1.8:0;
        else if(material.name==='MT_lamp')material.emissiveIntensity=night ? .9 : 0;
        else if(material.name==='MT_flame')material.emissiveIntensity=night ? 2.4 : 1.3;
      }
    });
  }

  async ready(): Promise<void> { await Promise.allSettled(this.pending); }
  dispose(): void {
    this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose());
  }
}
