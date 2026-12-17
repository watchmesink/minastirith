// The cylindrical scan and its orthographic crown are both in the
// bind pose. Gradients are in millimetres. Differentiate atan analytically
// so filtering across the back seam never samples an entire mip level.
varying vec4 complexion;
varying vec3 gaze,faceX,faceY;
uniform sampler2D paint;

vec3 portrait(vec4 mark,vec3 axis,vec3 color,out vec4 detail,out vec4 reliefSample){
  const vec2 sheet=vec2(768.,1696.);
  float row=floor(.5+(mark.w-6.)*8.);
  vec2 r=mark.xz-vec2(0.,.01);
  float u=.5+atan(r.x,r.y)*.159154943;
  float h=clamp((1.784-mark.y)*1000.,9.,375.);
  vec3 px=dFdx(mark.xyz),py=dFdy(mark.xyz);
  vec2 azimuth=vec2(r.y,-r.x)*(.159154943/max(.00011,dot(r,r)));
  vec2 gx=vec2(dot(azimuth,px.xz),px.y*1000./sheet.y);
  vec2 gy=vec2(dot(azimuth,py.xz),py.y*1000./sheet.y);
  // Locations of the irises in the three studies. A small motion of
  // the gaze stops at the lid margin. The eyelid closes over it.
  vec3 eyes=row<.5?vec3(340.,420.,170.):row<1.5?vec3(340.,424.,183.):vec3(352.,432.,205.);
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
  vec3 study=textureGrad(paint,uv,gx,gy).rgb;
  if(mask>.001){
    uv.y=1.-(row*384.+eyes.z-7.09+.25*gap)/sheet.y;
    study=mix(study,textureGrad(paint,uv,gx,gy).rgb,mask);
  }
  // At the pole a cylindrical wrap collapses to a point. Use a second
  // projection of the original scan wherever the hair turns upwards.
  float high=smoothstep(1.639,1.694,mark.y);
  float top=high*max(smoothstep(.21,.79,axis.y),1.-smoothstep(.022,.067,length(r)));
  if(top>.001){
    vec2 cap=(vec2(row*256.+128.,1280.)+mark.xz*1000.)/sheet;
    vec2 scale=vec2(1000.,-1000.)/sheet;
    vec3 crown=textureGrad(paint,vec2(cap.x,1.-cap.y),px.xz*scale,py.xz*scale).rgb;
    study=mix(study,crown,top);
  }
  // Keep the vertex study under the chin and behind the ears. There a
  // projection from outside would merge distinct folds of skin.
  float side=smoothstep(.19,.28,abs(u-.5));
  float strength=smoothstep(1.491,1.534,mark.y)*
    mix(1.,smoothstep(1.527,1.602,mark.y),side);
  float tone=dot(study,vec3(.29,.592,.118));
  float beard=row==1.?smoothstep(1.514,1.552,mark.y)*(1.-smoothstep(1.554,1.589,mark.y)):0.;
  float hairline=mix(1.643,1.586,smoothstep(.072,.145,abs(u-.5)));
  float locks=max(beard,max(smoothstep(hairline-.024,hairline,mark.y),
                            side*smoothstep(1.518,1.628,mark.y)));
  float hair=locks*(1.-smoothstep(.063,.187,tone))*strength;
  float fine=1.-smoothstep(.0012,.0048,length(px)+length(py));
  float grain=log2(.008+tone);
  float relief=fine*mix(.000048,.000378,hair)*grain;
  reliefSample=vec4(0.);
  float front=smoothstep(.037,.081,mark.z)*smoothstep(1.468,1.492,mark.y);
  front*=1.-smoothstep(1.68,1.71,mark.y);
  if(front>.001&&fine>.001){
    vec2 sampleAt=(vec2(row*256.+128.,-1464.)+mark.xy*1000.)/sheet;
    vec3 n=textureGrad(paint,sampleAt,px.xy*1000./sheet,py.xy*1000./sheet).rgb*2.-1.;
    float valid=smoothstep(.277,.77,dot(axis,n))*smoothstep(.025,.43,n.z);
    vec3 facing=mat3(faceX,faceY,cross(faceX,faceY))*n;
    reliefSample=vec4(facing,front*fine*valid*(.926-hair*.57));
  }
  vec3 shade=mix(complexion.rgb,mix(vec3(.58,.55,.507),vec3(1.62,1.34,1.23),gaze.z),hair);
  detail=vec4(catchlight,hair,relief,eyeball);
  return mix(color,study*shade*(1.-lash*.614),.963*strength);
}
