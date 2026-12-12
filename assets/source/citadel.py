"""The seventh level: approach, Seventh Gate, wall towers, prow battlement and halls.

ROTK V.1: "The entrance to the Citadel also looked eastward, but was delved in the
heart of the rock; thence a long lamp-lit slope ran up to the seventh gate."
This module reconstructs that sentence. The sixth-circle ramp ends at a carved
portal in the prow's south flank. A lamp-lit vault runs east beneath the
battlement, doubles back at a hairpin, and opens into a walled cutting on the
prow's axis that climbs west to the east-facing Seventh Gate. The route inside
the rock, the gatehouse, the seven wall towers and the supporting halls are
reconstruction; the book gives their existence, not their form.

Builders receive a small kit of city helpers (Batch, transform, facade, roof,
rail, spur_width, lamp), as in architecture.py, so the module stays independent
of the exporter. World metres: +X east, +Y up, -Z north.
"""
import math

PI = math.pi
TAU = PI*2
COURT_Y = 213.36          # High Court, 700 ft above the Great Gate
SIXTH_Y = 177.8           # sixth-circle street level
PORTAL_T = .715           # ramp-6 parameter at the portal face
PORTAL_FLOOR = 200.0      # floor of the Citadel entrance
MOUTH_FLOOR = 205.0       # floor where the covered tunnel opens into the cutting
HALF = 5.2                # clear half-width of tunnel, cutting and gate passage
WALL = .8                 # cutting wall thickness; the deck is cut at HALF+WALL
WALL_RISE = 3.6           # tunnel wall height below the vault's springing
VAULT_TOP = COURT_Y-.9    # highest tunnel crown, beneath the battlement deck
FRONT_DEPTH = 5.4         # depth of the carved portal frontispiece
EAST_LEG_Z = 18.0
TURN_RADIUS = 11.0
HAIRPIN_X = 132.0
HAIRPIN_RADIUS = 9.0
GATE_END = (84.0, COURT_Y, 0.0)   # the former ramp end, now on the gate axis
GATEHOUSE_X = (82.0, 99.0)
GATEHOUSE_HALF = 14.5
GATE_SPRING = 218.6
# Spread round the closed wall (revision 3019.17), one behind the Tower Hall.
TOWER_ANGLES = (-2.28, -1.42, -.62, .62, 1.42, 2.28, PI)
TOWER_RING = 87.4
TOWER_RADIUS = 4.6
TOWER_BASE = 177.5        # the sixth-circle terrace at the citadel wall foot
# Revision 3019.14 ends the prow at the second wall (circles.SPUR_SECTIONS ends at X=247).
PROW_END = 241.0          # where the side parapets turn to the pointed tip
PROW_TIP = 245.6
PROW_SECTIONS = (145, 200, 232)


