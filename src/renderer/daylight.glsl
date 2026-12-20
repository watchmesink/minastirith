// Five volumes, one texture. Keep every sample at least half a texel
// inside its slice, so the neighbouring storey never bleeds in.
uniform sampler2D hallTransfer;
vec3 roomLayer(vec2 uv,float j,float columns,vec2 size,float top){
  vec2 tile=vec2(mod(j,columns),floor(j/columns));
  vec2 pixel=vec2(0.,top)+tile*size+clamp(uv,vec2(.5),size-.5);
  return texture2D(hallTransfer,pixel/vec2(textureSize(hallTransfer,0))).rgb;
}
float availableLight(vec3 cell,vec2 extent,float layers,float cols,float top){
  float y=clamp(cell.y-.5,0.,layers-1.01);
  vec3 value=mix(roomLayer(cell.xz,floor(y),cols,extent,top),
                 roomLayer(cell.xz,floor(y)+1.,cols,extent,top),fract(y));
  // RGB contains square-root encoded morning, daylight and evening.
  return dusk>.5?value.b:sunDirection.x>0.?value.r:value.g;
}
float bouncedDaylight(vec3 p,vec3 n){
  if(p.x< -41.9||p.x>2.34||p.y<214.04||p.y>234.78||abs(p.z)>17.14||
     (p.x> -7.28&&abs(p.z)>2.93))return -1.;
  vec3 cell=(p+.446*n-vec3(-44.,212.,-18.))*3.;
  return .134+1.44*availableLight(cell,vec2(144.,108.),84.,12.,0.);
}
// House of the Stewards. The high lights face every point of the compass.
// The wooden leaves turn inwards at the north end of the chamber.
float stewardsInterior(vec3 p){
  vec3 q=p-vec3(-393.,151.678,18.);
  if(q.y<-.12||q.y>20.||abs(q.x)>7.43||abs(q.z)>7.34)return 0.;
  if(q.y<9.91){
    float door=1.-smoothstep(2.07,2.38,abs(q.x));
    float wall=max(abs(q.x)-6.99,max(q.z-6.,-q.z-6.-door));
    return 1.-smoothstep(.08,.38,wall);
  }
  float height=max(0.,q.y-13.16);
  return 1.-smoothstep(5.41,5.75,length(vec3(q.xz,.945*height)));
}
vec3 stewardsLight(vec3 p,vec3 n,vec3 ambient){
  float inside=stewardsInterior(p);
  if(inside<=0.)return ambient;
  vec3 cell=(p+.205*n-vec3(-402.6,150.,6.))*5.;
  float energy=availableLight(cell,vec2(96.,100.),126.,18.,2460.);
  // Recover the dominant direction of the overhead ring and entrance.
  vec3 overhead=vec3(-393.,163.11,18.)-p;
  vec3 door=vec3(-393.,154.04,11.38)-p;
  float well=max(0.,dot(n,overhead))*inversesqrt(dot(overhead,overhead)+15.);
  float north=max(0.,dot(n,door))*max(0.,-door.z)/(dot(door,door)+4.);
  vec3 bounce=vec3(.98,.951,.887)*(.074+energy*2.13);
  vec3 cool=vec3(.89,1.08,1.29)*energy*(.66*well+1.23*north);
  return mix(ambient,bounce+cool,inside);
}
vec3 upperChamber(vec3 p,vec3 n,vec3 ambient){
  if(p.y<290.14||p.y>297.17||abs(p.x+11.)>2.3||abs(p.z)>2.3)return ambient;
  vec2 delta=p.xz-vec2(-11.,0.);
  vec2 pair=abs(delta);
  float side=max(dot(pair,vec2(.92387953,.38268343)),dot(pair,vec2(.38268343,.92387953)));
  float inside=1.-smoothstep(1.84,2.16,side);
  vec3 cell=(p+.116*n-vec3(-14.,289.4,-3.))*12.;
  float energy=availableLight(cell,vec2(72.),108.,24.,2100.);
  float sky=0.;
  vec2 axis=vec2(.92387953,.38268343);
  for(int i=0;i<8;i++){
    vec2 xz=2.156*axis-delta;
    vec3 d=vec3(xz.x,292.95-p.y,xz.y);
    float dist=dot(d,d)+.871;
    sky+=max(0.,dot(n,d))*max(0.,dot(axis,xz))/(dist*dist);
    axis=mat2(.70710678,.70710678,-.70710678,.70710678)*axis;
  }
  vec3 fill=(.106+energy*2.29)*vec3(1.115,1.06,.95);
  return mix(ambient,fill+vec3(.91,1.16,1.44)*min(.87,sky*.676),inside);
}
vec3 eastWard(vec3 p,vec3 n,vec3 ambient){
  if(p.x<30.6||p.x>39.1||p.z<84.02||p.z>94.65||p.y<192.395||p.y>196.89)return ambient;
  // Local X runs down the street to the east, +Z out onto the loggia.
  const vec2 tangent=vec2(.96220865,-.27231326);
  const vec2 outward=vec2(.27231326,.96220865);
  vec2 d=p.xz-vec2(25.97868,91.79471);
  vec2 here=vec2(dot(d,tangent),dot(d,outward));
  if(here.x<6.87||here.x>12.||abs(here.y)>4.49)return ambient;
  float inside=(1.-smoothstep(11.52,12.,here.x))*(1.-smoothstep(4.085,4.5,abs(here.y)));
  vec3 cell=(p+.175*n-vec3(29.,191.,83.))*8.;
  float energy=availableLight(cell,vec2(96.),54.,18.,1812.);
  float pool=0.;
  for(int j=-1;j<=1;j+=2){
    vec2 delta=tangent*(11.8-here.x)+outward*(2.25*float(j)-here.y);
    vec3 light=vec3(delta.x,194.605-p.y,delta.y);
    float d2=dot(light,light)+2.19;
    pool+=max(0.,dot(light,n))*max(0.,11.8-here.x)/(d2*d2);
  }
  vec3 bounce=vec3(1.11,1.034,.906)*(.16+3.39*energy)
             +vec3(1.,1.13,1.32)*min(1.47,pool*9.6);
  return mix(ambient,bounce,inside);
}
vec3 northernRoom(vec3 p,vec3 n,vec3 ambient){
  if(p.x< -26.32||p.x> -4.26||p.z< -72.62||p.z> -59.45||
     p.y<213.57||p.y>228.057)return ambient;
  vec3 cell=(p+.239*n-vec3(-30.,212.,-73.5))*6.;
  float energy=availableLight(cell,vec2(168.,96.),108.,10.,756.);
  float edge=smoothstep(-72.62,-71.77,p.z)*(1.-smoothstep(-60.37,-59.45,p.z));
  // Recover the principal incoming direction on the upper storey.
  // Cosine and solid angle are small on the window wall, largest
  // on the reveals, the table top and the flags just below a light.
  float north=0.;
  for(int i=-1;i<=1;i++){
    vec3 delta=vec3(-18.7+3.*float(i),225.42,-72.24)-p;
    float d=dot(delta,delta)+1.53;
    north+=max(0.,dot(n,delta))*max(0.,-delta.z)/(d*d);
  }
  float chamber=smoothstep(222.32,222.58,p.y)*(1.-smoothstep(-65.61,-63.57,p.z));
  chamber*=smoothstep(-24.46,-23.35,p.x)*(1.-smoothstep(-14.12,-12.91,p.x));
  float gain=mix(2.74,4.12,chamber);
  float pool=clamp(north*7.5,0.,1.25)*chamber;
  vec3 silk=vec3(1.19,1.073,.951);
  vec3 bounce=silk*(.181+energy*gain)+vec3(1.,1.18,1.45)*pool;
  return mix(ambient,bounce,edge);
}
