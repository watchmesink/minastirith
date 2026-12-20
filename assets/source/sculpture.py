"""Stone ancestors in the Tower Hall, the Silent Street and the east gate.

Static, metre-scale drapery, folded arms and winged crowns. The face studies are
reduced independently of runtime crowds by scripts/portraits.mjs. Only their
shapes are used. The people represented by these images are conjectural.
"""
from functools import lru_cache
import json
from math import sin, cos, tau, hypot
from pathlib import Path


@lru_cache(maxsize=1)
def studies():
    return json.loads(Path(__file__).with_name("reliefs.json").read_text())


def carving(b,points,shade,n=8):
    """Unbroken tapered round cut with a parallel-transported section."""
    def unit(v):
        return tuple(k/hypot(*v) for k in v)
    def cross(p,q):
        return (p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0])
    axis=previous=None
    for i,(x,y,z,r) in enumerate(points):
        start,end=points[max(0,i-1)],points[min(i+1,len(points)-1)]
        t=unit([end[k]-start[k] for k in range(3)])
        if axis is None:axis=(1,0,0) if abs(t[0])<.8 else (0,1,0)
        tangent=unit(cross(t,axis))
        axis=cross(tangent,t)
        ring=[]
        for j in range(n):
            c,d=r*cos(tau*j/n),r*sin(tau*j/n)
            ring.append(tuple(v+c*axis[k]+d*tangent[k] for k,v in enumerate((x,y,z))))
        if previous:
            for j in range(n):
                b.quad(previous[j-1],previous[j],ring[j],ring[j-1],'trim',shade)
        else:b.face(ring[::-1],'trim',shade)
        previous=ring
    b.face(previous,'trim',shade)


def winged_crown(b):
    """Sculpted in stone. Outline after Tolkien's sketch for Rhona Beare.

    From the side the white crown leans back. Seen head-on it narrows to
    one light above a winged band with seven studs (The King of Gondor).
    """
    previous=None
    n=32
    def course(y,w,d,shift,tip=0,shade=.96):
        nonlocal previous
        ring=[]
        for i in range(n):
            a=i*tau/n
            # The lower rim dips to a small point between the eyes.
            ring.append((sin(a)*w,y-tip*max(0,1-min(i,n-i)/3)**1.8,shift+d*cos(a)))
        if previous:
            for j in range(n):
                b.quad(previous[j-1],previous[j],ring[j],ring[j-1],'trim',shade)
        else:b.face(ring[::-1],'trim',.72)
        previous=ring
    course(1.666,.116,.126,.006,.022)
    course(1.672,.119,.13,.006,.022,.77)
    course(1.693,.119,.131,.005,.012)
    course(1.696,.122,.133,.005,.011,.84)
    course(1.703,.122,.133,.005,.009)
    course(1.703,.111,.126,.004)
    course(1.755,.108,.117,-.007)
    course(1.82,.092,.096,-.025)
    course(1.823,.096,.099,-.025,shade=.81)
    course(1.83,.093,.097,-.027)
    course(1.832,.088,.093,-.028)
    course(1.915,.049,.055,-.048)
    course(1.993,.008,.012,-.072)
    b.face(previous,'trim')
    b.tube((0,1.979,-.068),(0,1.99,-.072),.017,.021,'trim',10,.75)
    b.tube((0,1.99,-.072),(0,2.006,-.076),.021,.016,'trim',10)
    b.tube((0,2.006,-.076),(0,2.014,-.078),.016,.003,'trim',10)
    for i in range(7):
        a=i*tau/7
        def mount(r):
            return (sin(a)*(.118+r),1.681-.016*(i==0),.006+cos(a)*(.131+r))
        b.tube(mount(-.004),mount(.006),.016,.017,'trim',10,.72)
        b.tube(mount(.006),mount(.015),.014,.008,'trim',8,1.)
    # Swept vanes on the sides have a curved, rising leading edge.
    for side in (-1,1):
        def feather(t,j):
            v=1-t
            return (side*(.064+.148*t+.019*sin(t*3.14)+.003*j*sin(t*3.14)),
                    1.718+.052*t+.1*t**5-.017*j+.011*j*v**2,
                    .102-.276*t-.027*sin(t*3.14)+.012*j*t,
                    .003+.013*(1-t**7)-.005*v**6)
        for j in range(5):
            carving(b,[feather(k/12,j) for k in range(13)],.992-.029*j,8)
        # The seven mounts stand proud of the vanes at the forehead.
        # Close cheek pieces continue down from the band below the wings.
        p=(side*.089,1.667,.014)
        for y,x,z,r,t in [(1.628,.089,.002,.033,.026),(1.569,.088,-.012,.026,.029),
                          (1.508,.087,.017,.029,.029),(1.504,.084,.046,.029,.004)]:
            q=(side*x,y,z)
            b.tube(p,q,r,t,'trim',10,.923)
            p=q


