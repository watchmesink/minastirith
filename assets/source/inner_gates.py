"""Gates II to VI, seen both from the landing and from the higher street.

The book fixes the alternation and the passage of a mounted visitor. The
separate courses of the round arch, timber doors, lamps, chambers and
roof types belong to this reconstruction. Dimensions in local metres.
+Z faces the landing. The centre of the road is X = 0.
"""
from math import pi, sqrt, cos, sin, tau

from citadel import arched_wall, facing
from street import lantern
from threshold import shaft, star

FRONT, REAR = .6, -9.
HALF, SPRING = 3.2, 4.6
PIVOT, HINGE = -4.07, 3.015
LATCH = HINGE-.012
CHAMBER = (-7.593, -3.71)
CEILING = 8.06
ROOT = .105
TOP = (0, 15.12, 15.91, 17.09, 14.73, 16.28)
# Each entry gives the roof seen from the north and from the south.
PROFILES = ((), ('walk','walk'), ('hood','walk'), ('loggia','hood'),
            ('walk','loggia'), ('loggia','terrace'))


def head(u):
    return SPRING + sqrt(max(0.,LATCH**2 - (LATCH-u)**2))


def folded(b, side, collision=False):
    """One leaf folded into a higher bay between two transverse vaults.
    The leading stile of a round-topped door needs more room to swing
    than the low haunches of a barrel vault allow.
    """
    def at(u,y,d=0.):
        return side*(HINGE+d),y,PIVOT-u
    def plank(a,c,depth,mat,tone):
        for sign in (-1,1):
            f=depth*sign
            facing(b,[at(a,ROOT,f),at(c,ROOT,f),at(c,head(c),f),at(a,head(a),f)],
                   mat,at(0,0,10*sign),tone)
        for y,v,r in [(head(a),head(c),15),(ROOT,ROOT,-8)]:
            facing(b,[at(a,y,-depth),at(c,v,-depth),at(c,v,depth),at(a,y,depth)],
                   mat,at(0,r),tone)
        for u,s in [(a,-1),(c,1)]:
            facing(b,[at(u,ROOT,-depth),at(u,ROOT,depth),at(u,head(u),depth),at(u,head(u),-depth)],
                   mat,at(u+10*s,1),tone)
    if collision:
        for i in range(8):
            plank(LATCH*i/8,LATCH*(i+1)/8,.179,'wood',1.)
        return
    # Planks are cut to the arc. Recessed joins rest on a continuous back.
    boards=17
    for k in range(boards):
        a,c=LATCH*k/boards,LATCH*(k+1)/boards
        plank(a,c,.115,'wood',.72+.059*((k*55+side)%7))
        b.tube(at(a,ROOT,-.116),at(a,head(a),-.116),.009,.009,'dark',4)
        b.tube(at(a,head(a)),at(c,head(c)),.127,.127,'metal',8)
        b.tube(at(a,head(a)-.148,-.119),at(c,head(c)-.148,-.119),.024,.024,'patina',5)
    b.box(at(LATCH-.074,(head(LATCH)+ROOT)/2),(.279,head(LATCH)-ROOT,.148),'metal')
    b.box(at(LATCH/2,SPRING+.08),(.26,.119,LATCH),'metal')
    for y in (.435,1.69,3.17,4.21):
        b.box(at(LATCH*.5,y,-.127),(.047,.161,LATCH),'metal')
        for j in range(9):
            u=.32+j*.307
            b.tube(at(u,y,-.149),at(u,y,-.186),.043,.027,'patina',6)
        for s in (-1,1):
            b.tube(at(1.89,y,-.151),at(2.48,y+s*.241,-.144),.065,.036,'metal',5)
            b.tube(at(2.48,y+s*.241,-.149),at(2.48,y+s*.241,-.188),.053,.028,'gold',6,.68)
    u=LATCH-.327
    b.box(at(u,1.28,-.127),(.112,.313,.207),'metal')
    b.tube(at(u,1.33,-.161),at(u,1.33,-.273),.073,.049,'patina',8)
    def ring(a):
        return at(u+cos(a)*.163,1.193+sin(a)*.163,-.242)
    for j in range(16):
        b.tube(ring(tau*j/16),ring(tau*(j+1)/16),.024,.024,'metal',6)


def pintles(b,side):
    """The immobile pin and its shoes are let into the stone pier."""
    x=side*HINGE
    b.tube((x,ROOT,PIVOT),(x,SPRING+.15,PIVOT),.148,.148,'metal',12)
    for y in (.435,1.69,3.17,4.21):
        b.box((x+side*.248,y,PIVOT),(.224,.208,.294),'metal')
        b.tube((x,y-.162,PIVOT),(x,y+.162,PIVOT),.171,.171,'patina',12)


