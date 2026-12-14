"""Topology of the wooded outlier east of the river and the southern folds."""
import sys
from pathlib import Path
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from arnen import SUMMITS, region, sample
from city import surface_height
from geography import river_centre, river_scale, rammas_segments
from landforms import southern_foothills


class OutlyingHills(unittest.TestCase):
    def test_eastern_sky_samples_the_same_three_summits_as_the_playable_surface(self):
        x,z,_=np.array(SUMMITS).T
        y=region(x,z)
        self.assertTrue(np.all(y>425))
        for (u,v,_),value in zip(SUMMITS,y):
            self.assertAlmostEqual(sample(u,v),value,delta=.01)
            if u<32100:self.assertAlmostEqual(surface_height(u,v),value,delta=63)
        for a,b in zip(SUMMITS,SUMMITS[1:]):
            self.assertLess(sample((a[0]+b[0])/2,(a[1]+b[1])/2),min(sample(*p[:2]) for p in (a,b)))

    def test_new_spurs_stay_outside_the_banks_and_the_wall(self):
        for t in range(-20500,13500,79):
            self.assertEqual(sample(river_centre(t)+534*river_scale(t),t),0)
        for _,a,b in rammas_segments():
            for end in (a,b):self.assertEqual(southern_foothills(*end),0)
        self.assertGreater(max(southern_foothills(x,z) for x in range(-10400,-4100,153)
                              for z in range(5200,13400,127)),430)
