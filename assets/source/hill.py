"""The Hill of Guard behind the city: fine relief, Fen Hollen, the shoulder and Rath Dinen.

Revision 3019.17 follows the book. ROTK V.1: the Hill of Guard is joined to the
mountain mass by a narrow shoulder that "rose to the height of the fifth wall"
and "was hedged with great ramparts right up to the precipice that overhung its
western end; and in that space stood the houses and domed tombs of bygone kings
and lords, for ever silent between the mountain and the tower". V.4: Fen Hollen
is a door "in the rearward wall of the sixth circle", kept by a porter in a
little house beside the way; beyond it a winding road "descended in many curves"
to the Silent Street, between ancient walls and many-pillared balusters, among
pale domes, empty halls and images of men long dead. VI.5: the precipice "stood
behind the City".

So the sixth circle and the Citadel close behind the Citadel, which no longer
touches the rock. Fen Hollen opens due west onto the neck of the shoulder; the
road winds down it westward in S-bends, between walls and balusters, to a shut
gate. Beyond the gate the shoulder narrows to a ridge, and the Silent Street runs
along its crest between walls, like the walled way along the ridge to San Juan de
Gaztelugatxe: the tombs stand on walled platforms that jut from the ridge, and
the two Houses on a broader rock under Mindolluin's steep flank. Every position, width
and form here is reconstruction: the book gives the arrangement, not dimensions.

The relief is sampled by a 4 m terrain patch around the hill (see city.py).
Builders receive a small kit of city helpers (Batch, transform, surface_height,
roof, tree), as architecture.py receives Batch.
World metres: +X east, +Y up, -Z north.
"""
import math
from sculpture import ancestor
from landforms import terrain_noise
from circles import RADII, ARC, HEIGHTS, WALL_H, WALL_T

PI = math.pi
TAU = 2*PI
COURT_Y = HEIGHTS[6]                          # 213.36 m
SIXTH_Y = HEIGHTS[5]                          # 177.8 m: the sixth circle and Fen Hollen's sill
STREET_Y = round(HEIGHTS[4]+WALL_H[4], 2)     # 150.64 m: "the height of the fifth wall"
PAD_Y = STREET_Y-.35                          # terrain beneath the paving

# Relief fades in from the patch edges, so the 24 m terrain outside is unchanged.
PATCH_FADE = 70.0
RELIEF_TOP = 820.0               # ledges and couloirs reach up the mountain's flank

# Fen Hollen, due west in the rear of the sixth wall.
FEN_HOLLEN = PI                  # plan angle of the door
FEN_GAP = 4.0                    # wall segments this close to the door give way to its frame
FEN_FRAME = 6.0                  # half-width of the frame across the wall
DOOR_HALF = 1.7
DOOR_H = 5.0

# The winding road: S-bends down the neck of the shoulder, heading west.
LANE_X0 = -134.6                 # the outer face of Fen Hollen's frame
LANE_X1 = -256.5                 # the east face of the Hallows gate
LANE_AMP = 13.0                  # the bends swing this far either side of the axis
LANE_WAVES = 2                   # two full S-waves: four bends
LANE_HALF = 2.6                  # clear half-width
LANE_SINK = .9                   # the ridge's rock lies this far below the paving

# The Hallows gate, shut across the shoulder where the Silent Street begins.
GATE_X = -258.5
GATE_HALF_T = 2.0
GATE_OPEN_HALF = 2.3
GATE_OPEN_H = 6.4

# The ridge beyond the gate: the walled Silent Street and the rock of the Houses.
PRECIPICE_X = -425.0             # foot of Mindolluin's flank on the axis
LANE_WALL = 1.0                  # the road's walls along the ridge
LANDING = (-142.0, -131.0, -9.0, 9.0)   # level rock before Fen Hollen: (west, east, north, south)
RAMPART_WALK = PAD_Y+6.55        # top of the gatehouse's curtain
STREET_EAST = GATE_X-GATE_HALF_T # the west face of the gate
STREET_WEST = -372.0             # where the ridge meets the rock of the Houses
STREET_HALF = 3.0                # a 6 m walled way along the crest
STREET_WANDER = 5.0              # the crest, and the street on it, swing this far
RIDGE_WALL = 1.3                 # wall thickness either side of the street
RIDGE_WALL_RISE = 2.1            # parapet above the paving
# The broader rock at the foot of the mountain: (west, east, north, south).
WEST_ROCK = (-424.0, STREET_WEST, -30.0, 30.0)
ENCLOSURE_WEST = WEST_ROCK[0]


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def angle_from_fen(a):
    """Plan-angle distance from Fen Hollen (due west)."""
    return abs((a-FEN_HOLLEN+PI) % TAU-PI)


def cone_height(radius, angle=PI):
    """The Hill of Guard behind the level ends: each circle's ground at its mid radius.

    Beside every level end the rock meets the terrace at about its own height.
    Before revision 3019.17 a single cone rose to the profile of the old 410 m
    city further round, carrying the palace ridge and the Hallows spur.
    """
    pts = [(RADII[0], 0.0)]+[((RADII[k]+RADII[k+1])/2, HEIGHTS[k]) for k in range(6)]+[(RADII[6]/2, COURT_Y)]
    if radius >= pts[1][0]:
        return 0.0
    if radius <= pts[-1][0]:
        return COURT_Y
    for (ra, ha), (rb, hb) in zip(pts, pts[1:]):
        if rb <= radius <= ra:
            return ha+(hb-ha)*(ra-radius)/(ra-rb)
    return 0.0


# ---------------------------------------------------------------------------
# The winding road.

def _lane_offset(x):
    u = (LANE_X0-x)/(LANE_X0-LANE_X1)
    env = smoothstep(0, .14, u)*(1-smoothstep(.86, 1, u))
    return LANE_AMP*math.sin(TAU*LANE_WAVES*u)*env


_LANE = None


def lane_table():
    """Samples (x, z, s) along the lane's centreline from Fen Hollen westward."""
    global _LANE
    if _LANE is None:
        n = 2400
        pts, s, prev = [], 0.0, None
        for i in range(n+1):
            x = LANE_X0+(LANE_X1-LANE_X0)*i/n
            z = _lane_offset(x)
            if prev:
                s += math.hypot(x-prev[0], z-prev[1])
            pts.append((x, z, s))
            prev = (x, z)
        _LANE = pts
    return _LANE


def lane_length():
    return lane_table()[-1][2]


def lane_grade():
    return (SIXTH_Y-STREET_Y)/lane_length()


