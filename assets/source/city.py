"""Original parametric Minas Tirith, authored in metres without a DCC application.
Run: python3 assets/source/city.py. Reference authority: docs/REFERENCE-SPECIFICATION.md.
"""
import math
import json
import random
from bisect import bisect_right
import sys
import subprocess
import numpy as np
from pathlib import Path
from functools import lru_cache
from mesh import Vector, Geometry, Object, Collection, export_glb
from architecture import (HOUSE_KIT_COUNT, HOUSE_KITS, build_great_gate,
                          build_house, build_tower_and_court,
                          stable_yard, street_props)
from farms import farmstead
import fields, verges
import cooperage
import provisions
import ware
from banks import broken_bridge, causeway_fort, gate_vault, harlond_quays
from population import build_population
import ways
from tracery import round_light
import citadel
import upper_way
from street import market_stall, drinking_fountain, fountain_court, SQUARE
import circles
from circles import (RADII, HEIGHTS, GATES, ARC, SPUR_SECTIONS, WALL_H, spur_width, street_radius,
                     ramp_angles, ramp_radius, side, MARKET, outer_back, inner_front, round_towers)
from citadel import ApproachPath, PORTAL_T, PORTAL_FLOOR, HALF as APPROACH_HALF, WALL as APPROACH_WALL
from landforms import (MINDOLLUIN_PEAK, WHITE_MOUNTAINS_SPINE, terrain_noise,
                       white_mountains_height, ithilien_height, pelennor_height, northern_foothills, northern_gullies, southern_foothills, east_bank_height)
import hill
import mindolluin
import weathering
import rear
import rills
import lodgings
import loggias
import wards
import arcades
import carpentry
import kindreds
import masonry
import oriels
import posterns
from trees import tree
from garden_trees import tree as garden_tree
from banklots import town_plan as osgiliath_layout, volunteers
from osgiliath import waterfront
from fields import PLAN as FIELD_PLAN, pasture_rows
from geography import (river_centre, river_scale, east_road, north_road, harbour_road, gate_distance, rammas_segments,
                       HARLOND, OSGILIATH, SHINGLE_Z, PORT_Z, PORT_GATE, PORT_YAW, CAUSEWAY, ROAD_YAW,
                       NORTH_GATE, SOUTH_GATE, FORT_SITES, BOUNDS, WAY)
ROOT=Path(__file__).resolve().parents[2]
RAW=ROOT/'assets/source/exports'
RAW.mkdir(parents=True,exist_ok=True)
ONLY=set(sys.argv[sys.argv.index('--only')+1].split(',')) if '--only' in sys.argv else set()
random.seed(3019)
PI=math.pi
TAU=PI*2
# RADII, HEIGHTS, GATES, ARC and SPUR_SECTIONS live in circles.py (revision 3019.14).
CLEARING=RADII[0]+42     # the flattened apron around the walled sector
# Mindolluin's rock ridge, behind the precipice (revision 3019.17). Until 3019.16 it
# ran on as a closed mesh to the Tower Hall's rear wall; it is now terrain and ends
# in the precipice over the shoulder (hill.precipice_cap), so the Citadel stands free.
# X, crest elevation, north/south foot widths, north/south upper widths.
# The first section is buried in Mindolluin; the last lies beyond the precipice.
# Exact profile is reconstruction, not surveyed film geometry.
# The north feet are broad: the Hallows spur no longer stands against that flank.
RIDGE=[
    (-1080,710,260,370,135,205),(-740,650,330,305,125,175),
    (-540,535,320,250,96,135),
    (-410,470,290,210,82,115),(-320,395,230,174,66,96),
]
PALETTE = {
    'marble': (.9,.89,.82), 'hall_floor': (.96,.95,.87), 'vault': (.57,.43,.25),
    'statuary': (.82,.8,.72), 'basalt': (.073,.075,.078), 'jewel': (.7,.81,.92),
    'stone': (.72, .70, .64), 'trim': (.83, .81, .74),
    'roof': (.30, .34, .34), 'roof_warm': (.39, .29, .24),
    'dark': (.08, .095, .092), 'glass': (.075,.1,.115), 'wood': (.24, .18, .12),
    'metal': (.12, .15, .16), 'rock': (.40, .42, .39),
    'paving': (.57, .55, .48), 'terrain': (.60, .66, .45),
    'rill': (.11,.26,.25), 'water': (.15, .33, .34), 'leaves': (.21, .32, .18),
    'canopy': (.41,.53,.24), 'bough': (.45,.54,.26), 'bark': (.25, .22, .17), 'white_bark': (.81, .80, .72), 'black_marble': (.074,.075,.083),
    'high_track': (.49,.45,.38), 'young_leaf': (1,1,1),
    'garden': (.35, .43, .22), 'banner': (.10, .17, .19), 'mountain': (.54,.57,.55),
    'produce': (1, 1, 1), 'hide': (1, 1, 1), 'glaze': (1, 1, 1), 'gold': (.72, .55, .22), 'cloth': (.72, .69, .57),
    'white_banner': (.91, .90, .82), 'glow': (1, .69, .28), 'lamp': (.82, .64, .35),
    'anor': (.013,.014,.019), 'pearl': (.86,.92,.99), 'flame': (1, .74, .40), 'silver': (.86, .88, .90), 'patina': (.50, .60, .55),
    'verdigris': (.36, .52, .46), 'wall_dark': (.065, .077, .085),
}

def collection(name):
    return Collection(name)


def transform(p, origin=(0, 0, 0), yaw=0):
    x, y, z = p
    c, s = math.cos(yaw), math.sin(yaw)
    return (origin[0] + c * x + s * z, origin[1] + y, origin[2] - s * x + c * z)


class Batch:
    def __init__(self):
        self.v, self.f, self.m, self.uv, self.colors = [], [], [], [], []

    def face(self, pts, mat='stone', shade=1, uv=None):
        start = len(self.v)
        self.v.extend(pts)
        self.f.append(tuple(range(start, start + len(pts))))
        self.m.append(mat)
        self.colors.append(shade if isinstance(shade, tuple) else (shade, shade, shade, 1))
        if uv is None and mat=='wood' and len(pts)==4:
            uv=carpentry.board_uv(pts)
        if uv is None:
            a, b, c = (Vector(p) for p in pts[:3])
            normal = (b - a).cross(c - a)
            if normal.length<1e-8:
                normal=(Vector(pts[-2])-a).cross(Vector(pts[-1])-a)
            axis = max(range(3), key=lambda i: abs(normal[i]))
            div = 2 if 'roof' in mat else 4
            if mat in ('terrain', 'rock', 'mountain'):
                div = 24 if mat == 'terrain' else 12
            axes=(2,1) if axis==0 else (0,2) if axis==1 else (0,1)
            uv = [(p[axes[0]]/div,p[axes[1]]/div) for p in pts]
        self.uv.extend(uv)

    def glazing(self, pts, lit=False, shade=1, *, chamber=None):
        """Place a room behind an opening. The first edge is the sill.

        Reserve the upper half of the UV square for glass with a light
        behind it at dusk. This also works on the pointed lancet polygons.
        For panes sharing a chamber, the fourth colour byte stores its
        lamp strength (0–254). 255 leaves occupancy to the street shader.
        """
        if chamber is not None:
            if not 0<=chamber<=1:raise ValueError('Chamber light outside 0–1')
            lit=chamber>0
            shade=(shade,shade,shade,chamber*254/255)
        x, y, z = pts[0]
        dx, dz = pts[1][0]-x, pts[1][2]-z
        width2 = dx*dx+dz*dz
        height = max(q[1] for q in pts)-y
        uv = [(((a-x)*dx+(c-z)*dz)/width2, (.55 if lit else 0)+.45*(b-y)/height)
              for a,b,c in pts]
        self.face(pts,'glass',shade,uv)

    def quad(self, a, b, c, d, mat='stone', shade=1):
        self.face([a, b, c, d], mat, shade)

    def box(self, center, size, mat='stone', yaw=0, shade=1):
        x, y, z = (v / 2 for v in size)
        pts = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
        pts = [transform(p, center, yaw) for p in pts]
        for ids in [(0,3,2,1),(1,2,6,5),(4,5,6,7),(0,4,7,3),(3,7,6,2),(0,1,5,4)]:
            self.face([pts[i] for i in ids], mat, shade)

    def tube(self, a, b, r1, r2=None, mat='stone', segments=8, shade=1):
        a, b = Vector(a), Vector(b)
        if (b-a).length < .0001:
            return
        direction = (b-a).normalized()
        side = direction.cross(Vector((0,1,0)))
        if side.length < .01:
            side = direction.cross(Vector((1,0,0)))
        side.normalize()
        across = direction.cross(side).normalized()
        r2 = r1 if r2 is None else r2
        p, q = [], []
        for i in range(segments):
            v = side * math.cos(i*TAU/segments) + across * math.sin(i*TAU/segments)
            p.append(tuple(a + v*r1)); q.append(tuple(b + v*r2))
        for i in range(segments):
            j = (i+1)%segments
            self.quad(p[i], p[j], q[j], q[i], mat, shade)
        self.face(list(reversed(p)), mat, shade)
        self.face(q, mat, shade)

    def arch(self, center, width, spring, thickness, depth, yaw=0, mat='trim', steps=12):
        """Open semicircular voussoir vault: actual through-geometry."""
        r = width/2
        for i in range(steps):
            a, b = PI*i/steps, PI*(i+1)/steps
            pts=[]
            for z in [-depth/2, depth/2]:
                pts.extend([transform((math.cos(t)*rr, spring+math.sin(t)*rr, z), center, yaw) for rr,t in [(r,a),(r,b),(r+thickness,b),(r+thickness,a)]])
            self.face([pts[j] for j in [1,2,3,0]], mat)
            self.face([pts[j] for j in [7,6,5,4]], mat)
            for ids in [(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]:
                self.face([pts[j] for j in reversed(ids)],mat)

    def append(self, other, origin=(0,0,0), yaw=0, scale=(1,1,1), shade=1):
        start=len(self.v)
        self.v.extend(transform((p[0]*scale[0],p[1]*scale[1],p[2]*scale[2]),origin,yaw) for p in other.v)
        self.f.extend(tuple(start+i for i in f) for f in other.f)
        self.m.extend(other.m)
        self.uv.extend(other.uv)
        self.colors.extend((c[0]*shade,c[1]*shade,c[2]*shade,c[3]) for c in other.colors)

    def object(self, name, coll, smooth=False):
        obj=Object(name,Geometry(self,smooth))
        coll.objects.append(obj)
        return obj


def export(coll, filename):
    if ONLY and filename not in ONLY:return
    export_glb(coll, RAW/filename, PALETTE)



def strand(z, side):
    # The width of the waterway changes smoothly around shingle bars at
    # three scales. Leave the quays and the bridge in the original channel.
    wave=terrain_noise(z/173,8.3+side)*14+terrain_noise(z/46,5.2+side)*6.1
    wave+=terrain_noise(z/12+6,1.7+side)*2.9
    meander=1-hill.smoothstep(174,226,abs(z+11025))
    wave+=meander*(terrain_noise(z/4.47,1.17+side)*1.19+terrain_noise(z/1.77,3.28+side)*.51)
    return max(-23.6,min(23.6,wave))*hill.smoothstep(124,238,min(abs(z-PORT_Z),abs(z-OSGILIATH[1])))


def upper_plain(z):
    """Flat foreshore upstream of the last quay at Osgiliath (V.1).
    No surveyed cross section survives. The shallow grade preserves a
    view across the water even from a very low angle in the north house.
    """
    return hill.smoothstep(16090,16850,-z)


def riverbank_height(distance):
    profile=[(178,-5.2),(191,-4.68),(220,-2.1),(270,-.48),(330,.025),(525,.025)]
    if distance<178:return -10
    for (a,h),(c,hh) in zip(profile,profile[1:]):
        if a<=distance<=c:return h+(hh-h)*(distance-a)/(c-a)
    return .025


# Share the spacing and winding with the actual water and collision meshes.
# The analytic profile only supplies vertices, not intermediate heights.
BANK_ROWS=(*range(BOUNDS[2],-14990,32),*range(-14990,-11260,10),
           *range(-11260,-10790),*range(-10790,-9870,10),
           *range(-9870,-2050,31),*range(-2050,5990,13),*range(5990,BOUNDS[3],32),BOUNDS[3])


@lru_cache(maxsize=8192)
def bank_section(z,side):
    shore=strand(z,side)
    # On the west the graded tributaries cross the bank obliquely.
    # Without these extra knots a triangle may bridge the entire cut.
    xs=[145,170+shore,188+shore,191+shore,198+shore,208+shore,220+shore,253,270,330]
    xs+=([373,415,456,493,525,565,609,650] if side<0 else [525,650])
    result=[]
    for d in xs:
        x=river_centre(z)+side*d*river_scale(z)
        result.append((x,base_height(x,z),z))
    return tuple(result)


def bank_surface(x,z):
    """Section through the two triangles of each shingle quad.

    On the west bank the winding reverses and switches the diagonal.
    The coarse ground may break through the outer edge of a strip.
    """
    j=min(len(BANK_ROWS)-2,max(0,bisect_right(BANK_ROWS,z)-1))
    a,c=BANK_ROWS[j:j+2]
    t=(z-a)/(c-a)
    side=1 if x>river_centre(z) else -1
    near,far=bank_section(a,side),bank_section(c,side)
    h=coarse_regional_height(x,z)
    def section(p,q):
        return (p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]))
    inner=section(near[0],far[0])
    if side*(x-inner[0])<0:return h
    for i in range(1,len(near)):
        outer=section(near[i],far[i])
        if side*(x-outer[0])>0:
            inner=outer
            continue
        middle=section(near[i-1],far[i]) if side>0 else section(near[i],far[i-1])
        if side*(x-middle[0])<0:outer=middle
        else:inner=middle
        dx=outer[0]-inner[0]
        if abs(dx)<1.e-9:return max(h,inner[1])
        return max(h,inner[1]+(x-inner[0])*(outer[1]-inner[1])/dx)
    return h


def surface_height(x,z):
    # Allow for bends between successive banks in the coarse sector.
    h=bank_surface(x,z) if abs(x-river_centre(z))<665*river_scale(z) else base_height(x,z)
    return rills.with_banks(x,z,h)


def base_height(x,z):
    distance=abs(x-river_centre(z))/river_scale(z)
    # A decimal point on the last bank ring may round beyond 650 at x=18 km.
    if distance<=650+1e-8:
        coarse=coarse_regional_height(x,z)+.025
        shift=strand(z,1 if x>river_centre(z) else -1)*(1-hill.smoothstep(220,265,distance))
        edge=riverbank_height(distance-shift)
        # Hummocks, side channels and the transition from mud to grass.
        relief=terrain_noise(z/27+13,(distance-shift)/14)*.51+terrain_noise(z/11,distance/8)*.22
        relief*=hill.smoothstep(191,206,distance-shift)*(1-hill.smoothstep(217,248,distance-shift))
        if x<river_centre(z) and z<-16090:
            # Gravel on the inside of the bend, then a shallow, wet shelf.
            # Retain the same outline at the water's edge.
            flat=upper_plain(z)
            level=-4.68+.0066*(distance-shift-191)
            edge+=flat*(min(edge,level)-edge)
            relief*=1-.79*flat
        height=max(edge+relief,coarse)
        blend=max(0,min(1,(distance-525)/125))
        return max(coarse,rills.grade(x,z,height*(1-blend)+coarse*blend,bank=True))
    if hill_patch_contains(x,z):return hill_patch_height(x,z)
    if -3800<x<1400 and -2800<z<2800:return sample_grid_height(x,z,NEAR_BOUNDS,24,near_height)
    return coarse_regional_height(x,z)


def ridge_section(x):
    """Crest elevation and north/south foot and upper widths of the ridge at X."""
    for a,c in zip(RIDGE,RIDGE[1:]):
        if a[0]<=x<=c[0]:
            f=(x-a[0])/(c[0]-a[0])
            return [aa+(cc-aa)*f for aa,cc in zip(a[1:],c[1:])]
    raise ValueError('Ridge point outside authored sections')


def ridge_crest_relief(x):
    """Knolls and saddles that break the ridge's straight crest.

    West of the shoulder's summit the buried ridge is lowered beneath the saddle.
    """
    inland=hill.smoothstep(-210,-340,x)
    if inland<=0:return 0
    # Pointed knolls between broader saddles, at two scales.
    k=terrain_noise(x/112+2.7,5.9)
    knolls=46*max(0,k)**.8-24*max(0,-k)+15*terrain_noise(x/43+8,1.3)
    # West of the shoulder's summit the buried ridge dives under the saddle.
    return knolls*inland-150*hill.smoothstep(-830,-980,x)


def ridge_point(x,u,v):
    """A point on a cross-section of the ridge: u runs north/south, v foot to crest."""
    crest,nbase,sbase,ntop,stop=ridge_section(x)
    crest+=ridge_crest_relief(x)
    top_width=(ntop if u<0 else stop)*(1+.025*terrain_noise(x/36,2 if u<0 else 11))
    base_width=nbase if u<0 else sbase
    inland=max(0,min(1,(-x-160)/600))
    top=crest-(12+crest*.18)*abs(u)**(1.6-.48*inland)
    top+=(1-abs(u))*(terrain_noise(x/28,u*3)*7+terrain_noise(x/9,u*9)*2)
    y=-12+(top+12)*v
    z=-5+u*(base_width+(top_width-base_width)*v**.7)
    return (x,y,z)


def ridge_height(x,z):
    """The ridge as terrain: a rounded crest over steep, concave flanks."""
    if not RIDGE[0][0]<=x<=RIDGE[-1][0]:return 0
    crest,nbase,sbase,ntop,stop=ridge_section(x)
    crest+=ridge_crest_relief(x)
    north=z<-5
    top_width=(ntop if north else stop)*(1+.025*terrain_noise(x/36,2 if north else 11))
    base_width=nbase if north else sbase
    q=abs(z+5)
    inland=max(0,min(1,(-x-160)/600))
    edge=crest-(12+crest*.18)
    if q<=top_width:
        u=q/top_width
        return crest-(12+crest*.18)*u**(1.6-.48*inland)+(1-u)*(terrain_noise(x/28,u*3)*7+terrain_noise(x/9,u*9)*2)
    if q>=base_width:return 0
    return -12+(edge+12)*((base_width-q)/(base_width-top_width))**(1/.7)


def city_clearance(x,z):
    """Horizontal distance from the walled sector of the city and its apron."""
    radius=math.hypot(x,z);angle=abs(math.atan2(z,x))
    if angle<=ARC:return max(0,radius-CLEARING)
    ex,ez=math.cos(ARC),math.sin(ARC)
    px,pz=x,abs(z)
    t=max(0,min(CLEARING,px*ex+pz*ez))
    return math.hypot(px-ex*t,pz-ez*t)


