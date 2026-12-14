"""Check the narrative constraints against generated, world-space geometry."""
import json
import math
import numpy as np
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
import mindolluin
import rills
import spans
from city import base_height, clear_of_roads, farm_layout, near_rammas
from banks import broken_bridge, harlond_quays
from city import (Batch, HEIGHTS, RADII, citadel_works, coarse_regional_height,
                  east_road, osgiliath_layout, river_centre, surface_height, transform)
from geography import (LEAGUE, BOUNDS, CAUSEWAY, FORT_SITES, HARLOND, NORTH_GATE,
                       OSGILIATH, PORT_GATE, PORT_YAW, SOUTH_GATE, gate_distance, rammas_segments, river_scale, west_shore)
from healing import WARDS
from palace import precinct


class HighField(unittest.TestCase):
    """The old way, the view into the court and the sapling in VI.5."""

    def test_southern_ascent_reaches_the_ledge_without_inverted_or_buried_steps(self):
        route=Batch()
        tight=mindolluin.worn_steps(route,surface_height)
        top=np.asarray(route.v).reshape(-1,20,3)[:,:4]
        centre=top.mean(axis=1)
        self.assertGreater(centre[0,2],1200)
        self.assertLess(centre[0,1],2)
        self.assertLess(math.dist(centre[-1],mindolluin.HALLOW),5)
        edges=np.roll(top,1,axis=1)-top
        normals=np.cross(edges,np.roll(edges,-1,axis=1))
        self.assertGreater(normals[:,:,1].min(),0)
        self.assertLess(np.abs(np.diff(centre[:,1])).max(),.27)
        self.assertGreater(min(y-surface_height(x,z) for x,y,z in centre),.01)
        self.assertGreater(len(tight),0)
        old=len(route.v)
        mindolluin.turns(route,tight,surface_height)
        self.assertGreater(len(route.v),old)

    def test_mountain_clears_sightlines_to_the_tower_and_the_court(self):
        views=json.loads((Path(mindolluin.__file__).parent/'viewpoints.json').read_text())
        shot=next(v for v in views if v['id']=='high-field')
        for pose in [shot,shot['portrait']]:
            x,y,z=pose['position']
            for a,b,c in [(-11,304.8,0),(42,215,0),(36,218,0)]:
                for t in np.linspace(.002,.998,500):
                    self.assertGreater(y+(b-y)*t,surface_height(x+(a-x)*t,z+(c-z)*t))

    def test_the_sapling_is_still_smaller_than_a_yard(self):
        tree=Batch()
        mindolluin.young_tree(tree)
        self.assertEqual(set(tree.m),{'young_leaf','white_bark'})
        self.assertLess(max(y for x,y,z in tree.v),.9144)
        self.assertLess(math.dist(mindolluin.SEEDLING,mindolluin.HALLOW[::2]),30)