def lane_at(x):
    """(centre z, arc length, paving height) where the lane crosses plan X."""
    pts = lane_table()
    if x >= LANE_X0:
        return 0.0, 0.0, SIXTH_Y
    if x <= LANE_X1:
        return 0.0, pts[-1][2], STREET_Y
    f = (LANE_X0-x)/(LANE_X0-LANE_X1)*(len(pts)-1)
    i = min(len(pts)-2, int(f))
    t = f-i
    (xa, za, sa), (xb, zb, sb) = pts[i], pts[i+1]
    s = sa+(sb-sa)*t
    return za+(zb-za)*t, s, SIXTH_Y-(SIXTH_Y-STREET_Y)*s/pts[-1][2]


def lane_points(step=1.2):
    """Evenly spaced (x, y, z, tx, tz) along the lane, tangent pointing west."""
    pts = lane_table()
    total = pts[-1][2]
    out, j = [], 0
    n = max(2, round(total/step))
    for k in range(n+1):
        s = total*k/n
        while j < len(pts)-2 and pts[j+1][2] < s:
            j += 1
        (xa, za, sa), (xb, zb, sb) = pts[j], pts[j+1]
        t = 0 if sb == sa else (s-sa)/(sb-sa)
        length = math.hypot(xb-xa, zb-za)
        out.append((xa+(xb-xa)*t, SIXTH_Y-(SIXTH_Y-STREET_Y)*s/total, za+(zb-za)*t,
                    (xb-xa)/length, (zb-za)/length))
    return out


def ground_top(x):
    """Level of the rock under the walled way: on the neck it follows the lane down."""
    if x <= LANE_X1:
        return PAD_Y
    return min(SIXTH_Y-.4, lane_at(x)[2]-LANE_SINK)


# ---------------------------------------------------------------------------
# The shoulder, the precipice and the skirts of Mindolluin.

_LANE_COARSE = None


def lane_coarse():
    """The lane's centreline every metre or so, for distance queries."""
    global _LANE_COARSE
    if _LANE_COARSE is None:
        pts = lane_table()
        _LANE_COARSE = [(x, z) for x, z, _ in pts[::20]]+[pts[-1][:2]]
    return _LANE_COARSE


def lane_e(x, z):
    """Signed distance outside the ridge that carries the winding road."""
    best = 1e9
    for px, pz in lane_coarse():
        if abs(px-x) < 22:
            best = min(best, math.hypot(px-x, pz-z))
    return best-(LANE_HALF+LANE_WALL+.4)


def street_z(x):
    """The crest beyond the gate, and the street along it, wander gently."""
    if x >= STREET_EAST or x <= STREET_WEST:
        return 0.0
    u = (STREET_EAST-x)/(STREET_EAST-STREET_WEST)
    return STREET_WANDER*math.sin(TAU*1.5*u)*smoothstep(0, .15, u)*(1-smoothstep(.85, 1, u))


# Tombs on walled platforms off the ridge: (east, side, width along the street,
# depth, body height). Side -1 is north. Each faces the street across a forecourt.
TOMBS = [(-276.0, -1, 13, 12, 7.5), (-293.0, 1, 12, 12, 7.0), (-310.0, -1, 15, 13, 8.5),
         (-327.0, 1, 13, 12, 7.5), (-344.0, -1, 14, 13, 8.0), (-359.0, 1, 12, 11, 7.0)]
FORECOURT = 2.5


def tomb_sites():
    """(east, south, width, depth, height, yaw, platform (west, east, z near, z far))."""
    out = []
    for x, side, w, d, hb in TOMBS:
        zc = street_z(x)
        edge = STREET_HALF+RIDGE_WALL
        z = zc+side*(edge+FORECOURT+d/2)
        near, far = zc, zc+side*(edge+FORECOURT+d+2.2)
        out.append((x, z, w, d, hb, 0.0 if side < 0 else PI, (x-w/2-4.0, x+w/2+4.0, near, far)))
    return out


# The House of the Kings faces the court from the north; the Stewards' House,
# "a House apart", stands within its own wall on the south.
KINGS = (-392.0, -18.0, 24, 14, 10.0, 0.0)
STEWARDS = (-393.0, 18.0, 16, 14, 10.0, PI)


def _rect_e(x, z, x0, x1, z0, z1):
    """Signed distance to an axis-aligned rectangle (negative inside)."""
    z0, z1 = min(z0, z1), max(z0, z1)
    dx, dz = max(x0-x, 0.0, x-x1), max(z0-z, 0.0, z-z1)
    if dx > 0 or dz > 0:
        return math.hypot(dx, dz)
    return max(x0-x, x-x1, z0-z, z-z1)


def neck_e(x, z):
    """Signed distance outside the ridge of the winding road and the landing before Fen Hollen."""
    if x > -120 or x < STREET_EAST-30:
        return 1e9
    return min(lane_e(x, z), _rect_e(x, z, *LANDING))


def ridge_e(x, z):
    """Signed distance outside the ridge's level top: the street, the platforms, the rock."""
    xc = min(max(x, STREET_WEST), STREET_EAST)
    e = math.hypot(x-xc, z-street_z(xc)) if xc != x else abs(z-street_z(x))
    e -= STREET_HALF+.5
    # Level rock runs a metre past the platforms' walls.
    for *_, (x0, x1, near, far) in tomb_sites():
        e = min(e, _rect_e(x, z, x0, x1, near, far)-1.0)
    return min(e, _rect_e(x, z, *WEST_ROCK)-1.0)


def in_enclosure(x, z):
    """Ground level within the walls, or None outside them."""
    if neck_e(x, z) <= 0:
        return ground_top(max(x, STREET_EAST))
    if ridge_e(x, z) <= 0:
        return PAD_Y
    return None


def precipice_x(z):
    """The foot of the mountain's flank; it bends west away from the shoulder."""
    return PRECIPICE_X-.0011*z*z+9*terrain_noise(z/95+2, 4.4)


def precipice_cap(x, z):
    """Eastern headwall over the shoulder, with a splayed foot on either side.

    Keep the two measured gradients (68° / 58°) behind the Hallows.
    Away from that contact follow the actual foot of each buttress
    down to its talus rather than repeating the street level.
    """
    if abs(z)>660:return None
    lateral = smoothstep(328, 636, abs(z)+21*terrain_noise(x/117,z/94))
    if lateral>=1:return None
    # Faults have a strike, a dip and a finite length. Adjacent buttresses
    # separate, or join below the same block, on the way down to the skirts.
    bank=precipice_x(z)
    run=bank-x
    if run>800:return None
    broad=smoothstep(22,103,abs(z))
    foot=bank+8*terrain_noise(z/41+3,1.9)
    along=z-.31*run+27*terrain_noise(z/202+2.2,run/143)
    cross=z+.48*run+15*terrain_noise(z/78+2.1,run/112-2)
    buttress=terrain_noise(along/87+2.75,run/198-8)
    scarp=abs(terrain_noise(cross/96+6.8,run/148-2))
    cuts=abs(terrain_noise(along/49+7.7,run/156+5.5))
    recess=(1-min(1,cuts*2.1))**2
    slab=terrain_noise(cross/44+5,run/53+3)
    form=34*buttress-29*max(0,.76-scarp)+11*slab-25*recess
    # The walled shoulder runs west until it meets the precipice (V.1).
    # Retain a predictable section under the western end of the enclosure.
    axis=z+7.55
    anchor=16*terrain_noise(axis/62+1.3,2.7)+6*terrain_noise(axis/21+4,5.5)
    anchor-=18*(1-abs(terrain_noise(axis/37+7,3.9)))**5
    d=foot-x+anchor+(form-anchor)*broad
    # Above the steep lower band the bluff recedes into the massif.
    # The change of slope follows a tilted bedding plane.
    knee=40+broad*(18*buttress+11*terrain_noise(z/166,run/180))
    face=STREET_Y+min(d,knee)*2.5+max(0,d-knee)/.62
    apron=92+22*terrain_noise(z/130+5,2.6)-.62*max(0.,x-bank)
    return max(0.,face,apron)+401*lateral


