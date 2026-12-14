// Offline two-bounce irradiance. The three channels use the same sun
// positions as the viewer. Traversal, sampling and blur are shared at
// room and street scales. All distances in the input GLBs are metres.
import { NodeIO } from '@gltf-transform/core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const lights=JSON.parse(readFileSync(path.join(root,'assets/source/sun.json'),'utf8'));

export async function transport({name,files,origin,dims,resolution,
  include=()=>true,reflectance,samples,sampling=2.4,blur=3}){
  const [width,height,depth]=dims;
  const stride=[1,width,width*height],cells=width*height*depth;
  const occupied=new Float32Array(cells);
  const io=new NodeIO();
  for(const filename of files){
    const doc=await io.read(path.join(root,'assets/source/exports',filename));
    const parts=doc.getRoot().listNodes().filter(n=>n.getMesh()&&include(n));
    if(!parts.length)throw Error('No light transport geometry in '+filename);
    for(const part of parts){
      const m=part.getWorldMatrix();
      for(const primitive of part.getMesh().listPrimitives()){
        const key=primitive.getMaterial().getName().slice(3);
        const albedo=reflectance(key);
        if(!albedo)continue;
        const pos=primitive.getAttribute('POSITION').getArray(),index=primitive.getIndices().getArray();
        const v=new Float32Array(pos.length);
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i],y=pos[i+1],z=pos[i+2];
          for(let axis=0;axis<3;axis++)
            v[i+axis]=(m[axis]*x+m[4+axis]*y+m[8+axis]*z+m[12+axis]-origin[axis])*resolution;
        }
        for(let k=0;k<index.length;k+=3){
          const a=3*index[k],b=3*index[k+1],c=3*index[k+2];
          const x=v[a],y=v[a+1],z=v[a+2];
          const dx=v[b]-x,dy=v[b+1]-y,dz=v[b+2]-z;
          const ex=v[c]-x,ey=v[c+1]-y,ez=v[c+2]-z;
          if(Math.max(y,y+dy,y+ey)<0||Math.min(y,y+dy,y+ey)>=height||
             Math.max(x,x+dx,x+ex)<0||Math.min(x,x+dx,x+ex)>=width||
             Math.max(z,z+dz,z+ez)<0||Math.min(z,z+dz,z+ez)>=depth)continue;
          // Sample the longer edges at less than half a cell. This closes
          // sloped ceilings without sealing lancets or the open inner doors.
          const n=Math.ceil(Math.max(Math.hypot(dx,dy,dz),Math.hypot(ex,ey,ez))*sampling)||1;
          for(let j=0;j<=n;j++)for(let i=0;i<=n-j;i++){
            const u=Math.floor(x+(dx*i+ex*j)/n);
            const w=Math.floor(y+(dy*i+ey*j)/n);
            const t=Math.floor(z+(dz*i+ez*j)/n);
            if(u>=0&&u<width&&w>=0&&w<height&&t>=0&&t<depth)occupied[u+width*(w+height*t)]=albedo;
          }
        }
      }
    }
  }

  const triple=()=>[new Float32Array(cells),new Float32Array(cells),new Float32Array(cells)];
  const solar=triple(),incident=triple(),transfer=triple();
  const sun=[lights.morning,lights.daylight,lights.evening].map(([a,h])=>{
    h*=Math.PI/180;a*=Math.PI/180;
    return [Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];
  });

  // Sweep the volume once from the incident hemisphere. In the dominant
  // direction every layer has exactly one previously visited neighbour.
  // Fractional transverse steps carry across slices without angle drift.
  function sweep(direction,which,bounce,samples){
    let axis=0;
    for(let t=1;t<3;t++)if(Math.abs(direction[t])>Math.abs(direction[axis]))axis=t;
    const a=axis===0?1:0,b=3-a-axis;
    const [n,cols,rows]=[dims[axis],dims[a],dims[b]];
    const du=stride[a],dv=stride[b],dw=stride[axis];
    const sign=Math.sign(direction[axis]),inv=1/Math.abs(direction[axis]);
    const tx=direction[a]*inv,ty=direction[b]*inv;
    const phase=which<0?.5+direction[1]*.37:.5;
    const [r,g,q]=transfer,[red,green,blue]=incident;
    const [am,noon,pm]=solar;
    const outside=Math.max(.16,Math.min(1.3,.65+direction[1]*1.03));
    // A cosine-weighted contribution of the struck face approximates the
    // first solar bounce. Check sunlight at the adjacent air cell to avoid
    // light leaking through a wall from its sunlit outside face.
    const cos=sun.map(s=>Math.max(.03,-s[axis]*sign)*.8+.045);
    const diffuse=bounce===1?1:0;
    const invSamples=1/samples;
    let ux=phase,vy=phase;
    for(let k=0;k<n;k++){
      const start=dw*(sign>0?n-1-k:k);
      const sx=Math.floor(ux+tx),sy=Math.floor(vy+ty);
      ux+=tx-sx;vy+=ty-sy;
      const offset=dw*sign+sx*du+sy*dv;
      for(let j=0;j<rows;j++){
        let i=start+j*dv;
        const row=k>0&&j+sy>=0&&j+sy<rows;
        for(let t=0;t<cols;t++,i+=du){
          if(occupied[i])continue;
          const from=i+offset;
          const edge=!row||t+sx<0||t+sx>=cols;
          if(which>=0){
            solar[which][i]=edge?1:solar[which][from];
            continue;
          }
          if(edge){
            r[i]=g[i]=q[i]=bounce?0:outside;
          }else if(occupied[from]){
            const albedo=occupied[from];
            if(diffuse){
              r[i]=albedo*red[i];g[i]=albedo*green[i];q[i]=albedo*blue[i];
            }else{
              r[i]=albedo*am[i]*cos[0]*4.5;
              g[i]=albedo*noon[i]*cos[1]*5.5;
              q[i]=albedo*pm[i]*cos[2]*4.9;
            }
          }else{
            r[i]=r[from];g[i]=g[from];q[i]=q[from];
          }
          result[0][i]+=r[i]*invSamples;
          result[1][i]+=g[i]*invSamples;
          result[2][i]+=q[i]*invSamples;
        }
      }
    }
  }
  const result=triple();
  sun.forEach((d,k)=>sweep(d,k,0,1));
  for(const [bounce,count] of samples.entries()){
    for(let i=0;i<count;i++){
      const y=1-2*(i+.5)/count,h=Math.sqrt(1-y*y),a=i*2.39996323;
      sweep([h*Math.cos(a),y,h*Math.sin(a)],-1,bounce,count);
    }
    for(let k=0;k<3;k++){
      for(let j=0;j<cells;j++)incident[k][j]+=result[k][j];
      result[k].fill(0);
    }
    console.log(name,'light transport',bounce+1);
  }

  // Diffuse across adjacent air cells, including a little into the stone
  // to support texture interpolation on bevels. Geometry still blocks rays.
  for(let pass=0;pass<blur;pass++){
    for(let k=0;k<3;k++){
      const src=incident[k],out=result[k];
      // Clamp each axis at the edge. Reading the next row or slice would
      // carry light from the east door to the opposite wall.
      for(let z=0,i=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++,i++){
        const mid=src[i],plane=stride[2];
        const vx=(x?src[i-1]:mid)+(x+1<width?src[i+1]:mid);
        const vy=(y?src[i-width]:mid)+(y+1<height?src[i+width]:mid);
        const vz=(z?src[i-plane]:mid)+(z+1<depth?src[i+plane]:mid);
        out[i]=(3*mid+vx+vy+vz)/9;
      }
      src.set(out);
    }
  }
  return incident;
}
