"""Street furniture and workshop details. Local +Z faces the street."""
import math
import random

# Linear vertex tints on undyed flax.
DYES = ((.41, .085, .042, 1), (.085, .28, .34, 1), (.86, .51, .16, 1),
        (.31, .40, .21, 1), (.38, .16, .15, 1), (.11, .23, .42, 1))
FLAX = (.98, .93, .78, 1)
CLAY = (.53, .225, .099, 1)
BRASS = (.66, .48, .18, 1)
# Workers stand inside the canopy, right behind the counter.
WORKSHOPS = (2, 6)
SQUARE = (281, .03, -5.3)


def awning(b, cx, y, z, width, reach, color, strips=9):
    """Gravity-sagged fabric on oak outriggers with a scalloped hem."""
    def point(u, v):
        return (cx+width*(u-.5), y-reach*(.19*v+.051*math.sin(math.pi*v))
                -.046*math.sin(u*math.pi*strips)**2, z+reach*v)

    for i in range(strips):
        tint = color if i % 2 == 0 else FLAX
        a, c = i/strips, (i+1)/strips
        for u, t in ((a, (a+c)/2), ((a+c)/2, c)):
            for v, w in ((0, .48), (.48, 1)):
                b.face([point(u,v), point(u,w), point(t,w), point(t,v)], 'cloth', tint)
        x1, y1, zz = point(a, 1)
        x2, y2, _ = point(c, 1)
        b.face([(x1,y1,zz), (x1,y1-.16,zz), ((x1+x2)/2,y1-.25,zz+.03),
                (x2,y2-.16,zz), (x2,y2,zz)], 'cloth', tint)
    for u in (.04, .96):
        b.tube(point(u,0), point(u,1), .047, .035, 'wood', 5)
    b.box((cx,y-reach*.19-.05,z+reach-.035), (width+.16,.075,.09), 'wood')


def pottery(b, x, y, z, scale, tint=CLAY):
    rings = [(0,.12), (.07,.16), (.28,.21), (.4,.105), (.46,.1), (.49,.12)]
    for (dy,r),(ey,s) in zip(rings,rings[1:]):
        b.tube((x,y+dy*scale,z), (x,y+ey*scale,z), r*scale, s*scale, 'hide', 8, tint)
    b.tube((x,y+.489*scale,z), (x,y+.493*scale,z), .09*scale, .09*scale, 'dark', 8)


def herb_pot(b, x, y, z, seed):
    b.tube((x,y,z), (x,y+.45,z), .17, .29, 'hide', 8, CLAY)
    b.tube((x,y+.39,z), (x,y+.48,z), .31, .31, 'hide', 8, CLAY)
    b.tube((x,y+.475,z), (x,y+.49,z), .265, .265, 'dark', 8)
    for i in range(13):
        a = i*2.4+seed
        dx, dz = math.sin(a), math.cos(a)
        r = .3+.16*math.cos(i*1.63)
        b.face([(x,y+.44,z), (x+dx*r-.095*dz,y+.75,z+dz*r+.095*dx),
                (x+dx*r*1.3,y+.94+.27*math.cos(a*2),z+dz*r*1.3),
                (x+dx*r+.095*dz,y+.75,z+dz*r-.095*dx)], 'leaves', .76+.2*dx)