def skirts(x, z):
    """The lower skirts of Mindolluin either side of the shoulder."""
    d = x-precipice_x(z)
    if d < -40 or d > 230:
        return 0.0
    lateral = 1-smoothstep(300, 520, abs(z))
    if lateral <= 0:
        return 0.0
    fall = max(0.0, 1-max(0.0, d)/(170+40*terrain_noise(z/160+1, 8.2)))
    gully = (1-abs(terrain_noise(z/34+terrain_noise(x/90, 2.2), d/70+4)))**3
    return (88+20*terrain_noise(z/120+3, 6.6))*fall**1.4*(1-.3*gully)*lateral


def shoulder_height(x, z):
    """The ground within the walls, then rock bands, couloirs and scree to the skirts."""
    if x > -126 or x < ENCLOSURE_WEST-80:
        return None
    en, er = neck_e(x, z), ridge_e(x, z)
    if en <= er:
        e, top = en, ground_top(max(x, STREET_EAST))
    else:
        e, top = er, PAD_Y
    if e > 170:
        return None
    if e <= 0:
        return top
    side = 1 if z > street_z(x) else -1
    # Steep rock under the walls, as on the ridge to Gaztelugatxe, easing to scree.
    band = 46+14*terrain_noise(x/70+side*4, 6.2)
    drop = 2.4*e if 2.4*e < band else band+1.05*(e-band/2.4)
    couloir = (1-abs(terrain_noise(x/14+2*terrain_noise(x/60, side), e/95+3)))**4
    drop += couloir*min(12.0, e*1.3)*smoothstep(5, 14, e)
    step = 15+5*terrain_noise(x/37, 9.1+side)
    wobble = 6*terrain_noise(x/33, 2.2+side)
    q = (drop+wobble)/step
    ledged = (math.floor(q)+smoothstep(.25, .95, q-math.floor(q)))*step-wobble
    drop += (ledged-drop)*.45*smoothstep(8, 20, drop)
    # Buttresses stand out of the slope further down.
    drop -= (8*terrain_noise(x/44+side*3, 1.7)+4*terrain_noise(x/16+8, 4.1+side))*smoothstep(12, 40, e)
    return top-max(0.0, drop)


def hill_relief(x, z, h, fade=1.0):
    """Cliff bands and couloirs on the hill; the shoulder and the closed rings."""
    if fade <= 0:
        return h
    radius = math.hypot(x, z)
    angle = abs(math.atan2(z, x))
    original = h
    if x < 0 and angle >= ARC:
        h = max(h, cone_height(radius))
    # No relief right behind the Citadel: the closed rings stand on a level summit.
    hill = smoothstep(12, 55, h)*(1-smoothstep(RELIEF_TOP-90, RELIEF_TOP, h))*smoothstep(95, 135, radius)
    if hill > 0:
        # Irregular cliff bands: steep risers and narrow ledges that wander
        # across the slope rather than following its contours.
        band = 17+11*terrain_noise(x/140+3, z/160-5)
        offset = 12*terrain_noise(x/95, z/110)+4*terrain_noise(x/31, z/27)
        q = (h+offset)/band
        stepped = (math.floor(q)+smoothstep(.45, .95, q-math.floor(q)))*band-offset
        # Ledges survive only in patches; elsewhere the slope stays broken rock.
        strength = smoothstep(-.1, .55, terrain_noise(x/190+11, z/170-4))*smoothstep(-.25, .45, terrain_noise(x/62-3, z/55+8))
        h += (stepped-h)*.8*hill*strength
        # Couloirs fall straight down the slope; between them stand rock ribs
        # and loose outcrops.
        across = angle*radius/38+2.6*terrain_noise(x/120, z/130)
        groove = 1-abs(terrain_noise(across, radius/170+7))
        rib = max(0.0, terrain_noise(across*1.7+4, radius/70))
        outcrop = max(0.0, terrain_noise(x/34+6, z/29-1))**2
        crag = (1-abs(terrain_noise(x/26+2, z/23-9)))**3
        h += (-19*groove**4+8*rib**2+12*outcrop+7*crag+3.2*terrain_noise(x/13, z/11))*hill
    shoulder = shoulder_height(x, z)
    if shoulder is not None:
        h = max(h, shoulder)
    neck = x < -120 and neck_e(x, z) < 2
    if x < 0 and angle > ARC-.02:
        # Beneath the closed Citadel and sixth-circle terraces, and below the
        # sixth wall's rear face beside the neck, so rock never climbs the masonry.
        if radius < 135.5:
            h = min(h, SIXTH_Y-.4)
        elif radius < 152 and not neck:
            h = min(h, 170-1.1*(radius-134))
    level = in_enclosure(x, z)
    if level is not None:
        h = level
    return original+(h-original)*fade


# ---------------------------------------------------------------------------
# Geometry helpers.

def _face(b, pts, mat, toward, shade=1):
    """Add a face, wound so its normal points along `toward`."""
    nx = ny = nz = 0.0
    for p, q in zip(pts, pts[1:]+pts[:1]):
        nx += (p[1]-q[1])*(p[2]+q[2]); ny += (p[2]-q[2])*(p[0]+q[0]); nz += (p[0]-q[0])*(p[1]+q[1])
    if nx*toward[0]+ny*toward[1]+nz*toward[2] < 0:
        pts = list(reversed(pts))
    b.face(pts, mat, shade)


