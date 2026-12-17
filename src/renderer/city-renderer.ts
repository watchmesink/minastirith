import * as THREE from 'three';
import type { Atmosphere } from '../atmosphere';
import type { Quality, Vec3 } from '../types';
import { StreetOcclusion } from '../occlusion';
import { FountainSpray } from './springs';
import { CrowdShadow } from './crowd';
import { Lens } from './lens';
import { MotionJitter } from './motion-jitter';
import { WindowReflections } from './glass';
import type { CollisionWorld } from '../collision';
import { StreetVisibility } from './hill';
import { MarketProbe } from './workshop';
import { HallProbe } from './hall';
import { CloudShade, cloudSampling } from './clouds';
import { RoofHorizon, StreetShadow, ValleyShadow, PlanarReflection } from './secondary';
import { depthGLSL } from './depth';
import { lightUniforms } from './radiance';
import { ScreenPass, surface } from './pass';
import { primeFlight } from './preflight';
import airPathGLSL from './atmospheric-path.glsl?raw';
import resolveGLSL from './resolve.glsl?raw';

function radicalInverse(k:number,base:number):number {
  let value=0;
  for(let scale=1/base;k>0;scale/=base,k=Math.floor(k/base))value+=(k%base)*scale;
  return value;
}
export const jitter=Array.from({length:16},(_,i)=>[radicalInverse(i+1,2)-.5,radicalInverse(i+1,3)-.5]);

/** Use hysteresis so the last few damping steps don't churn render targets.
 * Motion thresholds are measured in projected pixels and metres. */
export class CameraMotion {
  private last=new THREE.Matrix4();
  private lastFov=0;
  private settle=0;
  update(camera:THREE.PerspectiveCamera,now:number):boolean {
    const a=this.last.elements,b=camera.matrixWorld.elements;
    const moved=Math.hypot(a[12]-b[12],a[13]-b[13],a[14]-b[14]);
    const turn=Math.hypot(a[8]-b[8],a[9]-b[9],a[10]-b[10]);
    const fov=camera.getEffectiveFOV();
    if(moved>.003||turn*camera.zoom>.000015||Math.abs(this.lastFov-fov)>.0005){
      this.last.copy(camera.matrixWorld);
      this.lastFov=fov;
      this.settle=now+145;
    }
    return now<this.settle;
  }
}

/** Reduce only the moving image when a run of slow frames indicates
 * sustained pressure. Ignore a single asset upload or hidden-tab pause.
 * Use a slow recovery to keep small frame-time changes from resizing the
 * world and the depth target repeatedly at a resolution boundary.
 */
export class MotionBudget {
  private last=0;
  private frames=0;
  private cost=0;
  private clear=0;
  private lastMove=0;
  level=0;
  private resetWindow():void {this.cost=this.frames=0;}
  reset():void {
    this.last=this.lastMove=this.level=this.clear=0;
    this.resetWindow();
  }
  scale(quality:Quality,pixels=0):number {
    const full=quality==='high'?.88:quality==='low'?.72:.76;
    const scale=full*(this.level===0?1:this.level===1?.86:.72);
    // On the busiest step, budget roughly a 720p eye for a large
    // Balanced window. Keep a floor on ultrawide and UHD displays.
    if(this.level!==2||quality!=='balanced'||pixels<=0)return scale;
    return Math.min(scale,Math.max(.45,Math.sqrt(1280*720/pixels)));
  }
  update(now:number,moving:boolean):boolean{
    const was=this.level,dt=now-this.last;
    if(!moving||dt<=0||dt>180||this.last===0){
      this.clear=0;this.resetWindow();
      if(now-this.lastMove>3200)this.level=0;
    }else{
      this.frames++;
      // Charge at most two missed vblanks to a frame, even if it
      // included an unusually long compile or scene change.
      this.cost+=Math.min(2,Math.max(0,(dt-18)/14));
      if(this.frames===24){
        if(this.cost>=5){
          this.level=Math.min(2,this.level+1);
          this.clear=0;
        }else if(this.cost<1.6){
          if(++this.clear===5){
            this.level=Math.max(0,this.level-1);this.clear=0;
          }
        }else this.clear=0;
        this.resetWindow();
      }
    }
    if(moving)this.lastMove=now;
    this.last=moving?now:0;
    return was!==this.level;
  }
}

/** Own the complete frame graph, from shadow projections to the display.
 * Three handles GL objects, glTF geometry, material variants and draw sorting.
 * Stationary accumulation and motion reprojection share two HDR buffers. */
