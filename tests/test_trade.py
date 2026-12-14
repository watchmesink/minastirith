"""Check small working objects in their actual units and plot coordinates."""
from collections import Counter
from math import atan2,cos,hypot,pi,sin
from pathlib import Path
import sys
import unittest

import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch,house_layout,transform,stable_site,market_layout
from circles import outer_back,MARKET,HEIGHTS,street_radius,kerb_segments,street_width,outer_streets
import cooperage
from dwellings import FOOTING,RETURN,TURN
import wards


class Trade(unittest.TestCase):
    def test_working_clearance_below_all_46_landings(self):
        uses=Counter()
        for p in house_layout():
            if not p.get('stairs'):continue
            s=p['kit'][3]
            uses['empty' if s%4==1 else 'cask' if s%3==1 else 'case']+=1
            for detail in (True,False):
                b=Batch()
                cooperage.below_stair(b,RETURN-.049,1.554,s,detail,FOOTING)
                if s%4==1:
                    self.assertFalse(b.v)
                    continue
                x,y,z=np.array(b.v).T
                self.assertAlmostEqual(min(y),FOOTING)
                self.assertLess(max(y),1.86)
                self.assertGreater(min(x),TURN+.061)
                self.assertLess(max(x),RETURN+.391)
                self.assertLess(max(z),2.13-.149)
                self.assertGreater(min(z),.31+.149)
        self.assertEqual(uses,dict(cask=18,case=16,empty=12))

    def test_sills_and_extensions_meet_the_terrace(self):
        from city import house_kit
        for p in house_layout():
            w,d,*_=p['kit']
            mesh=house_kit(tuple(p['kit']),False,tuple(p.get('wing',{}).items()),p.get('stairs',False))
            x,y,z=np.array(mesh.v).T
            base=y<-.081
            for a in (-1,1):
                for c in (-1,1):
                    self.assertTrue(np.any(base&(a*x>=w*.5)&(c*z>=d*.5)))
            if 'wing' in p:
                self.assertGreaterEqual(z[base].max(),d*.5+p['wing']['depth'])
            if p.get('stairs'):self.assertGreater(z[base].max(),d*.5+2.32)

    def test_kerbs_do_not_cross_the_actual_door_routes(self):
        # Intersect the first segment of every lot approach with the curved
        # edge, regardless of the local direction or setback of its street.
        rows={}
        for k in range(5):
            for lane,width in [(street_radius(k),street_width(k)),*outer_streets(k)]:
                for edge in (lane-width/2+.3,lane+width/2-.3):
                    rows[(k,edge)]=list(kerb_segments(k,edge,-2.28,2.28))
        count=0
        for i,name,p,q,*_ in wards.routes():
            for (k,edge),ranges in rows.items():
                if abs(HEIGHTS[k]-p[1])>.001:continue
                dx,dz=q[0]-p[0],q[2]-p[2]
                a=dx*dx+dz*dz
                b=p[0]*dx+p[2]*dz
                c=p[0]**2+p[2]**2-edge**2
                if a<.01 or b*b<a*c:continue
                for t in [(-b+(b*b-a*c)**.5)/a,(-b-(b*b-a*c)**.5)/a]:
                    if not 0<=t<=1:continue
                    angle=atan2(p[2]+t*dz,p[0]+t*dx)
                    for u,v in ranges:
                        self.assertFalse(u-.245/edge<angle<v+.245/edge,(i,name,edge,angle,u,v))
                    count+=1
        self.assertGreater(count,523)

    def test_grain_follows_the_timbers_under_rotations_and_slopes(self):
        from carpentry import board_uv
        for yaw in [0,.71,pi/2,2.547]:
            for rise in (0,.27,1.973):
                pts=[transform(p,(135,14,-21),yaw) for p in
                     [(0.,0.,.1),(1.63,rise,.1),(1.63,rise,.287),(0.,0.,.287)]]
                for order in [pts,pts[::-1],pts[1:]+pts[:1]]:
                    uv=np.array(board_uv(order))
                    self.assertAlmostEqual(np.ptp(uv[:,0]),.187*.819)
                    self.assertAlmostEqual(np.ptp(uv[:,1]),hypot(1.63,rise)*.784)
                    batch=Batch()
                    batch.face(order,'wood')
                    self.assertTrue(np.allclose(batch.uv,uv))
                    batch=Batch()
                    explicit=[(0,0),(.1,0),(.1,1),(0,1)]
                    batch.face(order,'wood',uv=explicit)
                    self.assertEqual(explicit,batch.uv)

    def test_all_four_tyres_reach_the_ground_at_both_scales(self):
        for detail in [False,True]:
            x,y,z=np.array(cooperage.wain(Batch,detail).v).T
            self.assertAlmostEqual(min(y),0.)
            footprint=set(zip(np.round(x[y<1e-5],3),np.round(z[y<1e-5],3)))
            self.assertEqual({(int(np.sign(u)),float(v)) for u,v in footprint},
                             {(s,k) for s in (-1,1) for k in (-1.065,1.065)})
            self.assertTrue(all(abs(abs(u)-1.16)<.07 for u,v in footprint))
            parked=[transform(u,(12.94,.1,-4.36),-pi/2) for u in zip(x,y,z)]
            x,y,z=np.array(parked).T
            self.assertGreater(z.min(),-6+.1)
            self.assertLess(z.max(),-2.5-.16)
            self.assertGreater(x.min(),9.5)
            self.assertLess(x.max(),15)

    def test_mouth_of_well_is_open_and_both_water_datums_match(self):
        for detail in [False,True]:
            b=cooperage.well(Batch,detail)
            faces=np.array([np.array([b.v[j] for j in f]) for f,m in zip(b.f,b.m) if m=='water'])
            self.assertGreaterEqual(len(faces),14)
            self.assertAlmostEqual(HEIGHTS[2]-.016+faces[:,:,1].mean(),71.97)
            self.assertAlmostEqual(np.ptp(faces[:,:,1]),0.)
            for f,m in zip(b.f,b.m):
                p=np.array([b.v[j] for j in f])
                if m in ('stone','trim'):
                    self.assertGreater(np.hypot(p[:,0],p[:,2]).min(),.86)
        b=cooperage.trough(Batch)
        heights=[b.v[j][1] for f,m in zip(b.f,b.m) if m=='water' for j in f]
        self.assertAlmostEqual(stable_site()['position'][1]+min(heights),.766)

    def test_shaft_and_loaded_wagon_fit_between_stalls_and_the_market_walk(self):
        radius=outer_back(2)-5.
        first=market_layout()[0]
        # Wheel track lies between the two market entrances. No vertices
        # may enter the first crate even where the shafts pass that load.
        origin=transform((-3.3,-.016,.5),first['position'],first['yaw'])
        yaw=-first['yaw']-.4
        for a,kit in ((MARKET[1]+.012,cooperage.wain),(MARKET[2]-.02,cooperage.well)):
            pos=(radius*cos(a),HEIGHTS[2]-.016,radius*sin(a))
            mesh=kit(Batch)
            for v in mesh.v:
                x,y,z=transform(v,pos,pi/2-a)
                self.assertGreater(hypot(x,z),street_radius(2)+3.82)
                self.assertLess(hypot(x,z),outer_back(2))
                u,h,w=transform((x-origin[0],y-origin[1],z-origin[2]),(0,0,0),yaw)
                self.assertGreater(max(abs(u),abs(w)),.54)


if __name__=="__main__":
    unittest.main()
