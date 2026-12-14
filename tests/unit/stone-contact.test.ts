import { describe, expect, it } from 'vitest';
import { Box3, BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { StoneContact } from '../../src/stone-contact';
import { fellShelter, winterGrass } from '../../src/fell';

describe('rock garden on the spur',()=>{
  it('prunes hidden roots and leaning shoots in the local scan, preserving order and tint',()=>{
    const g=new BoxGeometry(2,1,2);
    const slab=new InstancedMesh(g,new MeshBasicMaterial(),2);
    const pose=new Matrix4().makeRotationZ(.71).scale(new Vector3(1.051,.87,2.27)).setPosition(-721,419,-212);
    slab.setMatrixAt(0,pose);
    slab.setMatrixAt(1,new Matrix4().makeTranslation(-689,388,-206));
    let builds=0;
    const contact=new StoneContact(()=>{
      builds++;
      return {
        box:new Box3(new Vector3(-1,-.5,-1),new Vector3(1,.5,1)),
        elevation:(x,z,h)=>Math.abs(x)<1&&Math.abs(z)<1?.5:h
      };
    });
    const plants=new InstancedMesh(g,new MeshBasicMaterial(),6);
    for(const [i,p] of [[-2,0,0],[-.55,.2,.7],[0,.72,0],[-1.13,0,.1],[0,0,1.35]].entries()){
      plants.setMatrixAt(i,pose.clone().multiply(new Matrix4().makeTranslation(p[0],p[1],p[2])));
      plants.setColorAt(i,new Color(.125*i,.125*i,.125*i));
    }
    plants.setMatrixAt(5,new Matrix4().makeTranslation(-689,388,-206));
    plants.setColorAt(5,new Color(.625,0,0));
    const expected=plants.instanceMatrix.array.slice();
    contact.include(slab);
    contact.prune(plants,.26,.249);
    expect(plants.count).toBe(3);
    for(const [k,i] of [0,2,4].entries()){
      expect(plants.instanceMatrix.array.slice(k*16,k*16+16)).toEqual(expected.slice(i*16,i*16+16));
      expect(plants.instanceColor!.array[k*3]).toBe(i*.125);
    }
    contact.clear();
    plants.count=6;
    contact.prune(plants,.26,.249);
    expect(plants.count).toBe(6);
    contact.include(slab);
    expect(builds).toBe(1);
  });
  it('keeps basal leaves anchored, out of snow and off cliffs',()=>{
    const p=winterGrass().getAttribute('position');
    expect(p.count%8).toBe(0);
    for(let i=0;i<p.count;i+=8){
      expect(Math.max(p.getY(i),p.getY(i+1))).toBeLessThan(-.046);
      expect(p.getY(i+6)).toBeGreaterThan(0);
    }
    for(let x=-739;x<-692;x++){
      expect(fellShelter(x,80,-212,1)).toBe(0);
      expect(fellShelter(x,1001,-212,1)).toBe(0);
      expect(fellShelter(x,412,-212,.2)).toBe(0);
    }
  });
});
