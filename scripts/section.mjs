// A meridional section through the White Tower, looking east.
// North is on the left. A line on the drawing has the same scale
// vertically and horizontally. No perspective or vertical exaggeration.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { drawCity } from './atlas-meshes.mjs';

const get=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const {levels,revision}=await get('public/scene-manifest.json');
const {citadel}=await get('docs/validation/plan-'+revision+'.json');
const [axis,zTower]=citadel.stations.tower;
assert.equal(zTower,0);
const scale=8,left=-336,top=312,far=60;
const width=-left*2*scale,height=(top+12)*scale,count=width*height;
const depth=new Float32Array(count).fill(Infinity);
const marks=new Uint8Array(count);
const houses=new Uint8Array(count);
const cut=new Uint8Array(count);
let pinnacle=-Infinity;

function project(data,i,x,y,z){
  data[i]=(z-left)*scale-.5;
  data[i+1]=(top-y)*scale-.5;
  data[i+2]=x-axis;
}

// Mark only triangle edges which actually cross the section plane.
// Small insets, tunnel shafts and door openings stay visible.
function trace(data,a,b,c,house){
  let s,t;
  for(let edge=0;edge<3;edge++){
    const x=data[a+2],next=data[b+2];
    if((x<0)!==(next<0)){
      const l=x/(x-next);
      const u=data[a]+(data[b]-data[a])*l,v=data[a+1]+(data[b+1]-data[a+1])*l;
      if(s===undefined){s=u;t=v;}
      else{
        const steps=Math.max(1,Math.ceil(Math.max(Math.abs(u-s),Math.abs(v-t))));
        for(let n=0;n<=steps;n++){
          const ix=Math.round(s+(u-s)*n/steps),iy=Math.round(t+(v-t)*n/steps);
          if(ix>=0&&ix<width&&iy>=0&&iy<height)cut[iy*width+ix]=house?2:1;
        }
        return;
      }
    }
    const p=a;a=b;b=c;c=p;
  }
}

// Orthographic depth buffer of the first sixty metres behind the cut.
// The source GLB distinguishes a housing sector from a fixed landmark,
// even when the two share a material.
function raster(p,i,j,k,tone,house,key){
  if(key==='pearl')pinnacle=Math.max(pinnacle,top-(Math.min(p[i+1],p[j+1],p[k+1])+.5)/scale);
  const w=p[i+2],a=p[j+2],b=p[k+2];
  if(Math.max(w,a,b)<0||Math.min(w,a,b)>far)return;
  if(Math.min(w,a,b)<0)trace(p,i,j,k,house);
  const x=p[i],y=p[i+1],x1=p[j],y1=p[j+1],x2=p[k],y2=p[k+1];
  const lo=Math.max(0,Math.ceil(Math.min(x,x1,x2))),hi=Math.min(width-1,Math.floor(Math.max(x,x1,x2)));
  const first=Math.max(0,Math.ceil(Math.min(y,y1,y2))),last=Math.min(height-1,Math.floor(Math.max(y,y1,y2)));
  if(lo>hi||first>last)return;
  const ux=x1-x,uy=y1-y,uw=a-w,vx=x2-x,vy=y2-y,vw=b-w,area=ux*vy-uy*vx;
  if(Math.abs(area)<1e-6)return;
  const inv=1/area;
  const dx=(uw*vy-vw*uy)*scale*inv,dy=(ux*vw-vx*uw)*scale*inv;
  const light=(.63-.38*dx-.68*dy)/Math.hypot(dx,dy,1);
  const value=Math.min(255,tone*(.49+.7*Math.max(0,light)));
  for(let r=first;r<=last;r++)for(let c=lo;c<=hi;c++){
    const u=((c-x)*vy-(r-y)*vx)*inv;
    if(u< -1e-6||u>1.000001)continue;
    const v=(ux*(r-y)-uy*(c-x))*inv;
    if(v< -1e-6||u+v>1.000001)continue;
    const z=w+u*uw+v*vw,at=r*width+c;
    if(z>=0&&z<=far&&z<depth[at]){
      depth[at]=z;marks[at]=value;houses[at]=house?1:0;
    }
  }
}

await drawCity(project,raster);

// Hatch the supporting hill up to each ring's street datum.
// The cut does not extrapolate underground storeys or geology.
const chords=levels.map(l=>({...l,half:Math.sqrt(l.radius*l.radius-axis*axis)}));
const image=Buffer.alloc(count*4);
const shade=new Float32Array(count).fill(Infinity);
const dirs=[1,-1,width,-width];
let high=-Infinity,north=Infinity,south=-Infinity,intersections=0;
for(let u=0;u<width;u++){
  const z=left+(u+.5)/scale;
  const ring=chords.findLast(l=>l.half>=Math.abs(z));
  const base=ring?.height??0;
  for(let v=0;v<height;v++){
    const h=top-(v+.5)/scale;
    const i=u+v*width,d=depth[i],off=i*4;
    const onLine=cut[i]||cut[i-1]||cut[i-width];
    let r,g,b;
    if(cut[i]){
      high=Math.max(high,h);north=Math.min(north,z);south=Math.max(south,z);intersections++;
    }
    if(onLine&&h>=base-.2){
      [r,g,b]=onLine===2?[126,61,32]:[29,49,48];
    }else if(h<base){
      const hatch=((u+v)%14<2)?-.09:0;
      const f=h<0?.44:.331+hatch-.05*(ring.id%2);
      r=40+90*f;g=60+98*f;b=57+90*f;
    }else if(d!==Infinity){
      const cast=(shade[i-width-1]??Infinity)+1.5/scale;
      shade[i]=Math.min(d,cast);
      let occlusion=0,rim=0;
      for(const stride of dirs){
        if(depth[i+stride]>d+.33)rim++;
        if(depth[i+2*stride]<d-.37)occlusion+=.14;
        if(depth[i+9*stride]<d-1.2)occlusion+=.1;
      }
      let l=marks[i]/255*(cast<d-.06?.7:1)*(1-.64*occlusion)+.07*rim;
      l=Math.max(0,Math.min(1,l+.18*d/far));
      if(houses[i]){r=104+144*l;g=60+154*l;b=28+139*l;}
      else{r=44+190*l;g=62+164*l;b=58+151*l;}
    }else continue;
    image[off]=r;image[off+1]=g;image[off+2]=b;image[off+3]=255;
  }
}
const out=new URL('../docs/comparisons/'+revision+'/',import.meta.url);
assert.equal(chords.length,7);
assert(chords.every((l,i)=>l.half>0&&(!i||l.half<chords[i-1].half)));
assert(Math.abs(pinnacle-citadel.summit)<.001,'The measured tip and the survey height disagree');
assert(high>=pinnacle&&high<pinnacle+4,'Check the height of the standard above the Tower');
assert(intersections>0&&north< -chords[0].half&&south>chords[0].half);
const figures={axis,top,left,scale,width,height,far,sectionPixels:intersections,pinnacle:+pinnacle.toFixed(4),
  limits:[north,south,high],court:citadel.court,summit:citadel.summit,
  rings:chords.map(({radius,height,half})=>[radius,height,+half.toFixed(3)])};
console.log('Section',width,height,'at x =',axis,'m, pinnacle at',pinnacle,'m');
await mkdir(out,{recursive:true});
await sharp(image,{raw:{width,height,channels:4}}).webp({quality:94,effort:5}).toFile(fileURLToPath(new URL('section.webp',out)));
await writeFile(new URL('../docs/validation/section-'+revision+'.json',import.meta.url),
  JSON.stringify(figures,null,2)+'\n');
