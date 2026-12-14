// Project a world-space triangle mesh onto horizontal cell centres.
// Make one watertight height field from any number of surfaces.
export function rasterHeight(mesh,dem,w,h,cell,x0,z0){
  const src=mesh.getAttribute('POSITION').getArray(),tri=mesh.getIndices().getArray();
  const p=Float64Array.from(src,(v,i)=>i%3===1?v:(v-(i%3===0?x0:z0))/cell-.5);
  for(let i=0;i<tri.length;i+=3){
    const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2];
    const x=p[a],y=p[a+1],z=p[a+2],u=p[b],v=p[b+2],s=p[c],t=p[c+2];
    const d=(u-x)*(t-z)-(v-z)*(s-x);
    if(Math.abs(d)<1e-9)continue;
    const lo=Math.max(0,Math.ceil(Math.min(x,u,s))),hi=Math.min(w-1,Math.floor(Math.max(x,u,s)));
    const min=Math.max(0,Math.ceil(Math.min(z,v,t))),max=Math.min(h-1,Math.floor(Math.max(z,v,t)));
    for(let j=min;j<=max;j++)for(let k=lo;k<=hi;k++){
      const fu=((k-x)*(t-z)-(j-z)*(s-x))/d,fv=((j-z)*(u-x)-(k-x)*(v-z))/d;
      if(Math.min(fu,fv,1-fu-fv)<-1e-6)continue;
      const height=y+(p[b+1]-y)*fu+(p[c+1]-y)*fv;
      const idx=j*w+k;
      if(dem[idx]<height)dem[idx]=height;
    }
  }
}