def _block(b, x0, x1, z0, z1, top0, top1, bottom0, bottom1=None, mat='stone', top_mat=None, shade=1):
    """A block between two x and two z planes; top and bottom may slope along z."""
    bottom1 = bottom0 if bottom1 is None else bottom1
    zs = 1 if z1 > z0 else -1
    A, B, C, D = (x0, bottom0, z0), (x1, bottom0, z0), (x1, bottom1, z1), (x0, bottom1, z1)
    a, bb, c, d = (x0, top0, z0), (x1, top0, z0), (x1, top1, z1), (x0, top1, z1)
    _face(b, [a, bb, c, d], top_mat or mat, (0, 1, 0))
    _face(b, [A, B, C, D], mat, (0, -1, 0), shade)
    _face(b, [A, a, d, D], mat, (-1, 0, 0), shade)
    _face(b, [B, C, c, bb], mat, (1, 0, 0), shade)
    _face(b, [A, B, bb, a], mat, (0, 0, -zs), shade)
    _face(b, [D, d, c, C], mat, (0, 0, zs), shade)


def _dome(b, centre, radius, grand=False):
    """Pale roofs of the Silent Street (V.4). Carved ribs are conjectural."""
    x,y,z=centre
    n=16 if grand else 12
    segments=4*n
    rings=15 if grand else 12
    def point(a,h,offset=0):
        r=radius+offset
        return (x+r*math.cos(a)*math.cos(h),y+r*math.sin(h),z+r*math.sin(a)*math.cos(h))
    for k in range(segments):
        a=k*math.tau/segments
        u=(k+1)*math.tau/segments
        tint=(.877,.918,.975,.985) if k%4==0 else (.919,.948,.983,1)
        for step in range(rings):
            s=1.532*step/rings
            t=1.532*(step+1)/rings
            b.face([point(a,s),point(a,t),point(u,t),point(u,s)],'trim',tint)
            if k%4==0:
                b.tube(point(a,s,.015),point(a,t,.015),.089,.086,'trim',6,.926)
    # The stone cap and its openwork finial cover the top ring.
    b.tube((x,y+radius-.127,z),(x,y+radius+.069,z),radius*.117,radius*.092,'trim',18)
    b.tube((x,y+radius+.05,z),(x,y+radius+.19,z),radius*.097,radius*.099,'metal',18)
    for i in range(n):
        a=i*math.tau/n
        px,pz=x+math.cos(a)*radius,z+math.sin(a)*radius
        base=y-(2.56 if grand else 2.024)
        b.tube((px,base,pz),(px,y-.27,pz),.11,.087,'trim',9)
        b.tube((px,y-.477,pz),(px,y-.296,pz),.132,.174,'trim',9)
        angle=a+PI/n
        r=radius*(.954 if grand else .979)
        xx,zz=x+math.cos(angle)*r,z+math.sin(angle)*r
        width=.786 if grand else .579
        h=1.25 if grand else 1.006
        b.box((xx,base+.055+h*.5,zz),(width,h,.109),'dark',PI/2-angle,shade=.617)
        b.arch((xx,base+.055,zz),width,h-width*.49,.129,.338,PI/2-angle,'trim',8)
        b.box((xx,base+.053,zz),(width+.23,.14,.34),'trim',PI/2-angle)


def _lantern(b, x, y, z, height=3.0):
    """A lantern on a post, for the funeral way."""
    b.box((x, y+height/2, z), (.22, height, .22), 'metal')
    b.box((x, y+height+.25, z), (.5, .6, .5), 'glow')
    b.box((x, y+height+.62, z), (.7, .14, .7), 'metal')


# ---------------------------------------------------------------------------
# Builders.

def tomb(kit, origin, yaw, w, d, hb, grand=False):
    """A domed house of the dead with its portal toward local +Z."""
    b = kit.Batch(); T = lambda p: kit.transform(p, origin, yaw)
    b.box(T((0, 0, 0)), (w+1.4, 2.0, d+1.4), 'trim', yaw)
    b.box(T((0, 1+hb/2, 0)), (w, hb, d), 'stone', yaw)
    b.box(T((0, 1+hb+.35, 0)), (w+.9, .7, d+.9), 'trim', yaw)
    b.box(T((0, 1+hb*.55, 0)), (w+.25, .45, d+.25), 'trim', yaw)
    drum = min(w, d)*(.415 if grand else .33)
    top = 1+hb+.7
    b.tube(T((0, top, 0)), T((0, top+2.0, 0)), drum, drum, 'stone', 16)
    b.tube(T((0, top+2.0, 0)), T((0, top+2.4, 0)), drum+.3, drum+.3, 'trim', 16)
    _dome(b, T((0, top+2.4, 0)), drum*1.02, grand)
    b.tube(T((0, top+2.4+drum, 0)), T((0, top+3.9+drum, 0)), .32, .08, 'trim', 6)
    # Shallow panels flank the procession on both sides of the street.
    for side in (-1,1):
        for i in range(1,5):
            zz=(i-2.5)*(d-.96)/4
            b.box(T((side*(w*.5+.05),1+hb*.458,zz)),(.22,hb*.909,.46),'trim',yaw)
            b.box(T((side*(w*.5+.076),1+hb*.888,zz)),(.43,.33,.64),'trim',yaw)
        b.box(T((side*(w*.5+.06),1+hb*.871,0)),(.279,.613,d+.26),'trim',yaw)
    for j in range(4):
        b.box(T((0,1.03-.136*(j+1),d/2+.424+.33*j)),(4.54+.38*j,.178,.526),'trim',yaw)
    # Portal: a dark doorway under a carved arch, flanked by pilasters.
    door_w, door_h = (3.4, 5.6) if grand else (2.4, 4.2)
    b.box(T((0, 1+door_h/2, d/2+.07)), (door_w, door_h, .12), 'dark', yaw)
    b.arch(T((0, 1, d/2+.4)), door_w+.4, door_h-door_w/2, .6, .8, yaw, 'trim', 10)
    for side in (-1, 1):
        b.box(T((side*(door_w/2+.9), 1+hb/2, d/2+.3)), (.9, hb, .6), 'trim', yaw)
    if grand:
        # A columned porch with a plain pediment before the stewards' house.
        for k in range(4):
            cx = (k-1.5)*w*.24
            b.tube(T((cx, 1, d/2+3.4)), T((cx, hb, d/2+3.4)), .62, .52, 'trim', 10)
        b.box(T((0, hb+.45, d/2+2.0)), (w*.86, .9, 3.6), 'trim', yaw)
        rise = 2.6; half = w*.45; front = d/2+3.8; back = d/2+.2; y0 = hb+.9
        tri = [T((-half, y0, front)), T((half, y0, front)), T((0, y0+rise, front))]
        _face(b, tri, 'stone', kit.transform((0, 0, 1), (0, 0, 0), yaw))
        for sx in (-1, 1):
            slope = [T((sx*half, y0, front)), T((sx*half, y0, back)), T((0, y0+rise, back)), T((0, y0+rise, front))]
            _face(b, slope, 'roof', (0, 1, 0))
        b.box(T((0, .5, d/2+3.0)), (w*.92, 1.0, 5.2), 'paving', yaw)
    return b


