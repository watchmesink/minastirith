"""The city entrance on the road from Osgiliath.

ROTK V.1, V.4. The arch opens east between towers. Iron leaves roll clear
of the road on steel posts. Dimensions, carvings and the paired lights are
reconstructed. Local +Z faces the fields and +X points north.
"""
from math import pi, cos, sin, sqrt
from citadel import arched_wall
from tracery import round_light

SPRING=9.5
RADIUS=7.5


def star(b,x,y,z,r,material='gold'):
    """Eight facets around a raised centre. The four long rays catch the sun."""
    def tip(i):
        d=r*(.36 if i%2 else .71 if i%4 else 1.)
        return (x+d*cos(i*pi/8),y+d*sin(i*pi/8),z)
    for i in range(16):
        b.face([tip(i),tip(i+1),(x,y,z+r*.34)],material,.84 if i%2 else 1.)


def ashlar(b,x,y0,y1,w,w1,back,d,d1,mat='wall_dark',shade=1.):
    """A single dressed block with a batter on three faces."""
    def course(y,width,front):
        return [(x+sign*width*.5,y,face) for face,sign in
                [(back,-1),(back,1),(front,1),(front,-1)]]
    p,q=course(y0,w,d),course(y1,w1,d1)
    b.face(p,mat,shade)
    b.face(q[::-1],mat,shade)
    for j in range(4):
        b.quad(p[j-1],q[j-1],q[j],p[j],mat,shade)


def shaft(b,x,z,base,top,r,mat='trim'):
    for y,y1,a,c in [(base,base+.15,1.56,1.56),(base+.15,base+.33,1.43,1.2),
                     (base+.33,base+.43,1.22,1.22),(base+.43,top-.52,1.,.925),
                     (top-.52,top-.46,1.16,1.16),(top-.46,top-.16,1.,1.48),
                     (top-.16,top,1.58,1.58)]:
        b.tube((x,y,z),(x,y1,z),a*r,c*r,mat,12)


def lantern(b,x):
    """A deep two-light arch in each gate tower, with an oculus above."""
    for r,thick,z,d,mat in [(2.12,.24,7.88,.45,'stone'),(2.36,.32,8.06,.49,'trim'),
                            (2.68,.08,8.19,.39,'stone'),(2.76,.08,8.27,.4,'trim')]:
        b.arch((x,16.09,z),2*r,0,thick,d,0,mat,24)
    b.box((x,11.51,6.54),(4.56,14.37,.31),'wall_dark')
    for sign in (-1,1):
        shaft(b,x+sign*2.37,8.09,6.35,16.09,.237)
        b.box((x+sign*2.37,16.064,8.11),(.84,.21,.84),'trim')
        # Individual dark apertures go all the way back to the recess.
        b.arch((x+sign*.92,14.34,7.21),1.54,0,.16,1.17,0,'stone',14)
        b.box((x+sign*1.76,10.33,7.23),(.31,8.11,1.19),'stone')
        shaft(b,x+sign*1.756,7.79,6.36,14.34,.141)
        b.arch((x+sign*.88,14.34,7.82),1.47,0,.175,.18,0,'trim',14)
        for y in (7.02,8.76,10.57,12.42,14.16):
            b.box((x+sign*.919,y,6.88),(1.57,.11,.16),'metal')
        b.box((x+sign*.924,10.74,6.94),(.095,8.51,.14),'metal')
    b.box((x,10.33,7.28),(.31,8.11,1.19),'stone')
    shaft(b,x,7.795,6.36,14.34,.19)
    b.tube((x,16.55,6.47),(x,16.55,7.73),1.05,.99,'stone',24)
    b.tube((x,16.55,7.74),(x,16.55,7.76),.84,.826,'wall_dark',24)
    star(b,x,16.55,7.78,.726,'trim')
    ashlar(b,x,5.57,6.06,5.11,6.33,7.51,8.34,8.96,'stone')
    b.box((x,6.185,8.16),(6.51,.25,1.77),'trim')
    for j in range(-2,3):
        ashlar(b,x+j*1.19,5.01,5.87,.44,.65,7.58,8.18,8.65,'trim')


