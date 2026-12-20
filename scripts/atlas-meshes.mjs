// Both survey plates use the very same fixed works and detailed houses.
// The generator keeps shared doors, wings and loggias in local coordinates.
import { NodeIO } from '@gltf-transform/core';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir=fileURLToPath(new URL('../assets/source/exports/',import.meta.url));

export const tone={paving:129,roof:166,roof_warm:157,stone:191,trim:236,white_banner:228,
  wall_dark:107,water:174,rock:97,verdigris:150,patina:155,marble:223,metal:96,
  hall_floor:152,glass:57,garden:91,white_bark:242,cloth:164,wood:132,gold:237,dark:67};

export async function drawCity(project,raster,{mountain=false}={}){
  const files=['structure.glb','defences.glb','courts.glb','landmarks.glb',
    ...(mountain?['landscape-near.glb']:[]),
    ...(await readdir(dir)).filter(name=>name.endsWith('-high.glb')).sort()];
  const io=new NodeIO();
  for(const file of files){
    const doc=await io.read(dir+file);
    for(const part of doc.getRoot().listNodes()){
      const mesh=part.getMesh();
      if(!mesh)continue;
      const m=part.getWorldMatrix();
      const pier=part.getName().startsWith('Eastern rock prow,');
      for(const primitive of mesh.listPrimitives()){
        const key=primitive.getMaterial().getName().slice(3);
        const p=primitive.getAttribute('POSITION').getArray(),indices=primitive.getIndices().getArray();
        const data=new Float32Array(p.length);
        for(let i=0;i<p.length;i+=3){
          const x=p[i],y=p[i+1],z=p[i+2];
          project(data,i,x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]);
        }
        const residential=file.endsWith('-high.glb');
        for(let n=0;n<indices.length;n+=3)
          raster(data,3*indices[n],3*indices[n+1],3*indices[n+2],tone[key]??146,residential,key,pier);
      }
    }
  }
}
