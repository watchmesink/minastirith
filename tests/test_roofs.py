"""Look at all exported house sections, including the smallest corner plots."""
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, house_layout, circles
import roofs


class Roofs(unittest.TestCase):
    def test_dormer_overhangs_have_solid_returns_visible_from_below(self):
        from collections import Counter
        for detailed in (False,True):
            b=Batch()
            roofs._dormer(b,0,2.7,1.3,1.644,1.085,2.1,'roof',detailed)
            # Two slopes and their soffits enclose the eaves and verge.
            # Check reversed edge pairs to catch absent and flipped faces.
            sides=Counter()
            for f,mat in zip(b.f,b.m):
                if mat not in ('roof','wood','metal'):continue
                if mat=='metal' and len(f)!=4:continue
                pts=[b.v[i] for i in f]
                if mat=='metal' and max(abs(x) for x,_,_ in pts)<.10:continue
                for a,c in zip(pts,pts[1:]+pts[:1]):
                    sides[a,c]+=1
            self.assertEqual(len(sides),40)
            self.assertEqual(sides,Counter({(c,a):n for (a,c),n in sides.items()}))

    def test_every_courtyard_roof_fits_below_the_reserved_upper_windows(self):
        from collections import Counter
        from dwellings import wing_form,wing_roof
        forms=Counter()
        for p in house_layout():
            if 'wing' not in p:continue
            w,d,s=p['wing']['width'],p['wing']['depth'],p['kit'][3]
            forms[wing_form(w,d,s)]+=1
            heights=[]
            for detail,solid in [(True,False),(False,False),(False,True)]:
                b=Batch()
                wing_roof(b,w,d,s,detail,solid)
                x,y,z=np.asarray(b.v).T
                self.assertTrue(np.isfinite(y).all())
                self.assertLessEqual(abs(x).max(),w/2+.16)
                self.assertLessEqual(z.max(),d/2+.20)
                self.assertLess(y.max(),1.4)
                self.assertLessEqual(y.min(),0)
                heights.append(y.max())
            self.assertLess(np.ptp(heights),.001)
        self.assertEqual(forms,{'gable':35,'terrace':15,'across':15,'hipped-gable':21,'hip':39})

    def test_high_low_and_flight_use_the_same_section(self):
        checked=set()
        for home in house_layout():
            w,d,f,style,back=home['kit']
            key=tuple(home['kit'])
            if key in checked:continue
            checked.add(key)
            s=circles.roof_section(w,d,f,style)
            for detail,collision in ((False,False),(False,True),(True,False)):
                mesh=Batch()
                roofs.build(mesh,w,d,0,s,detail,collision,back)
                pts=np.asarray(mesh.v)
                self.assertTrue(np.isfinite(pts).all())
                self.assertAlmostEqual(pts[:,1].max(),s.height,delta=.008,msg=str((key,s)))
                # Before the final cap at the joint with the next plot.
                self.assertLessEqual(abs(pts[:,0]).max(),w/2+.188)
                self.assertLessEqual(pts[:,2].max(),d/2+.6)
                self.assertLessEqual(pts[:,1].min(),0)
                if s.stack and detail:
                    pos=circles.flue_mouth(w,d,f,style)
                    self.assertIsNotNone(pos)
                    x,y,z=pos
                    y-=circles.kit_height(f)
                    lips=[ids for ids,mat in zip(mesh.f,mesh.m) if mat=='dark'
                          and all(abs(pts[j,1]-y)<1e-5 for j in ids)]
                    # The emitter sits at the centre of a real chimney mouth.
                    self.assertTrue(any(np.linalg.norm(pts[list(ids)].mean(0)-[x,y,z])<1e-4
                                        for ids in lips))
        self.assertGreater(len(checked),500)

    def test_slate_is_oriented_and_glazing_begins_at_the_sill(self):
        forms=set()
        for home in house_layout():
            w,d,f,style,back=home['kit']
            s=circles.roof_section(w,d,f,style)
            if s.form in forms:continue
            forms.add(s.form)
            b=Batch()
            roofs.build(b,w,d,0,s,True,False,back)
            for ids,mat in zip(b.f,b.m):
                if mat=='glass':
                    self.assertAlmostEqual(b.v[ids[0]][1],min(b.v[i][1] for i in ids))
                    self.assertAlmostEqual(b.v[ids[0]][1],b.v[ids[1]][1])
                    self.assertGreater(b.uv[ids[1]][0],b.uv[ids[0]][0])
                if mat not in ('roof','roof_warm'):continue
                face=np.array([b.v[i] for i in ids])
                if np.ptp(face[:,1])<.5:continue
                normal=np.cross(face[1]-face[0],face[2]-face[0])
                self.assertGreaterEqual(normal[1],-1e-6,msg=s.form)
                if s.form in ('hip','gable','paired','across','hipped-gable'):
                    self.assertGreater(normal[1],0)
                    base=min(b.uv[i][1] for i in ids)
                    self.assertAlmostEqual(base,0)
        self.assertTrue({'hip','paired','across','gable','round','square','lantern','porch',
                         'drum','screen','loggia','loft'}.issubset(forms))


if __name__=='__main__':
    unittest.main()
