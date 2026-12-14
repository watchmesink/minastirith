"""Houses and narrow ways behind the Court of the Fountain (ROTK V.1).

The sketch described in HoME IX fixes the major buildings. The blocks
between them, their roofs and the side streets are a reconstruction.
Street coordinates follow the actual gaps between the exported houses.
"""
from city_plan import place

from math import pi
from citadel import arched_wall
from street import lantern
import upper_details
from tracery import wheel

# A walk from the hall across the court to the foot of the guest stair.
LANE = ((12.3,0.),(17.,0.),(17.,-17.),(12.25,-22.),(6.38,-26.12),
        (6.38,-43.8),(5.68,-45.05),(4.14,-47.1),(4.,-48.92),
        (1.,-50.66),(-.16,-52.28),
        (-6.68,-52.28),(-6.68,-58.61))

# Plan in metres. Keep the western house, dining rooms, wall towers
# and their independent accesses clear even at the projecting cornices.
# x, z, frontage, depth, number of storeys, direction, roof treatment
LODGINGS = (
    (17.61,-36.11,15.7,14.06,5,-pi/2,0),
    (14.92,-51.24,18.83,8.27,4,pi,1),
    (37.31,-33.27,14.23,13.34,4,0,2),
    (-48.51,-27.69,18.08,10.57,4,0,1),
    (-39.66,-56.13,12.54,8.14,3,0,2),
    (39.6,34.51,15.69,13.81,4,-pi/2,1),
    (-42.32,51.11,12.86,12.12,3,-pi/2,2),
)


