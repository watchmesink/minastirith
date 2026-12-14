"""Outward face and wall walk of the first circle, Book V, chapter 4.

The polished dark outer skin is described. Dark parapets, pale upper
returns, dressed coping stones and the tower profiles are inferred.
The long axis of a tower runs across the walk, +Z towards the fields.
"""
from math import pi

from citadel import arched_wall
from tracery import leaf


DARK='wall_dark'
WALK=16.28


def course(b,start,end,mat=DARK,tone=1):
    """Vertical transition between two octagonal courses."""
    def rim(row):
        y,w,d,back,cut=row
        return [(x,y,z) for x,z in ((-w+cut,back),(w-cut,back),(w,back+cut),
                (w,d-cut),(w-cut,d),(-w+cut,d),(-w,d-cut),(-w,back+cut))]
    foot,head=rim(start),rim(end)
    for j in range(8):
        b.quad(foot[j-1],head[j-1],head[j],foot[j],mat,tone)
    return foot,head


def tower_light(b,x,y,z,scale,arch=False):
    """A narrow recessed opening with a chamfer on three sides."""
    w,h=.138*scale,.887*scale
    def rim(extra,front):
        a=w+extra
        return [(x+u,y+v,z+front) for u,v in
                ((-a,-h-extra),(a,-h-extra),(a,h),(.61*a,h+.74*a),
                 (0,h+1.03*a),(-.61*a,h+.74*a),(-a,h))]
    inner,lip,surround = rim(0,.015),rim(.082,.127),rim(.157,.121)
    b.face(inner,'dark',.366)
    for j in range(7):
        b.quad(inner[j-1],lip[j-1],lip[j],inner[j],DARK,.61)
        b.quad(surround[j-1],surround[j],lip[j],lip[j-1],'trim' if arch else DARK,.703)
    # Small sill of the same stone. Keep even the narrow lights on a
    # separate plane from the long exterior face below the cornice.
    b.box((x,y-h-.139,z+.06),(2*w+.45,.118,.217),DARK,shade=.85)
    if arch:
        b.arch((x,y+h,z+.109),2*w,0,.176,.19,0,'trim',7)
        for side in (-1,1):
            b.box((x+side*(w+.082),y,z+.097),(.156,h*2,.165),'stone',shade=.84)


def hatch(b,x,y,z,kind):
    """The stair emerges under a shutter behind the parapet."""
    for side in (-1,1):
        b.box((x+side*.753,y+.14,z),(.143,.28,1.853),'stone')
        b.box((x,y+.14,z+side*.851),(1.398,.28,.148),'stone')
    for j in range(7):
        b.box((x+(j-3)*.198,y+.195,z),(.191,.166,1.576),'wood',shade=.719+.081*(j%3))
    for sign in (-1,1):
        b.box((x,y+.289,z+sign*.511),(1.358,.056,.096),'metal')
        b.tube((x-.687,y+.291,z+sign*.51-.123),(x-.687,y+.291,z+sign*.51+.123),
               .047,.047,'metal',7)
    b.box((x+.48,y+.322,z),(.104,.09,.218),'metal')
    if kind!=2:
        return
    # A modest slate hood on four stiles, only on some of the towers.
    high=y+2.341
    for sign in (-1,1):
        for side in (-1,1):
            b.box((x+side*.76,y+1.21,z+sign*.813),(.154,2.312,.16),'wood')
        b.box((x,high-.085,z+sign*.813),(1.88,.196,.211),'wood')
        p=(x-1.135,high-.028,z+sign*1.211)
        q=(x+1.135,high-.028,z+sign*1.211)
        r=(x+1.135,high+.802,z)
        s=(x-1.135,high+.802,z)
        corners=[p,q,r,s]
        b.face(corners if sign>0 else corners[::-1],'roof')
        b.face([(u,v-.056,w) for u,v,w in (corners[::-1] if sign>0 else corners)],'wood')
        b.box((x,high-.093,z+sign*1.207),(2.31,.157,.105),'wood')
        for point,apex in ((p,s),(q,r)):
            b.tube(point,apex,.074,.073,'metal',5)
    b.box((x,high+.81,z),(2.37,.113,.177),'metal')


def walk_door(b,transform,soffit,j):
    """Access from the wall walk. Sill at WALK, facing back into the city."""
    origin = (0,WALK,-2.931)
    arched_wall(b,transform,origin,pi,8.419,soffit-WALK,.619,
                1.591,2.456,'stone',steps=12,soffit='trim')
    leaf(b,transform,origin,pi,2.456,.795,.397,fan=j%3!=1,shade=.86)
    b.arch((0,WALK,-3.031),1.593,2.456,.291,.243,pi,'trim',12)
    for s in (-1,1):
        x=s*.941
        b.box((x,WALK+1.236,-3.027),(.29,2.458,.293),'trim')
        b.box((x,WALK+2.396,-3.037),(.395,.21,.391),'trim')
        b.box((x,WALK+.201,-3.044),(.378,.402,.34),'stone')
        b.box((s*3.948,WALK+1.996,-2.952),(.42,4.011,.414),'stone')
        b.box((s*2.608,WALK+1.62,-2.965),(.477,1.832,.11),'dark')
        b.box((s*2.608,WALK+.672,-3.014),(.729,.172,.19),'trim')
        b.box((s*2.608,WALK+2.56,-3.01),(.744,.156,.171),'trim')


