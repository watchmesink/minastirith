"""North lodging of the Citadel. ROTK V.1, after the audience.

The plan is inferred from the journey on foot, the northern view and the
furniture in the room above the street. +Z is south. Local y=0 is street.
"""
from math import sin, cos, pi, tau
from citadel import arched_wall
from street import profile
from linen import bed, basin, bolster

SITE = (-16., -66.)
WIDTH, DEPTH = 26., 13.5
FLOOR = 8.95
WINDOWS = (-5.70, -2.7, .30)
DOOR = 9.32
CURTAIN = (.73,.496,.195,1)
REVEAL = 4.819
BED_OFFSET = 1.041


def approach():
    """Street to window bench, at tread level. Centres of both flights
    and their common landing share the dimensions in stair() below.
    """
    x,z=SITE
    end=x+DOOR-3.36
    mid=FLOOR/2
    return [(x+DOOR,.15,z+3.6),(x+DOOR,mid,z-3.6),
            (x+DOOR,mid,z-4.91),(end,mid,z-4.91),
            (end,mid,z-3.6),(end,FLOOR,z+3.6),(end,FLOOR,z+4.43),
            (x-2.7,FLOOR,z+4.43),(x-2.7,FLOOR,z-3.45),
            (x-2.7,FLOOR+.547,z-5.01)]


def hanging(b,x,y,z,w,height,folds,side=0,open_at=.0,tint=CURTAIN):
    """Unfigured hangings of dull gold. Pleats bunch and open under gravity."""
    def pos(u,v):
        swing=(1-v)*.054
        gather=sin(v*pi)*open_at
        span=(u-.5)*w+gather
        a=u*tau*folds+.58*sin(u*17+v*3.1)
        out=(.071+w*.008)*(1+.36*abs(v-.25))*sin(a)+.061*cos(a*.479)+swing
        vertical=y+height*v+.056*(1-v)*(.43*sin(a)+cos(a*.49))
        if side:return x+out*side,vertical,z+span*side
        return x+span,vertical,z+out
    steps=folds*12
    for j in range(steps):
        u,v=j/steps,(j+1)/steps
        for i in range(14):
            quad=[pos(u,i/14),pos(v,i/14),pos(v,(i+1)/14),pos(u,(i+1)/14)]
            b.face(quad,'cloth',tint)


def stair(b,kit):
    """Wide return stair. The bridge of the upper landing is above its foot."""
    b.box((8.66,.05,5.04),(8.27,.19,3.09),'paving')
    b.box((8.6,FLOOR*.5-.18,-4.95),(8.29,.36,2.95),'stone')
    b.box((-4.29,FLOOR-.171,0),(17.32,.32,13.32),'stone',shade=.61)
    # Broad limestone flags, with a narrow border under the skirting.
    for u in range(15):
        for v in range(14):
            x,z=-4.29+(u-7)*1.154,(v-6.5)*.95
            tone=.87+.075*sin(u*3.1+v*7.7)+.051*cos(9.13*u-v)
            b.box((x,FLOOR-.056,z),(1.145,.112,.942),'trim',shade=tone)
    for s in (-1,1):
        x=-2.7+s*4.505
        b.box((x,FLOOR+.011,-2.11),(.11,.025,7.38),'patina')
        z=-2.11+s*3.69
        b.box((-2.7,FLOOR+.011,z),(9.12,.025,.11),'patina')
    b.box((8.57,FLOOR-.16,5.12),(8.42,.32,3.09),'paving',shade=1.27)
    b.box((11.98,4.82,0),(1.98,9.63,13.16),'stone')
    # Carved newels down the centre and stiles at the edges.
    for run in range(2):
        x=DOOR-3.36*run
        s=1 if run else -1
        for j in range(25):
            z=s*((j+.5)*.288-3.6)
            y=FLOOR*(j+run*25+1)/50
            b.box((x,(y-.27)/2,z),(3.32,y+.27,.288),'stone',shade=.915)
            b.box((x,y-.036,z-s*.128),(3.32,.084,.108),'trim')
            if j%2==0:
                u=x+1.49*s
                rings=[(-.03,.105),(.112,.126),(.173,.103),(.21,.077),
                       (.4,.056),(.46,.094),(.55,.105),(.652,.064),(.75,.113),(.86,.121)]
                profile(b,(u,y,z),rings,8,'trim',.92)
                if j%8==0:
                    b.box((u,y+.41,z),(.257,.91,.257),'stone')
                    b.box((u,y+.913,z),(.301,.13,.301),'trim')
        b.tube((x+1.49*s,FLOOR*run/2+.996,-3.6*s),
               (x+1.49*s,FLOOR*(run+1)/2+.996,3.6*s),.137,.137,'trim',8)
    # The stair well remains open to the bright upper landing.
    b.box((4.14,FLOOR/2,-1.56),(.53,FLOOR,9.96),'stone')
    b.box((4.14,FLOOR/2,5.09),(.53,FLOOR,3.54),'stone')
    b.box((11.84,FLOOR+2.8,-.03),(1.66,5.68,13.47),'stone')
    # A parapet encloses the high end of the landing above the first flight.
    landing_rail(b)
    stair_walls(b,kit)


