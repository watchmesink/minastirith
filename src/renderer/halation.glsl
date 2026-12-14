// Broad veiling glare and the blue horizontal spread share a single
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