CITADEL_SHOULDER_WEST=-1060   # buried in Mindolluin; the ridge starts at -1080
CITADEL_SHOULDER_EAST=-170    # the precipice (3019.17) cuts it well west of here


def citadel_shoulder(x,z):
    """The broad shoulder on the palace ridge's south side, away from the Hallows.

    The slope climbs to a broken band just below the ridge's south edge, so the
    ridge reads as the rock crest of a mountain shoulder rather than a slab
    standing on the hillside. Inland its flank reaches farther south and runs
    into the first foothill. The north (Hallows) side is left unchanged.
    """
    if not CITADEL_SHOULDER_WEST<x<CITADEL_SHOULDER_EAST or z<-80 or x>RIDGE[-1][0]:return 0
    crest,_,sbase,ntop,stop=ridge_section(x)
    crest+=ridge_crest_relief(x)
    edge=crest-(12+crest*.18)       # the ridge's south top edge, inland
    # The exposed rock band below that edge varies from about 10 m to 65 m.
    # Where the ridge leaves the summit's flank the band is narrow, so the
    # ridge rises out of the mountain instead of ending in a block.
    band=34+20*terrain_noise(x/97+5,3.3)+9*terrain_noise(x/31,8.1)
    emerge=hill.smoothstep(-640,-440,x)
    contact=edge-4-band*emerge+14*(1-emerge)   # buried by 10 m west of the emergence
    face=-5+stop+.2*(sbase-stop)    # the south face near the contact height
    s=z-face
    if s<0:
        # Under the ridge the ground stays inside the rock, clear of the north face.
        h=contact*hill.smoothstep(-5-.75*ntop,-5-.25*ntop,z)
        cover=hill.smoothstep(-560,-680,x)
        if cover>0:
            # Before the ridge emerges the summit's flank covers its rounded top.
            u=max(-1,min(1,(z+5)/(stop if z>-5 else ntop)))
            h=max(h,ridge_point(x,u,1)[1]+10-60*(1-cover))
    else:
        # The flank's reach grows inland, so its foot swings south-west into the
        # first foothill; near the city it is short and steep.
        reach=250+560*hill.smoothstep(-250,-1000,x)
        reach*=1+.16*terrain_noise(x/190+1,z/270+4)
        t=s/reach
        if t>=1:return 0
        # Steep below the band, easing into scree at the foot.
        h=contact*(1-t)**1.3
        # Gullies follow the fall line south; ribs stand between them. Outside
        # the 4 m hill patch they carry the flank's relief on their own.
        across=x/52+1.6*terrain_noise(x/230+3,z/310)
        gully=(1-abs(terrain_noise(across,z/260+2)))**3
        minor=(1-abs(terrain_noise(across*2.3+7,z/150-4)))**4
        rib=max(0,terrain_noise(across*1.4+3,z/120+9))**2
        h*=1-(.15*gully+.07*minor-.05*rib+.04*abs(terrain_noise(x/37,z/45)))*hill.smoothstep(20,90,s)
    # Fade toward the nose behind the hall and away from the city walls.
    h*=hill.smoothstep(CITADEL_SHOULDER_EAST,CITADEL_SHOULDER_EAST-110,x)
    h*=hill.smoothstep(25,170,city_clearance(x,z))
    return h


def mountain_shoulder(x,z):
    """The Hill of Guard joins a rising shoulder, without a meadow behind its prow."""
    # The saddle at -1000 and the summit at -770 separate the shoulder from
    # Mindolluin; the palace ridge emerges from the summit's eastern flank.
    profile=[(-2350,1780,1220),(-1790,1280,1000),(-1300,1120,870),
             (-1000,700,720),(-770,800,600),(-640,665,450),(-540,555,365),
             (-400,325,225),(-310,218,130),(-165,205,60)]
    if x<profile[0][0] or x>profile[-1][0]:return 0
    for (a,h,w),(c,hh,ww) in zip(profile,profile[1:]):
        if a<=x<=c:
            t=(x-a)/(c-a);height=h+(hh-h)*t;width=w+(ww-w)*t
            centre=-max(0,-x-430)*.095
            cross=(z-centre)/width
            # Long cuts descend along the flank; smaller fractures break up
            # the continuous shoulder that supports the palace buttress.
            cuts=abs(terrain_noise(x/84+terrain_noise(x/330,z/410)*1.8,z/245))
            detail=1-(.10*cuts+.05*abs(terrain_noise(x/39,z/61)))*min(1,abs(cross)*3)
            return height*max(0,1-abs(cross))**1.32*detail
    return 0


@lru_cache(maxsize=196608)
def bedrock(x,z):
    base = -3 + 2.8*math.sin(x/370)*math.cos(z/530) + 1.7*math.sin((x+z)/110)
    # Mindolluin's mass behind the city ends in the precipice over the shoulder
    # (revision 3019.17); east of it only its lower skirts remain.
    mass=max(white_mountains_height(x,z),mountain_shoulder(x,z),citadel_shoulder(x,z),ridge_height(x,z))
    cap=hill.precipice_cap(x,z)
    if cap is not None:mass=min(mass,cap)
    # Folded ribs on the crag above the saddle. Confine the shorter
    # wavelengths to its refined 8 m grid and preserve the ridge crown.
    if -1246<x<-599 and -516<z<540 and mass>78:
        depth=min(x+1246,-599-x,z+516,540-z)
        relief=hill.smoothstep(0.,98.,depth)*hill.smoothstep(78.,292.,mass)
        relief*=hill.smoothstep(24.,97.,abs(z+.095*(-x-430)))
        seam=x+.23*z+terrain_noise(x/172.,z/131.)*29.
        channels=abs(terrain_noise(seam/34.,z/125.+12.))
        shelves=terrain_noise(seam/66.,(z-.35*x)/23.)
        ribs=abs(terrain_noise(seam/17.-25.,z/49.))
        mass+=relief*(23.*(.38-channels)+6.6*shelves+7.*(.29-ribs))
    mass=mindolluin.outcrops(x,z,mindolluin.flanks(x,z,mass))
    h=max(base,mass,hill.skirts(x,z))
    radius=math.hypot(x,z);angle=abs(math.atan2(z,x))
    if x<0 and angle>ARC+.02:
        h=max(h,hill.cone_height(radius))
    fade=hill_patch_fade(x,z)
    if fade>0:
        relief=hill.hill_relief(x,z,h,fade)-h
        if angle<ARC and radius>RADII[0]+1:
            # In front of the walls the plain stays open. The Hallows spur and the
            # hill's relief, laid out around the 410 m city, fall to it within
            # about 45 m of the line of the level ends instead of crowding the wall.
            inside=radius*math.sin(ARC-angle)
            relief*=1-hill.smoothstep(0,45+15*terrain_noise(radius/55+4,7.3),inside)
        h+=relief
    h=max(h,ithilien_height(x,z),northern_foothills(x,z),southern_foothills(x,z))
    river=river_centre(z)
    d=abs(x-river)/river_scale(z)
    if d>820 and radius>402 and x>-650:
        # Lower folds on the cultivated western bank, then the distant
        # wooded uplands. Preserve the plain immediately under the walls.
        if x>=river:
            folds=east_bank_height(x,z,d)
        else:
            folds=pelennor_height(x,z)*hill.smoothstep(820,1650,d)
            # The Anduin turns sharply west below the city. True lateral
            # distance to its banks is much smaller than the X separation.
            # Ease the river terraces into a low alluvial shelf there.
            # From the first floor of the north guest house the valley
            # opens over Anduin (V.1). Upstream, recede into the shallow
            # alluvial plain instead of extending the high terraces as
            # far as the northern boundary. Keep the mapped river course.
            # The alluvial flats run well past the causeway (V.1).
            # Osgiliath at the great bend can be recognized all the way
            # from the stone seat at the eastern end of the battlement.
            flats=hill.smoothstep(7350,10600,x)*hill.smoothstep(4980,9150,-z)
            # The low terrace continues downstream around the elbow
            # of the Anduin. Measure its width across the channel rather
            # than along the X axis, which is nearly parallel here.
            flats=max(flats,hill.smoothstep(8750,11650,x)*hill.smoothstep(4700,2150,d))
            shelf=4+.023*d-flats*(1.31+.0178*d)
            folds=shelf*math.tanh(folds*(.3+.28*hill.smoothstep(1330,3350,abs(z)))/shelf)
        # Shallow alluvial flats at the northern and southern ends of
        # the enclosed Pelennor. The distant hills continue beyond them.
        if x<river:
            folds*=hill.smoothstep(235,1070,abs(abs(z)-5660))
            if north_road(820)<x<PORT_GATE[0]:
                folds*=hill.smoothstep(68,390,abs(z-harbour_road(x)))
        h=max(h,folds)
    # The coarse regional grid stays beneath the separately authored riverbanks.
    # This prevents coarse triangles from protruding through the water surface.
    if d<346:h=-17
    elif d<525:h=min(h,-17*(525-d)/179)
    if x<river and z<-16090 and d<5450:
        # Let the margin of the main terrain mesh fall away too. The two
        # overlapping sections share control points only out to 650 m.
        shelf=-4.68+.00635*(d-191)
        h+=upper_plain(z)*(1-hill.smoothstep(2720,5450,d))*(min(h,shelf)-h)
    if angle<ARC+.04 and radius<CLEARING:
        if fade>.99 and angle>ARC+.002:
            # The 4 m patch meets the level ends without the coarse grid's
            # 6 m slot; beyond the outer wall it eases into the apron ramp.
            if radius>RADII[0]+1:
                ramp=-2+(max(h,-2)+2)*hill.smoothstep(RADII[0]+6,CLEARING,radius)
                h=ramp+(h-ramp)*hill.smoothstep(ARC,ARC+.12,angle)
        elif fade>.99 and radius>RADII[0]+1:
            # Beside the outer wall the hill slopes down to its foot, not into a pit.
            h=-2+(max(h,-2)+2)*hill.smoothstep(RADII[0]+6,CLEARING,radius)
        else:
            h=-2.0
    if fade>.99 and angle>ARC:
        h=rear.footing(radius,angle,h,z)
    if RADII[0]-5<x<RADII[0]+68 and abs(z)<36:
        h=-1.0
    return h


NEAR_BOUNDS=(-3800,1400,-2800,2800)
NEAR_CELLS=(int((NEAR_BOUNDS[1]-NEAR_BOUNDS[0])/24),int((NEAR_BOUNDS[3]-NEAR_BOUNDS[2])/24))
NEAR_DX=(NEAR_BOUNDS[1]-NEAR_BOUNDS[0])/NEAR_CELLS[0]
NEAR_DZ=(NEAR_BOUNDS[3]-NEAR_BOUNDS[2])/NEAR_CELLS[1]
# The Hill of Guard is sampled at 4 m inside whole 24 m cells. The adjacent
# cells are split at every patch edge vertex (see terrain_cuts below).
HILL_CELLS=(134,157,99,134)
HILL_SPLIT=6
# Include the summit and the saddle between the two upper buttresses.
# This removes the former strip of coarse triangles across their skyline.
CRAG_CELLS=(53,133,25,188)
CRAG_SPLIT=3
HILL_BOUNDS=(NEAR_BOUNDS[0]+HILL_CELLS[0]*NEAR_DX,NEAR_BOUNDS[0]+HILL_CELLS[1]*NEAR_DX,
             NEAR_BOUNDS[2]+HILL_CELLS[2]*NEAR_DZ,NEAR_BOUNDS[2]+HILL_CELLS[3]*NEAR_DZ)
HILL_STEP=(NEAR_DX/HILL_SPLIT,NEAR_DZ/HILL_SPLIT)
HILL_COUNT=((HILL_CELLS[1]-HILL_CELLS[0])*HILL_SPLIT,(HILL_CELLS[3]-HILL_CELLS[2])*HILL_SPLIT)


@lru_cache(maxsize=1)
def erosion():
    return weathering.channels(bedrock,NEAR_BOUNDS[0],NEAR_BOUNDS[2],NEAR_DX,NEAR_DZ,CRAG_SPLIT)


@lru_cache(maxsize=196608)
def terrain_height(x,z):
    h=bedrock(x,z)
    if weathering.contains(x,z):
        h+=erosion()(x,z)
    # Cut the named streams last, keeping both graded banks in place.
    return rills.grade(x,z,h)


def hill_patch_contains(x,z):
    return HILL_BOUNDS[0]<=x<=HILL_BOUNDS[1] and HILL_BOUNDS[2]<=z<=HILL_BOUNDS[3]


def hill_patch_fade(x,z):
    """1 well inside the patch, 0 at its edge; the eastern edge lies inside the city."""
    if not hill_patch_contains(x,z):return 0
    edge=min(x-HILL_BOUNDS[0],z-HILL_BOUNDS[2],HILL_BOUNDS[3]-z)
    return hill.smoothstep(0,hill.PATCH_FADE,edge)


@lru_cache(maxsize=None)
def hill_vertex(i,j):
    """Patch vertex height; edge vertices follow the coarse triangle edges."""
    x=HILL_BOUNDS[0]+i*HILL_STEP[0];z=HILL_BOUNDS[2]+j*HILL_STEP[1]
    nx,nz=HILL_COUNT
    if i in (0,nx) or j in (0,nz):
        if i in (0,nx):
            k=j//HILL_SPLIT;f=(j-k*HILL_SPLIT)/HILL_SPLIT
            a=near_height(x,HILL_BOUNDS[2]+k*NEAR_DZ);c=near_height(x,HILL_BOUNDS[2]+min(k+1,HILL_CELLS[3]-HILL_CELLS[2])*NEAR_DZ)
        else:
            k=i//HILL_SPLIT;f=(i-k*HILL_SPLIT)/HILL_SPLIT
            a=near_height(HILL_BOUNDS[0]+k*NEAR_DX,z);c=near_height(HILL_BOUNDS[0]+min(k+1,HILL_CELLS[1]-HILL_CELLS[0])*NEAR_DX,z)
        return a+(c-a)*f
    return near_height(x,z)


def hill_split(i,j):
    """Each 4 m cell is cut along the diagonal that keeps crests and clefts sharp."""
    h00,h01,h11,h10=hill_vertex(i,j),hill_vertex(i,j+1),hill_vertex(i+1,j+1),hill_vertex(i+1,j)
    return abs(h00-h11)<=abs(h01-h10)


def hill_patch_height(x,z):
    nx,nz=HILL_COUNT
    fx=(x-HILL_BOUNDS[0])/HILL_STEP[0];fz=(z-HILL_BOUNDS[2])/HILL_STEP[1]
    i=max(0,min(nx-1,int(fx)));j=max(0,min(nz-1,int(fz)))
    u,v=fx-i,fz-j
    h00,h01,h11,h10=hill_vertex(i,j),hill_vertex(i,j+1),hill_vertex(i+1,j+1),hill_vertex(i+1,j)
    if hill_split(i,j):
        return h00*(1-v)+h01*(v-u)+h11*u if v>=u else h00*(1-u)+h11*v+h10*(u-v)
    # Diagonal from (0,1) to (1,0).
    return h01*v+h10*u+h00*(1-u-v) if u+v<=1 else h11*(u+v-1)+h01*(1-u)+h10*(1-v)


def hill_point(i,j):
    return HILL_BOUNDS[0]+i*HILL_STEP[0],hill_vertex(i,j),HILL_BOUNDS[2]+j*HILL_STEP[1]


def hill_patch_mesh(b):
    nx,nz=HILL_COUNT
    P=hill_point
    c=(.89,.94,.88,1)
    for j in range(nz):
        for i in range(nx):
            p0,p1,p2,p3=P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)
            if hill_split(i,j):
                b.face([p0,p1,p2],'terrain',c);b.face([p0,p2,p3],'terrain',c)
            else:
                b.face([p0,p1,p3],'terrain',c);b.face([p1,p2,p3],'terrain',c)


NORTH_SPLIT=7
NORTH_GRID=(-3800,1400,BOUNDS[2],-2800)


@lru_cache(maxsize=None)
def ridge_grids(step,extent,seedbed=False):
    """Local refinements as (first column, end, first row, end, split).

    Regions are separated by at least one base cell. Its sides are split
    to join the refined patch at every knot, as are the sector seams.
    """
    if step==24 and extent==NEAR_BOUNDS:return ((*CRAG_CELLS,CRAG_SPLIT),)
    x0,x1,z0,z1=extent
    if step!=145 or extent==NEAR_BOUNDS or (z0>=2800 and x0<0):return ()
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    dx,dz=(x1-x0)/nx,(z1-z0)/nz
    def col(x):return max(1,min(nx-1,int((x-x0)/dx)))
    def row(z):return max(1,min(nz-1,int((z-z0)/dz)))
    if x0>=0:
        # Behind Osgiliath a second group of ridges meets the eastern
        # sightline at Z = -19.9 km. The telephoto lens resolves its
        # skyline from the projecting bastion at the top of the city.
        if z1<0:
            return ((col(19070),col(26670),row(-18090),row(-6090),3),
                    (col(21280),col(26670),1,row(-18420),8))
        if z0<0:return ((col(8730),col(20830),1,nz-1,2),)
        # The westernmost of the three hills rises above the Harlond.
        # Follow the long spur out from the far bank through the saddle.
        return ((col(3210),col(19460),1,nz-1,3),)
    # Successive snow peaks to the west, then the wooded folds behind
    # the northern road. No change to the river, its tributaries or farms.
    if not seedbed and extent==NORTH_GRID:
        # At the head of the northern valley, resolve the shorter spurs
        # and folds behind the Hill of Guard. The row left between the
        # two grids is stitched to the boundary knots on both sides.
        join=row(-5670)
        return ((1,col(-567),row(-9940),join-1,3),
                (1,col(-567),join,nz-1,NORTH_SPLIT))
    xlo=-10300 if z1>0 else -7920
    return ((col(xlo),col(-567),row(-9940),row(2420),4 if z1>0 else 3),)


def subdivision(grids,i,j):
    for a,b,c,d,k in grids:
        if a<=i<b and c<=j<d:return k
    return 1


def seed_height(x,z):
    return rills.grade(x,z,bedrock(x,z))


@lru_cache(maxsize=98304)
def crag_point(i,j,step,extent,k,seedbed=False):
    x0,x1,z0,z1=extent
    x=x0+(x1-x0)/int((x1-x0)/step)*(i/k)
    z=z0+(z1-z0)/int((z1-z0)/step)*(j/k)
    if seedbed and step==24:return x,seed_height(x,z),z
    h=(near_height if step==24 else terrain_height)(x,z)
    if extent==NORTH_GRID and k==NORTH_SPLIT:h=northern_gullies(x,z,h)
    return x,h,z


