"""The door in the north side of the Tower, stairs, lamp-lit alley and hatches.

ROTK V.1 fixes their order and side. Dimensions and the turn at the foot
of the stair are inferred. The passage is cut into the rock below the hall.
"""
from math import cos, sin, pi
from citadel import arched_wall, COURT_Y
from street import pottery, profile

X = -8.75                       # centred between the northern buttresses
HALF = 1.62
PAVEMENT = COURT_Y+.25
START = -22.30
TREAD, RISE = .30, .19
FLIGHTS, STEPS, LANDING = 3, 16, .84
FLOOR = PAVEMENT - RISE*STEPS*FLIGHTS
FOOT = START + FLIGHTS*STEPS*TREAD + (FLIGHTS-1)*LANDING
AISLE = FOOT+2.83
WIDTH = 28.
CENTRE = X-4.
HATCH = CENTRE-WIDTH/12
OPENING = (X-HALF,X+HALF,START,-16.94)


def pavement(b,r,segments=192):
    """Fan from the stair opening to the rim, split at the four corners.

    All rays originate *inside* the stair, so the rectangular opening has
    straight, continuous sides even at the shallowest angle on the circle.
    """
    x1,x2,z1,z2=OPENING
    x,z=X,(z1+z2)*.5
    from math import atan2
    angles=[atan2(r*sin(2*pi*k/segments)-z,r*cos(2*pi*k/segments)-x)
            for k in range(segments)]
    angles.extend(atan2(v-z,u-x) for u in (x1,x2) for v in (z1,z2))
    rays=[]
    for a in sorted(angles):
        c,s=cos(a),sin(a)
        q=x*c+z*s
        far=(r*r-x*x-z*z+q*q)**.5-q
        near=min(HALF/max(abs(c),1e-8),(z2-z)/max(abs(s),1e-8))
        rays.append(((x+c*near,PAVEMENT,z+s*near),(x+c*far,PAVEMENT,z+s*far)))
    for (p,q),(u,v) in zip(rays,rays[1:]+rays[:1]):
        b.face([p,u,v,q],'paving',1.23)
        b.quad(q,(q[0],COURT_Y-.1,q[2]),(v[0],COURT_Y-.1,v[2]),v,'trim')


def approach():
    """At walking level, from the outer threshold to the open hatch."""
    z,y=START,PAVEMENT
    route=[(X,y,z-1.4),(X,y,z)]
    for flight in range(FLIGHTS):
        z+=STEPS*TREAD
        y-=STEPS*RISE
        route.append((X,y,z))
        if flight+1<FLIGHTS:
            z+=LANDING
            route.append((X,y,z))
    return route+[(X,FLOOR,AISLE),(HATCH,FLOOR,AISLE),(HATCH,FLOOR,AISLE+1.76)]


def path():
    """World-space centres of the treads, with the two intervening landings."""
    z,y=START,PAVEMENT
    for i in range(FLIGHTS):
        if i:
            yield z+LANDING/2,y,LANDING
            z+=LANDING
        for _ in range(STEPS):
            y-=RISE
            yield z+TREAD/2,y,TREAD
            z+=TREAD


def lamp(b,x,y,z,drop):
    b.tube((x,y+.34,z),(x,y+drop,z),.023,.023,'metal',7)
    for h,r in ((-.35,.04),(-.26,.22),(.25,.22),(.34,.085)):
        b.tube((x,y+h-.035,z),(x,y+h+.035,z),r,r,'gold',8)
    b.tube((x,y-.28,z),(x,y+.27,z),.15,.165,'flame',8)
    for j in range(6):
        u,v=.19*cos(j*pi/3),.19*sin(j*pi/3)
        b.tube((x+u,y-.25,z+v),(x+u,y+.25,z+v),.017,.017,'metal',5)
    b.tube((x,y+.3,z),(x,y+.45,z),.26,.05,'metal',8)
    b.tube((x,y-.4,z),(x,y-.27,z),.035,.22,'metal',8)


