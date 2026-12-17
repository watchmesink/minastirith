"""The seventh level: approach, Seventh Gate, wall towers, prow battlement and halls.

ROTK V.1: "The entrance to the Citadel also looked eastward, but was delved in the
heart of the rock; thence a long lamp-lit slope ran up to the seventh gate."
The sixth-circle ramp turns into a recess above the lower street.
The entrance within that recess faces east. The climb doubles back twice
before it emerges into the cutting to the east-facing Seventh Gate. The
alignment of the bends inside the rock is a reconstruction.

Builders receive a small kit of city helpers (Batch, transform, facade, roof,
rail, spur_width, lamp), as in architecture.py, so the module stays independent
of the exporter. World metres: +X east, +Y up, -Z north.
"""
from city_plan import place
from circles import RADII, WALL_T, radial

import math
from tracery import wheel
import upper_way
import palatine
import posterns

PI = math.pi
TAU = PI*2
COURT_Y = 213.36          # High Court, 700 ft above the Great Gate
COURT_RADIUS, COURT_EDGES = 81.8, 192
SIXTH_Y = 177.8           # sixth-circle street level
PORTAL_T = .715           # ramp-6 parameter at the portal face
PORTAL_FLOOR = upper_way.LEVEL      # floor of the Citadel entrance
MOUTH_FLOOR = 205.0       # floor where the covered tunnel opens into the cutting
HALF = 5.2                # clear half-width of tunnel, cutting and gate passage
WALL = .8                 # cutting wall thickness; the deck is cut at HALF+WALL
WALL_RISE = 3.6           # tunnel wall height below the vault's springing
VAULT_TOP = COURT_Y-.9    # highest tunnel crown, beneath the battlement deck
FRONT_DEPTH = 5.4         # depth of the carved portal frontispiece
EAST_LEG_Z = 12.8
TURN_RADIUS = (upper_way.PORTAL[1]-EAST_LEG_Z)*.5
HAIRPIN_X = 132.0
HAIRPIN_RADIUS = EAST_LEG_Z*.5
GATE_END = (84.0, COURT_Y, 0.0)   # the former ramp end, now on the gate axis
GATEHOUSE_X = (82.0, 99.0)
GATEHOUSE_HALF = 14.5
GATE_SPRING = 218.6
# The diagram described in Sauron Defeated, "Many Partings", has
# equidistant towers. Rotate the whole ring to put one by the east gate.
GATE_TOWER = -.27
TOWER_ANGLES = tuple(GATE_TOWER+k*TAU/7 for k in range(-3,4))
TOWER_RING = 80.35        # the outermost course, r=5.32, stays inside the 86 m wall
TOWER_RADIUS = 4.6
TOWER_BASE = COURT_Y      # on the inner side of the seventh wall (HoME IX, Many Partings)
# Revision 3019.14 ends the prow at the second wall (circles.SPUR_SECTIONS ends at X=247).
PROW_END = 241.0          # where the side parapets turn to the pointed tip
PROW_TIP = 247.14         # sill over the vertical arris at X=247
PROW_SECTIONS = (145, 200, 232)
# The north shoulder is occupied by the gate tower. Use two bays of
# the south curtain for the watch, clear of the main gate's open leaves.
WALL_BAYS = round(RADII[6]*TAU/3.5)
POSTERN_ANGLE = 6*TAU/WALL_BAYS
POSTERN_HALF, POSTERN_SPRING = 2.06, 3.12
COURT_FLOOR, PROW_FLOOR = COURT_Y+.25, COURT_Y+.07


class ApproachPath:
    """Centreline from the portal face to the court, parametrised by arc length."""

    def __init__(self):
        self.start = upper_way.PORTAL
        self.heading = -PI
        x0,z0=self.start
        cx=x0-6.02
        self.segments = [
            ('line', x0-cx, self.start, -PI),
            ('arc', PI*TURN_RADIUS, (cx,z0-TURN_RADIUS), TURN_RADIUS, -PI, 1),
            ('line', HAIRPIN_X-cx, (cx, EAST_LEG_Z), 0.0),
            ('arc', PI*HAIRPIN_RADIUS, (HAIRPIN_X, HAIRPIN_RADIUS), HAIRPIN_RADIUS, 0.0, -1),
            ('line', HAIRPIN_X-GATE_END[0], (HAIRPIN_X, 0.), PI),
        ]
        self.length = sum(segment[1] for segment in self.segments)
        self.covered = self.length-self.segments[-1][1]

    def plan(self, s):
        """(x, z, heading) at arc length s along the centreline."""
        s = max(0.0, min(self.length, s))
        for segment in self.segments:
            if s <= segment[1]+1e-9 or segment is self.segments[-1]:
                break
            s -= segment[1]
        if segment[0] == 'line':
            _, _, (x, z), phi = segment
            return x+s*math.cos(phi), z+s*math.sin(phi), phi
        _, _, (cx, cz), r, phi0, turn = segment
        phi = phi0+turn*s/r
        return cx+turn*r*math.sin(phi), cz-turn*r*math.cos(phi), phi

    def height(self, s):
        s = max(0.0, min(self.length, s))
        if s <= self.covered:
            return PORTAL_FLOOR+(MOUTH_FLOOR-PORTAL_FLOOR)*s/self.covered
        return MOUTH_FLOOR+(COURT_Y-MOUTH_FLOOR)*(s-self.covered)/(self.length-self.covered)

    def point(self, s):
        x, z, _ = self.plan(s)
        return (x, self.height(s), z)

    def spring(self, s):
        """Height of the vault's springing; the crown stays beneath the deck."""
        return min(self.height(s)+WALL_RISE, VAULT_TOP-HALF)


def yaw_facing(nx, nz):
    """Yaw that turns a builder's local +Z toward the horizontal direction (nx, nz)."""
    return math.atan2(nx, nz)


def _normal(points):
    nx = ny = nz = 0.0
    for (ax, ay, az), (bx, by, bz) in zip(points, points[1:]+points[:1]):
        nx += ay*bz-az*by
        ny += az*bx-ax*bz
        nz += ax*by-ay*bx
    return nx, ny, nz


def facing(b, points, mat, toward, shade=1):
    """Add a face whose front side looks toward a reference point."""
    n = _normal(points)
    cx, cy, cz = (sum(p[i] for p in points)/len(points) for i in range(3))
    if n[0]*(toward[0]-cx)+n[1]*(toward[1]-cy)+n[2]*(toward[2]-cz) < 0:
        points = list(reversed(points))
    b.face(points, mat, shade)


def arched_wall(b, transform, origin, yaw, width, height, depth, span, spring,
                mat='stone', sill=0.0, steps=14, soffit=None):
    """A slab with a round-headed opening; front face at local z=0, back at -depth.

    Local x runs across and y rises from the origin. The opening spans |x| < span/2
    from the sill to the springing, under a semicircular head of radius span/2.
    """
    soffit = soffit or mat
    r, w = span/2, width/2
    P = lambda x, y, z: transform((x, y, z), origin, yaw)
    arc = [(-r*math.cos(PI*k/steps), spring+r*math.sin(PI*k/steps)) for k in range(steps+1)]
    for z, ref in [(0, P(0, height/2, 20)), (-depth, P(0, height/2, -depth-20))]:
        if w > r+1e-6:
            for x0, x1 in [(-w, -r), (r, w)]:
                facing(b, [P(x0, 0, z), P(x1, 0, z), P(x1, height, z), P(x0, height, z)], mat, ref)
        for (xa, ya), (xc, yc) in zip(arc, arc[1:]):
            facing(b, [P(xa, ya, z), P(xc, yc, z), P(xc, height, z), P(xa, height, z)], mat, ref)
        if sill > 0:
            facing(b, [P(-r, 0, z), P(r, 0, z), P(r, sill, z), P(-r, sill, z)], mat, ref)
    axis = P(0, spring, -depth/2)
    for (xa, ya), (xc, yc) in zip(arc, arc[1:]):
        facing(b, [P(xa, ya, 0), P(xc, yc, 0), P(xc, yc, -depth), P(xa, ya, -depth)], soffit, axis)
    if w > r+1e-6:
        for x in (-r, r):
            facing(b, [P(x, sill, 0), P(x, spring, 0), P(x, spring, -depth), P(x, sill, -depth)],
                   soffit, P(0, (sill+spring)/2, -depth/2))
        for x in (-w, w):
            facing(b, [P(x, 0, 0), P(x, height, 0), P(x, height, -depth), P(x, 0, -depth)],
                   mat, P(x*3, height/2, -depth/2))
    if sill > 0:
        facing(b, [P(-r, sill, 0), P(r, sill, 0), P(r, sill, -depth), P(-r, sill, -depth)],
               soffit, P(0, sill+5, -depth/2))
    facing(b, [P(-w, height, 0), P(w, height, 0), P(w, height, -depth), P(-w, height, -depth)],
           mat, P(0, height+10, -depth/2))


