// Record the actual GPU tour using the viewer's own list of shots.
// District loading between shots does not affect output frame timing.
import { finishPrint } from './tour-print.mjs';
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { open, mkdir, mkdtemp, rm, rename, writeFile } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';

const env=process.env;
const route=env.MINAS_TOUR||'city';
if(!['city','defences'].includes(route))throw Error('Use city or defences for MINAS_TOUR.');
const filename=resolve(env.MINAS_FILM||(route==='city'?'dist/Minas-Tirith.mp4':'dist/Great-Gate-to-Hallows.mp4'));
const url=new URL(env.MINAS_URL||'http://127.0.0.1:5173/');
url.search='?view=brook&hud=off';
const width=Number(env.MINAS_WIDTH||1920),height=Number(env.MINAS_HEIGHT||1080);
const fps=24,samples=Number(env.MINAS_SHUTTER||3);
const bitrate=Number(env.MINAS_BITRATE||Math.round(25e6*Math.sqrt(width*height/2073600)));
const preview=Number(env.MINAS_SHOT_FRAMES||0);
if(!/\.mp4$/i.test(filename)||[width,height].some(n=>!Number.isInteger(n)||n%2||n<240)||
    !Number.isInteger(samples)||samples<1||samples>16||!Number.isInteger(preview)||preview<0)
  throw Error('Use an MP4, even dimensions, 1–16 shutter samples and a whole preview frame count.');
