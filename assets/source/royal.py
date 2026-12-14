"""Furnishings of the Tower Hall. Local coordinates of palace.gallery.

The materials and the relation of the two seats follow The Return of the
King V.1. Sizes, profiles, the species of flower and gems are inferred.
"""
from math import cos, sin, tau


def monolith(b,x,z):
    # One polished shaft. The nave is scaled along X and Y at export.
    # Keep the cross-section round and give the taper a slight entasis.
    section=[(2.19,1.013),(2.38,1.035),(2.62,.974),(3.19,.95),
             (5.8,.925),(9.2,.861),(13.8,.752),(16.37,.697)]
    def ring(y,r,j):
        a=j*tau/56
        return x+1.25*r*cos(a),y,z+r*sin(a)
    for (y,r),(top,r2) in zip(section,section[1:]):
        for j in range(56):
            b.quad(ring(y,r,j),ring(top,r2,j),ring(top,r2,j+1),ring(y,r,j+1),'black_marble')
    for low,hi,r,t,m in [
        (2.07,2.21,1.34,1.33,'gold'),(2.21,2.36,1.33,1.16,'black_marble'),
        (2.36,2.42,1.22,1.25,'gold'),(2.42,2.51,1.22,1.14,'black_marble'),
        (16.11,16.24,.91,.94,'gold'),(16.24,16.39,.94,.91,'black_marble'),
        (16.39,16.62,.91,1.,'gold'),(16.62,17.8,.92,1.57,'black_marble')]:
        b.tube((x,low,z),(x,hi,z),r,t,m,36)


def flowering_tree(b):
    """Stone relief on the wall behind the empty throne, studded with gems."""
    base=-21.483
    def blossom(x,y,r,angle):
        # Six petals around a faceted jewel, seated in the stone.
        for i in range(6):
            a=angle+i*tau/6
            b.tube((x,y,base+.087),(x+cos(a)*r*.64,y+sin(a)*r*.64,base+.12),
                   r*.17,r*.28,'marble',5)
            b.tube((x+cos(a)*r*.64,y+sin(a)*r*.64,base+.12),
                   (x+cos(a)*r,y+sin(a)*r,base+.098),r*.28,r*.01,'marble',5)
        b.tube((x,y,base+.08),(x,y,base+.215),r*.39,r*.24,'gold',8)
        b.tube((x,y,base+.212),(x,y,base+.26),r*.241,r*.131,'jewel',7)

    def limb(points,r,t,flower=True):
        # Cubic curves with a continuous changing radius at the joints.
        def point(u):
            v=1-u
            a,b,c,d=v**3,3*v*v*u,3*v*u*u,u**3
            return tuple(sum(q[i]*k for q,k in zip(points,(a,b,c,d))) for i in (0,1))+(base+.082,)
        count=12 if r>.18 else 7
        for j in range(count):
            s,u=j/count,(j+1)/count
            b.tube(point(s),point(u),r+(t-r)*s,r+(t-r)*u,'marble',8)
        if flower:
            x,y=points[-1]
            blossom(x,y,.183+.05*cos(y*7+x),x*y)
    limb([(0,14.3),(-.36,17.66),(.68,18.65),(.035,21.44)],.41,.102,False)
    limb([(.035,21.44),(-.21,22.13),(.31,22.25),(0,23.04)],.11,.048)
    for sign in (-1,1):
        def branch(p,r=.115,t=.028,f=True):
            limb([(sign*x,y) for x,y in p],r,t,f)
        branch([(0,14.55),(.35,14.45),(1.17,14.23),(2.74,14.04)],.32,.048,False)
        branch([(0,15.13),(.39,14.47),(1.44,14.87),(1.79,14.33)],.176,.03,False)
        branch([(0,15.9),(1.68,17.93),(3.48,16.34),(4.67,18.04)],.254,.059)
        branch([(1.68,16.98),(2.87,17.62),(2.12,18.41),(3.23,18.71)])
        branch([(3.28,17.04),(3.64,17.54),(3.74,18.22),(3.69,18.32)],.073)
        branch([(0,17.64),(.81,19.23),(1.9,18.37),(2.35,20.21)],.203,.056)
        branch([(.99,18.68),(1.28,19.24),(.64,19.64),(1.31,20.27)])
        branch([(2.03,19.42),(2.5,19.03),(3.8,19.76),(4.06,19.42)])
        branch([(2.62,19.36),(2.98,19.49),(3.3,20.01),(3.28,20.64)],.087)
        branch([(.14,20.15),(.57,20.97),(1.66,21.59),(2.65,21.49)],.151)
        branch([(.88,20.96),(1.07,21.56),(.54,21.92),(.85,22.35)],.084)
        branch([(1.21,21.23),(1.8,21.61),(1.53,22.01),(1.94,22.39)],.079)
        for x,y in [(4.85,16.29),(4.94,17.39),(4.41,20.04),(3.32,21.5),(2.49,22.26),(.49,15.58)]:
            blossom(sign*x,y,.147,x)


