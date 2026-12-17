export type Vec3 = [number, number, number];
export type CameraMode = 'helicopter' | 'drone';
export type Quality = 'low' | 'balanced' | 'high';
export const lights = ['morning','daylight','evening','night'] as const;
export type LightPreset = typeof lights[number];
export type Stage = 'structure' | 'landmarks' | 'final';

export interface Bounds { min: Vec3; max: Vec3 }
export interface Viewpoint {
  id: string;
  title: string;
  subtitle: string;
  position: Vec3;
  target: Vec3;
  fov: number;
  /** Optional world-space focus point for a close-up at its saved pose. */
  subject?: Vec3;
  portrait?: { position:Vec3; target:Vec3; fov:number };
  light?: LightPreset;
  reference: string;
  category: 'panorama' | 'landmark' | 'landscape' | 'survey' | 'street';
}
export interface Sector {
  id: string;
  name: string;
  level: number;
  angles?: [number,number];
  houses?: number;
  bounds: Bounds;
  lods: { url: string; distance: number; kind: 'medium' | 'high' }[];
  collision: string;
  reconstruction: boolean;
  references: string[];
}
export interface Landmark {
  id: string;
  name: string;
  position: Vec3;
  viewpoint: string;
  reference: string;
  reconstruction: boolean;
}
export interface Proximity {
  url:string;
  centre:Vec3;
  halfSize?:Vec3;
  enter:number;
  leave:number;
}
export interface SceneManifest {
  version: 1;
  revision: string;
  units: 'metres';
  orientation: { east: '+X'; up: '+Y'; north: '-Z' };
  initialAssets: string[];
  landscapeDetail: string;
  region?: {osgiliath:[number,number];causeway:[number,number];harlond:[number,number]};
  interior?:Proximity;
  ascent?:Proximity;
  vegetation: string;
  vegetationDetail?: string;
  farmyards?: {position:Vec3; yaw:number; variant:number}[];
  population?: { path: string; figures?:string; counts: Record<string, number> };
  collisionGeometry: string;
  collisionIndex?: string;
  bounds: Bounds;
  levels: { id: number; radius: number; height: number; gateAngle: number; gatePosition: Vec3 }[];
  tunnels: {level:number;centre:Vec3;exitHalfWidth:number;clearWidth:number}[];
  sectors: Sector[];
  viewpoints: Viewpoint[];
  landmarks: Landmark[];
  counts: { houses: number; terraces: number; districts: number; authoredSurfaceSets: number; houseKits?: number; landscapeTrees?: number; horses?: number; population?: number };
  terrain?: {
    westernWalls?: {level:number; side:"north"|"south"; angle:number; length:number; cover:number}[];
    source: string; nearStep: number; distantStep: number; shoulder?: string;
    mindolluinPeak?: [east: number, south: number, crestElevation: number];
    ridgeSource?: string; whiteMountainsSpine?: [east: number, south: number, crestElevation: number][];
    placement?: string; reference?: string;
    precipice?: { source: string; axisX: number; footX: number; gapFromCitadelWall: number; reference: string };
    hillPatch?: { source: string; bounds: [west: number, east: number, north: number, south: number]; step: [east: number, south: number]; reference: string };
    rathDinen?: {
      source: string; fenHollen: [east: number, up: number, south: number]; hallowsGate: [east: number, up: number, south: number];
      road: { bends: number; length: number; grade: number; from: number; to: number; halfWidth: number; line: [east: number, up: number, south: number][] };
      street: { height: number; east: number; west: number; halfWidth: number; line: [east: number, south: number][] }; tombs: number; statues: number; reference: string;
    };
  };
  sources: Record<string, string>;
  assetBytes?: Record<string, number>;
  decodedBytes?: Record<string, number>;
}
export interface FrameStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  loadedSectors: number;
  resolution: string;
  speed: number;
}

