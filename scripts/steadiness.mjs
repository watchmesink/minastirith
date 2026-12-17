// Compare matched pans through fully loaded scenes. A fixed pixel shift
// makes the residual easy to interpret without interpolating either frame.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const views=['arrival','watch','ridge','brook','track','gate','tenements',
  'tree','throne','riverbank','pelennor','high-field','lookout','approach'];
const viewport={width:1440,height:900};
const url=new URL(process.env.MINAS_URL||'http://127.0.0.1:5173/');
url.searchParams.set('hud','off');
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const errors=[];
try {
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/i.test(m.text()))errors.push(m.text());});
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.detailReady,undefined,{timeout:120000});
  const settings=await page.evaluate(()=>{
    const a=window.__MINAS__,p=a.pipeline,gl=a.renderer.getContext();
    a.setQuality('balanced',false);
    p.budget.update=()=>false;
    return {display:[a.canvas.width,a.canvas.height],moving:[p.travel.width,p.travel.height],
      quality:p.quality,gl:gl.getParameter(gl.VERSION),samples:p.targetSamples};
  });
  if(settings.samples!==8)throw new Error('Requires HDR history buffers');
  const records=[];
  for(const id of views){
    await page.evaluate(id=>window.__MINAS__.visit(id,true),id);
    await page.waitForFunction(()=>window.__MINAS__?.readyToCapture,undefined,{timeout:90000});
    const record=await page.evaluate(id=>{
      const a=window.__MINAS__,p=a.pipeline,camera=a.camera;
      const patch=document.createElement('canvas'),w=356,h=236;
      patch.width=w;patch.height=h;
      const ctx=patch.getContext('2d',{willReadFrequently:true});
      const sx=(a.canvas.width-w)/2,sy=(a.canvas.height-h)/2;
      const original=camera.quaternion.clone();
      const f=.5*a.canvas.height*camera.projectionMatrix.elements[5];
      const pan=Math.atan(1/f),target=p.targetSamples;
      const read=()=>{
        ctx.drawImage(a.canvas,sx,sy,w,h,0,0,w,h);
        const rgba=ctx.getImageData(0,0,w,h).data,luma=new Float32Array(w*h);
        for(let n=0,k=0;n<luma.length;n++,k+=4)
          luma[n]=.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2];
        return luma;
      };
      // Render synchronously at constant light, geometry, actor poses and
      // wave phase. Disable only subpixel jitter and the temporal resolve
      // for the control run. Both runs use the same reduced world target.
      function sample(temporal){
        let last,absolute=0,square=0,large=0,detail=0,count=0;
        if(!temporal)Object.defineProperty(p,'targetSamples',{value:1,configurable:true});
        p.movingFrames=0;
        for(let n=0;n<33;n++){
          camera.quaternion.copy(original);
          camera.rotateY(-pan*(n+1));
          p.render(a.lastTime+16.667*(n+1),a.life?.shadowTime);
          if(!p.moving||p.renderSize[0]!==p.travel.width)throw new Error('Static target in '+id);
          const current=read();
          if(n>=9){
            for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
              const k=y*w+x;
              const d=Math.abs(last[k+1]-current[k]);
              absolute+=d;square+=d*d;
              if(d>18)large++;
              detail+=Math.abs(current[k]-.25*(current[k-1]+current[k+1]+current[k-w]+current[k+w]));
              count++;
            }
          }
          last=current;
        }
        if(!temporal)delete p.targetSamples;
        return {mae:absolute/count,rms:Math.sqrt(square/count),over18Percent:large*100/count,laplacian:detail/count};
      }
      try {
        const single=sample(false),reprojected=sample(true);
        const err=a.renderer.getContext().getError();
        if(err||p.targetSamples!==target)throw new Error('Failed restore on '+id+' '+err);
        return {id,focalPixels:f,single,reprojected};
      } finally {
        delete p.targetSamples;
        camera.quaternion.copy(original);camera.updateMatrixWorld();
        p.movingFrames=p.samples=0;
        p.motion.settle=0;
      }
    },id);
    records.push(record);
    console.log(id,record.single.mae.toFixed(2),'→',record.reprojected.mae.toFixed(2));
  }
  function average(key){
    const result={};
    for(const name of Object.keys(records[0][key]))
      result[name]=records.reduce((s,r)=>s+r[key][name],0)/records.length;
    return result;
  }
  const mean={single:average('single'),reprojected:average('reprojected')};
  console.log(mean);
  if(errors.length)throw new Error(JSON.stringify(errors));
  const out={settings,frames:33,warmup:9,patch:[352,232],mean,records};
  await writeFile(process.env.MINAS_OUT||'motion.json',
    JSON.stringify(out,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n');
} finally {await browser.close();}