def _star(b, centre, normal, radius, mat='trim'):
    """A flat eight-pointed star relief facing the horizontal direction normal."""
    nx, nz = normal
    ux, uz = -nz, nx
    points = []
    for k in range(16):
        a = k*PI/8
        rr = radius if k % 2 == 0 else radius*.38
        points.append((centre[0]+ux*rr*math.cos(a), centre[1]+rr*math.sin(a), centre[2]+uz*rr*math.cos(a)))
    # A rim-anchored triangle fan crosses the notches of a concave star.
    for a,c in zip(points,points[1:]+points[:1]):
        facing(b, [centre,a,c], mat, (centre[0]+nx*5, centre[1], centre[2]+nz*5))


def _white_tree(b, base, normal, height=2.8):
    """Shallow relief of the White Tree, like the Great Gate's keystone carving."""
    nx, nz = normal
    ux, uz = -nz, nx
    x, y, z = base
    b.tube((x, y, z), (x, y+height, z), .17, .09, 'trim', 6)
    for k, fraction in enumerate((.22, .45, .66, .84)):
        yy = y+height*fraction
        spread = (1-fraction)*height*.62+.35
        for side in (-1, 1):
            b.tube((x, yy, z), (x+ux*side*spread+nx*.04, yy+height*.24, z+uz*side*spread+nz*.04),
                   .12-.018*k, .045, 'trim', 5)


def _lantern(b, at, out, bracket=.75):
    """Wall bracket, iron cage and an always-lit flame; out points away from the wall."""
    x, y, z = at
    ox, oz = out
    yaw = yaw_facing(ox, oz)
    b.box((x+ox*bracket*.5, y, z+oz*bracket*.5), (.16, .16, bracket), 'metal', yaw)
    cx, cz = x+ox*bracket, z+oz*bracket
    b.box((cx, y-.12, cz), (.08, .3, .08), 'metal')
    from street import lantern
    lantern(b,cx,y-.62,cz,.256,fire=True)


def _tunnel_profile(path, s, inset=0.0, steps=10):
    """Wall/vault cross-section points (u across, v up) from right floor to left floor."""
    floor, spring = path.height(s), path.spring(s)
    half = HALF-inset
    pts = [(half, floor+(.25 if inset else 0)), (half, spring)]
    pts += [(half*math.cos(PI*k/steps), spring+half*math.sin(PI*k/steps)) for k in range(1, steps)]
    pts += [(-half, spring), (-half, floor+(.25 if inset else 0))]
    return pts


def _section(path, s, profile):
    x, z, phi = path.plan(s)
    sx, sz = -math.sin(phi), math.cos(phi)
    return [(x+u*sx, v, z+u*sz) for u, v in profile]


def approach_tunnel(kit, path):
    """The lamp-lit covered slope, the open cutting and their kerbs and lamps."""
    b = kit.Batch()
    # Sections every ~0.9 m keep the turns and the hairpin smooth.
    count = max(8, math.ceil(path.covered/.9))
    stations = [path.covered*k/count for k in range(count+1)]
    for s0, s1 in zip(stations, stations[1:]):
        x, z, _ = path.plan((s0+s1)/2)
        centre = (x, path.height((s0+s1)/2)+2.6, z)
        p0, p1 = _section(path, s0, _tunnel_profile(path, s0)), _section(path, s1, _tunnel_profile(path, s1))
        facing(b, [p0[0], p1[0], p1[-1], p0[-1]], 'paving', (x, centre[1]+20, z))
        if s1 <= FRONT_DEPTH:
            continue  # the frontispiece reveal frames the first metres
        for j in range(len(p0)-1):
            shade = .9 if 0 < j < len(p0)-2 else .97
            facing(b, [p0[j], p0[j+1], p1[j+1], p1[j]], 'stone', centre, shade)
        # Low kerbs along both walls.
        k0 = _section(path, s0, [(HALF, path.height(s0)+.25), (HALF-.45, path.height(s0)+.25),
                                 (-HALF+.45, path.height(s0)+.25), (-HALF, path.height(s0)+.25)])
        k1 = _section(path, s1, [(HALF, path.height(s1)+.25), (HALF-.45, path.height(s1)+.25),
                                 (-HALF+.45, path.height(s1)+.25), (-HALF, path.height(s1)+.25)])
        f0 = _section(path, s0, [(HALF-.45, path.height(s0)), (-HALF+.45, path.height(s0))])
        f1 = _section(path, s1, [(HALF-.45, path.height(s1)), (-HALF+.45, path.height(s1))])
        facing(b, [k0[0], k1[0], k1[1], k0[1]], 'trim', (x, centre[1]+20, z))
        facing(b, [k0[2], k1[2], k1[3], k0[3]], 'trim', (x, centre[1]+20, z))
        facing(b, [k0[1], k1[1], f1[0], f0[0]], 'trim', centre)
        facing(b, [k0[2], k1[2], f1[1], f0[1]], 'trim', centre)
    # Transverse ribs every nine metres.
    s = FRONT_DEPTH+3.0
    while s < path.covered-1.0:
        a, c = s-.35, s+.35
        outer_a, outer_c = _tunnel_profile(path, a), _tunnel_profile(path, c)
        inner_a, inner_c = _tunnel_profile(path, a, .3), _tunnel_profile(path, c, .3)
        oa, oc = _section(path, a, outer_a), _section(path, c, outer_c)
        ia, ic = _section(path, a, inner_a), _section(path, c, inner_c)
        x, z, phi = path.plan(s)
        centre = (x, path.height(s)+2.6, z)
        tx, tz = math.cos(phi), math.sin(phi)
        for j in range(len(ia)-1):
            facing(b, [ia[j], ia[j+1], ic[j+1], ic[j]], 'trim', centre)
            facing(b, [oa[j], oa[j+1], ia[j+1], ia[j]], 'trim', (x-tx*20, centre[1], z-tz*20))
            facing(b, [oc[j], oc[j+1], ic[j+1], ic[j]], 'trim', (x+tx*20, centre[1], z+tz*20))
        s += 9.0
    # Lamps between the ribs, alternating sides.
    s, side = FRONT_DEPTH+7.5, 1
    while s < path.covered-2.0:
        x, z, phi = path.plan(s)
        sx, sz = -math.sin(phi), math.cos(phi)
        y = path.spring(s)-.45
        wall = (x+side*sx*HALF, y, z+side*sz*HALF)
        _lantern(b, wall, (-side*sx, -side*sz), .7)
        s += 9.0
        side = -side

    # The covered slope ends in a west-facing mouth inside the open cutting.
    x_mouth = HAIRPIN_X
    spring = path.spring(path.covered)
    arc = [(HALF*math.cos(PI*k/14), spring+HALF*math.sin(PI*k/14)) for k in range(15)]
    for (za, ya), (zc, yc) in zip(arc, arc[1:]):
        facing(b, [(x_mouth, ya, za), (x_mouth, yc, zc), (x_mouth, COURT_Y, zc), (x_mouth, COURT_Y, za)],
               'stone', (x_mouth-20, ya, 0))
    b.arch((x_mouth-.25, spring, 0), 2*HALF, 0, .62, .5, PI/2, 'trim', 14)
    b.box((x_mouth-.3, COURT_Y-.5, 0), (.7, .9, 1.0), 'trim')

    # Open cutting: sloped floor, walls up to the deck, kerbs and lamps.
    x0, x1 = GATE_END[0], HAIRPIN_X
    slope = (COURT_Y-MOUTH_FLOOR)/(x1-x0)
    floor = lambda x: COURT_Y-(x-x0)*slope
    xs = [x0+(x1-x0)*k/24 for k in range(25)]
    for xa, xc in zip(xs, xs[1:]):
        facing(b, [(xa, floor(xa), -HALF), (xc, floor(xc), -HALF), (xc, floor(xc), HALF), (xa, floor(xa), HALF)],
               'paving', (xa, COURT_Y+20, 0))
        for sign in (-1, 1):
            z = sign*HALF
            if xa >= GATEHOUSE_X[1]-1e-6:
                facing(b, [(xa, floor(xa), z), (xc, floor(xc), z), (xc, COURT_Y, z), (xa, COURT_Y, z)],
                       'stone', (xa, COURT_Y, 0))
            zk = sign*(HALF-.45)
            facing(b, [(xa, floor(xa)+.25, zk), (xc, floor(xc)+.25, zk), (xc, floor(xc)+.25, z), (xa, floor(xa)+.25, z)],
                   'trim', (xa, COURT_Y+20, 0))
            facing(b, [(xa, floor(xa), zk), (xc, floor(xc), zk), (xc, floor(xc)+.25, zk), (xa, floor(xa)+.25, zk)],
                   'trim', (xa, floor(xa), 0))
    length = x1-GATEHOUSE_X[1]
    for sign in (-1, 1):
        b.box(((x1+GATEHOUSE_X[1])/2, COURT_Y-.45, sign*(HALF-.08)), (length, .42, .2), 'trim')
        # Battlemented parapets guard both edges of the cutting.
        b.box(((x1+GATEHOUSE_X[1])/2+.35, COURT_Y+.55, sign*(HALF+.4)), (length+.7, 1.14, .8), 'stone')
        b.box(((x1+GATEHOUSE_X[1])/2+.35, COURT_Y+1.19, sign*(HALF+.4)), (length+.7, .16, 1.0), 'trim')
        for k in range(int(length/2.75)):
            b.box((GATEHOUSE_X[1]+1.6+k*2.75, COURT_Y+1.72, sign*(HALF+.4)), (1.3, .9, .7), 'stone')
        for x in (106.5, 118.0, 128.5):
            _lantern(b, (x, floor(x)+3.6, sign*HALF), (0, -sign), .65)
    b.box((x1+.35, COURT_Y+.55, 0), (.7, 1.14, 2*HALF+1.6), 'stone')
    b.box((x1+.35, COURT_Y+1.19, 0), (.9, .16, 2*HALF+1.8), 'trim')
    return b


