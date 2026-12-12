"""Reusable architectural kits for the film-informed city reconstruction.

Builders receive the geometry class and small city-specific helpers so this
module stays independent from the scene exporter and its coordinate constants.
"""
import math
import palace
from citadel import arched_wall

HOUSE_KITS = (
    (7.5, 11.0, 14.1, 'gable'), (8.5, 12.0, 18.8, 'gable'),
    (9.5, 13.0, 20.7, 'flat'), (11.0, 15.0, 28.5, 'gable'),
    (6.8, 10.0, 25.1, 'flat'), (8.0, 14.0, 13.7, 'hip'),
    (10.0, 12.0, 22.4, 'gable'), (7.8, 10.5, 16.9, 'cupola'),
    (6.6, 10.5, 17.2, 'flat'), (8.2, 12.5, 20.8, 'hip'),
    (9.3, 13.0, 16.2, 'dome'), (6.2, 9.5, 22.0, 'flat'),
    (10.2, 14.5, 24.5, 'gable'), (7.4, 11.8, 29.3, 'cupola'),
)
HOUSE_KIT_COUNT = len(HOUSE_KITS)


def build_house(Batch, variant, detail=True, *, facade, roof, transform, PI, TAU):
    w, d, h, style = HOUSE_KITS[variant % HOUSE_KIT_COUNT]
    b = Batch()
    if detail:
        fronts = [(w, (0, 0, d/2), 0), (w, (0, 0, -d/2), PI),
                  (d, (w/2, 0, 0), PI/2), (d, (-w/2, 0, 0), -PI/2)]
        for width, origin, yaw in fronts:
            facade(b, width, h, origin, yaw, True, origin[2] > 0)
        b.box((0, .3, 0), (w+.3, .6, d+.3), 'stone')
        floors = max(1, round(h/3.35))
        for y in [(k+1)*h/floors-.12 for k in range(floors)]:
            b.box((0, y, 0), (w+.26, .2, d+.26), 'trim')
        for x in [-w/2, w/2]:
            for z in [-d/2, d/2]:
                b.box((x, h/2, z), (.35, h, .35), 'trim')
        b.box((w*.28, h+1.7, -d*.18), (.9, 3.4, 1.0), 'stone')
        b.box((w*.28, h+3.48, -d*.18), (1.13, .28, 1.2), 'trim')
        b.box((0, .11, d/2+.45), (2.35, .22, 1.15), 'paving')
        # Projecting eaves, a stepped plinth and chimney pots add relief.
        b.box((0, h+.04, 0), (w+.7, .34, d+.7), 'trim')
        b.box((0, .98, 0), (w+.5, .32, d+.5), 'trim')
        for dx in [-.32, .32]:
            b.tube((w*.28+dx, h+3.5, -d*.18), (w*.28+dx, h+4.4, -d*.18), .17, .14, 'stone', 6)
        if h > 19:
            b.box((-w*.3, h+1.6, d*.18), (.95, 3.4, 1.0), 'stone')
            b.box((-w*.3, h+3.4, d*.18), (1.18, .28, 1.2), 'trim')
        kit = variant % HOUSE_KIT_COUNT
        if kit % 3 == 0 and h > 16:
            # Corbelled oriel bay over the street door, sized to whole window bays.
            cols = max(1, round(w/3.0))
            bay = 2.5 if cols % 2 else w/cols+1.5
            oy, oh = h*.42, min(7.0, h*.34)
            b.box((0, oy+oh/2, d/2+.5), (bay, oh, 1.0), 'stone')
            b.box((0, oy-.25, d/2+.4), (bay-.5, .5, .8), 'trim')
            b.box((0, oy-.7, d/2+.25), (bay-1.2, .45, .5), 'trim')
            b.box((0, oy+oh+.15, d/2+.5), (bay+.3, .3, 1.25), 'trim')
            lights = [-.55, .55] if bay < 3 else [-1.25, 0, 1.25]
            for k in range(max(1, int(oh/3.2))):
                for lx in lights:
                    b.box((lx, oy+1.75+k*3.2, d/2+1.01), (.6, 1.5, .06), 'dark')
            b.face([(-bay/2-.15, oy+oh+.3, d/2+1.12), (bay/2+.15, oy+oh+.3, d/2+1.12),
                    (0, oy+oh+1.5, d/2)], 'roof')
        if h > 22:
            # Round corner turret on a corbel cone, with a conical cap.
            tx, tzc = w/2-.1, d/2-.1
            b.tube((tx, h*.58, tzc), (tx, h*.58+1.4, tzc), .25, 1.15, 'trim', 8)
            b.tube((tx, h*.58+1.4, tzc), (tx, h+1.6, tzc), 1.15, 1.15, 'stone', 8)
            b.tube((tx, h+1.5, tzc), (tx, h+1.9, tzc), 1.4, 1.4, 'trim', 8)
            b.tube((tx, h+1.9, tzc), (tx, h+5.2, tzc), 1.35, 0, 'roof', 8)
            for ty in [h*.72, h*.88]:
                b.box((tx+.8, ty, tzc+.8), (.3, 1.3, .3), 'dark', PI/4)
    else:
        b.box((0, h/2, 0), (w, h, d), 'stone')
        for width, origin, yaw in [(w, (0, 0, d/2+.02), 0),
                                   (w, (0, 0, -d/2-.02), PI),
                                   (d, (w/2+.02, 0, 0), PI/2),
                                   (d, (-w/2-.02, 0, 0), -PI/2)]:
            floors = max(1, round(h/3.35))
            cols = max(1, round(width/3.0))
            for floor in range(floors):
                for j in range(cols):
                    cx = (j+.5)*width/cols-width/2
                    y = 1.3+floor*h/floors
                    p = [transform((cx-.43, y, 0), origin, yaw),
                         transform((cx+.43, y, 0), origin, yaw),
                         transform((cx+.43, y+1.55, 0), origin, yaw),
                         transform((cx-.43, y+1.55, 0), origin, yaw)]
                    b.face(p, 'dark')

    roof_height = 3.4+w*.18
    if style == 'flat':
        b.box((0, h+.08, 0), (w+.35, .2, d+.35), 'paving')
        for z in [-d/2, d/2]:
            b.box((0, h+.82, z), (w+.4, 1.6, .55), 'stone')
            b.box((0, h+1.65, z), (w+.6, .18, .75), 'trim')
            for k in range(round(w/2.5)+1):
                x = -w/2+k*w/round(w/2.5)
                b.box((x, h+2.1, z), (.9, .8, .7), 'stone')
        for x in [-w/2, w/2]:
            b.box((x, h+.82, 0), (.55, 1.6, d), 'stone')
        if variant % HOUSE_KIT_COUNT == 4:
            b.box((0, h+2.25, -d*.12), (w*.55, 4.5, d*.47), 'stone')
            roof(b, w*.55, d*.47, h+4.5, 2.2, True)
        roof_height = 2.3
    elif style == 'dome':
        b.box((0, h+.2, 0), (w+.4, .4, d+.4), 'trim')
        radius = min(w, d)*.48
        for j in range(8):
            a, c = j*PI/16, (j+1)*PI/16
            b.tube((0, h+radius*math.sin(a), 0),
                   (0, h+radius*math.sin(c), 0),
                   radius*math.cos(a), radius*math.cos(c),
                   'stone', 16)
        b.tube((0, h+radius, 0), (0, h+radius+1.5, 0), .22, 0, 'trim', 8)
        roof_height = radius+1.5
    elif style == 'cupola':
        b.box((0, h+.22, 0), (w+.4, .44, d+.4), 'trim')
        radius = w*.48
        for j in range(8):
            a, c = j*PI/16, (j+1)*PI/16
            b.tube((0, h+radius*math.sin(a), 0),
                   (0, h+radius*math.sin(c), 0),
                   radius*math.cos(a), radius*math.cos(c),
                   'stone', 16)
        b.tube((0, h+radius, 0), (0, h+radius+1.7, 0), .27, 0, 'trim', 8)
        roof_height = radius+1.7
    else:
        roof(b, w, d, h, 3.4+w*.18, style == 'hip', 'roof_warm' if variant == 6 else 'roof')
        if detail:
            for dx in [-w*.26, w*.26]:
                dz = d/2-.35
                b.box((dx, h+1.5, dz-1.0), (1.7, 2.3, 1.9), 'stone')
                b.box((dx, h+1.25, dz+.05), (.82, 1.4, .12), 'dark')
                b.face([(dx-.95, h+2.65, dz), (dx+.95, h+2.65, dz), (dx, h+3.75, dz)], 'stone')
                b.tube((dx-1.05, h+2.6, dz), (dx, h+3.8, dz), .11, .11, 'trim', 4)
                b.tube((dx, h+3.8, dz), (dx+1.05, h+2.6, dz), .11, .11, 'trim', 4)
            if style == 'gable' and variant % HOUSE_KIT_COUNT in (1, 12):
                # Crow-stepped parapet along the street gable.
                rise = 3.4+w*.18
                for k in range(4):
                    for side in (-1, 1):
                        b.box((side*(w/2+.2)*(1-(k+.5)/4.5), h+rise*(k+.5)/4.5+.35, d/2+.55),
                              (w/9+.25, rise/4.5+.5, .5), 'stone')
                b.box((0, h+rise+.45, d/2+.55), (.9, 1.3, .5), 'trim')
    return b, (w, d, h+roof_height)


