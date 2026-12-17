// Offline WebGL 2 integrator for the clouds above the distant ranges.
// Each channel receives light from the actual direction of a sun preset.
// The transport is bounded. Alpha is 1 - exp(-optical thickness).
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const path=name=>fileURLToPath(new URL('../'+name,import.meta.url));
const shader=await readFile(path('scripts/cloud-volume.glsl'),'utf8');
const preset=JSON.parse(await readFile(path('assets/source/sun.json'),'utf8'));
const {columns:width,rows:height,gutter,shadowCells,shadowSpan}=JSON.parse(await readFile(path('assets/source/cumulus.json'),'utf8'));
const target=process.env.MINAS_CLOUD_OUT||path('public/textures/cumulus.webp');
const shadowFile=target.replace(/\.webp$/,'-shade.webp');
const span=width/2,stride=span+2*gutter;
if(stride>8192||height*2>8192||width%2||height%32)throw Error('Invalid cloud texture layout');
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const pixels=Buffer.alloc(4*stride*height*2);
const shadows=Buffer.alloc(4*shadowCells*shadowCells);
try{
  const page=await browser.newPage();
  page.on('console',message=>{if(message.type()==='error')console.error(message.text().slice(-800));});
  // Two half panoramas fit even where a 16K sampler is unavailable.
  // Reserve space to copy the neighbouring interval at either end.
  await page.exposeFunction('saveTile',(start,row,data,ground)=>{
    const bytes=Buffer.from(data,'base64');
    for(let i=0;i<bytes.length/(4*row);i++){
      if(ground){
        bytes.copy(shadows,4*(start+i*shadowCells),4*row*i,4*row*(i+1));
        continue;
      }
      const index=start+i*width;
      const x=index%width,y=(index-x)/width;
      const part=Math.floor(x/span);
      const dst=(y+part*height)*stride+gutter+x-part*span;
      const n=Math.min(row,(part+1)*span-x);
      bytes.copy(pixels,4*dst,4*row*i,4*(row*i+n));
      if(n<row)bytes.copy(pixels,4*((y+height)*stride+gutter),4*(row*i+n),4*row*(i+1));
    }
  });
  await page.evaluate(async({width,height,shader,preset,shadowCells,shadowSpan})=>{
    const canvas=document.createElement('canvas');
    const size=128;
    canvas.width=size;canvas.height=size;
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false});
    if(!gl)throw Error('WebGL 2 required for the cloud bake');
    gl.disable(gl.DITHER);
    const program=gl.createProgram();
    function attach(type,code){
      const stage=gl.createShader(type);
      gl.shaderSource(stage,'#version 300 es\n'+code);
      gl.compileShader(stage);
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage));
      gl.attachShader(program,stage);
    }
    attach(gl.VERTEX_SHADER,`
      void main(){
        gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,shader);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u=name=>gl.getUniformLocation(program,name);
    function sun(key,name){
      const [a,e]=preset[key].map(v=>v*Math.PI/180);
      gl.uniform3f(u(name),Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));
    }
    sun('morning','sunrise');sun('daylight','midday');sun('evening','sunset');
    gl.uniform1f(u('angle'),2*Math.PI*height/width);
    // Periodic value noise, cell distance and fine turbulence. Bake a
    // trilinear volume once, sharing it between view and sunlight rays.
    let seed=812891;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const n=16,sub=size/n;
    const field=Float32Array.from({length:4*n*n*n},random);
    const id=(x,y,z)=>4*((x&15)+16*((y&15)+16*(z&15)));
    const data=new Uint8Array(3*size*size*size);
    let at=0;
    for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=x>>3,j=y>>3,k=z>>3;
      const a=(x+.5)/sub,b=(y+.5)/sub,c=(z+.5)/sub;
      const sx=(a-i)**2*(3-2*(a-i)),sy=(b-j)**2*(3-2*(b-j)),sz=(c-k)**2*(3-2*(c-k));
      let low=0,dist=100;
      for(let f=-1;f<=1;f++)for(let g=-1;g<=1;g++)for(let h=-1;h<=1;h++){
        const idx=id(i+h,j+g,k+f);
        const dx=i+h+field[idx]-a,dy=j+g+field[idx+1]-b,dz=k+f+field[idx+2]-c;
        dist=Math.min(dist,dx*dx+dy*dy+dz*dz);
        if(h>=0&&g>=0&&f>=0)low+=(h?sx:1-sx)*(g?sy:1-sy)*(f?sz:1-sz)*field[idx+3];
      }
      data[at++]=Math.round(255*low);
      data[at++]=Math.round(255*Math.max(0,1-.94*Math.sqrt(dist)));
      data[at++]=Math.round(255*random());
    }
    const tex=gl.createTexture(),volume=gl.TEXTURE_3D;
    gl.bindTexture(volume,tex);
    gl.texImage3D(volume,0,gl.RGB8,size,size,size,0,gl.RGB,gl.UNSIGNED_BYTE,data);
    gl.texParameteri(volume,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(volume,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    async function render(columns,rows,ground){
      gl.uniform2f(u('extent'),columns,rows);
      gl.uniform1f(u('groundSpan'),ground?shadowSpan/1000:0);
      for(let y=0;y<rows;y+=size)for(let x=0;x<columns;x+=size){
        const w=Math.min(size,columns-x),h=Math.min(size,rows-y);
        gl.viewport(0,0,w,h);
        gl.uniform2f(u('origin'),x,y);
        gl.drawArrays(gl.TRIANGLES,0,3);
        const tile=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,tile);
        if(gl.getError()||gl.isContextLost())throw Error('Cloud transport failed at '+x+','+y);
        let binary='';
        for(let k=0;k<tile.length;k+=16384)binary+=String.fromCharCode(...tile.subarray(k,k+16384));
        await window.saveTile(y*columns+x,w,btoa(binary),ground);
      }
    }
    await render(width,height,false);
    await render(shadowCells,shadowCells,true);
  },{width,height,shader,preset,shadowCells,shadowSpan});
}finally{await browser.close();}
for(let y=0;y<height*2;y++){
  const row=4*y*stride;
  const other=4*((y+height)%(2*height))*stride;
  pixels.copy(pixels,row,other+4*span,other+4*(span+gutter));
  pixels.copy(pixels,row+4*(span+gutter),other+4*gutter,other+8*gutter);
}
const result=await sharp(pixels,{raw:{width:stride,height:2*height,channels:4}})
  .webp({lossless:true,effort:5}).toFile(target);
const shade=await sharp(shadows,{raw:{width:shadowCells,height:shadowCells,channels:4}})
  .removeAlpha().webp({lossless:true,effort:5}).toFile(shadowFile);
console.log('Cloud transport',width,height,result.size,'bytes, ground shadows',shade.size,'bytes');
