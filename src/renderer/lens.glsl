// Linear HDR input. The lens integrates irradiance before the display curve.
varying vec2 vUv;
uniform sampler2D sensor, transmission, veilMap;
uniform vec2 texel, solar;
uniform sampler2D still;
uniform float mixShot;
uniform bool reproject, prefilter;
uniform float exposure, dusk, effects, moving, solarRadius, focal;
uniform vec3 sunTint;
#ifdef MT_EXPOSE
uniform float shutterWeight;
#endif

float sceneLuma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}

vec3 printFilm(vec3 scene) {
  vec3 x=max(scene*exposure,vec3(0.));
  // Compress saturated highlights toward white, retaining warm limestone
  // and the blue cast of diffuse sky in the shade.
  vec3 curve=(x*(2.13*x+.103))/(x*(2.13*x+.773)+.265);
  float y=sceneLuma(curve);
  // A gentle cross-talk matrix retains reflected blue sky in stone
  // shadows and separates meadow greens from the yellow of the sun.
  float neutral=smoothstep(.069,.62,y);
  float toe=1.-smoothstep(.014,.22,y);
  curve=mix(vec3(y),curve,.957-.176*smoothstep(.37,.97,y));
  curve*=mix(vec3(.862,1.031,1.016),vec3(1.041,1.028,.974),neutral);
  curve.g+=max(0.,curve.b-curve.r)*.097*(1.-dusk*.62);
  curve.b+=max(0.,curve.g-curve.b)*.063;
  curve*=1.-.177*toe+.087*smoothstep(.115,.51,y)*(1.-smoothstep(.61,.958,y));
  curve+=vec3(.00164,.0026,.00263)*(1.-smoothstep(.015,.14,y));
  return clamp(curve,0.,1.);
}
float ghost(vec2 delta,float radius){
  float x=length(delta*vec2(1.,.77))/radius;
  return (1.-smoothstep(.84,1.,x))*(.36+.64*smoothstep(.6,.94,x));
}
vec3 anamorphic(float visible,vec2 metric,vec3 tint){
  if(visible<=0.)return vec3(0.);
  vec2 s=(solar-.5)*vec2(aspect,1.);
  vec2 d=metric-s;
  float radius=length(d);
  float size=clamp(solarRadius/.005,.68,2.5);
  // Cylindrical line spread and two much fainter internal reflections.
  // Ghosts are displaced along the optical axis and occluded with the sun.
  float x=abs(d.x), y=abs(d.y)/size;
  float core=exp(-y*720.)*exp(-x*3.5);
  float veil=exp(-y*117.)*exp(-x*7.);
  float ring=exp(-abs(radius-.061)*128.)*.013;
  vec3 flare=vec3(.35,.66,1.)*(.57*core+.091*veil);
  flare+=tint*(ring+.33*exp(-radius*14.)+.14*exp(-radius*3.5));
  flare+=vec3(.12,.29,.31)*ghost(metric+s*.44,.036*size)*.22;
  flare+=vec3(.36,.12,.035)*ghost(metric+s*.87,.094*size)*.14;
  flare+=vec3(.20,.11,.023)*ghost(metric-s*.55,.019*size)*.23;
  return flare*visible;
}
// Thin lens circle of confusion, in pixels along the tall axis.
// The short axis models a 1.65x anamorphic taking lens. Reject background
// radiance leaking across a foreground occluder.
vec3 defocus(vec2 uv,vec3 center,float z,float inverseFocus){
  float scale=focal*focal/(.018*2.8*2.*texel.y*max(.71,1.-focal*inverseFocus));
  float d=1./max(.32,z)-inverseFocus;
  float radius=min(6.2,scale*abs(d))*(1.-.54*moving);
  if(radius<.38)return center;
  vec3 gathered=center;
  float total=1.;
  vec2 angle=vec2(.853,.522);
  for(int i=0;i<16;i++){
    float arc=sqrt((float(i)+.5)/16.);
    vec2 offset=texel*angle*vec2(.606,1.)*radius*arc;
    vec4 q=texture2D(sensor,uv+offset);
    float dz=1./max(.32,abs(q.a))-inverseFocus;
    float weight=1.-smoothstep(.13,.91,(d-dz)/max(.004,abs(d)));
    if(d<0.)weight*=1.-smoothstep(.004,.041,dz);
    gathered+=weight*q.rgb;
    total+=weight;
    angle=mat2(-.73736888,.6754903,-.6754903,-.73736888)*angle;
  }
  return mix(center,gathered/total,smoothstep(.38,1.49,radius));
}

void main(){
  vec2 uv=vUv;
  #ifndef MT_EXPOSE
    if(mixShot==0.){gl_FragColor=texture2D(still,vUv);return;}
  #endif
  #ifdef MT_DEVELOP
  vec3 c=texture2D(sensor,uv).rgb;
  #else
  vec2 coord=uv-.5;
  vec2 metric=coord*vec2(aspect,1.);
  vec4 image=texture2D(sensor,uv);
  vec3 c=image.rgb;
  vec3 l=texture2D(sensor,uv-vec2(texel.x,0.)).rgb;
  vec3 r=texture2D(sensor,uv+vec2(texel.x,0.)).rgb;
  vec3 b=texture2D(sensor,uv-vec2(0.,texel.y)).rgb;
  vec3 t=texture2D(sensor,uv+vec2(0.,texel.y)).rgb;
  vec3 avg=(l+r+t+b)*.25;
  // Limit sharpening to the local contrast. The temporally reconstructed
  // image needs more high frequency gain than a native still exposure.
  vec3 span=max(max(l,r),max(t,b))-min(min(l,r),min(t,b));
  float edge=smoothstep(.18,.85,sceneLuma(span));
  vec3 detail=clamp(c-avg,-.18*c,.24*c);
  c=max(vec3(.0),c+detail*(reproject?.83:mix(.45,.15,moving)));
  c=mix(c,avg,edge*(reproject?.026:moving*.22));
  float r2=dot(coord,coord);
  if(effects>.0){
    vec4 luminance=texture2D(transmission,vec2(.5));
    float iris=luminance.g;
    c=defocus(uv,c,abs(image.a),1.25*luminance.b*luminance.b);
    c*=1.+iris*(1.25+iris*.92);
    vec2 offset=coord*texel*r2*1.82;
    // Lateral chromatic separation grows at the edges of the frame.
    c.r+=.28*(texture2D(sensor,uv+offset).r-image.r);
    c.b+=.28*(texture2D(sensor,uv-offset).b-image.b);
    vec3 opticalGlow=prefilter?texture2D(veilMap,uv).rgb:halation(uv);
    c+=effects*(opticalGlow+anamorphic(luminance.r,metric,sunTint));
  }
  c*=1.-effects*r2*(.44+.55*r2);
  #endif
  #ifdef MT_EXPOSE
  gl_FragColor=vec4(c,1.)*shutterWeight;
  #else
  c=printFilm(c);
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
  float grain=(noise(gl_FragCoord.xy)+noise(gl_FragCoord.yx+17.)-1.)/255.;
  c+=grain*(1.+effects*2.1);
  if(mixShot<1.)c=mix(texture2D(still,vUv).rgb,c,mixShot);
  gl_FragColor=vec4(c,1.);
  #endif
}
