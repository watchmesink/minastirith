import {stations,seedling} from '../assets/source/ascent.json';

interface Span {x:number;z:number;dx:number;dz:number;inv:number}
const cells=new Map<number,Span[]>();
for(let k=1;k<stations.length;k++){
  const [x,z]=stations[k-1],[a,c]=stations[k],dx=a-x,dz=c-z;
  const span={x,z,dx,dz,inv:1/(dx*dx+dz*dz)};
  for(let i=Math.floor((Math.min(x,a)-6)/16);i<=Math.floor((Math.max(x,a)+6)/16);i++)
    for(let j=Math.floor((Math.min(z,c)-6)/16);j<=Math.floor((Math.max(z,c)+6)/16);j++){
      const key=i+65536*j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key)!.push(span);
    }
}

/** Keep large scanned rocks and grass off the old way and the one
 * growing thing in the high field. No collision query in the scatter loop. */
export function highPath(x:number,z:number,pad:number):boolean{
  if(x> -850||x< -1550||z<420||z>1610)return false;
  if(Math.abs(x-seedling[0])<3&&Math.hypot(x-seedling[0],z-seedling[1])<.61+pad)return true;
  const list=cells.get(Math.floor(x/16)+65536*Math.floor(z/16));
  if(!list)return false;
  const w=.69+pad;
  for(const a of list){
    const u=x-a.x,v=z-a.z;
    const t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)*a.inv));
    if((u-t*a.dx)**2+(v-t*a.dz)**2<w*w)return true;
  }
  return false;
}
