import{M as ne,a as ke,O as no,B as je,F as ue,U as ro,W as Ct,D as Eo,S as wt,N as Xs,b as os,H as Qs,V as me,c as F,d as ct,P as Zs,e as Z,R as ss,f as Ne,g as vi,A as wn,C as kn,h as Ce,i as Zt,L as qt,j as Mn,k as bo,l as is,m as Js,n as pa,o as ua,p as bt,q as Tn,I as ze,r as bi,s as Sn,t as zo,u as ma,v as ei,w as ga,x as lo,y as zn,T as An,z as _s,E as va,G as En,J as To,K as ba,Q as ht,X as xt,Y as Vt,Z as Pn,_ as Dn,$ as Dt,a0 as xa,a1 as ti,a2 as Ln,a3 as Rn,a4 as gt,a5 as _n,a6 as Cn,a7 as jn,a8 as Fn,a9 as Wo,aa as Ko,ab as Nn,ac as Ao,ad as On,ae as ps,af as In,ag as xo,ah as Hn,ai as Un,aj as Gn,ak as Vn,al as qn,am as vt,an as $n,ao as Bn,ap as Wn,aq as Kn,ar as ya,as as Yn,at as Cs,au as xi,av as yi,aw as wi,ax as ki,ay as Xn,az as Qn,aA as yt,aB as Zn,aC as wa,aD as Jn,aE as er,aF as tr,aG as ka,aH as Ma,aI as or,aJ as sr,aK as ir,aL as Ta,aM as Sa,aN as za,aO as ar,aP as eo,aQ as Jt,aR as Mi,aS as nr,aT as Ti,aU as rr,aV as it,aW as lr,aX as cr,aY as hr,aZ as dr}from"./three-DCHBT6Sd.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))s(o);new MutationObserver(o=>{for(const i of o)if(i.type==="childList")for(const a of i.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&s(a)}).observe(document,{childList:!0,subtree:!0});function t(o){const i={};return o.integrity&&(i.integrity=o.integrity),o.referrerPolicy&&(i.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?i.credentials="include":o.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function s(o){if(o.ep)return;o.ep=!0;const i=t(o);fetch(o.href,i)}})();const Aa=(r,e)=>r.groupOrder-e.groupOrder||r.renderOrder-e.renderOrder,fr=(r,e)=>Aa(r,e)||r.material.id-e.material.id||e.z-r.z||r.id-e.id,pr=(r,e)=>Aa(r,e)||r.z-e.z||r.id-e.id;function Lt(r,e){r.reversedDepth!==e&&(Object.assign(r,{_reversedDepth:e}),r.updateProjectionMatrix())}const ur=new ne().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),mr=new ne().set(.5,0,0,.5,0,.5,0,.5,0,0,-1,1,0,0,0,1),oi=r=>r?mr:ur,Po=`
float shadowRange(float raw) {
#ifdef USE_REVERSED_DEPTH_BUFFER
  return 1.-raw;
#else
  return raw;
#endif
}
vec4 shadowRange(vec4 raw) {
#ifdef USE_REVERSED_DEPTH_BUFFER
  return 1.-raw;
#else
  return raw;
#endif
}
bool atHorizon(float raw) {
#ifdef USE_REVERSED_DEPTH_BUFFER
  return raw==0.;
#else
  return raw==1.;
#endif
}
// Avoid subtracting the reversed sample from 1. That subtraction
// would lose almost all available precision at the far end of the river.
float eyeDistance(float raw,vec2 limits) {
  float ratio=limits.x/limits.y;
#ifdef USE_REVERSED_DEPTH_BUFFER
  return limits.x/(ratio+raw*(1.-ratio));
#else
  return limits.x/((1.-raw)+raw*ratio);
#endif
}
`,si=`
#ifdef USE_REVERSED_DEPTH_BUFFER
  gl_Position.z=0.;
#else
  gl_Position.z=gl_Position.w;
#endif
`,gr=new no(-1,1,1,-1,0,1);class vr extends je{constructor(){super(),this.setAttribute("position",new ue([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new ue([0,2,0,0,2,0],2))}}const br=new vr;class xr{constructor(e){this._mesh=new ke(br,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,gr)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}const yr=`
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy,0.,1.);
}`;function ii(r,e){if(!e?.texture.generateMipmaps){r.setRenderTarget(e);return}e.texture.generateMipmaps=!1;try{r.setRenderTarget(e)}finally{e.texture.generateMipmaps=!0}}class st{material;quad;constructor(e,t,s){this.material=new wt({name:e,uniforms:s,vertexShader:yr,fragmentShader:t,depthTest:!1,depthWrite:!1,blending:Xs,toneMapped:!1}),this.quad=new xr(this.material)}draw(e,t){ii(e,t),this.quad.render(e)}dispose(){this.quad.dispose(),this.material.dispose()}}function Be(r,e,t=!1,s=ro){const o=new Ct(1,1,{type:e,depthBuffer:t,generateMipmaps:!1});return t&&(o.depthTexture=new Eo(1,1,s)),o.texture.name=r,o}const wr=`
#include <packing>
${Po}
uniform highp sampler2D sceneDepth;
uniform highp sampler2D sunDepth;
uniform sampler2D radiance;
uniform bool inRoom,inGrove;
uniform highp sampler2D valleyDepth;
uniform mat4 viewToValley;
uniform float farSize;
uniform vec2 pixel, clipRange, tanFov;
uniform mat4 viewToSun;
uniform int taps, fogSteps;
uniform float rotation;
varying vec2 vUv;

vec3 unproject(vec2 uv) {
  // Work on exact texel centres. At half resolution vUv lies on a
  // boundary between full-res samples, which otherwise corrupts tangents.
  vec2 index=clamp(floor(uv/pixel),vec2(0.),1./pixel-1.);
  uv=(index+.5)*pixel;
  float depth=texelFetch(sceneDepth,ivec2(index),0).x;
  float z=eyeDistance(depth,clipRange);
  return vec3((2. * uv - 1.) * tanFov * z, -z);
}
vec3 tangentAt(vec3 p, vec2 stepUV) {
  vec2 centre=(floor(vUv/pixel)+.5)*pixel;
  vec3 a = unproject(centre + stepUV) - p;
  vec3 b = p - unproject(centre - stepUV);
  return abs(a.z) < abs(b.z) ? a : b;
}
// Inside a grove, the local 82 m sun map includes the holes between
// branches. Stop at the visible surface. Only the part inside the map
// contributes to the estimate. A screen edge cannot block the sun.
float throughBranches(vec3 ray,float jitter) {
  float len=length(ray);
  float limit=min(41.,len);
  vec3 increment=mat3(viewToSun)*ray*(limit/(len*float(fogSteps)));
  vec3 q=viewToSun[3].xyz+jitter*increment;
  float shadow=0.,weight=0.;
  for(int j=0;j<32;j++){
    if(j>=fogSteps)break;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    if(edge<.5&&q.z>0.&&q.z<1.){
      // Reduce the contribution near the edge of the cascade smoothly.
      float w=(1.-smoothstep(.428,.499,edge))*(1.-.39*(float(j)+jitter)/float(fogSteps));
      shadow+=w*step(shadowRange(textureLod(sunDepth,q.xy,0.).x)+.000042,q.z);
      weight+=w;
    }
    q+=increment;
  }
  return shadow/max(.001,weight);
}
// Integrate extinction through the cached city and landscape shadows.
// Samples share a random phase, so changing the count during flight
// never changes the start or end of the participating layer.
float lightPath(vec3 p,float jitter){
  if(fogSteps==0)return 0.;
  if(inGrove)return throughBranches(p,jitter);
  float len=length(p);
  float reach=min(inRoom?47.:4560.,len);
  vec3 stepRay=p*(reach/(len*float(fogSteps)));
  vec3 delta=mat3(viewToSun)*stepRay;
  vec3 q=viewToSun[3].xyz+delta*jitter;
  vec3 regional=mat3(viewToValley)*stepRay;
  vec3 v=viewToValley[3].xyz+regional*jitter;
  float shade=0.;
  for(int i=0;i<32;i++) {
    if(i>=fogSteps)break;
    float dark=0.;
    if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.&&q.z>0.&&q.z<1.) {
      vec4 value=textureLod(sunDepth,q.xy,0.);
      // Three projects native sun depth. The local cascade already uses physical range.
      dark=step(shadowRange(inRoom?value.r:unpackRGBAToDepth(value))+.000085,inRoom?q.z:shadowRange(q.z));
    }else if(inRoom)dark=1.;
    // Outside the city, the high mountain can still intercept the
    // sunlight. Use the wider projection of the same atlas used to
    // shade the fields. Its light-space Z spans 14,599 metres.
    if(!inRoom&&farSize>0.&&min(v.x,v.y)>0.&&max(v.x,v.y)<1.&&v.z>0.&&v.z<1.){
      float ground=shadowRange(texelFetch(valleyDepth,ivec2(v.xy*farSize),0).r);
      dark=max(dark,step(ground+.000139,v.z));
    }
    shade+=dark;
    q+=delta;v+=regional;
  }
  return shade/float(fogSteps);
}
void main() {
  vec3 p=unproject(vUv);
  float depth=-p.z;
  float seed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+rotation);
  float shadow=lightPath(p,seed);
  float ao=1., bounce=0.;
  // A ruin at 24 km can still span dozens of pixels through a long
  // lens. Fade contact shading with the footprint of a sensor pixel.
  float footprint=depth*2.*tanFov.y*pixel.y;
  float unresolved=min(smoothstep(2600.,5500.,depth),smoothstep(1.74,3.49,footprint));
  if(unresolved<1.&&depth<clipRange.y-.1) {
    vec3 n=cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y)));
    n*=inversesqrt(max(dot(n,n),1.e-16));
    // Half resolution is ample for the city. The actor layer does not
    // accumulate previous frames, so narrow the search to the head and
    // shoulders and use more independent directions in every exposure.
    bool subject=depth<8.&&texelFetch(radiance,ivec2(floor(vUv/pixel)),0).a<.1;
    int count=subject?16:taps;
    float radius=subject?clamp(depth*.093,.114,.64):clamp(depth*.046,.64,29.);
    if(subject)seed=fract(seed-rotation);
    vec2 extent=min(vec2(.17),radius/(2.*depth*tanFov));
    float angle=6.2831853*seed;
    vec2 dir=vec2(cos(angle),sin(angle));
    float sum=0.;
    for(int j=0;j<16;j++){
      if(j>=count)break;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      float t=(float(j)+.6)/float(count);
      vec2 uv=(floor(vUv/pixel)+.5)*pixel+dir*extent*t*(.4+.6*t);
      vec3 delta=unproject(uv)-p;
      float d2=dot(delta,delta);
      float d=max(0.,dot(n,delta)*inversesqrt(max(.000001,d2))-.084);
      float weight=d*max(0.,1.-d2/(radius*radius));
      sum+=weight;
      // A finite-radius, single diffuse bounce. Exclude the sky and clip
      // specular highlights so the river cannot light the opposite shore.
      vec3 colour=texture2D(radiance,uv).rgb;
      bounce+=weight*min(.85,dot(colour,vec3(.27,.59,.14)));
    }
    bounce*=2.4*(1.-smoothstep(180.,720.,depth))/float(count);
    ao=mix(clamp(1.-sum*(subject?2.64:3.37)/float(count),.32,1.),1.,unresolved);
  }
  gl_FragColor=vec4(ao,depth,shadow,bounce);
}`;class kr{constructor(e){this.camera=e,this.target.texture.magFilter=this.target.texture.minFilter=os}enabled=!0;target=Be("Visibility, depth and shadowed air",Qs);uniforms={radiance:{value:null},sceneDepth:{value:null},sunDepth:{value:null},pixel:{value:new me},clipRange:{value:new me},tanFov:{value:new me},valleyDepth:{value:null},farSize:{value:0},viewToValley:{value:new ne},inRoom:{value:!1},inGrove:{value:!1},viewToSun:{value:new ne},taps:{value:10},fogSteps:{value:0},rotation:{value:0}};pass=new st("Street shadows and shafts",wr,this.uniforms);quality="balanced";get texture(){return this.target.texture}configure(e,t){this.enabled=t&&e!=="low",this.quality=e,this.uniforms.taps.value=e==="high"?16:10}setSize(e,t){this.uniforms.pixel.value.set(1/e,1/t),this.target.setSize(Math.ceil(e/2),Math.ceil(t/2))}render(e,t,s,o,i,a){const l=this.camera.projectionMatrix.elements,n=this.uniforms;n.sceneDepth.value=t.depthTexture,n.radiance.value=t.texture,n.clipRange.value.set(this.camera.near,this.camera.far),n.tanFov.value.set(1/l[0],1/l[5]),n.sunDepth.value=s.shadow.map?.texture??null,n.viewToSun.value.multiplyMatrices(s.shadow.matrix,this.camera.matrixWorld),n.valleyDepth.value=a?.valleyDepth.value??null;const c=a?.valleyTexel.value??0;n.farSize.value=c>0&&n.valleyDepth.value?Math.round(1/c):0,a&&n.viewToValley.value.multiplyMatrices(a.valleyMatrix.value,this.camera.matrixWorld);const h=n.farSize.value>0;n.fogSteps.value=n.sunDepth.value?o?h?5:0:this.quality==="high"?h?24:16:h?14:9:0,n.inRoom.value=!!a?.hallLit.value&&a.localTexel.value>0,n.inGrove.value=!!a&&a.woodland.value>0&&a.localTexel.value>0,(n.inRoom.value||n.inGrove.value)&&(n.sunDepth.value=a.localDepth.value,n.viewToSun.value.multiplyMatrices(a.localMatrix.value,this.camera.matrixWorld),n.fogSteps.value=o?n.inGrove.value?9:14:this.quality==="high"?32:24),n.taps.value=o?6:this.quality==="high"?16:10,n.rotation.value=i,this.pass.draw(e,this.target)}dispose(){this.pass.dispose(),this.target.dispose()}}const ai=[{center:new F(42,213.98,0),radius:3.4,jets:16,outlet:1.15,fall:1.835,rise:1.06,reach:.81,variation:.08,spout:2.28},{center:new F(281,.916,-5.3),radius:1.6,jets:6,outlet:.75,fall:1.407,rise:.037,reach:.4,variation:0,spout:1.464}],Mr=[...ai,{center:new F(202.8*Math.cos(.64),71.104+.866,202.8*Math.sin(.64)),radius:.88},{center:new F(1111,.766,-16.8),radius:1.415}],Tr=`
  ${Po}
  attribute vec3 scatter;
  uniform float time, screenHeight, duration, fall, rise, outlet, spout;
  uniform vec2 reach;
  uniform float localTexel;
  uniform highp sampler2D localDepth;
  uniform mat4 localMatrix;
  varying vec4 drop;
  void main(){
    // Streams, secondary drops and the central upward plume all follow
    // free fall, y(t) = y0 + v0*t - g*t*t/2, with independent phase.
    float a=position.x, mode=position.z;
    vec2 axis=vec2(cos(a),sin(a));
    float radius=reach.x+reach.y*sin(3.*a);
    float k=scatter.x;
    float f=fract(position.y+time/duration);
    float diameter=.031;
    float opacity=.39;
    vec3 p;
    if(mode<.5){
      vec2 side=vec2(-axis.y,axis.x);
      float speed=rise-2.*(fall+rise)*f;
      float spread=.011+.018*f+.036*f*f*smoothstep(.31,.88,k);
      vec2 xz=axis*(outlet+f*radius)+(axis*scatter.y+side*scatter.z)*spread;
      float h=fall+rise*f-(fall+rise)*f*f;
      p=vec3(xz.x,h,xz.y);
      diameter*=mix(1.69,.5,k)*inversesqrt(1.+.75*abs(speed));
      opacity*=.44+.56*k;
    }else if(mode<1.5){
      float flight=.13+.24*k;
      f=fract(position.y+time/flight);
      vec2 xz=axis*(outlet+radius)+scatter.yz*(.046+.29*f);
      float h=.004+4.905*flight*flight*f*(1.-f);
      p=vec3(xz.x,h,xz.y);
      diameter=.009+.014*abs(scatter.y);
      opacity=.54-.29*f;
    }else if(mode>2.5){
      // Bare branch tips over the outer basin, in pool coordinates.
      // The pendant grows for part of a cycle, then separates and falls.
      // The same clock, offset and drop height drive the rings on the pool.
      float period=position.y;
      float elapsed=mod(time+position.x,period);
      float tip=scatter.y;
      p=scatter;
      f=clamp(elapsed/sqrt(tip/4.905),0.,1.);
      p.y=tip-4.905*elapsed*elapsed;
      if(elapsed>sqrt(tip/4.905)){
        p.y=tip;
        diameter=.025*smoothstep(.82,period,elapsed);
      }else{
        diameter=.025;
      }
      opacity=mode>3.5?.42:.91;
      if(mode>3.5)diameter*=.57;
    }else{
      float flight=.59+.18*k;
      f=fract(position.y+time/flight);
      vec2 xz=axis*(.012+.063*scatter.y+.27*f*k)+.035*f*scatter.yz;
      float h=spout+4.905*flight*flight*f*(1.-f)-(spout-fall)*f;
      p=vec3(xz.x,h,xz.y);
      diameter=.016+.039*(1.-k);
      opacity=.26;
    }
    vec4 world=modelMatrix*vec4(p,1.);
    float sun=1.;
    if(localTexel>0.){
      vec3 s=(localMatrix*world).xyz;
      if(max(abs(s.x-.5),abs(s.y-.5))<.49)
        sun=step(s.z-.0004,shadowRange(texture2D(localDepth,s.xy).r));
    }
    vec4 eye=viewMatrix*world;
    float size=.5*screenHeight*projectionMatrix[1][1]*diameter/max(.07,-eye.z);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(size,1.,52.);
    float sparkle=sin(34.*f+scatter.y*317.);
    drop=vec4(opacity*min(1.,size),sparkle,sun,mode);
  }`,Sr=`
  varying vec4 drop;
  uniform vec3 sunTint, sunDirection, horizon;
  void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float rr=dot(q,q);
    if(rr>1.)discard;
    vec3 n=vec3(q.x,-q.y,sqrt(max(.0001,1.-rr)));
    vec3 v=vec3(0.,0.,1.);
    vec3 light=mat3(viewMatrix)*sunDirection;
    float alignment=max(0.,dot(light,reflect(-v,n)));
    float glint=pow(alignment,48.)+pow(alignment,9.)*.27;
    float flicker=smoothstep(.88,1.,drop.y);
    float core=drop.w<.5?.23:.63;
    vec3 c=mix(vec3(.058,.102,.121),horizon,clamp(core+.31*n.y+.29*rr,.09,1.));
    c*=.45+.42*drop.z+.21*drop.y;
    c+=sunTint*drop.z*(glint*6.2+.47*flicker);
    float a=(1.-smoothstep(.36,1.,rr))*drop.x;
    gl_FragColor=vec4(c,a);
  }`;function zr(r,e){let t=4719;const s=()=>(t=Math.imul(1664525,t)+1013904223>>>0)/4294967296,o=[],i=[];if(r===ai[0])for(const c of[0,.037])o.push(.604-c,1.817,c?4:3,1.239-c,2.224,c?4:3),i.push(-.8,2.36,1.38,-.34,2.29,-1.74);for(let c=0;c<512;c++)for(let h=0;h<r.jets;h++){const d=c%8===0?1:c%8===1?2:0,f=2*Math.PI*(h+(d===2?s():0))/r.jets;o.push(f,s(),d),i.push(s(),s()*2-1,s()*2-1)}const a=new je;a.setAttribute("position",new ue(o,3)),a.setAttribute("scatter",new ue(i,3)),a.boundingSphere=new ct(new F(0,1.3,0),r.radius+.72);const l=new wt({name:"Fountain droplets",vertexShader:Tr,fragmentShader:Sr,transparent:!0,depthWrite:!1,uniforms:{time:e.time,sunDirection:e.sunDirection,sunTint:e.sunTint,horizon:e.horizon,localTexel:e.localTexel,localDepth:e.localDepth,localMatrix:e.localMatrix,screenHeight:{value:1},outlet:{value:r.outlet},spout:{value:r.spout},duration:{value:Math.sqrt((r.fall+r.rise)/4.905)},fall:{value:r.fall},rise:{value:r.rise},reach:{value:new me(r.reach,r.variation)}}}),n=new Zs(a,l);return n.name="Fountain water",n.position.copy(r.center),n}class Ar{items;get sample(){return this.items[0]}constructor(e,t){this.items=ai.map(s=>zr(s,t)),e.add(...this.items)}update(e,t,s){for(const o of this.items){const i=e.position.distanceToSquared(o.position);if(o.visible=i<21025,!o.visible)continue;o.material.uniforms.screenHeight.value=s;const a=t==="low"||i>2025?.5:1;o.geometry.setDrawRange(0,o.geometry.getAttribute("position").count*a)}}dispose(){for(const e of this.items)e.geometry.dispose(),e.material.dispose(),e.removeFromParent()}}const Er=1.08,Pr=-.016,Dr=.12,Lr=.47,Rr=.172,_r=.13,Cr=.174,Ie={base:Er,floor:Pr,setback:Dr,depth:Lr,belly:Rr,radius:_r,rise:Cr},Pe={ankle:.105,knee:.49,hip:.9,shoulder:1.36,elbow:1.073,elbowZ:-.024,wrist:.821,wristZ:.024,neck:1.42,child:.79};function jr(r,e,t,s,o){const i=t/.222;for(let a=e;a<r.length;a+=3){const l=r[a+1]-s,n=Z.smoothstep(l,.83,1.31),c=Z.smoothstep(l,.69,1.016),h=Z.lerp(.934,i-.024*(1-n),c),d=Z.lerp(.965,i+.046,c),f=s?Z.smoothstep(l,.82,1.07):1;r[a]*=1+(h-1)*f,r[a+1]+=f*.039*Z.smoothstep(l,.57,1.02)*(1-Z.smoothstep(l,1.13,1.414))-.026*Z.smoothstep(Math.abs(r[a]),.086,.309)*Z.smoothstep(l,1.14,1.398),r[a+2]=o+(r[a+2]-o)*(1+(d-1)*f)}}function Fr(r,e){return r==="cart"||r==="wain"?-2-e.speed/e.scale:r==="horse"||r==="rider"?-1:r==="potter"?2:e.path.startsWith("fountain-")?3:/^stall-\d+-trader$/.test(e.path)?5:e.kind==="customer"||e.kind==="merchant"?1:r==="citadel"?4:0}const Ea=.56,Si={cow:.94,goat:.485,dog:.562,horse:1.17,rider:1.17,cart:1.17,wain:1.17};function Nr(r,e,t){if(e<=0)return[0,0];if(r==="bird")return[e/t*4.46,1];if(Si[r]){const i=e/t,a=Si[r]*Math.min(1,Math.sqrt(i/(r==="goat"?.58:1.33)));return[2*Math.PI*i/a,a]}const s=e/(t*(r==="child"?Pe.child:1)),o=Math.min(1,Math.sqrt(s/1.32));return[Math.PI*s/(o*Ea),o]}const Pa=`        attribute vec4 joint;
        attribute vec4 pigment;
        attribute vec4 costume; // RGB dye, signed vertical component of the road tangent
        attribute vec4 gait;
        uniform float lifeTime;
        mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
        const float hipY=${Pe.hip}, kneeY=${Pe.knee}, ankleY=${Pe.ankle};
        const float shoulderY=${Pe.shoulder}, elbowY=${Pe.elbow}, neckY=${Pe.neck};
        // Pivots scale with the wearer. Seated figures include the
        // saddle or box height and use an unscaled portrait.
        float wearerScale(float part){
          if(part==1.||part==7.)return joint.y/hipY;
          if(part==2.||part==9.||part==10.)return joint.y/shoulderY;
          return part==3.?joint.y/neckY:1.;
        }
        struct StepFrame {vec2 hip;vec2 hinge;vec2 ankle;mat2 sole;};
        StepFrame walkingLeg(float phase,float stride,float side){
          // Signed progress along a stride. On the planted half, translate
          // back at exactly the speed of the path. A cubic swing brings the
          // ankle ahead without a discontinuity in velocity at touchdown.
          float cycle=fract(phase*.15915494309+(side>0.?.263:.763));
          float swing=clamp((cycle-.526)/.474,0.,1.);
          float advance=.526-2.*cycle+2.*swing*swing*(3.-2.*swing);
          float arc=sin(swing*3.14159265);
          float height=gait.z*.09*arc*arc;
          float rollFoot=gait.z*.225*arc*sin(swing*6.2831853);

          // Two bones in the sagittal plane. Use the same ankle datum
          // and heel for a short walker, scaled by the actual hip pivot.
          float slope=costume.w;
          float run=sqrt(max(0.,1.-slope*slope));
          mat2 pavement=mat2(run,-slope,slope,run);
          vec2 hip=vec2(hipY-(.059+.264*abs(slope))*stride*stride,0.);
          vec2 ankle=pavement*vec2(ankleY+height,gait.z*advance*${Ea});
          vec2 direction=ankle-hip;
          float span=max(.01,length(direction));
          direction/=span;
          const float thigh=hipY-kneeY, shin=kneeY-ankleY;
          // On a slope the downhill ankle can be beyond full extension.
          // Ease the hip towards the planted foot before the knee locks.
          const float reach=thigh+shin-.001, ease=.014;
          float follow=clamp(.5+.5*(span-reach)/ease,0.,1.);
          float lengthSolved=mix(span,reach,follow)-ease*follow*(1.-follow);
          hip+=direction*(span-lengthSolved);
          float along=.5*(lengthSolved+(thigh*thigh-shin*shin)/lengthSolved);
          float flex=sqrt(max(0.,thigh*thigh-along*along));
          vec2 hinge=hip+direction*along+vec2(direction.y,-direction.x)*flex;
          return StepFrame(hip,hinge,ankle,pavement*turn(rollFoot));
        }

        // Intersect the moving shin and thigh with a horizontal ring of
        // fabric. Use the same ankle and knee as the actual hidden limb.
        float insideFold(StepFrame leg,float h){
          vec2 d=h<leg.hinge.x?leg.ankle:leg.hip;
          float w=clamp((h-leg.hinge.x)/(d.x-leg.hinge.x),0.,1.);
          return mix(leg.hinge.y,d.y,w);
        }
        float skirt(float h,float x,float z,float phase,float stride,bool cloak){
          float l=insideFold(walkingLeg(phase,stride,-1.),h);
          float r=insideFold(walkingLeg(phase,stride, 1.),h);
          float leg=mix(l,r,smoothstep(-.082,.082,x));
          float pull=1.-smoothstep(hipY-.188,hipY+.036,h);
          float depth=cloak?-.271:z;
          // Ease the surface over the kneecap. Keep the cloth spanning
          // the opening between both legs instead of clinging to each.
          float f=clamp(depth*8.,-1.,1.);
          float gap=.194+.176*(1.-smoothstep(.0,.09,abs(x)));
          float movement=leg*.76+f*(abs(l-r)*gap+abs(leg)*.22);
          // Leave slack below the knee, tracking the thigh more closely
          // where the fabric would otherwise cut across the raised leg.
          movement*=mix(.68,.864,smoothstep(kneeY-.12,kneeY+.1,h));
          if(cloak)movement=min(0.,movement)*1.14;
          return movement*pull;
        }
`,Da=`
        float part=abs(joint.w);
        float side=sign(joint.w);
        float phase=lifeTime*gait.y+gait.x;
        float idle=lifeTime*1.72+gait.x;
        float stride=sin(phase)*gait.z;
        float pitch=0.;
        float yaw=0.;
        float roll=0.;
        float bob=0.;
        vec3 local=position-joint.xyz;
        if(part==1. && gait.z>0.){
          StepFrame solved=walkingLeg(phase,stride,side);
          float scaleLeg=wearerScale(part);
          vec2 hip=solved.hip,hinge=solved.hinge,ankle=solved.ankle;
          vec2 hi=normalize(hip-hinge),lo=normalize(hinge-ankle);
          mat2 upper=mat2(hi,vec2(-hi.y,hi.x));
          mat2 lower=mat2(lo,vec2(-lo.y,lo.x));
          mat2 shoe=solved.sole;
          vec2 rest=position.yz/scaleLeg;
          float heel=1.-smoothstep(ankleY-.012,ankleY+.075,rest.x);
          float top=smoothstep(kneeY-.069,kneeY+.069,rest.x);
          vec2 thighPoint=hip+upper*(rest-vec2(hipY,0.));
          vec2 shinPoint=ankle+lower*(rest-vec2(ankleY,0.));
          vec2 sole=ankle+shoe*(rest-vec2(ankleY,0.));
          vec2 point=mix(mix(shinPoint,thighPoint,top),sole,heel);
          local.yz=point*scaleLeg-joint.yz;
          vec2 faced=objectNormal.yz;
          objectNormal.yz=mix(mix(lower*faced,upper*faced,top),shoe*faced,heel);
        }else if(part==1.){
          // Shift a little weight onto one foot at rest. The stance is
          // fixed per actor, so a change of gaze cannot slide either foot.
          float size=wearerScale(part);
          float foot=1.-smoothstep(ankleY,hipY,position.y/size);
          float stance=fract(gait.x*1.721);
          yaw=-side*foot*(.083+.103*stance);
          if(gait.w!=4.)local.z+=side*foot*size*.089*(stance-.5);
        }else if(part==6. && gait.z>0.){
          // Four-beat walk to diagonal trot. In stance the hoof moves
          // backwards by the exact distance covered by the body. A
          // cubic return meets the ground with the same velocity.
          float trot=smoothstep(8.75,13.25,gait.y);
          float fore=step(0.,side*joint.x);
          float cycle=fract(phase*.15915494309+(side>0.?0.:.5)
                           -.25*(1.-fore)*(1.-trot));
          float contact=mix(.641,.528,trot);
          float flight=clamp((cycle-contact)/(1.-contact),0.,1.);
          float arc=sin(3.14159265*flight);
          float progress=.5*contact-cycle+flight*flight*(3.-2.*flight);
          float flex=gait.z*arc*arc;
          vec2 shift=vec2(.12*flex,gait.z*progress);

          // Bend the carpus forwards and the hock backwards. Interpolate
          // the two bones over the knee crease. Fade into the continuous
          // barrel above the joint and keep the entire planted sole rigid.
          float h=joint.y;
          float height=position.y/h;
          vec2 hinge=vec2(.573*h,0.);
          vec2 stepKnee=hinge+.446*shift+vec2(.032,(fore-.5)*.226)*flex;
          vec2 calf=stepKnee-shift-vec2(.14*h,0.);
          vec2 thigh=vec2(h,0.)-stepKnee;
          mat2 lower=mat2(calf/(h*.433),normalize(vec2(-calf.y,calf.x)));
          mat2 upper=mat2(thigh/(h*.427),normalize(vec2(-thigh.y,thigh.x)));
          float top=smoothstep(.48,.67,height);
          float bone=smoothstep(.16,.363,height);
          float skin=1.-smoothstep(.627,.997,height);
          mat2 turnLeg=mat2(mix(lower[0],upper[0],top),mix(lower[1],upper[1],top));
          vec2 rest=vec2(position.y,local.z);
          vec2 point=stepKnee+turnLeg*(rest-hinge);
          mat2 hoof=turn(.274*arc*arc*sin(6.2831853*flight));
          vec2 heel=vec2(.107*h,0.);
          vec2 shoe=heel+shift+hoof*(rest-heel);
          local.yz+=skin*(mix(shoe,point,bone)-rest);
          vec2 n=objectNormal.yz;
          objectNormal.yz=mix(n,mix(hoof*n,turnLeg*n,bone),skin);
        }else if(part==2. || part==9. || part==10.) {
          pitch=-side*stride*.291+.025*sin(idle);
          float reach=smoothstep(.22,.96,sin(idle*.77+side+gait.x*.27));
          float bend=-.135-.119*stride*side;
          if(gait.z==0.) {
            if(gait.w==2.) {
              pitch=-.019+.049*sin(idle*1.29+side);
              roll=.07*cos(idle*1.83+side);
            } else if(gait.w==5.) {
              // The trader is immediately behind the counter. Bend
              // the elbow before reaching out across the high tray.
              pitch=-.356-.262*reach;
              bend=-1.357-.154*reach;
              yaw=side*(.058+.158*reach);
            } else if(gait.w==1.) {
              pitch=-.157-.405*reach;
              bend=-.34-1.073*reach;
              yaw=side*.19*reach;
            } else if(gait.w==3.) {
              pitch=-.123-.336*reach;
              bend=-.19-1.08*reach;
              yaw=side*.23*reach;
            } else if(gait.w==4.){
              pitch=.011*sin(idle);
              bend=-.045;
            } else pitch=.024*sin(idle+side)-.077*reach;
          }
          if(part==10.){
            float size=wearerScale(part);
            vec2 elbow=vec2(elbowY-shoulderY,${Pe.elbowZ})*size;
            bend*=1.-smoothstep(-.058,.058,(local.y-elbow.x)/size);
            local.yz=elbow+turn(bend)*(local.yz-elbow);
            objectNormal.yz=turn(bend)*objectNormal.yz;
          }
        }else if(part==3. || part==13. || part==15.) {
          // Keep the scan and its headdress registered in atlas space.
          // Fit them together about the crown, blending into the neck.
          float unit=wearerScale(part);
          bool young=unit<.9;
          float h=local.y/unit;
          // A shorter child has a larger head relative to the body.
          float youth=young?1.-smoothstep(.65,.97,length(instanceMatrix[1].xyz)):0.;
          float size=(young?1.066+.114*youth:.927)+.034*(fract(gait.x*.75)-.5);
          // The scan ends in a flat cut. Bury it within the collar
          // even when a bowed head exposes the nape.
          float join=smoothstep(.032,.086,h+.054*smoothstep(.077,.123,local.z/unit));
          local.xz*=size;
          local.x*=.969+.062*fract(gait.x*1.721);
          float lift=young?.021+(h-.071)*(size-1.):(h-.309)*(size-1.)+.004;
          local.y+=unit*mix(-.024,lift,join);
          yaw=sin(idle*.56)*(gait.w==4.?.086:.211);
          if(gait.w==3.)yaw+=.12*sin(idle*.93);
          pitch=.046*sin(idle*1.17)+(gait.w==2.?.22:0.);
        }else if(part==7.){
          // The moving knee carries the cloth. Advance each half of
          // long skirts independently, with some overlap across the pleats.
          float size=wearerScale(part);
          if(gait.z>0.&&position.y<(hipY+.04)*size){
            vec3 rest=position/size;
            float fall=max(0.,.92-rest.y);
            float shift=fall*stride;
            float h=rest.y+.031*abs(shift)-.039*stride*stride/size;
            float clothTravel=skirt(h,rest.x,rest.z,phase,stride,false);
            local.z+=size*clothTravel;
            local.y+=size*(.031*abs(shift)+.049*abs(clothTravel));
            local.x+=.017*size*fall*sin(idle+rest.z*8.);
            objectNormal.y+=objectNormal.z*clothTravel*.92;
          }
        }else if(part==4.) {
          pitch=lifeTime*(-2.-gait.w)/.55;
        }else if(part==5.) {
          roll=side*.58*sin(lifeTime*8.6+gait.x);
        }else if(part==11.) {
          float hem=smoothstep(.1,1.24,-local.y);
          local.z+=hem*(.024*sin(idle*1.38+local.y*3.1+local.x*4.)-.105*gait.z);
          if(gait.z>0.&&position.y<hipY+.04)
            local.z+=skirt(position.y-.039*stride*stride,position.x,position.z,phase,stride,true);
          local.x+=hem*(.018*sin(idle*.92+local.y*1.8)+.04*stride);
        }else if(part==8.) {
          roll=sin(idle)*.14*smoothstep(.03,.35,-local.y);
        }
        if(part>=12.) {
          // Keep both hands close to the reins. The rider follows the
          // gait from the saddle and the driver absorbs the axle bounce.
          float riding=part==16.?1.:1.-step(13.5,part);
          float weight=smoothstep(.92,2.24,position.y);
          // Fade the rider's hand motion to zero along each rein.
          if(part==16.)weight*=1.-smoothstep(.47,1.302,position.z);
          if(part==17.)weight*=1.-smoothstep(-.107,2.902,position.z);
          float seatTime=phase*(.5+.5*riding);
          bob=(.009+.023*riding)*weight*sin(seatTime*2.);
          local.x+=weight*(.012*sin(seatTime)+.006*sin(idle*.71));
          local.z+=weight*(.012*cos(2.*seatTime)+(.014+.045*smoothstep(1.63,2.24,position.y))*riding);
        }
        if(gait.w<0.&&(part==0.||part==16.||part==17.)){
          // The mount carries the bit, bridle and forward end of both
          // reins. Transfer the head nod to the same points on them.
          float front=gait.w<=-2.?1.6:0.;
          float neck=smoothstep(.49,1.032,position.z-front)*smoothstep(1.045,1.533,position.y);
          float nod=neck*(.013*sin(idle*.89)+.036*gait.z*sin(2.*phase+.17));
          vec2 lever=position.yz-vec2(1.283,front+.419);
          local.yz+=turn(nod)*lever-lever;
          objectNormal.yz=turn(nod)*objectNormal.yz;
          local.x+=neck*.012*sin(1.17*idle);
        }
        vec3 bindNormal=objectNormal;
        mat2 rx=turn(pitch), ry=turn(yaw), rz=turn(roll);
        local.yz=rx*local.yz; local.xz=ry*local.xz; local.xy=rz*local.xy;
        objectNormal.yz=rx*objectNormal.yz; objectNormal.xz=ry*objectNormal.xz; objectNormal.xy=rz*objectNormal.xy;
        if((part>=2.&&part<=3.)||part==7.||(part>=9.&&part<12.)){
          float size=wearerScale(part);
          bob=size*(.006*sin(idle)-.039*stride*stride);
          // Carry the shoulders (and the arms attached to them) over
          // the planted foot. Let the chest turn against the leading leg.
          float upper=part==7.||part==11.?smoothstep(.74,1.39,position.y/size):1.;
          float lean=upper*size*(1.-step(3.5,gait.w));
          if(gait.z>0.&&part!=3.){
            mat2 twist=turn(.081*upper*stride);
            local.xz=twist*(local.xz+joint.xz)-joint.xz;
            objectNormal.xz=twist*objectNormal.xz;
          }
          local.x+=lean*(.011*sin(idle*.914)+.019*gait.z*cos(phase));
          local.z+=lean*(.008*cos(idle*.742)+.023*gait.z);
        }
        // The clay stays on its board in metre units even for differently
        // sized workers. Let the elbow absorb the reach. The fingers can
        // slide along the circumference but cannot pass through the jar.
        if(part==9. && gait.w==2. && position.z>.21){
          const float centre=${Ie.depth+Ie.setback};
          float anchor=smoothstep(.21,.455,position.z);
          float size=length(instanceMatrix[1].xyz);
          mat2 grip=turn(.094*sin(idle*1.29+side));
          vec3 point=position;
          point.xz=grip*(point.xz-vec2(0.,centre))+vec2(0.,centre);
          local=mix(local,point/size-joint.xyz,anchor);
          bindNormal.xz=grip*bindNormal.xz;
          objectNormal=mix(objectNormal,bindNormal,anchor);
          bob*=1.-anchor;
        }`;class Or{depth=new Ct(1,1,{format:ss});camera=new no(-22,22,22,-22,.2,128);focus=new F;clock={value:0};material=new wt({uniforms:{lifeTime:this.clock},colorWrite:!1,side:Ne,vertexShader:`
      ${Pa}
      void main(){
        vec3 objectNormal=normal;
        ${Da}
        vec3 p=joint.xyz+local+vec3(0.,bob,0.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,fragmentShader:"void main(){gl_FragColor=vec4(0.);}"});uniforms={peopleDepth:{value:null},peopleMatrix:{value:new ne},peopleTexel:{value:0}};constructor(){this.camera.layers.set(5),this.depth.depthTexture=new Eo(1,1,ro),this.depth.depthTexture.name="Street life shadows"}render(e,t,s,o,i,a){const l=this.uniforms;if(l.peopleTexel.value=0,i==="low"||a===void 0)return;this.clock.value=a;const n=i==="high"?1536:1024;this.depth.setSize(n,n),s.getWorldDirection(this.focus).multiplyScalar(11).add(s.position),Lt(this.camera,s.reversedDepth),this.camera.position.copy(this.focus).addScaledVector(o,64),this.camera.lookAt(this.focus),this.camera.updateMatrixWorld(),l.peopleMatrix.value.copy(oi(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);const c=t.overrideMaterial;try{t.overrideMaterial=this.material,e.setRenderTarget(this.depth),e.render(t,this.camera)}finally{t.overrideMaterial=c}l.peopleDepth.value=this.depth.depthTexture,l.peopleTexel.value=1/n}dispose(){this.material.dispose(),this.depth.dispose()}}class Ir{plate=Be("Exposure · linear irradiance",Qs);integrate;print;weight={value:1};steps=0;taken=0;constructor(e){const{fragmentShader:t,uniforms:s}=e.material;this.integrate=new st("Open shutter",`#define MT_EXPOSE
`+t,{...s,shutterWeight:this.weight});const o=this.integrate.material;o.transparent=!0,o.blendSrc=vi,o.blendDst=vi,o.blendEquation=wn,this.print=new st("Develop exposure",`#define MT_DEVELOP
`+t,{...s,sensor:{value:this.plate.texture}})}get active(){return this.taken<this.steps}open(e){if(this.active)throw Error("Previous shutter is still open");if(!Number.isInteger(e)||e<1||e>16)throw RangeError("Expected 1–16 poses");this.steps=e,this.taken=0,this.weight.value=1/e}add(e){if(!this.active)throw Error("No open shutter");const{width:t,height:s}=e.domElement;if(this.taken||this.plate.setSize(t,s),this.plate.width!==t||this.plate.height!==s)throw Error("Resized during an exposure");const o=e.autoClear;e.autoClear=!1;try{this.integrate.material.blending=this.taken?kn:Xs,this.integrate.draw(e,this.plate)}finally{e.autoClear=o}++this.taken===this.steps&&this.print.draw(e,null)}dispose(){this.plate.dispose(),this.integrate.dispose(),this.print.dispose()}}const Hr=15872,Ur=640,Gr=128,Vr=24800,qr=6120,$r=98304,La={columns:Hr,rows:Ur,gutter:Gr,radius:Vr,reach:qr,shadowSpan:$r},{columns:yo,rows:zi,gutter:js,radius:Br,reach:Ai}=La,Ei=yo/2+2*js;class Wr{sunDirection={value:new F(1,1,0).normalize()};sunTint={value:new Ce};fillTint={value:new Ce};night={value:!1};horizon={value:new Ce};cumulusMap={value:null};cumulusShade={value:null};skyMap={value:null};skyAngles={value:new me};dusk={value:0};time={value:0};lamplight={value:null};counterLamps={value:Array.from({length:9},()=>new F(0,-1e3,0))};marketBounds={value:new Zt(0,0,0,0)};cityTransfer={value:null};hallTransfer={value:null};stallMap={value:null};stallCentre={value:new F};stallYaw={value:new me(1,0)};stallBlend={value:0};hallMap={value:null};hallCentre={value:new F(-20,225.5,0)};woodland={value:0};hallLit={value:!1};summitLit={value:!1};paneMaps={value:Array(3).fill(null)};paneMatrices={value:Array.from({length:3},()=>new ne)};panePlanes={value:Array.from({length:3},()=>new Zt(0,0,0,0))};paneBlend={value:0};riverLight={value:null};mirror={value:null};mirrorMatrix={value:new ne};mirrorLevel={value:-1e4};roofDepth={value:null};skyPhase={value:-1};canopyPhase={value:.5};eyeTexel={value:0};cloudMap={value:null};cloudStrength={value:0};valleyDepth={value:null};valleyMatrix={value:new ne};valleyTexel={value:0};innerValley={value:new Zt};outerValley={value:Array.from({length:3},()=>new Zt(0,0,0,0))};valleyOffset={value:new me};mirrorNormal={value:new F(0,1,0)};reflectedHeight={value:0};reflectedView={value:!1};localDepth={value:null};localMatrix={value:new ne};localTexel={value:0};get lightUniforms(){const{sunDirection:e,sunTint:t,horizon:s,fillTint:o,dusk:i,night:a}=this;return{sunDirection:e,sunTint:t,horizon:s,fillTint:o,dusk:i,night:a}}}const Ra=`
vec2 domeUV(vec3 d) {
  vec2 h = normalize(d.xz + vec2(.00001));
  vec2 a = normalize(sunDirection.xz);
  float u = .5 + atan(h.y*a.x-h.x*a.y, dot(h,a)) * .159154943;
  float y = asin(clamp(d.y,0.,1.)) * .636619772;
  float v = y < skyAngles.x ? y*skyAngles.y/skyAngles.x
    : skyAngles.y + (1.-skyAngles.y)*(y-skyAngles.x)/(1.-skyAngles.x);
  float towardSun=smoothstep(-.193,.918,dot(h,a));
  return vec2(u,mix(y,v,towardSun));
}`,as=`
uniform vec3 sunDirection, sunTint, horizon, fillTint;
uniform float dusk;
uniform bool night;
`,_a=`
${as}
uniform sampler2D skyMap;
uniform vec2 skyAngles;

${Ra}
#ifndef MT_PLATE_ONLY
uniform sampler2D cumulusMap;
// Optical transfer along rays through the distant cumulus layer. The
// three channels use the same sun vectors as the direct lights. Alpha
// is one minus transmittance. Reproject onto a cylinder near the
// mean scattering distance so a higher camera looks over the bases.
vec3 cloudRadiance(vec3 d,vec3 eye,float lod,vec3 sky,vec3 air,float facing){
  if(d.y>.44||d.y<-.15||textureSize(cumulusMap,0).x<16)return sky;
  const float radius=${Br}.;
  vec2 ground=eye.xz*inversesqrt(1.+dot(eye.xz,eye.xz)/${Ai*Ai}.);
  vec2 axis=normalize(d.xz);
  float q=dot(axis,ground);
  float reach=sqrt(radius*radius-dot(ground,ground)+q*q)-q;
  vec2 line=ground+reach*axis;
  float azimuth=atan(line.y,line.x)*.15915494309;
  float height=eye.y+d.y*reach*inversesqrt(1.-d.y*d.y);
  float v=atan(height/radius)*${yo/(Math.PI*2*zi)};
  // A rough reflection covers the same solid angle on both maps.
  // The cumulus strip carries more texels per radian than the sky plate.
  float bias=mix(${Math.log2(yo/6144)},${Math.log2(yo/4096)},dusk);
  float level=min(${Math.log2(js)}.,lod+bias*smoothstep(0.,2.8,lod));
  float footprint=exp2(ceil(level))/${zi}.;
  float edge=min(v,1.-v);
  if(edge<-.5*footprint)return sky;
  // Wrap the azimuth in two strips. Limit vertical filtering to the
  // proper hemisphere, including near its horizon and the top row.
  float u=2.*fract(azimuth);
  float row=clamp(v,.5*footprint,1.-.5*footprint);
  vec2 uv=vec2(fract(u)*${.5*yo/Ei}+${js/Ei},(1.-floor(u)+row)*.5);
  vec4 bank=textureLod(cumulusMap,uv,level);
  float opacity=bank.a*(1.-smoothstep(.962,.997,facing))*smoothstep(-.5*footprint,.68*footprint,edge);
  float light=mix(mix(bank.r,bank.g,step(.38,sunDirection.y)),bank.b,dusk)/max(.01,bank.a);
  float forward=pow(facing,14.);
  vec3 rim=mix(sunTint,vec3(1.),.477-.315*dusk);
  vec3 low=mix(vec3(.109,.192,.236),vec3(.183,.132,.124),dusk);
  vec3 cloud=low+rim*light*(1.66+.78*forward);
  if(night){
    cloud=vec3(.007,.012,.026)+sunTint*light*(.42+.85*forward);
    opacity*=.84*smoothstep(-.014,.042,d.y);
  }
  cloud=mix(cloud,air,mix(.59,.181,smoothstep(.024,.112,d.y)));
  return mix(sky,cloud,opacity*(.94-.187*dusk));
}
#endif

// A moonlit horizon fades into a much darker zenith. Use the same
// radiance for rough glass, the river and the directly visible sky.
vec3 moonlitSky(vec3 d){
  float height=max(0.,d.y);
  vec3 sky=mix(vec3(.002,.004,.014),horizon,exp(-6.8*height));
  float angle=length(d-sunDirection);
  return sky+sunTint*(.57*exp(-5.*angle)+.92*exp(-35.*angle)+1.4*exp(-143.*angle));
}
vec3 skyRadianceAt(vec3 d, float lod,vec3 eye) {
  if(night){
    vec3 sky=moonlitSky(d);
#ifndef MT_PLATE_ONLY
    sky=cloudRadiance(d,eye,lod,sky,horizon,max(0.,dot(d,sunDirection)));
#endif
    return sky;
  }
  vec2 uv=domeUV(d);
  vec3 radiance = textureLod(skyMap,uv,lod).rgb;
  radiance = .25 * (exp2(7.*radiance)-1.);
  radiance *= mix(vec3(.89,1.082,1.135),vec3(.98,.81,.76),dusk);
  float toward = max(0.,dot(d,sunDirection));
  vec3 air = horizon + sunTint * (.31+.28*dusk)*pow(toward,6.);
  radiance = mix(air, radiance, smoothstep(-.012,.086-.049*dusk,d.y));
#ifndef MT_PLATE_ONLY
  radiance=cloudRadiance(d,eye,lod,radiance,air,toward);
#endif
  return radiance + sunTint * (.22*pow(toward,23.)+.85*pow(toward,490.));
}

vec3 skyRadiance(vec3 d,float lod){
  return skyRadianceAt(d,lod,cameraPosition);
}`,ni=_a,Kr=`#define MT_PLATE_ONLY
`+_a,Yr=`
uniform sampler2D mirror;
uniform mat4 mirrorMatrix;
uniform float mirrorLevel;
vec3 reflectedScene(vec3 p, vec2 waves, float plane, vec3 fallback) {
  if (abs(mirrorLevel-plane)>.22||abs(mirrorLevel-214.088)<.02) return fallback;
  vec4 q = mirrorMatrix*vec4(p,1.);
  vec2 projected = q.xy/max(.001,q.w)*.5+.5 + waves;
  vec2 edge = min(projected,1.-projected);
  float w = smoothstep(.0,.045,min(edge.x,edge.y))*step(.0,q.w);
  return mix(fallback, texture2D(mirror,projected).rgb, w);
}`,Ca=16384,Yo=1570,Xr=`
  varying vec2 vUv;
  uniform sampler2D skyMap,cumulusShade;
  uniform vec2 skyAngles;
  uniform vec3 sunDirection;
  uniform float dusk;
  ${Ra}
  void main(){
    vec2 p=(vUv-.5)*${Ca}.;
    vec2 upper=p+sunDirection.xz*(${Yo}./sunDirection.y);
    vec3 d=normalize(vec3(upper.x,${Yo}.,upper.y));
    vec2 uv=domeUV(d);
    // Use the blue deficit in the log HDR plate. The bright lining of
    // the cloud nearest the sun is translucent and the disc remains open.
    vec3 rgb=textureLod(skyMap,uv,1.65).rgb;
    float deficit=rgb.b-rgb.r;
    float gray=1.-smoothstep(.039,.142,deficit);
    float coverage=gray*smoothstep(.12,.342,rgb.r)*(1.-smoothstep(.498,.844,rgb.r));
    coverage=mix(coverage,.65*(1.-smoothstep(-.08,.04,deficit))*smoothstep(.3,.74,rgb.r),dusk);
    coverage*=smoothstep(.017,.076,length(d-sunDirection));
    coverage*=smoothstep(.031,.204,d.y);
    vec3 sheet=textureSize(cumulusShade,0).x>1?textureLod(cumulusShade,vUv,0.).rgb:vec3(0.);
    float bank=mix(mix(sheet.r,sheet.g,step(.38,sunDirection.y)),sheet.b,dusk);
    gl_FragColor=vec4(coverage,bank,0.,1.);
  }
`,ri=`
  uniform sampler2D cloudMap;
  uniform float cloudStrength;
  float bankShadow(vec2 foot){
    vec2 uv=foot/${La.shadowSpan}.;
    float edge=max(abs(uv.x),abs(uv.y));
    return textureLod(cloudMap,uv+.5,.393).g*(1.-smoothstep(.451,.5,edge));
  }
  float clearDisc(vec3 eye,vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=eye.xz-sun.xz*(eye.y/max(.05,sun.y));
    return 1.-bankShadow(foot)*(1.-smoothstep(1340.,2760.,eye.y));
  }
`,ns=`
  ${ri}
  float sunThroughCloud(vec3 p, vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=p.xz-sun.xz*(p.y/max(.05,sun.y));
    vec2 uv=foot/${Ca}.+.5;
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    float fade=1.-smoothstep(${Yo-286}.,${Yo+209}.,p.y);
    float depth=textureLod(cloudMap,uv,1.62).r*.52+textureLod(cloudMap,uv,3.22).r*.48;
    if(edge>.322){
      // The distant plain used to be completely sunlit beyond the
      // projection. Carry the same cloud bank over the upper river.
      // Two different scales and bearings keep the footprint continuous
      // through the transition to the sparsely sampled far horizon.
      vec2 wind=mat2(.747,-.665,.665,.747)*foot;
      vec2 across=vec2(.392,.571)+wind/55130.;
      vec2 along=vec2(.568,.367)+vec2(-wind.y,wind.x)/36910.;
      vec2 uv1=.5+.353*sin((across-.5)*3.692);
      vec2 uv2=.5+.378*sin((along-.5)*4.987);
      float sheet=textureLod(cloudMap,uv1,1.86).r;
      float cloud=textureLod(cloudMap,uv2,2.07).r;
      float bank=.18+.574*sheet+.477*cloud;
      depth=mix(depth,bank,smoothstep(.322,.485,edge));
      // The near weather gives way to the integrated cumulus shadows
      // as the valley opens out. Both project along the same solar ray.
      depth*=1.-smoothstep(.55,1.58,edge);
    }
    // Only the low evening sun can cast one of the remote banks as
    // far as the City. Keep the extra read off the usual near pass.
    float transmission=1.-cloudStrength*fade*smoothstep(.042,.97,depth);
    if(edge>.322||sun.y<.205){
      float influence=sun.y<.205?1.:smoothstep(.322,.55,edge);
      float shade=bankShadow(foot)*influence*(1.-smoothstep(1340.,2760.,p.y));
      transmission*=1.-.891*cloudStrength*shade;
    }
    return transmission;
  }
`;class Qr{constructor(e){this.l=e,this.target.texture.name="Cloud optical depth",this.pass=new st("Cloud projection",Xr,{sunDirection:e.sunDirection,skyAngles:e.skyAngles,dusk:e.dusk,skyMap:e.skyMap,cumulusShade:e.cumulusShade})}target=new Ct(1024,1024,{format:Mn,depthBuffer:!1,generateMipmaps:!0,minFilter:qt});pass;lastSun=new F;lastAngles=new me;lastPlate;version=-1;lastShade;shadeVersion=-1;strength=.64;render(e,t){const s=this.l,o=s.skyMap.value,i=s.cumulusShade.value;if(!t||s.night.value||!o||(o.image?.width??0)<16){s.cloudStrength.value=0;return}(this.lastPlate!==o||this.version!==o.version||this.lastShade!==i||this.shadeVersion!==(i?.version??-1)||!this.lastSun.equals(s.sunDirection.value)||!this.lastAngles.equals(s.skyAngles.value))&&(this.pass.draw(e,this.target),this.lastPlate=o,this.lastShade=i,this.shadeVersion=i?.version??-1,this.version=o.version,this.lastSun.copy(s.sunDirection.value),this.lastAngles.copy(s.skyAngles.value)),s.cloudMap.value=this.target.texture,s.cloudStrength.value=this.strength}dispose(){this.target.dispose(),this.pass.dispose()}}const Pi=`// Broad veiling glare and the blue horizontal spread share a single
// optical kernel. Only the motion path evaluates it on the glare grid.
uniform sampler2D glare0, glare1, glare2, glare3;
uniform float aspect;
vec3 halation(vec2 uv){
  vec3 nearGlow=texture2D(glare0,uv).rgb;
  vec3 glow=nearGlow*.35+texture2D(glare1,uv).rgb*.31
           +texture2D(glare2,uv).rgb*.24+texture2D(glare3,uv).rgb*.24;
  vec3 streak=vec3(.0);
  for(int i=1;i<=6;i++){
    float k=float(i);
    vec2 stepUV=vec2(k*k*.0021/aspect,0.);
    vec3 pair=texture2D(glare1,uv+stepUV).rgb+texture2D(glare1,uv-stepUV).rgb;
    streak+=max(pair-1.55,0.)/(1.+k*.47);
  }
  return vec3(.113,.103,.094)*glow+streak*vec3(.007,.015,.026);
}
`,Zr=`// Linear HDR input. The lens integrates irradiance before the display curve.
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
`,Jr=`
${Po}
${ri}
uniform vec3 meterPosition,sunDirection;
uniform highp sampler2D depthMap;
uniform sampler2D radiance, lastMeter;
uniform float adapt, focusDistance;
uniform bool night;
uniform vec2 sunUV;
uniform float radius, aspect, inFront;
float subject(vec2 offset){
  return clamp(abs(texture2D(radiance,vec2(.5)+offset).a),.82,36000.);
}
float median(float a,float b,float c){
  return max(min(a,b),min(max(a,b),c));
}
void main(){
  // Sample the actual disc once per frame, never the luminance of a white wall.
  vec2 axis=vec2(radius/aspect,radius);
  float visible=0.;
  for(int j=0;j<16;j++){
    float i=float(j), a=i*2.39996323;
    vec2 uv=sunUV+axis*vec2(cos(a),sin(a))*sqrt((i+.5)/16.);
    float d=texture2D(depthMap,uv).r;
    vec2 edge=min(uv,1.-uv);
    visible+=(atHorizon(d)?1.:0.)*smoothstep(0.,.012,min(edge.x,edge.y));
  }
  // Log-average a centre-weighted set of points at 1x1. Adaptation
  // state stays on the GPU and the shutter never waits for a readback.
  float meter=0.;
  for(int i=0;i<96;i++){
    float a=2.399963*float(i), r=(float(i)+.5)/96.;
    vec2 uv=vec2(.5)+vec2(.475,.426)*vec2(cos(a),sin(a))*pow(r,.72);
    vec3 x=texture2D(radiance,uv).rgb;
    meter+=log2(clamp(dot(x,vec3(.213,.715,.072)),.003,1.6));
  }
  // Hold a dark sky while still letting the eye adjust inside a room.
  float gain=night?.48*(1.-smoothstep(-7.45,-4.43,meter/96.)):1.-smoothstep(-5.82,-2.93,meter/96.);
  vec4 memory=texture2D(lastMeter,vec2(.5));
  // Median of three lines ignores an isolated leaf or an opening
  // between railings. Meter focus in reciprocal metres, on the GPU.
  float h=median(subject(vec2(-.068,0.)),subject(vec2(0.)),subject(vec2(.068,0.)));
  float top=median(subject(vec2(-.042,.062)),subject(vec2(0.,.062)),subject(vec2(.042,.062)));
  float base=median(subject(vec2(-.042,-.062)),subject(vec2(0.,-.062)),subject(vec2(.042,-.062)));
  float focus=focusDistance>0.?1./focusDistance:1./median(h,top,base);
  float previous=memory.b*memory.b*1.25;
  float next=focusDistance>0.?focus:mix(focus,previous,adapt*adapt*step(.5,memory.a));
  visible*=clearDisc(meterPosition,sunDirection);
  gl_FragColor=vec4(inFront*visible/16.,mix(gain,memory.g,adapt),sqrt(next*.8),1.);
}`,e1=`
varying vec2 vUv;
uniform sampler2D image;
uniform vec2 spread;
uniform bool extract, night;
vec3 sampleLight(vec2 delta){
  vec3 c=texture2D(image,vUv+spread*delta).rgb;
  if(!extract)return c;
  float b=max(c.r,max(c.g,c.b));
  // A candle behind a distant pane can cover only a fraction of a
  // pixel. Gather its amber light below the daytime bloom threshold.
  if(night&&c.r>c.b)return c*smoothstep(.034,.32,c.r-c.b)*min(3.8,2.8/max(.01,b));
  return c*smoothstep(.77,2.01,b)*min(1.,10./max(.01,b));
}
void main(){
  vec3 sum=sampleLight(vec2(0.))*4.;
  sum+=sampleLight(vec2(-1.,-1.))+sampleLight(vec2(-1.,1.))
     +sampleLight(vec2(1.,-1.))+sampleLight(vec2(1.,1.));
  sum+=sampleLight(vec2(0.,-1.))+sampleLight(vec2(0.,1.))
     +sampleLight(vec2(1.,0.))+sampleLight(vec2(-1.,0.));
  gl_FragColor=vec4(sum/12.,1.);
}`;class t1{constructor(e,t){this.light=t,this.bloom=new st("Anamorphic bloom pyramid",e1,{...this.filter,night:t.night}),this.solar=new st("Visible solar disc",Jr,{...this.sunlight,sunDirection:t.sunDirection,cloudMap:t.cloudMap,cloudStrength:t.cloudStrength,night:t.night}),this.blur=Array.from({length:4},(o,i)=>Be("Glare "+i,e));const s=Object.fromEntries(this.blur.map((o,i)=>["glare"+i,{value:o.texture}]));this.veil=Be("Combined glare",e),this.combine=new st("Moving glare",Pi+`
      varying vec2 vUv;
      void main(){gl_FragColor=vec4(halation(vUv),1.);}
    `,{...s,aspect:this.sensor.aspect}),this.film=new st("Film print",Pi+Zr,{...this.sensor,...s,veilMap:{value:this.veil.texture},sunTint:t.sunTint,dusk:t.dusk})}disc=Be("Sun visibility",bo);previous=Be("Exposure memory",bo);stamp=-1/0;blur;veil;combine;sunlight={depthMap:{value:null},sunUV:{value:new me},radiance:{value:null},lastMeter:{value:null},adapt:{value:0},meterPosition:{value:new F},focusDistance:{value:0},radius:{value:.005},aspect:{value:1},inFront:{value:0}};filter={image:{value:null},spread:{value:new me},extract:{value:!1}};still;sensor={still:{value:null},mixShot:{value:1},prefilter:{value:!1},sensor:{value:null},transmission:{value:this.disc.texture},solar:this.sunlight.sunUV,solarRadius:this.sunlight.radius,aspect:this.sunlight.aspect,focal:{value:0},exposure:{value:1},effects:{value:1},moving:{value:0},reproject:{value:!1},texel:{value:new me}};solar;bloom;film;shutter;sunView=new F;aim=new F;openShutter(e){this.shutter??=new Ir(this.film),this.shutter.open(e)}render(e,t,s,o,i,a,l,n,c,h,d=!1){const f=this.sunlight,p=this.sensor;if(p.sensor.value=s.texture,p.texel.value.set(1/s.width,1/s.height),p.moving.value=Number(i),p.reproject.value=a,p.effects.value=Number(l),p.exposure.value=n*(this.light.dusk.value?1.09:1),f.aspect.value=t.aspect,l){p.focal.value=s.texture.type===bo?0:Math.min(.136,.009*t.projectionMatrix.elements[5]);const g=this.sunView.copy(this.light.sunDirection.value).transformDirection(t.matrixWorldInverse),m=t.projectionMatrix.elements;if(f.focusDistance.value=0,h){const x=this.aim.fromArray(h).applyMatrix4(t.matrixWorldInverse);-x.z>.82&&Math.max(Math.abs(x.x*m[0]),Math.abs(x.y*m[5]))<-.25*x.z&&(f.focusDistance.value=-x.z)}f.depthMap.value=o,f.meterPosition.value.setFromMatrixPosition(t.matrixWorld),f.inFront.value=!this.light.night.value&&g.z<-.04?1:0,f.sunUV.value.set(.5+.5*g.x*m[0]/Math.max(.04,-g.z),.5+.5*g.y*m[5]/Math.max(.04,-g.z)),f.radius.value=.002325*m[5]/Math.max(.45,-g.z);const v=this.light.time.value;f.radiance.value=s.texture,f.adapt.value=d?0:Math.exp(-5.65*Math.max(this.shutter?.active?0:.008,v-this.stamp)),d||(this.stamp=v);const u=this.previous;this.previous=this.disc,this.disc=u,f.lastMeter.value=this.previous.texture,this.solar.draw(e,this.disc),p.transmission.value=this.disc.texture;let b=s;for(const[x,y]of this.blur.entries()){const k=x===0?4:2;y.setSize(Math.ceil(b.width/k),Math.ceil(b.height/k)),this.filter.image.value=b.texture,this.filter.extract.value=x===0,this.filter.spread.value.set(1.35/b.width,.97/b.height).multiplyScalar(x===0?1:1.29),this.bloom.draw(e,y),b=y}p.prefilter.value=i&&o.image.width<s.width,p.prefilter.value&&(this.veil.setSize(this.blur[0].width,this.blur[0].height),this.combine.draw(e,this.veil))}if(p.mixShot.value=c>0&&this.still?c:1,c===0){const{width:g,height:m}=e.domElement;this.still??=Be("Outgoing shot",bo),this.still.setSize(g,m),p.still.value=null,this.film.draw(e,this.still),p.still.value=this.still.texture,p.mixShot.value=0}else(c<0||c>=1)&&this.still&&(this.still.dispose(),this.still=void 0,p.still.value=null);this.shutter?.active?this.shutter.add(e):this.film.draw(e,null)}dispose(){this.shutter?.dispose(),this.veil.dispose(),this.combine.dispose(),this.still?.dispose(),this.blur.forEach(e=>e.dispose()),this.disc.dispose(),this.previous.dispose(),this.solar.dispose(),this.bloom.dispose(),this.film.dispose()}}const o1=[[1,-3],[-1,3],[5,1],[-3,-5],[-5,5],[-7,-1],[3,7],[7,-7]];function Lo(r){return r-Math.floor(r+.5)}class s1{x=0;y=0;offset=[0,0];sample(e,t,s,o,i,a,l){const n=o.elements,c=l>0?1/l:0,h=n[15]*c-n[11];if(e===0||h<=.1)this.x=this.y=0;else{const p=.5*i*(n[12]*c-n[8])/h,g=.5*a*(n[13]*c-n[9])/h;this.x=Lo(this.x+p),this.y=Lo(this.y+g)}const d=t===8?o1[e%8]:s,f=t===8?1/16:1;return this.offset[0]=Lo(d[0]*f-this.x),this.offset[1]=Lo(d[1]*f-this.y),this.offset}}class ja extends is{plane=new Js;clip=new Zt;corner=new Zt;look=new F;aim(e,t,s,o){this.position.copy(e.position).addScaledVector(t,2*(s-e.position.dot(t))),e.getWorldDirection(this.look).reflect(t),this.up.set(0,1,0).applyQuaternion(e.quaternion).reflect(t),this.lookAt(this.look.add(this.position)),this.near=e.near,this.far=e.far,this.fov=e.fov,this.aspect=e.aspect,this.updateMatrixWorld();const i=e.reversedDepth;Lt(this,i),this.projectionMatrix.copy(e.projectionMatrix);const a=this.projectionMatrix.elements;if(o){const h=2/(o.max.x-o.min.x),d=2/(o.max.y-o.min.y);a[0]*=h,a[5]*=d,a[8]=h*(a[8]+.5*(o.min.x+o.max.x)),a[9]=d*(a[9]+.5*(o.min.y+o.max.y))}this.plane.normal.copy(t),this.plane.constant=-s-.015,this.plane.applyMatrix4(this.matrixWorldInverse);const l=this.plane.normal,n=this.clip.set(l.x,l.y,l.z,this.plane.constant);this.corner.set((Math.sign(n.x)+a[8])/a[0],(Math.sign(n.y)+a[9])/a[5],-1,((i?0:1)+a[10])/a[14]);const c=n.dot(this.corner);return c<1e-5?!1:(n.multiplyScalar((i?-1:2)/c),a[2]=n.x,a[6]=n.y,a[10]=n.z+(i?-1:1),a[14]=n.w,this.projectionMatrixInverse.copy(this.projectionMatrix).invert(),!0)}}const i1=[-11,291.118,0],a1=.215,n1=1.862,So={centre:i1,radius:a1,inner:n1},Fs=213.36+.91*.8,Gt=8,Di=new F().fromArray(So.centre);function li(r){return r.y>Fs+.035&&r.y<235.1&&r.x>-42.4&&r.x<5.4&&Math.abs(r.z)<17.45}class r1{constructor(e){this.type=e}camera;revision=-1;preset="";atSummit=!1;render(e,t,s,o,i){const a=o.light,l=s.position.distanceToSquared(Di)<144;if(i==="low"||!l&&!li(s.position)){a.hallLit.value=a.summitLit.value=!1,a.hallMap.value=null,this.camera&&(i==="low"||s.position.distanceToSquared(a.hallCentre.value)>19044)&&this.dispose();return}const n=l?i==="high"?512:320:i==="high"?384:256;if(this.camera?.renderTarget.width!==n){this.dispose();const c=new pa(n,{type:this.type,generateMipmaps:!0,minFilter:qt});c.texture.name=l?"Light beneath the summit":"Tower Hall interior",this.camera=new ua(l?.036:.15,l?370:65,c),this.camera.position.copy(l?Di:a.hallCentre.value),this.camera.layers.set(Gt)}(this.revision!==o.hallRevision||this.preset!==o.preset||l!==this.atSummit)&&(a.hallMap.value=null,a.hallLit.value=a.summitLit.value=!1,this.atSummit=l,this.camera.update(e,t),this.revision=o.hallRevision,this.preset=o.preset),a.hallMap.value=this.camera.renderTarget.texture,a.hallLit.value=!l,a.summitLit.value=l}dispose(){this.camera?.renderTarget.dispose(),this.camera=void 0,this.revision=-1}}const l1=`
uniform highp samplerCube hallMap;
uniform vec3 hallCentre;
uniform bool hallLit, summitLit;
const vec3 anorCentre=vec3(${So.centre.map(r=>r.toFixed(5)).join(",")});
const float anorRadius=${So.radius};
vec3 topReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(!summitLit)return sky*vec3(.071,.077,.082);
  // Parallax correction to the eight walls, the ceiling and floor.
  vec3 h=p-anorCentre;
  float t=(r.y<0.?.878+h.y:5.634-h.y)/max(.00001,abs(r.y));
  vec2 a=vec2(.92387953,.38268343);
  for(int i=0;i<4;i++){
    float d=dot(r.xz,a);
    t=min(t,(${So.inner}-sign(d)*dot(h.xz,a))/max(.00001,abs(d)));
    a=mat2(.70710678,.70710678,-.70710678,.70710678)*a;
  }
  return textureLod(hallMap,h+max(0.,t)*r,lod).rgb;
}
vec3 naveReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(p.y>290.17&&p.y<297.1&&distance(p.xz,anorCentre.xz)<2.15)
    return topReflection(p,r,lod,sky);
  vec3 h=p-hallCentre;
  if(any(greaterThan(abs(h),vec3(23.,11.85,17.34))))return sky;
  // During capture and in the lightest preset the room encloses the
  // polished surfaces just the same. Do not light the floor with open sky.
  if(!hallLit)return sky*vec3(.148,.136,.119);
  vec3 extent=vec3(22.51,11.5,17.14);
  vec3 travel=(extent-sign(r)*h)/max(abs(r),vec3(1.e-5));
  vec3 delta=h+r*max(0.,min(min(travel.x,travel.y),travel.z));
  return textureLod(hallMap,delta,lod).rgb;
}
`;function c1(r,e,t){const s=[],o=new ne().multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),i=new bt().setFromProjectionMatrix(o,e.coordinateSystem,e.reversedDepth),a=new Tn,l=new F,n=new F,c=new F,h=new F,d=new F,f=new F,p=new ct,g=new ne,m=e.position,v=new me;function u(x){const y=x.boundingSphere;if(y&&(p.copy(y).applyMatrix4(g),p.distanceToPoint(m)>37||!i.intersectsSphere(p)))return;const k=x.getAttribute("position"),w=x.getAttribute("uv"),M=x.getAttribute("normal"),E=x.index;if(!k||!w||!M||!E)return;a.getNormalMatrix(g);const P=E.array;for(let O=0;O<P.length;O+=3){let C=P[O],I=P[O+1],S=P[O+2];if(w.getX(C)>.002||w.getX(I)<.998)if(w.getX(I)<.002&&w.getX(S)>.998){const W=C;C=I,I=S,S=W}else if(w.getX(S)<.002&&w.getX(C)>.998){const W=S;S=I,I=C,C=W}else continue;const V=w.getY(C);if(V>.002&&Math.abs(V-.55)>.002||Math.abs(V-w.getY(I))>.002||(l.fromBufferAttribute(k,C).applyMatrix4(g),l.distanceToSquared(m)>1369))continue;f.fromBufferAttribute(M,C).applyNormalMatrix(a);const _=f.dot(l),j=f.dot(m)-_;if(j<.19)continue;n.fromBufferAttribute(k,I).applyMatrix4(g).sub(l);const z=n.length();c.fromBufferAttribute(k,S).applyMatrix4(g).sub(l);const L=Math.min(10,.45*c.y/Math.max(.001,w.getY(S)-V));if(z<.18||L<.21)continue;h.copy(l).addScaledVector(n,.5),h.y+=L*.42;const N=h.distanceTo(m);if(N>35||z*L<74e-5*N*N)continue;d.copy(h).applyMatrix4(o);const D=1.7*Math.max(z,L)/N;if(d.z>1||e.reversedDepth&&d.z<0||Math.max(Math.abs(d.x),Math.abs(d.y))>1+D)continue;const G=1/(1+d.x*d.x+d.y*d.y);if(d.copy(h).addScaledVector(f,Math.min(.79,j*.71)),t?.occluded(m,d))continue;let H=s.find(W=>f.dot(W.normal)>.99996&&Math.abs(W.normal.dot(h)-W.h)<.056);H||(H={normal:f.clone(),h:_,crop:new bi,score:0},s.push(H)),H.score+=G*z*L*j/Math.max(.5,N**3);for(let W=0;W<4;W++)d.copy(l),W&1&&d.add(n),W&2&&(d.y+=L),d.applyMatrix4(o),H.crop.expandByPoint(v.set(-d.x,d.y))}}r.traverseVisible(x=>{if(!(!(x instanceof ke)||x.material.name!=="MT_glass"))if(x instanceof ze)for(let y=0;y<x.count;y++)x.getMatrixAt(y,g),g.premultiply(x.matrixWorld),u(x.geometry);else g.copy(x.matrixWorld),u(x.geometry)});const b=new bi(new me(-1.12,-1.12),new me(1.12,1.12));return s.filter(x=>x.score>.001&&!x.crop.expandByScalar(.11).intersect(b).isEmpty()).sort((x,y)=>y.score-x.score)}class h1{constructor(e,t){this.type=e,this.blockers=t}camera=new ja;images=[];eye=new F(1e5,0,0);saved=new F;revision=-1;selected=[];cursor=0;moved=!0;last=-1e5;invalidate(){this.revision=-1}render(e,t,s,o,i,a,l,n){const c=o.light,h=s.position;if(a||i==="low"||Math.abs(h.x)>368||Math.abs(h.z)>368||h.y>315||li(h)){const y=a&&this.revision===o.revision&&i!=="low";c.paneBlend.value=y?1-Z.smoothstep(this.eye.distanceTo(h),.01,.97):0,c.paneBlend.value||c.paneMaps.value.fill(null),this.moved=!0;return}if(this.moved||this.revision!==o.revision){this.moved=!1,this.selected=c1(t,s,this.blockers).slice(0,i==="high"?3:2),this.cursor=0,this.revision=o.revision,this.eye.copy(h),c.paneMaps.value.fill(null);for(const y of c.panePlanes.value)y.set(0,0,0,0)}if(c.paneBlend.value=this.selected.length?1:0,!this.selected.length||this.cursor>=this.selected.length&&l-this.last<482)return;const d=this.cursor++%this.selected.length,{normal:f,h:p,crop:g}=this.selected[d],m=this.camera;if(!m.aim(s,f,p,g))return;const v=i==="high"?640:384;let u=this.images[d];u||(u=this.images[d]=new Ct(v,v,{type:this.type,minFilter:qt,generateMipmaps:!0}),u.texture.name="Glass reflection "+d),u.setSize(v,v),this.last=l,m.layers.set(2),n?.(m,d+1),this.saved.copy(c.mirrorNormal.value);const b=c.reflectedHeight.value,x=c.mirrorLevel.value;c.paneMaps.value[d]=null,c.mirrorLevel.value=-1e4,c.mirrorNormal.value.copy(f),c.reflectedHeight.value=p,c.reflectedView.value=!0,ii(e,u);try{e.render(t,m)}finally{c.reflectedView.value=!1,c.mirrorNormal.value.copy(this.saved),c.mirrorLevel.value=x,c.reflectedHeight.value=b}c.paneMatrices.value[d].multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse),c.panePlanes.value[d].set(f.x,f.y,f.z,p),c.paneMaps.value[d]=u.texture}dispose(){for(const e of this.images)e?.dispose()}}const d1=`
uniform sampler2D paneMaps[3];
uniform vec4 panePlanes[3];
uniform mat4 paneMatrices[3];
uniform float paneBlend;

vec4 paneImage(sampler2D image,vec4 plane,mat4 projector,vec3 p,vec3 n,float facet,float lod){
  float gap=dot(plane.xyz,p)-plane.w;
  float align=dot(plane.xyz,n);
  if(align<.998||abs(gap)>.104)return vec4(0.);
  vec4 q=projector*vec4(p-gap*plane.xyz,1.);
  vec2 uv=.5+.5*q.xy/max(.01,q.w);
  vec2 rim=min(uv,1.-uv);
  float weight=smoothstep(.0,.026,min(rim.x,rim.y))*step(.01,q.w)*
               (1.-smoothstep(.057,.104,abs(gap)));
  if(weight<=0.)return vec4(0.);
  vec2 bend=vec2(facet*.011,.014*fract(facet*17.77))-vec2(.0055,.007);
  return vec4(textureLod(image,uv+bend,lod).rgb,weight);
}
`;class f1{slope=0;foot=0;top=0;tiers=[];x=0;y=0;z=0;radius=0;available=!1;constructor(e){if(this.tiers=e,e.length<6)return;const t=e[5].height-e[1].height;t<=0||(this.top=e[5].height-1,this.slope=(e[1].radius-e[5].radius)/t,this.foot=Math.min(...e.slice(1,6).map((s,o)=>s.radius+this.slope*e[o].height-4)))}update(e){if(this.available=!1,this.foot<=0||e.y<.5)return;const{x:t,y:s,z:o}=e;if(s<=this.top+1){let i=1;for(;i<5&&s>this.tiers[i].height;)i++;if(t*t+o*o<(this.tiers[i].radius+.5)**2)return}this.x=t,this.y=s,this.z=o,this.radius=this.foot-this.slope*s,this.available=!0}covered(e,t,s,o){const i=e-this.x,a=t-this.y,l=s-this.z;let n=0,c=1;if(this.y>this.top){if(t>=this.top)return!1;n=(this.top-this.y)/a}else t>this.top&&(c=(this.top-this.y)/a);t<.4&&(c=Math.min(c,(.4-this.y)/a));const h=this.x+o*this.z-1,d=e+o*s-1;if(h<0){if(d<=0)return!1;n=Math.max(n,h/(h-d))}else d<0&&(c=Math.min(c,h/(h-d)));if(n>=c)return!1;const f=this.slope*a,p=i*i+l*l-f*f,g=this.x*i+this.z*l+this.radius*f,m=p>0?Math.max(n,Math.min(c,-g/p)):p*(n+c)+2*g<0?c:n,v=this.x+m*i,u=this.z+m*l,b=this.radius-m*f;return v*v+u*u<b*b}hidden(e){if(!this.available)return!1;const{min:t,max:s}=e;if(Math.min(t.y,this.y)>=this.top)return!1;const o=this.z+t.z+s.z>0?.81:-.81;return this.behind(t,s,o)||this.behind(t,s,-o)}behind(e,t,s){for(let o=0;o<8;o++)if(!this.covered(o&1?t.x:e.x,o&4?e.y:t.y,o&2?t.z:e.z,s))return!1;return!0}}class p1{surfaces=[];hidden=[];frustum=new bt;view=new ne;hill;enabled=!0;index(e,t){this.surfaces.length=0,this.hill=new f1(t);for(const s of e)s.updateWorldMatrix(!0,!0),s.traverse(o=>{if(!(o instanceof ke)||o instanceof ze||Array.isArray(o.material)||!/^MT_(stone|trim|paving|wall_dark|terrain|rock|mountain|wood|roof|roof_warm|metal|dark|statuary|gold|silver|marble|glass|patina|verdigris|basalt|black_marble|hide|glaze)$/.test(o.material.name))return;const i=o.geometry.boundingBox;if(!i||i.isEmpty())return;const a=i.clone().applyMatrix4(o.matrixWorld).expandByScalar(.04);this.surfaces.push({mesh:o,box:a})})}begin(e){if(!(!this.enabled||!this.hill)){this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.hill.update(e.position);for(const{mesh:t,box:s}of this.surfaces)!t.layers.isEnabled(0)||!t.visible||this.frustum.intersectsBox(s)&&!this.hill.hidden(s)||(this.hidden.push(t),t.layers.disable(0))}}end(){for(const e of this.hidden)e.layers.enable(0);this.hidden.length=0}}const rs=9;function u1(r){const e=[[0,-.165],[.071,-.165],[.074,-.15],[.045,-.137],[.044,-.12],[.073,-.103],[.073,-.092],[.065,-.091],[.069,.091],[.079,.092],[.081,.107],[.043,.142],[.026,.144],[.024,.16],[0,.16]].map(([s,o])=>new me(s,o)),t=new ze(new Sn(e,6),new wt({vertexShader:`
      varying vec2 pane;
      void main(){
        pane=vec2(uv.x*6.,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 pane;
      void main(){
        float glass=step(abs(pane.y),.091)*step(abs(fract(pane.x)-.5),.454);
        float fire=exp(-19.*abs(pane.y));
        float rim=1.-smoothstep(.001,.006,abs(abs(pane.y)-.102));
        vec3 brass=vec3(.15,.077,.022)*(.23+.77*fire+rim);
        vec3 glow=vec3(3.2,1.34,.31)+vec3(3.5,2.1,.64)*fire;
        gl_FragColor=vec4(mix(brass,glow,glass),1.);
      }`}),r);return t.name="Market oil lamps",t.layers.enable(rs),t.count=0,t.visible=!1,t}class m1{constructor(e,t,s){this.type=e,this.light=s,this.lamps=u1(s.counterLamps.value.length),t.add(this.lamps)}counters=[];camera;active;revision=-1;lamps;setStands(e){const t=new Map(e.paths.map(a=>[a.id,a.points[0]]));this.counters=[];const s=this.light.counterLamps.value;for(const a of s)a.set(0,-1e3,0);this.lamps.count=0;for(const a of e.agents){if(!/^stall-\d+-trader$/.test(a.path))continue;const l=t.get(a.path);if(!l||a.yaw===void 0)continue;const n=Math.cos(a.yaw),c=Math.sin(a.yaw),h=Ie.depth+Ie.setback;this.counters.push({centre:new F(c*h,Ie.base-Ie.floor+.194,n*h).add(new F(...l)),angle:new me(n,c)});const d=s[this.lamps.count];if(d){const f=Ie.setback+.55;d.set(.735*n+f*c,1.0125-Ie.floor+.165,-.735*c+f*n).add(new F(...l)),this.lamps.setMatrixAt(this.lamps.count++,new ne().makeRotationY(a.yaw).setPosition(d))}}this.lamps.instanceMatrix.needsUpdate=!0,this.lamps.computeBoundingSphere();const{center:o,radius:i}=this.lamps.boundingSphere;this.light.marketBounds.value.set(o.x,o.y,o.z,i+3.2),this.active=void 0}render(e,t,s,o,i,a){const l=o.light;this.lamps.visible=l.night.value&&this.lamps.count>0,l.stallMap.value=null,l.stallBlend.value=0;let n,c=100;for(const d of this.counters){const f=d.centre.distanceToSquared(s.position);f<c&&(c=f,n=d)}if(!n||i==="low"){this.camera&&(i==="low"||this.camera.position.distanceToSquared(s.position)>48**2)&&this.releaseProbe();return}const h=i==="high"?192:128;if(this.camera?.renderTarget.width!==h||this.revision!==o.revision||this.active!==n){if(a)return;if(this.camera?.renderTarget.width!==h){this.releaseProbe();const f=new pa(h,{type:this.type,generateMipmaps:!0,minFilter:qt});f.texture.name="Canopy and market street",this.camera=new ua(.205,43,f),this.camera.layers.set(rs)}this.camera.position.copy(n.centre);const d=o.sun.shadow.needsUpdate;try{this.camera.update(e,t)}finally{d&&(o.sun.shadow.needsUpdate=!0)}this.revision=o.revision,this.active=n}l.stallMap.value=this.camera.renderTarget.texture,l.stallCentre.value.copy(n.centre),l.stallYaw.value.copy(n.angle),l.stallBlend.value=1-Z.smoothstep(c,25,100)}releaseProbe(){this.camera?.renderTarget.dispose(),this.camera=void 0,this.active=void 0,this.revision=-1}dispose(){this.releaseProbe(),this.lamps.removeFromParent(),this.lamps.dispose(),this.lamps.geometry.dispose(),this.lamps.material.dispose()}}const g1=`
uniform highp samplerCube stallMap;
uniform vec3 stallCentre;
uniform vec2 stallYaw;
uniform float stallBlend;

vec3 clayReflection(vec3 point,vec3 ray,float lod,vec3 fallback){
  if(stallBlend<=0.)return fallback;
  vec3 offset=point-stallCentre;
  mat2 stall=mat2(stallYaw,vec2(-stallYaw.y,stallYaw.x));
  vec3 p=offset,d=ray;
  p.xz=stall*p.xz;
  d.xz=stall*d.xz;
  // The awning ends above the eye side of the table. Beyond its edge
  // a ray sees white masonry across the lane, or a gap of sky.
  vec3 lo=vec3(-2.78,-.2615,-2.14),hi=vec3(2.78,1.81,1.26);
  if(any(lessThan(p,lo))||any(greaterThan(p,hi)))return fallback;
  // Stretch the top of the box to the pitched linen in the local frame.
  float top=(1.69-p.y-.176*p.z)/max(.00001,d.y+.176*d.z);
  float bottom=(p.y-lo.y)/max(.00001,-d.y);
  vec2 sides=abs(mix(lo.xz,hi.xz,step(0.,d.xz))-p.xz)/max(abs(d.xz),vec2(.00001));
  float t=max(0.,min(min(sides.x,sides.y),min(top,bottom)));
  vec3 surroundings=textureLod(stallMap,offset+ray*t,lod).rgb;
  return mix(fallback,surroundings,stallBlend);
}
`,v1=[{z0:-1420,slope:.276,phase:0,start:-1080,foot:-184,rise:34,width:2.7,outlet:[10125,10350,10400,1546,.62]},{z0:856,slope:.38,phase:1,start:-661,foot:-529,rise:38,width:2},{z0:1925,slope:.488,phase:2,start:-551,foot:-71,rise:71,width:2.36}],b1=.227,x1=[[118,438,.41],[-137,-461,.19],[480,-175,-.16],[472,201,-.46],[270,-402,.6]],y1=[12.3,14.4],w1=142,k1=246,M1=62,T1=[[[157,625,0],[32,147,-.41],[5.8,49,.65],[1.6,16,.32]],[[107,491,.21],[35,125,1.1],[6.7,43,1.45],[1.5,14,.12]],[[53,331,.41],[7.3,35,1.86]]],et={angle:b1,orchards:x1,spacing:y1,depth:w1,width:k1,rowVariation:M1,shears:T1},S1={crossing:18740,span:{end:300,pitch:22,runs:[12,11],lost:4,halfBody:8,noseRadius:3.57,bases:[1,4,7,9]},halfWidth:191,harbourSetback:66,quayOffset:64,bends:[[-21100,-17250,1490],[-12200,-7200,910],[-8820,-2450,-1340],[-2100,5800,-16010],[6150,9410,-1480]],northwardShift:-1490,harlondZ:4390},z1={turns:[[775,250,-.34],[1550,1900,-.64],[16900,1600,.98]]},A1={centre:570,apronCentre:352.25,approach:[28,762],ride:8.6,southGateZ:5490,turns:[[3400,1200,-.84]]},E1=[-10500,32100,-21500,13500],ls={anduin:S1,eastRoad:z1,northRoad:A1,bounds:E1},{anduin:Oe,eastRoad:Fa,northRoad:Fe}=ls,Na=(r,e,t)=>{const s=Math.max(0,Math.min(1,(t-r)/(e-r)));return s*s*(3-2*s)},Oa=(r,e)=>{let t=0;for(const[s,o,i]of e){const a=Math.max(0,r-s);t+=i*(a>=o?a-.5*o:.5*a*a/o)}return t};function We(r){let e=Oe.crossing+Oe.northwardShift;for(const[t,s,o]of Oe.bends)e+=o*Na(t,s,r);return e}const Do=r=>Oa(r,Fa.turns),ci=r=>Fe.apronCentre+Na(Fe.approach[0],Fe.approach[1],Math.abs(r))*(Fe.centre-Fe.apronCentre+130*Math.sin(r/2900))+Oa(r,Fe.turns),Ns=Fe.ride,Ia=Fe.southGateZ;function Rt(r){let e=0;for(const[t,s,o]of Oe.bends){const i=(r-t)/(s-t);i>0&&i<1&&(e+=6*o*i*(1-i)/(s-t))}return Math.hypot(1,e)}const us=r=>We(r)-Oe.halfWidth*Rt(r),Os=r=>Math.min(We(r)-326,us(r)-Oe.harbourSetback*Math.hypot(1,us(r+.5)-us(r-.5))),Ro=Os(Oe.harlondZ),ms=ci(820),Li=(Os(Oe.harlondZ-1)-Os(Oe.harlondZ+1))*.5;function Is(r){if(r<ms-6||r>Ro+Oe.quayOffset/Math.hypot(1,Li)+.001)return 1/0;if(r>Ro)return Oe.harlondZ+Li*(r-Ro);const e=Math.max(0,(r-ms)/(Ro-ms));return 820+(Oe.harlondZ-820)*e+171*Math.sin(2*Math.PI*e)}const ce=r=>r.toFixed(7),Ha=`
float riverCentre(float z){
  return ${ce(Oe.crossing+Oe.northwardShift)}
   ${Oe.bends.map(([r,e,t])=>`+(${ce(t)})*smoothstep(${ce(r)},${ce(e)},z)`).join(`
   `)};
}
float riverScale(float z){
  float slope=0.;
  ${Oe.bends.map(([r,e,t])=>`{
    float t=clamp((z-(${ce(r)}))/${ce(e-r)},0.,1.);
    slope+=${ce(6*t/(e-r))}*t*(1.-t);
  }`).join(`
`)}
  return sqrt(1.+slope*slope);
}
`,gs=(r,e)=>et.shears[r].map(([t,s,o])=>`${ce(t)}*sin(${e}/${ce(s)}+(${ce(o)}))`).join("+"),Ri=`
// The trees, strips of worn ground and turning headlands all use the
// same planting frame. Resolve only the small plots by the first wall.
vec2 orchardPoint(vec2 p){
  ${et.orchards.map(([r,e,t])=>`{
    vec2 q=p-vec2(${ce(r)},${ce(e)});
    if(dot(q,q)<7600.)return mat2(${ce(Math.cos(t))},${ce(-Math.sin(t))},
      ${ce(Math.sin(t))},${ce(Math.cos(t))})*q;
  }`).join(`
  `)}
  return vec2(128.);
}
vec2 orchardRows(){return vec2(${et.spacing.map(ce).join(",")});}
// Inverse transformation in assets/source/fields.py.
vec2 farmPlot(vec2 p,out vec2 size){
  vec2 q=mat2(${ce(Math.cos(et.angle))},-${ce(Math.sin(et.angle))},
              ${ce(Math.sin(et.angle))},${ce(Math.cos(et.angle))})*p;
  q.x+=${gs(0,"q.y")};
  q.y+=${gs(1,"q.x")};
  q.x+=${gs(2,"q.y")};
  float row=floor(q.y/${ce(et.depth)});
  size=vec2(${ce(et.width)}+${ce(et.rowVariation)}*sin(row*34.71),${ce(et.depth)});
  q.x+=523.*sin(row*13.765+.217);
  return q/size;
}
float bend(float u,float span){
  return u>=span?u-span*.5:max(0.,u)*max(0.,u)/max(.001,2.*span);
}
float northRoadX(float z){
  float firstTurn=smoothstep(${ce(Fe.approach[0])},${ce(Fe.approach[1])},abs(z));
  return ${ce(Fe.apronCentre)}+firstTurn*(${ce(Fe.centre-Fe.apronCentre)}+130.*sin(z/2900.))
    ${Fe.turns.map(([r,e,t])=>`+(${ce(t)})*bend(z-${ce(r)},${ce(e)})`).join(`
   `)};
}
const float rideWidth=${ce(Fe.ride)};
const float southRoadEnd=${ce(Fe.southGateZ)};
float eastRoadZ(float x){
  return 0. ${Fa.turns.map(([r,e,t])=>`+(${ce(t)})*bend(x-${ce(r)},${ce(e)})`).join(`
   `)};
}
`;function cs(r,e){const t=r.phase,s=r.z0+r.slope*e+80*Math.sin(e/226+t)+23*Math.sin(e/71+1.45*t)+6.32*Math.sin(e/19+t*2.3)+1.43*Math.sin(e/7+t);if(!r.outlet)return s;const[o,i,a,l,n]=r.outlet,c=Hs((e-o)/(i-o));return s+(l+(e-a)*n-s)*c*c*(3-2*c)}const Ua=v1.map(r=>{for(let e=0;e<18e3;e+=4){const t=cs(r,e);if(We(t)-e<144*Rt(t))return{...r,end:e}}throw new Error("The stream misses Anduin")});function Hs(r){return Math.max(0,Math.min(1,r))}function Ga(r,e){const t=Hs((e-r.start)/(r.end-r.start)),s=Math.max(0,(r.foot-e)/(r.foot-r.start)),o=Hs((e-r.end+872)/852);return r.rise*s**2.19-.47-3.41*t-.83*o*o*(3-2*o)}function P1(r,e){return Ua.find(t=>r>t.start-4&&r<t.end+4&&Math.abs(e-cs(t,r))<14)}function D1({x:r,y:e,z:t}){if(e<-4.65||e>104||r<-1080||r>10880)return null;for(const s of Ua){if(r<s.start||r>s.end-89||Math.abs(t-cs(s,r))>95)continue;const o=Math.round(25*Ga(s,r))*.04;if(e>o+.055&&o>-4.6)return o}return null}class L1{camera=new no(-384,384,384,-384,1,481);depth=new zo({side:Ne,colorWrite:!1});target=new Ct(1,1,{format:ss});constructor(){this.camera.layers.set(1),this.camera.position.set(0,400,0),this.camera.up.set(0,0,-1),this.camera.lookAt(0,0,0),this.target.depthTexture=new Eo(1,1,ro),this.target.depthTexture.name="Roof height"}render(e,t,s,o,i){const a=s.light;if(o==="low"){a.skyPhase.value=-1;return}if(this.target.width===1){Lt(this.camera,!!e.capabilities?.reversedDepthBuffer),this.target.setSize(2048,2048);const l=t.overrideMaterial;try{e.setRenderTarget(this.target),t.overrideMaterial=this.depth,e.render(t,this.camera)}finally{t.overrideMaterial=l}}a.roofDepth.value=this.target.depthTexture,a.skyPhase.value=i}dispose(){this.depth.dispose(),this.target.dispose()}}function Va(r,e,t,s){const o=new Map;e.traverseVisible(i=>{!(i instanceof ke)||!i.material.map||(i.layers.isEnabled(4)&&o.set(4,i.material.map),i.layers.isEnabled(6)&&o.set(6,i.material.map),i.layers.isEnabled(7)&&o.set(7,i.material.map))});for(const[i,a]of o)s.map=a,e.overrideMaterial=s,r.autoClear=!1,t.layers.set(i),r.render(e,t)}function R1(r,e){const t=r==="high"?3840:2816,s=r==="high"?3072:2304,o=Math.min(1,e/(t+s));return[Math.floor(t*o),Math.floor(s*o)]}class _1{camera=new no(-4530,4530,4530,-4530,1,14600);depth=new zo({side:Ne,colorWrite:!1});leaves=new zo({side:Ne,colorWrite:!1,alphaTest:.33});target=new Ct(1,1,{format:ss});anchor=new F(2350,185,0);revision=-1;constructor(){this.target.depthTexture=new Eo(1,1,ro),this.target.depthTexture.name="Pelennor sunlight"}render(e,t,s,o){const i=s.light;if(o==="low"){i.valleyTexel.value=0;return}const[a,l]=R1(o,e.capabilities.maxTextureSize);if(this.revision!==s.landscapeRevision||this.target.height!==a){this.revision=s.landscapeRevision,this.target.setSize(a+l,a);const n=this.camera;Lt(n,!!e.capabilities?.reversedDepthBuffer),n.position.copy(this.anchor).addScaledVector(i.sunDirection.value,7300),n.lookAt(this.anchor),n.updateMatrixWorld();const c=t.overrideMaterial,h=e.autoClear,d=(f,p,g=0,m=p)=>{this.target.viewport.set(f,g,m,p),e.setRenderTarget(this.target),e.autoClear=f===0,t.overrideMaterial=this.depth,n.layers.set(3),e.render(t,n),Va(e,t,n,this.leaves)};try{n.left=n.bottom=-4530,n.right=n.top=4530,n.updateProjectionMatrix(),i.valleyMatrix.value.copy(oi(n.reversedDepth)).multiply(n.projectionMatrix).multiply(n.matrixWorldInverse),d(0,a);const f=new F(634,41,0).applyMatrix4(i.valleyMatrix.value),p=(f.x-.5)*9060,g=(f.y-.5)*9060,m=888;if(n.left=p-m,n.right=p+m,n.bottom=g-m,n.top=g+m,n.updateProjectionMatrix(),i.innerValley.value.set(f.x,f.y,4530/m,l),d(a,l),s.region){const v=Math.min(a-l,Math.floor(l/4)),u=[s.region.osgiliath,s.region.causeway,s.region.harlond];for(const[b,[x,y]]of u.entries()){const k=new F(x,12,y),w=[976,364,520][b],M=b===0?2:1,E=k.clone().applyMatrix4(i.valleyMatrix.value);i.outerValley.value[b].set(E.x,E.y,E.z-7299/14599,9060/w),n.position.copy(k).addScaledVector(i.sunDirection.value,7300),n.left=-(n.right=w*M/2),n.bottom=-(n.top=w/2),n.updateMatrixWorld(),n.updateProjectionMatrix(),d(a+(b===0?0:b+1)*v,v,l,v*M)}}else for(const v of i.outerValley.value)v.w=0}finally{t.overrideMaterial=c,e.autoClear=h}}i.valleyDepth.value=this.target.depthTexture,i.valleyTexel.value=1/a}dispose(){this.target.dispose(),this.depth.dispose(),this.leaves.dispose()}}class C1{camera=new no(-41,41,41,-41,1,960);depth=new zo({side:Ne,colorWrite:!1});target=new Ct(1,1,{format:ss});leaves=new zo({side:Ne,colorWrite:!1,alphaTest:.34});anchor=new F(1e5,0,0);focus=new F;revision=-1;constructor(){this.camera.layers.set(1),this.target.depthTexture=new Eo(1,1,ro),this.target.depthTexture.name="Near sun depth"}prime(e,t,s,o){const i=t.overrideMaterial,a=s.layers.mask;try{s.layers.set(1),t.overrideMaterial=this.depth,e.render(t,s);const l=o.children.find(n=>n.layers.isEnabled(4));l instanceof ke&&l.material.map&&(this.leaves.map=l.material.map,s.layers.set(4),t.overrideMaterial=this.leaves,e.render(t,s))}finally{t.overrideMaterial=i,s.layers.mask=a,this.leaves.map=null}}render(e,t,s,o,i,a){const l=o.light,n=s.position;if(l.localTexel.value=0,i==="low"||!o.closeToGround&&(n.y>326||n.x*n.x+n.z*n.z>510*510&&n.y>118))return;s.getWorldDirection(this.focus).multiplyScalar(12).add(n);const c=i==="high"?2048:1536,h=l.woodland.value>0?a?11:8:a?24:13,d=this.anchor.distanceToSquared(this.focus)>h*h;if(this.revision!==o.revision||this.target.width!==c||d){this.target.setSize(c,c),this.revision=o.revision,this.anchor.copy(this.focus).multiplyScalar(1/8).round().multiplyScalar(8),Lt(this.camera,s.reversedDepth),this.camera.position.copy(this.anchor).addScaledVector(l.sunDirection.value,520),this.camera.lookAt(this.anchor),this.camera.updateMatrixWorld(),l.localMatrix.value.copy(oi(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);const f=t.overrideMaterial,p=e.autoClear;t.overrideMaterial=this.depth;try{e.setRenderTarget(this.target),e.render(t,this.camera),Va(e,t,this.camera,this.leaves)}finally{this.camera.layers.set(1),t.overrideMaterial=f,e.autoClear=p}}l.localDepth.value=this.target.depthTexture,l.localTexel.value=1/c}dispose(){this.target.dispose(),this.depth.dispose(),this.leaves.dispose()}}class j1{normal=new F(0,1,0);camera=new ja;target;look=new F;frustum=new bt;vp=new ne;sphere=new ct;eyeMatrix=new ne;eyeProjection=new ne;revision=-1;last=-1e5;level=-1e4;moving=!1;constructor(e){this.target=new Ct(1,1,{type:e,generateMipmaps:!0,minFilter:qt}),this.target.texture.name="Clipped planar reflection"}surface(e){const t=e.position;if(this.normal.set(0,1,0),li(t))return Fs;const s=D1(t);if(s!==null)return s;if(t.y>-4.6&&t.y<1600&&Math.abs(t.x-We(t.z))<2350*Rt(t.z)){const a=We(t.z);if(e.getWorldDirection(this.look),Math.abs(t.x-a)<238*Rt(t.z)||this.look.x*(a-t.x)>0||this.look.y<-.68)return-4.7}this.vp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.vp,e.coordinateSystem,e.reversedDepth);for(const{center:a,radius:l}of Mr)if(!(t.y<=a.y+.04||t.distanceToSquared(a)>l*l*610)&&(this.sphere.set(a,l),this.frustum.intersectsSphere(this.sphere)))return a.y;const o=316,i=Math.hypot(t.x,t.z);if(t.y>-2&&t.y<72&&i>o+.45&&i<o+128){const a=o+8;if(this.sphere.center.set(a,13,0),this.sphere.radius=24,t.x>a+.45&&Math.abs(t.z)<82&&this.frustum.intersectsSphere(this.sphere))return this.normal.set(1,0,0),a;const l=this.normal.set(t.x/i,0,t.z/i);if(this.sphere.center.copy(l).multiplyScalar(o),this.sphere.center.y=8,this.sphere.radius=47,e.getWorldDirection(this.look),this.look.dot(l)<.16&&this.frustum.intersectsSphere(this.sphere))return o}return null}render(e,t,s,o,i,a,l,n){const c=o.light,h=i==="low"?null:this.surface(s);if(h===null){c.mirrorLevel.value=-1e4,this.level=-1e4;return}const d=h===Fs;if(!(this.revision!==o.revision||h!==this.level||this.moving!==a||!a&&!this.eyeProjection.equals(s.projectionMatrix))&&l-this.last<(d?a?24:920:a?82:245)&&(a||this.eyeMatrix.equals(s.matrixWorld)))return;this.revision=o.revision,this.level=h,this.last=l,this.moving=a,this.eyeMatrix.copy(s.matrixWorld),this.eyeProjection.copy(s.projectionMatrix);const p=this.camera,g=this.normal;if(!p.aim(s,g,h)){c.mirrorLevel.value=this.level=-1e4;return}const m=d?i==="high"?1280:896:i==="high"?1024:640;this.target.setSize(m,Math.min(1024,Math.round(m/p.aspect))),c.mirror.value=null,c.mirrorLevel.value=-1e4,p.layers.set(d?Gt:2),d||n?.(p,0),ii(e,this.target),c.mirrorNormal.value.copy(g),c.reflectedHeight.value=h,c.reflectedView.value=!0;try{e.render(t,p)}finally{c.reflectedView.value=!1}c.mirrorMatrix.value.multiplyMatrices(p.projectionMatrix,p.matrixWorldInverse),c.mirror.value=this.target.texture,c.mirrorLevel.value=h}invalidate(){this.revision=-1}dispose(){this.target.dispose()}}function F1(r,e){const t=e.parent,s=t?.children.indexOf(e)??-1,o=e.visible,i=e.children.map(a=>({o:a,visible:a.visible,count:a instanceof ze?a.count:0,bounds:a instanceof ze?a.boundingSphere:null}));for(const{o:a}of i)a.visible=a instanceof ze,a instanceof ze&&(a.count=Math.min(1,a.instanceMatrix.count));return e.visible=!0,r.add(e),()=>{e.removeFromParent(),t&&(t.add(e),t.children.splice(s,0,t.children.pop())),e.visible=o;for(const{o:a,visible:l,count:n,bounds:c}of i)a.visible=l,a instanceof ze&&(a.count=n,a.boundingSphere=c)}}function N1(r,e,t,s,o,i,a,l){const n=Be("First flight",e.texture.type,!0,e.depthTexture.type);n.setSize(8,8);const c=new ma,h=new is(44,1,.1,24);Lt(h,r.capabilities.reversedDepthBuffer),h.position.z=3,h.layers.enable(2);const d=new ei;d.position.set(1,2,1),d.castShadow=!0,d.shadow.mapSize.set(8,8),c.add(d,new ga);const f=[];t.traverse(b=>{b instanceof ke&&(b.castShadow=!0,f.push(b))});const p=f.find(b=>b.material instanceof lo&&b.material.map),g=p&&new ke(p.geometry,p.material);g&&(g.visible=!1,g.castShadow=!0,c.add(g)),c.add(t);const m=o&&new ze(o.geometry,o.material,1);m&&c.add(m),i&&c.add(new Zs(i.geometry,i.material));const v=r.getRenderTarget(),u=s&&F1(c,s);try{if(r.setRenderTarget(n),r.render(c,h),g){g.visible=!0;for(const b of f)b.castShadow=b===p;r.render(c,h)}s&&a.prime(r,c,h,s);for(const b of l)b.draw(r,n)}finally{r.setRenderTarget(v),t.removeFromParent(),u?.(),m?.dispose(),d.dispose(),n.dispose()}}const hs=`// Exponential atmosphere integrated along the camera ray, including the
// horizontal limit. The shallow cool layer stays in the valleys at dawn.
float columnDensity(float y0,float y1,float H) {
  float a=clamp(y0/H,-.12,18.), b=clamp(y1/H,-.12,18.);
  return abs(a-b)<.001 ? exp(-.5*(a+b)) : (exp(-a)-exp(-b))/(b-a);
}
vec3 airTransmission(float travel,float start,float end,float duskMix){
  float low=columnDensity(start,end,185.);
  float air=columnDensity(start,end,2950.);
  // A finite bank of dense air in the Vale and a clearer regional
  // layer. Extinction increases monotonically beyond the river. The
  // ruins across five leagues keep about half their contrast (V.1).
  float regional=(.0000106*air+.0000093*low)*travel;
  float local=(.181+.175*low)*(1.-exp(-travel/3360.));
  float haze=(regional+local)*mix(.356,1.,smoothstep(302.,4340.,travel));
  return exp(-haze*(1.+.104*duskMix)*vec3(.904,1.,1.098));
}
vec3 pathRadiance(float travel,float facing,float duskMix,vec3 tint,vec3 skyLine,out vec3 farAir){
  vec3 skylight=mix(vec3(.279,.445,.527),vec3(.38,.32,.37),duskMix)*fillTint;
  vec3 colour=mix(skylight,skyLine,.095+.78*smoothstep(1950.,9550.,travel));
  colour+=tint*(.324*pow(facing,5.)+1.54*pow(facing,24.));
  farAir=skyLine+tint*((.31+.28*duskMix)*pow(facing,6.)+.22*pow(facing,23.)+.85*pow(facing,490.));
  return mix(colour,farAir,smoothstep(3700.,19870.,travel)*.97);
}

// Integral of exp(-r²) between the two ends of a finite ray in a
// nonuniform mist bank. Use the closest point to the centre to keep
// long views over the mountains well conditioned. The odd rational
// approximation to the error function is within 0.001 of erf.
vec2 erfApprox(vec2 t){
  vec2 a=min(abs(t),vec2(7.));
  vec2 d=1.+a*(.278393+a*(.230389+a*(.000972+a*.078108)));
  d*=d;
  return sign(t)*(1.-1./(d*d));
}
float mistLength(vec3 origin,vec3 segment,vec3 centre,vec3 radii){
  vec3 a=(origin-centre)/radii,b=segment/radii;
  float k=inversesqrt(max(1.e-12,dot(b,b)));
  vec3 dir=b*k;
  float u=dot(a,dir);
  vec3 foot=a-dir*u;
  vec2 span=erfApprox(vec2(u,u+1./k));
  return .8862269*k*exp(-dot(foot,foot))*max(0.,span.y-span.x);
}
// Elevation and prevailing wind confine most of the cool dawn layer
// to the base of Mindolluin, the northern orchards and the river vale.
// Integrate on both sides of a mirror with identical world coordinates.
vec3 valleyAir(vec3 eye,vec3 segment,float distanceToPoint,float elevation,float duskMix){
  vec3 t=airTransmission(distanceToPoint,eye.y,eye.y+segment.y,duskMix);
  if(distanceToPoint<28.)return t;
  float dawn=night?0.:(1.-smoothstep(.26,.44,elevation))*(1.-duskMix);
  float slope=mistLength(eye,segment,vec3(-702.,116.,-26.),vec3(478.,203.,1490.));
  float stream=mistLength(eye,segment,vec3(330.,29.,-635.),vec3(1325.,78.,827.));
  float plain=mistLength(eye,segment,vec3(3660.,52.,1140.),vec3(2448.,101.,4378.));
  float density=slope*(.000183+.000159*dawn)+stream*(.000072+.000132*dawn)+plain*(.000026+.000027*dawn);
  float opticalDepth=density*distanceToPoint*smoothstep(28.,161.,distanceToPoint);
  return t*exp(-opticalDepth*vec3(.953,1.,1.036));
}
`,O1=`varying vec2 vUv;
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
        float mass=(1.18+.42*travel)*exp2(-8.*dot(delta,delta));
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
    rgb=mix(rgb,previous,blend);
  }
  gl_FragColor=vec4(min(rgb,vec3(96.)),actor?-z:z);
#endif
}
`;function Xo(r,e){let t=0;for(let s=1/e;r>0;s/=e,r=Math.floor(r/e))t+=r%e*s;return t}const _i=Array.from({length:16},(r,e)=>[Xo(e+1,2)-.5,Xo(e+1,3)-.5]);class I1{last=new ne;lastFov=0;settle=0;update(e,t){const s=this.last.elements,o=e.matrixWorld.elements,i=Math.hypot(s[12]-o[12],s[13]-o[13],s[14]-o[14]),a=Math.hypot(s[8]-o[8],s[9]-o[9],s[10]-o[10]),l=e.getEffectiveFOV();return(i>.003||a*e.zoom>15e-6||Math.abs(this.lastFov-l)>5e-4)&&(this.last.copy(e.matrixWorld),this.lastFov=l,this.settle=t+145),t<this.settle}}class H1{last=0;frames=0;cost=0;clear=0;lastMove=0;level=0;resetWindow(){this.cost=this.frames=0}reset(){this.last=this.lastMove=this.level=this.clear=0,this.resetWindow()}scale(e,t=0){const o=(e==="high"?.88:e==="low"?.72:.76)*(this.level===0?1:this.level===1?.86:.72);return this.level!==2||e!=="balanced"||t<=0?o:Math.min(o,Math.max(.45,Math.sqrt(1280*720/t)))}update(e,t){const s=this.level,o=e-this.last;return!t||o<=0||o>180||this.last===0?(this.clear=0,this.resetWindow(),e-this.lastMove>3200&&(this.level=0)):(this.frames++,this.cost+=Math.min(2,Math.max(0,(o-18)/14)),this.frames===24&&(this.cost>=5?(this.level=Math.min(2,this.level+1),this.clear=0):this.cost<1.6?++this.clear===5&&(this.level=Math.max(0,this.level-1),this.clear=0):this.clear=0,this.resetWindow())),t&&(this.lastMove=e),this.last=t?e:0,s!==this.level}}class U1{constructor(e,t,s,o,i,a){this.device=e,this.scene=t,this.camera=s,this.air=o,this.final=i,this.hdr=e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float");const l=this.hdr?Qs:bo,n=s.reversedDepth?zn:ro;this.world=Be("Stationary world",l,!0,n),this.travel=Be("Motion world",l,!0,n),this.resolved=[Be("Current exposure",l),Be("Previous exposure",l)],this.ao=new kr(s),this.mirror=new j1(l),this.windows=new h1(l,a),this.hall=new r1(l),this.market=new m1(l,t,o.light),this.lens=new t1(l,o.light),this.clouds=new Qr(o.light),i&&(this.spray=new Ar(t,o.light));const c=Po+as+ns+hs+O1,h={cloudMap:o.light.cloudMap,cloudStrength:o.light.cloudStrength,...this.uniforms,...this.crowd.uniforms,...o.light.lightUniforms,hallLit:o.light.hallLit,woodland:o.light.woodland};this.resolve=new st("Aerial perspective and temporal resolve",c,h),this.lit=Be("Illuminated moving samples",l),this.shadeFlight=new st("Flight atmosphere and occlusion",`#define SHADE_FLIGHT
`+c,h),this.accumulate=new st("Flight reconstruction",`#define SHADED_INPUT
`+c,{...h,frame:{value:this.lit.texture}})}ao;quality="balanced";visibility=new p1;motion=new I1;budget=new H1;sequence=new s1;trackingDistance=0;local=new C1;crowd=new Or;roofs=new L1;valley=new _1;clouds;onReflection;windows;mirror;hall;market;lens;spray;world;travel;resolved;resolve;lit;shadeFlight;accumulate;current=0;photograph=0;revision=-1;movingFrames=0;lastProjection=new ne;width=1;height=1;hdr;moving=!0;samples=0;adaptive=!0;optics=!0;exposure=1;subject;uniforms={frame:{value:null},history:{value:null},depthMap:{value:null},visibility:{value:null},cameraWorld:{value:new ne},clipRange:{value:new me(.1,24)},tanFov:{value:new me(.404,.404)},pixel:{value:new me(1/8,1/8)},previousClip:{value:new ne},offsetUV:{value:new me},reproject:{value:!1},still:{value:!1},ambient:{value:!0},hasHistory:{value:!1},historyBlend:{value:0},reconstruction:{value:0}};setQuality(e){this.quality=e,this.ao.configure(e,this.final&&this.hdr),this.air.setQuality(e),this.resize(this.width,this.height)}resize(e,t){this.width=e,this.height=t,this.budget.reset();const s=this.budget.scale(this.quality);this.world.setSize(e,t),(!this.hdr||this.quality==="low")&&this.lit.setSize(1,1),this.travel.setSize(Math.ceil(e*s),Math.ceil(t*s)),this.resolved.forEach(o=>o.setSize(e,t)),this.windows.invalidate(),this.mirror.invalidate(),this.samples=this.movingFrames=0}openShutter(e){if(!this.hdr)throw Error("The offline shutter requires a half-float colour buffer");this.lens.openShutter(e)}get targetSamples(){return this.quality==="low"||!this.hdr?1:this.quality==="high"?16:8}get sampleCount(){return this.moving||this.revision!==this.air.revision?0:Math.min(this.targetSamples,this.samples||1)}async warmUp(e=this.scene){const t=this.device.getRenderTarget();let s;try{this.device.setRenderTarget(this.world),s=this.device.compileAsync(e,this.camera,this.scene)}finally{this.device.setRenderTarget(t)}await s}prime(e,t,s){const o=this.targetSamples>1?[this.resolve,this.shadeFlight,this.accumulate]:[this.resolve];N1(this.device,this.world,e,t,s,this.spray?.sample,this.local,o)}get renderSize(){const e=this.moving&&this.adaptive?this.travel:this.world;return[e.width,e.height]}render(e,t,s=-1,o=0){const{device:i,scene:a,camera:l,air:n,quality:c,uniforms:h}=this;if(l.updateMatrixWorld(),this.moving=this.motion.update(l,e),this.moving||n.settleDistricts(),o!==this.photograph&&(this.photograph=o,this.samples=this.movingFrames=0,this.windows.invalidate(),this.mirror.invalidate()),h.still.value=o!==0&&!this.moving,this.budget.update(e,this.moving&&this.adaptive)){const E=this.budget.scale(c,this.width*this.height);this.travel.setSize(Math.ceil(this.width*E),Math.ceil(this.height*E))}(!this.moving||n.revision!==this.revision)&&(this.movingFrames=0),(this.moving||n.revision!==this.revision)&&(this.samples=0),this.revision=n.revision;const d=this.moving&&this.adaptive?this.travel:this.world,f=this.targetSamples,p=f>1,g=this.moving&&p,m=g?this.movingFrames:this.samples;if(n.light.canopyPhase.value=.5,n.light.eyeTexel.value=0,n.light.valleyOffset.value.set(0,0),this.final){this.clouds.render(i,c!=="low"),this.roofs.render(i,a,n,c,p?Xo(this.samples%f,2):0),this.valley.render(i,a,n,c),this.local.render(i,a,l,n,c,this.moving),this.crowd.render(i,a,l,n.light.sunDirection.value,c,t),this.spray?.update(l,c,d.height);const E=n.sun.shadow.needsUpdate;this.hall.render(i,a,l,n,c),this.market.render(i,a,l,n,c,this.moving),this.mirror.render(i,a,l,n,c,this.moving,e,this.onReflection);const P=h.still.value&&!this.samples?3:1;for(let O=0;O<P;O++)this.windows.render(i,a,l,n,c,this.moving,e,this.onReflection);E&&n.light.hallLit.value&&(n.sun.shadow.needsUpdate=!0)}if(n.light.canopyPhase.value=p?Xo(m%f,2):.5,p){const[E,P]=_i[(m*5+3)%f];n.light.valleyOffset.value.set(P,E).multiplyScalar(this.moving?.893:1.36)}const v=l.projectionMatrix.elements;n.light.eyeTexel.value=2/(d.height*v[5]);const u=v[8],b=v[9];h.previousClip.value.multiplyMatrices(this.lastProjection,l.matrixWorld);const x=_i[m%f],y=g&&d===this.travel;h.reconstruction.value=y?Math.min(1,3.6*(1-d.width/this.width)):0;const k=y?this.sequence.sample(m,f,x,h.previousClip.value,d.width,d.height,this.trackingDistance):x;p&&(v[8]+=2*k[0]/d.width,v[9]+=2*k[1]/d.height,l.projectionMatrixInverse.copy(l.projectionMatrix).invert());try{n.sun.shadow.needsUpdate||this.visibility.begin(l),i.setRenderTarget(d),i.render(a,l)}finally{this.visibility.end(),p&&(v[8]=u,v[9]=b,l.projectionMatrixInverse.copy(l.projectionMatrix).invert())}this.ao.enabled&&(this.ao.setSize(d.width,d.height),this.ao.render(i,d,n.sun,this.moving,p?k[0]:0,n.light));const w=this.resolved[this.current];p&&(this.current=1-this.current);const M=this.resolved[this.current];h.ambient.value=this.ao.enabled,h.frame.value=d.texture,h.depthMap.value=d.depthTexture,h.visibility.value=this.ao.enabled?this.ao.texture:null,h.cameraWorld.value.copy(l.matrixWorld),h.clipRange.value.set(l.near,l.far),h.tanFov.value.set(1/v[0],1/v[5]),h.pixel.value.set(1/d.width,1/d.height),h.reproject.value=g,h.offsetUV.value.set(g?-k[0]/d.width:0,g?-k[1]/d.height:0),this.lastProjection.multiplyMatrices(l.projectionMatrix,l.matrixWorldInverse),h.hasHistory.value=p&&m>0,h.history.value=h.hasHistory.value?w.texture:null,h.historyBlend.value=1-1/Math.min(g?5:f,m+1),y&&d.width<=this.width*.8?(this.lit.setSize(d.width,d.height),this.shadeFlight.draw(i,this.lit),this.accumulate.draw(i,M)):this.resolve.draw(i,M),this.lens.render(i,l,M,d.depthTexture,this.moving,g,this.final&&c!=="low"&&this.optics,this.exposure,s,this.subject,h.still.value),g?this.movingFrames++:p&&this.samples++}dispose(){this.world.dispose(),this.travel.dispose(),this.resolved.forEach(e=>e.dispose()),this.lit.dispose(),this.shadeFlight.dispose(),this.accumulate.dispose(),this.spray?.dispose(),this.crowd.dispose(),this.hall.dispose(),this.market.dispose(),this.roofs.dispose(),this.clouds.dispose(),this.valley.dispose(),this.local.dispose(),this.windows.dispose(),this.mirror.dispose(),this.resolve.dispose(),this.lens.dispose(),this.ao.dispose()}}function Ci(r,e){if(e===An)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),r;if(e===_s||e===va){let t=r.getIndex();if(t===null){const a=[],l=r.getAttribute("position");if(l!==void 0){for(let n=0;n<l.count;n++)a.push(n);r.setIndex(a),t=r.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),r}const s=t.count-2,o=[];if(e===_s)for(let a=1;a<=s;a++)o.push(t.getX(0)),o.push(t.getX(a)),o.push(t.getX(a+1));else for(let a=0;a<s;a++)a%2===0?(o.push(t.getX(a)),o.push(t.getX(a+1)),o.push(t.getX(a+2))):(o.push(t.getX(a+2)),o.push(t.getX(a+1)),o.push(t.getX(a)));o.length/3!==s&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const i=r.clone();return i.setIndex(o),i.clearGroups(),i}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),r}class G1 extends En{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new W1(t)}),this.register(function(t){return new K1(t)}),this.register(function(t){return new sl(t)}),this.register(function(t){return new il(t)}),this.register(function(t){return new al(t)}),this.register(function(t){return new X1(t)}),this.register(function(t){return new Q1(t)}),this.register(function(t){return new Z1(t)}),this.register(function(t){return new J1(t)}),this.register(function(t){return new B1(t)}),this.register(function(t){return new el(t)}),this.register(function(t){return new Y1(t)}),this.register(function(t){return new ol(t)}),this.register(function(t){return new tl(t)}),this.register(function(t){return new q1(t)}),this.register(function(t){return new nl(t)}),this.register(function(t){return new rl(t)})}load(e,t,s,o){const i=this;let a;if(this.resourcePath!=="")a=this.resourcePath;else if(this.path!==""){const c=To.extractUrlBase(e);a=To.resolveURL(c,this.path)}else a=To.extractUrlBase(e);this.manager.itemStart(e);const l=function(c){o?o(c):console.error(c),i.manager.itemError(e),i.manager.itemEnd(e)},n=new ba(this.manager);n.setPath(this.path),n.setResponseType("arraybuffer"),n.setRequestHeader(this.requestHeader),n.setWithCredentials(this.withCredentials),n.load(e,function(c){try{i.parse(c,a,function(h){t(h),i.manager.itemEnd(e)},l)}catch(h){l(h)}},s,l)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,s,o){let i;const a={},l={},n=new TextDecoder;if(typeof e=="string")i=JSON.parse(e);else if(e instanceof ArrayBuffer)if(n.decode(new Uint8Array(e,0,4))===qa){try{a[he.KHR_BINARY_GLTF]=new ll(e)}catch(d){o&&o(d);return}i=JSON.parse(a[he.KHR_BINARY_GLTF].content)}else i=JSON.parse(n.decode(e));else i=e;if(i.asset===void 0||i.asset.version[0]<2){o&&o(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const c=new wl(i,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){const d=this.pluginCallbacks[h](c);d.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),l[d.name]=d,a[d.name]=!0}if(i.extensionsUsed)for(let h=0;h<i.extensionsUsed.length;++h){const d=i.extensionsUsed[h],f=i.extensionsRequired||[];switch(d){case he.KHR_MATERIALS_UNLIT:a[d]=new $1;break;case he.KHR_DRACO_MESH_COMPRESSION:a[d]=new cl(i,this.dracoLoader);break;case he.KHR_TEXTURE_TRANSFORM:a[d]=new hl;break;case he.KHR_MESH_QUANTIZATION:a[d]=new dl;break;default:f.indexOf(d)>=0&&l[d]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+d+'".')}}c.setExtensions(a),c.setPlugins(l),c.parse(s,o)}parseAsync(e,t){const s=this;return new Promise(function(o,i){s.parse(e,t,o,i)})}}function V1(){let r={};return{get:function(e){return r[e]},add:function(e,t){r[e]=t},remove:function(e){delete r[e]},removeAll:function(){r={}}}}const he={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class q1{constructor(e){this.parser=e,this.name=he.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let s=0,o=t.length;s<o;s++){const i=t[s];i.extensions&&i.extensions[this.name]&&i.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,i.extensions[this.name].light)}}_loadLight(e){const t=this.parser,s="light:"+e;let o=t.cache.get(s);if(o)return o;const i=t.json,n=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e];let c;const h=new Ce(16777215);n.color!==void 0&&h.setRGB(n.color[0],n.color[1],n.color[2],xt);const d=n.range!==void 0?n.range:0;switch(n.type){case"directional":c=new ei(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new Dn(h),c.distance=d;break;case"spot":c=new Pn(h),c.distance=d,n.spot=n.spot||{},n.spot.innerConeAngle=n.spot.innerConeAngle!==void 0?n.spot.innerConeAngle:0,n.spot.outerConeAngle=n.spot.outerConeAngle!==void 0?n.spot.outerConeAngle:Math.PI/4,c.angle=n.spot.outerConeAngle,c.penumbra=1-n.spot.innerConeAngle/n.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+n.type)}return c.position.set(0,0,0),rt(c,n),n.intensity!==void 0&&(c.intensity=n.intensity),c.name=t.createUniqueName(n.name||"light_"+e),o=Promise.resolve(c),t.cache.add(s,o),o}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,s=this.parser,i=s.json.nodes[e],l=(i.extensions&&i.extensions[this.name]||{}).light;return l===void 0?null:this._loadLight(l).then(function(n){return s._getNodeRef(t.cache,l,n)})}}class $1{constructor(){this.name=he.KHR_MATERIALS_UNLIT}getMaterialType(){return xo}extendParams(e,t,s){const o=[];e.color=new Ce(1,1,1),e.opacity=1;const i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){const a=i.baseColorFactor;e.color.setRGB(a[0],a[1],a[2],xt),e.opacity=a[3]}i.baseColorTexture!==void 0&&o.push(s.assignTexture(e,"map",i.baseColorTexture,Vt))}return Promise.all(o)}}class B1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const o=this.parser.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=o.extensions[this.name].emissiveStrength;return i!==void 0&&(t.emissiveIntensity=i),Promise.resolve()}}class W1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];if(a.clearcoatFactor!==void 0&&(t.clearcoat=a.clearcoatFactor),a.clearcoatTexture!==void 0&&i.push(s.assignTexture(t,"clearcoatMap",a.clearcoatTexture)),a.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=a.clearcoatRoughnessFactor),a.clearcoatRoughnessTexture!==void 0&&i.push(s.assignTexture(t,"clearcoatRoughnessMap",a.clearcoatRoughnessTexture)),a.clearcoatNormalTexture!==void 0&&(i.push(s.assignTexture(t,"clearcoatNormalMap",a.clearcoatNormalTexture)),a.clearcoatNormalTexture.scale!==void 0)){const l=a.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new me(l,l)}return Promise.all(i)}}class K1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_DISPERSION}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const o=this.parser.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=o.extensions[this.name];return t.dispersion=i.dispersion!==void 0?i.dispersion:0,Promise.resolve()}}class Y1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];return a.iridescenceFactor!==void 0&&(t.iridescence=a.iridescenceFactor),a.iridescenceTexture!==void 0&&i.push(s.assignTexture(t,"iridescenceMap",a.iridescenceTexture)),a.iridescenceIor!==void 0&&(t.iridescenceIOR=a.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),a.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=a.iridescenceThicknessMinimum),a.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=a.iridescenceThicknessMaximum),a.iridescenceThicknessTexture!==void 0&&i.push(s.assignTexture(t,"iridescenceThicknessMap",a.iridescenceThicknessTexture)),Promise.all(i)}}class X1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_SHEEN}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[];t.sheenColor=new Ce(0,0,0),t.sheenRoughness=0,t.sheen=1;const a=o.extensions[this.name];if(a.sheenColorFactor!==void 0){const l=a.sheenColorFactor;t.sheenColor.setRGB(l[0],l[1],l[2],xt)}return a.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=a.sheenRoughnessFactor),a.sheenColorTexture!==void 0&&i.push(s.assignTexture(t,"sheenColorMap",a.sheenColorTexture,Vt)),a.sheenRoughnessTexture!==void 0&&i.push(s.assignTexture(t,"sheenRoughnessMap",a.sheenRoughnessTexture)),Promise.all(i)}}class Q1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];return a.transmissionFactor!==void 0&&(t.transmission=a.transmissionFactor),a.transmissionTexture!==void 0&&i.push(s.assignTexture(t,"transmissionMap",a.transmissionTexture)),Promise.all(i)}}class Z1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_VOLUME}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];t.thickness=a.thicknessFactor!==void 0?a.thicknessFactor:0,a.thicknessTexture!==void 0&&i.push(s.assignTexture(t,"thicknessMap",a.thicknessTexture)),t.attenuationDistance=a.attenuationDistance||1/0;const l=a.attenuationColor||[1,1,1];return t.attenuationColor=new Ce().setRGB(l[0],l[1],l[2],xt),Promise.all(i)}}class J1{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_IOR}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const o=this.parser.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=o.extensions[this.name];return t.ior=i.ior!==void 0?i.ior:1.5,Promise.resolve()}}class el{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_SPECULAR}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];t.specularIntensity=a.specularFactor!==void 0?a.specularFactor:1,a.specularTexture!==void 0&&i.push(s.assignTexture(t,"specularIntensityMap",a.specularTexture));const l=a.specularColorFactor||[1,1,1];return t.specularColor=new Ce().setRGB(l[0],l[1],l[2],xt),a.specularColorTexture!==void 0&&i.push(s.assignTexture(t,"specularColorMap",a.specularColorTexture,Vt)),Promise.all(i)}}class tl{constructor(e){this.parser=e,this.name=he.EXT_MATERIALS_BUMP}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];return t.bumpScale=a.bumpFactor!==void 0?a.bumpFactor:1,a.bumpTexture!==void 0&&i.push(s.assignTexture(t,"bumpMap",a.bumpTexture)),Promise.all(i)}}class ol{constructor(e){this.parser=e,this.name=he.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){const s=this.parser.json.materials[e];return!s.extensions||!s.extensions[this.name]?null:ht}extendMaterialParams(e,t){const s=this.parser,o=s.json.materials[e];if(!o.extensions||!o.extensions[this.name])return Promise.resolve();const i=[],a=o.extensions[this.name];return a.anisotropyStrength!==void 0&&(t.anisotropy=a.anisotropyStrength),a.anisotropyRotation!==void 0&&(t.anisotropyRotation=a.anisotropyRotation),a.anisotropyTexture!==void 0&&i.push(s.assignTexture(t,"anisotropyMap",a.anisotropyTexture)),Promise.all(i)}}class sl{constructor(e){this.parser=e,this.name=he.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,s=t.json,o=s.textures[e];if(!o.extensions||!o.extensions[this.name])return null;const i=o.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(s.extensionsRequired&&s.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,i.source,a)}}class il{constructor(e){this.parser=e,this.name=he.EXT_TEXTURE_WEBP}loadTexture(e){const t=this.name,s=this.parser,o=s.json,i=o.textures[e];if(!i.extensions||!i.extensions[t])return null;const a=i.extensions[t],l=o.images[a.source];let n=s.textureLoader;if(l.uri){const c=s.options.manager.getHandler(l.uri);c!==null&&(n=c)}return s.loadTextureImage(e,a.source,n)}}class al{constructor(e){this.parser=e,this.name=he.EXT_TEXTURE_AVIF}loadTexture(e){const t=this.name,s=this.parser,o=s.json,i=o.textures[e];if(!i.extensions||!i.extensions[t])return null;const a=i.extensions[t],l=o.images[a.source];let n=s.textureLoader;if(l.uri){const c=s.options.manager.getHandler(l.uri);c!==null&&(n=c)}return s.loadTextureImage(e,a.source,n)}}class nl{constructor(e){this.name=he.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){const t=this.parser.json,s=t.bufferViews[e];if(s.extensions&&s.extensions[this.name]){const o=s.extensions[this.name],i=this.parser.getDependency("buffer",o.buffer),a=this.parser.options.meshoptDecoder;if(!a||!a.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return i.then(function(l){const n=o.byteOffset||0,c=o.byteLength||0,h=o.count,d=o.byteStride,f=new Uint8Array(l,n,c);return a.decodeGltfBufferAsync?a.decodeGltfBufferAsync(h,d,f,o.mode,o.filter).then(function(p){return p.buffer}):a.ready.then(function(){const p=new ArrayBuffer(h*d);return a.decodeGltfBuffer(new Uint8Array(p),h,d,f,o.mode,o.filter),p})})}else return null}}class rl{constructor(e){this.name=he.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,s=t.nodes[e];if(!s.extensions||!s.extensions[this.name]||s.mesh===void 0)return null;const o=t.meshes[s.mesh];for(const c of o.primitives)if(c.mode!==Ke.TRIANGLES&&c.mode!==Ke.TRIANGLE_STRIP&&c.mode!==Ke.TRIANGLE_FAN&&c.mode!==void 0)return null;const a=s.extensions[this.name].attributes,l=[],n={};for(const c in a)l.push(this.parser.getDependency("accessor",a[c]).then(h=>(n[c]=h,n[c])));return l.length<1?null:(l.push(this.parser.createNodeMesh(e)),Promise.all(l).then(c=>{const h=c.pop(),d=h.isGroup?h.children:[h],f=c[0].count,p=[];for(const g of d){const m=new ne,v=new F,u=new Dt,b=new F(1,1,1),x=new ze(g.geometry,g.material,f);for(let y=0;y<f;y++)n.TRANSLATION&&v.fromBufferAttribute(n.TRANSLATION,y),n.ROTATION&&u.fromBufferAttribute(n.ROTATION,y),n.SCALE&&b.fromBufferAttribute(n.SCALE,y),x.setMatrixAt(y,m.compose(v,u,b));for(const y in n)if(y==="_COLOR_0"){const k=n[y];x.instanceColor=new xa(k.array,k.itemSize,k.normalized)}else y!=="TRANSLATION"&&y!=="ROTATION"&&y!=="SCALE"&&g.geometry.setAttribute(y,n[y]);ti.prototype.copy.call(x,g),this.parser.assignFinalMaterial(x),p.push(x)}return h.isGroup?(h.clear(),h.add(...p),h):p[0]}))}}const qa="glTF",co=12,ji={JSON:1313821514,BIN:5130562};class ll{constructor(e){this.name=he.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,co),s=new TextDecoder;if(this.header={magic:s.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==qa)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const o=this.header.length-co,i=new DataView(e,co);let a=0;for(;a<o;){const l=i.getUint32(a,!0);a+=4;const n=i.getUint32(a,!0);if(a+=4,n===ji.JSON){const c=new Uint8Array(e,co+a,l);this.content=s.decode(c)}else if(n===ji.BIN){const c=co+a;this.body=e.slice(c,c+l)}a+=l}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class cl{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=he.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const s=this.json,o=this.dracoLoader,i=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,l={},n={},c={};for(const h in a){const d=Us[h]||h.toLowerCase();l[d]=a[h]}for(const h in e.attributes){const d=Us[h]||h.toLowerCase();if(a[h]!==void 0){const f=s.accessors[e.attributes[h]],p=to[f.componentType];c[d]=p.name,n[d]=f.normalized===!0}}return t.getDependency("bufferView",i).then(function(h){return new Promise(function(d,f){o.decodeDracoFile(h,function(p){for(const g in p.attributes){const m=p.attributes[g],v=n[g];v!==void 0&&(m.normalized=v)}d(p)},l,c,xt,f)})})}}class hl{constructor(){this.name=he.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class dl{constructor(){this.name=he.KHR_MESH_QUANTIZATION}}class $a extends Qn{constructor(e,t,s,o){super(e,t,s,o)}copySampleValue_(e){const t=this.resultBuffer,s=this.sampleValues,o=this.valueSize,i=e*o*3+o;for(let a=0;a!==o;a++)t[a]=s[i+a];return t}interpolate_(e,t,s,o){const i=this.resultBuffer,a=this.sampleValues,l=this.valueSize,n=l*2,c=l*3,h=o-t,d=(s-t)/h,f=d*d,p=f*d,g=e*c,m=g-c,v=-2*p+3*f,u=p-f,b=1-v,x=u-f+d;for(let y=0;y!==l;y++){const k=a[m+y+l],w=a[m+y+n]*h,M=a[g+y+l],E=a[g+y]*h;i[y]=b*k+x*w+v*M+u*E}return i}}const fl=new Dt;class pl extends $a{interpolate_(e,t,s,o){const i=super.interpolate_(e,t,s,o);return fl.fromArray(i).normalize().toArray(i),i}}const Ke={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},to={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Fi={9728:os,9729:Wo,9984:Fn,9985:jn,9986:Cn,9987:qt},Ni={33071:Ao,33648:Nn,10497:Ko},vs={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Us={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},kt={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},ul={CUBICSPLINE:void 0,LINEAR:ya,STEP:Kn},bs={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function ml(r){return r.DefaultMaterial===void 0&&(r.DefaultMaterial=new lo({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:Xn})),r.DefaultMaterial}function jt(r,e,t){for(const s in t.extensions)r[s]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[s]=t.extensions[s])}function rt(r,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(r.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function gl(r,e,t){let s=!1,o=!1,i=!1;for(let c=0,h=e.length;c<h;c++){const d=e[c];if(d.POSITION!==void 0&&(s=!0),d.NORMAL!==void 0&&(o=!0),d.COLOR_0!==void 0&&(i=!0),s&&o&&i)break}if(!s&&!o&&!i)return Promise.resolve(r);const a=[],l=[],n=[];for(let c=0,h=e.length;c<h;c++){const d=e[c];if(s){const f=d.POSITION!==void 0?t.getDependency("accessor",d.POSITION):r.attributes.position;a.push(f)}if(o){const f=d.NORMAL!==void 0?t.getDependency("accessor",d.NORMAL):r.attributes.normal;l.push(f)}if(i){const f=d.COLOR_0!==void 0?t.getDependency("accessor",d.COLOR_0):r.attributes.color;n.push(f)}}return Promise.all([Promise.all(a),Promise.all(l),Promise.all(n)]).then(function(c){const h=c[0],d=c[1],f=c[2];return s&&(r.morphAttributes.position=h),o&&(r.morphAttributes.normal=d),i&&(r.morphAttributes.color=f),r.morphTargetsRelative=!0,r})}function vl(r,e){if(r.updateMorphTargets(),e.weights!==void 0)for(let t=0,s=e.weights.length;t<s;t++)r.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(r.morphTargetInfluences.length===t.length){r.morphTargetDictionary={};for(let s=0,o=t.length;s<o;s++)r.morphTargetDictionary[t[s]]=s}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function bl(r){let e;const t=r.extensions&&r.extensions[he.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+xs(t.attributes):e=r.indices+":"+xs(r.attributes)+":"+r.mode,r.targets!==void 0)for(let s=0,o=r.targets.length;s<o;s++)e+=":"+xs(r.targets[s]);return e}function xs(r){let e="";const t=Object.keys(r).sort();for(let s=0,o=t.length;s<o;s++)e+=t[s]+":"+r[t[s]]+";";return e}function Gs(r){switch(r){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function xl(r){return r.search(/\.jpe?g($|\?)/i)>0||r.search(/^data\:image\/jpeg/)===0?"image/jpeg":r.search(/\.webp($|\?)/i)>0||r.search(/^data\:image\/webp/)===0?"image/webp":r.search(/\.ktx2($|\?)/i)>0||r.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const yl=new ne;class wl{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new V1,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let s=!1,o=-1,i=!1,a=-1;if(typeof navigator<"u"){const l=navigator.userAgent;s=/^((?!chrome|android).)*safari/i.test(l)===!0;const n=l.match(/Version\/(\d+)/);o=s&&n?parseInt(n[1],10):-1,i=l.indexOf("Firefox")>-1,a=i?l.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||s&&o<17||i&&a<98?this.textureLoader=new Ln(this.options.manager):this.textureLoader=new Rn(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new ba(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const s=this,o=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(a){return a._markDefs&&a._markDefs()}),Promise.all(this._invokeAll(function(a){return a.beforeRoot&&a.beforeRoot()})).then(function(){return Promise.all([s.getDependencies("scene"),s.getDependencies("animation"),s.getDependencies("camera")])}).then(function(a){const l={scene:a[0][o.scene||0],scenes:a[0],animations:a[1],cameras:a[2],asset:o.asset,parser:s,userData:{}};return jt(i,l,o),rt(l,o),Promise.all(s._invokeAll(function(n){return n.afterRoot&&n.afterRoot(l)})).then(function(){for(const n of l.scenes)n.updateMatrixWorld();e(l)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],s=this.json.meshes||[];for(let o=0,i=t.length;o<i;o++){const a=t[o].joints;for(let l=0,n=a.length;l<n;l++)e[a[l]].isBone=!0}for(let o=0,i=e.length;o<i;o++){const a=e[o];a.mesh!==void 0&&(this._addNodeRef(this.meshCache,a.mesh),a.skin!==void 0&&(s[a.mesh].isSkinnedMesh=!0)),a.camera!==void 0&&this._addNodeRef(this.cameraCache,a.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,s){if(e.refs[t]<=1)return s;const o=s.clone(),i=(a,l)=>{const n=this.associations.get(a);n!=null&&this.associations.set(l,n);for(const[c,h]of a.children.entries())i(h,l.children[c])};return i(s,o),o.name+="_instance_"+e.uses[t]++,o}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let s=0;s<t.length;s++){const o=e(t[s]);if(o)return o}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const s=[];for(let o=0;o<t.length;o++){const i=e(t[o]);i&&s.push(i)}return s}getDependency(e,t){const s=e+":"+t;let o=this.cache.get(s);if(!o){switch(e){case"scene":o=this.loadScene(t);break;case"node":o=this._invokeOne(function(i){return i.loadNode&&i.loadNode(t)});break;case"mesh":o=this._invokeOne(function(i){return i.loadMesh&&i.loadMesh(t)});break;case"accessor":o=this.loadAccessor(t);break;case"bufferView":o=this._invokeOne(function(i){return i.loadBufferView&&i.loadBufferView(t)});break;case"buffer":o=this.loadBuffer(t);break;case"material":o=this._invokeOne(function(i){return i.loadMaterial&&i.loadMaterial(t)});break;case"texture":o=this._invokeOne(function(i){return i.loadTexture&&i.loadTexture(t)});break;case"skin":o=this.loadSkin(t);break;case"animation":o=this._invokeOne(function(i){return i.loadAnimation&&i.loadAnimation(t)});break;case"camera":o=this.loadCamera(t);break;default:if(o=this._invokeOne(function(i){return i!=this&&i.getDependency&&i.getDependency(e,t)}),!o)throw new Error("Unknown type: "+e);break}this.cache.add(s,o)}return o}getDependencies(e){let t=this.cache.get(e);if(!t){const s=this,o=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(o.map(function(i,a){return s.getDependency(e,a)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],s=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[he.KHR_BINARY_GLTF].body);const o=this.options;return new Promise(function(i,a){s.load(To.resolveURL(t.uri,o.path),i,void 0,function(){a(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(s){const o=t.byteLength||0,i=t.byteOffset||0;return s.slice(i,i+o)})}loadAccessor(e){const t=this,s=this.json,o=this.json.accessors[e];if(o.bufferView===void 0&&o.sparse===void 0){const a=vs[o.type],l=to[o.componentType],n=o.normalized===!0,c=new l(o.count*a);return Promise.resolve(new gt(c,a,n))}const i=[];return o.bufferView!==void 0?i.push(this.getDependency("bufferView",o.bufferView)):i.push(null),o.sparse!==void 0&&(i.push(this.getDependency("bufferView",o.sparse.indices.bufferView)),i.push(this.getDependency("bufferView",o.sparse.values.bufferView))),Promise.all(i).then(function(a){const l=a[0],n=vs[o.type],c=to[o.componentType],h=c.BYTES_PER_ELEMENT,d=h*n,f=o.byteOffset||0,p=o.bufferView!==void 0?s.bufferViews[o.bufferView].byteStride:void 0,g=o.normalized===!0;let m,v;if(p&&p!==d){const u=Math.floor(f/p),b="InterleavedBuffer:"+o.bufferView+":"+o.componentType+":"+u+":"+o.count;let x=t.cache.get(b);x||(m=new c(l,u*p,o.count*p/h),x=new _n(m,p/h),t.cache.add(b,x)),v=new Yn(x,n,f%p/h,g)}else l===null?m=new c(o.count*n):m=new c(l,f,o.count*n),v=new gt(m,n,g);if(o.sparse!==void 0){const u=vs.SCALAR,b=to[o.sparse.indices.componentType],x=o.sparse.indices.byteOffset||0,y=o.sparse.values.byteOffset||0,k=new b(a[1],x,o.sparse.count*u),w=new c(a[2],y,o.sparse.count*n);l!==null&&(v=new gt(v.array.slice(),v.itemSize,v.normalized)),v.normalized=!1;for(let M=0,E=k.length;M<E;M++){const P=k[M];if(v.setX(P,w[M*n]),n>=2&&v.setY(P,w[M*n+1]),n>=3&&v.setZ(P,w[M*n+2]),n>=4&&v.setW(P,w[M*n+3]),n>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}v.normalized=g}return v})}loadTexture(e){const t=this.json,s=this.options,i=t.textures[e].source,a=t.images[i];let l=this.textureLoader;if(a.uri){const n=s.manager.getHandler(a.uri);n!==null&&(l=n)}return this.loadTextureImage(e,i,l)}loadTextureImage(e,t,s){const o=this,i=this.json,a=i.textures[e],l=i.images[t],n=(l.uri||l.bufferView)+":"+a.sampler;if(this.textureCache[n])return this.textureCache[n];const c=this.loadImageSource(t,s).then(function(h){h.flipY=!1,h.name=a.name||l.name||"",h.name===""&&typeof l.uri=="string"&&l.uri.startsWith("data:image/")===!1&&(h.name=l.uri);const f=(i.samplers||{})[a.sampler]||{};return h.magFilter=Fi[f.magFilter]||Wo,h.minFilter=Fi[f.minFilter]||qt,h.wrapS=Ni[f.wrapS]||Ko,h.wrapT=Ni[f.wrapT]||Ko,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==os&&h.minFilter!==Wo,o.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[n]=c,c}loadImageSource(e,t){const s=this,o=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());const a=o.images[e],l=self.URL||self.webkitURL;let n=a.uri||"",c=!1;if(a.bufferView!==void 0)n=s.getDependency("bufferView",a.bufferView).then(function(d){c=!0;const f=new Blob([d],{type:a.mimeType});return n=l.createObjectURL(f),n});else if(a.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const h=Promise.resolve(n).then(function(d){return new Promise(function(f,p){let g=f;t.isImageBitmapLoader===!0&&(g=function(m){const v=new Cs(m);v.needsUpdate=!0,f(v)}),t.load(To.resolveURL(d,i.path),g,void 0,p)})}).then(function(d){return c===!0&&l.revokeObjectURL(n),rt(d,a),d.userData.mimeType=a.mimeType||xl(a.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",n),d});return this.sourceCache[e]=h,h}assignTexture(e,t,s,o){const i=this;return this.getDependency("texture",s.index).then(function(a){if(!a)return null;if(s.texCoord!==void 0&&s.texCoord>0&&(a=a.clone(),a.channel=s.texCoord),i.extensions[he.KHR_TEXTURE_TRANSFORM]){const l=s.extensions!==void 0?s.extensions[he.KHR_TEXTURE_TRANSFORM]:void 0;if(l){const n=i.associations.get(a);a=i.extensions[he.KHR_TEXTURE_TRANSFORM].extendTexture(a,l),i.associations.set(a,n)}}return o!==void 0&&(a.colorSpace=o),e[t]=a,a})}assignFinalMaterial(e){const t=e.geometry;let s=e.material;const o=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){const l="PointsMaterial:"+s.uuid;let n=this.cache.get(l);n||(n=new On,ps.prototype.copy.call(n,s),n.color.copy(s.color),n.map=s.map,n.sizeAttenuation=!1,this.cache.add(l,n)),s=n}else if(e.isLine){const l="LineBasicMaterial:"+s.uuid;let n=this.cache.get(l);n||(n=new In,ps.prototype.copy.call(n,s),n.color.copy(s.color),n.map=s.map,this.cache.add(l,n)),s=n}if(o||i||a){let l="ClonedMaterial:"+s.uuid+":";o&&(l+="derivative-tangents:"),i&&(l+="vertex-colors:"),a&&(l+="flat-shading:");let n=this.cache.get(l);n||(n=s.clone(),i&&(n.vertexColors=!0),a&&(n.flatShading=!0),o&&(n.normalScale&&(n.normalScale.y*=-1),n.clearcoatNormalScale&&(n.clearcoatNormalScale.y*=-1)),this.cache.add(l,n),this.associations.set(n,this.associations.get(s))),s=n}e.material=s}getMaterialType(){return lo}loadMaterial(e){const t=this,s=this.json,o=this.extensions,i=s.materials[e];let a;const l={},n=i.extensions||{},c=[];if(n[he.KHR_MATERIALS_UNLIT]){const d=o[he.KHR_MATERIALS_UNLIT];a=d.getMaterialType(),c.push(d.extendParams(l,i,t))}else{const d=i.pbrMetallicRoughness||{};if(l.color=new Ce(1,1,1),l.opacity=1,Array.isArray(d.baseColorFactor)){const f=d.baseColorFactor;l.color.setRGB(f[0],f[1],f[2],xt),l.opacity=f[3]}d.baseColorTexture!==void 0&&c.push(t.assignTexture(l,"map",d.baseColorTexture,Vt)),l.metalness=d.metallicFactor!==void 0?d.metallicFactor:1,l.roughness=d.roughnessFactor!==void 0?d.roughnessFactor:1,d.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(l,"metalnessMap",d.metallicRoughnessTexture)),c.push(t.assignTexture(l,"roughnessMap",d.metallicRoughnessTexture))),a=this._invokeOne(function(f){return f.getMaterialType&&f.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(f){return f.extendMaterialParams&&f.extendMaterialParams(e,l)})))}i.doubleSided===!0&&(l.side=Ne);const h=i.alphaMode||bs.OPAQUE;if(h===bs.BLEND?(l.transparent=!0,l.depthWrite=!1):(l.transparent=!1,h===bs.MASK&&(l.alphaTest=i.alphaCutoff!==void 0?i.alphaCutoff:.5)),i.normalTexture!==void 0&&a!==xo&&(c.push(t.assignTexture(l,"normalMap",i.normalTexture)),l.normalScale=new me(1,1),i.normalTexture.scale!==void 0)){const d=i.normalTexture.scale;l.normalScale.set(d,d)}if(i.occlusionTexture!==void 0&&a!==xo&&(c.push(t.assignTexture(l,"aoMap",i.occlusionTexture)),i.occlusionTexture.strength!==void 0&&(l.aoMapIntensity=i.occlusionTexture.strength)),i.emissiveFactor!==void 0&&a!==xo){const d=i.emissiveFactor;l.emissive=new Ce().setRGB(d[0],d[1],d[2],xt)}return i.emissiveTexture!==void 0&&a!==xo&&c.push(t.assignTexture(l,"emissiveMap",i.emissiveTexture,Vt)),Promise.all(c).then(function(){const d=new a(l);return i.name&&(d.name=i.name),rt(d,i),t.associations.set(d,{materials:e}),i.extensions&&jt(o,d,i),d})}createUniqueName(e){const t=Hn.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,s=this.extensions,o=this.primitiveCache;function i(l){return s[he.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(l,t).then(function(n){return Oi(n,l,t)})}const a=[];for(let l=0,n=e.length;l<n;l++){const c=e[l],h=bl(c),d=o[h];if(d)a.push(d.promise);else{let f;c.extensions&&c.extensions[he.KHR_DRACO_MESH_COMPRESSION]?f=i(c):f=Oi(new je,c,t),o[h]={primitive:c,promise:f},a.push(f)}}return Promise.all(a)}loadMesh(e){const t=this,s=this.json,o=this.extensions,i=s.meshes[e],a=i.primitives,l=[];for(let n=0,c=a.length;n<c;n++){const h=a[n].material===void 0?ml(this.cache):this.getDependency("material",a[n].material);l.push(h)}return l.push(t.loadGeometries(a)),Promise.all(l).then(function(n){const c=n.slice(0,n.length-1),h=n[n.length-1],d=[];for(let p=0,g=h.length;p<g;p++){const m=h[p],v=a[p];let u;const b=c[p];if(v.mode===Ke.TRIANGLES||v.mode===Ke.TRIANGLE_STRIP||v.mode===Ke.TRIANGLE_FAN||v.mode===void 0)u=i.isSkinnedMesh===!0?new Un(m,b):new ke(m,b),u.isSkinnedMesh===!0&&u.normalizeSkinWeights(),v.mode===Ke.TRIANGLE_STRIP?u.geometry=Ci(u.geometry,va):v.mode===Ke.TRIANGLE_FAN&&(u.geometry=Ci(u.geometry,_s));else if(v.mode===Ke.LINES)u=new Gn(m,b);else if(v.mode===Ke.LINE_STRIP)u=new Vn(m,b);else if(v.mode===Ke.LINE_LOOP)u=new qn(m,b);else if(v.mode===Ke.POINTS)u=new Zs(m,b);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+v.mode);Object.keys(u.geometry.morphAttributes).length>0&&vl(u,i),u.name=t.createUniqueName(i.name||"mesh_"+e),rt(u,i),v.extensions&&jt(o,u,v),t.assignFinalMaterial(u),d.push(u)}for(let p=0,g=d.length;p<g;p++)t.associations.set(d[p],{meshes:e,primitives:p});if(d.length===1)return i.extensions&&jt(o,d[0],i),d[0];const f=new vt;i.extensions&&jt(o,f,i),t.associations.set(f,{meshes:e});for(let p=0,g=d.length;p<g;p++)f.add(d[p]);return f})}loadCamera(e){let t;const s=this.json.cameras[e],o=s[s.type];if(!o){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return s.type==="perspective"?t=new is(Z.radToDeg(o.yfov),o.aspectRatio||1,o.znear||1,o.zfar||2e6):s.type==="orthographic"&&(t=new no(-o.xmag,o.xmag,o.ymag,-o.ymag,o.znear,o.zfar)),s.name&&(t.name=this.createUniqueName(s.name)),rt(t,s),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],s=[];for(let o=0,i=t.joints.length;o<i;o++)s.push(this._loadNodeShallow(t.joints[o]));return t.inverseBindMatrices!==void 0?s.push(this.getDependency("accessor",t.inverseBindMatrices)):s.push(null),Promise.all(s).then(function(o){const i=o.pop(),a=o,l=[],n=[];for(let c=0,h=a.length;c<h;c++){const d=a[c];if(d){l.push(d);const f=new ne;i!==null&&f.fromArray(i.array,c*16),n.push(f)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new $n(l,n)})}loadAnimation(e){const t=this.json,s=this,o=t.animations[e],i=o.name?o.name:"animation_"+e,a=[],l=[],n=[],c=[],h=[];for(let d=0,f=o.channels.length;d<f;d++){const p=o.channels[d],g=o.samplers[p.sampler],m=p.target,v=m.node,u=o.parameters!==void 0?o.parameters[g.input]:g.input,b=o.parameters!==void 0?o.parameters[g.output]:g.output;m.node!==void 0&&(a.push(this.getDependency("node",v)),l.push(this.getDependency("accessor",u)),n.push(this.getDependency("accessor",b)),c.push(g),h.push(m))}return Promise.all([Promise.all(a),Promise.all(l),Promise.all(n),Promise.all(c),Promise.all(h)]).then(function(d){const f=d[0],p=d[1],g=d[2],m=d[3],v=d[4],u=[];for(let x=0,y=f.length;x<y;x++){const k=f[x],w=p[x],M=g[x],E=m[x],P=v[x];if(k===void 0)continue;k.updateMatrix&&k.updateMatrix();const O=s._createAnimationTracks(k,w,M,E,P);if(O)for(let C=0;C<O.length;C++)u.push(O[C])}const b=new Bn(i,void 0,u);return rt(b,o),b})}createNodeMesh(e){const t=this.json,s=this,o=t.nodes[e];return o.mesh===void 0?null:s.getDependency("mesh",o.mesh).then(function(i){const a=s._getNodeRef(s.meshCache,o.mesh,i);return o.weights!==void 0&&a.traverse(function(l){if(l.isMesh)for(let n=0,c=o.weights.length;n<c;n++)l.morphTargetInfluences[n]=o.weights[n]}),a})}loadNode(e){const t=this.json,s=this,o=t.nodes[e],i=s._loadNodeShallow(e),a=[],l=o.children||[];for(let c=0,h=l.length;c<h;c++)a.push(s.getDependency("node",l[c]));const n=o.skin===void 0?Promise.resolve(null):s.getDependency("skin",o.skin);return Promise.all([i,Promise.all(a),n]).then(function(c){const h=c[0],d=c[1],f=c[2];f!==null&&h.traverse(function(p){p.isSkinnedMesh&&p.bind(f,yl)});for(let p=0,g=d.length;p<g;p++)h.add(d[p]);return h})}_loadNodeShallow(e){const t=this.json,s=this.extensions,o=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const i=t.nodes[e],a=i.name?o.createUniqueName(i.name):"",l=[],n=o._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return n&&l.push(n),i.camera!==void 0&&l.push(o.getDependency("camera",i.camera).then(function(c){return o._getNodeRef(o.cameraCache,i.camera,c)})),o._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){l.push(c)}),this.nodeCache[e]=Promise.all(l).then(function(c){let h;if(i.isBone===!0?h=new Wn:c.length>1?h=new vt:c.length===1?h=c[0]:h=new ti,h!==c[0])for(let d=0,f=c.length;d<f;d++)h.add(c[d]);if(i.name&&(h.userData.name=i.name,h.name=a),rt(h,i),i.extensions&&jt(s,h,i),i.matrix!==void 0){const d=new ne;d.fromArray(i.matrix),h.applyMatrix4(d)}else i.translation!==void 0&&h.position.fromArray(i.translation),i.rotation!==void 0&&h.quaternion.fromArray(i.rotation),i.scale!==void 0&&h.scale.fromArray(i.scale);if(!o.associations.has(h))o.associations.set(h,{});else if(i.mesh!==void 0&&o.meshCache.refs[i.mesh]>1){const d=o.associations.get(h);o.associations.set(h,{...d})}return o.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){const t=this.extensions,s=this.json.scenes[e],o=this,i=new vt;s.name&&(i.name=o.createUniqueName(s.name)),rt(i,s),s.extensions&&jt(t,i,s);const a=s.nodes||[],l=[];for(let n=0,c=a.length;n<c;n++)l.push(o.getDependency("node",a[n]));return Promise.all(l).then(function(n){for(let h=0,d=n.length;h<d;h++)i.add(n[h]);const c=h=>{const d=new Map;for(const[f,p]of o.associations)(f instanceof ps||f instanceof Cs)&&d.set(f,p);return h.traverse(f=>{const p=o.associations.get(f);p!=null&&d.set(f,p)}),d};return o.associations=c(i),i})}_createAnimationTracks(e,t,s,o,i){const a=[],l=e.name?e.name:e.uuid,n=[];kt[i.path]===kt.weights?e.traverse(function(f){f.morphTargetInfluences&&n.push(f.name?f.name:f.uuid)}):n.push(l);let c;switch(kt[i.path]){case kt.weights:c=yi;break;case kt.rotation:c=wi;break;case kt.translation:case kt.scale:c=xi;break;default:switch(s.itemSize){case 1:c=yi;break;case 2:case 3:default:c=xi;break}break}const h=o.interpolation!==void 0?ul[o.interpolation]:ya,d=this._getArrayFromAccessor(s);for(let f=0,p=n.length;f<p;f++){const g=new c(n[f]+"."+kt[i.path],t.array,d,h);o.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(g),a.push(g)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const s=Gs(t.constructor),o=new Float32Array(t.length);for(let i=0,a=t.length;i<a;i++)o[i]=t[i]*s;t=o}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(s){const o=this instanceof wi?pl:$a;return new o(this.times,this.values,this.getValueSize()/3,s)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function kl(r,e,t){const s=e.attributes,o=new yt;if(s.POSITION!==void 0){const l=t.json.accessors[s.POSITION],n=l.min,c=l.max;if(n!==void 0&&c!==void 0){if(o.set(new F(n[0],n[1],n[2]),new F(c[0],c[1],c[2])),l.normalized){const h=Gs(to[l.componentType]);o.min.multiplyScalar(h),o.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const i=e.targets;if(i!==void 0){const l=new F,n=new F;for(let c=0,h=i.length;c<h;c++){const d=i[c];if(d.POSITION!==void 0){const f=t.json.accessors[d.POSITION],p=f.min,g=f.max;if(p!==void 0&&g!==void 0){if(n.setX(Math.max(Math.abs(p[0]),Math.abs(g[0]))),n.setY(Math.max(Math.abs(p[1]),Math.abs(g[1]))),n.setZ(Math.max(Math.abs(p[2]),Math.abs(g[2]))),f.normalized){const m=Gs(to[f.componentType]);n.multiplyScalar(m)}l.max(n)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}o.expandByVector(l)}r.boundingBox=o;const a=new ct;o.getCenter(a.center),a.radius=o.min.distanceTo(o.max)/2,r.boundingSphere=a}function Oi(r,e,t){const s=e.attributes,o=[];function i(a,l){return t.getDependency("accessor",a).then(function(n){r.setAttribute(l,n)})}for(const a in s){const l=Us[a]||a.toLowerCase();l in r.attributes||o.push(i(s[a],l))}if(e.indices!==void 0&&!r.index){const a=t.getDependency("accessor",e.indices).then(function(l){r.setIndex(l)});o.push(a)}return ki.workingColorSpace!==xt&&"COLOR_0"in s&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${ki.workingColorSpace}" not supported.`),rt(r,e),kl(r,e,t),Promise.all(o).then(function(){return e.targets!==void 0?gl(r,e.targets,t):r})}var Ml=(function(){var r="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:q:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq;w8Wqdbk;esezu8Jjjjjbcj;eb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Radz1jjjbhwcj;abad9Uc;WFbGgocjdaocjd6EhDaicefhocbhqdnindndndnaeaq9nmbaDaeaq9RaqaDfae6Egkcsfglcl4cifcd4hxalc9WGgmTmecbhPawcjdfhsaohzinaraz9Rax6mvarazaxfgo9RcK6mvczhlcbhHinalgic9WfgOawcj;cbffhldndndndndnazaOco4fRbbaHcoG4ciGPlbedibkal9cb83ibalcwf9cb83ibxikalaoRblaoRbbgOco4gAaAciSgAE86bbawcj;cbfaifglcGfaoclfaAfgARbbaOcl4ciGgCaCciSgCE86bbalcVfaAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc7faAaCfgARbbaOciGgOaOciSgOE86bbalctfaAaOfgARbbaoRbegOco4gCaCciSgCE86bbalc91faAaCfgARbbaOcl4ciGgCaCciSgCE86bbalc4faAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc93faAaCfgARbbaOciGgOaOciSgOE86bbalc94faAaOfgARbbaoRbdgOco4gCaCciSgCE86bbalc95faAaCfgARbbaOcl4ciGgCaCciSgCE86bbalc96faAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc97faAaCfgARbbaOciGgOaOciSgOE86bbalc98faAaOfgORbbaoRbigoco4gAaAciSgAE86bbalc99faOaAfgORbbaocl4ciGgAaAciSgAE86bbalc9:faOaAfgORbbaocd4ciGgAaAciSgAE86bbalcufaOaAfglRbbaociGgoaociSgoE86bbalaofhoxdkalaoRbwaoRbbgOcl4gAaAcsSgAE86bbawcj;cbfaifglcGfaocwfaAfgARbbaOcsGgOaOcsSgOE86bbalcVfaAaOfgORbbaoRbegAcl4gCaCcsSgCE86bbalc7faOaCfgORbbaAcsGgAaAcsSgAE86bbalctfaOaAfgORbbaoRbdgAcl4gCaCcsSgCE86bbalc91faOaCfgORbbaAcsGgAaAcsSgAE86bbalc4faOaAfgORbbaoRbigAcl4gCaCcsSgCE86bbalc93faOaCfgORbbaAcsGgAaAcsSgAE86bbalc94faOaAfgORbbaoRblgAcl4gCaCcsSgCE86bbalc95faOaCfgORbbaAcsGgAaAcsSgAE86bbalc96faOaAfgORbbaoRbvgAcl4gCaCcsSgCE86bbalc97faOaCfgORbbaAcsGgAaAcsSgAE86bbalc98faOaAfgORbbaoRbogAcl4gCaCcsSgCE86bbalc99faOaCfgORbbaAcsGgAaAcsSgAE86bbalc9:faOaAfgORbbaoRbrgocl4gAaAcsSgAE86bbalcufaOaAfglRbbaocsGgoaocsSgoE86bbalaofhoxekalao8Pbb83bbalcwfaocwf8Pbb83bbaoczfhokdnaiam9pmbaHcdfhHaiczfhlarao9RcL0mekkaiam6mvaoTmvdnakTmbawaPfRbbhHawcj;cbfhlashiakhOinaialRbbgzce4cbazceG9R7aHfgH86bbaiadfhialcefhlaOcufgOmbkkascefhsaohzaPcefgPad9hmbxikkcbc99arao9Radcaadca0ESEhoxlkaoaxad2fhCdnakmbadhlinaoTmlarao9Rax6mlaoaxfhoalcufglmbkaChoxekcbhmawcjdfhAinarao9Rax6miawamfRbbhHawcj;cbfhlaAhiakhOinaialRbbgzce4cbazceG9R7aHfgH86bbaiadfhialcefhlaOcufgOmbkaAcefhAaoaxfhoamcefgmad9hmbkaChokabaqad2fawcjdfakad2z1jjjb8Aawawcjdfakcufad2fadz1jjjb8Aakaqfhqaombkc9:hoxekc9:hokavcj;ebf8Kjjjjbaok;cseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhDaicefgqarfhidnaeTmbcmcsawceSEhkcbhxcbhmcbhPcbhwcbhlindnaiaD9nmbc9:hoxikdndnaqRbbgoc;Ve0mbavc;abfalaocu7gscl4fcsGcitfgzydlhrazydbhzdnaocsGgHak9pmbavawasfcsGcdtfydbaxaHEhoaHThsdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkaxasfhxcdhHavawcdtfaoBdbawasfhwcehsalhOxdkdndnaHcsSmbaHc987aHamffcefhoxekaicefhoai8SbbgHcFeGhsdndnaHcu9mmbaohixekaicvfhiascFbGhscrhHdninao8SbbgOcFbGaHtasVhsaOcu9kmeaocefhoaHcrfgHc8J9hmbxdkkaocefhikasce4cbasceG9R7amfhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhHavawcdtfaoBdbcehsawcefhwalhOaohmxekdnaocpe0mbaxcefgHavawaDaocsGfRbbgocl49RcsGcdtfydbaocz6gzEhravawao9RcsGcdtfydbaHazfgAaocsGgHEhoaHThCdndnadcd9hmbabaPcetfgHax87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHaxBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfaxBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgOaxBdlaOarBdbavawazfgwcsGcdtfaoBdbalcefcsGhOawaCfhwaxhzaAaCfhxxekaxcbaiRbbgOEgzaoc;:eSgHfhraOcsGhCaOcl4hAdndnaOcs0mbarcefhoxekarhoavawaA9RcsGcdtfydbhrkdndnaCmbaocefhxxekaohxavawaO9RcsGcdtfydbhokdndnaHTmbaicefhHxekaicdfhHai8SbegscFeGhzdnascu9kmbaicofhXazcFbGhzcrhidninaH8SbbgscFbGaitazVhzascu9kmeaHcefhHaicrfgic8J9hmbkaXhHxekaHcefhHkazce4cbazceG9R7amfgmhzkdndnaAcsSmbaHhsxekaHcefhsaH8SbbgicFeGhrdnaicu9kmbaHcvfhXarcFbGhrcrhidninas8SbbgHcFbGaitarVhraHcu9kmeascefhsaicrfgic8J9hmbkaXhsxekascefhskarce4cbarceG9R7amfgmhrkdndnaCcsSmbashixekascefhias8SbbgocFeGhHdnaocu9kmbascvfhXaHcFbGhHcrhodninai8SbbgscFbGaotaHVhHascu9kmeaicefhiaocrfgoc8J9hmbkaXhixekaicefhikaHce4cbaHceG9R7amfgmhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfazBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgXazBdlaXarBdbavawaOcz6aAcsSVfgwcsGcdtfaoBdbawaCTaCcsSVfhwalcefcsGhOkaqcefhqavc;abfaOcitfgOarBdlaOaoBdbavc;abfalasfcsGcitfgraoBdlarazBdbawcsGhwalaHfcsGhlaPcifgPae6mbkkcbc99aiaDSEhokavc;aef8Kjjjjbaok:flevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkkkebcjwklzNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq:p9sqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:N8JlHud97euo978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Rad;8qbbcj;abad9UhlaicefhodnaeTmbadTmbalc;WFbGglcjdalcjd6EhwcbhDinawaeaD9RaDawfae6Egqcsfglc9WGgkci2hxakcethmalcl4cifcd4hPabaDad2fhsakc;ab6hzcbhHincbhOaohAdndninaraA9RaP6meavcj;cbfaOak2fhCaAaPfhocbhidnazmbarao9Rc;Gb6mbcbhlinaCalfhidndndndndnaAalco4fRbbgXciGPlbedibkaipxbbbbbbbbbbbbbbbbpklbxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklbaoczfhokdndndndndnaXcd4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklzxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklzaoczfhokdndndndndnaXcl4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklaxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklaaoczfhokdndndndndnaXco4Plbedibkaipxbbbbbbbbbbbbbbbbpkl8WxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WaoclfaYpQbfaXc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WaocwfaYpQbfaXc:q:yjjbfRbbfhoxekaiaopbbbpkl8Waoczfhokalc;abfhialcjefak0meaihlarao9Rc;Fb0mbkkdnaiak9pmbaici4hlinarao9RcK6miaCaifhXdndndndndnaAaico4fRbbalcoG4ciGPlbedibkaXpxbbbbbbbbbbbbbbbbpkbbxikaXaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkbbaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaXaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkbbaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaXaopbbbpkbbaoczfhokalcdfhlaiczfgiak6mbkkaoTmeaohAaOcefgOclSmdxbkkc9:hoxlkdnakTmbavcjdfaHfhiavaHfpbdbhYcbhXinaiavcj;cbfaXfglpblbgLcep9TaLpxeeeeeeeeeeeeeeeegQp9op9Hp9rgLalakfpblbg8Acep9Ta8AaQp9op9Hp9rg8ApmbzeHdOiAlCvXoQrLgEalamfpblbg3cep9Ta3aQp9op9Hp9rg3alaxfpblbg5cep9Ta5aQp9op9Hp9rg5pmbzeHdOiAlCvXoQrLg8EpmbezHdiOAlvCXorQLgQaQpmbedibedibedibediaYp9UgYp9AdbbaiadfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaEa8EpmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaLa8ApmwKDYq8AkEx3m5P8Es8FgLa3a5pmwKDYq8AkEx3m5P8Es8Fg8ApmbezHdiOAlvCXorQLgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaLa8ApmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfhiaXczfgXak6mbkkaHclfgHad6mbkasavcjdfaqad2;8qbbavavcjdfaqcufad2fad;8qbbaqaDfgDae6mbkkcbc99arao9Radcaadca0ESEhokavcj;kbf8Kjjjjbaokwbz:bjjjbk::seHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhDaicefgqarfhidnaeTmbcmcsawceSEhkcbhxcbhmcbhPcbhwcbhlindnaiaD9nmbc9:hoxikdndnaqRbbgoc;Ve0mbavc;abfalaocu7gscl4fcsGcitfgzydlhrazydbhzdnaocsGgHak9pmbavawasfcsGcdtfydbaxaHEhoaHThsdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkaxasfhxcdhHavawcdtfaoBdbawasfhwcehsalhOxdkdndnaHcsSmbaHc987aHamffcefhoxekaicefhoai8SbbgHcFeGhsdndnaHcu9mmbaohixekaicvfhiascFbGhscrhHdninao8SbbgOcFbGaHtasVhsaOcu9kmeaocefhoaHcrfgHc8J9hmbxdkkaocefhikasce4cbasceG9R7amfhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhHavawcdtfaoBdbcehsawcefhwalhOaohmxekdnaocpe0mbaxcefgHavawaDaocsGfRbbgocl49RcsGcdtfydbaocz6gzEhravawao9RcsGcdtfydbaHazfgAaocsGgHEhoaHThCdndnadcd9hmbabaPcetfgHax87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHaxBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfaxBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgOaxBdlaOarBdbavawazfgwcsGcdtfaoBdbalcefcsGhOawaCfhwaxhzaAaCfhxxekaxcbaiRbbgOEgzaoc;:eSgHfhraOcsGhCaOcl4hAdndnaOcs0mbarcefhoxekarhoavawaA9RcsGcdtfydbhrkdndnaCmbaocefhxxekaohxavawaO9RcsGcdtfydbhokdndnaHTmbaicefhHxekaicdfhHai8SbegscFeGhzdnascu9kmbaicofhXazcFbGhzcrhidninaH8SbbgscFbGaitazVhzascu9kmeaHcefhHaicrfgic8J9hmbkaXhHxekaHcefhHkazce4cbazceG9R7amfgmhzkdndnaAcsSmbaHhsxekaHcefhsaH8SbbgicFeGhrdnaicu9kmbaHcvfhXarcFbGhrcrhidninas8SbbgHcFbGaitarVhraHcu9kmeascefhsaicrfgic8J9hmbkaXhsxekascefhskarce4cbarceG9R7amfgmhrkdndnaCcsSmbashixekascefhias8SbbgocFeGhHdnaocu9kmbascvfhXaHcFbGhHcrhodninai8SbbgscFbGaotaHVhHascu9kmeaicefhiaocrfgoc8J9hmbkaXhixekaicefhikaHce4cbaHceG9R7amfgmhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfazBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgXazBdlaXarBdbavawaOcz6aAcsSVfgwcsGcdtfaoBdbawaCTaCcsSVfhwalcefcsGhOkaqcefhqavc;abfaOcitfgOarBdlaOaoBdbavc;abfalasfcsGcitfgraoBdlarazBdbawcsGhwalaHfcsGhlaPcifgPae6mbkkcbc99aiaDSEhokavc;aef8Kjjjjbaok:flevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:wPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiaeciGgvcitgdfcbcaad9R;8kbaiabalcitfglad;8qbbdnavTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkalaiad;8qbbkk;4wllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiaeciGgvcitgofcbcaao9R;8kbaiabalcitfgwao;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkawaiao;8qbbkk:Pddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaialciGgecdtgdVcbc;abad9R;8kbaiabavcdtfgvad;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkavaiad;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",t=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var o=WebAssembly.validate(t)?l(e):l(r),i,a=WebAssembly.instantiate(o,{}).then(function(u){i=u.instance,i.exports.__wasm_call_ctors()});function l(u){for(var b=new Uint8Array(u.length),x=0;x<u.length;++x){var y=u.charCodeAt(x);b[x]=y>96?y-97:y>64?y-39:y+4}for(var k=0,x=0;x<u.length;++x)b[k++]=b[x]<60?s[b[x]]:(b[x]-60)*64+b[++x];return b.buffer.slice(0,k)}function n(u,b,x,y,k,w,M){var E=u.exports.sbrk,P=y+3&-4,O=E(P*k),C=E(w.length),I=new Uint8Array(u.exports.memory.buffer);I.set(w,C);var S=b(O,y,k,C,w.length);if(S==0&&M&&M(O,P,k),x.set(I.subarray(O,O+y*k)),E(O-E(0)),S!=0)throw new Error("Malformed buffer data: "+S)}var c={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},h={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},d=[],f=0;function p(u){var b={object:new Worker(u),pending:0,requests:{}};return b.object.onmessage=function(x){var y=x.data;b.pending-=y.count,b.requests[y.id][y.action](y.value),delete b.requests[y.id]},b}function g(u){for(var b="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(o)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+v.name+";"+n.toString()+v.toString(),x=new Blob([b],{type:"text/javascript"}),y=URL.createObjectURL(x),k=d.length;k<u;++k)d[k]=p(y);for(var k=u;k<d.length;++k)d[k].object.postMessage({});d.length=u,URL.revokeObjectURL(y)}function m(u,b,x,y,k){for(var w=d[0],M=1;M<d.length;++M)d[M].pending<w.pending&&(w=d[M]);return new Promise(function(E,P){var O=new Uint8Array(x),C=++f;w.pending+=u,w.requests[C]={resolve:E,reject:P},w.object.postMessage({id:C,count:u,size:b,source:O,mode:y,filter:k},[O.buffer])})}function v(u){var b=u.data;if(!b.id)return self.close();self.ready.then(function(x){try{var y=new Uint8Array(b.count*b.size);n(x,x.exports[b.mode],y,b.count,b.size,b.source,x.exports[b.filter]),self.postMessage({id:b.id,count:b.count,action:"resolve",value:y},[y.buffer])}catch(k){self.postMessage({id:b.id,count:b.count,action:"reject",value:k})}})}return{ready:a,supported:!0,useWorkers:function(u){g(u)},decodeVertexBuffer:function(u,b,x,y,k){n(i,i.exports.meshopt_decodeVertexBuffer,u,b,x,y,i.exports[c[k]])},decodeIndexBuffer:function(u,b,x,y){n(i,i.exports.meshopt_decodeIndexBuffer,u,b,x,y)},decodeIndexSequence:function(u,b,x,y){n(i,i.exports.meshopt_decodeIndexSequence,u,b,x,y)},decodeGltfBuffer:function(u,b,x,y,k,w){n(i,i.exports[h[k]],u,b,x,y,i.exports[c[w]])},decodeGltfBufferAsync:function(u,b,x,y,k){return d.length>0?m(u,b,x,h[y],c[k]):a.then(function(){var w=new Uint8Array(u*b);return n(i,i.exports[h[y]],w,u,b,x,i.exports[c[k]]),w})}}})();function Ba(r){const e=r-375;return .64*e+20*Math.sin(e/76)+6.7*Math.sin(e/23)}function Wa(r){const e=r-375;return Math.sqrt(1+(.64+20/76*Math.cos(e/76)+6.7/23*Math.cos(e/23))**2)}function oo(r,e){return(e-Ba(r))/Wa(r)}function Ka(r,e){return .52+.24*Math.sin(r*.334+e*.71)+.122*Math.cos(r*.615-e)+.101*Math.sin(.085*r)+.056*Math.sin(2.7*r+e*4)}const Qo=.941;function Ya(r,e){const t=.052*Math.sin(r*.72)+.017*Math.sin(r*1.63)+.021*Math.cos(.154*r);return Math.abs(Math.abs(e+t)-Qo)}function Xa(r,e){const t=Math.abs(e),s=Z.smoothstep(r,390,430)*(1-Z.smoothstep(r,1320,1490)),o=Ka(r,e),i=Ya(r,e),a=1-Z.smoothstep(i,.104,.334),l=1-Z.smoothstep(Math.abs(i-.294),.03,.189),n=1-Z.smoothstep(t,1.47,2.59),c=.011*Math.sin(r*10.11+e*14.7)*Math.cos(e*11.2-r*2.44)+.009*Math.cos(r*1.9-e*8.12)+.008*Math.sin(r*4.22+e*3.11);return s*n*(.091+.012*Math.cos(r*.917)+.012*l+c*.74)*(1-(.56+.347*o)*a)}const _o=18,Mt=52,ho=96;class Tl{constructor(e,t){this.ground=e,this.soil=t,this.group.name="Pelennor · rutted track"}group=new vt;cache=new Map;center=-1;update(e,t,s=!1){if(this.group.visible=t!=="low"&&e.x>312&&e.x<1564&&Math.abs(oo(e.x,e.z))<79,!this.group.visible)return;const o=Math.floor(e.x/_o);if(this.center===o)return;this.center=s?-1:o;const i=Math.max(21,o-5),a=Math.min(82,o+5);for(const[l,n]of this.cache)l>=i&&l<=a||(n.geometry.dispose(),this.group.remove(n),this.cache.delete(l));for(let l=i;l<=a;l++){if(this.cache.has(l))continue;const n=this.build(l);if(n&&(this.group.add(n),this.cache.set(l,n),s))break}}gravel(e,t,s){if(!this.group.visible||Math.abs(oo(e,t))>25)return;const o=Math.floor((e-23)/_o),i=Math.floor((e+23)/_o),a=Mt+1;for(let l=o;l<=i;l++){const n=this.cache.get(l)?.geometry.getAttribute("position");if(n)for(let c=0;c<ho;c++){const h=n.getX(c*a),d=n.getZ(c*a+Mt/2),f=(h-e)**2+(d-t)**2;if(f>625)continue;const p=.5+.24*Math.sin(h*1.5)+.25*Math.cos(.84*h);let g=Math.imul(l*ho+c,1453913723);const m=()=>((g=Math.imul(g,1664525)+1013904223|0)>>>0)/4294967296;for(let v=5;v<Mt-5;v++){const u=c*a+v,b=m(),x=m(),y=m(),k=m(),w=m(),M=m(),E=(v+x-Mt/2)*.1,P=Ya(h,E),O=1-Z.smoothstep(Math.abs(P-.324),.105,.391),C=(.028+O*(.63+.25*p))*(1-Z.smoothstep(f,81,529));if(y>C)continue;const I=u+(b>x?a:1),S=u+a+1,V=1-Math.max(b,x),_=Math.abs(b-x),j=Math.min(b,x),z=V*n.getX(u)+_*n.getX(I)+j*n.getX(S),L=V*n.getY(u)+_*n.getY(I)+j*n.getY(S),N=V*n.getZ(u)+_*n.getZ(I)+j*n.getZ(S),D=(.007+.023*w**3)*(.67+.49*O);s(z,L,N,D,D*(.54+.52*y),k*Math.PI*2,.24+.57*M,.96+3.96*M*M)}}}}build(e){const t=[],s=[],o=[];for(let l=0;l<=ho;l++){const n=(e*ho+l)*_o/ho,c=Ba(n),h=Wa(n);for(let d=0;d<=Mt;d++){const f=(d-Mt*.5)*.1,p=c+f*h,g=this.ground.elevation(n,p);if(!Number.isFinite(g))return;const m=Xa(n,f),v=.881+.091*Math.sin(n*2.07+f*.7)*Math.cos(2.33*f-n*.42)+Math.min(.1,m);if(t.push(n,g+m-.005,p),s.push(v,v,v,1),l===0||d===0)continue;const u=l*(Mt+1)+d,b=u-Mt-1;o.push(b-1,b,u,u,u-1,b-1)}}const i=new je;i.setAttribute("position",new ue(t,3)),i.setAttribute("color",new ue(s,4)),i.setIndex(o),i.computeVertexNormals(),i.computeBoundingSphere();const a=new ke(i,this.soil);return a.receiveShadow=!0,a.layers.enable(1),a.layers.enable(2),a}dispose(){for(const e of this.cache.values())e.geometry.dispose();this.cache.clear(),this.group.clear()}}const Sl=`// The generated oak carries the long fibres and color. Resolve the
// shorter fractures, abrasions and worn vessels at the scale of a board.
// The scan's AO catches rough fibres where the finish has opened up.
vec2 board=vMapUv*vec2(2.431,1.887);
vec3 wear=texture2D(weatherMap,board,-.312).rgb;
float cavity=1.-smoothstep(.528,.876,wear.b);
float tone=clamp(.96+4.3*(wear.r-.187)-.247*cavity,.431,1.596);
float rubbed=smoothstep(.155,.317,wear.r-.11*cavity);
float dry=texture2D(weatherMap,board*vec2(.173,.089)+vec2(.159,.496)).r;
float ash=smoothstep(.162,.262,.54*dry+.46*wear.r);
vec3 grain=diffuseColor.rgb*vec3(1.03,1.11,1.18)*tone;
float mean=dot(grain,vec3(.29,.56,.15));
vec3 silvered=mix(grain,mean*vec3(1.113,1.046,.957),.73);
diffuseColor.rgb=mix(grain,silvered,.273+.475*ash);
diffuseColor.rgb+=vec3(.045,.034,.021)*rubbed*ash;
`,zl=`// Dark worked iron. The high frequency scale and shallow pits follow
// the measured normal map. Washed oxide builds up in uneven streaks.
vec3 scaleWear=texture2D(weatherMap,vNormalMapUv,-.27).rgb;
vec2 wallUV=worldPoint.xy+worldPoint.z*vec2(.819,.211);
float trail=texture2D(weatherMap,wallUV*vec2(1.28,.196)).r;
float pits=1.-smoothstep(.879,.986,scaleWear.b);
float scars=smoothstep(.206,.381,scaleWear.r);
float scalePatch=smoothstep(.201,.375,.65*trail+.42*scaleWear.r+.047*pits);
vec3 cold=mix(vec3(.632,.657,.696),vec3(1.75,1.81,1.884),scars);
vec3 ochre=mix(vec3(.54,.28,.172),vec3(1.56,.839,.414),scars);
float oxide=clamp((.51*pits+.321)*scalePatch,.0,.82);
diffuseColor.rgb*=mix(cold,ochre,oxide)*(.997-.29*pits);
`,Al=`// A thin, rough, dielectric oxide over conductive sheet copper.
// Swirls wrap a curved dome in world space. Narrower rain runs descend
// along the ribs. The break between overlapping courses catches the sun.
vec2 sheet = vec2(worldPoint.x+.37*worldPoint.z, worldPoint.z-.57*worldPoint.x);
float pool = texture2D(weatherMap, sheet*.14+worldPoint.y*vec2(.019,.03)).g;
float runs = texture2D(weatherMap, sheet*vec2(1.91,.29)+worldPoint.y*vec2(.012,.137)).b;
float bloom = texture2D(weatherMap, weatherUV*2.46).g;
float worn = pool*.47+runs*.29+patchTone*.11+bloom*.13;
float oxidised = smoothstep(.175,.352,worn+verdigris*.062);
float course = (worldPoint.y+.04*pool)*1.756;
float aa = min(.39,.8*fwidth(course));
float lap = (1.-smoothstep(.006,.019+aa,abs(fract(course+.5)-.5)))*(1.-smoothstep(.15,.38,aa));
vec3 copper = mix(vec3(.125,.058,.029),vec3(.52,.24,.116),smoothstep(.051,.32,bloom));
vec3 salts = mix(vec3(.053,.125,.105),vec3(.336,.484,.431),smoothstep(.167,.462,worn));
salts *= mix(vec3(.53,.67,.52),vec3(.875,.95,.997),verdigris);
diffuseColor.rgb = mix(copper,salts,oxidised)*(.79+.284*bloom+.364*runs)*(1.-.625*lap);
`,El=`// Orthogonal projections keep the long, rain-washed joints vertical on
// curved facades. The correlation length of deposits is different from
// the block courses and the fine relief of the chisel.
vec3 faceNormal=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
vec3 n=abs(faceNormal);
float down=smoothstep(.05,.75,1.-n.y);
vec2 along=worldPoint.xz;
vec2 sheet=vec2(.047,.016);
vec3 stoneTint=diffuseColor.rgb;
diffuseColor.rgb=mix(stoneTint,vec3(dot(stoneTint,vec3(.28,.60,.12))),.35);
float a=texture2D(weatherMap,worldPoint.zy*sheet,1.).g;
float b=texture2D(weatherMap,worldPoint.xy*sheet+vec2(.412,.083),1.).g;
float streaks=mix(a,b,n.z/(n.x+n.z+.00001));
float front=texture2D(weatherMap,(along+.04*worldPoint.y)/108.,2.).g;
// Streaks run down the outward face of a block. Sample in a local
// tangent direction so that the width of a stain survives the full
// circuit, including the diagonals aligned with a world-space UV axis.
vec3 blockPlane=inverseTransformDirection(normalize(vNormal),viewMatrix);
vec2 tangent=vec2(-blockPlane.z,blockPlane.x);
float azimuth=dot(along,tangent);
float runoff=texture2D(weatherMap,vec2(azimuth*.159,worldPoint.y*.017)).g;
float cut=texture2D(weatherMap,vec2(dot(along,vec2(.64,.57))-.005*worldPoint.y,
                                      worldPoint.y*.049)*.27).g;
float stain=1.-smoothstep(.183,.317,streaks*.51+runoff*.24+front*.17+cut*.08);
// Read the lip above this surface, clear of the wall's own projection.
// Cornices and projecting upper floors leave a broken tide mark.
float drip=0.;
if(skyPhase>=0.&&max(abs(worldPoint.x),abs(worldPoint.z))<354.&&down>.05){
  vec2 st=(along+.38*faceNormal.xz)*vec2(1.,-1.)/768.+.5;
  float lip=399.-shadowRange(texture2D(roofDepth,st).r)*480.-worldPoint.y;
  drip=smoothstep(.1,.56,lip)*(1.-smoothstep(.8,1.8+4.4*stain,lip));
}
// Only the face overlooking a street can be wet at that street's
// height. A band above the outside of a curtain would be tens of
// metres above its own pavement. Allow for the width of each wall.
float k=clamp(floor((worldPoint.y+.36)/35.56),0.,6.);
vec2 edge=k<.5?vec2(244.,316.):k<1.5?vec2(212.,244.):k<2.5?vec2(184.,212.):
          k<3.5?vec2(158.,184.):k<4.5?vec2(134.,158.):k<5.5?vec2(86.,134.):vec2(0.,86.);
float laneRadius=length(along+.98*faceNormal.xz);
float overlap=smoothstep(-1.68,.19,laneRadius-edge.x)*(1.-smoothstep(-2.71,-.74,laneRadius-edge.y));
float ground=max(0.,worldPoint.y-k*35.56);
float wetLine=.288+.78*stain+.93*patchTone;
float foot=(1.-smoothstep(.02,wetLine,ground))*overlap;
float damp=(1.-smoothstep(.101,.56+3.16*wetLine,ground))*overlap;
damp*=1.-smoothstep(178.,215.,worldPoint.y);
foot*=1.-smoothstep(178.,215.,worldPoint.y);
// Tide marks on the river piers and quays. The mean surface matches
// the water mesh. Patches persist above it in porous joints and shade.
if(laneRadius>1520.&&worldPoint.y<1.9){
  float wet=1.-smoothstep(-4.58,-3.86+1.67*stain+1.61*cut,worldPoint.y);
  float green=wet*smoothstep(.132,.283,.45*streaks+.55*runoff);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.54,.499),.83*wet);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.456,.613,.37),green);
  damp=max(damp,wet);
}
float tint=smoothstep(.147,.382,streaks*.32+runoff*.13+front*.55);
float smallRun=texture2D(weatherMap,vec2(azimuth*.633+patchTone*.04,worldPoint.y*.046)).b;
float soiled=1.-smoothstep(.086,.294,.6*smallRun+.27*cut+.13*front);
float age=down*(smoothstep(.07,.96,stain)*.519+damp*.493+drip*(.22+.322*stain)
                +soiled*(.111+.308*stain+.317*drip));
float purity=smoothstep(166.,275.,worldPoint.y);
vec3 lime=mix(vec3(.685,.674,.597),vec3(1.138,1.126,1.115),tint);
vec3 deposits=mix(vec3(.253,.285,.27),vec3(.517,.478,.366),smoothstep(.13,.4,front));
vec3 patina=lime*mix(vec3(1.),deposits,clamp(age,0.,1.));
diffuseColor.rgb*=mix(patina,vec3(1.025,1.034,1.062),.47*purity+carvedTrim);
diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.413,.292),foot*down*smoothstep(.07,.94,soiled+.26*stain));
`,Pl=`float radius=length(worldPoint.xz);
float highCourt=(1.-smoothstep(.025,.10,abs(worldPoint.y-213.61)))*(1.-smoothstep(81.,82.,radius));
float wear=smoothstep(.285,.49,patchTone);
float grime=texture2D(weatherMap,worldPoint.zx*.137+worldPoint.y*.11).g;
float broken=texture2D(weatherMap,worldPoint.xz*.61).g;
float dirt=1.-smoothstep(.286,.47,.46*patchTone+.38*grime+.16*broken);
float stones=.71*grime+.29*broken;
float edgeDirt=0.;
float rut=0.,borderStone=0.,hoofDust=0.,splashDirt=0.;
vec2 edging=vec2(0.);
vec3 coping=vec3(0.);
vec2 roadDx=dFdx(worldPoint.xz),roadDy=dFdy(worldPoint.xz);
float outside=step(326.,radius)*(1.-smoothstep(36.,90.,worldPoint.y));
// Beyond the square the surface is made of dusty setts. Once individual
// faces no longer resolve, the relief and dried mud still scatter light.
// Keep the integration tied to a pixel's footprint at every focal length.
float apron=smoothstep(371.,457.,radius);
float roadDust=0.;
float stoneFilter=outside*smoothstep(.094,.782,length(abs(roadDx)+abs(roadDy)));
if(outside>.0){
  const mat2 trace=mat2(.019,.007,-.009,.013);
  vec2 ground=textureGrad(weatherMap,worldPoint.xz*trace,roadDx*trace,roadDy*trace).rg;
  roadDust=apron*clamp(.431+.73*ground.x+.49*(ground.y-.5)-.36*stones,.203,.939);
  // Lay out the pairs of tracks on the smoothed paths of the wains.
  // Read distance perpendicular to the road on both of its bends.
  float z=worldPoint.z;
  float grade=.5*(northRoadX(z+1.)-northRoadX(z-1.));
  float x=abs(worldPoint.x-northRoadX(z))*inversesqrt(1.+grade*grade);
  float lateral=abs(x-2.42);
  float gate=smoothstep(21.,40.,abs(z));
  float wheel=abs(lateral-MT_HALF_GAUGE+.17*(grime-.4));
  rut=(1.-smoothstep(.059,.29,wheel))*gate;
  float along=worldPoint.x;
  float slope=.5*(eastRoadZ(along+1.)-eastRoadZ(along-1.));
  float tilt=inversesqrt(1.+slope*slope);
  vec2 longitudinal=vec2(1.,slope)*tilt;
  vec2 across=vec2(-longitudinal.y,longitudinal.x);
  float side=z-eastRoadZ(along);
  float east=abs(side);
  float drift=.104*sin(.196*along+.23*side)+.041*sin(.496*along-2.14*sign(side));
  float centre=1.472+.98*smoothstep(319.,369.,along);
  float cart=abs(abs(east*tilt-centre+drift)-MT_HALF_GAUGE);
  float run=smoothstep(303.,322.,along)*(1.-smoothstep(6.43,7.16,east));
  float broad=run*(1.-smoothstep(.092,.436+.224*grime,cart));
  float polished=run*(1.-smoothstep(.018,.131+.175*broken,cart));
  float footprint=max(.00001,length(abs(roadDx)+abs(roadDy)));
  float resolved=1.-smoothstep(.17,.91,footprint);
  float tracks=mix(.59*broad,.37*broad+.63*polished,resolved);
  rut=max(rut,tracks*(.313+.61*wear+.23*stones));
  float scuff=1.-smoothstep(.16,1.08,abs(east*tilt-centre+.31*drift));
  hoofDust=run*scuff*(1.-.682*tracks)*(.202+.342*broken+.56*dirt);
  edgeDirt=gate*smoothstep(3.37,5.12,x)*(1.-smoothstep(5.12,5.3,x));
  edgeDirt=max(edgeDirt,smoothstep(366.,412.,along)*smoothstep(3.81,5.9,east));
  edgeDirt*=1.-smoothstep(6.5,8.,min(x,east));
  // An edge course of longer coping stones restrains the small setts.
  // Filter the joints before a stone shrinks below a single pixel.
  float verge=abs(east-6.744);
  borderStone=smoothstep(369.,374.,along)*step(along,22700.)*
    (1.-smoothstep(.207,.23+.24*footprint,verge))*(1.-smoothstep(.14,.83,footprint));
  if(borderStone>.001){
    vec2 bedUV=worldPoint.xz;
    float flake=textureGrad(weatherMap,bedUV*.349,roadDx*.349,roadDy*.349).g;
    float sand=textureGrad(weatherMap,bedUV*1.57,roadDx*1.57,roadDy*1.57).r;
    float chain=4.*vMapUv.x/1.186+step(0.,side)*.593+.029*(flake-.43);
    float cuts=abs(fract(chain)-.5);
    float sideGap=.236-verge-.027*(.44-sand);
    float endGap=.5-cuts;
    float joint=min(sideGap,1.186*endGap)-max(.0,.44-flake)*.121;
    float grain=fract(37.19*fract((floor(chain)+17.)*.737623));
    float contact=(1.-smoothstep(.005,.014+footprint*.63,joint))*min(1.,.026/footprint);
    float tint=.26+.76*grain+.31*wear+.54*grime;
    float mottling=clamp(1.+2.65*(flake-.39)+1.137*(sand-.418),.28,1.86);
    coping=vec3(.175,.152,.111)*tint*mottling*(1.-contact*.78);
    coping*=1.-.33*(1.-smoothstep(.018,.064,joint));
    edging=across*sign(side)*sign(east-6.744)*(1.-smoothstep(.004,.033+footprint,sideGap));
    edging+=longitudinal*sign(fract(chain)-.5)*(1.-smoothstep(.006,.026+footprint,endGap));
    edging*=min(1.,.052/footprint);
    edging+=vec2(.427*(sand-flake),.38*(flake-.39));
  }
  // A damp foot follows the edge posts where the paving meets the steps.
  if(along>332.&&along<371.&&abs(worldPoint.y-.035)<.065){
    float end=min(abs(abs(z)-6.8),min(abs(abs(z)-12.),abs(abs(z)-25.54)));
    float separation=min(abs(along-334.),min(abs(along-344.65),abs(along-367.2)));
    float base=min(length(vec2(along-368.54,end))-.386,length(vec2(separation,abs(z)-25.51))-.337);
    splashDirt=1.-smoothstep(.015,.38+.39*grime,base);
    splashDirt=max(splashDirt,(1.-smoothstep(.08,.82,abs(abs(z)-25.94)))*.59);
  }
}else if(radius<319.&&worldPoint.y<201.){
  // Radius and half-width of the paved ways in circles.street_radius.
  float k=clamp(floor((worldPoint.y+.2)/35.56),0.,5.);
  vec2 lane=k<.5?vec2(262.4,6.2):k<1.5?vec2(227.,4.8):k<2.5?vec2(197.,3.8):
            k<3.5?vec2(170.5,3.3):k<4.5?vec2(146.,2.8):vec2(110.,5.);
  if(k<.5&&radius>280.1)lane=vec2(297.8,5.);
  if(k>4.5&&worldPoint.x>95.){
    float z=110.*worldPoint.z/max(1.,radius);
    lane.x+=2.76*smoothstep(6.,30.,z)*(1.-smoothstep(32.,44.2,z));
  }
  float gutter=abs(radius-lane.x)-lane.y+.51;
  edgeDirt=1.-smoothstep(.06,.57+.93*dirt,abs(gutter));
  edgeDirt*=1.-smoothstep(.17,.35,abs(worldPoint.y-k*35.56));
}
float splash=highCourt*(1.-smoothstep(3.76,5.38,length(worldPoint.xz-vec2(42.,0.))));
float bucket=length(worldPoint.xz-vec2(162.665,121.111));
splash+=(1.-smoothstep(1.32,1.93+.86*dirt,bucket))*(1.-smoothstep(.018,.16,abs(worldPoint.y-71.104)));
float moisture=(1.-highCourt)*smoothstep(.51,.97,dirt+.32*edgeDirt)*(.27+.63*edgeDirt);
float dampSetts=min(1.,splash+moisture+.423*rut+.211*splashDirt);
dampSetts*=1.-.68*borderStone;
vec3 wornWay=mix(vec3(.68,.626,.535),vec3(1.13,1.117,1.10),wear);
wornWay*=mix(vec3(1.),vec3(.464,.405,.31),(.37*dirt+.59*edgeDirt)*(.69+.48*stones));
wornWay*=1.+rut*(.36+stones*.18);
diffuseColor.rgb*=mix(wornWay,vec3(1.42,1.55,1.77)*(.92+.11*wear),highCourt);
diffuseColor.rgb*=1.-dampSetts*.18;
diffuseColor.rgb*=mix(vec3(1.),vec3(.729,.628,.481),hoofDust);
diffuseColor.rgb*=1.-.52*splashDirt;
diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.626,.556),roadDust*(.5+.64*edgeDirt));
diffuseColor.rgb=mix(diffuseColor.rgb,coping,borderStone);

// Large, well-kept flags in the Court of the Fountain. The joints on
// the battlement are more exposed and chipped. Work in metres so the
// scale is unchanged across the seams of the different paving meshes.
float crown=step(81.92,worldPoint.x)*(1.-smoothstep(.023,.081,abs(worldPoint.y-213.43)));
float walk=(1.-smoothstep(.02,.065,abs(worldPoint.y-228.244)))*step(82.,worldPoint.x)*
  step(worldPoint.x,99.)*step(abs(worldPoint.z),14.5);
crown=max(crown,walk);
float flagstone=max(highCourt,crown);
vec2 eased=vec2(0.);
// Derivatives must be valid even in a quad that crosses the entrance
// from the pier into the court. Reuse the gradients of the street.
float sward=length((worldPoint.xz-vec2(38.5,0.))/vec2(11.42,8.39));
float stroke=max(.0001,fwidth(sward)*9.2);
if(flagstone>.001){
  vec2 plan=worldPoint.xz;
  vec2 pixel=max(abs(roadDx)+abs(roadDy),vec2(.0001));
  vec2 slab=mix(vec2(1.843,1.297),vec2(1.513,1.029),crown);
  vec2 st=plan/slab+vec2(.28,.50);
  st.x+=.5*mod(floor(st.y),2.);
  vec2 cell=floor(st);
  vec2 id=fract(cell*vec2(.75487767,.56984029)+.139);
  id+=dot(id,id.yx+24.19);
  float shade=fract(id.x*id.y);
  vec2 q=fract(st)-.5;
  float nick=(.43-broken)*.021+max(.0,.32-stones)*.081;
  vec2 edge=(.5-abs(q))*slab-nick;
  vec2 seam=(1.-smoothstep(vec2(.0033),.006+pixel*.74,edge))*min(vec2(1.),.015/pixel);
  float joint=max(seam.x,seam.y);
  eased=sign(q)*(1.-smoothstep(vec2(.004),.024+pixel,edge))*min(vec2(1.),.024/pixel);
  // Slightly different cuts from one bed. Keep the white field continuous
  // under the arches, with a darker edging around the single lawn.
  const mat2 bed=mat2(.235,.443,-.376,.193);
  vec3 inclusion=textureGrad(weatherMap,plan*bed+.70*id,roadDx*bed,roadDy*bed).rgb;
  float calcite=inclusion.r*.39+grime*.23+broken*.18+patchTone*.2;
  calcite*=1.-.28*smoothstep(.54,.73,grime+.44*(inclusion.g-patchTone));
  float occlusion=1.-joint*(.61+.151*crown);
  float patina=(.594+.327*calcite+.129*shade+.12*wear+.071*inclusion.g);
  vec3 flag=vec3(.703,.681,.625)*patina*occlusion;
  flag*=mix(vec3(.961,.983,1.015),vec3(1.028,1.,.956),shade);
  flag*=1.-(.063+.13*dirt)*crown;
  vec2 garden=(plan-vec2(38.5,0.))/vec2(1.063,.926);
  float distanceToTree=length(garden);
  vec2 ds=vec2(abs(sward-1.239)*9.2,abs(sward-1.451)*9.2);
  vec2 dots=(1.-smoothstep(vec2(.076,.117),vec2(.114,.169)+stroke,ds));
  dots*=min(vec2(1.),vec2(.21,.31)/stroke);
  float border=clamp(dots.x+dots.y,0.,1.);
  float band=1.-smoothstep(.668,.781+stroke,abs(sward-1.345)*9.2);
  float lobes=atan(garden.y,garden.x)*32.;
  float scroll=abs(sward-1.345)*9.2;
  float curl=abs(scroll-.57*abs(sin(lobes))*(.89+.11*cos(lobes*2.)));
  float loop=(1.-smoothstep(.047,.084+stroke,curl))*min(1.,.117/stroke);
  float rim=1.-smoothstep(.112,.157+stroke,abs(distanceToTree-19.28));
  const float halfWay=5.22;
  float sides=abs(abs(plan.y)-halfWay);
  float way=1.-smoothstep(.116,.161+pixel.y,sides);
  way*=(1.-walk)*step(0.,plan.x)*smoothstep(19.18,19.42,distanceToTree)*min(1.,.33/pixel.y);
  float outline=max(border,rim*min(1.,.31/stroke)*.67);
  float line=clamp(max(outline,way)+.326*band,0.,1.);
  // The postern path joins the south edge of the axial walk. Lay one
  // course of dark stone where its bands meet the existing inlay.
  vec3 inlay=mix(vec3(1.),vec3(.31,.408,.454),line);
  if(plan.y>=halfWay)inlay=min(inlay,vColor.rgb);
  flag*=inlay;
  flag=mix(flag,vec3(.162,.18,.191)*occlusion,loop*band*.78);
  diffuseColor.rgb=mix(diffuseColor.rgb,flag,flagstone);
}

// World-space sections cut from the rendered buildings. Do not project
// a street onto a sill, a bridge or the roof of the great stone pier.
float level=clamp(floor((worldPoint.y+.6)/35.56),0.,6.);
float grade=worldPoint.y-level*35.56-.25*step(5.5,level);
float floorWeight=(1.-smoothstep(.123,.376,abs(grade)))*(1.-smoothstep(317.,321.,radius))*(1.-crown);
vec2 walkUv=.5+vec2(worldPoint.x,-worldPoint.z)/665.6;
vec3 contact=texture2D(streets,walkUv).rgb*floorWeight;
float grit=smoothstep(.23,.68,.57*broken+.43*stones);
float track=contact.b*(.71+.38*grit)*(1.-.53*highCourt);
float plinth=contact.r*(.74+.36*dirt+.24*(1.-grit));
float mud=contact.g*(.49+.32*dirt+.29*(1.-grit))*(1.-track*.68);
mud*=1.-.49*highCourt;
diffuseColor.rgb*=mix(vec3(1.),vec3(.643,.647,.513),mud);
diffuseColor.rgb*=1.-.534*plinth;
diffuseColor.rgb*=1.+track*vec3(.228,.171,.136);
dampSetts=clamp(dampSetts+.17*track+.38*mud+.21*plinth,0.,1.);
`,ds=`float hashField(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float undulation(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashField(i),hashField(i+vec2(1.,0.)),f.x),
    mix(hashField(i+vec2(0.,1.)),hashField(i+1.),f.x),f.y);
}
// The world footprint comes from the calling fragment before any slope
// or distance branch. An abrupt switch of mip produces crawling shorelines.
// The wooded east bank continues onto the outlying range. Use world-space
// coordinates for both surfaces, including the direct and reflected views.
vec3 hillPasture(vec2 p,float height,sampler2D hay,sampler2D gravel,vec2 dx,vec2 dy){
  vec2 drift=vec2(undulation(p/540.),undulation(p.yx/386.+1.6));
  vec2 point=p+22.*drift+3.4*vec2(undulation(p/39.),undulation(p.yx/48.));
  const mat2 tilt=mat2(.86,-.51,.51,.86)/98.;
  const mat2 fold=mat2(.69,.724,-.724,.69)/51.;
  float turf=textureGrad(hay,tilt*point,tilt*dx,tilt*dy).g;
  float fleck=textureGrad(gravel,point/138.,dx/138.,dy/138.).r;
  fleck+=textureGrad(gravel,fold*point,fold*dx,fold*dy).g*.473-.056;
  float detail=undulation(p/16.2);
  float growth=.48*undulation((p+height*.34)/188.)+.25*undulation(p/48.)+
    .14*undulation(p/8.5)+.42*fleck;
  vec3 meadow=mix(vec3(.034,.061,.018),vec3(.252,.221,.082),smoothstep(.21,.78,growth));
  meadow*=(.69+clamp(1.86*turf,.045,.51))*mix(.62,1.1,smoothstep(.01,.429,fleck+.156*detail));
  float group=undulation((point+142.*drift)/268.);
  float stand=smoothstep(.412,.75,group*.81+.237*drift.x+.259*detail-.074);
  vec3 canopy=mix(vec3(.012,.023,.008),vec3(.079,.118,.038),clamp(detail*.49+1.67*fleck,0.,1.));
  meadow=mix(meadow,canopy,stand*smoothstep(31710.,35510.,p.x));
  float cloud=.58*undulation(p/625.+2.2)+.24*growth+.18*detail;
  return meadow*mix(.583,1.14,smoothstep(.31,.62,cloud));
}

// Unbroken ground colour across the edges of the detailed mesh.
vec3 outerHills(vec2 p,float h,float grade,sampler2D meadow,sampler2D gravel,vec2 dx,vec2 dy){
  vec3 turf=hillPasture(p,h,meadow,gravel,dx,dy);
  float climate=undulation(p/1383.);
  float shrub=.68*undulation(p/295.+2.7*climate)+.32*undulation(p/47.);
  float grove=smoothstep(.34,.89,.6*shrub+.51*climate);
  turf*=mix(vec3(1.),vec3(.253,.368,.324),grove);
  vec3 stone=mix(vec3(.061,.062,.064),vec3(.208,.194,.184),shrub);
  float barren=max(smoothstep(.45,.91,grade),smoothstep(701.,1460.,h));
  float snow=smoothstep(1411.,2080.,h+309.*climate+179.*shrub)*smoothstep(.22,.69,sqrt(max(.01,1.-grade*grade)));
  return mix(mix(turf,stone,barren),vec3(.791,.815,.856)*(.81+.33*shrub),snow);
}
`,Dl=`// The same metre-space projection crosses the stitched terrain meshes,
// the rock keel and the slopes below Rath Dínen.
varying vec3 vLandPosition;
varying vec3 vLandNormal;
uniform sampler2D cragMap, cragNormal, shelfMap, shelfNormal, screeMap, screeNormal;
uniform sampler2D slopeLight;
float glenSky=1., escarpment=0.;
vec3 woodLight=vec3(1.);
float northWood=0.;

// A 2×2 derivative group may straddle meadow and rock. Define the
// texture footprint before that choice, then skip the expensive sampling
// on meadow fragments. Implicit texture gradients inside the branch can
// give a different mip on successive frames of the same camera.
struct RockUV {vec3 st;vec3 dx;vec3 dy;};
vec3 crossGrain(vec3 p){
  return vec3(.8*p.x-.6*p.z,p.y*.92,.6*p.x+.8*p.z)*.417;
}
vec3 wornBed(vec3 p){
  return p/vec3(7.1,6.9,7.9)+vec3(0.,.019*p.x-.033*p.z,0.);
}
vec2 fallen(vec2 p){
  return mat2(.53,.848,-.848,.53)*p/119.;
}
vec3 triplanar(sampler2D tex,RockUV p,vec3 w) {
  return textureGrad(tex,p.st.zy,p.dx.zy,p.dy.zy).rgb*w.x
        +textureGrad(tex,p.st.xz,p.dx.xz,p.dy.xz).rgb*w.y
        +textureGrad(tex,p.st.xy,p.dx.xy,p.dy.xy).rgb*w.z;
}
vec3 gradient(sampler2D tex,RockUV p,vec3 w){
  vec2 x=textureGrad(tex,p.st.zy,p.dx.zy,p.dy.zy).xy*2.-1.;
  vec2 y=textureGrad(tex,p.st.xz,p.dx.xz,p.dy.xz).xy*2.-1.;
  vec2 z=textureGrad(tex,p.st.xy,p.dx.xy,p.dy.xy).xy*2.-1.;
  return vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z,0.)*w.z;
}

#ifndef MT_ROCK_ONLY
uniform sampler2D grassMap, grassNormal, trailMap, trailNormal, woodsMap;
vec3 agriculture(vec3 p,float range,float variation,float riverLip,out vec3 perturb) {
  vec2 point=p.xz;
  vec2 bend=vec2(undulation(point/491.),undulation(point.yx/358.+1.6));
  vec2 dimensions;
  vec2 block=farmPlot(point,dimensions);
  vec2 tile=floor(block), uv=fract(block);
  float seed=hashField(tile);
  vec2 margins=min(uv,1.-uv)*dimensions;
  float hedgerow=min(margins.x,margins.y);
  float scrub=undulation(point/15.)+.5*undulation(point/2.71);
  float edge=1.-smoothstep(.19,1.1+3.9*scrub,hedgerow);
  float trackway=(1.-smoothstep(.22,1.74,abs(hedgerow-4.34)))*smoothstep(.35,.5,seed);
  float plow=(seed<.24?block.x*168.:block.y*68.);
  float cut=sin(plow)*.085*(1.-smoothstep(.2,2.4,fwidth(plow)));
  vec3 wheat=mix(vec3(.33,.295,.126),vec3(.235,.171,.077),seed);
  vec3 crop=mix(vec3(.045,.091,.028),vec3(.204,.252,.087),seed);
  crop=mix(crop,wheat,smoothstep(.56,.76,seed));
  crop=mix(crop,vec3(.178,.115,.066),smoothstep(.91,.94,seed));
  crop*=.87+cut+.21*undulation(point/124.);
  float soilVariation=.43*undulation(point/64.)+.37*undulation(point/23.)+.2*undulation(point/5.);
  float swale=smoothstep(.2,.87,soilVariation+.17*(variation-.4));
  // Broken rows of winter cereal and fallow grass. A second oblique
  // sample holds detail when the individual stems are subpixel.
  vec2 strip=mat2(.891,-.454,.454,.891)*point+4.6*bend;
  vec3 stubble=texture2D(grassMap,strip/59.+.005*point).rgb;
  float grain=dot(stubble,vec3(.29,.48,.23));
  float striping=(seed<.27?strip.y:strip.x)*.278+1.31*bend.x;
  float row=.5+.5*sin(striping);
  row=mix(row,.5,smoothstep(.65,2.4,fwidth(striping)));
  crop*=mix(.59,1.28,swale)*(.664+.16*row+clamp(grain*1.61,.039,.48));
  crop=mix(crop,vec3(.028,.054,.018),smoothstep(.70,.94,scrub+.14*soilVariation)*.47);
  // Crop strips run along an edge of their own allotment. Leave room
  // for a turning headland and interrupt the furrows at the field gate.
  float lightSeed=hashField(tile+vec2(71.,-22.));
  float crosswise=step(.724,lightSeed);
  vec2 beds=mix(uv.yx*dimensions.yx,uv*dimensions,crosswise);
  vec2 plotSize=mix(dimensions.yx,dimensions,crosswise);
  float stripe=beds.x+2.1*(bend.x-.44)+1.8*(soilVariation-.5);
  float span=mix(15.31,28.32,hashField(tile-73.3));
  float course=stripe/span+seed;
  float bed=floor(course);
  float bedTint=hashField(tile-vec2(9.,51.)*bed);
  float footprint=max(length(dFdx(point)),length(dFdy(point)));
  float headland=smoothstep(4.,13.,hedgerow+2.13*soilVariation);
  float clarity=1.-smoothstep(.29,.84,fwidth(course));
  float strips=headland*clarity*(1.-smoothstep(.47,.77,lightSeed));
  float channel=(.5-abs(fract(course)-.5))*span;
  float width=.26+.31*swale;
  float trench=(1.-smoothstep(.17,width+footprint*.58,channel))*min(1.,1.36/max(.1,footprint));
  float seedling=course*6.28318*(seed>.71?8.:6.);
  float ribs=sin(seedling)*(1.-smoothstep(.76,3.64,fwidth(seedling)));
  float straw=1.-.17*trench+.061*ribs;
  crop*=mix(1.,straw*(.674+.617*bedTint),strips);
  // Adjacent strips lie fallow in a few of the larger plots.
  float rest=step(.782,bedTint)*step(.312,seed)*step(seed,.94);
  vec3 clay=vec3(.126,.089,.051)*(.57+swale*.72+.87*grain);
  crop=mix(crop,clay,.81*strips*rest);

  // Surface moisture was routed over a survey of the same hills. Fade
  // the outer 350 m of the chart. Each texel covers a 5 m square.
  vec2 land=vec2(point.x+2816.,4864.-point.y)/10240.;
  float within=1.-smoothstep(.466,.491,max(abs(land.x-.5),abs(land.y-.5)));
  vec2 rootUV=vec2(.5,0.)+clamp(land,.006,.994)*vec2(.5,1.);
  vec3 survey=texture2D(woodsMap,rootUV,-.28).rgb;
  float moist=mix(.375,survey.b,within);
  float hollow=smoothstep(.29,.83,moist+.28*(soilVariation-.5));
  float crest=1.-smoothstep(.053,.342,moist);
  crop=mix(crop,crop*vec3(.374,.657,.489),.91*hollow);
  crop*=1.+.326*crest;

  // A chalky cart track follows a subset of the cultivated edges.
  float drive=mix(beds.x,beds.y,step(.472,hashField(tile-337.47)));
  float lane=abs(drive-4.85-.72*(swale-.5));
  float carts=(1.-smoothstep(.684,2.054+.651*footprint,lane))*
               min(1.,3.89/max(footprint,.25))*step(.739,hashField(tile+83.32));
  float rutting=(1.-smoothstep(.13,.54+footprint*.5,abs(lane-.87)))*min(1.,.67/max(footprint,.25));
  crop=mix(crop,vec3(.316,.252,.168)*(.81+.52*swale+.27*rutting),carts*.742);
  float edgeGap=smoothstep(3.,11.,abs(beds.y-plotSize.y*(.17+.61*seed)));
  float fieldRim=(1.-smoothstep(.4,3.44+2.4*soilVariation+footprint*.53,hedgerow))*min(1.,5.1/max(.25,footprint));
  float hedgeDepth=mix(.29,.927,edgeGap)*(.79+.21*scrub);
  crop=mix(crop,vec3(.024,.048,.013)*(.41+scrub),min(1.,max(fieldRim,.89*edge)*hedgeDepth*1.21));
  crop=mix(crop,vec3(.214,.176,.088),trackway*.29);

  // Low thorn and grass banks throw a short shadow across the verge.
  // The field boundary remains in register with fields.plot_point.
  float bShadow=(1.-smoothstep(1.117,5.773,hedgerow))*(.57+.71*scrub);
  crop*=1.-.166*bShadow*edgeGap;
  vec2 lanes=sin(vec2(3.14159,6.28318)*channel/span);
  crop*=1.+(.084*lanes.x+.047*lanes.y)*strips;
  float centre=riverCentre(point.y);
  float nearFields=smoothstep(361.,436.,length(point)+23.*(soilVariation-.4));
  float regional=max(smoothstep(436.,858.,point.x),
    nearFields*smoothstep(-328.,-84.,point.x)*(1.-smoothstep(730.,1050.,abs(point.y))));
  float region=regional*smoothstep(370.,1640.,centre-point.x);
  region*=(1.-smoothstep(4670.,5420.,point.y))*smoothstep(-15700.,-12700.,point.y);
  region*=1.-smoothstep(24.,126.,p.y);
  vec2 meadowWarp=12.*vec2(undulation(point/61.),undulation(point.yx/73.+1.46));
  float fleck=texture2D(screeMap,(point+meadowWarp+19.*bend)/112.).r;
  fleck+=.59*texture2D(screeMap,mat2(.67,-.742,.742,.67)*(point+meadowWarp)/41.).g-.059;
  float growth=variation*.5+undulation(point/46.)*.22+undulation(point/8.5)*.12+fleck*.42;
  vec3 grass=mix(vec3(.044,.071,.028),vec3(.267,.243,.086),smoothstep(.17,.82,growth));
  grass*=.72+clamp(grain*1.8,.04,.53);
  grass*=1.-.338*within*hollow;
  grass=mix(grass,crop,region);
  grass*=mix(.59,1.16,smoothstep(.018,.39,fleck+.15*soilVariation));
  grass*=mix(.74,1.09,smoothstep(.21,.73,scrub));
  float close=1.-smoothstep(145.,684.,range);
  // At grazing angles the visible surface becomes the tops of the
  // grasses. Match the distant sward to the last ring of geometry.
  float swath=undulation(point*.136)*.5+.5*undulation(point*.63);
  vec3 velvet=mix(vec3(.067,.113,.031),vec3(.305,.271,.121),smoothstep(.16,.87,swath));
  float skim=1.-smoothstep(.084,.35,abs(cameraPosition.y-p.y)/max(.1,range));
  float distantTufts=skim*(1.-smoothstep(208.,642.,range));
  float carpet=mix(1.-smoothstep(67.,248.,range),1.-smoothstep(94.,449.,range),skim);
  grass=mix(grass,velvet,carpet*.74);
  // Drier clumps and exposed earth on the trampled meadow below the
  // first wall. Break up the middle scale in the uphill direction and
  // leave finer stems under the near blades.
  float radius=length(point);
  float apron=smoothstep(306.,326.,radius)*(1.-smoothstep(421.,654.,radius))*(1.-region*.889);
  vec2 windrow=mat2(.68,.733,-.733,.68)*(point+meadowWarp*2.31)+6.47*bend;
  vec2 harvest=windrow/vec2(42.,21.);
  float ripples=undulation(harvest)*.46+undulation(harvest*1.94+14.)*.31+.23*swath;
  float mottled=texture2D(grassMap,harvest,-.79).g;
  float scuffs=texture2D(screeMap,(windrow+11.*meadowWarp)/89.,-.72).r;
  float stook=.39*ripples+.49*soilVariation+.19*fleck+.34*scuffs;
  vec3 dryMeadow=mix(vec3(.038,.068,.019),vec3(.225,.204,.073),smoothstep(.269,.758,stook));
  dryMeadow*=clamp(.107+3.68*mottled+1.07*grain+.74*scuffs,.43,1.87);
  grass=mix(grass,dryMeadow,apron*(.324+.376*(1.-carpet)));
  float stripCut=(.58+.83*swath)*(.786+.241*smoothstep(.18,.68,ripples));
  grass*=mix(1.,stripCut,apron);
  // Leave a grassy headland and worn steps between the rows of fruit
  // trees. Fade subpixel detail before it starts to shimmer in motion.
  if(radius<632.){
    vec2 g=orchardPoint(point);
    vec2 spacing=orchardRows();
    vec2 margin=abs(g)-vec2(4.,3.)*spacing;
    float perimeter=max(margin.x,margin.y);
    float disturbance=1.85*(ripples-.46)+1.15*(swale-.5);
    vec2 between=fract((g+.47*disturbance)/spacing+.5)-.5;
    float rowPath=abs(between.y)*spacing.y;
    float swathe=(1.-smoothstep(.45,1.65+.33*footprint,abs(rowPath-1.48)));
    swathe*=min(1.,1.55/max(.11,footprint));
    float plot=1.-smoothstep(-1.7,3.31+.49*footprint,perimeter+disturbance);
    float border=1.-smoothstep(.53,2.01+.63*footprint,abs(perimeter-1.85+.66*disturbance));
    border*=min(1.,3.24/max(.11,footprint));
    float beneath=smoothstep(1.57,6.5,rowPath);
    vec3 mulch=vec3(.069,.084,.026)*(.35+.79*scrub+.5*swale+.99*mottled);
    vec3 orchardFloor=mix(mulch,dryMeadow*1.04,.81-.53*beneath);
    orchardFloor*=1.+swathe*(.25+.167*swale);
    grass=mix(grass,orchardFloor,plot*.675);
    grass=mix(grass,mulch*.627,border*(.475+.293*ripples));
  }
  // Aerial views of the cultivated foothill. Wind presses bent grasses
  // into irregular strips. Use the original blade scan in two directions,
  // filtering by the ground area of one fragment. A single scale of turf
  // tends to average to a uniform colour just above the land.
  float hillside=(1.-smoothstep(50.,181.,p.y))*(1.-smoothstep(1047.,3070.,range));
  float visible=smoothstep(12.,66.,range)*hillside;
  vec2 tuft=mat2(.802,.597,-.597,.802)*(point+.377*meadowWarp)+2.1*bend;
  vec2 heads=tuft/vec2(89.,27.),leaves=(tuft.yx*.384+strip*.72)/vec2(17.,57.);
  vec2 headDx=dFdx(heads)*exp2(-.817),headDy=dFdy(heads)*exp2(-.817);
  vec2 leafDx=dFdx(leaves)*exp2(-.487),leafDy=dFdy(leaves)*exp2(-.487);
  if(visible>0.){
    vec2 sap=textureGrad(grassMap,heads,headDx,headDy).rg;
    vec3 herbs=textureGrad(grassMap,leaves,leafDx,leafDy).rgb;
    float tops=clamp((.51*sap.y+.49*herbs.g-.232)*4.36,-.44,.43);
    float stalks=(smoothstep(.06,.154,scuffs)-.371)*.49;
    float sheet=clamp(.71+1.36*(swale-.54)+.64*(scrub-.6),.34,1.);
    float blades=(.94*tops+.71*stalks+.193*(grain-.19))*sheet;
    float fallow=1.-smoothstep(.31,.49,.56*swale+.44*ripples-.22*blades);
    vec3 thatch=mix(vec3(.082,.078,.033),vec3(.291,.242,.138),.45+.42*swale+.416*tops);
    float slopeTop=smoothstep(.092,.44,abs(cameraPosition.y-p.y)/max(.1,range));
    float dried=apron*.389+(.21+.149*(1.-region))*fallow;
    grass=mix(grass,thatch,visible*dried*(.32+.62*slopeTop));
    grass*=1.+visible*blades*(.78+.58*slopeTop);
  }
  // A shallow ray sees a succession of sunlit heads and dark roots.
  // Retain that contrast in the largely unresolved distant crop.
  vec2 cutUV=mat2(.826,.564,-.564,.826)*point+2.16*bend;
  vec3 hay=texture2D(grassMap,cutUV/28.,-1.34).rgb;
  grass*=mix(vec3(1.),clamp(hay*vec3(3.07,3.64,5.03)+.37,.49,1.86),.71*distantTufts);
  grass*=1.+distantTufts*(.14+.36*swath);
  vec3 soil=texture2D(grassMap,point/5.4).rgb;
  vec2 micro=texture2D(grassNormal,point/5.4).xy*2.-1.;
  grass*=mix(vec3(1.),soil*vec3(2.56,3.83,5.73)+.21,.77*close);
  // Trampled verge, fluvial shingle and exposed soil at low water.
  float bank=abs(point.x-centre)/riverScale(point.y);
  float sand=(1.-smoothstep(190.,242.,bank+fleck*18.+variation*22.));
  sand=max(sand,(1.-smoothstep(-4.61,-2.51,p.y))*(1.-smoothstep(240.,405.,bank)));
  sand=max(sand,riverLip);
  float farm=point.x-375.;
  float tangent=.64+20./76.*cos(farm/76.)+6.7/23.*cos(farm/23.);
  float across=(point.y-(.64*farm+20.*sin(farm/76.)+6.7*sin(farm/23.)))*inversesqrt(1.+tangent*tangent);
  float way=abs(across);
  float irregularity=undulation(point*1.6)+.36*soil.g+.16*undulation(point*6.13);
  float verge=smoothstep(370.,405.,point.x)*(1.-smoothstep(1280.,1520.,point.x));
  float path=(1.-smoothstep(1.16,2.29,way+.69*(irregularity-.53)))*verge;
  float drift=.052*sin(point.x*.72)+.017*sin(point.x*1.63)+.021*cos(.154*point.x);
  float treadCentre=abs(across+drift)-MT_HALF_GAUGE;
  float useTrack=.52+.24*sin(point.x*.334+across*.71)+.122*cos(point.x*.615-across)
                 +.101*sin(.085*point.x)+.056*sin(2.7*point.x+across*4.);
  float rut=(1.-smoothstep(.12,.46,abs(treadCentre+.076*(irregularity-.49))))*path*(.76+.34*useTrack);
  path*=.68+.32*smoothstep(.07,.6,useTrack+irregularity*.24);
  float line=(1.-smoothstep(.12,.66,way+.31*(irregularity-.55)))*path;
  path*=1.-line*clamp(.27+.69*irregularity,0.,1.);
  float road=abs(point.y-eastRoadZ(point.x));
  float track=(1.-smoothstep(6.1,11.+fleck*9.,road))*step(327.,point.x)*(1.-smoothstep(22000.,22700.,point.x));
  float worn=1.-smoothstep(315.,364.,length(point)+variation*16.);
  vec2 wheelUV=(point+1.2*bend)/5.4;
  vec3 gravel=texture2D(trailMap,wheelUV).rgb;
  vec2 tread=texture2D(trailNormal,wheelUV).xy*2.-1.;
  vec3 pebbles=texture2D(screeMap,point/5.6).rgb;
  vec3 shore=mix(vec3(.122,.121,.116),vec3(.259,.23,.194),smoothstep(-4.72,-3.48,p.y));
  shore*=mix(vec3(1.),.37+pebbles*vec3(4.37,5.12,7.6),close);
  shore+=.041*gravel;
  shore*=mix(vec3(1.),vec3(.56,.60,.52)*(.71+.69*irregularity),riverLip);
  vec3 earth=mix(gravel*vec3(.85,.97,1.05),shore,sand);
  grass=mix(grass,earth,max(sand,max(track,worn*.73)));
  vec3 trackBed=mix(gravel*vec3(1.34,1.31,1.22),pebbles*vec3(1.16,1.14,1.25),.35);
  float dirt=.56+.58*undulation(vec2(point.x*.27,across*1.9))+.22*texture2D(trailMap,point*.679).r;
  vec3 chalk=mix(vec3(.64,.61,.62),vec3(1.13,1.06,.98),smoothstep(.31,.77,irregularity));
  vec3 trackSoil=trackBed*(1.04+.46*irregularity-.456*rut)*dirt*chalk;
  // Wheel rims pack the clay, smoothing the larger aggregate in the
  // tread and leaving a finer striation in the direction of travel.
  vec2 laneDx=dFdx(point),laneDy=dFdy(point);
  float laneDetail=path*(1.-smoothstep(26.,91.,range));
  if(laneDetail>.001){
    vec2 driftNormal=vec2(-tangent,1.)*inversesqrt(1.+tangent*tangent);
    vec3 clay=textureGrad(trailMap,point*.746,laneDx*.746,laneDy*.746).rgb;
    vec2 grains=textureGrad(trailNormal,point*.746,laneDx*.746,laneDy*.746).xy*2.-1.;
    float print=abs(treadCentre+.014*grains.x+.007*tread.y);
    float pressure=(1.-smoothstep(.049,.113,print))*(.39+.47*useTrack);
    float chip=dot(clay,vec3(1.55,1.57,1.71));
    float fractured=smoothstep(.32,.99,irregularity+.22*chip);
    vec3 grit=mix(vec3(.43,.355,.31),vec3(.97,.88,.95),fractured);
    vec3 gravelly=mix(trackBed,clay*1.31,.45)*dirt*grit;
    vec3 ochre=.88*vec3(.191,.108,.073)*(.68+.58*chip);
    vec3 clayBed=mix(gravelly,mix(ochre,clay*vec3(1.01,.91,1.04),.35),.8*rut);
    float groove=treadCentre+.012*grains.x+.007*tread.y;
    float band=(1.-smoothstep(.083,.152,abs(groove)))*(1.-smoothstep(.006,.033,footprint));
    float scratch=sin(216.*groove)*.56+sin(309.*groove)*.44;
    clayBed*=1.-.24*pressure+.096*scratch*band;
    trackSoil=mix(trackSoil,clayBed,laneDetail);
    tread=mix(tread,.87*grains+.25*tread,laneDetail)*(1.-.57*rut);
    tread+=driftNormal*.135*band*scratch*sign(across);
  }
  grass=mix(grass,trackSoil,path);
  // The green ride is on the east side of the South Road (Book V.1).
  // Short turf between parallel hoof marks and a scuffed margin survive
  // beyond the distance at which individual grasses can be resolved.
  float side=point.x-northRoadX(point.y);
  float paved=1.-smoothstep(4.8,6.81+1.83*fleck,abs(side));
  grass=mix(grass,trackSoil*.83,paved*.73);
  float run=side-5.-.5*rideWidth;
  float ride=(1.-smoothstep(.47*rideWidth,.59*rideWidth,abs(run)))*
             smoothstep(22.,32.,point.y)*(1.-smoothstep(southRoadEnd-92.,southRoadEnd-48.,point.y));
  float hoof=abs(abs(run+.18*(irregularity-.5)+.064*sin(point.y*.31))-1.59);
  float pressed=(1.-smoothstep(.18,.98+soilVariation*.3,hoof))*(.34+.26*irregularity);
  vec3 sward=mix(grass*vec3(.82,1.1,.95),vec3(.058,.109,.029)*(.52+growth),.68);
  grass=mix(grass,mix(sward,trackSoil,pressed),ride);
  vec2 stones=texture2D(screeNormal,point/5.6).xy*2.-1.;
  micro=mix(micro,mix(stones,tread*1.42,path*.74),max(path,sand));
  perturb=vec3(micro.x,0.,micro.y)*close*.64;
  // Near the city the individual stands and shelter belts subtend less
  // than a pixel. Reconstruct a broad contact penumbra below their crowns
  // plus two sun-projected layers for the canopy at different heights.
  vec2 shadowRay=vec2(sunDirection.x*.5,-sunDirection.z)/max(.216,sunDirection.y)/10240.;
  float shadeLow=texture2D(woodsMap,rootUV+6.13*shadowRay,-.72).r;
  float shadeHigh=texture2D(woodsMap,rootUV+12.33*shadowRay,-.72).g;
  vec2 shadeMid=texture2D(woodsMap,rootUV+8.63*shadowRay,-.14).rg;
  float canopy=1.-(1.-survey.r)*(1.-survey.g);
  float contactFade=smoothstep(19.,91.,range);
  float rootShade=1.-pow(max(0.,1.-canopy),2.53);
  float density=1.-(1.-shadeLow)*(1.-shadeHigh);
  density=mix(density,max(density,dot(shadeMid,vec2(.42,.75))),.782);
  float farShadow=1.-pow(max(0.,1.-density),1.748);
  float prominence=smoothstep(129.,670.,range);
  float realSun=smoothstep(.034,.23,sunDirection.y);
  // Forest floor attenuation accompanies the light through the canopy.
  // Apply it to turf, talus and exposed bedrock alike, after blending.
  float rooted=within*contactFade*rootShade;
  woodLight=mix(vec3(1.),vec3(.182,.257,.151)*(.84+.42*swale),rooted*.918);
  woodLight*=1.-farShadow*realSun*within*prominence*.646;
  // The northern slopes receive the shadows of individual trees even
  // beyond the last high resolution directional cascade.
  northWood=within*max(rootShade,farShadow*.78)*smoothstep(36.,201.,p.y);

  // Woodland across the river. At the limit of individually resolved
  // crowns, a filtered cover map preserves the same stands and glades.
  // North is the top of the image, one 16 m cell per texel.
  vec2 address=clamp(vec2(point.x,12288.-point.y)/32768.,.002,.998)*vec2(.5,1.);
  vec3 wood=texture2D(woodsMap,address,-.64).rgb;
  float acrossBank=smoothstep(300.,682.,(point.x-centre)/riverScale(point.y));
  // On the near side of the river, the same chart stores coarser
  // projections of the actual west-bank shelter belts and their shadows.
  // Blend outside the five-metre survey so no tree darkens the soil twice.
  float beyond=(1.-within)*smoothstep(65.,740.,point.x)
              *smoothstep(307.,414.,(centre-point.x)/riverScale(point.y));
  // A 2×2 group can cross the edge of the survey. Implicit texture
  // gradients inside that branch read inactive neighbours on some GPUs.
  vec2 woodDx=dFdx(address)*exp2(-.48),woodDy=dFdy(address)*exp2(-.48);
  if(beyond>.001){
    vec2 ray=vec2(sunDirection.x*.5,-sunDirection.z)/max(.154,sunDirection.y)/32768.;
    float lower=textureGrad(woodsMap,address+6.41*ray,woodDx,woodDy).r;
    float upper=textureGrad(woodsMap,address+11.72*ray,woodDx,woodDy).g;
    float roots=clamp(dot(wood.rg,vec2(1.39,1.63)),0.,1.);
    float shade=clamp(1.37*lower+1.89*upper,0.,1.);
    woodLight*=mix(vec3(1.),vec3(.29,.35,.22),beyond*roots*contactFade);
    woodLight*=1.-.74*realSun*shade*beyond*prominence;
  }
  float group=wood.r;
  float height=mix(8.,16.,wood.b);
  vec2 forwardSun=sunDirection.xz*inversesqrt(.025+dot(sunDirection.xz,sunDirection.xz));
  vec2 shift=height*forwardSun/max(.25,sunDirection.y);
  float under=texture2D(woodsMap,address+vec2(.5*shift.x,-shift.y)/32768.).r;
  float fringe=max(under*.57,group);
  float stand=smoothstep(.115,.86,group+.45*(swale-.47)+.3*(scrub-.72))*acrossBank;
  vec2 projected=point/10.+1.47*bend+vec2(soilVariation*.37,swale*.16);
  float cover=undulation(projected);
  float lit=undulation(projected+.48*forwardSun);
  // Texture after the individual stems recede. The difference between
  // the crown and its sunward neighbour describes the lit rim of a clump.
  float resolved=1.-smoothstep(.65,2.1,length(fwidth(projected)));
  float crown=mix(.5,cover,resolved);
  float rim=mix(.0,cover-lit,resolved);
  float mottling=.46*crown+.26*scrub+.28*swale+.81*rim;
  float light=mix(.29,1.96,smoothstep(.2,.92,mottling));
  vec3 foliage=mix(vec3(.026,.059,.018),vec3(.012,.033,.021),wood.g);
  foliage*=light*(.68+wood.b*.8)*mix(vec3(1.19,1.07,.89),vec3(.84,.97,1.07),group);
  float farGrove=smoothstep(486.,1550.,range);
  float shade=acrossBank*smoothstep(.123,.8,fringe+.215*(scrub-.59));
  vec3 litter=grass*vec3(.27,.37,.25)*(.6+.74*wood.b);
  grass=mix(grass,litter,shade*mix(.76,.92,farGrove));
  // Dry oak litter between the blades and occasional exposed soil.
  // Reuse the fallen-leaf and earth samples already taken for the bank.
  float forestBed=acrossBank*smoothstep(.04,.33,wood.b)*(1.-smoothstep(42.,122.,range));
  float amber=smoothstep(.212,.831,.46*swath+.32*scrub+.62*soil.r-.16*micro.x);
  vec3 mould=mix(soil*vec3(.69,.754,.42),gravel*vec3(.636,.437,.183),.2+.67*amber);
  grass=mix(grass,mould,(.43+.32*shade)*forestBed*(1.-path));
  perturb+=vec3(tread.x,0.,tread.y)*forestBed*.36;
  grass=mix(grass,foliage,stand*farGrove);
  // Green flanks and copses of the inhabited country towards Lossarnach.
  // Keep the South Road and the pastures inside the Rammas clear.
  float south=smoothstep(2750.,5150.,point.y)*(1.-smoothstep(-810.,740.,point.x));
  south*=smoothstep(5580.,7160.,length(point*vec2(.86,1.)));
  float copse=.51*undulation(point/780.+1.8*bend)+.34*undulation(point/180.)+.15*scrub;
  vec3 thicket=vec3(.02,.048,.012)*(.51+.9*swale+.31*scrub);
  grass=mix(grass,thicket,south*smoothstep(.36,.745,copse));
  grass=mix(grass,crop,south*(1.-smoothstep(.24,.429,copse))*(1.-smoothstep(45.,166.,p.y)));
  return grass;
}
#endif

vec3 geology(vec3 pos,vec3 n,bool rockOnly,float riverLip,out vec3 newNormal){
  float dist=length(pos-cameraPosition);
  vec2 ground=pos.xz;
  float height=pos.y;
  float slope=1.-abs(n.y);
  // GPU textures are flipped on upload. The transport map was baked
  // from west to east and from north to south at 4 m per cell.
  vec2 region=vec2(ground.x+3800.,2048.-ground.y)/4096.;
  float border=max(abs(region.x-.5),abs(region.y-.5));
  float coverage=(1.-smoothstep(.43,.5,border))*smoothstep(23.,103.,height);
  vec3 survey=mix(vec3(.89,.5,.2),texture2D(slopeLight,region).rgb,coverage);
  float crown=survey.g-.5;
  float channel=smoothstep(.21,.95,survey.b)*(.7+.3*undulation(ground/19.));
  glenSky=mix(1.,clamp(survey.r*1.31+.29*crown,.16,1.),coverage);
  escarpment=coverage;
  float variation=undulation((ground+height*.34)/188.);
  float veins=undulation(ground/43.+height*.003);
  float high=smoothstep(606.,1160.,height+variation*195.);
  float waste=smoothstep(828.,1009.,height+36.*veins);
  float sheer=smoothstep(.105,.31,slope+high*.074+(veins-.5)*.197);
  float rock=rockOnly?1.:max(sheer*smoothstep(2.,12.,height),.39*high);
  // The averaged normal is continuous across a fold. The actual tangent
  // plane can be almost edge-on to that projection. Transfer weight to
  // the other two planes only where a projected texel would be stretched.
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  vec3 polygon=cross(dx,dy);
  polygon*=inversesqrt(max(1.e-28,dot(polygon,polygon)));
  vec3 plane=abs(polygon);
  vec3 facing=abs(n);
  vec3 w=pow(facing+.089*plane,vec3(3.54))*smoothstep(vec3(.039),vec3(.445),plane);
  w/=max(.00001,dot(w,vec3(1.)));
  vec3 earthGradient=vec3(0.);
  vec3 base=vec3(0.);
#ifndef MT_ROCK_ONLY
  base=agriculture(pos,dist,variation,riverLip,earthGradient);
#endif

  float alpine=smoothstep(17.,166.,height)*(1.-smoothstep(452.,1300.,height));
  alpine*=1.-smoothstep(320.,1770.,ground.x);
  // Pine litter covers the shattered ground on the lower spurs.
  // A windward slope carries more loose stone than a wooded hollow.
  float northern=smoothstep(1870.,3140.,-ground.y)*(1.-smoothstep(-834.,-244.,ground.x));
  float woodland=northern*(1.-smoothstep(526.,913.,height));
  // Share two world-space derivatives between all projections. The
  // dipping bed keeps the full gradient of its regional deformation.
  // Smaller irregularities in the strata move the sample within that bed.
  vec3 fold=pos;
  fold.y+=dot(ground,vec2(.163,-.12))+variation*31.+veins*3.1;
  fold.xz+=vec2(17.,-13.)*(undulation(vec2(height,ground.y)/114.)-.5);
  vec3 foldX=dFdx(fold),foldY=dFdy(fold);
  vec2 line=vec2(pos.z*.68-pos.x*.72,.21*pos.x+.53*pos.z+height);
  float jointScale=1.-smoothstep(2.,7.,length(fwidth(line)));
  vec2 veinsVariation=vec2(veins,variation);
  vec2 vX=dFdx(veinsVariation),vY=dFdy(veinsVariation);
  // On the plain, all eight stone and scree layers have zero
  // weight. Skip their triplanar colour and normal lookups together.
  vec3 albedo=base*woodLight;
  vec3 delta=earthGradient;
  float snow=0.;
  if(rock>0.||alpine>0.||waste>0.||woodland>0.){
    float nearKeel=1.-smoothstep(275.,685.,length(ground));
    const vec3 strata=vec3(115.,123.,121.),shelf=vec3(38.,34.,41.);
    RockUV bed=RockUV(fold/strata,foldX/strata,foldY/strata);
    RockUV fracture=RockUV((fold+vec3(49.,88.,17.))/shelf,foldX/shelf,foldY/shelf);
    vec3 closeUp=wornBed(pos);
    closeUp.xz+=.187*vec2(undulation(pos.zy/9.1),undulation(pos.xy/5.2));
    RockUV grainUV=RockUV(closeUp,wornBed(dx),wornBed(dy));
    RockUV chipUV=RockUV(crossGrain(pos),crossGrain(dx),crossGrain(dy));
    float abut=undulation(line/vec2(12.3,3.78)+.54*veins);
    RockUV mossUV=RockUV(pos*.065+vec3(.06)*abut,dx*.065,dy*.065);
    vec3 cliffs=triplanar(cragMap,bed,w);
    vec3 chips=triplanar(shelfMap,fracture,w);
    vec3 closeGrain=triplanar(shelfMap,grainUV,w);
    float gray=dot(cliffs,vec3(.3,.57,.13));
    float detail=smoothstep(.11,.37,chips.g);
    float vein=undulation(vec2(fold.y*.107,(fold.z-fold.x)/206.));
    float groove=smoothstep(.1,.51,gray+.1*vein);
    vec3 rockTone=mix(vec3(.078,.081,.089),vec3(.39,.38,.35),groove);
    float breakup=variation*.52+veins*.31+vein*.17;
    rockTone*=mix(.57,1.18,breakup)*mix(.63,1.2,detail);
    // Vertical wet fissures, bands of oxidised stone under broken shelves
    // and cooler grey in shadow. Read the discontinuities in the actual rock.
    float score=undulation(vec2(.059*(fold.x+fold.z)+.0009*height,.009*height));
    float damp=clamp(channel*(.65+.46*score)-1.15*crown,0.,1.);
    vec3 seam=mix(vec3(.84,.88,.95),vec3(1.18,1.028,.904),smoothstep(.27,.75,score));
    rockTone*=seam*(1.+.74*crown)*mix(vec3(1.),vec3(.43,.52,.61),damp);
    rockTone*=1.+.25*(chips-.26);
    // An inclined family of joints cuts the marble. Their broken edges
    // catch the light, with darker run-off directly below. Follow one
    // continuous seam across the keel, the lower bluff and the mountain.
    float split=undulation(line/vec2(71.,17.)+.57*score+.25*abut);
    float lode=.46*split+.21*vein+.33*abut;
    float fault=1.-smoothstep(.013,.085,abs(lode-.41));
    float scab=smoothstep(.18,.69,.39*variation+.33*split+.28*veins);
    vec3 shale=mix(vec3(.475,.553,.617),vec3(.808,.832,.841),scab);
    rockTone*=shale*mix(1.,.69+.48*abut+.24*split-fault*.26,jointScale);
    rockTone*=mix(vec3(1.),vec3(.985,1.027,1.032),nearKeel);
    rockTone*=mix(vec3(1.),.37+closeGrain*2.28,1.-smoothstep(160.,880.,dist));
    // Coarse dip and joints give way to cross-grained mineral inclusions
    // within a few metres. Project on the real face to avoid stretching.
    float outcrop=rock*(1.-smoothstep(12.,84.,dist));
    vec3 chipW=abs(vec3(.8*n.x-.6*n.z,n.y,.6*n.x+.8*n.z));
    chipW=pow(chipW,vec3(4.));chipW/=max(.0001,dot(chipW,vec3(1.)));
    vec3 quartz=triplanar(cragMap,chipUV,chipW);
    rockTone*=mix(vec3(1.),clamp(.33+quartz*2.57,.51,1.86),outcrop);
    vec2 rubbleUV=ground/24.+.6*veins,flintUV=ground/3.62+.123*veins;
    vec2 rubbleDX=dx.xz/24.+.6*vX.x,rubbleDY=dy.xz/24.+.6*vY.x;
    vec2 flintDX=dx.xz/3.62+.123*vX.x,flintDY=dy.xz/3.62+.123*vY.x;
    vec2 debrisUV=ground/20.+veinsVariation*1.69+.69*undulation(ground/22.);
    vec2 debrisDX=dx.xz/20.+vX*1.69,debrisDY=dy.xz/20.+vY*1.69;
    vec3 rubble=textureGrad(screeMap,rubbleUV,rubbleDX,rubbleDY).rgb;
    // Filter small repeated ridges once the scree no longer resolves.
    vec2 loose=textureGrad(screeNormal,debrisUV,debrisDX,debrisDY).xy*2.-1.;
    loose*=1.-smoothstep(.34,1.1,length(abs(debrisDX)+abs(debrisDY)));
    float groveFloor=woodland*max(northWood,.84*smoothstep(.073,.19,slope));
    float rockFall=smoothstep(.203,.359,slope-.084*veins);
    alpine*=1.-.875*woodland*(1.-rockFall);
    if(!rockOnly){
      const vec2 warp=vec2(.33,.71);
      vec2 leafUV=fallen(ground)+warp*veinsVariation;
      vec2 leafDX=fallen(dx.xz)+warp*vX,leafDY=fallen(dy.xz)+warp*vY;
      vec3 deadwood=textureGrad(screeMap,leafUV,leafDX,leafDY).rgb;
      float herb=.42*veins+.37*variation+.105*undulation(ground/18.)+deadwood.r;
      vec3 scrubFloor=mix(vec3(.024,.049,.012),vec3(.165,.116,.047),smoothstep(.42,.82,herb));
      scrubFloor*=.66+1.88*deadwood+.7*rubble;
      base=mix(base,scrubFloor,woodland*(.37+.5*groveFloor));
      // Grey debris below cliffs and patches of dark scrub on sheltered ledges.
      float debris=alpine*smoothstep(.045,.15,slope+veins*.094);
      base=mix(base,vec3(.099,.112,.105)+.47*rubble,debris);
      earthGradient+=vec3(loose.x,0.,loose.y)*debris*.68;
      float scrub=smoothstep(.38,.65,variation*.57+veins*.23+rubble.g);
      base*=mix(vec3(1.),vec3(.23,.36,.21),scrub*alpine);
    }
    // Below the snows the high field consists of loose shattered stone.
    // Resolve individual fragments near the eye, leaving pale fans far away.
    vec3 gravel=textureGrad(screeMap,flintUV,flintDX,flintDY).rgb;
    vec3 drift=(.08+gravel*1.44)*(.31+1.36*rubble)*vec3(.92,.915,.969);
    float talus=max(waste,alpine*max(channel*.85,(1.-smoothstep(.08,.18,abs(slope-.14)))*.6));
    base=mix(base,drift,talus*.97);
    earthGradient+=vec3(loose.x,0.,loose.y)*.51*waste;
    // Thin moss and yellow lichen on frost-shattered, damp shelves. The
    // broad mask follows a water catchment. Individual islands follow
    // fissures in the high resolution photographs of the rock.
    float stain=smoothstep(.13,.57,max(.0,n.y)+.325*channel-.46*crown);
    float frost=smoothstep(84.,277.,height)*(1.-smoothstep(728.,1188.,height));
    vec3 cover=triplanar(screeMap,mossUV,w);
    float warmth=cover.r-.43*cover.b;
    float live=.49*stain+.82*warmth+.23*veins+.126*quartz.g+.13*closeGrain.b;
    float lichen=smoothstep(.694,.887,live)*frost;
    vec3 plants=mix(vec3(.071,.083,.037),vec3(.326,.224,.084),smoothstep(.052,.417,warmth));
    plants*=.39+1.23*rubble+.91*closeGrain;
    rockTone=mix(rockTone,plants,lichen*.744);
    albedo=mix(base,rockTone,rock)*woodLight;
    // A high, wind-packed cap above thin fans of old snow. Keep the
    // stony field at 1,034 m clear. Northern hollows and the bottoms of
    // couloirs retain snow longer than the warm exposed ribs beside them.
    if(height>1080.){
      vec2 run=vec2(.708*pos.z-.714*pos.x,height);
      float tongue=undulation(run/vec2(37.,158.)+.49*veins+.236*score);
      float rake=undulation(run/vec2(9.7,46.)+.43*tongue+.31*vein);
      float pack=smoothstep(1590.,2030.,height+73.*variation);
      float melt=height+131.*(veins-.5)+188.*(variation-.5)+207.*damp
        +128.*(tongue-.5)+62.*(rake-.5)-78.*n.z-94.*crown;
      float edgeNoise=dot(.45*chips+.55*closeGrain,vec3(.29,.59,.12));
      float deposit=n.y+.193*damp-.38*crown+.47*(edgeNoise-.24)
        +.171*(groove-.42)+.193*(rake-.5)+.228*(tongue-.5)+pack*.309;
      float crest=smoothstep(1080.,1144.,height)*smoothstep(1179.,1318.,melt);
      snow=crest*smoothstep(.255-.132*pack,.478-.108*pack,deposit);
      vec3 grain=mix(vec3(.668,.757,.81),vec3(.89,.938,.958),.64*pack+.36*detail);
      albedo=mix(albedo,grain*(.952+.136*rake),snow);
    }
    vec3 relief=gradient(cragNormal,bed,w)*.915+gradient(shelfNormal,fracture,w)*.652;
    relief+=gradient(shelfNormal,grainUV,w)*.78*(1.-smoothstep(110.,670.,dist));
    // Keep a little of the fine mineral surface on the middle-distance
    // faces. Limit the strength of the coarser facets in grazing light.
    relief*=1.-.28*smoothstep(.17,.94,length(relief));
    vec3 facets=gradient(cragNormal,chipUV,chipW);
    relief+=vec3(.8*facets.x+.6*facets.z,facets.y,.8*facets.z-.6*facets.x)*outcrop*.72;
    vec2 flint=textureGrad(screeNormal,flintUV,flintDX,flintDY).xy*2.-1.;
    earthGradient+=vec3(flint.x,0.,flint.y)*.92*waste;
    delta=mix(earthGradient,relief,rock);
  }
  float cloud=.58*undulation(ground/625.+2.2)+.24*variation+.18*veins;
  float shadow=mix(.557,1.09,smoothstep(.31,.62,cloud));
  float nearGround=(1.-smoothstep(75.,244.,dist))*(1.-smoothstep(8.,25.,height));
  albedo*=mix(shadow,.98,nearGround);
  delta-=n*dot(delta,n);
  newNormal=normalize(n+delta*mix(1.,.31,snow));
#ifndef MT_ROCK_ONLY
  float edge=min(ground.x+10500.,min(ground.y+21500.,13500.-ground.y));
  if(edge<4140.){
    float match=1.-smoothstep(580.,4140.,edge);
    match*=smoothstep(128.,674.,dist);
    vec3 hill=outerHills(ground,height,length(n.xz),grassMap,screeMap,dx.xz,dy.xz);
    albedo=mix(albedo,hill,match);
  }
  if(ground.x>30410.){
    float join=smoothstep(30410.,31910.,ground.x);
    albedo=mix(albedo,hillPasture(ground,height,grassMap,screeMap,dx.xz,dy.xz),join*(1.-rock));
  }
#endif
  return albedo;
}
`,{crossing:Ii,span:He}=ls.anduin,[hi,di]=He.runs.map((r,e)=>(e?1:-1)*(He.end-r*He.pitch)),Qa=(di-hi)/He.lost,Qe=r=>r.toFixed(6);[...Array.from({length:He.runs[0]},(r,e)=>(e+1)*He.pitch-He.end),...Array.from({length:He.lost-1},(r,e)=>hi+(e+1)*Qa),...Array.from({length:He.runs[1]},(r,e)=>di+e*He.pitch)];const Ll=`
const vec2 bridgeCentre=vec2(${Qe(Ii)},${Qe(Do(Ii))});
// Return distance across the pier, longitudinal extent and nose radius.
vec3 abutment(vec2 p){
  const float west=${Qe(hi)},east=${Qe(di)},gap=${Qe(Qa)},pitch=${Qe(He.pitch)};
  float x=p.x;
  if(x>west&&x<east){
    x=west+gap*floor((x-west)/gap+.5);
  }else{
    float end=x<=west?west:east;
    x=end+pitch*floor((x-end)/pitch+.5);
  }
  float r=${Qe(He.noseRadius)};
  float z=${Qe(He.halfBody)};
  // Some cutwaters were widened to carry roadside buildings.
  float bank=sign(x);
  float side=sign(p.y);
  float bay=floor((${Qe(He.end)}-abs(x))/pitch-.5);
  ${He.bases.map((r,e)=>`if(bay==${Qe(r)}&&mod(bank+side+${Qe(2*e)},6.)!=0.){r=4.84;z=11.06;}`).join(`
  `)}
  return vec3(p.x-x,z,r);
}
`,Rl=`// Analytic capillary and gravity waves in metres. Band-limit each slope
// against its projected footprint before adding the next shorter swell.
vec2 wave(vec2 pos,vec2 direction,float k,float rate,float magnitude,float phase){
  float t=dot(pos,direction)*k-rate*flowTime+phase;
  return direction*(magnitude*cos(t)*(1.-smoothstep(.93,3.7,fwidth(t))));
}
vec2 riverGradient(vec2 pos){
  vec2 drift=vec2(.18,1.)*flowTime;
  vec2 p=pos-drift;
  vec2 slope=wave(p,vec2(.93,.37),.28,1.6,.013,0.)
      +wave(p,vec2(-.21,.98),.79,2.72,.018,3.18)
      +wave(p,vec2(.76,.65),2.7,4.92,.031,2.27)
      +wave(p,vec2(-.43,.9),6.83,7.94,.032,4.86)
      +wave(p,vec2(.27,.96),18.7,13.26,.025,.37)
      +wave(p,vec2(-.82,.57),34.12,18.1,.021,1.96);
  // Long gusts interrupt coherent wavefronts even in an aerial view.
  vec2 gust=texture2D(normalMap,(p+drift*.52)/137.).xy-.5;
  vec2 chops=texture2D(normalMap,p*.083+gust*.13).xy+
             texture2D(normalMap,vec2(-p.y,p.x)*.26+flowTime*.13).xy-1.;
  return slope*(.73+.45*sin(p.x*.065+p.y*.23))+.43*chops+.17*gust;
}

// Keep the boiling water in the support's frame. Different phases and
// lengths for the two shear layers, with vorticity advected downstream.
float braidHash(vec2 cell){
  vec3 h=fract(cell.xyx*vec3(.1031,.1059,.0973));
  h+=dot(h,h.yzx+31.71);
  return fract((h.x+h.y)*h.z);
}
float braid(vec2 u){
  vec2 a=floor(u),s=fract(u);
  s*=s*(3.-2.*s);
  return mix(mix(braidHash(a),braidHash(a+vec2(1.,0.)),s.x),
             mix(braidHash(a+vec2(0.,1.)),braidHash(a+1.),s.x),s.y);
}
vec2 underBridge(vec2 pos,inout float foam){
  vec2 p=pos-bridgeCentre;
  if(abs(p.x)>192.||p.y< -22.||p.y>68.)return vec2(0.);
  vec3 axis=abutment(p);
  float x=axis.x;
  float width=axis.z;
  float y=p.y-axis.y;
  float train=max(0.,y);
  float along=p.y-flowTime*1.71;
  float phase=(p.x-x)*.593;
  vec2 uv=vec2(x+phase,along);
  vec2 flow=texture2D(normalMap,uv*vec2(.17,.076)).rg-.5;
  float wavelet=braid(uv*vec2(.39,.18))-.5;
  float side=sin(along*.55+phase+1.81*wavelet);
  vec2 eddy=vec2(wavelet,.37*side+braid(uv*.37+73.6)-.5);
  vec2 shear=uv+eddy.yx*.89+flow*.72;
  float whirl=braid(shear*vec2(1.71,.88));
  float chop=braid(shear*vec2(6.17,3.34));
  float distanceToNose=length(vec2(x,max(0.,abs(p.y)-axis.y)))-width;
  float bow=exp(-max(0.,distanceToNose+.54*eddy.x+.48*whirl-.31)*1.48);
  float wick=smoothstep(-2.,width+.63,y)*exp(-train*(.14+.036*cos(phase)));
  float bend=smoothstep(0.,5.,train);
  float d=abs(x+.86*eddy.y*bend)-width+1.02*bend+.82*wavelet+.79*whirl-.46;
  float branch=exp(-abs(d)*1.24/(.83+.094*train))*(1.-smoothstep(6.3,9.,abs(x)));
  float lee=wick*(.43*(1.-smoothstep(1.6,4.84,abs(x)))+.83*branch);
  float line=distanceToNose*7.-3.9*flowTime+1.89*eddy.x;
  float crests=.5+.5*cos(line)*(1.-smoothstep(.52,3.62,fwidth(line)));
  float head=1.-smoothstep(-axis.y-.04,-axis.y+3.,p.y);
  float spindrift=.52*whirl+.32*chop+.33*wavelet+.13+.97*flow.y;
  float foaminess=smoothstep(.49,.78,spindrift);
  float scum=bow*(.47+.53*head)*(.33+.73*crests)+lee*(.88+wavelet);
  float opacity=1.-smoothstep(291.,864.,length(vViewPosition));
  foam+=opacity*scum*(.024+.373*foaminess);
  vec2 n=normalize(vec2(x,min(-.001,p.y+axis.y)));
  return opacity*((bow*.61+lee*.76)*(flow+.23*eddy+vec2(whirl,chop)*.31-.155)
               +.16*bow*head*crests*n);
}

vec2 returningDrop(vec2 delta,float tip,float shift,float period){
  float r=max(.0001,length(delta));
  float t=mod(flowTime+shift-sqrt(tip/4.905),period);
  float width=r-t*.73;
  float strength=(1.-smoothstep(.013,.149,abs(width)))*exp(-3.61*t);
  return (delta/r)*cos(65.*width)*strength*.141*(1.-smoothstep(.027,.083,fwidth(r)));
}

vec2 basinGradient(vec3 point,out float splash){
  // The pail drains slowly into the third-circle well. Quiet water
  // retains a much sharper image of the coping than the two fountains.
  if(abs(point.y-71.97)<.04||point.x>1000.){
    bool well=point.x<1000.;
    vec2 d=point.xz-(well?vec2(162.79095,121.205):vec2(1111.,-16.8));
    splash=0.;
    vec2 wind=wave(d,vec2(.67,.742),21.37,3.2,.007,0.);
    if(well)return wind+.326*returningDrop(d,.503,.091,2.713);
    return wind+wave(d,vec2(.95,-.312),12.32,3.87,.012,1.29);
  }
  bool upper=point.y>100.;
  vec2 p=point.xz-(upper?vec2(42.,0.):vec2(281.,-5.3));
  float count=upper?16.:6.;
  float theta=atan(p.y,p.x);
  float angle=floor(theta*count*.15915494+.5);
  vec2 noise=texture2D(normalMap,p*.83+flowTime*vec2(.036,-.16)).rg-.5;
  float height=upper?213.98:.916;
  float level=1.-smoothstep(.02,.38,abs(point.y-height));
  vec2 wake=vec2(0.);
  splash=0.;
  // Waves from adjacent spouts overlap. Vary the launch phase using
  // the direction, continuous on both sides of the azimuth seam.
  for(int j=-1;j<=1;j++){
    float a=(angle+float(j))*6.2831853/count;
    vec2 axis=vec2(cos(a),sin(a));
    float seed=sin(a*5.+.83)*.56+cos(a*4.+1.3)*.24+axis.y*.156;
    vec2 impact=(upper?1.96+.08*sin(a*3.):1.15)*axis;
    vec2 d=p-impact+.071*noise;
    float r=length(d);
    float phase=r*(37.+seed*8.)-flowTime*(18.13+2.76*seed)+seed*13.7;
    float echo=sin(24.53*r-14.681*flowTime+4.26*axis.x);
    float strength=level*exp(-r*2.769)*(1.-smoothstep(.85,1.34,r));
    float launch=.61+.235*sin(seed*13.+flowTime*4.3)+.129*echo;
    float slope=(.093*cos(phase)+.046*echo)*launch;
    wake+=d/max(.001,r)*strength*slope*(1.-smoothstep(2.3,5.,fwidth(phase)));
    splash+=strength*exp(-4.1*r)*smoothstep(.28,.77,noise.x*1.941+.452+.335*sin(phase*3.8));
  }
  if(upper&&abs(point.y-213.98)<.04){
    wake+=returningDrop(p-vec2(-.8,1.38),2.36,.604,1.817);
    wake+=returningDrop(p-vec2(-.34,-1.74),2.29,1.239,2.224);
  }
  return wake+.19*noise+wave(p,vec2(.71,.7),11.,4.12,.021,1.23);
}
`;function _l(r){const e=r.geometry,t=e.userData.drawCells,s=e.index;if(!Array.isArray(t)||t.length<2||!s||r instanceof ze||e.groups.length||Array.isArray(r.material)||t.at(-1)!==s.count||!t.every((l,n)=>Number.isInteger(l)&&!(l%3)&&l>(n?t[n-1]:0)))return;const o=new F,i=e.getAttribute("position");let a=0;for(const l of t){const n=new je;for(const d of Object.keys(e.attributes))n.setAttribute(d,e.getAttribute(d));const c=s.array.subarray(a,l);n.setIndex(new gt(c,1));const h=new yt;for(let d=0;d<c.length;d++)h.expandByPoint(o.fromBufferAttribute(i,c[d]));if(n.boundingBox=h,n.boundingSphere=h.getBoundingSphere(new ct),a===0)r.geometry=n;else{const d=new ke(n,r.material);d.name=r.name+" · "+a,d.layers.mask=r.layers.mask,d.renderOrder=r.renderOrder,d.castShadow=r.castShadow,d.receiveShadow=r.receiveShadow,r.add(d)}a=l}}const Cl=17,jl=4096,Fl=32,Nl=205,Ol=24500,Il={thresholds:128,views:128,roughness:32},Hl={columns:Cl,rows:jl,bearings:Fl,halfSpan:Nl,range:Ol,facet:Il},{columns:Uo,rows:Co,bearings:Go,halfSpan:Ul,range:Gl,facet:Yt}=Hl,Hi=Uo*Go+Yt.thresholds,[,,ys,Ui]=ls.bounds,Za=`
uniform sampler2D riverLight;
vec3 obstruction(vec3 point,vec2 bearing,float side){
  float i=clamp(.5+.5*side/${Ul}.,0.,1.)*${Uo-1}.+.5;
  float t=clamp((point.z-(${ys}.))/${Ui-ys}.,.5/${Co}.,1.-.5/${Co}.);
  float angle=(.5+atan(bearing.y,bearing.x)*.159154943)*${Go}.;
  vec2 a=mod(floor(angle)+vec2(0.,1.),${Go}.);
  vec2 u=(a*${Uo}.+i)/${Hi}.;
  vec3 r=textureLod(riverLight,vec2(u.x,t),0.).rgb;
  vec3 s=textureLod(riverLight,vec2(u.y,t),0.).rgb;
  vec3 bank=mix(r*r,s*s,fract(angle))*vec3(1.,1.,${Gl}.);
  float edge=max(${ys}.-point.z,point.z-${Ui}.);
  return mix(bank,vec3(.018,.046,7736.),smoothstep(84.,2640.,edge));
}
// Remaining energy, its first vertical moment and the complete Fresnel
// response. Nearest samples in the atlas are square-root encoded.
vec3 aboveBank(float slope,float view,float state){
  float offset=max(0.,slope);
  float angle=offset*inversesqrt(1.+offset*offset);
  float s=sqrt(angle)*${Yt.thresholds-1}.+${Uo*Go}.+.5;
  float t=sqrt(clamp(view,0.,1.))*${Yt.views-1}.+.5;
  float q=clamp(state,0.,1.)*${Yt.roughness-1}.;
  vec2 rows=t+min(vec2(${Yt.roughness-1}.),floor(q)+vec2(0.,1.))*${Yt.views}.;
  vec2 uv=vec2(s,rows.x)/vec2(${Hi}.,${Co}.);
  vec3 a=textureLod(riverLight,uv,0.).rgb;
  vec3 b=textureLod(riverLight,vec2(uv.x,rows.y/${Co}.),0.).rgb;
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
`;function Vl(r){if(r.hasAttribute("crownPoint"))return;r.boundingBox||r.computeBoundingBox();const{min:e,max:t}=r.boundingBox,s=r.getAttribute("position"),o=new Int8Array(s.count*3);for(let i=0;i<s.count;i++)for(let a=0;a<3;a++){const l=e.getComponent(a),n=t.getComponent(a),c=(s.getComponent(i,a)-l)/Math.max(.001,n-l);o[i*3+a]=Math.round(127*Math.min(1,Math.max(-1,2*c-1)))}r.setAttribute("crownPoint",new Zn(o,3,!0))}const ql=`
  vec3 canLocal=crownPoint;
  #ifdef USE_INSTANCING
    canLocal=mat3(instanceMatrix)*canLocal/max(.013,length(instanceMatrix[1].xyz));
  #endif
  mtCrown=mat3(modelMatrix)*canLocal;
`,$l=`
  // Filter the multiple overlapping cutouts, rather than accepting
  // every distant mip texel as soon as it is 22 percent opaque.
  float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float trial=fract(grain+canopyPhase+mtTreeSeed+dot(mtCrown,vec3(.44,.71,.88)));
  float threshold=mix(.116,.657,trial);
  if(diffuseColor.a<threshold)discard;
`,Bl=`
  // The face normal of a slice carries no information about whether a
  // particular bough is exposed. Use a bent normal for the crown plus
  // clusters of sprays, filtering detail below a single fragment.
  vec3 d=mtPoint*vec3(3.137,3.241,3.541);
  vec3 q=cos(d+d.zxy*.66)*cos(1.629*d.yzx-d*.346);
  float focus=1.-smoothstep(.24,1.12,length(fwidth(mtPoint)));
  vec3 cluster=mtCrown+vec3(0.,.417,0.)+q*(.057+.481*focus);
  vec3 canopyNormal=normalize(cluster+vec3(.0001));
  vec3 crownLight=mat3(viewMatrix)*canopyNormal;
  normal=normalize(.189*normal+.73*crownLight+mat3(viewMatrix)*vec3(0.,.58,0.));
  float aperture=smoothstep(-.66,1.13,dot(mtCrown,sunDirection)+mtCrown.y*.494);
  float whorl=dot(q,vec3(.36,.59,.35))*focus;
  float canopyLight=(.59+.541*aperture+.294*whorl);
`,Wl=`
varying vec2 linenUV;
varying vec3 foldNormal;
varying float foldLight;
vec3 drape(vec2 st,float phase){
  float u=st.x,v=st.y;
  float mainWave=sin(11.*u-.6*v-phase)*u;
  float ripple=cos(28.*u+3.*v-2.17*phase)*u;
  float bend=u*(sin(1.85*u-.53*phase)-sin(1.85*u));
  float gather=.050*(sin(19.*u+4.1*v-1.4*phase)-sin(19.*u+4.1*v))*u*(1.04-.4*v);
  return vec3((5.2-.34*v)*u-.092*u*(1.-cos(phase)),
    -2.57*v-.58*u-.27*sin(3.14159265*u)+.14*mainWave,
    .84*u+.51*mainWave+.041*ripple+.239*bend+gather);
}
`,Kl=`
linenUV=uv;
vec3 displacement=vec3(.23*sway,.32*sway,sway);
foldNormal=vec3(0.);
foldLight=1.;
if(q.y>300.){
  float phase=3.12*time+.41*sin(.83*time);
  vec2 stepUV=vec2(.006,0.);
  vec3 du=drape(uv+stepUV,phase)-drape(uv-stepUV,phase);
  vec3 dv=drape(uv+stepUV.yx,phase)-drape(uv-stepUV.yx,phase);
  foldNormal=normalize(cross(du,dv));
  vec3 p=drape(uv,phase);
  displacement=p-drape(uv,0.);
  // The whole standard sits above the last opaque caster. Its resting
  // shadow map cannot describe today's wind. Trace the rising sun ray
  // through the instantaneous sheet in material coordinates instead.
  float side=sign(dot(foldNormal,sunDirection)*foldNormal.z);
  float width=5.2-.092*(1.-cos(phase));
  for(int k=1;k<=15;k++){
    float path=float(k)*.235;
    vec3 ray=p+sunDirection*path;
    if(ray.y>.20||ray.x<0.||ray.x>width)break;
    float u=ray.x/(width-.34*uv.y);
    float v=(-ray.y-.58*u-.27*sin(3.14159265*u)+.14*sin(11.*u-.6*uv.y-phase)*u)/2.57;
    u=ray.x/(width-.34*v);
    if(u>1.||v<0.||v>1.)continue;
    float delta=(ray.z-drape(vec2(u,v),phase).z)*side;
    foldLight=min(foldLight,.46+.54*smoothstep(-.091,.032,delta));
  }
}
mvPosition.xyz+=mat3(viewMatrix)*displacement;
`;function Yl(r){r.vertexShader=`uniform vec3 sunDirection;
`+Wl+r.vertexShader,r.fragmentShader=`varying vec2 linenUV; varying vec3 foldNormal; varying float foldLight;
`+r.fragmentShader.replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
      bool summit=mtPoint.y>300.;
      if(summit){
        // Follow the moving cloth on both sides of the folds.
        vec3 fold=normalize(mat3(viewMatrix)*foldNormal);
        normal=dot(fold,vViewPosition)<0.?-fold:fold;
        nonPerturbedNormal=normal;
      }
    `).replace("directLight.color=mtSunColor*mtShadow;",`
        if(summit)mtShadow=foldLight*sunThroughCloud(mtPoint,sunDirection);
        directLight.color=mtSunColor*mtShadow;`).replace("#include <opaque_fragment>",`
      vec3 sunView=mat3(viewMatrix)*sunDirection;
      float backLight=max(0.,-dot(normal,sunView));
      vec3 sight=normalize(vViewPosition);
      float rim=pow(1.-clamp(dot(normal,sight),0.,1.),3.);
      float forwardLobe=pow(max(0.,-dot(sight,sunView)),6.);
      vec2 cm=min(linenUV,1.-linenUV)*vec2(520.,257.);
      vec2 footprint=max(fwidth(cm),vec2(.1));
      vec2 welt=1.-smoothstep(vec2(2.1),vec2(2.7)+footprint,cm);
      welt*=1.-smoothstep(vec2(3.),vec2(10.),footprint);
      float hem=max(welt.x,welt.y);
      float thread=dot(cos(linenUV*vec2(5700.,3800.))*
        (1.-smoothstep(vec2(.64),vec2(3.14),fwidth(linenUV)*vec2(5700.,3800.))),vec2(.075,.068));
      // Nothing rises above this mast. The back face of the highest
      // cloth sees the same cloud attenuation as its front. A folded
      // hem transmits less light than one layer of plain woven silk.
      float self=mtShadow;
      float transmitted=(.095+.93*backLight+.23*forwardLobe)*self*(1.-.36*dusk);
      float linen=summit?.987:.51;
      vec2 weave=linenUV*vec2(486.12,313.16);
      float warp=dot(cos(weave+1.3*cos(weave.yx*.126))*(1.-smoothstep(vec2(.37),vec2(2.8),fwidth(weave))),vec2(.024,.016));
      outgoingLight*=1.+thread+warp-.074*hem;
      outgoingLight+=diffuseColor.rgb*linen*(.149*horizon+.173*rim*fillTint+
        sunTint*transmitted*(1.-.48*hem));
      #include <opaque_fragment>`)}const Xl=`// 27 plain courses and the cap at the top of the 2k survey. The ridge is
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
`,Ql=`
vec3 upNormal=inverseTransformDirection(transformedNormal,viewMatrix);
vec3 across=cross(vec3(0.,1.,0.),upNormal);
if(dot(across,across)<.00001)across=vec3(1.,0.,0.);
else across=normalize(across);
vec3 uphill=normalize(cross(upNormal,across));
vec2 roofPlane=vec2(dot(worldPoint,across),dot(worldPoint,uphill));
vMapUv=roofPlane/3.51;
vNormalMapUv=vMapUv;
vRoughnessMapUv=vMapUv;
`;function Zl(r){r.vertexShader=r.vertexShader.replace("#include <shadowmap_vertex>",Ql+`
$&`),r.fragmentShader=r.fragmentShader.replace("#include <map_fragment>",Xl).replace("#include <roughnessmap_fragment>",`
      float roughnessFactor=clamp(roughness*slateSample.g*(.81-.139*burnish+.178*patchTone+.055*lichen-.102*flow),.39,.96);`).replace("#include <normal_fragment_maps>",`
      normal=normalize(tbn*slateNormal);`)}const Jl=`// Eleven irregular courses in white_sandstone_blocks_02. The numbers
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
`,e0=`
  vec3 stoneNormal=objectNormal;
  #ifdef USE_INSTANCING
    stoneNormal=mat3(instanceMatrix)*stoneNormal;
  #endif
  stoneNormal=normalize(mat3(modelMatrix)*stoneNormal);
  mtWall=floor(dot(worldPoint,stoneNormal)*1.73+.619)
        +floor(dot(stoneNormal,vec3(81.,47.,29.))+.317)*73.;
`,t0=wa.aomap_fragment.replace("texture2D( aoMap, vAoMapUv ).r","cavity");function o0(r){r.vertexShader=`flat out float mtWall;
`+r.vertexShader.replace("#include <shadowmap_vertex>",e0+`
$&`),r.fragmentShader=`flat in float mtWall;
`+r.fragmentShader.replace("#include <map_fragment>",Jl).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness*polish.g;").replace("#include <normal_fragment_maps>",`
      chiselN.xy*=normalScale;
      normal=normalize(tbn*chiselN);`).replace("#include <aomap_fragment>",t0)}const s0=[255,252,251,249,246,244,235,234,226,224,220,211,209,192,188,185,165,155,141,140,135,104,96,56,41,40,22],i0=[0,9,3,6,12,1,2,4,8],Wt={wash:s0,masks:i0},a0=`// Each face corner carries the membership of its original edges. A
// component rises to 1 at the edge. The magnitude of its surface gradient
// converts a difference in membership to a distance along the face in
// metres, including on an instanced mesh with a non-uniform scale.
{
  vec4 dx=dFdx(mtEdges),dy=dFdy(mtEdges);
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
  float footprint=abs(vViewPosition.z)*eyeTexel;
  if(footprint<edgeWidth*2.7&&any(greaterThan(mtEdges,vec4(.001)))){
    vec3 a=cross(py,nonPerturbedNormal);
    vec3 b=cross(nonPerturbedNormal,px);
    float det=dot(px,a);
    vec4 square=dot(a,a)*dx*dx+2.*dot(a,b)*dx*dy+dot(b,b)*dy*dy;
    vec4 inv=inversesqrt(max(vec4(1.e-32),square));
    vec4 gap=(1.-clamp(mtEdges,0.,1.))*(abs(det)*inv);
    // Flat components have no gradient. Fade at the opposite side of
    // very narrow fillets rather than folding a whole face over.
    vec4 usable=smoothstep(vec4(.001),vec4(.152),mtEdges)*step(vec4(1.e-29),square);
    vec4 influence=max(vec4(0.),1.-gap/edgeWidth)*usable;
    float bend=max(max(influence.x,influence.y),max(influence.z,influence.w));
    if(bend>.001){
      float facing=dot(nonPerturbedNormal,normalize(vViewPosition));
      bend*=1.-smoothstep(edgeWidth*.61,edgeWidth*2.7,footprint/max(.132,facing));
      vec3 outward=a*dot(dx,influence*inv)+b*dot(dy,influence*inv);
      float slope=.707107*bend;
      float tilt=sign(det)*slope*inversesqrt(1.-slope*slope);
      normal=normalize(normal+outward*(tilt*inversesqrt(max(1.e-26,dot(outward,outward)))));
      roughnessFactor*=1.-.137*bend;
    }
  }
}
`,n0={stone:.031,trim:.018,wood:.0068,metal:.0039};function r0(r,e){const t=n0[e];if(!t)return;const s=Wt.masks.length,o=s*Wt.wash.length;r.vertexShader=`varying vec4 mtEdges;
`+r.vertexShader.replace("#include <color_vertex>",`#include <color_vertex>
    mtEdges=vec4(0.);
    #ifdef USE_COLOR_ALPHA
      const int coat[${Wt.wash.length}]=int[${Wt.wash.length}](${Wt.wash.join(",")});
      const int edge[${s}]=int[${s}](${Wt.masks.join(",")});
      int code=255-int(floor(color.a*255.+.5));
      int level=code>=${o}?code-${o}:code/${s};
      int mask=code>=${o}?5:edge[code%${s}];
      vColor.a=float(coat[level])/255.;
      mtEdges=vec4(min(ivec4(1),ivec4(mask)&ivec4(1,2,4,8)));
    #endif
  `),r.fragmentShader=`varying vec4 mtEdges;
uniform float eyeTexel;
const float edgeWidth=${t};
`+r.fragmentShader.replace("#include <lights_physical_fragment>",a0+`
$&`)}const l0=`// Millimetre fissures appear on both the bed and loose stone. Project a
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
`,Ja=`// Rest-space coordinates keep fibres attached to moving sleeves. A bolt
// spans 271 mm in the scan. A larger repeat models coarser homespun cloth.
// Channels hold undyed luminance / occlusion, roughness and displacement.
uniform sampler2D flax;
vec3 linenSample(vec3 p, vec3 axis, float repeatSize){
  vec3 w=axis*axis;
  w=w*w;
  w/=max(.001,w.x+w.y+w.z);
  vec3 q=p/repeatSize;
  vec3 thread=texture2D(flax,q.zy).rgb*w.x+texture2D(flax,q.xz).rgb*w.y+texture2D(flax,q.xy).rgb*w.z;
  // Variations in dye gather across many rows of stitches.
  vec2 warp=p.xy+p.z*vec2(.71,-.37);
  vec3 wash=texture2D(flax,warp*.694).rgb;
  float near=1.-smoothstep(.005,.02,length(fwidth(p)));
  float albedo=1.+(thread.r-.498)*1.33+(wash.r-.498)*.72*near;
  return vec3(clamp(albedo,.43,1.47),thread.g,(thread.b+.25*wash.b)*.00066*near);
}

// Differentiate the relief in metres in the actual tangent plane. Use the
// displaced actor's view-space position so the normal follows the pose.
vec3 linenBump(vec3 eye,vec3 n,float height){
  vec3 u=dFdx(eye),v=dFdy(eye);
  vec3 a=cross(v,n),b=cross(n,u);
  float det=dot(u,a);
  vec3 tilt=sign(det)*(a*dFdx(height)+b*dFdy(height))/max(1e-11,abs(det));
  return normalize(n-tilt*min(1.,.296/max(length(tilt),.001)));
}
`,c0=`// How much sky can this piece of masonry see? Read roofs and parapets
// from the vertical projection. Jitter the horizon queries in the same
// sequence as the eye. This sees into streets hidden from the camera.
uniform highp sampler2D roofDepth;
uniform float skyPhase;
float openSky(vec3 p,vec3 n) {
  if(skyPhase<0.||max(abs(p.x),abs(p.z))>354.)return 1.;
  vec2 axis=n.xz;
  p+=n*.32;
  float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+skyPhase);
  float angle=6.2831853*rot;
  vec2 d=vec2(cos(angle),sin(angle));
  float sum=0., total=.45;
  for(int j=0;j<10;j++){
    float radius=mix(1.14,23.,pow((float(j)+.4)/10.,1.58));
    // A vertical surface receives the sky only through its outer half-space.
    vec2 offset=normalize(d+.71*axis);
    vec2 st=(p.xz+offset*radius)*vec2(1.,-1.)/768.+.5;
    float q=shadowRange(texture2D(roofDepth,st).r);
    float dy=max(0.,399.-q*480.-p.y-.31);
    float w=clamp(1.-length(axis)+1.9*dot(offset,axis),0.,1.);
    float s=dy/max(.01,sqrt(dy*dy+radius*radius));
    sum+=w*s*(.65+.35*s)*(1.-.34*smoothstep(9.,23.,radius));
    total+=w;
    d=mat2(-.7373689,.6754903,-.6754903,-.7373689)*d;
  }
  return clamp(1.-1.14*sum/total,.17,1.);
}

// In the 8 x 8 atlas each tile is a horizontal slice, following the
// slope of the hill. Undo the sliding window from scripts/city-light.
uniform sampler2D cityTransfer;
vec3 streetLayer(vec2 uv,float j) {
  vec2 tile=vec2(mod(j,8.),floor(j/8.));
  return texture2D(cityTransfer,(tile+uv)*.125).rgb;
}
vec3 streetLight(vec3 p,vec3 n,vec3 ambient,float sky,float sunset,float azimuth) {
  if(skyPhase<0.||dot(p.xz,p.xz)>335.*335.)return ambient;
  vec3 air=p+n*1.87;
  float radius=length(air.xz);
  float hill=clamp((244.-radius)*1.1,0.,174.);
  float layer=(air.y-hill+6.3)/2.1-.5;
  float valid=smoothstep(-.5,2.,layer)*(1.-smoothstep(59.,63.,layer));
  valid*=1.-smoothstep(315.,335.,radius);
  vec2 uv=clamp(air.xz/672.+.5,.5/320.,319.5/320.);
  float j=clamp(layer,0.,62.99);
  vec3 fields=mix(streetLayer(uv,floor(j)),streetLayer(uv,floor(j)+1.),fract(j));
  float exposure=sunset>.5?fields.b:azimuth>0.?fields.r:fields.g;
  // Skylight is blue, light returned by sunlit limestone is warmer.
  // Keep the fine-scale horizon test for joints and contact shadows.
  float cool=min(exposure,.56*sky);
  float warm=max(0.,exposure-cool);
  vec3 stone=mix(vec3(1.35,1.08,.83),vec3(1.56,1.02,.6),sunset);
  vec3 transfer=vec3(.14,.121,.112)+cool*vec3(1.,1.07,1.15)+warm*stone;
  return mix(ambient,transfer,.65*valid);
}
`,h0=`// Camera-relative high-resolution shadows blend into the persistent city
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
`,d0=`// Four volumes, one texture. Keep every sample at least half a texel
// inside its slice, so the neighbouring storey never bleeds in.
uniform sampler2D hallTransfer;
vec3 roomLayer(vec2 uv,float j,float columns,vec2 size,float top){
  vec2 tile=vec2(mod(j,columns),floor(j/columns));
  vec2 pixel=vec2(0.,top)+tile*size+clamp(uv,vec2(.5),size-.5);
  return texture2D(hallTransfer,pixel/vec2(1728.,2460.)).rgb;
}
float availableLight(vec3 cell,vec2 extent,float layers,float cols,float top){
  float y=clamp(cell.y-.5,0.,layers-1.01);
  vec3 value=mix(roomLayer(cell.xz,floor(y),cols,extent,top),
                 roomLayer(cell.xz,floor(y)+1.,cols,extent,top),fract(y));
  // RGB contains square-root encoded morning, daylight and evening.
  return dusk>.5?value.b:sunDirection.x>0.?value.r:value.g;
}
float bouncedDaylight(vec3 p,vec3 n){
  if(p.x< -41.9||p.x>2.34||p.y<214.04||p.y>234.78||abs(p.z)>17.14||
     (p.x> -7.28&&abs(p.z)>2.93))return -1.;
  vec3 cell=(p+.446*n-vec3(-44.,212.,-18.))*3.;
  return .134+1.44*availableLight(cell,vec2(144.,108.),84.,12.,0.);
}
vec3 upperChamber(vec3 p,vec3 n,vec3 ambient){
  if(p.y<290.14||p.y>297.17||abs(p.x+11.)>2.3||abs(p.z)>2.3)return ambient;
  vec2 delta=p.xz-vec2(-11.,0.);
  vec2 pair=abs(delta);
  float side=max(dot(pair,vec2(.92387953,.38268343)),dot(pair,vec2(.38268343,.92387953)));
  float inside=1.-smoothstep(1.84,2.16,side);
  vec3 cell=(p+.116*n-vec3(-14.,289.4,-3.))*12.;
  float energy=availableLight(cell,vec2(72.),108.,24.,2100.);
  float sky=0.;
  vec2 axis=vec2(.92387953,.38268343);
  for(int i=0;i<8;i++){
    vec2 xz=2.156*axis-delta;
    vec3 d=vec3(xz.x,292.95-p.y,xz.y);
    float dist=dot(d,d)+.871;
    sky+=max(0.,dot(n,d))*max(0.,dot(axis,xz))/(dist*dist);
    axis=mat2(.70710678,.70710678,-.70710678,.70710678)*axis;
  }
  vec3 fill=(.106+energy*2.29)*vec3(1.115,1.06,.95);
  return mix(ambient,fill+vec3(.91,1.16,1.44)*min(.87,sky*.676),inside);
}
vec3 eastWard(vec3 p,vec3 n,vec3 ambient){
  if(p.x<30.6||p.x>39.1||p.z<84.02||p.z>94.65||p.y<192.395||p.y>196.89)return ambient;
  // Local X runs down the street to the east, +Z out onto the loggia.
  const vec2 tangent=vec2(.96220865,-.27231326);
  const vec2 outward=vec2(.27231326,.96220865);
  vec2 d=p.xz-vec2(25.97868,91.79471);
  vec2 here=vec2(dot(d,tangent),dot(d,outward));
  if(here.x<6.87||here.x>12.||abs(here.y)>4.49)return ambient;
  float inside=(1.-smoothstep(11.52,12.,here.x))*(1.-smoothstep(4.085,4.5,abs(here.y)));
  vec3 cell=(p+.175*n-vec3(29.,191.,83.))*8.;
  float energy=availableLight(cell,vec2(96.),54.,18.,1812.);
  float pool=0.;
  for(int j=-1;j<=1;j+=2){
    vec2 delta=tangent*(11.8-here.x)+outward*(2.25*float(j)-here.y);
    vec3 light=vec3(delta.x,194.605-p.y,delta.y);
    float d2=dot(light,light)+2.19;
    pool+=max(0.,dot(light,n))*max(0.,11.8-here.x)/(d2*d2);
  }
  vec3 bounce=vec3(1.11,1.034,.906)*(.16+3.39*energy)
             +vec3(1.,1.13,1.32)*min(1.47,pool*9.6);
  return mix(ambient,bounce,inside);
}
vec3 northernRoom(vec3 p,vec3 n,vec3 ambient){
  if(p.x< -26.32||p.x> -4.26||p.z< -72.62||p.z> -59.45||
     p.y<213.57||p.y>228.057)return ambient;
  vec3 cell=(p+.239*n-vec3(-30.,212.,-73.5))*6.;
  float energy=availableLight(cell,vec2(168.,96.),108.,10.,756.);
  float edge=smoothstep(-72.62,-71.77,p.z)*(1.-smoothstep(-60.37,-59.45,p.z));
  // Recover the principal incoming direction on the upper storey.
  // Cosine and solid angle are small on the window wall, largest
  // on the reveals, the table top and the flags just below a light.
  float north=0.;
  for(int i=-1;i<=1;i++){
    vec3 delta=vec3(-18.7+3.*float(i),225.42,-72.24)-p;
    float d=dot(delta,delta)+1.53;
    north+=max(0.,dot(n,delta))*max(0.,-delta.z)/(d*d);
  }
  float chamber=smoothstep(222.32,222.58,p.y)*(1.-smoothstep(-65.61,-63.57,p.z));
  chamber*=smoothstep(-24.46,-23.35,p.x)*(1.-smoothstep(-14.12,-12.91,p.x));
  float gain=mix(2.74,4.12,chamber);
  float pool=clamp(north*7.5,0.,1.25)*chamber;
  vec3 silk=vec3(1.19,1.073,.951);
  vec3 bounce=silk*(.181+energy*gain)+vec3(1.,1.18,1.45)*pool;
  return mix(ambient,bounce,edge);
}
`,f0=`// A lamp index and 90 x 90 spherical depth map per emitter, generated
// by scripts/lanterns.mjs. All records and offsets count RGB texels.
uniform highp sampler2D lamplight;
uniform vec3 counterLamps[9];
uniform vec4 marketBounds;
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
  vec3 origin=vec3(336.,6.,336.);
  ivec3 cell=ivec3(floor((p+origin)/5.25));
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
    vec3 centre=vec3(lampBytes(rec)+lampBytes(rec+1)*256)/96.-origin;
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
`,p0=`// The covered stair and the issuing hatches under the Tower. Coordinates
// are the flame centres in undercroft.py. The open door admits blue light.
float lantern(vec3 delta,vec3 n) {
  float d=dot(delta,delta)+.29;
  return (.18+.82*max(0.,dot(n,delta)*inversesqrt(d)))/d;
}
vec3 vaultLight(vec3 p,vec3 n,vec3 lit,vec3 albedo){
  if(p.x<=-27.3||p.x>1.82||p.z>=4.4||p.z<=-22.37||
     p.y<204.16||p.y>216.82) return lit;
  float level=smoothstep(210.15,213.52,p.y);
  float stairs=1.-smoothstep(-7.13,-5.86,p.z);
  if(p.z< -6.85&&abs(p.x+8.75)>1.72)return lit;
  if(p.y>213.47&&p.z> -17.68)return lit;
  float area=1.-smoothstep(-19.24,-17.51,p.z)*level;
  if(p.z< -17.68)area*=smoothstep(-22.37,-19.2,p.z);
  float entry=lantern(vec3(-8.75,214.69,-19.75)-p,n);
  float stair=entry+lantern(vec3(-8.75,211.65,-14.11)-p,n)+lantern(vec3(-8.75,208.61,-8.47)-p,n);
  float alley=lantern(vec3(-24.417,207.86,-3.39)-p,n)+
              lantern(vec3(-15.083,207.86,-3.39)-p,n)+lantern(vec3(-5.75,207.86,-3.39)-p,n);
  float store=lantern(vec3(-15.083,207.34,.92)-p,n);
  float passage=stair*max(stairs*.58,.14)+alley*(1.-.88*stairs);
  passage+=store*(1.-.9*step(1.48,abs(p.x+15.083)));
  float blue=lantern(vec3(-8.75,214.72,-23.35)-p,n);
  vec3 amber=vec3(1.,.492,.151);
  vec3 result=albedo*(vec3(.039,.039,.055)+.044*amber+passage*4.86*amber+vec3(.54,.79,1.)*blue*3.8);
  return mix(lit,result+lit*.043,area);
}
`,u0=`// The vein structure comes from a cut through the same slab as the
// sculpture. Shift the cut between slabs and between individual columns.
vec2 stoneUV=vec2(mtPoint.x+.63*mtPoint.z,mtPoint.y-.41*mtPoint.z);
// Cuts move the pattern from one slab to the next. Filter using the
// uncut material and a continuous footprint across the corner.
vec2 offcut=vec2(0.);
#ifdef MT_DRESSED
  // On the smooth flanks of the Seventh Gate, veins stop at the
  // inconspicuous joints between the large dressed slabs.
  float alongX=min(abs(mtPoint.x-82.),abs(mtPoint.x-99.));
  float alongZ=abs(abs(mtPoint.z)-14.5);
  vec3 panelWidth=fwidth(mtPoint);
  if(min(alongX,alongZ)<.024&&mtPoint.x>81.94&&mtPoint.x<99.05&&
     abs(mtPoint.z)<14.53&&mtPoint.y>213.65&&mtPoint.y<227.67){
    vec2 panel=vec2(alongX<alongZ?mtPoint.z:mtPoint.x-90.5,mtPoint.y-218.6);
    panel/=vec2(3.02,1.401);
    panel.x+=.5*mod(floor(panel.y),2.);
    vec2 cut=floor(panel);
    vec2 edge=.5-abs(fract(panel)-.5);
    vec2 blur=max((alongX<alongZ?panelWidth.zy:panelWidth.xy)/vec2(3.02,1.401),vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(.0006),.0006+blur,edge))*min(vec2(1.),.0029/blur);
    float join=max(line.x,line.y);
    offcut=cut*.951;
    float tone=fract(dot(cut,vec2(.3169,.4653)));
    diffuseColor.rgb*=(.888+.091*tone)*(1.-.37*join);
  }
#endif
#ifdef MT_INLAY
  vec2 slab=mtPoint.xz/vec2(1.575,1.26)+vec2(.4,.5);
  vec2 index=floor(slab);
  float variation=fract(dot(index,vec2(.37967,.79231)));
  stoneUV=mtPoint.xz;offcut=index*2.17;
  vec2 seam=.5-abs(fract(slab)-.5);
  vec2 blur=max(fwidth(slab),vec2(.0001));
  vec2 line=(1.-smoothstep(vec2(.0011),.0011+blur,seam))*min(vec2(1.),.003/blur);
  float joint=max(line.x,line.y);
  // Align the winding stems with the bays between successive monoliths.
  vec2 flower=vec2(mtPoint.z,mtPoint.x+21.10);
  vec2 mosaic=flower;
  mosaic.x-=sign(flower.x)*12.6*step(8.3,abs(flower.x));
  vec3 inlay=texture2D(tracery,mosaic/6.30+.5).rgb;
  float figure=1.-smoothstep(3.128,3.148,abs(mosaic.x));
  float role=mix(1.,.76,step(8.3,abs(flower.x)));
  vec3 pattern=mix(vec3(1.),inlay*.89+.11,figure*role);
  diffuseColor.rgb*=pattern*(.973+.057*variation)*(1.-joint*.34);
#endif
#ifdef MT_DARK
  bool onTable=mtPoint.y>290.19&&mtPoint.y<291.01&&distance(mtPoint.xz,vec2(-11.,0.))<.575;
  if(onTable){
    vec3 q=mtPoint-vec3(-11.,290.24,0.);
    // Cut the top and the edge out of the same block.
    stoneUV=vec2(q.x-.32*q.z+.41*q.y,q.z+.32*q.x-.69*q.y)*2.98+vec2(1.32,3.11);
  }
#endif
vec2 grainDx=dFdx(stoneUV),grainDy=dFdy(stoneUV);
stoneUV+=offcut;
float seamTone=textureGrad(calcite,stoneUV*.238,grainDx*.238,grainDy*.238).r;
const vec2 cutAxis=vec2(.773,-.773);
float chip=textureGrad(calcite,stoneUV.yx*cutAxis,grainDx.yx*cutAxis,grainDy.yx*cutAxis).r;
float mineral=mix(seamTone,chip,.26);
float flaw=1.-smoothstep(.20,.59,seamTone);
#ifdef MT_DARK
  diffuseColor.rgb*=.65+.77*chip;
  diffuseColor.rgb+=vec3(.056,.052,.049)*flaw*flaw;
  if(onTable){
    float vein=1.-smoothstep(.17,.562,seamTone);
    diffuseColor.rgb+=vec3(.273,.25,.229)*vein*vein;
    diffuseColor.rgb+=vec3(.016,.015,.021)*chip;
  }
#elif defined MT_VAULT
  diffuseColor.rgb*=.66+.46*mineral;
#else
  diffuseColor.rgb*=vec3(.71,.69,.68)+.41*mineral-.156*flaw;
#endif
`,m0=`// Local coordinates on the pane. The two UV islands mark occupied rooms
// whose windows catch lamplight after dusk. The recess is real geometry.
float lamplit=step(.5,mtPane.y);
vec2 sash=vec2(mtPane.x,(mtPane.y-.55*lamplit)/.45);
vec3 rn=normalize(cross(dFdx(mtPoint),dFdy(mtPoint)));
vec3 right=normalize(vec3(rn.z,0.,-rn.x));
vec3 eyeRay=normalize(mtPoint-cameraPosition);
vec3 ray=vec3(dot(eyeRay,right),eyeRay.y,max(.012,-dot(eyeRay,rn)));
vec2 footprint=max(fwidth(sash),vec2(.00001));
float magnification=1.-smoothstep(.04,.26,max(footprint.x,footprint.y));

// A shallow room, with the first intersection on its side wall, floor,
// timber ceiling, or far wall. This parallax stays fixed in object space.
vec3 start=vec3((sash-.5)*vec2(1.,1.89),0.);
vec3 wall=vec3(1.72,1.685,3.82);
vec3 t=(wall-start*sign(ray))/max(abs(ray),vec3(.0001));
float hit=min(t.x,min(t.y,t.z));
vec3 at=start+ray*hit;
float ceiling=step(t.y,min(t.x,t.z))*step(0.,ray.y);
float floorHit=step(t.y,min(t.x,t.z))*(1.-step(0.,ray.y));
float edge=min(wall.x-abs(at.x),wall.y-abs(at.y));
float back=step(t.z,min(t.x,t.y));
float beam=(1.-smoothstep(.03,.09,abs(fract(at.z*.78)-.5)))*ceiling
         +back*(1.-smoothstep(.035,.069,abs(abs(at.x)-1.14)));
float door=back*(1.-smoothstep(.42,.49,abs(at.x+.31)))*(1.-smoothstep(.45,.52,at.y));
vec3 room=vec3(.063,.058,.045)*(1.-.52*ceiling-.35*floorHit)
    *(.56+.44*exp(-.42*at.z))*(.35+.65*smoothstep(.0,.27,abs(edge)+.06*(1.-back)));
room*=(1.-.64*max(beam,door))*fillTint;
vec3 candle=vec3(-.82,-.37,1.89)-at;
vec3 flame=vec3(lamplit*dusk);
if(night){
  // Recover the sill from the pane's UVs. Its height and position along
  // the facade survive the change from recessed to distant, flat glass.
  mat2 basis=mat2(dFdx(sash),dFdy(sash));
  vec2 shift=abs(determinant(basis))>1.e-12?inverse(basis)*(vec2(.5,0.)-sash):vec2(0.);
  vec3 localSill=vViewPosition+shift.x*dFdx(vViewPosition)+shift.y*dFdy(vViewPosition);
  vec3 sill=cameraPosition-transpose(mat3(viewMatrix))*localSill;
  float along=dot(sill.xz,wallNormal.zx*vec2(1.,-1.));
  // On a circular wall every radial pane has the same tangent coordinate.
  float facing=dot(wallNormal.xz,vec2(13.13,-9.61));
  float group=sin(.493*along-.737*sill.y+facing);
  float occupied=smoothstep(.62,.92,sin(1.18*along+1.71*sill.y+2.6*group+facing));
  float warm=.5+.5*group;
  flame=max(lamplit,occupied)*mix(vec3(1.25,.84,.55),vec3(3.82,3.54,2.91),warm);
}
room+=flame*vec3(1.56,.74,.27)/(1.+.61*dot(candle,candle))*(1.-.82*beam-.91*door);
room=mix(vec3(.017,.022,.024)*fillTint+flame*vec3(.64,.26,.084),room,magnification);

// Leading holds small diamond quarries. Fade detail analytically before
// the grid undersamples. Very slight variations in casting bend the sky.
vec2 lattice=mat2(3.,-3.,5.,5.)*sash;
vec2 diamond=abs(fract(lattice)-.5);
vec2 aa=fwidth(lattice)*.57;
vec2 lead=1.-smoothstep(vec2(.016)-aa,vec2(.026)+aa,diamond);
float leading=max(lead.x,lead.y);
vec2 margin=min(sash,1.-sash);
vec2 frame=1.-smoothstep(vec2(.039,.027)-footprint*.48,vec2(.044,.031)+footprint*.48,margin);
float tie=1.-smoothstep(.009-footprint.y*.48,.014+footprint.y*.48,abs(sash.y-.56));
float seam=max(tie,max(frame.x,frame.y));
float glass=fract(52.982*fract(dot(floor(lattice),vec2(.06711,.00583))));
vec3 facetDir=normalize(mirrorDir+vec3(.024*glass,.039*glass-.0195,.0)*magnification);
float view=smoothstep(-.19,.47,facetDir.y)*(.08+.92*skyView);
vec3 reflected=mix(vec3(.065,.053,.037)*fillTint,skyRadiance(facetDir,1.7),view);
// A captured pane sees even the surfaces behind the eye. Register the
// reflected view to the masonry plane, then vary each hand-cast light.
if(paneBlend>0.&&!reflectedView&&length(vViewPosition)<42.){
  float lod=1.3+.36*glass+.031*length(vViewPosition);
  vec4 light=paneImage(paneMaps[0],panePlanes[0],paneMatrices[0],mtPoint,wallNormal,glass,lod);
  if(light.a<.01)light=paneImage(paneMaps[1],panePlanes[1],paneMatrices[1],mtPoint,wallNormal,glass,lod);
  if(light.a<.01)light=paneImage(paneMaps[2],panePlanes[2],paneMatrices[2],mtPoint,wallNormal,glass,lod);
  reflected=mix(reflected,light.rgb,light.a*paneBlend*(1.-smoothstep(31.,42.,length(vViewPosition))));
}
float sun=mtShadow*pow(max(0.,dot(facetDir,sunDirection)),1130.);
reflected+=sun*sunTint*4.;
float fresnel=.055+.78*grazing;
vec3 pane=mix(room*(.85+glass*.23*magnification),reflected,fresnel);
vec3 metal=vec3(.009,.011,.01)+reflected*.026+outgoingLight*.24;
outgoingLight=mix(pane+outgoingLight*.16,metal,max(seam,.93*leading)*magnification);
`,g0=new Set(["roof","roof_warm","glaze","anor","statuary","marble","hall_floor","jewel","basalt","vault","glass","lamp","water","rill","metal","gold","silver","pearl","patina","verdigris","wall_dark","dark","glow","black_marble","paving","actor"]),en=wa.lights_fragment_begin.replace(/directLight\.color \*= .*getShadow\( directionalShadowMap\[ i \].*;/,`$&
    vec3 mtFaceNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
    vec3 mtSurface=mtPoint+mtFaceNormal*.029;
    vec3 mtSunColor=directionalLight.color;
    float mtPrimary=directLight.color.r/max(.0001,mtSunColor.r);
    mtShadow=sunVisibility(mtSurface,mtFaceNormal,mtPrimary)*sunThroughCloud(mtPoint,sunDirection);
    directLight.color=mtSunColor*mtShadow;`),v0=en.replace("inverseTransformDirection(nonPerturbedNormal,viewMatrix)","mtFacet"),Gi={glow:"night?2.6:1.8*dusk",lamp:"night?2.8:.9*dusk",flame:"night?3.1:mix(1.3,2.4,dusk)"};function tn(r,e,t,s){const o=r.onBeforeCompile,i=r.customProgramCacheKey(),a=e==="cloth"&&s?s("linen"):null,l=e==="paving"?"setts":null,n=e==="terrain"||e==="mountain"||e==="rock"||e==="moss"||e==="boulder",c=e==="moss"||e==="boulder",h=c&&s?{shelfMap:{value:s("shelf-color",!0)},shelfNormal:{value:s("shelf-normal")}}:null;if(l&&!s)throw new Error("Missing surface texture loader for "+e);const d=l&&s?s(l+"-color",!0):null,f=l&&s?s(l+"-normal"):null,p=g0.has(e),g=e==="canopy"||e==="bough"||e==="copse",m=e==="water"||e==="rill",v=e==="paving",u=["bushes","tufts","pasture","blades","fern","hedge","grass","herbs","fescue"].includes(e),b=g||u||e==="white_banner",x=["statuary","produce","glaze","cloth","metal","glass","stone","trim","paving","roof","roof_warm","wall_dark","wood","patina","verdigris","rock","garden","actor"].includes(e),y=["stone","trim","wood","paving","metal","gold","hide"].includes(e),k=y||["produce","glaze","actor","cloth","glass","roof","roof_warm","patina","verdigris","rock","wall_dark","garden"].includes(e),w=["statuary","hall_floor","marble","black_marble","basalt","vault"].includes(e),M=w||["anor","jewel","gold","metal","silver"].includes(e),E=M||["trim","stone","wood","cloth","hide"].includes(e),P={marble:"MT_DRESSED",hall_floor:"MT_INLAY",vault:"MT_VAULT",black_marble:"MT_DARK",basalt:"MT_DARK"},O=w&&s?s("calcite-color"):null,C=e==="hall_floor"&&s?s("tracery",!0):null,I=l?b0:w?u0:"";r.onBeforeCompile=(S,V)=>{o.call(r,S,V),Object.assign(S.uniforms,t,{detailColor:{value:d},detailNormal:{value:f}}),h&&Object.assign(S.uniforms,h),a&&(S.uniforms.flax={value:a},S.fragmentShader=Ja+`
`+S.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          vec3 axis=inverseTransformDirection(normal,viewMatrix);
          vec3 bolt=linenSample(mtPoint,axis,.539);
          normal=linenBump(-vViewPosition,normal,bolt.b);
          roughnessFactor=.31+.618*bolt.g;
          diffuseColor.rgb*=bolt.r;
        `)),w&&(P[e]&&(S.defines={...S.defines,[P[e]]:1}),S.uniforms.calcite={value:O},S.uniforms.tracery={value:C}),e==="glass"&&(S.vertexShader=S.vertexShader.replace("#include <common>",`#include <common>
varying vec2 mtPane;`).replace("#include <begin_vertex>",`#include <begin_vertex>
mtPane=uv;`),S.fragmentShader=`varying vec2 mtPane;
`+S.fragmentShader),e==="stem"&&(S.vertexShader=`uniform float eyeTexel;
`+S.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec4 root=modelViewMatrix*instanceMatrix[3];
            float scale=max(.01,length(instanceMatrix[0].xyz));
            float desired=clamp(-root.z*eyeTexel*.593/scale,0.,.881);
            transformed.xz*=max(1.,desired/length(position.xz));
          #endif`)),g&&(S.vertexShader=S.vertexShader.replace("#include <common>",`#include <common>
varying float mtTreeSeed;`).replace("#include <begin_vertex>",`#include <begin_vertex>
          mtTreeSeed=.5;
          #ifdef USE_INSTANCING
            vec2 root=floor((modelMatrix*instanceMatrix[3]).xz);
            mtTreeSeed=fract(52.982*fract(dot(root,vec2(.06711,.005837))));
          #endif`),S.fragmentShader=`varying float mtTreeSeed;
`+S.fragmentShader),e==="copse"&&(S.vertexShader=`attribute vec3 crownPoint; varying vec3 mtCrown;
`+S.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
`+ql),S.fragmentShader=`varying vec3 mtCrown; uniform float canopyPhase;
`+S.fragmentShader.replace("#include <alphatest_fragment>",$l)),b&&(S.vertexShader=S.vertexShader.replace("#include <common>",`#include <common>
uniform float time;`+(e==="pasture"||e==="tufts"?"uniform float skyPhase;":"")).replace("#include <begin_vertex>",`#include <begin_vertex>
          vec4 mtVertex=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            mtVertex=instanceMatrix*mtVertex;
          #endif
          vec3 q=(modelMatrix*mtVertex).xyz;
          float flutter=sin(dot(q.xz,vec2(.97,.64))+time*1.76+q.y*.96);
          // Displace in world metres. GLB positions can be quantized.
          float sway=${u?"(.09*max(0.,position.y))":g?"(.018+.023*fract(uv.y*2.))":".28*uv.x"}*flutter;
          ${e==="pasture"?`float range=distance(instanceMatrix[3].xyz,cameraPosition);
            // Stagger the disappearances of individual clumps on the
            // grazing ray. The distance is measured from a fixed root.
            float patchSeed=fract(dot(instanceMatrix[3].xz,vec2(.237,.3119)));
            float reach=skyPhase<0.?141.:mix(179.,276.,patchSeed);
            float fade=smoothstep(22.,49.,range)*(1.-smoothstep(reach*.26,reach,range));
            fade*=1.-smoothstep(24.,47.,abs(instanceMatrix[3].y-cameraPosition.y));
            transformed.y=transformed.y*fade-.056*(1.-fade);
            sway*=fade;`:u?`float fade=1.-smoothstep(${e==="blades"?"8.,13.":e==="tufts"?"39.,57.":e==="grass"?"5.,9.":e==="bushes"?"30.,46.":e==="fescue"?"29.,44.":"19.,31."},
            distance(instanceMatrix[3].xyz,cameraPosition));
          ${e==="tufts"?"if(skyPhase>=0.)fade*=.31+.69*smoothstep(1.61,8.74,distance(instanceMatrix[3].xyz,cameraPosition));":""}
          transformed.y=transformed.y*fade-.12*(1.-fade);
          transformed.xz*=.2+.8*fade;
          sway*=fade;`:""}
        `).replace("#include <project_vertex>",`#include <project_vertex>
          ${e==="white_banner"?Kl:"mvPosition.xyz+=mat3(viewMatrix)*vec3(sway,.24*sway,sway*.45);"}
          gl_Position=projectionMatrix*mvPosition;`)),S.fragmentShader=S.fragmentShader.replace("#include <common>",`#include <common>
        ${e==="water"?Ha:""}
        ${Po}
        ${h0}
        ${ns}
        ${x?c0:""}
        ${v?Kr:p&&e!=="glaze"?ni:as}
        ${m?"":hs}
        ${e==="water"?Za:""}
        ${m||v||e==="hall_floor"||e==="wall_dark"?Yr:""}
        ${w?"uniform sampler2D calcite,tracery;":""}
        ${M?l1:""}
        ${e==="glaze"?g1:""}
        ${e==="glass"?d1:""}
        ${E?d0:""}
        ${y?p0:""}
        ${k?f0:""}
        ${c?"uniform sampler2D shelfMap,shelfNormal;":""}
        ${l?"uniform sampler2D detailColor, detailNormal;":""}
      `).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        vec3 mtPoint=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        ${n?"vec3 mtFacet=inverseTransformDirection(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),viewMatrix);":""}
      `).replace("#include <map_fragment>",`#include <map_fragment>
        ${I}
      `).replace("#include <lights_fragment_begin>",`float mtShadow=1.;
`+(n?v0:en)),n&&(S.fragmentShader=S.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
`+l0)),Gi[e]&&(S.fragmentShader=S.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance*=(${Gi[e]});`)),(x||E)&&(S.fragmentShader=S.fragmentShader.replace("#include <aomap_fragment>",`#include <aomap_fragment>
      vec3 wallNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float skyView=${x?"openSky(mtPoint,wallNormal)":"1."};
      vec3 incident=mix(vec3(.26,.215,.17),vec3(1.),skyView*mix(.41,1.,skyView));
      ${x?"incident=streetLight(mtPoint,wallNormal,incident,skyView,dusk,sunDirection.x);":""}
      ${E?`
        incident=northernRoom(mtPoint,wallNormal,incident);
        incident=eastWard(mtPoint,wallNormal,incident);
        incident=upperChamber(mtPoint,wallNormal,incident);
        float internal=bouncedDaylight(mtPoint,wallNormal);
        if(internal>0.){
          vec3 tint=mix(vec3(1.22,1.04,.89),vec3(1.4,.98,.72),dusk);
          incident=internal*(night?vec3(1.95,1.76,1.67):tint);
          skyView=min(1.,internal);
        }`:""}
      ${e==="actor"?`
        if((localPattern.w>5.5&&localPattern.w<6.5)||(localPattern.w>=2.&&localPattern.w<2.5)){
          // Approximate sub-surface diffusion with a wrapped terminator.
          // Red travels farther under the skin than either green or blue.
          float mu=dot(normal,directionalLights[0].direction);
          vec3 r=vec3(.279,.172,.12);
          vec3 curved=(sqrt(mu*mu+r*r)-abs(mu))*.5;
          vec3 scattered=diffuseColor.rgb*directionalLights[0].color*mtShadow*RECIPROCAL_PI;
          reflectedLight.directDiffuse+=scattered*curved*(1.-portraitDetail.y)*(1.-portraitDetail.w);
        }
        reflectedLight.directSpecular*=1.-.891*portraitDetail.y;
        reflectedLight.indirectSpecular*=1.-.736*portraitDetail.y;
      `:""}
      reflectedLight.indirectDiffuse*=incident;
      reflectedLight.indirectSpecular*=.22+.78*skyView;
      reflectedLight.directDiffuse*=.835+.165*skyView;
      ${v?`
        // A flat averaged normal otherwise reflects a continuous image of
        // the sun down the whole road. The rims of the stones screen it.
        float screened=clamp(stoneFilter*apron*(.635+.483*roadDust+.184*edgeDirt),0.,.977);
        reflectedLight.directSpecular*=1.-screened;`:""}
    `)),e==="anor"&&(S.fragmentShader=S.fragmentShader.replace("#include <normal_fragment_maps>",`
      normal=normalize(mat3(viewMatrix)*(mtPoint-anorCentre));
    `)),e==="black_marble"&&(S.fragmentShader=S.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      // Restore the continuous normal of the turned shafts. The mesh
      // already follows this taper and the swelling at the foot.
      vec2 station=vec2(-40.+6.30*round((mtPoint.x+40.)/6.30),sign(mtPoint.z)*6.8);
      vec2 axis=mtPoint.xz-station;
      if(mtPoint.y>215.52&&mtPoint.y<226.23&&length(axis)<.979&&length(axis)>.68){
        vec3 radial=normalize(vec3(axis.x,.021,axis.y));
        normal=normalize(mat3(viewMatrix)*radial);
      }
    `)),l&&(S.fragmentShader=S.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec3 detailN=texture2D(detailNormal,detailUV).xyz*2.-1.;
      detailN.xy*=.92;
      normal=normalize(mix(normal,normalize(tbn*detailN),detailMix));
      ${v?`
        // A shallow arris rather than the deep-set joints of the lower street.
        // Use the scan's long-wave grain, omitting the smaller cobble
        // impressions on these broad, honed surfaces.
        vec2 dressing=eased*.186+.049*vec2(broken-grime,patchTone-broken);
        vec3 dressed=normalize(mat3(viewMatrix)*vec3(dressing.x,1.,dressing.y));
        normal=normalize(mix(normal,dressed,flagstone));
        vec2 cut=edging*.263+.091*vec2(broken-stones,grime-patchTone);
        vec3 curb=normalize(mat3(viewMatrix)*vec3(cut.x,1.,cut.y)+.084*normal);
        normal=normalize(mix(normal,curb,borderStone));`:""}
    `)),e==="terrain"&&(S.fragmentShader=S.fragmentShader.replace("#include <aomap_fragment>",`
        #include <aomap_fragment>
        // Only the indirect term loses sky when the horizon closes.
        // The regional depth map independently tests direct sunlight.
        float lowSun=1.-smoothstep(.24,.55,sunDirection.y);
        float glen=escarpment*(1.-mtShadow)*(.28+.66*lowSun);
        // Individual blades and broken soil obscure the smooth grazing
        // lobe which would otherwise make a distant meadow shine as a
        // sheet of water. Retain reflections from bare rock and gravel.
        float bank=abs(mtPoint.x-riverCentre(mtPoint.z))/riverScale(mtPoint.z);
        float edgeWater=(1.-smoothstep(194.,224.,bank))*(1.-smoothstep(-4.58,-3.719,mtPoint.y));
        float carpet=smoothstep(.637,.956,abs(dot(nonPerturbedNormal,viewMatrix[1].xyz)));
        carpet*=smoothstep(227.,1860.,length(vViewPosition))*(1.-edgeWater);
        reflectedLight.directSpecular*=1.-.898*carpet;
        reflectedLight.indirectDiffuse*=glenSky*mix(vec3(1.),vec3(.69,.67,1.16),glen);
      `)),(e==="terrain"||e==="shingle"||e==="boulder")&&(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",`
        // A broken band of wet gravel mirrors the low sky at grazing angles.
        // Use the surveyed water plane, even where it crosses the bank obliquely.
        if(mtPoint.y< -3.16${e==="terrain"?"&&edgeWater>.001":""}){
          float cosine=clamp(dot(normalize(vViewPosition),normal),0.,1.);
          float wet=1.-smoothstep(-4.64,-4.07,mtPoint.y+.11*cos(mtPoint.z*5.3+mtPoint.x*11.7));
          float f=.02037+.97963*pow(1.-cosine,5.);
          float upwards=clamp(inverseTransformDirection(normal,viewMatrix).y,0.,1.);
          vec3 dust=mix(horizon,vec3(.22,.34,.41)*fillTint,.43)*(.23+.77*upwards);
          outgoingLight+=upwards*vec3(.016,.021,.026)*fillTint;
          outgoingLight=mix(outgoingLight,dust,min(.72,wet*(.065+.64*f)));
        }
        #include <opaque_fragment>`)),e==="white_banner"&&Yl(S),e==="cloth"&&(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",`
      // Resolve the weave of canvas, hangings and embroidery only at
      // arm's length and let light catch the nap on the folds.
      vec2 thread=vec2(mtPoint.x+mtPoint.z,mtPoint.y)*vec2(944.,1351.);
      vec2 weave=cos(thread)*(1.-smoothstep(vec2(.63),vec2(3.14),fwidth(thread)));
      float fabric=.92+.128*weave.x+.072*weave.y;
      float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight*=fabric;
      outgoingLight+=diffuseColor.rgb*vec3(.97,.86,.71)*(.064+.226*sheen)*fillTint;
      #include <opaque_fragment>`)),(g||u)&&(S.fragmentShader=S.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        // Recover some green transmission through overlapping needles.
        ${g?`float conifer=${e==="copse"?"0.":"step(.5,vMapUv.x)"};
        float colourPatch=.5+.25*sin(mtPoint.x*.62+mtPoint.y*.16)+.25*cos(mtPoint.y*.29-mtPoint.z*.38);
        diffuseColor.rgb*=mix(vec3(.93,1.,.825),vec3(.78,1.,1.21),colourPatch)
                        *mix(vec3(1.),vec3(.569,.695,.744),conifer)
                        *mix(vec3(.51,.66,.79),vec3(1.31,1.04,.775),mtTreeSeed);`:""}
        diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(.001)),vec3(${g?".78":".86"}));
        diffuseColor.rgb*=${g?"vec3(1.04,1.065,.977)":"vec3(.98,1.11,1.03)"};
      `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        ${e==="copse"?Bl:`normal=normalize(normal*${u?".27":".51"}+mat3(viewMatrix)*vec3(0.,.74,0.));`}
      `).replace("#include <opaque_fragment>",`
        float leafLight=pow(max(0.,dot(normalize(-vViewPosition),normalize(directionalLights[0].direction))),3.);
        outgoingLight+=diffuseColor.rgb*(.19+1.15*leafLight*(.22+.78*mtShadow))*vec3(1.06,.96,.69)*fillTint;
        ${g?"outgoingLight*=.77+.23*mtShadow;":e==="pasture"?"outgoingLight*=.72+.24*mtShadow;":""}
        ${e==="copse"?"outgoingLight*=canopyLight;":""}
        outgoingLight+=vec3(.0038,.006,.004)*fillTint;
        float pigment=dot(outgoingLight,vec3(.26,.63,.11));
        outgoingLight=mix(vec3(pigment),outgoingLight,.82);
        #include <opaque_fragment>`)),p&&(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",x0(e,M)+`
#include <opaque_fragment>`)),k&&(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight=lamplitSurface(mtPoint,inverseTransformDirection(normal,viewMatrix),cameraPosition-mtPoint,
                          diffuseColor.rgb,clamp(roughnessFactor,.065,.99),outgoingLight);
      #include <opaque_fragment>`)),y&&(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight=vaultLight(mtPoint,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb);
      #include <opaque_fragment>`)),m||(S.fragmentShader=S.fragmentShader.replace("#include <opaque_fragment>",`
      if(reflectedView){
        float lengthToMirror=length(vViewPosition);
        float mirrorDistance=dot(mtPoint,mirrorNormal)-reflectedHeight;
        float airPath=lengthToMirror*clamp(mirrorDistance/max(.001,dot(mtPoint-cameraPosition,mirrorNormal)),0.,1.);
        vec3 ray=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
        float fwd=max(0.,dot(ray,sunDirection));
        vec3 farAir;
        vec3 airColor=pathRadiance(airPath,fwd,dusk,sunTint,horizon,farAir);
        vec3 left=valleyAir(mtPoint-airPath*ray,airPath*ray,airPath,sunDirection.y,dusk);
        outgoingLight=mix(airColor,outgoingLight,left);
      }
      #include <opaque_fragment>`)),e==="stone"&&o0(S),r0(S,e),(e==="roof"||e==="roof_warm")&&Zl(S)},r.customProgramCacheKey=()=>i+"-sun-"+e}const b0=`
    vec2 detailUV=vMapUv*1.38;
    float road=step(326.,length(mtPoint.xz))*(1.-smoothstep(2.,5.,mtPoint.y));
    float detailMix=mix(.47,.88,road)*(1.-smoothstep(85.,113.,mtPoint.y)*.86);
    vec3 tiles=texture2D(detailColor,detailUV).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,tiles*vec3(1.32,1.29,1.22),detailMix);
  `;function x0(r,e){const t=`
    vec3 eyeDir=normalize(vViewPosition);
    vec3 mirrorDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float grazing=pow(1.-clamp(dot(eyeDir,normal),0.,1.),5.);
    vec3 skySpec=skyRadiance(mirrorDir,roughnessFactor*6.);
    skySpec=mix(vec3(.053,.045,.039)*fillTint,skySpec,smoothstep(-.14,.19,mirrorDir.y));
    ${e?"skySpec=naveReflection(mtPoint,mirrorDir,.65+roughnessFactor*5.5,skySpec);":""}
  `;return r==="roof"||r==="roof_warm"?t+`
    // Broad dielectric sky reflection. A split plane catches more of
    // the cold sky where rainwater has polished the exposed lip.
    float open=smoothstep(-.017,.34,mirrorDir.y)*(.17+.83*skyView);
    float term=.019+.115*grazing;
    vec3 lobe=skySpec*term*(.63+.41*burnish+.18*flow)*(.8+.2*cavity);
    outgoingLight+=open*lobe;
  `:r==="anor"?`
    vec3 eyeDir=normalize(vViewPosition);
    vec3 mirrorDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float grazing=pow(1.-clamp(dot(eyeDir,normal),0.,1.),5.);
    vec3 skySpec=skyRadiance(mirrorDir,4.35);
    // The black crystal is dark in repose. Resolve the real windows
    // in the specular lobe and retain radiance above display white.
    vec3 windowLight=topReflection(mtPoint,mirrorDir,.31,skySpec);
    float F=.061+.939*grazing;
    float reflectSun=pow(max(0.,dot(mirrorDir,sunDirection)),9308.);
    vec3 glint=mtShadow*sunTint*reflectSun*112.;
    outgoingLight=vec3(.0013,.0017,.0026)+outgoingLight*.046+(windowLight+glint)*F;
  `:r==="glaze"?`
    // The thin vitreous surface follows the ridges left by the wheel.
    // The opening beneath the awning sees the sunlit opposite wall.
    float slip=mtPoint.y*416.;
    float fine=1.-smoothstep(.41,2.7,fwidth(slip));
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 view=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    float ridge=cos(slip)*.016+cos(slip*2.7+.39)*.006;
    n=normalize(n+vec3(0.,ridge*fine,0.));
    vec3 ray=reflect(-view,n);
    float grazing=pow(1.-clamp(dot(view,n),0.,1.),5.);
    vec3 broad=mix(vec3(.051,.042,.037)*fillTint,horizon,skyView*smoothstep(-.28,.65,ray.y));
    float lod=2.39+sin(slip)*.27*fine;
    vec3 reflected=clayReflection(mtPoint,ray,lod,broad);
    outgoingLight*=.977+.021*sin(slip)*fine;
    outgoingLight=mix(outgoingLight,reflected,.046+.724*grazing);
  `:r==="glass"?t+m0:r==="pearl"?t+`
    // A pale stone core under polished facets. Direct solar reflections
    // are integrated over the apparent angular size of the disc. Light
    // enters the bloom and anamorphic passes in scene-linear units.
    vec3 outward=inverseTransformDirection(normal,viewMatrix);
    vec3 through=refract(-inverseTransformDirection(eyeDir,viewMatrix),outward,1./1.54);
    float matchRay=max(0.,dot(mirrorDir,sunDirection));
    float sun=pow(matchRay,2436.)*58.+pow(matchRay,135.)*3.9;
    float transmit=pow(max(0.,dot(through,sunDirection)),5.);
    float reflection=.045+.955*grazing;
    vec3 pearl=outgoingLight*vec3(.82,.88,.96)+skySpec*.196;
    pearl+=sunTint*(transmit*.47+.17*max(0.,dot(outward,sunDirection)))*mtShadow;
    outgoingLight=mix(pearl,skySpec,reflection)+sunTint*sun*mtShadow;
  `:r==="rill"?t+`
    vec2 offset=(mat3(viewMatrix)*facet).xy*.092;
    vec3 bank=reflectedScene(mtPoint,offset,mtPoint.y,skySpec);
    bank=mix(bank,skySpec,smoothstep(.095,.219,abs(mirrorLevel-mtPoint.y)));
    float ripple=texture2D(normalMap,mtPoint.xz*.39+facet.xz*.15).r;
    float gravel=texture2D(normalMap,mtPoint.zx*.93).g;
    vec3 bottom=mix(vec3(.024,.044,.038),vec3(.17,.152,.079),
                    smoothstep(.27,.78,gravel*.58+ripple*.42));
    bottom*=fillTint*(.39+mtShadow*.81)+outgoingLight*.16;
    float glint=pow(max(0.,dot(mirrorDir,sunDirection)),1705.);
    outgoingLight=mix(bottom,bank,.02037+.97963*grazing)
                 +sunTint*mtShadow*glint*(.84+5.74*grazing);
  `:r==="water"?t+`
    bool well=abs(mtPoint.y-71.97)<.045;
    bool still=!river&&(well||mtPoint.x>1000.);
    float surfaceLevel=river?-4.7:(still?mtPoint.y:(mtPoint.y>100.?213.98:.916));

    vec3 fineSlope=mat3(viewMatrix)*facet;
    vec2 offset=fineSlope.xy*vec2(.13,.17);
    vec3 reflected=reflectedScene(mtPoint,offset,surfaceLevel,skySpec);
    float upperPool=mtPoint.y>100.?215.8:2.32;
    float top=1.-smoothstep(.025,.035,abs(upperPool-mtPoint.y));
    float flatWater=max(top,1.-smoothstep(.033,.099,abs(surfaceLevel-mtPoint.y)));
    reflected=mix(reflected,skySpec,top);
    // Schlick reflectance for an air/water interface (n = 1.333).
    float gloss=.02037+.97963*grazing;
    float align=max(0.,dot(mirrorDir,sunDirection));
    float sunDisc=pow(align,1456.)+.095*pow(align,129.);
    vec3 bed=vec3(.04,.094,.086);
    if(well){
      float radius=length(mtPoint.xz-vec2(162.665,121.111));
      bed=vec3(.009,.022,.019)*(1.-.78*smoothstep(.41,.883,radius));
    }else if(still){
      vec3 grit=texture2D(weatherMap,mtPoint.xz*.589).rgb;
      bed=vec3(.087,.116,.083)*(.48+grit*2.4);
    }
    if(river){
      float centre=riverCentre(mtPoint.z);
      float reach=abs(mtPoint.x-centre)/riverScale(mtPoint.z);
      float shoal=smoothstep(138.,192.,reach+3.1*sin(mtPoint.z*.069));
      bed=mix(vec3(.021,.061,.069),vec3(.115,.137,.098),shoal);
      float wind=texture2D(normalMap,mtPoint.xz*.011+vec2(flowTime*.008,0.)).r;
      bed*=.64+wind*.68;
      // Refract the viewing ray onto the local bed. Estimate the path in
      // water from the vertex depths and attenuate the red end first.
      float depth=clamp(mtDepth,0.,5.3);
      vec3 down=refract(-inverseTransformDirection(eyeDir,viewMatrix),
                        inverseTransformDirection(normal,viewMatrix),1./1.333);
      float path=depth/max(.27,-down.y);
      vec2 stoneUV=(mtPoint.xz+down.xz*path)/5.6;
      vec3 pebbles=texture2D(weatherMap,stoneUV).rgb;
      vec3 rock=vec3(.122,.121,.116)*(.37+pebbles*vec3(4.37,5.12,7.6));
      vec3 transmission=exp(-path*vec3(1.95,.96,.78));
      bed=mix(bed,rock,transmission);
      float shore=1.-smoothstep(.015,.33,depth);
      float ring=sin(depth*117.-flowTime*3.37+wind*6.28);
      float wash=(1.-smoothstep(.007,.064,depth))*smoothstep(.44,.8,wind+.31*ring);
      foam+=.12*wash;
      gloss*=1.-.51*shore*(.57+.28*ring);
      sunDisc*=1.-.6*shore;
    }
    vec3 internal=bed*(fillTint*(.5+mtShadow*.63)+outgoingLight*.23);
    // A far reach mostly reflects the sky above the distant, low bank.
    // Integrate the unresolved facets over a wider lobe. Atmospheric
    // extinction is applied once, in the aerial perspective pass.
    if(river) {
      float farReach=smoothstep(234.,1370.,length(vViewPosition));
      vec3 incident=normalize(mtPoint-cameraPosition);
      float lateral=(mtPoint.x-riverCentre(mtPoint.z))/riverScale(mtPoint.z);
      float mean,sunLane;
      vec3 distant=riverSky(mtPoint,incident,lateral,flowTime,mtShadow,mean,sunLane);
      reflected=mix(reflected,distant,farReach*.98);
      gloss=mix(gloss,mean,farReach*.985);
      sunDisc=mix(sunDisc,sunLane,farReach);
    }
    vec3 pool=mix(internal,reflected,river?gloss:mix(gloss,1.,.077));
    pool+=foam*(.28+1.32*mtShadow)*vec3(.61,.8,.84)*fillTint;
    vec3 spray=mix(vec3(.051,.078,.081)*fillTint,skySpec,.36+.24*grazing);
    vec3 flash=sunTint*mtShadow*sunDisc*(river?(.8+6.8*grazing):3.1);
    outgoingLight=mix(spray,pool,flatWater)+flash;
  `:r==="paving"?t+`
    float margin=(1.-smoothstep(3.1,7.,length(mtPoint.xz-vec2(42.,0.))))*step(211.,mtPoint.y)
       +(1.-smoothstep(1.29,4.5,length(mtPoint.xz-vec2(281.,-5.3))))*(1.-step(1.,mtPoint.y));
    float well=1.-smoothstep(1.14,2.66,length(mtPoint.xz-vec2(162.665,121.111)));
    well*=1.-smoothstep(.032,.21,abs(mtPoint.y-71.104));
    margin+=well;
    float polished=clamp(margin*1.4+.072+.74*dampSetts-.067*wear+.194*flagstone,0.,1.);
    polished*=1.-.685*screened;
    // Nearby wet stones are 0.87 m below the well's water level. Only
    // use their own sky term rather than projecting the raised waterline.
    vec3 reflected=reflectedScene(mtPoint,normal.xy*.033,mtPoint.y>100.?213.98:.916,skySpec*skyView);
    // The fountain's mirrored geometry is only valid near the water.
    vec3 sky=skySpec*skyView;
    vec3 sheen=mix(sky,reflected,smoothstep(.05,.76,margin));
    outgoingLight=mix(outgoingLight,outgoingLight*.74+sheen*(.036+.44*grazing),polished);
  `:r==="actor"?`
    float nap=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=textile*nap*(diffuseColor.rgb*.112*fillTint+.064*outgoingLight);
    if(localPattern.w>3.5&&localPattern.w<5.5){
      `+t+`
      float silver=1.-step(4.5,localPattern.w);
      // The bent metal beside the cheek catches the stone court, the
      // arcade and the upper vault of sky. Integrate the sky over the
      // rough specular cone rather than resolving clouds like a mirror.
      float reflectedSky=smoothstep(-.15,.532,mirrorDir.y)*(.18+.82*skyView);
      vec3 ground=mix(vec3(.033,.026,.022),vec3(.241,.218,.181),mtShadow*.85+.15*skyView);
      vec3 arch=mix(vec3(.048,.043,.038),vec3(.571,.529,.471),skyView);
      float band=1.-smoothstep(.03,.431,abs(mirrorDir.y-.208));
      vec3 polished=skyRadiance(mirrorDir,5.452+roughnessFactor*5.102);
      polished=mix(polished,vec3(dot(polished,vec3(.21,.72,.07))),.274);
      vec3 env=mix(mix(ground,arch,band)*fillTint,polished,reflectedSky);
      float sunImage=pow(max(0.,dot(mirrorDir,sunDirection)),310.);
      float rolloff=1.-smoothstep(6.,42.,length(vViewPosition));
      vec3 sheen=env*(.783+.217*grazing)+sunTint*sunImage*mtShadow*rolloff*1.47;
      outgoingLight=outgoingLight*mix(.65,.276,silver)+sheen*mix(.126,.274,silver);
    }else if(localPattern.w>5.5&&localPattern.w<6.5){
      vec3 n=normalize(normal);
      float edge=pow(1.-saturate(dot(n,normalize(vViewPosition))),2.);
      vec3 fill=diffuseColor.rgb*vec3(.23,.146,.128);
      outgoingLight+=fill*(.42+edge*.57)*fillTint;
      outgoingLight+=vec3(.81,.907,1.)*portraitDetail.x*(.082+.241*skyView)*fillTint;
      // The direction along a curl follows a contour of its measured
      // relief. Shift the broad highlight away from the plastic-like
      // isotropic lobe of a smooth head.
      if(portraitDetail.y>.001){
        vec3 along=cross(n,nonPerturbedNormal);
        float extent=dot(along,along);
        along*=inversesqrt(max(extent,1.e-9));
        vec3 L=mat3(viewMatrix)*sunDirection;
        vec3 halfRay=normalize(L+normalize(vViewPosition));
        float bend=dot(along,halfRay);
        float sheen=pow(max(0.,1.-bend*bend),24.)*smoothstep(.000027,.0032,extent);
        float glow=pow(edge,1.88);
        vec3 fiber=sqrt(max(diffuseColor.rgb,vec3(.001)));
        float illumination=mtShadow*smoothstep(-.19,.41,dot(n,L));
        outgoingLight+=portraitDetail.y*fiber*(.047*glow*skyView*fillTint+
          sunTint*illumination*(.022+.166*sheen+.061*glow));
      }
    }else if(localPattern.w>9.5){
      // Soft backlighting through the pale vanes.
      float edge=1.-saturate(dot(normalize(normal),normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*(.072+.069*skyView+.071*edge)*fillTint;
    }else if(localPattern.w==8.){
      `+t+`
      float reflectedSky=smoothstep(-.23,.65,mirrorDir.y)*(.19+.81*skyView);
      float sunImage=pow(max(0.,dot(mirrorDir,sunDirection)),430.);
      outgoingLight=outgoingLight*.6+skySpec*(.071+.32*grazing)*reflectedSky
          +sunTint*sunImage*mtShadow*.86;
    }else if(localPattern.w==2.){
      // Darken the eye socket, trace of reflected warmth across the cheeks.
      float h=localPattern.y;
      float face=smoothstep(.065,.11,localPattern.z)*(1.-smoothstep(.045,.086,abs(localPattern.x)));
      float socket=1.-smoothstep(.007,.024,abs(h-1.618));
      float chin=1.-smoothstep(1.47,1.535,h);
      float cheeks=1.-smoothstep(.007,.04,abs(h-1.581));
      outgoingLight*=1.-face*(.52*socket+.31*chin);
      outgoingLight+=face*cheeks*vec3(.028,.006,.004)*fillTint;
    }
  `:r==="black_marble"?t+`
    float gloss=.056+.813*grazing;
    if(summitLit&&onTable){
      gloss*=.784;
      outgoingLight*=1.33;
      // A second reflection in the black marble. The actual stone is
      // excluded from the cube, so intersect it analytically here.
      vec3 offset=mtPoint-anorCentre;
      float along=dot(offset,mirrorDir);
      float disc=along*along-dot(offset,offset)+anorRadius*anorRadius;
      if(disc>0.&&along<0.){
        vec3 hit=offset-mirrorDir*(along+sqrt(disc));
        vec3 n=normalize(hit),r=reflect(mirrorDir,n);
        float fresnel=.061+.939*pow(1.+min(0.,dot(mirrorDir,n)),5.);
        vec3 reflected=topReflection(hit+anorCentre,r,2.09,skySpec)*fresnel;
        skySpec=mix(skySpec,reflected,smoothstep(0.,.0018,disc));
      }
    }
    outgoingLight=mix(outgoingLight*.71,skySpec,gloss);
  `:r==="basalt"?t+`
    // The undecorated seat is more closely polished than the wall.
    float seat=1.-smoothstep(1.,1.3,length(mtPoint.xz-vec2(-32.18,0.)));
    outgoingLight=outgoingLight*(.73+1.14*seat)+skySpec*(.014+.055*seat+.27*grazing);
  `:r==="vault"?t+`
    outgoingLight+=diffuseColor.rgb*(vec3(.045,.035,.024)*fillTint+.29*skySpec);
  `:r==="jewel"?t+`
    outgoingLight+=vec3(.081,.186,.219)*fillTint+skySpec*(.84+.56*grazing);
  `:r==="statuary"?t+`
    // Chalky shoulders have a broad, low-contrast rim, including in shade.
    outgoingLight+=skySpec*(.024+.132*grazing)+.044*diffuseColor.rgb*fillTint;
  `:r==="marble"?t+`
    outgoingLight=outgoingLight*.83+skySpec*(.038+.39*grazing);
  `:r==="hall_floor"?t+`
    vec3 echo=skySpec*.29;
    if(abs(mirrorLevel-214.088)<.018){
      vec4 q=mirrorMatrix*vec4(mtPoint,1.);
      vec2 st=q.xy/max(.001,q.w)*.5+.5;
      vec2 rim=min(st,1.-st);
      float k=smoothstep(.0,.035,min(rim.x,rim.y))*step(.0,q.w);
      // A polished floor has a wider lobe than clear water. Filter
      // reflected detail where it recedes towards the end of the nave.
      float lod=.73+.89*chip+.051*length(vViewPosition);
      echo=mix(echo,textureLod(mirror,st,lod).rgb,k);
    }
    float polish=(.063+.61*grazing)*(.74+.33*mineral)*(1.-.52*joint);
    outgoingLight=mix(outgoingLight*vec3(.981,.96,.93),echo,polish);
  `:r==="metal"?t+`
    // Keep the horizon dark in narrow lanes. Worn exposed edges have a
    // broader sun image than gilding. Occlusion is local to the iron.
    float skyBand=smoothstep(-.013,.634,mirrorDir.y);
    float open=skyBand*mix(.323,.957,skyView);
    vec3 wall=mix(vec3(.061,.054,.042),vec3(.178,.151,.112),skyView);
    vec3 env=mix(wall*fillTint,skySpec,open);
    float gloss=mix(.34,.805,grazing)*(1.-oxide*.61)*(.891+.243*scars);
    outgoingLight+=env*gloss*mix(diffuseColor.rgb+vec3(.071,.074,.071),vec3(.72,.74,.737),grazing*.8);
  `:r==="lamp"?t+"outgoingLight+=skySpec*(.14+grazing*.38);":r==="dark"||r==="glow"?t+`
    outgoingLight+=skySpec*(.029+.15*grazing)*(.37+.63*smoothstep(-.12,.36,mirrorDir.y));
  `:r==="wall_dark"?t+`
    // Dark and smooth like Orthanc (V.4). An outward-looking secondary
    // camera supplies the road, passers-by and fields below the horizon.
    float reveal=(1.-smoothstep(7.43,7.8,abs(mtPoint.z)))*(1.-smoothstep(6.82,8.55,abs(mtPoint.x-316.)));
    float wetness=wetFoot*.68+.29*(1.-plain);
    float scatter=clamp((roughnessFactor-.13)*1.986,.14,.96);
    vec3 duskSky=skyRadiance(mirrorDir,6.57+scatter*1.13);
    vec3 blurred=mix(skySpec,duskSky,scatter*smoothstep(-.04,.27,mirrorDir.y));
    vec3 environment=blurred*mix(.205,.916,skyView)*(1.-.92*reveal);
    if(mirrorNormal.y<.5&&mirrorLevel>300.){
      float gap=dot(mtPoint,mirrorNormal)-mirrorLevel;
      vec4 q=mirrorMatrix*vec4(mtPoint-gap*mirrorNormal,1.);
      vec2 coord=q.xy/max(.001,q.w)*.5+.5;
      vec2 edge=min(coord,1.-coord);
      vec3 face=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float confidence=smoothstep(.951,.999,dot(face,mirrorNormal))*
        smoothstep(.008,.095,min(edge.x,edge.y))*step(.001,q.w)*(1.-smoothstep(.32,2.87,abs(gap)));
      vec2 ripple=(normal.xy-nonPerturbedNormal.xy)*.27;
      vec3 court=textureLod(mirror,coord+ripple,1.1+roughnessFactor*8.7).rgb;
      environment=mix(environment,court,confidence*.972);
    }
    float fresnel=(.013+.153*grazing)*(.76+.27*skyView)*(.67+.56*shade+.57*wetness);
    outgoingLight=outgoingLight*(1.-fresnel)+environment*fresnel;
  `:t+`
    outgoingLight+=skySpec*mix(.30,.74,grazing)*mix(diffuseColor.rgb,vec3(1.),grazing);
  `}const At=["morning","daylight","evening","night"];function y0(r){const e=()=>{throw new Error("The scene index could not be read. Reload the page or check the local asset files.")},t=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite),s=a=>a&&t(a.min)&&t(a.max)&&a.min.every((l,n)=>l<a.max[n]),o=a=>typeof a=="string"&&/^assets\/[a-z0-9-]+\.glb$/.test(a);if(!r||typeof r!="object")return e();const i=r;if(i.version!==1||i.units!=="metres"||!Array.isArray(i.levels)||i.levels.length!==7||!Array.isArray(i.viewpoints)||!i.viewpoints.length||!Array.isArray(i.sectors)||!Array.isArray(i.initialAssets)||!Array.isArray(i.landmarks)||!s(i.bounds)||!i.sources||!i.counts||!i.revision||i.region!==void 0&&(!i.region||[i.region.osgiliath,i.region.causeway,i.region.harlond].some(a=>!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)))||i.population!==void 0&&(!i.population||i.population.path!=="population.json"||!i.population.counts||Object.values(i.population.counts).some(a=>!Number.isInteger(a)||a<0))||i.orientation?.east!=="+X"||i.orientation.up!=="+Y"||i.orientation.north!=="-Z")return e();for(const a of[i.interior,i.ascent])if(a!==void 0&&(!a||!o(a.url)||!t(a.centre)||!Number.isFinite(a.enter)||!Number.isFinite(a.leave)||a.enter<=0||a.enter>=a.leave||a.halfSize!==void 0&&(!t(a.halfSize)||a.halfSize.some(l=>l<0))))return e();if(i.population?.figures!==void 0&&!o(i.population.figures)||i.vegetationDetail!==void 0&&!o(i.vegetationDetail)||i.farmyards!==void 0&&(!Array.isArray(i.farmyards)||i.farmyards.some(a=>!a||!t(a.position)||!Number.isFinite(a.yaw)||!Number.isInteger(a.variant)||a.variant<0||a.variant>3))||!i.initialAssets.length||!i.initialAssets.every(o)||![i.collisionGeometry,i.landscapeDetail,i.vegetation].every(o))return e();for(const[a,l]of i.levels.entries())if(l.id!==a+1||!t(l.gatePosition)||![l.radius,l.height,l.gateAngle].every(Number.isFinite)||l.radius<=0||a>0&&(l.radius>=i.levels[a-1].radius||l.height<=i.levels[a-1].height))return e();for(const a of i.sectors)if(a.angles&&(!Array.isArray(a.angles)||a.angles.length!==2||!a.angles.every(Number.isFinite)||a.angles[0]>=a.angles[1])||!a.id||!s(a.bounds)||!Number.isInteger(a.level)||a.level<1||a.level>7||!Array.isArray(a.lods)||!a.lods.some(l=>l.kind==="high")||!a.lods.every(l=>o(l.url)&&l.distance>0)||!o(a.collision))return e();if(i.decodedBytes&&Object.values(i.decodedBytes).some(a=>!Number.isSafeInteger(a)||a<=0))return e();for(const a of i.viewpoints){if(a.subject!==void 0&&!t(a.subject))throw new Error("Invalid focus point.");if(a.portrait&&(!t(a.portrait.position)||!t(a.portrait.target)||!Number.isFinite(a.portrait.fov)||a.portrait.fov<10||a.portrait.fov>100))throw new Error("Invalid portrait framing.");if(a.light!==void 0&&!At.includes(a.light))throw new Error("Invalid viewpoint light.");if(!a.id||!t(a.position)||!t(a.target)||!Number.isFinite(a.fov)||a.fov<10||a.fov>100)throw new Error("A saved viewpoint has invalid coordinates.")}return new Set(i.viewpoints.map(a=>a.id)).size!==i.viewpoints.length||new Set(i.sectors.map(a=>a.id)).size!==i.sectors.length||i.landmarks.some(a=>!t(a.position)||!i.viewpoints.some(l=>l.id===a.viewpoint))?e():i}const _t=r=>globalThis.window?.minasLocalAsset?.(r)??`./${r}`,w0={high_track:11576979,young_leaf:16777215,statuary:14802644,hall_floor:15921124,marble:15789801,vault:11897933,basalt:2368038,jewel:8837335,black_marble:2237482,wall_dark:5791588,stone:14209986,trim:14933967,roof:5594977,roof_warm:8810854,glass:2372663,dark:2239534,wood:6574401,metal:6449510,rock:10856094,paving:12959147,terrain:16777215,water:4353138,leaves:6847824,bark:6446159,white_bark:15657696,garden:7701335,banner:2440003,mountain:13160140,hide:16777215,glaze:16777215,produce:16777215,gold:12094521,cloth:12761246,white_banner:15328727,glow:4799794,lamp:10326649,anor:526604,pearl:15134456,flame:16762746,silver:15001834,patina:8361868,verdigris:8365462},Vi={garden:"sward",wall_dark:"rock",wood:"oak",stone:"ashlar",trim:"limestone",rock:"rock",roof:"shingle",roof_warm:"shingle",paving:"paving",terrain:"ground",mountain:"rock"};class k0{constructor(e,t,s=!1){this.maxAnisotropy=e,this.onError=t,this.reversed=s}cache=new Map;textures=new Map;pending=[];time={value:0};light;texture(e,t=!1){const s=this.textures.get(e);if(s)return s;const o=new Cs,i=document.createElement("canvas");i.width=i.height=1;const a=i.getContext("2d");a.fillStyle=e.endsWith("-sky")?"rgb(85,96,105)":e==="ephel"||e==="country"?"rgb(0,128,128)":e==="linen"?"rgb(128,183,111)":e==="ithilien"||e==="streets"||e==="river-light"?"black":e.endsWith("-normal")?"rgb(128,128,255)":"white",a.fillRect(0,0,1,1),o.image=i,o.needsUpdate=!0,o.wrapS=o.wrapT=Ko,o.anisotropy=Math.min(e.endsWith("-sky")||e==="cumulus"?1:e.startsWith("crag")?2:4,this.maxAnisotropy),o.colorSpace=t?Vt:Jn,this.textures.set(e,o);const l=async()=>{const n=await new tr().loadAsync(_t(`textures/${e}.webp`));o.dispose(),o.image=n,o.needsUpdate=!0};return this.pending.push(l().catch(()=>this.onError(`textures/${e}.webp`,l))),o}get(e){const t=e.replace(/^MT_/,"").replace(/\.\d+$/,""),s=this.cache.get(t);if(s)return s;const o=new lo({name:`MT_${t}`,color:w0[t]??12960179,roughness:t==="water"?.27:t==="silver"?.28:.88,metalness:t==="water"?.25:t==="metal"?.65:t==="silver"?.9:0,vertexColors:!0});if(o.userData.runtimeShared=!0,t==="terrain"&&(o.depthFunc=er),t==="anor"&&(o.roughness=.061,o.metalness=0),t==="pearl"&&(o.roughness=.112,o.metalness=.13),t==="glow"&&o.emissive.set(16753726),(t==="dark"||t==="glow")&&(o.roughness=.42),(t==="black_marble"||t==="glass")&&(o.roughness=.25),(t==="marble"||t==="hall_floor")&&(o.roughness=t==="marble"?.38:.185),t==="statuary"&&(o.roughness=.61),t==="glaze"&&(o.roughness=.297),t==="produce"&&(o.roughness=.485),t==="vault"&&(o.metalness=.63,o.roughness=.51),t==="jewel"&&(o.metalness=.34,o.roughness=.13),t==="lamp"&&o.emissive.set(14190129),t==="flame"&&o.emissive.set(16752704),Vi[t]){const i=Vi[t];o.map=this.texture(`${i}-color`,!0),o.normalMap=this.texture(`${i}-normal`),o.roughnessMap=t==="wall_dark"||t==="paving"||t==="garden"?null:this.texture(`${i}-roughness`),o.normalScale.setScalar(t==="rock"?.8:t==="mountain"?.24:t==="terrain"?.13:t==="paving"?.64:.43),(t==="stone"||t==="trim"||t==="paving"||t==="rock")&&(o.aoMap=this.texture(t==="paving"?"paving-wear":`${i}-ao`),o.aoMapIntensity=.6),t==="garden"&&(o.color.setRGB(.924,.942,1.24),o.normalScale.setScalar(.49),o.roughness=.953,o.map.repeat.set(2.14,2.14),o.normalMap.repeat.copy(o.map.repeat)),t==="wall_dark"&&(o.color.setRGB(.026,.029,.032),o.roughness=.439,o.normalScale.setScalar(.073)),t==="wood"&&o.color.set(15458507),t==="stone"&&(o.color.setRGB(1.22,1.31,1.46),o.map.repeat.set(.715,.64),o.normalMap.repeat.copy(o.map.repeat),o.roughnessMap.repeat.copy(o.map.repeat),o.aoMap.repeat.copy(o.map.repeat),o.aoMapIntensity=.5,o.normalScale.setScalar(.63)),t==="trim"&&(o.color.set(16777215),o.normalScale.setScalar(.18),o.aoMapIntensity=.23),t==="paving"&&o.color.set(15789540),t==="rock"&&o.color.set(14212315),t==="mountain"&&o.color.set(12503505),t==="roof"&&o.color.set(12831698),t==="roof_warm"&&o.color.set(14203302)}return(t==="terrain"||t==="mountain"||t==="rock")&&this.landscape(o,t!=="terrain"),(t==="bark"||t==="stem")&&(o.color.set(13155246),o.map=this.texture("bark-color",!0),o.normalMap=this.texture("bark-normal"),o.normalScale.set(.64,.61),o.roughness=.98),(t==="herbs"||t==="fescue")&&(o.color.set(16777215),o.side=Ne,o.roughness=.92),(t==="tufts"||t==="pasture"||t==="bushes"||t==="blades")&&(o.color.set(16777215),o.side=Ne,o.roughness=.94,t!=="blades"&&(o.map=this.texture("canopy-color",!0),o.alphaTest=.37)),(t==="moss"||t==="boulder")&&(o.map=this.texture(t+"-color",!0),o.normalMap=this.texture(t+"-normal"),o.map.flipY=o.normalMap.flipY=!1,o.color.setRGB(1.24,1.39,1.74),o.normalScale.setScalar(.93),o.roughness=.94),t==="high_track"&&(o.map=this.texture("shelf-color",!0),o.normalMap=this.texture("shelf-normal"),o.color.setRGB(1.39,1.219,1.028),o.normalScale.setScalar(.83),o.roughness=.95),t==="shingle"&&(o.color.setRGB(1.38,1.61,2.85),o.map=this.texture("scree-color",!0),o.normalMap=this.texture("scree-normal"),o.normalScale.setScalar(.64)),["fern","hedge","grass"].includes(t)&&(o.color.set(t==="grass"?14869963:12240050),o.map=this.texture((t==="grass"?"blades":t)+"-color",!0),o.map.flipY=!1,o.side=Ne,o.alphaTest=.38,o.roughness=.95),t==="copse"&&(o.color.set(9215624),o.map=this.texture("copse-color",!0),o.side=Ne,o.alphaTest=.22,o.roughness=.94),(t==="canopy"||t==="bough")&&(o.color.set(14081230),o.map=this.texture(t==="bough"?"sprigs-color":"canopy-color",!0),o.side=Ne,o.alphaTest=t==="bough"?.28:.245,o.roughness=.94),t==="white_bark"&&(o.normalMap=this.texture("bark-normal"),o.normalScale.set(.51,.49),o.roughness=.96,o.map=this.texture("bark-color",!0),o.onBeforeCompile=i=>{i.fragmentShader=i.fragmentShader.replace("#include <map_fragment>",`
          vec3 weathered=texture2D(map,vMapUv).rgb;
          float luma=dot(weathered,vec3(.31,.58,.11));
          float grain=smoothstep(.012,.156,luma);
          vec3 bleached=mix(vec3(.251,.229,.204),vec3(.93,.942,.951),grain);
          diffuseColor.rgb*=bleached+.22*smoothstep(.104,.317,luma);
        `)}),(t==="paving"||t==="garden")&&(o.polygonOffset=!0,o.polygonOffsetFactor=o.polygonOffsetUnits=this.reversed?1:-1),(t==="banner"||t==="white_banner"||t==="cloth"||t==="leaves")&&(o.side=Ne),(t==="water"||t==="rill")&&(o.normalMap=this.texture("meadow-normal"),o.color.set(4548980),o.roughness=.147,o.metalness=0),(t==="gold"||t==="metal")&&(o.roughness=.39,o.metalness=.67),(t==="patina"||t==="verdigris")&&(o.roughness=.5,o.metalness=.38,o.bumpMap=this.texture("rock-roughness"),o.bumpScale=.018),t==="metal"&&(o.normalMap=this.texture("scale-normal"),o.normalMap.repeat.set(6.28,6.28),o.normalScale.setScalar(1.725)),this.finish(o,t),tn(o,t,this.light,(i,a)=>this.texture(i,a)),this.cache.set(t,o),o}update(e){this.time.value=e}finish(e,t){const s=t==="stone"||t==="trim",o=t==="wall_dark",i=t==="dark"||t==="glow",a=t==="roof"||t==="roof_warm",l=t==="garden",n=t==="water"||t==="rill",c=t==="paving",h=c?this.texture("streets"):null,d=t==="metal",f=t==="wood",p=t==="patina"||t==="verdigris",g=t==="produce"||p||s||o||a||l||c||t==="leaves";if(!(f||g||n||d||i))return;const m=f?this.texture("grain-wear"):d?this.texture("scale-wear"):this.texture(t==="water"?"scree-color":s||a||p||o?"shelf-color":"rock-color",!0);e.onBeforeCompile=v=>{if(v.uniforms.weatherMap={value:m},h&&(v.uniforms.streets={value:h}),v.uniforms.flowTime=this.time,(n||g||d)&&(v.vertexShader=v.vertexShader.replace("#include <common>",`#include <common>
varying vec3 worldPoint;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vec4 surfacePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            surfacePoint=instanceMatrix*surfacePoint;
          #endif
          worldPoint=(modelMatrix*surfacePoint).xyz;`)),v.fragmentShader=v.fragmentShader.replace("#include <common>",`#include <common>
        ${n||g||d?"varying vec3 worldPoint;":""}
        ${c?Ri:""}
        uniform sampler2D weatherMap;
        ${h?"uniform sampler2D streets;":""}
        uniform float flowTime;
`),f&&(v.fragmentShader=v.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          ${Sl}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.14*cavity-.186*rubbed+.719*(wear.g-.887),.32,.96);`)),d&&(v.fragmentShader=v.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          ${zl}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=clamp(.286+.223*scaleWear.g+.35*oxide-.203*scars,.22,.79);`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          metalnessFactor=mix(.795,.156,oxide);`)),g){const u=p?`
          const float verdigris=${t==="verdigris"?"1.":"0."};
          ${Al}
        `:s?`
          const float carvedTrim=${t==="trim"?".305":".0"};
          ${El}
        `:o?`
          // A smooth face of dark stone (V.4). Quartz flecks and cloudy
          // inclusions run across courses without forming mortar joints.
          vec3 planeNormal=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
          vec2 axis=vec2(worldPoint.x+.29*worldPoint.y,worldPoint.z-.14*worldPoint.y);
          vec2 vein=vec2(planeNormal.z*worldPoint.x+planeNormal.x*worldPoint.z,
                          worldPoint.y+planeNormal.y*worldPoint.x);
          float veil=texture2D(weatherMap,axis*.039+vein*.048).g;
          float rain=texture2D(weatherMap,vein*vec2(.202,.024)+.1*veil).b;
          float wetFoot=1.-smoothstep(-.05,1.32+1.55*veil+.65*rain,worldPoint.y);
          float plain=smoothstep(.13,.39,.42*veil+.32*patchTone+.26*rain);
          float shade=smoothstep(.108,.362,texture2D(weatherMap,vein*.214+.194*veil).g);
          float mineral=1.-smoothstep(.081,.146,texture2D(weatherMap,vein*.492+axis*.07).r);
          diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.49);
          diffuseColor.rgb*=mix(vec3(.55,.607,.641),vec3(1.28,1.22,1.11),plain);
          diffuseColor.rgb*=.648+.593*shade+.417*rain-.411*wetFoot;
          diffuseColor.rgb+=vec3(.036,.039,.043)*mineral*mineral*(.24+.76*shade);
        `:a?`
          float bloom=smoothstep(.14,.36,patchTone);
          diffuseColor.rgb*=mix(vec3(.74,.812,.883),vec3(1.091,1.078,1.016),bloom);
        `:l?`
          vec2 p=worldPoint.xz;
          float turf=smoothstep(.317,.471,patchTone);
          float mottling=texture2D(weatherMap,mat2(.81,-.588,.588,.81)*p*.142).r;
          float blade=texture2D(weatherMap,p*.927).b;
          float thin=smoothstep(.263,.576,.27*turf+.57*mottling+.203*blade);
          vec3 sward=diffuseColor.rgb*mix(vec3(.539,.561,.716),vec3(1.184,1.056,.937),thin);
          sward=mix(sward,vec3(dot(sward,vec3(.34,.527,.133))),.206);
          // Worn, shaded ground follows the roots and the actual round
          // fountain coping. No damp ring on the lower garden beds.
          if(worldPoint.y>210.){
            float root=length(p-vec2(36.,0.));
            float wall=length(p-vec2(42.,0.))-3.3;
            float verge=1.-length((p-vec2(38.5,0.))/vec2(11.42,8.39));
            float sand=1.-smoothstep(.84,1.26+1.35*mottling,root);
            float soak=1.-smoothstep(.021,.72+.36*turf,wall);
            sward*=mix(vec3(1.),vec3(.63,.317,.208),sand);
            sward*=1.-.37*soak-.211*(1.-smoothstep(.001,.031,verge));
          }
          diffuseColor.rgb=sward;
        `:c?`
          #define MT_HALF_GAUGE ${Qo}
          ${Pl}
        `:t==="produce"?`
          // The colour around the stem is modelled on the surface. Add
          // smaller areas of bloom and tiny spots on the skin in metres.
          vec2 rind=worldPoint.xz+vec2(-.66,.71)*worldPoint.y;
          float bloom=texture2D(weatherMap,rind*4.76).r;
          float pore=texture2D(weatherMap,weatherUV*12.3).g;
          float fleck=smoothstep(.32,.52,pore)*(1.-smoothstep(.002,.008,length(fwidth(rind))));
          diffuseColor.rgb*=mix(vec3(.682,.631,.567),vec3(1.185,1.217,1.15),smoothstep(.08,.347,bloom));
          diffuseColor.rgb+=vec3(.148,.102,.043)*fleck;
        `:t==="leaves"?`
          diffuseColor.rgb*=mix(vec3(.38,.47,.35),vec3(1.18,1.1,.81),smoothstep(.27,.5,patchTone));
        `:`
          vec2 beddingUV=vec2(worldPoint.x+worldPoint.z*.62,worldPoint.y+worldPoint.x*.24);
          float cleft=texture2D(weatherMap,beddingUV*vec2(.079,.026)).g;
          diffuseColor.rgb*=mix(vec3(.49,.54,.57),vec3(.97,.935,.86),smoothstep(.21,.54,cleft+patchTone*.45-.15));
        `;v.fragmentShader=v.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec2 weatherUV=worldPoint.xz+worldPoint.y*vec2(.53,-.79);
          float patchTone=texture2D(weatherMap,weatherUV*${t==="leaves"||l?".36":a?".157":".052"}).g;
          ${u}`)}p&&(v.fragmentShader=v.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=mix(.312,.634,oxidised)*(.89+.25*runs)-.09*lap;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          metalnessFactor=mix(.834,.119,oxidised);`)),s&&(v.fragmentShader=v.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        roughnessFactor*=1.06-.19*age-.17*damp;`)),(c||o)&&(v.fragmentShader=v.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        ${c?"roughnessFactor*=texture2D(aoMap,vAoMapUv).g*(1.-.5*dampSetts);":"roughnessFactor*=.669+.454*patchTone+.64*rain+.216*shade-.386*wetFoot;"}`)),n&&(t==="water"&&(v.vertexShader=`varying float mtDepth;
`+v.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
mtDepth=uv.x;`),v.fragmentShader=`varying float mtDepth;
`+v.fragmentShader),v.fragmentShader=v.fragmentShader.replace("#include <normalmap_pars_fragment>",`#include <normalmap_pars_fragment>
`+Ll+Rl).replace("#include <normal_fragment_maps>",`
            bool river=${t==="rill"?"true":"worldPoint.y < -3."};
            float foam=0.;
            vec2 slope=${t==="rill"?"riverGradient(worldPoint.xz-vec2(.96,-.7)*flowTime)*.56":"river?riverGradient(worldPoint.xz):basinGradient(worldPoint,foam)"};
            ${t==="water"?"if(river)slope+=underBridge(worldPoint.xz,foam);":""}
            vec3 facet=vec3(-slope.x,0.,-slope.y);
            normal=normalize(normal+mat3(viewMatrix)*facet);`))},e.customProgramCacheKey=()=>s?"weather-stone":d?"weather-metal":`weather-${t}`}landscape(e,t=!1){const s={slopeLight:{value:this.texture("slope-light")},...t?{}:{woodsMap:{value:this.texture("ithilien")}},cragMap:{value:this.texture("crag-color",!0)},cragNormal:{value:this.texture("crag-normal")},shelfMap:{value:this.texture("shelf-color",!0)},shelfNormal:{value:this.texture("shelf-normal")},screeMap:{value:this.texture("scree-color",!0)},screeNormal:{value:this.texture("scree-normal")},grassMap:{value:this.texture("meadow-color",!0)},grassNormal:{value:this.texture("meadow-normal")},trailMap:{value:this.texture("track-color",!0)},trailNormal:{value:this.texture("track-normal")}};e.map=e.normalMap=e.roughnessMap=e.aoMap=null,e.color.set(16777215),e.roughness=.86,e.onBeforeCompile=o=>{Object.assign(o.uniforms,s),o.defines={...o.defines,...t?{MT_ROCK_ONLY:1}:{MT_HALF_GAUGE:Qo}},e.name==="MT_mountain"&&(o.defines.MT_FALLEN_STONES=1),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vLandPosition;
varying vec3 vLandNormal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
          #if defined(USE_INSTANCING) && defined(MT_FALLEN_STONES)
            // Loose blocks taper into their fixed seat before their
            // 136 m tile leaves the cache, including a 7 m flight step.
            float range=distance(instanceMatrix[3].xyz,cameraPosition);
            transformed*=1.-smoothstep(79.,128.,range);
          #endif`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vec4 landPoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            landPoint=instanceMatrix*landPoint;
          #endif
          vLandPosition = (modelMatrix*landPoint).xyz;
          vLandNormal = inverseTransformDirection(transformedNormal,viewMatrix);`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
`+Ha+Ri+ds+Dl).replace("#include <color_fragment>",`#include <color_fragment>
          vec3 reliefNormal;
          // Exposed gravel in the rill bank ribbon uses a warm marker tint.
          float riverLip=smoothstep(.24,.343,diffuseColor.r-diffuseColor.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),riverLip);
          diffuseColor.rgb *= geology(vLandPosition,normalize(vLandNormal),${t?"true":"false"},riverLip,reliefNormal);`).replace("#include <normal_fragment_maps>","normal=normalize(mat3(viewMatrix)*reliefNormal);")},e.customProgramCacheKey=()=>t?"mountain":"landscape"}apply(e,t=!0,s=!1){const o=[],i=new Set,a=new Set,l=new Set(this.cache.values()),n=new Set(this.textures.values());e.traverse(c=>{if(c.userData.towerHall&&c.traverse(f=>f.layers.enable(Gt)),!(c instanceof ke))return;const h=Array.isArray(c.material)?c.material:[c.material],d=h.map(f=>this.get(f.name));d.some(f=>f.name==="MT_copse")&&Vl(c.geometry),h.forEach(f=>{if(!l.has(f)){i.add(f);for(const p of Object.values(f))p&&typeof p=="object"&&"isTexture"in p&&p.isTexture&&a.add(p)}}),c.material=Array.isArray(c.material)?d:d[0],d.every(f=>f.name==="MT_terrain")&&(c.renderOrder=3),d.some(f=>f.name==="MT_anor")&&c.layers.disable(Gt),c.castShadow=t&&!d.some(f=>/terrain|water|rill/.test(f.name)),c.receiveShadow=!0,(c.castShadow||s&&!d.some(f=>/terrain|water|rill/.test(f.name)))&&!d.some(f=>f.name==="MT_canopy"||f.name==="MT_bough")&&c.layers.enable(1),d.some(f=>f.name==="MT_water"||f.name==="MT_rill")||(c.layers.enable(2),c.layers.enable(rs),d.some(f=>f.name==="MT_canopy")?c.layers.enable(4):d.some(f=>f.name==="MT_bough")?c.layers.enable(6):s&&c.layers.enable(3)),c.frustumCulled=!0,c.geometry.userData.drawCells?o.push(c):c.geometry.boundingSphere||c.geometry.computeBoundingSphere()}),o.forEach(_l),i.forEach(c=>c.dispose()),a.forEach(c=>{n.has(c)||c.dispose()})}async ready(){await Promise.allSettled(this.pending)}dispose(){this.cache.forEach(e=>e.dispose()),this.textures.forEach(e=>e.dispose())}}class M0 extends Error{constructor(e,t){super(t),this.path=e,this.name="AssetError"}}class T0{loader=new G1().setMeshoptDecoder(Ml);pending=new Map;disposed=!1;loaded=new Map;async load(e,t){if(this.disposed)throw new DOMException("The asset library is closed.","AbortError");const s=this.loaded.get(e);if(s)return t?.(1,1),s;const o=this.pending.get(e);if(o)return o.task;const i=new AbortController,a=this.fetch(e,i,t);this.pending.set(e,{task:a,controller:i});try{return await a}finally{this.pending.get(e)?.task===a&&this.pending.delete(e)}}async fetch(e,t,s){const o=setTimeout(()=>t.abort("timeout"),45e3);try{const i=await fetch(_t(e),{signal:t.signal});if(!i.ok)throw new Error(`HTTP ${i.status}`);const a=Number(i.headers.get("content-length"))||0,l=i.body?.getReader();let n;if(l){let d=0,f=a>0&&a<=64*1024*1024?a:65536,p=new Uint8Array(f);for(;;){const g=await l.read();if(g.done)break;const m=d+g.value.byteLength;if(m>f){f=Math.max(f*2,m);const v=new Uint8Array(f);v.set(p),p=v}p.set(g.value,d),d+=g.value.byteLength,s?.(d,a||d*1.2)}n=d===f?p.buffer:p.buffer.slice(0,d)}else n=await i.arrayBuffer();const h=(await this.loader.parseAsync(n,_t("assets/"))).scene;if(t.signal.aborted||this.disposed)throw this.disposeRoot(h),new DOMException("The asset request was cancelled.","AbortError");return h.name=e,this.loaded.set(e,h),s?.(1,1),h}catch(i){throw t.signal.reason==="release"||t.signal.reason==="dispose"?new DOMException("The asset request was cancelled.","AbortError"):new M0(e,i instanceof Error?i.message:"Could not load the scene file.")}finally{clearTimeout(o)}}release(e){const t=this.pending.get(e);t&&(this.pending.delete(e),t.controller.abort("release"));const s=this.loaded.get(e);s&&(s.removeFromParent(),this.disposeRoot(s),this.loaded.delete(e))}disposeRoot(e){const t=new Set,s=new Set,o=new Set;e.traverse(i=>{if(i instanceof ke){i instanceof ze&&i.dispose(),t.add(i.geometry);for(const a of Array.isArray(i.material)?i.material:[i.material]){const l=a;if(!(l.userData.runtimeShared||s.has(l))){s.add(l);for(const n of Object.values(l))n&&typeof n=="object"&&"isTexture"in n&&n.isTexture&&o.add(n)}}}}),t.forEach(i=>i.dispose()),s.forEach(i=>i.dispose()),o.forEach(i=>i.dispose())}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.pending.values())e.controller.abort("dispose");this.pending.clear();for(const e of[...this.loaded.keys()])this.release(e)}}}function qi(r,e,t){const s=r.clone();return s.onBeforeCompile=(o,i)=>{r.onBeforeCompile(o,i),o.uniforms.uDetail=e,o.uniforms.uNearDistrict={value:t},o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
uniform float uDetail; uniform bool uNearDistrict;`),o.fragmentShader=o.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
      float lodNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if ((lodNoise >= uDetail) == uNearDistrict) discard;
    `)},s.customProgramCacheKey=()=>r.customProgramCacheKey()+"-district",s}function S0(r,e,t,s,o,i,a){const l=Math.atan2(r.z,r.x),n=Math.max(o-r.y,0,r.y-i),c=a?.[0]??(s?-2.28:0),h=a?.[1]??(s?0:2.28),d=l>=c&&l<=h?[l]:[c,h];return Math.min(...d.map(f=>{const p=Math.max(e,Math.min(t,r.x*Math.cos(f)+r.z*Math.sin(f)));return Math.hypot(r.x-p*Math.cos(f),n,r.z-p*Math.sin(f))}))}class z0{constructor(e,t,s,o,i,a){this.root=t,this.assets=s,this.materials=o,this.onError=a,this.sectors=e.sectors.map(l=>{const n=[];i.traverse(p=>{p.userData.sector===l.id&&n.push(p)});const c=l.lods.find(p=>p.kind==="high").url,h=e.decodedBytes?.[c]??(e.assetBytes?.[c]??1048576)*4,d={definition:l,low:n,bounds:new yt(new F().fromArray(l.bounds.min),new F().fromArray(l.bounds.max)),loading:!1,requestId:0,failed:!1,since:0,bytes:h,inner:e.levels[l.level]?.radius??0,outer:e.levels[l.level-1].radius,fade:{value:0}},f=new Map;return n.forEach(p=>this.dissolve(p,d,!1,f)),f.forEach(p=>this.residentMaterials.add(p)),this.distanceEntries.push({s:d,distance:1/0}),d})}sectors;active=0;task;loadedCountValue=0;budget=24*1048576;threshold=155;maxLoaded=5;lastUpdate=0;lastPosition=new F;residentMaterials=new Set;disposed=!1;onChange=()=>{};distanceEntries=[];desiredSet=new Set;async prepareFittings(e,t=[]){const s=new Set(["MT_gold","MT_wood","MT_metal","MT_patina","MT_glaze","MT_produce"]),o=new vt,i=new ka(1,1);i.setAttribute("color",new ue(new Float32Array(16).fill(1),4));for(const n of t)o.add(new ke(i,n));const a=[],l=n=>{const c=new ze(i,n,1);a.push(c),o.add(c)};for(const n of this.residentMaterials)if(s.delete(n.name)&&l(n),!s.size)break;for(const n of s){const c=qi(this.materials.get(n),{value:1},!0);this.residentMaterials.add(c),l(c)}try{o.children.length&&await e(o)}finally{for(const n of a)n.dispose();i.dispose()}}get loadedCount(){return this.loadedCountValue}get loadingCount(){return this.active}get settled(){if(this.active||!this.lastUpdate)return!1;for(const e of this.sectors)if(!e.failed){if(this.desiredSet.has(e)){if(!e.high||e.fade.value<1)return!1}else if(e.high)return!1}return!0}get geometryBytes(){let e=0;for(const t of this.sectors)t.high&&(e+=t.bytes);return e}get limitBytes(){return this.budget}setQuality(e){this.threshold=e==="high"?300:155,this.maxLoaded=e==="low"?0:e==="high"?8:5,this.budget=(e==="low"?0:e==="high"?42:24)*1048576,this.lastUpdate&&this.update(this.lastPosition)}update(e){if(this.disposed)return;const t=performance.now(),s=this.lastUpdate?Math.min(1,(t-this.lastUpdate)/480):1;this.lastUpdate=t,this.lastPosition.copy(e);const o=this.distanceEntries;for(const n of o){const c=n.s,h=S0(e,c.inner,c.outer,c.definition.id.includes("-north"),c.bounds.min.y,c.bounds.max.y,c.definition.angles);n.distance=Math.max(0,h-(c.high||c.loading?12:0))}o.sort((n,c)=>n.distance-c.distance);const i=this.desiredSet;i.clear();let a=this.budget;for(const{s:n,distance:c}of o){if(i.size>=this.maxLoaded||c>this.threshold)break;n.bytes>a||(i.add(n),a-=n.bytes)}for(const{s:n,distance:c}of o){const h=i.has(n);if(h?n.since||(n.since=t):(n.since=0,n.loading&&this.cancelLoad(n)),!n.high)continue;const d=n.fade.value;n.fade.value=!this.maxLoaded||c>this.threshold*1.6?0:Math.max(0,Math.min(1,d+(h?s:-s)));const f=n.fade.value>0,p=n.fade.value<1;n.high.visible=f;for(const g of n.low)g.visible=p;!f&&!h?this.releaseSector(n):(d>0!==f||d<1!==p)&&this.onChange()}for(let n=o.length-1;n>=0&&(this.geometryBytes>this.budget||this.loadedCount>this.maxLoaded);n--){const c=o[n].s;c.high&&!i.has(c)&&this.releaseSector(c)}if(this.active)return;const l=this.geometryBytes;for(const{s:n,distance:c}of o)if(!(!i.has(n)||n.high||n.loading||n.failed)){if(l+n.bytes>this.budget||this.loadedCount>=this.maxLoaded||c>24&&t-n.since<120)return;this.task=this.refine(n);return}}dissolve(e,t,s,o=new Map){return e.traverse(i=>{if(!(i instanceof ke))return;const l=(Array.isArray(i.material)?i.material:[i.material]).map(n=>{const c=o.get(n);if(c)return c;const h=qi(n,t.fade,s);return o.set(n,h),h});i.material=Array.isArray(i.material)?l:l[0]}),o}highUrl(e){return e.definition.lods.find(t=>t.kind==="high").url}cancelLoad(e){e.loading&&(e.requestId++,e.loading=!1,this.assets.release(this.highUrl(e)))}releaseSector(e){e.high&&(e.low.forEach(t=>t.visible=!0),e.high.visible=!1,e.highMaterials?.forEach(t=>t.dispose()),e.highMaterials=void 0,this.assets.release(this.highUrl(e)),e.high=void 0,e.fade.value=0,this.loadedCountValue--,this.onChange())}async refine(e,t=!1){if(this.disposed||e.loading||e.high||!this.maxLoaded||this.active||!this.desiredSet.has(e)||this.geometryBytes+e.bytes>this.budget)return;const s=++e.requestId;e.loading=!0,this.active++;try{const o=await this.assets.load(this.highUrl(e));if(this.disposed||s!==e.requestId)return;this.materials.apply(o),e.highMaterials=[...this.dissolve(o,e,!0).values()],e.high=o,e.failed=!1,o.visible=!1,this.root.add(o),this.loadedCountValue++,this.onChange()}catch(o){if(this.disposed||s!==e.requestId||o instanceof DOMException&&o.name==="AbortError")return;if(this.assets.release(this.highUrl(e)),e.failed=!0,t)throw o;this.onError(`${e.definition.name} could not be refined. Its distant view is still available.`,async()=>{for(;this.active&&this.task;)await this.task;e.failed=!1,this.desiredSet.has(e)&&(this.task=this.refine(e,!0),await this.task)})}finally{this.disposed||(this.active--,s===e.requestId&&(e.loading=!1))}}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.sectors)this.cancelLoad(e),this.releaseSector(e);this.active=0,this.residentMaterials.forEach(e=>e.dispose()),this.residentMaterials.clear(),this.onChange=()=>{}}}}class $i{constructor(e,t,s,o,i,a="The Tower Hall furnishings could not be loaded."){this.definition=e,this.assets=t,this.attach=s,this.changed=o,this.onError=i,this.failure=a,this.centre=new F().fromArray(e.centre)}centre;generation=0;state="away";disposed=!1;get loading(){return this.state==="loading"}distance(e){const t=this.definition.halfSize;return t?Math.hypot(Math.max(0,Math.abs(e.x-this.centre.x)-t[0]),Math.max(0,Math.abs(e.y-this.centre.y)-t[1]),Math.max(0,Math.abs(e.z-this.centre.z)-t[2])):this.centre.distanceTo(e)}approaching(e){return this.distance(e)<=this.definition.enter}update(e){if(this.disposed)return;const t=this.distance(e);if(t>this.definition.leave)this.state!=="away"&&this.release();else if(t<=this.definition.enter&&this.state==="away")return this.request()}async request(e=!1){const t=++this.generation;this.state="loading";try{const s=await this.assets.load(this.definition.url);if(t!==this.generation)return;this.attach(s),this.state="ready",this.changed()}catch(s){if(t!==this.generation)return;if(this.assets.release(this.definition.url),this.state="failed",e)throw s;this.onError(this.failure,async()=>{this.state==="failed"&&await this.request(!0)})}}release(){this.generation++;const e=this.state==="ready";this.state="away",this.assets.release(this.definition.url),e&&this.changed()}dispose(){this.disposed=!0,this.release()}}const A0=[17,14.5],E0=[122,29.5],P0=[117,10.2],D0=[33,3.35],L0={morning:A0,daylight:E0,evening:P0,night:D0},R0=-111280,_0=-126880,C0=[112,120],j0=[1280,2048],F0=1e5,N0=[[887,385],[902,399],[920,412],[941,431],[954,446],[961,463],[972,469],[978,487],[984,504],[989,536],[990,561]],O0=[[954,651],[953,668],[955,698],[968,717],[978,731],[980,753],[979,791],[974,816],[961,838]],Ye={west:R0,north:_0,step:C0,size:j0,reach:F0,riverNorth:N0,riverSouth:O0},I0=[952,615],H0=160934.4,U0=329,G0=32080,V0=-139264,q0=[64,72],$0=[1536,4096],B0=[[1053,339,1290],[1067,359,2060],[1051,388,2380],[1063,415,2650],[1075,434,2170],[1098,468,3130],[1107,492,2740],[1098,516,3050],[1110,527,2640],[1112,538,2080],[1111,559,2540],[1107,587,2890],[1116,611,2300],[1145,630,3190],[1179,652,2910],[1183,676,2590],[1202,711,3030],[1224,763,2570],[1191,809,2830],[1210,843,3030],[1202,894,2460],[1188,927,2190],[1169,979,1430]],De={originPixel:I0,metresPerSquare:H0,squarePixels:U0,west:G0,north:V0,step:q0,size:$0,survey:B0},Ot=256,wo=240,on=[4,2,1],[pt,Zo,Xe,lt]=ls.bounds,It=on.map(r=>({first:0,count:6*(Ot/r)*(wo/r)}));for(let r=1;r<It.length;r++)It[r].first=It[r-1].first+It[r-1].count;function W0(){const r=new Ma,e=new Float32Array((wo+1)*(Ot+1)*3);let t=0;for(let o=0;o<=wo;o++){const i=o/wo,a=Ye.reach*(.095*i+.905*i*i);for(let l=0;l<=Ot;l++)e[t++]=l/Ot,e[t++]=i,e[t++]=a}const s=new Uint16Array(It.reduce((o,i)=>o+i.count,0));for(const[o,i]of on.entries()){t=It[o].first;for(let a=wo;a>0;a-=i)for(let l=0;l<Ot;l+=i){const n=a*(Ot+1)+l,c=n-i*(Ot+1);s[t++]=n,s[t++]=c,s[t++]=n+i,s[t++]=c,s[t++]=c+i,s[t++]=n+i}}return r.setAttribute("position",new gt(e,3)),r.setIndex(new gt(s,1)),r.instanceCount=3,r}const Xt=192,Bi=r=>Ye.reach*(.095*r+.905*r*r);class K0{active=new Int32Array(Xt);screen=new ne;frustum=new bt;box=new yt;divisions=1;detail=0;update(e,t){const s=Math.abs(e.projectionMatrix.elements[5]);this.detail=Math.log2(Math.max(1,s/3.25));let o=s<3.85?1:s<7.7?4:s<18?8:s<42?16:32;this.screen.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse);const i=this.frustum.setFromProjectionMatrix(this.screen,e.coordinateSystem,e.reversedDepth).planes,a=e.matrixWorld.elements,l=a[12],n=a[14],{min:c,max:h}=this.box,d=()=>{const m=Math.max(Math.abs(l-c.x),Math.abs(l-h.x)),v=Math.max(Math.abs(n-c.z),Math.abs(n-h.z));c.y=-331-(m*m+v*v)/12742e3,h.y=4270;for(let u=0;u<4;u++){const{normal:b,constant:x}=i[u];if((b.x>=0?h.x:c.x)*b.x+(b.y>=0?h.y:c.y)*b.y+(b.z>=0?h.z:c.z)*b.z+x<0)return!1}return!0};let f;do{f=0;for(let m=o-1;m>=0&&f<=Xt;m--){const v=Bi(m/o),u=Bi((m+1)/o);for(let b=0;b<3;b++)for(let x=0;x<o;x++){const y=x/o,k=(x+1)/o;b?(c.x=pt-u+(Zo+64-pt+u)*y,h.x=pt-v+(Zo+64-pt+v)*k,c.z=b===1?Xe-u:lt+v-85,h.z=b===1?Xe-v+85:lt+u):(c.x=pt-u,h.x=pt-v+85,c.z=Xe+(lt-Xe)*y+(2*y-1)*(y<.5?u:v),h.z=Xe+(lt-Xe)*k+(2*k-1)*(k<.5?v:u)),(o===1||d())&&(f<Xt&&(this.active[f]=(m*3+b)*o+x),f++)}}f>Xt&&(o/=2)}while(f>Xt);this.divisions=o;const{first:p,count:g}=It[o>1?1:s<1.14?0:s<2.65?1:2];t.setDrawRange(p,g),t.instanceCount=f}}const Wi=De.metresPerSquare/De.squarePixels,Ki=([r,e])=>[(r-De.originPixel[0])*Wi,(e-De.originPixel[1])*Wi],ut=[...Ye.riverNorth.map(Ki),[We(Xe),Xe],[We(lt),lt],...Ye.riverSouth.map(Ki)],Ze=r=>r.toFixed(5),Yi=ut.map(([r,e],t)=>{if(t===0||t===ut.length-1||e===Xe||e===lt)return 0;const s=(r-ut[t-1][0])/(e-ut[t-1][1]),o=(ut[t+1][0]-r)/(ut[t+1][1]-e);return s*o>0?2*s*o/(s+o):0}),Y0=`vec2 riverBeyond(float z){
  vec2 p=vec2(${Ze(ut[0][0])},0.);
  ${ut.slice(1).map(([r,e],t)=>{const[s,o]=ut[t],i=Yi[t],a=Yi[t+1];return`{
      float t=clamp((z-(${Ze(o)}))/${Ze(e-o)},0.,1.);
      p.x+=(${Ze(r-s)})*t*t*(3.-2.*t)+t*(t-1.)*((t-1.)*(${Ze(i*(e-o))})+t*(${Ze(a*(e-o))}));
      p.y+=(${Ze(6*(r-s)/(e-o))})*t*(1.-t);
      p.y+=step(${Ze(o)},z)*(1.-step(${Ze(e)},z))*((t-1.)*(3.*t-1.)*(${Ze(i)})+t*(3.*t-2.)*(${Ze(a)}));
    }`}).join("")}
  return p;
}`,sn=`
uniform sampler2D country;
varying vec3 line;
varying vec2 coord;
const vec2 origin=vec2(${Ye.west}.,${Ye.north}.);
const vec2 extent=vec2(${Ye.size[0]*Ye.step[0]}.,${Ye.size[1]*Ye.step[1]}.);
float altitude(vec2 uv){
  float h=textureLod(country,uv,0.).r;
  return h*h*4080.;
}
`,an=`
uniform float countryDetail;
// Value noise with its analytic gradient. The same reconstructed
// outcrops give the skyline its profile and the slope its light.
vec3 stoneField(vec2 p){
  vec2 a=floor(p),b=fract(p);
  vec2 t=b*b*(3.-2.*b),dt=6.*b*(1.-b);
  float i=hashField(a),j=hashField(a+vec2(1.,0.));
  float k=hashField(a+vec2(0.,1.)),l=hashField(a+1.);
  return vec3(mix(mix(i,j,t.x),mix(k,l,t.x),t.y)-.5,
              dt*vec2(mix(j-i,l-k,t.y),mix(k-i,l-j,t.x)));
}
vec3 contour(vec2 p,float h){
  float join=smoothstep(70.,239.,h)*smoothstep(180.,710.,${Zo}.-p.x);
  if(countryDetail<=0.||join<=0.)return vec3(0.);
  vec3 a=stoneField(p/137.+7.13);
  vec3 b=stoneField(p/64.3+6.2);
  vec3 c=stoneField(p/25.7);
  vec3 d=stoneField(p/11.9+3.67);
  return join*(
    smoothstep(.0,1.8,countryDetail)*a*vec3(19.,.139,.139)
   +smoothstep(.9,2.8,countryDetail)*b*vec3(12.6,.196,.196)
   +smoothstep(1.7,3.52,countryDetail)*c*vec3(5.7,.222,.222)
   +smoothstep(2.6,4.57,countryDetail)*d*vec3(2.89,.243,.243));
}`,X0=`
${sn}
${ds}
${an}
uniform ivec4 tileList[${Xt/4}];
uniform int tiles;
void main(){
  int tile=tileList[gl_InstanceID/4][gl_InstanceID%4];
  int face=(tile/tiles)%3;
  float q=(float(tile/(3*tiles))+position.y)/float(tiles);
  float d=tiles==1?position.z:${Ye.reach}.*q*(.095+.905*q);
  float remaining=1.-smoothstep(0.,241.,d);
  float t=(float(tile%tiles)+position.x)/float(tiles);
  vec2 p=face==0?
    vec2(${pt}.-d,mix(${Xe}.-d,${lt}.+d,t)):
    vec2(mix(${pt}.-d,${Zo}.+64.,t),face==1?${Xe}.-d:${lt}.+d);
  coord=(p-origin)/extent;
  float h=altitude(coord);
  h+=contour(p,h).x;
  // Underlap the contact line. The first normal is sampled on the
  // exported surface. Its elevation can differ by a few texels.
  if(face==0)p.x+=84.*remaining;
  else p.y+=(face==1?84.:-84.)*remaining;
  line=vec3(p.x,h-257.*remaining,p.y)-cameraPosition;
  line.y-=dot(line.xz,line.xz)/12742000.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*line,1.);
  gl_Position=clip;
  ${si}
}
`,Q0=`
${sn}
${ni}
${hs}
${ds}
${an}
${Y0}
uniform sampler2D meadow,gravel;
${ns}
${Za}
uniform float flowTime;
void main(){
  float d=max(.01,length(line));
  vec2 p=origin+coord*extent;
  vec3 look=line/d;
  float facing=clamp(dot(look,sunDirection),0.,1.);
  float lod=clamp(log2(max(1.,d*length(dFdx(look))/143.)),0.,2.1);
  vec3 sampleField=textureLod(country,coord,lod).rgb;
  vec2 slope=sampleField.gb*2.-1.;
  vec3 up=vec3(slope.x,sqrt(max(.01,1.-dot(slope,slope))),slope.y);
  float h=4080.*sampleField.r*sampleField.r;
  vec3 outcrop=contour(p,h);
  h+=outcrop.x;
  up=normalize(up-vec3(outcrop.y,0.,outcrop.z)*up.y);
  float light=max(0.,dot(up,sunDirection));
  if(light>0.){
    float span=181.;
    for(int i=0;i<6;i++){
      float rise=altitude(coord+sunDirection.xz*span/extent)-h;
      light*=smoothstep(-.057,.035,sunDirection.y-rise/span);
      span*=1.88;
    }
  }
  vec3 land=outerHills(p,h,length(slope),meadow,gravel,dFdx(p),dFdy(p));
  vec3 sky=mix(vec3(.215,.275,.389),vec3(.277,.245,.307),dusk)*(.6+.43*up.y);
  float intensity=mix(mix(2.096,1.703,1.-smoothstep(.22,.47,sunDirection.y)),1.646,dusk);
  light*=sunThroughCloud(vec3(p.x,h,p.y),sunDirection);
  vec3 colour=land*(sky*fillTint+sunTint*light*intensity);
  vec2 course=riverBeyond(p.y);
  float river=abs(p.x-course.x)*inversesqrt(1.+course.y*course.y);
  float width=max(33.,min(315.,fwidth(river)));
  float surface=(1.-smoothstep(187.-width,192.+width,river))*(1.-smoothstep(24.,42.,h));
  if(river<617.){
    float lateral=(p.x-course.x)*inversesqrt(1.+course.y*course.y);
    float gloss,flash;
    vec3 reflected=riverSky(vec3(p.x,-4.7,p.y),look,lateral,flowTime,1.,gloss,flash);
    vec3 water=mix(vec3(.024,.069,.079)*fillTint,reflected,gloss);
    water+=sunTint*flash*(.8+6.8*pow(max(0.,1.+look.y),5.));
    colour=mix(colour,water,surface);
  }
  vec3 farAir;
  vec3 air=pathRadiance(d,facing,dusk,sunTint,horizon,farAir);
  vec3 transmission=valleyAir(cameraPosition,line,d,sunDirection.y,dusk);
  vec3 terrain=mix(air,colour,transmission*(1.-.16*pow(facing,15.)));
  float periphery=max(${pt}.-p.x,max(${Xe}.-p.y,p.y-${lt}.));
  float end=smoothstep(61000.,${Ye.reach}.,periphery);
  gl_FragColor=vec4(mix(terrain,farAir,end),1.);
}
`;function Z0(r,e,t,s){e.flipY=!1,e.anisotropy=1,e.wrapS=e.wrapT=Ao;const o=new K0,i=new wt({name:"Anórien and the vales of Gondor",vertexShader:X0,fragmentShader:Q0,uniforms:{tiles:{value:1},tileList:{value:o.active},countryDetail:{value:0},...r.lightUniforms,cloudMap:r.cloudMap,cloudStrength:r.cloudStrength,riverLight:r.riverLight,flowTime:r.time,skyMap:r.skyMap,skyAngles:r.skyAngles,cumulusMap:r.cumulusMap,country:{value:e},meadow:{value:t},gravel:{value:s}},depthWrite:!1,side:Ne}),a=W0(),l=new ke(a,i);return l.name="The outer ridges, Anduin and Emyn Arnen",l.renderOrder=10002,l.frustumCulled=!1,l.layers.enable(2),l.onBeforeRender=(n,c,h)=>{o.update(h,a),i.uniforms.tiles.value=o.divisions,i.uniforms.countryDetail.value=o.detail},l}const Xi=De.metresPerSquare/De.squarePixels,[J0,ec]=De.originPixel;De.survey.map(([r,e,t])=>[(r-J0)*Xi,(e-ec)*Xi,t]);const ot=128,fs=De.size[0]/ot,Pt=De.size[1]/ot,nn=fs*Pt,so=De.step[0]*ot,Ht=De.step[1]*ot;new yt(new F(De.west,0,De.north),new F(De.west+fs*so,4080,De.north+Pt*Ht));const tc=[8,4,2,1],Ut=tc.map(r=>({step:r,first:0,count:6*(ot/r)**2}));for(let r=1;r<Ut.length;r++)Ut[r].first=Ut[r-1].first+Ut[r-1].count;function oc(){const r=ot+1,e=new Float32Array(r*r*3);for(let o=0;o<=ot;o++)for(let i=0;i<=ot;i++){const a=(o*r+i)*3;e[a]=(ot-i)*De.step[0],e[a+2]=o*De.step[1]}const t=new Uint16Array(Ut.reduce((o,i)=>o+i.count,0));for(const{first:o,step:i}of Ut){let a=o;for(let l=0;l<ot;l+=i)for(let n=0;n<ot;n+=i){const c=n*r+l,h=c+r*i;t[a++]=c,t[a++]=c+i,t[a++]=h,t[a++]=h,t[a++]=c+i,t[a++]=h+i}}const s=new Ma;return s.setAttribute("position",new gt(e,3)),s.setIndex(new gt(t,1)),s.computeBoundingBox(),s}class sc{active=new Int32Array(nn);clip=new ne;frustum=new bt;update(e,t){const s=e.matrixWorld.elements,o=s[12],i=s[14],a=Math.floor((i-De.north)/Ht);this.clip.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse);const l=this.frustum.setFromProjectionMatrix(this.clip,e.coordinateSystem,e.reversedDepth).planes;let n=0;const c=(p,g)=>{const m=De.west+p*so,v=De.north+g*Ht,u=o-m-so/2,b=i-v-Ht/2,x=Math.hypot(u,b),y=6170;if(x>149e3+y)return;const k=-((x+y)**2)/12742e3,w=4080-Math.max(0,x-y)**2/12742e3;for(let M=0;M<4;M++){const E=l[M],P=E.normal;if((P.x>=0?m+so:m)*P.x+(P.y>=0?w:k)*P.y+(P.z>=0?v+Ht:v)*P.z+E.constant<0)return}this.active[n++]=p*Pt+g};for(let p=fs-1;p>=0;p--){for(let g=0;g<Math.min(Pt,a);g++)c(p,g);for(let g=Pt-1;g>=Math.max(0,a);g--)c(p,g)}const h=Math.abs(e.projectionMatrix.elements[5])*(o>23500?2.76:o>15200?1.75:1),{first:d,count:f}=Ut[h<2.37?0:h<5.42?1:h<13.6?2:3];t.setDrawRange(d,f),t.instanceCount=n}}const rn=`
uniform sampler2D heightField;
const vec2 origin=vec2(${De.west}.,${De.north}.);
const vec2 extent=vec2(${so*fs}.,${Ht*Pt}.);
float levelAt(vec2 st){
  float t=textureLod(heightField,st,0.).r;
  return 4080.*t*t;
}
`,ic=`
${rn}
uniform ivec4 activeTiles[${nn/4}];
varying vec3 line;
varying vec2 st;
void main(){
  int tile=activeTiles[gl_InstanceID/4][gl_InstanceID%4];
  vec2 base=vec2(float(tile/${Pt}),float(tile%${Pt}))*vec2(${so}.,${Ht}.);
  st=(base+position.xz)/extent;
  vec2 p=origin+extent*st;
  // A short underlap with the east edge prevents a daylight slit
  // between the streamed world and this more distant representation.
  float seam=1.-smoothstep(0.,216.,st.x*extent.x);
  line=vec3(p.x-348.*seam,levelAt(st)-196.*seam,p.y)-cameraPosition;
  line.y-=dot(line.xz,line.xz)/12742000.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*line,1.);
  gl_Position=clip;
  ${si}
}`,ac=`
${rn}
${as}
${hs}
${ds}
uniform sampler2D meadow,gravel;
${ns}
varying vec3 line;
varying vec2 st;
void main(){
  vec3 look=normalize(line);
  float d=length(line);
  float solar=max(0.,dot(look,sunDirection));
  float band=clamp(log2(max(56.,length(dFdx(look))*d)/83.),0.,2.43);
  vec3 sampleField=textureLod(heightField,st,band).rgb;
  vec2 slope=sampleField.gb*2.-1.;
  vec3 up=vec3(slope.x,sqrt(max(.02,1.-dot(slope,slope))),slope.y);
  float ndl=dot(up,sunDirection);
  float elevation=levelAt(st);
  float ground=line.y+cameraPosition.y;
  float light=1.;
  // Six samples along the solar ray cast relief into its own gullies.
  if(ndl>0.&&d<113000.){
    float stride=123.;
    for(int i=0;i<6;i++){
      float rise=levelAt(st+sunDirection.xz*stride/extent)-elevation;
      light=min(light,smoothstep(-.095,.048,sunDirection.y-rise/stride));
      stride*=1.97;
    }
  }
  vec3 farAir;
  vec3 air=pathRadiance(d,solar,dusk,sunTint,horizon,farAir);
  float woods=(1.-smoothstep(480.,1310.,elevation))*(1.-smoothstep(.28,.8,length(slope)));
  vec3 rock=mix(vec3(.037,.059,.098),vec3(.093,.091,.117),dusk);
  vec3 land=mix(rock,vec3(.036,.059,.046),woods);
  vec3 direct=mix(vec3(.268,.273,.315),vec3(.184,.211,.123),woods);
  light*=sunThroughCloud(line+cameraPosition,sunDirection);
  vec3 mountain=land*fillTint*(.32+.48*up.y+.18*ndl)+sunTint*direct*max(ndl,0.)*light;
  float join=1.-smoothstep(35370.,50100.,line.x+cameraPosition.x);
  vec2 point=origin+extent*st;
  vec2 dx=dFdx(point),dy=dFdy(point);
  if(join>0.){
    vec3 pasture=hillPasture(point,elevation,meadow,gravel,dx,dy);
    float sunny=max(0.,ndl)*light;
    vec3 hemi=mix(vec3(.215,.275,.389),vec3(.277,.245,.307),dusk);
    float intensity=mix(mix(2.096,1.703,1.-smoothstep(.22,.47,sunDirection.y)),1.646,dusk);
    vec3 local=pasture*(hemi*fillTint+sunTint*intensity*sunny);
    mountain=mix(mountain,local,join);
  }
  float weight=mix(1.,smoothstep(-540.,1060.,ground),smoothstep(19300.,72400.,d));
  weight*=1.-smoothstep(113000.,149000.,d);
  weight*=1.-smoothstep(102000.,132000.,abs(line.z+cameraPosition.z));
  vec3 transmission=valleyAir(cameraPosition,line,d,sunDirection.y,dusk);
  vec3 terrain=mix(air,mountain,transmission*(1.-.22*pow(solar,15.)));
  gl_FragColor=vec4(mix(farAir,terrain,weight),1.);
}`;function nc(r,e,t,s){e.flipY=!1,e.anisotropy=1,e.wrapS=e.wrapT=Ao;const o=new sc,i=new wt({name:"Ephel Duath · atmospheric horizon",vertexShader:ic,fragmentShader:ac,uniforms:{cloudMap:r.cloudMap,cloudStrength:r.cloudStrength,...r.lightUniforms,heightField:{value:e},meadow:{value:t},gravel:{value:s},activeTiles:{value:o.active}},depthWrite:!1,side:Ne}),a=oc(),l=new ke(a,i);return l.name="Ephel Duath beyond Ithilien",l.renderOrder=10001,l.frustumCulled=!1,l.layers.enable(2),l.onBeforeRender=(n,c,h)=>o.update(h,a),l}const rc=`// Stereographic coordinates keep the stars fixed on the sky as the eye
// rotates. There is no longitude seam or singularity above the horizon.
vec3 starSeed(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}

// A continuous height field on the visible face gives the mare patches
// a broken rim when the telescope resolves the disc.
float lunarField(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 h=fract(sin(dot(cell,vec2(1.,67.))+vec4(0.,1.,67.,68.))*4375.71);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}

vec3 celestialLights(vec3 d){
  vec2 chart=76.*d.xz/(1.+max(0.,d.y));
  vec3 seed=starSeed(floor(chart));
  vec2 offset=fract(chart)-(.15+.7*seed.xy);
  float pixel=max(length(dFdx(chart)),length(dFdy(chart)));
  float size=clamp(pixel*(.36+.19*seed.z),.008,.109);
  float magnitude=pow(seed.z,14.);
  float star=magnitude*exp(-dot(offset,offset)/(size*size));
  float radius=length(d-sunDirection);
  float edge=max(.00004,.62*fwidth(radius));
  vec3 colour=mix(vec3(.68,.81,1.),vec3(1.,.88,.69),seed.x);
  vec3 sky=colour*star*smoothstep(.012,.139,d.y)*smoothstep(.032,.19,radius);

  // Resolve the lunar limb under magnification and keep the disc behind
  // the same scenery and distant cloud banks as the rest of the sky.
  const float moon=.0056;
  if(radius<moon+edge){
    vec3 axis=normalize(cross(sunDirection,vec3(0.,1.,0.)));
    vec2 uv=vec2(dot(d,axis),dot(d,cross(axis,sunDirection)))/moon;
    float depth=sqrt(max(0.,1.-dot(uv,uv)));
    float phase=smoothstep(-.012,.075,depth*.84+uv.x*.54);
    vec2 p=uv*(3.28-1.09*depth)+vec2(7.81,4.27);
    float terrain=.58*lunarField(p)+.27*lunarField(p*2.83)+.15*lunarField(p*7.47);
    float maria=smoothstep(.47,.67,terrain);
    float detail=1.-smoothstep(.012,.116,edge/moon);
    float face=(.58+.42*depth)*mix(.87,1.-.77*maria,detail);
    sky+=vec3(2.84,2.81,2.70)*face*phase*(1.-smoothstep(moon-edge,moon+edge,radius));
  }
  return sky;
}
`,lc={morning:{key:16764048,strength:5.35,sky:11589109,ground:11245180,ambient:1.02,horizon:12835309},daylight:{key:16771015,strength:6.59,sky:11589109,ground:11245180,ambient:1.19,horizon:12835309},evening:{key:16756328,strength:5.17,sky:9479897,ground:9859423,ambient:.99,horizon:16042143},night:{key:12045567,strength:1.08,sky:9546481,ground:8949679,ambient:.52,horizon:3952764}},cc=`
varying vec3 vDirection;
void main(){
  vDirection=position;
  // A rotation-only sky works in both the eye and the reflected camera.
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p;
  ${si}
}`,hc=`
varying vec3 vDirection;
${ni}
${ri}
${rc}
void main(){
  vec3 d=normalize(vDirection);
  if(night){
    vec3 sky=moonlitSky(d)+celestialLights(d);
    gl_FragColor=vec4(cloudRadiance(d,cameraPosition,0.,sky,horizon,max(0.,dot(d,sunDirection))),1.);
    return;
  }
  vec3 sky=skyRadiance(d,0.);
  // Solar diameter ~32 arcminutes. High radiance is retained through the
  // bloom and anamorphic passes, above the range of the display.
  float r=length(d-sunDirection);
  float edge=max(.00012,fwidth(r)*.75);
  if(r<.34){
    float direct=clearDisc(cameraPosition,sunDirection);
    vec3 veiled=horizon*.81+sunTint*.326;
    sky=mix(sky,veiled,(1.-direct)*(1.-smoothstep(.04,.34,r)));
    sky+=sunTint*85.*direct*(1.-smoothstep(.00465-edge,.00465+edge,r));
  }
  gl_FragColor=vec4(sky,1.);
}`;class dc{sun=new ei;hemisphere=new ga;sky;light=new Wr;country;east;preset="daylight";revision=0;districtDirty=!1;closeToGround=!1;anchor=new F(0,110,0);skies;skyVersion=0;bankVersion=0;shadeVersion=0;focus=new F;landscapeRevision=0;region;hallRevision=0;constructor(e,t){this.skies={day:t("morning-sky"),dusk:t("dusk-sky")},this.light.cumulusMap.value=t("cumulus"),this.light.cumulusMap.value.premultiplyAlpha=!0;for(const n of[...Object.values(this.skies),this.light.cumulusMap.value])n.wrapT=Ao;this.country=Z0(this.light,t("country"),t("meadow-color",!0),t("scree-color",!0)),this.east=nc(this.light,t("ephel"),t("meadow-color",!0),t("scree-color",!0));const s=n=>{const c=t(n);return c.generateMipmaps=c.flipY=!1,c.minFilter=Wo,c.anisotropy=1,c};this.light.cumulusShade.value=s("cumulus-shade");const o=s("river-light");o.wrapS=o.wrapT=Ao,this.light.riverLight.value=o,this.light.hallTransfer.value=s("hall-light"),this.light.cityTransfer.value=s("city-light");const i=s("lamplight");i.minFilter=i.magFilter=os,this.light.lamplight.value=i;const a=new wt({vertexShader:cc,fragmentShader:hc,uniforms:{...this.light},side:or,depthWrite:!1,blending:Xs});this.sky=new ke(new sr(1,32,20),a),this.sky.frustumCulled=!1,this.sky.name="Sky hemisphere",this.sky.renderOrder=1e4;for(const n of[this.sky,this.hemisphere,this.sun])n.layers.enable(2),n.layers.enable(Gt),n.layers.enable(rs);this.east.layers.enable(Gt),this.country.layers.enable(Gt),e.add(this.country,this.east,this.sky,this.hemisphere,this.sun,this.sun.target),this.sun.castShadow=!0;const l=this.sun.shadow;l.camera.left=l.camera.bottom=-432,l.camera.right=l.camera.top=432,l.camera.near=2,l.camera.far=3300,l.normalBias=.13,l.bias=-35e-6,l.radius=1.5,l.autoUpdate=!1,this.setPreset("daylight")}setQuality(e){const t=e==="high"?4096:e==="balanced"?3072:1536,s=this.sun.shadow;s.mapSize.x!==t&&(s.mapSize.set(t,t),s.normalBias=410/t,s.map?.dispose(),s.map=null,this.landscapeChanged())}setPreset(e){this.preset=e;const t=e==="evening",s=e==="night",o=this.light,i=lc[e],a=t?this.skies.dusk:this.skies.day;this.skyVersion=a.version,this.bankVersion=o.cumulusMap.value.version,this.shadeVersion=o.cumulusShade.value.version,o.skyMap.value=a,o.dusk.value=t?1:0,o.night.value=s,s?o.fillTint.value.setRGB(.091,.123,.234):o.fillTint.value.setScalar(1),o.horizon.value.set(i.horizon),this.sun.color.set(i.key),this.sun.intensity=i.strength,o.sunTint.value.copy(this.sun.color).multiplyScalar(s?.098:1);const[l,n]=L0[e],c=Z.degToRad(l);o.skyAngles.value.set(n/90,(t?4.6142578:47.878418)/90),o.sunDirection.value.set(Math.cos(c),Math.tan(Z.degToRad(n)),Math.sin(c)).normalize(),this.hemisphere.groundColor.set(i.ground),this.hemisphere.color.set(i.sky),this.hemisphere.intensity=i.ambient,this.placeSun()}placeSun(e=!1){this.sun.target.position.copy(this.anchor),this.sun.position.copy(this.anchor).addScaledVector(this.light.sunDirection.value,1650),e?this.shadowsChanged():this.landscapeChanged()}update(e,t){this.light.time.value=t;const s=this.light.skyMap.value,o=this.light.cumulusMap.value,i=this.light.cumulusShade.value;s&&o&&i&&(this.skyVersion!==s.version||this.bankVersion!==o.version||this.shadeVersion!==i.version)&&(this.skyVersion=s.version,this.bankVersion=o.version,this.shadeVersion=i.version,this.hallRevision++,this.shadowsChanged());const a=e.position;if(a.x*a.x+a.z*a.z<1870*1870){if(this.anchor.x===0&&this.anchor.z===0)return;this.anchor.set(0,110,0)}else{const l=Z.clamp(85+Math.max(0,a.y)*1.55,84,1220);if(e.getWorldDirection(this.focus).multiplyScalar(l).add(a),this.focus.y=Z.clamp(this.focus.y,28,350),this.focus.distanceToSquared(this.anchor)<45796)return;this.anchor.copy(this.focus).multiplyScalar(1/64).round().multiplyScalar(64)}this.placeSun(!0)}landscapeChanged(){this.landscapeRevision++,this.shadowsChanged()}districtChanged(){this.districtDirty=!0}settleDistricts(){this.districtDirty&&this.shadowsChanged()}shadowsChanged(){this.districtDirty=!1,this.sun.shadow.needsUpdate=!0,this.revision++}dispose(){this.country.removeFromParent(),this.country.geometry.dispose(),this.country.material.dispose(),this.east.removeFromParent(),this.east.geometry.dispose(),this.east.material.dispose(),this.sky.removeFromParent(),this.hemisphere.removeFromParent(),this.sun.removeFromParent(),this.sun.target.removeFromParent(),this.sky.geometry.dispose(),this.sky.material.dispose(),this.sun.dispose()}}class fc{constructor(e=new F(0,0,0),t=new F(0,1,0),s=1){this.start=e,this.end=t,this.radius=s}clone(){return new this.constructor().copy(this)}set(e,t,s){return this.start.copy(e),this.end.copy(t),this.radius=s,this}copy(e){return this.start.copy(e.start),this.end.copy(e.end),this.radius=e.radius,this}getCenter(e){return e.copy(this.end).add(this.start).multiplyScalar(.5)}translate(e){return this.start.add(e),this.end.add(e),this}intersectsBox(e){return ws(this.start.x,this.start.y,this.end.x,this.end.y,e.min.x,e.max.x,e.min.y,e.max.y,this.radius)&&ws(this.start.x,this.start.z,this.end.x,this.end.z,e.min.x,e.max.x,e.min.z,e.max.z,this.radius)&&ws(this.start.y,this.start.z,this.end.y,this.end.z,e.min.y,e.max.y,e.min.z,e.max.z,this.radius)}}function ws(r,e,t,s,o,i,a,l,n){return(o-r<n||o-t<n)&&(r-i<n||t-i<n)&&(a-e<n||a-s<n)&&(e-l<n||s-l<n)}const fo=new F,po=new F,jo=new F,uo=new F,at=new Js,ks=new Ta,pc=new Ta,Fo=new ct,mo=new fc,uc=new F,mc=new F,gc=new F,vc=1e-10;function bc(r,e,t=null,s=null){const o=uc.copy(r.end).sub(r.start),i=mc.copy(e.end).sub(e.start),a=gc.copy(e.start).sub(r.start),l=o.dot(i),n=o.dot(o),c=i.dot(i),h=i.dot(a),d=o.dot(a);let f,p;const g=n*c-l*l;if(Math.abs(g)<vc){const m=-h/c,v=(l-h)/c;Math.abs(m-.5)<Math.abs(v-.5)?(f=0,p=m):(f=1,p=v)}else f=(h*l+d*c)/g,p=(f*l-h)/c;p=Math.max(0,Math.min(1,p)),f=Math.max(0,Math.min(1,f)),t&&t.copy(o).multiplyScalar(f).add(r.start),s&&s.copy(i).multiplyScalar(p).add(e.start)}class fi{constructor(e){this.box=e,this.bounds=new yt,this.layers=new ir,this.trianglesPerLeaf=8,this.maxLevel=16,this.subTrees=[],this.triangles=[]}addTriangle(e){return this.bounds.min.x=Math.min(this.bounds.min.x,e.a.x,e.b.x,e.c.x),this.bounds.min.y=Math.min(this.bounds.min.y,e.a.y,e.b.y,e.c.y),this.bounds.min.z=Math.min(this.bounds.min.z,e.a.z,e.b.z,e.c.z),this.bounds.max.x=Math.max(this.bounds.max.x,e.a.x,e.b.x,e.c.x),this.bounds.max.y=Math.max(this.bounds.max.y,e.a.y,e.b.y,e.c.y),this.bounds.max.z=Math.max(this.bounds.max.z,e.a.z,e.b.z,e.c.z),this.triangles.push(e),this}calcBox(){return this.box=this.bounds.clone(),this.box.min.x-=.01,this.box.min.y-=.01,this.box.min.z-=.01,this}split(e){if(!this.box)return;const t=[],s=po.copy(this.box.max).sub(this.box.min).multiplyScalar(.5);for(let i=0;i<2;i++)for(let a=0;a<2;a++)for(let l=0;l<2;l++){const n=new yt,c=fo.set(i,a,l);n.min.copy(this.box.min).add(c.multiply(s)),n.max.copy(n.min).add(s),t.push(new fi(n))}let o;for(;o=this.triangles.pop();)for(let i=0;i<t.length;i++)t[i].box.intersectsTriangle(o)&&t[i].triangles.push(o);for(let i=0;i<t.length;i++){const a=t[i].triangles.length;a>this.trianglesPerLeaf&&e<this.maxLevel&&t[i].split(e+1),a!==0&&this.subTrees.push(t[i])}return this}build(){return this.calcBox(),this.split(0),this}getRayTriangles(e,t){for(let s=0;s<this.subTrees.length;s++){const o=this.subTrees[s];if(e.intersectsBox(o.box))if(o.triangles.length>0)for(let i=0;i<o.triangles.length;i++)t.indexOf(o.triangles[i])===-1&&t.push(o.triangles[i]);else o.getRayTriangles(e,t)}}triangleCapsuleIntersect(e,t){t.getPlane(at);const s=at.distanceToPoint(e.start)-e.radius,o=at.distanceToPoint(e.end)-e.radius;if(s>0&&o>0||s<-e.radius&&o<-e.radius)return!1;const i=Math.abs(s/(Math.abs(s)+Math.abs(o))),a=fo.copy(e.start).lerp(e.end,i);if(t.containsPoint(a))return{normal:at.normal.clone(),point:a.clone(),depth:Math.abs(Math.min(s,o))};const l=e.radius*e.radius,n=ks.set(e.start,e.end),c=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let h=0;h<c.length;h++){const d=pc.set(c[h][0],c[h][1]);if(bc(n,d,jo,uo),jo.distanceToSquared(uo)<l)return{normal:jo.clone().sub(uo).normalize(),point:uo.clone(),depth:e.radius-jo.distanceTo(uo)}}return!1}triangleSphereIntersect(e,t){if(t.getPlane(at),!e.intersectsPlane(at))return!1;const s=Math.abs(at.distanceToSphere(e)),o=e.radius*e.radius-s*s,i=at.projectPoint(e.center,fo);if(t.containsPoint(e.center))return{normal:at.normal.clone(),point:i.clone(),depth:Math.abs(at.distanceToSphere(e))};const a=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let l=0;l<a.length;l++){ks.set(a[l][0],a[l][1]),ks.closestPointToPoint(i,!0,po);const n=po.distanceToSquared(e.center);if(n<o)return{normal:e.center.clone().sub(po).normalize(),point:po.clone(),depth:e.radius-Math.sqrt(n)}}return!1}getSphereTriangles(e,t){for(let s=0;s<this.subTrees.length;s++){const o=this.subTrees[s];if(e.intersectsBox(o.box))if(o.triangles.length>0)for(let i=0;i<o.triangles.length;i++)t.indexOf(o.triangles[i])===-1&&t.push(o.triangles[i]);else o.getSphereTriangles(e,t)}}getCapsuleTriangles(e,t){for(let s=0;s<this.subTrees.length;s++){const o=this.subTrees[s];if(e.intersectsBox(o.box))if(o.triangles.length>0)for(let i=0;i<o.triangles.length;i++)t.indexOf(o.triangles[i])===-1&&t.push(o.triangles[i]);else o.getCapsuleTriangles(e,t)}}sphereIntersect(e){Fo.copy(e);const t=[];let s,o=!1;this.getSphereTriangles(e,t);for(let i=0;i<t.length;i++)(s=this.triangleSphereIntersect(Fo,t[i]))&&(o=!0,Fo.center.add(s.normal.multiplyScalar(s.depth)));if(o){const i=Fo.center.clone().sub(e.center),a=i.length();return{normal:i.normalize(),depth:a}}return!1}capsuleIntersect(e){mo.copy(e);const t=[];let s,o=!1;this.getCapsuleTriangles(mo,t);for(let i=0;i<t.length;i++)(s=this.triangleCapsuleIntersect(mo,t[i]))&&(o=!0,mo.translate(s.normal.multiplyScalar(s.depth)));if(o){const i=mo.getCenter(new F).sub(e.getCenter(fo)),a=i.length();return{normal:i.normalize(),depth:a}}return!1}rayIntersect(e){const t=[];let s,o,i=1e100;this.getRayTriangles(e,t);for(let a=0;a<t.length;a++){const l=e.intersectTriangle(t[a].a,t[a].b,t[a].c,!0,fo);if(l){const n=l.sub(e.origin).length();i>n&&(o=l.clone().add(e.origin),i=n,s=t[a])}}return i<1e100?{distance:i,triangle:s,position:o}:!1}fromGraphNode(e){return e.updateWorldMatrix(!0,!0),e.traverse(t=>{if(t.isMesh===!0&&this.layers.test(t.layers)){let s,o=!1;t.geometry.index!==null?(o=!0,s=t.geometry.toNonIndexed()):s=t.geometry;const i=s.getAttribute("position");for(let a=0;a<i.count;a+=3){const l=new F().fromBufferAttribute(i,a),n=new F().fromBufferAttribute(i,a+1),c=new F().fromBufferAttribute(i,a+2);l.applyMatrix4(t.matrixWorld),n.applyMatrix4(t.matrixWorld),c.applyMatrix4(t.matrixWorld),this.addTriangle(new Sa(l,n,c))}o&&s.dispose()}}),this.build(),this}clear(){return this.box=null,this.bounds.makeEmpty(),this.subTrees.length=0,this.triangles.length=0,this}}function ln(r){const e=new DataView(r);if(r.byteLength<16||e.getUint32(0,!0)!==826496077||e.getUint32(4,!0)!==1)throw new Error("The collision index is invalid.");const t=e.getUint32(8,!0),s=e.getUint32(12,!0),o=16+t*40+s*36;if(!t||!s||o>256*1048576)throw new Error("Invalid collision index dimensions.");return o}async function xc(r){const e=r.getReader(),t=[];let s;for(;t.length<2;){const n=await e.read();if(n.done)throw new Error("The collision index is missing.");const c=Math.min(2-t.length,n.value.length);t.push(...n.value.subarray(0,c)),s=n.value.subarray(c)}const o=new ReadableStream({start(n){n.enqueue(new Uint8Array(t)),s?.length&&n.enqueue(s),s=void 0},async pull(n){const c=await e.read();c.done?n.close():n.enqueue(c.value)},cancel:n=>e.cancel(n)}),i=t[0]===31&&t[1]===139?o.pipeThrough(new DecompressionStream("gzip")):o;let a=new Uint8Array(16),l=0;if(await i.pipeTo(new WritableStream({write(n){if(l<16){const c=Math.min(16-l,n.length);if(a.set(n.subarray(0,c),l),l+=c,l<16)return;const h=a;a=new Uint8Array(ln(h.buffer)),a.set(h),n=n.subarray(c)}if(l+n.length>a.length)throw new Error("The collision index is too long.");a.set(n,l),l+=n.length}})),l!==a.length||l<16)throw new Error("The collision index is incomplete.");return a.buffer}class yc{constructor(e,t=1.15){this.bounds=e,this.radius=t,this.sphere=new ct(new F,t)}ready=!1;octree=new fi;sphere;step=new F;triangles=[];closest=new F;separation=new F;contact={normal:new F,depth:0};hierarchy;stack=[];candidateIndices=[];triangle=new Sa;sight=new za;cell=new yt;contacts=0;build(e){this.hierarchy=void 0,e.updateWorldMatrix(!0,!0),this.octree.fromGraphNode(e),this.ready=!0}loadIndex(e){if(e.byteLength!==ln(e))throw new Error("The collision index is incomplete.");const t=new DataView(e),s=t.getUint32(8,!0),o=t.getUint32(12,!0);this.hierarchy={boxes:new Float32Array(e,16,s*6),nodes:new Int32Array(e,16+s*24,s*4),positions:new Float32Array(e,16+s*40,o*9)},this.ready=!0}move(e,t,s){if(!this.ready)return!1;const o=Math.max(1,Math.ceil(t.length()/(this.radius*.55)));this.step.copy(t).divideScalar(o);let i=!1;for(let n=0;n<o;n++){e.add(this.step);for(let c=0;c<4;c++){this.sphere.center.copy(e);const h=this.intersection();if(!h||h.depth<=0)break;i=!0,this.contacts++,e.addScaledVector(h.normal,h.depth+.002);const d=this.step.dot(h.normal);if(d<0&&this.step.addScaledVector(h.normal,-d),s){const f=s.dot(h.normal);f<0&&s.addScaledVector(h.normal,-f)}}}const a=this.bounds.min,l=this.bounds.max;return e.x=Math.max(a[0]+this.radius,Math.min(l[0]-this.radius,e.x)),e.y=Math.max(-3.3,Math.min(l[1],e.y)),e.z=Math.max(a[2]+this.radius,Math.min(l[2]-this.radius,e.z)),i}intersects(e){return this.ready?(this.sphere.center.copy(e),!!this.intersection()):!1}occluded(e,t){const s=e.distanceTo(t)-.065;if(!this.ready||s<=0)return!1;const o=this.sight,i=this.closest,a=s*s;if(o.origin.copy(e),o.direction.subVectors(t,e).normalize(),!this.hierarchy){this.triangles.length=0,this.octree.getRayTriangles(o,this.triangles);for(const{a:f,b:p,c:g}of this.triangles)if(o.intersectTriangle(f,p,g,!1,i)&&e.distanceToSquared(i)<a)return!0;return!1}const{boxes:l,nodes:n,positions:c}=this.hierarchy,h=this.cell,d=this.triangle;for(this.stack.length=0,this.stack.push(0);this.stack.length;){const f=this.stack.pop(),p=f*6,g=f*4;if(h.min.fromArray(l,p),h.max.fromArray(l,p+3),!(!h.containsPoint(e)&&(!o.intersectBox(h,i)||e.distanceToSquared(i)>a))){if(n[g]>=0){this.stack.push(n[g],n[g+1]);continue}for(let m=n[g+2],v=m+n[g+3];m<v;m++)if(d.a.fromArray(c,m*9),d.b.fromArray(c,m*9+3),d.c.fromArray(c,m*9+6),o.intersectTriangle(d.a,d.b,d.c,!1,i)&&e.distanceToSquared(i)<a)return!0}}return!1}intersection(){if(this.contact.depth=0,this.hierarchy){const{boxes:e,nodes:t,positions:s}=this.hierarchy,o=this.sphere.center;this.stack.length=0,this.stack.push(0),this.candidateIndices.length=0;const i=this.radius*this.radius;for(;this.stack.length;){const l=this.stack.pop(),n=l*6,c=l*4,h=Math.max(e[n]-o.x,0,o.x-e[n+3]),d=Math.max(e[n+1]-o.y,0,o.y-e[n+4]),f=Math.max(e[n+2]-o.z,0,o.z-e[n+5]);if(!(h*h+d*d+f*f>i)){if(t[c]>=0){this.stack.push(t[c],t[c+1]);continue}for(let p=t[c+2],g=p+t[c+3];p<g;p++)this.candidateIndices.push(p)}}const a=this.candidateIndices.length;for(let l=0;l<a;l++){const n=this.candidateIndices[l];this.triangle.a.fromArray(s,n*9),this.triangle.b.fromArray(s,n*9+3),this.triangle.c.fromArray(s,n*9+6),this.testTriangle(this.triangle)}this.candidateIndices.length=0}else{this.triangles.length=0,this.octree.getSphereTriangles(this.sphere,this.triangles);for(const e of this.triangles)this.testTriangle(e)}return this.contact.depth>1e-6?this.contact:!1}testTriangle(e){e.closestPointToPoint(this.sphere.center,this.closest),this.separation.subVectors(this.sphere.center,this.closest);const t=this.separation.length(),s=this.radius-t;s<=this.contact.depth||(this.contact.depth=s,t>1e-7?this.contact.normal.copy(this.separation).divideScalar(t):e.getNormal(this.contact.normal))}}const wc=2.28,kc=[[103.4,25.75],[102.628,25.75],[101.855,25.75],[101.083,25.75],[100.311,25.75],[99.539,25.75],[98.766,25.75],[97.994,25.75],[97.222,25.748],[96.453,25.683],[95.697,25.527],[94.965,25.283],[94.267,24.953],[93.614,24.542],[93.014,24.056],[92.476,23.503],[92.008,22.889],[91.616,22.224],[91.306,21.518],[91.082,20.779],[90.948,20.019],[90.905,19.248],[90.954,18.478],[91.095,17.719],[91.324,16.982],[91.64,16.278],[92.038,15.616],[92.511,15.007],[93.053,14.458],[93.657,13.977],[94.314,13.572],[95.015,13.248],[95.748,13.009],[96.506,12.859],[97.275,12.801],[98.048,12.8],[98.82,12.8],[99.592,12.8],[100.364,12.8],[101.137,12.8],[101.909,12.8],[102.681,12.8],[103.453,12.8],[104.226,12.8],[104.998,12.8],[105.77,12.8],[106.542,12.8],[107.315,12.8],[108.087,12.8],[108.859,12.8],[109.632,12.8],[110.404,12.8],[111.176,12.8],[111.948,12.8],[112.721,12.8],[113.493,12.8],[114.265,12.8],[115.037,12.8],[115.81,12.8],[116.582,12.8],[117.354,12.8],[118.126,12.8],[118.899,12.8],[119.671,12.8],[120.443,12.8],[121.216,12.8],[121.988,12.8],[122.76,12.8],[123.532,12.8],[124.305,12.8],[125.077,12.8],[125.849,12.8],[126.621,12.8],[127.394,12.8],[128.166,12.8],[128.938,12.8],[129.71,12.8],[130.483,12.8],[131.255,12.8],[132.027,12.8],[132.797,12.75],[133.556,12.608],[134.292,12.376],[134.995,12.056],[135.654,11.655],[136.26,11.177],[136.804,10.629],[137.278,10.02],[137.675,9.358],[137.99,8.654],[138.218,7.916],[138.355,7.157],[138.4,6.386],[138.352,5.616],[138.211,4.857],[137.98,4.121],[137.663,3.417],[137.262,2.757],[136.786,2.151],[136.239,1.605],[135.631,1.13],[134.971,.731],[134.267,.415],[133.53,.185],[132.77,.047],[132,0]],Mc=[[132,0],[131.543,0],[131.086,0],[130.629,0],[130.171,0],[129.714,0],[129.257,0],[128.8,0],[128.343,0],[127.886,0],[127.429,0],[126.971,0],[126.514,0],[126.057,0],[125.6,0],[125.143,0],[124.686,0],[124.229,0],[123.771,0],[123.314,0],[122.857,0],[122.4,0],[121.943,0],[121.486,0],[121.029,0],[120.571,0],[120.114,0],[119.657,0],[119.2,0],[118.743,0],[118.286,0],[117.829,0],[117.371,0],[116.914,0],[116.457,0],[116,0],[115.543,0],[115.086,0],[114.629,0],[114.171,0],[113.714,0],[113.257,0],[112.8,0],[112.343,0],[111.886,0],[111.429,0],[110.971,0],[110.514,0],[110.057,0],[109.6,0],[109.143,0],[108.686,0],[108.229,0],[107.771,0],[107.314,0],[106.857,0],[106.4,0],[105.943,0],[105.486,0],[105.029,0],[104.571,0],[104.114,0],[103.657,0],[103.2,0],[102.743,0],[102.286,0],[101.829,0],[101.371,0],[100.914,0],[100.457,0],[100,0],[99.543,0],[99.086,0],[98.629,0],[98.171,0],[97.714,0],[97.257,0],[96.8,0],[96.343,0],[95.886,0],[95.429,0],[94.971,0],[94.514,0],[94.057,0],[93.6,0],[93.143,0],[92.686,0],[92.229,0],[91.771,0],[91.314,0],[90.857,0],[90.4,0],[89.943,0],[89.486,0],[89.029,0],[88.571,0],[88.114,0],[87.657,0],[87.2,0],[86.743,0],[86.286,0],[85.829,0],[85.371,0],[84.914,0],[84.457,0],[84,0]],Tc=JSON.parse('[{"level":1,"box":[-181.246,-248.903,12,7.8,6.912574],"floors":6,"entry":[-171.6424,-243.3593,-174.9235,-247.8652],"roof":"across","raised":1,"height":24.569,"wing":[3.65,2.9,3]},{"level":1,"box":[-172.49,-254.323,8,9,6.879153],"floors":4,"entry":[-167.158,-246.4611,-169.594,-250.0529],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[-165.771,-259.11,8,8.4,6.852336],"floors":5,"entry":[-158.2367,-252.2815,-160.9054,-256.4528],"roof":"hipped-gable","raised":1,"height":22.705},{"level":1,"box":[-159.651,-262.574,5.6,9,6.829483],"floors":5,"entry":[-154.7152,-254.4564,-156.9699,-258.1647],"roof":"lantern","raised":0,"height":21.872},{"level":1,"box":[-148.767,-268.89,12,9,6.788532],"floors":4,"entry":[-140.2141,-262.7258,-142.3316,-266.5531],"roof":"across","raised":1,"height":19.873},{"level":1,"box":[-139.972,-274.245,8,7.8,6.75511],"floors":5,"entry":[-132.9998,-266.4506,-135.5237,-271.3956],"roof":"loggia","raised":1,"height":21.84,"wing":[2.88,2.9,3]},{"level":1,"box":[-131.118,-277.923,10.6,9,6.724001],"floors":4,"entry":[-127.0644,-269.3315,-128.9162,-273.2567],"roof":"paired","raised":1,"height":18.225},{"level":1,"box":[-121.97,-282.385,9.2,8.4,6.690909],"floors":5,"entry":[-118.084,-273.388,-120.0428,-277.9231],"roof":"across","raised":1,"height":22.63},{"level":1,"box":[-114.243,-285.275,6.8,9,6.664093],"floors":4,"entry":[-110.7111,-276.4559,-112.3246,-280.4849],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[-108.581,-288.44,5.6,7.2,6.643221],"floors":4,"entry":[-103.6059,-279.1965,-105.7702,-284.9459],"roof":"square","raised":1,"height":22.76},{"level":1,"box":[-98.324,-291.145,8,9,6.608875],"floors":5,"entry":[-95.2848,-282.1447,-96.6734,-286.2566],"roof":"hip","raised":0,"height":21.441},{"level":1,"box":[-90.076,-294.429,9.2,7.8,6.580077],"floors":6,"entry":[-84.1841,-285.6534,-85.8095,-290.9661],"roof":"across","raised":2,"height":26.459,"wing":[3.31,2.9,3]},{"level":1,"box":[-82.576,-295.998,5.6,9,6.555242],"floors":4,"entry":[-78.6735,-287.22,-79.8406,-291.4035],"roof":"gable","raised":1,"height":16.74},{"level":1,"box":[-71.771,-298.801,9.2,9,6.518915],"floors":5,"entry":[-66.5663,-290.265,-67.5836,-294.5003],"roof":"hip","raised":1,"height":23.538},{"level":1,"box":[-63.137,-300.744,8,9,6.490117],"floors":5,"entry":[-61.1854,-291.4467,-62.077,-295.6941],"roof":"loggia","raised":0,"height":21.84},{"level":1,"box":[-56.358,-302.698,5.6,7.8,6.467263],"floors":5,"entry":[-54.5094,-292.7688,-55.5235,-298.2152],"roof":"gable","raised":1,"height":20.056},{"level":1,"box":[-49.33,-303.315,8,9,6.44441],"floors":4,"entry":[-47.805,-293.938,-48.5017,-298.2217],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[-39.872,-304.702,10.6,9,6.4133],"floors":5,"entry":[-42.577,-294.7406,-43.1436,-299.0702],"roof":"across","raised":1,"height":22.262},{"level":1,"box":[-30.404,-306.094,8,8.4,6.382191],"floors":5,"entry":[-32.0881,-296.0662,-32.5776,-300.9939],"roof":"lantern","raised":0,"height":22.31},{"level":1,"box":[-19.248,-306.697,6.8,9,6.345863],"floors":5,"entry":[-18.6533,-297.2152,-18.9251,-301.5467],"roof":"gable","raised":1,"height":21.428},{"level":1,"box":[-11.018,-307.102,9.2,9,6.319047],"floors":5,"entry":[-10.6773,-297.6085,-10.8329,-301.9457],"roof":"hipped-gable","raised":2,"height":24.189},{"level":1,"box":[-1.562,-307.296,9.2,9,6.288267],"floors":5,"entry":[-1.5135,-297.7962,-1.5355,-302.1361],"roof":"hip","raised":2,"height":22.704},{"level":1,"box":[7.287,-307.214,8,9,6.25947],"floors":6,"entry":[7.0619,-297.7163,7.1648,-302.055],"roof":"round","raised":2,"height":28.479},{"level":1,"box":[19.048,-306.709,8,9,6.22116],"floors":6,"entry":[18.4592,-297.2274,18.7282,-301.559],"roof":"hip","raised":3,"height":26.406},{"level":1,"box":[26.737,-307.038,6.8,7.2,6.196326],"floors":6,"entry":[25.8343,-296.6773,26.367,-302.7942],"roof":"hipped-gable","raised":2,"height":24.657},{"level":1,"box":[34.96,-306.211,9.2,7.2,6.169509],"floors":6,"entry":[36.825,-295.5144,37.5232,-301.6305],"roof":"lantern","raised":1,"height":26.386,"wing":[3.31,3.5,3]},{"level":1,"box":[43.073,-304.569,6.8,8.4,6.142693],"floors":5,"entry":[41.7012,-294.8658,42.3929,-299.7571],"roof":"screen","raised":1,"height":20.385},{"level":1,"box":[49.469,-303.9,5.6,7.8,6.121821],"floors":4,"entry":[49.2273,-293.7031,50.1179,-299.1744],"roof":"round","raised":1,"height":21.017},{"level":1,"box":[58.564,-301.668,5.6,9,6.091438],"floors":5,"entry":[56.7531,-292.3421,57.5802,-296.6026],"roof":"slate","raised":1,"height":20.559},{"level":1,"box":[66.23,-301,9.2,7.2,6.066603],"floors":5,"entry":[65.6105,-290.4825,66.9309,-296.4836],"roof":"across","raised":0,"height":22.193,"wing":[3.31,3.5,3]},{"level":1,"box":[74.797,-298.677,8,7.8,6.037805],"floors":5,"entry":[73.7391,-288.5262,75.0858,-293.9036],"roof":"slate","raised":1,"height":19.918,"wing":[2.88,2.9,2]},{"level":1,"box":[111.132,-287.466,5.6,7.2,5.914291],"floors":4,"entry":[107.382,-277.766,109.5959,-283.493],"roof":"screen","raised":1,"height":17.045},{"level":1,"box":[117.891,-283.787,9.2,9,5.889456],"floors":6,"entry":[111.4083,-276.1757,113.0794,-280.1982],"roof":"loft","raised":2,"height":24.94},{"level":1,"box":[125.825,-281.345,6.8,7.2,5.86264],"floors":5,"entry":[121.5793,-271.8516,124.086,-277.4566],"roof":"porch","raised":2,"height":20.58},{"level":1,"box":[135.017,-276.05,6.8,9,5.828294],"floors":5,"entry":[130.8428,-267.5163,132.7497,-271.415],"roof":"gable","raised":1,"height":22.004},{"level":1,"box":[143.139,-272.266,10.6,8.4,5.799166],"floors":4,"entry":[138.5785,-263.5922,140.8773,-267.9647],"roof":"across","raised":1,"height":18.991},{"level":1,"box":[153.154,-266.416,12,9,5.761451],"floors":5,"entry":[148.4189,-258.1795,150.5819,-261.9421],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[162.487,-260.828,9.2,9,5.726048],"floors":5,"entry":[157.4643,-252.7644,159.7591,-256.4481],"roof":"hip","raised":0,"height":23.832},{"level":1,"box":[173.534,-253.976,9.2,8.4,5.683776],"floors":5,"entry":[168.0053,-245.8842,170.7922,-249.963],"roof":"screen","raised":1,"height":20.145},{"level":1,"box":[181.091,-248.273,9.2,9,5.652997],"floors":4,"entry":[175.4927,-240.5975,178.0503,-244.1038],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[187.683,-243.328,6.8,9,5.62618],"floors":5,"entry":[181.8808,-235.8055,184.5314,-239.242],"roof":"drum","raised":0,"height":22.539},{"level":1,"box":[195.811,-238.003,12,7.2,5.59474],"floors":5,"entry":[192.6568,-227.0863,196.5794,-231.8541],"roof":"loft","raised":1,"height":23.565,"wing":[3.65,3.5,3]},{"level":1,"box":[205.445,-228.933,6.8,8.4,5.551808],"floors":5,"entry":[198.8993,-221.6392,202.1987,-225.3158],"roof":"hipped-gable","raised":0,"height":22.044},{"level":1,"box":[211.303,-223.124,9.2,9,5.524991],"floors":6,"entry":[204.7706,-216.2263,207.7549,-219.3775],"roof":"gable","raised":2,"height":26.844},{"level":1,"box":[217.846,-218.015,6.8,7.2,5.498175],"floors":6,"entry":[210.4947,-210.6581,214.8347,-215.0014],"roof":"hipped-gable","raised":3,"height":24.775},{"level":1,"box":[226.339,-207.855,12,9,5.455242],"floors":7,"entry":[219.3421,-201.4296,222.5387,-204.3652],"roof":"hip","raised":3,"height":28.795},{"level":1,"box":[233.216,-201.029,6.8,7.8,5.423802],"floors":5,"entry":[226.6718,-193.1443,230.8717,-196.7646],"roof":"lantern","raised":0,"height":23.444},{"level":1,"box":[238.522,-194.704,9.2,7.8,5.396986],"floors":5,"entry":[231.7409,-187.0321,236.0361,-190.5383],"roof":"loft","raised":1,"height":21.64,"wing":[3.31,2.9,2]},{"level":1,"box":[246.057,-184.091,9.2,9,5.354714],"floors":5,"entry":[238.45,-178.3997,241.925,-180.9996],"roof":"gable","raised":0,"height":23.805},{"level":1,"box":[250.904,-177.427,6.8,9,5.327898],"floors":5,"entry":[243.1477,-171.9419,246.6912,-174.4477],"roof":"gable","raised":1,"height":21.131},{"level":1,"box":[254.893,-171.647,6.8,9,5.305044],"floors":4,"entry":[247.0133,-166.3408,250.6132,-168.7649],"roof":"square","raised":1,"height":21.213},{"level":1,"box":[258.672,-166.452,5.6,8.4,5.284172],"floors":5,"entry":[250.4311,-161.1493,254.5854,-163.8225],"roof":"hip","raised":0,"height":20.246},{"level":1,"box":[263.666,-157.841,6.8,9,5.251808],"floors":5,"entry":[254.6372,-154.4173,258.3652,-156.649],"roof":"slate","raised":1,"height":19.923},{"level":1,"box":[266.902,-152.304,5.6,9,5.230936],"floors":4,"entry":[258.6513,-147.5952,262.4208,-149.7462],"roof":"slate","raised":1,"height":16.431},{"level":1,"box":[270.55,-146.987,6.8,7.8,5.210064],"floors":6,"entry":[261.6753,-142.1649,266.5433,-144.8096],"roof":"hip","raised":2,"height":24.833},{"level":1,"box":[274.127,-139.543,9.2,8.4,5.183248],"floors":5,"entry":[266.7703,-132.3574,271.1868,-134.6056],"roof":"across","raised":2,"height":23.099},{"level":1,"box":[277.77,-132.143,6.8,8.4,5.156431],"floors":6,"entry":[268.9201,-127.9329,273.381,-130.0551],"roof":"slate","raised":1,"height":23.772},{"level":1,"box":[280.691,-125.082,8,9,5.131596],"floors":6,"entry":[272.014,-121.2155,275.9783,-122.982],"roof":"loggia","raised":2,"height":25.14},{"level":1,"box":[285.833,-114.463,8,7.8,5.093287],"floors":5,"entry":[276.457,-110.7085,281.5999,-112.768],"roof":"lantern","raised":0,"height":22.968,"wing":[2.88,2.9,3]},{"level":1,"box":[288.973,-105.414,10.6,8.4,5.062178],"floors":5,"entry":[279.7668,-102.0558,284.4076,-103.7488],"roof":"hipped-gable","raised":1,"height":22.282},{"level":1,"box":[291.827,-96.281,8,9,5.031068],"floors":4,"entry":[282.8058,-93.3044,286.9273,-94.6642],"roof":"loft","raised":1,"height":20.124},{"level":1,"box":[294.99,-89.265,6.8,7.2,5.006233],"floors":5,"entry":[285.5233,-84.6244,291.4048,-86.4041],"roof":"hip","raised":1,"height":20.654},{"level":1,"box":[296.248,-81.673,8,9,4.981398],"floors":4,"entry":[287.0895,-79.1482,291.2734,-80.3017],"roof":"loft","raised":1,"height":20.124},{"level":1,"box":[298.767,-74.436,6.8,7.8,4.956563],"floors":5,"entry":[288.9664,-71.9947,294.3421,-73.334],"roof":"hipped-gable","raised":1,"height":21.062},{"level":1,"box":[300.686,-63.412,8,9,4.920236],"floors":5,"entry":[291.9292,-58.8403,296.1875,-59.7384],"roof":"gable","raised":0,"height":21.628},{"level":1,"box":[303.164,-55.489,8,7.2,4.893419],"floors":5,"entry":[292.9336,-53.6169,298.9732,-54.7223],"roof":"drum","raised":1,"height":22.637,"wing":[2.88,3.5,3]},{"level":1,"box":[304.339,-46.692,9.2,7.8,4.864621],"floors":5,"entry":[294.3559,-45.1599,299.8319,-46.0001],"roof":"lantern","raised":0,"height":21.835,"wing":[3.31,2.9,3]},{"level":1,"box":[305.26,-37.872,8,8.4,4.835824],"floors":5,"entry":[295.8507,-34.0177,300.765,-34.6274],"roof":"square","raised":0,"height":23.314},{"level":1,"box":[306.763,-29.731,8,7.2,4.809007],"floors":6,"entry":[296.4111,-28.7282,302.5225,-29.3205],"roof":"loft","raised":1,"height":24.94},{"level":1,"box":[306.271,31.633,10.6,7.8,4.60947],"floors":5,"entry":[295.7894,34.5466,301.3265,35.1185],"roof":"round","raised":0,"height":27.589},{"level":1,"box":[305.256,42.495,10.6,7.2,4.574067],"floors":5,"entry":[294.9556,41.0612,301.037,41.9078],"roof":"loggia","raised":1,"height":21.84,"wing":[3.65,3.5,3]},{"level":1,"box":[302.9,51.818,8,9,4.542957],"floors":4,"entry":[293.5357,50.2158,297.8136,50.9476],"roof":"screen","raised":1,"height":17.202},{"level":1,"box":[301.729,61.334,10.6,7.8,4.511847],"floors":5,"entry":[291.8317,59.3218,297.2607,60.4254],"roof":"slate","raised":0,"height":20.587,"wing":[3.65,2.9,2]},{"level":1,"box":[299.661,72.045,10.6,7.2,4.476444],"floors":6,"entry":[289.5491,69.6142,295.519,71.0495],"roof":"drum","raised":1,"height":25.937,"wing":[3.65,3.5,2]},{"level":1,"box":[297.275,81.331,8,7.2,4.445335],"floors":5,"entry":[287.2437,78.5868,293.1661,80.2071],"roof":"across","raised":2,"height":22.049,"wing":[2.88,3.5,2]},{"level":1,"box":[292.753,94.412,12,8.4,4.400421],"floors":6,"entry":[283.4256,91.4045,288.1271,92.9208],"roof":"screen","raised":2,"height":23.18},{"level":1,"box":[289.923,103.669,6.8,7.8,4.368981],"floors":5,"entry":[280.4122,100.2687,285.6288,102.134],"roof":"hip","raised":0,"height":21.687},{"level":1,"box":[286.221,111.851,10.6,9,4.339853],"floors":5,"entry":[277.3731,108.3929,281.4154,109.9726],"roof":"porch","raised":2,"height":20.58},{"level":1,"box":[282.083,121.912,10.6,9,4.30445],"floors":5,"entry":[274.9152,114.4834,278.9234,116.2157],"roof":"slate","raised":1,"height":19.835},{"level":1,"box":[278.155,130.627,8,9,4.27334],"floors":5,"entry":[269.5556,126.5884,273.4839,128.4333],"roof":"lantern","raised":0,"height":23.519},{"level":1,"box":[273.466,142.14,9.2,7.2,4.233049],"floors":5,"entry":[263.4705,138.8097,268.9226,141.6435],"roof":"across","raised":0,"height":21.535,"wing":[3.31,3.5,2]},{"level":1,"box":[268.7,150.342,9.2,7.8,4.20227],"floors":5,"entry":[259.0739,146.8521,263.9126,149.5595],"roof":"loft","raised":1,"height":21.64,"wing":[3.31,2.9,2]},{"level":1,"box":[263.432,158.231,9.2,9,4.171491],"floors":4,"entry":[256.8535,150.7021,260.5875,152.9449],"roof":"slate","raised":1,"height":16.504},{"level":1,"box":[256.51,169.222,9.2,9,4.129219],"floors":5,"entry":[248.5799,163.9905,252.2026,166.3804],"roof":"lantern","raised":0,"height":22.31},{"level":1,"box":[252.228,175.539,5.6,9,4.104384],"floors":4,"entry":[245.228,168.9617,248.7929,171.4427],"roof":"lantern","raised":1,"height":19.01},{"level":1,"box":[247.792,181.749,9.2,9,4.079549],"floors":6,"entry":[240.1313,176.13,243.6309,178.6969],"roof":"screen","raised":1,"height":23.293},{"level":1,"box":[240.739,191.956,8,7.8,4.039258],"floors":6,"entry":[232.842,185.6595,237.1736,189.1134],"roof":"screen","raised":2,"height":23.649,"wing":[2.88,2.9,2]},{"level":1,"box":[235.276,198.149,8,8.4,4.012442],"floors":6,"entry":[227.7801,191.836,231.5586,195.0182],"roof":"hip","raised":1,"height":26.592},{"level":1,"box":[230.103,204.586,8,7.8,3.985625],"floors":6,"entry":[222.5545,197.8745,226.6947,201.5556],"roof":"screen","raised":2,"height":23.649,"wing":[2.88,2.9,2]},{"level":1,"box":[223.68,210.715,9.2,9,3.956828],"floors":6,"entry":[218.856,201.9577,222.0265,204.9444],"roof":"gable","raised":1,"height":25.94},{"level":1,"box":[217.52,217.068,8,9,3.92803],"floors":5,"entry":[212.6702,208.4615,215.7507,211.5356],"roof":"gable","raised":1,"height":21.953},{"level":1,"box":[212.034,223.257,8,7.8,3.901213],"floors":5,"entry":[205.0789,215.934,208.894,219.951],"roof":"hip","raised":0,"height":21.504,"wing":[2.88,2.9,3]},{"level":1,"box":[202.932,230.764,8,9,3.862904],"floors":5,"entry":[196.6582,223.63,199.5242,226.8891],"roof":"hip","raised":1,"height":21.441},{"level":1,"box":[198.184,236.03,5.6,7.2,3.840051],"floors":4,"entry":[191.4966,228.0655,195.4449,232.7678],"roof":"hip","raised":1,"height":16.456},{"level":1,"box":[192.262,240.879,9.2,7.2,3.815216],"floors":5,"entry":[184.4778,233.7793,188.3109,238.5818],"roof":"across","raised":1,"height":22.633,"wing":[3.31,3.5,2]},{"level":1,"box":[184.705,245.596,8,9,3.786418],"floors":5,"entry":[176.857,239.5965,179.4727,243.0745],"roof":"loft","raised":0,"height":21.762},{"level":1,"box":[179.22,249.996,5.6,8.4,3.763565],"floors":5,"entry":[173.5099,242.0313,176.3881,246.0462],"roof":"gable","raised":1,"height":20.48},{"level":1,"box":[168.67,256.873,12,9,3.722614],"floors":6,"entry":[163.4557,248.9318,165.8379,252.5597],"roof":"hip","raised":3,"height":25.42},{"level":1,"box":[160.461,263.134,8,7.2,3.689192],"floors":6,"entry":[155.0464,254.2547,158.2431,259.4969],"roof":"across","raised":2,"height":25.158,"wing":[2.88,3.5,2]},{"level":1,"box":[153.955,265.953,5.6,9,3.666339],"floors":4,"entry":[149.1958,257.7314,151.3701,261.4874],"roof":"gable","raised":1,"height":16.657},{"level":1,"box":[147.982,269.665,8,8.4,3.643485],"floors":6,"entry":[143.2673,261.0734,145.6439,265.4042],"roof":"hip","raised":1,"height":26.592},{"level":1,"box":[140.293,274.081,9.2,7.8,3.614688],"floors":4,"entry":[134.2153,265.8404,136.7417,270.776],"roof":"across","raised":1,"height":18.309,"wing":[3.31,2.9,2]},{"level":1,"box":[131.663,277.997,9.2,8.4,3.583908],"floors":4,"entry":[124.69,270.439,126.8112,274.9178],"roof":"across","raised":1,"height":19.774},{"level":1,"box":[120.593,283.627,8,7.2,3.543618],"floors":5,"entry":[116.5239,274.0566,118.9264,279.707],"roof":"across","raised":0,"height":22.074,"wing":[2.88,3.5,2]},{"level":1,"box":[113.181,285.698,6.8,9,3.518783],"floors":5,"entry":[109.6826,276.8656,111.281,280.9005],"roof":"gable","raised":1,"height":22.305},{"level":1,"box":[81.36,297.267,5.6,7.2,3.408743],"floors":5,"entry":[78.6144,287.2362,80.2353,293.1584],"roof":"walk","raised":0,"height":19.791},{"level":1,"box":[74.919,298.028,6.8,9,3.387871],"floors":4,"entry":[72.6026,288.8143,73.6607,293.0234],"roof":"hip","raised":1,"height":17.848},{"level":1,"box":[67.495,299.796,8,9,3.363036],"floors":5,"entry":[65.4083,290.5281,66.3615,294.7622],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[54.772,302.989,10.6,7.8,3.320434],"floors":6,"entry":[52.9755,293.0502,53.961,298.5019],"roof":"loggia","raised":2,"height":25.14,"wing":[3.65,2.9,3]},{"level":1,"box":[45.969,304.752,6.8,7.2,3.291306],"floors":5,"entry":[42.7365,294.7175,43.653,300.7937],"roof":"round","raised":1,"height":27.314},{"level":1,"box":[38.275,304.907,8,9,3.266471],"floors":6,"entry":[37.0922,295.481,37.6327,299.7872],"roof":"gable","raised":1,"height":26.494},{"level":1,"box":[30.174,306.719,8,7.2,3.239655],"floors":6,"entry":[27.7226,296.5068,28.3241,302.6208],"roof":"across","raised":2,"height":25.804,"wing":[2.88,3.5,2]},{"level":1,"box":[21.268,306.563,9.2,9,3.210857],"floors":4,"entry":[20.6103,297.0859,20.9107,301.4155],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[8.294,307.188,9.2,9,3.168584],"floors":5,"entry":[8.0372,297.6915,8.1543,302.0299],"roof":"slate","raised":0,"height":20.118},{"level":1,"box":[-2.587,307.589,12,8.4,3.133182],"floors":5,"entry":[-2.5048,297.7895,-2.5463,302.7293],"roof":"across","raised":1,"height":22.669},{"level":1,"box":[-12.851,307.031,8,9,3.09976],"floors":5,"entry":[-12.4541,297.5395,-12.6356,301.8757],"roof":"loggia","raised":0,"height":21.84},{"level":1,"box":[-22.395,306.483,10.6,9,3.068651],"floors":5,"entry":[-21.7029,297.0081,-22.0192,301.3366],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[-31.312,305.701,6.8,9,3.039522],"floors":6,"entry":[-30.3438,296.2501,-30.786,300.5675],"roof":"hip","raised":2,"height":25.456},{"level":1,"box":[-41.791,304.445,6.8,9,3.005176],"floors":5,"entry":[-38.814,295.2597,-39.4049,299.5642],"roof":"hip","raised":0,"height":21.633},{"level":1,"box":[-65.122,301.241,9.2,7.2,2.92869],"floors":6,"entry":[-64.5411,290.722,-65.8395,296.7279],"roof":"across","raised":1,"height":25.303,"wing":[3.31,3.5,3]},{"level":1,"box":[-76.537,298.236,6.8,7.8,2.890381],"floors":6,"entry":[-72.3786,288.8705,-73.7569,294.2413],"roof":"slate","raised":2,"height":23.876},{"level":1,"box":[-83.17,295.831,6.8,9,2.867528],"floors":5,"entry":[-78.9608,287.1411,-80.1367,291.3238],"roof":"lantern","raised":2,"height":22.31},{"level":1,"box":[-90.755,294.535,8,7.2,2.842693],"floors":5,"entry":[-89.068,284.1685,-90.8771,290.0396],"roof":"slate","raised":1,"height":20.136,"wing":[2.88,3.5,2]},{"level":1,"box":[-98.332,291.143,8,9,2.815876],"floors":5,"entry":[-95.2923,282.1422,-96.681,286.254],"roof":"hip","raised":0,"height":22.333},{"level":1,"box":[-109.979,286.946,9.2,9,2.775586],"floors":4,"entry":[-106.5795,278.0749,-108.1328,282.1274],"roof":"gable","raised":1,"height":18.941},{"level":1,"box":[-117.749,284.171,6.8,8.4,2.748769],"floors":5,"entry":[-113.9973,275.1172,-115.8883,279.6809],"roof":"gable","raised":0,"height":22.066},{"level":1,"box":[-124.769,281.159,8,8.4,2.723935],"floors":4,"entry":[-120.7939,272.2015,-122.7977,276.7169],"roof":"gable","raised":1,"height":19.907},{"level":1,"box":[-133.072,277.991,9.2,7.2,2.695137],"floors":5,"entry":[-130.0724,267.8918,-132.7254,273.4341],"roof":"slate","raised":0,"height":20.135,"wing":[3.31,3.5,2]},{"level":1,"box":[-142.663,272.177,5.6,9,2.658809],"floors":4,"entry":[-138.2526,263.7633,-140.2674,267.6072],"roof":"slate","raised":1,"height":16.631},{"level":1,"box":[-149.378,268.551,9.2,9,2.633974],"floors":5,"entry":[-142.0722,261.7257,-144.1895,265.5322],"roof":"loft","raised":0,"height":21.64},{"level":1,"box":[-156,264.759,5.6,9,2.609139],"floors":5,"entry":[-151.1777,256.5738,-153.3809,260.313],"roof":"gable","raised":1,"height":20.574},{"level":1,"box":[-162.326,261.635,8,7.8,2.586286],"floors":5,"entry":[-158.2231,252.2901,-161.1457,257.0006],"roof":"gable","raised":0,"height":21.673,"wing":[2.88,2.9,3]},{"level":1,"box":[-172.396,254.387,9.2,9,2.545995],"floors":4,"entry":[-167.0668,246.5229,-169.5015,250.1156],"roof":"hip","raised":1,"height":19.734},{"level":1,"box":[-180,249.804,8,7.8,2.517197],"floors":5,"entry":[-174.0959,241.6102,-177.3346,246.1048],"roof":"gable","raised":1,"height":22.147,"wing":[2.88,2.9,2]},{"level":1,"box":[-185.481,245.387,5.6,8.4,2.494344],"floors":5,"entry":[-178.4527,238.4103,-181.4335,242.3538],"roof":"hip","raised":1,"height":20.253},{"level":1,"box":[-147.104,-202.387,10.104,12,3.770109],"floors":5,"entry":[-156.9886,-210.2578,-153.7441,-205.794],"roof":"loft","raised":1,"height":23.729,"stair":[5.484,2.33]},{"level":1,"box":[-134.692,-210.851,7.625,12,3.710057],"floors":6,"entry":[-141.2601,-221.132,-138.2777,-216.4633],"roof":"gable","raised":0,"height":25.532},{"level":1,"box":[-126.85,-215.659,10.104,12,3.673289],"floors":5,"entry":[-135.9279,-224.449,-133.1301,-219.6925],"roof":"hipped-gable","raised":1,"height":24.087,"stair":[5.484,2.33]},{"level":1,"box":[-97.721,-230.327,7.625,12,3.542844],"floors":6,"entry":[-102.4858,-241.5583,-100.322,-236.4584],"roof":"hipped-gable","raised":1,"height":25.03},{"level":1,"box":[-90.919,-233.096,6.481,12,3.513492],"floors":4,"entry":[-96.8601,-243.8686,-94.8487,-238.712],"roof":"gable","raised":1,"height":18.248},{"level":1,"box":[-76.36,-237.633,10.104,10.8,3.452506],"floors":7,"entry":[-82.0111,-249.2548,-79.9511,-242.844],"roof":"walk","raised":2,"height":27.188,"wing":[3.65,3.65,2]},{"level":1,"box":[-67.171,-241.015,8.77,12,3.413396],"floors":6,"entry":[-73.0837,-252.0169,-71.6002,-246.6941],"roof":"round","raised":2,"height":28.731,"stair":[5.484,2.33]},{"level":1,"box":[-58.151,-242.423,8.77,10.2,3.377018],"floors":6,"entry":[-62.8146,-254.7706,-61.1038,-247.6382],"roof":"gable","raised":1,"height":25.843,"wing":[3.31,3.65,3]},{"level":1,"box":[-45.466,-246.034,10.104,12,3.324325],"floors":5,"entry":[-50.3762,-257.5189,-49.3721,-252.0852],"roof":"screen","raised":1,"height":20.458,"stair":[5.484,2.33]},{"level":1,"box":[-36.26,-246.649,7.625,10.2,3.287557],"floors":6,"entry":[-39.5892,-259.3963,-38.5222,-252.1383],"roof":"slate","raised":0,"height":23.066,"wing":[2.88,3.65,2]},{"level":1,"box":[90.577,-232.907,10.104,11.4,2.770695],"floors":6,"entry":[92.5468,-245.5379,90.3265,-239.8287],"roof":"hip","raised":2,"height":27.016,"stair":[5.484,2.33]},{"level":1,"box":[99.196,-229.696,7.625,12,2.733927],"floors":7,"entry":[106.3616,-239.877,104.1701,-234.8023],"roof":"slate","raised":2,"height":26.53},{"level":1,"box":[112.803,-223.328,10.104,12,2.673874],"floors":6,"entry":[115.2872,-235.7172,112.7992,-230.7915],"roof":"drum","raised":1,"height":26.645,"stair":[5.484,2.33]},{"level":1,"box":[119.621,-219.068,5.337,10.8,2.64179],"floors":5,"entry":[124.5831,-230.939,121.3546,-225.0264],"roof":"hip","raised":1,"height":20.844},{"level":1,"box":[128.413,-214.033,7.625,10.8,2.601197],"floors":6,"entry":[134.9983,-225.0093,131.5308,-219.2298],"roof":"gable","raised":1,"height":26.218,"wing":[2.88,3.65,3]},{"level":1,"box":[134.969,-209.604,7.625,10.2,2.569503],"floors":5,"entry":[140.848,-221.3947,136.8763,-215.2268],"roof":"slate","raised":0,"height":20.426,"wing":[2.88,3.65,2]},{"level":1,"box":[141.571,-206.295,6.481,12,2.540151],"floors":5,"entry":[149.8074,-215.4333,146.6755,-210.8696],"roof":"loft","raised":1,"height":21.64},{"level":1,"box":[149.826,-200.38,6.481,12,2.499558],"floors":4,"entry":[157.1321,-210.1506,153.8146,-205.7137],"roof":"gable","raised":1,"height":18.059},{"level":1,"box":[157.167,-194.675,11.44,12,2.462399],"floors":5,"entry":[168.1466,-201.4459,164.6886,-197.1627],"roof":"slate","raised":0,"height":19.786},{"level":1,"box":[164.579,-187.255,8.77,10.2,2.420557],"floors":5,"entry":[173.2268,-197.0945,168.3812,-191.5812],"roof":"walk","raised":1,"height":20.55,"wing":[3.31,3.65,3]},{"level":1,"box":[170.43,-181.945,6.481,10.2,2.388863],"floors":5,"entry":[179.3855,-191.5062,174.3676,-186.1493],"roof":"gable","raised":1,"height":20.71},{"level":1,"box":[176.11,-176.453,8.77,10.2,2.357169],"floors":6,"entry":[184.1889,-186.8909,179.0075,-181.6994],"roof":"loggia","raised":2,"height":25.14,"wing":[3.31,3.65,3]},{"level":1,"box":[184.925,-167.64,8.77,10.8,2.307208],"floors":5,"entry":[193.2924,-177.4593,188.3027,-172.936],"roof":"hip","raised":2,"height":22.891,"wing":[3.31,3.65,2]},{"level":1,"box":[203.04,-145.173,7.625,10.8,2.191517],"floors":4,"entry":[213.4518,-152.6175,207.9691,-148.6974],"roof":"hip","raised":1,"height":18.988,"wing":[2.88,3.65,2]},{"level":1,"box":[206.886,-139.636,5.337,10.8,2.164507],"floors":5,"entry":[217.4956,-146.7971,211.9091,-143.0265],"roof":"hip","raised":0,"height":19.736},{"level":1,"box":[210.457,-135.307,5.337,12,2.14218],"floors":5,"entry":[220.7186,-141.9051,216.0586,-138.9091],"roof":"walk","raised":1,"height":19.695},{"level":1,"box":[221.748,-113.922,6.481,10.2,2.045381],"floors":5,"entry":[233.4002,-119.9087,226.8714,-116.5546],"roof":"gable","raised":1,"height":20.157},{"level":1,"box":[225.808,-107.753,7.625,12,2.016029],"floors":7,"entry":[236.8187,-113.0073,231.8188,-110.6214],"roof":"hip","raised":2,"height":29.16},{"level":1,"box":[228.05,-100.716,6.481,10.2,1.986677],"floors":5,"entry":[240.0333,-106.0085,233.3189,-103.0431],"roof":"gable","raised":1,"height":20.765},{"level":1,"box":[231.66,-92.919,10.104,10.8,1.952251],"floors":6,"entry":[242.2659,-100.8017,236.0304,-98.3007],"roof":"hip","raised":3,"height":27.283,"wing":[3.65,3.65,3]},{"level":1,"box":[234.803,-85.542,5.337,11.4,1.920166],"floors":5,"entry":[246.0881,-91.0736,240.3222,-88.973],"roof":"hip","raised":1,"height":20.534},{"level":1,"box":[237.497,-78.709,8.77,12,1.890814],"floors":6,"entry":[248.2017,-85.145,242.9566,-83.4068],"roof":"gable","raised":0,"height":26.525,"stair":[5.484,2.33]},{"level":1,"box":[240.914,-65.274,11.44,10.8,1.835389],"floors":5,"entry":[252.1125,-72.7533,245.6409,-70.9999],"roof":"round","raised":0,"height":24.332,"wing":[3.65,3.65,3]},{"level":1,"box":[244.581,-49.802,6.481,10.8,1.77167],"floors":5,"entry":[257.1238,-52.3556,250.5193,-51.0108],"roof":"gable","raised":1,"height":20.758},{"level":1,"box":[247.282,-38.098,10.104,12,1.723661],"floors":6,"entry":[258.9084,-42.6635,253.4472,-41.8221],"roof":"hip","raised":1,"height":26.843,"stair":[5.484,2.33]},{"level":1,"box":[248.583,-28.4,8.77,12,1.684551],"floors":6,"entry":[260.7041,-29.7849,255.1999,-29.1561],"roof":"gable","raised":0,"height":26.525},{"level":1,"box":[248.392,21.261,5.337,10.2,1.48541],"floors":5,"entry":[261.444,22.3782,254.1308,21.7523],"roof":"loggia","raised":0,"height":21.84},{"level":1,"box":[247.959,28.576,8.77,10.8,1.456058],"floors":6,"entry":[260.6747,30.0414,253.979,29.2698],"roof":"round","raised":0,"height":28.104},{"level":1,"box":[246.459,37.53,8.77,10.2,1.41968],"floors":5,"entry":[259.6536,37.8653,252.4024,36.7611],"roof":"slate","raised":1,"height":19.99,"wing":[3.31,3.65,2]},{"level":1,"box":[245.146,45.321,6.481,10.2,1.387986],"floors":5,"entry":[258.0275,47.7027,250.8098,46.3684],"roof":"slate","raised":0,"height":19.928},{"level":1,"box":[243.982,55.432,6.481,12,1.347393],"floors":5,"entry":[255.8791,58.1347,250.4768,56.9074],"roof":"hip","raised":0,"height":20.633},{"level":1,"box":[242.396,62.001,6.481,12,1.320382],"floors":5,"entry":[254.6124,63.4531,249.25,62.0815],"roof":"drum","raised":1,"height":22.461},{"level":1,"box":[240.31,69.651,8.77,12,1.288688],"floors":6,"entry":[252.7771,70.4095,247.4698,68.8713],"roof":"hip","raised":0,"height":25.759,"stair":[5.484,2.33]},{"level":1,"box":[237.515,77.695,7.625,11.4,1.254652],"floors":7,"entry":[249.3958,81.5812,243.5601,79.6722],"roof":"gable","raised":3,"height":28.784},{"level":1,"box":[234.37,84.978,7.625,10.2,1.222959],"floors":6,"entry":[246.6854,89.4432,239.7849,86.9413],"roof":"hip","raised":3,"height":26.093,"wing":[2.88,3.65,3]},{"level":1,"box":[232.178,93.24,8.77,12,1.188923],"floors":6,"entry":[244.5073,95.2361,239.3797,93.1769],"roof":"round","raised":2,"height":28.731,"stair":[5.484,2.33]},{"level":1,"box":[227.476,104.186,7.625,12,1.141304],"floors":4,"entry":[239.6152,106.95,234.5896,104.6482],"roof":"lantern","raised":1,"height":20.382},{"level":1,"box":[221.298,116.735,6.481,12,1.085391],"floors":5,"entry":[232.0892,122.427,227.1891,119.8423],"roof":"lantern","raised":0,"height":22.375},{"level":1,"box":[218.065,122.669,6.481,12,1.058381],"floors":6,"entry":[228.6981,128.6504,223.8697,125.9342],"roof":"loggia","raised":0,"height":25.14},{"level":1,"box":[211.927,132.993,10.104,12,1.010372],"floors":5,"entry":[223.7059,137.1474,219.0255,134.2103],"roof":"gable","raised":1,"height":22.553,"stair":[5.484,2.33]},{"level":1,"box":[207.224,140.208,6.481,12,0.975946],"floors":5,"entry":[217.3281,147.045,212.7397,143.9405],"roof":"round","raised":0,"height":27.734},{"level":1,"box":[-169.42,-230.667,8.823,10.8,3.775086],"floors":5,"entry":[-176.2868,-240.0162,-173.0073,-235.5512],"roof":"loggia","raised":2,"height":21.84,"wing":[3.31,2.9,3]},{"level":1,"box":[-162.476,-235.61,7.672,10.8,3.745305],"floors":5,"entry":[-169.0617,-245.1591,-165.9166,-240.5984],"roof":"drum","raised":1,"height":22.752,"wing":[2.88,2.9,3]},{"level":1,"box":[-156.208,-240.527,7.672,12,3.717572],"floors":5,"entry":[-162.1987,-249.7527,-159.8349,-246.1129],"roof":"hip","raised":0,"height":22.281},{"level":1,"box":[-145.9,-246.567,8.823,11.4,3.675906],"floors":5,"entry":[-149.1161,-257.7775,-146.6078,-253.5385],"roof":"slate","raised":1,"height":19.788},{"level":1,"box":[-138.861,-250.256,6.521,10.8,3.648173],"floors":5,"entry":[-144.4897,-260.3989,-141.8017,-255.5547],"roof":"hip","raised":1,"height":21.536},{"level":1,"box":[-131.399,-254.591,10.166,11.4,3.61805],"floors":4,"entry":[-136.5813,-264.6325,-134.3157,-260.2427],"roof":"loft","raised":1,"height":18.961},{"level":1,"box":[-111.385,-264.287,10.166,12,3.540455],"floors":5,"entry":[-115.6566,-274.4237,-113.9711,-270.4244],"roof":"gable","raised":1,"height":22.73},{"level":1,"box":[-101.636,-268.187,10.166,12,3.503843],"floors":5,"entry":[-105.5341,-278.4733,-103.9961,-274.415],"roof":"paired","raised":0,"height":20.459},{"level":1,"box":[-92.111,-270.656,8.823,10.2,3.469621],"floors":5,"entry":[-98.724,-280.9598,-96.7505,-275.1609],"roof":"square","raised":1,"height":24.346,"wing":[3.31,3.5,3]},{"level":1,"box":[-84.836,-273.965,6.521,12,3.441889],"floors":4,"entry":[-88.0903,-284.4731,-86.8065,-280.3273],"roof":"hip","raised":1,"height":17.756},{"level":1,"box":[-77.126,-275.923,8.823,11.4,3.414157],"floors":5,"entry":[-80.1684,-286.8063,-78.8385,-282.0487],"roof":"hip","raised":2,"height":23.796},{"level":1,"box":[-69.518,-278.247,6.521,12,3.386425],"floors":5,"entry":[-70.602,-289.3099,-69.5511,-285.1036],"roof":"gable","raised":2,"height":20.921},{"level":1,"box":[-41.858,-283.729,10.166,12,3.288064],"floors":5,"entry":[-43.4634,-294.6112,-42.83,-290.3177],"roof":"hip","raised":0,"height":23.683},{"level":1,"box":[-32.126,-284.995,8.823,12,3.253843],"floors":4,"entry":[-33.3579,-295.9258,-32.8718,-291.6131],"roof":"walk","raised":1,"height":16.723},{"level":1,"box":[-22.333,-285.628,10.166,11.4,3.219621],"floors":5,"entry":[-23.2134,-296.8939,-22.8283,-291.9689],"roof":"paired","raised":1,"height":21.077},{"level":1,"box":[-11.875,-286.554,10.166,12,3.183009],"floors":5,"entry":[-12.3304,-297.5446,-12.1507,-293.2083],"roof":"paired","raised":2,"height":20.459},{"level":1,"box":[-2.643,-285.888,7.672,10.2,3.150837],"floors":5,"entry":[-4.1929,-297.7705,-4.1362,-291.6342],"roof":"hipped-gable","raised":1,"height":22.236,"wing":[2.88,3.5,2]},{"level":1,"box":[8.71,-286.668,7.672,12,3.11122],"floors":7,"entry":[6.4872,-297.7293,6.3557,-293.4023],"roof":"hip","raised":2,"height":28.063},{"level":1,"box":[29.608,-284.966,10.166,11.4,3.038064],"floors":7,"entry":[30.7758,-296.2055,30.2652,-291.2919],"roof":"screen","raised":2,"height":27.038},{"level":1,"box":[39.977,-283.394,10.166,10.8,3.001452],"floors":6,"entry":[41.5974,-294.8805,40.8236,-289.3948],"roof":"slate","raised":1,"height":23.311,"wing":[3.65,2.9,3]},{"level":1,"box":[51.104,-282.21,11.509,12,2.962449],"floors":5,"entry":[53.064,-293.0342,52.2907,-288.7637],"roof":"paired","raised":0,"height":21.635},{"level":1,"box":[65.324,-278.953,10.166,11.4,2.911561],"floors":5,"entry":[67.9008,-289.9557,66.7744,-285.1459],"roof":"hip","raised":1,"height":22.911},{"level":1,"box":[74.674,-275.976,8.823,10.2,2.87734],"floors":5,"entry":[77.7818,-287.4628,76.1781,-281.5359],"roof":"hip","raised":0,"height":22.12,"wing":[3.31,3.5,2]},{"level":1,"box":[98.241,-268.811,7.672,10.8,2.791206],"floors":5,"entry":[100.8694,-280.1967,98.9689,-274.9966],"roof":"walk","raised":1,"height":20.234,"wing":[2.88,2.9,2]},{"level":1,"box":[105.546,-265.704,7.672,10.2,2.763474],"floors":5,"entry":[108.6001,-277.292,106.3346,-271.589],"roof":"gable","raised":0,"height":22.206,"wing":[2.88,3.5,2]},{"level":1,"box":[114.039,-262.172,10.166,10.2,2.731302],"floors":4,"entry":[117.1095,-273.8069,114.6627,-268.1816],"roof":"loggia","raised":1,"height":18.54,"wing":[3.65,3.5,3]},{"level":1,"box":[124.566,-258.336,11.509,12,2.692299],"floors":6,"entry":[129.3433,-268.2446,127.4583,-264.3353],"roof":"hipped-gable","raised":1,"height":27.198},{"level":1,"box":[137.257,-251.139,10.166,10.8,2.641411],"floors":5,"entry":[141.2163,-262.1885,138.562,-257.3321],"roof":"hipped-gable","raised":1,"height":23.357,"wing":[3.65,2.9,2]},{"level":1,"box":[145.569,-247.111,7.672,12,2.609239],"floors":4,"entry":[151.1522,-256.5889,148.9494,-252.8495],"roof":"hip","raised":1,"height":18.513},{"level":1,"box":[160.642,-236.864,7.672,10.8,2.545646],"floors":5,"entry":[165.9592,-247.2699,162.8516,-242.6878],"roof":"loggia","raised":0,"height":21.84,"wing":[2.88,2.9,3]},{"level":1,"box":[188.604,-214.866,8.823,10.2,2.421193],"floors":6,"entry":[196.4543,-223.8092,192.4039,-219.1947],"roof":"gable","raised":2,"height":25.924,"wing":[3.31,3.5,3]},{"level":1,"box":[195.532,-209.813,7.672,12,2.391411],"floors":5,"entry":[201.1532,-219.5956,198.2018,-216.4286],"roof":"lantern","raised":2,"height":22.549},{"level":1,"box":[202.666,-202.931,11.509,12,2.356848],"floors":7,"entry":[210.4387,-210.714,207.3719,-207.6432],"roof":"gable","raised":3,"height":31.46},{"level":1,"box":[216.764,-187.797,11.509,12,2.284717],"floors":5,"entry":[225.0773,-195.0001,221.7972,-192.1582],"roof":"hip","raised":2,"height":24.675},{"level":1,"box":[222.423,-179.629,7.672,10.2,2.250154],"floors":6,"entry":[231.6813,-187.1058,226.9046,-183.2481],"roof":"gable","raised":2,"height":24.801,"wing":[2.88,3.5,2]},{"level":1,"box":[228.326,-172.562,10.166,10.8,2.217982],"floors":5,"entry":[235.5214,-182.2484,231.1171,-178.9197],"roof":"square","raised":0,"height":26.609,"wing":[3.65,2.9,3]},{"level":1,"box":[234.981,-164.433,10.166,12,2.18137],"floors":5,"entry":[243.9933,-170.74,240.4374,-168.2517],"roof":"hipped-gable","raised":1,"height":23.756},{"level":1,"box":[240.086,-155.233,10.166,10.2,2.144758],"floors":5,"entry":[248.2234,-164.5296,243.0835,-161.2063],"roof":"hipped-gable","raised":0,"height":23.021,"wing":[3.65,3.5,3]},{"level":1,"box":[246.029,-147.39,8.823,12,2.110537],"floors":4,"entry":[255.4654,-153.0434,251.7423,-150.813],"roof":"lantern","raised":1,"height":18.711},{"level":1,"box":[255.423,-129.11,10.166,10.8,2.038815],"floors":4,"entry":[264.9474,-135.9696,260.0081,-133.4729],"roof":"walk","raised":1,"height":16.564,"wing":[3.65,2.9,3]},{"level":1,"box":[260.809,-119.302,11.509,12,1.999813],"floors":6,"entry":[268.9882,-127.7896,265.07,-125.9972],"roof":"hip","raised":2,"height":27.443},{"level":1,"box":[264.499,-110.103,7.672,11.4,1.96525],"floors":4,"entry":[274.931,-114.4457,270.3703,-112.5472],"roof":"gable","raised":1,"height":18.645},{"level":1,"box":[268.426,-101.003,11.509,12,1.930687],"floors":5,"entry":[278.7215,-104.8768,274.6596,-103.3484],"roof":"lantern","raised":1,"height":22.31},{"level":1,"box":[271.756,-91.667,7.672,12,1.896124],"floors":5,"entry":[282.1792,-95.1827,278.0668,-93.7955],"roof":"hip","raised":0,"height":22.058},{"level":1,"box":[274.365,-83.534,8.823,12,1.866343],"floors":4,"entry":[284.8883,-86.738,280.7365,-85.4739],"roof":"screen","raised":1,"height":16.447},{"level":1,"box":[279.233,-62.763,8.823,10.8,1.791889],"floors":5,"entry":[290.1836,-66.9201,284.783,-65.7062],"roof":"lantern","raised":0,"height":22.31,"wing":[3.31,2.9,2]},{"level":1,"box":[280.795,-53.788,8.823,10.2,1.760059],"floors":5,"entry":[292.4823,-56.0264,286.4519,-54.8713],"roof":"hip","raised":1,"height":22.12,"wing":[3.31,3.5,2]},{"level":1,"box":[283.168,-43.565,11.509,11.4,1.723447],"floors":5,"entry":[294.337,-45.2829,289.4545,-44.5317],"roof":"gable","raised":0,"height":24.502},{"level":1,"box":[285.184,-30.402,7.672,12,1.676999],"floors":6,"entry":[296.1221,-31.5676,291.8066,-31.1075],"roof":"walk","raised":1,"height":23.31},{"level":1,"box":[285.963,-21.896,8.823,12,1.647217],"floors":5,"entry":[296.9308,-22.736,292.6035,-22.4046],"roof":"square","raised":1,"height":23.864},{"level":1,"box":[284.319,32.755,10.166,10.8,1.456097],"floors":4,"entry":[295.8432,34.0827,290.3396,33.4486],"roof":"walk","raised":1,"height":16.564},{"level":1,"box":[283.523,43.231,10.166,12,1.419485],"floors":5,"entry":[294.3974,44.8888,290.107,44.2346],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[281.161,53.468,10.166,10.8,1.382873],"floors":4,"entry":[292.557,55.6348,287.1146,54.5998],"roof":"hip","raised":1,"height":20.025,"wing":[3.65,2.9,2]},{"level":1,"box":[275.782,78.731,7.672,12,1.292709],"floors":5,"entry":[286.3592,81.7512,282.1859,80.5598],"roof":"hip","raised":0,"height":22.058},{"level":1,"box":[272.634,86.077,7.672,10.2,1.264977],"floors":4,"entry":[284.4125,88.2859,278.5607,86.4383],"roof":"hip","raised":1,"height":18.945,"wing":[2.88,3.5,3]},{"level":1,"box":[270.71,93.8,7.672,11.4,1.237244],"floors":6,"entry":[281.3869,97.5001,276.7191,95.8827],"roof":"gable","raised":2,"height":24.852},{"level":1,"box":[268.005,101.271,7.672,11.4,1.209512],"floors":5,"entry":[278.5751,105.2651,273.954,103.5189],"roof":"slate","raised":0,"height":20.524},{"level":1,"box":[263.013,113.605,11.509,11.4,1.163064],"floors":5,"entry":[273.3871,118.0862,268.852,116.1273],"roof":"gable","raised":0,"height":25.009},{"level":1,"box":[258.137,122.899,8.823,10.2,1.126452],"floors":5,"entry":[269.5887,126.5178,264.0491,123.8804],"roof":"round","raised":1,"height":24.75,"wing":[3.31,3.5,2]},{"level":1,"box":[254.63,130.668,7.672,10.8,1.096671],"floors":5,"entry":[265.6047,134.681,260.6789,132.1533],"roof":"gable","raised":0,"height":21.316,"wing":[2.88,2.9,2]},{"level":1,"box":[247.522,144.869,8.823,12,1.041274],"floors":5,"entry":[257.0159,150.425,253.2703,148.2327],"roof":"hip","raised":1,"height":22.803},{"level":1,"box":[243.099,152.175,7.672,12,1.011493],"floors":5,"entry":[252.4227,158.0114,248.744,155.7086],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[238.46,159.346,8.823,12,0.981712],"floors":5,"entry":[247.6057,165.4577,243.9972,163.0464],"roof":"drum","raised":0,"height":23.033},{"level":1,"box":[233.609,166.376,7.672,12,0.95193],"floors":5,"entry":[241.0766,174.834,237.5504,172.3227],"roof":"slate","raised":0,"height":20.081},{"level":1,"box":[225.765,175.41,8.823,10.2,0.910264],"floors":4,"entry":[235.1624,182.7115,230.3138,178.9444],"roof":"screen","raised":1,"height":16.601,"wing":[3.31,3.5,3]},{"level":1,"box":[220.299,182.698,8.823,10.8,0.878433],"floors":6,"entry":[231.0946,187.83,226.8415,184.3028],"roof":"gable","raised":3,"height":26.614,"wing":[3.31,2.9,3]},{"level":1,"box":[215.149,188.736,6.521,10.8,0.850701],"floors":7,"entry":[223.869,196.3862,219.7043,192.7328],"roof":"walk","raised":2,"height":27.057},{"level":1,"box":[203.697,201.895,10.166,12,0.78984],"floors":7,"entry":[211.5097,209.639,208.4272,206.5838],"roof":"screen","raised":2,"height":26.86},{"level":1,"box":[197.097,208.343,7.672,12,0.757668],"floors":6,"entry":[206.5071,214.5686,203.532,211.4238],"roof":"hip","raised":1,"height":25.679},{"level":1,"box":[189.78,215.03,11.509,12,0.723105],"floors":5,"entry":[197.059,223.2769,194.1871,220.023],"roof":"hip","raised":1,"height":23.79},{"level":1,"box":[181.212,221.136,8.823,10.2,0.686493],"floors":4,"entry":[188.7541,230.3404,184.8624,225.5913],"roof":"hip","raised":1,"height":18.156,"wing":[3.31,3.5,2]},{"level":1,"box":[171.914,229.565,8.823,12,0.642777],"floors":5,"entry":[178.5075,238.3693,175.906,234.8954],"roof":"gable","raised":1,"height":23.071},{"level":1,"box":[163.396,235.703,11.509,12,0.606165],"floors":4,"entry":[173.1918,242.2591,170.737,238.718],"roof":"paired","raised":1,"height":17.786},{"level":1,"box":[145.679,246.35,11.509,10.8,0.534034],"floors":6,"entry":[151.5831,256.3345,148.7632,251.5659],"roof":"across","raised":1,"height":26.878,"wing":[3.65,2.9,2]},{"level":1,"box":[136.247,252.371,10.166,12,0.495031],"floors":5,"entry":[141.4726,262.0503,139.4109,258.2313],"roof":"slate","raised":2,"height":20.151},{"level":1,"box":[126.52,256.382,10.166,10.2,0.458419],"floors":6,"entry":[133.4199,266.2404,130.7052,260.7394],"roof":"porch","raised":2,"height":23.88,"wing":[3.65,3.5,3]},{"level":1,"box":[116.426,261.12,11.509,10.2,0.419417],"floors":5,"entry":[125.2015,270.2026,122.7138,264.6233],"roof":"square","raised":0,"height":23.539,"wing":[3.65,3.5,3]},{"level":1,"box":[107.334,264.987,7.672,10.2,0.384854],"floors":5,"entry":[113.1345,275.4731,110.8307,269.7854],"roof":"slate","raised":1,"height":19.846,"wing":[2.88,3.5,2]},{"level":1,"box":[98.858,268.584,10.166,10.8,0.352682],"floors":4,"entry":[106.0382,278.2818,104.1312,273.1008],"roof":"round","raised":1,"height":21.373,"wing":[3.65,2.9,3]},{"level":1,"box":[82.819,274.269,7.672,11.4,0.293255],"floors":5,"entry":[86.0851,285.0863,84.6571,280.3572],"roof":"slate","raised":1,"height":20.524},{"level":1,"box":[73.368,277.257,11.509,12,0.258693],"floors":5,"entry":[76.1822,287.8908,75.072,283.6952],"roof":"gable","raised":0,"height":24.871},{"level":1,"box":[62.305,279.028,10.166,10.2,0.21969],"floors":4,"entry":[64.8986,290.6424,63.5605,284.65],"roof":"paired","raised":1,"height":17.95,"wing":[3.65,3.5,3]},{"level":1,"box":[51.432,281.541,11.509,10.8,0.180687],"floors":5,"entry":[57.7563,292.1456,56.7663,286.7266],"roof":"loggia","raised":1,"height":21.84,"wing":[3.65,2.9,3]},{"level":1,"box":[40.415,283.332,10.166,10.8,0.141684],"floors":6,"entry":[43.8585,294.5527,43.077,289.0737],"roof":"hipped-gable","raised":3,"height":25.906,"wing":[3.65,2.9,2]},{"level":1,"box":[11.247,286.579,8.823,12,0.039225],"floors":5,"entry":[14.6165,297.4411,14.4468,293.1189],"roof":"lantern","raised":2,"height":22.828},{"level":1,"box":[2.706,286.487,7.672,11.4,0.009444],"floors":4,"entry":[2.8123,297.7867,2.7657,292.8469],"roof":"hip","raised":1,"height":19.932},{"level":1,"box":[-6.518,286.726,10.166,12,-0.022728],"floors":5,"entry":[-3.3797,297.7808,-3.2815,293.4612],"roof":"paired","raised":1,"height":20.511},{"level":1,"box":[-19.14,286.161,7.672,12,-0.066786],"floors":4,"entry":[-19.874,297.1361,-19.5843,292.8058],"roof":"lantern","raised":1,"height":19.01},{"level":1,"box":[-28.335,285.397,10.166,12,-0.098958],"floors":5,"entry":[-29.4216,296.3431,-28.9928,292.0243],"roof":"slate","raised":0,"height":20.151},{"level":1,"box":[-38.043,283.963,8.823,11.4,-0.133179],"floors":5,"entry":[-42.4566,294.758,-41.8026,289.8761],"roof":"slate","raised":0,"height":19.723},{"level":1,"box":[-60.037,280.139,8.823,11.4,-0.211116],"floors":5,"entry":[-62.4044,291.1881,-61.3692,286.3578],"roof":"hip","raised":2,"height":23.302},{"level":1,"box":[-68.994,278.378,8.823,12,-0.242947],"floors":6,"entry":[-74.4911,288.333,-73.4505,284.1345],"roof":"slate","raised":2,"height":23.133},{"level":1,"box":[-77.655,275.463,8.823,10.8,-0.274777],"floors":4,"entry":[-79.2087,287.0728,-77.7068,281.7451],"roof":"hip","raised":1,"height":20.578,"wing":[3.31,2.9,2]},{"level":1,"box":[-87.217,273.217,10.166,12,-0.308999],"floors":5,"entry":[-90.5625,283.6958,-89.2426,279.5613],"roof":"hip","raised":1,"height":23.698},{"level":1,"box":[-101.002,268.427,11.509,12,-0.359887],"floors":4,"entry":[-100.8253,280.2126,-99.3079,276.1799],"roof":"paired","raised":1,"height":17.786},{"level":1,"box":[-110.76,264.55,8.823,12,-0.396499],"floors":5,"entry":[-115.0077,274.6963,-113.3316,270.693],"roof":"hip","raised":0,"height":22.803},{"level":1,"box":[-127.699,256.802,10.166,12,-0.461458],"floors":4,"entry":[-129.5538,268.143,-127.63,264.2742],"roof":"loggia","raised":1,"height":18.54},{"level":1,"box":[-136.41,252.282,8.823,12,-0.495679],"floors":4,"entry":[-144.2225,260.547,-142.1652,256.7421],"roof":"hip","raised":1,"height":19.829},{"level":1,"box":[-143.862,248.109,7.672,12,-0.525461],"floors":5,"entry":[-149.3799,257.6247,-147.2029,253.8702],"roof":"slate","raised":1,"height":20.459},{"level":1,"box":[-150.687,244.024,7.672,12,-0.553193],"floors":6,"entry":[-156.466,253.3835,-154.1858,249.6908],"roof":"hip","raised":1,"height":25.27},{"level":1,"box":[-160.951,236.655,10.166,10.8,-0.59725],"floors":5,"entry":[-167.474,246.2464,-164.3585,241.6655],"roof":"hipped-gable","raised":2,"height":24.235,"wing":[3.65,2.9,2]},{"level":1,"box":[-170.234,230.44,11.509,11.4,-0.636253],"floors":6,"entry":[-180.4013,236.9393,-177.4846,232.991],"roof":"lantern","raised":2,"height":25.61},{"level":1,"box":[-162.734,-221.185,8,12,6.917497],"floors":4,"entry":[-155.5043,-211.3579,-158.7875,-215.8203],"roof":"hip","raised":1,"height":18.162},{"level":1,"box":[-156.315,-226.496,8,10.8,6.887266],"floors":4,"entry":[-146.8423,-217.4652,-150.6783,-223.0235],"roof":"hip","raised":1,"height":19.563,"wing":[2.88,3.65,3]},{"level":1,"box":[-149.235,-230.866,8,11.4,6.857035],"floors":5,"entry":[-142.4489,-220.368,-145.7821,-225.5245],"roof":"loggia","raised":1,"height":21.84},{"level":1,"box":[-141.048,-235.956,10.6,11.4,6.821965],"floors":5,"entry":[-131.2071,-227.241,-134.3729,-232.537],"roof":"drum","raised":0,"height":23.466,"stair":[5.484,2.33]},{"level":1,"box":[-131.378,-241.133,10.6,12,6.782054],"floors":5,"entry":[-122.0357,-232.2952,-124.7006,-237.1864],"roof":"gable","raised":1,"height":24.329,"stair":[5.484,2.33]},{"level":1,"box":[-106.968,-252.909,9.2,12,6.68332],"floors":4,"entry":[-99.6849,-242.7276,-101.8485,-247.8432],"roof":"hip","raised":1,"height":19.182,"stair":[5.484,2.33]},{"level":1,"box":[-98.452,-257.308,9.2,10.2,6.648621],"floors":5,"entry":[-90.8998,-246.1524,-93.5292,-253.0244],"roof":"hipped-gable","raised":1,"height":23.289,"wing":[3.31,3.65,3]},{"level":1,"box":[-88.497,-259.949,10.6,12,6.611317],"floors":5,"entry":[-81.9646,-249.2701,-83.7546,-254.5281],"roof":"loft","raised":0,"height":22.37,"stair":[5.484,2.33]},{"level":1,"box":[-77.368,-263.476,12,12,6.5688],"floors":5,"entry":[-71.2955,-252.5286,-72.8605,-257.8579],"roof":"paired","raised":1,"height":22.254,"stair":[5.484,2.33]},{"level":1,"box":[-66.794,-266.353,9.2,12,6.528889],"floors":5,"entry":[-63.826,-254.5192,-65.1735,-259.8928],"roof":"hip","raised":0,"height":23.067},{"level":1,"box":[-39.591,-272.337,12,10.8,6.427549],"floors":6,"entry":[-37.7496,-259.6704,-38.7192,-266.3403],"roof":"across","raised":2,"height":25.619,"wing":[3.65,3.65,2]},{"level":1,"box":[-27.266,-273.846,12,10.8,6.382426],"floors":6,"entry":[-24.1814,-261.2834,-24.8499,-267.9966],"roof":"across","raised":3,"height":27.258,"wing":[3.65,3.65,2]},{"level":1,"box":[-14.87,-274.498,12,11.4,6.337303],"floors":6,"entry":[-11.4549,-262.1499,-11.7878,-268.2952],"roof":"paired","raised":2,"height":25.638,"stair":[5.484,2.33]},{"level":1,"box":[-2.47,-274.589,12,12,6.29218],"floors":6,"entry":[0.3817,-262.3997,0.3318,-267.9538],"roof":"walk","raised":1,"height":23.605,"stair":[5.484,2.33]},{"level":1,"box":[7.875,-274.487,8,12,6.254504],"floors":5,"entry":[7.525,-262.2921,7.6839,-267.8298],"roof":"walk","raised":2,"height":20.407},{"level":1,"box":[27.539,-273.819,9.2,10.8,6.182947],"floors":5,"entry":[29.3079,-260.7581,29.9841,-267.4821],"roof":"loft","raised":0,"height":22.505,"wing":[3.31,3.65,3]},{"level":1,"box":[37.65,-272.007,10.6,12,6.145643],"floors":5,"entry":[35.9774,-259.9219,36.737,-265.4096],"roof":"slate","raised":1,"height":20.119},{"level":1,"box":[48.632,-271.174,10.6,10.2,6.105732],"floors":5,"entry":[46.3197,-258.2794,47.6154,-265.5041],"roof":"walk","raised":0,"height":20.158,"wing":[3.65,3.65,3]},{"level":1,"box":[58.52,-268.292,9.2,12,6.068428],"floors":4,"entry":[58.5962,-255.7738,59.7799,-261.2006],"roof":"lantern","raised":1,"height":19.01,"stair":[5.484,2.33]},{"level":1,"box":[68.015,-266.972,9.2,10.2,6.033729],"floors":6,"entry":[66.383,-253.8643,68.1963,-260.9821],"roof":"hip","raised":2,"height":25.349,"wing":[3.31,3.65,2]},{"level":1,"box":[77.67,-263.387,10.6,12,5.996425],"floors":5,"entry":[74.2189,-251.6849,75.7859,-256.9987],"roof":"paired","raised":2,"height":20.959},{"level":1,"box":[95.133,-257.594,9.2,12,5.929411],"floors":5,"entry":[93.7767,-245.0708,95.7022,-250.2845],"roof":"loft","raised":1,"height":23.605,"stair":[5.484,2.33]},{"level":1,"box":[104.788,-254.145,10.6,11.4,5.892106],"floors":4,"entry":[102.5528,-241.5299,104.8988,-247.2195],"roof":"porch","raised":1,"height":17.28,"stair":[5.484,2.33]},{"level":1,"box":[115.622,-249.733,12,10.8,5.849589],"floors":5,"entry":[110.2439,-238.1177,113.0756,-244.234],"roof":"across","raised":0,"height":22.418,"wing":[3.65,3.65,3]},{"level":1,"box":[129.64,-242.072,12,12,5.79151],"floors":5,"entry":[126.2903,-230.0098,128.9125,-234.9062],"roof":"gable","raised":1,"height":24.337,"stair":[5.484,2.33]},{"level":1,"box":[140.27,-237.117,10.6,10.2,5.748994],"floors":5,"entry":[133.5998,-225.8425,137.3369,-232.1599],"roof":"hip","raised":0,"height":24.352,"wing":[3.65,3.65,3]},{"level":1,"box":[155.509,-226.323,10.6,12,5.68116],"floors":5,"entry":[150.8522,-214.703,153.9977,-219.2808],"roof":"gable","raised":2,"height":23.03,"stair":[5.484,2.33]},{"level":1,"box":[165.349,-219.988,12,10.8,5.638644],"floors":7,"entry":[159.1134,-208.6545,163.1668,-214.0473],"roof":"slate","raised":2,"height":26.914,"wing":[3.65,3.65,2]},{"level":1,"box":[174.722,-211.843,12,12,5.593521],"floors":7,"entry":[166.9595,-202.431,170.4844,-206.7049],"roof":"hip","raised":3,"height":31.553},{"level":1,"box":[186.606,-202.271,10.6,10.8,5.538048],"floors":6,"entry":[180.8275,-190.1452,185.4181,-195.1212],"roof":"hip","raised":1,"height":27.422,"wing":[3.65,3.65,3]},{"level":1,"box":[194.74,-194.876,10.6,10.2,5.498137],"floors":5,"entry":[185.4798,-185.6098,190.6682,-190.8018],"roof":"hip","raised":1,"height":23.641,"wing":[3.65,3.65,2]},{"level":1,"box":[207.972,-180.687,12,10.2,5.427698],"floors":5,"entry":[201.0055,-168.6729,206.5755,-173.5122],"roof":"across","raised":0,"height":24.082,"wing":[3.65,3.65,3]},{"level":1,"box":[215.23,-171.497,10.6,10.8,5.385181],"floors":5,"entry":[205.219,-163.5204,210.4903,-167.7206],"roof":"slate","raised":0,"height":19.861,"wing":[3.65,3.65,2]},{"level":1,"box":[220.993,-162.994,9.2,12,5.347877],"floors":5,"entry":[212.7909,-153.5376,217.2609,-156.8345],"roof":"gable","raised":1,"height":22.81,"stair":[5.484,2.33]},{"level":1,"box":[227.321,-154.047,12,12,5.307966],"floors":4,"entry":[217.2213,-147.2029,221.8074,-150.3107],"roof":"gable","raised":1,"height":21.211},{"level":1,"box":[232.962,-145.375,8,12,5.270289],"floors":5,"entry":[222.6119,-138.9161,227.3119,-141.849],"roof":"loggia","raised":0,"height":21.84},{"level":1,"box":[244.597,-124.809,8,12,5.184213],"floors":5,"entry":[233.7303,-119.2639,238.665,-121.7819],"roof":"walk","raised":1,"height":20.166},{"level":1,"box":[248.52,-116.804,9.2,12,5.151749],"floors":4,"entry":[238.6317,-109.1268,243.6585,-111.4894],"roof":"hip","raised":1,"height":20.628,"stair":[5.484,2.33]},{"level":1,"box":[252.703,-107.454,10.6,12,5.114444],"floors":5,"entry":[239.8927,-106.3261,245.0187,-108.5057],"roof":"gable","raised":1,"height":24.772},{"level":1,"box":[256.789,-97.285,10.6,12,5.074533],"floors":5,"entry":[245.3805,-92.9632,250.5612,-94.9259],"roof":"gable","raised":1,"height":22.676},{"level":1,"box":[260.977,-86.377,12,11.4,5.032017],"floors":5,"entry":[250.4874,-78.1653,256.3531,-80.1067],"roof":"across","raised":1,"height":23.52,"stair":[5.484,2.33]},{"level":1,"box":[264.504,-75.978,9.2,10.8,4.992106],"floors":4,"entry":[252.2015,-72.4444,258.6795,-74.3052],"roof":"drum","raised":1,"height":19.825,"wing":[3.31,3.65,3]},{"level":1,"box":[269.117,-58.961,12,10.2,4.92807],"floors":6,"entry":[256.7048,-54.3729,263.8809,-55.9452],"roof":"loft","raised":2,"height":24.94,"wing":[3.65,3.65,2]},{"level":1,"box":[270.664,-48.071,9.2,11.4,4.88816],"floors":6,"entry":[258.8223,-43.1828,264.8818,-44.259],"roof":"hip","raised":3,"height":26.623,"stair":[5.484,2.33]},{"level":1,"box":[271.872,-38.61,9.2,12,4.853461],"floors":7,"entry":[260.1646,-34.1779,265.6638,-34.9589],"roof":"hip","raised":3,"height":30.167,"stair":[5.484,2.33]},{"level":1,"box":[273.644,-29.219,9.2,10.8,4.818763],"floors":5,"entry":[260.9168,-27.8599,267.6187,-28.5755],"roof":"loggia","raised":2,"height":21.84},{"level":1,"box":[274.592,-18.277,12,10.8,4.778852],"floors":5,"entry":[261.8207,-17.4271,268.5458,-17.8747],"roof":"across","raised":1,"height":23.834},{"level":1,"box":[273.011,29.497,6.8,12,4.604764],"floors":5,"entry":[260.8818,28.1862,266.3897,28.7813],"roof":"porch","raised":0,"height":20.58},{"level":1,"box":[271.896,38.444,10.6,12,4.571927],"floors":4,"entry":[259.8157,36.7361,265.3012,37.5117],"roof":"slate","raised":1,"height":17.141},{"level":1,"box":[270.273,48.558,9.2,12,4.534623],"floors":5,"entry":[257.7659,49.0968,263.2327,50.079],"roof":"walk","raised":0,"height":20.12,"stair":[5.484,2.33]},{"level":1,"box":[269.562,56.891,6.8,10.2,4.504392],"floors":4,"entry":[256.3879,55.848,263.5751,57.3648],"roof":"square","raised":1,"height":23.278},{"level":1,"box":[263.974,75.651,9.2,12,4.433283],"floors":4,"entry":[251.4765,74.9223,256.8158,76.4525],"roof":"hip","raised":1,"height":20.628,"stair":[5.484,2.33]},{"level":1,"box":[260.968,85.444,10.6,12,4.395978],"floors":5,"entry":[248.1085,85.4161,253.4021,87.1493],"roof":"lantern","raised":1,"height":23.641,"stair":[5.484,2.33]},{"level":1,"box":[257.943,96.775,12,10.2,4.353461],"floors":5,"entry":[245.6783,92.1734,252.5505,94.7517],"roof":"round","raised":0,"height":24.15,"wing":[3.65,3.65,2]},{"level":1,"box":[253.04,108.194,12,10.8,4.308338],"floors":5,"entry":[240.5472,104.8371,246.7503,107.4894],"roof":"hip","raised":1,"height":25.074,"wing":[3.65,3.65,2]},{"level":1,"box":[246.333,122.699,12,10.8,4.250259],"floors":4,"entry":[234.8756,116.9924,240.9086,119.9975],"roof":"across","raised":1,"height":21.001,"wing":[3.65,3.65,2]},{"level":1,"box":[236.828,139.58,10.6,11.4,4.17982],"floors":6,"entry":[224.0148,136.6423,229.3304,139.7752],"roof":"lantern","raised":2,"height":25.187,"stair":[5.484,2.33]},{"level":1,"box":[230.818,148.756,10.6,12,4.139909],"floors":6,"entry":[219.0656,144.4438,223.7344,147.4527],"roof":"porch","raised":3,"height":23.88,"stair":[5.484,2.33]},{"level":1,"box":[224.287,158.432,12,12,4.097393],"floors":7,"entry":[216.8867,147.6954,221.4432,150.914],"roof":"gable","raised":3,"height":31.717},{"level":1,"box":[217.35,167.822,10.6,12,4.054876],"floors":5,"entry":[207.6934,160.3658,212.0784,163.7516],"roof":"drum","raised":2,"height":23.466},{"level":1,"box":[208.165,180.007,12,10.8,3.999403],"floors":5,"entry":[198.4826,171.6346,203.5808,176.0432],"roof":"paired","raised":1,"height":21.781,"wing":[3.65,3.65,2]},{"level":1,"box":[180.417,207.014,8,12,3.85845],"floors":5,"entry":[170.3825,199.5584,174.0313,203.7451],"roof":"gable","raised":2,"height":22.338},{"level":1,"box":[173.603,212.761,9.2,12,3.825985],"floors":5,"entry":[163.7564,205.0307,167.2679,209.3342],"roof":"porch","raised":0,"height":20.58,"stair":[5.484,2.33]},{"level":1,"box":[166.117,218.655,9.2,12,3.791287],"floors":6,"entry":[161.1681,207.0715,164.5303,211.4971],"roof":"lantern","raised":2,"height":25.61},{"level":1,"box":[159.28,224.421,8,10.8,3.758822],"floors":4,"entry":[150.6948,214.8135,154.5981,220.3131],"roof":"round","raised":1,"height":23.826,"wing":[2.88,3.65,2]},{"level":1,"box":[140.167,236.132,10.6,12,3.677288],"floors":5,"entry":[133.9393,225.6413,136.7672,230.4053],"roof":"paired","raised":1,"height":20.959},{"level":1,"box":[130.43,242.669,12,10.2,3.634772],"floors":5,"entry":[124.2276,231.1304,127.7026,237.5957],"roof":"across","raised":0,"height":22.747,"wing":[3.65,3.65,2]},{"level":1,"box":[120.512,247.41,9.2,10.8,3.594861],"floors":5,"entry":[114.9066,235.903,117.8581,241.9624],"roof":"gable","raised":0,"height":21.74,"wing":[3.31,3.65,2]},{"level":1,"box":[112.855,250.666,6.8,11.4,3.56463],"floors":4,"entry":[107.7236,239.2684,110.2443,244.8672],"roof":"hip","raised":1,"height":18.898},{"level":1,"box":[104.451,253.959,10.6,12,3.531793],"floors":4,"entry":[96.1225,244.1603,98.2412,249.3117],"roof":"round","raised":1,"height":22.165,"stair":[5.484,2.33]},{"level":1,"box":[95.69,258.028,8,10.8,3.496723],"floors":4,"entry":[89.8882,246.5236,92.2331,252.8467],"roof":"slate","raised":1,"height":17.003,"wing":[2.88,3.65,2]},{"level":1,"box":[79.473,263.475,9.2,10.8,3.434548],"floors":6,"entry":[74.1907,251.6933,76.1386,258.1511],"roof":"walk","raised":2,"height":23.768,"wing":[3.31,3.65,2]},{"level":1,"box":[70.725,265.336,8,12,3.402084],"floors":6,"entry":[67.5824,253.5476,69.0093,258.9007],"roof":"loft","raised":2,"height":24.94},{"level":1,"box":[63.269,267.212,6.8,12,3.374087],"floors":6,"entry":[60.4583,255.3401,61.7348,260.731],"roof":"hipped-gable","raised":1,"height":24.925},{"level":1,"box":[50.971,269.828,10.6,12,3.328294],"floors":5,"entry":[46.0092,258.3349,47.0402,263.7927],"roof":"hip","raised":2,"height":23.731,"stair":[5.484,2.33]},{"level":1,"box":[40.872,271.541,9.2,12,3.290989],"floors":6,"entry":[42.0858,259.003,42.9131,264.499],"roof":"lantern","raised":1,"height":25.61},{"level":1,"box":[31.461,273.094,9.2,11.4,3.256291],"floors":5,"entry":[27.3052,260.9755,28.0095,267.0893],"roof":"lantern","raised":1,"height":22.31,"stair":[5.484,2.33]},{"level":1,"box":[11.23,274.37,9.2,12,3.182501],"floors":5,"entry":[13.7946,262.0371,14.0219,267.5904],"roof":"slate","raised":0,"height":20.226},{"level":1,"box":[1.709,275.195,9.2,10.8,3.147802],"floors":5,"entry":[-0.0256,262.4,0.0163,269.1451],"roof":"gable","raised":1,"height":23.455,"wing":[3.31,3.65,2]},{"level":1,"box":[-8.537,274.467,10.6,12,3.110498],"floors":5,"entry":[-10.8982,262.1736,-11.0709,267.7252],"roof":"gable","raised":0,"height":23.03,"stair":[5.484,2.33]},{"level":1,"box":[-18.768,273.958,9.2,12,3.073193],"floors":6,"entry":[-17.934,261.7864,-18.3127,267.3135],"roof":"gable","raised":2,"height":26.865},{"level":1,"box":[-33.218,272.583,12,12,3.020326],"floors":6,"entry":[-34.4625,260.1271,-35.1344,265.6406],"roof":"hipped-gable","raised":2,"height":26.944,"stair":[5.484,2.33]},{"level":1,"box":[-57.692,268.778,9.2,11.4,2.930155],"floors":5,"entry":[-57.7467,255.967,-59.0382,261.9842],"roof":"porch","raised":1,"height":20.58,"stair":[5.484,2.33]},{"level":1,"box":[-66.531,267.346,8,10.2,2.897691],"floors":4,"entry":[-64.7637,254.2822,-66.5372,261.4088],"roof":"gable","raised":1,"height":18.866,"wing":[2.88,3.65,3]},{"level":1,"box":[-76.304,263.786,12,12,2.860014],"floors":4,"entry":[-75.5438,251.2904,-77.0872,256.626],"roof":"walk","raised":1,"height":16.937,"stair":[5.484,2.33]},{"level":1,"box":[-88.125,260.075,12,12,2.814891],"floors":5,"entry":[-86.802,247.6271,-88.5845,252.8876],"roof":"hip","raised":1,"height":25.165,"stair":[5.484,2.33]},{"level":1,"box":[-97.859,256.571,8,12,2.777214],"floors":4,"entry":[-93.5112,245.1722,-95.4855,250.3485],"roof":"hip","raised":1,"height":18.939},{"level":1,"box":[-122.056,246.318,9.2,11.4,2.681533],"floors":6,"entry":[-119.2459,233.7395,-121.9801,239.2572],"roof":"gable","raised":2,"height":25.401,"stair":[5.484,2.33]},{"level":1,"box":[-129.845,241.962,8,12,2.649068],"floors":7,"entry":[-126.4196,229.9388,-129.0457,234.8322],"roof":"hipped-gable","raised":2,"height":29.395},{"level":1,"box":[-138.867,236.899,12,12,2.611391],"floors":7,"entry":[-132.6976,226.3738,-135.4992,231.1532],"roof":"hip","raised":3,"height":31.425},{"level":1,"box":[-147.692,231.5,8,12,2.573714],"floors":4,"entry":[-141.1304,221.2148,-144.1101,225.8852],"roof":"hip","raised":1,"height":18.162},{"level":1,"box":[-155.719,226.179,10.6,12,2.538644],"floors":5,"entry":[-145.5091,218.3595,-148.6677,222.9474],"roof":"slate","raised":1,"height":19.867},{"level":2,"box":[-139.291,-190.262,8,8,6.915133],"floors":5,"entry":[-134.0928,-183.1615,-136.5384,-186.5019],"roof":"loggia","raised":1,"height":21.84},{"level":2,"box":[-133.554,-195.423,6.8,6.2,6.882691],"floors":5,"entry":[-128.0812,-187.4145,-131.4328,-192.3187],"roof":"across","raised":2,"height":20.81},{"level":2,"box":[-126.662,-198.893,8,8,6.850249],"floors":5,"entry":[-121.9348,-191.4704,-124.1587,-194.9624],"roof":"hip","raised":2,"height":21.293},{"level":2,"box":[-119.618,-203.207,8,8,6.815219],"floors":5,"entry":[-115.1541,-195.6234,-117.2543,-199.1912],"roof":"gable","raised":3,"height":21.837},{"level":2,"box":[-108.543,-210.346,10.6,6.2,6.759568],"floors":6,"entry":[-102.4696,-202.5561,-105.1969,-207.8413],"roof":"walk","raised":2,"height":23.697,"wing":[3.65,3.3,2]},{"level":2,"box":[-98.702,-215.139,10.6,6.2,6.713321],"floors":4,"entry":[-94.6576,-206.3224,-97.1346,-211.7213],"roof":"paired","raised":1,"height":17.545,"wing":[3.65,3.3,2]},{"level":2,"box":[-90.667,-217.672,5.6,8,6.677859],"floors":5,"entry":[-88.5738,-209.0064,-90.1674,-212.8321],"roof":"hip","raised":1,"height":20.659},{"level":2,"box":[-81.489,-221.591,6.8,7.4,6.635581],"floors":4,"entry":[-76.7508,-213.6313,-78.389,-218.086],"roof":"hip","raised":1,"height":18.937},{"level":2,"box":[-74.839,-223.925,6.8,7.4,6.605728],"floors":3,"entry":[-71.9543,-215.2942,-73.4568,-219.7897],"roof":"hipped-gable","raised":1,"height":14.521},{"level":2,"box":[-66.266,-226.61,10.6,7.4,6.567678],"floors":4,"entry":[-63.7122,-217.8755,-65.0426,-222.425],"roof":"across","raised":2,"height":18.371},{"level":2,"box":[-57.15,-229.697,8,6.2,6.52704],"floors":5,"entry":[-53.4094,-220.6274,-54.8447,-226.3961],"roof":"hip","raised":2,"height":20.901,"wing":[2.88,3.3,2]},{"level":2,"box":[-48.348,-231.097,9.2,7.4,6.489421],"floors":6,"entry":[-46.4843,-222.1896,-47.455,-226.8291],"roof":"across","raised":2,"height":25.437},{"level":2,"box":[-38.267,-232.674,10.6,8,6.446194],"floors":5,"entry":[-36.8393,-223.9908,-37.5112,-228.0759],"roof":"paired","raised":2,"height":21.577},{"level":2,"box":[-23.982,-234.879,10.6,7.4,6.384934],"floors":5,"entry":[-23.0572,-225.826,-23.5386,-230.5414],"roof":"round","raised":1,"height":26.923},{"level":2,"box":[-13.809,-235.696,9.2,7.4,6.341707],"floors":3,"entry":[-13.2769,-226.6114,-13.5542,-231.3433],"roof":"screen","raised":1,"height":13.29},{"level":2,"box":[-4.929,-235.748,8,8,6.304089],"floors":5,"entry":[-4.7447,-226.9504,-4.8313,-231.0895],"roof":"square","raised":1,"height":24.658},{"level":2,"box":[2.728,-236.384,6.8,6.8,6.271647],"floors":5,"entry":[2.6191,-226.9849,2.6808,-232.3245],"roof":"drum","raised":1,"height":22.539},{"level":2,"box":[13.92,-235.689,8,7.4,6.224192],"floors":4,"entry":[16.0448,-226.4323,16.3251,-231.1796],"roof":"across","raised":1,"height":19.625},{"level":2,"box":[40.082,-232.368,10.6,8,6.112372],"floors":6,"entry":[38.5864,-223.6964,39.2901,-227.7762],"roof":"paired","raised":2,"height":24.299},{"level":2,"box":[49.079,-231.556,6.8,6.2,6.074322],"floors":6,"entry":[48.7298,-221.7079,49.9628,-227.5251],"roof":"loft","raised":2,"height":25.827},{"level":2,"box":[56.942,-228.822,9.2,8,6.039291],"floors":6,"entry":[54.8166,-220.2819,55.8164,-224.2994],"roof":"across","raised":2,"height":25.74},{"level":2,"box":[66.052,-227.297,5.6,6.2,6.000379],"floors":4,"entry":[64.688,-217.5878,66.3467,-223.296],"roof":"drum","raised":1,"height":18.946},{"level":2,"box":[86.887,-219.208,8,8,5.905814],"floors":3,"entry":[86.1177,-210.0303,87.649,-213.8936],"roof":"drum","raised":1,"height":16.232},{"level":2,"box":[94.071,-216.55,6.8,7.4,5.873373],"floors":4,"entry":[92.002,-207.5202,93.8932,-211.8735],"roof":"loft","raised":1,"height":18.767},{"level":2,"box":[101.727,-213.393,9.2,6.8,5.838342],"floors":5,"entry":[100.1498,-203.7131,102.4548,-208.5483],"roof":"loggia","raised":1,"height":21.84,"stair":[5.484,2.33]},{"level":2,"box":[110.362,-209.397,9.2,6.2,5.798135],"floors":5,"entry":[105.8393,-200.8159,108.6089,-206.0708],"roof":"gable","raised":2,"height":23.883,"wing":[3.31,3.3,2]},{"level":2,"box":[136.318,-192.771,9.2,7.4,5.667678],"floors":5,"entry":[131.0636,-185.3411,133.8004,-189.2112],"roof":"drum","raised":1,"height":22.686},{"level":2,"box":[146.084,-185.097,8,8,5.615046],"floors":3,"entry":[140.6324,-178.1896,143.1973,-181.4394],"roof":"slate","raised":1,"height":13.572},{"level":2,"box":[152.477,-179.867,8,8,5.580016],"floors":5,"entry":[146.7869,-173.1549,149.464,-176.3128],"roof":"square","raised":1,"height":24.658},{"level":2,"box":[158.835,-175.494,6.8,6.2,5.547574],"floors":4,"entry":[152.3261,-168.3026,156.3121,-172.7066],"roof":"across","raised":1,"height":18.454},{"level":2,"box":[164.257,-169.178,9.2,8,5.512544],"floors":3,"entry":[158.1271,-162.8644,161.011,-165.8347],"roof":"walk","raised":1,"height":13.318},{"level":2,"box":[171.415,-161.922,10.6,8,5.469317],"floors":4,"entry":[165.0174,-155.879,168.0269,-158.7219],"roof":"walk","raised":1,"height":16.393},{"level":2,"box":[177.676,-155.482,6.8,7.4,5.431267],"floors":5,"entry":[170.8277,-149.4888,174.3947,-152.6103],"roof":"gable","raised":1,"height":21.655},{"level":2,"box":[184.851,-146.878,8,7.4,5.383813],"floors":5,"entry":[177.7267,-141.217,181.4378,-144.1657],"roof":"slate","raised":1,"height":20.24},{"level":2,"box":[189.641,-140.136,8,8,5.348782],"floors":5,"entry":[182.5635,-134.9058,185.893,-137.3662],"roof":"gable","raised":2,"height":23.276},{"level":2,"box":[194.086,-133.911,6.8,8,5.316341],"floors":6,"entry":[186.8432,-128.9132,190.2508,-131.2643],"roof":"hip","raised":2,"height":24.288},{"level":2,"box":[197.997,-128.058,6.8,8,5.286487],"floors":5,"entry":[190.6079,-123.2787,194.0842,-125.527],"roof":"slate","raised":2,"height":20.42},{"level":2,"box":[201.731,-122.091,6.8,8,5.256634],"floors":4,"entry":[194.2027,-117.5343,197.7445,-119.6779],"roof":"loggia","raised":1,"height":18.54},{"level":2,"box":[208.187,-111.361,10.6,7.4,5.203571],"floors":5,"entry":[200.1631,-107.0688,204.3428,-109.3045],"roof":"hip","raised":1,"height":21.045},{"level":2,"box":[212.812,-103.623,6.8,6.2,5.165521],"floors":5,"entry":[204.0912,-99.3769,209.4318,-101.9773],"roof":"screen","raised":1,"height":20.02},{"level":2,"box":[216.063,-94.438,12,8,5.124451],"floors":5,"entry":[207.9994,-90.9134,211.7929,-92.5715],"roof":"drum","raised":1,"height":22.832},{"level":2,"box":[220.198,-84.348,9.2,8,5.078204],"floors":6,"entry":[211.98,-81.2004,215.846,-82.6813],"roof":"across","raised":2,"height":25.842},{"level":2,"box":[223.017,-76.584,6.8,8,5.043174],"floors":7,"entry":[215.2399,-72.1165,219.1615,-73.4631],"roof":"hip","raised":3,"height":28.678},{"level":2,"box":[225.957,-69.487,8,6.8,5.010732],"floors":4,"entry":[216.9722,-66.7237,222.0763,-68.2934],"roof":"screen","raised":2,"height":16.786},{"level":2,"box":[229.3,-57.504,9.2,6.8,4.958101],"floors":7,"entry":[220.9078,-52.2374,226.1075,-53.5414],"roof":"across","raised":3,"height":28.884,"stair":[5.484,2.33]},{"level":2,"box":[230.586,-49.312,6.8,8,4.923071],"floors":6,"entry":[221.9807,-47.4717,226.0292,-48.3375],"roof":"round","raised":2,"height":29.399},{"level":2,"box":[232.36,-41.86,8,7.4,4.890629],"floors":5,"entry":[222.9155,-42.8682,227.5958,-43.7114],"roof":"across","raised":1,"height":22.408},{"level":2,"box":[234.364,-33.175,9.2,6.2,4.85301],"floors":5,"entry":[224.7593,-31.8159,230.6407,-32.6485],"roof":"gable","raised":1,"height":23.883,"wing":[3.31,3.3,2]},{"level":2,"box":[234.898,29.155,8,6.2,4.588903],"floors":6,"entry":[225.0896,29.3886,230.9889,30.1208],"roof":"slate","raised":2,"height":23.794,"wing":[2.88,3.3,2]},{"level":2,"box":[232.747,37.824,9.2,8,4.551285],"floors":5,"entry":[224.0605,36.4127,228.1469,37.0768],"roof":"loft","raised":1,"height":22.465},{"level":2,"box":[232.28,45.527,5.6,6.2,4.518843],"floors":3,"entry":[222.7615,43.6612,228.5906,44.8037],"roof":"gable","raised":1,"height":14.426},{"level":2,"box":[229.94,52.241,8,8,4.488989],"floors":4,"entry":[221.359,50.2909,225.3962,51.2081],"roof":"walk","raised":1,"height":17.287},{"level":2,"box":[228.569,59.156,5.6,7.4,4.459136],"floors":5,"entry":[219.7593,56.8758,224.3481,58.0635],"roof":"gable","raised":1,"height":20.357},{"level":2,"box":[226.413,65.868,8,8,4.429283],"floors":5,"entry":[217.9637,63.4101,221.9389,64.5665],"roof":"loggia","raised":1,"height":21.84},{"level":2,"box":[222.965,78.559,10.6,6.8,4.373631],"floors":5,"entry":[213.1724,78.0163,218.2245,79.7964],"roof":"slate","raised":1,"height":20.02,"stair":[5.484,2.33]},{"level":2,"box":[219.868,87.664,8,6.2,4.332993],"floors":4,"entry":[210.3201,85.4075,215.842,87.6091],"roof":"hipped-gable","raised":2,"height":19.161,"wing":[2.88,3.3,2]},{"level":2,"box":[215.592,95.507,9.2,8,4.295374],"floors":5,"entry":[207.5466,91.9424,211.3318,93.6193],"roof":"walk","raised":2,"height":20.345},{"level":2,"box":[211.264,104.734,10.6,8,4.252147],"floors":6,"entry":[203.3796,100.8254,207.0888,102.6642],"roof":"loft","raised":2,"height":26.494},{"level":2,"box":[206.803,113.91,9.2,7.4,4.20892],"floors":5,"entry":[200.294,106.8238,204.464,109.1207],"roof":"loft","raised":2,"height":21.64},{"level":2,"box":[201.801,121.976,9.2,8,4.168713],"floors":4,"entry":[194.2696,117.4237,197.8126,119.5653],"roof":"hip","raised":2,"height":18.253},{"level":2,"box":[172.283,161.437,5.6,7.4,3.959481],"floors":4,"entry":[165.6428,155.2143,169.1016,158.4553],"roof":"gable","raised":1,"height":17.411},{"level":2,"box":[167.168,167.152,9.2,6.8,3.92704],"floors":5,"entry":[160.5211,160.5054,164.2972,164.2812],"roof":"screen","raised":1,"height":20.547},{"level":2,"box":[160.559,173.101,8,7.4,3.889421],"floors":5,"entry":[154.3709,166.429,157.5943,169.9042],"roof":"drum","raised":1,"height":22.686},{"level":2,"box":[152.085,181.375,8,6.2,3.839378],"floors":4,"entry":[143.7991,175.644,147.6257,180.2077],"roof":"drum","raised":1,"height":19.093,"wing":[2.88,3.3,3]},{"level":2,"box":[145.086,185.881,8,8,3.804348],"floors":6,"entry":[139.671,178.9441,142.2183,182.2077],"roof":"hip","raised":2,"height":25.505},{"level":2,"box":[139.51,191.216,6.8,6.2,3.771906],"floors":4,"entry":[133.7933,183.3804,137.2943,188.1789],"roof":"across","raised":1,"height":18.014},{"level":2,"box":[133.741,195.295,6.8,6.2,3.742052],"floors":3,"entry":[126.8538,188.2475,130.2136,193.1537],"roof":"round","raised":1,"height":19.901},{"level":2,"box":[127.366,198.443,6.8,8,3.712199],"floors":5,"entry":[121.1782,191.9501,123.4179,195.4395],"roof":"drum","raised":1,"height":22.539},{"level":2,"box":[120.337,202.782,9.2,8,3.677169],"floors":5,"entry":[115.8464,195.2142,117.9592,198.7745],"roof":"loggia","raised":1,"height":21.84},{"level":2,"box":[110.864,208.792,5.6,6.8,3.629714],"floors":4,"entry":[106.4557,200.4899,108.96,205.2062],"roof":"loggia","raised":1,"height":18.54},{"level":2,"box":[103.261,212.322,10.6,7.4,3.594253],"floors":4,"entry":[102.84,202.3683,104.9283,206.6622],"roof":"loft","raised":2,"height":18.34},{"level":2,"box":[93.869,216.31,9.2,8,3.551026],"floors":6,"entry":[90.3663,208.2377,92.0144,212.0355],"roof":"across","raised":2,"height":25.74},{"level":2,"box":[63.503,227.088,8,8,3.41427],"floors":6,"entry":[61.1335,218.6131,62.2485,222.6001],"roof":"slate","raised":2,"height":23.28},{"level":2,"box":[56.841,229.465,5.6,6.8,3.384417],"floors":5,"entry":[54.5809,220.3405,55.8649,225.5238],"roof":"gable","raised":1,"height":19.837},{"level":2,"box":[50.564,230.929,6.8,6.8,3.357152],"floors":4,"entry":[48.5538,221.7465,49.696,226.9629],"roof":"loggia","raised":1,"height":18.54},{"level":2,"box":[39.603,233.363,8,6.2,3.309697],"floors":5,"entry":[36.5597,224.0366,37.5544,229.8973],"roof":"porch","raised":1,"height":20.58,"wing":[2.88,3.3,3]},{"level":2,"box":[29.975,233.887,10.6,8,3.269059],"floors":5,"entry":[28.8565,225.1584,29.3827,229.2648],"roof":"gable","raised":1,"height":24.004},{"level":2,"box":[20.448,234.912,8,8,3.22842],"floors":4,"entry":[19.6851,226.1449,20.0441,230.2693],"roof":"gable","raised":1,"height":19.913},{"level":2,"box":[11.643,236.413,9.2,6.2,3.190801],"floors":4,"entry":[9.5126,226.8006,9.8051,232.7394],"roof":"across","raised":2,"height":17.558,"wing":[3.31,3.3,2]},{"level":2,"box":[2.733,235.784,8,8,3.153183],"floors":4,"entry":[2.6309,226.9848,2.6789,231.1245],"roof":"lantern","raised":1,"height":19.791},{"level":2,"box":[-5.548,236.635,8,6.2,3.118153],"floors":6,"entry":[-5.3204,226.9376,-5.4596,232.876],"roof":"across","raised":2,"height":24.95,"wing":[2.88,3.3,3]},{"level":2,"box":[-17.92,235.118,9.2,8,3.065521],"floors":5,"entry":[-17.2516,226.3435,-17.5663,230.4715],"roof":"across","raised":1,"height":21.567},{"level":2,"box":[-26.75,234.278,8,8,3.027902],"floors":4,"entry":[-25.7521,225.5345,-26.2218,229.6478],"roof":"gable","raised":1,"height":18.807},{"level":2,"box":[-35.678,233.996,9.2,6.2,2.990284],"floors":3,"entry":[-35.8514,224.151,-36.7477,230.0291],"roof":"across","raised":1,"height":15.636,"wing":[3.31,3.3,2]},{"level":2,"box":[-44.285,231.604,8,8,2.952665],"floors":5,"entry":[-42.6319,222.9608,-43.4094,227.0271],"roof":"gable","raised":1,"height":23.276},{"level":2,"box":[-55.815,229.099,8,8,2.902622],"floors":4,"entry":[-53.7315,220.5491,-54.7115,224.5715],"roof":"hip","raised":1,"height":18.593},{"level":2,"box":[-63.377,227.746,6.8,6.8,2.87018],"floors":3,"entry":[-60.857,218.6903,-62.2886,223.8348],"roof":"gable","raised":1,"height":14.794},{"level":2,"box":[-70.236,226.039,6.8,6.2,2.840327],"floors":3,"entry":[-67.3575,216.7763,-69.1201,222.4488],"roof":"across","raised":1,"height":15.348},{"level":2,"box":[-76.372,224.041,5.6,6.2,2.813062],"floors":5,"entry":[-73.2421,214.8595,-75.1587,220.4818],"roof":"gable","raised":1,"height":19.882},{"level":2,"box":[-84.053,220.631,10.6,7.4,2.7776],"floors":7,"entry":[-80.8138,212.1276,-82.5012,216.5571],"roof":"paired","raised":3,"height":28.087},{"level":2,"box":[-96.44,216.163,8,6.2,2.721949],"floors":5,"entry":[-93.801,206.7133,-96.223,212.1421],"roof":"across","raised":2,"height":22.085,"wing":[2.88,3.3,3]},{"level":2,"box":[-104.501,212.383,9.2,6.2,2.68433],"floors":6,"entry":[-101.7013,202.943,-104.3264,208.2781],"roof":"across","raised":2,"height":24.687,"wing":[3.31,3.3,2]},{"level":2,"box":[-111.988,207.51,8,8,2.646712],"floors":5,"entry":[-105.4542,201.0184,-107.4279,204.6755],"roof":"lantern","raised":1,"height":22.31},{"level":2,"box":[-119.642,204.237,8,6.2,2.611681],"floors":5,"entry":[-115.9789,195.1356,-118.9836,200.2649],"roof":"hip","raised":1,"height":21.181,"wing":[2.88,3.3,2]},{"level":2,"box":[-131.412,196.87,12,6.2,2.55301],"floors":4,"entry":[-129.7445,186.2669,-133.067,191.2445],"roof":"round","raised":1,"height":20.391,"wing":[3.65,3.3,3]},{"level":2,"box":[-138.888,191.669,5.6,6.2,2.514529],"floors":3,"entry":[-133.1967,183.8141,-136.6822,188.6241],"roof":"loft","raised":1,"height":15.561},{"level":2,"box":[175.377,-127.626,7.64,9.4,2.199887],"floors":6,"entry":[183.5437,-133.5691,179.7112,-130.78],"roof":"loft","raised":2,"height":25.321},{"level":2,"box":[179.844,-121.787,6.494,10,2.166044],"floors":5,"entry":[188.8637,-125.9345,185.4406,-123.6164],"roof":"gable","raised":0,"height":21.599},{"level":2,"box":[186.594,-111.168,6.494,10,2.108103],"floors":5,"entry":[195.0135,-116.184,191.4569,-114.0651],"roof":"slate","raised":1,"height":19.981},{"level":2,"box":[189.742,-103.845,8.787,8.2,2.071559],"floors":5,"entry":[199.1282,-108.9815,193.9175,-106.1298],"roof":"round","raised":0,"height":26.573,"wing":[3.31,3.3,3]},{"level":2,"box":[194.476,-96.721,7.64,10,2.032315],"floors":6,"entry":[203.2506,-101.0851,199.5437,-99.2415],"roof":"gable","raised":0,"height":26.104},{"level":2,"box":[199.258,-86.441,7.64,10,1.98011],"floors":5,"entry":[208.2485,-90.3414,204.4505,-88.6938],"roof":"gable","raised":0,"height":21.973},{"level":2,"box":[201.853,-80.195,5.348,10,1.948967],"floors":4,"entry":[211.4505,-82.5692,207.6067,-81.0421],"roof":"slate","raised":1,"height":16.688},{"level":2,"box":[203.604,-73.015,8.787,8.2,1.915124],"floors":5,"entry":[213.1114,-78.1827,207.5257,-76.1796],"roof":"walk","raised":1,"height":20.074,"wing":[3.31,3.3,3]},{"level":2,"box":[206.243,-66.176,5.348,8.8,1.88128],"floors":4,"entry":[216.5509,-68.0786,211.47,-66.4484],"roof":"walk","raised":1,"height":16.405},{"level":2,"box":[209.114,-56.453,7.64,8.8,1.834476],"floors":6,"entry":[218.4768,-61.6189,213.3351,-60.2309],"roof":"round","raised":2,"height":29.275},{"level":2,"box":[212.837,-41.787,8.787,9.4,1.764664],"floors":6,"entry":[222.7475,-43.7328,218.0963,-42.8196],"roof":"hipped-gable","raised":0,"height":26.177},{"level":2,"box":[213.839,38.064,7.64,10,1.394637],"floors":6,"entry":[223.4869,39.7817,219.411,39.0562],"roof":"porch","raised":2,"height":23.883},{"level":2,"box":[211.669,44.519,5.348,8.2,1.363494],"floors":4,"entry":[222.1398,46.7214,216.327,45.4988],"roof":"gable","raised":1,"height":17.513},{"level":2,"box":[209.757,56.372,6.494,10,1.308253],"floors":5,"entry":[219.2214,58.915,215.2233,57.8405],"roof":"hip","raised":0,"height":20.992},{"level":2,"box":[207.156,63.262,7.64,8.8,1.27441],"floors":4,"entry":[217.1024,66.2991,211.9952,64.7394],"roof":"hipped-gable","raised":1,"height":19.044},{"level":2,"box":[203.654,74.638,8.787,9.4,1.219504],"floors":5,"entry":[214.127,75.3567,209.6942,73.7321],"roof":"gable","raised":1,"height":22.146},{"level":2,"box":[200.569,82.57,7.64,9.4,1.18026],"floors":6,"entry":[209.9081,86.4153,205.525,84.6109],"roof":"hip","raised":1,"height":25.146},{"level":2,"box":[197.66,89.31,6.494,9.4,1.146417],"floors":4,"entry":[206.1901,94.9456,201.8758,92.9962],"roof":"walk","raised":1,"height":17.198},{"level":2,"box":[194.794,96.08,7.64,10,1.112573],"floors":7,"entry":[202.4433,102.6922,198.7432,100.8672],"roof":"hip","raised":1,"height":29.713},{"level":2,"box":[182.565,117.115,5.348,9.4,1.000422],"floors":5,"entry":[191.0657,122.568,187.076,120.0086],"roof":"hip","raised":0,"height":20.903},{"level":2,"box":[175.097,127.501,6.494,8.8,0.941412],"floors":6,"entry":[184.4555,132.3072,180.1433,129.1672],"roof":"gable","raised":0,"height":23.975},{"level":2,"box":[171.638,132.613,5.348,9.4,0.912969],"floors":5,"entry":[179.6302,138.7876,175.8793,135.8896],"roof":"slate","raised":0,"height":20.493},{"level":2,"box":[168.029,137.63,6.494,10,0.884526],"floors":4,"entry":[175.6105,143.84,172.4078,141.2167],"roof":"hip","raised":1,"height":17.19},{"level":2,"box":[160.397,146.009,8.787,9.4,0.832321],"floors":5,"entry":[167.8655,152.8077,164.3603,149.6169],"roof":"hip","raised":1,"height":22.747},{"level":2,"box":[155.169,151.981,6.494,10,0.795777],"floors":6,"entry":[161.0303,159.9945,158.0768,157.1017],"roof":"slate","raised":0,"height":23.621},{"level":2,"box":[135.751,169.166,7.64,9.4,0.676245],"floors":5,"entry":[142.0722,177.0437,139.1056,173.3469],"roof":"hip","raised":2,"height":23.079},{"level":2,"box":[130.129,173.903,6.494,10,0.642402],"floors":5,"entry":[137.2966,180.7723,134.8198,177.4622],"roof":"drum","raised":0,"height":22.465},{"level":2,"box":[120.71,180.207,8.787,9.4,0.590196],"floors":5,"entry":[128.754,186.953,126.1266,183.0305],"roof":"gable","raised":1,"height":22.146},{"level":2,"box":[114.046,184.497,6.494,9.4,0.553653],"floors":5,"entry":[119.3561,193.0884,116.8638,189.0565],"roof":"square","raised":0,"height":24.062},{"level":2,"box":[107.439,187.73,7.64,8.2,0.519809],"floors":5,"entry":[112.7542,197.0165,109.8037,191.861],"roof":"loggia","raised":1,"height":21.84,"wing":[2.88,3.3,3]},{"level":2,"box":[96.767,194.453,10.124,10,0.461754],"floors":5,"entry":[98.1003,204.7079,96.267,201.0239],"roof":"lantern","raised":0,"height":22.31},{"level":2,"box":[88.974,198.14,6.494,10,0.42206],"floors":6,"entry":[92.9883,207.0801,91.2924,203.3034],"roof":"loggia","raised":0,"height":25.14},{"level":2,"box":[-36.327,214.141,8.787,10,-0.168039],"floors":6,"entry":[-37.9657,223.8026,-37.2733,219.7209],"roof":"slate","raised":0,"height":23.158},{"level":2,"box":[-44.126,212.67,6.494,10,-0.204583],"floors":5,"entry":[-46.1171,222.2661,-45.276,218.2124],"roof":"loggia","raised":0,"height":21.84},{"level":2,"box":[-50.156,211.33,5.348,10,-0.233026],"floors":6,"entry":[-52.4195,220.8647,-51.4634,216.8366],"roof":"gable","raised":0,"height":23.3},{"level":2,"box":[-58.516,208.857,11.462,9.4,-0.27317],"floors":5,"entry":[-57.0914,219.7034,-55.8236,215.1783],"roof":"loft","raised":1,"height":22.428},{"level":2,"box":[-67.315,205.874,6.494,8.8,-0.316014],"floors":5,"entry":[-72.0885,215.2493,-70.4307,210.1792],"roof":"gable","raised":0,"height":21.599},{"level":2,"box":[-76.538,203.268,5.348,10,-0.360119],"floors":5,"entry":[-78.7388,212.9065,-77.2813,209.0358],"roof":"square","raised":1,"height":26.565},{"level":2,"box":[-82.872,200.12,5.348,8.8,-0.392612],"floors":5,"entry":[-86.8509,209.7282,-84.8078,204.7945],"roof":"porch","raised":0,"height":20.58},{"level":2,"box":[-104.524,190.396,6.494,10,-0.502063],"floors":5,"entry":[-107.8144,199.7625,-105.8248,196.1385],"roof":"hipped-gable","raised":1,"height":20.08},{"level":2,"box":[-115.374,184.023,6.494,10,-0.560004],"floors":5,"entry":[-120.58,192.3265,-118.3809,188.8188],"roof":"screen","raised":0,"height":20.256},{"level":2,"box":[-123.345,177.684,6.494,8.2,-0.606808],"floors":5,"entry":[-129.4464,186.4742,-126.0592,181.5946],"roof":"screen","raised":1,"height":20.06},{"level":2,"box":[-129.354,174.481,6.494,10,-0.637952],"floors":5,"entry":[-135.1901,182.353,-132.7245,179.0273],"roof":"loggia","raised":0,"height":21.84},{"level":3,"box":[-121.092,-165.29,6.8,5.8,6.915457],"floors":2,"entry":[-115.0471,-159.9161,-117.6163,-163.4231],"roof":"across","raised":0,"height":10.48},{"level":3,"box":[-115.83,-169.019,5.6,5.8,6.883983],"floors":4,"entry":[-112.5162,-161.7069,-114.9724,-165.291],"roof":"gable","raised":0,"height":16.663},{"level":3,"box":[-110.454,-172.58,6.8,5.8,6.852509],"floors":3,"entry":[-107.6231,-165.0038,-109.9666,-168.6654],"roof":"across","raised":0,"height":14.69},{"level":3,"box":[-100.012,-178.146,9.2,7,6.79474],"floors":4,"entry":[-93.7523,-173.2614,-95.3011,-176.0203],"roof":"across","raised":0,"height":18.602},{"level":3,"box":[-91.135,-183.182,10.6,6.4,6.744839],"floors":3,"entry":[-87.7496,-176.3775,-89.4155,-179.7259],"roof":"across","raised":0,"height":15.433},{"level":3,"box":[-82.323,-186.98,8,7,6.697927],"floors":2,"entry":[-76.934,-181.3565,-78.2065,-184.2468],"roof":"drum","raised":0,"height":12.688},{"level":3,"box":[-74.697,-190.155,8,7,6.657489],"floors":4,"entry":[-72.028,-183.3602,-73.176,-186.2828],"roof":"lantern","raised":0,"height":19.01},{"level":3,"box":[-63.106,-194.625,9.2,6.4,6.596732],"floors":4,"entry":[-60.7615,-187.3954,-61.915,-190.9531],"roof":"slate","raised":0,"height":16.59},{"level":3,"box":[-53.928,-197.054,9.2,7,6.550317],"floors":2,"entry":[-49.0371,-190.7993,-49.8723,-193.8509],"roof":"across","raised":0,"height":10.481},{"level":3,"box":[-45.323,-199.209,8,7,6.506891],"floors":4,"entry":[-46.2996,-191.482,-47.0002,-194.5613],"roof":"slate","raised":0,"height":16.766},{"level":3,"box":[-38.432,-200.653,5.6,7,6.472429],"floors":4,"entry":[-37.0588,-193.4829,-37.6495,-196.5669],"roof":"slate","raised":0,"height":16.641},{"level":3,"box":[-32.193,-202.355,6.8,5.8,6.440955],"floors":3,"entry":[-29.2718,-194.8132,-29.9548,-199.1065],"roof":"across","raised":0,"height":14.967},{"level":3,"box":[-23.916,-202.895,9.2,7,6.400516],"floors":2,"entry":[-20.0129,-195.9808,-20.3832,-199.1229],"roof":"drum","raised":0,"height":12.688},{"level":3,"box":[-12.771,-203.9,5.6,7,6.345736],"floors":2,"entry":[-10.9168,-196.6973,-11.1134,-199.8361],"roof":"gable","raised":0,"height":10.723},{"level":3,"box":[-4.428,-204.852,10.6,5.8,6.304799],"floors":3,"entry":[-0.2827,-196.9998,-0.3774,-201.3789],"roof":"hipped-gable","raised":0,"height":17.517},{"level":3,"box":[4.558,-204.249,6.8,7,6.260875],"floors":4,"entry":[4.3948,-196.951,4.4648,-200.0902],"roof":"porch","raised":0,"height":17.28},{"level":3,"box":[12.22,-204.235,8,6.4,6.223425],"floors":2,"entry":[11.7658,-196.6483,11.9892,-200.3817],"roof":"across","raised":0,"height":11.445},{"level":3,"box":[21.784,-203.437,10.6,6.4,6.176512],"floors":4,"entry":[20.9747,-195.8802,21.3729,-199.599],"roof":"loft","raised":0,"height":19.125},{"level":3,"box":[32.561,-201.689,10.6,7,6.123126],"floors":3,"entry":[31.3972,-194.4819,31.8977,-197.5818],"roof":"gable","raised":0,"height":17.804},{"level":3,"box":[45.575,-199.767,8,5.8,6.058883],"floors":3,"entry":[43.818,-192.0651,44.7833,-196.2963],"roof":"across","raised":0,"height":14.292},{"level":3,"box":[53.692,-198.051,8,5.2,6.018445],"floors":2,"entry":[51.5468,-190.1366,52.8394,-194.9045],"roof":"across","raised":0,"height":10.566},{"level":3,"box":[76.323,-189.508,9.2,7,5.900317],"floors":4,"entry":[70.7422,-183.8601,71.9241,-186.7949],"roof":"slate","raised":0,"height":16.763},{"level":3,"box":[83.922,-186.268,6.8,7,5.859879],"floors":3,"entry":[79.3701,-180.3036,80.663,-183.1731],"roof":"hip","raised":0,"height":15.136},{"level":3,"box":[90.555,-183.804,6.8,5.8,5.825417],"floors":3,"entry":[87.0636,-176.7171,88.9817,-180.6102],"roof":"round","raised":0,"height":19.271},{"level":3,"box":[97.088,-179.756,8,7,5.787967],"floors":2,"entry":[93.6191,-173.3334,95.1113,-176.0961],"roof":"across","raised":0,"height":11.808},{"level":3,"box":[105.876,-175.777,10.6,5.2,5.741054],"floors":4,"entry":[101.6446,-168.7524,104.1935,-172.984],"roof":"across","raised":0,"height":17.83},{"level":3,"box":[114.599,-169.131,10.6,7,5.687668],"floors":3,"entry":[107.1914,-165.2846,108.9752,-167.9173],"roof":"slate","raised":0,"height":13.654},{"level":3,"box":[125.221,-161.425,8,7,5.623425],"floors":2,"entry":[120.7467,-155.6574,122.6713,-158.1384],"roof":"across","raised":0,"height":11.808},{"level":3,"box":[132.848,-155.604,10.6,6.4,5.576512],"floors":3,"entry":[127.9135,-149.8237,130.3419,-152.6681],"roof":"across","raised":0,"height":14.466},{"level":3,"box":[141.538,-148.159,5.6,5.8,5.520636],"floors":4,"entry":[136.0811,-142.4462,139.079,-145.5844],"roof":"gable","raised":0,"height":17.177},{"level":3,"box":[170.098,-113.16,8,7,5.299421],"floors":3,"entry":[165.4819,-106.8865,168.1113,-108.6358],"roof":"drum","raised":0,"height":15.988},{"level":3,"box":[174.471,-106.869,6.8,6.4,5.261971],"floors":2,"entry":[167.9904,-102.8991,171.1797,-104.8526],"roof":"loggia","raised":0,"height":11.94},{"level":3,"box":[178.089,-100.114,8,7,5.22452],"floors":3,"entry":[173.0163,-94.2038,175.7692,-95.7513],"roof":"lantern","raised":0,"height":16.564},{"level":3,"box":[183.392,-92.057,10.6,5.2,5.177608],"floors":2,"entry":[176.0635,-88.3779,180.4785,-90.594],"roof":"loggia","raised":0,"height":11.94},{"level":3,"box":[187.218,-81.779,10.6,7,5.124222],"floors":4,"entry":[180.5286,-78.857,183.406,-80.1139],"roof":"paired","raised":0,"height":17.453},{"level":3,"box":[192.437,-70.371,6.8,5.8,5.062967],"floors":2,"entry":[185.0174,-67.6578,189.0934,-69.1483],"roof":"loft","raised":0,"height":12.314},{"level":3,"box":[195.627,-61.944,10.6,5.2,5.019042],"floors":3,"entry":[187.8098,-59.4684,192.5193,-60.9596],"roof":"slate","raised":0,"height":13.312},{"level":3,"box":[198.317,-52.702,8,5.2,4.97213],"floors":2,"entry":[191.0594,-48.0137,195.8511,-49.2871],"roof":"across","raised":0,"height":10.44},{"level":3,"box":[199.984,-43.217,10.6,6.4,4.925218],"floors":4,"entry":[192.5552,-41.6114,196.2108,-42.4014],"roof":"across","raised":0,"height":17.754},{"level":3,"box":[202.186,-33.237,9.2,5.8,4.875317],"floors":3,"entry":[194.8649,-28.9251,199.171,-29.633],"roof":"across","raised":0,"height":15.36},{"level":3,"box":[157.225,131.394,10.6,5.8,4.016254],"floors":4,"entry":[151.1632,126.3277,154.4934,129.1107],"roof":"gable","raised":0,"height":19.896},{"level":3,"box":[150.035,138.665,9.2,7,3.966353],"floors":3,"entry":[144.6739,133.7104,146.9799,135.8416],"roof":"loggia","raised":0,"height":15.24},{"level":3,"box":[144.73,145.042,6.8,5.8,3.925915],"floors":4,"entry":[139.1501,139.4498,142.2156,142.522],"roof":"across","raised":0,"height":18.577},{"level":3,"box":[139.238,149.504,6.8,7,3.891453],"floors":3,"entry":[133.0136,145.3147,135.1587,147.6179],"roof":"square","raised":0,"height":20.193},{"level":3,"box":[133.543,154.612,8,7,3.854003],"floors":4,"entry":[128.7709,149.0874,130.8234,151.4637],"roof":"porch","raised":0,"height":17.28},{"level":3,"box":[124.393,162.064,8,7,3.796234],"floors":4,"entry":[119.9483,156.2735,121.8601,158.7644],"roof":"hip","raised":0,"height":19.058},{"level":3,"box":[101.933,177.054,9.2,7,3.663963],"floors":2,"entry":[95.6207,172.2373,97.1993,174.9792],"roof":"drum","raised":0,"height":12.688},{"level":3,"box":[94.691,181.03,6.8,7,3.623524],"floors":3,"entry":[91.3079,174.5619,92.7632,177.3443],"roof":"hip","raised":0,"height":16.044},{"level":3,"box":[88.105,184.991,8,5.8,3.586074],"floors":4,"entry":[84.708,177.8582,86.5742,181.7765],"roof":"screen","raised":0,"height":16.542},{"level":3,"box":[77.164,189.491,8,6.4,3.528305],"floors":2,"entry":[74.2977,182.4523,75.7083,185.9161],"roof":"walk","raised":0,"height":10.51},{"level":3,"box":[52.742,197.375,9.2,7,3.402708],"floors":4,"entry":[50.8571,190.3222,51.6677,193.3558],"roof":"across","raised":0,"height":19.066},{"level":3,"box":[44.188,199.771,8,6.4,3.359281],"floors":2,"entry":[42.5468,192.3506,43.3545,196.0024],"roof":"across","raised":0,"height":10.167},{"level":3,"box":[37.279,201.175,5.6,6.4,3.324819],"floors":3,"entry":[37.2697,193.4424,37.952,197.1247],"roof":"slate","raised":0,"height":13.984},{"level":3,"box":[13.595,203.847,8,7,3.208186],"floors":2,"entry":[13.1092,196.5633,13.3181,199.6964],"roof":"across","raised":0,"height":11.808},{"level":3,"box":[4.032,204.86,10.6,5.8,3.161273],"floors":3,"entry":[3.8769,196.9618,3.9623,201.301],"roof":"slate","raised":0,"height":13.134},{"level":3,"box":[-5.579,204.824,8,5.8,3.114361],"floors":4,"entry":[-5.364,196.927,-5.4821,201.2654],"roof":"loggia","raised":0,"height":18.54},{"level":3,"box":[-13.814,203.832,8,7,3.073923],"floors":3,"entry":[-15.9801,196.3508,-16.1937,199.5016],"roof":"across","raised":0,"height":14.908},{"level":3,"box":[-25.56,202.695,8,7,3.016154],"floors":2,"entry":[-24.6467,195.4521,-25.0395,198.5675],"roof":"slate","raised":0,"height":10.54},{"level":3,"box":[-33.18,201.892,6.8,6.4,2.978704],"floors":3,"entry":[-31.9474,194.3923,-32.5539,198.0828],"roof":"walk","raised":0,"height":13.991},{"level":3,"box":[-41.254,200.091,9.2,7,2.938265],"floors":4,"entry":[-36.7717,193.5377,-37.4106,196.6364],"roof":"slate","raised":0,"height":16.568},{"level":3,"box":[-50.716,198.834,9.2,5.2,2.891851],"floors":3,"entry":[-51.6549,190.1073,-52.8817,194.9171],"roof":"across","raised":0,"height":14.674},{"level":3,"box":[-59.04,195.583,8,7,2.848425],"floors":2,"entry":[-59.478,187.8067,-60.3906,190.83],"roof":"across","raised":0,"height":11.568},{"level":3,"box":[-66.419,193.519,6.8,6.4,2.810975],"floors":4,"entry":[-63.9516,186.3309,-65.1658,189.8683],"roof":"loft","raised":0,"height":19.992},{"level":3,"box":[-77.368,189.084,9.2,7,2.753206],"floors":3,"entry":[-74.6031,182.3277,-75.7922,185.2338],"roof":"across","raised":0,"height":15.599},{"level":3,"box":[-87.347,184.686,12,7,2.699819],"floors":4,"entry":[-84.226,178.087,-85.5685,180.9255],"roof":"loggia","raised":0,"height":18.54},{"level":3,"box":[-95.883,181.421,5.6,5.2,2.655397],"floors":2,"entry":[-90.8113,174.8208,-93.1219,179.1927],"roof":"slate","raised":0,"height":9.999},{"level":3,"box":[-103.227,177.345,10.6,5.2,2.614461],"floors":4,"entry":[-99.1022,170.2579,-101.5873,174.5273],"roof":"across","raised":0,"height":17.814},{"level":3,"box":[-110.942,171.553,8,7,2.567548],"floors":3,"entry":[-106.9774,165.4232,-108.6825,168.0599],"roof":"across","raised":0,"height":14.331},{"level":3,"box":[-116.787,167.629,5.6,7,2.533086],"floors":3,"entry":[-113.7595,160.8347,-115.5573,163.4151],"roof":"hip","raised":0,"height":13.299},{"level":3,"box":[-106.154,-154.92,6.483,7.2,3.742329],"floors":5,"entry":[-110.0135,-163.4198,-107.225,-159.3502],"roof":"slate","raised":0,"height":20.407},{"level":3,"box":[-99.132,-159.858,10.108,7.8,3.696677],"floors":5,"entry":[-106.6702,-165.6214,-104.3982,-161.9576],"roof":"loft","raised":0,"height":22.346},{"level":3,"box":[-71.447,-174.651,5.339,9,3.529907],"floors":6,"entry":[-73.3528,-182.8343,-72.1656,-179.9322],"roof":"hip","raised":0,"height":23.535},{"level":3,"box":[-64.494,-177.017,8.773,8.4,3.490983],"floors":6,"entry":[-67.4381,-185.0975,-66.1578,-181.5835],"roof":"across","raised":0,"height":24.995},{"level":3,"box":[-56.531,-180.033,7.628,9,3.445849],"floors":5,"entry":[-61.4389,-187.1744,-60.5032,-184.1943],"roof":"hip","raised":0,"height":20.989},{"level":3,"box":[-48.274,-182.11,8.773,8.4,3.400714],"floors":5,"entry":[-50.4776,-190.4232,-49.5193,-186.8081],"roof":"across","raised":0,"height":22.616},{"level":3,"box":[82.559,-168.68,10.108,7.2,2.686429],"floors":5,"entry":[86.6031,-176.9432,84.4314,-172.5062],"roof":"across","raised":0,"height":22.066},{"level":3,"box":[91.338,-164.435,8.773,7.8,2.634565],"floors":4,"entry":[98.2053,-170.7768,96.1084,-167.0018],"roof":"loft","raised":0,"height":18.34},{"level":3,"box":[98.166,-160.453,6.483,7.8,2.592536],"floors":4,"entry":[102.8109,-168.0444,100.5459,-164.3423],"roof":"gable","raised":0,"height":17.56},{"level":3,"box":[109.655,-153.569,6.483,9,2.521507],"floors":3,"entry":[114.4777,-160.3242,112.6531,-157.7688],"roof":"hip","raised":0,"height":14.562},{"level":3,"box":[117.384,-146.978,6.483,7.8,2.467676],"floors":4,"entry":[121.6674,-154.9388,118.9632,-151.5528],"roof":"square","raised":0,"height":21.538},{"level":3,"box":[122.377,-142.453,6.483,7.2,2.431859],"floors":5,"entry":[128.3715,-149.4314,125.1525,-145.6843],"roof":"slate","raised":0,"height":20.307},{"level":3,"box":[141.181,-123.842,7.628,7.2,2.290865],"floors":4,"entry":[148.0968,-129.9089,144.3831,-126.6513],"roof":"across","raised":0,"height":18.765},{"level":3,"box":[146.859,-117.533,8.773,7.8,2.24573],"floors":3,"entry":[153.8074,-123.0946,150.419,-120.3828],"roof":"across","raised":0,"height":16.355},{"level":3,"box":[152.356,-110.315,8.773,7.8,2.19749],"floors":5,"entry":[159.5643,-115.5346,156.049,-112.9893],"roof":"across","raised":0,"height":21.56},{"level":3,"box":[168.764,-83.746,6.483,8.4,2.031425],"floors":6,"entry":[175.7409,-89.0175,172.3967,-87.358],"roof":"hip","raised":0,"height":24.41},{"level":3,"box":[171.928,-77.772,6.483,9,1.995607],"floors":4,"entry":[178.816,-82.6671,175.9611,-81.3757],"roof":"round","raised":0,"height":21.816},{"level":3,"box":[174.765,-70.368,8.773,8.4,1.953578],"floors":3,"entry":[181.6306,-76.2845,178.1814,-74.8957],"roof":"across","raised":0,"height":15.492},{"level":3,"box":[177.196,-62.212,7.628,7.2,1.908443],"floors":4,"entry":[185.8767,-65.2598,181.2157,-63.6233],"roof":"loggia","raised":0,"height":18.54},{"level":3,"box":[179.823,-54.154,8.773,7.2,1.863309],"floors":3,"entry":[188.6319,-56.8067,183.9018,-55.3822],"roof":"across","raised":0,"height":15.729},{"level":3,"box":[181.956,47.681,6.483,7.8,1.314511],"floors":6,"entry":[190.5656,49.9373,186.3674,48.8372],"roof":"hip","raised":0,"height":24.511},{"level":3,"box":[180.366,55.461,8.773,9,1.272482],"floors":5,"entry":[188.2992,57.9001,185.2978,56.9773],"roof":"hip","raised":0,"height":23.925},{"level":3,"box":[177.68,63.542,7.628,9,1.227348],"floors":6,"entry":[186.3357,63.9374,183.3946,62.8856],"roof":"gable","raised":0,"height":24.544},{"level":3,"box":[174.575,70.839,7.628,8.4,1.185319],"floors":4,"entry":[182.5439,74.0724,179.0784,72.6661],"roof":"hipped-gable","raised":0,"height":19.357},{"level":3,"box":[170.928,78.518,8.773,7.8,1.140184],"floors":3,"entry":[179.0159,82.2332,175.0721,80.4215],"roof":"porch","raised":0,"height":13.98},{"level":3,"box":[165.556,90.548,10.108,9,1.070308],"floors":6,"entry":[172.8376,94.5312,170.0828,93.0245],"roof":"loggia","raised":0,"height":25.14},{"level":3,"box":[160.946,98.51,7.628,9,1.02155],"floors":4,"entry":[168.0249,102.8427,165.3468,101.2035],"roof":"round","raised":0,"height":24.408},{"level":3,"box":[156.491,104.365,6.483,7.8,0.982627],"floors":5,"entry":[164.7894,107.9512,161.1842,105.5469],"roof":"gable","raised":0,"height":20.048},{"level":4,"box":[-102.393,-145.051,12,4.5,6.897867],"floors":3,"entry":[-98.327,-139.2912,-100.7146,-142.6734],"roof":"slate","raised":0,"height":13.764},{"level":4,"box":[-93.54,-150.382,8,5.4,6.839639],"floors":3,"entry":[-90.0543,-144.7773,-91.7656,-147.5285],"roof":"hip","raised":0,"height":14.724},{"level":4,"box":[-84.487,-155.307,12,6,6.781411],"floors":4,"entry":[-77.4951,-151.8709,-78.785,-154.2421],"roof":"square","raised":0,"height":22.337},{"level":4,"box":[-75.306,-159.96,8,6,6.723183],"floors":2,"entry":[-75.0261,-153.1056,-76.1595,-155.513],"roof":"slate","raised":0,"height":9.821},{"level":4,"box":[-68.316,-163.068,6.8,6,6.679915],"floors":4,"entry":[-65.8819,-157.2572,-66.902,-159.6922],"roof":"gable","raised":0,"height":18.081},{"level":4,"box":[-58.442,-166.862,6.8,6,6.620076],"floors":2,"entry":[-57.9611,-160.3457,-58.8366,-162.8453],"roof":"slate","raised":0,"height":10.582},{"level":4,"box":[-51.17,-169.233,8,6,6.576808],"floors":4,"entry":[-46.7878,-163.9547,-47.5579,-166.5017],"roof":"loft","raised":0,"height":19.116},{"level":4,"box":[-42.618,-171.587,9.2,6,6.526635],"floors":3,"entry":[-41.0994,-165.4723,-41.7358,-168.0345],"roof":"across","raised":0,"height":14.728},{"level":4,"box":[-32.771,-174.347,10.6,4.8,6.468983],"floors":4,"entry":[-31.4965,-167.5656,-32.2059,-171.3395],"roof":"slate","raised":0,"height":16.442},{"level":4,"box":[-22.632,-175.648,9.2,5.4,6.41133],"floors":2,"entry":[-21.789,-169.102,-22.203,-172.3154],"roof":"loft","raised":0,"height":11.74},{"level":4,"box":[-14.988,-176.164,5.6,6,6.368062],"floors":3,"entry":[-14.4541,-169.8862,-14.6779,-172.5167],"roof":"screen","raised":0,"height":13.63},{"level":4,"box":[-5.053,-177.328,6.8,4.8,6.311676],"floors":2,"entry":[-6.556,-170.3739,-6.6656,-174.2208],"roof":"across","raised":0,"height":10.601},{"level":4,"box":[4.647,-176.739,12,6,6.2569],"floors":4,"entry":[4.4811,-170.4411,4.5505,-173.0802],"roof":"gable","raised":0,"height":21.774},{"level":4,"box":[32.157,-173.851,9.2,6,6.100283],"floors":2,"entry":[31.0112,-167.6561,31.4914,-170.252],"roof":"across","raised":0,"height":10.546},{"level":4,"box":[40.378,-172.744,6.8,4.8,6.053563],"floors":4,"entry":[38.8075,-166.0248,39.6815,-169.764],"roof":"across","raised":0,"height":17.427},{"level":4,"box":[67.924,-164.044,10.6,4.5,5.890617],"floors":3,"entry":[65.227,-157.53,66.8108,-161.355],"roof":"across","raised":0,"height":13.796},{"level":4,"box":[76.937,-159.182,9.2,6,5.832964],"floors":4,"entry":[71.4225,-154.8195,72.5833,-157.2213],"roof":"hip","raised":0,"height":19.013},{"level":4,"box":[86.346,-155.14,10.6,4.5,5.775312],"floors":4,"entry":[79.4218,-150.8722,81.4577,-154.5302],"roof":"slate","raised":0,"height":16.705},{"level":4,"box":[96.854,-148.269,6.8,5.4,5.704541],"floors":4,"entry":[93.2447,-142.7434,95.0166,-145.456],"roof":"across","raised":0,"height":17.903},{"level":4,"box":[103.497,-143.341,9.2,6,5.657821],"floors":2,"entry":[99.8095,-138.2328,101.355,-140.3732],"roof":"across","raised":0,"height":10.546},{"level":4,"box":[111.585,-137.139,10.6,6,5.600168],"floors":4,"entry":[107.6087,-132.2521,109.2749,-134.2998],"roof":"across","raised":0,"height":18.395},{"level":4,"box":[118.444,-132.269,5.6,4.5,5.552872],"floors":4,"entry":[114.7802,-126.0784,117.5458,-129.1669],"roof":"across","raised":0,"height":17.043},{"level":4,"box":[123.093,-126.911,8,6,5.513056],"floors":3,"entry":[118.7068,-122.3885,120.5449,-124.2835],"roof":"across","raised":0,"height":14.583},{"level":4,"box":[132.165,-117.433,10.6,6,5.438833],"floors":4,"entry":[127.4557,-113.2488,129.4292,-115.0023],"roof":"loggia","raised":0,"height":18.54},{"level":4,"box":[139.301,-110.088,9.2,4.5,5.381181],"floors":3,"entry":[133.7694,-105.7166,137.0176,-108.2835],"roof":"across","raised":0,"height":13.785},{"level":4,"box":[144.798,-101.448,10.6,6,5.323528],"floors":4,"entry":[141.8815,-94.551,144.0816,-96.0924],"roof":"gable","raised":0,"height":19.524},{"level":4,"box":[150.403,-92.936,9.2,6,5.265876],"floors":3,"entry":[146.6324,-87.0011,148.9017,-88.4034],"roof":"across","raised":0,"height":14.47},{"level":4,"box":[163.811,-67.307,8,5.4,5.102239],"floors":4,"entry":[157.7067,-64.7985,160.7036,-66.0299],"roof":"gable","raised":0,"height":18.994},{"level":4,"box":[166.287,-60.056,6.8,6,5.058971],"floors":4,"entry":[160.3619,-57.9163,162.8449,-58.8131],"roof":"across","raised":0,"height":18.996},{"level":4,"box":[168.361,-53.971,5.6,6,5.022608],"floors":2,"entry":[162.3615,-52.048,164.8755,-52.8539],"roof":"loft","raised":0,"height":13.001},{"level":4,"box":[170.934,-48.017,6.8,4.5,4.986244],"floors":3,"entry":[164.1464,-46.1108,168.1321,-47.2305],"roof":"hip","raised":0,"height":14.483},{"level":4,"box":[172.202,40.059,5.6,6,4.483827],"floors":2,"entry":[166.0659,38.6313,168.6372,39.2295],"roof":"drum","raised":0,"height":12.346},{"level":4,"box":[170.116,48.155,10.6,6,4.436532],"floors":2,"entry":[162.9265,50.2515,165.5113,50.9832],"roof":"gable","raised":0,"height":13.087},{"level":4,"box":[167.257,57.3,8,6,4.382331],"floors":4,"entry":[161.297,55.2586,163.7945,56.1142],"roof":"across","raised":0,"height":17.742},{"level":4,"box":[165.096,65.325,8,4.5,4.335611],"floors":4,"entry":[158.5403,62.7314,162.3899,64.2546],"roof":"across","raised":0,"height":16.794},{"level":4,"box":[162.116,72.405,6.8,4.5,4.292343],"floors":3,"entry":[154.9775,71.0791,158.7653,72.7708],"roof":"across","raised":0,"height":14.38},{"level":4,"box":[157.241,80.829,12,6,4.237567],"floors":2,"entry":[151.6383,77.9492,153.9863,79.1561],"roof":"across","raised":0,"height":10.543},{"level":4,"box":[150.375,93.551,9.2,5.4,4.155864],"floors":3,"entry":[144.7709,90.0647,147.5219,91.7762],"roof":"drum","raised":0,"height":15.598},{"level":4,"box":[145.842,100.472,6.8,5.4,4.109144],"floors":2,"entry":[139.4352,98.1228,142.1103,99.9657],"roof":"lantern","raised":0,"height":13.418},{"level":4,"box":[112.319,136.538,12,6,3.829972],"floors":3,"entry":[111.7539,128.7685,113.4688,130.8531],"roof":"slate","raised":0,"height":13.729},{"level":4,"box":[104.182,142.843,8,6,3.771745],"floors":2,"entry":[100.4701,137.7534,102.0258,139.8864],"roof":"across","raised":0,"height":10.464},{"level":4,"box":[96.099,149.295,12,4.5,3.713517],"floors":2,"entry":[92.2833,143.3668,94.5241,146.848],"roof":"drum","raised":0,"height":12.078},{"level":4,"box":[86.347,154.28,9.2,6,3.651837],"floors":3,"entry":[83.2705,148.7826,84.5599,151.0864],"roof":"across","raised":0,"height":14.728},{"level":4,"box":[75.442,160.228,8,5.4,3.581641],"floors":2,"entry":[72.6301,154.2566,74.0103,157.188],"roof":"across","raised":0,"height":9.875},{"level":4,"box":[67.761,163.299,8,6,3.534921],"floors":3,"entry":[65.3466,157.4804,66.3584,159.9188],"roof":"across","raised":0,"height":14.642},{"level":4,"box":[44.807,171.803,6.8,4.5,3.396716],"floors":4,"entry":[43.0282,164.9813,44.0729,168.9873],"roof":"across","raised":0,"height":17.227},{"level":4,"box":[37.176,172.847,8,6,3.353448],"floors":3,"entry":[35.8517,166.6881,36.4068,169.269],"roof":"slate","raised":0,"height":13.793},{"level":4,"box":[29.791,175.033,6.8,4.5,3.31018],"floors":2,"entry":[26.9308,168.3597,27.6268,172.4493],"roof":"drum","raised":0,"height":12.078},{"level":4,"box":[22.781,175.931,6.8,4.8,3.270364],"floors":4,"entry":[21.8948,169.0883,22.3879,172.8965],"roof":"slate","raised":0,"height":17.171},{"level":4,"box":[14.49,176.205,9.2,6,3.223643],"floors":3,"entry":[13.9739,169.9264,14.1903,172.5575],"roof":"across","raised":0,"height":15.219},{"level":4,"box":[1.486,176.794,9.2,6,3.149995],"floors":2,"entry":[1.4327,170.494,1.4548,173.1339],"roof":"across","raised":0,"height":11.169},{"level":4,"box":[-7.383,176.646,8,6,3.099823],"floors":3,"entry":[-7.1197,170.3513,-7.2299,172.989],"roof":"gable","raised":0,"height":15.427},{"level":4,"box":[-16.97,176.285,10.6,5.4,3.045623],"floors":4,"entry":[-16.3378,169.7154,-16.6483,172.9405],"roof":"screen","raised":0,"height":16.886},{"level":4,"box":[-27.054,174.718,9.2,6,2.98797],"floors":3,"entry":[-26.0897,168.4921,-26.4937,171.101],"roof":"across","raised":0,"height":14.734},{"level":4,"box":[-36.38,173.017,9.2,6,2.934345],"floors":2,"entry":[-35.0833,166.8515,-35.6265,169.435],"roof":"across","raised":0,"height":10.824},{"level":4,"box":[-45.601,170.818,9.2,6,2.88072],"floors":3,"entry":[-41.0059,165.4955,-41.6939,168.0728],"roof":"slate","raised":0,"height":13.582},{"level":4,"box":[-56.505,168.161,5.6,4.8,2.817429],"floors":2,"entry":[-54.307,161.6199,-55.5301,165.2599],"roof":"loft","raised":0,"height":13.176},{"level":4,"box":[-64.392,165.301,10.6,4.8,2.770134],"floors":4,"entry":[-61.8873,158.8717,-63.2811,162.4498],"roof":"porch","raised":0,"height":17.28},{"level":4,"box":[-73.872,161.453,9.2,4.5,2.712481],"floors":3,"entry":[-70.9388,155.0417,-72.6613,158.8064],"roof":"walk","raised":0,"height":13.498},{"level":4,"box":[-80.582,157.705,5.6,5.4,2.669213],"floors":3,"entry":[-77.5786,151.8282,-79.0529,154.7134],"roof":"porch","raised":0,"height":13.98},{"level":4,"box":[-91.464,151.303,12,6,2.597867],"floors":2,"entry":[-84.3227,148.1888,-85.7192,150.4989],"roof":"slate","raised":0,"height":9.911},{"level":4,"box":[-99.61,146.069,6.8,6,2.543091],"floors":3,"entry":[-96.0606,140.8638,-97.548,143.0449],"roof":"round","raised":0,"height":17.349},{"level":4,"box":[133.532,-91.899,6.434,7.8,2.173571],"floors":6,"entry":[141.3577,-95.3324,138.2007,-93.1596],"roof":"walk","raised":0,"height":23.123},{"level":4,"box":[139.059,-84.463,11.358,9,2.116634],"floors":5,"entry":[147.8908,-84.8444,145.6799,-83.5015],"roof":"loft","raised":0,"height":21.64},{"level":4,"box":[146.898,-68.539,10.032,7.8,2.007347],"floors":4,"entry":[154.5097,-72.0902,151.0299,-70.4665],"roof":"paired","raised":0,"height":18.274},{"level":4,"box":[151.538,-57.556,6.434,7.8,1.933782],"floors":3,"entry":[159.9544,-59.0326,156.3717,-57.6718],"roof":"walk","raised":0,"height":13.722},{"level":4,"box":[154.542,-50.873,7.57,9,1.888806],"floors":4,"entry":[161.951,-53.3114,159.4434,-52.486],"roof":"porch","raised":0,"height":17.28},{"level":4,"box":[156.673,-43.873,6.434,9,1.84383],"floors":6,"entry":[164.1842,-45.9761,161.642,-45.2642],"roof":"hipped-gable","raised":0,"height":24.731},{"level":4,"box":[155.75,43.833,7.57,7.2,1.296462],"floors":5,"entry":[164.1243,46.1895,159.8503,44.9867],"roof":"across","raised":0,"height":21.384},{"level":4,"box":[153.602,52.728,10.032,8.4,1.240122],"floors":6,"entry":[161.2629,55.3581,158.1985,54.3061],"roof":"across","raised":0,"height":26.3},{"level":4,"box":[150.168,61.833,8.706,8.4,1.180194],"floors":5,"entry":[158.74,62.2243,155.7669,61.0001],"roof":"loft","raised":0,"height":22.692},{"level":4,"box":[146.615,69.84,5.299,8.4,1.126247],"floors":4,"entry":[153.9281,73.3238,151.0031,71.9304],"roof":"walk","raised":0,"height":16.391},{"level":4,"box":[134.695,90.187,6.434,7.8,0.980792],"floors":3,"entry":[140.7738,96.1925,137.5893,94.0603],"roof":"loft","raised":0,"height":15.04},{"level":4,"box":[131.333,96.037,6.434,9,0.939404],"floors":5,"entry":[137.6287,100.6408,135.4977,99.0825],"roof":"square","raised":0,"height":24.228},{"level":4,"box":[126.414,101.469,7.57,7.8,0.894428],"floors":4,"entry":[132.9647,106.727,129.97,104.3233],"roof":"screen","raised":0,"height":16.72},{"level":4,"box":[117.854,111.733,5.299,8.4,0.812056],"floors":5,"entry":[123.7324,117.3054,121.3811,115.0762],"roof":"gable","raised":0,"height":19.788},{"level":4,"box":[92.089,133.037,10.032,7.2,0.605477],"floors":4,"entry":[97.0408,140.1904,94.5137,136.5397],"roof":"hip","raised":0,"height":19.127},{"level":4,"box":[85.598,137.656,5.299,7.8,0.556314],"floors":5,"entry":[90.0342,144.7898,88.0064,141.5289],"roof":"loggia","raised":0,"height":21.84},{"level":4,"box":[79.323,141.366,8.706,7.8,0.511338],"floors":3,"entry":[83.4332,148.6914,81.5542,145.3426],"roof":"across","raised":0,"height":15.914},{"level":4,"box":[-41.029,157.442,6.434,9,-0.25493],"floors":5,"entry":[-42.9963,164.9896,-42.3305,162.4349],"roof":"gable","raised":0,"height":21.122},{"level":4,"box":[-47.508,155.609,6.434,9,-0.296318],"floors":4,"entry":[-49.786,163.0693,-49.0152,160.5444],"roof":"square","raised":0,"height":21.41},{"level":4,"box":[-54.804,152.555,8.706,7.8,-0.344882],"floors":3,"entry":[-54.9042,161.418,-53.6143,157.8274],"roof":"hipped-gable","raised":0,"height":16.593},{"level":4,"box":[-81.214,140.981,7.57,9,-0.522633],"floors":6,"entry":[-85.1074,147.7396,-83.7896,145.452],"roof":"gable","raised":0,"height":25.917},{"level":4,"box":[-89.263,135.309,11.358,7.8,-0.58316],"floors":4,"entry":[-90.3036,144.6219,-88.2184,141.461],"roof":"across","raised":0,"height":18.772},{"level":5,"box":[-87.845,-123.494,9.2,4.5,6.901475],"floors":4,"entry":[-87.108,-117.1674,-88.657,-119.3449],"roof":"across","raised":0,"height":18.102},{"level":5,"box":[-79.943,-128.75,9.2,4.5,6.838841],"floors":2,"entry":[-77.015,-124.035,-78.4076,-126.2778],"roof":"across","raised":0,"height":10.244},{"level":5,"box":[-71.098,-133.837,10.6,4.5,6.771502],"floors":4,"entry":[-71.9794,-127.0235,-73.2434,-129.4027],"roof":"across","raised":0,"height":17.716},{"level":5,"box":[-61.179,-138.379,10.6,5,6.699459],"floors":3,"entry":[-59.0358,-133.5319,-59.9012,-135.4892],"roof":"drum","raised":0,"height":15.5},{"level":5,"box":[-52.961,-141.995,6.8,4.5,6.640185],"floors":3,"entry":[-49.4255,-137.3795,-50.3516,-139.8623],"roof":"across","raised":0,"height":14.38},{"level":5,"box":[-40.989,-145.642,10.6,5,6.557523],"floors":4,"entry":[-43.3645,-139.4113,-43.9589,-141.5234],"roof":"across","raised":0,"height":17.67},{"level":5,"box":[-29.75,-148.601,12,4.5,6.480776],"floors":3,"entry":[-28.6609,-143.1592,-29.1792,-145.7478],"roof":"loggia","raised":0,"height":15.24},{"level":5,"box":[-20.155,-149.951,6.8,5,6.416798],"floors":2,"entry":[-21.1329,-144.4624,-21.4193,-146.5932],"roof":"lantern","raised":0,"height":12.41},{"level":5,"box":[-11.966,-151.077,9.2,4.5,6.362228],"floors":4,"entry":[-11.5282,-145.5442,-11.7366,-148.1759],"roof":"loft","raised":0,"height":18.751},{"level":5,"box":[-2.482,-151.28,9.2,5,6.299593],"floors":2,"entry":[-2.3955,-145.9803,-2.4306,-148.1201],"roof":"hip","raised":0,"height":10.472},{"level":5,"box":[9.932,-151.224,8,4.5,6.217604],"floors":4,"entry":[9.568,-145.6861,9.741,-148.3205],"roof":"walk","raised":0,"height":16.829},{"level":5,"box":[16.951,-150.599,5.6,4.5,6.171099],"floors":3,"entry":[14.9384,-145.2338,15.2345,-147.8639],"roof":"across","raised":0,"height":13.445},{"level":5,"box":[25.24,-149.433,10.6,4.5,6.115857],"floors":3,"entry":[24.3161,-143.9608,24.7558,-146.564],"roof":"across","raised":0,"height":14.367},{"level":5,"box":[33.992,-147.432,6.8,5,6.056583],"floors":4,"entry":[32.8016,-142.2675,33.2824,-144.3528],"roof":"porch","raised":0,"height":17.28},{"level":5,"box":[56.775,-140.513,6.8,4.5,5.89919],"floors":3,"entry":[54.6957,-135.3676,55.6847,-137.8153],"roof":"loggia","raised":0,"height":15.24},{"level":5,"box":[64.248,-136.981,9.2,5,5.84462],"floors":4,"entry":[61.9976,-132.1828,62.9063,-134.1203],"roof":"loggia","raised":0,"height":18.54},{"level":5,"box":[72.816,-132.91,9.2,4.5,5.781986],"floors":2,"entry":[70.1498,-128.043,71.4182,-130.3583],"roof":"walk","raised":0,"height":10.147},{"level":5,"box":[79.957,-128.741,6.8,4.5,5.727416],"floors":3,"entry":[77.0292,-124.0262,78.422,-126.2689],"roof":"across","raised":0,"height":13.319},{"level":5,"box":[87.443,-123.778,10.6,4.5,5.668142],"floors":4,"entry":[84.2411,-119.2452,85.7644,-121.4015],"roof":"hip","raised":0,"height":17.865},{"level":5,"box":[94.466,-118.185,6.8,5,5.608867],"floors":2,"entry":[91.1572,-114.0454,92.4934,-115.7171],"roof":"porch","raised":0,"height":10.68},{"level":5,"box":[128.637,-79.65,6.8,5,5.266798],"floors":3,"entry":[124.1309,-76.8603,125.9504,-77.9869],"roof":"hipped-gable","raised":0,"height":15.994},{"level":5,"box":[133.009,-72.635,9.2,4.5,5.212228],"floors":4,"entry":[128.1383,-69.9755,130.4554,-71.2408],"roof":"across","raised":0,"height":17.628},{"level":5,"box":[137.295,-64.168,9.2,4.5,5.149593],"floors":3,"entry":[130.9394,-64.5822,133.3603,-65.7136],"roof":"across","raised":0,"height":13.894},{"level":5,"box":[140.81,-55.356,9.2,5,5.086959],"floors":3,"entry":[135.8771,-53.4174,137.8687,-54.2003],"roof":"loggia","raised":0,"height":15.24},{"level":5,"box":[143.81,-47.014,8,5,5.028357],"floors":4,"entry":[137.9207,-47.8946,139.9779,-48.5672],"roof":"slate","raised":0,"height":16.452},{"level":5,"box":[144.178,46.693,8,4.5,4.39919],"floors":2,"entry":[138.8975,44.9831,141.4091,45.7965],"roof":"slate","raised":0,"height":9.783},{"level":5,"box":[141.195,55.057,9.2,4.5,4.340588],"floors":3,"entry":[137.1086,50.1721,139.5982,51.1429],"roof":"gable","raised":0,"height":15.924},{"level":5,"box":[137.755,62.573,6.8,5,4.286018],"floors":4,"entry":[132.929,60.3811,134.8774,61.2662],"roof":"across","raised":0,"height":17.188},{"level":5,"box":[134.64,69.567,8,4.5,4.23548],"floors":2,"entry":[129.7091,67.0191,132.0545,68.231],"roof":"lantern","raised":0,"height":13.767},{"level":5,"box":[130.429,76.68,8,5,4.18091],"floors":4,"entry":[125.8606,73.994,127.7054,75.0786],"roof":"drum","raised":0,"height":18.8},{"level":5,"box":[125.715,84.188,9.2,5,4.122308],"floors":3,"entry":[119.5776,83.7687,121.3825,84.9773],"roof":"drum","raised":0,"height":15.5},{"level":5,"box":[107.035,107.289,9.2,4.5,3.925803],"floors":3,"entry":[103.1149,103.3601,104.9794,105.2291],"roof":"walk","raised":0,"height":13.949},{"level":5,"box":[100.567,113.374,8,4.5,3.867201],"floors":2,"entry":[94.8731,110.9734,96.6412,112.9666],"roof":"loft","raised":0,"height":12.546},{"level":5,"box":[93.039,119.312,10.6,5,3.803894],"floors":4,"entry":[89.7803,115.1325,91.0963,116.8201],"roof":"gable","raised":0,"height":19.482},{"level":5,"box":[85.305,124.959,8,5,3.740588],"floors":4,"entry":[84.5054,119.0582,85.7257,120.8457],"roof":"slate","raised":0,"height":16.453},{"level":5,"box":[76.37,130.611,5.6,5,3.670695],"floors":3,"entry":[73.6948,126.036,74.775,127.8834],"roof":"across","raised":0,"height":13.045},{"level":5,"box":[70.332,134.242,8,4.5,3.62419],"floors":2,"entry":[67.7559,129.3257,68.9811,131.6642],"roof":"square","raised":0,"height":16.554},{"level":5,"box":[62.246,137.903,9.2,5,3.565588],"floors":3,"entry":[60.0652,133.0721,60.9456,135.0226],"roof":"across","raised":0,"height":14.744},{"level":5,"box":[34.064,147.416,9.2,5,3.368679],"floors":4,"entry":[32.8704,142.2517,33.3522,144.3367],"roof":"across","raised":0,"height":18.254},{"level":5,"box":[7.198,151.379,8,4.5,3.189109],"floors":4,"entry":[9.5973,145.6842,9.7239,148.3456],"roof":"across","raised":0,"height":17.149},{"level":5,"box":[-0.457,151.299,6.8,5,3.138572],"floors":4,"entry":[-0.441,145.9993,-0.4475,148.1393],"roof":"across","raised":0,"height":17.188},{"level":5,"box":[-7.49,151.114,6.8,5,3.092066],"floors":3,"entry":[-7.2279,145.821,-7.3338,147.9584],"roof":"drum","raised":0,"height":15.5},{"level":5,"box":[-15.139,150.792,8,4.5,3.041529],"floors":2,"entry":[-14.585,145.2697,-14.8487,147.8965],"roof":"screen","raised":0,"height":10.059},{"level":5,"box":[-23.341,149.742,8,4.5,2.986959],"floors":4,"entry":[-22.4867,144.2579,-22.8933,146.8664],"roof":"walk","raised":0,"height":16.829},{"level":5,"box":[-34.337,147.609,6.8,4.5,2.913034],"floors":3,"entry":[-33.0798,142.2031,-33.6779,144.7745],"roof":"hip","raised":0,"height":13.911},{"level":5,"box":[-42.337,145.516,9.2,4.5,2.858464],"floors":4,"entry":[-43.7223,139.2995,-44.4688,141.8654],"roof":"across","raised":0,"height":17.348},{"level":5,"box":[-50.211,142.99,6.8,4.5,2.803894],"floors":2,"entry":[-48.3722,137.7539,-49.2469,140.2448],"roof":"hip","raised":0,"height":10.435},{"level":5,"box":[-57.935,140.039,9.2,4.5,2.749324],"floors":3,"entry":[-55.8137,134.9105,-56.8229,137.35],"roof":"across","raised":0,"height":13.785},{"level":5,"box":[-65.379,136.445,6.8,5,2.694755],"floors":4,"entry":[-63.089,131.6654,-64.0137,133.5953],"roof":"across","raised":0,"height":17.002},{"level":5,"box":[-76.422,130.581,10.6,5,2.612093],"floors":3,"entry":[-73.7448,126.0068,-74.8257,127.8537],"roof":"across","raised":0,"height":14.237},{"level":5,"box":[-83.653,126.371,5.6,4.5,2.556851],"floors":3,"entry":[-80.5896,121.7428,-82.0469,123.9442],"roof":"across","raised":0,"height":13.267},{"level":5,"box":[-76.208,-115.529,6.373,8.4,3.72472],"floors":4,"entry":[-80.393,-121.8727,-78.8843,-119.5855],"roof":"hip","raised":0,"height":17.543},{"level":5,"box":[-47.58,-129.325,7.499,7.2,3.494133],"floors":5,"entry":[-50.4114,-137.0208,-49.0509,-133.3231],"roof":"across","raised":0,"height":22.415},{"level":5,"box":[73.548,-117.594,6.373,9,2.582681],"floors":4,"entry":[77.4185,-123.7836,76.2838,-121.9692],"roof":"screen","raised":0,"height":17.139},{"level":5,"box":[79.142,-113.904,6.373,9,2.534357],"floors":5,"entry":[83.3076,-119.8993,82.0865,-118.1419],"roof":"drum","raised":0,"height":22.435},{"level":5,"box":[86.003,-108.817,9.938,9,2.472765],"floors":3,"entry":[87.9075,-116.5687,86.6039,-114.9193],"roof":"lantern","raised":0,"height":15.16},{"level":5,"box":[93.401,-102.538,8.624,9,2.402793],"floors":4,"entry":[98.3166,-107.9345,96.8755,-106.3524],"roof":"gable","raised":0,"height":18.998},{"level":5,"box":[98.633,-96.66,6.373,7.8,2.346089],"floors":3,"entry":[103.1542,-103.3209,100.775,-100.9892],"roof":"round","raised":0,"height":18.693},{"level":5,"box":[103.796,-91.548,7.499,8.4,2.293575],"floors":4,"entry":[108.2466,-97.9728,106.2007,-96.1683],"roof":"lantern","raised":0,"height":19.081},{"level":5,"box":[110.755,-83.493,6.373,9,2.216759],"floors":3,"entry":[115.618,-89.1543,113.9161,-87.8713],"roof":"lantern","raised":0,"height":15.218},{"level":5,"box":[129.847,47.026,7.499,7.8,1.223323],"floors":5,"entry":[137.2745,49.7164,134.1341,48.579],"roof":"gable","raised":0,"height":21.327},{"level":5,"box":[127.295,55.079,8.624,9,1.162429],"floors":5,"entry":[132.827,60.6053,130.8889,59.7667],"roof":"lantern","raised":0,"height":22.31},{"level":5,"box":[123.443,63.242,8.624,9,1.097346],"floors":3,"entry":[131.2256,63.9988,129.3462,63.036],"roof":"square","raised":0,"height":16.972},{"level":5,"box":[118.591,70.178,7.499,7.2,1.036452],"floors":4,"entry":[124.6829,75.9617,121.3024,73.9613],"roof":"slate","raised":0,"height":16.645},{"level":6,"box":[-121.135,-26.919,9.09,9.88,7.635312],"floors":5,"entry":[-107.3806,-23.8624,-115.6684,-25.7041],"roof":"hip","raised":0,"height":23.335},{"level":6,"box":[-118.32,-36.289,8.41,10.54,7.556385],"floors":3,"entry":[-105.1648,-32.2545,-112.6507,-34.5505],"roof":"porch","raised":0,"height":13.98},{"level":6,"box":[-113.367,-48.229,9.09,11.66,7.451751],"floors":5,"entry":[-101.2209,-43.0619,-107.3954,-45.6887],"roof":"slate","raised":0,"height":20.25},{"level":6,"box":[-109.189,-58.26,10.28,10.54,7.36384],"floors":4,"entry":[-95.3891,-54.7807,-102.3443,-58.4918],"roof":"loggia","raised":0,"height":18.54},{"level":6,"box":[-102.629,-67.433,9.85,12.46,7.272661],"floors":4,"entry":[-90.0873,-63.1212,-95.0674,-66.3935],"roof":"hipped-gable","raised":0,"height":21.237},{"level":6,"box":[-97.145,-77.209,10.28,9.88,7.182428],"floors":5,"entry":[-86.1141,-68.4423,-92.7606,-73.7248],"roof":"lantern","raised":0,"height":22.573},{"level":6,"box":[-89.323,-84.152,8.41,12.62,7.098385],"floors":4,"entry":[-80.0649,-75.4295,-84.2501,-79.3724],"roof":"slate","raised":0,"height":17.091},{"level":6,"box":[-82.859,-92.373,7.4,9.88,7.014343],"floors":5,"entry":[-73.4505,-81.8842,-79.1195,-88.2042],"roof":"porch","raised":0,"height":20.58},{"level":6,"box":[-73.817,-99.336,10.28,10.54,6.922261],"floors":3,"entry":[-62.8277,-90.2922,-67.5298,-96.6198],"roof":"gable","raised":0,"height":17.007},{"level":6,"box":[-61.311,-106.307,9.85,12.62,6.806321],"floors":6,"entry":[-54.9559,-95.2883,-57.8286,-100.2692],"roof":"screen","raised":0,"height":23.119},{"level":6,"box":[-51.635,-111.328,10.28,12.62,6.717464],"floors":3,"entry":[-46.2831,-99.7891,-48.7025,-105.0054],"roof":"porch","raised":0,"height":13.98},{"level":6,"box":[-39.986,-116.108,9.85,12.46,6.61485],"floors":5,"entry":[-35.8179,-104.0052,-37.7423,-109.5931],"roof":"hip","raised":0,"height":22.767},{"level":6,"box":[-30.523,-120.278,8.41,9.88,6.53171],"floors":6,"entry":[-24.3312,-107.2753,-26.4283,-115.5391],"roof":"gable","raised":0,"height":26.497},{"level":6,"box":[-17.268,-121.984,9.85,11.66,6.423809],"floors":3,"entry":[-18.6617,-108.4054,-19.609,-115.0977],"roof":"slate","raised":0,"height":13.745},{"level":6,"box":[-6.133,-123.938,10.28,9.88,6.33263],"floors":6,"entry":[-5.4367,-109.8656,-5.8563,-118.3452],"roof":"porch","raised":0,"height":23.88},{"level":6,"box":[49.407,-113.47,8.41,10.54,5.872521],"floors":5,"entry":[41.3295,-101.9405,44.4697,-109.1523],"roof":"gable","raised":0,"height":21.305},{"level":6,"box":[60.864,-106.656,9.85,12.46,5.76462],"floors":5,"entry":[54.5198,-95.5384,57.449,-100.6714],"roof":"hip","raised":0,"height":23.013},{"level":6,"box":[70.588,-101.655,9.85,10.54,5.676235],"floors":5,"entry":[60.0153,-92.1855,64.5092,-98.6572],"roof":"hipped-gable","raised":0,"height":24.517},{"level":6,"box":[79.376,-94.953,9.85,10.54,5.586905],"floors":5,"entry":[70.5505,-84.3956,75.5724,-90.4031],"roof":"loggia","raised":0,"height":21.84},{"level":6,"box":[87.447,-87.576,9.85,10.54,5.49852],"floors":5,"entry":[77.7247,-77.8388,83.2573,-83.3795],"roof":"slate","raised":0,"height":20.219},{"level":6,"box":[96.032,-78.067,7.4,10.54,5.394961],"floors":4,"entry":[85.3548,-69.387,91.4305,-74.3261],"roof":"hipped-gable","raised":0,"height":18.591},{"level":6,"box":[103.119,-68.432,11.35,10.54,5.29828],"floors":3,"entry":[93.939,-57.2316,100.5318,-61.6067],"roof":"drum","raised":0,"height":16.852},{"level":6,"box":[-75.004,97.132,9.85,12.62,2.484045],"floors":3,"entry":[-69.7983,85.0188,-73.3425,89.6087],"roof":"gable","raised":0,"height":16.951},{"level":6,"box":[-83.696,90.406,9.85,11.66,2.394715],"floors":3,"entry":[-74.7286,80.7195,-79.287,85.6434],"roof":"loggia","raised":0,"height":15.24},{"level":6,"box":[-91.377,83.956,8.41,9.88,2.313897],"floors":3,"entry":[-81.0012,74.4231,-87.253,80.1673],"roof":"hipped-gable","raised":0,"height":16.798},{"level":6,"box":[-109.666,56.139,9.85,11.66,2.043928],"floors":3,"entry":[-97.916,50.1244,-103.8889,53.182],"roof":"gable","raised":0,"height":16.134},{"level":6,"box":[-114.756,46.342,9.85,10.54,1.954598],"floors":5,"entry":[-103.1812,38.1265,-110.487,41.0768],"roof":"gable","raised":0,"height":23.55},{"level":6,"box":[-118.185,34.793,9.09,11.66,1.8571],"floors":3,"entry":[-105.5224,31.0649,-111.9592,32.9599],"roof":"slate","raised":0,"height":13.623}]'),Sc=[{level:1,box:[193.877,-158.128,15.995,11.61,2.254983],floors:0,entry:[203.3425,-165.8481,193.8537,-158.1089],height:28.07,court:[5.71,4.725]},{level:1,box:[191.021,197.134,19.609,11.382,3.911242],floors:0,entry:[182.5999,188.4437,191.0266,197.1401],height:20.404,court:[6.18,4.632]},{level:1,box:[173.834,-228.095,22.625,11.61,2.490386],floors:0,entry:[180.5103,-236.8562,173.8156,-228.0717],height:24.454,court:[6.18,4.725]},{level:1,box:[-52.791,302.677,14.403,8.472,2.968915],floors:0,entry:[-51.1683,293.3712,-52.7463,302.4186],height:24.731,court:[5.71,3.448]},{level:2,box:[124.765,-199.986,16.808,7.406,5.7254],floors:0,entry:[120.153,-192.5935,124.5736,-199.6793],height:23.9,court:[5.71,3.014]},{level:2,box:[146.021,160.77,17.559,9.61,.737361],floors:0,entry:[152.6205,168.0357,146.1265,160.8859],height:20.404,court:[6.18,3.911]},{level:3,box:[131.306,-135.502,14.858,8.61,2.371921],floors:0,entry:[137.0922,-141.4734,131.4793,-135.6811],height:28.624,court:[5.71,3.504]},{level:3,box:[113.607,169.675,17.212,6.374,3.731592],floors:0,entry:[109.603,163.6954,113.3439,169.2824],height:20.404,court:[6.18,2.61]},{level:4,box:[105.529,123.815,21.01,8.61,.705836],floors:0,entry:[110.5982,129.7624,105.6906,124.0044],height:22.181,court:[6.18,3.504]},{level:4,box:[156.737,-81.59,15.612,5.382,5.192343],floors:0,entry:[151.2363,-78.7264,154.9971,-80.6841],height:24.574,court:[5.71,3.602]},{level:5,box:[127.872,-53.687,14.603,8.61,1.968295],floors:0,entry:[134.6167,-56.5186,128.1019,-53.7833],height:22.181,court:[5.71,3.504]},{level:5,box:[115.629,97.398,15.816,4.346,4.012362],floors:0,entry:[111.6644,94.0588,114.525,96.4684],height:20.561,court:[5.71,2.566]},{level:6,box:[33.57,-117.801,18.321,11.941,6.00557],floors:0,entry:[30.1469,-105.7883,33.5866,-117.8587],height:24.574,court:[6.18,4.86]},{level:6,box:[-100.318,70.295,18.049,11.951,2.182008],floors:0,entry:[-90.0849,63.1246,-100.3683,70.3304],height:20.404,court:[6.18,4.864]}],zc=JSON.parse('[{"level":1,"walk":262.4,"outer":[[297.8,10]],"climb":[[-133.69,208.94],[-130.07,211.21],[-126.42,213.42],[-122.73,215.56],[-119,217.64],[-115.24,219.66],[-111.44,221.61],[-107.61,223.49],[-103.75,225.31],[-99.86,227.06],[-95.93,228.75],[-91.98,230.36],[-88.01,231.91],[-84,233.39],[-79.97,234.8],[-75.92,236.15],[-71.85,237.42],[-67.75,238.62],[-63.63,239.75],[-59.5,240.81],[-55.35,241.8],[-51.18,242.71],[-46.99,243.56],[-42.79,244.33],[-38.58,245.03],[-34.36,245.66],[-30.13,246.21],[-25.89,246.7],[-21.64,247.1],[-17.38,247.44],[-13.12,247.7],[-8.86,247.89],[-4.59,248.01],[-0.32,248.05],[3.95,248.02],[8.21,247.91],[12.48,247.74],[16.74,247.48],[21,247.16],[25.25,246.76],[29.49,246.29],[33.72,245.75],[37.95,245.13],[42.16,244.44],[46.36,243.68],[50.55,242.85],[54.72,241.94],[58.87,240.96],[63.01,239.91],[67.13,238.79],[71.23,237.6],[75.31,236.34],[79.36,235.01],[83.4,233.61],[87.4,232.14],[91.39,230.6],[95.34,229],[99.27,227.32],[103.16,225.58],[107.03,223.77],[110.87,221.9],[114.67,219.95],[118.44,217.95],[122.17,215.88],[125.87,213.74],[129.53,211.55],[133.15,209.29],[136.73,206.96],[140.27,204.58],[143.77,202.14],[147.23,199.63],[150.64,197.07],[154.01,194.45],[157.33,191.77],[160.61,189.03],[163.84,186.24],[167.02,183.39],[170.15,180.49],[173.23,177.54],[176.26,174.53],[179.24,171.47],[182.16,168.36],[185.03,165.2],[187.85,161.99],[190.61,158.74],[193.31,155.43],[195.96,152.08],[192.76,149.6]],"stores":[[-170.978,-185.328,13.615,9.541,3.88674],[-182.56,-176.196,9.095,6.158,3.944727],[-190.704,-167.474,8.462,6.326,3.991756],[-199.037,-154.655,14.45,9.358,4.051819],[-210.683,-141.567,13.404,6.375,4.120744],[-183.827,-203.135,10.351,11.573,0.735544],[-193.286,-193.959,10.271,11.853,0.78366],[-203.603,-182.82,11.812,12.226,0.839129],[-212.695,-172.191,9.138,12.183,0.89025],[-221.549,-161.303,11.244,11.403,0.941479],[-230.841,-147.155,14.524,11.988,1.003276],[-194.106,-211.455,14.041,10.755,3.884238],[-205.888,-200.176,10.424,10.998,3.941058],[-214.427,-190.779,8.724,10.703,3.985285],[-223.971,-179.623,14.522,10.884,4.036437],[-233.049,-167.432,10.782,10.597,4.089392],[-241.94,-154.599,13.452,10.913,4.143788],[-205.87,-227.245,13.8,7.817,0.736085],[-217.563,-216.107,13.264,7.774,0.788755],[-228.704,-204.377,12.748,7.645,0.841511],[-238.686,-192.523,11.711,7.774,0.892046],[-247.027,-181.678,8.605,7.797,0.936667],[-255.301,-169.712,12.785,7.954,0.984119],[-262.348,-158.552,7.829,8.005,1.02718],[-170.906,185.246,13.341,9.323,-0.745158],[-183.421,175.432,10.679,6.341,-0.807656],[-192.66,165.079,11.402,6.14,-0.862344],[-200.36,153.191,9.992,9.668,-0.91803],[-208.541,141.721,13.37,9.518,-0.973903],[-218.934,128.486,12.542,6.424,-1.040087],[-183.104,203.916,8.567,11.38,-3.873269],[-192.787,194.222,11.691,12.183,-3.923281],[-203.187,183.803,9.426,11.527,-3.977039],[-212.238,173.072,13.109,11.781,-4.028291],[-221.201,161.505,10.021,11.726,-4.081728],[-228.639,150.925,10.006,11.579,-4.128944],[-236.687,138.122,12.245,11.418,-4.184143],[-191.575,213.887,8.876,10.958,-0.730426],[-201.58,204.671,13.302,11.222,-0.777792],[-211.191,194.753,9.051,11.243,-0.825869],[-220.196,184.118,12.66,10.739,-0.874395],[-229.767,172.194,12.62,10.94,-0.927659],[-237.772,160.764,9.437,10.72,-0.976271],[-245.156,149.441,10.482,10.906,-1.023366],[-204.929,228.066,8.843,7.858,-3.873607],[-215.342,218.127,12.549,8.049,-3.920567],[-226.107,207.248,12.527,7.644,-3.970482],[-235.819,196.056,9.784,7.734,-4.018803],[-245.787,183.556,14.543,7.551,-4.070933],[-255.233,170.071,12.931,7.669,-4.124616],[-263.577,156.74,12.037,7.761,-4.175903]],"spires":[[-138.6,-204.206,5.2,5.2,3.737898],[-83.711,-232.595,6,6,3.487058],[103.96,-223.836,5.2,5.2,2.706789],[240.802,-55.877,6,6,1.798807],[221.694,109.36,6,6,1.112528]],"stair":[[-23.48,-244.22],[-20.96,-244.45],[-18.44,-244.66],[-15.91,-244.83],[-13.39,-244.98],[-10.86,-245.11],[-8.33,-245.21],[-5.8,-245.28],[-3.27,-245.33],[-0.74,-245.35],[1.79,-245.34],[4.33,-245.31],[6.86,-245.25],[9.39,-245.17],[11.91,-245.06],[14.44,-244.92],[16.97,-244.76],[19.49,-244.57],[22.01,-244.36],[24.53,-244.12],[27.05,-243.85],[29.57,-243.56],[32.08,-243.24],[34.58,-242.9],[37.09,-242.53],[39.59,-242.14],[42.08,-241.71],[44.58,-241.27],[47.06,-240.79],[49.54,-240.3],[52.02,-239.77],[54.49,-239.22],[56.96,-238.65],[59.41,-238.05],[61.87,-237.42],[64.31,-236.77],[66.75,-236.09],[69.18,-235.39],[71.61,-234.67],[74.03,-233.92],[76.44,-233.14],[78.84,-232.34],[81.23,-231.51]],"lanes":[[[-109.2,-238.6],[-123.93,-270.79]],[[-46.77,-258.2],[-53.08,-293.03]],[[18.56,-261.74],[21.07,-297.05]],[[82.74,-249.01],[93.9,-282.61]],[[141.78,-220.8],[160.9,-250.59]],[[192,-178.86],[217.9,-202.99]],[[230.28,-125.8],[261.34,-142.77]],[[254.24,-64.92],[288.54,-73.68]],[[254.24,64.92],[288.54,73.68]],[[230.28,125.8],[261.34,142.77]],[[192,178.86],[217.9,202.99]],[[141.78,220.8],[160.9,250.59]],[[82.74,249.01],[93.9,282.61]],[[18.56,261.74],[21.07,297.05]],[[-46.77,258.2],[-53.08,293.03]],[[-109.2,238.6],[-123.93,270.79]]],"arches":[[17.41,-274.556,11.437,3.31,3.070796],[86.939,-261.001,8.808,1.24,2.820796],[148.01,-231.891,8.422,3.82,2.570796],[153.152,-242.066,10.882,3.31,2.570796],[200.949,-187.882,8.353,1.24,2.320796],[209.588,-195.246,9.503,3.31,2.320796],[250.677,-138.604,11.419,3.82,2.070796],[266.532,-68.122,7.353,3.31,1.820796],[241.606,131.556,8.353,1.24,1.070796],[251.261,137.536,7.957,3.82,1.070796],[210.103,194.692,9.422,3.31,0.820796],[154.596,241.139,9.428,1.24,0.570796],[87.883,260.688,8.839,3.31,0.320796],[90.324,271.826,8.448,3.82,0.320796],[21.396,274.274,11.456,3.31,0.070796],[-118.837,260.626,9.384,1.24,-0.429204]],"vaults":[[-67.161,244.77,10.236,3.533,-0.267794],[-54.327,247.197,14.715,2.092,-0.216333],[-41.847,249.648,9.627,2.163,-0.166081],[-30.396,251.763,12.538,3.083,-0.12015],[-17.373,252.908,12.466,2.907,-0.068584],[-5.466,252.927,10.226,1.872,-0.021606],[6.596,253.716,12.778,3.504,0.025991],[19.951,252.55,12.869,2.574,0.078836],[33.4,251.347,12.995,3.012,0.13211],[44.378,249.544,8.141,2.818,0.175996],[53.138,247.728,8.672,2.626,0.211298],[63.77,245.338,12.017,2.88,0.254299],[77.191,241.24,14.908,2.477,0.30968],[91.359,236.293,13.967,2.578,0.368931],[102.545,231.982,8.88,3.172,0.416215],[111.55,227.993,9.7,3.538,0.455027],[120.937,222.865,10.562,3.027,0.49718],[130.673,217.593,10.445,3.531,0.540813],[139.806,211.222,10.685,2.498,0.58469],[148.369,205.947,8.297,3.551,0.624301],[155.814,200.368,9.196,3.543,0.660955],[164.813,192.347,13.762,2.499,0.708459],[174.467,183.646,11.114,2.516,0.759772],[183.333,174.807,12.813,2.529,0.809201],[190.651,165.108,10.33,0.314,0.857073]]},{"level":2,"walk":227,"outer":[],"climb":[[-116.44,-181.99],[-113.38,-183.91],[-110.28,-185.78],[-107.16,-187.6],[-104,-189.37],[-100.82,-191.09],[-97.6,-192.75],[-94.36,-194.35],[-91.09,-195.91],[-87.8,-197.4],[-84.48,-198.85],[-81.14,-200.23],[-77.78,-201.56],[-74.39,-202.84],[-70.99,-204.06],[-67.56,-205.22],[-64.11,-206.32],[-60.65,-207.36],[-57.17,-208.35],[-53.67,-209.28],[-50.16,-210.15],[-46.64,-210.96],[-43.1,-211.71],[-39.55,-212.4],[-35.99,-213.03],[-32.41,-213.6],[-28.83,-214.12],[-25.24,-214.57],[-21.65,-214.96],[-18.05,-215.3],[-14.44,-215.57],[-10.83,-215.78],[-7.21,-215.93],[-3.6,-216.02],[0.02,-216.05],[3.64,-216.02],[7.26,-215.93],[10.87,-215.78],[14.48,-215.56],[18.09,-215.29],[21.69,-214.96],[25.29,-214.57],[28.88,-214.11],[32.46,-213.6],[36.03,-213.02],[39.59,-212.39],[43.14,-211.7],[46.68,-210.95],[50.2,-210.14],[53.72,-209.27],[57.21,-208.34],[60.69,-207.35],[64.16,-206.3],[67.6,-205.2],[71.03,-204.04],[74.43,-202.82],[77.82,-201.55],[81.18,-200.22],[84.52,-198.83],[87.84,-197.39],[91.13,-195.89],[94.4,-194.34],[97.64,-192.73],[100.85,-191.07],[104.04,-189.35],[107.2,-187.58],[110.32,-185.76],[113.42,-183.89],[116.48,-181.96],[119.51,-179.99],[122.51,-177.96],[125.47,-175.88],[128.4,-173.76],[131.29,-171.58],[134.14,-169.36],[136.96,-167.09],[139.74,-164.78],[142.48,-162.41],[145.18,-160.01],[147.83,-157.55],[150.45,-155.05],[153.03,-152.51],[155.56,-149.93],[158.05,-147.3],[160.49,-144.64],[162.89,-141.93],[165.24,-139.18],[162.15,-136.57]],"stores":[[-149.31,-160.503,14.43,7.507,3.890878],[-161.205,-151.092,10.186,4.607,3.959361],[-171.43,-139.504,12.969,4.759,4.029309],[-178.151,-127.921,8.847,7.721,4.089652],[-159.32,-172.425,11.921,7.856,0.745917],[-171.372,-160.104,14.352,8.331,0.819379],[-182.161,-148.07,11.819,7.882,0.888268],[-189.709,-138.001,8.421,8.194,0.941896],[-196.301,-128.459,7.043,8.185,0.991334],[-149.223,160.828,12.925,7.865,-0.747984],[-161.701,150.67,14.21,4.754,-0.820698],[-171.42,139.395,10.47,4.606,-0.888071],[-177.943,128.33,10.225,7.862,-0.945995],[-185.305,117.253,8.823,7.652,-1.006639],[-157.891,173.574,10.702,8.093,-3.87971],[-168.263,163.576,11.79,8.041,-3.941115],[-178.309,152.64,12.657,7.942,-4.0044],[-188.655,139.693,13.488,7.892,-4.075017],[-197.519,126.664,12.185,8.093,-4.142173]],"spires":[[181.224,-115.312,5.2,5.2,2.137478],[209.507,-49.171,6,6,1.801325],[208.987,49.632,5.2,5.2,1.337628],[177.84,121.178,6,6,0.972672],[-108.705,185.263,5.2,5.2,-0.530628]],"stair":[[77.14,198.92],[74.77,199.82],[72.4,200.69],[70.01,201.54],[67.61,202.35],[65.21,203.14],[62.79,203.9],[60.37,204.63],[57.94,205.33],[55.5,206],[53.05,206.65],[50.6,207.26],[48.13,207.85],[45.66,208.41],[43.19,208.93],[40.71,209.43],[38.22,209.9],[35.73,210.34],[33.23,210.75],[30.73,211.13],[28.22,211.48],[25.71,211.8],[23.19,212.09],[20.68,212.35],[18.16,212.58],[15.63,212.78],[13.11,212.95],[10.58,213.09],[8.05,213.2],[5.52,213.28],[2.99,213.33],[0.46,213.35],[-2.07,213.34],[-4.6,213.3],[-7.13,213.23],[-9.66,213.13],[-12.19,213],[-14.71,212.84],[-17.24,212.65],[-19.76,212.43],[-22.28,212.18],[-24.79,211.9],[-27.31,211.6]],"vaults":[[-59.772,-212.224,13.529,0.862,3.416128],[-46.944,-215.763,12.015,1.522,3.355825],[-33.098,-218.01,14.963,0.917,3.292262],[-19.589,-219.616,11.201,0.875,3.230552],[-9.256,-220.638,8.509,1.563,3.18352],[0.87,-220.506,10.69,0.915,3.137649],[12.687,-220.248,11.905,1.127,3.084054],[24.134,-219.421,9.993,1.389,3.032043],[34.671,-218.084,10.191,1.545,2.98393],[45.751,-215.801,11.372,1.094,2.932681],[57.911,-213.078,12.484,1.515,2.876218],[69.421,-209.359,10.642,1.038,2.821415],[80.994,-205.256,12.863,1.216,2.76575],[92.457,-200.291,11.065,1.102,2.709121],[103.112,-195.124,11.561,1.287,2.655452],[112.132,-190.065,8.076,1.254,2.608582],[120.492,-184.795,10.647,1.115,2.563791],[128.694,-179.142,8.239,1.052,2.518631],[138.129,-171.962,14.43,1.038,2.464869],[149.691,-162.3,14.623,1.482,2.396589],[158.971,-152.379,11.475,0.314,2.335027]]},{"level":3,"walk":197,"outer":[],"climb":[[-101.35,158.4],[-98.76,160.03],[-96.14,161.62],[-93.5,163.16],[-90.83,164.66],[-88.14,166.12],[-85.42,167.53],[-82.68,168.9],[-79.92,170.22],[-77.14,171.5],[-74.34,172.73],[-71.52,173.92],[-68.68,175.06],[-65.82,176.16],[-62.94,177.2],[-60.05,178.2],[-57.14,179.16],[-54.22,180.06],[-51.28,180.92],[-48.33,181.73],[-45.36,182.5],[-42.38,183.21],[-39.4,183.88],[-36.4,184.49],[-33.39,185.06],[-30.37,185.58],[-27.35,186.05],[-24.32,186.47],[-21.28,186.84],[-18.23,187.16],[-15.18,187.44],[-12.13,187.66],[-9.07,187.83],[-6.02,187.95],[-2.96,188.03],[0.11,188.05],[3.17,188.02],[6.23,187.95],[9.29,187.82],[12.34,187.64],[15.4,187.42],[18.44,187.14],[21.49,186.82],[24.53,186.44],[27.56,186.02],[30.58,185.55],[33.6,185.02],[36.61,184.45],[39.6,183.83],[42.59,183.16],[45.57,182.45],[48.53,181.68],[51.48,180.87],[54.42,180],[57.34,179.09],[60.25,178.14],[63.14,177.13],[66.02,176.08],[68.87,174.98],[71.71,173.84],[74.53,172.65],[77.33,171.41],[80.11,170.13],[82.87,168.8],[85.61,167.43],[88.32,166.02],[91.02,164.56],[93.68,163.05],[96.32,161.51],[98.94,159.92],[101.53,158.29],[104.09,156.61],[106.63,154.9],[109.14,153.14],[111.61,151.34],[114.06,149.51],[116.48,147.63],[118.87,145.71],[121.23,143.76],[123.55,141.77],[125.84,139.74],[128.1,137.67],[130.32,135.57],[132.51,133.43],[134.67,131.25],[136.79,129.04],[138.87,126.8],[135.88,124.07]],"stores":[[-128.873,-140.224,8.94,5.979,3.884834],[-137.121,-131.951,7.88,5.676,3.946201],[-160.21,-102.977,10.088,5.981,4.141118],[-166.285,-92.567,7.9,5.708,4.204433],[-136.571,-151.065,6.866,6.085,0.735053],[-144.873,-143.231,9.441,5.933,0.791099],[-152.135,-135.505,6.924,5.916,0.84315],[-159.221,-126.823,8.497,6.267,0.89818],[-166.115,-117.853,8.008,6.03,0.953747],[-172.254,-108.734,7.506,5.976,1.007721],[-178.261,-98.528,8.621,6.023,1.065868],[-128.75,140.198,8.506,5.774,-0.742859],[-137.262,131.847,9.46,5.735,-0.805515],[-159.776,103.366,10.748,5.673,-0.996573],[-136.701,150.77,7.315,6.348,-3.878088],[-144.269,143.724,7.922,6.097,-3.928883],[-152.329,134.971,7.863,6.336,-3.987337],[-158.917,127.46,7.247,5.947,-4.036397],[-165.999,117.777,9.685,6.307,-4.095314],[-172.995,107.287,10.581,6.254,-4.157267]],"spires":[[-110.737,-150.438,5.2,5.2,3.776138],[103.232,-156.163,6,6,2.557487],[156.267,-102.346,5.2,5.2,2.150637],[181.648,-43.57,5.2,5.2,1.806208],[182.196,41.217,5.2,5.2,1.34832],[152.007,109.26,6,6,0.947578]],"stair":[[-30.62,-182.8],[-28.12,-183.2],[-25.62,-183.57],[-23.11,-183.9],[-20.6,-184.2],[-18.08,-184.47],[-15.56,-184.7],[-13.04,-184.89],[-10.51,-185.05],[-7.98,-185.18],[-5.45,-185.27],[-2.92,-185.33],[-0.39,-185.35],[2.14,-185.34],[4.67,-185.29],[7.2,-185.21],[9.73,-185.09],[12.26,-184.94],[14.78,-184.76],[17.3,-184.54],[19.82,-184.29],[22.34,-184],[24.85,-183.68],[27.35,-183.32],[29.85,-182.93],[32.35,-182.51],[34.84,-182.05],[37.32,-181.55],[39.8,-181.03],[42.26,-180.47],[44.72,-179.87],[47.18,-179.25],[49.62,-178.58],[52.05,-177.89],[54.48,-177.16],[56.89,-176.4],[59.3,-175.61],[61.69,-174.78],[64.07,-173.92],[66.44,-173.03],[68.79,-172.11],[71.14,-171.15],[73.47,-170.17]],"vaults":[[-55.662,184.076,12.249,0.515,-0.293643],[-43.374,187.353,12.158,0.516,-0.227502],[-31.815,189.672,10.395,0.543,-0.166192],[-20.815,191.161,10.785,0.483,-0.108459],[-7.933,192.09,14.023,0.407,-0.041273],[5.931,192.188,12.68,0.459,0.03085],[18.071,191.469,10.618,0.54,0.094104],[30.153,189.903,12.721,0.464,0.157464],[43.169,187.37,12.774,0.456,0.226442],[56.313,183.795,13.447,0.358,0.29731],[67.015,180.283,8.059,0.572,0.355891],[75.931,176.643,10.188,0.442,0.405979],[86.317,171.771,11.738,0.378,0.465657],[95.46,166.976,7.891,0.573,0.519349],[103.926,161.679,11.067,0.298,0.571291],[114.136,154.637,12.726,0.294,0.635833],[122.594,148.14,7.592,0.477,0.691318],[131.06,140.595,14.074,0.314,0.750311]]},{"level":4,"walk":170.5,"outer":[],"climb":[[-87.34,-136.5],[-85.04,-137.94],[-82.72,-139.35],[-80.37,-140.71],[-78.01,-142.04],[-75.62,-143.33],[-73.21,-144.57],[-70.78,-145.78],[-68.33,-146.94],[-65.86,-148.06],[-63.37,-149.15],[-60.86,-150.19],[-58.34,-151.18],[-55.8,-152.14],[-53.24,-153.05],[-50.67,-153.92],[-48.09,-154.75],[-45.49,-155.53],[-42.88,-156.27],[-40.26,-156.97],[-37.63,-157.62],[-34.98,-158.23],[-32.33,-158.79],[-29.66,-159.31],[-26.99,-159.79],[-24.31,-160.22],[-21.63,-160.6],[-18.93,-160.94],[-16.24,-161.23],[-13.54,-161.48],[-10.83,-161.69],[-8.12,-161.85],[-5.41,-161.96],[-2.7,-162.03],[0.02,-162.05],[2.73,-162.03],[5.44,-161.96],[8.15,-161.84],[10.86,-161.69],[13.57,-161.48],[16.27,-161.23],[18.97,-160.94],[21.66,-160.6],[24.34,-160.21],[27.02,-159.78],[29.69,-159.31],[32.36,-158.79],[35.01,-158.22],[37.66,-157.61],[40.29,-156.96],[42.91,-156.26],[45.52,-155.52],[48.12,-154.74],[50.7,-153.91],[53.27,-153.04],[55.83,-152.13],[58.37,-151.17],[60.89,-150.17],[63.4,-149.13],[65.89,-148.05],[68.36,-146.93],[70.81,-145.76],[73.24,-144.56],[75.65,-143.31],[78.04,-142.02],[80.4,-140.7],[82.75,-139.33],[85.07,-137.93],[87.37,-136.48],[89.64,-135],[91.89,-133.48],[94.11,-131.92],[96.3,-130.33],[98.47,-128.7],[100.61,-127.03],[102.73,-125.33],[104.81,-123.59],[106.87,-121.82],[108.89,-120.01],[110.88,-118.17],[112.85,-116.3],[114.78,-114.39],[116.68,-112.46],[118.54,-110.49],[120.38,-108.49],[122.18,-106.46],[123.94,-104.4],[120.85,-101.79]],"stores":[[-110.951,-120.813,7.776,5.139,3.884464],[-119.106,-112.92,9.573,5.331,3.953648],[-141.896,-82.622,7.704,5.475,4.185107],[-119.922,-129.416,8.936,4.507,0.747341],[-127.47,-121.893,7.778,4.639,0.807758],[-134.941,-113.638,7.232,4.548,0.870891],[-142.287,-104.085,8.992,4.793,0.939229],[-149.177,-94.114,10.13,4.612,1.007975],[-112.371,119.723,10.023,5.475,-0.753728],[-120.925,111.087,7.442,5.489,-0.827776],[-142.339,81.598,10.345,5.217,-1.050268],[-147.643,71.784,7.223,5.419,-1.11825],[-119.99,129.225,10.655,4.695,-3.889951],[-129.105,120.239,10.435,4.531,-3.962532],[-137.661,110.204,9.156,4.702,-4.037312],[-144.551,100.945,8.775,4.762,-4.10278],[-150.926,91.303,7.532,4.592,-4.168334],[-156.444,81.4,9.974,4.673,-4.232623]],"spires":[[142.259,-75.814,6,6,2.060435],[121.127,106.366,6,6,0.850192]],"stair":[[69.94,143.18],[67.65,144.28],[65.35,145.33],[63.04,146.35],[60.7,147.33],[58.36,148.28],[55.99,149.19],[53.62,150.06],[51.23,150.89],[48.82,151.69],[46.41,152.44],[43.98,153.16],[41.54,153.84],[39.09,154.48],[36.64,155.08],[34.17,155.64],[31.69,156.17],[29.21,156.65],[26.72,157.09],[24.22,157.5],[21.71,157.86],[19.2,158.19],[16.69,158.47],[14.17,158.72],[11.65,158.92],[9.12,159.09],[6.59,159.21],[4.06,159.3],[1.53,159.34],[-1,159.35],[-3.53,159.31],[-6.06,159.23],[-8.59,159.12],[-11.12,158.96],[-13.64,158.77],[-16.16,158.53],[-18.68,158.25],[-21.19,157.94],[-23.69,157.58],[-26.19,157.18],[-28.69,156.75],[-31.17,156.27],[-33.65,155.76]],"vaults":[[-42.461,-160.732,14.478,0.393,3.399866],[-30.386,-163.525,9.279,0.548,3.325317],[-19.66,-165.037,11.36,0.307,3.26016],[-7.431,-166.065,12.164,0.363,3.186308],[4.75,-166.12,11.177,0.276,3.113007],[16.526,-165.484,11.383,0.515,3.042058],[28.188,-163.844,11.14,0.403,2.971221],[39.142,-161.53,10.231,0.31,2.903856],[49.057,-158.925,9.249,0.549,2.842193],[59.865,-155.096,12.654,0.398,2.773228],[72.462,-149.611,13.798,0.372,2.690555],[85.309,-142.67,14.38,0.36,2.602681],[96.146,-135.648,10.417,0.432,2.524995],[103.93,-129.866,7.954,0.566,2.466677],[111.367,-123.437,10.684,0.402,2.407555],[118.599,-116.443,8.422,0.314,2.347021]]},{"level":5,"walk":146,"outer":[],"climb":[[-74.4,116.28],[-72.39,117.55],[-70.36,118.78],[-68.3,119.97],[-66.23,121.13],[-64.13,122.25],[-62.02,123.33],[-59.89,124.38],[-57.74,125.39],[-55.57,126.37],[-53.39,127.31],[-51.19,128.21],[-48.98,129.07],[-46.75,129.89],[-44.51,130.68],[-42.25,131.42],[-39.99,132.13],[-37.71,132.8],[-35.41,133.43],[-33.11,134.02],[-30.8,134.57],[-28.48,135.08],[-26.15,135.55],[-23.82,135.98],[-21.47,136.37],[-19.12,136.72],[-16.77,137.03],[-14.41,137.3],[-12.04,137.52],[-9.67,137.71],[-7.3,137.86],[-4.93,137.96],[-2.55,138.03],[-0.18,138.05],[2.2,138.03],[4.57,137.97],[6.95,137.88],[9.32,137.74],[11.69,137.55],[14.05,137.33],[16.41,137.07],[18.77,136.77],[21.12,136.42],[23.46,136.04],[25.8,135.62],[28.13,135.15],[30.45,134.65],[32.77,134.11],[35.07,133.52],[37.36,132.9],[39.64,132.24],[41.91,131.53],[44.17,130.79],[46.41,130.01],[48.64,129.2],[50.86,128.34],[53.06,127.45],[55.25,126.51],[57.42,125.54],[59.57,124.54],[61.7,123.49],[63.82,122.41],[65.91,121.3],[67.99,120.15],[70.05,118.96],[72.09,117.73],[74.1,116.48],[76.1,115.18],[78.07,113.86],[80.01,112.5],[81.94,111.1],[83.84,109.68],[85.71,108.22],[87.56,106.73],[89.39,105.2],[91.18,103.65],[92.95,102.07],[94.7,100.45],[96.41,98.81],[98.1,97.13],[99.75,95.43],[101.38,93.7],[102.98,91.94],[104.55,90.16],[106.08,88.34],[107.59,86.5],[109.06,84.64],[105.86,82.16]],"stores":[[-95.477,-102.477,7.439,4.264,3.891646],[-103.574,-94.362,10.123,4.368,3.973499],[-111.847,-84.45,7.763,4.436,4.065663],[-117.824,-75.881,8.286,4.428,4.140229],[-123.496,-66.051,8.4,4.241,4.221255],[-128.976,-54.925,9.623,4.509,4.309797],[-103.209,-110.299,9.111,3.268,0.752203],[-111.528,-101.866,7.648,3.287,0.830646],[-118.992,-93.041,9.583,3.283,0.907182],[-126.639,-82.332,8.858,3.28,0.994329],[-133.12,-71.556,10.222,3.113,1.077579],[-138.766,-59.758,10.338,3.208,1.164158],[-95.471,102.512,6.972,4.307,-0.749854],[-103.058,94.848,7.498,4.262,-0.826862],[-110.12,86.787,6.924,4.556,-0.903345],[-116.488,77.926,7.243,4.44,-0.981204],[-122.106,68.757,7.346,4.407,-1.057961],[-102.43,110.979,8.174,3.333,-3.886953],[-110.046,103.544,8.584,3.179,-3.957425],[-117.419,95.107,9.508,3.17,-4.03159],[-124.993,84.96,10.395,3.113,-4.115403],[-131.793,73.772,8.669,3.309,-4.202088]],"spires":[[-80.494,-110.612,5.2,5.2,3.770677]],"stair":[[-36.35,-130.38],[-33.91,-131.03],[-31.45,-131.65],[-28.98,-132.21],[-26.51,-132.73],[-24.02,-133.2],[-21.53,-133.63],[-19.02,-134.01],[-16.51,-134.34],[-14,-134.62],[-11.48,-134.86],[-8.95,-135.05],[-6.43,-135.2],[-3.9,-135.29],[-1.37,-135.34],[1.16,-135.35],[3.69,-135.3],[6.22,-135.21],[8.75,-135.07],[11.27,-134.88],[13.79,-134.65],[16.31,-134.36],[18.82,-134.04],[21.32,-133.66],[23.82,-133.24],[26.31,-132.77],[28.78,-132.25],[31.25,-131.69],[33.71,-131.09],[36.15,-130.43],[38.59,-129.73],[41.01,-128.99],[43.41,-128.2],[45.8,-127.37],[48.17,-126.49],[50.53,-125.56],[52.87,-124.6],[55.19,-123.59],[57.49,-122.53],[59.77,-121.44],[62.03,-120.3],[64.27,-119.12],[66.49,-117.89]],"vaults":[[-39.902,136.545,12.056,0.411,-0.284309],[-26.857,139.714,13.755,0.444,-0.18991],[-13.501,141.648,12.192,0.48,-0.095029],[-0.163,142.227,13.472,0.355,-0.001146],[14.344,141.49,14.55,0.331,0.101036],[29.487,139.132,15.07,0.345,0.208843],[42.007,135.93,9.743,0.445,0.299721],[51.559,132.649,9.423,0.534,0.370713],[60.754,128.605,9.636,0.367,0.441329],[69.389,124.222,8.705,0.476,0.509415],[77.996,119.031,10.364,0.517,0.580065],[88.06,111.749,13.439,0.452,0.667391],[97.132,103.946,9.458,0.431,0.751523],[103.946,97.047,8.913,0.314,0.819712]]},{"level":6,"walk":110,"outer":[],"climb":[[55.87,104.05],[57.05,103.41],[58.22,102.75],[59.38,102.09],[60.53,101.41],[61.68,100.71],[62.82,100.01],[63.95,99.29],[65.07,98.56],[66.19,97.81],[67.29,97.05],[68.39,96.28],[69.48,95.5],[70.56,94.71],[71.63,93.9],[72.69,93.08],[73.74,92.25],[74.78,91.41],[75.81,90.55],[76.83,89.69],[77.85,88.81],[78.85,87.92],[79.84,87.02],[80.82,86.11],[81.8,85.19],[82.76,84.25],[83.71,83.31],[84.65,82.36],[85.58,81.39],[86.49,80.41],[87.4,79.43],[88.3,78.43],[89.18,77.42],[90.05,76.41],[90.91,75.38],[91.76,74.34],[92.6,73.3],[93.43,72.24],[94.24,71.18],[95.04,70.1],[95.83,69.02],[96.61,67.93],[97.37,66.83],[98.12,65.72],[98.86,64.6],[99.59,63.48],[100.3,62.34],[101,61.2],[101.69,60.05],[102.37,58.89],[103.03,57.73],[103.68,56.56],[104.31,55.38],[104.93,54.19],[105.54,53],[106.14,51.8],[106.72,50.59],[107.28,49.37],[107.84,48.15],[108.38,46.93],[108.9,45.69],[109.41,44.46],[109.91,43.21],[110.39,41.96],[110.86,40.71],[111.32,39.45],[111.76,38.18],[112.18,36.91],[112.59,35.63],[112.85,34.32],[112.87,32.98],[112.67,31.66],[112.24,30.39],[111.6,29.22],[110.77,28.17],[109.77,27.28],[108.63,26.58],[107.39,26.08],[106.08,25.81],[104.74,25.75],[103.4,25.75]],"stores":[[-77.682,48.724,10.549,12.655,5.272591],[-82.045,36.158,11.119,8.579,5.12749],[-86.103,23.83,11.119,7.939,4.982389],[-91.445,-1.848,11.119,12.188,4.692187],[-85.859,-30.12,11.119,11.237,4.374993],[-66.401,-64.736,11.119,10.83,3.93969],[-55.399,-72.423,8.544,11.623,3.794589],[-7.865,-92.519,11.283,11.065,3.226404],[6.958,-91.402,10.878,8.694,3.065619],[20.965,-86.888,10.5,8.024,2.904833],[49.472,-76.284,11.18,11.102,2.566256],[74.062,-56.43,13.448,11.58,2.221888],[66.319,65.721,10.203,12.094,0.789926],[55.522,72.211,10.203,11.437,0.655474],[45.073,78.535,8.932,10.361,0.521022],[-44.822,79.777,11.624,12.272,-0.51189],[-58.679,72.376,10.295,11.711,-0.681264]],"spires":[],"road":[[-110,0],[-109.95,-3.29],[-109.8,-6.58],[-109.56,-9.86],[-109.21,-13.13],[-108.77,-16.39],[-108.23,-19.64],[-107.6,-22.87],[-106.86,-26.08],[-106.04,-29.26],[-105.11,-32.42],[-104.1,-35.55],[-102.99,-38.65],[-101.78,-41.71],[-100.49,-44.74],[-99.11,-47.73],[-97.63,-50.67],[-96.07,-53.57],[-94.43,-56.42],[-92.7,-59.22],[-90.89,-61.97],[-88.99,-64.66],[-87.02,-67.29],[-84.97,-69.86],[-82.84,-72.37],[-80.64,-74.82],[-78.36,-77.2],[-76.02,-79.51],[-73.6,-81.75],[-71.13,-83.91],[-68.58,-86],[-65.98,-88.01],[-63.32,-89.95],[-60.6,-91.8],[-57.83,-93.57],[-55,-95.26],[-52.13,-96.87],[-49.2,-98.38],[-46.24,-99.81],[-43.23,-101.15],[-40.19,-102.4],[-37.11,-103.55],[-33.99,-104.62],[-30.85,-105.59],[-27.67,-106.46],[-24.48,-107.24],[-21.26,-107.93],[-18.02,-108.51],[-14.77,-109],[-11.5,-109.4],[-8.22,-109.69],[-4.94,-109.89],[-1.65,-109.99],[1.65,-109.99],[4.94,-109.89],[8.22,-109.69],[11.5,-109.4],[14.77,-109],[18.02,-108.51],[21.26,-107.93],[24.48,-107.24],[27.67,-106.46],[30.85,-105.59],[33.99,-104.62],[37.11,-103.55],[40.19,-102.4],[43.23,-101.15],[46.24,-99.81],[49.2,-98.38],[52.13,-96.87],[55,-95.26],[57.83,-93.57],[60.6,-91.8],[63.32,-89.95],[65.98,-88.01],[68.58,-86],[71.13,-83.91],[73.6,-81.75],[76.02,-79.51],[78.36,-77.2],[80.64,-74.82],[82.84,-72.37],[84.97,-69.86],[87.02,-67.29],[88.99,-64.66],[90.89,-61.97],[92.7,-59.22],[94.43,-56.42],[96.07,-53.57],[97.63,-50.67],[99.11,-47.73],[100.49,-44.74],[101.78,-41.71],[102.99,-38.65],[104.1,-35.55],[105.11,-32.42],[106.04,-29.26],[106.86,-26.08],[107.6,-22.87],[108.23,-19.64],[108.77,-16.39],[109.21,-13.13],[109.56,-9.86],[109.8,-6.58],[109.95,-3.29],[110,0],[109.95,3.29],[109.81,6.58],[109.75,9.88],[109.8,13.2],[109.86,16.56],[109.87,19.94],[109.72,23.32],[109.35,26.69],[108.69,30],[107.74,33.23],[106.17,36.26],[104.1,39.07],[102.06,41.83],[100.49,44.74],[99.11,47.73],[97.63,50.67],[96.07,53.57],[94.43,56.42],[92.7,59.22],[90.89,61.97],[88.99,64.66],[87.02,67.29],[84.97,69.86],[82.84,72.37],[80.64,74.82],[78.36,77.2],[76.02,79.51],[73.6,81.75],[71.13,83.91],[68.58,86],[65.98,88.01],[63.32,89.95],[60.6,91.8],[57.83,93.57],[55,95.26],[52.13,96.87],[49.2,98.38],[46.24,99.81],[43.23,101.15],[40.19,102.4],[37.11,103.55],[33.99,104.62],[30.85,105.59],[27.67,106.46],[24.48,107.24],[21.26,107.93],[18.02,108.51],[14.77,109],[11.5,109.4],[8.22,109.69],[4.94,109.89],[1.65,109.99],[-1.65,109.99],[-4.94,109.89],[-8.22,109.69],[-11.5,109.4],[-14.77,109],[-18.02,108.51],[-21.26,107.93],[-24.48,107.24],[-27.67,106.46],[-30.85,105.59],[-33.99,104.62],[-37.11,103.55],[-40.19,102.4],[-43.23,101.15],[-46.24,99.81],[-49.2,98.38],[-52.13,96.87],[-55,95.26],[-57.83,93.57],[-60.6,91.8],[-63.32,89.95],[-65.98,88.01],[-68.58,86],[-71.13,83.91],[-73.6,81.75],[-76.02,79.51],[-78.36,77.2],[-80.64,74.82],[-82.84,72.37],[-84.97,69.86],[-87.02,67.29],[-88.99,64.66],[-90.89,61.97],[-92.7,59.22],[-94.43,56.42],[-96.07,53.57],[-97.63,50.67],[-99.11,47.73],[-100.49,44.74],[-101.78,41.71],[-102.99,38.65],[-104.1,35.55],[-105.11,32.42],[-106.04,29.26],[-106.86,26.08],[-107.6,22.87],[-108.23,19.64],[-108.77,16.39],[-109.21,13.13],[-109.56,9.86],[-109.8,6.58],[-109.95,3.29],[-110,0]],"annexes":[[-92.54767,37.09147,4.11,6.60709,5.12749],[-96.36935,23.03285,3.86,6.63689,4.98239],[-96.57274,-30.42775,4.36,4.39904,4.37499],[-59.48756,-81.81874,3.37486,3.48257,3.79459],[4.15869,-100.88916,3.61,5.01244,3.06562],[20.31033,-97.27369,4.11,7.07215,2.90483],[51.84165,-86.66776,3.61,4.11403,2.56626],[64.22835,78.32883,3.61,4.08935,0.65547],[-52.95346,86.83007,4.11,3.20361,-0.51189]]}]'),Ac={gate:[[[76.33,-5.34],[81.22,-15.28],[84.5,-15.83],[96.5,-15.83],[99.78,-15.28],[103.93,-12.43],[103.93,13.92],[99.78,15.28],[96.5,15.83],[84.5,15.83],[81.22,15.28],[76.33,5.34]]],chamber:[[[-29.53,-73.12],[-29.52,-73.17],[-29.46,-73.23],[-29.39,-73.26],[-2.58,-73.25],[-2.5,-73.21],[-2.47,-73.14],[-2.47,-58.88],[-2.48,-58.83],[-4.07,-56.56],[-27.93,-56.56],[-29.5,-58.79],[-29.53,-58.86]]],lodging:[[[9.38,-39.19],[10.01,-44.11],[10.07,-44.42],[25.15,-44.42],[25.21,-44.11],[25.21,-28.11],[25.15,-27.8],[21.22,-25.91],[21.18,-25.9],[20.47,-25.87],[14.75,-25.87],[14.04,-25.9],[14,-25.91],[10.07,-27.8],[10.01,-28.11],[9.38,-33.03]],[[4.67,-51.87],[4.92,-55.79],[4.99,-55.87],[5.05,-55.88],[12.98,-56.36],[24.79,-55.88],[24.85,-55.87],[24.92,-55.79],[25.17,-51.87],[25.17,-50.61],[24.92,-46.69],[24.85,-46.61],[24.79,-46.6],[5.05,-46.6],[4.99,-46.61],[4.92,-46.69],[4.67,-50.61]],[[29.74,-40.45],[30.05,-40.51],[44.57,-40.51],[44.88,-40.45],[44.88,-26.09],[44.44,-22.87],[30.18,-22.87],[29.74,-26.09]],[[-59.68,-29.12],[-59.65,-29.54],[-58.13,-33.39],[-58.06,-33.47],[-57.7,-33.54],[-39.32,-33.54],[-38.96,-33.47],[-38.89,-33.39],[-38.64,-28.51],[-38.64,-26.87],[-38.89,-21.99],[-38.96,-21.91],[-39.01,-21.9],[-39.32,-21.84],[-46.57,-21.42],[-57.7,-21.84],[-58.01,-21.9],[-58.06,-21.91],[-58.13,-21.99],[-59.65,-25.84],[-59.68,-26.26]],[[-46.39,-60.71],[-32.93,-60.71],[-32.93,-51.55],[-37.71,-51.08],[-37.73,-51.08],[-46.39,-51.55]],[[28.54,26.9],[28.62,26.75],[36.05,24.15],[36.1,24.14],[36.78,24.11],[42.42,24.11],[43.1,24.14],[43.15,24.15],[46.92,26.08],[47,26.15],[47.07,26.52],[47.07,42.5],[47,42.87],[46.92,42.94],[40.49,43.19],[38.71,43.19],[32.28,42.94],[28.62,42.27],[28.54,42.12]],[[-49.36,53.04],[-48.89,44.22],[-45.44,42.13],[-44.86,42.1],[-39.78,42.1],[-39.2,42.13],[-35.75,44.22],[-35.75,58],[-48.89,58],[-49.36,53.06]]],mess:[[[2.9,-69.91],[23.1,-69.91],[23.1,-59.01],[22.69,-58.86],[3.31,-58.86],[2.9,-59.01]]],cloister:[[[-24.41,56.3],[-24.1,56.24],[-3.08,55.61],[3.08,55.61],[24.1,56.24],[24.41,56.3],[24.41,68.86],[24.1,68.92],[-24.1,68.92],[-24.41,68.86]],[[-25.63,49.03],[25.63,49.03],[25.63,57.07],[-25.63,57.07]],[[-25.82,25.35],[-18.34,25.35],[-18.34,50.5],[-25.82,50.5]],[[18.34,25.35],[25.82,25.35],[25.82,50.5],[18.34,50.5]]],feast:[[[-32.83,-40.43],[-32.66,-48.06],[2.66,-48.06],[2.83,-40.43],[2.83,-37.57],[2.66,-29.94],[-10.89,-26.24],[-14.51,-26.07],[-15.49,-26.07],[-19.06,-26.22],[-32.66,-29.94],[-32.83,-37.57]]],residence:[[[-71.2,-12.44],[-71.11,-15.51],[-68.57,-15.52],[-67.03,-15.52],[-64.49,-15.51],[-47.77,-12.4],[-47.57,-12.18],[-47.53,-3.08],[-47.53,3.08],[-47.57,12.18],[-47.77,12.4],[-52.2,12.55],[-71,12.55],[-71.14,12.51],[-71.2,12.44]]],guard:[[[50.49,-45.17],[51.38,-45.79],[56.5,-48.91],[57.65,-49.61],[58.6,-50.12],[60.11,-47.77],[60.59,-46.99],[69.97,-31.63],[71.36,-29.21],[70.48,-28.59],[66.77,-26.32],[65.36,-25.46],[64.21,-24.76],[63.26,-24.26],[61.53,-26.5],[55.86,-35.78],[51.7,-42.61]]],armoury:[[[27.3,-51.65],[27.85,-52.48],[29.8,-55.39],[37.32,-66.6],[37.88,-67.43],[38.5,-67.11],[42.51,-64.72],[42.61,-64.66],[43.65,-63.96],[43.75,-63.89],[47.49,-61.09],[48.01,-60.63],[47.46,-59.8],[37.99,-45.68],[37.43,-44.85],[36.81,-45.17],[32.8,-47.56],[31.9,-48.16],[31.56,-48.39],[27.82,-51.19]]],vault:[[[-38.99,32.42],[-33.37,29.58],[-32.56,29.19],[-31.42,29.54],[-31.15,29.72],[-28.88,34.4],[-28.88,34.42],[-28.9,34.73],[-29.33,35.84],[-30.13,36.24],[-35.85,38.9]],[[-54.03,-42.55],[-50.72,-48.94],[-45.08,-46.14],[-44.28,-45.72],[-43.88,-44.6],[-43.87,-44.29],[-43.87,-44.27],[-46.26,-39.65],[-46.54,-39.47],[-47.68,-39.15],[-48.48,-39.56]]],hall:[[[-44.55,-16.84],[-42.95,-17.56],[-41.25,-17.97],[-35.77,-19.17],[-4.23,-19.17],[2.6,-18.12],[11.52,-11.92],[11.52,11.92],[2.6,18.12],[-4.23,19.17],[-35.77,19.17],[-41.25,17.97],[-42.95,17.56],[-44.55,16.84]]]},Ec=[[25.979,91.795,24,9,.275796],[-26.104,119.994,24,9,-3.355796]],Pc=[[-70,43.92],[30,37],[145,29],[200,20],[232,10],[247,.7]],Dc=[[-79.07,-14.29,4.6],[-38.13,-70.73,4.6],[31.53,-73.91,4.6],[77.44,-21.43,4.6],[65.04,47.18,4.6],[3.66,80.27,4.6],[-60.47,52.91,4.6]],Lc=[[12.3,0],[17,0],[17,-17],[12.25,-22],[6.38,-26.12],[6.38,-43.8],[5.68,-45.05],[4.14,-47.1],[4,-48.92],[1,-50.66],[-.16,-52.28],[-6.68,-52.28],[-6.68,-58.61]],Rc=[[56.078,9.179],[58.504,10.917],[60.832,12.479],[63.063,13.867],[65.197,15.079],[67.234,16.117],[69.174,16.979],[71.018,17.665],[72.764,18.177],[79.361,19.825],[83.436,20.843],[85.424,21.224],[87.507,21.399],[89.685,21.366],[91.958,21.127],[94.326,20.68],[96.789,20.027],[99.347,19.167],[102,18.1],[105.875,16.319],[109.5,14.775],[112.875,13.469],[116,12.4],[118.875,11.569],[121.5,10.975],[123.875,10.619],[126,10.5],[127.477,10.418],[128.906,10.172],[130.289,9.762],[131.625,9.188],[132.914,8.449],[134.156,7.547],[135.352,6.48],[136.5,5.25],[137.648,4.02],[138.844,2.953],[140.086,2.051],[141.375,1.312],[142.711,.738],[144.094,.328],[145.523,.082],[147,0],[241,0]],_c={arc:wc,tunnel:kc,cut:Mc,homes:Tc,vacant:Sc,tiers:zc,sites:Ac,wards:Ec,spur:Pc,towers:Dc,lane:Lc,prowWalk:Rc},we=_c,cn=["I","II","III","IV","V","VI","VII"],Cc={gable:"Gabled roof",paired:"Twin gables",across:"Transverse ridge",hip:"Hipped roof","hipped-gable":"Short hip",slate:"Slate terrace",loggia:"Roof gallery",walk:"Open terrace",screen:"Stepped parapet",porch:"Sheltered terrace",loft:"Loft",square:"Square stair turret",round:"Round turret",lantern:"Roof lantern",drum:"Domed roof"},jc=r=>Cc[r.roof??""]??"Recessed court",Jo=r=>r<we.homes.length?"house-"+String(r+1).padStart(3,"0"):"estate-"+String(1+r-we.homes.length).padStart(2,"0"),qe=we.homes.concat(we.vacant),es=r=>r<we.homes.length?"House "+String(r+1).padStart(3,"0"):"Silent court "+String(1+r-we.homes.length).padStart(2,"0");function io(r){const e=/^(house|estate)-(\d{1,3})(?:-roof)?$/.exec(r);if(!e)return-1;const t=e[1]==="estate",s=Number(e[2])-1;return s<0||s>=(t?we.vacant:we.homes).length?-1:s+(t?we.homes.length:0)}function Vs(r){return r.box[2]*r.box[3]*r.floors+(r.wing?r.wing[0]*r.wing[1]*r.wing[2]:0)}function ts(r){return r.court?"The silent houses and their inscribed gates appear in Book V, chapter 1. This location and the shape of the courtyard are inferred. No residents are counted here.":[jc(r),r.floors+" storeys",r.wing&&r.wing[2]+"-storey wing",r.stair&&"outside stair"].filter(Boolean).join(" · ")}function Fc(r,e){const t=io(r);if(t<0)return;const s=qe[t],o=r.endsWith("-roof"),i=e.levels[s.level-1].height,[a,l,n,c]=s.entry,h=Math.hypot(a,l)/Math.hypot(s.box[0],s.box[1]),d=o?[s.box[0]*h,i+s.height+8.16,s.box[1]*h]:[a,i+1.73,l],f=o?[s.box[0],i+s.height+.22,s.box[1]]:[n,i+2.75,c],p=Math.hypot(...d.map((u,b)=>f[b]-u)),g=Math.max(1,6.01/p),m=s.court?18.6:4.2+(s.floors-1)*3.3,v=o?[s.box[0],i+m+.17*(s.height-m),s.box[1]]:d.map((u,b)=>u+g*(f[b]-u));return{id:Jo(t)+(o?"-roof":""),title:es(t),position:d,target:v,subject:f,category:"street",reference:s.court?"ROTK-V.1":"plan",fov:o?54:Math.min(78,Math.max(57,103-7.2*p)),subtitle:s.court?"The house of an old kindred":ts(s)}}const Qi={target:new F().fromArray(So.centre),min:.852,max:1.208,polar:1.192};function Vo(r,e){const t=new F().fromArray(r.position),s=new F().fromArray(r.target),o=Z.smoothstep(1.36-e,0,.87),i=r.portrait;if(i&&o===1)return t.fromArray(i.position),s.fromArray(i.target),{position:t,target:s,fov:i.fov};i&&o>0&&(t.lerp(new F().fromArray(i.position),o),s.lerp(new F().fromArray(i.target),o));const a=r.category==="panorama"||r.category==="survey"||r.category==="landscape",l=Z.radToDeg(2*Math.atan(Math.tan(Z.degToRad(r.fov)*.5)*(a?1.88:1.42))),n=Z.lerp(r.fov,i?.fov??Math.min(l,Math.max(79,r.fov)),o);return{position:t,target:s,fov:n}}function Nc(r,e,t){const s=r.distanceTo(e);if(s<.01)return{lift:0,dissolve:!1};if(t.ready&&s<3200){const o=new F,i=a=>{const l=Math.ceil((s+4*a)/Math.max(.25,t.radius*.94));for(let n=0;n<=l;n++){const c=n/l;if(o.lerpVectors(r,e,c),o.y+=a*4*c*(1-c),t.intersects(o))return!1}return!0};if(i(0))return{lift:0,dissolve:!1};for(let a=12;a<=Math.min(700,s*.66);a*=2.1)if(i(a))return{lift:a,dissolve:!1}}return{lift:0,dissolve:!0}}const ft=[{id:"brook",seconds:6,light:"morning",dolly:[1.75,.14,-1.3],pan:[.5,-1,1.5],zoom:3},{id:"arrival",seconds:7,light:"morning",dolly:[143,-53,21],pan:[8,-17,21],zoom:1},{id:"track",seconds:5,light:"morning",dolly:[3.9,.64,2.49],pan:[1.9,.85,1.01],zoom:3},{id:"gate",seconds:6,light:"morning",dolly:[13,1.5,-18],pan:[1,-3,0],zoom:2},{id:"tenements",seconds:5,light:"morning",dolly:[-1.5,.21,2.25],pan:[-1,1.4,-1],zoom:4},{id:"paved-way",seconds:5,light:"morning",dolly:[-1,3,-3],pan:[1,-1,1],zoom:2},{id:"potters",seconds:5,light:"daylight",dolly:[.155,.09,-.275],pan:[-.46,-.207,.44],zoom:3},{id:"terraces",seconds:6,light:"daylight",dolly:[-46,-28,71],pan:[-12,-7,13],zoom:3},{id:"ridge",seconds:6,light:"daylight",dolly:[13,13,-6],pan:[-13,38,-19],zoom:3},{id:"seventh-gate",seconds:5,light:"daylight",dolly:[5.8,3.25,3.11],pan:[1.2,-.67,-1.1],zoom:2},{id:"tree",seconds:6,light:"daylight",dolly:[-3.6,-.7,-.69],pan:[.4,.64,-.42],zoom:2},{id:"throne",seconds:6,light:"daylight",dolly:[3.67,.23,0],pan:[0,-1.5,0],zoom:0},{id:"watch",seconds:7,light:"daylight",dolly:[85,-24,-57],pan:[-34,14,-2],zoom:4},{id:"high-ledge",seconds:7,light:"evening",dolly:[6.3,7.71,-9.42],pan:[-7,26,-4],zoom:4},{id:"riverbank",seconds:6,light:"evening",dolly:[.5,.44,-2.7],pan:[24,-10,0],zoom:2},{id:"afterglow",seconds:8,light:"evening",dolly:[109,26,32],pan:[26,-16,14],zoom:3}],Oc=ft.reduce((r,e)=>r+e.seconds,0);function Ic(r,e,t,s=!1){const o=Vo(e,t),i={position:o.position.clone(),target:o.target.clone(),fov:o.fov};return s||(i.position.add(new F(...r.dolly)),i.target.add(new F(...r.pan)),i.fov+=r.zoom),{start:i,end:o}}class Hc{constructor(e,t){this.enter=t,this.views=ft.map(s=>{const o=e.find(i=>i.id===s.id);if(!o)throw Error("Missing tour viewpoint "+s.id);return o})}index=-1;elapsed=0;paused=!1;dissolve=-1;next=0;waiting=0;move;views;get progress(){let e=0;for(let t=0;t<this.index;t++)e+=ft[t].seconds;return Math.min(1,(e+this.elapsed)/Oc)}skip(e){this.next=Z.clamp(Math.max(this.index,0)+e,0,ft.length-1),this.paused=!1}update(e,t,s,o){if(e=Math.min(e,.08),this.next>=0){if(this.dissolve!==0)return this.dissolve=0,!1;this.index=this.next,this.next=-1,this.elapsed=0,this.waiting=0,this.dissolve=1e-5;const a=ft[this.index],l=this.views[this.index];return this.move=Ic(a,l,t,o),this.enter(l,a.light),!1}if(this.paused)return this.dissolve=-1,!1;if(!this.elapsed&&!s&&this.waiting<(this.index?1.7:6))return this.waiting+=e,!1;const i=ft[this.index].seconds;if(this.elapsed=Math.min(i,this.elapsed+e),this.dissolve>0&&(this.dissolve=this.elapsed>=.84?-1:Z.smoothstep(this.elapsed,0,.84)),this.elapsed===i){if(this.index===ft.length-1)return!0;this.next=this.index+1}return!1}frame(e,t){if(!this.move)return;const{start:s,end:o}=this.move,i=Z.smoothstep(this.elapsed,0,ft[this.index].seconds-.42);return e.lerpVectors(s.position,o.position,i),t.lerpVectors(s.target,o.target,i),Z.lerp(s.fov,o.fov,i)}}const Zi={type:"change"},pi={type:"start"},hn={type:"end"},No=new za,Ji=new Js,Uc=Math.cos(70*Z.DEG2RAD),Re=new F,Ue=2*Math.PI,ye={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Ms=1e-6;class Gc extends ar{constructor(e,t=null){super(e,t),this.state=ye.NONE,this.target=new F,this.cursor=new F,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:eo.ROTATE,MIDDLE:eo.DOLLY,RIGHT:eo.PAN},this.touches={ONE:Jt.ROTATE,TWO:Jt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new F,this._lastQuaternion=new Dt,this._lastTargetPosition=new F,this._quat=new Dt().setFromUnitVectors(e.up,new F(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Mi,this._sphericalDelta=new Mi,this._scale=1,this._panOffset=new F,this._rotateStart=new me,this._rotateEnd=new me,this._rotateDelta=new me,this._panStart=new me,this._panEnd=new me,this._panDelta=new me,this._dollyStart=new me,this._dollyEnd=new me,this._dollyDelta=new me,this._dollyDirection=new F,this._mouse=new me,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=qc.bind(this),this._onPointerDown=Vc.bind(this),this._onPointerUp=$c.bind(this),this._onContextMenu=Zc.bind(this),this._onMouseWheel=Kc.bind(this),this._onKeyDown=Yc.bind(this),this._onTouchStart=Xc.bind(this),this._onTouchMove=Qc.bind(this),this._onMouseDown=Bc.bind(this),this._onMouseMove=Wc.bind(this),this._interceptControlDown=Jc.bind(this),this._interceptControlUp=eh.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}connect(e){super.connect(e),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Zi),this.update(),this.state=ye.NONE}update(e=null){const t=this.object.position;Re.copy(t).sub(this.target),Re.applyQuaternion(this._quat),this._spherical.setFromVector3(Re),this.autoRotate&&this.state===ye.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let s=this.minAzimuthAngle,o=this.maxAzimuthAngle;isFinite(s)&&isFinite(o)&&(s<-Math.PI?s+=Ue:s>Math.PI&&(s-=Ue),o<-Math.PI?o+=Ue:o>Math.PI&&(o-=Ue),s<=o?this._spherical.theta=Math.max(s,Math.min(o,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(s+o)/2?Math.max(s,this._spherical.theta):Math.min(o,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const a=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=a!=this._spherical.radius}if(Re.setFromSpherical(this._spherical),Re.applyQuaternion(this._quatInverse),t.copy(this.target).add(Re),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let a=null;if(this.object.isPerspectiveCamera){const l=Re.length();a=this._clampDistance(l*this._scale);const n=l-a;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){const l=new F(this._mouse.x,this._mouse.y,0);l.unproject(this.object);const n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;const c=new F(this._mouse.x,this._mouse.y,0);c.unproject(this.object),this.object.position.sub(c).add(l),this.object.updateMatrixWorld(),a=Re.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;a!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(a).add(this.object.position):(No.origin.copy(this.object.position),No.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(No.direction))<Uc?this.object.lookAt(this.target):(Ji.setFromNormalAndCoplanarPoint(this.object.up,this.target),No.intersectPlane(Ji,this.target))))}else if(this.object.isOrthographicCamera){const a=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),a!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Ms||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Ms||this._lastTargetPosition.distanceToSquared(this.target)>Ms?(this.dispatchEvent(Zi),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e!==null?Ue/60*this.autoRotateSpeed*e:Ue/60/60*this.autoRotateSpeed}_getZoomScale(e){const t=Math.abs(e*.01);return Math.pow(.95,this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){Re.setFromMatrixColumn(t,0),Re.multiplyScalar(-e),this._panOffset.add(Re)}_panUp(e,t){this.screenSpacePanning===!0?Re.setFromMatrixColumn(t,1):(Re.setFromMatrixColumn(t,0),Re.crossVectors(this.object.up,Re)),Re.multiplyScalar(e),this._panOffset.add(Re)}_pan(e,t){const s=this.domElement;if(this.object.isPerspectiveCamera){const o=this.object.position;Re.copy(o).sub(this.target);let i=Re.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/s.clientHeight,this.object.matrix),this._panUp(2*t*i/s.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/s.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/s.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const s=this.domElement.getBoundingClientRect(),o=e-s.left,i=t-s.top,a=s.width,l=s.height;this._mouse.x=o/a*2-1,this._mouse.y=-(i/l)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(Ue*this._rotateDelta.x/t.clientHeight),this._rotateUp(Ue*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Ue*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Ue*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Ue*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Ue*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0;break}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),s=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._rotateStart.set(s,o)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),s=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._panStart.set(s,o)}}_handleTouchStartDolly(e){const t=this._getSecondPointerPosition(e),s=e.pageX-t.x,o=e.pageY-t.y,i=Math.sqrt(s*s+o*o);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{const s=this._getSecondPointerPosition(e),o=.5*(e.pageX+s.x),i=.5*(e.pageY+s.y);this._rotateEnd.set(o,i)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(Ue*this._rotateDelta.x/t.clientHeight),this._rotateUp(Ue*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),s=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._panEnd.set(s,o)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){const t=this._getSecondPointerPosition(e),s=e.pageX-t.x,o=e.pageY-t.y,i=Math.sqrt(s*s+o*o);this._dollyEnd.set(0,i),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const a=(e.pageX+t.x)*.5,l=(e.pageY+t.y)*.5;this._updateZoomParameters(a,l)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new me,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){const t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){const t=e.deltaMode,s={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:s.deltaY*=16;break;case 2:s.deltaY*=100;break}return e.ctrlKey&&!this._controlActive&&(s.deltaY*=10),s}}function Vc(r){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(r.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(r)&&(this._addPointer(r),r.pointerType==="touch"?this._onTouchStart(r):this._onMouseDown(r)))}function qc(r){this.enabled!==!1&&(r.pointerType==="touch"?this._onTouchMove(r):this._onMouseMove(r))}function $c(r){switch(this._removePointer(r),this._pointers.length){case 0:this.domElement.releasePointerCapture(r.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(hn),this.state=ye.NONE;break;case 1:const e=this._pointers[0],t=this._pointerPositions[e];this._onTouchStart({pointerId:e,pageX:t.x,pageY:t.y});break}}function Bc(r){let e;switch(r.button){case 0:e=this.mouseButtons.LEFT;break;case 1:e=this.mouseButtons.MIDDLE;break;case 2:e=this.mouseButtons.RIGHT;break;default:e=-1}switch(e){case eo.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(r),this.state=ye.DOLLY;break;case eo.ROTATE:if(r.ctrlKey||r.metaKey||r.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(r),this.state=ye.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(r),this.state=ye.ROTATE}break;case eo.PAN:if(r.ctrlKey||r.metaKey||r.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(r),this.state=ye.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(r),this.state=ye.PAN}break;default:this.state=ye.NONE}this.state!==ye.NONE&&this.dispatchEvent(pi)}function Wc(r){switch(this.state){case ye.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(r);break;case ye.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(r);break;case ye.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(r);break}}function Kc(r){this.enabled===!1||this.enableZoom===!1||this.state!==ye.NONE||(r.preventDefault(),this.dispatchEvent(pi),this._handleMouseWheel(this._customWheelEvent(r)),this.dispatchEvent(hn))}function Yc(r){this.enabled!==!1&&this._handleKeyDown(r)}function Xc(r){switch(this._trackPointer(r),this._pointers.length){case 1:switch(this.touches.ONE){case Jt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(r),this.state=ye.TOUCH_ROTATE;break;case Jt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(r),this.state=ye.TOUCH_PAN;break;default:this.state=ye.NONE}break;case 2:switch(this.touches.TWO){case Jt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(r),this.state=ye.TOUCH_DOLLY_PAN;break;case Jt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(r),this.state=ye.TOUCH_DOLLY_ROTATE;break;default:this.state=ye.NONE}break;default:this.state=ye.NONE}this.state!==ye.NONE&&this.dispatchEvent(pi)}function Qc(r){switch(this._trackPointer(r),this.state){case ye.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(r),this.update();break;case ye.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(r),this.update();break;case ye.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(r),this.update();break;case ye.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(r),this.update();break;default:this.state=ye.NONE}}function Zc(r){this.enabled!==!1&&r.preventDefault()}function Jc(r){r.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function eh(r){r.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const th=new Set(["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","ShiftLeft","ShiftRight","KeyX"]);function dn(r){return r instanceof HTMLElement&&(["INPUT","SELECT","TEXTAREA"].includes(r.tagName)||r.isContentEditable)}class oh extends EventTarget{constructor(e,t,s){super(),this.camera=e,this.canvas=t,this.collision=s,this.orbit=new Gc(e,t),this.orbit.enableDamping=!this.reducedMotion,this.orbit.dampingFactor=.075,this.orbit.minDistance=6,this.orbit.maxDistance=17e3,this.orbit.maxPolarAngle=Math.PI*.98,this.orbit.minPolarAngle=0,this.orbit.panSpeed=.8,this.orbit.rotateSpeed=.55,this.orbit.zoomSpeed=.65,this.orbit.keyPanSpeed=25,this.orbit.listenToKeyEvents(window),this.orbit.addEventListener("start",()=>{this.transition=null});const o={signal:this.abort.signal};window.addEventListener("keydown",a=>this.keydown(a),o),window.addEventListener("keyup",a=>this.keys.delete(a.code),o),window.addEventListener("blur",()=>this.stop(!0),o),document.addEventListener("visibilitychange",()=>{document.hidden&&this.stop(!0)},o),document.addEventListener("pointerlockchange",()=>{this.locked||this.stop(),this.dispatchEvent(new Event("lockchange"))},o),document.addEventListener("pointerlockerror",()=>this.dispatchEvent(new CustomEvent("notice",{detail:"Mouse capture was unavailable. Click the scene to try again."})),o),document.addEventListener("mousemove",a=>{!this.locked||this.mode!=="drone"||(this.euler.setFromQuaternion(this.camera.quaternion),this.euler.y-=a.movementX*.00165/this.camera.zoom,this.euler.x=Z.clamp(this.euler.x-a.movementY*.00165/this.camera.zoom,-Math.PI/2+.025,Math.PI/2-.025),this.euler.z=0,this.camera.quaternion.setFromEuler(this.euler))},o),t.addEventListener("click",()=>{this.mode==="drone"&&!this.locked&&this.capture()},o),t.addEventListener("wheel",a=>{this.mode==="drone"&&(a.preventDefault(),this.setSpeed(this.speed*(a.deltaY>0?.86:1.16)))},{...o,passive:!1});const i=matchMedia("(prefers-reduced-motion: reduce)");i.addEventListener("change",()=>{this.reducedMotion=i.matches,this.orbit.enableDamping=!i.matches,i.matches&&this.transition&&(this.transition.duration=0)},o)}orbit;keys=new Set;velocity=new F;mode="helicopter";speed=35;reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;telephoto=!1;focalPosition=0;desired=new F;forward=new F;right=new F;up=new F(0,1,0);delta=new F;euler=new nr(0,0,0,"YXZ");abort=new AbortController;transition=null;dissolve=-1;get locked(){return document.pointerLockElement===this.canvas}get transitioning(){return this.transition!==null}keydown(e){if(e.code==="Escape"&&this.locked){this.stop(!0);return}dn(e.target)||document.querySelector("dialog[open]")||e.ctrlKey||e.metaKey||e.altKey||(this.mode==="drone"&&this.locked&&th.has(e.code)&&(e.preventDefault(),this.keys.add(e.code)),this.mode==="helicopter"&&(e.code==="PageUp"&&(e.preventDefault(),this.altitude(25)),e.code==="PageDown"&&(e.preventDefault(),this.altitude(-25)),(e.code==="Equal"||e.code==="NumpadAdd")&&(e.preventDefault(),this.zoom(.85)),(e.code==="Minus"||e.code==="NumpadSubtract")&&(e.preventDefault(),this.zoom(1.18))))}get magnified(){return this.telephoto}magnify(e){this.telephoto!==e&&(this.telephoto=e,this.reducedMotion&&this.applyLens(e?1:0),this.dispatchEvent(new Event("lenschange")))}applyLens(e){e!==this.focalPosition&&(this.focalPosition=e,this.camera.zoom=9**(e*e*(3-2*e)),this.orbit.rotateSpeed=.55/this.camera.zoom,this.camera.updateProjectionMatrix())}stop(e=!1){e&&(this.magnify(!1),this.applyLens(0)),this.keys.clear(),this.velocity.set(0,0,0),e&&this.locked&&document.exitPointerLock()}async capture(){if(!this.collision.ready){this.dispatchEvent(new CustomEvent("notice",{detail:"Preparing flight paths. You can orbit while they finish loading."}));return}if(typeof this.canvas.requestPointerLock!="function"){this.dispatchEvent(new CustomEvent("notice",{detail:"This browser cannot capture the mouse. Helicopter navigation is available."})),this.setMode("helicopter");return}try{await this.canvas.requestPointerLock()}catch{this.dispatchEvent(new CustomEvent("notice",{detail:"Click the scene to enable mouse look, or continue in Helicopter mode."}))}}setMode(e){if(e!==this.mode){if(this.stop(!0),this.transition=null,e==="helicopter"){this.camera.getWorldDirection(this.forward),this.orbit.target.copy(this.camera.position).addScaledVector(this.forward,80),this.orbit.target.y=Math.max(0,this.orbit.target.y);const t=this.camera.position,s=Qi.target;Math.hypot(t.x-s.x,t.z-s.z)<1.53&&t.y>s.y-.69&&t.y<s.y+5.65&&this.orbit.target.copy(s),this.configureOrbit()}else{this.camera.near=.15,this.camera.updateProjectionMatrix();for(let t=0;t<120&&this.collision.intersects(this.camera.position);t++)this.camera.position.y+=2}this.mode=e,this.orbit.enabled=e==="helicopter",this.euler.setFromQuaternion(this.camera.quaternion),this.euler.z=0,this.dispatchEvent(new Event("modechange"))}}setSpeed(e){this.speed=Z.clamp(e,1,180),this.dispatchEvent(new Event("speedchange"))}configureOrbit(){const{target:e,min:t,max:s,polar:o}=Qi,i=this.orbit.target.distanceToSquared(e)<1e-7;this.orbit.minDistance=i?t:6,this.orbit.maxDistance=i?s:17e3,this.orbit.maxPolarAngle=i?o:Math.PI*.98,this.orbit.enablePan=!i}hold(){this.stop(!0),this.transition=null,this.dissolve=-1;const e=this.orbit.enableDamping;this.orbit.enableDamping=!1,this.orbit.update(),this.orbit.enableDamping=e}visit(e,t=!1){this.setMode("helicopter"),this.hold();const{position:s,target:o,fov:i}=Vo(e,this.camera.aspect);if(t||this.reducedMotion){this.camera.position.copy(s),this.orbit.target.copy(o),this.camera.fov=i,this.camera.updateProjectionMatrix(),this.configureOrbit(),this.orbit.update(),this.orbit.saveState();return}const a=Nc(this.camera.position,s,this.collision);this.transition={...a,from:this.camera.position.clone(),to:s,fromTarget:this.orbit.target.clone(),toTarget:o,fromFov:this.camera.fov,toFov:i,elapsed:a.dissolve?-1:0,duration:a.dissolve?.52:Z.clamp(.66+this.camera.position.distanceTo(s)/1260,.78,2.45)}}resize(e,t){const s=Vo(t,this.camera.aspect),o=Vo(t,e);this.camera.aspect=e,this.transition?this.visit(t,!0):this.mode==="helicopter"&&this.camera.position.distanceToSquared(s.position)<.001&&this.orbit.target.distanceToSquared(s.target)<.001&&(this.camera.fov=o.fov,this.camera.position.copy(o.position),this.orbit.target.copy(o.target),this.configureOrbit(),this.orbit.update(),this.orbit.saveState()),this.camera.updateProjectionMatrix()}altitude(e){this.transition=null,this.orbit.enablePan||(e=Math.sign(e)*.12),this.camera.position.y=Z.clamp(this.camera.position.y+e,4,4800),this.orbit.update()}zoom(e){this.transition=null,this.camera.position.sub(this.orbit.target).multiplyScalar(e).add(this.orbit.target),this.orbit.update()}update(e){e=Math.min(e,.05);const t=this.reducedMotion?1:e/.32;if(this.applyLens(Z.clamp(this.focalPosition+(this.telephoto?t:-t),0,1)),this.dissolve=-1,this.transition){const a=this.transition;a.elapsed=a.elapsed<0?0:a.elapsed+e;const l=a.duration===0?1:Math.min(1,a.elapsed/a.duration),n=l*l*(3-2*l),c=a.dissolve&&l>0?1:n;a.dissolve&&(this.dissolve=n),this.camera.position.lerpVectors(a.from,a.to,c),this.camera.position.y+=a.lift*4*c*(1-c),this.orbit.target.lerpVectors(a.fromTarget,a.toTarget,c),this.camera.fov=Z.lerp(a.fromFov,a.toFov,c),this.camera.updateProjectionMatrix(),this.configureOrbit(),l===1&&(this.transition=null,this.orbit.saveState())}if(this.mode==="helicopter"){this.orbit.update();const a=Z.clamp(this.camera.position.distanceTo(this.orbit.target)/650,.2,2);Math.abs(this.camera.near-a)>.03&&(this.camera.near=a,this.camera.updateProjectionMatrix());return}if(!this.locked||!this.collision.ready){this.stop();return}this.camera.getWorldDirection(this.forward),this.right.crossVectors(this.forward,this.up).normalize(),this.desired.set(0,0,0),this.keys.has("KeyW")&&this.desired.add(this.forward),this.keys.has("KeyS")&&this.desired.sub(this.forward),this.keys.has("KeyD")&&this.desired.add(this.right),this.keys.has("KeyA")&&this.desired.sub(this.right),this.keys.has("KeyE")&&this.desired.y++,this.keys.has("KeyQ")&&this.desired.y--;const s=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight")?2.5:1,o=this.keys.has("KeyX"),i=o?Math.min(1.65,this.speed):this.speed*s;this.desired.lengthSq()>0&&this.desired.normalize().multiplyScalar(i),o&&this.velocity.clampLength(0,i),this.velocity.lerp(this.desired,1-Math.exp(-(o?17:9)*e)),this.velocity.lengthSq()<1e-4&&this.velocity.set(0,0,0),this.delta.copy(this.velocity).multiplyScalar(e),this.collision.move(this.camera.position,this.delta,this.velocity)}dispose(){this.abort.abort(),this.orbit.dispose(),this.stop(!0)}}const qs=[{position:[815,390,705],target:[-30,100,0]},{position:[560,230,380],target:[40,100,0]},{position:[420,100,110],target:[270,20,0]},{position:[350,40,20],target:[280,12,0]},{position:[322,8,0],target:[275,9,0]},{position:[292,7,0],target:[262,8,0]},{position:[262,7,4],target:[259,8,30]},{position:[260,7,30],target:[254,9,62]},{position:[255,8,62],target:[236,10,110]},{position:[246,30,110],target:[200,60,150]},{position:[330,120,160],target:[80,120,0]},{position:[222,95,60],target:[90,150,0]},{position:[215,110,90],target:[50,190,0]},{position:[420,170,280],target:[60,120,0]},{position:[267,325,240],target:[0,211,0]},{position:[90,270,80],target:[-18,240,-4]},{position:[76,230,36],target:[-18,246,-4]},{position:[67,242,-38],target:[-11,264,0]},{position:[68,270,-75],target:[-11,264,0]},{position:[1,980,.1],target:[0,40,0]},{position:[680,340,-580],target:[0,134,0]}];function sh(r,e){const t=[...r].sort((n,c)=>n-c),s=n=>t[Math.min(t.length-1,Math.floor(n*t.length))]||0;let o=0,i=1/0,a=0;for(let n=0;n<r.length;n++){for(o+=r[n];o-r[a]>=1e3;)o-=r[a++];o>=950&&(i=Math.min(i,(n-a+1)*1e3/o))}const l=r.reduce((n,c)=>n+c,0);return{schema:1,capturedAt:new Date().toISOString(),durationSeconds:+(l/1e3).toFixed(3),frames:r.length,medianFps:+(1e3/Math.max(.01,s(.5))).toFixed(2),meanFps:+(r.length*1e3/Math.max(.01,l)).toFixed(2),onePercentLowFps:+(1e3/Math.max(.01,s(.99))).toFixed(2),minimumOneSecondFps:Number.isFinite(i)?+i.toFixed(2):0,p95FrameMs:+s(.95).toFixed(3),longestFrameMs:+(t.at(-1)||0).toFixed(3),frameTimesMs:r.map(n=>+n.toFixed(3)),metadata:e}}class ih{constructor(e,t){this.duration=e,this.finish=t}positionCurve=new Ti(qs.map(e=>new F().fromArray(e.position)),!1,"centripetal");targetCurve=new Ti(qs.map(e=>new F().fromArray(e.target)),!1,"centripetal");samples=[];started=0;update(e,t,s,o){this.started||(this.started=e);const i=e-this.started,a=Math.min(1,i/this.duration);return this.positionCurve.getPoint(a,s),this.targetCurve.getPoint(a,o),i>750&&this.samples.push(t),a===1?(this.finish(this.samples),!0):!1}}class ah{parts=new Map;constructor(e){for(const t of["clean","bearded","braided","horse","goat","cow","dog","herd"]){const s=e.getObjectByName(t);if(!(s instanceof ke)||!s.geometry.index||!s.geometry.getAttribute("color"))throw Error("Missing figure study "+t);this.parts.set(t,s.geometry)}}get(e){return this.parts.get(e)}pastures(e){const t=this.get("herd"),s=t.getAttribute("position"),o=t.getAttribute("color"),i=new Ce;e.traverse(a=>{if(!(a instanceof ze)||a.userData.refined)return;const l=/^pasture_(bay|black|chestnut|grey)_(standing|grazing)/.exec(a.name);if(!l)return;const n=l[1],c=l[2]==="grazing",h=new Float32Array(s.count*3),d=new Float32Array(s.count*3);for(let p=0;p<s.count;p++){const g=s.getX(p),m=s.getY(p),v=s.getZ(p),u=c?Math.max(0,Math.min(1,(v+.55*m-1.17)/.68)):0,b=u*u*(3-2*u),x=1.568*b,y=Math.sin(x),k=Math.cos(x);d[3*p]=.46+(v-.46)*k+(m-1.21)*y+.52*b,d[3*p+1]=1.21+(m-1.21)*k-(v-.46)*y-.08*b,d[3*p+2]=-g,i.setRGB(o.getX(p),o.getY(p),o.getZ(p)).convertSRGBToLinear();const w=Math.max(0,Math.min(1,(i.r-.023)*10));if(n==="grey"){const M=.032+.38*w+.56*i.r;i.setRGB(M,M*.976,M*.952)}else n==="black"?i.setRGB(.009+.071*i.r,.008+.143*i.g,.008+.21*i.b):n==="chestnut"&&i.setRGB(i.r*1.29,i.g*1.28,i.b*.87);i.toArray(h,p*3)}const f=t.clone();f.setAttribute("position",new gt(d,3)),f.setAttribute("color",new ue(h,3)),f.computeVertexNormals(),f.computeBoundingBox(),f.computeBoundingSphere(),a.geometry.dispose(),a.geometry=f,a.userData.refined=!0,a.computeBoundingSphere()})}}const nh=`// The cylindrical scan and its orthographic crown are both in the
// bind pose. Gradients are in millimetres. Differentiate atan analytically
// so filtering across the back seam never samples an entire mip level.
varying vec4 complexion;
varying vec3 gaze,faceX,faceY;
uniform sampler2D paint;

vec3 portrait(vec4 mark,vec3 axis,vec3 color,out vec4 detail,out vec4 reliefSample){
  const vec2 sheet=vec2(768.,1696.);
  float row=floor(.5+(mark.w-6.)*8.);
  vec2 r=mark.xz-vec2(0.,.01);
  float u=.5+atan(r.x,r.y)*.159154943;
  float h=clamp((1.784-mark.y)*1000.,9.,375.);
  vec3 px=dFdx(mark.xyz),py=dFdy(mark.xyz);
  vec2 azimuth=vec2(r.y,-r.x)*(.159154943/max(.00011,dot(r,r)));
  vec2 gx=vec2(dot(azimuth,px.xz),px.y*1000./sheet.y);
  vec2 gy=vec2(dot(azimuth,py.xz),py.y*1000./sheet.y);
  // Locations of the irises in the three studies. A small motion of
  // the gaze stops at the lid margin. The eyelid closes over it.
  vec3 eyes=row<.5?vec3(340.,420.,170.):row<1.5?vec3(340.,424.,183.):vec3(352.,432.,205.);
  vec2 delta=vec2(u*768.-(u<.5?eyes.x:eyes.y),h-eyes.z);
  float lid=max(0.,1.-delta.x*delta.x/382.);
  float close=complexion.w;
  float width=clamp(fwidth(h),.34,4.);
  float motion=close*(1.-smoothstep(1.,4.,width));
  float curved=4.8*lid-1.27;
  float line=mix(-5.36*lid-.83,curved,motion);
  float gap=delta.y-line;
  float cover=1.-smoothstep(-1.2*width,.7*width,gap);
  float spread=smoothstep(-14.,-3.,delta.y);
  float arc=smoothstep(.0,.63,lid);
  float mask=cover*arc*spread*smoothstep(.0,.19,motion);
  float lash=(1.-smoothstep(.21,.99+width,abs(gap)))*lid*motion;
  float eyeball=arc*spread*(1.-smoothstep(curved,curved+2.,delta.y))*(1.-mask);
  vec2 move=gaze.xy*eyeball;
  vec2 glint=delta-move-vec2(-1.76,-1.163);
  float catchlight=exp(-dot(glint,glint)*1.27)*(1.-mask)*(1.-smoothstep(.14,.37,close));
  vec2 uv=vec2(u,1.-(row*384.+h)/sheet.y)-move*vec2(1.,-1.)/sheet;
  vec3 study=textureGrad(paint,uv,gx,gy).rgb;
  if(mask>.001){
    uv.y=1.-(row*384.+eyes.z-7.09+.25*gap)/sheet.y;
    study=mix(study,textureGrad(paint,uv,gx,gy).rgb,mask);
  }
  // At the pole a cylindrical wrap collapses to a point. Use a second
  // projection of the original scan wherever the hair turns upwards.
  float high=smoothstep(1.639,1.694,mark.y);
  float top=high*max(smoothstep(.21,.79,axis.y),1.-smoothstep(.022,.067,length(r)));
  if(top>.001){
    vec2 cap=(vec2(row*256.+128.,1280.)+mark.xz*1000.)/sheet;
    vec2 scale=vec2(1000.,-1000.)/sheet;
    vec3 crown=textureGrad(paint,vec2(cap.x,1.-cap.y),px.xz*scale,py.xz*scale).rgb;
    study=mix(study,crown,top);
  }
  // Keep the vertex study under the chin and behind the ears. There a
  // projection from outside would merge distinct folds of skin.
  float side=smoothstep(.19,.28,abs(u-.5));
  float strength=smoothstep(1.491,1.534,mark.y)*
    mix(1.,smoothstep(1.527,1.602,mark.y),side);
  float tone=dot(study,vec3(.29,.592,.118));
  float beard=row==1.?smoothstep(1.514,1.552,mark.y)*(1.-smoothstep(1.554,1.589,mark.y)):0.;
  float hairline=mix(1.643,1.586,smoothstep(.072,.145,abs(u-.5)));
  float locks=max(beard,max(smoothstep(hairline-.024,hairline,mark.y),
                            side*smoothstep(1.518,1.628,mark.y)));
  float hair=locks*(1.-smoothstep(.063,.187,tone))*strength;
  float fine=1.-smoothstep(.0012,.0048,length(px)+length(py));
  float grain=log2(.008+tone);
  float relief=fine*mix(.000048,.000378,hair)*grain;
  reliefSample=vec4(0.);
  float front=smoothstep(.037,.081,mark.z)*smoothstep(1.468,1.492,mark.y);
  front*=1.-smoothstep(1.68,1.71,mark.y);
  if(front>.001&&fine>.001){
    vec2 sampleAt=(vec2(row*256.+128.,-1464.)+mark.xy*1000.)/sheet;
    vec3 n=textureGrad(paint,sampleAt,px.xy*1000./sheet,py.xy*1000./sheet).rgb*2.-1.;
    float valid=smoothstep(.277,.77,dot(axis,n))*smoothstep(.025,.43,n.z);
    vec3 facing=mat3(faceX,faceY,cross(faceX,faceY))*n;
    reliefSample=vec4(facing,front*fine*valid*(.926-hair*.57));
  }
  vec3 shade=mix(complexion.rgb,mix(vec3(.58,.55,.507),vec3(1.62,1.34,1.23),gaze.z),hair);
  detail=vec4(catchlight,hair,relief,eyeball);
  return mix(color,study*shade*(1.-lash*.614),.963*strength);
}
`;function rh(r,e,t={value:new Ce}){const s=new ka(1,1,1,10),o=new wt({uniforms:{clock:e,fillTint:t},side:Ne,transparent:!0,depthWrite:!1,vertexShader:`
      uniform float clock;
      varying vec2 plume;
      varying float opacity;
      varying float seed;
      void main(){
        vec3 mouth=instanceMatrix[3].xyz;
        seed=fract(dot(mouth,vec3(.513,.021,.347)));
        float age=uv.y;
        float height=age*(11.+9.*seed);
        float drift=height*age;
        vec3 p=mouth+vec3(drift*.47,height,drift*.29);
        vec4 view=viewMatrix*vec4(p,1.);
        view.x+=position.x*(.54+height*.56)+age*sin(height*.65-clock*.78+seed*79.);
        float d=distance(mouth,cameraPosition);
        opacity=smoothstep(3.,16.,d)*(1.-smoothstep(1450.,2220.,d));
        plume=vec2(uv.x*2.-1.,age);
        gl_Position=projectionMatrix*view;
      }`,fragmentShader:`
      uniform float clock;
      uniform vec3 fillTint;
      varying vec2 plume;
      varying float opacity;
      varying float seed;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=plume*vec2(1.7,5.4)+vec2(seed*150.,-.54*clock);
        float mass=noise(uv)*.68+noise(uv*2.7)*.32;
        float x=plume.x+(mass-.5)*.49;
        float edge=1.-smoothstep(.0,.82,abs(x));
        float a=edge*opacity*(1.-plume.y)*(1.-plume.y)*(.08+.27*mass);
        gl_FragColor=vec4(mix(vec3(.29,.26,.23),vec3(.68,.68,.66),plume.y)*fillTint,a);
      }`}),i=new ze(s,o,r.length),a=new ne;return r.forEach((l,n)=>i.setMatrixAt(n,a.makeTranslation(...l))),i.name="Hearth smoke",i.computeBoundingSphere(),i.boundingSphere.radius+=27,i.renderOrder=2,i}const ea=new WeakMap,lh={horse:.722,goat:.267,dog:.222,cow:.37};function ch(r,e){const t=ea.get(r);if(t)return t;const s=lh[e],o=r.getAttribute("position"),i=r.index,a=new Int32Array(o.count);for(let h=0;h<o.count;h++)a[h]=o.getY(h)<s?h:-1;function l(h){for(;h!==a[h];)a[h]=a[a[h]],h=a[h];return h}for(let h=0;h<i.count;h+=3)for(let d=0;d<3;d++){const f=i.getX(h+d),p=i.getX(h+(d+1)%3);a[f]!==-1&&a[p]!==-1&&(a[l(f)]=l(p))}const n=new Map;for(let h=0;h<o.count;h++){if(a[h]<0)continue;const d=l(h);n.has(d)||n.set(d,[]),n.get(d).push(h)}const c=new Array(o.count);for(const h of n.values()){const d=Math.min(...h.map(b=>o.getY(b))),f=d>.01;if(f&&o.getZ(h[0])>-.32)continue;const p=h.filter(b=>o.getY(b)<d+.05),g=p.reduce((b,x)=>b+o.getX(x),0)/p.length,m=p.reduce((b,x)=>b+o.getZ(x),0)/p.length,v=g>(e==="dog"||e==="cow"?-.065:0)?1:-1,u={x:f?g:v*Math.max(.01,Math.abs(g)),y:s,z:m,side:f?0:v*Math.sign(m),ground:f?0:d};for(const b of h)c[b]=u}return ea.set(r,c),c}function hh(r,e,t){const{sin:s,cos:o,PI:i}=Math;function a(f,p,g,m,v,u=52){const b=e();for(let x=0;x<g.length;x++){const[y,k,w,M,E=0,P=0,O=m]=g[x];for(let C=0;C<u;C++){const I=C/(u-1),S=g[0][5]?P+(2*i-2*P)*I:(I-.5)*2*i,[V,_,j]=v(S,x,y,k*s(S),w*o(S)),[z,L]=P&&C%(u-1)===0?[16049095,!1]:O;if(r(.001*(E+k*s(S)+V),f+.001*(y+_),p+.001*(M+w*o(S)+j),z,L),!x||!C)continue;const N=b+x*u+C;t.push(N-u-1,N-u,N-1),k>0&&t.push(N-u,N,N-1)}}}function l(f,p,g){const m=[g?9846578:8677197,!0],v=[g?6762787:5257515],u=[g?14000746:11703919],b=g?109:101;a(f,p,[[1652,b-17,103,10],[1650,b-3,116,9],[1651,b+1,119,9,0,0,v],[1654,b+3,120,9],[1657,b+4,121,9],[1660,b+4,121,9,0,0,u],[1662,b+4,121,9],[1672,b+3,119,9],[1678,b+4,120,8],[1680,b+4,120,8,0,0,v],[1683,b+2,118,8],[1686,b-1,116,8],[1688,b+4,120,6,1],[1695,b+10,123,4,4],[1704,b+11,123,1,7],[1719,b+8,119,-3,9],[1735,96,109,-6,10],[1748,81,96,-11,12],[1758,63,74,-15,15],[1765,43,51,-20,16],[1769,21,26,-22,17],[1770,0,0,-23,18]],m,(x,y,k,w,M)=>{const E=Math.max(0,(k-1686)/84),P=Math.sin(x*7+1.05*s(x*3)+E*1.83)+.56*o(x*14+E*2.6),O=y>11?.036*P*(1.23-E):.009*P,C=.052*M+w*(g?-.047:.061)+1.82*s(x*3)*Math.min(1,(1770-k)/26);return[w*O,C+(y>12?M*.025+P*E*(1-E)*6:0),M*O]},65)}function n(){const f=[8672065,!0],p=[5518633];a(0,0,[[1618,74,89,-6],[1615,94,108,-6],[1616,102,117,-6,0,0,p],[1619,104,121,-6],[1622,105,122,-6,0,0,[13478776]],[1625,105,122,-6],[1642,105,121,-8],[1645,104,121,-8,0,0,p],[1648,107,123,-8],[1663,107,122,-11],[1682,104,119,-15],[1706,93,106,-19,3],[1722,77,87,-23,6],[1734,57,65,-27,8],[1741,34,41,-29,9],[1745,0,0,-31,10]],f,(m,v,u,b,x)=>{const y=Math.max(0,(1681-u)/66),w=(v<8?.007:.023)*(s(m*8+u*.016)+o(m*5)*.51);return[b*w,(x*.174+b*.044)*y+1.6*s(m*3),x*w]},49)}function c(f,p){const g=[13675881],m=[10647618],v=[7492403];a(f,p,[[1661,96,106,2],[1662,123,134,2],[1657,173,184,3],[1649,207,222,4],[1646,219,234,5,0,0,m],[1647,222,236,5],[1650,224,238,5],[1654,222,236,5],[1656,218,233,4,0,0,m],[1658,207,222,3],[1667,169,181,3],[1674,128,142,3],[1677,120,134,3],[1681,118,131,3,0,0,m],[1684,119,132,3,0,0,v],[1691,117,130,3,0,0,v],[1693,116,129,3,0,0,m],[1696,114,127,3],[1742,106,116,1],[1758,98,109,-1],[1767,87,97,-2],[1774,62,71,-2],[1776,33,39,-2],[1773,0,0,-2]],g,(u,b,x,y,k)=>{const w=Math.max(0,(Math.hypot(y,k)-112)/119),M=.012*s(u*5)*w,E=b>12&&b<18?.76*s(26*u):0;return[y*M,k*.061-y*.053+w*(9.8*s(3*u)+6.7*o(2*u)+s(11*u))+E,k*M]},73)}function h(f,p){const g=[15194822],m=[12623206],v=[16379608];a(f,p,[[1293,193,174,-107,0,1.278],[1298,194,176,-106,0,1.276,v],[1345,179,161,-82,0,1.25],[1395,162,155,-67,0,1.139],[1447,150,167,-55,0,1.011],[1513,127,147,-29,0,1.03],[1579,117,141,-19,0,1.019],[1611,116,139,-14,0,.92],[1632,116,136,-18,0,.795],[1648,117,132,-21,0,.602,v],[1659,118,128,-23,0,.311],[1662,118,127,-23],[1665,118,127,-23,0,0,v],[1668,118,127,-23,0,0,m],[1673,118,127,-23,0,0,m],[1675,118,127,-23,0,0,v],[1679,117,125,-22],[1696,115,122,-23],[1718,106,121,-23],[1746,91,103,-25],[1767,70,81,-23],[1777,44,49,-24],[1782,0,0,-23]],g,(u,b,x,y,k)=>{const w=Math.min(1,Math.max(0,(1652-x)/359)),M=1.7*s(3*u+w*.257)+s(10*u+w),E=(.017+.086*w)*s(11*u+M*.56)+.025*w*o(19*u),P=Math.max(0,1-w*6);return[y*E+w*7*s(u*2+w),P*(.044*k-.018*y)+w*6.71*M,k*E]},65)}function d(f,p){if(!p){const w=[f==="farmer"?10057035:f==="merchant"?11376247:13613460],M=[14863528],E=[7888967];a(0,0,[[1415,141,127,19,0,0,E],[1413,157,132,23],[1417,171,136,24,0,0,M],[1421,173,137,25],[1426,154,129,21],[1434,131,121,15],[1440,139,123,13],[1445,141,128,13],[1453,136,125,13,0,0,E],[1458,128,119,10],[1464,115,108,8],[1473,109,104,8],[1479,103,96,5,0,0,M],[1481,92,86,5],[1471,67,59,3]],w,(P,O,C,I,S)=>{const V=.018*s(P*7+C*.084)+.022*s(P*4-C*.031),_=Math.max(0,o(P+.279)),j=Math.max(0,Math.min(1,(1458-C)/37));return[I*V,5.6*s(P*2+.026*C)+2*s(P*5)-j*(104*_**7+7*o(P*3)),S*V+12*j*_]},47);return}const g=f==="matron"||f==="artisan"||f==="porter",v=[f==="matron"?9996664:f==="artisan"?9980714:f==="porter"?8741706:f==="clerk"?5660780:7495496,!0],u=[6839112,!0],b=[g?13806951:11441267],x=f==="artisan"?.82:f==="clerk"?.44:g?1:.67,y=[[1383,197,107,6,0,0,u],[1393-117*x,258+53*x,135+42*x,10,0,0,u],[1381-117*x,282+57*x,147+48*x,11,0,0,u],[1378-117*x,290+57*x,154+48*x,11,0,0,u],[1381-117*x,296+57*x,158+48*x,11],[1386-117*x,295+57*x,158+48*x,11,0,0,b],[1389-117*x,295+56*x,158+47*x,11,0,0,u],[1391-117*x,294+55*x,158+46*x,11]];y.push([1393-79*x,298+39*x,164+33*x,10],[1396-38*x,293+29*x,159+22*x,10],[1398-12*x,283+13*x,153+17*x,7]);const k=12;y.push([1402,273,155+k,8],[1415,242,149+k,7],[1428,192,136+k,4],[1431,165,131,6],[1437,156,135,4],[1444,142,126,4],[1450,121,114,5],[1455,112,111,3],[1461,116,114,5],[1465,116,114,6,0,0,u],[1468,115,111,7],[1474,109,105,7],[1477,105,100,7,0,0,b],[1478,85,74,5],[1463,66,57,4]),a(0,0,y,v,(w,M,E,P,O)=>{const C=s(w),I=o(w),S=Math.max(0,Math.min(1,(1448-E)/59)),V=S*(.82+x*.18)*(1-.44*C*C),_=.043*o(w*8+.027*E+.83*s(w*3))+.016*s(14*w+.05*E),j=.016*s(2*w+E*.093)+.006*o(7*w-E*.033),z=M===0?0:M<8?1:Math.max(0,Math.min(1,(1416-E)/(28+104*x))),L=z*(-55*I*I-13*I+9*s(4*w)+8*C-(1-x)*(28+13*C*C)+4*s(9*w+2*s(w*4)));return[P*(.231*S*I*I+.053*z*(1-x)+V*_+j),L+2.9*s(w*3+E*.029)+4.2*o(2*w+.021*E)-z*(g?55:37)*Math.max(0,o(w+.672))**6,O*(.419*S*C*C+V*_+j+Math.max(0,-I)*.09*S)]},53)}return{wool:l,bonnet:n,veil:h,harvest:c,collar:d}}function dh(r,e,t,s,o,i){for(let a=0;a<3;a++){const l=a===0?9:7;for(let n=0;n<l;n++){const c=n/(l-1),h=.119+c*1.177+.069*a,d=Math.sin(h),f=Math.cos(h),p=(.291-.054*c+.009*Math.sin(n*2.648))*[1,.643,.404][a],g=(.028-.003*c)*[1,.947,.716][a],m=a===0?[0,.26,.473,.691,.832,.927,.984,1]:[0,.33,.66,.881,.974,1],v=o();for(let b=0;b<m.length;b++){const x=m[b],y=Math.sin(x*Math.PI),k=g*(.264*(1-x)+Math.pow(y,.66)*(.61+.44*x)+.017),w=p*x,M=.036*x+.011*y,E=.016*a*(.352+.68*y)+.006*c;for(const[P,O,C]of[[-1,-.39,11580329],[-.068,.079,15066587],[0,.186,16775914],[.083,.096,16184552],[1,.123,14015182],[.074,-.037,12699587],[-.13,-.098,13225413]]){const I=P*k,S=d*w+I*f-.016*y+.018*x*x,V=O*k+E,_=.129+.005*c+.44*S+M+.897*V,j=1.698-.027*c+w*f-I*d+.017*y-.004*P*P*y,z=.034-.044*c-.897*S-.064*x*x+.44*V;s(r*_,e+j,t+z,C)}if(b)for(let P=0;P<7;P++){const O=v+7*(b-1)+P,C=v+7*(b-1)+(P+1)%7;r>0?i.push(O,C,O+7,C,C+7,O+7):i.push(C,O,O+7,C+7,C,O+7)}}const u=v+(m.length-1)*7;for(let b=1;b<6;b++)r>0?i.push(u,u+b,u+b+1,v,v+b+1,v+b):i.push(u,u+b+1,u+b,v,v+b,v+b+1)}}}const fn=14657418,pn=Ie.depth+Ie.setback,un=Ie.base-Ie.floor,mn=[.589,.622,.565,.445],gn=[-.002,.002,.003,.006];function fh(r){return Ie.radius*Math.sqrt(1-((r-Ie.belly)/Ie.rise)**2)}function ph(r,e,t){const s=(i,a,l)=>{const n=fh(a)+l;return[t*n*Math.cos(i),un+a,pn+n*Math.sin(i)]},o=(i,a,l=14)=>r(i,a,l,0,!1,[0,1,0]);o(e,[[[t*.153,1.235,.479],.029,.026],[[t*.145,1.242,.496],.033,.029],[s(-.487,.153,.034),.035,.029],[s(-.412,.156,.03),.037,.028],[s(-.315,.158,.026),.041,.025],[s(-.21,.16,.022),.043,.021],[s(-.093,.16,.02),.044,.019],[s(-.009,.16,.018),.043,.017],[s(.067,.16,.016),.041,.014],[s(.121,.16,.015),.037,.011],[s(.159,.16,.013),.028,.007]],24);for(let i=0;i<4;i++){const a=.0109-i*54e-5,l=mn[i],n=.192-.0211*i,c=gn[i],h=(p,g)=>s(.082+l*p,n+c*p+.0014*Math.sin(5.1*p+.9*i),g),d=(p,g,m)=>[h(p,a*g+m),a*g*.97,a*g];o(e,[d(-.179,1.18,.006),d(-.043,1.21,.004),d(.037,1.14,.0024),d(.147,.987,.0013),d(.263,.946,.001),d(.337,.981,.001),d(.398,1.009,.001),d(.452,.982,.001),d(.514,.915,8e-4),d(.613,.863,87e-5),d(.672,.896,87e-5),d(.715,.909,77e-5),d(.77,.841,71e-5),d(.835,.821,52e-5),d(.887,.807,47e-5),d(.918,.757,48e-5),d(.949,.67,.00116),d(.978,.473,.00312),d(.993,.263,.00498),d(1,.089,.00684)]);const f=(p,g,m)=>[h(p,a*m),a*g,a*.119];o(fn,[f(.799,.21,1.636),f(.818,.392,1.636),f(.86,.492,1.626),f(.918,.483,1.554),f(.941,.402,1.463),f(.953,.216,1.372)],12)}o(e,[[s(-.213,.175,.028),.02,.016],[s(-.311,.185,.021),.021,.016],[s(-.39,.191,.018),.019,.016],[s(-.472,.196,.016),.017,.014],[s(-.55,.202,.014),.015,.013],[s(-.614,.206,.014),.0145,.013],[s(-.688,.211,.014),.014,.0127],[s(-.763,.213,.013),.013,.0119],[s(-.818,.214,.012),.012,.011],[s(-.86,.215,.012),.009,.009],[s(-.882,.215,.012),.005,.005],[s(-.894,.215,.011),.001,.001]])}const uh=`
void workingHands(vec4 mark,float pixel,inout vec3 dye,inout float relief){
  float mm=1000.*pixel;
  float fine=1.-smoothstep(.65,2.44,mm);
  float nearHand=1.-smoothstep(2.85,9.1,mm);
  if(nearHand<=0.)return;
  vec2 radial=vec2(abs(mark.x),mark.z-${pn});
  float angle=atan(radial.y,radial.x),h=1000.*(mark.y-${un});
  float k=clamp(floor((192.-h)/21.1+.5),0.,3.);
  float arc=vec4(${mn})[int(k)];
  float run=vec4(${gn})[int(k)]*1000.;
  float t=(angle-.082)/arc;
  float ratio=clamp(t,0.,1.);
  float s=140.*angle;
  float d=h-(192.-21.1*k+run*ratio+1.4*sin(5.1*ratio+.9*k));
  float r=10.9-k*.54;
  float side=abs(d)/r;
  float grain=sin(s*2.6+sin(h*1.65))*sin(h*3.1-s*.59);
  float pad=smoothstep(-.116,.114,angle);
  float tip=smoothstep(.72,.99,t);
  float arch=t+.00048*d*d+.009*sin(d*1.15+k);
  vec2 fold=abs(arch-vec2(.397,.699));
  float joint=1.-smoothstep(.031,.158,min(fold.x,fold.y));
  // Groups of very short skin folds interrupt the cooler tendon ridges.
  float crease=min(abs(fold.x-.022),min(.68*fold.x,abs(fold.y-.018)));
  float line=(1.-smoothstep(.0008,.012,crease))*(1.-smoothstep(.24,.81,side))*fine;
  // Tendons fan out from the wrist to the backs of four knuckles.
  float fan=smoothstep(-110.,11.,s);
  float spacing=mix(7.,21.1,fan);
  float across=h-160.35-.178*min(s,0.);
  float ridge=abs(fract(across/spacing+.022*sin(s*.125+k))-.5);
  float cords=1.-smoothstep(.0,.244,ridge);
  float back=smoothstep(-91.,-57.,s)*(1.-smoothstep(-8.,17.,s));
  float root=1.-smoothstep(.1,1.,length(vec2((s-7.)*.076,ridge*2.9)));
  float tissue=.49*root+pad*(.68*joint+.65*tip);
  float vein=abs(across+.31*s+19.+2.5*sin(.154*s)+.47*sin(.61*s));
  float blue=(1.-smoothstep(.2,2.4,vein))*back;
  float freckle=sin(s*.693+.11*h)*sin(.84*h+.32*s)+.56*sin(.805*s-.131*h);
  float shade=.068*back*cords+.065*grain*fine-.28*line-
    .152*pad*smoothstep(.59,.98,side)+.036*freckle-.214*(1.-smoothstep(-97.,-61.,s));
  dye*=1.+nearHand*(vec3(.143,-.081,-.034)*tissue+
    vec3(-.167,.037,.113)*blue+vec3(shade));
  relief+=.001*nearHand*(.529*back*cords+.26*root+.18*blue+
    .229*pad*joint-.173*line+.036*grain*fine);
  if(mark.w>2.2){
    float distal=t+.172*side*side+.0032*grain;
    float edge=smoothstep(.924,.956,distal);
    float base=1.-smoothstep(.81,.85,t+.17*side*side);
    float rim=smoothstep(.33,.51,side);
    dye*=mix(vec3(1.),vec3(.91,.892,1.)*(1.-.262*rim)+
      vec3(.33,.484,.53)*(edge+.38*base),nearHand);
    relief+=.00016*nearHand*(edge*.63-rim);
  }
}
`;function mh(r,e,t,s){function o(h,d,f=8,p=0,g=!1,m=[1,0,0]){const v=new F(...m),u=new F,b=new F;let x=t();const y=x;for(let k=0;k<d.length;k++){const[w,M,E=M]=d[k],P=d[Math.max(0,k-1)][0],O=d[Math.min(d.length-1,k+1)][0];b.set(O[0]-P[0],O[1]-P[1],O[2]-P[2]).normalize(),v.addScaledVector(b,-b.dot(v)).normalize(),u.crossVectors(b,v);for(let C=0;C<f;C++){const I=Math.PI*2*C/f,S=p*I+.24*k+.82*Math.sin(2*I-.22*k),V=p?1+.048*Math.sin(S)-.018*Math.cos(S*2):1,_=M*V*Math.cos(I),j=E*V*Math.sin(I),z=p?.004*Math.sin(I*2+.62*k):0;if(r(w[0]+v.x*_+u.x*j+b.x*z,w[1]+v.y*_+u.y*j+b.y*z,w[2]+v.z*_+u.z*j+b.z*z,h,g),k){const L=x+C,N=x+(C+1)%f;s.push(L-f,N-f,L,N-f,N,L)}}x+=f}for(const k of[!1,!0]){const w=t(),M=k?x-f:y;r(...d[k?d.length-1:0][0],h,g);for(let E=0;E<f;E++){const P=M+E,O=M+(E+1)%f;k?s.push(w,P,O):s.push(w,O,P)}}}function i(h,d,f,p,g,m=!1){const v=g?[[.755,.332,-.483,.101],[.769,.33,-.487,.103],[.794,.327,-.476,.101],[.838,.32,-.443,.092],[.906,.315,-.386,.104],[.99,.302,-.314,.094],[1.07,.293,-.263,.084],[1.17,.283,-.216,.094],[1.27,.268,-.192,.13],[1.334,.269,-.179,.17],[1.39,.208,-.158,.175],[1.432,.144,-.126,.163],[1.448,.094,-.109,.121]]:[[.233,.318,-.325,.145],[.252,.321,-.328,.145],[.279,.318,-.321,.144],[.411,.313,-.306,.145],[.576,.302,-.28,.133],[.734,.29,-.255,.12],[.921,.282,-.243,.092],[1.103,.274,-.222,.061],[1.239,.257,-.168,.037],[1.302,.235,-.144,.032],[1.349,.206,-.129,.033],[1.385,.17,-.109,.037],[1.402,.106,-.094,.045]],u=m?[v[0],v[5],v[9],v[12]]:v,b=m?4:52;for(const x of[!1,!0]){let y=t();for(let k=0;k<u.length;k++){const[w,M,E,P]=u[k];for(let O=0;O<=b;O++){const C=2*O/b-1,I=C*1.37,S=C*21+1.15*Math.sin(5*C+w*1.6)+.85*w,V=Math.min(1,(1.57-w)*2.2),_=(.021*Math.cos(S)-.004*Math.cos(2*S)+.007*Math.sin(11*C))*V,j=P*(1-Math.cos(I))/.801,z=M*Math.sin(I)/.98-_*Math.sin(I),L=(.032*C*C+.012*Math.sin(7*C)-.49*_)*Math.max(0,1-.9*(w-u[0][0])),N=E+j+_*Math.cos(I)+(x?.004:0)+.0024*Math.sin(3*C);if(r(z,f+w+L,p+N,h,d),k&&O){const D=y+O-1,G=D+1,H=D-b-1;x?s.push(H,H+1,D,D,H+1,G):s.push(H,D,H+1,H+1,D,G)}}y+=b+1}}}function a(h,d,f){const[p,g,m]=f,v=(u,b,x)=>[p+d*u,g-b,m+x];o(h,[[v(0,-.025,-.005),.022,.03],[v(0,-.012,-.003),.023,.031],[v(.001,0,0),.021,.032],[v(.002,.021,.005),.023,.037],[v(.003,.047,.008),.021,.043],[v(.005,.067,.009),.018,.042],[v(.005,.077,.009),.014,.036],[v(.004,.082,.01),.006,.031]],14);for(let u=0;u<4;u++){const b=.039-.02*u,x=.071-.003*Math.abs(u-1),y=[.082,.091,.083,.068][u],k=.0107-u*58e-5,w=.021+.005*u,M=(E,P,O)=>v(.009-P*w,x+E*y,b+O*(1.1-u));o(h,[[M(-.14,-.01,0),k*1.23],[M(.023,0,.001),k*1.06],[M(.237,.047,.002),k*.94],[M(.417,.168,.003),k],[M(.519,.248,.0036),k*.91],[M(.711,.535,.004),k*.82],[M(.81,.74,.004),k*.79],[M(.875,.94,.004),k*.624],[M(.91,1.037,.004),k*.37],[M(.928,1.092,.004),7e-4]],8,0,!1,[0,0,1])}o(h,[[v(-.007,.006,.02),.016],[v(-.01,.021,.032),.017],[v(-.015,.036,.041),.015],[v(-.021,.052,.049),.013],[v(-.024,.068,.054),.012],[v(-.025,.081,.053),.011],[v(-.024,.087,.052),.008],[v(-.022,.09,.051),.001]],9)}function l(h){const d=(f,p,g)=>[-.135+f,.975+.85*(p-.975),.132+g];o(h,[[d(.007,.808,.019),.009,.008],[d(.002,.815,.019),.037,.024],[d(0,.836,.018),.054,.036],[d(-.004,.862,.014),.057,.039],[d(-.004,.889,.011),.053,.038],[d(-.003,.913,0),.041,.03],[d(.001,.934,-.012),.026,.018],[d(.003,.948,-.015),.023,.018],[d(.002,.954,-.013),.036,.025],[d(.001,.963,-.012),.032,.024]],26,7);for(const f of[-1,1]){const p=f*.011;o(6833452,[[d(p,.93,-.011),.01,.006],[d(p,.95,-.019),.011,.007],[d(p+.009,.985,-.028),.01,.007],[d(p+.018,1.005,-.045),.012,.007],[d(p+.022,.99,-.058),.01,.006]],7)}o(10320210,[[d(0,.933,-.01),.036,.029],[d(0,.941,-.011),.034,.029]],16,3),e(11240790,...d(.003,.938,.019),.009,.008,.006,7)}function n(h){const d=h?8804412:10053956,f=h?7487529:7489832,p=h?11171921:13015405,g=[[[.529,.271,.221,1.01],[.533,.273,.226,1.01],[.537,.273,.227,1.01],[.541,.273,.227,1.01],[.547,.273,.226,1.01],[.614,.261,.217,1.01],[.676,.25,.208,1.02],[.731,.242,.195,1.025],[.783,.232,.181,1.027],[.849,.224,.174,1.022],[.899,.215,.163,1.008],[.934,.203,.152,.991],[.953,.193,.146,.963],[.969,.179,.136,.923]],[[.994,.17,.14,.98],[1.011,.191,.153,.925],[1.038,.205,.157,.842],[1.084,.208,.153,.761],[1.141,.207,.158,.71],[1.198,.211,.161,.66],[1.241,.218,.159,.607],[1.251,.218,.159,.602],[1.254,.218,.16,.599],[1.258,.217,.16,.597],[1.261,.215,.157,.593]]],m=36;for(const[v,u]of g.entries()){let b=t();for(const[x,[y,k,w,M]]of u.entries()){const E=v?u.length-x-1:x;for(let P=0;P<=m;P++){const O=2*P/m-1,C=O*M,I=Math.sin(C),S=Math.cos(C),V=Math.min(E,P,m-P),j=(.005*Math.sin(15*C+1.17*Math.cos(C*3+y*5)+y*4)+.002*Math.sin(28*C+y*6))*Math.min(1,Math.abs(y-.976)*6),z=(v?.018:-.024)*(C*C-.5)+j*.35+.003*Math.cos(C*9+4*y),L=V===0?-.004:V===1?.001:0,N=V<2?f:V===2?p:d;if(r((k+j)*I,y+z*Math.min(1,Math.abs(y-.978)*9),(w+j+L)*S,N,!0),x&&P){const D=b+P-1,G=D-m-1;s.push(G,G+1,D,D,G+1,D+1)}}b+=m+1}}for(const v of[-1,1]){const u=(b,x,y)=>[v*b,x,y];o(f,[[u(.107,1.236,.132),.012,.004],[u(.11,1.266,.135),.013,.005],[u(.103,1.308,.141),.013,.005],[u(.097,1.348,.138),.013,.005],[u(.095,1.394,.108),.013,.005],[u(.102,1.421,.045),.012,.005]],9),e(13212255,...u(.107,1.244,.142),.007,.007,.004,8)}}function c(h,d,f,p,g,m){const v=(x,y,k)=>[d*x,f+y,p+k],u=x=>[d*.232*(1-x)+m[0]*x,(f+1.088)*(1-x)+m[1]*x,(p+.204)*(1-x)+m[2]*x],b=[[v(.098,1.392,.003),.024,.05],[v(.126,1.397,.004),.032,.062],[v(.153,1.389,.005),.043,.068],[v(.174,1.379,.006),.055,.073],[v(.187,1.361,.01),.066,.077],[v(.193,1.339,.019),.073,.08],[v(.202,1.304,.036),.074,.08],[v(.209,1.269,.056),.068,.075],[v(.215,1.235,.076),.065,.07],[v(.218,1.201,.096),.062,.068],[v(.221,1.176,.112),.064,.07],[v(.224,1.161,.122),.06,.064],[v(.226,1.145,.134),.066,.067],[v(.228,1.128,.146),.061,.062],[v(.23,1.108,.166),.06,.065],[v(.23,1.095,.187),.061,.061],[v(.23,1.089,.21),.062,.061],[u(.112),.059,.062],[u(.17),.063,.062],[u(.218),.058,.057],[u(.254),.062,.066],[u(.31),.061,.063],[u(.348),.058,.056],[u(.39),.063,.059],[u(.455),.058,.056],[u(.506),.054,.056],[u(.54),.055,.054],[u(.565),.052,.05],[u(.64),.047],[u(.866),.039],[u(.968),.035]];if(g)for(const[x]of b){const y=Math.max(0,Math.min(1,(f+1.304-x[1])/.212,(p+.515-x[2])/.283));x[1]+=.061*y}if(o(h,b,20,5,!0),g)o(13546901,[[u(.56),.061],[u(.592),.063],[u(.64),.057],[u(.691),.059],[u(.732),.053],[u(.763),.055],[u(.824),.049],[u(.848),.045]],18,5,!0),o(11701869,[[u(.584),.064],[u(.603),.064],[u(.614),.061]],18,5,!0);else{o(4731431,[[u(.572),.056],[u(.592),.059],[u(.653),.055],[u(.844),.045],[u(.888),.047],[u(.908),.044],[u(.933),.038]],16);for(const x of[.603,.85]){const y=x<.75?.06:.048;o(8015922,[[u(x),y],[u(x+.013),y+.001],[u(x+.032),y],[u(x+.045),y-.003]],16);const[k,w,M]=u(x+.022);e(11373661,k+d*(y-.005),w+.006,M+.021,.004,.005,.005,6)}}}return{seam:o,cloak:i,bentSleeve:c,palm:a,purse:l,apron:n}}const vn=2168853;function gh(r,e,t,s){for(const a of[-1,1]){const l=(d,f,p)=>[a*d,f,r+p],n=(d,f,p,g=p,m=8)=>{const v=f.map(([u,b,x,y=p,k=g])=>[l(u,b,x),y,k]);s(d,v,m)};if(t(4665384,...l(.117,1.763,1.225),.014,.023,.032,14),t(vn,...l(.122,1.761,1.225),.012,.014,.022,14),n(2497818,[[.122,1.758,1.197,.001],[.126,1.768,1.205],[.129,1.775,1.218],[.128,1.775,1.23],[.123,1.768,1.241],[.116,1.76,1.251,.002]],.0035),n(4797997,[[.126,1.76,1.204,.001],[.129,1.752,1.214],[.126,1.749,1.226],[.119,1.752,1.24],[.114,1.756,1.246,.001]],.003),t(3153691,...l(.065,1.539,1.393),.007,.013,.024,12),n(4336932,[[.065,1.534,1.37,.0015],[.069,1.546,1.383],[.069,1.55,1.396],[.065,1.548,1.409],[.057,1.538,1.417,.002]],.004),n(3021847,[[.055,1.477,1.364,.001],[.063,1.49,1.37],[.069,1.503,1.384],[.068,1.513,1.4],[.063,1.514,1.416,.001]],.0025),!e)continue;const c=[[0,1.917,1.074],[.056,1.906,1.077],[.078,1.872,1.083],[.09,1.85,1.086],[.1,1.816,1.095],[.106,1.78,1.108],[.116,1.73,1.144],[.124,1.69,1.176],[.117,1.65,1.214],[.098,1.602,1.256],[.076,1.55,1.304],[.073,1.526,1.326]];n(4665637,c,.005,.013,10),n(7885623,c.slice(3).map(([d,f,p])=>[d+.0045,f+.004,p+.006]),.0016),n(4665637,[[.098,1.831,1.092],[.106,1.825,1.124],[.116,1.824,1.164],[.115,1.827,1.2],[.097,1.835,1.228],[.081,1.84,1.248],[.06,1.841,1.265],[.034,1.84,1.278],[0,1.837,1.281]],.006,.014,12),n(4665637,[[.119,1.659,1.201],[.088,1.61,1.282],[.077,1.596,1.313],[.066,1.6,1.36],[.055,1.604,1.39],[.033,1.605,1.408],[0,1.606,1.416]],.005,.014,10),n(4665637,[[.096,1.835,1.093],[.096,1.77,1.034],[.103,1.706,1.013],[.085,1.652,1.013],[.066,1.597,1.054],[.048,1.564,1.086],[0,1.556,1.096]],.0045,.011);for(const[d,f,p]of[[.106,1.831,1.096],[.13,1.697,1.17],[.118,1.656,1.212]])t(11635282,...l(d,f,p),.006,.009,.009,9),t(6834735,...l(d+.005,f,p),.002,.004,.004,7);const h=Array.from({length:19},(d,f)=>{const p=f*Math.PI/9;return[.077,1.517+.024*Math.cos(p),1.324+.024*Math.sin(p)]});n(10058062,h,.0043),n(4665637,[[.077,1.527,1.31],[.084,1.519,1.299],[.09,1.512,1.291],[.097,1.509,1.306],[.091,1.513,1.315],[.082,1.518,1.313]],.005,.009)}}function vh(r,e,t,s){const o=[[0,1.485,-.484,.286,0],[.094,1.48,-.477,.282,-.014],[.159,1.45,-.465,.276,-.015],[.218,1.409,-.456,.27,-.024],[.249,1.365,-.45,.26,-.035],[.279,1.313,-.438,.253,-.046],[.293,1.251,-.42,.243,-.049],[.296,1.187,-.405,.233,-.026],[.305,1.119,-.387,.215,-.025],[.306,1.079,-.373,.207,-.026],[.306,1.07,-.369,.201,-.027],[.305,1.062,-.365,.195,-.028],[.304,1.04,-.357,.188,-.028],[.302,1.035,-.35,.18,-.023],[.299,1.031,-.342,.169,-.019]];for(const a of[-1,1]){const n=e();for(let h=0;h<o.length;h++){const[d,f,p,g,m]=o[h],v=n+h*17;for(let u=0;u<=16;u++){const b=u/16,x=Math.sin(Math.PI*b),y=Math.min(1,h*.5)*Math.max(0,1-Math.abs(h-4)*.28),k=d+b*b*m+.031*y*Math.pow(1-b,1.8),w=f+.041*b-.04*Math.min(1,h/6)*x,M=h===10||h===13||u===1||u===15?11701328:h>=9||u<=1||u>=15?4468e3:3556427;if(r(a*k,w,p+(g-p)*b,M),h&&u){const E=v+u-1,P=E-16-1;a>0?t.push(P,P+1,E,E,P+1,E+1):t.push(P,E,P+1,P+1,E,E+1)}}}const c=(h,d,f)=>{s(f,h.map(([p,g,m])=>[[a*p,g,m],d,.013]),10,0,!1,[0,0,1])};c([[.115,1.463,.086],[.248,1.398,.083],[.29,1.308,.083],[.301,1.227,.083],[.309,1.12,.082],[.308,1.048,.081],[.28,.947,.08],[.226,.88,.078],[.154,.834,.078],[0,.806,.078]],.039,4270364),c([[.162,1.5,-.108],[.241,1.449,-.07],[.298,1.368,-.036],[.322,1.279,-.017],[.311,1.189,.024],[.282,1.068,.074],[.27,.999,.137],[.28,.973,.217],[.334,.958,.242],[.353,.953,.244]],.02,7161904)}const i=(a,l,n)=>{const c=[];for(let h=-9;h<=9;h++){const d=h/9,f=d*d;c.push([[d*.25,l-.139*f,a*(1-.39*f)],.027+.009*f,.041])}s(n,c,12,0,!1,[0,0,1])};i(-.324,1.571,5255201),i(.231,1.557,6042916)}const Tt=13211506,St=3745567,Me=4797222,Je=8410415,Se=3751234,Oo=14930866,$e=10137016,ta=7489320,bh=2370356,Ts={citadel:1579549,guard:bh,soldier:4675943,rider:6708553,artisan:9529419,porter:7628374,matron:8476745,clerk:4543585,merchant:11037763,potter:9659465,farmer:9205836,customer:6980214,child:11702375,citizen:9798507};function xh(r,e,t){const s=r==="wain";s&&(r="cart");const o=[],i=[],a=[],l=[];let n=[0,0,0],c=0;const h=(z,L=0,N=0,D=0)=>{c=z,n=[L,N,D]},d=new Ce;function f(z,L,N,D,G=!1){d.setHex(D),o.push(z,L,N),i.push(d.r,d.g,d.b,G?1:D===Tt||D===fn?2:D===St?3:D===$e?4:D===Se?5:D===vn?8:D===Me?9:0),a.push(...n,c)}const p=[];function g(z,L,N,D=!1){const G=t.get(z),H=G.getAttribute("position"),W=G.getAttribute("color"),te=o.length/3,J=D?ch(G,z):void 0;p.push({at:te,normal:G.getAttribute("normal")});for(let ee=0;ee<H.count;ee++){const fe=H.getX(ee),ie=H.getY(ee),Y=H.getZ(ee),$=J?.[ee];$?h($.side?6*$.side:8,$.x,$.y,N+$.z):D&&h(0);const pe=$?$.ground*(1-Z.smoothstep(ie/$.y,.2,.8)):0;if(d.setRGB(W.getX(ee),W.getY(ee),W.getZ(ee)).convertSRGBToLinear(),r==="child"){const be=Z.smoothstep(ie,1.605,1.751);o.push(fe*(1-.38*be),ie-.058*be,Y*(1-.35*be))}else o.push(fe,ie+L-pe,Y+N);i.push(d.r,d.g,d.b,D?7:z==="clean"?6:z==="bearded"?6.125:6.25),a.push(...n,c)}for(let ee=0;ee<G.index.count;ee++)l.push(te+G.index.getX(ee))}function m(z,L,N=8,D=!1,G=0){const H=o.length/3;for(let W=0;W<L.length;W++){const[te,J,ee,fe=0,ie=0]=L[W];for(let Y=0;Y<N;Y++){const $=Math.PI*2*Y/N,pe=G*$+te*.69+.54*Math.sin(3*$+te*.82),be=G?(.073*Math.cos(pe)+.018*Math.sin(2*pe))*(1.1-.51*W/L.length):0;if(f(ie+J*(1+be)*Math.cos($),te+be*.072,fe+ee*(1+be)*Math.sin($),z,D),W>0){const ge=H+(W-1)*N+Y,T=H+(W-1)*N+(Y+1)%N;l.push(ge,ge+N,T,T,ge+N,T+N)}}}for(const W of[!1,!0]){const te=L[W?L.length-1:0],J=W?H+(L.length-1)*N:H,ee=o.length/3;f(te[4]??0,te[0],te[3]??0,z,D);for(let fe=0;fe<N;fe++){const ie=3*(J+fe);f(o[ie],o[ie+1],o[ie+2],z,D);const Y=ee+fe+1,$=ee+(fe+1)%N+1;W?l.push(ee,$,Y):l.push(ee,Y,$)}}}function v(z,L,N,D,G,H,W,te=8){m(z,[[-1,.24],[-.55,.86],[.1,1],[.64,.8],[1,.22]].map(([J,ee])=>[N+J*H,G*ee,W*ee,D,L]),te)}function u(z,L,N,D,G=D,H=6,W=!1){const te=new F().fromArray(N).sub(new F().fromArray(L)).normalize(),J=new F(0,1,0);Math.abs(te.y)>.96&&J.set(1,0,0),J.cross(te).normalize();const ee=new F().crossVectors(te,J),fe=o.length/3;for(let ie=0;ie<H;ie++){const Y=2*Math.PI*ie/H,$=J.clone().multiplyScalar(Math.cos(Y)).addScaledVector(ee,Math.sin(Y));for(const ge of[L,N]){const T=ge===L?D:G;f(ge[0]+T*$.x,ge[1]+T*$.y,ge[2]+T*$.z,z,W)}const pe=fe+ie*2,be=fe+(ie+1)%H*2;l.push(pe,be,pe+1,be,be+1,pe+1),ie>0&&ie<H-1&&l.push(fe,be,pe,fe+1,pe+1,be+1)}}const b=hh(f,()=>o.length/3,l),{cloak:x,seam:y,bentSleeve:k,palm:w,purse:M,apron:E}=mh(f,v,()=>o.length/3,l);function P(z){const L=a.length,N=o.length,D=Ts[r]??Ts.farmer,G=r==="citadel",H=G||r==="guard"||r==="soldier",W=r==="matron"||r==="customer",te=r==="child",J=H?.194:W?.162:te?.165:r==="clerk"?.171:["porter","farmer","potter"].includes(r)?.19:.181,ee=r==="potter"||r==="merchant"||W,fe=H||r==="customer"||r==="porter"||r==="clerk",ie=fe||W||r==="artisan",Y=r==="farmer"||r==="cart",$=r==="merchant"||r==="citizen",pe=$||te||r==="customer"||Y||H,be=G?1.918:1.82,ge=H?.514:ee?.17:r==="clerk"?.239:r==="porter"?.531:r==="artisan"?.577:te?.603:.64,[T,A]=z??[0,0];if(h(z?0:7,0,z?0:Pe.hip),e&&!z){const B=ge<.4?[[ge,.274,.232,-.025],[ge+.063,.27,.223,-.022],[.391,.259,.219,-.016],[.462,.249,.213,-.014],[.544,.245,.2,-.009],[.676,.224,.18,-.008]]:[[ge,.225,.178,A+.009],[ge+.048,.224,.175,A+.009]];if(m(D,[...B,[.783,.211,.16,A],[.899,.196,.143,A],[.984,.158,.118,A]],44,!H,11),H)for(const re of[ge+.012,ge+.037])m(9275510,[[re,.229,.181,A+.009],[re+.006,.228,.18,A+.009]],44,!1,11);m(D,[[.967,.156,.118],[1.002,.16,.12],[1.024,.185,.134],[1.044,.19,.137],[1.073,.176,.129],[1.112,.181,.132],[1.19,.194,.139,.003],[1.27,.212,.14,.003],[1.339,.225,.126],[1.382,.201,.106],[1.416,.149,.092],[1.451,.089,.073]],32,!H,H?0:8)}else if(e){m(D,[[T+.716,.252,.206,A-.033],[T+.762,.236,.191,A-.02],[T+.811,.207,.151,A],[T+.868,.219,.157,A-.013],[T+.924,.185,.14,A],[T+.977,.158,.118,A],[T+1.013,.184,.144,A],[T+1.083,.183,.132,A],[T+1.227,.196,.144,A+.006],[T+1.329,.224,.13,A+.022],[T+1.358,.221,.117,A],[T+1.416,.169,.093,A],[T+1.448,.097,.096,A]],29,!0,8);const U=r==="rider"?3753803:12296827;m(U,[[T+1.322,.241,.136,A+.004],[T+1.341,.251,.148,A+.004],[T+1.354,.246,.151,A],[T+1.392,.213,.15,A],[T+1.42,.17,.14,A],[T+1.431,.136,.131,A],[T+1.446,.111,.123,A],[T+1.463,.1,.115,A+.004],[T+1.472,.081,.101,A+.01]],40,!0,8),m(U,[[T+1.397,.154,.114,A+.009],[T+1.421,.151,.141,A+.008],[T+1.434,.139,.143,A+.007],[T+1.449,.115,.127,A+.006],[T+1.464,.103,.12,A+.006],[T+1.473,.083,.107,A+.008]],36,!0,5),r==="rider"&&(x(3620938,!0,T,A,!0),m(4214097,[[T+1.21,.074,.066,A-.194],[T+1.243,.132,.096,A-.189],[T+1.316,.187,.107,A-.15],[T+1.383,.181,.111,A-.12],[T+1.406,.15,.099,A-.095],[T+1.434,.131,.102,A-.078],[T+1.451,.109,.105,A-.033]],36,!0,8));for(const B of[-1,1]){u(Me,[B*.044,T+1.014,A+.149],[B*.031,T+1.323,A+.157],.009);for(const re of[1.048,1.114,1.181,1.248,1.315])v(12362357,B*.036,T+re,A+.162,.009,.011,.009)}v(8610612,0,T+1.35,A+.158,.034,.034,.008,16),v(13741418,0,T+1.35,A+.164,.031,.031,.006,16),v(4798761,0,T+1.35,A+.167,.024,.024,.005,16),v(12095048,0,T+1.35,A+.17,.017,.017,.006,12);for(let B=0;B<8;B++){const re=B*Math.PI/4;v(14336907,.024*Math.sin(re),T+1.35+.024*Math.cos(re),A+.17,.003,.003,.003,6)}}else m(D,[[z?T+.71:ge,ge<.4?.27:.229,ge<.4?.24:.196,A],[T+.81,.219,.18,A],[T+.979,.178,.147,A],[T+1.24,.207,.149,A+.006],[T+1.356,.224,.13,A],[T+1.445,.1,.09,A]],6,!H);if(fe&&(h(11,0,T+1.395,A),x(H?2106412:r==="clerk"?5068389:6179130,!H,T,A,!1,!e),h(7,0,Pe.hip)),e){m(Me,[[T+.949,.19,.15,A],[T+.958,.19,.153,A],[T+.994,.184,.15,A],[T+1.001,.183,.145,A]],24);for(const U of[-1,1]){for(let B=0;B<3;B++)v(12096869,U*(.073+B*.035),T+.977,A+.143-B*.025,.006,.006,.005,5);m(Me,[[T+.93,.022,.015,A+.129,U*.099],[T+1.013,.019,.014,A+.12,U*.099]],7)}if(v(11898958,0,T+.975,A+.154,.038,.033,.009,12),v(Se,0,T+.975,A+.161,.03,.022,.006,12),v(12821106,0,T+.975,A+.166,.013,.014,.006,8),!z&&!te&&!H&&!ee&&M(Me),(r==="potter"||r==="merchant")&&E(r==="potter"),H){m(Se,[[T+1.334,.203,.141,A],[T+1.379,.224,.134,A],[T+1.45,.095,.099,A]],18),m($e,[[T+1.36,.198,.144,A],[T+1.374,.202,.145,A],[T+1.414,.16,.128,A],[T+1.456,.098,.098,A],[T+1.472,.096,.099,A]],20),m(Se,[[T+1.432,.14,.117,A],[T+1.439,.13,.115,A]],20);for(const U of[-1,1])v(Se,U*.156,T+1.356,A+.102,.03,.029,.019,10),v($e,U*.156,T+1.356,A+.115,.021,.021,.011,10)}if(!z&&!H){if(b.collar(r,ie),["citizen","farmer","child"].includes(r))for(const ae of[-1,1]){u(6570283,[ae*.008,1.164,.145],[ae*.027,1.304,.138],.007,.009,6),u(12823158,[ae*.013,1.17,.15],[ae*.033,1.301,.144],.0017,.0032,6);for(let Q=0;Q<4;Q++)u(Me,[ae*(.009+Q*.004),1.179+Q*.029,.152],[-ae*(.016+Q*.004),1.201+Q*.029,.152],.0027,.0025,5)}const U=ge<.4,B=U?.278:.229,re=U?.236:.182;for(const[ae,Q]of[[.012,.006],[.027,.018]])m(r==="clerk"?9990978:5391668,[[ge+ae,B,re,U?-.025:.009],[ge+ae+Q,B-.001,re-.002,U?-.025:.009]],44,!0,11);["artisan","porter","matron"].includes(r)&&(v(12033129,-.112,1.365,.192,.022,.022,.009,12),v(3757652,-.112,1.365,.198,.014,.014,.007,12)),r==="porter"&&m(7492156,[[1.232,.057,.046,-.186],[1.287,.127,.089,-.171],[1.367,.154,.12,-.147],[1.426,.129,.114,-.115],[1.465,.094,.088,-.079]],32,!0,7)}if(G){let U=function(ae,Q){const ve=.137+.018*(Q-1.054)/.282;return[ae,T+Q,A+ve*Math.sqrt(1-ae*ae/.043)+.004]};const re=(ae,Q,ve,Te,X=.0039)=>{u(15790047,U(ae,Q),U(ve,Te),X,X*.71,5)};re(0,1.048,0,1.23,.0082),re(0,1.2,0,1.261);for(const ae of[-1,1]){for(let Q=0;Q<3;Q++){re(0,1.141+Q*.034,ae*(.087-.017*Q),1.177+Q*.038,.0051),re(ae*(.039-.008*Q),1.16+Q*.034,ae*(.048-.011*Q),1.213+Q*.028,.0038),re(0,1.073,ae*(.018+Q*.019),1.038+Q*.006,.0042);for(let ve=0;ve<3;ve++){const Te=ae*(.086-.017*Q-.018*ve);v(15790047,...U(Te,1.184+Q*.037+.015*ve),.006,.006,.005,4)}}re(-.033,1.275,.033,1.275),re(ae*.028,1.276,ae*.034,1.302),re(ae*.03,1.28,0,1.296),re(0,1.275,0,1.305,.004)}for(let ae=-3;ae<=3;ae++){const Q=.116*Math.sin(ae*.412),ve=1.25+.076*Math.cos(ae*.412);for(let Te=0;Te<4;Te++){const X=.011*Math.cos(Te*.7854),K=.011*Math.sin(Te*.7854);re(Q-X,ve-K,Q+X,ve+K,.0029)}}}}if(jr(o,N,J,T,A),h(3,0,T+Pe.neck,A),e&&t){const U=W||te?"braided":["merchant","farmer","artisan","potter","guard","cart"].includes(r)?"bearded":"clean";m(Tt,[[T+1.391,.079,.077,A],[T+1.445,.064,.066,A+.002],[T+1.481,.054,.058,A+.009],[T+1.52,.045,.046,A+.019]],16),g(U,T,A)}else if(e){m(Tt,[[T+1.39,.067,.068,A],[T+1.477,.054,.06,A+.012],[T+1.493,.052,.056,A+.066],[T+1.528,.07,.086,A+.039],[T+1.568,.079,.095,A+.033],[T+1.61,.083,.096,A+.027],[T+1.652,.083,.098,A+.017],[T+1.701,.068,.074,A+.012]],16);const U=pe?[[T+1.662,.086,.102,A-.006],[T+1.7,.062,.074,A-.011]]:[[T+1.658,.094,.113,A+.012],[T+1.696,.084,.103,A+.011],[T+1.726,.059,.071,A+.006],[T+1.741,.021,.029,A+.006]];m(St,[[T+1.541,.048,.045,A-.037],[T+1.593,.086,.061,A-.025],[T+1.626,.092,.084,A-.008],...U],16),m(Tt,[[T+1.568,.016,.019,A+.124],[T+1.581,.014,.022,A+.125],[T+1.63,.008,.013,A+.114]],7);for(const B of[-1,1])v(Tt,B*.083,T+1.59,A,.014,.029,.017,7),v(St,B*.034,T+1.61,A+.114,.011,.004,.004,7),u(St,[B*.017,T+1.628,A+.118],[B*.058,T+1.626,A+.092],.004,.003,5);v(9723208,0,T+1.54,A+.126,.02,.004,.005,8)}else{m(Tt,[[T+1.391,.065,.069,A],[T+1.493,.062,.076,A+.035],[T+1.565,.091,.119,A+.029],[T+1.657,.081,.098,A+.012]],6);const U=H?$e:Y?13675881:r==="customer"?Oo:r==="merchant"?9846578:te?8672065:$?8677197:St;m(U,[[T+1.563,.074,.073,A-.036],[T+1.643,H?.134:pe?.11:.099,H?.163:.135,A],[T+1.708,H?.115:.098,.119,A],[T+(H?be:pe?1.767:1.741),H?.016:.044,.048,A]],6,$||te),Y&&m(U,[[T+1.65,.226,.255,A],[T+1.67,.118,.137,A]],8)}if(e)if(H){const U=[[T+1.641,.124,.143,A],[T+1.711,.117,.13,A],[T+1.766,.098,.106,A],[T+(be+1.77)*.5,.058,.067,A-.007],[T+be,.012,.017,A-.023]];m($e,U,24);for(let B=0;B<8;B++){const re=B*Math.PI/4,ae=U.map(([Q,ve,Te,X])=>[Math.sin(re)*ve,Q,X+Math.cos(re)*Te]);for(let Q=1;Q<ae.length;Q++)u(B%2?Se:$e,ae[Q-1],ae[Q],B%2?.0023:.0052,B%2?.0025:.004,6)}m(Se,[[T+1.641,.134,.148,A],[T+1.67,.132,.148,A]],16),m($e,[[T+1.668,.135,.15,A],[T+1.68,.133,.15,A]],16);for(const B of[-1,1]){m($e,[[T+1.48,.013,.016,A+.071,B*.072],[T+1.53,.022,.057,A+.054,B*.089],[T+1.606,.018,.067,A+.037,B*.104],[T+1.665,.02,.076,A+.023,B*.109]],9);for(let re=0;re<6;re++){const ae=B*(re+.42)*.38;v($e,.133*Math.sin(ae),T+1.656,A+.148*Math.cos(ae),.005,.005,.005,6)}G&&(v($e,B*.127,T+1.678,A+.007,.028,.049,.053,9),dh(B,T,A,(...re)=>{f(...re),i[i.length-1]=10},()=>o.length/3,l))}}else Y?b.harvest(T,A):r==="customer"?b.veil(T,A):te?b.bonnet():$&&b.wool(T,A,r==="merchant");for(const U of[-1,1]){const B=(z?.102:te?.078:.087)*U;if(h(z?0:U*1,B,Pe.hip,0),z)if(e&&r==="rider"){const X=(se,le,q)=>[U*se,T+le,A+q];y(5129527,[[X(.126,.854,.005),.126,.115],[X(.19,.806,.051),.122,.11],[X(.232,.763,.087),.111,.11],[X(.269,.721,.129),.104,.107],[X(.293,.685,.162),.102,.106],[X(.313,.645,.197),.096,.102],[X(.331,.598,.237),.088,.1],[X(.339,.568,.254),.083,.092],[X(.342,.549,.263),.085,.094],[X(.346,.521,.268),.079,.086],[X(.347,.495,.268),.078,.079],[X(.346,.47,.263),.073,.075],[X(.345,.447,.26),.071,.073],[X(.345,.42,.244),.064,.066]],18,4,!0);const K=[[.074,.06,.066,.15],[.139,.065,.072,.157],[.154,.07,.077,.161],[.164,.065,.074,.163],[.181,.068,.076,.166],[.201,.065,.075,.17],[.283,.075,.084,.185],[.369,.079,.09,.215],[.414,.079,.088,.239],[.443,.083,.091,.245],[.463,.083,.093,.252],[.472,.075,.081,.252]].map(([se,le,q,oe])=>[T+se,le,q,A+oe,.347*U]);m(Me,K,16),m(3023132,[[T+.399,.081,.091,A+.229,U*.347],[T+.451,.088,.097,A+.246,U*.347],[T+.457,.086,.096,A+.247,U*.347]],16);for(const[se,le,q]of[[.195,.069,.17],[.409,.085,.231],[.443,.089,.246]])m(7096366,[[T+se,le,le+.01,A+q,U*.347],[T+se+.011,le+.002,le+.012,A+q+.004,U*.347]],16),v(9663050,...X(.347+le,se+.006,q+.014),.004,.007,.007,7);m(2563609,[[T+.034,.068,.139,A+.209,U*.347],[T+.052,.071,.146,A+.212,U*.347]],14),m(Me,[[T+.051,.069,.145,A+.212,U*.347],[T+.083,.066,.143,A+.216,U*.347],[T+.113,.064,.111,A+.187,U*.347],[T+.148,.058,.076,A+.152,U*.347]],16);for(const se of[-1,1])y(Se,[[X(.352,.223,.3),.009],[X(.348+se*.053,.201,.295),.009],[X(.348+se*.076,.148,.285),.009],[X(.348+se*.083,.093,.267),.009],[X(.348+se*.084,.038,.245),.009],[X(.348+se*.068,.026,.245),.009]],8,0,!1,[0,0,1]);u(Se,X(.274,.026,.245),X(.422,.026,.245),.012,.012,9),v(6505519,...X(.352,.223,.3),.021,.021,.022,9)}else{const X=U*(r==="rider"?.353:.16),K=[X,T+.5,A+.265];if(u(5259830,[B,T+.83,A],K,.112,.074,e?12:5),u(Me,[X,T+.52,A+.265],[X,T+.116,A+.156],.092,.061,e?12:5),e){v(5852219,...K,.081,.093,.087),v(Me,X,T+.099,A+.227,.073,.072,.151);for(const se of[.42,.46])u(6833194,[X,T+se,A+.245],[X,T+se+.035,A+.254],.096,.101,12)}}else{const X=Pe.knee;if(ge>.4&&m(4603962,e?[[.32,.058,.066,-.006,B],[.397,.062,.07,0,B],[X-.038,.054,.062,.006,B],[X,.057,.066,.012,B],[X+.036,.061,.071,.011,B],[Math.max(ge+.021,X+.074),.068,.078,.006,B],[ge+.094,.05,.05,0,B]]:[[.36,.047,.054,0,B],[X,.057,.068,.012,B],[ge+.035,.068,.078,.006,B],[ge+.094,.05,.05,0,B]],e?12:5),e){m(Me,[[.056,.05,.067,0,B],[.119,.05,.066,-.005,B],[.152,.046,.061,-.008,B],[.183,.052,.065,-.009,B],[.207,.048,.064,-.01,B],[.263,.059,.071,-.014,B],[.322,.067,.077,-.011,B],[.363,.065,.074,-.005,B],[.393,.066,.073,0,B]],12);for(const K of[.154,.19,.353,.38]){const se=K>.3?.069:.054,le=K>.3?-.003:-.009;m(K<.3?3811357:Me,[[K,se,se+.011,le,B],[K+.014,se+.001,se+.012,le,B]],12)}m(2169880,[[0,.052,.129,.054,B],[.009,.057,.137,.054,B],[.017,.057,.137,.054,B]],18),m(7884848,[[.016,.058,.138,.054,B],[.022,.058,.138,.054,B],[.025,.055,.135,.054,B]],18),m(Me,[[.021,.054,.134,.054,B],[.042,.055,.132,.054,B],[.057,.052,.121,.046,B],[.067,.05,.105,.034,B],[.079,.049,.089,.018,B],[.098,.05,.075,.004,B],[.119,.048,.067,0,B],[.132,.047,.061,-.004,B]],18)}else m(Me,[[0,.056,.136,.054,B],[.063,.055,.121,.048,B],[.141,.047,.066,-.007,B],[.393,.068,.075,0,B]],6)}const re=[U*J,T+Pe.shoulder,A];h(z?0:U*(ee?9:2),...re);const ae=!!z||r==="potter",Q=ae?[U*.232,T+1.088,A+.204]:[U*(J+.034),T+Pe.elbow,A+Pe.elbowZ],ve=J+(W?.057:.046),Te=z?[U*.135,T+1.053,A+.503]:r==="potter"?[U*.143,1.247,.508]:[U*ve,Pe.wrist,Pe.wristZ];if(!e&&!ae){h(U*10,...re),m(D,[[Te[1],.037,.041,Te[2],Te[0]],[Q[1],.057,.063,Q[2],Q[0]],[1.315,.072,.077,0,U*(J+.01)],[1.393,.043,.057,0,U*(J-.028)]],5,!H);const[X,K,se]=Te;u(H?Me:Tt,[X,K+.009,se],[X,K-.148,se+.01],.03,.021,4)}else if(e&&ae)k(D,U,T,A,r==="potter",Te);else if(e&&!H){h(U*10,...re);const X=J/.181,K=(le,q,oe,de,Ae)=>{const Ee=ie?.024*Z.smoothstep(le,1.281,1.393):0;return[le-Ee,q*X,oe*X,de,U*Ae]},se=[K(.846,.039,.043,.019,ve),K(.875,.044,.047,.014,ve),K(.893,.05,.052,.01,ve),K(.904,.047,.051,.008,ve),K(.945,.054,.058,0,ve-.002),K(.963,.052,.057,-.004,ve-.003),K(1.002,.061,.065,-.011,J+.039),K(1.034,.062,.066,-.017,J+.037),K(1.059,.057,.061,-.022,J+.035),K(Pe.elbow,.059,.064,Pe.elbowZ,J+.034),K(1.098,.056,.06,-.022,J+.033),K(1.129,.061,.066,-.02,J+.032),K(1.174,.061,.067,-.017,J+.026),K(1.232,.064,.071,-.012,J+.017),K(1.283,.066,.074,-.007,J+.009),K(1.328,.066,.075,-.003,J),K(1.364,.06,.068,0,J-.011),K(1.388,.051,.058,0,J-.023),K(1.404,.031,.044,0,J-.052)];m(D,se,20,!0,5),m(7493957,[K(.839,.042,.046,.02,ve),K(.851,.044,.048,.018,ve),K(.879,.049,.053,.013,ve)],20,!0,5),m(Oo,[K(.824,.035,.039,.023,ve),K(.858,.039,.043,.017,ve)],16,!0,5)}else{if(u(D,re,Q,.069,.056,e?12:5,!H),e){const X=[Q[0]-.009*U,Q[1]+.081,Q[2]+.006];u(D,X,Q,.066,.059,11),u(Se,X,[X[0]+U*.002,X[1]-.014,X[2]-.001],.068,.068,12)}ae||h(U*10,...re),u(H?Se:D,Q,Te,.057,.037,e?10:5,!H)}if(e&&H){const X=K=>[Q[0]+K*(Te[0]-Q[0]),Q[1]+K*(Te[1]-Q[1]),Q[2]+K*(Te[2]-Q[2])];u($e,X(.052),X(.82),.063,.043,14);for(const K of[.06,.163,.703,.81]){const se=.067-.026*K;u(K===.06||K===.81?Se:$e,X(K),X(K+.036),se,se,14)}v(Se,...Q,.064,.067,.063,10)}if(e){const X=H||r==="rider"?Me:Tt;if(z){const[K,se,le]=Te;v(X,K+U*.003,se,le-.006,.037,.048,.048,12);for(let q=0;q<4;q++){const oe=se+.024-q*.02,de=le+.024-.002*q*q,Ae=.0113-46e-5*q;y(X,[[[K+U*.026,oe,de-.019],Ae+.004],[[K+U*.017,oe,de+.01],Ae+.002],[[K,oe-.002,de+.02],Ae+.001],[[K-U*.019,oe-.004,de+.018],Ae],[[K-U*.031,oe-.007,de+.009],Ae],[[K-U*.026,oe-.007,de-.002],Ae*.7]],8,0,!1,[0,1,0])}y(X,[[[K-U*.017,se+.025,le-.024],.021],[[K-U*.031,se+.031,le-.006],.018],[[K-U*.034,se+.028,le+.017],.015],[[K-U*.019,se+.018,le+.032],.013],[[K-U*.012,se+.014,le+.034],.008]],10,0,!1,[0,1,0]),r==="rider"&&(h(16),y(Me,[[[K,se+.02,le+.01],.005,.011],[[K,se-.049,le+.016],.005,.011],[[U*.146,1.686,.511],.005,.011],[[U*.169,1.642,.653],.005,.011],[[U*.181,1.571,.878],.005,.011],[[U*.154,1.524,1.08],.005,.011],[[U*.093,1.511,1.302],.005,.011]]))}else r==="potter"?ph(y,X,U):w(X,U,Te);if(h(z?0:U*(ee?9:2),...re),H){m(Se,[[1.224,.072,.082,-.011,U*.215],[1.321,.074,.083,-.002,U*.198],[1.38,.054,.06,0,U*.171]],14);for(let K=0;K<3;K++){const se=1.234+.041*K,le=U*(.214-.009*K),q=-.01+.004*K;m($e,[[se,.082,.092,q,le],[se+.011,.083,.094,q,le],[se+.051,.077,.088,q,le],[se+.083,.055,.067,q,le-U*.01],[se+.091,.029,.035,q,le-U*.022]],14),v(9928278,le+U*.035,se+.018,q+.081,.006,.007,.007,5)}}}}if(z)for(let U=L+3;U<a.length;U+=4)a[U]===0&&(a[U]=r==="rider"?12:14),a[U]===3&&(a[U]=r==="rider"?13:15)}function O(z,L){const N=["horse","rider","cart"].includes(r);if(h(0),e&&t){if(g(N?"horse":r==="dog"?"dog":r==="goat"?"goat":"cow",0,z,!0),h(0),N&&gh(z,r!=="horse",v,y),N&&r!=="horse")if(r==="rider")vh(f,()=>o.length/3,l,y),m(5846565,[[1.354,.25,.338,z-.051],[1.427,.282,.366,z-.061],[1.487,.255,.371,z-.055],[1.518,.213,.329,z-.052],[1.533,.183,.294,z-.061]],32);else for(const D of[-1,1])u(Me,[D*.29,1.17,z+.19],[D*.164,1.503,z+.19],.026);return}if(m(L,[[.78,.16,.55,z],[.88,.275,.722,z],[1.17,.351,.886,z],[1.435,.265,.796,z],[1.51,.13,.69,z]],e?12:6,!0),e)for(const D of[-1,1])v(L,0,1.147,z+D*.563,.329,.386,.371);if(N)u(L,[0,1.19,z+.52],[0,1.775,z+.966],.322,.17,e?10:5,!0),u(L,[0,1.775,z+.956],[0,1.49,z+1.369],.17,.095,e?9:5,!0),u(St,[0,1.46,z+.461],[0,1.928,z+.907],.108,.064,6);else{const D=r==="dog",G=r==="cow",H=G?1.32:1.67;if(u(L,[0,1.23,z+.52],[0,H,z+.916],.298,.211,e?9:5,!0),m(L,[[H-.25,.145,.18,z+1.07],[H,.223,.252,z+1.005],[H+.158,.173,.19,z+.935]],e?9:5,!0),u(D?St:11371621,[0,H-.123,z+1.15],[0,H-.17,z+1.37],.149,.104,7),e)for(const W of[-1,1])v(Se,.147*W,H+.015,z+1.174,.024,.024,.025,6),u(L,[W*.113,H+.092,z+.934],[W*.28,H+(D?-.121:.18),z+.884],.09,.035),D||u(Oo,[W*.11,H+.117,z+.907],[W*(G?.361:.16),H+(G?.25:.45),z+.79],.067,.006)}if(h(8,0,1.321,z-.79),u(St,[0,1.346,z-.796],[0,r==="dog"?1.615:.49,z-(r==="dog"?1.55:1.11)],.099,.039,6),h(0),e&&N){if(v(4667183,0,1.494,z+1.365,.116,.094,.129),r!=="horse"){v(7815985,0,1.5,z-.01,.39,.111,.434);for(const D of[-1,1])u(Me,[D*.125,1.811,z+1.025],[D*.109,1.528,z+1.322],.019),u(Me,[D*.119,1.535,z+1.322],[D*.205,1.576,z+.326],.012)}for(const D of[-1,1])u(L,[.09*D,1.85,z+.963],[D*.116,2.035,z+.956],.053,.009),v(Se,.14*D,1.747,z+1.08,.023,.024,.024,6)}for(const D of[-1,1])for(const G of[-1,1]){const H=D*.209,W=z+G*.589;h(G*D*6,H,.989,W),m(L,[[.075,.045,.054,W,H],[.196,.051,.056,W-.034,H],[.533,.076,.082,W+G*.081,H],[.831,.108,.103,W,H],[1.15,.151,.16,W,H]],e?7:4,!0),m(Se,[[0,.082,.103,W+.026,H],[.12,.065,.067,W,H]],e?7:4)}}function C(){const z=e?24:8,L=e?18:6,N=(D,G)=>{const H=Math.PI*D,W=Math.sin(H),te=Math.sin(G*3*Math.PI)**2,J=.027*Math.sin(16*H+2*G)*te;return[Math.cos(H)*(.868+.035*te+J),1.282+W*(1.443-.086*te+J)-.029*G,-2.916+G*1.889+.026*Math.sin(H*11+1.6*G)*W]};for(const D of[!1,!0]){const G=o.length/3;for(let H=0;H<=L;H++)for(let W=0;W<=z;W++){const te=G+H*(z+1)+W,J=te+z+1;f(...N(W/z,H/L),D?6902587:H===0||H===L?11573624:Oo,!0),H<L&&W<z&&(D?l.push(te,J,te+1,J,J+1,te+1):l.push(te,te+1,J,J,te+1,J+1))}}if(e)for(let D=0;D<=3;D++){for(let G=0;G<z;G++)u(D===0||D===3?Je:Me,N(G/z,D/3),N((G+1)/z,D/3),.028,.027,5);for(const G of[-1,1]){const H=-2.915+D*.63;u(Me,[.89*G,1.306,H],[.848*G,.839,H-.133],.021),u(Je,[.804*G,.716,H],[.804*G,1.363,H],.058,.061,5),v(Se,.846*G,.915,H,.031,.036,.036,6)}}}function I(){O(1.6,7819313),h(0);const z=s?-2.91:-2.69;for(const L of[-1,1]){u(Je,[L*.48,1,z],[L*.48,1,1.94],.06,.06,4);for(let N=0;N<3;N++)u(Je,[L*.74,.87+N*.167,z],[L*.74,.87+N*.167,-.33],.113,.113,4);e&&(u(Me,[L*.18,1.487,1.96],[L*.39,1.181,2.05],.057),u(Me,[L*.39,1.181,2.05],[L*.452,1.04,1.773],.05),u(Me,[L*.452,1.04,1.773],[L*.48,.921,-.47],.024),h(17),y(Me,[[[L*.093,1.511,2.902],.005,.011],[[L*.198,1.485,2.391],.005,.011],[[L*.306,1.493,1.54],.005,.011],[[L*.225,1.503,.54],.005,.011],[[L*.135,1.583,-.116],.005,.011],[[L*.135,1.636,-.144],.005,.011]]),h(0))}for(const L of s?[-2.41,-.795]:[-1.5]){h(0),u(Se,[-1.02,.55,L],[1.02,.55,L],.093);for(const N of[-1,1]){const D=N*Qo;u(Je,[N*.56,.55,L],[N*.56,.81,L],.125),h(4,D,.55,L);const G=e?48:16,H=(J,ee)=>[D,.55+ee*Math.cos(J),L+ee*Math.sin(J)],W=(J,ee)=>{const fe=o.length/3;for(const[ie,Y]of ee)for(let $=0;$<G;$++){const pe=H($*Math.PI*2/G,Y);f(pe[0]+ie,pe[1],pe[2],J)}for(let ie=1;ie<ee.length;ie++)for(let Y=0;Y<G;Y++){const $=fe+(ie-1)*G,pe=$+Y,be=$+(Y+1)%G;l.push(pe,be,pe+G,be,be+G,pe+G)}};W(Se,[[-.043,.531],[-.043,.546],[-.039,.55],[.039,.55],[.043,.546],[.043,.531]]),W(Je,[[.039,.535],[.039,.481],[.034,.474],[-.034,.474],[-.039,.481],[-.039,.535]]),u(Je,[D-.094,.55,L],[D+.094,.55,L],.128,.128,e?16:8),e&&(u(Se,[D+N*.089,.55,L],[D+N*.103,.55,L],.129,.128,16),u(9794641,[D+N*.101,.55,L],[D+N*.116,.55,L],.066,.062,8));const te=e?12:8;for(let J=0;J<te;J++){const ee=J*Math.PI*2/te;if(u(Je,H(ee,.108),H(ee,.494),.036,.023,e?7:4),e){const[fe,ie,Y]=H(ee,.504);u(Se,[fe+N*.036,ie,Y],[fe+N*.046,ie,Y],.011,.008,6)}}h(0)}}for(let L=0;L<6;L++){const N=(L-2.5)*.24;u(Je,[N,.809,z],[N,.809,-.31],.161,.161,4)}for(const L of[z+.05,-.39])for(let N=0;N<3;N++)u(Je,[-.74,.87+.167*N,L],[.74,.87+.167*N,L],.112,.112,4);for(const L of[-.32,.32])for(const N of[-2.17,-1.43])v(12297336,L,1.253,N,.315,.366,.38,e?9:5);s&&C(),u(Je,[-.74,1.21,-.718],[.74,1.21,-.718],.169,.169,4),P([.562,-.646])}if(r==="cart")I();else if(r==="rider")O(0,ta),P([.73,-.057]);else if(r in Ts)P();else if(r==="bird"){u(Se,[0,0,-.262],[0,0,.24],.074,.039,5);for(const z of[-1,1])h(z*5,.048*z,0,0),u(Se,[z*.04,0,0],[z*.39,.051,.016],.092,.073,4),u(Se,[z*.39,.051,.016],[z*.728,-.05,-.161],.073,.012,4)}else O(0,r==="goat"?11772546:r==="dog"?7822661:r==="cow"?9784879:ta);const S=new je;S.setIndex(l),S.setAttribute("position",new ue(o,3)),S.setAttribute("pigment",new ue(i,4)),S.setAttribute("joint",new ue(a,4)),S.computeVertexNormals();const V=S.getAttribute("normal");for(const z of p)for(let L=0;L<z.normal.count;L++){const N=z.normal;V.setXYZ(z.at+L,N.getX(L),N.getY(L),N.getZ(L))}if(e&&t&&["cow","goat","dog"].includes(r))return S;const _=r==="child"?[Pe.child,Pe.child,Pe.child]:r==="dog"?[.41,.4,.48]:r==="goat"?[.63,.61,.58]:r==="cow"?[1.23,.84,1]:[1,1,1];S.scale(..._);const j=S.getAttribute("joint");for(let z=0;z<j.count;z++)j.setXYZ(z,j.getX(z)*_[0],j.getY(z)*_[1],j.getZ(z)*_[2]);return S}function $s(r,e){return Math.atan2(e.x-r.x,e.z-r.z)}function bn(r,e){return Math.atan2(Math.sin(e-r),Math.cos(e-r))}function yh(r,e){const t=[],s=r.length;for(let o=0;o<s;o++){const i=r[o],a=r[(o+s-1)%s],l=r[(o+1)%s],n=$s(a,i),c=$s(i,l),h=bn(n,c),d=Math.sin(n),f=Math.cos(n),p=Math.hypot(i.x-a.x,i.z-a.z),g=Math.hypot(i.x-l.x,i.z-l.z);if(Math.abs(h)>3.13){const M=Math.min(e,p*.47,g*.47);for(let E=0;E<=20;E++){const P=E*Math.PI/20,O=(Math.sin(P)-1)*M,C=e*Math.cos(P);t.push(new F(i.x+d*O-f*C,i.y+O*(i.y-a.y)/p,i.z+f*O+d*C))}continue}const m=Math.tan(.5*h);if(Math.abs(h)<.123){t.push(new F(i.x-e*(f-d*m),i.y,i.z+e*(d+f*m)));continue}const v=Math.min(.455*p,.455*g,Math.abs(m)*Math.max(2.21,e+1.87)),u=-v/m,b=i.x-d*v-f*u,x=i.z-f*v+d*u,y=v*(a.y-i.y)/p,k=v*(l.y-i.y)/g,w=Math.ceil(Math.abs(h)*9);for(let M=0;M<=w;M++){const E=M/w,P=n+h*E;t.push(new F(b+(u-e)*Math.cos(P),i.y+(1-E)**2*y+E*E*k,x-(u-e)*Math.sin(P)))}}return t}function wh(r,e=0){if(!r.id||!Array.isArray(r.points)||!r.points.length||r.points.some(h=>h.length!==3||h.some(d=>!Number.isFinite(d))))throw new Error("A population path has invalid coordinates.");const t=[];for(const h of r.points){const d=new F(...h);(!t.length||d.distanceToSquared(t.at(-1))>1e-9)&&t.push(d)}const s=r.closed;s&&t.length>1&&t[0].distanceToSquared(t.at(-1))<1e-9&&t.pop();const o=s&&t.length>1&&e>0?yh(t,e):t,i=[],a=[],l=[],n=[];let c=0;for(let h=0;h<o.length;h++){i.push(c);const d=o[h+1]??(s?o[0]:o[h]);a.push($s(o[h],d));const f=o[h].distanceTo(d);n.push(f?(d.y-o[h].y)/f:0),c+=f}for(let h=0;h<o.length;h++){const d=!s&&(h===0||h===o.length-1);l.push(d?0:.5*bn(a.at(h-1),a[h]))}return{points:o,lengths:i,headings:a,turns:l,grades:n,total:c,closed:s}}function kh(r,e,t,s,o=0){const{points:i,lengths:a,headings:l,turns:n,grades:c,total:h,closed:d}=r;if(i.length===1||h<1e-5)return t.copy(i[0]),s.set(0,0,0),o;const f=d?e%h:Z.clamp(e,0,h),p=f<0?f+h:f;let g=0,m=i.length-1;for(;g<m;){const I=g+m+1>>1;a[I]>p?m=I-1:g=I}!d&&g===i.length-1&&g--;const v=(g+1)%i.length,u=p-a[g],b=(a[g+1]??h)-p;t.copy(i[g]).lerp(i[v],u/(u+b));const x=Math.min(.73,.5*(u+b)),y=Math.max(0,1-u/x),k=Math.max(0,1-b/x),w=l[g]-n[g]*y+n[v]*k,M=c[g],E=!d&&g===0?M:c.at(g-1),P=!d&&v===i.length-1?M:c[v],O=M+.5*(E-M)*y+.5*(P-M)*k,C=Math.sqrt(Math.max(0,1-O*O));return s.set(C*Math.sin(w),O,C*Math.cos(w)),w}const Ss=[13941681,13013109,8427438,9602914,6262424,11958123,11972263,6714473].map(r=>new Ce(r).multiplyScalar(1.65)),Mh=[.34,.4],oa={rider:[.55,1.3],horse:[.55,1.3],cow:[.6,1.25],goat:[.3,.6],dog:[.28,.55],cart:[1.06,3],wain:[1.07,3.1]};function Th(r,e,t){const s=new lo({roughness:.79,vertexColors:!0});return s.name="Life",s.onBeforeCompile=o=>{o.uniforms.lifeTime=r,o.uniforms.paint={value:e??null},o.uniforms.flax={value:t??null},o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 localPattern,clothAxis;
`+Ja+nh+uh).replace("#include <color_fragment>",`#include <color_fragment>
        vec4 portraitDetail=vec4(0.),faceRelief=vec4(0.);
        if(localPattern.w>5.5&&localPattern.w<6.5&&textureSize(paint,0).x>1)
          diffuseColor.rgb=portrait(localPattern,clothAxis.xyz,diffuseColor.rgb,portraitDetail,faceRelief);
        vec2 weave=localPattern.xz+vec2(.49,1.)*localPattern.y;
        float v=sin(weave.x*746.)*sin(weave.y*582.);
        float pitch=length(fwidth(weave));
        float density=1.-smoothstep(.002,.009,pitch);
        if(localPattern.w>2.&&localPattern.w<2.5)
          workingHands(localPattern,pitch,diffuseColor.rgb,portraitDetail.z);
        float yarn=sin(weave.x*28.+1.14*sin(weave.y*45.))*sin(weave.y*35.+.32*sin(weave.x*128.));
        float fuzz=fract(52.982*fract(dot(floor(weave*348.),vec2(.0671,.00583))))-.5;
        vec3 bolt=vec3(1.,.78,0.);
        if(textureSize(flax,0).x>1)bolt=linenSample(localPattern.xyz,clothAxis.xyz,.391);
        float textile=clothAxis.w;
        diffuseColor.rgb*=mix(1.,bolt.r*(1.+yarn*.104+density*(v*.048+fuzz*.09)),textile);
      `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.24+.737*bolt.g,textile);
        if(localPattern.w>2.&&localPattern.w<2.5)roughnessFactor=localPattern.w>2.2?.382:.636;
        if(localPattern.w>3.5&&localPattern.w<5.5)roughnessFactor=(localPattern.w<4.5?.312:.427)+.045*yarn+.058*fuzz*density;
        if(localPattern.w>5.5)roughnessFactor=localPattern.w<6.5?mix(.626+portraitDetail.y*.231,.327,portraitDetail.w):localPattern.w<7.5?.76:localPattern.w<8.5?.14:localPattern.w<9.5?.61:.87;
      `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        normal=normalize(mix(normal,faceRelief.xyz,faceRelief.w));
        normal=linenBump(-vViewPosition,normal,bolt.b*textile+portraitDetail.z);
      `).replace("#include <opaque_fragment>",`
        #include <opaque_fragment>
        gl_FragColor.a=0.;`),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
        varying vec4 localPattern,clothAxis;
        varying vec4 complexion;
        varying vec3 gaze,faceX,faceY;
        ${Pa}`).replace("#include <color_vertex>",`
        float variation=fract(gait.x*1.721);
        vColor=pigment.rgb;
        localPattern=vec4(position,pigment.w);
        float kit=abs(joint.w);
        bool woven=kit==7.||kit==9.||kit==10.||kit==11.||kit==2.;
        clothAxis=vec4(normal,(pigment.w==1.||(woven&&pigment.w==0.))?1.:0.);
        if(pigment.w==1.||pigment.w==7.) vColor*=costume.rgb;
        complexion=vec4(1.);
        gaze=vec3(0.);
        if(pigment.w>5.5&&pigment.w<6.5) {
          float clock=mod(lifeTime+gait.x*13.963,3.63+2.19*variation);
          float close=smoothstep(.0,.084,clock)*(1.-smoothstep(.091,.213,clock));
          complexion=vec4(mix(vec3(.59,.47,.4),vec3(1.15,1.17,1.18),variation),close);
          vColor*=complexion.rgb;
          // Hold a point of attention for a second or two. The small
          // changes of fixation take 50–90 ms and follow each actor.
          float focus=lifeTime*mix(.56,1.27,variation)+gait.x;
          focus=floor(focus)+smoothstep(.936,1.,fract(focus));
          float offset=gait.x*.833;
          gaze=vec3(1.19*sin(focus*2.381+offset),.57*sin(focus*1.117-offset),
                    fract(gait.x*1.353));
          localPattern.xyz=(position-joint.xyz)/wearerScale(kit)+vec3(0.,neckY,0.);
        }
        if(pigment.w==2.){
          if(gait.w==2.&&kit==9.){
            // Distinguish the two pigments in the worker's hand before
            // tinting. Both remain skin in the rig and the contact tests.
            localPattern.w=pigment.r>.65?2.25:2.125;
            vColor*=mix(vec3(.493,.262,.212),vec3(1.09,.909,.828),variation);
          }else vColor*=mix(vec3(.327,.21,.155),vec3(.866,.732,.613),variation);
        }
        if(pigment.w==3.) vColor*=mix(vec3(.54,.51,.5),vec3(5.2,5.3,4.9),variation*variation*variation);
      `).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        ${Da}
        faceX=faceY=vec3(0.);
        if(pigment.w>5.5&&pigment.w<6.5){
          // Use the head's own yaw and inclination, also while seated.
          vec3 a=vec3(1.,0.,0.);
          vec3 b=vec3(0.,1.,0.);
          a.xz=ry*a.xz;
          b.yz=rx*b.yz; b.xz=ry*b.xz;
          mat3 neck=mat3(modelViewMatrix)*mat3(instanceMatrix);
          faceX=normalize(neck*a);
          faceY=normalize(neck*b);
        }`).replace("#include <begin_vertex>","vec3 transformed=joint.xyz+local+vec3(0.,bob,0.);")},s.customProgramCacheKey=()=>"life-joints-v17",s}function sa(r,e,t,s,o){const i=xh(r,e,o),a=h=>new xa(new Float32Array(s*h),h).setUsage(it),l=a(4),n=a(4);i.setAttribute("costume",l),i.setAttribute("gait",n);const c=new ze(i,t,s);return c.name="Population_"+r+(e?"":"_distant"),c.receiveShadow=!0,e&&c.layers.enable(5),c.layers.enable(2),c.frustumCulled=!1,c.instanceMatrix.setUsage(it),{mesh:c,costume:l,gait:n}}function ia(r){const e=r.mesh;if(e.visible=e.count>0,!!e.visible)for(const t of[e.instanceMatrix,r.gait,r.costume])t.clearUpdateRanges(),t.addUpdateRange(0,e.count*t.itemSize),t.needsUpdate=!0}class Sh{constructor(e,t,s,o,i,a,l,n){if(this.scene=e,this.camera=o,this.material=Th(this.uniform,l,n),i&&tn(this.material,"actor",i),t.version!==1||!Array.isArray(t.paths)||!Array.isArray(t.agents))throw new Error("The population layout is invalid.");const c=new Map(t.paths.map(g=>[g.id,g])),h=new Map,d=g=>{const m=g.path+"@"+(g.lane??0);return h.has(m)||h.set(m,wh(c.get(g.path),g.lane)),h.get(m)},f=new Map;for(const g of t.agents){if(!c.has(g.path)||!Number.isFinite(g.offset)||!Number.isFinite(g.speed)||!Number.isFinite(g.scale)||g.lane!==void 0&&!Number.isFinite(g.lane)||g.yaw!==void 0&&!Number.isFinite(g.yaw))throw new Error("A population actor has an invalid path or transform.");let m=g.kind==="guard"&&/^(?:(?:tree|hall|citadel|pier)-guard-|wall-patrol-7-)/.test(g.path)?"citadel":g.kind;if(g.kind==="citizen"){const u=Number(g.variant??0)+Math.floor(g.offset*37);m=["citizen","porter","artisan","clerk","matron","artisan"][u%6]??"citizen",g.path==="fen-hollen-porter"&&(m="porter")}g.kind==="customer"&&Number(g.variant??0)%3===2&&(m="matron"),g.kind==="customer"&&Number(g.variant??0)%3===1&&(m="clerk");const v=f.get(m)??[];v.push(g),f.set(m,v)}for(const[g,m]of f){const v=m.map(d),u=sa(g,!0,this.material,m.length,a),b=this.camera&&g!=="bird"?sa(g,!1,this.material,m.length):void 0,x=m.map((w,M)=>{const E=new Ce(...w.tint??[1,1,1]);return["citizen","child","customer","merchant","farmer","potter","porter","artisan","clerk","matron"].includes(g)&&E.multiply(Ss[(M+Number(w.variant||0))%Ss.length]??Ss[0]),E}),y=m.map((w,M)=>[(w.offset+M*.618+(Number(w.variant)||0)%6*.413)*Math.PI*2,...Nr(g,w.speed,w.scale)]),k=m.map(w=>Fr(g,w));this.group.add(u.mesh),b&&this.group.add(b.mesh),this.actors.push({kind:g,near:u,far:b,agents:m,paths:v,colors:x,motions:y,task:k})}const p=t.agents.filter(g=>g.kind!=="bird").length;if(p){const g=new rr(1,10);g.rotateX(-Math.PI/2);const m=new wt({transparent:!0,depthWrite:!1,vertexShader:`varying vec2 p;
          void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;
          void main(){gl_FragColor=vec4(.023,.016,.009,.52*pow(max(0.,1.-dot(p,p)),1.6));}`});this.shadow=new ze(g,m,p),this.shadow.name="Population_contact_shadows",this.shadow.renderOrder=1,this.shadow.frustumCulled=!1,this.shadow.instanceMatrix.setUsage(it),this.group.add(this.shadow)}t.chimneys?.length&&(this.smoke=rh(t.chimneys,this.uniform,i?.fillTint),this.group.add(this.smoke)),this.scene.add(this.group),this.setQuality(s)}group=new vt;uniform={value:0};actors=[];smoke;shadow;dummy=new ti;scratch=new F;tangent=new F;material;frustum=new bt;matrix=new ne;bounds=new ct;nearLimitSq=0;farLimitSq=0;density=1;elapsed=0;get shadowTime(){return this.actors.some(e=>e.near.mesh.count>0)?this.uniform.value:void 0}setQuality(e){this.smoke&&(this.smoke.visible=e!=="low"),this.density=e==="low"?.5:1,this.nearLimitSq=(e==="low"?26:e==="balanced"?62:105)**2,this.farLimitSq=(e==="low"?380:e==="balanced"?850:1350)**2,this.update(0)}update(e,t){this.elapsed+=Math.min(.1,Math.max(0,e)),this.uniform.value=t??this.elapsed,this.camera&&(this.camera.updateMatrixWorld(),this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),this.camera.coordinateSystem,this.camera.reversedDepth));let s=0;for(const o of this.actors){o.near.mesh.count=0,o.far&&(o.far.mesh.count=0);const i=o.kind!=="bird",[a,l]=oa[o.kind]??Mh,n=Math.ceil(o.agents.length*this.density);for(let c=0;c<n;c++){const h=o.agents[c],d=o.paths[c],f=h.offset*d.total+this.uniform.value*h.speed,p=this.scratch,g=kh(d,f,p,this.tangent,h.yaw),m=this.camera?p.distanceToSquared(this.camera.position):0;if(this.camera&&(m>this.farLimitSq||(this.bounds.center.copy(p),this.bounds.center.y+=i?1:0,this.bounds.radius=Math.max(1.4,l+.45)*h.scale,!this.frustum.intersectsSphere(this.bounds))))continue;const v=o.far&&m>this.nearLimitSq?o.far:o.near,u=v.mesh.count++,b=o.colors[c],x=o.motions[c],y=this.tangent.y;v.costume.setXYZW(u,b.r,b.g,b.b,y),v.gait.setXYZW(u,x[0],x[1],x[2],o.task[c]),this.dummy.position.copy(p);const k=y?-Math.asin(y):0;this.dummy.rotation.set(oa[o.kind]?k:0,g,0,"YXZ"),this.dummy.scale.setScalar(h.scale),this.dummy.updateMatrix(),v.mesh.setMatrixAt(u,this.dummy.matrix),this.shadow&&i&&m<25600&&(this.dummy.rotation.x=k,this.dummy.position.y+=.031,this.dummy.scale.set(h.scale*a,1,h.scale*l),this.dummy.updateMatrix(),this.shadow.setMatrixAt(s++,this.dummy.matrix))}ia(o.near),o.far&&ia(o.far)}this.shadow&&(this.shadow.count=s,this.shadow.visible=s>0,s&&(this.shadow.instanceMatrix.clearUpdateRanges(),this.shadow.instanceMatrix.addUpdateRange(0,s*16),this.shadow.instanceMatrix.needsUpdate=!0))}dispose(){this.scene.remove(this.group),this.material.dispose(),this.smoke&&(this.smoke.dispose(),this.smoke.geometry.dispose(),this.smoke.material.dispose());for(const e of this.actors)for(const t of[e.near,e.far])t&&(t.mesh.dispose(),t.mesh.geometry.dispose());this.shadow&&(this.shadow.dispose(),this.shadow.geometry.dispose(),this.shadow.material.dispose()),this.group.clear(),this.actors.length=0}}function aa(r,e,t){const s=new je,o=[],i=[],a=[],l=[],n=[],c=r==="pine",h=r==="broad"||r==="thorn",d=c?[13.6,14.9,13.2][t%3]:h?10.45:10.73;if(e==="wood"){const f=h?6.5:d*.72;for(let p=0;p<=4;p++){const g=p*Math.PI*.5,m=Math.cos(g),v=Math.sin(g);o.push(.34*m,-.31,.34*v,.143*m,f,.143*v),i.push(m,0,v,m,0,v),a.push(p*.25,0,p*.25,2.2),l.push(.56,.5,.41,.39,.33,.28);const u=p*2;p<4&&n.push(u,u+1,u+2,u+2,u+1,u+3)}}else{const f=(p,g,m,v,u,b,x,y)=>{const k=Math.cos(p),w=Math.sin(p),M=x%2*.5,E=x===2?0:.5,P=o.length/3;for(const O of[0,1])for(const C of[-1,1]){const I=g+O*b,S=y*(O?1.13:.43),V=u*C*(h?.93:1.12-.53*O);o.push(k*I-w*V,m+O*v,w*I+k*V),i.push(k*.46-w*C*.53,O?.88:.21,w*.46+k*C*.53),a.push(M+.25+C*.242,E+.006+O*.487),l.push(S*.68,S*.86,S*.74)}n.push(P,P+1,P+2,P+1,P+3,P+2)};if(r==="thorn")for(let p=0;p<4;p++){const g=p*2.4+t;f(g,.06,-.13,1.67+.31*Math.cos(g*2.7),1.06,.78,p===0?2:0,.79)}else if(h){for(let p=0;p<6;p++){const g=p*2.39996+t;f(g,.69,2.74+.81*Math.cos(2.67*p),5.76+.89*Math.sin(3.98*p),2.96,2.29+.48*Math.sin(g*3),p%3===0?0:2,.57+.13*Math.sin(g*3.87))}for(let p=0;p<3;p++)f(2.094*p+t,.14,5.4,5.59,3.1,.41,2,.77)}else for(let p=0;p<7;p++){const g=p*2.39996+t,m=c?3.92:1.4,v=c?[1.32,4.13,2.25][t%3]:.9,u=p<4?v:d*.42;f(g,.19,u,(d-u)*(p<4?.81:1),m*(p<4?1:.62),p<4?m*.29:.073,1,.73+.13*p)}}s.setIndex(n);for(const[f,p]of Object.entries({position:o,normal:i,uv:a,color:l}))s.setAttribute(f,new ue(p,f==="uv"?2:3));return s.normalizeNormals(),s.computeBoundingSphere(),s}class zs{constructor(e){this.mesh=e,this.order=new Int32Array(e.count).fill(-1),e.frustumCulled=!1,e.instanceMatrix.setUsage(it)}order;count=0;dirty=!1;enqueue(e,t){const s=this.count++;if(this.order[s]===t)return;this.order[s]=t;const o=this.mesh.instanceMatrix.array;for(let i=0;i<16;i++)o[s*16+i]=e[t*16+i];this.dirty=!0}submit(){if(this.mesh.visible=this.count>0,this.mesh.count=this.count,this.dirty){const e=this.mesh.instanceMatrix;e.clearUpdateRanges(),e.addUpdateRange(0,this.count*16),e.needsUpdate=!0}this.count=0,this.dirty=!1}}class zh{batches=[];roots=new Set;occupied(e,t){const s=Math.floor(e/5),o=Math.floor(t/5);for(let i=s-1;i<=s+1;i++)for(let a=o-1;a<=o+1;a++)if(this.roots.has(i+a*65536))return!0;return!1}previous=new ne;view=new ne;frustum=new bt;reflected=Array.from({length:4},()=>({vp:new ne,volume:new bt}));active=0;eye;lastShadow=!1;quality;constructor(e,t){e.updateWorldMatrix(!0,!0);const s=new ne,o=new F;e.traverse(i=>{if(!(i instanceof ze)||i.instanceColor)return;const a=i.name.startsWith("pasture_");if(i.count<15&&!a)return;const l=[],n=new Float32Array(i.count*4),c=new Map;i.geometry.computeBoundingSphere();for(let m=0;m<i.count;m++){i.getMatrixAt(m,s),s.premultiply(i.matrixWorld);const v=i.geometry.boundingSphere.clone().applyMatrix4(s);l.push(v),o.setFromMatrixPosition(s),o.toArray(n,4*m),n[4*m+3]=.89+.17*Math.abs(s.elements[0]);const u=Math.max(Math.abs(o.x),Math.abs(o.z))<4200,b=u?289:1043,x=Math.floor(o.x/b)+Math.floor(o.z/b)*65536+(u?0:1e8);let y=c.get(x);y||(y={sphere:new ct,ids:[]},c.set(x,y)),y.ids.push(m),y.sphere.union(v).expandByPoint(o),!Array.isArray(i.material)&&i.material.name==="MT_bark"&&s.elements[12]>500&&this.roots.add(Math.floor(s.elements[12]/5)+65536*Math.floor(s.elements[14]/5))}const h=new Float32Array(i.instanceMatrix.array),d=new zs(i),f=/^grove_(broad|pine|cypress)_(\d)/.exec(i.name);let p;const g=/^thorn_(\d)/.exec(i.name);if((f||g)&&!Array.isArray(i.material)){const m=i.material.name==="MT_bark"?"wood":"leaves",v=f?aa(f[1],m,Number(f[2])):aa("thorn","leaves",Number(g[1])),u=new ze(v,m==="wood"?t:i.material,i.count);u.name=i.name+"_horizon",u.layers.mask=i.layers.mask,u.castShadow=u.receiveShadow=!0,i.parent.add(u),p=new zs(u)}this.batches.push({distant:d,original:h,locations:n,bounds:l,plots:Array.from(c.values()),horizon:p,herd:a})})}refitPastures(){const e=new ne;for(const{herd:t,distant:s,original:o,plots:i,bounds:a}of this.batches){if(!t)continue;const l=s.mesh;l.geometry.computeBoundingSphere();for(const{sphere:n,ids:c}of i)for(const h of c)e.fromArray(o,16*h).premultiply(l.matrixWorld),a[h].copy(l.geometry.boundingSphere).applyMatrix4(e),n.union(a[h])}this.quality=void 0}refine(e){for(const t of this.batches){const s=t.distant.mesh,o=/^grove_(broad|pine|cypress)_(\d)/.exec(s.name);if(!o||t.detailed)continue;const i=o[1]==="broad"?"broad":o[1]+"_"+o[2],a=!Array.isArray(s.material)&&s.material.name==="MT_bark"?"wood":"sprays",l=e.getObjectByName(i+"_"+a);if(!(l instanceof ke))continue;const n=new ze(l.geometry,l.material,t.bounds.length);n.name=s.name+"_detailed",n.castShadow=n.receiveShadow=!0,n.layers.mask=s.layers.mask,a==="sprays"&&(n.layers.disable(4),n.layers.enable(6)),s.parent.add(n),t.detailed=new zs(n);const c=e.getObjectByName(i+(a==="wood"?"_stem":"_middle"));c instanceof ke&&(s.geometry.dispose(),s.geometry=c.geometry,s.material=c.material,a==="sprays"&&(s.layers.disable(4),s.layers.enable(7)));const h=t.horizon?.mesh,d=a==="sprays"&&e.getObjectByName(i+"_far");h&&d instanceof ke&&(h.geometry.dispose(),h.geometry=d.geometry,h.material=d.material,h.layers.disable(4),h.layers.enable(7))}this.quality=void 0}update(e,t,s="balanced"){e.updateMatrixWorld(),this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(this.lastShadow===t&&this.quality===s&&this.previous.equals(this.view))&&(this.previous.copy(this.view),this.eye=e,this.active=0,this.lastShadow=t,this.quality=s,this.frustum.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.compact(e,t,s))}includeReflection(e,t){const s=this.reflected[t];if(!s||!this.eye||this.lastShadow||!this.quality)return;const o=1<<t;this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(this.active&o&&s.vp.equals(this.view))&&(s.vp.copy(this.view),s.volume.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.active|=o,this.compact(this.eye,!1,this.quality))}mirrored(e){for(let t=0;t<this.reflected.length;t++)if(this.active&1<<t&&this.reflected[t].volume.intersectsSphere(e))return!0;return!1}compact(e,t,s){const o=s==="high"?128:s==="balanced"?84:34,i=e.position,a=s==="high"?597:s==="low"?226:372;for(const{distant:l,detailed:n,original:c,locations:h,bounds:d,plots:f,horizon:p,herd:g}of this.batches){const m=g||!!n,v=o*(l.mesh.name.startsWith("grove_pine")?1.51:1),u=l.mesh.name.startsWith("thorn_")?a*.54:a;for(let b=0;b<f.length;b++){const{sphere:x,ids:y}=f[b],k=x.center.distanceToSquared(i);if(!(!t&&(!m||k>(83+x.radius)**2)&&!this.frustum.intersectsSphere(x)&&(!this.active||k>(1470+x.radius)**2||!this.mirrored(x))))for(let w=0;w<y.length;w++){const M=y[w],E=M*4,P=i.x-h[E],O=i.y-h[E+1],C=i.z-h[E+2],I=P*P+O*O+C*C;if(!t&&(!m||I>6889)&&!this.frustum.intersectsSphere(d[M])&&(!this.active||I>1470*1470||!this.mirrored(d[M])))continue;const S=h[E+3],V=v*S,_=u*S;(n&&I<V*V?n:p&&I>_*_?p:l).enqueue(c,M)}}l.submit(),n?.submit(),p?.submit()}}}function Ah(){const r=[],e=[],t=[.02,-.48,-.06,.31],s=[.21,.57,-.15,1.09],o=[[.94,-.22,.13,.45],[.53,-.08,-.66,.58],[-.37,.12,-.785,.66],[-.82,-.21,-.19,.52],[-.71,-.17,.42,.45],[.28,.11,.77,.73]],i=[[.77,.27,.07,.86],[.436,.394,-.62,1],[-.27,.488,-.63,.96],[-.68,.23,-.155,.79],[-.56,.287,.318,.84],[.214,.344,.53,.94]],a=(n,c,h)=>{for(const[d,f,p,g]of[n,c,h])r.push(d,f,p),e.push(g,g,g)};for(let n=0;n<o.length;n++){const c=(n+1)%o.length;a(t,o[c],o[n]),a(o[n],o[c],i[c]),a(o[n],i[c],i[n]),a(s,i[n],i[c])}const l=new je;return l.setAttribute("position",new ue(r,3)),l.setAttribute("color",new ue(e,3)),l.computeVertexNormals(),l}const nt=16,Ve=136,xn=78,Eh=xn*(1+Math.ceil(2*Ve/nt))**2,na=new F(0,1,0);class Ph{constructor(e,t){this.ground=e;const s=this.mesh=new ze(Ah(),t,Eh);s.setColorAt(0,new Ce),s.instanceMatrix.setUsage(it),s.instanceColor.setUsage(it),s.name="Mindolluin · fallen scree",s.layers.enable(1),s.layers.enable(2),s.receiveShadow=!0,s.frustumCulled=!1,s.visible=!1,s.count=0}mesh;tiles=new Map;here=new F(1/0,1/0,1/0);survey(e,t){const s=[],o=new F,i=new Dt,a=new Dt,l=new ne,n=new F;let c=Math.imul(e+19,1121694009)^Math.imul(t-23,2443075745);const h=()=>((c=Math.imul(c,1664525)+1013904223|0)>>>0)/4294967296;for(let d=0;d<xn;d++){const f=(e+h())*nt,p=(t+h())*nt;if(f>-486||f<-2320||p<-1710||p>1240)continue;const g=this.ground.elevation(f,p,o);if(!(g>110&&g<933)||o.y<.071||this.ground.occupied(f,p,g,1.81))continue;const m=.21*f+.53*p+g,v=.47+.19*Math.sin(.71*m+.27*f)+.24*Math.cos(.42*f+.36*p)+.14*Math.sin(f*1.71-p*.67),u=Z.smoothstep(v,.17,.87);if(h()>.24+.73*u+.224*o.y)continue;const b=(.178+1.14*h()**2.52)*(.72+.59*u),x=b*(.354+.44*h()),y=.54+.87*(h()-.5)+Math.PI*Math.floor(4*h())*.5;i.setFromUnitVectors(na,o).multiply(a.setFromAxisAngle(na,y)),l.makeRotationFromQuaternion(i).scale(n.set(b,x,b*(.56+.61*h()))),l.setPosition(f,g,p);const k=.594+.54*h(),w=h();s.push(...l.elements,k*(.86+.26*w),k,k*(1.07-.23*w))}return Float32Array.from(s)}update(e,t){const s=this.mesh;if(t==="low"||e.x>-486+Ve||e.x<-2320-Ve||e.z<-1710-Ve||e.z>1240+Ve||e.y<110-Ve||e.y>933+Ve){s.visible=!1;return}if(this.here.distanceToSquared(e)<49){s.visible=s.count>0;return}this.here.copy(e);const o=new Map,i=s.instanceMatrix.array,a=s.instanceColor.array;let l=0;for(let n=Math.floor((e.x-Ve)/nt);n<=Math.floor((e.x+Ve)/nt);n++)for(let c=Math.floor((e.z-Ve)/nt);c<=Math.floor((e.z+Ve)/nt);c++){if(((n+.5)*nt-e.x)**2+((c+.5)*nt-e.z)**2>(Ve+.71*nt)**2)continue;const h=65536*c+n,d=this.tiles.get(h)??this.survey(n,c);o.set(h,d);for(let f=0;f<d.length;f+=19){const p=d[f+12]-e.x,g=d[f+13]-e.y,m=d[f+14]-e.z;if(!(p*p+g*g+m*m>Ve*Ve)){for(let v=0;v<16;v++)i[16*l+v]=d[f+v];for(let v=0;v<3;v++)a[3*l+v]=d[f+16+v];l++}}}if(this.tiles=o,s.count=l,s.visible=l>0,l)for(const n of[s.instanceMatrix,s.instanceColor])n.clearUpdateRanges(),n.addUpdateRange(0,l*n.itemSize),n.needsUpdate=!0}dispose(){this.mesh.removeFromParent(),this.mesh.geometry.dispose(),this.mesh.dispose(),this.tiles.clear()}}class Dh{constructor(e){this.source=e;const{geometry:t,material:s,instanceMatrix:o}=e;if(!e.instanceColor)throw Error("Expected tinted ground cover");t.boundingSphere||t.computeBoundingSphere();const i=t.boundingSphere;this.reach=i.radius+i.center.length()+.12,this.margin=.11*this.reach+.12;const a=o.count;this.order=new Int32Array(a),this.bounds=new Float32Array(a),e.layers.disable(0);const l=this.visible=new ze(t,s,a);l.name=e.name+" · camera",l.receiveShadow=e.receiveShadow,l.frustumCulled=!1,l.setColorAt(0,new Ce),l.instanceMatrix.setUsage(it),l.instanceColor.setUsage(it),l.count=0,l.visible=!1}visible;from=new ne;order;bounds;version=-1;sphere=new ct;reach;margin;update(e){const{source:t,visible:s,order:o,bounds:i,sphere:a}=this,l=t.instanceMatrix,n=l.array,c=s.instanceMatrix.array,h=t.instanceColor.array,d=s.instanceColor.array;if(this.version!==l.version){this.version=l.version,o.fill(-1);for(let m=0;m<t.count;m++)this.from.fromArray(n,m*16),i[m]=this.reach*this.from.getMaxScaleOnAxis()+this.margin}let f=0,p=1/0,g=-1;for(let m=0;m<t.count;m++){const v=m*16;if(a.center.set(n[v+12],n[v+13],n[v+14]),a.radius=i[m],!e.intersectsSphere(a))continue;const u=f++;if(o[u]!==m){o[u]=m,p=Math.min(u,p),g=u;for(let b=0;b<16;b++)c[16*u+b]=n[v+b];for(let b=0;b<3;b++)d[3*u+b]=h[3*m+b]}}if(s.count=f,s.visible=f>0,g>=0)for(const m of[s.instanceMatrix,s.instanceColor])m.addUpdateRange(p*m.itemSize,(g+1-p)*m.itemSize),m.needsUpdate=!0}dispose(){this.visible.removeFromParent(),this.visible.dispose(),this.source.layers.enable(0)}}class Lh{layers=[];matrix=new ne;frustum=new bt;previous=new ne;refreshed=!1;add(e){const t=new Dh(e);e.parent.add(t.visible),this.layers.push(t),this.refreshed=!1}update(e,t){if(e.updateMatrixWorld(),this.matrix.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(!t&&this.refreshed&&this.previous.equals(this.matrix))){this.previous.copy(this.matrix),this.refreshed=!0,this.frustum.setFromProjectionMatrix(this.matrix,e.coordinateSystem,e.reversedDepth);for(const s of this.layers)s.update(this.frustum)}}dispose(){for(const e of this.layers)e.dispose();this.layers.length=0}}const ui=[];for(let r=-15;r<=15;r++)for(let e=-15;e<=15;e++)ui.push([r,e,r*r+e*e]);ui.sort((r,e)=>r[2]-e[2]);class Rh{constructor(e,t){this.ground=e,this.turf=t}tiles=new Map;cx=1/0;cz=1/0;quality;face=new F;tile(e,t){let s=Math.imul(e+166,2144016001)^Math.imul(t-98,506832829);const o=()=>((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296,i=[];for(let a=0;a<8;a++)for(let l=0;l<8;l++){const n=e*24+(l+o()-.5)*3,c=t*24+(a+o()-.5)*3,h=o(),d=o(),f=o(),p=o();if(n*n+c*c<321*321||n>300&&n<376&&Math.abs(c)<31||n>316&&n<22700&&Math.abs(c-Do(n))<9)continue;const g=n-ci(c);if(g>-7&&g<7+(c>26&&c<Ia?Ns:0)||Math.abs(c-Is(n))<6||n>365&&n<1525&&Math.abs(oo(n,c))<3.13)continue;const m=this.ground.elevation(n,c,this.face);if(!Number.isFinite(m)||m<-4.32||m>125||this.face.y<.96||this.ground.occupied(n,c,m,2.65))continue;const v=.47+.18*Math.sin(.37*n+.18*c)+.21*Math.sin(.2*c-.1*n),u=Math.abs(n-We(c))<310*Rt(c),b=2.72+1.49*f,x=(.49+.63*d+.33*v)*(u?1.42:1);i.push([n,m-.057,c,b,x,6.283*p,.24+.68*h,.42+.45*v+.16*d])}return i}prepare(e,t){const s=Math.round(e.x/24),o=Math.round(e.z/24),i=t==="low"?7:t==="balanced"?13:15;if(this.tiles.size>1100)for(const l of this.tiles.keys()){const n=Math.round(l/65536);(l-n*65536-s)**2+(n-o)**2>(i+2)**2&&this.tiles.delete(l)}const a=performance.now()+1.28;for(const[l,n,c]of ui){if(c>i*i)break;const h=s+l,d=o+n,f=h+d*65536;if(!this.tiles.has(f)&&(this.tiles.set(f,this.tile(h,d)),performance.now()>=a))return}}update(e,t,s){const o=Math.round(e.x/24),i=Math.round(e.z/24),a=t==="low"?7:t==="balanced"?13:15;if(!s){this.turf.mesh.count=0,this.turf.upload(),this.quality=void 0;return}if(this.cx===o&&this.cz===i&&this.quality===t)return;this.cx=o,this.cz=i,this.quality=t;const l=new Map;this.turf.mesh.count=0;for(let n=-a;n<=a;n++)for(let c=-a;c<=a;c++){if(c*c+n*n>a*a)continue;const h=o+c,d=i+n,f=h+d*65536,p=this.tiles.get(f)??this.tile(h,d);l.set(f,p);for(const g of p)this.turf.add(...g)}this.tiles=l,this.turf.upload()}}const _h=["broad","pine_0","pine_1","cypress_1"],Bs=10,ko=16,Kt=Bs*ko,Io=1920,Ch=(r,e)=>r+65536*e;class jh{constructor(e){this.image=e,this.paper.width=this.paper.height=256,this.brush=this.paper.getContext("2d",{willReadFrequently:!0})}patches=new Map;paper=document.createElement("canvas");brush;read(e,t){const s=Math.floor(e/16),o=Math.floor((t+20480)/16);if(s<0||o<0||s>=2048||o>=2048)return 0;const i=s>>8,a=o>>8,l=i+8*a;let n=this.patches.get(l);n||(this.brush.drawImage(this.image,i*256,a*256,256,256,0,0,256,256),n=this.brush.getImageData(0,0,256,256).data,this.patches.size>=12&&this.patches.delete(this.patches.keys().next().value),this.patches.set(l,n));const c=4*((s&255)+256*(o&255));return n[c]|n[c+1]<<8|n[c+2]<<16}}function Fh(r,e,t){if(e<We(t)+425*Rt(t)||e<22720&&Math.abs(t-Do(e))<45)return-1;const s=e/16-.5,o=(t+20480)/16-.5,i=(Math.floor(s)+.5)*16,a=(Math.floor(o)+.5)*16-20480,l=s-Math.floor(s),n=o-Math.floor(o),c=r.read(i,a),h=r.read(i+16,a),d=r.read(i,a+16),f=r.read(i+16,a+16),p=g=>((1-l)*((1-n)*(c>>g&255)+n*(d>>g&255))+l*((1-n)*(h>>g&255)+n*(f>>g&255)))/255;return p(16)<.045?-1:p(0)}function dt(r){return r=Math.imul(r^r>>>16,569420461),r=Math.imul(r^r>>>15,1935289751),((r^r>>>15)>>>0)/4294967296}function Nh(r,e,t,s,o){const i=new F,a=[];for(let l=e*ko;l<(e+1)*ko;l++)for(let n=r*ko;n<(r+1)*ko;n++){const c=Math.imul(n,15823)^Math.imul(l,78101),h=Bs*(n+.2+dt(c+982)*.6),d=Bs*(l+.2+dt(c+137)*.6),f=t.read(h,d),p=f&255;if(p<24||dt(c+461)>.82*p/255||h<We(d)+425*Rt(d)||h<22720&&Math.abs(d-Do(h))<45||o?.(h,d))continue;const g=s.elevation(h,d,i);if(g<-.3||g>720||i.y<.794||!Number.isFinite(g))continue;const m=dt(c+421)<(f>>8&255)/257?dt(c+157)<.116?3:dt(c+817)<.5?1:2:0,v=.61+.65*(f>>16)/255+.61*dt(c+319);a.push({x:h,y:g-.166,z:d,kind:m,scale:v,bearing:6.283185*dt(c+271),range:.76+.32*dt(c+649)})}return a}class Oh{mesh;constructor(e,t,s){const o=e.getObjectByName(t);if(!(o instanceof ke))throw new Error("Missing woodland section "+t);const i=this.mesh=new ze(o.geometry,o.material,s);i.instanceMatrix.setUsage(it),i.name="Ithilien · "+t,i.frustumCulled=!1,i.receiveShadow=i.castShadow=!0,i.layers.enable(2),i.layers.enable(t.endsWith("_sprays")?6:/_(wood|stem)$/.test(t)?1:7),i.count=0}add(e,t){const s=this.mesh,o=s.instanceMatrix;if(s.count>=o.count)return;const i=16*s.count++,a=o.array,l=Math.cos(e.bearing)*t,n=Math.sin(e.bearing)*t;a[i]=l,a[i+2]=-n,a[i+5]=t,a[i+8]=n,a[i+10]=l,a[i+12]=e.x,a[i+13]=e.y,a[i+14]=e.z}flush(){const e=this.mesh;e.visible=e.count>0,e.visible&&(e.instanceMatrix.clearUpdateRanges(),e.instanceMatrix.addUpdateRange(0,e.count*16),e.instanceMatrix.needsUpdate=!0)}}class Ih{constructor(e,t,s,o){this.field=t,this.terrain=s,this.occupied=o,this.group.name="Ithilien",this.group.visible=!1,e.add(this.group)}group=new vt;chart;parts=[];patches=new Map;previous=new F(0,1/0,0);quality;library;refine(e){this.library=e}shade(e,t){return!this.group.visible||!this.chart?-1:Fh(this.chart,e,t)}prepare(){this.chart=new jh(this.field.image),this.parts=_h.map((e,t)=>["wood","sprays","middle","stem","far"].map((o,i)=>{const a=new Oh(this.library,e+"_"+o,i<2?240:i<4?3100:t===0?45500:2e4);return this.group.add(a.mesh),a}))}update(e,t){if(!this.library||this.field.image?.width!==4096)return;const s=Math.min(We(e.z-Io-340),We(e.z+Io+340));if(e.x+Io<s+315||e.z<-22400||e.z>14240||e.y>2760){this.group.visible=!1;return}if(this.group.visible&&this.quality===t&&e.distanceToSquared(this.previous)<5.2*5.2)return;this.chart||this.prepare(),this.group.visible=!0,this.previous.copy(e),this.quality=t;const o=t==="high"?71:t==="balanced"?53:31,i=t==="high"?253:t==="balanced"?197:114,a=t==="high"?Io:t==="balanced"?1580:1130;for(const d of this.parts)for(const f of d)f.mesh.count=0;const l=Math.floor(e.x/Kt),n=Math.floor(e.z/Kt),c=Math.ceil(a*1.08/Kt),h=new Map;for(let d=n-c;d<=n+c;d++)for(let f=l-c;f<=l+c;f++){if(Math.hypot(e.x-(f+.5)*Kt,e.z-(d+.5)*Kt)>a*1.08+Kt*.72)continue;const p=Ch(f,d),g=this.patches.get(p)??Nh(f,d,this.chart,this.terrain,this.occupied);h.set(p,g);for(const m of g){const v=e.x-m.x,u=e.z-m.z,b=e.y-m.y,x=Math.sqrt(v*v+b*b+u*u)/m.range;if(x>=a)continue;const y=this.parts[m.kind];x<o?(y[0].add(m,m.scale),y[1].add(m,m.scale)):x<i?(y[2].add(m,m.scale),y[3].add(m,m.scale)):y[4].add(m,m.scale*(1-Z.smoothstep(x,a*.69,a)))}}for(const d of this.parts)for(const f of d)f.flush();this.patches=h}dispose(){this.group.removeFromParent();for(const e of this.parts)for(const t of e)t.mesh.dispose();this.patches.clear()}}const Qt=["primrose","anemone","asphodel","sage","litter"],Ft=2.39996323,go=new F(0,1,0),Le=(r,e,t)=>new F(Math.cos(r)*e,t,Math.sin(r)*e),Hh=[.112,.181,.024],As=[.078,.168,.026];function Uh(r){const e=[],t=[],s=[];let o=67+Qt.indexOf(r)*48641;const i=()=>((o=Math.imul(o,1664525)+1013904223|0)>>>0)/4294967296;function a(f,p,g=1){return e.push(f.x,f.y,f.z),t.push(p[0]*g,p[1]*g,p[2]*g),e.length/3-1}function l(f,p,g,m=Hh){const v=p.clone().sub(f).normalize(),u=new F(v.y,-v.x,0).normalize(),b=new F().crossVectors(v,u),x=e.length/3;for(let y=0;y<3;y++){const k=y*2.0943951,w=u.clone().multiplyScalar(g*Math.cos(k)).addScaledVector(b,g*Math.sin(k)),M=a(f.clone().add(w),m,.39);a(p.clone().addScaledVector(w,.65),m,1.08);const E=x+(2*y+2)%6;s.push(M,E,E+1,M,E+1,M+1)}}function n(f,p,g,m,v,u,b,x=1){const y=Le(p,1,0),k=Le(p+1.57079633,1,0),w=a(f,b,.31*x);for(let E=1;E<=2;E++){const P=E/3,O=u*(E===1?.71:1),C=f.clone().addScaledVector(y,g*P*(.65+.35*P)).addScaledVector(go,m*P+4*v*P*(1-P)),I=.45-i()*.9,S=a(C.clone().addScaledVector(k,-O).addScaledVector(go,-O*(.32+I)),b,(.39+.61*P)*x);a(C,b,(.83+.58*P)*x),a(C.clone().addScaledVector(k,O).addScaledVector(go,O*(I-.32)),b,(.47+.66*P)*x),E===1?s.push(w,S,S+1,w,S+1,S+2):s.push(S-3,S,S+1,S-3,S+1,S-2,S-2,S+1,S+2,S-2,S+2,S-1)}const M=a(f.clone().addScaledVector(y,g).addScaledVector(go,m),b,1.25*x);s.push(M-3,M,M-2,M-2,M,M-1)}function c(f,p,g,m,v,u=!1){const b=new F().crossVectors(p,go).normalize(),x=new F().crossVectors(p,b),y=a(f,[.86,.34,.028]),k=i()*6.283185,w=(u?.61:.51)*6.283185/g;for(let M=0;M<g;M++){const E=k+6.283185*M/g,P=m*(.87+.22*i()),O=(r==="asphodel"?.42:.17)+.18*i(),C=(S,V,_,j)=>a(f.clone().addScaledVector(b,Math.cos(E+S)*P*V).addScaledVector(x,Math.sin(E+S)*P*V).addScaledVector(p,_*P),v,j),I=C(-w,.68,O*.58,.86);u?(C(-w*.48,1,O,1.04),C(0,.82,O*.76,.97),C(w*.48,1,O,1.09),C(w,.68,O*.58,.86),s.push(y,I,I+1,y,I+1,I+2,y,I+2,I+3,y,I+3,I+4)):(C(0,1,O,1.06),C(w,.68,O*.58,.89),s.push(y,I,I+1,y,I+1,I+2))}}const h=new F(0,-.013,0);if(r==="primrose"){for(let f=0;f<13;f++)n(h,f*Ft,.089+.083*i(),.022+.054*i(),.036,.025+.013*i(),As,.67+.61*i());for(let f=0;f<6;f++){const p=f*Ft,g=Le(p,.023+.066*i(),.108+.068*i());l(h,g,.00172),c(g,Le(p,.42+.98*i(),1).normalize(),5,.024,[.986,.841,.323],!0)}}else if(r==="anemone")for(let f=0;f<3;f++){const p=f*Ft,g=Le(p,.044+.057*i(),.14+.087*i()),m=h.clone().lerp(g,.58);l(h,g,.00166);for(let v=0;v<3;v++){const u=p+v*2.0943951,b=m.clone().add(Le(u,.031,.009));n(m,u,.039,.012,.002,.003,As);for(let x=-1;x<=1;x++)n(b,u+.61*x,x?.039:.052,.012,.008,.01,As,.85+.3*i())}c(g,Le(p,.34+1.37*i(),1).normalize(),f===1?10:7,.026,f===1?[.196,.29,.88]:[.91,.889,.85])}else if(r==="asphodel"){for(let p=0;p<17;p++){const g=i();n(h,p*Ft,.083+.26*g,.54-.407*g+.074*i(),.126,.013,[.053,.111,.047],.65+.51*i())}const f=Le(.34,.119,.907);l(h,f,.0064);for(let p=0;p<22;p++){const g=p*Ft,m=p/22,v=h.clone().lerp(f,.62+.379*m),u=v.clone().add(Le(g,.067-.055*m,.013+.029*m));if(l(v,u,.0028,[.217,.226,.069]),p<14)c(u,Le(g,1,-.38+1.49*m).normalize(),6,.023,[.998,.963,.877]);else{const b=u.clone().add(Le(g,.014*(1-m),.022-.016*m));l(u,b,.0084-.003*m,[.841,.796,.562])}}}else if(r==="sage")for(let f=0;f<4;f++){const p=f*Ft,g=Le(p,.079+.113*i(),.372+.175*i());l(h,g,.0031);for(let m=0;m<6;m++){const v=p+m*1.570796,u=h.clone().lerp(g,.136+.077*m);for(const b of[v,v+Math.PI])n(u,b,.069+.043*i(),.044,.023,.019,[.088,.14,.067],.69+.38*i())}for(let m=0;m<5;m++){const v=h.clone().lerp(g,.609+.097*m);for(let u=0;u<4;u++){const b=p+m*1.57+u*1.570796,x=[.193,.153,.553],y=a(v,[.104,.094,.152]);a(v.clone().add(Le(b-.42,.015,.013)),x),a(v.clone().add(Le(b,.015,.022)),[.47,.411,.791]),a(v.clone().add(Le(b+.42,.015,.013)),x),a(v.clone().add(Le(b,.025,.004)),[.35,.312,.741]),s.push(y,y+1,y+2,y,y+2,y+3,y,y+3,y+4,y,y+4,y+1)}}}else{for(let g=0;g<22;g++){const m=Le(g*Ft,.35*i(),-.002);n(m,i()*6.283,.048+.064*i(),.004+.028*i(),.008+.017*i(),.011+.016*i(),g%3?[.137,.068,.018]:[.27,.191,.054],.56+.83*i())}const f=Le(.34,.201,.008),p=Le(3.27,.113,.016);l(f,p,.0067,[.125,.082,.041]),l(f.clone().lerp(p,.56),Le(2.42,.145,.041),.004,[.142,.1,.047])}const d=new je;return d.setIndex(s),d.setAttribute("position",new ue(e,3)),d.setAttribute("color",new ue(t,3)),d.computeVertexNormals(),d.computeBoundingBox(),d}class Gh{constructor(e){this.index=e}scans=new WeakMap;rocks=[];grid=new Map;pose=new ne;root=new F;tip=new F;local=new F;count=0;clear(){this.count=0,this.grid.clear()}include(e){if(!e.count)return;const{geometry:t}=e;let s=this.scans.get(t);s||this.scans.set(t,s=this.index(t));for(let o=0;o<e.count;o++){e.getMatrixAt(o,this.pose);const i=this.rocks[this.count++]??{profile:s,box:new yt,inverse:new ne};this.rocks[this.count-1]=i,i.profile=s,i.inverse.copy(this.pose).invert();const{min:a,max:l}=i.box.copy(s.box).applyMatrix4(this.pose).expandByScalar(.68);for(let n=Math.floor(a.x/4);n<=Math.floor(l.x/4);n++)for(let c=Math.floor(a.z/4);c<=Math.floor(l.z/4);c++){const h=65536*c+n;let d=this.grid.get(h);d||this.grid.set(h,d=[]),d.push(i)}}}blocked(e,t,s){const o=this.root.setFromMatrixPosition(e),i=this.grid.get(Math.floor(o.x/4)+65536*Math.floor(o.z/4));if(!i)return!1;const a=this.tip.set(s,t,s*.35).applyMatrix4(e);for(const{box:l,inverse:n,profile:c}of i)if(l.containsPoint(o))for(let h=0;h<3;h++){const d=this.local.lerpVectors(o,a,.5*h).applyMatrix4(n);if(d.y<c.elevation(d.x,d.z,-1/0)+.011)return!0}return!1}prune(e,t,s){const o=e.instanceMatrix.array,i=e.instanceColor?.array;let a=0;for(let l=0;l<e.count;l++)this.blocked(this.pose.fromArray(o,16*l),t,s)||(a!==l&&(o.copyWithin(16*a,16*l,16*l+16),i?.copyWithin(3*a,3*l,3*l+3)),a++);e.count=a}}function Vh(r,e,t,s){const o=.47+.223*Math.sin(r*.697+t*.521+.89*Math.sin(t*1.12))+.237*Math.cos(e*.813-t*.72+r*.27)+.137*Math.sin(t*3.17-r*1.99+e*1.27);return Z.smoothstep(o,.173,.72)*Z.smoothstep(s,.215,.759)*Z.smoothstep(e,89,201)*(1-Z.smoothstep(e,726,954))}function qh(){const r=[],e=[],t=[];let s=90531;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;for(let a=0;a<81;a++){const l=a*2.39996+.41*o(),n=Math.cos(l),c=Math.sin(l),h=o(),d=.067+.174*h+.075*o(),f=.142+.141*o()-.051*h,p=.097+.139*o(),g=.0019+.0033*o(),m=.021+.137*o(),v=1.25*o()-.68,u=a%11===0,b=u?.137:.32+.265*o(),x=u?.157:.174+.168*o(),y=u?.046:.047+.079*o(),k=r.length/3;for(const w of[0,.36,.75,1]){const M=m+d*w*(.21+.79*w),E=n*M+p*w*w,P=c*M+.053*w*w,O=-.087+(f+.087)*w-h*f*.86*w*w*w*w,C=g*(1-.972*w*w),I=.054+1.334*w*w;for(const S of[-C,C])r.push(E-S*(c-w*v*n),O+w*v*S,P+S*(n+w*v*c)),e.push(b*I,x*I,y*I)}for(let w=k;w<k+6;w+=2)t.push(w,w+1,w+2,w+2,w+1,w+3)}const i=new je;return i.setIndex(t),i.setAttribute("position",new ue(r,3)),i.setAttribute("color",new ue(e,3)),i.computeVertexNormals(),i}function $h(){const r=[],e=[],t=[];let s=18313;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296,i=(h,d,f,p,g=.227,m=.186,v=.061)=>(r.push(h,d,f),e.push(g*p,m*p,v*p),r.length/3-1),a=i(0,-.092,0,.11),l=i(0,.247,0,.4),n=23;for(let h=0;h<n;h++){const d=h*(Math.PI*2/n),f=.211+.046*o(),p=f*Math.cos(d),g=f*Math.sin(d)*.816,m=i(p,.076+.083*o(),g,.21+.29*o());i(p*.661,-.08,g*.661,.09);const v=h===n-1?2:m+2;t.push(a,m+1,v+1,m+1,m,v,m+1,v,v+1,m,l,v)}for(let h=0;h<97;h++){const d=h*2.39996,f=Math.sin(d),p=Math.cos(d),g=.298*Math.sqrt((h+.5)/97)*(.81+o()*.265),m=.119+.129*Math.sqrt(1-h/97)+.061*o(),v=.36+.92*o(),u=i(f*g*.39,-.021,p*g*.39,.118),b=f*g+.023*v,x=p*g*.849;for(let y=0;y<4;y++){const k=d+2.39996*y,w=Math.cos(k),M=Math.sin(k),E=.018+.024*o(),P=y>0||o()<.38,O=P?m-.027-.061*o():m+.023+.026*o(),C=b+w*E,I=x+M*E,S=.008+.024*o(),V=i(C-S*M,O-S,I+S*w,v*.43);i(C+S*M,O-S,I-S*w,v*.76),P?i(C+w*S,O+.009,I+M*S,v*1.63,.218,.195,.071):i(C+w*S,O+.013,I+M*S,v,.795,.657,.389),t.push(u,V,V+1,V,V+2,V+1),P||(i(C-w*S,O+.004,I-M*S,v,.611,.459,.22),t.push(V,V+2,V+3,V+3,V+2,V+1))}}const c=new je;return c.setIndex(t),c.setAttribute("position",new ue(r,3)),c.setAttribute("color",new ue(e,3)),c.computeVertexNormals(),c}const Es=[-1384.2,491.17],Ps=[[-1064,1560],[-996,1492],[-992,1484],[-992,1438],[-908,1438],[-914,1426],[-910,1426],[-912,1422],[-910,1422],[-914,1414],[-910,1414],[-912,1410],[-910,1410],[-918,1394],[-914,1392],[-916,1388],[-912,1386],[-930,1350],[-930,1348],[-932,1344],[-932,1342],[-936,1334],[-944,1326],[-952,1310],[-954,1308],[-952,1306],[-950,1302],[-952,1298],[-950,1298],[-942,1282],[-944,1282],[-952,1286],[-958,1286],[-962,1284],[-964,1282],[-974,1262],[-976,1260],[-992,1252],[-998,1246],[-1e3,1242],[-998,1242],[-1e3,1238],[-998,1238],[-1e3,1234],[-1024,1210],[-1028,1208],[-1034,1208],[-1042,1204],[-1058,1188],[-1064,1176],[-1068,1172],[-1072,1164],[-1072,1162],[-1080,1146],[-1088,1142],[-1096,1142],[-1092,1140],[-1096,1140],[-1104,1144],[-1100,1140],[-1104,1142],[-1102,1140],[-1104,1140],[-1102,1138],[-1104,1138],[-1102,1136],[-1104,1136],[-1102,1134],[-1104,1134],[-1100,1130],[-1104,1128],[-1106,1124],[-1106,1118],[-1104,1114],[-1100,1118],[-1100,1116],[-1098,1118],[-1098,1116],[-1096,1118],[-1088,1122],[-1080,1122],[-1084,1120],[-1082,1120],[-1086,1118],[-1088,1116],[-1086,1116],[-1088,1114],[-1086,1114],[-1088,1112],[-1086,1112],[-1088,1110],[-1086,1110],[-1088,1108],[-1086,1108],[-1088,1106],[-1086,1106],[-1088,1104],[-1086,1104],[-1088,1102],[-1086,1102],[-1088,1100],[-1086,1100],[-1088,1098],[-1082,1098],[-1078,1096],[-1082,1094],[-1088,1088],[-1086,1088],[-1088,1084],[-1084,1082],[-1086,1078],[-1082,1074],[-1078,1076],[-1076,1078],[-1076,1076],[-1074,1078],[-1074,1076],[-1070,1078],[-1066,1074],[-1062,1072],[-1064,1072],[-1062,1068],[-1062,1046],[-1064,1042],[-1064,1038],[-1068,1030],[-1088,1010],[-1092,1008],[-1094,1008],[-1098,1006],[-1106,998],[-1110,996],[-1112,994],[-1114,990],[-1120,984],[-1128,980],[-1136,964],[-1140,962],[-1142,962],[-1146,964],[-1152,970],[-1160,974],[-1170,974],[-1166,972],[-1170,972],[-1166,970],[-1168,970],[-1164,968],[-1176,968],[-1172,966],[-1174,966],[-1170,964],[-1190,964],[-1198,960],[-1196,960],[-1200,958],[-1208,950],[-1212,942],[-1200,948],[-1196,948],[-1200,944],[-1198,944],[-1208,934],[-1204,936],[-1206,934],[-1208,930],[-1206,932],[-1208,928],[-1204,932],[-1206,928],[-1204,930],[-1206,926],[-1200,932],[-1188,938],[-1184,938],[-1188,934],[-1190,930],[-1184,930],[-1180,928],[-1182,926],[-1178,924],[-1176,924],[-1172,922],[-1168,922],[-1172,920],[-1170,920],[-1174,918],[-1168,918],[-1164,916],[-1158,910],[-1162,902],[-1164,902],[-1168,900],[-1174,900],[-1178,898],[-1180,898],[-1180,896],[-1184,898],[-1184,896],[-1182,892],[-1184,892],[-1182,890],[-1184,890],[-1182,888],[-1186,886],[-1190,878],[-1188,874],[-1188,868],[-1186,870],[-1186,868],[-1184,870],[-1184,868],[-1182,870],[-1182,868],[-1180,870],[-1180,868],[-1178,870],[-1178,862],[-1176,866],[-1176,862],[-1174,866],[-1174,862],[-1170,870],[-1166,872],[-1162,870],[-1166,868],[-1166,864],[-1168,860],[-1162,860],[-1164,856],[-1160,858],[-1156,856],[-1158,854],[-1158,852],[-1156,848],[-1158,844],[-1158,842],[-1156,844],[-1156,842],[-1152,846],[-1154,842],[-1152,844],[-1154,840],[-1152,842],[-1144,838],[-1142,836],[-1136,824],[-1144,828],[-1148,826],[-1146,822],[-1150,818],[-1162,812],[-1166,804],[-1166,792],[-1172,780],[-1170,782],[-1174,774],[-1176,772],[-1180,776],[-1178,772],[-1182,776],[-1180,772],[-1184,776],[-1182,772],[-1184,774],[-1192,778],[-1194,776],[-1190,774],[-1188,772],[-1192,774],[-1194,772],[-1190,770],[-1188,766],[-1192,768],[-1194,766],[-1190,764],[-1194,762],[-1198,758],[-1196,756],[-1196,750],[-1194,746],[-1192,744],[-1190,740],[-1190,728],[-1194,720],[-1194,714],[-1198,706],[-1200,704],[-1204,696],[-1204,686],[-1208,678],[-1208,680],[-1210,678],[-1210,680],[-1212,678],[-1216,676],[-1212,684],[-1216,680],[-1214,684],[-1218,680],[-1216,684],[-1220,680],[-1218,684],[-1222,680],[-1226,678],[-1228,678],[-1226,680],[-1228,680],[-1226,682],[-1224,686],[-1224,690],[-1226,688],[-1226,690],[-1230,686],[-1234,684],[-1238,684],[-1242,682],[-1242,684],[-1246,682],[-1252,676],[-1256,668],[-1256,660],[-1258,664],[-1260,660],[-1264,668],[-1264,676],[-1266,672],[-1266,676],[-1268,672],[-1268,676],[-1272,678],[-1278,678],[-1274,676],[-1276,676],[-1274,674],[-1276,674],[-1274,672],[-1272,668],[-1272,666],[-1274,668],[-1274,660],[-1278,652],[-1278,650],[-1284,638],[-1284,640],[-1294,620],[-1300,614],[-1298,618],[-1302,614],[-1304,610],[-1304,606],[-1306,602],[-1306,604],[-1308,600],[-1308,602],[-1310,598],[-1314,596],[-1314,602],[-1312,606],[-1320,602],[-1322,600],[-1320,604],[-1326,598],[-1330,590],[-1334,586],[-1338,584],[-1342,584],[-1346,582],[-1348,578],[-1350,576],[-1362,570],[-1358,568],[-1362,566],[-1360,562],[-1364,564],[-1360,556],[-1364,558],[-1362,556],[-1366,558],[-1364,556],[-1368,558],[-1364,554],[-1368,556],[-1370,554],[-1368,554],[-1364,550],[-1360,548],[-1344,532],[-1348,534],[-1346,532],[-1350,534],[-1348,532],[-1352,534],[-1350,532],[-1366,540],[-1364,538],[-1368,540],[-1366,538],[-1370,540],[-1368,538],[-1372,540],[-1368,536],[-1372,538],[-1370,536],[-1374,538],[-1372,536],[-1376,538],[-1374,536],[-1378,538],[-1376,536],[-1384,540],[-1392,540],[-1388,538],[-1390,538],[-1386,536],[-1388,536],[-1392,534],[-1388,532],[-1386,528],[-1386,526],[-1372,498]],qo=new Map;for(let r=1;r<Ps.length;r++){const[e,t]=Ps[r-1],[s,o]=Ps[r],i=s-e,a=o-t,l={x:e,z:t,dx:i,dz:a,inv:1/(i*i+a*a)};for(let n=Math.floor((Math.min(e,s)-6)/16);n<=Math.floor((Math.max(e,s)+6)/16);n++)for(let c=Math.floor((Math.min(t,o)-6)/16);c<=Math.floor((Math.max(t,o)+6)/16);c++){const h=n+65536*c;qo.has(h)||qo.set(h,[]),qo.get(h).push(l)}}function Bh(r,e,t){if(r>-850||r<-1550||e<420||e>1610)return!1;if(Math.abs(r-Es[0])<3&&Math.hypot(r-Es[0],e-Es[1])<.61+t)return!0;const s=qo.get(Math.floor(r/16)+65536*Math.floor(e/16));if(!s)return!1;const o=.69+t;for(const i of s){const a=r-i.x,l=e-i.z,n=Math.max(0,Math.min(1,(a*i.dx+l*i.dz)*i.inv));if((a-n*i.dx)**2+(l-n*i.dz)**2<o*o)return!0}return!1}function Wh(){const r=[],e=[],t=[],s=(i,a,l,n,c,h)=>(r.push(i,a,l),e.push(n,c,h),r.length/3-1);for(let i=0;i<5;i++){const a=i*2.4,l=Math.cos(a),n=Math.sin(a),c=l*.14,h=n*.14,d=.31+.14*Math.sin(3.87*i),f=s(c*.55,-.02,h*.55,.021,.033,.006);s(c*.55+n*.008,-.02,h*.55-l*.008,.053,.092,.017),s(c+n*.004,d,h-l*.004,.17,.25,.035),s(c,d,h,.14,.23,.023),t.push(f,f+1,f+2,f,f+2,f+3);for(const g of[-1,1]){const m=g*n,v=-g*l,u=s(c*.61,d*.15,h*.61,.031,.094,.019);s(c+m*.061+l*.037,d*.38,h+v*.061+n*.037,.091,.21,.045),s(c+m*.134,d*.54,h+v*.134,.185,.32,.074),s(c+m*.061-l*.037,d*.38,h+v*.061-n*.037,.118,.25,.048),t.push(u,u+1,u+2,u,u+2,u+3)}const p=s(c,d,h,.91,.44,.035);for(let g=0;g<5;g++){const m=g*1.256637+a,v=(b,x)=>s(c+Math.cos(b)*x,d+.011+.006*Math.cos(b-a),h+Math.sin(b)*x,.94,.91,.82),u=v(m-.41,.026);v(m,.033),v(m+.41,.026),t.push(p,u,u+1,p,u+1,u+2)}}const o=new je;return o.setIndex(t),o.setAttribute("position",new ue(r,3)),o.setAttribute("color",new ue(e,3)),o.computeVertexNormals(),o}function Kh(){const r=[],e=[],t=[];for(let o=0;o<19;o++){const i=o*2.39996,a=Math.cos(i),l=Math.sin(i),n=o%6===0,c=n?.11+.057*a:.18+.22*(1+Math.sin(o*3.17+.3)),h=(n?1.04:.78)+.15*Math.cos(o*13.8),d=n?.007:.012+.007*l,f=n||o%3===1,p=r.length/3;for(let g=0;g<5;g++){const m=g*.25,v=.108+c*m*m,u=.24+.76*m,b=-.106+m*(h+.106)-(n?0:c*.78*m**3),x=d*(n?g===4?.49:1:1-.96*m*m);for(const y of[-1,1])r.push(a*v-l*x*y,b,l*v+a*x*y),e.push(u*(f?.58:.23),u*(f?.365:.322),u*(f?.119:.072));if(g){const y=p+g*2;t.push(y-2,y-1,y,y,y-1,y+1)}}if(n){const g=(.108+c)*a,m=(.108+c)*l;for(let v=0;v<2;v++){const u=r.length/3,b=v?a:l,x=v?l:-a;r.push(g,h-.041,m,g+.019*b,h+.031,m+.019*x,g+.034*a,h+.176,m+.034*l,g-.019*b,h+.041,m-.019*x),e.push(.17,.082,.032,.39,.21,.083,.76,.53,.26,.46,.31,.088),t.push(u,u+1,u+2,u,u+2,u+3)}}}const s=new je;return s.setIndex(t),s.setAttribute("position",new ue(r,3)),s.setAttribute("color",new ue(e,3)),s.computeVertexNormals(),s}function Yh(){const r=[],e=[],t=[];let s=97432;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;for(let a=0;a<62;a++){const l=2.399963*a+.4*o(),n=Math.cos(l),c=Math.sin(l),h=o(),d=a%14===0,f=d?.42+.18*o():.15+.193*o()+.067*(1-h),p=d?.046+.041*o():.058+.23*h+.058*o(),g=d?.004:.005+o()*.008,m=.036*o(),v=o()*1.2-.6,u=!d&&o()>.71,b=.49+o()*.73,x=u?[.185,.225,.057]:[.424+.18*h,.315,.094+.054*h];for(let y=0;y<=4;y++){const k=.25*y,w=g*(1-(d?.33:.973)*k*k),M=m+p*k*(.35+.65*k),E=-.049+(f+.049)*k-(d?0:h*f*.76*k*k*k),P=(.129+1.18*k)*b,O=M*n+.024*k*k,C=M*c,I=r.length/3;for(const S of[-1,1])r.push(O-S*w*(c-v*n*k),E+S*w*v*k,C+S*w*(n+v*c*k)),e.push(P*x[0],P*x[1],P*x[2]);if(y&&t.push(I-2,I-1,I,I,I-1,I+1),d&&y===4)for(let S=0;S<7;S++){const V=S*2.39996,_=Math.cos(V),j=Math.sin(V),z=r.length/3,L=f-.029+.0039*S;r.push(O,L,C,O+.009*_-.004*j,L+.019,C+.009*j+.004*_,O+.021*_,L+.059,C+.021*j,O+.009*_+.004*j,L+.019,C+.009*j-.004*_),e.push(.168,.112,.035,.48,.34,.109,.76,.58,.23,.33,.22,.061),t.push(z,z+1,z+2,z,z+2,z+3)}}}const i=new je;return i.setIndex(t),i.setAttribute("position",new ue(r,3)),i.setAttribute("color",new ue(e,3)),i.computeVertexNormals(),i}function Xh(){const r=[],e=[],t=[];let s=673;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;for(let a=0;a<79;a++){const l=2.399963*a,n=.227*Math.sqrt((a+o())/79),c=n*Math.cos(l),h=n*Math.sin(l),d=6.283185*o(),f=.034+.057*o(),p=.0014+.0027*o(),g=o()<.68?.58:.17,m=.012+.037*o(),v=.011*o(),u=o()>.889,b=r.length/3,x=.82+.37*o(),y=Math.cos(d),k=Math.sin(d);for(let w=0;w<3;w++){const M=w*.5,E=m*M*M,P=x*(w===0?.21:w===1?.75:1.42);for(const O of[-1,1]){const C=p*O*(w===2?g:1-.25*M);r.push(c+E*y-C*k+v*M,f*M-.006,h+E*k+C*y),e.push(P*(u?.297:.132),P*(u?.251:.22),P*(u?.08:.039))}}t.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4,b+4,b+3,b+5)}const i=new je;return i.setIndex(t),i.setAttribute("position",new ue(r,3)),i.setAttribute("color",new ue(e,3)),i.computeVertexNormals(),i}function Qh(){const r=[],e=[],t=[];let s=877;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;for(let a=0;a<11;a++){const l=a*2.39996323,n=.391*Math.sqrt((a+o())/11),c=n*Math.cos(l),h=n*Math.sin(l),d=.46+.64*o(),f=o();for(let p=0;p<6;p++){const g=p*2.4+l+.47*o(),m=Math.cos(g),v=Math.sin(g),u=p===0&&a%4===0,b=u||f>.83||o()>.848,x=.084*o(),y=u?.11+.053*o():.075+.213*o(),k=d*(u?1.04:.346+.429*o()),w=u?.034:.114+.47*o(),M=u?.0027:.0025+.0045*o(),E=1.84*(o()-.5),P=b?[.437,.339,.142]:[.129+.048*f,.232+.046*f,.037+.026*f],O=.57+.78*o();for(let C=0;C<=4;C++){const I=C/4,S=x+y*(.214*I+.786*I*I),V=Math.sin(g+E*I),_=Math.cos(g+E*I),j=-.058*(1-I)+k*I*(1-w*I*I),z=M*(1-(u?.56:.967)*I*I),L=O*(.094+1.23*I*(1.39-.47*I)),N=c+m*S,D=h+v*S,G=r.length/3;for(const H of[-1,1])r.push(N-H*z*V,j,D+H*z*_),e.push(L*P[0],L*P[1],L*P[2]);if(C&&t.push(G-2,G-1,G,G,G-1,G+1),u&&C===4)for(let H=0;H<6;H++){const W=r.length/3,te=H*.0125,J=H%2?1:-1,ee=N+te*m*.243,fe=D+te*v*.243,ie=J*(.015-.0012*H);r.push(ee,j+te,fe,ee+m*.008-v*ie*.64,j+te+.016,fe+v*.008+m*ie*.64,ee+m*.005-v*ie,j+te+.034,fe+v*.005+m*ie,ee-m*.006-v*ie*.64,j+te+.015,fe-v*.006+m*ie*.64),e.push(.26,.177,.054,.51,.363,.16,.71,.582,.31,.566,.403,.141),t.push(W,W+1,W+2,W,W+2,W+3)}}}}const i=new je;return i.setIndex(t),i.setAttribute("position",new ue(r,3)),i.setAttribute("color",new ue(e,3)),i.computeVertexNormals(),i}class Ds{layers=[];blocks=new Map;water=[];yards=new Map;constructor(e=[]){for(const{position:[t,,s],yaw:o}of e){const i={x:t,z:s,c:Math.cos(o),s:Math.sin(o)};for(let a=Math.floor((t-26)/64);a<=Math.floor((t+26)/64);a++)for(let l=Math.floor((s-26)/64);l<=Math.floor((s+26)/64);l++){const n=a+65536*l,c=this.yards.get(n)??[];c.push(i),this.yards.set(n,c)}}}occupied(e,t,s,o){if(Bh(e,t,o))return!0;const i=this.yards.get(Math.floor(e/64)+65536*Math.floor(t/64));if(i)for(const a of i){const l=e-a.x,n=t-a.z;if(Math.abs(l*a.c-n*a.s)<14.08+o&&Math.abs(l*a.s+n*a.c)<13.14+o)return!0}for(const a of this.water)if(a.elevation(e,t,-1/0)>s-.018)return!0;return!1}nearby(e,t){return this.layers.some(s=>s.nearby(e,t))}add(e,t="MT_terrain"){e.updateWorldMatrix(!0,!0),e.traverse(s=>{if(!(s instanceof ke)||(t==="MT_terrain"&&s.material.name==="MT_rill"&&this.water.push(new Ws(s.geometry,s.matrixWorld)),s.material.name!==t))return;const o=new Ws(s.geometry,s.matrixWorld),{min:i,max:a}=o.box;this.layers.push(o);for(let l=Math.floor(i.x/256);l<=Math.floor(a.x/256);l++)for(let n=Math.floor(i.z/256);n<=Math.floor(a.z/256);n++){const c=l+65536*n;let h=this.blocks.get(c);h||this.blocks.set(c,h=[]),h.push(o)}})}elevation(e,t,s){let o=-1/0;const i=this.blocks.get(Math.floor(e/256)+65536*Math.floor(t/256));if(i)for(let a=0;a<i.length;a++)o=i[a].elevation(e,t,o,s);return o}}class Ws{starts;ids;bounds;xMin;zMin;columns;group;triangles;cell;box;constructor(e,t,s=1){const o=e.getAttribute("position"),i=e.index,a=(i?.count??o.count)/3,l=new F,n=l.clone(),c=l.clone();e.boundingBox||e.computeBoundingBox(),this.box=e.boundingBox.clone().applyMatrix4(t);const h=this.box.getSize(l),d=Math.sqrt(13*h.x*h.z/Math.max(1,a));this.cell=h.x>16e3?128:h.z>16e3?42:Z.clamp(d,s,16),this.xMin=Math.floor(this.box.min.x/this.cell),this.zMin=Math.floor(this.box.min.z/this.cell);const f=a?Math.floor(this.box.max.x/this.cell)-this.xMin+1:0,p=a?Math.floor(this.box.max.z/this.cell)-this.zMin+1:0,g=this.group=Math.max(1,Math.ceil(Math.sqrt(f*p/Math.max(1,2*a)))),m=this.columns=Math.ceil(f/g),v=this.starts=new Uint32Array(m*Math.ceil(p/g)+1),u=Math.max(f,p)<=65536?Uint16Array:Uint32Array,b=new u(a*4);g>1&&(this.bounds=b);const x=(M,E)=>M.fromBufferAttribute(o,i?i.getX(E):E).applyMatrix4(t),y=this.triangles=new Float32Array(a*10);for(let M=0;M<a;M++){x(l,M*3),x(n,M*3+1),x(c,M*3+2);const E=Math.max(0,Math.floor(Math.min(l.x,n.x,c.x)/this.cell)-this.xMin),P=Math.min(f-1,Math.floor(Math.max(l.x,n.x,c.x)/this.cell)-this.xMin),O=Math.max(0,Math.floor(Math.min(l.z,n.z,c.z)/this.cell)-this.zMin),C=Math.min(p-1,Math.floor(Math.max(l.z,n.z,c.z)/this.cell)-this.zMin);if(E>P||O>C)continue;n.sub(l),c.sub(l);const I=n.x*c.z-c.x*n.z;if(Math.abs(I)<1e-6)continue;const S=M*10;l.toArray(y,S),n.toArray(y,S+3),c.toArray(y,S+6),y[S+9]=1/I;const V=4*M;b[V]=E,b[V+1]=P,b[V+2]=O,b[V+3]=C;for(let _=Math.floor(O/g);_<=Math.floor(C/g);_++)for(let j=Math.floor(E/g);j<=Math.floor(P/g);j++)v[_*m+j]++}let k=0;for(let M=0;M<v.length;M++)k+=v[M],v[M]=k;const w=this.ids=a<=65536?new Uint16Array(k):new Uint32Array(k);for(let M=a-1;M>=0;M--){if(y[M*10+9]===0)continue;const E=4*M,P=Math.floor(b[E]/g),O=Math.floor(b[E+1]/g),C=Math.floor(b[E+2]/g),I=Math.floor(b[E+3]/g);for(let S=C;S<=I;S++)for(let V=P;V<=O;V++)w[--v[S*m+V]]=M}}nearby(e,t){return this.box.distanceToPoint(e)<t}elevation(e,t,s,o){const i=this.box;if(e<i.min.x||e>i.max.x||t<i.min.z||t>i.max.z)return s;const a=Math.floor(e/this.cell)-this.xMin,l=Math.floor(t/this.cell)-this.zMin,n=Math.floor(l/this.group)*this.columns+Math.floor(a/this.group),c=this.triangles,h=this.bounds,d=this.starts[n+1];for(let f=this.starts[n];f<d;f++){const p=this.ids[f];if(h){const k=p*4;if(a<h[k]||a>h[k+1]||l<h[k+2]||l>h[k+3])continue}const g=p*10,m=e-c[g],v=t-c[g+2],u=c[g+9],b=(m*c[g+8]-v*c[g+6])*u;if(b<-2e-5||b>1.00002)continue;const x=(v*c[g+3]-m*c[g+5])*u;if(x<-2e-5||b+x>1.00002)continue;const y=c[g+1]+b*c[g+4]+x*c[g+7];y<=s||(s=y,o?.set((c[g+5]*c[g+7]-c[g+4]*c[g+8])*u,1,(c[g+6]*c[g+4]-c[g+3]*c[g+7])*u).normalize())}return s}}function Ls(r=!1){const e=new je,t=[],s=[],o=[],i=[];let a=734;const l=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296,n=r?8:3;for(let c=0;c<n;c++){const h=c*2.3999,d=Math.cos(h),f=Math.sin(h),p=r?.54:.62,g=r?.32:.116,m=t.length/3,v=.73+l()*.36;for(const u of[0,1])for(const b of[-1,1]){const x=u===0?.06:g;t.push(d*p*b+f*x,u===0?-.12:r?.75+l()*.48:.37+l()*.25,f*p*b-d*x),s.push((r?0:.5)+(b>0?.493:.007),r?u?.49:.008:u?.234:.009);const y=(u===0?.21:1.32)*v;o.push(y*(r?.69:1.14),y,y*(r?.71:.87))}i.push(m,m+1,m+2,m+2,m+1,m+3)}return e.setAttribute("position",new ue(t,3)),s.length&&e.setAttribute("uv",new ue(s,2)),e.setAttribute("color",new ue(o,3)),e.setIndex(i),e.computeVertexNormals(),e}function Zh(){const r=new lr(1,0),e=r.getAttribute("position"),t=[];for(let s=0;s<e.count;s++){const o=e.getX(s),i=e.getY(s),a=e.getZ(s),l=.95+.22*Math.sin(32*o+2.17*i+4.15*a);e.setXYZ(s,o*l+.27*i,i*(.52+.12*a),a*l*.73);const n=.67+Math.max(0,i)*.53;t.push(n,n,n)}return r.setAttribute("color",new ue(t,3)),r.computeVertexNormals(),r}class Ge{constructor(e,t,s,o=!1){this.limit=s,this.shared=o,this.mesh=new ze(e,t,s),this.mesh.name="Pelennor · "+t.name,this.mesh.instanceMatrix.setUsage(it),this.mesh.setColorAt(0,this.color),this.mesh.instanceColor.setUsage(it),this.mesh.frustumCulled=!1,this.mesh.receiveShadow=!0,this.mesh.layers.enable(2),(t.name==="MT_tufts"||t.name==="MT_bushes")&&this.mesh.layers.enable(4),["MT_shingle","MT_blades","MT_moss","MT_boulder"].includes(t.name)&&this.mesh.layers.enable(1),this.mesh.count=0}mesh;color=new Ce;transform=new ne;up=new F(0,1,0);scale=new F;spin=new Dt;align=new Dt;add(e,t,s,o,i,a,l,n){const c=this.mesh;if(c.count>=this.limit)return;const h=c.count*16,d=c.instanceMatrix.array,f=o*Math.sin(a),p=o*Math.cos(a);d[h+1]=d[h+4]=d[h+6]=d[h+9]=0,d[h]=p,d[h+2]=f,d[h+5]=i,d[h+8]=-f,d[h+10]=p,d[h+12]=e,d[h+13]=t,d[h+14]=s,d[h+15]=1,this.color.setRGB(n*(.74+l*.51),n*(1.03-l*.12),n*(1.055-l*.26)),c.setColorAt(c.count++,this.color)}stone(e,t,s,o,i,a,l,n){const c=this.mesh;c.count>=this.limit||(this.spin.setFromAxisAngle(this.up,a),this.align.setFromUnitVectors(this.up,l).multiply(this.spin),this.transform.makeRotationFromQuaternion(this.align).scale(this.scale.set(o,i,o)).setPosition(e,t,s),c.setMatrixAt(c.count,this.transform),c.setColorAt(c.count++,this.color.setRGB(n,n,n)))}upload(){const e=this.mesh;e.visible=e.count>0;for(const t of[e.instanceMatrix,e.instanceColor])t.clearUpdateRanges(),t.addUpdateRange(0,e.count*t.itemSize),t.needsUpdate=!0}dispose(){this.shared||this.mesh.geometry.dispose(),this.mesh.dispose()}}class Jh{group=new vt;ground;woodland=0;lawns=new Ds;paving=new Ds;flowers;herbs;sedges;alpine;fescue;cushion;sward;turf;eye=new Lh;pasture;woods;road;talus;lastGarden=!1;firstMeadow=!0;firstPatch=!0;bands;stones=[];contact=new Gh(e=>new Ws(e,new ne,.046));cliffs=[];normal=new F;lastX=1/0;lastZ=1/0;lod;constructor(e,t,s,o,i,a){this.ground=new Ds(i),this.woods=new Ih(e,t.texture("ithilien"),this.ground,a),this.bands=[new Ge(Ls(!1),t.get("tufts"),21600),new Ge(Qh(),t.get("blades"),5200),new Ge(Ls(!0),t.get("bushes"),1800),new Ge(Zh(),t.get("shingle"),8100)],this.sward=new Ge(Xh(),t.get("blades"),2120),this.sward.mesh.name="Court of the Fountain · short grass",this.sedges=new Ge(Kh(),t.get("herbs"),560),this.sedges.mesh.name="Anduin · sedge",this.alpine=new Ge(Yh(),t.get("herbs"),536),this.alpine.mesh.name="Mindolluin · fell grass",this.alpine.mesh.layers.enable(1),this.fescue=new Ge(qh(),t.get("fescue"),6144),this.fescue.mesh.name="Mindolluin · fescue",this.fescue.mesh.layers.enable(1),this.cushion=new Ge($h(),t.get("fescue"),712),this.cushion.mesh.name="Mindolluin · rock garden",this.cushion.mesh.layers.enable(1),this.group.add(this.fescue.mesh,this.cushion.mesh),this.eye.add(this.cushion.mesh),this.eye.add(this.fescue.mesh),this.flowers=Object.fromEntries(Qt.map(l=>{const n=new Ge(Uh(l),t.get("herbs"),l==="sage"||l==="asphodel"?420:850);return n.mesh.name="Ithilien · "+l,l!=="litter"&&n.mesh.layers.enable(1),this.group.add(n.mesh),this.eye.add(n.mesh),[l,n]})),this.herbs=new Ge(Wh(),t.get("herbs"),820),this.turf=new Ge(Ls(!1),t.get("pasture"),46080),this.pasture=new Rh(this.ground,this.turf),this.talus=new Ph(this.ground,t.get("mountain")),e.add(this.talus.mesh),this.road=new Tl(this.ground,t.get("terrain")),this.group.add(this.turf.mesh,this.road.group),this.group.add(this.herbs.mesh,this.sedges.mesh,this.alpine.mesh,this.sward.mesh),o&&this.lawns.add(o,"MT_garden");for(const l of s){this.ground.add(l),this.paving.add(l,"MT_paving");for(const n of l.children)n.name==="Exposed_strata_of_Mindolluin"&&this.cliffs.push(n)}for(const l of this.bands)this.group.add(l.mesh);for(const l of[this.bands[1],this.herbs,this.sward,this.alpine,this.sedges])this.eye.add(l.mesh);e.add(this.group),this.group.visible=!1}refine(e){if(!(this.bands.length>4)){this.woods.refine(e);for(const[t,s]of[["fern",512],["hedge",480],["grass",1370]]){const o=e.getObjectByName(t);if(!(o instanceof ke))throw Error("Missing woodland mesh "+t);const i=new Ge(o.geometry,o.material,s,!0);this.bands.push(i),this.group.add(i.mesh),this.eye.add(i.mesh)}for(const t of["moss_0","moss_2","moss_3","boulder_0"]){const s=e.getObjectByName(t);if(!(s instanceof ke))throw Error("Missing stone "+t);const o=new Ge(s.geometry,s.material,224,!0);this.stones.push(o),this.group.add(o.mesh),this.eye.add(o.mesh)}this.lod=void 0}}update(e,t){const s=e.position;if(this.cliffs.length&&s.x<-349&&s.x>-2600&&s.z>-1980&&s.z<1380&&s.y<1660){for(const y of this.cliffs)this.ground.add(y,"MT_rock");this.cliffs.length=0}this.talus.update(s,t),this.woods.update(s,t);const o=Math.round(s.x/4)*4,i=Math.round(s.z/4)*4,a=Math.hypot(o,i)<303,l=a?-1/0:this.ground.elevation(s.x,s.z),n=s.y-l,c=this.lawns.nearby(s,38),h=c||!a&&n<49&&n>-3&&l<1460;this.group.visible=h;const d=h&&t!=="low"&&!c?this.woods.shade(s.x,s.z):-1;if(this.woodland=d>0?Z.smoothstep(d,0,.12)*(.54+.46*d)*(1-Z.smoothstep(n,5,24)):0,h?(this.pasture.update(s,t,!c),this.road.update(s,t)):n>=49&&n<137&&l<1460&&(this.road.update(s,t,!0),this.firstMeadow&&n<73?(this.pasture.update(s,t,!0),this.firstMeadow=!1):this.pasture.prepare(s,t)),h)c||(this.firstMeadow=this.firstPatch=!1);else{if(!this.firstPatch||n<73||n>=88||l>=1460)return;this.firstPatch=!1}if(this.lastX===o&&this.lastZ===i&&t===this.lod&&this.lastGarden===c){this.eye.update(e,!1);return}this.lastX=h?o:1/0,this.lastZ=i,this.lod=t;const[f,p,g,m,v,u,b]=this.bands;for(const y of Qt)this.flowers[y].mesh.count=0;for(const y of this.bands)y.mesh.count=0;for(const y of this.stones)y.mesh.count=0;this.herbs.mesh.count=0,this.sedges.mesh.count=0,this.alpine.mesh.count=0,this.fescue.mesh.count=0,this.cushion.mesh.count=0,this.sward.mesh.count=0,this.lastGarden=c,c||this.road.gravel(o,i,m.add.bind(m));const x=t==="low"?.36:t==="high"?1:.75;for(let y=-16;y<=16;y++)for(let k=-16;k<=16;k++){const w=k*k+y*y;if(w>(c?112:256))continue;const M=o+k*4,E=i+y*4,P=c?void 0:P1(M,E),O=c?-1:this.woods.shade(M,E);let C=Math.imul(M+19,1369471139)^Math.imul(E-23,890282831);const I=()=>((C=Math.imul(C,1664525)+1013904223|0)>>>0)/4294967296,S=Math.ceil(x*(w<16?127:w<56?50:15));for(let V=0;V<S;V++){const _=M+4*I()-2,j=E+4*I()-2,z=I(),L=I(),N=I(),D=I(),G=L*6.283185;if(c){const q=this.lawns.elevation(_,j);if(!Number.isFinite(q))continue;const oe=q>170&&q<181,de=.5+.32*Math.sin(_*1.01+j*.77)+.18*Math.cos(j*1.68-_*.64);if(q>210){if(w>=16||Math.hypot((_-38.5)/11.42,j/8.39)>.976||Math.hypot(_-42,j)<3.35||Math.hypot(_-36,j)<.82)continue;const $t=.78+.34*D;this.sward.add(_,q-.001,j,$t,.55+.63*de+.27*z,G,N*.37,.73+.32*L+.18*de);continue}const Ae=(.083+.14*de+.13*z)*(oe?1.35:.65);if(V<36&&f.add(_,q-.002,j,.31+D*.27,Ae,G,N*.47,.46+de*.43),w<12&&V>20&&p.add(_,q-.006,j,.5,Ae*.98,G,D*.53,.79+N*.38),!oe)continue;if(t!=="low"&&w<54&&V<38&&de>.42&&z<.53){const Ee=.42+.63*D;this.herbs.add(_,q,j,Ee,Ee,G,N*.59,.68+L*.45)}v&&z<.109&&V<22&&w<51&&v.add(_,q-.03,j,.35+D*.28,.33+N*.31,G,.17,.82),u&&z>.953&&V<12&&w<58&&de>.56&&u.add(_,q-.02,j,.38+L*.4,.39+N*.62,G,D*.4,.72);continue}const H=_*_+j*j;if(H<319*319||_>298&&_<371&&Math.abs(j)<29||Math.abs(_-1099)<23&&Math.abs(j+18)<17)continue;const W=_>316&&_<22700?Math.abs(j-Do(_)):1e4,te=_-ci(j);if(t!=="low"&&W<7.01&&_>370&&w<63){const q=.53+.27*Math.sin(_*1.436-j*.967)+.2*Math.cos(.581*_+.933*j),oe=Math.abs(W-6.46),de=1-Z.smoothstep(oe,.07,.53);if(z<.018+.64*de*(.2+.8*q)&&W<6.56){const Ae=this.paving.elevation(_,j,this.normal);if(Number.isFinite(Ae)&&this.normal.y>.84){const Ee=(.008+.033*D*D)*(.61+de*.64);m.stone(_,Ae-.002,j,Ee,Ee*(.54+.62*N),G,this.normal,.86+1.23*L)}}}if(W<7.153||Math.abs(te)<5.5||Math.abs(j-Is(_))<4.9)continue;const J=j>26&&j<Ia&&te>5&&te<5.1+Ns;if(J&&(V>10||Math.abs(Math.abs(te-5-.5*Ns)-1.59)<.87))continue;const ee=_>375&&_<1520?Math.abs(oo(_,j)):200,fe=P&&Math.abs(j-cs(P,_))<P.width+5.2,ie=fe||Math.abs(_-We(j))<348*Rt(j),Y=this.normal,$=this.ground.elevation(_,j,Y)+(ee<2.61&&t!=="low"?Xa(_,oo(_,j)):0);if(!Number.isFinite($)||$<-4.81||$>1510||this.ground.occupied(_,j,$,.55))continue;const pe=fe&&P?$<Ga(P,_)+.192:ie&&$<-3.51,be=Math.abs(te)<7.8||J||W<9.7||Math.abs(j-Is(_))<7,ge=W<7.69+D*1.41,T=ee<1.12+z*.95||ge,A=O>=0&&$>-.3&&$<720&&Y.y>=.835&&!ie&&!be&&!T,U=!A&&$>58||Y.y<.835;let B=1;if(A){const q=.5+.233*Math.sin(_*.32+.268*j)+.187*Math.sin(j*.63-_*.251)+.08*Math.sin(j*1.73+.97*_),oe=.5+.267*Math.sin(_*.29-.654*j)+.172*Math.cos(j*.37+.81*_)+.061*Math.sin(j*2.08-_*1.54),de=.5+.242*Math.sin(_*1.43+.921*j)+.161*Math.cos(j*1.67-.79*_)+.097*Math.sin(_*3.48-j*.683),Ae=1-O;if(B=.28+.38*oe+.39*q+.108*Ae,V<4&&w<63&&this.stones.length&&q>.62&&z<(q-.607)*1.44){const Ee=(.184+1.91*D*D)*(.38+q*.7);this.stones[Math.floor(N*3)].stone(_,$-.067*Ee,j,Ee,(.39+.72*L)*Ee,G,Y,1.08+D*.72)}if(t!=="low"&&w<57&&V<34){const Ee=.68+.69*D,$t=de+.18*Ae-.08*q;let Bt;if(z<.089+.18*O&&L>.45&&w<20?Bt=this.flowers.litter:$t>.61&&N<.31&&oe>.36?Bt=oe+.16*O>.725?this.flowers.primrose:this.flowers.anemone:$t>.49&&N>.771&&L<.76&&oe+Ae*.34>.84&&(Bt=q>.5?this.flowers.sage:this.flowers.asphodel),Bt){const gi=Bt===this.flowers.litter,yn=gi?.67+D*.95:.65+.54*L+.26*oe;Bt.stone(_,$+(gi?.001:-.002),j,Ee,Ee*(.85+.36*N),G,Y,yn)}}if(V<7&&w<87&&q+.19*O>.664&&z<.138+.22*O){const Ee=(.6+1.94*D)*(.63+.67*q);(t!=="low"&&u&&w<56?u:g).add(_,$-.064,j,Ee,Ee*(.58+.74*N),G,.08+.42*L,.49+.41*oe)}if(V<24&&w<54&&t!=="low"&&v&&N<.1&&oe+.24*O>.53){const Ee=.52+1.38*D;v.stone(_,$-.02,j,Ee,Ee*(.72+.57*z),G,Y,.63+.43*L)}}if(pe&&!fe&&w<55&&V<18&&!be&&t!=="low"&&.57*Math.cos(.71*_+.46*j)+.29*Math.cos(.53*_-.4*j)+.19*Math.sin(_*2.83-j*1.03)>.29&&z<.64&&$<-3.94){const oe=.63+.59*N;this.sedges.add(_,$-.013,j,oe,oe*(.49+.95*D),G,L*.58,.77+.51*z)}if(pe&&!fe&&w<63&&V>=15&&t!=="low"){const q=Z.smoothstep(-$,3.75,4.68),oe=.52+.27*Math.sin(.73*_-.42*j)+.21*Math.cos(.36*_+.57*j);if(N<.16+oe*.71+q*.21){const de=(.031+.109*D*D+.11*z**5)*(.7+.5*oe);m.stone(_,$-.008,j,de,de*(.56+N*.64),G,Y,1.04+L*1.4)}}const re=$>87&&_<-485&&Y.y<.79;if(re&&this.stones.length&&t!=="low"&&V<(w<18?4:1)&&w<47){const q=.51+.26*Math.sin(_*.41+j*.21)+.23*Math.cos(j*.82-$*.34),oe=N>.54,de=(.64+D*D*2.46)*(.69+.74*q),Ae=(.118+.151*z)*de,Ee=this.stones[oe?3:Math.floor(z*5%1*3)];(V===0||z<.37+.58*q)&&Ee.stone(_-Ae*Y.x,$-Ae*Y.y,j-Ae*Y.z,de,de*(.63+.48*N),G,Y,1.05+.56*L)}if(t!=="low"&&this.stones.length&&_<-475&&$>89&&$<980&&w<26&&V>=4&&V<21){const q=.53+.29*Math.sin(_*1.31+.71*j)+.21*Math.cos(j*.78-.92*$);if(N<.047+.426*q*q){const oe=(.14+.591*z*z)*(.65+q*.56),de=oe*(.039+.096*D);this.stones[Math.floor(L*19%1*4)].stone(_-de*Y.x,$-de*Y.y,j-de*Y.z,oe,oe*(.739+.56*D),G,Y,1.021+.69*z)}}if(t!=="low"&&$>89&&$<954&&_<-475&&w<144&&Y.y>.29){const q=Vh(_,$,j,Y.y);if(V<26&&L<q*.31&&w<80){const oe=(.463+D*.831)*(.72+.65*q);this.cushion.stone(_-.014*Y.x,$-.014*Y.y,j-.014*Y.z,oe,oe*(.52+.58*z),N*6.283,Y,.51+.74*N)}if(z<q*.94+.018){const oe=(.72+.67*N)*(.73+.493*q),de=.31*Math.sin(.73*j+.24*$)+1.45*(D-.5);this.fescue.stone(_-.017*Y.x,$-.017*Y.y,j-.017*Y.z,oe,oe*(.561+.473*L),de,Y,.51+.72*L)}else if(V<22&&z<.27&&w<60){const oe=.046+.226*D*D;m.stone(_-.021*Y.x,$-.021*Y.y,j-.021*Y.z,oe,oe*(.54+.58*N),G,Y,.74+.71*L)}}if(t!=="low"&&$>89&&$<934&&_<-475&&w<35&&Y.y>.27&&V<(w<10?38:11)){const q=.48+.21*Math.sin(_*1.32+.57*j)+.22*Math.sin(.84*$+.38*j)+.13*Math.cos(_*4.12-j);if(z<.67*q*q*(.57+.62*Y.y)){const oe=(.44+.67*D)*(.69+.44*q);this.alpine.stone(_-.012*Y.x,$-.012*Y.y,j-.012*Y.z,oe,oe*(.43+.73*N),G,Y,.78+.64*L)}}if(!re&&!be&&!T&&(U||pe)&&V<4&&w<(t==="low"?31:73)&&this.stones.length){const q=.47+.3*Math.sin(.7*M+.31*E)+.22*Math.cos(.27*M-.77*E);if(z<(U?.1+.46*q:.049+.28*q)){const oe=(U?.22+D*D*1.42:fe?.12+D*D*.62:.09+D*D*.82)*(.75+.44*q),de=N<(pe?.52:.32)?3:Math.floor(3*(L*7%1));this.stones[de].stone(_,$,j,oe,oe*(.7+.51*N),G,Y,.77+z*.42+.22*L)}}if(!be&&U&&V<7&&L<.44){const q=(.034+.35*D*D)*(re?1.6:1);m.stone(_,$-.01,j,q,q*(.46+N*.5),G,Y,.65+D*.46)}if($>897||Y.y<.835||U&&(V>23||D<.36||$>89&&_<-475&&t!=="low"))continue;const ae=ee<.265+.247*L||ee<1.87&&Ka(_,oo(_,j))<.062+.096*N||ge&&N<.31+Z.smoothstep(W,7.26,9.12)*.69,Q=.49+.23*Math.sin(_*.31+j*.76)+.23*Math.sin(j*.23-_*.098),ve=.52+.43*L+.17*Q,Te=Z.clamp(.49*z+.63*Q,0,1)*(A?.67:1),X=N*.78+Q*.69,K=J?.27:U?.42:ie?1.24:A?.664*B:.79;if(ee<2.176&&t!=="low"&&V<24&&w<66&&L<.71){const q=(.016+.044*D*D)*(ee<.55?.8:1);m.add(_,$-q*.14,j,q,q*(.59+N*.52),G,.62*Q,.92+D*1.53)}if(!be&&!U&&!pe&&!ie&&ee>1.57&&ee<3.68&&w<39&&t!=="low"){const q=.49+.31*Math.sin(1.43*_+.34*j)+.27*Math.cos(1.09*j-.36*_);if(q>.56&&z<.24*q&&V<57){const oe=.295+.414*D;this.herbs.add(_,$-.014,j,oe,oe*(.74+.57*N),G,L*.57,.71+.43*N)}}if(!A&&!be&&!U&&!pe&&!ie&&!T&&w<50&&V<38&&Q>.53&&L<.14&&t!=="low"){const q=.48+.57*z;this.herbs.add(_,$-.01,j,q,q,G,N*.83,.67+Q*.39)}if(!A&&!be&&t!=="low"&&v&&w<62&&ee>1.954&&!T&&z<.116&&N<.55&&V<19&&$>-4.52){const q=.47+D*1.06;v.add(_,$-.01,j,q,q,G,.36*N,.79+Q*.38)}if(!be&&V<Math.ceil(x*15)){if(!U&&(pe&&L<.62||z<.067||T&&N<.46)){const q=pe?.051+Math.pow(D,4)*.34:T?.022+D*.049:.049+D*.18;m.stone(_,$-.017,j,q,q*(.6+N),G,Y,.52+D*.69)}if(!A&&!T&&ee>2.043&&(!pe||$>-4.23)&&z<(ie?.103:.023+.036*Q)&&H>333*333){const q=(.29+X*1.28)*(ie?1.31:1);(t!=="low"&&u&&w<69?u:g).add(_,$-.045,j,q,q*(.47+.49*D),G,N*.72,.38+.47*Q);continue}}if($<-4.46||pe&&L<.72||T&&(!ae||z<.38)||X<.12)continue;const se=Z.smoothstep(ee+.58*(Q-.52),1.15,2.97),le=K*(.12+X*.85)*(T?.31:.19+se*.81)*(pe?1.37:1);if(V>=Math.ceil(x*50)){if(t!=="low"&&(b&&w<9&&L<.65&&b.add(_,$-.023,j,.74+N*.54,le*1.37,G,Te,ve),L>.18||w>=9||T)){const q=ge?Math.min(.58,1.34*(W-7)):(.71+L*.31)*(T?.58:1);p.stone(_,$-.004,j,q,le*(.76+.18*D),G,Y,ve*(.83+.24*Q))}}else{const q=V<Math.ceil(x*15)?1.3:.72;ge?f.stone(_,$-.012,j,Math.min(.83,(W-7)*1.43),le,G,Y,ve):f.add(_,$-.014,j,q*(.65+N*.59),le,G,Te,ve)}}}if(this.alpine.mesh.count||this.fescue.mesh.count||this.cushion.mesh.count||Qt.some(y=>this.flowers[y].mesh.count>0)){this.contact.clear();for(const y of this.stones)this.contact.include(y.mesh);for(const y of Qt){const{mesh:k}=this.flowers[y];k.count&&this.contact.prune(k,k.geometry.boundingBox.max.y,.074)}this.contact.prune(this.cushion.mesh,.23,0),this.contact.prune(this.fescue.mesh,.21,.173),this.contact.prune(this.alpine.mesh,.37,.025)}for(const y of Qt)this.flowers[y].upload();this.cushion.upload(),this.fescue.upload(),this.herbs.upload(),this.sedges.upload(),this.alpine.upload(),this.sward.upload();for(const y of this.bands)y.upload();for(const y of this.stones)y.upload();this.eye.update(e,!0)}dispose(){this.group.removeFromParent(),this.eye.dispose(),this.talus.dispose(),this.woods.dispose(),this.road.dispose(),this.turf.dispose(),this.herbs.dispose(),this.sedges.dispose(),this.alpine.dispose(),this.fescue.dispose(),this.cushion.dispose(),this.sward.dispose();for(const e of[...this.bands,...this.stones,...Object.values(this.flowers)])e.dispose()}}function e2(){const r={quality:"balanced",resolution:1,light:"daylight",adaptive:!0,optics:!0,exposure:0,labels:!1,performance:!1,reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches};try{const e=JSON.parse(localStorage.getItem("minas-tirith-preferences")||"{}");["low","balanced","high"].includes(e.quality)&&(r.quality=e.quality),typeof e.resolution=="number"&&(r.resolution=Z.clamp(e.resolution,.65,1.5)),At.includes(e.light)&&(r.light=e.light),Number.isFinite(e.exposure)&&(r.exposure=Z.clamp(e.exposure,-1.5,1.5));for(const t of["labels","performance","reducedMotion","adaptive","optics"])typeof e[t]=="boolean"&&(r[t]=e[t])}catch{}return r}class t2 extends EventTarget{constructor(e,t,s="final"){super(),this.canvas=e,this.manifest=t,this.stage=s;const o=e.getContext("webgl2",{alpha:!1,depth:!1,antialias:!1,powerPreference:"high-performance"});if(!o)throw new Error("WEBGL_UNAVAILABLE");this.renderer=new cr({canvas:e,context:o,antialias:!1,reversedDepthBuffer:!0,powerPreference:"high-performance"});const i=this.renderer.capabilities.reversedDepthBuffer;Lt(this.camera,i),i&&(this.renderer.setOpaqueSort(fr),this.renderer.setTransparentSort(pr)),this.renderer.outputColorSpace=Vt,this.renderer.toneMapping=hr,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=dr,this.renderer.info.autoReset=!1,this.renderer.setClearColor(12176583,1),this.scene.add(this.content),this.materials=new k0(this.renderer.capabilities.getMaxAnisotropy(),(n,c)=>this.notice("A surface could not be loaded. You can keep exploring.",c),i),this.collision=new yc(t.bounds,.48),this.flight=new oh(this.camera,e,this.collision),this.atmosphere=new dc(this.scene,(n,c)=>this.materials.texture(n,c)),this.atmosphere.region=t.region;const a=this.atmosphere.sun.shadow;Lt(a.camera,i),i&&(a.bias=-a.bias),this.materials.light=this.atmosphere.light,this.pipeline=new U1(this.renderer,this.scene,this.camera,this.atmosphere,this.stage==="final",this.collision),t.interior&&this.details.push(new $i(t.interior,this.assets,n=>{this.materials.apply(n),this.content.add(n)},()=>{this.atmosphere.hallRevision++,this.atmosphere.shadowsChanged()},(n,c)=>this.notice(n,c))),t.ascent&&this.details.push(new $i(t.ascent,this.assets,n=>{this.materials.apply(n,!1,!0),this.content.add(n)},()=>this.atmosphere.landscapeChanged(),(n,c)=>this.notice(n,c),"The upper path on Mindolluin could not be loaded.")),this.currentView=t.viewpoints[0],this.flight.visit(this.currentView,!0),this.setQuality(this.options.quality,!1),this.applyLight(this.options.light),this.setFilm({},!1),this.setReducedMotion(this.options.reducedMotion,!1),this.resizeObserver=new ResizeObserver(()=>this.resize()),this.resizeObserver.observe(e.parentElement),this.resize();const l={signal:this.lifetime.signal};this.flight.addEventListener("notice",n=>this.notice(n.detail),l),e.addEventListener("webglcontextlost",n=>{this.cancelBenchmark?.("The performance flight was interrupted by the graphics context. Reload the view and run it again."),n.preventDefault(),this.paused=!0,this.stopTour(),this.flight.stop(!0),this.dispatchEvent(new CustomEvent("fatal",{detail:{title:"The graphics view was interrupted.",message:"Reload the scene to restore the view.",retry:()=>location.reload()}}))},l),e.addEventListener("webglcontextrestored",()=>location.reload(),l),document.addEventListener("visibilitychange",()=>{this.lastTime=performance.now(),document.hidden&&this.tour&&this.pauseTour(!0),document.hidden&&this.cancelBenchmark?.("The performance flight was interrupted while the tab was hidden. Keep it visible and run it again.")},l),this.flight.orbit.addEventListener("start",this.cancelOnOrbitStart),this.flight.addEventListener("modechange",()=>{this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by a camera mode change.")},l),this.request=requestAnimationFrame(n=>this.frame(n))}renderer;scene=new ma;camera=new is(44,innerWidth/innerHeight,.5,48e3);content=new vt;assets=new T0;materials;collision;flight;atmosphere;pipeline;get ao(){return this.pipeline.ao}options=e2();preferredLight=this.options.light;lightOverride;simulationTime=0;exposureSerial=0;shot;streamer;details=[];life;groves;cover;ready=!1;currentView;stats={fps:0,frameMs:0,drawCalls:0,triangles:0,loadedSectors:0,resolution:"",speed:0};onFrame=()=>{};lastTime=0;lastStream=0;lastVisit=0;woodlandReady=!1;sampleTime=0;sampleFrames=[];request=0;paused=!1;tour;benchmark;cancelBenchmark;benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};benchmarkTarget=new F;resizeObserver;lifetime=new AbortController;deferred=new Set;disposed=!1;cancelOnOrbitStart=()=>{this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by navigation.")};emitProgress(e,t){this.dispatchEvent(new CustomEvent("progress",{detail:{value:e,message:t}}))}notice(e,t){this.disposed||this.dispatchEvent(new CustomEvent("notice",{detail:{message:e,retry:t}}))}save(){try{localStorage.setItem("minas-tirith-preferences",JSON.stringify({...this.options,light:this.preferredLight}))}catch{}}defer(e,t){const s=window.setTimeout(()=>{this.deferred.delete(s),this.disposed||e()},t);this.deferred.add(s)}async load(){this.emitProgress(.02,"Opening the Pelennor");const e=this.manifest.initialAssets.filter(a=>this.stage==="structure"||this.stage==="landmarks"?!a.includes("city-distant"):!0),t=new Map(e.map(a=>[a,0])),s=e.reduce((a,l)=>a+(this.manifest.assetBytes?.[l]||1),0);for(const a of e){if(this.disposed)return;const l=await this.assets.load(a,(n,c)=>{t.set(a,Math.min(1,n/Math.max(1,c)));const h=e.reduce((d,f)=>d+(t.get(f)||0)*(this.manifest.assetBytes?.[f]||1),0)/s;this.emitProgress(.03+h*.84,h>.7?"Raising the seven circles":"Opening the Pelennor")});if(this.disposed)throw new DOMException("The viewer is closed.","AbortError");if(this.materials.apply(l,!0,a.includes("landscape")),this.stage==="structure"&&!a.includes("landscape")){const n=new lo({color:13948621,roughness:.9});l.traverse(c=>{c instanceof ke&&(c.material=n)})}this.content.add(l),this.atmosphere.shadowsChanged()}if(this.disposed)throw new DOMException("The viewer is closed.","AbortError");const o=this.camera.position.x<-500&&this.camera.position.y>5;o&&await this.refineLandscape();for(const a of this.details)await a.update(this.camera.position);if(this.disposed)return;const i=this.materials.ready();if(this.stage==="final"?(this.emitProgress(.88,"Planting the Pelennor"),await Promise.all([i,this.prepareLandscape(o)])):await i,this.emitProgress(.94,"Preparing the streets"),this.disposed)throw new DOMException("The viewer is closed.","AbortError");if(this.stage==="final"){const a=this.assets.loaded.get("assets/city-distant.glb");this.streamer=new z0(this.manifest,this.content,this.assets,this.materials,a,(l,n)=>this.notice(l,n)),this.streamer.onChange=()=>this.atmosphere.districtChanged(),this.streamer.setQuality(this.options.quality)}if(await this.streamer?.prepareFittings(async a=>{await this.pipeline.warmUp(a),this.disposed||this.pipeline.prime(a,this.cover?.group,this.life?.shadow)},this.manifest.interior?["basalt","jewel"].map(a=>this.materials.get(a)):[]),!this.disposed){if(this.indexVisibility(),this.emitProgress(.97,"Setting the light"),await this.pipeline.warmUp(),this.disposed)throw new DOMException("The viewer is closed.","AbortError");this.emitProgress(.99,"Opening the view"),!document.hidden&&!this.paused&&this.drawScene(performance.now()),this.lastTime=0,this.emitProgress(1,"Welcome to the White City"),this.ready=!0,this.dispatchEvent(new Event("ready")),this.defer(()=>this.loadCollision(),120),!o&&this.stage!=="final"&&this.defer(()=>this.refineLandscape(),360)}}async prepareLandscape(e){const t=async()=>{e||await this.refineLandscape(),!this.disposed&&(await this.loadPlants(),!this.disposed&&(await Promise.all([this.loadLife(),this.cover&&this.manifest.vegetationDetail?this.loadWoodland():void 0]),this.disposed||await this.materials.ready()))};let s;const o=new Promise(i=>{s=window.setTimeout(i,4e3)});try{await Promise.race([t(),o])}finally{clearTimeout(s)}}async loadCollision(e=!1){try{if(this.manifest.collisionIndex&&typeof DecompressionStream<"u"){const t=new AbortController,s=setTimeout(()=>t.abort(),45e3),o=()=>t.abort();this.lifetime.signal.addEventListener("abort",o,{once:!0});try{const i=await fetch(_t(this.manifest.collisionIndex),{signal:t.signal});if(!i.ok||!i.body)throw new Error("Flight paths unavailable");const a=await xc(i.body);if(this.disposed)return;this.collision.loadIndex(a)}finally{clearTimeout(s),this.lifetime.signal.removeEventListener("abort",o)}}else{const t=await this.assets.load(this.manifest.collisionGeometry);if(await new Promise(s=>setTimeout(s,20)),this.disposed)return;this.collision.build(t),this.assets.release(this.manifest.collisionGeometry)}this.dispatchEvent(new Event("flightready"))}catch(t){if(this.disposed)return;if(e)throw t;this.notice("Flight paths could not be loaded. Helicopter navigation is available.",()=>this.loadCollision(!0))}}indexVisibility(){const t=[...this.manifest.initialAssets,this.manifest.landscapeDetail].flatMap(s=>this.assets.loaded.get(s)??[]);this.pipeline.visibility.index(t,this.manifest.levels)}async refineLandscape(e=!1){try{const t=await this.assets.load(this.manifest.landscapeDetail);if(this.disposed)return;this.materials.apply(t,!1,!0),this.content.add(t);const s=[];this.assets.loaded.get("assets/landscape-low.glb")?.traverse(o=>{o.userData.nearTerrainLow&&s.push(o)});for(const o of s)o.removeFromParent(),o.traverse(i=>{i instanceof ke&&i.geometry.dispose()});if(this.indexVisibility(),this.cover){this.plantGround();const o=this.manifest.vegetationDetail&&this.assets.loaded.get(this.manifest.vegetationDetail);o&&this.cover.refine(o)}this.atmosphere.landscapeChanged()}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The nearby landscape could not be refined. The distant terrain is still visible.",()=>this.refineLandscape(!0))}}async loadPlants(e=!1){try{const t=await this.assets.load(this.manifest.vegetation);if(this.disposed)return;this.materials.apply(t,!0,!0),this.content.add(t),this.groves=new zh(t,this.materials.get("stem")),this.pipeline.onReflection=(s,o)=>this.groves?.includeReflection(s,o),this.plantGround(),e&&this.manifest.vegetationDetail&&this.defer(()=>this.loadWoodland(),120),this.atmosphere.landscapeChanged()}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The farms and orchards could not be loaded.",()=>this.loadPlants(!0))}}plantGround(){const e=this.assets.loaded.get("assets/landscape-low.glb"),t=this.assets.loaded.get(this.manifest.landscapeDetail);e&&(this.cover?.dispose(),this.cover=new Jh(this.scene,this.materials,t?[e,t]:[e],this.assets.loaded.get("assets/landmarks.glb"),this.manifest.farmyards,(s,o)=>!!this.groves?.occupied(s,o)))}async loadWoodland(e=!1){if(this.manifest.vegetationDetail)try{const t=await this.assets.load(this.manifest.vegetationDetail);if(this.disposed||(this.materials.apply(t),await this.materials.ready(),this.disposed))return;const s=["fern","hedge","grass"].map(i=>this.materials.get(i).map);await Promise.all(s.map(async i=>{const a=i.image;a instanceof HTMLImageElement&&await a.decode().catch(()=>{})}));for(const i of s){if(await new Promise(requestAnimationFrame),this.disposed)return;this.renderer.initTexture(i)}this.groves?.refine(t),this.cover?.refine(t),this.atmosphere.landscapeChanged(),this.cover&&await this.pipeline.warmUp(this.cover.group);const o=this.assets.loaded.get(this.manifest.vegetation);o&&!this.disposed&&await this.pipeline.warmUp(o),this.woodlandReady=!0}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The close woodland could not be loaded. The distant groves remain visible.",()=>this.loadWoodland(!0))}}async loadLife(e=!1){const t=this.manifest.population;if(!(this.stage!=="final"||!t))try{const s=await fetch(_t(t.path),{signal:this.lifetime.signal});if(!s.ok)throw new Error(`HTTP ${s.status}`);const o=await s.json();let i;if(t.figures)try{const a=await this.assets.load(t.figures);if(this.disposed)return;i=new ah(a);const l=this.assets.loaded.get(this.manifest.vegetation);l&&(i.pastures(l),this.groves?.refitPastures(),this.atmosphere.landscapeChanged())}catch(a){if(this.disposed)return;if(e)throw a;this.notice("The city is using simplified figures. The portrait library could not be loaded.",()=>this.loadLife(!0))}if(this.disposed)return;this.life?.dispose(),this.life=new Sh(this.scene,o,this.options.quality,this.camera,this.atmosphere.light,i,i?this.materials.texture("portraits",!0):void 0,this.materials.texture("linen")),this.pipeline.market.setStands(o)}catch(s){if(this.disposed)return;if(e)throw s;this.notice("The city population could not be loaded.",()=>this.loadLife(!0))}}visit(e,t=!1){const s=this.manifest.viewpoints.find(o=>o.id===e)??Fc(e,this.manifest);s&&(this.cancelBenchmark?.("The performance flight was cancelled by a viewpoint change."),this.stopTour(),this.selectView(s,t))}selectView(e,t,s){this.currentView=e,this.lastVisit=performance.now();const i=this.lightOverride??(this.preferredLight==="night"?"night":void 0)??s??e.light??this.preferredLight;if(i!==this.options.light&&this.applyLight(i),this.flight.visit(e,t),this.ready){const a=new F().fromArray(e.position);for(const l of this.details)l.approaching(a)&&l.update(a)}this.dispatchEvent(new CustomEvent("viewchange",{detail:e}))}startTour(){!this.ready||this.tour||this.disposed||this.benchmark||(this.flight.setMode("helicopter"),this.flight.hold(),this.tour=new Hc(this.manifest.viewpoints,(e,t)=>this.selectView(e,!0,t)),this.dispatchEvent(new Event("tourchange")))}pauseTour(e){!this.tour||e===this.tour.paused||(this.tour.paused=e,this.dispatchEvent(new Event("tourchange")))}stepTour(e){this.tour?.skip(e),this.dispatchEvent(new Event("tourchange"))}stopTour(){this.tour&&(this.tour=void 0,this.flight.orbit.saveState(),this.flight.dissolve=-1,this.dispatchEvent(new Event("tourchange")))}advanceTour(e,t){const s=this.detailReady&&this.readyToCapture,o=e.update(t,this.camera.aspect,s,this.flight.reducedMotion),i=e.frame(this.camera.position,this.flight.orbit.target);i!==void 0&&i!==this.camera.fov&&(this.camera.fov=i,this.camera.updateProjectionMatrix()),this.flight.update(0),this.flight.dissolve=e.dissolve,o&&this.stopTour()}teleport(e,t){this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by navigation."),this.flight.stop(!0),this.camera.position.fromArray(e),this.flight.orbit.target.fromArray(t),this.camera.lookAt(this.flight.orbit.target),this.flight.configureOrbit(),this.flight.orbit.update(),this.flight.orbit.saveState()}setLight(e,t=!0){this.stopTour(),this.lightOverride=t?void 0:e,t&&(this.preferredLight=e),this.applyLight(e),t&&this.save()}applyLight(e){this.cancelBenchmark?.("The performance flight was cancelled by a lighting change."),this.options.light=e,this.atmosphere.setPreset(e),this.dispatchEvent(new Event("settingschange"))}setFilm(e,t=!0){this.cancelBenchmark?.("The performance flight was cancelled by a camera setting change.");const s=this.options;s.adaptive=e.adaptive??s.adaptive,s.optics=e.optics??s.optics,e.exposure!==void 0&&Number.isFinite(e.exposure)&&(s.exposure=Z.clamp(e.exposure,-1.5,1.5)),this.pipeline.adaptive=s.adaptive,this.pipeline.optics=s.optics,this.pipeline.exposure=2**s.exposure,t&&this.save(),this.dispatchEvent(new Event("settingschange"))}get detailReady(){return this.assets.loaded.has(this.manifest.landscapeDetail)&&(this.stage!=="final"||!!this.cover&&(!this.manifest.population||!!this.life)&&(!this.manifest.vegetationDetail||this.woodlandReady))}get readyToCapture(){return this.ready&&!this.flight.transitioning&&this.lastStream>=this.lastVisit&&!this.details.some(e=>e.loading)&&(this.streamer?.settled??!0)&&this.pipeline.sampleCount===this.pipeline.targetSamples}photograph(e){return e!==void 0&&(!Number.isFinite(e)||e<0||e>9216)?Promise.reject(new Error("Invalid photograph time.")):(this.pauseTour(!0),this.shot||!this.ready||this.disposed?Promise.reject(new Error("The camera is busy.")):new Promise((t,s)=>{const o=window.setTimeout(()=>{this.shot=void 0,s(new Error("Hold the camera still to take a photograph."))},7500);this.shot={id:++this.exposureSerial,moment:e,timeout:o,accept:t,fail:s}}))}expose(){if(!this.shot||!this.readyToCapture)return;const e=this.shot;this.shot=void 0,clearTimeout(e.timeout);try{this.canvas.toBlob(t=>t?e.accept(t):e.fail(new Error("Unable to encode this frame.")),"image/png")}catch{e.fail(new Error("Unable to export the image."))}}setQuality(e,t=!0){this.cancelBenchmark?.("The performance flight was cancelled by a quality change."),this.options.quality=e,this.life?.setQuality(e),this.pipeline.setQuality(e),this.streamer?.setQuality(e),t&&this.save(),this.dispatchEvent(new Event("settingschange"))}setResolution(e){this.cancelBenchmark?.("The performance flight was cancelled by a resolution change."),this.options.resolution=Z.clamp(e,.65,1.5),this.resize(),this.save(),this.dispatchEvent(new Event("settingschange"))}setReducedMotion(e,t=!0){this.options.reducedMotion=e,this.flight.reducedMotion=e,this.flight.orbit.enableDamping=!e,t&&this.save()}resize(){if(this.disposed)return;this.cancelBenchmark?.("The performance flight was interrupted by resizing. Run it again at the new size.");const e=this.canvas.clientWidth||innerWidth,t=this.canvas.clientHeight||innerHeight,s=this.options.resolution;this.tour&&Math.abs(e/t-this.camera.aspect)>.001&&this.stopTour(),this.flight.resize(e/t,this.currentView),this.renderer.setPixelRatio(s),this.renderer.setSize(e,t,!1),this.pipeline.resize(this.canvas.width,this.canvas.height),this.stats.resolution=`${Math.round(e*s)} × ${Math.round(t*s)}`}drawScene(e){this.renderer.info.reset();const t=this.currentView;this.pipeline.subject=t.subject&&!this.benchmark&&!this.tour&&this.flight.mode==="helicopter"&&!this.flight.transitioning&&this.camera.position.distanceToSquared(this.flight.orbit.position0)<.04?t.subject:void 0,this.pipeline.trackingDistance=this.flight.mode==="drone"?0:this.camera.position.distanceTo(this.benchmark?this.benchmarkTarget:this.flight.orbit.target),this.pipeline.render(e,this.life?.shadowTime,this.benchmark?-1:this.flight.dissolve,this.shot?.id)}frame(e){if(this.disposed)return;if(this.request=requestAnimationFrame(i=>this.frame(i)),this.paused||document.hidden){this.lastTime=e;return}const t=this.lastTime?e-this.lastTime:16.67;if(this.lastTime=e,this.benchmark){const i=this.benchmark.update(e,t,this.camera.position,this.benchmarkTarget);this.camera.lookAt(this.benchmarkTarget),i&&(this.benchmark=void 0)}else this.tour?this.advanceTour(this.tour,t/1e3):this.flight.update(t/1e3);if(this.ready&&e-this.lastStream>50){if(!this.flight.transitioning){for(const i of this.details)i.update(this.camera.position);this.details.some(i=>i.loading)||this.streamer?.update(this.camera.position)}this.lastStream=e}const s=this.shot?0:t/1e3;this.simulationTime+=s;const o=this.shot?.moment??this.simulationTime;if(this.atmosphere.update(this.camera,o),this.groves?.update(this.camera,this.atmosphere.sun.shadow.needsUpdate,this.options.quality),this.cover?.update(this.camera,this.options.quality),this.atmosphere.closeToGround=!!this.cover?.group.visible,this.atmosphere.light.woodland.value=this.cover?.woodland??0,this.life?.update(s,this.shot?.moment),this.materials.update(o),!!this.ready){if(this.drawScene(e),this.shot&&this.expose(),this.stats.resolution=this.pipeline.renderSize.join(" × "),this.stats.drawCalls=this.renderer.info.render.calls,this.stats.triangles=this.renderer.info.render.triangles,this.stats.loadedSectors=this.streamer?.loadedCount||0,this.benchmark)for(const i of["drawCalls","triangles","loadedSectors"])this.benchmarkPeaks[i]=Math.max(this.benchmarkPeaks[i],this.stats[i]);if(this.stats.speed=this.flight.velocity.length(),this.ready&&(this.sampleFrames.push(t),e-this.sampleTime>500)){const i=this.sampleFrames.reduce((a,l)=>a+l,0);this.stats.frameMs=i/this.sampleFrames.length,this.stats.fps=1e3/this.stats.frameMs,this.sampleFrames.length=0,this.sampleTime=e}this.onFrame()}}async runBenchmark(e=45e3){if(this.stopTour(),this.benchmark)throw new Error("A performance flight is already running.");if(!this.ready)throw new Error("Wait for the scene to finish loading.");if(document.hidden)throw new Error("Keep this tab visible to record a performance flight.");this.flight.setMode("helicopter"),this.flight.stop(!0);const t=this.camera.position.clone(),s=this.flight.orbit.target.clone(),o=this.camera.fov,i=this.camera.near;this.camera.fov=54,this.camera.near=.3,this.camera.updateProjectionMatrix(),this.benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};const a=this.renderer.getContext(),l=a.getExtension("WEBGL_debug_renderer_info"),n={userAgent:navigator.userAgent,platform:navigator.platform,renderer:l?a.getParameter(l.UNMASKED_RENDERER_WEBGL):a.getParameter(a.RENDERER),viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,resolution:this.options.resolution,light:this.options.light,stage:this.stage,assetRevision:this.manifest.revision,route:qs,warmupExcludedMs:750,note:"Scripted camera route; frame intervals include rendering, streaming, and browser scheduling."};return this.dispatchEvent(new Event("benchmarkstart")),new Promise((c,h)=>{const d=()=>{this.cancelBenchmark=void 0,this.camera.position.copy(t),this.flight.orbit.target.copy(s),this.camera.fov=o,this.camera.near=i,this.camera.updateProjectionMatrix(),this.flight.configureOrbit(),this.flight.orbit.update(),this.flight.orbit.saveState()};this.cancelBenchmark=f=>{this.benchmark=void 0,d(),this.dispatchEvent(new CustomEvent("benchmarkcancel",{detail:f})),h(new Error(f))},this.benchmark=new ih(e,f=>{const p=sh(f,{...n,peakWorkload:{...this.benchmarkPeaks}});queueMicrotask(()=>{d(),this.dispatchEvent(new CustomEvent("benchmarkcomplete",{detail:p})),c(p)})})})}captureContext(){return{view:this.currentView.id,position:this.camera.position.toArray(),target:this.flight.orbit.target.toArray(),fov:this.camera.fov,zoom:this.camera.zoom,near:this.camera.near,viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,light:this.options.light,stage:this.stage,revision:this.manifest.revision,reference:this.currentView.reference,stats:{...this.stats},collisionReady:this.collision.ready,counts:this.manifest.counts}}dispose(){if(!this.disposed){this.disposed=!0,this.tour=void 0,this.cancelBenchmark?.("The performance flight was cancelled when the viewer closed."),this.dispatchEvent(new Event("dispose")),this.lifetime.abort(),cancelAnimationFrame(this.request),this.shot&&(clearTimeout(this.shot.timeout),this.shot.fail(new Error("The camera was closed.")),this.shot=void 0);for(const e of this.deferred)clearTimeout(e);this.deferred.clear(),this.resizeObserver.disconnect(),this.flight.orbit.removeEventListener("start",this.cancelOnOrbitStart),this.flight.dispose(),this.cover?.dispose(),this.cover=void 0,this.life?.dispose(),this.life=void 0,this.groves=void 0;for(const e of this.details)e.dispose();this.streamer?.dispose(),this.assets.dispose(),this.atmosphere.dispose(),this.pipeline.dispose(),this.materials.dispose(),this.renderer.dispose(),this.content.clear(),this.scene.clear(),this.onFrame=()=>{},window.__MINAS__===this&&delete window.__MINAS__}}}const ra="./Seven-Circles.html",_e="The Return of the King · V.1",Rs="Sauron Defeated · Many Partings",tt="Reconstruction",Ks=[{name:"The Tower Hall",location:[-11,0],shape:"hall",view:"throne",source:_e,text:"The Hall lies under the White Tower. Its doors open east towards the fountain. The tower rises fifty fathoms above the court."},{name:"The King’s House",location:[-60,0],shape:"residence",view:"kings-house",source:Rs,text:"Christopher Tolkien’s account of the sketch places the residence west of the Tower Hall. The size of the house and its passage are inferred."},{name:"Merethrond",location:[-15,-39],shape:"feast",view:"merethrond",source:Rs,text:"The great hall of feasts stands to the north of the Tower Hall in the account of the sketch. Its portico and roof are a reconstruction."},{name:"Court of the Fountain",location:[38.5,0],shape:"lawn",view:"tree",source:_e,text:"A dead White Tree hangs over the pool on a green sward surrounded by white paving. The shape of the lawn is inferred."},{name:"The Seventh Gate",location:[89,0],shape:"gate",view:"seventh-gate",source:_e+" · Many Partings",text:"A lamp-lit slope leads through the rock to the last gate. One of the seven wall towers stands by it. The gate looks east."},{name:"Northern chamber",location:[-16,-65],shape:"chamber",view:"north-room",source:_e,text:"Gandalf and Pippin reach their lodging by narrow ways. Its three windows face north. The exact address is inferred."},{name:"The north windows",location:[-18.7,-72.75],view:"north-window",source:_e,text:"A bench stands in the chamber. From above the deep sill, the upper Anduin can be seen beyond the wall. The position and height of the sill are inferred."},{name:"The guard mess",location:[13,-64.46],shape:"mess",view:"mess",source:_e,text:"The guard has its own mess. Here it occupies a small house off the street on the north side. Its size and position are inferred."},{name:"South cloister",location:[0,58],shape:"cloister",view:"cloister",source:tt,text:"Three covered walks shelter a court beside the southern lodgings. The exact use of this side of the Citadel is unknown."},{name:"The north way",location:[5,-28],view:"north-way",source:_e,text:"From the hall, a narrow street leads north to the lodging and its stair. The bends follow gaps between reconstructed buildings."},{name:"The buttery",location:[-8.75,-22.96],view:"stores",source:_e,text:"A flight of steps from the north side of the Tower leads down to stores beneath it. The mark is on the entrance to the stair."},{name:"The southern tower",location:[3.66,80.27],view:"wall-walk",source:Rs,text:"Seven equally spaced towers mark the curtain of the Citadel. Their dimensions, lanterns and the view towards the southern range are reconstructed."},{name:"The upper battlement",location:[246.34,0],view:"lookout",source:_e,text:"The rock rises to court level. A stone seat in an eastern embrasure overlooks the field and the roads to the Great Gate."},{name:"The Prow Passage",location:[81.4,20.33],view:"prow-passage",source:tt,text:"The watch leaves the Court of the Fountain by a small gate south of the Seventh Gate. The path runs beside the open cutting and joins the central walk to the stone seat."}],ao=[["The first circle","The widest circle contains several streets. The Old Guesthouse stands on the broad approach to the Great Gate. Lanes pass under arches between the tenements.","tenements"],["The paved way","The second gate faces partly south. The street crosses the rock through the first of five arched tunnels, then turns towards the northern ascent.","paved-way"],["The market quarter","The third gate faces partly north. Market stalls occupy an opening on the street in this reconstruction. The location of the market is inferred.","market"],["The fourth circle","The road turns south again. Shorter frontages leave room for the narrower street. Workshops and galleries occupy some of the space below the climb.","fourth-street"],["The fifth circle","The gate faces north. At the back of the hill the shoulder reaches the height of this wall. The Hallows lie beyond the city.","fifth-street"],["The sixth circle","The Houses of Healing and their lawns lie to the south. The stables serve the messengers. Fen Hollen opens westwards onto the road to the Hallows.","healing"],["The Citadel","Seven towers stand within the circuit. Tolkien’s account and notes on his sketch fix the main buildings in relation to each other. Their outlines and distances are inferred.","seventh-plan"]],$o=["First","Second","Third","Fourth","Fifth","Sixth","Seventh"];function vo(r){const e=$o[r-1],t=r%2?"north":"south";return{name:e+" Gate",location:we.tiers[r-2].climb.at(-1),view:e.toLowerCase()+"-gate",source:_e,text:`The gate faces partly ${t}. A rising road approaches it from the circle below. The height and architectural form are inferred.`}}const zt=[[{name:"The Great Gate",location:[316,0],view:"gate",source:_e,text:"The Great Gate faces east in the smooth black outer wall. A broad open court lies behind it."},{name:"The City Wall",location:[303.22,95.07],view:"outwall",source:"The Return of the King · V.4",text:"The outward face is dark and smooth. The rectangular towers and the pale stonework on the inside are inferred."},{name:"Old Guesthouse",location:[280,15.8],view:"guesthouse",source:_e,text:"Two wings enclose a narrow lawn and face Rath Celerdain. The position south of the street is inferred."},{name:"Lampwrights’ Street",location:[287,-11],view:"lampwrights",source:_e,text:"The broad street leads to the Great Gate. Its name is attested. The lampmaker’s display in the arcade is an interpretation."},{name:"A divided house",location:[-106.66,-247.93],view:"north-row",source:tt,text:"An outer stair gives access to the upper rooms of House 294. This address is part of the model’s survey."},{name:"A covered lane",location:[267,-68],view:"arcade",source:tt,text:"Cross lanes link two streets of the first circle. This arch carries a private gallery above a public way."}],[vo(2),{name:"The northward ascent",location:[150,-151],view:"paved-way",source:_e,text:"The ascent to the third gate is on the north side. The rate of climb and the vaults beside the ramp are inferred."}],[vo(3),{name:"The market",location:[198.45,48.12],view:"market",source:tt,text:ao[2][1]},{name:"The stalls",location:[189.77,79.12],view:"stalls",source:tt,text:"Canvas shades the traders’ counters. The street and the space for carts are kept open."},{name:"Street well",location:[162.665,121.111],view:"well",source:tt,text:"The well marks the end of the line of stalls, beside an opening to the third street."}],[vo(4),{name:"Southern shops",location:[108,132],view:"fourth-street",source:tt,text:ao[3][1]}],[vo(5),{name:"The fifth street",location:[96,-110],view:"fifth-street",source:tt,text:ao[4][1]}],[{name:"Houses of Healing",location:[26,92],view:"healing",source:"The Return of the King · V.8",text:"The houses and gardens lie on the southern side. The taller ward has a chamber looking east across the fields."},{name:"The riders’ lodgings",location:[-32,-91],view:"messengers",source:_e,text:"The stables for errand-riders belong to the sixth circle. Their position on its northern street is inferred."},{name:"Service court",location:[8.11,-100.35],view:"service-yards",source:tt,text:"A small wing opens onto a paved yard. A clear route leads from the street to the main door under the gallery. These wings are excluded from the housing estimate."},{name:"Fen Hollen",location:[-134,0],view:"fen-hollen",source:"The Return of the King · V.4",text:"The Closed Door is in the rearward wall. The Silent Street lies down the winding way beyond it."},vo(6),{name:"The last ascent",location:[112,40],view:"viaduct",source:_e,text:"The gradient towards the lamp-lit way within the rock is described. The approach on a viaduct and the two bends under the spur are inferred."},{name:"The eastern chamber",location:[35,89],view:"ward",source:"The Return of the King · VI.5",text:"A chamber with a view to the east is provided at the Houses of Healing. Its exact position, furnishings and two windows are inferred."},{name:"The greensward",location:[1,121],view:"greensward",source:"The Return of the King · VI.5",text:"Patients may walk in a garden here and look out from the wall. The paths, seats and choice of trees are a reconstruction."}],Ks],la="http://www.w3.org/2000/svg",o2=r=>Number(r.toFixed(3)),Et=r=>r.map(o2).join(" "),mi=r=>"M"+r.map(Et).join("L")+"Z",Ys=(r,e)=>[r*Math.cos(e),r*Math.sin(e)],Nt=(r,e,t)=>`M${Et(Ys(r,e))}A${r} ${r} 0 ${t-e>Math.PI?1:0} 1 ${Et(Ys(r,t))}`;function mt([r,e,t,s,o],i=-t/2,a=-s/2,l=t,n=s){const c=Math.cos(o),h=Math.sin(o);return mi([[i,a],[i+l,a],[i+l,a+n],[i,a+n]].map(([d,f])=>[r+d*c+f*h,e-d*h+f*c]))}function s2(r){const e=qe[r],t=e.box,[,,s,o]=t;let i=mt(t);if(e.court){const[c,h]=e.court;i+=mt(t,-c/2,h-o/2,c,o-h)}const a=`<path d="${i}" fill-rule="evenodd"/>`;let l="";return e.wing&&(l=`<path class="plan-extension" d="${mt(t,-s/2,o/2,e.wing[0],e.wing[1])}"/>`),e.stair&&(l=`<path class="plan-stair" d="${mt(t,-s/2,o/2,e.stair[0],e.stair[1])}"/>`),`<g class="plan-house ${e.court?"vacant":e.floors>=6?"high":e.floors>=4?"medium":"low"}" data-plot="${r}"><title>${es(r)}</title>${a+l}</g>`}function i2(){return Object.entries(we.sites).map(([e,t])=>{const s=Ks.findIndex(o=>o.shape===e);return`<path d="${t.map(mi).join(" ")}" class="plan-building ${s>=0?"named":""}"${s>=0?' data-site="'+s+'"':""}/>`}).join("")+`
    <path class="plan-lane" d="M${we.lane.map(Et).join("L")}"/>
    <path class="plan-lane" data-site="${Ks.findIndex(e=>e.view==="prow-passage")}" d="M${we.prowWalk.map(Et).join("L")}"/>
    <path class="plan-climb covered" d="M${we.tunnel.map(Et).join("L")}"/>
    <path class="plan-climb" d="M${we.cut.map(Et).join("L")}"/>
    <g data-site="3">
      <ellipse cx="38.5" rx="15.82" ry="12.66" class="plan-court"/>
      <ellipse cx="38.5" rx="11.42" ry="8.39" class="plan-lawn"/>
      <circle cx="42" r="3.21" class="plan-pool"/>
      <circle cx="36" r="1.9" class="plan-tree"/>
    </g>
    ${we.towers.map(([e,t,s])=>`<circle cx="${e}" cy="${t}" r="${s}" class="plan-tower"/>`).join("")}
    <circle cx="-11" r="6.24" class="plan-tower" data-site="0"/>`}function a2(r,e){const t=qe.map((f,p)=>f.level===e?"":mt(f.box)).join(" "),s=r.levels[e-1].radius+1.9,o=r.levels[e]?.radius??0,i=mi([...we.spur.map(([f,p])=>[f,-p]),...we.spur.slice(0,-1).reverse()]),a=`<image x="-564" y="-336" width="900" height="672" href="${_t("textures/city-plan.webp")}"/>`;let l=`<defs>
    <mask id="plan-plate-mask" maskUnits="userSpaceOnUse" x="-564" y="-336" width="900" height="672">
      <circle r="${s}" fill="white"/>
      <path d="${i}" fill="${e===7?"white":"black"}"/>
      ${o?'<circle r="'+o+'" fill="black"/>':""}
    </mask>
    </defs>
    <g class="plan-relief">${a}</g>
    <g class="plan-contrast" mask="url(#plan-plate-mask)">${a}</g>
    <path class="plan-background" d="${t}"/>
    <path class="plan-axis" d="M-372 0H371M0 -362V362"/>`;for(const f of r.levels){const{id:p,radius:g,gateAngle:m}=f,v=r.terrain?.westernWalls?.filter(w=>w.level===p),u=v?.find(w=>w.side==="north")?.angle??-Math.PI,b=v?.find(w=>w.side==="south")?.angle??Math.PI,x=(p===1?8.8:5.6)/g,y=g-2,k=p===e?"current":p===e+1?"next":"other";l+=`<g class="plan-wall ${k}">
      <path d="${Nt(y,u,m-x)+Nt(y,m+x,b)}" stroke-width="4"/>
      <path class="plan-wall-edge" d="${Nt(g,u,m-x)+Nt(g,m+x,b)}"/>
      <path d="${mt([...Ys(y,m),p===1?18:11.2,6.3,Math.PI/2-m])}" class="plan-gate"/>
    </g>`}if(e===7)return l+i2();const n=we.tiers[e-1],c=[...n.spires,...n.stores,...n.annexes??[],...n.vaults??[]],h=f=>f.map(Et).join("L"),d=e===6?Math.PI:we.arc;for(const f of[n.walk,...n.outer.map(p=>p[0])]){const p=e===1?0:Math.asin((r.tunnels[e-2]?.exitHalfWidth??18)/f);if(n.road){const g=f*Math.sin(p),m=n.road.filter(([b,x],y,k)=>b<0?y<k.length/2:x<=-g),v=n.road.filter(([b,x],y,k)=>b<0?y>k.length/2:x>=g),u=n.road.slice(m.length-1,n.road.length-v.length+1);l+=`<path class="plan-street" d="M${h(m)}M${h(v)}"/>
        <path class="plan-tunnel" d="M${h(u)}"/>`}else l+=`<path class="plan-street" d="${Nt(f,-d,-p)+Nt(f,p,d)}"/>`,p&&(l+=`<path class="plan-tunnel" d="${Nt(f,-p,p)}"/>`)}return l+=`<path class="plan-climb" d="M${h(n.climb)}"/>
    <path class="plan-building" d="${c.map(f=>mt(f)).join(" ")}"/>`,n.stair&&(l+=`<path class="plan-steps" d="M${h(n.stair)}"/>`),e===6&&(l+=`<path class="plan-climb covered" d="M${h(we.tunnel)}"/>
    <path class="plan-climb" d="M${h(we.cut)}"/>`),n.lanes&&n.arches&&(l+=`<path class="plan-street" d="M${n.lanes.map(h).join("M")}"/>
      <path class="plan-bridges" d="${n.arches.map(f=>mt(f)).join(" ")}"/>`,l+=`<path class="plan-street" d="M247 0H357"/>
      <path class="plan-building named" data-site="1" d="M269.4 9V24.4H290.2V9H284.9V17.8H274.7V9Z"/>
      <rect class="plan-building named" data-site="2" x="269.65" y="-12.45" width="22.7" height="4.59"/>`),e===6&&(l+=`<path class="plan-building named" data-site="0" d="${we.wards.map(f=>mt(f)).join(" ")}"/>`),l+qe.map((f,p)=>f.level===e?s2(p):"").join("")}const xe=r=>document.getElementById(r),ca=new Intl.NumberFormat("en-GB",{maximumFractionDigits:0}),Ho=r=>[r.clientX,r.clientY],Mo=([r,e],[t,s])=>Math.hypot(r-t,e-s),ha=([r,e],[t,s])=>[(r+t)/2,(e+s)/2];function n2(r,e){const t=r.map(([s,o])=>[s,o]);for(let s=0;s<12;s++){let o=!1;for(let i=0;i<t.length;i++)for(let a=i+1;a<t.length;a++){const l=t[i],n=t[a],c=Mo(l,n);if(c>=e-1e-4)continue;const h=(e-c)*.5,d=c?h*(l[0]-n[0])/c:h,f=c?h*(l[1]-n[1])/c:0;l[0]+=d,l[1]+=f,n[0]-=d,n[1]-=f,o=!0}if(!o)break}return t}class r2{constructor(e,t,s){this.manifest=e,xe("compare-atlas").href=ra+"#compare";const o=xe("plan-circles");o.innerHTML=cn.map((a,l)=>`<button data-level="${l+1}" aria-label="${$o[l]} circle">${a}</button>`).join("");const i={signal:s};o.addEventListener("click",a=>{const l=Number(a.target.closest("[data-level]")?.dataset.level);l&&this.change(l)},i),xe("plan-reset").addEventListener("click",()=>this.change(this.level),i),xe("plan-shading").addEventListener("click",()=>{const a=this.svg.classList.toggle("unmarked");xe("plan-shading").setAttribute("aria-pressed",String(a))},i),xe("plan-in").addEventListener("click",()=>this.zoom(.54),i),xe("plan-out").addEventListener("click",()=>this.zoom(1/.54),i),this.selector.addEventListener("change",()=>{const a=this.selector.value;a?this.pick(Number(a.slice(1)),a.startsWith("h"),!0):this.change(this.level)},i);for(const a of["plan-visit","plan-roof"])xe(a).addEventListener("click",()=>{const l=this.selected>=0?Jo(this.selected)+(a==="plan-roof"?"-roof":""):this.landmark<0?ao[this.level-1][2]:zt[this.level-1][this.landmark].view;this.dialog.close(),t(l)},i);this.svg.addEventListener("wheel",a=>{a.preventDefault(),this.zoom(Math.exp(Math.max(-.6,Math.min(.6,a.deltaY*(a.deltaMode?.074:.004)))),Ho(a))},{...i,passive:!1}),this.svg.addEventListener("pointerdown",a=>{a.button===0&&(this.pointers.set(a.pointerId,Ho(a)),this.gesture=this.pointers.size===1?{id:a.pointerId,start:Ho(a),item:a.target.closest("[data-plot],[data-site]")}:void 0,this.svg.setPointerCapture(a.pointerId),this.svg.classList.add("dragging"))},i),this.svg.addEventListener("pointermove",a=>this.move(a),i),this.svg.addEventListener("pointerup",a=>{if(this.gesture?.id===a.pointerId){const l=this.gesture.item;if(l){const n=l.hasAttribute("data-plot");this.pick(Number(l.getAttribute(n?"data-plot":"data-site")),n,!1)}}this.release(a)},i),this.svg.addEventListener("pointercancel",a=>this.release(a),i),this.svg.addEventListener("lostpointercapture",a=>this.release(a),i),this.dialog.addEventListener("keydown",a=>{if(!(a.target===this.selector||a.ctrlKey||a.metaKey||a.altKey)){if(/^[1-7]$/.test(a.key))this.change(Number(a.key)),xe("plan-circles").querySelector('button[aria-pressed="true"]')?.focus({preventScroll:!0});else if(a.key==="+"||a.key==="=")this.zoom(.62);else if(a.key==="-")this.zoom(1/.62);else if(a.key==="0")this.change(this.level);else if(a.key.startsWith("Arrow"))this.pan(a.key==="ArrowLeft"?1:a.key==="ArrowRight"?-1:0,a.key==="ArrowUp"?1:a.key==="ArrowDown"?-1:0,56),this.frame();else return;a.preventDefault()}},i),this.observer=new ResizeObserver(()=>this.frame()),this.observer.observe(this.svg),s.addEventListener("abort",()=>{this.observer.disconnect(),this.svg.replaceChildren()},{once:!0})}svg=document.getElementById("plan-drawing");dialog=xe("plan-dialog");selector=xe("plan-choice");pointers=new Map;gesture;centre=[0,0];span=202;level=7;selected=-1;landmark=-1;scale=1;location="";observer;show(e,t=0){const s=io(e);if(t>=1&&t<=7)this.change(t);else if(s>=0)this.change(qe[s].level),this.pick(s,!0,!0);else if(!this.location||this.location!==e){const o=zt.findIndex(i=>i.some(a=>a.view===e));this.change(o<0?7:o+1),o>=0&&this.pick(zt[o].findIndex(i=>i.view===e),!1,!1)}else this.frame();this.location=e,xe("plan-circles").querySelector('button[aria-pressed="true"]')?.focus({preventScroll:!0})}release(e){this.pointers.delete(e.pointerId),this.pointers.size||this.svg.classList.remove("dragging"),this.gesture=void 0}move(e){const t=this.pointers.get(e.pointerId);if(!t)return;const s=Ho(e);this.gesture&&Mo(s,this.gesture.start)>5&&(this.gesture=void 0);const o=[...this.pointers].find(([i])=>i!==e.pointerId)?.[1];if(o){const i=ha(t,o),a=ha(s,o);this.pan(a[0]-i[0],a[1]-i[1]),this.zoom(Math.max(1,Mo(t,o))/Math.max(1,Mo(s,o)),a)}else this.pan(s[0]-t[0],s[1]-t[1]),this.frame();this.pointers.set(e.pointerId,s)}pan(e,t,s=1){this.centre[0]-=e*this.scale*s,this.centre[1]-=t*this.scale*s}zoom(e,t){const s=Math.max(27,Math.min(918,this.span*e));if(t){const o=this.svg.getBoundingClientRect();this.pan(t[0]-o.x-o.width/2,t[1]-o.y-o.height/2,s/this.span-1)}this.span=s,this.frame()}change(e){this.level=e,this.selected=this.landmark=-1,this.centre=[0,0],this.span=this.manifest.levels[e-1].radius*2.34,this.svg.classList.remove("unmarked"),xe("plan-shading").setAttribute("aria-pressed","false"),this.svg.innerHTML=a2(this.manifest,e);for(const[o,i]of zt[e-1].entries()){const a=document.createElementNS(la,"g");a.setAttribute("class","plan-key"),a.setAttribute("data-site",String(o)),a.setAttribute("data-spot",i.view),a.innerHTML=`<path/><circle r="10"/><text y=".34em">${o+1}</text><title>${i.name}</title>`,this.svg.append(a)}for(const o of xe("plan-circles").querySelectorAll("[data-level]"))o.setAttribute("aria-pressed",String(Number(o.dataset.level)===e));const t=(o,i)=>i?`<optgroup label="${o}">${i}</optgroup>`:"",s=o=>qe.map((i,a)=>i.level===e&&!!i.court===o?`<option value="h${a}">${es(a)}${o?"":" · "+i.floors+" floors"+(i.stair?" · stair":i.wing?" · wing":"")}</option>`:"").join("");this.selector.innerHTML=`<option value="">${$o[e-1]} circle · overview</option>`+t("Places",zt[e-1].map((o,i)=>`<option value="s${i}">${i+1} · ${o.name}</option>`).join(""))+t("Silent houses",s(!0))+t("Residential plots",s(!1)),xe("plan-label").textContent=`${$o[e-1]} circle   ·   ${this.manifest.levels[e-1].height.toFixed(2)} m`,xe("plan-key-houses").hidden=e===7,xe("plan-key-court").hidden=e!==7,this.describe(),this.frame()}pick(e,t,s){this.svg.classList.remove("unmarked"),xe("plan-shading").setAttribute("aria-pressed","false"),this.selected=t?e:-1,this.landmark=t?-1:e,this.selector.value=(t?"h":"s")+e,this.describe();const o=zt[this.level-1][e];if(!t&&o.view==="prow-passage"){const i=we.prowWalk[0][0],a=we.prowWalk.at(-1)[0];this.centre=[(i+a)/2,0],this.span=a-i+68}else if(s||!t&&o.view==="lookout"){const[i,a]=t?qe[e].box:o.location;this.centre=[i,a],this.span=t?76:this.level===7?139:123}this.frame()}describe(){const e=this.level-1,t=qe[this.selected],s=zt[e][this.landmark],o=we.homes.filter(c=>c.level===this.level),i=we.vacant.filter(c=>c.level===this.level).length;xe("plan-name").textContent=t?es(this.selected):s?.name??ao[e][0],xe("plan-reference").textContent=t?t.court?_e:tt:s?.source??(e===6?"Book V.1  ·  Many Partings":_e),xe("plan-explanation").textContent=t?ts(t):s?.text??ao[e][1],xe("plan-visit-title").textContent=t?"At the entrance":"View in 3D",xe("plan-roof").hidden=!t;const a=xe("plan-atlas");a.href=ra+(t?"?plot="+Jo(this.selected)+"#plots":e===6?"#citadel":"?circle="+this.level+"#levels"),a.textContent=(t?"Plot measurements":e===6?"Citadel survey":"Circle survey")+" ↗";const l=e===6?[["7","Wall towers"],["91.44 m","White Tower"]]:[[String(o.length),"Houses"],[String(i),"Silent courts"],[ca.format(o.reduce((c,h)=>c+Vs(h),0))+" m²","Gross floors"]];t&&(l.splice(0,l.length,[t.box[2].toFixed(1)+" m","Frontage"],[t.box[3].toFixed(1)+" m","Depth"]),t.court||l.push([ca.format(Vs(t))+" m²","Gross floors"])),xe("plan-figures").innerHTML=l.map(([c,h])=>`<div><dt>${h}</dt><dd>${c}</dd></div>`).join("");const n=t?t.court?"This court is excluded from residential capacity.":"The plot and number of storeys belong to the model. Floor area includes the wing where present.":void 0;if(xe("plan-method").textContent=n??(e===6?"The contours include projecting roofs. Dotted paths lead to the northern lodging and the prow.":"Choose a house on the drawing or in the list to see its frontage and roof. Plot lines follow the model’s wall faces."),this.svg.querySelectorAll(".selected").forEach(c=>c.classList.remove("selected")),this.svg.querySelector("#plan-ring")?.remove(),t){this.svg.querySelector('[data-plot="'+this.selected+'"]')?.classList.add("selected");const c=document.createElementNS(la,"circle");c.setAttribute("id","plan-ring"),this.svg.append(c)}else s&&this.svg.querySelectorAll('[data-site="'+this.landmark+'"]').forEach(c=>c.classList.add("selected"))}frame(){if(!this.dialog.open)return;const{width:e,height:t}=this.svg.getBoundingClientRect();if(e<2||t<2)return;const s=this.scale=this.span/Math.min(e,t),[o,i]=this.centre.map(v=>Math.min(348,Math.max(-348,v)));this.centre=[o,i],this.svg.setAttribute("viewBox",[o-e*s/2,i-t*s/2,e*s,t*s].join(" "));const a=zt[this.level-1],l=e<440?.881:1,n=24*s*l,c=o+s*(e/2-21),h=a.findIndex(v=>v.view==="lookout"),d=h>=0&&c>80&&a[h].location[0]>c,f=a.map((v,u)=>d&&u===h?[c,Math.min(0,(c-89-n)*1.17)]:v.location),p=n2(f,n);this.svg.querySelectorAll(".plan-key").forEach((v,u)=>{const[b,x]=p[u],y=s*l,k=v.querySelector("path");if(u===h&&d)k.setAttribute("d","M11 0h7m-3 -3 3 3-3 3");else{const[w,M]=f[u];k.setAttribute("d",Mo(p[u],f[u])<y*10?"":`M0 0l${(w-b)/y} ${(M-x)/y}`)}v.setAttribute("transform",`translate(${b} ${x}) scale(${y})`)});const g=this.svg.querySelector("#plan-ring");if(g){const[v,u,b,x]=qe[this.selected].box;g.setAttribute("cx",String(v)),g.setAttribute("cy",String(u)),g.setAttribute("r",String(Math.max(.5*Math.hypot(b,x)+1,13*s)))}const m=[1,2,5,10,20,50,100,200].filter(v=>v<=s*e*.225).pop()??1;xe("plan-bar").style.width=m/s+"px",xe("plan-distance").textContent=m+" m"}}const l2={"north-row":"Two flights reach the upper household of House 294. This is one of 46 outside stairs distributed between lower dwellings. Their locations are reconstructed.",stalls:"Nine small traders face the street. The position of the stalls, the goods and the striped awnings are inferred.",well:"The stone curb and wooden winding drum stand at the southern end of the market. Their position and the arrangement of the winding gear are inferred.","wall-walk":"Seven towers stand at equal intervals along the wall in the account of the manuscript plan. This view looks towards one of them from the southern walk. The form of the tower and the lodgings inside the wall are inferred.","high-ledge":"From the north face of Mindolluin the Citadel stands clear of the mountain. The White Tower rises above the seven towers of its wall. The ledge and the farmland in the distance are reconstructed.","service-yards":"Here the houses of the sixth circle face a row of enclosed yards across the street. The yards and their service wings are inferred. They contribute no floor area to the housing estimate.",outwall:"The outer face of the wall is black and smooth. The pale stone on the wall walk, the form of its towers and their spacing are a reconstruction.",lampwrights:"In the first circle, Rath Celerdain leads straight to the Great Gate. Its name is the Street of Lampwrights. The workshop, sign and lanterns are conjectural.",arcade:"The stone houses of Minas Tirith are described as tall, with narrow streets between them. The galleries across the lanes are one way to fit dwellings over a public passage.","second-gate":"The second gate faces towards the south. The upward street then crosses the rock through the first of five arched passages. The flag, doors and landing are inferred.","third-gate":"The third gate faces towards the north. The next stretch of the street rises on the other side of the rock. The door leaves and jambs are a reconstruction.","fourth-gate":"Above the third gate the road alternates from side to side. The orientation of this gate follows that sequence. The precise angle and the housing below it are inferred.","fourth-street":"The main street continues between a gate in the south and the next ascent in the north. The row of shops in the fourth circle is an interpretation.","fifth-gate":"The fifth gate is turned towards the north in the alternating sequence. At the rear of the city, the height of its wall corresponds to the shoulder of rock.","fifth-street":"The fifth street passes through the rock on its way to the sixth gate. The stone façades, shops and openings are reconstructed.","sixth-gate":"The sixth gate faces towards the south. The Houses of Healing are on this side of the city. The arches that carry the rising road above the street are inferred.",greensward:"The greensward of the Houses of Healing lies behind the south wall, overlooking the Anduin. The walks, stone seats, lamps and tree species are inferred.",ward:"The Houses of Healing have a room from which a patient may look east. The two stone arches, chair, table and view from this particular floor are a reconstruction.",viaduct:"The last stretch of the climb enters the rock and is lit by lamps. The supporting arches and two bends under the paved summit are inferred.","seventh-plan":"The plan described in Sauron Defeated, “Many Partings” (p. 67), has seven towers at equal intervals. The court is seven hundred feet above the plain. The hall below the White Tower, the residence to the west and the hall of feasts to the north follow the text and the sketch described in Sauron Defeated. The other plots are inferred.",merethrond:"Christopher Tolkien describes a sketch in which the hall of feasts lies north of the Tower Hall. The dimensions of Merethrond, its buttresses and the roof lantern are inferred.",cloister:"The lodgings and covered walks south of the Tower Hall give a second approach to the forecourt. The form and use of this court are conjectural.","north-way":"The way from the Tower Hall to the northern lodging runs between high stone buildings and ends at a stair. The route here is reconstructed between the actual doorways.",mess:"The Guard has its own mess. It occupies a small building near the northern lodging in this reconstruction. Its exact address is unknown.","north-window":"Three high windows look north over the bend of the Anduin. The deep sill hides the view from a small observer on the floor. Hold Z to look towards the river. The distance to this reach is inferred from the map.","north-room":"The lodging is reached by a stair and has three deep windows towards the north. The beds, curtains, table and chairs follow the room described in Book V. The floor plan is inferred.",stores:"A long stair leads down from a door on the north side of the Tower. Below it, a wide lamp-lit passage has hatches opening into stores. The spacing of the vaults is inferred.","five-leagues":"Seen from above the eastern gate, the river at Osgiliath is about five leagues away. The line of sight follows the working map. Hold Z for a closer look at the broken crossing.",woods:"Across the Anduin, Ithilien lies between the river and the mountains. The groves in this valley are inferred from the geography and descriptions of the wooded land.",arrival:"The city stands on the Hill of Guard below Mindolluin. Frodo sees the pennons from Amon Hen in The Fellowship of the Ring, Book II, chapter 10. Their colours are inferred.",ridge:"The Hill of Guard is joined to Mindolluin by a narrow shoulder at the level of the fifth wall. The rock ledge above it and the bends in the road are reconstructed.",watch:"The western shoulder carries the road to the houses of the dead. Across the fields, the Anduin bends towards the Harlond. The exact slopes are reconstructed.",afterglow:"The plain white standard belongs to the Stewards. The many-sided lantern and crystal point are a reading of the tower seen by Pippin.",ascent:"An ancient way climbs Mindolluin from its southern foot. The path here follows the grade of the model. Its turns and individual stone steps are inferred.","high-field":"The Kings went to a high field below the mountain snows. The view down to the towers and the position on the southern spur inform this reconstruction of its edge.",seedling:"In the stony waste a single young White Tree will be found and taken to the City. This March scene imagines its appearance before the flowering. Its position in the field is conjectural.",mindolluin:"The White Mountains run west from Mindolluin. The relief, snow line and shape of the surrounding peaks are imagined.",townlands:"Pippin sees cultivated fields, orchards, drying kilns, granaries, livestock pens and cattle sheds. The layout of this working yard and its buildings is a reconstruction.",brook:"Many small streams descend from the uplands through the Pelennor to Anduin. Their courses, the bridge on this road and the openings through the outer wall are inferred.","south-road":"Covered wains use the paving. To the east runs a green riding strip, then a low wall. The widths of the two lanes and the pattern of traffic are inferred.",tenements:"An outside stair gives access to a separate upper dwelling. The upper rooms, extensions and stair layouts are part of the housing estimate. Tolkien gives no census for the city.",vaults:"These sheltered yards occupy the reconstructed western ends of the lower circles. Their buildings are outside the estimate for residential floor area.",approach:"Pippin and Gandalf see farmland, folds and orchards inside the Rammas. This approach follows the road from Osgiliath.",gate:"The outer face of the first wall is dark, smooth and hard. The Great Gate faces east. Iron doors roll open on steel posts. The paired towers, carved figures and silver relief are a reconstruction.",threshold:"The first circle passes across the foot of the great rock. Only the five higher streets enter tunnels. The ironwork follows the description of the doors in Book V, chapter 4.",lookout:"A stone seat stands below the sill at the eastern end of the battlement. From this height the Great Gate and the three roads draw together below the viewer.",terraces:"The second gate faces partly south, the third partly north. The way alternates as it ascends, cutting through the rock. The gradients and exact turns are inferred.",citadel:"The Court of the Fountain lies before the doors of the Tower Hall. The plan described in Sauron Defeated, “Many Partings”, places seven towers at equal intervals around the highest circle, one beside the gate.",palace:"The arrangement follows the text and published accounts of Tolkien’s rough Citadel plan. The exact building footprints and the profiles of the roofs are inferred.","high-court":"A guard stands at either side of the Hall entrance. The book describes the guards and the great doors. The arcaded porch is reconstructed.",anor:"The secret room beneath the summit has narrow windows. Unfinished Tales, Part IV, “The Palantíri”, describes low round tables of black marble with a hollow for the stone. The vault, floor hatch and size of this stone are inferred.",throne:"The empty throne is raised above the plain black seat of the Steward. Figures of the kings stand between black marble pillars. Many-coloured strands cross the white pavement beneath the gold vault (V.1, corrected text).","kings-house":"The royal residence stands behind the Tower Hall. Merethrond lies north of it. The roof lantern, windows and small courts are interpretations.",tree:"The old White Tree still stands by the fountain, leafless, with a broken branch over the water. The new sapling comes later, in Book VI, chapter 5.","seventh-gate":"The east-facing gate bears the head of a crowned king. The carving here borrows the swept wings and high crown from Tolkien’s sketch in Letter 211.","prow-passage":"Follow the dark bands through the arch south of the Seventh Gate. They lead around the cutting to the stone seat at the prow. The position and form of this small gate are inferred.",prow:"The edge of the rock projects east like a ship’s keel. Five lower streets pass through it. The first circle remains open across its foot.",healing:"The wards and their lawns lie on the south of the sixth circle, close to the Citadel gate. The garden looks south and east, as in Book VI, chapter 5.",hallows:"The Silent Street runs west among pale domes and stone figures. The House of the Stewards has a great dome. The ribbing and the individual tomb sites are inferred.","fen-hollen":"A porter keeps the Closed Door in the rear wall of the sixth circle. Beyond it, a winding road descends towards the tombs.",shoulder:"The neck joining the city hill to the mountain rises to the height of the fifth wall. Its exposed rock faces and the turns of the road are reconstructed.","west-walls":"The upper two walls close behind the Citadel. The lower five end against the hill in this interpretation of the western slope.","south-walls":"The south side reveals the staggered gates and rising streets. The spacing of buildings and height of each intermediate terrace are estimates.",track:"A farm lane winding through the townlands of Minas Tirith. The groves and orchards follow the description of the Pelennor. The wheel tracks and the bend in the lane are imagined.",orchard:"Pippin sees orchards, pastures and homesteads within the outer defences. The planting, track and individual farms are reconstructed.",riverbank:"The crossing at Osgiliath lies northeast of Minas Tirith. The width of the river, gravel bars and trees are inferred.",pelennor:"The wall around the Pelennor encloses an inhabited landscape. Its course follows the working map and the distances in the opening of Book V.",anduin:"Osgiliath occupies both banks of the Anduin. The city is shown after the loss of the last bridge in 3018. The street plan is reconstructed.",causeway:"The road from Osgiliath passes between two towers in the Rammas Echor. The model puts them four leagues from the Great Gate.",osgiliath:"Boromir recalls the destruction of the last bridge. Broken approaches and surviving piers are inferred. The Dome of Stars had already fallen centuries earlier.",harlond:"The port lies outside the southern wall of the Pelennor, where the river runs closest to the city. Its wharves, hoists and boats are reconstructed.",overhead:"Seven walls ascend towards the Citadel. The level of the highest court and the rise of the White Tower follow the text. The radii are estimates.",front:"The Great Gate faces east. The keel divides the circles above the first and reaches from the Citadel towards the opening in the outer wall.",alley:"This street is an example of how narrow houses with shared walls, upper dwellings, court wings and outdoor stairs could fit inside the first circle.",market:"The shops and stalls are an imagined market in the third circle. The arches leave the route between gates clear.",potters:"The workshops and their wares are an interpretation of everyday life in the city. Their location is conjectural.",fountain:"A reconstructed wayside basin on the lower avenue. The fountain beside the White Tree stands much higher, inside the Citadel.","paved-way":"The second gate faces partly south, the third partly north. This view follows the climb to the third gate. The vaulted shops and chambers under the stairs are inferred.",stables:"These country stables are reconstructed from the description of the Pelennor. The stalls used by the riders in Book V are inside the sixth circle.",guesthouse:"The Old Guesthouse stands on Lampwrights’ Street in the first circle. The two wings embrace a small lawn. The proportions of the court are inferred.",messengers:"Shadowfax is taken to the sixth-circle stables, near the lodgings for messengers. Their precise location along this street is inferred."};function da(r){const e=r.reference.match(/^(ROTK|FOTR|TTT)-([IV]+)\.(\d+)$/),t=e?(e[1]==="ROTK"?"The Return of the King":e[1]==="TTT"?"The Two Towers":"The Fellowship of the Ring")+" · Book "+e[2]+", chapter "+e[3]:r.reference==="HoME-IX"?"Sauron Defeated · Many Partings":r.reference==="tolkien-1948"?"Tolkien’s working map of Gondor":"Reconstructed location",s=qe[io(r.id)];return s?[t,s.court?ts(s):ts(s)+". The model gives this plot "+Math.round(Vs(s))+" m² of gross floor area. Its address and form are inferred."]:[t,l2[r.id]??r.subtitle]}const fa=r=>r.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim(),R=r=>{const e=document.getElementById(r);if(!e)throw new Error(`Missing interface element: ${r}`);return e};function Bo(r,e,t){R("loading").hidden=!0,R("fatal-error").hidden=!1,R("error-title").textContent=r,R("error-description").textContent=e,R("retry-button").onclick=t,R("retry-button").focus()}class c2{constructor(e){this.app=e;const t={signal:this.abort.signal};this.cityPlan=new r2(e.manifest,o=>this.navigate(o),this.abort.signal),e.addEventListener("progress",o=>{const{value:i,message:a}=o.detail,l=Math.round(i*100);R("loading-fill").style.width=`${l}%`,R("loading-percent").textContent=`${l}%`,R("loading-message").textContent=a,document.querySelector("[role=progressbar]").setAttribute("aria-valuenow",String(l))},t),e.addEventListener("ready",()=>{R("loading").classList.add("complete"),this.loadingTimer=window.setTimeout(()=>R("loading").hidden=!0,750),R("scene-status").textContent="PREPARING FLIGHT"},t),e.addEventListener("flightready",()=>{R("scene-status").textContent="EXPLORING GONDOR"},t),e.addEventListener("notice",o=>{const{message:i,retry:a}=o.detail;this.toast(i,a)},t),e.addEventListener("fatal",o=>{const{title:i,message:a,retry:l}=o.detail;Bo(i,a,l)},t),e.addEventListener("viewchange",o=>this.view(o.detail),t),e.addEventListener("settingschange",()=>this.settings(),t),e.addEventListener("dispose",()=>this.dispose(),t),e.flight.addEventListener("modechange",()=>this.mode(),t),e.flight.addEventListener("lockchange",()=>this.mode(),t),e.flight.addEventListener("speedchange",()=>{R("flight-speed").value=String(Math.round(e.flight.speed)),R("speed-value").textContent=`${Math.round(e.flight.speed)} m/s`},t),document.querySelectorAll("[data-dialog]").forEach(o=>o.onclick=()=>this.open(o.dataset.dialog)),document.querySelectorAll(".close-dialog").forEach(o=>o.onclick=()=>o.closest("dialog").close()),document.querySelectorAll("dialog").forEach(o=>{o.addEventListener("close",()=>{e.flight.orbit.enabled=e.flight.mode==="helicopter"&&!document.querySelector("dialog[open]")},t),o.addEventListener("click",i=>{const a=o.getBoundingClientRect();i.target===o&&(i.clientX<a.left||i.clientX>a.right||i.clientY<a.top||i.clientY>a.bottom)&&o.close()},t)}),R("mode-helicopter").onclick=()=>e.flight.setMode("helicopter"),R("mode-drone").onclick=()=>{e.flight.setMode("drone"),e.flight.capture()},R("capture-button").onclick=()=>void e.flight.capture(),R("reset-button").onclick=()=>this.navigate("arrival"),R("home-link").onclick=o=>{o.preventDefault(),this.navigate("arrival")},R("overhead-button").onclick=()=>this.navigate("overhead"),R("places-overhead").onclick=()=>{this.closeDialogs(),this.navigate("overhead")},R("explore-button").onclick=()=>this.open("places-dialog"),R("lens-toggle").onclick=()=>e.flight.magnify(!e.flight.magnified),e.flight.addEventListener("lenschange",()=>{R("lens-toggle").setAttribute("aria-pressed",String(e.flight.magnified))},t),window.addEventListener("keyup",o=>{o.code==="KeyZ"&&e.flight.magnify(!1)},t),R("previous-place").onclick=()=>this.browse(-1),R("next-place").onclick=()=>this.browse(1),R("hide-hud").onclick=()=>this.hud(!1),R("restore-hud").onclick=()=>this.hud(!0),R("tour-start").onclick=()=>e.startTour(),R("tour-pause").onclick=()=>e.pauseTour(!e.tour?.paused),R("tour-exit").onclick=()=>e.stopTour(),R("tour-prev").onclick=()=>e.stepTour(-1),R("tour-next").onclick=()=>e.stepTour(1),e.addEventListener("tourchange",()=>this.tourControls(),t),window.addEventListener("pointermove",()=>{e.tour&&!e.tour.paused&&this.revealTour()},t),R("photo").onclick=()=>void this.photograph(),R("light-toggle").onclick=()=>this.light(At[(At.indexOf(e.options.light)+1)%At.length]);for(const o of At)R(`preset-${o}`).onclick=()=>this.light(o);for(const[o,i]of[["adaptive","adaptive"],["use-optics","optics"]]){const a=R(o);a.onchange=()=>e.setFilm({[i]:a.checked})}const s=R("exposure");s.oninput=()=>e.setFilm({exposure:s.valueAsNumber}),s.ondblclick=()=>e.setFilm({exposure:0}),document.querySelectorAll("input[name=quality]").forEach(o=>o.onchange=()=>e.setQuality(o.value)),R("resolution-scale").oninput=o=>e.setResolution(Number(o.target.value)/100),R("flight-speed").oninput=o=>e.flight.setSpeed(Number(o.target.value)),R("show-performance").onchange=o=>{e.options.performance=o.target.checked,e.save(),this.settings()},R("show-labels").onchange=o=>{e.options.labels=o.target.checked,e.save(),this.settings()},R("motion-toggle").onchange=o=>e.setReducedMotion(o.target.checked),R("map-toggle").onclick=()=>{const o=R("map-content").hidden;R("map-content").hidden=!o,R("map-toggle").classList.toggle("active",o),R("map-toggle").setAttribute("aria-expanded",String(o)),R("map-toggle").setAttribute("aria-label",`${o?"Collapse":"Expand"} the map`)},R("toast-close").onclick=()=>{this.recoveries.shift(),this.recoveries.length?this.toast(this.recoveries[0].message):R("toast").hidden=!0},R("fullscreen-button").hidden=!document.fullscreenEnabled,R("fullscreen-button").onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{this.toast("Fullscreen is unavailable in this browser window.")}},document.addEventListener("fullscreenchange",()=>R("fullscreen-button").setAttribute("aria-label",document.fullscreenElement?"Leave fullscreen":"Enter fullscreen"),t),R("benchmark-button").onclick=()=>void this.benchmark(),window.addEventListener("keydown",o=>this.key(o),t),window.addEventListener("hashchange",()=>{const o=location.hash.slice(1);(io(o)>=0||e.manifest.viewpoints.some(i=>i.id===o))&&e.visit(o)},t),this.places(),this.map(),this.markers(),this.settings(),this.view(e.currentView),this.mode(),this.hud(new URLSearchParams(location.search).get("hud")!=="off"),document.querySelectorAll("*").forEach(o=>{(o.onclick||o.onchange||o.oninput)&&this.controls.add(o)}),e.onFrame=()=>this.frame()}direction=new F;projected=new F;pins=[];accepted=[];pinView=new ne;lastPinView=new ne;pinWidth=0;pinHeight=0;lastReadout=0;toastTimer=0;loadingTimer=0;tourTimer=0;recoveries=[];abort=new AbortController;controls=new Set;generated=[];disposed=!1;cityPlan;dispose(){if(!this.disposed){this.disposed=!0,this.abort.abort(),clearTimeout(this.toastTimer),clearTimeout(this.loadingTimer),clearTimeout(this.tourTimer),document.body.classList.remove("touring"),R("tour-controls").hidden=!0;for(const e of this.controls)e.onclick=null,e.onchange=null,e.oninput=null,e.ondblclick=null;this.controls.clear(),R("retry-button").onclick=null;for(const e of this.generated)e.remove();this.generated.length=0,this.pins.length=0,this.recoveries.length=0,this.app.onFrame=()=>{}}}revealTour(){const e=R("tour-controls");e.classList.remove("faded"),clearTimeout(this.tourTimer),this.app.tour?.paused||(this.tourTimer=window.setTimeout(()=>e.classList.add("faded"),2100))}tourControls(){const e=this.app.tour,t=R("tour-controls"),s=t.hidden;if(document.body.classList.toggle("touring",!!e),t.hidden=!e,!e){clearTimeout(this.tourTimer);const i=new URL(location.href);i.searchParams.delete("tour"),i.searchParams.delete("view"),i.hash=this.app.currentView.id,this.updateURL(i),this.app.canvas.focus({preventScroll:!0});return}s&&this.app.canvas.focus({preventScroll:!0});const o=e.paused?"Resume":"Pause";R("tour-pause").setAttribute("aria-label",o+" tour"),R("tour-pause").title=o+" (Space)",document.getElementById("tour-icon").setAttribute("href",e.paused?"#i-play":"#i-pause"),s&&document.body.classList.contains("hud-hidden")?t.classList.add("faded"):this.revealTour()}openPlan(e){this.open("plan-dialog",e)}open(e,t=0){if(this.app.stopTour(),this.closeDialogs(),this.app.flight.stop(!0),this.app.flight.orbit.enabled=!1,e==="places-dialog"){const s=R("place-search");s.value="",this.filterPlaces("")}e==="plan-dialog"&&!R("map-content").hidden&&R("map-toggle").click(),R(e).showModal(),e==="plan-dialog"&&this.cityPlan.show(this.app.currentView.id,t),e==="places-dialog"&&(matchMedia("(pointer:fine)").matches&&R("place-search").focus({preventScroll:!0}),R("places-list").querySelector('button[aria-current="true"]')?.scrollIntoView({block:"nearest"}))}closeDialogs(){document.querySelectorAll("dialog[open]").forEach(e=>e.close())}navigate(e){this.app.visit(e);const t=new URL(location.href);t.searchParams.delete("view"),t.searchParams.delete("plan"),t.hash=e,this.updateURL(t)}updateURL(e){try{history.replaceState(null,"",e.href)}catch{}}light(e){this.app.setLight(e);const t=new URL(location.href);t.searchParams.has("light")&&(t.searchParams.set("light",e),this.updateURL(t))}browse(e){const t=this.app.currentView.id,s=io(t);if(s>=0){const a=Jo((s+e+qe.length)%qe.length);this.navigate(a+(t.endsWith("-roof")?"-roof":""));return}const o=this.app.manifest.viewpoints,i=o.indexOf(this.app.currentView);this.navigate(o[i<0?e<0?o.length-1:0:(i+e+o.length)%o.length].id)}hud(e){document.body.classList.toggle("hud-hidden",!e),R("restore-hud").hidden=e,!e&&document.activeElement!==this.app.canvas&&this.app.canvas.focus({preventScroll:!0})}async photograph(){const e=R("photo");if(!(e.disabled||!this.app.ready)){e.disabled=!0,e.setAttribute("aria-busy","true");try{const t=await this.app.photograph();if(this.disposed)return;const s=URL.createObjectURL(t),o=document.createElement("a");o.href=s,o.download=`Minas-Tirith-${this.app.currentView.id}-${this.app.options.light}.png`,document.body.append(o),o.click(),o.remove(),window.setTimeout(()=>URL.revokeObjectURL(s),3e4),this.toast(`PNG · ${this.app.canvas.width} × ${this.app.canvas.height}`)}catch(t){this.disposed||this.toast(t instanceof Error?t.message:"Could not save this view.")}finally{e.disabled=!1,e.removeAttribute("aria-busy")}}}key(e){if(dn(e.target)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]"))return;const t=e.code;if(!e.repeat){if(t==="KeyV"){e.preventDefault(),this.app.tour?this.app.stopTour():this.app.startTour();return}if(this.app.tour){if(t==="KeyH"){e.preventDefault();const s=R("tour-controls");s.classList.contains("faded")?this.revealTour():(clearTimeout(this.tourTimer),this.app.canvas.focus({preventScroll:!0}),s.classList.add("faded"));return}if(t==="Space"){e.preventDefault(),this.app.pauseTour(!this.app.tour.paused);return}if(t==="BracketRight"||t==="BracketLeft"){e.preventDefault(),this.app.stepTour(t==="BracketRight"?1:-1);return}if(t==="KeyP"){e.preventDefault(),this.photograph();return}if(["Tab","ShiftLeft","ShiftRight","Enter"].includes(t))return;if(this.app.stopTour(),t==="Escape"){e.preventDefault();return}}t==="KeyZ"?(e.preventDefault(),this.app.flight.magnify(!0)):t==="Escape"&&this.app.flight.magnified?this.app.flight.magnify(!1):t==="Digit1"?(e.preventDefault(),this.app.flight.setMode("helicopter")):t==="Digit2"?(e.preventDefault(),this.app.flight.setMode("drone"),this.app.flight.capture()):t==="KeyR"?(e.preventDefault(),this.navigate("arrival")):t==="KeyO"?(e.preventDefault(),this.navigate("overhead")):t==="KeyH"?(e.preventDefault(),this.hud(document.body.classList.contains("hud-hidden"))):t==="KeyM"?(e.preventDefault(),e.shiftKey?this.openPlan(0):R("map-toggle").click()):t==="KeyP"?(e.preventDefault(),this.photograph()):t==="KeyL"?(e.preventDefault(),R("light-toggle").click()):t==="BracketRight"||t==="BracketLeft"?(e.preventDefault(),this.browse(t==="BracketRight"?1:-1)):t==="KeyG"?(e.preventDefault(),this.open("places-dialog")):e.key==="?"&&(e.preventDefault(),this.open("help-dialog"))}}filterPlaces(e){const t=fa(e).split(/\s+/);let s=0;for(const o of R("places-list").querySelectorAll("[data-view]"))o.hidden=!t.every(i=>o.dataset.search.includes(i)),o.hidden||s++;R("places-count").textContent=String(s),R("no-places").hidden=s>0}places(){const e=R("places-list"),t={arrival:"Across the Pelennor",gate:"First circle",terraces:"The terraced city",citadel:"Seventh circle",tree:"Court of the Fountain",healing:"Sixth circle · reconstructed",hallows:"The Silent Street · reconstructed","fen-hollen":"Sixth circle · reconstructed",shoulder:"Behind the Citadel",pelennor:"Beyond the outer wall",anduin:"Toward Osgiliath",alley:"A reconstructed street",approach:"Across the Pelennor","paved-way":"Second circle"},s=this.app.manifest.viewpoints,o=5,i=Math.ceil(s.length/o);e.style.setProperty("--atlas",`url("${_t("textures/views.webp")}")`),R("places-count").textContent=String(s.length);const a=R("place-search");a.oninput=()=>this.filterPlaces(a.value),a.addEventListener("keydown",l=>{l.key==="Enter"&&e.querySelector("button:not([hidden])")?.click()},{signal:this.abort.signal});for(const[l,n]of s.entries()){const c=document.createElement("button");c.className="place-button",c.dataset.view=n.id;const h=document.createElement("span");h.className="place-number",h.textContent=String(l+1).padStart(2,"0");const d=document.createElement("span");d.className="place-name",d.append(n.title);const f=document.createElement("small");f.textContent=t[n.id]||n.subtitle,d.append(f);const p=document.createElementNS("http://www.w3.org/2000/svg","svg");p.setAttribute("viewBox","0 0 24 24"),p.setAttribute("aria-hidden","true");const g=document.createElementNS("http://www.w3.org/2000/svg","use");g.setAttribute("href","#i-chev"),p.append(g);const m=document.createElement("span");m.className="place-preview",m.setAttribute("aria-hidden","true"),m.style.backgroundSize=`${o*100}% ${i*100}%`,m.style.backgroundPosition=`${l%o*100/(o-1)}% ${Math.floor(l/o)*100/Math.max(1,i-1)}%`,c.dataset.search=fa([n.id,n.title,n.subtitle,n.category,t[n.id],da(n)[1]].join(" ")),c.append(m,h,d,p),c.onclick=()=>{this.closeDialogs(),this.navigate(n.id)},e.append(c),this.generated.push(c)}}map(){const e=document.getElementById("map-rings");for(const t of this.app.manifest.levels){const s=t.radius,o=this.app.manifest.terrain?.westernWalls?.filter(c=>c.level===t.id),i=o?.find(c=>c.side==="north")?.angle??-2.28,a=o?.find(c=>c.side==="south")?.angle??2.28,l=c=>`${s*Math.cos(c)} ${s*Math.sin(c)}`,n=document.createElementNS("http://www.w3.org/2000/svg","path");n.setAttribute("d",t.id>=6?`M${s} 0 A${s} ${s} 0 1 1 ${-s} 0 A${s} ${s} 0 1 1 ${s} 0`:`M${l(i)} A${s} ${s} 0 1 1 ${l(a)}`),n.setAttribute("class","map-level"),e.append(n),this.generated.push(n)}}markers(){for(const e of this.app.manifest.landmarks){const t=document.createElement("button");t.className="landmark-pin",t.hidden=!0;const s=document.createElement("span");s.textContent=e.name,t.append(s),t.setAttribute("aria-label",`Visit ${e.name}`),t.onclick=()=>this.navigate(e.viewpoint),R("landmark-pins").append(t),this.generated.push(t),this.pins.push({node:t,point:new F().fromArray(e.position),width:0,x:0,y:0})}}placePins(){const{canvas:e,camera:t,collision:s}=this.app,o=e.clientWidth,i=e.clientHeight;if(!s.ready||!o||!i||document.body.classList.contains("hud-hidden")||(this.pinView.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),o===this.pinWidth&&i===this.pinHeight&&this.lastPinView.equals(this.pinView)))return;if(!this.pinWidth){for(const l of this.pins)l.node.hidden=!1;for(const l of this.pins)l.width=l.node.offsetWidth}this.lastPinView.copy(this.pinView),this.pinWidth=o,this.pinHeight=i;const a=this.accepted;a.length=0;for(const l of this.pins){const n=this.projected.copy(l.point).applyMatrix4(this.pinView),c=(n.x*.5+.5)*o,h=(-n.y*.5+.5)*i-20,d=t.position.distanceToSquared(l.point),f=n.z>(t.reversedDepth?0:-1)&&n.z<1&&d<3500**2&&d>4&&h>Math.min(108,i*.24)&&h<i-Math.min(o<700?209:143,i*.33)&&c>l.width*.5+12&&c<o-l.width*.5-12&&!a.some(p=>Math.abs(c-p.x)<(l.width+p.width)*.5+12&&Math.abs(h-p.y)<61)&&!s.occluded(t.position,l.point);l.node.hidden=!f,f&&(l.x=c,l.y=h,a.push(l),l.node.style.left=c+"px",l.node.style.top=h+"px")}}description(){const e=this.app.currentView,t=this.app.options.light==="night";R("view-description").textContent=t&&e.id==="riverbank"?"Moonlight among the reeds of the western bank":t&&e.id==="afterglow"?"Stars above the Tower of Ecthelion":e.subtitle}view(e){R("view-title").textContent=e.title,R("tour-title").textContent=e.title,this.app.tour&&(R("tour-prev").disabled=this.app.tour.index<=0,R("tour-next").disabled=this.app.tour.index>=ft.length-1),this.description();const t=io(e.id),s=qe[t],o=s?t+1:this.app.manifest.viewpoints.findIndex(c=>c.id===e.id)+1,i=s?qe.length:this.app.manifest.viewpoints.length;R("shot-index").textContent=String(o).padStart(2,"0"),R("shot-total").textContent=String(i),R("explore-button").setAttribute("aria-label",`${s?"Plot":"View"} ${o} of ${i}. Choose a place`);const[a,l]=da(e);R("source-heading").textContent=e.title+"  ·  "+a,R("source-text").textContent=l;const n={"high-ledge":"MINDOLLUIN · NORTHERN LEDGE","service-yards":"SIXTH CIRCLE · SERVICE COURTS","north-row":"FIRST CIRCLE · HOUSE 294","wall-walk":"THE CITADEL · SOUTHERN WALL",well:"THIRD CIRCLE · SOUTH OF THE MARKET",stalls:"THIRD CIRCLE · THE MARKET",lampwrights:"FIRST CIRCLE · THE ARCADE",arcade:"FIRST CIRCLE · CROSS LANE","second-gate":"SECOND CIRCLE · SOUTH","third-gate":"THIRD CIRCLE · NORTH","fourth-gate":"FOURTH CIRCLE · SOUTH","fourth-street":"FOURTH CIRCLE · THE SHOPS","fifth-gate":"FIFTH CIRCLE · NORTH","fifth-street":"FIFTH CIRCLE · THE SHOPS","sixth-gate":"SIXTH CIRCLE · SOUTH",ward:"SIXTH CIRCLE · HOUSES OF HEALING",viaduct:"SIXTH CIRCLE · THE ASCENT","seventh-plan":"THE CITADEL · NORTH AT TOP",merethrond:"THE CITADEL · HALL OF FEASTS",cloister:"THE CITADEL · SOUTH COURT","north-way":"THE CITADEL · NORTHERN LANE",mess:"THE CITADEL · THE GUARD",outwall:"FIRST CIRCLE · THE OUTER FACE",greensward:"SIXTH CIRCLE · THE GARDEN","north-window":"THE CITADEL · LOOKING NORTHEAST","north-room":"THE CITADEL · NORTHERN LODGING",stores:"THE CITADEL · BENEATH THE TOWER","five-leagues":"EASTERN BATTLEMENT · NORTHEAST",woods:"ITHILIEN · THE EAST BANK",arrival:"ACROSS THE PELENNOR",watch:"THE HILL OF GUARD",afterglow:"ABOVE THE PELENNOR",ridge:"MINDOLLUIN · NORTHWEST OF THE CITY",anor:"THE WHITE TOWER · UNDER THE SUMMIT",track:"THE PELENNOR · ORCHARD LANE",townlands:"THE PELENNOR · FARMLAND",brook:"THE PELENNOR · THE HARBOUR ROAD","south-road":"THE PELENNOR · SOUTH OF THE GATE",tenements:"FIRST CIRCLE · UPPER DWELLINGS",vaults:"SECOND CIRCLE · WESTERN YARDS",mindolluin:"THE WHITE MOUNTAINS",causeway:"THE RAMMAS ECHOR",osgiliath:"THE RIVER CROSSING",harlond:"THE LOWER ANDUIN",orchard:"THE PELENNOR",riverbank:"THE ANDUIN",palace:"THE CITADEL",guesthouse:"FIRST CIRCLE · RATH CELERDAIN",messengers:"SIXTH CIRCLE · THE RIDERS’ LODGINGS","seventh-gate":"SEVENTH CIRCLE · THE CITADEL GATE","prow-passage":"SEVENTH CIRCLE · THE SOUTH POSTERN",prow:"SEVENTH CIRCLE · THE EASTERN BATTLEMENT",throne:"SEVENTH CIRCLE · THE TOWER HALL","high-court":"SEVENTH CIRCLE · THE HIGH COURT","kings-house":"SEVENTH CIRCLE · ROYAL RESIDENCE",citadel:"SEVENTH CIRCLE · THE CITADEL",tree:"SEVENTH CIRCLE · THE WHITE TREE",gate:"FIRST CIRCLE · THE GREAT GATE",healing:"SIXTH CIRCLE · SOUTHERN GARDENS",hallows:"THE HALLOWS · RATH DÍNEN","fen-hollen":"SIXTH CIRCLE · FEN HOLLEN",shoulder:"THE HILL OF GUARD · RATH DÍNEN",pelennor:"GONDOR · THE PELENNOR",anduin:"GONDOR · THE VALES OF ANDUIN",alley:"FIRST CIRCLE · RECONSTRUCTED STREET","west-walls":"THE HILL OF GUARD · NORTH","south-walls":"THE HILL OF GUARD · SOUTH",market:"THIRD CIRCLE · MARKET SQUARE",potters:"THIRD CIRCLE · THE WORKSHOPS",fountain:"FIRST CIRCLE · THE GATE AVENUE","paved-way":"SECOND CIRCLE · THE PAVED WAY",approach:"GONDOR · THE ROAD FROM THE EAST",stables:"GONDOR · PELENNOR STABLES"};R("view-region").textContent=s?"CIRCLE "+cn[s.level-1]+" · "+(e.id.endsWith("-roof")?"ROOFLINE":"STREET LEVEL"):n[e.id]||"GONDOR · THIRD AGE 3019",document.querySelectorAll("[data-view]").forEach(c=>c.setAttribute("aria-current",String(c.dataset.view===e.id)))}mode(){const e=this.app.flight.mode==="drone",t=this.app.flight.locked;document.body.classList.toggle("drone-mode",e),R("mode-helicopter").classList.toggle("active",!e),R("mode-helicopter").setAttribute("aria-pressed",String(!e)),R("mode-drone").classList.toggle("active",e),R("mode-drone").setAttribute("aria-pressed",String(e)),R("capture-button").hidden=!e||t,R("reticle").hidden=!e||!t,R("capture-hint").hidden=!e||!t,R("speed-control").hidden=!e,R("mode-instruction").innerHTML=e?"W A S D to move <span>·</span> Q / E down & up <span>·</span> Shift to accelerate":"Drag to orbit <span>·</span> Scroll to approach <span>·</span> Right-drag to pan"}settings(){const e=this.app.options;this.description(),R("light-label").textContent=e.light.charAt(0).toUpperCase()+e.light.slice(1),R("light-toggle").setAttribute("aria-description",`Current light is ${e.light}. Press L to switch.`);const t=R(`preset-${e.light}`).querySelector("use");R("light-icon").setAttribute("href",t.href.baseVal);for(const o of At){const i=R(`preset-${o}`);i.classList.toggle("selected",e.light===o),i.setAttribute("aria-pressed",String(e.light===o))}document.querySelectorAll("input[name=quality]").forEach(o=>o.checked=o.value===e.quality),R("quality-description").textContent=e.quality==="high"?"More distant architectural detail, larger shadows, and ambient occlusion.":e.quality==="low"?"The complete city with simpler buildings and lighter shadows.":"Detailed nearby streets, soft shadows, and ambient occlusion.",R("resolution-scale").value=String(Math.round(e.resolution*100)),R("resolution-value").textContent=`${Math.round(e.resolution*100)}%`,R("show-performance").checked=e.performance,R("performance").hidden=!e.performance,R("show-labels").checked=e.labels,R("landmark-pins").hidden=!e.labels,R("motion-toggle").checked=e.reducedMotion,R("adaptive").checked=e.adaptive,R("use-optics").checked=e.optics,R("use-optics").disabled=e.quality==="low",R("exposure").value=String(e.exposure),R("exposure-value").textContent=(e.exposure>0?"+":"")+e.exposure.toFixed(1)+" EV";const s=this.app.pipeline.targetSamples;R("render-description").textContent=(e.adaptive?"Lower resolution in motion. ":"Fixed resolution. ")+(s>1?`${s} samples per pixel at rest.`:"Single frame rendering. Lens effects are off in Performance mode.")}toast(e,t){t&&!this.recoveries.some(i=>i.retry===t)&&this.recoveries.push({message:e,retry:t});const s=this.recoveries[0];clearTimeout(this.toastTimer),R("toast").hidden=!1,R("toast-message").textContent=s?`${s.message}${this.recoveries.length>1?` (${this.recoveries.length} files to retry.)`:""}`:e;const o=R("toast-action");o.hidden=!s,o.onclick=async()=>{if(s){o.disabled=!0,o.textContent="Retrying…",R("toast-close").disabled=!0;try{await s.retry(),this.recoveries=this.recoveries.filter(i=>i!==s),this.recoveries.length?this.toast(this.recoveries[0].message):R("toast").hidden=!0}catch{R("toast-message").textContent="That file is still unavailable. Check the static server and try again."}finally{o.disabled=!1,o.textContent="Retry",R("toast-close").disabled=!1}}},s||(this.toastTimer=window.setTimeout(()=>R("toast").hidden=!0,5500))}async benchmark(){this.closeDialogs(),R("benchmark-status").textContent="Recording the fixed flight route…",R("benchmark-button").disabled=!0,this.toast("Recording a 45-second performance flight. Keep this tab visible.");try{const e=await this.app.runBenchmark();R("benchmark-status").textContent=`${e.medianFps.toFixed(1)} median fps · ${e.minimumOneSecondFps.toFixed(1)} minimum over one second.`;const t=URL.createObjectURL(new Blob([JSON.stringify(e,null,2)],{type:"application/json"})),s=document.createElement("a");s.href=t,s.download=`minas-tirith-performance-${new Date().toISOString().slice(0,10)}.json`,s.click(),setTimeout(()=>URL.revokeObjectURL(t),1e3),this.toast("Performance flight recorded. The measured frame times have been saved.")}catch(e){const t=e instanceof Error?e.message:"The performance flight could not be completed.";R("benchmark-status").textContent=t,this.toast(t)}finally{R("benchmark-button").disabled=!1}}frame(){const{camera:e,flight:t,stats:s,tour:o}=this.app;if(o){R("tour-fill").style.transform="scaleX("+o.progress.toFixed(5)+")";return}e.getWorldDirection(this.direction);const i=(Math.atan2(this.direction.x,-this.direction.z)*180/Math.PI+360)%360,a=["N","NE","E","SE","S","SW","W","NW"],l=performance.now();if(l-this.lastReadout>150){const h=this.app.pipeline;document.body.classList.toggle("in-flight",h.moving||t.locked);const d=h.moving?h.adaptive?"Adaptive flight":"Flight":`${h.sampleCount}/${h.targetSamples} samples`;R("heading").textContent=`${a[Math.round(i/45)%8]} · ${Math.round(i)}°`,R("altitude").innerHTML=`${Math.round(e.position.y)} <small>m</small>`,R("travel-speed").textContent=t.mode==="helicopter"?"Orbit":`${Math.round(s.speed)} m/s`,this.app.options.performance&&(R("performance").textContent=`${s.fps.toFixed(0)} fps  ·  ${s.frameMs.toFixed(1)} ms
${s.resolution}  ·  ${d}
${s.drawCalls} draws  ·  ${(s.triangles/1e3).toFixed(0)}k triangles
${s.loadedSectors} detailed sectors · ${((this.app.streamer?.geometryBytes??0)/1048576).toFixed(1)} MiB / ${(this.app.streamer?.limitBytes??0)/1048576} MiB geometry`),this.lastReadout=l}const n=Math.hypot(e.position.x,e.position.z),c=n>525?525/n:1;document.getElementById("map-camera").setAttribute("transform",`translate(${e.position.x*c} ${e.position.z*c}) rotate(${i})`),this.app.options.labels&&this.placePins()}}async function h2(){R("fatal-error").hidden=!0,R("loading").hidden=!1,R("loading").classList.remove("complete");let r;try{const e=new URLSearchParams(location.search);if(e.get("webgl")==="off")throw new Error("WEBGL_UNAVAILABLE");const t=await fetch(_t("scene-manifest.json"));if(!t.ok)throw new Error("The scene index is unavailable. Check that all files from the production build are on the static server.");const s=y0(await t.json()),o=e.get("stage"),i=o==="structure"||o==="landmarks"?o:"final";r=new t2(R("scene"),s,i);const a=new c2(r);window.__MINAS__=r;const l=location.hash.slice(1)||e.get("view")||"arrival",n=e.get("light");At.includes(n)&&r.setLight(n,!1),r.visit(l,!0);const c=async()=>{try{await r.load(),e.get("tour")==="1"?r.startTour():/^[1-7]$/.test(e.get("plan")??"")&&a.openPlan(Number(e.get("plan")))}catch(h){if(h instanceof DOMException&&h.name==="AbortError")return;Bo("A part of the city is missing.","One of the local scene files could not be loaded. Check the static server, then try again.",()=>{R("fatal-error").hidden=!0,R("loading").hidden=!1,c()}),console.error("Scene loading failed:",h)}};await c()}catch(e){r?.dispose();const t=e instanceof Error?e.message:"The viewer could not start.";t==="WEBGL_UNAVAILABLE"?Bo("This view needs WebGL 2.","Enable hardware acceleration in a current desktop browser, then reload the scene.",()=>location.reload()):Bo("The city could not be opened.",t,()=>location.reload())}}h2();
