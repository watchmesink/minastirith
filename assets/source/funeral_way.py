"""Masonry, fittings and small buildings along the descent to the Hallows.

The porter, his house and light, the closed door, balustrades, tall columns
and carved figures are from RotK V.4 and V.7. The second gate at the head
of the street, its material, and the details of both gates are reconstructed.
"""
from math import atan2, cos, sin, pi, tau

from citadel import arched_wall
from defences import merlon
from sepulchres import column
from street import lantern, profile
from tracery import leaf, round_light


def post(b,x,y,z,height=3.0):
    """A fixed six-sided lantern with a flared shoe and a bronze collar."""
    for level,h,base,cap,material in ((-.09,.224,.252,.252,'trim'),(.128,.16,.22,.141,'patina'),
              (.268,height-.373,.104,.065,'metal'),(height-.12,.135,.08,.157,'patina'),
              (height,.049,.156,.118,'metal')):
        b.tube((x,y+level,z),(x,y+level+h,z),base,cap,material,8)
    lantern(b,x,y+height+.335,z,.227)


def bracket(b,x,y,z,sign):
    b.box((x,y+.336,z),(.125,.739,.236),'metal')
    b.tube((x,y+.192,z),(x+sign*.715,y+.689,z),.053,.043,'patina',7)
    b.box((x+sign*.527,y+.702,z),(1.169,.101,.091),'metal')
    b.tube((x+sign*.951,y+.627,z),(x+sign*.951,y+.337,z),.033,.032,'metal',6)
    lantern(b,x+sign*.951,y,z,.221)


def road_lamp(b,origin,yaw):
    """Hang the light over the inner edge. The post alone would shade the road."""
    arm=type(b)()
    arm.tube((0,-.077,0),(0,1.336,0),.079,.054,'metal',8)
    for y,r in ((.013,.216),(.105,.151),(.268,.099),(.955,.078),(1.282,.097)):
        arm.tube((0,y,0),(0,y+.078,0),r,r*.881,'patina',9)
    arm.tube((0,1.303,-.147),(0,1.303,1.416),.057,.042,'metal',7)
    arm.tube((0,.445,0),(0,1.292,.827),.034,.041,'metal',7)
    arm.tube((0,1.29,1.174),(0,.876,1.174),.026,.028,'patina',7)
    lantern(arm,0,.543,1.174,.251)
    b.append(arm,origin,yaw)


def counterfort(b,x,y,z,top,reach,wide):
    """One stepped spur. It spreads into the crag and keys into the curtain."""
    rows=[(-20,reach+1.04,wide+.514),(-6.48,reach+.69,wide+.386),
          (-4.65,reach+.58,wide+.243),(-4.39,reach+.216,wide+.116),
          (-1.171,reach,wide),(-.83,reach-.447,wide-.104),
          (top-.689,.762,wide-.197),(top-.556,.603,wide-.232)]
    last=None
    for level,d,w in rows:
        ring=[(x+u,y+level,z+v) for u,v in ((-w/2,-.214),(-w/2,d-.217),
              (-w/2+.224,d),(w/2-.224,d),(w/2,d-.217),(w/2,-.214))]
        if last:
            for j in range(len(ring)):
                b.quad(last[j-1],last[j],ring[j],ring[j-1],'stone',.873+.033*(j%3))
        else:b.face(ring[::-1],'stone',.85)
        last=ring
    b.face(last,'trim')
    b.box((x,y+top-.544,z+.182),(wide-.071,.145,1.106),'trim')


