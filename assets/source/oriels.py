"""Corbelled rooms on the retaining faces of circles II to VI, in metres.

These wings are conjectural. A low bay grows from the wall above a lane
or roof. The taller lookouts back onto the raised wall walk. +Z is out.
"""
from functools import lru_cache
from math import atan, cos, pi, sin, sqrt

import circles as c

FLOOR = 4.26
EDGE = .43
BACK = -.32
BEARING = 3.13


def over_passage(level, angle, width):
    """Conservative upper envelope over the full head of a wall bay.

    Push both landings towards the upper postern and include a whole
    tread, so steps between sampled rays cannot reduce the headroom.
    """
    r = c.RADII[level]
    half = atan((width / 2 + EDGE) / (r + BACK))
    start, stop = c.ramp_span(level)
    lo, hi = max(angle - half, start), min(angle + half, stop)
    floor = c.HEIGHTS[level-1]
    if lo <= hi:
        return max(c.ramp_surface(level, lo), c.ramp_surface(level, hi)) + c.RISER
    centre, span = c.stair_angles(level-1)
    run = abs(angle - centre) - half
    if run > span:
        return floor
    climb = run * c.stair_radius(level-1) - c.TOP_RUN/2 - c.STAIR_LANDINGS*c.LANDING_RUN
    drop = max(0., climb - c.STAIR_TREAD) * c.STAIR_RISE / c.STAIR_TREAD
    return max(floor, c.HEIGHTS[level] - drop)


@lru_cache(maxsize=256)
def bond(level, angle, width, sill, lookout, style):
    """Distance below the floor where the taper seats in the solid wall."""
    from masonry import roof_below
    ramp_clearance = 4.63 if c.wall_zone(level,angle)=='ramp' else 4.15
    under = max(over_passage(level, angle, width) + ramp_clearance,
                roof_below(level, angle, width/2 + EDGE) + .36)
    target = (10.62 if lookout else 6.46) + .8 * (style % 5)
    available = sill - under
    if available < BEARING - .001:
        raise ValueError(f'No clear stone seat under bay {level+1}, {angle:.5f}: {available:.3f}')
    return min(target, available)


def cutback(width, depth, floors, lookout, style):
    """Canted cheeks let a lookout face both ways along the ramp."""
    if style % 4 == 0 or (floors <= 2 and not lookout and style % 3):
        return 0.
    return min(.178 * width, (.57 if lookout else .432) * depth)


def section(width, depth, cut, y, lip=0.):
    x = width/2 + lip
    z = depth + lip
    points = [(-x, y, BACK), (x, y, BACK)]
    if cut:
        points.extend([(x,y,z-cut), (x-cut,y,z), (cut-x,y,z), (-x,y,z-cut)])
    else:
        points.extend([(x,y,z), (-x,y,z)])
    return points


def loft(b, rings, mat='stone', shade=1., caps=True):
    """Convex horizontal courses, ordered bottom to top."""
    if caps:
        b.face(rings[0], mat, shade)
        b.face(list(reversed(rings[-1])), mat, shade)
    for lower, upper in zip(rings, rings[1:]):
        for j in range(len(lower)):
            b.quad(lower[j-1], upper[j-1], upper[j], lower[j], mat, shade)


