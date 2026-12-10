"""Original parametric Minas Tirith, authored in metres without a DCC application.
Run: python3 assets/source/city.py. Reference authority: docs/REFERENCE-SPECIFICATION.md.
"""
import math
import json
import random
import sys
import numpy as np
from pathlib import Path
from functools import lru_cache
from mesh import Vector, Geometry, Object, Collection, export_glb
from architecture import (HOUSE_KIT_COUNT, HOUSE_KITS, beacon, build_great_gate,
                          broken_bridge, build_house, build_tower_and_court,
                          causeway_fort, farmstead, harlond_quays, stable_yard, street_props)
from population import build_population
import citadel
from citadel import ApproachPath, PORTAL_T, PORTAL_FLOOR, HALF as APPROACH_HALF, WALL as APPROACH_WALL
from landforms import (MINDOLLUIN_PEAK, WHITE_MOUNTAINS_SPINE, terrain_noise,
                       white_mountains_height, eastern_mountains_height)
import hill
ROOT=Path(__file__).resolve().parents[2]
RAW=ROOT/'assets/source/exports'
RAW.mkdir(parents=True,exist_ok=True)
ONLY=set(sys.argv[sys.argv.index('--only')+1].split(',')) if '--only' in sys.argv else set()
random.seed(3019)
PI=math.pi
TAU=PI*2
RADII=[410,352,294,236,184,134,86]
HEIGHTS=[round(213.36*i/6,2) for i in range(7)]
GATES=[0,-.68,.78,-.86,.96,-1.05,0]
ARC=2.28
PALACE_REAR_X=-62.5
CLIFF_FRONT_X=PALACE_REAR_X+.25
PALACE_ROOF_Y=252.4      # Tower Hall roof ridge; the rock is flush with the hall below it
PALACE_HALF_WIDTH=21.5   # the hall spans Z -26.5..16.5 about the ridge axis Z=-5
SPUR_SECTIONS=[(-70,43.92),(30,37),(145,29),(245,21),(325,12),(382,.7)]
# X, crest elevation, north/south foot widths, north/south upper widths.
# The first section is buried in Mindolluin; the final face meets the great hall.
# The narrow northern flank leaves the Hallows terrace and approach exposed.
# Exact profile and palace contact are reconstruction, not surveyed film geometry.
PALACE_RIDGE=[
    (-1080,710,260,370,135,205),(-740,650,220,305,125,175),
    (-540,535,170,250,96,135),
    (-410,470,140,210,82,115),(-320,395,72,174,66,96),
    (-220,348,70,137,59,80),(-130,314,70,108,54,67),
    (-88,289,62,66,47,50),(CLIFF_FRONT_X,271,56,56,44,44),
]
PALETTE = {
    'stone': (.72, .70, .64), 'trim': (.83, .81, .74),
    'roof': (.30, .34, .34), 'roof_warm': (.39, .29, .24),
    'dark': (.08, .095, .092), 'wood': (.24, .18, .12),
    'metal': (.12, .15, .16), 'rock': (.40, .42, .39),
    'paving': (.57, .55, .48), 'terrain': (.60, .66, .45),
    'water': (.15, .33, .34), 'leaves': (.21, .32, .18),
    'bark': (.25, .22, .17), 'white_bark': (.81, .80, .72),
    'garden': (.35, .43, .22), 'banner': (.10, .17, .19), 'mountain': (.54,.57,.55),
    'hide': (1, 1, 1), 'gold': (.72, .55, .22), 'cloth': (.72, .69, .57),
    'white_banner': (.91, .90, .82), 'glow': (1, .69, .28), 'lamp': (.82, .64, .35),
    'flame': (1, .74, .40), 'silver': (.86, .88, .90),
    'verdigris': (.36, .52, .46),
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



def river_centre(z):
    return 5550+240*math.sin(z/2100)+90*math.sin(z/610)


def riverbank_height(distance):
    profile=[(178,-5.2),(191,-4.68),(220,-2.1),(270,-.48),(330,.025),(525,.025)]
    if distance<178:return -10
    for (a,h),(c,hh) in zip(profile,profile[1:]):
        if a<=distance<=c:return h+(hh-h)*(distance-a)/(c-a)
    return .025


def surface_height(x,z):
    distance=abs(x-river_centre(z))
    if distance<=650:
        coarse=coarse_regional_height(x,z)+.025
        height=max(riverbank_height(distance),coarse)
        blend=max(0,min(1,(distance-525)/125))
        return height*(1-blend)+coarse*blend
    if hill_patch_contains(x,z):return hill_patch_height(x,z)
    if -3800<x<1400 and -2800<z<2800:return sample_grid_height(x,z,NEAR_BOUNDS,24,near_height)
    return coarse_regional_height(x,z)


def palace_ridge_section(x):
    """Crest elevation and north/south foot and upper widths of the palace ridge at X."""
    for a,c in zip(PALACE_RIDGE,PALACE_RIDGE[1:]):
        if a[0]<=x<=c[0]:
            f=(x-a[0])/(c[0]-a[0])
            return [aa+(cc-aa)*f for aa,cc in zip(a[1:],c[1:])]
    raise ValueError('Palace ridge point outside authored sections')


def palace_crest_relief(x):
    """Knolls and saddles that break the ridge's straight inland crest.

    Zero behind the hall, so the nose keeps its measured contact. West of the
    shoulder's summit the buried ridge is lowered beneath the saddle.
    """
    inland=hill.smoothstep(-210,-340,x)
    if inland<=0:return 0
    # Pointed knolls between broader saddles, at two scales.
    k=terrain_noise(x/112+2.7,5.9)
    knolls=46*max(0,k)**.8-24*max(0,-k)+15*terrain_noise(x/43+8,1.3)
    # West of the shoulder's summit the buried ridge dives under the saddle.
    return knolls*inland-150*hill.smoothstep(-830,-980,x)


def city_clearance(x,z):
    """Horizontal distance from the walled sector of the city (radius 452 m)."""
    radius=math.hypot(x,z);angle=abs(math.atan2(z,x))
    if angle<=ARC:return max(0,radius-452)
    ex,ez=math.cos(ARC),math.sin(ARC)
    px,pz=x,abs(z)
    t=max(0,min(452,px*ex+pz*ez))
    return math.hypot(px-ex*t,pz-ez*t)


CITADEL_SHOULDER_WEST=-1060   # buried in Mindolluin; the palace ridge starts at -1080
CITADEL_SHOULDER_EAST=-170    # behind the hall the nose stands alone, as before 3019.15


def citadel_shoulder(x,z):
    """The broad shoulder on the palace ridge's south side, away from the Hallows.

    The slope climbs to a broken band just below the ridge's south edge, so the
    ridge reads as the rock crest of a mountain shoulder rather than a slab
    standing on the hillside. Inland its flank reaches farther south and runs
    into the first foothill. The north (Hallows) side is left unchanged.
    """
    if not CITADEL_SHOULDER_WEST<x<CITADEL_SHOULDER_EAST or z<-80:return 0
    crest,_,sbase,ntop,stop=palace_ridge_section(x)
    crest+=palace_crest_relief(x)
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
            h=max(h,palace_ridge_point(x,u,1)[1]+10-60*(1-cover))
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
def terrain_height(x,z):
    base = -3 + 2.8*math.sin(x/370)*math.cos(z/530) + 1.7*math.sin((x+z)/110)
    h=max(base,white_mountains_height(x,z),mountain_shoulder(x,z),citadel_shoulder(x,z))
    radius=math.hypot(x,z);angle=abs(math.atan2(z,x))
    if x<0 and angle>ARC+.02:
        h=max(h,min(213.36,max(0,(410-radius)*213.36/324)))
    fade=hill_patch_fade(x,z)
    if fade>0:h=hill.hill_relief(x,z,h,fade)
    h=max(h,eastern_mountains_height(x,z))
    river=river_centre(z)
    d=abs(x-river)
    # The coarse regional grid stays beneath the separately authored riverbanks.
    # This prevents coarse triangles from protruding through the water surface.
    if d<315:h=-10
    elif d<525:h=min(h,-10*(1-(d-315)/210)**2)
    if angle<ARC+.04 and radius<452:
        if fade>.99 and angle>ARC+.002:
            # The 4 m patch meets the level ends without the coarse grid's
            # 6 m slot; beyond the outer wall it eases into the apron ramp.
            if radius>411:
                ramp=-2+(max(h,-2)+2)*hill.smoothstep(416,452,radius)
                h=ramp+(h-ramp)*hill.smoothstep(ARC,ARC+.12,angle)
        elif fade>.99 and radius>411:
            # Beside the outer wall the hill slopes down to its foot, not into a pit.
            h=-2+(max(h,-2)+2)*hill.smoothstep(416,452,radius)
        else:
            h=-2.0
    if 405<x<478 and abs(z)<36:
        h=-1.0
    return h


NEAR_BOUNDS=(-3800,1400,-2800,2800)
NEAR_CELLS=(int((NEAR_BOUNDS[1]-NEAR_BOUNDS[0])/24),int((NEAR_BOUNDS[3]-NEAR_BOUNDS[2])/24))
NEAR_DX=(NEAR_BOUNDS[1]-NEAR_BOUNDS[0])/NEAR_CELLS[0]
NEAR_DZ=(NEAR_BOUNDS[3]-NEAR_BOUNDS[2])/NEAR_CELLS[1]
# The Hill of Guard is sampled at 4 m inside whole 24 m cells, so its edge
# vertices lie on the coarse triangles' edges and the two meshes meet exactly.
HILL_CELLS=(134,157,99,134)
HILL_SPLIT=6
HILL_BOUNDS=(NEAR_BOUNDS[0]+HILL_CELLS[0]*NEAR_DX,NEAR_BOUNDS[0]+HILL_CELLS[1]*NEAR_DX,
             NEAR_BOUNDS[2]+HILL_CELLS[2]*NEAR_DZ,NEAR_BOUNDS[2]+HILL_CELLS[3]*NEAR_DZ)
HILL_STEP=(NEAR_DX/HILL_SPLIT,NEAR_DZ/HILL_SPLIT)
HILL_COUNT=((HILL_CELLS[1]-HILL_CELLS[0])*HILL_SPLIT,(HILL_CELLS[3]-HILL_CELLS[2])*HILL_SPLIT)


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


def hill_patch_mesh(b):
    nx,nz=HILL_COUNT
    P=lambda i,j:(HILL_BOUNDS[0]+i*HILL_STEP[0],hill_vertex(i,j),HILL_BOUNDS[2]+j*HILL_STEP[1])
    c=(.89,.94,.88,1)
    for j in range(nz):
        for i in range(nx):
            p0,p1,p2,p3=P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)
            if hill_split(i,j):
                b.face([p0,p1,p2],'terrain',c);b.face([p0,p2,p3],'terrain',c)
            else:
                b.face([p0,p1,p3],'terrain',c);b.face([p1,p2,p3],'terrain',c)


