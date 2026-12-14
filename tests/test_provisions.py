"""Metric checks on the near market. X runs along the counter, Z into the lane."""
import math
import sys
import unittest
from pathlib import Path
from collections import Counter

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, collection, market_layout, transform
from street import market_stall, pottery
import provisions as goods
import ware


class Provisions(unittest.TestCase):
    def test_the_trays_on_the_sloped_boards_use_four_local_meshes(self):
        stalls = market_layout()
        coll = collection('Merchants')
        goods.stock(coll,stalls,Batch,transform)
        self.assertEqual(len(coll.objects),18)
        self.assertEqual(len({id(obj.geometry) for obj in coll.objects}),4)
        for i,stall in enumerate(stalls):
            for j,cx in enumerate(goods.CENTRES):
                p = transform((cx,goods.TOP,0.),stall['position'],stall['yaw'])
                placed = [o for o in coll.objects if math.dist(o.position,p)<1e-5]
                if not goods.display(i,j):
                    self.assertFalse(placed)
                    continue
                self.assertEqual(len(placed),1)
                obj = placed[0]
                self.assertEqual(obj.yaw,stall['yaw'])
                self.assertTrue(obj.name.endswith(goods.display(i,j)))
                x,y,z = np.array(obj.geometry.batch.v).T
                lateral = (z-goods.DEPTH)*goods.C-(y-goods.LIFT)*goods.S
                height = (z-goods.DEPTH)*goods.S+(y-goods.LIFT)*goods.C
                self.assertAlmostEqual(height.min(),0.,places=6)
                self.assertLess(height.max(),.19)
                self.assertLess(np.abs(x).max(),.619)
                self.assertLess(np.abs(lateral).max(),.345)

    def test_lobes_fit_and_each_piece_has_a_seat(self):
        for kind,profile in goods.FORMS.items():
            self.assertEqual(min(y for y,r in profile),0.)
            row = goods.fruit_plan(kind)
            self.assertGreater(len(row),50)
            for i,(x,z,r,a) in enumerate(row):
                self.assertTrue(.07<2*r<.10)
                for u,v,s,_ in row[:i]:
                    self.assertGreater(math.hypot(x-u,z-v),1.07*(r+s))

    def test_trader_has_a_clear_aisle_and_every_jar_sits_on_a_surface(self):
        for i in range(len(market_layout())):
            b = market_stall(Batch,i)
            clay = np.array([b.v[k] for face,m in zip(b.f,b.m) if m=='glaze' for k in face])
            x,y,z = clay.T
            self.assertAlmostEqual(y[z < 0].min(),goods.SHELF)
            self.assertLess(z[z<0].max(),-.99)
            self.assertTrue(np.all(np.abs(x)<2.196))
            has_pots = any(not goods.display(i,j) for j in range(3))
            self.assertEqual(np.any(z>0),has_pots)
            if has_pots:
                self.assertGreater(z[z>0].min(),.20)
                self.assertAlmostEqual(y[z>0].min(),goods.TOP)
            if i in goods.WORKSHOPS:
                self.assertFalse(np.any((np.abs(x)<.35)&(z>0)))
                stand = [b.v[k] for f,m in zip(b.f,b.m) if m=='wood' for k in f
                         if abs(b.v[k][0])<.31 and .16<b.v[k][2]<.78]
                self.assertAlmostEqual(max(p[1] for p in stand),ware.JAR['base'])

    def test_potters_share_a_hollow_jar_with_two_closed_clay_straps(self):
        stalls = market_layout()
        coll = collection('Counters')
        ware.place(coll,stalls,Batch,transform)
        self.assertEqual(len(coll.objects),2)
        self.assertIs(coll.objects[0].geometry,coll.objects[1].geometry)
        for obj,i in zip(coll.objects,goods.WORKSHOPS):
            s = stalls[i]
            p = transform((0,ware.JAR['base'],ware.JAR['depth']),s['position'],s['yaw'])
            self.assertLess(math.dist(obj.position,p),1.e-6)
            self.assertAlmostEqual(obj.yaw,s['yaw'])
        b = coll.objects[0].geometry.batch
        edges = Counter()
        volume = 0.
        for f in b.f:
            v = np.array([b.v[k] for k in f])
            for i,j in zip(f,f[1:]+f[:1]):
                edges[b.v[i],b.v[j]] += 1
            volume += sum(np.linalg.det(v[[0,j,j+1]]) for j in range(1,len(v)-1))/6
        self.assertTrue(all(i!=j and n==edges[j,i]==1 for (i,j),n in edges.items()))
        self.assertTrue(.001 < volume < .005)
        self.assertEqual(min(y for x,y,z in b.v),0)
        self.assertLess(max(y for x,y,z in b.v if math.hypot(x,z)<.02),.04)
        self.assertLess(max(abs(z) for x,y,z in b.v),.15)

    def test_jar_bands_share_both_edges_with_the_glaze(self):
        for sides in (10,16,24):
            for form in range(3):
                b = Batch()
                pottery(b,0,0,0,1,shape=form,sides=sides)
                # Both rings adjoining the light stripe must be shared.
                # A raised decal would have two free edges after export.
                edges = Counter()
                stripe = set()
                for face,shade in zip(b.f,b.colors):
                    for a,c in zip(face,face[1:]+face[:1]):
                        edge=tuple(sorted(tuple(round(x,6) for x in b.v[q]) for q in (a,c)))
                        edges[edge]+=1
                        if shade[0]==.721:stripe.add(edge)
                self.assertTrue(stripe)
                self.assertTrue(all(edges[e]==2 for e in stripe))