def curtain(kit,b,origin,outward,span,thick,rise,*,great=False):
    """Straight run of retaining wall. Local +Z points away from the tombs."""
    wall=kit.Batch()
    count=max(2,round((span-2.2)/(7.47 if great else 6.63)))
    bay=(span-2.2)/count
    wall.box((0,-11.046,-thick/2),(span,22.189,thick),'stone')
    # Larger stones at the foot of the wall have a slight outward rake.
    for y,h,lap,mat in ((-2.713,2.088,.451,'stone'),(-.662,.292,.562,'trim'),
                        (-.414,.247,.397,'stone'),(-.201,.216,.269,'trim')):
        wall.box((0,y+h/2,lap/2-.051),(span,h,lap+.102),mat)
    if great:
        for side in (-1,1):
            wall.box((side*(span*.5-.55),rise*.5,-thick/2),(1.10,rise,thick),'stone')
        for j in range(count):
            centre=(j+.5-.5*count)*bay
            arched_wall(wall,kit.transform,(centre,0,0),0,bay,rise,thick,
                        .433,1.836,sill=1.094,steps=6,soffit='trim')
            wall.box((centre,1.059,.024),(.845,.127,.208),'trim')
    else:
        wall.box((0,rise*.5,-thick*.5),(span,rise,thick),'stone')
    for j in range(count+1):
        x=(j-count*.5)*bay
        end=j in (0,count)
        counterfort(wall,x,0,0,rise,2.633 if end else 1.948,2.066 if end else 1.537)
        # Alternate projecting scuppers drain the terrace just above the string.
        if j<count:
            u=x+bay*.337
            wall.box((u,.135,.523),(.48,.273,1.227),'trim')
            wall.box((u,.148,1.151),(.269,.119,.039),'dark')
            wall.box((u,-.018,.28),(.311,.379,.754),'trim')
    for level,height,lap,mat in ((rise-.123,.192,.076,'stone'),(rise+.052,.178,.161,'trim')):
        wall.box((0,level+height/2,-thick/2),(span+lap,height,thick+2*lap),mat)
    b.append(wall,origin,atan2(*outward))


def shut_leaves(b,x,y,r,height,material,vault=False):
    """A single pair of leaves detailed on both sides, meeting at the stile."""
    spring=height-r if vault else height
    for side in (-1,1):
        z=side*r*.5
        b.box((x,y+spring*.5,z),(.298,spring,r-.008),material,shade=.713)
        count=round(r/.305)
        for sign in (-1,1):
            def at(d,h,u):return x+sign*d,y+h,side*u
            for j in range(count):
                b.box(at(.159,spring*.5,(j+.5)*r/count),(.061,spring-.044,r/count-.012),
                      material,shade=.773+.06*((j+side)%4))
            for rail in (.129,r-.102):
                b.box(at(.193,spring*.5,rail),(.085,spring,.172),material,shade=.852)
            for level in (.209,.253*spring,.717*spring,spring-.208):
                b.box(at(.228,level,r/2),(.087,.114,r-.015),'metal')
                b.box(at(.263,level,r-.091),(.088,.346,.154),'metal')
                for j in range(5):
                    u=r*(.081+.205*j)
                    b.tube(at(.249,level,u),at(.318,level,u),.049,.021,'patina',6)
            centre=1.583
            b.box(at(.222,centre+.046,.316),(.073,.451,.297),'metal')
            b.tube(at(.245,centre+.126,.316),at(.374,centre+.126,.316),.092,.053,'patina',8)
            def handle(j):
                angle=tau*j/14
                return at(.36+.023*cos(angle),centre+.139*cos(angle),.316+.126*sin(angle))
            for i in range(14):
                b.tube(handle(i),handle(i+1),.027,.026,'patina',6)
    if vault:
        # A fixed bronze fan under the actual barrel, above the two leaves.
        for sign in (-1,1):
            a=sign*pi/2
            def face(t):return x+.117*sign,y+spring+r*sin(t),-sign*r*cos(t)
            b.face([face(pi*j/24) for j in range(25)],material,.667)
            b.arch((x+.139*sign,y+spring,0),2*r-.218,0,.117,.086,a,'metal',24)
            for j in range(1,10):
                angle=j*pi/10
                b.tube((x+sign*.163,y+spring,0),(x+sign*.163,y+spring+r*sin(angle),r*cos(angle)),
                       .062,.034,'patina',6)
            b.box((x+sign*.168,y+spring,0),(.235,.191,2*r),'metal')
            b.tube((x+sign*.227,y+spring,0),(x+sign*.329,y+spring,0),.289,.211,'patina',14)