def frontage(b, w, d, h, style, openings, rng):
    """Keep small joinery on the high mesh only. Front planes use two triangles."""
    z = d/2
    dye = DYES[(style+int(w)) % len(DYES)]
    def panel(x, y, width, height, dz, mat, shade=1):
        a, c = x-width/2, x+width/2
        b.face([(a,y,z+dz), (c,y,z+dz), (c,y+height,z+dz), (a,y+height,z+dz)], mat, shade)

    for x1,x2,y1,y2,mat in openings:
        x, width = (x1+x2)/2, x2-x1
        if y1 > 0:
            if width > 2:
                continue
            # Glazing bars sit between the reveals rather than on the wall.
            panel(x,y1+(y2-y1)*.64,width,.055,-.32,'wood')
            if .7 < width < 1:
                panel(x,y1,.05,y2-y1,-.31,'wood')
            if width > .84 and rng.random() < .32:
                for side in (-1, 1):
                    xx = x+side*(width*.73+.04)
                    panel(xx,y1,width*.46,y2-y1,.037,'wood',.83)
                    for dy in (.21, y2-y1-.28):
                        panel(xx,y1+dy,width*.46,.055,.05,'metal')
            continue
        if mat == 'wood':
            # Recessed double doors with wrought straps and bronze pulls.
            for side in (-1,1):
                b.box((x+side*(width*.5+.11),y2/2,z+.065),(.22,y2,.24),'trim')
                for yy in (.43, y2-.57):
                    panel(x+side*width*.3,yy,width*.4,.095,-.224,'metal')
                b.box((x+side*.11,1.15,z-.186),(.08,.16,.12),'gold')
            panel(x,0,.026,y2,-.223,'dark')
            b.box((x,y2+.1,z+.13),(width+.72,.24,.42),'trim')
            b.box((x,.065,z+.2),(width+.54,.13,.56),'paving')
        else:
            # Intrados and radiating wedge stones over each covered bay.
            r = width/2
            spring = y2-r
            for k in range(8):
                a, c = math.pi*k/8, math.pi*(k+1)/8
                def arc(t, radius, depth):
                    return (x+math.cos(t)*radius,spring+math.sin(t)*radius,z+depth)
                p,q = arc(a,r,.14), arc(c,r,.14)
                b.face([q,p,arc(a,r+.2,.14),arc(c,r+.2,.14)],'trim',.84+.13*(k%2))
                b.face([p,q,arc(c,r,-.36),arc(a,r,-.36)],'trim',.78)
                b.face([arc(a,r,.01), (p[0],y2,.01+z),
                        (q[0],y2,.01+z),arc(c,r,.01)],'stone')
            for side in (-1,1):
                b.box((x+side*(r+.09),spring/2,z+.03),(.18,spring,.21),'trim')
                b.box((x+side*(r+.09),spring,z+.09),(.36,.15,.3),'trim')
            if style % 3:
                b.box((x,.84,z-.1),(width,.12,.58),'wood')
                panel(x,0,width,.8,-.1,'wood',.62)
    if style % 6 in (0, 3):
        awning(b,0,3.54,z,w*.82,1.45,dye,7)
    if style % 5 == 1:
        herb_pot(b,w/2-.45,0,z+.55,style)
    if style % 3 == 2:
        # A projecting shop sign has an edge-on silhouette down the street.
        x = -w*.38
        b.box((x,3.72,z+.75),(.065,.065,1.56),'metal')
        for dz in (.62,1.26):
            b.box((x,3.53,z+dz),(.026,.38,.026),'metal')
        b.box((x,3.05,z+.94),(.095,.68,.94),'wood')
        for dz in (.55,1.33):
            b.box((x,3.05,z+dz),(.12,.7,.035),'gold')
        b.tube((x-.066,3.05,z+.94),(x+.066,3.05,z+.94),.21,.21,'gold',6)
    if style % 4 == 1:
        # A few overhanging railings with fabric hung out to dry.
        for j in range(1+style%3):
            x = (j-(style%3)*.5)*.62
            drop = rng.uniform(.55,1.05)
            b.face([(x-.26,5.22,z+1.07),(x+.26,5.22,z+1.07),
                    (x+.27,5.22-drop,z+1.16),(x-.22,5.16-drop,z+1.23)],
                   'cloth',FLAX if j%2 else dye)
    if style % 8 in (0,1,5,6):
        x = -w*.29
        b.box((x,h+1.12,-d*.21),(.68,2.1,.69),'stone',shade=.79)
        b.box((x,h+2.18,-d*.21),(.86,.17,.87),'trim')
        for dx in (-.18,.18):
            b.tube((x+dx,h+2.26,-d*.21),(x+dx,h+2.66,-d*.21),.14,.12,'hide',6,CLAY)