class ApproachPath:
    """Centreline from the portal face to the court, parametrised by arc length."""

    def __init__(self, start, heading):
        x0, z0 = start
        s0, c0 = math.sin(heading), math.cos(heading)
        r1, r2 = TURN_RADIUS, HAIRPIN_RADIUS
        corner_z = EAST_LEG_Z+r1*(1-c0)
        run = (corner_z-z0)/s0
        ax, az = x0+run*c0, z0+run*s0
        cx, cz = ax-r1*s0, az+r1*c0
        if run <= 0 or cx >= HAIRPIN_X or abs(EAST_LEG_Z-2*r2-GATE_END[2]) > 1e-9:
            raise ValueError('The seventh approach does not fit inside the prow')
        self.segments = [
            ('line', run, (x0, z0), heading),
            ('arc', -r1*heading, (cx, cz), r1, heading, 1),
            ('line', HAIRPIN_X-cx, (cx, EAST_LEG_Z), 0.0),
            ('arc', PI*r2, (HAIRPIN_X, EAST_LEG_Z-r2), r2, 0.0, -1),
            ('line', HAIRPIN_X-GATE_END[0], (HAIRPIN_X, EAST_LEG_Z-2*r2), PI),
        ]
        self.length = sum(segment[1] for segment in self.segments)
        self.covered = sum(segment[1] for segment in self.segments[:4])
        self.start = (x0, z0)
        self.heading = heading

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
    b.box((cx, y-.62, cz), (.5, .7, .5), 'metal', yaw)
    b.box((cx, y-.62, cz), (.56, .5, .3), 'flame', yaw)
    b.box((cx, y-.62, cz), (.3, .5, .56), 'flame', yaw)
    b.tube((cx, y-.27, cz), (cx, y+.02, cz), .36, .05, 'metal', 6)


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
    """Carved entrance on the prow's south flank, crowned by a battlemented balcony."""
    b = kit.Batch()
    T = kit.transform
    x0, z0 = path.start
    fx, fz = math.cos(path.heading), math.sin(path.heading)
    yaw = yaw_facing(-fx, -fz)
    origin = (x0, SIXTH_Y, z0)
    P = lambda x, y, z: T((x, y-SIXTH_Y, z), origin, yaw)
    width, top = 18.0, COURT_Y+.02
    spring = path.spring(FRONT_DEPTH)
    arched_wall(b, T, origin, yaw, width, top-SIXTH_Y, FRONT_DEPTH, 2*HALF, spring-SIXTH_Y,
                'stone', PORTAL_FLOOR-SIXTH_Y, 16)
    facing(b, [P(-width/2+.02, top+.01, -.02), P(width/2-.02, top+.01, -.02),
               P(width/2-.02, top+.01, -FRONT_DEPTH+.02), P(-width/2+.02, top+.01, -FRONT_DEPTH+.02)],
           'paving', P(0, top+10, -2))
    # Pilasters, impost and plinth bands, a dentilled cornice.
    for x in (-7.7, 7.7):
        b.box(P(x, (SIXTH_Y+1.2+COURT_Y-1.4)/2, .22), (1.5, COURT_Y-1.4-SIXTH_Y-1.2, .44), 'trim', yaw)
    b.box(P(0, SIXTH_Y+.6, .3), (width+.6, 1.2, .6), 'trim', yaw)
    b.box(P(0, PORTAL_FLOOR-.35, .36), (width+.3, .7, .72), 'trim', yaw)
    for x in (-6.5, 6.5):
        b.box(P(x, spring-.25, .3), (2.6, .5, .6), 'trim', yaw)
    b.box(P(0, COURT_Y-.95, .48), (width+.8, .9, .96), 'trim', yaw)
    for k in range(13):
        b.box(P(-8.4+k*1.4, COURT_Y-1.7, .3), (.5, .6, .6), 'trim', yaw)
    # Rusticated courses on the lower piers.
    for y in (183.0, 188.4, 193.8):
        for x in (-4.6, 4.6):
            b.box(P(x, y, .08), (5.6, .22, .16), 'trim', yaw)
    # Two orders of voussoirs, a keystone and seven stars over the arch.
    b.arch(P(0, SIXTH_Y, .3), 2*HALF, spring-SIXTH_Y, 1.05, .72, yaw, 'trim', 18)
    b.arch(P(0, SIXTH_Y, .5), 2*HALF+2.1, spring-SIXTH_Y, .32, .4, yaw, 'trim', 18)
    b.box(P(0, spring+HALF+.75, .55), (1.1, 1.5, .9), 'trim', yaw)
    # Just outside the outer archivolt (radius 6.57), clear of pilasters and cornice.
    for k in range(7):
        a = math.radians(20+140*k/6)
        _star(b, P(math.cos(a)*7.0, spring+math.sin(a)*7.0, .05), (-fx, -fz), .3)
    # Lanterns on the pilasters: the entrance is lamp-lit.
    for x in (-7.7, 7.7):
        _lantern(b, P(x, PORTAL_FLOOR+4.6, .44), (-fx, -fz), .8)
    # Battlemented balcony above the entrance, open to the deck behind.
    for cx, cz, sx, sz in [(0, -.3, width, .6), (-width/2+.3, -2.1, .6, 3.0), (width/2-.3, -2.1, .6, 3.0)]:
        b.box(P(cx, top+.6, cz), (sx, 1.2, sz), 'stone', yaw)
        b.box(P(cx, top+1.28, cz), (sx+.16, .16, sz+.16), 'trim', yaw)
    for k in range(7):
        b.box(P(-7.8+k*2.6, top+1.84, -.3), (1.3, 1.0, .6), 'stone', yaw)
    return b


