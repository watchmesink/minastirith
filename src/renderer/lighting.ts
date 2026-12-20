import * as THREE from 'three';
import { type Radiance, lightUniforms, skyGLSL, streetSkyGLSL, reflectionGLSL } from './radiance';
import { riverGLSL } from '../geography';
import { bankHorizon } from './river';
import { crownNormal, crownCoverage, crownVertex } from './foliage';
import { flagMotion, shadeStandard } from './standard';
import { laySlates } from './slate';
import { layCourses } from './ashlar';
import { softenEdges } from './arris';
import fell from './fell.glsl?raw';
import linenGLSL from './linen.glsl?raw';
import skylight from './skylight.glsl?raw';
import airPathGLSL from './atmospheric-path.glsl?raw';
import { depthGLSL } from './depth';
import sunlight from './sunlight.glsl?raw';
import { cloudSampling } from './clouds';
import { stallSampling } from './workshop';
import { probeSampling } from './hall';
import daylight from './daylight.glsl?raw';
import lanterns from './lanterns.glsl?raw';
import lamps from './lamps.glsl?raw';
import { glassSampling } from './glass';
import marble from './marble.glsl?raw';
import glazing from './glazing.glsl?raw';

const reflective = new Set(['roof','roof_warm','glaze','anor','statuary','marble','hall_floor','jewel','basalt','vault','glass','lamp','water','rill','metal','gold','silver','pearl','patina','verdigris','wall_dark','dark','glow','black_marble','paving','actor']);
// Only the primary light is replaced. The rest of the standard GGX / Smith
// BRDF and the normal, deformation and instancing conventions stay intact.
const directLight = THREE.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= .*getShadow\( directionalShadowMap\[ i \].*;/,
  `$&
    vec3 mtFaceNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
    vec3 mtSurface=mtPoint+mtFaceNormal*.029;
    vec3 mtSunColor=directionalLight.color;
    float mtPrimary=directLight.color.r/max(.0001,mtSunColor.r);
    mtShadow=sunVisibility(mtSurface,mtFaceNormal,mtPrimary)*sunThroughCloud(mtPoint,sunDirection);
    directLight.color=mtSunColor*mtShadow;`
);

// The shadow map contains planes. Interpolated rock normals can differ by
// tens of degrees from those planes on a ridge. Use the geometric gradient
// only when projecting the receiver, preserving the scanned shading relief.
const landLight=directLight.replace('inverseTransformDirection(nonPerturbedNormal,viewMatrix)','mtFacet');

// Districts clone materials for their crossfades. Read the shared time
// of day in every copy, including fixtures streamed in after a switch.
const emission:Record<string,string>={
  glow:'night?2.6:1.8*dusk',
  lamp:'night?2.8:.9*dusk',
  flame:'night?3.1:mix(1.3,2.4,dusk)', // Tunnel lamps burn all day.
};