def crag_triangles(i,j,step,extent,k,seedbed=False):
    # Keep placement, collision and the visible ridge on identical faces.
    p=crag_point(i,j,step,extent,k,seedbed);q=crag_point(i,j+1,step,extent,k,seedbed)
    r=crag_point(i+1,j+1,step,extent,k,seedbed);s=crag_point(i+1,j,step,extent,k,seedbed)
    return ((p,q,r),(p,r,s)) if abs(p[1]-r[1])<abs(s[1]-q[1]) else ((p,q,s),(q,r,s))


def sample_grid_height(x,z,extent,step=145,height_function=None,seedbed=False):
    x0,x1,z0,z1=extent
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    dx,dz=(x1-x0)/nx,(z1-z0)/nz
    xi=max(0,min(nx-1,int((x-x0)/dx)));zi=max(0,min(nz-1,int((z-z0)/dz)))
    a,c=x0+xi*dx,z0+zi*dz;u=(x-a)/dx;v=(z-c)/dz
    sample=height_function or (seed_height if seedbed and step==24 else terrain_height)
    h00,h01,h11,h10=sample(a,c),sample(a,c+dz),sample(a+dx,c+dz),sample(a+dx,c)
    grids=ridge_grids(step,extent,seedbed)
    if grids:
        triangles=None
        split=subdivision(grids,xi,zi)
        if split>1:
            i=xi*split+min(split-1,max(0,int(u*split)))
            j=zi*split+min(split-1,max(0,int(v*split)))
            triangles=crag_triangles(i,j,step,extent,split,seedbed)
        elif cuts:=terrain_cuts(step,extent,seedbed).get((xi,zi)):
            # A cell can have extra vertices on two edges. Use the same
            # split as the mesh for both vegetation and road placement.
            pts=[(a,h00,c),(a,h01,c+dz),(a+dx,h11,c+dz),(a+dx,h10,c)]
            triangles=split_terrain_cell(pts,cuts)
        if triangles:
            for p,q,r in triangles:
                ex,ez=q[0]-p[0],q[2]-p[2]
                fx,fz=r[0]-p[0],r[2]-p[2]
                det=ex*fz-ez*fx
                wq=((x-p[0])*fz-(z-p[2])*fx)/det
                wr=(ex*(z-p[2])-ez*(x-p[0]))/det
                if min(wq,wr,1-wq-wr)>=-1e-8:
                    return p[1]*(1-wq-wr)+q[1]*wq+r[1]*wr
    return h00*(1-v)+h01*(v-u)+h11*u if v>=u else h00*(1-u)+h11*v+h10*(u-v)


def coarse_near_height(x,z):
    return sample_grid_height(x,z,NEAR_BOUNDS)


def coarse_regional_height(x,z):
    xs=[BOUNDS[0],-3800,1400,BOUNDS[1]];zs=[BOUNDS[2],-2800,2800,BOUNDS[3]]
    i=next((i for i in range(3) if xs[i]<=x<=xs[i+1]),2)
    j=next((j for j in range(3) if zs[j]<=z<=zs[j+1]),2)
    return sample_grid_height(x,z,(xs[i],xs[i+1],zs[j],zs[j+1]))


def near_height(x,z):
    h=terrain_height(x,z)
    distance=min(x+3800,1400-x,z+2800,2800-z)
    if distance<115:
        f=max(0,min(1,distance/115));f=f*f*(3-2*f)
        return coarse_near_height(x,z)*(1-f)+h*f
    return h