def entrance(b,kit):
    """A low northern porch built onto the hall below the window sill."""
    z=START-.66
    arched_wall(b,kit.transform,(X,PAVEMENT,z),pi,5.08,4.22,.69,3.24,2.27)
    b.arch((X,PAVEMENT,z-.16),3.24,2.27,.34,.46,pi,'trim',18)
    b.arch((X,PAVEMENT,z-.23),3.94,2.27,.12,.4,pi,'stone',18)
    for s in (-1,1):
        b.box((X+s*2.08,PAVEMENT+1.89,-19.96),(.935,3.78,4.84),'stone')
        b.box((X+s*1.82,PAVEMENT+1.14,z-.145),(.41,2.28,.4),'trim')
        b.box((X+s*1.98,PAVEMENT+2.27,z-.13),(.94,.17,.57),'trim')
        b.box((X+s*1.96,PAVEMENT+.18,z-.12),(.86,.37,.69),'trim')
        # The two oak leaves are held open against the reveals.
        b.box((X+s*1.55,PAVEMENT+1.09,z+1.28),(.116,2.18,1.55),'wood')
        for h in (.34,1.88):
            b.box((X+s*1.48,PAVEMENT+h,z+1.28),(.058,.105,1.56),'metal')
    b.box((X,PAVEMENT+4.28,-22.63),(5.55,.3,1.36),'trim')
    b.box((X,PAVEMENT+3.01,-19.8),(5.36,.41,4.94),'trim')
    b.box((X,PAVEMENT+3.63,-22.11),(4.92,1.07,.43),'stone')
    # A shallow stone relieving arch over the descent.
    b.box((X,PAVEMENT+2.63,-21.96),(4.99,.56,.5),'stone')
    for k in range(-2,3):
        b.box((X+k*.89,PAVEMENT+4.62,-22.64),(.54,.38,1.17),'stone')
    b.box((X,PAVEMENT+.023,z+.13),(3.41,.058,1.12),'trim')


def build(b,kit):
    entrance(b,kit)
    # The stair shaft runs under the floor slab of the Hall of the Kings.
    for i,(z,y,depth) in enumerate(path()):
        b.box((X,y-.155,z),(HALF*2+.02,.31,depth),'stone',shade=.83)
        b.box((X,y-.025,z+depth/2-.019),(2*HALF,.052,.086),'trim',shade=.89)
        for s in (-1,1):
            height=COURT_Y-y+.38
            b.box((X+s*(HALF+.17),y-.34+height/2,z),(.35,height,depth+.002),'stone')
        if i in (8,25,42):
            lamp(b,X,y+2.79,z,(-.06 if z>-17.44 else 2.7)+COURT_Y-y-2.79)
        if i>16 and i%5==2:
            b.arch((X,y,z),3.03,1.94,.21,.33,0,'trim',14)
            for s in (-1,1):
                b.box((X+s*1.56,y+.87,z),(.192,2.18,.33),'trim')
    # Longitudinal soffit over the lower steps. No floor seals the intake.
    for (z,y,d),(u,v,e) in zip(list(path())[16:-1],list(path())[17:]):
        b.quad((X-HALF,y+3.82,z),(X+HALF,y+3.82,z),(X+HALF,v+3.82,u),(X-HALF,v+3.82,u),'stone')
    b.box((X,(FLOOR+PAVEMENT)/2,START-.117),(3.38,PAVEMENT-FLOOR,.234),'stone')
    b.box((CENTRE,FLOOR-.125,AISLE),(WIDTH+.36,.25,5.94),'paving',shade=.87)
    for s in (-1,1):
        edge=CENTRE+s*WIDTH/2
        b.box((edge+s*.29,FLOOR+3,AISLE),(.58,6.,6.48),'stone')
        from tracery import leaf
        leaf(b,kit.transform,(edge,FLOOR,AISLE),-s*pi/2,2.54,1.07,-.049,fan=False)
        b.arch((edge,FLOOR,AISLE),2.14,2.54,.28,.42,pi/2,'trim',12)
        start=X+s*HALF
        b.box(((edge+start)/2,FLOOR+2.76,FOOT-.235),(abs(edge-start),5.52,.47),'stone')
    b.box((X,FLOOR+4.27,FOOT-.17),(3.28,1.46,.34),'stone')
    b.arch((X,FLOOR,FOOT),3.25,2.04,.24,.42,0,'trim',16)
    # Barrel vault over the aisle, divided into six stone bays.
    for i in range(16):
        def corner(x,j):
            a=j*pi/16
            return (x,FLOOR+2.65+2.86*sin(a),AISLE+2.86*cos(a))
        b.quad(corner(CENTRE+14,i),corner(CENTRE-14,i),
               corner(CENTRE-14,i+1),corner(CENTRE+14,i+1),'stone')
    for i in range(7):
        u=CENTRE+(i-3)*WIDTH/6
        if abs(u-X)<HALF+.4:continue
        b.arch((u,FLOOR,AISLE),5.25,2.65,.32,.42,pi/2,'trim',18)
        for s in (-1,1):
            b.box((u,FLOOR+1.33,AISLE+s*2.727),(.48,2.66,.37),'stone')
            b.box((u,FLOOR+2.62,AISLE+s*2.705),(.73,.24,.52),'trim')
            b.box((u,FLOOR+.17,AISLE+s*2.72),(.59,.34,.51),'trim')
    for k in range(6):
        x=CENTRE+(k-2.5)*WIDTH/6
        counter(b,kit,x,k==2)
        if k%2==0:
            lamp(b,x,FLOOR+3.37,AISLE,2.22)