export function lightMaterial(material:THREE.MeshStandardMaterial, key:string, light:Radiance,
  texture?:(name:string,color?:boolean)=>THREE.Texture):void {
  const base=material.onBeforeCompile;
  const cacheKey=material.customProgramCacheKey();
  const cloth=key==='cloth'&&texture?texture('linen'):null;
  const scan=key==='paving'?'setts':null;
  const land=key==='terrain'||key==='mountain'||key==='rock'||key==='moss'||key==='boulder';
  const loose=key==='moss'||key==='boulder';
  const shelf=loose&&texture?{shelfMap:{value:texture('shelf-color',true)},shelfNormal:{value:texture('shelf-normal')}}:null;
  if(scan&&!texture)throw new Error('Missing surface texture loader for '+key);
  const color=scan&&texture?texture(scan+'-color',true):null;
  const normal=scan&&texture?texture(scan+'-normal'):null;
  const reflectiveSurface=reflective.has(key), foliage=key==='canopy'||key==='bough'||key==='copse', water=key==='water'||key==='rill', paving=key==='paving';
  const scrub=['bushes','tufts','pasture','blades','fern','hedge','grass','herbs','fescue'].includes(key);
  const moving=foliage||scrub||key==='white_banner';
  const masonry=['statuary','produce','glaze','cloth','metal','glass','stone','trim','paving','roof','roof_warm','wall_dark','wood','patina','verdigris','rock','garden','actor'].includes(key);
  const cellar=['stone','trim','wood','paving','metal','gold','hide'].includes(key);
  const nearLamp=cellar||['produce','glaze','actor','cloth','glass','roof','roof_warm','patina','verdigris','rock','wall_dark','garden','statuary','marble'].includes(key);
  const polished=['statuary','hall_floor','marble','black_marble','basalt','vault'].includes(key);
  const room=polished||['anor','jewel','gold','metal','silver'].includes(key);
  const inside=room||['trim','stone','wood','cloth','hide'].includes(key);
  const symbols:Record<string,string>={marble:'MT_DRESSED',hall_floor:'MT_INLAY',vault:'MT_VAULT',black_marble:'MT_DARK',basalt:'MT_DARK'};
  const veins=polished&&texture?texture('calcite-color'):null;
  const traceries=key==='hall_floor'&&texture?texture('tracery',true):null;
  const surface=scan?setts:polished?marble:'';
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    Object.assign(shader.uniforms,light,{detailColor:{value:color},detailNormal:{value:normal}});
    if(shelf)Object.assign(shader.uniforms,shelf);
    if(cloth){
      shader.uniforms.flax={value:cloth};
      shader.fragmentShader=linenGLSL+'\n'+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec3 axis=inverseTransformDirection(normal,viewMatrix);
          vec3 bolt=linenSample(mtPoint,axis,.539);
          normal=linenBump(-vViewPosition,normal,bolt.b);
          roughnessFactor=.31+.618*bolt.g;
          diffuseColor.rgb*=bolt.r;
        `);
    }
    if(polished){
      // Three uses the material's defines by reference to build its cache
      // key. A write through that reference would relink on the first draw.
      if(symbols[key])shader.defines={...shader.defines,[symbols[key]]:1};
      shader.uniforms.calcite={value:veins};
      shader.uniforms.tracery={value:traceries};
    }
    if(key==='glass'){
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec2 mtPane;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nmtPane=uv;');
      shader.fragmentShader='varying vec2 mtPane;\n'+shader.fragmentShader;
    }
    if(key==='stem'){
      // Only the simple horizon cylinders. At a grazing angle a silver
      // sky behind a very thin trunk can leave a detached crown. Widen
      // the projected diamond to an antialiasing footprint in the eye.
      // The roots, near scans, shadow and reflection cameras stay exact.
      shader.vertexShader='uniform float eyeTexel;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec4 root=modelViewMatrix*instanceMatrix[3];
            float scale=max(.01,length(instanceMatrix[0].xyz));
            float desired=clamp(-root.z*eyeTexel*.593/scale,0.,.881);
            transformed.xz*=max(1.,desired/length(position.xz));
          #endif`);
    }
    if(foliage){
      // A tree keeps one tint across its crown sections and all LODs.
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying float mtTreeSeed;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          mtTreeSeed=.5;
          #ifdef USE_INSTANCING
            vec2 root=floor((modelMatrix*instanceMatrix[3]).xz);
            mtTreeSeed=fract(52.982*fract(dot(root,vec2(.06711,.005837))));
          #endif`);
      shader.fragmentShader='varying float mtTreeSeed;\n'+shader.fragmentShader;
    }
    if(key==='copse'){
      shader.vertexShader='attribute vec3 crownPoint; varying vec3 mtCrown;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n'+crownVertex);
      shader.fragmentShader='varying vec3 mtCrown; uniform float canopyPhase;\n'+shader.fragmentShader
        .replace('#include <alphatest_fragment>',crownCoverage);
    }
    if(moving){
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nuniform float time;'+(key==='pasture'||key==='tufts'?'uniform float skyPhase;':''))
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec4 mtVertex=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            mtVertex=instanceMatrix*mtVertex;
          #endif
          vec3 q=(modelMatrix*mtVertex).xyz;
          float flutter=sin(dot(q.xz,vec2(.97,.64))+time*1.76+q.y*.96);
          // Displace in world metres. GLB positions can be quantized.
          float sway=${scrub?'(.09*max(0.,position.y))':foliage?'(.018+.023*fract(uv.y*2.))':'.28*uv.x'}*flutter;
          ${key==='pasture'?`float range=distance(instanceMatrix[3].xyz,cameraPosition);
            // Stagger the disappearances of individual clumps on the
            // grazing ray. The distance is measured from a fixed root.
            float patchSeed=fract(dot(instanceMatrix[3].xz,vec2(.237,.3119)));
            float reach=skyPhase<0.?141.:mix(179.,276.,patchSeed);
            float fade=smoothstep(22.,49.,range)*(1.-smoothstep(reach*.26,reach,range));
            fade*=1.-smoothstep(24.,47.,abs(instanceMatrix[3].y-cameraPosition.y));
            transformed.y=transformed.y*fade-.056*(1.-fade);
            sway*=fade;`:scrub?`float fade=1.-smoothstep(${key==='blades'?'8.,13.':key==='tufts'?'39.,57.':key==='grass'?'5.,9.':key==='bushes'?'30.,46.':key==='fescue'?'29.,44.':'19.,31.'},
            distance(instanceMatrix[3].xyz,cameraPosition));
          ${key==='tufts'?`if(skyPhase>=0.)fade*=.31+.69*smoothstep(1.61,8.74,distance(instanceMatrix[3].xyz,cameraPosition));`:''}
          transformed.y=transformed.y*fade-.12*(1.-fade);
          transformed.xz*=.2+.8*fade;
          sway*=fade;`:''}
        `)
        .replace('#include <project_vertex>', `#include <project_vertex>
          ${key==='white_banner'?flagMotion:'mvPosition.xyz+=mat3(viewMatrix)*vec3(sway,.24*sway,sway*.45);'}
          gl_Position=projectionMatrix*mvPosition;`);
    }
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        ${key==='water'?riverGLSL:''}
        ${depthGLSL}
        ${sunlight}
        ${cloudSampling}
        ${masonry?skylight:''}
        ${paving?streetSkyGLSL:reflectiveSurface&&key!=='glaze'?skyGLSL:lightUniforms}
        ${water?'':airPathGLSL}
        ${key==='water'?bankHorizon:''}
        ${water||paving||key==='hall_floor'||key==='wall_dark'?reflectionGLSL:''}
        ${polished?'uniform sampler2D calcite,tracery;':''}
        ${inside?daylight:''}
        ${room?probeSampling:''}
        ${key==='glaze'?stallSampling:''}
        ${key==='glass'?glassSampling:''}
        ${cellar?lamps:''}
        ${nearLamp?lanterns:''}
        ${loose?'uniform sampler2D shelfMap,shelfNormal;':''}
        ${scan?'uniform sampler2D detailColor, detailNormal;':''}
      `)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        vec3 mtPoint=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        ${land?'vec3 mtFacet=inverseTransformDirection(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),viewMatrix);':''}
      `)
      .replace('#include <map_fragment>',`#include <map_fragment>
        ${surface}
      `)
      .replace('#include <lights_fragment_begin>','float mtShadow=1.;\n'+(land?landLight:directLight));
    if(land)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n'+fell);
    if(emission[key])shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n totalEmissiveRadiance*=(${emission[key]});`);
    if(masonry||inside)shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      vec3 wallNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float skyView=${masonry?'openSky(mtPoint,wallNormal)':'1.'};
      vec3 incident=mix(vec3(.26,.215,.17),vec3(1.),skyView*mix(.41,1.,skyView));
      ${masonry?'incident=streetLight(mtPoint,wallNormal,incident,skyView,dusk,sunDirection.x);':''}
      ${inside?`
        incident=northernRoom(mtPoint,wallNormal,incident);
        incident=eastWard(mtPoint,wallNormal,incident);
        incident=upperChamber(mtPoint,wallNormal,incident);
        incident=stewardsLight(mtPoint,wallNormal,incident);
        float internal=bouncedDaylight(mtPoint,wallNormal);
        if(internal>0.){
          vec3 tint=mix(vec3(1.22,1.04,.89),vec3(1.4,.98,.72),dusk);
          incident=internal*(night?vec3(1.95,1.76,1.67):tint);
          skyView=min(1.,internal);
        }`:''}
      ${key==='actor'?`
        if((localPattern.w>5.5&&localPattern.w<6.5)||(localPattern.w>=2.&&localPattern.w<2.5)){
          // Approximate sub-surface diffusion with a wrapped terminator.
          // Red travels farther under the skin than either green or blue.
          float mu=dot(normal,directionalLights[0].direction);
          vec3 r=vec3(.279,.172,.12);
          vec3 curved=(sqrt(mu*mu+r*r)-abs(mu))*.5;
          vec3 scattered=diffuseColor.rgb*directionalLights[0].color*mtShadow*RECIPROCAL_PI;
          reflectedLight.directDiffuse+=scattered*curved*(1.-portraitDetail.y)*(1.-portraitDetail.w);
        }
        reflectedLight.directSpecular*=1.-.891*portraitDetail.y;
        reflectedLight.indirectSpecular*=1.-.736*portraitDetail.y;
      `:''}
      reflectedLight.indirectDiffuse*=incident;
      reflectedLight.indirectSpecular*=.22+.78*skyView;
      reflectedLight.directDiffuse*=.835+.165*skyView;
      ${paving?`
        // A flat averaged normal otherwise reflects a continuous image of
        // the sun down the whole road. The rims of the stones screen it.
        float screened=clamp(stoneFilter*apron*(.635+.483*roadDust+.184*edgeDirt),0.,.977);
        reflectedLight.directSpecular*=1.-screened;`:''}
    `);
    if(key==='anor')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      normal=normalize(mat3(viewMatrix)*(mtPoint-anorCentre));
    `);
    if(key==='black_marble')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Restore the continuous normal of the turned shafts. The mesh
      // already follows this taper and the swelling at the foot.
      vec2 station=vec2(-40.+6.30*round((mtPoint.x+40.)/6.30),sign(mtPoint.z)*6.8);
      vec2 axis=mtPoint.xz-station;
      if(mtPoint.y>215.52&&mtPoint.y<226.23&&length(axis)<.979&&length(axis)>.68){
        vec3 radial=normalize(vec3(axis.x,.021,axis.y));
        normal=normalize(mat3(viewMatrix)*radial);
      }
    `);
    if(scan)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 detailN=texture2D(detailNormal,detailUV).xyz*2.-1.;
      detailN.xy*=.92;
      normal=normalize(mix(normal,normalize(tbn*detailN),detailMix));
      ${paving?`
        // A shallow arris rather than the deep-set joints of the lower street.
        // Use the scan's long-wave grain, omitting the smaller cobble
        // impressions on these broad, honed surfaces.
        vec2 dressing=eased*.186+.049*vec2(broken-grime,patchTone-broken);
        vec3 dressed=normalize(mat3(viewMatrix)*vec3(dressing.x,1.,dressing.y));
        normal=normalize(mix(normal,dressed,flagstone));
        vec2 cut=edging*.263+.091*vec2(broken-stones,grime-patchTone);
        vec3 curb=normalize(mat3(viewMatrix)*vec3(cut.x,1.,cut.y)+.084*normal);
        normal=normalize(mix(normal,curb,borderStone));`:''}
    `);
    if(key==='terrain'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        // Only the indirect term loses sky when the horizon closes.
        // The regional depth map independently tests direct sunlight.
        float lowSun=1.-smoothstep(.24,.55,sunDirection.y);
        float glen=escarpment*(1.-mtShadow)*(.28+.66*lowSun);
        // Individual blades and broken soil obscure the smooth grazing
        // lobe which would otherwise make a distant meadow shine as a
        // sheet of water. Retain reflections from bare rock and gravel.
        float bank=abs(mtPoint.x-riverCentre(mtPoint.z))/riverScale(mtPoint.z);
        float edgeWater=(1.-smoothstep(194.,224.,bank))*(1.-smoothstep(-4.58,-3.719,mtPoint.y));
        float carpet=smoothstep(.637,.956,abs(dot(nonPerturbedNormal,viewMatrix[1].xyz)));
        carpet*=smoothstep(227.,1860.,length(vViewPosition))*(1.-edgeWater);
        reflectedLight.directSpecular*=1.-.898*carpet;
        reflectedLight.indirectDiffuse*=glenSky*mix(vec3(1.),vec3(.69,.67,1.16),glen);
      `);
    }
    if(key==='terrain'||key==='shingle'||key==='boulder'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // A broken band of wet gravel mirrors the low sky at grazing angles.
        // Use the surveyed water plane, even where it crosses the bank obliquely.
        if(mtPoint.y< -3.16${key==='terrain'?'&&edgeWater>.001':''}){
          float cosine=clamp(dot(normalize(vViewPosition),normal),0.,1.);
          float wet=1.-smoothstep(-4.64,-4.07,mtPoint.y+.11*cos(mtPoint.z*5.3+mtPoint.x*11.7));
          float f=.02037+.97963*pow(1.-cosine,5.);
          float upwards=clamp(inverseTransformDirection(normal,viewMatrix).y,0.,1.);
          vec3 dust=mix(horizon,vec3(.22,.34,.41)*fillTint,.43)*(.23+.77*upwards);
          outgoingLight+=upwards*vec3(.016,.021,.026)*fillTint;
          outgoingLight=mix(outgoingLight,dust,min(.72,wet*(.065+.64*f)));
        }
        #include <opaque_fragment>`);
    }
    if(key==='white_banner')shadeStandard(shader);
    if(key==='cloth')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Resolve the weave of canvas, hangings and embroidery only at
      // arm's length and let light catch the nap on the folds.
      vec2 thread=vec2(mtPoint.x+mtPoint.z,mtPoint.y)*vec2(944.,1351.);
      vec2 weave=cos(thread)*(1.-smoothstep(vec2(.63),vec2(3.14),fwidth(thread)));
      float fabric=.92+.128*weave.x+.072*weave.y;
      float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight*=fabric;
      outgoingLight+=diffuseColor.rgb*vec3(.97,.86,.71)*(.064+.226*sheen)*fillTint;
      #include <opaque_fragment>`);
    if(foliage||scrub)shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        // Recover some green transmission through overlapping needles.
        ${foliage?`float conifer=${key==='copse'?'0.':'step(.5,vMapUv.x)'};
        float colourPatch=.5+.25*sin(mtPoint.x*.62+mtPoint.y*.16)+.25*cos(mtPoint.y*.29-mtPoint.z*.38);
        diffuseColor.rgb*=mix(vec3(.93,1.,.825),vec3(.78,1.,1.21),colourPatch)
                        *mix(vec3(1.),vec3(.569,.695,.744),conifer)
                        *mix(vec3(.51,.66,.79),vec3(1.31,1.04,.775),mtTreeSeed);`:''}
        diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(.001)),vec3(${foliage?'.78':'.86'}));
        diffuseColor.rgb*=${foliage?'vec3(1.04,1.065,.977)':'vec3(.98,1.11,1.03)'};
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${key==='copse'?crownNormal:`normal=normalize(normal*${scrub?'.27':'.51'}+mat3(viewMatrix)*vec3(0.,.74,0.));`}
      `)
      .replace('#include <opaque_fragment>',`
        float leafLight=pow(max(0.,dot(normalize(-vViewPosition),normalize(directionalLights[0].direction))),3.);
        outgoingLight+=diffuseColor.rgb*(.19+1.15*leafLight*(.22+.78*mtShadow))*vec3(1.06,.96,.69)*fillTint;
        ${foliage?`outgoingLight*=.77+.23*mtShadow;`:key==='pasture'?`outgoingLight*=.72+.24*mtShadow;`:''}
        ${key==='copse'?'outgoingLight*=canopyLight;':''}
        outgoingLight+=vec3(.0038,.006,.004)*fillTint;
        float pigment=dot(outgoingLight,vec3(.26,.63,.11));
        outgoingLight=mix(vec3(pigment),outgoingLight,.82);
        #include <opaque_fragment>`);
    if(reflectiveSurface)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      reflections(key,room)+'\n#include <opaque_fragment>');
    if(nearLamp)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=lamplitSurface(mtPoint,inverseTransformDirection(normal,viewMatrix),cameraPosition-mtPoint,
                          diffuseColor.rgb,clamp(roughnessFactor,.065,.99),outgoingLight);
      #include <opaque_fragment>`);
    if(cellar)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=vaultLight(mtPoint,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb);
      #include <opaque_fragment>`);
    // Geometry beyond the opposite bank is seen through the atmosphere
    // on both legs of the optical path. The eye pass supplies the near leg.
    if(!water)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(reflectedView){
        float lengthToMirror=length(vViewPosition);
        float mirrorDistance=dot(mtPoint,mirrorNormal)-reflectedHeight;
        float airPath=lengthToMirror*clamp(mirrorDistance/max(.001,dot(mtPoint-cameraPosition,mirrorNormal)),0.,1.);
        vec3 ray=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
        float fwd=max(0.,dot(ray,sunDirection));
        vec3 farAir;
        vec3 airColor=pathRadiance(airPath,fwd,dusk,sunTint,horizon,farAir);
        vec3 left=valleyAir(mtPoint-airPath*ray,airPath*ray,airPath,sunDirection.y,dusk);
        outgoingLight=mix(airColor,outgoingLight,left);
      }
      #include <opaque_fragment>`);
    if(key==='stone')layCourses(shader);
    softenEdges(shader,key);
    if(key==='roof'||key==='roof_warm')laySlates(shader);
  };
  material.customProgramCacheKey=()=>cacheKey+'-sun-'+key;
}

