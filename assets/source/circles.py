"""Circles one to five, revision 3019.14: layout, walls, gates, ramps, stairs,
streets and terraced houses.

Levels are indexed from 0 (the first circle) to 6 (the Citadel). Ramp i (1..5)
climbs terrace i-1 against the face of wall i up to gate i. Builders receive the
geometry class and small helpers from city.py, as in architecture.py, so this
module has no exporter dependency. Evidence and the reconstruction decisions are
recorded in docs/REFERENCE-SPECIFICATION.md.
"""
import math
from street import bay_depth, frontage
import roofs
import random
from functools import lru_cache
from landforms import terrain_noise
from geography import PLAN

PI = math.pi
TAU = 2*PI

# Circles two to five were fitted to the film arrival frame and the Weta front
# photograph with the book's heights fixed (3019.14). Since revision 3019.17 the
# first circle is the widest, of several streets, as the book has it: the
# enemy's fire fell within it (ROTK V.4). The first wall moves from 280 m to
# 316 m; diameter : court height becomes 2.96 : 1. See REFERENCE-SPECIFICATION.md.
RADII = [PLAN["greatGateX"], 244, 212, 184, 158, 134, 86]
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
# The top walk and merlons have to clear the three northern sightlines
# in V.1, including their capstones. Individual wall heights are inferred.
WALL_H = [15.5]+[8.4]*5+[7.18]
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
# Keep open terraces and watch platforms in clusters amid steeper lead roofs.
ROOFS = ('flat_dark','hip','hip','dome','turret','terrace','hip','hip',
         'hip','flat_crenel','hip','hip','flat_dark','turret','hip','hip',
         'hip','terrace','hip','dome','flat_crenel','hip','flat_dark','hip')


def kit_height(floors):
    return GROUND+STOREY*(floors-1)


def roof_kind(style):
    return ROOFS[style % len(ROOFS)]


