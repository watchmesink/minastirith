"""Seventh-circle royal precinct, in metres. See docs/CITADEL-3019.19.md.

East is +X. The hall is modelled facing local +Z, then rotated toward the
fountain. Positions express the relationships in the text, not surveyed sites.
"""
from math import cos, sin, pi
from citadel import arched_wall, facing

HALL = (-20., 0.)
TOWER = (-11., 0.)
HOUSE = (-63., 0.)
FEAST = (-15., -39.)
HALL_SCALE = (.80, .80, 1.)


def precinct():
    return dict(hall=HALL, tower=TOWER, residence=HOUSE, feastHall=FEAST,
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
    def section(y, top, r, end, dx=0):
        b.tube((x+dx,y,z), (x+dx,top,z), r, end, 'trim', 8, .94)
    b.box((x,1.66,z), (2.05,1.56,2.05), 'stone')
    b.box((x,2.53,z), (2.25,.21,2.25), 'trim')
    section(2.63, 5.32, .91, .54)
    section(5.32, 6.32, .54, .82)
    section(6.32, 6.67, .82, .31)
    section(6.65, 7.30, .30, .4)
    # Profile, crown points and draped mantle, turned towards the nave.
    inward=-1 if x>0 else 1
    section(6.61,7.15,.22,.37,.11*inward)
    section(6.14,6.87,.046,.265,.36*inward)
    section(6.92,7.13,.089,.055,.48*inward)
    for k in range(6):
        a=k*pi/3
        u,v=x+.37*cos(a),z+.37*sin(a)
        b.tube((u,7.39,v),(u,7.81+.08*(k%2),v),.107,0,'trim',4)
    b.tube((x-.3*inward,6.35,z),(x-.4*inward,2.68,z),.61,.95,'stone',7)
    section(7.25, 7.57+variant*.08, .42, .49)
    for side in (-1,1):
        for k in range(3):
            a = (k-1)*.65
            b.tube((x+side*.54*cos(a),5.41,z+.54*sin(a)),
                   (x+side*.88*cos(a),2.65,z+.88*sin(a)), .08,.15, 'trim',5)
        b.tube((x,6.14,z+side*.68), (x*.96,5.51,z+side*.81), .22,.19,'trim',6)
        b.tube((x*.96,5.51,z+side*.81),(x*.89,5.44+(.4 if side==variant else 0),z+side*.16),.19,.14,'trim',6)


def gallery(b, transform, furnishings):
    # The outer threshold, paved passage and open, metal-faced inner doors.
    for sign in (-1,1):
        b.box((sign*4.29,5.05,17.4),(1.38,8.35,10.2),'stone',shade=.79)
        b.box((sign*3.43,4.76,15.58),(.28,7.7,5.55),'metal')
        for y in (1.18,4.6,8.43):
            b.box((sign*3.26,y,15.58),(.12,.2,5.55),'gold')
        for z in (13.05,18.05):
            b.box((sign*3.26,4.76,z),(.12,7.7,.16),'silver')
        for z in (20.2,13.4):
            b.tube((sign*3.1,4.4,z),(sign*3.1,5.15,z),.19,.29,'flame',8)
            b.box((sign*3.32,4.28,z),(.73,.24,.63),'gold')
    b.box((0,9.40,17.4),(10,.8,10.2),'trim')
    arched_wall(b,transform,(0,0,12.76),0,42.5,29,.72,6.52,6.06,'stone',0,16)
    b.arch((0,6.06,12.82),6.52,0,.26,.25,0,'gold',16)
    # Paving with contrasting inlay all the way from the threshold to the dais.
    b.box((0,.49,0),(42.7,.84,45.05),'paving')
    b.box((0,.933,4.4),(5.4,.045,36.1),'trim')
    for s in (-1,1):
        b.box((s*2.88,.94,4.4),(.28,.06,36.1),'dark')
        b.box((s*3.10,.942,4.4),(.09,.06,36.1),'gold')
    for i in range(-2,5):
        b.box((0,.963,i*4.8),(1.4,.055,1.4),'dark',pi/4)
        b.box((0,1.002,i*4.8),(.74,.04,.74),'gold',pi/4)

    # Soffit of the nave. A single continuous vault under the outer roof.
    for j in range(20):
        def p(k,z):
            a=pi*k/20
            return (8.5*cos(a),18+8.5*sin(a),z)
        facing(b,[p(j,-22),p(j+1,-22),p(j+1,12.16),p(j,12.16)],'trim',(0,12,0),.88)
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
            for lo,hi,r,t,mat in [(2.1,2.45,1.31,1.12,'gold'),(2.45,16.3,1.08,.82,'dark'),
                                  (16.3,16.62,1.,1.,'gold'),(16.62,17.8,.85,1.57,'gold')]:
                b.tube((x,lo,z),(x,hi,z),r,t,mat,12)
            b.box((x,17.95,z),(3.1,.38,3.1),'trim')
            for dx,dz in ((.9,0),(-.9,0),(0,.9),(0,-.9)):
                b.tube((x+dx,16.55,z+dz),(x+dx*1.56,17.8,z+dz*1.56),.07,.27,'gold',5)
            if j:
                b.arch((x,18,z-3.15),5.78,0,.55,1.51,pi/2,'trim',10)
                effigy(b,x,z-3.15,1 if j%2 else -1)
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
    # A high empty seat beneath a crowned canopy. The Steward sits below it.
    for j in range(13):
        b.box((0,1.03+j*.245,-17.13-j*.225),(13.8-j*.41,.25,9.26-j*.45),'trim')
    b.box((0,12.4,-21.53),(13.85,22.94,.26),'banner')
    for sign in (-1,1):
        for edge in (6.6,6.85):
            b.box((sign*edge,12.34,-21.34),(.084,22.76,.08),'gold')
    b.arch((0,17.52,-21.26),12.36,0,.31,.3,0,'gold',22)
    emblem(b,14.61,-21.18,1.62)
    for side in (-1,1):
        for x,y in [(2.2,2.05),(1.7,2.7),(1,4.02),(1.65,3.34),(0,3.89)]:
            if x==0 and side<0:continue
            x*=1.62*side
            y=y*1.62+14.61
            for k in range(5):
                a=k*pi*.4
                b.tube((x,y,-21.1),(x+.52*cos(a),y+.52*sin(a),-21.1),.115,.012,'silver',5)
        for k in range(5):
            x=side*(1.46+.33*k)
            z=-17.07+.15*k
            b.tube((x,11.02,z),(x,11.56-.053*k,z),.18,.05,'gold',6)
        b.tube((side*.96,5.13,-18.96),(side*.96,8.65,-18.96),.148,.104,'gold',8)
        b.tube((side*.96,8.65,-18.96),(side*.96,9.32,-18.96),.19,.01,'gold',8)
    b.box((0,6.64,-18.66),(1.61,3.16,.11),'banner')
    emblem(b,5.93,-18.51,.262)
    b.box((0,5.13,-18.12),(1.79,.24,1.48),'banner')
    for x in (-2.89,2.89):
        for z in (-16.82,-20.3):
            b.tube((x,4,z),(x,10.6,z),.27,.2,'trim',8)
            b.tube((x,10.36,z),(x,10.87,z),.24,.53,'gold',8)
    b.box((0,11,-18.54),(6.79,.4,4.79),'trim')
    for y,r,t in [(11.2,3.5,3.05),(12.2,3.05,1.76),(13.2,1.76,.42)]:
        b.tube((0,y,-18.54),(0,y+1,-18.54),r,t,'trim',12)
    for i in range(8):
        x,z=2.98*cos(i*pi/4),-18.54+2.98*sin(i*pi/4)
        b.tube((x,11.78,z),(x,13.75,z),.42,0,'gold',5)
    for ground,z,w,height,mat in [(4.1,-18.2,2.42,4.33,'trim'),(1.15,-12.95,1.32,1.97,'dark')]:
        b.box((0,ground+.45,z),(w,.91,w*.8),mat)
        b.box((0,ground+height/2,z-w*.36),(w,height,.25),mat)
        for side in (-1,1):
            b.box((w*.43*side,ground+1.12,z),(.21,.47,w*.8),mat)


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


def portico(b):
    # The stair rises to the hall floor rather than stopping in the courtyard.
    for j in range(4):
        b.box((0,.32+j*.169,26.67-j*.288),(29.8,.17,8.33-j*.576),'trim')
    for x in (-13.5,-4.5,4.5,13.5):
        b.box((x,1.52,26.9),(2.25,1.23,2.25),'stone')
        b.tube((x,2.13,26.9),(x,8.96,26.9),.93,.7,'trim',10)
        b.tube((x,8.96,26.9),(x,9.86,26.9),.79,1.19,'trim',8)
        b.box((x,10,26.9),(2.43,.34,2.43),'trim')
    for x in (-9,0,9):
        b.arch((x,10.08,26.9),7,0,1.16,1.84,0,'stone',16)
        b.arch((x,10.08,27.94),7,0,.28,.26,0,'trim',16)
        for y in (2.03,4.8,7.67):
            if x:
                b.box((x,y,22.36),(4.8,.19,.16),'metal')
        if x:
            b.box((x,4.53,22.36),(.19,8.01,.16),'metal')
    for x in (-13.5,13.5):
        b.arch((x,10.05,24.73),3.12,0,.91,1.3,pi/2,'trim',10)
    b.box((0,14.77,25.22),(29.6,.68,5.88),'trim')
    b.box((0,15.24,25.22),(30.36,.32,6.29),'trim')
    for x in range(-14,15,2):
        b.box((x,15.95,28),(.42,1.19,.5),'trim')
    b.box((0,16.54,28),(28.7,.23,.54),'trim')
    for x in (-12.7,-5.7,5.7,12.7):
        b.box((x,6.25,22.95),(1.19,7.55,.18),'banner')
        b.box((x,10.08,22.98),(1.48,.14,.23),'gold')
        emblem_at=type(b)()
        emblem(emblem_at,0,.02,.218)
        b.append(emblem_at,(x,6.72,23.08))


def gardens(b, kit, h):
    """Raised beds along the south walk, and the north-side guest lodging."""
    # The north guest house has a private arcade at the edge of the high city.
    guest=kit.Batch()
    bays=(-10,-5,0,5,10)
    windows=[(x-.84,x+.84,y,y+2.7,'dark') for x in bays for y in (1.55,6.1,10.05)]
    front=[o for o in windows if not(o[0]<0<o[1] and o[2]<3)]
    kit.facade(guest,26,14,(0,0,5.5),0,front+[(-1.3,1.3,0,3.98,'wood')])
    kit.facade(guest,26,14,(0,0,-5.5),pi,windows)
    for s in (-1,1):
        kit.facade(guest,11,14,(13*s,0,0),s*pi/2,[o for o in windows if abs(o[0])<4])
        guest.box((s*8.34,17,0),(1.2,5.2,1.19),'stone')
        guest.box((s*8.34,19.65,0),(1.62,.38,1.54),'trim')
    for y in (.4,5.26,9.52,13.8):
        guest.box((0,y,0),(26.53,.39,11.52),'trim')
    kit.roof(guest,26,11,14,4.2,True,'roof')
    for x in bays:
        arched_wall(guest,kit.transform,(x,0,8.5),0,5,5.4,.84,3.88,2.88,'stone',0,10)
        guest.arch((x,2.88,8.52),3.88,0,.29,.34,0,'trim',10)
    guest.box((0,5.5,6.99),(25.93,.36,3.53),'trim')
    b.append(guest,(0,h,-66))
    # A sheltered walk connects the private garden and the court. Keep the
    # centreline between the old Tree and the entrance clear.
    for i in range(-4,5):
        x=i*6
        for z in (50,56):
            arched_wall(b,kit.transform,(x,h,z),pi,6,8.9,.94,4.88,5.35,'stone',0,10)
            b.arch((x,h+5.35,z-.08),4.88,0,.32,.28,pi,'trim',10)
    b.box((0,h+9,53.42),(55.5,.57,8.05),'trim')
    g=kit.Batch()
    kit.roof(g,7.86,55,9.28,2.65,True,'roof')
    b.append(g,(0,h,53.43),pi/2)
    for x in (-17.5,17.5):
        b.box((x,h+.44,34),(24.5,.4,16.3),'trim')
        b.box((x,h+.65,34),(23.55,.19,15.4),'garden')
        for s in (-1,1):
            b.box((x+s*11.52,h+.96,34),(.65,.62,15.15),'leaves',shade=.69)
            b.box((x,h+.98,34+s*7.31),(22.58,.65,.59),'leaves',shade=.68)
            for k in (-1,1):
                kit.tree(b,x+s*9.5,h+.71,34+k*5.2,.72+.09*s*k,'cypress',int(x+18)+k)
    for x,z in [(-54,24),(-52,-24),(-19,-56),(19,-56),(32,31),(32,42),(-34,44)]:
        b.tube((x,h+.25,z),(x,h+.86,z),1.35,1.61,'trim',10)
        kit.tree(b,x,h+.86,z,.84,'cypress',int(z))
    for x in (-3.81,3.81):
        for z in (24,45):
            b.append(kit.lamp,(x,h+.25,z))