const setts=/* glsl */`
    vec2 detailUV=vMapUv*1.38;
    float road=step(326.,length(mtPoint.xz))*(1.-smoothstep(2.,5.,mtPoint.y));
    float detailMix=mix(.47,.88,road)*(1.-smoothstep(85.,113.,mtPoint.y)*.86);
    vec3 tiles=texture2D(detailColor,detailUV).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,tiles*vec3(1.32,1.29,1.22),detailMix);
  `;

function reflections(key:string,room:boolean):string {
  const common = `
    vec3 eyeDir=normalize(vViewPosition);
    vec3 mirrorDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float grazing=pow(1.-clamp(dot(eyeDir,normal),0.,1.),5.);
    vec3 skySpec=skyRadiance(mirrorDir,roughnessFactor*6.);
    skySpec=mix(vec3(.053,.045,.039)*fillTint,skySpec,smoothstep(-.14,.19,mirrorDir.y));
    ${room?'skySpec=naveReflection(mtPoint,mirrorDir,.65+roughnessFactor*5.5,skySpec);':''}
  `;
  if(key==='roof'||key==='roof_warm')return common+`
    // Broad dielectric sky reflection. A split plane catches more of
    // the cold sky where rainwater has polished the exposed lip.
    float open=smoothstep(-.017,.34,mirrorDir.y)*(.17+.83*skyView);
    float term=.019+.115*grazing;
    vec3 lobe=skySpec*term*(.63+.41*burnish+.18*flow)*(.8+.2*cavity);
    outgoingLight+=open*lobe;
  `;
  if(key==='anor')return `
    vec3 eyeDir=normalize(vViewPosition);
    vec3 mirrorDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float grazing=pow(1.-clamp(dot(eyeDir,normal),0.,1.),5.);
    vec3 skySpec=skyRadiance(mirrorDir,4.35);
    // The black crystal is dark in repose. Resolve the real windows
    // in the specular lobe and retain radiance above display white.
    vec3 windowLight=topReflection(mtPoint,mirrorDir,.31,skySpec);
    float F=.061+.939*grazing;
    float reflectSun=pow(max(0.,dot(mirrorDir,sunDirection)),9308.);
    vec3 glint=mtShadow*sunTint*reflectSun*112.;
    outgoingLight=vec3(.0013,.0017,.0026)+outgoingLight*.046+(windowLight+glint)*F;
  `;
  if(key==='glaze')return `
    // The thin vitreous surface follows the ridges left by the wheel.
    // The opening beneath the awning sees the sunlit opposite wall.
    float slip=mtPoint.y*416.;
    float fine=1.-smoothstep(.41,2.7,fwidth(slip));
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 view=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    float ridge=cos(slip)*.016+cos(slip*2.7+.39)*.006;
    n=normalize(n+vec3(0.,ridge*fine,0.));
    vec3 ray=reflect(-view,n);
    float grazing=pow(1.-clamp(dot(view,n),0.,1.),5.);
    vec3 broad=mix(vec3(.051,.042,.037)*fillTint,horizon,skyView*smoothstep(-.28,.65,ray.y));
    float lod=2.39+sin(slip)*.27*fine;
    vec3 reflected=clayReflection(mtPoint,ray,lod,broad);
    outgoingLight*=.977+.021*sin(slip)*fine;
    outgoingLight=mix(outgoingLight,reflected,.046+.724*grazing);
  `;
  if(key==='glass')return common+glazing;
  if(key==='pearl')return common+`
    // A pale stone core under polished facets. Direct solar reflections
    // are integrated over the apparent angular size of the disc. Light
    // enters the bloom and anamorphic passes in scene-linear units.
    vec3 outward=inverseTransformDirection(normal,viewMatrix);
    vec3 through=refract(-inverseTransformDirection(eyeDir,viewMatrix),outward,1./1.54);
    float matchRay=max(0.,dot(mirrorDir,sunDirection));
    float sun=pow(matchRay,2436.)*58.+pow(matchRay,135.)*3.9;
    float transmit=pow(max(0.,dot(through,sunDirection)),5.);
    float reflection=.045+.955*grazing;
    vec3 pearl=outgoingLight*vec3(.82,.88,.96)+skySpec*.196;
    pearl+=sunTint*(transmit*.47+.17*max(0.,dot(outward,sunDirection)))*mtShadow;
    outgoingLight=mix(pearl,skySpec,reflection)+sunTint*sun*mtShadow;
  `;
  if(key==='rill')return common+`
    vec2 offset=(mat3(viewMatrix)*facet).xy*.092;
    vec3 bank=reflectedScene(mtPoint,offset,mtPoint.y,skySpec);
    bank=mix(bank,skySpec,smoothstep(.095,.219,abs(mirrorLevel-mtPoint.y)));
    float ripple=texture2D(normalMap,mtPoint.xz*.39+facet.xz*.15).r;
    float gravel=texture2D(normalMap,mtPoint.zx*.93).g;
    vec3 bottom=mix(vec3(.024,.044,.038),vec3(.17,.152,.079),
                    smoothstep(.27,.78,gravel*.58+ripple*.42));
    bottom*=fillTint*(.39+mtShadow*.81)+outgoingLight*.16;
    float glint=pow(max(0.,dot(mirrorDir,sunDirection)),1705.);
    outgoingLight=mix(bottom,bank,.02037+.97963*grazing)
                 +sunTint*mtShadow*glint*(.84+5.74*grazing);
  `;
  if(key==='water')return common+`
    bool well=abs(mtPoint.y-71.97)<.045;
    bool still=!river&&(well||mtPoint.x>1000.);
    float surfaceLevel=river?-4.7:(still?mtPoint.y:(mtPoint.y>100.?213.98:.916));

    vec3 fineSlope=mat3(viewMatrix)*facet;
    vec2 offset=fineSlope.xy*vec2(.13,.17);
    vec3 reflected=reflectedScene(mtPoint,offset,surfaceLevel,skySpec);
    float upperPool=mtPoint.y>100.?215.8:2.32;
    float top=1.-smoothstep(.025,.035,abs(upperPool-mtPoint.y));
    float flatWater=max(top,1.-smoothstep(.033,.099,abs(surfaceLevel-mtPoint.y)));
    reflected=mix(reflected,skySpec,top);
    // Schlick reflectance for an air/water interface (n = 1.333).
    float gloss=.02037+.97963*grazing;
    float align=max(0.,dot(mirrorDir,sunDirection));
    float sunDisc=pow(align,1456.)+.095*pow(align,129.);
    vec3 bed=vec3(.04,.094,.086);
    if(well){
      float radius=length(mtPoint.xz-vec2(162.665,121.111));
      bed=vec3(.009,.022,.019)*(1.-.78*smoothstep(.41,.883,radius));
    }else if(still){
      vec3 grit=texture2D(weatherMap,mtPoint.xz*.589).rgb;
      bed=vec3(.087,.116,.083)*(.48+grit*2.4);
    }
    if(river){
      float centre=riverCentre(mtPoint.z);
      float reach=abs(mtPoint.x-centre)/riverScale(mtPoint.z);
      float shoal=smoothstep(138.,192.,reach+3.1*sin(mtPoint.z*.069));
      bed=mix(vec3(.021,.061,.069),vec3(.115,.137,.098),shoal);
      float wind=texture2D(normalMap,mtPoint.xz*.011+vec2(flowTime*.008,0.)).r;
      bed*=.64+wind*.68;
      // Refract the viewing ray onto the local bed. Estimate the path in
      // water from the vertex depths and attenuate the red end first.
      float depth=clamp(mtDepth,0.,5.3);
      vec3 down=refract(-inverseTransformDirection(eyeDir,viewMatrix),
                        inverseTransformDirection(normal,viewMatrix),1./1.333);
      float path=depth/max(.27,-down.y);
      vec2 stoneUV=(mtPoint.xz+down.xz*path)/5.6;
      vec3 pebbles=texture2D(weatherMap,stoneUV).rgb;
      vec3 rock=vec3(.122,.121,.116)*(.37+pebbles*vec3(4.37,5.12,7.6));
      vec3 transmission=exp(-path*vec3(1.95,.96,.78));
      bed=mix(bed,rock,transmission);
      float shore=1.-smoothstep(.015,.33,depth);
      float ring=sin(depth*117.-flowTime*3.37+wind*6.28);
      float wash=(1.-smoothstep(.007,.064,depth))*smoothstep(.44,.8,wind+.31*ring);
      foam+=.12*wash;
      gloss*=1.-.51*shore*(.57+.28*ring);
      sunDisc*=1.-.6*shore;
    }
    vec3 internal=bed*(fillTint*(.5+mtShadow*.63)+outgoingLight*.23);
    // A far reach mostly reflects the sky above the distant, low bank.
    // Integrate the unresolved facets over a wider lobe. Atmospheric
    // extinction is applied once, in the aerial perspective pass.
    if(river) {
      float farReach=smoothstep(234.,1370.,length(vViewPosition));
      vec3 incident=normalize(mtPoint-cameraPosition);
      float lateral=(mtPoint.x-riverCentre(mtPoint.z))/riverScale(mtPoint.z);
      float mean,sunLane;
      vec3 distant=riverSky(mtPoint,incident,lateral,flowTime,mtShadow,mean,sunLane);
      reflected=mix(reflected,distant,farReach*.98);
      gloss=mix(gloss,mean,farReach*.985);
      sunDisc=mix(sunDisc,sunLane,farReach);
    }
    vec3 pool=mix(internal,reflected,river?gloss:mix(gloss,1.,.077));
    pool+=foam*(.28+1.32*mtShadow)*vec3(.61,.8,.84)*fillTint;
    vec3 spray=mix(vec3(.051,.078,.081)*fillTint,skySpec,.36+.24*grazing);
    vec3 flash=sunTint*mtShadow*sunDisc*(river?(.8+6.8*grazing):3.1);
    outgoingLight=mix(spray,pool,flatWater)+flash;
  `;
  if(key==='paving')return common+`
    float margin=(1.-smoothstep(3.1,7.,length(mtPoint.xz-vec2(42.,0.))))*step(211.,mtPoint.y)
       +(1.-smoothstep(1.29,4.5,length(mtPoint.xz-vec2(281.,-5.3))))*(1.-step(1.,mtPoint.y));
    float well=1.-smoothstep(1.14,2.66,length(mtPoint.xz-vec2(162.665,121.111)));
    well*=1.-smoothstep(.032,.21,abs(mtPoint.y-71.104));
    margin+=well;
    float polished=clamp(margin*1.4+.059+.631*dampSetts-.047*wear+.194*flagstone,0.,1.);
    polished*=1.-.685*screened;
    // Nearby wet stones are 0.87 m below the well's water level. Only
    // use their own sky term rather than projecting the raised waterline.
    vec3 reflected=reflectedScene(mtPoint,normal.xy*.033,mtPoint.y>100.?213.98:.916,skySpec*skyView);
    // The fountain's mirrored geometry is only valid near the water.
    vec3 sky=skySpec*skyView;
    vec3 sheen=mix(sky,reflected,smoothstep(.05,.76,margin));
    outgoingLight=mix(outgoingLight,outgoingLight*.74+sheen*(.036+.44*grazing),polished);
  `;
  if(key==='actor')return `
    float nap=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=textile*nap*(diffuseColor.rgb*.112*fillTint+.064*outgoingLight);
    if(localPattern.w>3.5&&localPattern.w<5.5){
      `+common+`
      float silver=1.-step(4.5,localPattern.w);
      // The bent metal beside the cheek catches the stone court, the
      // arcade and the upper vault of sky. Integrate the sky over the
      // rough specular cone rather than resolving clouds like a mirror.
      float reflectedSky=smoothstep(-.15,.532,mirrorDir.y)*(.18+.82*skyView);
      vec3 ground=mix(vec3(.033,.026,.022),vec3(.241,.218,.181),mtShadow*.85+.15*skyView);
      vec3 arch=mix(vec3(.048,.043,.038),vec3(.571,.529,.471),skyView);
      float band=1.-smoothstep(.03,.431,abs(mirrorDir.y-.208));
      vec3 polished=skyRadiance(mirrorDir,5.452+roughnessFactor*5.102);
      polished=mix(polished,vec3(dot(polished,vec3(.21,.72,.07))),.274);
      vec3 env=mix(mix(ground,arch,band)*fillTint,polished,reflectedSky);
      float sunImage=pow(max(0.,dot(mirrorDir,sunDirection)),310.);
      float rolloff=1.-smoothstep(6.,42.,length(vViewPosition));
      vec3 sheen=env*(.783+.217*grazing)+sunTint*sunImage*mtShadow*rolloff*1.47;
      vec3 polish=brass?vec3(1.,.684,.306):vec3(.974,.992,1.);
      outgoingLight=outgoingLight*mix(.736,.347,silver)+polish*sheen*mix(.105,.224,silver);
    }else if(localPattern.w>5.5&&localPattern.w<6.5){
      vec3 n=normalize(normal);
      float edge=pow(1.-saturate(dot(n,normalize(vViewPosition))),2.);
      vec3 fill=diffuseColor.rgb*vec3(.23,.146,.128);
      outgoingLight+=fill*(.42+edge*.57)*fillTint;
      outgoingLight+=vec3(.81,.907,1.)*portraitDetail.x*(.082+.241*skyView)*fillTint;
      // The direction along a curl follows a contour of its measured
      // relief. Shift the broad highlight away from the plastic-like
      // isotropic lobe of a smooth head.
      if(portraitDetail.y>.001){
        vec3 along=cross(n,nonPerturbedNormal);
        float extent=dot(along,along);
        along*=inversesqrt(max(extent,1.e-9));
        vec3 L=mat3(viewMatrix)*sunDirection;
        vec3 halfRay=normalize(L+normalize(vViewPosition));
        float bend=dot(along,halfRay);
        float sheen=pow(max(0.,1.-bend*bend),24.)*smoothstep(.000027,.0032,extent);
        float glow=pow(edge,1.88);
        vec3 fiber=sqrt(max(diffuseColor.rgb,vec3(.001)));
        float illumination=mtShadow*smoothstep(-.19,.41,dot(n,L));
        outgoingLight+=portraitDetail.y*fiber*(.047*glow*skyView*fillTint+
          sunTint*illumination*(.022+.166*sheen+.061*glow));
      }
    }else if(localPattern.w==13.){
      // The pane is bound to the moving lamp. The warm core follows
      // the wick, while the crimped edges stay darker under the frame.
      float h=localPattern.y;
      float rim=smoothstep(-.105,-.077,h)*(1.-smoothstep(.082,.116,h));
      float core=exp(-186.*h*h);
      vec3 horn=mix(vec3(1.,.32,.066),vec3(1.,.724,.292),core);
      outgoingLight+=horn*handLamp.w*(.294+rim*(.658+2.03*core));
    }else if(localPattern.w==10.){
      // Soft backlighting through the pale vanes.
      float edge=1.-saturate(dot(normalize(normal),normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*(.072+.069*skyView+.071*edge)*fillTint;
    }else if(localPattern.w==8.){
      `+common+`
      float reflectedSky=smoothstep(-.23,.65,mirrorDir.y)*(.19+.81*skyView);
      float sunImage=pow(max(0.,dot(mirrorDir,sunDirection)),430.);
      outgoingLight=outgoingLight*.6+skySpec*(.071+.32*grazing)*reflectedSky
          +sunTint*sunImage*mtShadow*.86;
    }else if(localPattern.w==2.){
      // Darken the eye socket, trace of reflected warmth across the cheeks.
      float h=localPattern.y;
      float face=smoothstep(.065,.11,localPattern.z)*(1.-smoothstep(.045,.086,abs(localPattern.x)));
      float socket=1.-smoothstep(.007,.024,abs(h-1.618));
      float chin=1.-smoothstep(1.47,1.535,h);
      float cheeks=1.-smoothstep(.007,.04,abs(h-1.581));
      outgoingLight*=1.-face*(.52*socket+.31*chin);
      outgoingLight+=face*cheeks*vec3(.028,.006,.004)*fillTint;
    }
  `;
  if(key==='black_marble')return common+`
    float gloss=.056+.813*grazing;
    if(summitLit&&onTable){
      gloss*=.784;
      outgoingLight*=1.33;
      // A second reflection in the black marble. The actual stone is
      // excluded from the cube, so intersect it analytically here.
      vec3 offset=mtPoint-anorCentre;
      float along=dot(offset,mirrorDir);
      float disc=along*along-dot(offset,offset)+anorRadius*anorRadius;
      if(disc>0.&&along<0.){
        vec3 hit=offset-mirrorDir*(along+sqrt(disc));
        vec3 n=normalize(hit),r=reflect(mirrorDir,n);
        float fresnel=.061+.939*pow(1.+min(0.,dot(mirrorDir,n)),5.);
        vec3 reflected=topReflection(hit+anorCentre,r,2.09,skySpec)*fresnel;
        skySpec=mix(skySpec,reflected,smoothstep(0.,.0018,disc));
      }
    }
    outgoingLight=mix(outgoingLight*.71,skySpec,gloss);
  `;
  if(key==='basalt')return common+`
    // The undecorated seat is more closely polished than the wall.
    float seat=1.-smoothstep(1.,1.3,length(mtPoint.xz-vec2(-32.18,0.)));
    outgoingLight=outgoingLight*(.73+1.14*seat)+skySpec*(.014+.055*seat+.27*grazing);
  `;
  if(key==='vault')return common+`
    outgoingLight+=diffuseColor.rgb*(vec3(.045,.035,.024)*fillTint+.29*skySpec);
  `;
  if(key==='jewel')return common+`
    outgoingLight+=vec3(.081,.186,.219)*fillTint+skySpec*(.84+.56*grazing);
  `;
  if(key==='statuary')return common+`
    // Chalky shoulders have a broad, low-contrast rim, including in shade.
    outgoingLight+=skySpec*(.024+.132*grazing)+.044*diffuseColor.rgb*fillTint;
  `;
  if(key==='marble')return common+`
    outgoingLight=outgoingLight*.83+skySpec*(.038+.39*grazing);
  `;
  if(key==='hall_floor')return common+`
    vec3 echo=skySpec*.29;
    if(abs(mirrorLevel-214.088)<.018){
      vec4 q=mirrorMatrix*vec4(mtPoint,1.);
      vec2 st=q.xy/max(.001,q.w)*.5+.5;
      vec2 rim=min(st,1.-st);
      float k=smoothstep(.0,.035,min(rim.x,rim.y))*step(.0,q.w);
      // A polished floor has a wider lobe than clear water. Filter
      // reflected detail where it recedes towards the end of the nave.
      float lod=.73+.89*chip+.051*length(vViewPosition);
      echo=mix(echo,textureLod(mirror,st,lod).rgb,k);
    }
    float polish=(.063+.61*grazing)*(.74+.33*mineral)*(1.-.52*joint);
    outgoingLight=mix(outgoingLight*vec3(.981,.96,.93),echo,polish);
  `;
  if(key==='metal')return common+`
    // Keep the horizon dark in narrow lanes. Worn exposed edges have a
    // broader sun image than gilding. Occlusion is local to the iron.
    float skyBand=smoothstep(-.013,.634,mirrorDir.y);
    float open=skyBand*mix(.323,.957,skyView);
    vec3 wall=mix(vec3(.061,.054,.042),vec3(.178,.151,.112),skyView);
    vec3 env=mix(wall*fillTint,skySpec,open);
    float gloss=mix(.34,.805,grazing)*(1.-oxide*.61)*(.891+.243*scars);
    outgoingLight+=env*gloss*mix(diffuseColor.rgb+vec3(.071,.074,.071),vec3(.72,.74,.737),grazing*.8);
  `;
  if(key==='lamp')return common+`outgoingLight+=skySpec*(.14+grazing*.38);`;
  if(key==='dark'||key==='glow')return common+`
    outgoingLight+=skySpec*(.029+.15*grazing)*(.37+.63*smoothstep(-.12,.36,mirrorDir.y));
  `;
  if(key==='wall_dark')return common+`
    // Dark and smooth like Orthanc (V.4). An outward-looking secondary
    // camera supplies the road, passers-by and fields below the horizon.
    float reveal=(1.-smoothstep(7.43,7.8,abs(mtPoint.z)))*(1.-smoothstep(6.82,8.55,abs(mtPoint.x-316.)));
    float wetness=wetFoot*.68+.29*(1.-plain);
    float scatter=clamp((roughnessFactor-.13)*1.986,.14,.96);
    vec3 duskSky=skyRadiance(mirrorDir,6.57+scatter*1.13);
    vec3 blurred=mix(skySpec,duskSky,scatter*smoothstep(-.04,.27,mirrorDir.y));
    vec3 environment=blurred*mix(.205,.916,skyView)*(1.-.92*reveal);
    if(mirrorNormal.y<.5&&mirrorLevel>300.){
      float gap=dot(mtPoint,mirrorNormal)-mirrorLevel;
      vec4 q=mirrorMatrix*vec4(mtPoint-gap*mirrorNormal,1.);
      vec2 coord=q.xy/max(.001,q.w)*.5+.5;
      vec2 edge=min(coord,1.-coord);
      vec3 face=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float confidence=smoothstep(.951,.999,dot(face,mirrorNormal))*
        smoothstep(.008,.095,min(edge.x,edge.y))*step(.001,q.w)*(1.-smoothstep(.32,2.87,abs(gap)));
      vec2 ripple=(normal.xy-nonPerturbedNormal.xy)*.27;
      vec3 court=textureLod(mirror,coord+ripple,1.1+roughnessFactor*8.7).rgb;
      environment=mix(environment,court,confidence*.972);
    }
    float fresnel=(.013+.153*grazing)*(.76+.27*skyView)*(.67+.56*shade+.57*wetness);
    outgoingLight=outgoingLight*(1.-fresnel)+environment*fresnel;
  `;
  return common+`
    outgoingLight+=skySpec*mix(.30,.74,grazing)*mix(diffuseColor.rgb,vec3(1.),grazing);
  `;
}