def crowned_head(b, x):
    """A carved head projects from the eastern keystone (V.1)."""
    y = GATE_SPRING+HALF+.12
    # Rings give the chin, cheekbones, brow and diadem a continuous profile.
    rings = []
    for h,rx,rz in ((0,.17,.13),(.23,.36,.33),(.7,.44,.47),
                    (1.11,.48,.51),(1.4,.4,.45),(1.58,.22,.33)):
        rings.append([(x+rx*math.cos(j*TAU/16),y+h,rz*math.sin(j*TAU/16)) for j in range(16)])
    for lo,hi in zip(rings,rings[1:]):
        for j in range(16):
            b.quad(lo[j-1],hi[j-1],hi[j],lo[j],'trim')
    b.face(rings[0],'trim')
    b.face(rings[-1][::-1],'trim')
    for s in (-1,1):
        b.tube((x+.46,y+.95,s*.05),(x+.34,y+1.01,s*.38),.079,.054,'trim',7)
        b.tube((x+.435,y+.84,s*.095),(x+.394,y+.86,s*.255),.028,.018,'stone',6,.48)
        b.tube((x+.384,y+.44,s*.015),(x+.37,y+.42,s*.14),.036,.025,'stone',6,.62)
        for k in range(3):
            b.tube((x+.12-k*.06,y+1.29,s*.45),(x+.15-k*.03,y+.19,s*(.42+.075*k)),.1,.07,'stone',6)
    b.tube((x+.43,y+.97,0),(x+.545,y+.61,0),.053,.102,'trim',6)
    b.tube((x,y+1.19,0),(x,y+1.39,0),.55,.59,'trim',16)
    for k in range(-3,4):
        a=k*PI/6
        xx,z=x+.51*math.cos(a),.51*math.sin(a)
        b.tube((xx,y+1.36,z),(xx+.03,y+1.65+.21*math.cos(3*a),z),.118,.017,'trim',5)


