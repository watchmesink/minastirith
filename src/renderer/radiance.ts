import * as THREE from 'three';
import clouds from '../../assets/source/cumulus.json';

const {columns,rows,gutter,radius,reach}=clouds;
const strip=columns/2+2*gutter;

/** Shared by the sky, reflective materials and the camera. Radiance maps
 * contain a hemisphere in latitude/longitude, with the sun at u = .5. */
export class Radiance {
  readonly sunDirection = { value: new THREE.Vector3(1,1,0).normalize() };
  readonly sunTint = { value: new THREE.Color() };
  // Scale the diffuse fill built into the materials separately from
  // directional light, reflected radiance and local flames.
  readonly fillTint = { value: new THREE.Color() };
  readonly night = { value: false };
  readonly horizon = { value: new THREE.Color() };
  readonly cumulusMap = { value: null as THREE.Texture | null };
  readonly cumulusShade = { value: null as THREE.Texture | null };
  readonly skyMap = { value: null as THREE.Texture | null };
  readonly skyAngles = { value: new THREE.Vector2() };
  readonly dusk = { value: 0 };
  readonly time = { value: 0 };
  readonly lamplight = { value: null as THREE.Texture|null };
  readonly counterLamps = { value: Array.from({length:9},()=>new THREE.Vector3(0,-1000,0)) };
  readonly handLamp = { value: new THREE.Vector4(0,0,0,0) };
  readonly marketBounds = { value: new THREE.Vector4(0,0,0,0) };
  readonly cityTransfer = { value: null as THREE.Texture|null };
  readonly hallTransfer = { value: null as THREE.Texture|null };
  readonly stallMap = { value: null as THREE.CubeTexture|null };
  readonly stallCentre = { value: new THREE.Vector3() };
  readonly stallYaw = { value: new THREE.Vector2(1,0) };
  readonly stallBlend = { value: 0 };
  readonly hallMap = { value: null as THREE.CubeTexture | null };
  readonly hallCentre = { value: new THREE.Vector3(-20,225.5,0) };
  readonly woodland = { value: 0 };
  readonly hallLit = { value: false };
  readonly summitLit = { value: false };
  readonly stewardsLit = { value: false };
  readonly paneMaps = { value: Array<THREE.Texture|null>(3).fill(null) };
  readonly paneMatrices = { value: Array.from({length:3},()=>new THREE.Matrix4()) };
  readonly panePlanes = { value: Array.from({length:3},()=>new THREE.Vector4(0,0,0,0)) };
  readonly paneBlend = { value: 0 };
  readonly riverLight = { value: null as THREE.Texture|null };
  readonly mirror = { value: null as THREE.Texture | null };
  readonly mirrorMatrix = { value: new THREE.Matrix4() };
  readonly mirrorLevel = { value: -1e4 };
  readonly roofDepth = { value: null as THREE.DepthTexture | null };
  readonly skyPhase = { value: -1 };
  readonly canopyPhase = { value: .5 };
  readonly eyeTexel = { value: 0 };
  readonly cloudMap = { value: null as THREE.Texture | null };
  readonly cloudStrength = { value: 0 };
  readonly valleyDepth = { value: null as THREE.DepthTexture | null };
  readonly valleyMatrix = { value: new THREE.Matrix4() };
  readonly valleyTexel = { value: 0 };
  readonly innerValley = { value: new THREE.Vector4() };
  readonly outerValley = { value: Array.from({length:3},()=>new THREE.Vector4(0,0,0,0)) };
  readonly valleyOffset = { value: new THREE.Vector2() };
  readonly mirrorNormal = { value: new THREE.Vector3(0,1,0) };
  readonly reflectedHeight = { value: 0 };
  readonly reflectedView = { value: false };
  readonly localDepth = { value: null as THREE.DepthTexture | null };
  readonly localMatrix = { value: new THREE.Matrix4() };
  readonly localTexel = { value: 0 };

  get lightUniforms(){
    const {sunDirection,sunTint,horizon,fillTint,dusk,night}=this;
    return {sunDirection,sunTint,horizon,fillTint,dusk,night};
  }
}

// Match the photograph to the light in the solar half of the sky.
// Keep the opposite bank of clouds and the horizon at their original
// elevations, including in the reflection and the cloud-shadow pass.
export const skyCoordinates = /* glsl */ `
vec2 domeUV(vec3 d) {
  vec2 h = normalize(d.xz + vec2(.00001));
  vec2 a = normalize(sunDirection.xz);
  float u = .5 + atan(h.y*a.x-h.x*a.y, dot(h,a)) * .159154943;
  float y = asin(clamp(d.y,0.,1.)) * .636619772;
  float v = y < skyAngles.x ? y*skyAngles.y/skyAngles.x
    : skyAngles.y + (1.-skyAngles.y)*(y-skyAngles.x)/(1.-skyAngles.x);
  float towardSun=smoothstep(-.193,.918,dot(h,a));
  return vec2(u,mix(y,v,towardSun));
}`;

export const lightUniforms = /* glsl */ `
uniform vec3 sunDirection, sunTint, horizon, fillTint;
uniform float dusk;
uniform bool night;
`;

const sky = /* glsl */ `
${lightUniforms}
uniform sampler2D skyMap;
uniform vec2 skyAngles;

${skyCoordinates}
#ifndef MT_PLATE_ONLY
uniform sampler2D cumulusMap;
// Optical transfer along rays through the distant cumulus layer. The
// three channels use the same sun vectors as the direct lights. Alpha
// is one minus transmittance. Reproject onto a cylinder near the
// mean scattering distance so a higher camera looks over the bases.
vec3 cloudRadiance(vec3 d,vec3 eye,float lod,vec3 sky,vec3 air,float facing){
  if(d.y>.44||d.y<-.15||textureSize(cumulusMap,0).x<16)return sky;
  const float radius=${radius}.;
  vec2 ground=eye.xz*inversesqrt(1.+dot(eye.xz,eye.xz)/${reach*reach}.);
  vec2 axis=normalize(d.xz);
  float q=dot(axis,ground);
  float reach=sqrt(radius*radius-dot(ground,ground)+q*q)-q;
  vec2 line=ground+reach*axis;
  float azimuth=atan(line.y,line.x)*.15915494309;
  float height=eye.y+d.y*reach*inversesqrt(1.-d.y*d.y);
  float v=atan(height/radius)*${columns/(Math.PI*2*rows)};
  // A rough reflection covers the same solid angle on both maps.
  // The cumulus strip carries more texels per radian than the sky plate.
  float bias=mix(${Math.log2(columns/6144)},${Math.log2(columns/4096)},dusk);
  float level=min(${Math.log2(gutter)}.,lod+bias*smoothstep(0.,2.8,lod));
  float footprint=exp2(ceil(level))/${rows}.;
  float edge=min(v,1.-v);
  if(edge<-.5*footprint)return sky;
  // Wrap the azimuth in two strips. Limit vertical filtering to the
  // proper hemisphere, including near its horizon and the top row.
  float u=2.*fract(azimuth);
  float row=clamp(v,.5*footprint,1.-.5*footprint);
  vec2 uv=vec2(fract(u)*${.5*columns/strip}+${gutter/strip},(1.-floor(u)+row)*.5);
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
}`;

export const skyGLSL=sky;
// The wet street material uses all 16 fragment texture units. It gets
// the full clouds in the planar mirror, and the sky plate in the rough tail.
export const streetSkyGLSL='#define MT_PLATE_ONLY\n'+sky;

export const reflectionGLSL = /* glsl */ `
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
}`;