def tower(Batch,transform,j):
    b,solid=Batch(),Batch()
    top=21.5+(.41,0.,.94,.175)[abs(j)%4]
    deck=top+.54
    body=[(-3,4.998,3.358,-2.901,.492),(.92,4.944,3.315,-2.91,.46),
          (1.174,4.777,3.101,-2.859,.368),(1.276,4.807,3.163,-2.886,.384),
          (1.424,4.807,3.163,-2.886,.394),(1.548,4.633,3.044,-2.786,.314),
          (4.786,4.52,2.9,-2.71,.26),(WALK-.41,4.52,2.9,-2.71,.26),
          (WALK,4.52,2.9,-2.354,.26),(top-.439,4.52,2.9,-2.354,.26)]
    for i,(u,v) in enumerate(zip(body,body[1:])):
        foot,cap=course(b,u,v,tone=.84 if i<5 else 1.)
        if i==0:b.face(foot,DARK)
    for y in (8.974,15.027):
        course(b,(y,4.501,2.872,-2.67,.26),(y+.183,4.619,3.061,-2.725,.3),DARK,.92)
        course(b,(y+.183,4.619,3.061,-2.725,.3),(y+.344,4.504,2.889,-2.688,.26),DARK,1.084)
    for sign in (-1,1):
        for y in (5.76,12.316):
            tower_light(b,sign*2.268,y,2.9,1.09)
            side=Batch()
            tower_light(side,0,y,0,.813)
            b.append(side,(sign*4.52,0,1.221),sign*pi/2)
        tower_light(b,sign*(2.78 if j%2 else 2.59),18.177,2.9,1.32,True)
        for x in (3.91,1.382):
            b.box((sign*x,top-.886,3.068),(.635,.751,.638),'trim',shade=.9)
            b.box((sign*x,top-1.432,2.979),(.47,.383,.415),'stone')
    # The pale interior return closes the shell only behind the door.
    # Cut back the overlapping core there, leaving the walk unobstructed.
    walk_door(b,transform,top-.476,j)
    top_rows=[(top-.6,4.515,2.897,-2.761,.261),(top-.419,4.681,3.192,-3.003,.216),
              (top-.334,4.703,3.209,-3.039,.216),(top-.157,4.984,3.43,-3.204,.278),
              (top+.047,5.016,3.442,-3.22,.279),(top+.138,4.924,3.364,-3.14,.266),
              (deck-.156,5.022,3.452,-3.24,.296),(deck,5.06,3.487,-3.276,.304)]
    for i,(a,c) in enumerate(zip(top_rows,top_rows[1:])):
        _,cap=course(b,a,c,'trim' if i in (0,2,3,6) else DARK)
    b.face(cap[::-1],'paving',1.019)
    solid.box((0,(deck-3)*.5,.044),(9.109,deck+3,5.861),DARK)
    solid.box((0,deck-.439,.09),(10.066,.876,6.717),'trim')
    # A continuous parapet on all four sides. The tops of the merlons
    # are separately coped. The deck can be seen from the houses above.
    for side in (-1,1):
        for x,z,w,d,n in ((0,.105+side*2.997,9.981,.573,5),(side*4.679,.105,.558,5.501,2)):
            b.box((x,deck+.371,z),(w,.765,d),DARK)
            b.box((x,deck+.761,z),(w+.039,.145,d+.035),'trim',shade=.815)
            solid.box((x,deck+.426,z),(w,.858,d),'stone')
            for i in range(n):
                t=(i-(n-1)*.5)*(2.133 if w>d else 2.449)
                a,c=(x+t,z) if w>d else (x,z+t)
                u,v=(1.09,.603) if w>d else (.601,.971)
                b.box((a,deck+1.189,c),(u,.906,v),DARK)
                b.box((a,deck+1.67,c),(u+.064,.113,v+.062),DARK,shade=1.14)
                solid.box((a,deck+1.238,c),(u,1.024,v),DARK)
    side=1 if j%2 else -1
    hatch(b,side*2.76,deck,-1.343,abs(j)%4)
    if abs(j)%4==2:
        solid.box((side*2.76,deck+1.26,-1.343),(2.28,2.52,2.37),'stone')
    solid.box((side*2.76,deck+.136,-1.343),(1.61,.288,1.86),'stone')
    return b,solid,deck
