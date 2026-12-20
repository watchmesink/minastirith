// Extract emitters from the finished meshes, after the builder has
// turned, fitted, scaled and placed every house, bracket and fixture.
import { NodeIO } from '@gltf-transform/core';
import { readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { lightMesh, sourceVisibility, octahedralRays } from './lamp-depth.mjs';

const dir=fileURLToPath(new URL('../assets/source/',import.meta.url));
const src=path.join(dir,'exports');
const io=new NodeIO();
const emitters=[];
const files=['structure.glb','defences.glb','courts.glb','landmarks.glb',
             ...(await readdir(src)).filter(s=>s.endsWith('-high.glb')).sort()];
for(const file of files){
  const doc=await io.read(path.join(src,file));
  for(const node of doc.getRoot().listNodes()){
    const mesh=node.getMesh();
    if(!mesh)continue;
    const m=node.getWorldMatrix();
    for(const part of mesh.listPrimitives()){
      const key=part.getMaterial().getName();
      if(key!=='MT_lamp'&&key!=='MT_flame')continue;
      // Glass panes in one lantern need not share vertices. Associate
      // surfaces inside a single, sub-metre hull and measure its centre.
      const positions=part.getAttribute('POSITION').getArray(),clusters=[];
      for(let j=0;j<positions.length;j+=3){
        const x=positions[j],y=positions[j+1],z=positions[j+2];
        const point=[0,1,2].map(k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]);
        const hull=clusters.findLast(c=>point.every((p,i)=>p>=c.hi[i]-1&&p<=c.lo[i]+1));
        if(!hull){clusters.push({lo:point.slice(),hi:point});continue;}
        point.forEach((p,i)=>{hull.lo[i]=Math.min(hull.lo[i],p);hull.hi[i]=Math.max(hull.hi[i],p);});
      }
      for(const {lo,hi} of clusters){
        const [x,y,z]=lo.map((a,i)=>+((a+hi[i])*.5).toFixed(3));
        if(x<=-417||x>=345||Math.abs(z)>=333||y>243||y< -1)continue;
        const radius=Math.hypot(hi[0]-lo[0],hi[2]-lo[2])*.37;
        if(radius<.045||hi[1]-lo[1]<.08)throw Error('Fragmented light in '+node.getName());
        if(emitters.some(p=>Math.hypot(x-p[0],y-p[1],z-p[2])<.6))continue;
        emitters.push([x,y,z,+((key==='MT_flame'?1:-1)*radius).toFixed(3)]);
      }
    }
  }
}
emitters.sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
await writeFile(path.join(dir,'lanterns.json'),'[\n  '+emitters.map(e=>JSON.stringify(e)).join(',\n  ')+'\n]\n');
console.log(emitters.length,'fixtures of which',emitters.filter(e=>e[3]>0).length,'burn all day');

// One lossless atlas holds the light lists, fixture records and spherical
// depth maps. Extend only the east-west axis to cover the burial houses
// without allocating more cells. Six metres per cell and 84 codes per
// metre keep the full 768 m extent inside the original 16-bit field.
const width=1024, size=90, rays=octahedralRays(size), trace=sourceVisibility(lightMesh());
const records=128*128*48,links=records+2048*3,shadows=links+131072;
if(emitters.length>2048)throw Error('Too many lantern records');
const height=Math.ceil((shadows+emitters.length*rays.length/3)/width);
const pixels=Buffer.alloc(width*height*3);
const clusters=new Map();
for(const [i,[x,y,z,r]] of emitters.entries()){
  const u=3*(records+3*i);
  [x+420,y+6,z+336].forEach((c,k)=>{
    const p=Math.round(c*(k===0?84:96));
    if(p<0||p>65535)throw Error('Lamp outside the grid');
    pixels[u+k]=p%256;pixels[u+3+k]=p>>8;
  });
  const reach=Math.min(10.25,4.03+24*Math.abs(r));
  pixels[u+6]=Math.round(Math.abs(r)*255);pixels[u+7]=r<0?0:255;pixels[u+8]=Math.round(reach*20);
  const px=(x+420)/6,py=(y+6)/5.25,pz=(z+336)/5.25;
  for(let b=Math.max(0,Math.floor(py)-2);b<=Math.min(47,Math.floor(py)+2);b++)
    for(let c=Math.max(0,Math.floor(pz)-2);c<=Math.min(127,Math.floor(pz)+2);c++)
      for(let a=Math.max(0,Math.floor(px)-2);a<=Math.min(127,Math.floor(px)+2);a++){
        const distance=(q,j)=>Math.max(j-q,0,q-j-1);
        const d=Math.hypot(6*distance(px,a),5.25*distance(py,b),5.25*distance(pz,c));
        if(d>=reach)continue;
        const key=a+128*(c+128*b);
        if(!clusters.has(key))clusters.set(key,[]);
        clusters.get(key).push({i,d});
      }
  const offset=shadows*3+i*rays.length;
  for(let j=0;j<rays.length;j++){
    const dir=rays[j];
    // Skip the emitting glass, cap and link immediately around the flame.
    const d=trace(x,y,z,dir[0],dir[1],dir[2],Math.abs(r)*1.6+.063,12.75);
    pixels[offset+j]=Math.round(d*20);
  }
}
let count=0,max=0;
for(const [key,entries] of clusters){
  max=Math.max(max,entries.length);
  if(entries.length>12)throw Error('Lamp cluster full at '+key);
  const k=3*key;
  pixels[k]=count%256;pixels[k+1]=(count>>8)%256;
  pixels[k+2]=entries.length+16*(count>>16);
  for(const {i} of entries){
    const p=3*(links+count++);
    pixels[p]=i%256;pixels[p+1]=i>>8;pixels[p+2]=emitters[i][3]>0?255:0;
  }
}
if(links+count>shadows)throw Error('Lamp links overflow');
const target=path.join(dir,'../../public/textures/lamplight.webp');
await sharp(pixels,{raw:{width,height,channels:3}}).webp({lossless:true,effort:5}).toFile(target);
const decoded=await sharp(target).raw().toBuffer();
if(!decoded.equals(pixels))throw Error('Corrupt lighting atlas');
console.log('Clusters',clusters.size,'links',count,'max',max,'depth rays',emitters.length*rays.length);
