"""Small-scale trade and household goods. Exterior sizes are in metres.

The timber containers and what is stored below the stairs are inferred.
The stalls use larger versions of the same goods. Their old footprints
remain clear of the working aisle.
"""
from functools import lru_cache
import json
from pathlib import Path
from math import cos, sin, tau


@lru_cache(maxsize=2)
def cask(Batch):
    b=Batch()
    count=17
    def radius(y):
        return .345+.086*(1.-((y-.525)/.525)**2)
    def rim(a,y,r=None):
        w=radius(y) if r is None else r
        return (w*cos(a),y,w*sin(a))
    # Each stave has a separate UV origin with the grain running up it.
    profile=[0.,.143,.317,.508,.698,.89,1.05]
    b.tube((0,.01,0),(0,1.008,0),.334,.334,'wood',count,.38)
    for j in range(count):
        near=tau*(j+.012)/count
        far=tau*(j+.988)/count
        tone=.724+.072*((j*11+7)%9)
        phase=.068*j+.144*cos(j*3.76)
        for y,v in zip(profile,profile[1:]):
            b.face([rim(near,y),rim(near,v),rim(far,v),rim(far,y)],'wood',tone,
                   [(phase,y),(phase,v),(phase+.151,v),(phase+.151,y)])
        for y in [0.,1.05]:
            lip=[rim(near,y),rim(near,y,.306),rim(far,y,.306),rim(far,y)]
            b.face(lip if y else lip[::-1],'wood',tone*.78)
        b.quad(rim(near,1.05,.306),rim(near,1.004,.306),
               rim(far,1.004,.306),rim(far,1.05,.306),'wood',tone*.48)
    # Hoops follow the local taper and stand proud of the timber.
    for y,width in ((.079,.05),(.267,.064),(.785,.064),(.967,.05)):
        bottom,top=y-width*.5,y+width*.5
        ring=[(bottom,radius(bottom)-.007),(bottom,radius(bottom)+.016),
              (top,radius(top)+.016),(top,radius(top)-.006)]
        for j in range(count):
            a,c=tau*j/count,tau*(j+1)/count
            for (u,r),(v,s) in zip(ring,ring[1:]):
                b.quad(rim(a,u,r),rim(a,v,s),rim(c,v,s),rim(c,u,r),'metal',.86)
        for a in (1.7,4.31):
            b.tube(rim(a,y,radius(y)+.003),rim(a,y,radius(y)+.019),.019,.011,'patina',6)
    # Recessed head, board joints and wooden bung.
    for x in (-.193,-.053,.093,.231):
        z=(.3**2-x*x)**.5
        b.box((x,1.008,0),(.005,.003,z*2),'wood',shade=.29)
    b.tube((.126,1.008,.099),(.126,1.04,.099),.044,.039,'wood',8,1.47)
    return b


@lru_cache(maxsize=2)
def case(Batch):
    b=Batch()
    b.box((0,.504,0),(.901,.909,.904),'wood',shade=.37)
    for side in (-1,1):
        for other in (-1,1):
            b.box((side*.446,.534,other*.446),(.108,1.068,.108),'wood',shade=.984)
        for y in (.103,.946):
            b.box((0,y,.468*side),(.831,.156,.064),'wood',shade=1.168)
            b.box((.468*side,y,0),(.064,.156,.831),'wood',shade=1.075)
            for x in (-.346,.346):
                b.tube((x,y,.485*side),(x,y,.509*side),.022,.018,'metal',7)
        for j in range(5):
            y=.251+j*.136
            tone=.75+.147*((j+side)%4)
            b.box((0,y,side*.46),(.819,.128,.047),'wood',shade=tone)
            b.box((side*.46,y,0),(.047,.128,.819),'wood',shade=tone)
    for j in range(6):
        b.box(((j-2.5)*.151,1.003,0),(.145,.096,.918),'wood',shade=.79+.114*((j+1)%4))
    for z in (-.294,.294):
        b.box((0,1.073,z),(.945,.048,.104),'wood',shade=.947)
    return b


def below_stair(b,x,z,style,detail,y=0):
    """The landing soffit is 1.86 m high. One unblocked bay between the
    two supports receives a water cask or a pegged case of provisions.
    """
    if style%4==1:return
    if style%3==1:
        if detail:b.append(cask(type(b)),(x,y,z),scale=(.833,.91,.833))
        else:b.tube((x,y,z),(x,y+.95,z),.358,.358,'wood',10)
    elif detail:
        b.append(case(type(b)),(x,y,z),scale=(.789,.798,.788))
    else:
        b.box((x,y+.436,z),(.789,.872,.796),'wood')


# Parked carts have their own wheels. The moving wagons use the rig in figures.ts.
AXLES=(-1.065,1.065)
HUB=.55


