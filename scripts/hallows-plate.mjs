// The last road west. All three views come from the exported meshes.
// Look down with north at the top, then north through the dome.
import assert from 'node:assert/strict';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { projection,triangle,relief } from './plate-relief.mjs';
import { drawCity } from './atlas-meshes.mjs';

const root=new URL('../',import.meta.url);
const json=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const model=await json('public/scene-manifest.json');
const {road,street,fenHollen,hallowsGate}=model.terrain.rathDinen;
const {tombs,ramparts,stewards:[cx,cz]}=(await json('assets/source/ward-plan.json')).defences;
const [,,span,depth]=tombs.find(([x,z])=>cx===x&&cz===z);
const west=-464,east=-90,half=56,scale=10;
const elevation=street.height,cut=cz-.07,top=23;
const site=projection(east-west,half*2,scale);
const size=58,plan=projection(21,25,size),section=projection(21,25,size);
const X=x=>(x-west)*scale,Z=z=>(z+half)*scale;
const U=x=>plan.width*.5+(x-cx)*size,V=z=>(z-3)*size,Y=y=>(top+elevation-y)*size;
const palette={terrain:[117,126,112],rock:[138,143,126],paving:[197,191,167],
  stone:[205,204,194],trim:[247,242,217],marble:[218,218,203],statuary:[235,230,212],
  gold:[230,185,91],patina:[91,124,111],metal:[88,87,77],wood:[150,112,83],basalt:[82,92,91]};
// Intersect the actual stonework with each plane. A scanline across a
// wall or a column enters and leaves it. Coincident trim can overlap, so
// mark the edge as well as darkening the material between crossings.
function drawing(view,plane){
  const rows=Array.from({length:view.height},()=>[]);
  function slice(u,v,w,x,y,z,b,d,t){
    const hits=[];
    function edge(a,b,h,c,d,k){
      if((h<plane)===(k<plane))return;
      const r=(plane-h)/(k-h);
      hits.push([a+(c-a)*r,b+(d-b)*r]);
    }
    edge(u,v,w,x,y,z);edge(x,y,z,b,d,t);edge(b,d,t,u,v,w);
    if(!hits.length)return;
    const [[i,j],[q,r]]=hits.sort((a,b)=>a[1]-b[1]);
    for(let n=Math.max(0,Math.ceil(j-.5));n<r-.5&&n<rows.length;n++){
      rows[n].push(i+(q-i)*(n+.5-j)/(r-j));
    }
  }
  function finish(){
    for(const [j,row] of rows.entries()){
      row.sort((a,b)=>a-b);
      // The pendentives are a single curved lining inside the four
      // supporting walls. Its inner faces bound the same open chamber.
      // Pair those two faces with the outside of the walls.
      if(view===section&&row.length>=4){
        const i=row.findIndex(u=>u>=view.width/2);
        if(i>1&&i%2&&row[i]-row[i-1]>span*size/2)
          row.splice(0,row.length,row[0],row[i-1],row[i],row.at(-1));
      }
      for(let k=0;k+1<row.length;k+=2){
        for(let i=Math.max(0,Math.ceil(row[k]-.5));i<row[k+1]-.5&&i<view.width;i++){
          const pixel=j*view.width+i;
          view.colour.set([83,105,98],pixel*3);
          view.depth[pixel]=plane;
        }
      }
    }
  }
  return {slice,finish,rows};
}
const trim=drawing(plan,elevation+3.45),shell=drawing(section,cut);

