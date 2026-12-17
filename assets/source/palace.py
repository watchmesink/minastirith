"""Seventh-circle royal precinct, in metres. See docs/CITADEL-3019.19.md.

East is +X. The hall is modelled facing local +Z, then rotated toward the
fountain. Positions express the relationships in the text, not surveyed sites.
"""
from city_plan import place

from math import cos, sin, pi
from sculpture import ancestor
import royal
import undercroft
import chambers
import high_city
import hall_doors
from citadel import arched_wall, facing

HALL = (-20., 0.)
TOWER = (-11., 0.)
HOUSE = (-61.6, 0.)
MESS = (13., -64.46)
BUTTERY = (undercroft.HATCH, undercroft.AISLE+2.83)
GUESTS = chambers.SITE
FEAST = (-15., -39.)
HALL_SCALE = (.80, .80, 1.)


def precinct():
    street=undercroft.PAVEMENT
    room_walk=[(x,street,z) for x,z in high_city.LANE]
    room_walk.extend((x,street+y,z) for x,y,z in chambers.approach())
    return dict(northWalk=room_walk,storesWalk=undercroft.approach(),hall=HALL, tower=TOWER, residence=HOUSE, feastHall=FEAST,
                northGuestHouse=GUESTS, guardMess=MESS, buttery=BUTTERY,
                northDoor=(undercroft.X,undercroft.PAVEMENT,undercroft.START-.66),
                butteryFloor=undercroft.FLOOR,northLane=high_city.LANE,
                northChamberFloor=street+chambers.FLOOR,
                northWindows=tuple((GUESTS[0]+x,GUESTS[1]-chambers.DEPTH/2) for x in chambers.WINDOWS),
                whiteTree=(36., 0.), fountain=(42., 0.), towerHeight=91.44,
                source='ROTK V.1, VI.5-6; HoME IX, Many Partings; reconstruction')


def emblem(b, y, z, s):
    """A branching silver tree in relief, with seven gilt points."""
    def p(x, h):
        return (x*s, y+h*s, z)
    b.tube(p(0, 0), p(0, 3.9), .22*s, .06*s, 'silver', 7)
    for side in (-1, 1):
        for x, h, reach, rise in [(0, .4, 1, -.4), (0, 1.4, 1.4, .45),
                                  (1.4, 1.85, .3, .85), (1.4, 1.85, .8, .2),
                                  (0, 2.45, .85, .65), (.85, 3.1, .14, .92),
                                  (.85, 3.1, .8, .24)]:
            b.tube(p(side*x,h), p(side*(x+reach),h+rise), .112*s, .05*s, 'silver', 5)
    for i in range(-3,4):
        a = i*.41
        x, h, _ = p(2.94*sin(a), 2.15+2.94*cos(a))
        for t in (1, -1):
            b.tube((x,h,z), (x,h+t*.24*s,z), .14*s, 0, 'gold', 4)


def effigy(b, x, z, variant):
    """Carved royal effigies, each on a plinth between two marble columns."""
    b.box((x,1.66,z), (2.05,1.56,2.05), 'stone')
    b.box((x,2.53,z), (2.25,.21,2.25), 'trim')
    b.box((x,1.19,z), (2.19,.48,2.19), 'trim')
    b.box((x,2.29,z), (2.16,.23,2.16), 'trim')
    ancestor(b,(x,2.634,z),-pi/2 if x>0 else pi/2,2.86,variant)


