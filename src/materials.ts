import * as THREE from 'three';
import { assetURL } from './types';

const colors: Record<string, number> = {
  stone: 0xd8d3c2, trim: 0xe3dfcf, roof: 0x555f61, roof_warm: 0x867166,
  dark: 0x222c2e, wood: 0x645141, metal: 0x626966, rock: 0xa5a69e,
  paving: 0xc5bdab, terrain: 0xffffff, water: 0x426c72, leaves: 0x687d50,
  bark: 0x625c4f, white_bark: 0xeeeae0, garden: 0x758357, banner: 0x253b43, mountain: 0xc8cecc, hide: 0xffffff,
  gold:0xb88c39, cloth:0xc2b89e, white_banner:0xe9e5d7, glow:0xffbf70, lamp:0xe7ad53,
  flame:0xffc77a, silver:0xe4e8ea, patina:0x7f978c,
  verdigris:0x7fa596,
};
const surfaces: Record<string, string> = {
  stone: 'limestone', trim: 'limestone', rock: 'rock', roof: 'slate',
  roof_warm: 'slate', paving: 'paving', terrain: 'ground', mountain: 'rock', patina: 'slate',
};

export class Materials {
  readonly cache = new Map<string, THREE.MeshStandardMaterial>();
  private textures = new Map<string, THREE.Texture>();
  private pending: Promise<unknown>[] = [];
  private night = false;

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
    if(key==='lamp')mat.emissive.set(0xd88631);
    // The Citadel's tunnel lamps burn by day as well as by night.
    if(key==='flame'){mat.emissive.set(0xffa040);mat.emissiveIntensity=1.3;}
    if (surfaces[key]) {
      const surface = surfaces[key];
      mat.map = this.texture(`${surface}-color`, true);
      mat.normalMap = this.texture(`${surface}-normal`);
      mat.roughnessMap = this.texture(`${surface}-roughness`);
      mat.normalScale.setScalar(key === 'rock' ? .8 : key === 'mountain' ? .24 : key === 'terrain' ? .08 : .35);
      if (key === 'stone' || key === 'trim' || key === 'paving' || key === 'rock') {
        mat.aoMap = this.texture(`${surface}-ao`);
        mat.aoMapIntensity = .6;
      }
      // Albedo is in the authored texture; colour only provides restrained tint.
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
    this.cache.set(key, mat);
    return mat;
  }

  /** Shared world-space geology keeps the palace cliff continuous with the terrain. */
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
        float fieldHash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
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
        region *= 1.-smoothstep(.86,1.,pow((ground.x-2300.)/3550.,2.)+pow(ground.y/5750.,2.));
        region *= 1.-smoothstep(5120.,5270.,ground.x);
        region *= 1.-smoothstep(18.,70.,vLandPosition.y);
        vec3 crop = mix(vec3(.72,.74,.40),vec3(1.10,.88,.47),seed);
        crop = mix(crop,vec3(.90,.73,.47),step(.86,seed));
        float furrowCoord = mix(ground.x,ground.y,step(.5,seed))*1.6;
        float furrow = sin(furrowCoord)*.035*(1.-smoothstep(.4,2.,fwidth(furrowCoord)));
        crop *= 1.+furrow;
        vec3 farmland = mix(vec3(.51,.56,.34),crop,field);
        diffuseColor.rgb *= mix(vec3(.91,1.00,.89),farmland,region);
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
        float macro=.64+landNoise((ground+vLandPosition.y*.37)/190.)*.25+landNoise(ground/53.)*.17;
        macro*=mix(.76,1.05,smoothstep(.20,.67,ravine));
        vec3 strata=mix(vec3(.22,.26,.30),vec3(.36,.37,.36),seams);
        strata=mix(strata,vec3(.43,.42,.39)*(.92+seams*1.4),hillZone*.8);
        diffuseColor.rgb*=.90+landNoise(ground/85.)*.17;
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
        gradient*=.19*(1.-snow)*(1.-smoothstep(1600.,4500.,length(vViewPosition)));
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