def footing(b, w, d, cut, reach, lookout, style, solid=False):
    """A battered shaft with a splayed head beneath the projecting room.

    The buried back of the first course ties to the curvature of the
    wall. Its projecting part never starts above the continuous masonry.
    """
    neck = .61 if lookout else .385 + .068*(style % 4)
    start = .46 + .072*(style % 3)
    head = min(3.21 if lookout else 2.81, reach*.686)
    profile = [(-reach, w*neck, start),
               (-head, w*(neck+.088), .39*d),
               (-head*.38, w*.887, d*.884),
               (-.32, w*.973, d*.959), (-.12, w, d)]
    def seat(y, width, length, lip=0.):
        return section(width, length, cut*length/d, y, lip)
    loft(b, [seat(*s) for s in profile], shade=.916)
    if solid:
        return
    for j in (0,1,3):
        y, width, length = profile[j]
        cap = .135 if j==3 else .196
        loft(b, [seat(y,width,length,.071),
                 seat(y+cap,width,length,.119)], 'trim', .87 if j==0 else .981)
    # Slender side shafts lead the eye from the wall to the thrust of
    # the outer piers. Each starts on the same shallow foot as the core.
    if reach-head > 2.:
        for sign in (-1,1):
            def rib(p, lip):
                y, width, length = p
                x = sign*(width*.5 - cut*length/d - .177)
                z = length if cut else length-.031
                a = .135+lip
                return [(x-a,y,z-.28),(x+a,y,z-.28),(x+a,y,z+a),(x-a,y,z+a)]
            loft(b,[rib(p,.012*i) for i,p in enumerate(profile[:4])],'trim',.93)
    else:
        # Broad short ledges receive an extra central corbel.
        b.box((0,-reach+.31,start),(.51,.542,.35),'trim',shade=.851)
    if reach>6.7:
        y,width,length=(a+.54*(z-a) for a,z in zip(profile[0],profile[1]))
        loft(b,[seat(y,width,length,.121),seat(y+.23,width,length,.155)],'trim')


def course(b,w,d,cut,y,top,lip,mat='trim',shade=1.):
    loft(b,[section(w,d,cut,h,lip) for h in (y,top)],mat,shade)


def chamber(b,w,d,cut,base,top,style):
    loft(b,[section(w,d,cut,h) for h in (base,top)],'stone',.826+.034*(style%6))


def windows(b, w, d, cut, rows, style):
    from masonry import lancet, round_light
    clear = w - 2*cut
    count = max(1, min(4, int((clear-.17)/1.44)))
    pitch = (clear - .73) / count
    for row in range(rows):
        y = FLOOR*row
        high = row==rows-1
        height = 2.826 if high else 2.414
        base = y + (.876 if high else 1.034)
        for col in range(count):
            x = pitch*(col+.5-count/2)
            lit = (col*17+row*5+style)%29==2
            width = min(1.48,pitch-.478)
            if (style%5 in (1,4) and high) or style%7==0:
                round_light(b,x,base,d+.026,width,height,lit)
                if width>1.17:
                    b.box((x,base+height*.48,d+.101),(.102,height*.976,.133),'trim')
            else:
                lancet(b,x,base,d+.026,width,height,light=lit)
            if not col or not high or style%3==1:
                continue
            # The spandrels between the upper lights carry a shared
            # impost course and narrow engaged colonnettes.
            b.box((x-pitch*.5,y+1.768,d+.054),(.164,2.14,.198),'trim')
            b.box((x-pitch*.5,y+2.9,d+.08),(.248,.183,.239),'trim')

        if row:
            course(b,w,d,cut,y-.115,y+.096,.138,shade=.883)
        for sign in (-1,1):
            # On the two corners the local Z normal points 45 degrees
            # down the street. The shorter return gets a separate slit.
            if cut:
                side = type(b)()
                lancet(side,0,y+.975,.033,min(.932,cut*sqrt(2)-.468),height-.134)
                b.append(side,(sign*(w-cut)*.5,0,d-.5*cut),sign*pi*.25)
            if d-cut>.94:
                side = type(b)()
                lancet(side,0,y+1.087,.031,min(.85,(d-cut)*.553),2.16)
                b.append(side,(sign*w*.5,0,(d-cut)*.51),sign*pi/2)
    if not rows:
        return
    height = rows*FLOOR
    for sign in (-1,1):
        for x,z in ([(w*.5-cut,d),(w*.5,d-cut)] if cut else [(w*.5-.103,d)]):
            width = .183 if cut else .383
            b.box((sign*x,height*.5,z),(width,height,width),'trim',shade=.942)
    if style%3 and rows>1:
        b.box((0,height-.447,d+.109),(clear+.164,.17,.182),'trim')