def portal_frontispiece(kit, path):
    """East-facing arch within the rock, seen above the lower crossing."""
    from upper_way import SILL, SOFFIT
    b = kit.Batch()
    T = kit.transform
    x0, z0 = path.start
    fx, fz = math.cos(path.heading), math.sin(path.heading)
    yaw = yaw_facing(-fx, -fz)
    origin = (x0, SILL, z0)
    P = lambda x, y, z: T((x, y-SILL, z), origin, yaw)
    width, top = 14.55, SOFFIT+.04
    spring = path.spring(FRONT_DEPTH)
    arched_wall(b,T,origin,yaw,width,top-SILL,FRONT_DEPTH,2*HALF,spring-SILL,
                'stone',PORTAL_FLOOR-SILL,20,'trim')
    # The rock bears directly on the doorway. Recessed courses under
    # a moulded impost carry two orders of voussoirs and seven stars.
    for sign in (-1,1):
        u=sign*6.61
        b.box(P(u,(SILL+top-1.06)*.5,.19),(.97,top-SILL-1.06,.42),'trim',yaw)
        for k in range(9):
            b.box(P(u,SILL+1.04+2*k,.422),(.99,.067,.051),'stone',yaw)
        for y,w,h,d in [(PORTAL_FLOOR+.19,1.34,.59,.47),(spring-.34,1.45,.42,.49),
                        (spring-.07,1.61,.182,.62),(top-1.16,1.32,.38,.64)]:
            b.box(P(u,y,d*.5),(w,h,d),'trim',yaw)
        _lantern(b,P(u,PORTAL_FLOOR+3.46,.44),(-fx,-fz),.81)
    b.box(P(0,top-.69,.411),(width,.82,.829),'trim',yaw)
    for k in range(15):
        b.box(P(-6.79+k*.97,top-1.32,.31),(.412,.52,.56),'trim',yaw)
    for span,rib,depth,d in [(2*HALF,.72,.59,.26),(2*HALF+1.44,.22,.68,.287)]:
        b.arch(P(0,PORTAL_FLOOR,d),span,spring-PORTAL_FLOOR,rib,depth,yaw,'trim',23)
    b.box(P(0,spring+HALF+.41,.39),(.87,1.13,.82),'trim',yaw)
    for k in range(7):
        a=math.radians(21+k*23)
        _star(b,P(6.82*math.cos(a),spring+6.82*math.sin(a),.079),(-fx,-fz),.306)
    # Broad steps along either flank allow the guards to stand off the road.
    for side in (-1,1):
        for k in range(6):
            y=PORTAL_FLOOR-.17*k
            b.box(P(side*5.231,y-.35,.1+.233*k),(2.09,.69,.258),'trim',yaw)
    return b


def crowned_head(b, x):
    """A carved head projects from the eastern keystone (V.1)."""
    y = GATE_SPRING+HALF+.12
    from sculpture import head
    carving=type(b)()
    head(carving,0,1)
    # The nape is let into the keystone. Keep the chin above the soffit.
    scale=5.38
    b.append(carving,(x-.1,y-1.381*scale,0),PI/2,scale=(scale,scale,4.64))
    for side in (-1,1):
        b.tube((x-.092,y+.536,side*.59),(x-.156,y+1.383,side*.47),.14,.119,'trim',8)


def gate_leaves(b):
    """The pair of oak leaves stands open into the Court.

    In a vault the high part of a round-headed leaf would sweep through
    the haunch. Hang both on the inner face so the whole leaf can swing.
    The tall meeting stiles nearly reach the apex when shut.
    """
    hinge=GATEHOUSE_X[0]-.55
    floor=COURT_Y+.315
    r=HALF-.083
    for side in (-1,1):
        z0=(HALF-.062)*side
        def at(u,y,t=0):return hinge-u,y,z0+t*side
        def top(u):return GATE_SPRING+math.sqrt(max(0,r*r-(u-r)**2))
        for k in range(22):
            u=k*r/22
            v=(k+1)*r/22
            a,c=top(u),top(v)
            for sign in (-1,1):
                w=.148*sign
                ref=at(0,floor,sign*10)
                facing(b,[at(u,floor,w),at(v,floor,w),at(v,c,w),at(u,a,w)],'wood',ref,
                       .72+.061*((k*7)%5))
                b.tube(at(u,floor,w),at(u,a,w),.012,.014,'metal',4)
            facing(b,[at(u,a,-.148),at(u,a,.148),at(v,c,.148),at(v,c,-.148)],
                   'wood',at(u,c+5))
            b.tube(at(u,a-.085),at(v,c-.085),.204,.204,'metal',8)
        b.box(at(r-.102,(top(r)+floor)/2),(.204,top(r)-floor,.396),'metal')
        b.tube(at(0,floor),at(0,GATE_SPRING+.25),.195,.195,'metal',12)
        for tier,y in enumerate((floor+.389,floor+1.83,GATE_SPRING-.48)):
            b.box(at(r/2,y),(r,.204,.384),'metal')
            b.box(at(-.27,y),(.751,.313,.435),'metal')
            b.tube(at(0,y-.19),at(0,y+.19),.243,.243,'gold',12)
            for s in (-1,1):
                for j in range(10):
                    off=(.8+j*.433)
                    b.tube(at(off,y,s*.185),at(off,y,s*.24),.073,.045,'gold',8)
                for j in (-1,1):
                    b.tube(at(r*.492,y,s*.173),at(r*.776,y+j*.49,s*.171),.103,.047,'metal',6)
                    b.tube(at(r*.776,y+j*.49,s*.158),at(r*.776,y+j*.49,s*.226),.072,.036,'gold',6)
        for sign in (-1,1):
            for fraction in (.257,.53,.776):
                u=r*fraction
                b.tube(at(u,GATE_SPRING-.51,sign*.151),at(u,top(u)-.098,sign*.151),
                       .081,.06,'metal',6)
            _star(b,at(r*.748,floor+3.191,sign*.162),(0,side*sign),.674,'gold')


def pillar(b,x,z,base=COURT_Y+.24,spring=GATE_SPRING,reach=1):
    """A broad stepped foot and a flared capital cut to receive the arch."""
    b.box((x,base+.278,z),(1.832*reach,.569,1.832*reach),'trim')
    for a,c,r,s in [(base+.54,base+.752,.89,.837),(base+.751,base+.933,.829,.682),
                    (base+.93,base+1.08,.69,.71),(base+1.08,base+1.24,.67,.608),
                    (base+1.24,spring-1.052,.608,.522),
                    (spring-1.052,spring-.953,.572,.573),(spring-.953,spring-.79,.54,.537),
                    (spring-.79,spring-.48,.58,.76),(spring-.48,spring-.337,.795,.801)]:
        b.tube((x,a,z),(x,c,z),reach*r,reach*s,'marble',24)
    b.box((x,spring-.169,z),(reach*1.734,.338,reach*1.734),'trim')
    for k in range(12):
        t=TAU*k/12
        def at(r,y):return x+math.cos(t)*r*reach,y,z+math.sin(t)*r*reach
        b.tube(at(.49,spring-.888),at(.777,spring-.443),.098*reach,.163*reach,'trim',7)
        b.tube(at(.596,base+1.237),at(.513,spring-1.052),.036*reach,.031*reach,'trim',6)

