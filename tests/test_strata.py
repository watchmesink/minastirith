"""Rocks above the inhabited hill, measured in the exported meshes."""
from pathlib import Path
import sys
import unittest

import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/'assets/source'),str(ROOT/'scripts')]
import mindolluin
import frost
from spatial import pieces


class Strata(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.surface,cls.ledges=pieces(ROOT/'assets/source/exports/landscape-near.glb')

    def test_an_exposed_corner_shrinks_the_entire_plate(self):
        from strata import seat
        anchor=np.zeros(3)
        heel=np.array((0.,-1.,0.))
        rim=np.array([(-3.,-1.,-1.),(3.,-1.,-1.),(3.,-1.,1.),(-3.,-1.,1.)])
        self.assertEqual(seat(anchor,heel,rim,lambda x,z:0.),1.)
        # A steep cut starts after the first metre. The heel is still
        # buried, but the old full-length plate would span open air.
        def ravine(x,z):return min(0.,2.-2.*x)
        scale=seat(anchor,heel,rim,ravine)
        self.assertTrue(.1<scale<1.)
        self.assertTrue(all(y<ravine(x,z) for x,y,z in rim*scale))

    def test_no_cracks_in_the_rock_plates(self):
        pts=self.ledges
        self.assertGreater(len(pts),100000)
        area=np.linalg.norm(np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0]),axis=1)
        self.assertGreater(area.min(),1.e-4)
        # Every oriented edge, including a diagonal of a split face,
        # occurs once in the opposite direction at the same coordinates.
        keys=np.ascontiguousarray(pts).view(np.dtype('V12'))
        _,vertex=np.unique(keys,return_inverse=True)
        vertex=vertex.astype(np.uint64).reshape((-1,3))
        after=np.roll(vertex,-1,axis=1)
        direct=((vertex<<32)|after).ravel()
        inverse=((after<<32)|vertex).ravel()
        np.testing.assert_array_equal(np.sort(direct),np.sort(inverse))

    def test_the_finer_ground_and_rock_cuts_are_closed_at_their_boundaries(self):
        # Include the transition back to the ordinary 8 m survey. Reject
        # a single hanging node, even when three points look collinear.
        for mesh in (self.surface,self.ledges):
            d=np.linalg.norm(mesh-frost.BROW,axis=-1)
            flank=np.linalg.norm(frost.course(*(mesh-frost.SPUR).transpose(2,0,1)),axis=0)
            zone=np.minimum(d-frost.REACH,flank-frost.WIDTH)<14.
            selected=zone.any(axis=1)
            pts=mesh[selected]
            lengths=np.linalg.norm(pts-np.roll(pts,1,axis=1),axis=-1)
            self.assertLess(np.median(lengths[d[selected]<14]),.39)
            self.assertLess(np.percentile(lengths[flank[selected]<43],99),3.2)
            self.assertLess(np.max(lengths[flank[selected]<75]),7.25)
            keys=np.ascontiguousarray(pts).view(np.dtype('V12'))
            _,i=np.unique(keys,return_inverse=True)
            a=i.astype(np.uint64).reshape((-1,3))
            b=np.roll(a,-1,axis=1)
            interior=zone[selected]|np.roll(zone[selected],-1,axis=1)
            direct=((a<<32)|b)[interior]
            inverse=((b<<32)|a)[interior]
            np.testing.assert_array_equal(np.sort(direct),np.sort(inverse))

    def test_rocks_are_solid_and_leave_the_climb_free(self):
        shapes=pieces(ROOT/'assets/source/exports/collision.glb')
        self.assertTrue(any(np.array_equal(t,self.ledges) for t in shapes if t.shape==self.ledges.shape))
        x,y,z=self.ledges.min(axis=1).T
        east,_,south=self.ledges.max(axis=1).T
        # A second family reaches the sides of the shoulder. Beyond the
        # headwall it must stay below every paved terrace and clear of
        # both the outer yards and the descent from Fen Hollen.
        shoulder=east>=-455.
        self.assertGreater(shoulder.sum(),3000)
        self.assertLess(east.max(),-240.)
        self.assertLess(np.abs(self.ledges[shoulder,:,2]).max(),170.)
        self.assertLess(self.ledges[east>-427.,:,1].max(),147.)
        self.assertLess(np.abs(self.ledges[east>-329.,:,2]).max(),75.)
        self.assertGreater(y.min(),25.)
        ascent=np.array([*mindolluin.ASCENT,mindolluin.SEEDLING])
        x0,z0=ascent.min(axis=0)-31
        x1,z1=ascent.max(axis=0)+31
        self.assertFalse(np.any((x<x1)&(east>x0)&(z<z1)&(south>z0)))
