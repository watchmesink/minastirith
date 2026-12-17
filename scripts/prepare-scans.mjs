// Optional, offline asset preparation. The site uses only the checked-in WebPs.
// Sources and CC0 notice are collected in THIRD-PARTY-NOTICES.md.
import { cache, target, readMap, metadata } from './polyhaven.mjs';
import path from 'node:path';
import sharp from 'sharp';
import { FloatType } from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const scans = {
  linen: 'rough_linen', calcite: 'marble_rock_02', crag: 'marble_cliff_02', shelf: 'marble_cliff_05', ashlar: 'white_sandstone_blocks_02',
  setts: 'cobblestone_floor_07', meadow: 'leafy_grass', shingle: 'roof_slates_03',
  scree: 'aerial_rocks_04', bark: 'bark_brown_02', track: 'grass_path_3',
};
const foliage = {
  fir: ['fir_tree_01','twig_diff','twig_alpha'],
  blades: ['grass_medium_01','Diffuse','Alpha'],
  thicket: ['shrub_01','Diffuse','Alpha'],
  hedge: ['shrub_02','Diffuse','Alpha'],
  fern: ['fern_02','Diffuse','Alpha'],
};
const skies = { morning: 'kloofendal_48d_partly_cloudy_puresky', dusk: 'kloppenheim_06_puresky' };

const save = (image, name, quality = 89) => image.webp({ quality, effort: 6, smartSubsample: true })
  .toFile(path.join(target, name + '.webp'));
async function scan(key, id) {
  const files = await metadata(id);
  const size = key === 'crag' || key === 'shingle' ? '2k' : '1k';
  const diffuse = await readMap(files.Diffuse[size].jpg);
  if(key==='linen'){
    // Remove the dye from the 271 mm swatch. Store lightness with
    // ambient occlusion, roughness, and thread height in one texture.
    const channel=image=>sharp(image).greyscale().raw().toBuffer();
    const [a,ao,rough,h]=await Promise.all([channel(diffuse),...['AO','Rough','Displacement']
      .map(type=>readMap(files[type][size].jpg).then(channel))]);
    const {width,height}=await sharp(diffuse).metadata();
    const cloth=Buffer.alloc(3*width*height);
    if([a,ao,rough,h].some(map=>map.length!==width*height))throw Error('Mismatched linen scans');
    for(let i=0;i<a.length;i++){
      cloth[i*3]=Math.max(0,Math.min(255,Math.round(127+1.47*(a[i]-167)+.823*(ao[i]-197))));
      cloth[i*3+1]=rough[i];
      cloth[i*3+2]=h[i];
    }
    await save(sharp(cloth,{raw:{width,height,channels:3}}),key,96);
    console.log(key,id,width,height);
    return;
  }
  if(key==='calcite'){
    // The rock is cut and polished in the hall. Retain only the veins.
    await save(sharp(diffuse).greyscale(),key+'-color',94);
    return;
  }
  const normal = await readMap(files.nor_gl[size].jpg);
  await save(sharp(diffuse), key + '-color');
  await save(sharp(normal), key + '-normal', 92);
  if (key==='ashlar'||key==='shingle') {
    const ao=await readMap(files.AO[size].jpg);
    if (key==='ashlar')await save(sharp(ao),key+'-ao');
    // Keep roughness in G for the standard BRDF. Pack the measured
    // elevation in B, so relief mapping needs no extra GL sampler.
    const rough = await sharp(await readMap(files.Rough[size].jpg)).greyscale()
      .raw().toBuffer({ resolveWithObject: true });
    const heightMap = await sharp(await readMap(files.Displacement[size].jpg))
      .greyscale().raw().toBuffer();
    const cavities=key==='shingle'?await sharp(ao).greyscale().raw().toBuffer():rough.data;
    if (heightMap.length!==rough.data.length||cavities.length!==heightMap.length)
      throw Error('Mismatched surface maps for '+key);
    const pixels = Buffer.alloc(rough.data.length * 3);
    for (let j=0;j<heightMap.length;j++) {
      pixels[3*j] = cavities[j];
      pixels[3*j+1] = rough.data[j];
      pixels[3*j+2] = heightMap[j];
    }
    const {width,height} = rough.info;
    await save(sharp(pixels, { raw: { width, height, channels: 3 } }), key+'-roughness', 96);
  }
  console.log(key, id);
}
async function sky(key, id) {
  const files = await metadata(id);
  const file = await readMap(files.hdri[key==='morning'?'8k':'4k'].hdr);
  const { data, width, height } = new HDRLoader().setDataType(FloatType)
    .parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  // Keep the hemisphere, centred in azimuth on the sun. Encode radiance
  // logarithmically so cloud edges retain colour far above diffuse white.
  const pixels = width * height / 2;
  const luminance = i => data[4*i] * .2126 + data[4*i+1] * .7152 + data[4*i+2] * .0722;
  const samples = [];
  let peak = 0;
  for (let i = 0; i < pixels; i++) {
    if (luminance(i) > luminance(peak)) peak = i;
    if (i % 101 === 0) samples.push(luminance(i));
  }
  samples.sort((a,b) => a-b);
  const scale = .58 / samples[Math.floor(samples.length*.5)];
  const packed = Buffer.alloc(3 * pixels);
  for (let i = 0; i < pixels; i++) {
    const x = (i + peak % width + width/2) % width;
    const index = 4 * (i - i % width + x);
    for (let c = 0; c < 3; c++) {
      packed[i*3+c] = Math.min(255, Math.round(255 * Math.log2(1 + scale * data[index+c] * 4) / 7));
    }
  }
  console.log(key, id, 'solar elevation', (1 - (Math.floor(peak/width)+.5)/(height/2))*90,
    'peak', luminance(peak)*scale, 'scale', scale);
  const hdr=sharp(packed, {raw:{width,height:height/2,channels:3}});
  if(width>6144)hdr.resize(6144);
  // Log radiance magnifies 4:2:0 colour blocks in clear gradients.
  await hdr.webp({lossless:true, effort:5}).toFile(path.join(target, key+'-sky.webp'));
}
async function cutout(key, [id, color, alpha]) {
  const files = await metadata(id);
  const base = await readMap(files[color]['1k'].jpg);
  const mask = await readMap(files[alpha]['1k'].png);
  const channel = await sharp(mask).removeAlpha().greyscale().raw().toBuffer();
  const {width,height} = await sharp(base).metadata();
  await sharp(base).joinChannel(channel,{raw:{width,height,channels:1}}).png().toFile(path.join(cache,key+'.png'));
  if(['hedge','fern','blades'].includes(key))
    await save(sharp(path.join(cache,key+'.png')),key+'-color',93);
  console.log(key, id, width, height);
}
for (const [key, id] of Object.entries({...skies, ...scans, ...foliage})) {
  if (process.argv.length > 2 && !process.argv.includes(key)) continue;
  try { await (key in skies ? sky : key in foliage ? cutout : scan)(key, id); }
  catch (e) { console.error(key, e.message); process.exitCode = 1; }
}