def tower(b,transform,x):
    # Keep the inner edge of each pier outside the span, including the foot.
    arched_wall(b,transform,(x,0,8),0,11.52,21.07,16.,4.26,16.09,'wall_dark',6.23,24)
    # The city side of each tower looks out over the street. Put the
    # second arcade in the same opening, in the return of the white wall.
    b.box((x,12.4,-.09),(5.13,13.7,12.97),'stone')
    b.arch((x,16.09,-8.09),4.26,0,.38,.55,0,'trim',24)
    for sign in (-1,1):
        shaft(b,x+sign*2.297,-8.11,6.32,16.09,.206)
        round_light(b,transform,(x+sign*.96,6.31,-7.36),pi,(-.758,.758,.39,9.12,'dark'))
        b.box((x+sign*4.77,10.37,-8.223),(1.12,20.61,.73),'stone')
    b.box((x,6.18,-8.162),(5.61,.396,1.126),'trim')
    for j in range(-2,3):
        b.box((x+j*1.06,5.669,-8.18),(.42,.68,.6),'stone')
    lantern(b,x)
    # Shut iron service door from the first wall walk into each tower.
    # The two main leaves below are independently mounted on the road.
    from outer_wall import WALK
    side=1 if x>0 else -1
    seat=(x+side*5.77,WALK,-2.61)
    door=type(b)()
    rise,r=2.19,.854
    arc=[(r*cos(t*pi/16),rise+r*sin(t*pi/16),.025) for t in range(17)]
    door.face([(-r,0,.025),(r,0,.025),*arc],'metal',.74)
    door.arch((0,0,.112),2*r,rise,.245,.31,0,'trim',16)
    for sign in (-1,1):
        door.box((sign*(r+.122),rise*.5,.087),(.245,rise,.326),'trim')
        for y in (.26,1.76):
            door.box((sign*.464,y,.085),(.769,.139,.112),'metal')
        door.box((sign*.11,.97,.136),(.09,.325,.141),'patina')
    door.box((0,rise*.52,.056),(.052,rise*1.04,.04),'wall_dark')
    door.box((0,.027,.293),(2.34,.14,.834),'trim')
    b.append(door,seat,side*pi/2)
    for sign in (-1,1):
        u=x+sign*4.66
        ashlar(b,u,.036,1.48,2.37,2.37,7.64,11.35,11.35)
        ashlar(b,u,1.48,3.14,2.37,1.86,7.46,11.35,10.84)
        ashlar(b,u,3.14,14.29,1.86,1.67,7.33,10.84,9.81)
        ashlar(b,u,14.29,16.52,1.67,1.43,7.33,9.81,9.52)
        ashlar(b,u,16.52,20.71,1.43,1.43,7.36,9.52,9.52)
        for h,d,w in [(1.27,11.38,2.43),(3.15,10.86,1.94),(14.31,9.87,1.718),
                      (16.51,9.59,1.67),(20.24,9.82,1.89)]:
            b.box((u,h,(d+7.66)*.5),(w,.175,d-7.56),'stone' if h>3.2 else 'wall_dark')
        # Pale ribs spring from the receding faces, ending in the cornice.
        for j in (-1,1):
            a=u+j*.45
            b.tube((a,3.21,10.85),(a,14.27,9.81),.112,.096,'trim',8)
            b.tube((a,14.26,9.81),(a,16.53,9.52),.096,.096,'trim',8)
            shaft(b,a,9.55,16.53,20.19,.111)
    for y,w,h,d,mat in [(20.64,12.03,.44,16.72,'stone'),(21.03,12.57,.34,17.23,'trim'),
                        (21.5,12.4,.61,16.98,'stone'),(21.87,12.67,.18,17.24,'trim')]:
        b.box((x,y,0),(w,h,d),mat)
    for i in range(-4,5):
        ashlar(b,x+i*1.18,19.69,20.82,.39,.65,7.48,8.12,8.6,'trim')
    # Upper watch chamber. A single opening holds two lights in a deep reveal.
    arched_wall(b,transform,(x,21.9,7.17),0,10.82,6.02,14.34,3.1,3.64,'stone',.67,12)
    b.box((x,24.71,-.43),(3.82,5.38,13.43),'stone')
    for sign in (-1,1):
        round_light(b,transform,(x+sign*.735,21.9,6.99),0,(-.592,.592,.79,4.05,'dark'))
    b.arch((x,25.54,7.27),3.1,0,.329,.52,0,'trim',12)
    for sign in (-1,1):
        shaft(b,x+sign*1.72,7.26,22.54,25.54,.171)
    b.box((x,22.49,7.12),(4.18,.26,1.15),'trim')
    for y,w,h,d,mat in [(27.69,11.8,.53,15.64,'trim'),(28.71,12.76,1.68,16.66,'stone'),
                        (29.65,13.07,.212,16.93,'trim')]:
        b.box((x,y,0),(w,h,d),mat)
    for j in range(6):
        u=x-5.25+j*2.1
        ashlar(b,u,26.57,27.92,.5,.87,6.99,7.51,8.31,'trim')
        for side in (-1,1):
            b.box((u,30.43,side*8.02),(1.16,1.41,.79),'stone')
            b.box((u,31.19,side*8.02),(1.29,.13,.92),'trim')
    for k in range(-3,4):
        b.box((x+(6.04 if x>0 else -6.04),30.42,k*2.24),(.72,1.4,1.26),'stone')
    # Octagonal watch turrets cantilevered over the banner staffs.
    u=x+(5.14 if x>0 else -5.14)
    def ring(y,top,r,s,material):
        b.tube((u,y,7.52),(u,top,7.52),r,s,material,8)
    for values in [(20.82,21.77,1.46,1.61,'stone'),(21.77,22.62,1.6,2.22,'stone'),
                   (22.62,22.89,2.26,2.34,'trim'),(22.89,23.27,2.17,2.07,'stone'),
                   (23.27,31.03,2.02,2.02,'stone'),(30.92,31.69,2.08,2.43,'stone'),
                   (31.69,31.91,2.51,2.51,'trim'),(31.91,32.84,2.44,2.44,'stone'),
                   (32.84,32.96,2.47,2.47,'trim')]:
        ring(*values)
    for k in range(8):
        t=(k+.5)*pi/4
        for h,r,w,d in [(26.74,1.88,.39,2.74),(29.46,1.88,.32,.93),(33.46,2.04,.97,1.05)]:
            b.box((u+r*sin(t),h,7.52+r*cos(t)),(w,d,.16 if h<30 else .64),
                  'dark' if h<30 else 'stone',t)


