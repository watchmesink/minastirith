import { dy, dz, reach } from './handheld';
import gear from '../assets/source/windlass.json' with {type:'json'};
import { stature } from './stature';
import type { Vec3 } from './types';
import type { tailor } from './tailoring';

type Rod=(color:number,a:Vec3,b:Vec3,ra:number,rb?:number,sides?:number)=>void;
type Seam=ReturnType<typeof tailor>['seam'];
type Rig=(piece:number,x:number,y:number,z:number)=>void;

// The porter looks towards -Z in the frame used by the stonemason.
// The standing person, axle and pail thus share one unscaled instance.
export const wheelPart=18, bucketPart=19, linePart=20;
export const crankX=gear.x-gear.hand;
const axis=gear.axis-gear.step;
export function windlass(vertex:(x:number,y:number,z:number,color:number)=>void,
                          count:()=>number,triangles:number[],rod:Rod,seam:Seam,
                          joint:Rig,detail:boolean){
  const oak=0x775332,iron=0x393d42,brass=0xb08b55,hemp=0xb3905c;
  const {x,z,drum}=gear;
  const spindle=(u:number,h=0,d=0):Vec3=>[x-u,axis+h,z+d];
  joint(wheelPart,x,axis,z);
  rod(iron,spindle(-1.259),spindle(1.412),.058,.058,detail?14:7);
  rod(oak,spindle(-.933),spindle(.933),drum-.012,drum-.012,detail?20:9);
  for(const s of [-1,1]){
    for(const k of [.516,.862])rod(iron,spindle(s*k),spindle(s*(k+.061)),.09,.088,12);
    rod(brass,spindle(s*1.22),spindle(s*1.257),.086,.072,12);
  }
  if(detail){
    // Wound turns abut the free line tangentially. Subtle fibres and
    // shaded grooves belong to the rope and rotate with the barrel.
    const wrap:[Vec3,number][]=[];
    for(let j=0;j<=16*18;j++){
      const a=j*2*Math.PI/18;
      wrap.push([spindle((j/18-16)*.024,drum*Math.sin(a),drum*Math.cos(a)),.0126]);
    }
    seam(hemp,wrap,7);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      const at=(s:number)=>spindle(s,.081*Math.cos(a),.081*Math.sin(a));
      rod(0x58432d,at(-.899),at(.892),.003,.003,4);
    }
  }else rod(hemp,spindle(-.395),spindle(.016),.107,.107,9);
  rod(brass,spindle(1.32),spindle(1.416),.072,.066,12);
  rod(iron,spindle(1.371),spindle(1.371,gear.throw),.043,.028,10);
  rod(iron,spindle(1.34,gear.throw),spindle(1.811,gear.throw),.019,.019,10);
  rod(oak,spindle(1.469,gear.throw),spindle(1.794,gear.throw),.024,.023,12);
  for(const u of [1.451,1.793])rod(brass,spindle(u,gear.throw),spindle(u+.027,gear.throw),.033,.032,10);

  // The free hanging length ends at the crown of the iron bail.
  const bottom=gear.low-gear.step;
  const at=(u:number,h:number,d:number):Vec3=>[x+u,bottom+h,z+drum+d];
  const arc=(r:number,a:number,h:number)=>at(r*Math.cos(a),h,r*Math.sin(a));
  joint(linePart,x,axis,z+drum);
  rod(hemp,spindle(0,-.002,drum),at(0,.468,0),.012,.013,detail?9:5);
  joint(bucketPart,x,bottom,z+drum);
  const n=detail?16:9;
  for(let k=0;k<n;k++){
    const a=2*Math.PI*k/n,b=2*Math.PI*(k+1)/n;
    const shade=[0x775232,0x68462c,0x8c6941,0x725335,0x77593c][k%5];
    const stave=(r:number,t:number,y:number,h:number,color:number)=>{
      const i=count();
      vertex(...arc(r,a,y),color);vertex(...arc(t,a,h),color);
      vertex(...arc(t,b,h),color);vertex(...arc(r,b,y),color);
      triangles.push(i,i+1,i+2,i,i+2,i+3);
    };
    stave(.118,.163,0,.314,shade);
    stave(.163,.146,.314,.314,shade);
    stave(.146,.106,.314,.021,0x493423);
    for(const height of [.035,.27]){
      const r=.122+height*.142;
      stave(r,r+.005,height,height+.027,iron);
    }
    if(detail){
      rod(0x453222,arc(.118,a,.003),arc(.163,a,.312),.0014,.002,4);
      rod(brass,arc(.16,a,.282),arc(.17,a,.282),.006,.004,5);
    }
  }
  rod(oak,at(0,0,0),at(0,.022,0),.118,.117,n);
  rod(0x425963,at(0,.252,0),at(0,.26,0),.144,.144,n);
  const bail:[Vec3,number][]=[];
  for(let k=0;k<=12;k++)bail.push([at(.172*Math.cos(k*Math.PI/12),.305+.174*Math.sin(k*Math.PI/12),0),.009]);
  seam(iron,bail,detail?8:4,0,false,[0,0,1]);
  for(const s of [-1,1])rod(brass,at(s*.14,.3,0),at(s*.187,.3,0),.022,.017,9);
  rod(hemp,at(0,.449,0),at(0,.507,0),.026,.018,8);
}

