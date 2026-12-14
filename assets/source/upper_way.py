"""The open climb from the sixth circle to the delve in the rock (V.1).

The entrance as well as the gate beyond it faces east. The line on the
sixth level, radii of the turns and depths of the excavation are inferred.
Keep the street below the climb available to the errand-riders.
"""
from math import atan2, sin, cos, sqrt, pi
from circles import GATES, HEIGHTS

STREET = HEIGHTS[5]
PORTAL = (103.40, 25.75)
LEVEL = 195.9
R = 118.1
HALF = 4.18
START = 1.078
BEND = 7.75
CZ = PORTAL[1]+BEND
CX = sqrt((R-BEND)**2-CZ**2)
BEARING = atan2(CZ,CX)
ARC = (START-BEARING)*R
KNEE = ARC+(BEARING+pi/2)*BEND
LENGTH = KNEE+CX-PORTAL[0]
SLOPE = (LEVEL-STREET)/LENGTH
GATE = (START-GATES[5])*R
# Large recess above the sixth circle's tunnel. Its floor leaves the
# lower vault more than a metre of sound rock at the crown.
WEST,EAST = PORTAL[0],119.85
BACK,SOFFIT,SILL = 18.78,211.67,191.59


# Two superposed openings in the south cheek. The lower intrados follows
# the rock tunnel. A narrower offset arch carries the crown over the turn.
# This is only a supporting arch. The doorway within faces due east.
CHEEK_Z=34.38
UPPER_CENTRE=112.41
UPPER_RADIUS=5.99
UPPER_BACK=31.22
UPPER_SPRING=201.075
BASE_CENTRE=110.
BASE_RADIUS=6.3
BASE_SPRING=STREET-.4+6.5


def cheek(kit,b):
    from citadel import arched_wall
    wall=CHEEK_Z
    width=22.94
    lower=STREET-.15
    arched_wall(b,kit.transform,(BASE_CENTRE,lower,wall),0,width,SILL-lower,
                7.94,2*BASE_RADIUS,BASE_SPRING-lower,'stone',0,18)
    # The road and its parapets pass through the high opening. Only
    # the arch and cheeks extend into the rock. Do not cap the mouth.
    half=9.06
    arched_wall(b,kit.transform,(UPPER_CENTRE,SILL,wall-.13),0,2*half,SOFFIT-SILL,
                wall-.13-UPPER_BACK,2*UPPER_RADIUS,UPPER_SPRING-SILL,'stone',0,28)
    # The east-facing entrance and its western springer rest on a
    # full-height pier founded beside the sixth street.
    left=BASE_CENTRE-width*.5
    end=UPPER_CENTRE-half
    b.box(((left+end)/2,(SILL+SOFFIT)/2,wall-2.411),
          (end-left+.07,SOFFIT-SILL,4.563),'stone',shade=.943)
    b.box((BASE_CENTRE,SOFFIT+.68,wall-2.13),(width,1.36,4.36),'stone')
    for x,base,r,spring,z in [(BASE_CENTRE,lower,BASE_RADIUS,BASE_SPRING,wall),
                              (UPPER_CENTRE,SILL,UPPER_RADIUS,UPPER_SPRING,wall-.13)]:
        # A pair of archivolts with a slight splay on the recessed order.
        for over,rise,depth,hue in [(.012,.654,.249,'stone'),(.66,.168,.432,'trim'),
                                      (.877,.07,.378,'stone')]:
            b.arch((x,base,z+.023),2*(r+over),spring-base,rise,depth,0,hue,28)
        for s in (-1,1):
            u=x+s*(r+.46)
            b.box((u,(spring+base)*.5,z+.045),(.92,spring-base,.248),'stone')
            for dx in (-.186,.197):
                b.tube((u+dx,base+.44,z+.131),(u+dx,spring-.36,z+.131),.177,.151,'trim',9)
            for y,w,h,d in [(base+.271,1.132,.562,.533),(spring-.341,1.019,.298,.469),
                            (spring-.06,1.17,.201,.655)]:
                b.box((u,y,z+.058),(w,h,d),'trim')
        for j in range(25):
            a0=pi*(j+.024)/25
            a1=pi*(j+.976)/25
            def v(angle,d,thick):
                return x+(r+d)*cos(angle),spring+(r+d)*sin(angle),z+thick
            pts=[v(a0,.02,.168),v(a0,.639,.168),v(a1,.639,.168),v(a1,.02,.168)]
            b.face(pts,'trim',.759+((19*j)%7)*.041)
        b.box((x,spring+r+.493,z+.167),(.93,1.038,.434),'trim')
    for s in (-1,1):
        # The left pier is shared with the carved portal. The eastern
        # buttress is narrower, leaving the sixth wall's stair clear.
        u=BASE_CENTRE+s*10.68
        for y,hi,w,d in [(lower,lower+1.63,1.99,1.579),(lower+1.62,SILL-.31,1.63,1.18),
                         (SILL-.32,SILL+.29,1.721,1.27),(SILL+.28,SOFFIT,1.174,.72),
                         (SOFFIT-.6,SOFFIT+.12,1.38,.85)]:
            b.box((u,(y+hi)*.5,wall+d*.386),(w,hi-y,d),'stone')
    for y,h,d in ((SILL-.153,.344,.579),(SOFFIT+.06,.314,.517),(213.157,.232,.773)):
        b.box((BASE_CENTRE,y,wall+.075),(width+.21,h,d),'trim')
    for i in range(-13,14):
        b.box((BASE_CENTRE+i*.841,212.81,wall+.089),(.391,.561,.439),'trim')