def relief(b,origin,s):
    """Repoussé tree with tapering roots. All heights are local to the panel."""
    x,y,z=origin
    def point(u,v):
        return x+u*s,y+v*s,z
    def sweep(knots):
        for (u,v,r),(a,c,t) in zip(knots,knots[1:]):
            b.tube(point(u,v),point(a,c),r*s,t*s,'silver',8)
    sweep([(0,.03,.233),(-.04,.49,.161),(.04,1.63,.143),(-.035,2.21,.121),
           (.03,2.68,.091),(-.033,3.53,.062),(0,4.11,.021)])
    for side in (-1,1):
        def branch(*p):
            sweep([(side*u,v,r) for u,v,r in p])
        branch((0,.61,.156),(.32,.23,.119),(.92,.041,.082),(1.4,.03,.01))
        branch((.31,.23,.077),(.43,.016,.026))
        branch((0,1.41,.13),(.61,1.74,.11),(1.26,1.82,.081),(1.82,2.04,.067),(2.22,2.59,.017))
        branch((1.26,1.82,.077),(1.41,2.26,.059),(1.37,2.8,.021))
        branch((1.82,2.04,.05),(2.14,2.04,.038),(2.43,2.24,.012))
        branch((0,2.13,.101),(.58,2.56,.081),(.82,3.02,.062),(.78,3.44,.054),(.88,3.84,.018))
        branch((.58,2.56,.062),(1.,2.71,.047),(1.13,2.94,.017))
        branch((.82,3.02,.048),(1.43,3.13,.047),(1.81,3.45,.018))
        branch((0,3.08,.061),(.214,3.35,.046),(.37,3.69,.024))
        # Pointed, folded leaves break the straight lines of a small relief.
        for u,v,a in [(.88,3.84,.43),(.37,3.68,.66),(1.81,3.44,.9),(1.12,2.94,.43),
                      (1.38,2.8,.23),(2.22,2.58,.55),(2.43,2.24,1.1),(1.63,2.,1.9)]:
            tip=point(side*(u+.25*sin(a)),v+.25*cos(a))
            base=point(side*(u-.05*sin(a)),v-.05*cos(a))
            for k in (1,-1):
                p=point(side*(u+.096*sin(a)+k*.083*cos(a)),v+.096*cos(a)-k*.083*sin(a))
                c=point(side*(u+.108*sin(a)),v+.108*cos(a))
                c=(c[0],c[1],c[2]+s*.067)
                tri=[base,p,c,tip]
                b.face(tri[:3] if k==side else tri[2::-1],'silver')
                b.face([c,p,tip] if k==side else [tip,p,c],'silver')