def gatehouse(kit):
    """The Seventh Gate: twin machicolated towers and an arched bridge over the passage."""
    b = kit.Batch()
    T = kit.transform
    xw, xe = GATEHOUSE_X
    cx = (xw+xe)/2
    top = 230.5
    for sign in (-1, 1):
        zc = sign*(HALF+GATEHOUSE_HALF)/2
        depth = GATEHOUSE_HALF-HALF
        b.box((cx, (209.5+top)/2, zc), (xe-xw, top-209.5, depth), 'stone')
        b.box((cx+.15, COURT_Y+.35, zc+sign*.15), (xe-xw+.3, .7, depth+.3), 'trim')
        for y in (221.76, 226.2):
            b.box((cx+.1, y, zc+sign*.1), (xe-xw+.2, .42, depth+.2), 'trim')
        # Arrow loops on the east and outer faces.
        for y in (218.4, 224.2):
            b.box((xe+.02, y, sign*13.3), (.12, 2.1, .38), 'dark')
            for x in (86.5, 94.5):
                b.box((x, y, sign*(GATEHOUSE_HALF+.02)), (.38, 2.1, .12), 'dark')
        # Machicolation: corbels under an overhanging battlemented parapet.
        for k in range(6):
            b.box((xe+.35, top-.55, sign*(HALF+.9+k*1.6)), (.7, .7, .5), 'trim')
        for k in range(11):
            b.box((xw+.9+k*1.6, top-.55, sign*(GATEHOUSE_HALF+.35)), (.5, .7, .7), 'trim')
        b.box((cx+.2, top+.7, zc+sign*.2), (xe-xw+1.0, 1.4, depth+.8), 'stone')
        b.box((cx+.2, top+1.48, zc+sign*.2), (xe-xw+1.2, .16, depth+1.0), 'trim')
        for k in range(6):
            b.box((xe+.45, top+2.1, sign*(HALF+.9+k*1.6)), (.6, 1.1, 1.1), 'stone')
        for k in range(10):
            b.box((xw+1.2+k*1.65, top+2.1, sign*(GATEHOUSE_HALF+.55)), (1.1, 1.1, .6), 'stone')
        # Dark banners and lanterns flank the gate.
        z0, z1 = sign*8.1, sign*11.6
        # Hang the fabric beyond the projecting string course. The seven
        # stars pick out the Guard's livery, distinct from the white standard.
        rod = xe+.52
        for z in (z0,z1):
            b.tube((xe,225.55,z),(rod,225.55,z),.086,.072,'metal',6)
        b.tube((rod,225.55,z0-sign*.3),(rod,225.55,z1+sign*.3),.07,.07,'metal',6)
        def drape(t,v):
            x = rod+.065*math.sin(5*TAU*t)*(.32+.68*v)+.07*v
            return (x,225.55-v*(7.58+1.35*(1-abs(2*t-1))),z0+(z1-z0)*t)
        for j in range(40):
            for lo,hi in ((0,.97),(.97,.982),(.982,1)):
                b.quad(drape(j/40,lo),drape((j+1)/40,lo),drape((j+1)/40,hi),
                       drape(j/40,hi),'silver' if lo==.97 or j in (1,38) else 'banner')
        for k in range(7):
            a=PI*(.03+.94*k/6)
            _star(b,(rod+.12,222.92+math.sin(a)*1.25,sign*9.85+1.19*math.cos(a)),(1,0),.19,'silver')
        _white_tree(b,(rod+.18,219.45,sign*9.85),(1,0),2.21)
        _lantern(b, (xe, 216.2, sign*6.25), (1, 0), .8)
        _lantern(b, (xw, 216.4, sign*6.25), (-1, 0), .8)
    # Bridge over the passage, with the gate arch, archivolts and keystone.
    bridge_top = 228.8
    arched_wall(b, T, (xe, COURT_Y, 0), PI/2, 2*HALF, bridge_top-COURT_Y, xe-xw, 2*HALF,
                GATE_SPRING-COURT_Y, 'stone', 0, 18)
    for x, yaw, out in [(xe+.3, PI/2, 1), (xw-.3, PI/2, -1)]:
        b.arch((x, COURT_Y, 0), 2*HALF, GATE_SPRING-COURT_Y, 1.1, .6, yaw, 'trim', 18)
        b.box((x+out*.15, GATE_SPRING+HALF+.85, 0), (.9, 1.6, 1.2), 'trim')
    # Rooted half-columns at the springing, with deep bases and capitals.
    for sign in (-1,1):
        for offset in (.48, 1.27):
            z = sign*(HALF+offset)
            for lo,hi,base,cap in ((212.7,213.72,.56,.52),(213.72,214.02,.52,.36),
                                    (214.02,218.15,.36,.31),(218.15,GATE_SPRING,.34,.51)):
                b.tube((xe+.28,lo,z),(xe+.28,hi,z),base,cap,'trim',12)
    crowned_head(b,xe+.92)
    for k in range(7):
        a = PI*(.12+.76*k/6)
        _star(b, (xe+.1, 225.9+math.sin(a)*2.05, math.cos(a)*2.6), (1, 0), .34)
    b.box((cx, bridge_top+.6, 0), (xe-xw+.2, 1.2, 2*HALF), 'stone')
    b.box((cx, bridge_top+1.28, 0), (xe-xw+.4, .16, 2*HALF+.2), 'trim')
    for z in (-3.6, -1.2, 1.2, 3.6):
        for x in (xe-.3, xw+.3):
            b.box((x, bridge_top+1.85, z), (.6, 1.0, 1.2), 'stone')
    # Open bronze-bound leaves folded back against the passage walls.
    for sign in (-1, 1):
        z = sign*(HALF-.32)
        b.box((86.9, 215.6, z), (5.2, 5.6, .5), 'wood')
        for y in (213.7, 215.6, 217.5):
            b.box((86.9, y, z-sign*.27), (5.0, .2, .08), 'gold')
        for x in (84.9, 86.9, 88.9):
            b.box((x, 215.6, z-sign*.28), (.16, 5.4, .1), 'metal')
    return b


