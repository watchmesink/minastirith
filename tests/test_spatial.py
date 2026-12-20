"""The browser index must preserve the exact faces used by the baker."""
from pathlib import Path
import struct
import sys
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from spatial import tree


class CollisionPacking(unittest.TestCase):
    def test_round_trip_orders_bounds_partial_block_and_negative_zero(self):
        rng=np.random.default_rng(42)
        for n in (1,64,65,191):
            triangles=rng.normal(size=(n,3,3)).astype('<f4')
            triangles[0]=[[0.,0.,0.],[-0.,0.,0.],[1.,1.,1.]]
            if n>64:
                triangles[1:21]=triangles[0]
            old,count=tree(triangles)
            new,packed=tree(triangles,indexed=True)
            self.assertEqual(packed,count)
            magic,version,nodes,faces,points=struct.unpack_from('<4sIIII',new)
            self.assertEqual((magic,version,nodes,faces),(b'MTC1',2,count,n))
            self.assertEqual(old[16:16+count*40],new[20:20+count*40])
            blocks=(n+63)//64
            start=20+count*40
            offsets=np.frombuffer(new,'<u4',blocks,start)
            coords=np.frombuffer(new,'V12',points,start+blocks*4)
            ids=np.frombuffer(new,'u1',offset=start+blocks*4+points*12)
            self.assertEqual(len(ids),n*3)
            recovered=coords[offsets[np.arange(len(ids))//192]+ids]
            self.assertEqual(old[16+count*40:],recovered.tobytes())
            if n==64:
                self.assertEqual(ids.max(),191)
