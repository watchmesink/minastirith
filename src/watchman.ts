import type { tailor } from './tailoring';
import type { Vec3 } from './types';

type Rod=(color:number,a:Vec3,b:Vec3,ra:number,rb?:number,sides?:number)=>void;
type Seam=ReturnType<typeof tailor>['seam'];
type Oval=(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides?:number)=>void;
type Row=[number,number,number,number?,number?];
type Turn=(color:number,rows:Row[],sides:number)=>void;

const iron=0x393d42,steel=0x9aadb8,bronze=0xad8a4c,leather=0x493326;
export const swordPart=23;
export const staff=[-.265,.314] as const;

/** Flare the lower edge over the nape, high over the eyes. Apply this
 * after riveting the fittings so that the rolls and the hinges follow
 * the rim. The top of the skull and the bottom of the cheeks stay put. */
export function inclineRim(vertices:number[],start:number){
  for(let i=start;i<vertices.length;i+=3){
    const y=vertices[i+1],z=vertices[i+2];
    const t=Math.max(0,Math.min(1,(y-1.552)/.064,(1.734-y)/.082));
    vertices[i+1]+=t*t*(3-2*t)*(.128*z-.011*Math.max(0,-z/.115)**2);
  }
}

/** A raised skull, padded suspension, bound rim, hinged cheek pieces
 * and a chin strap. Both levels of detail use the same metalwork. */
export function helmet(turn:Turn,seam:Seam,oval:Oval,ceremonial:boolean,detail:boolean){
  const edge=ceremonial?steel:bronze,top=ceremonial?1.884:1.795;
  const skull:Row[]=[[1.623,.107,.125,.012],[1.658,.111,.127,.012],
    [1.685,.108,.122,.011],[1.71,.101,.114,.01],[1.731,.09,.102,.008],
    [1.749,.074,.084,.005],[ceremonial?1.782:1.765,.053,.061,.001],
    [top-.018,.026,.032,-.004],[top,.009,.011,-.006]];
  turn(steel,detail?skull:[0,2,4,6,8].map(i=>skull[i]),detail?36:12);
  const band:Row[]=[[1.622,.109,.126,.012],[1.626,.115,.132,.012],
    [1.649,.115,.132,.012],[1.656,.113,.129,.012],[1.658,.107,.125,.012]];
  turn(iron,detail?band:[band[0],band[2]],detail?36:12);
  if(detail){
    // Padded brow under the metal, recessed behind the rolled edge.
    turn(leather,[[1.615,.096,.115,.012],[1.617,.104,.121,.012],
      [1.622,.108,.126,.012],[1.633,.107,.125,.012]],36);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      const ridge:[Vec3,number,number][]=skull.map(([h,w,d,p=0],i)=>[
        [Math.sin(a)*w,h,p+Math.cos(a)*d],(k%2?.0021:.004)*(1-.52*i/8),.0024]);
      seam(k%2?iron:steel,ridge,6,0,false,[Math.cos(a),0,-Math.sin(a)]);
    }
    for(const h of [1.623,1.649]){
      turn(edge,[[h,.113,.131,.012],[h+.002,.117,.134,.012],
        [h+.004,.117,.134,.012],[h+.006,.113,.13,.012]],36);
    }
    turn(iron,[[top-.017,.027,.032,-.004],[top-.008,.021,.024,-.005],
      [top+.003,.012,.014,-.006]],18);
  }
  for(const s of [-1,1]){
    const plate:Row[]=[[1.514,.007,.012,.075,s*.066],[1.52,.011,.029,.065,s*.069],
      [1.543,.013,.047,.048,s*.08],[1.569,.012,.061,.028,s*.098],
      [1.591,.01,.057,.018,s*.106],[1.611,.01,.049,.015,s*.107],
      [1.634,.009,.048,.014,s*.104]];
    turn(steel,detail?plate:[0,2,4,6].map(i=>plate[i]),detail?16:6);
    if(!detail)continue;
    // The lining reaches the temples. The cheek pieces tuck below the
    // ears and sweep forward along the jaw, short of the rolled collar.
    turn(leather,plate.slice(1).map(([h,w,d,z,x])=>[h,w+.003,d-.003,z,x!-s*.012]),12);
    for(const side of [-1,1]){
      const rolled:[Vec3,number][]=plate.map(([h,,d,p,x])=>[[x!,h,p!+side*d],.0025]);
      seam(iron,rolled,6);
    }
    for(const [x,r,c] of [[.115,.018,iron],[.12,.013,edge],[.124,.006,steel]])
      oval(c,x*s,1.619,.021,.004,r,r,10);
    for(let i=0;i<6;i++){
      const a=s*(i+.5)*Math.PI/6;
      oval(steel,.115*Math.sin(a),1.638,.012+.132*Math.cos(a),.0035,.0035,.0035,7);
    }
    for(const k of [1,2,3]){
      const [y,w,,z,x]=plate[k];
      oval(edge,x!+s*w,y,z!+.009,.0032,.0035,.0035,6);
    }
    seam(leather,[[[s*.072,1.526,.069],.009,.003],[[s*.072,1.518,.074],.009,.003],
      [[s*.061,1.51,.087],.009,.003],[[s*.045,1.5,.099],.009,.003],
      [[s*.027,1.491,.108],.009,.003],[[s*.012,1.488,.112],.009,.003],
      [[0,1.487,.113],.009,.003]],10,0,false,[0,0,1]);
  }
}

/** Separate overlapping lames, deepest at the deltoid. The hem of
 * each plate covers the smaller top of the one underneath. */