def citadel_towers(kit):
    """Seven round towers ring the citadel wall, rising from the sixth-circle terrace."""
    b = kit.Batch()
    sites = []
    for k, angle in enumerate(TOWER_ANGLES):
        cx, cz = TOWER_RING*math.cos(angle), TOWER_RING*math.sin(angle)
        top = 229.8+(1.2 if k % 2 else 0)
        rise = 9.5+(1.6 if k % 3 == 1 else 0)
        r = TOWER_RADIUS
        b.tube((cx, TOWER_BASE, cz), (cx, TOWER_BASE+4.5, cz), r+.7, r+.1, 'stone', 16)
        b.tube((cx, TOWER_BASE+4.5, cz), (cx, top, cz), r+.1, r-.1, 'stone', 16)
        for y in (195.6, COURT_Y-.2, 221.95):
            b.tube((cx, y, cz), (cx, y+.45, cz), r+.22, r+.22, 'trim', 16)
        # Arched loops on the outward half; the court side stays plain.
        for y in (188.0, 202.5, 216.0, 225.3):
            for offset in (-.8, 0, .8):
                a = angle+offset
                wx, wz = cx+(r+.04)*math.cos(a), cz+(r+.04)*math.sin(a)
                b.box((wx, y, wz), (.5, 2.3, .22), 'dark', PI/2-a)
                b.box((wx+.1*math.cos(a), y+1.3, wz+.1*math.sin(a)), (.85, .26, .3), 'trim', PI/2-a)
        for j in range(20):
            a = j*TAU/20
            b.box((cx+(r+.35)*math.cos(a), top-.9, cz+(r+.35)*math.sin(a)), (.55, .8, .8), 'trim', PI/2-a)
        b.tube((cx, top-.45, cz), (cx, top+1.2, cz), r+.65, r+.65, 'stone', 16)
        b.tube((cx, top+1.2, cz), (cx, top+1.42, cz), r+.8, r+.8, 'trim', 16)
        for j in range(14):
            a = (j+.5)*TAU/14
            b.box((cx+(r+.42)*math.cos(a), top+1.95, cz+(r+.42)*math.sin(a)), (1.05, 1.05, .55), 'stone', PI/2-a)
        b.tube((cx, top+1.2, cz), (cx, top+1.2+rise, cz), r+.05, 0, 'roof', 16)
        b.tube((cx, top+.9+rise, cz), (cx, top+3.2+rise, cz), .17, .06, 'trim', 6)
        if k % 2 == 0:
            pole = top+1.2+rise
            b.tube((cx, pole, cz), (cx, pole+3.4, cz), .06, .05, 'metal', 5)
            b.face([(cx, pole+3.3, cz), (cx+2.2*math.cos(angle+PI/2), pole+2.85, cz+2.2*math.sin(angle+PI/2)),
                    (cx, pole+2.35, cz)], 'white_banner')
        sites.append({'angle': angle, 'position': [round(cx, 3), TOWER_BASE, round(cz, 3)],
                      'radius': r, 'top': round(top+1.2+rise, 2)})
    return b, sites