@lru_cache(maxsize=None)
def terrain_cuts(step,extent,seedbed=False):
    """Extra edge vertices per cell, shared across every terrain resolution.

    The near grid has 216 × 233 cells and its distant replacement 35 × 38.
    Neither evenly divides the other. Both meshes and the outside sectors
    need the union of their edge points, even when a point is collinear.
    Edge numbers run clockwise from the western edge in the XZ plane.
    """
    x0,x1,z0,z1=extent
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    left,right,bottom,top=NEAR_BOUNDS
    cuts={}
    def add(i,j,side,p):
        cuts.setdefault((i,j),{}).setdefault(side,[]).append(p)

    # Integer arithmetic skips shared endpoints without rounding or slivers.
    def knots(count,neighbour):
        for k in range(1,neighbour):
            index,rem=divmod(k*count,neighbour)
            if rem:yield index,k/neighbour

    fine=extent==NEAR_BOUNDS and step==24
    other_x,other_z=(int((right-left)/145),int((top-bottom)/145)) if fine else NEAR_CELLS
    # The coarse knots are actual regional vertices. Evaluate them directly
    # to avoid tiny interpolation residuals where the plain is exactly zero.
    knot_height=terrain_height if fine else coarse_near_height
    if (z0,z1)==(bottom,top):
        for x,i,side in [(x0,0,0),(x1,nx-1,2)]:
            if x not in (left,right):continue
            for j,t in knots(nz,other_z):
                z=z0+t*(z1-z0)
                add(i,j,side,(x,knot_height(x,z),z))
    if (x0,x1)==(left,right):
        for z,j,side in [(z0,0,3),(z1,nz-1,1)]:
            if z not in (bottom,top):continue
            for i,t in knots(nx,other_x):
                x=x0+t*(x1-x0)
                add(i,j,side,(x,knot_height(x,z),z))

    for a,b,c,d,k in ridge_grids(step,extent,seedbed):
        for j in range(c,d):
            for v in range(1,k):
                add(a-1,j,2,crag_point(a*k,j*k+v,step,extent,k,seedbed))
                add(b,j,0,crag_point(b*k,j*k+v,step,extent,k,seedbed))
        for i in range(a,b):
            for u in range(1,k):
                add(i,c-1,1,crag_point(i*k+u,c*k,step,extent,k,seedbed))
                add(i,d,3,crag_point(i*k+u,d*k,step,extent,k,seedbed))
    if fine:
        a,b,c,d=HILL_CELLS
        for u,i,side in [(0,a-1,2),(HILL_COUNT[0],b,0)]:
            for v in range(HILL_COUNT[1]):
                if v%HILL_SPLIT:
                    add(i,c+v//HILL_SPLIT,side,hill_point(u,v))
        for v,j,side in [(0,c-1,1),(HILL_COUNT[1],d,3)]:
            for u in range(HILL_COUNT[0]):
                if u%HILL_SPLIT:
                    add(a+u//HILL_SPLIT,j,side,hill_point(u,v))
    return cuts


def split_terrain_cell(pts,cuts):
    """Keep the original diagonal. Split only triangles touching a seam."""
    triangles=[(pts[0],pts[1],pts[2]),(pts[0],pts[2],pts[3])]
    for side,extra in cuts.items():
        a,b=pts[side],pts[(side+1)%4]
        # At corners two edges of the same original triangle may be split.
        triangle=next(t for t in triangles if a in t and b in t)
        triangles.remove(triangle)
        apex=triangle[(triangle.index(a)+2)%3]
        edge=[a,*(reversed(extra) if side>=2 else extra),b]
        triangles.extend((p,q,apex) for p,q in zip(edge,edge[1:]))
    return triangles


def terrain_mesh(step=145, extent=tuple(BOUNDS)):
    b=Batch();x0,x1,z0,z1=extent
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    dx,dz=(x1-x0)/nx,(z1-z0)/nz
    fine=extent==NEAR_BOUNDS and step==24
    if fine:hill_patch_mesh(b)
    grids=ridge_grids(step,extent)
    cuts=terrain_cuts(step,extent)
    height=near_height if fine else terrain_height
    # Reuse each row of samples along with the exact edge coordinates.
    def row(j):
        z=z0+j*dz
        return [(x,height(x,z),z) for x in (x0+i*dx for i in range(nx+1))]
    lower=row(0)
    for zi in range(nz):
        upper=row(zi+1)
        for xi in range(nx):
            if fine and HILL_CELLS[0]<=xi<HILL_CELLS[1] and HILL_CELLS[2]<=zi<HILL_CELLS[3]:continue
            split=subdivision(grids,xi,zi)
            if split>1:
                for j in range(zi*split,(zi+1)*split):
                    for i in range(xi*split,(xi+1)*split):
                        for triangle in crag_triangles(i,j,step,extent,split):
                            b.face(triangle,'terrain',(.89,.94,.88,1))
                continue
            pts=[lower[xi],upper[xi],upper[xi+1],lower[xi+1]]
            for triangle in split_terrain_cell(pts,cuts.get((xi,zi),{})):
                b.face(triangle,'terrain',(.89,.94,.88,1))
        lower=upper
    return b


def outer_terrain():
    b=Batch()
    xs=[BOUNDS[0],-3800,1400,BOUNDS[1]];zs=[BOUNDS[2],-2800,2800,BOUNDS[3]]
    for i in range(3):
        for j in range(3):
            if i==1 and j==1:continue
            b.append(terrain_mesh(145,(xs[i],xs[i+1],zs[j],zs[j+1])))
    return b


def radial(r,a,y):
    return (r*math.cos(a),y,r*math.sin(a))


def ring_floor(b,r,inner,y,bottom,mat='paving',segments=176):
    for j in range(segments):
        a=-ARC+2*ARC*j/segments;c=-ARC+2*ARC*(j+1)/segments
        b.quad(radial(inner,a,y),radial(inner,c,y),radial(r,c,y),radial(r,a,y),mat)
        b.quad(radial(r,a,bottom),radial(r,a,y),radial(r,c,y),radial(r,c,bottom),'stone',.91)
    for a in [-ARC,ARC]:
        pts=[radial(inner,a,bottom),radial(r,a,bottom),radial(r,a,y),radial(inner,a,y)]
        b.face(pts if a==ARC else list(reversed(pts)),'rock')


def citadel_wall(b,solid,quarters=None):
    """The seventh wall, closed behind the Tower Hall since revision 3019.17; its
    gatehouse and seven towers are in citadel.py."""
    r,h,gate=RADII[6],HEIGHTS[6],GATES[6]
    bottom=HEIGHTS[5]-.3;wall_h=WALL_H[6]
    # The High Court (including its collider) has an actual entrance
    # to the stores. Leave only the outer lip beneath the marble floor.
    for batch in (b,solid):
        circles.ring_floor(batch,r-3,r-4.6,h-.08,bottom,a0=-PI,a1=PI,outer=False)
    from escarpment import facing
    facing(b,solid,6,r-3)
    segments=citadel.WALL_BAYS;gap=5.8/r
    citadel.prow_postern(citadel_kit(),b,solid)
    piers=masonry.gallery_supports(r,segments)
    import bearings
    footings=Batch() if quarters is not None else b
    bearings.foundation(footings,solid,piers,segments)
    if quarters is not None:
        footings.object('Buttresses above the sixth street',quarters)
    for j in range(segments):
        a=-PI+TAU*j/segments;c=-PI+TAU*(j+1)/segments
        mid=(a+c)/2
        masonry.gallery_base(b,solid,r,a,c,h)
        if abs(mid-gate)<gap:continue
        # Open only the two bays flanking the passage axis. Keep the
        # entire parapet and sentry walk above its load-bearing arch.
        postern=abs(mid-citadel.POSTERN_ANGLE)<TAU/segments
        for mesh in (b,solid):
            if postern:
                posterns.masonry(mesh,6,a,c,angle=citadel.POSTERN_ANGLE,
                                 half_width=citadel.POSTERN_HALF,spring=citadel.POSTERN_SPRING)
            else:
                circles.arc_box(mesh,r-4,r,a,c,h-.09,h+wall_h,'stone',faces='oit')
        length=(c-a)*r
        wall_top=h+wall_h
        walk=wall_top+circles.WALL_WALK
        yaw=PI/2-mid
        # The north lodging looks over the crenellations from the bench.
        # Carry the string course, parapet and individual coping stones into
        # the collision mesh, so sightlines use the full visible profile.
        for mesh in (b,solid):
            mesh.box(radial(r-1.8,mid,wall_top+.38),(length+.037,.8,5.2),'trim',yaw)
            circles.arc_box(mesh,r-1.007,r+.197,a,c,walk-.031,walk+.866,'stone',faces='oit')
            mesh.box(radial(r-.407,mid,walk+.908),(length+.017,.153,1.348),'trim',yaw)
            if j%2==0:
                mesh.box(radial(r-.409,mid,walk+1.409),(length*.624,.994,1.24),'stone',yaw)
                mesh.box(radial(r-.409,mid,walk+1.927),(length*.653,.15,1.408),'trim',yaw)
        b.box(radial(r+.12,mid,wall_top-.85),(length*.96,.5,.85),'trim',yaw)
        if j%14==4 and all(abs(math.remainder(t-mid,TAU))*r>11
                            for t in (*citadel.TOWER_ANGLES,0.)):
            circles.pennon(b,radial(r-.409,mid,walk+1.972),0,1.021,white=True)
        if not postern and j%3==1 and bearings.distance(mid)>3.19:
            light=Batch()
            masonry.lancet(light,0,-1.49,.026,.68,2.82,light=j%7==0)
            b.append(light,radial(r,mid,h+wall_h*.52),PI/2-mid)
        if abs(mid-gate)>gap*3:
            masonry.high_gallery(b,mid,length,j,r,h,a in piers,c in piers)
    shoulders=sorted(angle for angle in piers if 1.2<angle<2.)
    for a,c in zip(shoulders,shoulders[1:]):
        arch=Batch()
        masonry.garden_arch(arch,r,a,c,bottom,h)
        b.append(arch)
        solid.append(arch)
    for a in piers:
        masonry.gallery_pier(b,solid,r,a,bottom,h,h+wall_h)


def city_walls(detail=True,quarters=None):
    """Walls, gatehouses, stairs and streets: visual batch, street batch and colliders.

    The upper wall is built separately to fit the gate, towers and the
    sightlines from the northern lodging. All seven walks are solid."""
    b,solid=circles.build_walls(Batch,transform)
    rear.build(b,solid,transform,surface_height)
    # The rear courts can leave the frustum independently of the east gate.
    trim=Batch() if quarters is not None else b
    oriels.build(trim,solid,transform)
    loggias.stairs(trim,solid,transform)
    loggias.build(trim,solid,transform)
    if quarters is not None:
        trim.object('Overhanging chambers and vaulted stair undercrofts',quarters)
    masonry.build_courts(b,solid,roof,surface_height,quarters)
    import sixth_street
    courts=Batch() if quarters is not None else b
    sixth_street.build(courts,solid,citadel_kit())
    sixth_street.channels(courts)
    if quarters is not None:
        courts.object('Service yards on the sixth street',quarters)
    citadel_wall(b,solid,quarters)
    for i in range(1,6):
        gv,gs=circles.gatehouse(Batch,transform,facade,i);b.append(gv);solid.append(gs)
    sv,ss=circles.build_stairs(Batch);b.append(sv);solid.append(ss)
    road,kerbs=circles.build_streets(Batch);b.append(kerbs)
    # The sixth-circle street passes the Houses of Healing and its prow tunnel, and
    # since revision 3019.17 runs on behind the Citadel to Fen Hollen.
    for i in (5,6):
        r,h=RADII[i],HEIGHTS[i];inner=RADII[i+1] if i<6 else 16
        street_r=(r+inner)/2
        lo,hi=circles.level_arc(i) if i==5 else (-ARC,ARC)
        n=210 if i==5 else 150
        for j in range(n):
            a=lo+(hi-lo)*j/n;c=lo+(hi-lo)*(j+1)/n
            r1=street_r+(upper_way.street_shift(a) if i==5 else 0.)
            r2=street_r+(upper_way.street_shift(c) if i==5 else 0.)
            road.quad(radial(r1-5,a,h+.025),radial(r2-5,c,h+.025),radial(r2+5,c,h+.025),radial(r1+5,a,h+.025),'paving',1.09)
    return b,road,solid


def tower_prop(height,radius=3.0,cap='cone'):
    """A slender, free-standing tower kit: shaft, courses, windows and a cap."""
    b=Batch()
    b.tube((0,0,0),(0,height,0),radius,radius*.84,'stone',8)
    for frac in [.34,.63,.9]:
        y=height*frac;rr=radius*(1-.16*frac)
        b.tube((0,y,0),(0,y+.4,0),rr+.08,rr+.08,'trim',8)
        if frac<.9:
            for k in range(4):
                a=k*PI/2
                b.box((math.cos(a)*rr,y+1.9,math.sin(a)*rr),(.3,1.9,.5),'dark',-a)
    b.tube((0,height-.05,0),(0,height+.55,0),radius+.55,radius+.55,'trim',8)
    if cap=='dome':
        for j in range(6):
            aa,cc=j*PI/12,(j+1)*PI/12
            b.tube((0,height+radius*math.sin(aa),0),(0,height+radius*math.sin(cc),0),
                   radius*math.cos(aa),radius*math.cos(cc),'stone',10)
        b.tube((0,height+radius,0),(0,height+radius+1.1,0),.2,0,'trim',6)
    elif cap=='crenel':
        for k in range(8):
            a=k*PI/4
            b.box((math.cos(a)*radius*.82,height+1.0,math.sin(a)*radius*.82),(.6,2.0,.6),'stone',-a)
    else:
        b.tube((0,height+.4,0),(0,height+radius*2.2,0),radius+.35,0,'roof',8)
        b.tube((0,height+radius*2.1,0),(0,height+radius*2.2+1.3,0),.13,.06,'metal',6)
    return b


def city_spires():
    """Inner street towers, with the actual heads and roofs in the flight mesh."""
    from turrets import tower
    b=Batch()
    records=[]
    for site in spire_layout():
        x,y,z=site['position']
        s=site['size']
        shaft,apex=tower(Batch,facade,site)
        b.append(shaft,(x,y,z),site['yaw'])
        if site['cap']=='court':
            circles.pennon(b,(x,y+apex,z),site['index']+3,1.07)
        records.append({'level':site['level']+1,'position':[round(x,3),y,round(z,3)],
                        'height':site['height'],'radius':round(s/2,3),'size':s,'cap':site['cap'],
                        'top':round(max(h for _,h,_ in shaft.v),3),'covering':site['covering']})
    return b,b,records


def spire_layout():
    """Square towers in the inner house rows of circles one to five."""
    from turrets import design
    _,towers=circles.terrace_layout()
    return [design(dict(t,index=j)) for j,t in enumerate(towers)]


def ramp_plan(i,t):
    """External approach plan. The last climb turns west into the rock."""
    if i<6:return circles.ramp_plan(i,t)
    return upper_way.plan(t*upper_way.LENGTH/PORTAL_T)[:2]


APPROACH=ApproachPath()


def ramp_path(i,t):
    if i==6:
        # Climb the sixth circle to the portal, then follow the lamp-lit slope.
        if t>PORTAL_T:return APPROACH.point((t-PORTAL_T)/(1-PORTAL_T)*APPROACH.length)
        x,z=ramp_plan(6,t)
        return (x,HEIGHTS[5]+(PORTAL_FLOOR-HEIGHTS[5])*t/PORTAL_T,z)
    x,z=ramp_plan(i,t)
    return (x,HEIGHTS[i-1]+(HEIGHTS[i]-HEIGHTS[i-1])*t,z)


def ramps():
    """Ramps against the walls of circles 2-6 and the sixth-circle climb to the portal."""
    b=Batch();solid=Batch()
    for i in range(1,6):
        rv,rs=circles.build_ramp(Batch,i);b.append(rv);solid.append(rs)
    upper_way.open_climb(b,solid)
    return b,solid




def rail(b,a,c,height=1.5,mat='trim'):
    a,c=Vector(a),Vector(c);length=(c-a).length
    b.tube(tuple(a+Vector((0,height,0))),tuple(c+Vector((0,height,0))),.22,.22,mat,4)
    for j in range(int(length/2)+1):
        p=a.lerp(c,j/max(1,int(length/2)))
        b.tube(tuple(p),tuple(p+Vector((0,height,0))),.20,.16,mat,5)


def roof(b,w,d,h,rise=4,hip=False,mat='roof'):
    e=.45
    p=[(-w/2-e,h,-d/2-e),(w/2+e,h,-d/2-e),(w/2+e,h,d/2+e),(-w/2-e,h,d/2+e)]
    ends=[(0,h+rise,-d/2+(d*.2 if hip else -.45)),(0,h+rise,d/2-(d*.2 if hip else -.45))]
    b.face([p[3],ends[1],ends[0],p[0]],mat)
    b.face([ends[0],ends[1],p[2],p[1]],mat)
    b.face([ends[0],p[1],p[0]],mat if hip else 'stone')
    b.face([p[2],ends[1],p[3]],mat if hip else 'stone')
    b.tube(ends[0],ends[1],.23,.23,'trim',4)


def facade(b,width,height,origin,yaw,windows,door=False,*,arched=False):
    openings=[] if not isinstance(windows,list) else list(windows)
    floors=max(1,round(height/3.35))
    cols=max(1,round(width/3.0))
    if not isinstance(windows,list):
        for level in range(floors):
            for j in range(cols):
                cx=(j+.5)*width/cols-width/2
                if door and level==0 and abs(cx)<1.6:
                    continue
                y=1.3+level*(height/floors)
                window='glow' if (level*cols+j)%13==0 else 'dark'
                openings.append((cx-.48,cx+.48,y,min(height-.5,y+1.65),window))
        if door:
            openings.append((-.95,.95,0,2.75,'wood'))
    xs=sorted(set([-width/2,width/2]+[o[t] for o in openings for t in [0,1]]))
    ys=sorted(set([0,height]+[o[t] for o in openings for t in [2,3]]))
    def quad(points,mat='stone',shade=1):
        b.face([transform(p,origin,yaw) for p in points],mat,shade)
    for j in range(len(xs)-1):
        for k in range(len(ys)-1):
            x1,x2,y1,y2=xs[j],xs[j+1],ys[k],ys[k+1]
            xm,ym=(x1+x2)/2,(y1+y2)/2
            if any(o[0]<xm<o[1] and o[2]<ym<o[3] for o in openings):
                continue
            quad([(x1,y1,0),(x2,y1,0),(x2,y2,0),(x1,y2,0)])
    for x1,x2,y1,y2,mat in openings:
        if mat=='open':continue
        if mat in ('oak','air') or (arched and mat in ('dark','glow') and y1>.35 and y2-y1>(x2-x1)*.5+.3):
            round_light(b,transform,origin,yaw,(x1,x2,y1,y2,mat))
            continue
        depth=.35 if mat in ('dark','glow') else .22
        pane=[(x1,y1,-depth),(x2,y1,-depth),(x2,y2,-depth),(x1,y2,-depth)]
        if mat in ('dark','glow') and y1>.35 and x2-x1<2.26:
            b.glazing([transform(p,origin,yaw) for p in pane],mat=='glow',.8)
        else:
            quad(pane,mat,.8)
        quad([(x1,y1,0),(x1,y1,-depth),(x1,y2,-depth),(x1,y2,0)],'trim')
        quad([(x2,y1,-depth),(x2,y1,0),(x2,y2,0),(x2,y2,-depth)],'trim')
        quad([(x1,y2,-depth),(x2,y2,-depth),(x2,y2,0),(x1,y2,0)],'trim')
        quad([(x1,y1,0),(x2,y1,0),(x2,y1,-depth),(x1,y1,-depth)],'trim')
        b.box(transform(((x1+x2)/2,y1-.08,.10),origin,yaw),(x2-x1+.32,.16,.36),'trim',yaw)
        b.box(transform(((x1+x2)/2,y2+.10,.08),origin,yaw),(x2-x1+.27,.20,.22),'trim',yaw)
        if mat in ('dark','glow'):
            b.box(transform(((x1+x2)/2,(y1+y2)/2,-.2),origin,yaw),(.08,y2-y1,.13),'trim',yaw)
            shoulder=y2-(x2-x1)*.52;mid=(x1+x2)/2
            quad([(x1,shoulder,.01-depth),(x1,y2,.01-depth),(mid,y2,.01-depth)],'stone')
            quad([(mid,y2,.01-depth),(x2,y2,.01-depth),(x2,shoulder,.01-depth)],'stone')
            b.box(transform((mid,y2+.16,.1),origin,yaw),(.3,.46,.3),'trim',yaw)


def house(variant,detail=True):
    return build_house(Batch,variant,detail,facade=facade,roof=roof,
                       transform=transform,PI=PI,TAU=TAU)


def near_ramp(i,x,z,margin=12):
    if i>=6:return False
    for j in range(32):
        p=ramp_path(i+1,j/31)
        if (p[0]-x)**2+(p[2]-z)**2<margin**2:return True
    return False


@lru_cache(maxsize=6)
def street_standards(level):
    if level<5:
        sites=circles.street_lamps(level)
    else:
        sites=[]
        for k in range(-15,16):
            a=k*24/114.2
            x,y,z=radial(114.2,a,HEIGHTS[5])
            if abs(a)>PI-.02 or circles.in_prow(x,z,y+4,4) or abs(a-GATES[5])*114<14:continue
            if hill.angle_from_fen(a)*114<18 or near_ramp(5,x,z,10) or (-80<x<80 and z>62):continue
            sites.append((x,y,z))
    return list(wards.lit_street(level,sites))


def house_layout():
    """Only the inhabited stock. The older, empty houses have a separate plan."""
    return wards.plan()[0]


@lru_cache(maxsize=None)
def house_kit(key,detail,extension=(),stairs=False,collision=False,sills=(0,0,0,0)):
    w,d,floors,style,back=key
    return circles.house_kit(Batch,w,d,floors,style,back,detail,facade=facade,transform=transform,roof=roof,
                             wing=dict(extension),stairs=stairs,collision=collision,sills=sills)


def house_size(key):
    w,d,floors,style,_=key
    return (w,d,circles.kit_total_height(floors,style,w,d))


def great_gate():
    return build_great_gate(Batch,transform=transform,PI=PI,x0=RADII[0])


def tower_and_court(furnishings=None):
    return build_tower_and_court(Batch,furnishings=furnishings,facade=facade,rail=rail,roof=roof,
                                 transform=transform,PI=PI,TAU=TAU)


def citadel_kit():
    from types import SimpleNamespace
    return SimpleNamespace(Batch=Batch,transform=transform,facade=facade,roof=roof,rail=rail,
                           spur_width=spur_width,lamp=street_props(Batch)['lamp'],tree=tree)


def citadel_works():
    """Seventh Gate approach, gatehouse, seven wall towers, prow battlement and halls."""
    return citadel.citadel_works(citadel_kit(),APPROACH,HEIGHTS[6])


def white_tree():
    b=Batch();root=Vector((36,213.69,0));r=random.Random(1327)
    def limb(points,radii):
        """A continuous tapered sweep, with a stable frame through each bend."""
        thick=max(radii)
        count=32 if thick>.42 else 21 if thick>.21 else 14 if thick>.117 else 9 if thick>.032 else 5
        # The long limbs turn gradually. Interpolate the centre line
        # between the surveyed forks, leaving the water-bearing ends fixed.
        if thick>.103:
            old,old_r=points,radii
            points=[old[0]]
            radii=[old_r[0]]
            steps=4 if thick>.4 else 2
            for j in range(len(old)-1):
                a,c=old[j:j+2]
                da=(c-old[max(0,j-1)])*.5
                dc=(old[min(j+2,len(old)-1)]-a)*.5
                for k in range(1,steps+1):
                    t=k/steps
                    points.append(a+(c-a)*(t*t*(3-2*t))+da*(t*(1-t)**2)-dc*(t*t*(1-t)))
                    radii.append(old_r[j]*(1-t)+old_r[j+1]*t)
        rings=[];previous=None;v=[]
        # Keep bark parallel to the grain through a bend. A whole
        # number of turns hides the seam on the back of each limb.
        phase=float(points[0].x*3.07+points[0].y*.748+points[0].z*1.89)%TAU
        turns=max(1,round(TAU*thick/1.69))
        length=max(.76,min(TAU*thick,1.93))
        for i,p in enumerate(points):
            v.append((v[-1]+(p-points[i-1]).length/length) if i else phase/TAU)
            tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
            if previous is None:
                side=tangent.cross(Vector((1,0,0))).normalized()
            else:
                side=(previous-tangent*float(np.dot(previous,tangent))).normalized()
            across=tangent.cross(side).normalized();previous=side
            ring=[]
            for j in range(count):
                a=j*TAU/count
                # Folds run mainly lengthwise and become deeper where
                # the roots splay into the bank of turf.
                u=a+.087*math.sin(v[i]*3+phase)
                flute=.083*math.sin(u*3+phase)+.047*math.sin(5*u+.31*v[i])
                if count>12:flute+=.035*math.sin(8*u-phase)
                if count>20:flute+=.026*math.sin(13*u+.74*v[i])
                radius=radii[i]*(1+flute)
                ring.append(tuple(p+(side*math.cos(a)+across*math.sin(a))*radius))
            rings.append(ring)
        for i in range(len(rings)-1):
            for j in range(count):
                k=(j+1)%count
                a=turns*j/count+phase/TAU;c=a+turns/count
                uv=[(a,v[i]),(c,v[i]),(c,v[i+1]),(a,v[i+1])]
                soil=1-hill.smoothstep(213.65,214.28,points[i].y)
                tint=.963-.43*soil+.033*math.sin(4.5*v[i]+phase)
                b.face([rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]],
                       'white_bark',tint,uv)
        b.face(list(reversed(rings[0])),'white_bark',.69)
        b.face(rings[-1],'white_bark',.54)
    def branch(p,d,length,radius,depth):
        bend=Vector((r.uniform(-.5,.5),r.uniform(-.15,.2),r.uniform(-.5,.5)))
        curl=Vector((r.uniform(-.4,.4),r.uniform(-.05,.3),r.uniform(-.4,.4)))
        n=10 if depth>3 else 6 if depth>1 else 4
        points=[]
        radii=[]
        rough=min(.075,.083*length)
        for k in range(n+1):
            t=k/n
            elbow=Vector(tuple(rough*r.uniform(-1,1) for _ in range(3)))
            points.append(p+d*length*t+min(1.,length*.73)*(bend*math.sin(t*PI)+curl*t*t)+elbow*math.sin(PI*t))
            swell=.22*math.exp(-14*t)+.109*math.sin(15*t)**2
            radii.append(radius*((1-(.37 if depth else .82)*t)+swell))
        limb(points,radii)
        if depth<=0:return
        count=3 if depth>=3 else 2
        start=r.random()*TAU
        for j in range(count):
            angle=start+2.4*j+r.uniform(-.5,.5)
            # Stagger the forks. The old tree has lost terminal buds and
            # carries many small side shoots along each weathered bough.
            k=n if j==0 else round(n*r.uniform(.49,.91))
            nd=(d*(.92 if j==0 else .39)+Vector((math.cos(angle)*r.uniform(.42,1),
                r.uniform(-.29,.65),math.sin(angle)*r.uniform(.39,1)))).normalized()
            scale=r.uniform(.58,.84)
            branch(points[k]-nd*radius*.17,nd,length*scale,radius*(.56 if j==0 else .415),depth-1)
    branch(root,Vector((-.1,1,.06)).normalized(),3.74,.62,6)
    # Broken bough over the water (V.1). Start inside the trunk and
    # taper every fork to a blunt broken end, keeping the tree leafless.
    def bough(nodes):
        limb([root+Vector(v[:3]) for v in nodes],[v[3] for v in nodes])
    bough([(0,2.5,0,.4),(.85,3.45,.38,.34),(1.6,4.27,.52,.27),
           (3.4,4.7,.35,.19),(4.34,4.65,.18,.16),(5.1,4.19,-.34,.1),(5.8,4.07,-.4,.065)])
    bough([(3.36,4.7,.36,.15),(3.9,5.6,1.3,.1),(4.65,5.88,1.7,.07),(5.3,5.51,2.24,.03)])
    bough([(4.33,4.65,.19,.1),(4.8,4.15,1.3,.07),(5.28,3.3,1.46,.052),(5.2,2.65,1.38,.025)])
    bough([(5.04,4.23,-.28,.075),(5.51,3.64,-1.23,.047),(5.66,2.58,-1.74,.026)])
    # The remaining limbs fan sideways. Young terminal forks are dry,
    # the long break over the bowl is bare. Never dress the tree in leaf.
    shoots = [((.16,2.21,-.04),(.66,.59,-.73),2.94,.273,4),
              ((.17,2.63,.18),(-.77,.47,.81),2.59,.215,5),
              ((.21,3.14,.12),(-.51,.68,-.89),2.63,.236,4),
              ((1.65,4.22,.48),(.18,.52,.86),1.62,.102,4),
              ((3.44,4.65,.32),(.19,.49,-.85),1.89,.114,3),
              ((4.35,4.61,.16),(.61,.75,.31),.81,.058,2)]
    for base,axis,length,width,order in shoots:
        branch(root+Vector(base),Vector(axis).normalized(),length,width,order)
    for j in range(7):
        a=j*TAU/7+.126*math.sin(j*3.61)
        spread=1+.161*math.cos(j*2.67)
        def knee(y,dist,twist):return root+Vector((math.cos(a+twist)*dist,y,math.sin(a+twist)*dist))
        limb([knee(-.05,2.1*spread,.23),knee(.002,1.44*spread,.19),knee(.107,.91*spread,.03),
              knee(.26,.54,0),knee(.82,.31,-.12),knee(1.7,.14,-.26)],
              [.041,.134,.23,.34,.29,.172])
    return b


def horse(b,coat,pose):
    """Build a single-colour, metre-scale horse kit at the origin."""
    coats={'bay':(.20,.075,.025),'chestnut':(.34,.095,.032),'grey':(.38,.39,.37),'black':(.045,.038,.034)}
    if coat not in coats:raise ValueError(f'Unknown horse coat: {coat}')
    if pose not in ('grazing','standing'):raise ValueError(f'Unknown horse pose: {pose}')
    base=coats[coat]
    tint=lambda factor:(base[0]*factor,base[1]*factor,base[2]*factor,1)
    def tube(a,c,r1,r2,shade=1):b.tube(a,c,r1,r2,'hide',8,tint(shade))

    # Rounded barrel, deep chest and hindquarters; the topline gives 1.55 m withers.
    tube((-.88,1.08,0),(-.20,1.12,0),.34,.42,.94)
    tube((-.20,1.12,0),(.52,1.13,0),.42,.34,1)
    tube((.30,1.08,0),(.64,1.15,0),.31,.26,.92)

    if pose=='standing':
        neck=[((.43,1.18,0),(.72,1.52,0),.30,.23),((.72,1.52,0),(1.00,1.59,0),.23,.16)]
        head_start=(.98,1.55,0);head_mid=(1.19,1.43,0);muzzle=(1.31,1.39,0)
        mane=[(.40,1.46,0),(.67,1.73,0),(.91,1.78,0)]
        poll=(1.00,1.66,0);eye=(1.12,1.52,.12)
    else:
        neck=[((.43,1.18,0),(.70,1.29,0),.30,.23),((.70,1.29,0),(.91,.97,0),.23,.16)]
        head_start=(.89,.98,0);head_mid=(1.12,.78,0);muzzle=(1.29,.68,0)
        mane=[(.40,1.46,0),(.66,1.49,0),(.82,1.22,0)]
        poll=(.91,1.05,0);eye=(1.08,.82,.12)
    for a,c,r1,r2 in neck:tube(a,c,r1,r2,.96)
    tube(head_start,head_mid,.16,.12,.88);tube(head_mid,muzzle,.12,.085,.78)
    for a,c in zip(mane,mane[1:]):tube(a,c,.075,.045,.48)
    for sign in [-1,1]:
        tube((poll[0],poll[1],sign*.055),(poll[0]+.015,poll[1]+.20,sign*.08),.045,.012,.72)
        tube((eye[0],eye[1],sign*eye[2]),(eye[0]+.025,eye[1]-.015,sign*(eye[2]+.012)),.025,.018,.16)

    # Four two-segment legs finish in flattened hooves at ground level.
    for front in [False,True]:
        for side in [-1,1]:
            root_x=.39 if front else -.66
            offset=.08 if front and pose=='grazing' and side==1 else 0
            root=(root_x, .94, side*.23)
            knee=(root_x+(.06 if front else -.08)+offset,.51,side*.25)
            ankle=(root_x+.025+offset,.15,side*.27)
            tube(root,knee,.115,.074,.84)
            tube(knee,ankle,.074,.048,.78)
            b.box((ankle[0]+.015,.075,ankle[2]),(.25,.15,.22),'hide',shade=tint(.42))
    tube((-.82,1.16,0),(-1.00,.84,.015),.095,.065,.66)
    tube((-1.00,.84,.015),(-1.15,.43,.045),.065,.025,.52)
    return b


def healing_gardens():
    from healing import build
    return build(Batch, facade, roof, garden_tree)


def hallows():
    """Fen Hollen, the winding road and Rath Dinen on the shoulder behind the Citadel."""
    from types import SimpleNamespace
    kit=SimpleNamespace(Batch=Batch,transform=transform,surface_height=surface_height,roof=roof,tree=garden_tree)
    return hill.rath_dinen(kit)


def clear_of_roads(x,z,margin=25):
    if RADII[0]-5<x<WAY['end'] and abs(z-east_road(x))<margin:return False
    dx=x-north_road(z)
    if -margin<dx<margin+(ways.RIDE if ways.EDGE<z<SOUTH_GATE[1] else 0):return False
    if north_road(820)-margin<x<PORT_GATE[0]+margin and abs(z-harbour_road(x))<margin:return False
    return True


@lru_cache(maxsize=1)
def field_boundaries():
    r=random.Random(42);lines=[]
    for j in range(40):
        x,z=r.uniform(720,4800),r.uniform(-4300,4300)
        length=r.uniform(55,190)
        if abs(z)<90 or x+length>river_centre(z)-565*river_scale(z):continue
        if any(rills.near(k,z,25) for k in range(int(x)-6,int(x+length)+16,8)):continue
        if any(not clear_of_roads(k,z,28) for k in range(int(x)-6,int(x+length)+16,8)):continue
        lines.append((x,z,length))
    return lines


@lru_cache(maxsize=1)
def farm_layout():
    r=random.Random(892);farms=[]
    # Place the court on a bench. The byre, oast and fold need level
    # thresholds even where the fields beyond them begin to climb.
    preferred=[(826,1121,-2.29),(1012,-733,.64),(758,322,1.8),(954,-1163,1.29)]
    for j in range(12000):
        if len(farms)==62:break
        x,z,yaw=preferred[j] if j<len(preferred) else (r.uniform(650,5700),r.uniform(-4680,4420),r.uniform(0,TAU))
        if x>river_centre(z)-765*river_scale(z) or not clear_of_roads(x,z,71):continue
        if rills.near(x,z,59) or near_rammas(x,z,66):continue
        if x<1575 and abs(z-orchard_track(x))<57:continue
        if math.hypot(x-1100,z+18)<77:continue
        if any(abs(z-wz)<36 and wx-36<x<wx+length+44 for wx,wz,length in field_boundaries()):continue
        if any(math.hypot(x-f['position'][0],z-f['position'][2])<171 for f in farms):continue
        samples=[surface_height(x+dx,z+dz) for dx in range(-21,22,7) for dz in range(-21,22,7)]
        if max(samples)-min(samples)>.83:continue
        farms.append({'position':[x,max(samples)+.08,z],'yaw':yaw,'variant':len(farms)%4})
    if len(farms)<62:raise RuntimeError('Too few suitable farm terraces')
    return farms


def orchard_track(x):
    t=x-375
    return .64*t+20*math.sin(t/76)+6.7*math.sin(t/23)


@lru_cache(maxsize=1)
def wall_index():
    cells={}
    for _,a,c in rammas_segments():
        k=(math.floor(a[0]/100),math.floor(a[1]/100))
        cells.setdefault(k,[]).append((a,c))
    return cells


def near_rammas(x,z,radius):
    i,j=math.floor(x/100),math.floor(z/100)
    for ii in range(i-1,i+2):
        for jj in range(j-1,j+2):
            for (ax,az),(bx,bz) in wall_index().get((ii,jj),()):
                vx,vz=bx-ax,bz-az
                u=max(0,min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)))
                if math.hypot(x-ax-u*vx,z-az-u*vz)<radius:return True
    return False


