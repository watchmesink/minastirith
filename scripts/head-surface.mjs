// A hair curl or a fleck below a collar can form an isolated shell.
// Keep the largest connected component before packing the study.
// Reject a leak now. A thin skin around unfilled voxels can have no
// exposed edges and still be missing nearly all of the head's volume.
export function headSurface(name,points,triangles){
  const n=points.length/3,links=new Int32Array(n).fill(-1);
  function root(i){
    while(links[i]>=0){
      const p=links[i];
      if(links[p]>=0)links[i]=links[p];
      i=p;
    }
    return i;
  }
  for(let i=0;i<triangles.length;i+=3){
    for(let k=1;k<=2;k++){
      let a=root(triangles[i]),b=root(triangles[i+k]);
      if(a===b)continue;
      if(links[a]>links[b])[a,b]=[b,a];
      links[a]+=links[b];links[b]=a;
    }
  }
  let main=0;
  for(let i=1;i<links.length;i++)if(links[i]<links[main])main=i;
  const kept=[],pairs=new Map();
  let volume=0;
  for(let i=0;i<triangles.length;i+=3){
    if(root(triangles[i])!==main)continue;
    const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2];
    for(let j=0;j<3;j++){
      const u=triangles[i+j],v=triangles[i+(j+1)%3];
      const key=Math.min(u,v)*n+Math.max(u,v);
      pairs.set(key,(pairs.get(key)??0)+(u<v?1:-1));
      kept.push(u);
      const x=(j+1)%3,y=(j+2)%3;
      volume+=(points[a+j]-(j===1?1.5:0))*(
        (points[b+x]-points[a+x])*(points[c+y]-points[a+y])-
        (points[b+y]-points[a+y])*(points[c+x]-points[a+x]))/6;
    }
  }
  if(kept.length<.90*triangles.length||!(volume>.003&&volume<.010)||[...pairs.values()].some(v=>v!==0))
    throw Error(`${name}: check the collar and connected shell (${volume*1000} L).`);
  return new Uint32Array(kept);
}