def porter_lodge(kit,b,level):
    """A porter in a recessed armchair can see across the way to Fen Hollen."""
    lodge=kit.Batch()
    w,d,h=6.4,5.2,4.4
    # The open front is a small loggia, with a second arched door inside.
    lodge.box((0,.042,-d/2),(w,.158,d),'paving')
    arched_wall(lodge,kit.transform,(0,0,0),0,w,h,.566,3.8,1.955,steps=18,soffit='trim')
    lodge.arch((0,1.955,.076),3.8,0,.205,.28,0,'trim',18)
    for side in (-1,1):
        u=side*2.091
        column(lodge,u,.064,.186,1.862,.147)
        lodge.box((u,1.961,.11),(.526,.146,.589),'marble')
        # Timber shutters and bars sit back in the side reveals.
        bay=kit.Batch()
        arched_wall(bay,kit.transform,(0,0,-.013),0,1.995,h,.628,.982,2.729,
                    sill=1.38,soffit='trim')
        round_light(bay,kit.transform,(0,0,0),0,(-.491,.491,1.38,3.22,'glow'))
        bay.box((0,2.3,-.512),(1.109,2.02,.148),'wood',shade=.57)
        lodge.append(bay,(side*3.202,0,-1.52),side*pi/2)
    arched_wall(lodge,kit.transform,(0,0,-2.548),0,w,h,.704,1.44,2.033,soffit='trim')
    leaf(lodge,kit.transform,(0,.059,-2.543),0,2.,.72,.314,fan=False)
    lodge.box((0,h/2,-4.194),(w,h,2.015),'stone')
    lodge.box((0,h+.016,-d/2),(w+.362,.318,d+.428),'trim')
    for x in (-2.46,-1.23,0,1.23,2.46):
        lodge.box((x,4.171,-1.167),(.188,.231,2.93),'wood')
    roof=kit.Batch()
    kit.roof(roof,w,d,0,1.8,True)
    lodge.append(roof,(0,4.57,-d/2))
    # Low seat inside the arch, with a little table for the lamp and keys.
    centre=-.543
    for side in (-1,1):
        for z in (-1.409,-.969):
            u=centre+side*.348
            rise=1.067 if z< -1.2 else .626
            lodge.box((u,.117+rise/2,z),(.069,rise,.069),'wood')
        lodge.box((centre+side*.348,.778,-1.18),(.083,.068,.59),'wood')
    lodge.box((centre,.552,-1.188),(.817,.075,.548),'wood')
    for i in (-1,0,1):
        lodge.box((centre+.171*i,.907,-1.449),(.108,.623,.059),'wood')
    lodge.box((centre,1.206,-1.443),(.83,.129,.117),'wood')
    for i in (-1,1):
        for k in (-1,1):
            x,z=.489+.211*i,-1.08+.208*k
            lodge.tube((x,.115,z),(x,.847,z),.043,.051,'wood',6)
    lodge.box((.489,.856,-1.08),(.643,.086,.626),'wood')
    lantern(lodge,.514,1.154,-1.079,.17,True)
    lodge.tube((.514,.897,-1.079),(.514,.941,-1.079),.145,.092,'metal',9)
    b.append(lodge,(-122.,level,-6.9))


def baluster(b,x,y,z):
    profile(b,(x,y,z),((.838,.178),(.914,.174),(.966,.116),(1.04,.136),
                       (1.163,.098),(1.411,.076),(1.488,.128),(1.541,.126),
                       (1.57,.171),(1.633,.168)),8,'trim')


def pillar(b,origin,yaw,height):
    """Tall column above a bonded seat. The urn is cut in pale stone."""
    pier=type(b)()
    pier.box((0,height/2-9,0),(1.567,18+height,1.702),'stone')
    for h,w,d in ((.05,1.83,.259),(.237,1.69,.129)):
        pier.box((0,height+h,0),(w,d,w),'trim')
    column(pier,0,height+.302,0,4.905,.312,True)
    profile(pier,(0,height+5.203,0),((0.,.267),(.132,.299),(.25,.187),(.339,.349),
                                     (.668,.424),(.747,.428),(.784,.45),(.943,.22),
                                     (.987,.161),(1.143,.047),(1.199,0.)),12,'statuary')
    b.append(pier,origin,yaw)


