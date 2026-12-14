import { ShaderChunk } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import ashlar from './ashlar.glsl?raw';

// Resolve the offset once per face in object space. Quantising a derivative
// of the fragment position would give dancing courses on a moving camera.
const phase = `
  vec3 stoneNormal=objectNormal;
  #ifdef USE_INSTANCING
    stoneNormal=mat3(instanceMatrix)*stoneNormal;
  #endif
  stoneNormal=normalize(mat3(modelMatrix)*stoneNormal);
  mtWall=floor(dot(worldPoint,stoneNormal)*1.73+.619)
        +floor(dot(stoneNormal,vec3(81.,47.,29.))+.317)*73.;
`;
const cavity = ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','cavity');

/** Run last, after the lighting pass added its off-screen horizon query. */
export function layCourses(shader:WebGLProgramParametersWithUniforms):void {
  shader.vertexShader='flat out float mtWall;\n'+shader.vertexShader.replace(
    '#include <shadowmap_vertex>', phase+'\n$&',
  );
  shader.fragmentShader='flat in float mtWall;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',ashlar)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*polish.g;')
    .replace('#include <normal_fragment_maps>', `
      chiselN.xy*=normalScale;
      normal=normalize(tbn*chiselN);`)
    .replace('#include <aomap_fragment>',cavity);
}
