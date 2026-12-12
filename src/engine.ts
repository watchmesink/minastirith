import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { StreetOcclusion } from './occlusion';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AssetLibrary, SectorStreamer, NearbyInterior } from './assets';
import { Atmosphere } from './atmosphere';
import { Materials } from './materials';
import { CollisionWorld, readCollisionIndex } from './collision';
import { FlightController } from './flight';
import { BenchmarkFlight, BENCHMARK_ROUTE, summarizeFrames } from './benchmark';
import { LifeSystem } from './life';
import { Groves } from './groves';
import { assetURL } from './types';
import type { BenchmarkResult } from './benchmark';
import type { FrameStats, LightPreset, Quality, SceneManifest, Stage, Vec3, Viewpoint } from './types';

export interface AppPreferences {
  quality: Quality;
  resolution: number;
  light: LightPreset;
  labels: boolean;
  performance: boolean;
  reducedMotion: boolean;
}
export function preferences(): AppPreferences {
  const initial:AppPreferences={quality:'balanced',resolution:1,light:'daylight',labels:false,performance:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  try {
    const saved=JSON.parse(localStorage.getItem('minas-tirith-preferences')||'{}');
    if(['low','balanced','high'].includes(saved.quality))initial.quality=saved.quality;
    if(typeof saved.resolution==='number')initial.resolution=THREE.MathUtils.clamp(saved.resolution,.65,1.5);
    if(['daylight','evening'].includes(saved.light))initial.light=saved.light;
    for(const key of ['labels','performance','reducedMotion'] as const)if(typeof saved[key]==='boolean')initial[key]=saved[key];
  } catch { /* Storage may be disabled in private browsing. */ }
  return initial;
}

export class Explorer extends EventTarget {
  readonly renderer:THREE.WebGLRenderer;
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(44,innerWidth/innerHeight,.5,32000);
  readonly content=new THREE.Group();
  readonly assets=new AssetLibrary();
  readonly materials:Materials;
  readonly collision:CollisionWorld;
  readonly flight:FlightController;
  readonly atmosphere:Atmosphere;
  readonly composer:EffectComposer;
  readonly ao:StreetOcclusion;
  readonly options=preferences();
  streamer?:SectorStreamer;
  private interior?:NearbyInterior;
  private life?:LifeSystem;
  private groves?:Groves;
  ready=false;
  currentView:Viewpoint;
  stats:FrameStats={fps:0,frameMs:0,drawCalls:0,triangles:0,loadedSectors:0,resolution:'',speed:0};
  onFrame=()=>{};
  private lastTime=0;
  private lastStream=0;
  private sampleTime=0;
  private sampleFrames:number[]=[];
  private request=0;
  private paused=false;
  private benchmark?:BenchmarkFlight;
  private cancelBenchmark?:(reason:string)=>void;
  private benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};
  private benchmarkTarget=new THREE.Vector3();
  private resizeObserver:ResizeObserver;
  private lifetime=new AbortController();
  private deferred=new Set<number>();
  private disposed=false;
  private cancelOnOrbitStart=()=>this.cancelBenchmark?.('The performance flight was cancelled by navigation.');

  constructor(readonly canvas:HTMLCanvasElement,readonly manifest:SceneManifest,readonly stage:Stage='final') {
    super();
    // Multisample the scene once, in the composer. The canvas only
    // receives a full-screen colour pass with no depth or edge tests.
    const context=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'});
    if(!context)throw new Error('WEBGL_UNAVAILABLE');
    this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:false,powerPreference:'high-performance'});
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=.87;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset=false;
    this.renderer.setClearColor(0xb9ccc7,1);
    this.scene.add(this.content);
    this.materials=new Materials(this.renderer.capabilities.getMaxAnisotropy(),(path,retry)=>this.notice('A surface could not be loaded. You can keep exploring.',retry));
    this.collision=new CollisionWorld(manifest.bounds);
    this.flight=new FlightController(this.camera,canvas,this.collision);
    this.atmosphere=new Atmosphere(this.scene,this.renderer);
    const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType});
    target.samples=2;
    target.depthTexture=new THREE.DepthTexture(innerWidth,innerHeight);
    this.composer=new EffectComposer(this.renderer,target);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    const output=new OutputPass();
    // AO samples the read buffer, OutputPass writes straight to the screen.
    // Swapping here would allocate a second multisampled HDR + depth target.
    output.needsSwap=false;
    this.ao=new StreetOcclusion(this.camera,output);
    this.composer.addPass(this.ao);
    this.composer.addPass(output);
    if(manifest.interior)this.interior=new NearbyInterior(manifest.interior,this.assets,scene=>{
      this.materials.apply(scene);
      this.content.add(scene);
    },()=>this.atmosphere.shadowsChanged(),(message,retry)=>this.notice(message,retry));
    this.currentView=manifest.viewpoints[0];
    this.flight.visit(this.currentView,true);
    this.setQuality(this.options.quality,false);
    this.setLight(this.options.light,false);
    this.setReducedMotion(this.options.reducedMotion,false);
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(canvas.parentElement!);
    this.resize();
    const events={signal:this.lifetime.signal};
    this.flight.addEventListener('notice',event=>this.notice((event as CustomEvent<string>).detail),events);
    canvas.addEventListener('webglcontextlost',event=>{
      this.cancelBenchmark?.('The performance flight was interrupted by the graphics context. Reload the view and run it again.');
      event.preventDefault();this.paused=true;this.flight.stop(true);
      this.dispatchEvent(new CustomEvent('fatal',{detail:{title:'The graphics view was interrupted.',message:'Reload the scene to restore the view.',retry:()=>location.reload()}}));
    },events);
    canvas.addEventListener('webglcontextrestored',()=>location.reload(),events);
    document.addEventListener('visibilitychange',()=>{
      this.lastTime=performance.now();
      if(document.hidden)this.cancelBenchmark?.('The performance flight was interrupted while the tab was hidden. Keep it visible and run it again.');
    },events);
    this.flight.orbit.addEventListener('start',this.cancelOnOrbitStart);
    this.flight.addEventListener('modechange',()=>this.cancelBenchmark?.('The performance flight was cancelled by a camera mode change.'),events);
    this.request=requestAnimationFrame(time=>this.frame(time));
  }

  private emitProgress(value:number,message:string):void {
    this.dispatchEvent(new CustomEvent('progress',{detail:{value,message}}));
  }
  notice(message:string,retry?:()=>Promise<void>):void {
    if(this.disposed)return;
    this.dispatchEvent(new CustomEvent('notice',{detail:{message,retry}}));
  }
  save():void { try { localStorage.setItem('minas-tirith-preferences',JSON.stringify(this.options)); } catch { /* Optional. */ } }

  private defer(task:()=>Promise<void>,delay:number):void {
    const id=window.setTimeout(()=>{this.deferred.delete(id);if(!this.disposed)void task();},delay);
    this.deferred.add(id);
  }

  async load():Promise<void> {
    this.emitProgress(.02,'Opening the Pelennor');
    const initial=this.manifest.initialAssets.filter(path=>{
      if(this.stage==='structure')return !path.includes('city-distant');
      if(this.stage==='landmarks')return !path.includes('city-distant');
      return true;
    });
    const amounts=new Map(initial.map(path=>[path,0]));
    const total=initial.reduce((sum,path)=>sum+(this.manifest.assetBytes?.[path]||1),0);
    // Bound the startup peak. Only one GLB and its decoded copy are in
    // flight at a time, and textures start as soon as their material appears.
    for(const path of initial){
      if(this.disposed)return;
      const object=await this.assets.load(path,(read,size)=>{
        amounts.set(path,Math.min(1,read/Math.max(1,size)));
        const fraction=initial.reduce((sum,p)=>sum+(amounts.get(p)||0)*(this.manifest.assetBytes?.[p]||1),0)/total;
        this.emitProgress(.03+fraction*.84,fraction>.7?'Raising the seven circles':'Opening the Pelennor');
      });
      if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
      this.materials.apply(object);
      if(this.stage==='structure'&&!path.includes('landscape')) {
        const clay=new THREE.MeshStandardMaterial({color:0xd4d6cd,roughness:.9});
        object.traverse(o=>{if(o instanceof THREE.Mesh)o.material=clay;});
      }
      this.content.add(object);
      this.atmosphere.shadowsChanged();
    }
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    // A direct link into the hall should open with the seats already present.
    await this.interior?.update(this.camera.position);
    if(this.disposed)return;
    this.emitProgress(.91,'Setting the light');
    await this.materials.ready();
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    await this.renderer.compileAsync(this.scene,this.camera);
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    this.emitProgress(1,'Welcome to the White City');
    this.ready=true;
    this.dispatchEvent(new Event('ready'));
    if(this.stage==='final') {
      const distant=this.assets.loaded.get('assets/city-distant.glb')!;
      this.streamer=new SectorStreamer(this.manifest,this.content,this.assets,this.materials,distant,(message,retry)=>this.notice(message,retry));
      this.streamer.onChange=()=>this.atmosphere.shadowsChanged();
      this.streamer.setQuality(this.options.quality);
    }
    // Let the first panorama paint, then stagger background work. Keep
    // collision readiness independent of optional texture/terrain failures.
    this.defer(()=>this.loadCollision(),120);
    this.defer(()=>this.refineLandscape(),360);
  }

  private async loadCollision(propagate=false):Promise<void> {
    try {
      if(this.manifest.collisionIndex&&typeof DecompressionStream!=='undefined'){
        const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),45000);
        const abort=()=>controller.abort();
        this.lifetime.signal.addEventListener('abort',abort,{once:true});
        try{
          const response=await fetch(assetURL(this.manifest.collisionIndex),{signal:controller.signal});
          if(!response.ok||!response.body)throw new Error('Flight paths unavailable');
          const buffer=await readCollisionIndex(response.body);
          if(this.disposed)return;
          this.collision.loadIndex(buffer);
        }finally{clearTimeout(timeout);this.lifetime.signal.removeEventListener('abort',abort);}
      }else{
        const geometry=await this.assets.load(this.manifest.collisionGeometry);
        await new Promise<void>(resolve=>setTimeout(resolve,20));
        if(this.disposed)return;
        this.collision.build(geometry);
        this.assets.release(this.manifest.collisionGeometry);
      }
      this.dispatchEvent(new Event('flightready'));
    } catch(error) { if(this.disposed)return;if(propagate)throw error;this.notice('Flight paths could not be loaded. Helicopter navigation is available.',()=>this.loadCollision(true)); }
  }

  private async refineLandscape(propagate=false):Promise<void> {
    try {
      const near=await this.assets.load(this.manifest.landscapeDetail);
      if(this.disposed)return;
      this.materials.apply(near,false);
      this.content.add(near);
      const replaced:THREE.Object3D[]=[];
      this.assets.loaded.get('assets/landscape-low.glb')?.traverse(o=>{
        if(o.userData.nearTerrainLow)replaced.push(o);
      });
      for(const part of replaced){
        part.removeFromParent();
        part.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});
      }
      this.atmosphere.shadowsChanged();
    } catch(error) { if(this.disposed)return;if(propagate)throw error;this.notice('The nearby landscape could not be refined. The distant terrain is still visible.',()=>this.refineLandscape(true)); }
    if(!propagate&&this.stage==='final')this.defer(()=>this.loadPlants(),100);
  }

  private async loadPlants(propagate=false):Promise<void> {
    try {
      const plants=await this.assets.load(this.manifest.vegetation);
      if(this.disposed)return;
      this.materials.apply(plants);
      this.content.add(plants);
      this.groves=new Groves(plants);
      this.atmosphere.shadowsChanged();
    } catch(error) { if(this.disposed)return;if(propagate)throw error;this.notice('The farms and orchards could not be loaded.',()=>this.loadPlants(true)); }
    if(!propagate)this.defer(()=>this.loadLife(),80);
  }

  private async loadLife(propagate=false):Promise<void> {
    const layout=this.manifest.population;
    if(this.stage!=='final'||!layout)return;
    try {
      const response=await fetch(assetURL(layout.path),{signal:this.lifetime.signal});
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      const data=await response.json();
      if(this.disposed)return;
      this.life?.dispose();
      this.life=new LifeSystem(this.scene,data,this.options.quality,this.camera);
    } catch(error) {
      if(this.disposed)return;
      if(propagate)throw error;
      this.notice('The city population could not be loaded.',()=>this.loadLife(true));
    }
  }

  visit(id:string,instant=false):void {
    const view=this.manifest.viewpoints.find(v=>v.id===id);
    if(!view)return;
    this.cancelBenchmark?.('The performance flight was cancelled by a viewpoint change.');
    this.currentView=view;
    this.flight.visit(view,instant);
    if(this.ready&&this.interior){
      const target=new THREE.Vector3().fromArray(view.position);
      if(target.distanceTo(new THREE.Vector3().fromArray(this.manifest.interior!.centre))<=this.manifest.interior!.enter)
        void this.interior.update(target);
    }
    this.dispatchEvent(new CustomEvent('viewchange',{detail:view}));
  }
  teleport(position:Vec3,target:Vec3):void {
    this.cancelBenchmark?.('The performance flight was cancelled by navigation.');
    this.flight.stop(true);
    this.camera.position.fromArray(position);
    this.flight.orbit.target.fromArray(target);
    this.camera.lookAt(this.flight.orbit.target);
    this.flight.orbit.update();
    this.flight.orbit.saveState();
  }
  setLight(preset:LightPreset,persist=true):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a lighting change.');
    this.options.light=preset;this.atmosphere.setPreset(preset);this.materials.setNight(this.content,preset==='evening');
    if(persist)this.save();this.dispatchEvent(new Event('settingschange'));
  }
  setQuality(quality:Quality,persist=true):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a quality change.');
    this.options.quality=quality;
    this.life?.setQuality(quality);
    this.ao.configure(quality,this.stage==='final');
    this.streamer?.setQuality(quality);
    const size=quality==='high'?4096:quality==='low'?1024:2048;
    this.atmosphere.sun.shadow.mapSize.set(size,size);
    this.atmosphere.sun.shadow.map?.dispose();
    this.atmosphere.sun.shadow.map=null;
    this.atmosphere.shadowsChanged();
    if(persist)this.save();this.dispatchEvent(new Event('settingschange'));
  }
  setResolution(scale:number):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a resolution change.');
    this.options.resolution=THREE.MathUtils.clamp(scale,.65,1.5);this.resize();this.save();this.dispatchEvent(new Event('settingschange'));
  }
  setReducedMotion(enabled:boolean,persist=true):void {
    this.options.reducedMotion=enabled;this.flight.reducedMotion=enabled;this.flight.orbit.enableDamping=!enabled;
    if(persist)this.save();
  }
  private resize():void {
    if(this.disposed)return;
    this.cancelBenchmark?.('The performance flight was interrupted by resizing. Run it again at the new size.');
    const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,ratio=this.options.resolution;
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);
    this.composer.setPixelRatio(ratio);this.composer.setSize(w,h);
    this.stats.resolution=`${Math.round(w*ratio)} × ${Math.round(h*ratio)}`;
  }
  private frame(time:number):void {
    if(this.disposed)return;
    this.request=requestAnimationFrame(now=>this.frame(now));
    if(this.paused||document.hidden){this.lastTime=time;return;}
    const dt=this.lastTime?time-this.lastTime:16.67;this.lastTime=time;
    if(this.benchmark) {
      const complete=this.benchmark.update(time,dt,this.camera.position,this.benchmarkTarget);
      this.camera.lookAt(this.benchmarkTarget);
      if(complete)this.benchmark=undefined;
    } else this.flight.update(dt/1000);
    if(this.ready&&time-this.lastStream>50){
      // Do not decode districts encountered for a few frames on a camera jump.
      if(!this.flight.transitioning){
        void this.interior?.update(this.camera.position);
        if(!this.interior?.loading)this.streamer?.update(this.camera.position);
      }
      this.lastStream=time;
    }
    this.groves?.update(this.camera,this.atmosphere.sun.shadow.needsUpdate);
    this.life?.update(time/1000,dt/1000);
    this.atmosphere.update(this.camera,time/1000);
    this.materials.update(time/1000);
    if(!this.ready)return;
    this.renderer.info.reset();
    this.composer.render(Math.min(dt/1000,.05));
    this.stats.drawCalls=this.renderer.info.render.calls;
    this.stats.triangles=this.renderer.info.render.triangles;
    this.stats.loadedSectors=this.streamer?.loadedCount||0;
    if(this.benchmark)for(const key of ['drawCalls','triangles','loadedSectors'] as const)this.benchmarkPeaks[key]=Math.max(this.benchmarkPeaks[key],this.stats[key]);
    this.stats.speed=this.flight.velocity.length();
    if(this.ready) {
      this.sampleFrames.push(dt);
      if(time-this.sampleTime>500){
        const total=this.sampleFrames.reduce((a,b)=>a+b,0);
        this.stats.frameMs=total/this.sampleFrames.length;this.stats.fps=1000/this.stats.frameMs;
        this.sampleFrames.length=0;this.sampleTime=time;
      }
    }
    this.onFrame();
  }

  async runBenchmark(duration=45000):Promise<BenchmarkResult> {
    if(this.benchmark)throw new Error('A performance flight is already running.');
    if(!this.ready)throw new Error('Wait for the scene to finish loading.');
    if(document.hidden)throw new Error('Keep this tab visible to record a performance flight.');
    this.flight.setMode('helicopter');this.flight.stop(true);
    const savedPosition=this.camera.position.clone(),savedTarget=this.flight.orbit.target.clone(),savedFov=this.camera.fov,savedNear=this.camera.near;
    this.camera.fov=54;this.camera.near=.3;this.camera.updateProjectionMatrix();
    this.benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};
    const gl=this.renderer.getContext();const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const metadata={
      userAgent:navigator.userAgent,platform:navigator.platform,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],
      quality:this.options.quality,resolution:this.options.resolution,light:this.options.light,stage:this.stage,
      assetRevision:this.manifest.revision,route:BENCHMARK_ROUTE,warmupExcludedMs:750,
      note:'Scripted camera route; frame intervals include rendering, streaming, and browser scheduling.',
    };
    this.dispatchEvent(new Event('benchmarkstart'));
    return new Promise((resolve,reject)=>{
      const restore=()=>{
        this.cancelBenchmark=undefined;
        this.camera.position.copy(savedPosition);this.flight.orbit.target.copy(savedTarget);this.camera.fov=savedFov;this.camera.near=savedNear;
        this.camera.updateProjectionMatrix();this.flight.orbit.update();this.flight.orbit.saveState();
      };
      this.cancelBenchmark=reason=>{
        this.benchmark=undefined;restore();
        this.dispatchEvent(new CustomEvent('benchmarkcancel',{detail:reason}));reject(new Error(reason));
      };
      this.benchmark=new BenchmarkFlight(duration,samples=>{
        const result=summarizeFrames(samples,{...metadata,peakWorkload:{...this.benchmarkPeaks}});
        queueMicrotask(()=>{
          restore();
          this.dispatchEvent(new CustomEvent('benchmarkcomplete',{detail:result}));resolve(result);
        });
      });
    });
  }

  captureContext():Record<string,unknown> {
    return {view:this.currentView.id,position:this.camera.position.toArray(),target:this.flight.orbit.target.toArray(),fov:this.camera.fov,near:this.camera.near,
      viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,light:this.options.light,
      stage:this.stage,revision:this.manifest.revision,reference:this.currentView.reference,stats:{...this.stats},collisionReady:this.collision.ready,counts:this.manifest.counts};
  }
  dispose():void {
    if(this.disposed)return;
    this.disposed=true;
    this.cancelBenchmark?.('The performance flight was cancelled when the viewer closed.');
    this.dispatchEvent(new Event('dispose'));
    this.lifetime.abort();
    cancelAnimationFrame(this.request);
    for(const id of this.deferred)clearTimeout(id);
    this.deferred.clear();
    this.resizeObserver.disconnect();
    this.flight.orbit.removeEventListener('start',this.cancelOnOrbitStart);
    this.flight.dispose();
    this.life?.dispose();this.life=undefined;this.groves=undefined;
    this.interior?.dispose();
    this.streamer?.dispose();
    this.assets.dispose();
    this.atmosphere.dispose();
    for(const pass of this.composer.passes)pass.dispose();
    this.composer.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.content.clear();this.scene.clear();this.onFrame=()=>{};
    if(window.__MINAS__===this)delete window.__MINAS__;
  }
}
