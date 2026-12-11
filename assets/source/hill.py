"""The Hill of Guard behind the city: fine relief, Rath Dinen and its bridge.

ROTK V.1 and V.7 put the Hallows behind the Citadel, reached from the sixth
circle through Fen Hollen. The film and the Weta environment show the tombs on
a broken rock ridge beside the Citadel, joined to the city by a tall arched
bridge over a ravine. This module reproduces that arrangement on the model's
northern flank while keeping the palace contact of revision 3019.10. The crags,
ravine, bridge and tombs are reconstruction; no source gives their dimensions.

The relief is sampled by a 4 m terrain patch around the hill (see city.py).
Builders receive a small kit of city helpers (Batch, transform,
surface_height), as architecture.py receives Batch.
World metres: +X east, +Y up, -Z north.
"""
import math
from landforms import terrain_noise
from circles import RADII, ARC

PI = math.pi
SIXTH_Y = round(213.36*5/6, 2)   # 177.8 m: the sixth circle and the Silent Street
PAD_Y = SIXTH_Y-.35              # terrain under the paving

# Relief fades in from the patch edges, so the 24 m terrain outside is unchanged.
PATCH_FADE = 70.0
RELIEF_TOP = 430.0               # ledges and couloirs stop below the upper shoulder

# The bridge keeps the established approach from the sixth circle (Fen Hollen).
BRIDGE_START = (-84.0, -101.0)
BRIDGE_END = (-160.0, -126.0)
BRIDGE_HALF = 4.0                # deck half-width
BRIDGE_DECK = 1.6                # deck thickness
BRIDGE_EAST_FACE = 6.0           # arch run along the deck, metres from the start
BRIDGE_WEST_FACE = 60.0
BRIDGE_ARCHES = 4
BRIDGE_PIER = 3.4
BRIDGE_LENGTH = 72.0             # deck length; the last metres rest on the knoll
ARCH_GROUND = 164.0              # highest ground beneath any arch

# A narrow ravine runs north-west between the city flank and the Hallows spur.
# (east, south, floor elevation); it opens onto the lower hill near the outer wall.
RAVINE = [(-100, -74, 168), (-121, -112, 118), (-150, -158, 92),
          (-205, -212, 58), (-262, -268, 18)]

# The spur's flat-topped outline. Its southern edge passes under the palace
# buttress, which rises above the street as the cliff behind the tombs.
SPUR_OUTLINE = [(-144, -100), (-147, -120), (-156, -138), (-178, -160), (-212, -179),
                (-262, -183), (-308, -177), (-348, -165), (-402, -151), (-470, -137),
                (-530, -122), (-530, -50), (-330, -56), (-200, -60), (-150, -66)]
STREET = [(-146.0, -121.7), (-166.0, -126.0), (-292.0, -126.0)]
STREET_HALF = 6.0

# Tombs: (east, south, width along the street, depth, body height, yaw).
# Yaw turns each portal toward the street; the House of the Stewards closes it.
TOMBS = [
    (-181, -146.5, 14, 15, 8.0, 0), (-207, -144.5, 12, 11, 7.0, 0),
    (-236, -150.0, 18, 20, 9.5, 0), (-268, -146.0, 13, 13, 7.5, 0),
    (-189, -106.0, 13, 14, 7.5, PI), (-218, -104.5, 16, 17, 8.5, PI),
    (-249, -107.0, 12, 12, 7.0, PI), (-274, -105.5, 14, 15, 8.0, PI),
]
STEWARDS = (-306.0, -126.0, 20, 24, 11.0, PI/2)


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def cone_height(radius, angle=PI):
    """The Hill of Guard envelope behind the circles.

    Right behind the level ends it continues the slope of circles one to six
    (revision 3019.14); further round it returns to the broader profile of the
    410 m city, which carries the Hallows spur and the shoulder.
    """
    cone = (RADII[0]-radius)*213.36/(RADII[0]-RADII[6])
    back = max(0.0, min(1.0, (angle-ARC-.02)/.23))*(410-radius)*213.36/324
    return min(213.36, max(0.0, cone, back))


def bridge_axis():
    (x0, z0), (x1, z1) = BRIDGE_START, BRIDGE_END
    length = math.hypot(x1-x0, z1-z0)
    return (x1-x0)/length, (z1-z0)/length


def bridge_point(s, offset=0.0):
    ux, uz = bridge_axis()
    return BRIDGE_START[0]+ux*s-uz*offset, BRIDGE_START[1]+uz*s+ux*offset


