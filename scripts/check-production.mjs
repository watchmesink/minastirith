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
    const previews=await page.locator('#places-list .place-preview').evaluateAll(async tiles=>{
      // Check the URL the browser resolved from the shipped CSS, including
      // any nested deployment prefix, and decode the actual contact sheet.
      const styles=tiles.map(tile=>getComputedStyle(tile));
      const backgrounds=new Set(styles.map(style=>style.backgroundImage));
      const positions=new Set(styles.map(style=>style.backgroundPosition));
      const count=window.__MINAS__.manifest.viewpoints.length;
      if(!count||tiles.length!==count||positions.size!==count||backgrounds.size!==1)
        throw Error('Missing or repeated Places previews');
      const image=new Image();
      image.src=styles[0].backgroundImage.match(/^url\("(.+)"\)$/)?.[1]??'';
      await image.decode().catch(()=>{throw Error('Could not decode Places previews at '+image.src);});
      return {count,url:image.src,width:image.naturalWidth,height:image.naturalHeight};
    });
    await page.locator('[data-view="gate"]').click();
    await page.waitForFunction(()=>!window.__MINAS__.flight.transitioning);
    await page.locator('#mode-drone').click();
    await page.waitForFunction(()=>!!document.pointerLockElement);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.pointerLockElement);
    await page.keyboard.press('1');
    const flightReady=await page.evaluate(()=>window.__MINAS__.collision.ready);
    await page.keyboard.press('Shift+M');
    const dialog=page.locator('#plan-dialog[open]');
    await dialog.locator('[data-level="1"]').click();
    await dialog.locator('#plan-choice').selectOption('h12');
    const survey=await dialog.locator('#plan-atlas').evaluate(a=>a.href);
    const expected=base+'Seven-Circles.html?plot=house-013#plots';
    if(survey!==expected)throw Error('Unexpected survey link '+survey);
    await page.goto(survey,{waitUntil:'load'});
    const links=await page.evaluate(async()=>{
      const anchor=id=>document.getElementById(id).href;
      const image=new Image();image.src=document.getElementById('roof-sheet').getAttribute('href');
      await image.decode();
      return {entrance:anchor('front-link'),roof:anchor('roof-link'),coverage:[image.naturalWidth,image.naturalHeight]};
    });
    if(links.entrance!==base+'?view=house-013'||links.roof!==base+'?view=house-013-roof')
      throw Error('Unexpected return path '+JSON.stringify(links));
    const gallery=await page.locator('a[href="Great-Gate-to-Hallows.html"]').evaluate(a=>a.href);
    if(gallery!==base+'Great-Gate-to-Hallows.html')throw Error('Missing comparisons at '+gallery);
    await page.goto(gallery+'#lamp-shop-night');
    await page.locator('#later').evaluate(img=>img.decode());
    links.lamp=await page.locator('#visit').evaluate(a=>a.href);
    links.tour=await page.locator('#tour').evaluate(a=>a.href);
    if(links.tour!==base+'?tour=defences')throw Error('Unexpected tour link '+links.tour);
    if(links.lamp!==base+'?view=lamp-shop&light=night')throw Error('Unexpected return path '+links.lamp);
    await page.locator('#tour').click({timeout:60000});
    await page.waitForFunction(()=>window.__MINAS__?.tour?.elapsed>.25,null,{timeout:120000});
    links.firstShot=await page.evaluate(()=>window.__MINAS__.currentView.id);
    if(links.firstShot!=='outthrust')throw Error('Wrong opening view '+links.firstShot);
    await page.goto(base+'?webgl=off');
    await page.locator('#fatal-error').waitFor({state:'visible'});
    const fallback=await page.locator('#error-title').textContent();
    const passed=errors.length===0&&external.length===0&&gzip.status===200&&flightReady&&fallback.includes('WebGL 2');
    const record={base,passed,initial,gzip,previews,flightReady,survey,links,fallback,external,errors};checks.push(record);
    console.log(JSON.stringify(record));await page.close();
  }
}finally{
  await writeFile('docs/validation/production-tests.json',JSON.stringify({capturedAt:new Date().toISOString(),browserVersion:browser.version(),checks},null,2));
  await browser.close();
}
if(checks.some(c=>!c.passed))process.exitCode=1;