@lru_cache(maxsize=1)
def vegetation_layout():
    """Reconstructed groves, cultivated orchard rows and sparse field/bank planting."""
    r=random.Random(310925);plants=[];cells={};farms=farm_layout();walls=field_boundaries()
    def grade(x,z):
        # Place large stands on the broad contours. A small scree ledge
        # on a fine triangle should not redistribute the orchard rows and
        # the riparian woodland elsewhere. Root placement uses the actual
        # triangles of the finer surveyed surface below.
        if NORTH_GRID[0]<x<NORTH_GRID[1] and z<NORTH_GRID[3]:
            return sample_grid_height(x,z,NORTH_GRID,seedbed=True)
        if weathering.contains(x,z,32.) and not hill_patch_contains(x,z):
            return rills.with_banks(x,z,sample_grid_height(x,z,NEAR_BOUNDS,24,seedbed=True))
        return surface_height(x,z)
    def plant(x,z,kind,scale,zone):
        if math.hypot(x,z)<(392 if zone=='outer fields' else 470) or not clear_of_roads(x,z):return False
        if zone!='rill grove' and rills.near(x,z,13):return False
        if math.hypot(x-STABLE_XZ[0]+3,z-STABLE_XZ[1]-1)<31:return False
        if any(math.hypot(x-fx,z-fz)<28 for fx,fz,_ in FORT_SITES):return False
        if zone!='ruin gardens':
            if zone not in ('riverbank grove','Ithilien grove') and x>river_centre(z)-442*river_scale(z):return False
            if abs(z-PORT_Z)<208 or abs(z-OSGILIATH[1])<496:
                if abs(x-river_centre(z))<725*river_scale(z):return False
        if near_rammas(x,z,11):return False
        if 390<x<1500 and abs(z-orchard_track(x))<4.7:return False
        if any(math.hypot(x-f['position'][0],z-f['position'][2])<24 for f in farms):return False
        if any(abs(z-wz)<6 and wx-6<x<wx+length+18 for wx,wz,length in walls):return False
        height=grade(x,z)
        if height>820 or (x< -810 and z>407 and mindolluin.on_path(x,z)):return False
        slope=max(abs(grade(x+5,z)-grade(x-5,z)),abs(grade(x,z+5)-grade(x,z-5)))/10
        if slope>(1.0 if kind=='pine' else .72):return False
        cell=(math.floor(x/9),math.floor(z/9))
        for cx in range(cell[0]-1,cell[0]+2):
            for cz in range(cell[1]-1,cell[1]+2):
                if any(math.hypot(x-px,z-pz)<7.5 for px,pz in cells.get((cx,cz),[])):return False
        cells.setdefault(cell,[]).append((x,z))
        x,z=round(x,3),round(z,3)
        plants.append({'position':[x,round(surface_height(x,z)-.06,3),z],'kind':kind,
                       'scale':round(scale,3),'yaw':r.uniform(0,TAU),'variant':r.randrange(3),'zone':zone})
        return True

    # Irregular groves flank the city and occupy the lower mountain slopes.
    groves=[(-130,520,130,100),(170,630,180,110),(-160,-565,140,100),(240,-650,170,130),
            (-480,720,210,160),(-430,-900,240,160),(-920,950,210,170),(-860,-1250,250,190),
            (-1370,1200,250,210),(-1480,-1480,280,200),(270,1120,250,180),(220,-1390,230,210)]
    for gx,gz,sx,sz in groves:
        accepted=0
        for attempt in range(360):
            x,z=gx+r.gauss(0,sx*.62),gz+r.gauss(0,sz*.62)
            kind='pine' if x<-350 and r.random()<.72 else 'broad'
            if plant(x,z,kind,r.uniform(.90,1.65),'foothill grove'):accepted+=1
            if accepted>=70:break

    # Compact orchard parcels read as cultivation from both street and aerial views.
    for gx,gz in fields.ORCHARDS:
        for row in range(7):
            for col in range(8):
                x=gx+(col-3.5)*17+row*2+r.uniform(-1.1,1.1)
                z=gz+(row-3)*18+r.uniform(-1.1,1.1)
                plant(x,z,'broad',r.uniform(.57,.83),'orchard')

    # Trees follow existing dry-stone field boundaries, leaving the roads open.
    for x,z,length in walls:
        for j in range(max(2,int(length/20))):
            plant(x+j*20+r.uniform(-3,3),z+13+r.uniform(-3,3),'cypress' if j%5==0 else 'broad',r.uniform(.85,1.35),'field boundary')
    for j in range(250):
        x,z=r.uniform(620,4600),r.uniform(-4400,4400)
        plant(x,z,'broad',r.uniform(.85,1.45),'scattered pasture')
    for gz in [-3550,-2850,-820,430,1450,2580,3440]:
        for j in range(34):
            z=gz+r.gauss(0,100);x=river_centre(z)-r.uniform(330,520)*river_scale(z)
            plant(x,z,'broad',r.uniform(.8,1.4),'riverbank grove')
    # Denser, broken stands below the tree line. Preserve the open plain
    # along the east road, and follow the graded west bank down to Harlond.
    for gx,gz,sx,sz in groves:
        for patch in range(6):
            px,pz = gx+r.gauss(0,sx*.53),gz+r.gauss(0,sz*.53)
            for j in range(39):
                x,z = px+r.gauss(0,31),pz+r.gauss(0,27)
                kind = 'pine' if x < -320 or r.random()<.16 else 'broad'
                plant(x,z,kind,r.uniform(.76,1.64),'foothill grove')
    for j in range(1380):
        z = r.uniform(-4850,4750)
        x = river_centre(z)-(r.uniform(248,339)+abs(math.sin(z/288))*32)*river_scale(z)
        plant(x,z,'broad',r.uniform(.72,1.42),'riverbank grove')
    for j in range(34):
        gx,gz = r.uniform(770,4290),r.uniform(-3840,3930)
        for k in range(23):
            plant(gx+r.gauss(0,41),gz+r.gauss(0,25),'broad',r.uniform(.63,1.43),'scattered pasture')
    # Windbreaks beside the roads, occasional avenues of columnar trees.
    # Pass through both reservations used by paths, pasture stock and farms.
    for start,length,sign in [(650,185,-1),(704,243,1),(1110,470,-1),(1370,640,1),
                              (1900,820,-1),(2760,620,1),(3030,750,-1),(4220,580,1)]:
        for k in range(int(length/10)):
            if r.random()<.12:continue
            x=start+10*k+r.uniform(-1,1)
            z=east_road(x)+sign*(29+2.2*math.sin(k*.15)+r.uniform(-.96,.96))
            if (x-1100)**2+(z+18)**2<39**2:continue
            if min(math.hypot(x-fx,z-fz) for fx,fz,_ in FORT_SITES)<31:continue
            plant(x,z,'broad' if (k+start)%9==1 else 'cypress',r.uniform(.91,1.47),'field boundary')
    for j in range(85):
        x,z=r.uniform(610,4750),r.uniform(-4720,4300)
        angle=r.uniform(-.65,.83)
        if j%3:angle+=PI*.5
        for k in range(r.randint(9,26)):
            xx=x+math.cos(angle)*k*10+r.uniform(-2.1,2.1)
            zz=z+math.sin(angle)*k*10+r.uniform(-2.1,2.1)
            if (xx-1100)**2+(zz+18)**2<39**2:continue
            if min(math.hypot(xx-fx,zz-fz) for fx,fz,_ in FORT_SITES)<31:continue
            if r.random()<.83:plant(xx,zz,'cypress' if j%4==0 else 'broad',r.uniform(.72,1.42),'field boundary')
    # Openings in the shelter belt reveal the city from the old farm track.
    for j in range(1050):
        x=r.uniform(659,1288)
        if 719<x<803 or 935<x<1002:continue
        sign=1 if r.random()<.48 else -1
        dist=r.uniform(6.5,39)
        if x<833 and sign<0:dist+=21
        if 835<x<921 and sign<0 and x<889:dist+=18
        z=orchard_track(x)+sign*dist
        plant(x,z,'pine' if r.random()<.68 else 'broad',r.uniform(.73,1.54),'foothill grove')
    # Broken riparian woodland on both sides, including the sloping beach
    # in front of the Rammas. The crossings stay open.
    for side in (-1,1):
        for patch in range(144):
            midz=r.uniform(-15230,6260)
            if abs(midz-OSGILIATH[1])<500 or abs(midz-PORT_Z)<265:continue
            for k in range(16):
                z=midz+r.gauss(0,38)
                d=strand(z,side)+r.uniform(201,241)
                x=river_centre(z)+side*d*river_scale(z)
                if side<0 and d>248:continue
                plant(x,z,'broad' if r.random()<.89 else 'cypress',r.uniform(.58,1.24),'riverbank grove')
    # Short, varied willows compose the near reach of the Anduin.
    for side in (-1,1):
        for k in range(130):
            z=SHINGLE_Z+r.uniform(-295,865)
            d=strand(z,side)+r.uniform(196,220)
            plant(river_centre(z)+side*d*river_scale(z),z,'broad',r.uniform(.67,1.36),'riverbank grove')
    # Discontinuous tree lines along the low northern ridges. Keep the
    # near foot of the city open and the main roads free.
    for group in range(44):
        zc=r.uniform(-4870,-1590)
        xc=r.uniform(-3810,-575)
        for j in range(42):
            x=xc+r.gauss(0,94)
            z=zc+r.gauss(0,45)
            plant(x,z,'pine' if r.random()<.82 else 'broad',r.uniform(.9,1.79),'foothill grove')
    # Hedgerows follow exactly the same strips as the shader. Grouped
    # patches leave stretches of open turf unlike a uniform random scatter.
    for x,z,size in pasture_rows(r):
        if x>531:
            plant(x,z,'cypress' if r.random()<.044 else 'broad',size,'hedgerow')
    for n in range(65):
        x,z=r.uniform(740,5690),r.uniform(-4180,4800)
        sx,sz=r.uniform(19,68),r.uniform(22,83)
        for j in range(72):
            u,v=x+r.gauss(0,sx),z+r.gauss(0,sz)
            if v>105 or v< -105:
                plant(u,v,'broad',r.uniform(.76,1.69),'pasture grove')
    # A denser bank of wooded foothills in Ithilien. Leave the road and
    # port clear and keep vegetation off the eastward islands of shingle.
    for n in range(92):
        z=r.uniform(-3250,6070)
        x=river_centre(z)+r.uniform(378,2060)*river_scale(z)
        for j in range(53):
            u,v=x+r.gauss(0,75),z+r.gauss(0,41)
            if u>river_centre(v)+253*river_scale(v):
                plant(u,v,'broad' if r.random()<.8 else 'pine',r.uniform(.96,1.76),'Ithilien grove')
    # Willows and shelter at the little streams. Draw these last so the
    # established orchards and roads keep their original random sequence.
    for brook in rills.CHANNELS:
        for station in range(brook.start+72,brook.end-500,55):
            if station>1850 and r.random()<.38:continue
            for _ in range(r.randint(3,12)):
                u=station+r.gauss(0,19)
                if not brook.start+30<u<brook.end-330:continue
                sign=1 if r.random()<.5 else -1
                v=brook.course(u)+sign*(brook.width_at(u)+r.uniform(2.8,17.8))
                plant(u,v,'pine' if u<175 and r.random()<.42 else 'broad',r.uniform(.58,1.39),'rill grove')
    # Broken coppices and rows of fruit trees beyond the open strip by
    # the first wall. Preserve the sightline down the road from the east.
    from fields import plot_point
    for row in range(-6,7):
        for col in range(-5,9):
            for side in (0,1):
                size=r.uniform(.52,1.22)
                if r.random()<.32:continue
                for j in range(18 if side else 12):
                    t=(j+r.uniform(.1,.73))/(18 if side else 12)
                    x,z=plot_point(row,col+t if side else col,0 if side else t)
                    if not (-205<x<642 and 392<math.hypot(x,z)<846) or abs(z)<47:continue
                    if r.random()<.22:continue
                    plant(x+r.gauss(0,1.42),z+r.gauss(0,1.8),'broad' if j%7 else 'cypress',
                          size*r.uniform(.67,1.21),'outer fields')
    du,dv=FIELD_PLAN['spacing']
    for cx,cz,angle in FIELD_PLAN['orchards']:
        s,c=math.sin(angle),math.cos(angle)
        for j in range(8):
            for k in range(6):
                u,v=(j-3.5)*du,(k-2.5)*dv
                plant(cx+c*u-s*v+r.gauss(0,.63),cz+s*u+c*v+r.gauss(0,.83),
                      'broad',r.uniform(.52,.86),'outer fields')
    # TT IV.4. Small resinous woods alternate with open glades, spreading
    # oaks and scrub. A grove shares a dominant tree form, age and slope.
    # Keep the banks beside the crossing itself open (the ruined city).
    for _ in range(93):
        z=r.uniform(-13100,-7400)
        x=river_centre(z)+river_scale(z)*r.uniform(331,2240)
        main=r.choice(('broad','pine','broad','broad','cypress','pine'))
        reach=r.uniform(32,117)
        scale=r.uniform(.91,1.67)
        for j in range(42):
            u,v=x+r.gauss(0,reach),z+r.gauss(0,reach*.48)
            if u<=river_centre(v)+261*river_scale(v):continue
            kind=main if r.random()<.73 else r.choice(('broad','pine','broad','cypress'))
            plant(u,v,kind,scale*r.uniform(.66,1.36),'Ithilien grove')
    for _ in range(64):
        z=SHINGLE_Z+r.uniform(-540,1290)
        side=-1 if r.random()<.21 else 1
        d=r.uniform(213,318)
        for j in range(17):
            v=z+r.gauss(0,18)
            delta=max(202,d+r.gauss(0,13))
            u=river_centre(v)+side*(strand(v,side)+delta)*river_scale(v)
            plant(u,v,'broad' if r.random()<.9 else 'cypress',r.uniform(.62,1.54),'riverbank grove')
    # Pines collect in runs parallel to the eroded folds, interspersed
    # with lower patches of deciduous canopy and breaks of exposed rock.
    # Separate seed so a change in a grove cannot move the orchards.
    r=random.Random(190604)
    for _ in range(129):
        gx,gz=r.uniform(-2180,-664),r.uniform(-5000,-2840)
        length=r.uniform(17,97)
        width=length*r.uniform(.27,.75)
        angle=r.gauss(.61,.29)
        c,s=math.cos(angle),math.sin(angle)
        scale=r.uniform(.73,1.52)
        conifers=r.random()>.19
        for _ in range(r.randint(29,67)):
            u,v=r.gauss(0,length),r.gauss(0,width)
            x,z=gx+c*u-s*v,gz+s*u+c*v
            if not -2450<x<-538 or not -5190<z<-2565:continue
            h=surface_height(x,z)
            if h<44 or h>647:continue
            slope=max(abs(surface_height(x+4,z)-surface_height(x-4,z)),
                      abs(surface_height(x,z+4)-surface_height(x,z-4)))/8
            if slope>.80:continue
            kind='pine' if h>337 or conifers==(r.random()<.89) else 'broad'
            plant(x,z,kind,scale*r.uniform(.70,1.41),'northern combes')
    # Fields towards the Causeway and the North Gate. Large trees yield
    # to pollards at the exposed high points on the northern plain.
    r=random.Random(51127)
    for x,z,kind,size in fields.outer_margins(random.Random(71225),rammas_segments()):
        h=surface_height(x,z)
        if h< -1. or h>94.:continue
        if h>58:size*=.73
        plant(x,z,kind,size,'outer parishes')
    for x,z,kind,size in volunteers():
        plant(x,z,kind,size,'ruin gardens')
    # Reject exposed roots on the freshly fractured face only after
    # laying out the stands. This keeps the separate valley parcels fixed.
    def rooted(p):
        x,y,z=p['position']
        if not weathering.contains(x,z,32.):return True
        slope=max(abs(surface_height(x+5,z)-surface_height(x-5,z)),
                  abs(surface_height(x,z+5)-surface_height(x,z-5)))/10
        return y+.06<=820 and slope<=(1. if p['kind']=='pine' else .72)
    return [p for p in plants if rooted(p)]