for(const tool of ['ffmpeg','ffprobe'])execFileSync(tool,['-version'],{stdio:'ignore'});
await mkdir(dirname(filename),{recursive:true});
const dir=await mkdtemp(join(dirname(filename),'.frames-'));
const raw=join(dir,'tour.h264'),muxed=join(dir,'tour.mp4');
const errors=[];
const stream=await open(raw,'w');
let browser;
try{
  const args=['--enable-gpu','--ignore-gpu-blocklist'];
  if(process.platform==='darwin')args.push('--use-angle=metal');
  browser=await chromium.launch({channel:'chrome',headless:true,args});
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|Shader Error|WebGL warning/i.test(m.text()))errors.push(m.text());
    else if(m.text().startsWith('Tour '))console.log(m.text());
  });
  await page.exposeFunction('acceptPacket',packet=>stream.writeFile(Buffer.from(packet,'base64')));
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__MINAS__?.detailReady&&window.__MINAS__.collision.ready,
    undefined,{timeout:120000});
  const result=await page.evaluate(async({width,height,fps,samples,bitrate,preview,route})=>{
    const a=window.__MINAS__,gl=a.renderer.getContext();
    const config={codec:'avc1.640033',width,height,bitrate,framerate:fps,
      avc:{format:'annexb'},latencyMode:'realtime',hardwareAcceleration:'prefer-hardware'};
    if(!(await VideoEncoder.isConfigSupported(config)).supported)config.hardwareAcceleration='no-preference';
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('H.264 is unavailable at this resolution.');
    let delivery=Promise.resolve(),written=0,error;
    const encoder=new VideoEncoder({
      output:chunk=>{
        const bytes=new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        let data='';
        for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384));
        const packet=btoa(data);
        delivery=delivery.then(()=>window.acceptPacket(packet)).catch(e=>{error=e;});
        written++;
      },
      error:e=>{error=e;}
    });
    encoder.configure(config);
    const sensor=new OffscreenCanvas(width,height);
    const ctx=sensor.getContext('2d',{alpha:false});
    // Save an independent colour reference before the RGB→YUV conversion.
    // Average exact display-referred pixels, once in the middle of a shot.
    // Use a separate CPU surface so readback cannot switch the live sensor
    // to software rendering. The small record can travel with the shot list.
    const referenceGrid=[16,9];
    const reader=new OffscreenCanvas(width,height).getContext('2d',{alpha:false,willReadFrequently:true});
    function readReference(){
      reader.drawImage(sensor,0,0);
      const data=reader.getImageData(0,0,width,height).data;
      const [cols,rows]=referenceGrid;
      const rgb=new Uint8Array(cols*rows*3);
      let i=0;
      for(let v=0;v<rows;v++)for(let u=0;u<cols;u++){
        const left=Math.floor(u*width/cols),right=Math.floor((u+1)*width/cols);
        const first=Math.floor(v*height/rows),end=Math.floor((v+1)*height/rows);
        const area=(right-left)*(end-first);
        let r=0,g=0,b=0;
        for(let y=first;y<end;y++){
          const stop=4*(y*width+right);
          for(let offset=4*(y*width+left);offset<stop;offset+=4){
            r+=data[offset];g+=data[offset+1];b+=data[offset+2];
          }
        }
        rgb[i++]=Math.round(r/area);
        rgb[i++]=Math.round(g/area);
        rgb[i++]=Math.round(b/area);
      }
      return btoa(String.fromCharCode(...rgb));
    }
    a.setQuality('high',false);
    a.setResolution(1);
    a.setFilm({adaptive:false,optics:true,exposure:0},false);
    if(a.canvas.width!==width||a.canvas.height!==height)throw Error('Unexpected recording size.');
    a.flight.reducedMotion=false;
    a.onFrame=()=>{};
    cancelAnimationFrame(a.request);
    // Keep the live shot selector, easing, camera, streaming, lens and
    // closing aperture. Only advance the shutter at a controlled cadence.
    a.startTour(route);
    const tour=a.tour,sequence=tour.shots,advance=tour.update.bind(tour);
    tour.update=()=>false;
    const enter=()=>advance(0,a.camera.aspect,true,false);
    const yieldFrame=()=>new Promise(requestAnimationFrame);
    let stamp=a.lastTime,frames=0;
    const render=seconds=>{
      stamp+=seconds*1000;
      a.frame(stamp);
      cancelAnimationFrame(a.request);
    };
    const shots=[];
    for(const [i,shot] of sequence.entries()){
      if(i)tour.skip(1);
      enter();
      if(i)render(1/fps);
      enter();
      if(tour.index!==i||a.currentView.id!==shot.id)throw Error('Shot sequence lost at '+shot.id);
      a.lastVisit=stamp;
      if(!i)tour.dissolve=-1;
      const start=performance.now();
      let warm=0;
      do {
        render(1/60);
        await yieldFrame();
        if(performance.now()-start>80000)throw Error('Loading '+shot.id+' timed out.');
      }while(++warm<26||!a.readyToCapture||!a.detailReady);
      const count=preview||Math.round(shot.seconds*fps),first=frames;
      const referenceFrame=first+Math.floor(count/2);
      let referenceRgb;
      console.log(`Tour ${i+1}/${sequence.length} · ${shot.id} · ${count} frames`);
      for(let j=0;j<count;j++){
        // A 180° shutter centred on the output frame. The dissolve has
        // one value for the whole exposure, independent of sample count.
        a.pipeline.openShutter(samples);
        const mid=(j+.5)*shot.seconds/count,u=Math.min(1,mid/.84);
        tour.dissolve=i&&mid<.84?u*u*(3-2*u):-1;
        for(let k=0;k<samples;k++){
          const t=(j+.25+(k+.5)*.5/samples)*shot.seconds/count;
          tour.elapsed=t;
          render(((k===0?.5:0)+.5/samples)/fps);
        }
        ctx.drawImage(a.canvas,0,0);
        if(frames===referenceFrame)referenceRgb=readReference();
        const frame=new VideoFrame(sensor,{timestamp:Math.round(frames*1e6/fps),alpha:'discard'});
        encoder.encode(frame,{keyFrame:j%(fps*2)===0});
        frame.close();
        frames++;
        if(encoder.encodeQueueSize>6||frames%fps===0){
          await encoder.flush();await delivery;
        }
        if(error)throw error;
      }
      const state=gl.getError();
      if(state||a.collision.intersects(a.camera.position))throw Error(shot.id+' GL '+state+' or camera intersection');
      shots.push({view:shot.id,light:shot.light,first,count,referenceFrame,referenceRgb});
    }
    await encoder.flush();await delivery;
    encoder.close();
    if(error)throw error;
    if(written!==frames)throw Error(`Only ${written} of ${frames} frames were encoded.`);
    return {revision:a.manifest.revision,route,config,fps,samples,frames,shutterDegrees:180,
      integration:'linear HDR before tone mapping',referenceGrid,shots};
  },{width,height,fps,samples,bitrate,preview,route});
  await stream.close();
  if(errors.length)throw Error(errors.join('\n'));
  const track=await finishPrint(raw,muxed,result);
  await rename(muxed,filename);
  await writeFile(filename.replace(/\.mp4$/i,'.json'),JSON.stringify({...result,track},null,2)+'\n');
  console.log(filename,track);
}finally{
  await stream.close();
  try {
    for(const context of browser?.contexts()??[])await context.close();
  }finally{
    await browser?.close();
    await rm(dir,{recursive:true,force:true});
  }
}
