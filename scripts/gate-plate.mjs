// Orthographic plan and east elevation through the same stations.
// The plan looks down with east towards the reader. Both drawings have
// north at the right and use the same number of pixels per metre.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { projection,triangle,relief } from './plate-relief.mjs';
import { drawCity } from './atlas-meshes.mjs';

const root=new URL('../',import.meta.url);
const json=async file=>JSON.parse(await readFile(new URL(file,root),'utf8'));
const model=await json('public/scene-manifest.json');
const {paths,agents}=await json('public/'+model.population.path);
const {flanks}=(await json('assets/source/ward-plan.json')).defences;
const gate=model.levels[0].radius;
assert.deepEqual(model.levels[0].gatePosition,[gate,0,0]);
const scale=22,half=56,west=gate-18,east=gate+32,top=36;
const width=2*half*scale;
const ink='#193b37',muted='#4a635d',paper='#f7f5ef';
const wall='#00615d',roof='#863852',sight='#a44b13';
const style={paving:[201,198,181],wall_dark:[89,104,101],roof:[159,126,104],
  wood:[156,127,99],stone:[202,207,195],trim:[238,233,212],gold:[209,165,94],
  metal:[77,90,90],patina:[102,121,112],white_banner:[250,247,237]};

const plan=projection(2*half,east-west,scale),front=projection(2*half,top,scale);
const along=z=>(half-z)*scale,across=x=>(x-west)*scale,up=y=>(top-y)*scale;

function raster(p,a,b,c,grey,house,key){
  const x=p[a],u=p[b],s=p[c],z=p[a+2],v=p[b+2],t=p[c+2];
  if(house||Math.max(x,u,s)<west||Math.min(x,u,s)>east||Math.max(z,v,t)<-half||Math.min(z,v,t)>half)return;
  const y=p[a+1],h=p[b+1],r=p[c+1];
  if(Math.max(y,h,r)<-.1||Math.min(y,h,r)>top)return;
  const rgb=style[key]??[grey,grey,grey];
  triangle(plan,along(z),across(x),y,along(v),across(u),h,along(t),across(s),r,rgb,-.1,top);
  triangle(front,along(z),up(y),x,along(v),up(h),u,along(t),up(r),s,rgb,west,gate+22);
}

await drawCity((p,i,x,y,z)=>{p[i]=x;p[i+1]=y;p[i+2]=z;},raster);
const level=(x,z)=>plan.depth[Math.floor(across(x))*width+Math.floor(along(z))];
const posts=agents.filter(a=>/^(bastion-watch|gate-roof)-/.test(a.path)).map(a=>{
  const [foot]=paths.find(p=>p.id===a.path).points;
  return {name:a.path,foot,watch:a.watch};
});
const flanking=posts.filter(p=>p.name.startsWith('bastion'));
const decks=[...new Set(posts.map(p=>p.foot[1]))].sort((a,b)=>a-b);
assert.equal(posts.length,4);
assert.equal(flanking.length,2);
assert.equal(decks.length,3);
const walks=flanks.map(outline=>{
  const x=(outline[0][0]+outline.at(-1)[0])*.5,z=(outline[0][1]+outline.at(-1)[1])*.5;
  const s=Math.sign(z);
  const post=flanking.find(p=>Math.sign(p.foot[2])===s).foot;
  return [[gate-2.61,s*20.1],[gate-2.61,s*24],[x-2.17,z-s*.22],[x+9.23,z+s*1.04],[post[0],post[2]]];
});
// A 10 cm sample interval catches a change of paving or a closed parapet.
// A roof above an opening cannot count as a clear passage on this plan.
function support(path,y){
  let length=0;
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[x,z]=path[i];
    const distance=Math.hypot(x-a,z-b),n=Math.ceil(distance*10);
    length+=distance;
    for(let k=0;k<=n;k++){
      const h=level(a+(x-a)*k/n,b+(z-b)*k/n);
      assert(Math.abs(h-y)<.043,`Check walk near ${x}, ${z}, height ${h}${h>y?' above ':' below '}${y} m`);
    }
  }
  return length;
}

