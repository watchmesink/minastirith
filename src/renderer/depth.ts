import { Matrix4, type OrthographicCamera, type PerspectiveCamera } from 'three';
type RenderItem={id:number;groupOrder:number;renderOrder:number;z:number;material:{id:number}};

// A reversed eye projects the closest surface to the largest Z. Keep
// the opaque batches front to back, smoke and spray back to front.
const order=(a:RenderItem,b:RenderItem)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder;
export const reverseOpaque=(a:RenderItem,b:RenderItem)=>
  order(a,b)||a.material.id-b.material.id||b.z-a.z||a.id-b.id;
export const reverseTransparent=(a:RenderItem,b:RenderItem)=>
  order(a,b)||a.z-b.z||a.id-b.id;

/** WebGLRenderer first selects the projection inside the initial draw.
 * Frustum culling, sun cascades and oblique mirrors need it before then.
 * Keep the renderer-specific write in one place (Camera.reversedDepth
 * is exposed as a getter). No changes to the near clip at long range. */
export function projectionDepth(camera:OrthographicCamera|PerspectiveCamera,reverse:boolean):void {
  if(camera.reversedDepth===reverse)return;
  Object.assign(camera,{_reversedDepth:reverse});
  camera.updateProjectionMatrix();
}

const conventional=new Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
const inverted=new Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,-1,1,0,0,0,1);

/** Receiver slope, sun clearance and penumbra are expressed as a
 * fraction of the physical distance from near to far in both modes. */
export const shadowBias=(reverse:boolean)=>reverse?inverted:conventional;

export const depthGLSL=/* glsl */`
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
`;

export const horizonGLSL=/* glsl */`
#ifdef USE_REVERSED_DEPTH_BUFFER
  gl_Position.z=0.;
#else
  gl_Position.z=gl_Position.w;
#endif
`;
