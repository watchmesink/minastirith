// The covered stair and the issuing hatches under the Tower. Coordinates
// are the flame centres in undercroft.py. The open door admits blue light.
float lantern(vec3 delta,vec3 n) {
  float d=dot(delta,delta)+.29;
  return (.18+.82*max(0.,dot(n,delta)*inversesqrt(d)))/d;
}
vec3 vaultLight(vec3 p,vec3 n,vec3 lit,vec3 albedo){
  if(p.x<=-27.3||p.x>1.82||p.z>=4.4||p.z<=-22.37||
     p.y<204.16||p.y>216.82) return lit;
  float level=smoothstep(210.15,213.52,p.y);
  float stairs=1.-smoothstep(-7.13,-5.86,p.z);
  if(p.z< -6.85&&abs(p.x+8.75)>1.72)return lit;
  if(p.y>213.47&&p.z> -17.68)return lit;
  float area=1.-smoothstep(-19.24,-17.51,p.z)*level;
  if(p.z< -17.68)area*=smoothstep(-22.37,-19.2,p.z);
  float entry=lantern(vec3(-8.75,214.69,-19.75)-p,n);
  float stair=entry+lantern(vec3(-8.75,211.65,-14.11)-p,n)+lantern(vec3(-8.75,208.61,-8.47)-p,n);
  float alley=lantern(vec3(-24.417,207.86,-3.39)-p,n)+
              lantern(vec3(-15.083,207.86,-3.39)-p,n)+lantern(vec3(-5.75,207.86,-3.39)-p,n);
  float store=lantern(vec3(-15.083,207.34,.92)-p,n);
  float passage=stair*max(stairs*.58,.14)+alley*(1.-.88*stairs);
  passage+=store*(1.-.9*step(1.48,abs(p.x+15.083)));
  float blue=lantern(vec3(-8.75,214.72,-23.35)-p,n);
  vec3 amber=vec3(1.,.492,.151);
  vec3 result=albedo*(vec3(.039,.039,.055)+.044*amber+passage*4.86*amber+vec3(.54,.79,1.)*blue*3.8);
  return mix(lit,result+lit*.043,area);
}
