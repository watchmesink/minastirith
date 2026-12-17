"""Outer works of the King's House and Merethrond.

Positions come from palace.precinct, with the hall of feasts north of the
tower and the private house to the west. No surviving specification of
these elevations is assumed. The shaded loggia faces the back of the
Tower Hall. The smaller front of the feast hall looks into a cross lane.
"""

from math import pi, cos, sin
from roofs import _dormer


def finish(b, fraction):
    # The vertex alpha is the remaining coat of lime, in ashlar.glsl.
    for i, material in enumerate(b.m):
        if material=='stone':
            b.colors[i]=(*b.colors[i][:3],fraction)


def shaft(b,x,z,low,spring,scale=1):
    def band(a,c,r,t,mat='trim'):
        b.tube((x,a,z),(x,c,z),r*scale,t*scale,mat,10)
    band(low,low+.251,.271,.228,'stone')
    band(low+.251,low+.339,.247,.248)
    band(low+.339,low+.44,.247,.177)
    band(low+.44,spring-.477,.176,.154)
    band(spring-.477,spring-.336,.187,.194)
    band(spring-.336,spring-.156,.181,.265)
    b.box((x,spring-.095,z),(.569*scale,.19,.538*scale),'trim')


def flues(b,x,z,y,scale):
    # A pair of hollow pots on a drip course at the top of each stack.
    b.box((x,y,z),(1.474*scale,.209,1.435*scale),'stone',shade=.913)
    b.box((x,y+.168,z),(1.594*scale,.134,1.61*scale),'trim')
    count=12
    for side in (-1,1):
        u=x+side*.345*scale
        # Follow the stone section over the lip, then down the inside.
        # No end cap spans the mouth. The flue darkens towards its base.
        def ring(d,r):
            return [(u+r*scale*cos(2*pi*i/count),y+d,z+r*scale*sin(2*pi*i/count))
                    for i in range(count)]
        previous=ring(.226,.307)
        for h,r,material,shade in ((.673,.241,'stone',.928),(.709,.309,'trim',.813),
                                   (.806,.309,'trim',1.),(.857,.276,'trim',.855),
                                   (.857,.206,'stone',.646),(.821,.181,'stone',.462),
                                   (.638,.171,'dark',.8),(.248,.171,'dark',.41)):
            current=ring(h,r)
            for i in range(count):
                b.quad(previous[i-1],current[i-1],current[i],previous[i],material,shade)
            previous=current
        b.face(previous[::-1],'dark',.24)


def loggia(b,kit):
    """The high eastern balcony of the residence. Five arches stand on
    shallow piers with paired shafts reaching the same springing line.
    """
    for k in range(6):
        x=(k-2.5)*4.8
        u=x if k in range(1,5) else x*.971
        for y,w,h,d in [(.49,1.32,.49,1.31),(.827,1.245,.18,1.29),
                        (3.698,1.343,.105,1.353),(3.867,1.46,.226,1.401)]:
            b.box((u,y,13.131),(w,h,d),'trim')
        for side in (-1,1):
            shaft(b,u+.272*side,13.782,.651,3.74,.909)
        b.box((u,6.436,13.537),(.672,.808,.572),'stone')
        b.box((u,6.696,13.67),(.796,.381,.664),'trim')
    for j in range(5):
        x=(j-2)*4.8
        b.arch((x,3.9,13.611),3.6,0,.263,.286,0,'trim',16)
        b.arch((x,3.9,13.677),4.169,0,.128,.161,0,'trim',16)
        b.box((x,5.941,13.726),(.393,.479,.324),'trim')
        b.tube((x,6.46,13.623),(x,6.46,13.708),.239,.221,'patina',10)
        b.tube((x,6.46,13.701),(x,6.46,13.791),.179,.133,'trim',9)
        for sign in (-1,1):
            # Stone infill above the closed sides of the balcony.
            a=(x+sign*1.481,6.189,13.61)
            b.tube(a,(a[0],a[1],13.702),.325,.322,'trim',16)
            b.tube((a[0],a[1],13.702),(a[0],a[1],13.738),.23,.23,'stone',16,.46)
        # The depth of the soffit is visible from the alley.
        for s in (-1,1):
            b.box((x+s*1.646,6.772,10.798),(.264,.286,3.641),'trim')
    for y,h,d in ((6.852,.127,.83),(7.074,.243,1.134),(7.238,.146,1.242)):
        b.box((0,y,13.213),(24.81,h,d),'trim')
    # The return arches light the loggia. Their jambs share the pier at
    # each end of the front. There is no arch across a solid side wall.
    from citadel import arched_wall
    for side in (-1,1):
        base=(side*12,0,10.811)
        arched_wall(b,kit.transform,base,side*pi/2,3.621,6.9,.802,2.451,4.027,'stone',.708,14,'trim')
        b.arch((side*12.013,4.027,10.811),2.451,0,.26,.453,side*pi/2,'trim',16)
        for z in (9.396,12.226):
            b.box((side*12.,2.287,z),(.46,3.598,.32),'trim')
            b.box((side*12.,4.083,z),(.545,.196,.548),'trim')
        b.box((side*12.,.413,10.875),(.63,.624,3.98),'trim')
    # Close the two angled beam ends at the back of the balcony.
    for k in range(31):
        b.box(((k-15)*.776,6.717,13.582),(.232,.367,.421),'trim')


