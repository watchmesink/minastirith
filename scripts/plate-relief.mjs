// Orthographic survey plates. Screen X and Y are pixels. Depth and
// clipping planes use metres, with positive depth towards the viewer.
import sharp from 'sharp';

export function projection(span,rise,scale){
  const width=Math.round(span*scale),height=Math.round(rise*scale);
  return {width,height,scale,depth:new Float32Array(width*height).fill(-Infinity),
    colour:new Uint8Array(width*height*3)};
}

export function triangle(screen,x,y,z,b,d,w,c,e,t,rgb,near,far){
  const {width,scale}=screen;
  const lo=Math.max(0,Math.ceil(Math.min(x,b,c)-.5)),hi=Math.min(width-1,Math.floor(Math.max(x,b,c)-.5));
  const first=Math.max(0,Math.ceil(Math.min(y,d,e)-.5)),end=Math.min(screen.height-1,Math.floor(Math.max(y,d,e)-.5));
  if(lo>hi||first>end)return;
  const ux=b-x,uy=d-y,vx=c-x,vy=e-y,det=ux*vy-uy*vx;
  if(Math.abs(det)<.00001)return;
  const dzdx=scale*((w-z)*vy-(t-z)*uy)/det,dzdy=scale*((t-z)*ux-(w-z)*vx)/det;
  const light=(.711+.42*dzdx+.57*dzdy)/Math.hypot(dzdx,dzdy,1);
  const k=.688+.41*Math.max(0,light);
  const {depth,colour}=screen;
  for(let i=first;i<=end;i++){
    const dy=i+.5-y;
    for(let j=lo;j<=hi;j++){
      const dx=j+.5-x;
      const u=(dx*vy-dy*vx)/det,v=(dy*ux-dx*uy)/det;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const m=i*width+j,q=z+u*(w-z)+v*(t-z);
      if(q<near||q>far||depth[m]>=q)continue;
      depth[m]=q;
      for(let channel=0;channel<3;channel++)colour[m*3+channel]=Math.min(255,Math.round(rgb[channel]*k));
    }
  }
}

export function relief({colour,depth,width,height,scale}){
  // Darken the foot of a projecting course, and ink its outer arris.
  // Distances refer to the unshaded depth buffer in metres.
  const data=Buffer.alloc(width*height*3);
  for(let v=0;v<height;v++)for(let u=0;u<width;u++){
    const i=v*width+u,h=depth[i];
    if(!Number.isFinite(h)){
      data.set([242,241,233],3*i);
      continue;
    }
    let shadow=0;
    for(const n of [1,3,7,15,34,67]){
      const a=u>=n?depth[i-n]:h,b=v>=n?depth[i-n*width]:h;
      const r=n/scale;
      const lower=Math.min(a,b)<h-.16-r;
      const higher=Math.max(a,b)>h+.025+r*.35;
      shadow+=higher?1:lower&&n===1?2:0;
    }
    for(let j=0;j<3;j++){
      const channel=colour[3*i+j]*(1-.075*shadow);
      data[3*i+j]=Math.round(channel);
    }
  }
  return sharp(data,{raw:{width,height,channels:3}}).png().toBuffer();
}
