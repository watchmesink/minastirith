varying vec2 vUv;
uniform sampler2D frame, history, visibility;
uniform highp sampler2D depthMap;
uniform mat4 cameraWorld,previousClip;
uniform bool reproject, still;
uniform vec2 offsetUV;
uniform vec2 clipRange, tanFov, pixel;
uniform float historyBlend, reconstruction, woodland;
uniform bool ambient, hasHistory,hallLit;
uniform highp sampler2D peopleDepth;
uniform mat4 peopleMatrix;
uniform float peopleTexel;

float castShadow(vec3 world) {
  if(peopleTexel<=0.)return 0.;
  vec3 q=(peopleMatrix*vec4(world,1.)).xyz;
  float r=max(abs(q.x-.5),abs(q.y-.5));
  if(r>.49||q.z<=0.||q.z>=1.)return 0.;
  vec2 uv=q.xy/peopleTexel-.5;
  vec2 st=(floor(uv)+.5)*peopleTexel;
  vec2 d=vec2(peopleTexel,0.);
  vec4 samples=vec4(texture2D(peopleDepth,st).r,texture2D(peopleDepth,st+d.xy).r,
                    texture2D(peopleDepth,st+d.yx).r,texture2D(peopleDepth,st+d.xx).r);
  vec4 mask=step(shadowRange(samples),vec4(q.z-.00041));
  vec2 f=fract(uv);
  vec2 v=mix(mask.xz,mask.yw,f.x);
  return mix(v.x,v.y,f.y)*(1.-smoothstep(.36,.48,r));
}

vec3 readAO(float z,vec2 uv,bool actor) {
  if(!ambient) return vec3(1.,0.,0.);
  if(actor&&z<8.){
    // The city can integrate noise over time. For articulated faces,
    // use a spatial, depth-aware gather with continuous subtexel weights.
    ivec2 high=textureSize(visibility,0);
    vec2 origin=uv*vec2(high);
    vec4 total=vec4(.068,0.,0.,.068);
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
      ivec2 texel=clamp(ivec2(origin)+ivec2(i,j),ivec2(0),high-1);
      vec4 nearAO=texelFetch(visibility,texel,0);
      vec2 d=vec2(texel)+.5-origin;
      float w=max(0.,1.-.116*dot(d,d))*(1.-smoothstep(.007,.015+.012*z,abs(z-nearAO.y)));
      total+=vec4(nearAO.xzw,1.)*w;
    }
    return total.rgb/total.a;
  }
  vec3 total=vec3(.14,0.,0.);
  float sum=.14;
  for(int i=0;i<5;i++){
    vec2 offset = i==4 ? vec2(0.) : vec2(i<2?-1.:1., (i==0||i==3)?-1.:1.);
    vec4 sampleAO=texture2D(visibility,uv+pixel*offset*1.38);
    float w=(i==4?1.65:1.)*(1.-smoothstep(.018,.14,abs(sampleAO.y-z)/max(.1,z)));
    total+=w*sampleAO.xzw;
    sum+=w;
  }
  return total/sum;
}

// A short layer of damp air below the canopy. A forward phase makes
// openings between branches brighten as the eye turns towards the sun.
// Shaded regions still receive diffuse skylight. Both the distant sky
// and the next ridge are seen through the same layer as the leaves.
vec3 inWood(vec3 light,vec3 ray,float shadow){
  float len=length(ray);
  vec3 dir=ray/len;
  float mu=clamp(dot(dir,sunDirection),-1.,1.);
  float end=min(len,41.);
  float humid=(.28+.72*(1.-smoothstep(.21,.49,sunDirection.y)))*woodland;
  float optical=humid*.0027*end;
  float phase=.464/(pow(1.5625-1.5*mu,1.5)+.063);
  vec3 air=horizon*vec3(.118,.129,.15);
  float clear=sunThroughCloud(cameraWorld[3].xyz+.46*end*dir,sunDirection);
  vec3 beam=sunTint*(.118+.39*phase)*clear*(1.-shadow);
  return mix(air+beam,light,exp(-optical));
}

