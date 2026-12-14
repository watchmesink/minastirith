"""Check the sixth-circle garden against the meshes actually built."""
from pathlib import Path
import math
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, HEIGHTS, RADII, citadel_works, healing_gardens, street_radius, garden_tree, facade, roof
from circles import WALL_T
from healing import build, WARDS, wall_stair, WALK


class HealingGeometry(unittest.TestCase):
    def test_open_street_and_citadel_clearance(self):
        garden = healing_gardens()
        towers = citadel_works()[1]['towers']
        for face in garden.f:
            points = [garden.v[i] for i in face]
            if max(p[1] for p in points) <= HEIGHTS[5]+.05:
                continue  # Walkable paving.
            offsets = [math.hypot(x, z)-street_radius(5) for x, _, z in points]
            self.assertTrue(min(offsets) >= 5 or max(offsets) <= -5)
            for x, _, z in points:
                self.assertGreater(math.hypot(x, z), RADII[6]+4)
                for tower in towers:
                    a, _, c = tower['position']
                    self.assertGreater(math.hypot(x-a, z-c), tower['radius']+2)

    def test_garden_crowns_clear_the_wards_and_notch_around_the_street(self):
        # Collect only the plantings. The earth in the pot in the
        # eastern window uses the same bark material as the stems.
        garden=Batch()
        def collect(_b,x,y,z,*args):
            garden_tree(garden,x,HEIGHTS[5]+y,z,*args)
        build(Batch,facade,roof,collect)
        leaves=0
        for f,m in zip(garden.f,garden.m):
            if m not in ('bark','bough'):continue
            if m=='bough':
                leaves+=1
                u,v=zip(*(garden.uv[j] for j in f))
                self.assertTrue(max(u)<.5 or min(u)>.5)
                self.assertTrue(max(v)<.5 or min(v)>.5)
            for j in f:
                x,y,z=garden.v[j]
                self.assertGreater(abs(math.hypot(x,z)-street_radius(5)),5.08)
                for r,a,_,height in WARDS:
                    along=abs(x*math.sin(a)-z*math.cos(a))
                    across=abs(x*math.cos(a)+z*math.sin(a)-r)
                    self.assertTrue(along>12.5 or across>5.32 or y>height+HEIGHTS[5]+2)
        self.assertGreater(leaves,0)

    def test_southern_stair_reaches_wall_walk(self):
        stair = Batch()
        wall_stair(stair)
        steps = [[stair.v[i] for i in f] for f, m in zip(stair.f, stair.m) if m == 'paving']
        heights = [.04]+[step[0][1] for step in steps]
        self.assertTrue(all(0 <= b-a <= .19 for a, b in zip(heights, heights[1:])))
        self.assertAlmostEqual(heights[-1], WALK, delta=.01)
        self.assertGreater(max(math.hypot(x, z) for x, _, z in steps[-1]), RADII[5]-WALL_T)
