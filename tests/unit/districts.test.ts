import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { levels, markers } from '../../src/city-plan';
import { address, floorArea, houseId, plan, plots } from '../../src/districts';
import { sourceNote } from '../../src/view-notes';
import type { SceneManifest } from '../../src/types';

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const scene:SceneManifest=read('public/scene-manifest.json');
const views=scene.viewpoints;

describe('north-up survey of the seven circles',()=>{
  it('has a live view and a source or an inference for every place and every level',()=>{
    expect(markers.length).toBe(scene.levels.length);
    expect(levels.length).toBe(scene.levels.length);
    for(const id of [...levels.map(p=>p[2]),...markers.flat().map(p=>p.view)]){
      const view=views.find(p=>p.id===id);
      expect(view,id).toBeDefined();
      expect(sourceNote(view!)[1],id).not.toEqual(view!.subtitle);
    }
    for(const mark of markers[6]){
      if(mark.shape&&mark.shape!=='lawn')expect(plan.sites[mark.shape].length).toBeGreaterThan(0);
    }
    expect(plan.towers).toHaveLength(7);
    expect(plan.tiers[5].stores).toHaveLength(17);
    expect(plan.tiers[5].annexes).toHaveLength(9);
    const [hall,house,feast]=markers[6];
    expect(house.location[0]).toBeLessThan(hall.location[0]);
    expect(feast.location[1]).toBeLessThan(hall.location[1]);
    expect(plan.sites.lodging.length).toBe(7);
  });
  it('uses the exported plot dimensions, upper storeys, wings and stair returns',()=>{
    const houses=read('assets/source/house-layout.json');
    const empty=read('assets/source/ancient-courts.json');
    expect(plots.length).toBe(houses.length+empty.length);
    for(const [i,p] of plots.entries()){
      const house=houses[i]??empty[i-houses.length];
      const [x,z,w,d,yaw]=p.box;
      expect(p.level).toBe(house.level+1);
      expect(x).toBeCloseTo(house.position[0],3);
      expect(z).toBeCloseTo(house.position[2],3);
      expect(yaw).toBeCloseTo(house.yaw,6);
      expect([w,d,p.floors]).toEqual(house.kit?.slice(0,3)??[house.width,house.depth,0]);
      if(house.wing)expect(p.wing).toEqual([house.wing.width,house.wing.depth,house.wing.floors]);
      expect(!!p.stair).toBe(!!house.stairs);
      expect(p.raised??0).toBe(house.addedFloors??0);
      if(p.court)expect(floorArea(p)).toBe(0);
      expect(address(houseId(i))).toBe(i);
    }
    expect(plots.reduce((total,p)=>total+floorArea(p),0)).toBeCloseTo(282804.46,2);
    expect(plots.filter(h=>h.wing)).toHaveLength(125);
    expect(plots.filter(h=>h.stair)).toHaveLength(46);
    expect(plots.reduce((s,p)=>s+(p.raised??0),0)).toBe(556);
    expect(new Set(plan.homes.map(p=>p.roof)).size).toBe(15);
    expect(plan.tiers[0].arches).toHaveLength(16);
  });
  it('joins the five lower ramps to the alternating gates and the upper viaduct to the covered way',()=>{
    for(let k=1;k<=5;k++){
      const [x,z]=plan.tiers[k-1].climb.at(-1)!;
      const {radius,gateAngle}=scene.levels[k];
      expect(Math.hypot(x,z)).toBeCloseTo(radius,1);
      expect(Math.atan2(z,x)).toBeCloseTo(gateAngle,4);
      expect(markers[k].find(marker=>marker.view.endsWith('-gate'))!.location).toEqual([x,z]);
    }
    expect(plan.tiers[5].climb.at(-1)).toEqual(plan.tunnel[0]);
    expect(plan.tunnel.at(-1)).toEqual(plan.cut[0]);
    expect(plan.cut.at(-1)).toEqual([84,0]);
    const length=(line:number[][])=>line.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-line[i][0],z-line[i][1]),0);
    expect(length(plan.tunnel)).toBeCloseTo(81.09,1);
    expect(length(plan.cut)).toBeCloseTo(48,1);
    expect(plan.tiers[5].road!.some(([x,z])=>Math.hypot(x,z)>112.6)).toBe(true);
  });
});
