import {chromium} from '@playwright/test';
import {writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const base=process.env.MINAS_URL||'http://127.0.0.1:5173/';
const quality=process.argv[2]||'balanced';
const runs=Number(process.argv[3]||2);
const headless=!process.argv.includes('--headed');
await mkdir('docs/validation',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
try{
  const page=await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,undefined,{timeout:120000});
  await page.evaluate(q=>{const a=window.__MINAS__;a.setQuality(q);a.setResolution(1);a.setLight('daylight');a.visit('arrival',true);},quality);
  await page.waitForTimeout(1500);
  let hardware={};
  try{hardware={chip:execFileSync('/usr/sbin/sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim(),memoryBytes:Number(execFileSync('/usr/sbin/sysctl',['-n','hw.memsize'],{encoding:'utf8'}).trim()),macOS:execFileSync('/usr/bin/sw_vers',['-productVersion'],{encoding:'utf8'}).trim()};}catch{}
  for(let i=0;i<runs;i++){
    console.log(`Recording ${quality}, 2560 × 1440, route ${i+1}/${runs}…`);
    const result=await page.evaluate(async()=>{
      const app=window.__MINAS__,enabled=app.flight.orbit.enabled;
      const previousFrame=app.onFrame,previousShadowChange=app.atmosphere.shadowsChanged;
      let frames=0,drawCalls=0,triangles=0,shadowRefreshRequests=0;
      app.onFrame=()=>{
        frames++;drawCalls+=app.stats.drawCalls;triangles+=app.stats.triangles;
        previousFrame();
      };
      app.atmosphere.shadowsChanged=function(){
        shadowRefreshRequests++;
        previousShadowChange.call(this);
      };
      // Match the Firefox harness: timing covers a scripted route; unrelated
      // native clicks/keys must not change camera mode or settings mid-flight.
      const events=['pointerdown','pointerup','click','dblclick','keydown','keyup','wheel','input','change'];
      const isolate=event=>{event.preventDefault();event.stopImmediatePropagation();};
      for(const type of events)window.addEventListener(type,isolate,{capture:true,passive:false});
      app.flight.orbit.enabled=false;
      try{
        const result=await app.runBenchmark(45000);
        result.metadata.drawWork={frames,drawCalls,triangles,shadowRefreshRequests,
          note:'Includes the route warmup; totals cover every rendered frame until the benchmark resolves.'};
        return result;
      }
      finally{
        app.onFrame=previousFrame;
        app.atmosphere.shadowsChanged=previousShadowChange;
        app.flight.orbit.enabled=enabled;
        for(const type of events)window.removeEventListener(type,isolate,true);
      }
    });
    result.metadata={...result.metadata,hardware,browserVersion:browser.version(),headless,orbitInputDuringRecording:'disabled; scripted camera path only',controlsDuringRecording:'Native pointer and keyboard events isolated in the harness; visibility and resize cancellation remain active.',run:i+1,cache:i===0?'first route; nearby districts stream during flight':'repeat route; previously visited districts may be cached',errors};
    await writeFile(`docs/validation/benchmark-chrome-${quality}-${headless?'':'headed-'}${i+1}.json`,JSON.stringify(result,null,2));
    const {frameTimesMs,metadata,...summary}=result;console.log(JSON.stringify({...summary,assetRevision:metadata.assetRevision,headless,peakWorkload:metadata.peakWorkload,errors}));
    await page.waitForTimeout(1200);
  }
}finally{await browser.close();}