def build_great_gate(Batch, *, transform, PI, x0=410.0):
    """The Great Gate at the east point of the first wall (radius x0).

    Revision 3019.14 follows the film arrival: two flat-topped, crenellated towers
    on corbel tables flank a tall round-headed gate; no pointed slate caps.
    """
    b = Batch()
    X = lambda dx: x0+dx
    origin = (x0, 0, 0)
    yaw = PI/2
    for side in [-1, 1]:
        tz = side*13.2
        for y, w, d, hh in [(10.5, 11.5, 16, 21), (21.3, 12.5, 17, 1), (24.6, 10.6, 14.2, 5.6)]:
            b.box(transform((tz, y, 0), origin, yaw), (w, hh, d), 'wall_dark' if y < 21 else 'stone', yaw)
        for y in [8, 15, 22.6]:
            b.box(transform((tz, y, 8.05), origin, yaw), (1.4, 3.4, .18), 'dark', yaw)
            b.arch(transform((tz, y+1.4, 8.2), origin, yaw), 1.5, .1, .4, .35, yaw)
        for offset in [-4.7, 4.7]:
            b.box(transform((tz+offset, 10.4, 8.2), origin, yaw), (1.4, 20.8, 3.5), 'trim', yaw)
        # Corbel table, machicolated parapet and merlons crown each tower.
        b.box((X(0), 21.0, tz), (17.2, .7, 12.6), 'trim')
        b.box((X(0), 27.6, tz), (15.6, .5, 11.8), 'trim')
        b.box((X(0), 28.7, tz), (16.6, 1.7, 12.8), 'stone')
        b.box((X(0), 29.62, tz), (16.9, .16, 13.1), 'trim')
        for k in range(6):
            b.box((X(8.1), 26.95, tz-5.2+k*2.08), (.8, .8, .55), 'trim')
            b.box((X(8.0), 30.4, tz-5.5+k*2.2), (.7, 1.4, 1.2), 'stone')
            b.box((X(-8.0), 30.4, tz-5.5+k*2.2), (.7, 1.4, 1.2), 'stone')
        for k in range(7):
            b.box((X(-7.0+k*2.33), 30.4, tz+side*6.1), (1.2, 1.4, .7), 'stone')
        # Square corner bartizans on corbels at the outer corners.
        for czs in [-5.6, 5.6]:
            b.box((X(7.6), 23.2, tz+czs), (2.4, .6, 2.4), 'trim')
            b.box((X(7.6), 25.5, tz+czs), (2.1, 4.0, 2.1), 'stone')
            b.box((X(7.6), 27.7, tz+czs), (2.5, .4, 2.5), 'trim')
            b.box((X(8.68), 25.5, tz+czs), (.08, 1.4, .4), 'dark')
        # Blind arcade on the outer face and a standard beside each tower.
        for az in [-3.4, 0, 3.4]:
            b.box((X(8.1), 13.5, tz+az), (.2, 5.0, 1.5), 'dark')
            b.arch((X(8.15), 16.0, tz+az), 1.7, 0, .35, .3, PI/2, 'trim', 8)
        b.tube((X(11), 0, side*21.5), (X(11), 13, side*21.5), .14, .1, 'metal', 6)
        b.face([(X(11), 12.7, side*21.5), (X(11), 12.2, side*21.5+2.6),
                (X(11), 8.6, side*21.5+2.2), (X(11), 8.9, side*21.5)], 'white_banner')
        # Narrow, elevated king figures flank the main opening.
        statue_z = side*25.2
        b.box((X(0), 1.2, statue_z), (3.4, 2.4, 3.4), 'trim')
        b.tube((X(0), 2.6, statue_z), (X(0), 8.3, statue_z), 1.05, .72, 'stone', 8)
        b.box((X(0), 2.49, statue_z), (3.9,.26,3.9), 'trim')
        b.tube((X(0), 6.7, statue_z), (X(0), 8.85, statue_z), .86, 1.14, 'trim', 12)
        for k in range(13):
            a = k*math.pi/6.5
            b.tube((X(math.cos(a)),2.62,statue_z+math.sin(a)),
                   (X(.73*math.cos(a)),7.1,statue_z+.73*math.sin(a)),.19,.07,'trim',5)
        for hand in (-1,1):
            b.tube((X(0),8.65,statue_z+hand*.91),(X(.32),7.37,statue_z+hand*1.03),.4,.29,'trim',8)
            b.tube((X(.32),7.37,statue_z+hand*1.03),(X(1.11),7.6,statue_z+hand*.14),.29,.21,'trim',8)
        b.tube((X(0),8.75,statue_z),(X(0),9.48,statue_z),.65,.43,'trim',9)
        b.tube((X(.08),9.23,statue_z),(X(.03),10.51,statue_z),.48,.67,'stone',10)
        b.tube((X(.05),10.38,statue_z),(X(.05),10.69,statue_z),.74,.81,'trim',10)
        b.tube((X(.68),9.94,statue_z),(X(.83),9.65,statue_z),.11,.16,'trim',6)
        for k in range(7):
            a = k*math.tau/7
            xx,zz = X(.67*math.cos(a)),statue_z+.67*math.sin(a)
            b.tube((xx,10.64,zz),(xx,11.22,zz),.16,.025,'trim',5)
    # Fill the two spandrels right up to the cross-gallery. The reveal and
    # stone orders use the same angular samples, including both springers.
    arched_wall(b, transform, (X(6.26),0,0), yaw, 15, 20.25, 12.52,
                15, 9.5, 'wall_dark', steps=24)
    b.arch(origin, 15.06, 9.5, 3.07, 13, yaw, 'trim', 24)
    # Nested archivolts, crowned voussoirs and recessed bronze stars.
    for r,thick,depth in [(7.52,.26,13.8),(8.08,.12,13.5),(9.83,.29,13.6)]:
        b.arch(origin,r*2,9.5,thick,depth,yaw,'trim',24)
    for j in range(23):
        a = (j+.5)*math.pi/23
        y, z = 9.5+9*math.sin(a),9*math.cos(a)
        b.tube((X(6.51),y,z),(X(6.66),y,z),.34,.27,'gold' if j%3==2 else 'stone',8)
    for side in (-1,1):
        for k in range(3):
            z = side*(8.07+k*.62)
            b.tube((X(6.46),0,z),(X(6.46),9.45,z),.33,.27,'trim',10)
            for y in (.16,1.02,9.21):
                b.tube((X(6.46),y,z),(X(6.46),y+.23,z),.41,.4,'trim',10)
    b.box((X(0), 22.7, 0), (12, 5, 19), 'stone')
    for k in range(5):
        b.box((X(6.2), 25.85, -5.6+k*2.8), (.7, 1.3, 1.3), 'stone')
    b.box((X(6.3), 23.9, 0), (1.4, 1.6, 12.5), 'stone')
    for k in range(5):
        b.box((X(6.4), 22.75, -5.0+k*2.5), (.7, .7, .6), 'trim')
    # The pre-siege iron leaves stand open on the city side. Each is
    # half the span, with a quarter-round head following the stone soffit.
    for side in (-1, 1):
        pivot = X(-8.1)
        z = side*7.42
        b.tube((pivot,0,z), (pivot,9.58,z), .36,.36,'metal',12)
        for y in (.45,3.8,7.2,9.3):
            b.tube((pivot,y-.1,z), (pivot,y+.1,z), .45,.45,'silver',12)
        for j in range(12):
            def top(k):
                a = PI*k/24
                return pivot-7.4*(1-math.cos(a)), 9.44+7.4*math.sin(a)
            x0,y0 = top(j)
            x1,y1 = top(j+1)
            for sign in (-1,1):
                face = z+sign*.16
                pts = [(x1,.11,face),(x0,.11,face),(x0,y0,face),(x1,y1,face)]
                b.face(pts if sign>0 else pts[::-1],'metal',.62 if j%2 else .72)
            b.quad((x0,y0,z-.16),(x1,y1,z-.16),(x1,y1,z+.16),(x0,y0,z+.16),'metal')
            b.tube((x0,y0,z),(x1,y1,z),.19,.19,'metal',6)
        b.box((pivot-7.39,8.43,z),(.15,16.76,.46),'metal')
        for y in (.62,3.8,7.2,9.3):
            b.box((pivot-3.68,y,z-side*.185),(7.36,.21,.13),'metal')
            for k in range(1,8):
                x = pivot-.94*k
                b.tube((x,y,z-side*.22),(x,y,z-side*.3),.084,.055,'silver',6)
        for k in (1,5):
            x = pivot-k-1.55
            b.tube((x,.34,z-.23),(x,.34,z+.23),.37,.37,'metal',10)
    # The White Tree relief rises over the gate's keystone.
    b.tube((X(6.2), 19.3, 0), (X(6.2), 24, 0), .2, .13, 'trim', 6)
    for sign in [-1, 1]:
        for yy in [20, 21.4, 22.6]:
            b.tube((X(6.2), yy, 0), (X(6.25), yy+1.2, sign*(24-yy)*.55), .15, .055, 'trim', 6)
    b.box((X(27), -.04, 0), (52, .15, 52), 'paving')
    # A small equestrian memorial stands beside, not in, the through-road.
    sx, sz = X(21), 21
    b.box((sx, .42, sz), (10, .84, 5.4), 'trim')
    b.tube((sx-.8, 2.05, sz), (sx+1.2, 2.05, sz), 1.1, .95, 'stone', 10)
    for x in [sx-1.6, sx+1.4]:
        for side in [-1, 1]:
            b.tube((x, 1.6, sz+side*.55), (x+.1, .72, sz+side*.58), .22, .12, 'stone', 7)
    b.tube((sx+1.0, 2.4, sz), (sx+2.0, 3.8, sz), .37, .22, 'stone', 8)
    b.tube((sx+2.0, 3.8, sz), (sx+2.35, 3.7, sz), .2, .12, 'trim', 8)
    b.tube((sx-.1, 3.7, sz), (sx+.1, 4.65, sz), .3, .16, 'trim', 8)
    b.box((sx+.1, 4.8, sz), (.7, .8, .65), 'trim')
    return b


