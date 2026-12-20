import { MathUtils, Vector3 } from 'three';
import type { Vec3 } from './types';

type Vertex=(x:number,y:number,z:number,color:number,dyed?:boolean,shade?:number)=>void;
type Knot=[Vec3,number,number?];
type ClothRow=[number,number,number,number];
type Oval=(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides?:number)=>void;

export type Cut='skirt'|'tunic'|'sleeve';
const {sin,cos}=Math;
const ease=MathUtils.smoothstep;

/** Shape the pattern before it is graded to fit a particular wearer.
 * The edging and its underlying cloth use the same height and angle,
 * independent of the number and spacing of their mesh rings. */
export function fold(cut:Cut,h:number,t:number,side:number):[radius:number,rise:number,shade:number]{
  let r:number,d:number,shadow:number;
  if(cut==='sleeve'){
    // At the elbow, surplus wool gathers on the inside of the bend.
    // On the outside the same length of cloth is pulled almost straight.
    const across=cos(t)*side;
    const inside=.54+.46*sin(t);
    const elbow=(1.-ease(Math.abs(h-1.071),.037,.154))*(.36+.64*inside);
    const cuff=1.-ease(Math.abs(h-.926),.019,.084);
    const tuck=cos(91*(h-1.068)+1.62*across-.58*sin(2*t));
    const ripple=sin(104*(h-.927)-1.9*across+.42*sin(t));
    const seam=sin(t*5+.71*cos(2*t)+4.8*h+.27*side);
    r=(.043*seam+.013*sin(9*t-5*h))*(.45+.55*ease(h,.858,.931))+
      .104*elbow*tuck+.071*cuff*ripple;
    d=.002*seam+.011*elbow*across-.006*cuff*across;
    shadow=.16*elbow*(1-tuck)+.095*cuff*(1-ripple)+.044*(1-seam);
  }else if(cut==='skirt'){
    const waist=ease(h,.691,.983);
    const grain=t+.051*sin(3*t+1.1*h)-.028*cos(5*t-1.8*h);
    const wave=11*grain+1.49*h+.54*sin(2*t+h);
    const pleat=.71*cos(wave)-.23*cos(2*wave)+.176*sin(7*t-1.28*h);
    const sag=cos(41*(h-.819)+1.54*sin(3*t)+sin(2*t));
    r=(.101-.064*waist)*pleat+.028*sag*waist*(1.-ease(h,.9,.98));
    d=(1.-waist)*(.009*sin(3*t)+.006*sin(5*t+.91)+.004*pleat);
    shadow=.225*Math.max(0,-pleat)+.066*waist*(1.+sag);
  }else{
    const waist=1.-ease(Math.abs(h-1.066),.024,.15);
    const chest=ease(h,1.098,1.3)*(1.-ease(h,1.33,1.43));
    const pull=cos(83*(h-1.042)+1.84*sin(2*t)+.61*sin(5*t));
    const pleat=cos(8*t+1.17*sin(3*t+5*h)-2.11*h);
    const dart=sin(2.5*t+1.22*sin(2*t)+7*h)*cos(t*.5);
    r=.034*pleat+.041*waist*pull+.026*chest*dart;
    d=.012*waist*sin(3*t+.57)+.009*chest*sin(2*t+1.23);
    shadow=.097*waist*(1.-pull)+.068*(1.-pleat)+.084*chest*Math.abs(cos(t));
  }
  return [1+r,d,1.-shadow];
}

