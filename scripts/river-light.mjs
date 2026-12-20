// The river occupies only a few pixels from the battlements. Integrate
// the horizon of the actual terrain, ruins, quays and trees into angular
// strips along the river. Each strip spans the full width of the channel.
import {facets} from './river-facets.mjs';
import {rasterHeight} from './height-grid.mjs';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

const directory=new URL('../assets/source/',import.meta.url);
const path=file=>new URL(file,directory);
const io=new NodeIO();
const geo=JSON.parse(await readFile(path('geography.json'),'utf8'));
const light=JSON.parse(await readFile(path('river-light.json'),'utf8'));
const {columns,rows,bearings,cell,waterLevel,halfSpan,nearLimit,range}=light;
const [x0,x1,z0,z1]=geo.bounds;
const w=Math.ceil((x1-x0)/cell),h=Math.ceil((z1-z0)/cell);
const dem=new Float32Array(w*h).fill(waterLevel);

const assets=async f=>(await io.read(fileURLToPath(path('exports/'+f+'.glb')))).getRoot().listNodes();
for(const file of ['landscape-low','landscape-near','landmarks','structure','defences','courts']){
  for(const node of await assets(file)){
    if(node.getName()==='Near terrain distant LOD'||!node.getMesh())continue;
    if(node.getWorldMatrix().some((v,i)=>v!==Number(i%5===0)))throw Error('Non-world mesh '+node.getName());
    for(const mesh of node.getMesh().listPrimitives()){
      if(!['MT_rill','MT_water','MT_glass','MT_leaves'].includes(mesh.getMaterial()?.getName()))rasterHeight(mesh,dem,w,h,cell,x0,z0);
    }
  }
}
let trees=0;
const bounds=new Map();
for(const node of await assets('farms-and-orchards')){
  const mesh=node.getMesh();
  if(!mesh)continue;
  if(!bounds.has(mesh)){
    let top=0;
    for(const p of mesh.listPrimitives()){
      if(p.getMaterial()?.getName()==='MT_canopy')top=p.getAttribute('POSITION').getMax([])[1];
    }
    bounds.set(mesh,top);
  }
  if(!bounds.get(mesh))continue;
  const [x,y,z]=node.getTranslation();
  const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);
  if(i<0||i>=w||j<0||j>=h)continue;
  const k=j*w+i;
  dem[k]=Math.max(dem[k],y+.86*bounds.get(mesh)*node.getScale()[1]);
  trees++;
}
if(trees<24000)throw Error('Missing bank trees');
function section(z){
  let x=geo.anduin.crossing+geo.anduin.northwardShift,slope=0;
  for(const [a,b,d] of geo.anduin.bends){
    const t=Math.min(1,Math.max(0,(z-a)/(b-a)));
    x+=d*t*t*(3-2*t);
    slope+=6*d*t*(1-t)/(b-a);
  }
  return [x,Math.hypot(1,slope)];
}
const rays=Array.from({length:bearings},(_,k)=>{
  const angle=(k/bearings-.5)*2*Math.PI,trace=[];
  let last=0;
  for(let d=cell;d<range;d+=Math.max(cell*.87,d*.089)){
    const dx=Math.round(d*Math.cos(angle)/cell),dz=Math.round(d*Math.sin(angle)/cell);
    const offset=dz*w+dx;
    if(offset===last)continue;
    const length=Math.hypot(dx,dz)*cell;
    trace.push({dx,dz,offset,d:length,inv:1/length});last=offset;
  }
  return trace;
});
const encode=(v,n)=>Math.round(Math.min(n,Math.round(v*n))*255/n);
const width=columns*bearings+light.facet.thresholds,pixels=Buffer.alloc(width*rows*3);
const response=facets(light.facet);
const stride=light.facet.thresholds*3;
if(response.length!==rows*stride)throw Error('Bad slope table height');
for(let y=0;y<rows;y++)
  response.copy(pixels,3*(y*width+columns*bearings),y*stride,(y+1)*stride);
for(let y=0;y<rows;y++){
  const z=z0+(y+.5)*(z1-z0)/rows;
  const [centre,scale]=section(z);
  const j=Math.floor((z-z0)/cell);
  for(let i=0;i<columns;i++){
    const x=centre+scale*halfSpan*(2*i/(columns-1)-1);
    const col=Math.floor((x-x0)/cell),origin=j*w+col;
    for(let b=0;b<bearings;b++){
      let near=0,far=0,hit=range;
      for(const r of rays[b]){
        if(col+r.dx<0||col+r.dx>=w||j+r.dz<0||j+r.dz>=h)break;
        const rise=(dem[origin+r.offset]-waterLevel)*r.inv;
        if(r.d<nearLimit)near=Math.max(near,rise);
        else if(rise>far){far=rise;hit=r.d;}
      }
      const ix=(y*width+b*columns+i)*3;
      pixels[ix]=encode(Math.sqrt(near),127);
      pixels[ix+1]=encode(Math.sqrt(far),127);
      pixels[ix+2]=encode(Math.sqrt(hit/range),63);
    }
  }
}
const result=await sharp(pixels,{raw:{width,height:rows,channels:3}}).webp({lossless:true,effort:5})
  .toFile(fileURLToPath(path('../../public/textures/river-light.webp')));
console.log(trees,'canopies (trees and undergrowth),',columns*rows*bearings,'horizon profiles,',result.size,'bytes');