def build_tower_and_court(Batch, *, furnishings=None, facade, rail, roof, transform, PI, TAU):
    b = Batch()
    h = 213.36
    # High Court paving: clipped to the inside of the citadel wall (inner face
    # r=82). Since revision 3019.17 the wall is closed and the court runs on
    # behind the Tower Hall. The prow deck and its battlement are in citadel.py.
    court_r = 81.8
    rim = [(court_r*math.cos(PI-TAU*k/128), court_r*math.sin(PI-TAU*k/128)) for k in range(128)]
    # Clockwise in plan faces up in +Y. A small radial fan avoids the
    # long, very thin triangles of a polygon triangulated from its rim.
    for (x,z),(u,v) in zip(rim,rim[1:]+rim[:1]):
        b.face([(0,h+.25,0),(x,h+.25,z),(u,h+.25,v)],'paving',1.23)
    for (xa, za), (xc, zc) in zip(rim, rim[1:]+rim[:1]):
        b.quad((xa, h+.25, za), (xc, h+.25, zc), (xc, h-.1, zc), (xa, h-.1, za), 'trim')

    # Tower Hall: a tiered, arcaded front with a central gable and twin towers.
    hall = Batch()
    # The west wall backs the dais. Tall openings to north and south
    # bring daylight into the side aisles.
    windows = [(x-1.8, x+1.8, y, y+8, 'dark') for x in (-16,-8,0,8,16) for y in (8.5,19)]
    facade(hall, 43, 30, (0, 0, -22.5), PI, windows)
    for bx in (-20,-12,-4,4,12,20):
        hall.box((bx, 13.5, -23.4), (1.7, 27, 1.8), 'stone')
        hall.box((bx, 27.2, -23.5), (2.1, .5, 2.1), 'trim')
    palace.hall_sides(hall,transform,Batch)
    interior=Batch()
    palace.gallery(hall,transform,interior)
    palace.portico(hall)
    # Front: three entrances, two arcaded window tiers, pilasters and courses.
    def arched(batch, x, y0, y1, width, z, mat='dark', steps=8):
        """Flat panel facing +Z: a rectangle with a semicircular head."""
        r = width/2
        points = [(x-r, y0, z), (x+r, y0, z)] if y1 > y0 else []
        points += [(x+r*math.cos(k*PI/steps), y1+r*math.sin(k*PI/steps), z)
                   for k in range(steps+1)]
        batch.face(points, mat)

    # Lights are grouped in threes and pairs between the pilasters.
    bays = [-18.6, -16.2, -10.4, -7.6, -2.6, 0, 2.6, 7.6, 10.4, 16.2, 18.6]
    ground = [(-3.6, 3.6, 0, 9.0, 'open'), (-11.4, -6.6, 0, 8.5, 'wood'),
              (6.6, 11.4, 0, 8.5, 'wood')]
    ground += [(x-.7, x+.7, 3.0, 8.5, 'dark') for x in [-18.6, -16.2, 16.2, 18.6]]
    lower = [(x-.8, x+.8, 13.6, 20.0, 'dark') for x in bays]
    upper = [(x-.65, x+.65, 22.4, 27.2, 'dark') for x in bays]
    facade(hall, 43, 30, (0, 0, 22.5), 0, ground+lower+upper)
    for px in [-21, -13.5, -4.5, 4.5, 13.5, 21]:
        hall.box((px, 15, 22.75), (1.35, 30, 1.1), 'trim')
    for yy in [12.9, 21.1, 29.6]:
        for side in (-1,1):
            hall.box((0,yy,22.64*side),(43.8,.5,.56),'trim')
            if yy>18:
                hall.box((21.6*side,yy,0),(.6,.5,45.8),'trim')
    hall.box((0, .25, 0), (43.6, .6, 45.6), 'trim')
    roof(hall, 43, 45, 30, 8, False, 'roof')
    # Stepped gable from tower to tower, with coped shoulders, statues on
    # alternate steps and a pointed crown. It stands proud of the roof's own
    # gable end (z=22.95) so its relief shows.
    zf, zb = 23.1, 22.1
    for k in range(6):
        half, y0 = 14.0-k*2.3, 30+k*2.4
        hall.box((0, y0+1.2, (zf+zb)/2), (half*2, 2.4, zf-zb), 'stone')
        for side in (-1, 1):
            hall.box((side*(half-.6), y0+2.52, (zf+zb)/2), (1.6, .28, zf-zb+.3), 'trim')
            if k in (1, 3):
                hall.box((side*(half-.65), y0+3.3, (zf+zb)/2), (.5, 1.3, .45), 'trim')
                hall.box((side*(half-.65), y0+4.15, (zf+zb)/2), (.34, .4, .34), 'trim')
    top, peak = 44.4, 47.6
    hall.face([(-2.5, top, zf), (2.5, top, zf), (0, peak, zf)], 'stone')
    hall.face([(2.5, top, zb), (-2.5, top, zb), (0, peak, zb)], 'stone')
    hall.face([(-2.5, top, zf), (0, peak, zf), (0, peak, zb), (-2.5, top, zb)], 'stone')
    hall.face([(0, peak, zf), (2.5, top, zf), (2.5, top, zb), (0, peak, zb)], 'stone')
    hall.tube((-2.8, top-.1, zf+.1), (0, peak+.3, zf+.1), .2, .2, 'trim', 4)
    hall.tube((0, peak+.3, zf+.1), (2.8, top-.1, zf+.1), .2, .2, 'trim', 4)
    # Recessed portal: dark tympanum beneath two concentric arch orders.
    arched(hall, 0, 9.0, 9.0, 7.2, 22.56, 'dark', 12)
    hall.arch((0, 9.0, 22.85), 7.2, 0, .55, .7, 0, 'trim', 16)
    hall.arch((0, 9.0, 22.7), 8.5, 0, .45, .4, 0, 'trim', 16)
    # Arcaded gallery of thirteen small arches and a single gable light above.
    hall.box((0, 30.42, 23.25), (20.4, .26, .4), 'trim')
    for k in range(13):
        gx = -9+k*1.5
        arched(hall, gx, 30.6, 32.0, 1.0, 23.14)
        hall.arch((gx, 32.0, 23.2), 1.0, 0, .14, .22, 0, 'trim', 6)
    arched(hall, 0, 34.4, 36.6, 1.7, 23.14)
    hall.arch((0, 36.6, 23.2), 1.7, 0, .2, .24, 0, 'trim', 8)
    hall.box((0, 34.2, 23.25), (2.3, .3, .5), 'trim')
    hall.tube((0, peak, (zf+zb)/2), (0, peak+2.8, (zf+zb)/2), .17, .08, 'trim', 6)
    # Twin front towers: belfries, cornices and domed lanterns.
    for sx in [-17.8, 17.8]:
        tz = 16.6
        hall.box((sx, 20.5, tz), (7.4, 41, 7.4), 'stone')
        for yy in [10, 20, 30]:
            hall.box((sx, yy, tz), (7.9, .55, 7.9), 'trim')
        for yaw2, fx, fz, horizontal in [(0, 0, 3.75, True), (PI, 0, -3.75, True),
                                         (PI/2, 3.75, 0, False), (-PI/2, -3.75, 0, False)]:
            size = (2.1, 7.0, .2) if horizontal else (.2, 7.0, 2.1)
            hall.box((sx+fx, 35, tz+fz), size, 'dark')
            hall.arch((sx+fx, 38.2, tz+fz), 2.3, 0, .45, .5, yaw2, 'trim', 10)
        hall.box((sx, 41.5, tz), (8.6, 1.0, 8.6), 'trim')
        # Open octagonal lantern on eight colonnettes beneath a small dome.
        for k in range(8):
            a = k*TAU/8+TAU/16
            hall.tube((sx+2.7*math.cos(a), 42, tz+2.7*math.sin(a)),
                      (sx+2.7*math.cos(a), 45.6, tz+2.7*math.sin(a)), .34, .3, 'trim', 6)
        hall.tube((sx, 42, tz), (sx, 45.6, tz), 1.5, 1.5, 'dark', 8)
        hall.tube((sx, 45.6, tz), (sx, 46.2, tz), 3.3, 3.3, 'trim', 8)
        for j in range(6):
            aa, cc = j*PI/12, (j+1)*PI/12
            hall.tube((sx, 46.2+3.0*math.sin(aa), tz), (sx, 46.2+3.0*math.sin(cc), tz),
                      3.0*math.cos(aa), 3.0*math.cos(cc), 'stone', 12)
        hall.tube((sx, 49.1, tz), (sx, 50.8, tz), .16, .08, 'trim', 6)
    # Stepped corner buttresses ground the front of the body.
    for sx in [-21.5, 21.5]:
        for by, bh, bd in [(8, 16, 3.4), (18, 11, 2.4), (25.5, 7, 1.6)]:
            hall.box((sx, by, 22.6-bd/2), (2.3, bh, bd), 'stone')
    palace.emblem(hall,38.04,23.24,.94)
    hx,hz=palace.HALL
    b.append(hall, (hx,h,hz), PI/2, scale=palace.HALL_SCALE)

    (furnishings if furnishings is not None else b).append(interior,(hx,h,hz),PI/2,scale=palace.HALL_SCALE)
    # Rise through the roof over the nave. The base is enclosed by the hall.
    cx,cz=palace.TOWER
    parts = [(24, 31, 7.8, 7.8), (31, 37, 5.1, 4.8), (37, 51, 4.9, 4.3),
             (51, 65, 3.75, 3.3), (65, 76, 2.8, 2.3), (76, 84.5, 1.85, 1.4),
             (84.5, 91.44, 1.5, 0)]
    for index, (lo, hi, r1, r2) in enumerate(parts):
        if index == 5:
            # An open lantern of eight colonnettes round a dark core carries the spire.
            b.tube((cx, h+lo, cz), (cx, h+hi, cz), 1.15, 1.0, 'dark', 8)
            for k in range(8):
                a = k*TAU/8
                b.tube((cx+1.72*math.cos(a), h+lo, cz+1.72*math.sin(a)),
                       (cx+1.45*math.cos(a), h+hi-.5, cz+1.45*math.sin(a)), .17, .14, 'trim', 6)
            b.tube((cx, h+hi-.55, cz), (cx, h+hi, cz), 2.0, 1.75, 'trim', 8)
        else:
            b.tube((cx, h+lo, cz), (cx, h+hi, cz), r1, r2, 'trim', 8)
        if hi < 85:
            b.tube((cx, h+hi-.5, cz), (cx, h+hi+.1, cz), r2+.65, r2+.65, 'stone', 8)
        if 0 < index < 5:
            # Corner ribs give each tier the fluted, white-pearl shaft of the film.
            for k in range(8):
                a = k*TAU/8
                p, q = (cx+math.cos(a)*(r1+.05), h+lo+.6, cz+math.sin(a)*(r1+.05)), \
                       (cx+math.cos(a)*(r2+.05), h+hi-.6, cz+math.sin(a)*(r2+.05))
                b.tube(p, q, .26, .2, 'trim', 4)
    # Lancets sit in the octagon faces (between the ribs), each under an arched head.
    for side in range(8):
        a = side*TAU/8+TAU/16
        for lo, hi, r1, r2 in [(31.6, 35.6, 5.1, 4.8), (40, 49, 4.9, 4.3), (54, 62, 3.75, 3.3), (67, 74, 2.8, 2.3)]:
            tier = [p for p in parts if p[0] <= lo < p[1]][0]
            def radius(y):
                return (tier[2]+(tier[3]-tier[2])*(y-tier[0])/(tier[1]-tier[0]))*math.cos(PI/8)
            def window(d,y,offset):
                return transform((d,h+y,radius(y)+offset),(cx,0,cz),PI/2-a)
            w = min(.77,radius(hi)*.205)
            b.quad(window(-w,lo,.042),window(w,lo,.042),window(w,hi,.042),window(-w,hi,.042),'dark')
            b.arch(window(0,hi-.1,.09),w*2+.06,0,.2,.3,PI/2-a,'trim',8)
            b.box(window(0,lo-.11,.07),(w*2+.39,.26,.33),'trim',PI/2-a)
            b.tube(window(0,lo,.09),window(0,hi,.09),.073,.056,'silver',5)
    for side in range(8):
        a = side*TAU/8
        if side % 2 == 0:
            x, z = cx+math.cos(a)*6.8, cz+math.sin(a)*6.8
            b.tube((x, h+25, z), (x, h+37, z), .8, .54, 'stone', 6)
            b.tube((x, h+37, z), (x, h+42, z), .75, 0, 'trim', 6)
            b.tube((x, h+41.2, z), (x, h+42.6, z), .14, .05, 'silver', 6)
            # A flying buttress from each pinnacle to the shaft.
            b.tube((x, h+33.2, z), (cx+math.cos(a)*4.95, h+36.4, cz+math.sin(a)*4.95), .34, .28, 'trim', 4)
    # Corbelled gallery round the top of the shaft, beneath the lantern.
    for k in range(8):
        a = k*TAU/8+TAU/16
        b.box((cx+math.cos(a)*2.55, h+75.1, cz+math.sin(a)*2.55), (.5, .9, .9), 'trim', PI/2-a)
    b.tube((cx, h+75.6, cz), (cx, h+76.15, cz), 3.75, 3.75, 'trim', 8)
    ring = [(cx+3.45*math.cos(k*TAU/8), h+76.15, cz+3.45*math.sin(k*TAU/8)) for k in range(9)]
    for p, q in zip(ring, ring[1:]):
        rail(b, p, q, 1.05)
    # "Its pinnacle glittered as if it were wrought of crystals": silver bands.
    for y, r in [(h+86.2, 1.18), (h+88.4, .74)]:
        b.tube((cx, y, cz), (cx, y+.32, cz), r, r*.95, 'silver', 8)
    b.tube((cx, h+86, cz), (cx, h+94, cz), .09, .06, 'metal', 6)
    # Faceted silver arrises follow the taper up to the crystal point.
    for j in range(8):
        a=j*TAU/8
        b.tube((cx+1.49*math.cos(a),h+84.53,cz+1.49*math.sin(a)),
               (cx,h+91.44,cz),.085,.012,'silver',5)
    # Plain white of the Stewards. A slack lower hem hangs in folds.
    def silk(t, v):
        wave=math.sin(11*t-.6*v)*t
        return (cx+(5.2-.34*v)*t, h+93.7-2.57*v-.58*t-.27*math.sin(t*PI)+.14*wave,
                cz+.84*t+.51*wave)
    for k in range(18):
        for j in range(3):
            b.quad(silk(k/18,j/3),silk(k/18,(j+1)/3),silk((k+1)/18,(j+1)/3),
                   silk((k+1)/18,j/3),'white_banner')

    # Merethrond and the King's House are authored in citadel.py.

    # Court of the Fountain: four raised quadrant lawns divided by cross paths
    # around a paved circle, with the old tree on its plinth beside the basin.
    lawn = h+.55
    inner_r, outer_r, half_path = 9.5, 24.0, 2.5

    def court(radius, angle, y):
        return (36+radius*math.cos(angle), y, radius*math.sin(angle))

    for quadrant in range(4):
        start = quadrant*PI/2
        ia, ic = math.asin(half_path/inner_r), PI/2-math.asin(half_path/inner_r)
        oa, oc = math.asin(half_path/outer_r), PI/2-math.asin(half_path/outer_r)
        for i in range(10):
            i0, i1 = start+ia+(ic-ia)*i/10, start+ia+(ic-ia)*(i+1)/10
            o0, o1 = start+oa+(oc-oa)*i/10, start+oa+(oc-oa)*(i+1)/10
            b.quad(court(inner_r, i1, lawn), court(outer_r, o1, lawn),
                   court(outer_r, o0, lawn), court(inner_r, i0, lawn), 'garden')
            b.quad(court(outer_r, o0, lawn), court(outer_r, o1, lawn),
                   court(outer_r, o1, h+.2), court(outer_r, o0, h+.2), 'trim')
            b.quad(court(inner_r, i1, lawn), court(inner_r, i0, lawn),
                   court(inner_r, i0, h+.2), court(inner_r, i1, h+.2), 'trim')
            b.tube(court(outer_r, o0, lawn+.05), court(outer_r, o1, lawn+.05), .14, .14, 'trim', 4)
            b.tube(court(inner_r, i0, lawn+.05), court(inner_r, i1, lawn+.05), .14, .14, 'trim', 4)
        for angle_in, angle_out, flip in [(start+ia, start+oa, False), (start+ic, start+oc, True)]:
            edge = [court(inner_r, angle_in, lawn), court(outer_r, angle_out, lawn),
                    court(outer_r, angle_out, h+.2), court(inner_r, angle_in, h+.2)]
            b.face(list(reversed(edge)) if flip else edge, 'trim')
            b.tube(court(inner_r, angle_in, lawn+.05), court(outer_r, angle_out, lawn+.05),
                   .14, .14, 'trim', 4)
        bench = start+PI/4
        b.box(court(7.6, bench, h+.5), (.7, .5, 2.1), 'trim', -bench)
    b.tube((36, h+.2, 0), (36, h+.88, 0), 2.4, 2.4, 'stone', 20)
    b.tube((36, h+.86, 0), (36, h+1.0, 0), 2.62, 2.62, 'trim', 20)
    # Low turf between the roots and the pool, inside the procession paths.
    b.tube((36,h+1.0,0),(36,h+1.035,0),2.21,2.21,'garden',24)
    fx, fz = 42.0, 0
    for i in range(32):
        a, c = i*TAU/32, (i+1)*TAU/32
        p = lambda r, t, y: (fx+r*math.cos(t), y, fz+r*math.sin(t))
        b.quad(p(2.7, c, h+.85), p(3.3, c, h+.85), p(3.3, a, h+.85), p(2.7, a, h+.85), 'trim')
        b.quad(p(3.3, a, h+.85), p(3.3, c, h+.85), p(3.3, c, h+.2), p(3.3, a, h+.2), 'stone')
        b.quad(p(2.7, a, h+.85), p(2.7, a, h+.6), p(2.7, c, h+.6), p(2.7, c, h+.85), 'stone')
        b.face([(fx, h+.62, fz), p(2.7, c, h+.62), p(2.7, a, h+.62)], 'water')
        b.quad(p(3.3,c,h+.34),p(4.08,c,h+.34),p(4.08,a,h+.34),p(3.3,a,h+.34),'garden')
        b.quad(p(4.08,a,h+.34),p(4.08,c,h+.34),p(4.08,c,h+.21),p(4.08,a,h+.21),'trim')
    # "A sweet fountain played": pedestal, upper bowl and a falling water curtain.
    b.tube((fx, h+.6, fz), (fx, h+.8, fz), .62, .52, 'trim', 12)
    b.tube((fx, h+.8, fz), (fx, h+2.05, fz), .36, .28, 'trim', 12)
    b.tube((fx, h+2.0, fz), (fx, h+2.34, fz), .42, 1.36, 'trim', 16)
    # Hollow lip, visible water and discrete parabolic jets meeting the
    # lower pool. A capped stone cylinder used to hide the whole water disk.
    for j in range(32):
        a,c = TAU*j/32,TAU*(j+1)/32
        b.quad(p(1.38,a,h+2.47),p(1.38,c,h+2.47),p(1.35,c,h+2.32),p(1.35,a,h+2.32),'trim')
        b.quad(p(1.21,c,h+2.47),p(1.38,c,h+2.47),p(1.38,a,h+2.47),p(1.21,a,h+2.47),'trim')
        b.quad(p(1.21,c,h+2.47),p(1.21,a,h+2.47),p(1.21,a,h+2.34),p(1.21,c,h+2.34),'trim')
        b.face([(fx,h+2.44,fz),p(1.21,c,h+2.44),p(1.21,a,h+2.44)],'water')
        if j%2: continue
        def arc(t):
            return p(1.15+t*(.81+.08*math.sin(3*a)),a,h+2.43+.75*t-2.58*t*t)
        for k in range(8):
            b.tube(arc(k/8),arc((k+1)/8),.065-.004*k,.061-.004*k,'water',5)
    b.tube((fx, h+2.34, fz), (fx, h+2.9, fz), .2, .13, 'trim', 8)
    b.tube((fx, h+2.9, fz), (fx, h+3.35, fz), .13, .03, 'water', 8)
    return b