def street_shift(angle):
    """Metres outwards on the sixth street, below the last viaduct.
    Aim at the tunnel rather than cutting across the west springer.
    Rejoin the ordinary ring before reaching the next pier.
    """
    if not 0.<angle<.5:return 0.
    def ease(t):
        k=max(0.,min(t,1.))
        return k*k*(3.-2.*k)
    z=BASE_CENTRE*sin(angle)
    return 2.76*ease((z-6)/24)*ease((44.2-z)/12.2)


def plan(distance):
    """(x,z,tangent angle) on the outer arc, turn and straight threshold."""
    s=max(0.,min(LENGTH,distance))
    if s<=ARC:
        a=START-s/R
        return R*cos(a),R*sin(a),a-pi/2
    if s<=KNEE:
        a=BEARING-(s-ARC)/BEND
        return CX+BEND*cos(a),CZ+BEND*sin(a),a-pi/2
    return PORTAL[0]+LENGTH-s,PORTAL[1],-pi


def station(s,offset=0.,up=0.):
    """Cross sections are normal to the route, including at the joins."""
    x,z,a=plan(s)
    return x-offset*sin(a),STREET+SLOPE*s+up,z+offset*cos(a)


# (station, half span, spring, rise). The large middle arch is on
# the axis of the sixth gate. The others open towards the narrow street.
ARCHES = ((GATE-10,2.84,2.14,2.02),(GATE,5.13,3.37,3.06),
          (GATE+10.75,3.65,3.06,3.47),(GATE+19.4,3.65,3.95,3.47),
          (GATE+27.8,3.51,4.64,3.51))
# The last arch springs into the living rock, over the lower tunnel.
SPRING = ARC-8.50
CROWN = ARC+1.84


def barrel(s):
    if s>=SPRING:
        u=max(0.,(CROWN-s)/(CROWN-SPRING))
        return 3.27+10.27*sqrt(max(0.,1-u*u))
    for centre,r,h,dy in ARCHES:
        u=(s-centre)/r
        if abs(u)<=1+1e-7:return h+dy*sqrt(max(0.,1-u*u))
    return -.25


def at(s,u,y):
    return station(s,u,y-s*SLOPE)


def arch_stations(c,r):
    return [c-r*cos(pi*j/36) for j in range(37)]


