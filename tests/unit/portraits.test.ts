import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { expect,it } from 'vitest';
import { headSurface } from '../../scripts/head-surface.mjs';
import clay from '../../assets/source/jar.json';
import { grip,jarRadius } from '../../src/grip';
import { tailor } from '../../src/tailoring';

it('delivers three closed head studies, each with a continuous jaw and neck',async()=>{
  await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const meshes=(await io.read('public/assets/figures.glb')).getRoot().listMeshes();
  for(const name of ['clean','bearded','braided']){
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

it('keeps three orthographic crowns and linear decoded face normals below the colour strips',async()=>{
  const {data,info}=await sharp('public/textures/portraits.webp').removeAlpha().raw()
    .toBuffer({resolveWithObject:true});
  expect([info.width,info.height]).toEqual([768,1696]);
  const linear=(v:number)=>2*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)-1;
  for(let i=0;i<3;i++){
    const middle:number[]=[],curls:number[]=[];
    for(let x=95;x<161;x++)for(let y=87;y<152;y++){
      const n=(x+256*i+768*(1440+y))*3;
      const v=[0,1,2].map(j=>linear(data[n+j]/255));
      expect(Math.abs(1-Math.hypot(...v))).toBeLessThan(.017);
      middle.push(v[2]);
      curls.push(data[(x+256*i+768*(1152+y))*3]);
    }
    expect(middle.reduce((a,b)=>a+b)/middle.length).toBeGreaterThan(.54);
    expect(Math.max(...curls)-Math.min(...curls)).toBeGreaterThan(19);
  }
});

it('closes the cuff, shoulder and fingertips as the arm turns',()=>{
  let vertices=0;
  const faces:number[]=[];
  const {palm,seam,bentSleeve}=tailor(()=>{vertices++;},()=>{},()=>vertices,faces);
  for(const s of [-1,1]){
    palm(0,s,[s*.265,.821,.145]);
    grip(seam,0,s);
    bentSleeve(0,s,0,0,true,[s*.143,1.247,.508]);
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
