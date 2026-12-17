"""Heights and clearances are in metres in the local street coordinates."""
import math
from pathlib import Path
import sys
import unittest
from collections import Counter

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, HEIGHTS, RADII, facade, spire_layout
from circles import level_arc, street_radius
from escarpment import course, facing
from turrets import FORMS, tower


class Skyline(unittest.TestCase):
    def test_all_tower_bays_have_an_entry_and_a_supported_head(self):
        entries = set()
        for site in spire_layout():
            i, k = site['index'], site['level']
            key = k+1, round(site['angle']*100)
            self.assertIn(key, FORMS)
            with self.subTest(tower=i):
                b, top = tower(Batch, facade, site)
                r, h = site['size']*.5, site['height']
                x,y,z = np.array(b.v).T
                # Limit the mouldings below nearby roofs to their own plot.
                self.assertLessEqual(abs(x[y<27.29]).max(), r+.151)
                self.assertGreater(z[y<46.647].min(), -r-.151)
                self.assertLess(max(z)+math.hypot(site['position'][0],site['position'][2]),
                                street_radius(k)-2)
                self.assertGreater(top, h)
                self.assertGreater(max(y), h+.9)
                # Oak leaves on +Z and a glass fanlight above them.
                panels = [f for f,m in zip(b.f,b.m) if m=='wood' and max(y[j] for j in f)<3]
                self.assertGreater(len(panels), 20)
                self.assertGreater(min(z[j] for f in panels for j in f), r-.56)
                fan = [f for f,m in zip(b.f,b.m) if m=='glass' and min(y[j] for j in f)<3]
                self.assertEqual(len(fan),1)
                self.assertAlmostEqual(max(y[j] for j in fan[0]),3.599)
                entries.add(key)
        self.assertEqual(entries,set(FORMS))

    def test_rock_and_masonry_share_every_edge_and_leave_the_street_clear(self):
        for k in range(3,7):
            r=RADII[k]-(3 if k==6 else 0)
            a,c=level_arc(k)
            profiles=course(k,r,a,c,176)
            for column,_ in profiles:
                heights=[p[1] for p in column]
                self.assertTrue(all(q>p for p,q in zip(heights,heights[1:])))
                self.assertAlmostEqual(heights[0],HEIGHTS[k-1]-.3)
                self.assertAlmostEqual(heights[-1],HEIGHTS[k]-.08)
                self.assertLessEqual(max(math.hypot(x,z) for x,y,z in column),
                                     r+(1.835 if k==6 else 1e-5))
            visible,solid=Batch(),Batch()
            facing(visible,solid,k,r,a,c)
            self.assertEqual(visible.v,solid.v)
            self.assertEqual(visible.f,solid.f)
            self.assertIn('rock',visible.m)
            self.assertIn('stone',visible.m)
            # Every interior edge occurs once in each direction. In
            # particular, a change to an undivided panel has no T joint.
            edges=Counter()
            for f in visible.f:
                for i,j in zip(f, f[1:]+f[:1]):
                    edges[(visible.v[i],visible.v[j])]+=1
            open_edges=set()
            for start,end in edges:
                if (end,start) not in edges:
                    open_edges.add((start,end))
                self.assertNotEqual(start,end)
                self.assertEqual(edges[start,end],1)
            self.assertEqual(len(open_edges),2*(len(profiles)-1)+
                             len(profiles[0][0])+len(profiles[-1][0])-2)
