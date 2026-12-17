// Eleven irregular courses in white_sandstone_blocks_02. The numbers
// locate the mortar beds in the 1k scan, in the loader's UV convention.
const float joints[12]=float[12](-4.,81.,172.,261.,347.,436.,516.,629.,742.,835.,940.,1020.);
vec2 chisel=vMapUv;
float rise=chisel.y*11.;
float bed=floor(rise);
float order=bed+mtWall;
int slice=int(mod(5.*order+7.*floor(order/11.),11.));
float seed=fract(.1031*order);
seed=fract(seed*(seed+33.33)*(seed+7.123));
float pitch=.868+.38*fract(12.7*seed);
float blockHeight=(joints[slice+1]-joints[slice])/1024.;
vec2 stoneUV=vec2(chisel.x*pitch+seed,joints[slice]/1024.+fract(rise)*blockHeight);
// Continuous derivatives for anisotropic sampling across the joint.
vec2 dx=dFdx(chisel)*vec2(pitch,11.*blockHeight);
vec2 dy=dFdy(chisel)*vec2(pitch,11.*blockHeight);
// Each stone face can carry a different degree of finishing. Keep the
// exposed joints deeper at street level and flake the surviving lime
// away from the mortar, using the existing weather and relief scans.
float finish=0.;
#ifdef USE_COLOR_ALPHA
  finish=1.-vColor.a;
#endif
float viewRange=length(vViewPosition);
float relief=(1.-smoothstep(12.,35.,viewRange))*step(0.,skyPhase);
#if defined(USE_TANGENT)
  mat3 baseTangent=mat3(normalize(vTangent),normalize(vBitangent),normalize(vNormal));
#else
  mat3 baseTangent=getTangentFrame(-vViewPosition,normalize(vNormal),chisel);
#endif
vec3 glance=transpose(baseTangent)*normalize(vViewPosition);
relief*=smoothstep(.046,.178,glance.z)*(1.-.88*finish);
if(relief>.001){
  // Intersect the eye ray with measured relief. Start at the block's
  // outer plane. Refine the crossing between the last two samples.
  vec2 groove=glance.xy/max(.118,glance.z)*vec2(.018*pitch,.016)*relief;
  float last=0.;
  for(int j=0;j<=8;j++){
    float t=float(j)*.069;
    float gap=1.-textureGrad(roughnessMap,stoneUV-t*groove,dx,dy).b-t;
    if(gap<=0.||j==8){
      stoneUV-=groove*(t-.069*clamp(-gap/max(.0001,last-gap),0.,1.));
      break;
    }
    last=gap;
  }
}
vec4 quarry=textureGrad(map,stoneUV,dx,dy);
vec4 polish=textureGrad(roughnessMap,stoneUV,dx,dy);
vec3 chiselN=textureGrad(normalMap,stoneUV,dx,dy).xyz*2.-1.;
float cavity=textureGrad(aoMap,stoneUV,dx,dy).r;
// Keep dark mortar, but soften the darkest repeated chips in the face.
// Under a glancing ray the mortar is sheltered by the higher blocks.
quarry.rgb=mix(quarry.rgb,vec3(.236,.223,.205),.145*(1.-smoothstep(.38,.75,polish.b)));
float sheltered=relief*(1.-smoothstep(.36,.763,polish.b));
quarry.rgb*=.977+.056*fract(17.42*seed)-.187*sheltered;
vec2 dressingUV=vec2(worldPoint.x+worldPoint.z*.877,worldPoint.y-.06*worldPoint.z);
vec2 finishX=dFdx(dressingUV),finishY=dFdy(dressingUV);
if(finish>.006){
  float wash=textureGrad(weatherMap,dressingUV*.191,finishX*.191,finishY*.191).g;
  float grit=textureGrad(weatherMap,dressingUV*.853,finishX*.853,finishY*.853).b;
  float weather=1.-smoothstep(.128,.361,.417*grit+.379*wash+.204*cavity);
  float intact=smoothstep(.32,.763,polish.b*.59+wash*.64+.247*finish);
  float skin=min(1.,finish*mix(.382,1.147,intact)*(1.-.739*weather));
  vec3 limewash=vec3(.565,.527,.46)*(.803+.533*wash+.195*grit+.072*(seed-.5));
  quarry.rgb=mix(quarry.rgb,limewash,skin);
  chiselN.xy*=1.-skin*.9;
  cavity=mix(cavity,1.,skin*.86);
  polish.g=mix(polish.g,.932,skin);
}
diffuseColor*=quarry;