function draw(p,a,b,c,grey,house,key){
  const x=p[a],u=p[b],s=p[c],z=p[a+2],v=p[b+2],t=p[c+2];
  const x0=Math.min(x,u,s),x1=Math.max(x,u,s),z0=Math.min(z,v,t),z1=Math.max(z,v,t);
  if(x1<west||x0>east||z1<-half||z0>half)return;
  const y=p[a+1],h=p[b+1],r=p[c+1];
  const rgb=palette[key]??[grey,grey,grey];
  triangle(site,X(x),Z(z),y,X(u),Z(v),h,X(s),Z(t),r,rgb,-30,600);
  if(x0>cx+10.5||x1<cx-10.5||z1<3||z0>28||Math.max(y,h,r)<elevation-.41)return;
  if(Math.min(y,h,r)<=elevation+3.45&&Math.max(y,h,r)>=elevation+3.45)
    trim.slice(U(x),V(z),y,U(u),V(v),h,U(s),V(t),r);
  if(z0<=cut&&z1>=cut)
    shell.slice(U(x),Y(y),z,U(u),Y(h),v,U(s),Y(r),t);
  triangle(plan,U(x),V(z),y,U(u),V(v),h,U(s),V(t),r,rgb,elevation-.43,elevation+3.45);
  triangle(section,U(x),Y(y),z,U(u),Y(h),v,U(s),Y(r),t,rgb,cz-depth/2-5,cut);
}
await drawCity((p,i,x,y,z)=>{p[i]=x;p[i+1]=y;p[i+2]=z;},draw,{mountain:true});
trim.finish();shell.finish();
const bodies=await Promise.all([site,plan,section].map(relief));
// Recover the risers, clear arch span, table rows and the position of
// the unused slab from the plan cut. Sample across the middle of each
// table, away from the backs of the open doors.
const at=(screen,u,v)=>screen.depth[Math.floor(v)*screen.width+Math.floor(u)];
const floorAt=(x,z)=>at(plan,U(x),V(z));
const above=(x,z)=>at(site,X(x),Z(z));
const round=(v,places=3)=>+v.toFixed(places);
const floor=round(floorAt(cx,cz));
const openings=trim.rows[Math.floor(V(cz-depth/2+.71))];
const nearest=Math.min(...openings.filter(x=>x>plan.width/2));
const portal=round((2*nearest-plan.width)/size);
const steps=[],rows=[];
let previous=elevation;
for(let j=Math.floor(V(4));j<V(cz-depth/2);j++){
  const level=at(plan,U(cx),j);
  if(level>previous+.15)steps.push({z:round(j/size+3),height:round(level-elevation)});
  previous=level;
}
for(const side of [-1,1]){
  const row=[];
  const x=cx+side*span/4;
  let active;
  for(let j=Math.floor(V(cz-depth/2+1.6));j<V(cz+depth/2-1.6);j++){
    const z=(j+.5)/size+3;
    const h=round(floorAt(x,z)-floor);
    if(h<.98){active=undefined;continue;}
    if(!active){active={near:z,far:z,height:h};row.push(active);}
    active.far=z;
    active.height=Math.max(h,active.height);
  }
  rows.push(row.map(r=>({x,z:round((r.near+r.far)/2),height:r.height})));
}
const tip=round(above(cx,cz)-elevation);
const shoulder=ramparts.slice(-2).map(row=>row[0]);
const bends=road.line.filter(([,y,z],i,a)=>i&&i<a.length-1&&
  (z-a[i-1][2])*(z-a[i+1][2])>=0&&Math.abs(z)>12);

const furniture=rows.flat();
const vacant=furniture.filter(r=>r.height<1.10);
assert.equal(steps.length,6);
assert.equal(steps.at(-1).height,round(floor-elevation));
assert.equal(portal,4.294);
assert.deepEqual(rows.map(r=>r.length),[5,5]);
assert.deepEqual(vacant,[rows[1][0]]);
assert.equal(tombs.length,8);
assert.equal(bends.length,road.bends);
assert(shoulder[0][0]<shoulder[1][0]);
for(const [x,y,z] of bends)assert(Math.abs(above(x,z)-y)<.03);
const drop=round(fenHollen[1]-elevation,2);
const tipAboveFloor=round(tip-steps.at(-1).height);
const report={scales:[scale,size],fenHollen,hallowsGate,drop,bends,shoulder,floor,steps,portal,rows,
  sectionZ:round(cut),tipAboveStreet:tip,tipAboveFloor};
const dir=new URL('../docs/comparisons/defences/',import.meta.url);
await mkdir(dir,{recursive:true});
await writeFile(new URL(`docs/validation/hallows-${model.revision}.json`,root),JSON.stringify(report,null,2)+'\n');
console.log({floor,steps:steps.length,portal,tipAboveFloor,vacant});

