"""Checks on editable geometry before GLB optimization."""
import sys,math,random,unittest
from pathlib import Path
import numpy as np
from collections import Counter
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from geography import river_scale
from city import Batch,HEIGHTS,RADII,GATES,roof,white_tree,house_layout,house,terrain_height,near_height,coarse_near_height,tower_and_court,rammas_segments,osgiliath_layout,river_centre,riverbank_height,coarse_regional_height,surface_height,vegetation_layout,clear_of_roads,horse,horse_layout,farm_layout,field_boundaries,ramp_path,HOUSE_KIT_COUNT
from city import SPUR_SECTIONS,RIDGE,ridge_crest_relief,citadel_shoulder
from city import spire_layout,near_ramp,spur_width,city_walls,population_layout,stable_site,market_layout,FORT_SITES
from city import APPROACH,citadel_works,house_size,grand_route
from city import base_height,bank_surface,bank_section,BANK_ROWS
from city import HILL_BOUNDS,NEAR_BOUNDS,hill_patch_height,sample_grid_height,hallows
import hill
import rear
from architecture import HOUSE_KITS
import citadel
import circles

def inside(quad,x,z):
    """Point-in-convex-polygon test on the horizontal plane."""
    signs=[(bx-ax)*(z-az)-(bz-az)*(x-ax) for (ax,_,az),(bx,_,bz) in zip(quad,np.roll(quad,-1,axis=0))]
    return all(s>=-1e-9 for s in signs) or all(s<=1e-9 for s in signs)

def normal(points):
    p=np.asarray(points);return np.cross(p,np.roll(p,-1,axis=0)).sum(axis=0)

