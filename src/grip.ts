import clay from '../assets/source/jar.json' with {type:'json'};
import type { tailor } from './tailoring';
import type { Vec3 } from './types';

type Sweep=ReturnType<typeof tailor>['seam'];
type Knot=Parameters<Sweep>[1][number];
export const nail=0xdfa78a;
const axis=clay.depth+clay.setback;
const foot=clay.base-clay.floor;
const lengths=[.589,.622,.565,.445];
const rises=[-.002,.002,.003,.006];

export function jarRadius(h:number){
  return clay.radius*Math.sqrt(1-((h-clay.belly)/clay.rise)**2);
}

/** Form a left or right hand on the same ellipse that was thrown on
 * the wheel. The palm follows the cheek of the vessel. The last two
 * joints of each finger turn inward around it, an opposing thumb behind. */
export function grip(seam:Sweep,tint:number,side:number){
  const ring=(angle:number,h:number,lift:number):Vec3=>{
    const r=jarRadius(h)+lift;
    return [side*r*Math.cos(angle),foot+h,axis+r*Math.sin(angle)];
  };
  const arc=(colour:number,rows:Knot[],sides=14)=>seam(colour,rows,sides,0,false,[0,1,0]);
  arc(tint,[
    [[side*.153,1.235,.479],.029,.026],[[side*.145,1.242,.496],.033,.029],
    [ring(-.487,.153,.034),.035,.029],[ring(-.412,.156,.03),.037,.028],
    [ring(-.315,.158,.026),.041,.025],[ring(-.21,.16,.022),.043,.021],
    [ring(-.093,.16,.02),.044,.019],[ring(-.009,.16,.018),.043,.017],
    [ring(.067,.16,.016),.041,.014],[ring(.121,.16,.015),.037,.011],
    [ring(.159,.16,.013),.028,.007]
  ],24);

  for(let i=0;i<4;i++){
    const r=.0109-i*.00054,length=lengths[i];
    const y=.192-.0211*i,reach=rises[i];
    // Slightly separate the fingers, with a deeper arc and a shorter
    // last phalanx on the little finger. The pads touch first.
    const tip=(t:number,lift:number)=>ring(.082+length*t,
      y+reach*t+.0014*Math.sin(5.1*t+.9*i),lift);
    const section=(t:number,size:number,gap:number):Knot=>[
      tip(t,r*size+gap),r*size*.97,r*size,
    ];
    arc(tint,[
      section(-.179,1.18,.006),section(-.043,1.21,.004),section(.037,1.14,.0024),
      section(.147,.987,.0013),section(.263,.946,.001),section(.337,.981,.001),
      section(.398,1.009,.001),section(.452,.982,.001),section(.514,.915,.0008),
      section(.613,.863,.00087),section(.672,.896,.00087),section(.715,.909,.00077),
      section(.77,.841,.00071),section(.835,.821,.00052),section(.887,.807,.00047),
      section(.918,.757,.00048),section(.949,.67,.00116),section(.978,.473,.00312),
      section(.993,.263,.00498),section(1,.089,.00684)
    ]);
    const cut=(t:number,width:number,depth:number):Knot=>[
      tip(t,r*depth),r*width,r*.119,
    ];
    arc(nail,[cut(.799,.21,1.636),cut(.818,.392,1.636),cut(.86,.492,1.626),
      cut(.918,.483,1.554),cut(.941,.402,1.463),cut(.953,.216,1.372)],12);
  }
  arc(tint,[
    [ring(-.213,.175,.028),.02,.016],[ring(-.311,.185,.021),.021,.016],
    [ring(-.39,.191,.018),.019,.016],[ring(-.472,.196,.016),.017,.014],
    [ring(-.55,.202,.014),.015,.013],[ring(-.614,.206,.014),.0145,.013],
    [ring(-.688,.211,.014),.014,.0127],[ring(-.763,.213,.013),.013,.0119],
    [ring(-.818,.214,.012),.012,.011],[ring(-.86,.215,.012),.009,.009],
    [ring(-.882,.215,.012),.005,.005],[ring(-.894,.215,.011),.001,.001]
  ]);
}