def house_of_kings(kit, origin, yaw, w, d, hb):
    """The House of the Kings: a long colonnaded hall with a low dome, portal toward +Z."""
    b = kit.Batch(); T = lambda p: kit.transform(p, origin, yaw)
    b.box(T((0, .6, 1.5)), (w+2.4, 1.2, d+5.4), 'trim', yaw)
    b.box(T((0, 1.2+hb/2, 0)), (w, hb, d), 'stone', yaw)
    b.box(T((0, 1.2+hb*.5, 0)), (w+.3, .5, d+.3), 'trim', yaw)
    b.box(T((0, 1.2+hb+.4, 0)), (w+1.0, .8, d+1.0), 'trim', yaw)
    # Tall blind arches along the flanks and the rear.
    for sx in range(-int(w/2/4.4), int(w/2/4.4)+1):
        x = sx*4.4
        if abs(x) > w/2-2.5:
            continue
        b.box(T((x, 1.2+hb*.45, -d/2-.06)), (1.9, hb*.6, .12), 'dark', yaw)
    # The portico: eight columns under an entablature and a low pediment.
    front = d/2+3.6
    for k in range(8):
        cx = (k-3.5)*w/8.4
        b.tube(T((cx, 1.2, front)), T((cx, 1.2+hb, front)), .6, .5, 'trim', 10)
    b.box(T((0, 1.2+hb+.45, d/2+1.9)), (w*.98, .9, 4.2), 'trim', yaw)
    y0 = 1.2+hb+.9
    tri = [T((-w*.49, y0, front+.3)), T((w*.49, y0, front+.3)), T((0, y0+2.4, front+.3))]
    _face(b, tri, 'stone', kit.transform((0, 0, 1), (0, 0, 0), yaw))
    for sx in (-1, 1):
        slope = [T((sx*w*.49, y0, front+.3)), T((sx*w*.49, y0, d/2)), T((0, y0+2.4, d/2)), T((0, y0+2.4, front+.3))]
        _face(b, slope, 'roof', (0, 1, 0))
    for x in (-w*.3, 0, w*.3):
        door_w, door_h = (3.6, 6.4) if x == 0 else (2.4, 4.6)
        b.box(T((x, 1.2+door_h/2, d/2+.07)), (door_w, door_h, .12), 'dark', yaw)
        b.arch(T((x, 1.2, d/2+.35)), door_w+.4, door_h-door_w/2, .5, .7, yaw, 'trim', 10)
    # A stepped attic and a pale fluted dome over the hall of biers.
    b.box(T((0, 1.2+hb+1.4, 0)), (w*.7, 1.2, d*.7), 'stone', yaw)
    drum = min(w, d)*.3
    top = 1.2+hb+2.0
    b.tube(T((0, top, 0)), T((0, top+2.6, 0)), drum, drum, 'stone', 18)
    b.tube(T((0, top+2.6, 0)), T((0, top+3.0, 0)), drum+.35, drum+.35, 'trim', 18)
    _dome(b, T((0, top+3.0, 0)), drum*1.04, True)
    b.tube(T((0, top+3.0+drum, 0)), T((0, top+4.8+drum, 0)), .36, .08, 'trim', 6)
    return b


def statue(b, x, y, z, facing, k=1.0):
    """One of the images of men long dead: a cloaked figure on a plinth (k scales it)."""
    b.box((x, y+.7*k, z), (1.7*k, 1.4*k, 1.7*k), 'trim')
    b.box((x, y+1.5*k, z), (1.3*k, .2*k, 1.3*k), 'trim')
    b.box((x,y+.211*k,z),(1.91*k,.422*k,1.91*k),'trim')
    b.box((x,y+1.39*k,z),(1.85*k,.21*k,1.85*k),'trim')
    variant=int(abs(x*2+z))%12
    ancestor(b,(x,y+1.584*k,z),facing,1.53*k,variant,variant%3==0)


def _pyramid(b, cx, cz, y0, half, height, mat='roof'):
    apex = (cx, y0+height, cz)
    corners = [(cx-half, y0, cz-half), (cx+half, y0, cz-half), (cx+half, y0, cz+half), (cx-half, y0, cz+half)]
    for p, q in zip(corners, corners[1:]+corners[:1]):
        mid = ((p[0]+q[0])/2-cx, .5, (p[2]+q[2])/2-cz)
        _face(b, [p, q, apex], mat, mid)


def _urn(b, x, y, z):
    """A funerary urn on a pedestal."""
    b.box((x, y+.7, z), (1.2, 1.4, 1.2), 'trim')
    b.tube((x, y+1.4, z), (x, y+1.75, z), .32, .5, 'stone', 10)
    b.tube((x, y+1.75, z), (x, y+2.45, z), .5, .38, 'stone', 10)
    b.tube((x, y+2.45, z), (x, y+2.75, z), .26, .34, 'stone', 10)
    b.tube((x, y+2.75, z), (x, y+3.0, z), .2, .06, 'trim', 8)


def _closed_doors(b, x, y0, half, height, mat='wood', face=1):
    """Two shut leaves with iron bands, studs and ring handles; face is the side shown."""
    b.box((x, y0+height/2, 0), (.36, height, 2*half), mat)
    fx = x-face*.2
    b.box((fx, y0+height/2, 0), (.05, height, .12), 'metal')
    for yy in (y0+.9, y0+height*.42, y0+height*.78):
        b.box((fx, yy, 0), (.06, .24, 2*half-.1), 'metal')
    for zz in (-half*.55, half*.55):
        for yy in (y0+height*.2, y0+height*.6):
            b.box((fx, yy, zz), (.08, .16, .16), 'metal')
    for zz in (-.45, .45):
        b.tube((fx-face*.04, y0+height*.5, zz), (fx-face*.1, y0+height*.5, zz), .22, .22, 'metal', 8)


