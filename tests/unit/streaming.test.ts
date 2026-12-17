import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { AssetLibrary, districtDistance, SectorStreamer, NearbyDetail } from '../../src/assets';
import type { Materials } from '../../src/materials';
import { validateManifest } from '../../src/types';

const manifest = validateManifest(JSON.parse(readFileSync('public/scene-manifest.json','utf8')));
const gate=new Vector3().fromArray(manifest.viewpoints.find(v=>v.id==='gate')!.position);
function setup(fittings=false){
  let time=100;
  vi.spyOn(performance,'now').mockImplementation(()=>time);
  const distant=new Group(),root=new Group(),live=new Map<string,Group>();
  for(const s of manifest.sectors){
    const part=new Group();part.userData.sector=s.id;distant.add(part);
    if(fittings)for(const name of ['gold','wood','metal','patina','glaze','stone']){
      part.add(new Mesh(new BufferGeometry(),new MeshStandardMaterial({name:'MT_'+name})));
    }
  }
  const assets={
    load:vi.fn(async (path:string)=>{const part=new Group();live.set(path,part);return part;}),
    release:vi.fn((path:string)=>{live.get(path)?.removeFromParent();live.delete(path);})
  };
  const error=vi.fn();
  const streamer=new SectorStreamer(manifest,root,assets as unknown as AssetLibrary,
    {apply(){},get:(name:string)=>new MeshStandardMaterial({name})} as unknown as Materials,distant,error);
  async function settle(p:Vector3){
    for(let i=0;i<12;i++){
      time+=600;
      streamer.update(p);
      expect(streamer.loadingCount).toBeLessThanOrEqual(1);
      await Promise.resolve();
      expect(streamer.geometryBytes).toBeLessThanOrEqual(streamer.limitBytes);
      expect(root.children.length).toBe(streamer.loadedCount);
    }
  }
  return {streamer,assets,root,distant,error,settle};
}
afterEach(()=>{vi.restoreAllMocks();});
describe('progressive districts',()=>{
  it('links one instance variant per fitting and holds it across district eviction',async()=>{
    const {root,distant,streamer}=setup(true);
    const release=vi.fn(),remove=vi.fn();
    const names:string[]=[];
    await streamer.prepareFittings(async group=>{
      for(const mesh of group.children){
        if(!(mesh instanceof InstancedMesh))throw Error('Expected a district sample');
        expect(mesh.geometry.getAttribute('color').itemSize).toBe(4);
        expect(mesh.count).toBe(1);
        expect(mesh.material.customProgramCacheKey()).toMatch(/-district$/);
        const shared=distant.getObjectByProperty('material',mesh.material);
        expect(!!shared).toBe(mesh.material.name!=='MT_produce');
        names.push(mesh.material.name);
        mesh.material.addEventListener('dispose',release);
        mesh.addEventListener('dispose',remove);
      }
    });
    expect(names.sort()).toEqual(['MT_glaze','MT_gold','MT_metal','MT_patina','MT_produce','MT_wood']);
    expect(root.children).toHaveLength(0);
    expect(remove).toHaveBeenCalledTimes(6);
    expect(release).not.toHaveBeenCalled();
    streamer.dispose();
    expect(release).toHaveBeenCalledTimes(6);
  });
  it('subdivides the rings without losing houses or wrapping through the back of the mountain',()=>{
    expect(manifest.sectors.reduce((n,s)=>n+s.houses!,0)).toBe(manifest.counts.houses);
    for(const s of manifest.sectors){
      const url=s.lods.find(l=>l.kind==='high')!.url;
      expect(manifest.decodedBytes![url]).toBeLessThan(24*1048576);
    }
    const p=new Vector3(300,0,0);
    expect(districtDistance(p,244,316,false,0,36,[0,.57])).toBe(0);
    expect(districtDistance(p,244,316,false,0,36,[.57,1.14])).toBeGreaterThan(155);
  });
  it('keeps within the decoded byte limit through viewpoint and quality changes',async()=>{
    const {streamer,root,distant,settle,error}=setup();
    for(const [quality,mib,max] of [['balanced',24,5],['high',42,8]] as const){
      streamer.setQuality(quality);
      expect(streamer.limitBytes).toBe(mib*1048576);
      for(const view of manifest.viewpoints){
        await settle(new Vector3().fromArray(view.position));
        expect(streamer.loadedCount).toBeLessThanOrEqual(max);
      }
    }
    await settle(gate);
    expect(streamer.loadedCount).toBeGreaterThan(0);
    expect(distant.children.some(part=>!part.visible)).toBe(true);
    streamer.setQuality('low');
    expect(streamer.geometryBytes).toBe(0);
    expect(root.children.length).toBe(0);
    expect(distant.children.every(part=>part.visible)).toBe(true);
    expect(error).not.toHaveBeenCalled();
    streamer.dispose();
  });
  it('keeps recovery active after an unsuccessful manual retry',async()=>{
    const {streamer,assets,error,settle}=setup();
    assets.load.mockRejectedValueOnce(new Error('offline'));
    await settle(gate);
    expect(error).toHaveBeenCalledTimes(1);
    const retry=error.mock.calls[0][1] as ()=>Promise<void>;
    assets.load.mockRejectedValueOnce(new Error('still offline'));
    await expect(retry()).rejects.toThrow('still offline');
    const before=streamer.loadedCount;
    await retry();
    expect(streamer.loadedCount).toBe(before+1);
    expect(streamer.geometryBytes).toBeLessThanOrEqual(streamer.limitBytes);
    streamer.dispose();
  });
  it('drops stale decodes and keeps the distant mesh visible while loading',async()=>{
    const {streamer,assets,distant,root}=setup();
    const street=new Vector3(309,5,0);streamer.update(street);streamer.update(street);
    expect(assets.load).toHaveBeenCalledTimes(1);
    expect(distant.children.every(part=>part.visible)).toBe(true);
    streamer.update(new Vector3(2000,900,0));
    await Promise.resolve();
    expect(assets.release).toHaveBeenCalledTimes(1);
    expect(root.children).toHaveLength(0);
    expect(streamer.loadingCount).toBe(0);
    streamer.dispose();
  });
});

