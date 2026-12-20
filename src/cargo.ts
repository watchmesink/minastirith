import type { tailor } from './tailoring';
import type { Vec3 } from './types';

type Rod=(color:number,a:Vec3,b:Vec3,ra:number,rb?:number,sides?:number)=>void;
type Seam=ReturnType<typeof tailor>['seam'];
type Oval=(color:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides?:number)=>void;
const oak=0x745137, hide=0x493326, cord=0xb9a172, brass=0xad8a4c;
const across:Vec3=[0,1,0];

/** The straps turn over the collar to meet the uprights. Keep the centre
 * of the load near the spine. Each roll rests on the one below. */
export function packFrame(rod:Rod,seam:Seam,oval:Oval,detail:boolean){
  for(const s of [-1,1]){
    rod(oak,[s*.132,.814,-.197],[s*.128,1.518,-.171],.018,.016,7);
    rod(oak,[s*.133,.854,-.181],[s*.132,.85,-.467],.02,.024,7);
    if(!detail)continue;
    rod(oak,[s*.134,.756,-.207],[s*.132,.836,-.422],.013,.014,6);
    rod(oak,[s*.132,.74,-.201],[s*.132,.851,-.197],.018,.018,7);
    seam(hide,[[[s*.126,1.279,-.174],.025,.009],[[s*.127,1.378,-.113],.024,.009],
      [[s*.131,1.445,-.044],.026,.01],[[s*.129,1.459,.034],.028,.01],
      [[s*.122,1.424,.129],.029,.011],[[s*.109,1.339,.169],.026,.011],
      [[s*.107,1.198,.138],.025,.012],[[s*.131,1.081,.106],.02,.01],
      [[s*.163,1.016,.031],.019,.008],[[s*.158,.942,-.083],.018,.009],
      [[s*.133,.911,-.192],.02,.009]],10,0,false,[1,0,0]);
    for(const [h,z] of [[1.324,.169],[1.298,.162]]){
      rod(brass,[s*.079,h,z],[s*.137,h,z],.005,.005,7);
    }
    for(const x of [.079,.137])rod(brass,[s*x,1.323,.169],[s*x,1.297,.161],.005,.005,7);
    oval(brass,s*.11,1.364,.177,.005,.006,.003,6);
  }
  for(const [h,z] of [[.85,-.462],[.85,-.237],[1.487,-.176]])
    rod(oak,[-.211,h,z],[.212,h,z],.022,.022,6);
  for(const [i,tone] of [0x9b8965,0x697568,0x8e5840].entries()){
    const y=.976+.187*i,z=-.328+.009*i;
    const w=i===1?.239:.213;
    if(!detail){
      rod(tone,[-w,y,z],[w,y,z],.101,.102,8);
      continue;
    }
    seam(tone,[[[-w,y,z],.089,.095],[[-w+.012,y,z],.104,.103],[[-.162,y,z],.109,.114],
      [[-.127,y,z],.089,.105],[[-.09,y,z],.097,.107],[[.036,y,z],.104,.109],
      [[.122,y,z],.09,.105],[[w-.019,y,z],.103,.108],[[w,y,z],.093,.099]],20,7,true,across);
    // Show the end of each bolt curling under itself.
    for(const s of [-1,1]){
      const spiral:[Vec3,number][]=[];
      for(let j=0;j<=42;j++){
        const a=j*.501+.55*i,r=.011+.00192*j;
        const d=r*(1.+.037*Math.sin(a*4+.81*i));
        spiral.push([[s*(w+.0012),y+Math.cos(a)*d,z+Math.sin(a)*d],.0037]);
      }
      seam([0x66573c,0x4d5246,0x633222][i],spiral,5,0,true);
    }
  }
  for(const sign of [-1,1]){
    const x=sign*.128;
    seam(cord,[[[x,1.383,-.17],.008],[[x,1.459,-.22],.008],[[x,1.456,-.35],.008],
      [[x,1.421,-.403],.008],[[x,1.347,-.418],.008],[[x,1.161,-.43],.008],
      [[x,.974,-.441],.008],[[x,.842,-.483],.008],[[x,.814,-.427],.008],
      [[x,.839,-.199],.008]],detail?8:4);
    if(detail){
      rod(hide,[x,.832,-.466],[x,.83,-.433],.027,.028,8);
      rod(cord,[x,.91,-.463],[x+sign*.024,.779,-.482],.006,.004,6);
    }
  }
}

/** A long case for rolls of parchment hangs from a cross-body baldric. */
export function scrollCase(rod:Rod,seam:Seam,detail:boolean){
  const at=(t:number):Vec3=>[.19-.075*t,1.004+t,.012+.37*t];
  rod(0x71442b,at(-.327),at(.126),.046,.048,detail?14:6);
  if(!detail)return;
  for(const h of [-.333,-.316,-.119,.043,.115,.126]){
    rod(h===.043||h===-.119?hide:brass,at(h),at(h+.012),.051,.051,12);
  }
  seam(hide,[[[.197,.89,-.029],.017,.009],[[.126,1.108,-.223],.021,.009],
    [[-.07,1.33,-.184],.021,.008],[[-.129,1.423,-.097],.023,.01],
    [[-.131,1.456,-.021],.024,.011],[[-.124,1.434,.133],.024,.01],
    [[-.104,1.343,.177],.023,.011],[[-.055,1.281,.17],.023,.011],
    [[.06,1.18,.128],.022,.011],[[.159,1.094,.083],.018,.011],[at(.053),.019,.008]],10);
}
