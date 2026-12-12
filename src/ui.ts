import { Vector3 } from 'three';
import { Explorer } from './engine';
import { isTextInput } from './flight';
import type { LightPreset, Quality, Viewpoint } from './types';
import type { BenchmarkResult } from './benchmark';

export const $ = <T extends HTMLElement = HTMLElement>(id:string):T => {
  const element=document.getElementById(id);
  if(!element)throw new Error(`Missing interface element: ${id}`);
  return element as T;
};

export function showFatal(title:string,message:string,retry:()=>void):void {
  $('loading').hidden=true;
  $('fatal-error').hidden=false;
  $('error-title').textContent=title;
  $('error-description').textContent=message;
  $('retry-button').onclick=retry;
  $('retry-button').focus();
}

export class Interface {
  private direction=new Vector3();
  private projected=new Vector3();
  private pins:{node:HTMLButtonElement;point:Vector3;id:string}[]=[];
  private lastReadout=0;
  private toastTimer=0;
  private loadingTimer=0;
  private recoveries:{message:string;retry:()=>Promise<void>}[]=[];
  private abort=new AbortController();
  private controls=new Set<HTMLElement>();
  private generated:Element[]=[];
  private disposed=false;

  constructor(readonly app:Explorer) {
    const events={signal:this.abort.signal};
    app.addEventListener('progress',event=>{
      const {value,message}=(event as CustomEvent<{value:number;message:string}>).detail;
      const percentage=Math.round(value*100);
      $('loading-fill').style.width=`${percentage}%`;
      $('loading-percent').textContent=`${percentage}%`;
      $('loading-message').textContent=message;
      document.querySelector('[role=progressbar]')!.setAttribute('aria-valuenow',String(percentage));
    },events);
    app.addEventListener('ready',()=>{
      $('loading').classList.add('complete');
      this.loadingTimer=window.setTimeout(()=>$('loading').hidden=true,750);
      $('scene-status').textContent='PREPARING FLIGHT';
    },events);
    app.addEventListener('flightready',()=>{$('scene-status').textContent='EXPLORING GONDOR';},events);
    app.addEventListener('notice',event=>{
      const {message,retry}=(event as CustomEvent<{message:string;retry?:()=>Promise<void>}>).detail;
      this.toast(message,retry);
    },events);
    app.addEventListener('fatal',event=>{
      const {title,message,retry}=(event as CustomEvent<{title:string;message:string;retry:()=>void}>).detail;
      showFatal(title,message,retry);
    },events);
    app.addEventListener('viewchange',event=>this.view((event as CustomEvent<Viewpoint>).detail),events);
    app.addEventListener('settingschange',()=>this.settings(),events);
    app.addEventListener('dispose',()=>this.dispose(),events);
    app.flight.addEventListener('modechange',()=>this.mode(),events);
    app.flight.addEventListener('lockchange',()=>this.mode(),events);
    app.flight.addEventListener('speedchange',()=>{
      $<HTMLInputElement>('flight-speed').value=String(Math.round(app.flight.speed));
      $('speed-value').textContent=`${Math.round(app.flight.speed)} m/s`;
    },events);
    document.querySelectorAll<HTMLButtonElement>('[data-dialog]').forEach(button=>button.onclick=()=>this.open(button.dataset.dialog!));
    document.querySelectorAll<HTMLButtonElement>('.close-dialog').forEach(button=>button.onclick=()=>(button.closest('dialog') as HTMLDialogElement).close());
    document.querySelectorAll<HTMLDialogElement>('dialog').forEach(dialog=>{
      dialog.addEventListener('close',()=>{app.flight.orbit.enabled=app.flight.mode==='helicopter'&&!document.querySelector('dialog[open]');},events);
      dialog.addEventListener('click',e=>{
        const box=dialog.getBoundingClientRect();
        if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close();
      },events);
    });
    $('mode-helicopter').onclick=()=>app.flight.setMode('helicopter');
    $('mode-drone').onclick=()=>{app.flight.setMode('drone');void app.flight.capture();};
    $('capture-button').onclick=()=>void app.flight.capture();
    $('reset-button').onclick=()=>this.navigate('arrival');
    $('home-link').onclick=e=>{e.preventDefault();this.navigate('arrival');};
    $('overhead-button').onclick=()=>this.navigate('overhead');
    $('places-overhead').onclick=()=>{this.closeDialogs();this.navigate('overhead');};
    $('explore-button').onclick=()=>{
      if(app.currentView.id==='arrival')this.navigate('terraces');
      else this.open('places-dialog');
    };
    $('light-toggle').onclick=()=>app.setLight(app.options.light==='daylight'?'evening':'daylight');
    for(const preset of ['daylight','evening'] as LightPreset[])$(`preset-${preset}`).onclick=()=>app.setLight(preset);
    document.querySelectorAll<HTMLInputElement>('input[name=quality]').forEach(input=>input.onchange=()=>app.setQuality(input.value as Quality));
    $<HTMLInputElement>('resolution-scale').oninput=event=>app.setResolution(Number((event.target as HTMLInputElement).value)/100);
    $<HTMLInputElement>('flight-speed').oninput=event=>app.flight.setSpeed(Number((event.target as HTMLInputElement).value));
    $<HTMLInputElement>('show-performance').onchange=event=>{
      app.options.performance=(event.target as HTMLInputElement).checked;app.save();this.settings();
    };
    $<HTMLInputElement>('show-labels').onchange=event=>{
      app.options.labels=(event.target as HTMLInputElement).checked;app.save();this.settings();
    };
    $<HTMLInputElement>('motion-toggle').onchange=event=>app.setReducedMotion((event.target as HTMLInputElement).checked);
    $('map-toggle').onclick=()=>{
      const show=$('map-content').hidden;
      $('map-content').hidden=!show;
      $('map-toggle').textContent=show?'−':'+';
      $('map-toggle').setAttribute('aria-expanded',String(show));
      $('map-toggle').setAttribute('aria-label',`${show?'Collapse':'Expand'} the map`);
    };
    $('toast-close').onclick=()=>{
      this.recoveries.shift();
      if(this.recoveries.length)this.toast(this.recoveries[0].message);
      else $('toast').hidden=true;
    };
    $('fullscreen-button').hidden=!document.fullscreenEnabled;
    $('fullscreen-button').onclick=async()=>{
      try { if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen(); }
      catch { this.toast('Fullscreen is unavailable in this browser window.'); }
    };
    document.addEventListener('fullscreenchange',()=>$('fullscreen-button').setAttribute('aria-label',document.fullscreenElement?'Leave fullscreen':'Enter fullscreen'),events);
    $('benchmark-button').onclick=()=>void this.benchmark();
    window.addEventListener('keydown',event=>this.key(event),events);
    window.addEventListener('hashchange',()=>{
      const id=location.hash.slice(1);
      if(app.manifest.viewpoints.some(v=>v.id===id))app.visit(id);
    },events);
    this.places();this.map();this.markers();this.settings();this.view(app.currentView);this.mode();
    document.querySelectorAll<HTMLElement>('*').forEach(node=>{if(node.onclick||node.onchange||node.oninput)this.controls.add(node);});
    app.onFrame=()=>this.frame();
  }

