import{M as he,a as Pe,O as As,B as Ve,F as me,U as Es,W as Jt,D as Js,S as Ht,N as Ia,b as Lo,H as Ha,V as xe,c as F,d as Et,P as Ua,e as J,R as Ro,f as Ke,g as hn,A as _r,C as Cr,h as Ge,i as as,L as fs,j as jr,k as Hs,l as _o,m as Ga,n as di,o as fi,p as Nt,q as Fr,I as Le,r as dn,s as Nr,t as Ys,u as pi,v as Va,w as ui,x as Ps,y as Or,T as Ir,z as ua,E as mi,G as Hr,J as Bs,K as gi,Q as Pt,X as Ot,Y as ds,Z as Ur,_ as Gr,$ as Yt,a0 as ma,a1 as qa,a2 as Vr,a3 as qr,a4 as jt,a5 as $r,a6 as Br,a7 as Wr,a8 as Kr,a9 as yo,aa as ko,ab as Yr,ac as Xs,ad as Xr,ae as Vo,af as Qr,ag as Us,ah as Zr,ai as Jr,aj as el,ak as tl,al as sl,am as Ft,an as ol,ao as al,ap as nl,aq as il,ar as vi,as as rl,at as ga,au as fn,av as pn,aw as un,ax as mn,ay as ll,az as cl,aA as It,aB as bi,aC as wi,aD as hl,aE as dl,aF as fl,aG as xi,aH as yi,aI as pl,aJ as ul,aK as ml,aL as ki,aM as Mi,aN as Ti,aO as gl,aP as ys,aQ as xs,aR as gn,aS as vl,aT as vn,aU as bl,aV as mt,aW as wl,aX as xl,aY as yl,aZ as kl}from"./three-DCHBT6Sd.js";import{h as Ml,p as Ee,n as Si,a as va,b as Ws,c as it,d as ba,e as wa,f as xa}from"./districts-Do2nlY_N.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))a(s);new MutationObserver(s=>{for(const o of s)if(o.type==="childList")for(const n of o.addedNodes)n.tagName==="LINK"&&n.rel==="modulepreload"&&a(n)}).observe(document,{childList:!0,subtree:!0});function t(s){const o={};return s.integrity&&(o.integrity=s.integrity),s.referrerPolicy&&(o.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?o.credentials="include":s.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(s){if(s.ep)return;s.ep=!0;const o=t(s);fetch(s.href,o)}})();const zi=(i,e)=>i.groupOrder-e.groupOrder||i.renderOrder-e.renderOrder,Tl=(i,e)=>zi(i,e)||i.material.id-e.material.id||e.z-i.z||i.id-e.id,Sl=(i,e)=>zi(i,e)||i.z-e.z||i.id-e.id;function Xt(i,e){i.reversedDepth!==e&&(Object.assign(i,{_reversedDepth:e}),i.updateProjectionMatrix())}const zl=new he().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),Al=new he().set(.5,0,0,.5,0,.5,0,.5,0,0,-1,1,0,0,0,1),$a=i=>i?Al:zl,eo=`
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
`,Ba=`
#ifdef USE_REVERSED_DEPTH_BUFFER
  gl_Position.z=0.;
#else
  gl_Position.z=gl_Position.w;
#endif
`,El=new As(-1,1,1,-1,0,1);class Pl extends Ve{constructor(){super(),this.setAttribute("position",new me([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new me([0,2,0,0,2,0],2))}}const Dl=new Pl;class Ll{constructor(e){this._mesh=new Pe(Dl,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,El)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}const Rl=`
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy,0.,1.);
}`;function Wa(i,e){if(!e?.texture.generateMipmaps){i.setRenderTarget(e);return}e.texture.generateMipmaps=!1;try{i.setRenderTarget(e)}finally{e.texture.generateMipmaps=!0}}class Mt{material;quad;constructor(e,t,a){this.material=new Ht({name:e,uniforms:a,vertexShader:Rl,fragmentShader:t,depthTest:!1,depthWrite:!1,blending:Ia,toneMapped:!1}),this.quad=new Ll(this.material)}draw(e,t){Wa(e,t),this.quad.render(e)}dispose(){this.quad.dispose(),this.material.dispose()}}function rt(i,e,t=!1,a=Es){const s=new Jt(1,1,{type:e,depthBuffer:t,generateMipmaps:!1});return t&&(s.depthTexture=new Js(1,1,a)),s.texture.name=i,s}const _l=`
#include <packing>
${eo}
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
}`;class Cl{constructor(e){this.camera=e,this.target.texture.magFilter=this.target.texture.minFilter=Lo}enabled=!0;target=rt("Visibility, depth and shadowed air",Ha);uniforms={radiance:{value:null},sceneDepth:{value:null},sunDepth:{value:null},pixel:{value:new xe},clipRange:{value:new xe},tanFov:{value:new xe},valleyDepth:{value:null},farSize:{value:0},viewToValley:{value:new he},inRoom:{value:!1},inGrove:{value:!1},viewToSun:{value:new he},taps:{value:10},fogSteps:{value:0},rotation:{value:0}};pass=new Mt("Street shadows and shafts",_l,this.uniforms);quality="balanced";get texture(){return this.target.texture}configure(e,t){this.enabled=t&&e!=="low",this.quality=e,this.uniforms.taps.value=e==="high"?16:10}setSize(e,t){this.uniforms.pixel.value.set(1/e,1/t),this.target.setSize(Math.ceil(e/2),Math.ceil(t/2))}render(e,t,a,s,o,n){const l=this.camera.projectionMatrix.elements,r=this.uniforms;r.sceneDepth.value=t.depthTexture,r.radiance.value=t.texture,r.clipRange.value.set(this.camera.near,this.camera.far),r.tanFov.value.set(1/l[0],1/l[5]),r.sunDepth.value=a.shadow.map?.texture??null,r.viewToSun.value.multiplyMatrices(a.shadow.matrix,this.camera.matrixWorld),r.valleyDepth.value=n?.valleyDepth.value??null;const c=n?.valleyTexel.value??0;r.farSize.value=c>0&&r.valleyDepth.value?Math.round(1/c):0,n&&r.viewToValley.value.multiplyMatrices(n.valleyMatrix.value,this.camera.matrixWorld);const h=r.farSize.value>0;r.fogSteps.value=r.sunDepth.value?s?h?5:0:this.quality==="high"?h?24:16:h?14:9:0,r.inRoom.value=!!n?.hallLit.value&&n.localTexel.value>0,r.inGrove.value=!!n&&n.woodland.value>0&&n.localTexel.value>0,(r.inRoom.value||r.inGrove.value)&&(r.sunDepth.value=n.localDepth.value,r.viewToSun.value.multiplyMatrices(n.localMatrix.value,this.camera.matrixWorld),r.fogSteps.value=s?r.inGrove.value?9:14:this.quality==="high"?32:24),r.taps.value=s?6:this.quality==="high"?16:10,r.rotation.value=o,this.pass.draw(e,this.target)}dispose(){this.pass.dispose(),this.target.dispose()}}const Ka=[{center:new F(42,213.98,0),radius:3.4,jets:16,outlet:1.15,fall:1.835,rise:1.06,reach:.81,variation:.08,spout:2.28},{center:new F(281,.916,-5.3),radius:1.6,jets:6,outlet:.75,fall:1.407,rise:.037,reach:.4,variation:0,spout:1.464}],jl=[...Ka,{center:new F(202.8*Math.cos(.64),71.104+.866,202.8*Math.sin(.64)),radius:.88},{center:new F(1111,.766,-16.8),radius:1.415}],Fl=`
  ${eo}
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
  }`,Nl=`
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
  }`;function Ol(i,e){let t=4719;const a=()=>(t=Math.imul(1664525,t)+1013904223>>>0)/4294967296,s=[],o=[];if(i===Ka[0])for(const c of[0,.037])s.push(.604-c,1.817,c?4:3,1.239-c,2.224,c?4:3),o.push(-.8,2.36,1.38,-.34,2.29,-1.74);for(let c=0;c<512;c++)for(let h=0;h<i.jets;h++){const d=c%8===0?1:c%8===1?2:0,f=2*Math.PI*(h+(d===2?a():0))/i.jets;s.push(f,a(),d),o.push(a(),a()*2-1,a()*2-1)}const n=new Ve;n.setAttribute("position",new me(s,3)),n.setAttribute("scatter",new me(o,3)),n.boundingSphere=new Et(new F(0,1.3,0),i.radius+.72);const l=new Ht({name:"Fountain droplets",vertexShader:Fl,fragmentShader:Nl,transparent:!0,depthWrite:!1,uniforms:{time:e.time,sunDirection:e.sunDirection,sunTint:e.sunTint,horizon:e.horizon,localTexel:e.localTexel,localDepth:e.localDepth,localMatrix:e.localMatrix,screenHeight:{value:1},outlet:{value:i.outlet},spout:{value:i.spout},duration:{value:Math.sqrt((i.fall+i.rise)/4.905)},fall:{value:i.fall},rise:{value:i.rise},reach:{value:new xe(i.reach,i.variation)}}}),r=new Ua(n,l);return r.name="Fountain water",r.position.copy(i.center),r}class Il{items;get sample(){return this.items[0]}constructor(e,t){this.items=Ka.map(a=>Ol(a,t)),e.add(...this.items)}update(e,t,a){for(const s of this.items){const o=e.position.distanceToSquared(s.position);if(s.visible=o<21025,!s.visible)continue;s.material.uniforms.screenHeight.value=a;const n=t==="low"||o>2025?.5:1;s.geometry.setDrawRange(0,s.geometry.getAttribute("position").count*n)}}dispose(){for(const e of this.items)e.geometry.dispose(),e.material.dispose(),e.removeFromParent()}}const Hl=1.08,Ul=-.016,Gl=.12,Vl=.47,ql=.172,$l=.13,Bl=.174,Qe={base:Hl,floor:Ul,setback:Gl,depth:Vl,belly:ql,radius:$l,rise:Bl},ne={ankle:.105,knee:.49,hip:.9,shoulder:1.36,elbow:1.073,elbowZ:-.024,wrist:.821,wristZ:.024,neck:1.42,child:.79};function Wl(i,e,t,a,s){const o=t/.222;for(let n=e;n<i.length;n+=3){const l=i[n+1]-a,r=J.smoothstep(l,.83,1.31),c=J.smoothstep(l,.69,1.016),h=J.lerp(.934,o-.024*(1-r),c),d=J.lerp(.965,o+.046,c),f=a?J.smoothstep(l,.82,1.07):1;i[n]*=1+(h-1)*f,i[n+1]+=f*.039*J.smoothstep(l,.57,1.02)*(1-J.smoothstep(l,1.13,1.414))-.026*J.smoothstep(Math.abs(i[n]),.086,.309)*J.smoothstep(l,1.14,1.398),i[n+2]=s+(i[n+2]-s)*(1+(d-1)*f)}}const Qs=[ne.wrist-ne.elbow,ne.wristZ-ne.elbowZ],Ya=Math.hypot(...Qs)+.079,Mo=Qs[0]/Math.hypot(...Qs),To=Qs[1]/Math.hypot(...Qs),Xa=ne.elbow+Ya*Mo,Qa=ne.elbowZ+Ya*To,cs=[-.199,Xa,Qa],Ai=5667960,ct={span:.181,bend:-1.482,flex:.277,pitch:-.318,lift:.294,yaw:-.135,turn:.211,gesture:.789,rest:.197,sway:.062,drop:.326};function Kl(i,e,t,a){const{sin:s,cos:o}=Math,n=ct,l=1.72*e+t,r=n.gesture*a+n.rest*(.5+.5*s(l*.82)),c=n.pitch-n.lift*r,h=n.bend-n.flex*r,d=n.yaw+n.turn*r,f=n.sway*s(l*.721-.7),p=Xa-ne.elbow,u=Qa-ne.elbowZ,w=ne.elbow-ne.shoulder+p*o(h)-u*s(h),g=ne.elbowZ+p*s(h)+u*o(h),v=w*s(c)+g*o(c),m=cs[0]+n.span;return i.set(m*o(d)-v*s(d)-n.span,ne.shoulder+w*o(c)-g*s(c)+.006*s(l)-n.drop*o(f),m*s(d)+v*o(d)-n.drop*s(f))}function bn(i,e,t,a,s=cs[0]){const o=(n,l,r)=>[s+n,Xa+l*Mo-r*To,Qa+l*To+r*Mo];if(!a){i(t,o(-.039,0,0),o(.038,0,0),.043,.044,6),i(t,o(-.015,-.094,0),o(0,0,0),.03,.034,5);return}e(t,[[o(-.022,-.102,.003),.028,.028],[o(-.02,-.087,-.001),.032,.029],[o(-.017,-.074,-.012),.036,.028],[o(-.013,-.06,-.024),.04,.024],[o(-.01,-.043,-.035),.044,.021],[o(-.007,-.026,-.041),.045,.019],[o(-.004,-.009,-.042),.044,.018],[o(-.002,.003,-.04),.042,.016],[o(0,.012,-.037),.038,.012],[o(0,.015,-.035),.034,.009]],20);for(let n=0;n<4;n++){const l=(n-1.5)*.021,r=.0115-4e-4*n,c=[];for(let h=0;h<=14;h++){const d=-1.57+h*(.248-.007*n),f=.0355+.0027*Math.cos(d*2.7+.3*n),p=h===14?.24:h===13?.664:1.079-.023*h+.054*Math.cos(1.502*h);c.push([o(l-.0016*Math.cos(d),f*Math.cos(d),f*Math.sin(d)),r*p])}e(t,c,10)}e(t,[[o(.022,-.057,-.026),.019],[o(.04,-.04,-.009),.018],[o(.049,-.031,.016),.016],[o(.047,-.014,.033),.013],[o(.034,.009,.038),.009]],9)}const fo=22,Ei=[12030521,9847596,8884288,12948547,7897144,10239529,11111736];function Yl(i,e,t,a,s,o){const[n,l,r]=cs,c=(g,v,m)=>[n+g,l+v,r+m],h=3751234,d=11832145,f=10712138,p=s?h:f,u=s?.079:.06;if(i(p,c(-u,0,0),c(u,0,0),.021,.021,o?14:7),s){for(const m of[-1,1])e(h,[[c(m*.063,0,0),.009],[c(m*.096,-.027,0),.007],[c(m*.117,-.102,0),.006],[c(m*.117,-.198,0),.007]],7,0,!1,[0,0,1]),i(d,c(m*.092,-.198,0),c(m*.123,-.198,0),.014,.011,7);const v=(m,b,x,M,y)=>i(m,c(0,b,0),c(0,x,0),M,y,6);v(Ai,-.437,-.2,.085,.098),v(h,-.46,-.431,.093,.092),v(d,-.48,-.453,.098,.078),v(d,-.216,-.188,.109,.111),v(6124893,-.189,-.134,.115,.045),v(h,-.134,-.102,.044,.032),v(d,-.105,-.088,.048,.031);for(let m=0;m<6;m++){const b=(x,M,y)=>c(Math.sin(x*Math.PI/3)*y,M,Math.cos(x*Math.PI/3)*y);i(d,b(m,-.44,.085),b(m,-.209,.101),.006,.005,5),o&&(i(d,b(m,-.193,.114),b(m,-.131,.044),.005,.004,4),i(6967348,b(m,-.42,.09),b(m+1,-.38,.092),.003,.003,4))}return}for(const g of[-1,1]){const v=[[c(.046*g,0,0),.015],[c(.064*g,-.002,0),.014],[c(.083*g,-.011,0),.013],[c(.103*g,-.038,0),.012],[c(.113*g,-.075,0),.011],[c(.119*g,-.125,0),.011],[c(.122*g,-.177,0),.011],[c(.117*g,-.227,0),.008]];if(e(f,v,o?9:5,0,!1,[0,0,1]),o)for(let m=0;m<4;m++){const b=g*(.046+m*.004);i(7619103,c(b,0,0),c(b+.003*g,0,0),.0222,.022,10);const x=-.18-m*.008;i(m%2?10053427:7881758,c(.12*g,x,0),c(.12*g,x-.008,0),.014,.014,8)}}const w=(g,v,m=0)=>c((.084+v*.033+m)*Math.cos(g),-.386+v*.218,(.125+v*.059+m)*Math.sin(g));for(let g=0;g<(o?13:5);g++){const v=g/(o?12:4),m=[],b=o?84:12;for(let x=0;x<=b;x++){const M=2*Math.PI*x/b,y=g===0||g===12?0:.005*Math.cos(14*M+g*Math.PI);m.push([w(M,v,y),o?g===12?.012:.0094:.029])}e([9592888,10909250,11304271,9000243][g%4],m,o?5:3,0,!1,[0,1,0])}if(o){for(let g=0;g<28;g++){const v=g*Math.PI/14;i(8279340,w(v,0,.002),w(v,1,.002),.006,.006,5)}for(const g of[-1,1]){const v=[];for(let m=0;m<=224;m++){const b=m*Math.PI/112;v.push([w(b,1+g*.048*Math.sin(28*b),g*.011*Math.cos(28*b)),.0056])}e(g>0?9461817:11764809,v,5,0,!1,[0,1,0])}}t(6965291,...c(0,-.378,0),.091,.011,.133,10),t(5648673,...c(0,-.226,0),.108,.06,.153,12);for(let g=0;g<7;g++){const v=g*Math.PI/3,m=Ei[g],b=.039+.003*Math.sin(4.09*g),x=c(g===6?0:.062*Math.cos(v),g===6?-.12:-.164+.007*Math.sin(v*2),g===6?0:.117*Math.sin(v));if(!o){t(m,...x,b,b,b,5);continue}const[M,y,z]=x,T=S=>[M+S*.006*Math.cos(3*v),y+S*b,z+S*.008*Math.sin(4*v+.54)];if(a(m,[[-.92,.29],[-.83,.56],[-.62,.769],[-.28,.918],[.098,1],[.35,.976],[.59,.879],[.768,.69],[.85,.448],[.831,.269],[.712,.136],[.664,.051]].map(([S,k])=>[T(S)[1],b*k,b*k*1.04,T(S)[2],T(S)[0]]),14),i(5715220,T(.648),T(1.121),.0025,.0017,6),g===1||g===6){const[S,k,E]=T(1.04);e(5333808,[[[S,k,E],.001],[[S+.014,k+.003,E+.009],.008,.0018],[[S+.022,k+.002,E+.013],.009,.002],[[S+.039,k-.006,E+.016],4e-4]],6,0,!1,[0,0,1])}}}const Xl=1.695,Ql=.094,Zl=1.688,Jl=.323,ec=1.489,tc=.428,sc=.441,oc=.614,Ne={axis:Xl,drum:Ql,throw:.158,hand:Zl,step:Jl,x:ec,z:tc,low:sc,draw:oc},Pi=18,Di=19,Li=20,wn=Ne.x-Ne.hand,po=Ne.axis-Ne.step;function ac(i,e,t,a,s,o,n){const{x:d,z:f,drum:p}=Ne,u=(x,M=0,y=0)=>[d-x,po+M,f+y];o(Pi,d,po,f),a(3751234,u(-1.259),u(1.412),.058,.058,n?14:7),a(7820082,u(-.933),u(.933),p-.012,p-.012,n?20:9);for(const x of[-1,1]){for(const M of[.516,.862])a(3751234,u(x*M),u(x*(M+.061)),.09,.088,12);a(11570005,u(x*1.22),u(x*1.257),.086,.072,12)}if(n){const x=[];for(let M=0;M<=288;M++){const y=M*2*Math.PI/18;x.push([u((M/18-16)*.024,p*Math.sin(y),p*Math.cos(y)),.0126])}s(11767900,x,7);for(let M=0;M<8;M++){const y=M*Math.PI/4,z=T=>u(T,.081*Math.cos(y),.081*Math.sin(y));a(5784365,z(-.899),z(.892),.003,.003,4)}}else a(11767900,u(-.395),u(.016),.107,.107,9);a(11570005,u(1.32),u(1.416),.072,.066,12),a(3751234,u(1.371),u(1.371,Ne.throw),.043,.028,10),a(3751234,u(1.34,Ne.throw),u(1.811,Ne.throw),.019,.019,10),a(7820082,u(1.469,Ne.throw),u(1.794,Ne.throw),.024,.023,12);for(const x of[1.451,1.793])a(11570005,u(x,Ne.throw),u(x+.027,Ne.throw),.033,.032,10);const w=Ne.low-Ne.step,g=(x,M,y)=>[d+x,w+M,f+p+y],v=(x,M,y)=>g(x*Math.cos(M),y,x*Math.sin(M));o(Li,d,po,f+p),a(11767900,u(0,-.002,p),g(0,.468,0),.012,.013,n?9:5),o(Di,d,w,f+p);const m=n?16:9;for(let x=0;x<m;x++){const M=2*Math.PI*x/m,y=2*Math.PI*(x+1)/m,z=[7819826,6833708,9201985,7492405,7821628][x%5],T=(S,k,E,L,A)=>{const _=e();i(...v(S,M,E),A),i(...v(k,M,L),A),i(...v(k,y,L),A),i(...v(S,y,E),A),t.push(_,_+1,_+2,_,_+2,_+3)};T(.118,.163,0,.314,z),T(.163,.146,.314,.314,z),T(.146,.106,.314,.021,4797475);for(const S of[.035,.27]){const k=.122+S*.142;T(k,k+.005,S,S+.027,3751234)}n&&(a(4534818,v(.118,M,.003),v(.163,M,.312),.0014,.002,4),a(11570005,v(.16,M,.282),v(.17,M,.282),.006,.004,5))}a(7820082,g(0,0,0),g(0,.022,0),.118,.117,m),a(4348259,g(0,.252,0),g(0,.26,0),.144,.144,m);const b=[];for(let x=0;x<=12;x++)b.push([g(.172*Math.cos(x*Math.PI/12),.305+.174*Math.sin(x*Math.PI/12),0),.009]);s(3751234,b,n?8:4,0,!1,[0,0,1]);for(const x of[-1,1])a(11570005,g(x*.14,.3,0),g(x*.187,.3,0),.022,.017,9);a(11767900,g(0,.449,0),g(0,.507,0),.026,.018,8)}const nc=`
  if(gait.w==7.){
    float t=fract(lifeTime/9.6);
    float amount=smoothstep(.062,.397,t)-smoothstep(.59,.913,t);
    float draw=amount*${Ne.draw};
    float rotation=-draw/${Ne.drum};
    mat2 drumTurn=turn(rotation);
    if(part==${Pi}.){
      local.yz=drumTurn*local.yz;
      objectNormal.yz=drumTurn*objectNormal.yz;
    }else if(part==${Di}.){
      local.y+=draw;
    }else if(part==${Li}.){
      local.y*=1.-draw/${(Ne.axis-Ne.low-.468).toFixed(6)};
    }else if(part==10.&&side<0.){
      // Shoulder and handle are known. Choose the lower elbow where
      // the two reach circles meet. Carry each normal with its bone.
      vec2 handle=vec2(${po.toFixed(5)},${Ne.z})+drumTurn*vec2(${Ne.throw},0.);
      vec2 shoulder=joint.yz+vec2(bob,.008*cos(idle*.742));
      vec2 span=handle-shoulder;
      float lengthToGrip=length(span);
      vec2 along=span/lengthToGrip;
      const float upper=${Math.hypot(ne.shoulder-ne.elbow,ne.elbowZ).toFixed(8)};
      const float lower=${Ya.toFixed(8)};
      float run=.5*(lengthToGrip+(upper*upper-lower*lower)/lengthToGrip);
      vec2 elbow=shoulder+run*along+sqrt(max(.0,upper*upper-run*run))*vec2(-along.y,along.x);
      vec2 arm=(elbow-shoulder)/upper, forearm=(handle-elbow)/lower;
      vec2 a=vec2(elbowY-shoulderY,${ne.elbowZ})/upper;
      vec2 b=vec2(${Mo.toFixed(8)},${To.toFixed(8)});
      mat2 u=mat2(arm,vec2(-arm.y,arm.x))*mat2(a.x,-a.y,a.y,a.x);
      mat2 v=mat2(forearm,vec2(-forearm.y,forearm.x))*mat2(b.x,-b.y,b.y,b.x);
      vec2 rest=position.yz-vec2(elbowY,${ne.elbowZ});
      float blend=smoothstep(-.053,.052,rest.x);
      local.yz=elbow+mix(v*rest,u*rest,blend)-joint.yz;
      bob=0.;
      objectNormal.yz=mix(v*bindNormal.yz,u*bindNormal.yz,blend);
    }
  }
`,ic=277.88,rc=10.768,lc=16.78,cc=.118,hc=.75,dc=.94,fc=1.032,pc=2.834,uc=.091,st={x:ic,grass:rc,porch:lc,grassFloor:cc,porchFloor:hc,scale:dc,flight:fc,interval:pc,radius:uc},Ri=21,Za=[0,1.135,.51],[,_i,Ci]=Za;function xn(i,e,t,a,s,o){const n=(l,r,c)=>[a*l,_i+r,Ci+c];if(!o){e(t,s,n(.091,-.042,.059),.034,.022,6);return}i(t,[[s,.031,.029],[n(.108,-.052,-.045),.039,.028],[n(.094,-.058,-.016),.046,.023],[n(.092,-.047,.017),.042,.022]],10,0,!1,[0,1,0]);for(let l=0;l<4;l++){const r=[];for(let c=0;c<6;c++){const h=-.159-.218*l,d=.037+.15*c-.034*Math.abs(l-1),f=st.radius+.011;r.push([n(f*Math.cos(h)*Math.cos(d),f*Math.sin(h)*Math.cos(d),f*Math.sin(d)),.012-.001*c])}i(t,r,7)}i(t,[[n(.098,-.039,-.055),.02],[n(.086,-.013,-.064),.016],[n(.071,.018,-.073),.014],[n(.048,.026,-.086),.009]],9)}function mc(i,e,t){const[a,s,o]=Za,n=st.radius,l=t?22:9,r=[];for(let c=0;c<=l;c++){const h=(c+.087)*Math.PI/(l+.174),d=n*Math.sin(h);r.push([s-n*Math.cos(h),d,d,o,a])}if(i(10310188,r,l),t)for(let c=0;c<3;c++){const h=c*Math.PI/3,d=[];for(let f=0;f<=32;f++){const p=f*Math.PI/16,u=n*Math.sin(p);d.push([[u*Math.cos(h),s+n*Math.cos(p),o+u*Math.sin(h)],.0022])}e(14992529,d,5,0,!1,[-Math.sin(h),0,Math.cos(h)])}}const gc=st.scale*ne.child,vc=st.porchFloor-st.grassFloor,bc=st.porch-st.grass,wc=-.399,xc=9.81,yc=`
  if(gait.w==8.||gait.w==9.||(gait.w==13.&&part==3.)){
    const float flight=${st.flight},interval=${st.interval},release=${wc};
    const float unit=${gc.toFixed(7)},childScale=${ne.child};
    const vec2 gap=vec2(${vc.toFixed(6)},${bc.toFixed(6)});
    float cycle=mod(lifeTime-1.971,interval*2.);
    float t=mod(cycle,interval);
    float reversePass=step(interval,cycle);
    bool waiting=(gait.w==8.)==(cycle<interval);
    float travelTime=clamp(t/flight,0.,1.);
    float cradling=clamp((t-flight)/(interval-flight),0.,1.);
    float gather=sin(cradling*3.14159265);
    float swing=release+.643*gather*(1.+.167*sin(6.2831853*cradling));
    // Follow the release, then reach to receive. Both hands attain the
    // same angle and height at impact and at the start of the next arc.
    float outgoing=release-.129*sin(6.2831853*travelTime)+.556*smoothstep(.03,.89,travelTime);
    float incoming=mix(.157,release,smoothstep(.219,1.,travelTime));
    float sleeve=t<flight?(waiting?outgoing:incoming):waiting?.157:swing;
    vec2 hands=turn(swing)*vec2(${(_i-ne.shoulder).toFixed(6)},${Ci});
    hands.x+=shoulderY;
    vec2 from=unit*hands,to=gap+unit*hands*vec2(1.,-1.);
    float depth=mix(travelTime,1.-travelTime,reversePass);
    vec2 ball=mix(from,to,depth);
    ball.x+=${(.5*xc*st.flight**2).toFixed(6)}*travelTime*(1.-travelTime);
    if(part==${Ri}.){
      mat2 spin=turn(12.5663706*depth);
      local.yz=spin*local.yz+ball/${st.scale}-joint.yz;
      objectNormal.yz=spin*objectNormal.yz;
    }else if(part==9.){
      rx=turn(sleeve);
      local.yz=rx*(position.yz-joint.yz);
      objectNormal.yz=rx*bindNormal.yz;
      bob=0.;
    }else if(gait.w==13.){
      // Spectators stand at different levels. Bring the ball back into
      // each child's own right / forward frame before turning the head.
      vec3 where=instanceMatrix[3].xyz;
      vec2 toBall=vec2(${st.x},${st.grass}+ball.y)-where.xz;
      float rise=where.y+1.593*childScale*length(instanceMatrix[1].xyz)-${st.grassFloor}-ball.x;
      float bearing=atan(-dot(toBall,instanceMatrix[0].xz),dot(toBall,instanceMatrix[2].xz));
      local.xz=transpose(ry)*local.xz;
      local.yz=transpose(rx)*local.yz;
      ry=turn(clamp(.93*bearing,-1.067,1.067)+.024*sin(idle));
      rx=turn(clamp(.883*atan(rise,length(toBall)),-.503,.49)+.017*cos(idle));
      local.yz=rx*local.yz;
      local.xz=ry*local.xz;
      objectNormal=bindNormal;
      objectNormal.yz=rx*objectNormal.yz;
      objectNormal.xz=ry*objectNormal.xz;
    }else if(part==3.){
      vec2 target=gait.w==8.?ball:(ball-gap)*vec2(1.,-1.);
      float watch=atan(unit*1.593-target.x,max(.39,target.y));
      mat2 follow=turn(clamp(watch*.739,-.526,.49)-pitch);
      local.yz=follow*local.yz;
      objectNormal.yz=follow*objectNormal.yz;
      rx=follow*rx;
    }
  }
`,ot=3751234,yt=10137016,Bt=11373132,Ct=4797222,ji=23,kc=[-.265,.314];function Mc(i,e){for(let t=e;t<i.length;t+=3){const a=i[t+1],s=i[t+2],o=Math.max(0,Math.min(1,(a-1.552)/.064,(1.734-a)/.082));i[t+1]+=o*o*(3-2*o)*(.128*s-.011*Math.max(0,-s/.115)**2)}}function Tc(i,e,t,a,s){const o=a?yt:Bt,n=a?1.884:1.795,l=[[1.623,.107,.125,.012],[1.658,.111,.127,.012],[1.685,.108,.122,.011],[1.71,.101,.114,.01],[1.731,.09,.102,.008],[1.749,.074,.084,.005],[a?1.782:1.765,.053,.061,.001],[n-.018,.026,.032,-.004],[n,.009,.011,-.006]];i(yt,s?l:[0,2,4,6,8].map(c=>l[c]),s?36:12);const r=[[1.622,.109,.126,.012],[1.626,.115,.132,.012],[1.649,.115,.132,.012],[1.656,.113,.129,.012],[1.658,.107,.125,.012]];if(i(ot,s?r:[r[0],r[2]],s?36:12),s){i(Ct,[[1.615,.096,.115,.012],[1.617,.104,.121,.012],[1.622,.108,.126,.012],[1.633,.107,.125,.012]],36);for(let c=0;c<8;c++){const h=c*Math.PI/4,d=l.map(([f,p,u,w=0],g)=>[[Math.sin(h)*p,f,w+Math.cos(h)*u],(c%2?.0021:.004)*(1-.52*g/8),.0024]);e(c%2?ot:yt,d,6,0,!1,[Math.cos(h),0,-Math.sin(h)])}for(const c of[1.623,1.649])i(o,[[c,.113,.131,.012],[c+.002,.117,.134,.012],[c+.004,.117,.134,.012],[c+.006,.113,.13,.012]],36);i(ot,[[n-.017,.027,.032,-.004],[n-.008,.021,.024,-.005],[n+.003,.012,.014,-.006]],18)}for(const c of[-1,1]){const h=[[1.514,.007,.012,.075,c*.066],[1.52,.011,.029,.065,c*.069],[1.543,.013,.047,.048,c*.08],[1.569,.012,.061,.028,c*.098],[1.591,.01,.057,.018,c*.106],[1.611,.01,.049,.015,c*.107],[1.634,.009,.048,.014,c*.104]];if(i(yt,s?h:[0,2,4,6].map(d=>h[d]),s?16:6),!!s){i(Ct,h.slice(1).map(([d,f,p,u,w])=>[d,f+.003,p-.003,u,w-c*.012]),12);for(const d of[-1,1]){const f=h.map(([p,,u,w,g])=>[[g,p,w+d*u],.0025]);e(ot,f,6)}for(const[d,f,p]of[[.115,.018,ot],[.12,.013,o],[.124,.006,yt]])t(p,d*c,1.619,.021,.004,f,f,10);for(let d=0;d<6;d++){const f=c*(d+.5)*Math.PI/6;t(yt,.115*Math.sin(f),1.638,.012+.132*Math.cos(f),.0035,.0035,.0035,7)}for(const d of[1,2,3]){const[f,p,,u,w]=h[d];t(o,w+c*p,f,u+.009,.0032,.0035,.0035,6)}e(Ct,[[[c*.072,1.526,.069],.009,.003],[[c*.072,1.518,.074],.009,.003],[[c*.061,1.51,.087],.009,.003],[[c*.045,1.5,.099],.009,.003],[[c*.027,1.491,.108],.009,.003],[[c*.012,1.488,.112],.009,.003],[[0,1.487,.113],.009,.003]],10,0,!1,[0,0,1])}}}function Fi(i,e,t){const a=o=>t*(.222-.16*(o-1.216)),s=(o,n)=>[o,n,n+.012,-.004,a(o)];for(let o=0;o<3;o++){const n=1.209+o*.037,l=.079+.0032*o;i(ot,[s(n-.004,l+.001),s(n+.005,l+.003),s(n+.012,l)],18),i(yt,[s(n+.004,l),s(n+.009,l+.001),s(n+.036,l-.004),s(n+.053,l-.012)],18),e(Bt,a(n)+t*.044,n+.017,.07+o*.003,.005,.005,.005,6)}i(ot,[s(1.316,.088),s(1.324,.092),s(1.332,.089)],20),i(yt,[s(1.324,.09),s(1.341,.091),s(1.363,.084),s(1.386,.071),s(1.406,.056),s(1.417,.035),s(1.422,.009)],20);for(let o=-2;o<=2;o++)e(Bt,t*(.2+.088*Math.cos(o*.66)),1.339,.099*Math.sin(o*.66)-.004,.005,.005,.005,6)}function Sc(i,e,t,a){const s=n=>[.201-.054*n,.966+n,.014+.213*n];i(3155748,s(-.784),s(.011),.021,.038,a?9:5),i(ot,s(-.786),s(-.743),.024,.026,7),i(Bt,s(-.019),s(.02),.04,.04,8),i(6177840,s(.043),s(.181),.017,.017,7);const o=s(.034);if(i(yt,[o[0],o[1]+.015,o[2]-.107],[o[0],o[1]-.015,o[2]+.103],.012,.013,7),!!a){t(Bt,...s(.181),.022,.031,.028,8),t(ot,...s(.195),.022,.011,.021,7);for(const n of[-.176,-.068]){i(Bt,s(n-.012),s(n+.009),.035,.037,9);const l=s(n);e(Ct,[[[.149,1.043,.061],.007,.019],[[.172,.994,.081],.01,.021],[[.202,.967,.056],.009,.017],[l,.008,.019]],7,0,!1,[1,0,0]),t(Bt,l[0]+.034,l[1],l[2],.007,.011,.011,7)}for(let n=0;n<6;n++)i(Ct,s(.05+n*.02),s(.058+n*.02),.019,.019,7)}}function zc(i,e,t,a,s,o){const[n,l]=kc,r=(p,u=0,w=0)=>[n+u,p,l+w];i(6439721,r(.019),r(1.839),.023,.018,o?10:5),i(ot,r(0),r(.078),.019,.025,7),i(ot,r(1.771),r(1.851),.027,.023,7),e(yt,[[r(1.84),.019,.013],[r(1.876),.047,.013],[r(1.913),.046,.01],[r(1.993),.028,.009],[r(2.099),.001,.001]],4);const c=1.168,h=[-.24,1.067,.014],d=r(c-.024,.008,-.085);if(!o){i(s,[-.19,1.362,0],h,.072,.054,6),i(ot,h,d,.059,.038,6),i(Ct,d,r(c,0,.026),.043,.059,6);return}for(const p of[.059,1.762,1.789,1.837])i(Bt,r(p),r(p+.012),.027,.028,9);e(s,[[[-.159,1.363,0],.07,.05],[[-.194,1.319,0],.081,.078],[[-.21,1.266,.003],.079,.077],[[-.222,1.196,.006],.068,.064],[[-.229,1.135,.011],.07,.068],[h,.061,.063],[[-.241,1.081,.085],.056,.058],[d,.042,.044]],16,5),Fi(a,t,-1);const f=p=>[h[0]-.017*p,1.067+.077*p,.014+.215*p];t(ot,...h,.07,.07,.072,12),i(yt,f(.04),f(.866),.068,.045,12);for(const p of[.067,.155,.748,.841]){const u=.073-.027*p;i(ot,f(p),f(p+.042),u,u,10)}e(Ct,[[d,.035,.038],[r(c-.011,-.014,-.052),.042,.044],[r(c,-.036,-.018),.022,.047],[r(c,-.037,.005),.017,.046]],12);for(let p=0;p<4;p++){const u=c+.035-p*.023,w=[];for(let g=0;g<=7;g++){const v=3.1-g*.457;w.push([r(u-.004*g/7,.034*Math.cos(v),.034*Math.sin(v)),.013-54e-5*g])}e(Ct,w,8,0,!1,[0,1,0])}e(Ct,[[r(c+.006,.006,-.047),.021],[r(c+.04,.031,-.032),.019],[r(c+.052,.035,-.007),.015],[r(c+.055,.02,.021),.012]],9,0,!1,[0,1,0])}const Zs={clean:{eyes:[340,420,170],lips:[-8e-4,1.5428,.029,-.0017]},bearded:{eyes:[340,424,183],lips:[6e-4,1.5179,.028,.0027]},braided:{eyes:[352,432,205],lips:[.006,1.5235,.026,.002]},parted:{eyes:[343,425,190],lips:[1e-4,1.5323,.025,1e-4]},silver:{eyes:[346,420,191],lips:[-9e-4,1.5295,.028,.0016]},youth:{eyes:[344,424,198],lips:[5e-4,1.5227,.026,.001]},elder:{eyes:[346,424,180],lips:[4e-4,1.536,.029,-.0016]},moustache:{eyes:[344,425,183],lips:[3e-4,1.532,.031,6e-4]},trimmed:{eyes:[347,424,177],lips:[.0011,1.5395,.028,-.0013]}},ks=Object.keys(Zs);function ya(i){return Object.hasOwn(Zs,i)}const Ac=i=>6+ks.indexOf(i)/32,Ni=`
  int studyIndex(float pigmentTag){return int(floor(.5+32.*(pigmentTag-6.)));}
  const vec4 features[${ks.length}]=vec4[${ks.length}](
    ${ks.map(i=>"vec4("+[...Zs[i].eyes,Zs[i].lips[0]].map(e=>e.toFixed(5)).join(",")+")").join(`,
    `)}
  );
`;function Ec(i,e){const[t,a,s,o]=Zs[e].lips,n=[],l=[],r=[],c=[],h=[],d=i.getAttribute("position"),f=i.getAttribute("color"),p=i.getAttribute("normal"),u=i.index,w=new Float32Array(d.count),g=J.smoothstep;function v(y,z,T,S,k){const E=n.length/3;return n.push(...y),r.push(...z),l.push(...T),c.push(S,k),E}function m(y){return 1-g(Math.abs(y),.075,1)}for(let y=0;y<d.count;y++){const z=d.getX(y),T=d.getY(y),S=d.getZ(y),k=(z-t)/s,E=T-a-o*Math.min(k*k,1);w[y]=E;const L=g(S,.047,.104)*(1-g(Math.abs(k),.83,2.4)),A=E<0?-g(T,1.429,1.485)*(.77+.23*m(k)):0,_=E<0?-m(k):.174*m(k)*(1-g(E,0,.013)),R=J.lerp(_,A,g(-E,.003,.022))*L;v([z,T,S],[p.getX(y),p.getY(y),p.getZ(y)],[f.getX(y),f.getY(y),f.getZ(y)],R,0)}const b=new Map;function x(y,z){const T=Math.min(y,z),S=Math.max(y,z),k=T*d.count+S,E=b.get(k);if(E)return E;const L=w[T]/(w[T]-w[S]),A=je=>[0,1,2].map(at=>J.lerp(je[T*3+at],je[S*3+at],L)),[_,R,C]=A(n),G=A(l),K=A(r),X=(_-t)/s,V=m(X),te=[],be=.8+.2*(1-g(Math.abs(X),.4,.777));if(V===0)te.push(v([_,R,C],K,G,0,0));else for(const[je,at,Re]of[[0,.174,0],[.0014,.086,.34],[.0028,-.012,.8],[.0034,-.038,be],[.0036,-.246,be],[.0042,-.293,.8],[.0036,-.76,.8],[.0017,-.931,.37],[0,-1,0]])te.push(v([_,R,C-je*V],K,G,V*at,Re));const le={x:_,section:te};return b.set(k,le),le}for(let y=0;y<u.count;y+=3){const z=u.getX(y),T=u.getX(y+1),S=u.getX(y+2),k=w[z]>=0;if(w[T]>=0===k&&w[S]>=0===k){h.push(z,T,S);continue}const E=[z,T,S];if(!E.some(G=>d.getZ(G)>.08&&Math.abs(d.getX(G)-t)<s+.009)){h.push(z,T,S);continue}const L=[],A=[],_=[];for(let G=0;G<3;G++){const K=E[G],X=E[(G+1)%3],V=w[K]>=0;if((V?L:A).push(K),V===w[X]>=0)continue;const te=x(K,X);_.push(te),L.push(te.section[0]),A.push(te.section.at(-1))}for(const G of[L,A])for(let K=2;K<G.length;K++)h.push(G[0],G[K-1],G[K]);const[R,C]=_.sort((G,K)=>G.x-K.x).map(G=>G.section);for(let G=1;G<Math.max(R.length,C.length);G++)R.length>1&&h.push(R[G-1],R[G],C[G-1]??C[0]),C.length>1&&h.push(C[G-1],R[G]??R[0],C[G])}const M=new Ve;return M.setIndex(h),M.setAttribute("position",new me(n,3)),M.setAttribute("color",new me(l,3)),M.setAttribute("normal",new me(r,3)),M.setAttribute("lips",new me(c,2)),M}function Pc(i,e){return i==="cart"||i==="wain"?-2-e.speed/e.scale:i==="horse"||i==="rider"?-1:i==="potter"?2:i==="seated"?6:i==="waterer"?7:i==="pitcher"?8:i==="catcher"?9:i==="lampwright"?10:i==="basket"?11:i==="watchman"?12:e.path.startsWith("play-")?13:i==="carrier"?14:e.path.startsWith("fountain-")||e.path==="arcade-friend"?3:/^stall-\d+-trader$/.test(e.path)?5:e.kind==="customer"||e.kind==="merchant"?1:i==="citadel"?4:0}const Oi=.56,yn={cow:.94,goat:.485,dog:.562,horse:1.17,rider:1.17,cart:1.17,wain:1.17};function Dc(i,e,t){if(e<=0)return[0,0];if(i==="bird")return[e/t*4.46,1];if(yn[i]){const o=e/t,n=yn[i]*Math.min(1,Math.sqrt(o/(i==="goat"?.58:1.33)));return[2*Math.PI*o/n,n]}const a=e/(t*(i==="child"?ne.child:1)),s=Math.min(1,Math.sqrt(a/1.32));return[Math.PI*a/(s*Oi),s]}const Ii=`        attribute vec4 joint;
        attribute vec4 pigment;
        attribute vec2 lips; // signed jaw weight, depth behind the lip
        attribute vec4 costume; // RGB dye, signed vertical component of the road tangent
        attribute vec4 gait;
        attribute vec4 attention; // focus direction, gesture, listener nod (negative for sentries)
        attribute float hatBlock; // bare, standard, narrow skull or tied veil
        uniform float lifeTime;
        ${Ni}
        mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
        const float hipY=${ne.hip}, kneeY=${ne.knee}, ankleY=${ne.ankle};
        const float shoulderY=${ne.shoulder}, elbowY=${ne.elbow}, neckY=${ne.neck};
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
          vec2 ankle=pavement*vec2(ankleY+height,gait.z*advance*${Oi});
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
`,Hi=`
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
        bool carried=part==${fo}.;
        vec3 unposed=objectNormal;
        const vec3 grip=vec3(${cs.join(",")});
        if(carried)local=grip-joint.xyz;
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
        }else if((part==2. || part==9. || part==10. || carried) && !(gait.w==7.&&side<0.)) {
          pitch=-side*stride*.291+.025*sin(idle);
          float reach=smoothstep(.22,.96,sin(idle*.77+side+gait.x*.27));
          if(attention.w>.5){
            // Gesture with one arm. The other hand settles first.
            float mainHand=step(.0,side*(fract(.819*gait.x)-.5));
            reach=attention.z*mix(.24,1.,mainHand)+.038*reach;
          }
          float bend=-.135-.119*stride*side;
          if(gait.w==11.&&gait.z>0.&&side<0.){
            // With a full basket the elbow stays outside the hip and
            // only the unloaded arm makes the complete counter-swing.
            pitch=.092*stride+.017*sin(idle);
            roll=-.224+.012*cos(phase);
            bend=-.196-.032*stride;
          }else if(gait.w==14.){
            pitch=-side*stride*.205+.014*sin(idle);
            bend=-.3-.08*stride*side;
          }else if(gait.z==0.) {
            if(gait.w==2.) {
              pitch=-.019+.049*sin(idle*1.29+side);
              roll=.07*cos(idle*1.83+side);
            } else if(gait.w==5.) {
              // The trader is immediately behind the counter. Bend
              // the elbow before reaching out across the high tray.
              pitch=-.356-.262*reach;
              bend=-1.357-.154*reach;
              yaw=side*(.058+.158*reach);
            } else if(gait.w==10.&&side<0.){
              float show=${ct.gesture}*attention.z+${ct.rest}*(.5+.5*sin(idle*.82));
              pitch=${ct.pitch}-${ct.lift}*show;
              bend=${ct.bend}-${ct.flex}*show;
              yaw=${ct.yaw}+${ct.turn}*show;
            } else if(gait.w==11.&&side<0.){
              roll=-.285+.011*sin(idle*.513);
              pitch=.021+.033*sin(idle*.603);
              bend=-.246+.052*cos(idle);
            } else if(gait.w==1.||gait.w==11.) {
              pitch=-.091-.47*reach;
              bend=-.242-1.172*reach;
              yaw=side*.19*reach;
            } else if(gait.w==3.||gait.w==10.) {
              pitch=-.123-.336*reach;
              bend=-.19-1.08*reach;
              yaw=side*.23*reach;
            } else if(gait.w==13.){
              float wave=smoothstep(.259,.876,sin(.73*idle+gait.x));
              float ask=wave*(side<0.?.92:.43);
              pitch=-.081-.415*ask;
              bend=-.219-1.157*ask;
              yaw=side*.37*ask;
            } else if(gait.w==4.||gait.w==12.){
              pitch=.011*sin(idle);
              bend=-.045;
            } else pitch=.024*sin(idle+side)-.077*reach;
          }
          if(part==10.||carried){
            float size=wearerScale(part);
            vec2 elbow=vec2(elbowY-shoulderY,${ne.elbowZ})*size;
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
          // Shape the face in the original head frame. Keep the brow under
          // the hat band, and the back of the jaw inside the cheek guards.
          // The texture coordinates stay in the measured scan.
          if(pigment.w>5.5&&pigment.w<6.5){
            vec3 variation=2.*fract(gait.x*vec3(3.71,2.139,1.593)) - 1.;
            vec2 across=local.xz/unit;
            float front=smoothstep(.014,.093,across.y);
            float jaw=join*(1.-smoothstep(.078,.149,h));
            float cheek=smoothstep(.064,.132,h)*(1.-smoothstep(.134,.212,h));
            float eye=1.784-.001*features[studyIndex(pigment.w)].z-neckY;
            float nose=(1.-smoothstep(.006,.026,abs(across.x)))*
              (1.-smoothstep(.006,.041,abs(h-eye+.026)))*front;
            float width=1.+(.108*variation.x+.033*variation.y)*jaw+
              (.067*variation.y+(young?.042:0.))*cheek;
            local.x*=width;
            objectNormal.x/=width;
            local.z+=unit*(front*(.009*jaw*variation.y+.004*cheek*variation.x)+.008*nose*variation.z);
            local.y+=unit*(.0075*variation.z*jaw+.004*variation.x*cheek)*front;
            if(young){
              // Shorten the lower face without moving the lip seam.
              // Hollow the throat under the jaw, clear of the collar.
              float lower=1.-smoothstep(.061,.101,h);
              float tip=smoothstep(.071,.109,across.y);
              local.y+=unit*.008*lower*tip;
              local.z-=unit*lower*(.007*front+.006*(1.-tip)*smoothstep(.028,.065,across.y));
              local.x*=1.-.061*lower*front;
            }
          }
          if(hatBlock==4.&&((pigment.w>=1.&&pigment.w<2.)||pigment.w==3.)){
            // With short hair there is no plait to support the turned
            // edge. Take the fullness out behind the ears. Grade the
            // distant hair shell with it, leaving the forehead free.
            float band=1.-smoothstep(.213,.298,h);
            float depth=local.z/unit;
            float sides=band*(1.-smoothstep(.018,.083,depth));
            local.x-=sides*(.059*local.x+.004*unit);
            local.z+=unit*.016*band*smoothstep(.011,.09,-depth);
            objectNormal.x/=1.-.059*sides;
          }
          if(hatBlock==3.&&pigment.w==1.75){
            // Parted hair leaves less volume over the ears and at the
            // back. Take in the coif while leaving the hem on the shoulders.
            float tie=smoothstep(.031,.194,h);
            float back=smoothstep(.012,.097,-local.z);
            local.x-=tie*(.103*local.x+.0035);
            local.z+=tie*(.002-.093*local.z+.009*back);
            objectNormal.xz/=1.-tie*vec2(.103,.093);
            local.y-=.006*tie;
          }
          // The narrower scan has a higher brow, a shallower occiput
          // and a little more hair at the front. Grade the entire hat,
          // including hinges and lining, before turning round the neck.
          if(hatBlock==2.&&pigment.w!=2.&&(pigment.w<5.5||pigment.w>6.5)){
            float band=smoothstep(.122,.198,h)*(1.-smoothstep(.248,.324,h));
            float front=smoothstep(-.058,.096,local.z);
            float width=.923+.051*smoothstep(.254,.347,h);
            local.x*=width;
            objectNormal.x/=width;
            local.z+=.014*band*(1.-front)+.004*front*smoothstep(.245,.3,h);
            local.y+=band*(.003+.008*front)-.004*smoothstep(.265,.316,h);
            if(pigment.w==9.&&h<.109){
              float chin=smoothstep(.054,.109,local.z);
              local.z+=chin*.009*(2.*fract(gait.x*2.139)-1.);
              local.y+=chin*.0075*(2.*fract(gait.x*1.593)-1.);
            }
          }
          local.xz*=size;
          local.x*=.969+.062*fract(gait.x*1.721);
          float lift=young?.021+(h-.071)*(size-1.):(h-.309)*(size-1.)+.004;
          local.y+=unit*mix(-.024,lift,join);
          // Hold a direction between quick glances. Two differently
          // paced oscillators keep passers-by from scanning in unison.
          float drift=lifeTime*(.149+.112*fract(.687*gait.x))+gait.x;
          float choice=floor(drift)+smoothstep(.877,1.,fract(drift));
          yaw=(gait.w==4.?.083:gait.w==12.?.517:.282)*sin(choice*4.141+gait.x)+.039*sin(idle*.53);
          if(gait.w==8.||gait.w==9.)yaw=0.;
          pitch=.031*sin(idle*1.17)+.038*cos(choice*2.7)+(gait.w==2.?.22:.043);
          if(gait.w==7.){
            pitch+=.298;
            yaw-=.883;
          }
          if(gait.w==6.){
            // From the seat, look up from the folded hands to the road.
            float listen=smoothstep(-.58,.44,sin(idle*.251));
            pitch+=.31-.371*listen;
            yaw+=.435*listen;
          }
          if(attention.w<0.){
            yaw=attention.x+.016*sin(idle*.534);
            pitch=attention.y+.014*cos(idle*.792);
          }else if(attention.w>.5){
            float inspect=gait.w==2.?.245:gait.w==1.||gait.w==5.?.19:0.;
            inspect*=smoothstep(.19,.89,sin(idle*.678+gait.x))*(1.-attention.z);
            yaw=attention.x*.905+sin(idle*.849)*.053;
            pitch=attention.y*.917+attention.w-1.+.027*sin(idle*1.224)+inspect;
            if(attention.z>0.&&lips.x!=0.){
              // The lips part for a syllable and seal between words.
              // Bring the chin down and back about the hinge at the ear.
              float beat=idle*13.73+1.12*sin(idle*3.79);
              float word=smoothstep(-.86,-.19,sin(idle*4.32+1.41));
              float open=word*smoothstep(-.78,.79,sin(beat)+.19*sin(idle*19.81));
              float shift=unit*lips.x*attention.z*.0081*open;
              local.y+=shift;
              local.z+=shift*.188;
            }
          }
          if(pigment.w==1.75){
            // Let the fabric turn with the hair down to the jaw. Ease
            // the rotation out between the jaw and the shoulder seam.
            float free=smoothstep(-.032,.095,h);
            pitch*=free;
            yaw*=free;
            local.x+=(1.-free)*.005*sin(idle+6.9*local.z);
            local.z-=(1.-free)*.008*(.5+.5*cos(idle*.82+5.1*local.x));
          }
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
        }else if(part==${ji}.){
          pitch=.049*stride+.017*gait.z*cos(phase);
          yaw=.042*stride;
          bob=.006*sin(idle)-.039*stride*stride;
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
        if(gait.w==6.){
          // The seated body yields above the waist, leaving both boots
          // and the contact with the seat immobile.
          float back=smoothstep(.69,1.165,position.y);
          local.z+=back*(.019-.018*sin(idle*.63)+.029*attention.z);
          local.x+=back*.012*cos(idle*.4);
          bob=back*.005*sin(idle);
        }else if(part>=12.&&part<=17.) {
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
        if((part>=2.&&part<=3.)||part==7.||(part>=9.&&part<12.)||carried){
          float size=wearerScale(part);
          bob=size*(.006*sin(idle)-.039*stride*stride);
          // Carry the shoulders (and the arms attached to them) over
          // the planted foot. Let the chest turn against the leading leg.
          float upper=part==7.||part==11.?smoothstep(.74,1.39,position.y/size):1.;
          float lean=upper*size*(gait.z>0.?1.:1.-step(3.5,gait.w));
          if(gait.w==14.){
            // Hinge at the hips to balance the frame and the rolls.
            mat2 forward=turn(.094+.012*cos(phase*2.));
            vec2 hip=vec2(hipY,0.);
            local.yz=hip+forward*(local.yz+joint.yz-hip)-joint.yz;
            objectNormal.yz=forward*objectNormal.yz;
          }
          if(gait.z>0.&&part!=3.){
            mat2 twist=turn(.081*upper*stride);
            local.xz=twist*(local.xz+joint.xz)-joint.xz;
            objectNormal.xz=twist*objectNormal.xz;
          }
          local.x+=lean*(.011*sin(idle*.914)+.019*gait.z*cos(phase));
          local.z+=lean*(.008*cos(idle*.742)+.023*gait.z);
        }
        if(carried){
          // Both ends of the bar turn with the knuckles. The bail below
          // it pivots towards the vertical and the load trails the step.
          float sway=gait.w==10.?${ct.sway}:.04;
          mat2 lag=turn(sway*sin(idle*.721-.7));
          vec3 load=position-grip;
          float tie=1.-smoothstep(.021,.116,-load.y);
          vec3 handle=load,barNormal=unposed;
          handle.xz=ry*handle.xz;
          handle.xy=rz*handle.xy;
          barNormal.xz=ry*barNormal.xz;
          barNormal.xy=rz*barNormal.xy;
          if(gait.z>0.){
            mat2 twist=turn(.081*stride);
            handle.xz=twist*handle.xz;
            barNormal.xz=twist*barNormal.xz;
          }
          load.yz=lag*load.yz;
          local+=mix(load,handle,tie);
          objectNormal=unposed;
          objectNormal.yz=lag*objectNormal.yz;
          objectNormal=normalize(mix(objectNormal,barNormal,tie));
        }
        // The clay stays on its board in metre units even for differently
        // sized workers. Let the elbow absorb the reach. The fingers can
        // slide along the circumference but cannot pass through the jar.
        if(part==9. && gait.w==2. && position.z>.21){
          const float centre=${Qe.depth+Qe.setback};
          float anchor=smoothstep(.21,.455,position.z);
          float size=length(instanceMatrix[1].xyz);
          mat2 grip=turn(.094*sin(idle*1.29+side));
          vec3 point=position;
          point.xz=grip*(point.xz-vec2(0.,centre))+vec2(0.,centre);
          local=mix(local,point/size-joint.xyz,anchor);
          bindNormal.xz=grip*bindNormal.xz;
          objectNormal=mix(objectNormal,bindNormal,anchor);
          bob*=1.-anchor;
        }
        ${nc}
        ${yc}`;class Lc{depth=new Jt(1,1,{format:Ro});camera=new As(-22,22,22,-22,.2,128);focus=new F;clock={value:0};material=new Ht({uniforms:{lifeTime:this.clock},colorWrite:!1,side:Ke,vertexShader:`
      ${Ii}
      void main(){
        vec3 objectNormal=normal;
        ${Hi}
        vec3 p=joint.xyz+local+vec3(0.,bob,0.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,fragmentShader:"void main(){gl_FragColor=vec4(0.);}"});uniforms={peopleDepth:{value:null},peopleMatrix:{value:new he},peopleTexel:{value:0}};constructor(){this.camera.layers.set(5),this.depth.depthTexture=new Js(1,1,Es),this.depth.depthTexture.name="Street life shadows"}render(e,t,a,s,o,n){const l=this.uniforms;if(l.peopleTexel.value=0,o==="low"||n===void 0)return;this.clock.value=n;const r=o==="high"?1536:1024;this.depth.setSize(r,r),a.getWorldDirection(this.focus).multiplyScalar(11).add(a.position),Xt(this.camera,a.reversedDepth),this.camera.position.copy(this.focus).addScaledVector(s,64),this.camera.lookAt(this.focus),this.camera.updateMatrixWorld(),l.peopleMatrix.value.copy($a(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);const c=t.overrideMaterial;try{t.overrideMaterial=this.material,e.setRenderTarget(this.depth),e.render(t,this.camera)}finally{t.overrideMaterial=c}l.peopleDepth.value=this.depth.depthTexture,l.peopleTexel.value=1/r}dispose(){this.material.dispose(),this.depth.dispose()}}class Rc{plate=rt("Exposure · linear irradiance",Ha);integrate;print;weight={value:1};steps=0;taken=0;constructor(e){const{fragmentShader:t,uniforms:a}=e.material;this.integrate=new Mt("Open shutter",`#define MT_EXPOSE
`+t,{...a,shutterWeight:this.weight});const s=this.integrate.material;s.transparent=!0,s.blendSrc=hn,s.blendDst=hn,s.blendEquation=_r,this.print=new Mt("Develop exposure",`#define MT_DEVELOP
`+t,{...a,sensor:{value:this.plate.texture}})}get active(){return this.taken<this.steps}open(e){if(this.active)throw Error("Previous shutter is still open");if(!Number.isInteger(e)||e<1||e>16)throw RangeError("Expected 1–16 poses");this.steps=e,this.taken=0,this.weight.value=1/e}add(e){if(!this.active)throw Error("No open shutter");const{width:t,height:a}=e.domElement;if(this.taken||this.plate.setSize(t,a),this.plate.width!==t||this.plate.height!==a)throw Error("Resized during an exposure");const s=e.autoClear;e.autoClear=!1;try{this.integrate.material.blending=this.taken?Cr:Ia,this.integrate.draw(e,this.plate)}finally{e.autoClear=s}++this.taken===this.steps&&this.print.draw(e,null)}dispose(){this.plate.dispose(),this.integrate.dispose(),this.print.dispose()}}const _c=15872,Cc=640,jc=128,Fc=24800,Nc=6120,Oc=98304,Ui={columns:_c,rows:Cc,gutter:jc,radius:Fc,reach:Nc,shadowSpan:Oc},{columns:Gs,rows:kn,gutter:ka,radius:Ic,reach:Mn}=Ui,Tn=Gs/2+2*ka;class Hc{sunDirection={value:new F(1,1,0).normalize()};sunTint={value:new Ge};fillTint={value:new Ge};night={value:!1};horizon={value:new Ge};cumulusMap={value:null};cumulusShade={value:null};skyMap={value:null};skyAngles={value:new xe};dusk={value:0};time={value:0};lamplight={value:null};counterLamps={value:Array.from({length:9},()=>new F(0,-1e3,0))};handLamp={value:new as(0,0,0,0)};marketBounds={value:new as(0,0,0,0)};cityTransfer={value:null};hallTransfer={value:null};stallMap={value:null};stallCentre={value:new F};stallYaw={value:new xe(1,0)};stallBlend={value:0};hallMap={value:null};hallCentre={value:new F(-20,225.5,0)};woodland={value:0};hallLit={value:!1};summitLit={value:!1};stewardsLit={value:!1};paneMaps={value:Array(3).fill(null)};paneMatrices={value:Array.from({length:3},()=>new he)};panePlanes={value:Array.from({length:3},()=>new as(0,0,0,0))};paneBlend={value:0};riverLight={value:null};mirror={value:null};mirrorMatrix={value:new he};mirrorLevel={value:-1e4};roofDepth={value:null};skyPhase={value:-1};canopyPhase={value:.5};eyeTexel={value:0};cloudMap={value:null};cloudStrength={value:0};valleyDepth={value:null};valleyMatrix={value:new he};valleyTexel={value:0};innerValley={value:new as};outerValley={value:Array.from({length:3},()=>new as(0,0,0,0))};valleyOffset={value:new xe};mirrorNormal={value:new F(0,1,0)};reflectedHeight={value:0};reflectedView={value:!1};localDepth={value:null};localMatrix={value:new he};localTexel={value:0};get lightUniforms(){const{sunDirection:e,sunTint:t,horizon:a,fillTint:s,dusk:o,night:n}=this;return{sunDirection:e,sunTint:t,horizon:a,fillTint:s,dusk:o,night:n}}}const Gi=`
vec2 domeUV(vec3 d) {
  vec2 h = normalize(d.xz + vec2(.00001));
  vec2 a = normalize(sunDirection.xz);
  float u = .5 + atan(h.y*a.x-h.x*a.y, dot(h,a)) * .159154943;
  float y = asin(clamp(d.y,0.,1.)) * .636619772;
  float v = y < skyAngles.x ? y*skyAngles.y/skyAngles.x
    : skyAngles.y + (1.-skyAngles.y)*(y-skyAngles.x)/(1.-skyAngles.x);
  float towardSun=smoothstep(-.193,.918,dot(h,a));
  return vec2(u,mix(y,v,towardSun));
}`,Co=`
uniform vec3 sunDirection, sunTint, horizon, fillTint;
uniform float dusk;
uniform bool night;
`,Vi=`
${Co}
uniform sampler2D skyMap;
uniform vec2 skyAngles;

${Gi}
#ifndef MT_PLATE_ONLY
uniform sampler2D cumulusMap;
// Optical transfer along rays through the distant cumulus layer. The
// three channels use the same sun vectors as the direct lights. Alpha
// is one minus transmittance. Reproject onto a cylinder near the
// mean scattering distance so a higher camera looks over the bases.
vec3 cloudRadiance(vec3 d,vec3 eye,float lod,vec3 sky,vec3 air,float facing){
  if(d.y>.44||d.y<-.15||textureSize(cumulusMap,0).x<16)return sky;
  const float radius=${Ic}.;
  vec2 ground=eye.xz*inversesqrt(1.+dot(eye.xz,eye.xz)/${Mn*Mn}.);
  vec2 axis=normalize(d.xz);
  float q=dot(axis,ground);
  float reach=sqrt(radius*radius-dot(ground,ground)+q*q)-q;
  vec2 line=ground+reach*axis;
  float azimuth=atan(line.y,line.x)*.15915494309;
  float height=eye.y+d.y*reach*inversesqrt(1.-d.y*d.y);
  float v=atan(height/radius)*${Gs/(Math.PI*2*kn)};
  // A rough reflection covers the same solid angle on both maps.
  // The cumulus strip carries more texels per radian than the sky plate.
  float bias=mix(${Math.log2(Gs/6144)},${Math.log2(Gs/4096)},dusk);
  float level=min(${Math.log2(ka)}.,lod+bias*smoothstep(0.,2.8,lod));
  float footprint=exp2(ceil(level))/${kn}.;
  float edge=min(v,1.-v);
  if(edge<-.5*footprint)return sky;
  // Wrap the azimuth in two strips. Limit vertical filtering to the
  // proper hemisphere, including near its horizon and the top row.
  float u=2.*fract(azimuth);
  float row=clamp(v,.5*footprint,1.-.5*footprint);
  vec2 uv=vec2(fract(u)*${.5*Gs/Tn}+${ka/Tn},(1.-floor(u)+row)*.5);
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
}`,Ja=Vi,Uc=`#define MT_PLATE_ONLY
`+Vi,Gc=`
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
}`,qi=16384,So=1570,Vc=`
  varying vec2 vUv;
  uniform sampler2D skyMap,cumulusShade;
  uniform vec2 skyAngles;
  uniform vec3 sunDirection;
  uniform float dusk;
  ${Gi}
  void main(){
    vec2 p=(vUv-.5)*${qi}.;
    vec2 upper=p+sunDirection.xz*(${So}./sunDirection.y);
    vec3 d=normalize(vec3(upper.x,${So}.,upper.y));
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
`,en=`
  uniform sampler2D cloudMap;
  uniform float cloudStrength;
  float bankShadow(vec2 foot){
    vec2 uv=foot/${Ui.shadowSpan}.;
    float edge=max(abs(uv.x),abs(uv.y));
    return textureLod(cloudMap,uv+.5,.393).g*(1.-smoothstep(.451,.5,edge));
  }
  float clearDisc(vec3 eye,vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=eye.xz-sun.xz*(eye.y/max(.05,sun.y));
    return 1.-bankShadow(foot)*(1.-smoothstep(1340.,2760.,eye.y));
  }
`,jo=`
  ${en}
  float sunThroughCloud(vec3 p, vec3 sun){
    if(cloudStrength<=0.)return 1.;
    vec2 foot=p.xz-sun.xz*(p.y/max(.05,sun.y));
    vec2 uv=foot/${qi}.+.5;
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    float fade=1.-smoothstep(${So-286}.,${So+209}.,p.y);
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
`;class qc{constructor(e){this.l=e,this.target.texture.name="Cloud optical depth",this.pass=new Mt("Cloud projection",Vc,{sunDirection:e.sunDirection,skyAngles:e.skyAngles,dusk:e.dusk,skyMap:e.skyMap,cumulusShade:e.cumulusShade})}target=new Jt(1024,1024,{format:jr,depthBuffer:!1,generateMipmaps:!0,minFilter:fs});pass;lastSun=new F;lastAngles=new xe;lastPlate;version=-1;lastShade;shadeVersion=-1;strength=.64;render(e,t){const a=this.l,s=a.skyMap.value,o=a.cumulusShade.value;if(!t||a.night.value||!s||(s.image?.width??0)<16){a.cloudStrength.value=0;return}(this.lastPlate!==s||this.version!==s.version||this.lastShade!==o||this.shadeVersion!==(o?.version??-1)||!this.lastSun.equals(a.sunDirection.value)||!this.lastAngles.equals(a.skyAngles.value))&&(this.pass.draw(e,this.target),this.lastPlate=s,this.lastShade=o,this.shadeVersion=o?.version??-1,this.version=s.version,this.lastSun.copy(a.sunDirection.value),this.lastAngles.copy(a.skyAngles.value)),a.cloudMap.value=this.target.texture,a.cloudStrength.value=this.strength}dispose(){this.target.dispose(),this.pass.dispose()}}const Sn=`// Broad veiling glare and the blue horizontal spread share a single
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
`,$c=`// Linear HDR input. The lens integrates irradiance before the display curve.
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
`,Bc=`
${eo}
${en}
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
}`,Wc=`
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
}`;class Kc{constructor(e,t){this.light=t,this.bloom=new Mt("Anamorphic bloom pyramid",Wc,{...this.filter,night:t.night}),this.solar=new Mt("Visible solar disc",Bc,{...this.sunlight,sunDirection:t.sunDirection,cloudMap:t.cloudMap,cloudStrength:t.cloudStrength,night:t.night}),this.blur=Array.from({length:4},(s,o)=>rt("Glare "+o,e));const a=Object.fromEntries(this.blur.map((s,o)=>["glare"+o,{value:s.texture}]));this.veil=rt("Combined glare",e),this.combine=new Mt("Moving glare",Sn+`
      varying vec2 vUv;
      void main(){gl_FragColor=vec4(halation(vUv),1.);}
    `,{...a,aspect:this.sensor.aspect}),this.film=new Mt("Film print",Sn+$c,{...this.sensor,...a,veilMap:{value:this.veil.texture},sunTint:t.sunTint,dusk:t.dusk})}disc=rt("Sun visibility",Hs);previous=rt("Exposure memory",Hs);stamp=-1/0;blur;veil;combine;sunlight={depthMap:{value:null},sunUV:{value:new xe},radiance:{value:null},lastMeter:{value:null},adapt:{value:0},meterPosition:{value:new F},focusDistance:{value:0},radius:{value:.005},aspect:{value:1},inFront:{value:0}};filter={image:{value:null},spread:{value:new xe},extract:{value:!1}};still;sensor={still:{value:null},mixShot:{value:1},prefilter:{value:!1},sensor:{value:null},transmission:{value:this.disc.texture},solar:this.sunlight.sunUV,solarRadius:this.sunlight.radius,aspect:this.sunlight.aspect,focal:{value:0},exposure:{value:1},effects:{value:1},moving:{value:0},reproject:{value:!1},texel:{value:new xe}};solar;bloom;film;shutter;sunView=new F;aim=new F;openShutter(e){this.shutter??=new Rc(this.film),this.shutter.open(e)}render(e,t,a,s,o,n,l,r,c,h,d=!1){const f=this.sunlight,p=this.sensor;if(p.sensor.value=a.texture,p.texel.value.set(1/a.width,1/a.height),p.moving.value=Number(o),p.reproject.value=n,p.effects.value=Number(l),p.exposure.value=r*(this.light.dusk.value?1.09:1),f.aspect.value=t.aspect,l){p.focal.value=a.texture.type===Hs?0:Math.min(.136,.009*t.projectionMatrix.elements[5]);const u=this.sunView.copy(this.light.sunDirection.value).transformDirection(t.matrixWorldInverse),w=t.projectionMatrix.elements;if(f.focusDistance.value=0,h){const b=this.aim.fromArray(h).applyMatrix4(t.matrixWorldInverse);-b.z>.82&&Math.max(Math.abs(b.x*w[0]),Math.abs(b.y*w[5]))<-.25*b.z&&(f.focusDistance.value=-b.z)}f.depthMap.value=s,f.meterPosition.value.setFromMatrixPosition(t.matrixWorld),f.inFront.value=!this.light.night.value&&u.z<-.04?1:0,f.sunUV.value.set(.5+.5*u.x*w[0]/Math.max(.04,-u.z),.5+.5*u.y*w[5]/Math.max(.04,-u.z)),f.radius.value=.002325*w[5]/Math.max(.45,-u.z);const g=this.light.time.value;f.radiance.value=a.texture,f.adapt.value=d?0:Math.exp(-5.65*Math.max(this.shutter?.active?0:.008,g-this.stamp)),d||(this.stamp=g);const v=this.previous;this.previous=this.disc,this.disc=v,f.lastMeter.value=this.previous.texture,this.solar.draw(e,this.disc),p.transmission.value=this.disc.texture;let m=a;for(const[b,x]of this.blur.entries()){const M=b===0?4:2;x.setSize(Math.ceil(m.width/M),Math.ceil(m.height/M)),this.filter.image.value=m.texture,this.filter.extract.value=b===0,this.filter.spread.value.set(1.35/m.width,.97/m.height).multiplyScalar(b===0?1:1.29),this.bloom.draw(e,x),m=x}p.prefilter.value=o&&s.image.width<a.width,p.prefilter.value&&(this.veil.setSize(this.blur[0].width,this.blur[0].height),this.combine.draw(e,this.veil))}if(p.mixShot.value=c>0&&this.still?c:1,c===0){const{width:u,height:w}=e.domElement;this.still??=rt("Outgoing shot",Hs),this.still.setSize(u,w),p.still.value=null,this.film.draw(e,this.still),p.still.value=this.still.texture,p.mixShot.value=0}else(c<0||c>=1)&&this.still&&(this.still.dispose(),this.still=void 0,p.still.value=null);this.shutter?.active?this.shutter.add(e):this.film.draw(e,null)}dispose(){this.shutter?.dispose(),this.veil.dispose(),this.combine.dispose(),this.still?.dispose(),this.blur.forEach(e=>e.dispose()),this.disc.dispose(),this.previous.dispose(),this.solar.dispose(),this.bloom.dispose(),this.film.dispose()}}const Yc=[[1,-3],[-1,3],[5,1],[-3,-5],[-5,5],[-7,-1],[3,7],[7,-7]];function so(i){return i-Math.floor(i+.5)}class Xc{x=0;y=0;offset=[0,0];sample(e,t,a,s,o,n,l){const r=s.elements,c=l>0?1/l:0,h=r[15]*c-r[11];if(e===0||h<=.1)this.x=this.y=0;else{const p=.5*o*(r[12]*c-r[8])/h,u=.5*n*(r[13]*c-r[9])/h;this.x=so(this.x+p),this.y=so(this.y+u)}const d=t===8?Yc[e%8]:a,f=t===8?1/16:1;return this.offset[0]=so(d[0]*f-this.x),this.offset[1]=so(d[1]*f-this.y),this.offset}}class $i extends _o{plane=new Ga;clip=new as;corner=new as;look=new F;aim(e,t,a,s){this.position.copy(e.position).addScaledVector(t,2*(a-e.position.dot(t))),e.getWorldDirection(this.look).reflect(t),this.up.set(0,1,0).applyQuaternion(e.quaternion).reflect(t),this.lookAt(this.look.add(this.position)),this.near=e.near,this.far=e.far,this.fov=e.fov,this.aspect=e.aspect,this.updateMatrixWorld();const o=e.reversedDepth;Xt(this,o),this.projectionMatrix.copy(e.projectionMatrix);const n=this.projectionMatrix.elements;if(s){const h=2/(s.max.x-s.min.x),d=2/(s.max.y-s.min.y);n[0]*=h,n[5]*=d,n[8]=h*(n[8]+.5*(s.min.x+s.max.x)),n[9]=d*(n[9]+.5*(s.min.y+s.max.y))}this.plane.normal.copy(t),this.plane.constant=-a-.015,this.plane.applyMatrix4(this.matrixWorldInverse);const l=this.plane.normal,r=this.clip.set(l.x,l.y,l.z,this.plane.constant);this.corner.set((Math.sign(r.x)+n[8])/n[0],(Math.sign(r.y)+n[9])/n[5],-1,((o?0:1)+n[10])/n[14]);const c=r.dot(this.corner);return c<1e-5?!1:(r.multiplyScalar((o?-1:2)/c),n[2]=r.x,n[6]=r.y,n[10]=r.z+(o?-1:1),n[14]=r.w,this.projectionMatrixInverse.copy(this.projectionMatrix).invert(),!0)}}const Qc=[-11,291.118,0],Zc=.215,Jc=1.862,Ks={centre:Qc,radius:Zc,inner:Jc},Ma=213.36+.91*.8,hs=8,zn=new F().fromArray(Ks.centre),An=new F(-393,155.12,18);function tn(i){return i.y>Ma+.035&&i.y<235.1&&i.x>-42.4&&i.x<5.4&&Math.abs(i.z)<17.45}class eh{constructor(e){this.type=e}camera;revision=-1;preset="";room="";render(e,t,a,s,o){const n=s.light,l=a.position.distanceToSquared(zn)<144,r=a.position.distanceToSquared(An)<1024;if(o==="low"||!l&&!r&&!tn(a.position)){n.hallLit.value=n.summitLit.value=n.stewardsLit.value=!1,n.hallMap.value=null,this.camera&&(o==="low"||a.position.distanceToSquared(this.camera.position)>19044)&&this.dispose();return}const c=l?"Light beneath the summit":r?"House of the Stewards":"Tower Hall interior",h=l?o==="high"?512:320:o==="high"?384:256;if(this.camera?.renderTarget.width!==h||c!==this.room){this.dispose();const d=new di(h,{type:this.type,generateMipmaps:!0,minFilter:fs});d.texture.name=c,this.camera=new fi(l?.036:.15,l?370:65,d),this.camera.position.copy(l?zn:r?An:n.hallCentre.value),this.camera.layers.set(hs),this.room=c}(this.revision!==s.hallRevision||this.preset!==s.preset)&&(n.hallMap.value=null,n.hallLit.value=n.summitLit.value=n.stewardsLit.value=!1,this.camera.update(e,t),this.revision=s.hallRevision,this.preset=s.preset),n.hallMap.value=this.camera.renderTarget.texture,n.hallLit.value=!l&&!r,n.summitLit.value=l,n.stewardsLit.value=r}dispose(){this.camera?.renderTarget.dispose(),this.camera=void 0,this.revision=-1}}const th=`
uniform highp samplerCube hallMap;
uniform vec3 hallCentre;
uniform bool hallLit, summitLit, stewardsLit;
const vec3 anorCentre=vec3(${Ks.centre.map(i=>i.toFixed(5)).join(",")});
const float anorRadius=${Ks.radius};
vec3 topReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(!summitLit)return sky*vec3(.071,.077,.082);
  // Parallax correction to the eight walls, the ceiling and floor.
  vec3 h=p-anorCentre;
  float t=(r.y<0.?.878+h.y:5.634-h.y)/max(.00001,abs(r.y));
  vec2 a=vec2(.92387953,.38268343);
  for(int i=0;i<4;i++){
    float d=dot(r.xz,a);
    t=min(t,(${Ks.inner}-sign(d)*dot(h.xz,a))/max(.00001,abs(d)));
    a=mat2(.70710678,.70710678,-.70710678,.70710678)*a;
  }
  return textureLod(hallMap,h+max(0.,t)*r,lod).rgb;
}
vec3 naveReflection(vec3 p,vec3 r,float lod,vec3 sky){
  if(p.y>290.17&&p.y<297.1&&distance(p.xz,anorCentre.xz)<2.15)
    return topReflection(p,r,lod,sky);
  float inside=stewardsInterior(p);
  if(inside>0.){
    // Intersect the actual room bounds before looking up the cube. Use a
    // diffuse fallback while capturing the room and on low memory devices.
    vec3 fill=vec3(.056,.05,.043)*fillTint;
    if(stewardsLit){
      vec3 here=p-vec3(-393.,155.12,18.);
      vec3 bounds=vec3(6.96,r.y<0.?3.442:11.81,5.96);
      vec3 t=(bounds-sign(r)*here)/max(abs(r),vec3(.00001));
      vec3 hit=here+max(0.,min(min(t.x,t.y),t.z))*r;
      fill=textureLod(hallMap,hit,lod+1.23).rgb;
    }
    return mix(sky,fill,inside);
  }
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
`;function sh(i,e,t){const a=[],s=new he().multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),o=new Nt().setFromProjectionMatrix(s,e.coordinateSystem,e.reversedDepth),n=new Fr,l=new F,r=new F,c=new F,h=new F,d=new F,f=new F,p=new Et,u=new he,w=e.position,g=new xe;function v(b){const x=b.boundingSphere;if(x&&(p.copy(x).applyMatrix4(u),p.distanceToPoint(w)>37||!o.intersectsSphere(p)))return;const M=b.getAttribute("position"),y=b.getAttribute("uv"),z=b.getAttribute("normal"),T=b.index;if(!M||!y||!z||!T)return;n.getNormalMatrix(u);const S=T.array;for(let k=0;k<S.length;k+=3){let E=S[k],L=S[k+1],A=S[k+2];if(y.getX(E)>.002||y.getX(L)<.998)if(y.getX(L)<.002&&y.getX(A)>.998){const le=E;E=L,L=A,A=le}else if(y.getX(A)<.002&&y.getX(E)>.998){const le=A;A=L,L=E,E=le}else continue;const _=y.getY(E);if(_>.002&&Math.abs(_-.55)>.002||Math.abs(_-y.getY(L))>.002||(l.fromBufferAttribute(M,E).applyMatrix4(u),l.distanceToSquared(w)>1369))continue;f.fromBufferAttribute(z,E).applyNormalMatrix(n);const R=f.dot(l),C=f.dot(w)-R;if(C<.19)continue;r.fromBufferAttribute(M,L).applyMatrix4(u).sub(l);const G=r.length();c.fromBufferAttribute(M,A).applyMatrix4(u).sub(l);const K=Math.min(10,.45*c.y/Math.max(.001,y.getY(A)-_));if(G<.18||K<.21)continue;h.copy(l).addScaledVector(r,.5),h.y+=K*.42;const X=h.distanceTo(w);if(X>35||G*K<74e-5*X*X)continue;d.copy(h).applyMatrix4(s);const V=1.7*Math.max(G,K)/X;if(d.z>1||e.reversedDepth&&d.z<0||Math.max(Math.abs(d.x),Math.abs(d.y))>1+V)continue;const te=1/(1+d.x*d.x+d.y*d.y);if(d.copy(h).addScaledVector(f,Math.min(.79,C*.71)),t?.occluded(w,d))continue;let be=a.find(le=>f.dot(le.normal)>.99996&&Math.abs(le.normal.dot(h)-le.h)<.056);be||(be={normal:f.clone(),h:R,crop:new dn,score:0},a.push(be)),be.score+=te*G*K*C/Math.max(.5,X**3);for(let le=0;le<4;le++)d.copy(l),le&1&&d.add(r),le&2&&(d.y+=K),d.applyMatrix4(s),be.crop.expandByPoint(g.set(-d.x,d.y))}}i.traverseVisible(b=>{if(!(!(b instanceof Pe)||b.material.name!=="MT_glass"))if(b instanceof Le)for(let x=0;x<b.count;x++)b.getMatrixAt(x,u),u.premultiply(b.matrixWorld),v(b.geometry);else u.copy(b.matrixWorld),v(b.geometry)});const m=new dn(new xe(-1.12,-1.12),new xe(1.12,1.12));return a.filter(b=>b.score>.001&&!b.crop.expandByScalar(.11).intersect(m).isEmpty()).sort((b,x)=>x.score-b.score)}class oh{constructor(e,t){this.type=e,this.blockers=t}camera=new $i;images=[];eye=new F(1e5,0,0);saved=new F;revision=-1;selected=[];cursor=0;moved=!0;last=-1e5;invalidate(){this.revision=-1}render(e,t,a,s,o,n,l,r){const c=s.light,h=a.position;if(n||o==="low"||Math.abs(h.x)>368||Math.abs(h.z)>368||h.y>315||tn(h)){const x=n&&this.revision===s.revision&&o!=="low";c.paneBlend.value=x?1-J.smoothstep(this.eye.distanceTo(h),.01,.97):0,c.paneBlend.value||c.paneMaps.value.fill(null),this.moved=!0;return}if(this.moved||this.revision!==s.revision){this.moved=!1,this.selected=sh(t,a,this.blockers).slice(0,o==="high"?3:2),this.cursor=0,this.revision=s.revision,this.eye.copy(h),c.paneMaps.value.fill(null);for(const x of c.panePlanes.value)x.set(0,0,0,0)}if(c.paneBlend.value=this.selected.length?1:0,!this.selected.length||this.cursor>=this.selected.length&&l-this.last<482)return;const d=this.cursor++%this.selected.length,{normal:f,h:p,crop:u}=this.selected[d],w=this.camera;if(!w.aim(a,f,p,u))return;const g=o==="high"?640:384;let v=this.images[d];v||(v=this.images[d]=new Jt(g,g,{type:this.type,minFilter:fs,generateMipmaps:!0}),v.texture.name="Glass reflection "+d),v.setSize(g,g),this.last=l,w.layers.set(2),r?.(w,d+1),this.saved.copy(c.mirrorNormal.value);const m=c.reflectedHeight.value,b=c.mirrorLevel.value;c.paneMaps.value[d]=null,c.mirrorLevel.value=-1e4,c.mirrorNormal.value.copy(f),c.reflectedHeight.value=p,c.reflectedView.value=!0,Wa(e,v);try{e.render(t,w)}finally{c.reflectedView.value=!1,c.mirrorNormal.value.copy(this.saved),c.mirrorLevel.value=b,c.reflectedHeight.value=m}c.paneMatrices.value[d].multiplyMatrices(w.projectionMatrix,w.matrixWorldInverse),c.panePlanes.value[d].set(f.x,f.y,f.z,p),c.paneMaps.value[d]=v.texture}dispose(){for(const e of this.images)e?.dispose()}}const ah=`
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
`;class nh{slope=0;foot=0;top=0;tiers=[];x=0;y=0;z=0;radius=0;available=!1;constructor(e){if(this.tiers=e,e.length<6)return;const t=e[5].height-e[1].height;t<=0||(this.top=e[5].height-1,this.slope=(e[1].radius-e[5].radius)/t,this.foot=Math.min(...e.slice(1,6).map((a,s)=>a.radius+this.slope*e[s].height-4)))}update(e){if(this.available=!1,this.foot<=0||e.y<.5)return;const{x:t,y:a,z:s}=e;if(a<=this.top+1){let o=1;for(;o<5&&a>this.tiers[o].height;)o++;if(t*t+s*s<(this.tiers[o].radius+.5)**2)return}this.x=t,this.y=a,this.z=s,this.radius=this.foot-this.slope*a,this.available=!0}covered(e,t,a,s){const o=e-this.x,n=t-this.y,l=a-this.z;let r=0,c=1;if(this.y>this.top){if(t>=this.top)return!1;r=(this.top-this.y)/n}else t>this.top&&(c=(this.top-this.y)/n);t<.4&&(c=Math.min(c,(.4-this.y)/n));const h=this.x+s*this.z-1,d=e+s*a-1;if(h<0){if(d<=0)return!1;r=Math.max(r,h/(h-d))}else d<0&&(c=Math.min(c,h/(h-d)));if(r>=c)return!1;const f=this.slope*n,p=o*o+l*l-f*f,u=this.x*o+this.z*l+this.radius*f,w=p>0?Math.max(r,Math.min(c,-u/p)):p*(r+c)+2*u<0?c:r,g=this.x+w*o,v=this.z+w*l,m=this.radius-w*f;return g*g+v*v<m*m}hidden(e){if(!this.available)return!1;const{min:t,max:a}=e;if(Math.min(t.y,this.y)>=this.top)return!1;const s=this.z+t.z+a.z>0?.81:-.81;return this.behind(t,a,s)||this.behind(t,a,-s)}behind(e,t,a){for(let s=0;s<8;s++)if(!this.covered(s&1?t.x:e.x,s&4?e.y:t.y,s&2?t.z:e.z,a))return!1;return!0}}class ih{surfaces=[];hidden=[];frustum=new Nt;view=new he;hill;enabled=!0;index(e,t){this.surfaces.length=0,this.hill=new nh(t);for(const a of e)a.updateWorldMatrix(!0,!0),a.traverse(s=>{if(!(s instanceof Pe)||s instanceof Le||Array.isArray(s.material)||!/^MT_(stone|trim|paving|wall_dark|terrain|rock|mountain|wood|roof|roof_warm|metal|dark|statuary|gold|silver|marble|glass|patina|verdigris|basalt|black_marble|hide|glaze)$/.test(s.material.name))return;const o=s.geometry.boundingBox;if(!o||o.isEmpty())return;const n=o.clone().applyMatrix4(s.matrixWorld).expandByScalar(.04);this.surfaces.push({mesh:s,box:n})})}begin(e){if(!(!this.enabled||!this.hill)){this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.hill.update(e.position);for(const{mesh:t,box:a}of this.surfaces)!t.layers.isEnabled(0)||!t.visible||this.frustum.intersectsBox(a)&&!this.hill.hidden(a)||(this.hidden.push(t),t.layers.disable(0))}}end(){for(const e of this.hidden)e.layers.enable(0);this.hidden.length=0}}const Fo=9;function rh(i){const e=[[0,-.165],[.071,-.165],[.074,-.15],[.045,-.137],[.044,-.12],[.073,-.103],[.073,-.092],[.065,-.091],[.069,.091],[.079,.092],[.081,.107],[.043,.142],[.026,.144],[.024,.16],[0,.16]].map(([a,s])=>new xe(a,s)),t=new Le(new Nr(e,6),new Ht({vertexShader:`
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
      }`}),i);return t.name="Market oil lamps",t.layers.enable(Fo),t.count=0,t.visible=!1,t}class lh{constructor(e,t,a){this.type=e,this.light=a,this.lamps=rh(a.counterLamps.value.length),t.add(this.lamps)}counters=[];camera;active;revision=-1;lamps;setStands(e){const t=new Map(e.paths.map(n=>[n.id,n.points[0]]));this.counters=[];const a=this.light.counterLamps.value;for(const n of a)n.set(0,-1e3,0);this.lamps.count=0;for(const n of e.agents){if(!/^stall-\d+-trader$/.test(n.path))continue;const l=t.get(n.path);if(!l||n.yaw===void 0)continue;const r=Math.cos(n.yaw),c=Math.sin(n.yaw),h=Qe.depth+Qe.setback;this.counters.push({centre:new F(c*h,Qe.base-Qe.floor+.194,r*h).add(new F(...l)),angle:new xe(r,c)});const d=a[this.lamps.count];if(d){const f=Qe.setback+.55;d.set(.735*r+f*c,1.0125-Qe.floor+.165,-.735*c+f*r).add(new F(...l)),this.lamps.setMatrixAt(this.lamps.count++,new he().makeRotationY(n.yaw).setPosition(d))}}this.lamps.instanceMatrix.needsUpdate=!0,this.lamps.computeBoundingSphere();const{center:s,radius:o}=this.lamps.boundingSphere;this.light.marketBounds.value.set(s.x,s.y,s.z,o+3.2),this.active=void 0}render(e,t,a,s,o,n){const l=s.light;this.lamps.visible=l.night.value&&this.lamps.count>0,l.stallMap.value=null,l.stallBlend.value=0;let r,c=100;for(const d of this.counters){const f=d.centre.distanceToSquared(a.position);f<c&&(c=f,r=d)}if(!r||o==="low"){this.camera&&(o==="low"||this.camera.position.distanceToSquared(a.position)>48**2)&&this.releaseProbe();return}const h=o==="high"?192:128;if(this.camera?.renderTarget.width!==h||this.revision!==s.revision||this.active!==r){if(n)return;if(this.camera?.renderTarget.width!==h){this.releaseProbe();const f=new di(h,{type:this.type,generateMipmaps:!0,minFilter:fs});f.texture.name="Canopy and market street",this.camera=new fi(.205,43,f),this.camera.layers.set(Fo)}this.camera.position.copy(r.centre);const d=s.sun.shadow.needsUpdate;try{this.camera.update(e,t)}finally{d&&(s.sun.shadow.needsUpdate=!0)}this.revision=s.revision,this.active=r}l.stallMap.value=this.camera.renderTarget.texture,l.stallCentre.value.copy(r.centre),l.stallYaw.value.copy(r.angle),l.stallBlend.value=1-J.smoothstep(c,25,100)}releaseProbe(){this.camera?.renderTarget.dispose(),this.camera=void 0,this.active=void 0,this.revision=-1}dispose(){this.releaseProbe(),this.lamps.removeFromParent(),this.lamps.dispose(),this.lamps.geometry.dispose(),this.lamps.material.dispose()}}const ch=`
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
`,hh=[{z0:-1420,slope:.276,phase:0,start:-1080,foot:-184,rise:34,width:2.7,outlet:[10125,10350,10400,1546,.62]},{z0:856,slope:.38,phase:1,start:-661,foot:-529,rise:38,width:2},{z0:1925,slope:.488,phase:2,start:-551,foot:-71,rise:71,width:2.36}],dh=.227,fh=[[118,438,.41],[-137,-461,.19],[480,-175,-.16],[472,201,-.46],[270,-402,.6]],ph=[12.3,14.4],uh=142,mh=246,gh=62,vh=[[[157,625,0],[32,147,-.41],[5.8,49,.65],[1.6,16,.32]],[[107,491,.21],[35,125,1.1],[6.7,43,1.45],[1.5,14,.12]],[[53,331,.41],[7.3,35,1.86]]],wt={angle:dh,orchards:fh,spacing:ph,depth:uh,width:mh,rowVariation:gh,shears:vh},bh={crossing:18740,span:{end:300,pitch:22,runs:[12,11],lost:4,halfBody:8,noseRadius:3.57,bases:[1,4,7,9]},halfWidth:191,harbourSetback:66,quayOffset:64,bends:[[-21100,-17250,1490],[-12200,-7200,910],[-8820,-2450,-1340],[-2100,5800,-16010],[6150,9410,-1480]],northwardShift:-1490,harlondZ:4390},wh={turns:[[775,250,-.34],[1550,1900,-.64],[16900,1600,.98]]},xh={centre:570,apronCentre:352.25,approach:[28,762],ride:8.6,southGateZ:5490,turns:[[3400,1200,-.84]]},yh=[-10500,32100,-21500,13500],No={anduin:bh,eastRoad:wh,northRoad:xh,bounds:yh},{anduin:Ye,eastRoad:Bi,northRoad:We}=No,Wi=(i,e,t)=>{const a=Math.max(0,Math.min(1,(t-i)/(e-i)));return a*a*(3-2*a)},Ki=(i,e)=>{let t=0;for(const[a,s,o]of e){const n=Math.max(0,i-a);t+=o*(n>=s?n-.5*s:.5*n*n/s)}return t};function lt(i){let e=Ye.crossing+Ye.northwardShift;for(const[t,a,s]of Ye.bends)e+=s*Wi(t,a,i);return e}const to=i=>Ki(i,Bi.turns),sn=i=>We.apronCentre+Wi(We.approach[0],We.approach[1],Math.abs(i))*(We.centre-We.apronCentre+130*Math.sin(i/2900))+Ki(i,We.turns),Ta=We.ride,Yi=We.southGateZ;function Qt(i){let e=0;for(const[t,a,s]of Ye.bends){const o=(i-t)/(a-t);o>0&&o<1&&(e+=6*s*o*(1-o)/(a-t))}return Math.hypot(1,e)}const qo=i=>lt(i)-Ye.halfWidth*Qt(i),Sa=i=>Math.min(lt(i)-326,qo(i)-Ye.harbourSetback*Math.hypot(1,qo(i+.5)-qo(i-.5))),oo=Sa(Ye.harlondZ),$o=sn(820),En=(Sa(Ye.harlondZ-1)-Sa(Ye.harlondZ+1))*.5;function za(i){if(i<$o-6||i>oo+Ye.quayOffset/Math.hypot(1,En)+.001)return 1/0;if(i>oo)return Ye.harlondZ+En*(i-oo);const e=Math.max(0,(i-$o)/(oo-$o));return 820+(Ye.harlondZ-820)*e+171*Math.sin(2*Math.PI*e)}const ge=i=>i.toFixed(7),Xi=`
float riverCentre(float z){
  return ${ge(Ye.crossing+Ye.northwardShift)}
   ${Ye.bends.map(([i,e,t])=>`+(${ge(t)})*smoothstep(${ge(i)},${ge(e)},z)`).join(`
   `)};
}
float riverScale(float z){
  float slope=0.;
  ${Ye.bends.map(([i,e,t])=>`{
    float t=clamp((z-(${ge(i)}))/${ge(e-i)},0.,1.);
    slope+=${ge(6*t/(e-i))}*t*(1.-t);
  }`).join(`
`)}
  return sqrt(1.+slope*slope);
}
`,Bo=(i,e)=>wt.shears[i].map(([t,a,s])=>`${ge(t)}*sin(${e}/${ge(a)}+(${ge(s)}))`).join("+"),Pn=`
// The trees, strips of worn ground and turning headlands all use the
// same planting frame. Resolve only the small plots by the first wall.
vec2 orchardPoint(vec2 p){
  ${wt.orchards.map(([i,e,t])=>`{
    vec2 q=p-vec2(${ge(i)},${ge(e)});
    if(dot(q,q)<7600.)return mat2(${ge(Math.cos(t))},${ge(-Math.sin(t))},
      ${ge(Math.sin(t))},${ge(Math.cos(t))})*q;
  }`).join(`
  `)}
  return vec2(128.);
}
vec2 orchardRows(){return vec2(${wt.spacing.map(ge).join(",")});}
// Inverse transformation in assets/source/fields.py.
vec2 farmPlot(vec2 p,out vec2 size){
  vec2 q=mat2(${ge(Math.cos(wt.angle))},-${ge(Math.sin(wt.angle))},
              ${ge(Math.sin(wt.angle))},${ge(Math.cos(wt.angle))})*p;
  q.x+=${Bo(0,"q.y")};
  q.y+=${Bo(1,"q.x")};
  q.x+=${Bo(2,"q.y")};
  float row=floor(q.y/${ge(wt.depth)});
  size=vec2(${ge(wt.width)}+${ge(wt.rowVariation)}*sin(row*34.71),${ge(wt.depth)});
  q.x+=523.*sin(row*13.765+.217);
  return q/size;
}
float bend(float u,float span){
  return u>=span?u-span*.5:max(0.,u)*max(0.,u)/max(.001,2.*span);
}
float northRoadX(float z){
  float firstTurn=smoothstep(${ge(We.approach[0])},${ge(We.approach[1])},abs(z));
  return ${ge(We.apronCentre)}+firstTurn*(${ge(We.centre-We.apronCentre)}+130.*sin(z/2900.))
    ${We.turns.map(([i,e,t])=>`+(${ge(t)})*bend(z-${ge(i)},${ge(e)})`).join(`
   `)};
}
const float rideWidth=${ge(We.ride)};
const float southRoadEnd=${ge(We.southGateZ)};
float eastRoadZ(float x){
  return 0. ${Bi.turns.map(([i,e,t])=>`+(${ge(t)})*bend(x-${ge(i)},${ge(e)})`).join(`
   `)};
}
`;function Oo(i,e){const t=i.phase,a=i.z0+i.slope*e+80*Math.sin(e/226+t)+23*Math.sin(e/71+1.45*t)+6.32*Math.sin(e/19+t*2.3)+1.43*Math.sin(e/7+t);if(!i.outlet)return a;const[s,o,n,l,r]=i.outlet,c=Aa((e-s)/(o-s));return a+(l+(e-n)*r-a)*c*c*(3-2*c)}const Qi=hh.map(i=>{for(let e=0;e<18e3;e+=4){const t=Oo(i,e);if(lt(t)-e<144*Qt(t))return{...i,end:e}}throw new Error("The stream misses Anduin")});function Aa(i){return Math.max(0,Math.min(1,i))}function Zi(i,e){const t=Aa((e-i.start)/(i.end-i.start)),a=Math.max(0,(i.foot-e)/(i.foot-i.start)),s=Aa((e-i.end+872)/852);return i.rise*a**2.19-.47-3.41*t-.83*s*s*(3-2*s)}function kh(i,e){return Qi.find(t=>i>t.start-4&&i<t.end+4&&Math.abs(e-Oo(t,i))<14)}function Mh({x:i,y:e,z:t}){if(e<-4.65||e>104||i<-1080||i>10880)return null;for(const a of Qi){if(i<a.start||i>a.end-89||Math.abs(t-Oo(a,i))>95)continue;const s=Math.round(25*Zi(a,i))*.04;if(e>s+.055&&s>-4.6)return s}return null}class Th{camera=new As(-384,384,384,-384,1,481);depth=new Ys({side:Ke,colorWrite:!1});target=new Jt(1,1,{format:Ro});constructor(){this.camera.layers.set(1),this.camera.position.set(0,400,0),this.camera.up.set(0,0,-1),this.camera.lookAt(0,0,0),this.target.depthTexture=new Js(1,1,Es),this.target.depthTexture.name="Roof height"}render(e,t,a,s,o){const n=a.light;if(s==="low"){n.skyPhase.value=-1;return}if(this.target.width===1){Xt(this.camera,!!e.capabilities?.reversedDepthBuffer),this.target.setSize(2048,2048);const l=t.overrideMaterial;try{e.setRenderTarget(this.target),t.overrideMaterial=this.depth,e.render(t,this.camera)}finally{t.overrideMaterial=l}}n.roofDepth.value=this.target.depthTexture,n.skyPhase.value=o}dispose(){this.depth.dispose(),this.target.dispose()}}function Ji(i,e,t,a){const s=new Map;e.traverseVisible(o=>{!(o instanceof Pe)||!o.material.map||(o.layers.isEnabled(4)&&s.set(4,o.material.map),o.layers.isEnabled(6)&&s.set(6,o.material.map),o.layers.isEnabled(7)&&s.set(7,o.material.map))});for(const[o,n]of s)a.map=n,e.overrideMaterial=a,i.autoClear=!1,t.layers.set(o),i.render(e,t)}function Sh(i,e){const t=i==="high"?3840:2816,a=i==="high"?3072:2304,s=Math.min(1,e/(t+a));return[Math.floor(t*s),Math.floor(a*s)]}class zh{camera=new As(-4530,4530,4530,-4530,1,14600);depth=new Ys({side:Ke,colorWrite:!1});leaves=new Ys({side:Ke,colorWrite:!1,alphaTest:.33});target=new Jt(1,1,{format:Ro});anchor=new F(2350,185,0);revision=-1;constructor(){this.target.depthTexture=new Js(1,1,Es),this.target.depthTexture.name="Pelennor sunlight"}render(e,t,a,s){const o=a.light;if(s==="low"){o.valleyTexel.value=0;return}const[n,l]=Sh(s,e.capabilities.maxTextureSize);if(this.revision!==a.landscapeRevision||this.target.height!==n){this.revision=a.landscapeRevision,this.target.setSize(n+l,n);const r=this.camera;Xt(r,!!e.capabilities?.reversedDepthBuffer),r.position.copy(this.anchor).addScaledVector(o.sunDirection.value,7300),r.lookAt(this.anchor),r.updateMatrixWorld();const c=t.overrideMaterial,h=e.autoClear,d=(f,p,u=0,w=p)=>{this.target.viewport.set(f,u,w,p),e.setRenderTarget(this.target),e.autoClear=f===0,t.overrideMaterial=this.depth,r.layers.set(3),e.render(t,r),Ji(e,t,r,this.leaves)};try{r.left=r.bottom=-4530,r.right=r.top=4530,r.updateProjectionMatrix(),o.valleyMatrix.value.copy($a(r.reversedDepth)).multiply(r.projectionMatrix).multiply(r.matrixWorldInverse),d(0,n);const f=new F(634,41,0).applyMatrix4(o.valleyMatrix.value),p=(f.x-.5)*9060,u=(f.y-.5)*9060,w=888;if(r.left=p-w,r.right=p+w,r.bottom=u-w,r.top=u+w,r.updateProjectionMatrix(),o.innerValley.value.set(f.x,f.y,4530/w,l),d(n,l),a.region){const g=Math.min(n-l,Math.floor(l/4)),v=[a.region.osgiliath,a.region.causeway,a.region.harlond];for(const[m,[b,x]]of v.entries()){const M=new F(b,12,x),y=[976,364,520][m],z=m===0?2:1,T=M.clone().applyMatrix4(o.valleyMatrix.value);o.outerValley.value[m].set(T.x,T.y,T.z-7299/14599,9060/y),r.position.copy(M).addScaledVector(o.sunDirection.value,7300),r.left=-(r.right=y*z/2),r.bottom=-(r.top=y/2),r.updateMatrixWorld(),r.updateProjectionMatrix(),d(n+(m===0?0:m+1)*g,g,l,g*z)}}else for(const g of o.outerValley.value)g.w=0}finally{t.overrideMaterial=c,e.autoClear=h}}o.valleyDepth.value=this.target.depthTexture,o.valleyTexel.value=1/n}dispose(){this.target.dispose(),this.depth.dispose(),this.leaves.dispose()}}class Ah{camera=new As(-41,41,41,-41,1,960);depth=new Ys({side:Ke,colorWrite:!1});target=new Jt(1,1,{format:Ro});leaves=new Ys({side:Ke,colorWrite:!1,alphaTest:.34});anchor=new F(1e5,0,0);focus=new F;revision=-1;constructor(){this.camera.layers.set(1),this.target.depthTexture=new Js(1,1,Es),this.target.depthTexture.name="Near sun depth"}prime(e,t,a,s){const o=t.overrideMaterial,n=a.layers.mask;try{a.layers.set(1),t.overrideMaterial=this.depth,e.render(t,a);const l=s.children.find(r=>r.layers.isEnabled(4));l instanceof Pe&&l.material.map&&(this.leaves.map=l.material.map,a.layers.set(4),t.overrideMaterial=this.leaves,e.render(t,a))}finally{t.overrideMaterial=o,a.layers.mask=n,this.leaves.map=null}}render(e,t,a,s,o,n){const l=s.light,r=a.position;if(l.localTexel.value=0,o==="low"||!s.closeToGround&&(r.y>326||r.x*r.x+r.z*r.z>510*510&&r.y>118))return;a.getWorldDirection(this.focus).multiplyScalar(12).add(r);const c=o==="high"?2048:1536,h=l.woodland.value>0?n?11:8:n?24:13,d=this.anchor.distanceToSquared(this.focus)>h*h;if(this.revision!==s.revision||this.target.width!==c||d){this.target.setSize(c,c),this.revision=s.revision,this.anchor.copy(this.focus).multiplyScalar(1/8).round().multiplyScalar(8),Xt(this.camera,a.reversedDepth),this.camera.position.copy(this.anchor).addScaledVector(l.sunDirection.value,520),this.camera.lookAt(this.anchor),this.camera.updateMatrixWorld(),l.localMatrix.value.copy($a(this.camera.reversedDepth)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);const f=t.overrideMaterial,p=e.autoClear;t.overrideMaterial=this.depth;try{e.setRenderTarget(this.target),e.render(t,this.camera),Ji(e,t,this.camera,this.leaves)}finally{this.camera.layers.set(1),t.overrideMaterial=f,e.autoClear=p}}l.localDepth.value=this.target.depthTexture,l.localTexel.value=1/c}dispose(){this.target.dispose(),this.depth.dispose(),this.leaves.dispose()}}class Eh{normal=new F(0,1,0);camera=new $i;target;look=new F;frustum=new Nt;vp=new he;sphere=new Et;eyeMatrix=new he;eyeProjection=new he;revision=-1;last=-1e5;level=-1e4;moving=!1;constructor(e){this.target=new Jt(1,1,{type:e,generateMipmaps:!0,minFilter:fs}),this.target.texture.name="Clipped planar reflection"}surface(e){const t=e.position;if(this.normal.set(0,1,0),tn(t))return Ma;const a=Mh(t);if(a!==null)return a;if(t.y>-4.6&&t.y<1600&&Math.abs(t.x-lt(t.z))<2350*Qt(t.z)){const n=lt(t.z);if(e.getWorldDirection(this.look),Math.abs(t.x-n)<238*Qt(t.z)||this.look.x*(n-t.x)>0||this.look.y<-.68)return-4.7}this.vp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.vp,e.coordinateSystem,e.reversedDepth);for(const{center:n,radius:l}of jl)if(!(t.y<=n.y+.04||t.distanceToSquared(n)>l*l*610)&&(this.sphere.set(n,l),this.frustum.intersectsSphere(this.sphere)))return n.y;const s=316,o=Math.hypot(t.x,t.z);if(t.y>-2&&t.y<72&&o>s+.45&&o<s+128){const n=s+8;if(this.sphere.center.set(n,13,0),this.sphere.radius=24,t.x>n+.45&&Math.abs(t.z)<82&&this.frustum.intersectsSphere(this.sphere))return this.normal.set(1,0,0),n;const l=this.normal.set(t.x/o,0,t.z/o);if(this.sphere.center.copy(l).multiplyScalar(s),this.sphere.center.y=8,this.sphere.radius=47,e.getWorldDirection(this.look),this.look.dot(l)<.16&&this.frustum.intersectsSphere(this.sphere))return s}return null}render(e,t,a,s,o,n,l,r){const c=s.light,h=o==="low"?null:this.surface(a);if(h===null){c.mirrorLevel.value=-1e4,this.level=-1e4;return}const d=h===Ma;if(!(this.revision!==s.revision||h!==this.level||this.moving!==n||!n&&!this.eyeProjection.equals(a.projectionMatrix))&&l-this.last<(d?n?24:920:n?82:245)&&(n||this.eyeMatrix.equals(a.matrixWorld)))return;this.revision=s.revision,this.level=h,this.last=l,this.moving=n,this.eyeMatrix.copy(a.matrixWorld),this.eyeProjection.copy(a.projectionMatrix);const p=this.camera,u=this.normal;if(!p.aim(a,u,h)){c.mirrorLevel.value=this.level=-1e4;return}const w=d?o==="high"?1280:896:o==="high"?1024:640;this.target.setSize(w,Math.min(1024,Math.round(w/p.aspect))),c.mirror.value=null,c.mirrorLevel.value=-1e4,p.layers.set(d?hs:2),d||r?.(p,0),Wa(e,this.target),c.mirrorNormal.value.copy(u),c.reflectedHeight.value=h,c.reflectedView.value=!0;try{e.render(t,p)}finally{c.reflectedView.value=!1}c.mirrorMatrix.value.multiplyMatrices(p.projectionMatrix,p.matrixWorldInverse),c.mirror.value=this.target.texture,c.mirrorLevel.value=h}invalidate(){this.revision=-1}dispose(){this.target.dispose()}}function Ph(i,e){const t=e.parent,a=t?.children.indexOf(e)??-1,s=e.visible,o=e.children.map(n=>({o:n,visible:n.visible,count:n instanceof Le?n.count:0,bounds:n instanceof Le?n.boundingSphere:null}));for(const{o:n}of o)n.visible=n instanceof Le,n instanceof Le&&(n.count=Math.min(1,n.instanceMatrix.count));return e.visible=!0,i.add(e),()=>{e.removeFromParent(),t&&(t.add(e),t.children.splice(a,0,t.children.pop())),e.visible=s;for(const{o:n,visible:l,count:r,bounds:c}of o)n.visible=l,n instanceof Le&&(n.count=r,n.boundingSphere=c)}}function Dh(i,e,t,a,s,o,n,l){const r=rt("First flight",e.texture.type,!0,e.depthTexture.type);r.setSize(8,8);const c=new pi,h=new _o(44,1,.1,24);Xt(h,i.capabilities.reversedDepthBuffer),h.position.z=3,h.layers.enable(2);const d=new Va;d.position.set(1,2,1),d.castShadow=!0,d.shadow.mapSize.set(8,8),c.add(d,new ui);const f=[];t.traverse(m=>{m instanceof Pe&&(m.castShadow=!0,f.push(m))});const p=f.find(m=>m.material instanceof Ps&&m.material.map),u=p&&new Pe(p.geometry,p.material);u&&(u.visible=!1,u.castShadow=!0,c.add(u)),c.add(t);const w=s&&new Le(s.geometry,s.material,1);w&&c.add(w),o&&c.add(new Ua(o.geometry,o.material));const g=i.getRenderTarget(),v=a&&Ph(c,a);try{if(i.setRenderTarget(r),i.render(c,h),u){u.visible=!0;for(const m of f)m.castShadow=m===p;i.render(c,h)}a&&n.prime(i,c,h,a);for(const m of l)m.draw(i,r)}finally{i.setRenderTarget(g),t.removeFromParent(),v?.(),w?.dispose(),d.dispose(),r.dispose()}}const Io=`// Exponential atmosphere integrated along the camera ray, including the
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
`,Lh=`varying vec2 vUv;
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
`;function zo(i,e){let t=0;for(let a=1/e;i>0;a/=e,i=Math.floor(i/e))t+=i%e*a;return t}const Dn=Array.from({length:16},(i,e)=>[zo(e+1,2)-.5,zo(e+1,3)-.5]);class Rh{last=new he;lastFov=0;settle=0;update(e,t){const a=this.last.elements,s=e.matrixWorld.elements,o=Math.hypot(a[12]-s[12],a[13]-s[13],a[14]-s[14]),n=Math.hypot(a[8]-s[8],a[9]-s[9],a[10]-s[10]),l=e.getEffectiveFOV();return(o>.003||n*e.zoom>15e-6||Math.abs(this.lastFov-l)>5e-4)&&(this.last.copy(e.matrixWorld),this.lastFov=l,this.settle=t+145),t<this.settle}}class _h{last=0;frames=0;cost=0;clear=0;lastMove=0;level=0;resetWindow(){this.cost=this.frames=0}reset(){this.last=this.lastMove=this.level=this.clear=0,this.resetWindow()}scale(e,t=0){const s=(e==="high"?.88:e==="low"?.72:.76)*(this.level===0?1:this.level===1?.86:.72);return this.level!==2||e!=="balanced"||t<=0?s:Math.min(s,Math.max(.45,Math.sqrt(1280*720/t)))}update(e,t){const a=this.level,s=e-this.last;return!t||s<=0||s>180||this.last===0?(this.clear=0,this.resetWindow(),e-this.lastMove>3200&&(this.level=0)):(this.frames++,this.cost+=Math.min(2,Math.max(0,(s-18)/14)),this.frames===24&&(this.cost>=5?(this.level=Math.min(2,this.level+1),this.clear=0):this.cost<1.6?++this.clear===5&&(this.level=Math.max(0,this.level-1),this.clear=0):this.clear=0,this.resetWindow())),t&&(this.lastMove=e),this.last=t?e:0,a!==this.level}}class Ch{constructor(e,t,a,s,o,n){this.device=e,this.scene=t,this.camera=a,this.air=s,this.final=o,this.hdr=e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float");const l=this.hdr?Ha:Hs,r=a.reversedDepth?Or:Es;this.world=rt("Stationary world",l,!0,r),this.travel=rt("Motion world",l,!0,r),this.resolved=[rt("Current exposure",l),rt("Previous exposure",l)],this.ao=new Cl(a),this.mirror=new Eh(l),this.windows=new oh(l,n),this.hall=new eh(l),this.market=new lh(l,t,s.light),this.lens=new Kc(l,s.light),this.clouds=new qc(s.light),o&&(this.spray=new Il(t,s.light));const c=eo+Co+jo+Io+Lh,h={cloudMap:s.light.cloudMap,cloudStrength:s.light.cloudStrength,...this.uniforms,...this.crowd.uniforms,...s.light.lightUniforms,hallLit:s.light.hallLit,woodland:s.light.woodland};this.resolve=new Mt("Aerial perspective and temporal resolve",c,h),this.lit=rt("Illuminated moving samples",l),this.shadeFlight=new Mt("Flight atmosphere and occlusion",`#define SHADE_FLIGHT
`+c,h),this.accumulate=new Mt("Flight reconstruction",`#define SHADED_INPUT
`+c,{...h,frame:{value:this.lit.texture}})}ao;quality="balanced";visibility=new ih;motion=new Rh;budget=new _h;sequence=new Xc;trackingDistance=0;local=new Ah;crowd=new Lc;roofs=new Th;valley=new zh;clouds;onReflection;windows;mirror;hall;market;lens;spray;world;travel;resolved;resolve;lit;shadeFlight;accumulate;current=0;photograph=0;revision=-1;movingFrames=0;lastProjection=new he;width=1;height=1;hdr;moving=!0;samples=0;adaptive=!0;optics=!0;exposure=1;subject;uniforms={frame:{value:null},history:{value:null},depthMap:{value:null},visibility:{value:null},cameraWorld:{value:new he},clipRange:{value:new xe(.1,24)},tanFov:{value:new xe(.404,.404)},pixel:{value:new xe(1/8,1/8)},previousClip:{value:new he},offsetUV:{value:new xe},reproject:{value:!1},still:{value:!1},ambient:{value:!0},hasHistory:{value:!1},historyBlend:{value:0},reconstruction:{value:0}};setQuality(e){this.quality=e,this.ao.configure(e,this.final&&this.hdr),this.air.setQuality(e),this.resize(this.width,this.height)}resize(e,t){this.width=e,this.height=t,this.budget.reset();const a=this.budget.scale(this.quality);this.world.setSize(e,t),(!this.hdr||this.quality==="low")&&this.lit.setSize(1,1),this.travel.setSize(Math.ceil(e*a),Math.ceil(t*a)),this.resolved.forEach(s=>s.setSize(e,t)),this.windows.invalidate(),this.mirror.invalidate(),this.samples=this.movingFrames=0}openShutter(e){if(!this.hdr)throw Error("The offline shutter requires a half-float colour buffer");this.lens.openShutter(e)}get targetSamples(){return this.quality==="low"||!this.hdr?1:this.quality==="high"?16:8}get sampleCount(){return this.moving||this.revision!==this.air.revision?0:Math.min(this.targetSamples,this.samples||1)}async warmUp(e=this.scene){const t=this.device.getRenderTarget();let a;try{this.device.setRenderTarget(this.world),a=this.device.compileAsync(e,this.camera,this.scene)}finally{this.device.setRenderTarget(t)}await a}prime(e,t,a){const s=this.targetSamples>1?[this.resolve,this.shadeFlight,this.accumulate]:[this.resolve];Dh(this.device,this.world,e,t,a,this.spray?.sample,this.local,s)}get renderSize(){const e=this.moving&&this.adaptive?this.travel:this.world;return[e.width,e.height]}render(e,t,a=-1,s=0){const{device:o,scene:n,camera:l,air:r,quality:c,uniforms:h}=this;if(l.updateMatrixWorld(),this.moving=this.motion.update(l,e),this.moving||r.settleDistricts(),s!==this.photograph&&(this.photograph=s,this.samples=this.movingFrames=0,this.windows.invalidate(),this.mirror.invalidate()),h.still.value=s!==0&&!this.moving,this.budget.update(e,this.moving&&this.adaptive)){const T=this.budget.scale(c,this.width*this.height);this.travel.setSize(Math.ceil(this.width*T),Math.ceil(this.height*T))}(!this.moving||r.revision!==this.revision)&&(this.movingFrames=0),(this.moving||r.revision!==this.revision)&&(this.samples=0),this.revision=r.revision;const d=this.moving&&this.adaptive?this.travel:this.world,f=this.targetSamples,p=f>1,u=this.moving&&p,w=u?this.movingFrames:this.samples;if(r.light.canopyPhase.value=.5,r.light.eyeTexel.value=0,r.light.valleyOffset.value.set(0,0),this.final){this.clouds.render(o,c!=="low"),this.roofs.render(o,n,r,c,p?zo(this.samples%f,2):0),this.valley.render(o,n,r,c),this.local.render(o,n,l,r,c,this.moving),this.crowd.render(o,n,l,r.light.sunDirection.value,c,t),this.spray?.update(l,c,d.height);const T=r.sun.shadow.needsUpdate;this.hall.render(o,n,l,r,c),this.market.render(o,n,l,r,c,this.moving),this.mirror.render(o,n,l,r,c,this.moving,e,this.onReflection);const S=h.still.value&&!this.samples?3:1;for(let k=0;k<S;k++)this.windows.render(o,n,l,r,c,this.moving,e,this.onReflection);T&&r.light.hallLit.value&&(r.sun.shadow.needsUpdate=!0)}if(r.light.canopyPhase.value=p?zo(w%f,2):.5,p){const[T,S]=Dn[(w*5+3)%f];r.light.valleyOffset.value.set(S,T).multiplyScalar(this.moving?.893:1.36)}const g=l.projectionMatrix.elements;r.light.eyeTexel.value=2/(d.height*g[5]);const v=g[8],m=g[9];h.previousClip.value.multiplyMatrices(this.lastProjection,l.matrixWorld);const b=Dn[w%f],x=u&&d===this.travel;h.reconstruction.value=x?Math.min(1,3.6*(1-d.width/this.width)):0;const M=x?this.sequence.sample(w,f,b,h.previousClip.value,d.width,d.height,this.trackingDistance):b;p&&(g[8]+=2*M[0]/d.width,g[9]+=2*M[1]/d.height,l.projectionMatrixInverse.copy(l.projectionMatrix).invert());try{r.sun.shadow.needsUpdate||this.visibility.begin(l),o.setRenderTarget(d),o.render(n,l)}finally{this.visibility.end(),p&&(g[8]=v,g[9]=m,l.projectionMatrixInverse.copy(l.projectionMatrix).invert())}this.ao.enabled&&(this.ao.setSize(d.width,d.height),this.ao.render(o,d,r.sun,this.moving,p?M[0]:0,r.light));const y=this.resolved[this.current];p&&(this.current=1-this.current);const z=this.resolved[this.current];h.ambient.value=this.ao.enabled,h.frame.value=d.texture,h.depthMap.value=d.depthTexture,h.visibility.value=this.ao.enabled?this.ao.texture:null,h.cameraWorld.value.copy(l.matrixWorld),h.clipRange.value.set(l.near,l.far),h.tanFov.value.set(1/g[0],1/g[5]),h.pixel.value.set(1/d.width,1/d.height),h.reproject.value=u,h.offsetUV.value.set(u?-M[0]/d.width:0,u?-M[1]/d.height:0),this.lastProjection.multiplyMatrices(l.projectionMatrix,l.matrixWorldInverse),h.hasHistory.value=p&&w>0,h.history.value=h.hasHistory.value?y.texture:null,h.historyBlend.value=1-1/Math.min(u?5:f,w+1),x&&d.width<=this.width*.8?(this.lit.setSize(d.width,d.height),this.shadeFlight.draw(o,this.lit),this.accumulate.draw(o,z)):this.resolve.draw(o,z),this.lens.render(o,l,z,d.depthTexture,this.moving,u,this.final&&c!=="low"&&this.optics,this.exposure,a,this.subject,h.still.value),u?this.movingFrames++:p&&this.samples++}dispose(){this.world.dispose(),this.travel.dispose(),this.resolved.forEach(e=>e.dispose()),this.lit.dispose(),this.shadeFlight.dispose(),this.accumulate.dispose(),this.spray?.dispose(),this.crowd.dispose(),this.hall.dispose(),this.market.dispose(),this.roofs.dispose(),this.clouds.dispose(),this.valley.dispose(),this.local.dispose(),this.windows.dispose(),this.mirror.dispose(),this.resolve.dispose(),this.lens.dispose(),this.ao.dispose()}}function Ln(i,e){if(e===Ir)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===ua||e===mi){let t=i.getIndex();if(t===null){const n=[],l=i.getAttribute("position");if(l!==void 0){for(let r=0;r<l.count;r++)n.push(r);i.setIndex(n),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}const a=t.count-2,s=[];if(e===ua)for(let n=1;n<=a;n++)s.push(t.getX(0)),s.push(t.getX(n)),s.push(t.getX(n+1));else for(let n=0;n<a;n++)n%2===0?(s.push(t.getX(n)),s.push(t.getX(n+1)),s.push(t.getX(n+2))):(s.push(t.getX(n+2)),s.push(t.getX(n+1)),s.push(t.getX(n)));s.length/3!==a&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const o=i.clone();return o.setIndex(s),o.clearGroups(),o}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}class jh extends Hr{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Hh(t)}),this.register(function(t){return new Uh(t)}),this.register(function(t){return new Xh(t)}),this.register(function(t){return new Qh(t)}),this.register(function(t){return new Zh(t)}),this.register(function(t){return new Vh(t)}),this.register(function(t){return new qh(t)}),this.register(function(t){return new $h(t)}),this.register(function(t){return new Bh(t)}),this.register(function(t){return new Ih(t)}),this.register(function(t){return new Wh(t)}),this.register(function(t){return new Gh(t)}),this.register(function(t){return new Yh(t)}),this.register(function(t){return new Kh(t)}),this.register(function(t){return new Nh(t)}),this.register(function(t){return new Jh(t)}),this.register(function(t){return new e0(t)})}load(e,t,a,s){const o=this;let n;if(this.resourcePath!=="")n=this.resourcePath;else if(this.path!==""){const c=Bs.extractUrlBase(e);n=Bs.resolveURL(c,this.path)}else n=Bs.extractUrlBase(e);this.manager.itemStart(e);const l=function(c){s?s(c):console.error(c),o.manager.itemError(e),o.manager.itemEnd(e)},r=new gi(this.manager);r.setPath(this.path),r.setResponseType("arraybuffer"),r.setRequestHeader(this.requestHeader),r.setWithCredentials(this.withCredentials),r.load(e,function(c){try{o.parse(c,n,function(h){t(h),o.manager.itemEnd(e)},l)}catch(h){l(h)}},a,l)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,a,s){let o;const n={},l={},r=new TextDecoder;if(typeof e=="string")o=JSON.parse(e);else if(e instanceof ArrayBuffer)if(r.decode(new Uint8Array(e,0,4))===er){try{n[ve.KHR_BINARY_GLTF]=new t0(e)}catch(d){s&&s(d);return}o=JSON.parse(n[ve.KHR_BINARY_GLTF].content)}else o=JSON.parse(r.decode(e));else o=e;if(o.asset===void 0||o.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const c=new u0(o,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){const d=this.pluginCallbacks[h](c);d.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),l[d.name]=d,n[d.name]=!0}if(o.extensionsUsed)for(let h=0;h<o.extensionsUsed.length;++h){const d=o.extensionsUsed[h],f=o.extensionsRequired||[];switch(d){case ve.KHR_MATERIALS_UNLIT:n[d]=new Oh;break;case ve.KHR_DRACO_MESH_COMPRESSION:n[d]=new s0(o,this.dracoLoader);break;case ve.KHR_TEXTURE_TRANSFORM:n[d]=new o0;break;case ve.KHR_MESH_QUANTIZATION:n[d]=new a0;break;default:f.indexOf(d)>=0&&l[d]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+d+'".')}}c.setExtensions(n),c.setPlugins(l),c.parse(a,s)}parseAsync(e,t){const a=this;return new Promise(function(s,o){a.parse(e,t,s,o)})}}function Fh(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}const ve={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class Nh{constructor(e){this.parser=e,this.name=ve.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let a=0,s=t.length;a<s;a++){const o=t[a];o.extensions&&o.extensions[this.name]&&o.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,o.extensions[this.name].light)}}_loadLight(e){const t=this.parser,a="light:"+e;let s=t.cache.get(a);if(s)return s;const o=t.json,r=((o.extensions&&o.extensions[this.name]||{}).lights||[])[e];let c;const h=new Ge(16777215);r.color!==void 0&&h.setRGB(r.color[0],r.color[1],r.color[2],Ot);const d=r.range!==void 0?r.range:0;switch(r.type){case"directional":c=new Va(h),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new Gr(h),c.distance=d;break;case"spot":c=new Ur(h),c.distance=d,r.spot=r.spot||{},r.spot.innerConeAngle=r.spot.innerConeAngle!==void 0?r.spot.innerConeAngle:0,r.spot.outerConeAngle=r.spot.outerConeAngle!==void 0?r.spot.outerConeAngle:Math.PI/4,c.angle=r.spot.outerConeAngle,c.penumbra=1-r.spot.innerConeAngle/r.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+r.type)}return c.position.set(0,0,0),St(c,r),r.intensity!==void 0&&(c.intensity=r.intensity),c.name=t.createUniqueName(r.name||"light_"+e),s=Promise.resolve(c),t.cache.add(a,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,a=this.parser,o=a.json.nodes[e],l=(o.extensions&&o.extensions[this.name]||{}).light;return l===void 0?null:this._loadLight(l).then(function(r){return a._getNodeRef(t.cache,l,r)})}}class Oh{constructor(){this.name=ve.KHR_MATERIALS_UNLIT}getMaterialType(){return Us}extendParams(e,t,a){const s=[];e.color=new Ge(1,1,1),e.opacity=1;const o=t.pbrMetallicRoughness;if(o){if(Array.isArray(o.baseColorFactor)){const n=o.baseColorFactor;e.color.setRGB(n[0],n[1],n[2],Ot),e.opacity=n[3]}o.baseColorTexture!==void 0&&s.push(a.assignTexture(e,"map",o.baseColorTexture,ds))}return Promise.all(s)}}class Ih{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=s.extensions[this.name].emissiveStrength;return o!==void 0&&(t.emissiveIntensity=o),Promise.resolve()}}class Hh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&o.push(a.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&o.push(a.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(o.push(a.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){const l=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new xe(l,l)}return Promise.all(o)}}class Uh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_DISPERSION}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=s.extensions[this.name];return t.dispersion=o.dispersion!==void 0?o.dispersion:0,Promise.resolve()}}class Gh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&o.push(a.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&o.push(a.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(o)}}class Vh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_SHEEN}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[];t.sheenColor=new Ge(0,0,0),t.sheenRoughness=0,t.sheen=1;const n=s.extensions[this.name];if(n.sheenColorFactor!==void 0){const l=n.sheenColorFactor;t.sheenColor.setRGB(l[0],l[1],l[2],Ot)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&o.push(a.assignTexture(t,"sheenColorMap",n.sheenColorTexture,ds)),n.sheenRoughnessTexture!==void 0&&o.push(a.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(o)}}class qh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&o.push(a.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(o)}}class $h{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_VOLUME}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&o.push(a.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;const l=n.attenuationColor||[1,1,1];return t.attenuationColor=new Ge().setRGB(l[0],l[1],l[2],Ot),Promise.all(o)}}class Bh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_IOR}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=s.extensions[this.name];return t.ior=o.ior!==void 0?o.ior:1.5,Promise.resolve()}}class Wh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_SPECULAR}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&o.push(a.assignTexture(t,"specularIntensityMap",n.specularTexture));const l=n.specularColorFactor||[1,1,1];return t.specularColor=new Ge().setRGB(l[0],l[1],l[2],Ot),n.specularColorTexture!==void 0&&o.push(a.assignTexture(t,"specularColorMap",n.specularColorTexture,ds)),Promise.all(o)}}class Kh{constructor(e){this.parser=e,this.name=ve.EXT_MATERIALS_BUMP}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&o.push(a.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(o)}}class Yh{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){const a=this.parser.json.materials[e];return!a.extensions||!a.extensions[this.name]?null:Pt}extendMaterialParams(e,t){const a=this.parser,s=a.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const o=[],n=s.extensions[this.name];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&o.push(a.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(o)}}class Xh{constructor(e){this.parser=e,this.name=ve.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,a=t.json,s=a.textures[e];if(!s.extensions||!s.extensions[this.name])return null;const o=s.extensions[this.name],n=t.options.ktx2Loader;if(!n){if(a.extensionsRequired&&a.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,o.source,n)}}class Qh{constructor(e){this.parser=e,this.name=ve.EXT_TEXTURE_WEBP}loadTexture(e){const t=this.name,a=this.parser,s=a.json,o=s.textures[e];if(!o.extensions||!o.extensions[t])return null;const n=o.extensions[t],l=s.images[n.source];let r=a.textureLoader;if(l.uri){const c=a.options.manager.getHandler(l.uri);c!==null&&(r=c)}return a.loadTextureImage(e,n.source,r)}}class Zh{constructor(e){this.parser=e,this.name=ve.EXT_TEXTURE_AVIF}loadTexture(e){const t=this.name,a=this.parser,s=a.json,o=s.textures[e];if(!o.extensions||!o.extensions[t])return null;const n=o.extensions[t],l=s.images[n.source];let r=a.textureLoader;if(l.uri){const c=a.options.manager.getHandler(l.uri);c!==null&&(r=c)}return a.loadTextureImage(e,n.source,r)}}class Jh{constructor(e){this.name=ve.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){const t=this.parser.json,a=t.bufferViews[e];if(a.extensions&&a.extensions[this.name]){const s=a.extensions[this.name],o=this.parser.getDependency("buffer",s.buffer),n=this.parser.options.meshoptDecoder;if(!n||!n.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return o.then(function(l){const r=s.byteOffset||0,c=s.byteLength||0,h=s.count,d=s.byteStride,f=new Uint8Array(l,r,c);return n.decodeGltfBufferAsync?n.decodeGltfBufferAsync(h,d,f,s.mode,s.filter).then(function(p){return p.buffer}):n.ready.then(function(){const p=new ArrayBuffer(h*d);return n.decodeGltfBuffer(new Uint8Array(p),h,d,f,s.mode,s.filter),p})})}else return null}}class e0{constructor(e){this.name=ve.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,a=t.nodes[e];if(!a.extensions||!a.extensions[this.name]||a.mesh===void 0)return null;const s=t.meshes[a.mesh];for(const c of s.primitives)if(c.mode!==ht.TRIANGLES&&c.mode!==ht.TRIANGLE_STRIP&&c.mode!==ht.TRIANGLE_FAN&&c.mode!==void 0)return null;const n=a.extensions[this.name].attributes,l=[],r={};for(const c in n)l.push(this.parser.getDependency("accessor",n[c]).then(h=>(r[c]=h,r[c])));return l.length<1?null:(l.push(this.parser.createNodeMesh(e)),Promise.all(l).then(c=>{const h=c.pop(),d=h.isGroup?h.children:[h],f=c[0].count,p=[];for(const u of d){const w=new he,g=new F,v=new Yt,m=new F(1,1,1),b=new Le(u.geometry,u.material,f);for(let x=0;x<f;x++)r.TRANSLATION&&g.fromBufferAttribute(r.TRANSLATION,x),r.ROTATION&&v.fromBufferAttribute(r.ROTATION,x),r.SCALE&&m.fromBufferAttribute(r.SCALE,x),b.setMatrixAt(x,w.compose(g,v,m));for(const x in r)if(x==="_COLOR_0"){const M=r[x];b.instanceColor=new ma(M.array,M.itemSize,M.normalized)}else x!=="TRANSLATION"&&x!=="ROTATION"&&x!=="SCALE"&&u.geometry.setAttribute(x,r[x]);qa.prototype.copy.call(b,u),this.parser.assignFinalMaterial(b),p.push(b)}return h.isGroup?(h.clear(),h.add(...p),h):p[0]}))}}const er="glTF",Ds=12,Rn={JSON:1313821514,BIN:5130562};class t0{constructor(e){this.name=ve.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,Ds),a=new TextDecoder;if(this.header={magic:a.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==er)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const s=this.header.length-Ds,o=new DataView(e,Ds);let n=0;for(;n<s;){const l=o.getUint32(n,!0);n+=4;const r=o.getUint32(n,!0);if(n+=4,r===Rn.JSON){const c=new Uint8Array(e,Ds+n,l);this.content=a.decode(c)}else if(r===Rn.BIN){const c=Ds+n;this.body=e.slice(c,c+l)}n+=l}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class s0{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=ve.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const a=this.json,s=this.dracoLoader,o=e.extensions[this.name].bufferView,n=e.extensions[this.name].attributes,l={},r={},c={};for(const h in n){const d=Ea[h]||h.toLowerCase();l[d]=n[h]}for(const h in e.attributes){const d=Ea[h]||h.toLowerCase();if(n[h]!==void 0){const f=a.accessors[e.attributes[h]],p=Ms[f.componentType];c[d]=p.name,r[d]=f.normalized===!0}}return t.getDependency("bufferView",o).then(function(h){return new Promise(function(d,f){s.decodeDracoFile(h,function(p){for(const u in p.attributes){const w=p.attributes[u],g=r[u];g!==void 0&&(w.normalized=g)}d(p)},l,c,Ot,f)})})}}class o0{constructor(){this.name=ve.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class a0{constructor(){this.name=ve.KHR_MESH_QUANTIZATION}}class tr extends cl{constructor(e,t,a,s){super(e,t,a,s)}copySampleValue_(e){const t=this.resultBuffer,a=this.sampleValues,s=this.valueSize,o=e*s*3+s;for(let n=0;n!==s;n++)t[n]=a[o+n];return t}interpolate_(e,t,a,s){const o=this.resultBuffer,n=this.sampleValues,l=this.valueSize,r=l*2,c=l*3,h=s-t,d=(a-t)/h,f=d*d,p=f*d,u=e*c,w=u-c,g=-2*p+3*f,v=p-f,m=1-g,b=v-f+d;for(let x=0;x!==l;x++){const M=n[w+x+l],y=n[w+x+r]*h,z=n[u+x+l],T=n[u+x]*h;o[x]=m*M+b*y+g*z+v*T}return o}}const n0=new Yt;class i0 extends tr{interpolate_(e,t,a,s){const o=super.interpolate_(e,t,a,s);return n0.fromArray(o).normalize().toArray(o),o}}const ht={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},Ms={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},_n={9728:Lo,9729:yo,9984:Kr,9985:Wr,9986:Br,9987:fs},Cn={33071:Xs,33648:Yr,10497:ko},Wo={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Ea={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Ut={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},r0={CUBICSPLINE:void 0,LINEAR:vi,STEP:il},Ko={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function l0(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new Ps({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:ll})),i.DefaultMaterial}function es(i,e,t){for(const a in t.extensions)i[a]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[a]=t.extensions[a])}function St(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function c0(i,e,t){let a=!1,s=!1,o=!1;for(let c=0,h=e.length;c<h;c++){const d=e[c];if(d.POSITION!==void 0&&(a=!0),d.NORMAL!==void 0&&(s=!0),d.COLOR_0!==void 0&&(o=!0),a&&s&&o)break}if(!a&&!s&&!o)return Promise.resolve(i);const n=[],l=[],r=[];for(let c=0,h=e.length;c<h;c++){const d=e[c];if(a){const f=d.POSITION!==void 0?t.getDependency("accessor",d.POSITION):i.attributes.position;n.push(f)}if(s){const f=d.NORMAL!==void 0?t.getDependency("accessor",d.NORMAL):i.attributes.normal;l.push(f)}if(o){const f=d.COLOR_0!==void 0?t.getDependency("accessor",d.COLOR_0):i.attributes.color;r.push(f)}}return Promise.all([Promise.all(n),Promise.all(l),Promise.all(r)]).then(function(c){const h=c[0],d=c[1],f=c[2];return a&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=d),o&&(i.morphAttributes.color=f),i.morphTargetsRelative=!0,i})}function h0(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,a=e.weights.length;t<a;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let a=0,s=t.length;a<s;a++)i.morphTargetDictionary[t[a]]=a}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function d0(i){let e;const t=i.extensions&&i.extensions[ve.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Yo(t.attributes):e=i.indices+":"+Yo(i.attributes)+":"+i.mode,i.targets!==void 0)for(let a=0,s=i.targets.length;a<s;a++)e+=":"+Yo(i.targets[a]);return e}function Yo(i){let e="";const t=Object.keys(i).sort();for(let a=0,s=t.length;a<s;a++)e+=t[a]+":"+i[t[a]]+";";return e}function Pa(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function f0(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const p0=new he;class u0{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new Fh,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let a=!1,s=-1,o=!1,n=-1;if(typeof navigator<"u"){const l=navigator.userAgent;a=/^((?!chrome|android).)*safari/i.test(l)===!0;const r=l.match(/Version\/(\d+)/);s=a&&r?parseInt(r[1],10):-1,o=l.indexOf("Firefox")>-1,n=o?l.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||a&&s<17||o&&n<98?this.textureLoader=new Vr(this.options.manager):this.textureLoader=new qr(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new gi(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const a=this,s=this.json,o=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(n){return n._markDefs&&n._markDefs()}),Promise.all(this._invokeAll(function(n){return n.beforeRoot&&n.beforeRoot()})).then(function(){return Promise.all([a.getDependencies("scene"),a.getDependencies("animation"),a.getDependencies("camera")])}).then(function(n){const l={scene:n[0][s.scene||0],scenes:n[0],animations:n[1],cameras:n[2],asset:s.asset,parser:a,userData:{}};return es(o,l,s),St(l,s),Promise.all(a._invokeAll(function(r){return r.afterRoot&&r.afterRoot(l)})).then(function(){for(const r of l.scenes)r.updateMatrixWorld();e(l)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],a=this.json.meshes||[];for(let s=0,o=t.length;s<o;s++){const n=t[s].joints;for(let l=0,r=n.length;l<r;l++)e[n[l]].isBone=!0}for(let s=0,o=e.length;s<o;s++){const n=e[s];n.mesh!==void 0&&(this._addNodeRef(this.meshCache,n.mesh),n.skin!==void 0&&(a[n.mesh].isSkinnedMesh=!0)),n.camera!==void 0&&this._addNodeRef(this.cameraCache,n.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,a){if(e.refs[t]<=1)return a;const s=a.clone(),o=(n,l)=>{const r=this.associations.get(n);r!=null&&this.associations.set(l,r);for(const[c,h]of n.children.entries())o(h,l.children[c])};return o(a,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let a=0;a<t.length;a++){const s=e(t[a]);if(s)return s}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const a=[];for(let s=0;s<t.length;s++){const o=e(t[s]);o&&a.push(o)}return a}getDependency(e,t){const a=e+":"+t;let s=this.cache.get(a);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(o){return o.loadNode&&o.loadNode(t)});break;case"mesh":s=this._invokeOne(function(o){return o.loadMesh&&o.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(o){return o.loadBufferView&&o.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(o){return o.loadMaterial&&o.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(o){return o.loadTexture&&o.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(o){return o.loadAnimation&&o.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(o){return o!=this&&o.getDependency&&o.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(a,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){const a=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(o,n){return a.getDependency(e,n)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],a=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[ve.KHR_BINARY_GLTF].body);const s=this.options;return new Promise(function(o,n){a.load(Bs.resolveURL(t.uri,s.path),o,void 0,function(){n(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(a){const s=t.byteLength||0,o=t.byteOffset||0;return a.slice(o,o+s)})}loadAccessor(e){const t=this,a=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){const n=Wo[s.type],l=Ms[s.componentType],r=s.normalized===!0,c=new l(s.count*n);return Promise.resolve(new jt(c,n,r))}const o=[];return s.bufferView!==void 0?o.push(this.getDependency("bufferView",s.bufferView)):o.push(null),s.sparse!==void 0&&(o.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),o.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(o).then(function(n){const l=n[0],r=Wo[s.type],c=Ms[s.componentType],h=c.BYTES_PER_ELEMENT,d=h*r,f=s.byteOffset||0,p=s.bufferView!==void 0?a.bufferViews[s.bufferView].byteStride:void 0,u=s.normalized===!0;let w,g;if(p&&p!==d){const v=Math.floor(f/p),m="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+v+":"+s.count;let b=t.cache.get(m);b||(w=new c(l,v*p,s.count*p/h),b=new $r(w,p/h),t.cache.add(m,b)),g=new rl(b,r,f%p/h,u)}else l===null?w=new c(s.count*r):w=new c(l,f,s.count*r),g=new jt(w,r,u);if(s.sparse!==void 0){const v=Wo.SCALAR,m=Ms[s.sparse.indices.componentType],b=s.sparse.indices.byteOffset||0,x=s.sparse.values.byteOffset||0,M=new m(n[1],b,s.sparse.count*v),y=new c(n[2],x,s.sparse.count*r);l!==null&&(g=new jt(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let z=0,T=M.length;z<T;z++){const S=M[z];if(g.setX(S,y[z*r]),r>=2&&g.setY(S,y[z*r+1]),r>=3&&g.setZ(S,y[z*r+2]),r>=4&&g.setW(S,y[z*r+3]),r>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=u}return g})}loadTexture(e){const t=this.json,a=this.options,o=t.textures[e].source,n=t.images[o];let l=this.textureLoader;if(n.uri){const r=a.manager.getHandler(n.uri);r!==null&&(l=r)}return this.loadTextureImage(e,o,l)}loadTextureImage(e,t,a){const s=this,o=this.json,n=o.textures[e],l=o.images[t],r=(l.uri||l.bufferView)+":"+n.sampler;if(this.textureCache[r])return this.textureCache[r];const c=this.loadImageSource(t,a).then(function(h){h.flipY=!1,h.name=n.name||l.name||"",h.name===""&&typeof l.uri=="string"&&l.uri.startsWith("data:image/")===!1&&(h.name=l.uri);const f=(o.samplers||{})[n.sampler]||{};return h.magFilter=_n[f.magFilter]||yo,h.minFilter=_n[f.minFilter]||fs,h.wrapS=Cn[f.wrapS]||ko,h.wrapT=Cn[f.wrapT]||ko,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==Lo&&h.minFilter!==yo,s.associations.set(h,{textures:e}),h}).catch(function(){return null});return this.textureCache[r]=c,c}loadImageSource(e,t){const a=this,s=this.json,o=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(d=>d.clone());const n=s.images[e],l=self.URL||self.webkitURL;let r=n.uri||"",c=!1;if(n.bufferView!==void 0)r=a.getDependency("bufferView",n.bufferView).then(function(d){c=!0;const f=new Blob([d],{type:n.mimeType});return r=l.createObjectURL(f),r});else if(n.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const h=Promise.resolve(r).then(function(d){return new Promise(function(f,p){let u=f;t.isImageBitmapLoader===!0&&(u=function(w){const g=new ga(w);g.needsUpdate=!0,f(g)}),t.load(Bs.resolveURL(d,o.path),u,void 0,p)})}).then(function(d){return c===!0&&l.revokeObjectURL(r),St(d,n),d.userData.mimeType=n.mimeType||f0(n.uri),d}).catch(function(d){throw console.error("THREE.GLTFLoader: Couldn't load texture",r),d});return this.sourceCache[e]=h,h}assignTexture(e,t,a,s){const o=this;return this.getDependency("texture",a.index).then(function(n){if(!n)return null;if(a.texCoord!==void 0&&a.texCoord>0&&(n=n.clone(),n.channel=a.texCoord),o.extensions[ve.KHR_TEXTURE_TRANSFORM]){const l=a.extensions!==void 0?a.extensions[ve.KHR_TEXTURE_TRANSFORM]:void 0;if(l){const r=o.associations.get(n);n=o.extensions[ve.KHR_TEXTURE_TRANSFORM].extendTexture(n,l),o.associations.set(n,r)}}return s!==void 0&&(n.colorSpace=s),e[t]=n,n})}assignFinalMaterial(e){const t=e.geometry;let a=e.material;const s=t.attributes.tangent===void 0,o=t.attributes.color!==void 0,n=t.attributes.normal===void 0;if(e.isPoints){const l="PointsMaterial:"+a.uuid;let r=this.cache.get(l);r||(r=new Xr,Vo.prototype.copy.call(r,a),r.color.copy(a.color),r.map=a.map,r.sizeAttenuation=!1,this.cache.add(l,r)),a=r}else if(e.isLine){const l="LineBasicMaterial:"+a.uuid;let r=this.cache.get(l);r||(r=new Qr,Vo.prototype.copy.call(r,a),r.color.copy(a.color),r.map=a.map,this.cache.add(l,r)),a=r}if(s||o||n){let l="ClonedMaterial:"+a.uuid+":";s&&(l+="derivative-tangents:"),o&&(l+="vertex-colors:"),n&&(l+="flat-shading:");let r=this.cache.get(l);r||(r=a.clone(),o&&(r.vertexColors=!0),n&&(r.flatShading=!0),s&&(r.normalScale&&(r.normalScale.y*=-1),r.clearcoatNormalScale&&(r.clearcoatNormalScale.y*=-1)),this.cache.add(l,r),this.associations.set(r,this.associations.get(a))),a=r}e.material=a}getMaterialType(){return Ps}loadMaterial(e){const t=this,a=this.json,s=this.extensions,o=a.materials[e];let n;const l={},r=o.extensions||{},c=[];if(r[ve.KHR_MATERIALS_UNLIT]){const d=s[ve.KHR_MATERIALS_UNLIT];n=d.getMaterialType(),c.push(d.extendParams(l,o,t))}else{const d=o.pbrMetallicRoughness||{};if(l.color=new Ge(1,1,1),l.opacity=1,Array.isArray(d.baseColorFactor)){const f=d.baseColorFactor;l.color.setRGB(f[0],f[1],f[2],Ot),l.opacity=f[3]}d.baseColorTexture!==void 0&&c.push(t.assignTexture(l,"map",d.baseColorTexture,ds)),l.metalness=d.metallicFactor!==void 0?d.metallicFactor:1,l.roughness=d.roughnessFactor!==void 0?d.roughnessFactor:1,d.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(l,"metalnessMap",d.metallicRoughnessTexture)),c.push(t.assignTexture(l,"roughnessMap",d.metallicRoughnessTexture))),n=this._invokeOne(function(f){return f.getMaterialType&&f.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(f){return f.extendMaterialParams&&f.extendMaterialParams(e,l)})))}o.doubleSided===!0&&(l.side=Ke);const h=o.alphaMode||Ko.OPAQUE;if(h===Ko.BLEND?(l.transparent=!0,l.depthWrite=!1):(l.transparent=!1,h===Ko.MASK&&(l.alphaTest=o.alphaCutoff!==void 0?o.alphaCutoff:.5)),o.normalTexture!==void 0&&n!==Us&&(c.push(t.assignTexture(l,"normalMap",o.normalTexture)),l.normalScale=new xe(1,1),o.normalTexture.scale!==void 0)){const d=o.normalTexture.scale;l.normalScale.set(d,d)}if(o.occlusionTexture!==void 0&&n!==Us&&(c.push(t.assignTexture(l,"aoMap",o.occlusionTexture)),o.occlusionTexture.strength!==void 0&&(l.aoMapIntensity=o.occlusionTexture.strength)),o.emissiveFactor!==void 0&&n!==Us){const d=o.emissiveFactor;l.emissive=new Ge().setRGB(d[0],d[1],d[2],Ot)}return o.emissiveTexture!==void 0&&n!==Us&&c.push(t.assignTexture(l,"emissiveMap",o.emissiveTexture,ds)),Promise.all(c).then(function(){const d=new n(l);return o.name&&(d.name=o.name),St(d,o),t.associations.set(d,{materials:e}),o.extensions&&es(s,d,o),d})}createUniqueName(e){const t=Zr.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,a=this.extensions,s=this.primitiveCache;function o(l){return a[ve.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(l,t).then(function(r){return jn(r,l,t)})}const n=[];for(let l=0,r=e.length;l<r;l++){const c=e[l],h=d0(c),d=s[h];if(d)n.push(d.promise);else{let f;c.extensions&&c.extensions[ve.KHR_DRACO_MESH_COMPRESSION]?f=o(c):f=jn(new Ve,c,t),s[h]={primitive:c,promise:f},n.push(f)}}return Promise.all(n)}loadMesh(e){const t=this,a=this.json,s=this.extensions,o=a.meshes[e],n=o.primitives,l=[];for(let r=0,c=n.length;r<c;r++){const h=n[r].material===void 0?l0(this.cache):this.getDependency("material",n[r].material);l.push(h)}return l.push(t.loadGeometries(n)),Promise.all(l).then(function(r){const c=r.slice(0,r.length-1),h=r[r.length-1],d=[];for(let p=0,u=h.length;p<u;p++){const w=h[p],g=n[p];let v;const m=c[p];if(g.mode===ht.TRIANGLES||g.mode===ht.TRIANGLE_STRIP||g.mode===ht.TRIANGLE_FAN||g.mode===void 0)v=o.isSkinnedMesh===!0?new Jr(w,m):new Pe(w,m),v.isSkinnedMesh===!0&&v.normalizeSkinWeights(),g.mode===ht.TRIANGLE_STRIP?v.geometry=Ln(v.geometry,mi):g.mode===ht.TRIANGLE_FAN&&(v.geometry=Ln(v.geometry,ua));else if(g.mode===ht.LINES)v=new el(w,m);else if(g.mode===ht.LINE_STRIP)v=new tl(w,m);else if(g.mode===ht.LINE_LOOP)v=new sl(w,m);else if(g.mode===ht.POINTS)v=new Ua(w,m);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(v.geometry.morphAttributes).length>0&&h0(v,o),v.name=t.createUniqueName(o.name||"mesh_"+e),St(v,o),g.extensions&&es(s,v,g),t.assignFinalMaterial(v),d.push(v)}for(let p=0,u=d.length;p<u;p++)t.associations.set(d[p],{meshes:e,primitives:p});if(d.length===1)return o.extensions&&es(s,d[0],o),d[0];const f=new Ft;o.extensions&&es(s,f,o),t.associations.set(f,{meshes:e});for(let p=0,u=d.length;p<u;p++)f.add(d[p]);return f})}loadCamera(e){let t;const a=this.json.cameras[e],s=a[a.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return a.type==="perspective"?t=new _o(J.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):a.type==="orthographic"&&(t=new As(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),a.name&&(t.name=this.createUniqueName(a.name)),St(t,a),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],a=[];for(let s=0,o=t.joints.length;s<o;s++)a.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?a.push(this.getDependency("accessor",t.inverseBindMatrices)):a.push(null),Promise.all(a).then(function(s){const o=s.pop(),n=s,l=[],r=[];for(let c=0,h=n.length;c<h;c++){const d=n[c];if(d){l.push(d);const f=new he;o!==null&&f.fromArray(o.array,c*16),r.push(f)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new ol(l,r)})}loadAnimation(e){const t=this.json,a=this,s=t.animations[e],o=s.name?s.name:"animation_"+e,n=[],l=[],r=[],c=[],h=[];for(let d=0,f=s.channels.length;d<f;d++){const p=s.channels[d],u=s.samplers[p.sampler],w=p.target,g=w.node,v=s.parameters!==void 0?s.parameters[u.input]:u.input,m=s.parameters!==void 0?s.parameters[u.output]:u.output;w.node!==void 0&&(n.push(this.getDependency("node",g)),l.push(this.getDependency("accessor",v)),r.push(this.getDependency("accessor",m)),c.push(u),h.push(w))}return Promise.all([Promise.all(n),Promise.all(l),Promise.all(r),Promise.all(c),Promise.all(h)]).then(function(d){const f=d[0],p=d[1],u=d[2],w=d[3],g=d[4],v=[];for(let b=0,x=f.length;b<x;b++){const M=f[b],y=p[b],z=u[b],T=w[b],S=g[b];if(M===void 0)continue;M.updateMatrix&&M.updateMatrix();const k=a._createAnimationTracks(M,y,z,T,S);if(k)for(let E=0;E<k.length;E++)v.push(k[E])}const m=new al(o,void 0,v);return St(m,s),m})}createNodeMesh(e){const t=this.json,a=this,s=t.nodes[e];return s.mesh===void 0?null:a.getDependency("mesh",s.mesh).then(function(o){const n=a._getNodeRef(a.meshCache,s.mesh,o);return s.weights!==void 0&&n.traverse(function(l){if(l.isMesh)for(let r=0,c=s.weights.length;r<c;r++)l.morphTargetInfluences[r]=s.weights[r]}),n})}loadNode(e){const t=this.json,a=this,s=t.nodes[e],o=a._loadNodeShallow(e),n=[],l=s.children||[];for(let c=0,h=l.length;c<h;c++)n.push(a.getDependency("node",l[c]));const r=s.skin===void 0?Promise.resolve(null):a.getDependency("skin",s.skin);return Promise.all([o,Promise.all(n),r]).then(function(c){const h=c[0],d=c[1],f=c[2];f!==null&&h.traverse(function(p){p.isSkinnedMesh&&p.bind(f,p0)});for(let p=0,u=d.length;p<u;p++)h.add(d[p]);return h})}_loadNodeShallow(e){const t=this.json,a=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const o=t.nodes[e],n=o.name?s.createUniqueName(o.name):"",l=[],r=s._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return r&&l.push(r),o.camera!==void 0&&l.push(s.getDependency("camera",o.camera).then(function(c){return s._getNodeRef(s.cameraCache,o.camera,c)})),s._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){l.push(c)}),this.nodeCache[e]=Promise.all(l).then(function(c){let h;if(o.isBone===!0?h=new nl:c.length>1?h=new Ft:c.length===1?h=c[0]:h=new qa,h!==c[0])for(let d=0,f=c.length;d<f;d++)h.add(c[d]);if(o.name&&(h.userData.name=o.name,h.name=n),St(h,o),o.extensions&&es(a,h,o),o.matrix!==void 0){const d=new he;d.fromArray(o.matrix),h.applyMatrix4(d)}else o.translation!==void 0&&h.position.fromArray(o.translation),o.rotation!==void 0&&h.quaternion.fromArray(o.rotation),o.scale!==void 0&&h.scale.fromArray(o.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(o.mesh!==void 0&&s.meshCache.refs[o.mesh]>1){const d=s.associations.get(h);s.associations.set(h,{...d})}return s.associations.get(h).nodes=e,h}),this.nodeCache[e]}loadScene(e){const t=this.extensions,a=this.json.scenes[e],s=this,o=new Ft;a.name&&(o.name=s.createUniqueName(a.name)),St(o,a),a.extensions&&es(t,o,a);const n=a.nodes||[],l=[];for(let r=0,c=n.length;r<c;r++)l.push(s.getDependency("node",n[r]));return Promise.all(l).then(function(r){for(let h=0,d=r.length;h<d;h++)o.add(r[h]);const c=h=>{const d=new Map;for(const[f,p]of s.associations)(f instanceof Vo||f instanceof ga)&&d.set(f,p);return h.traverse(f=>{const p=s.associations.get(f);p!=null&&d.set(f,p)}),d};return s.associations=c(o),o})}_createAnimationTracks(e,t,a,s,o){const n=[],l=e.name?e.name:e.uuid,r=[];Ut[o.path]===Ut.weights?e.traverse(function(f){f.morphTargetInfluences&&r.push(f.name?f.name:f.uuid)}):r.push(l);let c;switch(Ut[o.path]){case Ut.weights:c=pn;break;case Ut.rotation:c=un;break;case Ut.translation:case Ut.scale:c=fn;break;default:switch(a.itemSize){case 1:c=pn;break;case 2:case 3:default:c=fn;break}break}const h=s.interpolation!==void 0?r0[s.interpolation]:vi,d=this._getArrayFromAccessor(a);for(let f=0,p=r.length;f<p;f++){const u=new c(r[f]+"."+Ut[o.path],t.array,d,h);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(u),n.push(u)}return n}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const a=Pa(t.constructor),s=new Float32Array(t.length);for(let o=0,n=t.length;o<n;o++)s[o]=t[o]*a;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(a){const s=this instanceof un?i0:tr;return new s(this.times,this.values,this.getValueSize()/3,a)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function m0(i,e,t){const a=e.attributes,s=new It;if(a.POSITION!==void 0){const l=t.json.accessors[a.POSITION],r=l.min,c=l.max;if(r!==void 0&&c!==void 0){if(s.set(new F(r[0],r[1],r[2]),new F(c[0],c[1],c[2])),l.normalized){const h=Pa(Ms[l.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const o=e.targets;if(o!==void 0){const l=new F,r=new F;for(let c=0,h=o.length;c<h;c++){const d=o[c];if(d.POSITION!==void 0){const f=t.json.accessors[d.POSITION],p=f.min,u=f.max;if(p!==void 0&&u!==void 0){if(r.setX(Math.max(Math.abs(p[0]),Math.abs(u[0]))),r.setY(Math.max(Math.abs(p[1]),Math.abs(u[1]))),r.setZ(Math.max(Math.abs(p[2]),Math.abs(u[2]))),f.normalized){const w=Pa(Ms[f.componentType]);r.multiplyScalar(w)}l.max(r)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(l)}i.boundingBox=s;const n=new Et;s.getCenter(n.center),n.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=n}function jn(i,e,t){const a=e.attributes,s=[];function o(n,l){return t.getDependency("accessor",n).then(function(r){i.setAttribute(l,r)})}for(const n in a){const l=Ea[n]||n.toLowerCase();l in i.attributes||s.push(o(a[n],l))}if(e.indices!==void 0&&!i.index){const n=t.getDependency("accessor",e.indices).then(function(l){i.setIndex(l)});s.push(n)}return mn.workingColorSpace!==Ot&&"COLOR_0"in a&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${mn.workingColorSpace}" not supported.`),St(i,e),m0(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?c0(i,e.targets,t):i})}var g0=(function(){var i="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:q:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq;w8Wqdbk;esezu8Jjjjjbcj;eb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Radz1jjjbhwcj;abad9Uc;WFbGgocjdaocjd6EhDaicefhocbhqdnindndndnaeaq9nmbaDaeaq9RaqaDfae6Egkcsfglcl4cifcd4hxalc9WGgmTmecbhPawcjdfhsaohzinaraz9Rax6mvarazaxfgo9RcK6mvczhlcbhHinalgic9WfgOawcj;cbffhldndndndndnazaOco4fRbbaHcoG4ciGPlbedibkal9cb83ibalcwf9cb83ibxikalaoRblaoRbbgOco4gAaAciSgAE86bbawcj;cbfaifglcGfaoclfaAfgARbbaOcl4ciGgCaCciSgCE86bbalcVfaAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc7faAaCfgARbbaOciGgOaOciSgOE86bbalctfaAaOfgARbbaoRbegOco4gCaCciSgCE86bbalc91faAaCfgARbbaOcl4ciGgCaCciSgCE86bbalc4faAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc93faAaCfgARbbaOciGgOaOciSgOE86bbalc94faAaOfgARbbaoRbdgOco4gCaCciSgCE86bbalc95faAaCfgARbbaOcl4ciGgCaCciSgCE86bbalc96faAaCfgARbbaOcd4ciGgCaCciSgCE86bbalc97faAaCfgARbbaOciGgOaOciSgOE86bbalc98faAaOfgORbbaoRbigoco4gAaAciSgAE86bbalc99faOaAfgORbbaocl4ciGgAaAciSgAE86bbalc9:faOaAfgORbbaocd4ciGgAaAciSgAE86bbalcufaOaAfglRbbaociGgoaociSgoE86bbalaofhoxdkalaoRbwaoRbbgOcl4gAaAcsSgAE86bbawcj;cbfaifglcGfaocwfaAfgARbbaOcsGgOaOcsSgOE86bbalcVfaAaOfgORbbaoRbegAcl4gCaCcsSgCE86bbalc7faOaCfgORbbaAcsGgAaAcsSgAE86bbalctfaOaAfgORbbaoRbdgAcl4gCaCcsSgCE86bbalc91faOaCfgORbbaAcsGgAaAcsSgAE86bbalc4faOaAfgORbbaoRbigAcl4gCaCcsSgCE86bbalc93faOaCfgORbbaAcsGgAaAcsSgAE86bbalc94faOaAfgORbbaoRblgAcl4gCaCcsSgCE86bbalc95faOaCfgORbbaAcsGgAaAcsSgAE86bbalc96faOaAfgORbbaoRbvgAcl4gCaCcsSgCE86bbalc97faOaCfgORbbaAcsGgAaAcsSgAE86bbalc98faOaAfgORbbaoRbogAcl4gCaCcsSgCE86bbalc99faOaCfgORbbaAcsGgAaAcsSgAE86bbalc9:faOaAfgORbbaoRbrgocl4gAaAcsSgAE86bbalcufaOaAfglRbbaocsGgoaocsSgoE86bbalaofhoxekalao8Pbb83bbalcwfaocwf8Pbb83bbaoczfhokdnaiam9pmbaHcdfhHaiczfhlarao9RcL0mekkaiam6mvaoTmvdnakTmbawaPfRbbhHawcj;cbfhlashiakhOinaialRbbgzce4cbazceG9R7aHfgH86bbaiadfhialcefhlaOcufgOmbkkascefhsaohzaPcefgPad9hmbxikkcbc99arao9Radcaadca0ESEhoxlkaoaxad2fhCdnakmbadhlinaoTmlarao9Rax6mlaoaxfhoalcufglmbkaChoxekcbhmawcjdfhAinarao9Rax6miawamfRbbhHawcj;cbfhlaAhiakhOinaialRbbgzce4cbazceG9R7aHfgH86bbaiadfhialcefhlaOcufgOmbkaAcefhAaoaxfhoamcefgmad9hmbkaChokabaqad2fawcjdfakad2z1jjjb8Aawawcjdfakcufad2fadz1jjjb8Aakaqfhqaombkc9:hoxekc9:hokavcj;ebf8Kjjjjbaok;cseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhDaicefgqarfhidnaeTmbcmcsawceSEhkcbhxcbhmcbhPcbhwcbhlindnaiaD9nmbc9:hoxikdndnaqRbbgoc;Ve0mbavc;abfalaocu7gscl4fcsGcitfgzydlhrazydbhzdnaocsGgHak9pmbavawasfcsGcdtfydbaxaHEhoaHThsdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkaxasfhxcdhHavawcdtfaoBdbawasfhwcehsalhOxdkdndnaHcsSmbaHc987aHamffcefhoxekaicefhoai8SbbgHcFeGhsdndnaHcu9mmbaohixekaicvfhiascFbGhscrhHdninao8SbbgOcFbGaHtasVhsaOcu9kmeaocefhoaHcrfgHc8J9hmbxdkkaocefhikasce4cbasceG9R7amfhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhHavawcdtfaoBdbcehsawcefhwalhOaohmxekdnaocpe0mbaxcefgHavawaDaocsGfRbbgocl49RcsGcdtfydbaocz6gzEhravawao9RcsGcdtfydbaHazfgAaocsGgHEhoaHThCdndnadcd9hmbabaPcetfgHax87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHaxBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfaxBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgOaxBdlaOarBdbavawazfgwcsGcdtfaoBdbalcefcsGhOawaCfhwaxhzaAaCfhxxekaxcbaiRbbgOEgzaoc;:eSgHfhraOcsGhCaOcl4hAdndnaOcs0mbarcefhoxekarhoavawaA9RcsGcdtfydbhrkdndnaCmbaocefhxxekaohxavawaO9RcsGcdtfydbhokdndnaHTmbaicefhHxekaicdfhHai8SbegscFeGhzdnascu9kmbaicofhXazcFbGhzcrhidninaH8SbbgscFbGaitazVhzascu9kmeaHcefhHaicrfgic8J9hmbkaXhHxekaHcefhHkazce4cbazceG9R7amfgmhzkdndnaAcsSmbaHhsxekaHcefhsaH8SbbgicFeGhrdnaicu9kmbaHcvfhXarcFbGhrcrhidninas8SbbgHcFbGaitarVhraHcu9kmeascefhsaicrfgic8J9hmbkaXhsxekascefhskarce4cbarceG9R7amfgmhrkdndnaCcsSmbashixekascefhias8SbbgocFeGhHdnaocu9kmbascvfhXaHcFbGhHcrhodninai8SbbgscFbGaotaHVhHascu9kmeaicefhiaocrfgoc8J9hmbkaXhixekaicefhikaHce4cbaHceG9R7amfgmhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfazBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgXazBdlaXarBdbavawaOcz6aAcsSVfgwcsGcdtfaoBdbawaCTaCcsSVfhwalcefcsGhOkaqcefhqavc;abfaOcitfgOarBdlaOaoBdbavc;abfalasfcsGcitfgraoBdlarazBdbawcsGhwalaHfcsGhlaPcifgPae6mbkkcbc99aiaDSEhokavc;aef8Kjjjjbaok:flevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkkkebcjwklzNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq:p9sqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:N8JlHud97euo978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Rad;8qbbcj;abad9UhlaicefhodnaeTmbadTmbalc;WFbGglcjdalcjd6EhwcbhDinawaeaD9RaDawfae6Egqcsfglc9WGgkci2hxakcethmalcl4cifcd4hPabaDad2fhsakc;ab6hzcbhHincbhOaohAdndninaraA9RaP6meavcj;cbfaOak2fhCaAaPfhocbhidnazmbarao9Rc;Gb6mbcbhlinaCalfhidndndndndnaAalco4fRbbgXciGPlbedibkaipxbbbbbbbbbbbbbbbbpklbxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklbaoczfhokdndndndndnaXcd4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklzxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklzaoczfhokdndndndndnaXcl4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklaxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaiaopbbbpklaaoczfhokdndndndndnaXco4Plbedibkaipxbbbbbbbbbbbbbbbbpkl8WxikaiaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WaoclfaYpQbfaXc:q:yjjbfRbbfhoxdkaiaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WaocwfaYpQbfaXc:q:yjjbfRbbfhoxekaiaopbbbpkl8Waoczfhokalc;abfhialcjefak0meaihlarao9Rc;Fb0mbkkdnaiak9pmbaici4hlinarao9RcK6miaCaifhXdndndndndnaAaico4fRbbalcoG4ciGPlbedibkaXpxbbbbbbbbbbbbbbbbpkbbxikaXaopbblaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkbbaoclfaYpQbfaKc:q:yjjbfRbbfhoxdkaXaopbbwaopbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkbbaocwfaYpQbfaKc:q:yjjbfRbbfhoxekaXaopbbbpkbbaoczfhokalcdfhlaiczfgiak6mbkkaoTmeaohAaOcefgOclSmdxbkkc9:hoxlkdnakTmbavcjdfaHfhiavaHfpbdbhYcbhXinaiavcj;cbfaXfglpblbgLcep9TaLpxeeeeeeeeeeeeeeeegQp9op9Hp9rgLalakfpblbg8Acep9Ta8AaQp9op9Hp9rg8ApmbzeHdOiAlCvXoQrLgEalamfpblbg3cep9Ta3aQp9op9Hp9rg3alaxfpblbg5cep9Ta5aQp9op9Hp9rg5pmbzeHdOiAlCvXoQrLg8EpmbezHdiOAlvCXorQLgQaQpmbedibedibedibediaYp9UgYp9AdbbaiadfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaEa8EpmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaLa8ApmwKDYq8AkEx3m5P8Es8FgLa3a5pmwKDYq8AkEx3m5P8Es8Fg8ApmbezHdiOAlvCXorQLgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfglaYaLa8ApmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaladfglaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaladfglaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaladfglaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaladfhiaXczfgXak6mbkkaHclfgHad6mbkasavcjdfaqad2;8qbbavavcjdfaqcufad2fad;8qbbaqaDfgDae6mbkkcbc99arao9Radcaadca0ESEhokavcj;kbf8Kjjjjbaokwbz:bjjjbk::seHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgwce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhDaicefgqarfhidnaeTmbcmcsawceSEhkcbhxcbhmcbhPcbhwcbhlindnaiaD9nmbc9:hoxikdndnaqRbbgoc;Ve0mbavc;abfalaocu7gscl4fcsGcitfgzydlhrazydbhzdnaocsGgHak9pmbavawasfcsGcdtfydbaxaHEhoaHThsdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkaxasfhxcdhHavawcdtfaoBdbawasfhwcehsalhOxdkdndnaHcsSmbaHc987aHamffcefhoxekaicefhoai8SbbgHcFeGhsdndnaHcu9mmbaohixekaicvfhiascFbGhscrhHdninao8SbbgOcFbGaHtasVhsaOcu9kmeaocefhoaHcrfgHc8J9hmbxdkkaocefhikasce4cbasceG9R7amfhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhHavawcdtfaoBdbcehsawcefhwalhOaohmxekdnaocpe0mbaxcefgHavawaDaocsGfRbbgocl49RcsGcdtfydbaocz6gzEhravawao9RcsGcdtfydbaHazfgAaocsGgHEhoaHThCdndnadcd9hmbabaPcetfgHax87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHaxBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfaxBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgOaxBdlaOarBdbavawazfgwcsGcdtfaoBdbalcefcsGhOawaCfhwaxhzaAaCfhxxekaxcbaiRbbgOEgzaoc;:eSgHfhraOcsGhCaOcl4hAdndnaOcs0mbarcefhoxekarhoavawaA9RcsGcdtfydbhrkdndnaCmbaocefhxxekaohxavawaO9RcsGcdtfydbhokdndnaHTmbaicefhHxekaicdfhHai8SbegscFeGhzdnascu9kmbaicofhXazcFbGhzcrhidninaH8SbbgscFbGaitazVhzascu9kmeaHcefhHaicrfgic8J9hmbkaXhHxekaHcefhHkazce4cbazceG9R7amfgmhzkdndnaAcsSmbaHhsxekaHcefhsaH8SbbgicFeGhrdnaicu9kmbaHcvfhXarcFbGhrcrhidninas8SbbgHcFbGaitarVhraHcu9kmeascefhsaicrfgic8J9hmbkaXhsxekascefhskarce4cbarceG9R7amfgmhrkdndnaCcsSmbashixekascefhias8SbbgocFeGhHdnaocu9kmbascvfhXaHcFbGhHcrhodninai8SbbgscFbGaotaHVhHascu9kmeaicefhiaocrfgoc8J9hmbkaXhixekaicefhikaHce4cbaHceG9R7amfgmhokdndnadcd9hmbabaPcetfgHaz87ebaHclfao87ebaHcdfar87ebxekabaPcdtfgHazBdbaHcwfaoBdbaHclfarBdbkcdhsavawcdtfazBdbavawcefgwcsGcdtfarBdbcihHavc;abfalcitfgXazBdlaXarBdbavawaOcz6aAcsSVfgwcsGcdtfaoBdbawaCTaCcsSVfhwalcefcsGhOkaqcefhqavc;abfaOcitfgOarBdlaOaoBdbavc;abfalasfcsGcitfgraoBdlarazBdbawcsGhwalaHfcsGhlaPcifgPae6mbkkcbc99aiaDSEhokavc;aef8Kjjjjbaok:flevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaic8Etc8F91aicd47avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:wPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiaeciGgvcitgdfcbcaad9R;8kbaiabalcitfglad;8qbbdnavTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkalaiad;8qbbkk;4wllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiaeciGgvcitgofcbcaao9R;8kbaiabalcitfgwao;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkawaiao;8qbbkk:Pddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaialciGgecdtgdVcbc;abad9R;8kbaiabavcdtfgvad;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkavaiad;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",t=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),a=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s=WebAssembly.validate(t)?l(e):l(i),o,n=WebAssembly.instantiate(s,{}).then(function(v){o=v.instance,o.exports.__wasm_call_ctors()});function l(v){for(var m=new Uint8Array(v.length),b=0;b<v.length;++b){var x=v.charCodeAt(b);m[b]=x>96?x-97:x>64?x-39:x+4}for(var M=0,b=0;b<v.length;++b)m[M++]=m[b]<60?a[m[b]]:(m[b]-60)*64+m[++b];return m.buffer.slice(0,M)}function r(v,m,b,x,M,y,z){var T=v.exports.sbrk,S=x+3&-4,k=T(S*M),E=T(y.length),L=new Uint8Array(v.exports.memory.buffer);L.set(y,E);var A=m(k,x,M,E,y.length);if(A==0&&z&&z(k,S,M),b.set(L.subarray(k,k+x*M)),T(k-T(0)),A!=0)throw new Error("Malformed buffer data: "+A)}var c={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},h={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},d=[],f=0;function p(v){var m={object:new Worker(v),pending:0,requests:{}};return m.object.onmessage=function(b){var x=b.data;m.pending-=x.count,m.requests[x.id][x.action](x.value),delete m.requests[x.id]},m}function u(v){for(var m="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(s)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+r.toString()+g.toString(),b=new Blob([m],{type:"text/javascript"}),x=URL.createObjectURL(b),M=d.length;M<v;++M)d[M]=p(x);for(var M=v;M<d.length;++M)d[M].object.postMessage({});d.length=v,URL.revokeObjectURL(x)}function w(v,m,b,x,M){for(var y=d[0],z=1;z<d.length;++z)d[z].pending<y.pending&&(y=d[z]);return new Promise(function(T,S){var k=new Uint8Array(b),E=++f;y.pending+=v,y.requests[E]={resolve:T,reject:S},y.object.postMessage({id:E,count:v,size:m,source:k,mode:x,filter:M},[k.buffer])})}function g(v){var m=v.data;if(!m.id)return self.close();self.ready.then(function(b){try{var x=new Uint8Array(m.count*m.size);r(b,b.exports[m.mode],x,m.count,m.size,m.source,b.exports[m.filter]),self.postMessage({id:m.id,count:m.count,action:"resolve",value:x},[x.buffer])}catch(M){self.postMessage({id:m.id,count:m.count,action:"reject",value:M})}})}return{ready:n,supported:!0,useWorkers:function(v){u(v)},decodeVertexBuffer:function(v,m,b,x,M){r(o,o.exports.meshopt_decodeVertexBuffer,v,m,b,x,o.exports[c[M]])},decodeIndexBuffer:function(v,m,b,x){r(o,o.exports.meshopt_decodeIndexBuffer,v,m,b,x)},decodeIndexSequence:function(v,m,b,x){r(o,o.exports.meshopt_decodeIndexSequence,v,m,b,x)},decodeGltfBuffer:function(v,m,b,x,M,y){r(o,o.exports[h[M]],v,m,b,x,o.exports[c[y]])},decodeGltfBufferAsync:function(v,m,b,x,M){return d.length>0?w(v,m,b,h[x],c[M]):n.then(function(){var y=new Uint8Array(v*m);return r(o,o.exports[h[x]],y,v,m,b,o.exports[c[M]]),y})}}})();function sr(i){const e=i-375;return .64*e+20*Math.sin(e/76)+6.7*Math.sin(e/23)}function or(i){const e=i-375;return Math.sqrt(1+(.64+20/76*Math.cos(e/76)+6.7/23*Math.cos(e/23))**2)}function Ts(i,e){return(e-sr(i))/or(i)}function ar(i,e){return .52+.24*Math.sin(i*.334+e*.71)+.122*Math.cos(i*.615-e)+.101*Math.sin(.085*i)+.056*Math.sin(2.7*i+e*4)}const Ao=.941;function nr(i,e){const t=.052*Math.sin(i*.72)+.017*Math.sin(i*1.63)+.021*Math.cos(.154*i);return Math.abs(Math.abs(e+t)-Ao)}function ir(i,e){const t=Math.abs(e),a=J.smoothstep(i,390,430)*(1-J.smoothstep(i,1320,1490)),s=ar(i,e),o=nr(i,e),n=1-J.smoothstep(o,.104,.334),l=1-J.smoothstep(Math.abs(o-.294),.03,.189),r=1-J.smoothstep(t,1.47,2.59),c=.011*Math.sin(i*10.11+e*14.7)*Math.cos(e*11.2-i*2.44)+.009*Math.cos(i*1.9-e*8.12)+.008*Math.sin(i*4.22+e*3.11);return a*r*(.091+.012*Math.cos(i*.917)+.012*l+c*.74)*(1-(.56+.347*s)*n)}const ao=18,Gt=52,Ls=96;class v0{constructor(e,t){this.ground=e,this.soil=t,this.group.name="Pelennor · rutted track"}group=new Ft;cache=new Map;center=-1;update(e,t,a=!1){if(this.group.visible=t!=="low"&&e.x>312&&e.x<1564&&Math.abs(Ts(e.x,e.z))<79,!this.group.visible)return;const s=Math.floor(e.x/ao);if(this.center===s)return;this.center=a?-1:s;const o=Math.max(21,s-5),n=Math.min(82,s+5);for(const[l,r]of this.cache)l>=o&&l<=n||(r.geometry.dispose(),this.group.remove(r),this.cache.delete(l));for(let l=o;l<=n;l++){if(this.cache.has(l))continue;const r=this.build(l);if(r&&(this.group.add(r),this.cache.set(l,r),a))break}}gravel(e,t,a){if(!this.group.visible||Math.abs(Ts(e,t))>25)return;const s=Math.floor((e-23)/ao),o=Math.floor((e+23)/ao),n=Gt+1;for(let l=s;l<=o;l++){const r=this.cache.get(l)?.geometry.getAttribute("position");if(r)for(let c=0;c<Ls;c++){const h=r.getX(c*n),d=r.getZ(c*n+Gt/2),f=(h-e)**2+(d-t)**2;if(f>625)continue;const p=.5+.24*Math.sin(h*1.5)+.25*Math.cos(.84*h);let u=Math.imul(l*Ls+c,1453913723);const w=()=>((u=Math.imul(u,1664525)+1013904223|0)>>>0)/4294967296;for(let g=5;g<Gt-5;g++){const v=c*n+g,m=w(),b=w(),x=w(),M=w(),y=w(),z=w(),T=(g+b-Gt/2)*.1,S=nr(h,T),k=1-J.smoothstep(Math.abs(S-.324),.105,.391),E=(.028+k*(.63+.25*p))*(1-J.smoothstep(f,81,529));if(x>E)continue;const L=v+(m>b?n:1),A=v+n+1,_=1-Math.max(m,b),R=Math.abs(m-b),C=Math.min(m,b),G=_*r.getX(v)+R*r.getX(L)+C*r.getX(A),K=_*r.getY(v)+R*r.getY(L)+C*r.getY(A),X=_*r.getZ(v)+R*r.getZ(L)+C*r.getZ(A),V=(.007+.023*y**3)*(.67+.49*k);a(G,K,X,V,V*(.54+.52*x),M*Math.PI*2,.24+.57*z,.96+3.96*z*z)}}}}build(e){const t=[],a=[],s=[];for(let l=0;l<=Ls;l++){const r=(e*Ls+l)*ao/Ls,c=sr(r),h=or(r);for(let d=0;d<=Gt;d++){const f=(d-Gt*.5)*.1,p=c+f*h,u=this.ground.elevation(r,p);if(!Number.isFinite(u))return;const w=ir(r,f),g=.881+.091*Math.sin(r*2.07+f*.7)*Math.cos(2.33*f-r*.42)+Math.min(.1,w);if(t.push(r,u+w-.005,p),a.push(g,g,g,1),l===0||d===0)continue;const v=l*(Gt+1)+d,m=v-Gt-1;s.push(m-1,m,v,v,v-1,m-1)}}const o=new Ve;o.setAttribute("position",new me(t,3)),o.setAttribute("color",new me(a,4)),o.setIndex(s),o.computeVertexNormals(),o.computeBoundingSphere();const n=new Pe(o,this.soil);return n.receiveShadow=!0,n.layers.enable(1),n.layers.enable(2),n}dispose(){for(const e of this.cache.values())e.geometry.dispose();this.cache.clear(),this.group.clear()}}const b0=`// The generated oak carries the long fibres and color. Resolve the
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
`,w0=`// Dark worked iron. The high frequency scale and shallow pits follow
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
`,x0=`// A thin, rough, dielectric oxide over conductive sheet copper.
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
`,y0=`// Orthogonal projections keep the long, rain-washed joints vertical on
// curved facades. The correlation length of deposits is different from
// the block courses and the fine relief of the chisel.
vec3 faceNormal=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
vec3 n=abs(faceNormal);
float down=smoothstep(.05,.75,1.-n.y);
vec2 along=worldPoint.xz;
vec2 sheet=vec2(.066,.043);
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
float runoff=texture2D(weatherMap,vec2(azimuth*.159,worldPoint.y*.035)).g;
float cut=texture2D(weatherMap,vec2(dot(along,vec2(.64,.57))-.005*worldPoint.y,
                                      worldPoint.y*.049)*.27).g;
float stain=1.-smoothstep(.151,.304,streaks*.36+runoff*.23+front*.14+cut*.12+patchTone*.15);
// Read the lip above this surface, clear of the wall's own projection.
// Cornices and projecting upper floors leave a broken tide mark.
float drip=0.;
if(skyPhase>=0.&&max(abs(worldPoint.x),abs(worldPoint.z))<354.&&down>.05){
  vec2 st=(along+.38*faceNormal.xz)*vec2(1.,-1.)/768.+.5;
  float lip=399.-shadowRange(texture2D(roofDepth,st).r)*480.-worldPoint.y;
  drip=smoothstep(.034,.32,lip)*(1.-smoothstep(.36,1.06+2.01*stain,lip));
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
float wetLine=.078+.211*stain+.387*patchTone;
float foot=(1.-smoothstep(.02,wetLine,ground))*overlap;
float damp=(1.-smoothstep(.054,.27+1.79*wetLine,ground))*overlap;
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
float tint=smoothstep(.125,.403,streaks*.25+patchTone*.29+front*.46);
float smallRun=texture2D(weatherMap,vec2(azimuth*.633+patchTone*.029,worldPoint.y*.107)).b;
float soiled=1.-smoothstep(.122,.313,.55*smallRun+.19*cut+.26*patchTone);
// The deepest deposits follow runoff from a projecting edge, or splash
// back from the pavement. An exposed, well-drained block whitens between
// them. Break the streak where the face dries instead of striping a pier.
float dampCut=damp*(.367+.358*soiled+.161*stain);
float darkLip=drip*(.101+.419*stain+.249*soiled);
float age=down*(.127*stain+.071*soiled+dampCut+darkLip);
float purity=smoothstep(166.,275.,worldPoint.y);
vec3 lime=mix(vec3(.828,.802,.737),vec3(1.106,1.107,1.119),tint);
vec3 deposits=mix(vec3(.28,.306,.264),vec3(.57,.489,.383),smoothstep(.13,.4,front));
// The shoulder receives weather from above. Its porticoes and the
// chamber below the high drum are protected from the vertical wash.
float shoulder=step(worldPoint.x,-256.)*smoothstep(144.,150.,worldPoint.y);
float shelter=stewardsInterior(worldPoint);
age*=1.-.418*shoulder;
vec3 patina=lime*mix(vec3(1.),deposits,clamp(age,0.,1.));
float clean=clamp(.47*purity+carvedTrim+.214*shoulder+shelter,0.,1.);
diffuseColor.rgb*=mix(patina,vec3(1.025,1.034,1.062),clean);
diffuseColor.rgb*=mix(vec3(1.),vec3(.447,.478,.331),foot*down*smoothstep(.07,.94,soiled+.26*stain));
`,k0=`float radius=length(worldPoint.xz);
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
  // Water collects on the road side of the kerb. The raised edge
  // shields the dry market apron from the wheel track and the gutter.
  float gutter=abs(radius-lane.x)-lane.y+.58;
  edgeDirt=(1.-smoothstep(.077,.423+.654*dirt,abs(gutter)))*(1.-smoothstep(.032,.216,gutter));
  edgeDirt*=1.-smoothstep(.17,.35,abs(worldPoint.y-k*35.56));
}
float splash=highCourt*(1.-smoothstep(3.76,5.38,length(worldPoint.xz-vec2(42.,0.))));
float bucket=length(worldPoint.xz-vec2(162.665,121.111));
splash+=(1.-smoothstep(1.32,1.93+.86*dirt,bucket))*(1.-smoothstep(.018,.16,abs(worldPoint.y-71.104)));
float moisture=(1.-highCourt)*smoothstep(.54,.965,dirt+.256*edgeDirt)*(.19+.579*edgeDirt);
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
dampSetts=clamp(dampSetts+.115*track+.267*mud+.176*plinth,0.,1.);
`,Ho=`float hashField(vec2 p) {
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
`,M0=`// The same metre-space projection crosses the stitched terrain meshes,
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
// In metres, the same plane used for the broken beds in the mountain
// survey and for the rock under the Silent Street.
const vec2 dip=vec2(.21,.53);
vec3 wornBed(vec3 p){
  return vec3(p.x,(p.y+dot(p.xz,dip)),p.z)/vec3(7.1,6.9,7.9);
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
  vec4 survey=mix(vec4(.89,.5,.2,1.),texture2D(slopeLight,region),coverage);
  float deposits=clamp((1.-survey.a)*(255./144.),0.,1.);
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
  fold.y+=dot(ground,dip)+variation*31.+veins*3.1;
  fold.xz+=vec2(17.,-13.)*(undulation(vec2(height,ground.y)/114.)-.5);
  vec3 foldX=dFdx(fold),foldY=dFdy(fold);
  vec2 line=vec2(pos.z*.68-pos.x*.72,dot(ground,dip)+height);
  float jointScale=1.-smoothstep(2.,7.,length(fwidth(line)));
  float section=line.y/21.7+.28*(veins-.5)+.46*(variation-.5);
  float courseScale=1.-smoothstep(.069,.36,fwidth(section));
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
    // A hard, freshly broken lip and an oxidised recess below it. Only
    // parts of a bed are exposed at once. Let the narrower band dissolve
    // before it is smaller than a pixel, including across a grazing edge.
    float bedding=fract(section+.103*abut+.038*detail);
    float cut=(smoothstep(.35,.438,bedding)-smoothstep(.451,.572,bedding));
    float ledge=(smoothstep(.488,.53,bedding)-smoothstep(.612,.78,bedding));
    float fresh=courseScale*smoothstep(.21,.635,.413*split+.353*vein+.234*detail);
    rockTone*=1.+fresh*(vec3(.328,.293,.255)*ledge-vec3(.202,.249,.287)*cut);
    rockTone*=mix(vec3(1.),vec3(1.191,1.138,1.093),
                  smoothstep(.124,.453,crown+.157*max(n.y,0.))*(1.-damp));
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
    // Shelves interrupt a rockfall. The toes of the deposits below
    // the cliffs reach further down than the bare rock mask does.
    float fan=smoothstep(.018,.421,deposits*(.72+1.12*gravel.g+.36*split));
    fan*=smoothstep(.27,.76,n.y)*(1.-.65*woodland);
    vec3 chipsOnSlope=(vec3(.086,.098,.103)+drift*1.17)*(.911+.67*rubble);
    chipsOnSlope*=mix(vec3(1.04,1.,.926),vec3(.577,.629,.703),damp);
    rockTone=mix(rockTone,chipsOnSlope,fan);
    base=mix(base,chipsOnSlope,fan);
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
    delta=mix(delta,vec3(flint.x,0.,flint.y)+vec3(loose.x,0.,loose.y)*.64,fan);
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
`,{crossing:Fn,span:Ze}=No.anduin,[on,an]=Ze.runs.map((i,e)=>(e?1:-1)*(Ze.end-i*Ze.pitch)),rr=(an-on)/Ze.lost,gt=i=>i.toFixed(6);[...Array.from({length:Ze.runs[0]},(i,e)=>(e+1)*Ze.pitch-Ze.end),...Array.from({length:Ze.lost-1},(i,e)=>on+(e+1)*rr),...Array.from({length:Ze.runs[1]},(i,e)=>an+e*Ze.pitch)];const T0=`
const vec2 bridgeCentre=vec2(${gt(Fn)},${gt(to(Fn))});
// Return distance across the pier, longitudinal extent and nose radius.
vec3 abutment(vec2 p){
  const float west=${gt(on)},east=${gt(an)},gap=${gt(rr)},pitch=${gt(Ze.pitch)};
  float x=p.x;
  if(x>west&&x<east){
    x=west+gap*floor((x-west)/gap+.5);
  }else{
    float end=x<=west?west:east;
    x=end+pitch*floor((x-end)/pitch+.5);
  }
  float r=${gt(Ze.noseRadius)};
  float z=${gt(Ze.halfBody)};
  // Some cutwaters were widened to carry roadside buildings.
  float bank=sign(x);
  float side=sign(p.y);
  float bay=floor((${gt(Ze.end)}-abs(x))/pitch-.5);
  ${Ze.bases.map((i,e)=>`if(bay==${gt(i)}&&mod(bank+side+${gt(2*e)},6.)!=0.){r=4.84;z=11.06;}`).join(`
  `)}
  return vec3(p.x-x,z,r);
}
`,S0=`// Analytic capillary and gravity waves in metres. Band-limit each slope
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
`;function z0(i){const e=i.geometry,t=e.userData.drawCells,a=e.index;if(!Array.isArray(t)||t.length<2||!a||i instanceof Le||e.groups.length||Array.isArray(i.material)||t.at(-1)!==a.count||!t.every((l,r)=>Number.isInteger(l)&&!(l%3)&&l>(r?t[r-1]:0)))return;const s=new F,o=e.getAttribute("position");let n=0;for(const l of t){const r=new Ve;for(const d of Object.keys(e.attributes))r.setAttribute(d,e.getAttribute(d));const c=a.array.subarray(n,l);r.setIndex(new jt(c,1));const h=new It;for(let d=0;d<c.length;d++)h.expandByPoint(s.fromBufferAttribute(o,c[d]));if(r.boundingBox=h,r.boundingSphere=h.getBoundingSphere(new Et),n===0)i.geometry=r;else{const d=new Pe(r,i.material);d.name=i.name+" · "+n,d.layers.mask=i.layers.mask,d.renderOrder=i.renderOrder,d.castShadow=i.castShadow,d.receiveShadow=i.receiveShadow,i.add(d)}n=l}}const A0=17,E0=4096,P0=32,D0=205,L0=24500,R0={thresholds:128,views:128,roughness:32},_0={columns:A0,rows:E0,bearings:P0,halfSpan:D0,range:L0,facet:R0},{columns:uo,rows:no,bearings:mo,halfSpan:C0,range:j0,facet:vs}=_0,Nn=uo*mo+vs.thresholds,[,,Xo,On]=No.bounds,lr=`
uniform sampler2D riverLight;
vec3 obstruction(vec3 point,vec2 bearing,float side){
  float i=clamp(.5+.5*side/${C0}.,0.,1.)*${uo-1}.+.5;
  float t=clamp((point.z-(${Xo}.))/${On-Xo}.,.5/${no}.,1.-.5/${no}.);
  float angle=(.5+atan(bearing.y,bearing.x)*.159154943)*${mo}.;
  vec2 a=mod(floor(angle)+vec2(0.,1.),${mo}.);
  vec2 u=(a*${uo}.+i)/${Nn}.;
  vec3 r=textureLod(riverLight,vec2(u.x,t),0.).rgb;
  vec3 s=textureLod(riverLight,vec2(u.y,t),0.).rgb;
  vec3 bank=mix(r*r,s*s,fract(angle))*vec3(1.,1.,${j0}.);
  float edge=max(${Xo}.-point.z,point.z-${On}.);
  return mix(bank,vec3(.018,.046,7736.),smoothstep(84.,2640.,edge));
}
// Remaining energy, its first vertical moment and the complete Fresnel
// response. Nearest samples in the atlas are square-root encoded.
vec3 aboveBank(float slope,float view,float state){
  float offset=max(0.,slope);
  float angle=offset*inversesqrt(1.+offset*offset);
  float s=sqrt(angle)*${vs.thresholds-1}.+${uo*mo}.+.5;
  float t=sqrt(clamp(view,0.,1.))*${vs.views-1}.+.5;
  float q=clamp(state,0.,1.)*${vs.roughness-1}.;
  vec2 rows=t+min(vec2(${vs.roughness-1}.),floor(q)+vec2(0.,1.))*${vs.views}.;
  vec2 uv=vec2(s,rows.x)/vec2(${Nn}.,${no}.);
  vec3 a=textureLod(riverLight,uv,0.).rgb;
  vec3 b=textureLod(riverLight,vec2(uv.x,rows.y/${no}.),0.).rgb;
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
`;function F0(i){if(i.hasAttribute("crownPoint"))return;i.boundingBox||i.computeBoundingBox();const{min:e,max:t}=i.boundingBox,a=i.getAttribute("position"),s=new Int8Array(a.count*3);for(let o=0;o<a.count;o++)for(let n=0;n<3;n++){const l=e.getComponent(n),r=t.getComponent(n),c=(a.getComponent(o,n)-l)/Math.max(.001,r-l);s[o*3+n]=Math.round(127*Math.min(1,Math.max(-1,2*c-1)))}i.setAttribute("crownPoint",new bi(s,3,!0))}const N0=`
  vec3 canLocal=crownPoint;
  #ifdef USE_INSTANCING
    canLocal=mat3(instanceMatrix)*canLocal/max(.013,length(instanceMatrix[1].xyz));
  #endif
  mtCrown=mat3(modelMatrix)*canLocal;
`,O0=`
  // Filter the multiple overlapping cutouts, rather than accepting
  // every distant mip texel as soon as it is 22 percent opaque.
  float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float trial=fract(grain+canopyPhase+mtTreeSeed+dot(mtCrown,vec3(.44,.71,.88)));
  float threshold=mix(.116,.657,trial);
  if(diffuseColor.a<threshold)discard;
`,I0=`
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
`,H0=`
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
`,U0=`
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
`;function G0(i){i.vertexShader=`uniform vec3 sunDirection;
`+H0+i.vertexShader,i.fragmentShader=`varying vec2 linenUV; varying vec3 foldNormal; varying float foldLight;
`+i.fragmentShader.replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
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
      #include <opaque_fragment>`)}const V0=`// 27 plain courses and the cap at the top of the 2k survey. The ridge is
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
`,q0=`
vec3 upNormal=inverseTransformDirection(transformedNormal,viewMatrix);
vec3 across=cross(vec3(0.,1.,0.),upNormal);
if(dot(across,across)<.00001)across=vec3(1.,0.,0.);
else across=normalize(across);
vec3 uphill=normalize(cross(upNormal,across));
vec2 roofPlane=vec2(dot(worldPoint,across),dot(worldPoint,uphill));
vMapUv=roofPlane/3.51;
vNormalMapUv=vMapUv;
vRoughnessMapUv=vMapUv;
`;function $0(i){i.vertexShader=i.vertexShader.replace("#include <shadowmap_vertex>",q0+`
$&`),i.fragmentShader=i.fragmentShader.replace("#include <map_fragment>",V0).replace("#include <roughnessmap_fragment>",`
      float roughnessFactor=clamp(roughness*slateSample.g*(.81-.139*burnish+.178*patchTone+.055*lichen-.102*flow),.39,.96);`).replace("#include <normal_fragment_maps>",`
      normal=normalize(tbn*slateNormal);`)}const B0=`// Eleven irregular courses in white_sandstone_blocks_02. The numbers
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
`,W0=`
  vec3 stoneNormal=objectNormal;
  #ifdef USE_INSTANCING
    stoneNormal=mat3(instanceMatrix)*stoneNormal;
  #endif
  stoneNormal=normalize(mat3(modelMatrix)*stoneNormal);
  mtWall=floor(dot(worldPoint,stoneNormal)*1.73+.619)
        +floor(dot(stoneNormal,vec3(81.,47.,29.))+.317)*73.;
`,K0=wi.aomap_fragment.replace("texture2D( aoMap, vAoMapUv ).r","cavity");function Y0(i){i.vertexShader=`flat out float mtWall;
`+i.vertexShader.replace("#include <shadowmap_vertex>",W0+`
$&`),i.fragmentShader=`flat in float mtWall;
`+i.fragmentShader.replace("#include <map_fragment>",B0).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness*polish.g;").replace("#include <normal_fragment_maps>",`
      chiselN.xy*=normalScale;
      normal=normalize(tbn*chiselN);`).replace("#include <aomap_fragment>",K0)}const X0=[255,252,251,249,246,244,235,234,226,224,220,211,209,192,188,185,165,155,141,140,135,104,96,56,41,40,22],Q0=[0,9,3,6,12,1,2,4,8],ps={wash:X0,masks:Q0},Z0=`// Each face corner carries the membership of its original edges. A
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
`,J0={stone:.031,trim:.018,wood:.0068,metal:.0039};function ed(i,e){const t=J0[e];if(!t)return;const a=ps.masks.length,s=a*ps.wash.length;i.vertexShader=`varying vec4 mtEdges;
`+i.vertexShader.replace("#include <color_vertex>",`#include <color_vertex>
    mtEdges=vec4(0.);
    #ifdef USE_COLOR_ALPHA
      const int coat[${ps.wash.length}]=int[${ps.wash.length}](${ps.wash.join(",")});
      const int edge[${a}]=int[${a}](${ps.masks.join(",")});
      int code=255-int(floor(color.a*255.+.5));
      int level=code>=${s}?code-${s}:code/${a};
      int mask=code>=${s}?5:edge[code%${a}];
      vColor.a=float(coat[level])/255.;
      mtEdges=vec4(min(ivec4(1),ivec4(mask)&ivec4(1,2,4,8)));
    #endif
  `),i.fragmentShader=`varying vec4 mtEdges;
uniform float eyeTexel;
const float edgeWidth=${t};
`+i.fragmentShader.replace("#include <lights_physical_fragment>",Z0+`
$&`)}const td=`// Millimetre fissures appear on both the bed and loose stone. Project a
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
`,cr=`// Rest-space coordinates keep fibres attached to moving sleeves. A bolt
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

// Sew a narrow straw braid in courses from the crown out to the brim.
// As the braid turns the corner its spacing follows height, then radius.
vec3 strawPlait(vec3 p,vec3 fibre){
  vec2 q=vec2(p.x,.866*(p.z-.012));
  float radius=length(q);
  float height=p.y-(.092*q.y-.029*q.x)*(1.-smoothstep(1.667,1.757,p.y));
  float course=radius+.91*max(0.,1.757-height);
  float angle=atan(q.y,q.x+.00001);
  float twist=sin(172.*angle+2.4*sin(11.*angle));
  float resolve=1.-smoothstep(.0012,.0047,length(fwidth(p)));
  float row=cos(1130.*course+.51*twist);
  float fold=smoothstep(.43,1.,row)*resolve;
  float straw=1.+.508*(fibre.r-1.)+(.054*twist+.042)*resolve-.231*fold;
  return vec3(straw,.59+.177*fibre.g,.44*fibre.b-.000344*fold);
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
`,sd=`// How much sky can this piece of masonry see? Read roofs and parapets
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
`,od=`// Camera-relative high-resolution shadows blend into the persistent city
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
`,ad=`// Five volumes, one texture. Keep every sample at least half a texel
// inside its slice, so the neighbouring storey never bleeds in.
uniform sampler2D hallTransfer;
vec3 roomLayer(vec2 uv,float j,float columns,vec2 size,float top){
  vec2 tile=vec2(mod(j,columns),floor(j/columns));
  vec2 pixel=vec2(0.,top)+tile*size+clamp(uv,vec2(.5),size-.5);
  return texture2D(hallTransfer,pixel/vec2(textureSize(hallTransfer,0))).rgb;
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
// House of the Stewards. The high lights face every point of the compass.
// The wooden leaves turn inwards at the north end of the chamber.
float stewardsInterior(vec3 p){
  vec3 q=p-vec3(-393.,151.678,18.);
  if(q.y<-.12||q.y>20.||abs(q.x)>7.43||abs(q.z)>7.34)return 0.;
  if(q.y<9.91){
    float door=1.-smoothstep(2.07,2.38,abs(q.x));
    float wall=max(abs(q.x)-6.99,max(q.z-6.,-q.z-6.-door));
    return 1.-smoothstep(.08,.38,wall);
  }
  float height=max(0.,q.y-13.16);
  return 1.-smoothstep(5.41,5.75,length(vec3(q.xz,.945*height)));
}
vec3 stewardsLight(vec3 p,vec3 n,vec3 ambient){
  float inside=stewardsInterior(p);
  if(inside<=0.)return ambient;
  vec3 cell=(p+.205*n-vec3(-402.6,150.,6.))*5.;
  float energy=availableLight(cell,vec2(96.,100.),126.,18.,2460.);
  // Recover the dominant direction of the overhead ring and entrance.
  vec3 overhead=vec3(-393.,163.11,18.)-p;
  vec3 door=vec3(-393.,154.04,11.38)-p;
  float well=max(0.,dot(n,overhead))*inversesqrt(dot(overhead,overhead)+15.);
  float north=max(0.,dot(n,door))*max(0.,-door.z)/(dot(door,door)+4.);
  vec3 bounce=vec3(.98,.951,.887)*(.074+energy*2.13);
  vec3 cool=vec3(.89,1.08,1.29)*energy*(.66*well+1.23*north);
  return mix(ambient,bounce+cool,inside);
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
`,nd=`// A lamp index and 90 x 90 spherical depth map per emitter, generated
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
`,id=`// The covered stair and the issuing hatches under the Tower. Coordinates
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
`,rd=`// The vein structure comes from a cut through the same slab as the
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
  // The two broad landings continue into the burial houses. Cut each
  // slab separately, keeping seams under the door and the flanking inlay.
  if(mtPoint.x< -372.&&abs(mtPoint.y-151.677)<.012&&abs(mtPoint.z)<26.){
    vec2 span=vec2(1.17333,1.005);
    vec2 plan=(mtPoint.xz+vec2(mtPoint.z<0.?392.:393.,-11.))/span+vec2(.5,0.);
    vec2 slab=floor(plan);
    vec2 joint=.5-abs(fract(plan)-.5);
    vec2 reach=max(panelWidth.xz/span,vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(.0016),.0016+reach,joint))*min(vec2(1.),.004/reach);
    float tone=fract(dot(slab,vec2(.4527,.8926)));
    offcut=slab*1.781;
    diffuseColor.rgb*=(.861+.147*tone)*(1.-.56*max(line.x,line.y));
  }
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
`,ld=`// Local coordinates on the pane. The two UV islands mark occupied rooms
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
// The White Tower's eight windows share a lamp on each floor. The
// otherwise unused alpha byte is 255 for independent street windows.
float chamber=1.;
#ifdef USE_COLOR_ALPHA
  chamber=vColor.a;
#endif
bool sharedChamber=chamber<.999;
if(night&&!sharedChamber){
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
if(sharedChamber){
  // In units of the chamber apothem, put a single lamp just off axis.
  // The illuminated side carries round the octagon even as the eye moves.
  // Keep the bounced light on the far side and between the mullions.
  vec2 face=normalize(wallNormal.xz);
  vec2 point=face+.5*(sash.x-.5)*vec2(face.y,-face.x);
  vec3 path=vec3(point-vec2(-.17,-.11),1.85*(sash.y-.32));
  float falloff=.29+.75/max(.4,dot(path,path));
  room=mix(vec3(.017,.022,.024)*fillTint,room,magnification);
  room+=vec3(1.14,.47,.136)*chamber*falloff*(night?1.:.54*dusk);
}else{
  room+=flame*vec3(1.56,.74,.27)/(1.+.61*dot(candle,candle))*(1.-.82*beam-.91*door);
  room=mix(vec3(.017,.022,.024)*fillTint+flame*vec3(.64,.26,.084),room,magnification);
}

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
`,cd=new Set(["roof","roof_warm","glaze","anor","statuary","marble","hall_floor","jewel","basalt","vault","glass","lamp","water","rill","metal","gold","silver","pearl","patina","verdigris","wall_dark","dark","glow","black_marble","paving","actor"]),hr=wi.lights_fragment_begin.replace(/directLight\.color \*= .*getShadow\( directionalShadowMap\[ i \].*;/,`$&
    vec3 mtFaceNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
    vec3 mtSurface=mtPoint+mtFaceNormal*.029;
    vec3 mtSunColor=directionalLight.color;
    float mtPrimary=directLight.color.r/max(.0001,mtSunColor.r);
    mtShadow=sunVisibility(mtSurface,mtFaceNormal,mtPrimary)*sunThroughCloud(mtPoint,sunDirection);
    directLight.color=mtSunColor*mtShadow;`),hd=hr.replace("inverseTransformDirection(nonPerturbedNormal,viewMatrix)","mtFacet"),In={glow:"night?2.6:1.8*dusk",lamp:"night?2.8:.9*dusk",flame:"night?3.1:mix(1.3,2.4,dusk)"};function dr(i,e,t,a){const s=i.onBeforeCompile,o=i.customProgramCacheKey(),n=e==="cloth"&&a?a("linen"):null,l=e==="paving"?"setts":null,r=e==="terrain"||e==="mountain"||e==="rock"||e==="moss"||e==="boulder",c=e==="moss"||e==="boulder",h=c&&a?{shelfMap:{value:a("shelf-color",!0)},shelfNormal:{value:a("shelf-normal")}}:null;if(l&&!a)throw new Error("Missing surface texture loader for "+e);const d=l&&a?a(l+"-color",!0):null,f=l&&a?a(l+"-normal"):null,p=cd.has(e),u=e==="canopy"||e==="bough"||e==="copse",w=e==="water"||e==="rill",g=e==="paving",v=["bushes","tufts","pasture","blades","fern","hedge","grass","herbs","fescue"].includes(e),m=u||v||e==="white_banner",b=["statuary","produce","glaze","cloth","metal","glass","stone","trim","paving","roof","roof_warm","wall_dark","wood","patina","verdigris","rock","garden","actor"].includes(e),x=["stone","trim","wood","paving","metal","gold","hide"].includes(e),M=x||["produce","glaze","actor","cloth","glass","roof","roof_warm","patina","verdigris","rock","wall_dark","garden","statuary","marble"].includes(e),y=["statuary","hall_floor","marble","black_marble","basalt","vault"].includes(e),z=y||["anor","jewel","gold","metal","silver"].includes(e),T=z||["trim","stone","wood","cloth","hide"].includes(e),S={marble:"MT_DRESSED",hall_floor:"MT_INLAY",vault:"MT_VAULT",black_marble:"MT_DARK",basalt:"MT_DARK"},k=y&&a?a("calcite-color"):null,E=e==="hall_floor"&&a?a("tracery",!0):null,L=l?dd:y?rd:"";i.onBeforeCompile=(A,_)=>{s.call(i,A,_),Object.assign(A.uniforms,t,{detailColor:{value:d},detailNormal:{value:f}}),h&&Object.assign(A.uniforms,h),n&&(A.uniforms.flax={value:n},A.fragmentShader=cr+`
`+A.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          vec3 axis=inverseTransformDirection(normal,viewMatrix);
          vec3 bolt=linenSample(mtPoint,axis,.539);
          normal=linenBump(-vViewPosition,normal,bolt.b);
          roughnessFactor=.31+.618*bolt.g;
          diffuseColor.rgb*=bolt.r;
        `)),y&&(S[e]&&(A.defines={...A.defines,[S[e]]:1}),A.uniforms.calcite={value:k},A.uniforms.tracery={value:E}),e==="glass"&&(A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
varying vec2 mtPane;`).replace("#include <begin_vertex>",`#include <begin_vertex>
mtPane=uv;`),A.fragmentShader=`varying vec2 mtPane;
`+A.fragmentShader),e==="stem"&&(A.vertexShader=`uniform float eyeTexel;
`+A.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec4 root=modelViewMatrix*instanceMatrix[3];
            float scale=max(.01,length(instanceMatrix[0].xyz));
            float desired=clamp(-root.z*eyeTexel*.593/scale,0.,.881);
            transformed.xz*=max(1.,desired/length(position.xz));
          #endif`)),u&&(A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
varying float mtTreeSeed;`).replace("#include <begin_vertex>",`#include <begin_vertex>
          mtTreeSeed=.5;
          #ifdef USE_INSTANCING
            vec2 root=floor((modelMatrix*instanceMatrix[3]).xz);
            mtTreeSeed=fract(52.982*fract(dot(root,vec2(.06711,.005837))));
          #endif`),A.fragmentShader=`varying float mtTreeSeed;
`+A.fragmentShader),e==="copse"&&(A.vertexShader=`attribute vec3 crownPoint; varying vec3 mtCrown;
`+A.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
`+N0),A.fragmentShader=`varying vec3 mtCrown; uniform float canopyPhase;
`+A.fragmentShader.replace("#include <alphatest_fragment>",O0)),m&&(A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
uniform float time;`+(e==="pasture"||e==="tufts"?"uniform float skyPhase;":"")).replace("#include <begin_vertex>",`#include <begin_vertex>
          vec4 mtVertex=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            mtVertex=instanceMatrix*mtVertex;
          #endif
          vec3 q=(modelMatrix*mtVertex).xyz;
          float flutter=sin(dot(q.xz,vec2(.97,.64))+time*1.76+q.y*.96);
          // Displace in world metres. GLB positions can be quantized.
          float sway=${v?"(.09*max(0.,position.y))":u?"(.018+.023*fract(uv.y*2.))":".28*uv.x"}*flutter;
          ${e==="pasture"?`float range=distance(instanceMatrix[3].xyz,cameraPosition);
            // Stagger the disappearances of individual clumps on the
            // grazing ray. The distance is measured from a fixed root.
            float patchSeed=fract(dot(instanceMatrix[3].xz,vec2(.237,.3119)));
            float reach=skyPhase<0.?141.:mix(179.,276.,patchSeed);
            float fade=smoothstep(22.,49.,range)*(1.-smoothstep(reach*.26,reach,range));
            fade*=1.-smoothstep(24.,47.,abs(instanceMatrix[3].y-cameraPosition.y));
            transformed.y=transformed.y*fade-.056*(1.-fade);
            sway*=fade;`:v?`float fade=1.-smoothstep(${e==="blades"?"8.,13.":e==="tufts"?"39.,57.":e==="grass"?"5.,9.":e==="bushes"?"30.,46.":e==="fescue"?"29.,44.":"19.,31."},
            distance(instanceMatrix[3].xyz,cameraPosition));
          ${e==="tufts"?"if(skyPhase>=0.)fade*=.31+.69*smoothstep(1.61,8.74,distance(instanceMatrix[3].xyz,cameraPosition));":""}
          transformed.y=transformed.y*fade-.12*(1.-fade);
          transformed.xz*=.2+.8*fade;
          sway*=fade;`:""}
        `).replace("#include <project_vertex>",`#include <project_vertex>
          ${e==="white_banner"?U0:"mvPosition.xyz+=mat3(viewMatrix)*vec3(sway,.24*sway,sway*.45);"}
          gl_Position=projectionMatrix*mvPosition;`)),A.fragmentShader=A.fragmentShader.replace("#include <common>",`#include <common>
        ${e==="water"?Xi:""}
        ${eo}
        ${od}
        ${jo}
        ${b?sd:""}
        ${g?Uc:p&&e!=="glaze"?Ja:Co}
        ${w?"":Io}
        ${e==="water"?lr:""}
        ${w||g||e==="hall_floor"||e==="wall_dark"?Gc:""}
        ${y?"uniform sampler2D calcite,tracery;":""}
        ${T?ad:""}
        ${z?th:""}
        ${e==="glaze"?ch:""}
        ${e==="glass"?ah:""}
        ${x?id:""}
        ${M?nd:""}
        ${c?"uniform sampler2D shelfMap,shelfNormal;":""}
        ${l?"uniform sampler2D detailColor, detailNormal;":""}
      `).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        vec3 mtPoint=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        ${r?"vec3 mtFacet=inverseTransformDirection(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),viewMatrix);":""}
      `).replace("#include <map_fragment>",`#include <map_fragment>
        ${L}
      `).replace("#include <lights_fragment_begin>",`float mtShadow=1.;
`+(r?hd:hr)),r&&(A.fragmentShader=A.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
`+td)),In[e]&&(A.fragmentShader=A.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance*=(${In[e]});`)),(b||T)&&(A.fragmentShader=A.fragmentShader.replace("#include <aomap_fragment>",`#include <aomap_fragment>
      vec3 wallNormal=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float skyView=${b?"openSky(mtPoint,wallNormal)":"1."};
      vec3 incident=mix(vec3(.26,.215,.17),vec3(1.),skyView*mix(.41,1.,skyView));
      ${b?"incident=streetLight(mtPoint,wallNormal,incident,skyView,dusk,sunDirection.x);":""}
      ${T?`
        incident=northernRoom(mtPoint,wallNormal,incident);
        incident=eastWard(mtPoint,wallNormal,incident);
        incident=upperChamber(mtPoint,wallNormal,incident);
        incident=stewardsLight(mtPoint,wallNormal,incident);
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
      ${g?`
        // A flat averaged normal otherwise reflects a continuous image of
        // the sun down the whole road. The rims of the stones screen it.
        float screened=clamp(stoneFilter*apron*(.635+.483*roadDust+.184*edgeDirt),0.,.977);
        reflectedLight.directSpecular*=1.-screened;`:""}
    `)),e==="anor"&&(A.fragmentShader=A.fragmentShader.replace("#include <normal_fragment_maps>",`
      normal=normalize(mat3(viewMatrix)*(mtPoint-anorCentre));
    `)),e==="black_marble"&&(A.fragmentShader=A.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      // Restore the continuous normal of the turned shafts. The mesh
      // already follows this taper and the swelling at the foot.
      vec2 station=vec2(-40.+6.30*round((mtPoint.x+40.)/6.30),sign(mtPoint.z)*6.8);
      vec2 axis=mtPoint.xz-station;
      if(mtPoint.y>215.52&&mtPoint.y<226.23&&length(axis)<.979&&length(axis)>.68){
        vec3 radial=normalize(vec3(axis.x,.021,axis.y));
        normal=normalize(mat3(viewMatrix)*radial);
      }
    `)),l&&(A.fragmentShader=A.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec3 detailN=texture2D(detailNormal,detailUV).xyz*2.-1.;
      detailN.xy*=.92;
      normal=normalize(mix(normal,normalize(tbn*detailN),detailMix));
      ${g?`
        // A shallow arris rather than the deep-set joints of the lower street.
        // Use the scan's long-wave grain, omitting the smaller cobble
        // impressions on these broad, honed surfaces.
        vec2 dressing=eased*.186+.049*vec2(broken-grime,patchTone-broken);
        vec3 dressed=normalize(mat3(viewMatrix)*vec3(dressing.x,1.,dressing.y));
        normal=normalize(mix(normal,dressed,flagstone));
        vec2 cut=edging*.263+.091*vec2(broken-stones,grime-patchTone);
        vec3 curb=normalize(mat3(viewMatrix)*vec3(cut.x,1.,cut.y)+.084*normal);
        normal=normalize(mix(normal,curb,borderStone));`:""}
    `)),e==="terrain"&&(A.fragmentShader=A.fragmentShader.replace("#include <aomap_fragment>",`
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
      `)),(e==="terrain"||e==="shingle"||e==="boulder")&&(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",`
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
        #include <opaque_fragment>`)),e==="white_banner"&&G0(A),e==="cloth"&&(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",`
      // Resolve the weave of canvas, hangings and embroidery only at
      // arm's length and let light catch the nap on the folds.
      vec2 thread=vec2(mtPoint.x+mtPoint.z,mtPoint.y)*vec2(944.,1351.);
      vec2 weave=cos(thread)*(1.-smoothstep(vec2(.63),vec2(3.14),fwidth(thread)));
      float fabric=.92+.128*weave.x+.072*weave.y;
      float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight*=fabric;
      outgoingLight+=diffuseColor.rgb*vec3(.97,.86,.71)*(.064+.226*sheen)*fillTint;
      #include <opaque_fragment>`)),(u||v)&&(A.fragmentShader=A.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        // Recover some green transmission through overlapping needles.
        ${u?`float conifer=${e==="copse"?"0.":"step(.5,vMapUv.x)"};
        float colourPatch=.5+.25*sin(mtPoint.x*.62+mtPoint.y*.16)+.25*cos(mtPoint.y*.29-mtPoint.z*.38);
        diffuseColor.rgb*=mix(vec3(.93,1.,.825),vec3(.78,1.,1.21),colourPatch)
                        *mix(vec3(1.),vec3(.569,.695,.744),conifer)
                        *mix(vec3(.51,.66,.79),vec3(1.31,1.04,.775),mtTreeSeed);`:""}
        diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(.001)),vec3(${u?".78":".86"}));
        diffuseColor.rgb*=${u?"vec3(1.04,1.065,.977)":"vec3(.98,1.11,1.03)"};
      `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        ${e==="copse"?I0:`normal=normalize(normal*${v?".27":".51"}+mat3(viewMatrix)*vec3(0.,.74,0.));`}
      `).replace("#include <opaque_fragment>",`
        float leafLight=pow(max(0.,dot(normalize(-vViewPosition),normalize(directionalLights[0].direction))),3.);
        outgoingLight+=diffuseColor.rgb*(.19+1.15*leafLight*(.22+.78*mtShadow))*vec3(1.06,.96,.69)*fillTint;
        ${u?"outgoingLight*=.77+.23*mtShadow;":e==="pasture"?"outgoingLight*=.72+.24*mtShadow;":""}
        ${e==="copse"?"outgoingLight*=canopyLight;":""}
        outgoingLight+=vec3(.0038,.006,.004)*fillTint;
        float pigment=dot(outgoingLight,vec3(.26,.63,.11));
        outgoingLight=mix(vec3(pigment),outgoingLight,.82);
        #include <opaque_fragment>`)),p&&(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",fd(e,z)+`
#include <opaque_fragment>`)),M&&(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight=lamplitSurface(mtPoint,inverseTransformDirection(normal,viewMatrix),cameraPosition-mtPoint,
                          diffuseColor.rgb,clamp(roughnessFactor,.065,.99),outgoingLight);
      #include <opaque_fragment>`)),x&&(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",`
      outgoingLight=vaultLight(mtPoint,inverseTransformDirection(normal,viewMatrix),outgoingLight,diffuseColor.rgb);
      #include <opaque_fragment>`)),w||(A.fragmentShader=A.fragmentShader.replace("#include <opaque_fragment>",`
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
      #include <opaque_fragment>`)),e==="stone"&&Y0(A),ed(A,e),(e==="roof"||e==="roof_warm")&&$0(A)},i.customProgramCacheKey=()=>o+"-sun-"+e}const dd=`
    vec2 detailUV=vMapUv*1.38;
    float road=step(326.,length(mtPoint.xz))*(1.-smoothstep(2.,5.,mtPoint.y));
    float detailMix=mix(.47,.88,road)*(1.-smoothstep(85.,113.,mtPoint.y)*.86);
    vec3 tiles=texture2D(detailColor,detailUV).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,tiles*vec3(1.32,1.29,1.22),detailMix);
  `;function fd(i,e){const t=`
    vec3 eyeDir=normalize(vViewPosition);
    vec3 mirrorDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float grazing=pow(1.-clamp(dot(eyeDir,normal),0.,1.),5.);
    vec3 skySpec=skyRadiance(mirrorDir,roughnessFactor*6.);
    skySpec=mix(vec3(.053,.045,.039)*fillTint,skySpec,smoothstep(-.14,.19,mirrorDir.y));
    ${e?"skySpec=naveReflection(mtPoint,mirrorDir,.65+roughnessFactor*5.5,skySpec);":""}
  `;return i==="roof"||i==="roof_warm"?t+`
    // Broad dielectric sky reflection. A split plane catches more of
    // the cold sky where rainwater has polished the exposed lip.
    float open=smoothstep(-.017,.34,mirrorDir.y)*(.17+.83*skyView);
    float term=.019+.115*grazing;
    vec3 lobe=skySpec*term*(.63+.41*burnish+.18*flow)*(.8+.2*cavity);
    outgoingLight+=open*lobe;
  `:i==="anor"?`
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
  `:i==="glaze"?`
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
  `:i==="glass"?t+ld:i==="pearl"?t+`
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
  `:i==="rill"?t+`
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
  `:i==="water"?t+`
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
  `:i==="paving"?t+`
    float margin=(1.-smoothstep(3.1,7.,length(mtPoint.xz-vec2(42.,0.))))*step(211.,mtPoint.y)
       +(1.-smoothstep(1.29,4.5,length(mtPoint.xz-vec2(281.,-5.3))))*(1.-step(1.,mtPoint.y));
    float well=1.-smoothstep(1.14,2.66,length(mtPoint.xz-vec2(162.665,121.111)));
    well*=1.-smoothstep(.032,.21,abs(mtPoint.y-71.104));
    margin+=well;
    float polished=clamp(margin*1.4+.059+.631*dampSetts-.047*wear+.194*flagstone,0.,1.);
    polished*=1.-.685*screened;
    // Nearby wet stones are 0.87 m below the well's water level. Only
    // use their own sky term rather than projecting the raised waterline.
    vec3 reflected=reflectedScene(mtPoint,normal.xy*.033,mtPoint.y>100.?213.98:.916,skySpec*skyView);
    // The fountain's mirrored geometry is only valid near the water.
    vec3 sky=skySpec*skyView;
    vec3 sheen=mix(sky,reflected,smoothstep(.05,.76,margin));
    outgoingLight=mix(outgoingLight,outgoingLight*.74+sheen*(.036+.44*grazing),polished);
  `:i==="actor"?`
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
      vec3 polish=brass?vec3(1.,.684,.306):vec3(.974,.992,1.);
      outgoingLight=outgoingLight*mix(.736,.347,silver)+polish*sheen*mix(.105,.224,silver);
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
    }else if(localPattern.w==13.){
      // The pane is bound to the moving lamp. The warm core follows
      // the wick, while the crimped edges stay darker under the frame.
      float h=localPattern.y;
      float rim=smoothstep(-.105,-.077,h)*(1.-smoothstep(.082,.116,h));
      float core=exp(-186.*h*h);
      vec3 horn=mix(vec3(1.,.32,.066),vec3(1.,.724,.292),core);
      outgoingLight+=horn*handLamp.w*(.294+rim*(.658+2.03*core));
    }else if(localPattern.w==10.){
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
  `:i==="black_marble"?t+`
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
  `:i==="basalt"?t+`
    // The undecorated seat is more closely polished than the wall.
    float seat=1.-smoothstep(1.,1.3,length(mtPoint.xz-vec2(-32.18,0.)));
    outgoingLight=outgoingLight*(.73+1.14*seat)+skySpec*(.014+.055*seat+.27*grazing);
  `:i==="vault"?t+`
    outgoingLight+=diffuseColor.rgb*(vec3(.045,.035,.024)*fillTint+.29*skySpec);
  `:i==="jewel"?t+`
    outgoingLight+=vec3(.081,.186,.219)*fillTint+skySpec*(.84+.56*grazing);
  `:i==="statuary"?t+`
    // Chalky shoulders have a broad, low-contrast rim, including in shade.
    outgoingLight+=skySpec*(.024+.132*grazing)+.044*diffuseColor.rgb*fillTint;
  `:i==="marble"?t+`
    outgoingLight=outgoingLight*.83+skySpec*(.038+.39*grazing);
  `:i==="hall_floor"?t+`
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
  `:i==="metal"?t+`
    // Keep the horizon dark in narrow lanes. Worn exposed edges have a
    // broader sun image than gilding. Occlusion is local to the iron.
    float skyBand=smoothstep(-.013,.634,mirrorDir.y);
    float open=skyBand*mix(.323,.957,skyView);
    vec3 wall=mix(vec3(.061,.054,.042),vec3(.178,.151,.112),skyView);
    vec3 env=mix(wall*fillTint,skySpec,open);
    float gloss=mix(.34,.805,grazing)*(1.-oxide*.61)*(.891+.243*scars);
    outgoingLight+=env*gloss*mix(diffuseColor.rgb+vec3(.071,.074,.071),vec3(.72,.74,.737),grazing*.8);
  `:i==="lamp"?t+"outgoingLight+=skySpec*(.14+grazing*.38);":i==="dark"||i==="glow"?t+`
    outgoingLight+=skySpec*(.029+.15*grazing)*(.37+.63*smoothstep(-.12,.36,mirrorDir.y));
  `:i==="wall_dark"?t+`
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
  `}const $t=["morning","daylight","evening","night"];function pd(i){const e=()=>{throw new Error("The scene index could not be read. Reload the page or check the local asset files.")},t=n=>Array.isArray(n)&&n.length===3&&n.every(Number.isFinite),a=n=>n&&t(n.min)&&t(n.max)&&n.min.every((l,r)=>l<n.max[r]),s=n=>typeof n=="string"&&/^assets\/[a-z0-9-]+\.glb$/.test(n);if(!i||typeof i!="object")return e();const o=i;if(o.version!==1||o.units!=="metres"||!Array.isArray(o.levels)||o.levels.length!==7||!Array.isArray(o.viewpoints)||!o.viewpoints.length||!Array.isArray(o.sectors)||!Array.isArray(o.initialAssets)||!Array.isArray(o.landmarks)||!a(o.bounds)||!o.sources||!o.counts||!o.revision||o.region!==void 0&&(!o.region||[o.region.osgiliath,o.region.causeway,o.region.harlond].some(n=>!Array.isArray(n)||n.length!==2||!n.every(Number.isFinite)))||o.population!==void 0&&(!o.population||o.population.path!=="population.json"||!o.population.counts||Object.values(o.population.counts).some(n=>!Number.isInteger(n)||n<0))||o.orientation?.east!=="+X"||o.orientation.up!=="+Y"||o.orientation.north!=="-Z")return e();for(const n of[o.interior,o.ascent])if(n!==void 0&&(!n||!s(n.url)||!t(n.centre)||!Number.isFinite(n.enter)||!Number.isFinite(n.leave)||n.enter<=0||n.enter>=n.leave||n.halfSize!==void 0&&(!t(n.halfSize)||n.halfSize.some(l=>l<0))))return e();if(o.population?.figures!==void 0&&!s(o.population.figures)||o.vegetationDetail!==void 0&&!s(o.vegetationDetail)||o.farmyards!==void 0&&(!Array.isArray(o.farmyards)||o.farmyards.some(n=>!n||!t(n.position)||!Number.isFinite(n.yaw)||!Number.isInteger(n.variant)||n.variant<0||n.variant>3))||!o.initialAssets.length||!o.initialAssets.every(s)||![o.collisionGeometry,o.landscapeDetail,o.vegetation].every(s))return e();for(const[n,l]of o.levels.entries())if(l.id!==n+1||!t(l.gatePosition)||![l.radius,l.height,l.gateAngle].every(Number.isFinite)||l.radius<=0||n>0&&(l.radius>=o.levels[n-1].radius||l.height<=o.levels[n-1].height))return e();for(const n of o.sectors)if(n.angles&&(!Array.isArray(n.angles)||n.angles.length!==2||!n.angles.every(Number.isFinite)||n.angles[0]>=n.angles[1])||!n.id||!a(n.bounds)||!Number.isInteger(n.level)||n.level<1||n.level>7||!Array.isArray(n.lods)||!n.lods.some(l=>l.kind==="high")||!n.lods.every(l=>s(l.url)&&l.distance>0)||!s(n.collision))return e();if(o.decodedBytes&&Object.values(o.decodedBytes).some(n=>!Number.isSafeInteger(n)||n<=0))return e();for(const n of o.viewpoints){if(n.subject!==void 0&&!t(n.subject))throw new Error("Invalid focus point.");if(n.portrait&&(!t(n.portrait.position)||!t(n.portrait.target)||!Number.isFinite(n.portrait.fov)||n.portrait.fov<10||n.portrait.fov>100))throw new Error("Invalid portrait framing.");if(n.light!==void 0&&!$t.includes(n.light))throw new Error("Invalid viewpoint light.");if(!n.id||!t(n.position)||!t(n.target)||!Number.isFinite(n.fov)||n.fov<10||n.fov>100)throw new Error("A saved viewpoint has invalid coordinates.")}return new Set(o.viewpoints.map(n=>n.id)).size!==o.viewpoints.length||new Set(o.sectors.map(n=>n.id)).size!==o.sectors.length||o.landmarks.some(n=>!t(n.position)||!o.viewpoints.some(l=>l.id===n.viewpoint))?e():o}const Zt=i=>globalThis.window?.minasLocalAsset?.(i)??`./${i}`,ud={high_track:11576979,young_leaf:16777215,statuary:14802644,hall_floor:15921124,marble:15789801,vault:11897933,basalt:2368038,jewel:8837335,black_marble:2237482,wall_dark:5791588,stone:14209986,trim:14933967,roof:5594977,roof_warm:8810854,glass:2372663,dark:2239534,wood:6574401,metal:6449510,rock:10856094,paving:12959147,terrain:16777215,water:4353138,leaves:6847824,bark:6446159,white_bark:15657696,garden:7701335,banner:2440003,mountain:13160140,hide:16777215,glaze:16777215,produce:16777215,gold:12094521,cloth:12761246,white_banner:15328727,glow:4799794,lamp:10326649,anor:526604,pearl:15134456,flame:16762746,silver:15001834,patina:8361868,verdigris:8365462},Hn={garden:"sward",wall_dark:"rock",wood:"oak",stone:"ashlar",trim:"limestone",rock:"rock",roof:"shingle",roof_warm:"shingle",paving:"paving",terrain:"ground",mountain:"rock"};class md{constructor(e,t,a=!1){this.maxAnisotropy=e,this.onError=t,this.reversed=a}cache=new Map;textures=new Map;pending=[];time={value:0};light;texture(e,t=!1){const a=this.textures.get(e);if(a)return a;const s=new ga,o=document.createElement("canvas");o.width=o.height=1;const n=o.getContext("2d");n.fillStyle=e.endsWith("-sky")?"rgb(85,96,105)":e==="ephel"||e==="country"?"rgb(0,128,128)":e==="linen"?"rgb(128,183,111)":e==="ithilien"||e==="streets"||e==="river-light"?"black":e.endsWith("-normal")?"rgb(128,128,255)":"white",n.fillRect(0,0,1,1),s.image=o,s.needsUpdate=!0,s.wrapS=s.wrapT=ko,s.anisotropy=Math.min(e.endsWith("-sky")||e==="cumulus"?1:e.startsWith("crag")?2:4,this.maxAnisotropy),s.colorSpace=t?ds:hl,this.textures.set(e,s);const l=async()=>{const r=await new fl().loadAsync(Zt(`textures/${e}.webp`));s.dispose(),s.image=r,s.needsUpdate=!0};return this.pending.push(l().catch(()=>this.onError(`textures/${e}.webp`,l))),s}get(e){const t=e.replace(/^MT_/,"").replace(/\.\d+$/,""),a=this.cache.get(t);if(a)return a;const s=new Ps({name:`MT_${t}`,color:ud[t]??12960179,roughness:t==="water"?.27:t==="silver"?.28:.88,metalness:t==="water"?.25:t==="metal"?.65:t==="silver"?.9:0,vertexColors:!0});if(s.userData.runtimeShared=!0,t==="terrain"&&(s.depthFunc=dl),t==="anor"&&(s.roughness=.061,s.metalness=0),t==="pearl"&&(s.roughness=.112,s.metalness=.13),t==="glow"&&s.emissive.set(16753726),(t==="dark"||t==="glow")&&(s.roughness=.42),(t==="black_marble"||t==="glass")&&(s.roughness=.25),(t==="marble"||t==="hall_floor")&&(s.roughness=t==="marble"?.38:.185),t==="statuary"&&(s.roughness=.61),t==="glaze"&&(s.roughness=.297),t==="produce"&&(s.roughness=.485),t==="vault"&&(s.metalness=.63,s.roughness=.51),t==="jewel"&&(s.metalness=.34,s.roughness=.13),t==="lamp"&&s.emissive.set(14190129),t==="flame"&&s.emissive.set(16752704),Hn[t]){const o=Hn[t];s.map=this.texture(`${o}-color`,!0),s.normalMap=this.texture(`${o}-normal`),s.roughnessMap=t==="wall_dark"||t==="paving"||t==="garden"?null:this.texture(`${o}-roughness`),s.normalScale.setScalar(t==="rock"?.8:t==="mountain"?.24:t==="terrain"?.13:t==="paving"?.64:.43),(t==="stone"||t==="trim"||t==="paving"||t==="rock")&&(s.aoMap=this.texture(t==="paving"?"paving-wear":`${o}-ao`),s.aoMapIntensity=.6),t==="garden"&&(s.color.setRGB(.924,.942,1.24),s.normalScale.setScalar(.49),s.roughness=.953,s.map.repeat.set(2.14,2.14),s.normalMap.repeat.copy(s.map.repeat)),t==="wall_dark"&&(s.color.setRGB(.026,.029,.032),s.roughness=.439,s.normalScale.setScalar(.073)),t==="wood"&&s.color.set(15458507),t==="stone"&&(s.color.setRGB(1.22,1.31,1.46),s.map.repeat.set(.715,.64),s.normalMap.repeat.copy(s.map.repeat),s.roughnessMap.repeat.copy(s.map.repeat),s.aoMap.repeat.copy(s.map.repeat),s.aoMapIntensity=.5,s.normalScale.setScalar(.63)),t==="trim"&&(s.color.set(16777215),s.normalScale.setScalar(.18),s.aoMapIntensity=.23),t==="paving"&&s.color.set(15789540),t==="rock"&&s.color.set(14212315),t==="mountain"&&s.color.set(12503505),t==="roof"&&s.color.set(12831698),t==="roof_warm"&&s.color.set(14203302)}return(t==="terrain"||t==="mountain"||t==="rock")&&this.landscape(s,t!=="terrain"),(t==="bark"||t==="stem")&&(s.color.set(13155246),s.map=this.texture("bark-color",!0),s.normalMap=this.texture("bark-normal"),s.normalScale.set(.64,.61),s.roughness=.98),(t==="herbs"||t==="fescue")&&(s.color.set(16777215),s.side=Ke,s.roughness=.92),(t==="tufts"||t==="pasture"||t==="bushes"||t==="blades")&&(s.color.set(16777215),s.side=Ke,s.roughness=.94,t!=="blades"&&(s.map=this.texture("canopy-color",!0),s.alphaTest=.37)),(t==="moss"||t==="boulder")&&(s.map=this.texture(t+"-color",!0),s.normalMap=this.texture(t+"-normal"),s.map.flipY=s.normalMap.flipY=!1,s.color.setRGB(1.24,1.39,1.74),s.normalScale.setScalar(.93),s.roughness=.94),t==="high_track"&&(s.map=this.texture("shelf-color",!0),s.normalMap=this.texture("shelf-normal"),s.color.setRGB(1.39,1.219,1.028),s.normalScale.setScalar(.83),s.roughness=.95),t==="shingle"&&(s.color.setRGB(1.38,1.61,2.85),s.map=this.texture("scree-color",!0),s.normalMap=this.texture("scree-normal"),s.normalScale.setScalar(.64)),["fern","hedge","grass"].includes(t)&&(s.color.set(t==="grass"?14869963:12240050),s.map=this.texture((t==="grass"?"blades":t)+"-color",!0),s.map.flipY=!1,s.side=Ke,s.alphaTest=.38,s.roughness=.95),t==="copse"&&(s.color.set(9215624),s.map=this.texture("copse-color",!0),s.side=Ke,s.alphaTest=.22,s.roughness=.94),(t==="canopy"||t==="bough")&&(s.color.set(14081230),s.map=this.texture(t==="bough"?"sprigs-color":"canopy-color",!0),s.side=Ke,s.alphaTest=t==="bough"?.28:.245,s.roughness=.94),t==="white_bark"&&(s.normalMap=this.texture("bark-normal"),s.normalScale.set(.51,.49),s.roughness=.96,s.map=this.texture("bark-color",!0),s.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace("#include <map_fragment>",`
          vec3 weathered=texture2D(map,vMapUv).rgb;
          float luma=dot(weathered,vec3(.31,.58,.11));
          float grain=smoothstep(.012,.156,luma);
          vec3 bleached=mix(vec3(.251,.229,.204),vec3(.93,.942,.951),grain);
          diffuseColor.rgb*=bleached+.22*smoothstep(.104,.317,luma);
        `)}),(t==="paving"||t==="garden")&&(s.polygonOffset=!0,s.polygonOffsetFactor=0,s.polygonOffsetUnits=this.reversed?1:-1),(t==="banner"||t==="white_banner"||t==="cloth"||t==="leaves")&&(s.side=Ke),(t==="water"||t==="rill")&&(s.normalMap=this.texture("meadow-normal"),s.color.set(4548980),s.roughness=.147,s.metalness=0),(t==="gold"||t==="metal")&&(s.roughness=.39,s.metalness=.67),(t==="patina"||t==="verdigris")&&(s.roughness=.5,s.metalness=.38,s.bumpMap=this.texture("rock-roughness"),s.bumpScale=.018),t==="metal"&&(s.normalMap=this.texture("scale-normal"),s.normalMap.repeat.set(6.28,6.28),s.normalScale.setScalar(1.725)),this.finish(s,t),dr(s,t,this.light,(o,n)=>this.texture(o,n)),this.cache.set(t,s),s}update(e){this.time.value=e}finish(e,t){const a=t==="stone"||t==="trim",s=t==="wall_dark",o=t==="dark"||t==="glow",n=t==="roof"||t==="roof_warm",l=t==="garden",r=t==="water"||t==="rill",c=t==="paving",h=c?this.texture("streets"):null,d=t==="metal",f=t==="wood",p=t==="patina"||t==="verdigris",u=t==="produce"||p||a||s||n||l||c||t==="leaves";if(!(f||u||r||d||o))return;const w=f?this.texture("grain-wear"):d?this.texture("scale-wear"):this.texture(t==="water"?"scree-color":a||n||p||s?"shelf-color":"rock-color",!0);e.onBeforeCompile=g=>{if(g.uniforms.weatherMap={value:w},h&&(g.uniforms.streets={value:h}),g.uniforms.flowTime=this.time,(r||u||d)&&(g.vertexShader=g.vertexShader.replace("#include <common>",`#include <common>
varying vec3 worldPoint;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vec4 surfacePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            surfacePoint=instanceMatrix*surfacePoint;
          #endif
          worldPoint=(modelMatrix*surfacePoint).xyz;`)),g.fragmentShader=g.fragmentShader.replace("#include <common>",`#include <common>
        ${r||u||d?"varying vec3 worldPoint;":""}
        ${c?Pn:""}
        uniform sampler2D weatherMap;
        ${h?"uniform sampler2D streets;":""}
        uniform float flowTime;
`),f&&(g.fragmentShader=g.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          ${b0}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.14*cavity-.186*rubbed+.719*(wear.g-.887),.32,.96);`)),d&&(g.fragmentShader=g.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          ${w0}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=clamp(.286+.223*scaleWear.g+.35*oxide-.203*scars,.22,.79);`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          metalnessFactor=mix(.795,.156,oxide);`)),u){const v=p?`
          const float verdigris=${t==="verdigris"?"1.":"0."};
          ${x0}
        `:a?`
          const float carvedTrim=${t==="trim"?".305":".0"};
          ${y0}
        `:s?`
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
        `:n?`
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
          #define MT_HALF_GAUGE ${Ao}
          ${k0}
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
        `;g.fragmentShader=g.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec2 weatherUV=worldPoint.xz+worldPoint.y*vec2(.53,-.79);
          float patchTone=texture2D(weatherMap,weatherUV*${t==="leaves"||l?".36":n?".157":".052"}).g;
          ${v}`)}p&&(g.fragmentShader=g.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          roughnessFactor=mix(.312,.634,oxidised)*(.89+.25*runs)-.09*lap;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
          metalnessFactor=mix(.834,.119,oxidised);`)),a&&(g.fragmentShader=g.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        roughnessFactor*=1.06-.19*age-.17*damp;`)),(c||s)&&(g.fragmentShader=g.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        ${c?"roughnessFactor*=texture2D(aoMap,vAoMapUv).g*(1.-.5*dampSetts);":"roughnessFactor*=.669+.454*patchTone+.64*rain+.216*shade-.386*wetFoot;"}`)),r&&(t==="water"&&(g.vertexShader=`varying float mtDepth;
`+g.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
mtDepth=uv.x;`),g.fragmentShader=`varying float mtDepth;
`+g.fragmentShader),g.fragmentShader=g.fragmentShader.replace("#include <normalmap_pars_fragment>",`#include <normalmap_pars_fragment>
`+T0+S0).replace("#include <normal_fragment_maps>",`
            bool river=${t==="rill"?"true":"worldPoint.y < -3."};
            float foam=0.;
            vec2 slope=${t==="rill"?"riverGradient(worldPoint.xz-vec2(.96,-.7)*flowTime)*.56":"river?riverGradient(worldPoint.xz):basinGradient(worldPoint,foam)"};
            ${t==="water"?"if(river)slope+=underBridge(worldPoint.xz,foam);":""}
            vec3 facet=vec3(-slope.x,0.,-slope.y);
            normal=normalize(normal+mat3(viewMatrix)*facet);`))},e.customProgramCacheKey=()=>a?"weather-stone":d?"weather-metal":`weather-${t}`}landscape(e,t=!1){const a={slopeLight:{value:this.texture("slope-light")},...t?{}:{woodsMap:{value:this.texture("ithilien")}},cragMap:{value:this.texture("crag-color",!0)},cragNormal:{value:this.texture("crag-normal")},shelfMap:{value:this.texture("shelf-color",!0)},shelfNormal:{value:this.texture("shelf-normal")},screeMap:{value:this.texture("scree-color",!0)},screeNormal:{value:this.texture("scree-normal")},grassMap:{value:this.texture("meadow-color",!0)},grassNormal:{value:this.texture("meadow-normal")},trailMap:{value:this.texture("track-color",!0)},trailNormal:{value:this.texture("track-normal")}};e.map=e.normalMap=e.roughnessMap=e.aoMap=null,e.color.set(16777215),e.roughness=.86,e.onBeforeCompile=s=>{Object.assign(s.uniforms,a),s.defines={...s.defines,...t?{MT_ROCK_ONLY:1}:{MT_HALF_GAUGE:Ao}},e.name==="MT_mountain"&&(s.defines.MT_FALLEN_STONES=1),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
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
          vLandNormal = inverseTransformDirection(transformedNormal,viewMatrix);`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+Xi+Pn+Ho+M0).replace("#include <color_fragment>",`#include <color_fragment>
          vec3 reliefNormal;
          // Exposed gravel in the rill bank ribbon uses a warm marker tint.
          float riverLip=smoothstep(.24,.343,diffuseColor.r-diffuseColor.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),riverLip);
          diffuseColor.rgb *= geology(vLandPosition,normalize(vLandNormal),${t?"true":"false"},riverLip,reliefNormal);`).replace("#include <normal_fragment_maps>","normal=normalize(mat3(viewMatrix)*reliefNormal);")},e.customProgramCacheKey=()=>t?"mountain":"landscape"}apply(e,t=!0,a=!1){const s=[],o=new Set,n=new Set,l=new Set(this.cache.values()),r=new Set(this.textures.values());e.traverse(c=>{if((c.userData.towerHall||c.userData.hallows)&&c.traverse(f=>f.layers.enable(hs)),!(c instanceof Pe))return;const h=Array.isArray(c.material)?c.material:[c.material],d=h.map(f=>this.get(f.name));d.some(f=>f.name==="MT_copse")&&F0(c.geometry),h.forEach(f=>{if(!l.has(f)){o.add(f);for(const p of Object.values(f))p&&typeof p=="object"&&"isTexture"in p&&p.isTexture&&n.add(p)}}),c.material=Array.isArray(c.material)?d:d[0],d.every(f=>f.name==="MT_terrain")&&(c.renderOrder=3),d.some(f=>f.name==="MT_anor")&&c.layers.disable(hs),c.castShadow=t&&!d.some(f=>/terrain|water|rill/.test(f.name)),c.receiveShadow=!0,(c.castShadow||a&&!d.some(f=>/terrain|water|rill/.test(f.name)))&&!d.some(f=>f.name==="MT_canopy"||f.name==="MT_bough")&&c.layers.enable(1),d.some(f=>f.name==="MT_water"||f.name==="MT_rill")||(c.layers.enable(2),c.layers.enable(Fo),d.some(f=>f.name==="MT_canopy")?c.layers.enable(4):d.some(f=>f.name==="MT_bough")?c.layers.enable(6):a&&c.layers.enable(3)),c.frustumCulled=!0,c.geometry.userData.drawCells?s.push(c):c.geometry.boundingSphere||c.geometry.computeBoundingSphere()}),s.forEach(z0),o.forEach(c=>c.dispose()),n.forEach(c=>{r.has(c)||c.dispose()})}async ready(){await Promise.allSettled(this.pending)}dispose(){this.cache.forEach(e=>e.dispose()),this.textures.forEach(e=>e.dispose())}}class gd extends Error{constructor(e,t){super(t),this.path=e,this.name="AssetError"}}class vd{loader=new jh().setMeshoptDecoder(g0);pending=new Map;disposed=!1;loaded=new Map;async load(e,t){if(this.disposed)throw new DOMException("The asset library is closed.","AbortError");const a=this.loaded.get(e);if(a)return t?.(1,1),a;const s=this.pending.get(e);if(s)return s.task;const o=new AbortController,n=this.fetch(e,o,t);this.pending.set(e,{task:n,controller:o});try{return await n}finally{this.pending.get(e)?.task===n&&this.pending.delete(e)}}async fetch(e,t,a){const s=setTimeout(()=>t.abort("timeout"),45e3);try{const o=await fetch(Zt(e),{signal:t.signal});if(!o.ok)throw new Error(`HTTP ${o.status}`);const n=Number(o.headers.get("content-length"))||0,l=o.body?.getReader();let r;if(l){let d=0,f=n>0&&n<=64*1024*1024?n:65536,p=new Uint8Array(f);for(;;){const u=await l.read();if(u.done)break;const w=d+u.value.byteLength;if(w>f){f=Math.max(f*2,w);const g=new Uint8Array(f);g.set(p),p=g}p.set(u.value,d),d+=u.value.byteLength,a?.(d,n||d*1.2)}r=d===f?p.buffer:p.buffer.slice(0,d)}else r=await o.arrayBuffer();const h=(await this.loader.parseAsync(r,Zt("assets/"))).scene;if(t.signal.aborted||this.disposed)throw this.disposeRoot(h),new DOMException("The asset request was cancelled.","AbortError");return h.name=e,this.loaded.set(e,h),a?.(1,1),h}catch(o){throw t.signal.reason==="release"||t.signal.reason==="dispose"?new DOMException("The asset request was cancelled.","AbortError"):new gd(e,o instanceof Error?o.message:"Could not load the scene file.")}finally{clearTimeout(s)}}release(e){const t=this.pending.get(e);t&&(this.pending.delete(e),t.controller.abort("release"));const a=this.loaded.get(e);a&&(a.removeFromParent(),this.disposeRoot(a),this.loaded.delete(e))}disposeRoot(e){const t=new Set,a=new Set,s=new Set;e.traverse(o=>{if(o instanceof Pe){o instanceof Le&&o.dispose(),t.add(o.geometry);for(const n of Array.isArray(o.material)?o.material:[o.material]){const l=n;if(!(l.userData.runtimeShared||a.has(l))){a.add(l);for(const r of Object.values(l))r&&typeof r=="object"&&"isTexture"in r&&r.isTexture&&s.add(r)}}}}),t.forEach(o=>o.dispose()),a.forEach(o=>o.dispose()),s.forEach(o=>o.dispose())}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.pending.values())e.controller.abort("dispose");this.pending.clear();for(const e of[...this.loaded.keys()])this.release(e)}}}function Un(i,e,t){const a=i.clone();return a.onBeforeCompile=(s,o)=>{i.onBeforeCompile(s,o),s.uniforms.uDetail=e,s.uniforms.uNearDistrict={value:t},s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
uniform float uDetail; uniform bool uNearDistrict;`),s.fragmentShader=s.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
      float lodNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if ((lodNoise >= uDetail) == uNearDistrict) discard;
    `)},a.customProgramCacheKey=()=>i.customProgramCacheKey()+"-district",a}function bd(i,e,t,a,s,o,n){const l=Math.atan2(i.z,i.x),r=Math.max(s-i.y,0,i.y-o),c=n?.[0]??(a?-2.28:0),h=n?.[1]??(a?0:2.28),d=l>=c&&l<=h?[l]:[c,h];return Math.min(...d.map(f=>{const p=Math.max(e,Math.min(t,i.x*Math.cos(f)+i.z*Math.sin(f)));return Math.hypot(i.x-p*Math.cos(f),r,i.z-p*Math.sin(f))}))}class wd{constructor(e,t,a,s,o,n){this.root=t,this.assets=a,this.materials=s,this.onError=n,this.sectors=e.sectors.map(l=>{const r=[];o.traverse(p=>{p.userData.sector===l.id&&r.push(p)});const c=l.lods.find(p=>p.kind==="high").url,h=e.decodedBytes?.[c]??(e.assetBytes?.[c]??1048576)*4,d={definition:l,low:r,bounds:new It(new F().fromArray(l.bounds.min),new F().fromArray(l.bounds.max)),loading:!1,requestId:0,failed:!1,since:0,bytes:h,inner:e.levels[l.level]?.radius??0,outer:e.levels[l.level-1].radius,fade:{value:0}},f=new Map;return r.forEach(p=>this.dissolve(p,d,!1,f)),f.forEach(p=>this.residentMaterials.add(p)),this.distanceEntries.push({s:d,distance:1/0}),d})}sectors;active=0;task;loadedCountValue=0;budget=24*1048576;threshold=155;maxLoaded=5;lastUpdate=0;lastPosition=new F;residentMaterials=new Set;disposed=!1;onChange=()=>{};distanceEntries=[];desiredSet=new Set;async prepareFittings(e,t=[]){const a=new Set(["MT_gold","MT_wood","MT_metal","MT_patina","MT_glaze","MT_produce"]),s=new Ft,o=new xi(1,1);o.setAttribute("color",new me(new Float32Array(16).fill(1),4));for(const r of t)s.add(new Pe(o,r));const n=[],l=r=>{const c=new Le(o,r,1);n.push(c),s.add(c)};for(const r of this.residentMaterials)if(a.delete(r.name)&&l(r),!a.size)break;for(const r of a){const c=Un(this.materials.get(r),{value:1},!0);this.residentMaterials.add(c),l(c)}try{s.children.length&&await e(s)}finally{for(const r of n)r.dispose();o.dispose()}}get loadedCount(){return this.loadedCountValue}get loadingCount(){return this.active}get settled(){if(this.active||!this.lastUpdate)return!1;for(const e of this.sectors)if(!e.failed){if(this.desiredSet.has(e)){if(!e.high||e.fade.value<1)return!1}else if(e.high)return!1}return!0}get geometryBytes(){let e=0;for(const t of this.sectors)t.high&&(e+=t.bytes);return e}get limitBytes(){return this.budget}setQuality(e){this.threshold=e==="high"?300:155,this.maxLoaded=e==="low"?0:e==="high"?8:5,this.budget=(e==="low"?0:e==="high"?42:24)*1048576,this.lastUpdate&&this.update(this.lastPosition)}update(e){if(this.disposed)return;const t=performance.now(),a=this.lastUpdate?Math.min(1,(t-this.lastUpdate)/480):1;this.lastUpdate=t,this.lastPosition.copy(e);const s=this.distanceEntries;for(const r of s){const c=r.s,h=bd(e,c.inner,c.outer,c.definition.id.includes("-north"),c.bounds.min.y,c.bounds.max.y,c.definition.angles);r.distance=Math.max(0,h-(c.high||c.loading?12:0))}s.sort((r,c)=>r.distance-c.distance);const o=this.desiredSet;o.clear();let n=this.budget;for(const{s:r,distance:c}of s){if(o.size>=this.maxLoaded||c>this.threshold)break;r.bytes>n||(o.add(r),n-=r.bytes)}for(const{s:r,distance:c}of s){const h=o.has(r);if(h?r.since||(r.since=t):(r.since=0,r.loading&&this.cancelLoad(r)),!r.high)continue;const d=r.fade.value;r.fade.value=!this.maxLoaded||c>this.threshold*1.6?0:Math.max(0,Math.min(1,d+(h?a:-a)));const f=r.fade.value>0,p=r.fade.value<1;r.high.visible=f;for(const u of r.low)u.visible=p;!f&&!h?this.releaseSector(r):(d>0!==f||d<1!==p)&&this.onChange()}for(let r=s.length-1;r>=0&&(this.geometryBytes>this.budget||this.loadedCount>this.maxLoaded);r--){const c=s[r].s;c.high&&!o.has(c)&&this.releaseSector(c)}if(this.active)return;const l=this.geometryBytes;for(const{s:r,distance:c}of s)if(!(!o.has(r)||r.high||r.loading||r.failed)){if(l+r.bytes>this.budget||this.loadedCount>=this.maxLoaded||c>24&&t-r.since<120)return;this.task=this.refine(r);return}}dissolve(e,t,a,s=new Map){return e.traverse(o=>{if(!(o instanceof Pe))return;const l=(Array.isArray(o.material)?o.material:[o.material]).map(r=>{const c=s.get(r);if(c)return c;const h=Un(r,t.fade,a);return s.set(r,h),h});o.material=Array.isArray(o.material)?l:l[0]}),s}highUrl(e){return e.definition.lods.find(t=>t.kind==="high").url}cancelLoad(e){e.loading&&(e.requestId++,e.loading=!1,this.assets.release(this.highUrl(e)))}releaseSector(e){e.high&&(e.low.forEach(t=>t.visible=!0),e.high.visible=!1,e.highMaterials?.forEach(t=>t.dispose()),e.highMaterials=void 0,this.assets.release(this.highUrl(e)),e.high=void 0,e.fade.value=0,this.loadedCountValue--,this.onChange())}async refine(e,t=!1){if(this.disposed||e.loading||e.high||!this.maxLoaded||this.active||!this.desiredSet.has(e)||this.geometryBytes+e.bytes>this.budget)return;const a=++e.requestId;e.loading=!0,this.active++;try{const s=await this.assets.load(this.highUrl(e));if(this.disposed||a!==e.requestId)return;this.materials.apply(s),e.highMaterials=[...this.dissolve(s,e,!0).values()],e.high=s,e.failed=!1,s.visible=!1,this.root.add(s),this.loadedCountValue++,this.onChange()}catch(s){if(this.disposed||a!==e.requestId||s instanceof DOMException&&s.name==="AbortError")return;if(this.assets.release(this.highUrl(e)),e.failed=!0,t)throw s;this.onError(`${e.definition.name} could not be refined. Its distant view is still available.`,async()=>{for(;this.active&&this.task;)await this.task;e.failed=!1,this.desiredSet.has(e)&&(this.task=this.refine(e,!0),await this.task)})}finally{this.disposed||(this.active--,a===e.requestId&&(e.loading=!1))}}dispose(){if(!this.disposed){this.disposed=!0;for(const e of this.sectors)this.cancelLoad(e),this.releaseSector(e);this.active=0,this.residentMaterials.forEach(e=>e.dispose()),this.residentMaterials.clear(),this.onChange=()=>{}}}}class Gn{constructor(e,t,a,s,o,n="The Tower Hall furnishings could not be loaded."){this.definition=e,this.assets=t,this.attach=a,this.changed=s,this.onError=o,this.failure=n,this.centre=new F().fromArray(e.centre)}centre;generation=0;state="away";disposed=!1;get loading(){return this.state==="loading"}distance(e){const t=this.definition.halfSize;return t?Math.hypot(Math.max(0,Math.abs(e.x-this.centre.x)-t[0]),Math.max(0,Math.abs(e.y-this.centre.y)-t[1]),Math.max(0,Math.abs(e.z-this.centre.z)-t[2])):this.centre.distanceTo(e)}approaching(e){return this.distance(e)<=this.definition.enter}update(e){if(this.disposed)return;const t=this.distance(e);if(t>this.definition.leave)this.state!=="away"&&this.release();else if(t<=this.definition.enter&&this.state==="away")return this.request()}async request(e=!1){const t=++this.generation;this.state="loading";try{const a=await this.assets.load(this.definition.url);if(t!==this.generation)return;this.attach(a),this.state="ready",this.changed()}catch(a){if(t!==this.generation)return;if(this.assets.release(this.definition.url),this.state="failed",e)throw a;this.onError(this.failure,async()=>{this.state==="failed"&&await this.request(!0)})}}release(){this.generation++;const e=this.state==="ready";this.state="away",this.assets.release(this.definition.url),e&&this.changed()}dispose(){this.disposed=!0,this.release()}}const xd=[17,14.5],yd=[122,29.5],kd=[117,10.2],Md=[33,3.35],Td={morning:xd,daylight:yd,evening:kd,night:Md},Sd=-111280,zd=-126880,Ad=[112,120],Ed=[1280,2048],Pd=1e5,Dd=[[887,385],[902,399],[920,412],[941,431],[954,446],[961,463],[972,469],[978,487],[984,504],[989,536],[990,561]],Ld=[[954,651],[953,668],[955,698],[968,717],[978,731],[980,753],[979,791],[974,816],[961,838]],pt={west:Sd,north:zd,step:Ad,size:Ed,reach:Pd,riverNorth:Dd,riverSouth:Ld},Rd=[952,615],_d=160934.4,Cd=329,jd=32080,Fd=-139264,Nd=[64,72],Od=[1536,4096],Id=[[1053,339,1290],[1067,359,2060],[1051,388,2380],[1063,415,2650],[1075,434,2170],[1098,468,3130],[1107,492,2740],[1098,516,3050],[1110,527,2640],[1112,538,2080],[1111,559,2540],[1107,587,2890],[1116,611,2300],[1145,630,3190],[1179,652,2910],[1183,676,2590],[1202,711,3030],[1224,763,2570],[1191,809,2830],[1210,843,3030],[1202,894,2460],[1188,927,2190],[1169,979,1430]],Ce={originPixel:Rd,metresPerSquare:_d,squarePixels:Cd,west:jd,north:Fd,step:Nd,size:Od,survey:Id},os=256,Vs=240,fr=[4,2,1],[Rt,Eo,ut,At]=No.bounds,is=fr.map(i=>({first:0,count:6*(os/i)*(Vs/i)}));for(let i=1;i<is.length;i++)is[i].first=is[i-1].first+is[i-1].count;function Hd(){const i=new yi,e=new Float32Array((Vs+1)*(os+1)*3);let t=0;for(let s=0;s<=Vs;s++){const o=s/Vs,n=pt.reach*(.095*o+.905*o*o);for(let l=0;l<=os;l++)e[t++]=l/os,e[t++]=o,e[t++]=n}const a=new Uint16Array(is.reduce((s,o)=>s+o.count,0));for(const[s,o]of fr.entries()){t=is[s].first;for(let n=Vs;n>0;n-=o)for(let l=0;l<os;l+=o){const r=n*(os+1)+l,c=r-o*(os+1);a[t++]=r,a[t++]=c,a[t++]=r+o,a[t++]=c,a[t++]=c+o,a[t++]=r+o}}return i.setAttribute("position",new jt(e,3)),i.setIndex(new jt(a,1)),i.instanceCount=3,i}const bs=192,Vn=i=>pt.reach*(.095*i+.905*i*i);class Ud{active=new Int32Array(bs);screen=new he;frustum=new Nt;box=new It;divisions=1;detail=0;update(e,t){const a=Math.abs(e.projectionMatrix.elements[5]);this.detail=Math.log2(Math.max(1,a/3.25));let s=a<3.85?1:a<7.7?4:a<18?8:a<42?16:32;this.screen.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse);const o=this.frustum.setFromProjectionMatrix(this.screen,e.coordinateSystem,e.reversedDepth).planes,n=e.matrixWorld.elements,l=n[12],r=n[14],{min:c,max:h}=this.box,d=()=>{const w=Math.max(Math.abs(l-c.x),Math.abs(l-h.x)),g=Math.max(Math.abs(r-c.z),Math.abs(r-h.z));c.y=-331-(w*w+g*g)/12742e3,h.y=4270;for(let v=0;v<4;v++){const{normal:m,constant:b}=o[v];if((m.x>=0?h.x:c.x)*m.x+(m.y>=0?h.y:c.y)*m.y+(m.z>=0?h.z:c.z)*m.z+b<0)return!1}return!0};let f;do{f=0;for(let w=s-1;w>=0&&f<=bs;w--){const g=Vn(w/s),v=Vn((w+1)/s);for(let m=0;m<3;m++)for(let b=0;b<s;b++){const x=b/s,M=(b+1)/s;m?(c.x=Rt-v+(Eo+64-Rt+v)*x,h.x=Rt-g+(Eo+64-Rt+g)*M,c.z=m===1?ut-v:At+g-85,h.z=m===1?ut-g+85:At+v):(c.x=Rt-v,h.x=Rt-g+85,c.z=ut+(At-ut)*x+(2*x-1)*(x<.5?v:g),h.z=ut+(At-ut)*M+(2*M-1)*(M<.5?g:v)),(s===1||d())&&(f<bs&&(this.active[f]=(w*3+m)*s+b),f++)}}f>bs&&(s/=2)}while(f>bs);this.divisions=s;const{first:p,count:u}=is[s>1?1:a<1.14?0:a<2.65?1:2];t.setDrawRange(p,u),t.instanceCount=f}}const qn=Ce.metresPerSquare/Ce.squarePixels,$n=([i,e])=>[(i-Ce.originPixel[0])*qn,(e-Ce.originPixel[1])*qn],_t=[...pt.riverNorth.map($n),[lt(ut),ut],[lt(At),At],...pt.riverSouth.map($n)],vt=i=>i.toFixed(5),Bn=_t.map(([i,e],t)=>{if(t===0||t===_t.length-1||e===ut||e===At)return 0;const a=(i-_t[t-1][0])/(e-_t[t-1][1]),s=(_t[t+1][0]-i)/(_t[t+1][1]-e);return a*s>0?2*a*s/(a+s):0}),Gd=`vec2 riverBeyond(float z){
  vec2 p=vec2(${vt(_t[0][0])},0.);
  ${_t.slice(1).map(([i,e],t)=>{const[a,s]=_t[t],o=Bn[t],n=Bn[t+1];return`{
      float t=clamp((z-(${vt(s)}))/${vt(e-s)},0.,1.);
      p.x+=(${vt(i-a)})*t*t*(3.-2.*t)+t*(t-1.)*((t-1.)*(${vt(o*(e-s))})+t*(${vt(n*(e-s))}));
      p.y+=(${vt(6*(i-a)/(e-s))})*t*(1.-t);
      p.y+=step(${vt(s)},z)*(1.-step(${vt(e)},z))*((t-1.)*(3.*t-1.)*(${vt(o)})+t*(3.*t-2.)*(${vt(n)}));
    }`}).join("")}
  return p;
}`,pr=`
uniform sampler2D country;
varying vec3 line;
varying vec2 coord;
const vec2 origin=vec2(${pt.west}.,${pt.north}.);
const vec2 extent=vec2(${pt.size[0]*pt.step[0]}.,${pt.size[1]*pt.step[1]}.);
float altitude(vec2 uv){
  float h=textureLod(country,uv,0.).r;
  return h*h*4080.;
}
`,ur=`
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
  float join=smoothstep(70.,239.,h)*smoothstep(180.,710.,${Eo}.-p.x);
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
}`,Vd=`
${pr}
${Ho}
${ur}
uniform ivec4 tileList[${bs/4}];
uniform int tiles;
void main(){
  int tile=tileList[gl_InstanceID/4][gl_InstanceID%4];
  int face=(tile/tiles)%3;
  float q=(float(tile/(3*tiles))+position.y)/float(tiles);
  float d=tiles==1?position.z:${pt.reach}.*q*(.095+.905*q);
  float remaining=1.-smoothstep(0.,241.,d);
  float t=(float(tile%tiles)+position.x)/float(tiles);
  vec2 p=face==0?
    vec2(${Rt}.-d,mix(${ut}.-d,${At}.+d,t)):
    vec2(mix(${Rt}.-d,${Eo}.+64.,t),face==1?${ut}.-d:${At}.+d);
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
  ${Ba}
}
`,qd=`
${pr}
${Ja}
${Io}
${Ho}
${ur}
${Gd}
uniform sampler2D meadow,gravel;
${jo}
${lr}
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
  float periphery=max(${Rt}.-p.x,max(${ut}.-p.y,p.y-${At}.));
  float end=smoothstep(61000.,${pt.reach}.,periphery);
  gl_FragColor=vec4(mix(terrain,farAir,end),1.);
}
`;function $d(i,e,t,a){e.flipY=!1,e.anisotropy=1,e.wrapS=e.wrapT=Xs;const s=new Ud,o=new Ht({name:"Anórien and the vales of Gondor",vertexShader:Vd,fragmentShader:qd,uniforms:{tiles:{value:1},tileList:{value:s.active},countryDetail:{value:0},...i.lightUniforms,cloudMap:i.cloudMap,cloudStrength:i.cloudStrength,riverLight:i.riverLight,flowTime:i.time,skyMap:i.skyMap,skyAngles:i.skyAngles,cumulusMap:i.cumulusMap,country:{value:e},meadow:{value:t},gravel:{value:a}},depthWrite:!1,side:Ke}),n=Hd(),l=new Pe(n,o);return l.name="The outer ridges, Anduin and Emyn Arnen",l.renderOrder=10002,l.frustumCulled=!1,l.layers.enable(2),l.onBeforeRender=(r,c,h)=>{s.update(h,n),o.uniforms.tiles.value=s.divisions,o.uniforms.countryDetail.value=s.detail},l}const Wn=Ce.metresPerSquare/Ce.squarePixels,[Bd,Wd]=Ce.originPixel;Ce.survey.map(([i,e,t])=>[(i-Bd)*Wn,(e-Wd)*Wn,t]);const kt=128,Uo=Ce.size[0]/kt,Kt=Ce.size[1]/kt,mr=Uo*Kt,Ss=Ce.step[0]*kt,rs=Ce.step[1]*kt;new It(new F(Ce.west,0,Ce.north),new F(Ce.west+Uo*Ss,4080,Ce.north+Kt*rs));const Kd=[8,4,2,1],ls=Kd.map(i=>({step:i,first:0,count:6*(kt/i)**2}));for(let i=1;i<ls.length;i++)ls[i].first=ls[i-1].first+ls[i-1].count;function Yd(){const i=kt+1,e=new Float32Array(i*i*3);for(let s=0;s<=kt;s++)for(let o=0;o<=kt;o++){const n=(s*i+o)*3;e[n]=(kt-o)*Ce.step[0],e[n+2]=s*Ce.step[1]}const t=new Uint16Array(ls.reduce((s,o)=>s+o.count,0));for(const{first:s,step:o}of ls){let n=s;for(let l=0;l<kt;l+=o)for(let r=0;r<kt;r+=o){const c=r*i+l,h=c+i*o;t[n++]=c,t[n++]=c+o,t[n++]=h,t[n++]=h,t[n++]=c+o,t[n++]=h+o}}const a=new yi;return a.setAttribute("position",new jt(e,3)),a.setIndex(new jt(t,1)),a.computeBoundingBox(),a}class Xd{active=new Int32Array(mr);clip=new he;frustum=new Nt;update(e,t){const a=e.matrixWorld.elements,s=a[12],o=a[14],n=Math.floor((o-Ce.north)/rs);this.clip.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse);const l=this.frustum.setFromProjectionMatrix(this.clip,e.coordinateSystem,e.reversedDepth).planes;let r=0;const c=(p,u)=>{const w=Ce.west+p*Ss,g=Ce.north+u*rs,v=s-w-Ss/2,m=o-g-rs/2,b=Math.hypot(v,m),x=6170;if(b>149e3+x)return;const M=-((b+x)**2)/12742e3,y=4080-Math.max(0,b-x)**2/12742e3;for(let z=0;z<4;z++){const T=l[z],S=T.normal;if((S.x>=0?w+Ss:w)*S.x+(S.y>=0?y:M)*S.y+(S.z>=0?g+rs:g)*S.z+T.constant<0)return}this.active[r++]=p*Kt+u};for(let p=Uo-1;p>=0;p--){for(let u=0;u<Math.min(Kt,n);u++)c(p,u);for(let u=Kt-1;u>=Math.max(0,n);u--)c(p,u)}const h=Math.abs(e.projectionMatrix.elements[5])*(s>23500?2.76:s>15200?1.75:1),{first:d,count:f}=ls[h<2.37?0:h<5.42?1:h<13.6?2:3];t.setDrawRange(d,f),t.instanceCount=r}}const gr=`
uniform sampler2D heightField;
const vec2 origin=vec2(${Ce.west}.,${Ce.north}.);
const vec2 extent=vec2(${Ss*Uo}.,${rs*Kt}.);
float levelAt(vec2 st){
  float t=textureLod(heightField,st,0.).r;
  return 4080.*t*t;
}
`,Qd=`
${gr}
uniform ivec4 activeTiles[${mr/4}];
varying vec3 line;
varying vec2 st;
void main(){
  int tile=activeTiles[gl_InstanceID/4][gl_InstanceID%4];
  vec2 base=vec2(float(tile/${Kt}),float(tile%${Kt}))*vec2(${Ss}.,${rs}.);
  st=(base+position.xz)/extent;
  vec2 p=origin+extent*st;
  // A short underlap with the east edge prevents a daylight slit
  // between the streamed world and this more distant representation.
  float seam=1.-smoothstep(0.,216.,st.x*extent.x);
  line=vec3(p.x-348.*seam,levelAt(st)-196.*seam,p.y)-cameraPosition;
  line.y-=dot(line.xz,line.xz)/12742000.;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*line,1.);
  gl_Position=clip;
  ${Ba}
}`,Zd=`
${gr}
${Co}
${Io}
${Ho}
uniform sampler2D meadow,gravel;
${jo}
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
}`;function Jd(i,e,t,a){e.flipY=!1,e.anisotropy=1,e.wrapS=e.wrapT=Xs;const s=new Xd,o=new Ht({name:"Ephel Duath · atmospheric horizon",vertexShader:Qd,fragmentShader:Zd,uniforms:{cloudMap:i.cloudMap,cloudStrength:i.cloudStrength,...i.lightUniforms,heightField:{value:e},meadow:{value:t},gravel:{value:a},activeTiles:{value:s.active}},depthWrite:!1,side:Ke}),n=Yd(),l=new Pe(n,o);return l.name="Ephel Duath beyond Ithilien",l.renderOrder=10001,l.frustumCulled=!1,l.layers.enable(2),l.onBeforeRender=(r,c,h)=>s.update(h,n),l}const e1=`// Stereographic coordinates keep the stars fixed on the sky as the eye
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
`,t1={morning:{key:16764048,strength:5.35,sky:11589109,ground:11245180,ambient:1.02,horizon:12835309},daylight:{key:16771015,strength:6.59,sky:11589109,ground:11245180,ambient:1.19,horizon:12835309},evening:{key:16756328,strength:5.17,sky:9479897,ground:9859423,ambient:.99,horizon:16042143},night:{key:12045567,strength:1.08,sky:9546481,ground:8949679,ambient:.52,horizon:3952764}},s1=`
varying vec3 vDirection;
void main(){
  vDirection=position;
  // A rotation-only sky works in both the eye and the reflected camera.
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p;
  ${Ba}
}`,o1=`
varying vec3 vDirection;
${Ja}
${en}
${e1}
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
}`;class a1{sun=new Va;hemisphere=new ui;sky;light=new Hc;country;east;preset="daylight";revision=0;districtDirty=!1;closeToGround=!1;anchor=new F(0,110,0);skies;skyVersion=0;bankVersion=0;shadeVersion=0;focus=new F;landscapeRevision=0;region;hallRevision=0;constructor(e,t){this.skies={day:t("morning-sky"),dusk:t("dusk-sky")},this.light.cumulusMap.value=t("cumulus"),this.light.cumulusMap.value.premultiplyAlpha=!0;for(const r of[...Object.values(this.skies),this.light.cumulusMap.value])r.wrapT=Xs;this.country=$d(this.light,t("country"),t("meadow-color",!0),t("scree-color",!0)),this.east=Jd(this.light,t("ephel"),t("meadow-color",!0),t("scree-color",!0));const a=r=>{const c=t(r);return c.generateMipmaps=c.flipY=!1,c.minFilter=yo,c.anisotropy=1,c};this.light.cumulusShade.value=a("cumulus-shade");const s=a("river-light");s.wrapS=s.wrapT=Xs,this.light.riverLight.value=s,this.light.hallTransfer.value=a("hall-light"),this.light.cityTransfer.value=a("city-light");const o=a("lamplight");o.minFilter=o.magFilter=Lo,this.light.lamplight.value=o;const n=new Ht({vertexShader:s1,fragmentShader:o1,uniforms:{...this.light},side:pl,depthWrite:!1,blending:Ia});this.sky=new Pe(new ul(1,32,20),n),this.sky.frustumCulled=!1,this.sky.name="Sky hemisphere",this.sky.renderOrder=1e4;for(const r of[this.sky,this.hemisphere,this.sun])r.layers.enable(2),r.layers.enable(hs),r.layers.enable(Fo);this.east.layers.enable(hs),this.country.layers.enable(hs),e.add(this.country,this.east,this.sky,this.hemisphere,this.sun,this.sun.target),this.sun.castShadow=!0;const l=this.sun.shadow;l.camera.left=l.camera.bottom=-432,l.camera.right=l.camera.top=432,l.camera.near=2,l.camera.far=3300,l.normalBias=.13,l.bias=-35e-6,l.radius=1.5,l.autoUpdate=!1,this.setPreset("daylight")}setQuality(e){const t=e==="high"?4096:e==="balanced"?3072:1536,a=this.sun.shadow;a.mapSize.x!==t&&(a.mapSize.set(t,t),a.normalBias=410/t,a.map?.dispose(),a.map=null,this.landscapeChanged())}setPreset(e){this.preset=e;const t=e==="evening",a=e==="night",s=this.light,o=t1[e],n=t?this.skies.dusk:this.skies.day;this.skyVersion=n.version,this.bankVersion=s.cumulusMap.value.version,this.shadeVersion=s.cumulusShade.value.version,s.skyMap.value=n,s.dusk.value=t?1:0,s.night.value=a,a?s.fillTint.value.setRGB(.091,.123,.234):s.fillTint.value.setScalar(1),s.horizon.value.set(o.horizon),this.sun.color.set(o.key),this.sun.intensity=o.strength,s.sunTint.value.copy(this.sun.color).multiplyScalar(a?.098:1);const[l,r]=Td[e],c=J.degToRad(l);s.skyAngles.value.set(r/90,(t?4.6142578:47.878418)/90),s.sunDirection.value.set(Math.cos(c),Math.tan(J.degToRad(r)),Math.sin(c)).normalize(),this.hemisphere.groundColor.set(o.ground),this.hemisphere.color.set(o.sky),this.hemisphere.intensity=o.ambient,this.placeSun()}placeSun(e=!1){this.sun.target.position.copy(this.anchor),this.sun.position.copy(this.anchor).addScaledVector(this.light.sunDirection.value,1650),e?this.shadowsChanged():this.landscapeChanged()}update(e,t){this.light.time.value=t;const a=this.light.skyMap.value,s=this.light.cumulusMap.value,o=this.light.cumulusShade.value;a&&s&&o&&(this.skyVersion!==a.version||this.bankVersion!==s.version||this.shadeVersion!==o.version)&&(this.skyVersion=a.version,this.bankVersion=s.version,this.shadeVersion=o.version,this.hallRevision++,this.shadowsChanged());const n=e.position;if(n.x*n.x+n.z*n.z<1870*1870){if(this.anchor.x===0&&this.anchor.z===0)return;this.anchor.set(0,110,0)}else{const l=J.clamp(85+Math.max(0,n.y)*1.55,84,1220);if(e.getWorldDirection(this.focus).multiplyScalar(l).add(n),this.focus.y=J.clamp(this.focus.y,28,350),this.focus.distanceToSquared(this.anchor)<45796)return;this.anchor.copy(this.focus).multiplyScalar(1/64).round().multiplyScalar(64)}this.placeSun(!0)}landscapeChanged(){this.landscapeRevision++,this.shadowsChanged()}districtChanged(){this.districtDirty=!0}settleDistricts(){this.districtDirty&&this.shadowsChanged()}shadowsChanged(){this.districtDirty=!1,this.sun.shadow.needsUpdate=!0,this.revision++}dispose(){this.country.removeFromParent(),this.country.geometry.dispose(),this.country.material.dispose(),this.east.removeFromParent(),this.east.geometry.dispose(),this.east.material.dispose(),this.sky.removeFromParent(),this.hemisphere.removeFromParent(),this.sun.removeFromParent(),this.sun.target.removeFromParent(),this.sky.geometry.dispose(),this.sky.material.dispose(),this.sun.dispose()}}class n1{constructor(e=new F(0,0,0),t=new F(0,1,0),a=1){this.start=e,this.end=t,this.radius=a}clone(){return new this.constructor().copy(this)}set(e,t,a){return this.start.copy(e),this.end.copy(t),this.radius=a,this}copy(e){return this.start.copy(e.start),this.end.copy(e.end),this.radius=e.radius,this}getCenter(e){return e.copy(this.end).add(this.start).multiplyScalar(.5)}translate(e){return this.start.add(e),this.end.add(e),this}intersectsBox(e){return Qo(this.start.x,this.start.y,this.end.x,this.end.y,e.min.x,e.max.x,e.min.y,e.max.y,this.radius)&&Qo(this.start.x,this.start.z,this.end.x,this.end.z,e.min.x,e.max.x,e.min.z,e.max.z,this.radius)&&Qo(this.start.y,this.start.z,this.end.y,this.end.z,e.min.y,e.max.y,e.min.z,e.max.z,this.radius)}}function Qo(i,e,t,a,s,o,n,l,r){return(s-i<r||s-t<r)&&(i-o<r||t-o<r)&&(n-e<r||n-a<r)&&(e-l<r||a-l<r)}const Rs=new F,_s=new F,io=new F,Cs=new F,Tt=new Ga,Zo=new ki,i1=new ki,ro=new Et,js=new n1,r1=new F,l1=new F,c1=new F,h1=1e-10;function d1(i,e,t=null,a=null){const s=r1.copy(i.end).sub(i.start),o=l1.copy(e.end).sub(e.start),n=c1.copy(e.start).sub(i.start),l=s.dot(o),r=s.dot(s),c=o.dot(o),h=o.dot(n),d=s.dot(n);let f,p;const u=r*c-l*l;if(Math.abs(u)<h1){const w=-h/c,g=(l-h)/c;Math.abs(w-.5)<Math.abs(g-.5)?(f=0,p=w):(f=1,p=g)}else f=(h*l+d*c)/u,p=(f*l-h)/c;p=Math.max(0,Math.min(1,p)),f=Math.max(0,Math.min(1,f)),t&&t.copy(s).multiplyScalar(f).add(i.start),a&&a.copy(o).multiplyScalar(p).add(e.start)}class nn{constructor(e){this.box=e,this.bounds=new It,this.layers=new ml,this.trianglesPerLeaf=8,this.maxLevel=16,this.subTrees=[],this.triangles=[]}addTriangle(e){return this.bounds.min.x=Math.min(this.bounds.min.x,e.a.x,e.b.x,e.c.x),this.bounds.min.y=Math.min(this.bounds.min.y,e.a.y,e.b.y,e.c.y),this.bounds.min.z=Math.min(this.bounds.min.z,e.a.z,e.b.z,e.c.z),this.bounds.max.x=Math.max(this.bounds.max.x,e.a.x,e.b.x,e.c.x),this.bounds.max.y=Math.max(this.bounds.max.y,e.a.y,e.b.y,e.c.y),this.bounds.max.z=Math.max(this.bounds.max.z,e.a.z,e.b.z,e.c.z),this.triangles.push(e),this}calcBox(){return this.box=this.bounds.clone(),this.box.min.x-=.01,this.box.min.y-=.01,this.box.min.z-=.01,this}split(e){if(!this.box)return;const t=[],a=_s.copy(this.box.max).sub(this.box.min).multiplyScalar(.5);for(let o=0;o<2;o++)for(let n=0;n<2;n++)for(let l=0;l<2;l++){const r=new It,c=Rs.set(o,n,l);r.min.copy(this.box.min).add(c.multiply(a)),r.max.copy(r.min).add(a),t.push(new nn(r))}let s;for(;s=this.triangles.pop();)for(let o=0;o<t.length;o++)t[o].box.intersectsTriangle(s)&&t[o].triangles.push(s);for(let o=0;o<t.length;o++){const n=t[o].triangles.length;n>this.trianglesPerLeaf&&e<this.maxLevel&&t[o].split(e+1),n!==0&&this.subTrees.push(t[o])}return this}build(){return this.calcBox(),this.split(0),this}getRayTriangles(e,t){for(let a=0;a<this.subTrees.length;a++){const s=this.subTrees[a];if(e.intersectsBox(s.box))if(s.triangles.length>0)for(let o=0;o<s.triangles.length;o++)t.indexOf(s.triangles[o])===-1&&t.push(s.triangles[o]);else s.getRayTriangles(e,t)}}triangleCapsuleIntersect(e,t){t.getPlane(Tt);const a=Tt.distanceToPoint(e.start)-e.radius,s=Tt.distanceToPoint(e.end)-e.radius;if(a>0&&s>0||a<-e.radius&&s<-e.radius)return!1;const o=Math.abs(a/(Math.abs(a)+Math.abs(s))),n=Rs.copy(e.start).lerp(e.end,o);if(t.containsPoint(n))return{normal:Tt.normal.clone(),point:n.clone(),depth:Math.abs(Math.min(a,s))};const l=e.radius*e.radius,r=Zo.set(e.start,e.end),c=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let h=0;h<c.length;h++){const d=i1.set(c[h][0],c[h][1]);if(d1(r,d,io,Cs),io.distanceToSquared(Cs)<l)return{normal:io.clone().sub(Cs).normalize(),point:Cs.clone(),depth:e.radius-io.distanceTo(Cs)}}return!1}triangleSphereIntersect(e,t){if(t.getPlane(Tt),!e.intersectsPlane(Tt))return!1;const a=Math.abs(Tt.distanceToSphere(e)),s=e.radius*e.radius-a*a,o=Tt.projectPoint(e.center,Rs);if(t.containsPoint(e.center))return{normal:Tt.normal.clone(),point:o.clone(),depth:Math.abs(Tt.distanceToSphere(e))};const n=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let l=0;l<n.length;l++){Zo.set(n[l][0],n[l][1]),Zo.closestPointToPoint(o,!0,_s);const r=_s.distanceToSquared(e.center);if(r<s)return{normal:e.center.clone().sub(_s).normalize(),point:_s.clone(),depth:e.radius-Math.sqrt(r)}}return!1}getSphereTriangles(e,t){for(let a=0;a<this.subTrees.length;a++){const s=this.subTrees[a];if(e.intersectsBox(s.box))if(s.triangles.length>0)for(let o=0;o<s.triangles.length;o++)t.indexOf(s.triangles[o])===-1&&t.push(s.triangles[o]);else s.getSphereTriangles(e,t)}}getCapsuleTriangles(e,t){for(let a=0;a<this.subTrees.length;a++){const s=this.subTrees[a];if(e.intersectsBox(s.box))if(s.triangles.length>0)for(let o=0;o<s.triangles.length;o++)t.indexOf(s.triangles[o])===-1&&t.push(s.triangles[o]);else s.getCapsuleTriangles(e,t)}}sphereIntersect(e){ro.copy(e);const t=[];let a,s=!1;this.getSphereTriangles(e,t);for(let o=0;o<t.length;o++)(a=this.triangleSphereIntersect(ro,t[o]))&&(s=!0,ro.center.add(a.normal.multiplyScalar(a.depth)));if(s){const o=ro.center.clone().sub(e.center),n=o.length();return{normal:o.normalize(),depth:n}}return!1}capsuleIntersect(e){js.copy(e);const t=[];let a,s=!1;this.getCapsuleTriangles(js,t);for(let o=0;o<t.length;o++)(a=this.triangleCapsuleIntersect(js,t[o]))&&(s=!0,js.translate(a.normal.multiplyScalar(a.depth)));if(s){const o=js.getCenter(new F).sub(e.getCenter(Rs)),n=o.length();return{normal:o.normalize(),depth:n}}return!1}rayIntersect(e){const t=[];let a,s,o=1e100;this.getRayTriangles(e,t);for(let n=0;n<t.length;n++){const l=e.intersectTriangle(t[n].a,t[n].b,t[n].c,!0,Rs);if(l){const r=l.sub(e.origin).length();o>r&&(s=l.clone().add(e.origin),o=r,a=t[n])}}return o<1e100?{distance:o,triangle:a,position:s}:!1}fromGraphNode(e){return e.updateWorldMatrix(!0,!0),e.traverse(t=>{if(t.isMesh===!0&&this.layers.test(t.layers)){let a,s=!1;t.geometry.index!==null?(s=!0,a=t.geometry.toNonIndexed()):a=t.geometry;const o=a.getAttribute("position");for(let n=0;n<o.count;n+=3){const l=new F().fromBufferAttribute(o,n),r=new F().fromBufferAttribute(o,n+1),c=new F().fromBufferAttribute(o,n+2);l.applyMatrix4(t.matrixWorld),r.applyMatrix4(t.matrixWorld),c.applyMatrix4(t.matrixWorld),this.addTriangle(new Mi(l,r,c))}s&&a.dispose()}}),this.build(),this}clear(){return this.box=null,this.bounds.makeEmpty(),this.subTrees.length=0,this.triangles.length=0,this}}const ns=20;function vr(i){const e=new DataView(i);if(i.byteLength<ns||e.getUint32(0,!0)!==826496077)throw new Error("The collision index is invalid.");const t=e.getUint32(4,!0);if(t!==1&&t!==2)throw new Error("The collision index version is unsupported.");const a=e.getUint32(8,!0),s=e.getUint32(12,!0),o=t===2?ns:16,n=t===2?Math.ceil(s/64):0,l=n?e.getUint32(16,!0):s*3,r=o+a*40+n*4+l*12+(n?s*3:0);if(!a||!s||l<n||l>s*3||r>256*1048576)throw new Error("Invalid collision index dimensions.");return{start:o,nodes:a,triangles:s,points:l,blocks:n,bytes:r}}function Kn({positions:i,blocks:e},t,a){if(e){const s=e.offsets[t>>>6],o=t*3;a.a.fromArray(i,(s+e.indices[o])*3),a.b.fromArray(i,(s+e.indices[o+1])*3),a.c.fromArray(i,(s+e.indices[o+2])*3)}else a.a.fromArray(i,t*9),a.b.fromArray(i,t*9+3),a.c.fromArray(i,t*9+6)}async function f1(i){const e=i.getReader(),t=[];let a;for(;t.length<2;){const r=await e.read();if(r.done)throw new Error("The collision index is missing.");const c=Math.min(2-t.length,r.value.length);t.push(...r.value.subarray(0,c)),a=r.value.subarray(c)}const s=new ReadableStream({start(r){r.enqueue(new Uint8Array(t)),a?.length&&r.enqueue(a),a=void 0},async pull(r){const c=await e.read();c.done?r.close():r.enqueue(c.value)},cancel:r=>e.cancel(r)}),o=t[0]===31&&t[1]===139?s.pipeThrough(new DecompressionStream("gzip")):s;let n=new Uint8Array(ns),l=0;if(await o.pipeTo(new WritableStream({write(r){if(l<ns){const c=Math.min(ns-l,r.length);if(n.set(r.subarray(0,c),l),l+=c,l<ns)return;const h=n;n=new Uint8Array(vr(h.buffer).bytes),n.set(h),r=r.subarray(c)}if(l+r.length>n.length)throw new Error("The collision index is too long.");n.set(r,l),l+=r.length}})),l!==n.length||l<ns)throw new Error("The collision index is incomplete.");return n.buffer}class p1{constructor(e,t=1.15){this.bounds=e,this.radius=t,this.sphere=new Et(new F,t)}ready=!1;octree=new nn;sphere;step=new F;triangles=[];closest=new F;separation=new F;contact={normal:new F,depth:0};hierarchy;stack=[];candidateIndices=[];triangle=new Mi;sight=new Ti;cell=new It;contacts=0;build(e){this.hierarchy=void 0,e.updateWorldMatrix(!0,!0),this.octree.fromGraphNode(e),this.ready=!0}loadIndex(e){const{start:t,nodes:a,triangles:s,points:o,blocks:n,bytes:l}=vr(e);if(e.byteLength!==l)throw new Error("The collision index is incomplete.");const r=t+a*40,c=r+n*4,h={boxes:new Float32Array(e,t,a*6),nodes:new Int32Array(e,t+a*24,a*4),positions:new Float32Array(e,c,o*3)};if(n){const d=new Uint32Array(e,r,n),f=new Uint8Array(e,c+o*12,s*3);if(d[0]!==0)throw new Error("Invalid collision vertex table.");for(let p=0;p<n;p++){const u=(p+1<n?d[p+1]:o)-d[p],w=p*192,g=Math.min(w+192,f.length);if(u<1||u>g-w)throw new Error("Invalid collision vertex block.");for(let v=w;v<g;v++)if(f[v]>=u)throw new Error("Invalid collision vertex index.")}h.blocks={offsets:d,indices:f}}this.hierarchy=h,this.ready=!0}move(e,t,a){if(!this.ready)return!1;const s=Math.max(1,Math.ceil(t.length()/(this.radius*.55)));this.step.copy(t).divideScalar(s);let o=!1;for(let r=0;r<s;r++){e.add(this.step);for(let c=0;c<4;c++){this.sphere.center.copy(e);const h=this.intersection();if(!h||h.depth<=0)break;o=!0,this.contacts++,e.addScaledVector(h.normal,h.depth+.002);const d=this.step.dot(h.normal);if(d<0&&this.step.addScaledVector(h.normal,-d),a){const f=a.dot(h.normal);f<0&&a.addScaledVector(h.normal,-f)}}}const n=this.bounds.min,l=this.bounds.max;return e.x=Math.max(n[0]+this.radius,Math.min(l[0]-this.radius,e.x)),e.y=Math.max(-3.3,Math.min(l[1],e.y)),e.z=Math.max(n[2]+this.radius,Math.min(l[2]-this.radius,e.z)),o}intersects(e){return this.ready?(this.sphere.center.copy(e),!!this.intersection()):!1}occluded(e,t){const a=e.distanceTo(t)-.065;if(!this.ready||a<=0)return!1;const s=this.sight,o=this.closest,n=a*a;if(s.origin.copy(e),s.direction.subVectors(t,e).normalize(),!this.hierarchy){this.triangles.length=0,this.octree.getRayTriangles(s,this.triangles);for(const{a:d,b:f,c:p}of this.triangles)if(s.intersectTriangle(d,f,p,!1,o)&&e.distanceToSquared(o)<n)return!0;return!1}const{boxes:l,nodes:r}=this.hierarchy,c=this.cell,h=this.triangle;for(this.stack.length=0,this.stack.push(0);this.stack.length;){const d=this.stack.pop(),f=d*6,p=d*4;if(c.min.fromArray(l,f),c.max.fromArray(l,f+3),!(!c.containsPoint(e)&&(!s.intersectBox(c,o)||e.distanceToSquared(o)>n))){if(r[p]>=0){this.stack.push(r[p],r[p+1]);continue}for(let u=r[p+2],w=u+r[p+3];u<w;u++)if(Kn(this.hierarchy,u,h),s.intersectTriangle(h.a,h.b,h.c,!1,o)&&e.distanceToSquared(o)<n)return!0}}return!1}intersection(){if(this.contact.depth=0,this.hierarchy){const{boxes:e,nodes:t}=this.hierarchy,a=this.sphere.center;this.stack.length=0,this.stack.push(0),this.candidateIndices.length=0;const s=this.radius*this.radius;for(;this.stack.length;){const n=this.stack.pop(),l=n*6,r=n*4,c=Math.max(e[l]-a.x,0,a.x-e[l+3]),h=Math.max(e[l+1]-a.y,0,a.y-e[l+4]),d=Math.max(e[l+2]-a.z,0,a.z-e[l+5]);if(!(c*c+h*h+d*d>s)){if(t[r]>=0){this.stack.push(t[r],t[r+1]);continue}for(let f=t[r+2],p=f+t[r+3];f<p;f++)this.candidateIndices.push(f)}}const o=this.candidateIndices.length;for(let n=0;n<o;n++){const l=this.candidateIndices[n];Kn(this.hierarchy,l,this.triangle),this.testTriangle(this.triangle)}this.candidateIndices.length=0}else{this.triangles.length=0,this.octree.getSphereTriangles(this.sphere,this.triangles);for(const e of this.triangles)this.testTriangle(e)}return this.contact.depth>1e-6?this.contact:!1}testTriangle(e){e.closestPointToPoint(this.sphere.center,this.closest),this.separation.subVectors(this.sphere.center,this.closest);const t=this.separation.length(),a=this.radius-t;a<=this.contact.depth||(this.contact.depth=a,t>1e-7?this.contact.normal.copy(this.separation).divideScalar(t):e.getNormal(this.contact.normal))}}const Yn={target:new F().fromArray(Ks.centre),min:.852,max:1.208,polar:1.192};function go(i,e){const t=new F().fromArray(i.position),a=new F().fromArray(i.target),s=J.smoothstep(1.36-e,0,.87),o=i.portrait;if(o&&s===1)return t.fromArray(o.position),a.fromArray(o.target),{position:t,target:a,fov:o.fov};o&&s>0&&(t.lerp(new F().fromArray(o.position),s),a.lerp(new F().fromArray(o.target),s));const n=i.category==="panorama"||i.category==="survey"||i.category==="landscape",l=J.radToDeg(2*Math.atan(Math.tan(J.degToRad(i.fov)*.5)*(n?1.88:1.42))),r=J.lerp(i.fov,o?.fov??Math.min(l,Math.max(79,i.fov)),s);return{position:t,target:a,fov:r}}function u1(i,e,t){const a=i.distanceTo(e);if(a<.01)return{lift:0,dissolve:!1};if(t.ready&&a<3200){const s=new F,o=n=>{const l=Math.ceil((a+4*n)/Math.max(.25,t.radius*.94));for(let r=0;r<=l;r++){const c=r/l;if(s.lerpVectors(i,e,c),s.y+=n*4*c*(1-c),t.intersects(s))return!1}return!0};if(o(0))return{lift:0,dissolve:!1};for(let n=12;n<=Math.min(700,a*.66);n*=2.1)if(o(n))return{lift:n,dissolve:!1}}return{lift:0,dissolve:!0}}const br=[{id:"brook",seconds:6,light:"morning",dolly:[1.75,.14,-1.3],pan:[.5,-1,1.5],zoom:3},{id:"arrival",seconds:7,light:"morning",dolly:[143,-53,21],pan:[8,-17,21],zoom:1},{id:"track",seconds:5,light:"morning",dolly:[3.9,.64,2.49],pan:[1.9,.85,1.01],zoom:3},{id:"gate",seconds:6,light:"morning",dolly:[13,1.5,-18],pan:[1,-3,0],zoom:2},{id:"tenements",seconds:5,light:"morning",dolly:[-1.5,.21,2.25],pan:[-1,1.4,-1],zoom:4},{id:"paved-way",seconds:5,light:"morning",dolly:[-1,3,-3],pan:[1,-1,1],zoom:2},{id:"potters",seconds:5,light:"daylight",dolly:[.155,.09,-.275],pan:[-.46,-.207,.44],zoom:3},{id:"terraces",seconds:6,light:"daylight",dolly:[-46,-28,71],pan:[-12,-7,13],zoom:3},{id:"ridge",seconds:6,light:"daylight",dolly:[13,13,-6],pan:[-13,38,-19],zoom:3},{id:"seventh-gate",seconds:5,light:"daylight",dolly:[5.8,3.25,3.11],pan:[1.2,-.67,-1.1],zoom:2},{id:"tree",seconds:6,light:"daylight",dolly:[-3.6,-.7,-.69],pan:[.4,.64,-.42],zoom:2},{id:"throne",seconds:6,light:"daylight",dolly:[3.67,.23,0],pan:[0,-1.5,0],zoom:0},{id:"watch",seconds:7,light:"daylight",dolly:[85,-24,-57],pan:[-34,14,-2],zoom:4},{id:"high-ledge",seconds:7,light:"evening",dolly:[6.3,7.71,-9.42],pan:[-7,26,-4],zoom:4},{id:"riverbank",seconds:6,light:"evening",dolly:[.5,.44,-2.7],pan:[24,-10,0],zoom:2},{id:"afterglow",seconds:8,light:"evening",dolly:[109,26,32],pan:[26,-16,14],zoom:3}];br.reduce((i,e)=>i+e.seconds,0);const m1=[{id:"outthrust",seconds:4.5,light:"morning",dolly:[170,77,-200],pan:[-200,40,52],zoom:2,moment:2},{id:"bastions",seconds:4,light:"morning",dolly:[14,-5,-11],pan:[2,3,-4],zoom:1,moment:1},{id:"gate-gallery",seconds:3.75,light:"morning",dolly:[4,1,-2],pan:[0,0,-4],zoom:1,moment:1},{id:"gate-roof",seconds:5,light:"morning",dolly:[.8,.12,1.1],pan:[-.44529,-.05434,-.61228],zoom:1,moment:.15},{id:"tower-passage",seconds:6.5,light:"daylight",dolly:[.42,.09,.75],pan:[-.15,0,-.2],zoom:1,moment:11.48},{id:"stalls",seconds:3.75,light:"daylight",dolly:[0,.16,.51],pan:[.2,0,.4],zoom:1,moment:1},{id:"cloth-market",seconds:4,light:"daylight",dolly:[.45,.09,-.7],pan:[.46,-.07,-.32],zoom:1.6,moment:.18},{id:"pottery",seconds:3.5,light:"morning",dolly:[-.175,.07,-.101],pan:[.268,-.099,.148],zoom:.55,moment:1.1},{id:"playing-green",seconds:6,light:"daylight",dolly:[1.23,.14,-.27],pan:[.24,.04,0],zoom:1,moment:1.08},{id:"guesthouse-steps",seconds:3.5,light:"daylight",dolly:[.329,.1,-.169],pan:[-.508,-.159,.24],zoom:1.9,moment:2.1},{id:"windlass",seconds:4.75,light:"daylight",dolly:[.52,.1,-.28],pan:[-.39,.14,0],zoom:1,moment:.08},{id:"winged-helm",seconds:4,light:"morning",dolly:[-1.3024,.112,-2.1756],pan:[1.52515,-.078,2.5477],zoom:1.3,moment:1.3},{id:"western-ramparts",seconds:4.25,light:"daylight",dolly:[42,15,-52],pan:[-23,13,-15],zoom:1,moment:2.5},{id:"silent-way",seconds:4,light:"morning",dolly:[.52,.24,0],pan:[0,1.3,1],zoom:1,moment:2},{id:"stewards-porch",seconds:3.5,light:"morning",dolly:[1.01,.54,1.81],pan:[0,-.3,0],zoom:1,moment:3},{id:"stewards",seconds:4.5,light:"morning",dolly:[-.2,.8,.8],pan:[0,4.2,0],zoom:2.1,moment:2},{id:"effigies",seconds:3.25,light:"daylight",dolly:[.36,.05,.22],pan:[.35,-.19,.47],zoom:1,moment:2},{id:"gate-porter",seconds:4,light:"night",dolly:[-.15,.06,.36],pan:[.14,0,-.13],zoom:1,moment:1.8},{id:"lamp-shop",seconds:5.25,light:"night",dolly:[.64,.05,.1],pan:[-.5,0,0],zoom:1,moment:1.4},{id:"watch",seconds:4.5,light:"night",dolly:[-12,11,26],pan:[1,0,11],zoom:2.7,moment:1}];function g1(i,e,t,a=!1){const s=go(e,t),o={position:s.position.clone(),target:s.target.clone(),fov:s.fov};return a||(o.position.add(new F(...i.dolly)),o.target.add(new F(...i.pan)),o.fov+=i.zoom),{start:o,end:s}}class v1{constructor(e,t,a=br){this.enter=t,this.shots=a,this.duration=a.reduce((s,o)=>s+o.seconds,0),this.views=a.map(s=>{const o=e.find(n=>n.id===s.id);if(!o)throw Error("Missing tour viewpoint "+s.id);return o})}index=-1;elapsed=0;paused=!1;dissolve=-1;next=0;waiting=0;move;views;duration;get progress(){let e=0;for(let t=0;t<this.index;t++)e+=this.shots[t].seconds;return Math.min(1,(e+this.elapsed)/this.duration)}get moment(){const e=this.shots[this.index]?.moment;return e===void 0?void 0:e+this.elapsed}skip(e){this.next=J.clamp(Math.max(this.index,0)+e,0,this.shots.length-1),this.paused=!1}update(e,t,a,s){if(e=Math.min(e,.08),this.next>=0){if(this.dissolve!==0)return this.dissolve=0,!1;this.index=this.next,this.next=-1,this.elapsed=0,this.waiting=0,this.dissolve=1e-5;const n=this.shots[this.index],l=this.views[this.index];return this.move=g1(n,l,t,s),this.enter(l,n.light),!1}if(this.paused)return this.dissolve=-1,!1;if(!this.elapsed&&!a&&this.waiting<(this.index?1.7:6))return this.waiting+=e,!1;const o=this.shots[this.index].seconds;if(this.elapsed=Math.min(o,this.elapsed+e),this.dissolve>0&&(this.dissolve=this.elapsed>=.84?-1:J.smoothstep(this.elapsed,0,.84)),this.elapsed===o){if(this.index===this.shots.length-1)return!0;this.next=this.index+1}return!1}frame(e,t){if(!this.move)return;const{start:a,end:s}=this.move,o=J.smoothstep(this.elapsed,0,this.shots[this.index].seconds-.42);return e.lerpVectors(a.position,s.position,o),t.lerpVectors(a.target,s.target,o),J.lerp(a.fov,s.fov,o)}}const Xn={type:"change"},rn={type:"start"},wr={type:"end"},lo=new Ti,Qn=new Ga,b1=Math.cos(70*J.DEG2RAD),Oe=new F,Je=2*Math.PI,ze={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Jo=1e-6;class w1 extends gl{constructor(e,t=null){super(e,t),this.state=ze.NONE,this.target=new F,this.cursor=new F,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:ys.ROTATE,MIDDLE:ys.DOLLY,RIGHT:ys.PAN},this.touches={ONE:xs.ROTATE,TWO:xs.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new F,this._lastQuaternion=new Yt,this._lastTargetPosition=new F,this._quat=new Yt().setFromUnitVectors(e.up,new F(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new gn,this._sphericalDelta=new gn,this._scale=1,this._panOffset=new F,this._rotateStart=new xe,this._rotateEnd=new xe,this._rotateDelta=new xe,this._panStart=new xe,this._panEnd=new xe,this._panDelta=new xe,this._dollyStart=new xe,this._dollyEnd=new xe,this._dollyDelta=new xe,this._dollyDirection=new F,this._mouse=new xe,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=y1.bind(this),this._onPointerDown=x1.bind(this),this._onPointerUp=k1.bind(this),this._onContextMenu=P1.bind(this),this._onMouseWheel=S1.bind(this),this._onKeyDown=z1.bind(this),this._onTouchStart=A1.bind(this),this._onTouchMove=E1.bind(this),this._onMouseDown=M1.bind(this),this._onMouseMove=T1.bind(this),this._interceptControlDown=D1.bind(this),this._interceptControlUp=L1.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}connect(e){super.connect(e),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Xn),this.update(),this.state=ze.NONE}update(e=null){const t=this.object.position;Oe.copy(t).sub(this.target),Oe.applyQuaternion(this._quat),this._spherical.setFromVector3(Oe),this.autoRotate&&this.state===ze.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let a=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(a)&&isFinite(s)&&(a<-Math.PI?a+=Je:a>Math.PI&&(a-=Je),s<-Math.PI?s+=Je:s>Math.PI&&(s-=Je),a<=s?this._spherical.theta=Math.max(a,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(a+s)/2?Math.max(a,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let o=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const n=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),o=n!=this._spherical.radius}if(Oe.setFromSpherical(this._spherical),Oe.applyQuaternion(this._quatInverse),t.copy(this.target).add(Oe),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let n=null;if(this.object.isPerspectiveCamera){const l=Oe.length();n=this._clampDistance(l*this._scale);const r=l-n;this.object.position.addScaledVector(this._dollyDirection,r),this.object.updateMatrixWorld(),o=!!r}else if(this.object.isOrthographicCamera){const l=new F(this._mouse.x,this._mouse.y,0);l.unproject(this.object);const r=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),o=r!==this.object.zoom;const c=new F(this._mouse.x,this._mouse.y,0);c.unproject(this.object),this.object.position.sub(c).add(l),this.object.updateMatrixWorld(),n=Oe.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;n!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(n).add(this.object.position):(lo.origin.copy(this.object.position),lo.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(lo.direction))<b1?this.object.lookAt(this.target):(Qn.setFromNormalAndCoplanarPoint(this.object.up,this.target),lo.intersectPlane(Qn,this.target))))}else if(this.object.isOrthographicCamera){const n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),n!==this.object.zoom&&(this.object.updateProjectionMatrix(),o=!0)}return this._scale=1,this._performCursorZoom=!1,o||this._lastPosition.distanceToSquared(this.object.position)>Jo||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Jo||this._lastTargetPosition.distanceToSquared(this.target)>Jo?(this.dispatchEvent(Xn),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e!==null?Je/60*this.autoRotateSpeed*e:Je/60/60*this.autoRotateSpeed}_getZoomScale(e){const t=Math.abs(e*.01);return Math.pow(.95,this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){Oe.setFromMatrixColumn(t,0),Oe.multiplyScalar(-e),this._panOffset.add(Oe)}_panUp(e,t){this.screenSpacePanning===!0?Oe.setFromMatrixColumn(t,1):(Oe.setFromMatrixColumn(t,0),Oe.crossVectors(this.object.up,Oe)),Oe.multiplyScalar(e),this._panOffset.add(Oe)}_pan(e,t){const a=this.domElement;if(this.object.isPerspectiveCamera){const s=this.object.position;Oe.copy(s).sub(this.target);let o=Oe.length();o*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*o/a.clientHeight,this.object.matrix),this._panUp(2*t*o/a.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/a.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/a.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const a=this.domElement.getBoundingClientRect(),s=e-a.left,o=t-a.top,n=a.width,l=a.height;this._mouse.x=s/n*2-1,this._mouse.y=-(o/l)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(Je*this._rotateDelta.x/t.clientHeight),this._rotateUp(Je*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Je*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Je*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Je*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Je*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0;break}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),s=.5*(e.pageY+t.y);this._rotateStart.set(a,s)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),s=.5*(e.pageY+t.y);this._panStart.set(a,s)}}_handleTouchStartDolly(e){const t=this._getSecondPointerPosition(e),a=e.pageX-t.x,s=e.pageY-t.y,o=Math.sqrt(a*a+s*s);this._dollyStart.set(0,o)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{const a=this._getSecondPointerPosition(e),s=.5*(e.pageX+a.x),o=.5*(e.pageY+a.y);this._rotateEnd.set(s,o)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(Je*this._rotateDelta.x/t.clientHeight),this._rotateUp(Je*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),s=.5*(e.pageY+t.y);this._panEnd.set(a,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){const t=this._getSecondPointerPosition(e),a=e.pageX-t.x,s=e.pageY-t.y,o=Math.sqrt(a*a+s*s);this._dollyEnd.set(0,o),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const n=(e.pageX+t.x)*.5,l=(e.pageY+t.y)*.5;this._updateZoomParameters(n,l)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new xe,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){const t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){const t=e.deltaMode,a={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:a.deltaY*=16;break;case 2:a.deltaY*=100;break}return e.ctrlKey&&!this._controlActive&&(a.deltaY*=10),a}}function x1(i){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(i.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(i)&&(this._addPointer(i),i.pointerType==="touch"?this._onTouchStart(i):this._onMouseDown(i)))}function y1(i){this.enabled!==!1&&(i.pointerType==="touch"?this._onTouchMove(i):this._onMouseMove(i))}function k1(i){switch(this._removePointer(i),this._pointers.length){case 0:this.domElement.releasePointerCapture(i.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(wr),this.state=ze.NONE;break;case 1:const e=this._pointers[0],t=this._pointerPositions[e];this._onTouchStart({pointerId:e,pageX:t.x,pageY:t.y});break}}function M1(i){let e;switch(i.button){case 0:e=this.mouseButtons.LEFT;break;case 1:e=this.mouseButtons.MIDDLE;break;case 2:e=this.mouseButtons.RIGHT;break;default:e=-1}switch(e){case ys.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(i),this.state=ze.DOLLY;break;case ys.ROTATE:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=ze.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=ze.ROTATE}break;case ys.PAN:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=ze.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=ze.PAN}break;default:this.state=ze.NONE}this.state!==ze.NONE&&this.dispatchEvent(rn)}function T1(i){switch(this.state){case ze.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(i);break;case ze.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(i);break;case ze.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(i);break}}function S1(i){this.enabled===!1||this.enableZoom===!1||this.state!==ze.NONE||(i.preventDefault(),this.dispatchEvent(rn),this._handleMouseWheel(this._customWheelEvent(i)),this.dispatchEvent(wr))}function z1(i){this.enabled!==!1&&this._handleKeyDown(i)}function A1(i){switch(this._trackPointer(i),this._pointers.length){case 1:switch(this.touches.ONE){case xs.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(i),this.state=ze.TOUCH_ROTATE;break;case xs.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(i),this.state=ze.TOUCH_PAN;break;default:this.state=ze.NONE}break;case 2:switch(this.touches.TWO){case xs.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(i),this.state=ze.TOUCH_DOLLY_PAN;break;case xs.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(i),this.state=ze.TOUCH_DOLLY_ROTATE;break;default:this.state=ze.NONE}break;default:this.state=ze.NONE}this.state!==ze.NONE&&this.dispatchEvent(rn)}function E1(i){switch(this._trackPointer(i),this.state){case ze.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(i),this.update();break;case ze.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(i),this.update();break;case ze.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(i),this.update();break;case ze.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(i),this.update();break;default:this.state=ze.NONE}}function P1(i){this.enabled!==!1&&i.preventDefault()}function D1(i){i.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function L1(i){i.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const R1=new Set(["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","ShiftLeft","ShiftRight","KeyX"]);function xr(i){return i instanceof HTMLElement&&(["INPUT","SELECT","TEXTAREA"].includes(i.tagName)||i.isContentEditable)}class _1 extends EventTarget{constructor(e,t,a){super(),this.camera=e,this.canvas=t,this.collision=a,this.orbit=new w1(e,t),this.orbit.enableDamping=!this.reducedMotion,this.orbit.dampingFactor=.075,this.orbit.minDistance=6,this.orbit.maxDistance=17e3,this.orbit.maxPolarAngle=Math.PI*.98,this.orbit.minPolarAngle=0,this.orbit.panSpeed=.8,this.orbit.rotateSpeed=.55,this.orbit.zoomSpeed=.65,this.orbit.keyPanSpeed=25,this.orbit.listenToKeyEvents(window),this.orbit.addEventListener("start",()=>{this.transition=null});const s={signal:this.abort.signal};window.addEventListener("keydown",n=>this.keydown(n),s),window.addEventListener("keyup",n=>this.keys.delete(n.code),s),window.addEventListener("blur",()=>this.stop(!0),s),document.addEventListener("visibilitychange",()=>{document.hidden&&this.stop(!0)},s),document.addEventListener("pointerlockchange",()=>{this.locked||this.stop(),this.dispatchEvent(new Event("lockchange"))},s),document.addEventListener("pointerlockerror",()=>this.dispatchEvent(new CustomEvent("notice",{detail:"Mouse capture was unavailable. Click the scene to try again."})),s),document.addEventListener("mousemove",n=>{!this.locked||this.mode!=="drone"||(this.euler.setFromQuaternion(this.camera.quaternion),this.euler.y-=n.movementX*.00165/this.camera.zoom,this.euler.x=J.clamp(this.euler.x-n.movementY*.00165/this.camera.zoom,-Math.PI/2+.025,Math.PI/2-.025),this.euler.z=0,this.camera.quaternion.setFromEuler(this.euler))},s),t.addEventListener("click",()=>{this.mode==="drone"&&!this.locked&&this.capture()},s),t.addEventListener("wheel",n=>{this.mode==="drone"&&(n.preventDefault(),this.setSpeed(this.speed*(n.deltaY>0?.86:1.16)))},{...s,passive:!1});const o=matchMedia("(prefers-reduced-motion: reduce)");o.addEventListener("change",()=>{this.reducedMotion=o.matches,this.orbit.enableDamping=!o.matches,o.matches&&this.transition&&(this.transition.duration=0)},s)}orbit;keys=new Set;velocity=new F;mode="helicopter";speed=35;reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;telephoto=!1;focalPosition=0;desired=new F;forward=new F;right=new F;up=new F(0,1,0);delta=new F;euler=new vl(0,0,0,"YXZ");abort=new AbortController;transition=null;dissolve=-1;get locked(){return document.pointerLockElement===this.canvas}get transitioning(){return this.transition!==null}keydown(e){if(e.code==="Escape"&&this.locked){this.stop(!0);return}xr(e.target)||document.querySelector("dialog[open]")||e.ctrlKey||e.metaKey||e.altKey||(this.mode==="drone"&&this.locked&&R1.has(e.code)&&(e.preventDefault(),this.keys.add(e.code)),this.mode==="helicopter"&&(e.code==="PageUp"&&(e.preventDefault(),this.altitude(25)),e.code==="PageDown"&&(e.preventDefault(),this.altitude(-25)),(e.code==="Equal"||e.code==="NumpadAdd")&&(e.preventDefault(),this.zoom(.85)),(e.code==="Minus"||e.code==="NumpadSubtract")&&(e.preventDefault(),this.zoom(1.18))))}get magnified(){return this.telephoto}magnify(e){this.telephoto!==e&&(this.telephoto=e,this.reducedMotion&&this.applyLens(e?1:0),this.dispatchEvent(new Event("lenschange")))}applyLens(e){e!==this.focalPosition&&(this.focalPosition=e,this.camera.zoom=9**(e*e*(3-2*e)),this.orbit.rotateSpeed=.55/this.camera.zoom,this.camera.updateProjectionMatrix())}stop(e=!1){e&&(this.magnify(!1),this.applyLens(0)),this.keys.clear(),this.velocity.set(0,0,0),e&&this.locked&&document.exitPointerLock()}async capture(){if(!this.collision.ready){this.dispatchEvent(new CustomEvent("notice",{detail:"Preparing flight paths. You can orbit while they finish loading."}));return}if(typeof this.canvas.requestPointerLock!="function"){this.dispatchEvent(new CustomEvent("notice",{detail:"This browser cannot capture the mouse. Helicopter navigation is available."})),this.setMode("helicopter");return}try{await this.canvas.requestPointerLock()}catch{this.dispatchEvent(new CustomEvent("notice",{detail:"Click the scene to enable mouse look, or continue in Helicopter mode."}))}}setMode(e){if(e!==this.mode){if(this.stop(!0),this.transition=null,e==="helicopter"){this.camera.getWorldDirection(this.forward),this.orbit.target.copy(this.camera.position).addScaledVector(this.forward,80),this.orbit.target.y=Math.max(0,this.orbit.target.y);const t=this.camera.position,a=Yn.target;Math.hypot(t.x-a.x,t.z-a.z)<1.53&&t.y>a.y-.69&&t.y<a.y+5.65&&this.orbit.target.copy(a),this.configureOrbit()}else{this.camera.near=.15,this.camera.updateProjectionMatrix();for(let t=0;t<120&&this.collision.intersects(this.camera.position);t++)this.camera.position.y+=2}this.mode=e,this.orbit.enabled=e==="helicopter",this.euler.setFromQuaternion(this.camera.quaternion),this.euler.z=0,this.dispatchEvent(new Event("modechange"))}}setSpeed(e){this.speed=J.clamp(e,1,180),this.dispatchEvent(new Event("speedchange"))}configureOrbit(){const{target:e,min:t,max:a,polar:s}=Yn,o=this.orbit.target.distanceToSquared(e)<1e-7;this.orbit.minDistance=o?t:6,this.orbit.maxDistance=o?a:17e3,this.orbit.maxPolarAngle=o?s:Math.PI*.98,this.orbit.enablePan=!o}hold(){this.stop(!0),this.transition=null,this.dissolve=-1;const e=this.orbit.enableDamping;this.orbit.enableDamping=!1,this.orbit.update(),this.orbit.enableDamping=e}visit(e,t=!1){this.setMode("helicopter"),this.hold();const{position:a,target:s,fov:o}=go(e,this.camera.aspect);if(t||this.reducedMotion){this.camera.position.copy(a),this.orbit.target.copy(s),this.camera.fov=o,this.camera.updateProjectionMatrix(),this.configureOrbit(),this.orbit.update(),this.orbit.saveState();return}const n=u1(this.camera.position,a,this.collision);this.transition={...n,from:this.camera.position.clone(),to:a,fromTarget:this.orbit.target.clone(),toTarget:s,fromFov:this.camera.fov,toFov:o,elapsed:n.dissolve?-1:0,duration:n.dissolve?.52:J.clamp(.66+this.camera.position.distanceTo(a)/1260,.78,2.45)}}resize(e,t){const a=go(t,this.camera.aspect),s=go(t,e);this.camera.aspect=e,this.transition?this.visit(t,!0):this.mode==="helicopter"&&this.camera.position.distanceToSquared(a.position)<.001&&this.orbit.target.distanceToSquared(a.target)<.001&&(this.camera.fov=s.fov,this.camera.position.copy(s.position),this.orbit.target.copy(s.target),this.configureOrbit(),this.orbit.update(),this.orbit.saveState()),this.camera.updateProjectionMatrix()}altitude(e){this.transition=null,this.orbit.enablePan||(e=Math.sign(e)*.12),this.camera.position.y=J.clamp(this.camera.position.y+e,4,4800),this.orbit.update()}zoom(e){this.transition=null,this.camera.position.sub(this.orbit.target).multiplyScalar(e).add(this.orbit.target),this.orbit.update()}update(e){e=Math.min(e,.05);const t=this.reducedMotion?1:e/.32;if(this.applyLens(J.clamp(this.focalPosition+(this.telephoto?t:-t),0,1)),this.dissolve=-1,this.transition){const n=this.transition;n.elapsed=n.elapsed<0?0:n.elapsed+e;const l=n.duration===0?1:Math.min(1,n.elapsed/n.duration),r=l*l*(3-2*l),c=n.dissolve&&l>0?1:r;n.dissolve&&(this.dissolve=r),this.camera.position.lerpVectors(n.from,n.to,c),this.camera.position.y+=n.lift*4*c*(1-c),this.orbit.target.lerpVectors(n.fromTarget,n.toTarget,c),this.camera.fov=J.lerp(n.fromFov,n.toFov,c),this.camera.updateProjectionMatrix(),this.configureOrbit(),l===1&&(this.transition=null,this.orbit.saveState())}if(this.mode==="helicopter"){this.orbit.update();const n=J.clamp(this.camera.position.distanceTo(this.orbit.target)/650,.2,2);Math.abs(this.camera.near-n)>.03&&(this.camera.near=n,this.camera.updateProjectionMatrix());return}if(!this.locked||!this.collision.ready){this.stop();return}this.camera.getWorldDirection(this.forward),this.right.crossVectors(this.forward,this.up).normalize(),this.desired.set(0,0,0),this.keys.has("KeyW")&&this.desired.add(this.forward),this.keys.has("KeyS")&&this.desired.sub(this.forward),this.keys.has("KeyD")&&this.desired.add(this.right),this.keys.has("KeyA")&&this.desired.sub(this.right),this.keys.has("KeyE")&&this.desired.y++,this.keys.has("KeyQ")&&this.desired.y--;const a=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight")?2.5:1,s=this.keys.has("KeyX"),o=s?Math.min(1.65,this.speed):this.speed*a;this.desired.lengthSq()>0&&this.desired.normalize().multiplyScalar(o),s&&this.velocity.clampLength(0,o),this.velocity.lerp(this.desired,1-Math.exp(-(s?17:9)*e)),this.velocity.lengthSq()<1e-4&&this.velocity.set(0,0,0),this.delta.copy(this.velocity).multiplyScalar(e),this.collision.move(this.camera.position,this.delta,this.velocity)}dispose(){this.abort.abort(),this.orbit.dispose(),this.stop(!0)}}const Da=[{position:[815,390,705],target:[-30,100,0]},{position:[560,230,380],target:[40,100,0]},{position:[420,100,110],target:[270,20,0]},{position:[350,40,20],target:[280,12,0]},{position:[322,8,0],target:[275,9,0]},{position:[292,7,0],target:[262,8,0]},{position:[262,7,4],target:[259,8,30]},{position:[260,7,30],target:[254,9,62]},{position:[255,8,62],target:[236,10,110]},{position:[246,30,110],target:[200,60,150]},{position:[330,120,160],target:[80,120,0]},{position:[222,95,60],target:[90,150,0]},{position:[215,110,90],target:[50,190,0]},{position:[420,170,280],target:[60,120,0]},{position:[267,325,240],target:[0,211,0]},{position:[90,270,80],target:[-18,240,-4]},{position:[76,230,36],target:[-18,246,-4]},{position:[67,242,-38],target:[-11,264,0]},{position:[68,270,-75],target:[-11,264,0]},{position:[1,980,.1],target:[0,40,0]},{position:[680,340,-580],target:[0,134,0]}];function C1(i,e){const t=[...i].sort((r,c)=>r-c),a=r=>t[Math.min(t.length-1,Math.floor(r*t.length))]||0;let s=0,o=1/0,n=0;for(let r=0;r<i.length;r++){for(s+=i[r];s-i[n]>=1e3;)s-=i[n++];s>=950&&(o=Math.min(o,(r-n+1)*1e3/s))}const l=i.reduce((r,c)=>r+c,0);return{schema:1,capturedAt:new Date().toISOString(),durationSeconds:+(l/1e3).toFixed(3),frames:i.length,medianFps:+(1e3/Math.max(.01,a(.5))).toFixed(2),meanFps:+(i.length*1e3/Math.max(.01,l)).toFixed(2),onePercentLowFps:+(1e3/Math.max(.01,a(.99))).toFixed(2),minimumOneSecondFps:Number.isFinite(o)?+o.toFixed(2):0,p95FrameMs:+a(.95).toFixed(3),longestFrameMs:+(t.at(-1)||0).toFixed(3),frameTimesMs:i.map(r=>+r.toFixed(3)),metadata:e}}class j1{constructor(e,t){this.duration=e,this.finish=t}positionCurve=new vn(Da.map(e=>new F().fromArray(e.position)),!1,"centripetal");targetCurve=new vn(Da.map(e=>new F().fromArray(e.target)),!1,"centripetal");samples=[];started=0;update(e,t,a,s){this.started||(this.started=e);const o=e-this.started,n=Math.min(1,o/this.duration);return this.positionCurve.getPoint(n,a),this.targetCurve.getPoint(n,s),o>750&&this.samples.push(t),n===1?(this.finish(this.samples),!0):!1}}class F1{parts=new Map;constructor(e){for(const t of[...ks,"horse","goat","cow","dog","herd"]){const a=e.getObjectByName(t);if(!(a instanceof Pe)||!a.geometry.index||!a.geometry.getAttribute("color"))throw Error("Missing figure study "+t);this.parts.set(t,ya(t)?Ec(a.geometry,t):a.geometry)}}get(e){return this.parts.get(e)}pastures(e){const t=this.get("herd"),a=t.getAttribute("position"),s=t.getAttribute("color"),o=new Ge;e.traverse(n=>{if(!(n instanceof Le)||n.userData.refined)return;const l=/^pasture_(bay|black|chestnut|grey)_(standing|grazing)/.exec(n.name);if(!l)return;const r=l[1],c=l[2]==="grazing",h=new Float32Array(a.count*3),d=new Float32Array(a.count*3);for(let p=0;p<a.count;p++){const u=a.getX(p),w=a.getY(p),g=a.getZ(p),v=c?Math.max(0,Math.min(1,(g+.55*w-1.17)/.68)):0,m=v*v*(3-2*v),b=1.568*m,x=Math.sin(b),M=Math.cos(b);d[3*p]=.46+(g-.46)*M+(w-1.21)*x+.52*m,d[3*p+1]=1.21+(w-1.21)*M-(g-.46)*x-.08*m,d[3*p+2]=-u,o.setRGB(s.getX(p),s.getY(p),s.getZ(p)).convertSRGBToLinear();const y=Math.max(0,Math.min(1,(o.r-.023)*10));if(r==="grey"){const z=.032+.38*y+.56*o.r;o.setRGB(z,z*.976,z*.952)}else r==="black"?o.setRGB(.009+.071*o.r,.008+.143*o.g,.008+.21*o.b):r==="chestnut"&&o.setRGB(o.r*1.29,o.g*1.28,o.b*.87);o.toArray(h,p*3)}const f=t.clone();f.setAttribute("position",new jt(d,3)),f.setAttribute("color",new me(h,3)),f.computeVertexNormals(),f.computeBoundingBox(),f.computeBoundingSphere(),n.geometry.dispose(),n.geometry=f,n.userData.refined=!0,n.computeBoundingSphere()})}}function N1(i){return i==="clean"?2:i==="parted"?3:i==="youth"?4:1}function yr(i){switch(i){case"citadel":case"guard":case"watchman":case"soldier":return"helmet";case"cart":case"wain":case"farmer":return"straw";case"child":case"pitcher":case"catcher":return"bonnet";case"customer":case"basket":return"veil";case"citizen":case"merchant":case"seated":case"waterer":return"wool"}}function O1(i,e,t){const{sin:a,cos:s,PI:o}=Math;function n(f,p,u,w,g,v=52,m=!1){const b=e();for(let x=0;x<u.length;x++){const[M,y,z,T,S=0,k=0,E=w]=u[x];for(let L=0;L<v;L++){const A=L/(v-1),_=u[0][5]?k+(2*o-2*k)*A:(A-.5)*2*o,[R,C,G]=g(_,x,M,y*a(_),z*s(_)),[K,X]=k&&L%(v-1)===0?[16049095,!1]:E;if(i(.001*(S+y*a(_)+R),f+.001*(M+C),p+.001*(T+z*s(_)+G),m?11641486:K,X),!x||!L)continue;const V=b+x*v+L;m?t.push(V-v-1,V-1,V-v,V-v,V-1,V):(t.push(V-v-1,V-v,V-1),y>0&&t.push(V-v,V,V-1))}}}function l(f,p,u,w=!1){const g=[u?9846578:8677197,!0],v=[u?6762787:5257515],m=[u?14000746:11703919],b=[3153953],x=[[1631,84,98,12,0,0,b],[1626,92,111,12,0,0,b],[1625,99,117,12,0,0,v],[1626,102,120,12],[1629,104,121,12],[1631,104,121,12,0,0,v],[1633,104,121,12,0,0,m],[1635,104,121,12],[1648,103,119,12],[1652,104,121,12,0,0,v],[1655,104,121,12],[1657,102,119,12],[1659,101,118,12],[1663,104,120,12],[1672,105,121,11,1],[1686,103,118,10,2],[1704,96,109,9,3],[1720,86,99,9,4],[1734,71,82,9,5],[1745,51,60,8,6],[1751,28,33,7,6],[1753,0,0,6,6]];if(u)for(let y=13;y<x.length;y++){const z=x[y],T=(y-13)/8;z[0]+=10*T,z[1]+=18*Math.sin(Math.PI*T)**.67,z[2]+=10*Math.sin(Math.PI*T),z[3]-=13*T,z[4]=(z[4]??0)+16*Math.sin(T*1.74)}const M=w?[0,3,9,14,16,18,21].map(y=>x[y]):x;n(f,p,M,g,(y,z,T,S,k)=>{const E=Math.max(0,Math.min(1,(T-1659)/(u?104:94))),L=a(y*8+1.05*a(y*3)+E*1.83)+.56*s(y*16+E*2.6),A=.006*L+(u?.051:.029)*L*Math.sin(o*Math.sqrt(E)),_=(.133*k+S*(u?-.049:.032)+1.2*a(y*3))*(1-E),C=.061*Math.max(0,-a(2*y)*Math.sign(S))*(1-E);return[S*(A+C),_+L*E*(1-E)*5,k*(A+C)]},w?13:65)}function r(f=!1){const p=[8672065,!0],u=[5518633],g=[[1613,76,88,-2,6,0,u],[1607,89,105,-4,6,0,u],[1605,96,114,-5,6],[1606,99,118,-6,6],[1609,100,119,-6,6,0,[13478776]],[1612,100,119,-6,6],[1627,101,119,-7,6],[1630,101,118,-8,6,0,u],[1632,99,117,-9,6],[1635,97,116,-10,6],[1640,100,118,-11,6],[1659,96,112,-14,5],[1676,87,101,-19,4],[1696,73,84,-21,3],[1711,58,66,-21,3],[1723,41,48,-20,2],[1729,24,29,-18,2],[1731,0,0,-18,2]],v=f?[0,3,7,11,13,15,17].map(m=>g[m]):g;n(0,0,v,p,(m,b,x,M,y)=>{const z=Math.min(1,Math.max(0,(x-1635)/96)),T=(.005+.026*a(o*Math.sqrt(z)))*(a(m*8+x*.016)+s(m*5)*.51),S=Math.max(0,-s(m)),k=Math.max(0,Math.min(1,(1615-x)/10)),E=.141*y+8.5*S*S;return[M*T,(E-M*.028+1.4*a(m*3))*(1-z),y*T+S*(21+4*k)*(1-z)]},f?13:57)}function c(f,p,u=!1){const w=[13214048],g=[10054713],v=[5849130],m=[[1642,83,98,12,0,0,v],[1632,95,113,12,0,0,v],[1632,101,118,12,0,0,g],[1636,106,123,12],[1640,111,128,12],[1637,151,166,10],[1629,187,201,9],[1626,200,215,8,0,0,g],[1627,203,218,8],[1630,205,220,8],[1633,204,219,8,0,0,g],[1635,201,216,8],[1636,198,213,8],[1640,180,195,9],[1648,145,160,11],[1650,113,130,12],[1653,109,126,12],[1656,110,127,12,0,0,g],[1658,111,128,12,0,0,v],[1667,110,127,12,0,0,v],[1670,109,126,12,0,0,g],[1673,107,124,12],[1694,105,121,12],[1715,99,114,11],[1735,89,102,10],[1747,76,87,9],[1755,58,68,8],[1759,32,38,7],[1757,0,0,6]],b=u?[0,4,8,11,15,18,20,24,26,28].map(x=>m[x]):m;n(f,p,b,w,(x,M,y,z,T)=>{const S=Math.max(0,(Math.hypot(z,T)-124)/96),k=.011*a(x*5)*S,E=(.086*T-.029*z)*(1-Math.max(0,(y-1667)/98)),L=6.5*a(3*x)+4.8*s(2*x)+1.3*a(11*x),A=y>=1656&&y<=1670?.84*a(26*x):0;return[z*k,E+S*L+A,T*k]},u?17:81)}function h(f,p,u=!1){const w=[14339512],g=[11700042],v=[15984597],m=[[1293,207,166,-116,0,1.278],[1297,208,167,-116,0,1.276,v],[1300,208,168,-115,0,1.275,g],[1303,208,168,-115,0,1.274,v],[1310,205,166,-113,0,1.271],[1345,187,165,-97,0,1.25],[1374,176,160,-82,0,1.207],[1395,163,158,-68,0,1.139],[1421,151,161,-57,0,1.05],[1447,145,155,-51,1,1.035],[1486,132,147,-36,3,1.028],[1513,123,141,-27,4,1.023],[1568,111,133,-16,6,.993],[1594,107,130,-13,6,.867],[1609,106,127,-10,6,.755],[1622,105,124,-9,6,.558,v],[1629,106,122,-9,6,.288],[1632,106,121,-9,6],[1635,106,122,-9,6,0,v],[1637,108,123,-9,6,0,g],[1641,108,123,-9,6,0,g],[1643,108,123,-9,6,0,v],[1646,108,123,-10,6,0,g],[1649,105,121,-11,6,0,v],[1653,107,122,-12,6],[1662,111,125,-15,6],[1686,108,123,-18,6],[1714,99,114,-24,5],[1737,87,97,-26,5],[1756,65,75,-24,4],[1768,41,46,-22,3],[1772,0,0,-20,3]],b=u?[0,7,11,13,16,17,26,28,30,31].map(y=>m[y]):m,x=(y,z,T,S,k)=>{const E=Math.min(1,Math.max(0,(1628-T)/335)),L=1.7*a(3*y+E*.257)+a(10*y+E),A=Math.min(1,Math.max(0,(T-1649)/13))*Math.max(0,(1772-T)/110),_=(.017+.06*E)*a(11*y+L*.56)+.018*E*s(19*y)+A*(.044*s(9*y+.76*a(4*y)+T*.024)+.024*a(15*y-.018*T)),R=Math.max(0,1-E*6),C=Math.min(1,Math.max(0,(s(y)+.89)/.51)),G=.394*Math.max(0,1505-T)*C*C*(3-2*C),K=1-Math.min(1,Math.max(0,(1628-T)/110)),X=Math.min(1,Math.max(0,(T-1649)/123));return[S*_+E*9*a(y*2+E)+S*.042*K,R*(.053*k-.027*S)+E*4.65*L+G+A*(.041*k+3.1*s(4*y)+2.5*a(7*y))-29*X,k*_+21*K]},M=u?13:73;u||n(f,p,[[1634,87,102,-7,6],[1629,96,113,-7,6],[1630,101,119,-8,6],[1635,105,120,-9,6]],v,x,M),n(f,p,b,w,x,M),n(f,p,b.filter(y=>y[0]<=1632),w,x,M,!0)}function d(f,p){if(!p){const z=[f==="farmer"?10057035:f==="merchant"?11376247:13613460],T=[14863528],S=[7888967];n(0,0,[[1415,141,127,19,0,0,S],[1413,157,132,23],[1417,171,136,24,0,0,T],[1421,173,137,25],[1426,154,129,21],[1434,131,121,15],[1440,139,123,13],[1445,141,128,13],[1453,136,125,13,0,0,S],[1458,128,119,10],[1464,115,108,8],[1473,109,104,8],[1479,103,96,5,0,0,T],[1481,92,86,5],[1471,67,59,3]],z,(k,E,L,A,_)=>{const R=.018*a(k*7+L*.084)+.022*a(k*4-L*.031),C=Math.max(0,s(k+.279)),G=Math.max(0,Math.min(1,(1458-L)/37));return[A*R,5.6*a(k*2+.026*L)+2*a(k*5)-G*(104*C**7+7*s(k*3)),_*R+12*G*C]},47);return}const u=f==="matron"||f==="artisan"||f==="porter",g=[f==="matron"?9996664:f==="artisan"?9980714:f==="porter"?8741706:f==="clerk"?5660780:7495496,!0],v=[6839112,!0],m=[u?13806951:11441267],b=f==="artisan"?.82:f==="clerk"?.44:u?1:.67,x=[[1383,197,107,6,0,0,v],[1393-117*b,258+53*b,135+42*b,10,0,0,v],[1381-117*b,282+57*b,147+48*b,11,0,0,v],[1378-117*b,290+57*b,154+48*b,11,0,0,v],[1381-117*b,296+57*b,158+48*b,11],[1386-117*b,295+57*b,158+48*b,11,0,0,m],[1389-117*b,295+56*b,158+47*b,11,0,0,v],[1391-117*b,294+55*b,158+46*b,11]];x.push([1393-79*b,298+39*b,164+33*b,10],[1396-38*b,293+29*b,159+22*b,10],[1398-12*b,283+13*b,153+17*b,7]);const M=12;x.push([1402,273,155+M,8],[1415,242,149+M,7],[1428,192,136+M,4],[1431,165,131,6],[1437,156,135,4],[1444,142,126,4],[1450,121,114,5],[1455,112,111,3],[1461,116,114,5],[1465,116,114,6,0,0,v],[1468,115,111,7],[1474,109,105,7],[1477,105,100,7,0,0,m],[1478,85,74,5],[1463,66,57,4]);const y=f==="matron"||f==="customer";n(0,0,x,g,(z,T,S,k,E)=>{const L=a(z),A=s(z),_=Math.max(0,Math.min(1,(1448-S)/59)),R=_*(.82+b*.18)*(1-.44*L*L),C=.043*s(z*8+.027*S+.83*a(z*3))+.016*a(14*z+.05*S),G=.016*a(2*z+S*.093)+.006*s(7*z-S*.033),K=T===0?0:T<8?1:Math.max(0,Math.min(1,(1416-S)/(28+104*b))),X=K*(-55*A*A-13*A+9*a(4*z)+8*L-(1-b)*(28+13*L*L)+4*a(9*z+2*a(z*4))),V=y?Math.max(0,Math.min(1,(S-1395)/72))*(13+11*Math.max(0,A)):0;return[k*(.231*_*A*A+.053*K*(1-b)+R*C+G),X+2.9*a(z*3+S*.029)+4.2*s(2*z+.021*S)-K*(u?55:37)*Math.max(0,s(z+.672))**6-V,E*(.419*_*L*L+R*C+G+Math.max(0,-A)*.09*_)]},53)}return{wool:l,bonnet:r,veil:h,harvest:c,collar:d}}const I1=`// The cylindrical scan and its orthographic crown are both in the
// bind pose. Gradients are in millimetres. Differentiate atan analytically
// so filtering across the back seam never samples an entire mip level.
varying vec4 complexion;
varying vec4 gaze;
varying vec3 faceX,faceY;
uniform sampler2D paint;

// Three adjacent banks share one sampler. Keep the local gradients in
// the same units as the page when mapping them to the complete sheet.
vec3 paintStudy(float bank,vec2 uv,vec2 dx,vec2 dy){
  const vec2 page=vec2(1./3.,1.);
  uv.x=bank+clamp(uv.x,.002,.998);
  return textureGrad(paint,uv*page,dx*page,dy*page).rgb;
}

// Interpolate four neighbouring samples in a patch of resting skin.
// The seed travels with the person, even while the eyelids and jaw move.
float stipple(vec2 p){
  vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 q=dot(floor(p),vec2(.1031,.3173))+vec4(0.,.1031,.3173,.4204);
  q=fract(q);
  q*=q+33.33;
  q=fract(q*(q+q));
  vec2 v=mix(q.xz,q.yw,f.x);
  return mix(v.x,v.y,f.y);
}

vec3 portrait(vec4 mark,vec3 axis,vec3 color,out vec4 detail,out vec4 reliefSample){
  const vec2 sheet=vec2(768.,1696.);
  int studyId=studyIndex(mark.w);
  float bank=float(studyId/3),row=float(studyId%3);
  vec2 r=mark.xz-vec2(0.,.01);
  float u=.5+atan(r.x,r.y)*.159154943;
  float h=clamp((1.784-mark.y)*1000.,9.,375.);
  vec3 px=dFdx(mark.xyz),py=dFdy(mark.xyz);
  vec2 azimuth=vec2(r.y,-r.x)*(.159154943/max(.00011,dot(r,r)));
  vec2 gx=vec2(dot(azimuth,px.xz),px.y*1000./sheet.y);
  vec2 gy=vec2(dot(azimuth,py.xz),py.y*1000./sheet.y);
  // Locations of the irises in each study. A small motion of
  // the gaze stops at the lid margin. The eyelid closes over it.
  vec3 eyes=features[studyId].xyz;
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
  vec3 study=paintStudy(bank,uv,gx,gy);
  if(mask>.001){
    uv.y=1.-(row*384.+eyes.z-7.09+.25*gap)/sheet.y;
    study=mix(study,paintStudy(bank,uv,gx,gy),mask);
  }
  // At the pole a cylindrical wrap collapses to a point. Use a second
  // projection of the original scan wherever the hair turns upwards.
  float high=smoothstep(1.639,1.694,mark.y);
  float top=high*max(smoothstep(.21,.79,axis.y),1.-smoothstep(.022,.067,length(r)));
  if(top>.001){
    vec2 cap=(vec2(row*256.+128.,1280.)+mark.xz*1000.)/sheet;
    vec2 scale=vec2(1000.,-1000.)/sheet;
    vec3 crown=paintStudy(bank,vec2(cap.x,1.-cap.y),px.xz*scale,py.xz*scale);
    study=mix(study,crown,top);
  }
  // Keep the vertex study under the chin and behind the ears. There a
  // projection from outside would merge distinct folds of skin.
  float side=smoothstep(.19,.28,abs(u-.5));
  float strength=smoothstep(1.491,1.534,mark.y)*
    mix(1.,smoothstep(1.527,1.602,mark.y),side);
  float tone=dot(study,vec3(.29,.592,.118));
  float beard=(studyId==1||studyId>=7)?smoothstep(1.514,1.552,mark.y)*(1.-smoothstep(1.554,1.589,mark.y)):0.;
  float hairline=mix(1.643,1.586,smoothstep(.072,.145,abs(u-.5)));
  float locks=max(beard,max(smoothstep(hairline-.024,hairline,mark.y),
                            side*smoothstep(1.518,1.628,mark.y)));
  float hair=locks*(1.-smoothstep(.063,.187,tone))*strength;
  if(studyId==6){
    // At the temples the pale locks are lighter than the skin.
    float neutral=1.-smoothstep(.104,.394,(study.r-study.b)/max(.02,tone));
    hair=max(hair,neutral*locks*strength);
  }
  float fine=1.-smoothstep(.0012,.0048,length(px)+length(py));
  float grain=log2(.008+tone);
  float relief=fine*mix(.000048,.000378,hair)*grain;
  reliefSample=vec4(0.);
  float front=smoothstep(.037,.081,mark.z)*smoothstep(1.468,1.492,mark.y);
  front*=1.-smoothstep(1.68,1.71,mark.y);
  if(front>.001&&fine>.001){
    vec2 sampleAt=(vec2(row*256.+128.,-1464.)+mark.xy*1000.)/sheet;
    vec3 n=paintStudy(bank,sampleAt,px.xy*1000./sheet,py.xy*1000./sheet)*2.-1.;
    float valid=smoothstep(.277,.77,dot(axis,n))*smoothstep(.025,.43,n.z);
    vec3 facing=mat3(faceX,faceY,cross(faceX,faceY))*n;
    reliefSample=vec4(facing,front*fine*valid*(.926-hair*.57));
  }
  // The beard greys before the hair over the ear. Preserve dark roots
  // and individual strands in both projections, leaving the pupils alone.
  float hue=fract(4.137*abs(gaze.z));
  float silver=smoothstep(.691,.982,gaze.z);
  float temples=smoothstep(.057,.161,abs(u-.5));
  float frost=silver*clamp(.431+.52*temples+.416*beard,0.,1.)*hair;
  vec3 locksTint=mix(vec3(.526,.517,.499),vec3(2.07,1.392,.935),hue);
  vec3 shade=mix(complexion.rgb,locksTint,hair);
  vec3 fibre=vec3(.91,.892,.839)*pow(max(tone,.003),.536);
  vec3 colour=mix(study*shade,fibre,frost);
  // The colour studies lose detail at about a millimetre. Break up
  // the smooth cheek highlight at that scale. Broader marks cluster
  // across the cheekbones and bridge, clear of the lips and eyes.
  float flesh=fine*(1.-hair)*(1.-eyeball)*smoothstep(.056,.18,tone);
  float sheen=eyeball;
  if(flesh>.001){
    vec2 mm=vec2(u*768.,h)+vec2(53.11,21.73)*gaze.z;
    float mottling=stipple(mm*.183)-.5;
    float pores=stipple(mm*1.163)-.5;
    float bridge=1.-smoothstep(.012,.036,abs(mark.x));
    float cheek=smoothstep(5.,17.,delta.y+bridge*8.)*(1.-smoothstep(26.,49.,delta.y));
    float sun=front*cheek*(.21+.79*fract(17.91*abs(gaze.z)));
    float scatter=stipple(mm*.532+mottling*.37);
    float freckles=sun*smoothstep(.736,.965,scatter);
    float resolve=1.-smoothstep(.00084,.0024,length(px)+length(py));
    float poresVisible=pores*resolve;
    colour*=1.+flesh*(vec3(.079,.122,.105)*mottling+.092*poresVisible-
      vec3(.26,.39,.455)*freckles);
    relief+=flesh*(.000052*poresVisible+.000032*mottling);
    // A narrower reflection along the nose and above the brows.
    float brow=1.-smoothstep(3.,21.,abs(delta.y+26.));
    sheen+=front*flesh*(max(.323*cheek*bridge,.168*brow)+.084*mottling);
  }
  if(hair*fine>.001){
    vec2 flow=vec2(768.*u,h);
    flow.x+=5.78*sin(h*.042+u*13.2)+1.08*sin(h*.096-u*39.);
    flow.y+=13.*stipple(flow*.051);
    float strand=stipple(flow*vec2(1.09,.112))-.5;
    float curl=stipple(flow*vec2(.26,.065))-.5;
    float lock=hair*fine*(strand+.463*curl)*(1.-.43*smoothstep(.22,.38,tone));
    colour*=1.+.48*lock;
    relief+=.000124*lock;
  }
  detail=vec4(catchlight,hair,relief,clamp(sheen,0.,1.));
  vec3 skin=mix(color,colour*(1.-lash*.614),.963*strength);
  // The chin hides part of the sky from the throat. Let the occlusion
  // fade around the sides of the neck and out to the point of the jaw.
  float throat=(1.-smoothstep(.061,.113,mark.z))*smoothstep(-.037,.048,mark.z);
  skin*=1.-.58*throat*(1.-smoothstep(1.462,1.512,mark.y));
  // The scanned surface continues over each lip. Occlusion increases
  // just inside its edge. At rest the two returns are folded together.
  float inside=smoothstep(.04,.76,gaze.w);
  vec3 lining=vec3(.052,.012,.009);
  if(gaze.w>.8){
    float x=mark.x-features[studyId].w;
    float tooth=abs(fract(x*119.4+.01)-.5);
    float edge=1.-.41*smoothstep(.34,.5,tooth);
    vec3 ivory=vec3(.29,.239,.181)*edge;
    lining=mix(lining,ivory,smoothstep(.81,1.,gaze.w));
  }
  return mix(skin,lining,inside);
}
`;function H1(i,e,t={value:new Ge}){const a=new xi(1,1,1,10),s=new Ht({uniforms:{clock:e,fillTint:t},side:Ke,transparent:!0,depthWrite:!1,vertexShader:`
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
      }`}),o=new Le(a,s,i.length),n=new he;return i.forEach((l,r)=>o.setMatrixAt(r,n.makeTranslation(...l))),o.name="Hearth smoke",o.computeBoundingSphere(),o.boundingSphere.radius+=27,o.renderOrder=2,o}const Zn=new WeakMap,U1={horse:.722,goat:.267,dog:.222,cow:.37};function G1(i,e){const t=Zn.get(i);if(t)return t;const a=U1[e],s=i.getAttribute("position"),o=i.index,n=new Int32Array(s.count);for(let h=0;h<s.count;h++)n[h]=s.getY(h)<a?h:-1;function l(h){for(;h!==n[h];)n[h]=n[n[h]],h=n[h];return h}for(let h=0;h<o.count;h+=3)for(let d=0;d<3;d++){const f=o.getX(h+d),p=o.getX(h+(d+1)%3);n[f]!==-1&&n[p]!==-1&&(n[l(f)]=l(p))}const r=new Map;for(let h=0;h<s.count;h++){if(n[h]<0)continue;const d=l(h);r.has(d)||r.set(d,[]),r.get(d).push(h)}const c=new Array(s.count);for(const h of r.values()){const d=Math.min(...h.map(m=>s.getY(m))),f=d>.01;if(f&&s.getZ(h[0])>-.32)continue;const p=h.filter(m=>s.getY(m)<d+.05),u=p.reduce((m,b)=>m+s.getX(b),0)/p.length,w=p.reduce((m,b)=>m+s.getZ(b),0)/p.length,g=u>(e==="dog"||e==="cow"?-.065:0)?1:-1,v={x:f?u:g*Math.max(.01,Math.abs(u)),y:a,z:w,side:f?0:g*Math.sign(w),ground:f?0:d};for(const m of h)c[m]=v}return Zn.set(i,c),c}function V1(i,e,t,a,s,o,n=!0){for(let l=0;l<(n?3:1);l++){const r=l===0?9:7;for(let c=0;c<r;c++){const h=c/(r-1),d=.119+h*1.177+.069*l,f=Math.sin(d),p=Math.cos(d),u=(.255-.054*h+.009*Math.sin(c*2.648))*[1,.643,.404][l],w=(.028-.003*h)*[1,.947,.716][l],g=n?l===0?[0,.26,.473,.691,.832,.927,.984,1]:[0,.33,.66,.881,.974,1]:[0,.57,1],v=s();for(let b=0;b<g.length;b++){const x=g[b],M=Math.sin(x*Math.PI),y=w*(.264*(1-x)+Math.pow(M,.66)*(.61+.44*x)+.017),z=u*x,T=.024*x+.009*M,S=.016*l*(.352+.68*M)+.006*h;for(const[k,E,L]of[[-1,-.39,11580329],[-.068,.079,15066587],[0,.186,16775914],[.083,.096,16184552],[1,.123,14015182],[.074,-.037,12699587],[-.13,-.098,13225413]]){const A=k*y,_=f*z+A*p-.016*M+.018*x*x,R=E*y+S,C=.113+.005*h+.35*_+T+.937*R,G=1.673-.027*h+z*p-A*f+.017*M-.004*k*k*M,K=.031-.044*h-.937*_-.047*x*x+.35*R;a(i*C,e+G,t+K,L)}if(b)for(let k=0;k<7;k++){const E=v+7*(b-1)+k,L=v+7*(b-1)+(k+1)%7;i>0?o.push(E,L,E+7,L,L+7,E+7):o.push(L,E,E+7,L+7,L,E+7)}}const m=v+(g.length-1)*7;for(let b=1;b<6;b++)i>0?o.push(m,m+b,m+b+1,v,v+b+1,v+b):o.push(m,m+b+1,m+b,v,v+b,v+b+1)}}}const La=14657418,kr=Qe.depth+Qe.setback,Mr=Qe.base-Qe.floor,Tr=[.589,.622,.565,.445],Sr=[-.002,.002,.003,.006];function q1(i){return Qe.radius*Math.sqrt(1-((i-Qe.belly)/Qe.rise)**2)}function $1(i,e,t){const a=(o,n,l)=>{const r=q1(n)+l;return[t*r*Math.cos(o),Mr+n,kr+r*Math.sin(o)]},s=(o,n,l=14)=>i(o,n,l,0,!1,[0,1,0]);s(e,[[[t*.153,1.235,.479],.029,.026],[[t*.145,1.242,.496],.033,.029],[a(-.487,.153,.034),.035,.029],[a(-.412,.156,.03),.037,.028],[a(-.315,.158,.026),.041,.025],[a(-.21,.16,.022),.043,.021],[a(-.093,.16,.02),.044,.019],[a(-.009,.16,.018),.043,.017],[a(.067,.16,.016),.041,.014],[a(.121,.16,.015),.037,.011],[a(.159,.16,.013),.028,.007]],24);for(let o=0;o<4;o++){const n=.0109-o*54e-5,l=Tr[o],r=.192-.0211*o,c=Sr[o],h=(p,u)=>a(.082+l*p,r+c*p+.0014*Math.sin(5.1*p+.9*o),u),d=(p,u,w)=>[h(p,n*u+w),n*u*.97,n*u];s(e,[d(-.179,1.18,.006),d(-.043,1.21,.004),d(.037,1.14,.0024),d(.147,.987,.0013),d(.263,.946,.001),d(.337,.981,.001),d(.398,1.009,.001),d(.452,.982,.001),d(.514,.915,8e-4),d(.613,.863,87e-5),d(.672,.896,87e-5),d(.715,.909,77e-5),d(.77,.841,71e-5),d(.835,.821,52e-5),d(.887,.807,47e-5),d(.918,.757,48e-5),d(.949,.67,.00116),d(.978,.473,.00312),d(.993,.263,.00498),d(1,.089,.00684)]);const f=(p,u,w)=>[h(p,n*w),n*u,n*.119];s(La,[f(.799,.21,1.636),f(.818,.392,1.636),f(.86,.492,1.626),f(.918,.483,1.554),f(.941,.402,1.463),f(.953,.216,1.372)],12)}s(e,[[a(-.213,.175,.028),.02,.016],[a(-.311,.185,.021),.021,.016],[a(-.39,.191,.018),.019,.016],[a(-.472,.196,.016),.017,.014],[a(-.55,.202,.014),.015,.013],[a(-.614,.206,.014),.0145,.013],[a(-.688,.211,.014),.014,.0127],[a(-.763,.213,.013),.013,.0119],[a(-.818,.214,.012),.012,.011],[a(-.86,.215,.012),.009,.009],[a(-.882,.215,.012),.005,.005],[a(-.894,.215,.011),.001,.001]])}const B1=`
// Coordinates in the hanging hand. The tendons spread across the back
// of the hand and meet the first row of joints under the knuckles.
void restingHand(vec4 mark,float pixel,inout vec3 dye,inout float relief){
  float nearHand=1.-smoothstep(.003,.011,pixel);
  if(nearHand<=0.)return;
  float fine=1.-smoothstep(.0007,.0029,pixel);
  vec3 p=mark.xyz*1000.;
  float fan=smoothstep(-7.,79.,p.y);
  float spacing=mix(11.6,20.7,fan)+max(0.,p.y-76.)*.043;
  float digit=clamp(floor(2.-p.z/spacing),0.,3.);
  float root=vec4(69.,72.,69.,61.)[int(digit)];
  float reach=vec4(84.,92.,87.,74.)[int(digit)];
  float across=p.z-(1.5-digit)*spacing;
  float along=(p.y-root)/reach;
  float knuckle=1.-smoothstep(.02,.19,abs(along));
  float joint=min(abs(along-.417),abs(along-.681));
  float fold=abs(joint-.009+.0007*across*across+.004*sin(across));
  float wrinkle=(1.-smoothstep(.002,.021,fold))*fine;
  float ridge=1.-smoothstep(.47,5.75,abs(across+.93*sin(p.y*.117+digit)));
  float back=smoothstep(.0,17.,p.y)*(1.-smoothstep(54.,78.,p.y))*smoothstep(0.,12.,p.x);
  float thumb=smoothstep(38.,50.,p.z);
  float tendon=back*ridge;
  float vein=1.-smoothstep(.1,2.1,abs(p.z+.409*p.y-18.+2.*sin(.142*p.y)));
  float shade=.068*tendon-.142*wrinkle-.25*(1.-smoothstep(1.,27.,p.y))-
    .191*fan*smoothstep(6.7,11.3,abs(across))*(1.-thumb);
  float warm=knuckle+.86*(1.-smoothstep(.021,.155,joint))+.5*smoothstep(.81,1.,along);
  float grain=sin(3.21*p.y+sin(1.34*p.z))*cos(2.84*p.z+.65*p.y);
  dye*=1.+nearHand*(vec3(.084,-.139,-.086)*warm+vec3(-.173,.03,.079)*vein*back+
    shade+.052*grain*fine);
  relief+=.001*nearHand*(.43*tendon+.132*vein*back+.24*knuckle*ridge-.182*wrinkle+.036*grain*fine);
  if(mark.w>2.42){
    float edge=smoothstep(.846,.919,along+.002*across*across);
    dye*=vec3(.886,.897,1.)+vec3(.319,.436,.43)*edge;
  }
}
void workingHands(vec4 mark,float pixel,inout vec3 dye,inout float relief){
  float mm=1000.*pixel;
  float fine=1.-smoothstep(.65,2.44,mm);
  float nearHand=1.-smoothstep(2.85,9.1,mm);
  if(nearHand<=0.)return;
  vec2 radial=vec2(abs(mark.x),mark.z-${kr});
  float angle=atan(radial.y,radial.x),h=1000.*(mark.y-${Mr});
  float k=clamp(floor((192.-h)/21.1+.5),0.,3.);
  float arc=vec4(${Tr})[int(k)];
  float run=vec4(${Sr})[int(k)]*1000.;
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
`,{sin:Te,cos:He}=Math,ft=J.smoothstep;function W1(i,e,t,a){let s,o,n;if(i==="sleeve"){const l=He(t)*a,r=.54+.46*Te(t),c=(1-ft(Math.abs(e-1.071),.037,.154))*(.36+.64*r),h=1-ft(Math.abs(e-.926),.019,.084),d=He(91*(e-1.068)+1.62*l-.58*Te(2*t)),f=Te(104*(e-.927)-1.9*l+.42*Te(t)),p=Te(t*5+.71*He(2*t)+4.8*e+.27*a);s=(.043*p+.013*Te(9*t-5*e))*(.45+.55*ft(e,.858,.931))+.104*c*d+.071*h*f,o=.002*p+.011*c*l-.006*h*l,n=.16*c*(1-d)+.095*h*(1-f)+.044*(1-p)}else if(i==="skirt"){const l=ft(e,.691,.983),c=11*(t+.051*Te(3*t+1.1*e)-.028*He(5*t-1.8*e))+1.49*e+.54*Te(2*t+e),h=.71*He(c)-.23*He(2*c)+.176*Te(7*t-1.28*e),d=He(41*(e-.819)+1.54*Te(3*t)+Te(2*t));s=(.101-.064*l)*h+.028*d*l*(1-ft(e,.9,.98)),o=(1-l)*(.009*Te(3*t)+.006*Te(5*t+.91)+.004*h),n=.225*Math.max(0,-h)+.066*l*(1+d)}else{const l=1-ft(Math.abs(e-1.066),.024,.15),r=ft(e,1.098,1.3)*(1-ft(e,1.33,1.43)),c=He(83*(e-1.042)+1.84*Te(2*t)+.61*Te(5*t)),h=He(8*t+1.17*Te(3*t+5*e)-2.11*e),d=Te(2.5*t+1.22*Te(2*t)+7*e)*He(t*.5);s=.034*h+.041*l*c+.026*r*d,o=.012*l*Te(3*t+.57)+.009*r*Te(2*t+1.23),n=.097*l*(1-c)+.068*(1-h)+.084*r*Math.abs(He(t))}return[1+s,o,1-n]}function K1(i,e,t,a){function s(h,d,f=8,p=0,u=!1,w=[1,0,0],g=!1){const v=new F(...w),m=new F,b=new F;let x=t();const M=x;for(let y=0;y<d.length;y++){const[z,T,S=T]=d[y],k=d[Math.max(0,y-1)][0],E=d[Math.min(d.length-1,y+1)][0];b.set(E[0]-k[0],E[1]-k[1],E[2]-k[2]).normalize(),v.addScaledVector(b,-b.dot(v)).normalize(),m.crossVectors(b,v);for(let L=0;L<f;L++){const A=Math.PI*2*L/f,_=p*A+.24*y+.82*Math.sin(2*A-.22*y),R=g?ft(y,6,12)*(1-ft(y,22,28)):0,C=R*He(1.717*y+1.82*Te(A)+.61*He(2*A+.135*y)),G=p?1+.048*Te(_)-.018*He(_*2)+.087*C:1,K=T*G*Math.cos(A),X=S*G*Math.sin(A),V=p?.004*Te(A*2+.62*y)+.008*R*Te(A+.118*y):0;if(i(z[0]+v.x*K+m.x*X+b.x*V,z[1]+v.y*K+m.y*X+b.y*V,z[2]+v.z*K+m.z*X+b.z*V,h,u,1-.122*(R-C)),y){const te=x+L,be=x+(L+1)%f;a.push(te-f,be-f,te,be-f,be,te)}}x+=f}for(const y of[!1,!0]){const z=t(),T=y?x-f:M;i(...d[y?d.length-1:0][0],h,u);for(let S=0;S<f;S++){const k=T+S,E=T+(S+1)%f;y?a.push(z,k,E):a.push(z,E,k)}}}function o(h,d,f,p,u,w=!1){const g=u?[[.755,.332,-.483,.101],[.769,.33,-.487,.103],[.794,.327,-.476,.101],[.838,.32,-.443,.092],[.906,.315,-.386,.104],[.99,.302,-.314,.094],[1.07,.293,-.263,.084],[1.17,.283,-.216,.094],[1.27,.268,-.192,.13],[1.334,.269,-.179,.17],[1.39,.208,-.158,.175],[1.432,.144,-.126,.163],[1.448,.094,-.109,.121]]:[[.233,.318,-.325,.145],[.252,.321,-.328,.145],[.279,.318,-.321,.144],[.411,.313,-.306,.145],[.576,.302,-.28,.133],[.734,.29,-.255,.12],[.921,.282,-.243,.092],[1.103,.274,-.222,.061],[1.239,.257,-.168,.037],[1.302,.235,-.144,.032],[1.349,.206,-.129,.033],[1.385,.17,-.109,.037],[1.402,.106,-.094,.045]],v=w?[g[0],g[5],g[9],g[12]]:g,m=w?4:52;for(const b of[!1,!0]){let x=t();for(let M=0;M<v.length;M++){const[y,z,T,S]=v[M];for(let k=0;k<=m;k++){const E=2*k/m-1,L=E*1.37,A=E*21+1.15*Math.sin(5*E+y*1.6)+.85*y,_=Math.min(1,(1.57-y)*2.2),R=(.021*Math.cos(A)-.004*Math.cos(2*A)+.007*Math.sin(11*E))*_,C=S*(1-Math.cos(L))/.801,G=z*Math.sin(L)/.98-R*Math.sin(L),K=(.032*E*E+.012*Math.sin(7*E)-.49*R)*Math.max(0,1-.9*(y-v[0][0])),X=T+C+R*Math.cos(L)+(b?.004:0)+.0024*Math.sin(3*E);if(i(G,f+y+K,p+X,h,d),M&&k){const V=x+k-1,te=V+1,be=V-m-1;b?a.push(be,be+1,V,V,be+1,te):a.push(be,V,be+1,be+1,V,te)}}x+=m+1}}}function n(h,d,f,p){const[u,w,g]=f,v=(m,b,x)=>[u+d*m,w-b,g+x];s(h,[[v(0,-.025,-.005),.022,.03],[v(0,-.012,-.003),.023,.031],[v(.001,0,0),.021,.032],[v(.001,.017,.002),.022,.035],[v(.001,.032,.003),.021,.039],[v(.002,.045,.003),.019,.042],[v(.003,.059,.002),.017,.043],[v(.003,.067,.001),.016,.042],[v(.002,.076,.001),.012,.037],[v(.001,.082,.003),.005,.028]],20);for(let m=0;m<4;m++){const b=.031-.0207*m,x=[.069,.072,.069,.061][m],M=[.084,.092,.087,.074][m],y=[.0106,.0107,.0101,.0093][m],z=.055+.042*m,T=.353+.112*m,S=.672+.129*m,k=(E,L=0)=>{const A=M*Math.min(.423,E),_=M*Math.max(0,Math.min(.279,E-.423)),R=M*Math.max(0,E-.702),C=E>.702?S:E>.423?T:z,G=.008-.006*(1-ft(E,-.327,.01))-A*Te(z)-_*Te(T)-R*Te(S),K=x+A*He(z)+_*He(T)+R*He(S);return v(G+L*He(C),K+L*Te(C),b+.0039*(1.46-m)*E+.0016*Te(3*E+.41*m))};s(h,[[k(-.318),y*.79],[k(-.146),y*1.13],[k(.008),y*1.19],[k(.104),y*1.053],[k(.26),y*.929],[k(.374),y*.984],[k(.423),y*1.026],[k(.481),y*.976],[k(.589),y*.875],[k(.702),y*.92],[k(.774),y*.842],[k(.879),y*.833],[k(.923),y*.773],[k(.968),y*.604],[k(.991),y*.347],[k(1),y*.09]],10,0,!1,[0,0,1]),p&&s(p,[[k(.78,y*.787),y*.22,y*.098],[k(.813,y*.799),y*.459,y*.112],[k(.863,y*.818),y*.515,y*.123],[k(.915,y*.773),y*.489,y*.117],[k(.952,y*.67),y*.381,y*.094],[k(.968,y*.599),y*.19,y*.084]],8,0,!1,[0,0,1])}s(h,[[v(-.004,.003,.014),.016],[v(-.008,.021,.028),.018],[v(-.011,.033,.036),.016],[v(-.016,.047,.042),.014],[v(-.021,.058,.046),.013],[v(-.024,.068,.048),.0118],[v(-.025,.078,.049),.0123],[v(-.026,.088,.047),.011],[v(-.025,.096,.043),.01],[v(-.024,.101,.041),.0071],[v(-.023,.103,.039),.001]],12),p&&s(p,[[v(-.026,.08,.06),.004,.0012],[v(-.026,.086,.059),.0067,.0013],[v(-.025,.093,.056),.0064,.0013],[v(-.024,.099,.052),.004,.001]],9)}function l(h){const d=(f,p,u)=>[-.135+f,.975+.85*(p-.975),.132+u];s(h,[[d(.007,.808,.019),.009,.008],[d(.002,.815,.019),.037,.024],[d(0,.836,.018),.054,.036],[d(-.004,.862,.014),.057,.039],[d(-.004,.889,.011),.053,.038],[d(-.003,.913,0),.041,.03],[d(.001,.934,-.012),.026,.018],[d(.003,.948,-.015),.023,.018],[d(.002,.954,-.013),.036,.025],[d(.001,.963,-.012),.032,.024]],26,7);for(const f of[-1,1]){const p=f*.011;s(6833452,[[d(p,.93,-.011),.01,.006],[d(p,.95,-.019),.011,.007],[d(p+.009,.985,-.028),.01,.007],[d(p+.018,1.005,-.045),.012,.007],[d(p+.022,.99,-.058),.01,.006]],7)}s(10320210,[[d(0,.933,-.01),.036,.029],[d(0,.941,-.011),.034,.029]],16,3),e(11240790,...d(.003,.938,.019),.009,.008,.006,7)}function r(h){const d=h?8804412:10053956,f=h?7487529:7489832,p=h?11171921:13015405,u=[[[.529,.271,.221,1.01],[.533,.273,.226,1.01],[.537,.273,.227,1.01],[.541,.273,.227,1.01],[.547,.273,.226,1.01],[.614,.261,.217,1.01],[.676,.25,.208,1.02],[.731,.242,.195,1.025],[.783,.232,.181,1.027],[.849,.224,.174,1.022],[.899,.215,.163,1.008],[.934,.203,.152,.991],[.953,.193,.146,.963],[.969,.179,.136,.923]],[[.994,.17,.14,.98],[1.011,.191,.153,.925],[1.038,.205,.157,.842],[1.084,.208,.153,.761],[1.141,.207,.158,.71],[1.198,.211,.161,.66],[1.241,.218,.159,.607],[1.251,.218,.159,.602],[1.254,.218,.16,.599],[1.258,.217,.16,.597],[1.261,.215,.157,.593]]],w=36;for(const[g,v]of u.entries()){let m=t();for(const[b,[x,M,y,z]]of v.entries()){const T=g?v.length-b-1:b;for(let S=0;S<=w;S++){const k=2*S/w-1,E=k*z,L=Math.sin(E),A=Math.cos(E),_=Math.min(T,S,w-S),C=(.005*Math.sin(15*E+1.17*Math.cos(E*3+x*5)+x*4)+.002*Math.sin(28*E+x*6))*Math.min(1,Math.abs(x-.976)*6),G=(g?.018:-.024)*(E*E-.5)+C*.35+.003*Math.cos(E*9+4*x),K=_===0?-.004:_===1?.001:0,X=_<2?f:_===2?p:d;if(i((M+C)*L,x+G*Math.min(1,Math.abs(x-.978)*9),(y+C+K)*A,X,!0),b&&S){const V=m+S-1,te=V-w-1;a.push(te,te+1,V,V,te+1,V+1)}}m+=w+1}}for(const g of[-1,1]){const v=(m,b,x)=>[g*m,b,x];s(f,[[v(.107,1.236,.132),.012,.004],[v(.11,1.266,.135),.013,.005],[v(.103,1.308,.141),.013,.005],[v(.097,1.348,.138),.013,.005],[v(.095,1.394,.108),.013,.005],[v(.102,1.421,.045),.012,.005]],9),e(13212255,...v(.107,1.244,.142),.007,.007,.004,8)}}function c(h,d,f,p,u,w){const g=u==="potter",v=u==="child",m=v?.208/.232:1,b=(y,z,T)=>[d*y*m,f+z,p+T],x=y=>[d*.232*m*(1-y)+w[0]*y,(f+1.088)*(1-y)+w[1]*y,(p+.204)*(1-y)+w[2]*y],M=[[b(.098,1.392,.003),.024,.05],[b(.126,1.397,.004),.032,.062],[b(.153,1.389,.005),.043,.068],[b(.174,1.379,.006),.055,.073],[b(.187,1.361,.01),.066,.077],[b(.193,1.339,.019),.073,.08],[b(.202,1.304,.036),.074,.08],[b(.209,1.269,.056),.068,.075],[b(.215,1.235,.076),.065,.07],[b(.218,1.201,.096),.062,.068],[b(.221,1.176,.112),.064,.07],[b(.224,1.161,.122),.06,.064],[b(.226,1.145,.134),.066,.067],[b(.228,1.128,.146),.061,.062],[b(.23,1.108,.166),.06,.065],[b(.23,1.095,.187),.061,.061],[b(.23,1.089,.21),.062,.061],[x(.112),.059,.062],[x(.17),.063,.062],[x(.218),.058,.057],[x(.254),.062,.066],[x(.31),.061,.063],[x(.348),.058,.056],[x(.39),.063,.059],[x(.455),.058,.056],[x(.506),.054,.056],[x(.54),.055,.054],[x(.565),.052,.05],[x(.64),.047],[x(.866),.039],[x(.968),.035]];if(v)for(const y of M){const z=.808+.192*ft(y[0][2],.197,.34);y[1]*=z,y[2]!==void 0&&(y[2]*=z)}else if(g)for(const[y]of M){const z=Math.max(0,Math.min(1,(f+1.304-y[1])/.212,(p+.515-y[2])/.283));y[1]+=.061*z}if(s(h,M,24,5,!0,[1,0,0],!0),g)s(13546901,[[x(.56),.061],[x(.592),.063],[x(.64),.057],[x(.691),.059],[x(.732),.053],[x(.763),.055],[x(.824),.049],[x(.848),.045]],18,5,!0),s(11701869,[[x(.584),.064],[x(.603),.064],[x(.614),.061]],18,5,!0);else{s(4731431,[[x(.572),.056],[x(.592),.059],[x(.653),.055],[x(.844),.045],[x(.888),.047],[x(.908),.044],[x(.933),.038]],16);for(const y of[.603,.85]){const z=y<.75?.06:.048;s(8015922,[[x(y),z],[x(y+.013),z+.001],[x(y+.032),z],[x(y+.045),z-.003]],16);const[T,S,k]=x(y+.022);e(11373661,T+d*(z-.005),S+.006,k+.021,.004,.005,.005,6)}}}return{seam:s,cloak:o,bentSleeve:c,palm:n,purse:l,apron:r}}const Fs=7622967,Po=4797222,Jn=12165490,vo=11373132,Y1=[0,1,0];function X1(i,e,t,a){for(const s of[-1,1])if(i(Fs,[s*.132,.814,-.197],[s*.128,1.518,-.171],.018,.016,7),i(Fs,[s*.133,.854,-.181],[s*.132,.85,-.467],.02,.024,7),!!a){i(Fs,[s*.134,.756,-.207],[s*.132,.836,-.422],.013,.014,6),i(Fs,[s*.132,.74,-.201],[s*.132,.851,-.197],.018,.018,7),e(Po,[[[s*.126,1.279,-.174],.025,.009],[[s*.127,1.378,-.113],.024,.009],[[s*.131,1.445,-.044],.026,.01],[[s*.129,1.459,.034],.028,.01],[[s*.122,1.424,.129],.029,.011],[[s*.109,1.339,.169],.026,.011],[[s*.107,1.198,.138],.025,.012],[[s*.131,1.081,.106],.02,.01],[[s*.163,1.016,.031],.019,.008],[[s*.158,.942,-.083],.018,.009],[[s*.133,.911,-.192],.02,.009]],10,0,!1,[1,0,0]);for(const[o,n]of[[1.324,.169],[1.298,.162]])i(vo,[s*.079,o,n],[s*.137,o,n],.005,.005,7);for(const o of[.079,.137])i(vo,[s*o,1.323,.169],[s*o,1.297,.161],.005,.005,7);t(vo,s*.11,1.364,.177,.005,.006,.003,6)}for(const[s,o]of[[.85,-.462],[.85,-.237],[1.487,-.176]])i(Fs,[-.211,s,o],[.212,s,o],.022,.022,6);for(const[s,o]of[10193253,6911336,9328704].entries()){const n=.976+.187*s,l=-.328+.009*s,r=s===1?.239:.213;if(!a){i(o,[-r,n,l],[r,n,l],.101,.102,8);continue}e(o,[[[-r,n,l],.089,.095],[[-r+.012,n,l],.104,.103],[[-.162,n,l],.109,.114],[[-.127,n,l],.089,.105],[[-.09,n,l],.097,.107],[[.036,n,l],.104,.109],[[.122,n,l],.09,.105],[[r-.019,n,l],.103,.108],[[r,n,l],.093,.099]],20,7,!0,Y1);for(const c of[-1,1]){const h=[];for(let d=0;d<=42;d++){const f=d*.501+.55*s,u=(.011+.00192*d)*(1+.037*Math.sin(f*4+.81*s));h.push([[c*(r+.0012),n+Math.cos(f)*u,l+Math.sin(f)*u],.0037])}e([6707004,5067334,6500898][s],h,5,0,!0)}}for(const s of[-1,1]){const o=s*.128;e(Jn,[[[o,1.383,-.17],.008],[[o,1.459,-.22],.008],[[o,1.456,-.35],.008],[[o,1.421,-.403],.008],[[o,1.347,-.418],.008],[[o,1.161,-.43],.008],[[o,.974,-.441],.008],[[o,.842,-.483],.008],[[o,.814,-.427],.008],[[o,.839,-.199],.008]],a?8:4),a&&(i(Po,[o,.832,-.466],[o,.83,-.433],.027,.028,8),i(Jn,[o,.91,-.463],[o+s*.024,.779,-.482],.006,.004,6))}}function Q1(i,e,t){const a=s=>[.19-.075*s,1.004+s,.012+.37*s];if(i(7423019,a(-.327),a(.126),.046,.048,t?14:6),!!t){for(const s of[-.333,-.316,-.119,.043,.115,.126])i(s===.043||s===-.119?Po:vo,a(s),a(s+.012),.051,.051,12);e(Po,[[[.197,.89,-.029],.017,.009],[[.126,1.108,-.223],.021,.009],[[-.07,1.33,-.184],.021,.008],[[-.129,1.423,-.097],.023,.01],[[-.131,1.456,-.021],.024,.011],[[-.124,1.434,.133],.024,.01],[[-.104,1.343,.177],.023,.011],[[-.055,1.281,.17],.023,.011],[[.06,1.18,.128],.022,.011],[[.159,1.094,.083],.018,.011],[a(.053),.019,.008]],10)}}const zr=2168853;function Z1(i,e,t,a){for(const n of[-1,1]){const l=(d,f,p)=>[n*d,f,i+p],r=(d,f,p,u=p,w=8)=>{const g=f.map(([v,m,b,x=p,M=u])=>[l(v,m,b),x,M]);a(d,g,w)};if(t(4665384,...l(.117,1.763,1.225),.014,.023,.032,14),t(zr,...l(.122,1.761,1.225),.012,.014,.022,14),r(2497818,[[.122,1.758,1.197,.001],[.126,1.768,1.205],[.129,1.775,1.218],[.128,1.775,1.23],[.123,1.768,1.241],[.116,1.76,1.251,.002]],.0035),r(4797997,[[.126,1.76,1.204,.001],[.129,1.752,1.214],[.126,1.749,1.226],[.119,1.752,1.24],[.114,1.756,1.246,.001]],.003),t(3153691,...l(.065,1.539,1.393),.007,.013,.024,12),r(4336932,[[.065,1.534,1.37,.0015],[.069,1.546,1.383],[.069,1.55,1.396],[.065,1.548,1.409],[.057,1.538,1.417,.002]],.004),r(3021847,[[.055,1.477,1.364,.001],[.063,1.49,1.37],[.069,1.503,1.384],[.068,1.513,1.4],[.063,1.514,1.416,.001]],.0025),!e)continue;const c=[[0,1.917,1.074],[.056,1.906,1.077],[.078,1.872,1.083],[.09,1.85,1.086],[.1,1.816,1.095],[.106,1.78,1.108],[.116,1.73,1.144],[.124,1.69,1.176],[.117,1.65,1.214],[.098,1.602,1.256],[.076,1.55,1.304],[.073,1.526,1.326]];r(4665637,c,.005,.013,10),r(7885623,c.slice(3).map(([d,f,p])=>[d+.0045,f+.004,p+.006]),.0016),r(4665637,[[.098,1.831,1.092],[.106,1.825,1.124],[.116,1.824,1.164],[.115,1.827,1.2],[.097,1.835,1.228],[.081,1.84,1.248],[.06,1.841,1.265],[.034,1.84,1.278],[0,1.837,1.281]],.006,.014,12),r(4665637,[[.119,1.659,1.201],[.088,1.61,1.282],[.077,1.596,1.313],[.066,1.6,1.36],[.055,1.604,1.39],[.033,1.605,1.408],[0,1.606,1.416]],.005,.014,10),r(4665637,[[.096,1.835,1.093],[.096,1.77,1.034],[.103,1.706,1.013],[.085,1.652,1.013],[.066,1.597,1.054],[.048,1.564,1.086],[0,1.556,1.096]],.0045,.011);for(const[d,f,p]of[[.106,1.831,1.096],[.13,1.697,1.17],[.118,1.656,1.212]])t(11635282,...l(d,f,p),.006,.009,.009,9),t(6834735,...l(d+.005,f,p),.002,.004,.004,7);const h=Array.from({length:19},(d,f)=>{const p=f*Math.PI/9;return[.077,1.517+.024*Math.cos(p),1.324+.024*Math.sin(p)]});r(10058062,h,.0043),r(4665637,[[.077,1.527,1.31],[.084,1.519,1.299],[.09,1.512,1.291],[.097,1.509,1.306],[.091,1.513,1.315],[.082,1.518,1.313]],.005,.009)}}function J1(i,e,t,a){const s=[[0,1.485,-.484,.286,0],[.094,1.48,-.477,.282,-.014],[.159,1.45,-.465,.276,-.015],[.218,1.409,-.456,.27,-.024],[.249,1.365,-.45,.26,-.035],[.279,1.313,-.438,.253,-.046],[.293,1.251,-.42,.243,-.049],[.296,1.187,-.405,.233,-.026],[.305,1.119,-.387,.215,-.025],[.306,1.079,-.373,.207,-.026],[.306,1.07,-.369,.201,-.027],[.305,1.062,-.365,.195,-.028],[.304,1.04,-.357,.188,-.028],[.302,1.035,-.35,.18,-.023],[.299,1.031,-.342,.169,-.019]];for(const n of[-1,1]){const r=e();for(let h=0;h<s.length;h++){const[d,f,p,u,w]=s[h],g=r+h*17;for(let v=0;v<=16;v++){const m=v/16,b=Math.sin(Math.PI*m),x=Math.min(1,h*.5)*Math.max(0,1-Math.abs(h-4)*.28),M=d+m*m*w+.031*x*Math.pow(1-m,1.8),y=f+.041*m-.04*Math.min(1,h/6)*b,z=h===10||h===13||v===1||v===15?11701328:h>=9||v<=1||v>=15?4468e3:3556427;if(i(n*M,y,p+(u-p)*m,z),h&&v){const T=g+v-1,S=T-16-1;n>0?t.push(S,S+1,T,T,S+1,T+1):t.push(S,T,S+1,S+1,T,T+1)}}}const c=(h,d,f)=>{a(f,h.map(([p,u,w])=>[[n*p,u,w],d,.013]),10,0,!1,[0,0,1])};c([[.115,1.463,.086],[.248,1.398,.083],[.29,1.308,.083],[.301,1.227,.083],[.309,1.12,.082],[.308,1.048,.081],[.28,.947,.08],[.226,.88,.078],[.154,.834,.078],[0,.806,.078]],.039,4270364),c([[.162,1.5,-.108],[.241,1.449,-.07],[.298,1.368,-.036],[.322,1.279,-.017],[.311,1.189,.024],[.282,1.068,.074],[.27,.999,.137],[.28,.973,.217],[.334,.958,.242],[.353,.953,.244]],.02,7161904)}const o=(n,l,r)=>{const c=[];for(let h=-9;h<=9;h++){const d=h/9,f=d*d;c.push([[d*.25,l-.139*f,n*(1-.39*f)],.027+.009*f,.041])}a(r,c,12,0,!1,[0,0,1])};o(-.324,1.571,5255201),o(.231,1.557,6042916)}const $e=13211506,Vt=3745567,ye=4797222,bt=8410415,_e=3751234,ea=14930866,us=10137016,ei=7489320,ef=2370356,ta={citadel:1579549,guard:ef,soldier:4675943,rider:6708553,artisan:9529419,porter:7628374,matron:8476745,clerk:4543585,seated:6976107,merchant:11037763,potter:9659465,waterer:6451048,lampwright:7423284,farmer:9205836,customer:6980214,child:11702375,citizen:9798507};function tf(i,e,t,a=!1){const s=i.startsWith("face-")?i.slice(5):"",o=s==="braided"||s==="youth",n=yr(i),l=i==="pitcher",r=l||i==="catcher",c=i==="basket",h=i==="watchman",d=i==="carrier";(r||o)&&(i="child"),c&&(i="matron"),h&&(i="guard"),d&&(i="porter");const f=i==="wain";f&&(i="cart");const p=[],u=[],w=[],g=[];let v=[0,0,0],m=0;const b=(N,O=0,I=0,q=0)=>{m=N,v=[O,I,q]},x=new Ge;function M(N,O,I,q,Q=!1,$=1){x.setHex(q).multiplyScalar($),p.push(N,O,I),u.push(x.r,x.g,x.b,Q?1:q===$e||q===La?2:q===Vt?3:q===us?4:q===_e?5:q===11373132||q===11832145||q===11898958||q===12821106?4.75:q===zr?8:q===ye?9:0),c&&m===-fo&&(u[u.length-1]=Ei.includes(q)?12:11),q===Ai&&m===-fo&&(u[u.length-1]=13),w.push(...v,m)}const y=[];function z(N,O,I,q=!1){const Q=t.get(N),$=ya(N)?Ac(N):7,ee=Q.getAttribute("position"),re=Q.getAttribute("color"),ae=p.length/3,se=q?G1(Q,N):void 0;y.push({at:ae,normal:Q.getAttribute("normal"),lips:Q.getAttribute("lips")});for(let ce=0;ce<ee.count;ce++){const we=ee.getX(ce),ke=ee.getY(ce),oe=ee.getZ(ce),P=se?.[ce];P?b(P.side?6*P.side:8,P.x,P.y,I+P.z):q&&b(0);const D=P?P.ground*(1-J.smoothstep(ke/P.y,.2,.8)):0;x.setRGB(re.getX(ce),re.getY(ce),re.getZ(ce)).convertSRGBToLinear(),p.push(we,ke+O-D,oe+I),u.push(x.r,x.g,x.b,$),w.push(...v,m)}for(let ce=0;ce<Q.index.count;ce++)g.push(ae+Q.index.getX(ce))}function T(N,O,I=8,q=!1,Q=0){const $=p.length/3;for(let ee=0;ee<O.length;ee++){const[re,ae,se,ce=0,we=0]=O[ee];for(let ke=0;ke<I;ke++){const oe=Math.PI*2*ke/I;if(typeof Q=="string"){const[P,D,U]=W1(Q,re,oe,Math.sign(we));M(we+ae*P*Math.cos(oe),re+D,ce+se*P*Math.sin(oe),N,q,U)}else{const P=Q*oe+re*.69+.54*Math.sin(3*oe+re*.82),D=Q?(.073*Math.cos(P)+.018*Math.sin(2*P))*(1.1-.51*ee/O.length):0;M(we+ae*(1+D)*Math.cos(oe),re+D*.072,ce+se*(1+D)*Math.sin(oe),N,q)}if(ee>0){const P=$+(ee-1)*I+ke,D=$+(ee-1)*I+(ke+1)%I;g.push(P,P+I,D,D,P+I,D+I)}}}for(const ee of[!1,!0]){const re=O[ee?O.length-1:0],ae=ee?$+(O.length-1)*I:$,se=p.length/3;M(re[4]??0,re[0],re[3]??0,N,q);for(let ce=0;ce<I;ce++){const we=3*(ae+ce);M(p[we],p[we+1],p[we+2],N,q);const ke=se+ce+1,oe=se+(ce+1)%I+1;ee?g.push(se,oe,ke):g.push(se,ke,oe)}}}function S(N,O,I,q,Q,$,ee,re=8){T(N,[[-1,.24],[-.55,.86],[.1,1],[.64,.8],[1,.22]].map(([ae,se])=>[I+ae*$,Q*se,ee*se,q,O]),re)}function k(N,O,I,q,Q=q,$=6,ee=!1){const re=new F().fromArray(I).sub(new F().fromArray(O)).normalize(),ae=new F(0,1,0);Math.abs(re.y)>.96&&ae.set(1,0,0),ae.cross(re).normalize();const se=new F().crossVectors(re,ae),ce=p.length/3;for(let we=0;we<$;we++){const ke=2*Math.PI*we/$,oe=ae.clone().multiplyScalar(Math.cos(ke)).addScaledVector(se,Math.sin(ke));for(const U of[O,I]){const Y=U===O?q:Q;M(U[0]+Y*oe.x,U[1]+Y*oe.y,U[2]+Y*oe.z,N,ee)}const P=ce+we*2,D=ce+(we+1)%$*2;g.push(P,D,P+1,D,D+1,P+1),we>0&&we<$-1&&g.push(ce,D,P,ce+1,P+1,D+1)}}const E=n==="veil",L=O1((N,O,I,q,Q)=>{M(N,O,I,q,Q),Q||(u[u.length-1]=m!==3?1.5:E?1.75:n==="straw"?1.625:1.5)},()=>p.length/3,g),{cloak:A,seam:_,bentSleeve:R,palm:C,purse:G,apron:K}=K1(M,S,()=>p.length/3,g);function X(N){const O=w.length,I=p.length,q=r?l?10706234:5598082:ta[i]??ta.farmer,Q=i==="citadel",$=n==="helmet",ee=i==="matron"||i==="customer",re=i==="seated",ae=i==="child",se=$?.194:ee?.162:ae?.165:i==="clerk"?.171:["porter","farmer","potter"].includes(i)?.19:i==="lampwright"?ct.span:.181,ce=i==="potter"||i==="merchant"||ee||i==="lampwright",we=$||i==="customer"||i==="porter"&&!d||i==="clerk",ke=we||ee||i==="artisan",oe=$?.514:i==="lampwright"?.557:ce?.17:i==="clerk"?.239:i==="porter"?.531:i==="artisan"?.577:ae?.603:.64,[P,D]=N??[0,0];if(b(N?0:7,0,N?0:ne.hip),e&&!N){const Y=oe<.4?[[oe,.274,.232,-.025],[oe+.063,.27,.223,-.022],[.391,.259,.219,-.016],[.462,.249,.213,-.014],[.544,.245,.2,-.009],[.676,.224,.18,-.008]]:[[oe,.225,.178,D+.009],[oe+.048,.224,.175,D+.009]];if(T(q,[...Y,[.734,.217,.169,D],[.783,.211,.16,D],[.838,.204,.153,D],[.899,.196,.143,D],[.94,.179,.13,D],[.984,.158,.118,D]],60,!$,"skirt"),$)for(const pe of[oe+.012,oe+.037])T(9275510,[[pe,.229,.181,D+.009],[pe+.006,.228,.18,D+.009]],60,!1,"skirt");T(q,[[.967,.156,.118],[1.002,.16,.12],[1.024,.185,.134],[1.044,.19,.137],[1.059,.182,.132],[1.073,.176,.129],[1.094,.178,.13],[1.112,.181,.132],[1.143,.186,.135,.002],[1.19,.194,.139,.003],[1.27,.212,.14,.003],[1.339,.225,.126],[1.382,.201,.106],[1.416,.149,.092],[1.451,.089,.073]],$?32:44,!$,$?0:"tunic")}else if(e){T(q,[[P+.716,.252,.206,D-.033],[P+.762,.236,.191,D-.02],[P+.811,.207,.151,D],[P+.868,.219,.157,D-.013],[P+.924,.185,.14,D],[P+.977,.158,.118,D],[P+1.013,.184,.144,D],[P+1.083,.183,.132,D],[P+1.227,.196,.144,D+.006],[P+1.329,.224,.13,D+.022],[P+1.358,.221,.117,D],[P+1.416,.169,.093,D],[P+1.448,.097,.096,D]],29,!0,8);const U=i==="rider"?3753803:12296827;T(U,[[P+1.322,.241,.136,D+.004],[P+1.341,.251,.148,D+.004],[P+1.354,.246,.151,D],[P+1.392,.213,.15,D],[P+1.42,.17,.14,D],[P+1.431,.136,.131,D],[P+1.446,.111,.123,D],[P+1.463,.1,.115,D+.004],[P+1.472,.081,.101,D+.01]],40,!0,8),T(U,[[P+1.397,.154,.114,D+.009],[P+1.421,.151,.141,D+.008],[P+1.434,.139,.143,D+.007],[P+1.449,.115,.127,D+.006],[P+1.464,.103,.12,D+.006],[P+1.473,.083,.107,D+.008]],36,!0,5),i==="rider"&&(A(3620938,!0,P,D,!0),T(4214097,[[P+1.21,.074,.066,D-.194],[P+1.243,.132,.096,D-.189],[P+1.316,.187,.107,D-.15],[P+1.383,.181,.111,D-.12],[P+1.406,.15,.099,D-.095],[P+1.434,.131,.102,D-.078],[P+1.451,.109,.105,D-.033]],36,!0,8));for(const Y of[-1,1]){k(ye,[Y*.044,P+1.014,D+.149],[Y*.031,P+1.323,D+.157],.009);for(const pe of[1.048,1.114,1.181,1.248,1.315])S(12362357,Y*.036,P+pe,D+.162,.009,.011,.009)}S(8610612,0,P+1.35,D+.158,.034,.034,.008,16),S(13741418,0,P+1.35,D+.164,.031,.031,.006,16),S(4798761,0,P+1.35,D+.167,.024,.024,.005,16),S(12095048,0,P+1.35,D+.17,.017,.017,.006,12);for(let Y=0;Y<8;Y++){const pe=Y*Math.PI/4;S(14336907,.024*Math.sin(pe),P+1.35+.024*Math.cos(pe),D+.17,.003,.003,.003,6)}}else T(q,[[N?P+.71:oe,oe<.4?.27:.229,oe<.4?.24:.196,D],[P+.81,.219,.18,D],[P+.979,.178,.147,D],[P+1.24,.207,.149,D+.006],[P+1.356,.224,.13,D],[P+1.445,.1,.09,D]],6,!$);if(we&&(b(11,0,P+1.395,D),A($?2106412:i==="clerk"?5068389:6179130,!$,P,D,!1,!e),b(7,0,ne.hip)),e){T(ye,[[P+.949,.19,.15,D],[P+.958,.19,.153,D],[P+.994,.184,.15,D],[P+1.001,.183,.145,D]],24);for(const U of[-1,1]){for(let Y=0;Y<3;Y++)S(12096869,U*(.073+Y*.035),P+.977,D+.143-Y*.025,.006,.006,.005,5);T(ye,[[P+.93,.022,.015,D+.129,U*.099],[P+1.013,.019,.014,D+.12,U*.099]],7)}if(S(11898958,0,P+.975,D+.154,.038,.033,.009,12),S(_e,0,P+.975,D+.161,.03,.022,.006,12),S(12821106,0,P+.975,D+.166,.013,.014,.006,8),!N&&!ae&&!$&&!ce&&i!=="waterer"&&G(ye),(i==="potter"||i==="merchant"||i==="lampwright")&&K(i==="potter"),$){T(_e,[[P+1.334,.203,.141,D],[P+1.379,.224,.134,D],[P+1.45,.095,.099,D]],18),T(us,[[P+1.36,.198,.144,D],[P+1.374,.202,.145,D],[P+1.414,.16,.128,D],[P+1.456,.098,.098,D],[P+1.472,.096,.099,D]],20),T(_e,[[1.44,.093,.092],[1.473,.094,.101,.006],[1.485,.087,.095,.006],[1.491,.082,.09,.006],[1.492,.077,.084,.006]],28),T(ye,[[1.485,.081,.088,.006],[1.495,.078,.084,.009],[1.499,.074,.082,.01],[1.5,.068,.074,.01]],28);for(const[U,Y,pe]of[[1.382,.201,.145],[1.415,.168,.132],[1.447,.122,.11]]){T(_e,[[U-.009,Y-.006,pe-.003],[U-.004,Y+.003,pe+.002],[U,Y,pe],[U+.008,Y-.009,pe-.004]],28);for(const de of[-1,1])S(11373132,de*.467*Y,U+.009,pe*.878,.005,.005,.004,7)}for(const U of[-1,1])S(_e,U*.156,P+1.356,D+.102,.03,.029,.019,10),S(us,U*.156,P+1.356,D+.115,.021,.021,.011,10)}if(!N&&!$){if(L.collar(i,ke),["citizen","farmer","child"].includes(i))for(const de of[-1,1]){k(6570283,[de*.008,1.164,.145],[de*.027,1.304,.138],.007,.009,6),k(12823158,[de*.013,1.17,.15],[de*.033,1.301,.144],.0017,.0032,6);for(let H=0;H<4;H++)k(ye,[de*(.009+H*.004),1.179+H*.029,.152],[-de*(.016+H*.004),1.201+H*.029,.152],.0027,.0025,5)}const U=oe<.4,Y=U?.278:.229,pe=U?.236:.182;for(const[de,H]of[[.012,.006],[.027,.018]])T(i==="clerk"?9990978:5391668,[[oe+de,Y,pe,U?-.025:.009],[oe+de+H,Y-.001,pe-.002,U?-.025:.009]],60,!0,"skirt");["artisan","porter","matron"].includes(i)&&(S(12033129,-.112,1.365,.192,.022,.022,.009,12),S(3757652,-.112,1.365,.198,.014,.014,.007,12)),i==="porter"&&!d&&T(7492156,[[1.232,.057,.046,-.186],[1.287,.127,.089,-.171],[1.367,.154,.12,-.147],[1.426,.129,.114,-.115],[1.465,.094,.088,-.079]],32,!0,7)}if(Q){let U=function(de,H){const Z=.137+.018*(H-1.054)/.282;return[de,P+H,D+Z*Math.sqrt(1-de*de/.043)+.004]};const pe=(de,H,Z,fe,De=.0039)=>{k(15790047,U(de,H),U(Z,fe),De,De*.71,5)};pe(0,1.048,0,1.23,.0082),pe(0,1.2,0,1.261);for(const de of[-1,1]){for(let H=0;H<3;H++){pe(0,1.141+H*.034,de*(.087-.017*H),1.177+H*.038,.0051),pe(de*(.039-.008*H),1.16+H*.034,de*(.048-.011*H),1.213+H*.028,.0038),pe(0,1.073,de*(.018+H*.019),1.038+H*.006,.0042);for(let Z=0;Z<3;Z++){const fe=de*(.086-.017*H-.018*Z);S(15790047,...U(fe,1.184+H*.037+.015*Z),.006,.006,.005,4)}}pe(-.033,1.275,.033,1.275),pe(de*.028,1.276,de*.034,1.302),pe(de*.03,1.28,0,1.296),pe(0,1.275,0,1.305,.004)}for(let de=-3;de<=3;de++){const H=.116*Math.sin(de*.412),Z=1.25+.076*Math.cos(de*.412);for(let fe=0;fe<4;fe++){const De=.011*Math.cos(fe*.7854),ue=.011*Math.sin(fe*.7854);pe(H-De,Z-ue,H+De,Z+ue,.0029)}}}}if(Wl(p,I,se,P,D),(d||i==="clerk")&&(b(7,0,ne.hip,0),d?X1(k,_,S,e):Q1(k,_,e)),b(3,0,P+ne.neck,D),e&&t){const U=ae?r&&!l?"youth":"braided":ee?E?"parted":"silver":["merchant","farmer","artisan","potter","guard","cart","seated","waterer"].includes(i)?"bearded":"clean";ee||ae?T($e,[[P+1.391,.059,.054,D],[P+1.424,.04,.034,D+.006],[P+1.454,.028,.022,D+.005]],24):T($e,[[P+1.391,.067,.067,D],[P+1.428,.046,.039,D],[P+1.454,.031,.027,D]],16),a||z(U,P,D)}else if(!e)T($e,[[P+1.391,.065,.069,D],[P+1.493,.062,.076,D+.035],[P+1.565,.091,.119,D+.029],[P+1.657,.081,.098,D+.012]],6),T(Vt,[[P+1.531,.052,.041,D-.021],[P+1.599,.083,.061,D-.025],[P+1.654,.092,.102,D+.004],[P+1.7,.073,.085,D+.01],[P+(n?1.712:1.741),.036,.041,D+.008]],8);else{T($e,[[P+1.39,.067,.068,D],[P+1.477,.054,.06,D+.012],[P+1.493,.052,.056,D+.066],[P+1.528,.07,.086,D+.039],[P+1.568,.079,.095,D+.033],[P+1.61,.083,.096,D+.027],[P+1.652,.083,.098,D+.017],[P+1.701,.068,.074,D+.012]],16);const U=n?[[P+1.662,.086,.102,D-.006],[P+1.7,.062,.074,D-.011]]:[[P+1.658,.094,.113,D+.012],[P+1.696,.084,.103,D+.011],[P+1.726,.059,.071,D+.006],[P+1.741,.021,.029,D+.006]];T(Vt,[[P+1.541,.048,.045,D-.037],[P+1.593,.086,.061,D-.025],[P+1.626,.092,.084,D-.008],...U],16),T($e,[[P+1.568,.016,.019,D+.124],[P+1.581,.014,.022,D+.125],[P+1.63,.008,.013,D+.114]],7);for(const Y of[-1,1])S($e,Y*.083,P+1.59,D,.014,.029,.017,7),S(Vt,Y*.034,P+1.61,D+.114,.011,.004,.004,7),k(Vt,[Y*.017,P+1.628,D+.118],[Y*.058,P+1.626,D+.092],.004,.003,5);S(9723208,0,P+1.54,D+.126,.02,.004,.005,8)}if($){const U=p.length;if(Tc(T,_,S,Q,e),Q)for(const Y of[-1,1])S(us,Y*.11,P+1.656,D+.009,.024,.041,.045,e?10:5),V1(Y,P,D,(...pe)=>{M(...pe),u[u.length-1]=10},()=>p.length/3,g,e);Mc(p,U)}else n==="straw"?L.harvest(P,D,!e):E?L.veil(P,D,!e):ae?L.bonnet(!e):n==="wool"&&L.wool(P,D,i==="merchant",!e);for(const U of[-1,1]){const Y=(N?.102:ae?.078:.087)*U;if(b(N?0:U*1,Y,ne.hip,0),N)if(re){const W=U*.144,B=.394+.057*U,ie=e?16:6;_(q,[[[Y,.566,-.074],.098,.097],[[Y,.576,.018],.111,.108],[[Y,.564,.174],.109,.092],[[W,.549,.312],.098,.081],[[W,.528,.392],.085,.08],[[W,.493,.422],.078,.081],[[W,.421,.416],.068,.072],[[W,.351,.405],.055,.058]],ie,e?5:0,!0),_(ye,[[[W,.394,.407],.074,.074],[[W,.367,.411],.066],[[W,.281,.403],.061,.068],[[W,.138,B],.045,.053],[[W,.081,B],.052,.063]],ie),e?(k(6046258,[W,.351,.411],[W,.38,.409],.071,.078,16),T(ye,[[.016,.059,.139,B+.063,W],[.047,.063,.149,B+.067,W],[.078,.059,.127,B+.044,W],[.104,.059,.081,B+.011,W],[.147,.049,.059,B,W]],16),T(2958625,[[0,.059,.145,B+.065,W],[.022,.062,.149,B+.065,W]],16)):k(ye,[W,.067,B-.042],[W,.061,B+.169],.066,.061,6)}else if(e&&i==="rider"){const W=(ie,Me,Ae)=>[U*ie,P+Me,D+Ae];_(5129527,[[W(.126,.854,.005),.126,.115],[W(.19,.806,.051),.122,.11],[W(.232,.763,.087),.111,.11],[W(.269,.721,.129),.104,.107],[W(.293,.685,.162),.102,.106],[W(.313,.645,.197),.096,.102],[W(.331,.598,.237),.088,.1],[W(.339,.568,.254),.083,.092],[W(.342,.549,.263),.085,.094],[W(.346,.521,.268),.079,.086],[W(.347,.495,.268),.078,.079],[W(.346,.47,.263),.073,.075],[W(.345,.447,.26),.071,.073],[W(.345,.42,.244),.064,.066]],18,4,!0);const B=[[.074,.06,.066,.15],[.139,.065,.072,.157],[.154,.07,.077,.161],[.164,.065,.074,.163],[.181,.068,.076,.166],[.201,.065,.075,.17],[.283,.075,.084,.185],[.369,.079,.09,.215],[.414,.079,.088,.239],[.443,.083,.091,.245],[.463,.083,.093,.252],[.472,.075,.081,.252]].map(([ie,Me,Ae,qe])=>[P+ie,Me,Ae,D+qe,.347*U]);T(ye,B,16),T(3023132,[[P+.399,.081,.091,D+.229,U*.347],[P+.451,.088,.097,D+.246,U*.347],[P+.457,.086,.096,D+.247,U*.347]],16);for(const[ie,Me,Ae]of[[.195,.069,.17],[.409,.085,.231],[.443,.089,.246]])T(7096366,[[P+ie,Me,Me+.01,D+Ae,U*.347],[P+ie+.011,Me+.002,Me+.012,D+Ae+.004,U*.347]],16),S(9663050,...W(.347+Me,ie+.006,Ae+.014),.004,.007,.007,7);T(2563609,[[P+.034,.068,.139,D+.209,U*.347],[P+.052,.071,.146,D+.212,U*.347]],14),T(ye,[[P+.051,.069,.145,D+.212,U*.347],[P+.083,.066,.143,D+.216,U*.347],[P+.113,.064,.111,D+.187,U*.347],[P+.148,.058,.076,D+.152,U*.347]],16);for(const ie of[-1,1])_(_e,[[W(.352,.223,.3),.009],[W(.348+ie*.053,.201,.295),.009],[W(.348+ie*.076,.148,.285),.009],[W(.348+ie*.083,.093,.267),.009],[W(.348+ie*.084,.038,.245),.009],[W(.348+ie*.068,.026,.245),.009]],8,0,!1,[0,0,1]);k(_e,W(.274,.026,.245),W(.422,.026,.245),.012,.012,9),S(6505519,...W(.352,.223,.3),.021,.021,.022,9)}else{const W=U*(i==="rider"?.353:.16),B=[W,P+.5,D+.265];if(k(5259830,[Y,P+.83,D],B,.112,.074,e?12:5),k(ye,[W,P+.52,D+.265],[W,P+.116,D+.156],.092,.061,e?12:5),e){S(5852219,...B,.081,.093,.087),S(ye,W,P+.099,D+.227,.073,.072,.151);for(const ie of[.42,.46])k(6833194,[W,P+ie,D+.245],[W,P+ie+.035,D+.254],.096,.101,12)}}else{const W=ne.knee;if(oe>.4&&T(4603962,e?[[.32,.058,.066,-.006,Y],[.397,.062,.07,0,Y],[W-.038,.054,.062,.006,Y],[W,.057,.066,.012,Y],[W+.036,.061,.071,.011,Y],[Math.max(oe+.021,W+.074),.068,.078,.006,Y],[oe+.094,.05,.05,0,Y]]:[[.36,.047,.054,0,Y],[W,.057,.068,.012,Y],[oe+.035,.068,.078,.006,Y],[oe+.094,.05,.05,0,Y]],e?12:5),e){T(ye,[[.056,.05,.067,0,Y],[.119,.05,.066,-.005,Y],[.152,.046,.061,-.008,Y],[.183,.052,.065,-.009,Y],[.207,.048,.064,-.01,Y],[.263,.059,.071,-.014,Y],[.322,.067,.077,-.011,Y],[.363,.065,.074,-.005,Y],[.393,.066,.073,0,Y]],12);for(const B of[.154,.19,.353,.38]){const ie=B>.3?.069:.054,Me=B>.3?-.003:-.009;T(B<.3?3811357:ye,[[B,ie,ie+.011,Me,Y],[B+.014,ie+.001,ie+.012,Me,Y]],12)}T(2169880,[[0,.052,.129,.054,Y],[.009,.057,.137,.054,Y],[.017,.057,.137,.054,Y]],18),T(7884848,[[.016,.058,.138,.054,Y],[.022,.058,.138,.054,Y],[.025,.055,.135,.054,Y]],18),T(ye,[[.021,.054,.134,.054,Y],[.042,.055,.132,.054,Y],[.057,.052,.121,.046,Y],[.067,.05,.105,.034,Y],[.079,.049,.089,.018,Y],[.098,.05,.075,.004,Y],[.119,.048,.067,0,Y],[.132,.047,.061,-.004,Y]],18)}else T(ye,[[0,.056,.136,.054,Y],[.063,.055,.121,.048,Y],[.141,.047,.066,-.007,Y],[.393,.068,.075,0,Y]],6)}if(h&&U<0){b(0),zc(k,_,S,T,q,e);continue}const pe=[U*se,P+ne.shoulder,D];b(N?0:U*(ce||r?9:2),...pe);const de=!!N||i==="potter"||r,H=de?[U*(r?.208:.232),P+1.088,D+.204]:[U*(se+.034),P+ne.elbow,D+ne.elbowZ],Z=se+(ee?.057:.046),fe=i==="waterer"&&U<0,De=(i==="lampwright"||c)&&U<0,ue=r?[U*.125,1.076,.423]:re?[U*.089,.697+.017*U,.361]:N?[U*.135,P+1.053,D+.503]:i==="potter"?[U*.143,1.247,.508]:[U*Z,ne.wrist,ne.wristZ];if(!e&&!de){b(U*10,...pe),T(q,[[ue[1],.037,.041,ue[2],ue[0]],[H[1],.057,.063,H[2],H[0]],[1.315,.072,.077,0,U*(se+.01)],[1.393,.043,.057,0,U*(se-.028)]],5,!$);const[W,B,ie]=ue;fe||De?bn(k,_,$e,!1,fe?wn:void 0):k($?ye:$e,[W,B+.009,ie],[W,B-.148,ie+.01],.03,.021,4)}else if(e&&de)R(q,U,P,D,i,ue);else if(e&&!$){b(U*10,...pe);const W=se/.181,B=(Me,Ae,qe,Xe,nt)=>{const Rr=ke?.024*J.smoothstep(Me,1.281,1.393):0;return[Me-Rr,Ae*W,qe*W,Xe,U*nt]},ie=[B(.846,.039,.043,.019,Z),B(.875,.044,.047,.014,Z),B(.893,.05,.052,.01,Z),B(.904,.047,.051,.008,Z),B(.922,.052,.056,.003,Z-.001),B(.945,.054,.058,0,Z-.002),B(.963,.052,.057,-.004,Z-.003),B(.984,.056,.061,-.008,se+.041),B(1.002,.061,.065,-.011,se+.039),B(1.018,.06,.064,-.014,se+.038),B(1.034,.062,.066,-.017,se+.037),B(1.047,.06,.064,-.019,se+.036),B(1.059,.057,.061,-.022,se+.035),B(ne.elbow,.059,.064,ne.elbowZ,se+.034),B(1.087,.058,.063,-.023,se+.034),B(1.098,.056,.06,-.022,se+.033),B(1.113,.059,.063,-.021,se+.033),B(1.129,.061,.066,-.02,se+.032),B(1.151,.06,.066,-.018,se+.029),B(1.174,.061,.067,-.017,se+.026),B(1.232,.064,.071,-.012,se+.017),B(1.283,.066,.074,-.007,se+.009),B(1.328,.066,.075,-.003,se),B(1.364,.06,.068,0,se-.011),B(1.388,.051,.058,0,se-.023),B(1.404,.031,.044,0,se-.052)];T(q,ie,24,!0,"sleeve"),T(7493957,[B(.839,.042,.046,.02,Z),B(.851,.044,.048,.018,Z),B(.879,.049,.053,.013,Z)],24,!0,"sleeve"),T(ea,[B(.824,.035,.039,.023,Z),B(.858,.039,.043,.017,Z)],24,!0,"sleeve")}else{if(k(q,pe,H,.069,.056,e?12:5,!$),e){const W=[H[0]-.009*U,H[1]+.081,H[2]+.006];k(q,W,H,.066,.059,11),k(_e,W,[W[0]+U*.002,W[1]-.014,W[2]-.001],.068,.068,12)}de||b(U*10,...pe),k($?_e:q,H,ue,.057,.037,e?10:5,!$)}if(e&&$){const W=B=>[H[0]+B*(ue[0]-H[0]),H[1]+B*(ue[1]-H[1]),H[2]+B*(ue[2]-H[2])];k(us,W(.052),W(.82),.063,.043,14);for(const B of[.06,.163,.703,.81]){const ie=.067-.026*B;k(B===.06||B===.81?_e:us,W(B),W(B+.036),ie,ie,14)}S(_e,...H,.064,.067,.063,10)}if(e){const W=$||i==="rider"?ye:$e;if(r)xn(_,k,$e,U,ue,!0);else if(re){const[B,ie,Me]=ue,Ae=(qe,Xe,nt)=>[B-qe*U,ie+Xe,Me+nt];_($e,[[Ae(-.011,0,0),.032,.027],[Ae(.036,-.018,.021),.042,.022],[Ae(.079,-.027,.041),.045,.021]],12,0,!1,[0,0,1]);for(let qe=0;qe<4;qe++){const Xe=.016+qe*.018,nt=.137-.006*Math.abs(qe-1);_($e,[[Ae(.071,-.025,Xe),.011],[Ae(.109,-.029,Xe+.012),.0095],[Ae(nt,-.037,Xe+.018),.0081],[Ae(nt+.009,-.047,Xe+.019),.006]],7,0,!1,[0,0,1])}_($e,[[Ae(.024,-.016,-.001),.016],[Ae(.064,.002,-.009),.014],[Ae(.093,.003,.001),.01]],9,0,!1,[0,0,1])}else if(N){const[B,ie,Me]=ue;S(W,B+U*.003,ie,Me-.006,.037,.048,.048,12);for(let Ae=0;Ae<4;Ae++){const qe=ie+.024-Ae*.02,Xe=Me+.024-.002*Ae*Ae,nt=.0113-46e-5*Ae;_(W,[[[B+U*.026,qe,Xe-.019],nt+.004],[[B+U*.017,qe,Xe+.01],nt+.002],[[B,qe-.002,Xe+.02],nt+.001],[[B-U*.019,qe-.004,Xe+.018],nt],[[B-U*.031,qe-.007,Xe+.009],nt],[[B-U*.026,qe-.007,Xe-.002],nt*.7]],8,0,!1,[0,1,0])}_(W,[[[B-U*.017,ie+.025,Me-.024],.021],[[B-U*.031,ie+.031,Me-.006],.018],[[B-U*.034,ie+.028,Me+.017],.015],[[B-U*.019,ie+.018,Me+.032],.013],[[B-U*.012,ie+.014,Me+.034],.008]],10,0,!1,[0,1,0]),i==="rider"&&(b(16),_(ye,[[[B,ie+.02,Me+.01],.005,.011],[[B,ie-.049,Me+.016],.005,.011],[[U*.146,1.686,.511],.005,.011],[[U*.169,1.642,.653],.005,.011],[[U*.181,1.571,.878],.005,.011],[[U*.154,1.524,1.08],.005,.011],[[U*.093,1.511,1.302],.005,.011]]))}else i==="potter"?$1(_,W,U):fe||De?bn(k,_,$e,!0,fe?wn:void 0):C(W,U,ue,W===$e?La:void 0);b(N?0:U*(ce?9:2),...pe),$&&Fi(T,S,U)}r&&!e&&xn(_,k,$e,U,ue,!1),De&&(b(U*fo,...pe),Yl(k,_,S,T,!c,e))}if($&&(b(ji,.201,.966,.014),Sc(k,_,S,e)),l&&(b(Ri,...Za),mc(T,_,e)),N)for(let U=O+3;U<w.length;U+=4)w[U]===0&&(w[U]=i==="rider"?12:14),w[U]===3&&(w[U]=i==="rider"?13:15)}function V(N,O){const I=["horse","rider","cart"].includes(i);if(b(0),e&&t){if(z(I?"horse":i==="dog"?"dog":i==="goat"?"goat":"cow",0,N,!0),b(0),I&&Z1(N,i!=="horse",S,_),I&&i!=="horse")if(i==="rider")J1(M,()=>p.length/3,g,_),T(5846565,[[1.354,.25,.338,N-.051],[1.427,.282,.366,N-.061],[1.487,.255,.371,N-.055],[1.518,.213,.329,N-.052],[1.533,.183,.294,N-.061]],32);else for(const q of[-1,1])k(ye,[q*.29,1.17,N+.19],[q*.164,1.503,N+.19],.026);return}if(T(O,[[.78,.16,.55,N],[.88,.275,.722,N],[1.17,.351,.886,N],[1.435,.265,.796,N],[1.51,.13,.69,N]],e?12:6,!0),e)for(const q of[-1,1])S(O,0,1.147,N+q*.563,.329,.386,.371);if(I)k(O,[0,1.19,N+.52],[0,1.775,N+.966],.322,.17,e?10:5,!0),k(O,[0,1.775,N+.956],[0,1.49,N+1.369],.17,.095,e?9:5,!0),k(Vt,[0,1.46,N+.461],[0,1.928,N+.907],.108,.064,6);else{const q=i==="dog",Q=i==="cow",$=Q?1.32:1.67;if(k(O,[0,1.23,N+.52],[0,$,N+.916],.298,.211,e?9:5,!0),T(O,[[$-.25,.145,.18,N+1.07],[$,.223,.252,N+1.005],[$+.158,.173,.19,N+.935]],e?9:5,!0),k(q?Vt:11371621,[0,$-.123,N+1.15],[0,$-.17,N+1.37],.149,.104,7),e)for(const ee of[-1,1])S(_e,.147*ee,$+.015,N+1.174,.024,.024,.025,6),k(O,[ee*.113,$+.092,N+.934],[ee*.28,$+(q?-.121:.18),N+.884],.09,.035),q||k(ea,[ee*.11,$+.117,N+.907],[ee*(Q?.361:.16),$+(Q?.25:.45),N+.79],.067,.006)}if(b(8,0,1.321,N-.79),k(Vt,[0,1.346,N-.796],[0,i==="dog"?1.615:.49,N-(i==="dog"?1.55:1.11)],.099,.039,6),b(0),e&&I){if(S(4667183,0,1.494,N+1.365,.116,.094,.129),i!=="horse"){S(7815985,0,1.5,N-.01,.39,.111,.434);for(const q of[-1,1])k(ye,[q*.125,1.811,N+1.025],[q*.109,1.528,N+1.322],.019),k(ye,[q*.119,1.535,N+1.322],[q*.205,1.576,N+.326],.012)}for(const q of[-1,1])k(O,[.09*q,1.85,N+.963],[q*.116,2.035,N+.956],.053,.009),S(_e,.14*q,1.747,N+1.08,.023,.024,.024,6)}for(const q of[-1,1])for(const Q of[-1,1]){const $=q*.209,ee=N+Q*.589;b(Q*q*6,$,.989,ee),T(O,[[.075,.045,.054,ee,$],[.196,.051,.056,ee-.034,$],[.533,.076,.082,ee+Q*.081,$],[.831,.108,.103,ee,$],[1.15,.151,.16,ee,$]],e?7:4,!0),T(_e,[[0,.082,.103,ee+.026,$],[.12,.065,.067,ee,$]],e?7:4)}}function te(){const N=e?24:8,O=e?18:6,I=(q,Q)=>{const $=Math.PI*q,ee=Math.sin($),re=Math.sin(Q*3*Math.PI)**2,ae=.027*Math.sin(16*$+2*Q)*re;return[Math.cos($)*(.868+.035*re+ae),1.282+ee*(1.443-.086*re+ae)-.029*Q,-2.916+Q*1.889+.026*Math.sin($*11+1.6*Q)*ee]};for(const q of[!1,!0]){const Q=p.length/3;for(let $=0;$<=O;$++)for(let ee=0;ee<=N;ee++){const re=Q+$*(N+1)+ee,ae=re+N+1;M(...I(ee/N,$/O),q?6902587:$===0||$===O?11573624:ea,!0),$<O&&ee<N&&(q?g.push(re,ae,re+1,ae,ae+1,re+1):g.push(re,re+1,ae,ae,re+1,ae+1))}}if(e)for(let q=0;q<=3;q++){for(let Q=0;Q<N;Q++)k(q===0||q===3?bt:ye,I(Q/N,q/3),I((Q+1)/N,q/3),.028,.027,5);for(const Q of[-1,1]){const $=-2.915+q*.63;k(ye,[.89*Q,1.306,$],[.848*Q,.839,$-.133],.021),k(bt,[.804*Q,.716,$],[.804*Q,1.363,$],.058,.061,5),S(_e,.846*Q,.915,$,.031,.036,.036,6)}}}function be(){V(1.6,7819313),b(0);const N=f?-2.91:-2.69;for(const O of[-1,1]){k(bt,[O*.48,1,N],[O*.48,1,1.94],.06,.06,4);for(let I=0;I<3;I++)k(bt,[O*.74,.87+I*.167,N],[O*.74,.87+I*.167,-.33],.113,.113,4);e&&(k(ye,[O*.18,1.487,1.96],[O*.39,1.181,2.05],.057),k(ye,[O*.39,1.181,2.05],[O*.452,1.04,1.773],.05),k(ye,[O*.452,1.04,1.773],[O*.48,.921,-.47],.024),b(17),_(ye,[[[O*.093,1.511,2.902],.005,.011],[[O*.198,1.485,2.391],.005,.011],[[O*.306,1.493,1.54],.005,.011],[[O*.225,1.503,.54],.005,.011],[[O*.135,1.583,-.116],.005,.011],[[O*.135,1.636,-.144],.005,.011]]),b(0))}for(const O of f?[-2.41,-.795]:[-1.5]){b(0),k(_e,[-1.02,.55,O],[1.02,.55,O],.093);for(const I of[-1,1]){const q=I*Ao;k(bt,[I*.56,.55,O],[I*.56,.81,O],.125),b(4,q,.55,O);const Q=e?48:16,$=(ae,se)=>[q,.55+se*Math.cos(ae),O+se*Math.sin(ae)],ee=(ae,se)=>{const ce=p.length/3;for(const[we,ke]of se)for(let oe=0;oe<Q;oe++){const P=$(oe*Math.PI*2/Q,ke);M(P[0]+we,P[1],P[2],ae)}for(let we=1;we<se.length;we++)for(let ke=0;ke<Q;ke++){const oe=ce+(we-1)*Q,P=oe+ke,D=oe+(ke+1)%Q;g.push(P,D,P+Q,D,D+Q,P+Q)}};ee(_e,[[-.043,.531],[-.043,.546],[-.039,.55],[.039,.55],[.043,.546],[.043,.531]]),ee(bt,[[.039,.535],[.039,.481],[.034,.474],[-.034,.474],[-.039,.481],[-.039,.535]]),k(bt,[q-.094,.55,O],[q+.094,.55,O],.128,.128,e?16:8),e&&(k(_e,[q+I*.089,.55,O],[q+I*.103,.55,O],.129,.128,16),k(9794641,[q+I*.101,.55,O],[q+I*.116,.55,O],.066,.062,8));const re=e?12:8;for(let ae=0;ae<re;ae++){const se=ae*Math.PI*2/re;if(k(bt,$(se,.108),$(se,.494),.036,.023,e?7:4),e){const[ce,we,ke]=$(se,.504);k(_e,[ce+I*.036,we,ke],[ce+I*.046,we,ke],.011,.008,6)}}b(0)}}for(let O=0;O<6;O++){const I=(O-2.5)*.24;k(bt,[I,.809,N],[I,.809,-.31],.161,.161,4)}for(const O of[N+.05,-.39])for(let I=0;I<3;I++)k(bt,[-.74,.87+.167*I,O],[.74,.87+.167*I,O],.112,.112,4);for(const O of[-.32,.32])for(const I of[-2.17,-1.43])S(12297336,O,1.253,I,.315,.366,.38,e?9:5);f&&te(),k(bt,[-.74,1.21,-.718],[.74,1.21,-.718],.169,.169,4),X([.562,-.646])}if(ya(s))b(3,0,ne.neck,0),z(s,0,0);else if(i==="cart")be();else if(i==="rider")V(0,ei),X([.73,-.057]);else if(i==="seated")X([-.249,0]);else if(i==="waterer")X(),ac(M,()=>p.length/3,g,k,_,b,e);else if(i in ta)X();else if(i==="bird"){k(_e,[0,0,-.262],[0,0,.24],.074,.039,5);for(const N of[-1,1])b(N*5,.048*N,0,0),k(_e,[N*.04,0,0],[N*.39,.051,.016],.092,.073,4),k(_e,[N*.39,.051,.016],[N*.728,-.05,-.161],.073,.012,4)}else V(0,i==="goat"?11772546:i==="dog"?7822661:i==="cow"?9784879:ei);const le=new Ve;le.setIndex(g),le.setAttribute("position",new me(p,3)),le.setAttribute("pigment",new me(u,4)),le.setAttribute("joint",new me(w,4)),le.computeVertexNormals();const je=le.getAttribute("normal"),at=new bi(je.count*2,2,!0);le.setAttribute("lips",at);for(const N of y)for(let O=0;O<N.normal.count;O++){const I=N.normal;je.setXYZ(N.at+O,I.getX(O),I.getY(O),I.getZ(O)),N.lips&&at.setXY(N.at+O,N.lips.getX(O),N.lips.getY(O))}if(e&&t&&["cow","goat","dog"].includes(i))return le;const Re=i==="child"?[ne.child,ne.child,ne.child]:i==="dog"?[.41,.4,.48]:i==="goat"?[.63,.61,.58]:i==="cow"?[1.23,.84,1]:[1,1,1];le.scale(...Re);const Be=le.getAttribute("joint");for(let N=0;N<Be.count;N++)Be.setXYZ(N,Be.getX(N)*Re[0],Be.getY(N)*Re[1],Be.getZ(N)*Re[2]);return le}function Ar(i){return(i.kind==="child"?1.61*ne.child:i.kit==="seated"?1.361:1.61)*i.scale}function ti(i,[e,t,a],[s,o,n],l){const r=(i.yaw??0)-Math.atan2(s-e,n-a);return{yaw:J.clamp(Math.atan2(Math.sin(r),Math.cos(r)),-1.01,1.01),pitch:J.clamp(Math.atan2(t+Ar(i)-o-l,Math.hypot(s-e,n-a)),-.5,.57)}}function sf(i,e){const t=new Map;for(const s of i)if(s.group){const o=t.get(s.group)??[];o.push(s),t.set(s.group,o)}const a=new Map;for(const s of i)if(s.watch?.length){const o=e.get(s.path).points[0],n=s.watch.map(r=>ti(s,o,r,0)),l=Math.abs(o[2]*.731+o[1]*.162);a.set(s,{seat:-1,duration:3.46+l%2.1,start:l,bearings:n})}for(const[s,o]of t){if(o.length<2)continue;let n=13;for(const c of s)n=(n*31+c.charCodeAt(0))%65521;const l=n*.754877666%1*o.length,r=2.76+n*.618033989%1*1.381;for(const[c,h]of o.entries()){const d=e.get(h.path).points[0],f=o.map(p=>ti(h,d,e.get(p.path).points[0],Ar(p)));a.set(h,{seat:c,duration:r,start:l,bearings:f})}}return a}const Ns=J.smoothstep;function of(i,e,t){const{start:a,seat:s,duration:o,bearings:n}=i,l=a+e/o,r=n.length,c=Math.floor(l),h=l-c,d=c%r,f=d===s,p=b=>{const x=b%r;return n[x===s?(x+1)%r:x]},u=p(c),w=p(c+1),g=Ns(h,.817+.016*s,.978+.01*s);if(t[0]=u.yaw+(w.yaw-u.yaw)*g,t[1]=u.pitch+(w.pitch-u.pitch)*g,s<0)return t[2]=0,t[3]=-1,t;const v=Ns(h,.039,.223)*(1-Ns(h,.612,.898));t[2]=f?v*(.77+.154*Math.cos(21*h)+.061*Math.sin(10*h)):0;const m=h-.078*((s+r-d)%r);return t[3]=1+(f?.033*v*Math.sin(16*h):.102*Ns(m,.401,.498)*(1-Ns(m,.498,.59))),t}function Ra(i,e){return Math.atan2(e.x-i.x,e.z-i.z)}function Er(i,e){return Math.atan2(Math.sin(e-i),Math.cos(e-i))}function af(i,e){const t=[],a=i.length;for(let s=0;s<a;s++){const o=i[s],n=i[(s+a-1)%a],l=i[(s+1)%a],r=Ra(n,o),c=Ra(o,l),h=Er(r,c),d=Math.sin(r),f=Math.cos(r),p=Math.hypot(o.x-n.x,o.z-n.z),u=Math.hypot(o.x-l.x,o.z-l.z);if(Math.abs(h)>3.13){const z=Math.min(e,p*.47,u*.47);for(let T=0;T<=20;T++){const S=T*Math.PI/20,k=(Math.sin(S)-1)*z,E=e*Math.cos(S);t.push(new F(o.x+d*k-f*E,o.y+k*(o.y-n.y)/p,o.z+f*k+d*E))}continue}const w=Math.tan(.5*h);if(Math.abs(h)<.123){t.push(new F(o.x-e*(f-d*w),o.y,o.z+e*(d+f*w)));continue}const g=Math.min(.455*p,.455*u,Math.abs(w)*Math.max(2.21,e+1.87)),v=-g/w,m=o.x-d*g-f*v,b=o.z-f*g+d*v,x=g*(n.y-o.y)/p,M=g*(l.y-o.y)/u,y=Math.ceil(Math.abs(h)*9);for(let z=0;z<=y;z++){const T=z/y,S=r+h*T;t.push(new F(m+(v-e)*Math.cos(S),o.y+(1-T)**2*x+T*T*M,b-(v-e)*Math.sin(S)))}}return t}function nf(i,e=0){if(!i.id||!Array.isArray(i.points)||!i.points.length||i.points.some(h=>h.length!==3||h.some(d=>!Number.isFinite(d))))throw new Error("A population path has invalid coordinates.");const t=[];for(const h of i.points){const d=new F(...h);(!t.length||d.distanceToSquared(t.at(-1))>1e-9)&&t.push(d)}const a=i.closed;a&&t.length>1&&t[0].distanceToSquared(t.at(-1))<1e-9&&t.pop();const s=a&&t.length>1&&e>0?af(t,e):t,o=[],n=[],l=[],r=[];let c=0;for(let h=0;h<s.length;h++){o.push(c);const d=s[h+1]??(a?s[0]:s[h]);n.push(Ra(s[h],d));const f=s[h].distanceTo(d);r.push(f?(d.y-s[h].y)/f:0),c+=f}for(let h=0;h<s.length;h++){const d=!a&&(h===0||h===s.length-1);l.push(d?0:.5*Er(n.at(h-1),n[h]))}return{points:s,lengths:o,headings:n,turns:l,grades:r,total:c,closed:a}}function rf(i,e,t,a,s=0){const{points:o,lengths:n,headings:l,turns:r,grades:c,total:h,closed:d}=i;if(o.length===1||h<1e-5)return t.copy(o[0]),a.set(0,0,0),s;const f=d?e%h:J.clamp(e,0,h),p=f<0?f+h:f;let u=0,w=o.length-1;for(;u<w;){const L=u+w+1>>1;n[L]>p?w=L-1:u=L}!d&&u===o.length-1&&u--;const g=(u+1)%o.length,v=p-n[u],m=(n[u+1]??h)-p;t.copy(o[u]).lerp(o[g],v/(v+m));const b=Math.min(.73,.5*(v+m)),x=Math.max(0,1-v/b),M=Math.max(0,1-m/b),y=l[u]-r[u]*x+r[g]*M,z=c[u],T=!d&&u===0?z:c.at(u-1),S=!d&&g===o.length-1?z:c[g],k=z+.5*(T-z)*x+.5*(S-z)*M,E=Math.sqrt(Math.max(0,1-k*k));return a.set(E*Math.sin(y),k,E*Math.cos(y)),y}const sa=[13941681,13013109,8427438,9602914,6262424,11958123,11972263,6714473].map(i=>new Ge(i).multiplyScalar(1.65)),lf=[.34,.4],Lt=["clean","bearded"],ms=["moustache","clean","trimmed","bearded","elder"],oa=["parted","silver"],cf=["braided","youth"],_a={guard:Lt,watchman:Lt,citadel:Lt,soldier:Lt,citizen:Lt,farmer:Lt,merchant:Lt,waterer:Lt,porter:ms,clerk:ms,artisan:ms,lampwright:ms,potter:ms,carrier:ms,customer:oa,matron:oa,basket:oa,child:cf,pitcher:["braided"],catcher:["youth"]};function hf(i,e){const t=_a[i],a=e*3.149%1;return t===Lt?t[+(a>.48)]:t[Math.floor(a*t.length)]}function si(i){let e=127;for(const t of i.path)e=Math.imul(e^t.charCodeAt(0),16777619);return((e>>>0)*.61803398875%1+i.offset+(Number(i.variant)||0)*.41421)%1*6.283185307}const aa={rider:[.55,1.3],horse:[.55,1.3],cow:[.6,1.25],goat:[.3,.6],dog:[.28,.55],cart:[1.06,3],wain:[1.07,3.1]};function df(i,e,t){const a=new Ps({roughness:.79,vertexColors:!0});return a.name="Life",a.onBeforeCompile=s=>{s.uniforms.lifeTime=i,s.uniforms.paint={value:e??null},s.uniforms.flax={value:t??null},s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 localPattern,clothAxis;
`+cr+Ni+I1+B1).replace("#include <color_fragment>",`#include <color_fragment>
        vec4 portraitDetail=vec4(0.),faceRelief=vec4(0.);
        if(localPattern.w>5.5&&localPattern.w<6.5&&textureSize(paint,0).x>1)
          diffuseColor.rgb=portrait(localPattern,clothAxis.xyz,diffuseColor.rgb,portraitDetail,faceRelief);
        vec2 weave=localPattern.xz+vec2(.49,1.)*localPattern.y;
        float v=sin(weave.x*746.)*sin(weave.y*582.);
        float pitch=length(fwidth(weave));
        float density=1.-smoothstep(.002,.009,pitch);
        if(localPattern.w>2.3&&localPattern.w<2.5)
          restingHand(localPattern,pitch,diffuseColor.rgb,portraitDetail.z);
        else if(localPattern.w>2.&&localPattern.w<2.3)
          workingHands(localPattern,pitch,diffuseColor.rgb,portraitDetail.z);
        float yarn=sin(weave.x*28.+1.14*sin(weave.y*45.))*sin(weave.y*35.+.32*sin(weave.x*128.));
        float fuzz=fract(52.982*fract(dot(floor(weave*348.),vec2(.0671,.00583))))-.5;
        vec3 bolt=vec3(1.,.78,0.);
        bool fineLinen=localPattern.w==1.75;
        if(textureSize(flax,0).x>1)bolt=linenSample(localPattern.xyz,clothAxis.xyz,fineLinen?.209:.391);
        if(fineLinen)bolt=mix(vec3(1.,.817,0.),bolt,.584);
        if(localPattern.w==1.625)bolt=strawPlait(localPattern.xyz,bolt);
        float textile=clothAxis.w;
        diffuseColor.rgb*=mix(1.,bolt.r*(1.+yarn*.104+density*(v*.048+fuzz*.09)),textile);
        bool willow=localPattern.w==11.,apple=localPattern.w==12.;
        if(willow){
          float grain=.31*(bolt.r-1.)+.082*yarn+.104*density*fuzz;
          diffuseColor.rgb*=vec3(.887,.842,.773)+grain;
        }
        if(apple){
          float blush=smoothstep(-.123,.755,yarn+.39*sin(weave.x*173.+weave.y*237.));
          float speck=density*smoothstep(.372,.49,fuzz);
          float contact=.538+.462*smoothstep(-.062,.037,clothAxis.y);
          diffuseColor.rgb*=mix(vec3(.758,.799,.823),vec3(1.439,.694,.526),blush)*contact;
          diffuseColor.rgb+=speck*vec3(.058,.034,.011);
        }
        // Fine hammer marks and small scuffs break up the reflection on
        // curved metal. Work in bind coordinates, including when a hand moves.
        bool forged=localPattern.w>3.5&&localPattern.w<5.5;
        bool brass=localPattern.w==4.75;
        float patina=0.;
        if(forged||localPattern.w==9.){
          float p=dot(localPattern.xyz,vec3(73.,56.,29.));
          float marks=sin(p+2.01*sin(dot(weave,vec2(44.,-59.))))*.5+.5;
          float wear=clamp(.19+.61*(bolt.r-.7)+.23*yarn+.19*marks,0.,1.);
          diffuseColor.rgb*=mix(vec3(.71,.684,.65),vec3(1.09,1.08,1.074),wear);
          patina=marks*.00023+bolt.b*(forged?.162:.52)+density*fuzz*.000064;
        }
      `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.24+.737*bolt.g,textile);
        if(localPattern.w>=2.&&localPattern.w<2.5)
          roughnessFactor=(localPattern.w==2.25||localPattern.w>2.42)?.382:.636;
        if(forged)roughnessFactor=(localPattern.w<4.5?.376:brass?.339:.474)+.053*yarn+.077*fuzz*density+.14*(bolt.r-1.);
        if(localPattern.w>5.5)roughnessFactor=localPattern.w<6.5?mix(.626+portraitDetail.y*.231,.327,portraitDetail.w):localPattern.w<7.5?.76:localPattern.w<8.5?.14:localPattern.w<9.5?.61:.87;
        if(willow)roughnessFactor=.691+.091*yarn;
        if(apple)roughnessFactor=.379+.037*yarn;
      `).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
        if(forged)metalnessFactor=brass?.581:localPattern.w<4.5?.574:.337;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        normal=normalize(mix(normal,faceRelief.xyz,faceRelief.w));
        float finish=willow?.579:apple?.18:0.;
        normal=linenBump(-vViewPosition,normal,bolt.b*(textile+finish)+portraitDetail.z+patina);
      `).replace("#include <opaque_fragment>",`
        #include <opaque_fragment>
        gl_FragColor.a=0.;`),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
        varying vec4 localPattern,clothAxis;
        varying vec4 complexion;
        varying vec4 gaze;
        varying vec3 faceX,faceY;
        ${Ii}`).replace("#include <color_vertex>",`
        float variation=fract(gait.x*1.721);
        vColor=pigment.rgb;
        localPattern=vec4(position,pigment.w);
        if(pigment.w==13.)localPattern.xyz-=vec3(${cs[0]},${cs[1]-ct.drop},${cs[2]});
        float kit=abs(joint.w);
        if(pigment.w==1.625)localPattern.xyz=position-joint.xyz+vec3(0.,neckY,0.);
        bool woven=kit==7.||kit==9.||kit==10.||kit==11.||kit==2.;
        clothAxis=vec4(normal,((pigment.w>=1.&&pigment.w<2.)||(woven&&pigment.w==0.))?1.:0.);
        if(pigment.w==1.||pigment.w==7.) vColor*=costume.rgb;
        complexion=vec4(1.);
        gaze=vec4(0.);
        if(pigment.w>5.5&&pigment.w<6.5) {
          float clock=mod(lifeTime+gait.x*13.963,3.63+2.19*variation);
          float close=smoothstep(.0,.084,clock)*(1.-smoothstep(.091,.213,clock));
          complexion=vec4(mix(vec3(.573,.459,.386),vec3(1.164,1.198,1.23),variation),close);
          vColor*=complexion.rgb;
          // Hold a point of attention for a second or two. The small
          // changes of fixation take 50–90 ms and follow each actor.
          float focus=lifeTime*mix(.56,1.27,variation)+gait.x;
          focus=floor(focus)+smoothstep(.936,1.,fract(focus));
          float offset=gait.x*.833;
          gaze=vec4(1.19*sin(focus*2.381+offset),.57*sin(focus*1.117-offset),
                    (wearerScale(kit)<.9?-1.:1.)*(.001+.998*fract(gait.x*1.353)),lips.y);
          localPattern.xyz=(position-joint.xyz)/wearerScale(kit)+vec3(0.,neckY,0.);
          if(hatBlock>.5){
            // Cloth and the brow lining occlude diffuse skylight even
            // in the shade of an arcade. Keep this on the covered face.
            float edge=wearerScale(kit)<.9?1.605:studyIndex(pigment.w)>=3?1.629:hatBlock>1.5?1.633:1.624;
            float rise=localPattern.y-.123*localPattern.z;
            complexion.rgb*=1.-.448*smoothstep(edge-.03,edge+.002,rise);
          }
        }
        if(pigment.w==2.){
          if(gait.w==2.&&kit==9.){
            // Distinguish the two pigments in the worker's hand before
            // tinting. Both remain skin in the rig and the contact tests.
            localPattern.w=pigment.r>.65?2.25:2.125;
            vColor*=mix(vec3(.493,.262,.212),vec3(1.09,.909,.828),variation);
          }else if(kit==10.){
            bool closed=joint.w<0.&&(gait.w==7.||gait.w==10.||gait.w==11.);
            if(!closed){
              float scale=wearerScale(kit);
              vec3 hand=position/scale;
              localPattern=vec4(abs(hand.x)-abs(joint.x)/scale,${ne.wrist}-hand.y,
                hand.z-${ne.wristZ},pigment.r>.65?2.4375:2.375);
            }
            vColor*=mix(vec3(.372,.211,.172),vec3(.894,.738,.686),variation);
          }else vColor*=mix(vec3(.404,.289,.227),vec3(.984,.939,.886),variation);
        }
        if(pigment.w==3.) vColor*=mix(vec3(.54,.51,.5),vec3(5.2,5.3,4.9),variation*variation*variation);
      `).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        ${Hi}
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
        }`).replace("#include <begin_vertex>","vec3 transformed=joint.xyz+local+vec3(0.,bob,0.);")},a.customProgramCacheKey=()=>"life-joints-v27",a}function na(i,e,t,a,s,o=!1){const n=tf(i,e,s,o),l=p=>new ma(new Float32Array(a*p),p).setUsage(mt),r=l(4),c=l(4),h=l(4),d=new ma(new Uint8Array(a),1).setUsage(mt);n.setAttribute("costume",r),n.setAttribute("gait",c),n.setAttribute("attention",h),n.setAttribute("hatBlock",d);const f=new Le(n,t,a);return f.name="Population_"+i+(e?"":"_distant"),f.receiveShadow=!0,e&&f.layers.enable(5),f.layers.enable(2),f.frustumCulled=!1,f.instanceMatrix.setUsage(mt),{mesh:f,costume:r,gait:c,attention:h,hatBlock:d}}function ia(i){const e=i.mesh;if(e.visible=e.count>0,!!e.visible)for(const t of[e.instanceMatrix,i.gait,i.costume,i.attention,i.hatBlock])t.clearUpdateRanges(),t.addUpdateRange(0,e.count*t.itemSize),t.needsUpdate=!0}class ff{constructor(e,t,a,s,o,n,l,r){if(this.scene=e,this.camera=s,this.light=o,this.material=df(this.uniform,l,r),o&&dr(this.material,"actor",o),t.version!==1||!Array.isArray(t.paths)||!Array.isArray(t.agents))throw new Error("The population layout is invalid.");const c=new Map(t.paths.map(m=>[m.id,m])),h=new Map,d=m=>{const b=m.path+"@"+(m.lane??0);return h.has(b)||h.set(b,nf(c.get(m.path),m.lane)),h.get(b)},f=new Map,p=sf(t.agents,c);for(const m of t.agents){if(!c.has(m.path)||!Number.isFinite(m.offset)||!Number.isFinite(m.speed)||!Number.isFinite(m.scale)||m.lane!==void 0&&!Number.isFinite(m.lane)||m.yaw!==void 0&&!Number.isFinite(m.yaw))throw new Error("A population actor has an invalid path or transform.");let b=m.kind==="guard"&&/^(?:(?:tree|hall|citadel|pier)-guard-|wall-patrol-7-)/.test(m.path)?"citadel":m.kind;if(m.kind==="citizen"){const M=Number(m.variant??0)+Math.floor(m.offset*37);b=["citizen","porter","artisan","clerk","matron","artisan"][M%6]??"citizen"}m.kind==="customer"&&Number(m.variant??0)%3===2&&(b="matron"),m.kind==="customer"&&Number(m.variant??0)%3===1&&(b="clerk"),m.kit&&(b=m.kit);const x=f.get(b)??[];x.push(m),f.set(b,x)}const u=new Map,w=new Map,g=new Map;if(n){for(const[m,b]of f)if(_a[m])for(const x of b){const M=hf(m,si(x));u.set(x,M),g.set(M,(g.get(M)??0)+1)}}for(const m of ks){if(!g.has(m))continue;const b=na("face-"+m,!0,this.material,g.get(m),n);b.block=N1(m),w.set(m,b),this.heads.push(b),this.group.add(b.mesh)}for(const[m,b]of f){const x=b.map(d),M=!!n&&!!_a[m],y=na(m,!0,this.material,b.length,n,M),z=this.camera&&m!=="bird"?na(m,!1,this.material,b.length):void 0,T=b.map((A,_)=>{const R=new Ge(...A.tint??[1,1,1]);return["citizen","child","customer","merchant","farmer","potter","porter","artisan","clerk","matron","seated","basket","carrier"].includes(m)&&R.multiply(sa[(_+Number(A.variant||0))%sa.length]??sa[0]),R}),S=b.map((A,_)=>[aa[m]||m==="bird"?(A.offset+_*.618+(Number(A.variant)||0)%6*.413)*Math.PI*2:si(A),...Dc(m,A.speed,A.scale)]),k=M?b.map(A=>w.get(u.get(A))):void 0,E=b.map(A=>Pc(m,A)),L=b.map(A=>p.get(A));this.group.add(y.mesh),z&&this.group.add(z.mesh),this.actors.push({kind:m,near:y,far:z,agents:b,paths:x,colors:T,motions:S,task:E,exchanges:L,faces:k,covered:!!yr(m)})}const v=t.agents.filter(m=>m.kind!=="bird").length;if(v){const m=new bl(1,10);m.rotateX(-Math.PI/2);const b=new Ht({transparent:!0,depthWrite:!1,vertexShader:`varying vec2 p;
          void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;
          void main(){gl_FragColor=vec4(.023,.016,.009,.52*pow(max(0.,1.-dot(p,p)),1.6));}`});this.shadow=new Le(m,b,v),this.shadow.name="Population_contact_shadows",this.shadow.renderOrder=1,this.shadow.frustumCulled=!1,this.shadow.instanceMatrix.setUsage(mt),this.group.add(this.shadow)}t.chimneys?.length&&(this.smoke=H1(t.chimneys,this.uniform,o?.fillTint),this.group.add(this.smoke)),this.scene.add(this.group),this.setQuality(a)}group=new Ft;uniform={value:0};actors=[];heads=[];smoke;shadow;dummy=new qa;scratch=new F;tangent=new F;material;frustum=new Nt;matrix=new he;bounds=new Et;reaction=[0,0,0,0];nearLimitSq=0;farLimitSq=0;density=1;elapsed=0;get shadowTime(){return this.actors.some(e=>e.near.mesh.count>0)?this.uniform.value:void 0}setQuality(e){this.smoke&&(this.smoke.visible=e!=="low"),this.density=e==="low"?.5:1,this.nearLimitSq=(e==="low"?26:e==="balanced"?62:105)**2,this.farLimitSq=(e==="low"?380:e==="balanced"?850:1350)**2,this.update(0)}update(e,t,a){this.elapsed=a??this.elapsed+Math.min(.1,Math.max(0,e)),this.uniform.value=t??this.elapsed,this.camera&&(this.camera.updateMatrixWorld(),this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),this.camera.coordinateSystem,this.camera.reversedDepth));let s=0;const o=this.light?.handLamp.value;o&&(o.w=0);for(const n of this.heads)n.mesh.count=0;for(const n of this.actors){n.near.mesh.count=0,n.far&&(n.far.mesh.count=0);const l=n.kind!=="bird",[r,c]=aa[n.kind]??lf,h=Math.ceil(n.agents.length*this.density);for(let d=0;d<n.agents.length;d++){const f=n.agents[d],p=n.paths[d];if(d>=h&&!f.group&&!f.path.startsWith("play-"))continue;const u=f.offset*p.total+this.uniform.value*f.speed,w=this.scratch,g=rf(p,u,w,this.tangent,f.yaw),v=this.camera?w.distanceToSquared(this.camera.position):0;if(this.camera&&(v>this.farLimitSq||(this.bounds.center.copy(w),this.bounds.center.y+=l?1:0,this.bounds.radius=(n.kind==="waterer"?3.16:n.kind==="pitcher"?7.6:n.kind==="lampwright"?2.63:Math.max(1.4,c+.45))*f.scale,!this.frustum.intersectsSphere(this.bounds))))continue;const m=n.far&&v>this.nearLimitSq?n.far:n.near,b=m.mesh.count++,x=n.colors[d],M=n.motions[d],y=this.tangent.y;m.costume.setXYZW(b,x.r,x.g,x.b,y),m.gait.setXYZW(b,M[0],M[1],M[2],n.task[d]),m.hatBlock.setX(b,n.covered?n.faces?.[d].block??1:0);const z=n.exchanges[d];z?m.attention.setXYZW(b,...of(z,this.uniform.value,this.reaction)):m.attention.setXYZW(b,0,0,0,0),this.dummy.position.copy(w);const T=y?-Math.asin(y):0;if(this.dummy.rotation.set(aa[n.kind]?T:0,g,0,"YXZ"),this.dummy.scale.setScalar(f.scale),this.dummy.updateMatrix(),m.mesh.setMatrixAt(b,this.dummy.matrix),o&&this.light&&n.kind==="lampwright"){const S=this.uniform.value,k=this.light.night.value?1:.5*this.light.dusk.value,E=Kl(this.scratch,S,M[0],z?this.reaction[2]:0).applyMatrix4(this.dummy.matrix),L=1+.031*Math.sin(8.7*S)+.042*Math.sin(13.13*S+1.15*Math.sin(4.9*S));o.set(E.x,E.y,E.z,k*L)}if(n.faces&&m===n.near){const S=n.faces[d],k=S.mesh.count++;S.mesh.setMatrixAt(k,this.dummy.matrix),S.gait.copyAt(k,m.gait,b),S.attention.copyAt(k,m.attention,b),S.hatBlock.copyAt(k,m.hatBlock,b),S.costume.copyAt(k,m.costume,b)}this.shadow&&l&&v<25600&&(this.dummy.rotation.x=T,this.dummy.position.y+=.031,this.dummy.scale.set(f.scale*r,1,f.scale*c),this.dummy.updateMatrix(),this.shadow.setMatrixAt(s++,this.dummy.matrix))}ia(n.near),n.far&&ia(n.far)}for(const n of this.heads)ia(n);this.shadow&&(this.shadow.count=s,this.shadow.visible=s>0,s&&(this.shadow.instanceMatrix.clearUpdateRanges(),this.shadow.instanceMatrix.addUpdateRange(0,s*16),this.shadow.instanceMatrix.needsUpdate=!0))}dispose(){this.light&&(this.light.handLamp.value.w=0),this.scene.remove(this.group),this.material.dispose(),this.smoke&&(this.smoke.dispose(),this.smoke.geometry.dispose(),this.smoke.material.dispose());for(const e of[...this.heads,...this.actors.flatMap(t=>[t.near,t.far])])e&&(e.mesh.dispose(),e.mesh.geometry.dispose());this.shadow&&(this.shadow.dispose(),this.shadow.geometry.dispose(),this.shadow.material.dispose()),this.group.clear(),this.actors.length=0,this.heads.length=0}}function oi(i,e,t){const a=new Ve,s=[],o=[],n=[],l=[],r=[],c=i==="pine",h=i==="broad"||i==="thorn",d=c?[13.6,14.9,13.2][t%3]:h?10.45:10.73;if(e==="wood"){const f=h?6.5:d*.72;for(let p=0;p<=4;p++){const u=p*Math.PI*.5,w=Math.cos(u),g=Math.sin(u);s.push(.34*w,-.31,.34*g,.143*w,f,.143*g),o.push(w,0,g,w,0,g),n.push(p*.25,0,p*.25,2.2),l.push(.56,.5,.41,.39,.33,.28);const v=p*2;p<4&&r.push(v,v+1,v+2,v+2,v+1,v+3)}}else{const f=(p,u,w,g,v,m,b,x)=>{const M=Math.cos(p),y=Math.sin(p),z=b%2*.5,T=b===2?0:.5,S=s.length/3;for(const k of[0,1])for(const E of[-1,1]){const L=u+k*m,A=x*(k?1.13:.43),_=v*E*(h?.93:1.12-.53*k);s.push(M*L-y*_,w+k*g,y*L+M*_),o.push(M*.46-y*E*.53,k?.88:.21,y*.46+M*E*.53),n.push(z+.25+E*.242,T+.006+k*.487),l.push(A*.68,A*.86,A*.74)}r.push(S,S+1,S+2,S+1,S+3,S+2)};if(i==="thorn")for(let p=0;p<4;p++){const u=p*2.4+t;f(u,.06,-.13,1.67+.31*Math.cos(u*2.7),1.06,.78,p===0?2:0,.79)}else if(h){for(let p=0;p<6;p++){const u=p*2.39996+t;f(u,.69,2.74+.81*Math.cos(2.67*p),5.76+.89*Math.sin(3.98*p),2.96,2.29+.48*Math.sin(u*3),p%3===0?0:2,.57+.13*Math.sin(u*3.87))}for(let p=0;p<3;p++)f(2.094*p+t,.14,5.4,5.59,3.1,.41,2,.77)}else for(let p=0;p<7;p++){const u=p*2.39996+t,w=c?3.92:1.4,g=c?[1.32,4.13,2.25][t%3]:.9,v=p<4?g:d*.42;f(u,.19,v,(d-v)*(p<4?.81:1),w*(p<4?1:.62),p<4?w*.29:.073,1,.73+.13*p)}}a.setIndex(r);for(const[f,p]of Object.entries({position:s,normal:o,uv:n,color:l}))a.setAttribute(f,new me(p,f==="uv"?2:3));return a.normalizeNormals(),a.computeBoundingSphere(),a}class ra{constructor(e){this.mesh=e,this.order=new Int32Array(e.count).fill(-1),e.frustumCulled=!1,e.instanceMatrix.setUsage(mt)}order;count=0;dirty=!1;enqueue(e,t){const a=this.count++;if(this.order[a]===t)return;this.order[a]=t;const s=this.mesh.instanceMatrix.array;for(let o=0;o<16;o++)s[a*16+o]=e[t*16+o];this.dirty=!0}submit(){if(this.mesh.visible=this.count>0,this.mesh.count=this.count,this.dirty){const e=this.mesh.instanceMatrix;e.clearUpdateRanges(),e.addUpdateRange(0,this.count*16),e.needsUpdate=!0}this.count=0,this.dirty=!1}}class pf{batches=[];roots=new Set;occupied(e,t){const a=Math.floor(e/5),s=Math.floor(t/5);for(let o=a-1;o<=a+1;o++)for(let n=s-1;n<=s+1;n++)if(this.roots.has(o+n*65536))return!0;return!1}previous=new he;view=new he;frustum=new Nt;reflected=Array.from({length:4},()=>({vp:new he,volume:new Nt}));active=0;eye;lastShadow=!1;quality;constructor(e,t){e.updateWorldMatrix(!0,!0);const a=new he,s=new F;e.traverse(o=>{if(!(o instanceof Le)||o.instanceColor)return;const n=o.name.startsWith("pasture_");if(o.count<15&&!n)return;const l=[],r=new Float32Array(o.count*4),c=new Map;o.geometry.computeBoundingSphere();for(let w=0;w<o.count;w++){o.getMatrixAt(w,a),a.premultiply(o.matrixWorld);const g=o.geometry.boundingSphere.clone().applyMatrix4(a);l.push(g),s.setFromMatrixPosition(a),s.toArray(r,4*w),r[4*w+3]=.89+.17*Math.abs(a.elements[0]);const v=Math.max(Math.abs(s.x),Math.abs(s.z))<4200,m=v?289:1043,b=Math.floor(s.x/m)+Math.floor(s.z/m)*65536+(v?0:1e8);let x=c.get(b);x||(x={sphere:new Et,ids:[]},c.set(b,x)),x.ids.push(w),x.sphere.union(g).expandByPoint(s),!Array.isArray(o.material)&&o.material.name==="MT_bark"&&a.elements[12]>500&&this.roots.add(Math.floor(a.elements[12]/5)+65536*Math.floor(a.elements[14]/5))}const h=new Float32Array(o.instanceMatrix.array),d=new ra(o),f=/^grove_(broad|pine|cypress)_(\d)/.exec(o.name);let p;const u=/^thorn_(\d)/.exec(o.name);if((f||u)&&!Array.isArray(o.material)){const w=o.material.name==="MT_bark"?"wood":"leaves",g=f?oi(f[1],w,Number(f[2])):oi("thorn","leaves",Number(u[1])),v=new Le(g,w==="wood"?t:o.material,o.count);v.name=o.name+"_horizon",v.layers.mask=o.layers.mask,v.castShadow=v.receiveShadow=!0,o.parent.add(v),p=new ra(v)}this.batches.push({distant:d,original:h,locations:r,bounds:l,plots:Array.from(c.values()),horizon:p,herd:n})})}refitPastures(){const e=new he;for(const{herd:t,distant:a,original:s,plots:o,bounds:n}of this.batches){if(!t)continue;const l=a.mesh;l.geometry.computeBoundingSphere();for(const{sphere:r,ids:c}of o)for(const h of c)e.fromArray(s,16*h).premultiply(l.matrixWorld),n[h].copy(l.geometry.boundingSphere).applyMatrix4(e),r.union(n[h])}this.quality=void 0}refine(e){for(const t of this.batches){const a=t.distant.mesh,s=/^grove_(broad|pine|cypress)_(\d)/.exec(a.name);if(!s||t.detailed)continue;const o=s[1]==="broad"?"broad":s[1]+"_"+s[2],n=!Array.isArray(a.material)&&a.material.name==="MT_bark"?"wood":"sprays",l=e.getObjectByName(o+"_"+n);if(!(l instanceof Pe))continue;const r=new Le(l.geometry,l.material,t.bounds.length);r.name=a.name+"_detailed",r.castShadow=r.receiveShadow=!0,r.layers.mask=a.layers.mask,n==="sprays"&&(r.layers.disable(4),r.layers.enable(6)),a.parent.add(r),t.detailed=new ra(r);const c=e.getObjectByName(o+(n==="wood"?"_stem":"_middle"));c instanceof Pe&&(a.geometry.dispose(),a.geometry=c.geometry,a.material=c.material,n==="sprays"&&(a.layers.disable(4),a.layers.enable(7)));const h=t.horizon?.mesh,d=n==="sprays"&&e.getObjectByName(o+"_far");h&&d instanceof Pe&&(h.geometry.dispose(),h.geometry=d.geometry,h.material=d.material,h.layers.disable(4),h.layers.enable(7))}this.quality=void 0}update(e,t,a="balanced"){e.updateMatrixWorld(),this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(this.lastShadow===t&&this.quality===a&&this.previous.equals(this.view))&&(this.previous.copy(this.view),this.eye=e,this.active=0,this.lastShadow=t,this.quality=a,this.frustum.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.compact(e,t,a))}includeReflection(e,t){const a=this.reflected[t];if(!a||!this.eye||this.lastShadow||!this.quality)return;const s=1<<t;this.view.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(this.active&s&&a.vp.equals(this.view))&&(a.vp.copy(this.view),a.volume.setFromProjectionMatrix(this.view,e.coordinateSystem,e.reversedDepth),this.active|=s,this.compact(this.eye,!1,this.quality))}mirrored(e){for(let t=0;t<this.reflected.length;t++)if(this.active&1<<t&&this.reflected[t].volume.intersectsSphere(e))return!0;return!1}compact(e,t,a){const s=a==="high"?128:a==="balanced"?84:34,o=e.position,n=a==="high"?597:a==="low"?226:372;for(const{distant:l,detailed:r,original:c,locations:h,bounds:d,plots:f,horizon:p,herd:u}of this.batches){const w=u||!!r,g=s*(l.mesh.name.startsWith("grove_pine")?1.51:1),v=l.mesh.name.startsWith("thorn_")?n*.54:n;for(let m=0;m<f.length;m++){const{sphere:b,ids:x}=f[m],M=b.center.distanceToSquared(o);if(!(!t&&(!w||M>(83+b.radius)**2)&&!this.frustum.intersectsSphere(b)&&(!this.active||M>(1470+b.radius)**2||!this.mirrored(b))))for(let y=0;y<x.length;y++){const z=x[y],T=z*4,S=o.x-h[T],k=o.y-h[T+1],E=o.z-h[T+2],L=S*S+k*k+E*E;if(!t&&(!w||L>6889)&&!this.frustum.intersectsSphere(d[z])&&(!this.active||L>1470*1470||!this.mirrored(d[z])))continue;const A=h[T+3],_=g*A,R=v*A;(r&&L<_*_?r:p&&L>R*R?p:l).enqueue(c,z)}}l.submit(),r?.submit(),p?.submit()}}}function uf(){const i=[],e=[],t=[.02,-.48,-.06,.31],a=[.21,.57,-.15,1.09],s=[[.94,-.22,.13,.45],[.53,-.08,-.66,.58],[-.37,.12,-.785,.66],[-.82,-.21,-.19,.52],[-.71,-.17,.42,.45],[.28,.11,.77,.73]],o=[[.77,.27,.07,.86],[.436,.394,-.62,1],[-.27,.488,-.63,.96],[-.68,.23,-.155,.79],[-.56,.287,.318,.84],[.214,.344,.53,.94]],n=(r,c,h)=>{for(const[d,f,p,u]of[r,c,h])i.push(d,f,p),e.push(u,u,u)};for(let r=0;r<s.length;r++){const c=(r+1)%s.length;n(t,s[c],s[r]),n(s[r],s[c],o[c]),n(s[r],o[c],o[r]),n(a,o[r],o[c])}const l=new Ve;return l.setAttribute("position",new me(i,3)),l.setAttribute("color",new me(e,3)),l.computeVertexNormals(),l}const tt=16,Ie=136,Pr=78,ln=-266,Ca=17;function Dr(i){return i.x<ln+Ie+tt&&i.x>-486-Ie-tt&&Math.abs(i.z)<176+Ie+tt&&i.y<146+Ie+tt}function Lr(i,e,t){return i>-486&&i<ln&&Math.abs(t)<176&&e>Ca&&e<145}const mf=Pr*(1+Math.ceil(2*Ie/tt))**2,ai=new F(0,1,0);class gf{constructor(e,t){this.ground=e;const a=this.mesh=new Le(uf(),t,mf);a.setColorAt(0,new Ge),a.instanceMatrix.setUsage(mt),a.instanceColor.setUsage(mt),a.name="Mindolluin · fallen scree",a.layers.enable(1),a.layers.enable(2),a.receiveShadow=!0,a.frustumCulled=!1,a.visible=!1,a.count=0}mesh;tiles=new Map;here=new F(1/0,1/0,1/0);survey(e,t){const a=[],s=new F,o=new Yt,n=new Yt,l=new he,r=new F;let c=Math.imul(e+19,1121694009)^Math.imul(t-23,2443075745);const h=()=>((c=Math.imul(c,1664525)+1013904223|0)>>>0)/4294967296;for(let d=0;d<Pr;d++){const f=(e+h())*tt,p=(t+h())*tt;if(f>ln||f<-2320||p<-1710||p>1240)continue;const u=this.ground.elevation(f,p,s),w=Lr(f,u,p);if(f>-486&&!w||!(u>(w?Ca:110)&&u<933)||s.y<(w?.512:.071)||this.ground.occupied(f,p,u,1.81))continue;const g=.21*f+.53*p+u,v=.47+.19*Math.sin(.71*g+.27*f)+.24*Math.cos(.42*f+.36*p)+.14*Math.sin(f*1.71-p*.67),m=J.smoothstep(v,.17,.87);let b=1;if(w){const S=3.42/Math.max(.15,Math.hypot(s.x,s.z)),k=S*s.x,E=S*s.z,L=u-this.ground.elevation(f+k,p+E),A=this.ground.elevation(f-k,p-E)-u;if(b=J.smoothstep(A-L,-2.36,2.77),L>6.1||b<.061)continue}if(h()>(.24+.73*m+.224*s.y)*b)continue;const x=(.178+1.14*h()**2.52)*(.72+.59*m)*(.42+.58*b),M=x*(.354+.44*h()),y=.54+.87*(h()-.5)+Math.PI*Math.floor(4*h())*.5;o.setFromUnitVectors(ai,s).multiply(n.setFromAxisAngle(ai,y)),l.makeRotationFromQuaternion(o).scale(r.set(x,M,x*(.56+.61*h()))),l.setPosition(f,u,p);const z=.594+.54*h(),T=h();a.push(...l.elements,z*(.86+.26*T),z,z*(1.07-.23*T))}return Float32Array.from(a)}update(e,t){const a=this.mesh;if(t==="low"||e.x<-2320-Ie||e.z<-1710-Ie||e.z>1240+Ie||e.y>933+Ie||e.y<Ca-Ie||(e.x>-486+Ie||e.y<110-Ie)&&!Dr(e)){a.visible=!1;return}if(this.here.distanceToSquared(e)<49){a.visible=a.count>0;return}this.here.copy(e);const s=new Map,o=a.instanceMatrix.array,n=a.instanceColor.array;let l=0;for(let r=Math.floor((e.x-Ie)/tt);r<=Math.floor((e.x+Ie)/tt);r++)for(let c=Math.floor((e.z-Ie)/tt);c<=Math.floor((e.z+Ie)/tt);c++){if(((r+.5)*tt-e.x)**2+((c+.5)*tt-e.z)**2>(Ie+.71*tt)**2)continue;const h=65536*c+r,d=this.tiles.get(h)??this.survey(r,c);s.set(h,d);for(let f=0;f<d.length;f+=19){const p=d[f+12]-e.x,u=d[f+13]-e.y,w=d[f+14]-e.z;if(!(p*p+u*u+w*w>Ie*Ie)){for(let g=0;g<16;g++)o[16*l+g]=d[f+g];for(let g=0;g<3;g++)n[3*l+g]=d[f+16+g];l++}}}if(this.tiles=s,a.count=l,a.visible=l>0,l)for(const r of[a.instanceMatrix,a.instanceColor])r.clearUpdateRanges(),r.addUpdateRange(0,l*r.itemSize),r.needsUpdate=!0}dispose(){this.mesh.removeFromParent(),this.mesh.geometry.dispose(),this.mesh.dispose(),this.tiles.clear()}}class vf{constructor(e){this.source=e;const{geometry:t,material:a,instanceMatrix:s}=e;if(!e.instanceColor)throw Error("Expected tinted ground cover");t.boundingSphere||t.computeBoundingSphere();const o=t.boundingSphere;this.reach=o.radius+o.center.length()+.12,this.margin=.11*this.reach+.12;const n=s.count;this.order=new Int32Array(n),this.bounds=new Float32Array(n),e.layers.disable(0);const l=this.visible=new Le(t,a,n);l.name=e.name+" · camera",l.receiveShadow=e.receiveShadow,l.frustumCulled=!1,l.setColorAt(0,new Ge),l.instanceMatrix.setUsage(mt),l.instanceColor.setUsage(mt),l.count=0,l.visible=!1}visible;from=new he;order;bounds;version=-1;sphere=new Et;reach;margin;update(e){const{source:t,visible:a,order:s,bounds:o,sphere:n}=this,l=t.instanceMatrix,r=l.array,c=a.instanceMatrix.array,h=t.instanceColor.array,d=a.instanceColor.array;if(this.version!==l.version){this.version=l.version,s.fill(-1);for(let w=0;w<t.count;w++)this.from.fromArray(r,w*16),o[w]=this.reach*this.from.getMaxScaleOnAxis()+this.margin}let f=0,p=1/0,u=-1;for(let w=0;w<t.count;w++){const g=w*16;if(n.center.set(r[g+12],r[g+13],r[g+14]),n.radius=o[w],!e.intersectsSphere(n))continue;const v=f++;if(s[v]!==w){s[v]=w,p=Math.min(v,p),u=v;for(let m=0;m<16;m++)c[16*v+m]=r[g+m];for(let m=0;m<3;m++)d[3*v+m]=h[3*w+m]}}if(a.count=f,a.visible=f>0,u>=0)for(const w of[a.instanceMatrix,a.instanceColor])w.addUpdateRange(p*w.itemSize,(u+1-p)*w.itemSize),w.needsUpdate=!0}dispose(){this.visible.removeFromParent(),this.visible.dispose(),this.source.layers.enable(0)}}class bf{layers=[];matrix=new he;frustum=new Nt;previous=new he;refreshed=!1;add(e){const t=new vf(e);e.parent.add(t.visible),this.layers.push(t),this.refreshed=!1}update(e,t){if(e.updateMatrixWorld(),this.matrix.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),!(!t&&this.refreshed&&this.previous.equals(this.matrix))){this.previous.copy(this.matrix),this.refreshed=!0,this.frustum.setFromProjectionMatrix(this.matrix,e.coordinateSystem,e.reversedDepth);for(const a of this.layers)a.update(this.frustum)}}dispose(){for(const e of this.layers)e.dispose();this.layers.length=0}}const cn=[];for(let i=-15;i<=15;i++)for(let e=-15;e<=15;e++)cn.push([i,e,i*i+e*e]);cn.sort((i,e)=>i[2]-e[2]);class wf{constructor(e,t){this.ground=e,this.turf=t}tiles=new Map;cx=1/0;cz=1/0;quality;face=new F;tile(e,t){let a=Math.imul(e+166,2144016001)^Math.imul(t-98,506832829);const s=()=>((a=Math.imul(1664525,a)+1013904223|0)>>>0)/4294967296,o=[];for(let n=0;n<8;n++)for(let l=0;l<8;l++){const r=e*24+(l+s()-.5)*3,c=t*24+(n+s()-.5)*3,h=s(),d=s(),f=s(),p=s();if(r*r+c*c<321*321||r>300&&r<376&&Math.abs(c)<31||r>316&&r<22700&&Math.abs(c-to(r))<9)continue;const u=r-sn(c);if(u>-7&&u<7+(c>26&&c<Yi?Ta:0)||Math.abs(c-za(r))<6||r>365&&r<1525&&Math.abs(Ts(r,c))<3.13)continue;const w=this.ground.elevation(r,c,this.face);if(!Number.isFinite(w)||w<-4.32||w>125||this.face.y<.96||this.ground.occupied(r,c,w,2.65))continue;const g=.47+.18*Math.sin(.37*r+.18*c)+.21*Math.sin(.2*c-.1*r),v=Math.abs(r-lt(c))<310*Qt(c),m=2.72+1.49*f,b=(.49+.63*d+.33*g)*(v?1.42:1);o.push([r,w-.057,c,m,b,6.283*p,.24+.68*h,.42+.45*g+.16*d])}return o}prepare(e,t){const a=Math.round(e.x/24),s=Math.round(e.z/24),o=t==="low"?7:t==="balanced"?13:15;if(this.tiles.size>1100)for(const l of this.tiles.keys()){const r=Math.round(l/65536);(l-r*65536-a)**2+(r-s)**2>(o+2)**2&&this.tiles.delete(l)}const n=performance.now()+1.28;for(const[l,r,c]of cn){if(c>o*o)break;const h=a+l,d=s+r,f=h+d*65536;if(!this.tiles.has(f)&&(this.tiles.set(f,this.tile(h,d)),performance.now()>=n))return}}update(e,t,a){const s=Math.round(e.x/24),o=Math.round(e.z/24),n=t==="low"?7:t==="balanced"?13:15;if(!a){this.turf.mesh.count=0,this.turf.upload(),this.quality=void 0;return}if(this.cx===s&&this.cz===o&&this.quality===t)return;this.cx=s,this.cz=o,this.quality=t;const l=new Map;this.turf.mesh.count=0;for(let r=-n;r<=n;r++)for(let c=-n;c<=n;c++){if(c*c+r*r>n*n)continue;const h=s+c,d=o+r,f=h+d*65536,p=this.tiles.get(f)??this.tile(h,d);l.set(f,p);for(const u of p)this.turf.add(...u)}this.tiles=l,this.turf.upload()}}const xf=["broad","pine_0","pine_1","cypress_1"],ja=10,qs=16,gs=ja*qs,co=1920,yf=(i,e)=>i+65536*e;class kf{constructor(e){this.image=e,this.paper.width=this.paper.height=256,this.brush=this.paper.getContext("2d",{willReadFrequently:!0})}patches=new Map;paper=document.createElement("canvas");brush;read(e,t){const a=Math.floor(e/16),s=Math.floor((t+20480)/16);if(a<0||s<0||a>=2048||s>=2048)return 0;const o=a>>8,n=s>>8,l=o+8*n;let r=this.patches.get(l);r||(this.brush.drawImage(this.image,o*256,n*256,256,256,0,0,256,256),r=this.brush.getImageData(0,0,256,256).data,this.patches.size>=12&&this.patches.delete(this.patches.keys().next().value),this.patches.set(l,r));const c=4*((a&255)+256*(s&255));return r[c]|r[c+1]<<8|r[c+2]<<16}}function Mf(i,e,t){if(e<lt(t)+425*Qt(t)||e<22720&&Math.abs(t-to(e))<45)return-1;const a=e/16-.5,s=(t+20480)/16-.5,o=(Math.floor(a)+.5)*16,n=(Math.floor(s)+.5)*16-20480,l=a-Math.floor(a),r=s-Math.floor(s),c=i.read(o,n),h=i.read(o+16,n),d=i.read(o,n+16),f=i.read(o+16,n+16),p=u=>((1-l)*((1-r)*(c>>u&255)+r*(d>>u&255))+l*((1-r)*(h>>u&255)+r*(f>>u&255)))/255;return p(16)<.045?-1:p(0)}function Dt(i){return i=Math.imul(i^i>>>16,569420461),i=Math.imul(i^i>>>15,1935289751),((i^i>>>15)>>>0)/4294967296}function Tf(i,e,t,a,s){const o=new F,n=[];for(let l=e*qs;l<(e+1)*qs;l++)for(let r=i*qs;r<(i+1)*qs;r++){const c=Math.imul(r,15823)^Math.imul(l,78101),h=ja*(r+.2+Dt(c+982)*.6),d=ja*(l+.2+Dt(c+137)*.6),f=t.read(h,d),p=f&255;if(p<24||Dt(c+461)>.82*p/255||h<lt(d)+425*Qt(d)||h<22720&&Math.abs(d-to(h))<45||s?.(h,d))continue;const u=a.elevation(h,d,o);if(u<-.3||u>720||o.y<.794||!Number.isFinite(u))continue;const w=Dt(c+421)<(f>>8&255)/257?Dt(c+157)<.116?3:Dt(c+817)<.5?1:2:0,g=.61+.65*(f>>16)/255+.61*Dt(c+319);n.push({x:h,y:u-.166,z:d,kind:w,scale:g,bearing:6.283185*Dt(c+271),range:.76+.32*Dt(c+649)})}return n}class Sf{mesh;constructor(e,t,a){const s=e.getObjectByName(t);if(!(s instanceof Pe))throw new Error("Missing woodland section "+t);const o=this.mesh=new Le(s.geometry,s.material,a);o.instanceMatrix.setUsage(mt),o.name="Ithilien · "+t,o.frustumCulled=!1,o.receiveShadow=o.castShadow=!0,o.layers.enable(2),o.layers.enable(t.endsWith("_sprays")?6:/_(wood|stem)$/.test(t)?1:7),o.count=0}add(e,t){const a=this.mesh,s=a.instanceMatrix;if(a.count>=s.count)return;const o=16*a.count++,n=s.array,l=Math.cos(e.bearing)*t,r=Math.sin(e.bearing)*t;n[o]=l,n[o+2]=-r,n[o+5]=t,n[o+8]=r,n[o+10]=l,n[o+12]=e.x,n[o+13]=e.y,n[o+14]=e.z}flush(){const e=this.mesh;e.visible=e.count>0,e.visible&&(e.instanceMatrix.clearUpdateRanges(),e.instanceMatrix.addUpdateRange(0,e.count*16),e.instanceMatrix.needsUpdate=!0)}}class zf{constructor(e,t,a,s){this.field=t,this.terrain=a,this.occupied=s,this.group.name="Ithilien",this.group.visible=!1,e.add(this.group)}group=new Ft;chart;parts=[];patches=new Map;previous=new F(0,1/0,0);quality;library;refine(e){this.library=e}shade(e,t){return!this.group.visible||!this.chart?-1:Mf(this.chart,e,t)}prepare(){this.chart=new kf(this.field.image),this.parts=xf.map((e,t)=>["wood","sprays","middle","stem","far"].map((s,o)=>{const n=new Sf(this.library,e+"_"+s,o<2?240:o<4?3100:t===0?45500:2e4);return this.group.add(n.mesh),n}))}update(e,t){if(!this.library||this.field.image?.width!==4096)return;const a=Math.min(lt(e.z-co-340),lt(e.z+co+340));if(e.x+co<a+315||e.z<-22400||e.z>14240||e.y>2760){this.group.visible=!1;return}if(this.group.visible&&this.quality===t&&e.distanceToSquared(this.previous)<5.2*5.2)return;this.chart||this.prepare(),this.group.visible=!0,this.previous.copy(e),this.quality=t;const s=t==="high"?71:t==="balanced"?53:31,o=t==="high"?253:t==="balanced"?197:114,n=t==="high"?co:t==="balanced"?1580:1130;for(const d of this.parts)for(const f of d)f.mesh.count=0;const l=Math.floor(e.x/gs),r=Math.floor(e.z/gs),c=Math.ceil(n*1.08/gs),h=new Map;for(let d=r-c;d<=r+c;d++)for(let f=l-c;f<=l+c;f++){if(Math.hypot(e.x-(f+.5)*gs,e.z-(d+.5)*gs)>n*1.08+gs*.72)continue;const p=yf(f,d),u=this.patches.get(p)??Tf(f,d,this.chart,this.terrain,this.occupied);h.set(p,u);for(const w of u){const g=e.x-w.x,v=e.z-w.z,m=e.y-w.y,b=Math.sqrt(g*g+m*m+v*v)/w.range;if(b>=n)continue;const x=this.parts[w.kind];b<s?(x[0].add(w,w.scale),x[1].add(w,w.scale)):b<o?(x[2].add(w,w.scale),x[3].add(w,w.scale)):x[4].add(w,w.scale*(1-J.smoothstep(b,n*.69,n)))}}for(const d of this.parts)for(const f of d)f.flush();this.patches=h}dispose(){this.group.removeFromParent();for(const e of this.parts)for(const t of e)t.mesh.dispose();this.patches.clear()}}const ws=["primrose","anemone","asphodel","sage","litter"],ts=2.39996323,Os=new F(0,1,0),Fe=(i,e,t)=>new F(Math.cos(i)*e,t,Math.sin(i)*e),Af=[.112,.181,.024],la=[.078,.168,.026];function Ef(i){const e=[],t=[],a=[];let s=67+ws.indexOf(i)*48641;const o=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;function n(f,p,u=1){return e.push(f.x,f.y,f.z),t.push(p[0]*u,p[1]*u,p[2]*u),e.length/3-1}function l(f,p,u,w=Af){const g=p.clone().sub(f).normalize(),v=new F(g.y,-g.x,0).normalize(),m=new F().crossVectors(g,v),b=e.length/3;for(let x=0;x<3;x++){const M=x*2.0943951,y=v.clone().multiplyScalar(u*Math.cos(M)).addScaledVector(m,u*Math.sin(M)),z=n(f.clone().add(y),w,.39);n(p.clone().addScaledVector(y,.65),w,1.08);const T=b+(2*x+2)%6;a.push(z,T,T+1,z,T+1,z+1)}}function r(f,p,u,w,g,v,m,b=1){const x=Fe(p,1,0),M=Fe(p+1.57079633,1,0),y=n(f,m,.31*b);for(let T=1;T<=2;T++){const S=T/3,k=v*(T===1?.71:1),E=f.clone().addScaledVector(x,u*S*(.65+.35*S)).addScaledVector(Os,w*S+4*g*S*(1-S)),L=.45-o()*.9,A=n(E.clone().addScaledVector(M,-k).addScaledVector(Os,-k*(.32+L)),m,(.39+.61*S)*b);n(E,m,(.83+.58*S)*b),n(E.clone().addScaledVector(M,k).addScaledVector(Os,k*(L-.32)),m,(.47+.66*S)*b),T===1?a.push(y,A,A+1,y,A+1,A+2):a.push(A-3,A,A+1,A-3,A+1,A-2,A-2,A+1,A+2,A-2,A+2,A-1)}const z=n(f.clone().addScaledVector(x,u).addScaledVector(Os,w),m,1.25*b);a.push(z-3,z,z-2,z-2,z,z-1)}function c(f,p,u,w,g,v=!1){const m=new F().crossVectors(p,Os).normalize(),b=new F().crossVectors(p,m),x=n(f,[.86,.34,.028]),M=o()*6.283185,y=(v?.61:.51)*6.283185/u;for(let z=0;z<u;z++){const T=M+6.283185*z/u,S=w*(.87+.22*o()),k=(i==="asphodel"?.42:.17)+.18*o(),E=(A,_,R,C)=>n(f.clone().addScaledVector(m,Math.cos(T+A)*S*_).addScaledVector(b,Math.sin(T+A)*S*_).addScaledVector(p,R*S),g,C),L=E(-y,.68,k*.58,.86);v?(E(-y*.48,1,k,1.04),E(0,.82,k*.76,.97),E(y*.48,1,k,1.09),E(y,.68,k*.58,.86),a.push(x,L,L+1,x,L+1,L+2,x,L+2,L+3,x,L+3,L+4)):(E(0,1,k,1.06),E(y,.68,k*.58,.89),a.push(x,L,L+1,x,L+1,L+2))}}const h=new F(0,-.013,0);if(i==="primrose"){for(let f=0;f<13;f++)r(h,f*ts,.089+.083*o(),.022+.054*o(),.036,.025+.013*o(),la,.67+.61*o());for(let f=0;f<6;f++){const p=f*ts,u=Fe(p,.023+.066*o(),.108+.068*o());l(h,u,.00172),c(u,Fe(p,.42+.98*o(),1).normalize(),5,.024,[.986,.841,.323],!0)}}else if(i==="anemone")for(let f=0;f<3;f++){const p=f*ts,u=Fe(p,.044+.057*o(),.14+.087*o()),w=h.clone().lerp(u,.58);l(h,u,.00166);for(let g=0;g<3;g++){const v=p+g*2.0943951,m=w.clone().add(Fe(v,.031,.009));r(w,v,.039,.012,.002,.003,la);for(let b=-1;b<=1;b++)r(m,v+.61*b,b?.039:.052,.012,.008,.01,la,.85+.3*o())}c(u,Fe(p,.34+1.37*o(),1).normalize(),f===1?10:7,.026,f===1?[.196,.29,.88]:[.91,.889,.85])}else if(i==="asphodel"){for(let p=0;p<17;p++){const u=o();r(h,p*ts,.083+.26*u,.54-.407*u+.074*o(),.126,.013,[.053,.111,.047],.65+.51*o())}const f=Fe(.34,.119,.907);l(h,f,.0064);for(let p=0;p<22;p++){const u=p*ts,w=p/22,g=h.clone().lerp(f,.62+.379*w),v=g.clone().add(Fe(u,.067-.055*w,.013+.029*w));if(l(g,v,.0028,[.217,.226,.069]),p<14)c(v,Fe(u,1,-.38+1.49*w).normalize(),6,.023,[.998,.963,.877]);else{const m=v.clone().add(Fe(u,.014*(1-w),.022-.016*w));l(v,m,.0084-.003*w,[.841,.796,.562])}}}else if(i==="sage")for(let f=0;f<4;f++){const p=f*ts,u=Fe(p,.079+.113*o(),.372+.175*o());l(h,u,.0031);for(let w=0;w<6;w++){const g=p+w*1.570796,v=h.clone().lerp(u,.136+.077*w);for(const m of[g,g+Math.PI])r(v,m,.069+.043*o(),.044,.023,.019,[.088,.14,.067],.69+.38*o())}for(let w=0;w<5;w++){const g=h.clone().lerp(u,.609+.097*w);for(let v=0;v<4;v++){const m=p+w*1.57+v*1.570796,b=[.193,.153,.553],x=n(g,[.104,.094,.152]);n(g.clone().add(Fe(m-.42,.015,.013)),b),n(g.clone().add(Fe(m,.015,.022)),[.47,.411,.791]),n(g.clone().add(Fe(m+.42,.015,.013)),b),n(g.clone().add(Fe(m,.025,.004)),[.35,.312,.741]),a.push(x,x+1,x+2,x,x+2,x+3,x,x+3,x+4,x,x+4,x+1)}}}else{for(let u=0;u<22;u++){const w=Fe(u*ts,.35*o(),-.002);r(w,o()*6.283,.048+.064*o(),.004+.028*o(),.008+.017*o(),.011+.016*o(),u%3?[.137,.068,.018]:[.27,.191,.054],.56+.83*o())}const f=Fe(.34,.201,.008),p=Fe(3.27,.113,.016);l(f,p,.0067,[.125,.082,.041]),l(f.clone().lerp(p,.56),Fe(2.42,.145,.041),.004,[.142,.1,.047])}const d=new Ve;return d.setIndex(a),d.setAttribute("position",new me(e,3)),d.setAttribute("color",new me(t,3)),d.computeVertexNormals(),d.computeBoundingBox(),d}class Pf{constructor(e){this.index=e}scans=new WeakMap;rocks=[];grid=new Map;pose=new he;root=new F;tip=new F;local=new F;count=0;clear(){this.count=0,this.grid.clear()}include(e){if(!e.count)return;const{geometry:t}=e;let a=this.scans.get(t);a||this.scans.set(t,a=this.index(t));for(let s=0;s<e.count;s++){e.getMatrixAt(s,this.pose);const o=this.rocks[this.count++]??{profile:a,box:new It,inverse:new he};this.rocks[this.count-1]=o,o.profile=a,o.inverse.copy(this.pose).invert();const{min:n,max:l}=o.box.copy(a.box).applyMatrix4(this.pose).expandByScalar(.68);for(let r=Math.floor(n.x/4);r<=Math.floor(l.x/4);r++)for(let c=Math.floor(n.z/4);c<=Math.floor(l.z/4);c++){const h=65536*c+r;let d=this.grid.get(h);d||this.grid.set(h,d=[]),d.push(o)}}}blocked(e,t,a){const s=this.root.setFromMatrixPosition(e),o=this.grid.get(Math.floor(s.x/4)+65536*Math.floor(s.z/4));if(!o)return!1;const n=this.tip.set(a,t,a*.35).applyMatrix4(e);for(const{box:l,inverse:r,profile:c}of o)if(l.containsPoint(s))for(let h=0;h<3;h++){const d=this.local.lerpVectors(s,n,.5*h).applyMatrix4(r);if(d.y<c.elevation(d.x,d.z,-1/0)+.011)return!0}return!1}prune(e,t,a){const s=e.instanceMatrix.array,o=e.instanceColor?.array;let n=0;for(let l=0;l<e.count;l++)this.blocked(this.pose.fromArray(s,16*l),t,a)||(n!==l&&(s.copyWithin(16*n,16*l,16*l+16),o?.copyWithin(3*n,3*l,3*l+3)),n++);e.count=n}}function Df(i,e,t,a){const s=.47+.223*Math.sin(i*.697+t*.521+.89*Math.sin(t*1.12))+.237*Math.cos(e*.813-t*.72+i*.27)+.137*Math.sin(t*3.17-i*1.99+e*1.27);return J.smoothstep(s,.173,.72)*J.smoothstep(a,.215,.759)*J.smoothstep(e,89,201)*(1-J.smoothstep(e,726,954))}function Lf(){const i=[],e=[],t=[];let a=90531;const s=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296;for(let n=0;n<81;n++){const l=n*2.39996+.41*s(),r=Math.cos(l),c=Math.sin(l),h=s(),d=.067+.174*h+.075*s(),f=.142+.141*s()-.051*h,p=.097+.139*s(),u=.0019+.0033*s(),w=.021+.137*s(),g=1.25*s()-.68,v=n%11===0,m=v?.137:.32+.265*s(),b=v?.157:.174+.168*s(),x=v?.046:.047+.079*s(),M=i.length/3;for(const y of[0,.36,.75,1]){const z=w+d*y*(.21+.79*y),T=r*z+p*y*y,S=c*z+.053*y*y,k=-.087+(f+.087)*y-h*f*.86*y*y*y*y,E=u*(1-.972*y*y),L=.054+1.334*y*y;for(const A of[-E,E])i.push(T-A*(c-y*g*r),k+y*g*A,S+A*(r+y*g*c)),e.push(m*L,b*L,x*L)}for(let y=M;y<M+6;y+=2)t.push(y,y+1,y+2,y+2,y+1,y+3)}const o=new Ve;return o.setIndex(t),o.setAttribute("position",new me(i,3)),o.setAttribute("color",new me(e,3)),o.computeVertexNormals(),o}function Rf(){const i=[],e=[],t=[];let a=18313;const s=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296,o=(h,d,f,p,u=.227,w=.186,g=.061)=>(i.push(h,d,f),e.push(u*p,w*p,g*p),i.length/3-1),n=o(0,-.092,0,.11),l=o(0,.247,0,.4),r=23;for(let h=0;h<r;h++){const d=h*(Math.PI*2/r),f=.211+.046*s(),p=f*Math.cos(d),u=f*Math.sin(d)*.816,w=o(p,.076+.083*s(),u,.21+.29*s());o(p*.661,-.08,u*.661,.09);const g=h===r-1?2:w+2;t.push(n,w+1,g+1,w+1,w,g,w+1,g,g+1,w,l,g)}for(let h=0;h<97;h++){const d=h*2.39996,f=Math.sin(d),p=Math.cos(d),u=.298*Math.sqrt((h+.5)/97)*(.81+s()*.265),w=.119+.129*Math.sqrt(1-h/97)+.061*s(),g=.36+.92*s(),v=o(f*u*.39,-.021,p*u*.39,.118),m=f*u+.023*g,b=p*u*.849;for(let x=0;x<4;x++){const M=d+2.39996*x,y=Math.cos(M),z=Math.sin(M),T=.018+.024*s(),S=x>0||s()<.38,k=S?w-.027-.061*s():w+.023+.026*s(),E=m+y*T,L=b+z*T,A=.008+.024*s(),_=o(E-A*z,k-A,L+A*y,g*.43);o(E+A*z,k-A,L-A*y,g*.76),S?o(E+y*A,k+.009,L+z*A,g*1.63,.218,.195,.071):o(E+y*A,k+.013,L+z*A,g,.795,.657,.389),t.push(v,_,_+1,_,_+2,_+1),S||(o(E-y*A,k+.004,L-z*A,g,.611,.459,.22),t.push(_,_+2,_+3,_+3,_+2,_+1))}}const c=new Ve;return c.setIndex(t),c.setAttribute("position",new me(i,3)),c.setAttribute("color",new me(e,3)),c.computeVertexNormals(),c}const ca=[-1384.2,491.17],ha=[[-1064,1560],[-996,1492],[-992,1484],[-992,1438],[-908,1438],[-914,1426],[-910,1426],[-912,1422],[-910,1422],[-914,1414],[-910,1414],[-912,1410],[-910,1410],[-918,1394],[-914,1392],[-916,1388],[-912,1386],[-930,1350],[-930,1348],[-932,1344],[-932,1342],[-936,1334],[-944,1326],[-952,1310],[-954,1308],[-952,1306],[-950,1302],[-952,1298],[-950,1298],[-942,1282],[-944,1282],[-952,1286],[-958,1286],[-962,1284],[-964,1282],[-974,1262],[-976,1260],[-992,1252],[-998,1246],[-1e3,1242],[-998,1242],[-1e3,1238],[-998,1238],[-1e3,1234],[-1024,1210],[-1028,1208],[-1034,1208],[-1042,1204],[-1058,1188],[-1064,1176],[-1068,1172],[-1072,1164],[-1072,1162],[-1080,1146],[-1088,1142],[-1096,1142],[-1092,1140],[-1096,1140],[-1104,1144],[-1100,1140],[-1104,1142],[-1102,1140],[-1104,1140],[-1102,1138],[-1104,1138],[-1102,1136],[-1104,1136],[-1102,1134],[-1104,1134],[-1100,1130],[-1104,1128],[-1106,1124],[-1106,1118],[-1104,1114],[-1100,1118],[-1100,1116],[-1098,1118],[-1098,1116],[-1096,1118],[-1088,1122],[-1080,1122],[-1084,1120],[-1082,1120],[-1086,1118],[-1088,1116],[-1086,1116],[-1088,1114],[-1086,1114],[-1088,1112],[-1086,1112],[-1088,1110],[-1086,1110],[-1088,1108],[-1086,1108],[-1088,1106],[-1086,1106],[-1088,1104],[-1086,1104],[-1088,1102],[-1086,1102],[-1088,1100],[-1086,1100],[-1088,1098],[-1082,1098],[-1078,1096],[-1082,1094],[-1088,1088],[-1086,1088],[-1088,1084],[-1084,1082],[-1086,1078],[-1082,1074],[-1078,1076],[-1076,1078],[-1076,1076],[-1074,1078],[-1074,1076],[-1070,1078],[-1066,1074],[-1062,1072],[-1064,1072],[-1062,1068],[-1062,1046],[-1064,1042],[-1064,1038],[-1068,1030],[-1088,1010],[-1092,1008],[-1094,1008],[-1098,1006],[-1106,998],[-1110,996],[-1112,994],[-1114,990],[-1120,984],[-1128,980],[-1136,964],[-1140,962],[-1142,962],[-1146,964],[-1152,970],[-1160,974],[-1170,974],[-1166,972],[-1170,972],[-1166,970],[-1168,970],[-1164,968],[-1176,968],[-1172,966],[-1174,966],[-1170,964],[-1190,964],[-1198,960],[-1196,960],[-1200,958],[-1208,950],[-1212,942],[-1200,948],[-1196,948],[-1200,944],[-1198,944],[-1208,934],[-1204,936],[-1206,934],[-1208,930],[-1206,932],[-1208,928],[-1204,932],[-1206,928],[-1204,930],[-1206,926],[-1200,932],[-1188,938],[-1184,938],[-1188,934],[-1190,930],[-1184,930],[-1180,928],[-1182,926],[-1178,924],[-1176,924],[-1172,922],[-1168,922],[-1172,920],[-1170,920],[-1174,918],[-1168,918],[-1164,916],[-1158,910],[-1162,902],[-1164,902],[-1168,900],[-1174,900],[-1178,898],[-1180,898],[-1180,896],[-1184,898],[-1184,896],[-1182,892],[-1184,892],[-1182,890],[-1184,890],[-1182,888],[-1186,886],[-1190,878],[-1188,874],[-1188,868],[-1186,870],[-1186,868],[-1184,870],[-1184,868],[-1182,870],[-1182,868],[-1180,870],[-1180,868],[-1178,870],[-1178,862],[-1176,866],[-1176,862],[-1174,866],[-1174,862],[-1170,870],[-1166,872],[-1162,870],[-1166,868],[-1166,864],[-1168,860],[-1162,860],[-1164,856],[-1160,858],[-1156,856],[-1158,854],[-1158,852],[-1156,848],[-1158,844],[-1158,842],[-1156,844],[-1156,842],[-1152,846],[-1154,842],[-1152,844],[-1154,840],[-1152,842],[-1144,838],[-1142,836],[-1136,824],[-1144,828],[-1148,826],[-1146,822],[-1150,818],[-1162,812],[-1166,804],[-1166,792],[-1172,780],[-1170,782],[-1174,774],[-1176,772],[-1180,776],[-1178,772],[-1182,776],[-1180,772],[-1184,776],[-1182,772],[-1184,774],[-1192,778],[-1194,776],[-1190,774],[-1188,772],[-1192,774],[-1194,772],[-1190,770],[-1188,766],[-1192,768],[-1194,766],[-1190,764],[-1194,762],[-1198,758],[-1196,756],[-1196,750],[-1194,746],[-1192,744],[-1190,740],[-1190,728],[-1194,720],[-1194,714],[-1198,706],[-1200,704],[-1204,696],[-1204,686],[-1208,678],[-1208,680],[-1210,678],[-1210,680],[-1212,678],[-1216,676],[-1212,684],[-1216,680],[-1214,684],[-1218,680],[-1216,684],[-1220,680],[-1218,684],[-1222,680],[-1226,678],[-1228,678],[-1226,680],[-1228,680],[-1226,682],[-1224,686],[-1224,690],[-1226,688],[-1226,690],[-1230,686],[-1234,684],[-1238,684],[-1242,682],[-1242,684],[-1246,682],[-1252,676],[-1256,668],[-1256,660],[-1258,664],[-1260,660],[-1264,668],[-1264,676],[-1266,672],[-1266,676],[-1268,672],[-1268,676],[-1272,678],[-1278,678],[-1274,676],[-1276,676],[-1274,674],[-1276,674],[-1274,672],[-1272,668],[-1272,666],[-1274,668],[-1274,660],[-1278,652],[-1278,650],[-1284,638],[-1284,640],[-1294,620],[-1300,614],[-1298,618],[-1302,614],[-1304,610],[-1304,606],[-1306,602],[-1306,604],[-1308,600],[-1308,602],[-1310,598],[-1314,596],[-1314,602],[-1312,606],[-1320,602],[-1322,600],[-1320,604],[-1326,598],[-1330,590],[-1334,586],[-1338,584],[-1342,584],[-1346,582],[-1348,578],[-1350,576],[-1362,570],[-1358,568],[-1362,566],[-1360,562],[-1364,564],[-1360,556],[-1364,558],[-1362,556],[-1366,558],[-1364,556],[-1368,558],[-1364,554],[-1368,556],[-1370,554],[-1368,554],[-1364,550],[-1360,548],[-1344,532],[-1348,534],[-1346,532],[-1350,534],[-1348,532],[-1352,534],[-1350,532],[-1366,540],[-1364,538],[-1368,540],[-1366,538],[-1370,540],[-1368,538],[-1372,540],[-1368,536],[-1372,538],[-1370,536],[-1374,538],[-1372,536],[-1376,538],[-1374,536],[-1378,538],[-1376,536],[-1384,540],[-1392,540],[-1388,538],[-1390,538],[-1386,536],[-1388,536],[-1392,534],[-1388,532],[-1386,528],[-1386,526],[-1372,498]],bo=new Map;for(let i=1;i<ha.length;i++){const[e,t]=ha[i-1],[a,s]=ha[i],o=a-e,n=s-t,l={x:e,z:t,dx:o,dz:n,inv:1/(o*o+n*n)};for(let r=Math.floor((Math.min(e,a)-6)/16);r<=Math.floor((Math.max(e,a)+6)/16);r++)for(let c=Math.floor((Math.min(t,s)-6)/16);c<=Math.floor((Math.max(t,s)+6)/16);c++){const h=r+65536*c;bo.has(h)||bo.set(h,[]),bo.get(h).push(l)}}function _f(i,e,t){if(i>-850||i<-1550||e<420||e>1610)return!1;if(Math.abs(i-ca[0])<3&&Math.hypot(i-ca[0],e-ca[1])<.61+t)return!0;const a=bo.get(Math.floor(i/16)+65536*Math.floor(e/16));if(!a)return!1;const s=.69+t;for(const o of a){const n=i-o.x,l=e-o.z,r=Math.max(0,Math.min(1,(n*o.dx+l*o.dz)*o.inv));if((n-r*o.dx)**2+(l-r*o.dz)**2<s*s)return!0}return!1}function Cf(){const i=[],e=[],t=[],a=(o,n,l,r,c,h)=>(i.push(o,n,l),e.push(r,c,h),i.length/3-1);for(let o=0;o<5;o++){const n=o*2.4,l=Math.cos(n),r=Math.sin(n),c=l*.14,h=r*.14,d=.31+.14*Math.sin(3.87*o),f=a(c*.55,-.02,h*.55,.021,.033,.006);a(c*.55+r*.008,-.02,h*.55-l*.008,.053,.092,.017),a(c+r*.004,d,h-l*.004,.17,.25,.035),a(c,d,h,.14,.23,.023),t.push(f,f+1,f+2,f,f+2,f+3);for(const u of[-1,1]){const w=u*r,g=-u*l,v=a(c*.61,d*.15,h*.61,.031,.094,.019);a(c+w*.061+l*.037,d*.38,h+g*.061+r*.037,.091,.21,.045),a(c+w*.134,d*.54,h+g*.134,.185,.32,.074),a(c+w*.061-l*.037,d*.38,h+g*.061-r*.037,.118,.25,.048),t.push(v,v+1,v+2,v,v+2,v+3)}const p=a(c,d,h,.91,.44,.035);for(let u=0;u<5;u++){const w=u*1.256637+n,g=(m,b)=>a(c+Math.cos(m)*b,d+.011+.006*Math.cos(m-n),h+Math.sin(m)*b,.94,.91,.82),v=g(w-.41,.026);g(w,.033),g(w+.41,.026),t.push(p,v,v+1,p,v+1,v+2)}}const s=new Ve;return s.setIndex(t),s.setAttribute("position",new me(i,3)),s.setAttribute("color",new me(e,3)),s.computeVertexNormals(),s}function jf(){const i=[],e=[],t=[];for(let s=0;s<19;s++){const o=s*2.39996,n=Math.cos(o),l=Math.sin(o),r=s%6===0,c=r?.11+.057*n:.18+.22*(1+Math.sin(s*3.17+.3)),h=(r?1.04:.78)+.15*Math.cos(s*13.8),d=r?.007:.012+.007*l,f=r||s%3===1,p=i.length/3;for(let u=0;u<5;u++){const w=u*.25,g=.108+c*w*w,v=.24+.76*w,m=-.106+w*(h+.106)-(r?0:c*.78*w**3),b=d*(r?u===4?.49:1:1-.96*w*w);for(const x of[-1,1])i.push(n*g-l*b*x,m,l*g+n*b*x),e.push(v*(f?.58:.23),v*(f?.365:.322),v*(f?.119:.072));if(u){const x=p+u*2;t.push(x-2,x-1,x,x,x-1,x+1)}}if(r){const u=(.108+c)*n,w=(.108+c)*l;for(let g=0;g<2;g++){const v=i.length/3,m=g?n:l,b=g?l:-n;i.push(u,h-.041,w,u+.019*m,h+.031,w+.019*b,u+.034*n,h+.176,w+.034*l,u-.019*m,h+.041,w-.019*b),e.push(.17,.082,.032,.39,.21,.083,.76,.53,.26,.46,.31,.088),t.push(v,v+1,v+2,v,v+2,v+3)}}}const a=new Ve;return a.setIndex(t),a.setAttribute("position",new me(i,3)),a.setAttribute("color",new me(e,3)),a.computeVertexNormals(),a}function Ff(){const i=[],e=[],t=[];let a=97432;const s=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296;for(let n=0;n<62;n++){const l=2.399963*n+.4*s(),r=Math.cos(l),c=Math.sin(l),h=s(),d=n%14===0,f=d?.42+.18*s():.15+.193*s()+.067*(1-h),p=d?.046+.041*s():.058+.23*h+.058*s(),u=d?.004:.005+s()*.008,w=.036*s(),g=s()*1.2-.6,v=!d&&s()>.71,m=.49+s()*.73,b=v?[.185,.225,.057]:[.424+.18*h,.315,.094+.054*h];for(let x=0;x<=4;x++){const M=.25*x,y=u*(1-(d?.33:.973)*M*M),z=w+p*M*(.35+.65*M),T=-.049+(f+.049)*M-(d?0:h*f*.76*M*M*M),S=(.129+1.18*M)*m,k=z*r+.024*M*M,E=z*c,L=i.length/3;for(const A of[-1,1])i.push(k-A*y*(c-g*r*M),T+A*y*g*M,E+A*y*(r+g*c*M)),e.push(S*b[0],S*b[1],S*b[2]);if(x&&t.push(L-2,L-1,L,L,L-1,L+1),d&&x===4)for(let A=0;A<7;A++){const _=A*2.39996,R=Math.cos(_),C=Math.sin(_),G=i.length/3,K=f-.029+.0039*A;i.push(k,K,E,k+.009*R-.004*C,K+.019,E+.009*C+.004*R,k+.021*R,K+.059,E+.021*C,k+.009*R+.004*C,K+.019,E+.009*C-.004*R),e.push(.168,.112,.035,.48,.34,.109,.76,.58,.23,.33,.22,.061),t.push(G,G+1,G+2,G,G+2,G+3)}}}const o=new Ve;return o.setIndex(t),o.setAttribute("position",new me(i,3)),o.setAttribute("color",new me(e,3)),o.computeVertexNormals(),o}function Nf(){const i=[],e=[],t=[];let a=673;const s=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296;for(let n=0;n<79;n++){const l=2.399963*n,r=.227*Math.sqrt((n+s())/79),c=r*Math.cos(l),h=r*Math.sin(l),d=6.283185*s(),f=.034+.057*s(),p=.0014+.0027*s(),u=s()<.68?.58:.17,w=.012+.037*s(),g=.011*s(),v=s()>.889,m=i.length/3,b=.82+.37*s(),x=Math.cos(d),M=Math.sin(d);for(let y=0;y<3;y++){const z=y*.5,T=w*z*z,S=b*(y===0?.21:y===1?.75:1.42);for(const k of[-1,1]){const E=p*k*(y===2?u:1-.25*z);i.push(c+T*x-E*M+g*z,f*z-.006,h+T*M+E*x),e.push(S*(v?.297:.132),S*(v?.251:.22),S*(v?.08:.039))}}t.push(m,m+1,m+2,m+2,m+1,m+3,m+2,m+3,m+4,m+4,m+3,m+5)}const o=new Ve;return o.setIndex(t),o.setAttribute("position",new me(i,3)),o.setAttribute("color",new me(e,3)),o.computeVertexNormals(),o}function Of(){const i=[],e=[],t=[];let a=877;const s=()=>((a=Math.imul(a,1664525)+1013904223|0)>>>0)/4294967296;for(let n=0;n<11;n++){const l=n*2.39996323,r=.391*Math.sqrt((n+s())/11),c=r*Math.cos(l),h=r*Math.sin(l),d=.46+.64*s(),f=s();for(let p=0;p<6;p++){const u=p*2.4+l+.47*s(),w=Math.cos(u),g=Math.sin(u),v=p===0&&n%4===0,m=v||f>.83||s()>.848,b=.084*s(),x=v?.11+.053*s():.075+.213*s(),M=d*(v?1.04:.346+.429*s()),y=v?.034:.114+.47*s(),z=v?.0027:.0025+.0045*s(),T=1.84*(s()-.5),S=m?[.437,.339,.142]:[.129+.048*f,.232+.046*f,.037+.026*f],k=.57+.78*s();for(let E=0;E<=4;E++){const L=E/4,A=b+x*(.214*L+.786*L*L),_=Math.sin(u+T*L),R=Math.cos(u+T*L),C=-.058*(1-L)+M*L*(1-y*L*L),G=z*(1-(v?.56:.967)*L*L),K=k*(.094+1.23*L*(1.39-.47*L)),X=c+w*A,V=h+g*A,te=i.length/3;for(const be of[-1,1])i.push(X-be*G*_,C,V+be*G*R),e.push(K*S[0],K*S[1],K*S[2]);if(E&&t.push(te-2,te-1,te,te,te-1,te+1),v&&E===4)for(let be=0;be<6;be++){const le=i.length/3,je=be*.0125,at=be%2?1:-1,Re=X+je*w*.243,Be=V+je*g*.243,N=at*(.015-.0012*be);i.push(Re,C+je,Be,Re+w*.008-g*N*.64,C+je+.016,Be+g*.008+w*N*.64,Re+w*.005-g*N,C+je+.034,Be+g*.005+w*N,Re-w*.006-g*N*.64,C+je+.015,Be-g*.006+w*N*.64),e.push(.26,.177,.054,.51,.363,.16,.71,.582,.31,.566,.403,.141),t.push(le,le+1,le+2,le,le+2,le+3)}}}}const o=new Ve;return o.setIndex(t),o.setAttribute("position",new me(i,3)),o.setAttribute("color",new me(e,3)),o.computeVertexNormals(),o}class da{layers=[];blocks=new Map;water=[];yards=new Map;constructor(e=[]){for(const{position:[t,,a],yaw:s}of e){const o={x:t,z:a,c:Math.cos(s),s:Math.sin(s)};for(let n=Math.floor((t-26)/64);n<=Math.floor((t+26)/64);n++)for(let l=Math.floor((a-26)/64);l<=Math.floor((a+26)/64);l++){const r=n+65536*l,c=this.yards.get(r)??[];c.push(o),this.yards.set(r,c)}}}occupied(e,t,a,s){if(_f(e,t,s)||e>=-425-s&&e<=-257+s&&Math.abs(t)<=31+s&&a>146-s)return!0;const o=this.yards.get(Math.floor(e/64)+65536*Math.floor(t/64));if(o)for(const n of o){const l=e-n.x,r=t-n.z;if(Math.abs(l*n.c-r*n.s)<14.08+s&&Math.abs(l*n.s+r*n.c)<13.14+s)return!0}for(const n of this.water)if(n.elevation(e,t,-1/0)>a-.018)return!0;return!1}nearby(e,t){return this.layers.some(a=>a.nearby(e,t))}add(e,t="MT_terrain"){e.updateWorldMatrix(!0,!0),e.traverse(a=>{if(!(a instanceof Pe)||(t==="MT_terrain"&&a.material.name==="MT_rill"&&this.water.push(new Fa(a.geometry,a.matrixWorld)),a.material.name!==t))return;const s=new Fa(a.geometry,a.matrixWorld),{min:o,max:n}=s.box;this.layers.push(s);for(let l=Math.floor(o.x/256);l<=Math.floor(n.x/256);l++)for(let r=Math.floor(o.z/256);r<=Math.floor(n.z/256);r++){const c=l+65536*r;let h=this.blocks.get(c);h||this.blocks.set(c,h=[]),h.push(s)}})}elevation(e,t,a){let s=-1/0;const o=this.blocks.get(Math.floor(e/256)+65536*Math.floor(t/256));if(o)for(let n=0;n<o.length;n++)s=o[n].elevation(e,t,s,a);return s}}class Fa{starts;ids;bounds;xMin;zMin;columns;group;triangles;cell;box;constructor(e,t,a=1){const s=e.getAttribute("position"),o=e.index,n=(o?.count??s.count)/3,l=new F,r=l.clone(),c=l.clone();e.boundingBox||e.computeBoundingBox(),this.box=e.boundingBox.clone().applyMatrix4(t);const h=this.box.getSize(l),d=Math.sqrt(13*h.x*h.z/Math.max(1,n));this.cell=h.x>16e3?128:h.z>16e3?42:J.clamp(d,a,16),this.xMin=Math.floor(this.box.min.x/this.cell),this.zMin=Math.floor(this.box.min.z/this.cell);const f=n?Math.floor(this.box.max.x/this.cell)-this.xMin+1:0,p=n?Math.floor(this.box.max.z/this.cell)-this.zMin+1:0,u=this.group=Math.max(1,Math.ceil(Math.sqrt(f*p/Math.max(1,2*n)))),w=this.columns=Math.ceil(f/u),g=this.starts=new Uint32Array(w*Math.ceil(p/u)+1),v=Math.max(f,p)<=65536?Uint16Array:Uint32Array,m=new v(n*4);u>1&&(this.bounds=m);const b=(z,T)=>z.fromBufferAttribute(s,o?o.getX(T):T).applyMatrix4(t),x=this.triangles=new Float32Array(n*10);for(let z=0;z<n;z++){b(l,z*3),b(r,z*3+1),b(c,z*3+2);const T=Math.max(0,Math.floor(Math.min(l.x,r.x,c.x)/this.cell)-this.xMin),S=Math.min(f-1,Math.floor(Math.max(l.x,r.x,c.x)/this.cell)-this.xMin),k=Math.max(0,Math.floor(Math.min(l.z,r.z,c.z)/this.cell)-this.zMin),E=Math.min(p-1,Math.floor(Math.max(l.z,r.z,c.z)/this.cell)-this.zMin);if(T>S||k>E)continue;r.sub(l),c.sub(l);const L=r.x*c.z-c.x*r.z;if(Math.abs(L)<1e-6)continue;const A=z*10;l.toArray(x,A),r.toArray(x,A+3),c.toArray(x,A+6),x[A+9]=1/L;const _=4*z;m[_]=T,m[_+1]=S,m[_+2]=k,m[_+3]=E;for(let R=Math.floor(k/u);R<=Math.floor(E/u);R++)for(let C=Math.floor(T/u);C<=Math.floor(S/u);C++)g[R*w+C]++}let M=0;for(let z=0;z<g.length;z++)M+=g[z],g[z]=M;const y=this.ids=n<=65536?new Uint16Array(M):new Uint32Array(M);for(let z=n-1;z>=0;z--){if(x[z*10+9]===0)continue;const T=4*z,S=Math.floor(m[T]/u),k=Math.floor(m[T+1]/u),E=Math.floor(m[T+2]/u),L=Math.floor(m[T+3]/u);for(let A=E;A<=L;A++)for(let _=S;_<=k;_++)y[--g[A*w+_]]=z}}nearby(e,t){return this.box.distanceToPoint(e)<t}elevation(e,t,a,s){const o=this.box;if(e<o.min.x||e>o.max.x||t<o.min.z||t>o.max.z)return a;const n=Math.floor(e/this.cell)-this.xMin,l=Math.floor(t/this.cell)-this.zMin,r=Math.floor(l/this.group)*this.columns+Math.floor(n/this.group),c=this.triangles,h=this.bounds,d=this.starts[r+1];for(let f=this.starts[r];f<d;f++){const p=this.ids[f];if(h){const M=p*4;if(n<h[M]||n>h[M+1]||l<h[M+2]||l>h[M+3])continue}const u=p*10,w=e-c[u],g=t-c[u+2],v=c[u+9],m=(w*c[u+8]-g*c[u+6])*v;if(m<-2e-5||m>1.00002)continue;const b=(g*c[u+3]-w*c[u+5])*v;if(b<-2e-5||m+b>1.00002)continue;const x=c[u+1]+m*c[u+4]+b*c[u+7];x<=a||(a=x,s?.set((c[u+5]*c[u+7]-c[u+4]*c[u+8])*v,1,(c[u+6]*c[u+4]-c[u+3]*c[u+7])*v).normalize())}return a}}function fa(i=!1){const e=new Ve,t=[],a=[],s=[],o=[];let n=734;const l=()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296,r=i?8:3;for(let c=0;c<r;c++){const h=c*2.3999,d=Math.cos(h),f=Math.sin(h),p=i?.54:.62,u=i?.32:.116,w=t.length/3,g=.73+l()*.36;for(const v of[0,1])for(const m of[-1,1]){const b=v===0?.06:u;t.push(d*p*m+f*b,v===0?-.12:i?.75+l()*.48:.37+l()*.25,f*p*m-d*b),a.push((i?0:.5)+(m>0?.493:.007),i?v?.49:.008:v?.234:.009);const x=(v===0?.21:1.32)*g;s.push(x*(i?.69:1.14),x,x*(i?.71:.87))}o.push(w,w+1,w+2,w+2,w+1,w+3)}return e.setAttribute("position",new me(t,3)),a.length&&e.setAttribute("uv",new me(a,2)),e.setAttribute("color",new me(s,3)),e.setIndex(o),e.computeVertexNormals(),e}function If(){const i=new wl(1,0),e=i.getAttribute("position"),t=[];for(let a=0;a<e.count;a++){const s=e.getX(a),o=e.getY(a),n=e.getZ(a),l=.95+.22*Math.sin(32*s+2.17*o+4.15*n);e.setXYZ(a,s*l+.27*o,o*(.52+.12*n),n*l*.73);const r=.67+Math.max(0,o)*.53;t.push(r,r,r)}return i.setAttribute("color",new me(t,3)),i.computeVertexNormals(),i}class et{constructor(e,t,a,s=!1){this.limit=a,this.shared=s,this.mesh=new Le(e,t,a),this.mesh.name="Pelennor · "+t.name,this.mesh.instanceMatrix.setUsage(mt),this.mesh.setColorAt(0,this.color),this.mesh.instanceColor.setUsage(mt),this.mesh.frustumCulled=!1,this.mesh.receiveShadow=!0,this.mesh.layers.enable(2),(t.name==="MT_tufts"||t.name==="MT_bushes")&&this.mesh.layers.enable(4),["MT_shingle","MT_blades","MT_moss","MT_boulder"].includes(t.name)&&this.mesh.layers.enable(1),this.mesh.count=0}mesh;color=new Ge;transform=new he;up=new F(0,1,0);scale=new F;spin=new Yt;align=new Yt;add(e,t,a,s,o,n,l,r){const c=this.mesh;if(c.count>=this.limit)return;const h=c.count*16,d=c.instanceMatrix.array,f=s*Math.sin(n),p=s*Math.cos(n);d[h+1]=d[h+4]=d[h+6]=d[h+9]=0,d[h]=p,d[h+2]=f,d[h+5]=o,d[h+8]=-f,d[h+10]=p,d[h+12]=e,d[h+13]=t,d[h+14]=a,d[h+15]=1,this.color.setRGB(r*(.74+l*.51),r*(1.03-l*.12),r*(1.055-l*.26)),c.setColorAt(c.count++,this.color)}stone(e,t,a,s,o,n,l,r){const c=this.mesh;c.count>=this.limit||(this.spin.setFromAxisAngle(this.up,n),this.align.setFromUnitVectors(this.up,l).multiply(this.spin),this.transform.makeRotationFromQuaternion(this.align).scale(this.scale.set(s,o,s)).setPosition(e,t,a),c.setMatrixAt(c.count,this.transform),c.setColorAt(c.count++,this.color.setRGB(r,r,r)))}upload(){const e=this.mesh;e.visible=e.count>0;for(const t of[e.instanceMatrix,e.instanceColor])t.clearUpdateRanges(),t.addUpdateRange(0,e.count*t.itemSize),t.needsUpdate=!0}dispose(){this.shared||this.mesh.geometry.dispose(),this.mesh.dispose()}}class Hf{group=new Ft;ground;woodland=0;lawns=new da;paving=new da;flowers;herbs;sedges;alpine;fescue;cushion;sward;turf;eye=new bf;pasture;woods;road;talus;lastGarden=!1;firstMeadow=!0;firstPatch=!0;bands;stones=[];contact=new Pf(e=>new Fa(e,new he,.046));cliffs=[];normal=new F;lastX=1/0;lastZ=1/0;lod;constructor(e,t,a,s,o,n){this.ground=new da(o),this.woods=new zf(e,t.texture("ithilien"),this.ground,n),this.bands=[new et(fa(!1),t.get("tufts"),21600),new et(Of(),t.get("blades"),5200),new et(fa(!0),t.get("bushes"),1800),new et(If(),t.get("shingle"),8100)],this.sward=new et(Nf(),t.get("blades"),2120),this.sward.mesh.name="Court of the Fountain · short grass",this.sedges=new et(jf(),t.get("herbs"),560),this.sedges.mesh.name="Anduin · sedge",this.alpine=new et(Ff(),t.get("herbs"),536),this.alpine.mesh.name="Mindolluin · fell grass",this.alpine.mesh.layers.enable(1),this.fescue=new et(Lf(),t.get("fescue"),6144),this.fescue.mesh.name="Mindolluin · fescue",this.fescue.mesh.layers.enable(1),this.cushion=new et(Rf(),t.get("fescue"),712),this.cushion.mesh.name="Mindolluin · rock garden",this.cushion.mesh.layers.enable(1),this.group.add(this.fescue.mesh,this.cushion.mesh),this.eye.add(this.cushion.mesh),this.eye.add(this.fescue.mesh),this.flowers=Object.fromEntries(ws.map(l=>{const r=new et(Ef(l),t.get("herbs"),l==="sage"||l==="asphodel"?420:850);return r.mesh.name="Ithilien · "+l,l!=="litter"&&r.mesh.layers.enable(1),this.group.add(r.mesh),this.eye.add(r.mesh),[l,r]})),this.herbs=new et(Cf(),t.get("herbs"),820),this.turf=new et(fa(!1),t.get("pasture"),46080),this.pasture=new wf(this.ground,this.turf),this.talus=new gf(this.ground,t.get("mountain")),e.add(this.talus.mesh),this.road=new v0(this.ground,t.get("terrain")),this.group.add(this.turf.mesh,this.road.group),this.group.add(this.herbs.mesh,this.sedges.mesh,this.alpine.mesh,this.sward.mesh),s&&this.lawns.add(s,"MT_garden");for(const l of a){this.ground.add(l),this.paving.add(l,"MT_paving");for(const r of l.children)r.name==="Exposed_strata_of_Mindolluin"&&this.cliffs.push(r)}for(const l of this.bands)this.group.add(l.mesh);for(const l of[this.bands[1],this.herbs,this.sward,this.alpine,this.sedges])this.eye.add(l.mesh);e.add(this.group),this.group.visible=!1}refine(e){if(!(this.bands.length>4)){this.woods.refine(e);for(const[t,a]of[["fern",512],["hedge",480],["grass",1370]]){const s=e.getObjectByName(t);if(!(s instanceof Pe))throw Error("Missing woodland mesh "+t);const o=new et(s.geometry,s.material,a,!0);this.bands.push(o),this.group.add(o.mesh),this.eye.add(o.mesh)}for(const t of["moss_0","moss_2","moss_3","boulder_0"]){const a=e.getObjectByName(t);if(!(a instanceof Pe))throw Error("Missing stone "+t);const s=new et(a.geometry,a.material,224,!0);this.stones.push(s),this.group.add(s.mesh),this.eye.add(s.mesh)}this.lod=void 0}}update(e,t){const a=e.position;if(this.cliffs.length&&(Dr(a)||a.x<-349&&a.x>-2600&&a.z>-1980&&a.z<1380&&a.y<1660)){for(const x of this.cliffs)this.ground.add(x,"MT_rock");this.cliffs.length=0}this.talus.update(a,t),this.woods.update(a,t);const s=Math.round(a.x/4)*4,o=Math.round(a.z/4)*4,n=Math.hypot(s,o)<303,l=n?-1/0:this.ground.elevation(a.x,a.z),r=a.y-l,c=this.lawns.nearby(a,38),h=c||!n&&r<49&&r>-3&&l<1460;this.group.visible=h;const d=h&&t!=="low"&&!c?this.woods.shade(a.x,a.z):-1;if(this.woodland=d>0?J.smoothstep(d,0,.12)*(.54+.46*d)*(1-J.smoothstep(r,5,24)):0,h?(this.pasture.update(a,t,!c),this.road.update(a,t)):r>=49&&r<137&&l<1460&&(this.road.update(a,t,!0),this.firstMeadow&&r<73?(this.pasture.update(a,t,!0),this.firstMeadow=!1):this.pasture.prepare(a,t)),h)c||(this.firstMeadow=this.firstPatch=!1);else{if(!this.firstPatch||r<73||r>=88||l>=1460)return;this.firstPatch=!1}if(this.lastX===s&&this.lastZ===o&&t===this.lod&&this.lastGarden===c){this.eye.update(e,!1);return}this.lastX=h?s:1/0,this.lastZ=o,this.lod=t;const[f,p,u,w,g,v,m]=this.bands;for(const x of ws)this.flowers[x].mesh.count=0;for(const x of this.bands)x.mesh.count=0;for(const x of this.stones)x.mesh.count=0;this.herbs.mesh.count=0,this.sedges.mesh.count=0,this.alpine.mesh.count=0,this.fescue.mesh.count=0,this.cushion.mesh.count=0,this.sward.mesh.count=0,this.lastGarden=c,c||this.road.gravel(s,o,w.add.bind(w));const b=t==="low"?.36:t==="high"?1:.75;for(let x=-16;x<=16;x++)for(let M=-16;M<=16;M++){const y=M*M+x*x;if(y>(c?112:256))continue;const z=s+M*4,T=o+x*4,S=c?void 0:kh(z,T),k=c?-1:this.woods.shade(z,T);let E=Math.imul(z+19,1369471139)^Math.imul(T-23,890282831);const L=()=>((E=Math.imul(E,1664525)+1013904223|0)>>>0)/4294967296,A=Math.ceil(b*(y<16?127:y<56?50:15));for(let _=0;_<A;_++){const R=z+4*L()-2,C=T+4*L()-2,G=L(),K=L(),X=L(),V=L(),te=K*6.283185;if(c){const H=this.lawns.elevation(R,C);if(!Number.isFinite(H))continue;const Z=H>170&&H<181,fe=.5+.32*Math.sin(R*1.01+C*.77)+.18*Math.cos(C*1.68-R*.64);if(H>210){if(y>=16||Math.hypot((R-38.5)/11.42,C/8.39)>.976||Math.hypot(R-42,C)<3.35||Math.hypot(R-36,C)<.82)continue;const W=.78+.34*V;this.sward.add(R,H-.001,C,W,.55+.63*fe+.27*G,te,X*.37,.73+.32*K+.18*fe);continue}const De=(.083+.14*fe+.13*G)*(Z?1.35:.65);if(_<36&&f.add(R,H-.002,C,.31+V*.27,De,te,X*.47,.46+fe*.43),y<12&&_>20&&p.add(R,H-.006,C,.5,De*.98,te,V*.53,.79+X*.38),!Z)continue;if(t!=="low"&&y<54&&_<38&&fe>.42&&G<.53){const ue=.42+.63*V;this.herbs.add(R,H,C,ue,ue,te,X*.59,.68+K*.45)}g&&G<.109&&_<22&&y<51&&g.add(R,H-.03,C,.35+V*.28,.33+X*.31,te,.17,.82),v&&G>.953&&_<12&&y<58&&fe>.56&&v.add(R,H-.02,C,.38+K*.4,.39+X*.62,te,V*.4,.72);continue}const be=R*R+C*C;if(be<319*319||R>298&&R<371&&Math.abs(C)<29||Math.abs(R-1099)<23&&Math.abs(C+18)<17)continue;const le=R>316&&R<22700?Math.abs(C-to(R)):1e4,je=R-sn(C);if(t!=="low"&&le<7.01&&R>370&&y<63){const H=.53+.27*Math.sin(R*1.436-C*.967)+.2*Math.cos(.581*R+.933*C),Z=Math.abs(le-6.46),fe=1-J.smoothstep(Z,.07,.53);if(G<.018+.64*fe*(.2+.8*H)&&le<6.56){const De=this.paving.elevation(R,C,this.normal);if(Number.isFinite(De)&&this.normal.y>.84){const ue=(.008+.033*V*V)*(.61+fe*.64);w.stone(R,De-.002,C,ue,ue*(.54+.62*X),te,this.normal,.86+1.23*K)}}}if(le<7.153||Math.abs(je)<5.5||Math.abs(C-za(R))<4.9)continue;const at=C>26&&C<Yi&&je>5&&je<5.1+Ta;if(at&&(_>10||Math.abs(Math.abs(je-5-.5*Ta)-1.59)<.87))continue;const Re=R>375&&R<1520?Math.abs(Ts(R,C)):200,Be=S&&Math.abs(C-Oo(S,R))<S.width+5.2,N=Be||Math.abs(R-lt(C))<348*Qt(C),O=this.normal,I=this.ground.elevation(R,C,O)+(Re<2.61&&t!=="low"?ir(R,Ts(R,C)):0);if(!Number.isFinite(I)||I<-4.81||I>1510||this.ground.occupied(R,C,I,.55))continue;const q=Be&&S?I<Zi(S,R)+.192:N&&I<-3.51,Q=Math.abs(je)<7.8||at||le<9.7||Math.abs(C-za(R))<7,$=le<7.69+V*1.41,ee=Re<1.12+G*.95||$,re=k>=0&&I>-.3&&I<720&&O.y>=.835&&!N&&!Q&&!ee,ae=!re&&I>58||O.y<.835;let se=1;if(re){const H=.5+.233*Math.sin(R*.32+.268*C)+.187*Math.sin(C*.63-R*.251)+.08*Math.sin(C*1.73+.97*R),Z=.5+.267*Math.sin(R*.29-.654*C)+.172*Math.cos(C*.37+.81*R)+.061*Math.sin(C*2.08-R*1.54),fe=.5+.242*Math.sin(R*1.43+.921*C)+.161*Math.cos(C*1.67-.79*R)+.097*Math.sin(R*3.48-C*.683),De=1-k;if(se=.28+.38*Z+.39*H+.108*De,_<4&&y<63&&this.stones.length&&H>.62&&G<(H-.607)*1.44){const ue=(.184+1.91*V*V)*(.38+H*.7);this.stones[Math.floor(X*3)].stone(R,I-.067*ue,C,ue,(.39+.72*K)*ue,te,O,1.08+V*.72)}if(t!=="low"&&y<57&&_<34){const ue=.68+.69*V,W=fe+.18*De-.08*H;let B;if(G<.089+.18*k&&K>.45&&y<20?B=this.flowers.litter:W>.61&&X<.31&&Z>.36?B=Z+.16*k>.725?this.flowers.primrose:this.flowers.anemone:W>.49&&X>.771&&K<.76&&Z+De*.34>.84&&(B=H>.5?this.flowers.sage:this.flowers.asphodel),B){const ie=B===this.flowers.litter,Me=ie?.67+V*.95:.65+.54*K+.26*Z;B.stone(R,I+(ie?.001:-.002),C,ue,ue*(.85+.36*X),te,O,Me)}}if(_<7&&y<87&&H+.19*k>.664&&G<.138+.22*k){const ue=(.6+1.94*V)*(.63+.67*H);(t!=="low"&&v&&y<56?v:u).add(R,I-.064,C,ue,ue*(.58+.74*X),te,.08+.42*K,.49+.41*Z)}if(_<24&&y<54&&t!=="low"&&g&&X<.1&&Z+.24*k>.53){const ue=.52+1.38*V;g.stone(R,I-.02,C,ue,ue*(.72+.57*G),te,O,.63+.43*K)}}if(q&&!Be&&y<55&&_<18&&!Q&&t!=="low"&&.57*Math.cos(.71*R+.46*C)+.29*Math.cos(.53*R-.4*C)+.19*Math.sin(R*2.83-C*1.03)>.29&&G<.64&&I<-3.94){const Z=.63+.59*X;this.sedges.add(R,I-.013,C,Z,Z*(.49+.95*V),te,K*.58,.77+.51*G)}if(q&&!Be&&y<63&&_>=15&&t!=="low"){const H=J.smoothstep(-I,3.75,4.68),Z=.52+.27*Math.sin(.73*R-.42*C)+.21*Math.cos(.36*R+.57*C);if(X<.16+Z*.71+H*.21){const fe=(.031+.109*V*V+.11*G**5)*(.7+.5*Z);w.stone(R,I-.008,C,fe,fe*(.56+X*.64),te,O,1.04+K*1.4)}}const ce=Lr(R,I,C),we=(I>87&&R<-485||ce)&&O.y<.79;if(we&&this.stones.length&&t!=="low"&&_<(y<18?4:1)&&y<47){const H=.51+.26*Math.sin(R*.41+C*.21)+.23*Math.cos(C*.82-I*.34),Z=X>.54,fe=(.64+V*V*2.46)*(.69+.74*H)*(ce?.59:1),De=(.118+.151*G)*fe,ue=this.stones[Z?3:Math.floor(G*5%1*3)];(!ce||O.y>.26)&&(_===0||G<.37+.58*H)&&ue.stone(R-De*O.x,I-De*O.y,C-De*O.z,fe,fe*(.63+.48*X),te,O,1.05+.56*K)}if(t!=="low"&&this.stones.length&&R<-475&&I>89&&I<980&&y<26&&_>=4&&_<21){const H=.53+.29*Math.sin(R*1.31+.71*C)+.21*Math.cos(C*.78-.92*I);if(X<.047+.426*H*H){const Z=(.14+.591*G*G)*(.65+H*.56),fe=Z*(.039+.096*V);this.stones[Math.floor(K*19%1*4)].stone(R-fe*O.x,I-fe*O.y,C-fe*O.z,Z,Z*(.739+.56*V),te,O,1.021+.69*G)}}if(t!=="low"&&(ce||I>89&&I<954&&R<-475)&&y<144&&O.y>.29){const H=Df(R,I,C,O.y);if(_<26&&K<H*.31&&y<80){const Z=(.463+V*.831)*(.72+.65*H);this.cushion.stone(R-.014*O.x,I-.014*O.y,C-.014*O.z,Z,Z*(.52+.58*G),X*6.283,O,.51+.74*X)}if(G<H*.94+.018){const Z=(.72+.67*X)*(.73+.493*H),fe=.31*Math.sin(.73*C+.24*I)+1.45*(V-.5);this.fescue.stone(R-.017*O.x,I-.017*O.y,C-.017*O.z,Z,Z*(.561+.473*K),fe,O,.51+.72*K)}else if(_<22&&G<.27&&y<60){const Z=.046+.226*V*V;w.stone(R-.021*O.x,I-.021*O.y,C-.021*O.z,Z,Z*(.54+.58*X),te,O,.74+.71*K)}}if(t!=="low"&&I>89&&I<934&&R<-475&&y<35&&O.y>.27&&_<(y<10?38:11)){const H=.48+.21*Math.sin(R*1.32+.57*C)+.22*Math.sin(.84*I+.38*C)+.13*Math.cos(R*4.12-C);if(G<.67*H*H*(.57+.62*O.y)){const Z=(.44+.67*V)*(.69+.44*H);this.alpine.stone(R-.012*O.x,I-.012*O.y,C-.012*O.z,Z,Z*(.43+.73*X),te,O,.78+.64*K)}}if(!we&&!Q&&!ee&&(ae||q)&&_<4&&y<(t==="low"?31:73)&&this.stones.length){const H=.47+.3*Math.sin(.7*z+.31*T)+.22*Math.cos(.27*z-.77*T);if(G<(ae?.1+.46*H:.049+.28*H)){const Z=(ae?.22+V*V*1.42:Be?.12+V*V*.62:.09+V*V*.82)*(.75+.44*H),fe=X<(q?.52:.32)?3:Math.floor(3*(K*7%1));this.stones[fe].stone(R,I,C,Z,Z*(.7+.51*X),te,O,.77+G*.42+.22*K)}}if(!Q&&ae&&_<7&&K<.44){const H=(.034+.35*V*V)*(we?1.6:1);w.stone(R,I-.01,C,H,H*(.46+X*.5),te,O,.65+V*.46)}if(I>897||O.y<.835||ae&&(_>23||V<.36||(ce||I>89&&R<-475)&&t!=="low"))continue;const ke=Re<.265+.247*K||Re<1.87&&ar(R,Ts(R,C))<.062+.096*X||$&&X<.31+J.smoothstep(le,7.26,9.12)*.69,oe=.49+.23*Math.sin(R*.31+C*.76)+.23*Math.sin(C*.23-R*.098),P=.52+.43*K+.17*oe,D=J.clamp(.49*G+.63*oe,0,1)*(re?.67:1),U=X*.78+oe*.69,Y=at?.27:ae?.42:N?1.24:re?.664*se:.79;if(Re<2.176&&t!=="low"&&_<24&&y<66&&K<.71){const H=(.016+.044*V*V)*(Re<.55?.8:1);w.add(R,I-H*.14,C,H,H*(.59+X*.52),te,.62*oe,.92+V*1.53)}if(!Q&&!ae&&!q&&!N&&Re>1.57&&Re<3.68&&y<39&&t!=="low"){const H=.49+.31*Math.sin(1.43*R+.34*C)+.27*Math.cos(1.09*C-.36*R);if(H>.56&&G<.24*H&&_<57){const Z=.295+.414*V;this.herbs.add(R,I-.014,C,Z,Z*(.74+.57*X),te,K*.57,.71+.43*X)}}if(!re&&!Q&&!ae&&!q&&!N&&!ee&&y<50&&_<38&&oe>.53&&K<.14&&t!=="low"){const H=.48+.57*G;this.herbs.add(R,I-.01,C,H,H,te,X*.83,.67+oe*.39)}if(!re&&!Q&&t!=="low"&&g&&y<62&&Re>1.954&&!ee&&G<.116&&X<.55&&_<19&&I>-4.52){const H=.47+V*1.06;g.add(R,I-.01,C,H,H,te,.36*X,.79+oe*.38)}if(!Q&&_<Math.ceil(b*15)){if(!ae&&(q&&K<.62||G<.067||ee&&X<.46)){const H=q?.051+Math.pow(V,4)*.34:ee?.022+V*.049:.049+V*.18;w.stone(R,I-.017,C,H,H*(.6+X),te,O,.52+V*.69)}if(!re&&!ee&&Re>2.043&&(!q||I>-4.23)&&G<(N?.103:.023+.036*oe)&&be>333*333){const H=(.29+U*1.28)*(N?1.31:1);(t!=="low"&&v&&y<69?v:u).add(R,I-.045,C,H,H*(.47+.49*V),te,X*.72,.38+.47*oe);continue}}if(I<-4.46||q&&K<.72||ee&&(!ke||G<.38)||U<.12)continue;const pe=J.smoothstep(Re+.58*(oe-.52),1.15,2.97),de=Y*(.12+U*.85)*(ee?.31:.19+pe*.81)*(q?1.37:1);if(_>=Math.ceil(b*50)){if(t!=="low"&&(m&&y<9&&K<.65&&m.add(R,I-.023,C,.74+X*.54,de*1.37,te,D,P),K>.18||y>=9||ee)){const H=$?Math.min(.58,1.34*(le-7)):(.71+K*.31)*(ee?.58:1);p.stone(R,I-.004,C,H,de*(.76+.18*V),te,O,P*(.83+.24*oe))}}else{const H=_<Math.ceil(b*15)?1.3:.72;$?f.stone(R,I-.012,C,Math.min(.83,(le-7)*1.43),de,te,O,P):f.add(R,I-.014,C,H*(.65+X*.59),de,te,D,P)}}}if(this.alpine.mesh.count||this.fescue.mesh.count||this.cushion.mesh.count||ws.some(x=>this.flowers[x].mesh.count>0)){this.contact.clear();for(const x of this.stones)this.contact.include(x.mesh);for(const x of ws){const{mesh:M}=this.flowers[x];M.count&&this.contact.prune(M,M.geometry.boundingBox.max.y,.074)}this.contact.prune(this.cushion.mesh,.23,0),this.contact.prune(this.fescue.mesh,.21,.173),this.contact.prune(this.alpine.mesh,.37,.025)}for(const x of ws)this.flowers[x].upload();this.cushion.upload(),this.fescue.upload(),this.herbs.upload(),this.sedges.upload(),this.alpine.upload(),this.sward.upload();for(const x of this.bands)x.upload();for(const x of this.stones)x.upload();this.eye.update(e,!0)}dispose(){this.group.removeFromParent(),this.eye.dispose(),this.talus.dispose(),this.woods.dispose(),this.road.dispose(),this.turf.dispose(),this.herbs.dispose(),this.sedges.dispose(),this.alpine.dispose(),this.fescue.dispose(),this.cushion.dispose(),this.sward.dispose();for(const e of[...this.bands,...this.stones,...Object.values(this.flowers)])e.dispose()}}function Uf(){const i={quality:"balanced",resolution:1,light:"daylight",adaptive:!0,optics:!0,exposure:0,labels:!1,performance:!1,reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches};try{const e=JSON.parse(localStorage.getItem("minas-tirith-preferences")||"{}");["low","balanced","high"].includes(e.quality)&&(i.quality=e.quality),typeof e.resolution=="number"&&(i.resolution=J.clamp(e.resolution,.65,1.5)),$t.includes(e.light)&&(i.light=e.light),Number.isFinite(e.exposure)&&(i.exposure=J.clamp(e.exposure,-1.5,1.5));for(const t of["labels","performance","reducedMotion","adaptive","optics"])typeof e[t]=="boolean"&&(i[t]=e[t])}catch{}return i}class Gf extends EventTarget{constructor(e,t,a="final"){super(),this.canvas=e,this.manifest=t,this.stage=a;const s=e.getContext("webgl2",{alpha:!1,depth:!1,antialias:!1,powerPreference:"high-performance"});if(!s)throw new Error("WEBGL_UNAVAILABLE");this.renderer=new xl({canvas:e,context:s,antialias:!1,reversedDepthBuffer:!0,powerPreference:"high-performance"});const o=this.renderer.capabilities.reversedDepthBuffer;Xt(this.camera,o),o&&(this.renderer.setOpaqueSort(Tl),this.renderer.setTransparentSort(Sl)),this.renderer.outputColorSpace=ds,this.renderer.toneMapping=yl,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=kl,this.renderer.info.autoReset=!1,this.renderer.setClearColor(12176583,1),this.scene.add(this.content),this.materials=new md(this.renderer.capabilities.getMaxAnisotropy(),(r,c)=>this.notice("A surface could not be loaded. You can keep exploring.",c),o),this.collision=new p1(t.bounds,.48),this.flight=new _1(this.camera,e,this.collision),this.atmosphere=new a1(this.scene,(r,c)=>this.materials.texture(r,c)),this.atmosphere.region=t.region;const n=this.atmosphere.sun.shadow;Xt(n.camera,o),o&&(n.bias=-n.bias),this.materials.light=this.atmosphere.light,this.pipeline=new Ch(this.renderer,this.scene,this.camera,this.atmosphere,this.stage==="final",this.collision),t.interior&&this.details.push(new Gn(t.interior,this.assets,r=>{this.materials.apply(r),this.content.add(r)},()=>{this.atmosphere.hallRevision++,this.atmosphere.shadowsChanged()},(r,c)=>this.notice(r,c))),t.ascent&&this.details.push(new Gn(t.ascent,this.assets,r=>{this.materials.apply(r,!1,!0),this.content.add(r)},()=>this.atmosphere.landscapeChanged(),(r,c)=>this.notice(r,c),"The upper path on Mindolluin could not be loaded.")),this.currentView=t.viewpoints[0],this.flight.visit(this.currentView,!0),this.setQuality(this.options.quality,!1),this.applyLight(this.options.light),this.setFilm({},!1),this.setReducedMotion(this.options.reducedMotion,!1),this.resizeObserver=new ResizeObserver(()=>this.resize()),this.resizeObserver.observe(e.parentElement),this.resize();const l={signal:this.lifetime.signal};this.flight.addEventListener("notice",r=>this.notice(r.detail),l),e.addEventListener("webglcontextlost",r=>{this.cancelBenchmark?.("The performance flight was interrupted by the graphics context. Reload the view and run it again."),r.preventDefault(),this.paused=!0,this.stopTour(),this.flight.stop(!0),this.dispatchEvent(new CustomEvent("fatal",{detail:{title:"The graphics view was interrupted.",message:"Reload the scene to restore the view.",retry:()=>location.reload()}}))},l),e.addEventListener("webglcontextrestored",()=>location.reload(),l),document.addEventListener("visibilitychange",()=>{this.lastTime=performance.now(),document.hidden&&this.tour&&this.pauseTour(!0),document.hidden&&this.cancelBenchmark?.("The performance flight was interrupted while the tab was hidden. Keep it visible and run it again.")},l),this.flight.orbit.addEventListener("start",this.cancelOnOrbitStart),this.flight.addEventListener("modechange",()=>{this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by a camera mode change.")},l),this.request=requestAnimationFrame(r=>this.frame(r))}renderer;scene=new pi;camera=new _o(44,innerWidth/innerHeight,.5,48e3);content=new Ft;assets=new vd;materials;collision;flight;atmosphere;pipeline;get ao(){return this.pipeline.ao}options=Uf();preferredLight=this.options.light;lightOverride;simulationTime=0;exposureSerial=0;shot;streamer;details=[];life;groves;cover;ready=!1;currentView;stats={fps:0,frameMs:0,drawCalls:0,triangles:0,loadedSectors:0,resolution:"",speed:0};onFrame=()=>{};lastTime=0;lastStream=0;lastVisit=0;woodlandReady=!1;sampleTime=0;sampleFrames=[];request=0;paused=!1;tour;benchmark;cancelBenchmark;benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};benchmarkTarget=new F;resizeObserver;lifetime=new AbortController;deferred=new Set;disposed=!1;cancelOnOrbitStart=()=>{this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by navigation.")};emitProgress(e,t){this.dispatchEvent(new CustomEvent("progress",{detail:{value:e,message:t}}))}notice(e,t){this.disposed||this.dispatchEvent(new CustomEvent("notice",{detail:{message:e,retry:t}}))}save(){try{localStorage.setItem("minas-tirith-preferences",JSON.stringify({...this.options,light:this.preferredLight}))}catch{}}defer(e,t){const a=window.setTimeout(()=>{this.deferred.delete(a),this.disposed||e()},t);this.deferred.add(a)}async load(){this.emitProgress(.02,"Opening the Pelennor");const e=this.manifest.initialAssets.filter(n=>this.stage==="structure"||this.stage==="landmarks"?!n.includes("city-distant"):!0),t=new Map(e.map(n=>[n,0])),a=e.reduce((n,l)=>n+(this.manifest.assetBytes?.[l]||1),0);for(const n of e){if(this.disposed)return;const l=await this.assets.load(n,(r,c)=>{t.set(n,Math.min(1,r/Math.max(1,c)));const h=e.reduce((d,f)=>d+(t.get(f)||0)*(this.manifest.assetBytes?.[f]||1),0)/a;this.emitProgress(.03+h*.84,h>.7?"Raising the seven circles":"Opening the Pelennor")});if(this.disposed)throw new DOMException("The viewer is closed.","AbortError");if(this.materials.apply(l,!0,n.includes("landscape")),this.stage==="structure"&&!n.includes("landscape")){const r=new Ps({color:13948621,roughness:.9});l.traverse(c=>{c instanceof Pe&&(c.material=r)})}this.content.add(l),this.atmosphere.shadowsChanged()}if(this.disposed)throw new DOMException("The viewer is closed.","AbortError");const s=this.camera.position.x<-500&&this.camera.position.y>5;s&&await this.refineLandscape();for(const n of this.details)await n.update(this.camera.position);if(this.disposed)return;const o=this.materials.ready();if(this.stage==="final"?(this.emitProgress(.88,"Planting the Pelennor"),await Promise.all([o,this.prepareLandscape(s)])):await o,this.emitProgress(.94,"Preparing the streets"),this.disposed)throw new DOMException("The viewer is closed.","AbortError");if(this.stage==="final"){const n=this.assets.loaded.get("assets/city-distant.glb");this.streamer=new wd(this.manifest,this.content,this.assets,this.materials,n,(l,r)=>this.notice(l,r)),this.streamer.onChange=()=>this.atmosphere.districtChanged(),this.streamer.setQuality(this.options.quality)}if(await this.streamer?.prepareFittings(async n=>{await this.pipeline.warmUp(n),this.disposed||this.pipeline.prime(n,this.cover?.group,this.life?.shadow)},this.manifest.interior?["basalt","jewel"].map(n=>this.materials.get(n)):[]),!this.disposed){if(this.indexVisibility(),this.emitProgress(.97,"Setting the light"),await this.pipeline.warmUp(),this.disposed)throw new DOMException("The viewer is closed.","AbortError");this.emitProgress(.99,"Opening the view"),!document.hidden&&!this.paused&&this.drawScene(performance.now()),this.lastTime=0,this.emitProgress(1,"Welcome to the White City"),this.ready=!0,this.dispatchEvent(new Event("ready")),this.defer(()=>this.loadCollision(),120),!s&&this.stage!=="final"&&this.defer(()=>this.refineLandscape(),360)}}async prepareLandscape(e){const t=async()=>{e||await this.refineLandscape(),!this.disposed&&(await this.loadPlants(),!this.disposed&&(await Promise.all([this.loadLife(),this.cover&&this.manifest.vegetationDetail?this.loadWoodland():void 0]),this.disposed||await this.materials.ready()))};let a;const s=new Promise(o=>{a=window.setTimeout(o,4e3)});try{await Promise.race([t(),s])}finally{clearTimeout(a)}}async loadCollision(e=!1){try{if(this.manifest.collisionIndex&&typeof DecompressionStream<"u"){const t=new AbortController,a=setTimeout(()=>t.abort(),45e3),s=()=>t.abort();this.lifetime.signal.addEventListener("abort",s,{once:!0});try{const o=await fetch(Zt(this.manifest.collisionIndex),{signal:t.signal});if(!o.ok||!o.body)throw new Error("Flight paths unavailable");const n=await f1(o.body);if(this.disposed)return;this.collision.loadIndex(n)}finally{clearTimeout(a),this.lifetime.signal.removeEventListener("abort",s)}}else{const t=await this.assets.load(this.manifest.collisionGeometry);if(await new Promise(a=>setTimeout(a,20)),this.disposed)return;this.collision.build(t),this.assets.release(this.manifest.collisionGeometry)}this.dispatchEvent(new Event("flightready"))}catch(t){if(this.disposed)return;if(e)throw t;this.notice("Flight paths could not be loaded. Helicopter navigation is available.",()=>this.loadCollision(!0))}}indexVisibility(){const t=[...this.manifest.initialAssets,this.manifest.landscapeDetail].flatMap(a=>this.assets.loaded.get(a)??[]);this.pipeline.visibility.index(t,this.manifest.levels)}async refineLandscape(e=!1){try{const t=await this.assets.load(this.manifest.landscapeDetail);if(this.disposed)return;this.materials.apply(t,!1,!0),this.content.add(t);const a=[];this.assets.loaded.get("assets/landscape-low.glb")?.traverse(s=>{s.userData.nearTerrainLow&&a.push(s)});for(const s of a)s.removeFromParent(),s.traverse(o=>{o instanceof Pe&&o.geometry.dispose()});if(this.indexVisibility(),this.cover){this.plantGround();const s=this.manifest.vegetationDetail&&this.assets.loaded.get(this.manifest.vegetationDetail);s&&this.cover.refine(s)}this.atmosphere.landscapeChanged()}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The nearby landscape could not be refined. The distant terrain is still visible.",()=>this.refineLandscape(!0))}}async loadPlants(e=!1){try{const t=await this.assets.load(this.manifest.vegetation);if(this.disposed)return;this.materials.apply(t,!0,!0),this.content.add(t),this.groves=new pf(t,this.materials.get("stem")),this.pipeline.onReflection=(a,s)=>this.groves?.includeReflection(a,s),this.plantGround(),e&&this.manifest.vegetationDetail&&this.defer(()=>this.loadWoodland(),120),this.atmosphere.landscapeChanged()}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The farms and orchards could not be loaded.",()=>this.loadPlants(!0))}}plantGround(){const e=this.assets.loaded.get("assets/landscape-low.glb"),t=this.assets.loaded.get(this.manifest.landscapeDetail);e&&(this.cover?.dispose(),this.cover=new Hf(this.scene,this.materials,t?[e,t]:[e],this.assets.loaded.get("assets/landmarks.glb"),this.manifest.farmyards,(a,s)=>!!this.groves?.occupied(a,s)))}async loadWoodland(e=!1){if(this.manifest.vegetationDetail)try{const t=await this.assets.load(this.manifest.vegetationDetail);if(this.disposed||(this.materials.apply(t),await this.materials.ready(),this.disposed))return;const a=["fern","hedge","grass"].map(o=>this.materials.get(o).map);await Promise.all(a.map(async o=>{const n=o.image;n instanceof HTMLImageElement&&await n.decode().catch(()=>{})}));for(const o of a){if(await new Promise(requestAnimationFrame),this.disposed)return;this.renderer.initTexture(o)}this.groves?.refine(t),this.cover?.refine(t),this.atmosphere.landscapeChanged(),this.cover&&await this.pipeline.warmUp(this.cover.group);const s=this.assets.loaded.get(this.manifest.vegetation);s&&!this.disposed&&await this.pipeline.warmUp(s),this.woodlandReady=!0}catch(t){if(this.disposed)return;if(e)throw t;this.notice("The close woodland could not be loaded. The distant groves remain visible.",()=>this.loadWoodland(!0))}}async loadLife(e=!1){const t=this.manifest.population;if(!(this.stage!=="final"||!t))try{const a=await fetch(Zt(t.path),{signal:this.lifetime.signal});if(!a.ok)throw new Error(`HTTP ${a.status}`);const s=await a.json();let o;if(t.figures)try{const n=await this.assets.load(t.figures);if(this.disposed)return;o=new F1(n);const l=this.assets.loaded.get(this.manifest.vegetation);l&&(o.pastures(l),this.groves?.refitPastures(),this.atmosphere.landscapeChanged())}catch(n){if(this.disposed)return;if(e)throw n;this.notice("The city is using simplified figures. The portrait library could not be loaded.",()=>this.loadLife(!0))}if(this.disposed)return;this.life?.dispose(),this.life=new ff(this.scene,s,this.options.quality,this.camera,this.atmosphere.light,o,o?this.materials.texture("portraits",!0):void 0,this.materials.texture("linen")),this.pipeline.market.setStands(s)}catch(a){if(this.disposed)return;if(e)throw a;this.notice("The city population could not be loaded.",()=>this.loadLife(!0))}}visit(e,t=!1){const a=this.manifest.viewpoints.find(s=>s.id===e)??Ml(e,this.manifest);a&&(this.cancelBenchmark?.("The performance flight was cancelled by a viewpoint change."),this.stopTour(),this.selectView(a,t))}selectView(e,t,a){this.currentView=e,this.lastVisit=performance.now();const o=this.lightOverride??(this.preferredLight==="night"?"night":void 0)??a??e.light??this.preferredLight;if(o!==this.options.light&&this.applyLight(o),this.flight.visit(e,t),this.ready){const n=new F().fromArray(e.position);for(const l of this.details)l.approaching(n)&&l.update(n)}this.dispatchEvent(new CustomEvent("viewchange",{detail:e}))}startTour(e="city"){!this.ready||this.tour||this.disposed||this.benchmark||(this.flight.setMode("helicopter"),this.flight.hold(),this.tour=new v1(this.manifest.viewpoints,(t,a)=>this.selectView(t,!0,a),e==="defences"?m1:void 0),this.dispatchEvent(new Event("tourchange")))}pauseTour(e){!this.tour||e===this.tour.paused||(this.tour.paused=e,this.dispatchEvent(new Event("tourchange")))}stepTour(e){this.tour?.skip(e),this.dispatchEvent(new Event("tourchange"))}stopTour(){this.tour&&(this.tour=void 0,this.flight.orbit.saveState(),this.flight.dissolve=-1,this.dispatchEvent(new Event("tourchange")))}advanceTour(e,t){const a=this.detailReady&&this.readyToCapture,s=e.update(t,this.camera.aspect,a,this.flight.reducedMotion),o=e.frame(this.camera.position,this.flight.orbit.target);o!==void 0&&o!==this.camera.fov&&(this.camera.fov=o,this.camera.updateProjectionMatrix()),this.flight.update(0),this.flight.dissolve=e.dissolve,s&&this.stopTour()}teleport(e,t){this.stopTour(),this.cancelBenchmark?.("The performance flight was cancelled by navigation."),this.flight.stop(!0),this.camera.position.fromArray(e),this.flight.orbit.target.fromArray(t),this.camera.lookAt(this.flight.orbit.target),this.flight.configureOrbit(),this.flight.orbit.update(),this.flight.orbit.saveState()}setLight(e,t=!0){this.stopTour(),this.lightOverride=t?void 0:e,t&&(this.preferredLight=e),this.applyLight(e),t&&this.save()}applyLight(e){this.cancelBenchmark?.("The performance flight was cancelled by a lighting change."),this.options.light=e,this.atmosphere.setPreset(e),this.dispatchEvent(new Event("settingschange"))}setFilm(e,t=!0){this.cancelBenchmark?.("The performance flight was cancelled by a camera setting change.");const a=this.options;a.adaptive=e.adaptive??a.adaptive,a.optics=e.optics??a.optics,e.exposure!==void 0&&Number.isFinite(e.exposure)&&(a.exposure=J.clamp(e.exposure,-1.5,1.5)),this.pipeline.adaptive=a.adaptive,this.pipeline.optics=a.optics,this.pipeline.exposure=2**a.exposure,t&&this.save(),this.dispatchEvent(new Event("settingschange"))}get detailReady(){return this.assets.loaded.has(this.manifest.landscapeDetail)&&(this.stage!=="final"||!!this.cover&&(!this.manifest.population||!!this.life)&&(!this.manifest.vegetationDetail||this.woodlandReady))}get readyToCapture(){return this.ready&&!this.flight.transitioning&&this.lastStream>=this.lastVisit&&!this.details.some(e=>e.loading)&&(this.streamer?.settled??!0)&&this.pipeline.sampleCount===this.pipeline.targetSamples}photograph(e){return e!==void 0&&(!Number.isFinite(e)||e<0||e>9216)?Promise.reject(new Error("Invalid photograph time.")):(this.pauseTour(!0),this.shot||!this.ready||this.disposed?Promise.reject(new Error("The camera is busy.")):new Promise((t,a)=>{const s=window.setTimeout(()=>{this.shot=void 0,a(new Error("Hold the camera still to take a photograph."))},7500);this.shot={id:++this.exposureSerial,moment:e,timeout:s,accept:t,fail:a}}))}expose(){if(!this.shot||!this.readyToCapture)return;const e=this.shot;this.shot=void 0,clearTimeout(e.timeout);try{this.canvas.toBlob(t=>t?e.accept(t):e.fail(new Error("Unable to encode this frame.")),"image/png")}catch{e.fail(new Error("Unable to export the image."))}}setQuality(e,t=!0){this.cancelBenchmark?.("The performance flight was cancelled by a quality change."),this.options.quality=e,this.life?.setQuality(e),this.pipeline.setQuality(e),this.streamer?.setQuality(e),t&&this.save(),this.dispatchEvent(new Event("settingschange"))}setResolution(e){this.cancelBenchmark?.("The performance flight was cancelled by a resolution change."),this.options.resolution=J.clamp(e,.65,1.5),this.resize(),this.save(),this.dispatchEvent(new Event("settingschange"))}setReducedMotion(e,t=!0){this.options.reducedMotion=e,this.flight.reducedMotion=e,this.flight.orbit.enableDamping=!e,t&&this.save()}resize(){if(this.disposed)return;this.cancelBenchmark?.("The performance flight was interrupted by resizing. Run it again at the new size.");const e=this.canvas.clientWidth||innerWidth,t=this.canvas.clientHeight||innerHeight,a=this.options.resolution;this.tour&&Math.abs(e/t-this.camera.aspect)>.001&&this.stopTour(),this.flight.resize(e/t,this.currentView),this.renderer.setPixelRatio(a),this.renderer.setSize(e,t,!1),this.pipeline.resize(this.canvas.width,this.canvas.height),this.stats.resolution=`${Math.round(e*a)} × ${Math.round(t*a)}`}drawScene(e){this.renderer.info.reset();const t=this.currentView;this.pipeline.subject=t.subject&&!this.benchmark&&!this.tour&&this.flight.mode==="helicopter"&&!this.flight.transitioning&&this.camera.position.distanceToSquared(this.flight.orbit.position0)<.04?t.subject:void 0,this.pipeline.trackingDistance=this.flight.mode==="drone"?0:this.camera.position.distanceTo(this.benchmark?this.benchmarkTarget:this.flight.orbit.target),this.pipeline.render(e,this.life?.shadowTime,this.benchmark?-1:this.flight.dissolve,this.shot?.id)}frame(e){if(this.disposed)return;if(this.request=requestAnimationFrame(n=>this.frame(n)),this.paused||document.hidden){this.lastTime=e;return}const t=this.lastTime?e-this.lastTime:16.67;if(this.lastTime=e,this.benchmark){const n=this.benchmark.update(e,t,this.camera.position,this.benchmarkTarget);this.camera.lookAt(this.benchmarkTarget),n&&(this.benchmark=void 0)}else this.tour?this.advanceTour(this.tour,t/1e3):this.flight.update(t/1e3);if(this.ready&&e-this.lastStream>50){if(!this.flight.transitioning){for(const n of this.details)n.update(this.camera.position);this.details.some(n=>n.loading)||this.streamer?.update(this.camera.position)}this.lastStream=e}const a=this.shot?0:t/1e3,s=this.tour?.moment;this.simulationTime=s??this.simulationTime+a;const o=this.shot?.moment??this.simulationTime;if(this.atmosphere.update(this.camera,o),this.groves?.update(this.camera,this.atmosphere.sun.shadow.needsUpdate,this.options.quality),this.cover?.update(this.camera,this.options.quality),this.atmosphere.closeToGround=!!this.cover?.group.visible,this.atmosphere.light.woodland.value=this.cover?.woodland??0,this.life?.update(a,this.shot?.moment,s),this.materials.update(o),!!this.ready){if(this.drawScene(e),this.shot&&this.expose(),this.stats.resolution=this.pipeline.renderSize.join(" × "),this.stats.drawCalls=this.renderer.info.render.calls,this.stats.triangles=this.renderer.info.render.triangles,this.stats.loadedSectors=this.streamer?.loadedCount||0,this.benchmark)for(const n of["drawCalls","triangles","loadedSectors"])this.benchmarkPeaks[n]=Math.max(this.benchmarkPeaks[n],this.stats[n]);if(this.stats.speed=this.flight.velocity.length(),this.ready&&(this.sampleFrames.push(t),e-this.sampleTime>500)){const n=this.sampleFrames.reduce((l,r)=>l+r,0);this.stats.frameMs=n/this.sampleFrames.length,this.stats.fps=1e3/this.stats.frameMs,this.sampleFrames.length=0,this.sampleTime=e}this.onFrame()}}async runBenchmark(e=45e3){if(this.stopTour(),this.benchmark)throw new Error("A performance flight is already running.");if(!this.ready)throw new Error("Wait for the scene to finish loading.");if(document.hidden)throw new Error("Keep this tab visible to record a performance flight.");this.flight.setMode("helicopter"),this.flight.stop(!0);const t=this.camera.position.clone(),a=this.flight.orbit.target.clone(),s=this.camera.fov,o=this.camera.near;this.camera.fov=54,this.camera.near=.3,this.camera.updateProjectionMatrix(),this.benchmarkPeaks={drawCalls:0,triangles:0,loadedSectors:0};const n=this.renderer.getContext(),l=n.getExtension("WEBGL_debug_renderer_info"),r={userAgent:navigator.userAgent,platform:navigator.platform,renderer:l?n.getParameter(l.UNMASKED_RENDERER_WEBGL):n.getParameter(n.RENDERER),viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,resolution:this.options.resolution,light:this.options.light,stage:this.stage,assetRevision:this.manifest.revision,route:Da,warmupExcludedMs:750,note:"Scripted camera route; frame intervals include rendering, streaming, and browser scheduling."};return this.dispatchEvent(new Event("benchmarkstart")),new Promise((c,h)=>{const d=()=>{this.cancelBenchmark=void 0,this.camera.position.copy(t),this.flight.orbit.target.copy(a),this.camera.fov=s,this.camera.near=o,this.camera.updateProjectionMatrix(),this.flight.configureOrbit(),this.flight.orbit.update(),this.flight.orbit.saveState()};this.cancelBenchmark=f=>{this.benchmark=void 0,d(),this.dispatchEvent(new CustomEvent("benchmarkcancel",{detail:f})),h(new Error(f))},this.benchmark=new j1(e,f=>{const p=C1(f,{...r,peakWorkload:{...this.benchmarkPeaks}});queueMicrotask(()=>{d(),this.dispatchEvent(new CustomEvent("benchmarkcomplete",{detail:p})),c(p)})})})}captureContext(){return{view:this.currentView.id,position:this.camera.position.toArray(),target:this.flight.orbit.target.toArray(),fov:this.camera.fov,zoom:this.camera.zoom,near:this.camera.near,viewport:[this.canvas.clientWidth,this.canvas.clientHeight],renderSize:[this.canvas.width,this.canvas.height],quality:this.options.quality,light:this.options.light,stage:this.stage,revision:this.manifest.revision,reference:this.currentView.reference,stats:{...this.stats},collisionReady:this.collision.ready,counts:this.manifest.counts}}dispose(){if(!this.disposed){this.disposed=!0,this.tour=void 0,this.cancelBenchmark?.("The performance flight was cancelled when the viewer closed."),this.dispatchEvent(new Event("dispose")),this.lifetime.abort(),cancelAnimationFrame(this.request),this.shot&&(clearTimeout(this.shot.timeout),this.shot.fail(new Error("The camera was closed.")),this.shot=void 0);for(const e of this.deferred)clearTimeout(e);this.deferred.clear(),this.resizeObserver.disconnect(),this.flight.orbit.removeEventListener("start",this.cancelOnOrbitStart),this.flight.dispose(),this.cover?.dispose(),this.cover=void 0,this.life?.dispose(),this.life=void 0,this.groves=void 0;for(const e of this.details)e.dispose();this.streamer?.dispose(),this.assets.dispose(),this.atmosphere.dispose(),this.pipeline.dispose(),this.materials.dispose(),this.renderer.dispose(),this.content.clear(),this.scene.clear(),this.onFrame=()=>{},window.__MINAS__===this&&delete window.__MINAS__}}}const ni="./Seven-Circles.html",Ue="The Return of the King · V.1",pa="Sauron Defeated · Many Partings",dt="Reconstruction",Vf={"gate-gallery":"gate","bastion-watch":"bastions","playing-green":"guesthouse","lamp-shop":"lampwrights",windlass:"well","gate-porter":"fen-hollen","western-ramparts":"hallows","silent-way":"hallows","stewards-porch":"stewards",effigies:"stewards"},Na=[{name:"The Tower Hall",location:[-11,0],shape:"hall",view:"throne",source:Ue,text:"The Hall lies under the White Tower. Its doors open east towards the fountain. The tower rises fifty fathoms above the court."},{name:"The King’s House",location:[-60,0],shape:"residence",view:"kings-house",source:pa,text:"Christopher Tolkien’s account of the sketch places the residence west of the Tower Hall. The size of the house and its passage are inferred."},{name:"Merethrond",location:[-15,-39],shape:"feast",view:"merethrond",source:pa,text:"The great hall of feasts stands to the north of the Tower Hall in the account of the sketch. Its portico and roof are a reconstruction."},{name:"Court of the Fountain",location:[38.5,0],shape:"lawn",view:"tree",source:Ue,text:"A dead White Tree hangs over the pool on a green sward surrounded by white paving. The shape of the lawn is inferred."},{name:"The Seventh Gate",location:[89,0],shape:"gate",view:"seventh-gate",source:Ue+" · Many Partings",text:"A lamp-lit slope leads through the rock to the last gate. One of the seven wall towers stands by it. The gate looks east."},{name:"Northern chamber",location:[-16,-65],shape:"chamber",view:"north-room",source:Ue,text:"Gandalf and Pippin reach their lodging by narrow ways. Its three windows face north. The exact address is inferred."},{name:"The north windows",location:[-18.7,-72.75],view:"north-window",source:Ue,text:"A bench stands in the chamber. From above the deep sill, the upper Anduin can be seen beyond the wall. The position and height of the sill are inferred."},{name:"The guard mess",location:[13,-64.46],shape:"mess",view:"mess",source:Ue,text:"The guard has its own mess. Here it occupies a small house off the street on the north side. Its size and position are inferred."},{name:"South cloister",location:[0,58],shape:"cloister",view:"cloister",source:dt,text:"Three covered walks shelter a court beside the southern lodgings. The exact use of this side of the Citadel is unknown."},{name:"The north way",location:[5,-28],view:"north-way",source:Ue,text:"From the hall, a narrow street leads north to the lodging and its stair. The bends follow gaps between reconstructed buildings."},{name:"The buttery",location:[-8.75,-22.96],view:"stores",source:Ue,text:"A flight of steps from the north side of the Tower leads down to stores beneath it. The mark is on the entrance to the stair."},{name:"The southern tower",location:[3.66,80.27],view:"wall-walk",source:pa,text:"Seven equally spaced towers mark the curtain of the Citadel. Their dimensions, lanterns and the view towards the southern range are reconstructed."},{name:"The upper battlement",location:[246.34,0],view:"lookout",source:Ue,text:"The rock rises to court level. A stone seat in an eastern embrasure overlooks the field and the roads to the Great Gate."},{name:"The Prow Passage",location:[81.4,20.33],view:"prow-passage",source:dt,text:"The watch leaves the Court of the Fountain by a small gate south of the Seventh Gate. The path runs beside the open cutting and joins the central walk to the stone seat."}],zs=[["The first circle","The widest circle contains several streets. The Old Guesthouse stands on the broad approach to the Great Gate. Lanes pass under arches between the tenements.","tenements"],["The paved way","The second gate faces partly south. The street crosses the rock through the first of five arched tunnels, then turns towards the northern ascent.","paved-way"],["The market quarter","The third gate faces partly north. Market stalls occupy an opening on the street in this reconstruction. The location of the market is inferred.","market"],["The fourth circle","The road turns south again. Shorter frontages leave room for the narrower street. Workshops and galleries occupy some of the space below the climb.","fourth-street"],["The fifth circle","The gate faces north. At the back of the hill the shoulder reaches the height of this wall. The Hallows lie beyond the city.","fifth-street"],["The sixth circle","The Houses of Healing and their lawns lie to the south. The stables serve the messengers. Fen Hollen opens westwards onto the road to the Hallows.","healing"],["The Citadel","Seven towers stand within the circuit. Tolkien’s account and notes on his sketch fix the main buildings in relation to each other. Their outlines and distances are inferred.","seventh-plan"]],wo=["First","Second","Third","Fourth","Fifth","Sixth","Seventh"];function Is(i){const e=wo[i-1],t=i%2?"north":"south";return{name:e+" Gate",location:Ee.tiers[i-2].climb.at(-1),view:e.toLowerCase()+"-gate",source:Ue,text:`The gate faces partly ${t}. A rising road approaches it from the circle below. The height and architectural form are inferred.`}}const qt=[[{name:"The Great Gate",location:[316,0],view:"gate",source:Ue,text:"The Great Gate faces east in the smooth black outer wall. A broad open court lies behind it."},{name:"The City Wall",location:[303.22,95.07],view:"outwall",source:"The Return of the King · V.4",text:"The outward face is dark and smooth. The rectangular towers and the pale stonework on the inside are inferred."},{name:"Old Guesthouse",location:[280,15.8],view:"guesthouse",source:Ue,text:"Two wings enclose a narrow lawn and face Rath Celerdain. The position south of the street is inferred."},{name:"Lampwrights’ Street",location:[287,-11],view:"lampwrights",source:Ue,text:"The broad street leads to the Great Gate. Its name is attested. The lampmaker’s display in the arcade is an interpretation."},{name:"A divided house",location:[-106.66,-247.93],view:"north-row",source:dt,text:"An outer stair gives access to the upper rooms of House 294. This address is part of the model’s survey."},{name:"A covered lane",location:[267,-68],view:"arcade",source:dt,text:"Cross lanes link two streets of the first circle. This arch carries a private gallery above a public way."},{name:"The bastions",location:[324,36],view:"bastions",source:"The Return of the King · V.4",text:"Two projecting works guard the road at the gate. The open throats join the wall walk. The arrangement of the bastions is reconstructed."}],[Is(2),{name:"The northward ascent",location:[150,-151],view:"paved-way",source:Ue,text:"The ascent to the third gate is on the north side. The rate of climb and the vaults beside the ramp are inferred."},{name:"The tower passage",location:Ee.defences.drums[0].centre,view:"tower-passage",source:dt,text:"The wall walk continues beneath the upper chamber of the tower. Patrols turn towards the vault on either side."}],[Is(3),{name:"The market",location:[198.45,48.12],view:"market",source:dt,text:zs[2][1]},{name:"The stalls",location:[189.77,79.12],view:"stalls",source:dt,text:"Canvas shades the traders’ counters. The street and the space for carts are kept open."},{name:"Street well",location:[162.665,121.111],view:"well",source:dt,text:"The well marks the end of the line of stalls, beside an opening to the third street."}],[Is(4),{name:"Southern shops",location:[108,132],view:"fourth-street",source:dt,text:zs[3][1]}],[Is(5),{name:"The fifth street",location:[96,-110],view:"fifth-street",source:dt,text:zs[4][1]}],[{name:"Houses of Healing",location:[26,92],view:"healing",source:"The Return of the King · V.8",text:"The houses and gardens lie on the southern side. The taller ward has a chamber looking east across the fields."},{name:"The riders’ lodgings",location:[-32,-91],view:"messengers",source:Ue,text:"The stables for errand-riders belong to the sixth circle. Their position on its northern street is inferred."},{name:"Service court",location:[8.11,-100.35],view:"service-yards",source:dt,text:"A small wing opens onto a paved yard. A clear route leads from the street to the main door under the gallery. These wings are excluded from the housing estimate."},{name:"Fen Hollen",location:[-134,0],view:"fen-hollen",source:"The Return of the King · V.4",text:"The Closed Door is in the rearward wall. The Silent Street lies down the winding way beyond it."},Is(6),{name:"The last ascent",location:[112,40],view:"viaduct",source:Ue,text:"The gradient towards the lamp-lit way within the rock is described. The approach on a viaduct and the two bends under the spur are inferred."},{name:"The eastern chamber",location:[35,89],view:"ward",source:"The Return of the King · VI.5",text:"A chamber with a view to the east is provided at the Houses of Healing. Its exact position, furnishings and two windows are inferred."},{name:"The greensward",location:[1,121],view:"greensward",source:"The Return of the King · VI.5",text:"Patients may walk in a garden here and look out from the wall. The paths, seats and choice of trees are a reconstruction."},{name:"Rath Dínen",location:[-309,-3],view:"hallows",source:"The Return of the King · V.1, V.4, V.7",text:"The road leaves the sixth circle and descends from Fen Hollen to the height of the fifth wall. Here a second gate marks the threshold of the Silent Street. That gate is inferred."},{name:"House of the Stewards",location:Ee.defences.stewards,view:"stewards",source:"The Return of the King · V.4, V.7",text:"Across the court from the House of the Kings, the porch faces the road. The chamber and its marble tables follow the text. Its precise position, windows and ornament are reconstructed."}],Na],ii="http://www.w3.org/2000/svg",qf=i=>Number(i.toFixed(3)),Wt=i=>i.map(qf).join(" "),xt=i=>i.map(Wt).join("L");function Do(i,e){return qt[i-1].findIndex(t=>t.view===e)}const Go=i=>"M"+i.map(Wt).join("L")+"Z",Oa=(i,e)=>[i*Math.cos(e),i*Math.sin(e)],ss=(i,e,t)=>`M${Wt(Oa(i,e))}A${i} ${i} 0 ${t-e>Math.PI?1:0} 1 ${Wt(Oa(i,t))}`;function zt([i,e,t,a,s],o=-t/2,n=-a/2,l=t,r=a){const c=Math.cos(s),h=Math.sin(s);return Go([[o,n],[o+l,n],[o+l,n+r],[o,n+r]].map(([d,f])=>[i+d*c+f*h,e-d*h+f*c]))}function $f(i){const e=it[i],t=e.box,[,,a,s]=t;let o=zt(t);if(e.court){const[c,h]=e.court;o+=zt(t,-c/2,h-s/2,c,s-h)}const n=`<path d="${o}" fill-rule="evenodd"/>`;let l="";return e.wing&&(l=`<path class="plan-extension" d="${zt(t,-a/2,s/2,e.wing[0],e.wing[1])}"/>`),e.stair&&(l=`<path class="plan-stair" d="${zt(t,-a/2,s/2,e.stair[0],e.stair[1])}"/>`),`<g class="plan-house ${e.court?"vacant":e.floors>=6?"high":e.floors>=4?"medium":"low"}" data-plot="${i}"><title>${ba(i)}</title>${n+l}</g>`}function Bf(){return Object.entries(Ee.sites).map(([e,t])=>{const a=Na.findIndex(s=>s.shape===e);return`<path d="${t.map(Go).join(" ")}" class="plan-building ${a>=0?"named":""}"${a>=0?' data-site="'+a+'"':""}/>`}).join("")+`
    <path class="plan-lane" d="M${Ee.lane.map(Wt).join("L")}"/>
    <path class="plan-lane" data-site="${Na.findIndex(e=>e.view==="prow-passage")}" d="M${Ee.prowWalk.map(Wt).join("L")}"/>
    <path class="plan-climb covered" d="M${Ee.tunnel.map(Wt).join("L")}"/>
    <path class="plan-climb" d="M${Ee.cut.map(Wt).join("L")}"/>
    <g data-site="3">
      <ellipse cx="38.5" rx="15.82" ry="12.66" class="plan-court"/>
      <ellipse cx="38.5" rx="11.42" ry="8.39" class="plan-lawn"/>
      <circle cx="42" r="3.21" class="plan-pool"/>
      <circle cx="36" r="1.9" class="plan-tree"/>
    </g>
    ${Ee.towers.map(([e,t,a])=>`<circle cx="${e}" cy="${t}" r="${a}" class="plan-tower"/>`).join("")}
    <circle cx="-11" r="6.24" class="plan-tower" data-site="0"/>`}function Wf(i,e){const{flanks:t,drums:a,tombs:s,ramparts:o,stewards:n}=Ee.defences,l=u=>`data-site="${Do(e,u)}"`;if(e===1)return`<path class="plan-building named" ${l("bastions")} d="${t.map(Go).join(" ")}"/>`;const r=a.filter(u=>u.level===e).map(({centre:[u,w],radius:g,passage:v},m)=>`<circle cx="${u}" cy="${w}" r="${g}" class="plan-tower"
      ${e===2&&!m?l("tower-passage"):""}/><path class="plan-tunnel" d="M${xt(v)}"/>`).join(""),c=i.terrain?.rathDinen;if(e!==6||!c)return r;const h=c.road.line.map(([u,,w])=>[u,w]),[d,f]=n,p=[[c.fenHollen[0],0],...h,[c.hallowsGate[0],0],...c.street.line,[c.street.west,0],[d,0]];return r+`<path class="plan-climb" ${l("hallows")} d="M${xt(p)}"/>
    <path class="plan-lane" ${l("stewards")} d="M${d} 0V${f}"/>
    <path class="plan-wall-edge" d="M${o.map(xt).join("M")}"/>
    ${s.map(u=>`<path class="plan-building named"
      ${l(u[0]===n[0]&&u[1]===n[1]?"stewards":"hallows")} d="${zt(u)}"/>`).join("")}`}function Kf(i,e){const t=it.map((d,f)=>d.level===e?"":zt(d.box)).join(" "),a=i.levels[e-1].radius+1.9,s=i.levels[e]?.radius??0,o=Go([...Ee.spur.map(([d,f])=>[d,-f]),...Ee.spur.slice(0,-1).reverse()]),n=`<image x="-564" y="-336" width="900" height="672" href="${Zt("textures/city-plan.webp")}"/>`;let l=`<defs>
    <mask id="plan-plate-mask" maskUnits="userSpaceOnUse" x="-564" y="-336" width="900" height="672">
      <circle r="${a}" fill="white"/>
      <path d="${o}" fill="${e===7?"white":"black"}"/>
      ${s?'<circle r="'+s+'" fill="black"/>':""}
    </mask>
    </defs>
    <g class="plan-relief">${n}</g>
    <g class="plan-contrast" mask="url(#plan-plate-mask)">${n}</g>
    <path class="plan-background" d="${t}"/>
    <path class="plan-axis" d="M-372 0H371M0 -362V362"/>`;for(const d of i.levels){const{id:f,radius:p,gateAngle:u}=d,w=i.terrain?.westernWalls?.filter(M=>M.level===f),g=w?.find(M=>M.side==="north")?.angle??-Math.PI,v=w?.find(M=>M.side==="south")?.angle??Math.PI,m=(f===1?8.8:5.6)/p,b=p-2,x=f===e?"current":f===e+1?"next":"other";l+=`<g class="plan-wall ${x}">
      <path d="${ss(b,g,u-m)+ss(b,u+m,v)}" stroke-width="4"/>
      <path class="plan-wall-edge" d="${ss(p,g,u-m)+ss(p,u+m,v)}"/>
      <path d="${zt([...Oa(b,u),f===1?18:11.2,6.3,Math.PI/2-u])}" class="plan-gate"/>
    </g>`}if(e===7)return l+Bf();const r=Ee.tiers[e-1],c=[...r.spires,...r.stores,...r.annexes??[],...r.vaults??[]];l+=Wf(i,e);const h=e===6?Math.PI:Ee.arc;for(const d of[r.walk,...r.outer.map(f=>f[0])]){const f=e===1?0:Math.asin((i.tunnels[e-2]?.exitHalfWidth??18)/d);if(r.road){const p=d*Math.sin(f),u=r.road.filter(([v,m],b,x)=>v<0?b<x.length/2:m<=-p),w=r.road.filter(([v,m],b,x)=>v<0?b>x.length/2:m>=p),g=r.road.slice(u.length-1,r.road.length-w.length+1);l+=`<path class="plan-street" d="M${xt(u)}M${xt(w)}"/>
        <path class="plan-tunnel" d="M${xt(g)}"/>`}else l+=`<path class="plan-street" d="${ss(d,-h,-f)+ss(d,f,h)}"/>`,f&&(l+=`<path class="plan-tunnel" d="${ss(d,-f,f)}"/>`)}return l+=`<path class="plan-climb" d="M${xt(r.climb)}"/>
    <path class="plan-building" d="${c.map(d=>zt(d)).join(" ")}"/>`,r.stair&&(l+=`<path class="plan-steps" d="M${xt(r.stair)}"/>`),e===6&&(l+=`<path class="plan-climb covered" d="M${xt(Ee.tunnel)}"/>
    <path class="plan-climb" d="M${xt(Ee.cut)}"/>`),r.lanes&&r.arches&&(l+=`<path class="plan-street" d="M${r.lanes.map(xt).join("M")}"/>
      <path class="plan-bridges" d="${r.arches.map(d=>zt(d)).join(" ")}"/>`,l+=`<path class="plan-street" d="M247 0H357"/>
      <path class="plan-building named" data-site="${Do(e,"guesthouse")}" d="M269.4 9V24.4H290.2V9H284.9V17.8H274.7V9Z"/>
      <rect class="plan-building named" data-site="${Do(e,"lampwrights")}" x="269.65" y="-12.45" width="22.7" height="4.59"/>`),e===6&&(l+=`<path class="plan-building named" data-site="0" d="${Ee.wards.map(d=>zt(d)).join(" ")}"/>`),l+it.map((d,f)=>d.level===e?$f(f):"").join("")}const Se=i=>document.getElementById(i),ri=new Intl.NumberFormat("en-GB",{maximumFractionDigits:0}),ho=i=>[i.clientX,i.clientY],$s=([i,e],[t,a])=>Math.hypot(i-t,e-a),li=([i,e],[t,a])=>[(i+t)/2,(e+a)/2];function Yf(i,e){const t=i.map(([a,s])=>[a,s]);for(let a=0;a<12;a++){let s=!1;for(let o=0;o<t.length;o++)for(let n=o+1;n<t.length;n++){const l=t[o],r=t[n],c=$s(l,r);if(c>=e-1e-4)continue;const h=(e-c)*.5,d=c?h*(l[0]-r[0])/c:h,f=c?h*(l[1]-r[1])/c:0;l[0]+=d,l[1]+=f,r[0]-=d,r[1]-=f,s=!0}if(!s)break}return t}class Xf{constructor(e,t,a){this.manifest=e,Se("compare-atlas").href=ni+"#compare";const s=Se("plan-circles");s.innerHTML=Si.map((n,l)=>`<button data-level="${l+1}" aria-label="${wo[l]} circle">${n}</button>`).join("");const o={signal:a};s.addEventListener("click",n=>{const l=Number(n.target.closest("[data-level]")?.dataset.level);l&&this.change(l)},o),Se("plan-reset").addEventListener("click",()=>this.change(this.level),o),Se("plan-shading").addEventListener("click",()=>{const n=this.svg.classList.toggle("unmarked");Se("plan-shading").setAttribute("aria-pressed",String(n))},o),Se("plan-in").addEventListener("click",()=>this.zoom(.54),o),Se("plan-out").addEventListener("click",()=>this.zoom(1/.54),o),this.selector.addEventListener("change",()=>{const n=this.selector.value;n?this.pick(Number(n.slice(1)),n.startsWith("h"),!0):this.change(this.level)},o);for(const n of["plan-visit","plan-roof"])Se(n).addEventListener("click",()=>{const l=this.selected>=0?va(this.selected)+(n==="plan-roof"?"-roof":""):this.landmark<0?zs[this.level-1][2]:qt[this.level-1][this.landmark].view;this.dialog.close(),t(l)},o);this.svg.addEventListener("wheel",n=>{n.preventDefault(),this.zoom(Math.exp(Math.max(-.6,Math.min(.6,n.deltaY*(n.deltaMode?.074:.004)))),ho(n))},{...o,passive:!1}),this.svg.addEventListener("pointerdown",n=>{n.button===0&&(this.pointers.set(n.pointerId,ho(n)),this.gesture=this.pointers.size===1?{id:n.pointerId,start:ho(n),item:n.target.closest("[data-plot],[data-site]")}:void 0,this.svg.setPointerCapture(n.pointerId),this.svg.classList.add("dragging"))},o),this.svg.addEventListener("pointermove",n=>this.move(n),o),this.svg.addEventListener("pointerup",n=>{if(this.gesture?.id===n.pointerId){const l=this.gesture.item;if(l){const r=l.hasAttribute("data-plot");this.pick(Number(l.getAttribute(r?"data-plot":"data-site")),r,!1)}}this.release(n)},o),this.svg.addEventListener("pointercancel",n=>this.release(n),o),this.svg.addEventListener("lostpointercapture",n=>this.release(n),o),this.dialog.addEventListener("keydown",n=>{if(!(n.target===this.selector||n.ctrlKey||n.metaKey||n.altKey)){if(/^[1-7]$/.test(n.key))this.change(Number(n.key)),Se("plan-circles").querySelector('button[aria-pressed="true"]')?.focus({preventScroll:!0});else if(n.key==="+"||n.key==="=")this.zoom(.62);else if(n.key==="-")this.zoom(1/.62);else if(n.key==="0")this.change(this.level);else if(n.key.startsWith("Arrow"))this.pan(n.key==="ArrowLeft"?1:n.key==="ArrowRight"?-1:0,n.key==="ArrowUp"?1:n.key==="ArrowDown"?-1:0,56),this.frame();else return;n.preventDefault()}},o),this.observer=new ResizeObserver(()=>this.frame()),this.observer.observe(this.svg),a.addEventListener("abort",()=>{this.observer.disconnect(),this.svg.replaceChildren()},{once:!0})}svg=document.getElementById("plan-drawing");dialog=Se("plan-dialog");selector=Se("plan-choice");pointers=new Map;gesture;centre=[0,0];span=202;level=7;selected=-1;landmark=-1;scale=1;location="";observer;show(e,t=0){const a=Ws(e);if(t>=1&&t<=7)this.change(t);else if(a>=0)this.change(it[a].level),this.pick(a,!0,!0);else if(!this.location||this.location!==e){const s=Vf[e]??e,o=qt.findIndex(n=>n.some(l=>l.view===s));this.change(o<0?7:o+1),o>=0&&this.pick(Do(o+1,s),!1,!1)}else this.frame();this.location=e,Se("plan-circles").querySelector('button[aria-pressed="true"]')?.focus({preventScroll:!0})}release(e){this.pointers.delete(e.pointerId),this.pointers.size||this.svg.classList.remove("dragging"),this.gesture=void 0}move(e){const t=this.pointers.get(e.pointerId);if(!t)return;const a=ho(e);this.gesture&&$s(a,this.gesture.start)>5&&(this.gesture=void 0);const s=[...this.pointers].find(([o])=>o!==e.pointerId)?.[1];if(s){const o=li(t,s),n=li(a,s);this.pan(n[0]-o[0],n[1]-o[1]),this.zoom(Math.max(1,$s(t,s))/Math.max(1,$s(a,s)),n)}else this.pan(a[0]-t[0],a[1]-t[1]),this.frame();this.pointers.set(e.pointerId,a)}pan(e,t,a=1){this.centre[0]-=e*this.scale*a,this.centre[1]-=t*this.scale*a}zoom(e,t){const a=Math.max(27,Math.min(918,this.span*e));if(t){const s=this.svg.getBoundingClientRect();this.pan(t[0]-s.x-s.width/2,t[1]-s.y-s.height/2,a/this.span-1)}this.span=a,this.frame()}change(e){this.level=e,this.selected=this.landmark=-1,this.centre=[0,0],this.span=this.manifest.levels[e-1].radius*2.34,this.svg.classList.remove("unmarked"),Se("plan-shading").setAttribute("aria-pressed","false"),this.svg.innerHTML=Kf(this.manifest,e);for(const[s,o]of qt[e-1].entries()){const n=document.createElementNS(ii,"g");n.setAttribute("class","plan-key"),n.setAttribute("data-site",String(s)),n.setAttribute("data-spot",o.view),n.innerHTML=`<path/><circle r="10"/><text y=".34em">${s+1}</text><title>${o.name}</title>`,this.svg.append(n)}for(const s of Se("plan-circles").querySelectorAll("[data-level]"))s.setAttribute("aria-pressed",String(Number(s.dataset.level)===e));const t=(s,o)=>o?`<optgroup label="${s}">${o}</optgroup>`:"",a=s=>it.map((o,n)=>o.level===e&&!!o.court===s?`<option value="h${n}">${ba(n)}${s?"":" · "+o.floors+" floors"+(o.stair?" · stair":o.wing?" · wing":"")}</option>`:"").join("");this.selector.innerHTML=`<option value="">${wo[e-1]} circle · overview</option>`+t("Places",qt[e-1].map((s,o)=>`<option value="s${o}">${o+1} · ${s.name}</option>`).join(""))+t("Silent houses",a(!0))+t("Residential plots",a(!1)),Se("plan-label").textContent=`${wo[e-1]} circle   ·   ${this.manifest.levels[e-1].height.toFixed(2)} m`,Se("plan-key-houses").hidden=e===7,Se("plan-key-court").hidden=e!==7,this.describe(),this.frame()}pick(e,t,a){this.svg.classList.remove("unmarked"),Se("plan-shading").setAttribute("aria-pressed","false"),this.selected=t?e:-1,this.landmark=t?-1:e,this.selector.value=(t?"h":"s")+e,this.describe();const s=qt[this.level-1][e];if(!t&&s.view==="prow-passage"){const o=Ee.prowWalk[0][0],n=Ee.prowWalk.at(-1)[0];this.centre=[(o+n)/2,0],this.span=n-o+68}else if(!t&&s.view==="hallows"&&this.manifest.terrain?.rathDinen){const n=this.manifest.terrain.rathDinen.fenHollen[0],l=Ee.defences.stewards[0]-34;this.centre=[(l+n)/2,0],this.span=n-l+59}else if(a||!t&&["lookout","stewards"].includes(s.view)){const[o,n]=t?it[e].box:s.location;this.centre=[o,n],this.span=t?76:this.level===7?139:123}this.frame()}describe(){const e=this.level-1,t=it[this.selected],a=qt[e][this.landmark],s=Ee.homes.filter(h=>h.level===this.level),o=Ee.vacant.filter(h=>h.level===this.level).length;Se("plan-name").textContent=t?ba(this.selected):a?.name??zs[e][0],Se("plan-reference").textContent=t?t.court?Ue:dt:a?.source??(e===6?"Book V.1  ·  Many Partings":Ue),Se("plan-explanation").textContent=t?wa(t):a?.text??zs[e][1],Se("plan-visit-title").textContent=t?"At the entrance":"View in 3D",Se("plan-roof").hidden=!t;const n=Se("plan-atlas");n.href=ni+(t?"?plot="+va(this.selected)+"#plots":e===6?"#citadel":"?circle="+this.level+"#levels"),n.textContent=(t?"Plot measurements":e===6?"Citadel survey":"Circle survey")+" ↗";let l=e===6?[["7","Wall towers"],["91.44 m","White Tower"]]:[[String(s.length),"Houses"],[String(o),"Silent courts"],[ri.format(s.reduce((h,d)=>h+xa(d),0))+" m²","Gross floors"]],r;const c=this.manifest.terrain?.rathDinen;if(t)l=[[t.box[2].toFixed(1)+" m","Frontage"],[t.box[3].toFixed(1)+" m","Depth"]],t.court||l.push([ri.format(xa(t))+" m²","Gross floors"]),r=t.court?"This court is excluded from residential capacity.":"The plot and number of storeys belong to the model. Floor area includes the wing where present.";else if(a?.view==="stewards"&&c){const[h,d]=Ee.defences.stewards,[,,f,p]=Ee.defences.tombs.find(u=>u[0]===h&&u[1]===d);l=[[f+" m","Frontage"],[p+" m","Depth"],[c.street.height+" m","Court"]],r="The plan follows the outer faces of the chamber. The steps and porch project into the court."}else if(c&&(a?.view==="hallows"||a?.view==="fen-hollen")){const{road:h,tombs:d}=c;l=[[h.length.toFixed(1)+" m","Descent"],[(h.from-h.to).toFixed(2)+" m","Drop"],[String(d),"Tombs"]],r="The descent is measured between the two gates. The paved street continues west to the court below the mountain."}else if(a?.view==="bastions"){const{flanks:h}=Ee.defences,d=Math.max(...h[0].map(([f,p])=>Math.hypot(f,p)))-this.manifest.levels[e].radius;l=[[String(h.length),"Bastions"],[d.toFixed(1)+" m","Projection"]],r="Projection measures how far the platform extends beyond the outer face of the wall."}else if(a?.view==="tower-passage"){const{radius:h}=Ee.defences.drums[0];l=[[(2*h).toFixed(1)+" m","Diameter"],[String(Ee.defences.drums.length),"Towers"]],r="The dashed line crosses the tower at wall-walk level. The count covers the forward towers of circles two through six."}if(Se("plan-figures").innerHTML=l.map(([h,d])=>`<div><dt>${d}</dt><dd>${h}</dd></div>`).join(""),Se("plan-method").textContent=r??(e===6?"The contours include projecting roofs. Dotted paths lead to the northern lodging and the prow.":"Choose a house on the drawing or in the list to see its frontage and roof. Plot lines follow the model’s wall faces."),this.svg.querySelectorAll(".selected").forEach(h=>h.classList.remove("selected")),this.svg.querySelector("#plan-ring")?.remove(),t){this.svg.querySelector('[data-plot="'+this.selected+'"]')?.classList.add("selected");const h=document.createElementNS(ii,"circle");h.setAttribute("id","plan-ring"),this.svg.append(h)}else a&&this.svg.querySelectorAll('[data-site="'+this.landmark+'"]').forEach(h=>h.classList.add("selected"))}frame(){if(!this.dialog.open)return;const{width:e,height:t}=this.svg.getBoundingClientRect();if(e<2||t<2)return;const a=this.scale=this.span/Math.min(e,t),s=Math.min(348,Math.max(-448,this.centre[0])),o=Math.min(348,Math.max(-348,this.centre[1]));this.centre=[s,o],this.svg.setAttribute("viewBox",[s-e*a/2,o-t*a/2,e*a,t*a].join(" "));const n=qt[this.level-1],l=e<440?.881:1,r=24*a*l,c=s+a*(e/2-21),h=n.findIndex(m=>m.view==="lookout"),d=h>=0&&c>80&&n[h].location[0]>c,f=s-a*(e/2-23),p=m=>this.level===6&&f<-90&&m.location[0]<f&&(m.view==="hallows"||m.view==="stewards"),u=n.map((m,b)=>d&&b===h?[c,Math.min(0,(c-89-r)*1.17)]:p(m)?[f,(m.view==="hallows"?-1:1)*1.58*r]:m.location),w=Yf(u,r);this.svg.querySelectorAll(".plan-key").forEach((m,b)=>{const[x,M]=w[b],y=a*l,z=m.querySelector("path");if(b===h&&d)z.setAttribute("d","M11 0h7m-3 -3 3 3-3 3");else if(p(n[b]))z.setAttribute("d","M-11 0h-7m3 -3-3 3 3 3");else{const[T,S]=u[b];z.setAttribute("d",$s(w[b],u[b])<y*10?"":`M0 0l${(T-x)/y} ${(S-M)/y}`)}m.setAttribute("transform",`translate(${x} ${M}) scale(${y})`)});const g=this.svg.querySelector("#plan-ring");if(g){const[m,b,x,M]=it[this.selected].box;g.setAttribute("cx",String(m)),g.setAttribute("cy",String(b)),g.setAttribute("r",String(Math.max(.5*Math.hypot(x,M)+1,13*a)))}const v=[1,2,5,10,20,50,100,200].filter(m=>m<=a*e*.225).pop()??1;Se("plan-bar").style.width=v/a+"px",Se("plan-distance").textContent=v+" m"}}const Qf={"gate-roof":"The watch above the iron gate can see the approach from the fields. The plain steel helm, leather strap and spear are conjectural.","cloth-market":"Bales of cloth reach the stalls on foot. The carriers follow a circuit through the market. The route and the method of binding the rolls are imagined.",pottery:"The trader under the awning turns between two customers. The cap gathers above a fitted band. Its cut and colour are conjectural.","guesthouse-steps":"Children play under the porch of the Old Guesthouse. The child here follows a ball thrown from the green. The particular game and clothing are imagined.","winged-helm":"In Book V, chapter 1, the Guards of the Citadel wear winged helmets and bear the White Tree and stars. The way the wings fasten to the helmet is inferred.",outthrust:"The Hill of Guard stands on a projecting knee of Mindolluin. A narrow shoulder connects the two at the height of the fifth wall. The glens, inclined beds and paths of fallen rock are an interpretation of that terrain.",bastions:"Towers and bastions protect the one entrance through the black outer wall. Here a pair of projecting works command the open road from either side. Their number, distance from the gate and curved fronts are inferred.","gate-gallery":"Walk up either stair to the roof of a watch tower. A hatch connects each roof to the rooms below. The arrangement of the stairs, shutters and stores is reconstructed.","bastion-watch":"The southern bastion opens onto the wall walk. From the gap between the merlons, the watch can see a cart on the approach. The openings and the equipment of the guards are inferred.","tower-passage":"The patrol passes through the foot of the watch chamber. The room above looks out over the next ward. Tolkien gives no plan of an intermediate tower.","playing-green":"Boys play among the pillars of the Old Guesthouse. Its two wings shelter a narrow green. The leather ball and the particular game are imagined.","lamp-shop":"Rath Celerdain takes its name from the lampwrights. Here a maker turns a lantern for a customer under a first-circle arcade. The workshop and its wares are reconstructed.",windlass:"The market well is conjectural. Two low steps bring the handle within reach. Each turn winds a length of rope equal to the circumference of the drum.","gate-porter":"The porter of Fen Hollen keeps a light in the little house beside the door. The chair, porch and exact place of the lodge are inferred.","silent-way":"From Fen Hollen the lane descends between old walls. Book V, chapters 4 and 7 describe stone balusters, columns and figures. The four bends and the second closed gate at the far end are reconstructed.","western-ramparts":"The Hallows stand on a narrow shoulder guarded by ramparts up to the precipice. Here the walls turn around individual tomb courts and meet separate ledges of the mountain.","stewards-porch":"The House of the Stewards stands apart in its own enclosure. Stone steps lead up to a door under a porch. The number of steps and the proportions of the order are inferred.",stewards:"A broad vaulted chamber holds rows of marble tables. Look up to see the light enter beneath the great dome. The sixteen high windows, floor pattern and wall carving are reconstructed.",effigies:"Figures lie with folded hands and their heads on stone pillows. One table near the door stands empty. The arrangement and the individual carvings are imagined.","north-row":"Two flights reach the upper household of House 294. This is one of 46 outside stairs distributed between lower dwellings. Their locations are reconstructed.",stalls:"Nine small traders face the street. The position of the stalls, the goods and the striped awnings are inferred.",well:"The stone curb and wooden winding drum stand at the southern end of the market. Their position and the arrangement of the winding gear are inferred.","wall-walk":"Seven towers stand at equal intervals along the wall in the account of the manuscript plan. This view looks towards one of them from the southern walk. The form of the tower and the lodgings inside the wall are inferred.","high-ledge":"From the north face of Mindolluin the Citadel stands clear of the mountain. The White Tower rises above the seven towers of its wall. The ledge and the farmland in the distance are reconstructed.","service-yards":"Here the houses of the sixth circle face a row of enclosed yards across the street. The yards and their service wings are inferred. They contribute no floor area to the housing estimate.",outwall:"The outer face of the wall is black and smooth. The pale stone on the wall walk, the form of its towers and their spacing are a reconstruction.",lampwrights:"In the first circle, Rath Celerdain leads straight to the Great Gate. Its name is the Street of Lampwrights. The workshop, sign and lanterns are conjectural.",arcade:"The stone houses of Minas Tirith are described as tall, with narrow streets between them. The galleries across the lanes are one way to fit dwellings over a public passage.","second-gate":"The second gate faces towards the south. The upward street then crosses the rock through the first of five arched passages. The flag, doors and landing are inferred.","third-gate":"The third gate faces towards the north. The next stretch of the street rises on the other side of the rock. The door leaves and jambs are a reconstruction.","fourth-gate":"Above the third gate the road alternates from side to side. The orientation of this gate follows that sequence. The precise angle and the housing below it are inferred.","fourth-street":"The main street continues between a gate in the south and the next ascent in the north. The row of shops in the fourth circle is an interpretation.","fifth-gate":"The fifth gate is turned towards the north in the alternating sequence. At the rear of the city, the height of its wall corresponds to the shoulder of rock.","fifth-street":"The fifth street passes through the rock on its way to the sixth gate. The stone façades, shops and openings are reconstructed.","sixth-gate":"The sixth gate faces towards the south. The Houses of Healing are on this side of the city. The arches that carry the rising road above the street are inferred.",greensward:"The greensward of the Houses of Healing lies behind the south wall, overlooking the Anduin. The walks, stone seats, lamps and tree species are inferred.",ward:"The Houses of Healing have a room from which a patient may look east. The two stone arches, chair, table and view from this particular floor are a reconstruction.",viaduct:"The last stretch of the climb enters the rock and is lit by lamps. The supporting arches and two bends under the paved summit are inferred.","seventh-plan":"The plan described in Sauron Defeated, “Many Partings” (p. 67), has seven towers at equal intervals. The court is seven hundred feet above the plain. The hall below the White Tower, the residence to the west and the hall of feasts to the north follow the text and the sketch described in Sauron Defeated. The other plots are inferred.",merethrond:"Christopher Tolkien describes a sketch in which the hall of feasts lies north of the Tower Hall. The dimensions of Merethrond, its buttresses and the roof lantern are inferred.",cloister:"The lodgings and covered walks south of the Tower Hall give a second approach to the forecourt. The form and use of this court are conjectural.","north-way":"The way from the Tower Hall to the northern lodging runs between high stone buildings and ends at a stair. The route here is reconstructed between the actual doorways.",mess:"The Guard has its own mess. It occupies a small building near the northern lodging in this reconstruction. Its exact address is unknown.","north-window":"Three high windows look north over the bend of the Anduin. The deep sill hides the view from a small observer on the floor. Hold Z to look towards the river. The distance to this reach is inferred from the map.","north-room":"The lodging is reached by a stair and has three deep windows towards the north. The beds, curtains, table and chairs follow the room described in Book V. The floor plan is inferred.",stores:"A long stair leads down from a door on the north side of the Tower. Below it, a wide lamp-lit passage has hatches opening into stores. The spacing of the vaults is inferred.","five-leagues":"Seen from above the eastern gate, the river at Osgiliath is about five leagues away. The line of sight follows the working map. Hold Z for a closer look at the broken crossing.",woods:"Across the Anduin, Ithilien lies between the river and the mountains. The groves in this valley are inferred from the geography and descriptions of the wooded land.",arrival:"The city stands on the Hill of Guard below Mindolluin. Frodo sees the pennons from Amon Hen in The Fellowship of the Ring, Book II, chapter 10. Their colours are inferred.",ridge:"The Hill of Guard is joined to Mindolluin by a narrow shoulder at the level of the fifth wall. The rock ledge above it and the bends in the road are reconstructed.",watch:"The western shoulder carries the road to the houses of the dead. Across the fields, the Anduin bends towards the Harlond. The exact slopes are reconstructed.",afterglow:"The plain white standard belongs to the Stewards. The many-sided lantern and crystal point are a reading of the tower seen by Pippin.",ascent:"An ancient way climbs Mindolluin from its southern foot. The path here follows the grade of the model. Its turns and individual stone steps are inferred.","high-field":"The Kings went to a high field below the mountain snows. The view down to the towers and the position on the southern spur inform this reconstruction of its edge.",seedling:"In the stony waste a single young White Tree will be found and taken to the City. This March scene imagines its appearance before the flowering. Its position in the field is conjectural.",mindolluin:"The White Mountains run west from Mindolluin. The relief, snow line and shape of the surrounding peaks are imagined.",townlands:"Pippin sees cultivated fields, orchards, drying kilns, granaries, livestock pens and cattle sheds. The layout of this working yard and its buildings is a reconstruction.",brook:"Many small streams descend from the uplands through the Pelennor to Anduin. Their courses, the bridge on this road and the openings through the outer wall are inferred.","south-road":"Covered wains use the paving. To the east runs a green riding strip, then a low wall. The widths of the two lanes and the pattern of traffic are inferred.",tenements:"An outside stair gives access to a separate upper dwelling. The upper rooms, extensions and stair layouts are part of the housing estimate. Tolkien gives no census for the city.",vaults:"These sheltered yards occupy the reconstructed western ends of the lower circles. Their buildings are outside the estimate for residential floor area.",approach:"Pippin and Gandalf see farmland, folds and orchards inside the Rammas. This approach follows the road from Osgiliath.",gate:"The outer face of the first wall is dark, smooth and hard. The Great Gate faces east. Iron doors roll open on steel posts. The paired towers, carved figures and silver relief are a reconstruction.",threshold:"The first circle passes across the foot of the great rock. Only the five higher streets enter tunnels. The ironwork follows the description of the doors in Book V, chapter 4.",lookout:"A stone seat stands below the sill at the eastern end of the battlement. From this height the Great Gate and the three roads draw together below the viewer.",terraces:"The second gate faces partly south, the third partly north. The way alternates as it ascends, cutting through the rock. The gradients and exact turns are inferred.",citadel:"The Court of the Fountain lies before the doors of the Tower Hall. The plan described in Sauron Defeated, “Many Partings”, places seven towers at equal intervals around the highest circle, one beside the gate.",palace:"The arrangement follows the text and published accounts of Tolkien’s rough Citadel plan. The exact building footprints and the profiles of the roofs are inferred.","high-court":"A guard stands at either side of the Hall entrance. The book describes the guards and the great doors. The arcaded porch is reconstructed.",anor:"The secret room beneath the summit has narrow windows. Unfinished Tales, Part IV, “The Palantíri”, describes low round tables of black marble with a hollow for the stone. The vault, floor hatch and size of this stone are inferred.",throne:"The empty throne is raised above the plain black seat of the Steward. Figures of the kings stand between black marble pillars. Many-coloured strands cross the white pavement beneath the gold vault (V.1, corrected text).","kings-house":"The royal residence stands behind the Tower Hall. Merethrond lies north of it. The roof lantern, windows and small courts are interpretations.",tree:"The old White Tree still stands by the fountain, leafless, with a broken branch over the water. The new sapling comes later, in Book VI, chapter 5.","seventh-gate":"The east-facing gate bears the head of a crowned king. The carving here borrows the swept wings and high crown from Tolkien’s sketch in Letter 211.","prow-passage":"Follow the dark bands through the arch south of the Seventh Gate. They lead around the cutting to the stone seat at the prow. The position and form of this small gate are inferred.",prow:"The edge of the rock projects east like a ship’s keel. Five lower streets pass through it. The first circle remains open across its foot.",healing:"The wards and their lawns lie on the south of the sixth circle, close to the Citadel gate. The garden looks south and east, as in Book VI, chapter 5.",hallows:"The Silent Street runs west among pale domes and stone figures. The House of the Stewards has a great dome. The ribbing and the individual tomb sites are inferred.","fen-hollen":"A porter keeps the Closed Door in the rear wall of the sixth circle. Beyond it, a winding road descends towards the tombs.",shoulder:"The neck joining the city hill to the mountain rises to the height of the fifth wall. Its exposed rock faces and the turns of the road are reconstructed.","west-walls":"The upper two walls close behind the Citadel. The lower five end against the hill in this interpretation of the western slope.","south-walls":"The south side reveals the staggered gates and rising streets. The spacing of buildings and height of each intermediate terrace are estimates.",track:"A farm lane winding through the townlands of Minas Tirith. The groves and orchards follow the description of the Pelennor. The wheel tracks and the bend in the lane are imagined.",orchard:"Pippin sees orchards, pastures and homesteads within the outer defences. The planting, track and individual farms are reconstructed.",riverbank:"The crossing at Osgiliath lies northeast of Minas Tirith. The width of the river, gravel bars and trees are inferred.",pelennor:"The wall around the Pelennor encloses an inhabited landscape. Its course follows the working map and the distances in the opening of Book V.",anduin:"Osgiliath occupies both banks of the Anduin. The city is shown after the loss of the last bridge in 3018. The street plan is reconstructed.",causeway:"The road from Osgiliath passes between two towers in the Rammas Echor. The model puts them four leagues from the Great Gate.",osgiliath:"Boromir recalls the destruction of the last bridge. Broken approaches and surviving piers are inferred. The Dome of Stars had already fallen centuries earlier.",harlond:"The port lies outside the southern wall of the Pelennor, where the river runs closest to the city. Its wharves, hoists and boats are reconstructed.",overhead:"Seven walls ascend towards the Citadel. The level of the highest court and the rise of the White Tower follow the text. The radii are estimates.",front:"The Great Gate faces east. The keel divides the circles above the first and reaches from the Citadel towards the opening in the outer wall.",alley:"This street is an example of how narrow houses with shared walls, upper dwellings, court wings and outdoor stairs could fit inside the first circle.",market:"The shops and stalls are an imagined market in the third circle. The arches leave the route between gates clear.",potters:"The workshops and their wares are an interpretation of everyday life in the city. Their location is conjectural.",fountain:"A reconstructed wayside basin on the lower avenue. The fountain beside the White Tree stands much higher, inside the Citadel.","paved-way":"The second gate faces partly south, the third partly north. This view follows the climb to the third gate. The vaulted shops and chambers under the stairs are inferred.",stables:"These country stables are reconstructed from the description of the Pelennor. The stalls used by the riders in Book V are inside the sixth circle.",guesthouse:"The Old Guesthouse stands on Lampwrights’ Street in the first circle. The two wings embrace a small lawn. The proportions of the court are inferred.",messengers:"Shadowfax is taken to the sixth-circle stables, near the lodgings for messengers. Their precise location along this street is inferred."};function ci(i){const e=i.reference.match(/^(ROTK|FOTR|TTT)-([IV]+)\.(\d+)$/),t=e?(e[1]==="ROTK"?"The Return of the King":e[1]==="TTT"?"The Two Towers":"The Fellowship of the Ring")+" · Book "+e[2]+", chapter "+e[3]:i.reference==="HoME-IX"?"Sauron Defeated · Many Partings":i.reference==="tolkien-1948"?"Tolkien’s working map of Gondor":"Reconstructed location",a=it[Ws(i.id)];return a?[t,a.court?wa(a):wa(a)+". The model gives this plot "+Math.round(xa(a))+" m² of gross floor area. Its address and form are inferred."]:[t,Qf[i.id]??i.subtitle]}const hi=i=>i.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim(),j=i=>{const e=document.getElementById(i);if(!e)throw new Error(`Missing interface element: ${i}`);return e};function xo(i,e,t){j("loading").hidden=!0,j("fatal-error").hidden=!1,j("error-title").textContent=i,j("error-description").textContent=e,j("retry-button").onclick=t,j("retry-button").focus()}class Zf{constructor(e){this.app=e;const t={signal:this.abort.signal};this.cityPlan=new Xf(e.manifest,s=>this.navigate(s),this.abort.signal),e.addEventListener("progress",s=>{const{value:o,message:n}=s.detail,l=Math.round(o*100);j("loading-fill").style.width=`${l}%`,j("loading-percent").textContent=`${l}%`,j("loading-message").textContent=n,document.querySelector("[role=progressbar]").setAttribute("aria-valuenow",String(l))},t),e.addEventListener("ready",()=>{j("loading").classList.add("complete"),this.loadingTimer=window.setTimeout(()=>j("loading").hidden=!0,750),j("scene-status").textContent="PREPARING FLIGHT"},t),e.addEventListener("flightready",()=>{j("scene-status").textContent="EXPLORING GONDOR"},t),e.addEventListener("notice",s=>{const{message:o,retry:n}=s.detail;this.toast(o,n)},t),e.addEventListener("fatal",s=>{const{title:o,message:n,retry:l}=s.detail;xo(o,n,l)},t),e.addEventListener("viewchange",s=>this.view(s.detail),t),e.addEventListener("settingschange",()=>this.settings(),t),e.addEventListener("dispose",()=>this.dispose(),t),e.flight.addEventListener("modechange",()=>this.mode(),t),e.flight.addEventListener("lockchange",()=>this.mode(),t),e.flight.addEventListener("speedchange",()=>{j("flight-speed").value=String(Math.round(e.flight.speed)),j("speed-value").textContent=`${Math.round(e.flight.speed)} m/s`},t),document.querySelectorAll("[data-dialog]").forEach(s=>s.onclick=()=>this.open(s.dataset.dialog)),document.querySelectorAll(".close-dialog").forEach(s=>s.onclick=()=>s.closest("dialog").close()),document.querySelectorAll("dialog").forEach(s=>{s.addEventListener("close",()=>{e.flight.orbit.enabled=e.flight.mode==="helicopter"&&!document.querySelector("dialog[open]")},t),s.addEventListener("click",o=>{const n=s.getBoundingClientRect();o.target===s&&(o.clientX<n.left||o.clientX>n.right||o.clientY<n.top||o.clientY>n.bottom)&&s.close()},t)}),j("mode-helicopter").onclick=()=>e.flight.setMode("helicopter"),j("mode-drone").onclick=()=>{e.flight.setMode("drone"),e.flight.capture()},j("capture-button").onclick=()=>void e.flight.capture(),j("reset-button").onclick=()=>this.navigate("arrival"),j("home-link").onclick=s=>{s.preventDefault(),this.navigate("arrival")},j("overhead-button").onclick=()=>this.navigate("overhead"),j("places-overhead").onclick=()=>{this.closeDialogs(),this.navigate("overhead")},j("explore-button").onclick=()=>this.open("places-dialog"),j("lens-toggle").onclick=()=>e.flight.magnify(!e.flight.magnified),e.flight.addEventListener("lenschange",()=>{j("lens-toggle").setAttribute("aria-pressed",String(e.flight.magnified))},t),window.addEventListener("keyup",s=>{s.code==="KeyZ"&&e.flight.magnify(!1)},t),j("previous-place").onclick=()=>this.browse(-1),j("next-place").onclick=()=>this.browse(1),j("hide-hud").onclick=()=>this.hud(!1),j("restore-hud").onclick=()=>this.hud(!0),j("tour-start").onclick=()=>e.startTour(),j("defences-tour").onclick=()=>{this.closeDialogs(),e.startTour("defences")},j("tour-pause").onclick=()=>e.pauseTour(!e.tour?.paused),j("tour-exit").onclick=()=>e.stopTour(),j("tour-prev").onclick=()=>e.stepTour(-1),j("tour-next").onclick=()=>e.stepTour(1),e.addEventListener("tourchange",()=>this.tourControls(),t),window.addEventListener("pointermove",()=>{e.tour&&!e.tour.paused&&this.revealTour()},t),j("photo").onclick=()=>void this.photograph(),j("light-toggle").onclick=()=>this.light($t[($t.indexOf(e.options.light)+1)%$t.length]);for(const s of $t)j(`preset-${s}`).onclick=()=>this.light(s);for(const[s,o]of[["adaptive","adaptive"],["use-optics","optics"]]){const n=j(s);n.onchange=()=>e.setFilm({[o]:n.checked})}const a=j("exposure");a.oninput=()=>e.setFilm({exposure:a.valueAsNumber}),a.ondblclick=()=>e.setFilm({exposure:0}),document.querySelectorAll("input[name=quality]").forEach(s=>s.onchange=()=>e.setQuality(s.value)),j("resolution-scale").oninput=s=>e.setResolution(Number(s.target.value)/100),j("flight-speed").oninput=s=>e.flight.setSpeed(Number(s.target.value)),j("show-performance").onchange=s=>{e.options.performance=s.target.checked,e.save(),this.settings()},j("show-labels").onchange=s=>{e.options.labels=s.target.checked,e.save(),this.settings()},j("motion-toggle").onchange=s=>e.setReducedMotion(s.target.checked),j("map-toggle").onclick=()=>{const s=j("map-content").hidden;j("map-content").hidden=!s,j("map-toggle").classList.toggle("active",s),j("map-toggle").setAttribute("aria-expanded",String(s)),j("map-toggle").setAttribute("aria-label",`${s?"Collapse":"Expand"} the map`)},j("toast-close").onclick=()=>{this.recoveries.shift(),this.recoveries.length?this.toast(this.recoveries[0].message):j("toast").hidden=!0},j("fullscreen-button").hidden=!document.fullscreenEnabled,j("fullscreen-button").onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{this.toast("Fullscreen is unavailable in this browser window.")}},document.addEventListener("fullscreenchange",()=>j("fullscreen-button").setAttribute("aria-label",document.fullscreenElement?"Leave fullscreen":"Enter fullscreen"),t),j("benchmark-button").onclick=()=>void this.benchmark(),window.addEventListener("keydown",s=>this.key(s),t),window.addEventListener("hashchange",()=>{const s=location.hash.slice(1);(Ws(s)>=0||e.manifest.viewpoints.some(o=>o.id===s))&&e.visit(s)},t),this.places(),this.map(),this.markers(),this.settings(),this.view(e.currentView),this.mode(),this.hud(new URLSearchParams(location.search).get("hud")!=="off"),document.querySelectorAll("*").forEach(s=>{(s.onclick||s.onchange||s.oninput)&&this.controls.add(s)}),e.onFrame=()=>this.frame()}direction=new F;projected=new F;pins=[];accepted=[];pinView=new he;lastPinView=new he;pinWidth=0;pinHeight=0;lastReadout=0;toastTimer=0;loadingTimer=0;tourTimer=0;recoveries=[];abort=new AbortController;controls=new Set;generated=[];disposed=!1;cityPlan;dispose(){if(!this.disposed){this.disposed=!0,this.abort.abort(),clearTimeout(this.toastTimer),clearTimeout(this.loadingTimer),clearTimeout(this.tourTimer),document.body.classList.remove("touring"),j("tour-controls").hidden=!0;for(const e of this.controls)e.onclick=null,e.onchange=null,e.oninput=null,e.ondblclick=null;this.controls.clear(),j("retry-button").onclick=null;for(const e of this.generated)e.remove();this.generated.length=0,this.pins.length=0,this.recoveries.length=0,this.app.onFrame=()=>{}}}revealTour(){const e=j("tour-controls");e.classList.remove("faded"),clearTimeout(this.tourTimer),this.app.tour?.paused||(this.tourTimer=window.setTimeout(()=>e.classList.add("faded"),2100))}tourControls(){const e=this.app.tour,t=j("tour-controls"),a=t.hidden;if(document.body.classList.toggle("touring",!!e),t.hidden=!e,!e){clearTimeout(this.tourTimer);const o=new URL(location.href);o.searchParams.delete("tour"),o.searchParams.delete("view"),o.hash=this.app.currentView.id,this.updateURL(o),this.app.canvas.focus({preventScroll:!0});return}a&&this.app.canvas.focus({preventScroll:!0});const s=e.paused?"Resume":"Pause";j("tour-pause").setAttribute("aria-label",s+" tour"),j("tour-pause").title=s+" (Space)",document.getElementById("tour-icon").setAttribute("href",e.paused?"#i-play":"#i-pause"),a&&document.body.classList.contains("hud-hidden")?t.classList.add("faded"):this.revealTour()}openPlan(e){this.open("plan-dialog",e)}open(e,t=0){if(this.app.stopTour(),this.closeDialogs(),this.app.flight.stop(!0),this.app.flight.orbit.enabled=!1,e==="places-dialog"){const a=j("place-search");a.value="",this.filterPlaces("")}e==="plan-dialog"&&!j("map-content").hidden&&j("map-toggle").click(),j(e).showModal(),e==="plan-dialog"&&this.cityPlan.show(this.app.currentView.id,t),e==="places-dialog"&&(matchMedia("(pointer:fine)").matches&&j("place-search").focus({preventScroll:!0}),j("places-list").querySelector('button[aria-current="true"]')?.scrollIntoView({block:"nearest"}))}closeDialogs(){document.querySelectorAll("dialog[open]").forEach(e=>e.close())}navigate(e){this.app.visit(e);const t=new URL(location.href);t.searchParams.delete("view"),t.searchParams.delete("plan"),t.hash=e,this.updateURL(t)}updateURL(e){try{history.replaceState(null,"",e.href)}catch{}}light(e){this.app.setLight(e);const t=new URL(location.href);t.searchParams.has("light")&&(t.searchParams.set("light",e),this.updateURL(t))}browse(e){const t=this.app.currentView.id,a=Ws(t);if(a>=0){const n=va((a+e+it.length)%it.length);this.navigate(n+(t.endsWith("-roof")?"-roof":""));return}const s=this.app.manifest.viewpoints,o=s.indexOf(this.app.currentView);this.navigate(s[o<0?e<0?s.length-1:0:(o+e+s.length)%s.length].id)}hud(e){document.body.classList.toggle("hud-hidden",!e),j("restore-hud").hidden=e,!e&&document.activeElement!==this.app.canvas&&this.app.canvas.focus({preventScroll:!0})}async photograph(){const e=j("photo");if(!(e.disabled||!this.app.ready)){e.disabled=!0,e.setAttribute("aria-busy","true");try{const t=await this.app.photograph();if(this.disposed)return;const a=URL.createObjectURL(t),s=document.createElement("a");s.href=a,s.download=`Minas-Tirith-${this.app.currentView.id}-${this.app.options.light}.png`,document.body.append(s),s.click(),s.remove(),window.setTimeout(()=>URL.revokeObjectURL(a),3e4),this.toast(`PNG · ${this.app.canvas.width} × ${this.app.canvas.height}`)}catch(t){this.disposed||this.toast(t instanceof Error?t.message:"Could not save this view.")}finally{e.disabled=!1,e.removeAttribute("aria-busy")}}}key(e){if(xr(e.target)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]"))return;const t=e.code;if(!e.repeat){if(t==="KeyV"){e.preventDefault(),this.app.tour?this.app.stopTour():this.app.startTour();return}if(this.app.tour){if(t==="KeyH"){e.preventDefault();const a=j("tour-controls");a.classList.contains("faded")?this.revealTour():(clearTimeout(this.tourTimer),this.app.canvas.focus({preventScroll:!0}),a.classList.add("faded"));return}if(t==="Space"){e.preventDefault(),this.app.pauseTour(!this.app.tour.paused);return}if(t==="BracketRight"||t==="BracketLeft"){e.preventDefault(),this.app.stepTour(t==="BracketRight"?1:-1);return}if(t==="KeyP"){e.preventDefault(),this.photograph();return}if(["Tab","ShiftLeft","ShiftRight","Enter"].includes(t))return;if(this.app.stopTour(),t==="Escape"){e.preventDefault();return}}t==="KeyZ"?(e.preventDefault(),this.app.flight.magnify(!0)):t==="Escape"&&this.app.flight.magnified?this.app.flight.magnify(!1):t==="Digit1"?(e.preventDefault(),this.app.flight.setMode("helicopter")):t==="Digit2"?(e.preventDefault(),this.app.flight.setMode("drone"),this.app.flight.capture()):t==="KeyR"?(e.preventDefault(),this.navigate("arrival")):t==="KeyO"?(e.preventDefault(),this.navigate("overhead")):t==="KeyH"?(e.preventDefault(),this.hud(document.body.classList.contains("hud-hidden"))):t==="KeyM"?(e.preventDefault(),e.shiftKey?this.openPlan(0):j("map-toggle").click()):t==="KeyP"?(e.preventDefault(),this.photograph()):t==="KeyL"?(e.preventDefault(),j("light-toggle").click()):t==="BracketRight"||t==="BracketLeft"?(e.preventDefault(),this.browse(t==="BracketRight"?1:-1)):t==="KeyG"?(e.preventDefault(),this.open("places-dialog")):e.key==="?"&&(e.preventDefault(),this.open("help-dialog"))}}filterPlaces(e){j("defences-tour").hidden=!!e.trim();const t=hi(e).split(/\s+/);let a=0;for(const s of j("places-list").querySelectorAll("[data-view]"))s.hidden=!t.every(o=>s.dataset.search.includes(o)),s.hidden||a++;j("places-count").textContent=String(a),j("no-places").hidden=a>0}places(){const e=j("places-list"),t={arrival:"Across the Pelennor",gate:"First circle",terraces:"The terraced city",citadel:"Seventh circle",tree:"Court of the Fountain",healing:"Sixth circle · reconstructed",hallows:"The Silent Street · reconstructed","fen-hollen":"Sixth circle · reconstructed",shoulder:"Behind the Citadel",pelennor:"Beyond the outer wall",anduin:"Toward Osgiliath",alley:"A reconstructed street",approach:"Across the Pelennor","paved-way":"Second circle"},a=this.app.manifest.viewpoints,s=5,o=Math.ceil(a.length/s),n=new URL(Zt("textures/views.webp"),document.baseURI);e.style.setProperty("--atlas",`url("${n.href}")`),j("places-count").textContent=String(a.length);const l=j("place-search");l.oninput=()=>this.filterPlaces(l.value),l.addEventListener("keydown",r=>{r.key==="Enter"&&e.querySelector("button:not([hidden])")?.click()},{signal:this.abort.signal});for(const[r,c]of a.entries()){const h=document.createElement("button");h.className="place-button",h.dataset.view=c.id;const d=document.createElement("span");d.className="place-number",d.textContent=String(r+1).padStart(2,"0");const f=document.createElement("span");f.className="place-name",f.append(c.title);const p=document.createElement("small");p.textContent=t[c.id]||c.subtitle,f.append(p);const u=document.createElementNS("http://www.w3.org/2000/svg","svg");u.setAttribute("viewBox","0 0 24 24"),u.setAttribute("aria-hidden","true");const w=document.createElementNS("http://www.w3.org/2000/svg","use");w.setAttribute("href","#i-chev"),u.append(w);const g=document.createElement("span");g.className="place-preview",g.setAttribute("aria-hidden","true"),g.style.backgroundSize=`${s*100}% ${o*100}%`,g.style.backgroundPosition=`${r%s*100/(s-1)}% ${Math.floor(r/s)*100/Math.max(1,o-1)}%`,h.dataset.search=hi([c.id,c.title,c.subtitle,c.category,t[c.id],ci(c)[1]].join(" ")),h.append(g,d,f,u),h.onclick=()=>{this.closeDialogs(),this.navigate(c.id)},e.append(h),this.generated.push(h)}}map(){const e=document.getElementById("map-rings");for(const t of this.app.manifest.levels){const a=t.radius,s=this.app.manifest.terrain?.westernWalls?.filter(c=>c.level===t.id),o=s?.find(c=>c.side==="north")?.angle??-2.28,n=s?.find(c=>c.side==="south")?.angle??2.28,l=c=>`${a*Math.cos(c)} ${a*Math.sin(c)}`,r=document.createElementNS("http://www.w3.org/2000/svg","path");r.setAttribute("d",t.id>=6?`M${a} 0 A${a} ${a} 0 1 1 ${-a} 0 A${a} ${a} 0 1 1 ${a} 0`:`M${l(o)} A${a} ${a} 0 1 1 ${l(n)}`),r.setAttribute("class","map-level"),e.append(r),this.generated.push(r)}}markers(){for(const e of this.app.manifest.landmarks){const t=document.createElement("button");t.className="landmark-pin",t.hidden=!0;const a=document.createElement("span");a.textContent=e.name,t.append(a),t.setAttribute("aria-label",`Visit ${e.name}`),t.onclick=()=>this.navigate(e.viewpoint),j("landmark-pins").append(t),this.generated.push(t),this.pins.push({node:t,point:new F().fromArray(e.position),width:0,x:0,y:0})}}placePins(){const{canvas:e,camera:t,collision:a}=this.app,s=e.clientWidth,o=e.clientHeight;if(!a.ready||!s||!o||document.body.classList.contains("hud-hidden")||(this.pinView.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),s===this.pinWidth&&o===this.pinHeight&&this.lastPinView.equals(this.pinView)))return;if(!this.pinWidth){for(const l of this.pins)l.node.hidden=!1;for(const l of this.pins)l.width=l.node.offsetWidth}this.lastPinView.copy(this.pinView),this.pinWidth=s,this.pinHeight=o;const n=this.accepted;n.length=0;for(const l of this.pins){const r=this.projected.copy(l.point).applyMatrix4(this.pinView),c=(r.x*.5+.5)*s,h=(-r.y*.5+.5)*o-20,d=t.position.distanceToSquared(l.point),f=r.z>(t.reversedDepth?0:-1)&&r.z<1&&d<3500**2&&d>4&&h>Math.min(108,o*.24)&&h<o-Math.min(s<700?209:143,o*.33)&&c>l.width*.5+12&&c<s-l.width*.5-12&&!n.some(p=>Math.abs(c-p.x)<(l.width+p.width)*.5+12&&Math.abs(h-p.y)<61)&&!a.occluded(t.position,l.point);l.node.hidden=!f,f&&(l.x=c,l.y=h,n.push(l),l.node.style.left=c+"px",l.node.style.top=h+"px")}}description(){const e=this.app.currentView,t=this.app.options.light==="night";j("view-description").textContent=t&&e.id==="riverbank"?"Moonlight among the reeds of the western bank":t&&e.id==="afterglow"?"Stars above the Tower of Ecthelion":e.subtitle}view(e){j("view-title").textContent=e.title,j("tour-title").textContent=e.title,this.app.tour&&(j("tour-prev").disabled=this.app.tour.index<=0,j("tour-next").disabled=this.app.tour.index>=this.app.tour.shots.length-1),this.description();const t=Ws(e.id),a=it[t],s=a?t+1:this.app.manifest.viewpoints.findIndex(c=>c.id===e.id)+1,o=a?it.length:this.app.manifest.viewpoints.length;j("shot-index").textContent=String(s).padStart(2,"0"),j("shot-total").textContent=String(o),j("explore-button").setAttribute("aria-label",`${a?"Plot":"View"} ${s} of ${o}. Choose a place`);const[n,l]=ci(e);j("source-heading").textContent=e.title+"  ·  "+n,j("source-text").textContent=l;const r={outthrust:"THE WHITE MOUNTAINS · EASTERN FACE",bastions:"FIRST CIRCLE · THE CITY WALL","gate-gallery":"FIRST CIRCLE · GATE TOWERS","gate-roof":"FIRST CIRCLE · THE GREAT GATE","cloth-market":"THIRD CIRCLE · THE MARKET",pottery:"THIRD CIRCLE · THE POTTERS’ ROW","guesthouse-steps":"FIRST CIRCLE · OLD GUESTHOUSE","winged-helm":"THE CITADEL · THE TUNNEL","bastion-watch":"FIRST CIRCLE · SOUTHERN BASTION","tower-passage":"SECOND CIRCLE · NORTHERN WALL","playing-green":"FIRST CIRCLE · OLD GUESTHOUSE","lamp-shop":"FIRST CIRCLE · RATH CELERDAIN",windlass:"THIRD CIRCLE · MARKET WELL","gate-porter":"SIXTH CIRCLE · FEN HOLLEN","silent-way":"THE HALLOWS · WESTERN ROAD","western-ramparts":"MINDOLLUIN · THE SHOULDER","stewards-porch":"RATH DÍNEN · THE WEST COURT",stewards:"RATH DÍNEN · THE GREAT DOME",effigies:"THE HOUSE OF THE STEWARDS","high-ledge":"MINDOLLUIN · NORTHERN LEDGE","service-yards":"SIXTH CIRCLE · SERVICE COURTS","north-row":"FIRST CIRCLE · HOUSE 294","wall-walk":"THE CITADEL · SOUTHERN WALL",well:"THIRD CIRCLE · SOUTH OF THE MARKET",stalls:"THIRD CIRCLE · THE MARKET",lampwrights:"FIRST CIRCLE · THE ARCADE",arcade:"FIRST CIRCLE · CROSS LANE","second-gate":"SECOND CIRCLE · SOUTH","third-gate":"THIRD CIRCLE · NORTH","fourth-gate":"FOURTH CIRCLE · SOUTH","fourth-street":"FOURTH CIRCLE · THE SHOPS","fifth-gate":"FIFTH CIRCLE · NORTH","fifth-street":"FIFTH CIRCLE · THE SHOPS","sixth-gate":"SIXTH CIRCLE · SOUTH",ward:"SIXTH CIRCLE · HOUSES OF HEALING",viaduct:"SIXTH CIRCLE · THE ASCENT","seventh-plan":"THE CITADEL · NORTH AT TOP",merethrond:"THE CITADEL · HALL OF FEASTS",cloister:"THE CITADEL · SOUTH COURT","north-way":"THE CITADEL · NORTHERN LANE",mess:"THE CITADEL · THE GUARD",outwall:"FIRST CIRCLE · THE OUTER FACE",greensward:"SIXTH CIRCLE · THE GARDEN","north-window":"THE CITADEL · LOOKING NORTHEAST","north-room":"THE CITADEL · NORTHERN LODGING",stores:"THE CITADEL · BENEATH THE TOWER","five-leagues":"EASTERN BATTLEMENT · NORTHEAST",woods:"ITHILIEN · THE EAST BANK",arrival:"ACROSS THE PELENNOR",watch:"THE HILL OF GUARD",afterglow:"ABOVE THE PELENNOR",ridge:"MINDOLLUIN · NORTHWEST OF THE CITY",anor:"THE WHITE TOWER · UNDER THE SUMMIT",track:"THE PELENNOR · ORCHARD LANE",townlands:"THE PELENNOR · FARMLAND",brook:"THE PELENNOR · THE HARBOUR ROAD","south-road":"THE PELENNOR · SOUTH OF THE GATE",tenements:"FIRST CIRCLE · UPPER DWELLINGS",vaults:"SECOND CIRCLE · WESTERN YARDS",mindolluin:"THE WHITE MOUNTAINS",causeway:"THE RAMMAS ECHOR",osgiliath:"THE RIVER CROSSING",harlond:"THE LOWER ANDUIN",orchard:"THE PELENNOR",riverbank:"THE ANDUIN",palace:"THE CITADEL",guesthouse:"FIRST CIRCLE · RATH CELERDAIN",messengers:"SIXTH CIRCLE · THE RIDERS’ LODGINGS","seventh-gate":"SEVENTH CIRCLE · THE CITADEL GATE","prow-passage":"SEVENTH CIRCLE · THE SOUTH POSTERN",prow:"SEVENTH CIRCLE · THE EASTERN BATTLEMENT",throne:"SEVENTH CIRCLE · THE TOWER HALL","high-court":"SEVENTH CIRCLE · THE HIGH COURT","kings-house":"SEVENTH CIRCLE · ROYAL RESIDENCE",citadel:"SEVENTH CIRCLE · THE CITADEL",tree:"SEVENTH CIRCLE · THE WHITE TREE",gate:"FIRST CIRCLE · THE GREAT GATE",healing:"SIXTH CIRCLE · SOUTHERN GARDENS",hallows:"THE HALLOWS · RATH DÍNEN","fen-hollen":"SIXTH CIRCLE · FEN HOLLEN",shoulder:"THE HILL OF GUARD · RATH DÍNEN",pelennor:"GONDOR · THE PELENNOR",anduin:"GONDOR · THE VALES OF ANDUIN",alley:"FIRST CIRCLE · RECONSTRUCTED STREET","west-walls":"THE HILL OF GUARD · NORTH","south-walls":"THE HILL OF GUARD · SOUTH",market:"THIRD CIRCLE · MARKET SQUARE",potters:"THIRD CIRCLE · THE WORKSHOPS",fountain:"FIRST CIRCLE · THE GATE AVENUE","paved-way":"SECOND CIRCLE · THE PAVED WAY",approach:"GONDOR · THE ROAD FROM THE EAST",stables:"GONDOR · PELENNOR STABLES"};j("view-region").textContent=a?"CIRCLE "+Si[a.level-1]+" · "+(e.id.endsWith("-roof")?"ROOFLINE":"STREET LEVEL"):r[e.id]||"GONDOR · THIRD AGE 3019",document.querySelectorAll("[data-view]").forEach(c=>c.setAttribute("aria-current",String(c.dataset.view===e.id)))}mode(){const e=this.app.flight.mode==="drone",t=this.app.flight.locked;document.body.classList.toggle("drone-mode",e),j("mode-helicopter").classList.toggle("active",!e),j("mode-helicopter").setAttribute("aria-pressed",String(!e)),j("mode-drone").classList.toggle("active",e),j("mode-drone").setAttribute("aria-pressed",String(e)),j("capture-button").hidden=!e||t,j("reticle").hidden=!e||!t,j("capture-hint").hidden=!e||!t,j("speed-control").hidden=!e,j("mode-instruction").innerHTML=e?"W A S D to move <span>·</span> Q / E down & up <span>·</span> Shift to accelerate":"Drag to orbit <span>·</span> Scroll to approach <span>·</span> Right-drag to pan"}settings(){const e=this.app.options;this.description(),j("light-label").textContent=e.light.charAt(0).toUpperCase()+e.light.slice(1),j("light-toggle").setAttribute("aria-description",`Current light is ${e.light}. Press L to switch.`);const t=j(`preset-${e.light}`).querySelector("use");j("light-icon").setAttribute("href",t.href.baseVal);for(const s of $t){const o=j(`preset-${s}`);o.classList.toggle("selected",e.light===s),o.setAttribute("aria-pressed",String(e.light===s))}document.querySelectorAll("input[name=quality]").forEach(s=>s.checked=s.value===e.quality),j("quality-description").textContent=e.quality==="high"?"More distant architectural detail, larger shadows, and ambient occlusion.":e.quality==="low"?"The complete city with simpler buildings and lighter shadows.":"Detailed nearby streets, soft shadows, and ambient occlusion.",j("resolution-scale").value=String(Math.round(e.resolution*100)),j("resolution-value").textContent=`${Math.round(e.resolution*100)}%`,j("show-performance").checked=e.performance,j("performance").hidden=!e.performance,j("show-labels").checked=e.labels,j("landmark-pins").hidden=!e.labels,j("motion-toggle").checked=e.reducedMotion,j("adaptive").checked=e.adaptive,j("use-optics").checked=e.optics,j("use-optics").disabled=e.quality==="low",j("exposure").value=String(e.exposure),j("exposure-value").textContent=(e.exposure>0?"+":"")+e.exposure.toFixed(1)+" EV";const a=this.app.pipeline.targetSamples;j("render-description").textContent=(e.adaptive?"Lower resolution in motion. ":"Fixed resolution. ")+(a>1?`${a} samples per pixel at rest.`:"Single frame rendering. Lens effects are off in Performance mode.")}toast(e,t){t&&!this.recoveries.some(o=>o.retry===t)&&this.recoveries.push({message:e,retry:t});const a=this.recoveries[0];clearTimeout(this.toastTimer),j("toast").hidden=!1,j("toast-message").textContent=a?`${a.message}${this.recoveries.length>1?` (${this.recoveries.length} files to retry.)`:""}`:e;const s=j("toast-action");s.hidden=!a,s.onclick=async()=>{if(a){s.disabled=!0,s.textContent="Retrying…",j("toast-close").disabled=!0;try{await a.retry(),this.recoveries=this.recoveries.filter(o=>o!==a),this.recoveries.length?this.toast(this.recoveries[0].message):j("toast").hidden=!0}catch{j("toast-message").textContent="That file is still unavailable. Check the static server and try again."}finally{s.disabled=!1,s.textContent="Retry",j("toast-close").disabled=!1}}},a||(this.toastTimer=window.setTimeout(()=>j("toast").hidden=!0,5500))}async benchmark(){this.closeDialogs(),j("benchmark-status").textContent="Recording the fixed flight route…",j("benchmark-button").disabled=!0,this.toast("Recording a 45-second performance flight. Keep this tab visible.");try{const e=await this.app.runBenchmark();j("benchmark-status").textContent=`${e.medianFps.toFixed(1)} median fps · ${e.minimumOneSecondFps.toFixed(1)} minimum over one second.`;const t=URL.createObjectURL(new Blob([JSON.stringify(e,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=t,a.download=`minas-tirith-performance-${new Date().toISOString().slice(0,10)}.json`,a.click(),setTimeout(()=>URL.revokeObjectURL(t),1e3),this.toast("Performance flight recorded. The measured frame times have been saved.")}catch(e){const t=e instanceof Error?e.message:"The performance flight could not be completed.";j("benchmark-status").textContent=t,this.toast(t)}finally{j("benchmark-button").disabled=!1}}frame(){const{camera:e,flight:t,stats:a,tour:s}=this.app;if(s){j("tour-fill").style.transform="scaleX("+s.progress.toFixed(5)+")";return}e.getWorldDirection(this.direction);const o=(Math.atan2(this.direction.x,-this.direction.z)*180/Math.PI+360)%360,n=["N","NE","E","SE","S","SW","W","NW"],l=performance.now();if(l-this.lastReadout>150){const h=this.app.pipeline;document.body.classList.toggle("in-flight",h.moving||t.locked);const d=h.moving?h.adaptive?"Adaptive flight":"Flight":`${h.sampleCount}/${h.targetSamples} samples`;j("heading").textContent=`${n[Math.round(o/45)%8]} · ${Math.round(o)}°`,j("altitude").innerHTML=`${Math.round(e.position.y)} <small>m</small>`,j("travel-speed").textContent=t.mode==="helicopter"?"Orbit":`${Math.round(a.speed)} m/s`,this.app.options.performance&&(j("performance").textContent=`${a.fps.toFixed(0)} fps  ·  ${a.frameMs.toFixed(1)} ms
${a.resolution}  ·  ${d}
${a.drawCalls} draws  ·  ${(a.triangles/1e3).toFixed(0)}k triangles
${a.loadedSectors} detailed sectors · ${((this.app.streamer?.geometryBytes??0)/1048576).toFixed(1)} MiB / ${(this.app.streamer?.limitBytes??0)/1048576} MiB geometry`),this.lastReadout=l}const r=Math.hypot(e.position.x,e.position.z),c=r>525?525/r:1;document.getElementById("map-camera").setAttribute("transform",`translate(${e.position.x*c} ${e.position.z*c}) rotate(${o})`),this.app.options.labels&&this.placePins()}}async function Jf(){j("fatal-error").hidden=!0,j("loading").hidden=!1,j("loading").classList.remove("complete");let i;try{const e=new URLSearchParams(location.search);if(e.get("webgl")==="off")throw new Error("WEBGL_UNAVAILABLE");const t=await fetch(Zt("scene-manifest.json"));if(!t.ok)throw new Error("The scene index is unavailable. Check that all files from the production build are on the static server.");const a=pd(await t.json()),s=e.get("stage"),o=s==="structure"||s==="landmarks"?s:"final";i=new Gf(j("scene"),a,o);const n=new Zf(i);window.__MINAS__=i;const l=location.hash.slice(1)||e.get("view")||"arrival",r=e.get("light");$t.includes(r)&&i.setLight(r,!1),i.visit(l,!0);const c=async()=>{try{await i.load(),e.get("tour")==="defences"?i.startTour("defences"):e.get("tour")==="1"?i.startTour():/^[1-7]$/.test(e.get("plan")??"")&&n.openPlan(Number(e.get("plan")))}catch(h){if(h instanceof DOMException&&h.name==="AbortError")return;xo("A part of the city is missing.","One of the local scene files could not be loaded. Check the static server, then try again.",()=>{j("fatal-error").hidden=!0,j("loading").hidden=!1,c()}),console.error("Scene loading failed:",h)}};await c()}catch(e){i?.dispose();const t=e instanceof Error?e.message:"The viewer could not start.";t==="WEBGL_UNAVAILABLE"?xo("This view needs WebGL 2.","Enable hardware acceleration in a current desktop browser, then reload the scene.",()=>location.reload()):xo("The city could not be opened.",t,()=>location.reload())}}Jf();
