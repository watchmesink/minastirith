import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { CollisionWorld } from '../../src/collision';
import { BenchmarkFlight } from '../../src/benchmark';

const manifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
const decoded=gunzipSync(readFileSync('public/assets/collision-index.bin.gz'));
const world=new CollisionWorld(manifest.bounds);
const index=decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength);
world.loadIndex(index);
describe('exported city collision',()=>{
  it('rejects truncated collision indexes',()=>{
    expect(()=>new CollisionWorld(manifest.bounds).loadIndex(new ArrayBuffer(4))).toThrow();
  });
  it('opens the seven staggered gateways at their recorded positions',()=>{
    for(const level of manifest.levels){
      const g=level.gateAngle,r=level.radius;
      const p=new Vector3((r+13)*Math.cos(g),level.height+4,(r+13)*Math.sin(g));
      const delta=new Vector3(-25*Math.cos(g),0,-25*Math.sin(g));
      const desired=p.clone().add(delta);world.move(p,delta);
      expect(p.distanceTo(desired),`gate ${level.id}: ${p.toArray()}`).toBeLessThan(.25);
    }
  });
  it('blocks flight through all ten western wall returns',()=>{
    expect(manifest.terrain.westernWalls).toHaveLength(10);
    for(const wall of manifest.terrain.westernWalls){
      const {height,radius:r}=manifest.levels[wall.level-1];
      const a=Math.sign(wall.angle)*(2.28+12/r);
      const dir=new Vector3(Math.cos(a),0,Math.sin(a));
      const p=dir.clone().multiplyScalar(r+6); p.y=height+5;
      expect(world.intersects(p),wall.side+wall.level).toBe(false);
      expect(world.move(p,dir.multiplyScalar(-14)),wall.side+wall.level).toBe(true);
      expect(Math.hypot(p.x,p.z)).toBeGreaterThan(r);
    }
  });
  it('permits flight through the five tunnels across the rock prow',()=>{
    for(const tunnel of manifest.tunnels){
      const p=new Vector3(...tunnel.centre);p.z=tunnel.exitHalfWidth;
      world.move(p,new Vector3(0,0,-tunnel.exitHalfWidth*2));
      expect(p.z,`prow tunnel ${tunnel.level}`).toBeCloseTo(-tunnel.exitHalfWidth,1);
    }
  });
  it('starts every saved viewpoint outside collision surfaces',()=>{
    for(const view of manifest.viewpoints)expect(world.intersects(new Vector3().fromArray(view.position)),view.id).toBe(false);
  });
  it('protects the Rammas Echor in the surrounding landscape',()=>{
    const p=new Vector3(2275,3,5775);
    expect(world.move(p,new Vector3(0,0,-50))).toBe(true);
    expect(p.z).toBeGreaterThan(5750);
  });
  it('protects the old White Tree at close range',()=>{
    const p=new Vector3(40,216,0);
    expect(world.move(p,new Vector3(-8,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(36.8);
  });
  it('opens the two thresholds of the Tower Hall and keeps the royal seats solid',()=>{
    const p=new Vector3(12,216.2,0);
    expect(world.move(p,new Vector3(-42,0,0))).toBe(false);
    expect(p.x).toBeCloseTo(-30);
    const seat=p.clone();
    expect(world.move(seat,new Vector3(-4,0,0))).toBe(true);
    expect(world.intersects(new Vector3(-32.95,214.95,0))).toBe(true);
    expect(world.intersects(new Vector3(-38.2,218,0))).toBe(true);
    expect(world.move(p,new Vector3(42,0,0))).toBe(false);
    expect(p.x).toBeGreaterThan(10);
  });
  it('flies freely behind the Tower Hall, where the rock used to meet it',()=>{
    // Revision 3019.17: the Citadel stands free and the ground falls to the shoulder.
    const p=new Vector3(-40,265,-5),delta=new Vector3(-180,0,0);
    const desired=p.clone().add(delta);
    expect(world.intersects(p)).toBe(false);
    world.move(p,delta);
    expect(p.distanceTo(desired)).toBeLessThan(.25);
  });
  it('protects the precipice of Mindolluin at the end of the shoulder',()=>{
    const p=new Vector3(-380,300,0);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(-160,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(-530);
    expect(world.intersects(p)).toBe(false);
  });
  it('walks the walled Silent Street along the ridge from the gate to the Houses',()=>{
    const street=manifest.terrain.rathDinen.street;
    const line:[number,number][]=street.line;
    const p=new Vector3(line[0][0],street.height+1.4,line[0][1]);
    expect(world.intersects(p)).toBe(false);
    for(const [x,z] of line.slice(1)){
      const desired=new Vector3(x,p.y,z);
      world.move(p,desired.clone().sub(p));
      expect(p.distanceTo(desired),`at ${x}`).toBeLessThan(.25);
    }
    // Its walls stand close on either side.
    const q=new Vector3(line[6][0],street.height+1.4,line[6][1]);
    expect(world.move(q,new Vector3(0,0,-12))).toBe(true);
    expect(q.z).toBeGreaterThan(line[6][1]-street.halfWidth);
  });
  it('keeps the Hallows gate shut and the winding road between its walls',()=>{
    const gate=manifest.terrain.rathDinen.hallowsGate;
    const p=new Vector3(gate[0]+6,gate[1]+2,0);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(-12,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(gate[0]);
    // Push sideways off the road, across its local direction.
    const road=manifest.terrain.rathDinen.road;
    const [x,y,z]=road.line[6],[ax,,az]=road.line[5],[bx,,bz]=road.line[7];
    const t=new Vector3(bx-ax,0,bz-az).normalize(),n=new Vector3(-t.z,0,t.x);
    const q=new Vector3(x,y+1.4,z),start=q.clone();
    expect(world.intersects(q)).toBe(false);
    expect(world.move(q,n.clone().multiplyScalar(12))).toBe(true);
    expect(q.clone().sub(start).dot(n)).toBeLessThan(road.halfWidth);
  });
  it('protects orchard trunks without blocking the nearby approach',()=>{
    const planting=JSON.parse(readFileSync('assets/source/planting-layout.json','utf8'));
    const {position:[x,y,z]}=planting.find((tree:{zone:string})=>tree.zone==='orchard');
    const p=new Vector3(x+6,y+3,z);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(-12,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(x+1.15);
  });
  it('blocks flight through every free-standing tower among the circles',()=>{
    const spires=JSON.parse(readFileSync('assets/source/spire-layout.json','utf8'));
    expect(spires.length).toBeGreaterThanOrEqual(12);
    for(const {position:[x,y,z],height,radius} of spires){
      const length=Math.hypot(x,z),ux=x/length,uz=z/length;
      const p=new Vector3(x+ux*(radius+6),y+height/2,z+uz*(radius+6));
      expect(world.intersects(p),`approach to the tower at ${x}, ${z}`).toBe(false);
      expect(world.move(p,new Vector3(-ux*(radius+10),0,-uz*(radius+10))),`tower at ${x}, ${z}`).toBe(true);
      expect(Math.hypot(p.x-x,p.z-z),`tower at ${x}, ${z}`).toBeGreaterThan(radius*.84);
    }
  });
  it('stands sentries, shoppers and street walkers on solid ground in open space',()=>{
    const population=JSON.parse(readFileSync('public/population.json','utf8'));
    const paths=new Map<string,number[][]>(population.paths.map((path:{id:string;points:number[][]})=>[path.id,path.points]));
    const standing=[...paths.keys()].filter(id=>/^(gate-sentry|tree-guard|citadel-guard|hall-guard|stall-\d+-shopper)/.test(id));
    expect(standing).toHaveLength(4+4+4+2+18);
    const shopper=new CollisionWorld(manifest.bounds,.22);
    shopper.loadIndex(index);
    const spots=standing.map(id=>[id,paths.get(id)![0]] as const);
    for(let level=1;level<=6;level++)spots.push([`street-${level}`,paths.get(`street-${level}`)![20]]);
    for(const [id,[x,y,z]] of spots){
      // A shopper now stands within arm's reach of a solid counter. Check
      // their body clearance, then the original camera clearance in the aisle.
      const p=new Vector3(x,y+1.4,z);
      if(id.startsWith('stall-')){
        for(const h of [.3,.72,1.1,1.46])
          expect(shopper.intersects(new Vector3(x,y+h,z)),id).toBe(false);
        const radial=new Vector3(x,0,z).normalize();
        p.addScaledVector(radial,-.82);
        expect(world.intersects(p.clone().addScaledVector(radial,1.25)),id).toBe(true);
      }
      expect(world.intersects(p),id).toBe(false);
      expect(world.move(p,new Vector3(0,-.8,0)),id).toBe(true);
      if(id.startsWith('street-')){
        // The street finish is at h + .025, above the structural deck at h - .08.
        expect(p.y-y,id).toBeCloseTo(1.15-.105,2);
      }else{
        expect(p.y-y,id).toBeGreaterThan(1.05);
        expect(p.y-y,id).toBeLessThan(1.3);
      }
    }
  });
  it('climbs from the Citadel entrance through the lamp-lit tunnel and the Seventh Gate',()=>{
    const population=JSON.parse(readFileSync('public/population.json','utf8'));
    const route:number[][]=population.paths.find((path:{id:string})=>path.id==='grand-route').points;
    // The ascent ends by the fountain; the route then returns the same way.
    const top=route.findIndex(([x,y])=>x<51&&y>213.5);
    const start=route.findIndex(point=>point[1]>195);
    const {portal,gate}=manifest.citadel;
    expect(top).toBeGreaterThan(start);
    expect(Math.hypot(...[0,1,2].map(i=>route[top][i]-[50.5,213.61,0][i]))).toBeLessThan(.01);
    expect(route.slice(start,top).some(([x,y,z])=>Math.hypot(x-portal[0],y-portal[1],z-portal[2])<.5)).toBe(true);
    expect(route.slice(start,top).some(([x,y,z])=>Math.hypot(x-gate[0],y-gate[1],z-gate[2])<.5)).toBe(true);
    const p=new Vector3(),next=new Vector3();let worst=0,at=-1;
    p.set(route[start][0],route[start][1]+1.6,route[start][2]);
    expect(world.intersects(p)).toBe(false);
    for(let i=start+1;i<=top;i++){
      next.set(route[i][0],route[i][1]+1.6,route[i][2]);
      world.move(p,next.clone().sub(p));
      const error=p.distanceTo(next);if(error>worst){worst=error;at=i;}
      p.copy(next);
    }
    expect(worst,`approach obstruction at ${route[at]}`).toBeLessThan(.12);
  });
  it('protects the Seventh Gate towers and the cutting walls',()=>{
    const p=new Vector3(112,222,10);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(-24,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(99);
    const q=new Vector3(116,210,0);
    expect(world.intersects(q)).toBe(false);
    expect(world.move(q,new Vector3(0,0,12))).toBe(true);
    expect(q.z).toBeLessThan(5.2);
  });
  it('blocks flight through the roadside stable',()=>{
    const stable=manifest.landmarks.find((landmark:{id:string})=>landmark.id==='stables');
    const [x,y,z]=stable.position;
    const p=new Vector3(x,y+2,z+6);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(0,0,-20))).toBe(true);
    expect(p.z).toBeGreaterThan(z+3.4);
  });
  it('keeps the repeatable performance flight clear of walls and roofs',()=>{
    const flight=new BenchmarkFlight(45000,()=>{});const p=flight.positionCurve.getPoint(0),next=new Vector3(),step=new Vector3();
    let worst=0,at=0;
    for(let i=1;i<=6000;i++){
      flight.positionCurve.getPoint(i/6000,next);step.subVectors(next,p);
      world.move(p,step);const error=p.distanceTo(next);
      if(error>worst){worst=error;at=i/6000;}
      p.copy(next);
    }
    expect(worst,`route obstruction at t=${at.toFixed(4)}, displacement=${worst.toFixed(3)} m`).toBeLessThan(.12);
  });
});
