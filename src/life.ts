import linenGLSL from './renderer/linen.glsl?raw';
import { hatBlock as blockFor, headwear } from './headwear';
import portraitGLSL from './renderer/portraits.glsl?raw';
import { cadence, movementCode, rigGLSL, poseGLSL } from './renderer/pose';
import * as THREE from 'three';
import { hearths } from './hearths';
import { lightMaterial } from './renderer/lighting';
import type { Radiance } from './renderer/radiance';
import type { Portraits } from './portraits';
import { portraitGLSLTable, studies, type Study } from './speech';
import { figure } from './figures';
import { attend, conversations, type Attention, type Exchange } from './conversation';
import { handFinish } from './grip';
import { gripPoint, lampArm, wick } from './handheld';
import { stature } from './stature';
import type { Vec3 } from './types';
import { preparePath, travel, type PopulationPath, type PreparedPath } from './population-path';

interface PopulationAgent {
  kind: string; path: string; offset: number; speed: number; scale: number;
  tint: [number, number, number]; variant?: string | number; yaw?: number; lane?: number; group?:string; kit?:string;
  watch?:Vec3[];
}
export interface PopulationData { version: number; paths: PopulationPath[]; agents: PopulationAgent[]; chimneys?:Vec3[] }
const dyes=[0xd4bbb1,0xc69075,0x8097ae,0x928762,0x5f8e98,0xb6776b,0xb6aea7,0x667469]
  .map(c=>new THREE.Color(c).multiplyScalar(1.65));
const walking:[number,number]=[.34,.4];
// Share a head across trades only when both the neck pivot and the hat
// fit. The seated and mounted rigs have their own offset pivots.
const standard:Study[]=['clean','bearded'];
const street:Study[]=['moustache','clean','trimmed','bearded','elder'];
const townsfolk:Study[]=['parted','silver'];
const children:Study[]=['braided','youth'];
const choices:Record<string,Study[]>={
  guard:standard,watchman:standard,citadel:standard,soldier:standard,citizen:standard,
  farmer:standard,merchant:standard,waterer:standard,porter:street,clerk:street,
  artisan:street,lampwright:street,potter:street,carrier:street,
  customer:townsfolk,matron:townsfolk,basket:townsfolk,child:children,
  pitcher:['braided'],catcher:['youth'],
};
function portraitFor(kind:string,phase:number):Study{
  const pool=choices[kind],q=(phase*3.149)%1;
  return pool===standard?pool[Number(q>.48)]:pool[Math.floor(q*pool.length)];
}
function phaseFor(a:PopulationAgent){
  // A stationary actor has no distance along the route. Still give each
  // face, breath and blink a stable phase independent of the batch order.
  let seed=127;
  for(const ch of a.path)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  return ((seed>>>0)*.61803398875%1+a.offset+(Number(a.variant)||0)*.41421)%1*6.283185307;
}
const footprint:Record<string,[number,number]>={
  rider:[.55,1.3],horse:[.55,1.3],cow:[.6,1.25],goat:[.3,.6],dog:[.28,.55],cart:[1.06,3.0],wain:[1.07,3.1],
};