  dispose():void {
    if(this.disposed)return;
    this.disposed=true;
    this.abort.abort();
    clearTimeout(this.toastTimer);clearTimeout(this.loadingTimer);
    for(const node of this.controls){node.onclick=null;node.onchange=null;node.oninput=null;}
    this.controls.clear();
    $('retry-button').onclick=null;
    for(const node of this.generated)node.remove();
    this.generated.length=0;this.pins.length=0;this.recoveries.length=0;
    this.app.onFrame=()=>{};
  }

  private open(id:string):void {
    this.closeDialogs();this.app.flight.stop(true);this.app.flight.orbit.enabled=false;
    ($<HTMLDialogElement>(id)).showModal();
  }
  private closeDialogs():void { document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d=>d.close()); }
  private navigate(id:string):void {
    this.app.visit(id);history.replaceState(null,'',`${location.pathname}${location.search}#${id}`);
    document.body.classList.remove('hud-hidden');
  }
  private key(event:KeyboardEvent):void {
    if(isTextInput(event.target)||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return;
    const code=event.code;
    if(code==='Digit1'){event.preventDefault();this.app.flight.setMode('helicopter');}
    else if(code==='Digit2'){event.preventDefault();this.app.flight.setMode('drone');void this.app.flight.capture();}
    else if(code==='KeyR'){event.preventDefault();this.navigate('arrival');}
    else if(code==='KeyO'){event.preventDefault();this.navigate('overhead');}
    else if(code==='KeyH'){event.preventDefault();document.body.classList.toggle('hud-hidden');}
    else if(event.key==='?'){event.preventDefault();this.open('help-dialog');}
  }

  private places():void {
    const list=$('places-list');
    const descriptions:Record<string,string>={arrival:'Across the Pelennor',gate:'First circle',terraces:'The terraced city',citadel:'Seventh circle',tree:'Court of the Fountain',healing:'Sixth circle · reconstructed',hallows:'The Silent Street · reconstructed','fen-hollen':'Sixth circle · reconstructed',shoulder:'Behind the Citadel',pelennor:'Beyond the outer wall',anduin:'Toward Osgiliath',alley:'A reconstructed street',approach:'Across the Pelennor','paved-way':'Second circle'};
    const views=this.app.manifest.viewpoints.filter(v=>v.category!=='survey');
    for(const [index,view] of views.entries()) {
      const button=document.createElement('button');button.className='place-button';button.dataset.view=view.id;
      const number=document.createElement('span');number.className='place-number';number.textContent=String(index+1).padStart(2,'0');
      const name=document.createElement('span');name.className='place-name';name.append(view.title);
      const small=document.createElement('small');small.textContent=descriptions[view.id]||view.subtitle;name.append(small);
      const arrow=document.createElementNS('http://www.w3.org/2000/svg','svg');arrow.setAttribute('viewBox','0 0 24 24');arrow.setAttribute('aria-hidden','true');
      const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#i-chev');arrow.append(use);
      button.append(number,name,arrow);button.onclick=()=>{this.closeDialogs();this.navigate(view.id);};
      list.append(button);this.generated.push(button);
    }
  }
  private map():void {
    const group=document.getElementById('map-rings')!;
    for(const level of this.app.manifest.levels) {
      const r=level.radius;
      const ends=this.app.manifest.terrain?.westernWalls?.filter(w=>w.level===level.id);
      const north=ends?.find(w=>w.side==='north')?.angle??-2.28;
      const south=ends?.find(w=>w.side==='south')?.angle??2.28;
      const xy=(a:number)=>`${r*Math.cos(a)} ${r*Math.sin(a)}`;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      // The sixth circle and the Citadel close behind the Citadel (revision 3019.17).
      path.setAttribute('d',level.id>=6?`M${r} 0 A${r} ${r} 0 1 1 ${-r} 0 A${r} ${r} 0 1 1 ${r} 0`:`M${xy(north)} A${r} ${r} 0 1 1 ${xy(south)}`);path.setAttribute('class','map-level');group.append(path);this.generated.push(path);
    }
  }
  private markers():void {
    for(const landmark of this.app.manifest.landmarks) {
      const button=document.createElement('button');button.className='landmark-pin';button.hidden=true;
      const label=document.createElement('span');label.textContent=landmark.name;button.append(label);
      button.setAttribute('aria-label',`Visit ${landmark.name}`);
      button.onclick=()=>this.navigate(landmark.viewpoint);$('landmark-pins').append(button);this.generated.push(button);
      this.pins.push({node:button,point:new Vector3().fromArray(landmark.position).add(new Vector3(0,13,0)),id:landmark.id});
    }
  }

  private view(view:Viewpoint):void {
    $('view-title').textContent=view.title;
    if(view.id==='arrival')$('view-description').innerHTML='At the foot of Mindolluin,<br>a city carved from mountain and memory.';
    else $('view-description').textContent=view.subtitle;
    const regions:Record<string,string>={
      guesthouse:'FIRST CIRCLE · RATH CELERDAIN',messengers:'SIXTH CIRCLE · THE RIDERS’ LODGINGS',
      'seventh-gate':'SEVENTH CIRCLE · THE CITADEL GATE',prow:'SEVENTH CIRCLE · THE EASTERN BATTLEMENT',
      throne:'SEVENTH CIRCLE · THE TOWER HALL','high-court':'SEVENTH CIRCLE · THE HIGH COURT','kings-house':'SEVENTH CIRCLE · ROYAL RESIDENCE',citadel:'SEVENTH CIRCLE · THE CITADEL',tree:'SEVENTH CIRCLE · THE WHITE TREE',gate:'FIRST CIRCLE · THE GREAT GATE',healing:'SIXTH CIRCLE · SOUTHERN GARDENS',hallows:'THE HALLOWS · RATH DÍNEN','fen-hollen':'SIXTH CIRCLE · FEN HOLLEN',shoulder:'THE HILL OF GUARD · RATH DÍNEN',pelennor:'GONDOR · THE PELENNOR',anduin:'GONDOR · THE VALES OF ANDUIN',alley:'FIRST CIRCLE · RECONSTRUCTED STREET','west-walls':'THE HILL OF GUARD · NORTH','south-walls':'THE HILL OF GUARD · SOUTH',market:'THIRD CIRCLE · MARKET SQUARE',potters:'THIRD CIRCLE · THE WORKSHOPS',fountain:'FIRST CIRCLE · THE GATE AVENUE','paved-way':'SECOND CIRCLE · THE PAVED WAY',approach:'GONDOR · THE ROAD FROM THE EAST',stables:'GONDOR · PELENNOR STABLES'};
    $('view-region').textContent=regions[view.id]||'GONDOR · THIRD AGE 3019';
    const button=$('explore-button');
    button.firstChild!.textContent=view.id==='arrival'?'Explore the seven circles ':'Discover another place ';
    document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.view===view.id)));
  }
  private mode():void {
    const drone=this.app.flight.mode==='drone',locked=this.app.flight.locked;
    document.body.classList.toggle('drone-mode',drone);
    $('mode-helicopter').classList.toggle('active',!drone);$('mode-helicopter').setAttribute('aria-pressed',String(!drone));
    $('mode-drone').classList.toggle('active',drone);$('mode-drone').setAttribute('aria-pressed',String(drone));
    $('capture-button').hidden=!drone||locked;$('reticle').hidden=!drone||!locked;$('capture-hint').hidden=!drone||!locked;
    $('speed-control').hidden=!drone;
    $('mode-instruction').innerHTML=drone?'W A S D to move <span>·</span> Q / E down & up <span>·</span> Shift to accelerate':'Drag to orbit <span>·</span> Scroll to approach <span>·</span> Right-drag to pan';
  }
  private settings():void {
    const p=this.app.options;
    $('light-label').textContent=p.light==='daylight'?'Daylight':'Evening';
    document.getElementById('light-icon')!.setAttribute('href',p.light==='daylight'?'#i-sun':'#i-evening');
    for(const preset of ['daylight','evening']) {
      const button=$(`preset-${preset}`);button.classList.toggle('selected',p.light===preset);button.setAttribute('aria-pressed',String(p.light===preset));
    }
    document.querySelectorAll<HTMLInputElement>('input[name=quality]').forEach(input=>input.checked=input.value===p.quality);
    $('quality-description').textContent=p.quality==='high'?'More distant architectural detail, larger shadows, and ambient occlusion.':p.quality==='low'?'The complete city with simpler buildings and lighter shadows.':'Detailed nearby streets, soft shadows, and ambient occlusion.';
    $<HTMLInputElement>('resolution-scale').value=String(Math.round(p.resolution*100));
    $('resolution-value').textContent=`${Math.round(p.resolution*100)}%`;
    $<HTMLInputElement>('show-performance').checked=p.performance;$('performance').hidden=!p.performance;
    $<HTMLInputElement>('show-labels').checked=p.labels;$('landmark-pins').hidden=!p.labels;
    $<HTMLInputElement>('motion-toggle').checked=p.reducedMotion;
  }
  toast(message:string,retry?:()=>Promise<void>):void {
    if(retry&&!this.recoveries.some(issue=>issue.retry===retry))this.recoveries.push({message,retry});
    const issue=this.recoveries[0];
    clearTimeout(this.toastTimer);$('toast').hidden=false;
    $('toast-message').textContent=issue?`${issue.message}${this.recoveries.length>1?` (${this.recoveries.length} files to retry.)`:''}`:message;
    const button=$<HTMLButtonElement>('toast-action');button.hidden=!issue;
    button.onclick=async()=>{
      if(!issue)return;button.disabled=true;button.textContent='Retrying…';
      $<HTMLButtonElement>('toast-close').disabled=true;
      try {
        await issue.retry();this.recoveries=this.recoveries.filter(item=>item!==issue);
        if(this.recoveries.length)this.toast(this.recoveries[0].message);
        else $('toast').hidden=true;
      }
      catch { $('toast-message').textContent='That file is still unavailable. Check the static server and try again.'; }
      finally { button.disabled=false;button.textContent='Retry';$<HTMLButtonElement>('toast-close').disabled=false; }
    };
    if(!issue)this.toastTimer=window.setTimeout(()=>$('toast').hidden=true,5500);
  }

  private async benchmark():Promise<void> {
    this.closeDialogs();$('benchmark-status').textContent='Recording the fixed flight route…';
    $<HTMLButtonElement>('benchmark-button').disabled=true;
    this.toast('Recording a 45-second performance flight. Keep this tab visible.');
    try {
      const result:BenchmarkResult=await this.app.runBenchmark();
      $('benchmark-status').textContent=`${result.medianFps.toFixed(1)} median fps · ${result.minimumOneSecondFps.toFixed(1)} minimum over one second.`;
      const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download=`minas-tirith-performance-${new Date().toISOString().slice(0,10)}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      this.toast('Performance flight recorded. The measured frame times have been saved.');
    } catch(error) {
      const message=error instanceof Error?error.message:'The performance flight could not be completed.';
      $('benchmark-status').textContent=message;this.toast(message);
    }
    finally { $<HTMLButtonElement>('benchmark-button').disabled=false; }
  }

  private frame():void {
    const {camera,flight,stats}=this.app;
    camera.getWorldDirection(this.direction);
    const heading=(Math.atan2(this.direction.x,-this.direction.z)*180/Math.PI+360)%360;
    const compass=['N','NE','E','SE','S','SW','W','NW'];
    const now=performance.now();
    if(now-this.lastReadout>180) {
      $('heading').textContent=`${compass[Math.round(heading/45)%8]} · ${Math.round(heading)}°`;
      $('altitude').innerHTML=`${Math.round(camera.position.y)} <small>m</small>`;
      $('travel-speed').textContent=flight.mode==='helicopter'?'Orbit':`${Math.round(stats.speed)} m/s`;
      if(this.app.options.performance)$('performance').textContent=`${stats.fps.toFixed(0)} fps  ·  ${stats.frameMs.toFixed(1)} ms\n${stats.resolution}\n${stats.drawCalls} draws  ·  ${(stats.triangles/1000).toFixed(0)}k triangles\n${stats.loadedSectors} detailed sectors · ${((this.app.streamer?.geometryBytes??0)/1048576).toFixed(1)} MiB / ${(this.app.streamer?.limitBytes??0)/1048576} MiB geometry`;
      this.lastReadout=now;
    }
    const r=Math.hypot(camera.position.x,camera.position.z);
    const s=r>525?525/r:1;
    document.getElementById('map-camera')!.setAttribute('transform',`translate(${camera.position.x*s} ${camera.position.z*s}) rotate(${heading})`);
    if(this.app.options.labels) {
      const w=this.app.canvas.clientWidth,h=this.app.canvas.clientHeight;
      for(const pin of this.pins) {
        this.projected.copy(pin.point).project(camera);
        const visible=this.projected.z>-1&&this.projected.z<1&&Math.abs(this.projected.x)<.9&&Math.abs(this.projected.y)<.7&&camera.position.distanceTo(pin.point)<3500;
        pin.node.hidden=!visible;
        if(visible){pin.node.style.left=`${(this.projected.x*.5+.5)*w}px`;pin.node.style.top=`${(-this.projected.y*.5+.5)*h}px`;}
      }
    }
  }
}
