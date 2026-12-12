"""Two lodgings described in The Return of the King V.1. Local fronts face +Z."""
from math import pi

from circles import HEIGHTS, radial
from street import herb_pot

INN = (279.8, 0, 9.0)
STABLE_ANGLE = -1.90
STABLE = radial(96.5, STABLE_ANGLE, HEIGHTS[5])


def inn_plot(house):
    """Replace only the four mid-row lots adjoining the south of the avenue."""
    x, _, z = house['position']
    return house['level'] == 0 and house['row'] in ('mid_in', 'mid_out') and 267 < x < 293 and 0 < z < 26


def lodging(Batch, facade, roof, w, d, h, levels, bays, hip=True):
    """Deep window reveals, a slate roof, plinth and projecting eaves."""
    b = Batch()
    for origin, yaw, width, count in (((0,0,d/2),0,w,bays), ((0,0,-d/2),pi,w,bays),
                                      ((w/2,0,0),pi/2,d,2), ((-w/2,0,0),-pi/2,d,2)):
        lights = []
        for floor in range(levels):
            for j in range(count):
                x = width*((j+.5)/count-.5)
                sill = 1.16+floor*h/levels
                if yaw == 0 and not floor and abs(x)<.1:
                    lights.append((x-.9,x+.9,0,2.96,'wood'))
                else:
                    lights.append((x-.51,x+.51,sill,sill+1.75,'dark' if (j+floor*3)%11 else 'glow'))
        facade(b,width,h,origin,yaw,lights)
    for y,thick,extra,mat in ((.1,.42,.3,'stone'),(h-.28,.21,.37,'trim'),(h-.07,.19,.61,'stone')):
        b.box((0,y,0),(w+extra,thick,d+extra),mat)
    top = Batch()
    roof(top,d,w,0,2.22,hip,'roof')
    b.append(top,(0,h,0),pi/2)
    return b


def hanging_lamp(b,x,y,z):
    b.box((x,y,z+.45),(.085,.095,1.05),'metal')
    b.tube((x,y-.5,z+.87),(x,y,z+.87),.038,.038,'metal',5)
    b.tube((x,y-.91,z+.87),(x,y-.46,z+.87),.145,.205,'lamp',6)
    b.tube((x,y-.46,z+.87),(x,y-.32,z+.87),.26,.07,'metal',6)
    b.tube((x,y-.96,z+.87),(x,y-.9,z+.87),.165,.19,'metal',6)
    for dx in (-.136,.136):
        b.tube((x+dx,y-.91,z+.87),(x+dx*1.35,y-.46,z+.87),.02,.024,'metal',5)


