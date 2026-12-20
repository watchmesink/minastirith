import { stature } from './stature';
import type { Vector3 } from 'three';
import type { Vec3 } from './types';
import type { tailor } from './tailoring';

type Rod=(color:number,a:Vec3,b:Vec3,ra:number,rb?:number,sides?:number)=>void;
type Seam=ReturnType<typeof tailor>['seam'];
const wrist=[stature.wrist-stature.elbow,stature.wristZ-stature.elbowZ];
export const reach=Math.hypot(...wrist)+.079;
export const dy=wrist[0]/Math.hypot(...wrist),dz=wrist[1]/Math.hypot(...wrist);
const palmY=stature.elbow+reach*dy, palmZ=stature.elbowZ+reach*dz;

export const gripPoint:Vec3=[-.199,palmY,palmZ];
export const lampHorn=0x567c78;
export const lampArm={
  span:.181,bend:-1.482,flex:.277,pitch:-.318,lift:.294,yaw:-.135,turn:.211,
  gesture:.789,rest:.197,sway:.062,drop:.326,
} as const;

/** Place the wick in the hand frame before the wearer's instance transform.
 * The handle turns with the hand. The body pivots independently under it.
 * The counter test compares this point to the posed lamp in both meshes. */
export function wick(out:Vector3,time:number,phase:number,speech:number){
  const {sin,cos}=Math,a=lampArm;
  const idle=1.72*time+phase;
  const show=a.gesture*speech+a.rest*(.5+.5*sin(idle*.82));
  const pitch=a.pitch-a.lift*show,bend=a.bend-a.flex*show,yaw=a.yaw+a.turn*show;
  const lag=a.sway*sin(idle*.721-.7);
  const u=palmY-stature.elbow,v=palmZ-stature.elbowZ;
  const y=stature.elbow-stature.shoulder+u*cos(bend)-v*sin(bend);
  const z=stature.elbowZ+u*sin(bend)+v*cos(bend);
  const depth=y*sin(pitch)+z*cos(pitch),x=gripPoint[0]+a.span;
  return out.set(x*cos(yaw)-depth*sin(yaw)-a.span,
    stature.shoulder+y*cos(pitch)-z*sin(pitch)+.006*sin(idle)-a.drop*cos(lag),
    x*sin(yaw)+depth*cos(yaw)-a.drop*sin(lag));
}

export function closedHand(rod:Rod,seam:Seam,skin:number,detail:boolean,xGrip=gripPoint[0]){
  // The axis passes across the palm. Shape the hand in the straight
  // sleeve's frame and carry it through the elbow solve with the cuff.
  const at=(x:number,a:number,d:number):Vec3=>[xGrip+x,palmY+a*dy-d*dz,palmZ+a*dz+d*dy];
  if(!detail){
    rod(skin,at(-.039,0,0),at(.038,0,0),.043,.044,6);
    rod(skin,at(-.015,-.094,0),at(0,0,0),.03,.034,5);
    return;
  }
  seam(skin,[[at(-.022,-.102,.003),.028,.028],[at(-.02,-.087,-.001),.032,.029],
    [at(-.017,-.074,-.012),.036,.028],[at(-.013,-.06,-.024),.04,.024],
    [at(-.01,-.043,-.035),.044,.021],[at(-.007,-.026,-.041),.045,.019],
    [at(-.004,-.009,-.042),.044,.018],[at(-.002,.003,-.04),.042,.016],
    [at(0,.012,-.037),.038,.012],[at(0,.015,-.035),.034,.009]],20);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.021;
    const r=.0115-.0004*i;
    const finger:[Vec3,number][]=[];
    for(let k=0;k<=14;k++){
      const a=-1.57+k*(.248-.007*i),d=.0355+.0027*Math.cos(a*2.7+.3*i);
      const width=k===14?.24:k===13?.664:1.079-.023*k+.054*Math.cos(1.502*k);
      finger.push([at(x-.0016*Math.cos(a),d*Math.cos(a),d*Math.sin(a)),r*width]);
    }
    seam(skin,finger,10);
  }
  seam(skin,[[at(.022,-.057,-.026),.019],[at(.04,-.04,-.009),.018],
    [at(.049,-.031,.016),.016],[at(.047,-.014,.033),.013],[at(.034,.009,.038),.009]],9);
}

export const carriedPart=22;
type Oval=(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides?:number)=>void;
type Lathe=(color:number,profile:[number,number,number,number,number][],sides:number)=>void;
export const appleSkins=[0xb79239,0x96432c,0x879040,0xc59443,0x788038,0x9c3e29,0xa98d38];

/** Model the handle at the centre of the grasp in bind pose. The suspended
 * body hangs from the animated handle, with a much smaller pendulum motion. */
