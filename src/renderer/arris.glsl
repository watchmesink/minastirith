// Each face corner carries the membership of its original edges. A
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
