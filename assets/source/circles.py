"""Circles one to five, revision 3019.14: layout, walls, gates, ramps, stairs,
streets and terraced houses.

Levels are indexed from 0 (the first circle) to 6 (the Citadel). Ramp i (1..5)
climbs terrace i-1 against the face of wall i up to gate i. Builders receive the
geometry class and small helpers from city.py, as in architecture.py, so this
module has no exporter dependency. Evidence and the reconstruction decisions are
recorded in docs/REFERENCE-SPECIFICATION.md.
"""
import math
from street import frontage
import random
from functools import lru_cache
from landforms import terrain_noise

PI = math.pi
TAU = 2*PI

# Circles two to five were fitted to the film arrival frame and the Weta front
# photograph with the book's heights fixed (3019.14). Since revision 3019.17 the
# first circle is the widest, of several streets, as the book has it: the
# enemy's fire fell within it (ROTK V.4). The first wall moves from 280 m to
# 316 m; diameter : court height becomes 2.96 : 1. See REFERENCE-SPECIFICATION.md.
RADII = [316, 244, 212, 184, 158, 134, 86]
HEIGHTS = [round(213.36*i/6, 2) for i in range(7)]
# Book V.1: the Great Gate faces east, "the next faced half south, and the third
# half north, and so to and fro upwards". The exact angles are reconstruction.
GATES = [0, .66, -.70, .74, -.70, .66, 0]
ARC = 2.28
# Since revision 3019.17 the sixth circle and the Citadel close behind the Citadel
# (Fen Hollen is "in the rearward wall of the sixth circle", ROTK V.4); circles one
# to five still end against the Hill of Guard at +-ARC.
FULL_RING = 5
FEN_HOLLEN = PI
FEN_GAP = 4.0     # metres either side of Fen Hollen left to its frame (hill.py)
WALL_H = [15.5]+[8.4]*6
WALL_T = 4.0
WALL_WALK = .78
# The prow divides "all the circles of the City save the first" (Book V.1). Its
# keel foot stands on the first circle in front of the second wall; the Citadel
# approach keeps the 3019.13 sections west of X=145.
SPUR_SECTIONS = [(-70, 43.92), (30, 37), (145, 29), (200, 20), (232, 10), (247, .7)]


def radial(r, a, y):
    return (r*math.cos(a), y, r*math.sin(a))


def level_arc(i):
    """Plan angles spanned by level i: the full ring from the sixth circle up."""
    return (-PI, PI) if i >= FULL_RING else (-ARC, ARC)


def near_fen_hollen(i, a, metres):
    """True on the sixth wall within `metres` of Fen Hollen."""
    return i == FULL_RING and abs((a-FEN_HOLLEN+PI) % TAU-PI)*RADII[i] < metres


def spur_width(x, y):
    for (a, w), (c, ww) in zip(SPUR_SECTIONS, SPUR_SECTIONS[1:]):
        if a <= x <= c:
            taper = max(0, 1-y/213.36)
            crags = (terrain_noise(x/23+y*.015, y/37)*6.2+terrain_noise(x/8, y/14)*1.7)*math.sin(PI*max(0, min(1, y/213.36)))
            return max(.5, w+(ww-w)*(x-a)/(c-a)+8*taper+crags)
    return 0


def in_prow(x, z, y, margin):
    return SPUR_SECTIONS[0][0]-margin <= x <= SPUR_SECTIONS[-1][0]+margin and abs(z) < spur_width(min(max(x, SPUR_SECTIONS[0][0]), SPUR_SECTIONS[-1][0]), y)+margin


# Terrace cross-section for circles 1-5: house row against the outer wall, the
# street, and a row backing onto the next wall's face (the ramp takes its place).
D_IN = [12, 10, 9, 9, 9]
D_OUT = [9, 8, 7, 6, 5]
BACK = .2


def inner_back(k):
    return RADII[k+1]+BACK


def outer_back(k):
    return RADII[k]-WALL_T-BACK


def inner_front(k):
    return inner_back(k)+D_IN[k]


def outer_front(k):
    return outer_back(k)-D_OUT[k]


# The first circle carries a double row of houses, back to back, between an outer
# and an inner street: (radius of the shared back, depth of each half).
MID_ROWS = {0: (280.7, 12.0)}
# Radial lanes cut the double row; the paved avenue from the Great Gate keeps clear.
LANES = tuple(j*.25 for j in range(-9, 10) if j)
AVENUE_HALF = 9.0


def mid_rows(k):
    return ('mid_out', 'mid_in') if k in MID_ROWS else ()


def row_frame(k, row):
    """(back radius, depth, facing) of a row; facing +1 fronts face outward."""
    if row == 'inner':
        return inner_back(k), D_IN[k], 1
    if row == 'outer':
        return outer_back(k), D_OUT[k], -1
    spine, depth = MID_ROWS[k]
    return (spine+.1, depth, 1) if row == 'mid_out' else (spine-.1, depth, -1)


def row_front(k, row):
    rb, depth, facing = row_frame(k, row)
    return rb+facing*depth


def street_radius(k):
    """The street a circle's main way follows: next to the inner row."""
    if k >= 5:
        return (RADII[5]+RADII[6])/2
    if k in MID_ROWS:
        return (inner_front(k)+row_front(k, 'mid_in'))/2
    return (inner_front(k)+outer_front(k))/2


def street_width(k):
    if k >= 5:
        return 10.0
    if k in MID_ROWS:
        return row_front(k, 'mid_in')-inner_front(k)
    return outer_front(k)-inner_front(k)


def outer_streets(k):
    """Further ring streets of a circle: (radius, width)."""
    if k not in MID_ROWS:
        return []
    a, c = row_front(k, 'mid_out'), outer_front(k)
    return [((a+c)/2, c-a)]


# Ramps hug the face of the wall they climb. Each runs back from its gate towards
# the rear of the circle, so the way turns "first this way and then that".
RAMP_HALF = 4.0
RAMP_PARAPET = .6
RAMP_FOOT = 2.14
LANDING = 8.0
STEP_GRADE = .12
RISER = .16


def side(i):
    return 1 if GATES[i] > 0 else -1


def ramp_radius(i):
    return RADII[i]+.05+RAMP_HALF


def ramp_angles(i):
    """Foot, landing start and landing end of ramp i, as plan angles."""
    s, rc = side(i), ramp_radius(i)
    return s*RAMP_FOOT, GATES[i]+s*LANDING/rc, GATES[i]-s*LANDING/rc


def ramp_plan(i, t):
    foot, land, _ = ramp_angles(i)
    a = foot+(land-foot)*t
    rc = ramp_radius(i)
    return rc*math.cos(a), rc*math.sin(a)


def ramp_length(i):
    foot, land, _ = ramp_angles(i)
    return abs(land-foot)*ramp_radius(i)


def ramp_grade(i):
    return (HEIGHTS[i]-HEIGHTS[i-1])/ramp_length(i)


def ramp_span(i):
    foot, _, end = ramp_angles(i)
    return tuple(sorted((foot, end)))


def ramp_surface(i, angle):
    """Paving height of ramp i at a plan angle, or None beside it."""
    foot, land, _ = ramp_angles(i)
    lo, hi = ramp_span(i)
    if not lo <= angle <= hi:
        return None
    t = (angle-foot)/(land-foot)
    return HEIGHTS[i] if t >= 1 else HEIGHTS[i-1]+(HEIGHTS[i]-HEIGHTS[i-1])*t


# Paired stair flights climb each tier wall to a postern, opposite the ramp: the
# diagonal flights on the Weta collectible's wall faces. Positions are reconstruction.
STAIR_CENTRE = 1.45
STAIR_HALF = 1.3
STAIR_RISE, STAIR_TREAD = .19, .245
STAIR_LANDINGS = 2
LANDING_RUN = 2.4
TOP_RUN = 5.0


def stair_side(k):
    return -side(k+1)


def stair_radius(k):
    return RADII[k+1]+.05+STAIR_HALF


def flight_run(k):
    rise = HEIGHTS[k+1]-HEIGHTS[k]
    return rise/STAIR_RISE*STAIR_TREAD+STAIR_LANDINGS*LANDING_RUN


def stair_angles(k):
    """(centre, half span) of the paired stair that climbs wall k+1 from terrace k."""
    r = stair_radius(k)
    return stair_side(k)*STAIR_CENTRE, (flight_run(k)+TOP_RUN/2)/r


