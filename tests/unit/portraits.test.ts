import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { expect,it } from 'vitest';
import { headSurface } from '../../scripts/head-surface.mjs';
import clay from '../../assets/source/jar.json';
import { grip,jarRadius } from '../../src/grip';
import { tailor } from '../../src/tailoring';
import { studies } from '../../src/speech';

it('delivers nine closed head studies, each with a continuous jaw and neck',async()=>{
  await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const meshes=(await io.read('public/assets/figures.glb')).getRoot().listMeshes();
  for(const name of studies){
    const mesh=meshes.find(m=>m.getName()===name)!.listPrimitives()[0];
    const vertices=mesh.getAttribute('POSITION')!.getArray()!;
    const index=mesh.getIndices()!.getArray()!;
    expect(headSurface(name,vertices,index)).toHaveLength(index.length);
    // Inspect the triangle crossings at two elevations. The chin
    // projects in front of the throat. No cut plane under the jaw.
    const extent=(y:number)=>{
      let forward=-Infinity;
      for(let j=0;j<index.length;j+=3)for(let k=0;k<3;k++){
        const a=3*index[j+k],b=3*index[j+(k+1)%3];
        if(!(vertices[a+1]<=y&&vertices[b+1]>y))continue;
        const t=(y-vertices[a+1])/(vertices[b+1]-vertices[a+1]);
        forward=Math.max(forward,vertices[a+2]+t*(vertices[b+2]-vertices[a+2]));
      }
      return forward;
    };
    expect(extent(1.46)).toBeGreaterThan(.03);
    expect(extent(1.505)).toBeGreaterThan(.109);
    if(name==='braided'){
      expect(extent(1.48)-extent(1.46)).toBeGreaterThan(.023);
      expect(extent(1.48)).toBeGreaterThan(.085);
    }
    expect(()=>headSurface(name,vertices,index.subarray(3))).toThrow();
  }
});

it('keeps nine orthographic crowns and linear decoded face normals below the colour strips',async()=>{
  const {data,info}=await sharp('public/textures/portraits.webp').removeAlpha().raw()
    .toBuffer({resolveWithObject:true});
  expect([info.width,info.height]).toEqual([2304,1696]);
  const linear=(v:number)=>2*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)-1;
  const normal=Array.from({length:256},(_,i)=>linear(i/255));
  for(let i=0;i<studies.length;i++){
    let maxError=0,forward=0,count=0,lo=255,hi=0;
    // Include both temples. Parted hair can be nearly uniform at the crown.
    for(let y=65;y<188;y++)for(let x=66;x<190;x++){
      const n=(x+256*i+info.width*(1440+y))*3;
      const z=normal[data[n+2]];
      const length=Math.hypot(normal[data[n]],normal[data[n+1]],z);
      maxError=Math.max(maxError,Math.abs(1-length));
      forward+=z;
      count++;
      const hair=data[(x+256*i+info.width*(1152+y))*3];
      lo=Math.min(lo,hair);
      hi=Math.max(hi,hair);
    }
    expect(maxError,studies[i]).toBeLessThan(.017);
    expect(forward/count,studies[i]).toBeGreaterThan(.54);
    expect(hi-lo,studies[i]).toBeGreaterThan(19);
  }
});

it('closes the cuff, shoulder and fingertips as the arm turns',()=>{
  let vertices=0;
  const faces:number[]=[];
  const {palm,seam,bentSleeve}=tailor(()=>{vertices++;},()=>{},()=>vertices,faces);
  for(const s of [-1,1]){
    palm(0,s,[s*.265,.821,.145]);
    grip(seam,0,s);
    bentSleeve(0,s,0,0,'potter',[s*.143,1.247,.508]);
    bentSleeve(0,s,0,0,'child',[s*.125,1.076,.423]);
  }
  expect(faces.length).toBeGreaterThan(3000);
  const links=new Map<number,number>();
  for(let i=0;i<faces.length;i+=3)for(let k=0;k<3;k++){
    const a=faces[i+k],b=faces[i+(k+1)%3];
    const key=Math.min(a,b)*vertices+Math.max(a,b);
    links.set(key,(links.get(key)??0)+(a<b?1:-1));
  }
  expect([...links.values()].every(count=>count===0)).toBe(true);
});


it('fits every pad to the cheek of the jar without intersecting the glaze',()=>{
  const points:number[][]=[],index:number[]=[];
  const {seam}=tailor((x,y,z)=>points.push([x,y,z]),()=>{},()=>points.length,index);
  const gap=([x,h,z]:number[])=>Math.hypot(x,z-clay.setback-clay.depth)-jarRadius(h+clay.floor-clay.base);
  const contacts:number[]=[];
  for(const s of [-1,1])grip((...args)=>{
    const start=points.length;
    seam(...args);
    if(args[0]===0)contacts.push(Math.min(...points.slice(start).map(gap)));
  },0,s);
  expect(contacts.length).toBe(12);
  expect(Math.max(...contacts)).toBeLessThan(.001);
  // A chord can penetrate a convex surface even when its endpoints clear.
  let worst=Math.min(...points.map(gap));
  for(let i=0;i<index.length;i+=3){
    const tri=index.slice(i,i+3).map(k=>points[k]);
    for(let j=0;j<3;j++)worst=Math.min(worst,gap(tri[j].map((x,k)=>(x+tri[(j+1)%3][k])*.5)));
  }
  expect(worst).toBeGreaterThan(.0002);
});
