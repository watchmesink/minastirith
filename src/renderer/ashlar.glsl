// Eleven irregular courses in white_sandstone_blocks_02. The numbers
// locate the mortar beds in the 1k scan, in the loader's UV convention.
const float joints[12]=float[12](-10.,76.,166.,256.,341.,430.,513.,624.,734.,832.,933.,1014.);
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
quarry.rgb=mix(quarry.rgb,vec3(.298,.283,.254),.179*(1.-smoothstep(.38,.75,polish.b)));
float sheltered=relief*(1.-smoothstep(.36,.763,polish.b));
quarry.rgb*=.986+.042*fract(17.42*seed)-.119*sheltered;
{
  // Head joints in the same scan, read along each course from the bottom.
  // A repeated last cut denotes the long stretcher in a four-stone row.
  // Advancing the serial only at a joint keeps the wrapped block whole.
  const vec4 cuts[11]=vec4[11](
    vec4(99.,394.,608.,954.), vec4(277.,526.,741.,871.), vec4(59.,345.,558.,761.),
    vec4(155.,405.,690.,950.), vec4(46.,290.,423.,594.), vec4(120.,346.,524.,725.),
    vec4(3.,206.,386.,578.), vec4(106.,253.,601.,894.), vec4(104.,295.,554.,792.),
    vec4(35.,178.,403.,646.), vec4(286.,565.,751.,864.));
  const float lastCut[11]=float[11](954.,1019.,948.,950.,833.,941.,810.,894.,977.,910.,1003.);
  float u=fract(stoneUV.x)*1024.;
  float serial=5.*floor(stoneUV.x)+dot(step(cuts[slice],vec4(u)),vec4(1.))+step(lastCut[slice],u);
  vec2 hash=fract(vec2(serial,order)*vec2(.1031,.11369));
  hash+=dot(hash,hash.yx+19.19);
  vec2 bedrock=fract((hash.xx+hash.yy)*hash.xy)-.5;
  float face=smoothstep(.684,.81,polish.b)*(1.-smoothstep(.029,.151,length(dx)+length(dy)));
  face*=1.-.73*finish;
  // Density and mineral colour change from block to block. The mortar
  // remains the same lime colour across each set of neighbours.
  quarry.rgb*=1.+face*(.238*bedrock.x+vec3(.117,.017,-.124)*bedrock.y);
  polish.g+=face*(.097*bedrock.y-.083*bedrock.x);
  chiselN.xy*=.886+.23*face*bedrock.x;
}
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
