// Offline LOD authoring. The source fir has millions of triangles in its
// needles alone. Preserve the distribution of its boughs in 3D, reducing
// only the woody mesh with quadric simplification. See THIRD-PARTY-NOTICES.
import { cypress } from './cypress.mjs';
import { sections, writeSections } from './crown-sections.mjs';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { root, target, readMap, metadata } from './polyhaven.mjs';
import sharp from 'sharp';
import path from 'node:path';

await MeshoptSimplifier.ready;
const doc=new Document(),scene=doc.createScene('Ground flora and orchard trees');
const buffer=doc.createBuffer();
let seed=2081;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const materials=new Map();

async function source(id){
  const file=(await metadata(id)).gltf['1k'].gltf;
  const header=JSON.parse(await readMap(file));
  const binary=await readMap(file.include[header.buffers[0].uri]);
  function array(id){
    const a=header.accessors[id],view=header.bufferViews[a.bufferView];
    if(view.byteStride||a.sparse)throw Error('Expected packed attribute in '+id);
    const n={VEC3:3,VEC2:2,SCALAR:1}[a.type];
    const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    return new Type(binary.buffer,binary.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*n);
  }
  return i=>header.meshes[i].primitives.map(p=>({
    pos:array(p.attributes.POSITION),normal:array(p.attributes.NORMAL),
    uv:array(p.attributes.TEXCOORD_0),index:array(p.indices),
    leaf:header.materials[p.material].alphaMode==='BLEND',
    min:header.accessors[p.attributes.POSITION].min,
    max:header.accessors[p.attributes.POSITION].max,
  }));
}

function batch(){return {p:[],n:[],uv:[],col:[],idx:[]};}
function geometry(name,key,part,out){
  const mesh=doc.createMesh(name);
  if(!materials.has(key))materials.set(key,doc.createMaterial('MT_'+key));
  const attribute=(type,a)=>doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  const primitive=doc.createPrimitive()
    .setAttribute('POSITION',attribute('VEC3',new Float32Array(out.p)))
    .setAttribute('NORMAL',attribute('VEC3',new Float32Array(out.n)))
    .setAttribute('TEXCOORD_0',attribute('VEC2',new Float32Array(out.uv)))
    .setAttribute('COLOR_0',attribute('VEC3',Uint8Array.from(out.col,c=>Math.max(0,Math.min(255,c*255)))).setNormalized(true))
    .setIndices(attribute('SCALAR',new Uint32Array(out.idx))).setMaterial(materials.get(key));
  mesh.addPrimitive(primitive);
  scene.addChild(doc.createNode(name).setMesh(mesh).setExtras({part}));
  console.log(name,Math.round(out.idx.length/3),'triangles');
}

// This scan splits vertices at every hard normal as well as along UV
// seams. Join only coincident positions in the SAME texture island. The
// simplifier must see a compact vertex set to classify the seams correctly.
function weldNormals({pos,normal,uv,index}){
  const map=new Map(),p=[],n=[],t=[],remap=new Uint32Array(pos.length/3);
  for(let i=0;i<remap.length;i++){
    const point=pos.subarray(i*3,i*3+3),pair=uv.subarray(i*2,i*2+2);
    const key=point.join('/')+'/'+pair.join('/');
    if(!map.has(key)){
      map.set(key,p.length/3);
      p.push(...point);n.push(0,0,0);t.push(...pair);
    }
    const v=remap[i]=map.get(key);
    for(let a=0;a<3;a++)n[v*3+a]+=normal[i*3+a];
  }
  for(let i=0;i<n.length;i+=3){
    const inv=1/(Math.hypot(n[i],n[i+1],n[i+2])||1);
    n[i]*=inv;n[i+1]*=inv;n[i+2]*=inv;
  }
  return {pos:new Float32Array(p),normal:new Float32Array(n),
    uv:new Float32Array(t),index:Uint32Array.from(index,i=>remap[i])};
}
function uvArea(index,uv){
  let sum=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*2,b=index[i+1]*2,c=index[i+2]*2;
    sum+=Math.abs((uv[b]-uv[a])*(uv[c+1]-uv[a+1])-(uv[c]-uv[a])*(uv[b+1]-uv[a+1]));
  }
  return sum*.5;
}

function solid(out,data,scale,limit,wood=false,flags=['Prune']){
  const {pos,uv,normal}=data;
  const src=Uint32Array.from(data.index);
  const ids=src.length>limit*3?MeshoptSimplifier.simplify(src,pos,3,limit*3,.072,flags)[0]:src;
  const map=new Map();
  for(const i of ids){
    let next=map.get(i);
    if(next===undefined){
      map.set(i,next=out.p.length/3);
      const x=pos[i*3]*scale,y=pos[i*3+1]*scale,z=pos[i*3+2]*scale;
      out.p.push(x,y,z);
      out.n.push(...normal.subarray(3*i,3*i+3));
      if(wood)out.uv.push((x+.77*z)*.87,y*.53);
      else out.uv.push(uv[2*i],uv[2*i+1]);
      const t=wood?.91:.39+.61*Math.min(1,y*2.34);
      out.col.push(t,t,t);
    }
    out.idx.push(next);
  }
}