def gate_walk(b,top):
    """A paved walk with a covered stair and stone outlets above the smooth
    return walls. Keep the centre of the arch clear of the crown.
    """
    from outer_wall import hatch
    xw,xe=GATEHOUSE_X
    cx=(xe+xw)*.5
    y=top+.42
    b.box((cx,y-.045,0),(xe-xw-.941,.09,2*GATEHOUSE_HALF-.941),'paving')
    hatch(b,xw+3.372,y,9.884,1)
    for sign in (-1,1):
        z=sign*(GATEHOUSE_HALF-.83)
        b.box((cx,y+.008,z),(xe-xw-1.08,.041,.64),'trim',shade=.86)
        b.box((cx+sign*((xe-xw)*.5-.83),y+.008,0),(.64,.041,2*GATEHOUSE_HALF-2.31),'trim',shade=.86)
        # Two continuous drip mouldings at the head of the gate.
        for rise,reach in ((-.594,.301),(-1.046,.223)):
            b.box((cx,top+rise,sign*(GATEHOUSE_HALF+reach*.5)),
                  (xe-xw+.62,.084,reach+.018),'trim',shade=.904)
            b.box((cx+sign*((xe-xw+reach)*.5),top+rise,0),
                  (reach+.023,.084,2*GATEHOUSE_HALF+.64),'trim',shade=.904)
        for n in range(-17,18):
            if abs(n)<3:continue
            u=sign*.184+(xe if sign>0 else xw)
            b.box((u,top-.796,n*.778),(.396,.422,.298),'trim')
            b.box((u+sign*.107,top-.731,n*.778),(.286,.252,.364),'trim')
        for n in range(-9,10):
            b.box((cx+n*.807,top-.796,sign*(GATEHOUSE_HALF+.175)),(.315,.429,.382),'trim')
        for side in (-1,1):
            x=cx+5.732*side
            # Shallow channels finish in a projecting stone spout.
            b.box((x,y+.038,z),(.341,.03,.649),'metal',shade=.69)
            for k in range(5):
                b.box((x,y+.059,z+sign*(k-2)*.112),(.354,.024,.036),'patina')
            b.box((x,top+.012,sign*(GATEHOUSE_HALF+.616)),(.522,.195,1.43),'trim')
            for j in (-1,1):
                b.box((x+j*.207,top+.184,sign*(GATEHOUSE_HALF+.654)),(.123,.21,1.353),'trim')
            b.box((x,top+.123,sign*(GATEHOUSE_HALF+.696)),(.303,.048,1.247),'stone',shade=.64)
            # Small plinths articulate the four corners of the parapet.
            u=cx+side*((xe-xw)*.5-.173)
            v=sign*(GATEHOUSE_HALF-.161)
            for h,w,d,m in ((.854,1.092,1.02,'trim'),(1.378,1.251,.168,'marble'),
                            (1.556,1.12,.21,'trim'),(1.681,.897,.058,'marble')):
                b.box((u,top+h,v),(w,d,w),m)


def gatehouse(kit):
    """V.1 names a single great arch, smooth walls and rooted pillars.
    Keep its line below the seven towers. No royal standard in March.
    """
    b=kit.Batch()
    xw,xe=GATEHOUSE_X
    cx=(xw+xe)/2
    top=227.824
    # Below the deck, the cutting follows the inclined floor. The wall
    # facing the sun above it is smoothly dressed pale stone.
    for sign in (-1,1):
        z=sign*(HALF+GATEHOUSE_HALF)/2
        b.box((cx,211.38,z),(xe-xw,3.96,GATEHOUSE_HALF-HALF),'stone')
    arched_wall(b,kit.transform,(xe,COURT_Y,0),PI/2,2*GATEHOUSE_HALF,top-COURT_Y,xe-xw,
                2*HALF,GATE_SPRING-COURT_Y,'marble',0,40,soffit='trim')
    for side in (-1,1):
        z=side*(HALF+GATEHOUSE_HALF)/2
        for y,h,w in [(.465,.731,.492),(.952,.243,.383),(1.16,.19,.109)]:
            b.box((cx,COURT_Y+y,z+side*w/2),(xe-xw+2*w,h,GATEHOUSE_HALF-HALF+w),'trim')
        for x in (xe-.687,xw+.687):
            b.box((x,(top+COURT_Y)/2,side*(GATEHOUSE_HALF-.628)),(1.67,top-COURT_Y,1.68),'trim')
        for offset,reach in ((.956,1.),(2.221,.598)):
            pillar(b,xe+.53,side*(HALF+offset),reach=reach)
        pillar(b,xw-.22,side*(HALF+1.116),reach=.751)
        _lantern(b,(xe,216.88,side*9.33),(1,0),.95)
        _lantern(b,(xw,216.4,side*8.9),(-1,0),.8)
        # Continuous impost band returning along both cheeks.
        for y,w,h in [(GATE_SPRING-.186,.217,.372),(GATE_SPRING-.52,.145,.12)]:
            b.box((cx,y,z+side*w/2),(xe-xw+2*w,h,GATEHOUSE_HALF-HALF+w),'trim')
    for x,sign in ((xe,1),(xw,-1)):
        for r,t,d,w,mat in ((0,.23,.484,.482,'trim'),(.23,.187,.74,.437,'marble'),
                            (.417,.771,.519,.887,'trim'),(1.188,.143,.749,.535,'marble'),
                            (1.331,.175,.469,.53,'trim'),(1.506,.168,.223,.494,'marble')):
            scale=1 if sign>0 else .515
            b.arch((x+sign*d*scale,GATE_SPRING,0),2*(HALF+r),0,t,w*scale,PI/2,mat,40)
        for j in range(1,32):
            a=j*PI/32
            if abs(math.cos(a))<.16:continue
            def edge(r):return x+sign*(.943 if sign>0 else .496),GATE_SPRING+r*math.sin(a),r*math.cos(a)
            b.tube(edge(HALF+.425),edge(HALF+1.18),.047,.052,'marble',7)
        b.box((x+sign*.276,GATE_SPRING+HALF+1.024,0),(.688,2.04,1.312),'trim')
    # The springing line repeats inside the passage under three transverse ribs.
    for x in (86.12,91.27,96.42):
        b.arch((x,GATE_SPRING,0),2*(HALF-.227),0,.264,.492,PI/2,'marble',40)
        for side in (-1,1):
            b.box((x,214.35,side*(HALF-.105)),(.491,8.5,.249),'marble')
    crowned_head(b,xe+1.16)
    # One entablature and a continuous parapet, clearly distinct from the
    # detached towers just inside the wall.
    for y,h,w,mat in [(top-.488,.162,.316,'trim'),(top-.121,.313,.465,'marble'),
                      (top+.142,.216,.65,'trim'),(top+.312,.138,.777,'marble')]:
        b.box((cx,y,0),(xe-xw+2*w,h,2*GATEHOUSE_HALF+2*w),mat)
    for side in (-1,1):
        for y,h,w,mat in [(top+.842,.931,.683,'marble'),(top+1.384,.176,.94,'trim')]:
            b.box((cx,y,side*(GATEHOUSE_HALF-.156)),(xe-xw+.44,h,w),mat)
            b.box((cx+side*((xe-xw)/2-.156),y,0),(w,h,2*GATEHOUSE_HALF+.39),mat)
    gate_walk(b,top)
    # White banners fly from the battlements at sunrise (V.1).
    from circles import pennon
    for side in (-1,1):
        pennon(b,(xe-.176,top+1.441,side*12.72),0,1.065,white=True)
    gate_leaves(b)
    return b


