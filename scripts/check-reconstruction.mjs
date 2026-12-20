// Compare pans with native moving frames and lateral tracking shots with
// stationary 8-sample exposures. The control uses the previous moving grid
// and temporal resolve. No images from a different scene version are needed.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const site=new URL(process.env.MINAS_URL||'http://127.0.0.1:5173/');
site.search='?hud=off&view=arrival';
const viewport={width:2560,height:1440};
const args=['--enable-gpu','--ignore-gpu-blocklist'];
if(process.platform==='darwin')args.push('--use-angle=metal');
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const locations=['arrival','gate','tenements','tree','watch','front','high-ledge','throne','riverbank',
  'bastions','tower-passage','windlass','western-ramparts','stewards'];
const trials=[
  ...[[1,0],[0,1],[-1,1],[3,2]].map(([dx,dy])=>({kind:'pan',dx,dy})),
  ...[1,4].map(dx=>({kind:'slide',dx,dy:0})),
];
const records=[],errors=[];
try{
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(m.text()))errors.push(m.text());});
  await page.goto(site.href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.detailReady,undefined,{timeout:100000});
  const settings=await page.evaluate(()=>{
    const a=window.__MINAS__,p=a.pipeline;
    a.setQuality('balanced',false);
    p.budget.update=()=>false;
    p.budget.level=2;
    const w=a.canvas.width,h=a.canvas.height;
    const fraction=p.budget.scale(p.quality,w*h);
    return {revision:a.manifest.revision,quality:p.quality,samples:p.targetSamples,
      native:[w,h],control:[Math.ceil(w*.76*.72),Math.ceil(h*.76*.72)],
      adaptive:[Math.ceil(w*fraction),Math.ceil(h*fraction)]};
  });
  assert.equal(settings.samples,8);
  assert.deepEqual(settings.native,[viewport.width,viewport.height]);
  const test={patch:[448,256],warmup:9,panFrames:21,slideFrames:17};
  for(const id of locations){
    await page.evaluate(id=>window.__MINAS__.visit(id,true),id);
    await page.waitForFunction(id=>{
      const a=window.__MINAS__;
      return a.currentView.id===id&&a.readyToCapture&&a.detailReady;
    },id,{timeout:90000});
    for(const {kind,dx,dy} of trials){
      const result=await page.evaluate(({kind,dx,dy,test,settings})=>{
        const a=window.__MINAS__,p=a.pipeline,c=a.camera;
        const world=p.world,travel=p.travel,original=p.motion.update;
        const [w,h]=settings.native,base=c.quaternion.clone();
        const [fw,fh]=test.patch,slide=kind==='slide';
        const frames=slide?test.slideFrames:test.panFrames;
        const position=c.position.clone(),distance=p.trackingDistance;
        if(slide&&!(distance>0))throw Error('Missing tracking distance');
        const patch=document.createElement('canvas');
        patch.width=fw;patch.height=fh;
        const ctx=patch.getContext('2d',{willReadFrequently:true});
        const pan=Math.atan(1/(.5*h*c.projectionMatrix.elements[5]));
        const reference=[];
        const data={};
        // All three sequences use the same actor poses, solar exposure,
        // reflected scenery and waves. Sampling time is independent of FPS.
        try{
          for(const mode of ['native','control','adaptive']){
            p.adaptive=mode==='adaptive';
            // Put the old reduced grid in the fixed-size eye slot to use
            // the same temporal filter as an unscaled, moving camera.
            p.world=mode==='control'?travel:world;
            p.travel=mode==='control'?world:travel;
            if(mode!=='native')travel.setSize(...settings[mode]);
            p.movingFrames=0;p.lens.stamp=-Infinity;
            let last,square=0,large=0,total=0,detail=0,temporal=0,flicker=0,n=0;
            const freeze=slide&&mode==='native';
            p.motion.update=()=>!freeze;
            for(let i=0;i<frames;i++){
              if(freeze&&i<test.warmup-1)continue;
              const phase=frames-1-i;
              c.quaternion.copy(base);
              c.position.copy(position);
              if(slide){
                // The nominal pixel shift applies at the tracked depth
                // only. Actual foreground and background parallax vary.
                c.translateX(-distance*Math.tan(pan)*dx*phase);
              }else{
                c.rotateY(pan*dx*phase);
                c.rotateX(pan*dy*phase);
              }
              if(freeze)p.samples=0;
              for(let j=0;j<(freeze?settings.samples:1);j++)
                p.render(a.lastTime+i*1000/60,a.life?.shadowTime);
              if(freeze&&p.samples!==settings.samples)throw Error('Incomplete stationary reference');
              if(p.renderSize[0]!==settings[mode][0]||p.renderSize[1]!==settings[mode][1])
                throw Error('Unexpected grid '+mode+' '+p.renderSize);
              if(i<test.warmup-1)continue;
              ctx.drawImage(a.canvas,(w-fw)/2,(h-fh)/2,fw,fh,0,0,fw,fh);
              const bytes=ctx.getImageData(0,0,fw,fh).data;
              const y=new Float32Array(fw*fh);
              for(let j=0,k=0;j<y.length;j++,k+=4)y[j]=.2126*bytes[k]+.7152*bytes[k+1]+.0722*bytes[k+2];
              if(mode==='native')reference[i]=y;
              if(last){
                const target=reference[i],prev=reference[i-1];
                for(let row=4;row<fh-4;row++)for(let x=4;x<fw-4;x++){
                  const k=row*fw+x,old=k+dx+dy*fw;
                  const error=y[k]-target[k];
                  total+=Math.abs(error);square+=error*error;
                  if(Math.abs(error)>18)large++;
                  detail+=Math.abs(y[k]-.25*(y[k-1]+y[k+1]+y[k-fw]+y[k+fw]));
                  temporal+=Math.abs(y[k]-last[old]);
                  flicker+=Math.abs(error-(last[old]-prev[old]));
                  n++;
                }
              }
              last=y;
            }
            data[mode]={mae:total/n,rms:Math.sqrt(square/n),over18:large*100/n,
              laplacian:detail/n,temporal:temporal/n,errorChange:flicker/n};
          }
          if(a.renderer.getContext().getError())throw Error('WebGL error');
          return data;
        }finally{
          p.world=world;p.travel=travel;p.adaptive=true;
          travel.setSize(...settings.adaptive);
          c.quaternion.copy(base);c.position.copy(position);c.updateMatrixWorld();
          p.motion.update=original;p.movingFrames=p.samples=0;
        }
      },{kind,dx,dy,test,settings});
      records.push({id,kind,dx,dy,...result});
      console.log(id,kind,dx,dy,result.control.mae.toFixed(2),'→',result.adaptive.mae.toFixed(2));
    }
  }
  function summary(kind){
    const cases=records.filter(record=>record.kind===kind);
    const means={};
    for(const name of ['native','control','adaptive']){
      const mean=means[name]={};
      for(const metric of Object.keys(cases[0][name])){
        mean[metric]=cases.reduce((s,v)=>s+v[name][metric],0)/cases.length;
      }
    }
    const improved=cases.filter(r=>r.adaptive.mae<r.control.mae).length;
    console.log(kind,means,'Improved',improved,cases.length);
    return {trials:cases.length,improved,means};
  }
  const pans=summary('pan'),slides=summary('slide');
  const output={settings,browser:browser.version(),...test,pans,slides,records,errors};
  await writeFile(process.env.MINAS_OUT||'reconstruction.json',
    JSON.stringify(output,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2)+'\n');
  assert.deepEqual(errors,[]);
  for(const {means} of [pans,slides]){
    assert.ok(means.adaptive.mae<means.control.mae,'Mean absolute error increased');
    assert.ok(means.adaptive.over18<means.control.over18,'More high-contrast outliers');
    assert.ok(means.adaptive.laplacian>means.control.laplacian,'Fine detail was lost');
  }
}finally{await browser.close();}
