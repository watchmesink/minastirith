import { describe, expect, it } from 'vitest';
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { GroundIndex } from '../../src/ground';

function surface(positions:ArrayLike<number>){
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  const material=new MeshBasicMaterial({name:'MT_terrain'});
  const ground=new GroundIndex();
  ground.add(new Mesh(geometry,material));
  geometry.dispose();material.dispose();
  return ground;
}

describe('Terrain lookup on the slope and the far bank',()=>{
  it('separates sparse cells at the origin, a negative boundary and the outer limit',()=>{
    const ground=surface([
      -9600,2,-2400, -9600,2,-2360, -9580,2,-2400,
      -16,3,-16, -16,3,0, 0,3,-16,
      0,7,0, 0,9,16, 16,7,0,
      9600,5,2400, 9600,5,2360, 9580,5,2400,
    ]);
    expect(ground.elevation(-9600,-2400)).toBe(2);
    expect(ground.elevation(-16,-16)).toBe(3);
    expect(ground.elevation(0,0)).toBe(7);
    expect(ground.elevation(0,16)).toBe(9);
    expect(ground.elevation(9600,2400)).toBe(5);
    expect(ground.elevation(9599,2380)).toBe(5);
    expect(ground.elevation(9580,2360)).toBe(-Infinity);
    expect(ground.elevation(40,40)).toBe(-Infinity);
  });

  it('keeps the first normal at a common edge and skips a vertical face',()=>{
    const ground=surface([
      0,72,0, 0,36,8, 0,52,8,
      0,3,0, 0,3,8, 8,7,0,
      0,3,0, -8,7,0, 0,3,8,
    ]);
    const normal=new Vector3();
    expect(ground.elevation(0,3,normal)).toBe(3);
    expect(normal.distanceTo(new Vector3(-.5,1,0).normalize())).toBeLessThan(1e-6);
    expect(ground.elevation(-1,3,normal)).toBe(3.5);
    expect(normal.x).toBeGreaterThan(0);
  });

  it('uses full triangle addresses for layers with more than 65536 faces',()=>{
    const raw=new Float32Array(65537*9);
    raw.set([0,1,0, 0,1,4, 4,1,0]);
    raw.set([0,9,0, 0,9,4, 4,9,0],65536*9);
    expect(surface(raw).elevation(1,1)).toBe(9);
  });
});
