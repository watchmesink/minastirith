// Derive the illustrated survey directly from original GPU captures.
// See docs/RENDERER-3019.21.md for the capture commands. No grading,
// cropping, projected decoration or sharpening is applied to the pairs.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { writeAtlas } from './atlas-plots.mjs';
import './section.mjs';
import { PerspectiveCamera, Vector3 } from 'three';

const [current, previous, portrait, morning, evening, night, telescope] = process.argv.slice(2);
if (!telescope) throw Error('Pass seven capture directories. See docs/RENDERER-3019.21.md.');
const catalogue = JSON.parse(await readFile('assets/source/viewpoints.json','utf8'));
const out = 'docs/comparisons/3019.21';
await mkdir(out,{recursive:true});

async function read(folder, prefix = 'final', prior = false) {
  const file = join(folder, prior ? 'views.json' : prefix + '-captures.json');
  const {records,errors} = JSON.parse(await readFile(file,'utf8'));
  assert.deepEqual(errors,[], file);
  const shots = new Map();
  for (const r of records) {
    assert(!shots.has(r.view), 'Duplicate camera '+r.view);
    assert.equal(r.revision, prior?'3019.20':'3019.21');
    assert.equal(r.quality,'high');
    assert.equal(r.stage,'final');
    assert.deepEqual(r.viewport,r.renderSize);
    assert.equal(r.clipped,false, r.view+' intersects the collision mesh');
    assert.equal(prior?r.error:r.glError,0);
    assert(r.collisionReady);
    if (!prior) {
      assert.equal(r.samples,16);
      assert(Number.isFinite(r.moment) && r.moment>=0 && r.moment<=9216);
    }
    shots.set(r.view,r);
  }
  return {shots, file:id=>join(folder, prefix+'-'+id+'.png')};
}
const landscape = await read(current);
const before = await read(previous,'final',true);
const vertical = await read(portrait,'final-daylight');
const dawn = await read(morning,'final-morning');
const dusk = await read(evening,'final-evening');
const moon = await read(night,'final-night');
const distant = await read(telescope,'final-daylight-9x');

function same(a,b) {
  for (const k of ['position','target']) {
    const gap = Math.hypot(...a[k].map((v,i)=>v-b[k][i]));
    assert(gap<.00001, a.view+' differs in '+k+' by '+gap+' m');
  }
  assert.equal(a.fov,b.fov, a.view+' field of view');
}
function metrics(r) {
  const {view,position,target,fov,zoom=1,light,viewport,quality,samples,moment,glError,error,clipped,collisionReady} = r;
  return {view,position,target,fov,zoom,light,viewport,quality,samples,moment,glError:glError??error,clipped,collisionReady};
}
const records = c=>Array.from(c.shots.values(),metrics);
assert.deepEqual([...landscape.shots.keys()],catalogue.map(v=>v.id));
for (const s of catalogue) {
  const r=landscape.shots.get(s.id);
  same(r,s);
  assert.equal(r.light,s.light??'daylight');
  assert.equal(r.zoom,1);
}
for (const [id,r] of before.shots) {
  const now=landscape.shots.get(id);
  same(r,now);
  for(const field of ['viewport','renderSize','light','quality'])assert.deepEqual(r[field],now[field],id+' '+field);
}
assert.equal(before.shots.size,25);
for(const [c,light,zoom] of [[dawn,'morning',1],[dusk,'evening',1],[moon,'night',1],[distant,'daylight',9]]){
  for(const [id,r] of c.shots) {
    same(r,landscape.shots.get(id));
    assert.equal(r.light,light);
    assert.equal(r.zoom,zoom);
  }
}

async function publish(collection,id,prefix='',quality=90) {
  const source=collection.file(id);
  const r=collection.shots.get(id);
  assert(r,'Missing capture '+source);
  const picture=sharp(source);
  const {width,height}=await picture.metadata();
  assert.deepEqual([width,height],r.viewport);
  await picture.webp({quality,effort:5,smartSubsample:true}).toFile(join(out,prefix+id+'.webp'));
}
for (const id of before.shots.keys()) {
  await publish(before,id,'before-',86);
  await publish(landscape,id);
}
for (const id of [
    'paved-way','second-gate','fourth-street','fifth-street','merethrond','seventh-gate','north-room','north-way',
    'mess','cloister','stores','north-window','five-leagues','osgiliath','track','brook','service-yards'
  ]) await publish(landscape,id);
await publish(vertical,'high-ledge','vertical-',92);
for(const [c,prefix] of [[dawn,'morning-'],[dusk,'evening-'],[moon,'night-']]){
  await publish(c,'tree',prefix);
  await publish(c,'watch',prefix);
}
for(const id of ['north-window','five-leagues'])await publish(distant,id,'9x-');
const report={
  revision:'3019.21', previous:'5544384', cameras:records(landscape), paired:records(before),
  vertical:records(vertical), morning:records(dawn), evening:records(dusk), night:records(moon), telescope:records(distant),
  matches:'Same position and target to 0.01 mm, field of view, light preset, quality, viewport and drawing buffer. 3019.21 holds one simulation instant for each photograph. Earlier poses can differ.'
};
await writeFile('docs/validation/views-3019.21.json',JSON.stringify(report,null,2)+'\n');
console.log('Verified',report.cameras.length,'views and',report.paired.length,'matched cameras.');

// Project the measured positions into the camera used for the plate.
// The roof ridges and the coping sit above the paving in perspective.
const manifest=JSON.parse(await readFile('public/scene-manifest.json','utf8'));
const survey=JSON.parse(await readFile('docs/validation/plan-3019.21.json','utf8'));
const {citadel,circles}=survey;
const view=landscape.shots.get('seventh-plan');
const [w,h]=view.viewport;
const camera=new PerspectiveCamera(view.fov,w/h,.15,48000);
camera.position.set(...view.position);
camera.lookAt(...view.target);
camera.updateMatrixWorld(true);
function project([east,south],up) {
  const point=new Vector3(east,up,south).project(camera);
  return [Math.round((point.x+1)*w/2),Math.round((1-point.y)*h/2)];
}
const s=citadel.stations;
const [gateX,gateY,gateZ]=manifest.citadel.gate;
const stations=[
  project(s.tower,citadel.summit),project(s.residence,244),project(s.feastHall,237),
  project(s.fountain,citadel.court+.7),project([gateX,gateZ],gateY+23),
  project(s.northGuestHouse,238),project(s.guardMess,236),
  project([0,58],228),project([6.38,-28],citadel.court),project([s.northDoor[0],s.northDoor[2]],220)
];
const towers=manifest.citadel.towers.map(({position:[x,,z],top})=>project([x,z],top));
const levels=circles.map((c,i)=>{
  const l=manifest.levels[i],floors=Object.keys(c.floors).map(Number);
  assert.equal(c.circle,l.id);
  return [c.buildings,c.unoccupied,Math.min(...floors),Math.max(...floors),l.height,l.radius,c.estimatedPeople];
});
const total=key=>circles.reduce((sum,c)=>sum+c[key],0);
const net=(total('footprint')*.35+(total('gross')-total('footprint'))*.9)*.8*.94;
assert.equal(total('buildings'),manifest.counts.houses);
assert.equal(total('unoccupied'),manifest.counts.emptyCourts);
assert.equal(Math.round(net/6.5),total('estimatedPeople'));
const data={levels,stations,towers,net:+net.toFixed(2),paired:report.paired.map(r=>r.view)};
await writeAtlas(data,survey,out);
