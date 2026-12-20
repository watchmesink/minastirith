// Orthographic in height and cylindrical around the vertical centre of
// the skull. Sample before voxelisation so the eyes and the mouth remain
// independent of the retopology. The seam is at the back of the head.
import sharp from 'sharp';
import path from 'node:path';
// One millimetre per pixel in height and across each orthographic crown.
// Each group of three cylindrical strips shares a row of polar caps
// and a row of face normals. Pack the groups side by side.
const across=768,rise=384,top=288,frontSize=256;
export function portraitStrip(position,uv,triangles,albedo,w,h,normals){
  function project(crown){
    const width=crown?across/3:across,height=crown?top:rise;
    const turn=new Float32Array(position.length);
    for(let k=0;k<position.length;k+=3){
      const x=position[k],y=position[k+1],z=position[k+2];
      if(crown){
        turn[k]=width*.5+1000*x-.5;
        turn[k+1]=128+1000*z-.5;
        turn[k+2]=y-1.534;
      }else{
        turn[k]=width*(.5+Math.atan2(x,z-.01)/(2*Math.PI))-.5;
        turn[k+1]=1000*(1.784-y)-.5;
        turn[k+2]=Math.hypot(x,z-.01);
      }
    }
    return raster(turn,uv,triangles,albedo,w,h,width,height,!crown);
  }
  // Keep the original normals at 1 mm spacing near the eyes and
  // mouth. Unlike a tangent map this stays independent of decimation.
  const plane=new Float32Array(position.length);
  for(let k=0;k<position.length;k+=3){
    plane[k]=127.5+position[k]*1000;
    plane[k+1]=1719.5-position[k+1]*1000;
    plane[k+2]=position[k+2]-.01;
  }
  const relief=raster(plane,uv,triangles,albedo,w,h,frontSize,frontSize,false,normals);
  return {sides:project(false),cap:project(true),relief};
}

function raster(turn,uv,triangles,albedo,w,h,width,height,wrap,normals){
  const pixels=Buffer.alloc(width*height*3);
  const front=new Float32Array(width*height);
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
    const y0=turn[a*3+1],y1=turn[b*3+1],y2=turn[c*3+1];
    const ymin=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));
    const ymax=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)));
    if(ymax<ymin)continue;
    const x0=turn[a*3];
    let x1=turn[b*3],x2=turn[c*3];
    if(wrap){
      x1+=width*Math.round((x0-x1)/width);
      x2+=width*Math.round((x0-x2)/width);
    }
    let xmin=Math.ceil(Math.min(x0,x1,x2)),xmax=Math.floor(Math.max(x0,x1,x2));
    if(!wrap){xmin=Math.max(xmin,0);xmax=Math.min(xmax,width-1);}
    const den=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
    if(Math.abs(den)<1e-6)continue;
    for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
      const v=((y2-y0)*(x-x0)-(x2-x0)*(y-y0))/den;
      const q=((x1-x0)*(y-y0)-(y1-y0)*(x-x0))/den;
      const u=1-v-q;
      if(Math.min(u,v,q)<-.00001)continue;
      const off=(x+width)%width+y*width;
      const r=u*turn[a*3+2]+v*turn[b*3+2]+q*turn[c*3+2];
      if(front[off]>=r)continue;
      front[off]=r;
      if(normals){
        // The entire sheet is decoded as sRGB. Store each signed
        // component in that transfer curve to get a linear vector back.
        const value=k=>u*normals[3*a+k]+v*normals[3*b+k]+q*normals[3*c+k];
        const length=Math.hypot(value(0),value(1),value(2));
        for(let k=0;k<3;k++){
          const d=length>1e-6?value(k)/length:Number(k===2);
          const n=Math.max(0,Math.min(1,d*.5+.5));
          pixels[3*off+k]=Math.round(255*(n<=.0031308?n*12.92:1.055*n**(1/2.4)-.055));
        }
        continue;
      }
      const s=Math.min(w-1.0001,Math.max(0,(u*uv[2*a]+v*uv[2*b]+q*uv[2*c])*w-.5));
      const t=Math.min(h-1.0001,Math.max(0,(u*uv[2*a+1]+v*uv[2*b+1]+q*uv[2*c+1])*h-.5));
      const ix=Math.floor(s),iy=Math.floor(t),fx=s-ix,fy=t-iy;
      for(let k=0;k<3;k++){
        const j=(ix+iy*w)*3+k;
        pixels[off*3+k]=Math.round((1-fy)*((1-fx)*albedo[j]+fx*albedo[j+3])+
          fy*((1-fx)*albedo[j+w*3]+fx*albedo[j+w*3+3]));
      }
    }
  }
  // Pad open boundaries at the neck and crown for mip filtering.
  const queue=new Int32Array(front.length);
  let present=0;
  for(let j=0;j<front.length;j++)if(front[j])queue[present++]=j;
  if(present<(wrap?.53:.30)*front.length)throw Error('Incomplete portrait coverage');
  for(let j=0;j<present;j++){
    const l=queue[j],x=l%width;
    for(const m of [l-width,l+width,x===0?(wrap?l+width-1:l):l-1,x===width-1?(wrap?l-width+1:l):l+1]){
      if(m<0||m>=front.length||front[m])continue;
      queue[present++]=m;front[m]=front[l];
      for(let k=0;k<3;k++)pixels[3*m+k]=pixels[3*l+k];
    }
  }
  return pixels;
}

export async function exportPortraits(root,rows){
  if(rows.length!==9)throw Error('Expected nine head studies');
  const raw={width:3*across,height:rise*3+top+frontSize,channels:3};
  function tiles(group,name,lines){
    const block=Buffer.alloc(across*lines*3);
    const line=frontSize*3;
    group.forEach((study,i)=>{
      for(let y=0;y<lines;y++)study[name].copy(block,(3*y+i)*line,y*line,(y+1)*line);
    });
    return block;
  }
  const pixels=Buffer.alloc(raw.width*raw.height*3);
  const stride=across*3;
  for(let bank=0;bank<3;bank++){
    const group=rows.slice(bank*3,bank*3+3);
    const page=Buffer.concat([...group.map(r=>r.sides),tiles(group,'cap',top),tiles(group,'relief',frontSize)]);
    for(let y=0;y<raw.height;y++)
      page.copy(pixels,(3*y+bank)*stride,y*stride,(y+1)*stride);
  }
  // Preserve all three channels at the same resolution. Chroma
  // subsampling rotates small normals at the lashes and nostrils.
  await sharp(pixels,{raw}).webp({lossless:true,effort:6})
    .toFile(path.join(root,'public/textures/portraits.webp'));
}
