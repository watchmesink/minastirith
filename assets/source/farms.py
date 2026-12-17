"""Small working courtyards of the townlands (The Return of the King V.1).

The uses of the buildings are given. Their plans, colours, timber joinery,
ventilated drying floor and form of the roofs are reconstruction.
"""
import math
import random

PI=math.pi


def gable(b,width,depth,eave,rise,mat):
    w=width*.5+.46
    d=depth*.5+.44
    for side in (-1,1):
        face=[(-w,eave,side*d),(w,eave,side*d),(w,eave+rise,0),(-w,eave+rise,0)]
        roof=face if side>0 else face[::-1]
        b.face(roof,mat)
        b.face([(x,y-.093,z) for x,y,z in roof[::-1]],'wood',.61)
        b.box((0,eave-.058,side*d),(2*w,.162,.13),'wood')
        wall=[(side*(w-.47),eave-.12,d-.445),(side*(w-.47),eave-.12,-d+.445),
              (side*(w-.47),eave+rise,0)]
        b.face(wall if side>0 else wall[::-1],'wood',.78)
        for end in (-1,1):
            b.tube((end*w,eave,side*d),(end*w,eave+rise,0),.11,.104,'wood',5)
        # Tie beams and a braced king post under the end rafters.
        x=side*(w-.39)
        b.box((x,eave,0),(.22,.21,d*2-.63),'wood',shade=.58)
        b.box((x,eave+rise*.5,0),(.21,rise,.244),'wood',shade=.62)
        for end in (-1,1):
            b.tube((x,eave,.1*end),(x,eave+rise*.51,.47*d*end),.124,.1,'wood',5,.56)
            b.box((x,eave-.73,end*(d-.65)),(.185,1.66,.213),'wood',shade=.61)
    b.tube((-w-.18,eave+rise,0),(w+.18,eave+rise,0),.129,.132,'trim',6,.77)


def lodging(kit,style):
    b=kit()
    floors=1+int(style in (0,2,3))
    h=3.29+(floors-1)*3.14
    w=12.14 if style%2 else 10.7
    d=7.28
    b.box((0,.21,0),(w+.34,.79,d+.36),'stone',shade=.75)
    b.box((0,h*.5,0),(w,h,d),'stone',shade=.75+.057*style)
    for s in (-1,1):
        z=s*(d*.5+.03)
        b.box((0,1.32,z),(1.48,2.66,.14),'wood')
        b.box((0,2.686,z),(1.92,.24,.38),'trim')
        for side in (-1,1):
            b.box((side*.8,1.35,z),(.14,2.66,.23),'trim')
            b.box((side*.21,1.24,z+.134*s),(.09,.22,.095),'metal')
        for k in range(floors):
            base=1.02+3.14*k
            for x in ([-w*.302,0,w*.302] if k else [-w*.302,w*.302]):
                win=kit()
                win.glazing([(-.58,0,.03),(.58,0,.03),(.58,1.52,.03),(-.58,1.52,.03)],k==style%2)
                win.box((0,1.54,.072),(1.55,.16,.234),'wood')
                win.box((0,-.068,.14),(1.55,.15,.34),'trim')
                win.box((0,.725,.09),(.083,1.42,.086),'wood')
                for sign in (-1,1):
                    win.box((sign*.868,.76,.087),(.52,1.521,.095),'wood',shade=.71)
                    for yy in (.241,1.21):
                        win.box((sign*.868,yy,.146),(.523,.068,.059),'metal')
                b.append(win,(x,base,z),0 if s==1 else PI)
        if floors==2:b.box((0,3.26,z),(w+.21,.22,.22),'wood')
        for x in (-w*.5,.5*w):
            b.box((x,h*.5,z),(.33,h,.31),'trim',shade=.85)
    gable(b,w,d,h,2.32+.221*style,'roof' if style%2 else 'roof_warm')
    stack=3.13+.22*style
    b.box((w*.31,h+stack*.5,-1.03),(.84,stack,.83),'stone')
    b.box((w*.31,h+stack,-1.03),(1.04,.31,1.04),'trim')
    for side in (-1,1):
        x=w*.31+side*.23
        b.tube((x,h+stack,-1.03),(x,h+stack+.57,-1.03),.163,.14,'roof_warm',8)
    for x in (-2.39,2.39):
        b.box((x,1.38,d*.5+1.74),(.162,2.76,.193),'wood')
        b.tube((x,2.08,d*.5+1.74),(x,2.88,d*.5+.881),.07,.09,'wood',5)
    b.face([(-2.74,2.76,d*.5+2.03),(2.74,2.76,d*.5+2.03),
            (2.74,3.27,d*.5-.064),(-2.74,3.27,d*.5-.064)],'roof')
    return b,h+1.56


def byre(kit):
    b=kit()
    b.box((0,1.37,-2.47),(10.42,2.78,.38),'stone',shade=.66)
    for sign in (-1,1):b.box((sign*4.99,1.4,.13),(.34,2.78,5.24),'stone')
    for i in range(5):
        x=(i-2)*2.42
        b.box((x,1.41,2.37),(.233,2.82,.25),'wood')
        b.box((x,.61,-.28),(.142,1.26,4.44),'wood')
        if i<4:
            b.box((x+1.21,.75,2.31),(2.27,.86,.154),'wood',shade=.82)
            b.box((x+1.21,1.2,2.31),(2.3,.09,.23),'wood')
            b.tube((x,1.86,2.37),(x+.88,2.78,2.37),.073,.096,'wood',5)
        b.box((x,2.85,0),(.27,.22,5.67),'wood')
    b.box((0,2.9,0),(10.48,.25,5.48),'wood')
    gable(b,10.39,5.48,3.06,1.74,'roof_warm')
    return b


