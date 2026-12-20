import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, weld, prune, instance, meshopt, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readdir, stat, writeFile, readFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { partition } from './draw-cells.mjs';
import { dressEdges,dressedAssets } from './arris.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'assets/source/exports');
const target = path.join(root, 'public/assets');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder,
});
// The Python generator cannot know the final Meshopt lengths. Only
// publish its draft after every asset has been measured successfully.
const manifestPath = path.join(root, 'public/scene-manifest.json');
const draft = path.join(source,'.scene-manifest.pending');
let body;
try {
  body=await readFile(draft,'utf8');
} catch(error) {
  if(error.code!=='ENOENT')throw error;
}
const manifest=JSON.parse(body??await readFile(manifestPath,'utf8'));
const sizes = [];
const dressing=Math.max(...await Promise.all(['./arris.mjs','../assets/source/edge-codes.json'].map(
  async path=>(await stat(new URL(path,import.meta.url))).mtimeMs)));
const decodedBytes = {};
function measure(file, bytes) {
  // Include all decoded vertex and index views, independent of compression ratio.
  const header = JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  decodedBytes['assets/'+file] = header.bufferViews.reduce((sum,v)=>sum+v.byteLength,0);
}
const priority=['structure.glb','defences.glb','courts.glb','landmarks.glb','landscape-low.glb','city-distant.glb','collision.glb','landscape-near.glb'];
const files=(await readdir(source)).filter(f=>f.endsWith('.glb')).sort((a,b)=>{
  const ai=priority.indexOf(a),bi=priority.indexOf(b);
  return (ai<0?99:ai)-(bi<0?99:bi)||a.localeCompare(b);
});
for (const file of files) {
  const originalInfo=await stat(path.join(source,file));
  try {
    const previous=await stat(path.join(target,file));
    const header=await readFile(path.join(target,file));
    const updated=dressedAssets.test(file)?Math.max(dressing,originalInfo.mtimeMs):originalInfo.mtimeMs;
    if(!process.argv.includes('--force')&&previous.mtimeMs>updated&&header.length>=12&&header.readUInt32LE(0)===0x46546c67&&header.readUInt32LE(8)===header.length) {
      measure(file, header);
      sizes.push({file,originalBytes:originalInfo.size,bytes:previous.size,saving:+(1-previous.size/originalInfo.size).toFixed(3)});
      console.log(`${file}: up to date`);continue;
    }
  } catch { /* First export. */ }
  const doc = await io.read(path.join(source, file));
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  dressEdges(doc,file);
  if(file==='collision.glb')for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
    for(const semantic of primitive.listSemantics())if(semantic!=='POSITION')primitive.setAttribute(semantic,null);
    primitive.setMaterial(null);
  }
  // The GLB exporter uses repeating, metre-scale UVs outside [0,1].
  // Snap them to half a texel before welding. Meshopt can then compress
  // repeated small deltas without clamping UVs or changing the material.
  if(!file.startsWith('landscape-')&&file!=='collision.glb'){
    for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
      const uv=primitive.getAttribute('TEXCOORD_0')?.getArray();
      if(uv)for(let i=0;i<uv.length;i++)uv[i]=Math.round(uv[i]*2048)/2048;
    }
  }
  // Materials are bound at runtime. Their metre-scale UVs must survive pruning.
  await doc.transform(dedup({keepUniqueNames:true}), weld(), prune({keepAttributes:true,keepExtras:true}));
  if (file === 'farms-and-orchards.glb' || file.endsWith('-high.glb')) await doc.transform(instance({ min: 2 }));
  if(file.startsWith('landscape-')||['farms-and-orchards.glb','woodland.glb','figures.glb','collision.glb'].includes(file)){
    // The replacement grove meshes share the same metre-space instance
    // transforms. Position quantization would bake a per-mesh scale into them.
    // Shared terrain boundaries retain exact float positions across sectors.
    await doc.transform(reorder({encoder:MeshoptEncoder,target:'size'}),quantize({pattern:/^(NORMAL|COLOR_0)$/,quantizeNormal:12,quantizeColor:8}));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  }else await doc.transform(meshopt({
    encoder: MeshoptEncoder, level: 'medium',
    quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 16,
    quantizeColor: 8, quantizeGeneric: 8,
  }));
  for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
    if(file!=='collision.glb'&&!primitive.getAttribute('TEXCOORD_0'))throw new Error(`${file}: the surface UVs were removed during optimization.`);
  }
  partition(file,doc);
  const payload=await io.writeBinary(doc);
  const buffer=Buffer.from(payload.buffer,payload.byteOffset,payload.byteLength);
  measure(file,buffer);
  const temporary=path.join(source,'.delivery-'+process.pid+'.tmp');
  await writeFile(temporary,buffer);
  await rename(temporary,path.join(target,file));
  const original = (await stat(path.join(source, file))).size;
  const bytes = (await stat(path.join(target, file))).size;
  sizes.push({ file, originalBytes: original, bytes, saving: +(1 - bytes / original).toFixed(3) });
  console.log(`${file}: ${(original / 1048576).toFixed(2)} → ${(bytes / 1048576).toFixed(2)} MiB`);
}
await writeFile(path.join(root, 'docs/validation/asset-sizes.json'), JSON.stringify(sizes, null, 2));
manifest.decodedBytes = decodedBytes;
manifest.assetBytes = Object.fromEntries(sizes.map(a=>[`assets/${a.file}`, a.bytes]));
const complete=JSON.stringify(manifest,null,2);
if(complete!==await readFile(manifestPath,'utf8').catch(error=>{
  if(error.code!=='ENOENT')throw error;
  return '';
})){
  const temporary=path.join(source,'.manifest-'+process.pid+'.tmp');
  await writeFile(temporary,complete);
  await rename(temporary,manifestPath);
}
if(body!==undefined&&body===await readFile(draft,'utf8'))await rm(draft);
