// Millimetre fissures appear on both the bed and loose stone. Project a
// shared scan at a fixed physical scale. A local branch keeps distant
// mountain fragments well outside the cost of the second layer.
vec3 grainX=dFdx(mtPoint)*1.193,grainY=dFdy(mtPoint)*1.193;
if(mtPoint.x< -475.&&mtPoint.y>89.&&mtPoint.y<1020.&&dot(vViewPosition,vViewPosition)<25600.){
  float reach=(1.-smoothstep(63.,160.,length(vViewPosition)))*
    smoothstep(89.,201.,mtPoint.y)*(1.-smoothstep(726.,954.,mtPoint.y));
  float gravel=1.-smoothstep(24.,94.,length(vViewPosition));
  vec3 w=abs(mtFacet);
  w*=w;w*=w;w/=max(.001,dot(w,vec3(1.)));
  vec3 coord=mtPoint*1.193;
  vec3 grit=textureGrad(shelfMap,coord.zy,grainX.zy,grainY.zy).rgb*w.x+
            textureGrad(shelfMap,coord.xz,grainX.xz,grainY.xz).rgb*w.y+
            textureGrad(shelfMap,coord.xy,grainX.xy,grainY.xy).rgb*w.z;
  vec2 a=textureGrad(shelfNormal,coord.zy,grainX.zy,grainY.zy).xy*2.-1.;
  vec2 b=textureGrad(shelfNormal,coord.xz,grainX.xz,grainY.xz).xy*2.-1.;
  vec2 d=textureGrad(shelfNormal,coord.xy,grainX.xy,grainY.xy).xy*2.-1.;
  vec3 relief=vec3(0.,a.yx)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(d,0.)*w.z;
  float mica=clamp(dot(grit,vec3(1.23,1.76,.69)),.32,2.31);
  vec3 n=normal;
  vec3 ripples=mat3(viewMatrix)*relief;
  normal=normalize(n+reach*gravel*.91*(ripples-dot(ripples,n)*n));
  float sheen=clamp(mica*.38+.39,.57,.986);
  roughnessFactor=mix(roughnessFactor,sheen,gravel*reach);
  float soil=.47+.223*sin(mtPoint.x*.697+mtPoint.z*.521+.89*sin(mtPoint.z*1.12))+
    .237*cos(mtPoint.y*.813-mtPoint.z*.72+mtPoint.x*.27)+.137*sin(mtPoint.z*3.17-mtPoint.x*1.99+mtPoint.y*1.27);
  float bank=smoothstep(.173,.72,soil)*smoothstep(.215,.759,mtFacet.y);
  float sod=smoothstep(.42,.89,bank+.246*(mica-.96));
  vec3 turf=mix(vec3(.059,.061,.027),vec3(.221,.151,.058),smoothstep(.19,.82,soil));
  vec3 mineral=diffuseColor.rgb*mix(vec3(1.),vec3(.83,1.058,1.31),gravel*.72);
  // Patches of dry turf follow the exposed planes. Break up the lid
  // of a shelf with the same rock scan at a larger, wind-worn scale.
  vec2 plane=vec2(mtPoint.x*.79-mtPoint.z*.61,mtPoint.z*.79+mtPoint.x*.61+.42*mtPoint.y);
  vec2 slopeX=vec2(.79*grainX.x-.61*grainX.z,.79*grainX.z+.61*grainX.x+.42*grainX.y);
  vec2 slopeY=vec2(.79*grainY.x-.61*grainY.z,.79*grainY.z+.61*grainY.x+.42*grainY.y);
  vec3 splinters=textureGrad(shelfMap,plane*.198,slopeX*.166,slopeY*.166).rgb;
  float field=clamp(dot(splinters,vec3(1.52,1.69,1.21)),.29,2.1);
  float lee=smoothstep(.14,.71,mtFacet.y)*smoothstep(2.,19.,length(vViewPosition));
  vec3 weather=mix(mineral,turf,sod*.43);
  weather=mix(weather,weather*vec3(1.13,.968,.946)*field,lee*.804);
  diffuseColor.rgb=mix(diffuseColor.rgb,weather*mix(1.,mica,gravel*.98),reach);
}
