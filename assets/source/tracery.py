"""Round-arched lights for the upper court. The openings and their
reveals, sashes and outer mouldings use a common springing line.
"""
from math import cos, sin, pi


def leaf(b,transform,origin,yaw,rise,radius,depth,*,fan=True,shade=1.):
    """Paired planked leaves with a common spring. Local Z faces out.
    The head lies flush with the upper rail, clear of both leaves.
    """
    r=radius
    def at(x,y,z=0):return transform((x,y,z-depth),origin,yaw)
    for side in (-1,1):
        x=side*r*.5
        b.box(at(x,rise/2,-.034),(r-.014,rise,.069),'wood',yaw,shade*.77)
        boards=max(4,round(r/.17))
        for j in range(boards):
            u=side*r*(j+.5)/boards
            b.box(at(u,rise*.5,.011),(r/boards-.013,rise-.04,.025),'wood',yaw,
                  shade*(.76+.098*((j+side)%5)))
        for y in (.133,.462*rise,rise-.131):
            b.box(at(x,y,.051),(r-.012,.103,.069),'wood',yaw,.81*shade)
        for u in (.052,r-.051):
            b.box(at(u*side,rise*.5,.077),(.088,rise,.076),'wood',yaw,.892*shade)
        for y in (rise*.218,rise*.806):
            b.box(at(side*r*.591,y,.104),(.78*r,.083,.055),'metal',yaw)
            b.box(at(side*r*.217,y,.107),(.128,.149,.047),'metal',yaw+pi/2)
            for k in (.344,.663,.921):
                b.tube(at(side*r*k,y,.126),at(side*r*k,y,.166),.024,.018,'gold',6)
        pull=rise*.409
        b.box(at(side*.169,pull,.104),(.12,.224,.091),'metal',yaw)
        b.tube(at(side*.169,pull+.04,.1),at(side*.169,pull+.04,.207),.042,.043,'gold',7)
        for i in range(9):
            def handle(a):
                a*=2*pi/9
                return at(side*.169+.062*cos(a),pull-.021+.068*sin(a),.185)
            b.tube(handle(i),handle(i+1),.013,.013,'gold',5)
    b.box(at(0,rise,.056),(2*r,.106,.138),'trim' if fan else 'wood',yaw,.811)
    crown=[at(r*cos(i*pi/16),rise+r*sin(i*pi/16),.021) for i in range(17)]
    if fan:
        # The first edge is the diameter. A short arc chord would stretch
        # every diamond pane across the width of a single moulding.
        b.glazing(crown[-1:]+crown[:-1],False,.788)
        for j in range(1,8):
            a=j*pi/8
            b.tube(at(0,rise,.079),at(r*cos(a),rise+r*sin(a),.079),.032,.024,'metal',6)
        b.arch(at(0,rise,.083),r*.64,0,.067,.092,yaw,'trim',12)
    else:
        b.face(crown,'wood',.897*shade)
        b.arch(at(0,rise,.04),2*r-.172,0,.087,.08,yaw,'wood',16)
        for j in (-2,-1,0,1,2):
            x=j*r*.31
            b.box(at(x,rise+r*.5*(1-(x/r)**2)**.5,.028),
                  (.014,r*(1-(x/r)**2)**.5,.016),'wood',yaw,.39)


def reveal(radius):
    return .32+.094*radius


def round_light(b, transform, origin, yaw, opening):
    x1,x2,sill,crown,mat=opening
    x=(x1+x2)*.5
    r=(x2-x1)*.5
    spring=crown-r
    assert spring>sill
    t=min(.225,r*.216)
    depth=reveal(r)
    at=lambda u,v,w:transform((x+u,v,w),origin,yaw)
    def line(u,a,c,width,front,deep,material='trim'):
        b.box(at(u,(a+c)*.5,front),(width,c-a,deep),material,yaw)
    def bar(y,w,h,front,deep,material='trim'):
        b.box(at(0,y,front),(w,h,deep),material,yaw)
    # Convex pane, from the sill counterclockwise across the spring points.
    count=12
    arc=[(r*cos(i*pi/count),spring+r*sin(i*pi/count)) for i in range(count+1)]
    if mat=='oak':
        leaf(b,transform,at(0,sill,0),yaw,spring-sill,r,depth)
    elif mat!='air':
        b.glazing([at(-r,sill,-depth),at(r,sill,-depth)]+
                  [at(u,y,-depth) for u,y in arc],mat=='glow',.84)
    for (a,lo),(c,hi) in zip(arc,arc[1:]):
        # Fill the triangular shoulders flush with the wall. The arch
        # itself projects in front and has a continuous stone intrados.
        fill=[at(c,hi,0),at(a,lo,0)]
        if lo<crown-1e-7:fill.append(at(a,crown,0))
        if hi<crown-1e-7:fill.append(at(c,crown,0))
        b.face(fill,'stone')
        b.face([at(a,lo,0),at(c,hi,0),at(c,hi,-depth),at(a,lo,-depth)],'trim',.76)
    b.arch(at(0,spring,.078),r*2,0,t,.19, yaw,'trim',count)
    if r>.675:
        b.arch(at(0,spring,.101),2*(r+t),0,.062,.09,yaw,'stone',count)
    for side in (-1,1):
        u=side*r
        pts=[at(u,sill,0),at(u,sill,-depth),at(u,spring,-depth),at(u,spring,0)]
        b.face(pts if side<0 else pts[::-1],'trim',.78)
        line(u+side*t*.5,sill,spring,t,.066,.171)
        line(u+side*t*.5,spring-.113,spring+.042,t*1.56,.073,.291)
    b.face([at(-r,sill,0),at(r,sill,0),at(r,sill,-depth),at(-r,sill,-depth)],'trim',.8)
    bar(sill-.099,2*r+2*t+.18,.198,.037,.56)
    bar(sill-.233,2*r+2*t,.072,.058,.36,'stone')
    if mat in ('oak','air'):return
    # Stone mullions separate the two lights. Glazing bars are set
    # further back to let the mouldings cast shadows on the panes.
    if r>.71:
        line(0,sill,crown,.115 if r<1.2 else .205,-.152,.224)
        if spring-sill>2.31:
            bar(sill+.61*(spring-sill),r*2,.07,-depth+.048,.071,'metal')
        bar(spring-.038,r*2,.084,-.184,.169)
        for sign in (-1,1):
            b.arch(at(sign*r*.495,spring-.01,-.13),r*.86,0,.065,.132,yaw,'trim',8)
    else:
        line(0,sill,crown,.065,-.19,.135,'metal')


def wheel(b,x,y,z,r,sign=1):
    """A seven-part stone wheel in the gable of the hall of feasts."""
    at=lambda u,v,w:(x+u,y+v,z+sign*w)
    b.tube(at(0,0,.02),at(0,0,.21),r,r,'trim',28)
    b.tube(at(0,0,.211),at(0,0,.254),r*.86,r*.86,'dark',28)
    b.tube(at(0,0,.252),at(0,0,.334),r*.26,r*.21,'trim',14)
    b.tube(at(0,0,.335),at(0,0,.37),r*.15,r*.15,'gold',14)
    for i in range(7):
        a=2*pi*i/7+pi/2
        def spoke(t):return at(cos(a)*r*t,sin(a)*r*t,.286)
        b.tube(spoke(.21),spoke(.88),.066,.092,'trim',6)
        b.tube(spoke(.62),spoke(.74),.106,.107,'trim',6)