// Inverse of the sweep above. Use the bind pose so that knuckle creases,
// tendons and the pale free edge of each nail follow both rotating hands.
// Distances in this short surface calculation are millimetres.
export const handFinish=`
// Coordinates in the hanging hand. The tendons spread across the back
// of the hand and meet the first row of joints under the knuckles.
void restingHand(vec4 mark,float pixel,inout vec3 dye,inout float relief){
  float nearHand=1.-smoothstep(.003,.011,pixel);
  if(nearHand<=0.)return;
  float fine=1.-smoothstep(.0007,.0029,pixel);
  vec3 p=mark.xyz*1000.;
  float fan=smoothstep(-7.,79.,p.y);
  float spacing=mix(11.6,20.7,fan)+max(0.,p.y-76.)*.043;
  float digit=clamp(floor(2.-p.z/spacing),0.,3.);
  float root=vec4(69.,72.,69.,61.)[int(digit)];
  float reach=vec4(84.,92.,87.,74.)[int(digit)];
  float across=p.z-(1.5-digit)*spacing;
  float along=(p.y-root)/reach;
  float knuckle=1.-smoothstep(.02,.19,abs(along));
  float joint=min(abs(along-.417),abs(along-.681));
  float fold=abs(joint-.009+.0007*across*across+.004*sin(across));
  float wrinkle=(1.-smoothstep(.002,.021,fold))*fine;
  float ridge=1.-smoothstep(.47,5.75,abs(across+.93*sin(p.y*.117+digit)));
  float back=smoothstep(.0,17.,p.y)*(1.-smoothstep(54.,78.,p.y))*smoothstep(0.,12.,p.x);
  float thumb=smoothstep(38.,50.,p.z);
  float tendon=back*ridge;
  float vein=1.-smoothstep(.1,2.1,abs(p.z+.409*p.y-18.+2.*sin(.142*p.y)));
  float shade=.068*tendon-.142*wrinkle-.25*(1.-smoothstep(1.,27.,p.y))-
    .191*fan*smoothstep(6.7,11.3,abs(across))*(1.-thumb);
  float warm=knuckle+.86*(1.-smoothstep(.021,.155,joint))+.5*smoothstep(.81,1.,along);
  float grain=sin(3.21*p.y+sin(1.34*p.z))*cos(2.84*p.z+.65*p.y);
  dye*=1.+nearHand*(vec3(.084,-.139,-.086)*warm+vec3(-.173,.03,.079)*vein*back+
    shade+.052*grain*fine);
  relief+=.001*nearHand*(.43*tendon+.132*vein*back+.24*knuckle*ridge-.182*wrinkle+.036*grain*fine);
  if(mark.w>2.42){
    float edge=smoothstep(.846,.919,along+.002*across*across);
    dye*=vec3(.886,.897,1.)+vec3(.319,.436,.43)*edge;
  }
}
void workingHands(vec4 mark,float pixel,inout vec3 dye,inout float relief){
  float mm=1000.*pixel;
  float fine=1.-smoothstep(.65,2.44,mm);
  float nearHand=1.-smoothstep(2.85,9.1,mm);
  if(nearHand<=0.)return;
  vec2 radial=vec2(abs(mark.x),mark.z-${axis});
  float angle=atan(radial.y,radial.x),h=1000.*(mark.y-${foot});
  float k=clamp(floor((192.-h)/21.1+.5),0.,3.);
  float arc=vec4(${lengths})[int(k)];
  float run=vec4(${rises})[int(k)]*1000.;
  float t=(angle-.082)/arc;
  float ratio=clamp(t,0.,1.);
  float s=140.*angle;
  float d=h-(192.-21.1*k+run*ratio+1.4*sin(5.1*ratio+.9*k));
  float r=10.9-k*.54;
  float side=abs(d)/r;
  float grain=sin(s*2.6+sin(h*1.65))*sin(h*3.1-s*.59);
  float pad=smoothstep(-.116,.114,angle);
  float tip=smoothstep(.72,.99,t);
  float arch=t+.00048*d*d+.009*sin(d*1.15+k);
  vec2 fold=abs(arch-vec2(.397,.699));
  float joint=1.-smoothstep(.031,.158,min(fold.x,fold.y));
  // Groups of very short skin folds interrupt the cooler tendon ridges.
  float crease=min(abs(fold.x-.022),min(.68*fold.x,abs(fold.y-.018)));
  float line=(1.-smoothstep(.0008,.012,crease))*(1.-smoothstep(.24,.81,side))*fine;
  // Tendons fan out from the wrist to the backs of four knuckles.
  float fan=smoothstep(-110.,11.,s);
  float spacing=mix(7.,21.1,fan);
  float across=h-160.35-.178*min(s,0.);
  float ridge=abs(fract(across/spacing+.022*sin(s*.125+k))-.5);
  float cords=1.-smoothstep(.0,.244,ridge);
  float back=smoothstep(-91.,-57.,s)*(1.-smoothstep(-8.,17.,s));
  float root=1.-smoothstep(.1,1.,length(vec2((s-7.)*.076,ridge*2.9)));
  float tissue=.49*root+pad*(.68*joint+.65*tip);
  float vein=abs(across+.31*s+19.+2.5*sin(.154*s)+.47*sin(.61*s));
  float blue=(1.-smoothstep(.2,2.4,vein))*back;
  float freckle=sin(s*.693+.11*h)*sin(.84*h+.32*s)+.56*sin(.805*s-.131*h);
  float shade=.068*back*cords+.065*grain*fine-.28*line-
    .152*pad*smoothstep(.59,.98,side)+.036*freckle-.214*(1.-smoothstep(-97.,-61.,s));
  dye*=1.+nearHand*(vec3(.143,-.081,-.034)*tissue+
    vec3(-.167,.037,.113)*blue+vec3(shade));
  relief+=.001*nearHand*(.529*back*cords+.26*root+.18*blue+
    .229*pad*joint-.173*line+.036*grain*fine);
  if(mark.w>2.2){
    float distal=t+.172*side*side+.0032*grain;
    float edge=smoothstep(.924,.956,distal);
    float base=1.-smoothstep(.81,.85,t+.17*side*side);
    float rim=smoothstep(.33,.51,side);
    dye*=mix(vec3(1.),vec3(.91,.892,1.)*(1.-.262*rim)+
      vec3(.33,.484,.53)*(edge+.38*base),nearHand);
    relief+=.00016*nearHand*(edge*.63-rim);
  }
}
`;