vec3 scatter(vec3 light,vec3 ray,float shadow) {
  float distanceToPoint=length(ray);
  float facing=max(0.,dot(ray/distanceToPoint,sunDirection));
  vec3 transmission=valleyAir(cameraWorld[3].xyz,ray,distanceToPoint,sunDirection.y,dusk);
  vec3 farAir;
  vec3 scatterColor=pathRadiance(distanceToPoint,facing,dusk,sunTint,horizon,farAir);
  // Integrate the photographed cloud field along longer paths. The
  // short-range shadow volume from the city refines the first metres.
  float shafts=1.;
  if(distanceToPoint>184.&&cloudStrength>0.){
    vec3 eye=cameraWorld[3].xyz;
    // Two-point Gauss quadrature while translating. Stop to integrate
    // finer gaps in broken cloud at the native sensor resolution.
    float t=0.;
    if(reproject){
      t=.5*(sunThroughCloud(eye+ray*.211324865,sunDirection)
           +sunThroughCloud(eye+ray*.788675135,sunDirection));
    }else{
      for(int i=0;i<5;i++)t+=.2*sunThroughCloud(eye+ray*((float(i)+.5)*.2),sunDirection);
    }
    shafts=mix(1.,t,smoothstep(184.,625.,distanceToPoint));
  }
  scatterColor*=mix(.53,1.,shafts)*(1.-shadow*mix(.47,.8,facing));
  vec3 result=light*transmission+scatterColor*(1.-transmission);
  float mist=(1.-exp(-min(distanceToPoint,280.)*.00043))*(1.-shadow);
  result+=sunTint*mist*(.048+.36*pow(facing,8.));
  // The deep side windows carve the dust into shafts. Integrate only
  // the sunlit length up to the receiver, using the close shadow map.
  if(hallLit){
    float inside=min(distanceToPoint,47.);
    float lit=inside*(1.-shadow);
    result=result*exp(-.002*inside)+vec3(.000135,.000134,.000129)*fillTint*inside;
    result+=sunTint*lit*(.0026+.007*pow(facing,4.));
  }
  return result;
}

// Separable cubic Hermite weights. Collapse the two positive middle
// samples in each dimension into one filtered lookup and omit the
// four very small corner terms, renormalising the remaining five.
vec4 historyAt(vec2 uv) {
  vec2 extent=vec2(textureSize(history,0)),p=uv*extent-.5;
  vec2 st=floor(p)+.5,f=fract(p);
  float slope=-.41-.08*reconstruction;
  vec2 w0=slope*f*(1.-f)*(1.-f),w3=slope*f*f*(1.-f);
  vec2 w2=f*f*(3.-2.*f)-w0;
  vec2 sum=1.-w0-w3;
  vec2 mid=(st+w2/sum)/extent;
  vec2 lo=(st-1.)/extent,hi=(st+2.)/extent;
  vec4 c=texture2D(history,mid)*sum.x*sum.y;
  c+=sum.y*(w0.x*texture2D(history,vec2(lo.x,mid.y))+w3.x*texture2D(history,vec2(hi.x,mid.y)));
  c+=sum.x*(w0.y*texture2D(history,vec2(mid.x,lo.y))+w3.y*texture2D(history,vec2(mid.x,hi.y)));
  return c/(sum.x+sum.y-sum.x*sum.y);
}

