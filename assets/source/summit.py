"""The chamber beneath the summit (RotK V.4 and V.7, UT IV.3).

Narrow lights and the position in the tower are given. The eightfold
section, ceiling, trap and the exact sizes are inferred. The Anor-stone
is at rest before the siege. The reflected windows move with the eye.
"""
import json
from pathlib import Path
from math import sin, cos, tau, pi, tan, sqrt
from citadel import facing

PLAN=json.loads(Path(__file__).with_suffix('.json').read_text())
X,Y,Z=PLAN['centre']
H=PLAN['floor']
R=PLAN['radius']


def radial(r,h,t):
    return X+r*cos(t),H+h,Z+r*sin(t)


def turn(b,section,mat,steps,shade=1.):
    """Closed rings. Move up the outside or inwards on an upper face."""
    for (r,h),(s,y) in zip(section,section[1:]):
        for i in range(steps):
            a,c=tau*i/steps,tau*(i+1)/steps
            pts=[radial(r,h,a),radial(s,y,a)]
            if s>0:pts.append(radial(s,y,c))
            if r>0:pts.append(radial(r,h,c))
            b.face(pts,mat,shade)


def table(b):
    # The globe sits in a hollow in the slab. Follow the sphere to the
    # rim, leaving room for the facets and the GLB export precision.
    top=PLAN['top']
    centre=round(Y-H,6)
    bowl=R+.0015
    radius=sqrt(bowl*bowl-(centre-top)**2)
    recess=[(radius*k/12,centre-sqrt(bowl*bowl-(radius*k/12)**2)) for k in range(11,-1,-1)]
    profile=[(0.,-.017),(.377,-.017),(.377,.043),(.36,.061),(.293,.061),
             (.292,.081),(.274,.105),(.241,.112),(.202,.133),(.17,.163),
             (.154,.187),(.147,.214),(.145,.423),(.159,.469),(.2,.505),
             (.241,.525),(.268,.53),(.27,.554),(.316,.558),(.338,.581),
             (.462,.605),(.531,.61),(.556,.632),(.556,.65),(.545,.661),
             (.545,.679),(.561,.687),(.561,.703),(.544,top),(radius,top),*recess]
    turn(b,profile,'black_marble',96)
    # A smooth dark ball in daylight. Direct glints, the walls and the
    # lit openings are evaluated in the material, with no emitted light.
    meridian=[(0.,centre-R)]
    for i in range(1,40):
        a=pi*i/40
        meridian.append((R*sin(a),centre-R*cos(a)))
    meridian.append((0.,centre+R))
    turn(b,meridian,'anor',80)


def threshold(b):
    # The chamber is private. A barred oaken trap closes the last flight.
    def plank(x,y,z,w,h,d,material,shade=1.):
        b.box((X+x,H+y,Z+z),(w,h,d),material,shade=shade)
    plank(-1.191,.013,0,1.014,.029,1.158,'dark')
    for j in range(8):
        plank(-1.19,.029,(j-3.5)*.141,.982,.036,.139,'wood',.74+(j*7%5)*.066)
    for side in (-1,1):
        plank(-1.19,.055,side*.377,.983,.018,.048,'metal',.5)
        for j in range(5):
            x=X-1.614+.212*j
            b.tube((x,H+.061,Z+side*.377),(x,H+.077,Z+side*.377),.022,.015,'metal',8)
        b.tube((X-1.675,H+.055,Z+side*.377-.083),(X-1.675,H+.055,Z+side*.377+.083),
               .035,.035,'metal',10)
    plank(-.832,.058,0,.185,.021,.161,'metal',.47)
    for i in range(14):
        def ring(j):
            return X-.835+.071*cos(tau*j/14),H+.085,Z+.071*sin(tau*j/14)
        b.tube(ring(i),ring(i+1),.009,.009,'silver',6,.54)
    plank(-.901,.086,0,.024,.054,.063,'metal')


