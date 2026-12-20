"""Verify the placed stone, including the openings in the exported GLBs."""
import math
from pathlib import Path
import sys
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT/'scripts'), str(ROOT/'assets/source')]

import circles as c
import citadel
import masonry
import oriels
from spatial import pieces
from city import Batch


def local_faces():
    # The same sightlines must survive the curtain mesh as well as the
    # chambers. A later addition to either GLB could block an open arch.
    paths = ROOT/'assets/source/exports'
    tri = np.concatenate([t for name in ('structure.glb','defences.glb','courts.glb') for t in pieces(paths/name)])
    low, high = tri.min(axis=1), tri.max(axis=1)
    def take(level, angle, base):
        x,y,z = c.radial(c.RADII[level],angle,base)
        keep = (low[:,1]<base+6) & (high[:,1]>base-.5)
        for k,pos in ((0,x),(2,z)):
            keep &= (low[:,k]<pos+7) & (high[:,k]>pos-7)
        co,si = math.cos(angle),math.sin(angle)
        return (tri[keep]-[x,y,z])@np.array([[si,0,co],[0,1,0],[-co,0,si]])
    return take


def blocked(tri, origin, end):
    """Two-sided segment/triangle test in the local frame of an opening."""
    delta = np.asarray(end)-origin
    a,b,c = tri.transpose(1,0,2)
    cross = np.cross(delta,c-a)
    def dot(u,v):
        return np.einsum('ij,ij->i',u,v)
    det = dot(b-a,cross)
    inv = np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1.e-9)
    u = dot(origin-a,cross)*inv
    normal = np.cross(origin-a,b-a)
    v = (normal@delta)*inv
    t = dot(c-a,normal)*inv
    return np.any((u>=-1.e-6)&(v>=-1.e-6)&(u+v<=1.000001)&(t>0)&(t<1))


class OrielStudy(unittest.TestCase):
    def test_every_footing_bears_in_the_wall_and_clears_the_roof_and_road(self):
        for i,a,w,d,sill,n,high,style in masonry.wall_houses():
            drop = oriels.bond(i,a,w,sill,high,style)
            cut = oriels.cutback(w,d,n,high,style)
            body = Batch()
            oriels.footing(body,w,d,cut,drop,high,style)
            x,y,z = np.asarray(body.v).T
            r = c.RADII[i]
            radius = np.hypot(x,r+z)
            bottom = np.isclose(y,-drop)
            self.assertLess(float(radius[bottom].min()),r-.2)
            self.assertGreater(float(radius[bottom].max()),r+.2)
            self.assertAlmostEqual(y.min(),-drop)
            self.assertLess(sill-drop,c.HEIGHTS[i]+c.WALL_H[i]-2.)
            self.assertLess(abs(x).max(),w*.5+oriels.EDGE)
            roof = masonry.roof_below(i,a,w/2+oriels.EDGE)
            self.assertGreater(sill-drop-roof,.35)
            for theta, level in zip(a-np.arctan2(x,r+z),y+sill):
                road=c.ramp_surface(i,theta)
                if road is not None:
                    self.assertGreater(level-road,4.5)
            if high:
                walk = c.HEIGHTS[i]+c.WALL_H[i]+c.WALL_WALK
                self.assertLessEqual(sill,walk)
                self.assertGreater(sill+oriels.FLOOR*n-walk,3.4)

    def test_clear_sightlines_through_the_actual_arched_openings(self):
        faces=local_faces()
        count=0
        for i,a,w,d,sill,n,high,style in masonry.wall_houses():
            if not high or style%4:
                continue
            tri = faces(i,a,sill+oriels.FLOOR*(n-1))
            arches = 3 if w>=6.8 else 2
            # A sightline right through both returns and one through
            # every outward arch. Below the sill the same line hits stone.
            for k in range(arches):
                x=(k+.5-arches/2)*(w-.46)/arches
                self.assertFalse(blocked(tri,(x,1.63,d*.54),(x,1.63,d+.73)),(i,a,k))
                self.assertTrue(blocked(tri,(x,.78,d*.54),(x,.78,d+.73)))
            self.assertFalse(blocked(tri,(-w*.5-.4,1.67,d*.5),(w*.5+.4,1.67,d*.5)),(i,a))
            count+=1
        self.assertEqual(count,17)
        for i in range(1,6):
            tri = faces(i,c.postern_angle(i),c.HEIGHTS[i])
            for x in (-1.09,0,1.09):
                self.assertFalse(blocked(tri,(x,1.59,1.46),(x,1.59,-4.88)),(i,x))
            self.assertFalse(blocked(tri,(0,3.38,.732),(0,3.38,-4.97)),i)
            self.assertTrue(blocked(tri,(0,3.719,.732),(0,3.719,-4.97)))
            self.assertTrue(blocked(tri,(1.09,3.29,.732),(1.09,3.29,-4.97)))

        # A separate passage reaches the prow beside the Seventh Gate.
        # Check both reveals, the head of the arch and the flanking wall.
        tri=faces(6,citadel.POSTERN_ANGLE,citadel.COURT_Y)
        for x in (-1.72,0,1.72):
            for h in (.39,1.63,2.67):
                self.assertFalse(blocked(tri,(x,h,-5.15),(x,h,1.25)),(x,h))
        for x,h in ((0,5.48),(-2.4,1.63),(2.4,1.63)):
            self.assertTrue(blocked(tri,(x,h,-5.15),(x,h,1.25)),(x,h))
