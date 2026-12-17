import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { validateManifest } from '../../src/types';
import { districtDistance } from '../../src/assets';
import { eastRoadZ, harbourRoadZ, northRoadX, riverCentre } from '../../src/geography';
import { PerspectiveCamera, Vector3 } from 'three';
import { rangeBounds, rangeGeometry, shadowRange, RangeSelector } from '../../src/renderer/ranges';

const manifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
describe('scene specification',()=>{
  it('keeps the distant range beyond the survey while preserving its bends and southern reach',()=>{
    const mesh=rangeGeometry();
    const box=rangeBounds;
    expect(mesh.boundingBox!.max.x).toBe(8192);
    expect(mesh.boundingBox!.max.z).toBe(9216);
    expect(box.min.x).toBeGreaterThan(manifest.bounds.max[0]);
    expect(box.max.z).toBeGreaterThan(125000);
    expect(box.min.z).toBeLessThan(-125000);
    const spine=shadowRange.filter(([,z])=>Math.abs(z)<12000);
    expect(spine.length).toBeGreaterThan(1);
    expect(Math.min(...spine.map(([x])=>x))).toBeGreaterThan(66000);
    const v=mesh.getAttribute('position'),indices=mesh.index!;
    let overturned=0;
    for(let i=0;i<indices.count;i+=3){
      const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2);
      const normal=(v.getZ(b)-v.getZ(a))*(v.getX(c)-v.getX(a))
        -(v.getX(b)-v.getX(a))*(v.getZ(c)-v.getZ(a));
      if(!(normal>0))overturned++;
    }
    expect(overturned).toBe(0);
    mesh.dispose();
  });
  it('draws the eastern ridges back to front, refining the same ground through a long lens',()=>{
    const g=rangeGeometry(),selector=new RangeSelector(),eye=new PerspectiveCamera(51,1.6,.12,48000);
    eye.position.set(246.34,214.61,0);
    const aim=(x:number,z:number)=>{
      eye.lookAt(x,21,z);
      eye.updateMatrixWorld();
      selector.update(eye,g);
      const count=g.instanceCount,tiles=Array.from(selector.active.slice(0,count));
      expect(new Set(tiles).size).toBe(count);
      for(let i=1;i<count;i++)expect(tiles[i]>>5).toBeLessThanOrEqual(tiles[i-1]>>5);
      return tiles;
    };
    expect(aim(-1900,0)).toHaveLength(0);
    const wide=aim(18740,-15440);
    expect(wide.length).toBeGreaterThan(0);
    expect(wide.length).toBeLessThan(selector.active.length);
    const coarse=g.drawRange.count;
    eye.zoom=9;
    eye.updateProjectionMatrix();
    const close=aim(18740,-15440);
    expect(close.length).toBeGreaterThan(0);
    expect(close.length).toBeLessThan(wide.length);
    expect(close.every(t=>wide.includes(t))).toBe(true);
    expect(g.drawRange.count).toBeGreaterThan(coarse);
    expect(g.drawRange.start+g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
    g.dispose();
  });

  it('has exactly seven ascending circles, alternating gates, and metre orientation',()=>{
    const m=validateManifest(manifest);
    expect(m.levels).toHaveLength(7);
    expect(m.levels[6].height).toBe(213.36);
    expect(m.orientation).toEqual({east:'+X',up:'+Y',north:'-Z'});
    for(let i=2;i<6;i++)expect(m.levels[i].gateAngle*m.levels[i-1].gateAngle).toBeLessThan(0);
  });
  it('points to complete local GLB files with valid declared lengths',()=>{
    const m=validateManifest(manifest);
    const paths=new Set([...m.initialAssets,m.interior!.url,m.ascent!.url,m.collisionGeometry,m.landscapeDetail,m.vegetation,m.vegetationDetail!,m.population!.figures!,...m.sectors.flatMap(s=>s.lods.map(l=>l.url))]);
    for(const path of paths){
      expect(existsSync(`public/${path}`),path).toBe(true);
      const data=readFileSync(`public/${path}`);
      expect(data.readUInt32LE(0),path).toBe(0x46546c67);
      expect(data.readUInt32LE(8),path).toBe(data.length);
      expect(m.assetBytes[path],path).toBe(data.length);
      const gltf=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
      const bytes=gltf.bufferViews.reduce((sum:number,v:{byteLength:number})=>sum+v.byteLength,0);
      expect(m.decodedBytes?.[path],path).toBe(bytes);
      if(!path.includes('collision'))for(const mesh of gltf.meshes)for(const primitive of mesh.primitives)expect(primitive.attributes.TEXCOORD_0,`${path}: surface UVs`).toBeTypeOf('number');
    }
    if(m.population){
      expect(existsSync(`public/${m.population.path}`)).toBe(true);
      const population=JSON.parse(readFileSync(`public/${m.population.path}`,'utf8'));
      expect(population.agents).toHaveLength(m.counts.population);
      expect(population.counts).toEqual(m.population.counts);
    }
  });
  it('keeps distinct species, spray and timber bindings after GLB optimization',()=>{
    const b=readFileSync('public/'+manifest.vegetationDetail);
    const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
    const seen=new Map<string,string>();
    for(const m of g.meshes){
      expect(seen.has(m.name)).toBe(false);
      expect(m.primitives).toHaveLength(1);
      seen.set(m.name,g.materials[m.primitives[0].material].name);
    }
    for(const tree of ['pine_0','pine_1','pine_2','broad','cypress_0','cypress_1','cypress_2']){
      expect(seen.get(tree+'_sprays')).toBe('MT_bough');
      expect(seen.get(tree+'_wood')).toBe('MT_bark');
      for(const lod of ['middle','far'])expect(seen.get(tree+'_'+lod)).toBe('MT_copse');
    }
    for(const k of ['fern','hedge','grass'])expect(seen.get(k)).toBe('MT_'+k);
    for(const k of ['moss_0','moss_2','moss_3','boulder_0']){
      expect(seen.get(k)).toBe('MT_'+k.split('_')[0]);
      const mesh=g.meshes.find((s:{name:string})=>s.name===k);
      const primitive=mesh.primitives[0],span=g.accessors[primitive.attributes.POSITION];
      expect(span.min[1]).toBeLessThan(0);
      expect(span.max[1]).toBeGreaterThan(0);
      expect(g.accessors[primitive.indices].count/3).toBeLessThan(2100);
    }
  });

  it('shares the exported crossings with the renderer and planting rules',()=>{
    const {osgiliath,causeway,harlond,portGate,northGate,southGate,rammasLength}=manifest.region;
    expect(osgiliath[0]).toBeCloseTo(riverCentre(osgiliath[1]),4);
    expect(osgiliath[1]).toBeCloseTo(eastRoadZ(osgiliath[0]),4);
    expect(causeway[1]).toBeCloseTo(eastRoadZ(causeway[0]),4);
    expect(portGate[1]).toBeCloseTo(harbourRoadZ(portGate[0]),4);
    expect(harlond[1]).toBeCloseTo(harbourRoadZ(harlond[0]),4);
    for(const [x,z] of [northGate,southGate])expect(x).toBeCloseTo(northRoadX(z),4);
    expect(rammasLength).toBeGreaterThanOrEqual(30*1609.344);
    expect(manifest.region.causewayDistance).toBeCloseTo(12*1609.344,2);
  });
  it('accepts a safe optional population path and rejects unsafe paths or counts',()=>{
    expect(validateManifest({...manifest,population:{path:'population.json',counts:{citizen:4}}}).population?.counts.citizen).toBe(4);
    expect(()=>validateManifest({...manifest,population:{path:'../population.json',counts:{citizen:4}}})).toThrow('scene index');
    expect(()=>validateManifest({...manifest,population:{path:'population.json',counts:{citizen:-1}}})).toThrow('scene index');
  });
  it.each([null,{},[],{...manifest,levels:[]},{...manifest,orientation:{east:'-X',up:'+Y',north:'-Z'}}])('rejects a malformed manifest',value=>{
    expect(()=>validateManifest(value)).toThrow('scene index');
  });
  it('rejects invalid bounds, reversed release distances and non-finite focus marks',()=>{
    for(const patch of [{halfSize:[0,-1,0]},{halfSize:[1,NaN,1]},{enter:800,leave:320}]){
      expect(()=>validateManifest({...manifest,ascent:{...manifest.ascent,...patch}})).toThrow('scene index');
    }
    const m=structuredClone(manifest);
    m.viewpoints[0].subject=[100,10,Infinity];
    expect(()=>validateManifest(m)).toThrow('focus point');
  });
  it('rejects non-finite coordinates and missing collision assets',()=>{
    const m=structuredClone(manifest);m.viewpoints[0].position[0]=NaN;
    expect(()=>validateManifest(m)).toThrow('coordinates');
    expect(()=>validateManifest({...manifest,collisionGeometry:undefined})).toThrow();
  });
});

describe('district loading distances',()=>{
  it('does not treat the empty city centre as inside every district',()=>{
    expect(districtDistance(new Vector3(0,12,0),352,410,true,0,32)).toBeCloseTo(352);
  });
  it('accounts for radial, altitude and angular separation',()=>{
    expect(districtDistance(new Vector3(380,16,-20),352,410,true,0,32)).toBeCloseTo(0);
    expect(districtDistance(new Vector3(477,16,0),352,410,true,0,32)).toBeCloseTo(67);
    expect(districtDistance(new Vector3(380,132,0),352,410,true,0,32)).toBeCloseTo(100);
    expect(districtDistance(new Vector3(0,16,380),352,410,true,0,32)).toBeGreaterThan(350);
  });
  it('handles the angular wrap behind the mountain',()=>{
    const north=districtDistance(new Vector3(-380,16,.01),352,410,true,0,32);
    const south=districtDistance(new Vector3(-380,16,-.01),352,410,false,0,32);
    expect(north).toBeCloseTo(south);
    expect(north).toBeLessThan(380);
  });
});
