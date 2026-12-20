// Reduced draws must produce the same colour image. Compare two renders
// of a frozen instant inside one RAF, without a GPU readback in the app.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const views=['arrival','front','gate','bastions','tower-passage','tenements','arcade','potters',
  'windlass','seventh-gate','watch','prow','tree','western-ramparts','stewards','brook',
  'track','riverbank','high-field','high-ledge'];
const viewport={width:1680,height:1050};
const url=new URL(process.env.MINAS_URL||'http://127.0.0.1:5173/');
url.search='?hud=off&view=arrival';
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const errors=[],records=[];
try {
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/i.test(m.text()))errors.push(m.text());});
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.detailReady,undefined,{timeout:100000});
  const portrait={width:780,height:1755};
  for(const [index,id] of [...views,'high-ledge'].entries()){
    const size=index===views.length?portrait:viewport;
    if(size!==viewport)await page.setViewportSize(size);
    await page.evaluate(id=>window.__MINAS__.visit(id,true),id);
    await page.waitForFunction(()=>window.__MINAS__?.readyToCapture,undefined,{timeout:90000});
    const frames=await page.evaluate(()=>{
      const a=window.__MINAS__,p=a.pipeline,r=a.renderer,gl=r.getContext();
      const views=a.cover.eye.layers;
      const motion=p.motion.update,budget=p.budget.update;
      const original=a.camera.quaternion.clone();
      const out=[],w=a.canvas.width,h=a.canvas.height;
      const reference=new Uint8Array(w*h*4),result=new Uint8Array(w*h*4);
      const visibility=p.visibility.enabled;
      function compact(active){
        for(const layer of views){
          if(active){
            layer.visible.layers.enable(0);layer.source.layers.disable(0);
          }else{
            layer.visible.layers.disable(0);layer.source.layers.enable(0);
          }
        }
      }
      function render(buffer){
        // Force the same first history sample, iris and shadow phase.
        p.lens.stamp=-Infinity;
        p.movingFrames=0;
        r.info.reset();
        p.render(a.lastTime,a.life.shadowTime);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
        return r.info.render.triangles;
      }
      p.motion.update=()=>true;p.budget.update=()=>false;
      try{
        for(const yaw of [0,.49,1.22,2.91]){
          a.camera.quaternion.copy(original);
          a.camera.rotateY(yaw);
          a.cover.eye.update(a.camera,true);
          a.groves.update(a.camera,false);
          compact(false);
          p.visibility.enabled=false;
          render(reference); // refresh any auxiliary projections first
          const full=render(reference);
          compact(true);
          const plants=render(result);
          let vegetationDelta=0;
          for(let i=0;i<reference.length;i++)if(reference[i]!==result[i])vegetationDelta++;
          p.visibility.enabled=true;
          const culled=render(result);
          let changed=0,maximum=0;
          for(let i=0;i<reference.length;i+=4){
            let delta=0;
            for(let j=i;j<i+4;j++)delta=Math.max(delta,Math.abs(reference[j]-result[j]));
            maximum=Math.max(maximum,delta);
            if(delta)changed++;
          }
          if(gl.getError())throw Error('WebGL error while comparing visibility');
          out.push({yaw,full,culled,saved:full-culled,groundCover:full-plants,city:plants-culled,
            vegetationDelta,changedPixels:changed,maxChannelDelta:maximum});
        }
      }finally{
        p.visibility.enabled=visibility;
        compact(true);
        a.camera.quaternion.copy(original);
        a.cover.eye.update(a.camera,true);
        p.motion.update=motion;p.budget.update=budget;
      }
      return out;
    });
    if(size===portrait&&!frames.every(f=>f.groundCover>0))throw Error('Missing vegetation on the portrait ledge');
    records.push({id,viewport:size,frames});
    console.log(id,frames.map(f=>[f.saved,f.changedPixels]));
  }
  const all=records.flatMap(record=>record.frames);
  const output={viewport,quality:'balanced',browser:browser.version(),records,
    changedPixels:all.reduce((s,f)=>s+f.changedPixels,0),errors};
  if(errors.length||output.changedPixels||all.some(f=>f.vegetationDelta)||!all.some(f=>f.city>0))throw Error(JSON.stringify(output));
  await writeFile(process.env.MINAS_VISIBILITY||'docs/validation/visibility-3019.21.json',
    JSON.stringify(output,null,2)+'\n');
}finally{await browser.close();}