def cart(Batch):
    b = Batch()
    b.box((0, 1.0, 0), (2.2, .28, 3.3), 'wood')
    for z in [-1.25, 1.25]:
        b.tube((-1.15, .95, z), (1.15, .95, z), .12, .12, 'metal', 8)
        for side in [-1, 1]:
            b.tube((side*1.12, .28, z), (side*1.12, 1.58, z), .09, .09, 'wood', 8)
        b.tube((-1.45, .55, z), (1.45, .55, z), .12, .12, 'wood', 8)
        for i in range(12):
            a = i*6.28318530718/12
            b.tube((side*1.12, .68+.55*math.sin(a), z),
                   (side*1.12, .68+.55*math.sin(a+6.28318530718/12), z), .055, .055, 'wood', 5)
    b.tube((-.5, .9, 1.6), (-.5, .55, 3.2), .10, .07, 'wood', 6)
    b.tube((.5, .9, 1.6), (.5, .55, 3.2), .10, .07, 'wood', 6)
    return b


def street_props(Batch):
    """Small modular details for sheltered streets and market courts."""
    props = {}
    barrel = Batch(); barrel.tube((0, 0, 0), (0, 1.05, 0), .42, .42, 'wood', 12)
    for y in [.18, .52, .88]: barrel.tube((0, y, 0), (0, y+.06, 0), .45, .45, 'metal', 12)
    props['barrel'] = barrel
    crate = Batch(); crate.box((0, .55, 0), (1.0, 1.1, 1.0), 'wood')
    crate.box((0, .55, .52), (.85, .12, .06), 'trim')
    props['crate'] = crate
    lamp = Batch(); lamp.tube((0, 0, 0), (0, 3.6, 0), .11, .08, 'metal', 8)
    lamp.tube((0,0,0),(0,.5,0),.24,.15,'trim',8)
    lamp.tube((0,3.04,0),(0,3.18,0),.12,.34,'metal',6)
    lamp.tube((0,3.18,0),(0,3.8,0),.25,.31,'lamp',6)
    lamp.tube((0,3.8,0),(0,4.08,0),.4,.046,'metal',6)
    for dx in (-.185,.185):
        for dz in (-.185,.185):
            lamp.box((dx,3.49,dz),(.034,.65,.034),'metal')
    props['lamp'] = lamp
    well = Batch(); well.tube((0, 0, 0), (0, 1.2, 0), 1.15, 1.15, 'stone', 16)
    well.tube((0, 1.2, 0), (0, 1.3, 0), 1.28, 1.28, 'trim', 16)
    well.tube((0, 1.3, 0), (0, 1.313, 0), .93, .93, 'water', 16)
    well.tube((0, 1.31, 0), (0, 3, 0), .03, .03, 'wood', 5)
    well.tube((0, 1.36, 0), (0, 1.81, 0), .21, .26, 'wood', 8)
    for x in [-.95, .95]: well.box((x, 2.1, 0), (.18, 1.8, .18), 'wood')
    well.tube((-.95, 3.0, 0), (.95, 3.0, 0), .12, .12, 'wood', 8)
    props['well'] = well
    bench = Batch(); bench.box((0, .52, 0), (2.4, .18, .7), 'wood')
    bench.box((0, 1.02, -.28), (2.4, .9, .16), 'wood')
    for x in [-.9, .9]: bench.box((x, .25, 0), (.16, .5, .65), 'metal')
    props['bench'] = bench
    banner = Batch(); banner.box((0, 4.0, 0), (.12, 8, .12), 'metal')
    banner.face([(-.05, 7.8, 0), (2.7, 7.25, .02), (2.3, 5.6, .05), (-.05, 5.8, 0)], 'cloth')
    props['banner'] = banner
    props['cart'] = cart(Batch)
    return props