def postern_angle(i):
    """Angle where the paired stair on terrace i-1 enters circle i."""
    return stair_angles(i-1)[0]


# Short flights from each street to its outer wall walk.
WALK_STAIR_ANGLE = 1.22
WALK_STAIR_HALF = 1.1


def walk_stair_run(k):
    return (WALL_H[k]+WALL_WALK)/STAIR_RISE*STAIR_TREAD


def walk_stairs(k):
    """(angle of the foot, direction of climb) on terrace k; flights climb away from the gate."""
    return [(s*WALK_STAIR_ANGLE, s) for s in (-1, 1)]


def round_towers(i):
    """Round towers on wall i (1..5), clear of its ramp, stair and the prow."""
    s = side(i)
    return [-s*.52, -s*2.02]


def first_wall_towers():
    r = RADII[0]
    out = []
    for j in range(-40, 41):
        s = j*48.0
        a = s/r
        if abs(s) < 40 or abs(a) > ARC-.06:
            continue
        out.append(a)
    return out


MARKET = (2, .17, .66)   # circle, angular span on its southern side


def gate_half(i):
    return (19.2 if i == 0 else 11.6)/RADII[i]


# ---------------------------------------------------------------------------
# Reservations shared by the house rows, towers and street furniture.

def spans_for(k, row):
    """Angular spans on terrace k where a row may not build."""
    spans = []
    if row == 'inner':
        r = inner_back(k)
        lo, hi = ramp_span(k+1)
        m = 3/ramp_radius(k+1)
        if side(k+1) > 0:
            spans.append((lo-m, ARC+1))
        else:
            spans.append((-ARC-1, hi+m))
        c, half = stair_angles(k)
        spans.append((c-half-2.5/r, c+half+2.5/r))
        for a in round_towers(k+1):
            spans.append((a-7.5/r, a+7.5/r))
    elif row in ('mid_out', 'mid_in'):
        r = MID_ROWS[k][0]
        spans.append((GATES[k]-AVENUE_HALF/r, GATES[k]+AVENUE_HALF/r))
        for a in LANES:
            spans.append((a-3.0/r, a+3.0/r))
    else:
        r = outer_back(k)
        g, half = GATES[k], (26 if k == 0 else 18)/r
        spans.append((g-half, g+half))
        if k >= 1:
            c = postern_angle(k)
            spans.append((c-6/r, c+6/r))
        for a, d in walk_stairs(k):
            run = walk_stair_run(k)
            lo, hi = sorted((a, a+d*run/r))
            spans.append((lo-1.5/r, hi+1.5/r))
        if k == MARKET[0]:
            spans.append((MARKET[1]-2/r, MARKET[2]+2/r))
    return spans


def blocked(k, row, a0, a1, rr0, rr1):
    """True if a footprint between angles a0..a1 and radii rr0..rr1 is reserved."""
    if a0 < -ARC+.05 or a1 > ARC-.05:
        return True
    for lo, hi in spans_for(k, row):
        if a1 > lo and a0 < hi:
            return True
    h = HEIGHTS[k]
    for a in (a0, (a0+a1)/2, a1):
        for rr in (rr0, rr1):
            x, z = rr*math.cos(a), rr*math.sin(a)
            if in_prow(x, z, h+4, 6.5):
                return True
    return False


# ---------------------------------------------------------------------------
# Terraced houses: modular kits keyed by width, depth, storeys and style.

WIDTHS = (5.6, 6.8, 8.0, 9.2, 10.6, 12.0)
GROUND = 4.2
STOREY = 3.3
ROOFS = ('flat_dark', 'flat_crenel', 'hip', 'dome', 'turret', 'terrace', 'flat_dark', 'hip')


def kit_height(floors):
    return GROUND+STOREY*(floors-1)


def roof_kind(style):
    return ROOFS[style % len(ROOFS)]


