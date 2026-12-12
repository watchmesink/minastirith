"""Check the sixth-circle garden against the meshes actually built."""
from pathlib import Path
import math
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, HEIGHTS, RADII, citadel_works, healing_gardens, street_radius
from circles import WALL_T
from healing import wall_stair, WALK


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

    def test_southern_stair_reaches_wall_walk(self):
        stair = Batch()
        wall_stair(stair)
        steps = [[stair.v[i] for i in f] for f, m in zip(stair.f, stair.m) if m == 'paving']
        heights = [.04]+[step[0][1] for step in steps]
        self.assertTrue(all(0 <= b-a <= .19 for a, b in zip(heights, heights[1:])))
        self.assertAlmostEqual(heights[-1], WALK, delta=.01)
        self.assertGreater(max(math.hypot(x, z) for x, _, z in steps[-1]), RADII[5]-WALL_T)
