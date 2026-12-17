// Bake many individually oriented, photographed leaves onto a small atlas.
// Run prepare-scans.mjs first. Boundary padding prevents mip bleeding.
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => sharp(path.join(root,'node_modules/.cache/minas-scans',name+'.png')).raw().toBuffer();
const [fir,leaf] = await Promise.all(['fir','thicket'].map(read));
const twigs = [[fir,189,38,262,291],[fir,663,37,306,354],[fir,310,414,350,384]];
const leaves = [[leaf,446,22,258,499],[leaf,733,119,190,246],[leaf,183,399,313,427]];

let seed = 67129;
function rand(){ seed = Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296; }
const size=1024, edge=2*size, out=Buffer.alloc(edge*edge*4);
let cell=0,individual=false;
function stamp(sprite,x,y,angle,width,length,gain) {
  const [pixels,u,v,w,h]=sprite;
  const co=Math.cos(angle),si=Math.sin(angle);
  const reach=Math.ceil(length+width/2);
  const origin=((cell&1)*size+(cell>>1)*size*edge);
  const x1=Math.max(9,Math.floor(x-reach)),x2=Math.min(size-9,x+reach);
  const y1=Math.max(9,Math.floor(y-reach)),y2=Math.min(size-9,y+reach);
  for(let j=y1;j<y2;j++) for(let i=x1;i<x2;i++){
    const a=((i-x)*co+(j-y)*si)/width+.5,b=((j-y)*co-(i-x)*si)/length+1;
    if(a<0||a>=1||b<0||b>=1) continue;
    const q=4*((u+Math.floor(a*w))+(v+Math.floor(b*h))*1024),t=4*(origin+j*edge+i);
    if(pixels[q+3]<100)continue;
    for(let k=0;k<3;k++)out[t+k]=Math.min(255,pixels[q+k]*gain);
    out[t+3]=255;
  }
}
function branch(x,y,a,len,level,evergreen) {
  const dx=Math.sin(a),dy=-Math.cos(a);
  const radius=level*1.9+.65, shade=rand()*.3+.68;
  for(let n=0;n<len;n+=1.6) {
    const cx=Math.round(x+n*dx),cy=Math.round(y+n*dy);
    const r=Math.round(radius*(1.-.57*n/len));
    for(let i=cx-r;i<=cx+r;i++)for(let j=cy-r;j<=cy+r;j++) {
      if(i<10||i>=size-10||j<10||j>=size-10)continue;
      const t=4*((cell&1)*size+(cell>>1)*size*edge+j*edge+i);
      out[t]=91*shade;out[t+1]=70*shade;out[t+2]=45*shade;out[t+3]=255;
    }
  }
  const count=individual?(level>0?(level===2?8:4):(evergreen?3:4)):
    level>0?(evergreen&&level===2?11:6):(evergreen?7:9);
  for(let k=0;k<count;k++) {
    const ratio=(k+.4+rand()*.5)/count, tilt=(.22+.85*rand())*(k%2?1:-1);
    const px=x+dx*len*ratio,py=y+dy*len*ratio;
    if(level>0) {
      const scale=evergreen&&level===2?(.31+rand()*.24)*(1.-.69*ratio):(.33+rand()*.31);
      branch(px,py,a+tilt*(evergreen?1.29:.92),len*scale,level-1,evergreen);
    } else {
      const l=(individual?(evergreen?112:105):(evergreen?102:57))*(.68+rand()*.66);
      stamp((evergreen?twigs:leaves)[Math.floor(rand()*3)],px,py,a+tilt*1.4,l*(evergreen?.94:.71),l,
        (individual?.89+rand()*.88:.54+rand()*.92)*(.81+.29*(1-py/size)));
    }
  }
}
for(cell=0;cell<3;cell++){
  const evergreen=cell===1;
  // Keep the outer sprigs inside the atlas. Individual leaves should
  // silhouette at the edge instead of forming a hard square border.
  if (evergreen) {
    branch(512,1005,-.13,772,2,true);
    branch(512,1005,.29,637,2,true);
  } else {
    for(let n=0;n<3;n++)branch(512,990,(n-1)*.35+(rand()-.5)*.19,380+rand()*96,2,false);
  }
}
// A tuft has a narrow common base. Thin tips, sparse seed heads and bent
// stems avoid the cut vertical edge of a rectangular patch of turf.
cell=3;
let grass='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">';
for(let j=0;j<268;j++){
  const x=230+rand()*550,y=967+rand()*42;
  const bend=(x-512)*.46+(rand()-.5)*194;
  const height=105+rand()*(362-Math.abs(bend)*.48);
  const w=1.15+rand()*4.38;
  const gold=rand()>.76;
  const gain=.37+rand()*.84;
  const color=(strength)=>[gold?175:108,gold?152:139,gold?83:67].map(c=>~~(c*gain*strength)).join(',');
  const bx=x+bend*.25,by=y-height*.68;
  grass+='<path fill="rgb('+color(1)+')" d="M'+(x-w)+' '+y+' Q'+(bx-w)+' '+by+' '+(x+bend)+' '+(y-height)+
    ' Q'+(bx+w*.82)+' '+by+' '+(x+w)+' '+y+' Z"/>';
  if(gold&&rand()>.42){
    const tip=x+bend;
    grass+='<path stroke="rgb('+color(1.2)+')" stroke-width="3.5" fill="none" d="M'+(x-w)+' '+y+' Q'+bx+' '+by+' '+tip+' '+(y-height)+'"/>';
    for(let k=1;k<=8;k++){
      grass+='<ellipse fill="rgb('+color(1.15)+')" cx="'+(tip+bend*k*.018+(k%2?3:-3))+'" cy="'+(y-height-k*4.8)+'" rx="2.2" ry="4.6"/>';
    }
  }
}
const turf=await sharp(Buffer.from(grass+'</svg>')).ensureAlpha().raw().toBuffer();
for(let j=0;j<size;j++)turf.copy(out,4*((size+j)*edge+size),4*j*size,4*(j+1)*size);
await sharp(out,{raw:{width:edge,height:edge,channels:4}}).resize(1536,1536).webp({quality:93,alphaQuality:94,effort:4})
  .toFile(path.join(root,'public/textures/canopy-color.webp'));

// More open, larger individual sprays for the close 3D branches.
// The bottom right cell contains a second, narrower conifer tip.
out.fill(0);individual=true;
for(cell=0;cell<4;cell++){
  if(cell===1 || cell===3){
    branch(517,985,cell===1?-.048:.1,817,2,true);
  }else{
    branch(515,970,cell===2?-.095:.06,718,2,false);
  }
}
await sharp(out,{raw:{width:edge,height:edge,channels:4}}).resize(1536,1536).webp({quality:93,alphaQuality:93,effort:4})
  .toFile(path.join(root,'public/textures/sprigs-color.webp'));
