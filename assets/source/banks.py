"""The outwall, Harlond and Osgiliath a few days before the siege.

V.1 and V.4 constrain their relationship. The construction, extent of
the ruins, boats and number of landing stages are interpretations.
"""
import math
import random
import spans
from cooperage import wain
from port import mooring, side_port, warehouse
from osgiliath import arch_fragment


def gate_vault(Batch, width, depth, height):
    """A passage on local X. Close the spandrels up to the string course."""
    b = Batch()
    radius = width/2
    r = radius+.86
    for sign in (-1,1):
        b.box((0,(height-2)/2,sign*(radius+1.6)),(depth,height+2,3.2),'stone')
        b.box((0,height*.5,sign*(radius+.45)),(depth+.45,height,.9),'trim')
        b.box((0,height-.12,sign*(radius+1.6)),(depth+.5,.54,3.54),'trim')
        b.box((0,height+r*.5,sign*(r+1.18)),(depth,r,2.36),'stone')
    b.arch((0,0,0),width,height,.9,depth+.54,math.pi/2,'trim',24)
    for i in range(24):
        a,c = i*math.pi/24,(i+1)*math.pi/24
        for sign in (-1,1):
            x = sign*depth/2
            face = [(x,height+r*math.sin(t),r*math.cos(t)) for t in (a,c)]
            face += [(x,height+r+.24,r*math.cos(t)) for t in (c,a)]
            b.face(face if sign>0 else face[::-1],'stone')
    top = height+r
    b.box((0,top+.29,0),(depth+.6,.62,width+7),'trim')
    for s in (-1,1):
        b.box((s*(depth/2-.09),top+1,0),(.7,.8,width+6),'stone')
        for i in range(1,int(width+6),2):
            b.box((s*(depth/2-.09),top+1.81,i-width/2-3),(.74,1.04,1.18),'stone')
    return b


def causeway_fort(Batch):
    """One of the two battlemented towers, set either side of a single gate."""
    b=Batch()
    b.box((0,11.6,0),(19.8,29.2,20),'stone')
    b.box((0,1.59,0),(21,7.2,21.2),'stone',0,.76)
    for y,w,t in ((5.34,21.7,.54),(17.05,20.31,.35),(25.6,21.4,.68),(26.16,22.1,.58)):
        b.box((0,y,0),(w,t,w),'trim')
    for k in range(4):
        wing=Batch()
        for a in (-8.15,8.15):
            wing.box((a,12.74,10.21),(1.38,25.5,1.14),'stone')
            wing.box((a,16.9,10.21),(1.62,.52,1.45),'trim')
        for i in range(-4,5):
            x=i*2.39
            wing.box((x,24.84,10.25),(.77,1.42,1.27),'trim')
            wing.box((x,27.99,10.49),(1.28,1.66,1.15),'stone')
        wing.box((0,26.92,10.49),(22,.98,1.1),'stone')
        for i in range(-2,3):
            x=i*2.63
            for y in (9.8,14.37,21.48):
                if y<16 and i%2:continue
                w=.46 if y<16 else 1.12
                wing.box((x,y,10.04),(w,1.98,.28),'dark')
                wing.box((x,y-1,10.14),(w+.51,.17,.37),'trim')
                if y>16:
                    wing.arch((x,y+.99,10.16),w,0,.2,.34,0,'trim',6)
                    wing.tube((x,y+.98,10.14),(x,y+.98,10.18),.56,.56,'dark',12)
        b.append(wing,yaw=k*math.pi/2)
    b.box((-10.08,1.79,0),(.42,3.58,2.28),'wood')
    return b


def broken_bridge(Batch):
    """A gap between two causeways. The lost central spans expose their piers.

    The bed is at -10 m and the water is at -4.7. The surviving approaches
    meet the regional road at x = ±300 m, y = 4.8, on each shore.
    """
    b=Batch()
    plan=spans.BRIDGE
    rng=random.Random(32436)
    for s,count in zip((-1,1),plan['runs']):
        # Worn ashlar faces over a rubble core. Bin the arches into
        # spandrel courses so the elevated deck bears on the piers.
        for j in range(count):
            x=s*(plan['end']-(j+.5)*plan['pitch'])
            b.box((x,3.96,0),(22.01,1.68,17.8),'stone',0,.89)
            b.arch((x,-4.9,0),14.6,0,.86,17.98,0,'trim',16)
            spans.spandrels(b,x)
            for side in (-1,1):
                b.box((x+side*9.12,-3.98,0),(3.8,14.5,18),'stone',0,.83)
                spans.parapet(b,x,side,s,count-j-1,rng)
                if not j%2 and j<count-2:
                    b.box((x,5.85,8.5*side),(1.57,2.16,1.44),'stone')
                    b.box((x,7.02,8.5*side),(1.7,.28,1.69),'trim')
                for sign in (-1,1):
                    px=x+side*11
                    if side==s:continue
                    b.tube((px,-11.3,sign*plan['halfBody']),(px,1.8,sign*plan['halfBody']),
                           plan['noseRadius']+.25,plan['noseRadius']-.26,'stone',10,.75)
                    b.tube((px,1.8,sign*8),(px,2.1,sign*8),3.58,3.5,'trim',8)
        b.box((s*287,-3.45,0),(27,15.1,17.34),'stone')
        # The old bridge carried buildings. Project a few shattered
        # foundations over the cutwaters, not across the open carriageway.
        for n,j in enumerate(plan['bases']):
            x=s*(plan['end']-plan['pitch']*(j+1))
            for bank in [-1,1]:
                if (s+bank+2*n)%6==0:continue
                z=bank*11.06
                b.tube((x,-11.27,z),(x,4.57,z),5.17,4.46,'stone',10,.62)
                b.box((x,4.51,z),(10.32,.91,8.62),'trim',0,.86)
                h=(6.17,11.95,5.85,3.7)[(n+(1 if bank>0 else 0))%4]
                v=z+bank*3.71
                b.box((x-3.47,4.84+h*.5,v),(2.03,h,1.22),'stone',0,.69)
                b.box((x+3.47,6.84,v),(2.03,4.19,1.22),'stone',0,.76)
                b.box((x-4.18,4.83+h*.36,z),(1.23,.72*h,6.52),'stone',0,.71)
                arch_fragment(b,(x,4.88,v),4.97,3.45,.76,1.19,0,.32 if n==3 else 1,.71)
                if h>8:
                    b.box((x-3.47,4.76+h,v),(2.63,.47,1.81),'trim',0,.69)
        spans.broken_end(b,s,s*(plan['end']-count*plan['pitch']))
    spans.stumps(b)
    return b


