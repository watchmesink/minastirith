"""Small, transparent geometry authoring layer and standards-based GLB writer.

Only Python + NumPy are needed. Source geometry is in metres, Y up, X east.
Builds procedural geometry and the baked, locally stored sculptural reliefs.
"""
from pathlib import Path
import json
import struct
import math
import numpy as np


class Vector(np.ndarray):
    def __new__(cls, values):
        return np.asarray(values, dtype=float).view(cls)

    @property
    def x(self): return float(self[0])
    @property
    def y(self): return float(self[1])
    @property
    def z(self): return float(self[2])
    @property
    def length(self): return float(np.linalg.norm(self))
    def normalized(self): return Vector(self / max(self.length, 1e-12))
    def normalize(self): self[:] = self.normalized()
    def cross(self, other): return Vector(np.cross(self, other))
    def lerp(self, other, value): return Vector(self + (Vector(other) - self) * value)


class Geometry:
    def __init__(self, batch, smooth=False):
        self.batch = batch
        self.smooth = smooth


class Object:
    def __init__(self, name, geometry):
        self.name = name
        self.geometry = geometry
        self.position = (0, 0, 0)
        self.scale = (1, 1, 1)
        self.yaw = 0
        self.extras = {}

    def __setitem__(self, key, value): self.extras[key] = value

    def copy(self):
        node = Object(self.name, self.geometry)
        node.position = self.position
        node.scale = self.scale
        node.yaw = self.yaw
        node.extras = dict(self.extras)
        return node


class Collection:
    def __init__(self, name):
        self.name = name
        self.objects = []


def face_normals(pts):
    """Newell normals in each polygon's local frame.

    Products of world coordinates lose the small differences between points
    on a twig, moulding or carving far from the origin in float32.
    """
    local = pts - pts[:, :1, :]
    normal = np.cross(local, np.roll(local, -1, axis=1)).sum(axis=1)
    return normal / np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)


def cut_stone_normals(points, normals, cosine=.58):
    """Average each corner with neighbours below the crease angle.

    A draped sleeve and a chin need continuous shading. A scarf folded
    back on itself or a squared plinth still needs a distinct hard edge.
    Limit the averaging to corners that coincide after the GLB transform.
    """
    _, inverse, counts = np.unique(points, axis=0, return_inverse=True, return_counts=True)
    inverse=inverse.ravel()
    order=np.argsort(inverse,kind='stable')
    offsets=(np.cumsum(counts)-counts)[inverse]
    degree=counts[inverse]
    result=np.zeros_like(normals)
    ids=np.arange(len(points))
    for i in range(int(counts.max())):
        ids=ids[degree[ids]>i]
        other=normals[order[offsets[ids]+i]]
        use=np.einsum('ij,ij->i',normals[ids],other)>cosine
        result[ids[use]]+=other[use]
    return result/np.maximum(np.linalg.norm(result,axis=1,keepdims=True),1e-12)


def collision_parts(corners):
    """Keep 16-bit indices without rounding a single collision vertex.

    Split only on triangle boundaries, in the original order. This also
    preserves the triangle ordering used by the offline spatial index.
    """
    indices, local = np.unique(corners, return_inverse=True)
    if len(indices) < 65536:
        yield indices, local
        return
    middle = len(corners)//6*3
    yield from collision_parts(corners[:middle])
    yield from collision_parts(corners[middle:])


