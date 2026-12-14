"""The sixth-circle Houses of Healing, V.8 and VI.5.

Lawns and trees by the south wall, eastward windows and a place to walk up
to the parapet. The two wards and their open galleries are a reconstruction.
"""
from math import ceil, pi

from lampwrights import cage
from infirmary import FLOOR, SILL, HOSPITAL, SPAN, RISE, infirmary
from circles import HEIGHTS, RADII, WALL_H, WALL_T, WALL_WALK, arc_box, radial

LEVEL = 5
# Radius, bearing, gallery faces out (+1) or in (-1), height to eaves.
WARDS = ((95.4, 1.295, 1, HOSPITAL), (122.8, 1.785, -1, 10.4))
WALK = WALL_H[LEVEL] + WALL_WALK


# The higher eastern ward can look over the wall towards the plain.
# Keep the doors above the masonry sill and at the exact finished walk.
THRESHOLD = .285
GALLERY = 5.807
WINDOW_OFFSET = .77


def ward(Batch, facade, roof, height):
    """The five-bay loggia faces the road in both wards."""
    b = Batch()
    east = height == HOSPITAL
    sills = (6.535, 10.535, SILL) if east else (6.535,)
    for width, origin, yaw in ((24, (0, 0, 4.5), 0), (24, (0, 0, -4.5), pi),
                               (9, (12, 0, 0), pi/2), (9, (-12, 0, 0), -pi/2)):
        bays = 5 if width == 24 else 2
        openings = []
        trims = Batch()
        for j in range(bays):
            x = ((j+.5)/bays-.5)*width
            entrance = j == 2 and yaw == 0
            if entrance:
                openings.append((-1.08, 1.08, THRESHOLD, 4.09, 'oak'))
            else:
                openings.append((x-.68, x+.68, 1.25, 3.68, 'dark'))
            for sill in sills:
                if entrance and sill == sills[0]:
                    openings.append((-.997, .997, GALLERY, 9.41, 'oak'))
                    continue
                # Two uninterrupted views to the east from the upper
                # chamber, with deep sills and no painted backdrop.
                if sill == SILL and yaw == pi/2:
                    openings.append((x-SPAN*.5, x+SPAN*.5, sill, sill+RISE, 'air'))
                    continue
                for offset in (-WINDOW_OFFSET, WINDOW_OFFSET):
                    pane = 'glow' if j == 1 and sill > 10 else 'dark'
                    if sill == SILL and width == 24 and j == (4 if yaw == 0 else 0):
                        pane = 'air'
                    openings.append((x+offset-.54, x+offset+.54, sill, sill+2.28, pane))
                # Each enclosing archivolt clears both lights and the
                # cornice. A stone roundel fills the tympanum.
                spring = sill+1.74
                trims.arch((x, spring, .078), 2.91, 0, .175, .25, steps=16)
                for side in (-1, 1):
                    u = x+side*1.541
                    trims.box((u, sill+.84, .087), (.175, 1.83, .21), 'trim')
                    trims.box((u, spring-.055, .097), (.271, .15, .352), 'trim')
                trims.tube((x, sill+2.505, .001), (x, sill+2.505, .136), .376, .379, 'trim', 12)
                trims.tube((x, sill+2.505, .137), (x, sill+2.505, .142), .248, .248, 'dark', 12)
                trims.box((x, sill+2.505, .157), (.47, .064, .063), 'trim')
                trims.box((x, sill+2.505, .158), (.063, .47, .062), 'trim')
                trims.tube((x, sill-.12, .106), (x, spring+.225, .106), .123, .086, 'trim')
                trims.box((x, spring, .125), (.34, .16, .371), 'trim')
        facade(b, width, height, origin, yaw, openings, arched=True)
        b.append(trims, origin, yaw)
    if east:
        infirmary(b, facade)
        b.box((0, 14.332, 0), (24.35, .216, 9.326), 'trim')
    # Sink the plinth through the terrace; return the cornice under the
    # hipped roof, with its ridge parallel to the street.
    b.box((0, .05, 0), (24.3, .46, 9.3), 'stone', shade=.82)
    b.box((0, 5.5, 0), (24.26, .24, 9.26), 'trim')
    b.box((0, height-.16, 0), (24.88, .34, 9.88), 'trim')
    cover = Batch()
    roof(cover, 9, 24, height, 3.9, True)
    b.append(cover, yaw=pi/2)
    for x in (-9.8, 9.8):
        b.box((x, height+1.85, -2.1), (.94, 4, .94), 'stone', shade=.93)
        b.box((x, height+3.99, -2.1), (1.2, .28, 1.2), 'trim')
    # One shared support per spring, including both ends. The haunches
    # meet the underside of the gallery roof on the arch's outer curve.
    for j in range(6):
        x = (j-2.5)*4.6
        b.box((x, .31, 6.7), (.93, .88, .93), 'stone')
        b.tube((x, .75, 6.7), (x, 2.92, 6.7), .34, .27, 'trim', 8)
        b.box((x, 3.01, 6.7), (.94, .2, .96), 'trim')
        if j < 5:
            b.arch((x+2.3, 0, 6.7), 3.9, 3.11, .35, .76, steps=12)
    b.box((0, 5.54, 5.76), (24, .3, 2.8), 'stone', shade=.9)
    # A walkable loggia above the open arcade, short parapet and
    # pierced balustrade. A few of the tall windows reach the landing.
    b.box((0, 5.742, 5.76), (24.24, .13, 3), 'paving')
    b.box((0, 5.91, 7.06), (24.32, .21, .36), 'stone')
    b.box((0, 6.87, 7.06), (24.46, .16, .41), 'trim')
    for j in range(51):
        x=(j-25)*.47
        if not j%10:
            b.box((x,6.47,7.06),(.44,1.24,.46),'stone')
            b.box((x,7.12,7.06),(.58,.15,.57),'trim')
            b.box((x,7.27,7.06),(.39,.17,.39),'trim')
        else:
            b.tube((x,5.99,7.06),(x,6.29,7.06),.13,.083,'trim',6)
            b.tube((x,6.29,7.06),(x,6.81,7.06),.083,.122,'trim',6)
    for sign in [-1,1]:
        b.box((sign*11.75,6.26,5.76),(.4,1.06,2.65),'stone')
        b.box((sign*11.75,6.88,5.76),(.48,.16,2.79),'trim')
    b.box((0, .086, 4.81), (3.37, .155, .86), 'paving')
    b.box((0, .201, 4.65), (3.06, .16, .534), 'trim')
    for x in (-11.68, 11.68):
        for z in (-4.215, 4.215):
            b.box((x, height*.493, z), (.84, height*.966, .78), 'stone', shade=.94)
            b.box((x, height-.532, z), (1.18, .332, 1.13), 'trim')
            b.box((x, .544, z), (1.064, .57, .936), 'trim')
    for j in range(-21, 22):
        for z in (-4.667, 4.667):
            b.box((j*.525, height-.457, z), (.224, .326, .25), 'trim')
    return b


