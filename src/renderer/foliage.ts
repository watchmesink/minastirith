import { Int8BufferAttribute, type BufferGeometry } from 'three';

/** Signed coordinates within the scanned canopy. Use the same origin in
 * every slice of the tree, so adjacent sections receive continuous light.
 * The broadleaf grows well to one side of its trunk. */
export function crownFrame(geometry:BufferGeometry):void {
  if(geometry.hasAttribute('crownPoint'))return;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox!,p=geometry.getAttribute('position');
  const out=new Int8Array(p.count*3);
  for(let i=0;i<p.count;i++){
    for(let j=0;j<3;j++){
      const lo=min.getComponent(j),hi=max.getComponent(j);
      const f=(p.getComponent(i,j)-lo)/Math.max(.001,hi-lo);
      out[i*3+j]=Math.round(127*Math.min(1,Math.max(-1,2*f-1)));
    }
  }
  geometry.setAttribute('crownPoint',new Int8BufferAttribute(out,3,true));
}

export const crownVertex=/* glsl */`
  vec3 canLocal=crownPoint;
  #ifdef USE_INSTANCING
    canLocal=mat3(instanceMatrix)*canLocal/max(.013,length(instanceMatrix[1].xyz));
  #endif
  mtCrown=mat3(modelMatrix)*canLocal;
`;

export const crownCoverage=/* glsl */`
  // Filter the multiple overlapping cutouts, rather than accepting
  // every distant mip texel as soon as it is 22 percent opaque.
  float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float trial=fract(grain+canopyPhase+mtTreeSeed+dot(mtCrown,vec3(.44,.71,.88)));
  float threshold=mix(.116,.657,trial);
  if(diffuseColor.a<threshold)discard;
`;

export const crownNormal=/* glsl */`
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
`;