def capital(b,x,z,sign):
    """Carved foliage and the heads of beasts above the dark monoliths."""
    for k in range(12):
        a=k*pi/6
        def at(y,r,d=0):
            return (x+cos(a)*r-sin(a)*d,y,z+sin(a)*r+cos(a)*d)
        # A bifurcated leaf, curled tip and raised central vein.
        p=at(16.56,.91)
        q=at(17.26,1.47)
        tip=at(17.78,1.73)
        for s in (-1,1):
            edge=at(17.5,1.59,s*.31)
            face=[p,at(17.13,1.34,s*.22),edge,tip,q]
            b.face(face if s>0 else face[::-1],'gold',.88)
        b.tube(p,q,.051,.086,'gold',5)
        b.tube(q,tip,.086,.027,'gold',5)
    # Two small lions looking out into the nave on each capital.
    for s in (-1,1):
        def head(out,y,offset=0):
            return (x-sign*out,y,z+s*(.91+offset))
        b.tube(head(1.26,17.28),head(1.69,17.32),.426,.326,'black_marble',8)
        b.tube(head(1.66,17.23),head(1.92,17.12),.245,.19,'gold',7)
        for ear in (-1,1):
            b.tube(head(1.37,17.47,.22*ear),head(1.52,17.82,.35*ear),.17,.01,'gold',5)
            b.tube(head(1.62,17.38,.16*ear),head(1.76,17.41,.18*ear),.068,.043,'gold',5)


def gallery(b, transform, furnishings):
    hall_doors.passage(b,HALL_SCALE[0]/HALL_SCALE[2])
    span=hall_doors.INNER_RADIUS*2
    spring=hall_doors.INNER_SPRING
    arched_wall(b,transform,(0,0,12.76),0,42.5,29,.72,span,spring,'stone',0,16)
    b.arch((0,spring,12.82),span,0,.26,.25,0,'gold',16)
    # The pattern runs through the white stone. A single flat upper
    # surface keeps the reflected architecture continuous across the inlay.
    b.box((0,.49,0),(42.7,.84,45.05),'hall_floor')

    # Soffit of the nave. A single continuous vault under the outer roof.
    for j in range(20):
        def p(k,z):
            a=pi*k/20
            return (8.5*cos(a),18+8.5*sin(a),z)
        facing(b,[p(j,-22),p(j+1,-22),p(j+1,12.16),p(j,12.16)],'vault',(0,12,0),.88)
    b.box((0,14.4,-21.96),(42.6,28.8,.48),'stone')
    # Only the fittings inside the enclosed nave are streamed with proximity.
    # The floor, west wall, entry passage and vault stay with the outer shell.
    b=furnishings
    stations=[-20,-13.7,-7.4,-1.1,5.2,11.5]
    for j,z in enumerate(stations):
        b.arch((0,18,z),16.45,0,.38,.42,0,'gold',20)
        for side in (-1,1):
            x=8.5*side
            b.box((x,1.49,z),(2.65,1.22,2.65),'trim')
            royal.monolith(b,x,z)
            b.box((x,17.95,z),(3.1,.38,3.1),'trim')
            capital(b,x,z,side)
            for dx,dz in ((.9,0),(-.9,0),(0,.9),(0,-.9)):
                b.tube((x+dx,16.55,z+dz),(x+dx*1.56,17.8,z+dz*1.56),.07,.27,'gold',5)
            if j:
                b.arch((x,18,z-3.15),5.78,0,.55,1.51,pi/2,'trim',10)
                effigy(b,x,z-3.15,j+(0 if x<0 else 5))
            # Direct light enters under the higher clerestory.
            b.box((side*14.75,21.5,z),(12.2,.6,.48),'trim')
    for side in (-1,1):
        b.box((side*14.66,22.07,-5),(12.45,.52,34.3),'trim')
        b.box((side*8.46,21.4,-5),(.54,1.06,34.3),'trim')
        b.box((side*6.02,23.72,-5),(.21,.21,34.3),'gold')
        for z in stations[1:]:
            for dx in (-1,1):
                # Gilded diagonal ribs meet on the crown of the vault.
                for k in range(6):
                    def rib(j):
                        a=pi*.5*j/6
                        return (side*8.22*cos(a),18+8.22*sin(a),z-3.15+dx*3.15*(1-j/6))
                    b.tube(rib(k),rib(k+1),.098,.098,'gold',5)
            if side>0:b.tube((0,25.79,z-3.15),(0,26.35,z-3.15),.26,.45,'gold',8)
    # Fine gilded interlace between the structural ribs of the high vault.
    for i in (-3,-2,-1,1,2,3):
        for line in (-1,1):
            last=None
            for j in range(85):
                a=pi/2+i*.354+.128*line*sin(pi*j/8.4)
                p=(8.28*cos(a),18+8.28*sin(a),-20+j*.375)
                if last:b.tube(last,p,.047,.047,'gold',4)
                last=p
    royal.dais(b,emblem)