def head(b, turn, variant=0, crown=True, *, resting=False):
    """Hair, diadem and carving in the frame of a 1.74 m standing figure."""
    mesh=studies()['bearded' if variant%2 and variant%3!=1 else 'clean']
    pivot=1.595
    def place(x,y,z):
        return x*.000105,pivot+(y*.0001-pivot)*1.062,z*.000105
    vertices=[place(*p) for p in mesh['vertices']]
    faces=mesh['faces']
    part=type(b)()
    for j in range(0,len(faces),3):
        v=[vertices[faces[j+i]] for i in range(3)]
        part.face(v,'trim',.963)
    # Carved locks at the temples turn down over the shoulder.
    for side in (-1,1):
        for j in range(5):
            def lock(t):
                x=.079-.0022*j*j+.032*t+.008*sin(7*t-j*.96)
                z=.021-.024*j+.017*sin(5*t+j*.6)
                return (side*x,1.677-(.253+j*.006)*t,z,.006+.014*sin(t*3.14)+.007*(1-t**7))
            carving(part,[lock(k/9) for k in range(10)],.883+.018*cos(j*4.81))
        # Recessed eyelids follow the broad plane of the brow.
        carving(part,[(side*.009,1.632,.127,.003),(side*.028,1.637,.13,.0064),
                      (side*.044,1.637,.123,.006),(side*.059,1.632,.112,.0047),
                      (side*.068,1.626,.1,.0014)],.89)
        if resting:
            carving(part,[(side*.015,1.615,.119,.001),(side*.028,1.61,.124,.0027),
                          (side*.043,1.609,.122,.003),(side*.059,1.614,.11,.001)],.708)
        else:
            carving(part,[(side*.018,1.612,.121,.001),(side*.03,1.618,.124,.0023),
                          (side*.041,1.618,.122,.0027),(side*.056,1.612,.113,.001)],.682)
            part.tube((side*.036,1.613,.108),(side*.036,1.613,.122),.006,.0036,'trim',8,.657)
    if variant%3==1:
        # The lower lip remains in relief. Flute the beard on one connected
        # surface with a slightly parted, swept tip.
        last=None
        for j in range(14):
            t=j/13
            row=[]
            for k in range(31):
                u=(k-15)/15
                width=.022+.065*(1-(1-t)**1.25)
                x=u*width
                y=1.422+.093*t+(.036+.046*t)*abs(u)**1.68+.009*(1-t)*cos(u*6+.3)
                groove=.0065*cos(u*23-1.27*t)+.0025*cos(u*46-2.54*t)
                z=.141+.003*(1-t)-(.021+.073*t)*u*u+groove+.006*sin(t*3.14)
                row.append((x,y,z))
            if last:
                for k in range(1,len(row)):
                    part.face([last[k-1],last[k],row[k],row[k-1]],'trim',.9)
                for k in (0,-1):
                    p,q=last[k],row[k]
                    side=[p,q,(.87*q[0],q[1],.018),(.87*p[0],p[1],.018)]
                    part.face(side if k else side[::-1],'trim',.82)
            last=row
        for side in (-1,1):
            carving(part,[(side*.004,1.547,.137,.006),(side*.024,1.544,.139,.01),
                          (side*.046,1.532,.124,.012),(side*.058,1.514,.111,.009),
                          (side*.063,1.496,.098,.003)],.908)
    if crown:
        winged_crown(part)
    else:
        part.tube((0,1.664,.009),(0,1.69,.009),.119,.118,'trim',24,.86)
    part.m=['statuary']*len(part.f)
    b.append(part,yaw=turn)


