// The cylindrical scan and its orthographic crown are both in the
// bind pose. Gradients are in millimetres. Differentiate atan analytically
// so filtering across the back seam never samples an entire mip level.
varying vec4 complexion;
varying vec4 gaze;
varying vec3 faceX,faceY;
uniform sampler2D paint;

// Three adjacent banks share one sampler. Keep the local gradients in
// the same units as the page when mapping them to the complete sheet.
vec3 paintStudy(float bank,vec2 uv,vec2 dx,vec2 dy){
  const vec2 page=vec2(1./3.,1.);
  uv.x=bank+clamp(uv.x,.002,.998);
  return textureGrad(paint,uv*page,dx*page,dy*page).rgb;
}

// Interpolate four neighbouring samples in a patch of resting skin.
// The seed travels with the person, even while the eyelids and jaw move.
float stipple(vec2 p){
  vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 q=dot(floor(p),vec2(.1031,.3173))+vec4(0.,.1031,.3173,.4204);
  q=fract(q);
  q*=q+33.33;
  q=fract(q*(q+q));
  vec2 v=mix(q.xz,q.yw,f.x);
  return mix(v.x,v.y,f.y);
}

vec3 portrait(vec4 mark,vec3 axis,vec3 color,out vec4 detail,out vec4 reliefSample){
  const vec2 sheet=vec2(768.,1696.);
  int studyId=studyIndex(mark.w);
  float bank=float(studyId/3),row=float(studyId%3);
  vec2 r=mark.xz-vec2(0.,.01);
  float u=.5+atan(r.x,r.y)*.159154943;
  float h=clamp((1.784-mark.y)*1000.,9.,375.);
  vec3 px=dFdx(mark.xyz),py=dFdy(mark.xyz);
  vec2 azimuth=vec2(r.y,-r.x)*(.159154943/max(.00011,dot(r,r)));
  vec2 gx=vec2(dot(azimuth,px.xz),px.y*1000./sheet.y);
  vec2 gy=vec2(dot(azimuth,py.xz),py.y*1000./sheet.y);
  // Locations of the irises in each study. A small motion of
  // the gaze stops at the lid margin. The eyelid closes over it.
  vec3 eyes=features[studyId].xyz;
  vec2 delta=vec2(u*768.-(u<.5?eyes.x:eyes.y),h-eyes.z);
  float lid=max(0.,1.-delta.x*delta.x/382.);
  float close=complexion.w;
  float width=clamp(fwidth(h),.34,4.);
  float motion=close*(1.-smoothstep(1.,4.,width));
  float curved=4.8*lid-1.27;
  float line=mix(-5.36*lid-.83,curved,motion);
  float gap=delta.y-line;
  float cover=1.-smoothstep(-1.2*width,.7*width,gap);
  float spread=smoothstep(-14.,-3.,delta.y);
  float arc=smoothstep(.0,.63,lid);
  float mask=cover*arc*spread*smoothstep(.0,.19,motion);
  float lash=(1.-smoothstep(.21,.99+width,abs(gap)))*lid*motion;
  float eyeball=arc*spread*(1.-smoothstep(curved,curved+2.,delta.y))*(1.-mask);
  vec2 move=gaze.xy*eyeball;
  vec2 glint=delta-move-vec2(-1.76,-1.163);
  float catchlight=exp(-dot(glint,glint)*1.27)*(1.-mask)*(1.-smoothstep(.14,.37,close));
  vec2 uv=vec2(u,1.-(row*384.+h)/sheet.y)-move*vec2(1.,-1.)/sheet;
  vec3 study=paintStudy(bank,uv,gx,gy);
  if(mask>.001){
    uv.y=1.-(row*384.+eyes.z-7.09+.25*gap)/sheet.y;
    study=mix(study,paintStudy(bank,uv,gx,gy),mask);
  }
  // At the pole a cylindrical wrap collapses to a point. Use a second
  // projection of the original scan wherever the hair turns upwards.
  float high=smoothstep(1.639,1.694,mark.y);
  float top=high*max(smoothstep(.21,.79,axis.y),1.-smoothstep(.022,.067,length(r)));
  if(top>.001){
    vec2 cap=(vec2(row*256.+128.,1280.)+mark.xz*1000.)/sheet;
    vec2 scale=vec2(1000.,-1000.)/sheet;
    vec3 crown=paintStudy(bank,vec2(cap.x,1.-cap.y),px.xz*scale,py.xz*scale);
    study=mix(study,crown,top);
  }
  // Keep the vertex study under the chin and behind the ears. There a
  // projection from outside would merge distinct folds of skin.
  float side=smoothstep(.19,.28,abs(u-.5));
  float strength=smoothstep(1.491,1.534,mark.y)*
    mix(1.,smoothstep(1.527,1.602,mark.y),side);
  float tone=dot(study,vec3(.29,.592,.118));
  float beard=(studyId==1||studyId>=7)?smoothstep(1.514,1.552,mark.y)*(1.-smoothstep(1.554,1.589,mark.y)):0.;
  float hairline=mix(1.643,1.586,smoothstep(.072,.145,abs(u-.5)));
  float locks=max(beard,max(smoothstep(hairline-.024,hairline,mark.y),
                            side*smoothstep(1.518,1.628,mark.y)));
  float hair=locks*(1.-smoothstep(.063,.187,tone))*strength;
  if(studyId==6){
    // At the temples the pale locks are lighter than the skin.
    float neutral=1.-smoothstep(.104,.394,(study.r-study.b)/max(.02,tone));
    hair=max(hair,neutral*locks*strength);
  }
  float fine=1.-smoothstep(.0012,.0048,length(px)+length(py));
  float grain=log2(.008+tone);
  float relief=fine*mix(.000048,.000378,hair)*grain;
  reliefSample=vec4(0.);
  float front=smoothstep(.037,.081,mark.z)*smoothstep(1.468,1.492,mark.y);
  front*=1.-smoothstep(1.68,1.71,mark.y);
  if(front>.001&&fine>.001){
    vec2 sampleAt=(vec2(row*256.+128.,-1464.)+mark.xy*1000.)/sheet;
    vec3 n=paintStudy(bank,sampleAt,px.xy*1000./sheet,py.xy*1000./sheet)*2.-1.;
    float valid=smoothstep(.277,.77,dot(axis,n))*smoothstep(.025,.43,n.z);
    vec3 facing=mat3(faceX,faceY,cross(faceX,faceY))*n;
    reliefSample=vec4(facing,front*fine*valid*(.926-hair*.57));
  }
  // The beard greys before the hair over the ear. Preserve dark roots
  // and individual strands in both projections, leaving the pupils alone.
  float hue=fract(4.137*abs(gaze.z));
  float silver=smoothstep(.691,.982,gaze.z);
  float temples=smoothstep(.057,.161,abs(u-.5));
  float frost=silver*clamp(.431+.52*temples+.416*beard,0.,1.)*hair;
  vec3 locksTint=mix(vec3(.526,.517,.499),vec3(2.07,1.392,.935),hue);
  vec3 shade=mix(complexion.rgb,locksTint,hair);
  vec3 fibre=vec3(.91,.892,.839)*pow(max(tone,.003),.536);
  vec3 colour=mix(study*shade,fibre,frost);
  // The colour studies lose detail at about a millimetre. Break up
  // the smooth cheek highlight at that scale. Broader marks cluster
  // across the cheekbones and bridge, clear of the lips and eyes.
  float flesh=fine*(1.-hair)*(1.-eyeball)*smoothstep(.056,.18,tone);
  float sheen=eyeball;
  if(flesh>.001){
    vec2 mm=vec2(u*768.,h)+vec2(53.11,21.73)*gaze.z;
    float mottling=stipple(mm*.183)-.5;
    float pores=stipple(mm*1.163)-.5;
    float bridge=1.-smoothstep(.012,.036,abs(mark.x));
    float cheek=smoothstep(5.,17.,delta.y+bridge*8.)*(1.-smoothstep(26.,49.,delta.y));
    float sun=front*cheek*(.21+.79*fract(17.91*abs(gaze.z)));
    float scatter=stipple(mm*.532+mottling*.37);
    float freckles=sun*smoothstep(.736,.965,scatter);
    float resolve=1.-smoothstep(.00084,.0024,length(px)+length(py));
    float poresVisible=pores*resolve;
    colour*=1.+flesh*(vec3(.079,.122,.105)*mottling+.092*poresVisible-
      vec3(.26,.39,.455)*freckles);
    relief+=flesh*(.000052*poresVisible+.000032*mottling);
    // A narrower reflection along the nose and above the brows.
    float brow=1.-smoothstep(3.,21.,abs(delta.y+26.));
    sheen+=front*flesh*(max(.323*cheek*bridge,.168*brow)+.084*mottling);
  }
  if(hair*fine>.001){
    vec2 flow=vec2(768.*u,h);
    flow.x+=5.78*sin(h*.042+u*13.2)+1.08*sin(h*.096-u*39.);
    flow.y+=13.*stipple(flow*.051);
    float strand=stipple(flow*vec2(1.09,.112))-.5;
    float curl=stipple(flow*vec2(.26,.065))-.5;
    float lock=hair*fine*(strand+.463*curl)*(1.-.43*smoothstep(.22,.38,tone));
    colour*=1.+.48*lock;
    relief+=.000124*lock;
  }
  detail=vec4(catchlight,hair,relief,clamp(sheen,0.,1.));
  vec3 skin=mix(color,colour*(1.-lash*.614),.963*strength);
  // The chin hides part of the sky from the throat. Let the occlusion
  // fade around the sides of the neck and out to the point of the jaw.
  float throat=(1.-smoothstep(.061,.113,mark.z))*smoothstep(-.037,.048,mark.z);
  skin*=1.-.58*throat*(1.-smoothstep(1.462,1.512,mark.y));
  // The scanned surface continues over each lip. Occlusion increases
  // just inside its edge. At rest the two returns are folded together.
  float inside=smoothstep(.04,.76,gaze.w);
  vec3 lining=vec3(.052,.012,.009);
  if(gaze.w>.8){
    float x=mark.x-features[studyId].w;
    float tooth=abs(fract(x*119.4+.01)-.5);
    float edge=1.-.41*smoothstep(.34,.5,tooth);
    vec3 ivory=vec3(.29,.239,.181)*edge;
    lining=mix(lining,ivory,smoothstep(.81,1.,gaze.w));
  }
  return mix(skin,lining,inside);
}
