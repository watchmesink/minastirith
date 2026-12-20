"""Water and fracture relief behind Minas Tirith."""
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import erosion
from mindolluin import old_way, HALLOW
from hill import ENCLOSURE_WEST
from weathering import catchment, bell, rockfall, hollows, scree, NORTH, SOUTH, EAST, WEST


class MountainDrainage(unittest.TestCase):
    def test_scree_is_local_to_the_foot_of_the_exposed_face(self):
        x=np.arange(100)
        bed=np.tile(np.maximum(0,(37-x)*7.),(31,1))
        cover=scree(bed,4.)
        self.assertGreater(cover[:,37].min(),.82)
        self.assertLess(cover[:,:33].max(),.01)
        self.assertLess(cover[:,48:].max(),.01)
        self.assertTrue(np.all(cover[:,38:43]>cover[:,39:44]))
        self.assertFalse(scree(np.full_like(bed,120.),4.).any())
        np.testing.assert_allclose(scree(bed.T,4.),cover.T,atol=1.e-7)

    def test_loose_stone_comes_to_rest_on_the_floor_of_the_glen(self):
        bed=np.tile(np.array([23.,16.,7.,1.,0.,0.,0.,1.,9.,18.]),(15,1))
        debris=np.zeros_like(bed)
        debris[7,0]=16.
        cover=rockfall(bed,debris,1.5,2.)
        self.assertAlmostEqual(cover.sum(),debris.sum(),places=10)
        self.assertGreaterEqual(cover.min(),0.)
        self.assertGreater(cover[:,3:7].sum(),15.)
        self.assertGreater(np.count_nonzero(cover[:,4]),1)
        self.assertFalse(cover[:,-1].any())
        np.testing.assert_allclose(cover,cover[::-1],atol=1.e-12)
        np.testing.assert_allclose(rockfall(bed*0,debris*.02,1.5,2.),debris*.02)

    def test_cirques_are_open_downslope_and_separated_by_rock_ribs(self):
        u=np.array([-1.,-.5,0.,.5,1.])
        a=-.57
        x,z=-1654.+425.*np.cos(a)*u,-704.+425.*np.sin(a)*u
        relief=hollows(x,z,u*0.)
        self.assertLess(relief[0],1.)
        self.assertGreater(relief[2],100.)
        self.assertGreater(relief[1],relief[3])
        self.assertLess(relief[4],24.)

    def test_runoff_terminates_in_each_basin_including_flat_troughs(self):
        # The steepest descent is measured in metres even on a
        # rectangular cell. No point wraps round to the opposite side.
        a=np.array([[7.,6.,5.,4.,5.,6.,7.,6.,5.]]*6)
        rain,slope=catchment(a,2.,5.)
        np.testing.assert_array_equal(rain[0],[1.,2.,3.,7.,3.,2.,1.,1.,2.])
        self.assertEqual(rain[slope==0.].sum(),a.size)
        np.testing.assert_array_equal(slope[0],[.5,.5,.5,0.,.5,.5,.5,.5,0.])
        # A nearby lower ledge receives the flow in preference to a
        # deeper depression much farther away.
        rain,_=catchment(np.array([[6.,4.],[1.,6.]]),1.,12.)
        self.assertEqual(rain[0,1],2.)
        a[0]=58.
        np.testing.assert_array_equal(bell(a,1)[-1],bell(a,1)[-2])

    def test_slope_changes_leave_the_way_and_the_western_abutment_intact(self):
        adjust=erosion()
        for x,z in old_way():
            self.assertEqual(adjust(x,z),0.)
        x,_,z=HALLOW
        for a in range(-48,49,6):
            for c in range(-21,22,6):
                self.assertEqual(adjust(x+a,z+c),0.)
        # Match the 150 m section measured in test_geometry. Farther
        # west, the upper slope and saddle can erode freely.
        for x in np.linspace(ENCLOSURE_WEST-150.,ENCLOSURE_WEST,151):
            self.assertEqual(adjust(x,0.),0.)
        for x in [WEST,EAST]:
            for z in range(-1700,1700,5):
                self.assertEqual(adjust(x,z),0.)
        for z in [NORTH,SOUTH]:
            for x in range(-2600,0,5):
                self.assertEqual(adjust(x,z),0.)

    def test_couloirs_and_beds_on_both_flanks_are_part_of_the_survey(self):
        adjust=erosion()
        for xx,zz in [(-1040,737),(-1450,-724)]:
            samples=np.array([adjust(xx+x,zz+z) for x in range(-171,174,7)
                              for z in range(-171,174,7)])
            self.assertLess(samples.min(),-34.)
            self.assertGreater(samples.max(),16.)
            self.assertLess(np.abs(samples).max(),96.)
            self.assertTrue(np.all(np.isfinite(samples)))
