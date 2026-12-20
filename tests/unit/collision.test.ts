import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { gzipSync } from 'node:zlib';
import { CollisionWorld, readCollisionIndex } from '../../src/collision';

function fixture(){
  const root=new Group();
  const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const m=new Mesh(new BoxGeometry(w,h,d),new MeshBasicMaterial());m.position.set(x,y,z);root.add(m);
  };
  box(0,-1,0,100,2,100); // Terrain and courtyard floor.
  box(-8,6,0,4,12,2);box(8,6,0,4,12,2);box(0,13,0,20,2,2); // 12 m gate opening.
  box(25,5,5,10,10,10); // House, including roof collision.
  const world=new CollisionWorld({min:[-100,-20,-100],max:[100,100,100]});world.build(root);return world;
}

describe('swept flight collision',()=>{
  it('tests only the line segment to a label, including the backs of faces',()=>{
    const w=fixture(),eye=new Vector3(8,5,10);
    expect(w.occluded(eye,new Vector3(8,5,-9))).toBe(true);
    expect(w.occluded(eye,new Vector3(8,5,1))).toBe(false);
    expect(w.occluded(new Vector3(8,5,0),eye)).toBe(true);
    expect(w.occluded(new Vector3(0,5,8),new Vector3(0,5,-8))).toBe(false);
    expect(w.occluded(eye,eye)).toBe(false);
  });
  it('permits passage through a gate opening',()=>{
    const w=fixture(),p=new Vector3(0,5,10);w.move(p,new Vector3(0,0,-25));
    expect(p.toArray()).toEqual([0,5,-15]);expect(w.contacts).toBe(0);
  });
  it('stops at a thin wall during rapid travel',()=>{
    const w=fixture(),p=new Vector3(8,5,30),v=new Vector3(0,0,-450);
    expect(w.move(p,new Vector3(0,0,-60),v)).toBe(true);
    expect(p.z).toBeGreaterThan(2.1);expect(p.z).toBeLessThan(2.3);expect(v.z).toBeCloseTo(0);
  });
  it('allows sliding beside walls without entering a building',()=>{
    const w=fixture(),p=new Vector3(17,5,3);w.move(p,new Vector3(8,0,4));
    expect(p.x).toBeLessThan(18.9);expect(p.z).toBeGreaterThan(6.8);
  });
  it('protects terrain and rooftop surfaces',()=>{
    const w=fixture(),ground=new Vector3(0,10,20),roof=new Vector3(25,20,5);
    w.move(ground,new Vector3(0,-30,0));w.move(roof,new Vector3(0,-30,0));
    expect(ground.y).toBeCloseTo(1.152,2);expect(roof.y).toBeCloseTo(11.152,2);
    expect(w.intersects(ground)).toBe(false);
  });
  it('clamps travel to the authored world bounds',()=>{
    const w=fixture(),p=new Vector3(90,50,90);w.move(p,new Vector3(50,0,50));
    expect(p.x).toBe(98.85);expect(p.z).toBe(98.85);
  });
  it('holds position until the collision index is ready',()=>{
    const w=new CollisionWorld({min:[-100,-20,-100],max:[100,100,100]}),p=new Vector3(0,5,0);
    expect(w.move(p,new Vector3(1,2,3))).toBe(false);expect(p.toArray()).toEqual([0,5,0]);
  });
});

describe('streaming a collision index',()=>{
  const bytes=new Uint8Array(16+40+36);
  new Uint32Array(bytes.buffer,0,4).set([0x3143544d,1,1,1]);
  bytes[bytes.length-1]=91;
  const stream=(data:Uint8Array)=>new ReadableStream<Uint8Array>({
    start(controller){
      for(const byte of data)controller.enqueue(Uint8Array.of(byte));
      controller.close();
    }
  });
  const indexed=new Uint8Array(20+40+4+36+3);
  new Uint32Array(indexed.buffer,0,5).set([0x3143544d,2,1,1,3]);
  new Float32Array(indexed.buffer,20,6).set([-5,0,-5,5,0,5]);
  new Int32Array(indexed.buffer,44,4).set([-1,-1,0,1]);
  new Float32Array(indexed.buffer,64,9).set([-5,0,-5,0,0,5,5,0,-5]);
  indexed.set([0,1,2],100);
  it('handles a fragmented header with or without transport decompression',async()=>{
    for(const source of [bytes,indexed])for(const input of [source,gzipSync(source)]){
      const result=await readCollisionIndex(stream(input));
      expect(new Uint8Array(result)).toEqual(source);
    }
  });
  it('uses the same indexed triangle for swept contacts and the visual line of sight',()=>{
    const world=fixture(),eye=new Vector3(0,4,0);
    world.loadIndex(indexed.buffer);
    expect(world.occluded(eye,new Vector3(0,-1,0))).toBe(true);
    expect(world.occluded(eye,new Vector3(0,1,0))).toBe(false);
    expect(world.move(eye,new Vector3(0,-10,0))).toBe(true);
    expect(eye.y).toBeCloseTo(1.152,2);
  });
  it('rejects invalid counts, block offsets and local vertex references',()=>{
    const world=fixture();
    for(const at of [4,16,60,101]){
      const bad=indexed.slice();
      bad[at]=255;
      expect(()=>world.loadIndex(bad.buffer)).toThrow();
    }
  });
  it('rejects short responses and excessive lengths before loading the hierarchy',async()=>{
    for(const input of [bytes.slice(0,1),bytes.slice(0,10),bytes.slice(0,40),
                        new Uint8Array([...bytes,1]),bytes.slice().fill(255,8,12)]){
      await expect(readCollisionIndex(stream(input))).rejects.toThrow();
    }
  });
});