def sample_grid_height(x,z,extent,step=145,height_function=None):
    x0,x1,z0,z1=extent
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    dx,dz=(x1-x0)/nx,(z1-z0)/nz
    xi=max(0,min(nx-1,int((x-x0)/dx)));zi=max(0,min(nz-1,int((z-z0)/dz)))
    a,c=x0+xi*dx,z0+zi*dz;u=(x-a)/dx;v=(z-c)/dz
    sample=height_function or terrain_height
    h00,h01,h11,h10=sample(a,c),sample(a,c+dz),sample(a+dx,c+dz),sample(a+dx,c)
    return h00*(1-v)+h01*(v-u)+h11*u if v>=u else h00*(1-u)+h11*v+h10*(u-v)


def coarse_near_height(x,z):
    return sample_grid_height(x,z,NEAR_BOUNDS)


def coarse_regional_height(x,z):
    xs=[-10500,-3800,1400,17500];zs=[-13500,-2800,2800,13500]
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


def terrain_mesh(step=145, extent=(-10500,17500,-13500,13500)):
    b=Batch();x0,x1,z0,z1=extent
    nx,nz=int((x1-x0)/step),int((z1-z0)/step)
    dx,dz=(x1-x0)/nx,(z1-z0)/nz
    fine=extent==NEAR_BOUNDS and step<100
    if fine:hill_patch_mesh(b)
    for zi in range(nz):
        for xi in range(nx):
            if fine and HILL_CELLS[0]<=xi<HILL_CELLS[1] and HILL_CELLS[2]<=zi<HILL_CELLS[3]:continue
            pts=[]; shades=[]
            for xx,zz in [(xi,zi),(xi,zi+1),(xi+1,zi+1),(xi+1,zi)]:
                x,z=x0+xx*dx,z0+zz*dz;h=near_height(x,z) if extent==NEAR_BOUNDS and step<100 else terrain_height(x,z)
                pts.append((x,h,z))
            h=sum(p[1] for p in pts)/4
            slope=(max(p[1] for p in pts)-min(p[1] for p in pts))/step
            c=(.89,.94,.88,1)
            mat='terrain'
            # Rock/grass/scree blend continuously in the shared terrain shader.
            b.face([pts[0],pts[1],pts[2]],mat,c)
            b.face([pts[0],pts[2],pts[3]],mat,c)
    return b


def outer_terrain():
    b=Batch()
    xs=[-10500,-3800,1400,17500];zs=[-13500,-2800,2800,13500]
    for i in range(3):
        for j in range(3):
            if i==1 and j==1:continue
            b.append(terrain_mesh(145,(xs[i],xs[i+1],zs[j],zs[j+1])))
    return b


def radial(r,a,y):
    return (r*math.cos(a),y,r*math.sin(a))


def spur_width(x,y):
    for (a,w),(c,ww) in zip(SPUR_SECTIONS,SPUR_SECTIONS[1:]):
        if a<=x<=c:
            taper=max(0,1-y/213.36)
            crags=(terrain_noise(x/23+y*.015,y/37)*6.2+terrain_noise(x/8,y/14)*1.7)*math.sin(PI*max(0,min(1,y/213.36)))
            return max(.5,w+(ww-w)*(x-a)/(c-a)+8*taper+crags)
    return 0


def ring_floor(b,r,inner,y,bottom,mat='paving',segments=176):
    for j in range(segments):
        a=-ARC+2*ARC*j/segments;c=-ARC+2*ARC*(j+1)/segments
        b.quad(radial(inner,a,y),radial(inner,c,y),radial(r,c,y),radial(r,a,y),mat)
        b.quad(radial(r,a,bottom),radial(r,a,y),radial(r,c,y),radial(r,c,bottom),'stone',.91)
    for a in [-ARC,ARC]:
        pts=[radial(inner,a,bottom),radial(r,a,bottom),radial(r,a,y),radial(inner,a,y)]
        b.face(pts if a==ARC else list(reversed(pts)),'rock')


