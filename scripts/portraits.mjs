// Bake the CC0 face studies and animals into small metric meshes. All body
// clothes, poses, hair ornaments, motion and attachments live in figures.ts.
// Source textures are sampled before UV seams are removed. Attribute-aware
// decimation preserves small features such as eyelids, ears and markings.
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { portraitStrip, exportPortraits } from './face-study.mjs';
import { envelope } from './surface.mjs';
import { headSurface } from './head-surface.mjs';
import sharp from 'sharp';
import { cache, root } from './polyhaven.mjs';

const folder=path.join(cache,'heads'),io=new NodeIO();
const doc=new Document(),scene=doc.createScene('Close overlays'),buffer=doc.createBuffer();
const material=doc.createMaterial('MT_life');
const reliefs={},strips=[];
await mkdir(folder,{recursive:true});
await MeshoptSimplifier.ready;
async function source(name,digest){
  const file=path.join(folder,name+'.glb');
  const valid=data=>data&&createHash('sha256').update(data).digest('hex')===digest;
  let data=await readFile(file).catch(()=>null);
  if(!valid(data)){
    await promisify(execFile)('curl',['-fsSL','--retry','3','--max-time','180',
      'https://grab3d.com/dl/'+name+'/'+name+'-light.glb','-o',file]);
    data=await readFile(file);
    if(!valid(data))throw Error('Unexpected checksum for '+name);
  }
  const asset=(await io.readBinary(data)).getRoot();
  if(asset.listNodes()[0].getExtras().license!=='CC0-1.0')throw Error('Unexpected licence on '+name);
  return asset.listMeshes()[0].listPrimitives()[0];
}

async function bake(key,name,checksum,triangles,{low=-1,dy=0,dz=0,dx=0,turn=0,scale=1}={}){
  const prim=await source(name,checksum);
  const p=prim.getAttribute('POSITION').getArray(),uv=prim.getAttribute('TEXCOORD_0').getArray();
  const src=prim.getIndices().getArray();
  const {data,info:{width:w,height:h}}=await sharp(prim.getMaterial().getBaseColorTexture().getImage())
    .removeAlpha().raw().toBuffer({resolveWithObject:true});
  const c=Math.cos(turn),s=Math.sin(turn),input=[],albedo=[];
  const under=key==='braided'?1.298:key==='bearded'?1.478:low;
  const face=['clean','bearded','braided'].includes(key);
  const pitch={clean:.00165,braided:.0018,bearded:.00192,horse:.011,goat:.008,dog:.007,cow:.011}[key];
  const clamp=x=>Math.min(1,Math.max(0,x));
  for(let i=0;i<p.length/3;i++){
    const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
    input.push((c*x+s*z)*scale+dx,scale*y+dy,(c*z-s*x)*scale+dz);
    albedo.push(0,0,0);
    if(y<under)continue;
    const u=clamp(uv[i*2])*w-.5,v=clamp(uv[i*2+1])*h-.5;
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){
      const l=Math.floor(u)+a,t=Math.floor(v)+b;
      const texel=3*(Math.max(0,Math.min(l,w-1))+w*Math.max(0,Math.min(t,h-1)));
      const weight=(1-Math.abs(u-l))*(1-Math.abs(v-t));
      for(let j=0;j<3;j++)albedo[i*3+j]+=data[texel+j]/255*weight;
    }
  }
  if(face){
    if(turn!==0)throw Error('Rotate portrait normals and points together');
    strips.push(portraitStrip(input,uv,src,data,w,h,prim.getAttribute('NORMAL').getArray()));
    if(process.argv.includes('--strips'))return;
  }
  function surface(limit,fit){
    const remap=new Map(),crop=[],dye=[],trianglesIn=[];
    for(let i=0;i<src.length;i+=3){
      const a=p[src[i]*3+1],b=p[src[i+1]*3+1],c=p[src[i+2]*3+1];
      // Retain every triangle straddling a fitted collar. Pin the lower
      // ends to the section before closing and flooding the surface.
      if((fit?Math.max(a,b,c):Math.min(a,b,c))<limit)continue;
      for(let j=0;j<3;j++){
        const id=src[i+j];
        if(!remap.has(id)){
          remap.set(id,crop.length/3);
          const start=id*3;
          let x=input[start],y=input[start+1],z=input[start+2];
          let amount=0;
          if(fit&&y<1.486){
            y=Math.max(y,scale*limit+dy);
            // Trim the source shirt radially below the chin. Slicing
            // horizontally through the entire model here used to cut
            // through the jaw and expose a flat ledge under the mouth.
            const braided=key==='braided',centre=braided?.015:-.007;
            const r=Math.hypot(x/(braided?.048:.061),(z-centre)/(braided?.051:.064));
            const across=clamp((z-.061)/.031);
            const s=clamp((1.486-y-(braided?.014:.023)*across)/.024);
            amount=s*s*(3-2*s);
            const shrink=1-amount*(1-1/Math.max(1,r));
            x*=shrink;z=centre+(z-centre)*shrink;
          }
          crop.push(x,y,z);
          const neck=key==='braided'?[.756,.514,.391]:[.559,.361,.289];
          for(let k=0;k<3;k++)dye.push((1-amount)*albedo[start+k]+amount*neck[k]);
        }
        trianglesIn.push(remap.get(id));
      }
    }
    return envelope(crop,dye,trianglesIn,pitch,limit>-1);
  }
  // The cut in the stone relief is deliberately higher than the neck on
  // a living actor. Keep its long-established contact with the pedestal.
  const {positions:pos,colours:cols,normals:normal,index:idx}=surface(under,under!==low);
  const points=new Float32Array(pos);
  if(key==='clean'||key==='bearded'){
    // Reduced stone carving in tenths of a millimetre, without colours or texture data.
    const base=under===low?{index:idx,positions:pos}:surface(low,false);
    const [facets]=MeshoptSimplifier.simplify(new Uint32Array(base.index),new Float32Array(base.positions),3,2430*3,.037);
    const ids=new Map(),vertices=[],faces=[];
    for(const i of facets){
      if(!ids.has(i)){
        ids.set(i,vertices.length);
        vertices.push([0,1,2].map(j=>Math.round(10000*base.positions[i*3+j])));
      }
      faces.push(ids.get(i));
    }
    reliefs[key]={vertices,faces};
  }
  for(const [meshName,limit] of key==='horse' ? [[key,triangles],['herd',4200]] : [[key,triangles]]){
    // Close-packed seams and tiny tufts are expensive to collapse. Pin
    // regular samples on the exposed form too, especially at the eyes.
    const locks=new Uint8Array(points.length/3),cells=new Set();
    for(let i=0;i<locks.length;i++){
      const x=points[3*i],y=points[3*i+1],z=points[3*i+2];
      if(face&&(z<.081||y<1.492||y>1.683))continue;
      if(key==='horse'&&z<-.79)continue;
      const size=face?(Math.abs(y-1.61)<.016?.006:.011):
        key==='horse'?(z>.937||y<.42?.058:.095):.039;
      const bin=Math.round(x/size)+2048*Math.round(y/size)+4194304*Math.round(z/size);
      if(cells.has(bin))continue;
      locks[i]=1;cells.add(bin);
    }
    const colourWeight=face?.19:.058;
    const [simplified]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx),points,3,
      new Float32Array(cols),3,[colourWeight,colourWeight,colourWeight],face||key==='horse'?locks:null,limit*3,.55);
    const list=face?headSurface(key,points,simplified):simplified;
    if(list.length<limit*1.5||list.length>limit*6)throw Error(meshName+' detail out of bounds');
    const used=new Map(),indices=[],locations=[],colors=[],normals=[],coord=[];
    for(const id of list){
      let v=used.get(id);
      if(v===undefined){
        v=locations.length/3;used.set(id,v);
        const i=id*3,d=Math.hypot(normal[i],normal[i+1],normal[i+2])||1;
        for(let j=0;j<3;j++){
          locations.push(points[i+j]);normals.push(normal[i+j]/d);
          // Keep albedo in sRGB until the actor kit is assembled. 8 bit
          // linear space loses too much detail in hair and dark fur.
          colors.push(Math.round(clamp(cols[i+j])*255));
        }
        coord.push(.5+Math.atan2(points[i],points[i+2])/(Math.PI*2),points[i+1]);
      }
      indices.push(v);
    }
    const attr=(type,values)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
    const mesh=doc.createMesh(meshName).addPrimitive(doc.createPrimitive()
      .setAttribute('POSITION',attr('VEC3',new Float32Array(locations)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(normals)))
      .setAttribute('COLOR_0',attr('VEC3',new Uint8Array(colors)).setNormalized(true))
      .setAttribute('TEXCOORD_0',attr('VEC2',new Float32Array(coord)))
      .setIndices(attr('SCALAR',new Uint32Array(indices))).setMaterial(material));
    scene.addChild(doc.createNode(meshName).setMesh(mesh));
    console.log(meshName,idx.length/3,'→',indices.length/3,'triangles');
  }
}
// Facial landmarks in the rig are at eye level +1.615, base of neck +1.43.
// Only heads above the collar are retained from the clothed model studies.
await bake('clean','human-head','1a525e9bf4aeccdd6b13ac3080217901ba1ab05d3a268392b8cf5d844b79577c',6900,
  {dy:1.453,dz:.031,scale:1.067});
