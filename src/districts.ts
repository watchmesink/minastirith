import layout from '../assets/source/ward-plan.json';
import type { SceneManifest, Vec3, Viewpoint } from './types';

export type Point=[number,number];
export type SiteBox=[x:number,z:number,width:number,depth:number,yaw:number];
export interface Plot {
  level:number;
  box:SiteBox;
  entry:[eyeX:number,eyeZ:number,doorX:number,doorZ:number];
  floors:number;
  height:number;
  stair?:Point;
  wing?:[number,number,number];
  court?:Point;
  raised?:number;
  roof?:string;
}
export interface CityPlan {
  homes:Plot[];
  vacant:Plot[];
  arc:number;
  tunnel:Point[];
  cut:Point[];
  tiers:{
    level:number;
    walk:number;
    outer:Point[];
    climb:Point[];
    road?:Point[];
    lanes?:Point[][];
    arches?:SiteBox[];
    stair?:Point[];
    stores:SiteBox[];
    annexes?:SiteBox[];
    spires:SiteBox[];
    vaults?:SiteBox[];
  }[];
  sites:Record<string,Point[][]>;
  wards:SiteBox[];
  spur:Point[];
  towers:[number,number,number][];
  defences:{
    flanks:Point[][];
    drums:{level:number;centre:Point;radius:number;passage:Point[]}[];
    tombs:SiteBox[];
    ramparts:Point[][];
    stewards:Point;
  };
  lane:Point[];
  prowWalk:Point[];
}
export const plan=layout as unknown as CityPlan;
export const numerals=['I','II','III','IV','V','VI','VII'];
const roofs:Record<string,string>={
  gable:'Gabled roof', paired:'Twin gables',across:'Transverse ridge',hip:'Hipped roof',
  'hipped-gable':'Short hip', slate:'Slate terrace',loggia:'Roof gallery',walk:'Open terrace',
  screen:'Stepped parapet',porch:'Sheltered terrace',loft:'Loft',square:'Square stair turret',
  round:'Round turret',lantern:'Roof lantern',drum:'Domed roof',
};
export const roofLabel=(p:Plot)=>roofs[p.roof??'']??'Recessed court';
export const houseId=(index:number)=>index<plan.homes.length?'house-'+String(index+1).padStart(3,'0'):
  'estate-'+String(1+index-plan.homes.length).padStart(2,'0');
export const plots=plan.homes.concat(plan.vacant);
export const houseName=(i:number)=>i<plan.homes.length?'House '+String(i+1).padStart(3,'0'):
  'Silent court '+String(1+i-plan.homes.length).padStart(2,'0');
export function address(id:string):number {
  const match=/^(house|estate)-(\d{1,3})(?:-roof)?$/.exec(id);
  if(!match)return -1;
  const vacant=match[1]==='estate',n=Number(match[2])-1;
  if(n<0||n>=(vacant?plan.vacant:plan.homes).length)return -1;
  return n+(vacant?plan.homes.length:0);
}

export function floorArea(p:Plot):number {
  return p.box[2]*p.box[3]*p.floors+(p.wing?p.wing[0]*p.wing[1]*p.wing[2]:0);
}

export function describe(p:Plot):string {
  if(p.court)return 'The silent houses and their inscribed gates appear in Book V, chapter 1. This location and the shape of the courtyard are inferred. No residents are counted here.';
  const detail=[roofLabel(p),p.floors+' storeys',p.wing&&p.wing[2]+'-storey wing',p.stair&&'outside stair'].filter(Boolean);
  return detail.join(' · ');
}

/** Each address has an eye on the centreline of its own street, opposite
 * the actual door. The subject stays on the façade even when the orbit
 * pivot must extend beyond it to respect the normal six-metre minimum. */
export function houseView(id:string,manifest:SceneManifest):Viewpoint|undefined {
  const index=address(id);
  if(index<0)return;
  const p=plots[index],atRoof=id.endsWith('-roof');
  const y=manifest.levels[p.level-1].height;
  const [ex,ez,dx,dz]=p.entry;
  const centre=Math.hypot(ex,ez)/Math.hypot(p.box[0],p.box[1]);
  const position:Vec3=atRoof?[p.box[0]*centre,y+p.height+8.16,p.box[1]*centre]:[ex,y+1.73,ez];
  const subject:Vec3=atRoof?[p.box[0],y+p.height+.22,p.box[1]]:[dx,y+2.75,dz];
  const distance=Math.hypot(...position.map((v,i)=>subject[i]-v));
  const t=Math.max(1,6.01/distance);
  const eaves=p.court?18.6:4.2+(p.floors-1)*3.3;
  const target:Vec3=atRoof?[p.box[0],y+eaves+.17*(p.height-eaves),p.box[1]]:
    position.map((v,i)=>v+t*(subject[i]-v)) as Vec3;
  return {
    id:houseId(index)+(atRoof?'-roof':''),title:houseName(index),position,target,subject,
    category:'street',reference:p.court?'ROTK-V.1':'plan',
    fov:atRoof?54:Math.min(78,Math.max(57,103-7.2*distance)),
    subtitle:p.court?'The house of an old kindred':describe(p),
  };
}
