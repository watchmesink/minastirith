import * as THREE from 'three';
import { hearths } from './hearths';
import { figure } from './figures';
import type { Vec3 } from './types';

interface PopulationPath { id: string; points: Vec3[]; closed: boolean }
interface PopulationAgent {
  kind: string; path: string; offset: number; speed: number; scale: number;
  tint: [number, number, number]; variant?: string | number; yaw?: number; lane?: number;
}
interface PopulationData { version: number; paths: PopulationPath[]; agents: PopulationAgent[]; chimneys?:Vec3[] }
interface PreparedPath { points: THREE.Vector3[]; lengths: number[]; total: number; closed: boolean }
const dyes=[0xd4bbb1,0xc69075,0x8097ae,0x928762,0x5f8e98,0xb6776b,0xb6aea7,0x667469]
  .map(c=>new THREE.Color(c).multiplyScalar(1.65));
const walking:[number,number]=[.34,.4];
const footprint:Record<string,[number,number]>={
  rider:[.55,1.3],horse:[.55,1.3],cow:[.6,1.25],goat:[.3,.6],dog:[.28,.55],cart:[1.05,3.0],
};

function animatedMaterial(time:THREE.IUniform):THREE.MeshStandardMaterial {
  const material=new THREE.MeshStandardMaterial({roughness:.79,vertexColors:true});
  material.name='Life';
  material.onBeforeCompile=shader=>{
    shader.uniforms.lifeTime=time;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute vec4 joint;
        attribute vec4 pigment;
        attribute vec3 costume;
        attribute vec4 gait;
        uniform float lifeTime;
        mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }`)
      .replace('#include <color_vertex>',`
        float variation=fract(gait.x*1.721);
        vColor=pigment.rgb;
        if(pigment.w==1.) vColor*=costume;
        if(pigment.w==2.) vColor*=mix(vec3(.48,.35,.29),vec3(1.18,1.14,1.12),variation);
        if(pigment.w==3.) vColor*=mix(vec3(.54,.51,.5),vec3(5.2,5.3,4.9),variation*variation*variation);
      `)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float part=abs(joint.w);
        float side=sign(joint.w);
        float phase=lifeTime*gait.y+gait.x;
        float idle=lifeTime*1.72+gait.x;
        float stride=sin(phase)*gait.z;
        float pitch=0.;
        float yaw=0.;
        float roll=0.;
        float knee=0.;
        float bob=0.;
        vec3 local=position-joint.xyz;
        if(part==1. || part==6.) {
          // Hip, then knee. The sole lifts on the recovery half of a step.
          pitch=side*stride*(part==1.?.37:.32);
          float lift=max(0.,-side*cos(phase))*gait.z;
          knee=lift*(part==1.?.56:.4);
          if(local.y < -joint.y*.48) {
            local.y+=joint.y*.48;
            local.yz=turn(knee)*local.yz;
            local.y-=joint.y*.48;
            objectNormal.yz=turn(knee)*objectNormal.yz;
          }
          pitch-=knee*.42;
          bob=-.05*stride*stride;
        }else if(part==2. || part==9. || part==10.) {
          pitch=-side*stride*.265+.025*sin(idle);
          float reach=smoothstep(.22,.96,sin(idle*.77+side+gait.x*.27));
          float bend=-.13-.09*stride*side;
          if(gait.z==0.) {
            if(gait.w==2.) {
              pitch=.087*sin(idle*1.29+side);
              roll=.07*cos(idle*1.83+side);
            } else if(gait.w==1.) {
              pitch=-.16-.58*reach;
              bend=-.38-.61*reach;
              yaw=-side*.33*reach;
            } else if(gait.w==3.) {
              pitch=-.09-.25*reach;
              bend=-.19-1.08*reach;
              yaw=-side*.51*reach;
            } else pitch=-.16*reach;
          }
          if(part==10.){
            vec2 elbow=vec2(-.268,.062);
            local.yz=elbow+turn(bend)*(local.yz-elbow);
            objectNormal.yz=turn(bend)*objectNormal.yz;
          }
        }else if(part==3.) {
          local.x*=.93+.18*fract(gait.x*1.721);
          local.y*=.96+.08*fract(gait.x*.75);
          yaw=sin(idle*.56)*.21;
          pitch=.046*sin(idle*1.17)+(gait.w==2.?.22:0.);
        }else if(part==4.) {
          pitch=lifeTime*gait.w/.55;
        }else if(part==5.) {
          roll=side*.58*sin(lifeTime*8.6+gait.x);
        }else if(part==8.) {
          roll=sin(idle)*.19;
        }
        if(part==2. || part==3. || part==7. || part==9. || part==10.) bob=.006*sin(idle)-.039*stride*stride;
        mat2 rx=turn(pitch), ry=turn(yaw), rz=turn(roll);
        local.yz=rx*local.yz; local.xz=ry*local.xz; local.xy=rz*local.xy;
        objectNormal.yz=rx*objectNormal.yz; objectNormal.xz=ry*objectNormal.xz; objectNormal.xy=rz*objectNormal.xy;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=joint.xyz+local+vec3(0.,bob,0.);');
  };
  material.customProgramCacheKey=()=>'life-joints-v3';
  return material;
}

interface Batch {
  mesh:THREE.InstancedMesh;
  costume:THREE.InstancedBufferAttribute;
  gait:THREE.InstancedBufferAttribute;
}
interface ActorGroup {
  kind:string; near:Batch; far?:Batch; agents:PopulationAgent[]; paths:PreparedPath[];
  colors:THREE.Color[]; motions:Vec3[]; task:number[];
}

function batch(kind:string, detail:boolean, material:THREE.Material, capacity:number):Batch{
  const geometry=figure(kind,detail);
  const buffer=(n:number)=>new THREE.InstancedBufferAttribute(new Float32Array(capacity*n),n)
    .setUsage(THREE.DynamicDrawUsage);
  const costume=buffer(3), gait=buffer(4);
  geometry.setAttribute('costume',costume);
  geometry.setAttribute('gait',gait);
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.name='Population_'+kind+(detail?'':'_distant');
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return {mesh,costume,gait};
}

function commitBatch(batch:Batch):void{
  const mesh=batch.mesh;
  mesh.visible=mesh.count>0;
  if(!mesh.visible)return;
  for(const attr of [mesh.instanceMatrix,batch.gait,batch.costume]){
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,mesh.count*attr.itemSize);
    attr.needsUpdate=true;
  }
}

export class LifeSystem {
  private readonly group=new THREE.Group();
  private readonly uniform={value:0};
  private readonly paths=new Map<string,PreparedPath>();
  private readonly actors:ActorGroup[]=[];
  private readonly smoke?:ReturnType<typeof hearths>;
  private readonly shadow?:THREE.InstancedMesh;
  private readonly dummy=new THREE.Object3D();
  private readonly scratch=new THREE.Vector3();
  private readonly tangent=new THREE.Vector3();
  private readonly material=animatedMaterial(this.uniform);
  private readonly frustum=new THREE.Frustum();
  private readonly matrix=new THREE.Matrix4();
  private readonly bounds=new THREE.Sphere();
  private nearLimitSq=0;
  private farLimitSq=0;
  private density=1;
  private elapsed=0;

  constructor(private readonly scene:THREE.Scene,data:PopulationData,quality:'low'|'balanced'|'high',private camera?:THREE.PerspectiveCamera){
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
      const near=batch(kind,true,this.material,agents.length);
      const far=this.camera&&kind!=='bird'?batch(kind,false,this.material,agents.length):undefined;
      const colors=agents.map((a,i)=>{
        const tint=new THREE.Color(...(a.tint??[1,1,1]));
        if(['citizen','child','customer','merchant','farmer','potter'].includes(kind))
          tint.multiply(dyes[(i+Number(a.variant||0))%dyes.length]??dyes[0]);
        return tint;
      });
      const motions=agents.map((a,i):Vec3=>[(a.offset+i*.618)*Math.PI*2,
        (a.speed/a.scale)*4.46,Math.min(1,a.speed*1.8)]);
      const task=agents.map(a=>kind==='cart'?a.speed:kind==='potter'?2:
        a.path.startsWith('fountain-')?3:['customer','merchant'].includes(kind)?1:0);
      this.group.add(near.mesh);
      if(far)this.group.add(far.mesh);
      this.actors.push({kind,near,far,agents,paths,colors,motions,task});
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
      this.smoke=hearths(data.chimneys,this.uniform);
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
    this.update(0,0);
  }

  private sample(path:PreparedPath,distance:number):void{
    const points=path.points;
    if(points.length===1||path.total<1e-5){ this.scratch.copy(points[0]); this.tangent.set(0,0,0); return; }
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
    this.scratch.copy(points[index]).lerp(next,t);
    this.tangent.subVectors(next,points[index]).normalize();
  }

  update(_time:number,dt:number):void {
    this.elapsed+=Math.min(.1,Math.max(0,dt));
    this.uniform.value=this.elapsed;
    if(this.camera){
      this.camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse));
    }
    let shadowIndex=0;
    for(const actor of this.actors){
      actor.near.mesh.count=0;
      if(actor.far)actor.far.mesh.count=0;
      const ground=actor.kind!=='bird';
      const [across,along]=footprint[actor.kind]??walking;
      const count=Math.ceil(actor.agents.length*this.density);
      for(let i=0;i<count;i++){
        const agent=actor.agents[i],path=actor.paths[i];
        const distance=agent.offset*path.total+this.elapsed*agent.speed;
        this.sample(path,distance);
        const position=this.scratch,direction=this.tangent;
        const flat=Math.hypot(direction.x,direction.z);
        let yaw=flat>.001?Math.atan2(direction.x,direction.z):(agent.yaw??0);
        if(agent.lane&&flat>.001){
          // Round the ends of two-way routes instead of teleporting across lanes.
          const phase=distance%path.total;
          const turn=phase<path.total*.25||phase>path.total*.75 ? Math.min(phase,path.total-phase)
            : Math.abs(phase-path.total*.5);
          const fraction=Math.min(1,turn/Math.max(.7,agent.lane));
          const lane=agent.lane*Math.sin(fraction*Math.PI*.5);
          position.x-=direction.z/flat*lane;position.z+=direction.x/flat*lane;
          yaw-=(phase%(.5*path.total)<path.total*.25 ? 1 : -1)*(1-fraction)*Math.PI*.5;
        }
        const d2=this.camera?position.distanceToSquared(this.camera.position):0;
        if(this.camera){
          if(d2>this.farLimitSq)continue;
          this.bounds.center.copy(position);
          this.bounds.center.y+=ground?1:0;
          this.bounds.radius=Math.max(1.4,along+.45)*agent.scale;
          if(!this.frustum.intersectsSphere(this.bounds))continue;
        }
        const batch=actor.far&&d2>this.nearLimitSq?actor.far:actor.near;
        const slot=batch.mesh.count++;
        const tint=actor.colors[i],gait=actor.motions[i];
        batch.costume.setXYZ(slot,tint.r,tint.g,tint.b);
        batch.gait.setXYZW(slot,gait[0],gait[1],gait[2],actor.task[i]);
        this.dummy.position.copy(position);
        this.dummy.rotation.set(0,yaw,0);
        this.dummy.scale.setScalar(agent.scale);
        this.dummy.updateMatrix();
        batch.mesh.setMatrixAt(slot,this.dummy.matrix);
        if(this.shadow&&ground&&d2<160*160){
          this.dummy.position.y+=.031;
          this.dummy.scale.set(agent.scale*across,1,agent.scale*along);
          this.dummy.updateMatrix();this.shadow.setMatrixAt(shadowIndex++,this.dummy.matrix);
        }
      }
      commitBatch(actor.near);
      if(actor.far)commitBatch(actor.far);
    }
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
    this.scene.remove(this.group);
    this.material.dispose();
    if(this.smoke){
      this.smoke.dispose();this.smoke.geometry.dispose();this.smoke.material.dispose();
    }
    for(const actor of this.actors)for(const batch of [actor.near,actor.far]){
      if(!batch)continue;
      batch.mesh.dispose();
      batch.mesh.geometry.dispose();
    }
    if(this.shadow){
      this.shadow.dispose();this.shadow.geometry.dispose();(this.shadow.material as THREE.Material).dispose();
    }
    this.group.clear();this.paths.clear();this.actors.length=0;
  }
}