def hall_sides(b, transform, Batch):
    """Deep arched windows open into the aisles. No opaque shell behind them."""
    for side in (-1,1):
        flank=Batch()
        for i in range(6):
            x=(i-2.5)*7.5
            arched_wall(flank, transform, (x,0,0), 0,7.50,30,1.07,4.24,15.2,'stone',4.4,12)
            flank.arch((x,15.2,.13),4.24,0,.37,.45,0,'trim',12)
            flank.box((x,4.28,.08),(5,.33,1.76),'trim')
            for dx in (-2.31,0,2.31):
                flank.box((x+dx,9.82,-.26),(.27,10.98,1.02),'trim')
            for dx in (-1.06,1.06):
                flank.arch((x+dx,15.2,-.18),1.85,0,.21,.56,0,'trim',8)
            flank.box((x,10,-.23),(4.34,.15,.25),'metal')
            for dx in (-1.,1.):
                flank.box((x+dx,24.56,.04),(1.42,5.3,.12),'dark')
                flank.arch((x+dx,27.15,.13),1.42,0,.21,.3,0,'trim',8)
            flank.box((x,21.77,.33),(4.75,.38,.85),'trim')
        for k in range(1,6):
            x=-22.5+k*7.5
            for y,ht,dep in [(5.9,11.8,2.35),(15.2,6.8,1.7),(23.55,9.9,1.05)]:
                flank.box((x,y,dep*.5),(1.32,ht,dep),'stone')
                flank.box((x,y+ht*.5,dep*.5),(1.53,.39,dep+.22),'trim')
            flank.tube((x,28.6,.6),(x,33.3,.6),.89,0,'trim',4)
        b.append(flank,(side*21.5,0,0),side*pi/2)


def bell(b, yoke, scale):
    """Lathed bell with a hollow mouth and a clapper. Local origin at its head."""
    section=[(0,.012),(.65,.012),(.819,.094),(.893,.246),
             (.921,.31),(.921,.4),(.895,.453),(.908,.664),(.948,1.04),
             (1.024,1.432),(1.128,1.714),(1.189,1.794),(1.19,1.863),
             (1.282,2.061),(1.465,2.225),(1.46,2.331),(1.383,2.419),
             (1.217,2.389),(1.052,2.046),(.87,1.49),(.713,.59),(.625,.267),(0,.252)]
    def at(r,v,a=0):return (r*cos(a)*scale,yoke-v*scale,r*sin(a)*scale)
    def rib(t,k):
        r,v=section[t]
        return at(r,v,2*pi*k/40)
    for i in range(1,len(section)):
        mat='gold' if i in (5,12,15) else 'patina'
        for j in range(40):
            quad=[rib(i-1,j),rib(i-1,j+1),rib(i,j+1),rib(i,j)]
            if i==1:quad.pop(0)
            if i==len(section)-1:quad.pop()
            b.face(quad,mat,.771 if i<17 else .58)
    b.tube(at(0,.252),at(0,2.734),.076,.047,'metal')
    b.tube(at(0,2.181),at(0,2.36),.138,.212,'metal',10)
    b.tube(at(0,2.36),at(0,2.5),.211,.097,'metal',10)
    for u in (-.456,.456):
        b.tube(at(u,0),at(u,-.691),.094,.093,'metal',8)
    return b


