import type { Vec3 } from './types';
import type { tailor } from './tailoring';

type Oval=Parameters<typeof tailor>[1];
type Knot=[Vec3,number,number?];
export const iris=0x211815;

// Locations on the shared equine study, in metres from the ground. Each
// fitted strap is a continuous flattened section with a rolled edge.
export function bridle(offset:number,fitted:boolean,oval:Oval,seam:ReturnType<typeof tailor>['seam']){
  const hide=0x473125,trim=0x785337;
  for(const side of [-1,1]){
    const p=(x:number,y:number,z:number):Vec3=>[side*x,y,offset+z];
    const stroke=(colour:number,k:number[][],width:number,depth=width,sides=8)=>{
      const knots:Knot[]=k.map(([x,y,z,r=width,h=depth])=>[p(x,y,z),r,h]);
      seam(colour,knots,sides);
    };
    oval(0x473028,...p(.117,1.763,1.225),.014,.023,.032,14);
    oval(iris,...p(.122,1.761,1.225),.012,.014,.022,14);
    stroke(0x261d1a,[[.122,1.758,1.197,.001],[.126,1.768,1.205],[.129,1.775,1.218],
      [.128,1.775,1.23],[.123,1.768,1.241],[.116,1.76,1.251,.002]],.0035);
    stroke(0x49362d,[[.126,1.76,1.204,.001],[.129,1.752,1.214],[.126,1.749,1.226],
      [.119,1.752,1.24],[.114,1.756,1.246,.001]],.003);
    oval(0x301f1b,...p(.065,1.539,1.393),.007,.013,.024,12);
    stroke(0x422d24,[[.065,1.534,1.37,.0015],[.069,1.546,1.383],
      [.069,1.55,1.396],[.065,1.548,1.409],[.057,1.538,1.417,.002]],.004);
    stroke(0x2e1c17,[[.055,1.477,1.364,.001],[.063,1.49,1.37],[.069,1.503,1.384],
      [.068,1.513,1.4],[.063,1.514,1.416,.001]],.0025);
    if(!fitted)continue;
    const cheek=[
      [.00,1.917,1.074],[.056,1.906,1.077],[.078,1.872,1.083],[.09,1.85,1.086],
      [.1,1.816,1.095],[.106,1.78,1.108],[.116,1.73,1.144],[.124,1.69,1.176],
      [.117,1.65,1.214],[.098,1.602,1.256],[.076,1.55,1.304],[.073,1.526,1.326]
    ];
    stroke(hide,cheek,.005,.013,10);
    stroke(trim,cheek.slice(3).map(([x,y,z])=>[x+.0045,y+.004,z+.006]),.0016);
    stroke(hide,[[.098,1.831,1.092],[.106,1.825,1.124],[.116,1.824,1.164],
      [.115,1.827,1.2],[.097,1.835,1.228],[.081,1.84,1.248],[.06,1.841,1.265],
      [.034,1.84,1.278],[0,1.837,1.281]],.006,.014,12);
    stroke(hide,[[.119,1.659,1.201],[.088,1.61,1.282],[.077,1.596,1.313],
      [.066,1.6,1.36],[.055,1.604,1.39],[.033,1.605,1.408],[0,1.606,1.416]],.005,.014,10);
    stroke(hide,[[.096,1.835,1.093],[.096,1.77,1.034],[.103,1.706,1.013],
      [.085,1.652,1.013],[.066,1.597,1.054],[.048,1.564,1.086],[0,1.556,1.096]],.0045,.011);
    for(const [x,y,z] of [[.106,1.831,1.096],[.13,1.697,1.17],[.118,1.656,1.212]]){
      oval(0xb18a52,...p(x,y,z),.006,.009,.009,9);
      oval(0x684a2f,...p(x+.005,y,z),.002,.004,.004,7);
    }
    const ring=Array.from({length:19},(_,i)=>{
      const t=i*Math.PI/9;
      return [.077,1.517+.024*Math.cos(t),1.324+.024*Math.sin(t)];
    });
    stroke(0x99794e,ring,.0043);
    stroke(hide,[[.077,1.527,1.31],[.084,1.519,1.299],[.09,1.512,1.291],
      [.097,1.509,1.306],[.091,1.513,1.315],[.082,1.518,1.313]],.005,.009);
  }
}

