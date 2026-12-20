"""Triangle soup and compact MTC1 tree shared by flight and lighting."""
import json
import struct
import numpy as np


def pieces(path,skip=(),*,labelled=False):
    """Read flat, uncompressed GLB nodes produced by mesh.py."""
    raw=path.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size]);binary=raw[28+size:]
    def accessor(index):
        item=doc['accessors'][index];view=doc['bufferViews'][item['bufferView']]
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[item['componentType']]
        width={'SCALAR':1,'VEC3':3}[item['type']]
        return np.frombuffer(binary,dtype=dtype,count=item['count']*width,offset=view.get('byteOffset',0)+item.get('byteOffset',0)).reshape(item['count'],width)
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        # Distant ground and collision meshes are already in world
        # space. Shared detail such as the oak doors is stored locally.
        qx,qy,qz,qw=node.get('rotation',[0,0,0,1])
        if qx or qz or 'matrix' in node or 'children' in node:
            raise ValueError('Expected flat mesh.py instances with an optional Y rotation')
        c=1-2*qy*qy
        s=2*qw*qy
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            if skip and doc['materials'][primitive['material']]['name'] in skip:continue
            p=accessor(primitive['attributes']['POSITION']).astype(np.float32)
            p*=np.asarray(node.get('scale',[1,1,1]),dtype=np.float32)
            if qy:
                p[:,0],p[:,2]=c*p[:,0]+s*p[:,2],c*p[:,2]-s*p[:,0]
            p+=np.asarray(node.get('translation',[0,0,0]),dtype=np.float32)
            indices=accessor(primitive['indices']).reshape(-1,3)
            if labelled:
                yield node.get('name',''),doc['materials'][primitive['material']]['name'],p[indices]
            else:
                yield p[indices]


def indexed_positions(ordered):
    """Share identical float32 triples within 64 consecutive BVH triangles.

    Even a block of disjoint faces has only 192 corners. Local indices
    therefore fit in a byte. Use the complete bit pattern as the key,
    retaining signed zero, vertex order and the precision of the original.
    """
    vertices=ordered.view('V12').ravel()
    offsets=[]
    points=[]
    indices=np.empty(len(vertices),dtype=np.uint8)
    count=0
    for start in range(0,len(vertices),64*3):
        block=vertices[start:start+64*3]
        unique,first,inverse=np.unique(block,return_index=True,return_inverse=True)
        # Preserve spatial locality and long runs in the gzip stream.
        order=first.argsort()
        offsets.append(count)
        points.append(unique[order])
        indices[start:start+len(block)]=order.argsort()[inverse.ravel()]
        count+=len(unique)
    return np.asarray(offsets,dtype='<u4'),np.concatenate(points),indices


def tree(triangles,*,indexed=False):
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
    parts=[struct.pack('<4sIII',b'MTC1',2 if indexed else 1,len(nodes),len(triangles))]
    ordered=np.ascontiguousarray(triangles[order],dtype='<f4')
    if indexed:
        offsets,points,indices=indexed_positions(ordered)
        parts.append(struct.pack('<I',len(points)))
    parts.extend([np.asarray(boxes,dtype='<f4'),np.asarray(nodes,dtype='<i4')])
    parts.extend([offsets,points,indices] if indexed else [ordered])
    return b''.join(parts),len(nodes)