def garden_strip(b, r0, r1, a0, a1, y0, y1, mat, shade=1):
    """Closed ends only, no coincident interior caps."""
    count = ceil((a1-a0)*r1/2.5)
    for i in range(count):
        left = a0+(a1-a0)*i/count
        right = a0+(a1-a0)*(i+1)/count
        arc_box(b, r0, r1, left, right, y0, y1, mat, shade, faces='oit')
    for a, first, last in ((a0, r0, r1), (a1, r1, r0)):
        b.quad(radial(first, a, y0), radial(first, a, y1),
               radial(last, a, y1), radial(last, a, y0), mat, shade)


def wall_stair(b):
    """Two flights with a resting place; arrive flush with the wall walk."""
    r = RADII[LEVEL]-WALL_T
    a = 1.30
    top = .04
    for i in range(51):
        landing = i in (25, 50)
        next_a = a-(2.8 if landing else .31)/(r-1.6)
        previous = top
        if not landing:
            top += (WALK-.045)/49
        # The last landing runs underneath the wall's overhanging coping.
        # Keep the stone 5 mm below the walk to avoid coplanar faces.
        outer = r+.04
        arc_box(b, r-3.52, outer, next_a, a, -.12, top, 'stone', .89, faces='i')
        arc_box(b, r-3.52, outer, next_a, a, -.12, top, 'paving', faces='t')
        if not landing:
            b.quad(radial(outer, a, -.12 if i == 0 else previous), radial(outer, a, top),
                   radial(r-3.52, a, top), radial(r-3.52, a, -.12 if i == 0 else previous), 'trim')
        if not i or landing or i % 4 == 0:
            b.tube(radial(r-3.34, a, top-.22), radial(r-3.34, a, previous+1), .11, .1, 'trim', 6)
        b.tube(radial(r-3.34, a, previous+1), radial(r-3.34, next_a, top+1), .09, .09, 'wood', 6)
        a = next_a
    b.quad(radial(r-3.52, a, -.12), radial(r-3.52, a, top),
           radial(outer, a, top), radial(outer, a, -.12), 'stone')


