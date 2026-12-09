import {chromium} from '@playwright/test';
import {writeFile,mkdir} from 'node:fs/promises';

const urls=process.argv.slice(2);
if(!urls.length)throw new Error('Pass one or more production URLs, including a nested static path.');
await mkdir('docs/validation',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
const checks=[];
try{
  for(const url of urls){
    const base=url.endsWith('/')?url:url+'/';
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',request=>{if(new URL(request.url()).origin!==new URL(base).origin)external.push(request.url());});
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,undefined,{timeout:120000});
    await page.locator('#loading').waitFor({state:'hidden'});
    const initial=await page.evaluate(()=>window.__MINAS__.captureContext());
    const gzip=await page.evaluate(async()=>{
      const response=await fetch(new URL('assets/collision-index.bin.gz',location.href));
      const bytes=new Uint8Array(await response.arrayBuffer());
      return {status:response.status,contentEncoding:response.headers.get('content-encoding'),magic:[bytes[0],bytes[1]],bytes:bytes.length};
    });
    await page.locator('[data-dialog="places-dialog"]').click();
    await page.locator('[data-view="gate"]').click();
    await page.waitForFunction(()=>!window.__MINAS__.flight.transitioning);
    await page.locator('#mode-drone').click();
    await page.waitForFunction(()=>!!document.pointerLockElement);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.pointerLockElement);
    await page.keyboard.press('1');
    const flightReady=await page.evaluate(()=>window.__MINAS__.collision.ready);
    await page.goto(base+'?webgl=off');
    await page.locator('#fatal-error').waitFor({state:'visible'});
    const fallback=await page.locator('#error-title').textContent();
    const passed=errors.length===0&&external.length===0&&gzip.status===200&&flightReady&&fallback.includes('WebGL 2');
    const record={base,passed,initial,gzip,flightReady,fallback,external,errors};checks.push(record);
    console.log(JSON.stringify(record));await page.close();
  }
}finally{
  await writeFile('docs/validation/production-tests.json',JSON.stringify({capturedAt:new Date().toISOString(),browserVersion:browser.version(),checks},null,2));
  await browser.close();
}
if(checks.some(c=>!c.passed))process.exitCode=1;
