"""Two thresholds under the White Tower (The Return of the King, V.1).

Only the inner door's polished metal is specified. The outer oak, fan of
carved stone, coffers and fittings are conjectural. Both leaves of each
pair are shown open. Coordinates here are in the hall's local frame.
"""
from math import cos, sin, pi
from carpentry import timber, pull
from citadel import facing

INNER_RADIUS = 3.26
INNER_SPRING = 6.06
SILL = .91
INNER_HINGE = 13.127
OUTER_HINGE = 22.72
OUTER_RADIUS = 3.47
OUTER_TOP = 8.647


def metal_leaf(b, hand, scale):
    """Sweep half the arch over one leaf, from the hinge to the meeting stile.

    A closed leaf spans X. Open it into the passage, converting X to Z
    *after* applying the scale. The heads follow the 16 voussoirs exactly.
    """
    def point(i, z, offset=0):
        a = i*pi/16
        return (hand*(INNER_RADIUS-(INNER_RADIUS-offset)*cos(a))*scale,
                INNER_SPRING+(INNER_RADIUS-offset)*sin(a),z)

    def cut(i,z):
        return (point(i,z)[0],SILL+.045,z)

    for i in range(8):
        for z in (-.105,.105):
            facing(b,[cut(i,z),cut(i+1,z),point(i+1,z),point(i,z)],'silver',
                   (0,4,z*20),.343)
        facing(b,[point(i,-.105),point(i+1,-.105),point(i+1,.105),point(i,.105)],
               'metal',(0,12,0))
        facing(b,[cut(i,-.105),cut(i+1,-.105),cut(i+1,.105),cut(i,.105)],
               'metal',(0,0,0))
        for inset,r,material in ((.108,.066,'gold'),(.269,.035,'silver')):
            b.tube(point(i,.115,inset),point(i+1,.115,inset),r,r,material,7)
    for i in (0,8):
        x = point(i,0)[0]
        facing(b,[cut(i,-.105),point(i,-.105),point(i,.105),cut(i,.105)],
               'metal',(hand*(i-4),3,0))
        b.box((x+hand*(.095 if i==0 else -.095),3.49,.119),(.168,5.08,.065),'gold')
    width=INNER_RADIUS*scale
    # Recessed fields in polished plate. Each has a dark bevel, a separate
    # narrow fillet and a lozenge fastened in the centre.
    for y,h in ((1.85,1.34),(3.56,1.696),(5.292,1.36)):
        for f in (.284,.716):
            x=hand*width*f
            w=width*.392
            b.box((x,y,.127),(w,h,.054),'metal')
            b.box((x,y,.154),(w-.116,h-.116,.045),'silver',shade=.469)
            for s in (-1,1):
                b.box((x+s*(w-.083)/2,y,.166),(.038,h-.044,.038),'gold')
                b.box((x,y+s*(h-.083)/2,.166),(w-.11,.037,.038),'gold')
            b.tube((x,y,.17),(x,y,.221),.246,.143,'silver',4,.712)
            b.tube((x,y,.206),(x,y,.264),.105,.047,'gold',8)
    for y in (1.088,2.617,4.421,6.067):
        b.box((hand*width*.5,y,.13),(width,.113,.089),'gold')
        b.tube((0,y-.188,0),(0,y+.188,0),.15,.15,'metal',10)
    # A descending sheaf of fine lines in the quarter-round head.
    for i in range(2,8):
        p=point(i,.124,.354)
        b.tube((hand*(width-.16),6.199,.124),p,.037,.021,'gold',6)
        b.tube(p,(*p[:2],.171),.087,.039,'gold',6)


def passage(b,scale):
    for hand in (-1,1):
        leaf=type(b)()
        metal_leaf(leaf,hand,scale)
        b.append(leaf,(hand*INNER_RADIUS,0,INNER_HINGE),-hand*pi/2)
        b.box((hand*3.436,3.456,12.919),(.338,5.17,.326),'metal')
        b.box((hand*4.29,5.185,17.4),(1.38,8.62,10.2),'stone',shade=.79)
        for y,h in ((1.112,.4),(1.425,.135),(8.945,.212),(9.285,.445)):
            b.box((hand*3.569,y,17.51),(.156,h,9.94),'trim')
        for z in (16.52,20.2):
            lamp(b,hand,z)
    # The crown clears the soffit by 14 cm in the open position.
    b.box((0,9.90,17.4),(10,.8,10.2),'trim')
    b.box((0,9.157,22.335),(7.22,.686,.33),'trim')


