"""Fracture of the crossing at Osgiliath, Book II.2.

All measurements, the masonry and the division into bays are an
interpretation. Local X is along the road, +Z is downstream. The water
shader derives its cutwaters from the same survey as these solids.
"""
import math
import random
from geography import RIVER


BRIDGE=RIVER['span']
WEST,EAST=(-BRIDGE['end']+BRIDGE['pitch']*BRIDGE['runs'][0],
            BRIDGE['end']-BRIDGE['pitch']*BRIDGE['runs'][1])
GAP_PITCH=(EAST-WEST)/BRIDGE['lost']
REMNANTS=[WEST+j*GAP_PITCH for j in range(1,BRIDGE['lost'])]


def extrude(b,outline,z0,z1,mat,shade):
    """Extrude a convex vertical section from upstream to downstream."""
    area=sum(u*y-v*x for (x,y),(u,v) in zip(outline,outline[1:]+outline[:1]))
    if area>0:outline=outline[::-1]
    lo=[(x,y,z0) for x,y in outline]
    hi=[(x,y,z1) for x,y in outline]
    b.face(lo[::-1],mat,shade)
    b.face(hi,mat,shade)
    for j in range(len(outline)):
        b.quad(lo[j-1],lo[j],hi[j],hi[j-1],mat,shade)


def spandrels(b,x):
    """The underside of the fill follows the ring of the arch exactly."""
    for side in (-1,1):
        for k in range(8):
            a,c=k*math.pi/16,(k+1)*math.pi/16
            def point(t):
                return x+side*8.075*math.cos(t),-4.9+8.075*math.sin(t)
            u,v=point(a),point(c)
            extrude(b,[u,v,(v[0],3.74),(u[0],3.74)],-8.87,8.87,'stone',.78)
        # Individual voussoirs break the straight edge on the two fronts.
        for k in range(17):
            a,c=(k+.023)*math.pi/17,(k+.977)*math.pi/17
            pts=[(x+r*math.cos(t),-4.9+r*math.sin(t))
                 for r,t in [(7.26,a),(8.23,a),(8.23,c),(7.26,c)]]
            z=side*(9.12+(.18 if k==8 else .036*(k%3)))
            extrude(b,pts,min(8.89*side,z),max(8.89*side,z),'trim',.72+.073*(k%4))


def fall(b,rng,point,size,mat='stone',slope=.58,shade=.67):
    """A chipped, tilted block. The bearing point stays inside its core."""
    x,y,z=point
    w,h,d=size
    yaw=rng.uniform(-1.4,1.4)
    c,s=math.cos(yaw),math.sin(yaw)
    a,v=rng.uniform(-slope,slope),rng.uniform(-slope,slope)
    # A diagonal split through one end, and a smaller missing corner.
    notch=rng.uniform(.11,.51)
    profile=[(-.5,-.5),(.5-notch,-.5),(.5,-.5+notch),
             (.5,.5),(-.36,.5),(-.5,.31)]
    def ring(k):
        points=[]
        for u,t in profile:
            f=rng.uniform(.79,1.07)
            dx,dz=w*u*f,d*t*f
            dy=h*(k*rng.uniform(.33,.57)+a*u+v*t)
            points.append((x+c*dx+s*dz,y+dy,z+c*dz-s*dx))
        return points
    lo,hi=ring(-1),ring(1)
    tone=shade*rng.uniform(.64,1.26)
    b.face(lo,mat,tone)
    b.face(hi[::-1],mat,tone)
    for j in range(len(lo)):
        b.quad(lo[j-1],hi[j-1],hi[j],lo[j],mat,tone)


def parapet(b,x,side,sign,remaining,rng):
    """The last stones and coping stop at different joints on each side."""
    z=side*8.5
    # X runs from shore towards the broken deck. At the final two bays
    # some sections end several metres short, with rubble on the roadway.
    if remaining>=4:
        b.box((x,5.36,z),(22.03,1.26,.93),'stone',0,.79)
        b.box((x,6.04,z),(22.1,.22,1.12),'trim',0,.88)
        return
    for k in range(10):
        centre=x+sign*(9.9-2.2*k)
        missing=rng.random()
        intact=missing>.09+.08*(3-remaining)
        h=1.26 if intact else rng.choice([.08,.29,.64])
        b.box((centre,4.74+h/2,z),(2.196,h,.94),'stone',0,rng.uniform(.61,.86))
        if intact and rng.random()>.12:
            b.box((centre,6.04,z),(2.157,.23,1.12),'trim',0,.86)
        else:
            for _ in range(3):
                u=rng.uniform(.24,.87)
                fall(b,rng,(centre+rng.uniform(-.9,.9),4.83,z-side*rng.uniform(.6,3.1)),
                     (u,.65*u,1.43*u),shade=.78)


