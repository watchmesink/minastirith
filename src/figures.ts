import * as THREE from 'three';
import { axleHalf } from './track';
import { animalJoints } from './limbs';
import { drapery, headwear } from './headwear';
import { pinions } from './pinions';
import { grip, nail } from './grip';
import { fold, tailor, type Cut } from './tailoring';
import { windlass, crankX } from './windlass';
import { appleSkins, carriedPart, closedHand, lampArm, lampHorn, merchandise } from './handheld';
import { ballCentre, ballPart, catchBall, stitchedBall } from './play';
import { helmet, inclineRim, keepWatch, pauldron, sidearm, swordPart } from './watchman';
import { packFrame, scrollCase } from './cargo';
import { fitClothes, stature } from './stature';
import { bridle, iris, saddle } from './bridle';
import type { Portrait, Portraits } from './portraits';
import { isStudy, pigmentOf } from './speech';
import type { Vec3 } from './types';

const skin=0xc99772, hair=0x39271f, leather=0x493326, oak=0x80552f, iron=0x393d42;
const linen=0xe3d3b2, steel=0x9aadb8, umber=0x724728, sable=0x242b34;
const uniform:Record<string,number>={citadel:0x181a1d,guard:sable,soldier:0x475967,rider:0x665d49,
  artisan:0x91684b,porter:0x746656,matron:0x815849,clerk:0x455461,seated:0x6a726b,
  merchant:0xa86c43,potter:0x936449,waterer:0x626f68,lampwright:0x714534,
  farmer:0x8c784c,customer:0x6a8276,child:0xb29067,citizen:0x95836b};

// (height, half width, half depth, forward offset, lateral offset). All
// sections stand in metres. The joint code and pivot travel with each vertex.
type Section=[number,number,number,number?,number?];
export const enum Part { Body=0, Leg, Arm, Head, Wheel, Wing, Hoof, Chest, Tail, Work, Forearm, Mantle, Mounted, MountedHead, Driver, DriverHead, Rein, DriverRein }