def portal(b,transform):
    """A continuous barrel vault with three stone orders and seven stars."""
    arched_wall(b,transform,(0,0,8.02),0,15,20.21,16.,15,SPRING,'wall_dark',steps=32,soffit='stone')
    for sign in (-1,1):
        for z in (-6.8,-2.32,2.32,6.73):
            shaft(b,sign*7.39,z,.04,SPRING,.219,'stone')
            b.box((sign*7.36,9.39,z),(.71,.22,.92),'trim')
        for h,reach,wide in [(.45,.48,.77),(.9,.25,.18),(9.27,.35,.34)]:
            b.box((sign*7.49,h,0),(reach,wide,15.98),'stone')
        # Keep the approach open and carry the stone orders to ground.
        b.box((sign*8.34,4.8,8.69),(1.69,9.54,1.42),'wall_dark')
        ashlar(b,sign*9.762,8.09,9.49,.77,1.61,7.96,8.61,9.52,'stone')
        b.box((sign*9.66,9.45,8.748),(2.09,.21,1.72),'trim')
        for u,z,r,material in [(7.52,8.54,.24,'stone'),(7.97,9.24,.31,'trim'),(8.56,9.52,.24,'stone')]:
            shaft(b,sign*u,z,.05,SPRING,r,material)
    for z in (-6.8,-2.32,2.32,6.73):
        b.arch((0,0,z),14.53,SPRING,.31,.63,0,'trim',32)
        b.arch((0,0,z),14.28,SPRING,.135,.33,0,'stone',32)
    for side in (-1,1):
        b.arch((0,0,side*8),14.91,SPRING,2.23,.36,0,'stone',32)
        b.arch((0,0,side*8.24),14.82,SPRING,.274,.28,0,'trim',32)
        b.arch((0,0,side*8.23),18.69,SPRING,.318,.34,0,'trim',32)
    for r,t,d,mat in [(7.43,.24,8.61,'trim'),(7.67,.31,8.79,'stone'),(7.98,.22,9.11,'trim'),
                      (8.2,.24,9.29,'stone'),(8.44,.14,9.56,'trim'),(8.58,1.17,9.35,'wall_dark'),
                      (9.75,.22,9.56,'trim'),(9.97,.33,9.34,'stone'),(10.3,.17,9.18,'trim')]:
        b.arch((0,0,(8+d)*.5),r*2,SPRING,t,d-7.95,0,mat,32)
    # Seven centred stars on a dark band. Paired narrow ribs separate them.
    for i in range(1,16):
        t=pi*i/16
        x,y=9.16*cos(t),SPRING+9.16*sin(t)
        if i%2==0:
            b.tube((x,y,9.33),(x,y,9.46),.462,.389,'metal',16)
            star(b,x,y,9.483,.416,'silver')
        else:
            b.tube((x,y,9.31),(x,y,9.52),.121,.073,'gold',8)
    # Stone gallery linking both watch chambers.
    b.box((0,22.71,0),(15.93,5.12,14.2),'stone')
    for h,w,d,size in [(20.34,.32,16.91,16.12),(24.52,.37,17.2,15.41),(25.29,.19,16.78,15.33)]:
        b.box((0,h,0),(size,w,d),'trim')
    for j in range(-6,7):
        x=j*1.167
        ashlar(b,x,23.3,24.56,.41,.68,7.,7.46,8.45,'trim')
        if abs(j)>2:
            b.box((x,22.1,7.12),(.4,1.84,.12),'dark')
    for j in range(-3,4):
        b.box((j*2.23,26.,7.81),(1.31,1.38,.95),'stone')
        b.box((j*2.23,26.76,7.81),(1.47,.153,1.11),'trim')
    # An old carved lintel and silver relief above the void, below the skyline.
    b.box((0,22.388,8.304),(5.96,5.46,2.59),'stone')
    b.box((0,22.404,9.684),(5.22,4.92,.21),'wall_dark')
    for h,d,w in [(19.71,9.46,5.95),(19.96,9.78,5.78),(24.85,9.77,5.79),(25.11,9.88,6.19)]:
        b.box((0,h,d-.32),(w,.26,.89),'trim')
    for sign in (-1,1):
        shaft(b,sign*2.674,9.686,20.1,24.72,.188)
    relief(b,(0,20.32,9.846),.974)