await bake('bearded','man-in-t-shirt','9cde9553976bbe85a0007bac77f2ddb654304178a37becf716e2707bf4df305c',7600,
  {low:1.508,dy:-.04,dz:.02,scale:1});
await bake('braided','woman-in-sweater','92206c71b3cf2d7659ecd80eb4ed752b201eb702f6d17dfbaa0530ff9e6aaf6e',10760,
  {low:1.35,dy:.235,dz:.043,scale:.93});
// Centre in the sagittal plane, +Z forward. The standing pose is the bind
// pose. Runtime vertices are attached to the leg and tail of each animal.
await exportPortraits(root,strips);
if(process.argv.includes('--strips'))process.exit(0);
await bake('horse','horse','1e2b40185d0d9a924b667ce629bed4c91083c7de793e5ba74ec8c9150a0fb56a',13700,{dz:.245});
await bake('goat','goat','1b9a69738c28e8d62a89d80e38986f204dffb2685b38ddeba9b989ab6a20ad86',6900,{dz:.09});
await bake('cow','bull','4c9cb103717e57e903e8b734d31c1a3fff5b118fa0aa76683ce21f487ba25cf3',8400,
  {dz:.383,turn:.46,dx:.043,scale:.94});
await bake('dog','german-shepherd','9b8775054c07b903a9d7a18639b596c5ac48da6fb00f2ab0cf5876c5fa36b466',5600,
  {dz:.064,turn:.8,dx:.044,scale:.82});
await io.write(path.join(root,'assets/source/exports/figures.glb'),doc);

await writeFile(path.join(root,'assets/source/reliefs.json'),JSON.stringify(reliefs)+'\n');