def canopy(b):
    # Curved marble crown, a turned lower rim and raised bands. Leave
    # clear stone between the crown and the roots of the tree behind.
    for x in (-2.89,2.89):
        for z in (-16.82,-20.3):
            for y,top,r,t,m in [(4,4.39,.46,.39,'marble'),(4.39,4.63,.38,.278,'gold'),
                                (4.63,10.27,.276,.217,'marble'),(10.27,10.36,.26,.26,'gold'),
                                (10.36,10.87,.23,.53,'marble')]:
                b.tube((x,y,z),(x,top,z),r,t,m,20)
    # Vaulted bays take the entablature down to the four columns.
    # Springings are lower across the wider front and rear openings.
    for x in (-2.89,2.89):
        b.arch((x,9.055,-18.56),3.1,0,.234,.35,tau/4,'marble',22)
        for e in (-.19,.19):
            b.arch((x+e,9.055,-18.56),3.14,0,.035,.06,tau/4,'gold',22)
    for z in (-16.82,-20.3):
        b.arch((0,8.008,z),5.39,0,.244,.333,0,'marble',30)
        for e in (-.176,.176):
            b.arch((0,8.008,z+e),5.452,0,.039,.052,0,'gold',30)
    b.box((0,10.91,-18.54),(6.79,.31,4.79),'marble')
    b.box((0,11.07,-18.54),(6.99,.11,4.95),'gold')
    def point(a,y,r):
        return r*cos(a),y,-18.54+.792*r*sin(a)
    profile=[(11.12,3.57),(11.24,3.74),(11.34,3.65),(11.53,3.51),(11.75,3.44),
             (12.09,3.36),(12.49,3.15),(12.91,2.76),(13.21,2.22),
             (13.48,1.62),(13.71,.72),(13.91,.068)]
    for j,((y,r),(top,t)) in enumerate(zip(profile,profile[1:])):
        for i in range(48):
            a,c=tau*i/48,tau*(i+1)/48
            b.quad(point(a,y,r),point(a,top,t),point(c,top,t),point(c,y,r),
                   'gold' if j in (1,4) else 'marble')
            if i%6==0 and j>=4:
                b.tube(point(a,y,r+.01),point(a,top,t+.01),.062,.046,'gold',6)
    for i in range(12):
        a=tau*i/12
        start=point(a,11.65,3.52)
        peak=point(a,13.87 if i%3==0 else 13.21,3.46)
        b.tube(start,peak,.42,.021,'marble',6)
        b.tube(peak,(peak[0],peak[1]+.175,peak[2]),.094,.013,'gold',6)
        b.tube(point(a,11.95,3.61),point(a,11.95,3.927),.202,.165,'gold',8)
        b.tube(point(a,11.95,3.91),point(a,11.95,4.07),.134,.066,'jewel',6)
    b.tube((0,13.7,-18.54),(0,14.45,-18.54),.31,.017,'gold',8)