def city_walls(detail=True):
    b=Batch(); road=Batch()
    for i,(r,h,gate) in enumerate(zip(RADII,HEIGHTS,GATES)):
        bottom=-3 if i==0 else HEIGHTS[i-1]-.3
        ring_floor(b,r-3,0,h-.08,bottom)
        segments=round(r*2*ARC/3.5)
        gap=(5.8 if i else 7.3)/r
        for j in range(segments):
            a=-ARC+2*ARC*j/segments;c=-ARC+2*ARC*(j+1)/segments
            mid=(a+c)/2
            if abs(mid-gate)<gap:
                continue
            wall_h=8.4 if i else 15.5
            pts=[radial(rr,aa,yy) for yy in [h,h+wall_h] for rr in [r-4,r] for aa in [a,c]]
            for ids in [(0,1,3,2),(4,6,7,5),(2,3,7,6),(0,4,5,1)]:
                b.face([pts[t] for t in reversed(ids)],'stone')
            if detail:
                # String course, corbel table, alternating merlons and arrow loops.
                length=(c-a)*r
                centre=radial(r-1.8,mid,h+wall_h+.38)
                b.box(centre,(length+.1,.8,5.2),'trim',PI/2-mid)
                b.box(radial(r+.12,mid,h+wall_h-.85),(length*.96,.5,.85),'trim',PI/2-mid)
                if j%2==0:
                    b.box(radial(r-.2,mid,h+wall_h+1.85),(length*.65,2.3,1.7),'stone',PI/2-mid)
                else:
                    b.box(radial(r+.1,mid,h+wall_h+1.7),(length*.5,1.3,.4),'trim',PI/2-mid)
                if j%3==1:
                    b.box(radial(r+.05,mid,h+wall_h*.52),(.3,2.4,.12),'dark',PI/2-mid)
                if j%7==0 and abs(mid-gate)>gap*3:
                    by=bottom+(h+wall_h-bottom)/2
                    b.box(radial(r+.5,mid,by),(1.7,h+wall_h-bottom,3.8),'stone',PI/2-mid,.9)
                    b.box(radial(r+.5,mid,h+wall_h+.5),(2.2,1,4.4),'trim',PI/2-mid)
                if j%29==12 and abs(mid-gate)>gap*5 and i<6:
                    # Round wall towers rise from the terrace below, past the
                    # parapet, under a dome, a battlement or a tapered cap.
                    th=h+wall_h+4.0-bottom;tx,_,tz=radial(r+.8,mid,bottom);top=bottom+th
                    b.tube((tx,bottom,tz),(tx,top,tz),4.0,3.7,'stone',12)
                    for frac in [.3,.58,.82]:
                        b.tube((tx,bottom+th*frac,tz),(tx,bottom+th*frac+.45,tz),3.98,3.98,'trim',12)
                    b.tube((tx,top-.1,tz),(tx,top+.6,tz),4.3,4.3,'trim',12)
                    kind=(j//29+i)%3
                    if kind==0:
                        for s in range(6):
                            aa,cc=s*PI/12,(s+1)*PI/12
                            b.tube((tx,top+.6+3.5*math.sin(aa),tz),(tx,top+.6+3.5*math.sin(cc),tz),
                                   3.5*math.cos(aa),3.5*math.cos(cc),'stone',12)
                        b.tube((tx,top+4.0,tz),(tx,top+5.6,tz),.16,.07,'trim',6)
                    elif kind==1:
                        for s in range(10):
                            t=s*TAU/10
                            b.box((tx+3.7*math.cos(t),top+1.4,tz+3.7*math.sin(t)),(.9,1.7,1.3),'stone',-t)
                    else:
                        b.tube((tx,top+.6,tz),(tx,top+7.4,tz),4.1,0,'roof',12)
                        b.tube((tx,top+6.8,tz),(tx,top+8.8,tz),.14,.07,'trim',6)
                    for yy in range(7,int(th-3),7):
                        rr=4.0-.3*yy/th
                        for offset in [-.7,0,.7]:
                            b.box((tx+rr*math.cos(mid+offset),bottom+yy,tz+rr*math.sin(mid+offset)),
                                  (.3,2.4,.5),'dark',-mid-offset)
        # Gateway piers and true opening; the Great Gate and the Seventh Gate
        # are separately authored landmarks.
        if 0<i<6:
            origin=radial(r-1,gate,h)
            yaw=PI/2-gate
            for side in [-1,1]:
                b.box(transform((side*7.8,7.8,0),origin,yaw),(4.4,15.6,10),'stone',yaw)
                b.box(transform((side*7.8,15.8,0),origin,yaw),(5.3,.8,11),'trim',yaw)
            b.arch(origin,11.6,7.8,2,10,yaw,'trim',16)
        # The street centres pass through the cut tunnels in the prow.
        inner=RADII[i+1] if i<6 else 16
        street_r=(r+inner)/2
        for j in range(150):
            a=-ARC+2*ARC*j/150;c=-ARC+2*ARC*(j+1)/150
            road.quad(radial(street_r-5,a,h+.025),radial(street_r-5,c,h+.025),radial(street_r+5,c,h+.025),radial(street_r+5,a,h+.025),'paving',1.09)
    return b,road


def wall_decor():
    """Siege engines and raised bastion details, intentionally non-colliding."""
    b=Batch()
    for level,(r,h,gate) in enumerate(zip(RADII,HEIGHTS,GATES)):
        wall_h=15.5 if level==0 else 8.4
        for angle in [-1.72,1.72]:
            if abs(angle-gate)<.35:continue
            origin=radial(r-2.7,angle,h+wall_h+1.6);yaw=PI/2-angle
            b.box(origin,(7.2,.7,4.2),'wood',yaw)
            for side in [-1,1]:
                for x in [-2.7,2.7]:
                    b.tube(transform((x,0,side*1.35),origin,yaw),
                           transform((x,3.8,side*1.35),origin,yaw),.22,.16,'wood',6)
            b.tube(transform((-2.5,3.5,0),origin,yaw),
                   transform((2.5,3.5,0),origin,yaw),.25,.25,'wood',8)
            b.tube(transform((0,3.5,0),origin,yaw),
                   transform((0,6.6,0),origin,yaw),.36,.2,'wood',8)
            b.tube(transform((0,6.6,0),origin,yaw),
                   transform((0,7.1,2.0),origin,yaw),.12,.08,'wood',5)
            b.box(transform((0,1.0,2.5),origin,yaw),(2.6,.7,1.6),'stone',yaw)
    return b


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
    """Slender towers and domed turrets among the circles, plus plain collision shafts."""
    b=Batch();solid=Batch();records=[];r=random.Random(7731);caps=['cone','dome','crenel','dome']
    for site in spire_layout():
        height=r.uniform(15,25)+(5-site['level'])*2.2;tr=r.uniform(2.3,3.2)
        x,y,z=site['position'];cap=caps[site['index']%len(caps)]
        b.append(tower_prop(height,tr,cap),(x,y,z),PI/2-site['angle'])
        solid.tube((x,y,z),(x,y+height+tr,z),tr+.3,tr*.84,'stone',8)
        records.append({'level':site['level']+1,'position':[round(x,3),y,round(z,3)],
                        'height':round(height,3),'radius':round(tr,3),'cap':cap})
    return b,solid,records


def spire_layout():
    """Free-standing tower sites in the courtyards left open by house_layout()."""
    houses=house_layout();sites=[];clearance=4.6
    for level in range(6):
        inner=RADII[level+1];base=HEIGHTS[level]
        radius=inner+(12.5 if level<4 else 8.5)
        local=[(a['position'][0],a['position'][2],math.cos(a['yaw']),math.sin(a['yaw']),
                HOUSE_KITS[a['variant']][0]/2,HOUSE_KITS[a['variant']][1]/2)
               for a in houses if a['level']==level]
        steps=int(2*ARC*radius/2.5);placed=[]
        for step in range(steps):
            angle=-ARC+.05+(2*ARC-.1)*step/(steps-1)
            x,z=radius*math.cos(angle),radius*math.sin(angle)
            if abs(angle-GATES[level])*radius<26 or near_ramp(level,x,z,20):continue
            if abs(z)<(54 if x<30 else 46 if x<180 else 31 if x<300 else 23):continue
            if SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0] and abs(z)<spur_width(x,base)+14:continue
            if level==5 and (z>58 or x<-36):continue
            if any(abs(angle-other)*radius<34 for other in placed):continue
            blocked=False
            for hx,hz,c,s,half_w,half_d in local:
                dx,dz=x-hx,z-hz
                if abs(c*dx-s*dz)<half_w+clearance and abs(s*dx+c*dz)<half_d+clearance:
                    blocked=True;break
            if blocked:continue
            placed.append(angle)
            sites.append({'level':level,'index':len(sites),'angle':angle,'position':[x,base,z]})
    return sites


def ramp_plan(i,t):
    """Plan position of ramp i on the circle below it, before any tunnel."""
    sign=1 if GATES[i]>=0 else -1
    start=GATES[i]+sign*(1.03 if i<6 else 1.35)
    angle=start+(GATES[i]-start)*t
    r0=(RADII[i-1]+RADII[i])/2
    r=r0+(RADII[i]-2-r0)*(t*t)
    return r*math.cos(angle),r*math.sin(angle)


def _seventh_approach():
    """The sixth-circle ramp's continuation inside the prow (see citadel.py)."""
    a,c=ramp_plan(6,PORTAL_T-1e-5),ramp_plan(6,PORTAL_T+1e-5)
    return ApproachPath(ramp_plan(6,PORTAL_T),math.atan2(c[1]-a[1],c[0]-a[0]))


APPROACH=_seventh_approach()


def ramp_path(i,t):
    if i==6:
        # Climb the sixth circle to the portal, then follow the lamp-lit slope.
        if t>PORTAL_T:return APPROACH.point((t-PORTAL_T)/(1-PORTAL_T)*APPROACH.length)
        x,z=ramp_plan(6,t)
        return (x,HEIGHTS[5]+(PORTAL_FLOOR-HEIGHTS[5])*t/PORTAL_T,z)
    x,z=ramp_plan(i,t)
    return (x,HEIGHTS[i-1]+(HEIGHTS[i]-HEIGHTS[i-1])*t,z)


def ramps():
    """Open ramps; the seventh stops at its portal, where citadel.py takes over."""
    b=Batch()
    for i in range(1,7):
        stations=[j/58 for j in range(59)] if i<6 else [PORTAL_T*j/44 for j in range(45)]
        for t0,t1 in zip(stations,stations[1:]):
            p=Vector(ramp_path(i,t0));q=Vector(ramp_path(i,t1))
            tangent=(q-p).normalized();side=Vector((-tangent.z,0,tangent.x)).normalized()
            p1,p2=p-side*4.8,p+side*4.8;q1,q2=q-side*4.8,q+side*4.8
            # Top, closed retaining walls, and a low protective parapet.
            b.face([tuple(p2),tuple(q2),tuple(q1),tuple(p1)],'paving')
            for a,c in [(p1,q1),(q2,p2)]:
                d=Vector((a.x,HEIGHTS[i-1]-.25,a.z));e=Vector((c.x,HEIGHTS[i-1]-.25,c.z))
                b.face([tuple(a),tuple(c),tuple(e),tuple(d)],'stone',.89)
                b.tube(tuple(a+Vector((0,.65,0))),tuple(c+Vector((0,.65,0))),.36,.36,'trim',4)
    return b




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


def facade(b,width,height,origin,yaw,windows,door=False):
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
        depth=.35 if mat=='dark' else .22
        quad([(x1,y1,-depth),(x2,y1,-depth),(x2,y2,-depth),(x1,y2,-depth)],mat,.8)
        quad([(x1,y1,0),(x1,y1,-depth),(x1,y2,-depth),(x1,y2,0)],'trim')
        quad([(x2,y1,-depth),(x2,y1,0),(x2,y2,0),(x2,y2,-depth)],'trim')
        quad([(x1,y2,-depth),(x2,y2,-depth),(x2,y2,0),(x1,y2,0)],'trim')
        quad([(x1,y1,0),(x2,y1,0),(x2,y1,-depth),(x1,y1,-depth)],'trim')
        b.box(transform(((x1+x2)/2,y1-.08,.10),origin,yaw),(x2-x1+.32,.16,.36),'trim',yaw)
        b.box(transform(((x1+x2)/2,y2+.10,.08),origin,yaw),(x2-x1+.27,.20,.22),'trim',yaw)
        if mat in ('dark','glow'):
            b.box(transform(((x1+x2)/2,(y1+y2)/2,-.2),origin,yaw),(.08,y2-y1,.13),'trim',yaw)
            shoulder=y2-(x2-x1)*.52;mid=(x1+x2)/2
            quad([(x1,shoulder,-depth),(x1,y2,-depth),(mid,y2,-depth)],'stone')
            quad([(mid,y2,-depth),(x2,y2,-depth),(x2,shoulder,-depth)],'stone')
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


