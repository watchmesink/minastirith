// Rest-space coordinates keep fibres attached to moving sleeves. A bolt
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
