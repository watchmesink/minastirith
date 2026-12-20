import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { CollisionWorld } from '../../src/collision';
import { preparePath, travel, type PopulationPath } from '../../src/population-path';
import { BenchmarkFlight } from '../../src/benchmark';
import { compose, defences, sequence } from '../../src/tour';
import { address, houseId, houseView, plots, plan } from '../../src/districts';
import { cutwaterAxes } from '../../src/renderer/cutwaters';
import { riverCentre } from '../../src/geography';
import { chamberOrbit, frameView } from '../../src/camera-path';
import { staff } from '../../src/watchman';
import type { PopulationData } from '../../src/life';

const manifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
const decoded=gunzipSync(readFileSync('public/assets/collision-index.bin.gz'));
const world=new CollisionWorld(manifest.bounds);
const index=decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength);
world.loadIndex(index);
describe('exported city collision',()=>{
  it('rejects truncated collision indexes',()=>{
    expect(()=>new CollisionWorld(manifest.bounds).loadIndex(new ArrayBuffer(4))).toThrow();
  });
  it('reaches every house, stair and court from the corresponding street',()=>{
    // Test the same compressed collision hierarchy used by the browser.
    // Four sweeps approximate a walking body, including its ankles.
    type Point=[number,number,number];
    const routes:[number,string,...Point[]][]=JSON.parse(readFileSync('assets/source/entrances.json','utf8'));
    const traveller=new CollisionWorld(manifest.bounds,.24);
    traveller.loadIndex(index);
    const visited:Record<string,Set<number>>={};
    const failures:string[]=[];
    const p=new Vector3(),q=new Vector3(),delta=new Vector3();
    for(const [id,kind,...points] of routes){
      (visited[kind]??=new Set()).add(id);
      for(const dy of [.43,.84,1.27,1.64]){
        p.fromArray(points[0]);
        p.y+=dy;
        if(traveller.intersects(p))failures.push(`${kind} ${id} street`);
        for(const path of [points.slice(1),points.slice(0,-1).reverse()]){
          for(const point of path){
            q.fromArray(point);
            q.y+=dy;
            if(traveller.move(p,delta.subVectors(q,p))||p.distanceTo(q)>.001){
              failures.push(`${kind} ${id} height ${dy} at ${point}`);
              p.copy(q);
            }
          }
        }
      }
    }
    expect(visited.tower.size).toBe(manifest.counts.towers);
    expect(visited.front.size).toBe(manifest.counts.houses);
    expect(visited.wing.size).toBe(manifest.counts.wings);
    expect(visited.stair.size).toBe(manifest.counts.outsideStairs);
    expect(visited.vacant.size).toBe(manifest.counts.emptyCourts);
    expect(failures.slice(0,8)).toEqual([]);
  },25000);
  it('sees every mapped entrance and roof from an unobstructed camera position',()=>{
    expect(plan.homes.length).toBe(manifest.counts.houses);
    expect(plan.vacant.length).toBe(manifest.counts.emptyCourts);
    const errors:string[]=[];
    for(let i=0;i<plots.length;i++)for(const suffix of ['','-roof']){
      const id=houseId(i)+suffix;
      const view=houseView(id,manifest)!;
      const origin=new Vector3().fromArray(view.position);
      const target=new Vector3().fromArray(view.target);
      const subject=new Vector3().fromArray(view.subject!);
      if(!view||address(id)!==i||world.intersects(origin)||world.occluded(origin,subject)||
         origin.distanceTo(target)<6||target.clone().sub(origin).normalize()
          .dot(subject.sub(origin).normalize())<(suffix ? Math.cos((view.fov*.5-3)*Math.PI/180) : .99999))errors.push(id);
    }
    expect(errors).toEqual([]);
  });
  it('can walk through all the arched cross lanes at the centre and both edges',()=>{
    const lanes=manifest.routes.archedLanes;
    expect(lanes).toHaveLength(manifest.counts.crossLaneArches);
    const person=new CollisionWorld(manifest.bounds,.24);
    person.loadIndex(index);
    const angles=new Set<number>(lanes.map((p:{angle:number})=>p.angle));
    expect(angles.size).toBeGreaterThan(8);
    for(const a of angles){
      for(const x of [-1.41,0,1.41]){
        const at=(r:number)=>new Vector3(r*Math.cos(a)+x*Math.sin(a),1.62,r*Math.sin(a)-x*Math.cos(a));
        const p=at(262.4);
        expect(person.intersects(p)).toBe(false);
        expect(person.move(p,at(297.8).sub(p)),'angle '+a).toBe(false);
      }
    }
  });
  it('sweeps each published lane including all returns and corners near shops, arches and stables',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const pedestrian=new CollisionWorld(manifest.bounds,.309);
    const horse=new CollisionWorld(manifest.bounds,.426);
    for(const body of [pedestrian,horse])body.loadIndex(index);
    const p=new Vector3(),tangent=new Vector3(),probe=new Vector3();
    let total=0;
    for(const item of data.paths){
      if(!/^(street-|cross-lane-|yard-|stable-apron|market-errands|grand-route|errand-riders|east-road|harlond-wharf|pier-guard-round|pier-guard-messages)/.test(item.id))continue;
      const agents=data.agents.filter((a:{path:string})=>a.path===item.id);
      const lanes=new Set<number>(agents.map((a:{lane?:number})=>a.lane??0));
      for(const width of lanes){
        const path=preparePath(item,width);
        const mounted=agents.some((a:{kind:string;lane?:number})=>a.kind==='rider'&&(a.lane??0)===width);
        const body=mounted?horse:pedestrian;
        const heights=mounted?[.59,1.123,1.52,1.876,2.315]:[.48,1.365,1.69];
        const offsets=mounted?[-.875,0,.875]:[0];
        for(let s=0;s<path.total;s+=.155){
          const yaw=travel(path,s,p,tangent);
          for(const offset of offsets)for(const h of heights){
            if(offset&&h>1.53)continue;
            probe.set(p.x+offset*Math.sin(yaw),p.y+h,p.z+offset*Math.cos(yaw));
            if(body.intersects(probe))throw Error(item.id+' lane '+width+' blocked near '+probe.toArray());
          }
          total++;
        }
      }
    }
    expect(total).toBeGreaterThan(350000);
  },30000);

  it('passes every seat, lantern and kerb on the walk at the Houses of Healing',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const id='healing-garden';
    const {points,closed}=data.paths.find((p:{id:string})=>p.id===id);
    expect(closed).toBe(true);
    const walkers=data.agents.filter((a:{path:string})=>a.path===id);
    expect(walkers).toHaveLength(2);
    expect(walkers[0].speed).toBe(walkers[1].speed);
    expect(Math.abs(walkers[0].offset-walkers[1].offset)).toBeCloseTo(.5,2);
    const body=new CollisionWorld(manifest.bounds,.318);
    body.loadIndex(index);
    const p=new Vector3(),q=new Vector3();
    for(const height of [.344,.554,.911,1.397,1.631]){
      for(let i=0;i<points.length;i++){
        p.fromArray(points[i]);p.y+=height;
        q.fromArray(points[(i+1)%points.length]);q.y+=height;
        if(body.move(p,q.sub(p)))throw Error('Garden obstruction at step '+i+' height '+height);
      }
    }
  });
  it('supports continuous two-way patrols through the towers of the seven curtain walls',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const patrols=data.paths.filter((p:{id:string})=>p.id.startsWith('wall-patrol-'));
    // Two flanks, three stretches per middle ring, two on the sixth,
    // then six intervals between the towers of the Citadel.
    expect(patrols).toHaveLength(2+4*3+2+6);
    const body=new CollisionWorld(manifest.bounds,.298);
    body.loadIndex(index);
    const p=new Vector3(),a=new Vector3(),b=new Vector3();
    const drop=new Vector3(0,-.5,0);
    let count=0;
    for(const item of patrols){
      const {id,points,closed}=item;
      expect(closed).toBe(true);
      for(let k=0;k<points.length/2;k++)expect(points[k+1]).toEqual(points[points.length-1-k]);
      const lanes=new Set<number>(data.agents.filter((s:{path:string})=>s.path===id).map((s:{lane:number})=>s.lane));
      expect(lanes.size).toBe(1);
      for(const width of [0,...lanes]){
        const path=preparePath(item,width);
        for(let d=0;d<path.total;d+=.28){
          travel(path,d,a,b);
          const grade=a.y;
          p.copy(a);p.y+=.4;
          if(!body.move(p,drop)||Math.abs(p.y-grade-.3)>.004)
            throw Error(id+' has no deck at '+p.x+', '+grade+', '+p.z);
          for(const h of [.315,.91,1.38,1.89]){
            p.copy(a);p.y+=h;
            if(body.intersects(p))throw Error(id+' is obstructed at '+p.toArray());
          }
          count++;
        }
      }
    }
    expect(count).toBeGreaterThan(60000);
  },25000);
  it('crosses all ten round towers and both bastion throats at full camera clearance',()=>{
    const sweep=(from:Vector3,to:Vector3)=>{
      for(const [a,b] of [[from,to],[to,from]]){
        const p=a.clone();
        expect(world.intersects(p),String(p.toArray())).toBe(false);
        expect(world.move(p,b.clone().sub(p)),String(p.toArray())).toBe(false);
        expect(p.distanceTo(b)).toBeLessThan(.001);
      }
    };
    for(const level of manifest.levels.slice(1,6))for(const angle of [.52,2.02]){
      const a=-Math.sign(level.gateAngle)*angle;
      const r=level.radius-1.78;
      const at=(x:number)=>new Vector3(r*Math.cos(a)+x*Math.sin(a),level.height+9.18+1.54,
                                       r*Math.sin(a)-x*Math.cos(a));
      sweep(at(-5.4),at(5.4));
    }
    for(const sign of [-1,1]){
      const r=manifest.levels[0].radius,a=sign*35.25/r;
      const at=(z:number)=>new Vector3((r+z)*Math.cos(a),16.28+1.56,(r+z)*Math.sin(a));
      sweep(at(-2.39),at(15));
    }
  });
  it('gives each new guard solid footing and a view down the approach',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const posts=data.paths.filter((p:{id:string})=>/^(bastion|gate-[2-6])-watch-/.test(p.id));
    expect(posts).toHaveLength(12);
    const guard=new CollisionWorld(manifest.bounds,.31);
    guard.loadIndex(index);
    for(const {id,points:[[x,y,z]]} of posts){
      for(const h of [.33,.85,1.32,1.69])
        expect(guard.intersects(new Vector3(x,y+h,z)),id).toBe(false);
      const eye=new Vector3(x,y+1.68,z);
      // The line-of-sight query omits its final 65 mm to let a marker
      // sit on a wall. Cross the deck by more than that tolerance.
      expect(world.occluded(eye,eye.clone().setY(y-.1)),id).toBe(true);
      if(id.startsWith('bastion')){
        for(const target of [340,342,344]){
          const cart=new Vector3(target,1.26,0);
          expect(world.occluded(eye,cart),id+' '+target).toBe(false);
          expect(world.occluded(eye.clone().setY(y+1.17),cart),id).toBe(true);
        }
      }else{
        const ramp=manifest.routes.ramps[Number(id.split('-')[1])-2];
        expect(world.occluded(eye,new Vector3().fromArray(ramp.landing).setY(y+1.4)),id).toBe(false);
      }
    }
  });
  it('plants the spear of each sentry on stone clear of merlons and copings',()=>{
    const data:PopulationData=JSON.parse(readFileSync('public/population.json','utf8'));
    const posts=data.agents.filter(a=>a.kit==='watchman');
    expect(posts).toHaveLength(18);
    const probe=new CollisionWorld(manifest.bounds,.051);
    probe.loadIndex(index);
    for(const a of posts){
      const [x,y,z]=data.paths.find(p=>p.id===a.path)!.points[0];
      if(a.watch){
        const eye=new Vector3(x,y+1.61*a.scale,z);
        for(const target of a.watch)
          expect.soft(world.occluded(eye,new Vector3(...target)),a.path+' looking at '+target).toBe(false);
      }
      const c=Math.cos(a.yaw!),s=Math.sin(a.yaw!);
      const p=new Vector3(x+a.scale*(c*staff[0]+s*staff[1]),y,z+a.scale*(c*staff[1]-s*staff[0]));
      // Include the ray query's 65 mm end offset in both directions.
      const point=(h:number)=>p.clone().setY(y+h);
      expect.soft(world.occluded(point(.13),point(-.086)),a.path+' support').toBe(true);
      expect.soft(world.occluded(point(.13),point(-.044)),a.path+' foot').toBe(false);
      for(let h=.082;h<2.1*a.scale;h+=.02){
        if(probe.intersects(point(h))){
          expect.soft(false,a.path+' obstructed at '+h).toBe(true);
          break;
        }
      }
    }
  });
  it('clears steps, towers and the cloister on all four changes of post in the Citadel',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const routes=data.paths.filter((p:{id:string})=>p.id.startsWith('citadel-guard-round-'));
    expect(routes).toHaveLength(4);
    let count=0;
    const p=new Vector3(),q=new Vector3();
    const body=new CollisionWorld(manifest.bounds,.369);
    body.loadIndex(index);
    for(const {points,id,closed} of routes){
      expect(closed).toBe(true);
      const group=data.agents.filter((a:{path:string})=>a.path===id);
      count+=group.length;
      expect(group.every((a:{kind:string;speed:number;lane?:number})=>
        a.kind==='guard'&&a.speed===group[0].speed&&a.lane===undefined)).toBe(true);
      for(const height of [.393,.88,1.34,1.795])for(let i=0;i<points.length;i++){
        p.fromArray(points[i]);p.y+=height;
        q.fromArray(points[(i+1)%points.length]);q.y+=height;
        if(body.intersects(p)||body.move(p,q.sub(p)))throw Error(id+' obstruction at '+i+' height '+height);
      }
    }
    expect(count).toBe(15);
  });

  it('looks over the east sill to the gateway and both tower roofs, clear of the rock',()=>{
    const eye=new Vector3(247.36,215.05,0);
    for(const [x,y,z] of [[316,28,0],[319,32.5,-13],[319,32.5,13]]){
      const end=new Vector3(x,y,z);
      expect(world.occluded(eye,end)).toBe(false);
      expect(world.occluded(new Vector3(245,215.05,0),end)).toBe(true);
    }
  });
  it.each(['northWalk','storesWalk'])('walks %s at eye level through the actual exported doors',key=>{
    const precinct=manifest.citadel.royalPrecinct;
    const route:[number,number,number][]=precinct[key];
    const traveller=new CollisionWorld(manifest.bounds,.48);
    traveller.loadIndex(index);
    expect(route.length).toBeGreaterThan(8);
    const way=route.map(([x,y,z])=>new Vector3(x,y+1.58,z));
    const p=way[0].clone();
    expect(traveller.intersects(p)).toBe(false);
    for(const target of [...way.slice(1),...way.slice(0,-1).reverse()]){
      const detail=key+' near '+target.toArray();
      const hit=traveller.move(p,target.clone().sub(p));
      expect(hit,detail).toBe(false);
      expect(p.distanceTo(target),detail).toBeLessThan(.001);
    }
  });
  it('looks over Anduin from all three northern windows, only above the deep sill',()=>{
    const {northChamberFloor:floor,northWindows}=manifest.citadel.royalPrecinct;
    expect(northWindows).toHaveLength(3);
    // The upper water on the far half of the river, inside its two banks.
    // The southern curve and the Osgiliath crossing are in other directions.
    const lens=new CollisionWorld(manifest.bounds,.48);
    lens.loadIndex(index);
    const bend=new Vector3(riverCentre(-21000)+140,-4.69,-21000);
    for(const [x,z] of northWindows){
      const eye=new Vector3(x-1.068,floor+.94,z+1.911);
      expect(world.occluded(eye,bend)).toBe(true);
      eye.y+=.547;
      expect(lens.intersects(eye)).toBe(false);
      expect(world.occluded(eye,bend)).toBe(false);
    }
  });
  it('sees the eastern horizon from both arches of the ward above the sixth gate',()=>{
    const {floor,viewpoints,sills,level}=manifest.healing;
    expect(level).toBe(6);
    expect(sills).toHaveLength(2);
    expect(viewpoints).toHaveLength(2);
    for(const [i,point] of viewpoints.entries()){
      const eye=new Vector3().fromArray(point);
      const sill=new Vector3().fromArray(sills[i]);
      const plain=new Vector3(15000,3,eye.z);
      expect(eye.y-floor).toBeCloseTo(1.665,3);
      expect(sill.x).toBeGreaterThan(eye.x);
      expect(world.intersects(eye)).toBe(false);
      // The southern watch tower formerly hid this strip of the
      // horizon. Require a clear band across both window openings.
      for(const offset of [-750,-345,0,345,750]){
        plain.set(15000,3,eye.z+offset);
        // The northernmost ray grazes the west bank of the river.
        // Check the whole plain up to the Rammas and verify its actual
        // obstruction 14.63 km east. A point 2 m higher clears it.
        if(offset===-750){
          const ray=plain.clone().sub(eye);
          const at=(x:number)=>eye.clone().addScaledVector(ray,(x-eye.x)/ray.x);
          expect(world.occluded(eye,at(14630))).toBe(false);
          expect(world.occluded(eye,at(14642))).toBe(true);
          expect(world.occluded(eye,plain)).toBe(true);
          plain.y+=2;
        }
        expect(world.occluded(eye,plain)).toBe(false);
        plain.y=eye.y;
        expect(world.occluded(eye,plain)).toBe(false);
      }
      plain.set(15000,3,eye.z);
      eye.y=sill.y-.15;
      expect(world.occluded(eye,plain)).toBe(true);
    }
  });
  it('recognises Osgiliath at the Anduin bend from the seat above the gate',()=>{
    // V.1, the conversation after breakfast. Eye of a short visitor
    // seated 62 cm above the pavement, 22 cm above the parapet cap.
    const eye=new Vector3(246.34,214.61,0);
    const [x,z]=manifest.region.osgiliath;
    expect(Math.hypot(x-eye.x,z)/(3*1609.344)).toBeCloseTo(5,1);
    // Aim through the two surviving quay towers south of the crossing.
    // The grazing ray hits the intended masonry and no nearer hill,
    // pier, gate or ruin. The central span itself is broken.
    for(const side of [-1,1]){
      const centre=new Vector3(x+214*side,32,z+30);
      const direction=centre.clone().sub(eye).normalize();
      const before=centre.clone().addScaledVector(direction,-17);
      const beyond=centre.clone().addScaledVector(direction,23);
      expect(world.occluded(eye,before)).toBe(false);
      expect(world.occluded(eye,beyond)).toBe(true);
      expect(world.occluded(eye.clone().setY(214.26),before)).toBe(true);
    }
    for(const dz of [-1200,980]){
      const river=new Vector3(riverCentre(z+dz)+140,-4.69,z+dz);
      expect(world.occluded(eye,river)).toBe(false);
    }
  });
  it('lines up the Anduin wakes with the actual piers and leaves water under the fallen arches',()=>{
    const [x,z]=manifest.region.osgiliath;
    // Pass through each pier sideways below its spring. An intervening
    // bay must remain open at the same height, even below an intact deck.
    const axes=cutwaterAxes.filter(u=>Math.abs(u)<170);
    expect(axes.length).toBeGreaterThan(12);
    const ray=(u:number)=>world.occluded(new Vector3(x+u,-3.73,z-19),new Vector3(x+u,-3.73,z+19));
    for(let i=0;i<axes.length;i++){
      const u=axes[i];
      expect(ray(u),String(u)).toBe(true);
      if(i)expect(ray((u+axes[i-1])*.5),String(u)).toBe(false);
    }
    expect(world.occluded(new Vector3(x-24,1,z),new Vector3(x+24,1,z))).toBe(false);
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
  it('flies both ways up twenty stair flights, across the five posterns and onto the walks',()=>{
    const traveller=new CollisionWorld(manifest.bounds,.48);
    traveller.loadIndex(index);
    const mark=(r:number,a:number,y:number)=>new Vector3(r*Math.cos(a),y,r*Math.sin(a));
    const offset=new Vector3(0,1.65,0),delta=new Vector3();
    const follow=(path:Vector3[],label:string)=>{
      for(const foot of path){
        const low=foot.clone(),high=foot.clone();
        high.y+=.127;low.y-=.232;
        if(!world.occluded(high,low))throw Error(label+' unsupported at '+foot.toArray());
      }
      for(const route of [path,path.slice().reverse()]){
        const eye=route[0].clone().add(offset);
        for(const foot of route){
          delta.copy(foot).add(offset).sub(eye);
          if(traveller.move(eye,delta))throw Error(label+' obstructed at '+foot.toArray());
        }
      }
    };
    expect(manifest.routes.stairs).toHaveLength(5);
    for(const s of manifest.routes.stairs){
      const lower=manifest.levels[s.level-1],upper=manifest.levels[s.level];
      for(const sign of [-1,1]){
        const path:Vector3[]=[];
        const per=Math.floor(s.steps/(s.landings+1));
        const start=s.centre+sign*s.startOffset;
        const tread=(s.radius*s.startOffset-s.halfLanding-s.landings*s.landingRun)/s.steps;
        let run=0;
        for(let i=0;i<=s.steps;i++){
          const y=lower.height+(upper.height-lower.height)*i/s.steps;
          path.push(mark(s.radius,start-sign*run/s.radius,y));
          if(i&&i%per===0&&i/per<=s.landings){
            run+=s.landingRun;
            path.push(mark(s.radius,start-sign*run/s.radius,y));
          }
          run+=tread;
        }
        path.push(mark(s.radius,s.centre,upper.height));
        for(let j=0;j<=60;j++){
          const r=s.radius-j*.117;
          const y=upper.height-.08*Math.min(1,Math.max(0,upper.radius-r)/4.3);
          path.push(mark(r,s.centre,y));
        }
        follow(path,'postern '+s.posternLevel+' / '+sign);
        // Verify the empty arch and the stone in its haunch, independently
        // of following the centre of the passage at normal viewing height.
        const angle=s.centre+sign*1.092/upper.radius;
        const across=(h:number)=>world.occluded(mark(s.radius,angle,upper.height+h),
                                                mark(upper.radius-4.8,angle,upper.height+h));
        expect(across(s.spring+.12)).toBe(false);
        expect(across(s.spring+.98)).toBe(true);
        const turn=sign*(s.walkStart+(s.walkRun+s.walkTurn*.416)/s.walkRadius);
        const stair:Vector3[]=[];
        for(let j=0;j<=s.walkSteps;j++){
          const f=j/s.walkSteps;
          stair.push(mark(s.walkRadius,sign*(s.walkStart+f*s.walkRun/s.walkRadius),
                          lower.height+(s.walkHeight-lower.height)*f));
        }
        stair.push(mark(s.walkRadius,turn,s.walkHeight));
        for(let j=1;j<=16;j++)stair.push(mark(s.walkRadius+j*.122,turn,s.walkHeight));
        follow(stair,'wall walk '+s.level+' / '+sign);
      }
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
  it('sees through eight narrow lights from the upper room, above its floor and below its cap',()=>{
    const eye=chamberOrbit.target.clone().setY(291.86);
    for(let k=0;k<8;k++){
      const a=(k+.5)*Math.PI/4;
      const across=new Vector3(Math.cos(a),0,-Math.sin(a));
      const beyond=eye.clone().addScaledVector(new Vector3(Math.sin(a),0,Math.cos(a)),5.7);
      expect(world.occluded(eye,beyond),'open '+k).toBe(false);
      expect(world.occluded(eye,beyond.clone().addScaledVector(across,.94)),'pier '+k).toBe(true);
      expect(world.occluded(eye.clone().setY(291.22),beyond.clone().setY(291.22)),'sill '+k).toBe(true);
      expect(world.occluded(eye.clone().setY(294.77),beyond.clone().setY(294.77)),'spandrel '+k).toBe(true);
    }
    const west=eye.clone().setX(-12.16);
    expect(world.occluded(west,west.clone().setY(289.9))).toBe(true);
    expect(world.occluded(west,west.clone().setY(297.7))).toBe(true);
    expect(world.occluded(eye,eye.clone().setY(290.98))).toBe(true);
  });
  it('keeps the entire close orbit clear of marble, black crystal and columns',()=>{
    const lens=new CollisionWorld(manifest.bounds,.48);
    lens.loadIndex(index);
    const {target,min,max,polar}=chamberOrbit;
    const sample=new Vector3();
    let blocked=0;
    for(let k=0;k<96;k++)for(let t=0;t<=12;t++)for(let s=0;s<=6;s++){
      sample.setFromSphericalCoords(min+(max-min)*s/6,t/12*polar,2*Math.PI*k/96).add(target);
      if(lens.intersects(sample))blocked++;
    }
    expect(blocked).toBe(0);
  });
  it('clears the collision mesh throughout every wide-to-portrait adjustment',()=>{
    const lens=new CollisionWorld(manifest.bounds,.48);
    lens.loadIndex(index);
    for(const view of manifest.viewpoints){
      for(let i=0;i<=58;++i){
        const aspect=1.36-i*.015;
        const {position}=frameView(view,aspect);
        // Preserve the oversized 1.15 m margin for every general shot.
        // For the enclosed close orbit test the actual camera radius.
        const test=view.id==='anor'?lens:world;
        expect(test.intersects(position),view.id+' at '+aspect.toFixed(3)).toBe(false);
      }
    }
  });
  it('passes the narrow outcrop between the two Hill of Guard framings',()=>{
    const view=manifest.viewpoints.find((v:{id:string})=>v.id==='high-ledge');
    const a=frameView(view,1.36).position,b=frameView(view,.49).position;
    const space=new CollisionWorld(manifest.bounds,1.35);
    space.loadIndex(index);
    const p=new Vector3();
    for(let i=0;i<=2048;i++){
      expect(space.intersects(p.lerpVectors(a,b,i/2048)),String(i)).toBe(false);
    }
  });

  it('keeps the whole camera sphere clear on every guided approach',()=>{
    const p=new Vector3(),bad=new Set<string>();
    for(const shot of [...sequence,...defences]){
      const view=manifest.viewpoints.find((v:{id:string})=>v.id===shot.id);
      for(let i=0;i<=58;++i){
        const {start,end}=compose(shot,view,1.36-i*.015);
        const n=Math.ceil(start.position.distanceTo(end.position)/.4);
        for(let k=0;k<=n;k++){
          p.lerpVectors(start.position,end.position,k/n);
          if(world.intersects(p)){bad.add(shot.id);break;}
        }
      }
    }
    expect([...bad]).toEqual([]);
  });
  it('protects the Rammas Echor in the surrounding landscape',()=>{
    const [x,z]=manifest.region.southGate;
    const p=new Vector3(x-86,3,z+25);
    expect(world.move(p,new Vector3(0,0,-50))).toBe(true);
    expect(p.z).toBeGreaterThan(z);
    // The neighbouring road reaches the other side through an open arch.
    const traveller=new Vector3(x,3,z+12);
    expect(world.move(traveller,new Vector3(0,0,-24))).toBe(false);
    expect(traveller.z).toBeCloseTo(z-12);
  });
  it('leaves a passage between the towers on the raised causeway',()=>{
    const [x,z]=manifest.region.causeway;
    const p=new Vector3(x-25,4,z+24.5);
    expect(world.move(p,new Vector3(50,0,-49))).toBe(false);
    expect(p.x).toBeCloseTo(x+25);
    for(const [a,b] of manifest.region.forts){
      const start=new Vector3(a-15,5,b+14.7);
      expect(world.move(start,new Vector3(30,0,-29.4))).toBe(true);
    }
  });
  it('protects the old White Tree at close range',()=>{
    // Enter the trunk from the open west. The old approach began
    // inside the lip of the basin after the tree was brought closer.
    const [x,z]=manifest.citadel.royalPrecinct.whiteTree;
    const p=new Vector3(x-5,215.6,z);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(9,0,0))).toBe(true);
    expect(p.x).toBeLessThan(x-world.radius);
    expect(world.intersects(p)).toBe(false);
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
  it('climbs the steps, crosses the porch and walks between the stone tables in the House of the Stewards',()=>{
    const level=manifest.terrain.rathDinen.street.height;
    const path=[[0,level],[4.12,level],[6.88,level+1.038],[11.3,level+1.038],
                [15.1,level+1.038],[21.5,level+1.038]];
    for(const direction of [path,path.slice().reverse()]){
      for(const x of [-393.55,-393,-392.45]){
        const [z,y]=direction[0];
        const p=new Vector3(x,y+1.66,z);
        expect(world.intersects(p)).toBe(false);
        for(const [z,y] of direction.slice(1)){
          const next=new Vector3(x,y+1.66,z);
          expect(world.move(p,next.clone().sub(p)),JSON.stringify({x,y,z})).toBe(false);
          expect(p.distanceTo(next)).toBeLessThan(.001);
          expect(world.occluded(p,p.clone().setY(y-.21))).toBe(true);
        }
      }
    }
    const middle=new Vector3(-393,level+2.6,18);
    expect(world.occluded(middle,middle.clone().setY(level+18))).toBe(false);
    expect(world.occluded(middle,middle.clone().setY(level+22))).toBe(true);
    for(const x of [-396.93,-389.07]){
      const top=new Vector3(x,level+3.1,18-.406);
      expect(world.occluded(top,top.clone().setY(level+1.73))).toBe(true);
    }
  });
  it('keeps the Hallows gate shut and the winding road between its walls',()=>{
    const gate=manifest.terrain.rathDinen.hallowsGate;
    const p=new Vector3(gate[0]+6,gate[1]+2,0);
    expect(world.intersects(p)).toBe(false);
    expect(world.move(p,new Vector3(-12,0,0))).toBe(true);
    expect(p.x).toBeGreaterThan(gate[0]);
    // Push sideways off the road, across its local direction.
    const road=manifest.terrain.rathDinen.road;
    // Both gates are kept shut. Traverse the entire lane between their
    // outer thresholds, including the inside of each balustraded bend.
    const eye=new Vector3(),next=new Vector3();
    const points=road.line.slice(1,-1);
    eye.fromArray(points[0]);
    eye.y+=1.67;
    expect(world.intersects(eye)).toBe(false);
    for(const point of [...points.slice(1),...points.slice(0,-1).reverse()]){
      next.fromArray(point);
      next.y+=1.67;
      expect(world.move(eye,next.clone().sub(eye)),String(point)).toBe(false);
      expect(eye.distanceTo(next)).toBeLessThan(.001);
    }
    // The openings through both towers actually meet the gallery.
    const walk=gate[1]+6.4+1.421;
    eye.set(gate[0],walk+1.68,-6.42);
    expect(world.intersects(eye)).toBe(false);
    expect(world.move(eye,new Vector3(0,0,12.84))).toBe(false);
    for(let i=-6;i<=6;i++)
      expect(world.occluded(new Vector3(gate[0],walk+.27,i),new Vector3(gate[0],walk-.2,i))).toBe(true);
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
  it('walks from the end of the ascent past the fountain to the prow seat and back',()=>{
    const {paths,agents}:{paths:PopulationPath[];agents:{path:string;lane:number}[]}=
      JSON.parse(readFileSync('public/population.json','utf8'));
    const ascent=paths.find(p=>p.id==='grand-route')!.points;
    const watch=paths.find(p=>p.id==='pier-guard-messages')!;
    const outward=watch.points.slice(0,watch.points.length/2+1);
    expect(outward.map(([x,,z])=>[x,z])).toEqual(plan.prowWalk);
    expect(outward[0][0]).toBeLessThan(60);
    expect(outward.at(-1)![0]).toBeGreaterThan(240);
    const points:PopulationPath['points']=[ascent[ascent.length/2],...outward,[245,213.45,0]];
    const eye=new Vector3(),next=new Vector3();
    const foot=new CollisionWorld(manifest.bounds,.05);
    foot.loadIndex(index);
    eye.fromArray(points[0]);eye.y+=1.64;
    expect(world.intersects(eye)).toBe(false);
    for(const point of [...points.slice(1),...points.slice(0,-1).reverse()]){
      next.fromArray(point);next.y+=1.64;
      expect(world.move(eye,next.clone().sub(eye)),String(point)).toBe(false);
      expect(eye.distanceTo(next)).toBeLessThan(.001);
    }
    // Sample the centreline up to the seat as well as both guard lanes
    // and their return arcs. The central strip rises 20 mm above the flags.
    const walk=preparePath({id:'court-to-seat',points,closed:false});
    const patrol=preparePath(watch,agents.find(a=>a.path===watch.id)!.lane);
    const p=new Vector3(),tangent=new Vector3(),drop=new Vector3(0,-.35,0);
    for(const route of [walk,patrol])for(let s=0;s<route.total;s+=.16){
      travel(route,s,p,tangent);
      const probe=p.clone();probe.y+=.21;
      expect(foot.move(probe,drop),String(p.toArray())).toBe(true);
      expect(Math.abs(probe.y-p.y-.052)).toBeLessThan(.022);
    }
  });

  it('keeps the watch above the prow on the actual paving, clear of the cutting and cornice',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const routes=data.paths.filter((s:{id:string})=>/^pier-guard-(post|round)/.test(s.id));
    expect(routes).toHaveLength(14);
    for(const {points,id} of routes){
      const a=new Vector3(...points[0]),b=new Vector3(...(points[1]??points[0]));
      for(let k=0;k<=(points.length>1?54:0);k++){
        const p=a.clone().lerp(b,k/54);
        for(const lane of points.length===1?[0]:[-.83,.83]){
          const body=p.clone().add(new Vector3(0,1.41,lane));
          expect(world.intersects(body),id).toBe(false);
          expect(world.move(body,new Vector3(0,-.81,0)),id).toBe(true);
          expect(body.y-p.y,id).toBeCloseTo(1.152,2);
        }
      }
    }
  });

  it('stands sentries, shoppers and street walkers on solid ground in open space',()=>{
    const population=JSON.parse(readFileSync('public/population.json','utf8'));
    const paths=new Map<string,number[][]>(population.paths.map((path:{id:string;points:number[][]})=>[path.id,path.points]));
    const standing=[...paths.keys()].filter(id=>/^(gate-sentry|tree-guard|citadel-guard|hall-guard|stall-\d+-shopper)-\d+$/.test(id));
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
    const top=route.findIndex(([x,y])=>x<57&&y>213.5);
    const start=route.findIndex(point=>point[1]>195);
    const {portal,gate}=manifest.citadel;
    expect(top).toBeGreaterThan(start);
    expect(Math.hypot(...[0,1,2].map(i=>route[top][i]-[56,213.61,0][i]))).toBeLessThan(.01);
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
  it('has a flush approach, sill and court beneath the Seventh Gate, even at the edges',()=>{
    const foot=new CollisionWorld(manifest.bounds,.04);
    foot.loadIndex(index);
    const p=new Vector3(),drop=new Vector3(0,-.155,0);
    // Cutting from (132,205) to (84,213.36), then the last 25 cm onto
    // the marble paving. Its perimeter lies on a 192-sided polygon.
    for(const z of [-4.76,-2.9,-.62,0,.62,2.9,4.76]){
      let previous=0;
      const angle=2*Math.PI/192;
      const mid=(Math.floor(Math.asin(Math.abs(z)/81.8)/angle)+.5)*angle;
      const rim=(81.8*Math.cos(angle/2)-Math.abs(z)*Math.sin(mid))/Math.cos(mid);
      for(let i=0;i<=180;i++){
        const x=89-i*.05;
        const y=x>84?213.36-(x-84)*8.36/48:213.36+.25*Math.min(1,(84-x)/(84-rim));
        p.set(x,y+.106,z);
        expect(foot.move(p,drop)).toBe(true);
        if(Math.abs(p.y-y-.042)>.006||(i&&Math.abs(p.y-previous)>.023))
          throw Error('Step in the gateway at '+[x,z]+' expected '+y+' got '+(p.y-.042));
        previous=p.y;
      }
    }
  });
  it('sweeps both wheel tracks, cart corners and horse clear of walls on the delivery circuit',()=>{
    const data=JSON.parse(readFileSync('public/population.json','utf8'));
    const teams=data.agents.filter((a:{path:string})=>a.path==='deliveries');
    expect(teams).toHaveLength(6);
    expect(teams.every((a:{kind:string;speed:number;lane?:number})=>
      a.kind==='cart'&&a.speed===teams[0].speed&&a.lane===undefined)).toBe(true);
    const path=preparePath(data.paths.find((p:{id:string})=>p.id==='deliveries'));
    expect(path.closed).toBe(true);
    expect(path.total).toBeGreaterThan(1600);
    const body=new CollisionWorld(manifest.bounds,.356);
    body.loadIndex(index);
    const p=new Vector3(),tangent=new Vector3(),spot=new Vector3();
    let prior=0;
    for(let d=0;d<path.total;d+=.121){
      const yaw=travel(path,d,p,tangent),c=Math.cos(yaw),s=Math.sin(yaw);
      if(d>0&&Math.cos(yaw-prior)<.985)throw Error('Discontinuous turn after '+d+' m');
      prior=yaw;
      for(const x of [0,-.89,.89])for(const z of x?[.07,-1.64,-2.59]:[1.116,2.113,3.047]){
        for(const h of z<1?[.471,1.05,1.86]:[.43,1.33]){
          spot.set(p.x+x*c+z*s,p.y+h,p.z-x*s+z*c);
          if(body.intersects(spot))throw Error('Obstruction at '+spot.toArray());
        }
      }
    }
  },12000);
  it('keeps carts, riders and walkers on separate clear routes below the Citadel',()=>{
    const population=JSON.parse(readFileSync('public/population.json','utf8'));
    const body=new CollisionWorld(manifest.bounds,.48);
    body.loadIndex(index);
    const p=new Vector3(),q=new Vector3();
    const routes=population.paths.filter((path:{id:string})=>
      ['grand-route','street-6','errand-riders','deliveries'].includes(path.id));
    expect(routes).toHaveLength(4);
    for(const {id,points} of routes){
      const top=Math.max(...points.map((v:number[])=>v[1]));
      if(id==='errand-riders')expect(top).toBeCloseTo(177.825,2);
      if(id==='deliveries'){
        // The return arc now lies on the eastern carriageway, beyond
        // the square. All points inside the gate remain in circle I.
        expect(points.filter(([x]:number[])=>x<=316).every(([,y]:number[])=>y<.1)).toBe(true);
        expect(top).toBeLessThan(.19);
      }
      p.fromArray(points[0]);p.y+=1.48;
      for(const point of points.slice(1)){
        q.fromArray(point);q.y+=1.48;
        if(body.move(p,q.clone().sub(p)))throw Error('Blocked '+id+' near '+point);
        p.copy(q);
      }
    }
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