/** Drape the saddle cloth onto the horse's withers. The horse tapers towards
 * the foreleg and the rear of the blanket falls farther down the flank. */
export function saddle(emit:Parameters<typeof tailor>[0],count:()=>number,index:number[],
                       seam:ReturnType<typeof tailor>['seam']){
  // lateral extent, height, rear edge, front edge, difference at front
  const rows=[
    [0,1.485,-.484,.286,0],[.094,1.48,-.477,.282,-.014],[.159,1.45,-.465,.276,-.015],
    [.218,1.409,-.456,.27,-.024],[.249,1.365,-.45,.26,-.035],[.279,1.313,-.438,.253,-.046],
    [.293,1.251,-.42,.243,-.049],[.296,1.187,-.405,.233,-.026],
    [.305,1.119,-.387,.215,-.025],[.306,1.079,-.373,.207,-.026],
    [.306,1.07,-.369,.201,-.027],[.305,1.062,-.365,.195,-.028],
    [.304,1.04,-.357,.188,-.028],[.302,1.035,-.35,.18,-.023],[.299,1.031,-.342,.169,-.019]
  ];
  for(const side of [-1,1]){
    const K=16,start=count();
    for(let i=0;i<rows.length;i++){
      const [x,y,back,front,taper]=rows[i],at=start+i*(K+1);
      for(let j=0;j<=K;j++){
        const t=j/K,w=Math.sin(Math.PI*t);
        // Leave room for the haunch under the rear edge of the blanket.
        const hip=Math.min(1,i*.5)*Math.max(0,1-Math.abs(i-4)*.28);
        const u=x+t*t*taper+.031*hip*Math.pow(1-t,1.8);
        const h=y+.041*t-.040*Math.min(1,i/6)*w;
        const col=i===10||i===13||j===1||j===K-1?0xb28c50:i>=9||j<=1||j>=K-1?0x442d20:0x36444b;
        emit(side*u,h,back+(front-back)*t,col);
        if(i&&j){
          const a=at+j-1,b=a-K-1;
          if(side>0)index.push(b,b+1,a,a,b+1,a+1);
          else index.push(b,a,b+1,b+1,a,a+1);
        }
      }
    }
    const belt=(values:number[][],depth:number,colour:number)=>{
      seam(colour,values.map(([x,h,z])=>[[side*x,h,z],depth,.013]),10,0,false,[0,0,1]);
    };
    belt([[.115,1.463,.086],[.248,1.398,.083],[.29,1.308,.083],[.301,1.227,.083],
      [.309,1.12,.082],[.308,1.048,.081],[.28,.947,.08],[.226,.88,.078],
      [.154,.834,.078],[0,.806,.078]],.039,0x41291c);
    belt([[.162,1.5,-.108],[.241,1.449,-.07],[.298,1.368,-.036],[.322,1.279,-.017],
      [.311,1.189,.024],[.282,1.068,.074],[.27,.999,.137],[.28,.973,.217],[.334,.958,.242],[.353,.953,.244]],.02,0x6d4830);
  }
  const roll=(z:number,height:number,colour:number)=>{
    const knots:Knot[]=[];
    for(let i=-9;i<=9;i++){
      const s=i/9,f=s*s;
      knots.push([[s*.25,height-.139*f,z*(1-.39*f)],.027+.009*f,.041]);
    }
    seam(colour,knots,12,0,false,[0,0,1]);
  };
  roll(-.324,1.571,0x503021);
  roll(.231,1.557,0x5c3524);
}
