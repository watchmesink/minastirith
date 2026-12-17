// Stereographic coordinates keep the stars fixed on the sky as the eye
// rotates. There is no longitude seam or singularity above the horizon.
vec3 starSeed(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}

// A continuous height field on the visible face gives the mare patches
// a broken rim when the telescope resolves the disc.
float lunarField(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 h=fract(sin(dot(cell,vec2(1.,67.))+vec4(0.,1.,67.,68.))*4375.71);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}

vec3 celestialLights(vec3 d){
  vec2 chart=76.*d.xz/(1.+max(0.,d.y));
  vec3 seed=starSeed(floor(chart));
  vec2 offset=fract(chart)-(.15+.7*seed.xy);
  float pixel=max(length(dFdx(chart)),length(dFdy(chart)));
  float size=clamp(pixel*(.36+.19*seed.z),.008,.109);
  float magnitude=pow(seed.z,14.);
  float star=magnitude*exp(-dot(offset,offset)/(size*size));
  float radius=length(d-sunDirection);
  float edge=max(.00004,.62*fwidth(radius));
  vec3 colour=mix(vec3(.68,.81,1.),vec3(1.,.88,.69),seed.x);
  vec3 sky=colour*star*smoothstep(.012,.139,d.y)*smoothstep(.032,.19,radius);

  // Resolve the lunar limb under magnification and keep the disc behind
  // the same scenery and distant cloud banks as the rest of the sky.
  const float moon=.0056;
  if(radius<moon+edge){
    vec3 axis=normalize(cross(sunDirection,vec3(0.,1.,0.)));
    vec2 uv=vec2(dot(d,axis),dot(d,cross(axis,sunDirection)))/moon;
    float depth=sqrt(max(0.,1.-dot(uv,uv)));
    float phase=smoothstep(-.012,.075,depth*.84+uv.x*.54);
    vec2 p=uv*(3.28-1.09*depth)+vec2(7.81,4.27);
    float terrain=.58*lunarField(p)+.27*lunarField(p*2.83)+.15*lunarField(p*7.47);
    float maria=smoothstep(.47,.67,terrain);
    float detail=1.-smoothstep(.012,.116,edge/moon);
    float face=(.58+.42*depth)*mix(.87,1.-.77*maria,detail);
    sky+=vec3(2.84,2.81,2.70)*face*phase*(1.-smoothstep(moon-edge,moon+edge,radius));
  }
  return sky;
}
