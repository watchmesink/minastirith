import { describe,expect,it } from 'vitest';
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { drawCells } from '../../scripts/draw-cells.mjs';
import { splitDrawCells } from '../../src/renderer/draw-cells';

describe('static geometry visible to the eye, lights and reflections',()=>{
  it('keeps every oriented triangle with shared vertices, bounded by its own cell',()=>{
    const root=new Group(),geometry=new BufferGeometry(),points:number[]=[],ids:number[]=[];
    for(let i=0;i<127;i++){
      const x=(i*17)%37,y=(i*13)%29;
      points.push(x,y,-x,x+1,y+.1,-x,x,y+1,2-x);
      ids.push(i*3,i*3+2,i*3+1);
    }
    const pos=new Float32BufferAttribute(points,3);
    const {index,cells}=drawCells(pos.array,new Uint32Array(ids),9);
    geometry.setAttribute('position',pos);
    geometry.setIndex([...index]);
    geometry.userData.drawCells=cells;
    const parent=new Mesh(geometry,new MeshStandardMaterial());
    parent.layers.enable(4);parent.castShadow=parent.receiveShadow=true;
    parent.position.set(42,4,163);parent.scale.setScalar(39);root.add(parent);
    splitDrawCells(parent);root.updateMatrixWorld(true);
    expect(cells.length).toBeGreaterThan(8);
    const restored:number[]=[];
    parent.traverse(part=>{
      if(!(part instanceof Mesh))return;
      expect(part.layers.mask).toEqual(parent.layers.mask);
      expect(part.castShadow&&part.receiveShadow).toBe(true);
      expect(part.material).toBe(parent.material);
      expect(part.matrixWorld.equals(parent.matrixWorld)).toBe(true);
      const g=part.geometry,seq=g.index!.array;
      expect(g.getAttribute('position')).toBe(pos);
      const box=new Box3();
      for(const i of seq){
        const p=new Vector3().fromBufferAttribute(pos,i);
        box.expandByPoint(p);
        expect(g.boundingSphere.distanceToPoint(p)).toBeLessThan(1e-10);
      }
      expect(g.boundingBox.equals(box)).toBe(true);
      for(let i=0;i<seq.length;i+=3){
        const n=seq[i];
        expect([seq[i+1],seq[i+2]]).toEqual([n+2,n+1]);
        restored.push(n/3);
      }
    });
    expect(restored.sort((a,b)=>a-b)).toEqual(Array.from({length:127},(_,i)=>i));
  });

  it('leaves the original surface intact if a range is incomplete',()=>{
    const geometry=new BufferGeometry();
    geometry.setIndex([1,2,3,3,4,1]);geometry.userData.drawCells=[2,6];
    const mesh=new Mesh(geometry);
    splitDrawCells(mesh);
    expect(mesh.geometry).toBe(geometry);expect(mesh.children.length).toEqual(0);
  });
});