def citadel_towers(kit):
    """Seven towers set inside the circuit, one beside the entrance.

    Narrow contrasting courses, rounded stages and a few red and green
    caps take their cue from Tolkien's early coloured drawing. The exact
    profiles and hues are conjectural.
    """
    b = kit.Batch()
    sites = []
    for k, angle in enumerate(TOWER_ANGLES):
        cx, cz = TOWER_RING*math.cos(angle), TOWER_RING*math.sin(angle)
        by_gate = angle == GATE_TOWER
        base = TOWER_BASE
        top = 230.4+(1.2 if k%2 else 0)
        rise = (6.3,8.2,5.86,9.8,7.2,7.57,6.8)[k]
        cap = ('roof','roof_warm','roof','verdigris','roof','roof_warm','roof')[k]
        r = TOWER_RADIUS
        def course(y,z,lo,hi,mat='stone',tone=1):
            b.tube((cx,y,cz),(cx,z,cz),lo,hi,mat,24,tone)
        course(base,base+3.7,r+.65,r+.04,'stone',.9)
        course(base+3.7,top,r+.03,r-.16)
        from circles import WALL_H
        for y in (COURT_Y+WALL_H[6]-.08,COURT_Y+WALL_H[6]+.62):
            course(y,y+.3,r+.065,r+.065,'stone',.68 if y>=220 else .92)
            course(y+.3,y+.46,r+.15,r+.12,'trim')
        # The high paired lights look into the court as well as out.
        for y in (218.,225.6):
            offsets = [i*TAU/12 for i in range(12)] if y>220 else (2.,2.51,TAU-2.51,TAU-2.)
            for offset in offsets:
                a = angle+offset
                yaw = PI/2-a
                width = .85 if y>220 else .54
                def point(d,h):
                    return (cx+d*math.cos(a),h,cz+d*math.sin(a))
                # Leaded glazing follows the arc of the stone surround.
                def pane(x,h):
                    return kit.transform((x,h,0),point(4.683,y),yaw)
                half=width/2
                glass=[pane(-half,-1.1),pane(half,-1.1)]+[
                    pane(half*math.cos(j*PI/12),1.1+half*math.sin(j*PI/12)) for j in range(13)]
                b.glazing(glass,(k+round(12*offset/TAU))%5==1,.849)
                b.box(pane(0,.035),(.072,2.39,.093),'metal',yaw)
                b.arch(point(4.69,y+1.1),width,0,.165,.28,yaw,'trim',7)
                b.box(point(4.7,y-1.16),(width+.47,.19,.39),'trim',yaw)
                if y>220:
                    for dx in (-1,1):
                        b.box(kit.transform((dx*(width+.19)/2,0,0),point(4.68,y),yaw),
                              (.19,2.15,.26),'trim',yaw)
        for j in range(24):
            a = j*TAU/24
            b.box((cx+4.63*math.cos(a),top-.8,cz+4.63*math.sin(a)),(.51,1.08,.86),'trim',PI/2-a)
        course(top-1.21,top-.34,4.42,5.18)
        course(top-.34,top-.12,5.31,5.32,'trim')
        course(top-.12,top+.99,5.12,5.12)
        course(top+.99,top+1.26,5.21,5.22,'trim')
        for j in range(16):
            a=(j+.5)*TAU/16
            b.box((cx+4.76*math.cos(a),top+1.75,cz+4.76*math.sin(a)),(.92,1.13,.77),'stone',PI/2-a)
        # All fourteen side thresholds sit on the actual curtain walk.
        # The Court entrance and its two neighbours have different depths
        # because the lower courses of the tower are battered.
        from tracery import leaf
        from circles import WALL_WALK
        walk = COURT_Y + WALL_H[6] + WALL_WALK
        for a,y,w,t,d in [(angle+PI,base+.25,1.75,2.51,5.27)]+[
                (angle+s*1.12,walk,1.17,1.96,4.72) for s in (-1,1)]:
            yaw=PI/2-a
            foot=(cx+d*math.cos(a),y,cz+d*math.sin(a))
            def at(x,y,z):
                return kit.transform((x,y,z),foot,yaw)
            b.box(at(0,t*.5,-.39),(w+.3,t,.84),'stone',yaw)
            b.tube(at(0,t,-.777),at(0,t,.029),w*.529,w*.503,'stone',16)
            leaf(b,kit.transform,at(0,.058,.083),yaw,t-.058,w/2,0,fan=False,shade=.844)
            b.arch(at(0,0,.034),w,t,.235,1.083,yaw,'trim',14)
            b.arch(at(0,0,.447),w+.47,t,.089,.197,yaw,'stone',14)
            for s in (-1,1):
                u=s*(w+.23)*.5
                b.box(at(u,t*.5,.021),(.23,t,1.105),'trim',yaw)
                b.box(at(u,t,0),(.36,.16,1.22),'trim',yaw)
                b.box(at(u,.281,.493),(.311,.561,.243),'stone',yaw)
                b.box(at(u,.568,.493),(.345,.119,.272),'trim',yaw)
                b.tube(at(u,.629,.551),at(u,t-.093,.551),.103,.085,'trim',7)
            b.box(at(0,.029,.16),(w+.6,.058,1.3),'stone',yaw)
            if y>base+1:
                # The ledge sits level with the central path on the wall.
                # Cap its forward edge above the tapered tower masonry.
                b.box(at(0,.031,.641),(w+.639,.061,.362),'trim',yaw)
        # Recessed lantern with a flared eave above the walk.
        start=top+1.25
        course(start,start+rise*.29,3.78,3.61)
        course(start+rise*.28,start+rise*.34,4.08,3.86,'trim')
        course(start+rise*.34,start+rise*.48,4.12,2.76,cap)
        course(start+rise*.48,start+rise,2.76,.01,cap)
        course(start+rise-.2,start+rise+1.03,.16,.05,'silver')
        sites.append({'angle':angle,'position':[round(cx,3),base,round(cz,3)],
                      'radius':r,'top':round(start+rise,2),'besideGate':by_gate,'cap':cap})
    return b, sites