class TowerHall(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from palace import gallery
        cls.shell=Batch()
        cls.detail=Batch()
        gallery(cls.shell,transform,cls.detail)

    def test_coloured_pavement_and_metals_follow_the_corrected_v1_text(self):
        shell,fittings=self.shell,self.detail
        for batch in [shell,fittings]:
            self.assertFalse({'wood','banner','cloth','roof'} & set(batch.m))
        paving=[shell.v[i] for f,m in zip(shell.f,shell.m) if m=='hall_floor' for i in f]
        self.assertEqual({round(y,3) for x,y,z in paving},{.07,.91})
        self.assertIn('vault',shell.m)
        self.assertTrue({'black_marble','marble','basalt','gold','jewel'}<=set(fittings.m))
        self.assertAlmostEqual(HEIGHTS[-1]+.8*max(y for x,y,z in paving),214.088)

    def test_open_metal_leaves_fit_the_whole_arch_after_the_hall_is_scaled(self):
        import hall_doors as entry
        from palace import HALL_SCALE
        xscale,yscale,zscale=HALL_SCALE
        def vertices(key):
            return [self.shell.v[i] for f,m in zip(self.shell.f,self.shell.m)
                    if m==key for i in f]
        r=entry.INNER_RADIUS
        for sign in (-1,1):
            # The semi-ellipse in world space is a half-circle in the
            # local XY plane. Project the tagged silver plate back into it.
            rim=set()
            for x,y,z in vertices('silver'):
                if abs(x*sign-r-.105)>1e-6 or y<entry.INNER_SPRING:continue
                dx=r*xscale-(z-entry.INNER_HINGE)*zscale
                clearance=(9.5-y)*yscale
                self.assertGreater(clearance,.14)
                self.assertAlmostEqual(math.hypot(dx/xscale,y-entry.INNER_SPRING),r)
                rim.add(round(dx,6))
            self.assertEqual(len(rim),9)
            self.assertEqual(min(rim),0)
            self.assertAlmostEqual(max(rim),2.608)
        nearest_lamp=min(z for x,y,z in vertices('flame'))
        self.assertGreater(nearest_lamp-(entry.INNER_HINGE+2.608),.43)
        # At shoulder height the leaves bound the walkway. Higher up,
        # the hoods over the four bracket lights project a little further.
        def free_width(height):
            return 2*min(abs(x)*xscale for x,y,z in self.shell.v
                         if 12.1<z<22.5 and 1.<y<entry.SILL+height/yscale)
        self.assertGreater(free_width(2.1),4.6)
        self.assertGreater(free_width(4.),4.23)

    def test_outer_pair_meets_on_the_centreline_and_clears_the_portico(self):
        from palace import HALL_SCALE,portico
        from hall_doors import OUTER_HINGE,OUTER_RADIUS
        b=Batch()
        portico(b)
        for sign in (-1,1):
            oak=[b.v[i] for f,m in zip(b.f,b.m) if m=='wood' for i in f
                 if 2.98<b.v[i][0]*sign<3.86]
            far=max(z for x,y,z in oak)
            span=OUTER_RADIUS*HALL_SCALE[0]
            self.assertAlmostEqual((far-OUTER_HINGE)*HALL_SCALE[2],span,delta=.003)
            column=min(z for x,y,z in b.v if 3.2<x*sign<4.2 and 1.03<y<2.1 and z>25.6)
            self.assertGreater(column-far,.21)
            lintel=min(y for x,y,z in b.v if abs(x)<4.03 and 22.56<z<23.31
                       and 8.67<y<9.3)
            self.assertGreater(lintel-max(y for x,y,z in oak),.06)
            self.assertGreater(min(y for x,y,z in oak),.95)

    def test_each_image_in_the_aisles_stands_on_its_plinth(self):
        b=self.detail
        points=[b.v[i] for f,m in zip(b.f,b.m) if m=='statuary' for i in f]
        self.assertTrue(points)
        for side in [-1,1]:
            for bay in range(5):
                mid=-16.85+6.3*bay
                statue=[y for x,y,z in points if x*side>0 and abs(z-mid)<2]
                self.assertAlmostEqual(min(statue),2.634+2.86*.001)
                self.assertGreater(max(statue),8.25)

    def test_black_chair_throne_and_canopy_are_supported_by_their_landings(self):
        import royal
        from palace import emblem
        class Steps(Batch):
            def __init__(self):
                super().__init__()
                self.treads=[]
            def box(self,center,size,mat,*args,**kw):
                super().box(center,size,mat,*args,**kw)
                x,y,z=center
                w,h,d=size
                if mat=='marble' and h==.25 and w>8:
                    self.treads.append((y+h/2,w/2,z-d/2,z+d/2))
        b=Steps()
        royal.dais(b,emblem)
        self.assertEqual(len(b.treads),13)
        first,second,top=b.treads[0],b.treads[1],b.treads[-1]
        self.assertAlmostEqual(first[0],1.155)
        self.assertAlmostEqual(top[0],4.095)
        chair=[b.v[k] for f,m in zip(b.f,b.m) if m=='basalt' for k in f if b.v[k][2]>-14]
        self.assertAlmostEqual(min(y for x,y,z in chair),first[0])
        self.assertTrue(all(second[3]<z<first[3] for x,y,z in chair))
        feet=[(x,z) for x,y,z in b.v if 3.99<y<4.01 and abs(x)<3.5 and z> -21]
        self.assertGreater(len(feet),80)
        self.assertTrue(all(abs(x)<top[1] and top[2]<z<top[3] for x,z in feet))
        seat=[(x,z) for x,y,z in b.v if abs(y-top[0])<1e-6 and abs(x)<1.3]
        self.assertGreater(len(seat),8)
        self.assertTrue(all(top[2]<z<top[3] for x,z in seat))

    def test_sculpted_crown_has_swept_wings_and_a_single_high_tip(self):
        from sculpture import winged_crown
        crown=Batch()
        winged_crown(crown)
        for side in (-1,1):
            self.assertTrue(any(side*x>.20 and y>1.84 and z<-.14 for x,y,z in crown.v))
        for x,y,z in crown.v:
            if y>1.96:
                self.assertLess(abs(x),.03)
                self.assertLess(z,0.)
        self.assertAlmostEqual(max(y for x,y,z in crown.v),2.014,delta=.001)


class WrittenSources(unittest.TestCase):
    def test_fountain_and_kings_house_are_on_opposite_sides_of_the_tower(self):
        p=precinct()
        axis=[p[k] for k in ('residence','hall','tower','whiteTree','fountain')]
        self.assertEqual(sorted(axis),axis)
        self.assertTrue(all(z==0 for x,z in axis))
        self.assertLess(p['feastHall'][1],p['hall'][1])
        self.assertLess(p['guardMess'][1],0)
        self.assertLess(p['northGuestHouse'][1],p['feastHall'][1])
        self.assertAlmostEqual(HEIGHTS[-1],700*.3048)
        self.assertAlmostEqual(HEIGHTS[-1]+p['towerHeight'],1000*.3048)
        self.assertEqual(citadel_works()[1]['royalPrecinct'],p)

    def test_tower_crystal_ends_at_a_thousand_feet(self):
        from architecture import white_tower
        b=Batch()
        white_tower(b,transform)
        tx,tz=precinct()['tower']
        crystal=[b.v[k] for f,m in zip(b.f,b.m) if m=='pearl' for k in f]
        y=max(p[1] for p in crystal)
        self.assertAlmostEqual(y,1000*.3048)
        self.assertAlmostEqual(y-HEIGHTS[-1],300*.3048)
        self.assertIn((tx,y,tz),crystal)
        # Only the ensign, the finial and their staff project above it.
        self.assertEqual({m for f,m in zip(b.f,b.m) if any(b.v[k][1]>y+.1 for k in f)},
                         {'metal','silver','white_banner'})

    def test_eastern_rock_has_a_closed_point_up_to_the_battlement(self):
        from collections import Counter
        from city import collection, make_spur
        mesh=make_spur(collection('Test')).geometry.batch
        edges=Counter()
        for f in mesh.f:
            if max(mesh.v[k][0] for k in f)<234:continue
            points=[tuple(round(x,5) for x in mesh.v[k]) for k in f]
            for p,q in zip(points,points[1:]+points[:1]):
                if max(p[0],q[0])>234 and max(p[1],q[1])>0:
                    edges[tuple(sorted((p,q)))]+=1
        self.assertGreater(len(edges),500)
        self.assertEqual(set(edges.values()),{2})
        deck=[z for x,y,z in mesh.v if x>246.99 and abs(y-HEIGHTS[-1])<1e-6]
        self.assertLess(max(deck)-min(deck),1.5)
        self.assertLess(min(deck),0)
        self.assertGreater(max(deck),0)

    def test_palace_roofs_and_eaves_are_inside_the_wall_and_leave_passages(self):
        import architecture, citadel
        from city import citadel_kit, APPROACH
        class Plan(Batch):
            # Inspect top-level placements after all rotations and scaling.
            def append(self,*args,**kw):
                start=len(self.v)
                super().append(*args,**kw)
                if not hasattr(self,'parts'):self.parts=[]
                self.parts.append(self.v[start:])
        kit=citadel_kit()
        kit.Batch=Plan
        works,plan=citadel.citadel_works(kit,APPROACH)
        court=architecture.build_tower_and_court(Plan,facade=kit.facade,rail=kit.rail,roof=kit.roof,
            transform=transform,PI=math.pi,TAU=math.tau,furnishings=Batch())
        boxes=[]
        for points in works.parts+court.parts:
            x,y,z=zip(*points)
            if min(y)<HEIGHTS[-1]-.3 or min(x)>80 or max(x)-min(x)<5:continue
            if points is works.parts[3]:
                # The seven-tower batch sits astride the wall walk, with
                # its widest courses contained by the outer circumference.
                self.assertLess(max(map(math.hypot,x,z)),RADII[6])
                continue
            self.assertLess(max(map(math.hypot,x,z)),RADII[6]-4)
            # The gate tower and the remaining six now stand inside
            # the circuit. Include cornices and the projecting doors.
            for site in plan['towers']:
                u,_,v=site['position']
                self.assertGreater(min(math.hypot(px-u,pz-v) for px,pz in zip(x,z)),5.32+1.8)
            for a,b,c,d in boxes:
                self.assertGreater(max(min(x)-b,a-max(x),min(z)-d,c-max(z)),1.8)
            boxes.append((min(x),max(x),min(z),max(z)))
        self.assertEqual(len(boxes),17)

    def test_southern_wards_straddle_the_approach_in_the_sixth_circle(self):
        xs=[]
        for r,a,side,h in WARDS:
            self.assertGreater(r-4.5,RADII[6])
            self.assertLess(r+4.5,RADII[5])
            self.assertGreater(math.sin(a),.94)
            xs.append(r*math.cos(a))
        self.assertLess(min(xs),0)
        self.assertGreater(max(xs),0)

    def test_rammas_length_extremes_and_roads(self):
        lines=rammas_segments()
        self.assertGreaterEqual(sum(math.dist(a,b) for _,a,b in lines),10*LEAGUE)
        d=[(gate_distance(*point),point) for _,a,b in lines for point in (a,b)]
        near,loc=min(d)
        self.assertLess(math.dist(loc,HARLOND),110)
        self.assertTrue(LEAGUE<near<1.2*LEAGUE)
        self.assertTrue(3*1609.344<gate_distance(*HARLOND)<4*1609.344)
        self.assertLessEqual(max(d)[0]-4*LEAGUE,2)  # width of the gateway
        self.assertAlmostEqual(gate_distance(*CAUSEWAY),4*LEAGUE,places=5)
        gates=[((x+a)/2,(z+b)/2) for (_,_,(x,z)),(_,(a,b),_) in zip(lines,lines[1:])
               if math.hypot(x-a,z-b)>.1]
        self.assertEqual(len(gates),4)
        for centre,expected in zip(gates,(NORTH_GATE,CAUSEWAY,PORT_GATE,SOUTH_GATE)):
            self.assertLess(math.dist(centre,expected),.02)
        self.assertLess(lines[0][1][0],0)
        self.assertLess(lines[-1][2][0],0)
        self.assertLess(lines[0][1][1],0)
        self.assertGreater(lines[-1][2][1],0)

    def test_forts_flank_one_raised_road(self):
        (x,z,_),(u,v,_)=FORT_SITES
        self.assertLess(z,east_road(x))
        self.assertGreater(v,east_road(u))
        self.assertAlmostEqual(math.dist(((x+u)*.5,(z+v)*.5),CAUSEWAY),0)
        self.assertLess(0,CAUSEWAY[0])
        self.assertLess(CAUSEWAY[0],OSGILIATH[0])
        self.assertLess(OSGILIATH[1],CAUSEWAY[1])
        self.assertLess(CAUSEWAY[1],0)
        self.assertEqual(east_road(OSGILIATH[0]),OSGILIATH[1])
        self.assertTrue(all(abs(z-east_road(x))>d/2+7 for x,z,w,d,_ in osgiliath_layout()))

    def test_water_above_the_distant_grid_even_on_diagonal_sections(self):
        for z in range(BOUNDS[2]+5,BOUNDS[3],31):
            for d in (-194,0,194):
                x=river_centre(z)+d*river_scale(z)
                self.assertLess(coarse_regional_height(x,z),-5.1)

    def test_transverse_width_and_harlond_berths(self):
        # One bank radius projected on the normal, including at the great bend.
        for z in range(-17300,6800,81):
            slope=river_centre(z+.5)-river_centre(z-.5)
            self.assertAlmostEqual((river_centre(z)-west_shore(z))/math.hypot(1,slope),191,places=3)
        for z in (-72,-23,33,75):
            x,_,w=transform((-4,0,z),(HARLOND[0],0,HARLOND[1]),PORT_YAW)
            self.assertLess(x,west_shore(w))
            x,_,w=transform((14,-4.7,z),(HARLOND[0],0,HARLOND[1]),PORT_YAW)
            self.assertGreater(x,west_shore(w))

    def test_severed_spans_connect_to_both_banks(self):
        bridge=broken_bridge(Batch)
        x,z=OSGILIATH
        for s in (-1,1):
            self.assertLess(min(y for u,y,v in bridge.v if s*u>0),-10)
            self.assertGreater(max(s*u for u,y,v in bridge.v),299)
            self.assertGreater(surface_height(x+s*300,z),-1.)
            deck=[y for u,y,v in bridge.v if abs(u-s*300)<.02 and abs(v)<9]
            self.assertTrue(any(abs(y-4.8)<.01 for y in deck))
        self.assertFalse(any(y>0 and abs(u)<24 for u,y,v in bridge.v))
        # Test the transformed quay piles, not just their nominal origins.
        piers=harlond_quays(Batch)
        origin=HARLOND[0],0,HARLOND[1]
        piles=[transform(v,origin,PORT_YAW) for v in piers.v if v[1]<-11.5]
        self.assertTrue(piles)
        for x,y,z in piles:self.assertLess(y,surface_height(x,z))

    def test_lost_spans_retain_cutwaters_but_no_deck(self):
        # Measure the transverse section of the three ragged islands,
        # including the rubble. Their bases must penetrate the river bed.
        bridge=broken_bridge(Batch)
        self.assertEqual(len(spans.REMNANTS),3)
        for x in spans.REMNANTS:
            short=[(u,y,z) for u,y,z in bridge.v if abs(u-x)<7.]
            self.assertLess(min(y for u,y,z in short),-10.)
            self.assertGreater(max(y for u,y,z in short),-4.7)
            self.assertLess(max(y for u,y,z in short),0.)
            for end in [-1,1]:
                self.assertGreater(max(z*end for u,y,z in short),11.)
        for u,v in zip([spans.WEST]+spans.REMNANTS,spans.REMNANTS+[spans.EAST]):
            self.assertAlmostEqual(v-u,spans.GAP_PITCH)
            self.assertFalse(any(abs(x-(u+v)/2)<1.5 and y>-4.7 for x,y,z in bridge.v))

    def test_rills_descend_from_the_uplands_to_anduin(self):
        for b in rills.CHANNELS:
            self.assertLess(b.start,0)
            self.assertGreater(b.level(b.start),30)
            self.assertLess(b.level(b.end),-4.7)
            self.assertLess(b.distance(b.end),144)
            for x in range(b.start,b.end,4):
                self.assertGreater(b.level(x),b.level(x+1))
                self.assertLess(base_height(x,b.course(x)),b.level(x)-.08)
                self.assertGreater(b.width_at(x),.2)
                if b.level(x)<-4.7:self.assertLess(b.distance(x),198)

    def test_road_bridges_and_outwall_clear_the_channel(self):
        cuts=Batch()
        holes=[interval for _,a,c in rammas_segments()
               if (interval:=rills.conduit(cuts,*a,*c))]
        self.assertEqual(len(holes),len(rills.CHANNELS))
        self.assertTrue(all(0<lo<hi for lo,hi in holes))
        self.assertEqual(sorted(v[0] for v in rills.bridges()),
                         ['east','north','north','north','port','port'])
        for way,t,x,y,z,yaw,w,_ in rills.bridges():
            brook=next(b for b in rills.CHANNELS if abs(b.course(x)-z)<.01)
            radius=rills.opening(x,z,yaw,w+.85,brook)
            self.assertAlmostEqual(rills.deck(way,t,0.),brook.level(x)+3.72)
            self.assertLess(radius,12.52)
            for j in range(-13,14):
                for sign in (-1,1):
                    u,_,v=transform((j*(w+.6)/13,0,sign*radius),(x,y,z),yaw)
                    self.assertGreater(brook.margin(u,v),.05)

    def test_townland_courts_are_on_level_dry_sites(self):
        farms=farm_layout()
        self.assertEqual(len(farms),62)
        self.assertEqual({f['variant'] for f in farms},{0,1,2,3})
        for f in farms:
            x,y,z=f['position']
            self.assertTrue(clear_of_roads(x,z,71))
            self.assertFalse(rills.near(x,z,59))
            self.assertFalse(near_rammas(x,z,66))
            for dx in (-14,-7,0,7,14):
                for dz in (-13,0,13):
                    u,_,v=transform((dx,0,dz),(x,y,z),f['yaw'])
                    self.assertLess(surface_height(u,v),y+.015)
                    self.assertGreater(surface_height(u,v),y-1.38)

    def test_road_edges_have_upward_winding_and_terminate_beside_the_arch(self):
        from city import roads_and_verges
        roads=Batch()
        roads_and_verges(roads)
        self.assertGreater(roads.m.count('paving'),6000)
        for face,mat in zip(roads.f,roads.m):
            pts=[roads.v[i] for i in face]
            ax,_,az=pts[0]
            for q,s in ((pts[1],pts[2]),(pts[2],pts[3])):
                self.assertGreater((q[2]-az)*(s[0]-ax)-(q[0]-ax)*(s[2]-az),0.)
            if mat!='terrain':continue
            for x,_,z in pts:
                for p in rills.CHANNELS:
                    if p.start<x<p.end and abs(z-p.z0-x*p.slope)<154:
                        self.assertGreater(p.margin(x,z),.01)
