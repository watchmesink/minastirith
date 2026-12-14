import { readFile } from 'node:fs/promises';
import { InstancedMesh, Matrix4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { plantTile } from '../../src/ithilien';
import { eastRoadZ, riverCentre, riverScale } from '../../src/geography';
import type { Vector3 } from 'three';

const stand={read:()=>0x819cff};
const slope={elevation:(x:number,z:number,n?:Vector3)=>{
  n?.set(.078,.994,-.08);
  return 26+.23*(x-22100)+.02*(z+12200);
}};

describe('Woods beyond the crossing',()=>{
  it('keeps roots, species and scale on re-entry and across tile edges',()=>{
    const a=plantTile(139,-76,stand,slope);
    const b=plantTile(140,-76,stand,slope);
    expect(a).toEqual(plantTile(139,-76,stand,slope));
    expect(a.length).toBeGreaterThan(150);
    expect(new Set(a.map(t=>t.kind)).size).toBe(4);
    let gap=100;
    for(const t of [...a,...b]){
      for(const other of b)if(other!==t)gap=Math.min(gap,Math.hypot(t.x-other.x,t.z-other.z));
      expect(t.y).toBeCloseTo(slope.elevation(t.x,t.z)-.166,4);
    }
    expect(gap).toBeGreaterThanOrEqual(4);
    expect(plantTile(139,-76,stand,slope,()=>true)).toHaveLength(0);
    expect(plantTile(139,-76,stand,{elevation:()=>-Infinity})).toHaveLength(0);
    expect(plantTile(139,-76,stand,{elevation:(_x,_z,n)=>{n?.set(.9,.3,0);return 102;}})).toHaveLength(0);
  });
  it('projects the exported western trees into the ground shading chart',async()=>{
    const bytes=await readFile('public/assets/farms-and-orchards.glb');
    const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scene.updateMatrixWorld(true);
    const {data,info}=await sharp('public/textures/ithilien.webp').raw().toBuffer({resolveWithObject:true});
    let trees=0,inside=0,north=0,missing=0,fields=0;
    const matrix=new Matrix4();
    scene.traverse(node=>{
      if(!(node instanceof InstancedMesh)||!node.name.startsWith('grove_')||node.material.name!=='MT_bark')return;
      trees+=node.count;
      for(let i=0;i<node.count;i++){
        node.getMatrixAt(i,matrix);
        matrix.premultiply(node.matrixWorld);
        const x=matrix.elements[12],z=matrix.elements[14];
        if((x>7400||z< -5390)&&x>66&&x<riverCentre(z)-398*riverScale(z)){
          fields++;
          const k=info.channels*(Math.floor(x/16)+info.width*Math.floor((z+20480)/16));
          if(data[k]+data[k+1]===0)missing++;
        }
        if(x<-2786||x>7394||z<-5346||z>4834)continue;
        if(x< -538&&z< -2800)north++;
        const k=info.channels*(2048+Math.floor((x+2816)/5)+info.width*Math.floor((z+5376)/5));
        inside++;
        if(data[k]+data[k+1]===0)missing++;
      }
    });
    const manifest=JSON.parse(await readFile('public/scene-manifest.json','utf8'));
    expect(trees).toBe(manifest.counts.landscapeTrees);
    expect(trees).toBeGreaterThan(43000);
    expect(fields).toBeGreaterThan(7750);
    expect(inside).toBeGreaterThan(19000);
    expect(north).toBeGreaterThan(3780);
    expect(missing).toBe(0);
  });
  it('follows the delivered canopy chart and leaves the river, city and road open',async()=>{
    const {data,info}=await sharp('public/textures/ithilien.webp').raw().toBuffer({resolveWithObject:true});
    expect([info.width,info.height,info.channels]).toEqual([4096,2048,3]);
    const map={read:(x:number,z:number)=>{
      const k=3*(Math.floor(x/16)+info.width*Math.floor((z+20480)/16));
      return data[k]|(data[k+1]<<8)|(data[k+2]<<16);
    }};
    let count=0,nearest=Infinity,road=Infinity,water=Infinity;
    const flat={elevation:(_x:number,_z:number,n?:Vector3)=>{n?.set(0,1,0);return 0;}};
    for(let j=-104;j<=-86;j++)for(let i=109;i<143;i++){
      for(const {x,z} of plantTile(i,j,map,flat)){
        count++;
        nearest=Math.min(nearest,Math.hypot(x-18740,z-eastRoadZ(18740)));
        water=Math.min(water,(x-riverCentre(z))/riverScale(z));
        if(x<22700)road=Math.min(road,Math.abs(z-eastRoadZ(x)));
      }
    }
    expect(count).toBeGreaterThan(3200);
    expect(road).toBeGreaterThan(44);
    expect(water).toBeGreaterThan(424);
    expect(nearest).toBeGreaterThan(650);
  });
});