def gate_sill(b):
    """A flush threshold between the end of the slope and the polygonal
    marble court. Meet each individual edge of the paving fan: a straight
    cut at X=81.8 would leave a slit along both sides of the passage."""
    def lip(i):
        angle=TAU*i/COURT_EDGES
        return COURT_RADIUS*math.cos(angle),COURT_RADIUS*math.sin(angle)
    a=lip(0)
    for i in range(1,COURT_EDGES//4):
        c=lip(i)
        if c[1]>HALF:
            c=a[0]+(c[0]-a[0])*(HALF-a[1])/(c[1]-a[1]),HALF
        for sign in (-1,1):
            p,q=[(x,COURT_Y+.25,z*sign) for x,z in (a,c)]
            u,v=[(GATE_END[0],COURT_Y,z*sign) for _,z in (a,c)]
            facing(b,[p,u,v,q],'paving',(83,COURT_Y+9,0))
        if c[1]==HALF:break
        a=c


def prow_walk():
    """From the inlaid ring by the fountain, through the postern and
    along the south of the cutting to the raised central strip. The
    watch, paving borders and visitor's plan all use this centreline."""
    def bend(a,b,c):
        for i in range(1,9):
            t=i/8
            yield tuple((1-t)**2*u+2*t*(1-t)*v+t*t*w for u,v,w in zip(a,b,c))

    def court(r):
        return radial(r,POSTERN_ANGLE,COURT_FLOOR)

    def deck(x,z):
        return x,PROW_FLOOR,z

    start=(38.5+19.28*1.063*math.cos(.54),COURT_FLOOR,19.28*.926*math.sin(.54))
    mouth=radial(RADII[6],POSTERN_ANGLE,PROW_FLOOR)
    points=[start,*bend(start,court(68),court(75)),court(COURT_RADIUS),mouth]
    points.extend(bend(mouth,radial(94,POSTERN_ANGLE,PROW_FLOOR),deck(102,18.1)))
    points.extend(bend(points[-1],deck(118,10.5),deck(126,10.5)))
    points.extend(bend(points[-1],deck(132,10.5),deck(136.5,5.25)))
    points.extend(bend(points[-1],deck(141,0),deck(147,0)))
    points.append(deck(PROW_END,0))
    return [(x,y+(.02 if x>HAIRPIN_X+.7 and z<=3 else 0),z) for x,y,z in points]


def prow_postern(kit,b,solid):
    """Dress both mouths of the passage beneath the uninterrupted wall walk."""
    r=RADII[6]
    yaw=PI/2-POSTERN_ANGLE
    def at(u,y,d):
        return kit.transform((u,y,d),(0,COURT_Y,0),yaw)

    # The court is 18 cm above the deck. Carry the flags right through
    # the curved reveal, lapping both floors just beneath their surfaces.
    width=POSTERN_HALF+.24
    sill=[(COURT_RADIUS-.15,.247),(COURT_RADIUS,.25),(r,.07),(r+.1,.066)]
    for batch in (b,solid):
        for (a,y),(c,h) in zip(sill,sill[1:]):
            batch.quad(at(-width,y,a),at(-width,h,c),at(width,h,c),at(width,y,a),'paving')
    for s,wall in ((-1,r-WALL_T),(1,r)):
        radius=wall*POSTERN_HALF/(r-WALL_T)
        out=(s*math.cos(POSTERN_ANGLE),s*math.sin(POSTERN_ANGLE))
        posterns.arch_stones(b,at,radius,POSTERN_SPRING,wall,s,6)
        b.arch(at(0,0,wall+s*.09),2*(radius+.36),POSTERN_SPRING,.116,.409,yaw,'marble',24)
        solid.arch(at(0,0,wall+s*.11),2*radius,POSTERN_SPRING,.47,.42,yaw,'trim',18)
        for side in (-1,1):
            # Engaged shafts, a projecting spring course and a lantern
            # on each side. Leave room for two guards carrying spears.
            u=side*(radius+.235)
            shaft=kit.Batch()
            palatine.shaft(shaft,0,0,.068 if s>0 else .239,POSTERN_SPRING)
            for batch in (b,solid):
                batch.box(at(u,1.56,wall),(.474,3.12,.353),'stone',yaw)
                batch.append(shaft,at(u,0,wall+s*.249),yaw)
                batch.box(at(u,POSTERN_SPRING-.071,wall+s*.148),(.721,.155,.793),'marble',yaw)
                _lantern(batch,at(side*(radius+.938),3.291,wall-s*.072),out,.766)
        # A star distinguishes this small gate from the crowned arch.
        boss=POSTERN_SPRING+radius+.92
        b.tube(at(0,boss,wall-s*.04),at(0,boss,wall+s*.15),.487,.414,'trim',24)
        b.tube(at(0,boss,wall+s*.15),at(0,boss,wall+s*.184),.359,.359,'metal',24)
        _star(b,at(0,boss,wall+s*.199),out,.313,'gold')

    # Match the depth bias of the underlying flags at grazing angles.
    # The raised strip on the axis covers the ends where the paths join.
    path=prow_walk()
    previous=None
    for i,(x,y,z) in enumerate(path[:-1]):
        x0,_,z0=path[max(i-1,0)]
        x1,_,z1=path[i+1]
        a=math.atan2(z1-z0,x1-x0)
        floor=PROW_FLOOR if x>r else y
        row=[(x-d*math.sin(a),floor+.004,z+d*math.cos(a))
             for d in (-1.68,-1.51,1.51,1.68)]
        if previous:
            for j in (0,2):
                b.quad(previous[j],previous[j+1],row[j+1],row[j],'paving',(.31,.408,.454,1.))
        previous=row
    for x,z in ((102,18.1),(126,10.5)):
        for s in (-1,1):
            for batch in (b,solid):
                batch.append(kit.lamp,(x,PROW_FLOOR,z+s*3.1))


def prow_battlement(kit):
    """Battlemented crown of the eastern rock pier: parapets, cornice, deck and tip."""
    b = kit.Batch()
    edge = lambda x: kit.spur_width(x, COURT_Y)
    gate_sill(b)
    # Deck paving inside the parapets, cut by the approach and around the gatehouse.
    xs = sorted(set([82.0, GATE_END[0], GATEHOUSE_X[1], HAIRPIN_X+.7, *PROW_SECTIONS, PROW_END] +
                    [82+4*k for k in range(int((PROW_END-82)/4)+1)]))
    xs = [x for x in xs if x <= PROW_END]
    for xa, xc in zip(xs, xs[1:]):
        ea, ec = edge(xa)-.65, edge(xc)-.65
        mid = (xa+xc)/2
        if GATE_END[0] <= mid <= HAIRPIN_X+.7:
            bands = [(-ea, -ec, -HALF-WALL, -HALF-WALL, 'paving'), (HALF+WALL, HALF+WALL, ea, ec, 'paving')]
        elif mid > HAIRPIN_X+.7:
            bands = [(-ea, -ec, -3.0, -3.0, 'paving'), (-3.0, -3.0, 3.0, 3.0, 'trim'), (3.0, 3.0, ea, ec, 'paving')]
        else:
            bands = [(-ea, -ec, -HALF, -HALF, 'paving'), (HALF, HALF, ea, ec, 'paving')]
        for za, zc, zb, zd, mat in bands:
            y = COURT_Y+(.09 if mat == 'trim' else .07)
            facing(b, [(xa, y, za), (xc, y, zc), (xc, y, zd), (xa, y, zb)], mat, (mid, y+10, 0))
    # Parapet, coping, merlons and a corbelled cornice along both edges.
    def run(points, sign):
        for (xa, za), (xc, zc) in zip(points, points[1:]):
            dx, dz = xc-xa, zc-za
            length = math.hypot(dx, dz)
            yaw = -math.atan2(dz, dx)
            mx, mz = (xa+xc)/2, (za+zc)/2
            nx, nz = -dz/length*sign, dx/length*sign
            if nz*sign < 0:
                nx, nz = -nx, -nz
            b.box((mx, COURT_Y+.62, mz), (length+.04, 1.24, .6), 'stone', yaw)
            b.box((mx, COURT_Y+1.31, mz), (length+.06, .14, .76), 'trim', yaw)
            b.box((mx+nx*.42, COURT_Y-.42, mz+nz*.42), (length+.06, .84, .5), 'trim', yaw)
            steps = max(1, round(length/2.7))
            for k in range(steps):
                f = (k+.5)/steps
                px, pz = xa+dx*f, za+dz*f
                b.box((px, COURT_Y+1.82, pz), (1.25, .89, .6), 'stone', yaw)
                b.box((px, COURT_Y+2.27, pz), (1.31, .105, .66), 'trim', yaw)
                b.box((px, COURT_Y+2.36, pz), (1.345, .085, .71), 'trim', yaw, .87)
                b.box((px+nx*.4, COURT_Y-1.15, pz+nz*.4), (.45, .62, .45), 'trim', yaw)
    xs = [x for x in sorted(set([81.0, *PROW_SECTIONS, PROW_END] + [81+3*k for k in range(int((PROW_END-81)/3)+1)]))
          if x <= PROW_END]
    for sign in (-1, 1):
        run([(x,sign*(edge(x)-.35)) for x in xs],sign)
        run([(PROW_END, sign*(edge(PROW_END)-.35)), (PROW_TIP, sign*1.14)], sign)
    # Lamp standards along a pale processional way to the prow's peak.
    for x in range(150, int(PROW_END)-20, 30):
        for z in (-4.2, 4.2):
            b.append(kit.lamp, (x, COURT_Y+.07, z))
    # The central path runs continuously to the seat under an eastward
    # embrasure. The sill stays below a seated visitor's eye line.
    y = COURT_Y
    for z0,z1,t0,t1,mat in ((-edge(PROW_END)+.65,-3,-1.05,-.8,'paving'),
                            (-3,3,-.8,.8,'trim'), (3,edge(PROW_END)-.65,.8,1.05,'paving')):
        floor = y+(.09 if mat=='trim' else .07)
        b.quad((PROW_END,floor,z0),(PROW_END,floor,z1),(PROW_TIP,floor,t1),(PROW_TIP,floor,t0),mat)
    # Masons shoulder the narrow end of the deck out over the cut stone.
    # The top of the natural arris must remain behind the eastern sill.
    layers=[(-2.75,246.79,4.23,.595),(-1.55,247.04,4.37,.84),
            (-.87,247.32,4.49,1.21),(-.68,247.53,4.58,1.47),
            (-.19,247.56,4.58,1.47),(-.11,247.64,4.68,1.57),(.036,247.64,4.68,1.57)]
    prev=None
    for i,(h,east,w,t) in enumerate(layers):
        contour=[(PROW_END,y+h,-w),(PROW_END,y+h,w),(east,y+h,t),(east,y+h,-t)]
        if prev:
            for j in range(4):
                b.quad(prev[j-1],prev[j],contour[j],contour[j-1],'trim' if i in (3,5,6) else 'stone')
        else:b.face(contour[::-1],'stone')
        prev=contour
    b.face(prev,'trim')
    b.box((PROW_TIP,y+.47,0),(.68,.94,3.033),'stone')
    b.box((PROW_TIP,y+.97,0),(.81,.12,3.14),'trim')
    for sign in (-1,1):
        b.box((PROW_TIP,y+1.51,sign*1.31),(.76,1.19,.441),'stone')
        b.box((PROW_TIP,y+2.14,sign*1.31),(.87,.15,.52),'trim')
        b.box((PROW_TIP,y+1.97,sign*1.31),(.806,.078,.481),'trim')
        b.box((PROW_TIP-.8,y+.29,sign*.67),(.52,.46,.29),'stone')
        for h in (.154,.428):
            b.box((PROW_TIP-.8,y+h,sign*.67),(.608,.098,.372),'trim')
    b.box((PROW_TIP-.8,y+.54,0),(.73,.15,1.93),'trim')
    b.box((PROW_TIP-.8,y+.593,0),(.751,.056,1.958),'trim',shade=.93)
    b.box((PROW_TIP,y+.876,0),(.764,.068,2.81),'trim')
    return b


def feast_hall(kit):
    """Merethrond, the Great Hall of Feasts: buttressed bays, tall lights and a flèche."""
    b = kit.Batch()
    width, length, height = 15.0, 34.0, 14.0
    bays = [-length/2+(k+.5)*length/7 for k in range(7)]
    lights = [(z-.9, z+.9, 4.0, 11.2, 'dark') for z in bays]
    court = [o for o in lights if abs((o[0]+o[1])/2) > 1] + [(-1.5, 1.5, .701, 5.894, 'oak')]
    # Built with its long axis on local z, then turned so the court side faces south.
    kit.facade(b, length, height, (-width/2, 0, 0), -PI/2, court, arched=True)
    kit.facade(b, length, height, (width/2, 0, 0), PI/2, lights, arched=True)
    for sign in (-1, 1):
        kit.facade(b, width, height, (0, 0, sign*length/2), 0 if sign > 0 else PI,
                   [(-1.0, 1.0, 3.0, 9.6, 'dark')], arched=True)
    b.box((0, .35, 0), (width+.5, .7, length+.5), 'trim')
    b.box((0, height-.2, 0), (width+.6, .5, length+.6), 'trim')
    kit.roof(b, width, length, height, 6.6, False, 'roof')
    for sign in (-1, 1):
        z = sign*(length/2+.47)
        wheel(b,0,height+2.4,z-sign*.034,1.98,sign)
        for u in (-1,1):
            b.tube((0,height+6.52,z),(u*7.89,height+.12,z),.183,.183,'trim',5)
        b.box((0, height+6.95, z), (.5, 1.4, .5), 'trim')
    for z in [-length/2+k*length/7 for k in range(8)]:
        for sign in (-1, 1):
            if sign < 0 and abs(z) < 3.9:
                continue  # the porch stands in this bay
            x = sign*(width/2+.75)
            b.box((x, 6.2, z), (1.5, 12.4, 1.2), 'stone')
            b.box((x-sign*.25, 12.9, z), (1.0, 1.4, 1.0), 'stone')
            b.box((x, 12.45, z), (1.62, .22, 1.32), 'trim')
            b.tube((x-sign*.25, height-.4, z), (x-sign*.25, height+2.2, z), .38, 0, 'trim', 6)
    # A slender lantern flèche marks the middle of the ridge.
    base = height+6.6-.7
    b.tube((0, base, 0), (0, base+2.6, 0), 1.0, 1.0, 'dark', 8)
    for k in range(8):
        a = k*TAU/8+TAU/16
        b.tube((1.35*math.cos(a), base, 1.35*math.sin(a)), (1.35*math.cos(a), base+2.6, 1.35*math.sin(a)), .14, .12, 'trim', 5)
    b.tube((0, base+2.6, 0), (0, base+3.0, 0), 1.8, 1.8, 'trim', 8)
    b.tube((0, base+3.0, 0), (0, base+8.4, 0), 1.6, 0, 'roof', 8)
    b.tube((0, base+8.2, 0), (0, base+9.4, 0), .1, .05, 'trim', 6)
    # Gabled porch toward the court.
    porch = kit.Batch()
    arched_wall(porch, kit.transform, (0, 0, 2.3), 0, 7.4, 8.2, 4.6, 3.6, 4.6, 'stone', 0, 12)
    porch.arch((0, 0, 2.45), 3.6, 4.6, .55, .4, 0, 'trim', 12)
    kit.roof(porch,7.4,4.6,8.2,2.7,False,'roof')
    for k in range(3):
        porch.box((0,.33+.15*k,2.209-k*.319),(3.48,.159,.54),'trim')
    porch.box((0,.473,-.739),(3.458,.449,5.047),'paving')
    wheel(porch,0,9.126,2.736,.683)
    palatine.porch(porch)
    palatine.feast(b,kit)
    b.append(porch, (-width/2-2.3, 0, 0), -PI/2)
    palatine.finish(b,.553)
    return b


def kings_house(kit):
    """The King's House: a loggia toward the court, balcony, belvedere tower and hip roof."""
    b = kit.Batch()
    width, depth, height = 24.0, 18.0, 15.0
    xs = (-9.6, -4.8, 0, 4.8, 9.6)
    front = [(-1.4, 1.4, .702, 5.62, 'oak')] + [(x-.8, x+.8, 1.5, 4.6, 'dark') for x in xs if x]
    front += [(x-.85, x+.85, 7.2 if x == 0 else 7.8, 11.2, 'oak' if x == 0 else 'dark') for x in xs]
    front += [(x-.55, x+.55, 12.2, 14.0, 'dark') for x in xs]
    kit.facade(b, width, height, (0, 0, depth/2), 0, front, arched=True)
    for w,pos,yaw in [(width,(0,0,-depth/2),PI), (depth,(-width/2,0,0),-PI/2),
                     (depth,(width/2,0,0),PI/2)]:
        lights=[]
        for x in [-w*.36,-w*.12,w*.12,w*.36]:
            if yaw==PI and x<-.35*w:x+=1.029
            if yaw==PI/2 and x>.35*w:continue
            for y,ht in [(1.8,3.8),(7.68,3.43),(12.48,1.52)]:
                lights.append((x-.92,x+.92,y,y+ht,'glow' if y>7 and x<0 else 'dark'))
            b.box(kit.transform((x,15.1,.2),pos,yaw),(1.54,.56,.64),'trim',yaw)
        kit.facade(b,w,height,pos,yaw,lights,arched=True)
    for sign in (-1,1):
        for end in (-1,1):
            b.box((sign*11.82,7.44,end*8.83),(.97,14.88,.97),'trim')
        for x in (sign*7.2,sign*2.4):
            b.box((x,5.86,13.16),(.72,.49,.42),'trim')
        b.append(kit.lamp,(sign*2.35,.27,13.63))
    for k in range(3):
        b.box((0,.337+.164*k,13.83-k*.39),(6.16-k*.3,.17,.48),'trim')
    # A carved parapet over the entrance arcade. The slender rods stand
    # on the lip of the balcony between six heavier masonry piers.
    b.box((0,7.29,12.91),(24.18,.22,.67),'trim')
    for i in range(6):
        x=(i-2.5)*4.7
        b.box((x,7.86,12.91),(.49,1.3,.48),'stone')
        b.box((x,8.53,12.91),(.61,.16,.61),'trim')
        b.tube((x,8.59,12.91),(x,8.96,12.91),.23,.067,'trim',8)
        b.box((x,6.79,13.43),(.66,.42,.56),'trim')
        if i==5:continue
        for j in range(1,8):
            u=x+4.7*j/8
            b.tube((u,7.36,12.91),(u,8.16,12.91),.094,.071,'trim',6)
            b.box((u,7.51,12.91),(.224,.16,.224),'trim')
    b.box((0,8.25,12.91),(24.1,.21,.46),'trim')
    b.box((0,14.33,0),(24.68,.22,18.64),'trim')
    b.box((0, .3, 0), (width+.5, .6, depth+.5), 'trim')
    for y in (6.7, 11.7):
        b.box((0, y, 0), (width+.3, .3, depth+.3), 'trim')
    b.box((0, height-.15, 0), (width+.8, .5, depth+.8), 'trim')
    kit.roof(b, width, depth, height, 5.2, True, 'roof')
    for x in (-6.5, 6.5):
        b.box((x, height+4.2, -2.5), (1.2, 3.4, 1.2), 'stone')
        b.box((x, height+6.0, -2.5), (1.5, .3, 1.5), 'trim')
    # Five-bay loggia carrying a balustraded balcony.
    for x in xs:
        arched_wall(b, kit.transform, (x, 0, depth/2+4.1), 0, 4.8, 6.9, 1.0, 3.6, 3.9, 'stone', 0, 12)
        b.arch((x, 0, depth/2+4.2), 3.6, 3.9, .4, .3, 0, 'trim', 12)
    palatine.loggia(b,kit)
    b.box((0, 7.05, depth/2+2.05), (width, .3, 4.1), 'paving')
    b.box((0, .46, depth/2+2.05), (width, .47, 4.1), 'paving')
    for sign in (-1, 1):
        kit.rail(b, (sign*(width/2-.2), 7.2, depth/2+.2), (sign*(width/2-.2), 7.2, depth/2+3.9), 1.05)
    # Belvedere tower at the rear corner, open at the top under a dome.
    tx, tz, side, rise = width/2+.2, -depth/2+2.8, 6.0, 21.0
    b.box((tx, rise/2, tz), (side, rise, side), 'stone')
    for y in (6.7, 11.7, 16.5):
        b.box((tx, y, tz), (side+.3, .3, side+.3), 'trim')
    from masonry import round_light
    pane=kit.Batch()
    for y in (8.6,13.6,18.51):
        round_light(pane,0,y-1.082,.061,1.,2.255)
    for a in (-PI/2,0.,PI/2,PI):
        b.append(pane,kit.transform((0,0,side/2),(tx,0,tz),a),a)
    for dx in (-1, 1):
        for dz in (-1, 1):
            b.box((tx+dx*(side/2-.5), rise+2.0, tz+dz*(side/2-.5)), (1.0, 4.0, 1.0), 'stone')
    for dx, dz, yaw in [(side/2-.5, 0, PI/2), (-side/2+.5, 0, PI/2), (0, side/2-.5, 0), (0, -side/2+.5, 0)]:
        b.arch((tx+dx, rise, tz+dz), side-2.0, 2.0, .45, .9, yaw, 'trim', 10)
    b.box((tx, rise+4.25, tz), (side+.6, .5, side+.6), 'trim')
    for j in range(6):
        aa, cc = j*PI/12, (j+1)*PI/12
        b.tube((tx, rise+4.5+2.9*math.sin(aa), tz), (tx, rise+4.5+2.9*math.sin(cc), tz),
               2.9*math.cos(aa), 2.9*math.cos(cc), 'stone', 12)
    b.tube((tx, rise+7.3, tz), (tx, rise+8.8, tz), .16, .06, 'trim', 6)
    palatine.roofline(b,kit)
    palatine.finish(b,.729)
    return b


def guard_quarters(kit):
    """Quarters of the Guards of the Citadel: two storeys, flat battlemented roof, turret."""
    b = kit.Batch()
    width, depth, height = 24.0, 9.0, 9.6
    doors = [(x-1.0, x+1.0, .606, 4.35, 'oak') for x in (-8, 0, 8)]
    lower = [(x-.55, x+.55, 1.4, 3.3, 'dark') for x in (-10.5, -5.5, -2.6, 2.6, 5.5, 10.5)]
    upper = [(x-.6, x+.6, 5.6, 8.0, 'glow' if x == 3 else 'dark') for x in (-9, -6, -3, 0, 3, 6, 9)]
    kit.facade(b, width, height, (0, 0, depth/2), 0, doors+lower+upper, arched=True)
    kit.facade(b, width, height, (0, 0, -depth/2), PI, [(x-.3, x+.3, 6.0, 8.0, 'dark') for x in (-9, -3, 3, 9)], arched=True)
    for sign in (-1, 1):
        kit.facade(b, depth, height, (sign*width/2, 0, 0), sign*PI/2, True, arched=True)
    b.box((0, .3, 0), (width+.5, .6, depth+.5), 'trim')
    b.box((0, 4.8, 0), (width+.3, .3, depth+.3), 'trim')
    b.box((0, height+.05, 0), (width, .2, depth), 'paving')
    for z, size in [(depth/2-.25, (width, 1.2, .5)), (-depth/2+.25, (width, 1.2, .5))]:
        b.box((0, height+.6, z), size, 'stone')
    for x in (-width/2+.25, width/2-.25):
        b.box((x, height+.6, 0), (.5, 1.2, depth), 'stone')
    for k in range(9):
        for z in (depth/2-.25, -depth/2+.25):
            b.box((-width/2+1.4+k*2.65, height+1.65, z), (1.2, .9, .5), 'stone')
    for x in (-8, 0, 8):
        b.box((x,.344,depth/2+.212),(2.88,.195,.681),'trim')
        b.box((x,.513,depth/2+.128),(2.614,.173,.444),'trim')
    tx = width/2-2.6
    b.box((tx, height+3.0, -.2), (4.4, 6.0, 4.4), 'stone')
    b.box((tx, height+6.1, -.2), (5.0, .3, 5.0), 'trim')
    for dx in (-1.6, 0, 1.6):
        for dz in (-1.6, 1.6):
            b.box((tx+dx, height+6.75, -.2+dz), (.9, 1.0, .9), 'stone')
    b.box((tx, height+4.0, 2.02), (.4, 1.8, .12), 'dark')
    return b


def armoury(kit):
    """The armoury: a gable-fronted store with a great bound door and high slit lights."""
    b = kit.Batch()
    width, depth, height = 10.0, 18.0, 10.0
    kit.facade(b, width, height, (0, 0, depth/2), 0, [(-2.2, 2.2, .705, 6.7, 'oak'), (-.4, .4, 7.39, 9.2, 'dark')], arched=True)
    kit.facade(b, width, height, (0, 0, -depth/2), PI, [])
    for sign in (-1, 1):
        kit.facade(b, depth, height, (sign*width/2, 0, 0), sign*PI/2,
                   [(z-.25, z+.25, 6.2, 8.8, 'dark') for z in (-6.75, -2.25, 2.25, 6.75)], arched=True)
        for z in (-9, -4.5, 0, 4.5, 9):
            b.box((sign*(width/2+.55), 4.0, z), (1.1, 8.0, 1.0), 'stone')
            b.box((sign*(width/2+.3), 8.5, z), (.6, 1.0, .8), 'stone')
    b.box((0, .35, 0), (width+.5, .7, depth+.5), 'trim')
    b.box((0, height-.15, 0), (width+.6, .4, depth+.6), 'trim')
    kit.roof(b, width, depth, height, 5.0, False, 'roof')
    for k in range(2):
        b.box((0,.336+.158*k,depth/2+.371-k*.219),(5.22-.24*k,.173,.481),'trim')
    for side in (-1,1):
        z=side*(depth/2+.438)
        wheel(b,0,height+2.0,z,1.04,side)
        for s in (-1,1):
            b.tube((s*(width/2+.408),height+.1,z),(0,height+5.05,z),.147,.157,'trim',6)
    return b


def vault_stairs(kit):
    """Domed stair-house at the head of a stair into the Citadel's rock-cut vaults."""
    b = kit.Batch()
    b.box((0, 2.75, -.2), (6.6, 5.5, 6.6), 'stone')
    arched_wall(b, kit.transform, (0, 0, 3.4), 0, 7.4, 6.0, .9, 2.6, 2.5, 'stone', 0, 12)
    from tracery import leaf
    leaf(b,kit.transform,(0,.33,3.41),0,2.17,1.3,.282,fan=False)
    b.arch((0, 0, 3.5), 2.6, 2.5, .38, .3, 0, 'trim', 12)
    b.box((0, .209, 3.59), (3.2, .242, 1.01), 'trim')
    b.box((0, 6.05, -.2), (7.2, .3, 7.2), 'trim')
    b.tube((0, 6.2, -.2), (0, 7.0, -.2), 2.9, 2.9, 'trim', 12)
    for j in range(6):
        aa, cc = j*PI/12, (j+1)*PI/12
        b.tube((0, 7.0+2.8*math.sin(aa), -.2), (0, 7.0+2.8*math.sin(cc), -.2), 2.8*math.cos(aa), 2.8*math.cos(cc), 'stone', 12)
    b.tube((0, 9.7, -.2), (0, 10.9, -.2), .14, .06, 'trim', 6)
    for x in (-2.6, 2.6):
        b.append(kit.lamp, (x, 0, 4.1))
    return b


def _inward(angle, radius):
    x, z = radius*math.cos(angle), radius*math.sin(angle)
    return (x, z), yaw_facing(-math.cos(angle), -math.sin(angle))


def citadel_works(kit, path, h=COURT_Y):
    """Every new Citadel structure, as one landmark batch; also returns the tower sites."""
    b = kit.Batch()
    b.append(approach_tunnel(kit, path))
    b.append(portal_frontispiece(kit, path))
    upper_way.cheek(kit,b)
    place(b,'gate',gatehouse(kit))
    towers, sites = citadel_towers(kit)
    b.append(towers)
    # The upper paving now continues over both openings in the flank.
    b.append(prow_battlement(kit))
    from palace import precinct, FEAST, HOUSE, service_halls
    service_halls(b,kit,h)
    place(b,'feast',feast_hall(kit), (FEAST[0],h,FEAST[1]), PI/2)
    place(b,'residence',kings_house(kit), (HOUSE[0],h,HOUSE[1]), PI/2)
    (x, z), yaw = _inward(-.548, 71.38)
    place(b,'guard',guard_quarters(kit), (x, h, z), yaw)
    (x, z), yaw = _inward(-.98, 67.6)
    place(b,'armoury',armoury(kit), (x, h, z), yaw)
    for x, z in [(-34.0, 34.0), (-49.0, -44.0)]:
        place(b,'vault',vault_stairs(kit), (x, h, z), yaw_facing(36-x, -z))
    return b, {'towers': sites, 'royalPrecinct': precinct(), 'portalDirection': [-math.cos(path.heading),round(-math.sin(path.heading),8)],
               'recessX': [upper_way.WEST,upper_way.EAST]}
