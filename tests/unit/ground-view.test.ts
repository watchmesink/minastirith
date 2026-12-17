import { describe, expect, it } from 'vitest';
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { GroundFrustum } from '../../src/renderer/ground-view';

describe('ground cover in the primary and reflected views',()=>{
  it('retains all shadow and reflection instances while compacting the visible tints and poses',()=>{
    const source=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),6);
    source.layers.enable(1);source.layers.enable(2);
    const matrix=new Matrix4();
    for(const [i,x] of [-50,-10,-1,1,10,50].entries()){
      source.setMatrixAt(i,matrix.makeTranslation(x,0,-14));
      source.setColorAt(i,new Color(.125*i,1,1));
    }
    const matrices=source.instanceMatrix.array.slice(),tints=source.instanceColor!.array.slice();
    const parent=new Group();
    parent.add(source);
    const eye=new GroundFrustum();
    eye.add(source);
    const camera=new PerspectiveCamera(50,1,.15,600);
    const primary=parent.children[1] as InstancedMesh;
    expect(primary.layers.mask).toBe(1);
    expect(source.layers.mask).toBe(6);
    eye.update(camera,true);
    expect(primary.count).toBe(2);
    expect(primary.instanceColor!.array.slice(0,6)).toEqual(tints.slice(6,12));
    expect(primary.instanceMatrix.array.slice(0,32)).toEqual(matrices.slice(32,64));
    const previous=primary.instanceMatrix.version;
    eye.update(camera,false);
    expect(primary.instanceMatrix.version).toBe(previous);
    camera.position.x=50;
    eye.update(camera,false);
    expect(primary.count).toBe(1);
    expect(primary.instanceColor!.array[0]).toBe(.625);
    camera.rotation.y=Math.PI;
    eye.update(camera,false);
    expect(primary.visible).toBe(false);
    expect(source.count).toBe(6);
    expect(source.instanceMatrix.array).toEqual(matrices);
    expect(source.instanceColor!.array).toEqual(tints);
    eye.dispose();
    expect(source.layers.mask).toBe(7);
    expect(parent.children).toHaveLength(1);
  });

  it('includes tilted and windblown edges, refreshes recycled slots, and respects a zoom change',()=>{
    const source=new InstancedMesh(new BoxGeometry(.4,2,.4).translate(0,1,0),new MeshBasicMaterial(),1);
    new Group().add(source);
    const matrix=new Matrix4().makeRotationZ(Math.PI/2).scale(new Vector3(1,3,1));
    source.setMatrixAt(0,matrix.setPosition(9,0,-12));
    source.setColorAt(0,new Color(.125,0,0));
    const eye=new GroundFrustum();
    eye.add(source);
    const primary=source.parent!.children[1] as InstancedMesh;
    const camera=new PerspectiveCamera(40,1,.15,600);
    eye.update(camera,true);
    expect(primary.count).toBe(1);
    source.setMatrixAt(0,new Matrix4().makeTranslation(3.6,0,-12));
    source.setColorAt(0,new Color(.75,0,0));
    source.instanceMatrix.needsUpdate=source.instanceColor!.needsUpdate=true;
    eye.update(camera,true);
    expect(primary.instanceColor!.array[0]).toBe(.75);
    expect(primary.instanceMatrix.array[12]).toBeCloseTo(3.6);
    camera.zoom=9;camera.updateProjectionMatrix();
    eye.update(camera,false);
    expect(primary.count).toBe(0);
    eye.dispose();
  });
});