def watch_tower(kit,gate_x,base,level,walk,opening,side):
    """A lookout connected through an arched doorway to the walk over the gate."""
    b=kit.Batch()
    half=3.4
    centre=side*(opening+half)
    def at(y):return (0,y,0)
    b.box(at((base+walk)/2),(6.8,walk-base,6.8),'stone')
    # Three rows of courses continue into the adjacent retaining work.
    for y,h,span,mat in ((level-.43,.513,7.26,'stone'),(level-.131,.185,7.29,'trim'),
                         (level+.107,.325,7.011,'trim'),(walk-.77,.441,7.08,'stone'),
                         (walk-.445,.236,7.295,'trim'),(walk-.166,.331,7.44,'trim')):
        b.box(at(y),(span,h,span),mat)
    height=5.543
    for sign in (-1,1):
        # The upper lookout is hollow. Its small openings are cut right
        # through and share the floor and sill on the inward face.
        for i in (-1,1):
            x,y,z=sign*half,walk,1.7*i
            angle=sign*pi/2
            arched_wall(b,kit.transform,(x,y,z),angle,3.4,height,.832,1.23,3.102,
                        sill=1.041,soffit='trim')
            b.arch((x+sign*.046,y+3.102,z),1.23,0,.163,.189,angle,'trim',12)
            b.box((x+sign*.125,y+1.01,z),(.366,.158,1.631),'marble')
        pilaster=sign*2.933
        for s in (-1,1):
            b.box((sign*3.439,(level+walk)*.5,s*2.904),(.469,walk-level-.803,.716),'trim')
            b.box((pilaster,walk+height*.5,s*half),(.582,height,.353),'trim')
        bracket(b,sign*half,level+3.151,-side*1.644,sign)
    # Narrower rear wall, between the returns just made.
    arched_wall(b,kit.transform,(0,walk,side*half),0 if side>0 else pi,5.142,height,
                .82,1.37,3.218,sill=.994,soffit='trim')
    arched_wall(b,kit.transform,(0,walk,-side*half),pi if side>0 else 0,5.142,height,
                .82,2.725,2.26,soffit='trim')
    b.box((1.41,walk+.051,side*1.512),(1.231,.107,1.579),'wood')
    for z in (1.02,2.04):
        b.box((1.41,walk+.127,side*z),(1.262,.043,.09),'metal')
    top=walk+height
    for y,h,span in ((-.331,.245,6.982),(-.116,.158,7.292),(.031,.158,7.458)):
        b.box(at(top+y+h*.5),(span,h,span),'trim')
    for k in range(4):
        def corner(j):
            return (3.861*(1 if j%4 in (0,1) else -1),top+.173,3.861*(1 if j%4 in (0,3) else -1))
        p,q=corner(k),corner(k+1)
        b.face([p,q,at(top+5.13)],'roof')
        b.tube(p,at(top+5.13),.089,.061,'patina',7)
        b.tube(p,q,.091,.091,'patina',6)
    b.tube(at(top+4.881),at(top+6.143),.14,.043,'patina',9)
    b.tube(at(top+5.21),at(top+5.568),.24,.104,'trim',8)
    return b,(gate_x,0,centre)


def gate(kit,x,half,r,h,level):
    """The conjectural gate which closes the street beyond the winding road."""
    b=kit.Batch()
    base=level-27
    walk=level+h+1.421
    arched_wall(b,kit.transform,(x+half,level,0),pi/2,2*r+.12,walk-level,2*half,
                2*r,h-r,steps=24,soffit='trim')
    b.box((x,(level+base)/2-.039,0),(2*half,level-base,2*r+.5),'stone')
    b.box((x,level-.045,0),(2*half,.092,2*r),'paving')
    shut_leaves(b,x,level,r,h,'verdigris',True)
    # Bond the two towers and the coping on the vault at a common datum.
    for sign in (-1,1):
        tower,origin=watch_tower(kit,x,base,level,walk,r,sign)
        b.append(tower,origin)
        face=x+sign*half
        a=sign*pi/2
        b.arch((face+sign*.147,level+h-r,0),2*r,0,.371,.431,a,'trim',24)
        b.arch((face+sign*.31,level+h-r,0),2*r,0,.149,.257,a,'marble',24)
        b.box((face+sign*.157,level+h+.361,0),(.476,.598,.61),'marble')
        b.box((face+sign*.127,walk-.367,0),(.621,.452,2*r+.37),'trim')
        b.box((face-sign*.199,walk+.314,0),(.807,.776,2*r+.31),'stone')
        b.box((face-sign*.199,walk+.753,0),(.98,.146,2*r+.31),'trim')
        for j in (-1,0,1):
            cap=kit.Batch()
            merlon(cap,1.014,'stone',loop=not j)
            b.append(cap,(face-sign*.199,walk+.819,j*1.791),a)
    return b