def watch_stores(b,y):
    """Reconstructed watch equipment, tucked against the city parapet.

    The racks face the fields. Their feet, the stone kerbs of the
    hatches and the first landing all leave a passage between them.
    """
    from cooperage import cask, case
    for sign in (-1,1):
        x=sign*10.83
        # A pegged rail for spare staves. Two ranks of crosspieces
        # leave a slot for each shaft over the corresponding socket.
        z=-6.93
        for side in (-1,1):
            u=x+side*.944
            b.box((u,y+.062,z),(.181,.124,.928),'wood')
            b.box((u,y+.781,z),(.127,1.565,.129),'wood',shade=.79)
            for k in (-1,1):
                b.tube((u,y+.084,z+k*.427),(u,y+.653,z),.055,.052,'wood',5)
        b.box((x,y+.082,z),(1.862,.16,.315),'wood',shade=.77)
        for k in (-1,1):
            b.box((x,y+1.279,z+k*.079),(2.116,.132,.066),'wood')
            for u in (-.944,.944):
                b.tube((x+u,y+1.28,z+k*.106),(x+u,y+1.28,z+k*.132),.026,.018,'metal',7)
        for i in range(-4,5):
            u=x+i*.189
            b.box((u,y+1.282,z),(.038,.065,.132),'wood',shade=.631)
            if i==4 or i in ((-3,1) if sign>0 else (-2,1,3)):continue
            u+=.0945
            top=y+2.071+.058*sin(i*3.89)
            b.tube((u,y+.14,z),(u,top,z),.026,.021,'wood',7,.934+.221*sin(i*2.7))
            b.tube((u,y+.135,z),(u,y+.294,z),.033,.03,'metal',7)
            b.tube((u,top-.097,z),(u,top,z),.029,.026,'metal',7)
            # A four-sided, leaf-shaped iron head.
            diamond=[(u+v,top+.085,z+w) for v,w in ((-.061,0),(0,.021),(.061,0),(0,-.021))]
            for j in range(4):
                b.face([diamond[j-1],diamond[j],(u,top+.319,z)],'silver',.61)
                b.face([diamond[j],diamond[j-1],(u,top-.028,z)],'silver',.73)
        # Casks on the cooler side of the gallery and a low bench
        # under the handrail. The two roof hatches can still be lifted.
        b.append(cask(type(b)),(sign*17.97,y,-6.626),sign*.61)
        if sign>0:
            b.append(case(type(b)),(16.931,y,-6.84),-.072,(.824,.705,.767))
            b.append(cask(type(b)),(17.88,y,-5.653),.376,(.77,.684,.77))
        else:
            b.append(case(type(b)),(-16.947,y,-6.62),.101)
        seat=sign*8.109
        back=-sign*4.126
        for k in (-1,1):
            b.box((seat,y+.197,back+k*.852),(.462,.406,.163),'stone')
            b.box((seat+k*.118,y+.442,back),(.226,.096,2.067),'wood',shade=.971+k*.103)
        b.box((seat,y+.214,back),(.137,.175,1.955),'wood')


