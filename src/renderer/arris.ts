import type { WebGLProgramParametersWithUniforms } from 'three';
import codes from '../../assets/source/edge-codes.json';
import bevel from './arris.glsl?raw';

// A different physical radius for each finish. New cuts on timber and
// metal retain a finer edge than the broad corners of old wall stone.
const widths:Record<string,number>={stone:.031,trim:.018,wood:.0068,metal:.0039};

export function softenEdges(shader:WebGLProgramParametersWithUniforms,key:string){
  const width=widths[key];
  if(!width)return;
  // Reverse scripts/arris.mjs before interpolation. Restore the original
  // lime finish for ashlar.glsl. Untagged distant surfaces have no bevel.
  const unit=codes.masks.length, limit=unit*codes.wash.length;
  shader.vertexShader='varying vec4 mtEdges;\n'+shader.vertexShader.replace(
    '#include <color_vertex>',`#include <color_vertex>
    mtEdges=vec4(0.);
    #ifdef USE_COLOR_ALPHA
      const int coat[${codes.wash.length}]=int[${codes.wash.length}](${codes.wash.join(',')});
      const int edge[${unit}]=int[${unit}](${codes.masks.join(',')});
      int code=255-int(floor(color.a*255.+.5));
      int level=code>=${limit}?code-${limit}:code/${unit};
      int mask=code>=${limit}?5:edge[code%${unit}];
      vColor.a=float(coat[level])/255.;
      mtEdges=vec4(min(ivec4(1),ivec4(mask)&ivec4(1,2,4,8)));
    #endif
  `);
  shader.fragmentShader=`varying vec4 mtEdges;
uniform float eyeTexel;
const float edgeWidth=${width};
`+shader.fragmentShader.replace('#include <lights_physical_fragment>',bevel+'\n$&');
}