def vault(b, transform, collision=False):
    """Continuous vault with a high square bay for the two high leaves."""
    start,end=CHAMBER
    for rear,front in ((REAR,start),(end,FRONT)):
        arched_wall(b,transform,(0,0,front),0,HALF*2,12.41,front-rear,
                    HALF*2,SPRING,'stone',0,16 if collision else 28)
    b.box((0,(12.41+CEILING)/2,(start+end)/2),
          (HALF*2,12.41-CEILING,end-start),'stone')
    for side in (-1,1):
        folded(b,side,collision)
        if not collision:pintles(b,side)
    if collision:return
    for z in (-8.685,-7.872,-3.271,-1.417,.029):
        b.arch((0,0,z),6.157,SPRING,.15,.231,0,'trim',24)
        for s in (-1,1):
            b.box((s*3.155,2.32,z),(.153,4.65,.231),'trim')
            b.box((s*3.111,SPRING-.094,z),(.249,.199,.381),'trim')
    for y,w,d in [(12.39,.19,.34),(12.547,.1,.45)]:
        b.box((0,y,-4.2),(6.5,w,9.6+d),'trim')
    b.box((0,12.658,-4.2),(6.71,.165,10.23),'paving')
    for side in (-1,1):
        z=FRONT+.14 if side==1 else REAR-.12
        b.box((0,13.136,z),(6.76,.826,.773),'stone')
        b.box((0,13.578,z),(6.788,.117,.889),'trim')
        for j in (-1,0,1):
            b.box((2.262*j,14.059,z),(1.047,.913,.69),'stone')
            b.box((2.262*j,14.542,z),(1.139,.121,.796),'trim')


def archivolt(b, outer):
    """Radiating blocks and a recessed quirk below the drip mould."""
    def at(a,r,z):
        return r*cos(a), SPRING+r*sin(a), z
    count=29 if outer else 23
    for i in range(count):
        a,c=(i+.008)*pi/count,(i+.992)*pi/count
        key=i==count//2
        high=4.162 if key else 3.893
        depth=.372 if key else .246+((i*7)%4)*.012
        inner=HALF-.026 if key else HALF+.017
        p=[at(a,inner,depth),at(a,high,depth),at(c,high,depth),at(c,inner,depth)]
        q=[(x,y,-.054) for x,y,z in p]
        b.face(p,'trim',1. if key else .871+.032*((i*17)%5))
        for j in range(4):
            b.quad(q[j-1],q[j],p[j],p[j-1],'stone',.892)
    for r,t,z,d,mat in ((3.129,.107,.093,.26,'stone'),(3.227,.064,.277,.153,'trim'),
                         (3.872,.137,.111,.256,'stone'),(3.962,.079,.252,.084,'trim')):
        b.arch((0,0,z),r*2,SPRING,t,d,0,mat,count)
    for sign in (-1,1):
        x=sign*3.608
        b.box((x,2.27,.091),(.793,4.535,.29),'stone')
        b.box((x,.325,.16),(.884,.641,.49),'stone')
        b.box((x,.674,.17),(.938,.15,.625),'trim')
        shaft(b,x,.278,.749,4.34,.194)
        b.box((x,4.402,.111),(.965,.139,.74),'stone')
        b.box((x,4.543,.145),(1.021,.144,.819),'trim')
    star(b,0,8.109,.377,.325,'patina')
    # Projecting weather hood with brackets of receding depth.
    for i in range(-3,4):
        x=i*.988
        for j in range(3):
            b.box((x,10.12+.227*j,.174+.082*j),(.338+.079*j,.232,.41+.183*j),
                  'trim' if j==1 else 'stone')
    for y,h,w,d,m in ((10.762,.18,7.453,1.577,'trim'),(11.247,.802,7.292,1.451,'stone'),
                      (11.719,.157,7.569,1.685,'trim'),(11.957,.319,7.52,1.607,'stone'),
                      (12.226,.222,7.732,1.748,'trim')):
        b.box((0,y,.01),(w,h,d),m)
    for j in (-2,-1,0,1,2):
        b.box((j*1.26,11.244,.758),(.149,.55,.097),'dark')
        b.box((j*1.26,11.531,.792),(.313,.072,.154),'trim')


def badge(b,level):
    """A pierced bronze roundel. The repeated number of principal rays is
    a wayfinding convention of the model, independent of heraldry.
    """
    y=9.269
    for a,c,r,r1,mat in ((-.04,.112,.686,.754,'stone'),(.109,.219,.754,.654,'trim'),
                          (.204,.247,.591,.529,'metal')):
        b.tube((0,y,a),(0,y,c),r,r1,mat,22)
    star(b,0,y,.256,.225,'gold')
    for j in range(level):
        a=tau*j/level+pi/2
        x,h=.381*cos(a),y+.381*sin(a)
        star(b,x,h,.254,.11,'patina')