def open_room(b, transform, w, d, y):
    """Corner loggia. Real through arches with a sill towards the drop."""
    from citadel import arched_wall
    count = 3 if w>=6.8 else 2
    pitch = (w-.46) / count
    b.box((0,y+2,-.038),(w,4.217,.62),'stone')
    b.box((0,y+.071,d*.5),(w,.208,d+.174),'trim')
    b.box((0,y+4.162,d*.5),(w,.257,d+.17),'trim')
    def opening(centre, yaw, width, span):
        spring = 3.78-span/2
        arched_wall(b,transform,centre,yaw,width,4.092,.361,span,spring,
                    sill=1.006,steps=8,soffit='trim')
        b.arch(transform((0,0,.025),centre,yaw),span,spring,.156,.168,yaw,'trim',8)
        b.box(transform((0,1.032,-.147),centre,yaw),(width,.144,.579),'trim',yaw)
        for sign in (-1,1):
            b.box(transform((sign*(span*.5+.082),spring,.046),centre,yaw),
                  (.305,.163,.218),'trim',yaw)
    for k in range(count):
        opening(((k+.5-count*.5)*pitch,y,d),0,pitch,pitch-.364)
    for sign in (-1,1):
        opening((sign*w*.5,y,d*.5),sign*pi/2,d,d-.941)


def walk_door(b, solid, transform, walk, style):
    """Raised portal on the sheltered side, with a solid closed door."""
    from citadel import arched_wall
    from tracery import leaf
    origin=(0,walk,-.993)
    arched_wall(b,transform,origin,pi,2.259,3.257,.779,1.37,2.176,
                steps=9,soffit='trim')
    leaf(b,transform,origin,pi,2.176,.685,.221,fan=style%3!=2,shade=.83)
    b.arch((0,walk,-1.013),1.37,2.176,.198,.176,pi,'trim',9)
    for sign in (-1,1):
        b.box((sign*.784,walk+1.1,-1.025),(.241,2.19,.224),'trim')
        b.box((sign*.784,walk+2.171,-1.027),(.302,.163,.288),'trim')
    b.box((0,walk+3.298,-.621),(2.419,.196,.99),'trim')
    solid.box((0,walk+1.699,-.643),(2.395,3.398,.953),'stone')


def roof(b, w, d, cut, top, rise, material, solid=False):
    """Folded roof with the cornice following the two canted returns."""
    outline = section(w,d,cut,top,.252)
    length = max(.13,(w-d)*.31)
    left,right = [((s*length),top+rise,d*.412) for s in (-1,1)]
    ridge = [left if x<0 else right for x,_,_ in outline]
    for j,p in enumerate(outline):
        face=[outline[j-1],ridge[j-1]]
        if ridge[j-1]!=ridge[j]:
            face.append(ridge[j])
        b.face([*face,p],material)
        if not solid:
            b.tube(p,ridge[j],.056,.042,'metal',4)
    if not solid:
        b.tube(left,right,.096,.096,'metal',6)
        if rise>2.21:
            for x,y,z in ([left,right] if w>5.99 else [(0,top+rise,d*.412)]):
                b.tube((x,y-.08,z),(x,y+.967,z),.106,.02,'metal',6)


