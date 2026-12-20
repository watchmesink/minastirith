// Pool the secondary light in narrow streets and under galleries. Use
// the massing mesh for the houses, the actual curves, steps and arcades
// for public buildings. Each texel holds all three lighting situations.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { transport } from './irradiance.mjs';

const origin=[-336,-6.3,-336],dims=[320,150,320],pitch=2.1;
const [width,height,depth]=dims;
const materials={stone:.52,trim:.63,paving:.29,dark:.048,roof:.16,roof_warm:.19,rock:.23,
  terrain:.19,wall_dark:.043,wood:.17,metal:.08,patina:.22,verdigris:.27,marble:.68,
  hall_floor:.51,vault:.42,statuary:.62,glass:.08,water:.09,garden:.21,black_marble:.048};
const incident=await transport({
  name:'City',files:['landscape-near.glb','structure.glb','defences.glb','courts.glb','landmarks.glb','city-distant.glb'],
  origin,dims,resolution:1/pitch,reflectance:key=>materials[key]??0,sampling:2.3,samples:[96,44],blur:2,
});

// The centre climbs seven hundred feet. Store a sliding vertical window
// over the hill so the GPU doesn't have to keep 140 m of solid rock.
const pixels=Buffer.alloc(3*64*width*depth);
for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
  const radius=Math.hypot((x+.5)*pitch+origin[0],(z+.5)*pitch+origin[2]);
  const rise=Math.max(0,Math.min(174,(244-radius)*1.10))/pitch;
  const layer=Math.floor(rise),weight=rise-layer;
  for(let j=0;j<64;j++){
    const i=x+width*(layer+j+height*z),u=x+width*(j%8),v=z+depth*Math.floor(j/8);
    for(let k=0;k<3;k++){
      const channel=incident[k];
      const light=channel[i]+weight*(channel[i+width]-channel[i]);
      pixels[3*(u+v*8*width)+k]=Math.round(255*Math.sqrt(Math.min(1,.7*light)));
    }
  }
}
await sharp(pixels,{raw:{width:8*width,height:8*depth,channels:3}})
  .webp({lossless:true,effort:4})
  .toFile(fileURLToPath(new URL('../public/textures/city-light.webp',import.meta.url)));