function animatedMaterial(time:THREE.IUniform,portraits?:THREE.Texture,linen?:THREE.Texture):THREE.MeshStandardMaterial {
  const material=new THREE.MeshStandardMaterial({roughness:.79,vertexColors:true});
  material.name='Life';
  material.onBeforeCompile=shader=>{
    shader.uniforms.lifeTime=time;
    shader.uniforms.paint={value:portraits??null};
    shader.uniforms.flax={value:linen??null};
    // Opaque actors use the spare HDR alpha channel to reject old poses.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec4 localPattern,clothAxis;\n'+linenGLSL+portraitGLSLTable+portraitGLSL+handFinish)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 portraitDetail=vec4(0.),faceRelief=vec4(0.);
        if(localPattern.w>5.5&&localPattern.w<6.5&&textureSize(paint,0).x>1)
          diffuseColor.rgb=portrait(localPattern,clothAxis.xyz,diffuseColor.rgb,portraitDetail,faceRelief);
        vec2 weave=localPattern.xz+vec2(.49,1.)*localPattern.y;
        float v=sin(weave.x*746.)*sin(weave.y*582.);
        float pitch=length(fwidth(weave));
        float density=1.-smoothstep(.002,.009,pitch);
        if(localPattern.w>2.3&&localPattern.w<2.5)
          restingHand(localPattern,pitch,diffuseColor.rgb,portraitDetail.z);
        else if(localPattern.w>2.&&localPattern.w<2.3)
          workingHands(localPattern,pitch,diffuseColor.rgb,portraitDetail.z);
        float yarn=sin(weave.x*28.+1.14*sin(weave.y*45.))*sin(weave.y*35.+.32*sin(weave.x*128.));
        float fuzz=fract(52.982*fract(dot(floor(weave*348.),vec2(.0671,.00583))))-.5;
        vec3 bolt=vec3(1.,.78,0.);
        bool fineLinen=localPattern.w==1.75;
        if(textureSize(flax,0).x>1)bolt=linenSample(localPattern.xyz,clothAxis.xyz,fineLinen?.209:.391);
        if(fineLinen)bolt=mix(vec3(1.,.817,0.),bolt,.584);
        if(localPattern.w==1.625)bolt=strawPlait(localPattern.xyz,bolt);
        float textile=clothAxis.w;
        diffuseColor.rgb*=mix(1.,bolt.r*(1.+yarn*.104+density*(v*.048+fuzz*.09)),textile);
        bool willow=localPattern.w==11.,apple=localPattern.w==12.;
        if(willow){
          float grain=.31*(bolt.r-1.)+.082*yarn+.104*density*fuzz;
          diffuseColor.rgb*=vec3(.887,.842,.773)+grain;
        }
        if(apple){
          float blush=smoothstep(-.123,.755,yarn+.39*sin(weave.x*173.+weave.y*237.));
          float speck=density*smoothstep(.372,.49,fuzz);
          float contact=.538+.462*smoothstep(-.062,.037,clothAxis.y);
          diffuseColor.rgb*=mix(vec3(.758,.799,.823),vec3(1.439,.694,.526),blush)*contact;
          diffuseColor.rgb+=speck*vec3(.058,.034,.011);
        }
        // Fine hammer marks and small scuffs break up the reflection on
        // curved metal. Work in bind coordinates, including when a hand moves.
        bool forged=localPattern.w>3.5&&localPattern.w<5.5;
        bool brass=localPattern.w==4.75;
        float patina=0.;
        if(forged||localPattern.w==9.){
          float p=dot(localPattern.xyz,vec3(73.,56.,29.));
          float marks=sin(p+2.01*sin(dot(weave,vec2(44.,-59.))))*.5+.5;
          float wear=clamp(.19+.61*(bolt.r-.7)+.23*yarn+.19*marks,0.,1.);
          diffuseColor.rgb*=mix(vec3(.71,.684,.65),vec3(1.09,1.08,1.074),wear);
          patina=marks*.00023+bolt.b*(forged?.162:.52)+density*fuzz*.000064;
        }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.24+.737*bolt.g,textile);
        if(localPattern.w>=2.&&localPattern.w<2.5)
          roughnessFactor=(localPattern.w==2.25||localPattern.w>2.42)?.382:.636;
        if(forged)roughnessFactor=(localPattern.w<4.5?.376:brass?.339:.474)+.053*yarn+.077*fuzz*density+.14*(bolt.r-1.);
        if(localPattern.w>5.5)roughnessFactor=localPattern.w<6.5?mix(.626+portraitDetail.y*.231,.327,portraitDetail.w):localPattern.w<7.5?.76:localPattern.w<8.5?.14:localPattern.w<9.5?.61:.87;
        if(willow)roughnessFactor=.691+.091*yarn;
        if(apple)roughnessFactor=.379+.037*yarn;
      `)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        if(forged)metalnessFactor=brass?.581:localPattern.w<4.5?.574:.337;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(mix(normal,faceRelief.xyz,faceRelief.w));
        float finish=willow?.579:apple?.18:0.;
        normal=linenBump(-vViewPosition,normal,bolt.b*(textile+finish)+portraitDetail.z+patina);
      `)
      .replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        gl_FragColor.a=0.;`);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        varying vec4 localPattern,clothAxis;
        varying vec4 complexion;
        varying vec4 gaze;
        varying vec3 faceX,faceY;
        ${rigGLSL}`)
      .replace('#include <color_vertex>',`
        float variation=fract(gait.x*1.721);
        vColor=pigment.rgb;
        localPattern=vec4(position,pigment.w);
        if(pigment.w==13.)localPattern.xyz-=vec3(${gripPoint[0]},${gripPoint[1]-lampArm.drop},${gripPoint[2]});
        float kit=abs(joint.w);
        if(pigment.w==1.625)localPattern.xyz=position-joint.xyz+vec3(0.,neckY,0.);
        bool woven=kit==7.||kit==9.||kit==10.||kit==11.||kit==2.;
        clothAxis=vec4(normal,((pigment.w>=1.&&pigment.w<2.)||(woven&&pigment.w==0.))?1.:0.);
        if(pigment.w==1.||pigment.w==7.) vColor*=costume.rgb;
        complexion=vec4(1.);
        gaze=vec4(0.);
        if(pigment.w>5.5&&pigment.w<6.5) {
          float clock=mod(lifeTime+gait.x*13.963,3.63+2.19*variation);
          float close=smoothstep(.0,.084,clock)*(1.-smoothstep(.091,.213,clock));
          complexion=vec4(mix(vec3(.573,.459,.386),vec3(1.164,1.198,1.23),variation),close);
          vColor*=complexion.rgb;
          // Hold a point of attention for a second or two. The small
          // changes of fixation take 50–90 ms and follow each actor.
          float focus=lifeTime*mix(.56,1.27,variation)+gait.x;
          focus=floor(focus)+smoothstep(.936,1.,fract(focus));
          float offset=gait.x*.833;
          gaze=vec4(1.19*sin(focus*2.381+offset),.57*sin(focus*1.117-offset),
                    (wearerScale(kit)<.9?-1.:1.)*(.001+.998*fract(gait.x*1.353)),lips.y);
          localPattern.xyz=(position-joint.xyz)/wearerScale(kit)+vec3(0.,neckY,0.);
          if(hatBlock>.5){
            // Cloth and the brow lining occlude diffuse skylight even
            // in the shade of an arcade. Keep this on the covered face.
            float edge=wearerScale(kit)<.9?1.605:studyIndex(pigment.w)>=3?1.629:hatBlock>1.5?1.633:1.624;
            float rise=localPattern.y-.123*localPattern.z;
            complexion.rgb*=1.-.448*smoothstep(edge-.03,edge+.002,rise);
          }
        }
        if(pigment.w==2.){
          if(gait.w==2.&&kit==9.){
            // Distinguish the two pigments in the worker's hand before
            // tinting. Both remain skin in the rig and the contact tests.
            localPattern.w=pigment.r>.65?2.25:2.125;
            vColor*=mix(vec3(.493,.262,.212),vec3(1.09,.909,.828),variation);
          }else if(kit==10.){
            bool closed=joint.w<0.&&(gait.w==7.||gait.w==10.||gait.w==11.);
            if(!closed){
              float scale=wearerScale(kit);
              vec3 hand=position/scale;
              localPattern=vec4(abs(hand.x)-abs(joint.x)/scale,${stature.wrist}-hand.y,
                hand.z-${stature.wristZ},pigment.r>.65?2.4375:2.375);
            }
            vColor*=mix(vec3(.372,.211,.172),vec3(.894,.738,.686),variation);
          }else vColor*=mix(vec3(.404,.289,.227),vec3(.984,.939,.886),variation);
        }
        if(pigment.w==3.) vColor*=mix(vec3(.54,.51,.5),vec3(5.2,5.3,4.9),variation*variation*variation);
      `)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        ${poseGLSL}
        faceX=faceY=vec3(0.);
        if(pigment.w>5.5&&pigment.w<6.5){
          // Use the head's own yaw and inclination, also while seated.
          vec3 a=vec3(1.,0.,0.);
          vec3 b=vec3(0.,1.,0.);
          a.xz=ry*a.xz;
          b.yz=rx*b.yz; b.xz=ry*b.xz;
          mat3 neck=mat3(modelViewMatrix)*mat3(instanceMatrix);
          faceX=normalize(neck*a);
          faceY=normalize(neck*b);
        }`)
      .replace('#include <begin_vertex>', 'vec3 transformed=joint.xyz+local+vec3(0.,bob,0.);');
  };
  material.customProgramCacheKey=()=>'life-joints-v27';
  return material;
}

interface Batch {
  mesh:THREE.InstancedMesh;
  costume:THREE.InstancedBufferAttribute;
  gait:THREE.InstancedBufferAttribute;
  attention:THREE.InstancedBufferAttribute;
  hatBlock:THREE.InstancedBufferAttribute;
  block?:number;
}
interface ActorGroup {
  kind:string; near:Batch; far?:Batch; agents:PopulationAgent[]; paths:PreparedPath[];
  colors:THREE.Color[]; motions:Vec3[]; task:number[]; exchanges:(Exchange|undefined)[];
  faces?:Batch[]; covered:boolean;
}

function batch(kind:string, detail:boolean, material:THREE.Material, capacity:number,portraits?:Portraits,separatePortrait=false):Batch{
  const geometry=figure(kind,detail,portraits,separatePortrait);
  const buffer=(n:number)=>new THREE.InstancedBufferAttribute(new Float32Array(capacity*n),n)
    .setUsage(THREE.DynamicDrawUsage);
  const costume=buffer(4), gait=buffer(4),attention=buffer(4);
  const hatBlock=new THREE.InstancedBufferAttribute(new Uint8Array(capacity),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('costume',costume);
  geometry.setAttribute('gait',gait);
  geometry.setAttribute('attention',attention);
  geometry.setAttribute('hatBlock',hatBlock);
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.name='Population_'+kind+(detail?'':'_distant');
  mesh.receiveShadow=true;
  if(detail)mesh.layers.enable(5);
  mesh.layers.enable(2);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return {mesh,costume,gait,attention,hatBlock};
}

function commitBatch(batch:Batch):void{
  const mesh=batch.mesh;
  mesh.visible=mesh.count>0;
  if(!mesh.visible)return;
  for(const attr of [mesh.instanceMatrix,batch.gait,batch.costume,batch.attention,batch.hatBlock]){
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,mesh.count*attr.itemSize);
    attr.needsUpdate=true;
  }
}

export class LifeSystem {
  private readonly group=new THREE.Group();
  private readonly uniform={value:0};
  private readonly actors:ActorGroup[]=[];
  private readonly heads:Batch[]=[];
  private readonly smoke?:ReturnType<typeof hearths>;
  readonly shadow?:THREE.InstancedMesh;
  private readonly dummy=new THREE.Object3D();
  private readonly scratch=new THREE.Vector3();
  private readonly tangent=new THREE.Vector3();
  private readonly material:THREE.MeshStandardMaterial;
  private readonly frustum=new THREE.Frustum();
  private readonly matrix=new THREE.Matrix4();
  private readonly bounds=new THREE.Sphere();
  private readonly reaction:Attention=[0,0,0,0];
  private nearLimitSq=0;
  private farLimitSq=0;
  private density=1;
  private elapsed=0;
  get shadowTime():number|undefined {
    return this.actors.some(a=>a.near.mesh.count>0)?this.uniform.value:undefined;
  }

  constructor(private readonly scene:THREE.Scene,data:PopulationData,quality:'low'|'balanced'|'high',private camera?:THREE.PerspectiveCamera, private readonly light?:Radiance, portraits?:Portraits, paint?:THREE.Texture, linen?:THREE.Texture){
    this.material=animatedMaterial(this.uniform,paint,linen);
    if(light)lightMaterial(this.material,'actor',light);
    if(data.version!==1||!Array.isArray(data.paths)||!Array.isArray(data.agents))
      throw new Error('The population layout is invalid.');
    // Share the premeasured line between everyone in the same lane.
    const routes=new Map(data.paths.map(item=>[item.id,item]));
    const tracks=new Map<string,PreparedPath>();
    const itinerary=(a:PopulationAgent)=>{
      const key=a.path+'@'+(a.lane??0);
      if(!tracks.has(key))tracks.set(key,preparePath(routes.get(a.path)!,a.lane));
      return tracks.get(key)!;
    };
    const groups=new Map<string,PopulationAgent[]>();
    const encounters=conversations(data.agents,routes);
    for(const agent of data.agents){
      if(!routes.has(agent.path)||!Number.isFinite(agent.offset)||!Number.isFinite(agent.speed)||!Number.isFinite(agent.scale)||
        (agent.lane!==undefined&&!Number.isFinite(agent.lane))||(agent.yaw!==undefined&&!Number.isFinite(agent.yaw)))
        throw new Error('A population actor has an invalid path or transform.');
      // In V.1 the ceremonial livery belongs only to the Citadel.
      let dress=agent.kind==='guard'&&/^(?:(?:tree|hall|citadel|pier)-guard-|wall-patrol-7-)/.test(agent.path)?'citadel':agent.kind;
      if(agent.kind==='citizen'){
        const variant=Number(agent.variant??0)+Math.floor(agent.offset*37);
        dress=['citizen','porter','artisan','clerk','matron','artisan'][variant%6]??'citizen';
      }
      if(agent.kind==='customer'&&Number(agent.variant??0)%3===2)dress='matron';
      if(agent.kind==='customer'&&Number(agent.variant??0)%3===1)dress='clerk';
      if(agent.kit)dress=agent.kit;
      const list=groups.get(dress)??[];list.push(agent);groups.set(dress,list);
    }
    const assigned=new Map<PopulationAgent,Study>(),available=new Map<Study,Batch>();
    const capacity=new Map<Study,number>();
    if(portraits)for(const [kind,agents] of groups){
      if(!choices[kind])continue;
      for(const agent of agents){
        const face=portraitFor(kind,phaseFor(agent));
        assigned.set(agent,face);
        capacity.set(face,(capacity.get(face)??0)+1);
      }
    }
    for(const face of studies){
      if(!capacity.has(face))continue;
      const heads=batch('face-'+face,true,this.material,capacity.get(face)!,portraits);
      heads.block=blockFor(face);
      available.set(face,heads);
      this.heads.push(heads);
      this.group.add(heads.mesh);
    }
    for(const [kind,agents] of groups){
      const paths=agents.map(itinerary);
      const separate=!!portraits&&!!choices[kind];
      const near=batch(kind,true,this.material,agents.length,portraits,separate);
      const far=this.camera&&kind!=='bird'?batch(kind,false,this.material,agents.length):undefined;
      const colors=agents.map((a,i)=>{
        const tint=new THREE.Color(...(a.tint??[1,1,1]));
        if(['citizen','child','customer','merchant','farmer','potter','porter','artisan','clerk','matron','seated','basket','carrier'].includes(kind))
          tint.multiply(dyes[(i+Number(a.variant||0))%dyes.length]??dyes[0]);
        return tint;
      });
      const motions=agents.map((a,i):Vec3=>[footprint[kind]||kind==='bird'?
        (a.offset+i*.618+(Number(a.variant)||0)%6*.413)*Math.PI*2:phaseFor(a),
        ...cadence(kind,a.speed,a.scale)]);
      const faces=separate?agents.map(a=>available.get(assigned.get(a)!)!):undefined;
      const task=agents.map(a=>movementCode(kind,a));
      const exchanges=agents.map(a=>encounters.get(a));
      this.group.add(near.mesh);
      if(far)this.group.add(far.mesh);
      this.actors.push({kind,near,far,agents,paths,colors,motions,task,exchanges,faces,covered:!!headwear(kind)});
    }
    const groundActors=data.agents.filter(agent=>agent.kind!=='bird').length;
    if(groundActors){
      const geometry=new THREE.CircleGeometry(1,10);geometry.rotateX(-Math.PI/2);
      const material=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec2 p;
          void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 p;
          void main(){gl_FragColor=vec4(.023,.016,.009,.52*pow(max(0.,1.-dot(p,p)),1.6));}`,
      });
      this.shadow=new THREE.InstancedMesh(geometry,material,groundActors);
      this.shadow.name='Population_contact_shadows';this.shadow.renderOrder=1;this.shadow.frustumCulled=false;
      this.shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.group.add(this.shadow);
    }
    if(data.chimneys?.length){
      this.smoke=hearths(data.chimneys,this.uniform,light?.fillTint);
      this.group.add(this.smoke);
    }
    this.scene.add(this.group);
    this.setQuality(quality);
  }

  setQuality(quality:'low'|'balanced'|'high'):void {
    if(this.smoke)this.smoke.visible=quality!=='low';
    this.density=quality==='low'?.5:1;
    this.nearLimitSq=(quality==='low'?26:quality==='balanced'?62:105)**2;
    this.farLimitSq=(quality==='low'?380:quality==='balanced'?850:1350)**2;
    this.update(0);
  }

  update(dt:number,moment?:number,playback?:number):void {
    // A photograph borrows a pose. A timed tour moves the live clock too.
    this.elapsed=playback??this.elapsed+Math.min(.1,Math.max(0,dt));
    this.uniform.value=moment??this.elapsed;
    if(this.camera){
      this.camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),
        this.camera.coordinateSystem,this.camera.reversedDepth);
    }
    let shadowIndex=0;
    const lamp=this.light?.handLamp.value;
    if(lamp)lamp.w=0;
    for(const head of this.heads)head.mesh.count=0;
    for(const actor of this.actors){
      actor.near.mesh.count=0;
      if(actor.far)actor.far.mesh.count=0;
      const ground=actor.kind!=='bird';
      const [across,along]=footprint[actor.kind]??walking;
      const count=Math.ceil(actor.agents.length*this.density);
      for(let i=0;i<actor.agents.length;i++){
        const agent=actor.agents[i],path=actor.paths[i];
        // Keep both sides of each exchange, also at reduced crowd density.
        if(i>=count&&!agent.group&&!agent.path.startsWith('play-'))continue;
        const distance=agent.offset*path.total+this.uniform.value*agent.speed;
        const position=this.scratch;
        const yaw=travel(path,distance,position,this.tangent,agent.yaw);
        const d2=this.camera?position.distanceToSquared(this.camera.position):0;
        if(this.camera){
          if(d2>this.farLimitSq)continue;
          this.bounds.center.copy(position);
          this.bounds.center.y+=ground?1:0;
          // The windlass extends across the shaft from the operator.
          // Keep the flame alive while its pool is still on screen.
          this.bounds.radius=(actor.kind==='waterer'?3.16:actor.kind==='pitcher'?7.6:
            actor.kind==='lampwright'?2.63:Math.max(1.4,along+.45))*agent.scale;
          if(!this.frustum.intersectsSphere(this.bounds))continue;
        }
        const batch=actor.far&&d2>this.nearLimitSq?actor.far:actor.near;
        const slot=batch.mesh.count++;
        const tint=actor.colors[i],gait=actor.motions[i];
        // The unit tangent follows the ramp, including on descent.
        const slope=this.tangent.y;
        batch.costume.setXYZW(slot,tint.r,tint.g,tint.b,slope);
        batch.gait.setXYZW(slot,gait[0],gait[1],gait[2],actor.task[i]);
        // Select the hat block from the actual portrait. Keep the same
        // block when that separate mesh disappears at street distance.
        batch.hatBlock.setX(slot,actor.covered?(actor.faces?.[i].block??1):0);
        const group=actor.exchanges[i];
        if(group)batch.attention.setXYZW(slot,...attend(group,this.uniform.value,this.reaction));
        else batch.attention.setXYZW(slot,0,0,0,0);
        this.dummy.position.copy(position);
        // Align both axles and all four hooves with the road. Walkers
        // stay upright, with only their ankles following the incline.
        const grade=slope?-Math.asin(slope):0;
        this.dummy.rotation.set(footprint[actor.kind]?grade:0,yaw,0,'YXZ');
        this.dummy.scale.setScalar(agent.scale);
        this.dummy.updateMatrix();
        batch.mesh.setMatrixAt(slot,this.dummy.matrix);
        if(lamp&&this.light&&actor.kind==='lampwright'){
          const t=this.uniform.value;
          const power=this.light.night.value?1:.5*this.light.dusk.value;
          const flame=wick(this.scratch,t,gait[0],group?this.reaction[2]:0).applyMatrix4(this.dummy.matrix);
          const flicker=1+.031*Math.sin(8.7*t)+.042*Math.sin(13.13*t+1.15*Math.sin(4.9*t));
          lamp.set(flame.x,flame.y,flame.z,power*flicker);
        }
        if(actor.faces&&batch===actor.near){
          const face=actor.faces[i],row=face.mesh.count++;
          face.mesh.setMatrixAt(row,this.dummy.matrix);
          face.gait.copyAt(row,batch.gait,slot);
          face.attention.copyAt(row,batch.attention,slot);
          face.hatBlock.copyAt(row,batch.hatBlock,slot);
          face.costume.copyAt(row,batch.costume,slot);
        }
        if(this.shadow&&ground&&d2<160*160){
          this.dummy.rotation.x=grade;
          this.dummy.position.y+=.031;
          this.dummy.scale.set(agent.scale*across,1,agent.scale*along);
          this.dummy.updateMatrix();this.shadow.setMatrixAt(shadowIndex++,this.dummy.matrix);
        }
      }
      commitBatch(actor.near);
      if(actor.far)commitBatch(actor.far);
    }
    for(const head of this.heads)commitBatch(head);
    if(this.shadow){
      this.shadow.count=shadowIndex;
      this.shadow.visible=shadowIndex>0;
      if(shadowIndex){
        this.shadow.instanceMatrix.clearUpdateRanges();
        this.shadow.instanceMatrix.addUpdateRange(0,shadowIndex*16);
        this.shadow.instanceMatrix.needsUpdate=true;
      }
    }
  }

  dispose():void {
    if(this.light)this.light.handLamp.value.w=0;
    this.scene.remove(this.group);
    this.material.dispose();
    if(this.smoke){
      this.smoke.dispose();this.smoke.geometry.dispose();this.smoke.material.dispose();
    }
    for(const batch of [...this.heads,...this.actors.flatMap(a=>[a.near,a.far])]){
      if(!batch)continue;
      batch.mesh.dispose();
      batch.mesh.geometry.dispose();
    }
    if(this.shadow){
      this.shadow.dispose();this.shadow.geometry.dispose();(this.shadow.material as THREE.Material).dispose();
    }
    this.group.clear();this.actors.length=0;this.heads.length=0;
  }
}