def farmstead(Batch):
    b = Batch()
    b.box((0, 2.2, 0), (12, 4.4, 9), 'stone')
    b.box((0, 4.45, 0), (12.8, .35, 9.8), 'trim')
    for z in [-4.55, 4.55]:
        for x in [-4.4, -1.5, 1.5, 4.4]: b.box((x, 2.2, z), (.24, 4.4, .2), 'wood')
    return b


def stable_yard(Batch):
    """Roadside stable: seven open stalls, a loft, an apron and a railed paddock.

    Local +Z is the open front. Returns the visible kit and its plain collision
    massing; the paddock rails and yard props stay visual-only.
    """
    b, solid = Batch(), Batch()
    length, depth, height, cz = 28.0, 7.0, 3.6, -9.5
    b.box((-3, -.7, -8.25), (36, 1.6, 11.5), 'paving')
    b.box((0, height/2+.1, cz-depth/2+.25), (length, height, .5), 'stone')
    for side in (-1, 1):
        b.box((side*(length/2-.25), height/2+.1, cz), (.5, height, depth), 'stone')
    for k in range(8):
        x = -length/2+k*4
        b.box((x, height/2+.1, cz+depth/2-.15), (.3, height, .3), 'wood')
        if 0 < k < 7:
            b.box((x, 1.3, cz), (.16, 2.4, depth-.6), 'wood')
    for k in range(7):
        x = -length/2+2+k*4
        b.box((x, .8, cz+depth/2-.2), (3.6, 1.4, .12), 'wood')
        b.box((x, 1.9, cz-depth/2+.56), (3.6, 3.4, .1), 'dark')
    b.box((0, height+.25, cz), (length+.6, .3, depth+.8), 'trim')
    eave, ridge, over = height+.4, height+2.8, .6
    front, back = cz+depth/2+over, cz-depth/2-over
    b.face([(-length/2-over, eave, front), (length/2+over, eave, front),
            (length/2+over, ridge, cz), (-length/2-over, ridge, cz)], 'roof_warm')
    b.face([(length/2+over, eave, back), (-length/2-over, eave, back),
            (-length/2-over, ridge, cz), (length/2+over, ridge, cz)], 'roof_warm')
    b.face([(length/2, eave, front), (length/2, eave, back), (length/2, ridge, cz)], 'stone')
    b.face([(-length/2, eave, back), (-length/2, eave, front), (-length/2, ridge, cz)], 'stone')
    b.tube((-length/2-over, ridge, cz), (length/2+over, ridge, cz), .16, .16, 'trim', 4)
    # Loft and tack room at the west end, under a pyramid roof.
    lx = -length/2-3
    b.box((lx, 3.35, cz), (6, 6.5, depth), 'stone')
    b.box((lx, 6.75, cz), (6.5, .3, depth+.5), 'trim')
    b.box((lx, 1.25, cz+depth/2+.02), (1.5, 2.3, .1), 'wood')
    b.box((lx, 4.7, cz+depth/2+.02), (1.3, 1.5, .1), 'dark')
    apex, y = (lx, 9.5, cz), 6.9
    b.face([(lx-3.3, y, cz+3.8), (lx+3.3, y, cz+3.8), apex], 'roof_warm')
    b.face([(lx+3.3, y, cz-3.8), (lx-3.3, y, cz-3.8), apex], 'roof_warm')
    b.face([(lx+3.3, y, cz+3.8), (lx+3.3, y, cz-3.8), apex], 'roof_warm')
    b.face([(lx-3.3, y, cz-3.8), (lx-3.3, y, cz+3.8), apex], 'roof_warm')
    # Paddock: posts and two rails, with a gateway in the south side.
    x0, x1, z0, z1 = -15.0, 15.0, -2.5, 16.0
    runs = [((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x0, z1), (x0, z0)),
            ((x1, z1), (3.0, z1)), ((-3.0, z1), (x0, z1))]
    for (ax, az), (bx, bz) in runs:
        span = math.hypot(bx-ax, bz-az)
        count = max(1, round(span/3.2))
        for k in range(count+1):
            px, pz = ax+(bx-ax)*k/count, az+(bz-az)*k/count
            b.box((px, .45, pz), (.18, 1.9, .18), 'wood')
        for rail_y in (.6, 1.15):
            b.tube((ax, rail_y, az), (bx, rail_y, bz), .06, .06, 'wood', 4)
    # Trough, hay and a parked cart.
    b.box((11, .4, 1.2), (3.0, .7, 1.0), 'stone')
    b.face([(9.65, .76, .85), (9.65, .76, 1.55), (12.35, .76, 1.55), (12.35, .76, .85)], 'water')
    for hx, hy, hz in [(-17.6, .5, -4.6), (-16.1, .5, -4.4), (-16.9, 1.3, -4.5)]:
        b.box((hx, hy, hz), (1.4, .8, .9), 'cloth')
    b.append(cart(Batch), (13.2, .1, -4.4), .5)
    solid.box((0, (height+2.4)/2, cz), (length, height+2.4, depth), 'stone')
    solid.box((lx, 4.6, cz), (6, 9.2, depth), 'stone')
    return b, solid


