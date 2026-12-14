// Analytic capillary and gravity waves in metres. Band-limit each slope
// against its projected footprint before adding the next shorter swell.
vec2 wave(vec2 pos,vec2 direction,float k,float rate,float magnitude,float phase){
  float t=dot(pos,direction)*k-rate*flowTime+phase;
  return direction*(magnitude*cos(t)*(1.-smoothstep(.93,3.7,fwidth(t))));
}
vec2 riverGradient(vec2 pos){
  vec2 drift=vec2(.18,1.)*flowTime;
  vec2 p=pos-drift;
  vec2 slope=wave(p,vec2(.93,.37),.28,1.6,.013,0.)
      +wave(p,vec2(-.21,.98),.79,2.72,.018,3.18)
      +wave(p,vec2(.76,.65),2.7,4.92,.031,2.27)
      +wave(p,vec2(-.43,.9),6.83,7.94,.032,4.86)
      +wave(p,vec2(.27,.96),18.7,13.26,.025,.37)
      +wave(p,vec2(-.82,.57),34.12,18.1,.021,1.96);
  // Long gusts interrupt coherent wavefronts even in an aerial view.
  vec2 gust=texture2D(normalMap,(p+drift*.52)/137.).xy-.5;
  vec2 chops=texture2D(normalMap,p*.083+gust*.13).xy+
             texture2D(normalMap,vec2(-p.y,p.x)*.26+flowTime*.13).xy-1.;
  return slope*(.73+.45*sin(p.x*.065+p.y*.23))+.43*chops+.17*gust;
}

// Keep the boiling water in the support's frame. Different phases and
// lengths for the two shear layers, with vorticity advected downstream.
float braidHash(vec2 cell){
  vec3 h=fract(cell.xyx*vec3(.1031,.1059,.0973));
  h+=dot(h,h.yzx+31.71);
  return fract((h.x+h.y)*h.z);
}
float braid(vec2 u){
  vec2 a=floor(u),s=fract(u);
  s*=s*(3.-2.*s);
  return mix(mix(braidHash(a),braidHash(a+vec2(1.,0.)),s.x),
             mix(braidHash(a+vec2(0.,1.)),braidHash(a+1.),s.x),s.y);
}
vec2 underBridge(vec2 pos,inout float foam){
  vec2 p=pos-bridgeCentre;
  if(abs(p.x)>192.||p.y< -22.||p.y>68.)return vec2(0.);
  vec3 axis=abutment(p);
  float x=axis.x;
  float width=axis.z;
  float y=p.y-axis.y;
  float train=max(0.,y);
  float along=p.y-flowTime*1.71;
  float phase=(p.x-x)*.593;
  vec2 uv=vec2(x+phase,along);
  vec2 flow=texture2D(normalMap,uv*vec2(.17,.076)).rg-.5;
  float wavelet=braid(uv*vec2(.39,.18))-.5;
  float side=sin(along*.55+phase+1.81*wavelet);
  vec2 eddy=vec2(wavelet,.37*side+braid(uv*.37+73.6)-.5);
  vec2 shear=uv+eddy.yx*.89+flow*.72;
  float whirl=braid(shear*vec2(1.71,.88));
  float chop=braid(shear*vec2(6.17,3.34));
  float distanceToNose=length(vec2(x,max(0.,abs(p.y)-axis.y)))-width;
  float bow=exp(-max(0.,distanceToNose+.54*eddy.x+.48*whirl-.31)*1.48);
  float wick=smoothstep(-2.,width+.63,y)*exp(-train*(.14+.036*cos(phase)));
  float bend=smoothstep(0.,5.,train);
  float d=abs(x+.86*eddy.y*bend)-width+1.02*bend+.82*wavelet+.79*whirl-.46;
  float branch=exp(-abs(d)*1.24/(.83+.094*train))*(1.-smoothstep(6.3,9.,abs(x)));
  float lee=wick*(.43*(1.-smoothstep(1.6,4.84,abs(x)))+.83*branch);
  float line=distanceToNose*7.-3.9*flowTime+1.89*eddy.x;
  float crests=.5+.5*cos(line)*(1.-smoothstep(.52,3.62,fwidth(line)));
  float head=1.-smoothstep(-axis.y-.04,-axis.y+3.,p.y);
  float spindrift=.52*whirl+.32*chop+.33*wavelet+.13+.97*flow.y;
  float foaminess=smoothstep(.49,.78,spindrift);
  float scum=bow*(.47+.53*head)*(.33+.73*crests)+lee*(.88+wavelet);
  float opacity=1.-smoothstep(291.,864.,length(vViewPosition));
  foam+=opacity*scum*(.024+.373*foaminess);
  vec2 n=normalize(vec2(x,min(-.001,p.y+axis.y)));
  return opacity*((bow*.61+lee*.76)*(flow+.23*eddy+vec2(whirl,chop)*.31-.155)
               +.16*bow*head*crests*n);
}

