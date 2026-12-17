// Distances in kilometres, extinction per kilometre. This shader is run
// by the asset builder. The viewer only samples the integrated transport.
precision highp float;
precision highp sampler3D;
uniform sampler3D weather;
uniform vec3 sunrise, midday, sunset;
uniform vec2 origin, extent;
uniform float angle, groundSpan;
out vec4 colour;

vec3 noiseAt(vec3 p){
  return textureLod(weather,p*(1./16.),0.).rgb;
}

// A moist, broken band outside the nearer layer of photographed clouds.
// Cloud base is much flatter than the billowing upper boundary. Rising
// thermals lean to the east. Turbulence eats into the edges on five scales.
float density(vec3 p){
  float r=length(p.xz);
  if(r<16.3||r>50.6||p.y<1.07||p.y>6.56)return 0.;
  float band=smoothstep(16.3,20.8,r)*(1.-smoothstep(44.7,50.6,r));
  vec3 air=noiseAt(p*.086+vec3(3.2,1.1,-.82));
  float h=p.y-1.14-.741*air.x;
  if(h<0.)return 0.;
  vec3 cloud=noiseAt(vec3(p.x*.231,1.97,p.z*.231));
  float climate=.43*air.x+.41*cloud.r+.16*cloud.b;
  float lift=smoothstep(.22,.85,climate)*band;
  float lanes=noiseAt(p*vec3(.39,.014,.39)+vec3(3.21,6.57,1.9)).x;
  float height=.11+3.52*lift*mix(.294,1.15,smoothstep(.15,.834,lanes));
  if(h>height||lift<.084)return 0.;
  p.xz-=vec2(.274,.121)*h;
  vec3 large=noiseAt(p*vec3(.632,.599,.632));
  vec3 billow=noiseAt(p*1.214+vec3(1.,9.,3.));
  float base=smoothstep(0.,.21,h);
  float crown=smoothstep(.024,1.,h/height);
  float rising=.29*large.g+.14*large.r+.1*large.b+.21*billow.g+.293*lift+.159*lanes;
  float body=rising-.578-.347*crown-.29*(1.-base)-.47*(1.-band);
  if(body<-.13)return 0.;
  vec3 roll=noiseAt(3.14*p+.217*billow);
  vec3 tuft=noiseAt(8.674*p+.13*roll);
  vec3 edge=noiseAt(22.13*p+.072*tuft);
  float erode=.142*roll.g+.085*tuft.g+.057*edge.g-.149;
  return smoothstep(-.027,.146,body+erode)*base*(1.-smoothstep(.79,1.,h/height));
}

float direct(vec3 p,vec3 sun){
  float material=0.,stride=.018;
  for(int j=0;j<12;j++){
    material+=density(p+sun*(.5*stride))*stride;
    if(material>.82)break;
    p+=sun*stride;
    stride*=1.445;
  }
  // The broader lobe approximates light returning after extra bounces.
  return .72*exp(-9.85*material)+.28*exp(-2.87*material);
}

// Same volume, integrated from ground level to the light instead of
// the eye. The receiver on a slope is projected back along that ray.
float shadowAt(vec3 p,vec3 sun){
  float stepKm=.065;
  float mass=0.;
  float t=1.07/sun.y;
  for(int j=0;j<485;j++){
    if(t*sun.y>6.56||mass>.685)break;
    mass+=density(p+(t+.5*stepKm)*sun)*stepKm;
    t+=stepKm;
  }
  return 1.-exp(-10.2*mass);
}

void main(){
  vec2 uv=(gl_FragCoord.xy+origin)/extent;
  if(groundSpan>0.){
    vec2 foot=(uv-.5)*groundSpan;
    vec3 p=vec3(foot.x,0.,foot.y);
    colour=vec4(shadowAt(p,sunrise),shadowAt(p,midday),shadowAt(p,sunset),1.);
    return;
  }
  float az=uv.x*6.28318530718;
  float el=(1.-uv.y)*angle;
  vec3 ray=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
  float lower=max(16.3/cos(el),1.07/ray.y);
  float upper=min(50.6/cos(el),6.56/ray.y);
  vec3 light=vec3(0.);
  float visibility=1.;
  float t=lower;
  for(int i=0;i<1840;i++){
    if(t>upper||visibility<.002)break;
    vec3 p=ray*t;
    float rho=density(p);
    float stepKm=.019+.019*smoothstep(17.,41.,t);
    if(rho>.001){
      float scatter=1.-exp(-10.2*rho*stepKm);
      vec3 source=vec3(direct(p,sunrise),direct(p,midday),direct(p,sunset));
      float ambient=.058+.164*smoothstep(1.21,3.54,p.y);
      float haze=smoothstep(16.,44.,t);
      light+=visibility*scatter*mix(ambient+source*.79,vec3(.38),.06+.35*haze);
      visibility*=1.-scatter;
    }
    t+=stepKm;
  }
  float opacity=1.-visibility;
  // Recover straight colour for WebP. The viewer associates the
  // scattering with coverage at upload, before filtering the mips.
  colour=opacity>.001?vec4(light/opacity,opacity):vec4(0.);
}
