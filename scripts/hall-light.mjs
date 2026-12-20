// Tower Hall, northern lodgings, east ward, summit and House of the Stewards. One
// non-mipmapped atlas keeps even the limestone shader within WebGL2's
// minimum texture-unit budget. The eye still renders all direct light.
import { transport } from './irradiance.mjs';
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const atlasWidth=1728,atlasHeight=3160;
const pixels=Buffer.alloc(3*atlasWidth*atlasHeight);
async function bake(spec,cols,start){
  const [width,height,depth]=spec.dims;
  const incident=await transport(spec);
  if(width*cols>atlasWidth||start+Math.ceil(height/cols)*depth>atlasHeight)
    throw Error(spec.name+' outside interior light atlas');
  for(let z=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=x+width*(y+height*z),u=x+width*(y%cols),v=start+z+depth*Math.floor(y/cols);
    for(let k=0;k<3;k++)pixels[3*(u+v*atlasWidth)+k]=Math.round(255*Math.sqrt(Math.min(1,incident[k][i])));
  }
}

await bake({
  name:'Tower Hall',files:['landmarks.glb','tower-hall.glb'],
  origin:[-44,212,-18],dims:[144,84,108],resolution:3,
  include:node=>node.getExtras().towerHall,
  reflectance:key=>({gold:.4,basalt:.038,black_marble:.044,metal:.15,dark:.06,marble:.73,statuary:.61,
    hall_floor:.68,vault:.36,trim:.51,stone:.42})[key]??.3,
  samples:[168,78],
},12,0);

await bake({
  name:'North lodging',files:['landmarks.glb'],
  origin:[-30,212,-73.5],dims:[168,108,96],resolution:6,
  include:node=>node.getName().startsWith('Citadel approach'),
  reflectance:key=>({stone:.65,trim:.72,paving:.32,wood:.196,cloth:.49,gold:.38,dark:.04})[key]??.21,
  samples:[205,96],blur:3,
},10,756);

await bake({
  name:'East ward',files:['landmarks.glb'],
  origin:[29,191,83],dims:[96,54,96],resolution:8,
  include:node=>node.getName().startsWith('Houses of Healing'),
  reflectance:key=>({stone:.59,trim:.71,wood:.185,cloth:.64,gold:.38,dark:.04})[key]??.21,
  samples:[205,96],blur:3,
},18,1812);

await bake({
  name:'Under the summit',files:['landmarks.glb'],
  origin:[-14,289.4,-3],dims:[72,108,72],resolution:12,
  include:node=>node.getExtras().towerHall,
  reflectance:key=>({anor:.013,black_marble:.046,metal:.12,marble:.69,trim:.61,stone:.52,wood:.14})[key]??.24,
  samples:[246,118],blur:2,
},24,2100);

// The volume includes the entire portico. Its deep shade is important
// for the balance between the open leaves and the high ring of windows.
await bake({
  name:'House of the Stewards',files:['defences.glb'],
  origin:[-402.6,150,6],dims:[96,126,100],resolution:5,
  include:node=>node.getExtras().hallows,
  reflectance:key=>({marble:.73,statuary:.63,wood:.16,metal:.14,cloth:.53,
    trim:.53,stone:.43,paving:.33,basalt:.038})[key]??.22,
  samples:[198,93],blur:2,
},18,2460);

await sharp(pixels,{raw:{width:atlasWidth,height:atlasHeight,channels:3}})
  .webp({lossless:true,effort:5}).toFile(path.join(root,'public/textures/hall-light.webp'));