def landing_rail(b):
    """The upper landing is open over the first flight. Return the top
    rail to a square newel at the stair head and close the gap below it.
    """
    y,z=FLOOR,3.626
    for x in (7.618,10.839):
        b.box((x,y+.448,z),(.31,.896,.304),'stone')
        b.box((x,y+.085,z),(.392,.17,.389),'trim')
        b.box((x,y+.945,z),(.362,.126,.37),'trim')
        profile(b,(x,y+1.002,z),[(0,.167),(.117,.134),(.182,.077),(.239,.012)],10,'trim')
    for i in range(1,11):
        x=7.618+i*3.221/11
        profile(b,(x,y+.112,z),[(0,.094),(.096,.112),(.165,.073),(.341,.048),
                (.417,.079),(.519,.069),(.628,.042),(.694,.106),(.769,.116)],12,'trim')
    for dy,h,w in ((.077,.152,.26),(.909,.132,.278),(.989,.064,.238)):
        b.box((9.228,y+dy,z),(3.249,h,w),'trim')


def stair_walls(b,kit):
    """Inner faces of the entrance and the southern landing gallery."""
    from citadel import _lantern
    s=kit.transform
    arched_wall(b,s,(DOOR,0,6.736),0,3.34,8.799,.714,3.15,2.71,'stone',0,16,'trim')
    b.arch((DOOR,2.71,6.047),3.15,0,.17,.144,pi,'trim',16)
    b.box((5.91,4.402,6.283),(3.509,8.803,.482),'stone')
    # Five additional openings face the narrow lane on the south, well
    # outside the chamber with its three north windows.
    for x in (-7.28,-3.64,0.,3.64,7.28):
        arched_wall(b,s,(x,FLOOR,6.75),0,3.64,5.52,.71,1.348,3.906,'stone',1.33,16,'trim')
        for z in (6.035,6.811):
            b.arch((x,FLOOR+3.906,z),1.348,0,.141,.19,0,'trim',16)
            for side in (-1,1):
                b.box((x+side*.744,FLOOR+2.614,z),(.14,2.58,.164),'trim')
        b.box((x,FLOOR+1.261,6.34),(1.798,.139,1.078),'trim')
        b.box((x,FLOOR+2.762,6.586),(.09,2.867,.128),'trim')
        for dx in (-.346,.346):
            b.arch((x+dx,FLOOR+3.894,6.586),.594,0,.072,.135,0,'trim',10)
    for sgn in (-1,1):
        b.box((10.96*sgn,11.661,6.24),(3.76,5.493,.397),'stone')
    # The gallery receives the light. Inner skirtings meet the stone
    # arch around the entry into the room.
    for x in (-9.1,-5.46,-1.82,1.82,5.46,9.1):
        b.box((x,11.58,5.953),(.371,5.28,.299),'trim')
        for y,w,h in ((9.23,.51,.528),(13.611,.446,.289),(13.89,.58,.269)):
            b.box((x,y,5.914),(w,h,.455),'trim')
        b.box((x,14.145,4.133),(.272,.553,4.07),'wood')
        b.box((x,13.776,2.581),(.367,.211,.773),'wood')
    for z in (5.971,2.304):
        for x,width in ((-7.215,5.721),(.981,6.236)):
            b.box((x,FLOOR+.211,z),(width,.42,.206),'trim',shade=.907)
            b.box((x,FLOOR+.451,z),(width,.081,.224),'trim')
    for side in (-1,1):
        x=-2.72+1.597*side
        b.box((x,FLOOR+1.328,2.287),(.284,2.65,.301),'trim')
        b.box((x,FLOOR+2.571,2.292),(.36,.15,.348),'trim')
    b.arch((-2.72,FLOOR+2.637,2.337),2.92,0,.261,.269,0,'trim',18)
    # Three carved ribs span the upper stair. Leave the walking envelope
    # entirely clear, including where the two runs turn past one another.
    for z in (-4.69,-.149,3.124):
        arched_wall(b,s,(7.685,10.493,z),0,6.926,3.949,.472,6.135,.454,'stone',0,22,'trim')
        for dz in (.012,-.513):
            b.arch((7.685,10.947,z+dz),6.135,0,.228,.197,0,'trim',22)
        for side in (-1,1):
            x=7.685+side*3.238
            b.box((x,5.463,z-.236),(.431,10.958,.646),'stone')
            b.box((x,10.799,z-.236),(.608,.297,.774),'trim')
            b.box((x,10.587,z-.236),(.528,.166,.722),'trim')
    for x in (5.249,10.243):
        b.box((x,9.413,-5.906),(.465,9.893,.468),'stone')
        b.box((x,4.706,-5.839),(.72,.478,.551),'trim')
        b.box((x,10.925,-5.854),(.63,.34,.601),'trim')
    for x in (6.618,8.766):
        b.arch((x,9.314,-5.776),1.817,0,.127,.248,0,'trim',20)
        for sgn in (-1,1):
            b.box((x+sgn*.97,7.351,-5.79),(.124,3.927,.257),'trim')
        b.box((x,5.363,-5.781),(2.172,.21,.316),'trim')
    _lantern(b,(7.691,8.428,-6.057),(0,1),.756)
    _lantern(b,(10.971,5.057,-.257),(-1,0),.531)
    _lantern(b,(-6.873,12.027,2.245),(0,1),.527)
    _lantern(b,(.98,12.027,2.245),(0,1),.527)


