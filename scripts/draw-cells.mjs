/** Group large static surfaces into spatially coherent index ranges.
 * The vertex streams stay shared, including normals on cell boundaries.
 * Work in the accessor's own space, including quantized coordinates.
 * No triangle is split, removed, reversed or copied between cells.
 */
const staticAssets=/^(structure|defences|courts|landmarks|landscape-near|landscape-low)\.glb$/;
const staticSurface=/^MT_(terrain|paving|stone|trim|rock|mountain|slate|roof|roof_warm|dark|metal|wall_dark|wood|statuary)$/;
// Meshopt delta coding is most efficient when the first use of each
// vertex follows the previous one. Repack in the new traversal order.
// Never change accessors still used by a different primitive.
function repack(primitive,index){
  const streams=[...new Set(primitive.listAttributes())];
  if(primitive.listTargets().length||streams.some(a=>a.listParents().some(
      parent=>parent!==primitive&&parent.propertyType!=='Root')))return;
  const n=streams[0].getCount();
  const remap=new Uint32Array(n).fill(0xffffffff);
  let count=0;
  for(let j=0;j<index.length;j++){
    const v=index[j];
    if(remap[v]===0xffffffff)remap[v]=count++;
    index[j]=remap[v];
  }
  for(const attribute of streams){
    const array=attribute.getArray(),size=attribute.getElementSize();
    const result=new array.constructor(count*size);
    for(let old=0;old<n;old++){
      if(remap[old]===0xffffffff)continue;
      for(let c=0;c<size;c++)result[remap[old]*size+c]=array[old*size+c];
    }
    attribute.setArray(result);
  }
}

export function partition(file,doc){
  if(!staticAssets.test(file))return;
  const visited=new Set();
  for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
    const surface=primitive.getMaterial()?.getName(),elements=primitive.getIndices();
    if(!staticSurface.test(surface)||primitive.getMode()!==4||!elements)continue;
    const pos=primitive.getAttribute('POSITION');
    const limit=surface==='MT_terrain'?12000:19000;
    if(elements.getCount()<=limit*3||visited.has(primitive))continue;
    visited.add(primitive);
    // Deduplication may make two primitives share a topology. The
    // partition of one must never reorder the indices of the other.
    const src=elements.getArray();
    const {index,cells}=drawCells(pos.getArray(),src,limit);
    if(cells.length<2)continue;
    repack(primitive,index);
    const indices=elements.listParents().filter(p=>p.propertyType==='Primitive').length>1?elements.clone():elements;
    primitive.setIndices(indices.setArray(index));
    primitive.setExtras({...primitive.getExtras(),drawCells:cells});
  }
}

export function drawCells(positions,src,limit){
  const count=src.length/3;
  const order=new Uint32Array(count),work=new Uint32Array(count);
  const centre=new Float32Array(src.length);
  for(let i=0;i<count;i++){
    order[i]=i;
    const j=3*i,a=src[j]*3,b=src[j+1]*3,c=src[j+2]*3;
    for(let k=0;k<3;k++)centre[j+k]=(positions[a+k]+positions[b+k]+positions[c+k])/3;
  }
  const index=new src.constructor(src.length),cells=[];
  function divide(start,end){
    if(end-start>limit){
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let i=start;i<end;i++){
        const j=3*order[i];
        for(let k=0;k<3;k++){
          const v=centre[j+k];
          low[k]=Math.min(low[k],v);high[k]=Math.max(high[k],v);
        }
      }
      const span=high.map((v,i)=>v-low[i]);
      const axis=span.indexOf(Math.max(...span)),mid=(high[axis]+low[axis])*.5;
      // A stable spatial split preserves the vertex-cache ordering
      // inside each leaf, including minor detail along the same wall.
      let split=start;
      for(let i=start;i<end;i++)if(centre[order[i]*3+axis]<mid)work[split++]=order[i];
      if(split>start&&split<end){
        let j=split;
        for(let i=start;i<end;i++)if(centre[order[i]*3+axis]>=mid)work[j++]=order[i];
        order.set(work.subarray(start,end),start);
        divide(start,split);divide(split,end);
        return;
      }
    }
    for(let i=start;i<end;i++){
      const p=3*i,q=order[i]*3;
      index[p]=src[q];index[p+1]=src[q+1];index[p+2]=src[q+2];
    }
    cells.push(end*3);
  }
  divide(0,count);
  return {index,cells};
}
