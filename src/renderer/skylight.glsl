// How much sky can this piece of masonry see? Read roofs and parapets
// from the vertical projection. Jitter the horizon queries in the same
// sequence as the eye. This sees into streets hidden from the camera.
uniform highp sampler2D roofDepth;
uniform float skyPhase;
float openSky(vec3 p,vec3 n) {
  if(skyPhase<0.||max(abs(p.x),abs(p.z))>354.)return 1.;
  vec2 axis=n.xz;
  p+=n*.32;
  float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+skyPhase);
  float angle=6.2831853*rot;
  vec2 d=vec2(cos(angle),sin(angle));
  float sum=0., total=.45;
  for(int j=0;j<10;j++){
    float radius=mix(1.14,23.,pow((float(j)+.4)/10.,1.58));
    // A vertical surface receives the sky only through its outer half-space.
    vec2 offset=normalize(d+.71*axis);
    vec2 st=(p.xz+offset*radius)*vec2(1.,-1.)/768.+.5;
    float q=shadowRange(texture2D(roofDepth,st).r);
    float dy=max(0.,399.-q*480.-p.y-.31);
    float w=clamp(1.-length(axis)+1.9*dot(offset,axis),0.,1.);
    float s=dy/max(.01,sqrt(dy*dy+radius*radius));
    sum+=w*s*(.65+.35*s)*(1.-.34*smoothstep(9.,23.,radius));
    total+=w;
    d=mat2(-.7373689,.6754903,-.6754903,-.7373689)*d;
  }
  return clamp(1.-1.14*sum/total,.17,1.);
}

// In the 8 x 8 atlas each tile is a horizontal slice, following the
// slope of the hill. Undo the sliding window from scripts/city-light.
uniform sampler2D cityTransfer;
vec3 streetLayer(vec2 uv,float j) {
  vec2 tile=vec2(mod(j,8.),floor(j/8.));
  return texture2D(cityTransfer,(tile+uv)*.125).rgb;
}
vec3 streetLight(vec3 p,vec3 n,vec3 ambient,float sky,float sunset,float azimuth) {
  if(skyPhase<0.||dot(p.xz,p.xz)>335.*335.)return ambient;
  vec3 air=p+n*1.87;
  float radius=length(air.xz);
  float hill=clamp((244.-radius)*1.1,0.,174.);
  float layer=(air.y-hill+6.3)/2.1-.5;
  float valid=smoothstep(-.5,2.,layer)*(1.-smoothstep(59.,63.,layer));
  valid*=1.-smoothstep(315.,335.,radius);
  vec2 uv=clamp(air.xz/672.+.5,.5/320.,319.5/320.);
  float j=clamp(layer,0.,62.99);
  vec3 fields=mix(streetLayer(uv,floor(j)),streetLayer(uv,floor(j)+1.),fract(j));
  float exposure=sunset>.5?fields.b:azimuth>0.?fields.r:fields.g;
  // Skylight is blue, light returned by sunlit limestone is warmer.
  // Keep the fine-scale horizon test for joints and contact shadows.
  float cool=min(exposure,.56*sky);
  float warm=max(0.,exposure-cool);
  vec3 stone=mix(vec3(1.35,1.08,.83),vec3(1.56,1.02,.6),sunset);
  vec3 transfer=vec3(.14,.121,.112)+cool*vec3(1.,1.07,1.15)+warm*stone;
  return mix(ambient,transfer,.65*valid);
}