def market_stall(Batch, index, detail=True):
    """Counter at human elbow level, a covered work aisle and stocked shelves."""
    b = Batch()
    rng = random.Random(4601+index)
    color = DYES[(index*5+1) % len(DYES)]
    h = rng.uniform(3.21,3.56)
    awning(b,0,h,-1.62,5.56,3.4,color,9 if detail else 5)
    for x in (-2.41,2.41):
        for z,top in ((-1.42,h),(1.44,h-.6)):
            b.box((x,top*.5-.04,z),(.125,top+.08,.125),'wood')
        b.tube((x,1.85,1.44),(x,h-.51,.73),.061,.05,'wood',5)
    b.box((0,.45,.69),(4.65,.99,.97),'wood',shade=.72)
    b.box((0,.97,.69),(4.88,.085,1.12),'wood')
    if not detail:
        return b
    for x in (-2.1,-.76,.76,2.1):
        b.box((x,.46,1.195),(.085,.97,.056),'wood')
    b.box((0,.13,1.19),(4.7,.12,.07),'wood')
    b.box((0,1.23,-1.36),(4.86,.11,.44),'wood')
    for j in range(7):
        pottery(b, (j-3)*.59, 1.29,-1.34,rng.uniform(.52,1.18),CLAY if j%3 else BRASS)
    produce = ((.63,.068,.025,1), (.62,.48,.12,1), (.24,.37,.075,1),
               (.255,.089,.147,1), (.78,.29,.035,1))
    for j in range(3):
        cx = (j-1)*1.47
        if index in WORKSHOPS or (index+j)%7 == 0:
            # The central vessel stands close enough to work at the wheel.
            if index in WORKSHOPS and j == 1:
                b.tube((0,1.012,.47),(0,1.08,.47),.3,.3,'wood',12)
                pottery(b,0,1.08,.47,.74)
            else:
                for k in range(3):
                    pottery(b,cx+.39*(k-1),1.015,.82,rng.uniform(.55,1.14),
                            CLAY if k%2 else (.10,.29,.28,1))
            continue
        for x in (cx-.65,cx+.65):
            b.box((x,1.09,.73),(.04,.16,.79),'wood')
        for z in (.36,1.1):
            b.box((cx,1.09,z),(1.3,.16,.046),'wood')
        for k in range(22):
            x = cx+(k%6-2.5)*.19+rng.uniform(-.028,.028)
            z = .5+(k//6)*.215
            y = 1.108
            if k >= 18:
                x += .18
                y += .138
                z -= .38
            tint = produce[(index+j) % len(produce)]
            rgb = tuple(v*rng.uniform(.78,1.04) for v in tint[:3])+(1,)
            b.tube((x,y-.095,z),(x,y,z),.045,.109,'hide',5,rgb)
            b.tube((x,y,z),(x,y+.092,z),.109,.054,'hide',5,rgb)
    herb_pot(b,(-1 if index%2 else 1)*2.71,-.07,1.23,index)
    return b


def drinking_fountain(Batch):
    b = Batch()
    for y,h,lo,hi,mat in ((-.12,.23,1.62,1.62,'paving'),(.11,.14,1.48,1.38,'trim'),
                          (.25,.51,1.26,1.43,'stone'),(.76,.11,1.49,1.49,'trim'),
                          (.87,.016,1.29,1.29,'water'),(.88,.16,.48,.34,'trim'),
                          (1.04,.87,.27,.18,'stone'),(1.91,.25,.23,.73,'trim'),
                          (2.16,.09,.75,.75,'trim'),(2.25,.04,.68,.68,'water'),
                          (2.29,.34,.12,.02,'water')):
        b.tube((0,y,0),(0,y+h,0),lo,hi,mat,20)
    for k in range(6):
        a = k*math.pi/3
        def drop(t):
            r = .74+.41*t
            return (math.cos(a)*r,2.25-1.38*t*t,math.sin(a)*r)
        for j in range(6):
            b.tube(drop(j/6),drop((j+1)/6),.036,.029,'water',5)
    return b


def fountain_court(Batch, tree):
    """Covered walk and shaded benches along the north edge of the gate avenue."""
    b, solid = Batch(), Batch()
    for model in (b, solid):
        model.box((281,.031,-10.16),(22.7,.29,4.59),'paving')
        model.box((281,5.08,-10.16),(23.1,.38,4.78),'trim')
        model.box((281,2.52,-12.22),(22.7,4.92,.33),'stone')
    b.box((281,5.34,-10.16),(23.3,.15,4.98),'roof')
    b.box((281,.045,-7.65),(22.87,.11,.41),'trim')
    for j in range(8):
        x=269.8+3.2*j
        for model in (b, solid):
            model.tube((x,.16,-8.26),(x,3.32,-8.26),.246,.188,'trim',10)
        for y,r,t in ((.17,.41,.29),(.46,.3,.11),(2.93,.245,.09),(3.02,.315,.12),(3.14,.36,.19)):
            b.box((x,y+t/2,-8.26),(2*r,t,2*r),'trim')
        b.box((x,2.5,-11.94),(.57,4.92,.24),'trim')
        b.box((x,4.81,-10.22),(.26,.26,4.16),'wood')
        if j==7:
            break
        b.arch((x+1.6,0,-8.26),2.72,3.32,.235,.49,0,'trim',14)
        b.box((x+1.6,4.94,-8.26),(3.2,.12,.65),'trim')
        b.box((x+1.6,4.66,-10.57),(.14,.46,.14),'metal')
        b.box((x+1.6,4.27,-10.57),(.24,.34,.24),'lamp')
        b.box((x+1.6,4.07,-10.57),(.29,.09,.29),'metal')
        # A narrow, dark coping around the fountain and the shaded seats.
        if j in (0,3,6):
            for model in (b,solid):
                model.box((x+1.6,.25,-7.18),(1.6,.55,1.24),'stone')
            b.box((x+1.6,.58,-7.18),(1.67,.13,1.31),'trim')
            b.box((x+1.6,.67,-7.18),(1.41,.05,1.09),'garden')
            tree(b,x+1.6,.66,-7.18,.59+.08*(j%3),'cypress',j)
        else:
            for model in (b,solid):
                model.box((x+1.6,.512,-8.97),(2.17,.119,.57),'wood')
            for dx in (.72,2.48):
                b.box((x+dx,.31,-8.97),(.22,.38,.48),'stone')
            herb_pot(b,x+.28,.17,-9.41,j)
    for k in range(40):
        a,c = math.tau*k/40, math.tau*(k+1)/40
        def p(angle,r):
            return (SQUARE[0]+math.cos(angle)*r,.049,SQUARE[2]+math.sin(angle)*r)
        for lo,hi,mat in ((1.64,1.79,'roof'),(1.79,1.99,'trim'),(1.99,2.04,'roof')):
            b.quad(p(a,lo),p(c,lo),p(c,hi),p(a,hi),mat)
    return b,solid
