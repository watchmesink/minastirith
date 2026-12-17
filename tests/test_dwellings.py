"""Check the density estimate against the actual lower-circle layout."""
import math
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.extend([str(ROOT/'assets/source'), str(ROOT/'scripts')])
from city import circles, house_layout, house_kit, transform
from housing import estimate, stock


class Dwellings(unittest.TestCase):
    def test_scenario_uses_only_built_floors(self):
        houses = house_layout()
        estimate_now = estimate(houses)
        self.assertEqual(estimate_now['extensions'], dict(raised=408, addedFloors=556, courtyardWings=125, outsideStairs=46))
        self.assertTrue(25000 <= estimate_now['scenarios']['tenements']['residents'] <= 30000)
        self.assertLess(estimate_now['scenarios']['mixed']['residents'], 25000)
        self.assertEqual(stock([{'kit':[8,10,4],'wing':dict(width=3,depth=3,floors=2)}])['gross'],338)
        for house in houses:
            if house['level'] >= 2:
                self.assertTrue({'wing','raised','stairs'}.isdisjoint(house))

    def test_gables_clear_their_neighbours_and_upper_passages(self):
        import wards
        houses,_,links=wards.plan()
        self.assertGreater(len(links),10)
        for house in houses:
            left,right,rear,wing=house['sillLimits']
            k=house['level']
            self.assertGreaterEqual(min(left,right,rear,wing),0)
            if house['row']=='outer':
                self.assertGreater(rear,circles.WALL_H[k]+circles.WALL_WALK+2.)
            else:self.assertEqual(rear,0.)
            w,d,_,style,_=house['kit']
            access=circles.doors(w,style,house.get('wing'),house.get('stairs',False))
            self.assertEqual(len(access),1+int('stairs' in house))
            for x,y,width in access:
                self.assertLess(abs(x)+.5*width,w/2-.055)
                self.assertGreater(width,1.)
                self.assertIn(y,(0,circles.GROUND))
        for link in links:
            self.assertGreater(link.span-2*abs(link.centre),4.)
            self.assertIn(link.angle,circles.LANES)
            for i,side,x,bearing in link.ends:
                house=houses[i]
                self.assertEqual(house['level'],0)
                self.assertEqual(house['row'],link.row)
                self.assertGreater(house['sillLimits'][int(side>0)],link.height)
                self.assertLess(link.height,circles.kit_height(house['kit'][2]))
                self.assertLess(abs(x-link.centre),link.width/2)

    def test_cross_lanes_have_kerb_cuts_and_recessed_standards(self):
        from city import street_standards
        for r in (circles.row_front(0,'mid_in')-.3,circles.row_front(0,'mid_out')+.3):
            sections=list(circles.kerb_segments(0,r,-circles.ARC,circles.ARC))
            for lane in circles.LANES:
                for a,b in sections:self.assertFalse(a-2.9/r<lane<b+2.9/r)
        for x,y,z in street_standards(0):
            self.assertTrue(all(abs(math.atan2(z,x)-lane)*math.hypot(x,z)>3.36
                                for lane in circles.LANES))

    def test_shop_bays_are_cut_into_the_house(self):
        from city import Batch
        from street import bay_depth
        # Ground-level arches have masonry backs at the same depth used
        # for the workshop fittings. Upper openings keep shallow glazing.
        shops=[h for h in house_layout() if circles.ground_kind(h['kit'][3])=='arcade']
        self.assertGreater(len(shops),235)
        for width in {h['kit'][0] for h in shops}:
            span=min(2.4,width/max(1,round(width/3))-.9)
            b=Batch()
            openings=[(-span/2,span/2,0,3.35,'dark'),(-.57,.57,4.9,6.75,'dark')]
            circles.house_facade(b,width,8,(0,0,0),0,openings,transform,1)
            back=-bay_depth(span)
            self.assertLessEqual(back,-1.66)
            self.assertAlmostEqual(min(z for x,y,z in b.v),back)
            self.assertNotIn('dark',b.m)
            glass=[b.v[i] for face,mat in zip(b.f,b.m) if mat=='glass' for i in face]
            self.assertTrue(glass and all(y>=4.9 and abs(z+.38)<1e-7 for x,y,z in glass))
            self.assertTrue(any(mat=='stone' and all(abs(b.v[i][2]-back)<1e-7 for i in face)
                                for face,mat in zip(b.f,b.m)))

    def test_clear_lane_and_access_to_the_wings(self):
        for house in house_layout():
            wing, stairs = house.get('wing'), house.get('stairs',False)
            if not (wing or stairs):
                continue
            level, row = house['level'], house['row']
            w, d, *_ = house['kit']
            lane, _ = circles.outer_streets(0)[0] if not level and row in ('mid_out','outer') else (circles.street_radius(level),0)
            extension = wing['depth'] if wing else 2.33
            for x in (-w/2,0,w/2):
                px,_,pz = transform((x,0,d/2+extension),house['position'],house['yaw'])
                self.assertGreater(abs(math.hypot(px,pz)-lane),3.2)
                self.assertFalse(circles.in_prow(px,pz,house['position'][1]+4,4))
            args = tuple((wing or {}).items())
            for detail in (False,True):
                mesh = house_kit(tuple(house['kit']),detail,args,stairs)
                self.assertGreaterEqual(max(v[2] for v in mesh.v), d/2+extension-.06)
                self.assertGreaterEqual(min(v[1] for v in mesh.v),-.32)

    def test_outside_stairs_match_the_walking_grade_on_both_runs(self):
        from city import Batch
        from dwellings import court, START, TURN
        # Test fully modelled steps above the actual invisible sloping
        # surfaces used to move along the stair. Both reverse at TURN.
        styles = {p['kit'][3] for p in house_layout() if p.get('stairs')}
        for style in styles:
            body=Batch()
            court(body,10,10,style,None,True,True,None,None)
            runs=[[],[]]
            for face,m in zip(body.f,body.m):
                if m!='paving':continue
                points=[body.v[j] for j in face]
                x,y,z=zip(*points)
                if min(y)!=max(y) or max(x)-min(x)>.3 or len(points)!=4:continue
                if (z[1]-z[0])*(x[2]-x[0]) <= (x[1]-x[0])*(z[2]-z[0]):continue
                k=int(max(z)<6.21)
                runs[k].append((y[0],min(x)+5,max(x)+5))
            for k,run in enumerate(runs):
                self.assertEqual(len(run),12)
                for j,(top,x0,x1) in enumerate(sorted(run)):
                    self.assertAlmostEqual(top,(j+1+12*k)*.175)
                    t=abs(k-(j+.5)/12)
                    foot=(1-t)*START+t*TURN
                    self.assertLess(x0,foot-.113)
                    self.assertGreater(x1,foot+.113)

    def test_service_yards_clear_rock_and_the_wall_walk(self):
        import rear,masonry
        import numpy as np
        from city import Batch,roof,surface_height
        groups={}
        for i,angle,r,w,d,floors,style,facing in rear.yards(surface_height):
            inner,outer=circles.RADII[i+1],circles.RADII[i]
            street=(262.4 if r<280 else 297.8) if i==0 else circles.street_radius(i)
            yaw=facing*math.pi/2-angle
            origin=circles.radial(r,angle,0)
            self.assertGreater((street-r)*facing,0)
            # Check each actual roof, chimney, projecting loggia and sill.
            body=Batch()
            masonry.storehouse(body,w,d,floors,style,roof)
            x,y,z=np.asarray(body.v).T
            u=origin[0]+x*math.cos(yaw)+z*math.sin(yaw)
            v=origin[2]-x*math.sin(yaw)+z*math.cos(yaw)
            radii=np.hypot(u,v)
            self.assertGreater(radii.min()-inner,2.86)
            self.assertGreater(outer-radii.max(),4.6)
            self.assertGreater(np.abs(radii-street).min(),1.65)
            self.assertGreater(np.abs(radii[y<4.4]-street).min(),2.1)
            angles=np.abs(np.arctan2(v,u))
            self.assertLess((angles.max()-circles.ARC)*outer,rear.court_end(i,angle)-2.5)
            group=(i,math.copysign(1,angle),street,facing)
            self.assertGreater(angles.min(),groups.get(group,circles.ARC))
            groups[group]=angles.max()
            for section in rear.contacts(surface_height):
                if section['level']==i+2 and section['angle']*angle>0:
                    for station in rear.watches(i+1,section['length']):
                        a=math.copysign(circles.ARC+station/inner,angle)
                        tx,_,tz=circles.radial(inner+.6,a,0)
                        self.assertGreater(np.hypot(u-tx,v-tz).min(),5.31)
            for dz in (-d*.5,-d*.25,0,d*.25,d*.5,d*.5+1.64):
                for dx in (-w*.5,-w*.25,0,w*.25,w*.5):
                    px,_,pz=transform((dx,0,dz),origin,yaw)
                    self.assertLess(surface_height(px,pz),circles.HEIGHTS[i]-.12,(i,angle,dx,dz))
        self.assertEqual(len(groups),24)

    def test_gallery_overhang_clears_high_roofs_and_has_bearings(self):
        import masonry
        from city import Batch,roof
        from citadel import TOWER_ANGLES
        r=circles.RADII[6]
        piers=masonry.gallery_supports(r,round(r*math.tau/3.5))
        self.assertGreater(len(piers),7)
        for p in piers:
            self.assertGreater(min(abs(math.remainder(p-t,math.tau))*r for t in TOWER_ANGLES),7.9)
        for i,a,centre,w,d,f,k in masonry.service_courts():
            if i!=5:continue
            gap=min(abs(math.remainder(a-p,math.tau))*r for p in piers)-w*.5
            self.assertGreater(gap,2.3)
            b=Batch()
            masonry.storehouse(b,w,d,f,k,roof)
            for x,y,z in b.v:
                radius=math.hypot(x,centre+z)
                if circles.HEIGHTS[5]+y>circles.HEIGHTS[6]-9.1:self.assertGreater(radius,r+.46)
                self.assertLess(radius,circles.street_radius(5)-6.)

    def test_street_below_the_seventh_wall_is_free_of_the_buttresses(self):
        from survey import service_street
        audit=service_street()
        self.assertEqual(audit['buildings'],17)
        self.assertEqual(audit['buttresses'],5)
        self.assertGreater(audit['corbels'],30)
        for key in ('supportClearance','stableSupportClearance','retainingWallClearance','separation'):
            self.assertGreater(audit[key],.1,key)
        self.assertGreater(audit['streetCentreClearance'],6.)

    def test_service_gates_and_doors_are_open_to_the_sixth_street(self):
        import sixth_street as s
        from survey import service_yards
        audit=service_yards()
        self.assertEqual(audit['yards'],14)
        self.assertEqual(audit['archedGates'],5)
        self.assertEqual(audit['annexes'],9)
        self.assertGreater(audit['apronToStreet'],.8)
        self.assertGreater(audit['separation'],2.4)
        self.assertGreater(audit['doorApproach'],.5)
        self.assertGreater(audit['annexApproach'],.65)
        for side in (True,False):
            _,entries=s.access(side)
            links=list(s.edges(side))
            self.assertGreater(len(links),100)
            for r,a,t in links:
                self.assertTrue(all(t<=centre-half+1e-6 or a>=centre+half-1e-6 for centre,half in entries))

    def test_retained_ground_doors(self):
        from dwellings import court_front
        for house in house_layout():
            wing, stairs = house.get('wing'), house.get('stairs',False)
            if wing or stairs:
                front=court_front([(-1.45,1.45,0,3.5,'wood')],house['kit'][0],wing,stairs)
                self.assertTrue(any(y==0 and b-a>1.1 for a,b,y,h,mat in front))
                if stairs:self.assertTrue(any(y==circles.GROUND for a,b,y,h,mat in front))

    def test_ranges_below_the_ramps_stay_inside_their_plot_and_clear_both_roads(self):
        import numpy as np
        import loggias
        from city import Batch
        for i in range(1,6):
            foot,landing,_=circles.ramp_angles(i)
            rise=circles.HEIGHTS[i]-circles.HEIGHTS[i-1]
            styles=set()
            for bay in loggias.ramp_bays(i):
                house=Batch()
                loggias.facade(house,transform,bay)
                u,y,d=np.asarray(house.v).T
                radius=np.hypot(u,bay.radius+d)
                offset=np.arctan2(u,bay.radius+d)
                height=rise*(bay.angle-offset-foot)/(landing-foot)
                self.assertLess(np.abs(offset).max(),bay.half_angle)
                self.assertLess(radius.max(),circles.inner_front(i-1)-.10)
                self.assertGreater((height-y).min(),.25)
                styles.add(bay.style)
            self.assertGreaterEqual(len(styles),4)

    def test_returns_caps_and_terraces_remain_below_the_stairs(self):
        import numpy as np
        import loggias
        from city import Batch
        class Frontages(Batch):
            def append(self,other,origin,yaw,**kwargs):
                self.f.append(other)
        elevations=Frontages()
        loggias.stairs(elevations,Batch(),transform)
        plots=list(loggias.stair_plots())
        self.assertEqual(len(plots),len(elevations.f))
        self.assertEqual(len(plots),55)
        for bay,front in zip(plots,elevations.f):
            k=bay.level-1
            u,y,d=np.asarray(front.v).T
            radius=np.hypot(u,bay.radius+d)
            offset=np.arctan2(u,bay.radius+d)
            distance=np.abs(bay.angle-circles.stair_angles(k)[0]-offset)*circles.stair_radius(k)
            rise=circles.HEIGHTS[k+1]-circles.HEIGHTS[k]
            # Omitting landings makes this a conservative lower bound.
            ceiling=rise-np.maximum(0,distance-circles.TOP_RUN*.5)*circles.STAIR_RISE/circles.STAIR_TREAD
            self.assertGreater((ceiling-y).min(),1.)
            self.assertLess(radius.max(),circles.inner_front(k)-.23)
            self.assertLess(np.abs(offset).max(),bay.half_angle)

    def test_oriels_clear_both_ends_of_each_bay(self):
        import masonry
        for i,a,w,d,y,n,high,style in masonry.wall_houses():
            self.assertGreaterEqual(n,1)
            for step in range(-5,6):
                u=a+(w*.5+.35)*step/5/circles.RADII[i]
                self.assertNotIn(circles.wall_zone(i,u),('gate','prow','tower'))
                road=circles.ramp_surface(i,u)
                if road is not None:self.assertGreater(y-3.13-road,4.5)
