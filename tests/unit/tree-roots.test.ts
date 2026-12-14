import { readFileSync } from 'node:fs';
import { InstancedMesh, Matrix4, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { GroundIndex } from '../../src/ground';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function mesh(file:string){
  const data=readFileSync('public/assets/'+file+'.glb');
  const gltf=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  gltf.scene.updateMatrixWorld(true);
  return gltf.scene;
}

describe('Pelennor ground contacts',()=>{
  it('checks the height of every tree against the final terrain triangles',async()=>{
    const ground=new GroundIndex();
    for(const name of ['landscape-low','landscape-near']){
      const surface=await mesh(name);
      // The detailed surface replaces the first-paint grid in this sector.
      const preview:Object3D[]=[];
      surface.traverse(node=>{if(node.userData.nearTerrainLow)preview.push(node);});
      for(const node of preview)node.removeFromParent();
      ground.add(surface);
    }
    const trees=await mesh('farms-and-orchards');
    const matrix=new Matrix4();
    let count=0,max=-Infinity,min=Infinity;
    let foothills=0,maxGrade=0;
    let thorns=0,error=0;
    trees.traverse(node=>{
      if(!(node instanceof InstancedMesh))return;
      if(node.name.startsWith('thorn_')&&node.material.name==='MT_canopy'){
        for(let i=0;i<node.count;i++){
          node.getMatrixAt(i,matrix);
          const m=matrix.premultiply(node.matrixWorld).elements;
          const surface=ground.elevation(m[12],m[14]);
          error=Math.max(error,Math.abs(m[13]-surface+.047));
          thorns++;
        }
      }
      if(!node.name.startsWith('grove_')||node.material.name!=='MT_bark')return;
      for(let i=0;i<node.count;i++){
        node.getMatrixAt(i,matrix);
        const m=matrix.premultiply(node.matrixWorld).elements;
        const [x,y,z]=[m[12],m[13],m[14]];
        const h=ground.elevation(x,z);
        // A stand chosen on the large slopes may cross a fresh fault.
        // Check the 10 m grade on the actual eroded, compressed surface.
        if(x< -398&&x> -2274&&z> -1510&&z<1280&&y>47){
          const ex=ground.elevation(x+5,z)-ground.elevation(x-5,z);
          const ez=ground.elevation(x,z+5)-ground.elevation(x,z-5);
          maxGrade=Math.max(maxGrade,Math.abs(ex)/10,Math.abs(ez)/10);
          foothills++;
        }
        const gap=y-h;
        max=Math.max(max,gap);min=Math.min(min,gap);
        count++;
      }
    });
    // The planter buries the trunk 60 mm. World coordinates and GLB
    // transforms are float32, so allow 2 mm at the far end of the river.
    const manifest=JSON.parse(readFileSync('public/scene-manifest.json','utf8'));
    expect(count).toBe(manifest.counts.landscapeTrees);
    expect(foothills).toBeGreaterThan(150);
    expect(maxGrade).toBeLessThan(1.001);
    expect(thorns).toBe(manifest.counts.thornBushes);
    expect(thorns).toBeGreaterThan(5000);
    expect(error).toBeLessThan(.002);
    expect(min).toBeGreaterThan(-.062);
    expect(max).toBeLessThan(-.058);
  },30000);
});