def ground_kind(style):
    return ('arcade', 'door', 'carriage')[(style//2) % 3]


def kit_total_height(floors, style, w, d):
    h = kit_height(floors)
    kind = roof_kind(style)
    if kind == 'hip':
        return h+.24*min(w, d)+.4
    if kind == 'dome':
        return h+1.4+min(w, d)*.3+1.2
    if kind == 'turret':
        return h+4.6
    return h+2.2


def house_facade(b, width, height, origin, yaw, openings, transform):
    """A wall cut by recessed openings: thin sills, hood moulds and arched heads."""
    ys = sorted(set([0, height]+[o[t] for o in openings for t in (2, 3)]))
    q = lambda pts, mat='stone', shade=1: b.face([transform(p, origin, yaw) for p in pts], mat, shade)
    for y1, y2 in zip(ys, ys[1:]):
        left = -width/2
        gaps = sorted((a,c) for a,c,lo,hi,_ in openings if lo <= y1 and hi >= y2)
        for right, end in gaps+[(width/2, width/2)]:
            if right > left:
                q([(left,y1,0),(right,y1,0),(right,y2,0),(left,y2,0)])
            left = end
    for x1, x2, y1, y2, mat in openings:
        depth = .38 if mat in ('dark', 'glow') else .25
        q([(x1, y1, -depth), (x2, y1, -depth), (x2, y2, -depth), (x1, y2, -depth)], mat, .8)
        q([(x1, y1, 0), (x1, y1, -depth), (x1, y2, -depth), (x1, y2, 0)], 'trim', .92)
        q([(x2, y1, -depth), (x2, y1, 0), (x2, y2, 0), (x2, y2, -depth)], 'trim', .92)
        q([(x1, y2, -depth), (x2, y2, -depth), (x2, y2, 0), (x1, y2, 0)], 'trim', .85)
        q([(x1, y1, 0), (x2, y1, 0), (x2, y1, -depth), (x1, y1, -depth)], 'trim')
        if mat in ('dark', 'glow'):
            if y1 > .5:
                b.box(transform(((x1+x2)/2, y1-.05, .06), origin, yaw), (x2-x1+.2, .1, .14), 'trim', yaw)
            b.box(transform(((x1+x2)/2, y2+.07, .05), origin, yaw), (x2-x1+.24, .13, .1), 'trim', yaw)
            mid = (x1+x2)/2
            shoulder = y2-(x2-x1)*.5
            q([(x1, shoulder, -depth+.01), (mid-(x2-x1)*.18, y2, -depth+.01), (x1, y2, -depth+.01)], 'stone')
            q([(mid+(x2-x1)*.18, y2, -depth+.01), (x2, shoulder, -depth+.01), (x2, y2, -depth+.01)], 'stone')
            if x2-x1 > 1.0:
                b.box(transform((mid, (y1+shoulder)/2, -depth+.08), origin, yaw), (.09, shoulder-y1, .1), 'trim', yaw)


def house_kit(Batch, w, d, floors, style, back, detail, *, facade, transform, roof):
    """A terraced house: street front at +z, back at -z, party walls at +/-x."""
    b = Batch()
    h = kit_height(floors)
    rng = random.Random(int(w*10)*1000003+int(d*10)*1009+floors*97+style*13+int(back))
    kind = roof_kind(style)
    paired = style % 5 in (1, 3)
    loggia = floors >= 3 and style % 7 == 2
    balcony = floors >= 3 and style % 4 == 1
    cols = max(1, round(w/2.7))

    def upper_openings(with_loggia):
        openings = []
        for k in range(1, floors):
            y0 = GROUND+STOREY*(k-1)+.85
            top = k == floors-1
            if top and with_loggia:
                openings.append((-w*.36, w*.36, y0-.15, y0+2.25, 'dark'))
                continue
            ww, wh = (1.15, 2.1) if k == 1 else (.8, 1.25) if top and floors > 3 else (.95, 1.75)
            for j in range(cols):
                cx = (j+.5)*w/cols-w/2
                mat = 'glow' if rng.random() < .07 else 'dark'
                if paired and ww > .9 and w/cols > 2.3:
                    openings.append((cx-.62, cx-.08, y0, y0+wh, mat))
                    openings.append((cx+.08, cx+.62, y0, y0+wh, mat))
                else:
                    openings.append((cx-ww/2, cx+ww/2, y0, y0+wh, mat))
        return openings

    if detail:
        front = upper_openings(loggia)
        g = ground_kind(style)
        if g == 'arcade':
            n = max(1, round(w/3.0))
            bay = w/n
            aw = min(2.4, bay-.9)
            for j in range(n):
                cx = (j+.5)*bay-w/2
                front.append((cx-aw/2, cx+aw/2, 0, 3.35, 'dark'))
        elif g == 'door':
            front.append((-.85, .85, 0, 2.8, 'wood'))
            if w >= 6.8:
                for sx in (-1, 1):
                    front.append((sx*w*.3-.45, sx*w*.3+.45, 1.3, 2.75, 'dark'))
        else:
            front.append((-1.45, 1.45, 0, 3.5, 'wood'))
        house_facade(b, w, h, (0, 0, d/2), 0, front, transform)
        if back:
            house_facade(b, w, h, (0, 0, -d/2), PI, upper_openings(False), transform)
        else:
            b.face([(w/2, 0, -d/2), (-w/2, 0, -d/2), (-w/2, h, -d/2), (w/2, h, -d/2)], 'stone')
        for sx in (-1, 1):
            if d >= 8 and floors >= 3:
                side_open = [(-.45, .45, GROUND+STOREY*(k-1)+.85, GROUND+STOREY*(k-1)+2.45, 'dark')
                             for k in range(2, floors)]
                house_facade(b, d, h, (sx*w/2, 0, 0), sx*PI/2, side_open, transform)
            else:
                pts = [(sx*w/2, 0, d/2), (sx*w/2, 0, -d/2), (sx*w/2, h, -d/2), (sx*w/2, h, d/2)]
                b.face(pts if sx > 0 else list(reversed(pts)), 'stone')
        # Plinth, string courses at each floor and a corbelled cornice.
        frontage(b, w, d, h, style, front, rng)
        left = -w/2
        for right,end in sorted((a,c) for a,c,y,_,_ in front if y == 0)+[(w/2,w/2)]:
            if right > left:
                b.box(((left+right)/2,.23,d/2+.07),(right-left,.5,.18),'trim',shade=.77)
            left = end
        for k in range(1, floors):
            y = GROUND+STOREY*(k-1)-.06
            b.box((0, y, d/2+.1), (w+.08, .22, .26), 'trim')
            if back:
                b.box((0, y, -d/2-.1), (w+.08, .22, .26), 'trim')
        b.box((0, h-.05, d/2+.22), (w+.3, .42, .5), 'trim')
        if back:
            b.box((0, h-.05, -d/2-.22), (w+.3, .42, .5), 'trim')
        if detail and floors >= 3:
            for j in range(max(2, round(w/1.6))):
                x = -w/2+(j+.5)*w/max(2, round(w/1.6))
                b.box((x, h-.42, d/2+.3), (.3, .32, .42), 'trim')
        if balcony:
            y = GROUND-.05
            bw = min(w-1.0, max(2.4, w*.6))
            b.box((0, y, d/2+.5), (bw, .24, 1.0), 'trim')
            b.box((0, y+.21, d/2+.95), (bw, .19, .16), 'stone')
            count = round(bw/.32)
            for j in range(count+1):
                x = (j/count-.5)*bw
                b.box((x,y+.63,d/2+.95),(.084,.72,.084),'metal')
            for side in (-1,1):
                b.box((side*bw/2,y+1.02,d/2+.5),(.12,.12,.98),'trim')
            b.box((0, y+1.02, d/2+.95), (bw+.1, .1, .2), 'trim')
            for x in (-bw/2+.2, bw/2-.2):
                b.box((x, y-.35, d/2+.3), (.25, .5, .5), 'trim')
        if loggia:
            y0 = GROUND+STOREY*(floors-2)+.7
            for x in [-w*.36+(w*.72)*j/4 for j in range(5)]:
                b.box((x, y0+1.15, d/2-.18), (.26, 2.3, .26), 'trim')
    else:
        b.box((0, h/2, 0), (w, h, d), 'stone')
        for k in range(1, floors):
            y = GROUND+STOREY*(k-1)+.85
            for j in range(cols):
                cx = (j+.5)*w/cols-w/2
                for zz, sign in ((d/2+.02, 1), (-d/2-.02, -1)):
                    if sign < 0 and not back:
                        continue
                    pts = [(cx-.45, y, zz), (cx+.45, y, zz), (cx+.45, y+1.6, zz), (cx-.45, y+1.6, zz)]
                    b.face(pts if sign > 0 else list(reversed(pts)), 'dark')
        b.box((0, 1.7, d/2+.02), (w*.7, 3.0, .04), 'dark')

    # Roofs: mostly flat with parapets and terraces, low lead hips, small domes.
    if kind in ('flat_dark', 'flat_crenel', 'dome', 'turret', 'terrace'):
        pale = kind in ('flat_crenel', 'terrace')
        b.box((0, h+.12, 0), (w+.1, .24, d+.1), 'paving' if pale else 'roof')
        if detail:
            for zz in (-d/2+.25, d/2-.25):
                b.box((0, h+.65, zz), (w, 1.1, .5), 'stone')
                b.box((0, h+1.25, zz), (w+.15, .14, .62), 'trim')
            for xx in (-w/2+.25, w/2-.25):
                b.box((xx, h+.65, 0), (.5, 1.1, d-1.0), 'stone')
            if kind == 'flat_crenel':
                n = max(2, round(w/2.2))
                for j in range(n):
                    x = -w/2+(j+.5)*w/n
                    b.box((x, h+1.75, d/2-.25), (w/n*.55, .9, .5), 'stone')
        else:
            b.box((0, h+.65, 0), (w, 1.1, d), 'stone')
        if kind == 'dome':
            rr = min(w, d)*.3
            b.tube((0, h, -d*.08), (0, h+1.4, -d*.08), rr+.25, rr+.25, 'stone', 12 if detail else 8)
            b.tube((0, h+1.35, -d*.08), (0, h+1.55, -d*.08), rr+.45, rr+.45, 'trim', 12 if detail else 8)
            bands = 6 if detail else 3
            for j in range(bands):
                a0, a1 = j*PI/2/bands, (j+1)*PI/2/bands
                b.tube((0, h+1.5+rr*math.sin(a0), -d*.08), (0, h+1.5+rr*math.sin(a1), -d*.08),
                       rr*math.cos(a0), rr*math.cos(a1), 'patina', 12 if detail else 8)
            b.tube((0, h+1.5+rr, -d*.08), (0, h+1.5+rr+1.1, -d*.08), .14, .04, 'trim', 6)
        elif kind == 'turret':
            tx, tz = w/2-1.6, -d/2+1.6
            b.box((tx, h+2.0, tz), (2.8, 4.0, 2.8), 'stone')
            b.box((tx, h+4.05, tz), (3.2, .3, 3.2), 'trim')
            if detail:
                b.box((tx, h+2.4, tz+1.42), (.7, 1.4, .06), 'dark')
                b.box((tx-1.42, h+2.4, tz), (.06, 1.4, .7), 'dark')
            b.tube((tx, h+4.2, tz), (tx, h+5.6, tz), 2.15, .05, 'roof', 4)
        elif kind == 'terrace' and detail:
            px = w/2-.6
            for xx in (-px, px):
                for zz in (-d*.1, -d*.42):
                    b.box((xx, h+1.4, zz), (.28, 2.4, .28), 'trim')
            b.box((0, h+2.7, -d*.26), (w-.6, .22, d*.4), 'roof')
    else:
        rise = .24*min(w, d)
        b.box((0, h+.12, 0), (w+.2, .24, d+.2), 'trim')
        roof(b, w, d, h+.2, rise, True, 'roof_warm' if style % 9 == 6 else 'roof')
        if detail and floors >= 3 and w >= 8:
            b.box((w*.25, h+rise*.6, -d*.2), (.9, 2.6+rise*.4, .9), 'stone')
            b.box((w*.25, h+rise*.6+1.4+rise*.2, -d*.2), (1.1, .25, 1.1), 'trim')
    return b


def square_tower(Batch, s, height, cap, detail=True):
    """Slender square tower raised against a tier wall, as on the collectible."""
    b = Batch()
    b.box((0, height/2, 0), (s, height, s), 'stone')
    if detail:
        for y in range(7, int(height-4), 7):
            b.box((0, y, 0), (s+.24, .3, s+.24), 'trim')
            for k in range(4):
                a = k*PI/2
                if math.cos(a) < -.5:
                    continue  # the back face stands against the wall
                ox, oz = math.sin(a)*(s/2+.02), math.cos(a)*(s/2+.02)
                b.box((ox, y+2.4, oz), (.36 if abs(oz) > .1 else .08, 2.2, .08 if abs(oz) > .1 else .36), 'dark')
    # Corbelled, machicolated head with merlons.
    b.box((0, height-.35, 0), (s+.5, .5, s+.5), 'trim')
    b.box((0, height+.6, 0), (s+1.2, 1.4, s+1.2), 'stone')
    b.box((0, height+1.33, 0), (s+1.35, .16, s+1.35), 'trim')
    if detail:
        for k in range(4):
            for j in range(3):
                off = (j-1)*(s+1.2)/3
                a = k*PI/2
                cx, cz = math.sin(a)*(s/2+.35)+math.cos(a)*off, math.cos(a)*(s/2+.35)-math.sin(a)*off
                b.box((cx, height+1.95, cz), (.95, 1.1, .95), 'stone')
                b.box((math.sin(a)*(s/2+.35)+math.cos(a)*off*.8, height-.85, math.cos(a)*(s/2+.35)-math.sin(a)*off*.8),
                      (.42, .6, .42), 'trim')
    top = height+1.3
    if cap == 'dome':
        rr = s*.36
        b.tube((0, top, 0), (0, top+1.6, 0), rr+.2, rr+.2, 'stone', 12)
        for j in range(6):
            a0, a1 = j*PI/12, (j+1)*PI/12
            b.tube((0, top+1.6+rr*math.sin(a0), 0), (0, top+1.6+rr*math.sin(a1), 0),
                   rr*math.cos(a0), rr*math.cos(a1), 'patina', 12)
        b.tube((0, top+1.6+rr, 0), (0, top+2.9+rr, 0), .15, .04, 'trim', 6)
    elif cap == 'pyramid':
        b.tube((0, top, 0), (0, top+s*.8, 0), s*.72, .05, 'roof', 4)
    return b


# ---------------------------------------------------------------------------
# Row layout: houses and towers on terraces 0-4.

def _choose(rng, k, row, previous=None):
    if row == 'inner':
        choices = (3, 4, 4, 5, 5, 6) if k < 4 else (3, 4, 4, 5)
    elif row in ('mid_out', 'mid_in'):
        choices = (3, 3, 4, 4, 5)
    else:
        choices = (3, 4, 4, 5) if k == 0 else (2, 3, 3, 4, 4)
    floors = rng.choice(choices)
    if floors == previous and rng.random() < .7:
        # Neighbours rarely share a cornice line.
        floors += rng.choice((-1, 1))
        floors = min(max(floors, min(choices)), max(choices))
    w = rng.choices(WIDTHS, weights=(0, 1, 3, 4, 4, 3) if row.startswith('mid') else (2, 4, 5, 4, 3, 1))[0]
    return w, floors, rng.randrange(24)


def row_layout(k, row):
    """Houses and towers for one row of terrace k, ordered around the circle."""
    seed = {'inner': 0, 'outer': 7, 'mid_out': 11, 'mid_in': 13}[row]
    rng = random.Random(30191400+k*17+seed)
    shade = random.Random(30191450+k*17+seed)
    h = HEIGHTS[k]
    rb, depth, facing = row_frame(k, row)
    rf = rb+facing*depth
    centre_r = (rb+rf)/2
    houses, towers = [], []
    a = -ARC+.06
    run, run_len, last_tower, previous = 0, rng.randint(3, 6), -99.0, None
    while a < ARC-.06:
        tower = (row == 'inner' and (a-last_tower)*rf > 46 and rng.random() < .16)
        if tower:
            s = rng.choice((5.2, 6.0))
            a1 = a+(s+.2)/rb
            cr = rb+s/2
            if blocked(k, row, a, a1, rb, rb+s):
                a += 1.5/rf
                run = 0
                continue
            mid = (a+a1)/2
            tall = rng.random() < .6
            height = (HEIGHTS[k+1]-h+WALL_H[k+1]+rng.uniform(3, 6)) if tall else rng.uniform(24, 30)
            cap = ('dome', 'crenel', 'pyramid', 'dome')[len(towers) % 4]
            towers.append({'level': k, 'position': [cr*math.cos(mid), h, cr*math.sin(mid)],
                           'angle': mid, 'yaw': PI/2-mid, 'size': s, 'height': round(height, 3), 'cap': cap})
            last_tower = mid
            a = a1+.3/rf
            run += 1
            continue
        w, floors, style = _choose(rng, k, row, previous)
        a1 = a+w/rf
        mid = (a+a1)/2
        half = w/2/min(rb, rf)     # corners nearest the centre span the widest angle
        if blocked(k, row, mid-half, mid+half, min(rb, rf), max(rb, rf)):
            a += 1.5/rf
            run = 0
            continue
        previous = floors
        yaw = PI/2-mid if facing > 0 else 3*PI/2-mid
        # Street fronts step back irregularly; every back stays against its wall.
        dd = max(4.5, depth-rng.choice((0, 0, 0, .6, 1.2, 1.8)))
        cr = rb+facing*dd/2
        houses.append({'level': k, 'row': row, 'position': [cr*math.cos(mid), h, cr*math.sin(mid)],
                       'angle': mid, 'yaw': yaw, 'kit': [w, dd, floors, style, row == 'outer'],
                       'shade': round(shade.uniform(.86, 1.05), 4)})
        run += 1
        gap = .12
        if run >= run_len:
            gap = 3.6
            run, run_len = 0, rng.randint(3, 6)
        a = a1+gap/rf
    return houses, towers


@lru_cache(maxsize=None)
def terrace_layout():
    houses, towers = [], []
    for k in range(5):
        for row in ('outer', 'inner')+mid_rows(k):
            hs, ts = row_layout(k, row)
            houses += hs
            towers += ts
    return houses, towers


# ---------------------------------------------------------------------------
# Geometry helpers.

def oriented(b, pts, mat, toward, shade=1):
    """Add a planar face whose normal points along `toward`."""
    p0, p1, p2 = pts[0], pts[1], pts[2]
    u = (p1[0]-p0[0], p1[1]-p0[1], p1[2]-p0[2])
    v = (p2[0]-p0[0], p2[1]-p0[1], p2[2]-p0[2])
    n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
    if n[0]*toward[0]+n[1]*toward[1]+n[2]*toward[2] < 0:
        pts = list(reversed(pts))
    b.face(list(pts), mat, shade)


def ring_floor(b, r, inner, y, bottom, mat='paving', segments=176, a0=-ARC, a1=ARC):
    for j in range(segments):
        a = a0+(a1-a0)*j/segments
        c = a0+(a1-a0)*(j+1)/segments
        # Split the outer street strips from the long fan at the centre.
        # Keep every sidewalk triangle local to its row even at eye height.
        bands = [inner]+[r-d for d in (66,46,26,12) if r-d > inner]+[r]
        for lo,hi in zip(bands,bands[1:]):
            pts = [radial(lo,a,y), radial(lo,c,y), radial(hi,c,y), radial(hi,a,y)]
            b.face(pts[1:] if lo == 0 else pts,mat)
        b.quad(radial(r, a, bottom), radial(r, a, y), radial(r, c, y), radial(r, c, bottom), 'stone', .91)
    if a1-a0 >= TAU-1e-9:
        return  # a closed ring has no ends
    for a in (a0, a1):
        pts = [radial(inner, a, bottom), radial(r, a, bottom), radial(r, a, y), radial(inner, a, y)]
        b.face(pts if a == a1 else list(reversed(pts)), 'rock')


def arc_box(b, r0, r1, a0, a1, y0, y1, mat, shade=1, faces='all'):
    """A curved block between two radii and angles; outward-facing quads."""
    P = lambda r, a, y: radial(r, a, y)
    # Keep horizontal courses continuous around bends. Dominant-axis
    # projection used to switch between x and z at every 45-degree meridian.
    def course(radius, start, end):
        corners = [(start,y0), (start,y1), (end,y1), (end,y0)]
        repeat = max(1, round(TAU*radius/4))
        b.face([P(radius,t,y) for t,y in corners], mat, shade,
               [(t*repeat/TAU,y/4) for t,y in corners])
    if 'o' in faces or faces == 'all':
        course(r1, a0, a1)
    if 'i' in faces or faces == 'all':
        course(r0, a1, a0)
    if 't' in faces or faces == 'all':
        b.quad(P(r0, a0, y1), P(r0, a1, y1), P(r1, a1, y1), P(r1, a0, y1), mat, shade)
    if 'b' in faces or faces == 'all':
        b.quad(P(r0, a0, y0), P(r1, a0, y0), P(r1, a1, y0), P(r0, a1, y0), mat, shade)
    if 'e' in faces or faces == 'all':
        b.quad(P(r0, a0, y0), P(r0, a0, y1), P(r1, a0, y1), P(r1, a0, y0), mat, shade)
        b.quad(P(r1, a1, y0), P(r1, a1, y1), P(r0, a1, y1), P(r0, a1, y0), mat, shade)


# ---------------------------------------------------------------------------
# Walls 0-5: retaining faces, parapets, corbel tables, buttresses and towers.

def wall_zone(i, a):
    """What occupies the face of wall i at angle a: 'gate', 'ramp', 'stair', 'tower', 'prow' or None."""
    r = RADII[i]
    if abs(a-GATES[i]) < gate_half(i)+(2.5 if i else 3.5)/r:
        return 'gate'
    if near_fen_hollen(i, a, FEN_GAP+4.0):
        return 'gate'
    if i >= 1:
        lo, hi = ramp_span(i)
        if lo-1.5/r <= a <= hi+1.5/r:
            return 'ramp'
        c, half = stair_angles(i-1)
        if abs(a-c) < half+1.5/r:
            return 'stair'
        for t in round_towers(i):
            if abs(a-t) < 6.0/r:
                return 'tower'
        x, z = r*math.cos(a), r*math.sin(a)
        if in_prow(x, z, (HEIGHTS[i-1]+HEIGHTS[i])/2, 3.0):
            return 'prow'
    else:
        for t in first_wall_towers():
            if abs(a-t) < 5.6/r:
                return 'tower'
    return None


def wall_angles(i):
    """Snap the last bay on both sides to a seat within the gate tower.

    Selecting whole bays by midpoint used to leave slots up to a metre
    wide beside the jambs. Keep every other division on its old bearing.
    """
    lo, hi = level_arc(i)
    r = RADII[i]
    n = max(8, round(r*(hi-lo)/3))
    angles = [lo+(hi-lo)*j/n for j in range(n+1)]
    for sign in (-1, 1):
        # 0.6 m of bearing at the street, then a short return inside.
        stop = GATES[i]+sign*math.asin((18.35 if i==0 else 11.0)/r)
        j = round((stop-lo)*n/(hi-lo))
        angles[j] = stop
    return angles


def build_walls(Batch, transform):
    """Visual and collision batches for walls 0-5 and their terraces."""
    vis, solid = Batch(), Batch()
    for i in range(6):
        r, h, wh = RADII[i], HEIGHTS[i], WALL_H[i]
        bottom = -3 if i == 0 else HEIGHTS[i-1]-.3
        top = h+wh
        arc_lo, arc_hi = level_arc(i)
        ring_floor(vis, r, 0, h-.08, bottom, a0=arc_lo, a1=arc_hi)
        ring_floor(solid, r, 0, h-.08, bottom, a0=arc_lo, a1=arc_hi)
        angles = wall_angles(i)
        skin = "wall_dark" if i == 0 else "stone"
        post = postern_angle(i) if i >= 1 else None
        for j, (a,c) in enumerate(zip(angles, angles[1:])):
            mid = (a+c)/2
            if abs(mid-GATES[i]) < gate_half(i) or near_fen_hollen(i, mid, FEN_GAP):
                continue
            length = (c-a)*r
            yaw = PI/2-mid
            y0 = h-.1
            if post is not None and abs(mid-post)*r < 1.9:
                # Postern doorway under the parapet, with jambs beside the 2.6 m opening.
                y0 = h+3.6
                door = 1.3/r
                for lo, hi in ((a, min(c, post-door)), (max(a, post+door), c)):
                    if hi > lo:
                        arc_box(vis, r-WALL_T, r, lo, hi, h-.1, y0, 'stone', faces='oie')
                        arc_box(solid, r-WALL_T, r, lo, hi, h-.1, y0, 'stone', faces='oie')
                vis.arch(radial(r-2, post, h), 2.6, 2.3, .45, 4.3, PI/2-post, 'trim', 8)
            arc_box(vis, r-WALL_T, r, a, c, y0, top, skin, faces='o')
            arc_box(vis, r-WALL_T, r, a, c, y0, top, 'stone', faces='itb' if y0 > h else 'it')
            arc_box(solid, r-WALL_T, r, a, c, y0, top, 'stone', faces='oit')
            # Wall walk and cornice lip, then a corbel table under a crenellated parapet.
            arc_box(vis,r-4.4,r+.8,a,c,top-.02,top+.78,'trim',faces='oitb')
            arc_box(vis,r-.12,r+.34,a,c,h-.53,h-.03,'trim' if i else skin,.83,faces='otb')
            # A continuous breastwork between the merlons with a projecting drip course.
            arc_box(vis,r-.34,r+.58,a,c,top+.78,top+1.54,skin,.91,faces='oit')
            arc_box(vis,r-.4,r+.63,a,c,top+1.54,top+1.7,'trim',faces='oit')
            if j % 2 == 0:
                vis.box(radial(r+.35, mid, top+1.75), (min(1.7, length*.56), 1.95, .7), skin, yaw)
            vis.box(radial(r+.32, mid, top-.62), (length*.42, .5, .72), 'trim', yaw)
            vis.box(radial(r+.2, mid, top-1.12), (length*.28, .5, .48), 'trim', yaw)
            vis.box(radial(r+.1, mid, top-1.6), (length*.15, .46, .26), 'trim', yaw)
            if j % 3 == 1:
                vis.box(radial(r+.04, mid, h+wh*.5), (.3, 2.2, .1), 'dark', yaw)
        # Pilasters, buttress turrets and casement windows on the retaining face.
        if i >= 1:
            rise = h-bottom
            span = arc_hi
            for s in range(-int(span*r/13.4), int(span*r/13.4)+1):
                a = (s*13.4+6.7)/r
                if abs(a) > (span-.03 if span < PI else PI):
                    continue
                zone = wall_zone(i, a)
                if zone:
                    continue
                yaw = PI/2-a
                if s % 3 == 0:
                    vis.box(radial(r+.8, a, (bottom+top+3.2)/2), (3.2, top+3.2-bottom, 1.6), 'stone', yaw, .97)
                    solid.box(radial(r+.8, a, (bottom+top+3.2)/2), (3.2, top+3.2-bottom, 1.6), 'stone', yaw)
                    vis.box(radial(r+.8, a, top+3.35), (3.7, .3, 2.1), 'trim', yaw)
                    vis.box(radial(r+.8, a, top-.4), (3.6, .5, 2.0), 'trim', yaw)
                    if (s//3) % 2:
                        for dx in (-1.1, 1.1):
                            vis.box(transform((dx, 0, 0), radial(r+1.5, a, top+4.05), yaw), (.8, 1.1, .7), 'stone', yaw)
                    else:
                        rr = 1.25
                        cx, _, cz = radial(r+.8, a, 0)
                        for k in range(4):
                            a0, a1 = k*PI/8, (k+1)*PI/8
                            vis.tube((cx, top+3.5+rr*math.sin(a0), cz), (cx, top+3.5+rr*math.sin(a1), cz),
                                     rr*math.cos(a0), rr*math.cos(a1), 'patina', 8)
                    for yy in (bottom+rise*.55, bottom+rise*.8):
                        vis.box(radial(r+1.62, a, yy), (.32, 1.9, .08), 'dark', yaw)
                else:
                    vis.box(radial(r+.35, a, (bottom+top-1.9)/2), (1.25, top-1.9-bottom, .7), 'stone', yaw, .95)
                    for yy in (bottom+rise*.66, bottom+rise*.84):
                        for dx in (-3.3, 3.3):
                            p = transform((dx, 0, 0), radial(r+.03, a, yy), yaw)
                            vis.box(p, (.95, 1.65, .1), 'dark', yaw)
                            vis.box((p[0], yy+.95, p[2]), (1.25, .2, .22), 'trim', yaw)
            for t in round_towers(i):
                round_tower(vis, solid, r, t, bottom, top, i)
        else:
            for t in first_wall_towers():
                first_wall_tower(vis, solid, r, t, transform)
            for s in range(-int(ARC*r/16), int(ARC*r/16)+1):
                a = (s*16+8)/r
                if abs(a) > ARC-.03 or wall_zone(0, a):
                    continue
                vis.box(radial(r+.3, a, (bottom+top-1.9)/2), (1.1, top-1.9-bottom, .6), skin, PI/2-a, .95)
    return vis, solid


def round_tower(vis, solid, r, angle, bottom, top, i):
    tx, _, tz = radial(r+.6, angle, 0)
    th = top+4.0
    vis.tube((tx, bottom, tz), (tx, th, tz), 4.2, 3.9, 'stone', 14)
    solid.tube((tx, bottom, tz), (tx, th, tz), 4.2, 3.9, 'stone', 10)
    for frac in (.35, .62, .86):
        y = bottom+(th-bottom)*frac
        vis.tube((tx, y, tz), (tx, y+.45, tz), 4.18, 4.18, 'trim', 14)
    vis.tube((tx, th-.6, tz), (tx, th, tz), 4.6, 4.6, 'trim', 14)
    vis.tube((tx, th, tz), (tx, th+1.3, tz), 4.55, 4.55, 'stone', 14)
    for k in range(12):
        a = k*TAU/12
        vis.box((tx+4.2*math.cos(a), th+1.95, tz+4.2*math.sin(a)), (1.1, 1.3, 1.1), 'stone', -a)
    if i % 2:
        rr = 3.0
        for k in range(6):
            a0, a1 = k*PI/12, (k+1)*PI/12
            vis.tube((tx, th+.4+rr*math.sin(a0), tz), (tx, th+.4+rr*math.sin(a1), tz),
                     rr*math.cos(a0), rr*math.cos(a1), 'patina', 12)
        vis.tube((tx, th+.4+rr, tz), (tx, th+2.2+rr, tz), .16, .05, 'trim', 6)
    for yy in range(int(bottom)+8, int(th)-3, 7):
        for off in (-.6, 0, .6):
            vis.box((tx+4.15*math.cos(angle+off), yy, tz+4.15*math.sin(angle+off)), (.3, 2.2, .5), 'dark', -angle-off)


def first_wall_tower(vis, solid, r, angle, transform):
    """Rectangular towers along the outer wall, as in the film arrival."""
    yaw = PI/2-angle
    o = radial(r+1.8, angle, 0)
    top = WALL_H[0]+6.0
    vis.box(transform((0, (top-3)/2, 0), o, yaw), (9.0, top+3, 5.8), 'wall_dark', yaw)
    # A spreading base and two recessed string courses break up the high face.
    for y, w, d, h in ((.42,9.85,6.64,1.3),(1.23,9.46,6.23,.37),(9.25,9.19,6.03,.22)):
        vis.box(transform((0,y,0),o,yaw),(w,h,d),'wall_dark',yaw,.82)
    solid.box(transform((0, (top-3)/2, 0), o, yaw), (9.0, top+3, 5.8), 'wall_dark', yaw)
    vis.box(transform((0, top-.3, .2), o, yaw), (9.8, .6, 6.4), 'trim', yaw)
    vis.box(transform((0, top+.55, .2), o, yaw), (10.2, 1.1, 6.8), 'wall_dark', yaw)
    for k in range(4):
        vis.box(transform((-3.6+k*2.4, top+1.65, 3.25), o, yaw), (1.2, 1.1, .7), 'wall_dark', yaw)
    for k in range(3):
        vis.box(transform((-3.3+k*3.3, top-1.1, 3.05), o, yaw), (.6, .8, .7), 'trim', yaw)
    for y in (6.5, 13.0):
        for dx in (-2.2, 2.2):
            vis.box(transform((dx, y, 2.93), o, yaw), (.3, 1.9, .1), 'dark', yaw)


# ---------------------------------------------------------------------------
# Gatehouses for gates 1-5 and the ramps that rise to them.

def gatehouse(Batch, transform, i, lamp=None):
    """Twin-towered gatehouse straddling wall i, with open bronze-bound doors."""
    vis, solid = Batch(), Batch()
    g = GATES[i]
    o = radial(RADII[i], g, HEIGHTS[i])
    yaw = PI/2-g
    T = lambda x, y, z: transform((x, y, z), o, yaw)
    z0, z1 = -9.0, .6
    zc, depth = (z0+z1)/2, z1-z0
    for sx in (-1, 1):
        cx = sx*7.4
        for bt in (vis, solid):
            bt.box(T(cx, 7.5, zc), (8.4, 15.0, depth), 'stone', yaw)
        vis.box(T(cx, 14.6, zc+.1), (9.2, .5, depth+.6), 'trim', yaw)
        vis.box(T(cx, 15.55, zc+.1), (9.4, 1.3, depth+.8), 'stone', yaw)
        for k in range(4):
            vis.box(T(cx-3.3+k*2.2, 16.75, z1+.35), (1.1, 1.1, .6), 'stone', yaw)
            vis.box(T(cx-3.3+k*2.2, 16.75, z0-.35), (1.1, 1.1, .6), 'stone', yaw)
        for k in range(3):
            vis.box(T(cx+sx*4.35, 16.75, zc-3+k*3), (.6, 1.1, 1.1), 'stone', yaw)
            vis.box(T(cx-1.8+k*1.8, 13.8, z1+.3), (.5, .7, .5), 'trim', yaw)
        for y in (6.0, 10.4):
            vis.box(T(cx, y, z1+.03), (.34, 1.9, .1), 'dark', yaw)
        # A dark banner of the Tower Guard hangs on each tower face.
        vis.face([T(cx-1.1, 12.6, z1+.06), T(cx+1.1, 12.6, z1+.06), T(cx+1.1, 7.0, z1+.06),
                  T(cx, 6.2, z1+.06), T(cx-1.1, 7.0, z1+.06)], 'banner')
        vis.box(T(cx, 12.75, z1+.12), (2.6, .14, .14), 'metal', yaw)
        vis.tube(T(cx, 8.0, z1+.1), T(cx, 11.4, z1+.1), .07, .05, 'trim', 5)
        for bs in (-1, 1):
            vis.tube(T(cx, 10.0, z1+.1), T(cx+bs*.75, 11.0, z1+.1), .05, .03, 'trim', 5)
        if lamp is not None:
            vis.tube(T(sx*4.0, 4.3, z1), T(sx*4.0, 4.3, z1+.75), .06, .06, 'metal', 5)
            vis.box(T(sx*4.0, 4.0, z1+.85), (.42, .62, .42), 'lamp', yaw)
        # Bronze-bound leaves folded open against the passage walls.
        lx = sx*2.95
        vis.box(T(lx, 3.5, -5.6), (.42, 7.0, 3.2), 'wood', yaw)
        for y in (1.2, 3.4, 5.6):
            vis.box(T(lx-sx*.23, y, -5.6), (.06, .22, 3.1), 'gold', yaw)
        for dz in (-1.0, 0, 1.0):
            vis.box(T(lx-sx*.24, 3.5, -5.6+dz), (.07, 6.8, .12), 'metal', yaw)
    vis.arch(T(0, 0, zc), 6.4, 4.6, 1.4, depth, yaw, 'trim', 16)
    solid.arch(T(0, 0, zc), 6.4, 4.6, 1.4, depth, yaw, 'trim', 10)
    for bt in (vis, solid):
        bt.box(T(0, 10.1, zc), (6.4, 4.6, depth), 'stone', yaw)
    vis.box(T(0, 12.65, zc), (6.6, .5, depth+.2), 'trim', yaw)
    for k in range(3):
        vis.box(T(-2.2+k*2.2, 13.45, z1+.25), (1.1, 1.1, .6), 'stone', yaw)
    # Machicolation over the portal and the White Tree on the keystone.
    vis.box(T(0, 11.2, z1+.55), (7.6, 1.6, 1.1), 'stone', yaw)
    for k in range(4):
        vis.box(T(-2.9+k*1.93, 10.15, z1+.45), (.55, .55, .9), 'trim', yaw)
    vis.arch(T(0, 0, z1+.15), 6.6, 4.6, .55, .3, yaw, 'trim', 16)
    vis.tube(T(0, 8.1, z1+.4), T(0, 9.9, z1+.4), .1, .06, 'trim', 5)
    for bs in (-1, 1):
        vis.tube(T(0, 8.9, z1+.4), T(bs*.8, 9.8, z1+.4), .07, .03, 'trim', 5)
    return vis, solid


def _ramp_frame(i, a):
    rc = ramp_radius(i)
    return rc, (math.cos(a), math.sin(a))


def _offset(p, a, dx):
    """Move point p tangentially by dx metres at plan angle a."""
    return (p[0]-math.sin(a)*dx, p[1], p[2]+math.cos(a)*dx)


def build_ramp(Batch, i):
    """Ramp i on terrace i-1 against wall i, up to the landing at gate i."""
    vis, solid = Batch(), Batch()
    foot, land, end = ramp_angles(i)
    rc = ramp_radius(i)
    r0, r1 = RADII[i]+.05, rc+RAMP_HALF
    base = HEIGHTS[i-1]-.25
    lo, hi = HEIGHTS[i-1], HEIGHTS[i]
    grade = ramp_grade(i)
    length = ramp_length(i)
    stepped = grade > STEP_GRADE
    # Plan stations from the foot to the landing start, then the landing.
    n = max(8, math.ceil(length/2.0))
    stations = [(foot+(land-foot)*j/n, lo+(hi-lo)*j/n) for j in range(n+1)]
    stations += [(land+(end-land)*j/4, hi) for j in range(1, 5)]
    P = lambda r, a, y: radial(r, a, y)
    for (a, y), (c, yy) in zip(stations, stations[1:]):
        # Outer face down to the terrace, parapet and coping.
        out = (math.cos((a+c)/2), 0, math.sin((a+c)/2))
        oriented(vis, [P(r1, a, base), P(r1, a, y), P(r1, c, yy), P(r1, c, base)], 'stone', out, .93)
        oriented(solid, [P(r1, a, base), P(r1, a, y), P(r1, c, yy), P(r1, c, base)], 'stone', out)
        oriented(vis, [P(r1-RAMP_PARAPET, a, y), P(r1-RAMP_PARAPET, c, yy), P(r1-RAMP_PARAPET, c, yy+1.1),
                       P(r1-RAMP_PARAPET, a, y+1.1)], 'stone', (-math.cos(a), 0, -math.sin(a)))
        oriented(vis, [P(r1, a, y), P(r1, c, yy), P(r1, c, yy+1.1), P(r1, a, y+1.1)], 'stone',
                 (math.cos(a), 0, math.sin(a)))
        oriented(vis, [P(r1-RAMP_PARAPET-.05, a, y+1.1), P(r1-RAMP_PARAPET-.05, c, yy+1.1),
                       P(r1+.08, c, yy+1.1), P(r1+.08, a, y+1.1)], 'trim', (0, 1, 0))
        solid.quad(P(r1-RAMP_PARAPET, a, y+1.1), P(r1-RAMP_PARAPET, c, yy+1.1), P(r1, c, yy+1.1), P(r1, a, y+1.1), 'stone')
        oriented(solid, [P(r1-RAMP_PARAPET, a, y), P(r1-RAMP_PARAPET, c, yy), P(r1-RAMP_PARAPET, c, yy+1.1),
                         P(r1-RAMP_PARAPET, a, y+1.1)], 'stone', (-math.cos(a), 0, -math.sin(a)))
        oriented(solid, [P(r0, a, y), P(r0, c, yy), P(r1, c, yy), P(r1, a, y)], 'paving', (0, 1, 0))
        if not stepped or y == yy:
            oriented(vis, [P(r0, a, y), P(r0, c, yy), P(r1-RAMP_PARAPET, c, yy), P(r1-RAMP_PARAPET, a, y)], 'paving', (0, 1, 0))
    if stepped:
        # A stepped ramp (cordonata): low risers between long, gently sloped treads.
        tread = RISER/(grade-.02)
        count = math.floor(length/tread)
        s = side(i)
        for k in range(count):
            a = foot+(land-foot)*(k*tread/length)
            c = foot+(land-foot)*min(1, (k+1)*tread/length)
            y = lo+(hi-lo)*(k*tread/length)
            yy = y+.02*tread
            ytop = lo+(hi-lo)*min(1, (k+1)*tread/length)
            oriented(vis, [P(r0, a, y), P(r0, c, yy), P(r1-RAMP_PARAPET, c, yy), P(r1-RAMP_PARAPET, a, y)], 'paving', (0, 1, 0))
            dirv = (-math.sin(c)*s, 0, math.cos(c)*s)
            oriented(vis, [P(r0, c, yy), P(r1-RAMP_PARAPET, c, yy), P(r1-RAMP_PARAPET, c, ytop), P(r0, c, ytop)], 'trim',
                     dirv)
        a = foot+(land-foot)*(count*tread/length)
        y = lo+(hi-lo)*(count*tread/length)
        oriented(vis, [P(r0, a, y), P(r0, land, hi), P(r1-RAMP_PARAPET, land, hi), P(r1-RAMP_PARAPET, a, y)], 'paving', (0, 1, 0))
    # String course under the parapet, pilasters and the open end of the landing.
    m = max(4, math.ceil(length/12))
    for k in range(1, m):
        a = foot+(land-foot)*k/m
        y = lo+(hi-lo)*k/m
        if y-base > 3:
            vis.box(radial(r1+.25, a, (base+y-.6)/2), (1.0, y-.6-base, .5), 'stone', PI/2-a, .96)
    # Blind arcading relieves the tall outer face between the pilasters.
    for k in range(m):
        ac = foot+(land-foot)*(k+.5)/m
        yc = lo+(hi-lo)*(k+.5)/m
        width = length/m-2.4
        spring = yc-base-3.4-width/2
        if spring < 2.5:
            continue
        yaw = PI/2-ac
        vis.arch(radial(r1+.1, ac, base), width, spring, .5, .2, yaw, 'trim', 10)
        for dx in (-width/2-.25, width/2+.25):
            vis.box(_offset(radial(r1+.1, ac, base+spring/2), ac, dx), (.5, spring, .2), 'trim', yaw)
        vis.box(radial(r1+.04, ac, base+spring*.55), (width-.4, spring*1.1, .06), 'stone', yaw, .86)
    for bt in (vis, solid):
        oriented(bt, [P(r0, end, base), P(r1, end, base), P(r1, end, hi+1.1), P(r0, end, hi+1.1)], 'stone',
                 (-math.sin(end)*side(i)*-1, 0, math.cos(end)*side(i)*-1))
    return vis, solid


# ---------------------------------------------------------------------------
# Paired stairs on the tier walls and flights to the wall walks.

def _flight(vis, solid, rin, width, a_start, a_end, y_start, y_end, k_landings, parapet=True):
    """A straight flight on a circular plan from (a_start, y_start) up to (a_end, y_end)."""
    rise = y_end-y_start
    steps = max(1, round(rise/STAIR_RISE))
    r0, r1 = rin, rin+width
    run = abs(a_end-a_start)*(rin+width/2)
    land_run = LANDING_RUN if k_landings else 0
    step_run = (run-k_landings*land_run)/steps
    direction = 1 if a_end > a_start else -1
    pos = 0.0
    y = y_start
    per = steps//(k_landings+1) if k_landings else steps+1
    rm = rin+width/2
    profile = [(a_start, y_start)]
    for s in range(steps):
        a = a_start+direction*pos/rm
        c = a_start+direction*(pos+step_run)/rm
        oriented(vis, [radial(r0, a, y+STAIR_RISE), radial(r0, c, y+STAIR_RISE),
                       radial(r1, c, y+STAIR_RISE), radial(r1, a, y+STAIR_RISE)], 'paving', (0, 1, 0))
        dirv = (-math.sin(a)*direction, 0, math.cos(a)*direction)
        oriented(vis, [radial(r0, a, y), radial(r1, a, y), radial(r1, a, y+STAIR_RISE), radial(r0, a, y+STAIR_RISE)],
                 'trim', (-dirv[0], 0, -dirv[2]))
        pos += step_run
        y += STAIR_RISE
        profile.append((c, y))
        if k_landings and (s+1) % per == 0 and (s+1) < steps and (s+1)//per <= k_landings:
            a = c
            c = a_start+direction*(pos+land_run)/rm
            oriented(vis, [radial(r0, a, y), radial(r0, c, y), radial(r1, c, y), radial(r1, a, y)], 'paving', (0, 1, 0))
            pos += land_run
            profile.append((c, y))
    # Solid mass beneath the flight, its outer face, parapet and the collision slope.
    base = y_start-.2
    for (a, ya), (c, yc) in zip(profile, profile[1:]):
        outward = (math.cos(a), 0, math.sin(a))
        oriented(vis, [radial(r1, a, base), radial(r1, c, base), radial(r1, c, yc), radial(r1, a, ya)], 'stone',
                 outward, .8)
        oriented(solid, [radial(r0, a, ya), radial(r0, c, yc), radial(r1, c, yc), radial(r1, a, ya)], 'paving', (0, 1, 0))
        oriented(solid, [radial(r1, a, base), radial(r1, c, base), radial(r1, c, yc), radial(r1, a, ya)], 'stone', outward)
        if parapet:
            # A projecting coped parapet on a corbel course draws the flight on the wall face.
            oriented(vis, [radial(r1-.4, a, ya+1.1), radial(r1-.4, c, yc+1.1), radial(r1+.25, c, yc+1.1),
                           radial(r1+.25, a, ya+1.1)], 'trim', (0, 1, 0))
            oriented(vis, [radial(r1-.4, a, ya), radial(r1-.4, c, yc), radial(r1-.4, c, yc+1.1),
                           radial(r1-.4, a, ya+1.1)], 'stone', (-outward[0], 0, -outward[2]))
            oriented(vis, [radial(r1+.25, a, ya-.55), radial(r1+.25, c, yc-.55), radial(r1+.25, c, yc+1.1),
                           radial(r1+.25, a, ya+1.1)], 'trim', outward)
            oriented(vis, [radial(r1, a, ya-.55), radial(r1, c, yc-.55), radial(r1+.25, c, yc-.55),
                           radial(r1+.25, a, ya-.55)], 'trim', (0, -1, 0))
    return profile


def build_stairs(Batch):
    vis, solid = Batch(), Batch()
    for k in range(5):
        centre, half = stair_angles(k)
        r = stair_radius(k)
        rin = RADII[k+1]+.05
        top_half = TOP_RUN/2/r
        lo, hi = HEIGHTS[k], HEIGHTS[k+1]
        for d in (-1, 1):
            start = centre+d*half
            stop = centre+d*top_half
            _flight(vis, solid, rin, 2*STAIR_HALF, start, stop, lo, hi, STAIR_LANDINGS)
        # Top landing before the postern, with a parapet on its outer edge.
        a0, a1 = centre-top_half, centre+top_half
        for bt in (vis, solid):
            oriented(bt, [radial(rin, a0, hi), radial(rin, a1, hi), radial(rin+2*STAIR_HALF, a1, hi),
                          radial(rin+2*STAIR_HALF, a0, hi)], 'paving', (0, 1, 0))
            oriented(bt, [radial(rin+2*STAIR_HALF, a0, lo-.2), radial(rin+2*STAIR_HALF, a1, lo-.2),
                          radial(rin+2*STAIR_HALF, a1, hi), radial(rin+2*STAIR_HALF, a0, hi)], 'stone',
                     (math.cos(centre), 0, math.sin(centre)))
        arc_box(vis, rin+2*STAIR_HALF-.35, rin+2*STAIR_HALF+.05, a0, a1, hi, hi+.95, 'stone', faces='oit')
        # Flights from each street up to the outer wall walk.
        if k < 5:
            rr = RADII[k]-WALL_T-.05-2*WALK_STAIR_HALF
            for a, d in walk_stairs(k):
                run = walk_stair_run(k)
                stop = a+d*run/(rr+WALK_STAIR_HALF)
                _flight(vis, solid, rr, 2*WALK_STAIR_HALF, a, stop, HEIGHTS[k], HEIGHTS[k]+WALL_H[k]+WALL_WALK, 0)
    return vis, solid


# ---------------------------------------------------------------------------
# Streets: paved carriageways with kerbs between the rows.

def build_streets(Batch):
    road, kerbs = Batch(), Batch()
    for k in range(5):
        rs, ws, h = street_radius(k), street_width(k), HEIGHTS[k]
        n = 160
        for j in range(n):
            a = -ARC+2*ARC*j/n
            c = -ARC+2*ARC*(j+1)/n
            mid = (a+c)/2
            if in_prow(rs*math.cos(mid), rs*math.sin(mid), h+4, 1.0) and k > 0:
                continue
            road.quad(radial(rs-ws/2+.3, a, h+.025), radial(rs-ws/2+.3, c, h+.025),
                      radial(rs+ws/2-.3, c, h+.025), radial(rs+ws/2-.3, a, h+.025), 'paving', 1.09)
            road.quad(radial(rs-.35, a, h+.035), radial(rs-.35, c, h+.035),
                      radial(rs+.35, c, h+.035), radial(rs+.35, a, h+.035), 'paving', .84)
            for edge in (rs-ws/2+.3, rs+ws/2-.3):
                kerbs.box(radial(edge, mid, h+.07), ((c-a)*edge+.02, .14, .3), 'trim', PI/2-mid)
        for ro, wo in outer_streets(k):
            for j in range(n):
                a = -ARC+2*ARC*j/n
                c = -ARC+2*ARC*(j+1)/n
                mid = (a+c)/2
                if abs(mid-GATES[k])*ro < 7:
                    continue
                road.quad(radial(ro-wo/2+.3, a, h+.025), radial(ro-wo/2+.3, c, h+.025),
                          radial(ro+wo/2-.3, c, h+.025), radial(ro+wo/2-.3, a, h+.025), 'paving', 1.09)
                for edge in (ro-wo/2+.3, ro+wo/2-.3):
                    kerbs.box(radial(edge, mid, h+.07), ((c-a)*edge+.02, .14, .3), 'trim', PI/2-mid)
        if k in MID_ROWS:
            # The paved avenue from the Great Gate across the first circle.
            r0, r1, half = inner_front(k), outer_front(k), AVENUE_HALF-1.5
            for i in range(12):
                left,right = r0+(r1-r0)*i/12, r0+(r1-r0)*(i+1)/12
                for a,c in zip((-half,-2.5,2.5),(-2.5,2.5,half)):
                    road.quad((left,h+.03,a),(left,h+.03,c),(right,h+.03,c),(right,h+.03,a),'paving',1.12)
    # A stone apron for the market. The back wall is articulated by shallow
    # blind arches, buttresses and iron tie bars above the awnings.
    k,lo,hi = MARKET
    h,r = HEIGHTS[k],RADII[k]-WALL_T
    for i in range(48):
        a,c = lo+(hi-lo)*i/48,lo+(hi-lo)*(i+1)/48
        arc_box(road,outer_front(k)-.18,r+.1,a,c,h-.08,h-.016,'paving',1.08,faces='t')
        arc_box(kerbs,r-.17,r+.06,a,c,h-.02,h+7.86,'stone',.93,faces='i')
        arc_box(kerbs,r-.32,r+.04,a,c,h+3.68,h+3.89,'trim',faces='oitb')
        arc_box(kerbs,r-.28,r+.13,a,c,h+7.79,h+8.08,'trim',faces='oitb')
    for j in range(9):
        a=lo+.035+(hi-lo-.11)*j/8
        yaw=PI/2-a+PI
        kerbs.arch(radial(r-.28,a,h),6.4,4.14,.33,.32,yaw,'trim',12)
        for side in (-1,1):
            t=a+side*3.36/r
            kerbs.box(radial(r-.24,t,h+2.09),(.36,4.2,.46),'trim',PI/2-t)
            kerbs.box(radial(r-.28,t,h+4.08),(.57,.32,.6),'trim',PI/2-t)
        kerbs.box(radial(r-.25,a,h+5.52),(.76,1.96,.14),'dark',yaw)
        kerbs.arch(radial(r-.32,a,h),.81,6.42,.19,.23,yaw,'trim',8)
        kerbs.box(radial(r-.36,a,h+4.5),(1.13,.14,.4),'trim',yaw)
    return road, kerbs


def street_lamps(k):
    """Visual-only lamp standards along the street edges of terrace k."""
    out = []
    rs, ws = street_radius(k), street_width(k)
    for j in range(-40, 41):
        a = j*26.0/rs
        if abs(a) > ARC-.1:
            continue
        rr = rs+(ws/2-.9)*(1 if j % 2 else -1)
        x, z = rr*math.cos(a), rr*math.sin(a)
        if in_prow(x, z, HEIGHTS[k]+4, 4) or abs(a-GATES[k])*rs < 14:
            continue
        if k == MARKET[0] and MARKET[1]-.03 < a < MARKET[2]+.03:
            continue
        lo, hi = ramp_span(k+1)
        if j % 2 == 0 and lo-.02 < a < hi+.02:
            continue
        out.append((x, HEIGHTS[k], z))
    for ro, wo in outer_streets(k):
        for j in range(-44, 45):
            a = j*26.0/ro
            if abs(a) > ARC-.1 or abs(a-GATES[k])*ro < 14:
                continue
            rr = ro+(wo/2-.9)*(1 if j % 2 else -1)
            out.append((rr*math.cos(a), HEIGHTS[k], rr*math.sin(a)))
    return out
