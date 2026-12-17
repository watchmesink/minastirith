import { Vector3 } from 'three';
import type { Vec3 } from './types';

type Vertex=(x:number,y:number,z:number,color:number,dyed?:boolean)=>void;
type Knot=[Vec3,number,number?];
type ClothRow=[number,number,number,number];
type Oval=(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides?:number)=>void;

/** Accessories share the actor's pivot, buffers, material and instanced draw. */
export function tailor(vertex:Vertex,oval:Oval,count:()=>number,triangles:number[]){
  // Transport the same cross-section along an articulated curve. The sleeve
  // turns at the elbow without a seam between two intersecting cylinders.
  function seam(color:number,knots:Knot[],n=8,folds=0,dyed=false,across:Vec3=[1,0,0]){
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
        const k=folds?1+.048*Math.sin(crease)-.018*Math.cos(crease*2):1;
        const x=r*k*Math.cos(t),y=h*k*Math.sin(t);
        const d=folds?.004*Math.sin(t*2.0+.62*i):0;
        vertex(p[0]+u.x*x+v.x*y+axis.x*d,p[1]+u.y*x+v.y*y+axis.y*d,p[2]+u.z*x+v.z*y+axis.z*d,color,dyed);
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

  function palm(tint:number,side:number,wrist:Vec3){
    const [x,h,z]=wrist;
    const point=(out:number,down:number,forward:number):Vec3=>[x+side*out,h-down,z+forward];
    seam(tint,[
      [point(0,-.025,-.005),.022,.03],[point(0,-.012,-.003),.023,.031],
      [point(.001,0,0),.021,.032],[point(.002,.021,.005),.023,.037],
      [point(.003,.047,.008),.021,.043],[point(.005,.067,.009),.018,.042],
      [point(.005,.077,.009),.014,.036],[point(.004,.082,.01),.006,.031]
    ],14);
    for(let i=0;i<4;i++){
      const d=.039-.02*i, j=.071-.003*Math.abs(i-1), length=[.082,.091,.083,.068][i];
      const r=.0107-i*.00058,k=.021+.005*i;
      const digit=(u:number,bend:number,spread:number):Vec3=>point(.009-bend*k,j+u*length,d+spread*(1.1-i));
      seam(tint,[
        [digit(-.14,-.01,0),r*1.23],[digit(.023,.0,.001),r*1.06],
        [digit(.237,.047,.002),r*.94],[digit(.417,.168,.003),r],
        [digit(.519,.248,.0036),r*.91],[digit(.711,.535,.004),r*.82],
        [digit(.81,.74,.004),r*.79],[digit(.875,.94,.004),r*.624],
        [digit(.91,1.037,.004),r*.37],[digit(.928,1.092,.004),.0007]
      ],8,0,false,[0,0,1]);
    }
    seam(tint,[
      [point(-.007,.006,.02),.016],[point(-.01,.021,.032),.017],
      [point(-.015,.036,.041),.015],[point(-.021,.052,.049),.013],
      [point(-.024,.068,.054),.012],[point(-.025,.081,.053),.011],
      [point(-.024,.087,.052),.008],[point(-.022,.09,.051),.001]
    ],9);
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

  function bentSleeve(c:number,side:number,y:number,z:number,pottery:boolean,hand:Vec3){
    const point=(x:number,h:number,d:number):Vec3=>[side*x,y+h,z+d];
    const wrist=(t:number):Vec3=>[side*.232*(1-t)+hand[0]*t,(y+1.088)*(1-t)+hand[1]*t,(z+.204)*(1-t)+hand[2]*t];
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
    if(pottery){
      // The elbow must pass over the back of the counter. Keep the
      // shoulder and the palm where they were at the wheel.
      for(const [p] of arm){
        const bend=Math.max(0,Math.min(1,(y+1.304-p[1])/.212,(z+.515-p[2])/.283));
        p[1]+=.061*bend;
      }
    }
    seam(c,arm,20,5,true);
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