def prow_battlement(kit, portal_x):
    """Battlemented crown of the eastern rock pier: parapets, cornice, deck and tip."""
    b = kit.Batch()
    edge = lambda x: kit.spur_width(x, COURT_Y)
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
            bands = [(-ea, -ec, ea, ec, 'paving')]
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
                b.box((px, COURT_Y+1.86, pz), (1.25, .96, .6), 'stone', yaw)
                b.box((px+nx*.4, COURT_Y-1.15, pz+nz*.4), (.45, .62, .45), 'trim', yaw)
    xs = [x for x in sorted(set([81.0, *PROW_SECTIONS, PROW_END] + [81+3*k for k in range(int((PROW_END-81)/3)+1)]))
          if x <= PROW_END]
    for sign in (-1, 1):
        points = [(x, sign*(edge(x)-.35)) for x in xs if sign < 0 or not portal_x[0]-.2 < x < portal_x[1]+.2]
        if sign > 0:
            west = [(x, z) for x, z in points if x < portal_x[0]]
            east = [(x, z) for x, z in points if x > portal_x[1]]
            east.insert(0, (portal_x[1], sign*(edge(portal_x[1])-.35)))
            run(west, sign)
            run(east, sign)
        else:
            run(points, sign)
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
    b.box((PROW_TIP,y+.47,0),(.68,.94,2.78),'stone')
    b.box((PROW_TIP,y+.97,0),(.81,.12,2.76),'trim')
    for sign in (-1,1):
        b.box((PROW_TIP,y+1.51,sign*1.14),(.76,1.19,.54),'stone')
        b.box((PROW_TIP,y+2.14,sign*1.14),(.87,.15,.65),'trim')
        b.box((PROW_TIP-.8,y+.29,sign*.67),(.52,.46,.29),'stone')
    b.box((PROW_TIP-.8,y+.54,0),(.73,.15,1.93),'trim')
    return b


def feast_hall(kit):
    """Merethrond, the Great Hall of Feasts: buttressed bays, tall lights and a flèche."""
    b = kit.Batch()
    width, length, height = 15.0, 34.0, 14.0
    bays = [-length/2+(k+.5)*length/7 for k in range(7)]
    lights = [(z-.9, z+.9, 4.0, 11.2, 'dark') for z in bays]
    court = [o for o in lights if abs((o[0]+o[1])/2) > 1] + [(-1.5, 1.5, 0, 4.4, 'wood')]
    # Built with its long axis on local z, then turned so the court side faces south.
    kit.facade(b, length, height, (-width/2, 0, 0), -PI/2, court)
    kit.facade(b, length, height, (width/2, 0, 0), PI/2, lights)
    for sign in (-1, 1):
        kit.facade(b, width, height, (0, 0, sign*length/2), 0 if sign > 0 else PI,
                   [(-1.0, 1.0, 3.0, 9.6, 'dark')])
    b.box((0, .35, 0), (width+.5, .7, length+.5), 'trim')
    b.box((0, height-.2, 0), (width+.6, .5, length+.6), 'trim')
    kit.roof(b, width, length, height, 6.6, False, 'roof')
    for sign in (-1, 1):
        z = sign*(length/2+.47)
        b.tube((0, height+2.4, z), (0, height+2.4, z+sign*.06), 2.05, 2.05, 'trim', 18)
        b.tube((0, height+2.4, z+sign*.06), (0, height+2.4, z+sign*.12), 1.65, 1.65, 'dark', 18)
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
    kit.roof(porch, 7.4, 4.6, 8.2, 2.7, False, 'roof')
    b.append(porch, (-width/2-2.3, 0, 0), -PI/2)
    return b


