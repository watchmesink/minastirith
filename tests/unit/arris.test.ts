import { describe, expect, it } from 'vitest';
import codes from '../../assets/source/edge-codes.json';
import { edgeMasks, packCorner } from '../../scripts/arris.mjs';

const front=[[-2,-3,0],[2,-3,0],[2,3,0],[-2,3,0]];
function pair(dx:number,dz:number,duplicate=false){
  const far=(p:number[])=>[p[0]+dx,p[1],p[2]+dz];
  const side=[front[2],front[1],far(front[1]),far(front[2])];
  // Reverse the common edge on the other face, including a separate
  // copy of the position, just as in an uncompressed hard-normal GLB.
  const length=Math.hypot(dx,dz);
  const a=front.map(()=>[0,0,1]),b=side.map(()=>[-dz/length,0,dx/length]);
  const points=[...front,...side,...(duplicate?side:[])];
  const normals=[...a,...b,...(duplicate?b:[])];
  const triangles=[0,1,2,0,2,3,4,5,6,4,6,7,...(duplicate?[8,9,10,8,10,11]:[])];
  return edgeMasks(new Float32Array(points.flat()),new Float32Array(normals.flat()),
                       new Uint16Array(triangles)) as Uint8Array|undefined;
}

describe('Dressed arrises',()=>{
  it('marks just the two endpoints on both faces without the fan diagonal',()=>{
    expect(Array.from(pair(0,-.17)!)).toEqual([0,2,2,0,1,1,0,0]);
  });
  it('keeps every lime finish and every adjacent edge pair in a single byte',()=>{
    const seen=new Set<number>();
    for(const level of codes.wash)for(const mask of codes.masks){
      const code=packCorner(level,mask);
      expect(code).toBeGreaterThanOrEqual(0);
      expect(code).toBeLessThanOrEqual(255);
      expect(seen.has(code)).toBeFalsy();
      seen.add(code);
    }
    expect(seen.has(packCorner(255,5))).toBeFalsy();
    expect(packCorner(255,0)).toEqual(255);
    expect(()=>packCorner(123,1)).toThrow();
    expect(()=>packCorner(255,15)).toThrow();
  });
  it('leaves a flat joint, re-entrant corner and non-manifold seam alone',()=>{
    expect(pair(.41,0)).toBeUndefined();
    expect(pair(0,.19)).toBeUndefined();
    expect(pair(0,-.71,true)).toBeUndefined();
    expect(pair(-.23,-.8)).toBeDefined();
  });
});