/** Accessories share the actor's pivot, buffers, material and instanced draw. */
export function tailor(vertex:Vertex,oval:Oval,count:()=>number,triangles:number[]){
  // Transport the same cross-section along an articulated curve. The sleeve
  // turns at the elbow without a seam between two intersecting cylinders.
  function seam(color:number,knots:Knot[],n=8,folds=0,dyed=false,across:Vec3=[1,0,0],sleeve=false){
    const u=new Vector3(...across),v=new Vector3(),axis=new Vector3();
    let start=count();
    const first=start;
    for(let i=0;i<knots.length;i++){
      const [p,r,h=r]=knots[i],b=knots[Math.max(0,i-1)][0],a=knots[Math.min(knots.length-1,i+1)][0];
      axis.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).normalize();
      u.addScaledVector(axis,-axis.dot(u)).normalize();
      v.crossVectors(axis,u);
      for(let j=0;j<n;j++){
        const t=Math.PI*2*j/n;
        const crease=folds*t+.24*i+.82*Math.sin(2*t-.22*i);
        const bent=sleeve?ease(i,6,12)*(1.-ease(i,22,28)):0;
        const gather=bent*cos(1.717*i+1.82*sin(t)+.61*cos(2*t+.135*i));
        const k=folds?1+.048*sin(crease)-.018*cos(crease*2)+.087*gather:1;
        const x=r*k*Math.cos(t),y=h*k*Math.sin(t);
        const d=folds?.004*sin(t*2.0+.62*i)+.008*bent*sin(t+.118*i):0;
        vertex(p[0]+u.x*x+v.x*y+axis.x*d,p[1]+u.y*x+v.y*y+axis.y*d,p[2]+u.z*x+v.z*y+axis.z*d,
          color,dyed,1.-.122*(bent-gather));
        if(i){
          const l=start+j,q=start+(j+1)%n;
          triangles.push(l-n,q-n,l,q-n,q,l);
        }
      }
      start+=n;
    }
    // Finish both ends of a sweep. The inside of a moving shoulder
    // or a curled fingertip can come into view from above.
    for(const end of [false,true]){
      const centre=count(),ring=end?start-n:first;
      vertex(...knots[end?knots.length-1:0][0],color,dyed);
      for(let j=0;j<n;j++){
        const a=ring+j,b=ring+(j+1)%n;
        if(end)triangles.push(centre,a,b);
        else triangles.push(centre,b,a);
      }
    }
  }
  // The mantle wraps over the shoulders, opening into a single sheet behind
  // the body. The hem turns back on itself and both sides receive light.
  function cloak(color:number,dyed:boolean,y:number,z:number,riding:boolean,distant=false){
    // rise, half span, centre at back, depth of turn around the body
    const pattern:ClothRow[]=riding?[
      [.755,.332,-.483,.101],[.769,.33,-.487,.103],[.794,.327,-.476,.101],
      [.838,.32,-.443,.092],[.906,.315,-.386,.104],[.99,.302,-.314,.094],
      [1.07,.293,-.263,.084],[1.17,.283,-.216,.094],[1.27,.268,-.192,.13],
      [1.334,.269,-.179,.17],[1.39,.208,-.158,.175],[1.432,.144,-.126,.163],
      [1.448,.094,-.109,.121]
    ]:[
      [.233,.318,-.325,.145],[.252,.321,-.328,.145],[.279,.318,-.321,.144],
      [.411,.313,-.306,.145],[.576,.302,-.28,.133],[.734,.29,-.255,.12],
      [.921,.282,-.243,.092],[1.103,.274,-.222,.061],[1.239,.257,-.168,.037],
      [1.302,.235,-.144,.032],[1.349,.206,-.129,.033],[1.385,.17,-.109,.037],
      [1.402,.106,-.094,.045]
    ];
    const rows=distant?[pattern[0],pattern[5],pattern[9],pattern[12]]:pattern;
    const n=distant?4:52;
    for(const inside of [false,true]){
      let start=count();
      for(let i=0;i<rows.length;i++){
        const [h,span,back,turn]=rows[i];
        for(let j=0;j<=n;j++){
          const s=2*j/n-1,t=s*1.37;
          const phase=s*21+1.15*Math.sin(5*s+h*1.6)+.85*h;
          const k=Math.min(1,(1.57-h)*2.2);
          const r=(.021*Math.cos(phase)-.004*Math.cos(2*phase)+.007*Math.sin(11*s))*k;
          const d=turn*(1-Math.cos(t))/.801;
          const x=span*Math.sin(t)/.98-r*Math.sin(t);
          const a=(.032*s*s+.012*Math.sin(7*s)-.49*r)*Math.max(0,1-.9*(h-rows[0][0]));
          const f=back+d+r*Math.cos(t)+(inside?.004:0)+.0024*Math.sin(3*s);
          vertex(x,y+h+a,z+f,color,dyed);
          if(i&&j){
            const l=start+j-1,q=l+1,b=l-n-1;
            if(inside)triangles.push(b,b+1,l,l,b+1,q);
            else triangles.push(b,l,b+1,b+1,l,q);
          }
        }
        start+=n+1;
      }
    }
  }

  function palm(tint:number,side:number,wrist:Vec3,nail?:number){
    const [x,h,z]=wrist;
    const point=(out:number,down:number,forward:number):Vec3=>[x+side*out,h-down,z+forward];
    seam(tint,[
      [point(0,-.025,-.005),.022,.03],[point(0,-.012,-.003),.023,.031],
      [point(.001,0,0),.021,.032],[point(.001,.017,.002),.022,.035],
      [point(.001,.032,.003),.021,.039],[point(.002,.045,.003),.019,.042],
      [point(.003,.059,.002),.017,.043],[point(.003,.067,.001),.016,.042],
      [point(.002,.076,.001),.012,.037],[point(.001,.082,.003),.005,.028]
    ],20);
    for(let i=0;i<4;i++){
      // Start each metacarpal inside the hand. Curl the last two joints
      // progressively more towards the palm from index to little finger.
      const d=.031-.0207*i, j=[.069,.072,.069,.061][i];
      const length=[.084,.092,.087,.074][i],r=[.0106,.0107,.0101,.0093][i];
      const base=.055+.042*i,middle=.353+.112*i,tip=.672+.129*i;
      const digit=(u:number,offset=0):Vec3=>{
        const a=length*Math.min(.423,u),b=length*Math.max(0,Math.min(.279,u-.423));
        const c=length*Math.max(0,u-.702),angle=u>.702?tip:u>.423?middle:base;
        const out=.008-.006*(1-ease(u,-.327,.01))-a*sin(base)-b*sin(middle)-c*sin(tip);
        const down=j+a*cos(base)+b*cos(middle)+c*cos(tip);
        return point(out+offset*cos(angle),down+offset*sin(angle),
          d+.0039*(1.46-i)*u+.0016*sin(3*u+.41*i));
      };
      seam(tint,[
        [digit(-.318),r*.79],[digit(-.146),r*1.13],[digit(.008),r*1.19],
        [digit(.104),r*1.053],[digit(.26),r*.929],[digit(.374),r*.984],
        [digit(.423),r*1.026],[digit(.481),r*.976],[digit(.589),r*.875],
        [digit(.702),r*.92],[digit(.774),r*.842],[digit(.879),r*.833],
        [digit(.923),r*.773],[digit(.968),r*.604],[digit(.991),r*.347],[digit(1),r*.09]
      ],10,0,false,[0,0,1]);
      if(nail)seam(nail,[
        [digit(.78,r*.787),r*.22,r*.098],[digit(.813,r*.799),r*.459,r*.112],
        [digit(.863,r*.818),r*.515,r*.123],[digit(.915,r*.773),r*.489,r*.117],
        [digit(.952,r*.67),r*.381,r*.094],[digit(.968,r*.599),r*.19,r*.084]
      ],8,0,false,[0,0,1]);
    }
    seam(tint,[
      [point(-.004,.003,.014),.016],[point(-.008,.021,.028),.018],
      [point(-.011,.033,.036),.016],[point(-.016,.047,.042),.014],
      [point(-.021,.058,.046),.013],[point(-.024,.068,.048),.0118],
      [point(-.025,.078,.049),.0123],[point(-.026,.088,.047),.011],
      [point(-.025,.096,.043),.01],[point(-.024,.101,.041),.0071],
      [point(-.023,.103,.039),.001]
    ],12);
    if(nail)seam(nail,[[point(-.026,.08,.06),.004,.0012],[point(-.026,.086,.059),.0067,.0013],
      [point(-.025,.093,.056),.0064,.0013],[point(-.024,.099,.052),.004,.001]],9);
  }

  // Pleated leather gathered at the neck. The thong loops around the
  // wearer's belt, so the bag follows the hips when the wearer walks.
  function purse(tint:number){
    const point=(x:number,h:number,z:number):Vec3=>[-.135+x,.975+.85*(h-.975),.132+z];
    seam(tint,[
      [point(.007,.808,.019),.009,.008],[point(.002,.815,.019),.037,.024],
      [point(0,.836,.018),.054,.036],[point(-.004,.862,.014),.057,.039],
      [point(-.004,.889,.011),.053,.038],[point(-.003,.913,0),.041,.03],
      [point(.001,.934,-.012),.026,.018],[point(.003,.948,-.015),.023,.018],
      [point(.002,.954,-.013),.036,.025],[point(.001,.963,-.012),.032,.024]
    ],26,7);
    for(const side of [-1,1]){
      const a=side*.011;
      seam(0x68452c,[
        [point(a,.93,-.011),.01,.006],[point(a,.95,-.019),.011,.007],
        [point(a+.009,.985,-.028),.01,.007],[point(a+.018,1.005,-.045),.012,.007],
        [point(a+.022,.99,-.058),.01,.006]
      ],7);
    }
    seam(0x9d7952,[[point(0,.933,-.01),.036,.029],[point(0,.941,-.011),.034,.029]],16,3);
    oval(0xab8556,...point(.003,.938,.019),.009,.008,.006,7);
  }

  /** Front panels follow the curved tunic and disappear beneath the
   * waist belt. The light edging and turnover share the moving pleats. */
  function apron(potter:boolean){
    const cloth=potter?0x86583c:0x996944, edge=potter?0x724029:0x724928;
    const binding=potter?0xaa7851:0xc6996d;
    // Height, half span of the *untrimmed* ellipse, depth, wrap in radians.
    const panels:ClothRow[][]=[
      [[.529,.271,.221,1.01],[.533,.273,.226,1.01],[.537,.273,.227,1.01],
        [.541,.273,.227,1.01],[.547,.273,.226,1.01],[.614,.261,.217,1.01],
        [.676,.25,.208,1.02],[.731,.242,.195,1.025],[.783,.232,.181,1.027],
        [.849,.224,.174,1.022],[.899,.215,.163,1.008],[.934,.203,.152,.991],
        [.953,.193,.146,.963],[.969,.179,.136,.923]],
      [[.994,.17,.14,.98],[1.011,.191,.153,.925],[1.038,.205,.157,.842],
        [1.084,.208,.153,.761],[1.141,.207,.158,.71],[1.198,.211,.161,.66],
        [1.241,.218,.159,.607],[1.251,.218,.159,.602],[1.254,.218,.16,.599],
        [1.258,.217,.16,.597],[1.261,.215,.157,.593]]
    ];
    const n=36;
    for(const [k,rows] of panels.entries()){
      let start=count();
      for(const [i,[h,w,d,wrap]] of rows.entries()){
        const a=k?rows.length-i-1:i;
        for(let j=0;j<=n;j++){
          const f=2*j/n-1,t=f*wrap;
          const s=Math.sin(t),c=Math.cos(t),hem=Math.min(a,j,n-j);
          const fold=Math.sin(15*t+1.17*Math.cos(t*3+h*5)+h*4);
          const pleat=(.005*fold+.002*Math.sin(28*t+h*6))*Math.min(1,Math.abs(h-.976)*6);
          const rise=(k?.018:-.024)*(t*t-.5)+pleat*.35+.003*Math.cos(t*9+4*h);
          const bend=hem===0?-.004:hem===1?.001:0;
          const color=hem<2?edge:hem===2?binding:cloth;
          vertex((w+pleat)*s,h+rise*Math.min(1,Math.abs(h-.978)*9),
            (d+pleat+bend)*c,color,true);
          if(i&&j){
            const l=start+j-1,b=l-n-1;
            triangles.push(b,b+1,l,l,b+1,l+1);
          }
        }
        start+=n+1;
      }
    }
    for(const side of [-1,1]){
      const p=(x:number,h:number,z:number):Vec3=>[side*x,h,z];
      seam(edge,[[p(.107,1.236,.132),.012,.004],[p(.11,1.266,.135),.013,.005],
        [p(.103,1.308,.141),.013,.005],[p(.097,1.348,.138),.013,.005],
        [p(.095,1.394,.108),.013,.005],[p(.102,1.421,.045),.012,.005]],9);
      oval(0xc99a5f,...p(.107,1.244,.142),.007,.007,.004,8);
    }
  }

  function bentSleeve(c:number,side:number,y:number,z:number,kind:string,hand:Vec3){
    const pottery=kind==='potter',playing=kind==='child';
    const fit=playing?.208/.232:1;
    const point=(x:number,h:number,d:number):Vec3=>[side*x*fit,y+h,z+d];
    const wrist=(t:number):Vec3=>[side*.232*fit*(1-t)+hand[0]*t,(y+1.088)*(1-t)+hand[1]*t,(z+.204)*(1-t)+hand[2]*t];
    const arm:Knot[]=[
      [point(.098,1.392,.003),.024,.05],[point(.126,1.397,.004),.032,.062],
      [point(.153,1.389,.005),.043,.068],[point(.174,1.379,.006),.055,.073],
      [point(.187,1.361,.01),.066,.077],[point(.193,1.339,.019),.073,.08],
      [point(.202,1.304,.036),.074,.08],[point(.209,1.269,.056),.068,.075],
      [point(.215,1.235,.076),.065,.07],[point(.218,1.201,.096),.062,.068],
      [point(.221,1.176,.112),.064,.07],[point(.224,1.161,.122),.06,.064],
      [point(.226,1.145,.134),.066,.067],[point(.228,1.128,.146),.061,.062],
      [point(.23,1.108,.166),.06,.065],[point(.23,1.095,.187),.061,.061],
      [point(.23,1.089,.21),.062,.061],[wrist(.112),.059,.062],
      [wrist(.17),.063,.062],[wrist(.218),.058,.057],[wrist(.254),.062,.066],
      [wrist(.31),.061,.063],[wrist(.348),.058,.056],[wrist(.39),.063,.059],
      [wrist(.455),.058,.056],[wrist(.506),.054,.056],[wrist(.54),.055,.054],
      [wrist(.565),.052,.05],[wrist(.64),.047],[wrist(.866),.039],[wrist(.968),.035],
    ];
    if(playing){
      // Grade a child's sleeves around the narrower shoulders. Ease
      // back to the full cuff size at the bindings of the bracer.
      for(const row of arm){
        const t=.808+.192*ease(row[0][2],.197,.34);
        row[1]*=t;
        if(row[2]!==undefined)row[2]*=t;
      }
    }else if(pottery){
      // The elbow must pass over the back of the counter. Keep the
      // shoulder and the palm where they were at the wheel.
      for(const [p] of arm){
        const bend=Math.max(0,Math.min(1,(y+1.304-p[1])/.212,(z+.515-p[2])/.283));
        p[1]+=.061*bend;
      }
    }
    seam(c,arm,24,5,true,[1,0,0],true);
    if(pottery){
      seam(0xceb595,[[wrist(.56),.061],[wrist(.592),.063],[wrist(.64),.057],[wrist(.691),.059],
        [wrist(.732),.053],[wrist(.763),.055],[wrist(.824),.049],[wrist(.848),.045]],18,5,true);
      seam(0xb28e6d,[[wrist(.584),.064],[wrist(.603),.064],[wrist(.614),.061]],18,5,true);
    }else{
      seam(0x483227,[[wrist(.572),.056],[wrist(.592),.059],[wrist(.653),.055],[wrist(.844),.045],
        [wrist(.888),.047],[wrist(.908),.044],[wrist(.933),.038]],16);
      for(const t of [.603,.85]){
        const r=t<.75?.06:.048;
        seam(0x7a5032,[[wrist(t),r],[wrist(t+.013),r+.001],[wrist(t+.032),r],[wrist(t+.045),r-.003]],16);
        const [x,h,d]=wrist(t+.022);
        oval(0xad8c5d,x+side*(r-.005),h+.006,d+.021,.004,.005,.005,6);
      }
    }
  }
  return {seam,cloak,bentSleeve,palm,purse,apron};
}