def upper_walk(b):
    """The lower fighting gallery joins the two higher tower roofs.

    The paired flights rise in opposite directions and leave a passage
    along the middle. Low continuous parapets back the existing merlons.
    """
    from outer_wall import hatch
    lower,upper=25.385,29.756
    watch_stores(b,upper)
    b.box((0,lower-.131,0),(16.23,.25,15.84),'stone')
    for sign in (-1,1):
        x=sign*(RADIUS+5.75)
        hatch(b,x+sign*2.08,upper,-3.78,2 if sign>0 else 1)
        # The inside edge is open only at the head of the corresponding stair.
        for z in (-8.01,8.01):
            b.box((x,upper+.378,z),(12.71,.772,.721),'stone')
            b.box((x,upper+.79,z),(12.81,.128,.81),'trim')
        b.box((x+sign*6.04,upper+.411,0),(.71,.873,15.79),'stone')
        b.box((x+sign*6.04,upper+.86,0),(.81,.133,16.),'trim')
        for a,c in ((-7.8,1.93),(4.94,7.8)):
            z=sign*(a+c)/2
            b.box((sign*7.094,upper+.401,z),(.672,.828,c-a),'stone')
            b.box((sign*7.094,upper+.861,z),(.743,.128,c-a+.056),'trim')
        z=sign*3.435
        start,finish=-.786,6.693
        n=24
        for j in range(n):
            run=start+(finish-start)*(j+.5)/n
            height=(upper-lower)*(j+1)/n
            b.box((sign*run,lower+height*.5-.073,z),((finish-start)/n+.002,height-.063,2.88),
                  'stone',shade=.936)
            b.box((sign*run,lower+height-.055,z),((finish-start)/n+.049,.11,2.94),'trim')
        for hand in (-1,1):
            side=z+hand*1.415
            for dx in (start,finish):
                deck=lower if dx==start else upper
                b.box((sign*dx,deck+.428,side),(.245,.934,.255),'trim')
            # Battered string beneath the continuous sloping stone rail.
            def at(x,h,w):return sign*x,h,side+w
            for h,y,width,material in ((-.09,.654,.213,'stone'),(.632,.817,.297,'trim')):
                left=[at(start,lower+h,-width/2),at(start,lower+y,-width/2),
                      at(start,lower+y,width/2),at(start,lower+h,width/2)]
                right=[(sign*finish,t+upper-lower,u) for _,t,u in left]
                for k in range(4):
                    quad=[left[k-1],left[k],right[k],right[k-1]]
                    b.face(quad if sign>0 else quad[::-1],material)
        # Both sides of the gallery remain protected in a low view
        # from the street below and at eye level on the roof itself.
        b.box((0,lower+.352,sign*7.81),(15.68,.741,.783),'stone')
        b.box((0,lower+.774,sign*7.81),(15.82,.143,.898),'trim')
    for k in range(-3,4):
        b.box((k*2.23,26.,-7.81),(1.31,1.38,.95),'stone')
        b.box((k*2.23,26.76,-7.81),(1.47,.153,1.11),'trim')


def gatework(b,transform):
    for side in (-1,1):
        tower(b,transform,side*(RADIUS+5.75))
    portal(b,transform)
    upper_walk(b)