export function validateManifest(value: unknown): SceneManifest {
  const fail=()=>{throw new Error('The scene index could not be read. Reload the page or check the local asset files.');};
  const vector=(v:unknown):v is Vec3=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  const bounds=(b:Bounds)=>b&&vector(b.min)&&vector(b.max)&&b.min.every((v,i)=>v<b.max[i]);
  const asset=(s:unknown)=>typeof s==='string'&&/^assets\/[a-z0-9-]+\.glb$/.test(s);
  if(!value||typeof value!=='object')return fail();
  const m = value as SceneManifest;
  if (m.version !== 1 || m.units !== 'metres' || !Array.isArray(m.levels) || m.levels.length !== 7 || !Array.isArray(m.viewpoints) || !m.viewpoints.length || !Array.isArray(m.sectors) || !Array.isArray(m.initialAssets) || !Array.isArray(m.landmarks) || !bounds(m.bounds) || !m.sources || !m.counts || !m.revision) return fail();
  if(m.region!==undefined&&(!m.region||[m.region.osgiliath,m.region.causeway,m.region.harlond]
    .some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))))return fail();
  if(m.population!==undefined&&(!m.population||m.population.path!=='population.json'||!m.population.counts||
    Object.values(m.population.counts).some(count=>!Number.isInteger(count)||count<0)))return fail();
  if(m.orientation?.east!=='+X'||m.orientation.up!=='+Y'||m.orientation.north!=='-Z')return fail();
  for(const nearby of [m.interior,m.ascent]){
    if(nearby===undefined)continue;
    if(!nearby||!asset(nearby.url)||!vector(nearby.centre)||
      !Number.isFinite(nearby.enter)||!Number.isFinite(nearby.leave)||
      nearby.enter<=0||nearby.enter>=nearby.leave||
      nearby.halfSize!==undefined&&(!vector(nearby.halfSize)||nearby.halfSize.some(v=>v<0)))return fail();
  }
  if(m.population?.figures!==undefined&&!asset(m.population.figures))return fail();
  if(m.vegetationDetail!==undefined&&!asset(m.vegetationDetail))return fail();
  if(m.farmyards!==undefined&&(!Array.isArray(m.farmyards)||m.farmyards.some(f=>
    !f||!vector(f.position)||!Number.isFinite(f.yaw)||!Number.isInteger(f.variant)||f.variant<0||f.variant>3
  )))return fail();
  if(!m.initialAssets.length||!m.initialAssets.every(asset)||![m.collisionGeometry,m.landscapeDetail,m.vegetation].every(asset))return fail();
  for(const [i,l] of m.levels.entries()){
    if(l.id!==i+1||!vector(l.gatePosition)||![l.radius,l.height,l.gateAngle].every(Number.isFinite)||l.radius<=0)return fail();
    if(i>0&&(l.radius>=m.levels[i-1].radius||l.height<=m.levels[i-1].height))return fail();
  }
  for(const s of m.sectors){
    if(s.angles&&(!Array.isArray(s.angles)||s.angles.length!==2||!s.angles.every(Number.isFinite)||s.angles[0]>=s.angles[1]))return fail();
    if(!s.id||!bounds(s.bounds)||!Number.isInteger(s.level)||s.level<1||s.level>7||!Array.isArray(s.lods)||!s.lods.some(l=>l.kind==='high')||!s.lods.every(l=>asset(l.url)&&l.distance>0)||!asset(s.collision))return fail();
  }
  if(m.decodedBytes&&Object.values(m.decodedBytes).some(v=>!Number.isSafeInteger(v)||v<=0))return fail();
  for (const v of m.viewpoints) {
    if (v.subject!==undefined&&!vector(v.subject)) throw new Error('Invalid focus point.');
    if (v.portrait && (!vector(v.portrait.position)||!vector(v.portrait.target)||!Number.isFinite(v.portrait.fov)||v.portrait.fov<10||v.portrait.fov>100)) throw new Error('Invalid portrait framing.');
    if (v.light!==undefined&&!lights.includes(v.light)) throw new Error('Invalid viewpoint light.');
    if (!v.id || !vector(v.position) || !vector(v.target) || !Number.isFinite(v.fov)||v.fov<10||v.fov>100) throw new Error('A saved viewpoint has invalid coordinates.');
  }
  if(new Set(m.viewpoints.map(v=>v.id)).size!==m.viewpoints.length||new Set(m.sectors.map(s=>s.id)).size!==m.sectors.length)return fail();
  if(m.landmarks.some(l=>!vector(l.position)||!m.viewpoints.some(v=>v.id===l.viewpoint)))return fail();
  return m;
}

declare global {
  interface Window { minasLocalAsset?: (path:string) => string|undefined }
}
export const assetURL = (path: string) => globalThis.window?.minasLocalAsset?.(path) ?? `${import.meta.env.BASE_URL}${path}`;