def suspended(b,x,y,day=False):
    # A wrought bracket, chain and jointed links support a hexagonal
    # light. The joints attach to the cap clear of the glass.
    b.box((x,y+.637,.083),(.224,.776,.133),'metal')
    b.tube((x,y+.868,.137),(x,y+.868,.973),.046,.035,'metal',7)
    b.tube((x,y+.372,.133),(x,y+.868,.651),.046,.046,'metal',6)
    for j in range(3):
        b.tube((x,y+.89-.124*j,.866),(x,y+.739-.124*j,.866),.018,.02,'gold',5)
    lantern(b,x,y,.866,.276,day)


def doorway(b,i,outer,lights):
    archivolt(b,outer)
    badge(b,i+1)
    if lights:
        for side in (-1,1):
            suspended(b,4.418*side,3.514,not outer and i==5)


def tent(b,top,base,height,material='roof'):
    """Sloping weather roof and raised standing seams on four hips."""
    x,z=base
    b.box((x,top-.082,z),(8.863,.179,9.953),'patina')
    eaves=[(x+4.539*u,top,z+5.034*v) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
    ridge=[(x,top+height,z+v*1.118) for v in (-1,1)]
    for j,p in enumerate(eaves):
        r=ridge[j//2]
        q=eaves[j-1]
        if j%2:
            b.face([q,r,p],material)
        else:
            b.face([q,ridge[1-j//2],r,p],material)
        b.tube(p,r,.112,.096,'patina',7)
    b.tube(*ridge,.145,.145,'patina',7)
    for p in ridge:
        b.tube(p,(p[0],p[1]+.637,p[2]),.176,.047,'metal',6)


def parapet(b,x,z,y):
    for j in range(4):
        plane=j%2==0
        n=5 if plane else 4
        length=8.82 if plane else 8.462
        side=1 if j<2 else -1
        def cap(u,h,w,dy,d,m):
            p=(x+u,y+h,z+side*4.681) if plane else (x+side*4.018,y+h,z+u)
            b.box(p,(w,dy,d),m,0 if plane else pi/2)
        cap(0,.351,length,.717,.791,'stone')
        cap(0,.739,length+.032,.142,.829,'trim')
        for k in range(n):
            u=(k-(n-1)*.5)*(1.943 if plane else 2.19)
            cap(u,1.288,1.007,.985,.646,'stone')
            cap(u,1.811,1.094,.134,.752,'trim')


def lookout(b,transform,x,z,top):
    # Through arches preserve the view in both directions. The upper
    # corners of the arcade meet on four solid piers.
    h=3.73
    for side in (-1,1):
        for j in range(3):
            u=(j-1)*2.55
            for origin,yaw in [((x+u,top,z+4.462*side),0 if side>0 else pi),
                               ((x+3.824*side,top,z+u),pi/2*side)]:
                arched_wall(b,transform,origin,yaw,2.55,h,.579,1.765,2.088,'stone',0,10)
                b.arch(origin,1.766,2.088,.164,.186,yaw,'trim',10)
        for sx in (-1,1):
            b.box((x+sx*3.541,top+h*.5,z+side*3.973),(.78,h,.981),'stone')
        b.box((x,top+.333,z+side*4.095),(7.33,.688,.304),'stone')
        b.box((x,top+.732,z+side*4.095),(7.454,.111,.41),'trim')
        b.box((x+side*3.615,top+.333,z),(.325,.69,8.4),'stone')
        b.box((x+side*3.615,top+.732,z),(.423,.119,8.465),'trim')
    b.box((x,top+h-.02,z),(8.164,.39,9.184),'stone')
    b.box((x,top+h+.204,z),(8.63,.114,9.58),'trim')
    tent(b,top+h+.4,(x,z),2.874,'verdigris')


def tower(b,solid,transform,facade,i,side):
    x,z=side*7.4,(FRONT+REAR)/2
    profile=PROFILES[i][0 if side>0 else 1]
    # The two windows of the eastern sickroom must see the morning
    # plain. A lower parapet over the southern pier leaves both clear.
    terrace=profile=='terrace'
    top=13.27 if terrace else TOP[i]
    height=top-.356
    solid.box((x,height*.5,z),(8.4,height,9.6),'stone')
    for sign in (-1,1):
        rear=sign<0
        openings=[]
        if rear:openings.append((-.936,.936,.309,3.579,'oak'))
        else:openings.append((-.221,.221,2.51,4.116,'dark'))
        # The lower interior passage is uninterrupted up to the entrance.
        for k in (-1,1):
            openings.append((k*1.5-.307,k*1.5+.307,6.093,8.108,'dark'))
        for j in range(2 if i%2 else 3):
            u=(j-(1 if i%2==0 else .5))*(1.807 if i%2==0 else 2.16)
            sill,crown=(9.816,11.758) if terrace else (top-4.925,top-2.29)
            openings.append((u-.613,u+.613,sill,crown,'glow' if (i+j+side)%4==0 else 'dark'))
        front=FRONT if not rear else REAR
        facade(b,8.4,height,(x,0,front),0 if sign>0 else pi,openings,arched=True)
        if rear:
            b.box((x,.131,front-.178),(2.64,.204,.559),'paving')
            b.box((x,.273,front-.081),(2.464,.119,.379),'paving')
        for j in range(-3,4):
            for k in range(2):
                b.box((x+j*1.239,height-.421+.202*k,front+sign*(.088+.062*k)),
                      (.332+.072*k,.217,.266+.133*k),'trim')
    # Passage flank and side return. Keep the wall walk clear of the
    # reveals on the upper floor.
    b.box((x-side*4.16,height*.5,z),(.08,height,9.6),'stone')
    from circles import WALL_H, WALL_WALK, RADII
    walk=WALL_H[i]+WALL_WALK
    # The walk follows a circle, the tower is square. Offset each door
    # to the actual landing, allowing for the sagitta of the wall.
    dz=((RADII[i]-2.13)**2-11.6**2)**.5-RADII[i]
    door=side*(z-dz)
    lights=[(2.24*side-.413,2.24*side+.413,5.44,7.82,'dark'),
            (door-.825,door+.825,walk+.085,walk+3.09,'oak')]
    for j in (0,1):
        u=side*(.4+j*2.23)
        lights.append((u-.567,u+.567,max(9.73,top-3.94),top-1.757,'dark'))
    facade(b,9.6,height,(x+side*4.2,0,z),side*pi/2,lights,arched=True)
    b.box((x+side*4.49,walk+.013,dz),(.793,.122,2.11),'trim')
    for sign in (-1,1):
        u=x+side*3.851
        v=.448 if sign==1 else REAR+.117
        # Tapered corner shafts and set-back base blocks.
        for k in range(3):
            b.box((u,.329+.628*k,v+sign*(.183-.035*k)),(1.264-k*.147,.621,.958-k*.077),'stone',0,.85+.06*k)
        b.box((u,(height+1.49)/2,v),(.687,height-2.08,.913),'stone')
        b.box((u,height-.715,v),(.971,.224,.958),'trim')
    for y,h,extra,m in [(4.97,.116,.22,'trim'),(5.171,.245,.12,'stone'),
                         (walk-.163,.23,.297,'trim'),(walk-.049,.094,.189,'stone'),
                         (height-.111,.241,.41,'stone'),(height+.095,.213,.632,'trim'),
                         (height+.231,.126,.83,'stone')]:
        b.box((x,y,z),(8.4+extra,h,9.6+extra),m)
    b.box((x,top-.071,z),(9.088,.142,10.036),'paving')
    solid.box((x,top-.222,z),(9.04,.446,10.032),'stone')
    if profile=='walk' or terrace:
        parapet(b,x,z,top)
        for sign in (-1,1):
            solid.box((x,top+.395,z+sign*4.681),(8.82,.802,.78),'stone')
            solid.box((x+sign*4.018,top+.395,z),(.78,.802,8.47),'stone')
    else:
        crown=type(b)()
        if profile=='hood':tent(crown,top+.119,(x,z),4.316)
        else:lookout(crown,transform,x,z,top)
        b.append(crown)
        solid.append(crown)
    if profile=='walk' or terrace:
        for sign in (-1,1):
            for k in range(-2,3):
                solid.box((x+k*1.943,top+1.311,z+sign*4.681),(1.07,1.05,.739),'stone')
            for k in (-1.5,-.5,.5,1.5):
                solid.box((x+sign*4.018,top+1.311,z+k*2.19),(.739,1.05,1.07),'stone')


def build(Batch, transform, facade, i, lights=True):
    b,solid=Batch(),Batch()
    vault(b,transform)
    vault(solid,transform,True)
    for side in (-1,1):
        tower(b,solid,transform,facade,i,side)
        face=Batch()
        doorway(face,i,side==1,lights)
        b.append(face,(0,0,FRONT if side>0 else REAR),0 if side>0 else pi)
        z=FRONT if side>0 else REAR
        for s in (-1,1):
            solid.box((s*3.612,2.319,z+side*.162),(.844,4.637,.618),'stone')
    return b,solid