// The tangential travel of the line is r * angle. Solve the arm in the
// plane perpendicular to the horizontal spindle. A contact measured in
// local metres stays identical in the depth pass and either drawing LOD.
export const drawWaterGLSL=`
  if(gait.w==7.){
    float t=fract(lifeTime/9.6);
    float amount=smoothstep(.062,.397,t)-smoothstep(.59,.913,t);
    float draw=amount*${gear.draw};
    float rotation=-draw/${gear.drum};
    mat2 drumTurn=turn(rotation);
    if(part==${wheelPart}.){
      local.yz=drumTurn*local.yz;
      objectNormal.yz=drumTurn*objectNormal.yz;
    }else if(part==${bucketPart}.){
      local.y+=draw;
    }else if(part==${linePart}.){
      local.y*=1.-draw/${(gear.axis-gear.low-.468).toFixed(6)};
    }else if(part==10.&&side<0.){
      // Shoulder and handle are known. Choose the lower elbow where
      // the two reach circles meet. Carry each normal with its bone.
      vec2 handle=vec2(${axis.toFixed(5)},${gear.z})+drumTurn*vec2(${gear.throw},0.);
      vec2 shoulder=joint.yz+vec2(bob,.008*cos(idle*.742));
      vec2 span=handle-shoulder;
      float lengthToGrip=length(span);
      vec2 along=span/lengthToGrip;
      const float upper=${Math.hypot(stature.shoulder-stature.elbow,stature.elbowZ).toFixed(8)};
      const float lower=${reach.toFixed(8)};
      float run=.5*(lengthToGrip+(upper*upper-lower*lower)/lengthToGrip);
      vec2 elbow=shoulder+run*along+sqrt(max(.0,upper*upper-run*run))*vec2(-along.y,along.x);
      vec2 arm=(elbow-shoulder)/upper, forearm=(handle-elbow)/lower;
      vec2 a=vec2(elbowY-shoulderY,${stature.elbowZ})/upper;
      vec2 b=vec2(${dy.toFixed(8)},${dz.toFixed(8)});
      mat2 u=mat2(arm,vec2(-arm.y,arm.x))*mat2(a.x,-a.y,a.y,a.x);
      mat2 v=mat2(forearm,vec2(-forearm.y,forearm.x))*mat2(b.x,-b.y,b.y,b.x);
      vec2 rest=position.yz-vec2(elbowY,${stature.elbowZ});
      float blend=smoothstep(-.053,.052,rest.x);
      local.yz=elbow+mix(v*rest,u*rest,blend)-joint.yz;
      bob=0.;
      objectNormal.yz=mix(v*bindNormal.yz,u*bindNormal.yz,blend);
    }
  }
`;
