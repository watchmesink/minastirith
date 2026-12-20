"""Approach, vault, clerestory and furnishings of the burial houses, as exported."""
from math import cos, sin, tau
from pathlib import Path
import sys
import unittest

import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/'assets/source'),str(ROOT/'scripts'),str(ROOT/'tests')]
import hill
from spatial import pieces
from test_oriels import blocked


class Hallows(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        body={}
        for node,mat,tri in pieces(ROOT/'assets/source/exports/defences.glb',labelled=True):
            if node.startswith('Fen Hollen'):
                body.setdefault(mat,[]).append(tri)
        cls.street={name:np.concatenate(regions) for name,regions in body.items()}
        cls.stone=np.concatenate(list(cls.street.values()))
        # Local metres, with +Z pointing from the court towards the back.
        cls.centre=np.array([-393,hill.STREET_Y+1.038,18])
        cls.room=cls.stone[cls.stone[:,:,0].min(axis=1)<-380]-cls.centre
        cls.low=cls.room.min(axis=1)
        cls.high=cls.room.max(axis=1)

    def hit(self,a,b):
        lo=np.minimum(a,b)-.001
        hi=np.maximum(a,b)+.001
        mask=np.all((self.low<hi)&(self.high>lo),axis=1)
        return blocked(self.room[mask],a,b)

    def test_six_steps_open_porch_and_unobstructed_door(self):
        for j in range(6):
            z=-11.12-.333*(j+.5)
            y=-j*1.038/6
            for x in (-4.2,0,4.2):
                self.assertTrue(self.hit((x,y+.024,z),(x,y-.024,z)),(x,y,z))
                self.assertFalse(self.hit((x,y+.024,z),(x,y+2.35,z)))
        for x in (-1.69,0,1.69):
            for h in (.18,1.71,2.4,4.04):
                self.assertFalse(self.hit((x,h,-14),(x,h,4.8)),(x,h))
            self.assertTrue(self.hit((x,1.44,4.8),(x,1.44,8)))

    def test_open_lights_above_the_pendentives_and_an_unbroken_dome(self):
        self.assertFalse(self.hit((0,.1,0),(0,18,0)))
        for j in range(16):
            a=tau*j/16
            def at(r,h):return (r*sin(a),h,r*cos(a))
            self.assertFalse(self.hit(at(4.,11.24),at(6.6,11.24)),j)
            # Beyond the drum, the gable masks the bottom of the north
            # window. An upward ray still clears every part of the roof.
            self.assertEqual(self.hit(at(4.,11.24),at(7.,11.24)),j==8,j)
            self.assertFalse(self.hit(at(4.,10.79),at(7.,12.51)),j)
            self.assertTrue(self.hit(at(4.,10.1),at(7.,10.1)),j)
            for r in (0.,.71,3.,4.7):
                self.assertTrue(self.hit(at(r,11.3),at(r,21.5)),(j,r))

    def test_two_rows_of_stone_tables_one_vacant_by_the_door(self):
        carving=self.street['MT_statuary']-self.centre
        marble=self.street['MT_marble']-self.centre
        pillows=marble[(marble[:,:,1].min(axis=1)>1.046)&(marble[:,:,1].max(axis=1)<1.25)]
        centres=carving.mean(axis=1)
        empty=[]
        for sign in (-1,1):
            x=sign*3.93
            for z in (-4.33,-2.421,-.406,1.62,4.105):
                for dx in (-1.17,0,1.17):
                    self.assertTrue(self.hit((x+dx,.935,z),(x+dx,1.055,z)))
                here=(abs(centres[:,0]-x)<1.17)&(abs(centres[:,2]-z)<.57)&(centres[:,1]>1.01)&(centres[:,1]<1.52)
                if not here.any():
                    empty.append((sign,z))
                    self.assertFalse(self.hit((x,1.06,z),(x,1.71,z)))
                    continue
                body=carving[here].reshape(-1,3)
                self.assertGreater(np.ptp(body[:,0]),1.94)
                self.assertGreater(np.ptp(body[:,2]),.57)
                self.assertAlmostEqual(body[:,1].min(),1.04,delta=.035)
                # The face is over the headrest, the hands meet on the chest.
                for dx in (.79,.26):
                    self.assertTrue(self.hit((x+sign*dx,1.31,z),(x+sign*dx,1.59,z)))
                self.assertTrue(self.hit((x+sign*.86,1.06,z),(x+sign*.86,1.21,z)))
                # Check both heels, not just the low folds at the hem.
                length=(body[:,0]-x)*-sign
                for side in (-1,1):
                    across=(body[:,2]-z)*side
                    heel=body[(length>.934)&(across>.05)&(across<.155)]
                    self.assertLessEqual(heel[:,1].min(),1.042)
                    self.assertGreater(heel[:,1].max(),1.285)
                nape=body[(length<-.756)&(length>-.892)&(abs(body[:,2]-z)<.064)]
                contact=nape[nape[:,1].argmin()]
                self.assertTrue(blocked(pillows,contact,contact+[0,.08,0]),(sign,z))
        self.assertEqual(empty,[(1,-4.33)])

    def test_the_shoulder_walls_reach_the_fine_ground_at_both_ends(self):
        terrain=next(iter(pieces(ROOT/'assets/source/exports/landscape-near.glb')))
        rock=terrain[(terrain[:,:,0].min(axis=1)<-419)&(terrain[:,:,0].max(axis=1)>-501)
                     &(abs(terrain[:,:,2]).min(axis=1)<42.)]
        edges=[]
        for side in (-1,1):
            trim=self.street['MT_trim'].reshape(-1,3)
            cap=trim[(abs(trim[:,1]-(hill.STREET_Y+2.97))<.006)&(abs(trim[:,2]-side*29.35)<.82)]
            self.assertGreater(len(cap),0)
            x=float(cap[:,0].min())
            edges.append(x)
            for z in np.linspace(28.7,30.,8)*side:
                self.assertTrue(blocked(rock,(x,hill.STREET_Y+3,z),(x,300,z)),(x,z))
        self.assertNotEqual(*edges)

    def test_each_descent_bend_has_a_carving_between_two_supported_columns(self):
        pts=hill.lane_points()
        bends=list(hill.descent_sites())
        self.assertEqual(len(bends),4)
        centres=self.street['MT_statuary'].mean(axis=1)
        for j,side in bends:
            for k in (-5,0,5):
                x,y,z=hill.lane_at_side(pts[j+k],side*(3.723 if k else 3.94))
                near=centres[(abs(centres[:,0]-x)<.84)&(abs(centres[:,2]-z)<.84)]
                self.assertGreater(len(near),500)
                self.assertGreater(near[:,1].max()-y,7 if k else 4)
                seat=self.street['MT_stone']
                seat=seat[(seat[:,:,0].min(axis=1)<x)&(seat[:,:,0].max(axis=1)>x)]
                self.assertTrue(blocked(seat,(x,y+.83,z),(x,y+2.06,z)),(j,k))

    def test_lamps_clear_their_stone_seats_and_shine_inward(self):
        centres=self.street['MT_lamp'].mean(axis=1)
        for k,p in enumerate(hill.lane_points()[8:-6:17]):
            side=1 if k%2 else -1
            aim=hill.lane_at_side(p,side*2.016,2.745)
            lamp=centres[np.linalg.norm(centres-aim,axis=1)<.34]
            np.testing.assert_allclose(lamp.mean(axis=0),aim,atol=.04)
            # A ray from the inner face of the glass to the road must
            # clear both the seat and the top rail of the balustrade.
            end=hill.lane_at_side(p,0,.142)
            for material in ('stone','trim','statuary'):
                tri=self.street['MT_'+material]
                tri=tri[(abs(tri[:,:,0]-p[0]).min(axis=1)<6)]
                self.assertFalse(blocked(tri,aim,end),(k,material))

    def test_street_paving_reaches_each_doorstep(self):
        stone=np.concatenate([self.street['MT_'+mat] for mat in ('paving','trim','marble')])
        for x,z,w,d,_,yaw in hill.tomb_footprints():
            ground=stone[(stone[:,:,0].min(axis=1)<x+3)&(stone[:,:,0].max(axis=1)>x-3)]
            for offset in (-1.5,0,1.5):
                u=x+offset
                for v in np.linspace(hill.street_z(u),z+cos(yaw)*(d/2+.116),31):
                    self.assertTrue(blocked(ground,(u,hill.STREET_Y+1.26,v),
                                            (u,hill.STREET_Y-.047,v)),(u,v))


if __name__=='__main__':
    unittest.main()