def beacon(Batch, height=28):
    b = Batch()
    b.tube((0, 0, 0), (0, height, 0), 4.2, 1.8, 'stone', 10)
    for y, r in [(height*.45, 2.5), (height*.78, 2.05), (height, 1.9)]:
        b.tube((0, y, 0), (0, y+1.0, 0), r, r, 'trim', 10)
    for i in range(8):
        a = i*6.28318530718/8
        b.box((math.cos(a)*2, height-1.0, math.sin(a)*2), (.55, 2, .55), 'stone')
    return b


def causeway_fort(Batch):
    b = Batch()
    b.box((0, 3.2, 0), (16, 6.4, 18), 'stone')
    for x in [-8.2, 8.2]:
        b.box((x, 7.4, 0), (4.2, 14.8, 18), 'stone')
        b.box((x, 15.1, 0), (5.0, .8, 19), 'trim')
        for z in [-6, -2, 2, 6]: b.box((x, 16.3, z), (1.3, 1.8, 1.4), 'stone')
        for y in [4.5, 9.5, 13.5]: b.box((x, y, 9.1), (1.4, 2.8, .15), 'dark')
    b.arch((0, 0, 0), 7.5, 5.8, 1.1, 9.5, 0, 'trim', 12)
    b.box((0, 3, 9.3), (9.5, 6, .25), 'dark')
    for side in [-1, 1]:
        b.box((side*12, 1.2, 0), (8, 2.4, 22), 'stone')
        b.box((side*19, .45, 0), (6, .9, 28), 'paving')
    return b


