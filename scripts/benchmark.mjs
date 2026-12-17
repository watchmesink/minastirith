import {chromium} from '@playwright/test';
import {writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {cpus,loadavg} from 'node:os';

// These counters cover the whole machine, including the browser. Snapshot
// them outside the timed frame loop. No process names or IDs are recorded.
function systemSnapshot(){
  const cores=cpus();
  let idle=0,total=0;
  for(const {times} of cores){
    idle+=times.idle;
    total+=times.idle+times.user+times.nice+times.sys+times.irq;
  }
  return {time:new Date().toISOString(),cores:cores.length,load:loadavg()[0],idle,total};
}

function conditions(before,after){
  const elapsed=after.total-before.total;
  return {startedAt:before.time,finishedAt:after.time,logicalProcessors:before.cores,
    oneMinuteLoad:[before.load,after.load].map(x=>Number(x.toFixed(2))),
    machineBusyPercent:elapsed>0&&before.cores===after.cores
      ?Number((100*(1-(after.idle-before.idle)/elapsed)).toFixed(2)):null};
}

const base=process.env.MINAS_URL||'http://127.0.0.1:5173/';
const quality=process.argv[2]||'balanced';
const runs=Number(process.argv[3]||2);
const headless=!process.argv.includes('--headed');
const folder=process.env.MINAS_OUT||'docs/validation';
const width=Number(process.env.MINAS_WIDTH||2560);
const height=Number(process.env.MINAS_HEIGHT||1440);
if(![width,height].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Expected positive integer viewport dimensions');
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__MINAS__?.ready&&window.__MINAS__?.collision.ready,undefined,{timeout:120000});
  await page.evaluate(q=>{const a=window.__MINAS__;a.setQuality(q);a.setResolution(1);a.setLight('daylight');a.visit('arrival',true);},quality);
  await page.waitForTimeout(1500);
  let hardware={};
  try{hardware={chip:execFileSync('/usr/sbin/sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim(),memoryBytes:Number(execFileSync('/usr/sbin/sysctl',['-n','hw.memsize'],{encoding:'utf8'}).trim()),macOS:execFileSync('/usr/bin/sw_vers',['-productVersion'],{encoding:'utf8'}).trim()};}catch{}
  for(let i=0;i<runs;i++){
    console.log(`Recording ${quality}, ${width} × ${height}, route ${i+1}/${runs}…`);
    const before=systemSnapshot();
    const result=await page.evaluate(async()=>{
      const app=window.__MINAS__,enabled=app.flight.orbit.enabled;
      const previousFrame=app.onFrame,previousShadowChange=app.atmosphere.shadowsChanged;
      let frames=0,drawCalls=0,triangles=0,shadowRefreshRequests=0;
      const internalFrames={};
      app.onFrame=()=>{
        frames++;drawCalls+=app.stats.drawCalls;triangles+=app.stats.triangles;
        const size=app.stats.resolution;
        internalFrames[size]=(internalFrames[size]||0)+1;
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
        const linked=new Set(app.renderer.info.programs);
        const initial={elapsedMs:Math.round(performance.now()),detailReady:app.detailReady,programs:linked.size};
        const result=await app.runBenchmark(45000);
        const programs=app.renderer.info.programs;
        result.metadata.startup={
          initial,after:{detailReady:app.detailReady,programs:programs.length,
            newResidentPrograms:programs.filter(p=>!linked.has(p)).length},
          note:'Elapsed time starts at navigation and includes the 1500 ms settling period. The program counts are snapshots, excluding programs created and released between them.',
        };
        result.metadata.drawWork={frames,drawCalls,triangles,shadowRefreshRequests,internalFrames,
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
    result.metadata.system=conditions(before,systemSnapshot());
    result.metadata={...result.metadata,hardware,browserVersion:browser.version(),headless,orbitInputDuringRecording:'disabled; scripted camera path only',controlsDuringRecording:'Native pointer and keyboard events isolated in the harness; visibility and resize cancellation remain active.',run:i+1,cache:i===0?'first route; nearby districts stream during flight':'repeat route; previously visited districts may be cached',errors};
    await writeFile(`${folder}/benchmark-chrome-${quality}-${headless?'':'headed-'}${i+1}.json`,JSON.stringify(result,null,2));
    const {frameTimesMs,metadata,...summary}=result;console.log(JSON.stringify({...summary,assetRevision:metadata.assetRevision,headless,peakWorkload:metadata.peakWorkload,errors}));
    await page.waitForTimeout(1200);
  }
}finally{
  try {
    for(const context of browser.contexts())await context.close();
  }finally{await browser.close();}
}