def rolling_leaves(b,x0):
    """The open iron doors roll on two wheels each, either side of the road."""
    span=7.4
    for side in (-1,1):
        # 'u' runs across the open leaf, west from the steel post.
        def p(u,y,d=0.):
            return x0-8.1-u,y,side*(7.48+d)
        def edge(t):
            return span*(1-cos(t)),9.44+span*sin(t)
        def crown(u):
            return 9.44+sqrt(max(0.,span**2-(span-u)**2))
        def stud(u,height,d,r,mat='silver',tone=.65):
            b.tube(p(u,height,d),p(u,height,d+(.07 if d>0 else -.07)),r,r*.72,mat,8,tone)
        for j in range(24):
            u,y=edge(j*pi/48)
            a,v=edge((j+1)*pi/48)
            for sign in (-1,1):
                face=sign*.16
                pts=[p(a,.231,face),p(u,.231,face),p(u,y,face),p(a,v,face)]
                b.face(pts if sign*side>0 else pts[::-1],'metal',.57+.091*cos(j*2.47))
            b.tube(p(u,y),p(a,v),.195,.195,'metal',8)
            b.quad(p(u,y,-.16*side),p(a,v,-.16*side),p(a,v,.16*side),p(u,y,.16*side),'metal')
        b.box(p(span,8.46),(.16,16.57,.48),'metal')
        b.box(p(span*.5,.261),(span,.19,.39),'metal')
        # The posts and the straps on each face hold the same centre line.
        b.tube(p(0,.041),p(0,9.68),.38,.365,'metal',16,1.22)
        for h in (.59,3.68,6.68,9.38):
            b.tube(p(0,h-.23),p(0,h+.23),.438,.438,'metal',16)
            for k in (-1,1):
                y=h+k*.165
                b.tube(p(0,y-.041),p(0,y+.041),.466,.466,'silver',16,.74)
        for sign in (-1,1):
            for j in range(1,9):
                u=.83*j
                top=crown(u)-.14
                b.box(p(u,(top+.34)*.5,sign*.185),(.098,top-.34,.094),'metal',shade=1.28)
            for h in (.59,3.68,6.68,9.38):
                b.box(p(3.73,h,sign*.241),(7.44,.318,.181),'metal',shade=1.21)
                for t in (-1,1):
                    b.box(p(3.73,h+t*.144,sign*.322),(7.42,.036,.046),'metal',shade=1.68)
                for j in range(1,9):
                    stud(.83*j,h,.329*sign,.101)
            for u in (.55,3.72,7.08):
                top=crown(u)-.09
                b.box(p(u,(top+.34)*.5,sign*.208),(.211,top-.34,.117),'metal',shade=1.4)
            # Rhombic bosses and hammered mouldings, in two broad panels.
            for u in (2.14,5.41):
                for h in (2.15,5.18,8.03):
                    b.tube(p(u,h,.166*sign),p(u,h,.25*sign),.464,.404,'metal',8,.88)
                    stud(u,h,.25*sign,.297,'metal',1.76)
                    stud(u,h,.32*sign,.148)
                    for k in range(4):
                        def point(t):
                            return p(u+1.26*cos(t*pi/2),h+1.06*sin(t*pi/2),sign*.234)
                        b.tube(point(k),point(k+1),.051,.051,'metal',5,1.6)
            # Shallow fan ribs follow the upper quadrant of each leaf.
            for j in range(1,8):
                t=pi*j/16
                u,y=edge(t)
                b.tube(p(span-.33,9.73,sign*.246),p(u,y-.122,sign*.246),
                       .123,.052,'metal',7,1.36)
                stud(u,y-.224,sign*.277,.136)
            for r in (6.68,4.9):
                for j in range(1,15):
                    def at(i):
                        return p(span-r*cos(pi*i/32),9.44+r*sin(pi*i/32),sign*.269)
                    b.tube(at(j),at(j+1),.083,.083,'metal',7,1.26)
        for u in (1.37,6.57):
            b.tube(p(u,.415,-.264),p(u,.415,.264),.38,.38,'metal',16)
            for sign in (-1,1):stud(u,.415,.269*sign,.156,'metal',1.42)


def verge_stone(b, x, z, tall):
    """A low stone at the end of a flight of steps. Reconstructed.

    The foot, worn shoulders, hollow neck and rounded cap form one closed
    surface, including the inset binding. The bottom sits in the paving.
    """
    rings = [
        (-.036,.414,'stone',.38),(.126,.414,'stone',.61),(.173,.377,'stone',.77),
        (.197,.336,'trim',.76),(.216,.331,'trim',.91),(.241,.312,'stone',.84),
        (.677,.254,'stone',.72),(.699,.282,'trim',.79),(.735,.28,'trim',.76),
        (.756,.234,'stone',.59),(.808,.236,'patina',.61),(.824,.265,'stone',.71),
        (.85,.318,'trim',.8),(.908,.314,'trim',.94),(.961,.277,'stone',.86),
        (1.01,.209,'stone',.91),(1.036,.121,'stone',.87),(1.044,.045,'stone',.93),
    ]
    n=12
    radius=.971 if tall else .84
    height=1. if tall else .737
    rows=[]
    for h,r,_,_ in rings:
        edge=[]
        for j in range(n):
            angle=2*pi*(j+.5)/n
            worn=1.-.016*(.5+.5*cos(x*.713+z*.153+j*4.631+3.*h))
            edge.append((x+radius*r*cos(angle)*worn,.035+h*height,
                         z+radius*r*sin(angle)*worn))
        rows.append(edge)
    for k in range(1,len(rows)):
        _,_,material,tone=rings[k]
        lo,hi=rows[k-1:k+1]
        for j in range(n):
            b.quad(lo[j-1],hi[j-1],hi[j],lo[j],material,
                   tone*(.978+.022*sin(4.3*j+1.83)))
    for row,sign in ((rows[0],1),(rows[-1],-1)):
        centre=x,row[0][1],z
        for j in range(n):
            b.face([centre,row[(sign*(j-1))%n],row[(sign*j)%n]],'stone',.79)