@lru_cache(maxsize=1)
def horse_layout():
    """Place reconstructed pasture herds without consuming the shared RNG stream."""
    r=random.Random(301918);horses=[];occupied={};tree_cells={}
    farms=farm_layout();walls=field_boundaries();plants=vegetation_layout()
    for plant in plants:
        x,_,z=plant['position'];cell=(math.floor(x/3.5),math.floor(z/3.5))
        tree_cells.setdefault(cell,[]).append((x,z))
    herds=[(760,-600),(900,400),(1370,-1500),(1850,1550),
           (2600,-2400),(3300,2100),(4100,-1300),(4200,3300)]
    combinations=[(coat,pose) for coat in ['bay','chestnut','grey','black'] for pose in ['grazing','standing']]
    for herd,(cx,cz) in enumerate(herds):
        accepted=0
        for _ in range(1600):
            x,z=cx+r.gauss(0,56),cz+r.gauss(0,56)
            if not (620<=x<=4600 and abs(z)<=4400) or rills.near(x,z,16):continue
            if math.hypot(x-STABLE_XZ[0]+3,z-STABLE_XZ[1]-1)<31:continue
            if math.hypot(x,z)<520 or x>river_centre(z)-242*river_scale(z) or not clear_of_roads(x,z):continue
            if any(math.hypot(x-f['position'][0],z-f['position'][2])<=24 for f in farms):continue
            if any(abs(z-wz)<6 and wx-6<x<wx+length+18 for wx,wz,length in walls):continue
            if any(math.hypot(x-px,z-pz)<3.5 for ix in range(math.floor(x/3.5)-1,math.floor(x/3.5)+2)
                   for iz in range(math.floor(z/3.5)-1,math.floor(z/3.5)+2)
                   for px,pz in tree_cells.get((ix,iz),[])):continue
            slope=max(abs(surface_height(x+5,z)-surface_height(x-5,z)),
                      abs(surface_height(x,z+5)-surface_height(x,z-5)))/10
            if slope>.35:continue
            cell=(math.floor(x/3),math.floor(z/3))
            if any(math.hypot(x-hx,z-hz)<3 for ix in range(cell[0]-1,cell[0]+2)
                   for iz in range(cell[1]-1,cell[1]+2) for hx,hz in occupied.get((ix,iz),[])):continue
            occupied.setdefault(cell,[]).append((x,z))
            coat,pose=combinations[len(horses)%len(combinations)]
            horses.append({'position':[round(x,3),round(surface_height(x,z),3),round(z,3)],
                           'yaw':r.uniform(0,TAU),'coat':coat,'pose':pose,'herd':herd})
            accepted+=1
            if accepted>=8:break
    return horses


@lru_cache(maxsize=1)
def field_edges():
    """Keep gateways, footpaths and stock clear of low boundary walls."""
    occupied={}
    def reserve(points,r):
        for site in points:
            x,_,z=site['position']
            occupied.setdefault((math.floor(x/12),math.floor(z/12)),[]).append((x,z,r))
    reserve(vegetation_layout(),2.29)
    reserve(horse_layout(),4.21)
    farms=farm_layout()
    def clear(x,z,stone):
        if math.hypot(x,z)<393 or x< -203 or not clear_of_roads(x,z,18):return False
        if rills.near(x,z,13) or x>river_centre(z)-470 or near_rammas(x,z,11):return False
        if 366<x<1520 and abs(z-orchard_track(x))<9:return False
        if math.hypot(x-STABLE_XZ[0]+3,z-STABLE_XZ[1]-1)<38:return False
        if any(math.hypot(x-f['position'][0],z-f['position'][2])<29 for f in farms):return False
        if any(abs(z-wz)<4 and wx-11<x<wx+length+20 for wx,wz,length in field_boundaries()):return False
        a,c=math.floor(x/12),math.floor(z/12)
        for dx in range(a-1,a+2):
            for dz in range(c-1,c+2):
                for u,v,r in occupied.get((dx,dz),()):
                    if math.hypot(x-u,z-v)<(r if stone or r>4 else 1.46):return False
        return True
    return verges.boundaries(surface_height,clear)


def orchard_works(vegetation,colliders):
    walls,thorns=field_edges()
    b=Batch()
    rng=random.Random(39138)
    for path in walls:verges.stone_wall(b,path,rng)
    b.object('Dry stone walls between orchards and fields',vegetation)
    colliders.append(b)
    kits=[]
    for k in range(3):
        batch=Batch()
        verges.crown(batch,k)
        geom=Geometry(batch,True)
        geom.kit='thorn_'+str(k)
        kits.append(geom)
    for j,p in enumerate(thorns):
        node=Object(f'Thorn hedge {j}',kits[p.kind])
        node.position=p.x,p.y,p.z
        node.scale=p.width,p.height,.81*p.width
        node.yaw=p.yaw
        vegetation.objects.append(node)


def pasture_walls():
    # Old cadastral endpoints are unchanged. Follow the surveyed grade
    # at 2.4 m instead of setting level twelve-metre blocks on a hillside.
    for x,z,length in field_boundaries():
        us=[x-6+2.4*j for j in range(5*math.ceil(length/12)+1)]
        yield tuple((u,surface_height(u,z),z) for u in us)


def landscape_details():
    b=Batch()
    rng=random.Random(193)
    for path in pasture_walls():verges.stone_wall(b,path,rng)
    roads_and_verges(b,wall=b)
    outwall(b)
    rills.parapets(b)
    rills.build(b)
    floodplain(b)
    return b


def roads_and_verges(b,wall=None):
    # The flat stone causeway rises beyond the twin towers. Transitions
    # to the deck are continuous, respecting the gap in the old bridge.
    def road_section(t,way):
        east=way=='east'
        if east:x,z=t,east_road(t)
        elif way=='north':x,z=north_road(t),t
        else:x,z=t,harbour_road(t)
        pts=[]
        width={'north':5,'east':7,'port':4.3}[way]
        for side in (-1,1):
            xx,zz=(x-side*width,z) if way=='north' else (x,z+side*width)
            xx,zz=rills.approach(way,t,side,xx,zz)
            height=surface_height(xx,zz)+(.18 if east else .12)
            if east:
                height=ways.east_paving(x,height)
                if x>CAUSEWAY[0]-260:
                    height=max(height,.18+1.66*hill.smoothstep(CAUSEWAY[0]-45,CAUSEWAY[0]+180,x))
                ramp=1-hill.smoothstep(300,650,abs(x-OSGILIATH[0]))
                height=height*(1-ramp)+4.8*ramp
            if way=='north' and abs(t)<879:
                height=ways.carriageway(surface_height,t)
            if way=='port':
                if x>PORT_GATE[0]-88:height=max(.16,height)
                height+=.045*hill.smoothstep(PORT_GATE[0],HARLOND[0],x)
            pts.append((xx,rills.deck(way,t,height),zz))
        return pts
    for way,start,stop in [('east',369,OSGILIATH[0]-300),('east',OSGILIATH[0]+300,WAY['end']),
                           ('north',BOUNDS[2]+2,-ways.EDGE),('north',ways.EDGE,BOUNDS[3]-2),
                           ('port',north_road(820),HARLOND[0]-9)]:
        count=math.ceil((stop-start)/9)
        stations={start,stop,*(start+j*(stop-start)/count for j in range(1,count))}
        stations.update(ways.approach_stations(way,start,stop))
        for name,t,*_,k in rills.bridges():
            if name==way and start<t<stop:
                stations.update(t+sign*d/k for sign in (-1,1) for d in (13.5,19,24,32,40,51,62,73))
        stations=sorted(stations)
        sections=[road_section(t,way) for t in stations]
        courses=ways.paving_courses(sections,way=='north')
        a,d=sections[0]
        for j,(left,right) in enumerate(zip(stations,stations[1:])):
            p,q=sections[j+1]
            b.face([a,d,q,p],'paving',.83,uv=courses[j]+courses[j+1][::-1])
            centre=(left+right)*.5
            if any(way==name and abs(t-centre)*k<13.49 for name,t,*_,k in rills.bridges()):
                a,d=p,q
                continue
            banked=(way=='port' and centre>PORT_GATE[0]-88 or way=='east' and centre>CAUSEWAY[0]-260)
            def verge(pt,opposite,t):
                x,y,z=pt
                spread=.92 if banked else min(6.,.79+1.35*max(0.,y-surface_height(x,z)))
                for name,centre,*_,k in rills.bridges():
                    if name==way:spread=min(spread,.64+5.36*hill.smoothstep(13.5,30.,abs(t-centre)*k))
                dx,dz=x-opposite[0],z-opposite[2]
                factor=spread/math.hypot(dx,dz)
                x+=factor*dx
                z+=factor*dz
                return x,min(y-.24,surface_height(x,z)-.35),z
            mat='stone' if banked else 'terrain'
            f,g=a,p
            if way=='north' and ways.EDGE<=left<SOUTH_GATE[1]:
                f,g=ways.south_ride(b,wall,surface_height,a,p,left,right)
            b.face([f,g,verge(g,q,right),verge(f,d,left)],mat,.73)
            b.face([q,d,verge(d,a,left),verge(q,p,right)],mat,.73)
            a,d=p,q


def outwall(b):
    # A ruled wall fits the hills and the graded bank, including
    # changes of slope within a single stretch of the Rammas Echor.
    for j,(x,z),(xx,zz) in rammas_segments():
        length=math.hypot(xx-x,zz-z);nx,nz=(z-zz)/length,(xx-x)/length
        drain=rills.conduit(b,x,z,xx,zz)
        def pier(t):
            a,c=x+(xx-x)*t,z+(zz-z)*t
            h=surface_height(a,c)
            return [(a+dx*nx,h+dy,c+dx*nz) for dx,dy in ((-1.1,-1.7),(1.1,-1.7),(1.1,6),(-1.1,6))]
        runs=[(-.58,length+.58)] if drain is None else [(-.58,drain[0]),(drain[1],length+.58)]
        for lo,hi in runs:
            count=math.ceil((hi-lo)/13)
            p=pier(lo/length)
            for k in range(count):
                q=pier((lo+(hi-lo)*(k+1)/count)/length)
                for t in (1,2,3):
                    b.face([p[t],q[t],q[(t+1)%4],p[(t+1)%4]],'stone',.82)
                if k==0:b.face(p,'stone')
                if k==count-1:b.face(q[::-1],'stone')
                p=q
        if j%9==0 and clear_of_roads(x,z,22) and not rills.near(x,z,11):
            y=surface_height(x,z)
            b.box((x,y+3.3,z),(6,13.4,6),'stone')
            b.box((x,y+9.85,z),(6.6,.54,6.6),'trim')


def floodplain(b, knots=None):
    # At the wooded meander, map the gravel bars down to one metre.
    if knots is None:knots=BANK_ROWS
    level=-4.7
    def surface(ground):
        # Signed depth above this exact gravel triangle, in metres. The
        # substrate and its water share the same diagonal and barycentrics.
        b.face([(x,level,z) for x,y,z in ground],'water',
               uv=[(level-y,0.) for _,y,_ in ground])
    banks=[bank_section(knots[0],s) for s in (-1,1)]
    for z,zz in zip(knots,knots[1:]):
        following=[bank_section(zz,s) for s in (-1,1)]
        surface([banks[0][1],following[0][1],following[1][1],banks[1][1]])
        for sign,prev,front in zip((-1,1),banks,following):
            for index,(p,q,pp,qq) in enumerate(zip(prev,prev[1:],front,front[1:])):
                pts=[p,pp,qq,q] if sign==1 else [q,qq,pp,p]
                b.face(pts,'terrain',(1.02,.98,.87,1))
                if index>=1 and min(pt[1] for pt in pts)<=level+.12:
                    surface(pts)
        banks=following


STABLE_XZ=(1100,-18)


def stable_site():
    """Roadside stable south of the east road; its open front faces south."""
    x,z=STABLE_XZ
    top=max(surface_height(x+dx,z+dz) for dx in range(-22,17,6) for dz in range(-15,18,6))
    return {'position':[x,round(top,3),z],'yaw':0.0}


def market_layout():
    """Stalls along the parapet of the third-circle market square, facing the street."""
    level,lo,hi=MARKET;radius=outer_back(level)-2.2;stalls=[]
    for j in range(9):
        angle=lo+.035+(hi-lo-.11)*j/8
        stalls.append({'position':[radius*math.cos(angle),HEIGHTS[level],radius*math.sin(angle)],
                       'yaw':PI/2-angle+PI,'angle':angle,'side':1})
    return stalls


def wall_walk_clear(level,angle):
    """The middle curtains pass through the round towers at walk level."""
    r=RADII[level];x,z=r*math.cos(angle),r*math.sin(angle)
    if (level<circles.FULL_RING and abs(angle)>ARC-.1) or abs(angle-GATES[level])*r<(27 if level==0 else 17):return False
    if level==6 and any(abs(math.remainder(angle-t, TAU))*(r-3.6)<6.8 for t in citadel.TOWER_ANGLES):return False
    return not (SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0] and abs(z)<spur_width(x,HEIGHTS[level])+4.5)


def pasture_checker(planting,farms,walls,horses,stable):
    """Open pasture: off roads, buildings, field walls, trunks and modeled horses."""
    cells={}
    for plant in planting:
        x,_,z=plant['position'];cells.setdefault((math.floor(x/4),math.floor(z/4)),[]).append((x,z))
    sx,_,sz=stable['position']
    def clear(x,z):
        if math.hypot(x,z)<520 or x>river_centre(z)-242*river_scale(z) or not clear_of_roads(x,z,14):return False
        if rills.near(x,z,16) or any(math.hypot(x-f['position'][0],z-f['position'][2])<23 for f in farms):return False
        if any(abs(z-wz)<3 and wx-3<x<wx+length+3 for wx,wz,length in walls):return False
        if any(math.hypot(x-h['position'][0],z-h['position'][2])<3.5 for h in horses):return False
        if math.hypot(x-sx,z-sz)<40 or any(math.hypot(x-fx,z-fz)<32 for fx,fz,_ in FORT_SITES):return False
        cx,cz=math.floor(x/4),math.floor(z/4)
        return not any(math.hypot(x-px,z-pz)<3 for ix in range(cx-1,cx+2)
                       for iz in range(cz-1,cz+2) for px,pz in cells.get((ix,iz),[]))
    return clear


def grand_route():
    """The principal way from the Great Gate to inside the sixth gate (Book V.1):
    along each street, back up the ramp against the next wall, through the gate."""
    street=.025;pts=[[RADII[0]+.5,-.1,0],[RADII[0]-10,street,0]]
    for level in range(5):
        i=level+1;rs=street_radius(level);h=HEIGHTS[level]
        start=0 if level==0 else GATES[level]
        foot,land,end=ramp_angles(i);over=foot+side(i)*5/rs
        n=max(6,int(abs(over-start)*rs/10))
        for j in range(n+1):
            a=start+(over-start)*j/n
            pts.append([rs*math.cos(a),h+street,rs*math.sin(a)])
        for j in range(61):
            x,y,z=ramp_path(i,j/60);pts.append([x,y+street,z])
        g=GATES[i];rc=ramp_radius(i);y=HEIGHTS[i]+street
        for rr in (rc,RADII[i]+1.5,RADII[i]-4.5,RADII[i]-9.6):
            pts.append([rr*math.cos(g),y,rr*math.sin(g)])
    return pts


def population_layout():
    """Actors and routes for the runtime life layer, from the tested layouts."""
    horses=horse_layout();farms=farm_layout();stable=stable_site()
    clear=pasture_checker(vegetation_layout(),farms,field_boundaries(),horses,stable)
    population=build_population(surface_height,HEIGHTS,RADII,GATES,ramp_path,horses,farms,
                            wall_clear=wall_walk_clear,pasture_clear=clear,
                            market=market_layout(),stable=stable,
                            street_radius=street_radius,grand=grand_route(),
                            cross_lanes=[link.angle for link in wards.plan()[2]],
                            extra_streets=[(f'street-1-outer-{j+1}',0,r) for j,(r,_) in enumerate(circles.outer_streets(0))])

    # Seed fires independently so changes to the housing stock never change traffic.
    fires=[]
    rng=random.Random(301918)
    for house in house_layout():
        w,d,floors,style,_=house['kit']
        mouth=circles.flue_mouth(w,d,floors,style)
        if not mouth or rng.random()>.096:
            continue
        origin=transform(mouth,house['position'],house['yaw'])
        if all(math.dist(other,origin)>19 for other in fires):
            fires.append([round(v,3) for v in origin])
    population['chimneys']=fires
    return population


def regional_landmarks():
    b=Batch()
    for x,z,yaw in FORT_SITES:b.append(causeway_fort(Batch),(x,surface_height(x,z),z),yaw)
    for (x,z),yaw,width,depth,spring in [
        (CAUSEWAY,ROAD_YAW,15.8,13,6),(NORTH_GATE,PI/2,12,5,4.6),
        (SOUTH_GATE,PI/2,14,5,4.6),(PORT_GATE,PORT_YAW,12.6,4.7,4.5)]:
        b.append(gate_vault(Batch,width,depth,spring),(x,surface_height(x,z),z),yaw)
    b.append(broken_bridge(Batch),(OSGILIATH[0],0,OSGILIATH[1]))
    b.append(harlond_quays(Batch),(HARLOND[0],0,HARLOND[1]),PORT_YAW)
    return b


SPUR_SLOT=(citadel.GATE_END[0],citadel.HAIRPIN_X)


def prow_relief(x,y):
    """How far the rock prow's face is cut back from spur_width: clefts and ledges.

    Inward only, so every street, wall and Citadel work that respects spur_width
    stays clear; it fades out at the deck (the battlement stands on its edge),
    at the foot and near the tip.
    """
    fade=hill.smoothstep(0,14,y)*(1-hill.smoothstep(196,212,y))*(1-hill.smoothstep(225,245,x))
    if fade<=0:return 0.0
    wx=x+6*terrain_noise(x/40+3,y/90)
    cleft=(1-abs(terrain_noise(wx/9.5,y/48+2)))**5
    column=hill.smoothstep(-.2,.6,terrain_noise(wx/27+7,y/120))
    ledge=hill.smoothstep(.4,.85,terrain_noise(wx/24+1,y/10+5))
    # Preserve the lintel and the first bend behind the entrance.
    neck=hill.smoothstep(84.,91.,x)*(1-hill.smoothstep(122.,129.,x))
    fade*=1-neck*hill.smoothstep(183.,194.,y)
    return fade*(3.4*cleft+2.2*column+1.2*ledge)


def _zip(b,left,right,mat,toward,shade_of):
    """Triangulate between two vertical polylines (lists of points sorted by y)."""
    i=j=0
    while i<len(left)-1 or j<len(right)-1:
        if j>=len(right)-1 or (i<len(left)-1 and left[i+1][1]<=right[j+1][1]):
            tri=[left[i],left[i+1],right[j]];i+=1
        else:
            tri=[left[i],right[j+1],right[j]];j+=1
        cx=sum(p[0] for p in tri)/3;cy=sum(p[1] for p in tri)/3
        hill._face(b,tri,mat,toward,shade_of(cx,cy))


