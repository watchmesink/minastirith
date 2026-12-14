"""Contacts and clearances for the plot edges and their cut-throughs."""
import math
from pathlib import Path
import random
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
import city
import rills
import verges


class PelennorMargins(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.walls,cls.bushes=city.field_edges()

    def test_footings_follow_both_edges_of_the_actual_slope(self):
        rng=random.Random(381)
        for line in self.walls+list(city.pasture_walls()):
            b=city.Batch()
            verges.stone_wall(b,line,rng)
            # The outward ends of each base and the interpolated contact
            # line must both enter the earth. Check both faces across
            # every change in slope, particularly between terrain cells.
            faces=[b.f[j] for j in range(0,len(b.f),6)]
            self.assertTrue(faces)
            for j,face in enumerate(faces):
                lower=[b.v[i] for i in face[:2]]
                (x,y,z),(u,v,w)=lower
                if math.hypot(u-x,w-z)<.96:continue  # small coping
                other=[b.v[i] for i in b.f[j*6+1][-2:]][::-1]
                for p,q in zip(lower,other):
                    for t in (0,.25,.5,.75,1):
                        x,y,z=[a+t*(c-a) for a,c in zip(p,q)]
                        self.assertLess(y,city.surface_height(x,z)-.091)
                        self.assertTrue(city.clear_of_roads(x,z,14))
                        self.assertFalse(rills.near(x,z,8))

    def test_thorns_leave_the_ride_and_the_carriageway_open(self):
        self.assertGreater(len(self.bushes),5000)
        for p in self.bushes:
            self.assertGreater(math.hypot(p.x,p.z),392)
            self.assertTrue(city.clear_of_roads(p.x,p.z,17.99))
            self.assertFalse(rills.near(p.x,p.z,11))
            self.assertAlmostEqual(city.surface_height(p.x,p.z),p.y+.047,6)
            if 380<p.x<1500:
                self.assertGreater(abs(p.z-city.orchard_track(p.x)),8.)