def alcoves(b,kit):
    """A curtained bed recess on each side of the chamber."""
    for side in (-1,1):
        x=-2.7+side*REVEAL
        arched_wall(b,kit.transform,(x,FLOOR,-2.18),-side*pi/2,7.84,5.45,.34,3.57,2.14,'stone')
        b.arch((x-side*.08,FLOOR,-2.18),3.57,2.14,.21,.28,pi/2,'trim',16)
        for s in (-1,1):
            b.box((x-side*.084,FLOOR+1.07,-2.18+s*1.886),(.297,2.14,.21),'trim')
            hanging(b,x-side*.22,FLOOR+.108,-2.18+s*1.47,1.013,3.815,5,side,s*side*.24)
        b.tube((x-side*.232,FLOOR+3.97,-4.31),(x-side*.232,FLOOR+3.97,-.055),.048,.048,'gold',9)
        centre=x+side*BED_OFFSET
        bed(b,centre,FLOOR,-2.413,side)
        basin(b,centre,FLOOR,-.736,side)


def chair(b,x,y,z,yaw):
    # Joinery in dark oak with a rush seat, turned feet and an arched back rail.
    q=type(b)()
    for i in (-1,1):
        for j in (-1,1):
            h=.52 if j>0 else 1.037
            q.tube((i*.237,0,j*.20),(i*.229,h,j*.219),.029,.036,'wood',9)
            q.box((i*.225,.262,0),(.033,.052,.442),'wood')
        q.box((0,.432,i*.211),(.51,.067,.064),'wood')
    q.box((0,.49,0),(.532,.07,.494),'wood')
    bolster(q,0,.549,0,.493,.076,.449,(.57,.426,.21,1))
    for h in (.662,.886,.964):
        q.box((0,h,-.219),(.471,.064,.047),'wood')
    q.arch((0,.981,-.22),.392,0,.058,.049,0,'wood',14)
    b.append(q,(x,y,z),yaw)


