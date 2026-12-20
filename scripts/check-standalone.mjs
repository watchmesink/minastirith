// Load only the files a visitor would copy, in a fresh offline context.
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url));
const folder=await mkdtemp(join(tmpdir(),'The White City · '));
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const viewport={width:1408,height:880};
const page=await browser.newPage({viewport,deviceScaleFactor:1,offline:true,reducedMotion:'no-preference'});
const network=[],errors=[],sizes={},views=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,240));});
page.on('console',m=>{
  if(m.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(m.text())){
    errors.push(m.text().slice(0,350));console.error(errors.at(-1));
  }
});
page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
page.on('crash',()=>errors.push('Tab crashed'));
try{
  for(const name of ['Minas-Tirith.html','Seven-Circles.html','Great-Gate-to-Hallows.html']){
    const file=join(folder,name);
    await copyFile(join(root,'dist',name),file);
    sizes[name]=(await stat(file)).size;
  }
  const city=pathToFileURL(join(folder,'Minas-Tirith.html')).href;
  const atlas=pathToFileURL(join(folder,'Seven-Circles.html')).href;
  const gallery=pathToFileURL(join(folder,'Great-Gate-to-Hallows.html')).href;
  await page.goto(gallery+'?lang=ru#gate-porter',{waitUntil:'load',timeout:60000});
  const visit=page.locator('#visit');
  assert.equal(await visit.evaluate(a=>a.href),city+'?view=gate-porter&light=night');
  assert.equal(await visit.innerText(),'Открыть в 3D');
  assert.equal(await page.locator('#tour').evaluate(a=>a.href),city+'?tour=defences');
  const comparison=await page.evaluate(async()=>{
    const pictures=new Set(),places=[];
    for(const category of document.querySelectorAll('nav button')){
      category.click();
      for(const choice of document.querySelectorAll('#thumbs button')){
        choice.click();
        const link=document.querySelector('#visit');
        if(!link.hidden)places.push(link.getAttribute('href'));
        for(const img of document.querySelectorAll('#screen img[src]')){
          if(!img.src.startsWith('data:image/webp;base64,'))throw Error('Missing embedded plate');
          await img.decode();
          pictures.add(img.src);
        }
      }
    }
    return {plates:pictures.size,places};
  });
  assert.equal(comparison.plates,64);
  await page.goto(gallery+'?lang=en#mindolluin-section');
  const section=page.locator('#later');
  const english=await section.evaluate(async image=>{await image.decode();return [image.naturalWidth,image.naturalHeight];});
  assert.deepEqual(english,[4410,1780]);
  comparison.englishSection=english;
  await page.goto(gallery+'?lang=en#gate-plan');
  const gate=await section.evaluate(async image=>{await image.decode();return [image.naturalWidth,image.naturalHeight];});
  assert.deepEqual(gate,[3456,2340]);
  comparison.englishGate=gate;
  await page.goto(gallery+'?lang=en#hallows-plan');
  const hallows=await section.evaluate(async image=>{await image.decode();return [image.naturalWidth,image.naturalHeight];});
  assert.deepEqual(hallows,[3880,3180]);
  comparison.englishHallows=hallows;
  assert.equal(new Set(comparison.places).size,22);
  assert.ok(comparison.places.includes('Minas-Tirith.html?view=lamp-shop&light=night'));
  assert.ok(comparison.places.includes('Minas-Tirith.html?view=lamp-shop&light=morning'));
  const viewsById=JSON.parse(await readFile(join(root,'assets/source/viewpoints.json'),'utf8'));
  for(const link of comparison.places){
    const dest=new URL(link,gallery),id=dest.searchParams.get('view');
    const view=viewsById.find(v=>v.id===id);
    assert.ok(view,'Unknown view '+id);
    const light=id==='lamp-shop'&&dest.searchParams.get('light')==='night'?'night':
      ['gate','second-gate'].includes(id)?'daylight':view.light||'daylight';
    assert.equal(dest.href,city+'?view='+id+'&light='+light);
  }
  console.log('Comparisons',comparison.plates,'plates and',comparison.places.length,'links');
  // Follow the real relative link in the copied gallery, including a
  // change of scene after the embedded district meshes have loaded.
  await page.locator('#tour').click({timeout:90000});
  await page.waitForFunction(()=>window.__MINAS__?.tour?.elapsed>.25,null,{timeout:120000});
  comparison.route=await page.evaluate(()=>window.__MINAS__.tour.shots.map(s=>s.id));
  assert.equal(comparison.route.length,20);
  assert.equal(comparison.route[0],'outthrust');
  await page.keyboard.press(']');
  await page.waitForFunction(()=>{
    const app=window.__MINAS__;
    return app.currentView.id==='bastions'&&app.detailReady&&app.tour.elapsed>.25;
  },null,{timeout:60000});
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>window.__MINAS__.tour.paused),true);
  await page.goto(atlas+'?scheme=1&site=merethrond#citadel',{waitUntil:'load',timeout:90000});
  assert.equal(await page.locator('a[href="Great-Gate-to-Hallows.html"]').evaluate(a=>a.href),gallery);
  assert.equal(await page.locator('#plate .pin:visible').count(),5);
  assert.equal(await page.locator('#site-link').evaluate(a=>a.href),city+'?view=merethrond');
  assert.equal(await page.locator('#towers').getAttribute('aria-pressed'),'true');
  await page.locator('#scheme').click();
  assert.equal(await page.locator('#plate .pin:visible').count(),10);
  // The atlas releases a base64 block as soon as its image is used.
  // Read the expected catalogue from disk, including pictures that the
  // selected link or a responsive background consumed during startup.
  const platesDir=join(root,'docs/comparisons/3019.21');
  const files=(await readdir(platesDir)).filter(f=>f.endsWith('.webp')).sort();
  // The plot survey is also linked from the housing chapter. Check
  // every link against the template and every distinct document on disk.
  const source=await readFile(join(root,'docs/seven-circles.html'),'utf8');
  const expectedLinks=[...source.matchAll(/href="(?:validation\/)?([\w.-]+\.(?:md|json))"/g)].map(m=>m[1]);
  const {photos,plateHashes}=await page.evaluate(async files=>{
    for(const img of document.images)if(img.src){
      img.loading='eager';
      await img.decode();
    }
    const hashes={};
    for(const name of files){
      const img=new Image();
      img.src=window.sevenCircles.asset(name.slice(0,-5));
      await img.decode();
      const bytes=await (await fetch(img.src)).arrayBuffer();
      const sha=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      hashes[name]=Array.from(sha,v=>v.toString(16).padStart(2,'0')).join('');
    }
    await document.fonts.ready;
    const links=[...document.querySelectorAll('a[data-document][download][href^="blob:"]')];
    return {photos:{plates:Object.keys(hashes).length,pairs:document.querySelectorAll('#pairs option').length,
      documents:new Set(links.map(a=>a.download)).size,documentLinks:links.length,
      font:[...document.fonts].every(f=>f.status==='loaded')},plateHashes:hashes};
  },files);
  console.log('Atlas',photos);
  assert.equal(photos.pairs,25);assert.equal(photos.documents,5);
  assert.equal(photos.documentLinks,expectedLinks.length);
  assert.ok(photos.plates>=78&&photos.font);
  await page.locator('#sun [data-mode=night]').click();
  await page.locator('#cover').evaluate(img=>img.decode());
  assert.equal(await page.locator('#open-city').evaluate(a=>a.href),city+'?view=arrival&light=night');
  for(const name of files){
    const source=await readFile(join(platesDir,name));
    assert.equal(plateHashes[name],createHash('sha256').update(source).digest('hex'),name);
  }
  // Exercise the downloadable documents without leaving file://. In
  // particular, catch an atlas built before the last survey or benchmark.
  const entries=await page.locator('a[data-document]').evaluateAll(async links=>{
    return Promise.all(links.map(async a=>{
      const bytes=await (await fetch(a.href)).arrayBuffer();
      const sha=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      return [a.download,Array.from(sha,v=>v.toString(16).padStart(2,'0')).join('')];
    }));
  });
  assert.deepEqual(entries.map(([name])=>name),expectedLinks);
  const documents=Object.fromEntries(entries);
  assert.equal(Object.keys(documents).length,photos.documents);
  for(const [name,sha] of entries){
    assert.match(name,/^[\w.-]+\.(md|json)$/);
    const dir=name.endsWith('.json')?'validation':'';
    const data=await readFile(join(root,'docs',dir,name));
    assert.equal(sha,createHash('sha256').update(data).digest('hex'),name);
  }
  await page.locator('#cut-level button').last().click();
  assert.equal(await page.locator('#cut-link').evaluate(a=>a.href),city+'?plan=7');
  assert.equal(await page.locator('#cut-detail image').evaluate(img=>
    img.getAttribute('href')===document.getElementById('cut-image').src),true);
  await page.locator('#pair-next').click();
  await page.locator('#raw-before').click();
  await page.locator('#enlarged').evaluate(img=>img.decode());
  await page.keyboard.press('Escape');
  const link=page.locator('.plate-key a[data-scene]');
  assert.equal(await link.evaluate(a=>a.href),city+'?plan=7');
  await link.click({timeout:90000});
  await page.waitForFunction(()=>window.__MINAS__?.ready||!document.getElementById('fatal-error')?.hidden&&document.getElementById('fatal-error'),
    null,{timeout:120000});
  console.log('Loaded',await page.evaluate(()=>[document.title,window.__MINAS__?.manifest?.revision]));
  assert.equal(await page.locator('#fatal-error').isVisible(),false);
  await page.locator('#plan-dialog[open]').waitFor({timeout:60000});
  await page.locator('#plan-dialog .plan-contrast image').evaluate(async el=>{
    const img=new Image();img.src=el.getAttribute('href');await img.decode();
    if(img.naturalWidth!==5400)throw Error('Plan resolution');
  });
  assert.equal(await page.locator('#plan-atlas').evaluate(a=>a.href),atlas+'#citadel');
  await page.locator('#plan-dialog .plan-key[data-site="2"]').click();
  await page.locator('#plan-visit').click();
  for(const id of ['merethrond','tree','throne','stewards','tower-passage','windlass','house-013','brook','watch']){
    if(id==='watch')await page.evaluate(()=>window.__MINAS__.setLight('night'));
    if(id!=='merethrond')await page.evaluate(id=>window.__MINAS__.visit(id,true),id);
    await page.waitForFunction(id=>{
      const a=window.__MINAS__;
      return a?.currentView.id===id&&a.detailReady&&a.readyToCapture&&a.collision.ready;
    },id,{timeout:90000});
    const view=await page.evaluate(()=>{
      const a=window.__MINAS__;
      return {id:a.currentView.id,light:a.options.light,clipped:a.collision.intersects(a.camera.position),
        glError:a.renderer.getContext().getError(),resolution:a.stats.resolution,
        detail:a.detailReady,districts:a.stats.loadedSectors,samples:a.pipeline.sampleCount};
    });
    console.log('Scene',view.id,view.samples,view.glError);
    assert.ok(!view.clipped&&!view.glError&&view.detail);
    if(id==='watch')assert.equal(view.light,'night');
    views.push(view);
    if(process.env.MINAS_OUT)await page.screenshot({path:join(process.env.MINAS_OUT,'offline-'+id+'.png')});
  }
  await page.keyboard.press('v');
  await page.waitForFunction(()=>window.__MINAS__.tour?.elapsed>.25,null,{timeout:45000});
  assert.equal(await page.evaluate(()=>window.__MINAS__.options.light),'night');
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(()=>window.__MINAS__.tour?.paused));
  await page.keyboard.press('Escape');
  const result={revision:await page.evaluate(()=>window.__MINAS__.manifest.revision),browser:browser.version(),
    viewport,sizes,comparison,photos,plateHashes,documentHashes:documents,views,offline:true,tour:true,network,errors};
  assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
  await writeFile(join(root,'docs/validation/offline-'+result.revision+'.json'),JSON.stringify(result,null,2)+'\n');
  console.log('Offline atlas, relief, districts, collision, lens and flight passed.');
}finally{
  await browser.close();
  await rm(folder,{force:true,recursive:true});
}