export function merchandise(rod:Rod,seam:Seam,oval:Oval,section:Lathe,lamp:boolean,detail:boolean){
  const [x,y,z]=gripPoint;
  const at=(u:number,h:number,v:number):Vec3=>[x+u,y+h,z+v];
  const metal=0x393d42,brass=0xb48b51,reed=0xa3744a;
  const bar=lamp?metal:reed;
  const end=lamp?.079:.06;
  rod(bar,at(-end,0,0),at(end,0,0),.021,.021,detail?14:7);
  if(lamp){
    // Six brass mullions, horn sides, rolled shoulder and a vented cap.
    const n=6;
    for(const s of [-1,1]){
      seam(metal,[[at(s*.063,0,0),.009],[at(s*.096,-.027,0),.007],
        [at(s*.117,-.102,0),.006],[at(s*.117,-.198,0),.007]],7,0,false,[0,0,1]);
      rod(brass,at(s*.092,-.198,0),at(s*.123,-.198,0),.014,.011,7);
    }
    const skin=(c:number,base:number,top:number,r:number,q:number)=>
      rod(c,at(0,base,0),at(0,top,0),r,q,n);
    skin(lampHorn,-.437,-.2,.085,.098);
    skin(metal,-.46,-.431,.093,.092);
    skin(brass,-.48,-.453,.098,.078);
    skin(brass,-.216,-.188,.109,.111);
    skin(0x5d755d,-.189,-.134,.115,.045);
    skin(metal,-.134,-.102,.044,.032);
    skin(brass,-.105,-.088,.048,.031);
    for(let i=0;i<n;i++){
      const p=(j:number,h:number,r:number)=>at(Math.sin(j*Math.PI/3)*r,h,Math.cos(j*Math.PI/3)*r);
      rod(brass,p(i,-.44,.085),p(i,-.209,.101),.006,.005,5);
      if(detail){
        rod(brass,p(i,-.193,.114),p(i,-.131,.044),.005,.004,4);
        rod(0x6a5034,p(i,-.42,.09),p(i+1,-.38,.092),.003,.003,4);
      }
    }
    return;
  }
  // An oval wicker basket narrow enough to hang by the hip. The uprights
  // pass alternately over and under the weft and turn over at the rim.
  // The hand closes around a wrapped, straight centre. Each end of the
  // bow is lashed to the rim and continues down the side of the basket.
  for(const s of [-1,1]){
    const bow:[Vec3,number][]=[[at(.046*s,0,0),.015],[at(.064*s,-.002,0),.014],
      [at(.083*s,-.011,0),.013],[at(.103*s,-.038,0),.012],[at(.113*s,-.075,0),.011],
      [at(.119*s,-.125,0),.011],[at(.122*s,-.177,0),.011],[at(.117*s,-.227,0),.008]];
    seam(reed,bow,detail?9:5,0,false,[0,0,1]);
    if(detail){
      for(let j=0;j<4;j++){
        const x=s*(.046+j*.004);
        rod(0x74421f,at(x,0,0),at(x+.003*s,0,0),.0222,.022,10);
        const h=-.18-j*.008;
        rod(j%2?0x996733:0x78441e,at(.12*s,h,0),at(.12*s,h-.008,0),.014,.014,8);
      }
    }
  }
  const ring=(a:number,t:number,d=0)=>at((.084+t*.033+d)*Math.cos(a),
    -.386+t*.218,(.125+t*.059+d)*Math.sin(a));
  for(let j=0;j<(detail?13:5);j++){
    const t=j/(detail?12:4);
    const weft:[Vec3,number][]=[];
    const cells=detail?84:12;
    for(let k=0;k<=cells;k++){
      const a=2*Math.PI*k/cells;
      const d=j===0||j===12?0:.005*Math.cos(14*a+j*Math.PI);
      weft.push([ring(a,t,d),detail?(j===12?.012:.0094):.029]);
    }
    seam([0x926038,0xa67642,0xac7d4f,0x895533][j%4],weft,detail?5:3,0,false,[0,1,0]);
  }
  if(detail){
    for(let k=0;k<28;k++){
      const a=k*Math.PI/14;
      rod(0x7e552c,ring(a,0,.002),ring(a,1,.002),.006,.006,5);
    }
    // Two strands of twisted willow close the upper ends of the stakes.
    for(const s of [-1,1]){
      const strand:[Vec3,number][]=[];
      for(let i=0;i<=224;i++){
        const a=i*Math.PI/112;
        strand.push([ring(a,1+s*.048*Math.sin(28*a),s*.011*Math.cos(28*a)),.0056]);
      }
      seam(s>0?0x906039:0xb38449,strand,5,0,false,[0,1,0]);
    }
  }
  oval(0x6a482b,...at(0,-.378,0),.091,.011,.133,10);
  oval(0x563121,...at(0,-.226,0),.108,.06,.153,12);
  for(let j=0;j<7;j++){
    const a=j*Math.PI/3;
    const c=appleSkins[j],r=.039+.003*Math.sin(4.09*j);
    const fruit=at(j===6?0:.062*Math.cos(a),j===6?-.12:-.164+.007*Math.sin(a*2),
      j===6?0:.117*Math.sin(a));
    if(!detail){oval(c,...fruit,r,r,r,5);continue;}
    const [u,h,v]=fruit;
    const top=(t:number):Vec3=>[u+t*.006*Math.cos(3*a),h+t*r,v+t*.008*Math.sin(4*a+.54)];
    // The stalk grows out of the recessed centre of the crown.
    section(c,[[-.92,.29],[-.83,.56],[-.62,.769],[-.28,.918],[.098,1],
      [.35,.976],[.59,.879],[.768,.69],[.85,.448],[.831,.269],[.712,.136],[.664,.051]]
      .map(([t,w])=>[top(t)[1],r*w,r*w*1.04,top(t)[2],top(t)[0]]),14);
    rod(0x573514,top(.648),top(1.121),.0025,.0017,6);
    if(j===1||j===6){
      const [x,y,z]=top(1.04);
      seam(0x516330,[[[x,y,z],.001],[[x+.014,y+.003,z+.009],.008,.0018],
        [[x+.022,y+.002,z+.013],.009,.002],[[x+.039,y-.006,z+.016],.0004]],6,0,false,[0,0,1]);
    }
  }
}