def guesthouse(Batch, facade, roof):
    """Two projecting wings enclosing a narrow green and a full-width porch."""
    b = Batch()
    b.append(lodging(Batch,facade,roof,20.8,6.6,11.52,3,9),(0,.74,-12.1),shade=.76)
    b.box((0,.29,-12.1),(21,.9,6.74),'stone',shade=.64)
    for side in (-1,1):
        wing = lodging(Batch,facade,roof,5.25,8.8,8.13,2,3,False)
        b.append(wing,(side*7.75,0,-4.4),shade=.78)
        b.box((side*8.63,9.23,-6.8),(.98,3.8,1.02),'stone')
        b.box((side*8.63,11.19,-6.8),(1.19,.25,1.21),'trim')
        hanging_lamp(b,side*6.37,3.68,.04)
        hanging_lamp(b,side*9.29,3.68,.04)
        for floor in (1,2):
            b.box((side*7.75,floor*4.05-.29,.04),(5.38,.21,.38),'trim')
        for dx in (-1.75,0,1.75):
            b.arch((side*7.75+dx,6.97,.13),1.01,0,.14,.21,0,'trim',9)
    b.box((0,.31,-7.65),(10.32,.88,2.46),'paving')
    for j in range(4):
        b.box((0,.06+.075*j,-5.22-.34*j),(9.83,.24+.15*j,.35),'trim')
    b.box((0,.005,-2.61),(10.23,.226,4.97),'garden')
    for x in (-4.8,-2.88,-.96,.96,2.88,4.8):
        for lo,hi,r1,r2 in ((.74,1.02,.34,.33),(1.02,1.16,.28,.21),
                            (1.16,3.96,.21,.166),(3.96,4.18,.18,.34),(4.18,4.39,.34,.34)):
            b.tube((x,lo,-6.86),(x,hi,-6.86),r1,r2,'trim',10)
    b.box((0,4.48,-7.72),(10.5,.28,2.55),'trim')
    b.box((0,4.68,-7.72),(10.52,.14,2.61),'roof')
    for x in (-3.84,-1.92,0,1.92,3.84):
        b.arch((x,3.46,-6.86),1.54,0,.163,.33,0,'trim',12)
    # Shade beneath the eave and a continuous timber fascia.
    for z in (-8.38,-7.77,-7.16):
        b.box((0,4.29,z),(10.36,.16,.13),'wood')
    for sign in (-1,1):
        herb_pot(b,sign*4.45,.75,-7.64,sign)
        herb_pot(b,sign*4.5,.12,-.75,sign*2)
        b.box((sign*4.98,.12,-2.61),(.22,.15,4.94),'trim')
        b.box((sign*.79,2.17,-8.88),(.08,2.86,.13),'metal')
        for y in (1.19,3.18):
            b.box((sign*.46,y,-8.94),(.69,.09,.08),'metal')
        b.tube((sign*.16,2.15,-8.94),(sign*.16,2.15,-8.75),.057,.069,'gold',8)
        # Lead transoms and small upper panes catch different light from the recess.
        for j in range(2):
            for k in range(1,4):
                x=sign*k*20.8/9
                y=6.9+3.84*j
                b.box((x,y,-9.006),(1.04,.077,.085),'metal')
                b.box((x,y+.38,-9.035),(.964,.64,.04),'dark',shade=.69+.13*k)
    for y in (4.72,8.48):
        b.box((0,y,-8.8),(10.34,.16,.21),'trim',shade=.86)
    for x in (-1.32,1.32):
        hanging_lamp(b,x,3.95,-8.8)
    world = Batch()
    world.append(b,INN,pi)
    return world


def messengers(Batch, facade, roof):
    """Three shaded stalls with half doors and a two-storey riders' lodging."""
    b = Batch()
    b.append(lodging(Batch,facade,roof,8,7.6,7.7,2,3),(6.34,0,0),shade=.91)
    hanging_lamp(b,5.11,3.73,3.8)
    x0 = -4
    b.box((x0,-.045,0),(12.48,.21,7.8),'paving')
    b.box((x0,2.19,-3.62),(12.45,4.52,.39),'stone')
    for x in (-10,-6,-2,2):
        b.box((x,1.07,0),(.39,2.21,7.53),'stone')
        b.box((x,3.13,-2.35),(.39,2.28,2.91),'wood')
        b.box((x,2.21,3.5),(.52,4.58,.57),'wood')
        b.box((x,.36,3.5),(.76,.86,.8),'trim')
        for side in (-1,1):
            b.tube((x,3.01,3.5),(x+.96*side,4.1,3.5),.136,.136,'wood',4)
    for x in (-8,-4,0):
        b.box((x,.77,3.42),(3.52,1.49,.18),'wood')
        for y in (.22,1.35):
            b.box((x,y,3.53),(3.55,.12,.08),'metal')
        b.box((x,.58,2.71),(3.29,.98,.89),'wood')
        b.box((x,1.08,2.71),(3.36,.18,.87),'cloth')
        hanging_lamp(b,x,4.29,3.71)
    b.box((x0,4.19,3.61),(12.5,.44,.51),'wood')
    b.box((x0,4.42,0),(12.63,.18,7.92),'wood')
    top = Batch()
    roof(top,7.72,12.41,0,2.61,True,'roof_warm')
    b.append(top,(x0,4.51,0),pi/2)
    for x in (-10,2):
        b.box((x,3.29,1.33),(.32,2.27,4.36),'stone')
    for x in (-8,-4,0):
        b.box((x,-.01,5.04),(3.95,.16,2.1),'paving',shade=.81)
    world = Batch()
    world.append(b,STABLE,pi/2-STABLE_ANGLE)
    return world