class GeometryChecks(unittest.TestCase):
    def test_wall_towers_stand_in_the_inner_rows_clear_of_houses_ramps_and_gates(self):
        sites=spire_layout();houses=house_layout()
        self.assertGreaterEqual(len(sites),12)
        self.assertEqual({site['level'] for site in sites},set(range(5)))
        for site in sites:
            level=site['level'];x,y,z=site['position'];s=site['size']
            self.assertAlmostEqual(y,HEIGHTS[level])
            radius=math.hypot(x,z)
            # Back against the next wall's face; the street in front stays open.
            self.assertAlmostEqual(radius-s/2,circles.inner_back(level),places=6)
            self.assertLessEqual(radius+s/2,circles.inner_front(level)+1e-6)
            self.assertFalse(near_ramp(level,x,z,12))
            # Across the street from a gate, the tower leaves the gate passage line open.
            if abs(site['angle']-GATES[level])*radius<18:self.assertLess(radius+s/2,RADII[level]-13.2)
            self.assertFalse(circles.in_prow(x,z,y+4,6))
            for house_ in houses:
                if house_['level']!=level:continue
                dx,dz=x-house_['position'][0],z-house_['position'][2]
                c,sn=math.cos(house_['yaw']),math.sin(house_['yaw'])
                w,d,_=house_size(tuple(house_['kit']))
                self.assertFalse(abs(c*dx-sn*dz)<w/2+s/2-.01 and abs(sn*dx+c*dz)<d/2+s/2-.01)

    def test_dark_exterior_and_paved_tower_decks_leave_the_wall_walk_free(self):
        import outer_wall
        from city import transform
        walk=circles.WALL_H[0]+circles.WALL_WALK
        self.assertAlmostEqual(outer_wall.WALK,walk)
        r=RADII[0]
        for angle in circles.first_wall_towers():
            tower,block,deck=outer_wall.tower(Batch,transform,round(angle*r/48))
            self.assertGreater(deck,walk+4)
            self.assertTrue({'wall_dark','paving','wood','stone'}.issubset(tower.m))
            self.assertTrue(any(material=='paving' and len(face)==8 and
                                all(abs(tower.v[j][1]-deck)<.001 for j in face)
                                for face,material in zip(tower.f,tower.m)))
            for mesh in (tower,block):
                for x,y,z in mesh.v:
                    if walk-.01<y<walk+2.3:
                        self.assertGreater(math.hypot(r+1.8+z,x),r-2.1)
            # The planks on the city side reach the level of the walk.
            self.assertTrue(any(m=='wood' and min(tower.v[j][2] for j in face)<-2.39 and
                                min(tower.v[j][1] for j in face)<=walk+.01 for face,m in zip(tower.f,tower.m)))

    def test_wall_sentries_walk_on_top_of_open_wall_walks(self):
        walls,_,_=city_walls(True);vertices=np.asarray(walls.v)
        tops=[vertices[list(face)] for face,mat in zip(walls.f,walls.m) if len(face)==4]
        tops=[quad for quad in tops if np.ptp(quad[:,1])<1e-6]
        patrols=[p for p in population_layout()['paths'] if p['id'].startswith('wall-patrol-')]
        self.assertEqual({int(p['id'].split('-')[2]) for p in patrols},set(range(1,8)))
        towers={(level,a) for level in range(1,6) for a in circles.round_towers(level)}
        traversed=set()
        checked=set()
        for path in patrols:
            level=int(path['id'].split('-')[2])-1;r=RADII[level]
            for x,y,z in path['points']:
                angle=math.atan2(z,x)
                # The line between the two lanes must leave room for each
                # guard on the four metre walk, including the return arcs.
                nearby=[a for i,a in towers if level==i and abs(angle-a)*r<17.01]
                if nearby:
                    if abs(angle-nearby[0])*r<=5.:
                        self.assertAlmostEqual(math.hypot(x,z),r-1.78,places=2)
                        traversed.add((level,nearby[0]))
                else:
                    # The paired files on II–VI swing 14 cm towards the
                    # parapet to clear the stair piers on the inner edge.
                    offset=3.30 if level==6 else 2.96 if level==0 else 2.82
                    self.assertAlmostEqual(math.hypot(x,z),r-offset,places=2)
                lane=.53 if level in range(1,6) else .45
                self.assertLess(math.hypot(x,z)+lane+.43,r-.46)
                self.assertGreater(math.hypot(x,z)-lane-.43,r-(4.4 if level==6 else 4))
                self.assertGreater(abs(angle-GATES[level])*r,17)
                # Circles one to five end against the hill; the sixth wall and the
                # Citadel's close behind the Citadel (revision 3019.17).
                if level<circles.FULL_RING:self.assertLess(abs(angle),2.28-.1+1e-9)
                if SPUR_SECTIONS[0][0]<=r*math.cos(angle)<=SPUR_SECTIONS[-1][0]:
                    self.assertGreater(abs(r*math.sin(angle)),spur_width(r*math.cos(angle),HEIGHTS[level])+4.4)
            if level in checked:continue
            checked.add(level)
            # The sentry's feet rest on the highest horizontal surface beneath them.
            x,y,z=path['points'][len(path['points'])//4]
            below=[quad[0][1] for quad in tops if abs(quad[0][1]-y)<3 and inside(quad,x,z)]
            self.assertTrue(below,path['id']);self.assertAlmostEqual(max(below),y,places=2)
        self.assertEqual(traversed,towers)

    def test_population_keeps_clear_of_modeled_herds_buildings_and_trees(self):
        data=population_layout();paths={path['id']:path['points'] for path in data['paths']}
        horses=horse_layout();farms=farm_layout();plants=vegetation_layout()
        # The herd is modeled in the vegetation asset; only paddock horses are animated.
        self.assertEqual(data['counts']['horse'],3)
        standing=[(a['kind'],paths[a['path']][0]) for a in data['agents'] if a['speed']==0]
        # Livestock, stall traders and shoppers, gate sentries and tree guards,
        # the four Guards of the Citadel at its entrance and Seventh Gate, and the
        # porter of Fen Hollen (revision 3019.17).
        self.assertEqual(len(standing),52+9*3+8+4+1+6+2+12+4+5*2+9)  # including the well, portico and green
        self.assertEqual(data['counts']['potter'],2)
        self.assertTrue(all('yaw' in a for a in data['agents'] if a['speed']==0))
        for kind,(x,y,z) in standing:
            for horse in horses:
                self.assertGreaterEqual(math.hypot(x-horse['position'][0],z-horse['position'][2]),3.5)
            if kind not in ('cow','goat'):continue
            self.assertAlmostEqual(y,surface_height(x,z)+.02,places=3)
            self.assertTrue(clear_of_roads(x,z,14))
            for farm in farms:self.assertGreaterEqual(math.hypot(x-farm['position'][0],z-farm['position'][2]),13)
            for plant in plants:self.assertGreaterEqual(math.hypot(x-plant['position'][0],z-plant['position'][2]),3)
        for x,y,z in paths['east-road']:
            self.assertFalse(clear_of_roads(x,z,1))
            self.assertGreaterEqual(y,surface_height(x,z)+.18-1e-3)
        self.assertTrue(all(a.get('lane',0)<=4.5 for a in data['agents'] if a['path']=='east-road'))

    def test_stable_yard_forts_and_market_stalls_stand_clear(self):
        site=stable_site();x,y,z=site['position']
        ys=[surface_height(x+dx,z+dz) for dx in range(-22,17,3) for dz in range(-15,18,3)]
        self.assertLess(max(ys)-min(ys),.15);self.assertAlmostEqual(y,max(ys),places=3)
        self.assertTrue(clear_of_roads(x,z-15,14));self.assertFalse(clear_of_roads(x,z,80))
        plants=vegetation_layout();horses=horse_layout();farms=farm_layout()
        for sx,sz,reach in [(x-3,z+1,30)]+[(fx,fz,26) for fx,fz,_ in FORT_SITES]:
            self.assertTrue(clear_of_roads(sx,sz,26))
            for item in plants+horses+farms:
                self.assertGreater(math.hypot(sx-item['position'][0],sz-item['position'][2]),reach)
        stalls=market_layout();level,lo,hi=circles.MARKET
        self.assertEqual(len(stalls),9)
        houses=[a for a in house_layout() if a['level']==level]
        street=circles.street_radius(level)
        for stall in stalls:
            sx,sy,sz=stall['position'];radius=math.hypot(sx,sz);angle=math.atan2(sz,sx)
            self.assertEqual(sy,HEIGHTS[level]);self.assertGreater(sz,0)
            self.assertTrue(lo<angle<hi)
            # Against the parapet: counters face the street, and the traders behind
            # them and the shoppers before them keep clear of wall and walkers.
            self.assertAlmostEqual(radius,circles.outer_back(level)-2.2,places=6)
            self.assertGreater((math.sin(stall['yaw'])*sx+math.cos(stall['yaw'])*sz)/radius*-1,.999)
            self.assertLess(radius+1.85,RADII[level]-circles.WALL_T)
            self.assertGreater(radius-2.4-.4,street+1.9)
            self.assertFalse(near_ramp(level,sx,sz,20))
            for a in houses:
                dx,dz=sx-a['position'][0],sz-a['position'][2]
                c,sn=math.cos(a['yaw']),math.sin(a['yaw']);w,d,_=house_size(tuple(a['kit']))
                self.assertFalse(abs(c*dx-sn*dz)<w/2+3 and abs(sn*dx+c*dz)<d/2+2)

    def test_market_workers_and_shoppers_can_reach_both_sides_of_the_counter(self):
        paths={p['id']:p['points'][0] for p in population_layout()['paths']}
        for j,stall in enumerate(market_layout()):
            x,_,z=stall['position']
            for name in ('trader','shopper-0','shopper-1'):
                px,_,pz=paths[f'stall-{j}-{name}']
                along=(px-x)*math.sin(stall['yaw'])+(pz-z)*math.cos(stall['yaw'])
                gap=.12-along if name=='trader' else along-1.26
                self.assertGreater(gap,.22)
                self.assertLess(gap,.72)

    def test_population_paths_are_finite_and_follow_streets_and_ramps(self):
        data=population_layout()
        paths={path['id']:path for path in data['paths']}
        self.assertGreaterEqual(len(data['agents']),450)
        self.assertGreaterEqual(data['counts']['citizen'],150)
        self.assertGreaterEqual(data['counts']['guard'],50)
        self.assertEqual(data['counts']['bird'],40)
        self.assertEqual(sum(data['counts'].values()),len(data['agents']))
        self.assertTrue(all(agent['path'] in paths for agent in data['agents']))
        for path in data['paths']:
            self.assertTrue(path['points'])
            self.assertTrue(all(math.isfinite(v) for point in path['points'] for v in point))
        for level in range(6):
            radius=circles.street_radius(level)
            for x,y,z in paths[f'street-{level+1}']['points']:
                from upper_way import street_shift
                shift=street_shift(math.atan2(z,x)) if level==5 else 0
                self.assertAlmostEqual(math.hypot(x,z),radius+shift,places=2)
                if level==5 and x>95 and 29<z<35:self.assertGreater(x,106.38)
                self.assertAlmostEqual(y,HEIGHTS[level]+.025,places=3)
        route=paths['grand-route']['points']
        for level in range(5):
            # Up each ramp, then through each gate on its axis at the next level.
            for t in (0,.5,1):
                expected=np.array(ramp_path(level+1,t))+[0,.025,0]
                self.assertTrue(any(np.allclose(point,expected,atol=.002) for point in route),(level,t))
            g=GATES[level+1];r=RADII[level+1]-4.5
            self.assertTrue(any(np.allclose(point,[r*math.cos(g),HEIGHTS[level+1]+.025,r*math.sin(g)],atol=.002) for point in route))
        heights=[y for _,y,_ in grand_route()]
        self.assertTrue(all(b>=a-1e-9 for a,b in zip(heights,heights[1:])))
        for identifier,path in paths.items():
            if identifier.startswith('farm-track-'):
                x,y,z=path['points'][0]
                self.assertAlmostEqual(y,surface_height(x,z)+.025,places=3)
    def test_seven_levels_and_published_heights(self):
        self.assertEqual(len(RADII),7);self.assertEqual(HEIGHTS[-1],213.36)
        self.assertTrue(all(RADII[i]>RADII[i+1] for i in range(6)))
        self.assertTrue(all(GATES[i]*GATES[i+1]<0 for i in range(1,5)))
        # Book V.1: the Great Gate faces east, "the next faced half south, and the
        # third half north, and so to and fro upwards" (+Z is south).
        self.assertEqual(GATES[0],0)
        self.assertTrue(all((GATES[i]>0)==(i%2==1) for i in range(1,6)))
        self.assertTrue(all(.5<abs(GATES[i])<1.0 for i in range(1,6)))
    def test_prow_divides_every_circle_save_the_first(self):
        tip=SPUR_SECTIONS[-1][0]
        self.assertGreater(tip,RADII[1]);self.assertLess(tip,circles.outer_front(0)-5)
        for level in range(1,6):
            # Its street passes the prow through a tunnel ...
            self.assertTrue(circles.in_prow(circles.street_radius(level),0,HEIGHTS[level]+4,0))
        # ... but the first circle runs unbroken behind the Great Gate.
        self.assertFalse(circles.in_prow(circles.street_radius(0),0,4,0))
    def test_ramps_hug_their_walls_and_climb_to_the_gates(self):
        for i in range(1,6):
            foot,top=ramp_path(i,0),ramp_path(i,1)
            self.assertAlmostEqual(foot[1],HEIGHTS[i-1]);self.assertAlmostEqual(top[1],HEIGHTS[i])
            self.assertLess(circles.ramp_grade(i),.19)
            self.assertAlmostEqual(math.atan2(top[2],top[0]),GATES[i]+circles.side(i)*circles.LANDING/circles.ramp_radius(i))
            for t in np.linspace(0,1,40):
                x,y,z=ramp_path(i,t);r=math.hypot(x,z)
                # Its inner edge is on the wall face; its parapet stays on the terrace.
                self.assertAlmostEqual(r-circles.RAMP_HALF,RADII[i]+.05)
                self.assertLess(r+circles.RAMP_HALF,RADII[i-1]-circles.WALL_T-circles.D_OUT[i-1])
                self.assertLess(abs(math.atan2(z,x)),2.28-.1)
                self.assertFalse(circles.in_prow(x,z,y,4))
    def test_stairs_and_wall_walk_flights_fit_their_terraces(self):
        for k in range(5):
            centre,half=circles.stair_angles(k)
            self.assertLess(abs(centre)+half,2.28-.1)
            lo,hi=circles.ramp_span(k+1)
            self.assertTrue(centre+half<lo or centre-half>hi)
            for a in circles.round_towers(k+1):self.assertGreater(abs(a-centre)-half,.05)
            self.assertGreater(abs(centre-GATES[k+1]),.3)
            for a,d in circles.walk_stairs(k):
                self.assertGreater(abs(a-GATES[k])*RADII[k],30)
                if k>=1:self.assertGreater(abs(a-circles.postern_angle(k))*RADII[k],12)
    def test_assembled_tower_crystal_above_the_masonry(self):
        b=tower_and_court()
        def highest(material):
            return max(b.v[i][1] for f,m in zip(b.f,b.m) if m==material for i in f)
        self.assertAlmostEqual(highest('pearl'),304.8)
        self.assertGreater(highest('pearl'),max(highest('stone'),highest('trim')))
        self.assertGreater(highest('white_banner'),highest('pearl'))
    def test_seventh_ramp_climbs_through_a_covered_slope_to_the_gate(self):
        ts=np.linspace(0,1,4001);points=np.array([ramp_path(6,t) for t in ts])
        self.assertTrue(np.all(np.diff(points[:,1])>=-1e-9))
        self.assertLess(np.max(np.linalg.norm(np.diff(points,axis=0),axis=1)),.2)
        np.testing.assert_allclose(ramp_path(6,1),citadel.GATE_END,atol=1e-9)
        np.testing.assert_allclose(ramp_path(6,citadel.PORTAL_T),APPROACH.point(0),atol=1e-9)
        sixth_tunnel_crown=HEIGHTS[5]-.4+6.5+6.3
        for s in np.linspace(citadel.FRONT_DEPTH,APPROACH.covered,240):
            x,z,phi=APPROACH.plan(s);y=APPROACH.height(s)
            # The vault stays beneath the battlement deck, both walls stay inside
            # the prow, and the floor clears the sixth-circle street tunnel.
            self.assertLessEqual(APPROACH.spring(s)+citadel.HALF,citadel.VAULT_TOP+1e-9)
            for u in (-citadel.HALF,citadel.HALF):
                wx,wz=x-u*math.sin(phi),z+u*math.cos(phi)
                self.assertLess(abs(wz)+.75,spur_width(wx,y))
            self.assertGreater(y-1.0,sixth_tunnel_crown)
        for s in np.linspace(APPROACH.covered,APPROACH.length,60):
            x,y,z=APPROACH.point(s)
            self.assertAlmostEqual(z,0);self.assertLessEqual(y,HEIGHTS[6]+1e-9)
            self.assertLessEqual(x,citadel.HAIRPIN_X+1e-9)
        # An east-facing entry in the heart of the rock, distinct from
        # the Seventh Gate. The street below is a separate axial crossing.
        from upper_way import WEST,EAST,SILL,SOFFIT
        _,record=citadel_works()
        self.assertEqual(record['portalDirection'],[1.,0.])
        self.assertEqual(record['recessX'],[WEST,EAST])
        self.assertGreater(SILL-sixth_tunnel_crown,1.25)
        self.assertLess(SOFFIT,HEIGHTS[-1]-1.5)
        for start in (0,APPROACH.length-4):
            entry=np.array(APPROACH.point(start))
            end=np.array(APPROACH.point(start+4))
            self.assertAlmostEqual(end[0]-entry[0],-4)
            self.assertAlmostEqual(end[2],entry[2])
    def test_two_stacked_archways_leave_the_last_turn_and_lower_road_open(self):
        import upper_way as u
        self.assertAlmostEqual(u.BASE_CENTRE,circles.street_radius(5))
        self.assertGreater(u.SILL-(u.BASE_SPRING+u.BASE_RADIUS),1.25)
        self.assertLess(u.UPPER_SPRING+u.UPPER_RADIUS+1,u.SOFFIT)
        crossed=0
        for t in np.linspace(u.ARC-5,u.LENGTH,240):
            for side in np.linspace(-u.HALF,u.HALF,13):
                x,y,z=u.station(t,side)
                if u.UPPER_BACK-.01<=z<=u.CHEEK_Z+.63:
                    # Full road width at the parapet. Leave clearance
                    # beneath the pier, including each projecting impost.
                    crossed+=1
                    self.assertLess(abs(x-u.UPPER_CENTRE),u.UPPER_RADIUS-.2)
                    self.assertLess(y+5.5,u.UPPER_SPRING)
                    self.assertGreater(y,u.SILL+1.25)
        self.assertGreater(crossed,200)

    def test_seven_towers_ring_the_citadel_wall_clear_of_neighbours(self):
        from city import wall_walk_clear
        _,record=citadel_works();towers=record['towers']
        self.assertEqual(len(towers),7)
        spires=[s for s in spire_layout() if s['level']==5]
        ramp=[ramp_path(6,t) for t in np.linspace(0,citadel.PORTAL_T,200)]
        angles=[t['angle'] for t in towers]
        for a,c in zip(angles,angles[1:]+[angles[0]+math.tau]):
            self.assertAlmostEqual(c-a,math.tau/7,places=10)
        self.assertEqual(sum(t['besideGate'] for t in towers),1)
        from city import healing_gardens, lodgings, facade
        nearby=[p for model in (lodgings.messengers(Batch,facade,roof),healing_gardens())
                for p in model.v if p[1]>HEIGHTS[5]+.05]
        for tower in towers:
            x,y,z=tower['position'];reach=tower['radius']+.7
            radius=math.hypot(x,z)
            # The sketch has all seven small circles inside the circumference.
            self.assertLess(radius+5.32,RADII[6])
            self.assertEqual(y,HEIGHTS[6])
            self.assertFalse(wall_walk_clear(6,tower['angle']))
            if tower['besideGate']:
                self.assertEqual(y,HEIGHTS[6])
                self.assertLess(x,citadel.GATEHOUSE_X[0])
                self.assertLess(abs(z)+reach,spur_width(x,y))
                gap=abs(z)-reach-citadel.GATEHOUSE_HALF
                self.assertTrue(0<gap<5)
                self.assertGreater(y,citadel.VAULT_TOP)
            elif spur_width(x,HEIGHTS[6])>0:
                self.assertGreater(abs(z),spur_width(x,HEIGHTS[6])+reach)
            for site in spires:  # free-standing tower radii are at most 3.2 m
                self.assertGreater(math.dist((x,z),(site['position'][0],site['position'][2])),reach+3.2+2)
            for px,_,pz in ramp:self.assertGreater(math.hypot(px-x,pz-z),reach+4.8+1.5)
            # Inspect the current wards and stables, including their galleries and roofs.
            self.assertGreater(min(math.hypot(x-u,z-v) for u,_,v in nearby),reach+1.5)
    def test_palace_axis_and_the_residences_clear_the_seventh_wall(self):
        import palace
        from city import citadel_kit
        plan=palace.precinct()
        self.assertLess(plan['residence'][0],plan['hall'][0])
        self.assertLess(plan['feastHall'][1],-17.2)
        self.assertTrue(-42.5 < plan['tower'][0] < 2.5)
        for loc in ('residence','tower','hall','whiteTree','fountain'):
            self.assertEqual(plan[loc][1],0)
        kit=citadel_kit()
        for model,(x,z) in [(citadel.kings_house(kit),plan['residence']),
                            (citadel.feast_hall(kit),plan['feastHall'])]:
            self.assertLess(max(math.hypot(x+dz,z-dx) for dx,_,dz in model.v),81.8)
        self.assertLess(max(plan['residence'][0]+dz for _,_,dz in citadel.kings_house(kit).v),-46.5)
    def test_court_paving_stays_inside_the_citadel_wall(self):
        b=tower_and_court();h=HEIGHTS[6]
        court=[b.v[i] for f,m in zip(b.f,b.m) if m=='paving' for i in f if abs(b.v[i][1]-(h+.25))<1e-6]
        self.assertGreater(len(court),90)
        self.assertLess(max(math.hypot(x,z) for x,_,z in court),RADII[6]-4+1e-6)
    def test_roof_slopes_face_outward(self):
        for hip in [False,True]:
            b=Batch();roof(b,10,14,16,5,hip)
            for f,m in zip(b.f,b.m):
                if m=='roof':self.assertGreater(normal([b.v[i] for i in f])[1],0)
    def test_arch_has_both_exposed_end_faces(self):
        b=Batch();b.arch((0,0,0),12,7,2,4)
        for f in b.f:
            p=np.array([b.v[i] for i in f]);n=normal(p)
            if np.ptp(p[:,2])<1e-8:self.assertGreater(n[2]*p[0,2],0)
    def test_tree_is_leafless(self):
        self.assertNotIn('leaves',white_tree().m)
    def test_mindolluin_backdrop_rises_past_the_shoulder_saddle(self):
        for z in np.linspace(-75,75,13):self.assertGreater(surface_height(-475,z),213.36)
        # Behind the prow the shoulder climbs to its own summit...
        heights=[terrain_height(x,0) for x in [-475,-540,-650,-760]]
        self.assertTrue(all(b>a for a,b in zip(heights,heights[1:])))
        # ...dips to a saddle, and Mindolluin rises beyond it.
        crest=lambda x:max(terrain_height(x,z) for z in range(-300,101,10))
        summit=max(crest(x) for x in range(-860,-679,20))
        saddle=min(crest(x) for x in range(-1060,-939,20))
        self.assertGreater(summit-saddle,60)
        heights=[saddle]+[crest(x) for x in [-1200,-1350,-1600]]
        self.assertTrue(all(b>a for a,b in zip(heights,heights[1:])))
    def test_ridge_crest_is_broken_inland_and_the_south_shoulder_stays_off_the_city(self):
        self.assertGreater(max(abs(ridge_crest_relief(x)) for x in range(-1000,-339,10)),25)
        self.assertTrue(all(citadel_shoulder(x,z)==0 for x in np.linspace(-170,0,18) for z in np.linspace(-300,300,31)))
    def test_nearest_buttresses_end_differently(self):
        # The nearest spur runs low and long to the plain south of the city...
        for (x,z),low,high in [((-700,1180),250,480),((-330,1560),80,230),((-150,1790),5,80)]:
            self.assertTrue(low<terrain_height(x,z)<high,(x,z,terrain_height(x,z)))
        # ...while the next ends high on the mountain in a steep nose.
        self.assertGreater(terrain_height(-2400,1230),220)
        self.assertLess(terrain_height(-2250,1600),20)
    def test_citadel_stands_free_of_the_mountain(self):
        # Revision 3019.17, ROTK V.1: the tombs stand "between the mountain and the
        # tower". Behind the Citadel nothing rises above the sixth circle until
        # Mindolluin's precipice, some 300 m west of the Citadel wall.
        for x in np.linspace(-88,-133,10):
            for z in np.linspace(-80,80,17):
                self.assertLess(surface_height(x,z),HEIGHTS[5])
        for x in np.linspace(-136,hill.ENCLOSURE_WEST,80):
            for z in (-20,0,20):
                self.assertLessEqual(surface_height(x,z),HEIGHTS[5])
        self.assertGreater(-RADII[6]-hill.ENCLOSURE_WEST,250)
        # Mindolluin's flank rises from the western end of the shoulder: steep, not
        # sheer, some 250 m within 150 m.
        self.assertGreater(surface_height(hill.ENCLOSURE_WEST-45,0)-hill.PAD_Y,80)
        self.assertGreater(surface_height(hill.ENCLOSURE_WEST-150,0)-hill.PAD_Y,250)
        for x in np.linspace(hill.ENCLOSURE_WEST-20,hill.ENCLOSURE_WEST-200,30):
            # No near-vertical face: under 75 degrees over any 8 m.
            self.assertLess(surface_height(x-8,0)-surface_height(x,0),8*3.7)
    def test_western_returns_meet_bedrock_across_the_whole_section(self):
        records=rear.contacts(surface_height)
        self.assertEqual(len(records),10)
        for record in records:
            i=record['level']-1
            r=RADII[i]
            angle=record['angle']
            self.assertTrue(circles.ARC < abs(angle) < math.pi)
            self.assertGreater(record['length'],100)
            for s in range(10,66,2):
                a=math.copysign(circles.ARC+s/r,angle)
                y=surface_height((r+1)*math.cos(a),(r+1)*math.sin(a))
                low=HEIGHTS[i-1] if i>0 else 0
                self.assertGreater(y,low-4.1)
                self.assertLess(y,low+13)
            for radius in np.linspace(r-7,r+1,33):
                x,z=radius*math.cos(angle),radius*math.sin(angle)
                self.assertGreater(surface_height(x,z),HEIGHTS[i]+circles.WALL_H[i]+2.73+1)
            for a in np.linspace(circles.ARC,abs(angle),41):
                self.assertGreater(hill.neck_e(r*math.cos(a),r*math.sin(math.copysign(a,angle))),0)
    def test_sixth_circle_and_citadel_close_behind_the_citadel(self):
        walls,_,_=city_walls(True);v=np.asarray(walls.v)
        r=np.hypot(v[:,0],v[:,2]);a=np.arctan2(v[:,2],v[:,0])
        rear=np.abs(np.abs(a)-math.pi)
        for radius,y in ((RADII[5],HEIGHTS[5]+8.4),(RADII[6],HEIGHTS[6]+7.18)):
            near=(np.abs(r-radius)<.05)&(np.abs(v[:,1]-y)<.05)
            # Wall tops run on behind the Citadel; the sixth leaves room for Fen Hollen.
            self.assertTrue(np.any(near&(rear>.04)&(rear<.3)),radius)
        _,record=citadel_works()
        # One tower behind the King's House. Equal spacing with a neighbour
        # at the east gate precludes an exactly west-centred tower.
        x,_,z=min(t['position'] for t in record['towers'])
        self.assertTrue(-RADII[6]+5.32<x<-75)
        self.assertLess(abs(z),18.)
    def test_fen_hollen_road_winds_down_westward_to_the_shoulder(self):
        # V.4: Fen Hollen is "in the rearward wall of the sixth circle"; a winding road
        # "descended in many curves" to the narrow land. V.1: the shoulder "rose to
        # the height of the fifth wall".
        self.assertEqual(hill.FEN_HOLLEN,math.pi)
        self.assertAlmostEqual(hill.STREET_Y,HEIGHTS[4]+circles.WALL_H[4])
        pts=hill.lane_points(1.0)
        self.assertAlmostEqual(pts[0][1],HEIGHTS[5]);self.assertAlmostEqual(pts[-1][1],hill.STREET_Y)
        self.assertAlmostEqual(pts[0][0],-RADII[5]-.6);self.assertAlmostEqual(pts[-1][0],hill.GATE_X+hill.GATE_HALF_T)
        self.assertTrue(all(q[0]<p[0] and q[1]<p[1] for p,q in zip(pts,pts[1:])))
        self.assertLess(hill.lane_grade(),.19)
        zs=[p[2] for p in pts]
        self.assertGreater(max(zs),8);self.assertLess(min(zs),-8)
        turns=sum(1 for a,b,c in zip(zs,zs[1:],zs[2:]) if (b-a)*(c-b)<0)
        self.assertGreaterEqual(turns,4)
        for x,y,z,tx,tz in pts:
            # The paving rests on its own ridge; the rock falls away beside its walls.
            self.assertLess(surface_height(x,z),y-.25)
            if x<-150:
                for side in (-1,1):
                    self.assertLess(surface_height(x,z+side*(hill.LANE_HALF+hill.LANE_WALL+10)),y-5)
    def test_fen_hollen_and_the_hallows_gate_are_shut(self):
        b=hallows();v=np.asarray(b.v);m=np.asarray(b.m)
        def leaves(x,y,mat,half):
            idx=[k for f,mm in zip(b.f,b.m) if mm==mat for k in f]
            p=v[idx]
            return np.any((np.abs(p[:,0]-x)<.5)&(p[:,1]<y)&(np.abs(p[:,2])<half))
        self.assertTrue(leaves(-132.0,HEIGHTS[5]+hill.DOOR_H+.01,'wood',hill.DOOR_HALF+.01))
        self.assertTrue(leaves(hill.GATE_X,hill.STREET_Y+hill.GATE_OPEN_H+.01,'verdigris',hill.GATE_OPEN_HALF+.01))
    def test_hill_patch_meets_the_coarse_terrain(self):
        x0,x1,z0,z1=HILL_BOUNDS
        for t in np.linspace(0,1,41):
            for x,z in [(x0+(x1-x0)*t,z0),(x0+(x1-x0)*t,z1),(x0,z0+(z1-z0)*t),(x1,z0+(z1-z0)*t)]:
                self.assertAlmostEqual(hill_patch_height(x,z),sample_grid_height(x,z,NEAR_BOUNDS,24,near_height),places=5)
    def test_silent_street_runs_walled_along_a_narrow_ridge(self):
        # Like the walled way to Gaztelugatxe: the street keeps to the crest, the
        # rock falls away beside its walls, and the tombs stand on platforms.
        for x in np.linspace(hill.STREET_EAST-1,hill.STREET_WEST+1,60):
            zc=hill.street_z(x)
            self.assertAlmostEqual(surface_height(x,zc),hill.PAD_Y,delta=.8)
            for o in np.linspace(-hill.STREET_HALF,hill.STREET_HALF,7):
                self.assertLess(surface_height(x,zc+o),hill.STREET_Y-.05)
        self.assertLess(surface_height(-270,hill.street_z(-270)+12),hill.PAD_Y-12)
        for x in np.linspace(-280,-340,4):
            for side in (-1,1):
                self.assertGreater(hill.PAD_Y-surface_height(x,hill.street_z(x)+side*50),40)
        for (x,z,w,d,_,yaw,(x0,x1,near,far)) in hill.tomb_sites():
            c,s=math.cos(yaw),math.sin(yaw)
            for lx in (-w/2,0,w/2):
                for lz in (-d/2,0,d/2):
                    px,pz=x+c*lx+s*lz,z-s*lx+c*lz
                    self.assertAlmostEqual(surface_height(px,pz),hill.PAD_Y,delta=.3)
                    self.assertTrue(x0<px<x1 and min(near,far)<pz<max(near,far))
        for x,z,w,d,_,yaw in (hill.KINGS,hill.STEWARDS):
            x0,x1,z0,z1=hill.WEST_ROCK
            self.assertTrue(x0<x-w/2 and x+w/2<x1 and z0<z-d/2 and z+d/2<z1)
            self.assertAlmostEqual(surface_height(x,z),hill.PAD_Y,delta=.05)
        self.assertIn('verdigris',hallows().m)
        self.assertGreaterEqual(len(hill.statue_sites()),8)
    def test_planting_has_nearby_groves_and_cultivated_orchards(self):
        plants=vegetation_layout()
        self.assertGreater(len(plants),1800)
        self.assertGreater(sum(math.hypot(p['position'][0],p['position'][2])<1000 for p in plants),350)
        self.assertGreater(sum(p['zone']=='orchard' for p in plants),450)
        self.assertEqual({p['kind'] for p in plants},{'pine','broad','cypress'})
    def test_landscape_trees_stand_on_the_mesh_and_clear_the_city_and_roads(self):
        for p in vegetation_layout():
            x,y,z=p['position']
            # Orchard rows on the outer plots approach the wall more
            # closely than the free-growing groves. Keep at least 76 m
            # clear even there, including the ride at the Great Gate.
            self.assertGreaterEqual(math.hypot(x,z),RADII[0]+76 if p['zone']=='outer fields' else 470)
            self.assertTrue(clear_of_roads(x,z,24.99))
            self.assertLess(abs(y-surface_height(x,z)),.065)
    def test_horses_graze_outside_the_city(self):
        state=random.getstate();horses=horse_layout()
        self.assertEqual(random.getstate(),state)
        self.assertGreaterEqual(len(horses),48)
        self.assertGreater(sum(math.hypot(h['position'][0],h['position'][2])<1500 for h in horses),3)
        self.assertEqual({h['coat'] for h in horses},{'bay','chestnut','grey','black'})
        self.assertEqual({h['pose'] for h in horses},{'grazing','standing'})
        counts=Counter((h['coat'],h['pose']) for h in horses)
        self.assertTrue(all(counts[coat,pose]>=3 for coat in ['bay','chestnut','grey','black'] for pose in ['grazing','standing']))
        plants=vegetation_layout();farms=farm_layout();walls=field_boundaries()
        for i,h in enumerate(horses):
            x,y,z=h['position']
            self.assertGreaterEqual(math.hypot(x,z),520)
            self.assertGreaterEqual(x,620);self.assertLessEqual(x,4600)
            self.assertLessEqual(abs(z),4400)
            self.assertTrue(clear_of_roads(x,z,24.99))
            self.assertLess(x,river_centre(z)-242)
            self.assertLess(abs(y-surface_height(x,z)),.001)
            slope=max(abs(surface_height(x+5,z)-surface_height(x-5,z)),abs(surface_height(x,z+5)-surface_height(x,z-5)))/10
            self.assertLessEqual(slope,.35)
            self.assertTrue(all(math.hypot(x-f['position'][0],z-f['position'][2])>24 for f in farms))
            self.assertTrue(all(not(abs(z-wz)<6 and wx-6<x<wx+length+18) for wx,wz,length in walls))
            self.assertTrue(all(math.hypot(x-p['position'][0],z-p['position'][2])>=3.5 for p in plants))
            for other in horses[i+1:]:
                self.assertGreaterEqual(math.hypot(x-other['position'][0],z-other['position'][2]),3)
    def test_fold_paths_stay_in_their_rotated_enclosures(self):
        farms=farm_layout()
        paths=[p for p in population_layout()['paths'] if p['id'].startswith('fold-')]
        self.assertGreater(len(paths),20)
        for path in paths:
            farm=farms[int(path['id'].split('-')[1])]
            fx,fy,fz=farm['position']
            c,s=math.cos(farm['yaw']),math.sin(farm['yaw'])
            sign=1 if farm['variant']%2==0 else -1
            for x,y,z in path['points']:
                u=sign*((x-fx)*c-(z-fz)*s)
                v=(x-fx)*s+(z-fz)*c
                self.assertTrue(.63<u<9.05 and 4.24<v<10.47)
                self.assertAlmostEqual(y,fy+.168,delta=.001)

    def test_horse_kit_stands_on_hooves(self):
        for coat in ['bay','chestnut','grey','black']:
            for pose in ['grazing','standing']:
                b=horse(Batch(),coat,pose)
                self.assertEqual(set(b.m),{'hide'})
                self.assertAlmostEqual(min(y for _,y,_ in b.v),0,places=6)
                withers=max(y for x,y,_ in b.v if -.21<=x<=.35)
                self.assertGreaterEqual(withers,1.48)
                self.assertLessEqual(withers,1.65)
                height=max(y for _,y,_ in b.v)
                if pose=='standing':self.assertGreater(height,1.75)
                else:self.assertLess(height,1.65)
    def test_rammas_remains_on_the_western_bank(self):
        for _,a,c in rammas_segments():
            for x,z in [a,c]:self.assertLessEqual(x,river_centre(z)-259.9)
    def test_osgiliath_ruins_stand_on_both_banks(self):
        sides=set()
        for x,z,w,d,_ in osgiliath_layout():
            distance=x-river_centre(z);sides.add(distance>0)
            for dz in [-d/2,d/2]:self.assertGreater(abs(x-river_centre(z+dz))-w/2,220)
        self.assertEqual(sides,{False,True})
    def test_banks_meet_water_and_cover_the_coarse_channel(self):
        self.assertLess(riverbank_height(178),-4.7)
        self.assertGreater(riverbank_height(191),-4.7)
        for z in np.linspace(-13000,13000,90):
            for distance in [178,191,220,270,330,450,525,650]:
                for side in [-1,1]:
                    x=river_centre(z)+side*distance*river_scale(z)
                    # The design profile ends 25 mm above the base grid.
                    # The chord joining two sections can fall either side
                    # of the curve. The visible height uses the higher mesh.
                    coarse=coarse_regional_height(x,z)
                    self.assertGreater(base_height(x,z),coarse)
                    self.assertGreaterEqual(surface_height(x,z),coarse)
                    if distance==650:self.assertAlmostEqual(base_height(x,z)-coarse,.025)

    def test_placement_follows_both_diagonals_on_the_anduin(self):
        # Exercise the full 35 km, at stations between the surveyed profiles.
        # Use two points strictly inside the triangles of each selected quad.
        for i in range(0,len(BANK_ROWS)-1,63):
            for side in (-1,1):
                a,b=[bank_section(z,side) for z in BANK_ROWS[i:i+2]]
                for j in (1,3,6,8,len(a)-2):
                    p,q,r,s=a[j],b[j],b[j+1],a[j+1]
                    if side<0:p,q,r,s=s,r,q,p
                    for tri in ([p,q,r],[p,r,s]):
                        x,y,z=np.array([.31,.28,.41])@np.array(tri)
                        self.assertAlmostEqual(bank_surface(x,z),max(y,coarse_regional_height(x,z)),places=6)

    def test_terrain_clears_first_circle_paving(self):
        for r in [25,90,190,240,265,280,300,312]:
            for a in np.linspace(-2.28,2.28,20):self.assertLess(terrain_height(r*math.cos(a),r*math.sin(a)),-.5)
        # On the apron beside the outer wall the plain stays open; the hill's foot
        # may only come down beside the level ends (within 60 m of their line).
        for r in [RADII[0]+6,RADII[0]+13,RADII[0]+20]:
            edge=2.28-math.asin(62/r)
            for a in np.linspace(-edge,edge,24):self.assertLess(terrain_height(r*math.cos(a),r*math.sin(a)),-.5)
    def test_near_terrain_edges_match_the_distant_grid(self):
        for z in np.linspace(-2800,2800,31):
            for x in [-3800,1400]:self.assertAlmostEqual(near_height(x,z),coarse_near_height(x,z),places=7)
        for x in np.linspace(-3800,1400,31):
            for z in [-2800,2800]:self.assertAlmostEqual(near_height(x,z),coarse_near_height(x,z),places=7)
    def test_house_footprints_do_not_intersect(self):
        houses=house_layout()
        def corners(a):
            x,_,z=a['position'];w,d,_=house_size(tuple(a['kit']));c,s=math.cos(a['yaw']),math.sin(a['yaw'])
            return [(x+c*u+s*v,z-s*u+c*v) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
        def overlaps(p,q):
            for shape in [p,q]:
                for i in range(2):
                    dx,dz=shape[i+1][0]-shape[i][0],shape[i+1][1]-shape[i][1];axis=(-dz,dx)
                    pp=[a*axis[0]+b*axis[1] for a,b in p];qq=[a*axis[0]+b*axis[1] for a,b in q]
                    if max(pp)<=min(qq) or max(qq)<=min(pp):return False
            return True
        for i,a in enumerate(houses):
            for j in range(i+1,len(houses)):
                b=houses[j]
                if a['level']!=b['level'] or math.dist(a['position'],b['position'])>24:continue
                # The smaller of the two chords must contain the entire
                # rectangular plot, including the two rear corners.
                self.assertFalse(overlaps(corners(a),corners(b)),f'House footprints {i}, {j}')
    def test_terraced_houses_stay_on_their_terraces_and_clear_of_works(self):
        houses=[a for a in house_layout() if a['level']<5]
        self.assertGreater(len(houses),450)
        for a in houses:
            k=a['level'];x,_,z=a['position'];w,d,_=house_size(tuple(a['kit']))
            c,s=math.cos(a['yaw']),math.sin(a['yaw'])
            for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
                px,pz=x+c*u+s*v,z-s*u+c*v;r=math.hypot(px,pz);ang=math.atan2(pz,px)
                self.assertGreater(r,RADII[k+1]-.05);self.assertLess(r,RADII[k]-circles.WALL_T+.05)
                self.assertFalse(circles.in_prow(px,pz,HEIGHTS[k]+4,5))
                for lo,hi in circles.spans_for(k,a['row']):
                    self.assertFalse(lo+1e-6<ang<hi-1e-6,(k,a['row'],ang,lo,hi))
            # Fronts keep the streets open between the rows.
            _,_,facing=circles.row_frame(k,a['row'])
            front=math.hypot(x+s*d/2*facing,z+c*d/2*facing)
            if facing>0:self.assertLessEqual(front,circles.row_front(k,a['row'])+.05)
            else:self.assertGreaterEqual(front,circles.row_front(k,a['row'])-.05)
    def test_first_circle_is_the_widest_with_several_streets(self):
        # ROTK V.4 and the reference articles: the first circle was the widest and
        # its many streets took the enemy's fire.
        widths=[RADII[k]-RADII[k+1] for k in range(6)]
        self.assertEqual(max(widths),widths[0]);self.assertGreater(widths[0],2*widths[1])
        streets=[circles.street_radius(0)]+[r for r,_ in circles.outer_streets(0)]
        self.assertGreaterEqual(len(streets),2)
        rows={a['row'] for a in house_layout() if a['level']==0}
        self.assertEqual(rows,{'outer','mid_out','mid_in','inner'})

if __name__=='__main__':unittest.main(verbosity=2)