def lodging(kit,w,d,levels,style,bays=None,site=None):
    """Deep-set lights with moulded heads, bracketed eaves and small roof vents."""
    b=kit.Batch()
    bays=bays or max(3,round(w/6.2)*2-1)
    h=5.16+(levels-1)*4.18
    rise=upper_details.RISE.get(site,3.98 if style!=2 else 2.81)
    oriel=upper_details.ORIEL.get(site)
    for x,z,width,n,turn in [(0,d/2,w,bays,0),(0,-d/2,w,bays,pi)]+[
            (s*w/2,0,d,max(2,round(d/3.3)),s*pi/2) for s in (-1,1)]:
        lights=[]
        for row in range(levels):
            y=(1.22 if row==0 else 6.14+(row-1)*4.18)
            dy=2.85 if row==0 else 2.31 if row==levels-1 else 2.58
            for j in range(n):
                dx=((j+.5)/n-.5)*width
                if row==0 and dx==0 and turn==0:
                    lights.append((-1.23,1.23,.528,4.28,'oak'))
                    continue
                if (style==0 or site in upper_details.GALLERY) and row==1 and turn==0 and dx==0:
                    lights.append((-.78,.78,5.433,8.733,'oak'))
                    continue
                if oriel and turn==oriel[0]*pi/2 and oriel[1]<=row<oriel[1]+oriel[2] and abs(dx)<.61*width/n:
                    # The bay contains its own set of lights.
                    lights.append((dx-.744,dx+.744,y-.855,y+dy,'air'))
                    continue
                paired=(row==1 or row==levels-1) and width/n>2.93
                for s in ((-1,1) if paired else (0,)):
                    u=dx+.47*s
                    size=.34 if paired else .569
                    lights.append((u-size,u+size,y,y+dy,'dark'))
        kit.facade(b,width,h,(x,0,z),turn,lights,arched=True)
    for j in range(2):
        b.box((0,.319+.139*j,d/2+.234-.123*j),(3.46-j*.38,.138,.86-.257*j),'paving')
    for side in (-1,1):
        b.box((side*1.34,1.525,d/2+.041),(.24,3.05,.464),'trim')
        b.box((side*1.36,.235,d/2+.042),(.44,.47,.61),'stone')
        for t in (-1,1):
            b.box((side*(w/2-.22),h/2,t*(d/2-.24)),(.71,h,.761),'stone')
            b.box((side*(w/2-.22),.54,t*(d/2-.24)),(.922,1.08,.963),'trim')
        b.box((side*w/2,.282,0),(.35,.546,d+.28),'stone',shade=.83)
        b.box((side*(w/4+.612),.282,d/2),(w/2-1.23,.546,.41),'stone',shade=.83)
        # Stacks extend through the roof, with two hollow flues per cap.
        x=side*(w/3)
        stack=h+rise+(.6 if style!=2 else .9)-.17*side
        b.box((x,(h+stack-1.)*.5,-1.),(.91,stack-h+1.,1.42),'stone')
        for y,depth in ((stack-.42,.114),(stack-.127,.254)):
            b.box((x,y,-1.),(1.22,depth,1.66),'trim')
        for z in (-1.368,-.632):
            b.tube((x,stack,z),(x,stack+.041,z),.181,.183,'dark',12)
            for i in (-1,1):
                b.box((x+i*.203,stack+.185,z),(.098,.37,.504),'trim')
                b.box((x,stack+.185,z+i*.203),(.309,.37,.098),'trim')
    for i in range(1,levels):
        b.box((0,i*4.18+.737,0),(w+.379,.275,d+.396),'trim')
    for y,delta in ((h-.437,.48),(h-.103,.79)):
        b.box((0,y,0),(w+delta,.248,d+delta),'trim')
    for s in (-1,1):
        for i in range(round(w)):
            x=-w/2+(i+.5)*w/round(w)
            b.box((x,h-.738,s*(d/2+.058)),(.31,.418,.403),'trim')
    g=kit.Batch()
    kit.roof(g,d,w,h,rise,style!=1,'roof_warm' if style==2 else 'roof')
    if style==1:
        for side in (-1,1):
            z=side*(w/2+.438)
            wheel(g,0,h+rise*.349,z,min(1.23,.242*rise),side)
            for direction in (-1,1):
                g.tube((direction*(d/2+.416),h+.05,z),(0,h+rise+.058,z),
                       .145,.14,'trim',6)
                for y in (.64,1.986,3.006):
                    x=direction*(d/2+.416)*(1-y/rise)
                    g.box((x,h+y,z),(.37,.34,.32),'trim')
    b.append(g,yaw=pi/2)
    upper_details.detail(b,kit,site,w,d,h,style)
    if style==0:
        # A low loggia and a carved stone balcony over the central entrance.
        b.box((0,5.28,d/2+.561),(6.16,.31,1.27),'stone')
        for s in (-1,1):
            for x in (1.93,2.723):
                b.box((s*x,4.82,d/2+.38),(.366,.68,.878),'trim')
            b.box((s*2.855,5.91,d/2+.54),(.206,.983,1.27),'trim')
        for k in range(-5,6):
            b.tube((k*.534,5.39,d/2+1.046),(k*.534,6.32,d/2+1.046),.092,.067,'trim',8)
        b.box((0,6.356,d/2+1.041),(6.14,.188,.309),'trim')
    b.tube((1.94,3.78,d/2),(1.94,3.78,d/2+.813),.037,.037,'metal',6)
    lantern(b,1.941,3.38,d/2+.727,.207)
    for i,mat in enumerate(b.m):
        if mat=='stone':b.colors[i]=(*b.colors[i][:3],(.38,.65,.22)[style])
    return b


def upper_houses(b,kit,h):
    for site,(x,z,w,d,levels,yaw,style) in zip(upper_details.SITES,LODGINGS,strict=True):
        place(b,'lodging',lodging(kit,w,d,levels,style,site=site),(x,h,z),yaw,shade=(1.01,.955,.889)[style])