def broken_end(b,sign,end):
    """A toothed fracture cuts through the deck, rubble core and ring."""
    rng=random.Random(784+sign)
    # Support the two exposed outer halves of the last cutwater up to
    # the spring line. The retained wedges are longer at the haunches.
    b.box((end,-4.23,0),(6.88,13.97,17.74),'stone',0,.74)
    along=-sign
    for k in range(8):
        z0=-8.92+k*2.23
        z1=z0+2.231
        start=end+along*GAP_PITCH/2
        loss=rng.choice([3,4,5,6,7])
        radius=GAP_PITCH*.5-3.7
        for j in range(loss):
            a,c=j*.141,(j+1)*.141
            def p(t,r):return start-along*r*math.cos(t),-4.9+r*math.sin(t)
            r=radius+rng.uniform(.82,1.04)
            pts=[p(a,radius),p(c,radius),p(c,r),p(a,r)]
            extrude(b,pts,z0-.034,z1+.034,'trim',rng.uniform(.52,.88))
            u,v=p(a,r-.14),p(c,r-.14)
            # The spandrel breaks before the ring. Shorten the fill on
            # the last voussoir to expose the cut face of the arch.
            y=2.81 if j<loss-1 else v[1]+rng.uniform(.24,.79)
            extrude(b,[u,v,(v[0],y),(u[0],y)],z0+.02,z1-.02,'stone',.61)
        reach=rng.uniform(1.74,3.52)
        for j in range(4):
            y=2.57+j*.53
            length=max(.41,reach+(.38-j*.28)+rng.uniform(-.57,.27))
            b.box((end+along*length*.48,y+.244,(z0+z1)/2),(length*1.11,.55,2.26),
                  'stone',.018*(1-k%3),rng.uniform(.54,.83))
        for n in range(9):
            span=rng.uniform(.23,1.23)
            u=min(.44,reach-.68) if n<3 else -rng.uniform(.17,5.3)
            y=4.04 if n<3 else 4.76
            fall(b,rng,(end+along*u,y,rng.uniform(z0,z1)),(span,span*.91,span*1.41),shade=.79)
        # Slumped fragments of the core collect on the face and bed.
        for n in range(6):
            dx=rng.uniform(3.1,7.92)
            height=-2.9-max(0,dx-3.6)*rng.uniform(.33,.81)
            fall(b,rng,(end+along*dx,(height-11.7)/2,rng.uniform(z0,z1)),
                 (rng.uniform(1.1,3.62),height+11.7,2.4),slope=.071,shade=.61)


def stumps(b):
    rng=random.Random(327)
    for j,x in enumerate(REMNANTS):
        cap=(-2.17,-4.66,-2.82)[j]
        # The drowned core is continuous to the bed. Each face loses
        # different courses and some noses survive higher than the core.
        for k in range(9):
            z=(k-4)*1.95
            y=cap+.67*math.sin(3*j+k*.7)+rng.uniform(-.6,.59)
            b.box((x,(y-11.11)/2,z),(6.85,y+11.11,1.984),'stone',0,.62)
            for _ in range(5):
                dx=rng.uniform(-3.08,3.08)
                u=rng.uniform(.45,1.78)
                fall(b,rng,(x+dx,min(-1.71,y-.04),z+rng.uniform(-.9,.9)),
                     (u*1.56,u,u*1.2),shade=.72)
            for side in (-1,1):
                for _ in range(2):
                    dx=side*rng.uniform(3.1,5.91)
                    top=min(-2.6,cap+.42-rng.uniform(.02,1.82))
                    fall(b,rng,(x+dx,(top-11.12)*.5,z),(2.46,top+11.12,2.87),slope=.12,shade=.58)
        for side in (-1,1):
            z=side*BRIDGE['halfBody']
            y=min(-1.43,cap+rng.uniform(-.87,.74))
            b.tube((x,-11.1,z),(x,y,z),3.79,3.43,'stone',10,.64)
            for _ in range(8):
                a=rng.uniform(0,math.tau)
                v=rng.uniform(.72,1.85)
                fall(b,rng,(x+2.34*math.cos(a),y-.17,z+2.34*math.sin(a)),
                     (v,v*.8,v*1.44),shade=.67)
