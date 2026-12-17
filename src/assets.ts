import { Box3, PlaneGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Materials } from './materials';
import { assetURL } from './types';
import type { Proximity, SceneManifest, Sector } from './types';

export class AssetError extends Error {
  constructor(readonly path: string, message: string) { super(message); this.name = 'AssetError'; }
}

export class AssetLibrary {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private pending = new Map<string, { task: Promise<Group>; controller: AbortController }>();
  private disposed = false;
  readonly loaded = new Map<string, Group>();

  async load(path: string, progress?: (loaded: number, total: number) => void): Promise<Group> {
    if (this.disposed) throw new DOMException('The asset library is closed.', 'AbortError');
    const cached = this.loaded.get(path);
    if (cached) { progress?.(1,1); return cached; }
    const pending = this.pending.get(path);
    if (pending) return pending.task;
    const controller = new AbortController();
    const task = this.fetch(path, controller, progress);
    this.pending.set(path, { task, controller });
    try { return await task; }
    finally { if (this.pending.get(path)?.task === task) this.pending.delete(path); }
  }

  private async fetch(path: string, controller: AbortController, progress?: (loaded: number, total: number) => void): Promise<Group> {
    const timer = setTimeout(() => controller.abort('timeout'), 45000);
    try {
      const response = await fetch(assetURL(path), { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const total = Number(response.headers.get('content-length')) || 0;
      const reader = response.body?.getReader();
      let buffer: ArrayBuffer;
      if (reader) {
        // Accumulate chunks in a resizable buffer to avoid intermediate array.
        let bytes = 0;
        let capacity = total>0 && total<=64*1024*1024 ? total : 65536;
        let temp = new Uint8Array(capacity);
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          const needed = bytes + chunk.value.byteLength;
          if (needed > capacity) {
            capacity = Math.max(capacity * 2, needed);
            const next = new Uint8Array(capacity);
            next.set(temp);
            temp = next;
          }
          temp.set(chunk.value, bytes);
          bytes += chunk.value.byteLength;
          progress?.(bytes, total || bytes * 1.2);
        }
        buffer = bytes===capacity ? temp.buffer : temp.buffer.slice(0, bytes);
      } else buffer = await response.arrayBuffer();
      const gltf = await this.loader.parseAsync(buffer, assetURL('assets/'));
      const group = gltf.scene;
      if (controller.signal.aborted || this.disposed) {
        this.disposeRoot(group);
        throw new DOMException('The asset request was cancelled.', 'AbortError');
      }
      group.name = path;
      this.loaded.set(path, group);
      progress?.(1,1);
      return group;
    } catch (error) {
      if (controller.signal.reason === 'release' || controller.signal.reason === 'dispose') throw new DOMException('The asset request was cancelled.', 'AbortError');
      throw new AssetError(path, error instanceof Error ? error.message : 'Could not load the scene file.');
    } finally { clearTimeout(timer); }
  }

  release(path: string): void {
    const pending = this.pending.get(path);
    if (pending) { this.pending.delete(path); pending.controller.abort('release'); }
    const root = this.loaded.get(path);
    if (!root) return;
    root.removeFromParent();
    this.disposeRoot(root);
    this.loaded.delete(path);
  }

  private disposeRoot(root: Object3D): void {
    const geometries = new Set<Mesh['geometry']>();
    const materials = new Set<import('three').Material>();
    const textures = new Set<import('three').Texture>();
    root.traverse(o => {
      if (!(o instanceof Mesh)) return;
      if (o instanceof InstancedMesh) o.dispose();
      geometries.add(o.geometry);
      for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
        const owned = material;
        if (owned.userData.runtimeShared || materials.has(owned)) continue;
        materials.add(owned);
        for (const value of Object.values(owned)) if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) textures.add(value as import('three').Texture);
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const pending of this.pending.values()) pending.controller.abort('dispose');
    this.pending.clear();
    for (const path of [...this.loaded.keys()]) this.release(path);
  }
}

interface SectorState {
  definition: Sector;
  bounds: Box3;
  low: Object3D[];
  high?: Group;
  loading: boolean;
  requestId: number;
  failed: boolean;
  since: number;
  bytes: number;
  inner: number;
  outer: number;
  fade: { value: number };
  highMaterials?: MeshStandardMaterial[];
}

function districtMaterial(source:MeshStandardMaterial,fade:SectorState['fade'],high:boolean):MeshStandardMaterial{
  const material=source.clone();
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    shader.uniforms.uDetail=fade;
    shader.uniforms.uNearDistrict={value:high};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDetail; uniform bool uNearDistrict;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      float lodNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if ((lodNoise >= uDetail) == uNearDistrict) discard;
    `);
  };
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-district';
  return material;
}

/** Distance to a city's annular district, including its finite angular extent. */
export function districtDistance(position: Vector3, inner: number, outer: number, north: boolean, minY: number, maxY: number, angles?: [number,number]): number {
  const angle = Math.atan2(position.z, position.x);
  const dy=Math.max(minY-position.y,0,position.y-maxY);
  const lo=angles?.[0]??(north?-2.28:0), hi=angles?.[1]??(north?0:2.28);
  const candidates=angle>=lo&&angle<=hi?[angle]:[lo,hi];
  return Math.min(...candidates.map(a=>{
    const radius = Math.max(inner, Math.min(outer, position.x*Math.cos(a)+position.z*Math.sin(a)));
    return Math.hypot(position.x-radius*Math.cos(a),dy,position.z-radius*Math.sin(a));
  }));
}

/** Complete distant geometry remains available during loading; details dissolve in. */
export class SectorStreamer {
  private sectors: SectorState[];
  private active = 0;
  private task?:Promise<void>;
  private loadedCountValue = 0;
  private budget = 24*1048576;
  private threshold = 155;
  private maxLoaded = 5;
  private lastUpdate = 0;
  private lastPosition = new Vector3();
  private residentMaterials = new Set<MeshStandardMaterial>();
  private disposed = false;
  onChange = () => {};
  // Reusable arrays to avoid per-frame allocations.
  private distanceEntries: {s: SectorState; distance: number}[] = [];
  private desiredSet = new Set<SectorState>();

  constructor(manifest: SceneManifest, private root: Group, private assets: AssetLibrary, private materials: Materials,
    distant: Group, private onError: (message: string, retry: () => Promise<void>) => void) {
    this.sectors = manifest.sectors.map(definition => {
      const low: Object3D[] = [];
      distant.traverse(o => { if (o.userData.sector === definition.id) low.push(o); });
      const url=definition.lods.find(l=>l.kind==='high')!.url;
      const bytes=manifest.decodedBytes?.[url]??(manifest.assetBytes?.[url]??1048576)*4;
      const state:SectorState={ definition, low, bounds: new Box3(new Vector3().fromArray(definition.bounds.min),new Vector3().fromArray(definition.bounds.max)), loading: false, requestId: 0, failed: false, since: 0, bytes,
        inner:manifest.levels[definition.level]?.radius ?? 0, outer:manifest.levels[definition.level-1].radius, fade:{value:0} };
      const clones = new Map<MeshStandardMaterial,MeshStandardMaterial>();
      low.forEach(object=>this.dissolve(object,state,false,clones));
      clones.forEach(material=>this.residentMaterials.add(material));
      this.distanceEntries.push({s:state,distance:Infinity});
      return state;
    });
  }

  /** Keep a reference to each instanced program even after the last
   * nearby quarter using it has been evicted. Draw a single swatch of each. */
  async prepareFittings(compile:(root:Object3D)=>Promise<void>,hall:MeshStandardMaterial[]=[]):Promise<void>{
    const names=new Set(['MT_gold','MT_wood','MT_metal','MT_patina','MT_glaze','MT_produce']);
    const batch=new Group();
    const geometry=new PlaneGeometry(1,1);
    geometry.setAttribute('color',new Float32BufferAttribute(new Float32Array(16).fill(1),4));
    // The black throne and its ornaments first enter view at the summit.
    for(const material of hall)batch.add(new Mesh(geometry,material));
    const instances:InstancedMesh[]=[];
    const prime=(material:MeshStandardMaterial)=>{
      const sample=new InstancedMesh(geometry,material,1);
      instances.push(sample);batch.add(sample);
    };
    for(const material of this.residentMaterials){
      if(names.delete(material.name))prime(material);
      if(!names.size)break;
    }
    // Small items on the market stalls only exist in the close model.
    // Compile the same crossfade variant that will be used on arrival.
    for(const name of names){
      const material=districtMaterial(this.materials.get(name),{value:1},true);
      this.residentMaterials.add(material);
      prime(material);
    }
    try{
      if(batch.children.length)await compile(batch);
    }finally{
      for(const sample of instances)sample.dispose();
      geometry.dispose();
    }
  }

  get loadedCount(): number { return this.loadedCountValue; }
  get loadingCount(): number { return this.active; }
  /** Include the short prefetch delay and crossfade, during which no
   * requests may be outstanding. A failed sector retains its far model. */
  get settled(): boolean {
    if(this.active||!this.lastUpdate)return false;
    for(const sector of this.sectors){
      if(sector.failed)continue;
      if(this.desiredSet.has(sector)){
        if(!sector.high||sector.fade.value<1)return false;
      }else if(sector.high)return false;
    }
    return true;
  }
  get geometryBytes(): number {
    let n=0;
    for(const s of this.sectors)if(s.high)n+=s.bytes;
    return n;
  }
  get limitBytes(): number { return this.budget; }

  setQuality(quality: string): void {
    this.threshold=quality==='high'?300:155;
    this.maxLoaded=quality==='low'?0:quality==='high'?8:5;
    this.budget=(quality==='low'?0:quality==='high'?42:24)*1048576;
    if(this.lastUpdate)this.update(this.lastPosition);
  }

  update(position: Vector3): void {
    if(this.disposed)return;
    const time=performance.now();
    const delta=this.lastUpdate?Math.min(1,(time-this.lastUpdate)/480):1;
    this.lastUpdate=time;
    this.lastPosition.copy(position);
    const entries=this.distanceEntries;
    for(const entry of entries){
      const s=entry.s;
      const d=districtDistance(position,s.inner,s.outer,s.definition.id.includes('-north'),
        s.bounds.min.y,s.bounds.max.y,s.definition.angles);
      // A small margin keeps a boundary from repeatedly evicting its neighbours.
      entry.distance=Math.max(0,d-(s.high||s.loading?12:0));
    }
    entries.sort((a,b)=>a.distance-b.distance);
    const desired=this.desiredSet;
    desired.clear();
    let remaining=this.budget;
    for(const {s,distance} of entries){
      if(desired.size>=this.maxLoaded||distance>this.threshold)break;
      if(s.bytes>remaining)continue;
      desired.add(s);
      remaining-=s.bytes;
    }
    for(const {s,distance} of entries){
      const show=desired.has(s);
      if(!show){
        s.since=0;
        if(s.loading)this.cancelLoad(s);
      }else if(!s.since)s.since=time;
      if(!s.high)continue;
      const prev=s.fade.value;
      // Keep the cheaper complete city resident throughout. Switching to Low
      // or crossing the map can discard expensive geometry immediately.
      s.fade.value=!this.maxLoaded||distance>this.threshold*1.6 ? 0
        : Math.max(0,Math.min(1,prev+(show?delta:-delta)));
      const hi=s.fade.value>0,lo=s.fade.value<1;
      s.high.visible=hi;
      for(const obj of s.low)obj.visible=lo;
      if(!hi&&!show)this.releaseSector(s);
      else if((prev>0)!==hi||(prev<1)!==lo)this.onChange();
    }
    for(let i=entries.length-1;i>=0&&
        (this.geometryBytes>this.budget||this.loadedCount>this.maxLoaded);i--){
      const s=entries[i].s;
      if(s.high&&!desired.has(s))this.releaseSector(s);
    }
    // Reserve room for the whole decoded mesh, even while the old mesh
    // dissolves. Never overlap two district decodes or load on a fly-by.
    if(this.active)return;
    const used=this.geometryBytes;
    for(const {s,distance} of entries){
      if(!desired.has(s)||s.high||s.loading||s.failed)continue;
      if(used+s.bytes>this.budget||this.loadedCount>=this.maxLoaded)return;
      if(distance>24&&time-s.since<120)return;
      this.task=this.refine(s);
      return;
    }
  }

  private dissolve(root:Object3D,state:SectorState,high:boolean,clones=new Map<MeshStandardMaterial,MeshStandardMaterial>()):Map<MeshStandardMaterial,MeshStandardMaterial> {
    root.traverse(object=>{
      if(!(object instanceof Mesh))return;
      const old=Array.isArray(object.material)?object.material:[object.material];
      const materials=old.map(source=>{
        const existing=clones.get(source);
        if(existing)return existing;
        const material=districtMaterial(source,state.fade,high);
        clones.set(source,material);
        return material;
      });
      object.material=Array.isArray(object.material)?materials:materials[0];
    });
    return clones;
  }

  private highUrl(s: SectorState): string { return s.definition.lods.find(l=>l.kind==='high')!.url; }

  private cancelLoad(s: SectorState): void {
    if (!s.loading) return;
    s.requestId++; s.loading=false;
    this.assets.release(this.highUrl(s));
  }

  private releaseSector(s: SectorState): void {
    if (!s.high) return;
    s.low.forEach(object=>object.visible=true);
    s.high.visible=false;
    s.highMaterials?.forEach(material=>material.dispose());
    s.highMaterials=undefined;
    this.assets.release(this.highUrl(s));
    s.high=undefined; s.fade.value=0;
    this.loadedCountValue--;
    this.onChange();
  }

  private async refine(s: SectorState,propagate=false): Promise<void> {
    if(this.disposed||s.loading||s.high||!this.maxLoaded)return;
    if(this.active||!this.desiredSet.has(s)||this.geometryBytes+s.bytes>this.budget)return;
    const requestId=++s.requestId;
    s.loading=true; this.active++;
    try {
      const scene = await this.assets.load(this.highUrl(s));
      if (this.disposed || requestId!==s.requestId) return;
      this.materials.apply(scene);
      s.highMaterials=[...this.dissolve(scene,s,true).values()];
      // Do not hide the complete distant mesh before the replacement exists.
      s.high=scene; s.failed=false;
      scene.visible=false;
      this.root.add(scene); this.loadedCountValue++; this.onChange();
    } catch(error) {
      if (this.disposed || requestId!==s.requestId || (error instanceof DOMException && error.name==='AbortError')) return;
      this.assets.release(this.highUrl(s));
      s.failed=true;
      if(propagate)throw error;
      this.onError(`${s.definition.name} could not be refined. Its distant view is still available.`, async()=>{
        // Hold the slot while a retry waits for the current decode. This
        // keeps the distant mesh visible and the notice actionable on error.
        while(this.active&&this.task)await this.task;
        s.failed=false;
        if(!this.desiredSet.has(s))return;
        this.task=this.refine(s,true);
        await this.task;
      });
    } finally {
      if (!this.disposed) {
        this.active--;
        if (requestId===s.requestId) s.loading=false;
      }
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed=true;
    for (const s of this.sectors) { this.cancelLoad(s); this.releaseSector(s); }
    this.active=0;
    this.residentMaterials.forEach(material=>material.dispose());
    this.residentMaterials.clear();
    this.onChange=()=>{};
  }
}

/** Stream a small landmark or an elongated landscape detail on approach.
 * The static envelope and the offline collision hierarchy stay resident. */
export class NearbyDetail {
  private centre:Vector3;
  private generation=0;
  private state:'away'|'loading'|'ready'|'failed'='away';
  private disposed=false;

  constructor(private definition:Proximity,
    private assets:AssetLibrary,private attach:(scene:Group)=>void,
    private changed:()=>void,private onError:(message:string,retry:()=>Promise<void>)=>void,
    private failure='The Tower Hall furnishings could not be loaded.'){
    this.centre=new Vector3().fromArray(definition.centre);
  }

  get loading():boolean{return this.state==='loading';}

  distance(position:Vector3):number{
    const size=this.definition.halfSize;
    if(!size)return this.centre.distanceTo(position);
    return Math.hypot(Math.max(0,Math.abs(position.x-this.centre.x)-size[0]),
      Math.max(0,Math.abs(position.y-this.centre.y)-size[1]),
      Math.max(0,Math.abs(position.z-this.centre.z)-size[2]));
  }

  approaching(position:Vector3):boolean{return this.distance(position)<=this.definition.enter;}

  update(position:Vector3):Promise<void>|undefined {
    if(this.disposed)return;
    const distance=this.distance(position);
    if(distance>this.definition.leave){
      if(this.state!=='away')this.release();
    }else if(distance<=this.definition.enter&&this.state==='away')return this.request();
  }

  private async request(propagate=false):Promise<void>{
    const generation=++this.generation;
    this.state='loading';
    try {
      const scene=await this.assets.load(this.definition.url);
      if(generation!==this.generation)return;
      this.attach(scene);
      this.state='ready';
      this.changed();
    } catch(e) {
      if(generation!==this.generation)return;
      this.assets.release(this.definition.url);
      this.state='failed';
      if(propagate)throw e;
      this.onError(this.failure,async()=>{
        if(this.state==='failed')await this.request(true);
      });
    }
  }

  private release():void {
    this.generation++;
    const attached=this.state==='ready';
    this.state='away';
    this.assets.release(this.definition.url);
    if(attached)this.changed();
  }

  dispose():void {this.disposed=true;this.release();}
}