def wheel(b,x,z,detail):
    segments=32 if detail else 12
    def p(u,a,r):
        return x+u,HUB+r*cos(a),z+r*sin(a)
    def hoop(lo,hi,half,material):
        for j in range(segments):
            a,c=tau*j/segments,tau*(j+1)/segments
            tint=.85+.057*((j//4*17)%5) if material=='wood' else 1
            b.quad(p(-half,a,hi),p(-half,c,hi),p(half,c,hi),p(half,a,hi),material,tint)
            b.quad(p(half,a,lo),p(half,c,lo),p(-half,c,lo),p(-half,a,lo),material,tint)
            b.quad(p(half,a,lo),p(half,a,hi),p(half,c,hi),p(half,c,lo),material,tint)
            b.quad(p(-half,c,lo),p(-half,c,hi),p(-half,a,hi),p(-half,a,lo),material,tint)
    hoop(.456,.525 if detail else HUB,.061,'wood')
    if detail:hoop(.522,HUB,.066,'metal')
    for j in range(12 if detail else 6):
        a=tau*j/(12 if detail else 6)
        b.tube(p(0,a,.078),p(0,a,.469),.036,.023,'wood',6 if detail else 4,1.23)
    def sleeve(start,end,r,material):
        b.tube((x+start,HUB,z),(x+end,HUB,z),r,r,material,14 if detail else 8)
    sleeve(-.151,.151,.111,'wood')
    if detail:
        for u in [-.12,.12]:
            sleeve(u-.024,u+.024,.122,'metal')
            b.tube((x+u*1.68,HUB-.11,z),(x+u*1.68,HUB+.104,z),.017,.023,'metal',6)
        sleeve(-.178,.178,.077,'metal')


@lru_cache(maxsize=4)
def wain(Batch,detail=True,solid=False):
    """A framed bed with axle bolsters. The pair of shafts points along +Z."""
    b=Batch()
    if solid:
        b.box((0,.805,0),(2.65,1.61,3.29),'wood')
        for x in (-.513,.513):b.box((x,.58,2.35),(.174,.53,1.74),'wood')
        b.box((-.374,1.753,-.81),(.834,.33,.88),'wood')
        return b
    from street import pottery
    for z in AXLES:
        b.tube((-1.405,HUB,z),(1.405,HUB,z),.071,.071,'metal',12)
        b.box((0,.636,z),(1.888,.218,.248),'wood',shade=.841)
        for s in (-1,1):
            wheel(b,s*1.16,z,detail)
            if detail:
                b.box((s*.731,.637,z),(.083,.228,.269),'metal')
                b.box((s*.646,.715,z),(.068,.194,.264),'metal')
    for s in (-1,1):
        b.box((s*.513,.814,0),(.17,.176,3.282),'wood',shade=.68)
        b.tube((s*.513,.809,1.412),(s*.513,.378,3.187),.081,.052,'wood',8)
        if detail:
            b.tube((s*.513,.446,2.904),(s*.513,.416,3.038),.062,.063,'metal',8)
        for z in (-1.512,-.483,.662,1.512):
            b.box((s*.972,1.227,z),(.084,.762,.104),'wood')
            if detail:
                b.box((s*.972,1.532,z),(.091,.052,.115),'metal')
                b.tube((s*.994,1.232,z),(s*1.023,1.232,z),.022,.017,'metal',7)
        for j in range(4):
            h=.975+(j+.5)*.146
            b.box((s*.91,h,0),(.054,.138,3.207),'wood',shade=.72+.129*((j+s)%4))
            b.box((0,h,s*1.587),(1.796,.139,.074),'wood',shade=.69+.149*((j-s)%4))
        if detail:
            for x in (-.751,.751):
                b.box((x,1.228,s*1.632),(.085,.757,.056),'wood',shade=1.18)
                for h in (1.491,1.11):
                    b.tube((x,h,s*1.655),(x,h,s*1.671),.019,.014,'metal',7)
    for j in range(9):
        b.box(((j-4)*.214,.932,0),(.212,.086,3.243),'wood',shade=.74+.11*(j%5))
    if detail:
        b.append(cask(Batch),(-.374,.975,-.81),.15,(.943,.894,.943))
        for x,z,size in [(.429,-.208,.7),(-.446,.665,.79)]:
            b.append(case(Batch),(x,.975,z),.023,(size,size,size))
        pottery(b,.475,.975,-1.058,1.752,shape=1)
        pottery(b,.443,.975,.912,1.581,shape=0)
        pottery(b,.459,.975,.396,1.072,(.102,.232,.204,1),1)
    else:
        b.tube((-.374,.975,-.81),(-.374,1.914,-.81),.396,.367,'wood',9)
        b.box((-.446,1.4,.665),(.79,.85,.79),'wood')
        b.box((.429,1.351,-.208),(.7,.752,.7),'wood')
    return b


# Height above the third circle's paved apron at 71.104 m.
WATER=.866


def shaft(b,point,a,c,lo,hi,inner,outer,mat,tone):
    """An open annulus sector. No solid cap across the mouth."""
    p=point
    b.quad(p(outer,a,lo),p(outer,a,hi),p(outer,c,hi),p(outer,c,lo),mat,tone)
    b.quad(p(inner,c,lo),p(inner,c,hi),p(inner,a,hi),p(inner,a,lo),mat,tone*.675)
    b.quad(p(inner,a,hi),p(inner,c,hi),p(outer,c,hi),p(outer,a,hi),mat,tone)
    b.quad(p(inner,c,lo),p(inner,a,lo),p(outer,a,lo),p(outer,c,lo),mat,tone*.81)
    b.quad(p(inner,a,lo),p(inner,a,hi),p(outer,a,hi),p(outer,a,lo),mat,tone*.85)
    b.quad(p(outer,c,lo),p(outer,c,hi),p(inner,c,hi),p(inner,c,lo),mat,tone*.85)


# The fixed ironwork, the carrier and the animated gear use one survey.
GEAR=json.loads(Path(__file__).with_name('windlass.json').read_text())


def well_site():
    from circles import MARKET, HEIGHTS, outer_back
    level,_,end=MARKET
    r,a=outer_back(level)-5.,end-.02
    return (r*cos(a),HEIGHTS[level]-.016,r*sin(a)),tau/4-a


def water_carrier(stand):
    (x,y,z),yaw=well_site()
    c,s=cos(yaw),sin(yaw)
    u,v=GEAR['x'],GEAR['z']
    stand('waterer','market-windlass',(x+c*u+s*v,y+GEAR['step'],z-s*u+c*v),
          yaw+tau/2,scale=1.,variant=4,tint=[.906,1.016,.972])


@lru_cache(maxsize=4)
def well(Batch,detail=True,solid=False):
    """Fixed coping, axle bearings and two treads below the crank.

    The drum, rope, pail and crank belong to the carrier's animated mesh.
    Their entire sweep lies inside the well and its ironwork collider.
    """
    g=GEAR
    b=Batch()
    axis=g['axis']
    for i in range(2):
        top=(i+1)*g['step']/2
        u=1.613 if i==0 else 1.531
        b.box((u,top-.097,.524),(.973-i*.158,.194,1.155-.38*i),'stone')
        if detail and not solid:
            b.box((u,top-.033,.524),(1.024-i*.158,.066,1.2-.38*i),'trim',shade=.847)
    if solid:
        b.tube((0,0,0),(0,1.018,0),1.25,1.28,'stone',24)
        b.box((.063,1.417,0),(2.577,.829,.43),'wood')
        b.box((1.564,axis,0),(.491,.417,.401),'metal')
        return b
    def p(r,a,y):return r*cos(a),y,r*sin(a)
    count=28 if detail else 14
    for i,(lo,hi,r) in enumerate([(0,.118,1.218),(.117,.341,1.163),(.339,.584,1.165),
                                 (.583,.846,1.16),(.844,.907,1.212),(.906,1.018,1.28)]):
        for j in range(count):
            a=tau*(j+.5*(i%2))/count
            tone=.837+.056*((j*7+i)%6)
            shaft(b,p,a,a+tau/count,lo,hi,.865,r,'stone' if i<4 else 'trim',tone)
            if i==3:b.face([(0,WATER,0),p(.881,a+tau/count,WATER),p(.881,a,WATER)],'water')
    for s in (-1,1):
        x=s*g['post']
        b.box((x,(.997+axis+.179)/2,0),(.211,axis+.179-.997,.262),'wood')
        b.box((x,axis+.173,0),(.247,.086,.328),'wood',shade=.796)
        b.tube((x-s*.147,axis,0),(x+s*.161,axis,0),.142,.142,'metal',16)
        b.tube((x+s*.158,axis,0),(x+s*.182,axis,0),.121,.109,'patina',16)
        if detail:
            for y in (1.076,1.212,axis-.133,axis+.111):
                b.box((x,y,0),(.227,.061,.274),'metal')
                for t in (-1,1):
                    b.tube((x,y,.131*t),(x,y,.154*t),.021,.013,'patina',7)
            for t in (-1,1):
                b.tube((x*.951,1.012,t*.495),(x,axis-.187,t*.065),.062,.044,'wood',6)
                b.box((x*.951,1.042,t*.493),(.151,.086,.131),'metal')
                b.tube((x*.951-s*.086,1.045,t*.495),(x*.951+s*.086,1.045,t*.495),
                       .019,.019,'patina',8)
    return b


def trough(Batch,solid=False):
    b=Batch()
    if solid:
        b.box((0,.429,0),(3.18,.858,1.15),'stone')
        return b
    b.box((0,.282,0),(2.99,.564,.98),'stone')
    for side in (-1,1):
        b.box((side*1.412,.614,0),(.167,.438,1.066),'stone')
        b.box((0,.614,side*.449),(2.685,.439,.157),'stone')
        b.box((side*1.457,.826,0),(.227,.064,1.129),'trim')
        b.box((0,.826,side*.472),(2.725,.064,.186),'trim')
    b.face([(-1.35,.76,-.39),(-1.35,.76,.39),(1.35,.76,.39),(1.35,.76,-.39)],'water')
    return b