def roofline(b,kit):
    """Lead cappings and recessed dormers on the actual hipped planes."""
    for s in (-1,1):
        face=kit.Batch()
        for x in (-3.317,3.317):
            _dormer(face,x,8.672,15.863,2.391,1.532,2.318,'roof',True)
        b.append(face,yaw=0 if s>0 else pi)
        # Long pitch. The edge of the little roof meets the main hip
        # before the ridge. Leave a clear bay around the rear lantern.
        face=kit.Batch()
        for x in ((-3.636,.259,4.16) if s<0 else (-3.57,.336)):
            _dormer(face,x,11.628,15.232,1.962,1.346,4.986,'roof',True)
        b.append(face,yaw=pi/2*s)
        for t in (-1,1):
            b.tube((s*12.485,15.034,t*9.454),(0,20.23,t*5.403),.153,.117,'patina',6)
        flues(b,s*6.5,-2.5,21.168,1)
    for w,d,yaw,n in ((24.,9.,0,28),(24.,9.,pi,28),(18.,12.,pi/2,21),(18.,12.,-pi/2,21)):
        def at(x,h,z):
            return kit.transform((x,h,z+d),yaw=yaw)
        b.box(at(0,14.53,.176),(w+.949,.132,.646),'trim',yaw)
        b.box(at(0,15.04,.336),(w+.911,.079,.241),'patina',yaw)
        for j in range(n):
            x=((j+.5)/n-.5)*w
            b.box(at(x,14.645,.342),(.26,.254,.366),'trim',yaw)
    # Buttressed pavilion at the rear. The windows below it are omitted
    # from the long and short elevations where this tower abuts them.
    tx,tz=12.2,-6.2
    for y,h,w in ((.576,.839,6.391),(1.113,.236,6.503),(20.196,.19,6.48),
                  (20.667,.418,6.538),(20.96,.231,6.613),(25.578,.208,6.262)):
        b.box((tx,y,tz),(w,h,w),'trim')
    for side in (-1,1):
        for end in (-1,1):
            x,z=tx+side*2.706,tz+end*2.705
            b.box((x,10.713,z),(.84,19.667,.854),'trim')
            shaft(b,x,z,21.,23.117,1.241)
            for dy,w in ((21.369,1.339),(22.857,1.244),(23.093,1.417)):
                b.box((tx+side*2.481,dy,tz+end*2.481),(w,.281,w),'trim')
            for h in (17.929,19.047,20.093):
                b.box((x,h,z),(1.08,.264,1.079),'trim')
    for k in range(12):
        a=k*pi/6
        def p(j):
            phi=pi*j/12
            return tx+2.945*cos(phi)*cos(a),25.514+2.939*sin(phi),tz+2.945*cos(phi)*sin(a)
        for j in range(6):
            b.tube(p(j),p(j+1),.091,.076,'patina',5)
    b.tube((tx,28.209,tz),(tx,28.781,tz),.421,.304,'trim',10)
    b.tube((tx,28.77,tz),(tx,29.219,tz),.298,.049,'gold',10)

