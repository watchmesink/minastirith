// Tall narrow windbreaks of the townlands. Lower branches sweep out and
// bend upwards. The forked tips carry successively shorter needle sprays.
// All three levels are baked from these same stems, never a camera billboard.
export function cypress(variant,batch,emit,sections) {
  let seed=417+variant*271;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const wood=batch(),stem=batch(),leaves=batch();
  const height=[10.92,11.77,10.48][variant];
  const waist=[1.31,1.08,1.49][variant];
  const foot=[.83,1.13,.64][variant];
  function axis(y) {
    const t=y/height;
    return [t*(.14*Math.sin(3*t+variant)+.078*variant),y,.15*t*Math.cos(4*t)];
  }
  function limb(g,base,end,r,s,n) {
    const start=g.p.length/3;
    for(let k=0;k<=n;k++){
      const a=k*2*Math.PI/n,x=Math.cos(a),z=Math.sin(a);
      for(const [p,d] of [[base,r],[end,s]]){
        g.p.push(p[0]+d*x,p[1],p[2]+d*z);
        g.n.push(x,.034,z);
        g.uv.push(k/n,p[1]*.911);g.col.push(.78,.75,.689);
      }
      if(k<n){
        const i=start+k*2;
        g.idx.push(i,i+1,i+2,i+2,i+1,i+3);
      }
    }
  }
  for(let j=0;j<10;j++){
    const lo=j/10,hi=(j+1)/10;
    const r=.184*(1-lo),s=.184*(1-hi);
    for(const g of [wood,stem])
      limb(g,axis(j?lo*height:-.41),axis(hi*height),j?r:.263,Math.max(.005,s),g===wood?9:4);
  }
  function spray([x,y,z],theta,rise,reach,w,light){
    const cx=Math.cos(theta),cz=Math.sin(theta);
    const off=leaves.p.length/3;
    const v=rand()<.5?.006:.506;
    for(let j=0;j<2;j++)for(let k=-1;k<=1;k++){
      const d=reach*j-.31*Math.abs(k)*w,side=k*w*(1-.136*j);
      leaves.p.push(x+d*cx-side*cz,y+j*rise-.07*Math.abs(k),z+d*cz+side*cx);
      leaves.n.push(.657*cx-k*.42*cz,.62,.657*cz+k*.42*cx);
      leaves.uv.push(.75+.244*k,v+.488*j);
      const m=light*(j?.96:.56);
      leaves.col.push(.762*m,.917*m,.69*m);
    }
    for(let i=off;i<off+2;i++)leaves.idx.push(i,i+1,i+3,i+3,i+1,i+4);
  }
  for(let j=0;j<168;j++){
    const t=(j+.85*rand())/169;
    const y=foot+t*(height-foot-.52);
    const a=j*2.39996+.24*rand(),r=waist*(.83+.21*rand())*
      Math.pow(Math.sin(Math.PI*(.168+t*.814)),.39+.043*variant)*(1.-.36*t);
    const [x,,z]=axis(y), length=(.97+.61*rand())*(1.-.23*t);
    const branch=s=>{
      const dx=r*Math.sqrt(s);
      return [x+Math.cos(a)*dx,y+length*s,z+Math.sin(a)*dx];
    };
    const root=axis(y-.27),crotch=branch(.315),tip=branch(.87);
    limb(wood,root,crotch,.046,.03,5);
    limb(wood,crotch,tip,.031,.011,4);
    for(let k=0;k<4;k++){
      const position=branch(.129+.225*k);
      const size=(.62+.31*rand())*(1-.46*t*t);
      const value=(.72+.48*rand())*(.79+t*.35);
      for(const side of [-1,1]){
        const theta=a+side*(.32+.98*rand());
        spray(position,theta,size*(.951+.49*rand()),size*(.32+.22*rand()),size*.51,value);
      }
    }
  }
  const key='cypress_'+variant;
  emit(key+'_wood','bark',key,wood);
  emit(key+'_stem','bark',key,stem);
  emit(key+'_sprays','bough',key,leaves);
  sections(key,leaves,wood,batch,emit);
}
