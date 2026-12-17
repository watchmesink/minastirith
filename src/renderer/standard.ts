import type { WebGLProgramParametersWithUniforms } from 'three';

// The high white standard is a separate 31 by 8 panel, fixed to its
// staff along u = 0. Reproduce the export pose at zero phase so a fold
// changes its curvature instead of translating the entire sheet.
const drape=/* glsl */`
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
`;

export const flagMotion=/* glsl */`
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
`;

export function shadeStandard(shader:WebGLProgramParametersWithUniforms):void {
  shader.vertexShader='uniform vec3 sunDirection;\n'+drape+shader.vertexShader;
  shader.fragmentShader='varying vec2 linenUV; varying vec3 foldNormal; varying float foldLight;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      bool summit=mtPoint.y>300.;
      if(summit){
        // Follow the moving cloth on both sides of the folds.
        vec3 fold=normalize(mat3(viewMatrix)*foldNormal);
        normal=dot(fold,vViewPosition)<0.?-fold:fold;
        nonPerturbedNormal=normal;
      }
    `)
    .replace('directLight.color=mtSunColor*mtShadow;',`
        if(summit)mtShadow=foldLight*sunThroughCloud(mtPoint,sunDirection);
        directLight.color=mtSunColor*mtShadow;`)
    .replace('#include <opaque_fragment>',`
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
      #include <opaque_fragment>`);
}
