"""Regression tests for the pre-siege landmarks, in metres."""
import math
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, GATES, HEIGHTS, RADII, circles, citadel, facade, great_gate, house_layout
from city import lodgings, roof, tower_and_court, white_tree
from mesh import face_normals


class Landmarks(unittest.TestCase):
    def test_outer_surface_has_no_gap_at_either_gate_tower(self):
        for i, (radius, gate) in enumerate(zip(RADII[:6], GATES)):
            angles = circles.wall_angles(i)
            self.assertTrue(all(b>a for a,b in zip(angles,angles[1:])))
            # Inspect the ends of the retained spans, using the same angular
            # exclusion as build_walls. Tower edges are in the local gate plane.
            edges = [t for a,b in zip(angles,angles[1:])
                     if abs((a+b)/2-gate) >= circles.gate_half(i) for t in (a,b)]
            for sign in (-1,1):
                t = min(sign*(t-gate) for t in edges if sign*(t-gate)>0)
                reach = radius*math.sin(t)
                self.assertGreater(reach, 7.45 if not i else 3.2)
                self.assertLess(reach, 18.95 if not i else 11.6)
        g = great_gate()
        self.assertIn('wall_dark',g.m)
        self.assertNotIn('wood',g.m)
        for side in (-1,1):
            metal = [g.v[k] for f,m in zip(g.f,g.m) if m=='metal' for k in f
                     if g.v[k][0]<RADII[0]-8 and abs(g.v[k][2]-7.42*side)<.6]
            self.assertGreater(max(y for x,y,z in metal),16.7)
            self.assertGreater(min(abs(z) for x,y,z in metal),7)

    def test_masonry_uv_continuity_at_projection_switch(self):
        b=Batch()
        for a,c in ((.74,math.pi/4),(math.pi/4,.83)):
            circles.arc_box(b,154,158,a,c,42,45,'stone',faces='o')
        for idx in (2,3):
            self.assertEqual(b.v[idx],b.v[7-idx])
            self.assertEqual(b.uv[idx],b.uv[7-idx])

    def test_precincts_clear_other_houses_and_both_ring_roads(self):
        for level,model in ((0,lodgings.guesthouse),(5,lodgings.messengers)):
            b=model(Batch,facade,roof)
            pts=np.asarray(b.v)
            radii=np.hypot(pts[:,0],pts[:,2])
            if not level:
                self.assertGreater(min(radii),circles.row_front(0,'mid_in'))
                self.assertLess(max(radii),circles.row_front(0,'mid_out'))
            else:
                self.assertGreater(min(radii),RADII[6])
                self.assertLess(max(radii),circles.street_radius(5)-5)
            for house in house_layout():
                if house['level']!=level:continue
                dx,_,dz=(pts-np.asarray(house['position'])).T
                w,d,*_=house['kit']
                c,s=math.cos(house['yaw']),math.sin(house['yaw'])
                gap=np.maximum(abs(c*dx-s*dz)-w/2,abs(s*dx+c*dz)-d/2)
                self.assertGreater(min(gap),.45)

    def test_white_court_and_fountain_are_open_to_the_sky(self):
        b=tower_and_court()
        y=HEIGHTS[6]
        fans=water=0
        for f,mat in zip(b.f,b.m):
            pts=np.asarray([b.v[k] for k in f])
            if mat=='paving' and np.allclose(pts[:,1],y+.25):
                self.assertGreater(np.cross(pts[1]-pts[0],pts[2]-pts[0])[1],0)
                fans+=1
            r=np.hypot(pts[:,0]-42,pts[:,2])
            if max(r)<1.6 and min(pts[:,1])>y+2.35:
                if mat=='water' and np.allclose(pts[:,1],y+2.44):
                    water+=1
                if mat in ('stone','trim') and min(pts[:,1])>y+2.44:
                    self.assertFalse(max(r)>1.2 and len(f)>4,'Stone cap blocks upper basin')
        self.assertEqual(fans,128)
        self.assertEqual(water,32)
        tree=white_tree()
        self.assertTrue(any(math.hypot(x-42,z)<2.6 and y+3<yy<y+4 for x,yy,z in tree.v))

    def test_small_branch_normals_match_double_precision(self):
        b=white_tree()
        p=np.asarray(b.v,dtype=np.float32)[np.asarray([f for f in b.f if len(f)==4])]
        # A non-local float32 cross-product used to be off by more than
        # fifteen degrees on thousands of these faces.
        reference=face_normals(p.astype(np.float64))
        self.assertGreater(np.min((reference*face_normals(p)).sum(axis=1)),.9999)

    def test_crowned_keystone_and_stars_face_east(self):
        b=Batch()
        citadel.crowned_head(b,citadel.GATEHOUSE_X[1]+.92)
        self.assertGreater(min(y for x,y,z in b.v),citadel.GATE_SPRING+citadel.HALF)
        s=Batch()
        citadel._star(s,(0,0,0),(1,0),1)
        for f in s.f:
            a,b,c=(np.array(s.v[i]) for i in f)
            self.assertGreater(np.cross(b-a,c-a)[0],0)
