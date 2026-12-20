"""The fixed works as exported. All dimensions below are model clearances."""
from math import cos, sin, pi
from pathlib import Path
import sys
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/'assets/source'), str(ROOT/'scripts'), str(ROOT/'tests')]
import circles as c
import defences
from mesh import collision_parts
from spatial import pieces
from test_oriels import blocked


class Defences(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = ROOT/'assets/source/exports'
        cls.stone = np.concatenate([p for f in ('structure.glb', 'defences.glb', 'courts.glb')
                                    for p in pieces(path/f)])
        cls.lo = cls.stone.min(axis=1)
        cls.hi = cls.stone.max(axis=1)

    @classmethod
    def local(cls, origin, a, reach):
        x,y,z = origin
        near = (cls.lo[:,1] < y+5) & (cls.hi[:,1] > y-.5)
        for k,pos in ((0,x),(2,z)):
            near &= (cls.lo[:,k] < pos+reach) & (cls.hi[:,k] > pos-reach)
        return (cls.stone[near]-origin)@np.array([[sin(a),0,cos(a)],[0,1,0],[-cos(a),0,sin(a)]])

    def test_round_towers_have_real_passages(self):
        for i in range(1,6):
            y = c.HEIGHTS[i]+c.WALL_H[i]+c.WALL_WALK
            for angle in c.round_towers(i):
                tri = self.local(c.radial(c.RADII[i]+.6,angle,y),angle,6)
                with self.subTest(circle=i+1,angle=angle):
                    for z in (-3.35,-2.38,-1.42):
                        for h in (.07,1.64,2.24):
                            self.assertFalse(blocked(tri,(-5,h,z),(5,h,z)),(h,z))
                    self.assertTrue(blocked(tri,(-5,3.54,-2.38),(5,3.54,-2.38)))
                    for x in range(-5,6):
                        self.assertTrue(blocked(tri,(x,.051,-2.38),(x,-.013,-2.38)))

    def test_walk_opens_onto_both_flanking_works(self):
        r = c.RADII[0]
        for sign in (-1,1):
            a = sign*defences.FLANK/r
            o = c.radial(r,a,c.WALL_H[0]+c.WALL_WALK)
            tri = self.local(o,a,22)
            for x in (-2,0,2):
                for h in (.23,1.87):
                    self.assertFalse(blocked(tri,(x,h,-3.6),(x,h,15)))
                self.assertTrue(blocked(tri,(x,.32,15),(x,.32,21)))
                for z in np.arange(-3,16,.47):
                    self.assertTrue(blocked(tri,(x,.061,z),(x,-.011,z)))
            # The cheeks of the defensive loops block the field, but each
            # opening really sees through the wall, even in the final mesh.
            for j in (1,2,3):
                z = -.56+(defences.FLANK_RUN+.56)*(j+.5)/5
                self.assertFalse(blocked(tri,(sign*4.8,1.51,z),(sign*7.7,1.51,z)))
                self.assertTrue(blocked(tri,(sign*4.8,1.51,z+.51),(sign*7.7,1.51,z+.51)))

    def test_gate_landings_turn_back_into_the_tower(self):
        for i in range(1,6):
            a = c.ramp_angles(i)[2]
            tri = self.local(c.radial(c.ramp_radius(i),a,c.HEIGHTS[i]),a,7)
            for z in (-2.4,0,2.4):
                self.assertTrue(blocked(tri,(c.side(i)*-2,.94,z),(c.side(i),.94,z)))
                self.assertFalse(blocked(tri,(c.side(i)*-2,1.65,z),(c.side(i),1.65,z)))

    def test_both_roofs_reachable_across_the_great_gate(self):
        lower,upper = 25.385,29.756
        # Include the capstone of the tower and the first tread in the
        # same search, including the headroom over the upper landing.
        tri = self.local((c.RADII[0],lower,0),0,21)
        above = self.local((c.RADII[0],upper,0),0,21)
        self.assertFalse(blocked(tri,(-6,1.65,0),(6,1.65,0)))
        for side in (-1,1):
            for offset in (-1.,0.,1.):
                z = side*3.435+offset
                self.assertFalse(blocked(tri,(-3*side,1.66,0),(-3*side,1.66,z)))
                for j in range(24):
                    x = side*(-.786+7.479*(j+.5)/24)
                    y = (upper-lower)*(j+1)/24
                    self.assertTrue(blocked(tri,(x,y+.01,z),(x,y-.01,z)),(j,x,z))
                    self.assertFalse(blocked(tri,(x,y+.01,z),(x,y+1.94,z)),(j,x,z))
                for x in np.arange(6.6,9.,.015):
                    self.assertTrue(blocked(above,(side*x,.016,z),(side*x,-.016,z)),(x,z))
                for h in (.06,1.78):
                    self.assertFalse(blocked(above,(side*6.6,h,z),(side*12,h,z)))

    def test_first_wall_access_lands_on_the_iron_sill(self):
        tri = self.local((c.RADII[0],16.28,0),0,29)
        for s in (-1,1):
            for z in (-3.27,-2.61,-1.95):
                self.assertTrue(blocked(tri,(s*20,1.59,z),(s*18.97,1.59,z)))
                self.assertFalse(blocked(tri,(s*26,.18,z),(s*19.31,.18,z)))
                for u in np.arange(19.2,26,.1):
                    self.assertTrue(blocked(tri,(s*u,.15,z),(s*u,-.08,z)),(s,u,z))

    def test_watch_looks_through_the_crenels_at_the_approach(self):
        posts = {}
        defences.sentries(lambda _,name,p,yaw,**kw: posts.update({name:(p,yaw)}))
        keep = (self.hi[:,0]>305)&(self.hi[:,1]>=0)&(self.lo[:,1]<21)
        tri = self.stone[keep&(self.lo[:,2]<49)&(self.hi[:,2]>-49)]
        for j in range(2):
            ((x,y,z),yaw) = posts[f'bastion-watch-{j}']
            self.assertAlmostEqual(x-z*sin(yaw)/cos(yaw),342)
            for reach in (340,342,344):
                self.assertFalse(blocked(tri,(x,y+1.68,z),(reach,1.26,0)))
                self.assertTrue(blocked(tri,(x,y+1.17,z),(reach,1.26,0)))

    def test_architectural_collision_indices_are_lossless(self):
        for count in (65535,65538,288117):
            index=np.arange(count,dtype=np.uint32)[::-1]
            runs = list(collision_parts(index))
            for vertices,tri in runs:
                self.assertLess(len(vertices),65536)
                self.assertEqual(len(tri)%3,0)
            np.testing.assert_array_equal(np.concatenate([v[t] for v,t in runs]),index)


if __name__ == '__main__':
    unittest.main()
