import { Vector3 } from 'three';
import { trackOffset } from './track';
import type { GroundIndex } from './ground';
import type { Quality } from './types';
import { eastRoadZ, harbourRoadZ, northRoadX, ridingWidth, southRoadEnd, riverCentre, riverScale } from './geography';

type Patch=[number,number,number,number,number,number,number,number];
type Turf={add:(...p:Patch)=>void;upload:()=>void;mesh:{count:number}};

const rings:number[][]=[];
for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++)rings.push([x,z,x*x+z*z]);
rings.sort((a,b)=>a[2]-b[2]);

/** Low ribbons of clustered grass between the individually modelled
 * plants and grazed fields. Sample the installed terrain once per tile.
 * During flight only an entering strip needs to query the triangle grid. */
export class Pasture {
  private tiles=new Map<number,Patch[]>();
  private cx=Infinity;
  private cz=Infinity;
  private quality?:Quality;
  private face=new Vector3();
  constructor(private ground:GroundIndex,private turf:Turf) {}

  private tile(tx:number,tz:number):Patch[]{
    let seed=Math.imul(tx+166,0x7fcb1681)^Math.imul(tz-98,0x1e35a7bd);
    const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    const result:Patch[]=[];
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=tx*24+(i+rng()-.5)*3,z=tz*24+(j+rng()-.5)*3;
      const a=rng(),b=rng(),c=rng(),d=rng();
      if(x*x+z*z<321*321||x>300&&x<376&&Math.abs(z)<31)continue;
      if(x>316&&x<22700&&Math.abs(z-eastRoadZ(x))<9)continue;
      const side=x-northRoadX(z);
      if((side>-7&&side<7+(z>26&&z<southRoadEnd?ridingWidth:0))||Math.abs(z-harbourRoadZ(x))<6)continue;
      if(x>365&&x<1525&&Math.abs(trackOffset(x,z))<3.13)continue;
      const h=this.ground.elevation(x,z,this.face);
      if(!Number.isFinite(h)||h< -4.32||h>125||this.face.y<.96||this.ground.occupied(x,z,h,2.65))continue;
      const undergrowth=.47+.18*Math.sin(.37*x+.18*z)+.21*Math.sin(.2*z-.1*x);
      const bank=Math.abs(x-riverCentre(z))<310*riverScale(z);
      const size=2.72+1.49*c;
      const tall=(.49+.63*b+.33*undergrowth)*(bank?1.42:1.);
      result.push([x,h-.057,z,size,tall,6.283*d,.24+.68*a,.42+.45*undergrowth+.16*b]);
    }
    return result;
  }

  // Warm a few patches per frame while descending. The cold start may
  // otherwise sample >30,000 ray/triangle intersections all at once.
  prepare(eye:Vector3,quality:Quality):void{
    const cx=Math.round(eye.x/24),cz=Math.round(eye.z/24);
    const radius=quality==='low'?7:quality==='balanced'?13:15;
    if(this.tiles.size>1100){
      for(const key of this.tiles.keys()){
        const z=Math.round(key/65536),x=key-z*65536;
        if((x-cx)**2+(z-cz)**2>(radius+2)**2)this.tiles.delete(key);
      }
    }
    const deadline=performance.now()+1.28;
    for(const [dx,dz,d2] of rings){
      if(d2>radius*radius)break;
      const x=cx+dx,z=cz+dz,key=x+z*65536;
      if(this.tiles.has(key))continue;
      this.tiles.set(key,this.tile(x,z));
      if(performance.now()>=deadline)return;
    }
  }

  update(eye:Vector3,quality:Quality,active:boolean):void{
    const cx=Math.round(eye.x/24),cz=Math.round(eye.z/24);
    const radius=quality==='low'?7:quality==='balanced'?13:15;
    if(!active){
      this.turf.mesh.count=0;this.turf.upload();
      this.quality=undefined;
      return;
    }
    if(this.cx===cx&&this.cz===cz&&this.quality===quality)return;
    this.cx=cx;this.cz=cz;this.quality=quality;
    const next=new Map<number,Patch[]>();
    this.turf.mesh.count=0;
    for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
      if(i*i+j*j>radius*radius)continue;
      const tx=cx+i,tz=cz+j,key=tx+tz*65536;
      const patches=this.tiles.get(key)??this.tile(tx,tz);
      next.set(key,patches);
      for(const patch of patches)this.turf.add(...patch);
    }
    this.tiles=next;
    this.turf.upload();
  }
}