def kings_house(kit):
    """The King's House: a loggia toward the court, balcony, belvedere tower and hip roof."""
    b = kit.Batch()
    width, depth, height = 24.0, 18.0, 15.0
    xs = (-9.6, -4.8, 0, 4.8, 9.6)
    front = [(-1.4, 1.4, 0, 4.4, 'wood')] + [(x-.8, x+.8, 1.5, 4.6, 'dark') for x in xs if x]
    front += [(x-.85, x+.85, 7.2 if x == 0 else 7.8, 11.2, 'wood' if x == 0 else 'dark') for x in xs]
    front += [(x-.55, x+.55, 12.2, 14.0, 'dark') for x in xs]
    kit.facade(b, width, height, (0, 0, depth/2), 0, front)
    for w,pos,yaw in [(width,(0,0,-depth/2),PI), (depth,(-width/2,0,0),-PI/2),
                     (depth,(width/2,0,0),PI/2)]:
        lights=[]
        for x in [-w*.36,-w*.12,w*.12,w*.36]:
            for y,ht in [(1.8,3.8),(7.68,3.43),(12.48,1.52)]:
                lights.append((x-.92,x+.92,y,y+ht,'glow' if y>7 and x<0 else 'dark'))
                b.arch(kit.transform((x,y+ht-.88,.15),pos,yaw),1.85,0,.24,.28,yaw,'trim',9)
            b.box(kit.transform((x,15.1,.2),pos,yaw),(1.54,.56,.64),'trim')
        kit.facade(b,w,height,pos,yaw,lights)
    for sign in (-1,1):
        for end in (-1,1):
            b.box((sign*11.82,7.44,end*8.83),(.97,14.88,.97),'trim')
        for x in (sign*7.2,sign*2.4):
            b.box((x,5.86,13.16),(.72,.49,.42),'trim')
        b.append(kit.lamp,(sign*2.35,.27,13.63))
    for k in range(3):
        b.box((0,.337+.164*k,13.83-k*.39),(6.16-k*.3,.17,.48),'trim')
    for x in (-9.6,-4.8,4.8,9.6):
        b.arch((x,10.43,9.1),1.74,0,.25,.32,0,'trim',10)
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
    for sign in (-1, 1):
        b.box((sign*(width/2-.5), 3.45, depth/2+1.55), (1.0, 6.9, 3.1), 'stone')
    b.box((0, 7.05, depth/2+2.05), (width, .3, 4.1), 'paving')
    b.box((0, .46, depth/2+2.05), (width, .47, 4.1), 'paving')
    kit.rail(b, (-width/2+.2, 7.2, depth/2+3.9), (width/2-.2, 7.2, depth/2+3.9), 1.05)
    for sign in (-1, 1):
        kit.rail(b, (sign*(width/2-.2), 7.2, depth/2+.2), (sign*(width/2-.2), 7.2, depth/2+3.9), 1.05)
    # Belvedere tower at the rear corner, open at the top under a dome.
    tx, tz, side, rise = width/2+.2, -depth/2+2.8, 6.0, 21.0
    b.box((tx, rise/2, tz), (side, rise, side), 'stone')
    for y in (6.7, 11.7, 16.5):
        b.box((tx, y, tz), (side+.3, .3, side+.3), 'trim')
    for y in (8.6, 13.6):
        for dx, dz, yaw in [(side/2, 0, PI/2), (-side/2, 0, PI/2), (0, side/2, 0), (0, -side/2, 0)]:
            b.box((tx+dx, y, tz+dz), (1.0, 2.2, .12) if yaw == 0 else (.12, 2.2, 1.0), 'dark')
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
    return b


