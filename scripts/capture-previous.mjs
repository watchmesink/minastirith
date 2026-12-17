// Reframe the previous standalone viewer with the current survey cameras.
// Use a fresh, offline browser so the earlier scene never sees saved poses.
import { chromium } from '@playwright/test';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join,resolve } from 'node:path';

const [source,out] = process.argv.slice(2);
if(!out)throw Error('Pass the 3019.20 standalone HTML, followed by the output folder.');
const views=JSON.parse(await readFile('assets/source/viewpoints.json','utf8'));
const ids=[
  'arrival','gate','front','terraces','palace','high-court','throne','tree','watch','healing',
  'high-ledge','seventh-plan','market','tenements','alley','guesthouse','approach','riverbank',
  'north-row','well','overhead','stables','kings-house','west-walls','ward',
];
await mkdir(out,{recursive:true});
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const records=[],errors=[];
try{
  const page=await browser.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1,offline:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|Shader Error/i.test(m.text()))errors.push(m.text());
  });
  await page.goto(pathToFileURL(resolve(source)).href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__.collision.ready,undefined,{timeout:90000});
  await page.evaluate(()=>{
    const a=window.__MINAS__;
    if(a.manifest.revision!=='3019.20')throw Error('Expected 3019.20.');
    document.body.classList.add('hud-hidden');
    a.setQuality('high',false);
  });
  // The .20 streamer predates readyToCapture. Allow it to attach the
  // optional surroundings, then service the district loads after each cut.
  await page.waitForTimeout(2800);
  for(const id of ids){
    await page.evaluate(v=>{
      const a=window.__MINAS__;
      a.currentView=v;
      a.setLight(v.light||'daylight',false);
      a.teleport(v.position,v.target);
      a.camera.fov=v.fov;
      a.camera.updateProjectionMatrix();
    },views.find(v=>v.id===id));
    await page.waitForTimeout(1530);
    const context=await page.evaluate(()=>{
      const a=window.__MINAS__;
      return {...a.captureContext(),clipped:a.collision.intersects(a.camera.position),error:a.renderer.getContext().getError()};
    });
    if(context.clipped||context.error||context.view!==id)errors.push(context);
    await page.screenshot({path:join(out,'final-'+id+'.png')});
    records.push(context);
  }
}finally{
  await browser.close();
  await writeFile(join(out,'views.json'),JSON.stringify({records,errors},null,2)+'\n');
}
if(errors.length)throw Error(JSON.stringify(errors));
console.log('Reframed',records.length,'cameras in 3019.20.');
