"""Reusable architectural kits for the city of the late Third Age.

Builders receive the geometry class and small city-specific helpers so this
module stays independent from the scene exporter and its coordinate constants.
"""
from city_plan import place

import math
import cooperage
import palace
from sculpture import ancestor
import threshold
import summit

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

    Before the siege the gate leaves are iron and steel (V.4). The form
    of the two gate towers and the ornaments are a reconstruction.
    """
    b = Batch()
    X = lambda dx: x0+dx
    origin = (x0, 0, 0)
    yaw = PI/2
    elevation=Batch()
    threshold.gatework(elevation,transform)
    b.append(elevation,origin,yaw)
    for side in (-1,1):
        # The hoists are in front of the statues, so carry the cloth
        # entirely above their crowns. Both streaming ends follow the
        # same westerly wind as the high standard (+X, slightly south).
        px,pz=X(11.),side*21.5
        for y,top,r,s,metal in ((0.,.19,.63,.61,'stone'),(.19,.88,.52,.446,'trim'),
                              (.88,.946,.46,.47,'trim'),(.946,1.16,.41,.25,'metal'),
                              (1.16,17.77,.153,.096,'metal'),(17.77,17.98,.23,.23,'gold'),
                              (17.98,18.67,.215,.023,'gold')):
            b.tube((px,y,pz),(px,top,pz),r,s,metal,12)
        for h in (1.34,2.09,13.64,14.,15.65,17.31):
            b.tube((px,h,pz),(px,h+.116,pz),.18,.18,'gold' if h>13 else 'metal',10,.78)

        def fold(t,v):
            phase=1.06*side+t*10.4-1.17*v
            y=17.38-3.32*v-t*(.54+.148*math.sin(phase))-.264*math.sin(PI*t)
            released=t*(4.31-.16*math.sin(v*PI))
            gather=.61*math.sin(phase)+.11*math.sin(22*t+4*v)
            return (px+.098+released,y,pz+t*(.87+gather))
        for k in range(24):
            for j in range(14):
                a,d=k/24,(k+1)/24
                v,u=j/14,(j+1)/14
                b.face([fold(a,v),fold(d,v),fold(d,u),fold(a,u)],'white_banner',
                       .72 if j in (0,13) or k==23 else .96,[(a,v),(d,v),(d,u),(a,u)])
        # Narrow, elevated king figures flank the main opening.
        statue_z = side*23.87
        b.box((X(2.14), 1.2, statue_z), (3.4, 2.4, 3.4), 'trim')
        b.box((X(2.14), 2.49, statue_z), (3.9,.26,3.9), 'trim')
        b.box((X(2.14), .26, statue_z), (3.96,.52,3.96), 'stone')
        b.box((X(2.14), 2.22, statue_z), (3.67,.28,3.67), 'stone')
        ancestor(b,(X(2.14),2.61,statue_z),math.pi/2,4.68,1 if side<0 else 4)
    threshold.rolling_leaves(b,x0)
    # Step the paved forecourt down into the sloping verge. The east road
    # picks up the same grade at the opening in the bottom step.
    b.box((X(26), -1.51, 0), (54, 2.85, 52), 'stone',shade=.76)
    b.box((X(26), -.04, 0), (54, .15, 52), 'paving')
    for sign in (-1,1):
        for k in range(5):
            edge=26.2+k*.37
            # North-way and the South Road meet the court at x=352.25.
            # Keep both sets of steps clear of the highway and green ride.
            b.box((X(14.74),-1.56-.099*k,sign*edge),(31.48,.1+2.76-.20*k,.44),'paving',shade=.9)
            start=50.7 if sign>0 else 42.
            b.box((X((53+start)*.5),-1.56-.099*k,sign*edge),(53-start,.1+2.76-.20*k,.44),'paving',shade=.9)
            b.box((X(53.18+k*.37),-1.56-.099*k,sign*16.5),(.43,.1+2.76-.20*k,19),'paving',shade=.9)
        for along in (6.8,12,25.54):
            threshold.verge_stone(b,X(52.54),sign*along,True)
        for x in (18,28.65,51.2):
            threshold.verge_stone(b,X(x),sign*25.51,False)

    # V.1 distinguishes this outer paved space where the roads meet
    # from the inner court against the foot of the great rock.
    return b


def white_tower(b,transform):
    """Ecthelion, 300 ft above its pavement. V.1 and V.4 specify its
    height, colour, gleam and ensign. The lantern, mouldings and chambers
    are reconstructed. The octagonal stages diminish towards the point.
    """
    cx,cz=palace.TOWER
    floor=213.36
    def point(y):return (cx,floor+y,cz)
    def shaft(y0,y1,r0,r1,material='trim',tone=1):
        b.tube(point(y0),point(y1),r0,r1,material,8,tone)
    def course(y,r):
        shaft(y-.72,y-.52,r+.13,r+.46,'trim',.79)
        shaft(y-.52,y-.18,r+.45,r+.47,'stone',.72)
        shaft(y-.17,y+.07,r+.55,r+.56)
        shaft(y+.06,y+.25,r+.53,r+.31)
    # The base passes through the upper storey of the Tower Hall. Keep
    # all foundations and courses clear of the vault and its windows.
    shaft(24.,31.,7.8,7.8)
    course(31,7.8)
    # One chamber per octagonal stage. The last column sets its evening
    # and night lighting. The gallery below the summit is unoccupied.
    levels=[
        (31.,37.,6.51,6.24,32.27,35.31,.45),
        (37.,51.,6.02,5.54,39.45,48.59,.76),
        (51.,65.,4.97,4.56,53.58,62.71,.26),
        (65.,76.,3.89,3.47,66.86,74.29,0.)]
    for j,(base,high,lower,upper,sill,head,light) in enumerate(levels):
        shaft(base,high,lower,upper)
        course(high,upper)
        def radius(h):return lower+(upper-lower)*(h-base)/(high-base)
        # Silvery vertical ribs, weathered beneath each abacus.
        for i in range(8):
            angle=math.tau*i/8
            def rib(y,bias=.07):
                return (cx+math.cos(angle)*(radius(y)+bias),floor+y,
                        cz+math.sin(angle)*(radius(y)+bias))
            for lo,hi,a,c,mat in ((base+.12,base+.96,.412,.353,'stone'),
                                 (base+.94,base+1.23,.418,.392,'trim'),
                                 (base+1.21,high-1.51,.27,.238,'trim'),
                                 (high-1.52,high-1.02,.242,.382,'trim'),
                                 (high-1.02,high-.72,.47,.5,'stone')):
                b.tube(rib(lo),rib(hi),a,c,mat,7,.943)
            if j in (1,2):
                b.tube(rib(base+1.31,.376),rib(high-1.43,.31),.06,.047,'silver',6)
        # Each tracery panel follows its actual sloping face. Every pane
        # has a round head, deep jambs, a mullion and slim cross rails.
        for i in range(8):
            angle=math.tau*(i+.5)/8
            yaw=math.pi/2-angle
            def at(x,y,z):
                return transform((x,y,radius(y)*math.cos(math.pi/8)+z),(cx,floor,cz),yaw)
            half=min(1.253,radius(head)*.25)
            rise=head-half*.85
            b.arch(at(0,rise,.196),half*2,0,.195,.425,yaw,'trim',14)
            profile=[at(-half,sill,.052),at(half,sill,.052)]
            profile.extend(at(half*math.cos(t*math.pi/12),rise+half*math.sin(t*math.pi/12),.052)
                           for t in range(13))
            b.glazing(profile,shade=.92,chamber=light)
            b.tube(at(0,sill,.147),at(0,rise+.12,.147),.122,.09,'trim',7)
            for sign in (-1,1):
                b.tube(at(sign*(half+.099),sill,.13),
                       at(sign*(half+.099),rise,.13),.143,.128,'trim',7)
                b.box(at(sign*(half+.094),rise,.126),(.38,.225,.435),'trim',yaw)
                b.arch(at(sign*.5*half,rise,.123),half-.111,.0,.11,.21,yaw,'trim',9)
            b.tube(at(0,rise+half*.63,.145),at(0,rise+half*.63,.23),half*.176,half*.201,'silver',12)
            if head-sill>5.:
                for q in (.27,.71):
                    b.box(at(0,sill+(rise-sill)*q,.114),(2*half,.091,.106),'silver',yaw)
            b.box(at(0,sill-.16,.135),(2*half+.62,.31,.43),'trim',yaw)
            if j in (1,2):
                for sign in (-1,0,1):
                    x=sign*half*.75
                    b.box(at(x,sill-.66,.163),(.34,.62,.458),'trim',yaw)
                    b.box(at(x,sill-1.12,.065),(.251,.39,.279),'stone',yaw,.69)
    # Four lesser pinnacles from the gabled roof, with arched braces.
    for i in range(4):
        a=math.tau*i/4
        def out(r,y):return cx+math.cos(a)*r,floor+y,cz+math.sin(a)*r
        for lo,hi,r0,r1,kind in ((24.8,33,.985,.77,'stone'),(33,34,.94,.83,'trim'),
                (34,38,.721,.596,'stone'),(37.92,38.31,.95,.94,'trim'),
                (38.31,41.98,.94,.034,'trim'),(41.93,42.67,.135,.046,'silver')):
            b.tube(out(7.48,lo),out(7.48,hi),r0,r1,kind,8)
        b.tube(out(7.49,33.),out(6.17,36.4),.34,.286,'trim',5)
    # The upper chamber and the elevated walk.
    shaft(75.32,76.08,3.55,4.79)
    shaft(76.08,76.35,4.79,4.77)
    shaft(76.33,76.83,4.58,4.58,'stone',.82)
    summit.chamber(b,transform)
    for i in range(8):
        yaw=math.tau*(i+.5)/8
        def frame(x,y,z):return transform((x,y,z),(cx,floor,cz),yaw)
        b.box(frame(0,77.67,4.216),(3.64,.197,.411),'trim',yaw)
        for col in range(-2,3):
            x=col*.673
            b.box(frame(x,77.18,4.163),(.191,.91,.37),'trim',yaw)
            b.box(frame(x,76.81,4.188),(.287,.221,.419),'trim',yaw)
        b.tube(frame(0,74.47,3.31),frame(0,76.17,4.051),.31,.46,'trim',6)
    # Eight piers surround the narrow lights of the upper room.
    for k in range(8):
        a=k*math.tau/8
        def rim(rad,y):return cx+math.cos(a)*rad,floor+y,cz+math.sin(a)*rad
        b.tube(rim(2.83,76.74),rim(2.798,77.32),.386,.307,'trim',8)
        b.tube(rim(2.798,77.3),rim(2.433,83.92),.259,.216,'trim',8)
        b.tube(rim(2.791,77.94),rim(2.776,78.27),.358,.368,'trim',8)
        b.tube(rim(2.451,83.58),rim(2.451,84.16),.248,.413,'trim',8)
        yaw=math.pi/2-a-math.pi/8
        b.arch(transform((0,82.895,2.205),(cx,floor,cz),yaw),1.52,0,.247,.51,yaw,'trim',10)
    course(84.55,2.51)
    # Cut, light-catching faces. The silver arrises end at the 300 ft
    # mark. Only the white standard and its staff rise above that height.
    peak=91.44
    def cut(k,y,r,turn=0):
        angle=(k+turn)*math.tau/8
        return (cx+r*math.cos(angle),floor+y,cz+r*math.sin(angle))
    for j in range(8):
        p,q=cut(j,84.61,2.48),cut(j+1,84.61,2.48)
        a,c=cut(j,87.07,1.44,-.21),cut(j+1,87.07,1.44,-.21)
        for tri in ((p,a,q),(a,c,q),(a,point(peak),c)):
            b.face(tri,'pearl',1.0)
        for start,end in ((p,a),(a,point(peak))):b.tube(start,end,.075,.026,'silver',6)
    shaft(84.63,84.98,2.67,2.45,'silver')
    shaft(86.85,87.12,1.67,1.51,'silver')
    shaft(86.1,94.26,.084,.059,'metal')
    shaft(94.21,94.49,.131,.024,'silver')
    def silk(t,v):
        wave=math.sin(11*t-.6*v)*t
        return (cx+(5.2-.34*v)*t, floor+93.7-2.57*v-.58*t-.27*math.sin(t*math.pi)+.14*wave,
                cz+.84*t+.51*wave+.041*math.cos(28*t+v*3)*t)
    for k in range(31):
        for j in range(8):
            uv=[(k/31,j/8),(k/31,(j+1)/8),((k+1)/31,(j+1)/8),((k+1)/31,j/8)]
            b.face([silk(*u) for u in uv],'white_banner',uv=uv)


def build_tower_and_court(Batch, *, furnishings=None, facade, rail, roof, transform, PI, TAU):
    b = Batch()
    h = 213.36
    # High Court paving: clipped to the inside of the citadel wall (inner face
    # r=82). Since revision 3019.17 the wall is closed and the court runs on
    # behind the Tower Hall. The prow deck and its battlement are in citadel.py.
    from citadel import COURT_RADIUS, COURT_EDGES
    palace.undercroft.pavement(b,COURT_RADIUS,COURT_EDGES)

    # Tower Hall: a tiered, arcaded front with a central gable and twin towers.
    hall = Batch()
    # The west wall backs the dais. Tall openings to north and south
    # bring daylight into the side aisles.
    windows = [(x-1.8, x+1.8, y, y+8, 'dark') for x in (-16,-8,0,8,16) for y in (8.5,19)]
    facade(hall, 43, 30, (0, 0, -22.5), PI, windows, arched=True)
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
    facade(hall, 43, 30, (0, 0, 22.5), 0, ground+lower+upper, arched=True)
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
    # The carved lunette of the portico sits within two arch orders.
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
    for sx in (-17.8,17.8):
        palace.belfry(hall,Batch,transform,sx,16.6)
    # Stepped corner buttresses ground the front of the body.
    for sx in [-21.5, 21.5]:
        for by, bh, bd in [(8, 16, 3.4), (18, 11, 2.4), (25.5, 7, 1.6)]:
            hall.box((sx, by, 22.6-bd/2), (2.3, bh, bd), 'stone')
    palace.emblem(hall,38.04,23.24,.94)
    hx,hz=palace.HALL
    place(b,'hall',hall, (hx,h,hz), PI/2, scale=palace.HALL_SCALE)

    (furnishings if furnishings is not None else b).append(interior,(hx,h,hz),PI/2,scale=palace.HALL_SCALE)
    white_tower(b,transform)

    # Merethrond and the King's House are authored in citadel.py.

    # V.1 describes a bright sward round the water in a white-paved court.
    # A single low lawn leaves a clear way to either side. Its outline,
    # the narrow stone verge and the drainage line are conjectural.
    lawn = h+.335
    fx, fz = 42.0, 0
    def turf(theta,offset=0,y=lawn):
        return (38.5+(11.42+offset)*math.cos(theta),y,(8.39+offset)*math.sin(theta))
    for j in range(96):
        a,c = j*TAU/96,(j+1)*TAU/96
        def pool(t):
            return (fx+3.21*math.cos(t),lawn,3.21*math.sin(t))
        b.quad(pool(a),pool(c),turf(c),turf(a),'garden',(1.08,1.15,.87,1))
        b.quad(turf(a,0,lawn+.026),turf(c,0,lawn+.026),
               turf(c,.325,lawn+.026),turf(a,.325,lawn+.026),'trim',.93+.046*math.sin(j))
        for d,sign in ((.325,1),(0,-1)):
            p,q=(a,c) if sign==1 else (c,a)
            b.quad(turf(p,d,h+.22),turf(p,d,lawn+.026),turf(q,d,lawn+.026),turf(q,d,h+.22),'stone')
        b.quad(turf(a,.33,h+.26),turf(c,.33,h+.26),turf(c,.44,h+.26),turf(a,.44,h+.26),'stone',.6)
    for i in range(32):
        a, c = i*TAU/32, (i+1)*TAU/32
        p = lambda r, t, y: (fx+r*math.cos(t), y, fz+r*math.sin(t))
        b.quad(p(2.7, c, h+.85), p(3.3, c, h+.85), p(3.3, a, h+.85), p(2.7, a, h+.85), 'trim')
        b.quad(p(3.3, a, h+.85), p(3.3, c, h+.85), p(3.3, c, h+.2), p(3.3, a, h+.2), 'stone')
        b.quad(p(2.7, a, h+.85), p(2.7, a, h+.6), p(2.7, c, h+.6), p(2.7, c, h+.85), 'stone')
        b.face([(fx, h+.62, fz), p(2.7, c, h+.62), p(2.7, a, h+.62)], 'water')
    # "A sweet fountain played": pedestal, upper bowl and a falling water curtain.
    b.tube((fx, h+.6, fz), (fx, h+.8, fz), .62, .52, 'trim', 12)
    b.tube((fx, h+.8, fz), (fx, h+2.05, fz), .36, .28, 'trim', 12)
    b.tube((fx, h+2.0, fz), (fx, h+2.34, fz), .42, 1.36, 'trim', 16)
    # The streams live in the renderer. Leave the two water disks open
    # so the upper ledge, jets and sky have room to reflect.
    for j in range(32):
        a,c = TAU*j/32,TAU*(j+1)/32
        b.quad(p(1.38,a,h+2.47),p(1.38,c,h+2.47),p(1.35,c,h+2.32),p(1.35,a,h+2.32),'trim')
        b.quad(p(1.21,c,h+2.47),p(1.38,c,h+2.47),p(1.38,a,h+2.47),p(1.21,a,h+2.47),'trim')
        b.quad(p(1.21,c,h+2.47),p(1.21,a,h+2.47),p(1.21,a,h+2.34),p(1.21,c,h+2.34),'trim')
        b.face([(fx,h+2.44,fz),p(1.21,c,h+2.44),p(1.21,a,h+2.44)],'water')
        if j%2==0:
            b.tube(p(1.055,a,h+2.4),p(1.15,a,h+2.455),.052,.046,'patina',8)
    b.tube((fx, h+2.34, fz), (fx, h+2.8, fz), .2, .103, 'trim', 12)
    b.tube((fx, h+2.8, fz), (fx, h+2.9, fz), .09, .13, 'patina', 12)
    for j in range(12):
        a=j*TAU/12
        b.tube(p(.41,a,h+2.0),p(1.29,a,h+2.31),.033,.082,'trim',6)
    for radius,level,delta in [(.57,.81,.036),(.42,.95,.036),(.34,1.65,.026),(.39,1.93,.053)]:
        b.tube((fx,h+level,fz),(fx,h+level+delta,fz),radius,radius,'trim',24)
    return b


def street_props(Batch):
    """Small modular details for sheltered streets and market courts."""
    props = {}
    props['barrel']=cooperage.cask(Batch)
    props['crate']=cooperage.case(Batch)
    lamp = Batch(); lamp.tube((0, 0, 0), (0, 3.6, 0), .11, .08, 'metal', 8)
    lamp.tube((0,-.127,0),(0,.5,0),.264,.15,'trim',8)
    from street import lantern
    lamp.tube((0,3.04,0),(0,3.22,0),.12,.17,'patina',8)
    lantern(lamp,0,3.5,0,.269)
    props['lamp'] = lamp
    bench = Batch(); bench.box((0, .52, 0), (2.4, .18, .7), 'wood')
    bench.box((0, 1.02, -.28), (2.4, .9, .16), 'wood')
    for x in [-.9, .9]: bench.box((x, .25, 0), (.16, .5, .65), 'metal')
    props['bench'] = bench
    banner = Batch(); banner.box((0, 4.0, 0), (.12, 8, .12), 'metal')
    banner.face([(-.05, 7.8, 0), (2.7, 7.25, .02), (2.3, 5.6, .05), (-.05, 5.8, 0)], 'cloth')
    props['banner'] = banner
    return props


def stable_yard(Batch):
    """Roadside stable: seven open stalls, a loft, an apron and a railed paddock.

    Local +Z is the open front. Returns the visible kit and its plain collision
    massing. The paddock rails remain permeable.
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
    for batch in (b,solid):
        batch.append(cooperage.trough(Batch,batch is solid),(11,0,1.2))
        # Run the shafts along the apron, parallel to the paddock rail.
        batch.append(cooperage.wain(Batch,solid=batch is solid),(12.94,.1,-4.36),-math.pi/2)
    for hx, hy, hz in [(-17.6, .5, -4.6), (-16.1, .5, -4.4), (-16.9, 1.3, -4.5)]:
        b.box((hx, hy, hz), (1.4, .8, .9), 'cloth')
        solid.box((hx,hy,hz),(1.4,.8,.9),'cloth')
    solid.box((0, (height+2.4)/2, cz), (length, height+2.4, depth), 'stone')
    solid.box((lx, 4.6, cz), (6, 9.2, depth), 'stone')
    return b, solid