def guard_quarters(kit):
    """Quarters of the Guards of the Citadel: two storeys, flat battlemented roof, turret."""
    b = kit.Batch()
    width, depth, height = 24.0, 9.0, 9.6
    doors = [(x-1.0, x+1.0, 0, 3.4, 'wood') for x in (-8, 0, 8)]
    lower = [(x-.55, x+.55, 1.4, 3.3, 'dark') for x in (-10.5, -5.5, -2.6, 2.6, 5.5, 10.5)]
    upper = [(x-.6, x+.6, 5.6, 8.0, 'glow' if x == 3 else 'dark') for x in (-9, -6, -3, 0, 3, 6, 9)]
    kit.facade(b, width, height, (0, 0, depth/2), 0, doors+lower+upper)
    kit.facade(b, width, height, (0, 0, -depth/2), PI, [(x-.3, x+.3, 6.0, 8.0, 'dark') for x in (-9, -3, 3, 9)])
    for sign in (-1, 1):
        kit.facade(b, depth, height, (sign*width/2, 0, 0), sign*PI/2, True)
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
        b.arch((x, 0, depth/2+.12), 2.0, 3.4, .35, .3, 0, 'trim', 10)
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
    kit.facade(b, width, height, (0, 0, depth/2), 0, [(-2.2, 2.2, 0, 5.4, 'wood'), (-.4, .4, 7.0, 9.2, 'dark')])
    kit.facade(b, width, height, (0, 0, -depth/2), PI, [])
    for sign in (-1, 1):
        kit.facade(b, depth, height, (sign*width/2, 0, 0), sign*PI/2,
                   [(z-.25, z+.25, 6.2, 8.8, 'dark') for z in (-6, -2, 2, 6)])
        for z in (-9, -4.5, 0, 4.5, 9):
            b.box((sign*(width/2+.55), 4.0, z), (1.1, 8.0, 1.0), 'stone')
            b.box((sign*(width/2+.3), 8.5, z), (.6, 1.0, .8), 'stone')
    b.box((0, .35, 0), (width+.5, .7, depth+.5), 'trim')
    b.box((0, height-.15, 0), (width+.6, .4, depth+.6), 'trim')
    kit.roof(b, width, depth, height, 5.0, False, 'roof')
    b.arch((0, 0, depth/2+.12), 4.4, 5.4, .55, .35, 0, 'trim', 12)
    for y in (1.4, 3.0, 4.6):
        b.box((0, y, depth/2-.12), (4.2, .16, .08), 'metal')
    b.tube((0, height+2.0, depth/2+.48), (0, height+2.0, depth/2+.6), 1.05, 1.05, 'trim', 12)
    b.box((0, height+2.0, depth/2+.62), (.22, 1.5, .06), 'metal')
    b.box((0, height+2.0, depth/2+.62), (1.2, .22, .06), 'metal')
    return b


def vault_stairs(kit):
    """Domed stair-house at the head of a stair into the Citadel's rock-cut vaults."""
    b = kit.Batch()
    b.box((0, 2.75, -.2), (6.6, 5.5, 6.6), 'stone')
    arched_wall(b, kit.transform, (0, 0, 3.4), 0, 7.4, 6.0, .9, 2.6, 2.5, 'stone', 0, 12)
    b.face([(-1.3, 0, 3.12), (1.3, 0, 3.12), (1.3, 3.8, 3.12), (-1.3, 3.8, 3.12)], 'dark')
    b.arch((0, 0, 3.5), 2.6, 2.5, .38, .3, 0, 'trim', 12)
    b.box((0, .09, 3.75), (3.2, .18, .7), 'trim')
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
    b.append(gatehouse(kit))
    towers, sites = citadel_towers(kit)
    b.append(towers)
    # The south parapet breaks around the frontispiece balcony.
    corners = [kit.transform((x, 0, z), (path.start[0], 0, path.start[1]),
                             yaw_facing(-math.cos(path.heading), -math.sin(path.heading)))
               for x in (-9, 9) for z in (0, -FRONT_DEPTH)]
    portal_x = (min(c[0] for c in corners), max(c[0] for c in corners))
    b.append(prow_battlement(kit, portal_x))
    from palace import precinct, FEAST, HOUSE, gardens
    gardens(b,kit,h)
    b.append(feast_hall(kit), (FEAST[0],h,FEAST[1]), PI/2)
    b.append(kings_house(kit), (HOUSE[0],h,HOUSE[1]), PI/2)
    (x, z), yaw = _inward(-.55, 72.0)
    b.append(guard_quarters(kit), (x, h, z), yaw)
    (x, z), yaw = _inward(-.98, 69.0)
    b.append(armoury(kit), (x, h, z), yaw)
    for x, z in [(-34.0, 34.0), (-49.0, -44.0)]:
        b.append(vault_stairs(kit), (x, h, z), yaw_facing(36-x, -z))
    return b, {'towers': sites, 'royalPrecinct': precinct(), 'portalX': [round(v, 3) for v in portal_x]}