export function pauldron(turn:Turn,oval:Oval,side:number){
  const at=(h:number)=>side*(.222-.16*(h-1.216));
  const ring=(h:number,r:number):Row=>[h,r,r+.012,-.004,at(h)];
  for(let i=0;i<3;i++){
    const h=1.209+i*.037,r=.079+.0032*i;
    turn(iron,[ring(h-.004,r+.001),ring(h+.005,r+.003),ring(h+.012,r)],18);
    turn(steel,[ring(h+.004,r),ring(h+.009,r+.001),ring(h+.036,r-.004),ring(h+.053,r-.012)],18);
    oval(bronze,at(h)+side*.044,h+.017,.07+i*.003,.005,.005,.005,6);
  }
  turn(iron,[ring(1.316,.088),ring(1.324,.092),ring(1.332,.089)],20);
  turn(steel,[ring(1.324,.09),ring(1.341,.091),ring(1.363,.084),ring(1.386,.071),
    ring(1.406,.056),ring(1.417,.035),ring(1.422,.009)],20);
  for(let j=-2;j<=2;j++){
    oval(bronze,side*(.2+.088*Math.cos(j*.66)),1.339,.099*Math.sin(j*.66)-.004,.005,.005,.005,6);
  }
}

/** A sword in its sheath, hung from the belt in front of the cloak.
 * Keep the whole scabbard rigid as its wearer takes a step. */
export function sidearm(rod:Rod,seam:Seam,oval:Oval,detail:boolean){
  const at=(t:number):Vec3=>[.201-.054*t,.966+t,.014+.213*t];
  rod(0x302724,at(-.784),at(.011),.021,.038,detail?9:5);
  rod(iron,at(-.786),at(-.743),.024,.026,7);
  rod(bronze,at(-.019),at(.02),.04,.04,8);
  rod(0x5e4430,at(.043),at(.181),.017,.017,7);
  const p=at(.034);
  rod(steel,[p[0],p[1]+.015,p[2]-.107],[p[0],p[1]-.015,p[2]+.103],.012,.013,7);
  if(!detail)return;
  oval(bronze,...at(.181),.022,.031,.028,8);
  oval(iron,...at(.195),.022,.011,.021,7);
  for(const t of [-.176,-.068]){
    rod(bronze,at(t-.012),at(t+.009),.035,.037,9);
    const point=at(t);
    const strap:[Vec3,number,number][]=[
      [[.149,1.043,.061],.007,.019],[[.172,.994,.081],.01,.021],
      [[.202,.967,.056],.009,.017],[point,.008,.019],
    ];
    seam(leather,strap,7,0,false,[1,0,0]);
    oval(bronze,point[0]+.034,point[1],point[2],.007,.011,.011,7);
  }
  for(let i=0;i<6;i++)rod(leather,at(.05+i*.02),at(.058+i*.02),.019,.019,7);
}

/** The shaft rests on the paving. Bend the elbow and close the leather
 * glove round the shaft at the hand's natural height. No ceremonial insignia. */
export function keepWatch(rod:Rod,seam:Seam,oval:Oval,turn:Turn,coat:number,detail:boolean){
  const [x,z]=staff;
  const at=(y:number,u=0,v=0):Vec3=>[x+u,y,z+v];
  rod(0x624329,at(.019),at(1.839),.023,.018,detail?10:5);
  rod(iron,at(0),at(.078),.019,.025,7);
  rod(iron,at(1.771),at(1.851),.027,.023,7);
  // A leaf blade with a central ridge, narrow in profile.
  seam(steel,[[at(1.84),.019,.013],[at(1.876),.047,.013],[at(1.913),.046,.01],
    [at(1.993),.028,.009],[at(2.099),.001,.001]],4);
  const hand=1.168;
  const elbow:Vec3=[-.24,1.067,.014],wrist=at(hand-.024,.008,-.085);
  if(!detail){
    rod(coat,[-.19,1.362,0],elbow,.072,.054,6);
    rod(iron,elbow,wrist,.059,.038,6);
    rod(leather,wrist,at(hand,0,.026),.043,.059,6);
    return;
  }
  for(const h of [.059,1.762,1.789,1.837])rod(bronze,at(h),at(h+.012),.027,.028,9);
  seam(coat,[[[-.159,1.363,0],.07,.05],[[-.194,1.319,0],.081,.078],
    [[-.21,1.266,.003],.079,.077],[[-.222,1.196,.006],.068,.064],
    [[-.229,1.135,.011],.07,.068],[elbow,.061,.063],
    [[-.241,1.081,.085],.056,.058],[wrist,.042,.044]],16,5);
  pauldron(turn,oval,-1);
  const along=(f:number):Vec3=>[elbow[0]-.017*f,1.067+.077*f,.014+.215*f];
  oval(iron,...elbow,.07,.07,.072,12);
  rod(steel,along(.04),along(.866),.068,.045,12);
  for(const f of [.067,.155,.748,.841]){
    const r=.073-.027*f;
    rod(iron,along(f),along(f+.042),r,r,10);
  }
  seam(leather,[[wrist,.035,.038],[at(hand-.011,-.014,-.052),.042,.044],
    [at(hand,-.036,-.018),.022,.047],[at(hand,-.037,.005),.017,.046]],12);
  for(let j=0;j<4;j++){
    const h=hand+.035-j*.023;
    const digit:[Vec3,number][]=[];
    for(let k=0;k<=7;k++){
      const a=3.1-k*.457;
      digit.push([at(h-.004*k/7,.034*Math.cos(a),.034*Math.sin(a)),.013-.00054*k]);
    }
    seam(leather,digit,8,0,false,[0,1,0]);
  }
  seam(leather,[[at(hand+.006,.006,-.047),.021],[at(hand+.04,.031,-.032),.019],
    [at(hand+.052,.035,-.007),.015],[at(hand+.055,.02,.021),.012]],9,0,false,[0,1,0]);
}
