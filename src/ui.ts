import { Matrix4, Vector3 } from 'three';
import { CityPlanDialog } from './city-plan';
import { address, houseId, numerals, plots } from './districts';
import { Explorer } from './engine';
import { isTextInput } from './flight';
import { assetURL, lights, type LightPreset, type Quality, type Viewpoint } from './types';
import { searchText, sourceNote } from './view-notes';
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

interface Pin {
  node:HTMLButtonElement;
  point:Vector3;
  width:number;
  x:number;
  y:number;
}

export class Interface {
  private direction=new Vector3();
  private projected=new Vector3();
  private pins:Pin[]=[];
  private accepted:Pin[]=[];
  private pinView=new Matrix4();
  private lastPinView=new Matrix4();
  private pinWidth=0;
  private pinHeight=0;
  private lastReadout=0;
  private toastTimer=0;
  private loadingTimer=0;
  private tourTimer=0;
  private recoveries:{message:string;retry:()=>Promise<void>}[]=[];
  private abort=new AbortController();
  private controls=new Set<HTMLElement>();
  private generated:Element[]=[];
  private disposed=false;
  private readonly cityPlan:CityPlanDialog;

  constructor(readonly app:Explorer) {
    const events={signal:this.abort.signal};
    this.cityPlan=new CityPlanDialog(app.manifest,id=>this.navigate(id),this.abort.signal);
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
    $('explore-button').onclick=()=>this.open('places-dialog');
    $('lens-toggle').onclick=()=>app.flight.magnify(!app.flight.magnified);
    app.flight.addEventListener('lenschange',()=>{
      $('lens-toggle').setAttribute('aria-pressed',String(app.flight.magnified));
    },events);
    window.addEventListener('keyup',event=>{
      if(event.code==='KeyZ')app.flight.magnify(false);
    },events);
    $('previous-place').onclick=()=>this.browse(-1);
    $('next-place').onclick=()=>this.browse(1);
    $('hide-hud').onclick=()=>this.hud(false);
    $('restore-hud').onclick=()=>this.hud(true);
    $('tour-start').onclick=()=>app.startTour();
    $('defences-tour').onclick=()=>{this.closeDialogs();app.startTour('defences');};
    $('tour-pause').onclick=()=>app.pauseTour(!app.tour?.paused);
    $('tour-exit').onclick=()=>app.stopTour();
    $('tour-prev').onclick=()=>app.stepTour(-1);
    $('tour-next').onclick=()=>app.stepTour(1);
    app.addEventListener('tourchange',()=>this.tourControls(),events);
    window.addEventListener('pointermove',()=>{
      if(app.tour&&!app.tour.paused)this.revealTour();
    },events);
    $('photo').onclick=()=>void this.photograph();
    $('light-toggle').onclick=()=>this.light(lights[(lights.indexOf(app.options.light)+1)%lights.length]);
    for(const preset of lights)$(`preset-${preset}`).onclick=()=>this.light(preset);
    for(const [id,key] of [['adaptive','adaptive'],['use-optics','optics']] as const){
      const control=$<HTMLInputElement>(id);
      control.onchange=()=>app.setFilm({[key]:control.checked});
    }
    const ev=$<HTMLInputElement>('exposure');
    ev.oninput=()=>app.setFilm({exposure:ev.valueAsNumber});
    ev.ondblclick=()=>app.setFilm({exposure:0});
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
      $('map-toggle').classList.toggle('active',show);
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
      if(address(id)>=0||app.manifest.viewpoints.some(v=>v.id===id))app.visit(id);
    },events);
    this.places();this.map();this.markers();this.settings();this.view(app.currentView);this.mode();
    this.hud(new URLSearchParams(location.search).get('hud')!=='off');
    document.querySelectorAll<HTMLElement>('*').forEach(node=>{if(node.onclick||node.onchange||node.oninput)this.controls.add(node);});
    app.onFrame=()=>this.frame();
  }

  dispose():void {
    if(this.disposed)return;
    this.disposed=true;
    this.abort.abort();
    clearTimeout(this.toastTimer);clearTimeout(this.loadingTimer);clearTimeout(this.tourTimer);
    document.body.classList.remove('touring');
    $('tour-controls').hidden=true;
    for(const node of this.controls){node.onclick=null;node.onchange=null;node.oninput=null;node.ondblclick=null;}
    this.controls.clear();
    $('retry-button').onclick=null;
    for(const node of this.generated)node.remove();
    this.generated.length=0;this.pins.length=0;this.recoveries.length=0;
    this.app.onFrame=()=>{};
  }

  private revealTour():void {
    const bar=$('tour-controls');
    bar.classList.remove('faded');
    clearTimeout(this.tourTimer);
    if(!this.app.tour?.paused)this.tourTimer=window.setTimeout(()=>bar.classList.add('faded'),2100);
  }
  private tourControls():void {
    const tour=this.app.tour,bar=$('tour-controls');
    const starting=bar.hidden;
    document.body.classList.toggle('touring',!!tour);
    bar.hidden=!tour;
    if(!tour){
      clearTimeout(this.tourTimer);
      const url=new URL(location.href);
      url.searchParams.delete('tour');
      url.searchParams.delete('view');
      url.hash=this.app.currentView.id;
      this.updateURL(url);
      this.app.canvas.focus({preventScroll:true});
      return;
    }
    if(starting)this.app.canvas.focus({preventScroll:true});
    const action=tour.paused?'Resume':'Pause';
    $('tour-pause').setAttribute('aria-label',action+' tour');
    $('tour-pause').title=action+' (Space)';
    document.getElementById('tour-icon')!.setAttribute('href',tour.paused?'#i-play':'#i-pause');
    if(starting&&document.body.classList.contains('hud-hidden'))bar.classList.add('faded');
    else this.revealTour();
  }
  openPlan(level:number):void { this.open('plan-dialog',level); }
  private open(id:string,level=0):void {
    this.app.stopTour();
    this.closeDialogs();this.app.flight.stop(true);this.app.flight.orbit.enabled=false;
    if(id==='places-dialog'){
      const search=$<HTMLInputElement>('place-search');
      search.value='';
      this.filterPlaces('');
    }
    if(id==='plan-dialog'&&!$('map-content').hidden)$('map-toggle').click();
    ($<HTMLDialogElement>(id)).showModal();
    if(id==='plan-dialog')this.cityPlan.show(this.app.currentView.id,level);
    if(id==='places-dialog'){
      if(matchMedia('(pointer:fine)').matches)$('place-search').focus({preventScroll:true});
      $('places-list').querySelector('button[aria-current="true"]')?.scrollIntoView({block:'nearest'});
    }
  }
  private closeDialogs():void { document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(d=>d.close()); }
  private navigate(id:string):void {
    this.app.visit(id);
    const url=new URL(location.href);url.searchParams.delete('view');url.searchParams.delete('plan');url.hash=id;
    this.updateURL(url);
  }
  private updateURL(url:URL):void {
    // Standalone file viewers may disallow query changes on local URLs.
    try {history.replaceState(null,'',url.href);} catch { /* Navigation still works offline. */ }
  }
  private light(value:LightPreset):void {
    this.app.setLight(value);
    const url=new URL(location.href);
    if(url.searchParams.has('light')){
      url.searchParams.set('light',value);this.updateURL(url);
    }
  }
  private browse(offset:number):void {
    const current=this.app.currentView.id,plot=address(current);
    if(plot>=0){
      const id=houseId((plot+offset+plots.length)%plots.length);
      this.navigate(id+(current.endsWith('-roof')?'-roof':''));
      return;
    }
    const views=this.app.manifest.viewpoints;
    const index=views.indexOf(this.app.currentView);
    this.navigate(views[index<0?(offset<0?views.length-1:0):(index+offset+views.length)%views.length].id);
  }
  private hud(visible:boolean):void {
    document.body.classList.toggle('hud-hidden',!visible);
    $('restore-hud').hidden=visible;
    if(!visible&&document.activeElement!==this.app.canvas)this.app.canvas.focus({preventScroll:true});
  }
  private async photograph():Promise<void>{
    const b=$<HTMLButtonElement>('photo');
    if(b.disabled||!this.app.ready)return;
    b.disabled=true;b.setAttribute('aria-busy','true');
    try{
      const blob=await this.app.photograph();
      if(this.disposed)return;
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;link.download=`Minas-Tirith-${this.app.currentView.id}-${this.app.options.light}.png`;
      document.body.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      this.toast(`PNG · ${this.app.canvas.width} × ${this.app.canvas.height}`);
    }catch(error){
      if(!this.disposed)this.toast(error instanceof Error?error.message:'Could not save this view.');
    }finally{
      b.disabled=false;b.removeAttribute('aria-busy');
    }
  }
  private key(event:KeyboardEvent):void {
    if(isTextInput(event.target)||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return;
    const code=event.code;
    if(event.repeat)return;
    if(code==='KeyV'){
      event.preventDefault();
      if(this.app.tour)this.app.stopTour();else this.app.startTour();
      return;
    }
    if(this.app.tour){
      if(code==='KeyH'){
        event.preventDefault();
        const bar=$('tour-controls');
        if(bar.classList.contains('faded'))this.revealTour();
        else{
          clearTimeout(this.tourTimer);
          this.app.canvas.focus({preventScroll:true});
          bar.classList.add('faded');
        }
        return;
      }
      if(code==='Space'){
        event.preventDefault();this.app.pauseTour(!this.app.tour.paused);return;
      }
      if(code==='BracketRight'||code==='BracketLeft'){
        event.preventDefault();this.app.stepTour(code==='BracketRight'?1:-1);return;
      }
      if(code==='KeyP'){event.preventDefault();void this.photograph();return;}
      if(['Tab','ShiftLeft','ShiftRight','Enter'].includes(code))return;
      this.app.stopTour();
      if(code==='Escape'){event.preventDefault();return;}
    }
    if(code==='KeyZ'){event.preventDefault();this.app.flight.magnify(true);}
    else if(code==='Escape'&&this.app.flight.magnified){this.app.flight.magnify(false);}
    else if(code==='Digit1'){event.preventDefault();this.app.flight.setMode('helicopter');}
    else if(code==='Digit2'){event.preventDefault();this.app.flight.setMode('drone');void this.app.flight.capture();}
    else if(code==='KeyR'){event.preventDefault();this.navigate('arrival');}
    else if(code==='KeyO'){event.preventDefault();this.navigate('overhead');}
    else if(code==='KeyH'){event.preventDefault();this.hud(document.body.classList.contains('hud-hidden'));}
    else if(code==='KeyM'){event.preventDefault();if(event.shiftKey)this.openPlan(0);else $('map-toggle').click();}
    else if(code==='KeyP'){event.preventDefault();void this.photograph();}
    else if(code==='KeyL'){event.preventDefault();$('light-toggle').click();}
    else if(code==='BracketRight'||code==='BracketLeft'){event.preventDefault();this.browse(code==='BracketRight'?1:-1);}
    else if(code==='KeyG'){event.preventDefault();this.open('places-dialog');}
    else if(event.key==='?'){event.preventDefault();this.open('help-dialog');}
  }

  private filterPlaces(query:string):void {
    $('defences-tour').hidden=!!query.trim();
    const words=searchText(query).split(/\s+/);
    let count=0;
    for(const button of $('places-list').querySelectorAll<HTMLButtonElement>('[data-view]')){
      button.hidden=!words.every(word=>button.dataset.search!.includes(word));
      if(!button.hidden)count++;
    }
    $('places-count').textContent=String(count);
    $('no-places').hidden=count>0;
  }
  private places():void {
    const list=$('places-list');
    const descriptions:Record<string,string>={arrival:'Across the Pelennor',gate:'First circle',terraces:'The terraced city',citadel:'Seventh circle',tree:'Court of the Fountain',healing:'Sixth circle · reconstructed',hallows:'The Silent Street · reconstructed','fen-hollen':'Sixth circle · reconstructed',shoulder:'Behind the Citadel',pelennor:'Beyond the outer wall',anduin:'Toward Osgiliath',alley:'A reconstructed street',approach:'Across the Pelennor','paved-way':'Second circle'};
    const views=this.app.manifest.viewpoints;
    const columns=5,rows=Math.ceil(views.length/columns);
    // A relative URL in var(--atlas) resolves against the compiled stylesheet
    // in assets/. Resolve it against the viewer first, including its site prefix.
    const atlas=new URL(assetURL('textures/views.webp'),document.baseURI);
    list.style.setProperty('--atlas',`url("${atlas.href}")`);
    $('places-count').textContent=String(views.length);
    const search=$<HTMLInputElement>('place-search');
    search.oninput=()=>this.filterPlaces(search.value);
    search.addEventListener('keydown',event=>{
      if(event.key==='Enter')list.querySelector<HTMLButtonElement>('button:not([hidden])')?.click();
    },{signal:this.abort.signal});
    for(const [index,view] of views.entries()) {
      const button=document.createElement('button');button.className='place-button';button.dataset.view=view.id;
      const number=document.createElement('span');number.className='place-number';number.textContent=String(index+1).padStart(2,'0');
      const name=document.createElement('span');name.className='place-name';name.append(view.title);
      const small=document.createElement('small');small.textContent=descriptions[view.id]||view.subtitle;name.append(small);
      const arrow=document.createElementNS('http://www.w3.org/2000/svg','svg');arrow.setAttribute('viewBox','0 0 24 24');arrow.setAttribute('aria-hidden','true');
      const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#i-chev');arrow.append(use);
      const preview=document.createElement('span');
      preview.className='place-preview';preview.setAttribute('aria-hidden','true');
      preview.style.backgroundSize=`${columns*100}% ${rows*100}%`;
      preview.style.backgroundPosition=`${index%columns*100/(columns-1)}% ${Math.floor(index/columns)*100/Math.max(1,rows-1)}%`;
      button.dataset.search=searchText([view.id,view.title,view.subtitle,view.category,descriptions[view.id],sourceNote(view)[1]].join(' '));
      button.append(preview,number,name,arrow);button.onclick=()=>{this.closeDialogs();this.navigate(view.id);};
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
      this.pins.push({node:button,point:new Vector3().fromArray(landmark.position),width:0,x:0,y:0});
    }
  }

  private placePins():void {
    const {canvas,camera,collision}=this.app;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!collision.ready||!w||!h||document.body.classList.contains('hud-hidden'))return;
    this.pinView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(w===this.pinWidth&&h===this.pinHeight&&this.lastPinView.equals(this.pinView))return;
    if(!this.pinWidth){
      // Measure every title in a single layout pass before hiding any.
      for(const pin of this.pins)pin.node.hidden=false;
      for(const pin of this.pins)pin.width=pin.node.offsetWidth;
    }
    this.lastPinView.copy(this.pinView);this.pinWidth=w;this.pinHeight=h;
    const accepted=this.accepted;
    accepted.length=0;
    // Fixed export order keeps a moving camera from swapping neighbours
    // at equal depth. Reserve the full label, its leader and a small gap.
    for(const pin of this.pins){
      const p=this.projected.copy(pin.point).applyMatrix4(this.pinView);
      const x=(p.x*.5+.5)*w,y=(-p.y*.5+.5)*h-20;
      const distance=camera.position.distanceToSquared(pin.point);
      const visible=p.z>(camera.reversedDepth?0:-1)&&p.z<1&&distance<3500**2&&distance>4&&
        y>Math.min(108,h*.24)&&y<h-Math.min(w<700?209:143,h*.33)&&
        x>pin.width*.5+12&&x<w-pin.width*.5-12&&
        !accepted.some(q=>Math.abs(x-q.x)<(pin.width+q.width)*.5+12&&Math.abs(y-q.y)<61)&&
        !collision.occluded(camera.position,pin.point);
      pin.node.hidden=!visible;
      if(visible){
        pin.x=x;pin.y=y;accepted.push(pin);
        pin.node.style.left=x+'px';pin.node.style.top=y+'px';
      }
    }
  }

  private description():void {
    const view=this.app.currentView;
    const night=this.app.options.light==='night';
    $('view-description').textContent=night&&view.id==='riverbank'?'Moonlight among the reeds of the western bank':
      night&&view.id==='afterglow'?'Stars above the Tower of Ecthelion':view.subtitle;
  }
  private view(view:Viewpoint):void {
    $('view-title').textContent=view.title;
    $('tour-title').textContent=view.title;
    if(this.app.tour){
      $<HTMLButtonElement>('tour-prev').disabled=this.app.tour.index<=0;
      $<HTMLButtonElement>('tour-next').disabled=this.app.tour.index>=this.app.tour.shots.length-1;
    }
    this.description();
    const index=address(view.id),home=plots[index];
    const number=home?index+1:this.app.manifest.viewpoints.findIndex(v=>v.id===view.id)+1;
    const total=home?plots.length:this.app.manifest.viewpoints.length;
    $('shot-index').textContent=String(number).padStart(2,'0');
    $('shot-total').textContent=String(total);
    $('explore-button').setAttribute('aria-label',`${home?'Plot':'View'} ${number} of ${total}. Choose a place`);
    const [chapter,note]=sourceNote(view);
    $('source-heading').textContent=view.title+'  ·  '+chapter;
    $('source-text').textContent=note;
    const regions:Record<string,string>={
      outthrust:'THE WHITE MOUNTAINS · EASTERN FACE',
      bastions:'FIRST CIRCLE · THE CITY WALL',
      'gate-gallery':'FIRST CIRCLE · GATE TOWERS',
      'gate-roof':'FIRST CIRCLE · THE GREAT GATE',
      'cloth-market':'THIRD CIRCLE · THE MARKET',
      pottery:'THIRD CIRCLE · THE POTTERS’ ROW',
      'guesthouse-steps':'FIRST CIRCLE · OLD GUESTHOUSE',
      'winged-helm':'THE CITADEL · THE TUNNEL',
      'bastion-watch':'FIRST CIRCLE · SOUTHERN BASTION',
      'tower-passage':'SECOND CIRCLE · NORTHERN WALL',
      'playing-green':'FIRST CIRCLE · OLD GUESTHOUSE',
      'lamp-shop':'FIRST CIRCLE · RATH CELERDAIN',
      windlass:'THIRD CIRCLE · MARKET WELL',
      'gate-porter':'SIXTH CIRCLE · FEN HOLLEN',
      'silent-way':'THE HALLOWS · WESTERN ROAD',
      'western-ramparts':'MINDOLLUIN · THE SHOULDER',
      'stewards-porch':'RATH DÍNEN · THE WEST COURT',
      stewards:'RATH DÍNEN · THE GREAT DOME',
      effigies:'THE HOUSE OF THE STEWARDS',
      'high-ledge':'MINDOLLUIN · NORTHERN LEDGE',
      'service-yards':'SIXTH CIRCLE · SERVICE COURTS',
      'north-row':'FIRST CIRCLE · HOUSE 294',
      'wall-walk':'THE CITADEL · SOUTHERN WALL',
      well:'THIRD CIRCLE · SOUTH OF THE MARKET',
      stalls:'THIRD CIRCLE · THE MARKET',
      'lampwrights':'FIRST CIRCLE · THE ARCADE',
      'arcade':'FIRST CIRCLE · CROSS LANE',
      'second-gate':'SECOND CIRCLE · SOUTH',
      'third-gate':'THIRD CIRCLE · NORTH',
      'fourth-gate':'FOURTH CIRCLE · SOUTH',
      'fourth-street':'FOURTH CIRCLE · THE SHOPS',
      'fifth-gate':'FIFTH CIRCLE · NORTH',
      'fifth-street':'FIFTH CIRCLE · THE SHOPS',
      'sixth-gate':'SIXTH CIRCLE · SOUTH',
      'ward':'SIXTH CIRCLE · HOUSES OF HEALING',
      'viaduct':'SIXTH CIRCLE · THE ASCENT',
      'seventh-plan':'THE CITADEL · NORTH AT TOP',
      'merethrond':'THE CITADEL · HALL OF FEASTS',
      'cloister':'THE CITADEL · SOUTH COURT',
      'north-way':'THE CITADEL · NORTHERN LANE',
      'mess':'THE CITADEL · THE GUARD',
      outwall:'FIRST CIRCLE · THE OUTER FACE',
      greensward:'SIXTH CIRCLE · THE GARDEN',
      'north-window':'THE CITADEL · LOOKING NORTHEAST',
      'north-room':'THE CITADEL · NORTHERN LODGING',
      'stores':'THE CITADEL · BENEATH THE TOWER',
      'five-leagues':'EASTERN BATTLEMENT · NORTHEAST',
      'woods':'ITHILIEN · THE EAST BANK',
      arrival:'ACROSS THE PELENNOR',watch:'THE HILL OF GUARD',afterglow:'ABOVE THE PELENNOR',
      ridge:'MINDOLLUIN · NORTHWEST OF THE CITY',anor:'THE WHITE TOWER · UNDER THE SUMMIT',
      track:'THE PELENNOR · ORCHARD LANE',townlands:'THE PELENNOR · FARMLAND',brook:'THE PELENNOR · THE HARBOUR ROAD',
      'south-road':'THE PELENNOR · SOUTH OF THE GATE',tenements:'FIRST CIRCLE · UPPER DWELLINGS',
      vaults:'SECOND CIRCLE · WESTERN YARDS',
      mindolluin:'THE WHITE MOUNTAINS',causeway:'THE RAMMAS ECHOR',osgiliath:'THE RIVER CROSSING',
      harlond:'THE LOWER ANDUIN',orchard:'THE PELENNOR',riverbank:'THE ANDUIN',palace:'THE CITADEL',
      guesthouse:'FIRST CIRCLE · RATH CELERDAIN',messengers:'SIXTH CIRCLE · THE RIDERS’ LODGINGS',
      'seventh-gate':'SEVENTH CIRCLE · THE CITADEL GATE','prow-passage':'SEVENTH CIRCLE · THE SOUTH POSTERN',
      prow:'SEVENTH CIRCLE · THE EASTERN BATTLEMENT',
      throne:'SEVENTH CIRCLE · THE TOWER HALL','high-court':'SEVENTH CIRCLE · THE HIGH COURT','kings-house':'SEVENTH CIRCLE · ROYAL RESIDENCE',citadel:'SEVENTH CIRCLE · THE CITADEL',tree:'SEVENTH CIRCLE · THE WHITE TREE',gate:'FIRST CIRCLE · THE GREAT GATE',healing:'SIXTH CIRCLE · SOUTHERN GARDENS',hallows:'THE HALLOWS · RATH DÍNEN','fen-hollen':'SIXTH CIRCLE · FEN HOLLEN',shoulder:'THE HILL OF GUARD · RATH DÍNEN',pelennor:'GONDOR · THE PELENNOR',anduin:'GONDOR · THE VALES OF ANDUIN',alley:'FIRST CIRCLE · RECONSTRUCTED STREET','west-walls':'THE HILL OF GUARD · NORTH','south-walls':'THE HILL OF GUARD · SOUTH',market:'THIRD CIRCLE · MARKET SQUARE',potters:'THIRD CIRCLE · THE WORKSHOPS',fountain:'FIRST CIRCLE · THE GATE AVENUE','paved-way':'SECOND CIRCLE · THE PAVED WAY',approach:'GONDOR · THE ROAD FROM THE EAST',stables:'GONDOR · PELENNOR STABLES'};
    $('view-region').textContent=home?'CIRCLE '+numerals[home.level-1]+' · '+(view.id.endsWith('-roof')?'ROOFLINE':'STREET LEVEL'):regions[view.id]||'GONDOR · THIRD AGE 3019';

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
    this.description();
    $('light-label').textContent=p.light.charAt(0).toUpperCase()+p.light.slice(1);
    $('light-toggle').setAttribute('aria-description',`Current light is ${p.light}. Press L to switch.`);
    const icon=$(`preset-${p.light}`).querySelector('use')!;
    $('light-icon').setAttribute('href',icon.href.baseVal);
    for(const preset of lights) {
      const button=$(`preset-${preset}`);button.classList.toggle('selected',p.light===preset);button.setAttribute('aria-pressed',String(p.light===preset));
    }
    document.querySelectorAll<HTMLInputElement>('input[name=quality]').forEach(input=>input.checked=input.value===p.quality);
    $('quality-description').textContent=p.quality==='high'?'More distant architectural detail, larger shadows, and ambient occlusion.':p.quality==='low'?'The complete city with simpler buildings and lighter shadows.':'Detailed nearby streets, soft shadows, and ambient occlusion.';
    $<HTMLInputElement>('resolution-scale').value=String(Math.round(p.resolution*100));
    $('resolution-value').textContent=`${Math.round(p.resolution*100)}%`;
    $<HTMLInputElement>('show-performance').checked=p.performance;$('performance').hidden=!p.performance;
    $<HTMLInputElement>('show-labels').checked=p.labels;$('landmark-pins').hidden=!p.labels;
    $<HTMLInputElement>('motion-toggle').checked=p.reducedMotion;
    $<HTMLInputElement>('adaptive').checked=p.adaptive;
    $<HTMLInputElement>('use-optics').checked=p.optics;
    $<HTMLInputElement>('use-optics').disabled=p.quality==='low';
    $<HTMLInputElement>('exposure').value=String(p.exposure);
    $('exposure-value').textContent=(p.exposure>0?'+':'')+p.exposure.toFixed(1)+' EV';
    const samples=this.app.pipeline.targetSamples;
    $('render-description').textContent=(p.adaptive?'Lower resolution in motion. ':'Fixed resolution. ')+
      (samples>1?`${samples} samples per pixel at rest.`:'Single frame rendering. Lens effects are off in Performance mode.');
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
    const {camera,flight,stats,tour}=this.app;
    if(tour){
      $('tour-fill').style.transform='scaleX('+tour.progress.toFixed(5)+')';
      return;
    }
    camera.getWorldDirection(this.direction);
    const heading=(Math.atan2(this.direction.x,-this.direction.z)*180/Math.PI+360)%360;
    const compass=['N','NE','E','SE','S','SW','W','NW'];
    const now=performance.now();
    if(now-this.lastReadout>150) {
      const pipeline=this.app.pipeline;
      document.body.classList.toggle('in-flight',pipeline.moving||flight.locked);
      const status=pipeline.moving?(pipeline.adaptive?'Adaptive flight':'Flight'):`${pipeline.sampleCount}/${pipeline.targetSamples} samples`;
      $('heading').textContent=`${compass[Math.round(heading/45)%8]} · ${Math.round(heading)}°`;
      $('altitude').innerHTML=`${Math.round(camera.position.y)} <small>m</small>`;
      $('travel-speed').textContent=flight.mode==='helicopter'?'Orbit':`${Math.round(stats.speed)} m/s`;
      if(this.app.options.performance)$('performance').textContent=`${stats.fps.toFixed(0)} fps  ·  ${stats.frameMs.toFixed(1)} ms\n${stats.resolution}  ·  ${status}\n${stats.drawCalls} draws  ·  ${(stats.triangles/1000).toFixed(0)}k triangles\n${stats.loadedSectors} detailed sectors · ${((this.app.streamer?.geometryBytes??0)/1048576).toFixed(1)} MiB / ${(this.app.streamer?.limitBytes??0)/1048576} MiB geometry`;
      this.lastReadout=now;
    }
    const r=Math.hypot(camera.position.x,camera.position.z);
    const s=r>525?525/r:1;
    document.getElementById('map-camera')!.setAttribute('transform',`translate(${camera.position.x*s} ${camera.position.z*s}) rotate(${heading})`);
    if(this.app.options.labels)this.placePins();
  }
}