def feast(b,kit):
    """Long lead-drip courses, slender colonnettes and a decorated porch."""
    for sign in (-1,1):
        # The gallery lights rise two storeys above their sills.
        for j in range(7):
            if sign<0 and j==3:
                continue
            z=(j-3)*34/7
            for d in (-1,1):
                u=z+1.263*d
                shaft(b,sign*7.653,u,3.91,10.36,.764)
                b.box((sign*7.6,3.81,u),(.541,.331,.484),'trim')
            for y,d,w in [(3.216,.111,3.034),(3.59,.228,3.345),(11.921,.144,3.81)]:
                b.box((sign*7.647,y,z),(.611,d,w),'trim')
            # The discharging arch goes over both lights. Set back the
            # transom to keep the foreshortened stonework legible.
            b.arch((sign*7.666,10.35,z),2.49,0,.241,.361,pi/2,'trim',14)
            b.tube((sign*7.58,11.591,z),(sign*7.883,11.591,z),.216,.201,'trim',8)
            b.tube((sign*7.88,11.591,z),(sign*7.947,11.591,z),.125,.099,'gold',8)
            for x in (-1,1):
                b.box((sign*7.19,6.092,z+x*.455),(.094,.074,.797),'metal')
            b.box((sign*7.529,1.021,z),(.31,.459,4.598),'stone',shade=.888)
        for z in (-13.751,-5.21,5.21,13.751):
            g=kit.Batch()
            _dormer(g,z*sign*-1,6.991,14.622,1.793,1.327,2.308,'roof',True)
            b.append(g,yaw=sign*pi*.5)
        b.box((sign*7.775,13.93,0),(.388,.216,35.014),'patina')
        b.box((sign*7.425,13.608,0),(.754,.253,34.634),'trim')
        for j in range(42):
            z=(j-20.5)*.818
            b.box((sign*7.525,13.329,z),(.574,.368,.326),'trim')

    # The roof lantern has open supports, a two-step coping and
    # separate metal ribs on the slate. Its tiny windows catch the sky.
    for j in range(8):
        yaw=pi*.25*j
        def point(x,y,z):
            return kit.transform((x,y,z),yaw=yaw)
        b.glazing([point(x,y,1.098) for x,y in
                   [(-.367,20.761),(.367,20.761),(.367,22.26),(-.367,22.26)]],j%3==0,.738)
        b.tube(point(0,22.921,1.663),point(0,28.31,.091),.086,.052,'patina',5)
    for y,r,h in ((20.64,1.539,.177),(22.36,1.533,.212),(22.898,1.947,.183)):
        b.tube((0,y,0),(0,y+h,0),r*.941,r,'trim',8)


def porch(b):
    for s in (-1,1):
        for x in (2.278,2.873):
            shaft(b,s*x,2.41,.663,4.655,.926)
        b.box((s*2.674,.598,2.343),(1.752,.644,.604),'trim')
        b.box((s*2.674,4.63,2.342),(1.781,.242,.574),'trim')
        b.box((s*2.674,4.87,2.342),(1.648,.221,.491),'trim')
        b.tube((s*4.063,8.3,2.795),(0,10.934,2.795),.18,.147,'trim',7)
        b.tube((s*3.801,8.122,2.814),(0,10.611,2.814),.089,.085,'stone',6)
    for reach,span,depth,m in ((2.417,4.78,.328,'trim'),(2.456,5.491,.143,'patina'),(2.48,5.834,.114,'trim')):
        b.arch((0,4.61,reach),span,0,depth,.391,0,m,16)
    for k in range(17):
        a=(k+.5)*pi/17
        x,y=2.85*cos(a),4.611+2.85*sin(a)
        b.tube((x,y,2.48),(x,y,2.718),.12,.104,'trim',7)
    for y,d,z,h in [(7.891,7.844,2.362,.143),(8.164,8.212,2.385,.302)]:
        b.box((0,y,z),(d,h,.775),'trim')
    for j in range(-6,7):
        b.box((j*.58,7.762,2.362),(.231,.271,.579),'trim')
