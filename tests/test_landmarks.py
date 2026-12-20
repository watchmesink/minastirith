"""Regression tests for the pre-siege landmarks, in metres."""
import math
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, GATES, HEIGHTS, RADII, circles, citadel, facade, great_gate, house_layout
from city import lodgings, roof, tower_and_court, white_tree
from mesh import face_normals


class Landmarks(unittest.TestCase):
    def test_white_tower_windows_share_one_light_per_chamber(self):
        from architecture import white_tower
        from city import transform
        b=Batch()
        white_tower(b,transform)
        storeys={}
        for face,material,tint in zip(b.f,b.m,b.colors):
            if material!='glass':continue
            sill=b.v[face[0]][1]
            lit=b.uv[face[0]][1]>.5
            self.assertTrue(all((b.uv[i][1]>.5)==lit for i in face))
            storeys.setdefault(sill,[]).append((lit,tint[3]))
        self.assertEqual(len(storeys),4)
        for panes in storeys.values():
            self.assertEqual(len(panes),8)
            self.assertEqual(len(set(panes)),1)
            lit,light=panes[0]
            self.assertLess(light,1)
            self.assertEqual(lit,light>0)
        self.assertEqual({panes[0][0] for panes in storeys.values()},{False,True})

    def test_anor_stone_rests_in_the_hollow_of_a_marble_table(self):
        from architecture import white_tower
        from city import transform
        from summit import PLAN as chamber
        from palace import TOWER
        b=Batch()
        white_tower(b,transform)
        centre=np.array(chamber['centre'])
        self.assertEqual(tuple(centre[[0,2]]),TOWER)
        def vertices(name):
            return np.array([b.v[k] for f,m in zip(b.f,b.m) if m==name for k in f])
        stone=vertices('anor')
        self.assertGreater(len(stone),3000)
        np.testing.assert_allclose(np.linalg.norm(stone-centre,axis=1),chamber['radius'],atol=1e-6)
        marble=vertices('black_marble')
        near=marble[np.linalg.norm(marble[:,[0,2]]-centre[[0,2]],axis=1)<.58]
        self.assertAlmostEqual(near[:,1].max(),chamber['floor']+chamber['top'])
        self.assertGreater(near[:,1].max(),stone[:,1].min())
        self.assertGreater(vertices('pearl')[:,1].min(),stone[:,1].max())
        d=np.linalg.norm(near-centre,axis=1)-chamber['radius']
        self.assertTrue(0<=np.min(d)<.002)
        self.assertLess(np.ptp(d[d<.002]),.0001)

    def test_fanlight_uv_uses_the_sill_diameter_at_every_orientation(self):
        from city import transform
        from tracery import leaf
        for radius in (.78,1.23,1.4,2.2):
            for yaw in (math.pi/2,-math.pi/2,.834,math.pi):
                b=Batch()
                leaf(b,transform,(-61.6,213.36,.4),yaw,3.6,radius,.42)
                panes=[f for f,m in zip(b.f,b.m) if m=='glass']
                self.assertEqual(len(panes),1)
                a,c,*arc=panes[0]
                self.assertAlmostEqual(math.dist(b.v[a],b.v[c]),radius*2)
                self.assertAlmostEqual(b.uv[a][0],0.)
                self.assertAlmostEqual(b.uv[c][0],1.)
                self.assertAlmostEqual(max(b.uv[i][1] for i in arc),.45)
                for i in arc:
                    u,v=b.uv[i]
                    self.assertAlmostEqual(math.hypot(u*2-1,v/.45),1)

    def test_upper_gate_has_one_span_and_two_fitted_leaves_clear_of_the_vault(self):
        from city import citadel_kit
        b=Batch()
        citadel.gate_leaves(b)
        hinge=citadel.GATEHOUSE_X[0]-.55
        r=citadel.HALF-.083
        # Upper edges of the twenty-two planks of each door. Swing them
        # back through 90 degrees to measure them against the arched opening.
        for side in (-1,1):
            points=set()
            for f,m in zip(b.f,b.m):
                if m!='wood':continue
                for i in f:
                    x,y,z=b.v[i]
                    if z*side<=0 or y<citadel.GATE_SPRING:continue
                    self.assertLess(x,citadel.GATEHOUSE_X[0])
                    self.assertAlmostEqual(math.hypot(r-hinge+x,y-citadel.GATE_SPRING),r)
                    points.add(x)
            self.assertEqual(len(points),23)
        g=citadel.gatehouse(citadel_kit())
        self.assertIn('marble',g.m)
        self.assertNotIn('banner',g.m)
        self.assertIn('white_banner',g.m)
        self.assertGreater(min(y for (x,y,z) in g.v if abs(z)<4.35),citadel.GATE_SPRING+2.25)

    def test_each_bed_and_basin_fits_its_curtained_recess(self):
        from chambers import FLOOR,REVEAL,BED_OFFSET
        from linen import bed,basin
        for side,wall in ((-1,-10.035),(1,3.86)):
            inside=-2.7+side*(REVEAL+.34)
            x=-2.7+side*(REVEAL+BED_OFFSET)
            frame=Batch()
            stand=Batch()
            bed(frame,x,FLOOR,-2.413,side)
            basin(stand,x,FLOOR,-.736,side)
            for u,y,z in frame.v+stand.v:
                self.assertGreater(side*(wall-u),.02)
                self.assertGreater(side*(u-inside),.02)
                self.assertGreaterEqual(y,FLOOR)
            self.assertGreater(min(z for _,_,z in stand.v)-max(z for _,_,z in frame.v),.22)

    def test_round_reveals_follow_the_glass_in_the_royal_precinct(self):
        for span,height in ((1.1,1.8),(1.84,3.8),(3.6,8)):
            b=Batch()
            r=span*.5
            facade(b,8.,height+3,(0,0,0),0,[(-r,r,1,height+1,'glow')],arched=True)
            panes=[f for f,m in zip(b.f,b.m) if m=='glass']
            self.assertEqual(len(panes),1)
            pane=panes[0]
            self.assertEqual(len(pane),15)
            for k in pane[2:]:
                x,y,z=b.v[k]
                self.assertAlmostEqual(math.hypot(x,y-(height+1-r)),r)
                self.assertGreaterEqual(b.uv[k][1],.55)
                self.assertLess(z,-.34)
            # A stone reveal joins each consecutive pair on the arch to
            # the front of the wall. No square corner is left behind it.
            backs={tuple(sorted([b.v[k] for k in f if b.v[k][2]<-.34]))
                   for f,m in zip(b.f,b.m) if m=='trim' and len(f)==4}
            for i,j in zip(pane[2:],pane[3:]):
                self.assertIn(tuple(sorted((b.v[i],b.v[j]))),backs)

    def test_outer_surface_has_no_gap_at_either_gate_tower(self):
        for i, (radius, gate) in enumerate(zip(RADII[:6], GATES)):
            angles = circles.wall_angles(i)
            self.assertTrue(all(b>a for a,b in zip(angles,angles[1:])))
            # Inspect the ends of the retained spans, using the same angular
            # exclusion as build_walls. Tower edges are in the local gate plane.
            edges = [t for a,b in zip(angles,angles[1:])
                     if abs((a+b)/2-gate) >= circles.gate_half(i) for t in (a,b)]
            for sign in (-1,1):
                t = min(sign*(t-gate) for t in edges if sign*(t-gate)>0)
                reach = radius*math.sin(t)
                self.assertGreater(reach, 7.45 if not i else 3.2)
                self.assertLess(reach, 18.95 if not i else 11.6)
        g = great_gate()
        self.assertIn('wall_dark',g.m)
        # Roof stores, spear shafts and hatches sit above the iron gate.
        # No timber may extend into the portal, doors or fighting gallery.
        timber=[g.v[k][1] for f,m in zip(g.f,g.m) if m=='wood' for k in f]
        self.assertGreater(min(timber),29.75)
        for side in (-1,1):
            metal = [g.v[k] for f,m in zip(g.f,g.m) if m=='metal' for k in f
                     if g.v[k][0]<RADII[0]-8 and abs(g.v[k][2]-7.42*side)<.6]
            self.assertGreater(max(y for x,y,z in metal),16.7)
            self.assertGreater(min(abs(z) for x,y,z in metal),7)

    def test_both_great_gate_standards_clear_the_carved_heads(self):
        gate=great_gate()
        for side in (1,-1):
            def points(mat):
                return np.asarray([gate.v[i] for f,m in zip(gate.f,gate.m) if m==mat
                                   for i in f if side*gate.v[i][2]>0])
            cloth=points('white_banner')
            heads=points('statuary')
            # Allow for the full dynamic deflection and the trailing hem.
            self.assertGreater(cloth[:,1].min()-.12,heads[:,1].max()+1.)
            self.assertGreater(np.ptp(cloth[:,0]),4.)
            self.assertLess(np.ptp(cloth[:,2]),2.)
            self.assertGreater(cloth[cloth[:,0].argmax(),2],cloth[cloth[:,0].argmin(),2])

    def test_forecourt_edge_stones_terminate_inside_the_upper_paving(self):
        from collections import Counter
        from threshold import verge_stone
        for is_tall in [True,False]:
            b=Batch()
            verge_stone(b,RADII[0]+(52.54 if is_tall else 51.2),25.54,is_tall)
            data=np.array(b.v)
            self.assertLess(data[:,0].max(),RADII[0]+53)
            self.assertLess(data[:,2].max(),26)
            self.assertLess(data[:,1].min(),.035)
            self.assertGreater(data[:,1].max(),.77)
            # Even the undercuts and the inset collar share edges.
            links=Counter()
            for face in b.f:
                for a,c in zip(face,face[1:]+face[:1]):
                    links[b.v[a],b.v[c]]+=1
            self.assertTrue(all(k==1 and links[c,a]==1 for (a,c),k in links.items()))

    def test_gate_court_reaches_the_graded_road(self):
        gate=great_gate()
        deck=[tuple(round(v,4) for v in gate.v[i]) for f,m in zip(gate.f,gate.m) if m=='paving' for i in f]
        self.assertIn((RADII[0]+53,.035,26),deck)
        self.assertIn((RADII[0]+53,.035,-26),deck)
        for sign in (-1,1):
            edge=[gate.v[i][0] for f,m in zip(gate.f,gate.m) if m=='metal' for i in f
                  if abs(gate.v[i][2]-sign*7.42)<.45]
            self.assertGreaterEqual(min(edge),RADII[0]-16)
            self.assertLessEqual(max(edge),RADII[0]-7.6)

    def test_masonry_uv_continuity_at_projection_switch(self):
        b=Batch()
        for a,c in ((.74,math.pi/4),(math.pi/4,.83)):
            circles.arc_box(b,154,158,a,c,42,45,'stone',faces='o')
        for idx in (2,3):
            self.assertEqual(b.v[idx],b.v[7-idx])
            self.assertEqual(b.uv[idx],b.uv[7-idx])

    def test_precincts_clear_other_houses_and_both_ring_roads(self):
        for level,model in ((0,lodgings.guesthouse),(5,lodgings.messengers)):
            b=model(Batch,facade,roof)
            pts=np.asarray(b.v)
            radii=np.hypot(pts[:,0],pts[:,2])
            if not level:
                self.assertGreater(min(radii),circles.row_front(0,'mid_in'))
                self.assertLess(max(radii),circles.row_front(0,'mid_out'))
            else:
                self.assertGreater(min(radii),RADII[6])
                self.assertLess(max(radii),circles.street_radius(5)-5)
            for house in house_layout():
                if house['level']!=level:continue
                dx,_,dz=(pts-np.asarray(house['position'])).T
                w,d,*_=house['kit']
                c,s=math.cos(house['yaw']),math.sin(house['yaw'])
                gap=np.maximum(abs(c*dx-s*dz)-w/2,abs(s*dx+c*dz)-d/2)
                self.assertGreater(min(gap),.45)

    def test_white_court_and_fountain_are_open_to_the_sky(self):
        b=tower_and_court()
        y=HEIGHTS[6]
        fans=water=0
        for f,mat in zip(b.f,b.m):
            pts=np.asarray([b.v[k] for k in f])
            if mat=='paving' and np.allclose(pts[:,1],y+.25):
                self.assertGreater(np.cross(pts[1]-pts[0],pts[2]-pts[0])[1],0)
                fans+=1
            r=np.hypot(pts[:,0]-42,pts[:,2])
            if max(r)<1.6 and min(pts[:,1])>y+2.35:
                if mat=='water' and np.allclose(pts[:,1],y+2.44):
                    water+=1
                if mat in ('stone','trim') and min(pts[:,1])>y+2.44:
                    self.assertFalse(max(r)>1.2 and len(f)>4,'Stone cap blocks upper basin')
        self.assertEqual(fans,192+4)  # Include the four corners of the stair opening.
        self.assertEqual(water,32)
        tree=white_tree()
        self.assertTrue(any(math.hypot(x-42,z)<2.6 and y+3<yy<y+4 for x,yy,z in tree.v))

    def test_bark_follows_every_branch_and_drips_still_hit_water(self):
        b=white_tree()
        for f in b.f:
            if len(f)!=4:continue
            a,c,d,e=[b.uv[j] for j in f]
            self.assertTrue(a[0]==e[0]<c[0]==d[0])
            self.assertTrue(a[1]==c[1]<e[1]==d[1])
        ends=np.asarray([np.mean([b.v[k] for k in f],axis=0) for f in b.f if len(f)>4])
        for x,z,h in [(41.20,1.38,2.36),(41.66,-1.74,2.29)]:
            self.assertLess(np.min(np.linalg.norm(ends-(x,213.98+h,z),axis=1)),.0002)
            self.assertLess(math.hypot(x-42,z),2.7)

    def test_small_branch_normals_match_double_precision(self):
        b=white_tree()
        p=np.asarray(b.v,dtype=np.float32)[np.asarray([f for f in b.f if len(f)==4])]
        # A non-local float32 cross-product used to be off by more than
        # fifteen degrees on thousands of these faces.
        reference=face_normals(p.astype(np.float64))
        self.assertGreater(np.min((reference*face_normals(p)).sum(axis=1)),.9999)

    def test_crowned_keystone_and_stars_face_east(self):
        b=Batch()
        citadel.crowned_head(b,citadel.GATEHOUSE_X[1]+.92)
        self.assertGreater(min(y for x,y,z in b.v),citadel.GATE_SPRING+citadel.HALF)
        s=Batch()
        citadel._star(s,(0,0,0),(1,0),1)
        for f in s.f:
            a,b,c=(np.array(s.v[i]) for i in f)
            self.assertGreater(np.cross(b-a,c-a)[0],0)
