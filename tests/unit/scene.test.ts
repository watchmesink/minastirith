import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { validateManifest } from '../../src/types';
import { districtDistance } from '../../src/assets';
import { Vector3 } from 'three';

const manifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
describe('scene specification',()=>{
  it('has exactly seven ascending circles, alternating gates, and metre orientation',()=>{
    const m=validateManifest(manifest);
    expect(m.levels).toHaveLength(7);
    expect(m.levels[6].height).toBe(213.36);
    expect(m.orientation).toEqual({east:'+X',up:'+Y',north:'-Z'});
    for(let i=2;i<6;i++)expect(m.levels[i].gateAngle*m.levels[i-1].gateAngle).toBeLessThan(0);
  });
  it('points to complete local GLB files with valid declared lengths',()=>{
    const m=validateManifest(manifest);
    const paths=new Set([...m.initialAssets,m.interior!.url,m.collisionGeometry,m.landscapeDetail,m.vegetation,...m.sectors.flatMap(s=>s.lods.map(l=>l.url))]);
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
  it('accepts a safe optional population path and rejects unsafe paths or counts',()=>{
    expect(validateManifest({...manifest,population:{path:'population.json',counts:{citizen:4}}}).population?.counts.citizen).toBe(4);
    expect(()=>validateManifest({...manifest,population:{path:'../population.json',counts:{citizen:4}}})).toThrow('scene index');
    expect(()=>validateManifest({...manifest,population:{path:'population.json',counts:{citizen:-1}}})).toThrow('scene index');
  });
  it.each([null,{},[],{...manifest,levels:[]},{...manifest,orientation:{east:'-X',up:'+Y',north:'-Z'}}])('rejects a malformed manifest',value=>{
    expect(()=>validateManifest(value)).toThrow('scene index');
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