def furniture(b,kit):
    y=FLOOR
    # Table, two chairs, and the bench one can stand on to see through
    # the deeply splayed north windows. No devices on the hangings.
    x,z=-4.24,-1.497
    for i in range(6):
        b.box((x+(i-2.5)*.139,y+.785,z),(.137,.066,1.294),'wood',shade=.84+i*.04)
    for s in (-1,1):
        for d in (-1,1):
            profile(b,(x+s*.334,y,z+d*.522),[(0,.044),(.14,.035),(.32,.051),(.61,.058),
                     (.67,.072),(.739,.067)],10,'wood')
        b.box((x,y+.68,z+s*.524),(.686,.126,.073),'wood')
        b.box((x+s*.332,y+.68,z),(.07,.119,1.03),'wood')
    chair(b,x-.81,y,z-.08,1.51)
    chair(b,x+.835,y,z+.32,-1.38)
    for s in (-1,1):
        b.box((-2.7+s*.944,y+.26,-5.01),(.086,.51,.475),'wood')
    for j in (-1,0,1):
        b.box((-2.7,y+.506,-5.01+.161*j),(2.343,.082,.154),'wood')
    b.box((-2.7,y+.23,-5.01),(1.99,.09,.075),'wood')
    b.tube((-7.63,y+4.62,-5.51),(2.23,y+4.62,-5.51),.033,.033,'gold',9)
    for u,w in [(-6.972,.998),(-4.20,1.22),(-1.20,1.22),(1.58,.998)]:
        hanging(b,u,y+.18,-5.53,w,4.398,5)
    alcoves(b,kit)


def eaves(b,kit):
    """The long ridge runs parallel to the guest room. Keep the lower
    ends of the dormers below the slates and their ridges inside the hip.
    """
    from roofs import _dormer
    from palatine import flues
    top=kit.Batch()
    kit.roof(top,DEPTH-.03,WIDTH,19.,4.71,True,'roof')
    b.append(top,yaw=pi/2)
    for s in (-1,1):
        face=kit.Batch()
        for x in (-7.28,-3.64,0.,3.64,7.28):
            _dormer(face,x,5.957,19.696,1.629,1.293,2.853,'roof',True)
        b.append(face,yaw=0 if s>0 else pi)
        for t in (-1,1):
            b.tube((s*13.45,19,t*7.185),(s*7.8,23.71,0),.102,.086,'patina',7)
        x=s*8.52
        b.box((x,21.035,-.75),(1.164,5.986,1.226),'stone')
        b.box((x,23.779,-.75),(1.301,.122,1.351),'trim')
        flues(b,x,-.75,24.018,.954)
        # A projecting cornice and dentils under both long eaves.
        b.box((0,18.946,s*6.92),(26.804,.108,.486),'trim')
        for i in range(-18,19):
            b.box((i*.692,18.486,s*6.817),(.247,.257,.321),'trim')


def back_wall(b,kit):
    """High lights on the floors above and below the three windows.
    Maintain the thickness of the stair enclosure behind the reveals.
    """
    for base,h,r,sill,head in ((0,FLOOR,.619,4.17,6.728),(14.59,4.41,.502,1.168,3.249)):
        bays=(-11.3,-8.5,*WINDOWS,3.1,5.9,8.7,11.5)
        lights=[(-x-r,-x+r,sill,head,'dark') for x in bays if base or x<4]
        kit.facade(b,WIDTH,h,(0,base,-DEPTH/2),pi,lights,arched=True)
        b.box((0,base+.5*h,-6.196),(25.967,h,.257),'stone')
    # Shallow blind arches mark the end bays occupied by the stairs.
    for x in (5.9,8.7,11.5):
        b.arch((x,6.109,-6.821),1.238,0,.133,.176,pi,'trim',12)
        b.box((x,4.07,-6.793),(1.684,.204,.528),'trim')
        for s in (-1,1):
            b.box((x+s*.686,5.143,-6.815),(.135,1.939,.171),'trim')
    b.box((0,.434,-6.782),(26.164,.851,.385),'stone',shade=.852)
    b.box((0,.877,-6.819),(26.211,.165,.458),'trim')
    for x in (-7.2,1.8):
        b.box((x,9.267,-6.771),(.302,18.53,.25),'stone')
        for y in (1.074,8.469,14.486,18.455):
            b.box((x,y,-6.825),(.483,.231,.352),'trim')