for(const {foot:[x,y,z]} of posts)assert(Math.abs(level(x,z)-y)<.003);
const [low,middle,high]=decks;
const centre=[[gate-3.435,-3],[gate,-3],[gate,3],[gate+3.435,3]];
support(centre,middle);
function flight(sign){
  const x=gate+sign*3.435;
  const start=[x,sign*3],bottom=[x,sign*.91],end=[x,-sign*6.92],roof=[x,-sign*10.25];
  support([start,bottom],middle);
  support([end,roof],high);
  // Resolve the steps independently from the top surface. The two
  // flights climb in opposite directions from the central gallery.
  const steps=[];
  let previous=middle;
  for(let j=0;j<=240;j++){
    const z=sign*(.91-7.83*j/240),y=level(x,z);
    if(Math.abs(y-previous)<.003)continue;
    assert(y-previous>.174&&y-previous<.189);
    steps.push({z:+z.toFixed(3),height:+y.toFixed(3)});
    previous=y;
  }
  assert.equal(steps.length,24);
  assert(Math.abs(previous-high)<.003);
  return {path:[start,roof],steps};
}
const stairs=[flight(-1),flight(1)];
const walkLengths=walks.map(p=>+support(p,low).toFixed(2));
const target=flanking[0].watch.toSorted(([a],[b])=>a-b)[1];
assert(flanking.every(p=>p.watch.some(q=>q.every((n,i)=>n===target[i]))));
const run=target[0]-gate;
console.log({gate,walkLengths,decks,run,rise:+(high-middle).toFixed(3)});

