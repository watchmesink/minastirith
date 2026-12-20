// The plinth of each occupied and vacant building can differ from its
// roof outline by several metres. Take actual horizontal cuts through
// the geometry at paving level and above the door sills. The hillsides,
// arches and southern cloister stay open beneath their upper storeys.
import { NodeIO } from '@gltf-transform/core';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const source=fileURLToPath(new URL('../assets/source/',import.meta.url));
const assets=source+'exports/',web=fileURLToPath(new URL('../public/',import.meta.url));
const width=3328, pitch=.2, scale=1/pitch, count=width*width;
const contact=new Uint8Array(count),wall=new Uint8Array(count),paths=new Uint8Array(count);
const radii=[316,244,212,184,158,134,86,0];
const lines=new Uint32Array(7);

function stroke(map,x,z,u,v,k){
  // Paving in separate circles never shares a cell. The exterior
  // face of the upper retaining wall belongs to the lower street.
  const lo=radii[k+1]-.63,hi=radii[k]+(k?0:11.);
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(z-v))*scale*1.67));
  const dx=(u-x)/steps,dz=(v-z)/steps;
  for(let j=0;j<=steps;j++,x+=dx,z+=dz){
    const r2=x*x+z*z;
    if(r2>hi*hi||lo>0&&r2<lo*lo)continue;
    const a=Math.floor(x*scale+width*.5),b=Math.floor(z*scale+width*.5);
    map[a+b*width]=1;
  }
}

function cut(raw,a,b,c){
  const y=raw[a+1],h=raw[b+1],g=raw[c+1];
  const low=Math.min(y,h,g),high=Math.max(y,h,g);
  if(high<.412||low>215.03||high-low<.012)return;
  const limit=Math.min(6,Math.floor((high-.412)/35.56));
  for(let k=Math.max(0,Math.ceil((low-1.661)/35.56));k<=limit;k++){
    for(let level=0;level<2;level++){
      const plane=k*35.56+(level?1.661:.412);
      if(plane<low||plane>=high)continue;
      // Exactly one vertex lies on the singleton side of the slice.
      let i=a,j=b,l=c;
      if((y<=plane)===(h<=plane)){i=c;l=a;}
      else if((y<=plane)===(g<=plane)){i=b;j=a;}
      const t=(plane-raw[i+1])/(raw[j+1]-raw[i+1]);
      const s=(plane-raw[i+1])/(raw[l+1]-raw[i+1]);
      const x=raw[i],z=raw[i+2];
      stroke(level?wall:contact,x+(raw[j]-x)*t,z+(raw[j+2]-z)*t,
        x+(raw[l]-x)*s,z+(raw[l+2]-z)*s,k);
      lines[k]++;
    }
  }
}

const io=new NodeIO();
for(const name of ['structure.glb','defences.glb','courts.glb','landmarks.glb',
  ...(await readdir(assets)).filter(n=>n.endsWith('-high.glb')).sort()]){
  const doc=await io.read(assets+name);
  for(const node of doc.getRoot().listNodes()){
    const m=node.getWorldMatrix();
    if(!node.getMesh())continue;
    for(const prim of node.getMesh().listPrimitives()){
      const p=prim.getAttribute('POSITION').getArray(),idx=prim.getIndices().getArray();
      const raw=new Float32Array(p.length);
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1],z=p[i+2];
        raw[i]=x*m[0]+y*m[4]+z*m[8]+m[12];
        raw[i+1]=x*m[1]+y*m[5]+z*m[9]+m[13];
        raw[i+2]=x*m[2]+y*m[6]+z*m[10]+m[14];
      }
      for(let n=0;n<idx.length;n+=3)cut(raw,idx[n]*3,idx[n+1]*3,idx[n+2]*3);
    }
  }
}

const data=JSON.parse(await readFile(web+'population.json'));
for(const path of data.paths){
  const {points,closed}=path;
  for(let i=closed?0:1;i<points.length;i++){
    const [x,y,z]=points[i],[u,h,v]=points[(i+points.length-1)%points.length];
    if(!i&&points.length===1)continue;
    const k=Math.round(y/35.56);
    if(k<0||k>6||Math.abs(y-k*35.56)>.322||Math.abs(y-h)>.34||
       Math.max(Math.abs(x),Math.abs(z))>330)continue;
    stroke(paths,x,z,u,v,k);
  }
}

// The accumulated path of a visitor leaves a sheen long after the
// actual walker has passed. Smooth the distance, not the albedo.
const out=Buffer.alloc(count*3);
function field(seed,channel,reach){
  const d=new Float32Array(count);
  for(let i=0;i<count;i++)d[i]=seed[i]?0:1000;
  for(let s of [1,-1]){
    const start=s>0?2*width+2:count-2*width-3;
    for(let i=start;i>=2*width+2&&i<count-2*width-2;i+=s)
      d[i]=Math.min(d[i],d[i-s]+1,d[i-s*width]+1,d[i-s*(width+1)]+1.4142,
        d[i-s*(width-1)]+1.4142,d[i-s*(2*width+1)]+2.2361,d[i-s*(2*width-1)]+2.2361,
        d[i-s*(width+2)]+2.2361,d[i-s*(width-2)]+2.2361);
  }
  for(let i=0;i<count;i++){
    const m=Math.max(0,d[i]*pitch-.041)/reach;
    const coverage=channel===0?Math.exp(-m*1.46):Math.exp(-m*m*1.31);
    out[i*3+channel]=Math.round(255*coverage);
  }
}
if(lines.some(n=>n<1000))throw Error('Incomplete paving section');
field(contact,0,.617);field(wall,1,1.63);field(paths,2,1.275);
const result=await sharp(out,{raw:{width,height:width,channels:3}})
  .webp({quality:97,effort:6,smartSubsample:true}).toFile(web+'textures/streets.webp');
console.log(Array.from(lines),'section edges',result.size,'bytes');

// Reuse a sampler for the scalar paving maps. Red is the original AO,
// green the original roughness. The texture budget stays at sixteen.
const maps=await Promise.all(['ao','roughness'].map(suffix=>
  sharp(source+'../textures/paving-'+suffix+'.png').greyscale().raw().toBuffer({resolveWithObject:true})));
const info=maps[0].info;
const packed=Buffer.alloc(3*info.width*info.height);
for(let i=0;i<info.width*info.height;i++){
  packed[3*i]=maps[0].data[i];
  packed[3*i+1]=maps[1].data[i];
  packed[3*i+2]=maps[1].data[i];
}
await sharp(packed,{raw:{...info,channels:3}}).webp({quality:96,effort:6,smartSubsample:true})
  .toFile(web+'textures/paving-wear.webp');
