"""Check the triangulated terrain edges at the precision written to GLB."""
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import (NEAR_BOUNDS, coarse_near_height, near_height, outer_terrain,
                  sample_grid_height, terrain_mesh)


def boundary(mesh):
    """Reject same-winding faces, stray interior edges and T-junctions."""
    points = np.asarray(mesh.v, dtype=np.float32)[mesh.f]
    normals = np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0])
    assert np.all(normals[:,1] > 0), 'Inverted or degenerate terrain triangle'
    edges = set()
    for a,b,c in points.tolist():
        a,b,c = tuple(a),tuple(b),tuple(c)
        for p,q in ((a,b),(b,c),(c,a)):
            if (q,p) in edges:
                edges.remove((q,p))
            else:
                assert (p,q) not in edges, 'Overlapping terrain edge'
                edges.add((p,q))
    return edges


class TerrainSeams(unittest.TestCase):
    def test_both_near_meshes_seal_the_same_regional_opening(self):
        edges = boundary(outer_terrain())
        x0,x1,z0,z1 = NEAR_BOUNDS
        opening = {(q,p) for p,q in edges if x0<=p[0]<=x1 and z0<=p[2]<=z1}
        self.assertTrue(opening)
        for step in (145,24):
            with self.subTest(step=step):
                near = boundary(terrain_mesh(step,NEAR_BOUNDS))
                # Includes all interior edges where the 4 m Hill of Guard
                # patch used to end midway along 24 m triangles.
                self.assertEqual(len(near),len(opening))
                self.assertFalse(near-opening)

    def test_terrain_queries_follow_the_distant_knots(self):
        x0,x1,z0,z1 = NEAR_BOUNDS
        # The old 24 m chords missed a bend on Mindolluin by over 12 m.
        for x,z,dx,dz in ((x0,z0,0,z1-z0),(x1,z0,0,z1-z0),
                          (x0,z0,x1-x0,0),(x0,z1,x1-x0,0)):
            count = int((dx+dz)/145)
            for k in range(1,count):
                a,b = x+k*dx/count,z+k*dz/count
                self.assertAlmostEqual(sample_grid_height(a,b,NEAR_BOUNDS,24,near_height),
                                       coarse_near_height(a,b),places=6)