def open_climb(b,solid):
    """The last exposed climb is a viaduct. There is no solid ramp
    buried in its passages. The floor and underside share both end rails.
    """
    from circles import oriented
    knots=[0.,ARC,KNEE,LENGTH,SPRING,CROWN]
    for c,r,_,_ in ARCHES:knots+=arch_stations(c,r)
    knots+=[CROWN-(CROWN-SPRING)*cos(pi*j/56) for j in range(29)]
    knots+=list(range(1,int(ARC)+1))+[ARC+(KNEE-ARC)*j/31 for j in range(32)]
    knots=sorted(set(round(s,7) for s in knots))
    for a,z in zip(knots,knots[1:]):
        mid=(a+z)/2
        if z-a<1e-5:continue
        low=barrel(mid)
        base,end=(barrel(a),barrel(z)) if low>=0 else (-.25,-.25)
        if low>=0:
            # Snap an abutment at the last rounded digit.
            for c,r,h,_ in (*ARCHES,(CROWN,CROWN-SPRING,3.27,0)):
                if abs(a-(c-r))<1e-6:base=h
                if abs(z-(c+r))<1e-6:end=h
        p,q=station(a,-HALF),station(a,HALF)
        t,u=station(z,-HALF),station(z,HALF)
        for mesh in (b,solid):
            oriented(mesh,[p,q,u,t],'paving',(0,1,0),1.01)
            for side in (-1,1):
                offset=side*HALF
                wall=[station(a,offset),station(z,offset),at(z,offset,end),at(a,offset,base)]
                phi=plan(mid)[2]
                oriented(mesh,wall,'stone',(-side*sin(phi),0,side*cos(phi)),.81)
                # A continuous low parapet, including the tight last turn.
                inner=offset-side*.42
                for start,stop,lo,hi,mat in [(inner,offset,0.,.93,'stone'),
                                              (inner-side*.08,offset+side*.08,.93,1.08,'trim')]:
                    if mat=='trim' and mesh is solid:continue
                    for d,normal in [(start,-side),(stop,side)]:
                        pts=[station(a,d,lo),station(z,d,lo),station(z,d,hi),station(a,d,hi)]
                        oriented(mesh,pts,mat,(-normal*sin(phi),0,normal*cos(phi)),.95)
                    pts=[station(a,start,hi),station(z,start,hi),station(z,stop,hi),station(a,stop,hi)]
                    oriented(mesh,pts,mat,(0,1,0),1)
            if low>0:
                oriented(mesh,[at(a,-HALF,base),at(a,HALF,base),at(z,HALF,end),at(z,-HALF,end)],
                         'stone',(0,-1,0),.77)
        for side in (-1,1):
            offset=side*HALF
            for h,r in [(-.09,.117),(-.32,.077)]:
                if SLOPE*mid+h>0:b.tube(station(a,offset,h),station(z,offset,h),r,r,'trim',6)
    for c,r,h,rise in (*ARCHES,(CROWN,CROWN-SPRING,3.27,10.27)):
        last=c==CROWN
        for sign in (-1,1):
            if last and sign==1:continue
            edge=c+sign*r
            phi=plan(edge)[2]
            for mesh in (b,solid):
                oriented(mesh,[at(edge,-HALF,-.25),at(edge,HALF,-.25),at(edge,HALF,h),at(edge,-HALF,h)],
                         'stone',(-sign*cos(phi),0,-sign*sin(phi)),.91)
        # Ashlar voussoirs, moulded springers and continuous sill.
        for side in (-1,1):
            d=side*(HALF+.11)
            for sign in (-1,1):
                if last and sign==1:continue
                edge=c+sign*r
                for y,w,depth in [(h-.22,.72,.49),(.29,.93,.75)]:
                    p=at(edge+sign*.24,d,y)
                    b.box(p,(w,.46,depth),'trim',-plan(edge)[2])
                b.box(at(edge+sign*.235,d,h*.5),(.47,h,.33),'trim',-plan(edge)[2])
            count=28 if last else 22
            for j in range(count//2 if last else count):
                def point(u,width):
                    a=pi*u/count
                    return at(c-(r+width)*cos(a),d,h+(rise+width)*sin(a))
                aa,bb=j+.017,j+.983
                span=.67 if abs(j+.5-count/2)<1.1 else .45
                face=[point(aa,-.02),point(bb,-.02),point(bb,span),point(aa,span)]
                s=c-r*cos(pi*(j+.5)/count)
                phi=plan(s)[2]
                oriented(b,face,'trim',(-side*sin(phi),0,side*cos(phi)),.81+(j%5)*.064)
                for w,thick in [(0.,.082),(.49,.093)]:
                    b.tube(point(j,w),point(j+1,w),thick,thick,'trim',6)
