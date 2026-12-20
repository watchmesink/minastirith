import green from '../assets/source/green.json' with {type:'json'};
import { stature } from './stature';
import type { tailor } from './tailoring';
import type { Vec3 } from './types';

type Seam=ReturnType<typeof tailor>['seam'];
type Rod=(color:number,a:Vec3,b:Vec3,ra:number,rb?:number,sides?:number)=>void;
type Lathe=(color:number,profile:[number,number,number,number,number][],sides:number)=>void;
export const ballPart=21;
export const ballCentre:Vec3=[0,1.135,.51];
const [,up,front]=ballCentre;

/** Fingers around the lower half of a small leather ball. All measurements
 * here are taken before applying the common scale of the two players. */
export function catchBall(seam:Seam,rod:Rod,skin:number,side:number,wrist:Vec3,detail:boolean){
  const at=(a:number,h:number,d:number):Vec3=>[side*a,up+h,front+d];
  if(!detail){
    rod(skin,wrist,at(.091,-.042,.059),.034,.022,6);
    return;
  }
  seam(skin,[[wrist,.031,.029],[at(.108,-.052,-.045),.039,.028],
    [at(.094,-.058,-.016),.046,.023],[at(.092,-.047,.017),.042,.022]],10,0,false,[0,1,0]);
  for(let i=0;i<4;i++){
    const curve:[Vec3,number][]=[];
    for(let k=0;k<6;k++){
      const a=-.159-.218*i;
      const t=.037+.15*k-.034*Math.abs(i-1);
      const r=green.radius+.011;
      curve.push([at(r*Math.cos(a)*Math.cos(t),r*Math.sin(a)*Math.cos(t),r*Math.sin(t)),.012-.001*k]);
    }
    seam(skin,curve,7);
  }
  seam(skin,[[at(.098,-.039,-.055),.02],[at(.086,-.013,-.064),.016],
    [at(.071,.018,-.073),.014],[at(.048,.026,-.086),.009]],9);
}

export function stitchedBall(section:Lathe,seam:Seam,detail:boolean){
  const [x,y,z]=ballCentre;
  const r=green.radius;
  const n=detail?22:9;
  const rows:[number,number,number,number,number][]=[];
  for(let k=0;k<=n;k++){
    const a=(k+.087)*Math.PI/(n+.174),d=r*Math.sin(a);
    rows.push([y-r*Math.cos(a),d,d,z,x]);
  }
  section(0x9d522c,rows,n);
  if(detail)for(let k=0;k<3;k++){
    const t=k*Math.PI/3;
    const line:[Vec3,number][]=[];
    for(let j=0;j<=32;j++){
      const a=j*Math.PI/16,u=r*Math.sin(a);
      line.push([[u*Math.cos(t),y+r*Math.cos(a),z+u*Math.sin(t)],.0022]);
    }
    seam(0xe4c491,line,5,0,false,[-Math.sin(t),0,Math.cos(t)]);
  }
}

// Ballistic flight in world metres. Translate just the one ball, owned
// by the child on the grass, into the other child's moving hands.
// Both copies of the rig calculate the same handoff at either end.
const scale=green.scale*stature.child;
const step=green.porchFloor-green.grassFloor;
const distance=green.porch-green.grass;
const release=-.399;
const gravity=9.81;
export const playGLSL=`
  if(gait.w==8.||gait.w==9.||(gait.w==13.&&part==3.)){
    const float flight=${green.flight},interval=${green.interval},release=${release};
    const float unit=${scale.toFixed(7)},childScale=${stature.child};
    const vec2 gap=vec2(${step.toFixed(6)},${distance.toFixed(6)});
    float cycle=mod(lifeTime-1.971,interval*2.);
    float t=mod(cycle,interval);
    float reversePass=step(interval,cycle);
    bool waiting=(gait.w==8.)==(cycle<interval);
    float travelTime=clamp(t/flight,0.,1.);
    float cradling=clamp((t-flight)/(interval-flight),0.,1.);
    float gather=sin(cradling*3.14159265);
    float swing=release+.643*gather*(1.+.167*sin(6.2831853*cradling));
    // Follow the release, then reach to receive. Both hands attain the
    // same angle and height at impact and at the start of the next arc.
    float outgoing=release-.129*sin(6.2831853*travelTime)+.556*smoothstep(.03,.89,travelTime);
    float incoming=mix(.157,release,smoothstep(.219,1.,travelTime));
    float sleeve=t<flight?(waiting?outgoing:incoming):waiting?.157:swing;
    vec2 hands=turn(swing)*vec2(${(up-stature.shoulder).toFixed(6)},${front});
    hands.x+=shoulderY;
    vec2 from=unit*hands,to=gap+unit*hands*vec2(1.,-1.);
    float depth=mix(travelTime,1.-travelTime,reversePass);
    vec2 ball=mix(from,to,depth);
    ball.x+=${(.5*gravity*green.flight**2).toFixed(6)}*travelTime*(1.-travelTime);
    if(part==${ballPart}.){
      mat2 spin=turn(12.5663706*depth);
      local.yz=spin*local.yz+ball/${green.scale}-joint.yz;
      objectNormal.yz=spin*objectNormal.yz;
    }else if(part==9.){
      rx=turn(sleeve);
      local.yz=rx*(position.yz-joint.yz);
      objectNormal.yz=rx*bindNormal.yz;
      bob=0.;
    }else if(gait.w==13.){
      // Spectators stand at different levels. Bring the ball back into
      // each child's own right / forward frame before turning the head.
      vec3 where=instanceMatrix[3].xyz;
      vec2 toBall=vec2(${green.x},${green.grass}+ball.y)-where.xz;
      float rise=where.y+1.593*childScale*length(instanceMatrix[1].xyz)-${green.grassFloor}-ball.x;
      float bearing=atan(-dot(toBall,instanceMatrix[0].xz),dot(toBall,instanceMatrix[2].xz));
      local.xz=transpose(ry)*local.xz;
      local.yz=transpose(rx)*local.yz;
      ry=turn(clamp(.93*bearing,-1.067,1.067)+.024*sin(idle));
      rx=turn(clamp(.883*atan(rise,length(toBall)),-.503,.49)+.017*cos(idle));
      local.yz=rx*local.yz;
      local.xz=ry*local.xz;
      objectNormal=bindNormal;
      objectNormal.yz=rx*objectNormal.yz;
      objectNormal.xz=ry*objectNormal.xz;
    }else if(part==3.){
      vec2 target=gait.w==8.?ball:(ball-gap)*vec2(1.,-1.);
      float watch=atan(unit*1.593-target.x,max(.39,target.y));
      mat2 follow=turn(clamp(watch*.739,-.526,.49)-pitch);
      local.yz=follow*local.yz;
      objectNormal.yz=follow*objectNormal.yz;
      rx=follow*rx;
    }
  }
`;