def survey(transform):
    radius, angle, side, _ = WARDS[0]
    origin = radial(radius, angle, HEIGHTS[LEVEL])
    yaw = side*pi/2-angle
    def position(x, y, z):
        return [round(c, 4) for c in transform((x, y, z), origin, yaw)]
    return dict(level=LEVEL+1, reference="RotK V.8, VI.5", reconstruction=True,
                wards=[list(radial(r, a, HEIGHTS[LEVEL])) for r, a, _, _ in WARDS],
                floor=round(HEIGHTS[LEVEL]+FLOOR, 4),
                sills=[position(12, SILL, s*2.25) for s in (-1, 1)],
                viewpoints=[position(10.35, FLOOR+1.665, s*2.25) for s in (-1, 1)])


def stone_seat(Batch, variant):
    """A long pale seat on a pair of carved and flared trestles."""
    b = Batch()

    def moulding(cx, profile, material):
        previous = None
        for y, x, z, cut, tint in profile:
            rim = [(cx+u, y, w) for u,w in
                   ((-x+cut,-z),(x-cut,-z),(x,-z+cut),(x,z-cut),
                    (x-cut,z),(-x+cut,z),(-x,z-cut),(-x,-z+cut))]
            if previous:
                for j in range(8):
                    b.quad(previous[j-1], rim[j-1], rim[j], previous[j], material, tint)
            else:
                b.face(rim, material, tint)
            previous = rim
        b.face(rim[::-1], material, tint)

    moulding(0, ((.397,1.119,.269,.029,.74),(.429,1.132,.283,.033,.87),
                 (.456,1.163,.305,.048,.93),(.47,1.167,.309,.048,.82),
                 (.477,1.151,.297,.04,.71),(.489,1.175,.32,.046,1.01),
                 (.557,1.175,.32,.046,.96),(.574,1.168,.315,.046,1.063),
                 (.58,1.157,.301,.041,1.0)), 'trim')
    for cx in (-.852,.852):
        moulding(cx, ((.023,.156,.255,.027,.73),(.101,.156,.255,.027,.91),
                      (.117,.145,.235,.019,1.),(.119,.118,.202,.021,.78),
                      (.145,.119,.213,.02,.85),(.16,.109,.195,.021,1.),
                      (.293,.109,.187,.021,.87),(.346,.131,.22,.027,.86),
                      (.367,.159,.254,.031,.93),(.406,.159,.254,.031,1.)), 'trim')
        # Stone vines on the two end faces. Stem and leaf are in relief.
        for side in (-1, 1):
            x = cx+side*.108
            for k in (-1,1):
                for j in range(3+variant%2):
                    h = .033+.011*(variant//2)
                    u = (.051+j*h*.68)*k
                    b.tube((x,.168,u-k*.044), (x,.209+j*.015,u), .01,.015,'trim',6)
                    b.tube((x,.209+j*.015,u), (x,.271+j*.008,u+k*.029), .015,.002,'trim',6)
            b.tube((x,.168,0),(x,.252,0),.009,.018,'trim',6)
            b.tube((x,.252,0),(x,.295,0),.018,.001,'trim',6)
    return b


def garden_lamp(b, angle):
    """One of the openwork hexagonal lanterns from Rath Celerdain."""
    x,_,z = radial(121.55,angle,0)
    height, radius = .022, .279
    for h, r, mat in ((.206,.255,'stone'),(.273,.203,'trim'),(.309,.201,'trim'),
                      (.32,.155,'patina'),(.374,.161,'patina'),(.457,.104,'metal'),
                      (.721,.083,'metal'),(.728,.096,'patina'),(.782,.102,'patina'),
                      (.818,.068,'patina'),(2.139,.041,'metal'),(2.165,.066,'patina'),
                      (2.211,.072,'patina'),(2.249,.044,'metal'),(2.39,.057,'metal'),
                      (2.494,.098,'patina'),(2.563,.207,'patina'),(2.576,.209,'metal')):
        b.tube((x,height,z),(x,h,z),radius,r,mat,10)
        height, radius = h, r
    cage(b,x,height,z,.199,3,lit=True,emitter='lamp')


def build(Batch, facade, roof, tree):
    b = Batch()
    for radius, angle, side, height in WARDS:
        b.append(ward(Batch, facade, roof, height), radial(radius, angle, 0),
                 side*pi/2-angle)
    # Paved walks meet the 10 m street without blocking it. The lawns
    # stop short of the wall stair and leave an eastward corridor.
    garden_strip(b, 92.5, 105.15, 1.132, 1.899, -.12, .04, 'paving', .97)
    garden_strip(b, 115.4, 129.98, 1.09, 1.902, -.12, .04, 'paving', .97)
    for i, (start, end) in enumerate(((1.115, 1.236), (1.268, 1.38),
                                      (1.408, 1.52), (1.548, 1.653))):
        for r in (116.7, 122.6):
            garden_strip(b, r, r+3.6, start, end, .035, .21, 'garden', .92+.04*i)
            for edge in (r, r+3.6):
                garden_strip(b, edge-.09, edge+.09, start, end, .025, .24, 'trim')
        tree(b, *radial(119.0, start+.032, .16), .72+.05*i, 'broad', i)
        tree(b, *radial(124.4, end-.025, .16), .69+.06*i, 'cypress', i)
        # A low stone seat on the central path.
        a = start+.053
        b.append(stone_seat(Batch,i), radial(121.87,a,0), pi/2-a)
    # The greensward continues between the south-facing wards, with a
    # second cross-path left open. Preserve the ten-metre main street.
    for start,end in ((1.458,1.625),(1.649,1.864)):
        garden_strip(b, 95.42, 103.5, start, end, .03, .17, 'garden')
        for r in (95.42,103.5):
            garden_strip(b, r-.12, r+.12, start, end, .035, .199, 'trim')
    for i, a in enumerate((1.507, 1.575, 1.699, 1.822)):
        tree(b, *radial(98.2, a, .115), .82+.11*(i%3), 'broad', i+4)
    # A path between the beds looks south. Small lamp bases alternate
    # with the seats, clear of both flights of the stair.
    for angle in (1.251,1.393,1.534):
        garden_lamp(b,angle)
    wall_stair(b)
    result = Batch()
    result.append(b, (0, HEIGHTS[LEVEL], 0))
    return result