def garner(kit):
    b=kit()
    # A raised grain floor rests on capped stones and lateral beams.
    for z in (-2.27,2.27):
        for x in (-3.6,0,3.6):
            b.tube((x,0,z),(x,.99,z),.36,.264,'stone',8)
            b.tube((x,.99,z),(x,1.05,z),.63,.596,'trim',8)
        b.box((0,1.14,z),(8.98,.17,.34),'wood')
    b.box((0,2.92,0),(8.57,3.51,5.3),'wood',shade=.88)
    for s in (-1,1):
        for x in (-4.16,-1.04,1.04,4.16):
            b.box((x,2.86,s*2.69),(.148,3.32,.178),'wood',shade=.52)
        for x in (-2.7,2.7):
            b.box((x,3.58,s*2.68),(.88,.92,.11),'dark')
            for k in range(3):b.box((x,3.28+.259*k,s*2.77),(.98,.106,.165),'wood')
        b.box((0,2.51,s*2.69),(1.85,2.6,.106),'wood',shade=.53)
        b.tube((s*1.04,3.97,2.82),(s*4.12,1.49,2.82),.096,.086,'wood',5)
    for side in (-1,1):
        x=side*4.29
        b.box((x,1.29,0),(.23,.19,5.59),'wood',shade=.61)
        for z in (-2.51,0.,2.51):
            b.box((x,2.94,z),(.16,3.49,.19),'wood',shade=.59)
        for s in (-1,1):
            b.tube((x,1.44,s*2.42),(x,3.83,.09*s),.114,.121,'wood',6,.54)
        b.box((x,3.98,0),(.21,.21,5.57),'wood',shade=.65)
    for k in range(6):
        b.box((0,.106*(k+1),4.61-k*.34),(2.38,.212*(k+1),.37),'stone')
    gable(b,8.77,5.56,4.71,1.924,'roof')
    return b


def kiln(b,x,z,h):
    # Masonry kiln, louvred drum and a pitched cap over the drying floor.
    for lo,hi,w,d,material in ((-.14,.53,2.91,2.84,'stone'),(.52,h,2.68,2.32,'stone'),
            (h-.14,h+.11,2.55,2.56,'trim'),(h+.13,h+.81,2.24,2.23,'dark'),
            (h+.82,h+4.2,2.7,.59,'roof_warm'),(h+4.16,h+4.9,.58,.58,'wood'),
            (h+4.88,h+5.51,.88,.02,'roof')):
        b.tube((x,lo,z),(x,hi,z),w,d,material,18)
    for k in range(12):
        a=k*math.tau/12
        b.box((x+math.sin(a)*2.32,h+.44,z+2.32*math.cos(a)),(.23,.84,.24),'wood',a)
    for k in range(3):
        b.tube((x,h+.17+k*.213,z),(x,h+.24+k*.213,z),2.37,2.38,'wood',18)
    inward=1 if x<0 else -1
    b.box((x+2.64*inward,1.27,z),(.18,2.53,1.54),'wood')
    b.arch((x+2.62*inward,0,z),1.43,2.21,.26,.31,PI*.5,steps=8)


def farmstead(Batch,style):
    b,solid=Batch(),Batch()
    rng=random.Random(171+style)
    for part in (b,solid):
        part.box((0,-.69,0),(28.16,1.41,26.28),'paving',shade=.71)
    house,h=lodging(Batch,style)
    b.append(house,(0,.024,-8.63))
    solid.box((0,h*.5,-8.63),(12.,h,7.51),'stone')
    side=1 if style%2==0 else -1
    b.append(byre(Batch),(-10.2*side,.024,5.11),PI*.5*side)
    solid.box((-10.2*side,1.97,5.11),(5.51,3.95,10.54),'stone')
    b.append(garner(Batch),(10.16*side,.024,-3.97),-PI*.5*side)
    solid.box((10.16*side,2.82,-3.97),(5.52,5.75,8.76),'wood')
    eh=4.92+style*.53
    kiln(b,-10.21*side,-6.33,eh)
    solid.tube((-10.21*side,0,-6.33),(-10.21*side,eh+2.45,-6.33),2.71,2.37,'stone',12)
    # The open end of the fold faces the court.
    for k in range(7):
        x=side*(-.51+2*k)
        b.box((x,.718,11.32),(.2,1.46,.212),'wood')
        if k<6:
            for low in (.48,1.06):b.box((x+side,low,11.32),(2.03,.155,.125),'wood')
    for k in range(5):
        z=3.32+2*k
        for x in (-.51*side,11.49*side):
            b.box((x,.73,z),(.216,1.46,.213),'wood')
            if k<4:
                for low in (.48,1.06):b.box((x,low,z+1),(.134,.154,2.025),'wood')
        if k<4:
            for low in (.48,1.06):b.box((side*(4.54+2*k),low,3.32),(2.05,.14,.117),'wood')
    b.box((5.49*side,.084,7.34),(11.84,.16,7.74),'garden',shade=.71)
    # A small drinking trough inside the fold, against the far rail.
    for x in (9.78,10.54):b.box((side*x,.46,7.25),(.085,.55,2.52),'wood')
    for z in (6.04,8.46):b.box((side*10.16,.46,z),(.685,.548,.112),'wood')
    b.box((side*10.16,.487,7.25),(.69,.09,2.35),'dark',shade=.52)
    for i in range(9):
        x,z=-5.91*side+rng.uniform(-.45,.45),4.11+.65*i
        r=rng.uniform(.27,.39)
        b.tube((x,.01,z),(x,r*2.4,z),r,r*.96,'wood',9)
        for y in (r*.35,r*2.1):b.tube((x,y,z),(x,y+.074,z),r+.02,r+.02,'metal',9)
    return b,solid