def chamber(b,transform):
    inner,outer=PLAN['inner'],PLAN['outer']
    sill,head=PLAN['sill'],PLAN['spring']
    narrow=PLAN['opening']*.5
    inset=.347
    spring=4.627
    height=7.17
    centre=(X,H,Z)
    corners=inner/cos(pi/8)
    # Existing walk ends 5 cm below the chamber floor.
    b.tube((X,H-.116,Z),centre,2.38,2.38,'marble',8)
    wall_start=len(b.m)
    for j in range(8):
        yaw=(j+.5)*tau/8
        def p(x,y,z):
            return transform((x,y,z),centre,yaw)
        for d,w,h in ((outer,narrow,sill),(inner,inset,sill-.127)):
            reference=p(0,1.5,d+1 if d==outer else 0)
            width=d*tan(pi/8)
            for k in (-1,1):
                facing(b,[p(k*w,0,d),p(k*width,0,d),p(k*width,height,d),p(k*w,height,d)],'stone',reference)
            facing(b,[p(-w,0,d),p(w,0,d),p(w,h,d),p(-w,h,d)],'stone',reference)
            for i in range(12):
                a,c=pi*i/12,pi*(i+1)/12
                facing(b,[p(w*cos(a),head+w*sin(a),d),p(w*cos(c),head+w*sin(c),d),
                    p(w*cos(c),height,d),p(w*cos(a),height,d)],'stone',reference)
        # The internal reveal opens out to admit a little more light.
        light=p(0,2.6,(inner+outer)*.5)
        facing(b,[p(-narrow,sill,outer),p(narrow,sill,outer),
                  p(inset,sill-.127,inner),p(-inset,sill-.127,inner)],'trim',light)
        for k in (-1,1):
            facing(b,[p(k*narrow,sill,outer),p(k*narrow,head,outer),
                     p(k*inset,head,inner),p(k*inset,sill-.127,inner)],'trim',light)
        for i in range(12):
            a,c=pi*i/12,pi*(i+1)/12
            facing(b,[p(narrow*cos(a),head+narrow*sin(a),outer),
                      p(narrow*cos(c),head+narrow*sin(c),outer),
                      p(inset*cos(c),head+inset*sin(c),inner),
                      p(inset*cos(a),head+inset*sin(a),inner)],'trim',light)
        for k in (-1,1):
            b.tube(p(k*.411,1.04,1.819),p(k*.411,head,1.819),.056,.05,'marble',10)
            for h in (1.103,head-.052):
                b.box(p(k*.411,h,1.819),(.149,.105,.145),'trim',yaw)
            b.tube(p(k*.29,sill-.093,2.178),p(k*.29,head,2.178),.061,.048,'trim',8)
        b.arch(p(0,head,1.812),.714,0,.113,.108,yaw,'trim',12)
        b.arch(p(0,head,2.172),.474,0,.1,.133,yaw,'trim',12)
        b.box(p(0,sill-.18,1.817),(1.032,.128,.166),'marble',yaw)
        b.box(p(0,sill-.047,2.187),(.851,.09,.155),'trim',yaw)
        # Slender bars with open air between them.
        for y in (sill+.845,sill+1.986):
            b.tube(p(-.282,y,2.053),p(.282,y,2.053),.015,.015,'metal',8)
        for h,thick,depth,mat in ((.084,.168,.121,'black_marble'),(.198,.071,.134,'trim'),
                       (.94,.061,.103,'trim'),(4.513,.136,.15,'marble'),(4.606,.063,.177,'trim')):
            b.box(p(0,h,inner),(inner*.829,thick,depth),mat,yaw)
        # Carved half columns at the springing of each vault rib.
        a=j*tau/8
        for y,t,r,s,mat in ((.081,.248,.15,.14,'marble'),(.24,.287,.157,.124,'trim'),
                             (.285,4.247,.103,.082,'marble'),(4.235,4.31,.11,.119,'trim'),
                             (4.305,4.484,.114,.165,'marble'),(4.48,4.61,.173,.17,'trim')):
            b.tube(radial(corners-.127,y,a),radial(corners-.127,t,a),r,s,mat,10)
        for m in range(12):
            def arc(k,bearing,rib=0.):
                t=pi*k/24
                return radial((corners-rib)*cos(t),spring+2.164*sin(t)-.036*rib,bearing)
            top=arc(m+1,a)
            pts=[arc(m,a),top,arc(m+1,a+pi/4),arc(m,a+pi/4)]
            if m==11:pts.pop(2)
            facing(b,pts,'stone',centre)
            b.tube(arc(m,a,.125),arc(m+1,a,.125),.074,.074,'trim',8)
    b.tube((X,H+6.62,Z),(X,H+6.824,Z),.145,.24,'trim',12)
    b.tube((X,H+6.57,Z),(X,H+6.64,Z),.057,.142,'silver',12,.86)
    # This dressed stone is protected high above the street. A few
    # mortar beds remain discernible under the surviving finish.
    for index in range(wall_start,len(b.m)):
        if b.m[index]=='stone':
            b.colors[index]=(.97,.978,.985,.164)
    threshold(b)
    table(b)