def fen_hollen(kit):
    """Fen Hollen, the Closed Door in the rear of the sixth wall, and the porter's house.

    ROTK V.4: "a door in the rearward wall of the sixth circle. Fen Hollen it was
    called, for it was kept ever shut save at times of funeral". The leaves are
    shut; the frontispiece faces the road to the Hallows.
    """
    b = kit.Batch()
    r_in, r_out = RADII[5]-WALL_T, RADII[5]
    y0, top = SIXTH_Y, SIXTH_Y+WALL_H[5]
    xin, xout = -r_in+.4, -r_out-.6
    xm, depth = (xin+xout)/2, xin-xout
    # The frame fills the gap left in the wall, around a 3.4 m doorway.
    for z0, z1 in ((-FEN_FRAME, -DOOR_HALF), (DOOR_HALF, FEN_FRAME)):
        b.box((xm, (y0-.1+top)/2, (z0+z1)/2), (depth, top-y0+.1, z1-z0), 'stone')
    b.box((xm, (y0+DOOR_H+top)/2, 0), (depth, top-y0-DOOR_H, 2*DOOR_HALF), 'stone')
    b.box((xm, top+.38, 0), (depth+.2, .8, 2*FEN_FRAME), 'trim')
    for z in (-4.6, -2.3, 0, 2.3, 4.6):
        b.box((xout+.25, top+1.75, z), (.7, 1.95, 1.5), 'stone')
    b.box((xm, y0+.03, 0), (depth, .06, 2*DOOR_HALF), 'paving')
    _closed_doors(b, -132.0, y0, DOOR_HALF, DOOR_H, 'wood', 1)
    _closed_doors(b, -132.0, y0, DOOR_HALF, DOOR_H, 'wood', -1)
    # The outer frontispiece: a stepped surround of dark stone, a carved lintel,
    # a blind arch with a dark tympanum, a hood and lamps; urns stand either side.
    for z, w in ((-2.15, .9), (2.15, .9)):
        b.box((xout-.25, y0+DOOR_H/2, z), (.5, DOOR_H, w), 'trim')
    for z in (-3.3, 3.3):
        b.box((xout-.55, y0+3.6, z), (1.1, 7.2, 1.2), 'trim')
        b.box((xout-.65, y0+7.35, z), (1.3, .3, 1.4), 'trim')
    b.box((xout-.35, y0+DOOR_H+.4, 0), (.7, .8, 5.4), 'trim')
    b.box((xout-.72, y0+DOOR_H+.42, 0), (.06, .32, 4.2), 'dark')
    b.box((xout-.12, y0+DOOR_H+1.85, 0), (.2, 2.1, 3.2), 'dark')
    b.arch((xout-.3, y0+DOOR_H+.8, 0), 3.4, 0, .5, .6, PI/2, 'trim', 12)
    b.box((xout-.6, y0+7.7, 0), (1.2, .45, 8.0), 'trim')
    b.box((xout-.4, y0+8.15, 0), (.8, .45, 5.6), 'stone')
    for z in (-3.9, 3.9):
        b.box((xout-.55, y0+4.6, z+(.9 if z > 0 else -.9)), (.6, .14, .14), 'metal')
        b.box((xout-.85, y0+4.3, z+(.9 if z > 0 else -.9)), (.4, .55, .4), 'glow')
    for z in (-6.4, 6.4):
        _urn(b, xout-2.2, ground_top(xout-2.2), z)
    # Inner face: a moulded frame toward the sixth circle.
    for z in (-2.5, 2.5):
        b.box((xin+.3, y0+2.9, z), (.6, 5.8, .8), 'trim')
    b.box((xin+.35, y0+DOOR_H+.45, 0), (.7, .7, 5.8), 'trim')
    # "A porter sat in a little house beside the way."
    lx, lz, w, d, hh = -122.0, -9.5, 6.4, 5.2, 4.4
    b.box((lx, y0+hh/2, lz), (w, hh, d), 'stone')
    b.box((lx, y0+hh+.15, lz), (w+.5, .3, d+.5), 'trim')
    rb = kit.Batch(); kit.roof(rb, w, d, 0, 1.8, True)
    b.append(rb, (lx, y0+hh+.3, lz))
    b.box((lx, y0+1.15, lz+d/2+.05), (1.2, 2.3, .1), 'dark')
    b.box((lx-1.9, y0+2.5, lz+d/2+.05), (.9, 1.1, .1), 'glow')
    b.box((lx+1.9, y0+2.5, lz+d/2+.05), (.9, 1.1, .1), 'dark')
    _lantern(b, lx+2.2, y0, lz+d/2+1.2, 2.6)
    return b


def lane(kit):
    """The winding road from Fen Hollen: paved, stepped, between walls and balusters."""
    b = kit.Batch()
    pts = lane_points(1.2)
    def at(p, o, y):
        x, _, z, tx, tz = p
        return (x-tz*o, y, z+tx*o)
    for j, (p, q) in enumerate(zip(pts, pts[1:])):
        yp, yq = p[1], q[1]
        _face(b, [at(p, -LANE_HALF, yp), at(p, LANE_HALF, yp), at(q, LANE_HALF, yq), at(q, -LANE_HALF, yq)],
              'paving', (0, 1, 0))
        n = (-p[4], p[3])
        for o in (-1, 1):
            out = (n[0]*o, 0, n[1]*o)
            back = (-out[0], 0, -out[2])
            a, c = o*LANE_HALF, o*(LANE_HALF+LANE_WALL)
            # The ancient walls stand on the ridge either side of the paving, their
            # outer faces running down into the rock ...
            _face(b, [at(p, a, yp+.85), at(p, c, yp+.85), at(q, c, yq+.85), at(q, a, yq+.85)], 'stone', (0, 1, 0))
            _face(b, [at(p, a, yp-1.3), at(p, a, yp+.85), at(q, a, yq+.85), at(q, a, yq-1.3)], 'stone', back, .95)
            _face(b, [at(p, c, yp-16), at(p, c, yp+.85), at(q, c, yq+.85), at(q, c, yq-16)], 'stone', out, .92)
            # ... and carry a handrail on many pillars.
            a, c = o*(LANE_HALF+.32), o*(LANE_HALF+.68)
            _face(b, [at(p, a, yp+1.75), at(p, c, yp+1.75), at(q, c, yq+1.75), at(q, a, yq+1.75)], 'trim', (0, 1, 0))
            _face(b, [at(p, a, yp+1.57), at(p, a, yp+1.75), at(q, a, yq+1.75), at(q, a, yq+1.57)], 'trim', back)
            _face(b, [at(p, c, yp+1.57), at(p, c, yp+1.75), at(q, c, yq+1.75), at(q, c, yq+1.57)], 'trim', out)
            _face(b, [at(p, a, yp+1.57), at(p, c, yp+1.57), at(q, c, yq+1.57), at(q, a, yq+1.57)], 'trim', (0, -1, 0))
            x, _, z = at(p, o*(LANE_HALF+.5), 0)
            b.box((x, yp+1.21, z), (.22, .72, .22), 'trim')
        # Broad steps: the road is steep, so its paving is a stepped ramp.
        if j % 2 == 0:
            b.box((p[0], yp+.04, p[2]), (2*LANE_HALF, .08, .32), 'trim', math.atan2(p[3], p[4]))
    # Piers with lamps along the way, alternating sides.
    for k, p in enumerate(pts[8:-6:17]):
        o = 1 if k % 2 else -1
        x, _, z = at(p, o*(LANE_HALF+.5), 0)
        b.box((x, p[1]+1.1, z), (1.0, 2.6, 1.0), 'stone')
        b.box((x, p[1]+2.5, z), (1.2, .25, 1.2), 'trim')
        _lantern(b, x, p[1]+2.6, z, 1.0)
    return b


