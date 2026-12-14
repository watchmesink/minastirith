"""Book V.1 describes a common paved square, flags, grass ride and wall."""
from pathlib import Path
import json
import math
import random
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'assets/source'))
from city import Batch, great_gate, roads_and_verges, surface_height
from geography import east_road, north_road
from ways import EDGE, HALF, RIDE, routes


def elevation(quad,x,z):
    a,h,c=quad[0]
    for k in (1,2):
        b,i,d=quad[k]
        p,j,q=quad[k+1]
        area=(b-a)*(q-c)-(p-a)*(d-c)
        if abs(area)<1e-8:continue
        u=((x-a)*(q-c)-(z-c)*(p-a))/area
        v=((z-c)*(b-a)-(x-a)*(d-c))/area
        if min(u,v,1-u-v)>=-1.e-5:return h+(i-h)*u+(j-h)*v
    return -math.inf


class Ways(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        road,cls.wall=Batch(),Batch()
        roads_and_verges(road,wall=cls.wall)
        cls.paving=[([road.v[k] for k in f],[road.uv[k] for k in f])
                    for f,m in zip(road.f,road.m) if m=='paving']
        cls.surfaces={}
        for b in (road,great_gate()):
            for f,m in zip(b.f,b.m):
                if m not in ('terrain','paving'):continue
                pts=[b.v[k] for k in f]
                x,_,z=zip(*pts)
                if min(x)>720 or min(z)>900 or max(z)<-900:continue
                for key in range(math.floor(min(z)/10),math.floor(max(z)/10)+1):
                    cls.surfaces.setdefault(key,[]).append(pts)
        cls.paths={}
        cls.actors=[]
        def save(k,path):
            cls.paths[k]=path
            return k
        routes(save,lambda kind,path,**k:cls.actors.append((kind,path,k)),surface_height,random.Random(33))

    def test_courses_follow_each_turn_without_flipping_or_opening_a_seam(self):
        def area(p,q,r):
            return (q[0]-p[0])*(r[-1]-p[-1])-(q[-1]-p[-1])*(r[0]-p[0])
        seams={}
        self.assertGreater(len(self.paving),7000)
        for xyz,uv in self.paving:
            for a,b,c in ((0,1,2),(2,3,0)):
                ratio=16*area(uv[a],uv[b],uv[c])/area(xyz[a],xyz[b],xyz[c])
                self.assertGreater(ratio,.84)
                self.assertLess(ratio,1.16)
            for pt,pair in zip(xyz,uv):
                self.assertEqual(seams.setdefault(pt,pair),pair)
        # One cut around each bend is shared by the quads on both sides.
        self.assertLess(len(seams),len(self.paving)*2+24)

    def test_first_turn_agrees_with_paving_and_riders(self):
        # The axial road leaving the forecourt used to change heading
        # abruptly by almost 19 degrees within a single paving segment.
        headings=[]
        for points,_ in self.paving:
            a,d,q,p=points
            if not (740<a[0]<1060 and abs(a[-1])<120):continue
            self.assertAlmostEqual(d[0],a[0])
            self.assertAlmostEqual((a[-1]+d[-1])/2,east_road(a[0]),places=4)
            self.assertAlmostEqual(d[-1]-a[-1],14.)
            headings.append(math.atan2(p[-1]-a[-1],p[0]-a[0]))
        self.assertGreater(len(headings),34)
        self.assertAlmostEqual(headings[0],0.)
        self.assertAlmostEqual(headings[-1],math.atan(-.34))
        self.assertLess(max(abs(b-a) for a,b in zip(headings,headings[1:])),math.radians(.8))
        data=Path(__file__).resolve().parents[1]/'public/population.json'
        path=next(r for r in json.loads(data.read_text())['paths'] if r['id']=='east-road')
        bend=[p for p in path['points'] if 740<p[0]<1060]
        self.assertGreater(len(bend),34)
        for x,y,z in bend:
            self.assertAlmostEqual(z,east_road(x),delta=.00051)
            self.assertAlmostEqual(y,surface_height(x,z)+.18,delta=.001)

    def test_both_directions_meet_the_paved_square(self):
        for sign in (-1,1):
            z=sign*EDGE
            x=north_road(z)
            for dx in (-HALF,0,HALF):
                for t in (z-.012,z+.012):
                    h=max(elevation(p,x+dx,t) for p in self.surfaces[math.floor(t/10)])
                    self.assertAlmostEqual(h,.035,places=4)
        self.assertTrue(all(x>north_road(z)+HALF+RIDE-.1 for x,y,z in self.wall.v if z<810))

    def test_loaded_traffic_and_riders_use_separate_lanes(self):
        for kind,path,params in self.actors:
            if path=='green-ride':self.assertEqual(kind,'rider')
            if path=='south-road':self.assertEqual(kind,'wain')
        for name,path in self.paths.items():
            for a,b in zip(path,path[1:]+path[:1]):
                for r in (0,.5):
                    x,y,z=[u+r*(v-u) for u,v in zip(a,b)]
                    side=x-north_road(z)
                    if name=='green-ride':
                        self.assertGreater(side,HALF+.92)
                        self.assertLess(side,HALF+RIDE-.92)
                    else:self.assertLess(abs(side),HALF-1.1)
                    h=max(elevation(p,x,z) for p in self.surfaces[math.floor(z/10)])
                    self.assertLess(abs(max(h,surface_height(x,z))-y),.05,(name,x,y,z))
