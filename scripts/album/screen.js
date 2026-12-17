'use strict';
const byId=id=>document.getElementById(id);
const {movies,chapters,photos,duration,times,city}=JSON.parse(byId('index').textContent);
const screenBox=byId('screen'),stage=byId('stage'),film=byId('film'),picture=byId('print');
const strip=byId('strip'),zoom=byId('zoom'),widths=byId('sizes'),message=byId('message');
const pad=n=>String(n).padStart(2,'0');
const clock=sec=>pad(Math.floor(sec/60))+':'+pad(Math.floor(sec%60));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let movie=false,quality=0,current=0,group=[],pending=null;
byId('runtime').textContent=clock(duration);
if(city&&(navigator.connection?.saveData||matchMedia('(max-width: 760px)').matches)){
  quality=1;
  for(const [i,choice] of [...widths.children].entries())choice.setAttribute('aria-pressed',String(i===quality));
}

function tile(item,action){
  const button=document.createElement('button');
  button.className='tile';
  const face=document.createElement('span');
  face.style.aspectRatio=item.path?item.width+'/'+item.height:'16/9';
  const img=new Image();
  img.alt='';
  img.loading='lazy';
  img.src=item.preview;
  face.append(img);
  if(!item.path){
    const time=document.createElement('small');
    time.textContent=clock(item.start);
    face.append(time);
  }
  const name=document.createElement('b');
  name.textContent=item.title;
  button.append(face,name);
  button.onclick=action;
  return button;
}
function selectGroup(name){
  for(const button of byId('categories').children)button.setAttribute('aria-pressed',String(button.textContent===name));
  group=photos.filter(photo=>photo.group===name);
  byId('photos').classList.toggle('portrait',group[0].height>group[0].width);
  byId('photos').classList.toggle('posters',group[0].height/group[0].width>2.5);
  byId('photos').classList.toggle('panorama',group[0].width/group[0].height>2.2);
  byId('photos').classList.toggle('edition',group.length===7);
  byId('photos').replaceChildren(...group.map((photo,i)=>tile(photo,()=>openPrint(i))));
}
const series=[...new Set(photos.map(photo=>photo.group))];
const slug=name=>name.toLowerCase().replaceAll(' ','-');
for(const name of series){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{
    selectGroup(name);
    if(city)history.replaceState(null,'','?series='+slug(name)+'#stills');
  };
  byId('categories').append(button);
}
const requested=new URLSearchParams(location.search).get('series');
selectGroup(series.find(name=>slug(name)===requested)??series[0]);
chapters.forEach((shot,i)=>strip.append(tile(shot,()=>openFilm(i))));
function ends(){
  byId('back').disabled=strip.scrollLeft<2;
  byId('on').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
}
function page(dir){
  const step=strip.children[1].offsetLeft-strip.children[0].offsetLeft;
  const pageSize=Math.max(1,Math.floor(strip.clientWidth/step));
  strip.scrollBy({left:dir*step*pageSize,behavior:reduced.matches?'auto':'smooth'});
}
strip.addEventListener('scroll',ends,{passive:true});
new ResizeObserver(ends).observe(strip);
byId('on').onclick=()=>page(1);
byId('back').onclick=()=>page(-1);
byId('play').onclick=()=>openFilm(0);

