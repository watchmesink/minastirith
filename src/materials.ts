import * as THREE from 'three';
import { axleHalf } from './track';
import { riverGLSL, roadsGLSL } from './geography';
import joineryGLSL from './renderer/joinery.glsl?raw';
import ironGLSL from './renderer/iron.glsl?raw';
import copperGLSL from './renderer/copper.glsl?raw';
import limestoneGLSL from './renderer/limestone.glsl?raw';
import pavingGLSL from './renderer/paving.glsl?raw';
import heathGLSL from './renderer/heath.glsl?raw';
import terrainGLSL from './renderer/terrain.glsl?raw';
import { cutwaterGLSL } from './renderer/cutwaters';
import waterGLSL from './renderer/water.glsl?raw';
import { splitDrawCells } from './renderer/draw-cells';
import { workshopLayer } from './renderer/workshop';
import { hallLayer } from './renderer/hall';
import { lightMaterial } from './renderer/lighting';
import { crownFrame } from './renderer/foliage';
import type { Radiance } from './renderer/radiance';
import { assetURL } from './types';

const colors: Record<string, number> = {
  high_track:0xb0a693, young_leaf:0xffffff, statuary:0xe1ded4, hall_floor:0xf2efe4, marble:0xf0eee9, vault:0xb58c4d, basalt:0x242226, jewel:0x86d8d7,
  black_marble: 0x22242a, wall_dark: 0x585f64, stone: 0xd8d3c2, trim: 0xe3dfcf, roof: 0x555f61, roof_warm: 0x867166,
  glass: 0x243437, dark: 0x222c2e, wood: 0x645141, metal: 0x626966, rock: 0xa5a69e,
  paving: 0xc5bdab, terrain: 0xffffff, water: 0x426c72, leaves: 0x687d50,
  bark: 0x625c4f, white_bark: 0xeeeae0, garden: 0x758357, banner: 0x253b43, mountain: 0xc8cecc, hide: 0xffffff, glaze: 0xffffff, produce: 0xffffff,
  gold:0xb88c39, cloth:0xc2b89e, white_banner:0xe9e5d7, glow:0x493d32, lamp:0x9d9279,
  anor:0x08090c, pearl:0xe6eef8, flame:0xffc77a, silver:0xe4e8ea, patina:0x7f978c,
  verdigris:0x7fa596,
};
const surfaces: Record<string, string> = {
  garden: 'sward', wall_dark: 'rock', wood: 'oak', stone: 'ashlar', trim: 'limestone', rock: 'rock', roof: 'shingle',
  roof_warm: 'shingle', paving: 'paving', terrain: 'ground', mountain: 'rock',
};

export class Materials {
  readonly cache = new Map<string, THREE.MeshStandardMaterial>();
  private textures = new Map<string, THREE.Texture>();
  private pending: Promise<unknown>[] = [];
  private night = false;
  private time = {value:0};
  light!:Radiance;

  constructor(private maxAnisotropy: number, private onError: (path: string, retry: () => Promise<void>) => void, private reversed=false) {}

