import light from '../../assets/source/river-light.json';
import region from '../../assets/source/geography.json';

const {columns,rows,bearings,halfSpan,range,facet}=light;
const width=columns*bearings+facet.thresholds;
const [,,north,south]=region.bounds;

// The profile for a direction is an unbroken strip along the Anduin.
// Hardware filtering blends between stations and across the channel.
// Interpolate the adjacent bearings explicitly to avoid atlas bleed.
export const bankHorizon=`
uniform sampler2D riverLight;
vec3 obstruction(vec3 point,vec2 bearing,float side){
  float i=clamp(.5+.5*side/${halfSpan}.,0.,1.)*${columns-1}.+.5;
  float t=clamp((point.z-(${north}.))/${south-north}.,.5/${rows}.,1.-.5/${rows}.);
  float angle=(.5+atan(bearing.y,bearing.x)*.159154943)*${bearings}.;
  vec2 a=mod(floor(angle)+vec2(0.,1.),${bearings}.);
  vec2 u=(a*${columns}.+i)/${width}.;
  vec3 r=textureLod(riverLight,vec2(u.x,t),0.).rgb;
  vec3 s=textureLod(riverLight,vec2(u.y,t),0.).rgb;
  vec3 bank=mix(r*r,s*s,fract(angle))*vec3(1.,1.,${range}.);
  float edge=max(${north}.-point.z,point.z-${south}.);
  return mix(bank,vec3(.018,.046,7736.),smoothstep(84.,2640.,edge));
}
// Remaining energy, its first vertical moment and the complete Fresnel
// response. Nearest samples in the atlas are square-root encoded.
vec3 aboveBank(float slope,float view,float state){
  float offset=max(0.,slope);
  float angle=offset*inversesqrt(1.+offset*offset);
  float s=sqrt(angle)*${facet.thresholds-1}.+${columns*bearings}.+.5;
  float t=sqrt(clamp(view,0.,1.))*${facet.views-1}.+.5;
  float q=clamp(state,0.,1.)*${facet.roughness-1}.;
  vec2 rows=t+min(vec2(${facet.roughness-1}.),floor(q)+vec2(0.,1.))*${facet.views}.;
  vec2 uv=vec2(s,rows.x)/vec2(${width}.,${rows}.);
  vec3 a=textureLod(riverLight,uv,0.).rgb;
  vec3 b=textureLod(riverLight,vec2(uv.x,rows.y/${rows}.),0.).rgb;
  return mix(a*a,b*b,fract(q));
}
float rippling(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 q=dot(i,vec2(1.,67.))+vec4(0.,1.,67.,68.);
  vec4 h=fract(sin(q)*1638.131);
  vec2 pair=mix(h.xz,h.yw,f.x);
  float visibility=1.-smoothstep(.58,1.51,length(fwidth(p)));
  return (mix(pair.x,pair.y,f.y)-.5)*visibility;
}

vec3 riverSky(vec3 mtPoint,vec3 incident,float lateral,float clockTime,float visibility,
              out float gloss,out float sunLane){
  vec2 bearing=normalize(incident.xz+vec2(.00001,0.));
  float tilt=max(.001,-incident.y);
  // Align wind lanes with the river, rotating through the bends. Low
  // frequencies modulate the distribution of short gravity waves.
  vec2 current=vec2(lateral,mtPoint.z-clockTime*.49);
  float breeze=rippling(current/vec2(191.,573.)+.64*rippling(current/vec2(288.,926.)));
  float crossing=rippling(mtPoint.xz/vec2(407.,114.)+breeze*.41);
  float ridge=rippling(current/vec2(34.,169.)+breeze*2.16);
  float crest=rippling(current/vec2(10.4,77.)+vec2(.27*ridge,.068*clockTime));
  float gust=rippling(mtPoint.xz/vec2(76.,147.)+2.17*crossing);
  float eddy=rippling(current/vec2(52.,430.)-vec2(crossing,breeze)*.71);
  float chop=rippling(mtPoint.xz/vec2(16.1,11.8)+vec2(-.127,.08)*clockTime+1.2*eddy);
  float facets=rippling(mtPoint.xz/vec2(5.9,4.18)+vec2(.1,.21)*clockTime+1.07*crossing);
  float wave=.43*breeze+.58*crossing+.34*ridge+.29*crest+.42*eddy+.42*gust+.426*chop+.41*facets;
  float rough=smoothstep(-.38,.34,wave);
  float spread=mix(.029,.174,rough);
  float centre=tilt+.086*gust+.073*ridge+.115*crest+.107*eddy+.066*chop+.029*facets;
  float shore=smoothstep(112.,193.,abs(lateral)+16.*gust-9.*breeze);
  vec3 limits=obstruction(mtPoint,bearing,lateral);
  // Long gravity waves tip the horizon relative to the local patch.
  // Short waves contribute an integral of the visible slope distribution.
  float lift=centre-tilt;
  vec3 gap=aboveBank(limits.x-lift,tilt,rough);
  vec3 sky=aboveBank(max(limits.x,limits.y)-lift,tilt,rough);
  float exposed=clamp(gap.r/max(.001,gap.b),0.,1.);
  float skyWeight=min(exposed,sky.r/max(.001,gap.b));
  float depth=1.-exp(-limits.z*.000041);
  vec3 mist=horizon*(.74+.27*visibility);
  vec3 remote=mix(vec3(.038,.069,.049)*fillTint,mist,depth);
  vec3 local=mix(vec3(.021,.038,.025),vec3(.083,.129,.104),.46+.51*breeze)*fillTint;
  // Recover the mean elevation only for the sky visible above both
  // banks. The rest sees the near bank or the wooded hillside behind it.
  float up=clamp(sky.g/max(sky.r,.0001)+lift,.007,.99998);
  vec3 mirrorRay=vec3(bearing.x,0.,bearing.y)*sqrt(1.-up*up)+vec3(0.,up,0.);
  vec3 bright=skyRadianceAt(mirrorRay,4.3+10.9*spread,mtPoint);
  vec3 distant=local*(1.-exposed)+remote*(exposed-skyWeight)+bright*skyWeight;
  gloss=gap.b*(1.-.414*shore);
  float unblocked=smoothstep(-.016,.037,sunDirection.y-max(limits.x,limits.y));
  float glint=pow(max(0.,dot(mirrorRay,sunDirection)),127.);
  float row=rippling(current/vec2(12.,204.)+vec2(.8*crossing,.34*eddy));
  float ribbon=smoothstep(.176,.497,row+.53*crest+.39*gust+.32*breeze+.31*chop+.414*facets);
  sunLane=(.015+.52*ribbon)*glint*unblocked*(1.-.65*shore);
  return distant;
}
`;
