// Two orthogonal sections through the White Tower. By default, look
// east with north on the left. With --west, look north across the
// mountain shoulder. A line on the drawing has the same scale
// vertically and horizontally. No perspective or vertical exaggeration.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { drawCity } from './atlas-meshes.mjs';

const get=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const {levels,revision,terrain}=await get('public/scene-manifest.json');
const {citadel}=await get('docs/validation/plan-'+revision+'.json');
const [xTower,zTower]=citadel.stations.tower;
assert.equal(zTower,0);
const west=process.argv.includes('--west');
const axis=west?zTower:xTower;
const [scale,left,right,top]=west?[5,-524,358,344]:[8,-336,336,312];
const far=60,width=(right-left)*scale,height=(top+12)*scale,count=width*height;
const depth=new Float32Array(count).fill(Infinity);
const marks=new Uint8Array(count);
const houses=new Uint8Array(count);
const cut=new Uint8Array(count);
let pinnacle=-Infinity;
const bed=new Float32Array(width).fill(-Infinity);
const paving=new Float32Array(width).fill(-Infinity);
const contours=Array.from({length:width},()=>[]);

// The crest control is a ridge station before weathering. Survey the
// final summit separately, before clipping the mountain to the shoulder.
// Keep the search inside the two adjacent saddles along the spine.
const [east,southOfOrigin,elevation]=terrain.mindolluinPeak;
const crestRadius=350;
let summit;
function project(data,i,x,y,z){
  if(west&&y>(summit?.y??0)&&(x-east)**2+(z-southOfOrigin)**2<=crestRadius**2)
    summit={x,y,z};
  data[i]=((west?x:z)-left)*scale-.5;
  data[i+1]=(top-y)*scale-.5;
  data[i+2]=west?axis-z:x-axis;
}

// Where a vertical ray crosses the prow, pair its entries and exits
// above the buried foot. Leave road bores and the undercroft open.
// The terrain is an open sheet and supplies only a single upper bound.
function profile(s,t,u,v,pier,key){
  if(s>u){[s,u]=[u,s];[t,v]=[v,t];}
  for(let ix=Math.max(0,Math.ceil(s));ix<u&&ix<width;ix++){
    const h=top-(t+(v-t)*(ix-s)/(u-s)+.5)/scale;
    if(pier)contours[ix].push(h);
    else if(key==='terrain')bed[ix]=Math.max(bed[ix],h);
    else if(h<=citadel.court+.2)paving[ix]=Math.max(paving[ix],h);
  }
}

// Mark only triangle edges which actually cross the section plane.
// Small insets, tunnel shafts and door openings stay visible.
function trace(data,a,b,c,house,key,pier){
  let s,t;
  for(let edge=0;edge<3;edge++){
    const x=data[a+2],next=data[b+2];
    if((x<0)!==(next<0)){
      const l=x/(x-next);
      const u=data[a]+(data[b]-data[a])*l,v=data[a+1]+(data[b+1]-data[a+1])*l;
      if(s===undefined){s=u;t=v;}
      else{
        if(west&&(pier||key==='terrain'||key==='paving'))profile(s,t,u,v,pier,key);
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
function raster(p,i,j,k,tone,house,key,pier){
  if(key==='pearl')pinnacle=Math.max(pinnacle,top-(Math.min(p[i+1],p[j+1],p[k+1])+.5)/scale);
  const w=p[i+2],a=p[j+2],b=p[k+2];
  if(Math.max(w,a,b)<0||Math.min(w,a,b)>far)return;
  if(Math.min(w,a,b)<0)trace(p,i,j,k,house,key,pier);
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

await drawCity(project,raster,{mountain:west});
if(west){
  // The slot cut for the last climb is capped by a different mesh.
  const first=contours.findIndex(a=>a.length),last=contours.findLastIndex(a=>a.length);
  assert(first>=0&&last>first);
  for(let u=first;u<=last;u++){
    const spans=contours[u];
    if(spans.length%2===0){
      assert(paving[u]>levels[5].height+10,'Missing upper pavement at '+(left+(u+.5)/scale));
      spans.push(paving[u]);
    }
    spans.push(0);
  }
}

// Hatch the supporting hill up to each ring's street datum.
// The cut does not extrapolate underground storeys or geology.
const chords=levels.map(l=>({...l,half:Math.sqrt(l.radius*l.radius-axis*axis)}));
const image=Buffer.alloc(count*4);
const shade=new Float32Array(count).fill(Infinity);
const dirs=[1,-1,width,-width];
let high=-Infinity,north=Infinity,south=-Infinity,intersections=0;
for(let u=0;u<width;u++){
  const station=left+(u+.5)/scale;
  const ring=chords.findLast(l=>l.half>=Math.abs(station));
  const faces=contours[u].sort((a,b)=>a-b);
  assert.equal(faces.length%2,0,'Open outline in the rock at '+station);
  let base=ring?.height??0;
  if(west&&station<terrain.rathDinen.fenHollen[0]){
    assert(Number.isFinite(bed[u]),'Terrain gap at '+station);
    base=bed[u];
  }else if(faces.length)base=Math.min(base,levels[5].height);
  let face=faces.length;
  for(let v=0;v<height;v++){
    const h=top-(v+.5)/scale;
    while(face>0&&h<faces[face-1])face--;
    const i=u+v*width,d=depth[i],off=i*4;
    const onLine=cut[i]||cut[i-1]||cut[i-width];
    let r,g,b;
    if(cut[i]){
      high=Math.max(high,h);north=Math.min(north,station);south=Math.max(south,station);intersections++;
    }
    if(onLine&&h>=base-.2){
      [r,g,b]=onLine===2?[126,61,32]:[29,49,48];
    }else if(h<base||face%2){
      const hatch=((u+v)%14<2)?-.09:0;
      const f=h<0?.44:.331+hatch-.05*(west?face%2:ring.id%2);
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
if(!west)assert(high>=pinnacle&&high<pinnacle+4,'Check the height of the standard above the Tower');
assert(intersections>0&&north< -chords[0].half&&south>chords[0].half);
const figures={axis,top,left,scale,width,height,far,sectionPixels:intersections,pinnacle:+pinnacle.toFixed(4),
  limits:[north,south,high],court:citadel.court,summit:citadel.summit,
  rings:chords.map(({radius,height,half})=>[radius,height,+half.toFixed(3)])};
console.log('Section',width,height,west?'at z =':'at x =',axis,'m, pinnacle at',pinnacle,'m');
const plate=sharp(image,{raw:{width,height,channels:4}});
if(west){
  const {shoulderPlate}=await import('./shoulder-plate.mjs');
  assert(summit&&Math.hypot(summit.x-east,summit.z-southOfOrigin)<crestRadius*.9,
    'The mountain summit falls outside the survey area or on its edge');
  figures.mindolluin={control:{east,south:southOfOrigin,elevation},radius:crestRadius,
    crest:{east:+summit.x.toFixed(2),south:+summit.z.toFixed(2),elevation:+summit.y.toFixed(2)}};
  await shoulderPlate(plate,figures,citadel,terrain.rathDinen,bed,contours);
}else{
  await mkdir(out,{recursive:true});
  await plate.webp({quality:94,effort:5}).toFile(fileURLToPath(new URL('section.webp',out)));
}
await writeFile(new URL('../docs/validation/'+(west?'shoulder-':'section-')+revision+'.json',import.meta.url),
  JSON.stringify(figures,null,2)+'\n');