export function figure(kind:string, detail:boolean, portraits?:Portraits,separatePortrait=false):THREE.BufferGeometry {
  const plate=kind.startsWith('face-')?kind.slice(5):'';
  const smallHead=plate==='braided'||plate==='youth';
  const hat=headwear(kind);
  const grass=kind==='pitcher',playing=grass||kind==='catcher';
  const basket=kind==='basket';
  const watchman=kind==='watchman';
  const carrier=kind==='carrier';
  if(playing||smallHead)kind='child';
  if(basket)kind='matron';
  if(watchman)kind='guard';
  if(carrier)kind='porter';
  const covered=kind==='wain';
  if(covered)kind='cart';
  const pos:number[]=[], col:number[]=[], rig:number[]=[], index:number[]=[];
  let pivot:Vec3=[0,0,0], part=0;
  const joint=(code:number,x=0,y=0,z=0)=>{part=code;pivot=[x,y,z];};
  const pigment=new THREE.Color();
  function vertex(x:number,y:number,z:number,color:number,dyed=false,shade=1) {
    pigment.setHex(color).multiplyScalar(shade);
    pos.push(x,y,z);
    col.push(pigment.r,pigment.g,pigment.b,dyed?1:color===skin||color===nail?2:color===hair?3:color===steel?4:color===iron?5:color===0xad8a4c||color===0xb48b51||color===0xb5904e||color===0xc3a272?4.75:color===iris?8:color===leather?9:0);
    if(basket&&part===-carriedPart)col[col.length-1]=appleSkins.includes(color)?12:11;
    if(color===lampHorn&&part===-carriedPart)col[col.length-1]=13;
    rig.push(...pivot,part);
  }
  type Attribute=THREE.BufferAttribute|THREE.InterleavedBufferAttribute;
  const smooth:{at:number,normal:Attribute,lips?:Attribute}[]=[];
  function study(key:Portrait,rise:number,offset:number,beast=false){
    const mesh=portraits!.get(key);
    const tag=isStudy(key)?pigmentOf(key):7;
    const p=mesh.getAttribute('position'),rgb=mesh.getAttribute('color'),start=pos.length/3;
    const limbs=beast?animalJoints(mesh,key):undefined;
    smooth.push({at:start,normal:mesh.getAttribute('normal'),lips:mesh.getAttribute('lips')});
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),h=p.getY(i),z=p.getZ(i);
      const anchor=limbs?.[i];
      if(anchor)joint(anchor.side?Part.Hoof*anchor.side:Part.Tail,anchor.x,anchor.y,offset+anchor.z);
      else if(beast)joint(Part.Body);
      // Correct the few millimetres introduced by simplifying a hoof.
      const sole=anchor?anchor.ground*(1-THREE.MathUtils.smoothstep(h/anchor.y,.2,.8)):0;
      pigment.setRGB(rgb.getX(i),rgb.getY(i),rgb.getZ(i)).convertSRGBToLinear();
      pos.push(x,h+rise-sole,z+offset);
      col.push(pigment.r,pigment.g,pigment.b,tag);
      rig.push(...pivot,part);
    }
    for(let i=0;i<mesh.index!.count;i++)index.push(start+mesh.index!.getX(i));
  }
  function section(color:number, rows:Section[], sides=8, dyed=false, folds:number|Cut=0) {
    const start=pos.length/3;
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,z=0,x=0]=rows[i];
      for(let j=0;j<sides;j++){
        const angle=Math.PI*2*j/sides;
        if(typeof folds==='string'){
          const [k,lift,shade]=fold(folds,y,angle,Math.sign(x));
          vertex(x+rx*k*Math.cos(angle),y+lift,z+rz*k*Math.sin(angle),color,dyed,shade);
        }else{
          const wave=folds*angle+y*.69+.54*Math.sin(3*angle+y*.82);
          const drape=folds?(.073*Math.cos(wave)+.018*Math.sin(2*wave))*(1.1-.51*i/rows.length):0;
          vertex(x+rx*(1+drape)*Math.cos(angle),y+drape*.072,z+rz*(1+drape)*Math.sin(angle),color,dyed);
        }
        if(i>0){
          const a=start+(i-1)*sides+j,b=start+(i-1)*sides+(j+1)%sides;
          index.push(a,a+sides,b,b,a+sides,b+sides);
        }
      }
    }
    // Cut edges of hems and collars have independent normals. A fan
    // sharing its first vertex with the side would pull one fold inward.
    for(const top of [false,true]){
      const row=rows[top?rows.length-1:0],ring=top?start+(rows.length-1)*sides:start;
      const centre=pos.length/3;
      vertex(row[4]??0,row[0],row[3]??0,color,dyed);
      for(let i=0;i<sides;i++){
        const k=3*(ring+i);
        vertex(pos[k],pos[k+1],pos[k+2],color,dyed);
        const a=centre+i+1,b=centre+(i+1)%sides+1;
        if(top)index.push(centre,b,a);
        else index.push(centre,a,b);
      }
    }
  }
  function oval(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides=8) {
    section(color,[[-1,.24],[-.55,.86],[.1,1],[.64,.8],[1,.22]].map(([h,r])=>
      [y+h*ry,rx*r,rz*r,z,x]),sides);
  }
  function rod(color:number,a:Vec3,b:Vec3,ra:number,rb=ra,n=6,dyed=false){
    const axis=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
    const u=new THREE.Vector3(0,1,0);
    if(Math.abs(axis.y)>.96)u.set(1,0,0);
    u.cross(axis).normalize();
    const v=new THREE.Vector3().crossVectors(axis,u);
    const start=pos.length/3;
    for(let j=0;j<n;j++){
      const t=2*Math.PI*j/n;
      const offset=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
      for(const end of [a,b]){
        const r=end===a?ra:rb;
        vertex(end[0]+r*offset.x,end[1]+r*offset.y,end[2]+r*offset.z,color,dyed);
      }
      const l=start+j*2,r=start+((j+1)%n)*2;
      index.push(l,r,l+1,r,r+1,l+1);
      if(j>0&&j<n-1)index.push(start,r,l,start+1,l+1,r+1);
    }
  }

  const veiled=hat==='veil';
  const hats=drapery((x,y,z,tint,dyed)=>{
    vertex(x,y,z,tint,dyed);
    // Undyed linen, woven borders and veils still have a thread surface.
    if(!dyed)col[col.length-1]=part!==Part.Head?1.5:veiled?1.75:hat==='straw'?1.625:1.5;
  },()=>pos.length/3,index);
  const {cloak,seam,bentSleeve,palm,purse,apron}=tailor(vertex,oval,()=>pos.length/3,index);

  function person(seat?:[number,number]){
    const first=rig.length,clothes=pos.length;
    const c=playing?(grass?0xa35d3a:0x556b82):uniform[kind]??uniform.farmer;
    const ceremonial=kind==='citadel';
    const soldier=hat==='helmet';
    const gown=kind==='matron'||kind==='customer';
    const seated=kind==='seated';
    const child=kind==='child';
    const span=soldier?.194:gown?.162:child?.165:kind==='clerk'?.171:
      ['porter','farmer','potter'].includes(kind)?.19:kind==='lampwright'?lampArm.span:.181;
    const worker=kind==='potter'||kind==='merchant'||gown||kind==='lampwright';
    const mantle=soldier||kind==='customer'||kind==='porter'&&!carrier||kind==='clerk';
    const cape=mantle||gown||kind==='artisan';
    const hem=soldier?.514:kind==='lampwright'?.557:worker?.17:kind==='clerk'?.239:kind==='porter'?.531:kind==='artisan'?.577:child?.603:.64;
    const [y,z]=seat??[0,0];
    joint(seat?Part.Body:Part.Chest,0,seat?0:stature.hip);
    if(detail&&!seat){
      // Taper at the belt, let the cloth fall over the hips. Keep the
      // embroidery clear of the heavier lateral folds of the tunic.
      const wide=hem<.4;
      const drape:Section[]=wide?[[hem,.274,.232,-.025],[hem+.063,.27,.223,-.022],
        [.391,.259,.219,-.016],[.462,.249,.213,-.014],[.544,.245,.20,-.009],[.676,.224,.18,-.008]]:
        [[hem,.225,.178,z+.009],[hem+.048,.224,.175,z+.009]];
      section(c,[...drape,[.734,.217,.169,z],[.783,.211,.16,z],[.838,.204,.153,z],
        [.899,.196,.143,z],[.94,.179,.13,z],[.984,.158,.118,z]],60,!soldier,'skirt');
      if(soldier)for(const h of [hem+.012,hem+.037])
        section(0x8d8876,[[h,.229,.181,z+.009],[h+.006,.228,.18,z+.009]],60,false,'skirt');
      section(c,[[.967,.156,.118],[1.002,.16,.12],[1.024,.185,.134],[1.044,.19,.137],
        [1.059,.182,.132],[1.073,.176,.129],[1.094,.178,.13],[1.112,.181,.132],
        [1.143,.186,.135,.002],[1.19,.194,.139,.003],[1.27,.212,.14,.003],[1.339,.225,.126],
        [1.382,.201,.106],[1.416,.149,.092],[1.451,.089,.073]],soldier?32:44,!soldier,soldier?0:'tunic');
    }else if(detail){
      // The riding tunic bunches at the belt and parts over the saddle.
      section(c,[[y+.716,.252,.206,z-.033],[y+.762,.236,.191,z-.02],[y+.811,.207,.151,z],
        [y+.868,.219,.157,z-.013],[y+.924,.185,.14,z],[y+.977,.158,.118,z],[y+1.013,.184,.144,z],
        [y+1.083,.183,.132,z],[y+1.227,.196,.144,z+.006],[y+1.329,.224,.13,z+.022],
        [y+1.358,.221,.117,z],[y+1.416,.169,.093,z],[y+1.448,.097,.096,z]],29,true,8);
      const wrap=kind==='rider'?0x39474b:0xbba27b;
      section(wrap,[[y+1.322,.241,.136,z+.004],[y+1.341,.251,.148,z+.004],[y+1.354,.246,.151,z],
        [y+1.392,.213,.15,z],[y+1.42,.17,.14,z],[y+1.431,.136,.131,z],
        [y+1.446,.111,.123,z],[y+1.463,.1,.115,z+.004],[y+1.472,.081,.101,z+.01]],40,true,8);
      section(wrap,[[y+1.397,.154,.114,z+.009],[y+1.421,.151,.141,z+.008],[y+1.434,.139,.143,z+.007],
        [y+1.449,.115,.127,z+.006],[y+1.464,.103,.12,z+.006],[y+1.473,.083,.107,z+.008]],36,true,5);
      if(kind==='rider'){
        cloak(0x37404a,true,y,z,true);
        section(0x404d51,[[y+1.21,.074,.066,z-.194],[y+1.243,.132,.096,z-.189],
          [y+1.316,.187,.107,z-.15],[y+1.383,.181,.111,z-.12],[y+1.406,.15,.099,z-.095],
          [y+1.434,.131,.102,z-.078],[y+1.451,.109,.105,z-.033]],36,true,8);
      }
      for(const s of [-1,1]){
        rod(leather,[s*.044,y+1.014,z+.149],[s*.031,y+1.323,z+.157],.009);
        for(const k of [1.048,1.114,1.181,1.248,1.315])oval(0xbca275,s*.036,y+k,z+.162,.009,.011,.009);
      }
      oval(0x836334,0,y+1.35,z+.158,.034,.034,.008,16);
      oval(0xd1ad6a,0,y+1.35,z+.164,.031,.031,.006,16);
      oval(0x493929,0,y+1.35,z+.167,.024,.024,.005,16);
      oval(0xb88e48,0,y+1.35,z+.17,.017,.017,.006,12);
      for(let j=0;j<8;j++){
        const t=j*Math.PI/4;
        oval(0xdac38b,.024*Math.sin(t),y+1.35+.024*Math.cos(t),z+.17,.003,.003,.003,6);
      }
    }else section(c,[[seat?y+.71:hem,hem<.4?.27:.229,hem<.4?.24:.196,z],[y+.81,.219,.18,z],
      [y+.979,.178,.147,z],[y+1.24,.207,.149,z+.006],[y+1.356,.224,.13,z],[y+1.445,.1,.09,z]],6,!soldier);
    if(mantle){
      joint(Part.Mantle,0,y+1.395,z);
      cloak(soldier?0x20242c:kind==='clerk'?0x4d5665:0x5e493a,!soldier,y,z,false,!detail);
      joint(Part.Chest,0,stature.hip);
    }
    if(detail){
      section(leather,[[y+.949,.19,.15,z],[y+.958,.19,.153,z],[y+.994,.184,.15,z],[y+1.001,.183,.145,z]],24);
      for(const side of [-1,1]){
        for(let j=0;j<3;j++)oval(0xb89565,side*(.073+j*.035),y+.977,z+.143-j*.025,.006,.006,.005,5);
        section(leather,[[y+.93,.022,.015,z+.129,side*.099],[y+1.013,.019,.014,z+.12,side*.099]],7);
      }
      oval(0xb5904e,0,y+.975,z+.154,.038,.033,.009,12);
      oval(iron,0,y+.975,z+.161,.03,.022,.006,12);
      oval(0xc3a272,0,y+.975,z+.166,.013,.014,.006,8);
      if(!seat&&!child&&!soldier&&!worker&&kind!=='waterer')purse(leather);
      if(kind==='potter'||kind==='merchant'||kind==='lampwright')apron(kind==='potter');
      if(soldier){
        section(iron,[[y+1.334,.203,.141,z],[y+1.379,.224,.134,z],[y+1.45,.095,.099,z]],18);
        section(steel,[[y+1.36,.198,.144,z],[y+1.374,.202,.145,z],[y+1.414,.16,.128,z],
          [y+1.456,.098,.098,z],[y+1.472,.096,.099,z]],20);
        // The padded collar and three rolled lames under the cheek pieces.
        section(iron,[[1.44,.093,.092],[1.473,.094,.101,.006],[1.485,.087,.095,.006],
          [1.491,.082,.09,.006],[1.492,.077,.084,.006]],28);
        section(leather,[[1.485,.081,.088,.006],[1.495,.078,.084,.009],
          [1.499,.074,.082,.01],[1.5,.068,.074,.01]],28);
        for(const [h,w,r] of [[1.382,.201,.145],[1.415,.168,.132],[1.447,.122,.11]]){
          section(iron,[[h-.009,w-.006,r-.003],[h-.004,w+.003,r+.002],
            [h,w,r],[h+.008,w-.009,r-.004]],28);
          for(const s of [-1,1])oval(0xad8a4c,s*.467*w,h+.009,r*.878,.005,.005,.004,7);
        }
        for(const side of [-1,1]){
          oval(iron,side*.156,y+1.356,z+.102,.03,.029,.019,10);
          oval(steel,side*.156,y+1.356,z+.115,.021,.021,.011,10);
        }
      }
      if(!seat&&!soldier){
        // Folded collar, stitched centre seam and contrasting rolled hem.
        hats.collar(kind,cape);
        // Bound edge of the linen shirt shows in the front slit.
        if(['citizen','farmer','child'].includes(kind))for(const side of [-1,1]){
          rod(0x64412b,[side*.008,1.164,.145],[side*.027,1.304,.138],.007,.009,6);
          rod(0xc3aa76,[side*.013,1.17,.15],[side*.033,1.301,.144],.0017,.0032,6);
          for(let i=0;i<4;i++)rod(leather,[side*(.009+i*.004),1.179+i*.029,.152],
            [-side*(.016+i*.004),1.201+i*.029,.152],.0027,.0025,5);
        }
        const wide=hem<.4,w=wide?.278:.229,d=wide?.236:.182;
        for(const [dy,depth] of [[.012,.006],[.027,.018]])section(kind==='clerk'?0x987342:0x524534,
          [[hem+dy,w,d,wide?-.025:.009],[hem+dy+depth,w-.001,d-.002,wide?-.025:.009]],60,true,'skirt');
        if(['artisan','porter','matron'].includes(kind)){
          oval(0xb79c69,-.112,1.365,.192,.022,.022,.009,12);
          oval(0x395654,-.112,1.365,.198,.014,.014,.007,12);
        }
        if(kind==='porter'&&!carrier){
          // A folded hood rests on the shoulders when the head turns.
          section(0x72523c,[[1.232,.057,.046,-.186],[1.287,.127,.089,-.171],
            [1.367,.154,.12,-.147],[1.426,.129,.114,-.115],[1.465,.094,.088,-.079]],32,true,7);
        }
      }
      if(ceremonial){
        // The flowering tree, silver crown and seven points are stitched
        // into the surcoat, following the curvature of the breast.
        const ivory=0xf0efdf;
        function stitch(x:number,h:number):Vec3{
          const depth=.137+.018*(h-1.054)/.282;
          return [x,y+h,z+depth*Math.sqrt(1-x*x/.043)+.004];
        }
        const line=(u:number,v:number,x:number,h:number,w=.0039)=>{
          rod(ivory,stitch(u,v),stitch(x,h),w,w*.71,5);
        };
        line(0,1.048,0,1.23,.0082);
        line(0,1.20,0,1.261);
        for(const side of [-1,1]){
          for(let i=0;i<3;i++){
            line(0,1.141+i*.034,side*(.087-.017*i),1.177+i*.038,.0051);
            line(side*(.039-.008*i),1.16+i*.034,side*(.048-.011*i),1.213+i*.028,.0038);
            line(0,1.073,side*(.018+i*.019),1.038+i*.006,.0042);
            for(let j=0;j<3;j++){
              const x=side*(.086-.017*i-.018*j);
              oval(ivory,...stitch(x,1.184+i*.037+.015*j),.006,.006,.005,4);
            }
          }
          line(-.033,1.275,.033,1.275);
          line(side*.028,1.276,side*.034,1.302);
          line(side*.03,1.28,0,1.296);
          line(0,1.275,0,1.305,.004);
        }
        for(let j=-3;j<=3;j++){
          const x=.116*Math.sin(j*.412),yy=1.25+.076*Math.cos(j*.412);
          for(let k=0;k<4;k++){
            const dx=.011*Math.cos(k*.7854),dy=.011*Math.sin(k*.7854);
            line(x-dx,yy-dy,x+dx,yy+dy,.0029);
          }
        }
      }
    }
    fitClothes(pos,clothes,span,y,z);
    if(carrier||kind==='clerk'){
      joint(Part.Chest,0,stature.hip,0);
      if(carrier)packFrame(rod,seam,oval,detail);
      else scrollCase(rod,seam,detail);
    }
    joint(Part.Head,0,y+stature.neck,z);
    if(detail&&portraits){
      const face=child?(playing&&!grass?'youth':'braided'):gown?(veiled?'parted':'silver'):
        ['merchant','farmer','artisan','potter','guard','cart','seated','waterer'].includes(kind)?'bearded':'clean';
      // The narrower portraits have a forward-set neck. Keep the
      // support inside that surface as the lower jaw passes over it.
      if(gown||child)section(skin,[[y+1.391,.059,.054,z],[y+1.424,.04,.034,z+.006],
        [y+1.454,.028,.022,z+.005]],24);
      else section(skin,[[y+1.391,.067,.067,z],[y+1.428,.046,.039,z],
        [y+1.454,.031,.027,z]],16);
      if(!separatePortrait)study(face,y,z);
    }else if(!detail){
      // Retain the silhouette of the cap or helmet at street distance.
      section(skin,[[y+1.391,.065,.069,z],[y+1.493,.062,.076,z+.035],
        [y+1.565,.091,.119,z+.029],[y+1.657,.081,.098,z+.012]],6);
      section(hair,[[y+1.531,.052,.041,z-.021],[y+1.599,.083,.061,z-.025],
        [y+1.654,.092,.102,z+.004],[y+1.7,.073,.085,z+.01],
        [y+(hat?1.712:1.741),.036,.041,z+.008]],8);
    }else{
      section(skin,[[y+1.39,.067,.068,z],[y+1.477,.054,.06,z+.012],[y+1.493,.052,.056,z+.066],
        [y+1.528,.07,.086,z+.039],[y+1.568,.079,.095,z+.033],[y+1.61,.083,.096,z+.027],
        [y+1.652,.083,.098,z+.017],[y+1.701,.068,.074,z+.012]],16);
      const crown:Section[]=hat?[[y+1.662,.086,.102,z-.006],[y+1.7,.062,.074,z-.011]]:
        [[y+1.658,.094,.113,z+.012],[y+1.696,.084,.103,z+.011],
          [y+1.726,.059,.071,z+.006],[y+1.741,.021,.029,z+.006]];
      section(hair,[[y+1.541,.048,.045,z-.037],[y+1.593,.086,.061,z-.025],
        [y+1.626,.092,.084,z-.008],...crown],16);
      section(skin,[[y+1.568,.016,.019,z+.124],[y+1.581,.014,.022,z+.125],[y+1.63,.008,.013,z+.114]],7);
      for(const side of [-1,1]){
        oval(skin,side*.083,y+1.59,z,.014,.029,.017,7);
        oval(hair,side*.034,y+1.61,z+.114,.011,.004,.004,7);
        rod(hair,[side*.017,y+1.628,z+.118],[side*.058,y+1.626,z+.092],.004,.003,5);
      }
      oval(0x945d48,0,y+1.54,z+.126,.02,.004,.005,8);
    }
    if(soldier){
      const first=pos.length;
      helmet(section,seam,oval,ceremonial,detail);
      if(ceremonial)for(const side of [-1,1]){
        // White sea-bird pinions above the cheek pieces (Book V.1).
        oval(steel,side*.11,y+1.656,z+.009,.024,.041,.045,detail?10:5);
        pinions(side,y,z,(...args)=>{
          vertex(...args);col[col.length-1]=10;
        },()=>pos.length/3,index,detail);
      }
      inclineRim(pos,first);
    }else if(hat==='straw'){
      hats.harvest(y,z,!detail);
    }else if(veiled){
      hats.veil(y,z,!detail);
    }else if(child){
      hats.bonnet(!detail);
    }else if(hat==='wool'){
      hats.wool(y,z,kind==='merchant',!detail);
    }
    for(const side of [-1,1]){
      const x=(seat?.102:child?.078:.087)*side;
      joint(seat?0:side*Part.Leg,x,stature.hip,0);
      if(!seat){
        // The breeches taper into the boot, narrow behind the knee and
        // flare again over the thigh. Long robes hide everything above it.
        const k=stature.knee;
        if(hem>.4)section(0x46403a,detail?[[.32,.058,.066,-.006,x],[.397,.062,.07,0,x],
          [k-.038,.054,.062,.006,x],[k,.057,.066,.012,x],[k+.036,.061,.071,.011,x],
          [Math.max(hem+.021,k+.074),.068,.078,.006,x],[hem+.094,.05,.05,0,x]]:
          [[.36,.047,.054,0,x],[k,.057,.068,.012,x],[hem+.035,.068,.078,.006,x],
            [hem+.094,.05,.05,0,x]],detail?12:5);
        if(detail){
          section(leather,[[.056,.05,.067,0,x],[.119,.05,.066,-.005,x],[.152,.046,.061,-.008,x],
            [.183,.052,.065,-.009,x],[.207,.048,.064,-.01,x],[.263,.059,.071,-.014,x],
            [.322,.067,.077,-.011,x],[.363,.065,.074,-.005,x],[.393,.066,.073,0,x]],12);
          for(const h of [.154,.19,.353,.38]) {
            const r=h>.3?.069:.054,d=h>.3?-.003:-.009;
            section(h<.3?0x3a281d:leather,[[h,r,r+.011,d,x],[h+.014,r+.001,r+.012,d,x]],12);
          }
          section(0x211c18,[[0,.052,.129,.054,x],[.009,.057,.137,.054,x],[.017,.057,.137,.054,x]],18);
          section(0x785030,[[.016,.058,.138,.054,x],[.022,.058,.138,.054,x],[.025,.055,.135,.054,x]],18);
          section(leather,[[.021,.054,.134,.054,x],[.042,.055,.132,.054,x],
            [.057,.052,.121,.046,x],[.067,.05,.105,.034,x],[.079,.049,.089,.018,x],
            [.098,.05,.075,.004,x],[.119,.048,.067,0,x],[.132,.047,.061,-.004,x]],18);
        }else{
          section(leather,[[0,.056,.136,.054,x],[.063,.055,.121,.048,x],
            [.141,.047,.066,-.007,x],[.393,.068,.075,0,x]],6);
        }
      }else if(seated){
        // The underside of the thigh bears on the 469 mm seat. The
        // knees project in front of it and both boots reach the paving.
        const k=side*.144,ankle=.394+.057*side;
        const n=detail?16:6;
        seam(c,[[[x,.566,-.074],.098,.097],[[x,.576,.018],.111,.108],
          [[x,.564,.174],.109,.092],[[k,.549,.312],.098,.081],
          [[k,.528,.392],.085,.08],[[k,.493,.422],.078,.081],
          [[k,.421,.416],.068,.072],[[k,.351,.405],.055,.058]],n,detail?5:0,true);
        seam(leather,[[[k,.394,.407],.074,.074],[[k,.367,.411],.066],
          [[k,.281,.403],.061,.068],[[k,.138,ankle],.045,.053],
          [[k,.081,ankle],.052,.063]],n);
        if(detail){
          rod(0x5c4232,[k,.351,.411],[k,.38,.409],.071,.078,16);
          section(leather,[[.016,.059,.139,ankle+.063,k],[.047,.063,.149,ankle+.067,k],
            [.078,.059,.127,ankle+.044,k],[.104,.059,.081,ankle+.011,k],[.147,.049,.059,ankle,k]],16);
          section(0x2d2521,[[0,.059,.145,ankle+.065,k],[.022,.062,.149,ankle+.065,k]],16);
        }else rod(leather,[k,.067,ankle-.042],[k,.061,ankle+.169],.066,.061,6);
      }else if(detail&&kind==='rider'){
        const p=(a:number,h:number,d:number):Vec3=>[side*a,y+h,z+d];
        // Inner thigh against the saddle, heel low, ball of the foot
        // over the tread. The leather follows the calf and narrows at the ankle.
        seam(0x4e4537,[[p(.126,.854,.005),.126,.115],[p(.19,.806,.051),.122,.11],
          [p(.232,.763,.087),.111,.11],[p(.269,.721,.129),.104,.107],
          [p(.293,.685,.162),.102,.106],[p(.313,.645,.197),.096,.102],
          [p(.331,.598,.237),.088,.1],[p(.339,.568,.254),.083,.092],
          [p(.342,.549,.263),.085,.094],[p(.346,.521,.268),.079,.086],
          [p(.347,.495,.268),.078,.079],[p(.346,.47,.263),.073,.075],
          [p(.345,.447,.26),.071,.073],[p(.345,.42,.244),.064,.066]],18,4,true);
        const calf:Section[]=[
          [.074,.06,.066,.15],[.139,.065,.072,.157],[.154,.07,.077,.161],
          [.164,.065,.074,.163],[.181,.068,.076,.166],[.201,.065,.075,.17],
          [.283,.075,.084,.185],[.369,.079,.09,.215],[.414,.079,.088,.239],
          [.443,.083,.091,.245],[.463,.083,.093,.252],[.472,.075,.081,.252]
        ].map(([h,w,d,b])=>[y+h,w,d,z+b,.347*side]);
        section(leather,calf,16);
        section(0x2e211c,[[y+.399,.081,.091,z+.229,side*.347],[y+.451,.088,.097,z+.246,side*.347],
          [y+.457,.086,.096,z+.247,side*.347]],16);
        for(const [h,r,d] of [[.195,.069,.17],[.409,.085,.231],[.443,.089,.246]]){
          section(0x6c482e,[[y+h,r,r+.01,z+d,side*.347],[y+h+.011,r+.002,r+.012,z+d+.004,side*.347]],16);
          oval(0x93724a,...p(.347+r,h+.006,d+.014),.004,.007,.007,7);
        }
        section(0x271e19,[[y+.034,.068,.139,z+.209,side*.347],[y+.052,.071,.146,z+.212,side*.347]],14);
        section(leather,[[y+.051,.069,.145,z+.212,side*.347],[y+.083,.066,.143,z+.216,side*.347],
          [y+.113,.064,.111,z+.187,side*.347],[y+.148,.058,.076,z+.152,side*.347]],16);
        for(const k of [-1,1]){
          seam(iron,[[p(.352,.223,.3),.009],[p(.348+k*.053,.201,.295),.009],
            [p(.348+k*.076,.148,.285),.009],[p(.348+k*.083,.093,.267),.009],
            [p(.348+k*.084,.038,.245),.009],[p(.348+k*.068,.026,.245),.009]],8,0,false,[0,0,1]);
        }
        rod(iron,p(.274,.026,.245),p(.422,.026,.245),.012,.012,9);
        oval(0x63442f,...p(.352,.223,.3),.021,.021,.022,9);
      }else{
        const sx=side*(kind==='rider'?.353:.16);
        const knee:Vec3=[sx,y+.5,z+.265];
        rod(0x504236,[x,y+.83,z],knee,.112,.074,detail?12:5);
        rod(leather,[sx,y+.52,z+.265],[sx,y+.116,z+.156],.092,.061,detail?12:5);
        if(detail){
          oval(0x594c3b,...knee,.081,.093,.087);
          oval(leather,sx,y+.099,z+.227,.073,.072,.151);
          for(const f of [.42,.46]){
            rod(0x68442a,[sx,y+f,z+.245],[sx,y+f+.035,z+.254],.096,.101,12);
          }
        }
      }
      if(watchman&&side<0){
        joint(Part.Body);
        keepWatch(rod,seam,oval,section,c,detail);
        continue;
      }
      const shoulder:Vec3=[side*span,y+stature.shoulder,z];
      joint(seat?0:side*(worker||playing?Part.Work:Part.Arm),...shoulder);
      const reaching=!!seat||kind==='potter'||playing;
      const elbow:Vec3=reaching?[side*(playing?.208:.232),y+1.088,z+.204]:
        [side*(span+.034),y+stature.elbow,z+stature.elbowZ];
      const wrist=span+(gown?.057:.046);
      const winding=kind==='waterer'&&side<0;
      const carrying=(kind==='lampwright'||basket)&&side<0;
      const hand:Vec3=playing?[side*.125,1.076,.423]:seated?[side*.089,.697+.017*side,.361]:seat?[side*.135,y+1.053,z+.503]:
        kind==='potter'?[side*.143,1.247,.508]:[side*wrist,stature.wrist,stature.wristZ];
      if(!detail&&!reaching){
        joint(side*Part.Forearm,...shoulder);
        section(c,[[hand[1],.037,.041,hand[2],hand[0]],[elbow[1],.057,.063,elbow[2],elbow[0]],
          [1.315,.072,.077,0,side*(span+.01)],[1.393,.043,.057,0,side*(span-.028)]],5,!soldier);
        const [u,h,d]=hand;
        if(winding||carrying)closedHand(rod,seam,skin,false,winding?crankX:undefined);
        else rod(soldier?leather:skin,[u,h+.009,d],[u,h-.148,d+.01],.03,.021,4);
      }else if(detail&&reaching)bentSleeve(c,side,y,z,kind,hand);
      else if(detail&&!soldier){
        // Model each sleeve in one uninterrupted sweep. The rig bends a
        // band of vertices about the elbow, including the folds in the cuff.
        joint(side*Part.Forearm,...shoulder);
        const fullness=span/.181;
        const ring=(h:number,r:number,d:number,f:number,u:number):Section=>{
          // Leave space under the cape for the sleeve to rotate forward.
          const inset=cape?.024*THREE.MathUtils.smoothstep(h,1.281,1.393):0;
          return [h-inset,r*fullness,d*fullness,f,side*u];
        };
        const rings=[
          ring(.846,.039,.043,.019,wrist),ring(.875,.044,.047,.014,wrist),
          ring(.893,.05,.052,.01,wrist),ring(.904,.047,.051,.008,wrist),
          ring(.922,.052,.056,.003,wrist-.001),ring(.945,.054,.058,0,wrist-.002),
          ring(.963,.052,.057,-.004,wrist-.003),ring(.984,.056,.061,-.008,span+.041),
          ring(1.002,.061,.065,-.011,span+.039),ring(1.018,.06,.064,-.014,span+.038),
          ring(1.034,.062,.066,-.017,span+.037),ring(1.047,.06,.064,-.019,span+.036),
          ring(1.059,.057,.061,-.022,span+.035),ring(stature.elbow,.059,.064,stature.elbowZ,span+.034),
          ring(1.087,.058,.063,-.023,span+.034),ring(1.098,.056,.06,-.022,span+.033),
          ring(1.113,.059,.063,-.021,span+.033),ring(1.129,.061,.066,-.02,span+.032),
          ring(1.151,.06,.066,-.018,span+.029),
          ring(1.174,.061,.067,-.017,span+.026),ring(1.232,.064,.071,-.012,span+.017),
          ring(1.283,.066,.074,-.007,span+.009),ring(1.328,.066,.075,-.003,span),
          ring(1.364,.06,.068,0,span-.011),ring(1.388,.051,.058,0,span-.023),
          ring(1.404,.031,.044,0,span-.052)];
        section(c,rings,24,true,'sleeve');
        section(0x725945,[ring(.839,.042,.046,.02,wrist),ring(.851,.044,.048,.018,wrist),
          ring(.879,.049,.053,.013,wrist)],24,true,'sleeve');
        section(linen,[ring(.824,.035,.039,.023,wrist),ring(.858,.039,.043,.017,wrist)],24,true,'sleeve');
      }else{
        rod(c,shoulder,elbow,.069,.056,detail?12:5,!soldier);
        if(detail){
          const cuff:Vec3=[elbow[0]-.009*side,elbow[1]+.081,elbow[2]+.006];
          rod(c,cuff,elbow,.066,.059,11);
          rod(iron,cuff,[cuff[0]+side*.002,cuff[1]-.014,cuff[2]-.001],.068,.068,12);
        }
        if(!reaching)joint(side*Part.Forearm,...shoulder);
        rod(soldier?iron:c,elbow,hand,.057,.037,detail?10:5,!soldier);
      }
      if(detail&&soldier){
        const along=(t:number):Vec3=>[elbow[0]+t*(hand[0]-elbow[0]),elbow[1]+t*(hand[1]-elbow[1]),
          elbow[2]+t*(hand[2]-elbow[2])];
        rod(steel,along(.052),along(.82),.063,.043,14);
        for(const h of [.06,.163,.703,.81]){
          const r=.067-.026*h;
          rod(h===.06||h===.81?iron:steel,along(h),along(h+.036),r,r,14);
        }
        oval(iron,...elbow,.064,.067,.063,10);
      }
      if(detail){
        const glove=soldier||kind==='rider'?leather:skin;
        if(playing)catchBall(seam,rod,skin,side,hand,true);
        else if(seated){
          // One open palm rests on the back of the other hand.
          const [u,h,d]=hand;
          const at=(s:number,dy:number,dz:number):Vec3=>[u-s*side,h+dy,d+dz];
          seam(skin,[[at(-.011,0,0),.032,.027],[at(.036,-.018,.021),.042,.022],
            [at(.079,-.027,.041),.045,.021]],12,0,false,[0,0,1]);
          for(let j=0;j<4;j++){
            const f=.016+j*.018,l=.137-.006*Math.abs(j-1);
            seam(skin,[[at(.071,-.025,f),.011],[at(.109,-.029,f+.012),.0095],
              [at(l,-.037,f+.018),.0081],[at(l+.009,-.047,f+.019),.006]],7,0,false,[0,0,1]);
          }
          seam(skin,[[at(.024,-.016,-.001),.016],[at(.064,.002,-.009),.014],
            [at(.093,.003,.001),.01]],9,0,false,[0,0,1]);
        }else if(seat){
          const [x,h,d]=hand;
          oval(glove,x+side*.003,h,d-.006,.037,.048,.048,12);
          // Knuckles turn under the palm around the reins.
          for(let i=0;i<4;i++){
            const f=h+.024-i*.02,q=d+.024-.002*i*i;
            const r=.0113-.00046*i;
            seam(glove,[[[x+side*.026,f,q-.019],r+.004],[[x+side*.017,f,q+.01],r+.002],
              [[x,f-.002,q+.02],r+.001],[[x-side*.019,f-.004,q+.018],r],
              [[x-side*.031,f-.007,q+.009],r],[[x-side*.026,f-.007,q-.002],r*.7]],8,0,false,[0,1,0]);
          }
          seam(glove,[[[x-side*.017,h+.025,d-.024],.021],[[x-side*.031,h+.031,d-.006],.018],
            [[x-side*.034,h+.028,d+.017],.015],[[x-side*.019,h+.018,d+.032],.013],
            [[x-side*.012,h+.014,d+.034],.008]],10,0,false,[0,1,0]);
          if(kind==='rider'){
            joint(Part.Rein);
            seam(leather,[[[x,h+.02,d+.01],.005,.011],[[x,h-.049,d+.016],.005,.011],
              [[side*.146,1.686,.511],.005,.011],[[side*.169,1.642,.653],.005,.011],
              [[side*.181,1.571,.878],.005,.011],[[side*.154,1.524,1.08],.005,.011],
              [[side*.093,1.511,1.302],.005,.011]]);
          }
        }else if(kind==='potter')grip(seam,glove,side);
        else if(winding||carrying)closedHand(rod,seam,skin,true,winding?crankX:undefined);
        else palm(glove,side,hand,glove===skin?nail:undefined);
        joint(seat?0:side*(worker?Part.Work:Part.Arm),...shoulder);
        if(soldier)pauldron(section,oval,side);
      }
      if(playing&&!detail)catchBall(seam,rod,skin,side,hand,false);
      if(carrying){
        joint(side*carriedPart,...shoulder);
        merchandise(rod,seam,oval,section,!basket,detail);
      }
    }
    if(soldier){
      joint(swordPart,.201,.966,.014);
      sidearm(rod,seam,oval,detail);
    }
    if(grass){
      joint(ballPart,...ballCentre);
      stitchedBall(section,seam,detail);
    }
    if(seat)for(let i=first+3;i<rig.length;i+=4){
      if(rig[i]===Part.Body)rig[i]=kind==='rider'?Part.Mounted:Part.Driver;
      if(rig[i]===Part.Head)rig[i]=kind==='rider'?Part.MountedHead:Part.DriverHead;
    }
  }

  function animal(z:number,coat:number){
    const horse=['horse','rider','cart'].includes(kind);
    joint(0);
    if(detail&&portraits){
      study(horse?'horse':kind==='dog'?'dog':kind==='goat'?'goat':'cow',0,z,true);
      joint(0);
      if(horse)bridle(z,kind!=='horse',oval,seam);
      if(horse&&kind!=='horse'){
        if(kind==='rider'){
          saddle(vertex,()=>pos.length/3,index,seam);
          section(0x593625,[[1.354,.25,.338,z-.051],[1.427,.282,.366,z-.061],
            [1.487,.255,.371,z-.055],[1.518,.213,.329,z-.052],[1.533,.183,.294,z-.061]],32);
        }else for(const side of [-1,1]){
          rod(leather,[side*.29,1.17,z+.19],[side*.164,1.503,z+.19],.026);
        }
      }
      return;
    }
    section(coat,[[.78,.16,.55,z],[.88,.275,.722,z],[1.17,.351,.886,z],
      [1.435,.265,.796,z],[1.51,.13,.69,z]],detail?12:6,true);
    if(detail){
      for(const end of [-1,1])oval(coat,0,1.147,z+end*.563,.329,.386,.371);
    }
    if(horse){
      rod(coat,[0,1.19,z+.52],[0,1.775,z+.966],.322,.17,detail?10:5,true);
      rod(coat,[0,1.775,z+.956],[0,1.49,z+1.369],.17,.095,detail?9:5,true);
      rod(hair,[0,1.46,z+.461],[0,1.928,z+.907],.108,.064,6);
    }else{
      const dog=kind==='dog',cow=kind==='cow';
      const poll=cow?1.32:1.67;
      rod(coat,[0,1.23,z+.52],[0,poll,z+.916],.298,.211,detail?9:5,true);
      section(coat,[[poll-.25,.145,.18,z+1.07],[poll,.223,.252,z+1.005],
        [poll+.158,.173,.19,z+.935]],detail?9:5,true);
      rod(dog?hair:0xad8465,[0,poll-.123,z+1.15],[0,poll-.17,z+1.37],.149,.104,7);
      if(detail)for(const side of [-1,1]){
        oval(iron,.147*side,poll+.015,z+1.174,.024,.024,.025,6);
        rod(coat,[side*.113,poll+.092,z+.934],[side*.28,poll+(dog?-.121:.18),z+.884],.09,.035);
        if(!dog)rod(linen,[side*.11,poll+.117,z+.907],[side*(cow?.361:.16),poll+(cow?.25:.45),z+.79],.067,.006);
      }
    }
    joint(Part.Tail,0,1.321,z-.79);
    rod(hair,[0,1.346,z-.796],[0,kind==='dog'?1.615:.49,z-(kind==='dog'?1.55:1.11)],.099,.039,6);
    joint(0);
    if(detail&&horse){
      oval(0x47372f,0,1.494,z+1.365,.116,.094,.129);
      if(kind!=='horse'){
        oval(0x774331,0,1.50,z-.01,.39,.111,.434);
        for(const side of [-1,1]){
          rod(leather,[side*.125,1.811,z+1.025],[side*.109,1.528,z+1.322],.019);
          rod(leather,[side*.119,1.535,z+1.322],[side*.205,1.576,z+.326],.012);
        }
      }
      for(const side of [-1,1]){
        rod(coat,[.09*side,1.85,z+.963],[side*.116,2.035,z+.956],.053,.009);
        oval(iron,.14*side,1.747,z+1.08,.023,.024,.024,6);
      }
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const x=side*.209,zz=z+end*.589;
      joint(end*side*Part.Hoof,x,.989,zz);
      section(coat,[[.075,.045,.054,zz,x],[.196,.051,.056,zz-.034,x],
        [.533,.076,.082,zz+end*.081,x],[.831,.108,.103,zz,x],[1.15,.151,.16,zz,x]],detail?7:4,true);
      section(iron,[[0,.082,.103,zz+.026,x],[.12,.065,.067,zz,x]],detail?7:4);
    }
  }

  function tilt(){
    // Four bent ash hoops under a linen tilt. The sheet sags between
    // hoops and hangs lower at its loose rear hem. Both ends stay open.
    const around=detail?24:8, along=detail?18:6;
    const canopy=(u:number,v:number):Vec3=>{
      const angle=Math.PI*u, rise=Math.sin(angle);
      const sag=Math.sin(v*3*Math.PI)**2;
      const billow=.027*Math.sin(16*angle+2*v)*sag;
      return [Math.cos(angle)*(.868+.035*sag+billow),1.282+rise*(1.443-.086*sag+billow)-.029*v,
        -2.916+v*1.889+.026*Math.sin(angle*11+1.6*v)*rise];
    };
    for(const inside of [false,true]){
      const base=pos.length/3;
      for(let j=0;j<=along;j++){
        for(let k=0;k<=around;k++){
          const i=base+j*(around+1)+k, next=i+around+1;
          vertex(...canopy(k/around,j/along),inside?0x69533b:(j===0||j===along?0xb09978:linen),true);
          if(j<along&&k<around){
            if(inside)index.push(i,next,i+1,next,next+1,i+1);
            else index.push(i,i+1,next,next,i+1,next+1);
          }
        }
      }
    }
    if(!detail)return;
    for(let j=0;j<=3;j++){
      for(let k=0;k<around;k++){
        rod(j===0||j===3?oak:leather,canopy(k/around,j/3),canopy((k+1)/around,j/3),.028,.027,5);
      }
      for(const side of [-1,1]){
        const z=-2.915+j*.63;
        rod(leather,[.89*side,1.306,z],[.848*side,.839,z-.133],.021);
        rod(oak,[.804*side,.716,z],[.804*side,1.363,z],.058,.061,5);
        oval(iron,.846*side,.915,z,.031,.036,.036,6);
      }
    }
  }

  function wagon(){
    animal(1.6,0x775031);
    joint(0);
    const rear=covered?-2.91:-2.69;
    for(const side of [-1,1]){
      rod(oak,[side*.48,1,rear],[side*.48,1,1.94],.06,.06,4);
      for(let j=0;j<3;j++)
        rod(oak,[side*.74,.87+j*.167,rear],[side*.74,.87+j*.167,-.33],.113,.113,4);
      if(detail){
        // Collar, traces and reins run from the horse to the driver's hands.
        rod(leather,[side*.18,1.487,1.96],[side*.39,1.181,2.05],.057);
        rod(leather,[side*.39,1.181,2.05],[side*.452,1.04,1.773],.05);
        rod(leather,[side*.452,1.04,1.773],[side*.48,.921,-.47],.024);
        joint(Part.DriverRein);
        seam(leather,[[[side*.093,1.511,2.902],.005,.011],[[side*.198,1.485,2.391],.005,.011],
          [[side*.306,1.493,1.54],.005,.011],[[side*.225,1.503,.54],.005,.011],
          [[side*.135,1.583,-.116],.005,.011],[[side*.135,1.636,-.144],.005,.011]]);
        joint(Part.Body);
      }
    }
    for(const z of covered?[-2.41,-.795]:[-1.5]){
      joint(0);
      rod(iron,[-1.02,.55,z],[1.02,.55,z],.093);
      for(const side of [-1,1]){
        const x=side*axleHalf;
        rod(oak,[side*.56,.55,z],[side*.56,.81,z],.125);
        joint(Part.Wheel,x,.55,z);
        // A closed tyre with a measured rolling radius, independent of
        // spoke count. Both hubs remain centred on the common axle.
        const count=detail?48:16;
        const rim=(a:number,r:number):Vec3=>[x,.55+r*Math.cos(a),z+r*Math.sin(a)];
        const ring=(color:number,profile:[number,number][])=>{
          const start=pos.length/3;
          for(const [u,r] of profile){
            for(let i=0;i<count;i++){
              const point=rim(i*Math.PI*2/count,r);
              vertex(point[0]+u,point[1],point[2],color);
            }
          }
          for(let j=1;j<profile.length;j++)for(let i=0;i<count;i++){
            const k=start+(j-1)*count;
            const a=k+i,b=k+(i+1)%count;
            index.push(a,b,a+count,b,b+count,a+count);
          }
        };
        ring(iron,[[-.043,.531],[-.043,.546],[-.039,.55],[.039,.55],[.043,.546],[.043,.531]]);
        ring(oak,[[.039,.535],[.039,.481],[.034,.474],[-.034,.474],[-.039,.481],[-.039,.535]]);
        rod(oak,[x-.094,.55,z],[x+.094,.55,z],.128,.128,detail?16:8);
        if(detail){
          rod(iron,[x+side*.089,.55,z],[x+side*.103,.55,z],.129,.128,16);
          rod(0x957451,[x+side*.101,.55,z],[x+side*.116,.55,z],.066,.062,8);
        }
        const spokes=detail?12:8;
        for(let i=0;i<spokes;i++){
          const a=i*Math.PI*2/spokes;
          rod(oak,rim(a,.108),rim(a,.494),.036,.023,detail?7:4);
          if(detail){
            const [u,v,w]=rim(a,.504);
            rod(iron,[u+side*.036,v,w],[u+side*.046,v,w],.011,.008,6);
          }
        }
        joint(0);
      }
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.24;
      rod(oak,[x,.809,rear],[x,.809,-.31],.161,.161,4);
    }
    for(const z of [rear+.05,-.39])for(let j=0;j<3;j++)
      rod(oak,[-.74,.87+.167*j,z],[.74,.87+.167*j,z],.112,.112,4);
    for(const x of [-.32,.32])for(const z of [-2.17,-1.43])
      oval(0xbba478,x,1.253,z,.315,.366,.38,detail?9:5);
    if(covered)tilt();
    rod(oak,[-.74,1.21,-.718],[.74,1.21,-.718],.169,.169,4);
    person([.562,-.646]);
  }
  if(isStudy(plate)){
    joint(Part.Head,0,stature.neck,0);
    study(plate,0,0);
  }else if(kind==='cart')wagon();
  else if(kind==='rider'){animal(0,umber);person([.73,-.057]);}
  else if(kind==='seated')person([-.249,0]);
  else if(kind==='waterer'){
    person();
    windlass(vertex,()=>pos.length/3,index,rod,seam,joint,detail);
  }
  else if(kind in uniform)person();
  else if(kind==='bird'){
    rod(iron,[0,0,-.262],[0,0,.24],.074,.039,5);
    for(const s of [-1,1]){
      joint(s*Part.Wing,.048*s,0,0);
      rod(iron,[s*.04,0,0],[s*.39,.051,.016],.092,.073,4);
      rod(iron,[s*.39,.051,.016],[s*.728,-.05,-.161],.073,.012,4);
    }
  }else{
    animal(0,kind==='goat'?0xb3a282:kind==='dog'?0x775d45:kind==='cow'?0x954e2f:umber);
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('pigment',new THREE.Float32BufferAttribute(col,4));
  geo.setAttribute('joint',new THREE.Float32BufferAttribute(rig,4));
  geo.computeVertexNormals();
  const normals=geo.getAttribute('normal');
  const lips=new THREE.Int8BufferAttribute(normals.count*2,2,true);
  geo.setAttribute('lips',lips);
  for(const source of smooth)for(let i=0;i<source.normal.count;i++){
    const n=source.normal;
    normals.setXYZ(source.at+i,n.getX(i),n.getY(i),n.getZ(i));
    if(source.lips)lips.setXY(source.at+i,source.lips.getX(i),source.lips.getY(i));
  }
  if(detail&&portraits&&['cow','goat','dog'].includes(kind))return geo;
  // Scale authored proportions and their joint pivots together.
  const scale:Vec3=kind==='child'?[stature.child,stature.child,stature.child]:kind==='dog'?[.41,.4,.48]:
    kind==='goat'?[.63,.61,.58]:kind==='cow'?[1.23,.84,1]:[1,1,1];
  geo.scale(...scale);
  const joints=geo.getAttribute('joint');
  for(let i=0;i<joints.count;i++)joints.setXYZ(i,joints.getX(i)*scale[0],joints.getY(i)*scale[1],joints.getZ(i)*scale[2]);
  return geo;
}
