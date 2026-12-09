import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
const page=await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:1});
page.on('pageerror',e=>console.log('ERROR',e.message));
try{
 await page.goto('http://127.0.0.1:5173/');
 await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,{timeout:120000});
 await page.waitForTimeout(1800);
 console.log(JSON.stringify(await page.evaluate(()=>{
  const app=window.__MINAS__;
  return {materials:[...app.materials.cache.entries()].map(([name,m])=>({name,color:m.color.getHexString(),map:m.map?.image?.width,mapSRGB:m.map?.colorSpace,normal:m.normalMap?.image?.width,ao:m.aoMap?.image?.width,roughness:m.roughness})),render:app.captureContext()};
 })));
 await page.evaluate(()=>window.__MINAS__.ao.enabled=false);
 await page.waitForTimeout(400);await page.screenshot({path:'docs/comparisons/diagnostic-no-ao.png'});
 await page.evaluate(()=>{window.__MINAS__.materials.cache.forEach(m=>{m.normalMap=null;m.needsUpdate=true;});});
 await page.waitForTimeout(400);await page.screenshot({path:'docs/comparisons/diagnostic-no-normal.png'});
 await page.evaluate(()=>{window.__MINAS__.materials.cache.forEach(m=>{m.map=null;m.aoMap=null;m.roughnessMap=null;m.needsUpdate=true;});});
 await page.waitForTimeout(400);await page.screenshot({path:'docs/comparisons/diagnostic-no-texture.png'});
}finally{await browser.close();}
