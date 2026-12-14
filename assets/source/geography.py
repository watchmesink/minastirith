"""Gondor in metres, east +X, north -Z. See docs/SOURCES-3019.21.md.

The *lengths* are constrained by Book V. The interpolating bends are an
interpretation of the Gondor map, not coordinates attributed to Tolkien.
"""
import json
import math
from pathlib import Path
from functools import lru_cache


PLAN = json.loads(Path(__file__).with_suffix('.json').read_text())
RIVER, WAY, ROAD = (PLAN[k] for k in ('anduin', 'eastRoad', 'northRoad'))
BOUNDS = PLAN['bounds']
LEAGUE = 3*1609.344
PORT_Z = RIVER['harlondZ']
SHINGLE_Z = RIVER['shingleZ']


def ease(lo, hi, t):
    t = max(0, min(1, (t-lo)/(hi-lo)))
    return t*t*(3-2*t)


def course(turns, t):
    """Integrate linear changes of slope, so the road has no sharp bends."""
    offset = 0
    for x, distance, slope in turns:
        u = max(0, t-x)
        offset += slope * (u-distance/2 if u >= distance else .5*u*u/distance)
    return offset


@lru_cache(maxsize=4096)
def river_centre(z):
    x = RIVER['crossing']+RIVER['northwardShift']
    for start, stop, dx in RIVER['bends']:
        x += dx*ease(start, stop, z)
    return x


@lru_cache(maxsize=8192)
def river_scale(z):
    """Convert a distance normal to the current to one on an X section."""
    slope=0.
    for start,stop,dx in RIVER['bends']:
        t=(z-start)/(stop-start)
        if 0<t<1:slope+=6*dx*t*(1-t)/(stop-start)
    return math.hypot(1,slope)


def west_shore(z):
    return river_centre(z)-RIVER['halfWidth']*river_scale(z)


def bank_wall(z):
    slope=(west_shore(z+.5)-west_shore(z-.5))
    return min(river_centre(z)-326,west_shore(z)-RIVER['harbourSetback']*math.hypot(1,slope))


def east_road(x):
    return course(WAY['turns'], x)


def north_road(z):
    # All ways meet the east-facing forecourt (V.1). Ease the first turn
    # so that wheels and hooves leave the paving square to its edge.
    blend=ease(*ROAD['approach'],abs(z))
    return ROAD['apronCentre']+blend*(ROAD['centre']-ROAD['apronCentre']+130*math.sin(z/2900))+course(ROAD['turns'],z)


def gate_distance(x, z):
    return math.hypot(x-PLAN['greatGateX'], z)


def _causeway():
    # The four leagues in V.1 are measured from the Great Gate.
    a, b = 13000, RIVER['crossing']
    for _ in range(50):
        x = (a+b)/2
        if gate_distance(x, east_road(x)) < 4*LEAGUE:
            a = x
        else:
            b = x
    return x, east_road(x)


CAUSEWAY = _causeway()
OSGILIATH = (RIVER['crossing'], east_road(RIVER['crossing']))
NORTH_GATE, SOUTH_GATE = [(north_road(z), z) for z in (ROAD['northGateZ'], ROAD['southGateZ'])]
ROAD_YAW = math.atan((east_road(CAUSEWAY[0]-1)-east_road(CAUSEWAY[0]+1))/2)
FORT_SITES = [(CAUSEWAY[0]+side*20*math.sin(ROAD_YAW),
               CAUSEWAY[1]+side*20*math.cos(ROAD_YAW), ROAD_YAW)
              for side in (-1, 1)]


PORT_YAW = math.atan((bank_wall(PORT_Z+1)-bank_wall(PORT_Z-1))/2)
PORT_GATE = (bank_wall(PORT_Z), PORT_Z)
HARLOND = (PORT_GATE[0]+RIVER['quayOffset']*math.cos(PORT_YAW), PORT_Z-RIVER['quayOffset']*math.sin(PORT_YAW))


def harbour_road(x):
    """A conjectural cart road from the South Road to a port postern."""
    if x >= PORT_GATE[0]:return PORT_Z-(x-PORT_GATE[0])*math.tan(PORT_YAW)
    u = max(0, min(1, (x-north_road(820))/(PORT_GATE[0]-north_road(820))))
    return 820+(PORT_Z-820)*u+171*math.sin(2*math.pi*u)


@lru_cache(maxsize=1)
def rammas_segments():
    """Clockwise from the NW foothills back to the SW foot of Mindolluin.

    Include both gate posts in the contour. No unconstrained gap except
    where an actual graded road pierces the wall. The builders continue
    the ends into the hills, not onto the plain in front of the city.
    """
    nx, nz = NORTH_GATE
    sx, sz = SOUTH_GATE
    x, z = CAUSEWAY
    dx, dz = math.sin(ROAD_YAW), math.cos(ROAD_YAW)
    def perpendicular(offset):
        inset = .09*max(0, abs(offset)-20)
        return x+offset*dx-inset*dz, z+offset*dz+inset*dx
    # Last section follows the western bank. Preserve the access road
    # between the Harlond and the fields.
    def west_bank(k):
        return bank_wall(k), k
    reach = [(-3420,-14800), (-2010,-15320), (-775,nz), (nx-8,nz)]
    north = [(nx+8,nz), (3250,-16180), (6380,-16310), (9200,-15730),
             (12500,-14300), (14100,-13350), perpendicular(-200), perpendicular(-20)]
    east = [perpendicular(20), perpendicular(200), (15530,-11250), (16020,-8950),
            (16230,-5740), (15870,-2790), (14600,-580)]
    east += [west_bank(k) for k in range(210,PORT_Z-30,60)]
    east += [(PORT_GATE[0]-8*math.sin(PORT_YAW),PORT_Z-8*math.cos(PORT_YAW))]
    south = [(PORT_GATE[0]+8*math.sin(PORT_YAW),PORT_Z+8*math.cos(PORT_YAW))]
    south += [west_bank(k) for k in range(PORT_Z+25,5410,60)]
    south += [(1930,5520), (1430,5660), (430,5580), (sx+10,sz)]
    west = [(sx-10,sz), (-1830,5490), (-3120,5100), (-4590,4170), (-5740,2850), (-6290,1230)]
    segments = []
    for run in (reach, north, east, south, west):
        for a, b in zip(run, run[1:]):
            n = math.ceil(math.dist(a,b)/60)
            p = a
            for j in range(n):
                q = tuple(v+(w-v)*(j+1)/n for v,w in zip(a,b))
                segments.append((len(segments),p,q))
                p = q
    return segments
