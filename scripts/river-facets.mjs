// Fraction of the visible slope distribution that reflects a sky above
// the local horizon. The normal is +Z here. The table is shared by the
// fully modelled river and the continuation beyond the loaded terrain.
const {min,max,sqrt,cos,sin,PI}=Math;
const ior=1.333;
function fresnel(c){
  const t=sqrt(1-(1-c*c)/(ior*ior));
  const s=(c-ior*t)/(c+ior*t),p=(ior*c-t)/(ior*c+t);
  return .5*(s*s+p*p);
}

export function facets({thresholds,views,roughness,alphaMin,alphaMax,samples}){
  // Stratified, equal-area disk samples. Project the disk onto the
  // stretched visible hemisphere of the Smith GGX distribution.
  const px=new Float64Array(samples),py=new Float64Array(samples);
  for(let j=0;j<samples;j++){
    const r=sqrt((j+.5)/samples),t=2*PI*j*.6180339887498948;
    px[j]=r*cos(t);py[j]=r*sin(t);
  }
  const pixels=Buffer.alloc(views*roughness*thresholds*3);
  const energy=new Float64Array(thresholds),moment=new Float64Array(thresholds);
  const encode=x=>Math.round(255*sqrt(max(0,min(1,x))));
  for(let i=0;i<roughness;i++){
    const alpha=alphaMin+(alphaMax-alphaMin)*i/(roughness-1);
    for(let k=0;k<views;k++){
      const vz=max(.00001,(k/(views-1))**2),vx=sqrt(1-vz*vz);
      const g=sqrt(vz*vz+alpha*alpha*vx*vx);
      const sx=alpha*vx/g,sz=vz/g,shift=.5+.5*sz;
      const lambdaV=1+.5*(g/vz-1);
      energy.fill(0);moment.fill(0);
      for(let j=0;j<samples;j++){
        const x=px[j],y=(1-shift)*sqrt(1-x*x)+shift*py[j];
        const z=sqrt(max(0,1-x*x-y*y));
        // Tangent axes of the stretched view are +Y and (-sz,0,sx).
        const a=alpha*(z*sx-y*sz),b=alpha*x,c=max(0,z*sz+y*sx);
        const inv=1/sqrt(a*a+b*b+c*c);
        const vh=max(0,min(1,(vx*a+vz*c)*inv)),lz=2*vh*c*inv-vz;
        if(lz<=0)continue;
        // The sampling density includes visibility towards the camera.
        // Only the conditional masking term remains for the sky ray.
        const lambdaL=.5*(sqrt(1+alpha*alpha*(1/(lz*lz)-1))-1);
        const w=fresnel(vh)*lambdaV/(lambdaV+lambdaL)/samples;
        const band=min(thresholds-1,Math.floor(sqrt(lz)*(thresholds-1)));
        energy[band]+=w;moment[band]+=lz*w;
      }
      for(let n=thresholds-2;n>=0;n--){
        energy[n]+=energy[n+1];moment[n]+=moment[n+1];
      }
      for(let n=0;n<thresholds;n++){
        const offset=3*((i*views+k)*thresholds+n);
        pixels[offset]=encode(energy[n]);
        pixels[offset+1]=encode(moment[n]);
        pixels[offset+2]=encode(energy[0]);
      }
    }
  }
  return pixels;
}
