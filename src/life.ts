import * as THREE from 'three';
import type { Vec3 } from './types';

interface PopulationPath { id: string; points: Vec3[]; closed: boolean }
interface PopulationAgent {
  kind: string; path: string; offset: number; speed: number; scale: number;
  tint: [number, number, number]; variant?: string | number; yaw?: number; lane?: number;
}
interface PopulationData { version: number; paths: PopulationPath[]; agents: PopulationAgent[] }
interface PreparedPath { points: THREE.Vector3[]; lengths: number[]; total: number; closed: boolean }
type RGB = [number, number, number];

const rgb=(hex:number):RGB=>{const c=new THREE.Color(hex);return [c.r,c.g,c.b];};
const shade=(c:RGB,f:number):RGB=>[c[0]*f,c[1]*f,c[2]*f];
const SKIN=rgb(0xc79a78),HAIR=rgb(0x3b2d22),STEEL=rgb(0xb4b8bb),SABLE=rgb(0x1d1e24),
  WOOD=rgb(0x6d5137),DARK_WOOD=rgb(0x3d2e20),SACK=rgb(0xb7a57c),STRAW=rgb(0xc9b06a),PALE=rgb(0xd8d1bf);
const cloth:Record<string,RGB>={
  citizen:rgb(0x9b805f),merchant:rgb(0xa8763f),customer:rgb(0x7f8f76),farmer:rgb(0x7d6e4c),
  child:rgb(0xb49770),guard:SABLE,soldier:rgb(0x5d7480),rider:rgb(0x4f5a4c),
};
const coat:Record<string,RGB>={
  horse:rgb(0x6b4a32),cow:rgb(0x7a583b),goat:rgb(0xb3a68d),dog:rgb(0x806447),bird:rgb(0x33383a),
};
// Contact-shadow half-extents (across, along) in metres at unit scale.
const footprint:Record<string,[number,number]>={
  rider:[.55,1.3],horse:[.55,1.3],cow:[.6,1.25],goat:[.3,.6],dog:[.28,.55],cart:[1.05,3.0],
};

