"""Vaults beneath the five paved approaches.

Building widths and roof shapes are inferred. Each frontage is bounded by
the uphill road, the street below it and the two radii at its sides. These
civic and service rooms are excluded from the residential estimate.
"""
from dataclasses import dataclass
from math import ceil, cos, floor, pi, sin, sqrt, tan
from random import Random
from citadel import arched_wall
import circles as c
from masonry import cap, lancet, round_light
from tracery import wheel


@dataclass(frozen=True)
class Bay:
    level:int
    index:int
    angle:float
    radius:float
    half_angle:float
    width:float
    height:float
    depth:float
    style:int


def ramp_bays(i):
    start,stop,_=c.ramp_angles(i)
    length=c.ramp_length(i)
    r=c.ramp_radius(i)+c.RAMP_HALF
    rng=Random(6894+i*397)
    # Short runs share a cornice. A taller, narrow front or an open
    # gallery interrupts each run, at different stations on each road.
    sizes=[rng.uniform(8.34,15.43) for _ in range(ceil(length/11.8))]
    total=sum(sizes)
    rise=c.HEIGHTS[i]-c.HEIGHTS[i-1]
    distance=repeat=0
    style=i
    for j,size in enumerate(sizes):
        lower,upper=distance/total,(distance+size)/total
        distance+=size
        if rise*lower<5.96:continue
        a=start+(stop-start)*(lower+upper)*.5
        half=abs(stop-start)*(upper-lower)*.5
        # The long dimension runs along the tangent. Include the radial
        # offset of its far corners in the available street setback.
        w=2*(r-.36)*tan(half)-.48
        room=sqrt((c.inner_front(i-1)-.104)**2-(w*.5+.21)**2)-r
        if repeat==0:
            style=(style+rng.randint(1,5))%6
            repeat=rng.choice([0,0,1,2]) if style in (0,2,3) else 0
        else:repeat-=1
        depth=(room-.422)*(.99 if style in (1,4) else rng.uniform(.52,.92))
        if j==len(sizes)-1:depth=min(depth,.314)
        high=rise*lower-.397
        yield Bay(i,j,a,r,half,w,high,depth,style)


def ground_hall(b,transform,bay,top):
    """An arch is an opening in front of the shutter, not a dark rectangle."""
    w,d,style=bay.width,bay.depth,bay.style
    count=2 if style in (1,3) and w>9.12 else 1
    span=w/count
    width=min(5.83 if count==1 else 3.96,span*(.7 if count==2 else .57),top-1.27)
    spring=top-width*.5-.74
    for j in range(count):
        x=(j+.5-count*.5)*span
        arched_wall(b,transform,(x,0,d),0,span,top,d+.26,width,spring,'stone',steps=14)
        # The road wall closes the back. Dark oak fits inside the curved head.
        depth=max(.036,d*.17)
        r=width*.5
        head=[(x+r*cos(pi*k/14),spring+r*sin(pi*k/14),depth) for k in range(15)]
        shutter=style not in (2,4)
        b.face([(x-r,0,depth),(x+r,0,depth),*head],'wood' if shutter else 'dark',.69)
        for k in range(-3,4):
            u=k*r*.254
            h=spring+sqrt(r*r-u*u)
            b.box((x+u,h*.5,depth+.024),(.069 if shutter else .11,h,.082),
                  'wood' if shutter else 'metal',shade=.58)
        for h in (.634,spring-.51):
            b.box((x,h,depth+.073),(width,.171,.081),'metal')
        b.arch((x,0,d+.091),width,spring,.321,.362,0,'trim',14)
        for side in (-1,1):
            u=x+side*(r+.163)
            b.box((u,spring*.5,d+.081),(.338,spring,.37),'trim')
            b.box((u,spring-.067,d+.117),(.512,.218,.421),'trim')
        if count==1 and w>8.12:
            for side in (-1,1):
                u=x+side*(span+width)*.25
                b.box((u,top*.465,d+.032),(.369,1.89,.122),'dark')
                b.box((u,top*.465-1.,d+.085),(.64,.162,.33),'trim')
    b.box((0,top,d*.5),(w+.122,.236,d+.55),'trim')