// A voxel records the support of an individual cluster of leaves. Orient
// two intersecting, slightly folded sprays away from the stem. Their
// dimensions depend on local leaf density and the kind of crown.
function sprays(data,scale,step,broad){
  const bins=new Map(),p=data.pos;
  const top=data.max[1]*scale;
  for(let i=0;i<p.length;i+=21){
    const x=p[i]*scale,y=p[i+1]*scale,z=p[i+2]*scale;
    const k=Math.floor(x/step)+256*Math.floor(z/step)+65536*Math.floor(y/step);
    let b=bins.get(k);
    if(!b)bins.set(k,b=[0,0,0,0]);
    b[0]+=x;b[1]+=y;b[2]+=z;b[3]++;
  }
  const out=batch();
  for(const [sx,sy,sz,count] of bins.values()){
    if(count<3)continue;
    const x=sx/count,y=sy/count,z=sz/count;
    const h=y/top;
    const r=Math.hypot(x,z);
    const mass=Math.min(1,Math.sqrt(count/60));
    const radius=step*(.57+.41*mass+.39*rand());
    const azimuth=Math.atan2(z,x)+.7*(rand()-.5);
    const light=(.52+.36*h+.26*Math.min(r/2,1))*(.72+.57*rand());
    const tint=broad?[.75,.83,.74]:[.84,.92,.78];
    const cell=broad?(rand()>.5?2:0):(rand()>.5?1:3);
    const u=(cell%2)*.5,v=cell>1?0:.5;
    for(let j=0;j<2;j++){
      const a=azimuth+(.23+rand()*(broad?1.44:.89))*(j===0?1:-1);
      const dx=Math.cos(a),dz=Math.sin(a);
      const tilt=broad?.47+rand()*.96:(j===0?-.94+.75*rand():-.39+rand()*.56)+.59*h*h;
      const maxY=Math.sin(tilt),reach=Math.cos(tilt),across=radius*(.74+.27*rand());
      const start=out.p.length/3;
      for(let k=0;k<2;k++){
        for(let side=-1;side<=1;side++){
          const bend=side===0?0:((.21+.23*k)*(broad?1.:1.45));
          const along=radius*(k*2.05-.79);
          const offset=across*side;
          out.p.push(x+along*dx*reach-dz*offset,y+along*maxY-radius*bend,z+along*dz*reach+dx*offset);
          let nx=dx*.37-dz*side*.43,ny=.41+.24*rand(),nz=dz*.37+dx*side*.43;
          const len=Math.hypot(nx,ny,nz);
          out.n.push(nx/len,ny/len,nz/len);
          out.uv.push(u+.25+side*.245,v+.006+k*.488);
          const tone=light*(k===0?.73:1.15);
          out.col.push(tint[0]*tone,tint[1]*tone,tint[2]*tone);
        }
      }
      for(let t=start;t<start+2;t++)out.idx.push(t,t+1,t+3,t+3,t+1,t+4);
    }
  }
  return out;
}
function tree(data,part,height,step,broad=false){
  const trunk=batch(),leaves=data.find(p=>p.leaf);
  const scale=height/leaves.max[1];
  for(const p of data)if(!p.leaf)solid(trunk,p,scale,broad?1840:2470,true);
  geometry(part+'_wood','bark',part,trunk);
  const stem=batch();
  for(const p of data)if(!p.leaf)solid(stem,p,scale,142,true,['Prune','Permissive']);
  geometry(part+'_stem','bark',part,stem);
  const crown=sprays(leaves,scale,step,broad);
  geometry(part+'_sprays','bough',part,crown);
  sections(part,crown,trunk,batch,geometry);
}

for(const [id,part,i,size] of [['fern_02','fern',2,1.86],['shrub_02','hedge',1,.98],['grass_medium_01','grass',3,1.59]]){
  const data=(await source(id))(i)[0],out=batch();
  solid(out,data,size,part==='hedge'?1900:990);
  geometry(part,part,part,out);
}
tree((await source('tree_small_02'))(0),'broad',10.35,.318,true);
tree((await source('fir_sapling_medium'))(0),'pine_0',13.55,.317);
const fir=await source('fir_tree_01');
tree(fir(0),'pine_1',14.92,.274);
tree(fir(1),'pine_2',13.2,.296);
for(let i=0;i<3;i++)cypress(i,batch,geometry,sections);
// Each glTF primitive uses the UV atlas of the source scan. Embed the
// foot below its tangent plane, with the longest horizontal span set to 2 m.
for(const [id,key,indices] of [
  ['rock_moss_set_01','moss',[0,2,3]],
  ['boulder_01','boulder',[0]]
]){
  const files=(await metadata(id)).gltf['1k'].gltf.include;
  for(const [map,suffix] of [['diff','color'],['nor_gl','normal']]){
    const image=await readMap(files['textures/'+id+'_'+map+'_1k.jpg']);
    await sharp(image).webp({quality:91}).toFile(path.join(target,key+'-'+suffix+'.webp'));
  }
  const scan=await source(id);
  for(const n of indices){
    const data=scan(n)[0],out=batch(),{min,max}=data;
    const width=Math.max(max[0]-min[0],max[2]-min[2]),height=(max[1]-min[1])*2/width;
    const angular=key==='boulder';
    solid(out,angular?weldNormals(data):data,2/width,angular?1790:1160);
    const coverage=uvArea(out.idx,out.uv)/uvArea(data.index,data.uv);
    if(!(coverage>.95&&coverage<1.05))throw Error(key+' lost its texture islands');
    if(out.idx.length>2100*3)throw Error('Rock LOD too large for instancing');
    for(let i=0;i<out.p.length;i+=3){
      out.p[i]-=(max[0]+min[0])/width;
      out.p[i+1]-=min[1]*2/width+height*.38;
      out.p[i+2]-=(max[2]+min[2])/width;
      const brightness=.55+.45*Math.min(1.,Math.max(0.,out.p[i+1]/height*2.3));
      out.col[i]=out.col[i+1]=out.col[i+2]=brightness;
    }
    geometry(key+'_'+n,key,'stone',out);
  }
}
await writeSections();
await new NodeIO().write(path.join(root,'assets/source/exports/woodland.glb'),doc);