def keel_vertex(x,y,sign):
    """A thin, chipped arris right down to the foot of the eastern pier.

    The construction envelope still reserves the full width for the
    adjacent streets. Only the last 13 m beyond the second tunnel draw
    in. The tip and both sides share vertices so the edge cannot split.
    """
    z=max(.4,spur_width(x,y)-prow_relief(x,y))
    if x<=233.5:return x,y,sign*z
    fold=hill.smoothstep(233.5,247,x)
    run=hill.smoothstep(2,17,y)*(1-hill.smoothstep(195,212,y))
    chip=terrain_noise(y/3.64,7.19)*.39+terrain_noise(y/17.8,.51)*.61
    # An arris under two metres thick, joining the lower, wider flank.
    arris=.704+.265*chip*run
    plan=arris+(247-x)*(.62+.59*max(0,1-y/213.36))
    z=min(z,plan+(1-fold)*3.18)
    drift=.75*terrain_noise(y/8.92,13.4)
    return x-fold*run*(.86+.88*chip),y,sign*z+fold*run*drift


def make_spur(coll):
    """A closed rock shell, with five open road tunnels, the Citadel entrance in its
    south flank and the open cutting that leads to the Seventh Gate.

    Revision 3019.17 rebuilds it watertight: every vertical line of the shell
    carries one shared set of breakpoints, and neighbouring strips, the tunnel
    jambs and the end caps are stitched to those same vertices, so no strip
    leaves a crack against its neighbour. Clefts and ledges cut into the face.
    """
    b=Batch()
    sections=SPUR_SECTIONS;top=213.36
    # The first circle is not divided by the prow (Book V.1), so five tunnels.
    tunnels=[(street_radius(i),HEIGHTS[i]-.4,6.3,6.5) for i in range(1,6)]
    from upper_way import WEST,EAST,SILL,SOFFIT,BACK
    xs=set(x for x,w in sections)|set(np.arange(sections[0][0],80.,4.0))|set(SPUR_SLOT)
    xs.update(np.arange(80.,233.,2.4))
    xs.update(np.arange(233.5,247.,.9))
    for cx,base,r,spring in tunnels:
        for j in range(19):
            x=cx-r*math.cos(PI*j/18)
            if sections[0][0]<x<sections[-1][0]:xs.add(x)
    xs.update((WEST,EAST))
    xs=sorted({round(x,6) for x in xs})
    # Clefts run up and down the face, so rows can be coarser than columns.
    rows=set(float(y) for y in np.arange(-3,top,3.0))|{top}
    for cx,base,r,spring in tunnels:rows|={base,base+spring}
    rows|={SILL,SOFFIT}
    rows=sorted(rows)
    slot=APPROACH_HALF+APPROACH_WALL
    @lru_cache(maxsize=None)
    def width(x,y):return max(.4,spur_width(x,y)-prow_relief(x,y))
    def tunnel_at(x):
        return next(((cx,base,r,spring) for cx,base,r,spring in tunnels if abs(x-cx)<=r+1e-4),None)
    def arc_rise(x,centre,radius):
        # Section coordinates are rounded to micrometres above. Snap the
        # springers too so both flank faces and the vault share one edge.
        dx=abs(x-centre)
        return 0. if dx>=radius-1e-6 else math.sqrt(radius**2-dx**2)
    def opening(x,sign):
        """The open interval (lo, hi) on line x of one flank, or None."""
        t=tunnel_at(x)
        if t:
            cx,base,r,spring=t
            return base,base+spring+arc_rise(x,cx,r)
        return None
    def line(x,sign):
        """Every breakpoint on line x of a flank, including its opening's edges."""
        ys=list(rows);o=opening(x,sign)
        if o:ys=sorted(set(ys)|set(o))
        return ys
    @lru_cache(maxsize=None)
    def P(x,y,sign):
        if x>233.5:return keel_vertex(x,y,sign)
        return (x,y,sign*width(x,y))
    def shade(cx,cy):return .92+.035*terrain_noise(cx/29,cy/41)
    for x,xx in zip(xs,xs[1:]):
        mid=(x+xx)/2
        for sign in (-1,1):
            toward=(0,0,sign)
            la,lb=line(x,sign),line(xx,sign)
            t=tunnel_at(mid) if tunnel_at(mid) and abs(mid-tunnel_at(mid)[0])<tunnel_at(mid)[2] else None
            # A second, much higher opening sits directly over the
            # sixth tunnel. Leave the web of rock between the two.
            strips=[(-3,top,-3,top)]
            if t:
                oa,ob=opening(x,sign),opening(xx,sign)
                strips=[(-3,oa[0],-3,ob[0]),(oa[1],top,ob[1],top)]
            if sign>0 and WEST<mid<EAST:
                low,_,other,_=strips.pop()
                strips.extend([(low,SILL,other,SILL),(SOFFIT,top,SOFFIT,top)])
                # Return the hollow through to the carved east-facing
                # entrance. Its southern edge follows the natural flank.
                for y,dy in ((SILL,1),(SOFFIT,-1)):
                    hill._face(b,[P(x,y,1),P(xx,y,1),(xx,y,BACK),(x,y,BACK)],
                               'rock',(0,dy,0),.8)
                _zip(b,[(x,y,BACK) for y in rows if SILL<=y<=SOFFIT],
                     [(xx,y,BACK) for y in rows if SILL<=y<=SOFFIT],
                     'rock',(0,0,1),shade)
            for lo_a,hi_a,lo_b,hi_b in strips:
                A=[P(x,y,sign) for y in la if lo_a-1e-9<=y<=hi_a+1e-9]
                B=[P(xx,y,sign) for y in lb if lo_b-1e-9<=y<=hi_b+1e-9]
                _zip(b,A,B,'rock',toward,shade)
        # The deck, cut open above the walled approach to the Seventh Gate.
        wa,wb=width(x,top),width(xx,top)
        if SPUR_SLOT[0]<=mid<=SPUR_SLOT[1]:
            b.quad((x,top,-wa),(x,top,-slot),(xx,top,-slot),(xx,top,-wb),'rock',1.12)
            b.quad((x,top,slot),(x,top,wa),(xx,top,wb),(xx,top,slot),'rock',1.12)
        elif -38 < mid < 10:
            # Make room for the stair AND the undercroft. Lower the rock
            # under the paving. Keep the top edges shared on all four
            # sides so the collision shell has no hanging nodes.
            from undercroft import FLOOR
            def section(u,w):
                if u in (-38,10):return [(u,top,-w),(u,top,w)]
                base=FLOOR-.68 if -30<=u<=6 else top
                return [(u,top,-w),(u,top,-26),(u,base,-24),(u,base,6),(u,top,8),(u,top,w)]
            a,c=section(x,wa),section(xx,wb)
            if len(a)==len(c):
                for i in range(len(a)-1):
                    b.quad(a[i],a[i+1],c[i+1],c[i],'rock')
            elif len(a)==2:
                b.quad(a[0],a[1],c[-1],c[-2],'rock')
                for i in range(len(c)-2):b.face([a[0],c[i+1],c[i]],'rock')
            else:
                b.quad(a[-2],a[-1],c[1],c[0],'rock')
                for i in range(len(a)-2):b.face([a[i],a[i+1],c[0]],'rock')
        else:b.quad((x,top,-wa),(x,top,wa),(xx,top,wb),(xx,top,-wb),'rock',1.12)
        t=tunnel_at(mid)
        if t and abs(mid-t[0])<t[2]:
            cx,base,r,spring=t
            arch=lambda p:base+spring+arc_rise(p,cx,r)
            y,yy=arch(x),arch(xx)
            b.quad((x,y,-width(x,y)),(xx,yy,-width(xx,yy)),(xx,yy,width(xx,yy)),(x,y,width(x,y)),'stone',.82)
            b.quad((x,base,-width(x,base)),(x,base,width(x,base)),(xx,base,width(xx,base)),(xx,base,-width(xx,base)),'paving')
    # Tunnel jambs, stitched across the shell through the line's breakpoints.
    for cx,base,r,spring in tunnels:
        for sign in (-1,1):
            x=cx+r*sign
            if not sections[0][0]<x<sections[-1][0]:continue
            ys=[y for y in line(x,1) if base-1e-9<=y<=base+spring+1e-9]
            L=[(x,y,-width(x,y)) for y in ys];R=[(x,y,width(x,y)) for y in ys]
            _zip(b,L,R,'stone',(-sign,0,0),lambda cx_,cy_:1)
    # East end of the recess. Its west end is the entry arch.
    heights=[y for y in rows if SILL<=y<=SOFFIT]
    _zip(b,[P(EAST,y,1) for y in heights],[(EAST,y,BACK) for y in heights],
         'rock',(-1,0,0),shade)
    # End caps, through the same breakpoints as the flanks.
    for x in (sections[0][0],sections[-1][0]):
        ys=line(x,1)
        t=tunnel_at(x)
        if t:ys=[y for y in ys if y>=t[1]+t[3]+arc_rise(x,t[0],t[2])-1e-9]
        L=[P(x,y,-1) for y in ys];R=[P(x,y,1) for y in ys]
        _zip(b,L,R,'rock',(-1 if x==sections[0][0] else 1,0,0),lambda cx_,cy_:1)
    # Flat-shaded, so the clefts and ledges read as broken rock rather than plaster.
    obj=b.object('Eastern rock prow, five open arched tunnels and the Citadel entrance',coll,False)
    obj['reference']='ROTK V.1: east-facing keel. The clefts and rock fracture are inferred.'
    return obj


def landmark_pins(views):
    """Place labels at visible features. A lens target may sit behind a wall."""
    import palace
    reconstructed={'guesthouse','messengers','healing','hallows','fen-hollen','alley',
                   'market','potters','fountain','stables','seventh-gate','prow','paved-way',
                   'throne','kings-house','high-court','tenements','vaults','ascent',
                   'seedling','threshold','anor','lampwrights','arcade','fourth-street','fifth-street',
                   'ward','viaduct','merethrond','cloister','north-way','mess','north-room','north-window','greensward','stores','wall-walk',
                   'bastions','playing-green','lamp-shop','gate-porter','silent-way','stewards-porch','stewards','effigies'}
    points={
        **{name+'-gate':radial(RADII[i]+1.1,GATES[i],HEIGHTS[i]+11.6)
           for i,name in enumerate(('second','third','fourth','fifth','sixth'),1)},
        'gate':(RADII[0]+10,26.92,0),
        'bastions':(329.57,18.43,-37.32),
        'gate-gallery':(RADII[0],30.56,0),
        'bastion-watch':(324.08,18.42,30.77),
        'tower-passage':radial(RADII[1]-1.78,-.52,HEIGHTS[1]+WALL_H[1]+circles.WALL_WALK+1.836),
        'silent-way':(-201.5143,166.35,7.4988),
        'stewards-porch':(-393.,157.41,6.42),
        'stewards':(-393.,155.3,18.),
        'arcade':radial(275.1,-.25,8.9),
        'merethrond':(palace.FEAST[0],239.4,palace.FEAST[1]),
        'north-room':(palace.GUESTS[0],233.4,palace.GUESTS[1]),
        'north-way':(-7.61,219.3,-59.12),
        'mess':(palace.MESS[0],225.4,palace.MESS[1]),
        'stores':(-8.75,217.91,-23.56),
        'ward':(38.,195.,88.9),
        'terraces':radial(RADII[3]+3,GATES[3],HEIGHTS[3]+25),
        'citadel':(42,HEIGHTS[-1]+2.6,0),
        'tree':(36,HEIGHTS[-1]+12.8,0),
        'anor':(palace.TOWER[0]+2.92,293.,palace.TOWER[1]+1.26),
        'high-court':(6.7,227.5,0),
        'kings-house':(palace.HOUSE[0],237.5,palace.HOUSE[1]),
        'seventh-gate':(citadel.GATE_END[0]+5.,citadel.GATE_SPRING+7.4,0),
        'prow':(citadel.PROW_TIP+.6,HEIGHTS[-1]+1.4,0),
        'healing':(26.,201.,92.),
        'hallows':(-403.,hill.STREET_Y+32.,0),
        'fen-hollen':(-RADII[5]-1,HEIGHTS[5]+6,0),
        'guesthouse':(lodgings.INN[0],17.,lodgings.INN[2]),
        'messengers':(lodgings.STABLE[0],lodgings.STABLE[1]+16.,lodgings.STABLE[2]),
        'threshold':(RADII[0]-15.6,10.,7.),
        'fountain':(283.89,4.42,-7.79),
    }
    pins=[dict(id='tower',name='Tower of Ecthelion',viewpoint='afterglow',
               position=[palace.TOWER[0],305.,palace.TOWER[1]],reference='ROTK-V.1',
               reconstruction=False)]
    for v in views:
        if v['category'] not in ('landmark','street'):continue
        key=v['id']
        pins.append(dict(id=key,name=v['title'],viewpoint=key,reference=v['reference'],
                         position=points.get(key,v.get('subject',v['target'])),
                         reconstruction=key in reconstructed or v['reference']=='reconstruction'))
    return pins


