/** The styles of the townsfolk are conjectural. Measure the crown and
 * neck against the three portrait meshes, in millimetres. Positive Z is
 * the nose. Each row can turn back on itself to model a bound edge. */
type Vertex=(x:number,y:number,z:number,color:number,dyed?:boolean)=>void;
type Fabric=[number,boolean?];
type Row=[number,number,number,number,number?,number?,Fabric?];
type Fold=(a:number,i:number,h:number,x:number,z:number)=>[number,number,number];

export function drapery(vertex:Vertex,count:()=>number,index:number[]){
  const {sin,cos,PI}=Math;
  function turn(y:number,z:number,rows:Row[],fabric:Fabric,fold:Fold,n=52){
    const start=count();
    for(let i=0;i<rows.length;i++){
      const [h,w,r,d,l=0,opening=0,tone=fabric]=rows[i];
      for(let j=0;j<n;j++){
        const s=j/(n-1);
        // Leave the front of the veil open, from the brow to the chest.
        const a=rows[0][5]?opening+(2*PI-2*opening)*s:(s-.5)*2*PI;
        const [dx,dy,dz]=fold(a,i,h,w*sin(a),r*cos(a));
        const [color,dye]=opening&&j%(n-1)===0?[0xf4e3c7,false]:tone;
        vertex(.001*(l+w*sin(a)+dx),y+.001*(h+dy),z+.001*(d+r*cos(a)+dz),color,dye);
        if(!i||!j)continue;
        const b=start+i*n+j;
        index.push(b-n-1,b-n,b-1);
        if(w>0)index.push(b-n,b,b-1);
      }
    }
  }

  function wool(y:number,z:number,merchant:boolean){
    const cap:Fabric=[merchant?0x963f32:0x84674d,true],edge:Fabric=[merchant?0x673123:0x50392b],
      welt:Fabric=[merchant?0xd5a26a:0xb2966f];
    const w=merchant?109:101;
    turn(y,z,[
      [1652,w-17,103,10],[1650,w-3,116,9],[1651,w+1,119,9,0,0,edge],
      [1654,w+3,120,9],[1657,w+4,121,9],[1660,w+4,121,9,0,0,welt],
      [1662,w+4,121,9],[1672,w+3,119,9],[1678,w+4,120,8],[1680,w+4,120,8,0,0,edge],
      [1683,w+2,118,8],[1686,w-1,116,8],[1688,w+4,120,6,1],
      [1695,w+10,123,4,4],[1704,w+11,123,1,7],[1719,w+8,119,-3,9],
      [1735,96,109,-6,10],[1748,81,96,-11,12],[1758,63,74,-15,15],
      [1765,43,51,-20,16],[1769,21,26,-22,17],[1770,0,0,-23,18]
    ],cap,(a,i,h,x,d)=>{
      const t=Math.max(0,(h-1686)/84);
      const pleat=Math.sin(a*7+1.05*sin(a*3)+t*1.83)+.56*cos(a*14+t*2.6);
      const f=i>11?.036*pleat*(1.23-t):.009*pleat;
      const lean=.052*d+x*(merchant?-.047:.061)+1.82*sin(a*3)*Math.min(1,(1770-h)/26);
      return [x*f,lean+(i>12?d*.025+pleat*t*(1-t)*6:0),d*f];
    },65);
  }

  // The smaller face sits lower under the band. Cut the back high and
  // round to enclose the hair, tapering into the nape behind the ears.
  function bonnet(){
    const wool:Fabric=[0x845341,true],hem:Fabric=[0x543529],thread:Fabric=[0xcdab78];
    turn(0,0,[
      [1618,74,89,-6],[1615,94,108,-6],[1616,102,117,-6,0,0,hem],
      [1619,104,121,-6],[1622,105,122,-6,0,0,thread],[1625,105,122,-6],
      [1642,105,121,-8],[1645,104,121,-8,0,0,hem],[1648,107,123,-8],
      [1663,107,122,-11],[1682,104,119,-15],[1706,93,106,-19,3],
      [1722,77,87,-23,6],[1734,57,65,-27,8],[1741,34,41,-29,9],[1745,0,0,-31,10]
    ],wool,(a,i,h,x,z)=>{
      const f=Math.max(0,(1681-h)/66);
      const fold=i<8?.007:.023;
      const tuck=fold*(sin(a*8+h*.016)+cos(a*5)*.51);
      return [x*tuck,(z*.174+x*.044)*f+1.6*sin(a*3),z*tuck];
    },49);
  }

  function harvest(y:number,z:number){
    const straw:Fabric=[0xd0ad69],reed:Fabric=[0xa27842],cord:Fabric=[0x725333];
    turn(y,z,[
      [1661,96,106,2],[1662,123,134,2],[1657,173,184,3],[1649,207,222,4],
      [1646,219,234,5,0,0,reed],[1647,222,236,5],[1650,224,238,5],
      [1654,222,236,5],[1656,218,233,4,0,0,reed],[1658,207,222,3],
      [1667,169,181,3],[1674,128,142,3],[1677,120,134,3],
      [1681,118,131,3,0,0,reed],[1684,119,132,3,0,0,cord],
      [1691,117,130,3,0,0,cord],[1693,116,129,3,0,0,reed],
      [1696,114,127,3],[1742,106,116,1],[1758,98,109,-1],[1767,87,97,-2],
      [1774,62,71,-2],[1776,33,39,-2],[1773,0,0,-2],
    ],straw,(a,i,h,x,d)=>{
      const bend=Math.max(0,(Math.hypot(x,d)-112)/119);
      const f=.012*sin(a*5)*bend;
      const brush=i>12&&i<18?.76*sin(26*a):0;
      return [x*f,d*.061-x*.053+bend*(9.8*sin(3*a)+6.7*cos(2*a)+sin(11*a))+brush,d*f];
    },73);
  }

  function veil(y:number,z:number){
    const linen:Fabric=[0xe7dac6],ochre:Fabric=[0xc09d66],silk:Fabric=[0xf9eed8];
    // The edge of the coif turns above the temples. The embroidered
    // band has a continuous circumference under the folds at the crown.
    turn(y,z,[
      [1293,193,174,-107,0,1.278],[1298,194,176,-106,0,1.276,silk],
      [1345,179,161,-82,0,1.25],[1395,162,155,-67,0,1.139],
      [1447,150,167,-55,0,1.011],[1513,127,147,-29,0,1.03],
      [1579,117,141,-19,0,1.019],[1611,116,139,-14,0,.92],
      [1632,116,136,-18,0,.795],[1648,117,132,-21,0,.602,silk],
      [1659,118,128,-23,0,.311],[1662,118,127,-23],
      [1665,118,127,-23,0,0,silk],[1668,118,127,-23,0,0,ochre],
      [1673,118,127,-23,0,0,ochre],[1675,118,127,-23,0,0,silk],
      [1679,117,125,-22],[1696,115,122,-23],[1718,106,121,-23],
      [1746,91,103,-25],[1767,70,81,-23],[1777,44,49,-24],[1782,0,0,-23]
    ],linen,(a,i,h,x,d)=>{
      const t=Math.min(1,Math.max(0,(1652-h)/359));
      const sway=1.7*sin(3*a+t*.257)+sin(10*a+t);
      const f=(.017+.086*t)*sin(11*a+sway*.56)+.025*t*cos(19*a);
      const edge=Math.max(0,1-t*6);
      return [x*f+t*7*sin(a*2+t),edge*(.044*d-.018*x)+t*6.71*sway,d*f];
    },65);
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
      return [x*(.231*f*front*front+.053*fringe*(1-fall)+loosen*ripples+roll),
        height+2.9*sin(a*3+h*.029)+4.2*cos(2*a+.021*h)-fringe*(long?55:37)*Math.max(0,cos(a+.672))**6,
        z*(.419*f*across*across+loosen*ripples+roll+Math.max(0,-front)*.09*f)];
    },53);
  }
  return {wool,bonnet,veil,harvest,collar};
}