def slab(b,center,size,mat,bevel=.027):
    """Solid block with a narrow change of normal at the worn edges."""
    x,y,z=center
    w,h,d=(v*.5 for v in size)
    def rim(v,inset):
        a,c=w-inset,d-inset
        k=bevel*.86
        return [(x+u,y+v,z+t) for u,t in
                [(-a+k,-c),(-a,-c+k),(-a,c-k),(-a+k,c),(a-k,c),(a,c-k),(a,-c+k),(a-k,-c)]]
    rings=[rim(-h,bevel),rim(-h+bevel,0),rim(h-bevel,0),rim(h,bevel)]
    for lo,hi in zip(rings,rings[1:]):
        for j in range(8):
            b.quad(lo[j-1],lo[j],hi[j],hi[j-1],mat)
    b.face(rings[-1],mat)
    b.face(rings[0][::-1],mat)


def dais(b,emblem):
    for j in range(13):
        # The first tread carries the Steward. Leave a broad platform
        # at the top for the entire throne and all four feet of the canopy.
        back=-21.76
        front=-11.4 if j==0 else -12.95-(j-1)*.295
        w,d=13.8-j*.41,front-back
        z,y=(back+front)*.5,1.03+j*.245
        b.box((0,y,z),(w,.25,d),'marble')
        b.box((0,y+.06,z+d*.5), (w+.07,.069,.095),'marble',shade=.84)
    # No textiles. The tree and its setting are part of the wall.
    b.box((0,12.38,-21.53),(13.86,23,.26),'basalt')
    for sign in (-1,1):
        for edge in (6.6,6.85):
            b.box((sign*edge,12.34,-21.34),(.084,22.76,.08),'gold')
        for x in (5.87,6.28):
            b.box((sign*x,10.54,-21.34),(.24,14.12,.36),'marble')
    b.arch((0,17.52,-21.24),12.36,0,.31,.3,0,'gold',40)
    b.arch((0,17.52,-21.24),11.76,0,.29,.32,0,'marble',40)
    flowering_tree(b)
    canopy(b)
    for ground,z,w,height,h,mat in [(4.095,-18.2,2.42,4.33,.91,'marble'),
                                     (1.155,-12.18,1.32,1.89,.647,'basalt')]:
        slab(b,(0,ground+h*.5,z),(w,h,w*.8),mat,.039)
        slab(b,(0,ground+(height+h)*.5,z-w*.36),(w,height-h,.25),mat)
        for side in (-1,1):
            slab(b,(w*.43*side,ground+h+.171,z+w*.065),(.21,.342,w*.67),mat)
    # Decorate only the king's seat. The lower chair is plain black stone.
    for side in (-1,1):
        x=side*.96
        b.tube((x,5.13,-18.96),(x,8.65,-18.96),.148,.104,'gold',12)
        b.tube((x,8.65,-18.96),(x,9.32,-18.96),.19,.01,'gold',8)
    # Seat the inlaid panel and the edging in the high back.
    slab(b,(0,6.64,-18.838),(1.85,3.19,.31),'marble')
    slab(b,(0,6.64,-18.69),(1.61,3.16,.17),'basalt')
    for side in (-1,1):
        for x in (.766,.813):
            b.tube((side*x,5.213,-18.607),(side*x,8.157,-18.607),.023,.023,'gold',8)
    b.arch((0,7.383,-18.605),1.525,0,.061,.058,0,'gold',24)
    for i in range(7):
        a=tau*(i+1)/16
        x,y=.671*cos(a),7.387+.671*sin(a)
        b.tube((x,y,-18.625),(x,y,-18.55),.063,.047,'gold',8)
        b.tube((x,y,-18.556),(x,y,-18.52),.043,.023,'jewel',7)
    emblem(b,5.93,-18.6,.262)
    slab(b,(0,5.104,-18.064),(1.87,.213,1.498),'basalt')
