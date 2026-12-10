import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base=process.env.MINAS_URL||'http://127.0.0.1:5173/';
const stage=process.argv[2]||'final';
const views=(process.argv[3]||'arrival,front,overhead,gate,citadel,alley,healing').split(',');
const light=process.env.MINAS_LIGHT||'daylight';
const prefix=light==='daylight'?stage:`${stage}-${light}`;
const folder=path.resolve(process.env.MINAS_OUT||'docs/comparisons');await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
try {
  await page.goto(`${base}?stage=${stage}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__MINAS__?.ready,undefined,{timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.collision.ready,undefined,{timeout:120000});
  await page.evaluate(preset=>window.__MINAS__.setLight(preset),light);
  await page.waitForTimeout(1000);
  const records=[];
  for(const view of views){
    await page.evaluate(id=>window.__MINAS__.visit(id,true),view);
    await page.waitForTimeout(1600);
    await page.waitForFunction(()=>!window.__MINAS__.streamer?.loadingCount,undefined,{timeout:90000});
    await page.waitForTimeout(600);
    await page.screenshot({path:path.join(folder,`${prefix}-${view}.png`)});
    const context=await page.evaluate(()=>window.__MINAS__.captureContext());
    records.push({capturedAt:new Date().toISOString(),...context});console.log(JSON.stringify({view,stage,...context}));
  }
  await writeFile(path.join(folder,`${prefix}-captures.json`),JSON.stringify({records,errors},null,2));
  console.log('ERRORS',JSON.stringify(errors));
}catch(error){
  await page.screenshot({path:path.join(folder,`${prefix}-failure.png`)});
  console.log('ERRORS',JSON.stringify(errors));throw error;
}finally{await browser.close();}