def bridge_arches():
    """(centre s, half span) for each arch between the abutment faces."""
    span = (BRIDGE_WEST_FACE-BRIDGE_EAST_FACE-(BRIDGE_ARCHES-1)*BRIDGE_PIER)/BRIDGE_ARCHES
    return [(BRIDGE_EAST_FACE+span/2+k*(span+BRIDGE_PIER), span/2) for k in range(BRIDGE_ARCHES)]


def _segment(px, pz, a, c):
    dx, dz = c[0]-a[0], c[1]-a[1]
    t = max(0.0, min(1.0, ((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz)))
    return math.hypot(px-a[0]-dx*t, pz-a[1]-dz*t), t


def _inside(poly, x, z):
    hit = False
    for (ax, az), (cx, cz) in zip(poly, poly[1:]+poly[:1]):
        if (az > z) != (cz > z) and x < ax+(z-az)*(cx-ax)/(cz-az):
            hit = not hit
    return hit


def spur_frame(x, z):
    """Signed distance to the spur outline (negative inside) and arc length along it."""
    best, run = None, 0.0
    for a, c in zip(SPUR_OUTLINE, SPUR_OUTLINE[1:]+SPUR_OUTLINE[:1]):
        d, t = _segment(x, z, a, c)
        length = math.hypot(c[0]-a[0], c[1]-a[1])
        if best is None or d < best[0]:
            best = (d, run+t*length)
        run += length
    return (-best[0] if _inside(SPUR_OUTLINE, x, z) else best[0]), best[1]


def spur_distance(x, z):
    return spur_frame(x, z)[0]


# Rock knolls beside the bridge landing and the Hallows gate: (east, south, height, radius).
KNOLL_CRAGS = [(-150, -108, 17, 8.5), (-160, -104, 11, 7), (-156, -135, 21, 9),
               (-171, -150, 13, 8), (-176, -102, 9, 6)]


def street_distance(x, z):
    return min(_segment(x, z, a, c)[0] for a, c in zip(STREET, STREET[1:]))


def tomb_footprints():
    return [*TOMBS, STEWARDS]


def _pad_distance(x, z, tomb, margin):
    tx, tz, w, d, _, yaw = tomb
    c, s = math.cos(yaw), math.sin(yaw)
    lx, lz = c*(x-tx)-s*(z-tz), s*(x-tx)+c*(z-tz)
    ex, ez = abs(lx)-w/2-margin, abs(lz)-d/2-margin
    return math.hypot(max(ex, 0), max(ez, 0))+min(max(ex, ez), 0)


def spur_top(x, z, sd, arc):
    """Rock knobs among level pads for the street, bridge landing and tombs."""
    base = PAD_Y+max(0.0, -330-x)*.3
    knobs = 15*max(0.0, terrain_noise(x/21+5, z/18-3))**1.4
    knobs += 5*max(0.0, terrain_noise(x/8+1, z/7))+2*terrain_noise(x/3.7, z/4.1)
    # A broken rim of pinnacles along the cliff edge.
    near = max(0.0, 1+sd/14)
    rim = near*(8+16*max(0.0, terrain_noise(arc/10+5, 2.3))**1.6+5*terrain_noise(arc/4.3, 7.7))
    for cx, cz, height, radius in KNOLL_CRAGS:
        d2 = ((x-cx)**2+(z-cz)**2)/(radius*radius)
        if d2 < 9:
            knobs += height*math.exp(-d2)*(1+.25*terrain_noise(x/2.9, z/3.1))
    h = base+max(0.0, knobs+rim)
    # Level pads: the street, a landing for the bridge and every tomb plinth.
    flat = smoothstep(0, 5, street_distance(x, z)-STREET_HALF-2.5)
    for tomb in tomb_footprints():
        flat = min(flat, smoothstep(0, 4.5, _pad_distance(x, z, tomb, 2.5)))
    if x > -336:
        h = PAD_Y+(h-PAD_Y)*flat
    return h


def spur_height(x, z):
    sd, arc = spur_frame(x, z)
    if sd > 170:
        return None
    # Jagged edge, then buttresses that stand out of the face further down.
    jag = 5.5*terrain_noise(x/23+4, z/19-2)+2.4*terrain_noise(x/7.5+9, z/8.5)
    buttress = 17*terrain_noise(arc/44+3, 1.7)+7*terrain_noise(arc/16+8, 4.1)
    edge = sd+jag*smoothstep(-12, 0, sd)-buttress*smoothstep(4, 34, sd)
    top = spur_top(x, z, min(sd, 0), arc)
    if edge <= 0 or street_distance(x, z) < STREET_HALF+2.5:
        return top  # The street and the bridge landing stay whole to the knoll's edge.
    # A cliff band 40-75 m high above a steep scree apron, cut by couloirs
    # and broken by narrow ledges.
    band = 57+18*terrain_noise(arc/70+1, 6.2)
    drop = 3.3*edge if 3.3*edge < band else band+1.2*(edge-band/3.3)
    couloir = (1-abs(terrain_noise(arc/14+2*terrain_noise(arc/60, 1.1), edge/95+3)))**4
    drop += couloir*min(14.0, edge*1.6)
    step = 15+5*terrain_noise(arc/37, 9.1)
    q = (drop+6*terrain_noise(arc/33, 2.2))/step
    ledged = (math.floor(q)+smoothstep(.25, .95, q-math.floor(q)))*step-6*terrain_noise(arc/33, 2.2)
    drop += (ledged-drop)*.55*smoothstep(8, 20, drop)
    return top-drop


def ravine_floor(x, z):
    """(distance to the ravine axis, floor height, side sign, axis fade)."""
    best = None
    for k, (a, c) in enumerate(zip(RAVINE, RAVINE[1:])):
        d, t = _segment(x, z, a, c)
        if best is None or d < best[0]:
            side = (c[0]-a[0])*(z-a[1])-(c[1]-a[1])*(x-a[0])
            best = (d, a[2]+(c[2]-a[2])*t, 1 if side > 0 else -1, k+t)
    return best


def hill_relief(x, z, h, fade=1.0):
    """Cliff bands, couloirs, the ravine and the Hallows spur on the hill."""
    if fade <= 0:
        return h
    radius = math.hypot(x, z)
    angle = abs(math.atan2(z, x))
    original = h
    if x < 0 and angle >= ARC:
        h = max(h, cone_height(radius, angle))
    # No relief right behind the Citadel: its rear corners stay at court level.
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
    spur = spur_height(x, z)
    if spur is not None:
        # The circles of revision 3019.14 end closer to the spur than the 410 m
        # city did. Below its level top (kept whole for a 4 m cell beyond the
        # outline) the spur's cliffs and scree keep to the circles' slope at the
        # line of the level ends and climb from there at about 1.8:1, so no rock
        # face stands over the lower circles.
        keep = smoothstep(6, 14, spur_distance(x, z))*smoothstep(STREET_HALF+2.5, STREET_HALF+8, street_distance(x, z))
        if keep > 0:
            beyond = radius*math.sin(max(0.0, min(angle-ARC, PI/2)))
            cap = cone_height(radius, ARC)+1.8*beyond+6*terrain_noise(x/21+5, z/19-3)
            spur += (min(spur, cap)-spur)*keep
        h = max(h, spur)
    # The ravine below the bridge cuts the spur's lower buttresses; its walls
    # are steep enough to leave the knoll and the city flank standing.
    d, floor, side, k = ravine_floor(x, z)
    open_mouth = smoothstep(0, .4, k)*(1-smoothstep(3.2, 4.0, k))
    if open_mouth > 0 and d < 80 and (spur is None or spur_distance(x, z) > 2) \
            and street_distance(x, z) > STREET_HALF+3:
        wall = 3.6 if side > 0 else 4.2
        cut = floor+max(0.0, d-5)*wall+2.5*terrain_noise(x/9, z/9)
        if cut < h:
            h += (cut-h)*open_mouth
    # A cutting keeps the deck clear at the city end; below the arches the
    # ground stays under their springing, and the knoll carries the landing.
    ux, uz = bridge_axis()
    s = (x-BRIDGE_START[0])*ux+(z-BRIDGE_START[1])*uz
    if -6 < s < BRIDGE_LENGTH+4:
        e = abs((x-BRIDGE_START[0])*-uz+(z-BRIDGE_START[1])*ux)-BRIDGE_HALF-4
        under = smoothstep(BRIDGE_EAST_FACE-2, BRIDGE_EAST_FACE+2, s)*(1-smoothstep(BRIDGE_WEST_FACE-2, BRIDGE_WEST_FACE+1, s))
        floor = PAD_Y-(PAD_Y-ARCH_GROUND)*under
        h = min(h, floor+max(0.0, e)*2.2)
    return original+(h-original)*fade


def _face(b, pts, mat, toward, shade=1):
    """Add a face, wound so its normal points along `toward`."""
    nx = ny = nz = 0.0
    for p, q in zip(pts, pts[1:]+pts[:1]):
        nx += (p[1]-q[1])*(p[2]+q[2]); ny += (p[2]-q[2])*(p[0]+q[0]); nz += (p[0]-q[0])*(p[1]+q[1])
    if nx*toward[0]+ny*toward[1]+nz*toward[2] < 0:
        pts = list(reversed(pts))
    b.face(pts, mat, shade)


def _dome(b, centre, radius, mat):
    x, y, z = centre
    for s in range(7):
        a, c = s*PI/14, (s+1)*PI/14
        b.tube((x, y+radius*math.sin(a), z), (x, y+radius*math.sin(c), z),
               radius*math.cos(a), radius*math.cos(c), mat, 16)


def tomb(kit, origin, yaw, w, d, hb, grand=False):
    """A domed house of the dead with its portal toward local +Z."""
    b = kit.Batch(); T = lambda p: kit.transform(p, origin, yaw)
    b.box(T((0, .5, 0)), (w+1.4, 1.0, d+1.4), 'trim', yaw)
    b.box(T((0, 1+hb/2, 0)), (w, hb, d), 'stone', yaw)
    b.box(T((0, 1+hb+.35, 0)), (w+.9, .7, d+.9), 'trim', yaw)
    b.box(T((0, 1+hb*.55, 0)), (w+.25, .45, d+.25), 'trim', yaw)
    drum = min(w, d)*.33
    top = 1+hb+.7
    b.tube(T((0, top, 0)), T((0, top+2.0, 0)), drum, drum, 'stone', 16)
    b.tube(T((0, top+2.0, 0)), T((0, top+2.4, 0)), drum+.3, drum+.3, 'trim', 16)
    _dome(b, T((0, top+2.4, 0)), drum*1.02, 'verdigris')
    b.tube(T((0, top+2.4+drum, 0)), T((0, top+3.9+drum, 0)), .32, .08, 'trim', 6)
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


def bridge(kit):
    """Four tall arches over the ravine, from Fen Hollen to the Hallows knoll."""
    b = kit.Batch()
    ux, uz = bridge_axis()
    side = (-uz, ux)
    top = SIXTH_Y-.06
    soffit_top = top-BRIDGE_DECK
    arches = bridge_arches()

    def ground(s):
        return min(kit.surface_height(*bridge_point(s, o)) for o in (-BRIDGE_HALF, 0, BRIDGE_HALF))-4

    def bottom(s):
        for c, r in arches:
            if abs(s-c) <= r:
                crown = soffit_top-1.3
                return crown-r+math.sqrt(max(0.0, r*r-(s-c)**2))
        return ground(s)

    def P(s, o, y):
        x, z = bridge_point(s, o)
        return (x, y, z)

    stations = {-3.0, BRIDGE_LENGTH}
    for c, r in arches:
        for j in range(17):
            stations.add(c-r*math.cos(PI*j/16))
    s = -3.0
    while s < BRIDGE_LENGTH:
        stations.add(round(s, 4)); s += 1.5
    stations = sorted(stations)
    for s0, s1 in zip(stations, stations[1:]):
        mid = (s0+s1)/2
        in_arch = any(abs(mid-c) < r for c, r in arches)
        y0 = bottom(s0) if in_arch else ground(mid)
        y1 = bottom(s1) if in_arch else ground(mid)
        for o, sign in ((-BRIDGE_HALF, -1), (BRIDGE_HALF, 1)):
            _face(b, [P(s0, o, y0), P(s1, o, y1), P(s1, o, top), P(s0, o, top)], 'stone',
                  (side[0]*sign, 0, side[1]*sign), .95)
        _face(b, [P(s0, -BRIDGE_HALF, y0), P(s1, -BRIDGE_HALF, y1), P(s1, BRIDGE_HALF, y1), P(s0, BRIDGE_HALF, y0)],
              'stone' if in_arch else 'rock', (0, -1, 0), .88)
        _face(b, [P(s0, -BRIDGE_HALF, top), P(s1, -BRIDGE_HALF, top), P(s1, BRIDGE_HALF, top), P(s0, BRIDGE_HALF, top)],
              'paving', (0, 1, 0))
    # Pier jambs: the faces between each opening and the pier beside it.
    for c, r in arches:
        for s, sign in ((c-r, 1), (c+r, -1)):
            spring = soffit_top-1.3-r
            low = ground(s)
            if low < spring:
                _face(b, [P(s, -BRIDGE_HALF, low), P(s, BRIDGE_HALF, low), P(s, BRIDGE_HALF, spring), P(s, -BRIDGE_HALF, spring)],
                      'stone', (ux*sign, 0, uz*sign), .9)
    for s in (-3.0, BRIDGE_LENGTH):
        sign = -1 if s < 0 else 1
        low = ground(s)
        _face(b, [P(s, -BRIDGE_HALF, low), P(s, BRIDGE_HALF, low), P(s, BRIDGE_HALF, top), P(s, -BRIDGE_HALF, top)],
              'stone', (ux*sign, 0, uz*sign), .9)
    yaw = math.atan2(ux, uz)
    length = BRIDGE_LENGTH+3
    centre_s = (BRIDGE_LENGTH-3)/2
    for o in (-BRIDGE_HALF+.3, BRIDGE_HALF-.3):
        # Parapets with a string course and voussoir trim over every arch.
        x, z = bridge_point(centre_s, o)
        b.box((x, top+.55, z), (.6, 1.1, length), 'stone', yaw)
        b.box((x, top+1.15, z), (.85, .2, length), 'trim', yaw)
        x, z = bridge_point(centre_s, o+(.35 if o > 0 else -.35))
        b.box((x, top-.7, z), (.35, .45, length), 'trim', yaw)
    for c, r in arches:
        x, z = bridge_point(c)
        b.arch((x, 0, z), 2*r, soffit_top-1.3-r, .9, 2*BRIDGE_HALF+.3, yaw+PI/2, 'trim', 14)
    # Fen Hollen: the gate from the sixth circle at the eastern end.
    x, z = bridge_point(1.5)
    for o in (-1, 1):
        px, pz = bridge_point(1.5, o*3.3)
        b.box((px, top+3.8, pz), (1.6, 7.6, 2.6), 'stone', yaw)
    b.arch((x, top, z), 5.2, 4.4, .9, 2.6, yaw, 'trim', 12)
    b.box((x, top+8.2, z), (2*BRIDGE_HALF+.6, 1.0, 3.0), 'trim', yaw)
    return b


def rath_dinen(kit):
    """The Silent Street on the spur: bridge, gate, paving and houses of the dead."""
    b = kit.Batch()
    b.append(bridge(kit))
    for a, c in zip(STREET, STREET[1:]):
        length = math.hypot(c[0]-a[0], c[1]-a[1])
        yaw = math.atan2(c[0]-a[0], c[1]-a[1])
        b.box(((a[0]+c[0])/2, SIXTH_Y-.05, (a[1]+c[1])/2), (2*STREET_HALF, .1, length+2*STREET_HALF*.6), 'paving', yaw)
    for x, z, w, d, hb, yaw in TOMBS:
        b.append(tomb(kit, (x, PAD_Y, z), yaw, w, d, hb))
        # Short paved path from the street to each portal.
        reach = abs(z+126)-d/2-STREET_HALF
        b.box((x, SIXTH_Y-.05, z+(d/2+reach/2)*(1 if yaw == 0 else -1)), (4, .1, reach+.6), 'paving')
    x, z, w, d, hb, yaw = STEWARDS
    b.append(tomb(kit, (x, PAD_Y, z), yaw, w, d, hb, True))
    # The Hallows gate stands on the knoll where the bridge lands.
    (ax, az), (cx, cz) = STREET[0], STREET[1]
    length = math.hypot(cx-ax, cz-az)
    dx, dz = (cx-ax)/length, (cz-az)/length
    gx, gz = ax+dx*12, az+dz*12
    yaw = math.atan2(dx, dz)
    b.arch((gx, SIXTH_Y, gz), 9, 6.0, 1.3, 3.6, yaw, 'trim', 16)
    for o in (-1, 1):
        b.box((gx-dz*o*5.4, SIXTH_Y+5.6, gz+dx*o*5.4), (2.2, 11.2, 3.6), 'stone', yaw)
    b.box((gx, SIXTH_Y+11.7, gz), (13.2, 1.2, 4.2), 'trim', yaw)
    return b