function kitGeometry(kind: string): THREE.BufferGeometry {
  const positions: number[] = [], pivots: number[] = [], swings: number[] = [];
  const flaps: number[] = [], colors: number[] = [];
  const faces = [[4,5,6,4,6,7],[0,3,2,0,2,1],[1,2,6,1,6,5],
    [0,4,7,0,7,3],[3,7,6,3,6,2],[0,1,5,0,5,4]];
  // `swing` pitches a limb about its pivot; `flap` rolls a wing about it.
  const addBox=(x:number,y:number,z:number,w:number,h:number,d:number,color:RGB,
                pivot:[number,number,number]=[x,y,z],swing=0,flap=0)=>{
    const v=[[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],
      [x+w/2,y+h/2,z-d/2],[x-w/2,y+h/2,z-d/2],
      [x-w/2,y-h/2,z+d/2],[x+w/2,y-h/2,z+d/2],
      [x+w/2,y+h/2,z+d/2],[x-w/2,y+h/2,z+d/2]];
    for(const face of faces)for(const index of face){
      positions.push(...v[index]);pivots.push(...pivot);swings.push(swing);flaps.push(flap);colors.push(...color);
    }
  };
  const diagonal=(x:number,z:number)=>(x<0)===(z<0)?1:-1;
  // Every kit faces +Z and stands on Y=0.
  const addHorse=(z0:number,body:RGB)=>{
    const dark=shade(body,.45);
    addBox(0,1.12,z0,.56,.56,1.7,body);
    addBox(0,1.52,z0+.84,.3,.66,.42,body);
    addBox(0,1.8,z0+1.14,.26,.3,.56,body);
    addBox(0,1.66,z0+.63,.1,.52,.3,dark);
    for(const x of [-.2,.2])for(const z of [-.66,.66])
      addBox(x,.43,z0+z,.15,.86,.17,shade(body,.8),[x,.86,z0+z],diagonal(x,z));
    addBox(0,1.02,z0-.93,.13,.62,.15,dark,[0,1.32,z0-.88],.3);
  };
  const addPerson=(s:number)=>{
    const c=cloth[kind]??cloth.citizen,legs=shade(c,.6);
    addBox(0,1.12*s,0,.4*s,.66*s,.25*s,c);
    addBox(0,1.6*s,0,.25*s,.3*s,.26*s,SKIN);
    addBox(0,.7*s,0,.42*s,.2*s,.27*s,legs);
    for(const side of [-1,1]){
      addBox(side*.115*s,.4*s,0,.14*s,.8*s,.17*s,legs,[side*.115*s,.8*s,0],side);
      addBox(side*.275*s,1.14*s,0,.11*s,.56*s,.13*s,c,[side*.26*s,1.4*s,0],-side*.7);
      addBox(side*.275*s,.82*s,0,.1*s,.1*s,.11*s,SKIN,[side*.26*s,1.4*s,0],-side*.7);
    }
    if(kind==='guard'||kind==='soldier'){
      addBox(0,1.79*s,0,.3*s,.14*s,.31*s,STEEL);
      addBox(.36*s,1.2*s,.06*s,.045,2.4*s,.045,WOOD);
      addBox(.36*s,2.5*s,.06*s,.07,.22*s,.03,STEEL);
      if(kind==='guard'){
        addBox(0,1.93*s,0,.06*s,.16*s,.2*s,PALE);
        addBox(0,1.02*s,-.16*s,.44*s,.9*s,.05*s,SABLE);
        addBox(0,1.18*s,.13*s,.12*s,.2*s,.02,PALE);
      }
    }else if(kind==='merchant'){
      addBox(0,.42*s,0,.44*s,.84*s,.3*s,c);
      addBox(0,1.79*s,0,.34*s,.1*s,.34*s,rgb(0x6e2f2a));
    }else if(kind==='farmer'){
      addBox(0,1.77*s,0,.5*s,.04*s,.5*s,STRAW);
      addBox(0,1.83*s,0,.26*s,.1*s,.26*s,STRAW);
    }else{
      addBox(0,1.77*s,-.01*s,.27*s,.07*s,.28*s,HAIR);
    }
  };

  if(kind==='rider'){
    const c=cloth.rider;
    addHorse(0,coat.horse);
    addBox(0,1.83,-.08,.4,.66,.25,c);
    addBox(0,2.31,-.08,.25,.3,.26,SKIN);
    addBox(0,2.48,-.09,.27,.07,.28,HAIR);
    addBox(0,1.75,-.23,.44,.8,.05,shade(c,.7));
    for(const side of [-1,1]){
      addBox(side*.33,1.22,.04,.14,.62,.2,shade(c,.6));
      addBox(side*.26,1.82,.1,.11,.44,.13,c);
    }
  }else if(kind in cloth){
    addPerson(kind==='child'?.78:1);
  }else if(kind==='horse'){
    addHorse(0,coat.horse);
  }else if(kind==='cow'){
    const c=coat.cow;
    addBox(0,.98,0,.7,.66,1.8,c);
    addBox(0,1.2,-.15,.72,.24,.7,PALE);
    addBox(0,1.08,1.08,.4,.42,.5,c);
    addBox(0,.96,1.36,.3,.2,.14,PALE);
    for(const side of [-1,1])addBox(side*.26,1.34,1.0,.07,.16,.07,PALE);
    for(const x of [-.24,.24])for(const z of [-.66,.66])
      addBox(x,.33,z,.17,.66,.18,shade(c,.8),[x,.66,z],diagonal(x,z));
    addBox(0,.9,-.95,.07,.7,.07,shade(c,.5),[0,1.25,-.92],.3);
  }else if(kind==='goat'){
    const c=coat.goat;
    addBox(0,.62,0,.32,.34,.9,c);
    addBox(0,.84,.5,.2,.36,.2,c);
    addBox(0,1.0,.62,.18,.2,.3,c);
    for(const side of [-1,1])addBox(side*.06,1.16,.55,.04,.16,.04,HAIR);
    for(const x of [-.1,.1])for(const z of [-.32,.32])
      addBox(x,.23,z,.08,.46,.09,shade(c,.8),[x,.46,z],diagonal(x,z));
  }else if(kind==='dog'){
    const c=coat.dog;
    addBox(0,.46,0,.3,.3,.8,c);
    addBox(0,.62,.5,.24,.26,.32,c);
    addBox(0,.56,.7,.14,.12,.16,shade(c,.6));
    for(const x of [-.1,.1])for(const z of [-.28,.28])
      addBox(x,.17,z,.09,.34,.1,shade(c,.8),[x,.34,z],diagonal(x,z));
    addBox(0,.58,-.52,.07,.07,.34,c,[0,.58,-.38],.4);
  }else if(kind==='bird'){
    const c=coat.bird;
    addBox(0,0,0,.14,.12,.48,c);
    addBox(-.36,0,0,.6,.04,.34,c,[-.07,0,0],0,1);
    addBox(.36,0,0,.6,.04,.34,c,[.07,0,0],0,-1);
    addBox(0,0,-.32,.24,.04,.26,shade(c,.8));
  }else if(kind==='cart'){
    const cz=-1.5;
    addHorse(1.6,rgb(0x5a4433));
    addBox(0,.86,cz,1.5,.12,2.4,WOOD);
    for(const side of [-1,1]){
      addBox(side*.72,1.12,cz,.07,.44,2.4,WOOD);
      addBox(side*.5,.95,.55,.07,.07,2.1,DARK_WOOD);
      // Solid wheel: three overlapping slabs give a stepped octagonal disc.
      for(const [high,wide] of [[.44,1.04],[.8,.8],[1.04,.44]])
        addBox(side*.92,.52,cz,.08,high,wide,DARK_WOOD);
      addBox(side*.98,.52,cz,.06,.2,.2,PALE);
    }
    addBox(0,1.12,cz-1.17,1.5,.44,.07,WOOD);
    addBox(0,1.12,cz+1.17,1.5,.44,.07,WOOD);
    addBox(0,.52,cz,1.9,.09,.09,DARK_WOOD);
    addBox(-.2,1.2,cz-.3,.9,.5,1.3,SACK);
    addBox(.35,1.12,cz+.55,.5,.36,.6,shade(SACK,.85));
    addBox(0,1.62,cz+.95,.4,.6,.25,cloth.farmer);
    addBox(0,2.06,cz+.95,.25,.28,.26,SKIN);
    addBox(0,2.22,cz+.95,.46,.05,.46,STRAW);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('lifePivot',new THREE.Float32BufferAttribute(pivots,3));
  geometry.setAttribute('lifeSwing',new THREE.Float32BufferAttribute(swings,1));
  geometry.setAttribute('lifeFlap',new THREE.Float32BufferAttribute(flaps,1));
  geometry.computeVertexNormals();
  return geometry;
}

function animatedMaterial(kind:string, time:THREE.IUniform):THREE.MeshStandardMaterial {
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88,vertexColors:true});
  material.name=`Life_${kind}`;
  material.onBeforeCompile=shader=>{
    shader.uniforms.lifeTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute vec3 lifePivot;\nattribute float lifeSwing;\nattribute float lifeFlap;\nattribute float lifePhase;\nattribute float lifeGait;\nuniform float lifeTime;');
    // Standing figures (lifeGait 0) keep still; walkers swing limbs, birds flap.
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 lifeOffset=transformed-lifePivot;
      float lifeAngle=sin(lifeTime*7.0+lifePhase)*lifeSwing*.42*lifeGait;
      lifeOffset=vec3(lifeOffset.x,lifeOffset.y*cos(lifeAngle)-lifeOffset.z*sin(lifeAngle),
        lifeOffset.y*sin(lifeAngle)+lifeOffset.z*cos(lifeAngle));
      float lifeRoll=sin(lifeTime*9.0+lifePhase)*lifeFlap*.6*lifeGait;
      transformed=lifePivot+vec3(lifeOffset.x*cos(lifeRoll)-lifeOffset.y*sin(lifeRoll),
        lifeOffset.x*sin(lifeRoll)+lifeOffset.y*cos(lifeRoll),lifeOffset.z);`);
  };
  material.customProgramCacheKey=()=>'life-v2';
  return material;
}

interface ActorGroup { kind:string; mesh:THREE.InstancedMesh; agents:PopulationAgent[]; paths:PreparedPath[] }

export class LifeSystem {
  private readonly group=new THREE.Group();
  private readonly uniform={value:0};
  private readonly paths=new Map<string,PreparedPath>();
  private readonly actors:ActorGroup[]=[];
  private readonly shadow?:THREE.InstancedMesh;
  private readonly dummy=new THREE.Object3D();
  private readonly scratch=new THREE.Vector3();
  private readonly tangent=new THREE.Vector3();
  private density=1;
  private elapsed=0;

  constructor(private readonly scene:THREE.Scene,data:PopulationData,quality:'low'|'balanced'|'high'){
    if(data.version!==1||!Array.isArray(data.paths)||!Array.isArray(data.agents))
      throw new Error('The population layout is invalid.');
    for(const item of data.paths){
      if(!item.id||!Array.isArray(item.points)||!item.points.length||
        item.points.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))
        throw new Error('A population path has invalid coordinates.');
      const points=item.points.map(p=>new THREE.Vector3(...p));
      const lengths=[0];
      for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
      const total=lengths[lengths.length-1]+(item.closed&&points.length>1?points[0].distanceTo(points[points.length-1]):0);
      this.paths.set(item.id,{points,lengths,total,closed:item.closed});
    }
    const groups=new Map<string,PopulationAgent[]>();
    for(const agent of data.agents){
      if(!this.paths.has(agent.path)||!Number.isFinite(agent.offset)||!Number.isFinite(agent.speed)||!Number.isFinite(agent.scale)||
        (agent.lane!==undefined&&!Number.isFinite(agent.lane))||(agent.yaw!==undefined&&!Number.isFinite(agent.yaw)))
        throw new Error('A population actor has an invalid path or transform.');
      const list=groups.get(agent.kind)??[];list.push(agent);groups.set(agent.kind,list);
    }
    for(const [kind,agents] of groups){
      const paths=agents.map(agent=>this.paths.get(agent.path)!);
      const geometry=kitGeometry(kind);
      geometry.setAttribute('lifePhase',new THREE.InstancedBufferAttribute(
        Float32Array.from(agents,(a,i)=>(a.offset+i*.618)*Math.PI*2),1));
      geometry.setAttribute('lifeGait',new THREE.InstancedBufferAttribute(
        Float32Array.from(agents,a=>a.speed>0?1:0),1));
      const mesh=new THREE.InstancedMesh(geometry,animatedMaterial(kind,this.uniform),agents.length);
      mesh.name=`Population_${kind}`;mesh.castShadow=false;mesh.receiveShadow=false;
      // Instances range across the whole scene, far beyond the kit's own bounds.
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for(let i=0;i<agents.length;i++){
        const tint=agents[i].tint??[1,1,1];
        mesh.setColorAt(i,new THREE.Color(tint[0],tint[1],tint[2]));
      }
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      this.group.add(mesh);this.actors.push({kind,mesh,agents,paths});
    }
    const groundActors=data.agents.filter(agent=>agent.kind!=='bird').length;
    if(groundActors){
      const geometry=new THREE.CircleGeometry(1,10);geometry.rotateX(-Math.PI/2);
      const material=new THREE.MeshBasicMaterial({color:0x201c15,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
      this.shadow=new THREE.InstancedMesh(geometry,material,groundActors);
      this.shadow.name='Population_contact_shadows';this.shadow.renderOrder=1;this.shadow.frustumCulled=false;
      this.shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.group.add(this.shadow);
    }
    this.scene.add(this.group);
    this.setQuality(quality);
    this.update(0,0);
  }

  setQuality(quality:'low'|'balanced'|'high'):void {
    this.density=quality==='low'?.5:1;
    for(const actor of this.actors)actor.mesh.count=Math.ceil(actor.agents.length*this.density);
  }

  private sample(path:PreparedPath,distance:number):[THREE.Vector3,THREE.Vector3]{
    const points=path.points;
    if(points.length===1||path.total<1e-5)return [this.scratch.copy(points[0]),this.tangent.set(0,0,0)];
    if(path.closed)distance=((distance%path.total)+path.total)%path.total;
    else distance=THREE.MathUtils.clamp(distance,0,path.total);
    let index:number,start:number,end:number,next:THREE.Vector3;
    if(path.closed&&distance>=path.lengths[points.length-1]){
      index=points.length-1;start=path.lengths[index];end=path.total;next=points[0];
    }else{
      let lo=0,hi=path.lengths.length-1;
      while(lo<hi){const mid=(lo+hi)>>1;if(path.lengths[mid]<distance)lo=mid+1;else hi=mid;}
      index=Math.max(0,Math.min(points.length-2,lo-1));
      start=path.lengths[index];end=path.lengths[index+1];next=points[index+1];
    }
    const t=end>start?(distance-start)/(end-start):0;
    const point=this.scratch.copy(points[index]).lerp(next,t);
    return [point,this.tangent.subVectors(next,points[index]).normalize()];
  }

  update(time:number,dt:number):void {
    this.elapsed+=Math.min(.05,Math.max(0,dt));this.uniform.value=time;
    let shadowIndex=0;
    for(const actor of this.actors){
      const ground=actor.kind!=='bird';
      const [across,along]=footprint[actor.kind]??[.34,.34];
      for(let i=0;i<actor.mesh.count;i++){
        const agent=actor.agents[i],path=actor.paths[i];
        const [position,direction]=this.sample(path,agent.offset*path.total+this.elapsed*agent.speed);
        const flat=Math.hypot(direction.x,direction.z);
        const yaw=flat>.001?Math.atan2(direction.x,direction.z):(agent.yaw??0);
        if(agent.lane&&flat>.001){
          // Keep to the right of the route, so opposing flows pass each other.
          position.x-=direction.z/flat*agent.lane;position.z+=direction.x/flat*agent.lane;
        }
        this.dummy.position.copy(position);this.dummy.rotation.set(0,yaw,0);
        this.dummy.scale.setScalar(agent.scale);this.dummy.updateMatrix();actor.mesh.setMatrixAt(i,this.dummy.matrix);
        if(this.shadow&&ground){
          this.dummy.position.y+=.035;this.dummy.scale.set(agent.scale*across,1,agent.scale*along);
          this.dummy.updateMatrix();this.shadow.setMatrixAt(shadowIndex++,this.dummy.matrix);
        }
      }
      actor.mesh.instanceMatrix.needsUpdate=true;
    }
    if(this.shadow){this.shadow.count=shadowIndex;this.shadow.instanceMatrix.needsUpdate=true;}
  }

  dispose():void {
    this.scene.remove(this.group);
    for(const actor of this.actors){actor.mesh.geometry.dispose();(actor.mesh.material as THREE.Material).dispose();}
    if(this.shadow){this.shadow.geometry.dispose();(this.shadow.material as THREE.Material).dispose();}
    this.group.clear();this.paths.clear();this.actors.length=0;
  }
}
