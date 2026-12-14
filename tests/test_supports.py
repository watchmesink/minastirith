"""Cross-check the address book against the same triangles as the survey."""
import json
import sys
import unittest
from pathlib import Path

import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import supports
from survey import c, house_layout, wards, kindreds, outline


class FixedWorks(unittest.TestCase):
    def test_a_vertical_face_is_a_segment_in_plan(self):
        p=np.array([[0.,0.],[1.,0.],[1.,1.],[0.,1.]])
        # The last segment crosses the bounding box, but passes clear of
        # the top right corner. It needs the normal of the wall itself.
        faces=np.array([[(1.19,-1.),(1.19,2.),(1.19,2.)],
                        [(.9,-1.),(.9,2.),(.9,2.)],
                        [(.68,1.5),(1.5,.68),(.68,1.5)]])
        d=supports.separation(p,faces)
        np.testing.assert_allclose(d,[.19,-.1,.18/np.sqrt(2)],atol=1.e-8)

    def test_gaps_at_all_addresses_and_repeat_measurement_of_the_closest(self):
        report=json.loads((ROOT/'docs/validation/plan-3019.21.json').read_text())
        plots={f'house-{i+1:03}':p for i,p in enumerate(house_layout())}
        plots.update({f'estate-{i+1:02}':p for i,p in enumerate(wards.plan()[1])})
        self.assertEqual(len(plots),806)
        intervals=supports.intervals(ROOT/'assets/source/exports',c.HEIGHTS)
        for level,(row,section) in enumerate(zip(report['circles'],intervals)):
            ids={key for key,p in plots.items() if p['level']==level}
            for label in ('fixedWorks','adjoining'):
                self.assertEqual(set(row[label]),ids)
                self.assertGreater(min(row[label].values()),0.)
            nearest=min(row['fixedWorks'],key=row['fixedWorks'].get)
            for key in ids:
                p=plots[key]
                if key!=nearest and 'kit' in p:continue
                poly,h=outline(p)
                if 'kit' not in p:
                    self.assertAlmostEqual(h,kindreds.height(p['style']))
                gap,_=section.clearance((poly,h,poly.min(0),poly.max(0)))
                self.assertAlmostEqual(gap,row['fixedWorks'][key],delta=.000011)
        self.assertEqual(level+1,6)