def belfry(hall,Batch,transform,x,z):
    """A roofed bell chamber over the outer vestibule (RotK V.1).
    The two corner piers bear on the front and cross-wall, leaving the
    tall end window unobstructed and admitting light to the lower bay.
    """
    b=Batch()
    for side in (-1,1):
        for foot in (-3.29,5.113):
            b.box((side*2.97,14.989,foot),(1.19,29.96,.846),'stone')
            b.box((side*2.98,18.71,foot),(1.349,.46,1.021),'trim')
        b.arch((2.976*side,15.72,.911),7.64,0,.628,.981,pi/2,'trim',20)
    b.box((0,19.81,.91),(7.11,.53,8.46),'trim')
    b.box((0,31.6,0),(7.4,3.2,7.4),'stone')
    b.box((0,33.146,0),(7.81,.408,7.83),'trim')
    for yaw in (0,pi*.5,pi,pi*1.5):
        face=Batch()
        arched_wall(face,transform,(0,33.25,3.7),0,7.4,7.75,.799,3.46,4.932,'stone',0,20)
        face.arch((0,38.182,3.81),3.46,0,.374,.301,0,'trim',20)
        face.arch((0,38.182,3.752),4.225,0,.119,.359,0,'marble',20)
        for s in (-1,1):
            u=s*1.958
            for lo,hi,w,t in [(33.29,33.94,.322,.297),(33.94,37.64,.215,.175),
                              (37.64,37.944,.194,.339),(37.944,38.182,.339,.332)]:
                face.tube((u,lo,3.759),(u,hi,3.759),w,t,'trim',12)
            face.box((s*3.186,37.052,3.639),(.51,7.71,.497),'trim')
            face.box((s*2.711,38,3.714),(1.88,.245,.53),'trim')
        # A low stone rail keeps the centre of the opening free.
        for j in range(-4,5):
            face.tube((j*.368,33.29,3.433),(j*.368,34.29,3.433),.094,.074,'trim',7)
        face.box((0,34.36,3.438),(3.67,.182,.405),'trim')
        for j in range(-6,7):
            face.box((j*.56,40.684,3.851),(.293,.52,.47),'trim')
        b.append(face,yaw=yaw)
    # The upper bell frame spans opposite piers, with diagonal braces.
    frame=Batch()
    for sx in (-2.134,2.134):
        frame.box((sx,36.591,0),(.311,6.77,.498),'wood')
        for side in (-1,1):
            frame.tube((sx,36.41,0),(sx,33.518,side*1.638),.15,.179,'wood',4)
    frame.box((0,39.105,0),(5.65,.42,.63),'wood')
    for s in (-1,1):
        frame.box((s*.45,39.113,0),(.174,.48,.699),'metal')
    bell(frame,38.57,1.124 if x<0 else .938)
    b.append(frame,yaw=pi/4 if x<0 else -pi/4)
    # Open lantern on eight colonnettes. The dome bears on the upper ring.
    for y,h,size in [(40.954,.152,8.28),(41.32,.592,8.72),(41.705,.217,8.874),(41.89,.24,8.43)]:
        b.box((0,y,0),(size,h,size),'trim')
    for k in range(8):
        a=k*pi/4+pi/8
        def q(y):return 2.719*cos(a),y,2.719*sin(a)
        for v,u,r,d in [(41.97,42.33,.481,.457),(42.33,42.591,.45,.346),
                        (42.59,45.14,.323,.27),(45.14,45.367,.29,.486),
                        (45.367,45.627,.482,.467)]:
            b.tube(q(v),q(u),r,d,'trim',10)
    for y,h,r in [(45.6,.221,3.327),(45.821,.266,3.122),(46.087,.119,3.267)]:
        b.tube((0,y,0),(0,y+h,0),r,r,'trim',8)
    for j in range(12):
        a,c=j*pi/24,(j+1)*pi/24
        def rib(t,angle):return 3*cos(t)*cos(angle),46.2+3*sin(t),3*cos(t)*sin(angle)
        for k in range(24):
            lo,hi=k*pi/12,(k+1)*pi/12
            if j==11:b.face([rib(a,lo),rib(c,lo),rib(a,hi)],'trim')
            else:b.quad(rib(a,lo),rib(c,lo),rib(c,hi),rib(a,hi),'trim')
            if k%3==0:b.tube(rib(a,lo),rib(c,lo),.082,.079,'marble',6)
    b.tube((0,49,0),(0,49.55,0),.336,.233,'trim',10)
    b.tube((0,49.43,0),(0,50.8,0),.167,.053,'gold',8)
    hall.append(b,(x,0,z))


