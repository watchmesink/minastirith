// Render the same camera catalogue that the visitor sees. A fresh browser
// context keeps the desktop user's light and resolution choices untouched.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const { MINAS_URL, MINAS_OUT, MINAS_LIGHT: light, MINAS_QUALITY: quality }=process.env;
const url=new URL(MINAS_URL||'http://127.0.0.1:5173/');
const stage=process.argv[2]||'final';
const selected=process.argv[3]||'arrival,front,overhead,gate,citadel,alley,healing';
const viewport={width:Number(process.env.MINAS_WIDTH||1680),height:Number(process.env.MINAS_HEIGHT||1050)};
if(!['final','landmarks','structure'].includes(stage))throw new Error('Unknown stage '+stage);
if(light&&!['daylight','morning','evening','night'].includes(light))throw new Error('Unknown lighting '+light);
if(quality&&!['low','balanced','high'].includes(quality))throw new Error('Unknown quality '+quality);
const zoom=Number(process.env.MINAS_ZOOM??1);
if(![1,9].includes(zoom))throw new Error('Use 1 or 9 for the telescope.');
const time=process.env.MINAS_MOMENT===undefined?undefined:Number(process.env.MINAS_MOMENT);
if(time!==undefined&&(!Number.isFinite(time)||time<0||time>9216))throw Error('Use a photograph time between 0 and 9216 seconds.');
const prefix=(light?stage+'-'+light:stage)+(zoom===9?'-9x':'');
url.searchParams.set('stage',stage);
url.searchParams.set('hud',process.env.MINAS_HUD==='on'?'on':'off');
if(light)url.searchParams.set('light',light);
const folder=path.resolve(MINAS_OUT||'docs/comparisons');
await mkdir(folder,{recursive:true});
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const errors=[], records=[];
try {
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(m.text()))errors.push(m.text());
  });
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>{
    const a=window.__MINAS__;
    return a?.ready&&a.collision.ready&&a.detailReady;
  },undefined,{timeout:120000});
  const catalogue=await page.evaluate(q=>{
    const a=window.__MINAS__;
    if(q)a.setQuality(q,false);
    return a.manifest.viewpoints.map(v=>v.id);
  },quality);
  const views=selected==='all'?catalogue:selected.split(',');
  for(const id of views)if(!catalogue.includes(id))throw new Error('Unknown view '+id);
  for(const id of views){
    await page.evaluate(({id,zoom})=>{
      const a=window.__MINAS__;
      a.visit(id,true);
      a.flight.magnify(zoom===9);
    },{id,zoom});
    if(zoom===9)await page.waitForFunction(()=>window.__MINAS__.camera.zoom===9);
    await page.waitForFunction(()=>window.__MINAS__?.readyToCapture,undefined,{timeout:90000});
    const context=await page.evaluate(()=>{
      const a=window.__MINAS__,gl=a.renderer.getContext();
      return {...a.captureContext(),samples:a.pipeline.sampleCount,glError:gl.getError(),
        clipped:a.collision.intersects(a.camera.position)};
    });
    if(context.clipped||context.glError||context.view!==id||context.zoom!==zoom||(light&&context.light!==light))errors.push({id,context});
    const file=path.join(folder,prefix+'-'+id+'.png');
    if(process.env.MINAS_HUD==='on')await page.screenshot({path:file});
    else{
      // Exercise the same exposure as the P key. Pick a repeatable point
      // in the walk cycle, independent of previous views and load times.
      // Let the nearest mounted traveller clear the lower frame edge.
      const moment=time??(id==='approach'?31:2.5);
      const image=await page.evaluate(async moment=>{
        const blob=await window.__MINAS__.photograph(moment);
        const reader=new FileReader();
        return new Promise((resolve,reject)=>{
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.onerror=()=>reject(reader.error);
          reader.readAsDataURL(blob);
        });
      },moment);
      await writeFile(file,Buffer.from(image,'base64'));
      context.moment=moment;
    }
    records.push({capturedAt:new Date().toISOString(),...context});
    console.log([records.length+'/'+views.length,id,context.light,context.quality,
      context.samples+' samples',context.stats.triangles+' triangles'].join(' · '));
  }
}finally{
  try {
    await writeFile(path.join(folder,prefix+'-captures.json'),JSON.stringify({records,errors},null,2)+'\n');
    // Release the large presentation surfaces before tearing down the GPU
    // process. In particular this avoids stalling a series of 4K plates.
    for(const context of browser.contexts())await context.close();
  }finally{await browser.close();}
}
if(errors.length)throw new Error(JSON.stringify(errors));
