"""Small, transparent geometry authoring layer and standards-based GLB writer.

Only Python + NumPy are needed. Source geometry is in metres, Y up, X east.
No DCC application, external renderer, or downloaded mesh is involved.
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
        }, 'doubleSided': name in ['banner', 'white_banner', 'cloth', 'leaves']})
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
        uv = np.array(b.uv, dtype=np.float32)
        normals = np.zeros_like(vertices)
        color = np.zeros((len(vertices),4), dtype=np.float32)
        # Batch by polygon valence. Vectorised Newell normals retain hard edges
        # while keeping the editable asset build fast enough for visual iteration.
        triangle_groups=[]; material_groups=[]
        face_colors=np.asarray(b.colors,dtype=np.float32)
        face_names=np.asarray(b.m)
        for count in sorted(set(map(len,b.f))):
            if count<3:continue
            selected=np.asarray([i for i,f in enumerate(b.f) if len(f)==count])
            ids=np.asarray([b.f[i] for i in selected],dtype=np.uint32)
            pts=vertices[ids]
            normal=face_normals(pts)
            normals[ids]=normal[:,None,:]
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
        if g.smooth:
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
            unique,inverse=np.unique(selected,return_inverse=True)
            attrs={
                'POSITION':accessor(vertices[unique], 'VEC3', bounds=True),
                'NORMAL':accessor(normals[unique], 'VEC3'),
                'TEXCOORD_0':accessor(uv[unique], 'VEC2'),
                'COLOR_0':accessor(np.uint8(np.clip(color[unique]*255,0,255)), 'VEC4', 5121, True),
            }
            index_type=np.uint16 if len(unique)<65536 else np.uint32
            ind=accessor(inverse.astype(index_type),'SCALAR',5123 if index_type==np.uint16 else 5125,target=34963)
            primitives.append({'attributes':attrs,'indices':ind,'material':material(name),'mode':4})
        index=len(doc['meshes']);geometries[key]=index
        doc['meshes'].append({'primitives':primitives})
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
