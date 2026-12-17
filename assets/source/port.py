"""Detail of the Harlond. V.1 locates this port outside the Rammas.
The sheds, lifting tackle and mooring arrangements are our interpretation."""
import math


def warehouse(Batch, width, length, height, style):
    """Quay-facing double doors, an overhanging loading loft and roof."""
    b=Batch()
    a,d=width*.5,length*.5
    tint=(.97,.75,.84,.89)[style%4]
    roof=('roof','roof_warm','roof','patina')[style%4]
    b.box((0,height/2,0),(width,height,length),'stone',0,tint)
    b.box((0,.47,0),(width+.27,.74,length+.24),'stone',0,tint*.74)
    for h in (4.88,height+.08):
        b.box((0,h,0),(width+.57,.31,length+.63),'trim')
    # The curved timber arch heads and loading loft face the river.
    bays=3 if length>22 else 2
    for k in range(bays):
        z=(k-(bays-1)*.5)*length/bays
        b.box((a+.18,2,z),(.39,4.12,4.24),'wood',0,.87)
        b.tube((a+.04,3.21,z),(a+.36,3.21,z),1.38,1.38,'wood',16,.87)
        for sign in (-1,1):
            dz=z+sign*2.17
            b.box((a+.25,1.91,dz),(.76,3.89,.5),'trim')
            b.box((a+.21,3.58,dz),(.86,.26,.81),'stone')
            b.box((a+.414,2.06,z+sign*.049),(.06,3.82,.093),'metal')
            for y in (.75,2.95):
                b.box((a+.396,y,z+sign*1.22),(.08,.11,1.76),'metal')
                b.box((a+.435,y,z+sign*1.97),(.1,.32,.18),'metal')
            b.box((a+.43,1.72,z+sign*.26),(.1,.36,.086),'metal')
        # Segmental head and keystone.
        def crown(t,r):
            return 3.68+math.sin(t)*r*.4,z+math.cos(t)*r
        for j in range(11):
            pts=[]
            for x in (a+.056,a+.68):
                for f,r in [(j,1.96),(j+1,1.96),(j+1,2.45),(j,2.45)]:
                    y,v=crown(f*math.pi/11,r)
                    pts.append((x,y,v))
            for ids in [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:
                b.face([pts[i] for i in ids],'trim',1.12 if j==5 else .95)
        if k==1:
            b.box((a+.17,6.6,z),(.38,2.77,2.48),'wood')
            b.box((a+.82,5.28,z),(2.04,.34,3.11),'wood')
            for sign in (-1,1):
                dz=z+sign*1.16
                b.tube((a+.11,4.54,dz),(a+1.72,5.25,dz),.13,.13,'wood',5)
                b.box((a+1.72,5.87,dz),(.15,1.24,.15),'wood')
            b.box((a+1.72,6.42,z),(.16,.14,2.47),'wood')
    # Corner piers and recessed lights facing upriver and downriver.
    for sign in (-1,1):
        for end in (-1,1):
            b.box((sign*(a-.35),height/2,end*d),(.69,height,.63),'stone',0,tint*.86)
        v=(d+.04)*sign
        for h in [2.41,6.93]+([10.2] if height>11 else []):
            for x in (-a*.59,0,a*.59):
                b.box((x,h,v),(1.18,1.96,.21),'dark')
                b.box((x,h,v+sign*.16),(.075,1.97,.07),'wood')
                b.box((x,h-.97,v+sign*.09),(1.61,.17,.38),'trim')
        b.box((sign*a,height+.28,0),(.31,.26,length+1.13),'wood')
        for j in range(7):
            z=length*(j/6-.5)
            b.box(((a+.21)*sign,height-.37,z),(1.23,.47,.52),'trim')
        for j in range(bays*2 if sign>0 else 0):
            if j in (2,3):continue
            z=(j+.5)*length/(bays*2)-d
            b.box((a+.03,6.79,z),(.22,1.85,1.43),'dark')
            b.box((a+.17,5.82,z),(.45,.16,1.71),'trim')
            b.box((a+.19,6.79,z),(.068,1.78,.1),'wood')
            b.box((a+.21,6.95,z),(.09,.085,1.46),'wood')
        gable=height+width*(.3+.04*(style%2))
        eave=height+.34
        pts=[(sign*(a+.64),eave,-d-.66),(sign*(a+.64),eave,d+.66),
             (0,gable,d+.66),(0,gable,-d-.66)]
        b.face(pts if sign<0 else pts[::-1],roof)
        pts=[(-a,height+.17,sign*d),(a,height+.17,sign*d),(0,gable,sign*d)]
        b.face(pts if sign>0 else pts[::-1],'stone',tint)
        b.box((0,height+1.45,sign*(d+.05)),(.99,1.4,.32),'dark')
        b.box((0,height+.68,sign*(d+.19)),(1.43,.17,.45),'trim')
    b.tube((0,gable,-d-.72),(0,gable,d+.72),.14,.14,'patina',7)
    if style%3:
        b.box((-2.47,gable-.21,-d+2.81),(1.38,4.8,1.11),'stone')
        b.box((-2.47,gable+2.17,-d+2.81),(1.55,.32,1.32),'trim')
    return b


def hoist(b,x,y,z):
    """Human-powered timber lifting jib beside the landing."""
    b.tube((x,y,z),(x,y+.76,z),1.32,1.16,'stone',9)
    b.tube((x,y+.59,z),(x,y+8.7,z),.34,.23,'wood',9)
    b.tube((x-1.36,y+3.56,z),(x+6.26,y+7.92,z),.29,.23,'wood',8)
    b.tube((x,y+5.81,z),(x+2.46,y+5.82,z),.16,.16,'wood',7)
    for side in (-1,1):
        b.tube((x-2.23,y,z+side*1.28),(x,y+5.36,z),.155,.159,'wood',6)
        b.tube((x,y+8.64,z+side*.24),(x+6.25,y+7.92,z),.052,.052,'metal',5)
    b.tube((x,y+2.34,z-1.43),(x,y+2.34,z+1.43),.59,.59,'wood',12)
    for j in range(7):
        angle=math.tau*j/7
        b.tube((x,y+2.34,z+1.4),(x+1.48*math.cos(angle),y+2.34+1.48*math.sin(angle),z+1.4),.09,.082,'wood',5)
    b.tube((x+6.25,y+7.92,z),(x+6.25,y+2.62,z),.043,.043,'wood',6)
    b.tube((x+6.22,y+2.89,z),(x+6.22,y+2.48,z),.146,.139,'metal',7)


def side_port(Batch,b):
    # A low buttressed wall closes each end of the wharf. A light tower
    # marks the entry from upriver and a second at the downstream end.
    for s in (-1,1):
        z=s*91
        height=15.7 if s>0 else 18.7
        b.box((-32,-2.72,z),(48,8.77,2.3),'stone',0,.87)
        b.box((-32,1.81,z),(48.24,.41,2.63),'trim')
        for j in range(6):
            b.box((-13-8*j,-2.25,z),(1.75,10.5,3.21),'stone')
        x=-9.05
        b.tube((x,-5,z),(x,height,z),4.63,4.11,'stone',12)
        for h in [1.86,8.9,height-.47]:
            b.tube((x,h-.29,z),(x,h+.23,z),4.62,4.87,'trim',12)
        b.tube((x,height,z),(x,height+1,z),4.48,4.48,'stone',12)
        b.tube((x,height,z),(x,height+3.35,z),2.01,1.8,'stone',12)
        b.tube((x,height+3.26,z),(x,height+6.09,z),2.65,.062,'patina',12)
        for j in range(12):
            a=(j+.5)*math.tau/12
            u,v=math.sin(a),math.cos(a)
            b.box((x+u*4.21,height*.69,z+v*4.21),(.62,2.04,.36),'dark',a)
            b.box((x+u*4.03,height+1.33,z+v*4.03),(1.24,1.02,.81),'trim',a)
            b.tube((x+u*1.81,height+1.01,z+v*1.81),
                   (x+u*1.81,height+3.28,z+v*1.81),.12,.12,'trim',6)
    # Covered workers' walk. The gaps opposite the gate and the four
    # flights to river level are deliberately free.
    for z0,length in [(-84,45),(37,47)]:
        for j in range(11):
            z=z0+length*j/10
            b.box((-13.9,2.26,z),(.41,4.46,.44),'wood')
            if j<10:b.tube((-13.9,3.51,z),(-13.9,4.36,z+1.27),.124,.124,'wood',6)
        b.box((-13.9,4.52,z0+length/2),(.42,.35,length+.54),'wood')
        b.box((-15.32,4.78,z0+length/2),(3.63,.33,length+.87),'roof')
    for z in (-45,15,55):hoist(b,1.47,.2,z)
    # Storeyards between Rammas and rear of the deep store houses.
    for j,z in enumerate((-65,-32,38,65)):
        b.box((-40,-1.74,z),(19,3.78,24.76),'stone',0,.6)
        b.box((-40,.23,z),(19.26,.19,25.11),'paving')
        for k in range(10):
            x=-47+3*(k%5)
            b.box((x,1.44,z+8.13-3.42*(k//5)),(2.92,2.24,2.94),'wood',0,.78+.12*(k%3))
        if j%2:
            b.append(warehouse(Batch,13,14,8.1,j),(-40,.31,z-5.6),-math.pi/2)


def mooring(b,z):
    # Lines from both ends of the moored barge to the outer piles.
    for s in (-1,1):
        a=(26+s*10.92,-3.41,z+5.7)
        c=(13.6+2.16*(10 if s>0 else 0),-2.91,z+2.49)
        def p(t):
            x,y,u=(a[k]*(1-t)+c[k]*t for k in range(3))
            return x,y-.49*math.sin(math.pi*t),u
        for j in range(8):b.tube(p(j/8),p((j+1)/8),.049,.049,'wood',5)