def counter(b,kit,x,open_hatch):
    # The shutter hangs on its own hinges. The open hatch looks into a
    # working storeroom, and the other openings are closed in the morning.
    z=AISLE+2.83
    arched_wall(b,kit.transform,(x,FLOOR,z),pi,WIDTH/6,5.36,.5,2.46,2.14,'stone',1.07)
    b.arch((x,FLOOR,z-.04),2.46,2.14,.19,.21,pi,'trim',14)
    b.box((x,FLOOR+1.01,z+.02),(3.05,.15,1.17),'trim')
    for s in (-1,1):
        b.box((x+s*1.335,FLOOR+1.62,z-.04),(.19,1.1,.24),'trim')
        b.box((x+s*1.013,FLOOR+.76,z-.19),(.23,.39,.53),'stone')
    if not open_hatch:
        for j in range(12):
            dx=(j-5.5)*.204
            h=1.12+(1.23**2-dx**2)**.5
            b.box((x+dx,FLOOR+1.071+h/2,z+.114),(.201,h,.165),'wood',shade=.82+.12*cos(j*1.4))
        for h in (1.24,2.03):
            b.box((x,FLOOR+h,z+.009),(2.49,.094,.085),'metal')
        b.box((x,FLOOR+1.58,z-.034),(.112,.23,.069),'gold')
        return
    b.box((x,FLOOR-.13,z+2.6),(4.66,.26,4.46),'paving')
    for s in (-1,1):
        b.box((x+s*2.33,FLOOR+2,z+2.58),(.31,4.6,4.3),'stone')
    b.box((x,FLOOR+2,z+4.58),(4.66,4.4,.38),'stone')
    b.box((x,FLOOR+4,z+2.58),(4.7,.23,4.3),'stone')
    for j in range(3):
        y=FLOOR+.84+j*.92
        b.box((x,y,z+4.08),(4.5,.12,.78),'wood')
        for i in range(6):
            pottery(b,x+(i-2.5)*.66,y+.06,z+3.99,.95+.22*sin(1.17*i+5*j),
                    (.48,.285,.135,1) if (i+j)%2 else (.27,.345,.25,1),(j+i)%3)
    lamp(b,x,FLOOR+2.85,z+1.48,1.2)
    pottery(b,x+.78,FLOOR+1.086,z-.035,.88,(.24,.31,.16,1),1)
    pottery(b,x-.52,FLOOR+1.086,z-.15,1.13,(.48,.335,.16,1),2)
    # Winter apples in a bowl and a stack of wooden platters.
    for i in range(8):
        a=i*2*pi/7
        u,v=x-.52+.122*cos(a),z-.15+.122*sin(a)
        y=FLOOR+1.358
        if i==7:u,v,y=x-.52,z-.15,y+.054
        profile(b,(u,y,v),[(-.051,.014),(-.025,.046),(.014,.053),(.05,.036),(.046,0)],8,
                'hide',(.35+.035*i,.062 if i%3 else .138,.027,1))
        b.tube((u,y+.044,v),(u+.019,y+.077,v),.005,.004,'wood',4)
    for j in range(4):
        y=FLOOR+1.088+.03*j
        b.tube((x+.18,y,z-.16),(x+.18,y+.033,z-.16),.124,.17,'wood',18)