def ground_kind(style):
    return ('arcade', 'door', 'carriage')[(style//2) % 3]


def shopfront(w,style):
    """Allocate a private entrance beside the workshops on an arcade.
    The return or stair reserves the opposite side of a narrow court.
    """
    kind=ground_kind(style)
    if kind=='arcade':
        n=max(2,round(w/3.0))
        bay=w/n
        width=min(2.4,bay-.9)
        doorway=n-1 if style%2 else 0
        row=[]
        for j in range(n):
            x=(j+.5)*bay-w/2
            if j==doorway:
                half=min(.82,width/2)
                row.append((x-half,x+half,0,2.88,'wood'))
            else:
                row.append((x-width/2,x+width/2,0,3.35,'dark'))
        return row
    if kind=='carriage':
        return [(-1.45,1.45,0,3.5,'wood')]
    lights=[(s*w*.3-.45,s*w*.3+.45,1.3,2.75,'dark') for s in (-1,1)] if w>=6.8 else []
    return [(-.85,.85,0,2.8,'wood'),*lights]


def doors(w,style,wing=None,stairs=False):
    """Public entrance schedule, also used for the street approach survey."""
    from dwellings import court_front
    row=shopfront(w,style)
    if wing or stairs:row=court_front(row,w,wing,stairs)
    return [((a+b)/2,c,b-a) for a,b,c,_,material in row if material=='wood']


def balcony_width(w):
    return min(w-1.0,max(2.4,w*.6))


def roof_section(w,d,floors,style):
    return roofs.section(w,d,floors,style,roof_kind(style))


def flue_mouth(w, d, floors, style):
    """Smoke starts inside the right-hand flue of the weather cap."""
    mouth=roof_section(w,d,floors,style).stack
    if mouth:
        x,y,z=mouth
        return (x+.21,kit_height(floors)+y,z)
    return None


def kit_total_height(floors, style, w, d):
    return kit_height(floors)+roof_section(w,d,floors,style).height


def arch_head(style, span, lo, hi):
    """Rise of a cut window arch. The upper loggia has its own arcade."""
    if lo<.5 or span>1.73 or style%6 in (0,4):
        return 0.
    return min((hi-lo)*.38,span*(.38 if style%3==0 else .57))


def house_facade(b, width, height, origin, yaw, openings, transform, style):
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
        shop = mat=='dark' and y1==0
        depth = bay_depth(x2-x1) if shop else (.38 if mat in ('dark', 'glow') else .25)
        pane=[(x1,y1,-depth),(x2,y1,-depth),(x2,y2,-depth),(x1,y2,-depth)]
        glass=mat in ('dark','glow') and y1>.35 and x2-x1<2.26
        rise=arch_head(style,x2-x1,y1,y2) if glass else 0.
        mid=(x1+x2)*.5
        if rise:
            # Keep the reveals, intrados and pane on the same curved
            # boundary. A pointed head and a lower segmental one alternate.
            positions=(-1.,-.72,0.,.72,1.)
            hoop=[(mid+u*(x2-x1)*.5,y2-rise*abs(u)**(1.35 if style%3 else 2.06))
                  for u in positions]
            pane=pane[:2]+[(x,y,-depth) for x,y in reversed(hoop)]
            def lip(x,y):
                return (x+.094*(x-mid)*2/(x2-x1),y+.122,.083)
            for (a,lo),(c,hi) in zip(hoop,hoop[1:]):
                face=[(a,lo,0),(c,hi,0)]
                if hi<y2:face.append((c,y2,0))
                if lo<y2:face.append((a,y2,0))
                q(face)
                q([(a,lo,-depth),(c,hi,-depth),(c,hi,0),(a,lo,0)],'trim',.72)
                q([(a,lo,.012),(c,hi,.012),lip(c,hi),lip(a,lo)],'trim',.95)
        if glass:
            b.glazing([transform(p,origin,yaw) for p in pane],mat=='glow',.8)
        else:
            q(pane,'stone' if shop else mat,.64 if shop else .8)
        q([(x1, y1, 0), (x1, y1, -depth), (x1, y2, -depth), (x1, y2, 0)], 'trim', .92)
        q([(x2, y1, -depth), (x2, y1, 0), (x2, y2, 0), (x2, y2, -depth)], 'trim', .92)
        if not rise:q([(x1, y2, -depth), (x2, y2, -depth), (x2, y2, 0), (x1, y2, 0)], 'trim', .85)
        q([(x1, y1, 0), (x2, y1, 0), (x2, y1, -depth), (x1, y1, -depth)], 'trim')
        if mat in ('dark', 'glow'):
            if y1 > .5:
                b.box(transform(((x1+x2)/2, y1-.05, .06), origin, yaw), (x2-x1+.2, .1, .14), 'trim', yaw)
            if not rise:
                b.box(transform((mid,y2+.07,.05),origin,yaw),(x2-x1+.24,.13,.1),'trim',yaw)
            if glass and x2-x1>1.0:
                b.box(transform((mid,(y1+y2)/2,-depth+.08),origin,yaw),(.09,y2-y1,.1),'trim',yaw)


def house_kit(Batch, w, d, floors, style, back, detail, *, facade, transform, roof, wing=None, stairs=False, collision=False, sills=(0,0,0,0)):
    """A terraced house: street front at +z, back at -z, party walls at +/-x."""
    b = Batch()
    h = kit_height(floors)
    # The terrace is 80 mm below the nominal storey datum outside the
    # paved thoroughfares. Return the masonry below grade on all four sides.
    b.box((0,-.073,0),(w+.012,.151,d+.012),'stone',shade=.756)
    rng = random.Random(int(w*10)*1000003+int(d*10)*1009+floors*97+style*13+int(back))
    paired = style % 5 in (1, 3)
    loggia = floors >= 3 and style % 7 == 2
    balcony = floors >= 3 and style % 4 == 1 and not (wing or stairs)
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

    def street_openings():
        front=upper_openings(loggia)+shopfront(w,style)
        if wing or stairs:
            from dwellings import court_front
            return court_front(front,w,wing,stairs)
        if balcony:
            # The first upper landing needs a door even when the window
            # pattern has an even number of bays. Keep it inside the rail.
            x=0 if cols%2 else min(w/(cols*2),balcony_width(w)/2-.67)
            front=[o for o in front if abs(o[2]-GROUND-.85)>.01 or o[1]<x-.6 or o[0]>x+.6]
            front.append((x-.493,x+.493,GROUND,GROUND+2.55,'wood'))
        return front

    if detail:
        front = street_openings()
        house_facade(b, w, h, (0, 0, d/2), 0, front, transform, style)
        if back:
            house_facade(b, w, h, (0, 0, -d/2), PI, [o for o in upper_openings(False) if o[2]>sills[2]], transform, style)
        else:
            b.face([(w/2, 0, -d/2), (-w/2, 0, -d/2), (-w/2, h, -d/2), (w/2, h, -d/2)], 'stone')
        for sx in (-1, 1):
            if d >= 5.4 and floors >= 3:
                side_open = [(-.45, .45, GROUND+STOREY*(k-1)+.85, GROUND+STOREY*(k-1)+2.45, 'dark')
                             for k in range(2, floors) if GROUND+STOREY*(k-1)+.85>sills[int(sx>0)]]
                house_facade(b, d, h, (sx*w/2, 0, 0), sx*PI/2, side_open, transform, style)
            else:
                pts = [(sx*w/2, 0, d/2), (sx*w/2, 0, -d/2), (sx*w/2, h, -d/2), (sx*w/2, h, d/2)]
                b.face(pts if sx > 0 else list(reversed(pts)), 'stone')
        # Plinth, string courses at each floor and a corbelled cornice.
        wing_edge=(-w/2+wing['width'],kit_height(wing['floors'])+1.4) if wing else None
        b.doors = frontage(b, w, d, h, style, front, rng, court=bool(wing or stairs), wing=wing_edge)
        left = -w/2
        for right,end in sorted((a,c) for a,c,y,_,_ in front if y == 0)+[(w/2,w/2)]:
            if right > left:
                b.box(((left+right)/2,.23,d/2+.07),(right-left,.5,.18),'trim',shade=.77)
            left = end
        for k in range(1, floors):
            y = GROUND+STOREY*(k-1)-.06
            left=-w/2-.04
            for end,start in sorted((a-.04,c+.04) for a,c,bottom,_,mat in front
                                    if abs(bottom-y)<.1 and mat=='wood')+[(w/2+.04,0)]:
                if end>left:b.box(((end+left)*.5,y,d/2+.1),(end-left,.22,.26),'trim')
                left=start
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
            bw = balcony_width(w)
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
            n=max(3,round(w*.72/1.58))
            bay=w*.72/n
            spring=2.34-bay*.5
            for j in range(n+1):
                x=(j-n*.5)*bay
                b.box((x,y0+spring*.5,d/2-.062),(.176,spring,.21),'trim')
                b.box((x,y0+spring,d/2-.062),(.31,.11,.32),'trim')
                if j<n:b.arch((x+bay*.5,y0,d/2-.062),bay-.15,spring,.127,.23,steps=6)
            b.box((0,y0+.29,d/2-.096),(w*.72,.58,.16),'stone')
            b.box((0,y0+.59,d/2-.096),(w*.72,.12,.28),'trim')
    else:
        b.box((0, h/2, 0), (w, h, d), 'stone')
        if not collision:
            # Use the same apertures, groups and occupied rooms on both
            # LODs. At a distance a hood and sill read as two narrow strips.
            for sign in ([1,-1] if back else [1]):
                wall=Batch()
                def strip(a,c,y,top,z,mat='trim',tint=.84):
                    wall.face([(a,y,z),(c,y,z),(c,top,z),(a,top,z)],mat,tint)
                for x1,x2,y1,y2,mat in (street_openings() if sign>0 else upper_openings(False)):
                    if mat=='wood' or y1==0:
                        strip(x1,x2,y1+.018,y2,.047,mat,.63)
                        if mat=='wood':strip(x1-.13,x2+.13,y2,y2+.14,.083)
                        continue
                    if sign<0 and y1<=sills[2]:continue
                    rise=arch_head(style,x2-x1,y1,y2)
                    mid=(x1+x2)*.5
                    if x2-x1>2.26:
                        count=max(3,round((x2-x1)/1.58))
                        for j in range(count):
                            cell=(x2-x1)/count
                            left=x1+j*cell
                            strip(left+.09,left+cell-.09,y1+.59,y2-.14,.042,'dark')
                    else:
                        pane=[(x1,y1,.039),(x2,y1,.039),(x2,y2-rise,.039)]
                        if rise:pane.append((mid,y2,.039))
                        pane.append((x1,y2-rise,.039))
                        wall.glazing(pane,mat=='glow',.76)
                    strip(x1-.12,x2+.12,y1-.1,y1,.101)
                    if x2-x1>1.02 and x2-x1<2.26:
                        strip(mid-.05,mid+.05,y1,y2-.04,.079,'trim',.74)
                for k in range(1,floors):
                    y=GROUND+STOREY*(k-1)
                    strip(-w*.5,w*.5,y-.161,y+.047,.149)
                b.append(wall,(0,0,sign*d*.5),0 if sign==1 else PI)
            if d>=5.4:
                for k in range(2,floors):
                    y=GROUND+STOREY*(k-1)+.85
                    for sign in (-1,1):
                        if y<=sills[int(sign>0)]:continue
                        x=sign*(w*.5+.032)
                        b.glazing([(x,y,.45*sign),(x,y,-.45*sign),(x,y+1.59,-.45*sign),(x,y+1.59,.45*sign)])
            b.box((0,h-.17,0),(w+.22,.39,d+.65),'trim')
        if balcony:
            b.box((0,GROUND+.37,d/2+.45),(w*.6,.91,.94),'stone')

    if wing or stairs:
        from dwellings import court
        court(b, w, d, style, wing, stairs, detail, transform, sills[3], collision)
    roofs.build(b,w,d,h,roof_section(w,d,floors,style),detail,collision,back and h>sills[2])
    # Cap the cantilever at shared lot lines. Leave the 12 cm joints
    # between neighbours and the gap behind the paired houses open
    # all the way to the roof. Project freely towards the street.
    def eave(u,limit,room):
        excess=u-limit
        return u if excess<=0 else limit+room*excess/(excess+.124)
    b.v=[(math.copysign(eave(abs(x),w*.5,.024),x),y,-eave(-z,d*.5,.063)) for x,y,z in b.v]
    if not collision:
        # The residential ashlar is smaller than a block of the great
        # curtain walls. Keep the same bond in the high and distant meshes.
        scale=1.44+.086*(style%4)
        # On stone the unused alpha component encodes the proportion
        # of lime finish that survives above the damp lower wall.
        finish=(.12,.59,.26,.04,.47,.84,.39,.08)[(style+floors+round(3*w))%8]
        for i,(face,mat) in enumerate(zip(b.f,b.m)):
            if mat=='stone':
                low=max(b.v[j][1] for j in face)<GROUND-.06
                b.colors[i]=(*b.colors[i][:3],1-finish*(.29 if low else 1.))
                for j in face:
                    u,v=b.uv[j]
                    b.uv[j]=(u*scale,v*scale)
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
            towers.append({'level': k, 'position': [cr*math.cos(mid), h, cr*math.sin(mid)],
                           'angle': mid, 'yaw': PI/2-mid, 'size': s, 'height': round(height, 3)})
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


def ring_floor(b, r, inner, y, bottom, mat='paving', segments=176, a0=-ARC, a1=ARC, outer=True):
    for j in range(segments):
        a = a0+(a1-a0)*j/segments
        c = a0+(a1-a0)*(j+1)/segments
        # Split the outer street strips from the long fan at the centre.
        # Keep every sidewalk triangle local to its row even at eye height.
        bands = [inner]+[r-d for d in (66,46,26,12) if r-d > inner]+[r]
        for lo,hi in zip(bands,bands[1:]):
            pts = [radial(lo,a,y), radial(lo,c,y), radial(hi,c,y), radial(hi,a,y)]
            b.face(pts[1:] if lo == 0 else pts,mat)
        if outer:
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
    import defences, masonry, oriels, posterns
    vis, solid = Batch(), Batch()
    for i in range(6):
        r, h, wh = RADII[i], HEIGHTS[i], WALL_H[i]
        bottom = -3 if i == 0 else HEIGHTS[i-1]-.3
        top = h+wh
        arc_lo, arc_hi = level_arc(i)
        for mesh in (vis,solid):
            ring_floor(mesh,r,0,h-.08,bottom,a0=arc_lo,a1=arc_hi,outer=i<3)
        if i>=3:
            from escarpment import facing
            facing(vis,solid,i,r,arc_lo,arc_hi)
        angles = wall_angles(i)
        skin = "wall_dark" if i == 0 else "stone"
        post = postern_angle(i) if i >= 1 else None
        if post is not None:
            opening=posterns.offset(i)
            posterns.portal(vis,solid,i,transform)
        for j, (a,c) in enumerate(zip(angles, angles[1:])):
            mid = (a+c)/2
            if abs(mid-GATES[i]) < gate_half(i) or near_fen_hollen(i, mid, FEN_GAP):
                continue
            length = (c-a)*r
            yaw = PI/2-mid
            if post is not None and a<post+opening and c>post-opening:
                for mesh in (vis,solid):
                    posterns.masonry(mesh,i,a,c)
            else:
                if masonry.slit(i,a,c,j):
                    masonry.curtain_light(vis,i,a,c,j)
                else:
                    arc_box(vis,r-WALL_T,r,a,c,h-.1,top,skin,faces='o')
                arc_box(vis,r-WALL_T,r,a,c,h-.1,top,'stone',faces='it')
                arc_box(solid,r-WALL_T,r,a,c,h-.1,top,'stone',faces='oit')
            # Wall walk and cornice lip, then a corbel table under a crenellated parapet.
            # Use the same deck for foot placement, flight and the visible stone.
            # Keep the openings between the merlons clear for views from the wall.
            walk=top+WALL_WALK
            parapet=list(oriels.parapet(i,a,c)) if i else defences.flank_opening(a,c,r)
            for mesh in (vis,solid):
                # The walk oversails the outer face only. The houses back
                # directly onto the inside of the four-metre curtain.
                arc_box(mesh,r-WALL_T,r+.8,a,c,top-.02,walk,'trim',faces='oitb')
                for u,v in parapet:
                    faces='oite' if (u,v)!=(a,c) else 'oit'
                    arc_box(mesh,r-.34,r+.58,u,v,walk,top+1.54,skin,.91,faces=faces)
                    arc_box(mesh,r-.4,r+.63,u,v,top+1.54,top+1.7,'trim',faces=faces)
            # A shield for one archer per bay. Keep the embrasure between
            # shields narrower than the stone, and break at every door.
            if parapet==[(a,c)] and length>1.82:
                defences.battlement(vis,solid,radial(r+.12,mid,top+1.7),yaw,
                                    min(1.84,length*.592),skin,loop=(i+j)%3==0,high=j%2==1)
            arc_box(vis,r-.12,r+.34,a,c,h-.53,h-.03,'trim' if i else skin,.83,faces='otb')
            vis.box(radial(r+.32, mid, top-.62), (length*.42, .5, .72), 'trim', yaw)
            vis.box(radial(r+.2, mid, top-1.12), (length*.28, .5, .48), 'trim', yaw)
            vis.box(radial(r+.1, mid, top-1.6), (length*.15, .46, .26), 'trim', yaw)
        # Pilasters, buttress turrets and casement windows on the retaining face.
        if i >= 1:
            rise = h-bottom
            span = arc_hi
            for s in range(-int(span*r/13.4), int(span*r/13.4)+1):
                a = (s*13.4+6.7)/r
                if abs(a) > (span-.03 if span < PI else PI):
                    continue
                big = s % 3 == 0
                if not masonry.free_wall(i,a,1.92 if big else .98,top+4):
                    if not wall_zone(i,a):
                        masonry.wall_panels(vis,i,s,a,bottom,h)
                    continue
                yaw = PI/2-a
                if big:
                    foot=masonry.sprung_pier(vis,solid,i,a,3.2,1.6,bottom)
                    masonry.pier_courses(vis,r,a,foot,top,3.2,1.6)
                    vis.box(radial(r+.71, a, (foot+top+3.2)/2), (3.2, top+3.2-foot, 1.78), 'stone', yaw, .97)
                    solid.box(radial(r+.71, a, (foot+top+3.2)/2), (3.2, top+3.2-foot, 1.78), 'stone', yaw)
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
                    for yy in (bottom+rise*.55, bottom+rise*.8,top-6.7):
                        if yy<foot+2.51:continue
                        panel=Batch()
                        masonry.round_light(panel,0,0,.033,.662,2.72)
                        vis.append(panel,radial(r+1.6,a,yy),yaw)
                else:
                    foot=masonry.sprung_pier(vis,solid,i,a,1.25,.7,bottom)
                    vis.box(radial(r+.26, a, (foot+top-1.9)/2), (1.25, top-1.9-foot, .88), 'stone', yaw, .95)
                    masonry.pier_courses(vis,r,a,foot,top,1.25,.7)
                    masonry.wall_panels(vis,i,s,a,bottom,h)
            for t in round_towers(i):
                round_tower(vis, solid, r, t, bottom, top, i)
        else:
            defences.gate_flanks(vis,solid,r,top+WALL_WALK)
            for t in first_wall_towers():
                first_wall_tower(vis, solid, r, t, transform)
            for s in range(-int(ARC*r/16), int(ARC*r/16)+1):
                a = (s*16+8)/r
                if abs(a) > ARC-.03 or wall_zone(0, a):
                    continue
                vis.box(radial(r+.3, a, (bottom+top-1.9)/2), (1.1, top-1.9-bottom, .6), skin, PI/2-a, .95)
    return vis, solid


def pennon(b, origin, index, scale=1., *, white=False):
    """Towers bright with banners (Fellowship II.10). Dye and cut inferred.

    The hoist runs along UV x = 0. Wind is in one world direction even
    when a tower itself faces the other side of the city.
    """
    x, y, z = origin
    h = 5.7*scale
    b.tube((x,y-.21,z),(x,y+h,z),.112*scale,.059*scale,'metal',7)
    b.tube((x,y+h,z),(x,y+h+.47*scale,z),.16*scale,.01,'gold',7)
    dyes = ((.11,.26,.29,1),(.68,.18,.09,1),(.82,.78,.65,1),(.085,.18,.29,1),
            (.89,.85,.74,1),(.23,.36,.26,1),(.57,.10,.068,1))
    dye = dyes[index%len(dyes)]
    phase = x*.17+z*.087
    def point(u,v):
        if white:
            along = u*(4.79-.185*(1-abs(v*2-1))**2)
            down = 2.48*v
        elif index%3:
            along = u*(4.3-.97*(1-abs(v*2-1))**2)
            down = v*1.96
        else:
            along = u*5.21
            down = .57*u+v*(1-.975*u)*1.86
        wave = math.sin(9*u-v+phase)
        return (x+scale*along,y+h-scale*(.21+down+.62*u+.22*math.sin(PI*u)-u*.12*wave),
                z+scale*u*(.74+.45*wave+u*.146*math.sin(17*u+phase+2*v)))
    for k in range(15):
        for j in range(6):
            uv = [(k/15,j/6),((k+1)/15,j/6),((k+1)/15,(j+1)/6),(k/15,(j+1)/6)]
            tone = (.79,.53,.224,1) if j in (0,5) and index%2 else dye
            b.face([point(*v) for v in uv],'white_banner',1 if white else tone,uv)


def round_tower(vis, solid, r, angle, bottom, top, i):
    import defences, masonry
    tx, _, tz = radial(r+.6, angle, 0)
    th = top+4.0
    sides=20
    step=TAU/sides
    height=th-bottom
    def radius(y):
        return 4.2-.3*(y-bottom)/height
    walk = top+WALL_WALK
    for mesh in (vis,solid):
        mesh.tube((tx,bottom,tz),(tx,walk-.026,tz),4.2,radius(walk),'stone',sides)
    defences.watch_passage(vis,solid,(tx,walk,tz),PI/2-angle,radius(walk))
    vis.tube((tx,bottom,tz),(tx,bottom+2.31,tz),4.67,4.42,'stone',sides,.81)
    for frac in (.047,.35,.62,.86):
        y=bottom+height*frac
        vis.tube((tx,y,tz),(tx,y+.23,tz),radius(y)+.16,radius(y)+.34,'trim',sides)
        vis.tube((tx,y+.23,tz),(tx,y+.55,tz),radius(y)+.31,radius(y)+.31,'trim',sides,.84)
    deck = th+.68
    for mesh in (vis,solid):
        mesh.tube((tx,th-.051,tz),(tx,th+.438,tz),4.036,4.59,'trim',sides,.91)
        mesh.tube((tx,th+.426,tz),(tx,deck,tz),4.63,4.63,'trim',sides)
        # A hollow ring leaves room on the roof for a watchman.
        n=24
        for k in range(n):
            def at(j,rad,h):
                return (tx+rad*math.cos(j*TAU/n),deck+h,tz+rad*math.sin(j*TAU/n))
            for rad,p,q in ((4.53,k,k+1),(3.68,k+1,k)):
                mesh.quad(at(p,rad,-.025),at(p,rad,.816),at(q,rad,.816),at(q,rad,-.025),'stone')
            mesh.quad(at(k,3.68,.816),at(k+1,3.68,.816),at(k+1,4.53,.816),at(k,4.53,.816),'trim')
    # Pin all three rows to facet centres, at the exact local taper.
    centre=math.floor(angle/step)+.5
    for k in (-3.5,-1.5,1.5,3.5):
        a=(centre+k)*step
        def rib(y,z=0):
            return (tx+(radius(y)+z)*math.cos(a),y,tz+(radius(y)+z)*math.sin(a))
        vis.tube(rib(bottom+2),rib(th-.08),.21,.167,'trim',7,.87)
        vis.tube(rib(th-1.42),rib(th+.24,.29),.19,.432,'trim',7)
    for j,frac in enumerate((.109,.241,.49,.732,.924)):
        y=bottom+height*frac-1.23
        for k in (-2,0,2):
            a=(centre+k)*step
            light=type(vis)()
            if (i+j)%3==0:
                masonry.round_light(light,0,0,0,.714,2.68,lit=(j+k+i==6))
            else:
                masonry.lancet(light,0,0,0,.66 if j<3 else .849,2.83,light=(i+j==6 and k==0))
            z=radius(y)*math.cos(.5*step)+.039
            vis.append(light,(tx+z*math.cos(a),y,tz+z*math.sin(a)),PI/2-a)
    for k in range(12):
        a = k*TAU/12
        defences.battlement(vis,solid,(tx+4.08*math.cos(a),deck+.81,tz+4.08*math.sin(a)),
                            PI/2-a,1.205,'stone',loop=k%3==0,high=k%2==0)
    index = i+(5 if angle<0 else 0)
    cap_base = deck
    # Some watch chambers rise above the parapet. The dark paired
    # courses and the flared, coloured caps follow the early sketch.
    if index in (2, 4, 6, 9):
        level = cap_base + (4.32 if i<4 else 5.47)
        rr = 2.66
        vis.tube((tx,cap_base,tz),(tx,level,tz),rr,rr-.04,'stone',16)
        for dy in (.37,.72):
            vis.tube((tx,level-dy-.16,tz),(tx,level-dy,tz),rr+.1,rr+.1,'stone',16,.62)
        for j in range(8):
            a = (j+.25)*PI/4
            def p(rad,y):return (tx+rad*math.cos(a),y,tz+rad*math.sin(a))
            vis.box(p(rr,level-2.36),(.75,1.84,.24),'dark',PI/2-a)
            vis.tube(p(rr-.1,level-1.44),p(rr+.12,level-1.44),.375,.375,'dark',8)
            vis.arch(p(rr+.11,level-1.44),.75,0,.21,.23,PI/2-a,'trim',7)
            vis.box(p(rr+.08,level-3.35),(1.09,.18,.37),'trim',PI/2-a)
        roof = 'roof_warm' if index==2 else 'verdigris' if index==9 else 'roof'
        vis.tube((tx,level-.25,tz),(tx,level,tz),rr+.1,rr+.59,'trim',16)
        vis.tube((tx,level,tz),(tx,level+.84,tz),rr+.67,2.29,roof,16)
        cap_base = level+5.42
        vis.tube((tx,level+.84,tz),(tx,cap_base,tz),2.29,.07,roof,16)
        solid.tube((tx,th,tz),(tx,level,tz),rr,rr,'stone',10)
        solid.tube((tx,level,tz),(tx,cap_base,tz),rr+.62,.15,'roof',10)
    elif i % 2:
        rr = 3.0
        for k in range(6):
            a0, a1 = k*PI/12, (k+1)*PI/12
            vis.tube((tx, deck+rr*math.sin(a0), tz), (tx, deck+rr*math.sin(a1), tz),
                     rr*math.cos(a0), rr*math.cos(a1), 'patina', 12)
        solid.tube((tx,deck,tz),(tx,deck+rr*.66,tz),rr,rr*.79,'stone',12)
        solid.tube((tx,deck+rr*.66,tz),(tx,deck+rr,tz),rr*.79,.19,'stone',12)
        cap_base = deck+rr
    pennon(vis,(tx,cap_base,tz),index,1.12 if i>3 else 1.)


def first_wall_tower(vis, solid, r, angle, transform):
    """Dark outer face and a pale return along the actual walk."""
    from outer_wall import tower
    yaw = PI/2-angle
    o = radial(r+1.8,angle,0)
    j = round(angle*r/48)
    model,volume,deck = tower(type(vis),transform,j)
    vis.append(model,o,yaw)
    solid.append(volume,o,yaw)
    if j%3==1 or j==-1:
        pennon(vis,(o[0],deck,o[2]),j,.94)


# ---------------------------------------------------------------------------
# Gatehouses for gates 1-5 and the ramps that rise to them.

def gatehouse(Batch, transform, facade, i):
    from inner_gates import build, TOP, PROFILES
    v,c=build(Batch,transform,facade,i)
    o=radial(RADII[i],GATES[i],HEIGHTS[i])
    yaw=PI/2-GATES[i]
    vis,solid=Batch(),Batch()
    vis.append(v,o,yaw)
    solid.append(c,o,yaw)
    for j,profile in enumerate(PROFILES[i]):
        if profile!='walk':continue
        # Let the wind catch all the flags from the same direction.
        origin=transform(((1-2*j)*7.4,TOP[i],-4.2),o,yaw)
        pennon(vis,origin,2*i+j,.856,white=True)
    return vis,solid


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
    # The outer face is articulated in loggias.py. Keep the structural
    # road continuous even while the smaller chambers are not loaded.
    for bt in (vis, solid):
        oriented(bt, [P(r0, end, base), P(r1, end, base), P(r1, end, hi), P(r0, end, hi)], 'stone',
                 (-math.sin(end)*side(i)*-1, 0, math.cos(end)*side(i)*-1))
    from defences import landing
    landing(vis,solid,i,r0,r1,end,hi)
    return vis, solid


# ---------------------------------------------------------------------------
# Paired stairs on the tier walls and flights to the wall walks.

def _flight(vis, solid, rin, width, a_start, a_end, y_start, y_end, k_landings, parapet=True):
    """A straight flight on a circular plan from (a_start, y_start) up to (a_end, y_end)."""
    rise = y_end-y_start
    steps = max(1, round(rise/STAIR_RISE))
    r0, r1 = rin, rin+width
    if k_landings:r0-=.109  # bed the treads into the retaining face
    riser = rise/steps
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
        oriented(vis, [radial(r0, a, y+riser), radial(r0, c, y+riser),
                       radial(r1, c, y+riser), radial(r1, a, y+riser)], 'paving', (0, 1, 0))
        dirv = (-math.sin(a)*direction, 0, math.cos(a)*direction)
        oriented(vis, [radial(r0, a, y), radial(r1, a, y), radial(r1, a, y+riser), radial(r0, a, y+riser)],
                 'trim', (-dirv[0], 0, -dirv[2]))
        pos += step_run
        y = y_start+(s+1)*riser
        profile.append((c, y))
        if k_landings and (s+1) % per == 0 and (s+1) < steps and (s+1)//per <= k_landings:
            a = c
            c = a_start+direction*(pos+land_run)/rm
            oriented(vis, [radial(r0, a, y), radial(r0, c, y), radial(r1, c, y), radial(r1, a, y)], 'paving', (0, 1, 0))
            pos += land_run
            profile.append((c, y))
    # Solid mass beneath the flight, its outer face, parapet and the collision slope.
    from posterns import rail
    base = y_start-.2
    rim,side=(r1,1) if k_landings else (r0,-1)
    for j,((a,ya),(c,yc)) in enumerate(zip(profile,profile[1:])):
        outward=(side*math.cos(a),0,side*math.sin(a))
        for mesh in (vis,solid):
            oriented(mesh,[radial(rim,a,base),radial(rim,c,base),radial(rim,c,yc),radial(rim,a,ya)],
                     'stone',outward,.883)
        oriented(solid,[radial(r0,a,ya),radial(r0,c,yc),radial(r1,c,yc),radial(r1,a,ya)],'paving',(0,1,0))
        if parapet:
            rail(vis,solid,rim,side,a,c,ya,yc,first=j==0)
    return profile


def build_stairs(Batch):
    from posterns import rail,return_landing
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
            oriented(bt, [radial(rin-.109, a0, hi), radial(rin-.109, a1, hi), radial(rin+2*STAIR_HALF, a1, hi),
                          radial(rin+2*STAIR_HALF, a0, hi)], 'paving', (0, 1, 0))
            oriented(bt, [radial(rin+2*STAIR_HALF, a0, lo-.2), radial(rin+2*STAIR_HALF, a1, lo-.2),
                          radial(rin+2*STAIR_HALF, a1, hi), radial(rin+2*STAIR_HALF, a0, hi)], 'stone',
                     (math.cos(centre), 0, math.sin(centre)))
        rail(vis,solid,rin+2*STAIR_HALF,1,a0,centre,hi,hi)
        rail(vis,solid,rin+2*STAIR_HALF,1,a1,centre,hi,hi)
        # Each short stair climbs on the inside of its own wall.
        rr = RADII[k]-WALL_T+.147-2*WALK_STAIR_HALF
        for a,d in walk_stairs(k):
            stop=a+d*walk_stair_run(k)/(rr+WALK_STAIR_HALF)
            _flight(vis,solid,rr,2*WALK_STAIR_HALF,a,stop,HEIGHTS[k],HEIGHTS[k]+WALL_H[k]+WALL_WALK,0)
            return_landing(vis,solid,k,rr,rr+2*WALK_STAIR_HALF,stop,d)
    return vis, solid


# ---------------------------------------------------------------------------
# Streets: paved carriageways with kerbs between the rows.

@lru_cache(maxsize=16)
def kerb_approaches(k,edge):
    """Leave breaks opposite each actual threshold or carriageway.
    The landing or the wing may occupy a section of the kerb itself.
    """
    import wards
    gaps=[]
    for row in wards.plan()[:2]:
        for plot in row:
            if plot['level']!=k:continue
            x,_,z=plot['position']
            r=math.hypot(x,z)
            lane=wards.street(plot)
            if not min(r,lane)<edge<max(r,lane):continue
            sign=1 if r<edge else -1
            intervals=[]
            if 'kit' not in plot:intervals.append((-2.36,2.36))
            else:
                w,_,_,style,_=plot['kit']
                wing,stairs=plot.get('wing'),plot.get('stairs',False)
                if wing or stairs:
                    intervals.append((-w/2-.246,w/2+.237))
                else:
                    for u,y,span in doors(w,style):
                        if y==0:intervals.append((u-span*.5-.386,u+span*.5+.386))
                    if style%5==1:intervals.append((w/2-.896,w/2+.08))
            for u,v in intervals:
                # Local +X goes south for an inward-facing front.
                start,end=sorted(plot['angle']-sign*math.asin(i/edge) for i in (u,v))
                gaps.append(((start+end)*.5,(end-start)*.5))
    if edge<street_radius(k):
        for tower in terrace_layout()[1]:
            if tower['level']==k:gaps.append((tower['angle'],1.496/edge))
    return sorted(gaps)


def kerb_segments(k,r,a,b):
    """An unbroken kerb across a lane, postern or gate cuts its approach."""
    gaps=[(GATES[k],(AVENUE_HALF if not k else 6.08)/r),*kerb_approaches(k,r)]
    if k==0:
        if row_front(0,'mid_in')-.71<=r<=row_front(0,'mid_out')+.71:
            gaps.extend((angle,2.935/r) for angle in LANES)
    else:
        gaps.append((postern_angle(k),2.64/r))
    gaps.append((ramp_angles(k+1)[0],5.21/r))
    for middle,half in sorted(gaps):
        start,end=middle-half,middle+half
        if end<=a:continue
        if start>=b:break
        if start>a+.06/r:yield a,start
        a=max(a,end)
    if a<b-.06/r:yield a,b


def pave_lanes(road,edges):
    """Lay out water channels, gutter inlets and edge stones along the
    paved cross lanes. Keep a clear strip through each arch and curb cut.
    """
    inner=row_front(0,'mid_in')-.59
    outer=row_front(0,'mid_out')+.53
    for angle in LANES:
        if abs(angle)>2.16:continue
        yaw=PI/2-angle
        def point(x,r,h):
            return (r*math.cos(angle)+x*math.sin(angle),h,
                    r*math.sin(angle)-x*math.cos(angle))
        for x,w,y,tint in ((0,3.76,.041,1.093),(-2.317,.812,.044,.934),(2.317,.812,.044,.934)):
            a,b=x-w/2,x+w/2
            road.quad(point(a,inner,y),point(a,outer,y),point(b,outer,y),point(b,inner,y),'paving',tint)
        for s in (-1,1):
            x=s*1.894
            for j in range(9):
                width=(outer-inner)/9
                r=inner+(j+.5)*width
                edges.box(point(x,r,.044),(.139,.049,width-.023),'trim',yaw,.85)
            for r in (inner+1.225,outer-1.225):
                edges.box(point(s*2.203,r,.044),(.366,.032,.717),'dark',yaw)
                for j in range(7):
                    edges.box(point(s*2.203,r+.103*(j-3),.068),(.382,.033,.059),'metal',yaw,.643)


def build_streets(Batch):
    road, kerbs = Batch(), Batch()
    def edge_stones(k,edge,a,c):
        for lo,hi in kerb_segments(k,edge,a,c):
            middle=(lo+hi)*.5
            kerbs.box(radial(edge,middle,HEIGHTS[k]+.07),((hi-lo)*edge+.02,.14,.3),'trim',PI/2-middle)
    pave_lanes(road,kerbs)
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
                edge_stones(k,edge,a,c)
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
                    edge_stones(k,edge,a,c)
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
    """Candidate posts. wards.lit_street fits them between actual doors."""
    out = []
    rs, ws = street_radius(k), street_width(k)
    for j in range(-40, 41):
        a = j*26.0/rs
        if abs(a) > ARC-.1:
            continue
        if not k and any(abs(a-lane)*rs<3.36 for lane in LANES):continue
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
            if not k and any(abs(a-lane)*ro<3.36 for lane in LANES):continue
            rr = ro+(wo/2-.9)*(1 if j % 2 else -1)
            out.append((rr*math.cos(a), HEIGHTS[k], rr*math.sin(a)))
    return out