const bodies=await Promise.all([relief(plan),relief(front)]);
const dir=new URL('../docs/comparisons/defences/',import.meta.url);
await mkdir(dir,{recursive:true});
const W=3456,H=2340,left=65,above=216,below=1430,right=left+width;
const key=right+76;
const rect=(x,z)=>[left+along(z),above+across(x)];
function plate(ru){
  const lang=(en,other)=>ru?other:en;
  const distance=(n,d=2)=>n.toFixed(d).replace('.',lang('.',','))+lang(' m',' м');
  const svg=[];
  function text(x,y,copy,size=37,colour=ink,anchor='start',display=false,space=0){
    const type=display?'Georgia,serif':'Arial,sans-serif';
    svg.push(`<text x="${x}" y="${y}" font-family="${type}" font-size="${size}" text-anchor="${anchor}" fill="${colour}" letter-spacing="${space}">${copy}</text>`);
  }
  function line(a,b,c,d,stroke=muted,n=2){
    svg.push(`<path d="M${a} ${b} L${c} ${d}" stroke="${stroke}" stroke-width="${n}"/>`);
  }
  function route(path,stroke,dash=false){
    const d=path.map(([x,z])=>rect(x,z).join(',')).join(' ');
    for(const [color,w] of [[paper,17],[stroke,9]]){
      svg.push(`<polyline points="${d}" stroke="${color}" fill="none" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash?'19 16':'none'}"/>`);
    }
  }
  function dot(x,y,colour,r=19){
    svg.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" stroke="${paper}" stroke-width="6"/>`);
  }
  function heading(y,n,label,color){
    text(key,y,n,35,color);
    text(key+82,y,label,56,color,'start',true);
  }
  function paragraph(y,lines){
    lines.forEach((s,i)=>text(key+82,y+i*52,s,35,muted));
  }
  text(left,105,lang('The Great Gate','Великие ворота'),91,ink,'start',true);
  text(W-left,91,lang('MINAS TIRITH     /     RECONSTRUCTION     ·     V.1   AND   V.4','МИНАС-ТИРИТ     /     РЕКОНСТРУКЦИЯ     ·     V.1   И   V.4'),34,muted,'end',false,2.4);
  line(left,141,W-left,141);
  text(left,193,lang('PLAN    /    LOOKING DOWN','ПЛАН    /    ВИД СВЕРХУ'),33,muted,'start',false,2.1);
  text(right-143,193,lang('N','С'),32,ink);
  line(right-103,182,right-10,182,ink,3.8);
  svg.push(`<path d="M${right} 182 l-29 9 v-18 Z" fill="${ink}"/>`);
  text(left+width/2,above+73,lang('INTO THE CITY','В ГОРОД'),33,ink,'middle',false,3);
  text(left+width/2,above+plan.height-33,lang('FROM THE PELENNOR','СО СТОРОНЫ ПЕЛЕННОРА'),32,ink,'middle',false,2);
  for(const path of walks){
    route(path,wall);
    const [x,y]=rect(...path[0]);
    line(x,y-24,x,y+24,paper,22);
    line(x,y-20,x,y+20,wall,13);
  }
  for(const post of flanking){
    const [x,,z]=post.foot;
    route([[x,z],[target[0],target[2]]],sight,true);
  }
  dot(...rect(target[0],target[2]),sight);
  route([stairs[0].path[1],...centre,stairs[1].path[1]],roof);
  for(const {foot:[x,y,z]} of posts)dot(...rect(x,z),y===low?wall:roof);
  // Arrows on the roof point in the direction of ascent.
  for(const sign of [-1,1]){
    const [x,y]=rect(gate+sign*3.435,-sign*10.25);
    svg.push(`<path d="M${x+16*sign} ${y} l${-39*sign} 21 v-42 Z" fill="${roof}" stroke="${paper}" stroke-width="4"/>`);
  }
  heading(above+51,'01',lang('The wall walk','Боевой ход'),wall);
  paragraph(above+126,lang(['A closed service door in each','tower faces the wall walk.','Both bastions open directly','onto the walk.'],
    ['Боковые двери башен закрыты.','С боевого хода можно выйти','на оба бастиона. Поперечной','стены у входа нет.']));
  heading(above+415,'02',lang('Over the arch','Над аркой'),roof);
  paragraph(above+490,lang(['A crossing on the gallery joins','two flights of 24 steps each.','Each climbs '+distance(high-middle,3)+' to the roof','of the tower on its side.'],
    ['Галерея соединяет два марша','по 24 ступени. Каждый ведёт','на верхнюю площадку башни.','Высота подъёма '+distance(high-middle,3)+'.']));
  heading(above+780,'03',lang('The road','Обзор дороги'),sight);
  paragraph(above+855,lang(['The dotted lines run from','the two flanking posts to a','point on the road '+distance(run,0)+' east','of the gate axis.'],
    ['Пунктир соединяет посты','на обоих бастионах с точкой','на дороге в '+distance(run,0)+' к востоку','от оси ворот.']));
  line(left,below-80,W-left,below-80);
  text(left,below-26,lang('EAST ELEVATION    /    FROM THE ROAD','ВОСТОЧНЫЙ ФАСАД    /    СО СТОРОНЫ ДОРОГИ'),33,muted,'start',false,2.1);
  text(key,below-26,lang('ABOVE THE THRESHOLD','ВЫСОТА ОТ ПОРОГА'),33,muted,'start',false,2.1);
  for(const [rise,label,from,colour] of [
    [high,lang('Tower roofs','Площадки башен'),16.2,roof],
    [middle,lang('Gallery','Галерея'),4.1,roof],
    [low,lang('Bastions','Бастионы'),36,wall],
    [0,lang('Great Gate','Великие ворота'),3,ink],
  ]){
    const y=below+up(rise),x=left+along(-from);
    line(x,y,key+3,y,paper,9);
    line(x,y,key+3,y,colour,3);
    dot(x,y,colour,12);
    text(key+36,y+12,distance(rise,rise===low?2:rise===0?0:3),43,colour);
    text(key+341,y+12,label,41,ink,'start',true);
  }
  line(left,H-69,W-left,H-69);
  text(left,H-20,lang('Both projections share one scale. Dots on the walls mark the four sentries.','Обе проекции выполнены в одном масштабе. Точки на стенах обозначают четыре поста караула.'),33,muted);
  const x=W-left-20*scale;
  for(let n=0;n<4;n++)line(x+n*5*scale,H-33,x+(n+1)*5*scale,H-33,n%2?muted:ink,n%2?4:12);
  text(x-25,H-21,distance(20,0),30,muted,'end');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg.join('')}</svg>`);
}
for(const ru of [false,true]){
  const view=sharp({create:{width:W,height:H,channels:3,background:paper}}).composite([
    {input:bodies[0],left,top:above},{input:bodies[1],left,top:below},{input:plate(ru),left:0,top:0}
  ]);
  const file='gate-plan'+(ru?'-ru':'')+'.webp';
  await view.clone().webp({quality:93,effort:5}).toFile(fileURLToPath(new URL(file,dir)));
  if(ru&&process.env.MINAS_GATE_PNG)await view.png().toFile(process.env.MINAS_GATE_PNG);
}
const report={pixelsPerMetre:scale,gate,decks,posts,target,walks,walkLengths,centre,stairs};
await writeFile(new URL(`docs/validation/gate-${model.revision}.json`,root),JSON.stringify(report,null,2)+'\n');