def carved_arm(b,sign,bent,variant,*,resting=False):
    """Folded sleeves, turned cuff and a hand resting across the breast.

    Work in the plane of the chest so the fingers follow the forearm but
    the palm can turn onto a book or the folds of the mantle.
    """
    def loft(rows,n=12,shade=.93,pleats=0):
        # Rows give the centre (toward the shoulder, up, forward), followed
        # by half-width across the sleeve and thickness normal to the chest.
        previous=None
        for j,(x,y,z,w,h) in enumerate(rows):
            p,q=rows[max(0,j-1)],rows[min(j+1,len(rows)-1)]
            dx,dy=q[0]-p[0],q[1]-p[1]
            length=hypot(dx,dy)
            nx,ny=-dy/length,dx/length
            ring=[]
            for k in range(n):
                a=tau*k/n
                d=1.+pleats*(cos(5*a+.4*j)+.32*sin(8*a-.31*j))
                ring.append((sign*(x+nx*w*cos(a)*d),y+ny*w*cos(a)*d,z+h*sin(a)*d))
            if sign<0:ring.reverse()
            if previous:
                for k in range(n):
                    b.quad(previous[k-1],previous[k],ring[k],ring[k-1],'trim',shade)
            else:b.face(ring[::-1],'trim',shade)
            previous=ring
        b.face(previous,'trim',shade)

    y=1.064+.022*(variant%3)
    chest=1.213 if bent else 1.032
    depth=.241 if variant%3==0 else (.19 if bent else .177)
    if resting:
        # Set the hands on top of each other and keep the sleeves apart.
        chest=1.139+.019*(variant%3)+(.012 if bent else 0)
        depth=.233 if bent else .178
    if resting:
        # Rest the elbow on the spread cloak. The underside of the sleeve
        # flattens against the stone while the turn-back rises over it.
        loft([(.148,1.433,.016,.045,.052),(.192,1.407,.012,.074,.084),
              (.208,1.361,.006,.094,.119),(.224,1.278,-.004,.088,.112),
              (.232,y+.119,.002,.095,.131),(.239,y+.077,-.004,.091,.119),
              (.244,y+.039,.009,.101,.138),(.248,y-.008,.018,.099,.131),
              (.248,y-.046,.036,.087,.12),(.247,y-.078,.041,.067,.095),
              (.246,y-.089,.047,.029,.054)],32,.867,.096)
    else:
        loft([(.163,1.408,.004,.053,.064),(.201,1.361,.001,.091,.112),
              (.224,1.271,.014,.094,.111),(.249,y+.079,.045,.092,.10),
              (.244,y+.008,.073,.103,.112),(.242,y-.074,.086,.073,.079),
              (.241,y-.092,.085,.03,.054)],20,.87,.084)
    # Crop the pleats at the bend and let the turn-back hang a little.
    x=.109 if bent else .089
    loft([(.312,y+.009,.108,.038,.044),(.263,y+.002,.133,.083,.086),
          (.207,.69*y+.31*chest,.165,.076,.082),
          (.151,.39*y+.61*chest,depth-.026,.057,.065),
          (x,chest,depth,.046,.05)],16,.946,.045)
    for f in (.021,.041):
        u=chest+(y-chest)*f/(.26-x)
        loft([(x+f,u,depth-.012,.066,.062),
              (x+f-.012,u+.012*(chest-y)/(.26-x),depth-.009,.066,.062)],12,.84)
    # Metacarpals broaden towards the first knuckles. Carve the fingers
    # separately, following the convexity of the book or the opposite arm.
    rise=.023 if resting else (.049 if bent else .018)
    loft([(x+.015,chest-rise*.16,depth,.036,.037),
          (x-.024,chest+rise*.39,depth+.006,.041,.032),
          (x-.06,chest+rise*.70,depth+.011,.048,.029),
          (x-.09,chest+rise,depth+.006,.044,.022)],12,.962)
    for j,length in enumerate([.078,.094,.084,.066]):
        off=.0315-j*.021
        u=x-.083+off*rise*4
        v=chest+rise+off
        slope=rise*.86+.14*off
        loft([(u+.01,v,depth+.007,.013,.018),
              (u-length*.32,v+slope*.47,depth+.009,.0129,.016),
              (u-length*.69,v+slope*.83,depth+.004,.011,.014),
              (u-length,v+slope,depth-.009,.009,.011),
              (u-length-.006,v+slope,depth-.017,.005,.007)],8,.94+j*.01)
    # The exposed thumb is on the upper, radial edge of the palm.
    loft([(x-.007,chest+.017,depth+.002,.022,.023),
          (x-.031,chest+.054,depth,.019,.022),
          (x-.057,chest+.063+rise*.49,depth-.005,.015,.017),
          (x-.087,chest+.072+rise*.63,depth-.012,.011,.014)],9,.96)