def portico(kit,count,span,depth,high):
    """An open walk in cut stone. The last bay on either side of the
    transverse walk receives a return, leaving the rear door accessible.
    """
    b=kit.Batch()
    length=count*span
    spring=4.874 if high else 4.235
    size=span-1.093
    top=spring+size*.5+.853
    for side in (-1,1):
        z=side*depth*.5
        # The long wing abuts its house. Let the house carry that edge
        # of the roof clear of the door and the lower window sills.
        if high and side>0:continue
        for i in range(count):
            x=(i-(count-1)*.5)*span
            arched_wall(b,kit.transform,(x,0,z+.327),0,span,top,
                        .654,size,spring,'stone',0,16,'trim')
            for f in (-1,1):
                b.arch((x,spring,z+f*.353),size,0,.247,.157,0,'trim',16)
                b.arch((x,spring,z+f*.395),size+.52,0,.107,.238,0,'stone',16)
                b.box((x,spring+size*.5+.201,z+f*.438),(.338,.517,.205),'trim')
            # Continuous lead drip course and carved modillions.
            for k in range(5):
                u=x+(k-2)*span/5
                b.box((u,top-.209,z+side*.353),(.3,.394,.373),'trim')
        for i in range(count+1):
            x=(i-count*.5)*span
            z0=z+side*.411
            for y,dx,dy,dz in [(.474,1.286,.42,1.166),(.776,1.236,.197,1.078),
                               (spring-.33,1.234,.229,1.133),(spring-.136,1.386,.163,1.226)]:
                b.box((x,y,z),(dx,dy,dz),'trim')
            for dx in (-.21,.21):
                b.tube((x+dx,.864,z0),(x+dx,spring-.385,z0),.201,.149,'trim',9)
                b.tube((x+dx,.806,z0),(x+dx,.983,z0),.243,.215,'stone',10)
                b.tube((x+dx,spring-.661,z0),(x+dx,spring-.341,z0),.155,.243,'stone',10)
            if i in (0,count):
                # Complete the half-pier at the end wall.
                b.box((x,top*.5,z),(.99,top,.66),'stone')
        b.box((0,top+.074,z),(length+.91,.213,1.296),'trim')
    # A leaded hip on the long range, hipped slate on the returns.
    b.box((0,top+.204,0),(length+.699,.262,depth+.89),'wood',shade=.714)
    g=kit.Batch()
    kit.roof(g,depth+1.194,length+.688,top+.30,2.59 if high else 2.011,True,'roof')
    b.append(g,yaw=pi/2)
    for i in range(count):
        x=(i-(count-1)*.5)*span
        b.box((x,top-.166,0),(.323,.411,depth+.46),'wood',shade=.833)
        if i%2==0:
            b.tube((x,top-.311,0),(x,top-1.019,0),.032,.032,'metal',7)
            lantern(b,x,top-1.342,0,.211)
    return b


def cloister(kit):
    """Three covered walks on the south side, open towards the hall."""
    b=kit.Batch()
    place(b,'cloister',lodging(kit,47.9,11.55,3,0,11),(0,0,62.58),pi)
    place(b,'cloister',portico(kit,9,5.52,5.954,True),(0,0,53.05))
    for side in (-1,1):
        x=side*22.08
        place(b,'cloister',portico(kit,4,5.89,5.389,False),(x,0,37.923),pi/2)
        # The visible end of each walk has a through arch too.
        arched_wall(b,kit.transform,(x,0,25.814),pi,6.192,7.45,.62,4.322,4.292,'stone',0,18,'trim')
        b.arch((x,4.292,25.791),4.322,0,.316,.365,pi,'trim',18)
        b.arch((x,4.292,25.704),4.984,0,.083,.31,pi,'trim',18)
        for dx in (-2.566,2.566):
            for y,w,dy in [(4.197,1.248,.274),(.636,1.135,.658)]:
                b.box((x+dx,y,25.889),(w,dy,.731),'trim')
        b.box((x,7.489,26.04),(6.37,.276,.89),'trim')
        # Shallow bands of dark stone along the wall under the shelter.
        for dx in (-1.82,1.82):
            b.box((x+dx,.251,38.126),(.193,.031,23.969),'stone',shade=.496)
    return b
