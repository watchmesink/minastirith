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
async function source(name,digest,bust){
  const file=path.join(folder,name+'.glb');
  const valid=data=>data&&createHash('sha256').update(data).digest('hex')===digest;
  let data=await readFile(file).catch(()=>null);
  if(!valid(data)){
    await promisify(execFile)('curl',['-fsSL','--retry','3','--max-time','180',
      bust?'https://mint.gg/free-3d-models/download/'+name+'.glb':'https://grab3d.com/dl/'+name+'/'+name+'-light.glb','-o',file]);
    data=await readFile(file);
    if(!valid(data))throw Error('Unexpected checksum for '+name);
  }
  const asset=(await io.readBinary(data)).getRoot();
  // Grab3D embeds a licence tag. The six CC0 busts from Mint give
  // their grants on the model pages, listed in THIRD-PARTY-NOTICES.
  if(!bust&&asset.listNodes()[0].getExtras().license!=='CC0-1.0')throw Error('Unexpected licence on '+name);
  return asset.listMeshes()[0].listPrimitives()[0];
}

const clamp=x=>Math.min(1,Math.max(0,x));
function ease(value,low,high){
  const t=clamp((value-low)/(high-low));
  return t*t*(3-2*t);
}

// Fit hair before both the cylindrical projection and remeshing. Moving
// just the runtime vertices leaves the parting, ears and fringe behind.
function fitPortrait(key,x,h,z){
  if(key==='braided'){
    // Wind the plait flat under the cap, with a continuous turn at the nape.
    const tuck=ease(h,1.605,1.751);
    const back=z*(1-.29*tuck);
    const plait=Math.max(0,-back-.069)*ease(h,1.571,1.602);
    const nape=ease(-back,.037,.067)*ease(h,1.517,1.574)*(1-ease(h,1.593,1.612));
    const gather=ease(-back,.026,.067)*ease(h,1.589,1.624);
    return [x*(1-.31*tuck-.086*gather),h-.046*tuck,back+.48*plait-.014*nape];
  }
  if(key==='youth'){
    // Set the throat over the collar. Round the back hair into the
    // sides and sweep the forelock away from the band, clear of the eyes.
    z+=.016*ease(1.521-h,0,.065);
    // The bust has a round mounting pad joined to the back of the head.
    // Continue the oval measured to either side of the pad across it.
    const curve=ease(h,1.537,1.615);
    const side=clamp(Math.abs(x)/(.059+.026*curve));
    const rear=(.053+.026*curve)*Math.sqrt(1-.8*side*side);
    z+=.994*Math.max(0,-z-rear);
    const tuck=ease(h,1.589,1.653),front=ease(z,.003,.077);
    return [x*(1-.08*tuck),h-.005*tuck-.011*front*ease(h,1.62,1.685),
      z-.038*front*ease(h,1.583,1.65)];
  }
  if(key==='silver'){
    // Gather the long hair inside the collar and veil.
    const gather=ease(h,1.449,1.505);
    const fall=1-ease(h,1.574,1.692);
    const centre=ease(Math.abs(x),.019,.051);
    const sweep=ease(h,1.564,1.627);
    const temple=ease(Math.abs(x),.047,.098);
    return [x*(1-.163*gather*fall),h,
      z-.017*centre*Math.max(sweep,temple*gather)*ease(z,-.015,.082)];
  }
  if(key==='elder'){
    // Blend the squared-off tuft into the crown. Keep the receding hairline.
    const r=(x/.101)**2+((z-.024)/.121)**2;
    const crown=1.606+.114*Math.sqrt(Math.max(.02,1-r));
    h+=.89*(crown-h)*ease(h,1.673,1.714)*(1-ease(r,.58,.85));
  }
  return [x,h,z];
}

// Fill the matching patch across the seam of the cylindrical strip with
// hair sampled on each side at the same height. Keep the lower hairline.
function continueHair({sides}){
  const width=768;
  for(let y=138;y<286;y++)for(let d=-86;d<=86;d++){
    const radius=(d/87)**2+((y-212)/74)**2;
    const weight=1-ease(radius,.73,1);
    if(!weight)continue;
    const left=width-88-Math.round(Math.abs(d)*.25),right=width-left;
    const mix=ease(d,-44,44);
    for(let k=0;k<3;k++){
      const start=y*width*3+k,i=start+3*((d+width)%width);
      const sample=start-3*width*Math.round(7*ease(y,231,258)*(1-Math.abs(d)/87));
      const hue=sides[sample+3*left]*(1-mix)+sides[sample+3*right]*mix;
      sides[i]=Math.round(sides[i]*(1-weight)+hue*weight);
    }
  }
}

