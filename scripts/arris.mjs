import codes from '../assets/source/edge-codes.json' with {type:'json'};

// Exposed edges on dressed masonry and joinery. The source GLB
// carries hard normals and one separate fan per original polygon. Recover
// its perimeter before welding, so that a diagonal cannot become a bevel.
const dot3=(p,i,j)=>p[i]*p[j]+p[i+1]*p[j+1]+p[i+2]*p[j+2];

function coincident(p){
  // Exact float32 keys. Nearby carvings on the same plane are independent.
  const bits=new Int32Array(p.buffer,p.byteOffset,p.length);
  const rows=p.length/3,mask=2**Math.ceil(Math.log2(2*rows))-1;
  const slots=new Int32Array(mask+1).fill(-1);
  const canonical=new Int32Array(rows);
  for(let i=0;i<rows;i++){
    const a=3*i;
    const x=p[a]===0?0:bits[a],y=p[a+1]===0?0:bits[a+1],z=p[a+2]===0?0:bits[a+2];
    let hash=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
    hash=(hash^hash>>>16)&mask;
    while(slots[hash]!==-1){
      const b=slots[hash]*3;
      if(p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2])break;
      hash=(hash+1)&mask;
    }
    if(slots[hash]===-1)slots[hash]=i;
    canonical[i]=slots[hash];
  }
  return canonical;
}

export function edgeMasks(p,n,index){
  const count=p.length/3;
  const next=new Int32Array(count).fill(-1);
  const side=new Uint8Array(count);
  const points=coincident(p);
  for(let k=0;k<index.length;){
    const first=index[k];
    let end=k+3;
    while(end<index.length&&index[end]===first&&index[end+1]===index[end-1])end+=3;
    if(end-k<=6){
      const a=index[k+1],b=index[k+2],z=index[end-1];
      // A smooth indexed surface has no independently dressable corners.
      if(next[first]>=0||next[a]>=0||next[b]>=0||next[z]>=0||
         first===a||a===b||first===b||z===first||z===a||(end-k>3&&b===z))return;
      next[first]=a;next[a]=b;next[b]=z;next[z]=first;
      side[a]=1;side[b]=2;
      if(b!==z)side[z]=3;
    }
    k=end;
  }
  const pairs=new Map(),opposite=new Int32Array(count).fill(-1);
  for(let i=0;i<count;i++){
    if(next[i]<0)continue;
    const a=points[i],b=points[next[i]];
    if(a===b)continue;
    const key=Math.min(a,b)*count+Math.max(a,b);
    const prev=pairs.get(key);
    if(prev===undefined)pairs.set(key,i);
    else if(opposite[prev]===-1&&points[prev]===b)opposite[prev]=i;
    else opposite[prev]=-2; // multiple sheets or inconsistent winding
  }

  // One bit per original edge. Face corners are independent up to
  // this point. Only the two endpoints have membership in the edge.
  const encoded=new Uint8Array(count);
  function mark(i){
    const bit=1<<side[i];
    encoded[i]|=bit;
    encoded[next[i]]|=bit;
  }
  let creases=0;
  for(let i=0;i<count;i++){
    const j=opposite[i];
    if(j<0)continue;
    const a=3*i,b=3*j;
    if(Math.abs(dot3(n,a,b))>.428)continue;
    // Signed dihedral. A return into a reveal must stay in shade.
    const orient=(n[a+1]*n[b+2]-n[a+2]*n[b+1])*(p[b]-p[a])
                +(n[a+2]*n[b]-n[a]*n[b+2])*(p[b+1]-p[a+1])
                +(n[a]*n[b+1]-n[a+1]*n[b])*(p[b+2]-p[a+2]);
    if(orient<=.012)continue;
    mark(i);mark(j);creases++;
  }
  if(creases)return encoded;
}

// COLOR_0 is opaque. For ashlar the fourth byte already records the
// fraction left of the original lime wash. Each corner has two adjacent
// edges at most. Nine possible masks on a quad, plus one (101) on a
// triangle. Combine both signals without touching RGB or allocating
// another GPU stream. Code 255 is the default for unpainted, flat work.
const unit=codes.masks.length;
const special=codes.wash.length*unit;
const washIndex=new Int16Array(256).fill(-1);
for(const [i,w] of codes.wash.entries())washIndex[w]=i;
const maskIndex=new Int8Array(16).fill(-1);
for(const [i,m] of codes.masks.entries())maskIndex[m]=i;

export function packCorner(wash,mask){
  const level=washIndex[wash];
  const corner=maskIndex[mask];
  const code=mask===5?special+level:level*unit+corner;
  if(level<0||(corner<0&&mask!==5)||code>255){
    throw Error(`Add the wash or crease to edge-codes.json (wash ${wash}, mask ${mask}).`);
  }
  return 255-code;
}

const detailed=/^(?:structure|defences|courts|landmarks|tower-hall|level-.+-high)\.glb$/;
// Medium and distant lods carry the same limewash data without creases.
export const dressedAssets=/^(?:structure|defences|courts|landmarks|tower-hall|level-.+-(?:high|mid)|city-distant)\.glb$/;

export function dressEdges(doc,file){
  if(!dressedAssets.test(file))return;
  for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
    const name=primitive.getMaterial()?.getName();
    if(!/^MT_(?:stone|trim|wood|metal)$/.test(name))continue;
    const attr=key=>primitive.getAttribute(key).getArray();
    const flags=detailed.test(file)?
      edgeMasks(attr('POSITION'),attr('NORMAL'),primitive.getIndices().getArray()):null;
    const tint=primitive.getAttribute('COLOR_0');
    if(tint.getComponentType()!==5121||tint.getType()!=='VEC4'||!tint.getNormalized())
      throw Error(`${file}: expected normalized byte colour for ${name}.`);
    const color=tint.getArray();
    for(let i=3;i<color.length;i+=4)color[i]=packCorner(color[i],flags?.[i>>>2]??0);
  }
}
