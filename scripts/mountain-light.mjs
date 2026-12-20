// Ambient exposure, curvature and drainage on the same DEM as the viewer.
// Keep the physical sun in the runtime cascades. The baked channels only
// describe properties of the terrain that do not change during a flight.
import {rasterHeight} from './height-grid.mjs';
import {execFileSync} from 'node:child_process';
import {NodeIO} from '@gltf-transform/core';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const size=1024, step=4, n=size**2;
const heights=new Float32Array(n).fill(-Infinity);
const doc=await new NodeIO().read(path.join(root,'assets/source/exports/landscape-near.glb'));
const node=doc.getRoot().listNodes().find(m=>m.getName()==='Detailed Mindolluin terrain');
if(!node||node.getWorldMatrix().some((v,i)=>v!==Number(i%5===0)))throw Error('Missing world-space mountain');
const mesh=node.getMesh().listPrimitives().find(p=>p.getMaterial().getName()==='MT_terrain');
rasterHeight(mesh,heights,size,size,step,-3800,-2048);
if(heights.some(v=>!Number.isFinite(v)))throw Error('Holes in the Mindolluin terrain');
const ledges=doc.getRoot().listNodes().find(m=>m.getName()==='Exposed strata of Mindolluin');
if(!ledges)throw Error('Missing rock ledges');
for(const face of ledges.getMesh().listPrimitives())rasterHeight(face,heights,size,size,step,-3800,-2048);

// Accumulate a unit of precipitation per cell. Spread the outflow between
// downhill neighbours, weighted by steepness. Frost survives longer in
// concave gulleys than on the similarly inclined edges of a buttress.
const order=Uint32Array.from({length:n},(_,i)=>i).sort((a,b)=>heights[b]-heights[a]);
const runoff=new Float32Array(n).fill(1);
const offsets=[1,size+1,size,size-1,-1,-size-1,-size,1-size];
const slopes=new Float64Array(8);
for(const i of order){
  if(i<size||i>=n-size||i%size===0||i%size===size-1)continue;
  let sum=0;
  for(let j=0;j<8;j++){
    const slope=Math.max(0,heights[i]-heights[i+offsets[j]])*(j%2?Math.SQRT1_2:1);
    sum+=slopes[j]=slope**3;
  }
  if(sum>0)for(let j=0;j<8;j++)runoff[i+offsets[j]]+=runoff[i]*slopes[j]/sum;
}
const sectors=20;
const rays=Array.from({length:sectors},(_,j)=>{
  const a=j*Math.PI*2/sectors;
  return [2,3,5,7,10,15,22,33,49,74,109,163,242,347,510].map(d=>{
    const dx=Math.round(Math.cos(a)*d),dz=Math.round(Math.sin(a)*d);
    return [dx,dz,dz*size+dx,1/Math.hypot(dx,dz)/step];
  });
});
const byte=v=>Math.min(255,Math.max(0,Math.round(255*v)));
const scree=execFileSync(process.env.PYTHON||'python3',[path.join(root,'scripts/scree.py'),size,step],{
  input:Buffer.from(heights.buffer),maxBuffer:n*2,
});
if(scree.length!==n)throw Error('Incorrect scree field dimensions');
const pixel=Buffer.alloc(n*4);
for(let i=0;i<n;i++){
  const x=i%size,z=(i-x)/size,y=heights[i];
  pixel[i*4+3]=scree[i];
  if(y<0){pixel[i*4]=255;pixel[i*4+1]=128;continue;}
  let coverage=0,curve=0;
  for(const ray of rays){
    let tan=0;
    for(let j=0;j<ray.length;j++){
      const r=ray[j];
      if(x+r[0]<0||x+r[0]>=size||z+r[1]<0||z+r[1]>=size)break;
      const slope=(heights[i+r[2]]-y)*r[3];
      if(j===1||j===4||j===7)curve-=slope/(1+Math.abs(slope));
      tan=Math.max(tan,slope);
    }
    coverage+=tan*tan/(1+tan*tan);
  }
  pixel[i*4]=byte(1-coverage/sectors);
  pixel[i*4+1]=byte(.5+curve/(sectors*1.09));
  pixel[i*4+2]=byte(Math.log(runoff[i])*.207);
}
await sharp(pixel,{raw:{width:size,height:size,channels:4}}).webp({lossless:true,effort:5})
  .toFile(path.join(root,'public/textures/slope-light.webp'));
console.log('Mindolluin daylight and drainage',size,'×',size,step,'m per cell');
