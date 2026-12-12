"""The sixth-circle Houses of Healing, V.8 and VI.5.

Lawns and trees by the south wall, eastward windows and a place to walk up
to the parapet. The two wards and their open galleries are a reconstruction.
"""
from math import ceil, pi

from circles import HEIGHTS, RADII, WALL_H, WALL_T, WALL_WALK, arc_box, radial

LEVEL = 5
# Radius, bearing, gallery faces out (+1) or in (-1), height to eaves.
WARDS = ((95.4, 1.80, 1, 14.4), (122.8, 1.995, -1, 10.4))
WALK = WALL_H[LEVEL] + WALL_WALK


def ward(Batch, facade, roof, height):
    """The five-bay loggia faces the road in both wards."""
    b = Batch()
    for width, origin, yaw in ((24, (0, 0, 4.5), 0), (24, (0, 0, -4.5), pi),
                               (9, (12, 0, 0), pi/2), (9, (-12, 0, 0), -pi/2)):
        bays = 5 if width == 24 else 2
        openings = []
        for j in range(bays):
            x = ((j+.5)/bays-.5)*width
            if j == 2 and yaw == 0:
                openings.append((x-1.08, x+1.08, 0, 3.2, 'wood'))
            else:
                openings.append((x-.68, x+.68, 1.25, 3.56, 'dark'))
            # Paired tall windows under a common string course.
            for sill in ([6.45, 10.75] if height > 12 else [6.45]):
                for offset in (-.77, .77):
                    pane = 'glow' if j == 1 and sill > 10 else 'dark'
                    openings.append((x+offset-.54, x+offset+.54, sill, sill+2.64, pane))
        facade(b, width, height, origin, yaw, openings)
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
    b.box((0, 5.74, 5.76), (24.24, .13, 3), 'roof')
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
    a = 1.51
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


def build(Batch, facade, roof, tree):
    b = Batch()
    for radius, angle, side, height in WARDS:
        b.append(ward(Batch, facade, roof, height), radial(radius, angle, 0),
                 side*pi/2-angle)
    # Paved walks meet the 10 m street without blocking it. The lawns
    # stop short of the wall stair and leave an eastward corridor.
    garden_strip(b, 92.5, 105.15, 1.475, 1.966, -.12, .04, 'paving', .97)
    garden_strip(b, 115.4, 129.98, 1.30, 2.112, -.12, .04, 'paving', .97)
    for i, (start, end) in enumerate(((1.325, 1.446), (1.478, 1.59),
                                      (1.618, 1.73), (1.758, 1.863))):
        for r in (116.7, 122.6):
            garden_strip(b, r, r+3.6, start, end, .035, .21, 'garden', .92+.04*i)
            for edge in (r, r+3.6):
                garden_strip(b, edge-.09, edge+.09, start, end, .025, .24, 'trim')
        tree(b, *radial(118.5, start+.032, .16), .72+.05*i, 'broad', i)
        tree(b, *radial(124.4, end-.025, .16), .69+.06*i, 'cypress', i)
        # A low stone seat on the central path.
        a = start+.053
        yaw = pi/2-a
        for offset in (-.007, .007):
            b.box(radial(121.87, a+offset, .21), (.25, .38, .52), 'stone', yaw)
        b.box(radial(121.87, a, .49), (2.35, .18, .64), 'trim', yaw)
    garden_strip(b, 94.1, 102, 1.498, 1.626, .03, .17, 'garden')
    for i, a in enumerate((1.525, 1.597)):
        tree(b, *radial(98, a, .12), .84, 'broad', i+4)
    wall_stair(b)
    result = Batch()
    result.append(b, (0, HEIGHTS[LEVEL], 0))
    return result
