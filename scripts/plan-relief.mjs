// A north-up, scale-true shading plate beneath the interactive house plan.
// Rasterise the visible upper face of each original triangle in metres.
// No perspective camera and no terrain draped over the western streets.
import { drawCity } from './atlas-meshes.mjs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const originX=-564,originZ=-336,scale=6;
const width=900*scale,height=672*scale,count=width*height;
const depth=new Float32Array(count).fill(-1000);
const ink=new Uint8Array(count);
function raster(data,i,j,k,tint){
  const x=data[i],z=data[i+2],y=data[i+1];
  const a=data[j],b=data[j+2],c=data[j+1];
  const d=data[k],e=data[k+2],f=data[k+1];
  const x0=Math.max(0,Math.ceil(Math.min(x,a,d))),x1=Math.min(width-1,Math.floor(Math.max(x,a,d)));
  const z0=Math.max(0,Math.ceil(Math.min(z,b,e))),z1=Math.min(height-1,Math.floor(Math.max(z,b,e)));
  if(x0>x1||z0>z1)return;
  const ax=a-x,az=b-z,ay=c-y,bx=d-x,bz=e-z,by=f-y,det=ax*bz-bx*az;
  if(Math.abs(det)<.00001)return;
  const inverse=1/det;
  const gradX=(ay*bz-az*by)*scale*inverse,gradZ=(ax*by-ay*bx)*scale*inverse;
  const light=(.86+.457*gradX+.327*gradZ)/Math.hypot(1,gradX,gradZ);
  const shade=Math.min(255,tint*(.47+.666*Math.max(0,light)));
  for(let py=z0;py<=z1;py++){
    const off=py*width;
    const pz=py-z;
    for(let px=x0;px<=x1;px++){
      const u=((px-x)*bz-pz*bx)*inverse;
      if(u< -1e-6||u>1.000001)continue;
      const v=(pz*ax-(px-x)*az)*inverse;
      if(v< -1e-6||u+v>1.000001)continue;
      const q=y+ay*u+by*v;
      if(q>depth[off+px]){
        depth[off+px]=q;
        ink[off+px]=shade;
      }
    }
  }
}

await drawCity((data,i,x,y,z)=>{
  data[i]=(x-originX)*scale-.5;
  data[i+1]=y;
  data[i+2]=(z-originZ)*scale-.5;
},raster);

// Parallel light from the northwest. A front-to-back pass carries
// the shadow of each eave along the page, with finite falloff.
const cast=new Float32Array(count).fill(-1000);
const pixels=Buffer.alloc(4*count);
const rise=1.57*Math.SQRT2/scale;
for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x,q=depth[i],elevation=cast[i-width-1]-rise;
  cast[i]=Math.max(elevation,q);
  if(q< -90)continue;
  const shadow=Math.max(0,Math.min(1,(elevation-q-.06)*3));
  let edge=0,occ=0;
  for(const dir of [1,-1,width,-width]){
    const diff=depth[i+dir]-q;
    if(diff<-.361)edge++;
    if(diff>.166)occ+=.14;
    if(depth[i+3*dir]>q+.7)occ+=.107;
    if(depth[i+10*dir]>q+2.03)occ+=.067;
  }
  const value=Math.max(0,Math.min(1,ink[i]/255*(1-.339*shadow)*(1-.556*Math.min(1,occ))+.073*Math.min(2,edge)));
  const p=4*i;
  pixels[p]=48+202*value;
  pixels[p+1]=67+168*value;
  pixels[p+2]=72+129*value;
  pixels[p+3]=Math.min(255,29*x);
}
const target=fileURLToPath(new URL('../public/textures/city-plan.webp',import.meta.url));
await sharp(pixels,{raw:{width,height,channels:4}}).webp({quality:88,effort:5}).toFile(target);
console.log('City plan',width,height,scale,'px/m');
