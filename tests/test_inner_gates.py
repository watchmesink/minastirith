"""Survey the five alternating gateways and their rising approaches."""
import sys
import unittest
from pathlib import Path
from math import pi
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, transform, facade
import inner_gates as gates


class Gateways(unittest.TestCase):
    def test_both_leaves_fit_under_the_vault_throughout_their_sweep(self):
        for side in (-1, 1):
            leaf = Batch()
            gates.folded(leaf, side)
            x, y, z = np.array(leaf.v).T
            u = gates.PIVOT-z
            d = x*side-gates.HINGE
            angle = np.linspace(0., pi/2, 181)[:, None]
            x = gates.HINGE-u*np.cos(angle)+d*np.sin(angle)
            z = gates.PIVOT-u*np.sin(angle)-d*np.cos(angle)
            self.assertGreater(x.min(), .007)
            self.assertLess(x.max(), gates.HALF-.04)
            self.assertGreater(z.min(), gates.CHAMBER[0])
            self.assertLess(z.max(), gates.CHAMBER[1])
            self.assertGreater(y.min(), .05)
            self.assertLess(y.max(), gates.CEILING-.3)
            self.assertGreater(x[-1].min(), 2.7)

    def test_all_five_gatehouses_are_open_and_light_both_sides(self):
        self.assertEqual(len(set(gates.PROFILES[1:])), 5)
        for i in range(1,6):
            vis,solid = gates.build(Batch, transform, facade, i)
            for b in (vis,solid):
                x, y, z = np.array(b.v).T
                self.assertTrue(np.isfinite([x,y,z]).all())
                # Check the central strip of road, to the spring of the arch.
                for f in b.f:
                    v = [b.v[j] for j in f]
                    if all(a[1]>=4.6 for a in v):
                        continue
                    self.assertTrue(all(a[0]>2.56 for a in v) or all(a[0]<-2.56 for a in v))
            lights = [(x,y,z) for f,m in zip(vis.f,vis.m) if m in ('lamp','flame') for x,y,z in (vis.v[k] for k in f)]
            group = {(x<0,z<0) for x,_,z in lights}
            self.assertEqual(len(group), 4)
            self.assertIn('glass',vis.m)
            self.assertTrue(all(3<y<4 for _,y,_ in lights))
            self.assertTrue(all(z>gates.FRONT or z<gates.REAR for _,_,z in lights))
