import './style.css';
import './city-plan.css';
import { Explorer } from './engine';
import { Interface, $, showFatal } from './ui';
import { assetURL, validateManifest, lights, type LightPreset } from './types';
import type { Stage } from './types';

declare global { interface Window { __MINAS__?: Explorer; } }

async function boot():Promise<void> {
  $('fatal-error').hidden=true;$('loading').hidden=false;$('loading').classList.remove('complete');
  let app:Explorer|undefined;
  try {
    const query=new URLSearchParams(location.search);
    if(query.get('webgl')==='off')throw new Error('WEBGL_UNAVAILABLE');
    const response=await fetch(assetURL('scene-manifest.json'));
    if(!response.ok)throw new Error('The scene index is unavailable. Check that all files from the production build are on the static server.');
    const manifest=validateManifest(await response.json());
    const requested=query.get('stage');
    const stage:Stage=requested==='structure'||requested==='landmarks'?requested:'final';
    app=new Explorer($<HTMLCanvasElement>('scene'),manifest,stage);
    const ui=new Interface(app);
    window.__MINAS__=app;
    const view=location.hash.slice(1)||query.get('view')||'arrival';
    const light=query.get('light') as LightPreset;
    if(lights.includes(light))app.setLight(light,false);
    app.visit(view,true);
    const load=async()=>{
      try {
        await app!.load();
        if(query.get('tour')==='defences')app!.startTour('defences');
        else if(query.get('tour')==='1')app!.startTour();
        else if(/^[1-7]$/.test(query.get('plan')??''))ui.openPlan(Number(query.get('plan')));
      }
      catch(error) {
        if(error instanceof DOMException&&error.name==='AbortError')return;
        showFatal('A part of the city is missing.','One of the local scene files could not be loaded. Check the static server, then try again.',()=>{
          $('fatal-error').hidden=true;$('loading').hidden=false;void load();
        });
        console.error('Scene loading failed:',error);
      }
    };
    await load();
  } catch(error) {
    app?.dispose();
    const message=error instanceof Error?error.message:'The viewer could not start.';
    if(message==='WEBGL_UNAVAILABLE')showFatal('This view needs WebGL 2.','Enable hardware acceleration in a current desktop browser, then reload the scene.',()=>location.reload());
    else showFatal('The city could not be opened.',message,()=>location.reload());
  }
}

void boot();