describe('the southern climb',()=>{
  it('uses the whole trail, includes corners and releases after leaving its margin',async()=>{
    const assets={load:vi.fn(async()=>new Group()),release:vi.fn()};
    const attach=vi.fn(),changed=vi.fn(),err=vi.fn(),definition=manifest.ascent!;
    const trail=new NearbyDetail(definition,assets as unknown as AssetLibrary,attach,changed,err);
    const corner=new Vector3().fromArray(definition.centre).add(new Vector3().fromArray(definition.halfSize!));
    const outside=corner.clone().add(new Vector3(3,4,0));
    expect(trail.distance(outside)).toBeCloseTo(5);
    const margin=corner.clone().add(new Vector3((definition.enter+definition.leave)/2,0,0));
    await trail.update(margin);
    expect(assets.load).not.toHaveBeenCalled();
    for(const id of ['ascent','high-field','seedling']){
      const p=new Vector3().fromArray(manifest.viewpoints.find(v=>v.id===id)!.position);
      expect(trail.approaching(p)).toBe(true);
      await trail.update(p);
    }
    await trail.update(margin);
    expect(attach).toHaveBeenCalledTimes(1);
    expect(assets.release).not.toHaveBeenCalled();
    await trail.update(gate);
    expect(assets.release).toHaveBeenCalledWith(definition.url);
    expect(changed).toHaveBeenCalledTimes(2);
    expect(err).not.toHaveBeenCalled();
    trail.dispose();
  });
});

describe('the Tower Hall interior',()=>{
  it('prefetches from the forecourt and ignores the air above the vaults',()=>{
    const hall=new NearbyDetail(manifest.interior!,{} as AssetLibrary,vi.fn(),vi.fn(),vi.fn());
    for(const id of ['tree','throne','high-court','citadel']){
      const shot=manifest.viewpoints.find(v=>v.id===id)!;
      expect(hall.approaching(new Vector3().fromArray(shot.position)),id).toBe(true);
    }
    expect(hall.approaching(new Vector3(-20,330,0))).toBe(false);
    expect(hall.approaching(new Vector3(180,218,0))).toBe(false);
  });

  it('only loads by proximity, keeps a margin, releases, and cancels late responses',async()=>{
    const assets={load:vi.fn(async()=>new Group()),release:vi.fn()};
    const attach=vi.fn(),error=vi.fn();
    const hall=new NearbyDetail(manifest.interior!,assets as unknown as AssetLibrary,attach,vi.fn(),error);
    const near=new Vector3(-12,216,0),margin=new Vector3(160,224,0);
    await hall.update(gate);await hall.update(margin);
    expect(assets.load).not.toHaveBeenCalled();
    await hall.update(near);await hall.update(margin);
    expect(attach).toHaveBeenCalledTimes(1);
    expect(assets.release).not.toHaveBeenCalled();
    await hall.update(gate);
    expect(assets.release).toHaveBeenCalledWith(manifest.interior!.url);
    const pending=hall.update(near);
    hall.dispose();
    await pending;
    expect(attach).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
});
