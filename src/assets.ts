import { Box3, Group, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Materials } from './materials';
import { assetURL } from './types';
import type { SceneManifest, Sector } from './types';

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
        let capacity = 65536;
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
        buffer = temp.buffer.slice(0, bytes);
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
  lastUsed: number;
  inner: number;
  outer: number;
  fade: { value: number };
  highMaterials?: MeshStandardMaterial[];
}

/** Distance to a city's annular district, including its finite angular extent. */
export function districtDistance(position: Vector3, inner: number, outer: number, north: boolean, minY: number, maxY: number): number {
  const angle = Math.atan2(position.z, position.x);
  const dy=Math.max(minY-position.y,0,position.y-maxY);
  const lo=north?-2.28:0, hi=north?0:2.28;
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
  private loadedCountValue = 0;
  private enabled = true;
  private threshold = 210;
  private maxLoaded = 8;
  private lastUpdate = 0;
  private lastPosition = new Vector3();
  private lowMaterials = new Set<MeshStandardMaterial>();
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
      const state:SectorState={ definition, low, bounds: new Box3(new Vector3().fromArray(definition.bounds.min),new Vector3().fromArray(definition.bounds.max)), loading: false, requestId: 0, failed: false, lastUsed: 0,
        inner:manifest.levels[definition.level]?.radius ?? 0, outer:manifest.levels[definition.level-1].radius, fade:{value:0} };
      const clones = new Map<MeshStandardMaterial,MeshStandardMaterial>();
      low.forEach(object=>this.dissolve(object,state,false,clones));
      clones.forEach(material=>this.lowMaterials.add(material));
      return state;
    });
  }

  get loadedCount(): number { return this.loadedCountValue; }
  get loadingCount(): number { return this.active; }
  setQuality(quality: string): void {
    this.enabled = quality !== 'low';
    this.threshold = quality === 'high' ? 360 : 210;
    this.maxLoaded = quality === 'low' ? 0 : quality === 'high' ? 10 : 8;
    if (this.lastUpdate) this.update(this.lastPosition);
  }

  update(position: Vector3): void {
    if (this.disposed) return;
    this.lastPosition.copy(position);
    const time = performance.now();
    const delta = this.lastUpdate ? Math.min(1,(time-this.lastUpdate)/600) : 1;
    this.lastUpdate=time;
    // Reuse distance entries array to avoid per-frame allocations.
    const entries = this.distanceEntries;
    entries.length = 0;
    for (let i = 0; i < this.sectors.length; i++) {
      const s = this.sectors[i];
      entries.push({s, distance: districtDistance(position,s.inner,s.outer,s.definition.id.endsWith('north'),s.bounds.min.y,s.bounds.max.y)});
    }
    entries.sort((a,b)=>a.distance-b.distance);
    // Reuse desired set.
    this.desiredSet.clear();
    if (this.enabled) {
      let count = 0;
      for (const {s, distance} of entries) {
        if (distance >= this.threshold * (s.high && s.fade.value>0 ? 1.14 : 1.15)) break;
        if (count >= this.maxLoaded) break;
        this.desiredSet.add(s);
        count++;
      }
    }
    const desired = this.desiredSet;
    for (const s of this.sectors) if (s.loading && !desired.has(s)) this.cancelLoad(s);
    for (const {s,distance} of entries) {
      const show = desired.has(s) && distance < this.threshold * (s.fade.value>0 ? 1.14 : 1);
      if (!s.high) continue;
      const wasHighVisible = s.fade.value>0;
      const wasLowVisible = s.fade.value<1;
      s.fade.value = Math.max(0,Math.min(1,s.fade.value+(show?delta:-delta)));
      s.high.visible = s.fade.value>0;
      s.low.forEach(o=>o.visible=s.fade.value<1);
      if (show) s.lastUsed = time;
      // The dissolve uniform changes only the color pass. Shadow casters
      // change when either mesh crosses a visibility boundary.
      if (wasHighVisible !== s.high.visible || wasLowVisible !== (s.fade.value<1)) this.onChange();
      if (!desired.has(s) && s.fade.value===0) this.releaseSector(s);
    }
    const evict = () => {
      // Build candidates inline to avoid filter().
      let best: {s: SectorState; distance: number} | null = null;
      for (const entry of entries) {
        const es = entry.s;
        if (!es.high || desired.has(es)) continue;
        if (!best) { best = entry; continue; }
        const cmp = Number(es.high!.visible) - Number(best.s.high!.visible);
        if (cmp !== 0) { if (cmp < 0) best = entry; continue; }
        const cmp2 = es.lastUsed - best.s.lastUsed;
        if (cmp2 !== 0) { if (cmp2 < 0) best = entry; continue; }
        if (entry.distance > best.distance) best = entry;
      }
      if (!best) return false;
      this.releaseSector(best.s);
      return true;
    };
    while (this.loadedCount+this.active>this.maxLoaded && evict()) { /* Honour the budget after a quality change. */ }
    for (const {s} of entries) {
      if (!desired.has(s) || s.high || s.loading || s.failed || this.active>=2) continue;
      while (this.loadedCount+this.active>=this.maxLoaded && evict()) { /* Make room before loading. */ }
      if (this.loadedCount+this.active<this.maxLoaded) void this.refine(s);
    }
  }

  private dissolve(root:Object3D,state:SectorState,high:boolean,clones=new Map<MeshStandardMaterial,MeshStandardMaterial>()):Map<MeshStandardMaterial,MeshStandardMaterial> {
    root.traverse(object=>{
      if(!(object instanceof Mesh))return;
      const old=Array.isArray(object.material)?object.material:[object.material];
      const materials=old.map(source=>{
        const existing=clones.get(source);
        if(existing)return existing;
        const material=(source as MeshStandardMaterial).clone();clones.set(source,material);
        material.onBeforeCompile=shader=>{
          shader.uniforms.uDetail=state.fade;
          shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDetail;');
          shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
            float lodNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if (${high?'lodNoise >= uDetail':'lodNoise < uDetail'}) discard;
          `);
        };
        material.customProgramCacheKey=()=>high?'detail-dissolve-high':'detail-dissolve-low';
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
    if (this.disposed || !this.enabled || s.loading || s.high) return;
    // Use a local array to avoid concurrent modification with update()'s shared distanceEntries.
    const entries: {s: SectorState; distance: number}[] = [];
    for (let i = 0; i < this.sectors.length; i++) {
      const state = this.sectors[i];
      entries.push({s: state, distance: districtDistance(this.lastPosition,state.inner,state.outer,state.definition.id.endsWith('north'),state.bounds.min.y,state.bounds.max.y)});
    }
    entries.sort((a,b)=>a.distance-b.distance);
    // Build ranked set inline.
    const ranked = new Set<SectorState>();
    let count = 0;
    for (const {s: state, distance} of entries) {
      if (distance >= this.threshold * (state.high && state.fade.value>0 ? 1.14 : 1.15)) break;
      if (count >= this.maxLoaded) break;
      ranked.add(state);
      count++;
    }
    if (!ranked.has(s)) return;
    while (this.loadedCount+this.active>=this.maxLoaded) {
      // Find victim inline to avoid filter().
      let victim: SectorState | null = null;
      for (const other of this.sectors) {
        if (!other.high || ranked.has(other)) continue;
        if (!victim || other.lastUsed < victim.lastUsed) victim = other;
      }
      if (!victim) return;
      this.releaseSector(victim);
    }
    const requestId=++s.requestId;
    s.loading=true; this.active++;
    try {
      const scene = await this.assets.load(this.highUrl(s));
      if (this.disposed || requestId!==s.requestId) return;
      this.materials.apply(scene);
      s.highMaterials=[...this.dissolve(scene,s,true).values()];
      // Do not hide the complete distant mesh before the replacement exists.
      s.high=scene; s.failed=false; s.lastUsed=performance.now();
      scene.visible=false;
      this.root.add(scene); this.loadedCountValue++; this.onChange();
    } catch(error) {
      if (this.disposed || requestId!==s.requestId || (error instanceof DOMException && error.name==='AbortError')) return;
      s.failed=true;
      if(propagate)throw error;
      this.onError(`${s.definition.name} could not be refined. Its distant view is still available.`, async()=>{s.failed=false;await this.refine(s,true);});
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
    this.lowMaterials.forEach(material=>material.dispose());
    this.lowMaterials.clear();
    this.onChange=()=>{};
  }
}
