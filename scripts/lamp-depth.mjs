// Static octahedral depth for light sources is sampled from the rendered
// meshes. The low collision proxy closes most recessed workshop fronts.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function lightMesh(){
  const temp=mkdtempSync(join(tmpdir(),'minas-light-'));
  const target=join(temp,'cast.bin');
  const build=fileURLToPath(new URL('light-mesh.py',import.meta.url));
  try{
    execFileSync(process.env.PYTHON||'python3',[build,target],{stdio:'inherit'});
    return readFileSync(target);
  }finally{
    rmSync(temp,{recursive:true,force:true});
  }
}

export function sourceVisibility(bytes){
  if(bytes.readUInt32LE(4)!==1||bytes.toString('ascii',0,4)!=='MTC1')throw Error('Bad lamp occluder data');
  const n=bytes.readUInt32LE(8),t=bytes.readUInt32LE(12);
  const box=new Float32Array(bytes.buffer,bytes.byteOffset+16,6*n);
  const ids=new Int32Array(bytes.buffer,bytes.byteOffset+16+24*n,4*n);
  const v=new Float32Array(bytes.buffer,bytes.byteOffset+16+40*n,t*9);
  const stack=new Int32Array(100);
  return (ox,oy,oz,x,y,z,near,far)=>{
    const ix=1/(x||1e-12),iy=1/(y||1e-12),iz=1/(z||1e-12);
    let hit=far,top=1;
    stack[0]=0;
    while(top>0){
      const node=stack[--top],b=node*6,m=node*4;
      const x1=(box[b]-ox)*ix,x2=(box[b+3]-ox)*ix;
      const y1=(box[b+1]-oy)*iy,y2=(box[b+4]-oy)*iy;
      const z1=(box[b+2]-oz)*iz,z2=(box[b+5]-oz)*iz;
      const enter=Math.max(near,Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2));
      const exit=Math.min(hit,Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2));
      if(enter>exit)continue;
      if(ids[m]>=0){stack[top++]=ids[m];stack[top++]=ids[m+1];continue;}
      for(let i=9*ids[m+2],end=i+9*ids[m+3];i<end;i+=9){
        const a=v[i],b=v[i+1],c=v[i+2];
        const ux=v[i+3]-a,uy=v[i+4]-b,uz=v[i+5]-c;
        const vx=v[i+6]-a,vy=v[i+7]-b,vz=v[i+8]-c;
        const hx=y*vz-z*vy,hy=z*vx-x*vz,hz=x*vy-y*vx;
        const det=ux*hx+uy*hy+uz*hz;
        if(Math.abs(det)<1e-9)continue;
        const px=ox-a,py=oy-b,pz=oz-c;
        const r=(px*hx+py*hy+pz*hz)/det;
        if(r<0||r>1)continue;
        const qx=py*uz-pz*uy,qy=pz*ux-px*uz,qz=px*uy-py*ux;
        const s=(x*qx+y*qy+z*qz)/det;
        if(s<0||s+r>1)continue;
        const d=(vx*qx+vy*qy+vz*qz)/det;
        if(d>near&&d<hit)hit=d;
      }
    }
    return hit;
  };
}

export function octahedralRays(size){
  const directions=[];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let x=(i+.5)*2/size-1,z=(j+.5)*2/size-1;
    const y=1-Math.abs(x)-Math.abs(z);
    if(y<0){
      const tx=(1-Math.abs(z))*Math.sign(x);
      z=(1-Math.abs(x))*Math.sign(z);x=tx;
    }
    const length=Math.hypot(x,y,z);
    directions.push([x/length,y/length,z/length]);
  }
  return directions;
}