void main(){
#ifdef SHADE_FLIGHT
  // This is the centre of a shaded input sample. The frustum was
  // jittered when drawing the geometry, so undo that shift on the ray.
  vec2 uv=vUv,eyeUV=vUv-offsetUV;
  vec2 sampleUV=uv;
#else
  vec2 uv=vUv+offsetUV,eyeUV=vUv;
  vec2 p=uv/pixel-.5;
  vec2 f=fract(p);
  vec2 sampleUV=reproject?uv+pixel*(.56+.22*reconstruction)*(f*f*(3.-2.*f)-f):uv;
#endif
  vec4 source=texture2D(frame,sampleUV);
  vec3 rgb=source.rgb;
  bool actor=source.a<.1;
  float raw=texture2D(depthMap,uv).r;
  float z=eyeDistance(raw,clipRange);
  vec3 eye=vec3((eyeUV*2.-1.)*tanFov,-1.)*z;
#ifndef SHADED_INPUT
  vec3 path=mat3(cameraWorld)*eye;
  bool grove=ambient&&woodland>0.;
  if(!atHorizon(raw)){
    vec3 masks=readAO(z,uv,actor);
    float lit=smoothstep(.18,1.,dot(rgb,vec3(.2126,.7152,.0722)));
    rgb*=mix(pow(masks.x,1.67),masks.x,.75*lit);
    rgb+=vec3(.62,.52,.41)*sqrt(max(vec3(0.),source.rgb))*min(.19,masks.z);
    float shade=actor?0.:castShadow(cameraWorld[3].xyz+path);
    rgb*=1.-shade*(.25+.51*smoothstep(.032,.33,dot(rgb,vec3(.21,.72,.07))));
    rgb=scatter(rgb,path,grove?0.:masks.y);
    if(grove)rgb=inWood(rgb,path,masks.y);
  }else if(grove){
    rgb=inWood(rgb,path,texture2D(visibility,uv).b);
  }
#endif
#ifdef SHADE_FLIGHT
  gl_FragColor=vec4(min(rgb,vec3(96.)),source.a);
#else
  if(hasHistory&&still){
    // These are independent subpixel measurements of one instant. A
    // different depth or an actor hitting only one tap is real coverage.
    rgb=mix(min(rgb,vec3(96.)),texture2D(history,vUv).rgb,historyBlend);
  }else if(hasHistory&&!actor){
    // During a glide, find the same surface point in the last frame.
    // Reconstruct at display resolution, even when shading fewer pixels.
    // Actor motion cannot be inferred from camera motion alone.
    vec4 clip=previousClip*vec4(eye,1.);
    vec2 oldUV=reproject?.5+.5*clip.xy/max(.01,clip.w):vUv;
    vec4 prev=reproject?historyAt(oldUV):texture2D(history,oldUV);
    vec3 l=texture2D(frame,sampleUV-vec2(pixel.x,0.)).rgb;
    vec3 r=texture2D(frame,sampleUV+vec2(pixel.x,0.)).rgb;
    vec3 t=texture2D(frame,sampleUV+vec2(0.,pixel.y)).rgb;
    vec3 b=texture2D(frame,sampleUV-vec2(0.,pixel.y)).rgb;
    vec3 lo=min(rgb,min(min(l,r),min(t,b)));
    vec3 hi=max(rgb,max(max(l,r),max(t,b)));
    float diff=abs(prev.a-z)/max(z,.1);
    float allowance=0.;
    float blend=step(0.,prev.a)*historyBlend*mix(1.,.68,smoothstep(.035,.32,diff));
    if(reproject){
      // Read unmixed signed depth at the nearest history pixel. Filtering
      // alpha across a skyline would make the depth test fail at every edge.
      float expected=clip.w;
      float depth=texelFetch(history,clamp(ivec2(oldUV*vec2(textureSize(history,0))),ivec2(0),textureSize(history,0)-1),0).a;
      float disagreement=abs(depth-expected)/max(.1,expected);
      float speed=length((vUv-oldUV)/pixel);
      float offscreen=max(abs(oldUV.x-.5),abs(oldUV.y-.5));
      // Rotation has no parallax. Alternating between a thin branch
      // and the distant sky is then useful subpixel coverage, even though
      // the centre depths differ. Reject it again after a translation.
      vec4 atInfinity=previousClip*vec4(eye,0.);
      float parallax=length((oldUV-.5-.5*atInfinity.xy/max(.01,atInfinity.w))/pixel);
      float edge=smoothstep(.02,.69,parallax);
      float travel=0.;
      if(reconstruction>0.){
        // The view ray projects to the same point at infinity for both
        // surfaces. The translation term varies with inverse depth. Use
        // their difference so a newly exposed sky pixel can discard a
        // nearby branch, even when the sky itself has no parallax.
        vec4 translation=previousClip[3];
        vec2 rotated=atInfinity.xy/max(.01,atInfinity.w);
        vec2 displacement=.5*(translation.xy-rotated*translation.w)/pixel;
        float separation=length(displacement)*abs(1./max(.01,expected)-1./max(.01,depth));
        edge=mix(edge,smoothstep(.055,1.16,separation),reconstruction);
        travel=smoothstep(.04,1.37,max(parallax,separation));
        allowance=(.09-.05*travel)*reconstruction;
      }
      float reject=smoothstep(.025,.13,disagreement)*mix(.1-.08*reconstruction,1.,edge);
      float valid=step(0.,depth)*(1.-step(.5,offscreen))*(1.-reject);
      float support=valid*(1.-smoothstep(3.,29.,speed));
      blend=support*historyBlend;
      if(reconstruction>0.){
        // A sample near the output pixel centre is a better measurement
        // than a mixture of four neighbours. Keep the older estimate
        // near the corners of the input footprint. Reject disocclusions
        // with the same signed depth and parallax tests as above.
        vec2 delta=min(f,1.-f);
        // A sideways step uncovers the far edge of a column before
        // every shading sample lands on it. Broaden the footprint
        // slightly and favour the newly measured surface during travel.
        float mass=(1.18+.65*travel)*exp2(-(8.-travel)*dot(delta,delta));
        float update=clamp((1.-historyBlend)*mass,.028,.836);
        float stable=1.-smoothstep(.25,10.,speed);
        blend=mix(blend,support*(1.-update),stable*reconstruction);
        // Reuse the four taps already needed to clip history. Limit
        // the high frequencies at silhouettes and across the far haze.
        vec3 residual=source.rgb-.25*(l+r+t+b);
        vec3 limit=max(rgb,vec3(0.));
        float gain=reconstruction*(.105+(.18-.08*travel)*stable)*(1.-smoothstep(2600.,8000.,z));
        rgb+=clamp(residual*gain,-.31*limit,.38*limit);
      }
    }
    vec3 previous=clamp(prev.rgb,lo*(.78-allowance)-.014,hi*(1.19+allowance)+.016);
    vec3 linear=mix(rgb,previous,blend);
    if(reconstruction>0.){
      // Limit bright trails across dark openings by averaging in
      // square-root space before returning to linear radiance.
      // A settled camera still integrates independent linear samples.
      vec3 compressed=mix(sqrt(max(rgb,vec3(0.))),sqrt(max(previous,vec3(0.))),blend);
      rgb=mix(linear,compressed*compressed,reconstruction);
    }else rgb=linear;
  }
  gl_FragColor=vec4(min(rgb,vec3(96.)),actor?-z:z);
#endif
}
