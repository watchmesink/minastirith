// 27 plain courses and the cap at the top of the 2k survey. The ridge is
// modelled separately. Move entire courses along the eave, keeping the
// bevel, cavity, colour, height and shadow of each overlap registered.
float course=vMapUv.y*29.;
float row=floor(course);
float hash=fract(row*.1031);
hash=fract(hash*(hash+33.33)*(hash+7.123));
float pick=mod(row*7.+floor(row/27.)*3.,27.);
float stride=.908+.194*fract(13.99*hash);
vec2 slateUV=vec2(vMapUv.x*stride+hash,(pick+fract(course))/29.);
vec2 gradX=dFdx(vMapUv)*vec2(stride,1.);
vec2 gradY=dFdy(vMapUv)*vec2(stride,1.);
float px=max(length(gradX),length(gradY));
float bevel=1.-smoothstep(.003,.016,px);
vec3 slateSample=textureGrad(roughnessMap,slateUV,gradX,gradY).rgb;
vec3 slateFace=normalize(cross(dFdx(mtPoint),dFdy(mtPoint)));
if(bevel>.005){
  // Intersect the ray with the measured relief around its mean bed.
  // Limit grazing displacement before it can cross more than one lip.
  vec3 n=slateFace;
  vec3 r=normalize(cameraPosition-mtPoint);
  vec3 axis=cross(vec3(0.,1.,0.),n);
  axis=dot(axis,axis)<.00001?vec3(1.,0.,0.):normalize(axis);
  vec2 slope=vec2(dot(r,axis),dot(r,cross(n,axis)));
  vec2 slide=bevel*.073*slope*vec2(stride,1.)/max(.245,dot(n,r));
  vec2 shift=slide*(slateSample.b-.374);
  float parity=textureGrad(roughnessMap,slateUV+shift,gradX,gradY).b;
  slateUV+=.5*(shift+slide*(parity-.374));
  slateSample=textureGrad(roughnessMap,slateUV,gradX,gradY).rgb;
}
vec3 slateColor=textureGrad(map,slateUV,gradX,gradY).rgb;
vec3 slateNormal=textureGrad(normalMap,slateUV,gradX,gradY).rgb;
slateNormal.xy=(slateNormal.xy-vec2(.439,.447))*mix(1.48,2.04,bevel);
slateNormal.z=max(.27,slateNormal.z*2.-1.);
float inclusion=fract(5.421*hash);
float burnish=smoothstep(.26,.47,slateSample.b);
float lichen=smoothstep(.054,.16,slateColor.r-slateColor.b);
float cavity=smoothstep(.23,.88,slateSample.r);
vec3 tileTone=mix(vec3(.76,.88,.979),vec3(1.113,1.082,.989),inclusion);
// Resolve longer stains along the fall line continuously across courses.
// The scan itself supplies shorter changes in the finish of each tile.
vec2 incline=vMapUv*vec2(1.482,.128);
float stain=texture2D(weatherMap,incline+.036*sin(vMapUv.y*.77+vMapUv.x*1.15)).r;
float flow=smoothstep(.14,.433,stain+.41*texture2D(weatherMap,vMapUv*.481).b);
vec3 slate=slateColor*mix(.42,1.08,cavity)*tileTone;
slate*=mix(vec3(.768,.784,.823),vec3(1.217,1.168,1.062),flow);
diffuseColor.rgb*=slate*vec3(1.051,1.036,1.052);
