"""The working edges of Pelennor fields, Book V.1.

Orchards and nearby fields have actual banks, thorn and short lengths of
dry stone. Their extents and construction are inferred. Every run uses the
same curved plot frame as the crops and the same ground as the tree roots.
"""
import math
import random
from dataclasses import dataclass

import fields


@dataclass(frozen=True)
class Thorn:
    x: float
    y: float
    z: float
    yaw: float
    width: float
    height: float
    kind: int


def yard_centres():
    """X, Z, bearing and half sizes of the planted orchards."""
    for x,z,a in fields.PLAN['orchards']:
        yield x,z,a,49.24,43.19
    for x,z in fields.ORCHARDS:
        yield x+6,z,-.073,70.31,63.64


def margins(rng):
    for n,(x,z,a,w,d) in enumerate(yard_centres()):
        # Outer turns follow the limits of the fruit rows. Each orchard
        # leaves a lane open across at least one side to bring out fruit.
        c,s=math.cos(a),math.sin(a)
        for side in range(4):
            if side==(3*n+2)%4:continue
            sign=-1 if side<2 else 1
            run=w if side%2==0 else d
            stop=math.ceil(run*2/2.31)
            lane=rng.uniform(-.61,.61)
            stone=(side+n)%3==0
            points=[]
            for j in range(stop+1):
                unit=2*j/stop-1
                if abs(unit-lane)*run<2.66:
                    if points:yield points,stone
                    points=[]
                    continue
                offset=.318*math.sin(n+j/7.4)
                u,v=(run*unit,sign*d+offset) if side%2==0 else (sign*w+offset,unit*run)
                points.append((x+c*u-s*v,z+s*u+c*v))
            if points:yield points,stone
    # Windbreaks and patches of scrub leave most medium-distance strips
    # open. Omit the corner where animals or a cart may turn into the field.
    for row in range(-19,17):
        for col in range(-7,16):
            centre=fields.plot_point(row,col+.5,.5)
            x,z=centre
            if not -115<x<2520 or abs(z)>2260:continue
            distance=math.hypot(x,z)
            if rng.random()>(.81 if distance<1470 else .53):continue
            long=rng.random()<.55
            start,stop=rng.uniform(.035,.38),rng.uniform(.56,.96)
            span=fields.width(row) if long else fields.PLAN['depth']
            count=math.ceil((stop-start)*span/2.57)
            points=[]
            for j in range(count+1):
                t=start+(stop-start)*j/count
                points.append(fields.plot_point(row,col+t if long else col,0 if long else t))
            yield points,distance<1640 and rng.random()<.21


def boundaries(surface,clear):
    """An interrupted field edge, with breaks for paths, rills and gates."""
    rng=random.Random(33358)
    hedges=[]
    walls=[]
    for points,stone in margins(random.Random(3547)):
        if len(points)<4:continue
        age=rng.uniform(.73,1.54)
        tone=rng.random()
        length=0
        def finish():
            if len(run)>2:walls.append(tuple(run))
        run=[]
        for i,(x,z) in enumerate(points):
            if not clear(x,z,stone):
                finish()
                run=[]
                continue
            level=surface(x,z)
            if level>35 or level< -2.5:
                finish()
                run=[]
                continue
            a,c=points[max(0,i-1)],points[min(len(points)-1,i+1)]
            heading=math.atan2(a[1]-c[1],c[0]-a[0])
            if stone:
                if run and abs(run[-1][1]-level)>.72:
                    finish()
                    run=[]
                run.append((x,level,z))
            # Hedges alternate between bare stretches, low thorns and
            # untrimmed branches. Leave the cap of a wall exposed.
            length+=1
            bulk=.764+.264*math.sin(length*.23+tone*7.12)+.146*math.cos(length*.72)
            if rng.random()>(.32 if stone else .92)*min(1.,bulk+.28):continue
            drift=(1.17 if stone else .61)*rng.choice((-1,1))*rng.uniform(.62,1.24)
            u=x+math.sin(heading)*drift
            v=z+math.cos(heading)*drift
            if not clear(u,v,False):continue
            width=rng.uniform(.89,1.64)
            height=age*bulk*rng.uniform(.78,1.24)
            hedges.append(Thorn(u,surface(u,v)-.047,v,heading+rng.uniform(-.38,.38),
                                width,height,rng.randrange(3)))
        finish()
    return walls,hedges


def stone_wall(b,points,rng):
    """Battered walls. Individual copings sit on the sloping bed course."""
    def plane(j):
        x,y,z=points[j]
        a,c=points[max(0,j-1)],points[min(len(points)-1,j+1)]
        dx,dz=c[0]-a[0],c[2]-a[2]
        distance=math.hypot(dx,dz)
        return x,y,z,-dz/distance,dx/distance
    def block(start,end,lo,hi,w0,w1,shade):
        def ring(x,y,z,d,e):
            return [(x+d*r,y+h,z+e*r) for r,h in ((-w0,lo),(w0,lo),(w1,hi),(-w1,hi))]
        first,last=ring(*start),ring(*end)
        b.face(first,'stone',shade)
        b.face(last[::-1],'stone',shade)
        for j in range(4):
            b.quad(first[j-1],last[j-1],last[j],first[j],'stone',shade)
    height=rng.uniform(.87,1.39)
    for j in range(len(points)-1):
        a,c=plane(j),plane(j+1)
        block(a,c,-.39,height,.52,.35,rng.uniform(.48,.69))
        for k in range(3):
            if rng.random()<.088:continue
            def station(t):
                return tuple(u+(v-u)*t for u,v in zip(a,c))
            width=rng.uniform(.36,.435)
            block(station((k+.009)/3),station((k+.983)/3),height-.02,
                  height+rng.uniform(.124,.235),width,width-.047,rng.uniform(.63,.86))


def crown(b,kind):
    """Folded branches emerging from the bank, without a flat top."""
    rnd=random.Random(413+kind)
    for j in range(13):
        a=2.399*j+kind
        stem=.71*rnd.random()
        x,z=math.cos(a),math.sin(a)
        height=.63+1.67*(1-.87*stem)*rnd.uniform(.47,1.)
        reach=.7+stem
        width=rnd.uniform(.71,1.46)
        angle=a+rnd.uniform(-.87,.87)
        dx,dz=-math.sin(angle)*width,math.cos(angle)*width*.77
        tint=.61+rnd.random()*.39
        for level in range(2):
            def point(t,k):
                u=stem*.53+reach*t*t*.71
                return x*u+k*dx*(.31+.57*t),-.16+height*t,z*u*.63+k*dz*(.31+.57*t)
            low,up=level*.5,(level+1)*.5
            v=.5 if j%3 else 0
            uv=[(.004,v+.004+.492*low),(.496,v+.004+.492*low),
                (.496,v+.004+.492*up),(.004,v+.004+.492*up)]
            tone=tint*(.97 if level else .57)
            b.face([point(low,-1),point(low,1),point(up,1),point(up,-1)],
                   'canopy',(tone*.73,tone*.94,tone*.568,1),uv)