def house_layout():
    all_houses=[];shade=random.Random(301912)
    for level in range(6):
        r,inner,h=RADII[level],RADII[level+1],HEIGHTS[level]
        rows=[r-14.5,inner+12.5]
        if level>=4:rows=[r-14]
        for row,rr in enumerate(rows):
            a=-ARC;j=0
            while a<ARC:
                variants=range(8) if row==0 else range(8,HOUSE_KIT_COUNT)
                variant=list(variants)[(j*3+level+row*5)%len(variants)]
                width,_,_,_=HOUSE_KITS[variant]
                centre=a+width/(2*rr)
                a=centre
                x,z=rr*math.cos(a),rr*math.sin(a)
                reserved=abs(z)<(50 if x<30 else 42 if x<180 else 27 if x<300 else 19)
                reserved|=SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0] and abs(z)<spur_width(x,h)+14
                reserved|=abs(a-GATES[level])*rr<19 or near_ramp(level,x,z,17)
                # Reserve the sixth circle's southern healing precinct.
                if level==5 and -72<x<72 and z>70:reserved=True
                if (j+level*3+row*5)%23 in (0,1):reserved=True
                if not reserved:
                    # Both rows turn their doors outward: the outer row to the wall
                    # lane and the plain, the inner row to the street between them.
                    yaw=PI/2-a
                    all_houses.append({'level':level,'position':[x,h,z],'yaw':yaw,
                                       'variant':variant,'shade':shade.uniform(.84,1.06)})
                a+= (width+2.7)/rr
                j+=1
    return all_houses


def great_gate():
    return build_great_gate(Batch,transform=transform,PI=PI)


def tower_and_court():
    return build_tower_and_court(Batch,facade=facade,rail=rail,roof=roof,
                                 transform=transform,PI=PI,TAU=TAU)


def citadel_kit():
    from types import SimpleNamespace
    return SimpleNamespace(Batch=Batch,transform=transform,facade=facade,roof=roof,rail=rail,
                           spur_width=spur_width,lamp=street_props(Batch)['lamp'])


def citadel_works():
    """Seventh Gate approach, gatehouse, seven wall towers, prow battlement and halls."""
    return citadel.citadel_works(citadel_kit(),APPROACH,HEIGHTS[6])


def white_tree():
    b=Batch();root=Vector((36,214.36,0));r=random.Random(1327)
    def limb(points,radii):
        """A continuous tapered sweep, with a stable frame through each bend."""
        rings=[];previous=None;count=10
        for i,p in enumerate(points):
            tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
            if previous is None:
                side=tangent.cross(Vector((1,0,0))).normalized()
            else:
                side=(previous-tangent*float(np.dot(previous,tangent))).normalized()
            across=tangent.cross(side).normalized();previous=side
            rings.append([tuple(p+(side*math.cos(j*TAU/count)+across*math.sin(j*TAU/count))*radii[i]*(1+.055*math.sin(j*3+i*.4))) for j in range(count)])
        for i in range(len(rings)-1):
            for j in range(count):b.quad(rings[i][j],rings[i][(j+1)%count],rings[i+1][(j+1)%count],rings[i+1][j],'white_bark')
        b.face(list(reversed(rings[0])),'white_bark');b.face(rings[-1],'white_bark')
    def branch(p,d,length,radius,depth):
        bend=Vector((r.uniform(-.5,.5),r.uniform(-.15,.2),r.uniform(-.5,.5)))
        curl=Vector((r.uniform(-.4,.4),r.uniform(-.05,.3),r.uniform(-.4,.4)))
        points=[p+d*length*t+bend*math.sin(t*PI)+curl*t*t for t in [j/7 for j in range(8)]]
        limb(points,[radius*(1-.33*j/7) for j in range(8)])
        end=points[-1]
        if depth<=0:return
        count=3 if depth>2 else 2
        for j in range(count):
            angle=r.uniform(0,TAU)
            nd=(d*.55+Vector((math.cos(angle)*r.uniform(.4,1),r.uniform(-.03,.64),math.sin(angle)*r.uniform(.4,1)))).normalized()
            branch(end-d*radius*.45,nd,length*r.uniform(.61,.80),radius*.44,depth-1)
    branch(root,Vector((-.1,1,.06)).normalized(),3.8,.61,5)
    for j in range(7):
        a=j*TAU/7
        foot=root+Vector((math.cos(a)*1.65,-.5,math.sin(a)*1.65))
        limb([foot,foot*.5+(root+Vector((0,.10,0)))*.5,root+Vector((0,.65,0))],[.11,.25,.31])
    return b


def tree(b,x,y,z,scale=1,kind='cypress',variant=0):
    """Original evergreen/cultivated tree kits with branches and irregular closed crowns."""
    rng=random.Random(4729+variant*107+(0 if kind=='cypress' else 31 if kind=='pine' else 67))
    p=lambda dx,dy,dz:(x+dx*scale,y+dy*scale,z+dz*scale)
    b.tube(p(0,0,0),p(.14,7,0),.36*scale,.14*scale,'bark',7)
    def crown(centre,size,seed):
        rings=[];segments=9;bands=5
        for j in range(1,bands):
            phi=PI*j/bands;ring=[]
            for k in range(segments):
                a=k*TAU/segments;rough=1+.15*math.sin(k*2.7+j*1.9+seed)+.065*math.sin(k*5.1-j+seed)
                ring.append(p(centre[0]+math.cos(a)*math.sin(phi)*size[0]*rough,
                              centre[1]+math.cos(phi)*size[1]*rough,
                              centre[2]+math.sin(a)*math.sin(phi)*size[2]*rough))
            rings.append(ring)
        for j in range(len(rings)-1):
            for k in range(segments):
                kk=(k+1)%segments;tone=.73+rng.random()*.25
                b.face([rings[j][k],rings[j][kk],rings[j+1][kk],rings[j+1][k]],'leaves',(tone*.92,tone,tone*.82,1))
        top=p(centre[0],centre[1]+size[1],centre[2]);bottom=p(centre[0],centre[1]-size[1],centre[2])
        for k in range(segments):
            kk=(k+1)%segments
            b.face([top,rings[0][kk],rings[0][k]],'leaves',(.89,.97,.80,1))
            b.face([bottom,rings[-1][k],rings[-1][kk]],'leaves',(.64,.74,.57,1))
    if kind=='cypress':
        for j,(cy,rx,ry) in enumerate([(3.8,1.15,2.3),(6.1,1.32,2.5),(8.1,.95,2.4)]):
            crown((.08*j,cy,0),(rx,ry,rx*.83),j+variant)
    elif kind=='pine':
        b.tube(p(.14,6,0),p(.24,13,0),.20*scale,.025*scale,'bark',6)
        for j,(cy,r) in enumerate([(4.6,3.0),(6.7,2.7),(8.8,2.1),(10.6,1.45)]):
            for k in range(7):
                a=k*TAU/7+j*.61;length=r*rng.uniform(.7,1.15)
                tip=(math.cos(a)*length,cy-.5,math.sin(a)*length)
                b.tube(p(.1,cy,0),p(*tip),.08*scale,.025*scale,'bark',4)
            crown((.13*j,cy+.8,0),(r,1.65,r*.84),j+variant+3)
    else:
        for j in range(5):
            a=j*TAU/5+variant*.37;reach=rng.uniform(1.6,2.65)
            tip=(math.cos(a)*reach,rng.uniform(5.8,7.7),math.sin(a)*reach)
            b.tube(p(0,3.3+j*.3,0),p(*tip),.16*scale,.06*scale,'bark',5)
            crown((tip[0],tip[1]+.6,tip[2]),(2.25,2.05,2.1),j+variant)
        crown((.15,8.75,-.2),(2.65,2.1,2.35),9+variant)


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
    b=Batch();h=HEIGHTS[5];origin=(-28,h,100)
    # Two wings frame an east-facing, planted courtyard on the sixth level.
    for pos,size in [((-23,7,0),(13,14,41)),((0,7,-16),(48,14,11))]:
        wing=Batch();w,hh,d=size
        for width,offset,yaw in [(w,(0,0,d/2),0),(w,(0,0,-d/2),PI),(d,(w/2,0,0),PI/2),(d,(-w/2,0,0),-PI/2)]:
            facade(wing,width,hh,offset,yaw,True,True)
        b.append(wing,transform((pos[0],0,pos[2]),origin))
        rb=Batch();roof(rb,size[0],size[2],14,5.5,True)
        b.append(rb,transform((pos[0],0,pos[2]),origin))
    for z in [-8,1,10]:
        b.arch(transform((-15,0,z),origin),7,5.8,.7,3.2,PI/2,'trim',12)
        b.box(transform((-15,2.9,z+4.0),origin),(3.2,5.8,1.15),'stone')
    for x in [-12,-3,6,15]:
        b.arch(transform((x,0,-9),origin),7,5.8,.7,3,0,'trim',12)
        b.box(transform((x+4,2.9,-9),origin),(1.15,5.8,3),'stone')
    b.box(transform((5,.05,6),origin),(33,.12,27),'paving')
    for x in [-5,14]:
        for z in [1,15]:
            b.box(transform((x,.2,z),origin),(11,.4,7),'garden')
            for side in [-1,1]:b.box(transform((x+side*5.7,.5,z),origin),(.4,1,7.6),'trim')
            tree(b,*transform((x,0,z),origin),.65,'cypress')
    for z in [-4,7,20]:b.box(transform((26,.65,z),origin),(2.1,1.3,4),'trim')
    rail(b,transform((-9,0,24),origin),transform((29,0,24),origin),1.4)
    rail(b,transform((29,0,-8),origin),transform((29,0,24),origin),1.4)
    return b


def hallows():
    """Rath Dinen on its rock spur, reached by the arched bridge from Fen Hollen."""
    from types import SimpleNamespace
    kit=SimpleNamespace(Batch=Batch,transform=transform,surface_height=surface_height)
    return hill.rath_dinen(kit)