def book(b,sign):
    """Bound leaves, raised spine and a small lozenge in the front board."""
    b.box((0,1.145,.176),(.236,.297,.047),'trim',shade=.82)
    for z in (.147,.207):
        b.box((0,1.145,z),(.251,.31,.015),'trim')
    b.tube((sign*.119,.989,.176),(sign*.119,1.301,.176),.039,.039,'trim',12,.894)
    for y in (1.025,1.058,1.232,1.265):
        b.tube((sign*.119,y,.176),(sign*.119,y+.011,.176),.042,.042,'trim',12)
    for d in (.048,.062):
        for x in (-1,1):
            for y in (-1,1):
                b.tube((x*d,1.144,.213),(0,1.144+y*d*1.21,.213),.005,.005,'trim',6,.79)
    b.tube((0,1.144,.211),(0,1.144,.233),.031,.009,'trim',8,.934)


def ancestor(b,origin,yaw,scale=1.,variant=0,crown=True):
    """Local +Z faces the viewer. The hem and both feet bear on the plinth."""
    figure=type(b)()
    def robe(rows,n,folds,shade,phase=0):
        previous=None
        for y,rx,rz,dz in rows:
            ring=[]
            for j in range(n):
                a=j*tau/n
                pleat=folds*a+phase+.68*sin(a*3+y*.78)+.9*y+.42*sin(y*5+variant)+.19*sin(a*4-2*y)
                f=1.+(.071*cos(pleat)+.028*sin(2*pleat))*(1.35-y*.55)
                ring.append((cos(a)*rx*f,y+.007*sin(pleat),dz+sin(a)*rz*f))
            if previous:
                for j in range(n):
                    figure.face([previous[j-1],ring[j-1],ring[j],previous[j]],'trim',shade)
            previous=ring
    robe([(.036,.289,.227,.014),(.135,.284,.222,.019),(.273,.267,.214,.023),(.494,.242,.186,.02),
          (.653,.224,.18,.017),
          (.754,.211,.168,.01),(.935,.164,.136,0),(.978,.164,.134,.008),
          (1.049,.179,.14,.008),(1.246,.223,.152,0),(1.367,.245,.124,0),
          (1.416,.19,.116,0),(1.452,.072,.075,.003)],52,11,.932)
    robe([(.01,.347,.118,-.197),(.106,.34,.121,-.195),(.372,.307,.123,-.194),
          (.619,.291,.121,-.186),(.908,.288,.128,-.167),
          (1.158,.292,.131,-.126),(1.368,.287,.121,-.065),
          (1.427,.208,.109,-.045),(1.469,.084,.079,-.013)],52,12,.826,1.83)
    for h in (.125,.929,.975):
        r=.172 if h>.8 else .293
        robe([(h,r,r*.812,.012),(h+.021,r,r*.815,.012)],52,11,.79)
    figure.tube((0,1.39,0),(0,1.522,.014),.071,.066,'trim',10)
    # A folded mantle gathered at brooches on the shoulders.
    for sign in (-1,1):
        for i in range(3):
            p=(sign*.153,1.385-i*.015,.102)
            q=(sign*.078,1.343-i*.02,.14)
            r=(0,1.326-i*.027,.156)
            figure.tube(p,q,.026,.018,'trim',9,.961)
            figure.tube(q,r,.018,.012,'trim',9,.924)
        for a,c,r,t,v in [(.093,.139,.047,.046,.967),(.135,.148,.04,.04,.729),
                          (.142,.157,.029,.023,1.),(.153,.167,.019,.003,.964)]:
            figure.tube((sign*.151,1.368,a),(sign*.151,1.368,c),r,t,'trim',14,v)
        carved_arm(figure,sign,sign==(1 if variant%2 else -1),variant)
        figure.box((sign*.104,.064,.154),(.141,.126,.247),'trim')
    if variant%3==0:book(figure,1 if variant%2 else -1)
    head(figure,((variant%5)-2)*.09,variant,crown)
    figure.m=['statuary']*len(figure.f)
    b.append(figure,origin,yaw,scale=(scale,scale,scale))
