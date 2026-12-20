import * as THREE from 'three';
import { projectionDepth, reverseOpaque, reverseTransparent } from './renderer/depth';
import { CityRenderer } from './renderer/city-renderer';
import { AssetLibrary, SectorStreamer, NearbyDetail } from './assets';
import { Atmosphere } from './atmosphere';
import { Materials } from './materials';
import { CollisionWorld, readCollisionIndex } from './collision';
import { lights } from './types';
import { houseView } from './districts';
import { defences, Tour } from './tour';
import { FlightController } from './flight';
import { BenchmarkFlight, BENCHMARK_ROUTE, summarizeFrames } from './benchmark';
import { Portraits } from './portraits';
import { LifeSystem } from './life';
import { Groves } from './groves';
import { GroundCover } from './ground';
import { assetURL } from './types';
import type { BenchmarkResult } from './benchmark';
import type { FrameStats, LightPreset, Quality, SceneManifest, Stage, Vec3, Viewpoint } from './types';

export interface AppPreferences {
  quality: Quality;
  resolution: number;
  light: LightPreset;
  labels: boolean;
  performance: boolean;
  adaptive: boolean;
  optics: boolean;
  exposure: number;
  reducedMotion: boolean;
}
export function preferences(): AppPreferences {
  const initial:AppPreferences={quality:'balanced',resolution:1,light:'daylight',adaptive:true,optics:true,exposure:0,labels:false,performance:false,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  try {
    const saved=JSON.parse(localStorage.getItem('minas-tirith-preferences')||'{}');
    if(['low','balanced','high'].includes(saved.quality))initial.quality=saved.quality;
    if(typeof saved.resolution==='number')initial.resolution=THREE.MathUtils.clamp(saved.resolution,.65,1.5);
    if(lights.includes(saved.light))initial.light=saved.light;
    if(Number.isFinite(saved.exposure))initial.exposure=THREE.MathUtils.clamp(saved.exposure,-1.5,1.5);
    for(const key of ['labels','performance','reducedMotion','adaptive','optics'] as const)if(typeof saved[key]==='boolean')initial[key]=saved[key];
  } catch { /* Storage may be disabled in private browsing. */ }
  return initial;
}

export class Explorer extends EventTarget {
  readonly renderer:THREE.WebGLRenderer;
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(44,innerWidth/innerHeight,.5,48000);
  readonly content=new THREE.Group();
  readonly assets=new AssetLibrary();
  readonly materials:Materials;
  readonly collision:CollisionWorld;
  readonly flight:FlightController;
  readonly atmosphere:Atmosphere;
  readonly pipeline:CityRenderer;
  get ao(){return this.pipeline.ao;}
  readonly options=preferences();
  private preferredLight=this.options.light;
  private lightOverride?:LightPreset;
  private simulationTime=0;
  private exposureSerial=0;
  private shot?:{id:number;moment?:number;timeout:number;accept:(blob:Blob)=>void;fail:(reason:Error)=>void};
  streamer?:SectorStreamer;
  private readonly details:NearbyDetail[]=[];
  private life?:LifeSystem;
  private groves?:Groves;
  private cover?:GroundCover;
  ready=false;
  currentView:Viewpoint;
  stats:FrameStats={fps:0,frameMs:0,drawCalls:0,triangles:0,loadedSectors:0,resolution:'',speed:0};
  onFrame=()=>{};
  private lastTime=0;
  private lastStream=0;
  private lastVisit=0;
  private woodlandReady=false;
  private sampleTime=0;
  private sampleFrames:number[]=[];
  private request=0;
  private paused=false;
  tour?:Tour;
  private benchmark?:BenchmarkFlight;
  private cancelBenchmark?:(reason:string)=>void;
  private benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};
  private benchmarkTarget=new THREE.Vector3();
  private resizeObserver:ResizeObserver;
  private lifetime=new AbortController();
  private deferred=new Set<number>();
  private disposed=false;
  private cancelOnOrbitStart=()=>{
    this.stopTour();
    this.cancelBenchmark?.('The performance flight was cancelled by navigation.');
  };

  constructor(readonly canvas:HTMLCanvasElement,readonly manifest:SceneManifest,readonly stage:Stage='final') {
    super();
    // The canvas receives a single display-referred pass. Linear colour,
    // depth and temporal history live in the custom renderer.
    const context=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'});
    if(!context)throw new Error('WEBGL_UNAVAILABLE');
    this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:false,reversedDepthBuffer:true,powerPreference:'high-performance'});
    const reverse=this.renderer.capabilities.reversedDepthBuffer;
    projectionDepth(this.camera,reverse);
    if(reverse){
      this.renderer.setOpaqueSort(reverseOpaque);
      this.renderer.setTransparentSort(reverseTransparent);
    }
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.NoToneMapping;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset=false;
    this.renderer.setClearColor(0xb9ccc7,1);
    this.scene.add(this.content);
    this.materials=new Materials(this.renderer.capabilities.getMaxAnisotropy(),(path,retry)=>this.notice('A surface could not be loaded. You can keep exploring.',retry),reverse);
    this.collision=new CollisionWorld(manifest.bounds,.48); // Fits the two narrow interior staircases.
    this.flight=new FlightController(this.camera,canvas,this.collision);
    this.atmosphere=new Atmosphere(this.scene,(path,color)=>this.materials.texture(path,color));
    this.atmosphere.region=manifest.region;
    const shadow=this.atmosphere.sun.shadow;
    projectionDepth(shadow.camera,reverse);
    if(reverse)shadow.bias=-shadow.bias;
    this.materials.light=this.atmosphere.light;
    this.pipeline=new CityRenderer(this.renderer,this.scene,this.camera,this.atmosphere,this.stage==='final',this.collision);
    if(manifest.interior)this.details.push(new NearbyDetail(manifest.interior,this.assets,scene=>{
      this.materials.apply(scene);
      this.content.add(scene);
    },()=>{this.atmosphere.hallRevision++;this.atmosphere.shadowsChanged();},(message,retry)=>this.notice(message,retry)));
    if(manifest.ascent)this.details.push(new NearbyDetail(manifest.ascent,this.assets,scene=>{
      this.materials.apply(scene,false,true);
      this.content.add(scene);
    },()=>this.atmosphere.landscapeChanged(),(message,retry)=>this.notice(message,retry),
    'The upper path on Mindolluin could not be loaded.'));
    this.currentView=manifest.viewpoints[0];
    this.flight.visit(this.currentView,true);
    this.setQuality(this.options.quality,false);
    this.applyLight(this.options.light);
    this.setFilm({},false);
    this.setReducedMotion(this.options.reducedMotion,false);
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(canvas.parentElement!);
    this.resize();
    const events={signal:this.lifetime.signal};
    this.flight.addEventListener('notice',event=>this.notice((event as CustomEvent<string>).detail),events);
    canvas.addEventListener('webglcontextlost',event=>{
      this.cancelBenchmark?.('The performance flight was interrupted by the graphics context. Reload the view and run it again.');
      event.preventDefault();this.paused=true;this.stopTour();this.flight.stop(true);
      this.dispatchEvent(new CustomEvent('fatal',{detail:{title:'The graphics view was interrupted.',message:'Reload the scene to restore the view.',retry:()=>location.reload()}}));
    },events);
    canvas.addEventListener('webglcontextrestored',()=>location.reload(),events);
    document.addEventListener('visibilitychange',()=>{
      this.lastTime=performance.now();
      if(document.hidden&&this.tour)this.pauseTour(true);
      if(document.hidden)this.cancelBenchmark?.('The performance flight was interrupted while the tab was hidden. Keep it visible and run it again.');
    },events);
    this.flight.orbit.addEventListener('start',this.cancelOnOrbitStart);
    this.flight.addEventListener('modechange',()=>{
      this.stopTour();
      this.cancelBenchmark?.('The performance flight was cancelled by a camera mode change.');
    },events);
    this.request=requestAnimationFrame(time=>this.frame(time));
  }

  private emitProgress(value:number,message:string):void {
    this.dispatchEvent(new CustomEvent('progress',{detail:{value,message}}));
  }
  notice(message:string,retry?:()=>Promise<void>):void {
    if(this.disposed)return;
    this.dispatchEvent(new CustomEvent('notice',{detail:{message,retry}}));
  }
  save():void { try { localStorage.setItem('minas-tirith-preferences',JSON.stringify({...this.options,light:this.preferredLight})); } catch { /* Optional. */ } }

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
      this.materials.apply(object,true,path.includes('landscape'));
      if(this.stage==='structure'&&!path.includes('landscape')) {
        const clay=new THREE.MeshStandardMaterial({color:0xd4d6cd,roughness:.9});
        object.traverse(o=>{if(o instanceof THREE.Mesh)o.material=clay;});
      }
      this.content.add(object);
      this.atmosphere.shadowsChanged();
    }
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    // Honour deep links into a room or onto a ledge. The coarse mesh
    // underneath the path can be many metres from the actual footing.
    const mountain=this.camera.position.x< -500&&this.camera.position.y>5;
    if(mountain)await this.refineLandscape();
    for(const detail of this.details)await detail.update(this.camera.position);
    if(this.disposed)return;
    // Start the optional layers while the main textures decode. By the
    // time we compile the scene we normally have the actual ground, people
    // and foliage, so the first flight does not pay for all three rebuilds.
    const surfaces=this.materials.ready();
    if(this.stage==='final'){
      this.emitProgress(.88,'Planting the Pelennor');
      await Promise.all([surfaces,this.prepareLandscape(mountain)]);
    }else await surfaces;
    this.emitProgress(.94,'Preparing the streets');
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    if(this.stage==='final') {
      const distant=this.assets.loaded.get('assets/city-distant.glb')!;
      this.streamer=new SectorStreamer(this.manifest,this.content,this.assets,this.materials,distant,(message,retry)=>this.notice(message,retry));
      this.streamer.onChange=()=>this.atmosphere.districtChanged();
      this.streamer.setQuality(this.options.quality);
    }
    await this.streamer?.prepareFittings(async root=>{
      await this.pipeline.warmUp(root);
      if(!this.disposed)this.pipeline.prime(root,this.cover?.group,this.life?.shadow);
    },
      this.manifest.interior?['basalt','jewel'].map(key=>this.materials.get(key)):[]);
    if(this.disposed)return;
    this.indexVisibility();
    this.emitProgress(.97,'Setting the light');
    await this.pipeline.warmUp();
    if(this.disposed)throw new DOMException('The viewer is closed.','AbortError');
    // compileAsync does not exercise the frame graph or upload every
    // vertex buffer. Keep the loader in place through the first real draw.
    this.emitProgress(.99,'Opening the view');
    if(!document.hidden&&!this.paused)this.drawScene(performance.now());
    this.lastTime=0;
    this.emitProgress(1,'Welcome to the White City');
    this.ready=true;
    this.dispatchEvent(new Event('ready'));
    // Collision has its own recovery path. Orbit does not depend on it.
    this.defer(()=>this.loadCollision(),120);
    if(!mountain&&this.stage!=='final')this.defer(()=>this.refineLandscape(),360);
  }

  private async prepareLandscape(mountain:boolean):Promise<void>{
    // Limit the wait for slower networks. The optional work continues
    // after the deadline and retains its retry actions.
    const prepare=async()=>{
      if(!mountain)await this.refineLandscape();
      if(this.disposed)return;
      await this.loadPlants();
      if(this.disposed)return;
      await Promise.all([
        this.loadLife(),
        this.cover&&this.manifest.vegetationDetail?this.loadWoodland():undefined,
      ]);
      if(!this.disposed)await this.materials.ready();
    };
    let timer:number|undefined;
    const patience=new Promise<void>(resolve=>{timer=window.setTimeout(resolve,4000);});
    try{await Promise.race([prepare(),patience]);}
    finally{clearTimeout(timer);}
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

  private indexVisibility():void {
    const paths=[...this.manifest.initialAssets,this.manifest.landscapeDetail];
    const roots=paths.flatMap(path=>this.assets.loaded.get(path)??[]);
    this.pipeline.visibility.index(roots,this.manifest.levels);
  }

  private async refineLandscape(propagate=false):Promise<void> {
    try {
      const near=await this.assets.load(this.manifest.landscapeDetail);
      if(this.disposed)return;
      this.materials.apply(near,false,true);
      this.content.add(near);
      const replaced:THREE.Object3D[]=[];
      this.assets.loaded.get('assets/landscape-low.glb')?.traverse(o=>{
        if(o.userData.nearTerrainLow)replaced.push(o);
      });
      for(const part of replaced){
        part.removeFromParent();
        part.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});
      }
      this.indexVisibility();
      if(this.cover){
        this.plantGround();
        const detail=this.manifest.vegetationDetail&&this.assets.loaded.get(this.manifest.vegetationDetail);
        if(detail)this.cover.refine(detail);
      }
      this.atmosphere.landscapeChanged();
    } catch(error) { if(this.disposed)return;if(propagate)throw error;this.notice('The nearby landscape could not be refined. The distant terrain is still visible.',()=>this.refineLandscape(true)); }
  }

  private async loadPlants(propagate=false):Promise<void> {
    try {
      const plants=await this.assets.load(this.manifest.vegetation);
      if(this.disposed)return;
      this.materials.apply(plants,true,true);
      this.content.add(plants);
      this.groves=new Groves(plants,this.materials.get('stem'));
      this.pipeline.onReflection=(view,i)=>this.groves?.includeReflection(view,i);
      this.plantGround();
      if(propagate&&this.manifest.vegetationDetail)this.defer(()=>this.loadWoodland(),120);
      this.atmosphere.landscapeChanged();
    } catch(error) { if(this.disposed)return;if(propagate)throw error;this.notice('The farms and orchards could not be loaded.',()=>this.loadPlants(true)); }
  }

  private plantGround():void {
    const landscape=this.assets.loaded.get('assets/landscape-low.glb');
    const near=this.assets.loaded.get(this.manifest.landscapeDetail);
    if(!landscape)return;
    this.cover?.dispose();
    this.cover=new GroundCover(this.scene,this.materials,near?[landscape,near]:[landscape],
      this.assets.loaded.get('assets/landmarks.glb'),this.manifest.farmyards,(x,z)=>!!this.groves?.occupied(x,z));
  }

  private async loadWoodland(propagate=false):Promise<void> {
    if(!this.manifest.vegetationDetail)return;
    try{
      const detail=await this.assets.load(this.manifest.vegetationDetail);
      if(this.disposed)return;
      this.materials.apply(detail);
      await this.materials.ready();
      if(this.disposed)return;
      // A decoded GLB still has CPU-resident WebP leaves. Queue each
      // atlas on its own frame before any new foliage becomes visible.
      const atlases=['fern','hedge','grass'].map(key=>this.materials.get(key).map!);
      await Promise.all(atlases.map(async t=>{
        const image=t.image;
        if(image instanceof HTMLImageElement)await image.decode().catch(()=>{});
      }));
      for(const atlas of atlases){
        await new Promise(requestAnimationFrame);
        if(this.disposed)return;
        this.renderer.initTexture(atlas);
      }
      this.groves?.refine(detail);
      this.cover?.refine(detail);
      this.atmosphere.landscapeChanged();
      // Compile instanced near vegetation before the first low pass.
      // Use the scene's lights and the same linear target as the eye.
      if(this.cover)await this.pipeline.warmUp(this.cover.group);
      const planted=this.assets.loaded.get(this.manifest.vegetation);
      if(planted&&!this.disposed)await this.pipeline.warmUp(planted);
      this.woodlandReady=true;
    }catch(error){
      if(this.disposed)return;
      if(propagate)throw error;
      this.notice('The close woodland could not be loaded. The distant groves remain visible.',()=>this.loadWoodland(true));
    }
  }

  private async loadLife(propagate=false):Promise<void> {
    const layout=this.manifest.population;
    if(this.stage!=='final'||!layout)return;
    try {
      const response=await fetch(assetURL(layout.path),{signal:this.lifetime.signal});
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      const data=await response.json();
      let portraits:Portraits|undefined;
      if(layout.figures)try{
        const library=await this.assets.load(layout.figures);
        if(this.disposed)return;
        portraits=new Portraits(library);
        const planted=this.assets.loaded.get(this.manifest.vegetation);
        if(planted){
          portraits.pastures(planted);
          this.groves?.refitPastures();
          this.atmosphere.landscapeChanged();
        }
      }catch(error){
        if(this.disposed)return;
        if(propagate)throw error;
        this.notice('The city is using simplified figures. The portrait library could not be loaded.',()=>this.loadLife(true));
      }
      if(this.disposed)return;
      this.life?.dispose();
      this.life=new LifeSystem(this.scene,data,this.options.quality,this.camera,this.atmosphere.light,portraits,
        portraits?this.materials.texture('portraits',true):undefined,this.materials.texture('linen'));
      this.pipeline.market.setStands(data);
    } catch(error) {
      if(this.disposed)return;
      if(propagate)throw error;
      this.notice('The city population could not be loaded.',()=>this.loadLife(true));
    }
  }

  visit(id:string,instant=false):void {
    const view=this.manifest.viewpoints.find(v=>v.id===id)??houseView(id,this.manifest);
    if(!view)return;
    this.cancelBenchmark?.('The performance flight was cancelled by a viewpoint change.');
    this.stopTour();
    this.selectView(view,instant);
  }
  private selectView(view:Viewpoint,instant:boolean,light?:LightPreset):void {
    this.currentView=view;this.lastVisit=performance.now();
    // Keep a night visit in moonlight across the catalogue and tour.
    // A time specified in the URL still takes precedence over saved settings.
    const fixed=this.lightOverride??(this.preferredLight==='night'?'night':undefined);
    const lighting=fixed??light??view.light??this.preferredLight;
    if(lighting!==this.options.light)this.applyLight(lighting);
    this.flight.visit(view,instant);
    if(this.ready){
      const target=new THREE.Vector3().fromArray(view.position);
      for(const detail of this.details)if(detail.approaching(target))void detail.update(target);
    }
    this.dispatchEvent(new CustomEvent('viewchange',{detail:view}));
  }
  startTour(route:'city'|'defences'='city'):void {
    if(!this.ready||this.tour||this.disposed||this.benchmark)return;
    this.flight.setMode('helicopter');
    this.flight.hold();
    this.tour=new Tour(this.manifest.viewpoints,(view,light)=>this.selectView(view,true,light),
      route==='defences'?defences:undefined);
    this.dispatchEvent(new Event('tourchange'));
  }
  pauseTour(paused:boolean):void {
    if(!this.tour||paused===this.tour.paused)return;
    this.tour.paused=paused;
    this.dispatchEvent(new Event('tourchange'));
  }
  stepTour(direction:number):void {
    this.tour?.skip(direction);
    this.dispatchEvent(new Event('tourchange'));
  }
  stopTour():void {
    if(!this.tour)return;
    this.tour=undefined;
    this.flight.orbit.saveState();
    this.flight.dissolve=-1;
    this.dispatchEvent(new Event('tourchange'));
  }
  private advanceTour(tour:Tour,dt:number):void {
    const ready=this.detailReady&&this.readyToCapture;
    const finished=tour.update(dt,this.camera.aspect,ready,this.flight.reducedMotion);
    const fov=tour.frame(this.camera.position,this.flight.orbit.target);
    if(fov!==undefined&&fov!==this.camera.fov){
      this.camera.fov=fov;this.camera.updateProjectionMatrix();
    }
    this.flight.update(0);
    this.flight.dissolve=tour.dissolve;
    if(finished)this.stopTour();
  }
  teleport(position:Vec3,target:Vec3):void {
    this.stopTour();
    this.cancelBenchmark?.('The performance flight was cancelled by navigation.');
    this.flight.stop(true);
    this.camera.position.fromArray(position);
    this.flight.orbit.target.fromArray(target);
    this.camera.lookAt(this.flight.orbit.target);
    this.flight.configureOrbit();
    this.flight.orbit.update();
    this.flight.orbit.saveState();
  }
  setLight(preset:LightPreset,persist=true):void {
    this.stopTour();
    this.lightOverride=persist?undefined:preset;
    if(persist)this.preferredLight=preset;
    this.applyLight(preset);
    if(persist)this.save();
  }
  private applyLight(preset:LightPreset):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a lighting change.');
    this.options.light=preset;
    this.atmosphere.setPreset(preset);
    this.dispatchEvent(new Event('settingschange'));
  }
  setFilm(changes:Partial<Pick<AppPreferences,'adaptive'|'optics'|'exposure'>>,persist=true):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a camera setting change.');
    const p=this.options;
    p.adaptive=changes.adaptive??p.adaptive;
    p.optics=changes.optics??p.optics;
    if(changes.exposure!==undefined&&Number.isFinite(changes.exposure))
      p.exposure=THREE.MathUtils.clamp(changes.exposure,-1.5,1.5);
    this.pipeline.adaptive=p.adaptive;
    this.pipeline.optics=p.optics;
    this.pipeline.exposure=2**p.exposure;
    if(persist)this.save();
    this.dispatchEvent(new Event('settingschange'));
  }

  /** Used by the catalogue camera. Keep this stricter than the interactive
   * shutter, which also works if an optional landscape download fails. */
  get detailReady():boolean {
    return this.assets.loaded.has(this.manifest.landscapeDetail)&&
      (this.stage!=='final'||(!!this.cover&&(!this.manifest.population||!!this.life)&&
        (!this.manifest.vegetationDetail||this.woodlandReady)));
  }

  get readyToCapture():boolean {
    return this.ready&&!this.flight.transitioning&&this.lastStream>=this.lastVisit&&
      !this.details.some(detail=>detail.loading)&&(this.streamer?.settled??true)&&
      this.pipeline.sampleCount===this.pipeline.targetSamples;
  }

  /** Stop the scene clock while integrating a fresh set of subpixel samples.
   * The catalogue can pick a pose in seconds without seeking the live clock. */
  photograph(moment?:number):Promise<Blob>{
    if(moment!==undefined&&(!Number.isFinite(moment)||moment<0||moment>9216))
      return Promise.reject(new Error('Invalid photograph time.'));
    this.pauseTour(true);
    if(this.shot||!this.ready||this.disposed)return Promise.reject(new Error('The camera is busy.'));
    return new Promise((accept,fail)=>{
      const timeout=window.setTimeout(()=>{
        this.shot=undefined;fail(new Error('Hold the camera still to take a photograph.'));
      },7500);
      this.shot={id:++this.exposureSerial,moment,timeout,accept,fail};
    });
  }
  private expose():void {
    if(!this.shot||!this.readyToCapture)return;
    const request=this.shot;this.shot=undefined;
    clearTimeout(request.timeout);
    try{
      this.canvas.toBlob(blob=>blob?request.accept(blob):request.fail(new Error('Unable to encode this frame.')),'image/png');
    }catch {request.fail(new Error('Unable to export the image.'));}
  }
  setQuality(quality:Quality,persist=true):void {
    this.cancelBenchmark?.('The performance flight was cancelled by a quality change.');
    this.options.quality=quality;
    this.life?.setQuality(quality);
    this.pipeline.setQuality(quality);
    this.streamer?.setQuality(quality);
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
    if(this.tour&&Math.abs(w/h-this.camera.aspect)>.001)this.stopTour();
    this.flight.resize(w/h,this.currentView);
    this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);
    this.pipeline.resize(this.canvas.width,this.canvas.height);
    this.stats.resolution=`${Math.round(w*ratio)} × ${Math.round(h*ratio)}`;
  }
  private drawScene(time:number):void {
    this.renderer.info.reset();
    const shot=this.currentView;
    this.pipeline.subject=shot.subject&&!this.benchmark&&!this.tour&&this.flight.mode==='helicopter'&&
      !this.flight.transitioning&&this.camera.position.distanceToSquared(this.flight.orbit.position0)<.04?
      shot.subject:undefined;
    this.pipeline.trackingDistance=this.flight.mode==='drone'?0:
      this.camera.position.distanceTo(this.benchmark?this.benchmarkTarget:this.flight.orbit.target);
    this.pipeline.render(time,this.life?.shadowTime,this.benchmark?-1:this.flight.dissolve,this.shot?.id);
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
    } else if(this.tour)this.advanceTour(this.tour,dt/1000);
    else this.flight.update(dt/1000);
    if(this.ready&&time-this.lastStream>50){
      // Do not decode districts encountered for a few frames on a camera jump.
      if(!this.flight.transitioning){
        for(const detail of this.details)void detail.update(this.camera.position);
        if(!this.details.some(detail=>detail.loading))this.streamer?.update(this.camera.position);
      }
      this.lastStream=time;
    }
    // Loading, orbit damping and the travel budget run on wall time. A
    // stopped shutter must not cause the next footstep to jump forward.
    const delta=this.shot?0:dt/1000;
    // Keep timed actions on the shot clock, even during a loading hold.
    // Continue from that same instant when the visitor leaves the tour.
    const playback=this.tour?.moment;
    this.simulationTime=playback??this.simulationTime+delta;
    const instant=this.shot?.moment??this.simulationTime;
    this.atmosphere.update(this.camera,instant);
    this.groves?.update(this.camera,this.atmosphere.sun.shadow.needsUpdate,this.options.quality);
    this.cover?.update(this.camera,this.options.quality);
    this.atmosphere.closeToGround=!!this.cover?.group.visible;
    this.atmosphere.light.woodland.value=this.cover?.woodland??0;
    this.life?.update(delta,this.shot?.moment,playback);
    this.materials.update(instant);
    if(!this.ready)return;
    this.drawScene(time);
    if(this.shot)this.expose();
    this.stats.resolution=this.pipeline.renderSize.join(' × ');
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
    this.stopTour();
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
        this.camera.updateProjectionMatrix();this.flight.configureOrbit();this.flight.orbit.update();this.flight.orbit.saveState();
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
    return {view:this.currentView.id,position:this.camera.position.toArray(),target:this.flight.orbit.target.toArray(),fov:this.camera.fov,zoom:this.camera.zoom,near:this.camera.near,
      viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,light:this.options.light,
      stage:this.stage,revision:this.manifest.revision,reference:this.currentView.reference,stats:{...this.stats},collisionReady:this.collision.ready,counts:this.manifest.counts};
  }
  dispose():void {
    if(this.disposed)return;
    this.disposed=true;
    this.tour=undefined;
    this.cancelBenchmark?.('The performance flight was cancelled when the viewer closed.');
    this.dispatchEvent(new Event('dispose'));
    this.lifetime.abort();
    cancelAnimationFrame(this.request);
    if(this.shot){clearTimeout(this.shot.timeout);this.shot.fail(new Error('The camera was closed.'));this.shot=undefined;}
    for(const id of this.deferred)clearTimeout(id);
    this.deferred.clear();
    this.resizeObserver.disconnect();
    this.flight.orbit.removeEventListener('start',this.cancelOnOrbitStart);
    this.flight.dispose();
    this.cover?.dispose();this.cover=undefined;
    this.life?.dispose();this.life=undefined;this.groves=undefined;
    for(const detail of this.details)detail.dispose();
    this.streamer?.dispose();
    this.assets.dispose();
    this.atmosphere.dispose();
    this.pipeline.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.content.clear();this.scene.clear();this.onFrame=()=>{};
    if(window.__MINAS__===this)delete window.__MINAS__;
  }
}
