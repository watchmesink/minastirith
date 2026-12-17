"""Precompute a compact collision BVH; no expensive spatial build in the browser.

Input: original metre-scale collision GLB. Output: deterministic gzip binary.
Layout: MTC1, version/node/triangle counts, float bounds, int node records,
ordered float32 triangle positions. Each node is [left, right, start, count].
"""
from pathlib import Path
import gzip,json,time
from spatial import pieces,tree
import numpy as np

ROOT=Path(__file__).resolve().parents[1]

def generate():
    started=time.monotonic()
    triangles=np.concatenate(list(pieces(ROOT/'assets/source/exports/collision.glb')))
    buffer,count=tree(triangles)
    output=ROOT/'public/assets/collision-index.bin.gz';output.parent.mkdir(parents=True,exist_ok=True)
    output.write_bytes(gzip.compress(buffer,compresslevel=9,mtime=0))
    result={'format':'MTC1','version':1,'nodes':count,'triangles':len(triangles),'bytes':output.stat().st_size,'decodedBytes':len(buffer),'buildSeconds':round(time.monotonic()-started,2),'leafSize':16,'source':'assets/source/exports/collision.glb'}
    (ROOT/'docs/validation/collision-index.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result),flush=True)

if __name__=='__main__':generate()