def portico(b):
    # Extend all four treads equally on the east. Keep the inner edge
    # against the doors and a full landing in front of the portico piers.
    for j in range(4):
        b.box((0,.32+j*.169,27.01-j*.288),(29.8,.17,9.01-j*.576),'trim')
    for x in (-13.5,-4.5,4.5,13.5):
        hall_doors.column(b,x,26.9,HALL_SCALE[0]/HALL_SCALE[2])
    for x in (-9,0,9):
        b.arch((x,10.08,26.9),7,0,1.16,1.84,0,'stone',16)
        b.arch((x,10.08,27.94),7,0,.28,.26,0,'trim',16)
    hall_doors.portico_doors(b,HALL_SCALE[0]/HALL_SCALE[2])
    for x in (-13.5,13.5):
        b.arch((x,10.05,24.73),3.12,0,.91,1.3,pi/2,'trim',10)
    b.box((0,14.77,25.22),(29.6,.68,5.88),'trim')
    b.box((0,15.24,25.22),(30.36,.32,6.29),'trim')
    for x in range(-14,15,2):
        b.box((x,15.95,28),(.42,1.19,.5),'trim')
    b.box((0,16.54,28),(28.7,.23,.54),'trim')
    for x in (-12.061,-5.869,5.869,12.061):
        hall_doors.hanging(b,x)


def service_halls(b, kit, h):
    """The northern lodging, the guard mess and stores, and a paved south walk."""
    place(b,'chamber',chambers.lodging(kit),(GUESTS[0],h+.25,GUESTS[1]))
    high_city.upper_houses(b,kit,h)
    undercroft.build(b,kit)
    # The small mess of the guard is separate from Merethrond and
    # from the subterranean buttery reached from the north tower door.
    (x,z),width,depth,height=MESS,19.3,10,8.8
    hall=kit.Batch()
    openings=[(-1.45,1.45,.625,5.036,'oak')]
    openings.extend((i-.64,i+.64,2.23,6.52,'dark')
                    for i in (-7.56,-4.4,4.4,7.56))
    kit.facade(hall,width,height,(0,0,depth/2),0,openings,arched=True)
    kit.facade(hall,width,height,(0,0,-depth/2),pi,openings[1:],arched=True)
    for side in (-1,1):
        kit.facade(hall,depth,height,(side*width/2,0,0),pi/2*side,
                   [(-.75,.75,3.69,6.23,'dark')],arched=True)
        for u in (.271,.606,.967):
            hall.box((side*u*width/2,height*.47,depth/2+.2),(.72,.93*height,.8),'stone')
        hall.box((side*(width/2-2),height+1.62,-1.27),(1.25,5.2,1.4),'stone')
        hall.box((side*(width/2-2),height+4.21,-1.27),(1.58,.42,1.69),'trim')
    for k in range(2):
        hall.box((0,.309+.13*k,depth/2+.315-k*.179),(3.74-.26*k,.136,.52),'trim')
    hall.box((0,.35,0),(width+.55,.55,depth+.6),'stone',shade=.81)
    hall.box((0,height-.1,0),(width+.68,.42,depth+.62),'trim')
    gable=kit.Batch()
    kit.roof(gable,depth,width,height,3.71,True,'roof')
    hall.append(gable,yaw=pi/2)
    place(b,'mess',hall,(x,h,z))
    # The forecourt of the southern cloister is paved. The substantial
    # greensward with living trees belongs to the Houses of Healing (V.8).
    arcade=high_city.cloister(kit)
    b.append(arcade,(0,h,0))
    b.plan.update(arcade.plan)
    for x in (-10.74,10.74):
        for dx in (-6.26,6.26):
            b.box((x+dx,h+.249,34.8),(.55,.05,16.8),'stone',shade=.64)
        for dz in (-8.4,8.4):
            b.box((x,h+.249,34.8+dz),(13.08,.05,.56),'stone',shade=.64)
        for i in range(-3,4):
            b.box((x+1.59*i,h+.26,34.8),(1.05,.045,1.05),'trim',pi/4,.79)
        b.box((x,h+.74,45.6),(7,.2,1.26),'trim')
        for j in (-1,1):
            b.box((x+2.67*j,h+.46,45.6),(.83,.54,1.18),'stone')
    for x in (-3.81,3.81):
        for z in (24,45):
            b.append(kit.lamp,(x,h+.25,z))