def rammas_segments():
    segments=[]
    for j in range(480):
        a=j*TAU/480;c=(j+1)*TAU/480
        z,zz=5750*math.sin(a),5750*math.sin(c)
        x=min(2300+3550*math.cos(a),river_centre(z)-260)
        xx=min(2300+3550*math.cos(c),river_centre(zz)-260)
        mx,mz=(x+xx)/2,(z+zz)/2
        length=math.hypot(xx-x,zz-z)
        east_gate=mx>4900 and abs(mz+max(0,mx-900)*.34)<55
        road_gate=abs(mz)>4000 and abs(mx-(570+130*math.sin(mz/2900)))<length*.52+12
        if min(x,xx)<-520 or east_gate or road_gate:continue
        segments.append((j,(x,z),(xx,zz)))
    return segments


def osgiliath_layout():
    r=random.Random(543);ruins=[]
    for j in range(78):
        side=-1 if j%2==0 else 1;z=-1780+r.uniform(-300,300)
        x=river_centre(z)+side*r.uniform(295,570)
        ruins.append((x,z,r.uniform(12,26),r.uniform(12,30),r.uniform(6,22)))
    return ruins


def clear_of_roads(x,z,margin=25):
    if x>405 and abs(z+max(0,x-900)*.34)<margin:return False
    if abs(x-(570+130*math.sin(z/2900)))<margin:return False
    return True


def field_boundaries():
    r=random.Random(42);lines=[]
    for j in range(40):
        x,z=r.uniform(720,4800),r.uniform(-4300,4300)
        if abs(z)<90:continue
        lines.append((x,z,r.uniform(55,190)))
    return lines


def farm_layout():
    r=random.Random(892);farms=[]
    while len(farms)<46:
        x,z=r.uniform(650,4600),r.uniform(-4200,4200)
        if not clear_of_roads(x,z,38):continue
        farms.append({'position':[x,surface_height(x,z),z],'yaw':r.uniform(0,TAU)})
    return farms