def hallows_gate(kit):
    """The gate of the Hallows, shut across the ridge at the head of the Silent Street.

    The book names only Fen Hollen; this second, inner gate between twin pylons
    is reconstruction. Its bronze leaves are shut.
    """
    b = kit.Batch()
    x0, x1 = GATE_X-GATE_HALF_T, GATE_X+GATE_HALF_T
    inner = GATE_OPEN_HALF+6.8
    base, top = PAD_Y-26, RAMPART_WALK+1.4
    # The curtain between the pylons closes the ridge.
    for z0, z1 in ((-inner, -GATE_OPEN_HALF), (GATE_OPEN_HALF, inner)):
        b.box((GATE_X, (base+top)/2, (z0+z1)/2), (x1-x0, top-base, z1-z0), 'stone')
    b.box((GATE_X, (STREET_Y+GATE_OPEN_H+top)/2, 0), (x1-x0, top-STREET_Y-GATE_OPEN_H, 2*GATE_OPEN_HALF), 'stone')
    b.box((GATE_X, top+.3, 0), (x1-x0+.4, .6, 2*inner), 'trim')
    for k in range(int(2*inner/2.4)):
        z = -inner+1.2+k*2.4
        if abs(z) < 9.5:
            continue
        for x in (x0+.35, x1-.35):
            b.box((x, top+1.3, z), (.7, 1.4, 1.2), 'stone')
    b.box((GATE_X, STREET_Y-.05, 0), (x1-x0, .1, 2*GATE_OPEN_HALF), 'paving')
    _closed_doors(b, GATE_X, STREET_Y, GATE_OPEN_HALF, GATE_OPEN_H, 'verdigris', 1)
    _closed_doors(b, GATE_X, STREET_Y, GATE_OPEN_HALF, GATE_OPEN_H, 'verdigris', -1)
    # Twin pylons with stepped cornices and slate pyramids.
    for side in (-1, 1):
        cz = side*(GATE_OPEN_HALF+3.4)
        h0, h1 = base, RAMPART_WALK+8.0
        b.box((GATE_X, (h0+h1)/2, cz), (6.8, h1-h0, 6.8), 'stone')
        for y in (STREET_Y+.4, STREET_Y+GATE_OPEN_H+.6, h1-.3):
            b.box((GATE_X, y, cz), (7.3, .6, 7.3), 'trim')
        b.box((GATE_X, h1+.5, cz), (6.2, 1.0, 6.2), 'stone')
        _pyramid(b, GATE_X, cz, h1+1.0, 3.3, 5.2)
        b.tube((GATE_X, h1+6.0, cz), (GATE_X, h1+7.4, cz), .16, .05, 'trim', 6)
        for x, f in ((x0-.05, -1), (x1+.05, 1)):
            b.box((x, h1-3.0, cz), (.1, 2.2, .7), 'dark')
            b.box((x+f*.25, STREET_Y+4.5, cz-side*2.2), (.5, .14, .14), 'metal')
            b.box((x+f*.5, STREET_Y+4.2, cz-side*2.2), (.4, .55, .4), 'glow')
    # Both faces: an arch ring over the leaves and a carved lintel band.
    for x, f in ((x0, -1), (x1, 1)):
        b.arch((x+f*.3, STREET_Y+GATE_OPEN_H-GATE_OPEN_HALF, 0), 2*GATE_OPEN_HALF+.2, 0, .55, .6, PI/2, 'trim', 12)
        b.box((x+f*.3, STREET_Y+GATE_OPEN_H+1.6, 0), (.6, .7, 2*GATE_OPEN_HALF+2.4), 'trim')
        b.box((x+f*.62, STREET_Y+GATE_OPEN_H+1.6, 0), (.06, .3, 2*GATE_OPEN_HALF+1.2), 'dark')
    # Two kings in stone keep the gate on the side of the living.
    for z in (-9.0, 9.0):
        statue(b, x1+2.6, STREET_Y, z, PI/2)
    return b


def _band(b, pts, a, c, ylo, yhi, mat='stone', ends=True, shade=1):
    """A wall along a polyline of (x, z, nx, nz): from offset a to offset c along the normal."""
    for k, (p, q) in enumerate(zip(pts, pts[1:])):
        P = lambda r, o, y: (r[0]+r[2]*o, y, r[1]+r[3]*o)
        A = [P(p, a, ylo), P(p, c, ylo), P(p, c, yhi), P(p, a, yhi)]
        B = [P(q, a, ylo), P(q, c, ylo), P(q, c, yhi), P(q, a, yhi)]
        out = (p[2]*(1 if c > a else -1), 0, p[3]*(1 if c > a else -1))
        _face(b, [A[3], A[2], B[2], B[3]], mat, (0, 1, 0), shade)
        _face(b, [A[0], A[1], B[1], B[0]], mat, (0, -1, 0), shade)
        _face(b, [A[1], A[2], B[2], B[1]], mat, out, shade*.96)
        _face(b, [A[0], A[3], B[3], B[0]], mat, (-out[0], 0, -out[2]), shade*.9)
        if ends and k == 0:
            _face(b, A, mat, (p[0]-q[0], 0, p[1]-q[1]), shade)
        if ends and k == len(pts)-2:
            _face(b, B, mat, (q[0]-p[0], 0, q[1]-p[1]), shade)


def _street_line(x0, x1, step=1.5):
    """Centreline samples (x, z, nx, nz) of the ridge street, normal pointing south."""
    n = max(2, round(abs(x1-x0)/step))
    out = []
    for k in range(n+1):
        x = x0+(x1-x0)*k/n
        slope = street_z(x+.5)-street_z(x-.5)
        length = math.hypot(1.0, slope)
        out.append((x, street_z(x), -slope/length, 1/length))
    return out


def _wall_runs(side):
    """X spans of the street wall on one side, broken where a tomb platform opens."""
    gaps = sorted((x-w/2-1.0, x+w/2+1.0) for x, s, w, d, hb in TOMBS if s == side)
    runs, east = [], STREET_EAST+.3
    for lo, hi in reversed(gaps):
        if east > hi:
            runs.append((east, hi))
        east = lo
    runs.append((east, STREET_WEST+.6))
    return runs


