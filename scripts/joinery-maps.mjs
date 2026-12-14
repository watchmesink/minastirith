// A second, measured scale of wear over the generated oak. Red stores
// lightness, green roughness and blue fine occlusion. Iron also has the
// scanned OpenGL normals. Keep each channel in linear, non-colour space.
import { metadata, readMap, target } from './polyhaven.mjs';
import path from 'node:path';
import sharp from 'sharp';
for(const [name,id] of [['grain','fine_grained_wood'],['scale','rust_coarse_01']]){
  const files=await metadata(id);
  const map=k=>readMap(files[k]['1k'].jpg);
  const channels=[];
  let dims;
  for(const input of ['Diffuse','Rough','AO']){
    const {data,info}=await sharp(await map(input)).greyscale().raw().toBuffer({resolveWithObject:true});
    if(dims&&(info.width!==dims.width||info.height!==dims.height))throw new Error('Mismatched '+id);
    dims=info;
    channels.push(data);
  }
  const {width,height}=dims;
  const pixels=Buffer.alloc(width*height*3);
  for(let i=0;i<pixels.length;i++)pixels[i]=channels[i%3][Math.floor(i/3)];
  const rgb=sharp(pixels,{raw:{width,height,channels:3}});
  await rgb.webp({quality:97,smartSubsample:true,effort:5}).toFile(path.join(target,name+'-wear.webp'));
  if(name==='scale'){
    await sharp(await map('nor_gl')).webp({quality:96,effort:5}).toFile(path.join(target,'scale-normal.webp'));
  }
  console.log(id,width,height);
}