  texture(path: string, color = false): THREE.Texture {
    const existing = this.textures.get(path);
    if (existing) return existing;
    const tex = new THREE.Texture();
    const placeholder=document.createElement('canvas');placeholder.width=placeholder.height=1;
    const context=placeholder.getContext('2d')!;
    // A white texel decodes to a radiance of 31.75 in the logarithmic
    // sky atlas. Use overcast light if a sky download needs a retry.
    context.fillStyle=path.endsWith('-sky')?'rgb(85,96,105)':path==='ephel'||path==='country'?'rgb(0,128,128)':
      path==='linen'?'rgb(128,183,111)':path==='ithilien'||path==='streets'||path==='river-light'?'black':path.endsWith('-normal')?'rgb(128,128,255)':'white';
    context.fillRect(0,0,1,1);
    tex.image=placeholder;tex.needsUpdate=true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min((path.endsWith('-sky')||path==='cumulus')?1:path.startsWith('crag')?2:4, this.maxAnisotropy);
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
    // Buildings, foliage and the river already occupy most of the view
    // when the eye faces the city. Draw the expensive ground last, giving
    // a lane or bank priority wherever a distant depth rounds to a tie.
    if(key==='terrain')mat.depthFunc=THREE.LessDepth;
    if(key==='anor'){mat.roughness=.061;mat.metalness=0;}
    if(key==='pearl'){mat.roughness=.112;mat.metalness=.13;}
    if(key==='glow')mat.emissive.set(0xffa43e);
    if(key==='dark'||key==='glow')mat.roughness=.42;
    if(key==='black_marble'||key==='glass')mat.roughness=.25;
    if(key==='marble'||key==='hall_floor')mat.roughness=key==='marble'?.38:.185;
    if(key==='statuary')mat.roughness=.61;
    if(key==='glaze')mat.roughness=.297;
    if(key==='produce')mat.roughness=.485;
    if(key==='vault'){mat.metalness=.63;mat.roughness=.51;}
    if(key==='jewel'){mat.metalness=.34;mat.roughness=.13;}
    if(key==='lamp')mat.emissive.set(0xd88631);
    // The Citadel's tunnel lamps burn by day as well as by night.
    if(key==='flame'){mat.emissive.set(0xffa040);mat.emissiveIntensity=1.3;}
    if (surfaces[key]) {
      const surface = surfaces[key];
      mat.map = this.texture(`${surface}-color`, true);
      mat.normalMap = this.texture(`${surface}-normal`);
      mat.roughnessMap = key==='wall_dark'||key==='paving'||key==='garden'?null:this.texture(`${surface}-roughness`);
      mat.normalScale.setScalar(key === 'rock' ? .8 : key === 'mountain' ? .24 : key === 'terrain' ? .13 : key === 'paving' ? .64 : .43);
      if (key === 'stone' || key === 'trim' || key === 'paving' || key === 'rock') {
        mat.aoMap = this.texture(key==='paving'?'paving-wear':`${surface}-ao`);
        mat.aoMapIntensity = .6;
      }
      // Albedo is in the authored texture; colour only provides restrained tint.
      if (key === 'garden') {
        mat.color.setRGB(.924,.942,1.24);
        mat.normalScale.setScalar(.49);
        mat.roughness=.953;
        mat.map.repeat.set(2.14,2.14);mat.normalMap.repeat.copy(mat.map.repeat);
      }
      if (key === 'wall_dark') {
        // A polished exterior, with only a trace of relief (V.4).
        mat.color.setRGB(.026,.029,.032);
        mat.roughness=.439;
        mat.normalScale.setScalar(.073);
      }
      if (key === 'wood') mat.color.set(0xebe0cb);
      if (key === 'stone') {
        // Use one set of bed joints for both relief and colour. A second
        // course of stone at a different scale produces false cross-hatching.
        mat.color.setRGB(1.22,1.31,1.46);
        mat.map.repeat.set(.715,.64);mat.normalMap.repeat.copy(mat.map.repeat);
        mat.roughnessMap!.repeat.copy(mat.map.repeat);
        mat.aoMap!.repeat.copy(mat.map.repeat);
        mat.aoMapIntensity=.5;
        mat.normalScale.setScalar(.63);
      }
      if (key === 'trim') {
        mat.color.set(0xffffff);mat.normalScale.setScalar(.18);
        mat.aoMapIntensity=.23;
      }
      if (key === 'paving') mat.color.set(0xf0ede4);
      if (key === 'rock') mat.color.set(0xd8dcdb);
      if (key === 'mountain') mat.color.set(0xbec9d1);
      if (key === 'roof') mat.color.set(0xc3cbd2);
      if (key === 'roof_warm') mat.color.set(0xd8b9a6);
    }
    if (key === 'terrain' || key === 'mountain' || key === 'rock') this.landscape(mat, key !== 'terrain');
    if (key === 'bark' || key === 'stem') {
      mat.color.set(0xc8bbae);mat.map=this.texture('bark-color',true);
      mat.normalMap=this.texture('bark-normal');mat.normalScale.set(.64,.61);mat.roughness=.98;
    }
    if(key==='herbs'||key==='fescue'){mat.color.set(0xffffff);mat.side=THREE.DoubleSide;mat.roughness=.92;}
    if(key==='tufts'||key==='pasture'||key==='bushes'||key==='blades'){
      mat.color.set(0xffffff);mat.side=THREE.DoubleSide;mat.roughness=.94;
      if(key!=='blades'){mat.map=this.texture('canopy-color',true);mat.alphaTest=.37;}
    }
    if(key==='moss'||key==='boulder'){
      mat.map=this.texture(key+'-color',true);
      mat.normalMap=this.texture(key+'-normal');
      mat.map.flipY=mat.normalMap.flipY=false;
      mat.color.setRGB(1.24,1.39,1.74);
      mat.normalScale.setScalar(.93);mat.roughness=.94;
    }
    if(key==='high_track'){
      mat.map=this.texture('shelf-color',true);
      mat.normalMap=this.texture('shelf-normal');
      mat.color.setRGB(1.39,1.219,1.028);mat.normalScale.setScalar(.83);mat.roughness=.95;
    }
    if(key==='shingle'){
      mat.color.setRGB(1.38,1.61,2.85);mat.map=this.texture('scree-color',true);
      mat.normalMap=this.texture('scree-normal');mat.normalScale.setScalar(.64);
    }
    if(['fern','hedge','grass'].includes(key)){
      mat.color.set(key==='grass'?0xe2e5cb:0xbac4b2);
      mat.map=this.texture((key==='grass'?'blades':key)+'-color',true);
      mat.map.flipY=false;
      mat.side=THREE.DoubleSide;mat.alphaTest=.38;mat.roughness=.95;
    }
    if(key==='copse'){
      mat.color.set(0x8c9e88);mat.map=this.texture('copse-color',true);
      mat.side=THREE.DoubleSide;mat.alphaTest=.22;mat.roughness=.94;
    }
    if(key==='canopy'||key==='bough'){
      mat.color.set(0xd6dcce);mat.map=this.texture(key==='bough'?'sprigs-color':'canopy-color',true);
      mat.side=THREE.DoubleSide;mat.alphaTest=key==='bough'?.28:.245;mat.roughness=.94;
    }
    if (key === 'white_bark') {
      mat.normalMap=this.texture('bark-normal');mat.normalScale.set(.51,.49);mat.roughness=.96;
      mat.map=this.texture('bark-color',true);
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 weathered=texture2D(map,vMapUv).rgb;
          float luma=dot(weathered,vec3(.31,.58,.11));
          float grain=smoothstep(.012,.156,luma);
          vec3 bleached=mix(vec3(.251,.229,.204),vec3(.93,.942,.951),grain);
          diffuseColor.rgb*=bleached+.22*smoothstep(.104,.317,luma);
        `);
      };
    }
    if (key === 'paving' || key === 'garden') {
      mat.polygonOffset=true;
      mat.polygonOffsetFactor=mat.polygonOffsetUnits=this.reversed?1:-1;
    }
    if (key === 'banner' || key === 'white_banner' || key === 'cloth' || key === 'leaves') mat.side = THREE.DoubleSide;
    if (key === 'water'||key==='rill') {
      mat.normalMap = this.texture('meadow-normal');
      mat.color.set(0x456974);mat.roughness=.147;mat.metalness=0;
    }
    if (key === 'gold'||key === 'metal') {
      mat.roughness=.39;
      mat.metalness=.67;
    }
    if(key==='patina'||key==='verdigris'){
      mat.roughness=.5;mat.metalness=.38;
      mat.bumpMap=this.texture('rock-roughness');mat.bumpScale=.018;
    }
    if(key==='metal'){
      mat.normalMap=this.texture('scale-normal');
      mat.normalMap.repeat.set(6.28,6.28);
      mat.normalScale.setScalar(1.725);
    }
    this.finish(mat,key);
    lightMaterial(mat,key,this.light,(name,color)=>this.texture(name,color));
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
    const water=key==='water'||key==='rill';
    const paving=key==='paving';
    const streets=paving?this.texture('streets'):null;
    const forged=key==='metal',timber=key==='wood';
    const copper=key==='patina'||key==='verdigris';
    const mottled=key==='produce'||copper||stone||outer||slate||grass||paving||key==='leaves';
    if(!(timber||mottled||water||forged||recess))return;
    const weather=timber?this.texture('grain-wear'):forged?this.texture('scale-wear'):this.texture(key==='water'?'scree-color':stone||slate||copper||outer?'shelf-color':'rock-color',true);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.weatherMap={value:weather};
      if(streets)shader.uniforms.streets={value:streets};
      shader.uniforms.flowTime=this.time;

      if(water||mottled||forged)shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 worldPoint;')
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
          vec4 surfacePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            surfacePoint=instanceMatrix*surfacePoint;
          #endif
          worldPoint=(modelMatrix*surfacePoint).xyz;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        ${water||mottled||forged?'varying vec3 worldPoint;':''}
        ${paving?roadsGLSL:''}
        uniform sampler2D weatherMap;
        ${streets?'uniform sampler2D streets;':''}
        uniform float flowTime;
`);
      if(timber)shader.fragmentShader=shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          ${joineryGLSL}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.14*cavity-.186*rubbed+.719*(wear.g-.887),.32,.96);`);
      if(forged)shader.fragmentShader=shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          ${ironGLSL}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(.286+.223*scaleWear.g+.35*oxide-.203*scars,.22,.79);`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=mix(.795,.156,oxide);`);
      if (mottled) {
        const surface=copper ? `
          const float verdigris=${key==='verdigris'?'1.':'0.'};
          ${copperGLSL}
        ` : stone ? `
          const float carvedTrim=${key==='trim'?'.305':'.0'};
          ${limestoneGLSL}
        ` : outer ? `
          // A smooth face of dark stone (V.4). Quartz flecks and cloudy
          // inclusions run across courses without forming mortar joints.
          vec3 planeNormal=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
          vec2 axis=vec2(worldPoint.x+.29*worldPoint.y,worldPoint.z-.14*worldPoint.y);
          vec2 vein=vec2(planeNormal.z*worldPoint.x+planeNormal.x*worldPoint.z,
                          worldPoint.y+planeNormal.y*worldPoint.x);
          float veil=texture2D(weatherMap,axis*.039+vein*.048).g;
          float rain=texture2D(weatherMap,vein*vec2(.202,.024)+.1*veil).b;
          float wetFoot=1.-smoothstep(-.05,1.32+1.55*veil+.65*rain,worldPoint.y);
          float plain=smoothstep(.13,.39,.42*veil+.32*patchTone+.26*rain);
          float shade=smoothstep(.108,.362,texture2D(weatherMap,vein*.214+.194*veil).g);
          float mineral=1.-smoothstep(.081,.146,texture2D(weatherMap,vein*.492+axis*.07).r);
          diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.49);
          diffuseColor.rgb*=mix(vec3(.55,.607,.641),vec3(1.28,1.22,1.11),plain);
          diffuseColor.rgb*=.648+.593*shade+.417*rain-.411*wetFoot;
          diffuseColor.rgb+=vec3(.036,.039,.043)*mineral*mineral*(.24+.76*shade);
        ` : slate ? `
          float bloom=smoothstep(.14,.36,patchTone);
          diffuseColor.rgb*=mix(vec3(.74,.812,.883),vec3(1.091,1.078,1.016),bloom);
        ` : grass ? `
          vec2 p=worldPoint.xz;
          float turf=smoothstep(.317,.471,patchTone);
          float mottling=texture2D(weatherMap,mat2(.81,-.588,.588,.81)*p*.142).r;
          float blade=texture2D(weatherMap,p*.927).b;
          float thin=smoothstep(.263,.576,.27*turf+.57*mottling+.203*blade);
          vec3 sward=diffuseColor.rgb*mix(vec3(.539,.561,.716),vec3(1.184,1.056,.937),thin);
          sward=mix(sward,vec3(dot(sward,vec3(.34,.527,.133))),.206);
          // Worn, shaded ground follows the roots and the actual round
          // fountain coping. No damp ring on the lower garden beds.
          if(worldPoint.y>210.){
            float root=length(p-vec2(36.,0.));
            float wall=length(p-vec2(42.,0.))-3.3;
            float verge=1.-length((p-vec2(38.5,0.))/vec2(11.42,8.39));
            float sand=1.-smoothstep(.84,1.26+1.35*mottling,root);
            float soak=1.-smoothstep(.021,.72+.36*turf,wall);
            sward*=mix(vec3(1.),vec3(.63,.317,.208),sand);
            sward*=1.-.37*soak-.211*(1.-smoothstep(.001,.031,verge));
          }
          diffuseColor.rgb=sward;
        ` : paving ? `
          #define MT_HALF_GAUGE ${axleHalf}
          ${pavingGLSL}
        ` : key==='produce' ? `
          // The colour around the stem is modelled on the surface. Add
          // smaller areas of bloom and tiny spots on the skin in metres.
          vec2 rind=worldPoint.xz+vec2(-.66,.71)*worldPoint.y;
          float bloom=texture2D(weatherMap,rind*4.76).r;
          float pore=texture2D(weatherMap,weatherUV*12.3).g;
          float fleck=smoothstep(.32,.52,pore)*(1.-smoothstep(.002,.008,length(fwidth(rind))));
          diffuseColor.rgb*=mix(vec3(.682,.631,.567),vec3(1.185,1.217,1.15),smoothstep(.08,.347,bloom));
          diffuseColor.rgb+=vec3(.148,.102,.043)*fleck;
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
      if(copper)shader.fragmentShader=shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(.312,.634,oxidised)*(.89+.25*runs)-.09*lap;`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=mix(.834,.119,oxidised);`);
      if(stone)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor*=1.06-.19*age-.17*damp;`);
      if(paving||outer)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        ${paving?'roughnessFactor*=texture2D(aoMap,vAoMapUv).g*(1.-.5*dampSetts);':'roughnessFactor*=.669+.454*patchTone+.64*rain+.216*shade-.386*wetFoot;'}`);
      if(water){
        if(key==='water'){
          // The Anduin's exporter stores signed depth over the matched
          // gravel face in the first UV coordinate. Fountains ignore it.
          shader.vertexShader='varying float mtDepth;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nmtDepth=uv.x;');
          shader.fragmentShader='varying float mtDepth;\n'+shader.fragmentShader;
        }
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <normalmap_pars_fragment>', '#include <normalmap_pars_fragment>\n'+cutwaterGLSL+waterGLSL)
          .replace('#include <normal_fragment_maps>',`
            bool river=${key==='rill'?'true':'worldPoint.y < -3.'};
            float foam=0.;
            vec2 slope=${key==='rill'
              ?'riverGradient(worldPoint.xz-vec2(.96,-.7)*flowTime)*.56'
              :'river?riverGradient(worldPoint.xz):basinGradient(worldPoint,foam)'};
            ${key==='water'?'if(river)slope+=underBridge(worldPoint.xz,foam);':''}
            vec3 facet=vec3(-slope.x,0.,-slope.y);
            normal=normalize(normal+mat3(viewMatrix)*facet);`);
      }
    };
    mat.customProgramCacheKey=()=>stone?'weather-stone':forged?'weather-metal':`weather-${key}`;
  }

  /** Shared world-space geology keeps rock meshes continuous with the terrain. */
  private landscape(mat: THREE.MeshStandardMaterial, rockOnly = false): void {
    const uniforms={
      slopeLight:{value:this.texture('slope-light')},
      ...rockOnly?{}:{woodsMap:{value:this.texture('ithilien')}},
      cragMap:{value:this.texture('crag-color',true)},cragNormal:{value:this.texture('crag-normal')},
      shelfMap:{value:this.texture('shelf-color',true)},shelfNormal:{value:this.texture('shelf-normal')},
      screeMap:{value:this.texture('scree-color',true)},screeNormal:{value:this.texture('scree-normal')},
      grassMap:{value:this.texture('meadow-color',true)},grassNormal:{value:this.texture('meadow-normal')},
      trailMap:{value:this.texture('track-color',true)},trailNormal:{value:this.texture('track-normal')},
    };
    // The land shader owns its triplanar normal and colour samples.
    mat.map=mat.normalMap=mat.roughnessMap=mat.aoMap=null;
    mat.color.set(0xffffff);mat.roughness=.86;
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,uniforms);
      // Some WebGL drivers count the otherwise dead farm samplers
      // towards the fragment limit when the bare cliff shares this code.
      shader.defines={...shader.defines,...rockOnly?{MT_ROCK_ONLY:1}:{MT_HALF_GAUGE:axleHalf}};
      if(mat.name==='MT_mountain')shader.defines.MT_FALLEN_STONES=1;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLandPosition;\nvarying vec3 vLandNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #if defined(USE_INSTANCING) && defined(MT_FALLEN_STONES)
            // Loose blocks taper into their fixed seat before their
            // 136 m tile leaves the cache, including a 7 m flight step.
            float range=distance(instanceMatrix[3].xyz,cameraPosition);
            transformed*=1.-smoothstep(79.,128.,range);
          #endif`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          vec4 landPoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            landPoint=instanceMatrix*landPoint;
          #endif
          vLandPosition = (modelMatrix*landPoint).xyz;
          vLandNormal = inverseTransformDirection(transformedNormal,viewMatrix);`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n'+riverGLSL+roadsGLSL+heathGLSL+terrainGLSL)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 reliefNormal;
          // Exposed gravel in the rill bank ribbon uses a warm marker tint.
          float riverLip=smoothstep(.24,.343,diffuseColor.r-diffuseColor.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),riverLip);
          diffuseColor.rgb *= geology(vLandPosition,normalize(vLandNormal),${rockOnly?'true':'false'},riverLip,reliefNormal);`)
        .replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*reliefNormal);');
    };
    mat.customProgramCacheKey = () => rockOnly ? 'mountain' : 'landscape';
  }

  apply(root: THREE.Object3D, shadows = true, landscape = false): void {
    const divided:THREE.Mesh[]=[];
    const replaced=new Set<THREE.Material>();
    const textures=new Set<THREE.Texture>();
    const sharedMaterials=new Set(this.cache.values());
    const sharedTextures=new Set(this.textures.values());
    root.traverse((object) => {
      if(object.userData.towerHall)object.traverse(part=>part.layers.enable(hallLayer));
      if (!(object instanceof THREE.Mesh)) return;
      const old = Array.isArray(object.material) ? object.material : [object.material];
      const next = old.map(material => this.get(material.name));
      if(next.some(m=>m.name==='MT_copse'))crownFrame(object.geometry);
      old.forEach(material=>{
        if(sharedMaterials.has(material))return;
        replaced.add(material);
        for(const value of Object.values(material))if(value&&typeof value==='object'&&'isTexture' in value&&value.isTexture)textures.add(value as THREE.Texture);
      });
      object.material = Array.isArray(object.material) ? next : next[0];
      if(next.every(m=>m.name==='MT_terrain'))object.renderOrder=3;
      // Exclude the seeing stone from the cube captured at its centre.
      if(next.some(m=>m.name==='MT_anor'))object.layers.disable(hallLayer);
      object.castShadow = shadows && !next.some(m => /terrain|water|rill/.test(m.name));
      object.receiveShadow = true;
      if((object.castShadow||landscape&&!next.some(m=>/terrain|water|rill/.test(m.name)))&&
         !next.some(m=>m.name==='MT_canopy'||m.name==='MT_bough'))object.layers.enable(1);
      if(!next.some(m=>m.name==='MT_water'||m.name==='MT_rill')){
        object.layers.enable(2);
        object.layers.enable(workshopLayer);
        if(next.some(m=>m.name==='MT_canopy'))object.layers.enable(4);
        else if(next.some(m=>m.name==='MT_bough'))object.layers.enable(6);
        else if(landscape)object.layers.enable(3);
      }
      object.frustumCulled = true;
      if(object.geometry.userData.drawCells)divided.push(object);
      else if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
    });
    divided.forEach(splitDrawCells);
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