def gallery(b,w,y,z,h,seed):
    """A narrow arcaded balcony cut back from the building line."""
    n=max(3,round((w-1.1)/2.36))
    span=(w-1.1)/n
    y0=y+.2
    b.box((0,y+h*.5,z-.246),(w-.83,h-.18,.061),'dark',shade=.62)
    for j in range(n):
        x=(j+.5-.5*n)*span
        spring=y0+h-.48-span*.5
        b.arch((x,0,z-.018),span-.251,spring,.175,.331,0,'trim',10)
        if (seed+j)%3!=1:
            b.box((x,y+h*.38,z-.184),(span*.67,h*.67,.038),'wood',shade=.55)
    for j in range(n+1):
        u=(j-n*.5)*span
        b.box((u,(y+spring)*.5,z),(.26,spring-y,.442),'trim')
        b.box((u,spring-.139,z),(.45,.312,.557),'trim')
    b.box((0,y+.429,z+.067),(w-.58,.836,.36),'stone')
    for t in (y+.842,y+h-.073):
        b.box((0,t,z+.116),(w-.356,.141,.392),'trim')
    # Infill the spandrels up to the eaves.
    for sign in (-1,1):
        b.box((sign*(w*.5-.23),y+h*.5,z-.046),(.46,h,.39),'stone')
    b.box((0,y+h-.193,z-.016),(w,.358,.317),'stone')


def bank(b,x,y,d,w,h,style,lit):
    if style==0:
        lancet(b,x,y+.61,d+.046,min(w*.57,1.21),h-.986,light=lit)
    elif style==1:
        for side in (-1,1):
            round_light(b,x+side*.594,y+.65,d+.031,.793,h-1.245,lit)
        b.box((x,y+.456,d+.12),(2.57,.203,.41),'trim')
    elif style==2:
        light=min(.46*w,1.367)
        round_light(b,x,y+.728,d+.031,light,h-1.338,lit)
        for sign in (-1,1):
            b.box((x+sign*(light*.5+.46),y+h*.457,d+.082),(.424,h*.509,.111),'wood',shade=.78)
    elif style==3:
        for sign in (-1,1):
            lancet(b,x+sign*.615,y+.588,d+.038,.723,h-1.071,light=lit)
        b.box((x,y+.494,d+.112),(2.48,.182,.43),'trim')
    else:
        b.box((x,y+h*.5,d+.021),(.448,h*.512,.109),'dark')
        b.box((x,y+h*.24,d+.071),(.871,.192,.327),'trim')



def facade(b,transform,bay):
    """A storey cadence belongs to one range, rather than to a whole circle."""
    w,d,h,s=bay.width,bay.depth,bay.height,bay.style
    top=min(h-.34,(6.05,5.31,6.76,5.92,7.92,6.27)[s])
    lean=(min(1.98,.83+d*.427) if d>.58 and s in (0,1,3) and h>top+6.2 else .0)
    eaves=h-lean
    # Leave short runs of undecorated retaining wall visible between houses.
    if h>14 and s==5:eaves=top+max(1,floor((h-top)*.143))*4.23
    ground_hall(b,transform,bay,top)
    clear=eaves-top
    floors=floor(clear/(3.68,4.04,3.82,3.55,5.12,4.13)[s])
    balcony=s in (1,3) and floors>0 and d>.425
    spacing=min(5.3,clear/max(1,floors))
    body_top=eaves-spacing if balcony else eaves
    if body_top>top+.012:
        b.box((0,(top+body_top)*.5,(d-.319)*.5),(w,body_top-top,d+.319),'stone')
    for level in range(floors):
        y=top+level*spacing
        if level==floors-1 and balcony:
            gallery(b,w,eaves-spacing,d,spacing,bay.index)
            break
        if s==4 and level==floors-1:
            wheel(b,0,y+spacing*.5,d,min(1.55,.34*spacing))
            for sign in (-1,1):
                bank(b,sign*w*.325,y,d,1.,spacing,4,False)
            continue
        pitch=(2.27,3.43,2.88,3.231,3.18,2.58)[s]
        count=max(2,int((w-.93)/pitch))
        interval=(w-.98)/count
        for k in range(count):
            x=(k+.5-count*.5)*interval
            lit=(5*bay.level+bay.index*7+level*5+3*k)%19==0
            bank(b,x,y,d,interval,spacing,s if s!=5 else 0,lit)
        if (s in (0,2,3) and level%2==1) or level==floors-1:
            b.box((0,y+spacing-.16,d+.054),(w+.022,.184,.437),'trim',shade=.82)
    for side in (-1,1):
        x=side*(w*.5-.297)
        width=.586 if s!=4 else .747
        b.box((x,eaves*.5,d+.016),(width,eaves,.397),'stone',shade=.87)
        for y in (.173,top,eaves-.21):
            b.box((x,y,d+.071),(width+.156,.29,.498),'trim')
        if s in (0,5):
            b.box((x,eaves*.5,d+.175),(.176,eaves,.147),'trim')
    b.box((0,eaves-.045,d*.5),(w+.21,.213,d+.72),'trim')
    if lean:
        cap(b,w-.32,d,eaves+.054,lean-.196,'roof_warm' if bay.index%9==3 else 'roof')
    return eaves