def build():
    import healing
    structures=collection('Seven circles and connecting routes')
    courts=collection('Vaults and service courts')
    defences=collection('Gate, watch towers and the fortified shoulder')
    walls,roads,wall_solids=city_walls(True,courts)
    walls.object('Seven walled levels, gatehouses and wall stairs',structures)
    roads.object('Reconstructed streets',structures)
    spires,spire_solids,spire_records=city_spires()
    spires.object('Square towers raised against the tier walls',defences)
    ramp,ramp_solids=ramps();ramp.object('Ramps against the walls and the sixth-circle climb',structures)
    spur=make_spur(structures)
    export(structures,'structure.glb')
    export(courts,'courts.glb')

    landmarks=collection('Individually authored landmarks')
    works,citadel_record=citadel_works()
    furnishings=Batch()
    gate_work=great_gate()
    tower_court=tower_and_court(furnishings)
    old_tree=white_tree()
    gardens=healing_gardens()
    tombs=hallows()
    # Keep both editable masters below the single-file limit. Their nodes
    # load together before the first frame and share the same flight BVH.
    landmark_batches=[
        ('Great Gate',gate_work,defences),
        ('Tower of Ecthelion and Court of the Fountain',tower_court,landmarks),
        ('Citadel approach, Seventh Gate, seven towers, prow battlement and halls',works,landmarks),
        ('Old White Tree',old_tree,landmarks),
        ('Houses of Healing and gardens',gardens,landmarks),
        ('Fen Hollen, the winding road and Rath Dinen',tombs,defences),
        ('Old Guesthouse on Rath Celerdain',lodgings.guesthouse(Batch,facade,roof),landmarks),
        ('Stables and lodgings of the errand-riders',lodgings.messengers(Batch,facade,roof),landmarks)]
    for name,batch,group in landmark_batches:
        node=batch.object(name,group,batch is old_tree)
        if batch is tower_court:node['towerHall']=True
        if batch is tombs:node['hallows']=True
    export(landmarks,'landmarks.glb')
    export(defences,'defences.glb')
    interior=collection('Tower Hall interior')
    furnishings.object('Kings, columns, throne and gilded vault ribs',interior)['towerHall']=True
    export(interior,'tower-hall.glb')

    landscape=collection('Regional landscape')
    outer=outer_terrain();outer.object('Regional terrain outside the near sector',landscape,True)
    obj=terrain_mesh(145,NEAR_BOUNDS).object('Near terrain distant LOD',landscape,True)
    obj['nearTerrainLow']=True
    regional_details=landscape_details()
    regional_details.object('Pelennor farmland, roads, Rammas Echor and Anduin',landscape)
    ruins=waterfront(Batch,surface_height)
    ruins.object('Osgiliath, deserted streets on both banks',landscape)
    crossings=regional_landmarks()
    crossings.object('Outwall gates, Causeway Forts, Harlond quays and broken bridge of Osgiliath',landscape)
    site=stable_site()
    stable=Batch()
    stable.append(stable_yard(Batch)[0],tuple(site['position']),site['yaw'])
    stable.object('Stables on the eastern road',landscape)
    export(landscape,'landscape-low.glb')
    near=collection('Terrain near the city')
    near_terrain=terrain_mesh(24,(-3800,1400,-2800,2800))
    import strata, frost
    # Split the rock and its bearing surface together. The same
    # frost-shattered solids are reused by the collision mesh below.
    ledges=frost.refine(strata.build(near_terrain,base_height))
    near_terrain=frost.refine(near_terrain)
    near_terrain.object('Detailed Mindolluin terrain',near,True)
    ledges.object('Exposed strata of Mindolluin',near)
    export(near,'landscape-near.glb')
    ascent=collection('The high field of Mindolluin')
    climb,bank=mindolluin.populate(Batch,ascent,surface_height)
    export(ascent,'landscape-ascent.glb')

    layout=house_layout()
    market_props=street_props(Batch)
    sectors=[];distant=collection('Complete distant city')
    colliders=Batch();colliders.append(wall_solids);colliders.append(ramp_solids);colliders.append(spire_solids)
    for _,batch,_ in landmark_batches:
        if 'bough' not in batch.m:
            colliders.append(batch)
            continue
        # Alpha-cut leaf sprays are porous. Keep the actual limbs and
        # roots as solid geometry, with a free path between crowns.
        for face,m in zip(batch.f,batch.m):
            if m!='bough':
                colliders.face([batch.v[k] for k in face],m,uv=[batch.uv[k] for k in face])
    colliders.append(furnishings)
    colliders.append(regional_details)
    colliders.append(crossings)
    colliders.append(ruins)
    site=stable_site();colliders.append(stable_yard(Batch)[1],tuple(site['position']),site['yaw'])
    market=market_layout()
    for level in range(6):
        # The wide first circle has four rows of homes. Stream each side
        # in quarters, the second in halves, and the lighter upper sides whole.
        parts = (4,2,1,1,1,1)[level]
        span = circles.level_arc(level)[1]/parts
        for half,index in ((side,n) for side in ('north','south') for n in range(parts)):
            key=f'level-{level+1}-{half}'+(f'-{index+1}' if index else '')
            start,stop=index*span,(index+1)*span
            def belongs(x,z):
                return (z<0)==(half=='north') and min(parts-1,int(abs(math.atan2(z,x))/span))==index
            high=Batch();medium=Batch()
            doors=[]
            chosen=[a for a in layout if a['level']==level and belongs(a['position'][0],a['position'][2])]
            for a in chosen:
                kit=tuple(a['kit'])
                extension=tuple(a.get('wing',{}).items())
                stairs=a.get('stairs',False)
                home=house_kit(kit,True,extension,stairs,sills=a['sillLimits'])
                high.append(home,a['position'],a['yaw'],shade=a['shade'])
                doors.append((a['position'],a['yaw'],home.doors))
                low=house_kit(kit,False,extension,stairs,sills=a['sillLimits'])
                medium.append(low,a['position'],a['yaw'],shade=a['shade'])
                colliders.append(house_kit(kit,False,extension,stairs,collision=True),a['position'],a['yaw'])
            for site in wards.plan()[1]:
                p=site['position']
                if site['level']!=level or not belongs(p[0],p[2]):continue
                high.append(kindreds.building(citadel_kit(),site),p,site['yaw'])
                lod=kindreds.building(citadel_kit(),site,False)
                medium.append(lod,p,site['yaw'])
                colliders.append(lod,p,site['yaw'])
            if level==0:
                for link in wards.plan()[2]:
                    x,_,z=link.origin
                    if not belongs(x,z):continue
                    yaw=PI/2-link.angle
                    high.append(arcades.bridge(citadel_kit(),link),link.origin,yaw)
                    arch_lod=arcades.bridge(citadel_kit(),link,False)
                    medium.append(arch_lod,link.origin,yaw)
                    colliders.append(arch_lod,link.origin,yaw)
            if level==0 and half=='north' and not index:
                court, seats=fountain_court(Batch)
                high.append(court)
                medium.append(court)
                colliders.append(seats)
                fountain=drinking_fountain(Batch)
                high.append(fountain,SQUARE)
                medium.append(fountain,SQUARE)
                colliders.tube(SQUARE,transform((0,.9,0),SQUARE),1.52,1.52,'stone',12)
                colliders.tube(SQUARE,transform((0,2.4,0),SQUARE),.64,.64,'stone',10)
            if level==MARKET[0] and half=='south':
                for j,stall in enumerate(market):
                    origin=tuple(stall['position']);yaw=stall['yaw']
                    high.append(market_stall(Batch,j),origin,yaw)
                    medium.append(market_stall(Batch,j,False),origin,yaw)
                    colliders.box(transform((0,.49,.69),origin,yaw),(4.88,1.044,1.12),'wood',yaw)
                    colliders.box(transform((0,1.23,-1.36),origin,yaw),(4.86,.11,.44),'wood',yaw)
                    for dx in (-2.41,2.41):
                        for dz,top in ((-1.42,3.34),(1.44,2.74)):
                            colliders.box(transform((dx,top*.5-.04,dz),origin,yaw),(.125,top+.08,.125),'wood',yaw)
                    loads=[('barrel' if j%2 else 'crate',3.4,-.4,0)]
                    if j%3==0:loads.append(('crate',-3.3,.5,.4))
                    for prop,dx,dz,turn in loads:
                        pos=transform((dx,-.016,dz),origin,yaw)
                        high.append(market_props[prop],pos,yaw+turn,shade=.94)
                        for b in (medium,colliders):
                            if prop=='crate':
                                b.box(transform((0,.546,0),pos),(1,1.092,1),'wood',yaw+turn)
                            else:b.tube(pos,transform((0,1.05,0),pos),.423,.423,'wood',12)
                radius=outer_back(level)-5.0
                angle=MARKET[1]+.012
                wagon=radial(radius,angle,HEIGHTS[level]-.016)
                well,turn=cooperage.well_site()
                for batch in (high,medium,colliders):
                    for kit,pos,yaw in ((cooperage.wain,wagon,PI/2-angle),(cooperage.well,well,turn)):
                        batch.append(kit(Batch,batch is high,batch is colliders),pos,yaw,shade=.95)
            for x,y,z in street_standards(level):
                if not belongs(x,z):continue
                high.append(market_props['lamp'],(x,y,z))
                if level==5:medium.append(market_props['lamp'],(x,y,z))
                colliders.tube((x,y,z),(x,y+.5,z),.24,.15,'stone',8)
                colliders.tube((x,y+.5,z),(x,y+3.15,z),.113,.09,'metal',6)
                colliders.tube((x,y+3.15,z),(x,y+3.94,z),.194,.273,'metal',6)
            hc=collection(key+' detailed');high.object(key,hc)
            carpentry.add_doors(hc,doors,Batch,transform)
            if level==MARKET[0] and half=='south':
                provisions.stock(hc,market,Batch,transform)
                ware.place(hc,market,Batch,transform)
            export(hc,key+'-high.glb')
            mc=collection(key+' distant');mo=medium.object(key+' massing',mc);mo['sector']=key
            export(mc,key+'-mid.glb');distant.objects.append(mo.copy())
            r=RADII[level]
            sectors.append({'id':key,'name':f'Circle {level+1} · {half}','level':level+1,
                'angles':[-stop,-start] if half=='north' else [start,stop], 'houses':len(chosen),
                'bounds':{'min':[-r,HEIGHTS[level],-r if half=='north' else 0],'max':[r,HEIGHTS[level]+36,0 if half=='north' else r]},
                'lods':[{'url':f'assets/{key}-mid.glb','distance':1800,'kind':'medium'},{'url':f'assets/{key}-high.glb','distance':210,'kind':'high'}],
                'collision':'assets/collision.glb','reconstruction':True,'references':['ROTK-V.1','ROTK-V.4','tolkien-city-sketch','Kings-Letter','reconstruction']})
    export(distant,'city-distant.glb')

    vegetation=collection('Instanced foothill groves, orchards, farms and horses')
    tree_kits={}
    for kind in ['broad','pine','cypress']:
        for variant in range(3):
            tb=Batch();tree(tb,0,0,0,1,kind,variant)
            tree_kits[(kind,variant)]=Geometry(tb,True)
            tree_kits[(kind,variant)].kit=f'grove_{kind}_{variant}'
    horse_kits={}
    for coat in ['bay','chestnut','grey','black']:
        for pose in ['grazing','standing']:
            hb=Batch();horse(hb,coat,pose)
            horse_kits[(coat,pose)]=Geometry(hb,True)
            horse_kits[(coat,pose)].kit=f'pasture_{coat}_{pose}'
    planting=vegetation_layout()
    for j,item in enumerate(planting):
        node=Object(f'{item["zone"]} tree {j}',tree_kits[(item['kind'],item['variant'])])
        node.position=tuple(item['position']);s=item['scale'];node.scale=(s,s,s);node.yaw=item['yaw']
        node['planting']=item['zone'];vegetation.objects.append(node)
        x,y,z=node.position
        colliders.tube((x,y,z),(x,y+7*s,z),.36*s,.14*s,'bark',6)
    horses=horse_layout()
    for j,item in enumerate(horses):
        node=Object(f'Pelennor horse {j}',horse_kits[(item['coat'],item['pose'])])
        node.position=tuple(item['position']);node.yaw=item['yaw']
        node['animal']='horse';node['coat']=item['coat'];node['pose']=item['pose'];node['herd']=item['herd']
        vegetation.objects.append(node)
        x,y,z=node.position
        colliders.box((x,y+1.08,z),(1.75,.7,.8),'hide',node.yaw)
    farm_kits=[(Geometry(mesh),solid) for mesh,solid in (farmstead(Batch,i) for i in range(4))]
    for i,(geo,_) in enumerate(farm_kits):geo.kit=f'farmyard_{i}'
    for j,item in enumerate(farm_layout()):
        farm_geometry,farm_kit=farm_kits[item['variant']]
        node=Object(f'Pelennor farm {j}',farm_geometry);node.position=tuple(item['position']);node.yaw=item['yaw']
        vegetation.objects.append(node)
        colliders.append(farm_kit,node.position,node.yaw)
    orchard_works(vegetation,colliders)
    export(vegetation,'farms-and-orchards.glb')

    population=population_layout()
    # The offline crossing solver shares the viewer's lane geometry.
    # Publish the JSON only after verifying every relative arrival time.
    traffic=subprocess.run(['node','--experimental-strip-types',str(ROOT/'scripts/arrange-traffic.mjs')],
                           input=json.dumps(population),text=True,stdout=subprocess.PIPE,check=True,cwd=ROOT)
    (ROOT/'public/population.json').write_text(traffic.stdout)

    collision=collection('Collision geometry')
    colliders.object('Walls, roofs, gates, courts and connecting routes',collision)
    near_terrain.object('Near terrain collision',collision)
    ledges.object('Mindolluin rock ledges',collision)
    climb.object('Steps to the high field',collision)
    bank.object('Ledge on the high field',collision)
    outer.object('Regional terrain collision',collision)
    collision.objects.append(spur.copy())
    export(collision,'collision.glb')

    views=json.loads((ROOT/'assets/source/viewpoints.json').read_text())
    manifest={
        'version':1,'revision':'3019.21','units':'metres','orientation':{'east':'+X','up':'+Y','north':'-Z'},
        'initialAssets':['assets/landscape-low.glb','assets/structure.glb','assets/defences.glb','assets/courts.glb','assets/landmarks.glb','assets/city-distant.glb'],
        'interior':{'url':'assets/tower-hall.glb','centre':[-20,224,0],'halfSize':[25,12,18],'enter':68,'leave':168},
        'ascent':mindolluin.AREA,
        'healing':healing.survey(transform),
        'landscapeDetail':'assets/landscape-near.glb','vegetation':'assets/farms-and-orchards.glb','vegetationDetail':'assets/woodland.glb',
        'population':{'path':'population.json','figures':'assets/figures.glb','counts':population['counts']},
        'collisionGeometry':'assets/collision.glb','collisionIndex':'assets/collision-index.bin.gz','bounds':{'min':[BOUNDS[0]+100,-20,BOUNDS[2]+500],'max':[BOUNDS[1]-500,4800,BOUNDS[3]-500]},
        'region':{'reference':'ROTK V.1, V.4 and Gondor map. Curves inferred.',
                  'rammasLength':round(sum(math.dist(a,c) for _,a,c in rammas_segments()),2),
                  'causeway':CAUSEWAY,'forts':[s[:2] for s in FORT_SITES],'northGate':NORTH_GATE,
                  'southGate':SOUTH_GATE,'portGate':PORT_GATE,'osgiliath':OSGILIATH,'harlond':HARLOND,
                  'causewayDistance':round(gate_distance(*CAUSEWAY),2)},
        'levels':[{'id':i+1,'radius':r,'height':h,'gateAngle':g,'gatePosition':list(radial(r,g,h))} for i,(r,h,g) in enumerate(zip(RADII,HEIGHTS,GATES))],
        'tunnels':[{'level':i+1,'centre':[street_radius(i),HEIGHTS[i]+4,0],'exitHalfWidth':spur_width(street_radius(i),HEIGHTS[i]+4)+4,'clearWidth':12.6} for i in range(1,6)],
        'routes':{'reference':'ROTK-V.1; reconstruction','ramps':[{'gate':i+1,'level':i,'foot':[round(v,3) for v in ramp_path(i,0)],'landing':[round(v,3) for v in ramp_path(i,1)],'length':round(circles.ramp_length(i),2),'grade':round(circles.ramp_grade(i),4),'stepped':circles.ramp_grade(i)>circles.STEP_GRADE} for i in range(1,6)],
                  'archedLanes':[dict(angle=p.angle,row=p.row,centre=[round(v,3) for v in p.origin],width=round(p.span,3),deck=p.deck,gallery=p.upper) for p in wards.plan()[2]],
                  'stairs':[posterns.schedule(k) for k in range(5)]},
        'sectors':sectors,'viewpoints':views,'farmyards':farm_layout(),
        'landmarks':landmark_pins(views),
        'citadel':{'source':'assets/source/citadel.py','reference':'ROTK-V.1; reconstruction',
                   'portal':[round(v,3) for v in APPROACH.point(0)],'gate':list(citadel.GATE_END),
                   'portalDirection':citadel_record['portalDirection'],'recessX':citadel_record['recessX'],
                   'approachLength':round(APPROACH.length,2),'coveredLength':round(APPROACH.covered,2),
                   'royalPrecinct':citadel_record['royalPrecinct'],'towers':citadel_record['towers']},
        'counts':{'houses':len(layout),'wings':sum('wing' in a for a in layout),
                  'raised':sum('addedFloors' in a for a in layout),'addedFloors':sum(a.get('addedFloors',0) for a in layout),'outsideStairs':sum('stairs' in a for a in layout),'crossLaneArches':len(wards.plan()[2]),'emptyCourts':len(wards.plan()[1]),'houseKits':len({tuple(a['kit']) for a in layout}),'towers':len(spire_records),'terraces':7,'districts':len(sectors),
                  'authoredSurfaceSets':7,'scannedSurfaceSets':10,'ruinedLots':len(osgiliath_layout()),'thornBushes':len(field_edges()[1]),'fieldWalls':len(field_edges()[0])+len(field_boundaries()),'landscapeTrees':len(planting),'horses':len(horses),
                  'population':len(population['agents'])},
        'terrain':{'westernWalls':rear.contacts(surface_height),'source':'assets/source/city.py:terrain_height','nearStep':24,'cragStep':8,'regionalRidgeSplits':[2,3,4],'distantStep':145,'mindolluinPeak':list(MINDOLLUIN_PEAK[:3]),'shoulder':'narrow shoulder at the height of the fifth wall from the Hill of Guard to the precipice of Mindolluin; the Citadel stands free',
                   'ridgeSource':'assets/source/landforms.py','whiteMountainsSpine':[list(p[:3]) for p in WHITE_MOUNTAINS_SPINE],
                   'placement':'White Mountains extend west-northwest from Mindolluin; Ephel Duath lies east of Anduin and runs north-south',
                   'reference':'tolkien-1948; ROTK V.1; exact crest positions and elevations reconstructed',
                   'precipice':{'source':'assets/source/hill.py:precipice_cap','axisX':hill.PRECIPICE_X,'footX':hill.ENCLOSURE_WEST,'gapFromCitadelWall':round(-RADII[6]-hill.ENCLOSURE_WEST,1),'reference':'ROTK V.1, VI.5; reconstruction'},
                   'citadelShoulder':{'source':'assets/source/city.py:citadel_shoulder','westX':CITADEL_SHOULDER_WEST,'eastX':CITADEL_SHOULDER_EAST,'summit':[-770,-30],'saddle':[-1000,-60],'reference':'ROTK V.1; local contours reconstructed'},
                   'hillPatch':{'source':'assets/source/hill.py:hill_relief','bounds':[round(v,3) for v in HILL_BOUNDS],'step':[round(v,3) for v in HILL_STEP],'reference':'ROTK V.1, tolkien-1948; local relief reconstructed'},
                   'rathDinen':{'source':'assets/source/hill.py:rath_dinen','fenHollen':[round(-RADII[5],2),hill.SIXTH_Y,0.0],
                                'road':{'bends':2*hill.LANE_WAVES,'length':round(hill.lane_length(),1),'grade':round(hill.lane_grade(),4),'from':hill.SIXTH_Y,'to':hill.STREET_Y,'halfWidth':hill.LANE_HALF,
                                        'line':[[round(x,2),round(y,2),round(z,2)] for x,y,z,_,_ in hill.lane_points()]},
                                'hallowsGate':[hill.GATE_X,hill.STREET_Y,0.0],
                                'street':{'height':hill.STREET_Y,'east':round(hill.STREET_EAST,2),'west':hill.STREET_WEST,'halfWidth':hill.STREET_HALF,
                                          'line':[[round(float(x),2),round(hill.street_z(float(x)),2)] for x in np.arange(hill.STREET_EAST-3,hill.STREET_WEST-1,-4)]},
                                'tombs':len(hill.tomb_footprints()),'statues':len(hill.statue_sites())+2+len(list(hill.descent_sites())),
                                'reference':'ROTK V.1, V.4, V.7; reconstruction'}},
        'sources':{'Kings-Letter':'https://www.tolkienestate.com/painting/calligraphy/','Letter-211':'https://www.tolkienestate.com/letters/letter-to-a-reader-rhona-beare-oct-1958/','FOTR-II.2':'The Fellowship of the Ring, Book II, chapter 2','HoME-IX':'Sauron Defeated, Many Partings, the plan of the Citadel','film-arrival':'https://en.wikipedia.org/wiki/Minas_Tirith#Film','film-arrival-amc':'https://www.amctheatres.com/movies/lord-of-the-rings-return-of-the-king-2024-76432','weta-003':'https://www.wetanz.com/us/minas-tirith','tolkien-1948':'https://www.tolkienestate.com/painting/maps/','tolkien-city-sketch':'https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Minas_Tirith.jpg','ROTK-V.1':'The Return of the King, Book V, chapter 1','ROTK-V.4':'The Return of the King, Book V, chapter 4','ROTK-V.7':'The Return of the King, Book V, chapter 7','ROTK-V.8':'The Return of the King, Book V, chapter 8','ROTK-VI.5':'The Return of the King, Book VI, chapter 5','TTT-IV.4':'The Two Towers, Book IV, chapter 4','reconstruction':'Original reconstruction; not directly shown by primary sources'},
    }
    # The public index needs delivery lengths after mesh optimization.
    # Keep the last complete version available during an asset rebuild.
    draft=RAW/'.scene-manifest.tmp'
    draft.write_text(json.dumps(manifest,indent=2))
    draft.replace(RAW/'.scene-manifest.pending')
    import city_plan
    city_plan.save(city_plan.gather(layout,works,tower_court,citadel_record,surface_height))
    (ROOT/'assets/source/ancient-courts.json').write_text(json.dumps(wards.plan()[1],indent=2))
    (ROOT/'assets/source/house-layout.json').write_text(json.dumps([dict(a,size=[round(v,3) for v in house_size(tuple(a['kit']))]) for a in layout],indent=2))
    entries=',\n'.join('  '+json.dumps(row,separators=(',',':')) for row in wards.routes())
    (ROOT/'assets/source/entrances.json').write_text('[\n'+entries+'\n]\n')
    # Keep one planting record per line for readable diffs in this large plan.
    lines=(',\n').join('  '+json.dumps(t,separators=(',',':')) for t in planting)
    (ROOT/'assets/source/planting-layout.json').write_text('[\n'+lines+'\n]\n')
    (ROOT/'assets/source/horse-layout.json').write_text(json.dumps(horses,indent=2))
    (ROOT/'assets/source/spire-layout.json').write_text(json.dumps(spire_records,indent=2))
    (ROOT/'assets/source/model.json').write_text(json.dumps({'generator':'city.py','seed':3019,'units':'metres','up':'+Y','radii':RADII,'heights':HEIGHTS,'gateAngles':GATES,'materials':PALETTE,'views':'viewpoints.json','layout':'house-layout.json','vacant':'ancient-courts.json','reference':'../../docs/REFERENCE-SPECIFICATION.md'},indent=2))
    (ROOT/'assets/source/citadel-layout.json').write_text(json.dumps(citadel_record,indent=2))
    print(f'COMPLETE: {len(layout)} houses; {len(sectors)} independent districts; no DCC dependency.',flush=True)


if __name__=='__main__':build()
