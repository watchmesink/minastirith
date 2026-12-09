import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { CollisionWorld } from '../../src/collision';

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