vec2 returningDrop(vec2 delta,float tip,float shift,float period){
  float r=max(.0001,length(delta));
  float t=mod(flowTime+shift-sqrt(tip/4.905),period);
  float width=r-t*.73;
  float strength=(1.-smoothstep(.013,.149,abs(width)))*exp(-3.61*t);
  return (delta/r)*cos(65.*width)*strength*.141*(1.-smoothstep(.027,.083,fwidth(r)));
}

vec2 basinGradient(vec3 point,out float splash){
  // The pail drains slowly into the third-circle well. Quiet water
  // retains a much sharper image of the coping than the two fountains.
  if(abs(point.y-71.97)<.04||point.x>1000.){
    bool well=point.x<1000.;
    vec2 d=point.xz-(well?vec2(162.79095,121.205):vec2(1111.,-16.8));
    splash=0.;
    vec2 wind=wave(d,vec2(.67,.742),21.37,3.2,.007,0.);
    if(well)return wind+.326*returningDrop(d,.503,.091,2.713);
    return wind+wave(d,vec2(.95,-.312),12.32,3.87,.012,1.29);
  }
  bool upper=point.y>100.;
  vec2 p=point.xz-(upper?vec2(42.,0.):vec2(281.,-5.3));
  float count=upper?16.:6.;
  float theta=atan(p.y,p.x);
  float angle=floor(theta*count*.15915494+.5);
  vec2 noise=texture2D(normalMap,p*.83+flowTime*vec2(.036,-.16)).rg-.5;
  float height=upper?213.98:.916;
  float level=1.-smoothstep(.02,.38,abs(point.y-height));
  vec2 wake=vec2(0.);
  splash=0.;
  // Waves from adjacent spouts overlap. Vary the launch phase using
  // the direction, continuous on both sides of the azimuth seam.
  for(int j=-1;j<=1;j++){
    float a=(angle+float(j))*6.2831853/count;
    vec2 axis=vec2(cos(a),sin(a));
    float seed=sin(a*5.+.83)*.56+cos(a*4.+1.3)*.24+axis.y*.156;
    vec2 impact=(upper?1.96+.08*sin(a*3.):1.15)*axis;
    vec2 d=p-impact+.071*noise;
    float r=length(d);
    float phase=r*(37.+seed*8.)-flowTime*(18.13+2.76*seed)+seed*13.7;
    float echo=sin(24.53*r-14.681*flowTime+4.26*axis.x);
    float strength=level*exp(-r*2.769)*(1.-smoothstep(.85,1.34,r));
    float launch=.61+.235*sin(seed*13.+flowTime*4.3)+.129*echo;
    float slope=(.093*cos(phase)+.046*echo)*launch;
    wake+=d/max(.001,r)*strength*slope*(1.-smoothstep(2.3,5.,fwidth(phase)));
    splash+=strength*exp(-4.1*r)*smoothstep(.28,.77,noise.x*1.941+.452+.335*sin(phase*3.8));
  }
  if(upper&&abs(point.y-213.98)<.04){
    wake+=returningDrop(p-vec2(-.8,1.38),2.36,.604,1.817);
    wake+=returningDrop(p-vec2(-.34,-1.74),2.29,1.239,2.224);
  }
  return wake+.19*noise+wave(p,vec2(.71,.7),11.,4.12,.021,1.23);
}