def build(vis,solid,transform):
    for i in range(1,6):
        base=c.HEIGHTS[i-1]
        for bay in ramp_bays(i):
            detail=type(vis)()
            height=facade(detail,transform,bay)
            yaw=pi*.5-bay.angle
            centre=c.radial(bay.radius,bay.angle,base)
            vis.append(detail,centre,yaw,shade=(.94,.88,.81,.99,.91,.84)[bay.style])
            # The back plane is shared with the structural ramp. Do not
            # block the paved street at its toe or any point on the climb.
            depth=bay.depth+.19
            solid.box(c.radial(bay.radius+depth*.5,bay.angle,base+height*.5),
                      (bay.width,height,depth),'stone',yaw)


def stair_plots():
    """No part of the inhabited frontage crosses either flight of steps."""
    from masonry import stair_bays
    for i,j,r,a,y,limit in stair_bays():
        rng=Random(12301+173*i+19*j)
        # A public hall on the landing usually projects furthest. Some
        # flights have only a low range on one side of the postern.
        space=c.inner_front(i-1)-r-.72
        d=space*(rng.uniform(.73,.99) if not j or abs(j)==3 else rng.uniform(.22,.81))
        w=6.30 if not j else rng.uniform(5.77,6.212)
        h=limit-rng.uniform(.085,min(3.85,limit-6.))
        style=(i*3+abs(j)+rng.randrange(4))%6
        if j==0:style=(3,4,0,1,2)[i-1]
        elif (j>0)==(i%2==0) and abs(j)<4:
            h=max(7.13,h-rng.uniform(1.53,6.7))
        yield Bay(i,j,a,r,3.42/c.stair_radius(i-1),w,h,d,style)


def stairs(vis,solid,transform):
    plots={(p.level,p.index):p for p in stair_plots()}
    for (i,j),bay in plots.items():
        y=c.HEIGHTS[i-1]
        body=type(vis)()
        eaves=facade(body,transform,bay)
        d=bay.depth
        yaw=pi*.5-bay.angle
        # Side lights appear only beyond the adjoining range. The front
        # and side lintels need a full stone pier where they meet.
        for side in (-1,1):
            next_bay=plots.get((i,j-side))
            start=(next_bay.depth if next_bay else 0)+.59
            usable=d-start-.57
            if usable<1.31:continue
            flank=type(vis)()
            for k in range(floor((eaves-2.19)/4.27)):
                level=k*4.27+2.93
                round_light(flank,0,level,.032,min(1.21,usable-.41),2.31)
                if k%2==0:
                    flank.box((0,level+1.31,.097),(.08,2.44,.121),'metal')
            body.append(flank,(side*bay.width*.5,0,start+usable*.5),side*pi/2)
        if j==0 and bay.style in (2,4):
            # A short crenellated roof under the landing. Place the parapet
            # beyond the stairs, leaving the postern and landing open.
            body.box((0,eaves+.33,d-.058),(bay.width+.095,.673,.369),'stone')
            for x in (-2.64,-1.32,0,1.32,2.64):
                body.box((x,eaves+.841,d-.061),(.636,.571,.463),'stone')
                body.box((x,eaves+1.146,d-.061),(.721,.108,.584),'trim')
        vis.append(body,c.radial(bay.radius,bay.angle,y),yaw,shade=.824+.03*((i+2*j)%6))
        height=eaves if bay.style in (2,4,5) else bay.height
        solid.box(c.radial(bay.radius+d*.5,bay.angle,y+height*.5),
                  (bay.width,height,d+.28),'stone',yaw)
