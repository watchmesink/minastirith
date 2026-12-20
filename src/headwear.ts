/** The styles of the townsfolk are conjectural. Measure the crown and
 * neck against the portrait meshes, in millimetres. Positive Z is
 * the nose. Each row can turn back on itself to model a bound edge. */
import type { Study } from './speech';

type Vertex=(x:number,y:number,z:number,color:number,dyed?:boolean)=>void;
type Fabric=[number,boolean?];
type Row=[number,number,number,number,number?,number?,Fabric?];
type Fold=(a:number,i:number,h:number,x:number,z:number)=>[number,number,number];

export function hatBlock(study:Study){
  return study==='clean'?2:study==='parted'?3:study==='youth'?4:1;
}

export function headwear(kind:string){
  switch(kind){
    case 'citadel':case 'guard':case 'watchman':case 'soldier':return 'helmet';
    case 'cart':case 'wain':case 'farmer':return 'straw';
    case 'child':case 'pitcher':case 'catcher':return 'bonnet';
    case 'customer':case 'basket':return 'veil';
    case 'citizen':case 'merchant':case 'seated':case 'waterer':return 'wool';
  }
}

export function drapery(vertex:Vertex,count:()=>number,index:number[]){
  const {sin,cos,PI}=Math;
  function turn(y:number,z:number,rows:Row[],fabric:Fabric,fold:Fold,n=52,lining=false){
    const start=count();
    for(let i=0;i<rows.length;i++){
      const [h,w,r,d,l=0,opening=0,tone=fabric]=rows[i];
      for(let j=0;j<n;j++){
        const s=j/(n-1);
        // Leave the front of the veil open, from the brow to the chest.
        const a=rows[0][5]?opening+(2*PI-2*opening)*s:(s-.5)*2*PI;
        const [dx,dy,dz]=fold(a,i,h,w*sin(a),r*cos(a));
        const [color,dye]=opening&&j%(n-1)===0?[0xf4e3c7,false]:tone;
        vertex(.001*(l+w*sin(a)+dx),y+.001*(h+dy),z+.001*(d+r*cos(a)+dz),lining?0xb1a28e:color,dye);
        if(!i||!j)continue;
        const b=start+i*n+j;
        if(lining)index.push(b-n-1,b-1,b-n,b-n,b-1,b);
        else{
          index.push(b-n-1,b-n,b-1);
          if(w>0)index.push(b-n,b,b-1);
        }
      }
    }
  }

  // Hat blocks follow the scalp up from the nape. The first turns form
  // a soft inner band that bears on the forehead and under the hair.
  function wool(y:number,z:number,merchant:boolean,distant=false){
    const cap:Fabric=[merchant?0x963f32:0x84674d,true],edge:Fabric=[merchant?0x673123:0x50392b],
      welt:Fabric=[merchant?0xd5a26a:0xb2966f],felt:Fabric=[0x302021];
    const rows:Row[]=[
      [1631,84,98,12,0,0,felt],[1626,92,111,12,0,0,felt],
      [1625,99,117,12,0,0,edge],[1626,102,120,12],[1629,104,121,12],
      [1631,104,121,12,0,0,edge],[1633,104,121,12,0,0,welt],
      [1635,104,121,12],[1648,103,119,12],[1652,104,121,12,0,0,edge],
      [1655,104,121,12],[1657,102,119,12],[1659,101,118,12],
      [1663,104,120,12],[1672,105,121,11,1],[1686,103,118,10,2],
      [1704,96,109,9,3],[1720,86,99,9,4],[1734,71,82,9,5],
      [1745,51,60,8,6],[1751,28,33,7,6],[1753,0,0,6,6]
    ];
    // A cloth merchant's extra fullness is drawn into the same fitted
    // band. Put the surplus on one side, away from the straight seam.
    if(merchant)for(let i=13;i<rows.length;i++){
      const row=rows[i],u=(i-13)/8;
      row[0]+=10*u;
      row[1]+=18*Math.sin(Math.PI*u)**.67;
      row[2]+=10*Math.sin(Math.PI*u);
      row[3]-=13*u;
      row[4]=(row[4]??0)+16*Math.sin(u*1.74);
    }
    const profile=distant?[0,3,9,14,16,18,21].map(i=>rows[i]):rows;
    turn(y,z,profile,cap,(a,i,h,x,d)=>{
      const t=Math.max(0,Math.min(1,(h-1659)/(merchant?104:94)));
      const pleat=sin(a*8+1.05*sin(a*3)+t*1.83)+.56*cos(a*16+t*2.6);
      const f=.006*pleat+(merchant?.051:.029)*pleat*Math.sin(PI*Math.sqrt(t));
      const lean=(.133*d+x*(merchant?-.049:.032)+1.2*sin(a*3))*(1-t);
      // The widest section behind the ears lies on a diagonal through
      // the back of the head. Allow room there without lifting the brow.
      const back=Math.max(0,-sin(2*a)*Math.sign(x));
      const ease=.061*back*(1-t);
      return [x*(f+ease),lean+pleat*t*(1-t)*5,d*(f+ease)];
    },distant?13:65);
  }

  // The asymmetrical braid sits to the wearer's right. Cup it at the
  // back and draw the upper panels in towards the crown.
  function bonnet(distant=false){
    const wool:Fabric=[0x845341,true],hem:Fabric=[0x543529],thread:Fabric=[0xcdab78];
    const rows:Row[]=[
      [1613,76,88,-2,6,0,hem],[1607,89,105,-4,6,0,hem],[1605,96,114,-5,6],
      [1606,99,118,-6,6],[1609,100,119,-6,6,0,thread],[1612,100,119,-6,6],
      [1627,101,119,-7,6],[1630,101,118,-8,6,0,hem],[1632,99,117,-9,6],
      [1635,97,116,-10,6],[1640,100,118,-11,6],[1659,96,112,-14,5],
      [1676,87,101,-19,4],[1696,73,84,-21,3],[1711,58,66,-21,3],
      [1723,41,48,-20,2],[1729,24,29,-18,2],[1731,0,0,-18,2]
    ];
    const profile=distant?[0,3,7,11,13,15,17].map(i=>rows[i]):rows;
    turn(0,0,profile,wool,(a,i,h,x,d)=>{
      const t=Math.min(1,Math.max(0,(h-1635)/96));
      const gather=(.005+.026*sin(PI*Math.sqrt(t)))*(sin(a*8+h*.016)+cos(a*5)*.51);
      // The bottom edge turns under the plait, rising over each ear.
      // Draw the rear panels in with the hair while keeping the brow.
      const back=Math.max(0,-cos(a)),hem=Math.max(0,Math.min(1,(1615-h)/10));
      const rise=.141*d+8.5*back*back;
      return [x*gather,(rise-x*.028+1.4*sin(a*3))*(1-t),
        d*gather+back*(21+4*hem)*(1-t)];
    },distant?13:57);
  }

  function harvest(y:number,z:number,distant=false){
    const straw:Fabric=[0xc9a160],reed:Fabric=[0x996c39],cord:Fabric=[0x59402a];
    const rows:Row[]=[
      [1642,83,98,12,0,0,cord],[1632,95,113,12,0,0,cord],
      [1632,101,118,12,0,0,reed],[1636,106,123,12],[1640,111,128,12],
      [1637,151,166,10],[1629,187,201,9],[1626,200,215,8,0,0,reed],
      [1627,203,218,8],[1630,205,220,8],[1633,204,219,8,0,0,reed],
      [1635,201,216,8],[1636,198,213,8],[1640,180,195,9],
      [1648,145,160,11],[1650,113,130,12],[1653,109,126,12],
      [1656,110,127,12,0,0,reed],[1658,111,128,12,0,0,cord],
      [1667,110,127,12,0,0,cord],[1670,109,126,12,0,0,reed],
      [1673,107,124,12],[1694,105,121,12],[1715,99,114,11],
      [1735,89,102,10],[1747,76,87,9],[1755,58,68,8],
      [1759,32,38,7],[1757,0,0,6]
    ];
    const profile=distant?[0,4,8,11,15,18,20,24,26,28].map(i=>rows[i]):rows;
    turn(y,z,profile,straw,(a,i,h,x,d)=>{
      const bend=Math.max(0,(Math.hypot(x,d)-124)/96);
      const f=.011*sin(a*5)*bend;
      const tilt=(.086*d-.029*x)*(1-Math.max(0,(h-1667)/98));
      const ripple=6.5*sin(3*a)+4.8*cos(2*a)+1.3*sin(11*a);
      const twist=h>=1656&&h<=1670?.84*sin(26*a):0;
      return [x*f,tilt+bend*ripple+twist,d*f];
    },distant?17:81);
  }

  function veil(y:number,z:number,distant=false){
    const linen:Fabric=[0xdacdb8],ochre:Fabric=[0xb2874a],silk:Fabric=[0xf3e7d5];
    // The edge of the coif turns above the temples. The embroidered
    // band has a continuous circumference under the folds at the crown.
    const rows:Row[]=[
      [1293,207,166,-116,0,1.278],[1297,208,167,-116,0,1.276,silk],
      [1300,208,168,-115,0,1.275,ochre],[1303,208,168,-115,0,1.274,silk],
      [1310,205,166,-113,0,1.271],[1345,187,165,-97,0,1.25],
      [1374,176,160,-82,0,1.207],[1395,163,158,-68,0,1.139],
      // Allow the gathered hair to turn inside the cloth at the jaw.
      [1421,151,161,-57,0,1.05],[1447,145,155,-51,1,1.035],
      [1486,132,147,-36,3,1.028],[1513,123,141,-27,4,1.023],
      [1568,111,133,-16,6,.993],[1594,107,130,-13,6,.867],
      [1609,106,127,-10,6,.755],[1622,105,124,-9,6,.558,silk],
      [1629,106,122,-9,6,.288],[1632,106,121,-9,6],
      [1635,106,122,-9,6,0,silk],[1637,108,123,-9,6,0,ochre],
      [1641,108,123,-9,6,0,ochre],[1643,108,123,-9,6,0,silk],
      [1646,108,123,-10,6,0,ochre],[1649,105,121,-11,6,0,silk],
      [1653,107,122,-12,6],[1662,111,125,-15,6],[1686,108,123,-18,6],
      [1714,99,114,-24,5],[1737,87,97,-26,5],[1756,65,75,-24,4],
      [1768,41,46,-22,3],[1772,0,0,-20,3]
    ];
    const profile=distant?[0,7,11,13,16,17,26,28,30,31].map(i=>rows[i]):rows;
    const fall:Fold=(a,i,h,x,d)=>{
      const t=Math.min(1,Math.max(0,(1628-h)/335));
      const sway=1.7*sin(3*a+t*.257)+sin(10*a+t);
      const crown=Math.min(1,Math.max(0,(h-1649)/13))*Math.max(0,(1772-h)/110);
      const f=(.017+.06*t)*sin(11*a+sway*.56)+.018*t*cos(19*a)+
        crown*(.044*cos(9*a+.76*sin(4*a)+h*.024)+.024*sin(15*a-.018*h));
      const edge=Math.max(0,1-t*6);
      // The centre falls down the back. The two sides lie across the
      // shoulders, sweeping up towards the pin above each temple.
      const s=Math.min(1,Math.max(0,(cos(a)+.89)/.51));
      const shoulder=.394*Math.max(0,1505-h)*s*s*(3-2*s);
      // The centre-parted styles have a higher hairline and carry
      // their volume towards the temples. The linen lies on the coif.
      const brow=1-Math.min(1,Math.max(0,(1628-h)/110));
      const lower=Math.min(1,Math.max(0,(h-1649)/123));
      return [x*f+t*9*sin(a*2+t)+x*.042*brow,edge*(.053*d-.027*x)+t*4.65*sway+shoulder+
        crown*(.041*d+3.1*cos(4*a)+2.5*sin(7*a))-29*lower,d*f+21*brow];
    };
    const n=distant?13:73;
    // The under-coif wraps over the hairline, inside the open cloth.
    if(!distant)turn(y,z,[[1634,87,102,-7,6],[1629,96,113,-7,6],
      [1630,101,119,-8,6],[1635,105,120,-9,6]],silk,fall,n);
    turn(y,z,profile,linen,fall,n);
    // Both sides of the open cloth can be seen in profile.
    turn(y,z,profile.filter(row=>row[0]<=1632),linen,fall,n,true);
  }

  /** Turn the falling folds over both shoulder caps. A tight elliptical
   * section intersects the sleeves when either arm reaches across a stall.
   * Below the neck the superellipse follows the chest and the two deltoids. */
  function collar(kind:string,drape:boolean){
    if(!drape){
      // Tradespeople use a folded neckcloth that leaves the arms free.
      // The front corner hangs over the lacing of the linen shirt.
      const linen:Fabric=[kind==='farmer'?0x99754b:kind==='merchant'?0xad9677:0xcfb994];
      const thread:Fabric=[0xe2cca8],welt:Fabric=[0x786047];
      turn(0,0,[
        [1415,141,127,19,0,0,welt],[1413,157,132,23],[1417,171,136,24,0,0,thread],
        [1421,173,137,25],[1426,154,129,21],[1434,131,121,15],
        [1440,139,123,13],[1445,141,128,13],[1453,136,125,13,0,0,welt],
        [1458,128,119,10],[1464,115,108,8],[1473,109,104,8],
        [1479,103,96,5,0,0,thread],[1481,92,86,5],[1471,67,59,3]
      ],linen,(a,i,h,x,z)=>{
        const f=.018*sin(a*7+h*.084)+.022*sin(a*4-h*.031);
        const lapel=Math.max(0,cos(a+.279));
        const dip=Math.max(0,Math.min(1,(1458-h)/37));
        return [x*f,5.6*sin(a*2+.026*h)+2*sin(a*5)-dip*(104*lapel**7+7*cos(a*3)),z*f+12*dip*lapel];
      },47);
      return;
    }
    const long=kind==='matron'||kind==='artisan'||kind==='porter';
    const base=kind==='matron'?0x988978:kind==='artisan'?0x984b2a:kind==='porter'?0x85634a:
      kind==='clerk'?0x56606c:0x725f48;
    const linen:Fabric=[base,true],welt:Fabric=[0x685b48,true],thread:Fabric=[long?0xd2ad67:0xae9473];
    const fall=kind==='artisan'?.82:kind==='clerk'?.44:long?1:.67;
    const rows:Row[]=[
      // Return the underside of the hem into the shoulder. It is
      // visible under the raised edge when the arm swings forward.
      [1383,197,107,6,0,0,welt],[1393-117*fall,258+53*fall,135+42*fall,10,0,0,welt],
      [1381-117*fall,282+57*fall,147+48*fall,11,0,0,welt],
      [1378-117*fall,290+57*fall,154+48*fall,11,0,0,welt],
      [1381-117*fall,296+57*fall,158+48*fall,11],
      [1386-117*fall,295+57*fall,158+48*fall,11,0,0,thread],
      [1389-117*fall,295+56*fall,158+47*fall,11,0,0,welt],
      [1391-117*fall,294+55*fall,158+46*fall,11],
    ];
    rows.push([1393-79*fall,298+39*fall,164+33*fall,10],
      [1396-38*fall,293+29*fall,159+22*fall,10],
      [1398-12*fall,283+13*fall,153+17*fall,7]);
    const depth=12;
    rows.push([1402,273,155+depth,8],[1415,242,149+depth,7],
      [1428,192,136+depth,4],[1431,165,131,6],[1437,156,135,4],
      [1444,142,126,4],[1450,121,114,5],[1455,112,111,3],
      [1461,116,114,5],[1465,116,114,6,0,0,welt],[1468,115,111,7],
      [1474,109,105,7],[1477,105,100,7,0,0,thread],[1478,85,74,5],[1463,66,57,4]);
    const lowNeck=kind==='matron'||kind==='customer';
    turn(0,0,rows,linen,(a,i,h,x,z)=>{
      const across=sin(a),front=cos(a),f=Math.max(0,Math.min(1,(1448-h)/59));
      const loosen=f*(.82+fall*.18)*(1-.44*across*across);
      const ripples=.043*cos(a*8+.027*h+.83*sin(a*3))+.016*sin(14*a+.05*h);
      const roll=.016*sin(2*a+h*.093)+.006*cos(7*a-h*.033);
      // The fold ends lower over the chest. The facing follows the edge
      // continuously so the narrow contrasting stripe cannot float over it.
      const fringe=i===0?0:i<8?1:Math.max(0,Math.min(1,(1416-h)/(28+104*fall)));
      const height=fringe*(-55*front*front-13*front+9*sin(4*a)+8*across-
        (1.-fall)*(28+13*across*across)+4*sin(9*a+2*sin(a*4)));
      const throat=lowNeck?Math.max(0,Math.min(1,(h-1395)/72))*(13+11*Math.max(0,front)):0;
      return [x*(.231*f*front*front+.053*fringe*(1-fall)+loosen*ripples+roll),
        height+2.9*sin(a*3+h*.029)+4.2*cos(2*a+.021*h)-fringe*(long?55:37)*Math.max(0,cos(a+.672))**6-throat,
        z*(.419*f*across*across+loosen*ripples+roll+Math.max(0,-front)*.09*f)];
    },53);
  }
  return {wool,bonnet,veil,harvest,collar};
}