def lodging(kit):
    b=kit.Batch()
    w,d=WIDTH,DEPTH
    # Wall facing the street. The high carved stair opens directly onto it.
    front=[(DOOR-1.58,DOOR+1.58,0,4.3,'open')]
    for x in (-10.96,-7.28,-3.64,0,3.64,7.28,10.96):
        for lo,hi in ((2.4,6.2),(10.28,13.53),(15.79,17.96)):
            if lo<4 and x>=7:continue
            front.append((x-.674,x+.674,lo,hi,'open' if lo==10.28 and abs(x)<9.1 else 'dark'))
    kit.facade(b,w,19,(0,0,d/2),0,front,arched=True)
    b.arch((DOOR,2.71,d/2+.071),3.15,0,.238,.351,0,'trim',18)
    for s in (-1,1):
        b.box((DOOR+s*1.698,1.349,d/2),(.237,2.7,.46),'trim')
        b.box((DOOR+s*1.51,1.35,d/2-1.12),(.11,2.71,1.34),'wood')
        for y in (.37,2.23):
            b.box((DOOR+s*1.436,y,d/2-1.12),(.063,.104,1.34),'metal')
    b.box((DOOR,.062,d/2-.2),(3.17,.154,1.18),'trim')
    # The room on the first floor has exactly three open north windows.
    # The lower level has a thick back wall, including the stair landing.
    for x in WINDOWS:
        arched_wall(b,kit.transform,(x,FLOOR,-d/2),pi,3.,5.64,.785,1.466,3.49,'stone',1.36,18,'trim')
        for z in (-d/2-.05,-d/2+.807):
            b.arch((x,FLOOR+3.49,z),1.466,0,.142,.185,0,'trim',18)
            for s in (-1,1):
                b.box((x+s*.809,FLOOR+2.426,z),(.138,2.126,.157),'trim')
        b.box((x,FLOOR+1.298,-d/2+.36),(1.975,.136,1.21),'trim')
    for a,c in ((-13.,-7.2),(1.8,13.)):
        b.box(((a+c)*.5,FLOOR+2.82,-6.357),(c-a,5.64,.785),'stone')
    back_wall(b,kit)
    for s in (-1,1):
        lights=[(x-.57,x+.57,h,h+2.26,'dark') for h in (2.58,6.18,10.33,15.84) for x in (-4,0,4)]
        kit.facade(b,d,19,(13*s,0,0),s*pi/2,lights,arched=True)
        b.box((s*13,9.48,-6.68),(.51,19,.56),'trim')
    for y in (14.77,18.77):
        b.box((0,y,0),(26.53,.325,14.06),'trim')
    eaves(b,kit)
    # The belt course is confined to the outer faces. Keep the stair open.
    for s in (-1,1):
        b.box((0,8.74,6.75*s),(26.53,.325,.56),'trim')
        b.box((13*s,8.74,0),(.52,.325,13.6),'trim')
    stair(b,kit)
    b.box((0,14.518,0),(25.93,.214,13.47),'stone')
    b.box((-10.22,11.54,-.18),(.37,5.64,12.29),'stone')
    from tracery import leaf
    leaf(b,kit.transform,(-10.035,FLOOR,4.05),pi/2,11.97-FLOOR,.925,-.042,fan=False)
    b.arch((-9.89,11.97,4.05),1.85,0,.15,.24,pi/2,'trim',16)
    b.box((4.045,11.54,-1.81),(.37,5.64,8.63),'stone')
    # Carved end wall between landing and chamber, opening into the room.
    arched_wall(b,kit.transform,(-2.72,FLOOR,2.22),0,14.04,5.5,.526,2.92,2.637)
    b.arch((-2.72,FLOOR+2.637,1.689),2.92,0,.161,.22,pi,'trim',15)
    for x in (-4.266,-1.178):
        b.box((x,FLOOR+1.32,1.682),(.164,2.64,.22),'trim')
    # Relief beams, joists over the bed recesses and the window heads.
    for j in range(8):
        x=-9.07+j*1.79
        b.box((x,14.208,-2.122),(.22,.46,8.12),'wood')
        for s in (-1,1):
            b.box((x,13.951,-2.122+3.635*s),(.31,.374,.824),'wood')
    for x in (-11.4,-5.7,0,5.7,11.4):
        b.box((x,4.32,6.94),(.74,8.65,.74),'stone')
        b.box((x,8.67,6.89),(1.09,.46,.95),'trim')
    for x in (-9.36,-4.68,0.,4.68,9.36):
        arched_wall(b,kit.transform,(x,0,8.89),0,4.68,7.96,.78,3.93,4.84,'stone')
        b.arch((x,4.84,8.98),3.93,0,.237,.335,0,'trim',14)
    b.box((0,8.15,7.88),(23.86,.42,3.12),'trim')
    furniture(b,kit)
    # A brighter dressed interior, less sheltered on the outward faces.
    for i,mat in enumerate(b.m):
        if mat!='stone':continue
        points=[b.v[j] for j in b.f[i]]
        washed=all(-12.87<x<12.87 and -6.69<z<6.71 and y<14.61 for x,y,z in points)
        b.colors[i]=(*b.colors[i][:3],.087 if washed else .55)
    return b
