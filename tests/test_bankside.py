"""The two inferred quarters of Osgiliath, measured in metres."""
from pathlib import Path
import random
import sys
import unittest

import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'assets/source'))

import banklots
from city import Batch, surface_height
from geography import OSGILIATH, east_road
from osgiliath import dwelling, hall


class Bankside(unittest.TestCase):
    def test_plots_face_lanes_on_both_banks_and_clear_the_approach(self):
        sites=banklots.parcels()
        cx,cz=OSGILIATH
        for sign in (-1,1):
            bank=[p for p in sites if (p.x-cx)*sign>0]
            self.assertGreater(len(bank),200)
            self.assertTrue({'road','wharf','hall','house','court'}<={p.kind for p in bank})
            for p in bank:
                x,z,w,d,_=p.envelope()
                # Monotone approach. Use the actual two road edges at
                # each end of the plot, with room for both foundations.
                self.assertGreater(abs(x-cx)-w/2,239.9)
                road=[east_road(x+t*w/2) for t in (-1,1)]
                self.assertTrue(z+d/2<min(road)-11 or z-d/2>max(road)+11)
                if abs(x-cx)-w/2<353:self.assertGreater(abs(z-cz)-d/2,26)
                a,b=p.axis()
                if p.kind=='wharf':self.assertGreater(sign*a,.99)
                if p.kind=='road':self.assertGreater((z-east_road(x))*b,0)
        # Allow 0.6 m of corner projection on either side. Check every
        # pair, including nonadjacent runs across two converging streets.
        self.assertGreater(min(p.gap(q) for i,p in enumerate(sites) for q in sites[i+1:]),1.8)

    def test_footings_reach_the_bank_and_rubble_stays_in_the_plot(self):
        for i,p in enumerate(banklots.parcels()):
            rng=random.Random(59931+i)
            b=Batch()
            if p.kind=='hall':hall(b,p,rng)
            else:dwelling(b,p,i,rng)
            v=np.asarray(b.v)
            reach=np.maximum(abs(v[:,[0,2]])-[p.depth/2,p.frontage/2],0)
            self.assertLess(float(np.linalg.norm(reach,axis=1).max()),.6,i)
            a,c=p.axis()
            bed=[surface_height(p.x+a*u-c*w,p.z+c*u+a*w)
                 for u in (-p.depth/2,0,p.depth/2) for w in (-p.frontage/2,0,p.frontage/2)]
            # Worst permitted sill height in waterfront().
            self.assertLess(max(.085,max(bed))+.47+v[:,1].min(),min(bed),i)

    def test_young_trees_have_room_for_their_crowns(self):
        trees=list(banklots.volunteers())
        self.assertGreater(len(trees),400)
        for x,z,kind,size in trees:
            self.assertEqual(kind,'broad')
            self.assertGreater(abs(z-east_road(x)),30)
            self.assertGreater(min(p.distance(x,z) for p in banklots.parcels()),5.2*size+1.09)
