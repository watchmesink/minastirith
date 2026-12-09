"""Precompute a compact collision BVH; no expensive spatial build in the browser.

Input: original metre-scale collision GLB. Output: deterministic gzip binary.
Layout: MTC1, version/node/triangle counts, float bounds, int node records,
ordered float32 triangle positions. Each node is [left, right, start, count].
"""
from pathlib import Path
import gzip,json,struct,time
import numpy as np

ROOT=Path(__file__).resolve().parents[1]

def generate():
    started=time.monotonic()
    raw=(ROOT/'assets/source/exports/collision.glb').read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size]);binary=raw[28+size:]
    def accessor(index):
        item=doc['accessors'][index];view=doc['bufferViews'][item['bufferView']]
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[item['componentType']]
        width={'SCALAR':1,'VEC3':3}[item['type']]
        return np.frombuffer(binary,dtype=dtype,count=item['count']*width,offset=view.get('byteOffset',0)+item.get('byteOffset',0)).reshape(item['count'],width)
    pieces=[]
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        assert node.get('rotation',[0,0,0,1])==[0,0,0,1], 'Bake collider rotations before export.'
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            p=accessor(primitive['attributes']['POSITION']).astype(np.float32)
            p=p*np.array(node.get('scale',[1,1,1]),dtype=np.float32)+np.array(node.get('translation',[0,0,0]),dtype=np.float32)
            indices=accessor(primitive['indices']).reshape(-1,3)
            pieces.append(p[indices])
    triangles=np.concatenate(pieces)
    low=triangles.min(axis=1);high=triangles.max(axis=1);centres=(low+high)*.5
    order=np.arange(len(triangles),dtype=np.uint32);boxes=[];nodes=[]
    def partition(start,end):
        ids=order[start:end];lo=low[ids].min(axis=0);hi=high[ids].max(axis=0)
        index=len(nodes);nodes.append([-1,-1,start,end-start]);boxes.append([*lo,*hi])
        if end-start>16:
            c=centres[ids];axis=int(np.argmax(c.max(axis=0)-c.min(axis=0)))
            middle=(end-start)//2
            sorted_ids=ids[np.argpartition(c[:,axis],middle)]
            order[start:end]=sorted_ids
            left=partition(start,start+middle);right=partition(start+middle,end)
            nodes[index]=[left,right,0,0]
        return index
    partition(0,len(order))
    header=struct.pack('<4sIII',b'MTC1',1,len(nodes),len(triangles))
    buffer=header+np.asarray(boxes,dtype='<f4').tobytes()+np.asarray(nodes,dtype='<i4').tobytes()+triangles[order].astype('<f4').tobytes()
    output=ROOT/'public/assets/collision-index.bin.gz';output.parent.mkdir(parents=True,exist_ok=True)
    output.write_bytes(gzip.compress(buffer,compresslevel=9,mtime=0))
    result={'format':'MTC1','version':1,'nodes':len(nodes),'triangles':len(triangles),'bytes':output.stat().st_size,'decodedBytes':len(buffer),'buildSeconds':round(time.monotonic()-started,2),'leafSize':16,'source':'assets/source/exports/collision.glb'}
    (ROOT/'docs/validation/collision-index.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result),flush=True)

if __name__=='__main__':generate()