def lamp(b,hand,z):
    x=hand*3.016
    b.box((hand*3.552,4.146,z),(.19,1.639,.42),'metal')
    b.tube((hand*3.51,3.588,z),(x,4.211,z),.096,.056,'gold',6)
    b.box((hand*3.31,4.224,z),(.78,.117,.317),'gold')
    b.tube((x,4.197,z),(x,4.414,z),.102,.288,'metal',8)
    b.tube((x,4.397,z),(x,5.15,z),.19,.259,'flame',8)
    for i in range(6):
        a=i*pi/3
        b.tube((x+.202*cos(a),4.37,z+.202*sin(a)),
               (x+.285*cos(a),5.18,z+.285*sin(a)),.021,.031,'metal',5)
    b.tube((x,5.119,z),(x,5.198,z),.333,.333,'gold',8)
    b.tube((x,5.194,z),(x,5.49,z),.321,.083,'metal',8)
    b.tube((x,5.448,z),(x,5.596,z),.115,.009,'gold',6)



def oak_leaf(b,hand,w,high):
    """Hinged at x=0. Work in the XY plane with the show face toward +Z."""
    low=SILL+.064
    centre=hand*w/2
    y0=(low+high)*.5
    b.box((centre,y0,-.074),(w-.013,high-low,.153),'wood',shade=.477)
    for i in range(10):
        x=hand*w*(i+.5)*.1
        b.box((x,y0,.011),(w*.1-.014,high-low-.054,.056),'wood',
              shade=(.627,.701,.841,.656,.732)[(i*7+hand)%5])
    # Wide stiles either side of fitted panels and a single mid-rail.
    for u in (.092,w-.092):
        timber(b,(hand*u,low),(hand*u,high),.077,.181,.126,.754,.024)
    for h in (low+.165,high-.143,(high+low)*.5):
        timber(b,(hand*.177,h),(hand*(w-.177),h),.062,.282,.117,.834,.03)
    for y,h in ((low+.366,.102),(high-.33,.067)):
        b.box((centre,y,.092),(w-.338,h,.039),'metal')
    for y in (low+.867,(high+low)*.5,high-.927):
        # Riveted hinge straps with a split palmette at the tip.
        b.tube((0,y-.205,.088),(0,y+.205,.088),.123,.123,'metal',9)
        b.box((hand*w*.364,y,.152),(w*.738,.157,.081),'metal')
        for s in (-1,1):
            p=(hand*w*.63,y+s*.044,.155)
            q=(hand*w*.742,y+s*.242,.155)
            b.tube(p,q,.064,.033,'metal',6)
            b.tube(q,(*q[:2],.201),.066,.034,'gold',5)
        for f in (.128,.352,.586,.746):
            x=hand*w*f
            b.tube((x,y,.185),(x,y,.237),.049,.029,'gold',7)
        b.tube((hand*w*.715,y,.153),(hand*w*.846,y,.153),.119,.007,'metal',5)
    x=hand*(w-.338)
    b.tube((x,2.638,.033),(x,2.638,.118),.255,.16,'metal',8)
    ring=type(b)()
    pull(ring,0,0,0,'gold')
    b.append(ring,(x,2.638,.114),scale=(2.65,2.65,2.65))