function describe(index){
  current=index;
  const list=movie?chapters:group;
  const item=list[index];
  byId('name').textContent=item.title;
  const section=movie?'Chapter':item.group;
  byId('number').textContent=section+' '+pad(index+1)+' / '+pad(list.length)+'  ·  '+
    (movie?times[item.light]:item.width+' × '+item.height);
  byId('visit').href=(city||'Minas-Tirith.html')+'?view='+item.view+'&light='+item.light;
  const save=byId('download');
  const path=movie?movies[quality]:item.path;
  save.download=path.split('/').pop();
  save.setAttribute('aria-label',movie?'Save film':'Save image');
  save.href=path;
  byId('previous').disabled=index===0;
  byId('next').disabled=index===list.length-1;
}
function present(isFilm,index){
  movie=isFilm;
  stage.hidden=zoom.hidden=movie;
  film.hidden=widths.hidden=!movie;
  message.hidden=true;
  describe(index);
  if(!screenBox.open)screenBox.showModal();
}
function problem(){
  if(!screenBox.open)return;
  message.textContent=city?
    (movie?'The film could not load. Try another resolution or download a copy below.':
           'The image could not load. Check your connection and reopen the image.'):
    movie?'Check that both MP4s are beside Gallery.html, or select the other resolution.':
    'Keep the Stills and Posters folders beside Gallery.html and reopen the image.';
  message.hidden=false;
}
film.onerror=picture.onerror=problem;
function playPrint(time,playing){
  message.hidden=true;
  if(film.getAttribute('src')!==movies[quality]||film.error){
    pending=time;
    film.src=movies[quality];
    film.load();
  }else if(film.readyState<1)pending=time;
  else film.currentTime=time;
  if(playing)film.play().catch(error=>{
    if(error.name!=='AbortError'&&error.name!=='NotAllowedError')problem();
  });
}
film.onloadedmetadata=()=>{
  if(pending!==null){film.currentTime=pending;pending=null}
};
function openFilm(index){
  present(true,index);
  playPrint(chapters[index].start,true);
}
function showChapter(){
  if(!movie||!screenBox.open||pending!==null)return;
  let index=chapters.length-1;
  while(index>0&&chapters[index].start>film.currentTime+.001)index--;
  if(index!==current)describe(index);
}
film.ontimeupdate=film.onseeked=film.onpause=showChapter;
byId('visit').onpointerdown=showChapter;
byId('visit').onclick=showChapter;
for(const [i,button] of [...widths.children].entries())button.onclick=()=>{
  if(i===quality)return;
  const time=pending??film.currentTime,playing=!film.paused;
  quality=i;
  for(const choice of widths.children)choice.setAttribute('aria-pressed',String(choice===button));
  describe(current);
  playPrint(time,playing);
};
function openPrint(index){
  present(false,index);
  scale(false);
  picture.alt=group[index].title;
  picture.src=group[index].path;
}
function advance(step){
  const index=current+step;
  if(index<0||index>=(movie?chapters:group).length)return;
  if(!movie)return openPrint(index);
  const playing=!film.paused||film.ended;
  describe(index);
  // A chapter opens with a dissolve. A paused viewer stepping through
  // places expects the selected view, not the outgoing frame.
  const shot=chapters[index];
  playPrint(playing?shot.start:shot.still,playing);
}
byId('previous').onclick=()=>advance(-1);
byId('next').onclick=()=>advance(1);
byId('close').onclick=()=>screenBox.close();
screenBox.onclose=()=>{
  film.pause();
  pending=null;
  film.removeAttribute('src');
  film.load();
  picture.removeAttribute('src');
};
screenBox.onkeydown=event=>{
  if(event.target===film||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault();
    advance(event.key==='ArrowLeft'?-1:1);
  }else if(!movie&&(event.key==='+'||event.key==='='||event.key==='-')){
    event.preventDefault();
    scale(event.key!=='-');
  }
};

// At 1:1 keep the landmark under the pointer. Account for the black bands
// when a tall print is fitted to a wide screen, or the reverse.
const large=()=>stage.classList.contains('large');
function scale(enlarge,x=stage.clientWidth/2,y=stage.clientHeight/2){
  if(large()===enlarge)return;
  const {width:w,height:h}=group[current];
  const W=stage.clientWidth,H=stage.clientHeight;
  const fit=Math.min(W/w,H/h);
  stage.classList.toggle('large',enlarge);
  zoom.textContent=enlarge?'Fit':'100%';
  if(enlarge){
    stage.scrollLeft=(x-W/2)/fit+w/2-x;
    stage.scrollTop=(y-H/2)/fit+h/2-y;
  }else stage.scrollTo(0,0);
}
zoom.onclick=()=>scale(!large());
let grab=null;
stage.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||e.target!==picture)return;
  grab={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};
  if(e.pointerType==='mouse')stage.setPointerCapture(e.pointerId);
};
stage.onpointermove=e=>{
  if(!grab||e.pointerType!=='mouse'||!large())return;
  stage.scrollLeft=grab.left+grab.x-e.clientX;
  stage.scrollTop=grab.top+grab.y-e.clientY;
};
stage.onpointercancel=()=>{grab=null};
stage.onpointerup=e=>{
  if(!grab||!e.isPrimary)return;
  const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
  grab=null;
  if(Math.hypot(dx,dy)<6){
    const pos=stage.getBoundingClientRect();
    scale(!large(),e.clientX-pos.left,e.clientY-pos.top);
  }else if(!large()&&Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))advance(dx<0?1:-1);
};