def vegetation_layout():
    """Reconstructed groves, cultivated orchard rows and sparse field/bank planting."""
    r=random.Random(310925);plants=[];cells={};farms=farm_layout();walls=field_boundaries()
    def plant(x,z,kind,scale,zone):
        if math.hypot(x,z)<470 or x>river_centre(z)-242 or not clear_of_roads(x,z):return False
        if any(math.hypot(x-f['position'][0],z-f['position'][2])<24 for f in farms):return False
        if any(abs(z-wz)<6 and wx-6<x<wx+length+18 for wx,wz,length in walls):return False
        height=surface_height(x,z)
        if height>820:return False
        slope=max(abs(surface_height(x+5,z)-surface_height(x-5,z)),abs(surface_height(x,z+5)-surface_height(x,z-5)))/10
        if slope>(1.0 if kind=='pine' else .72):return False
        cell=(math.floor(x/9),math.floor(z/9))
        for cx in range(cell[0]-1,cell[0]+2):
            for cz in range(cell[1]-1,cell[1]+2):
                if any(math.hypot(x-px,z-pz)<7.5 for px,pz in cells.get((cx,cz),[])):return False
        cells.setdefault(cell,[]).append((x,z))
        plants.append({'position':[round(x,3),round(height-.06,3),round(z,3)],'kind':kind,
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
    for gx,gz in [(730,440),(940,-610),(1100,1020),(1330,-1140),(1910,-430),
                  (2390,710),(2900,-1460),(3370,1730),(3910,-2640),(1770,2390)]:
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
            z=gz+r.gauss(0,100);x=river_centre(z)-r.uniform(330,520)
            plant(x,z,'broad',r.uniform(.8,1.4),'riverbank grove')
    return plants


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
            if not (620<=x<=4600 and abs(z)<=4400):continue
            if math.hypot(x,z)<520 or x>river_centre(z)-242 or not clear_of_roads(x,z):continue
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


def landscape_details():
    b=Batch();r=random.Random(42)
    # Crops and furrows are shaded directly on the continuous terrain surface.
    # Nearby field boundaries have real low dry-stone walls and planting.
    for x,z,length in field_boundaries():
        for k in range(math.ceil(length/12)):
            xx=x+k*12;h=surface_height(xx,z)
            b.box((xx,h+.65,z),(12.15,1.3,1.1),'stone',0,.81)
    # The east road continues from the Great Gate towards Osgiliath.
    for j in range(140):
        x=430+j*48;xx=x+48
        z=-max(0,x-900)*.34;zz=-max(0,xx-900)*.34
        if min(abs(x-river_centre(z)),abs(xx-river_centre(zz)))<193:continue
        pts=[(x,surface_height(x,z-7)+.18,z-7),(x,surface_height(x,z+7)+.18,z+7),(xx,surface_height(xx,zz+7)+.18,zz+7),(xx,surface_height(xx,zz-7)+.18,zz-7)]
        b.face(pts,'paving',.83)
    # North / south roads at the foot of the hill.
    for j in range(220):
        z=-7600+j*68;zz=z+68
        x=570+130*math.sin(z/2900);xx=570+130*math.sin(zz/2900)
        b.face([(x-5,terrain_height(x-5,z)+.2,z),(x-5,terrain_height(x-5,zz)+.2,zz),(xx+5,terrain_height(xx+5,zz)+.2,zz),(x+5,terrain_height(x+5,z)+.2,z)],'paving',.85)
    # The enclosure remains on the western bank and opens at the actual roads.
    for j,(x,z),(xx,zz) in rammas_segments():
        h=surface_height(x,z);hh=surface_height(xx,zz)
        mid=((x+xx)/2,(h+hh)/2+3,(z+zz)/2);length=math.hypot(xx-x,zz-z)
        b.box(mid,(length+1,6,2.2),'stone',math.atan2(-(zz-z),xx-x),.82)
        if j%9==0:b.box((x,h+5,z),(5.5,10,5.5),'stone')
    # Explicit graded banks meet the water, over a deeply cut coarse channel.
    for j in range(664):
        z=-13200+j*40;zz=z+40
        x=river_centre(z);xx=river_centre(zz)
        b.face([(x-191,-4.7,z),(xx-191,-4.7,zz),(xx+191,-4.7,zz),(x+191,-4.7,z)],'water')
        for sign in [-1,1]:
            for d,dd in zip([178,191,220,270,330,525],[191,220,270,330,525,650]):
                p=(x+sign*d,surface_height(x+sign*d,z),z);q=(x+sign*dd,surface_height(x+sign*dd,z),z)
                pp=(xx+sign*d,surface_height(xx+sign*d,zz),zz);qq=(xx+sign*dd,surface_height(xx+sign*dd,zz),zz)
                pts=[p,pp,qq,q]
                b.face(pts if sign==1 else list(reversed(pts)),'terrain',(1.02,.98,.87,1))
    # Osgiliath is a background ruin on both banks, northeast of the city.
    for j,(x,z,w,d,h) in enumerate(osgiliath_layout()):
        y=surface_height(x,z);shade=r.uniform(.65,.83)
        b.box((x,y+.15,z),(w,.3,d),'paving',0,shade)
        # Broken wall runs, open arches and column stumps retain a ruin silhouette.
        for side in [-1,1]:
            height=h*r.uniform(.45,1)
            b.box((x+side*w/2,y+height/2,z+d*.12),(1.6,height,d*.76),'stone',0,shade)
        b.box((x-w*.2,y+h*.32,z+d/2),(w*.6,h*.64,1.6),'stone',0,shade)
        if j%3!=2:
            width=w*.45;spring=3.2
            b.arch((x,y,z-d/2),width,spring,1.1,1.8,0,'stone',10)
            for side in [-1,1]:b.box((x+side*(width/2+.6),y+spring/2,z-d/2),(1.2,spring,1.8),'stone',0,shade)
        if j%4==0:
            for side in [-1,1]:b.tube((x+side*w*.28,y,z-d*.2),(x+side*w*.28,y+h*.65,z-d*.2),1.15,.92,'trim',8,shade)
    return b


# West of the palace cliff's buried cap (X=-1080), where the terrain is the top surface.
BEACON_SITES=[(-1090,-70),(-1320,-105),(-1790,-235),(-2250,-460),(-2870,-820),(-3180,-940),(-3500,-1070)]
FORT_SITES=[(604,-82,0),(1500,-158,PI)]
STABLE_XZ=(1100,-18)


def beacon_base(x,z):
    """Founded below the lowest ground under the 4.2 m base, so no side floats."""
    ring=[(x+4.2*math.cos(k*PI/4),z+4.2*math.sin(k*PI/4)) for k in range(8)]+[(x,z)]
    return min(surface_height(px,pz) for px,pz in ring)-.3


def stable_site():
    """Roadside stable south of the east road; its open front faces south."""
    x,z=STABLE_XZ
    top=max(surface_height(x+dx,z+dz) for dx in range(-22,17,6) for dz in range(-15,18,6))
    return {'position':[x,round(top,3),z],'yaw':0.0}


def market_layout():
    """Stalls along both sides of the third-circle market street, facing it."""
    level=2;street=(RADII[level]+RADII[level+1])/2;stalls=[]
    for side,angles in [(-1,[1.00,1.10,1.20,1.30,1.40]),(1,[1.05,1.25,1.35,1.45])]:
        for angle in angles:
            radius=street+side*4.6
            stalls.append({'position':[radius*math.cos(angle),HEIGHTS[level],radius*math.sin(angle)],
                           'yaw':PI/2-angle+(PI if side>0 else 0),'angle':angle,'side':side})
    return stalls


def wall_walk_clear(level,angle):
    """True where a sentry can walk a wall top: clear of gates, wall ends and the prow."""
    r=RADII[level];x,z=r*math.cos(angle),r*math.sin(angle)
    if abs(angle)>ARC-.1 or abs(angle-GATES[level])*r<(27 if level==0 else 17):return False
    return not (SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0] and abs(z)<spur_width(x,HEIGHTS[level])+4.5)


def pasture_checker(planting,farms,walls,horses,stable):
    """Open pasture: off roads, buildings, field walls, trunks and modeled horses."""
    cells={}
    for plant in planting:
        x,_,z=plant['position'];cells.setdefault((math.floor(x/4),math.floor(z/4)),[]).append((x,z))
    sx,_,sz=stable['position']
    def clear(x,z):
        if math.hypot(x,z)<520 or x>river_centre(z)-242 or not clear_of_roads(x,z,14):return False
        if any(math.hypot(x-f['position'][0],z-f['position'][2])<13 for f in farms):return False
        if any(abs(z-wz)<3 and wx-3<x<wx+length+3 for wx,wz,length in walls):return False
        if any(math.hypot(x-h['position'][0],z-h['position'][2])<3.5 for h in horses):return False
        if math.hypot(x-sx,z-sz)<40 or any(math.hypot(x-fx,z-fz)<32 for fx,fz,_ in FORT_SITES):return False
        cx,cz=math.floor(x/4),math.floor(z/4)
        return not any(math.hypot(x-px,z-pz)<3 for ix in range(cx-1,cx+2)
                       for iz in range(cz-1,cz+2) for px,pz in cells.get((ix,iz),[]))
    return clear


def population_layout():
    """Actors and routes for the runtime life layer, from the tested layouts."""
    horses=horse_layout();farms=farm_layout();stable=stable_site()
    clear=pasture_checker(vegetation_layout(),farms,field_boundaries(),horses,stable)
    return build_population(surface_height,HEIGHTS,RADII,GATES,ramp_path,horses,farms,
                            wall_clear=wall_walk_clear,pasture_clear=clear,
                            market=market_layout(),stable=stable)


def regional_landmarks():
    """Regional silhouettes, visual-only except the stable's separate collision massing."""
    b=Batch()
    for x,z in BEACON_SITES:
        b.append(beacon(Batch,28),(x,beacon_base(x,z),z),PI/8)
    # Watch-forts beside the east road, portals toward it, clear of roads and planting.
    for x,z,yaw in FORT_SITES:
        b.append(causeway_fort(Batch),(x,surface_height(x,z),z),yaw)
    site=stable_site()
    b.append(stable_yard(Batch)[0],tuple(site['position']),site['yaw'])
    bridge_z=-1780
    b.append(broken_bridge(Batch),(river_centre(bridge_z),5.2,bridge_z))
    quay_z=4300
    quay_x=river_centre(quay_z)-205
    b.append(harlond_quays(Batch),(quay_x,surface_height(quay_x,quay_z),quay_z))
    return b


def palace_ridge_point(x,u,v):
    """A point on a cross-section of the closed, rising palace buttress.

    u runs north/south; v runs from the buried foot to the uneven rounded crest.
    The same function defines the end caps and skin, so their vertices coincide.
    """
    crest,nbase,sbase,ntop,stop=palace_ridge_section(x)
    crest+=palace_crest_relief(x)
    top_width=ntop if u<0 else stop
    base_width=nbase if u<0 else sbase
    top_width*=1+.025*terrain_noise(x/36,2 if u<0 else 11)
    inland=max(0,min(1,(-x-160)/600))
    # Behind the hall the nose is a blunt bluff; inland the crest rounds off.
    bluff=.55+.45*hill.smoothstep(-70,-190,x)
    top=crest-(12+crest*.18)*bluff*abs(u)**(1.6-.48*inland)
    top+=(1-abs(u))*(terrain_noise(x/28,u*3)*7+terrain_noise(x/9,u*9)*2)*bluff
    # Near the hall the rock rises only behind it. Toward its side walls the
    # nose drops below the eaves to a low bench in the Citadel's rear corners,
    # so the hall's corners and eaves stand clear of the mountain.
    front=hill.smoothstep(-150,CLIFF_FRONT_X,x)
    if front>0:
        shoulder=hill.smoothstep(.38,.58,abs(u))
        bench=HEIGHTS[6]+6-4*hill.smoothstep(.58,1,abs(u))+1.2*terrain_noise(x/11,u*6)
        top+=(min(top,bench)-top)*shoulder*front
    y=-12+(top+12)*v
    z=-5+u*(base_width+(top_width-base_width)*v**.7)
    z+=abs(u)**1.6*math.sin(PI*v)*(terrain_noise(x/26,v*9)*2.8+terrain_noise(x/8,v*21)*1.2)*(1+inland*1.7)
    # Fractured rock, cut inward only so the hall contact and clearances hold:
    # vertical clefts, stepped ledges and a notched crest, as on the Weta rock.
    side=1 if u>=0 else -1
    half=abs(z+5)
    wall=abs(u)**6*min(1,v*5)*(1-v**14)
    if wall>0:
        # Irregular columns 30-60 m wide, fluted by warped, mostly vertical
        # clefts at two scales, with short broken ledges between them.
        wx=x+18*terrain_noise(x/90+side*3,y/110)+6*terrain_noise(x/23,y/31+side)
        column=hill.smoothstep(-.25,.6,terrain_noise(wx/43+side*9,y/170+wx/400))
        cleft=(1-abs(terrain_noise(wx/15,y/62+side*5)))**4
        fine=(1-abs(terrain_noise(wx/6.5+11,y/24-side*3)))**3
        ledge=hill.smoothstep(.35,.8,terrain_noise(wx/21+4,y/9+side*2))*hill.smoothstep(0,.5,terrain_noise(wx/60,y/50))
        cut=(.40*column+.32*cleft+.14*fine+.14*ledge)*min(15,.2*half)
        z-=side*cut*wall
    notch=v**10*max(0,min(1,(-x-95)/90))
    if notch>0:
        crest_cut=(1-abs(terrain_noise(x/16+3,u*3.5+7)))**2.2*(8+10*inland)
        crest_cut+=hill.smoothstep(.1,.7,terrain_noise(x/38+1,u*1.3+2))*(6+9*inland)
        y-=notch*crest_cut*(1-.55*abs(u)**4)
    # Cut the hidden contact flush to the rear wall; exposed rock retreats west
    # into shallow crags. Never project east through the palace or its roof.
    beyond=abs(z+5)-PALACE_HALF_WIDTH
    contact_distance=max(0,beyond,y-257)
    relief_blend=min(1,contact_distance/11)
    relief_blend=relief_blend**2*(3-2*relief_blend)
    relief=3.4+terrain_noise(z/17+y*.006,y/24)*2+terrain_noise(z/5,y/8)*.65
    tip_blend=max(0,min(1,(x+130)/(CLIFF_FRONT_X+130)))
    tip_blend=tip_blend**2*(3-2*tip_blend)
    # Above the roof ridge the face leans back, so the crest starts behind the
    # hall instead of hanging over its rear wall; beside the hall the rock
    # stands back from the rear wall, so the hall's rear corners are free.
    setback=.8*max(0,y-PALACE_ROOF_Y)
    side_clear=hill.smoothstep(0,5,beyond)*(4.5+1.5*terrain_noise(y/9,z/7))
    return (x-tip_blend*(relief_blend*relief+setback+side_clear),y,z)


def palace_cliff():
    """Closed, irregular rock joining the hall's rear to Mindolluin.

    This replaces the 412.5 m flat shelf with a rising, traversable landform.
    All faces, including buried caps, also go into the independent collision mesh.
    """
    b=Batch();columns=36;bands=64
    us=[-1+2*j/columns for j in range(columns+1)]
    vs=[j/bands for j in range(bands+1)]
    xs=set(s[0] for s in PALACE_RIDGE)
    xs.update(np.linspace(PALACE_RIDGE[0][0],CLIFF_FRONT_X,math.ceil((CLIFF_FRONT_X-PALACE_RIDGE[0][0])/5)+1))
    xs=sorted(xs)
    # Clockwise around a Y/Z section as seen from east (+X).
    perimeter=[(u,1) for u in us]
    perimeter += [(1,v) for v in reversed(vs[:-1])]
    perimeter += [(u,0) for u in reversed(us[:-1])]
    perimeter += [(-1,v) for v in vs[1:-1]]
    rings=[[palace_ridge_point(x,u,v) for u,v in perimeter] for x in xs]
    def face(points):
        cx=sum(p[0] for p in points)/len(points);cy=sum(p[1] for p in points)/len(points)
        shade=.88+terrain_noise(cx/47,cy/53)*.055+terrain_noise(cx/14,cy/17)*.025
        b.face(points,'mountain',shade)
    for a,c in zip(rings,rings[1:]):
        for j in range(len(perimeter)):
            k=(j+1)%len(perimeter)
            face([a[j],a[k],c[k],c[j]])
    for x in [xs[0],xs[-1]]:
        grid=[[palace_ridge_point(x,u,v) for u in us] for v in vs]
        for j in range(bands):
            for k in range(columns):
                points=[grid[j][k],grid[j+1][k],grid[j+1][k+1],grid[j][k+1]]
                face(points if x==xs[-1] else list(reversed(points)))
    return b


SPUR_PORTAL_RADIUS=6.6
SPUR_SLOT=(citadel.GATE_END[0],citadel.HAIRPIN_X)


def spur_portal():
    """Rock opening behind the Citadel entrance: centre x, floor and springing."""
    x,_,_=APPROACH.plan(3.4)
    return x,PORTAL_FLOOR-.3,PORTAL_FLOOR+3.6


def make_spur(coll):
    """A closed rock shell, with six open road tunnels, the Citadel entrance in its
    south flank and the open cutting that leads to the Seventh Gate."""
    b=Batch()
    sections=SPUR_SECTIONS
    tunnels=[((RADII[i]+RADII[i+1])/2,HEIGHTS[i]-.4,6.3,6.5) for i in range(6)]
    xs=set(x for x,w in sections)|set(np.arange(sections[0][0],sections[-1][0],4))|set(SPUR_SLOT)
    for cx,base,r,spring in tunnels:
        for j in range(19):
            x=cx-r*math.cos(PI*j/18)
            if sections[0][0]<x<sections[-1][0]:xs.add(x)
    px,pfloor,pspring=spur_portal();pr=SPUR_PORTAL_RADIUS
    for j in range(25):xs.add(px-pr*math.cos(PI*j/24))
    portal_arch=lambda p:pspring+math.sqrt(max(0,pr*pr-(p-px)**2))
    slot=APPROACH_HALF+APPROACH_WALL
    xs=sorted(xs)
    width=spur_width
    def panel(x,xx,y0,yy0,y1,yy1,sign):
        steps=max(1,math.ceil(max(y1-y0,yy1-yy0)/7))
        for i in range(steps):
            a,c=i/steps,(i+1)/steps
            ya,yb=y0+(y1-y0)*a,y0+(y1-y0)*c
            yc,yd=yy0+(yy1-yy0)*a,yy0+(yy1-yy0)*c
            pts=[(x,ya,sign*width(x,ya)),(xx,yc,sign*width(xx,yc)),(xx,yd,sign*width(xx,yd)),(x,yb,sign*width(x,yb))]
            tone=.92+.035*terrain_noise(x/29,ya/41)
            b.face(pts if sign==1 else list(reversed(pts)),'rock',tone)
    for x,xx in zip(xs,xs[1:]):
        mid=(x+xx)/2
        tunnel=next((t for t in tunnels if abs(mid-t[0])<t[2]),None)
        for sign in [-1,1]:
            if tunnel:
                cx,base,r,spring=tunnel
                arch=lambda p:base+spring+math.sqrt(max(0,r*r-(p-cx)**2))
                y,yy=arch(x),arch(xx)
                panel(x,xx,-3,-3,base,base,sign)
                panel(x,xx,y,yy,213.36,213.36,sign)
            elif sign>0 and abs(mid-px)<pr:
                # Behind the carved frontispiece the rock is opened for the entrance.
                panel(x,xx,-3,-3,pfloor,pfloor,sign)
                panel(x,xx,portal_arch(x),portal_arch(xx),213.36,213.36,sign)
            else:panel(x,xx,-3,-3,213.36,213.36,sign)
        if SPUR_SLOT[0]<=mid<=SPUR_SLOT[1]:
            # The deck is cut open above the walled approach to the Seventh Gate.
            b.quad((x,213.36,-width(x,213.36)),(x,213.36,-slot),(xx,213.36,-slot),(xx,213.36,-width(xx,213.36)),'rock',1.12)
            b.quad((x,213.36,slot),(x,213.36,width(x,213.36)),(xx,213.36,width(xx,213.36)),(xx,213.36,slot),'rock',1.12)
        else:b.quad((x,213.36,-width(x,213.36)),(x,213.36,width(x,213.36)),(xx,213.36,width(xx,213.36)),(xx,213.36,-width(xx,213.36)),'rock',1.12)
        if tunnel:
            cx,base,r,spring=tunnel
            y=base+spring+math.sqrt(max(0,r*r-(x-cx)**2));yy=base+spring+math.sqrt(max(0,r*r-(xx-cx)**2))
            b.quad((x,y,-width(x,y)),(xx,yy,-width(xx,yy)),(xx,yy,width(xx,yy)),(x,y,width(x,y)),'stone',.82)
            b.quad((x,base,-width(x,base)),(x,base,width(x,base)),(xx,base,width(xx,base)),(xx,base,-width(xx,base)),'paving')
    for cx,base,r,spring in tunnels:
        for sign in [-1,1]:
            x=cx+r*sign
            if x>sections[-1][0]:continue
            pts=[(x,base,-width(x,base)),(x,base+spring,-width(x,base+spring)),(x,base+spring,width(x,base+spring)),(x,base,width(x,base))]
            b.face(pts if sign==-1 else list(reversed(pts)),'stone')
    for x in [sections[0][0],sections[-1][0]]:
        tunnel=next((t for t in tunnels if abs(x-t[0])<t[2]),None)
        y=213.36
        lo=-3 if tunnel is None else tunnel[1]+tunnel[3]+math.sqrt(max(0,tunnel[2]**2-(x-tunnel[0])**2))
        pts=[(x,lo,-width(x,lo)),(x,lo,width(x,lo)),(x,y,width(x,y)),(x,y,-width(x,y))]
        b.face(pts if x==sections[0][0] else list(reversed(pts)),'rock')
    obj=b.object('Eastern rock prow, six open arched tunnels and the Citadel entrance',coll,True)
    obj['reference']='ROTK V.1; film arrival; Weta 003 / 006'
    return obj


def build():
    structures=collection('Seven circles and connecting routes')
    walls,roads=city_walls(True)
    walls.object('Seven separately measured walled levels',structures)
    roads.object('Reconstructed streets',structures)
    wall_decor().object('Non-colliding trebuchets and wall-walk details',structures)
    spires,spire_solids,spire_records=city_spires()
    spires.object('Free-standing towers, turrets and spires among the circles',structures)
    ramp=ramps();ramp.object('Six connecting ramp routes',structures)
    spur=make_spur(structures)
    cliff=palace_cliff().object('Rising Mindolluin cliff against the citadel hall',structures,True)
    cliff['reference']='reconstruction; film silhouette and ROTK V.1 mountain connection'
    cliff['palaceRearContactX']=CLIFF_FRONT_X
    export(structures,'structure.glb')

    landmarks=collection('Individually authored landmarks')
    works,citadel_record=citadel_works()
    landmark_batches=[great_gate(),tower_and_court(),works,white_tree(),healing_gardens(),hallows()]
    names=['Great Gate','Tower of Ecthelion and Court of the Fountain',
           'Citadel approach, Seventh Gate, seven towers, prow battlement and halls',
           'Old White Tree','Houses of Healing and gardens','Rath Dinen exterior']
    for name,batch in zip(names,landmark_batches):
        batch.object(name,landmarks,name=='Old White Tree')
    export(landmarks,'landmarks.glb')

    landscape=collection('Regional landscape')
    outer=outer_terrain();outer.object('Regional terrain outside the near sector',landscape,True)
    obj=terrain_mesh(145,NEAR_BOUNDS).object('Near terrain distant LOD',landscape,True)
    obj['nearTerrainLow']=True
    regional_details=landscape_details()
    regional_details.object('Pelennor farmland, roads, Rammas Echor, Anduin and Osgiliath',landscape)
    regional_landmarks().object('Seven beacons, causeway forts, Harlond quays and broken Osgiliath bridge',landscape)
    export(landscape,'landscape-low.glb')
    near=collection('Terrain near the city')
    near_terrain=terrain_mesh(24,(-3800,1400,-2800,2800))
    near_terrain.object('Detailed Mindolluin terrain',near,True)
    export(near,'landscape-near.glb')

    layout=house_layout()
    kits={v:house(v,True)[0] for v in range(HOUSE_KIT_COUNT)}
    lowkits={v:house(v,False)[0] for v in range(HOUSE_KIT_COUNT)}
    market_props=street_props(Batch)
    sectors=[];distant=collection('Complete distant city')
    colliders=Batch();colliders.append(walls);colliders.append(ramp);colliders.append(spire_solids)
    for batch in landmark_batches:colliders.append(batch)
    colliders.append(regional_details)
    site=stable_site();colliders.append(stable_yard(Batch)[1],tuple(site['position']),site['yaw'])
    market=market_layout()
    for level in range(6):
        for half in ['north','south']:
            key=f'level-{level+1}-{half}'
            high=Batch();medium=Batch()
            chosen=[a for a in layout if a['level']==level and (a['position'][2]<0)==(half=='north')]
            for a in chosen:
                high.append(kits[a['variant']],a['position'],a['yaw'],shade=a['shade'])
                medium.append(lowkits[a['variant']],a['position'],a['yaw'],shade=a['shade'])
                colliders.append(lowkits[a['variant']],a['position'],a['yaw'])
            if level==2 and half=='south':
                for j,stall in enumerate(market):
                    origin=tuple(stall['position']);yaw=stall['yaw']
                    high.append(market_props['stall'],origin,yaw,shade=.96)
                    high.append(market_props['barrel' if j%2 else 'crate'],transform((3.4,0,-.4),origin,yaw),yaw,shade=.94)
                    if j%3==0:high.append(market_props['crate'],transform((-3.3,0,.5),origin,yaw),yaw+.4,shade=.9)
                angle=1.58;radius=(RADII[level]+RADII[level+1])/2+10
                x,z=radius*math.cos(angle),radius*math.sin(angle)
                high.append(market_props['cart'],(x,HEIGHTS[level],z),PI/2-angle,shade=.96)
                high.append(market_props['well'],(x-10,HEIGHTS[level],z+6),0,shade=.94)
            for j in range(5):
                angle=(-1 if half=='north' else 1)*(.45+j*.35)
                r=(RADII[level]+RADII[level+1])/2
                x,z=r*math.cos(angle),r*math.sin(angle);h=HEIGHTS[level]
                if near_ramp(level,x,z,20) or (level==5 and z>70):continue
                tree(high,x+5,h,z,random.uniform(.5,.8))
                high.box((x,h+.48,z+7),(1.25,.95,3.2),'trim')
                if j in (1,3):high.append(market_props['lamp'],(x-4,h,z-5),0,shade=1)
                if j==0:high.append(market_props['bench'],(x-3,h,z+4),0,shade=.95)
                if j==2:
                    for k in range(10):high.box((x-7+k*.45,h+.14+k*.27,z-6),(.6,.28,3),'stone')
            # Lamp standards line the outer edge of each street, visual-only.
            for k in range(12):
                angle=(-1 if half=='north' else 1)*(.2+k*.17)
                rr=(RADII[level]+RADII[level+1])/2+6.5
                x,z=rr*math.cos(angle),rr*math.sin(angle)
                if abs(angle)>ARC-.05 or near_ramp(level,x,z,12) or abs(angle-GATES[level])*rr<14:continue
                if SPUR_SECTIONS[0][0]<=x<=SPUR_SECTIONS[-1][0] and abs(z)<spur_width(x,HEIGHTS[level])+6:continue
                if level==5 and z>70:continue
                if level==2 and any(s['side']>0 and abs(angle-s['angle'])*rr<6 for s in market):continue
                high.append(market_props['lamp'],(x,HEIGHTS[level],z),0,shade=1)
            hc=collection(key+' detailed');high.object(key,hc);export(hc,key+'-high.glb')
            mc=collection(key+' distant');mo=medium.object(key+' massing',mc);mo['sector']=key
            export(mc,key+'-mid.glb');distant.objects.append(mo.copy())
            r=RADII[level]
            sectors.append({'id':key,'name':f'Circle {level+1} · {half}','level':level+1,
                'bounds':{'min':[-r,HEIGHTS[level],-r if half=='north' else 0],'max':[r,HEIGHTS[level]+36,0 if half=='north' else r]},
                'lods':[{'url':f'assets/{key}-mid.glb','distance':1800,'kind':'medium'},{'url':f'assets/{key}-high.glb','distance':210,'kind':'high'}],
                'collision':'assets/collision.glb','reconstruction':True,'references':['film-arrival','weta-003','ROTK-V.1']})
    export(distant,'city-distant.glb')

    vegetation=collection('Instanced foothill groves, orchards, farms and horses')
    tree_kits={}
    for kind in ['broad','pine','cypress']:
        for variant in range(3):
            tb=Batch();tree(tb,0,0,0,1,kind,variant)
            tree_kits[(kind,variant)]=Geometry(tb,True)
    horse_kits={}
    for coat in ['bay','chestnut','grey','black']:
        for pose in ['grazing','standing']:
            hb=Batch();horse(hb,coat,pose)
            horse_kits[(coat,pose)]=Geometry(hb,True)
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
    farm_kit=farmstead(Batch)
    farm_geometry=Geometry(farm_kit,True)
    for j,item in enumerate(farm_layout()):
        node=Object(f'Pelennor farm {j}',farm_geometry);node.position=tuple(item['position']);node.yaw=item['yaw']
        vegetation.objects.append(node)
        colliders.append(farm_kit,node.position,node.yaw)
    export(vegetation,'farms-and-orchards.glb')

    population=population_layout()
    (ROOT/'public/population.json').write_text(json.dumps(population,separators=(',',':')))

    collision=collection('Collision geometry')
    colliders.object('Walls, roofs, gates, courts and connecting routes',collision)
    near_terrain.object('Near terrain collision',collision)
    outer.object('Regional terrain collision',collision)
    collision.objects.append(spur.copy())
    collision.objects.append(cliff.copy())
    export(collision,'collision.glb')

    views=json.loads((ROOT/'assets/source/viewpoints.json').read_text())
    manifest={
        'version':1,'revision':'3019.15','units':'metres','orientation':{'east':'+X','up':'+Y','north':'-Z'},
        'initialAssets':['assets/landscape-low.glb','assets/structure.glb','assets/landmarks.glb','assets/city-distant.glb'],
        'landscapeDetail':'assets/landscape-near.glb','vegetation':'assets/farms-and-orchards.glb',
        'population':{'path':'population.json','counts':population['counts']},
        'collisionGeometry':'assets/collision.glb','collisionIndex':'assets/collision-index.bin.gz','bounds':{'min':[-10400,-20,-13000],'max':[17000,4800,13000]},
        'levels':[{'id':i+1,'radius':r,'height':h,'gateAngle':g,'gatePosition':list(radial(r,g,h))} for i,(r,h,g) in enumerate(zip(RADII,HEIGHTS,GATES))],
        'tunnels':[{'level':i+1,'centre':[(RADII[i]+RADII[i+1])/2,HEIGHTS[i]+4,0],'exitHalfWidth':spur_width((RADII[i]+RADII[i+1])/2,HEIGHTS[i]+4)+4,'clearWidth':12.6} for i in range(6)],
        'sectors':sectors,'viewpoints':views,
        'landmarks':[{'id':v['id'],'name':v['title'],'position':v['target'],'viewpoint':v['id'],'reference':v['reference'],'reconstruction':v['id'] in ['healing','hallows','alley','market','stables','seventh-gate','prow']} for v in views if v['category'] in ['landmark','street']],
        'citadel':{'source':'assets/source/citadel.py','reference':'ROTK-V.1; reconstruction',
                   'portal':[round(v,3) for v in APPROACH.point(0)],'gate':list(citadel.GATE_END),
                   'approachLength':round(APPROACH.length,2),'coveredLength':round(APPROACH.covered,2),
                   'towers':citadel_record['towers']},
        'counts':{'houses':len(layout),'houseKits':HOUSE_KIT_COUNT,'terraces':7,'districts':len(sectors),
                  'authoredSurfaceSets':5,'landscapeTrees':len(planting),'horses':len(horses),
                  'population':len(population['agents'])},
        'terrain':{'source':'assets/source/city.py:terrain_height','nearStep':24,'distantStep':145,'mindolluinPeak':list(MINDOLLUIN_PEAK[:3]),'shoulder':'rising closed cliff directly against the palace rear, merging into Mindolluin',
                   'ridgeSource':'assets/source/landforms.py','whiteMountainsSpine':[list(p[:3]) for p in WHITE_MOUNTAINS_SPINE],
                   'placement':'White Mountains extend west-northwest from Mindolluin; Ephel Duath lies east of Anduin and runs north-south',
                   'reference':'film-arrival-amc; tolkien-1948; exact crest positions and elevations reconstructed',
                   'palaceCliff':{'source':'assets/source/city.py:palace_cliff','rearWallX':PALACE_REAR_X,'contactX':CLIFF_FRONT_X,'frontCrest':PALACE_RIDGE[-1][1],'flatSpurWestX':SPUR_SECTIONS[0][0],'reference':'reconstruction'},
                   'citadelShoulder':{'source':'assets/source/city.py:citadel_shoulder','westX':CITADEL_SHOULDER_WEST,'eastX':CITADEL_SHOULDER_EAST,'summit':[-770,-30],'saddle':[-1000,-60],'reference':'reconstruction; film-arrival-amc'},
                   'hillPatch':{'source':'assets/source/hill.py:hill_relief','bounds':[round(v,3) for v in HILL_BOUNDS],'step':[round(v,3) for v in HILL_STEP],'reference':'reconstruction; Weta environment and film arrival'},
                   'rathDinen':{'source':'assets/source/hill.py:rath_dinen','bridgeStart':list(hill.BRIDGE_START),'bridgeEnd':list(hill.BRIDGE_END),'arches':len(hill.bridge_arches()),'deck':hill.SIXTH_Y,'tombs':len(hill.tomb_footprints()),'reference':'reconstruction; ROTK V.7; Weta environment'}},
        'sources':{'film-arrival':'https://en.wikipedia.org/wiki/Minas_Tirith#Film','film-arrival-amc':'https://www.amctheatres.com/movies/lord-of-the-rings-return-of-the-king-2024-76432','weta-003':'https://www.wetanz.com/us/minas-tirith','tolkien-1948':'https://www.tolkienestate.com/painting/maps/','tolkien-city-sketch':'https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Minas_Tirith.jpg','ROTK-V.1':'The Return of the King, Book V, chapter 1','ROTK-V.7':'The Return of the King, Book V, chapter 7','ROTK-V.8':'The Return of the King, Book V, chapter 8','ROTK-VI.5':'The Return of the King, Book VI, chapter 5','reconstruction':'Original reconstruction; not directly shown by primary sources'},
    }
    (ROOT/'public/scene-manifest.json').write_text(json.dumps(manifest,indent=2))
    (ROOT/'assets/source/house-layout.json').write_text(json.dumps(layout,indent=2))
    (ROOT/'assets/source/planting-layout.json').write_text(json.dumps(planting,indent=2))
    (ROOT/'assets/source/horse-layout.json').write_text(json.dumps(horses,indent=2))
    (ROOT/'assets/source/spire-layout.json').write_text(json.dumps(spire_records,indent=2))
    (ROOT/'assets/source/model.json').write_text(json.dumps({'generator':'city.py','seed':3019,'units':'metres','up':'+Y','radii':RADII,'heights':HEIGHTS,'gateAngles':GATES,'materials':PALETTE,'views':'viewpoints.json','layout':'house-layout.json','reference':'../../docs/REFERENCE-SPECIFICATION.md'},indent=2))
    (ROOT/'assets/source/citadel-layout.json').write_text(json.dumps(citadel_record,indent=2))
    print(f'COMPLETE: {len(layout)} houses; {len(sectors)} independent districts; no DCC dependency.',flush=True)


if __name__=='__main__':build()