def export_glb(collection, path, palette):
    """Export materials, vertex colours, UVs, normals and shared geometry as GLB 2.0."""
    data = bytearray()
    doc = {
        'asset': {'version': '2.0', 'generator': 'Minas Tirith original parametric modeler'},
        'scene': 0, 'scenes': [{'name': collection.name, 'nodes': []}],
        'nodes': [], 'meshes': [], 'materials': [], 'buffers': [], 'bufferViews': [], 'accessors': [],
    }
    materials = {}
    geometries = {}

    def material(name):
        if name in materials: return materials[name]
        idx = len(doc['materials']); materials[name] = idx
        col = palette[name]
        doc['materials'].append({'name': 'MT_' + name, 'pbrMetallicRoughness': {
            'baseColorFactor': [*col, 1], 'metallicFactor': .7 if name == 'metal' else 0,
            'roughnessFactor': .22 if name == 'water' else .86,
        }, 'doubleSided': name in ['banner', 'white_banner', 'cloth', 'leaves', 'canopy', 'bough']})
        return idx

    def accessor(array, kind, component=5126, normalized=False, bounds=False, target=34962):
        array = np.ascontiguousarray(array)
        while len(data) % 4: data.append(0)
        offset = len(data); raw = array.tobytes(); data.extend(raw)
        view = len(doc['bufferViews'])
        doc['bufferViews'].append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(raw), 'target': target})
        item = {'bufferView': view, 'componentType': component, 'count': len(array), 'type': kind}
        if normalized: item['normalized'] = True
        if bounds:
            item['min'] = array.min(axis=0).astype(float).tolist()
            item['max'] = array.max(axis=0).astype(float).tolist()
        idx = len(doc['accessors']); doc['accessors'].append(item)
        return idx

    def geometry(g):
        key = id(g)
        if key in geometries: return geometries[key]
        b = g.batch
        vertices = np.array(b.v, dtype=np.float32)
        # The collision BVH consumes only positions and triangle indices.
        # Do not serialize, or even compute, visual attributes for it.
        visual = path.name != 'collision.glb'
        if visual:
            uv = np.array(b.uv, dtype=np.float32)
            normals = np.zeros_like(vertices)
            color = np.zeros((len(vertices),4), dtype=np.float32)
            face_colors=np.asarray(b.colors,dtype=np.float32)
        # Batch by polygon valence. Vectorised Newell normals retain hard edges
        # while keeping the editable asset build fast enough for visual iteration.
        triangle_groups=[]; material_groups=[]
        face_names=np.asarray(b.m)
        for count in sorted(set(map(len,b.f))):
            if count<3:continue
            selected=np.asarray([i for i,f in enumerate(b.f) if len(f)==count])
            ids=np.asarray([b.f[i] for i in selected],dtype=np.uint32)
            if visual:
                normals[ids]=face_normals(vertices[ids])[:,None,:]
                color[ids]=face_colors[selected,None,:]
            corners=np.asarray([[0,i,i+1] for i in range(1,count-1)])
            group=ids[:,corners].reshape(-1,3)
            points=vertices[group]
            valid=np.linalg.norm(np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0]),axis=1)>1e-7
            triangle_groups.append(group[valid])
            material_groups.append(np.repeat(face_names[selected],count-2)[valid])
        if not triangle_groups:return None
        tris=np.concatenate(triangle_groups)
        materials_array=np.concatenate(material_groups)
        if not len(tris):return None
        if visual and g.smooth:
            _, inv = np.unique(np.round(vertices,3),axis=0,return_inverse=True)
            summed=np.zeros((inv.max()+1,3),dtype=np.float32)
            np.add.at(summed,inv,normals)
            lengths=np.maximum(np.linalg.norm(summed,axis=1,keepdims=True),1e-12)
            normals=(summed/lengths)[inv]
            color_sum=np.zeros((inv.max()+1,4),dtype=np.float32)
            np.add.at(color_sum,inv,color)
            counts=np.bincount(inv).reshape(-1,1)
            color=(color_sum/counts)[inv].astype(np.float32)
        primitives=[]
        for name in dict.fromkeys(materials_array):
            selected=tris[materials_array==name].ravel()
            if visual and name in ('statuary','black_marble','cloth','glaze'):
                ids,inverse=np.unique(selected,return_inverse=True)
                # Veins, slip and fibres live in world coordinates. Coincident
                # corners under a hard edge or a tint stay independent.
                normals[ids]=cut_stone_normals(vertices[ids],normals[ids])
                samples=np.column_stack((vertices[ids],normals[ids],color[ids]))
                packed=samples.view(np.dtype((np.void,samples.strides[0]))).ravel()
                _,starts,mapping=np.unique(packed,return_index=True,return_inverse=True)
                unique=ids[starts]
                inverse=mapping[inverse]
            elif not visual or g.smooth:
                # Exact float32 keys share repeated corners while preserving
                # every triangle and its winding. Smooth colours and normals
                # already agree at a given position. Keep UV seams split.
                points=vertices[selected]
                if visual:points=np.column_stack((points,uv[selected]))
                packed=points.view(np.dtype((np.void,points.strides[0]))).ravel()
                _,starts,inverse=np.unique(packed,return_index=True,return_inverse=True)
                unique=selected[starts]
            else:
                unique,inverse=np.unique(selected,return_inverse=True)
            if not visual and len(unique)>=65536 and name not in ('terrain','rock'):
                # Break up the architectural triangle soup. Keep each ground
                # surface intact for one-to-one comparisons with its visual mesh.
                for subset, local in collision_parts(inverse):
                    pos=accessor(vertices[unique[subset]], 'VEC3', bounds=True)
                    ind=accessor(local.astype(np.uint16),'SCALAR',5123,target=34963)
                    primitives.append({'attributes':{'POSITION':pos},'indices':ind,
                                       'material':material(name),'mode':4})
                continue
            attrs={'POSITION':accessor(vertices[unique], 'VEC3', bounds=True)}
            if visual:
                attrs.update({
                    'NORMAL':accessor(normals[unique], 'VEC3'),
                    'TEXCOORD_0':accessor(uv[unique], 'VEC2'),
                    'COLOR_0':accessor(np.uint8(np.clip(color[unique]*255,0,255)), 'VEC4', 5121, True),
                })
            index_type=np.uint16 if len(unique)<65536 else np.uint32
            ind=accessor(inverse.astype(index_type),'SCALAR',5123 if index_type==np.uint16 else 5125,target=34963)
            primitives.append({'attributes':attrs,'indices':ind,'material':material(name),'mode':4})
        index=len(doc['meshes']);geometries[key]=index
        record={'primitives':primitives}
        if hasattr(g,'kit'):record['name']=g.kit
        doc['meshes'].append(record)
        return index

    for obj in collection.objects:
        mesh=geometry(obj.geometry)
        if mesh is None:continue
        node={'name':obj.name,'mesh':mesh,'translation':list(obj.position),'scale':list(obj.scale),
            'rotation':[0,math.sin(obj.yaw/2),0,math.cos(obj.yaw/2)]}
        if obj.extras:node['extras']=obj.extras
        doc['scenes'][0]['nodes'].append(len(doc['nodes']));doc['nodes'].append(node)
    while len(data)%4:data.append(0)
    doc['buffers']=[{'byteLength':len(data)}]
    raw_json=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode()
    while len(raw_json)%4:raw_json+=b' '
    body=struct.pack('<II',len(raw_json),0x4E4F534A)+raw_json+struct.pack('<II',len(data),0x004E4942)+data
    Path(path).write_bytes(struct.pack('<III',0x46546C67,2,12+len(body))+body)
    print(f'EXPORTED {Path(path).name}: {len(doc["meshes"])} meshes, {(len(body)+12)/1048576:.2f} MiB',flush=True)
