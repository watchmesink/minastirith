import type { WebGLProgramParametersWithUniforms } from 'three';
import tiles from './slate.glsl?raw';

// In the older public buildings a planar UV could run across the pitch.
// Use the post-instance face normal and project onto an orthonormal basis
// in metres. This also respects the hipped ends and dormer slopes.
const pitch=/* glsl */`
vec3 upNormal=inverseTransformDirection(transformedNormal,viewMatrix);
vec3 across=cross(vec3(0.,1.,0.),upNormal);
if(dot(across,across)<.00001)across=vec3(1.,0.,0.);
else across=normalize(across);
vec3 uphill=normalize(cross(upNormal,across));
vec2 roofPlane=vec2(dot(worldPoint,across),dot(worldPoint,uphill));
vMapUv=roofPlane/3.51;
vNormalMapUv=vMapUv;
vRoughnessMapUv=vMapUv;
`;

export function laySlates(shader:WebGLProgramParametersWithUniforms):void {
  shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',pitch+'\n$&');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',tiles)
    .replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(roughness*slateSample.g*(.81-.139*burnish+.178*patchTone+.055*lichen-.102*flow),.39,.96);`)
    .replace('#include <normal_fragment_maps>',`
      normal=normalize(tbn*slateNormal);`);
}
