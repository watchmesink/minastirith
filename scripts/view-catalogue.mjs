// Build one small preview sheet from the GPU's clean view captures.
// Usage: node scripts/view-catalogue.mjs <directory of final-VIEW.png files>
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const folder=process.argv[2];
if(!folder)throw new Error('Pass the directory of rendered views.');
const views=JSON.parse(await readFile('assets/source/viewpoints.json','utf8'));
const width=224,height=140,columns=5;
const frames=[];
for(const [i,view] of views.entries()){
  const input=await sharp(path.join(folder,'final-'+view.id+'.png'))
    .resize(width,height,{fit:'cover'}).sharpen({sigma:.62}).png().toBuffer();
  frames.push({input,left:i%columns*width,top:Math.floor(i/columns)*height});
}
await sharp({create:{width:width*columns,height:height*Math.ceil(views.length/columns),
  channels:3,background:'#172025'}}).composite(frames).webp({quality:84}).toFile('public/textures/views.webp');