def ridge_street(kit):
    """The Silent Street along the ridge: walls close on both sides, the tombs on
    platforms that jut from the ridge, and images of the dead along the walls."""
    b = kit.Batch()
    top = STREET_Y+RIDGE_WALL_RISE
    base = PAD_Y-16
    line = _street_line(STREET_EAST+.3, STREET_WEST-1.0)
    for p, q in zip(line, line[1:]):
        P = lambda r, o: (r[0]+r[2]*o, STREET_Y, r[1]+r[3]*o)
        _face(b, [P(p, -STREET_HALF), P(q, -STREET_HALF), P(q, STREET_HALF), P(p, STREET_HALF)], 'paving', (0, 1, 0), 1.12)
    for side in (-1, 1):
        for east, west in _wall_runs(side):
            pts = _street_line(east, west, 1.5)
            a, c = side*STREET_HALF, side*(STREET_HALF+RIDGE_WALL)
            _band(b, pts, a, c, base, top, 'stone')
            _band(b, pts, a-side*.12, c+side*.12, top, top+.22, 'trim', ends=True)
            # Buttresses step down the rock outside the wall.
            for x, z, nx, nz in pts[2:-2:6]:
                o = side*(STREET_HALF+RIDGE_WALL+.7)
                b.box((x+nx*o, (base+top-.6)/2, z+nz*o), (2.0, top-.6-base, 1.4), 'stone')
    # Tomb platforms: walled terraces off the ridge, each with its tomb, a
    # forecourt and cypresses at the back corners.
    for x, z, w, d, hb, yaw, (x0, x1, near, far) in tomb_sites():
        side = 1 if far > near else -1
        zc = street_z(x)
        low, high = PAD_Y-14, STREET_Y+1.4
        zf = far
        for xx in (x0+RIDGE_WALL/2, x1-RIDGE_WALL/2):
            # Each end wall starts at the street wall where the street runs past it.
            wall_from = street_z(xx)+side*(STREET_HALF+.2)
            b.box((xx, (low+high)/2, (wall_from+zf)/2), (RIDGE_WALL, high-low, abs(zf-wall_from)), 'stone')
            b.box((xx, high+.11, (wall_from+zf)/2), (RIDGE_WALL+.24, .22, abs(zf-wall_from)+.24), 'trim')
        zo = zf-side*RIDGE_WALL/2
        b.box((x, (low+high)/2, zo), (x1-x0, high-low, RIDGE_WALL), 'stone')
        b.box((x, high+.11, zo), (x1-x0+.24, .22, RIDGE_WALL+.24), 'trim')
        b.box((x, STREET_Y-.05, zc+side*(STREET_HALF+RIDGE_WALL+FORECOURT/2)), (w+1.2, .1, FORECOURT+RIDGE_WALL+.6), 'paving')
        b.append(tomb(kit, (x, PAD_Y, z), yaw, w, d, hb))
        for cx in (x0+2.3, x1-2.3):
            kit.tree(b, cx, PAD_Y, z, .5, 'cypress', int(-cx) % 3)
    # Images of men long dead stand against the walls between the platforms.
    for x, z in statue_sites():
        statue(b, x, STREET_Y, z, 0.0 if z < street_z(x) else PI, .7)
    _lantern(b, STREET_EAST-2.0, STREET_Y, street_z(STREET_EAST-2.0)-STREET_HALF+.4, 3.0)
    _lantern(b, STREET_EAST-2.0, STREET_Y, street_z(STREET_EAST-2.0)+STREET_HALF-.4, 3.0)
    return b


def west_rock(kit):
    """The broader rock at the foot of the mountain: the House of the Kings and,
    within its own wall, the House of the Stewards, round a paved court."""
    b = kit.Batch()
    x0, x1, z0, z1 = WEST_ROCK
    low, high = PAD_Y-16, STREET_Y+RIDGE_WALL_RISE
    for zz in (z0+RIDGE_WALL/2, z1-RIDGE_WALL/2):
        b.box(((x0+x1)/2, (low+high)/2, zz), (x1-x0, high-low, RIDGE_WALL), 'stone')
        b.box(((x0+x1)/2, high+.11, zz), (x1-x0+.24, .22, RIDGE_WALL+.24), 'trim')
    for za, zb in ((z0, -STREET_HALF-RIDGE_WALL), (STREET_HALF+RIDGE_WALL, z1)):
        b.box((x1-RIDGE_WALL/2, (low+high)/2, (za+zb)/2), (RIDGE_WALL, high-low, zb-za), 'stone')
        b.box((x1-RIDGE_WALL/2, high+.11, (za+zb)/2), (RIDGE_WALL+.24, .22, zb-za+.24), 'trim')
    b.box((x0+RIDGE_WALL/2, (low+high)/2, (z0+z1)/2), (RIDGE_WALL, high-low, z1-z0), 'stone')
    b.box(((x0+x1)/2, STREET_Y-.05, 0), (x1-x0-2*RIDGE_WALL, .1, 9.0), 'paving', 0, 1.12)
    x, z, w, d, hb, yaw = KINGS
    b.append(house_of_kings(kit, (x, PAD_Y, z), yaw, w, d, hb))
    x, z, w, d, hb, yaw = STEWARDS
    b.append(tomb(kit, (x, PAD_Y, z), yaw, w, d, hb, True))
    # "The Stewards had a House apart": a low wall round its plot, open to the court.
    sx0, sx1, sz0, sz1 = x-w/2-4, x+w/2+4, z-d/2-6.5, min(z+d/2+1.2, z1-RIDGE_WALL-.6)
    for (ax, az), (cx, cz) in (((sx0, sz0), (sx0, sz1)), ((sx1, sz0), (sx1, sz1)), ((sx0, sz1), (sx1, sz1))):
        b.box(((ax+cx)/2, STREET_Y+.7, (az+cz)/2), (abs(cx-ax)+.6, 1.4, abs(cz-az)+.6), 'stone')
    for xx in (sx0, sx1):
        b.box((xx, STREET_Y+1.6, sz0), (.9, 3.2, .9), 'trim')
        _lantern(b, xx, STREET_Y+3.2, sz0, .9)
    for cx, cz in ((x0+4, z0+4), (x1-4, z0+4), (x1-4, z1-4)):
        kit.tree(b, cx, PAD_Y, cz, .6, 'cypress', int(-cx) % 3)
    _lantern(b, x1-3.0, STREET_Y, -4.0, 3.2)
    _lantern(b, x1-3.0, STREET_Y, 4.0, 3.2)
    return b


def tomb_footprints():
    return [t[:6] for t in tomb_sites()]+[KINGS, STEWARDS]


def statue_sites():
    """Plinths against the street walls, clear of the openings to the platforms."""
    out = []
    for side in (-1, 1):
        for east, west in _wall_runs(side):
            n = int((east-west)/9)
            for k in range(1, n+1):
                x = east-(east-west)*k/(n+1)
                out.append((x, street_z(x)+side*(STREET_HALF-.55)))
    return out


def rath_dinen(kit):
    """Fen Hollen, the winding road and the Silent Street, walled along one ridge."""
    b = kit.Batch()
    b.append(fen_hollen(kit))
    b.append(lane(kit))
    b.append(hallows_gate(kit))
    b.append(ridge_street(kit))
    b.append(west_rock(kit))
    return b