def river_landings(Batch, length=26):
    """An unloaded river barge. Waterline at local y=0."""
    b=Batch()
    def rib(z,r):
        width=2.71*r
        return [(-width,1.26,z),(-width*.89,.11,z),(-width*.56,-.68,z),
                (width*.56,-.68,z),(width*.89,.11,z),(width,1.26,z)]
    sections = [rib(length*t,r) for t,r in ((-.5,.08),(-.42,.8),(-.33,1),(.31,1),(.42,.74),(.5,.04))]
    for a,c in zip(sections,sections[1:]):
        for j in range(5):
            b.face([a[j],a[j+1],c[j+1],c[j]],'wood',.79)
        for j in (0,5):
            b.tube(a[j],c[j],.13,.13,'wood',5,1.23)
        b.face([a[0],c[0],c[-1],a[-1]],'wood',1.15)
    for end in (sections[0],sections[-1][::-1]):b.face(end,'wood')
    b.box((0,2.29,-6.2),(4.46,2.23,3.91),'wood')
    b.box((0,3.47,-6.2),(4.87,.17,4.28),'roof')
    b.box((0,2.22,-4.21),(.92,1.96,.17),'dark')
    b.tube((0,1.04,2),(0,15,2),.21,.12,'wood',9)
    b.tube((0,11.35,-2.9),(0,11.35,6.9),.13,.13,'wood',9)
    b.tube((0,11.01,-2.42),(0,11.01,6.4),.32,.31,'cloth',8)
    for s in (-1,1):
        b.tube((s*2.25,1.24,-1),(0,14,2),.038,.038,'wood',4)
        b.tube((0,1.24,s*(length*.44)),(0,14.6,2),.046,.046,'wood',4)
    for j in range(4):
        b.box((.74*(-1)**j,1.85,3.78+j*1.68),(2.22,1.32,1.53),'wood')
    return b


def harlond_quays(Batch):
    """Harbour front on the western bank. The nominal channel is 4.7 m below
    the plain. The apron sits above it, with stairs down to the river stages."""
    b=Batch()
    b.box((-13,-5.45,0),(36,11.12,188),'stone',0,.77)
    b.box((-13,.12,0),(36.3,.17,188.4),'paving')
    b.box((5,-.25,0),(.72,.8,188.45),'trim')
    for z in range(-87,94,9):
        b.box((4.6,-6,z),(2.3,12.42,2.6),'stone')
        b.box((4.6,.31,z),(2.7,.24,2.92),'trim')
        b.tube((4.61,.41,z),(4.61,1.19,z),.5,.32,'metal',10)
    for j,z in enumerate((-72,-23,33,75)):
        # Steps from +.2 to -3.3 meet the planked landing.
        for k in range(18):
            top=.2-3.5*(k+1)/18
            b.box((5.25+k*.41,(top-11)/2,z),(.42,11+top,5.58),'stone')
        for k in range(12):
            b.box((13.48+k*2.16,-3.53,z),(2.15,.46,5.48),'wood',0,.87+.05*(k%3))
            if k%2:continue
            for side in (-1,1):
                b.tube((13.6+k*2.16,-11.8,z+side*2.49),(13.6+k*2.16,-2.5,z+side*2.49),.45,.34,'wood',9)
        if j!=1:
            b.append(river_landings(Batch),(26,-4.7,z+6.29),math.pi/2)
            mooring(b,z)
    # Long quay sheds with a clear gap aligned with the postern.
    for k,(z,length,h) in enumerate([(-74.5,21,9.2),(-50.8,22,11.63),(-23,24,8.51),
                                      (21,19,12.1),(49,22,9.2),(74,21,8.05)]):
        b.append(warehouse(Batch,12.4,length,h,k),(-22.11,.19,z))
    side_port(Batch,b)
    b.append(wain(Batch),(-7,.205,8),-.48)
    for j in range(32):
        z=17.1*math.sin(234.2*j)+(-54 if j%2 else 45)
        x=-3.4+2*math.sin(j*4.54)
        if j%4:
            b.tube((x,.17,z),(x,.91,z),.44,.536,'wood',12,1.21)
            b.tube((x,.91,z),(x,1.56,z),.536,.46,'wood',12,1.21)
            for y,r in ((.39,.49),(.79,.539),(1.39,.493)):
                b.tube((x,y,z),(x,y+.073,z),r,r,'metal',12)
        else:b.box((x,.84,z),(1.25,1.34,1.43),'wood',j*1.19)
    return b