async function bake(key,name,checksum,triangles,{low=-1,dy=0,dz=0,dx=0,turn=0,scale=1,tilt=0,bust=false}={}){
  const prim=await source(name,checksum,bust);
  const p=prim.getAttribute('POSITION').getArray(),uv=prim.getAttribute('TEXCOORD_0').getArray();
  const src=prim.getIndices().getArray();
  const {data,info:{width:w,height:h}}=await sharp(prim.getMaterial().getBaseColorTexture().getImage())
    .removeAlpha().raw().toBuffer({resolveWithObject:true});
  const c=Math.cos(turn),s=Math.sin(turn),input=[],albedo=[];
  const under=bust?(1.439-dy)/scale:key==='braided'?1.298:key==='bearded'?1.478:low;
  const face=bust||['clean','bearded','braided'].includes(key);
  const slender=['braided','parted','silver','youth'].includes(key);
  const pitch=bust?.00174:{clean:.00165,braided:.0018,bearded:.00192,horse:.011,goat:.008,dog:.007,cow:.011}[key];
  const ct=Math.cos(tilt),st=Math.sin(tilt);
  const height=i=>ct*p[3*i+1]-st*p[3*i+2];
  for(let i=0;i<p.length/3;i++){
    const x=p[3*i],y=height(i),z=st*p[3*i+1]+ct*p[3*i+2];
    const level=scale*y+dy,lateral=(c*x+s*z)*scale+dx;
    let depth=(c*z-s*x)*scale+dz;
    // The backs of the busts widen into their plinths. Trim those
    // projections to the nape before voxelising the skin and hair.
    if(bust&&!slender&&depth<-.044){
      depth+=.91*(-.044-depth)*ease(1.566-level,0,.064);
    }
    if(face)input.push(...fitPortrait(key,lateral,level,depth));
    else input.push(lateral,level,depth);
    albedo.push(0,0,0);
    if(y<under)continue;
    const u=clamp(uv[i*2])*w-.5,v=clamp(uv[i*2+1])*h-.5;
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){
      const l=Math.floor(u)+a,t=Math.floor(v)+b;
      const texel=3*(Math.max(0,Math.min(l,w-1))+w*Math.max(0,Math.min(t,h-1)));
      const weight=(1-Math.abs(u-l))*(1-Math.abs(v-t));
      for(let j=0;j<3;j++)albedo[i*3+j]+=data[texel+j]/255*weight;
    }
    if(key==='youth'&&depth<-.074&&level>1.518&&level<1.628){
      const mount=ease(-depth,.074,.096);
      for(let j=0;j<3;j++)albedo[i*3+j]*=1-mount*[.38,.49,.55][j];
    }
  }
  if(face){
    if(turn!==0)throw Error('Rotate portrait normals and points together');
    const normals=prim.getAttribute('NORMAL').getArray().slice();
    if(tilt)for(let k=0;k<normals.length;k+=3){
      const y=normals[k+1],z=normals[k+2];
      normals[k+1]=ct*y-st*z;normals[k+2]=st*y+ct*z;
    }
    const strip=portraitStrip(input,uv,src,data,w,h,normals);
    if(key==='youth')continueHair(strip);
    strips.push(strip);
    if(process.argv.includes('--strips'))return;
  }
  function surface(limit,fit){
    const remap=new Map(),crop=[],dye=[],trianglesIn=[];
    for(let i=0;i<src.length;i+=3){
      const a=height(src[i]),b=height(src[i+1]),c=height(src[i+2]);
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
            const centre=slender?.015:-.007;
            const r=Math.hypot(x/(slender?.048:.061),(z-centre)/(slender?.051:.064));
            const across=clamp((z-.061)/.031);
            const s=clamp((1.486-y-(slender?.014:.023)*across)/.024);
            amount=s*s*(3-2*s);
            const shrink=1-amount*(1-1/Math.max(1,r));
            x*=shrink;z=centre+(z-centre)*shrink;
          }
          crop.push(x,y,z);
          const neck=slender?[.756,.514,.391]:[.559,.361,.289];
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
// Normalise busts at the eyes and chin. Surface normals, the mouth and
// the texture projections all use the same standing reference frame.
await bake('parted','young-woman-head','988eece4bcd306e9a49ac14e6e64408ca8238ee4cab7352042fc52f2021ce6ba',7900,
  {bust:true,scale:.165,dy:1.55,dz:.025});
await bake('silver','middle-aged-woman-head','8f8e48f57262a6b35491686734ecda6f1500a71bb87f8d1a47b55ab0710532bc',8500,
  {bust:true,scale:.169,dy:1.55,dz:.026});
await bake('youth','teenage-boy-head','b7ffc08d7381ab487c20078c1ec154d134cba8276b5f6284ef78ca7a9138f1b0',8150,
  {bust:true,scale:.165,dy:1.567,dz:.007,tilt:-.014});
await bake('elder','old-man-head','dcfabba7004ac57f6e1aaf978b189c25451b914ff1e708bdb689734902eaebfc',7900,
  {bust:true,scale:.166,dy:1.568,dz:.024,tilt:-.114});
await bake('moustache','middle-aged-man-head','8767983904e0ebe2ef8c3c50596443e7f61ceca055497f7862149c249ee75951',7750,
  {bust:true,scale:.168,dy:1.568,dz:.022,dx:-.0013});
await bake('trimmed','middle-eastern-man-head','de305f8548cae916d892b52f087cf8f8502fb2cf97d18b10710ff102ea175d87',7850,
  {bust:true,scale:.172,dy:1.568,dz:.025,dx:.0008});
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
