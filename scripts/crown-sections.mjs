// Bake the near-detail boughs into orthogonal, fixed, world-space slices.
// Position comes from the same triangles at every LOD. No camera-facing
// cards, so the silhouette has depth from above and from the water.
import sharp from 'sharp';
import path from 'node:path';
import { target } from './polyhaven.mjs';

const species=7, N=248, pad=6, cols=14, rows=Math.ceil(species*27/cols);
const width=N*cols, height=N*rows;
const atlas=Buffer.alloc(width*height*4);
const source=await sharp(path.join(target,'sprigs-color.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const bounds=(p)=>{
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let k=0;k<p.length;k++){
    min[k%3]=Math.min(min[k%3],p[k]-.065);
    max[k%3]=Math.max(max[k%3],p[k]+.065);
  }
  return {min,max,span:max.map((t,i)=>t-min[i])};
};

// Project the actual UVs, not a screen capture of a shaded tree. Keep
// the per-leaf occlusion, so that the live sun can move over the canopy.
function raster(b,axes,box,first,layers,twig=false){
  const [h,v,d]=axes,{min,span}=box;
  const count=N-2*pad;
  const u=count/span[h],w=count/span[v],t=layers/span[d];
  const {p,idx,uv,col}=b;
  const {data,info}=source;
  const points=new Float32Array(p.length);
  for(let k=0;k<p.length;k+=3){
    points[k]=(p[k+h]-min[h])*u+pad;
    points[k+1]=N-pad-(p[k+v]-min[v])*w;
    points[k+2]=(p[k+d]-min[d])*t;
  }
  for(let k=0;k<idx.length;k+=3){
    const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
    const x=points[a],y=points[a+1],z=points[a+2];
    const rx=points[b]-x,ry=points[b+1]-y,rz=points[b+2]-z;
    const sx=points[c]-x,sy=points[c+1]-y,sz=points[c+2]-z;
    const det=rx*sy-sx*ry;
    if(Math.abs(det)<.0001)continue;
    const x0=Math.max(pad,Math.floor(Math.min(x,x+rx,x+sx)));
    const y0=Math.max(pad,Math.floor(Math.min(y,y+ry,y+sy)));
    const x1=Math.min(N-pad,Math.ceil(Math.max(x,x+rx,x+sx)));
    const y1=Math.min(N-pad,Math.ceil(Math.max(y,y+ry,y+sy)));
    const ta=2*idx[k],tb=2*idx[k+1],tc=2*idx[k+2];
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const f=((i+.5-x)*sy-(j+.5-y)*sx)/det;
      const g=((j+.5-y)*rx-(i+.5-x)*ry)/det;
      const e=1-f-g;
      if(e<0||f<0||g<0)continue;
      const band=Math.floor(z+rz*f+sz*g);
      if(band<0||band>=layers)continue;
      const cell=first+band;
      const out=4*((Math.floor(cell/cols)*N+j)*width+(cell%cols)*N+i);
      if(twig){
        if(atlas[out+3]!==0)continue;
        atlas[out]=82;atlas[out+1]=64;atlas[out+2]=45;atlas[out+3]=255;
      }else{
        const tx=Math.floor((uv[ta]*e+uv[tb]*f+uv[tc]*g)*info.width);
        const ty=Math.floor((1-uv[ta+1]*e-uv[tb+1]*f-uv[tc+1]*g)*info.height);
        const at=4*(ty*info.width+tx);
        if(data[at+3]<76)continue;
        for(let m=0;m<3;m++){
          const gain=col[a+m]*e+col[b+m]*f+col[c+m]*g;
          atlas[out+m]=clamp(data[at+m]*Math.sqrt(gain),0,255);
        }
        atlas[out+3]=255;
      }
    }
  }
}

function cut(out,axes,box,broad,first,layers){
  const [h,v,d]=axes,{min,span}=box;
  for(let l=0;l<layers;l++){
    const cell=first+l,x0=(cell%cols)*N,y0=Math.floor(cell/cols)*N;
    let u=N,w=0,z=N,t=0;
    for(let j=pad;j<N-pad;j++)for(let i=pad;i<N-pad;i++){
      if(!atlas[4*((y0+j)*width+x0+i)+3])continue;
      u=Math.min(i-2,u);w=Math.max(i+3,w);z=Math.min(j-2,z);t=Math.max(j+3,t);
    }
    if(w<=u||t<=z)continue;
    const n=layers>3?2:1;
    const base=out.p.length/3;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=u+(w-u)*i/n,y=z+(t-z)*j/n;
      const point=[0,0,0];
      point[h]=min[h]+(x-pad)/(N-2*pad)*span[h];
      point[v]=min[v]+(N-y-pad)/(N-2*pad)*span[v];
      point[d]=min[d]+(l+.5)/layers*span[d];
      out.p.push(...point);
      const normal=point.map((p,k)=>(p-min[k])/span[k]-.5);
      normal[1]+=.28;
      const size=Math.max(.001,Math.hypot(...normal));
      out.n.push(...normal.map(q=>q/size));
      out.uv.push((x0+x)/width,1-(y0+y)/height);
      const tone=.82+.17*(point[1]-min[1])/span[1];
      out.col.push(tone*(broad?.91:.68),tone*(broad?.95:.78),tone*(broad?.82:.79));
      if(i<n&&j<n){
        const a=base+j*(n+1)+i;
        out.idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);
      }
    }
  }
}

let index=0;
export function sections(part,leaves,trunk,make,emit){
  const broad=part==='broad',box=bounds(leaves.p);
  for(const [tier,layers] of [['middle',6],['far',3]]){
    const out=make();
    for(const axes of [[0,1,2],[2,1,0],[0,2,1]]){
      raster(leaves,axes,box,index,layers);
      raster(trunk,axes,box,index,layers,true);
      cut(out,axes,box,broad,index,layers);
      index+=layers;
    }
    emit(part+'_'+tier,'copse',part,out);
  }
}

export async function writeSections(){
  if(index!==species*27)throw Error('Incomplete foliage atlas');
  await sharp(atlas,{raw:{width,height,channels:4}}).webp({quality:88,alphaQuality:97,effort:5})
    .toFile(path.join(target,'copse-color.webp'));
}