def portico_doors(b,scale):
    for hand in (-1,1):
        # Main oak pair opens outward. Leave a full depth of stone
        # between the end stile and the plinth of the forward column.
        leaf=type(b)()
        oak_leaf(leaf,hand,OUTER_RADIUS*scale,OUTER_TOP)
        b.append(leaf,(hand*OUTER_RADIUS,0,OUTER_HINGE),-hand*pi/2)
        b.box((hand*3.661,4.92,22.388),(.343,7.99,.346),'trim')
        for y in (SILL+.931,(OUTER_TOP+SILL+.064)*.5,OUTER_TOP-.927):
            b.box((hand*3.585,y,22.66),(.524,.294,.404),'metal')
        # The closed side doors are recessed behind the line of the piers.
        for sign in (-1,1):
            panel=type(b)()
            oak_leaf(panel,-sign,2.364,8.462)
            b.append(panel,(hand*9+sign*2.381,0,22.395))
    lunette(b)


def lunette(b):
    """A shell cut into the stone over the lintel, below two arch orders."""
    y=9.087
    b.box((0,8.988,22.85),(7.81,.327,.717),'trim')
    b.box((0,9.094,23.034),(7.85,.059,.457),'gold')
    b.box((0,8.773,22.861),(7.524,.119,.486),'stone')
    def at(a,r,z):
        return r*cos(a),y+r*sin(a),z
    b.face([at(i*pi/40,3.588,22.535) for i in range(41)],'black_marble')
    for r,w,z,d,mat in ((.33,.16,22.901,.65,'trim'),(.51,.076,22.802,.502,'gold'),
                        (.593,.275,22.752,.372,'trim'),(3.13,.061,22.678,.253,'gold'),
                        (3.206,.333,22.805,.512,'trim')):
        b.arch((0,y,z),r*2,0,w,d,0,mat,28)
    # Split the ribs into two faces. Glancing light catches one half
    # of each flute, even when the head itself is deep in shade.
    for i in range(17):
        angle=(i+.5)*pi/17
        start=at(angle,.807,22.727)
        tip=at(angle,3.178,22.691)
        spine=at(angle,2.487,22.941)
        for hand in (-1,1):
            near=at(angle+hand*.041,1.203,22.561)
            far=at(angle+hand*.082,2.633,22.577)
            for p,q in ((start,near),(near,far),(far,tip)):
                facing(b,[p,q,spine],'trim',(0,10,26),.931)
                facing(b,[p,q,(*q[:2],22.533),(*p[:2],22.533)],
                       'stone',at(angle+hand*.39,1.8,22.58),.71)
        b.tube(start,spine,.02,.036,'gold',5)
        b.tube(spine,tip,.036,.008,'gold',5)
    b.tube((0,y,22.519),(0,y,23.224),.285,.263,'metal',12)
    b.tube((0,y,23.202),(0,y,23.467),.255,.074,'gold',12)



def column(b,x,z,scale):
    """Turned limestone base and a fluted monolith. Correct the oval that
    the unequal X and Z scales of the hall would otherwise produce."""
    b.box((x,1.52,z),(2.25,1.23,2.25),'stone')
    b.box((x,1.108,z),(2.368,.265,2.331),'trim')
    b.box((x,2.119,z),(2.269,.128,2.258),'trim')
    b.box((x,10,z),(2.43,.34,2.43),'trim')
    def at(y,r,a):
        return x+r*cos(a),y,z+scale*r*sin(a)
    def turn(profile,count,finish,flute=False):
        first=None
        for y,r in profile:
            ring=[]
            for j in range(count):
                hollow=.042*sin(pi*j/5)**2 if flute else 0
                ring.append(at(y,r-hollow,2*pi*j/count))
            if first:
                for j,q in enumerate(ring):
                    # The bottom drum picks up more street dust than the neck.
                    tone=(.596 if y<3.3 else .766) if flute else 1.
                    b.quad(first[j-1],ring[j-1],q,first[j],finish,tone)
            else:
                b.face(ring,finish)
            first=ring
        b.face(first[::-1],finish)
    turn([(2.17,1.09),(2.245,1.09),(2.286,1.013),(2.333,1.065),
          (2.426,1.065),(2.481,.949),(2.538,.928),(2.591,.966),
          (2.649,.966),(2.715,.891)],36,'trim')
    turn([(2.662,.91),(3.217,.905),(4.92,.887),(6.861,.82),
          (8.411,.752),(8.641,.759)],80,'statuary',True)
    turn([(8.55,.755),(8.63,.829),(8.711,.824),(8.741,.781),(8.78,.811),
          (8.836,.811),(8.9,.749),(9.194,.8),(9.58,.997),(9.621,1.096),
          (9.67,1.096),(9.715,1.034),(9.816,1.174),(9.904,1.174)],36,'trim')
    # Long paired ridges on each capital return under the abacus.
    for i in range(12):
        def tip(a,y,r):
            return at(y,r,i*pi/6+a)
        p=tip(0,8.805,.787)
        q=tip(0,9.21,.947)
        u=tip(0,9.483,1.146)
        v=tip(0,9.62,1.064)
        for hand in (-1,1):
            m=tip(.182*hand,9.143,.788)
            n=tip(.228*hand,9.403,.953)
            f=tip(.145*hand,9.536,1.075)
            witness=tip(.2*hand,9.42,2.)
            for face in ([p,m,q],[m,n,u,q],[n,f,u],[f,v,u]):
                facing(b,face,'statuary',witness,.731)


