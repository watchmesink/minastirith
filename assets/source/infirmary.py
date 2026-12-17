"""An eastward window (RotK VI.5). Only the direction is specified.
The floor, the two open arches, the single-bed chamber and its contents
are one way of giving that view over the gate towers before the siege.
The ward faces outwards. Local +X points along the street towards the east.
"""
from math import pi, sin, cos

from chambers import chair, hanging
from citadel import _lantern
from linen import bed, basin, bolster
from street import pottery, herb_pot, profile
from tracery import reveal

HOSPITAL = 19.36
FLOOR = 14.655
SILL = 15.427
SPAN = 2.65
RISE = 3.115
CLOTH = (.899, .867, .768, 1.)


def dressed_wall(b, facade, *layout):
    """Pale, fine-grained ashlar in the sickroom. The coarser
    structural blocks remain visible outside on the street.
    """
    first = len(b.m)
    facade(b, *layout)
    for i in range(first, len(b.m)):
        if b.m[i] == 'stone':
            b.m[i] = 'trim'
            b.colors[i] = (.96, .937, .86, 1.)


def flags(b, west, east, half):
    """Fine limestone flags meeting a green stone border under the dado."""
    w = (east-west)/6
    d = half/5
    y = FLOOR
    b.box(((east+west)*.5, y-.13, 0), (east-west+.71, .217, 8.85), 'stone', shade=.382)
    for i in range(6):
        for j in range(10):
            if i in (0, 5) or j in (0, 9):
                tint = (.462, .532, .469, 1.)
            else:
                shade = .827+((7*i+3*j)%11)*.012
                tint = (shade, .946*shade, .884*shade, 1.)
            b.box((west+w*(i+.5), y-.041, d*(j-4.5)), (w-.006, .082, d-.006), 'trim', shade=tint)


def lining(b, facade, origin, yaw, w, openings):
    """Inside skin of a wall. Meet the outside splay along the exact
    semicircle, without a second copy of the sill or underside of the arch.
    """
    q = type(b)()
    base = SILL-FLOOR
    lights = [(x-r, x+r, base, base+h, 'open') for x, r, h in openings]
    dressed_wall(q, facade, w, HOSPITAL-FLOOR-.14, (0, 0, 0), 0, lights)
    for x, r, h in openings:
        y = base+h-r
        spring = [(x+r*cos(k*pi/12), y+r*sin(k*pi/12), 0) for k in range(13)]
        for a, c in zip(spring, spring[1:]):
            points = [c, a]
            if a[1] < y+r-1e-5:
                points.append((a[0], y+r, 0))
            if c[1] < y+r-1e-5:
                points.append((c[0], y+r, 0))
            q.face(points, 'trim', (.96, .937, .86, 1.))
        depth = .145 if r > 1 else .09
        q.arch((x, y, .057), 2*r, 0, depth, .172, steps=12)
        q.box((x, base-.072, .072), (2*r+depth*2+.135, .144, .337), 'trim')
        for side in (-1, 1):
            u = x+(r+depth*.5)*side
            q.box((u, (base+y)*.5, .047), (depth, y-base, .156), 'trim')
            q.box((u, y, .075), (depth+.108, .16, .227), 'trim')
    q.box((0, .186, .062), (w, .372, .197), 'trim', shade=.91)
    q.box((0, .424, .083), (w, .105, .227), 'trim')
    b.append(q, origin, yaw)


def dispensary(b):
    """A work table below the western lamp. Small jars and a linen roll."""
    x, z, y = 7.622, 2.72, FLOOR
    for j in range(5):
        b.box((x+(j-2)*.151, y+.891, z), (.149, .086, 1.817), 'wood', shade=.96-j*.052)
    for k in (-1, 1):
        b.box((x, y+.772, z+k*.76), (.523, .177, .069), 'wood')
        b.box((x+k*.304, y+.772, z), (.074, .177, 1.44), 'wood')
        for s in (-1, 1):
            profile(b, (x+k*.304, y, z+s*.75), [(0, .051), (.09, .053), (.227, .026),
                    (.479, .049), (.537, .038), (.641, .032), (.693, .056), (.862, .052)], 9, 'wood')
    y += .934
    pottery(b, x+.11, y, z-.59, .714, (.367, .506, .373, 1.))
    pottery(b, x-.139, y, z-.321, .52, (.722, .644, .526, 1.))
    pottery(b, x+.148, y, z-.167, .621, (.624, .473, .295, 1.), 2)
    for i in range(3):
        shade = (CLOTH, (.479, .587, .538, 1.), CLOTH)[i]
        bolster(b, x+.037*i, y+.041+i*.071, z+.389, .48, .096, .573,
                shade, soft=False, angle=(i-1)*.153)


def infirmary(b, facade):
    west = 6.944
    east = 12-reveal(SPAN*.5)
    half = 4.5-reveal(.54)
    y = FLOOR
    centre = (west+east)*.5
    w = east-west
    # Closing the partition and the ceiling prevents looking through
    # from this chamber into the unmodelled parts of the western ward.
    dressed_wall(b, facade, half*2, HOSPITAL-y-.14, (west, y, 0), pi/2, [(-.875, .875, 0, 3.117, 'oak')])
    flags(b, west, east, half)
    for s in (-1, 1):
        b.box((west+.061, y+.186, 2.63*s), (.182, .372, 3.035), 'trim', shade=.89)
        b.box((west+.083, y+.424, 2.63*s), (.219, .105, 3.012), 'trim')
    b.box((centre, HOSPITAL-.21, 0), (w+.83, .224, 8.96), 'wood', shade=.86)
    lining(b, facade, (east, y, 0), -pi/2, half*2, [(k*2.25, SPAN*.5, RISE) for k in (-1, 1)])
    for s in (-1, 1):
        lining(b, facade, (centre, y, half*s), pi/2+s*pi/2, w,
               [(s*(centre-9.6)+u, .54, 2.28) for u in (-.77, .77)])
        b.box((centre, y+4.109, s*3.923), (w, .328, .446), 'trim')
        # A curtain drawn back on each side of the arches. The two
        # central folds leave room for the bracket between the lights.
        for z in (.627, 3.837):
            hanging(b, east-.322, y+.14, z*s, .533, 3.921, 3, 1,
                    (.087 if z>3 else -.071)*s, CLOTH)
        b.tube((east-.305, y+4.074, s*.269), (east-.305, y+4.074, s*4.127), .048, .048, 'metal', 9)
        for z in (.301, 3.952):
            b.tube((east, y+4.081, s*z), (east-.338, y+4.081, s*z), .052, .052, 'metal', 8)
    for j in range(-3, 4):
        z = j*1.19
        b.box((centre, y+4.244, z), (w+.11, .311, .193), 'wood')
        for side in (-1, 1):
            x = centre+(w*.5-.251)*side
            b.box((x, y+3.986, z), (.542, .231, .246), 'wood')
            b.box((x+.111*side, y+3.836, z), (.347, .119, .217), 'wood')
    bed(b, 7.82, y, -2.497, 1)
    basin(b, 9.397, y, -3.485, -1)
    dispensary(b)
    chair(b, 9.853, y, 1.234, pi*.472)
    pot = type(b)()
    herb_pot(pot, 0, 0, 0, 41)
    b.append(pot, (east+.102, SILL, -1.407), scale=(.526,)*3)
    _lantern(b, (west, y+2.855, 2.574), (1, 0), .492)
    _lantern(b, (east, y+3.191, 0), (-1, 0), .532)