const W=3880,H=3180,m=70,field=246,bottom=1578,front=m+plan.width+47;
const paper='#f7f5ef',ink='#193b37',muted='#4a635d',jade='#00635b',rust='#9a461c',wine='#813754';
const lineX=front+section.width+82;
function annotations(ru){
  const lang=(en,other)=>ru?other:en;
  const number=(x,places=2)=>x.toFixed(places).replace('.',lang('.',','));
  const distance=(x,places)=>number(x,places)+lang(' m',' м');
  const svg=[];
  function text(x,y,label,px=40,fill=ink,anchor='start',face='Georgia,serif',space=0,under=''){
    svg.push(`<text x="${x}" y="${y}" font-family="${face}" font-size="${px}" text-anchor="${anchor}" fill="${fill}" letter-spacing="${space}" ${under}>${label}</text>`);
  }
  function sans(x,y,label,px=34,fill=muted,anchor='start',space=1.5){
    text(x,y,label,px,fill,anchor,'Arial,sans-serif',space);
  }
  function path(points,stroke=muted,n=2,dash=''){
    svg.push(`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${n}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash||'none'}"/>`);
  }
  function disc(x,y,fill,r=13){
    svg.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${paper}" stroke-width="5"/>`);
  }
  function rule(x,y,length,label){
    assert(x+length<=W-m);
    const w=length/4;
    for(let i=0;i<4;i++)path([[x+i*w,y],[x+(i+1)*w,y]],ink,i%2?3:12);
    sans(x-24,y+12,label,34,ink,'end',0);
  }
  const pos=(x,z)=>[m+X(x),field+Z(z)];
  function pin(x,z,label,offset,sign,colour=ink){
    const [u,v]=pos(x,z);
    const y=field+(sign<0?98:site.height-66),start=u+offset;
    const run=[[u,v],[u,y-16*sign],[start,y-16*sign]];
    path(run,ink,8);
    path(run,paper,4);
    disc(u,v,colour,17);
    const anchor=offset<0?'end':'start';
    const tx=start+Math.sign(offset)*21;
    const ty=y+(sign<0?33:0);
    text(tx,ty,label,54,ink,anchor,'Georgia,serif',.3,'stroke="#1d302d" stroke-width="12" stroke-linejoin="round"');
    text(tx,ty,label,54,paper,anchor,'Georgia,serif',.3);
  }
  function route(points,colour){
    path(points,paper,20);
    path(points,colour,10);
  }
  function note(y,n,heading,lines,colour=jade){
    sans(lineX,y,n,38,colour);
    text(lineX+90,y,heading,59,colour);
    lines.forEach((s,i)=>sans(lineX+90,y+82+i*57,s,41,'#354d48','start',.05));
  }

  text(m,111,lang('Rath Dínen','Рат Динен'),99);
  sans(W-m,97,lang('MINAS TIRITH   /   THE HALLOWS   ·   V.1, V.4, V.7','МИНАС-ТИРИТ   /   УСЫПАЛЬНИЦЫ   ·   V.1, V.4, V.7'),36,muted,'end',2.4);
  path([[m,150],[W-m,150]]);
  sans(m,211,lang('THE WESTERN SHOULDER   /   PLAN','ЗАПАДНОЕ ПЛЕЧО ГОРЫ   /   ПЛАН'),36);
  rule(W-m-170-scale*50,199,scale*50,distance(50,0));
  const n=W-m-17;
  path([[n,226],[n,184]],ink,5);
  svg.push(`<path d="M${n} 162 l-11 34 11 -9 11 9 Z" fill="${ink}"/>`);
  sans(n-24,212,lang('N','С'),35,ink,'end');
  route(road.line.slice(4,-3).map(([x,,z])=>pos(x,z)),jade);
  route(street.line.map(([x,z])=>pos(x,z)),rust);
  for(const [x,,z] of bends)disc(...pos(x,z),jade,15);
  pin(tombs[6][0],tombs[6][1],lang('House of the Kings','Дом Королей'),35,-1);
  pin(cx,cz,lang('House of the Stewards','Дом Наместников'),28,1);
  pin(...street.line.find(([x])=>x<-314),lang('Silent Street','Улица Молчания'),51,1,rust);
  pin(hallowsGate[0],hallowsGate[2],lang('Lower gate','Нижние ворота'),-57,-1,wine);
  pin(fenHollen[0],fenHollen[2],lang('Fen Hollen','Фен Холлен'),-52,-1,jade);
  pin(bends[2][0],bends[2][2],lang('The descent','Спуск с шестого яруса'),55,1,jade);

  const y=bottom-56;
  path([[m,1440],[W-m,1440]]);
  sans(m,y,lang('HOUSE OF THE STEWARDS   /   PLAN','ДОМ НАМЕСТНИКОВ   /   ПЛАН'),36);
  sans(front,y,lang('SECTION LOOKING NORTH','РАЗРЕЗ   /   ВИД НА СЕВЕР'),36);
  sans(lineX,y,lang('FROM EAST TO WEST','С ВОСТОКА НА ЗАПАД'),36);
  // Mark the section plane at the same Z on the plan.
  const row=bottom+V(cut);
  for(const [x,s] of [[m+35,1],[m+plan.width-35,-1]]){
    path([[x,row],[x+s*91,row]],jade,6);
    path([[x,row+28],[x,row-65]],jade,6);
    svg.push(`<path d="M${x} ${row-98} l-13 39 13 -9 13 9 Z" fill="${jade}"/>`);
  }
  const [empty]=vacant;
  svg.push(`<rect x="${m+U(empty.x)-size*1.61}" y="${bottom+V(empty.z)-size*1.04}" width="${3.22*size}" height="${2.08*size}" fill="none" stroke="${rust}" stroke-width="6"/>`);
  const markerX=front+section.width/2;
  path([[markerX+39,bottom+Y(elevation+tip)],[markerX+144,bottom+Y(elevation+tip)]],muted,3);
  sans(markerX+159,bottom+Y(elevation+tip)+11,'+'+distance(tip,2),39,ink,'start',0);
  sans(markerX+159,bottom+Y(elevation+tip)+57,lang('above the street','над улицей'),33,muted,'start',0);
  note(bottom+85,'01',lang('Fen Hollen','Фен Холлен'),ru?[
    'От закрытой двери в шестой стене',
    'дорога за четыре поворота спускается',
    'к гробницам. Длина пути '+distance(road.length,1)+',',
    'перепад высоты '+distance(drop)+'.'
  ]:[
    'From the closed door in the sixth wall',
    'the road turns four times on the way',
    'down to the tombs. It falls '+distance(drop),
    'over a distance of '+distance(road.length,1)+'.'
  ]);
  note(bottom+446,'02',lang('Silent Street','Улица Молчания'),ru?[
    'За нижними воротами улица проходит',
    'между шестью усыпальницами. Дальше',
    'стоят два больших дома. Высота',
    'улицы над Великими воротами '+distance(elevation)+'.'
  ]:[
    'Beyond the lower gate six smaller tombs',
    'line the way to the two great houses.',
    'The street stands '+distance(elevation)+' above',
    'the threshold of the Great Gate.'
  ],rust);
  note(bottom+815,'03',lang('The porch','Портик'),ru?[
    'Подъём по шести ступеням составляет',
    distance(floor-elevation,3)+'. Ширина арки '+distance(portal,3)+'.',
    'Створки открываются внутрь. Справа',
    'на плане отмечено свободное ложе.'
  ]:[
    'Six steps rise '+distance(floor-elevation,3)+' to the porch.',
    'The arch spans '+distance(portal,3)+'. The doors',
    'open inwards. A frame on the right of',
    'the plan marks the vacant table.'
  ],jade);
  note(bottom+1184,'04',lang('The dome','Купол'),ru?[
    'Свет падает через шестнадцать окон.',
    'Разрез проходит поперёк зала.',
    'От пола до навершия купола '+distance(tipAboveFloor)+'.'
  ]:[
    'Sixteen windows light the chamber.',
    'The section cuts across both rows.',
    'The finial rises '+distance(tipAboveFloor)+' above the floor.'
  ],jade);
  path([[m,H-92],[W-m,H-92]]);
  sans(m,H-34,lang('The lower gate, four turns and building dimensions are reconstructed.','Нижние ворота, четыре поворота и размеры зданий — реконструкция.'),35,muted,'start',0);
  rule(front+section.width-size*5,H-45,size*5,lang('House · 5 m','Дом · 5 м'));
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg.join('')}</svg>`);
}
for(const ru of [true,false]){
  const base=sharp({create:{width:W,height:H,channels:3,background:paper}}).composite([
    {input:bodies[0],left:m,top:field},{input:bodies[1],left:m,top:bottom},{input:bodies[2],left:front,top:bottom},
    {input:annotations(ru)}
  ]);
  const file='hallows-plan'+(ru?'-ru':'')+'.webp';
  await base.clone().webp({quality:93,effort:5}).toFile(fileURLToPath(new URL(file,dir)));
  if(ru&&process.env.MINAS_HALLOWS_PNG)await base.png().toFile(process.env.MINAS_HALLOWS_PNG);
}