def hanging(b,x):
    """A sheltered woven hanging, laced over a rail at five points.

    The folds share a surface with the woven borders and palmette.
    The ornament is conjectural, independent of the Guards' livery.
    """
    top=10.147
    rod=23.127
    length=6.839
    width=1.09
    sea=(.015,.042,.073,1.)
    braid=(.523,.393,.171,1.)
    thread=(.89,.822,.638,1.)
    def cloth(u,v,depth=0.):
        # The free edge is gathered more loosely, with a slight sideways
        # drift that differs at the four stations under the same portico.
        phase=x*.429+v*6.8
        pleat=cos(8*pi*u+.51*v*sin(phase))
        p=(u-.5)*width+.06*v*v*sin(phase)
        y=top-.114-length*v-(1.-pleat)*.062*(1.-v)-.475*v**5*(1.-abs(2*u-1))
        z=rod+.075*pleat+.038*sin(u*4*pi+phase)*v+.088*v+.064*sin(2*pi*v)
        return x+p,y,z+depth
    for i in range(5):
        cx=x+(i-2)*width*.25
        if i in (0,4):
            b.tube((cx,top,22.407),(cx,top,rod),.093,.049,'metal',7)
        b.box((cx,top-.059,rod+.056),(.084,.287,.066),'cloth',shade=sea)
    b.tube((x-.71,top,rod),(x+.71,top,rod),.047,.047,'gold',10)
    for s in (-1,1):
        b.tube((x+s*.655,top,rod),(x+s*.797,top,rod),.112,.024,'gold',8)
    for i in range(28):
        for j in range(22):
            points=[cloth(a/28,c/22) for a,c in ((i,j),(i,j+1),(i+1,j+1),(i+1,j))]
            b.face(points,'cloth',braid if i in (1,26) else sea)
    # A thin raised thread follows the gathered cloth along its grain.
    def strand(points,height,colour):
        for a,c in zip(points,points[1:]):
            p,q=cloth(*a,.018),cloth(*c,.018)
            b.tube(p,q,height,height,'cloth',5,colour)
    strand([(.5,.212+i*.023) for i in range(24)],.013,thread)
    for s in (-1,1):
        for i in range(6):
            def leaf(t):
                return .5+s*(.328-.034*i)*sin(t*pi*.666),.641-.061*i-.156*t
            strand([leaf(j/9) for j in range(10)],.014,thread)
            p=cloth(*leaf(1),.027)
            b.tube(p,(*p[:2],p[2]+.036),.043,.021,'gold',6)
        for k,r in enumerate((.031,.126)):
            strand([(.5+s*j/30,.94-r+.012*cos(j*pi/15)) for j in range(16)],
                   .014,braid if k else thread)
    for f in (0,.5,1.):
        p=cloth(f,1)
        b.tube(p,(p[0],p[1]-.114,p[2]),.04,.025,'gold',7)
        b.tube((p[0],p[1]-.099,p[2]),(p[0],p[1]-.31,p[2]),.027,.073,'cloth',8,braid)
