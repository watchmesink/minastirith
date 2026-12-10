"""Checks on editable geometry before GLB optimization."""
import sys,math,random,unittest
from pathlib import Path
import numpy as np
from collections import Counter
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch,HEIGHTS,RADII,GATES,roof,white_tree,house_layout,house,terrain_height,near_height,coarse_near_height,tower_and_court,rammas_segments,osgiliath_layout,river_centre,riverbank_height,coarse_regional_height,surface_height,vegetation_layout,clear_of_roads,horse,horse_layout,farm_layout,field_boundaries,ramp_path,HOUSE_KIT_COUNT
from city import SPUR_SECTIONS,PALACE_REAR_X,CLIFF_FRONT_X,PALACE_RIDGE,palace_ridge_point,palace_cliff
from city import palace_crest_relief,citadel_shoulder
from city import spire_layout,near_ramp,spur_width,city_walls,population_layout,stable_site,market_layout,FORT_SITES
from city import APPROACH,spur_portal,SPUR_PORTAL_RADIUS,citadel_works
from city import HILL_BOUNDS,NEAR_BOUNDS,hill_patch_height,sample_grid_height,hallows
import hill
from architecture import HOUSE_KITS
import citadel

def inside(quad,x,z):
    """Point-in-convex-polygon test on the horizontal plane."""
    signs=[(bx-ax)*(z-az)-(bz-az)*(x-ax) for (ax,_,az),(bx,_,bz) in zip(quad,np.roll(quad,-1,axis=0))]
    return all(s>=-1e-9 for s in signs) or all(s<=1e-9 for s in signs)

def normal(points):
    p=np.asarray(points);return np.cross(p,np.roll(p,-1,axis=0)).sum(axis=0)