export class CityRenderer {
  readonly ao:StreetOcclusion;
  private quality:Quality='balanced';
  readonly visibility=new StreetVisibility();
  private motion=new CameraMotion();
  private budget=new MotionBudget();
  private sequence=new MotionJitter();
  trackingDistance=0;
  private local=new StreetShadow();
  private crowd=new CrowdShadow();
  private roofs=new RoofHorizon();
  private valley=new ValleyShadow();
  private clouds:CloudShade;
  onReflection?:(camera:THREE.Camera,index:number)=>void;
  private windows:WindowReflections;
  private mirror:PlanarReflection;
  private hall:HallProbe;
  readonly market:MarketProbe;
  private lens:Lens;
  private spray?:FountainSpray;
  private world:THREE.WebGLRenderTarget;
  private travel:THREE.WebGLRenderTarget;
  private resolved:THREE.WebGLRenderTarget[];
  private resolve:ScreenPass;
  private lit:THREE.WebGLRenderTarget;
  private shadeFlight:ScreenPass;
  private accumulate:ScreenPass;
  private current=0;
  private photograph=0;
  private revision=-1;
  private movingFrames=0;
  private lastProjection=new THREE.Matrix4();
  private width=1;
  private height=1;
  private hdr:boolean;
  moving=true;
  samples=0;
  adaptive=true;
  optics=true;
  exposure=1;
  subject?:Vec3;
  private uniforms={
    frame:{value:null as THREE.Texture|null},history:{value:null as THREE.Texture|null},
    depthMap:{value:null as THREE.DepthTexture|null},visibility:{value:null as THREE.Texture|null},
    cameraWorld:{value:new THREE.Matrix4()},clipRange:{value:new THREE.Vector2(.1,24)},
    tanFov:{value:new THREE.Vector2(.404,.404)},pixel:{value:new THREE.Vector2(1/8,1/8)},
    previousClip:{value:new THREE.Matrix4()},offsetUV:{value:new THREE.Vector2()},reproject:{value:false},
    still:{value:false},ambient:{value:true},hasHistory:{value:false},historyBlend:{value:0},reconstruction:{value:0},
  };

