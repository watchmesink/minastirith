// Exercise the same camera path and WebGL features with different depth conventions.
import { webkit, firefox } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const site=new URL(process.env.MINAS_URL||'http://127.0.0.1:5173/');
const folder=process.env.MINAS_OUT||'output/engines';
const viewport={width:1320,height:825};
const places=['arrival','gate','bastions','gate-roof','tenements','windlass','lamp-shop','guesthouse-steps',
  'tree','winged-helm','throne','stewards','western-ramparts','high-ledge','watch','riverbank'];
const records=[];
await mkdir(folder,{recursive:true});

async function sample(engine,file) {
  const name=engine.name(),browser=await engine.launch({headless:true});
  // The Playwright WebKit offline switch rejects even file:/// navigations.
  // Intercept all HTTP(S) requests and fail on a single attempt to use the network.
  const offline=file&&name!=='webkit';
  const url=file?pathToFileURL(resolve('dist/Minas-Tirith.html')):new URL(site);
  url.search='?hud=off&view=arrival';
  const views=[],errors=[],notices=new Set(),network=[];
  const result={engine:name,version:browser.version(),source:file?'file':'http',viewport,
    networkPolicy:file?(offline?'offline and blocked HTTP(S)':'blocked HTTP(S)'):'same origin only',network,views,errors};
  try {
    const page=await browser.newPage({viewport,deviceScaleFactor:1,offline,serviceWorkers:'block'});
    if(file)await page.route(/^https?:/i,route=>route.abort());
    page.on('request',request=>{
      const uri=new URL(request.url());
      if(/^https?:$/.test(uri.protocol)&&(file||uri.origin!==url.origin))network.push(uri.origin);
    });
    page.on('pageerror',e=>errors.push(e.message.slice(0,320)));
    page.on('crash',()=>errors.push('Browser tab crashed'));
    page.on('console',message=>{
      const line=message.text();
      if(message.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(line)){
        if(errors.length<10)errors.push(line.slice(0,480));
      }else if(message.type()==='warning'){
        notices.add(line.split('\n')[0].replace(/webgl_[a-f0-9]+/g,'webgl_variable').slice(0,220));
      }
    });
    console.log(name,result.source,browser.version());
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.__MINAS__?.ready||document.getElementById('fatal-error')?.hidden===false,
      null,{timeout:120000});
    assert.equal(await page.locator('#fatal-error').isVisible(),false,await page.locator('#fatal-error').textContent());
    result.renderer=await page.evaluate(()=>{
      const a=window.__MINAS__,p=a.pipeline,gl=a.renderer.getContext();
      return {type:gl.getParameter(gl.VERSION),reversed:a.camera.reversedDepth,
        hdr:p.hdr,quality:p.quality,revision:a.manifest.revision};
    });
    assert.equal(result.renderer.quality,'balanced');
    for(const id of places){
      await page.evaluate(id=>window.__MINAS__.visit(id,true),id);
      await page.waitForFunction(id=>{
        const a=window.__MINAS__;
        return a.currentView.id===id&&a.readyToCapture&&a.detailReady&&a.collision.ready;
      },id,{timeout:90000});
      const data=await page.evaluate(()=>{
        const a=window.__MINAS__,p=a.pipeline;
        return {id:a.currentView.id,clipped:a.collision.intersects(a.camera.position),
          samples:p.sampleCount,expected:p.targetSamples,glError:a.renderer.getContext().getError(),size:p.renderSize};
      });
      assert.deepEqual(data.size,[viewport.width,viewport.height]);
      assert.equal(data.clipped,false);
      assert.equal(data.samples,data.expected);assert.equal(data.glError,0);
      const bytes=await page.screenshot({path:resolve(folder,`${name}-${result.source}-${id}.png`),timeout:60000});
      if(id==='riverbank'){
        // This patch is on the river below the open sky, west of the
        // shoreline in the 1320 x 825 frame. A cached fallback sky can
        // turn the entire reflection into a white sheet on the first visit.
        const riverLuma=async image=>{
          const water=await sharp(image).extract({left:210,top:490,width:350,height:80})
            .greyscale().raw().toBuffer();
          return water.reduce((sum,x)=>sum+x,0)/water.length;
        };
        const mean=await riverLuma(bytes);
        assert.ok(mean>105&&mean<231,'Missing river reflection in '+name);
        data.riverLuma=+mean.toFixed(2);
        // The reflection must also leave the evening sky behind when
        // the light changes without a camera move.
        await page.keyboard.press('l');
        await page.waitForFunction(()=>window.__MINAS__.options.light==='night'&&window.__MINAS__.readyToCapture);
        const night=await page.screenshot({path:resolve(folder,`${name}-${result.source}-night.png`),timeout:60000});
        const moonlit=await riverLuma(night);
        assert.ok(moonlit>15&&moonlit<mean*.8,'Stale or missing moonlit river in '+name+' at '+moonlit);
        data.nightLuma=+moonlit.toFixed(2);
      }
      const {channels}=await sharp(bytes).stats();
      const contrast=Math.max(...channels.map(c=>c.stdev));
      assert.ok(contrast>5,'Empty or uniform frame in '+id);
      views.push({...data,channelDeviation:+contrast.toFixed(3)});
      console.log(id,data.samples,contrast.toFixed(2));
    }
    await page.keyboard.press('v');
    await page.waitForFunction(()=>window.__MINAS__.tour?.elapsed>.35,null,{timeout:60000});
    await page.keyboard.press('Space');
    result.paused=await page.evaluate(()=>!!window.__MINAS__.tour?.paused);
    assert.ok(result.paused);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!window.__MINAS__.tour);
    assert.deepEqual(network,[]);
    assert.deepEqual(errors,[]);
    return {...result,notices:[...notices]};
  }finally{await browser.close();}
}

for(const engine of [webkit,firefox]){
  for(const file of [true,false])records.push(await sample(engine,file));
}
assert.ok(records.every(r=>r.renderer.revision===records[0].renderer.revision));
await writeFile(process.env.MINAS_REPORT||resolve(folder,'engines.json'),JSON.stringify({records},null,2)+'\n');