def harlond_quays(Batch):
    b = Batch()
    b.box((-10, .45, 0), (28, .9, 48), 'stone')
    b.box((5, .15, 0), (34, .3, 30), 'wood')
    for z in [-12, 12]:
        for x in [-5, 3, 11, 19]:
            b.tube((x, -.15, z), (x, -2.0, z), .55, .4, 'wood', 8)
        b.box((7, .55, z), (30, .32, .35), 'trim')
    for z in [-18, -9, 0, 9, 18]: b.box((-.7, 1.05, z), (1.4, 1.2, 1.4), 'trim')
    for x in [16, 26]: b.box((x, .85, 0), (2, 1.7, 12), 'wood')
    return b


def broken_bridge(Batch):
    b = Batch()
    for centre, length in [(-53, 48), (48, 58)]:
        b.box((centre, 5.0, 0), (length, 1.6, 20), 'stone')
        for z in [-10, 10]:
            b.box((centre, 6.1, z), (length, 2.2, 1.2), 'trim')
            for x in [centre-length*.42, centre, centre+length*.42]:
                b.box((x, 7.5, z), (2.0, 2.0, 1.5), 'stone')
    # Broken piers and fallen blocks make the missing central span legible.
    for x,z,height in [(-16,-7,4),(2,5,2.4),(17,-3,3.2)]:
        b.box((x,height/2,z),(5,height,5),'stone')
    b.box((-10, 2.4, -4), (13, 1.4, 3.8), 'stone', .16)
    b.box((10, 1.6, 4), (9, 1.1, 3.2), 'stone', -.22)
    return b
