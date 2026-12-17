float hashField(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float undulation(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashField(i),hashField(i+vec2(1.,0.)),f.x),
    mix(hashField(i+vec2(0.,1.)),hashField(i+1.),f.x),f.y);
}
// The world footprint comes from the calling fragment before any slope
// or distance branch. An abrupt switch of mip produces crawling shorelines.
// The wooded east bank continues onto the outlying range. Use world-space
// coordinates for both surfaces, including the direct and reflected views.
vec3 hillPasture(vec2 p,float height,sampler2D hay,sampler2D gravel,vec2 dx,vec2 dy){
  vec2 drift=vec2(undulation(p/540.),undulation(p.yx/386.+1.6));
  vec2 point=p+22.*drift+3.4*vec2(undulation(p/39.),undulation(p.yx/48.));
  const mat2 tilt=mat2(.86,-.51,.51,.86)/98.;
  const mat2 fold=mat2(.69,.724,-.724,.69)/51.;
  float turf=textureGrad(hay,tilt*point,tilt*dx,tilt*dy).g;
  float fleck=textureGrad(gravel,point/138.,dx/138.,dy/138.).r;
  fleck+=textureGrad(gravel,fold*point,fold*dx,fold*dy).g*.473-.056;
  float detail=undulation(p/16.2);
  float growth=.48*undulation((p+height*.34)/188.)+.25*undulation(p/48.)+
    .14*undulation(p/8.5)+.42*fleck;
  vec3 meadow=mix(vec3(.034,.061,.018),vec3(.252,.221,.082),smoothstep(.21,.78,growth));
  meadow*=(.69+clamp(1.86*turf,.045,.51))*mix(.62,1.1,smoothstep(.01,.429,fleck+.156*detail));
  float group=undulation((point+142.*drift)/268.);
  float stand=smoothstep(.412,.75,group*.81+.237*drift.x+.259*detail-.074);
  vec3 canopy=mix(vec3(.012,.023,.008),vec3(.079,.118,.038),clamp(detail*.49+1.67*fleck,0.,1.));
  meadow=mix(meadow,canopy,stand*smoothstep(31710.,35510.,p.x));
  float cloud=.58*undulation(p/625.+2.2)+.24*growth+.18*detail;
  return meadow*mix(.583,1.14,smoothstep(.31,.62,cloud));
}

// Unbroken ground colour across the edges of the detailed mesh.
vec3 outerHills(vec2 p,float h,float grade,sampler2D meadow,sampler2D gravel,vec2 dx,vec2 dy){
  vec3 turf=hillPasture(p,h,meadow,gravel,dx,dy);
  float climate=undulation(p/1383.);
  float shrub=.68*undulation(p/295.+2.7*climate)+.32*undulation(p/47.);
  float grove=smoothstep(.34,.89,.6*shrub+.51*climate);
  turf*=mix(vec3(1.),vec3(.253,.368,.324),grove);
  vec3 stone=mix(vec3(.061,.062,.064),vec3(.208,.194,.184),shrub);
  float barren=max(smoothstep(.45,.91,grade),smoothstep(701.,1460.,h));
  float snow=smoothstep(1411.,2080.,h+309.*climate+179.*shrub)*smoothstep(.22,.69,sqrt(max(.01,1.-grade*grade)));
  return mix(mix(turf,stone,barren),vec3(.791,.815,.856)*(.81+.33*shrub),snow);
}
