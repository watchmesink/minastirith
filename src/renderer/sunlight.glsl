// Camera-relative high-resolution shadows blend into the persistent city
// projection. The world-space penumbra grows with blocker separation.
uniform highp sampler2D localDepth;
uniform mat4 localMatrix;
uniform float localTexel;
uniform highp sampler2D valleyDepth;
uniform mat4 valleyMatrix;
uniform float valleyTexel;
uniform vec4 innerValley;
uniform vec4 outerValley[3];
uniform vec2 valleyOffset;
uniform bool reflectedView;
uniform float reflectedHeight;
uniform vec3 mirrorNormal;
// Change in projected depth for one UV unit on the receiver plane.
// The sign of camera Z is reversed by the orthographic projection.
vec2 receiverSlope(mat4 transform, vec3 n, float width, float depth) {
  vec3 projected=mat3(transform)*n;
  float cosine=-projected.z*depth;
  return projected.xy*(width*width/depth)/max(.19,cosine);
}
// All views are packed in the same texture. Work in integer pixels so
// PCF never crosses the join. The second component retains only distant
// blockers when the camera's fine contact cascade is available.
vec2 valleyFilter(vec2 uv, float z, vec2 slope, vec2 size, ivec2 start, float bias){
  vec2 delta=valleyOffset*(start.x==0?.682:1.);
  vec2 p=clamp(uv*size-.5+delta,vec2(0.),vec2(size-1.001));
  ivec2 base=ivec2(p)+start;
  vec2 f=fract(p);
  vec2 dz=slope/size;
  float centre=z+dot(delta-f,dz)-bias;
  vec4 expected=centre+vec4(0.,dz.x,dz.y,dz.x+dz.y);
  vec4 depths=vec4(texelFetch(valleyDepth,base,0).x,texelFetch(valleyDepth,base+ivec2(1,0),0).x,
                   texelFetch(valleyDepth,base+ivec2(0,1),0).x,texelFetch(valleyDepth,base+ivec2(1),0).x);
  vec4 occ=expected-shadowRange(depths);
  vec4 weight=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.y,1.-f.y,f.y,f.y);
  return vec2(dot(weight,step(vec4(0.),occ)),dot(weight,smoothstep(vec4(19.),vec4(43.),occ*14599.)));
}
float valleyVisibility(vec3 p, vec3 n, out float distant){
  distant=1.;
  vec3 q=(valleyMatrix*vec4(p,1.)).xyz;
  if(p.x>1800.){
    int i=p.z>0.?2:p.x<16700.?1:0;
    vec4 ref=outerValley[i];
    vec2 shape=vec2(i==0?2.:1.,1.);
    vec2 uv=(q.xy-ref.xy)*ref.w/shape;
    float z=q.z-ref.z;
    float rim=max(abs(uv.x),abs(uv.y));
    if(ref.w>0.&&rim<.5&&abs(z-.5)<.102){
      int offset=int(floor(1./valleyTexel+.5));
      int h=int(innerValley.w);
      int span=min(offset-h,h/4);
      ivec2 first=ivec2(offset+(i==0?0:i+1)*span,h);
      vec2 slope=receiverSlope(valleyMatrix,n,9060.,14599.)*shape/ref.w;
      float stepSize=9060./(ref.w*float(span));
      vec2 cover=valleyFilter(uv+.5,z,slope,shape*float(span),first,(.047+.149*stepSize)/14599.);
      cover*=1.-smoothstep(.428,.499,rim);
      distant=1.-.928*cover.y;
      return 1.-.928*cover.x;
    }
  }
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.5||q.z<=0.||q.z>1.)return 1.;
  vec2 local=(q.xy-innerValley.xy)*innerValley.z;
  float blend=smoothstep(.428,.497,max(abs(local.x),abs(local.y)));
  float size=floor(1./valleyTexel+.5);
  vec2 slope=receiverSlope(valleyMatrix,n,9060.,14599.);
  vec2 occ=vec2(0.);
  if(blend>.0)occ=valleyFilter(q.xy,q.z,slope,vec2(size),ivec2(0),.000039)*(1.-smoothstep(.46,.5,edge));
  if(blend<1.){
    vec2 close=valleyFilter(local+.5,q.z,slope/innerValley.z,vec2(innerValley.w),ivec2(int(size),0),.000011);
    occ=mix(close,occ,blend);
  }
  distant=1.-.928*occ.y;
  return 1.-.928*occ.x;
}
float sunVisibility(vec3 p, vec3 n, float city) {
  float distant=1.;
  if(valleyTexel>0.){
    // The Hill of Guard extends below the western ends of the first
    // five walls. Its projection must continue inside the city radius.
    float regional=valleyVisibility(p,n,distant);
    city=min(city,regional);
  }
  if(localTexel<=0.)return city;
  vec3 shadow=(localMatrix*vec4(p,1.)).xyz;
  float border=max(abs(shadow.x-.5),abs(shadow.y-.5));
  if(border>=.495||shadow.z<=0.||shadow.z>=1.)return city;
  float blocker=shadowRange(texture2D(localDepth,shadow.xy).r);
  float penumbra=clamp((shadow.z-blocker)*95.,0.,3.8);
  float radius=localTexel*(1.05+penumbra);
  vec2 slope=receiverSlope(localMatrix,n,82.,959.);
  float bias=.000051+.000013*penumbra+localTexel*length(slope)*.51;
  float value=0.;
  const vec2 rot=vec2(-.737369,.67549);
  float theta=6.283185*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 offset=vec2(cos(theta),sin(theta));
  for(int j=0;j<10;j++){
    vec2 uv=shadow.xy+offset*(radius*sqrt((float(j)+.5)*.1));
    value+=step(shadow.z+dot(uv-shadow.xy,slope)-bias,shadowRange(texture2D(localDepth,uv).r));
    offset=mat2(rot.x,rot.y,-rot.y,rot.x)*offset;
  }
  return mix(min(value*.1,distant),city,smoothstep(.38,.495,border));
}
