import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

// A dorsal hair can be a detached shell of hundreds of triangles. Collapsing
// edges on those shells leaves holes elsewhere before reaching the budget.
// Reconstruct a single outer skin at a known physical pitch first. The field
// and the colour samples share a lattice. This runs only during asset export.
export function envelope(positions,colours,triangles,pitch,sealBase=false){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<positions.length;i++){
    const k=i%3;
    lo[k]=Math.min(lo[k],positions[i]);hi[k]=Math.max(hi[k],positions[i]);
  }
  const [w,h,d]=hi.map((v,k)=>Math.ceil((v-lo[k])/pitch)+12);
  const plane=w*h,n=plane*d;
  const field=new Float32Array(n),tmp=new Float32Array(n),queue=new Int32Array(n);
  const dye=new Float32Array(n*3),hits=new Uint16Array(n);
  const origin=lo.map(x=>x-5*pitch);
  const point=Float32Array.from(positions,(x,i)=>(x-origin[i%3])/pitch);
  function dist(a,b){
    return Math.hypot(point[a]-point[b],point[a+1]-point[b+1],point[a+2]-point[b+2]);
  }
  // Conservative shell sampling, including large, sparsely tessellated areas.
  for(let i=0;i<triangles.length;i+=3){
    const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2];
    const cuts=Math.max(1,Math.ceil(1.55*Math.max(dist(a,b),dist(b,c),dist(a,c))));
    for(let p=0;p<=cuts;p++)for(let q=0;q<=cuts-p;q++){
      const u=p/cuts,v=q/cuts,t=1-u-v;
      const x=Math.round(t*point[a]+u*point[b]+v*point[c]);
      const y=Math.round(t*point[a+1]+u*point[b+1]+v*point[c+1]);
      const z=Math.round(t*point[a+2]+u*point[b+2]+v*point[c+2]);
      const j=x+y*w+z*plane;
      hits[j]++;field[j]=1;
      for(let k=0;k<3;k++)dye[j*3+k]+=t*colours[a+k]+u*colours[b+k]+v*colours[c+k];
    }
  }
  if(sealBase){
    // A portrait is cut at the collar. Close that section before flooding.
    for(let z=0;z<d;z++){
      let west=w,east=-1;
      for(let y=5;y<11;y++)for(let x=0;x<w;x++)if(field[x+y*w+z*plane]){
        west=Math.min(west,x);east=Math.max(east,x);
      }
      for(let x=west;x<=east;x++)for(let y=5;y<=10;y++)field[x+y*w+z*plane]=1;
    }
  }
  let front=0,tail=0;
  function push(i){
    if(field[i]!==0)return;
    field[i]=-1;queue[tail++]=i;
  }
  // Row wrapping is harmless. All six sides have an empty margin.
  push(0);
  while(front<tail){
    const i=queue[front++];
    push(i+1);push(i-1);push(i+w);push(i-w);push(i+plane);push(i-plane);
  }
  for(let i=0;i<n;i++){
    field[i]=field[i]<0?0:1;
    if(hits[i])for(let k=0;k<3;k++)dye[i*3+k]/=hits[i];
  }
  // Smooth occupancy without changing the centre of a planar interface.
  function blur(src,dst,stride){
    for(let i=stride*2;i<n-stride*2;i++)dst[i]=(src[i]*6+4*(src[i+stride]+src[i-stride])+src[i+2*stride]+src[i-2*stride])/16;
  }
  blur(field,tmp,1);blur(tmp,field,w);blur(field,tmp,plane);
  const iso=tail>n*.992?.236:.543;
  const xyz=[],rgb=[],normals=[],index=[];
  const cx=[0,1,1,0,0,1,1,0],cy=[0,0,1,1,0,0,1,1],cz=[0,0,0,0,1,1,1,1];
  const corner=cx.map((x,k)=>x+w*cy[k]+plane*cz[k]);
  const ends=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7];
  const edge=new Int32Array(12);
  const shared=new Map();
  function vertex(a,b,x,y,z,ca,cb){
    const tag=Math.min(a,b)*3+(Math.abs(a-b)===1?0:Math.abs(a-b)===w?1:2);
    const known=shared.get(tag);
    if(known!==undefined)return known;
    const id=xyz.length/3;
    shared.set(tag,id);
    const t=(iso-tmp[a])/(tmp[b]-tmp[a]);
    const px=x+(1-t)*cx[ca]+t*cx[cb],py=y+(1-t)*cy[ca]+t*cy[cb],pz=z+(1-t)*cz[ca]+t*cz[cb];
    xyz.push(origin[0]+pitch*px,origin[1]+pitch*py,origin[2]+pitch*pz);
    for(const stride of [1,w,plane])
      normals.push((1-t)*(tmp[a-stride]-tmp[a+stride])+t*(tmp[b-stride]-tmp[b+stride]));
    let r=0,g=0,blue=0,total=0;
    const ix=Math.round(px),iy=Math.round(py),iz=Math.round(pz);
    for(let dz=-2;dz<=2;dz++)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const j=(ix+dx)+w*(iy+dy)+plane*(iz+dz);
      if(!hits[j])continue;
      const dist2=(ix+dx-px)**2+(iy+dy-py)**2+(iz+dz-pz)**2;
      const weight=1/(.234+dist2*dist2);
      r+=dye[3*j]*weight;g+=dye[3*j+1]*weight;blue+=dye[3*j+2]*weight;total+=weight;
    }
    if(total)rgb.push(r/total,g/total,blue/total);
    else rgb.push(.26,.19,.15);
    return id;
  }
  for(let z=2;z<d-2;z++)for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const off=x+w*y+plane*z;
    let cube=0;
    for(let k=0;k<8;k++)if(tmp[off+corner[k]]<iso)cube|=1<<k;
    const mask=edgeTable[cube];
    if(!mask)continue;
    for(let e=0;e<12;e++)if(mask&(1<<e)){
      const a=ends[e*2],b=ends[e*2+1];
      edge[e]=vertex(off+corner[a],off+corner[b],x,y,z,a,b);
    }
    for(let k=cube*16;triTable[k]!==-1;k+=3)index.push(edge[triTable[k]],edge[triTable[k+1]],edge[triTable[k+2]]);
  }
  return {positions:xyz,colours:rgb,index,normals};
}
