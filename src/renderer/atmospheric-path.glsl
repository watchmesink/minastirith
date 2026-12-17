// Exponential atmosphere integrated along the camera ray, including the
// horizontal limit. The shallow cool layer stays in the valleys at dawn.
float columnDensity(float y0,float y1,float H) {
  float a=clamp(y0/H,-.12,18.), b=clamp(y1/H,-.12,18.);
  return abs(a-b)<.001 ? exp(-.5*(a+b)) : (exp(-a)-exp(-b))/(b-a);
}
vec3 airTransmission(float travel,float start,float end,float duskMix){
  float low=columnDensity(start,end,185.);
  float air=columnDensity(start,end,2950.);
  // A finite bank of dense air in the Vale and a clearer regional
  // layer. Extinction increases monotonically beyond the river. The
  // ruins across five leagues keep about half their contrast (V.1).
  float regional=(.0000106*air+.0000093*low)*travel;
  float local=(.181+.175*low)*(1.-exp(-travel/3360.));
  float haze=(regional+local)*mix(.356,1.,smoothstep(302.,4340.,travel));
  return exp(-haze*(1.+.104*duskMix)*vec3(.904,1.,1.098));
}
vec3 pathRadiance(float travel,float facing,float duskMix,vec3 tint,vec3 skyLine,out vec3 farAir){
  vec3 skylight=mix(vec3(.279,.445,.527),vec3(.38,.32,.37),duskMix)*fillTint;
  vec3 colour=mix(skylight,skyLine,.095+.78*smoothstep(1950.,9550.,travel));
  colour+=tint*(.324*pow(facing,5.)+1.54*pow(facing,24.));
  farAir=skyLine+tint*((.31+.28*duskMix)*pow(facing,6.)+.22*pow(facing,23.)+.85*pow(facing,490.));
  return mix(colour,farAir,smoothstep(3700.,19870.,travel)*.97);
}

// Integral of exp(-r²) between the two ends of a finite ray in a
// nonuniform mist bank. Use the closest point to the centre to keep
// long views over the mountains well conditioned. The odd rational
// approximation to the error function is within 0.001 of erf.
vec2 erfApprox(vec2 t){
  vec2 a=min(abs(t),vec2(7.));
  vec2 d=1.+a*(.278393+a*(.230389+a*(.000972+a*.078108)));
  d*=d;
  return sign(t)*(1.-1./(d*d));
}
float mistLength(vec3 origin,vec3 segment,vec3 centre,vec3 radii){
  vec3 a=(origin-centre)/radii,b=segment/radii;
  float k=inversesqrt(max(1.e-12,dot(b,b)));
  vec3 dir=b*k;
  float u=dot(a,dir);
  vec3 foot=a-dir*u;
  vec2 span=erfApprox(vec2(u,u+1./k));
  return .8862269*k*exp(-dot(foot,foot))*max(0.,span.y-span.x);
}
// Elevation and prevailing wind confine most of the cool dawn layer
// to the base of Mindolluin, the northern orchards and the river vale.
// Integrate on both sides of a mirror with identical world coordinates.
vec3 valleyAir(vec3 eye,vec3 segment,float distanceToPoint,float elevation,float duskMix){
  vec3 t=airTransmission(distanceToPoint,eye.y,eye.y+segment.y,duskMix);
  if(distanceToPoint<28.)return t;
  float dawn=night?0.:(1.-smoothstep(.26,.44,elevation))*(1.-duskMix);
  float slope=mistLength(eye,segment,vec3(-702.,116.,-26.),vec3(478.,203.,1490.));
  float stream=mistLength(eye,segment,vec3(330.,29.,-635.),vec3(1325.,78.,827.));
  float plain=mistLength(eye,segment,vec3(3660.,52.,1140.),vec3(2448.,101.,4378.));
  float density=slope*(.000183+.000159*dawn)+stream*(.000072+.000132*dawn)+plain*(.000026+.000027*dawn);
  float opticalDepth=density*distanceToPoint*smoothstep(28.,161.,distanceToPoint);
  return t*exp(-opticalDepth*vec3(.953,1.,1.036));
}
