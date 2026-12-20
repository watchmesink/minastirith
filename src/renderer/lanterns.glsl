// A lamp index and 90 x 90 spherical depth map per emitter, generated
// by scripts/lanterns.mjs. All records and offsets count RGB texels.
uniform highp sampler2D lamplight;
uniform vec3 counterLamps[9];
uniform vec4 marketBounds;
uniform vec4 handLamp;
ivec3 lampBytes(int k){
  return ivec3(255.*texelFetch(lamplight,ivec2(k%1024,k/1024),0).rgb+.5);
}
float shadeAt(int start,ivec2 pos,float d){
  int k=pos.x+90*pos.y;
  float depth=float(lampBytes(start+k/3)[k%3])*.05;
  return smoothstep(-.062,.046,depth-d);
}
float flameShadow(int id,vec3 ray,float distanceToLight,float cosine){
  vec3 v=ray/dot(abs(ray),vec3(1.));
  vec2 oct=v.y>=0.?v.xz:(1.-abs(v.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),v.xz));
  vec2 st=clamp((oct*.5+.5)*90.-.5,0.,88.999);
  ivec2 ij=ivec2(st);
  vec2 f=fract(st);
  // Slope dependent offset for a quantised depth comparison. A fixed
  // large bias loses the short shadow of a cup on a workshop counter.
  float slope=min(.123,.039*(1.-cosine)/max(.14,cosine));
  float dist=distanceToLight*(.984-slope)-.036;
  int t=923648+id*2700;
  return mix(mix(shadeAt(t,ij,dist),shadeAt(t,ij+ivec2(1,0),dist),f.x),
             mix(shadeAt(t,ij+ivec2(0,1),dist),shadeAt(t,ij+ivec2(1),dist),f.x),f.y);
}
vec3 lamplitSurface(vec3 p,vec3 n,vec3 eye,vec3 albedo,float roughness,vec3 light){
  if(handLamp.w>0.){
    // The thin horn scatters the flame. The pan and bonnet block the
    // strongest vertical rays. End the pool before the rear of the shop.
    vec3 delta=handLamp.xyz-p;
    float d2=dot(delta,delta);
    if(d2<3.24){
      vec3 l=delta*inversesqrt(max(d2,.0001));
      float mask=1.-.86*smoothstep(.71,.91,abs(l.y));
      float falloff=(1.-smoothstep(1.87,3.24,d2))/(d2+.093);
      float nl=max(0.,dot(n,l));
      float sheen=pow(max(0.,dot(n,normalize(l+normalize(eye)))),mix(68.,7.,roughness));
      vec3 reflected=albedo*(.073+.927*nl)+.24*nl*sheen*(1.-roughness);
      light+=reflected*vec3(1.,.438,.133)*(.69*handLamp.w*mask*falloff);
    }
  }
  // Portable lamps share the positions of their glass in the market.
  // Their short pools end at the counter top and never reach the next stall.
  if(night&&distance(p,marketBounds.xyz)<marketBounds.w){
    for(int i=0;i<9;i++){
      vec3 delta=counterLamps[i]-p;
      float d2=dot(delta,delta);
      if(d2>=10.24)continue;
      float falloff=(1.-smoothstep(.17,.24,delta.y))*(1.-smoothstep(2.,10.24,d2));
      float diffuse=.105+.895*max(0.,dot(n,delta)*inversesqrt(d2+.001));
      light+=albedo*vec3(1.,.51,.18)*(.69*diffuse*falloff/(d2+.113));
    }
  }
  if(textureSize(lamplight,0).x<1024)return light;
  vec3 origin=vec3(420.,6.,336.);
  ivec3 cell=ivec3(floor((p+origin)/vec3(6.,5.25,5.25)));
  if(any(lessThan(cell,ivec3(0)))||any(greaterThanEqual(cell,ivec3(128,48,128))))return light;
  // Keep the pools of light along the terraces visible from the valley.
  float fade=night?1.-smoothstep(900.,1800.,dot(eye,eye)/1800.):
                   1.-smoothstep(144.,268.,dot(eye,eye)/268.);
  if(fade<=0.)return light;
  ivec3 head=lampBytes(cell.x+128*(cell.z+128*cell.y));
  int count=head.z%16;
  if(count==0)return light;
  int start=792576+head.x+256*head.y+65536*(head.z/16);
  vec3 sum=vec3(0.);
  for(int i=0;i<12;i++){
    if(i>=count)break;
    ivec3 index=lampBytes(start+i);
    if(index.z==0&&!night&&dusk<.5)continue;
    int id=index.x+256*index.y;
    int rec=786432+id*3;
    vec3 centre=vec3(lampBytes(rec)+lampBytes(rec+1)*256)/vec3(84.,96.,96.)-origin;
    vec3 delta=p-centre;
    vec3 data=vec3(lampBytes(rec+2));
    float d2=max(.0001,dot(delta,delta));
    float r=data.z*.05;
    if(d2>=r*r)continue;
    float d=sqrt(d2);
    vec3 toLamp=-delta/d;
    float nl=clamp(dot(toLamp,n),0.,1.);
    float border=1.-d2/(r*r);
    float shadow=flameShadow(id,delta,d,nl);
    float power=data.x*data.x*(1./3970.);
    // Pierced side panels transmit more than the opaque cap and pan.
    float throughGlass=1.-.83*smoothstep(.62,.986,abs(toLamp.y));
    float intensity=power*border*border*shadow*throughGlass/(d2+.289);
    vec3 halfRay=normalize(toLamp+normalize(eye));
    float spec=pow(max(0.,dot(n,halfRay)),mix(87.,7.,roughness));
    vec3 diffuse=albedo*(.108+.892*nl);
    sum+=intensity*(diffuse+.63*nl*spec*(1.-roughness));
  }
  // The eye adapts along the covered climb. Let that response fall
  // away before leaving either mouth, even when looking into the sun.
  float cover=smoothstep(191.,195.,p.y)*(1.-smoothstep(210.,215.,p.y))*
              (1.-smoothstep(97.,105.,p.x))*(1.-smoothstep(24.,32.,abs(p.z)))*
              smoothstep(36.,48.,p.x);
  float strength=mix(night?3.48:mix(1.82,2.68,dusk),3.17,cover);
  return light+sum*vec3(1.,.496,.169)*fade*strength;
}