class GeometryChecks(unittest.TestCase):
    def test_free_standing_towers_clear_houses_streets_ramps_and_gates(self):
        sites=spire_layout();houses=house_layout()
        self.assertGreaterEqual(len(sites),12)
        self.assertEqual({site['level'] for site in sites},set(range(6)))
        for site in sites:
            level=site['level'];x,y,z=site['position']
            self.assertAlmostEqual(y,HEIGHTS[level])
            radius=math.hypot(x,z);street=(RADII[level]+RADII[level+1])/2
            # Shaft, cornice and the 1.15 m flight sphere stay off the 10 m street.
            self.assertGreater(abs(radius-street),5+3.75+1.15)
            self.assertGreater(radius-RADII[level+1],3.75)
            self.assertFalse(near_ramp(level,x,z,20))
            self.assertGreaterEqual(abs(site['angle']-GATES[level])*radius,26)
            if SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0]:
                self.assertGreater(abs(z),spur_width(x,y)+14)
            for house_ in houses:
                if house_['level']!=level:continue
                dx,dz=x-house_['position'][0],z-house_['position'][2]
                c,s=math.cos(house_['yaw']),math.sin(house_['yaw'])
                w,d=HOUSE_KITS[house_['variant']][:2]
                self.assertFalse(abs(c*dx-s*dz)<w/2+3.75 and abs(s*dx+c*dz)<d/2+3.75)

    def test_wall_sentries_walk_on_top_of_open_wall_walks(self):
        walls,_=city_walls(True);vertices=np.asarray(walls.v)
        tops=[vertices[list(face)] for face,mat in zip(walls.f,walls.m) if len(face)==4]
        tops=[quad for quad in tops if np.ptp(quad[:,1])<1e-6]
        patrols=[p for p in population_layout()['paths'] if p['id'].startswith('wall-patrol-')]
        self.assertEqual({int(p['id'].split('-')[2]) for p in patrols},set(range(1,8)))
        checked=set()
        for path in patrols:
            level=int(path['id'].split('-')[2])-1;r=RADII[level]
            for x,y,z in path['points']:
                angle=math.atan2(z,x)
                # Inside the parapet (from r-1.05) and the round towers (from r-3.2).
                self.assertAlmostEqual(math.hypot(x,z),r-3.6,places=2)
                self.assertGreater(abs(angle-GATES[level])*r,17)
                self.assertLess(abs(angle),2.28-.1+1e-9)
                if SPUR_SECTIONS[0][0]<=r*math.cos(angle)<=SPUR_SECTIONS[-1][0]:
                    self.assertGreater(abs(r*math.sin(angle)),spur_width(r*math.cos(angle),HEIGHTS[level])+4.4)
            if level in checked:continue
            checked.add(level)
            # The sentry's feet rest on the highest horizontal surface beneath them.
            x,y,z=path['points'][len(path['points'])//4]
            below=[quad[0][1] for quad in tops if abs(quad[0][1]-y)<3 and inside(quad,x,z)]
            self.assertTrue(below,path['id']);self.assertAlmostEqual(max(below),y,places=2)

    def test_population_keeps_clear_of_modeled_herds_buildings_and_trees(self):
        data=population_layout();paths={path['id']:path['points'] for path in data['paths']}
        horses=horse_layout();farms=farm_layout();plants=vegetation_layout()
        # The herd is modeled in the vegetation asset; only paddock horses are animated.
        self.assertEqual(data['counts']['horse'],3)
        standing=[(a['kind'],paths[a['path']][0]) for a in data['agents'] if a['speed']==0]
        # Livestock, stall traders and shoppers, gate sentries and tree guards,
        # and the four Guards of the Citadel at its entrance and Seventh Gate.
        self.assertEqual(len(standing),52+9*3+8+4)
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
        stalls=market_layout();street=(RADII[2]+RADII[3])/2
        self.assertEqual(len(stalls),9)
        houses=[a for a in house_layout() if a['level']==2]
        for stall in stalls:
            sx,sy,sz=stall['position'];radius=math.hypot(sx,sz)
            self.assertEqual(sy,HEIGHTS[2]);self.assertGreater(sz,0)
            self.assertAlmostEqual(abs(radius-street),4.6,places=6)
            # The counter faces the street centre; walkers keep within 1.9 m of it.
            inward=-stall['side']
            self.assertGreater((math.sin(stall['yaw'])*sx+math.cos(stall['yaw'])*sz)/radius*inward,.999)
            self.assertFalse(near_ramp(2,sx,sz,20))
            for a in houses:
                dx,dz=sx-a['position'][0],sz-a['position'][2]
                c,s=math.cos(a['yaw']),math.sin(a['yaw']);w,d=HOUSE_KITS[a['variant']][:2]
                self.assertFalse(abs(c*dx-s*dz)<w/2+3 and abs(s*dx+c*dz)<d/2+2)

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
            radius=(RADII[level]+RADII[level+1])/2
            for x,y,z in paths[f'street-{level+1}']['points']:
                self.assertAlmostEqual(math.hypot(x,z),radius,places=2)
                self.assertAlmostEqual(y,HEIGHTS[level]-.045,places=3)
        route=paths['grand-route']['points']
        for level in range(5):
            point=route[2+level*68+19+24]
            expected=ramp_path(level+1,.5)
            self.assertAlmostEqual(point[0],expected[0],places=2)
            self.assertAlmostEqual(point[1],expected[1]-.045,places=3)
            self.assertAlmostEqual(point[2],expected[2],places=2)
        for identifier,path in paths.items():
            if identifier.startswith('farm-track-'):
                x,y,z=path['points'][0]
                self.assertAlmostEqual(y,surface_height(x,z)-.045,places=3)
    def test_seven_levels_and_published_heights(self):
        self.assertEqual(len(RADII),7);self.assertEqual(HEIGHTS[-1],213.36)
        self.assertTrue(all(RADII[i]>RADII[i+1] for i in range(6)))
        self.assertTrue(all(GATES[i]*GATES[i+1]<0 for i in range(1,5)))
        b=tower_and_court();tip=max(b.v[i][1] for f,m in zip(b.f,b.m) if m=='trim' for i in f)
        self.assertAlmostEqual(tip,304.8)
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
        # The rock is opened only behind the carved frontispiece.
        px,_,_=spur_portal();_,record=citadel_works()
        self.assertLess(record['portalX'][0],px-SPUR_PORTAL_RADIUS)
        self.assertGreater(record['portalX'][1],px+SPUR_PORTAL_RADIUS)
    def test_seven_towers_ring_the_citadel_wall_clear_of_neighbours(self):
        _,record=citadel_works();towers=record['towers']
        self.assertEqual(len(towers),7)
        spires=[s for s in spire_layout() if s['level']==5]
        ramp=[ramp_path(6,t) for t in np.linspace(0,citadel.PORTAL_T,200)]
        for tower in towers:
            x,y,z=tower['position'];reach=tower['radius']+.7
            radius=math.hypot(x,z)
            # The sentry walk at r-3.6 passes inside every tower.
            self.assertGreaterEqual(radius-tower['radius'],RADII[6]-3.2-1e-3)  # mm-rounded record
            self.assertGreater(abs(z),spur_width(x,HEIGHTS[6])+reach)
            for site in spires:  # free-standing tower radii are at most 3.2 m
                self.assertGreater(math.dist((x,z),(site['position'][0],site['position'][2])),reach+3.2+2)
            for px,_,pz in ramp:self.assertGreater(math.hypot(px-x,pz-z),reach+4.8+1.5)
            # Clear of the Houses of Healing on the sixth circle.
            self.assertTrue(x>1+reach+5 or z<78.5-reach-5)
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
    def test_shoulder_buries_the_south_face_but_not_the_hallows_cliff(self):
        # South of the palace ridge the slope climbs to a rock band below its edge,
        # so the ridge is the crest of a shoulder rather than a free-standing slab.
        # On the north it still stands as the cliff behind the Hallows.
        for x in np.linspace(-520,-300,12):
            south=palace_ridge_point(x,1,1);north=palace_ridge_point(x,-1,1)
            self.assertLess(south[1]-surface_height(x,south[2]+25),75)
            self.assertGreater(north[1]-surface_height(x,north[2]-25),110)
    def test_ridge_crest_is_broken_inland_and_unchanged_behind_the_hall(self):
        self.assertGreater(max(abs(palace_crest_relief(x)) for x in range(-1000,-339,10)),25)
        self.assertTrue(all(palace_crest_relief(x)==0 for x in np.linspace(-210,CLIFF_FRONT_X,40)))
        self.assertTrue(all(citadel_shoulder(x,z)==0 for x in np.linspace(-170,0,18) for z in np.linspace(-300,300,31)))
    def test_nearest_buttresses_end_differently(self):
        # The nearest spur runs low and long to the plain south of the city...
        for (x,z),low,high in [((-700,1180),250,480),((-330,1560),80,230),((-150,1790),5,80)]:
            self.assertTrue(low<terrain_height(x,z)<high,(x,z,terrain_height(x,z)))
        # ...while the next ends high on the mountain in a steep nose.
        self.assertGreater(terrain_height(-2400,1230),220)
        self.assertLess(terrain_height(-2250,1600),20)
    def test_flat_spur_ends_at_the_palace_instead_of_a_rear_shelf(self):
        self.assertLessEqual(PALACE_REAR_X-SPUR_SECTIONS[0][0],8)
        self.assertGreaterEqual(CLIFF_FRONT_X,PALACE_REAR_X)
        self.assertLessEqual(CLIFF_FRONT_X-PALACE_REAR_X,.3)
        self.assertTrue(all(a[1]>c[1] for a,c in zip(PALACE_RIDGE,PALACE_RIDGE[1:])))
    def test_cliff_contacts_palace_rear_up_to_the_roof(self):
        for u in [-.38,0,.38]:
            top=palace_ridge_point(CLIFF_FRONT_X,u,1)[1]
            self.assertGreater(top,258)
            for height in [213.36,240,252.36]:
                x,y,z=palace_ridge_point(CLIFF_FRONT_X,u,(height+12)/(top+12))
                self.assertAlmostEqual(y,height)
                self.assertAlmostEqual(x,CLIFF_FRONT_X)
        for u in np.linspace(-1,1,25):
            for v in np.linspace(0,1,25):
                self.assertLessEqual(palace_ridge_point(CLIFF_FRONT_X,u,v)[0],CLIFF_FRONT_X)
    def test_cliff_leaves_the_northern_hallows_terrace_clear(self):
        for x in np.linspace(-281,-84,31):
            for v in np.linspace(0,1,31):
                self.assertGreater(palace_ridge_point(x,-1,v)[2],-79)
    def test_western_cliff_cap_is_buried_in_mindolluin(self):
        for u in np.linspace(-1,1,25):
            for v in np.linspace(0,1,25):
                x,y,z=palace_ridge_point(PALACE_RIDGE[0][0],u,v)
                self.assertLess(y,surface_height(x,z)-5)
    def test_hill_patch_meets_the_coarse_terrain(self):
        x0,x1,z0,z1=HILL_BOUNDS
        for t in np.linspace(0,1,41):
            for x,z in [(x0+(x1-x0)*t,z0),(x0+(x1-x0)*t,z1),(x0,z0+(z1-z0)*t),(x1,z0+(z1-z0)*t)]:
                self.assertAlmostEqual(hill_patch_height(x,z),sample_grid_height(x,z,NEAR_BOUNDS,24,near_height),places=5)
    def test_rath_dinen_bridge_spans_an_open_ravine(self):
        crown=hill.SIXTH_Y-.06-hill.BRIDGE_DECK-1.3
        clear=[crown-max(surface_height(*hill.bridge_point(c,o)) for o in (-4,0,4)) for c,r in hill.bridge_arches()]
        self.assertTrue(all(c>8 for c in clear),clear)
        self.assertGreater(max(clear),50)
        # The deck clears the ground from Fen Hollen to the knoll.
        for s in np.linspace(0,hill.BRIDGE_LENGTH,145):
            for o in (-hill.BRIDGE_HALF,0,hill.BRIDGE_HALF):
                self.assertLess(surface_height(*hill.bridge_point(s,o)),hill.SIXTH_Y-.05)
    def test_silent_street_and_tombs_stand_on_level_rock(self):
        for (ax,az),(cx,cz) in zip(hill.STREET,hill.STREET[1:]):
            for t in np.linspace(0,1,15):
                self.assertAlmostEqual(surface_height(ax+(cx-ax)*t,az+(cz-az)*t),hill.PAD_Y,delta=.05)
        for x,z,w,d,_,yaw in hill.tomb_footprints():
            c,s=math.cos(yaw),math.sin(yaw)
            for lx in (-w/2,0,w/2):
                for lz in (-d/2,0,d/2):
                    self.assertAlmostEqual(surface_height(x+c*lx+s*lz,z-s*lx+c*lz),hill.PAD_Y,delta=.3)
        self.assertIn('verdigris',hallows().m)
    def test_hallows_spur_falls_to_the_plain_in_cliffs(self):
        for x in np.linspace(-290,-224,4):
            self.assertGreater(surface_height(x,-170)-surface_height(x,-250),80)
    def test_palace_cliff_is_a_closed_mesh(self):
        b=palace_cliff();edges=Counter()
        for f in b.f:
            points=[tuple(round(v,6) for v in b.v[i]) for i in f]
            self.assertGreater(np.linalg.norm(normal(points)),1e-6)
            for p,q in zip(points,points[1:]+points[:1]):
                edges[tuple(sorted((p,q)))]+=1
        self.assertTrue(all(count==2 for count in edges.values()))
    def test_planting_has_nearby_groves_and_cultivated_orchards(self):
        plants=vegetation_layout()
        self.assertGreater(len(plants),1800)
        self.assertGreater(sum(math.hypot(p['position'][0],p['position'][2])<1000 for p in plants),350)
        self.assertGreater(sum(p['zone']=='orchard' for p in plants),450)
        self.assertEqual({p['kind'] for p in plants},{'pine','broad','cypress'})
    def test_landscape_trees_stand_on_the_mesh_and_clear_the_city_and_roads(self):
        for p in vegetation_layout():
            x,y,z=p['position']
            self.assertGreaterEqual(math.hypot(x,z),470)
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
                    x=river_centre(z)+side*distance
                    self.assertLess(coarse_regional_height(x,z),surface_height(x,z))
                    if distance==650:self.assertAlmostEqual(surface_height(x,z)-coarse_regional_height(x,z),.025)
    def test_terrain_clears_first_circle_paving(self):
        for r in [25,90,190,285,350,400,420]:
            for a in np.linspace(-2.28,2.28,20):self.assertLess(terrain_height(r*math.cos(a),r*math.sin(a)),-.5)
    def test_near_terrain_edges_match_the_distant_grid(self):
        for z in np.linspace(-2800,2800,31):
            for x in [-3800,1400]:self.assertAlmostEqual(near_height(x,z),coarse_near_height(x,z),places=7)
        for x in np.linspace(-3800,1400,31):
            for z in [-2800,2800]:self.assertAlmostEqual(near_height(x,z),coarse_near_height(x,z),places=7)
    def test_house_footprints_do_not_intersect(self):
        houses=house_layout();dimensions={i:house(i,False)[1] for i in range(HOUSE_KIT_COUNT)}
        def corners(a):
            x,_,z=a['position'];w,d,_=dimensions[a['variant']];c,s=math.cos(a['yaw']),math.sin(a['yaw'])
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
                if a['level']!=b['level'] or math.dist(a['position'],b['position'])>22:continue
                self.assertFalse(overlaps(corners(a),corners(b)),f'House footprints {i}, {j}')

if __name__=='__main__':unittest.main(verbosity=2)
