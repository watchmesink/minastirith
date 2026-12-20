"""Make a transient BVH from exactly the detail drawn around the lights.

The collision proxy deliberately closes shop entrances at counter level.
A lamp must instead see inside each stall, through to the goods and shelves.
The hierarchical shadow bake uses the complete high meshes in these streets.
"""
from pathlib import Path
import json
import sys
import numpy as np

from spatial import pieces, tree


def neighbourhood(lamps, size=5.25):
    """Keep every face that can touch a 12.75 m neighbourhood.

    Test small triangles by their first vertex. If an edge is longer
    than one cell, keep the whole triangle unconditionally.
    """
    origins=np.asarray(lamps,dtype=np.float32)[:,:3]
    radius=1+int(np.ceil(12.75/size))
    # Include the outer face and both edges of all border cells.
    margin=radius+1
    base=origins.min(0)-size*margin
    indices=np.floor((origins-base)/size).astype(np.int32)
    mask=np.zeros(indices.max(0)+margin+1,dtype=bool)
    for i,j,k in indices:
        mask[i-radius:i+radius+1,j-radius:j+radius+1,k-radius:k+radius+1]=True

    def inside(points):
        first=points[:,0]
        ijk=np.floor((first-base)/size).astype(np.int32)
        safe=np.clip(ijk,0,np.asarray(mask.shape)-1)
        around=mask[tuple(safe.T)]
        large=np.any(np.abs(points[:,1:]-first[:,None])>=size,axis=(1,2))
        return around|large
    return inside


def main(output):
    src=Path(__file__).resolve().parents[1]/'assets/source'
    exporters=src/'exports'
    lamps=json.loads((src/'lanterns.json').read_text())
    near=neighbourhood(lamps)
    files=[exporters/f for f in ('structure.glb','defences.glb','courts.glb','landmarks.glb','tower-hall.glb')]
    files.extend(sorted(exporters.glob('*-high.glb')))
    visible=[v[near(v)] for file in files for v in pieces(file,skip=('MT_bough',))]
    triangles=np.concatenate(visible)
    del visible
    buffer,count=tree(triangles)
    output.write_bytes(buffer)
    print(f'{len(triangles)} high-detail triangles, {count} nodes for {len(lamps)} light sources')


if __name__=='__main__':
    main(Path(sys.argv[1]))