  constructor(private device:THREE.WebGLRenderer,private scene:THREE.Scene,private camera:THREE.PerspectiveCamera,
              private air:Atmosphere,private final:boolean,blockers?:Pick<CollisionWorld,'occluded'>){
    this.hdr=device.extensions.has('EXT_color_buffer_float')||device.extensions.has('EXT_color_buffer_half_float');
    const type=this.hdr?THREE.HalfFloatType:THREE.UnsignedByteType;
    const depth=camera.reversedDepth?THREE.FloatType:THREE.UnsignedIntType;
    this.world=surface('Stationary world',type,true,depth);
    this.travel=surface('Motion world',type,true,depth);
    this.resolved=[surface('Current exposure',type),surface('Previous exposure',type)];
    this.ao=new StreetOcclusion(camera);
    this.mirror=new PlanarReflection(type);
    this.windows=new WindowReflections(type,blockers);
    this.hall=new HallProbe(type);
    this.market=new MarketProbe(type,scene,air.light);
    this.lens=new Lens(type,air.light);
    this.clouds=new CloudShade(air.light);
    if(final)this.spray=new FountainSpray(scene,air.light);
    const source=depthGLSL+lightUniforms+cloudSampling+airPathGLSL+resolveGLSL;
    const uniforms={
      cloudMap:air.light.cloudMap,cloudStrength:air.light.cloudStrength,
      ...this.uniforms,...this.crowd.uniforms,...air.light.lightUniforms,
      hallLit:air.light.hallLit,woodland:air.light.woodland,
    };
    this.resolve=new ScreenPass('Aerial perspective and temporal resolve',source,uniforms);
    this.lit=surface('Illuminated moving samples',type);
    this.shadeFlight=new ScreenPass('Flight atmosphere and occlusion','#define SHADE_FLIGHT\n'+source,uniforms);
    this.accumulate=new ScreenPass('Flight reconstruction','#define SHADED_INPUT\n'+source,{
      ...uniforms,frame:{value:this.lit.texture},
    });
  }
  setQuality(quality:Quality):void {
    this.quality=quality;
    this.ao.configure(quality,this.final&&this.hdr);
    this.air.setQuality(quality);
    this.resize(this.width,this.height);
  }
  resize(width:number,height:number):void {
    this.width=width;this.height=height;
    this.budget.reset();
    const scale=this.budget.scale(this.quality);
    this.world.setSize(width,height);
    if(!this.hdr||this.quality==='low')this.lit.setSize(1,1);
    this.travel.setSize(Math.ceil(width*scale),Math.ceil(height*scale));
    this.resolved.forEach(t=>t.setSize(width,height));
    this.windows.invalidate();this.mirror.invalidate();this.samples=this.movingFrames=0;
  }
  /** Capture-only render target. Interactive flight allocates no plate. */
  openShutter(samples:number):void{
    if(!this.hdr)throw Error('The offline shutter requires a half-float colour buffer');
    this.lens.openShutter(samples);
  }
  get targetSamples():number{return this.quality==='low'||!this.hdr?1:this.quality==='high'?16:8;}
  get sampleCount():number{
    // A light switch can happen between frames. The last exposure still
    // belongs to the previous sky until render() starts a new accumulation.
    if(this.moving||this.revision!==this.air.revision)return 0;
    return Math.min(this.targetSamples,this.samples||1);
  }
  async warmUp(root:THREE.Object3D=this.scene):Promise<void>{
    // Compile the offscreen linear variants that the eye actually draws.
    const previous=this.device.getRenderTarget();
    let pending:Promise<unknown>;
    try {
      this.device.setRenderTarget(this.world);
      pending=this.device.compileAsync(root,this.camera,this.scene);
    } finally { this.device.setRenderTarget(previous); }
    await pending;
  }
  prime(fittings:THREE.Object3D,ground?:THREE.Group,contact?:THREE.InstancedMesh):void{
    const passes=this.targetSamples>1?[this.resolve,this.shadeFlight,this.accumulate]:[this.resolve];
    primeFlight(this.device,this.world,fittings,ground,contact,this.spray?.sample,this.local,passes);
  }
  get renderSize():[number,number] {
    const target=this.moving&&this.adaptive?this.travel:this.world;
    return [target.width,target.height];
  }
  render(now:number,actorTime?:number,dissolve=-1,photograph=0):void {
    const {device,scene,camera,air,quality,uniforms:u}=this;
    camera.updateMatrixWorld();
    this.moving=this.motion.update(camera,now);
    if(!this.moving)air.settleDistricts();
    if(photograph!==this.photograph){
      // A plate never inherits a moving silhouette or a reflection from
      // the live view. Clear its history again when animation resumes.
      this.photograph=photograph;
      this.samples=this.movingFrames=0;
      this.windows.invalidate();this.mirror.invalidate();
    }
    u.still.value=photograph!==0&&!this.moving;
    if(this.budget.update(now,this.moving&&this.adaptive)){
      const scale=this.budget.scale(quality,this.width*this.height);
      this.travel.setSize(Math.ceil(this.width*scale),Math.ceil(this.height*scale));
      // History is stored at display resolution, so it continues to
      // reproject across a change of the internal sampling lattice.
    }
    if(!this.moving||air.revision!==this.revision)this.movingFrames=0;
    if(this.moving||air.revision!==this.revision)this.samples=0;
    this.revision=air.revision;
    const world=this.moving&&this.adaptive?this.travel:this.world;
    const count=this.targetSamples;
    const useHistory=count>1;
    const traveling=this.moving&&useHistory;
    const sampleIndex=traveling?this.movingFrames:this.samples;
    air.light.canopyPhase.value=.5;
    air.light.eyeTexel.value=0;
    air.light.valleyOffset.value.set(0,0);
    if(this.final){
      this.clouds.render(device,quality!=='low');
      this.roofs.render(device,scene,air,quality,useHistory?radicalInverse(this.samples%count,2):0);
      this.valley.render(device,scene,air,quality);
      this.local.render(device,scene,camera,air,quality,this.moving);
      this.crowd.render(device,scene,camera,air.light.sunDirection.value,quality,actorTime);
      this.spray?.update(camera,quality,world.height);
      // A chamber-only pass sees fewer casters than the eye. Preserve
      // outstanding updates of the sun's full city shadow projection.
      const pending=air.sun.shadow.needsUpdate;
      this.hall.render(device,scene,camera,air,quality);
      this.market.render(device,scene,camera,air,quality,this.moving);
      this.mirror.render(device,scene,camera,air,quality,this.moving,now,this.onReflection);
      // Fill all visible panes before the first sample of the plate.
      const panes=u.still.value&&!this.samples?3:1;
      for(let i=0;i<panes;i++)
        this.windows.render(device,scene,camera,air,quality,this.moving,now,this.onReflection);
      if(pending&&air.light.hallLit.value)air.sun.shadow.needsUpdate=true;
    }
    air.light.canopyPhase.value=useHistory?radicalInverse(sampleIndex%count,2):.5;
    if(useHistory){
      // De-correlate the shadow footprint and the subpixel position
      // of the eye. Keep the static sky and mirror passes unjittered.
      const [u,v]=jitter[(sampleIndex*5+3)%count];
      air.light.valleyOffset.value.set(v,u).multiplyScalar(this.moving?.893:1.36);
    }
    const m=camera.projectionMatrix.elements;
    air.light.eyeTexel.value=2/(world.height*m[5]);
    const dx=m[8],dy=m[9];
    // Compose in double precision, before jittering the projection.
    u.previousClip.value.multiplyMatrices(this.lastProjection,camera.matrixWorld);
    const native=jitter[sampleIndex%count];
    const reconstruct=traveling&&world===this.travel;
    u.reconstruction.value=reconstruct?Math.min(1,3.6*(1-world.width/this.width)):0;
    const offset=reconstruct?this.sequence.sample(sampleIndex,count,native,u.previousClip.value,
      world.width,world.height,this.trackingDistance):native;
    // Only the eye is jittered. Always restore the public camera before
    // raycasts, HTML landmark placement or the next navigation update.
    if(useHistory){
      m[8]+=2*offset[0]/world.width;m[9]+=2*offset[1]/world.height;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    try {
      // Three also uses the eye's layer mask to select sun casters.
      // Keep every layer when the entire city's shadow is due to update.
      if(!air.sun.shadow.needsUpdate)this.visibility.begin(camera);
      device.setRenderTarget(world);
      device.render(scene,camera);
    } finally {
      this.visibility.end();
      if(useHistory){
        m[8]=dx;m[9]=dy;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
    }
    if(this.ao.enabled){
      this.ao.setSize(world.width,world.height);
      this.ao.render(device,world,air.sun,this.moving,useHistory?offset[0]:0,air.light);
    }
    const previous=this.resolved[this.current];
    if(useHistory)this.current=1-this.current;
    const next=this.resolved[this.current];
    u.ambient.value=this.ao.enabled;
    u.frame.value=world.texture;
    u.depthMap.value=world.depthTexture;
    u.visibility.value=this.ao.enabled?this.ao.texture:null;
    u.cameraWorld.value.copy(camera.matrixWorld);
    u.clipRange.value.set(camera.near,camera.far);
    u.tanFov.value.set(1/m[0],1/m[5]);
    u.pixel.value.set(1/world.width,1/world.height);
    u.reproject.value=traveling;
    u.offsetUV.value.set(traveling?-offset[0]/world.width:0,traveling?-offset[1]/world.height:0);
    this.lastProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    u.hasHistory.value=useHistory&&sampleIndex>0;
    u.history.value=u.hasHistory.value?previous.texture:null;
    u.historyBlend.value=1-1/Math.min(traveling?5:count,sampleIndex+1);
    if(reconstruct&&world.width<=this.width*.8){
      // Shade before upsampling. At half scale, four output pixels
      // share one atmospheric integration. Do not apply near shadows
      // to the background mixed into an edge by the reconstruction.
      this.lit.setSize(world.width,world.height);
      this.shadeFlight.draw(device,this.lit);
      this.accumulate.draw(device,next);
    }else this.resolve.draw(device,next);
    this.lens.render(device,camera,next,world.depthTexture!,this.moving,traveling,
      this.final&&quality!=='low'&&this.optics,this.exposure,dissolve,this.subject,u.still.value);
    if(traveling)this.movingFrames++;
    else if(useHistory)this.samples++;
  }
  dispose():void {
    this.world.dispose();this.travel.dispose();this.resolved.forEach(t=>t.dispose());
    this.lit.dispose();this.shadeFlight.dispose();this.accumulate.dispose();
    this.spray?.dispose();this.crowd.dispose();this.hall.dispose();this.market.dispose();this.roofs.dispose();this.clouds.dispose();this.valley.dispose();this.local.dispose();this.windows.dispose();this.mirror.dispose();this.resolve.dispose();this.lens.dispose();this.ao.dispose();
  }
}