def turret(b, solid, w, d, cut, h, lookout, style):
    from masonry import lancet
    course(b,w,d,cut,h-.184,h+.228,.297)
    course(b,w,d,cut,h+.228,h+.422,.363,'stone',.868)
    if lookout and style%4==0:
        # Keep the watch platform enclosed at the ends too.
        course(b,w,d,cut,h+.418,h+1.015,.071)
        for j in range(4):
            x=(j-1.5)*w/4
            b.box((x,h+1.299,d-.104),(.823,.79,.617),'stone')
            b.box((x,h+1.742,d-.104),(.926,.124,.731),'trim')
        for s in (-1,1):
            b.box((s*(w*.5-.236),h+1.342,.114),(.55,.764,.768),'stone')
        course(solid,w,d,cut,h+.127,h+1.015,.071)
        return
    if lookout and style%5==2:
        # Short circular lanterns recall the early Stanburg study.
        rr=.479*d
        z=.493*d
        for t in range(2):
            radius=rr*(1.-t*.25)
            low=h+.41+2.87*t
            for batch in (b,solid):
                batch.tube((0,low,z),(0,low+2.87,z),radius,radius*.987,'stone',
                           18 if batch is b else 9)
            for k in range(6):
                eye=type(b)()
                lancet(eye,0,.51,0,.551,1.83)
                theta=pi*k/3
                b.append(eye,(sin(theta)*(radius+.023),low,z+cos(theta)*(radius+.023)),theta)
            b.tube((0,low+2.71,z),(0,low+2.935,z),radius+.22,radius+.28,'trim',18)
        for batch in (b,solid):
            batch.tube((0,h+6.21,z),(0,h+9.39,z),rr,.043,
                       'roof_warm' if style%2 else 'patina',14 if batch is b else 8)
        b.tube((0,h+9.32,z),(0,h+10.32,z),.103,.025,'gold',7)
        return
    rise=(3.23+.54*(style%5)) if lookout else 1.58
    material='patina' if style%7==2 else 'roof'
    for batch in (b,solid):
        roof(batch,w,d,cut,h+.409,rise,material,batch is solid)
    if lookout and style%3:
        for x in ((w*.5-cut-.103),(-w*.5+cut+.103)):
            b.box((x,h+.49,d+.13),(.315,1.686,.39),'trim')
            b.tube((x,h+1.26,d+.13),(x,h+2.84,d+.13),.34,.033,'trim',6)


def build(vis, solid, transform):
    from masonry import wall_houses
    for i,a,w,d,sill,n,lookout,style in wall_houses():
        b, hull = type(vis)(), type(solid)()
        top = n*FLOOR
        walk = c.HEIGHTS[i]+c.WALL_H[i]+c.WALL_WALK-sill
        cut = cutback(w,d,n,lookout,style)
        drop = bond(i,a,w,sill,lookout,style)
        gallery = lookout and style%4==0
        enclosed = n-int(gallery)
        for batch in (b,hull):
            footing(batch,w,d,cut,drop,lookout,style,batch is hull)
            course(batch,w,d,cut,-.174,.202,.247,shade=.915)
            if enclosed:
                chamber(batch,w,d,cut,.144,enclosed*FLOOR,style)
            if gallery:
                open_room(batch,transform,w,d,top-FLOOR)
            course(batch,w,d,cut,top-.313,top+.188,.184)
        windows(b,w,d,cut,enclosed,style)
        if lookout:
            walk_door(b,hull,transform,walk,style)
        turret(b,hull,w,d,cut,top,lookout,style)
        if lookout and style%4==1:
            c.pennon(vis,c.radial(c.RADII[i]+.254,a-.32*w/c.RADII[i],sill+top+.37),style+i*5,.73)
        point=c.radial(c.RADII[i],a,sill)
        vis.append(b,point,pi/2-a)
        solid.append(hull,point,pi/2-a)


@lru_cache(maxsize=6)
def returns(level):
    """Where a high chamber replaces the normal parapet.

    Keep 12 cm bearing at each end. The outside edge of the continuous
    deck still carries the sill and the jambs of the inward-facing door.
    """
    from masonry import wall_houses
    r = c.RADII[level]
    return tuple((a,atan((w*.5-.12)/(r+.74)))
                 for i,a,w,_,_,_,lookout,_ in wall_houses() if i==level and lookout)


def parapet(level, a, end):
    for centre,half in returns(level):
        if centre-half>=end or centre+half<=a:
            continue
        if a<centre-half:
            yield a,centre-half
        if end>centre+half:
            yield centre+half,end
        return # no 3 m segment can meet two bays
    yield a,end
