"""Lower-circle tenements. All extensions face the street in local +Z.

The household density and the plan of individual courts are reconstruction.
Keep the original lot, street alignment and reserved walks at every gate.
"""
import math

from carpentry import landing_support, stair_flight
from circles import GATES, GROUND, STOREY, kit_height, row_frame, street_width, outer_streets


# From the left edge of the court. Landings meet, but never overlap, the runs.
START=1.34
TURN=4.38
RETURN=TURN+.53
UPPER_DOOR=.706
STAIR_BAY=TURN+1.104
# The surface of the street is 25 mm above the house datum. A shallow
# flagstone at the foot of the outdoor stair carries posts and goods.
FOOTING=.047


def populate(plot):
    house = {**plot, 'kit': list(plot['kit'])}
    level, row = plot['level'], plot['row']
    if level > 1:
        return house
    w, d, floors, style, _ = house['kit']
    if floors <= 4:
        house['kit'][2] += 1
        house['raised'] = True

    # A recessed frontage has room for a side wing beside a little open
    # court. The middle 6.4 m of the lane stays unobstructed even if two
    # extensions face one another. Leave the main approaches clear.
    x, _, z = plot['position']
    if abs(plot['angle']-GATES[level])*math.hypot(x, z) < 34 or w < 8:
        return house
    setback = row_frame(level, row)[1] - d
    road = outer_streets(0)[0][1] if level == 0 and row in ('mid_out', 'outer') else street_width(level)
    available = setback + road/2 - 3.3
    if setback >= 1.19 and available >= 2.84:
        house['wing'] = dict(width=round(min(3.65, w*.36), 2),
                             depth=round(min(3.65, available), 2),
                             floors=min(house['kit'][2]-1, 2+style % 2))
    elif w >= 9.2 and available >= 2.35 and style % 3 != 0:
        house['stairs'] = True
    return house


def court_front(openings, width, wing, stairs):
    """Reserve the return wall and the stair landing before cutting openings."""
    end = -width/2 + (wing['width'] if wing else STAIR_BAY)
    visible = [o for o in openings if o[0] > end+.07 or
               o[2] >= (kit_height(wing['floors'])+1.4 if wing else GROUND+STOREY)]
    if not any(o[2]==0 and o[4]=='wood' for o in visible):
        # A broad carriage door can coincide with the foot of a stair.
        # Give the remaining shop its own entrance on the open half.
        x = (end+width/2)*.5
        visible = [o for o in visible if o[2] >= GROUND or o[1] < x-.9 or o[0] > x+.9]
        visible.append((x-.76,x+.76,0,2.86,'wood'))
    if stairs:
        visible.append((-width/2+UPPER_DOOR-.526, -width/2+UPPER_DOOR+.526, GROUND, GROUND+2.44, 'wood'))
    return visible


# The door, sill heights and neighbouring windows use the same 1.4 m
# allowance above the head of each wing. Keep even the ridge capping in it.
def wing_form(width,depth,style):
    seed=round(100*width)*31+round(100*depth)*17+43*style
    return ('gable','hip','across','terrace','hipped-gable','hip','gable')[seed%7]


def wing_roof(b,width,depth,style,detail,solid=False):
    """Roofs of the smaller returns, centred on the top of the walls."""
    from roofs import slate_cap
    form=wing_form(width,depth,style)
    seed=style+round(width*24)+round(depth*31)
    if form!='terrace':
        tone=.701+.053*(seed%7)
        tiles='roof_warm' if seed%5==0 else 'roof'
        rise=(1.021 if form=='gable' else .794)+.038*(seed%3)
        cover=type(b)()
        slate_cap(cover,width+.145,depth+.037,rise,form,tiles,tone,detail,solid=solid)
        b.append(cover,(0,-.096,-.028))
        if detail:
            # A darker weathering course above the limewashed cornice.
            b.box((0,.063,depth*.5+.061),(width+.231,.082,.139),'metal',shade=.7)
        return
    x,z=width/2,depth/2
    b.box((0,.071,0),(width+.076,.162,depth+.082),'paving')
    for side in (-1,1):
        b.box((side*(x-.132),.532,0),(.271,.802,depth),'stone')
        b.box((side*(x-.132),.951,0),(.356,.106,depth+.047),'trim')
    # Leave the fourth side against the wall of the parent house.
    b.box((0,.532,z-.125),(width-.534,.802,.266),'stone')
    b.box((0,.951,z-.125),(width+.131,.106,.355),'trim')
    # A short hatch with a weathered cover, visible from the next street.
    b.box((0,.292,-z+.811),(.91,.287,1.091),'stone')
    b.box((0,.457,-z+.811),(1.027,.109,1.182),'wood')
    if not detail:return
    for k in range(6):
        b.box(((k-2.5)*.166,.521,-z+.811),(.158,.026,1.163),'wood',shade=.69+.084*((k+style)%5))
    for edge in (-.41,.41):
        b.box((0,.539,-z+.811+edge),(.976,.021,.083),'metal')
    for j in range(5):
        u=(j-2)*width*.218
        b.box((u,.77,z+.04),(.146,.376,.124),'trim')
        b.box((u,.59,z+.061),(.174,.104,.15),'trim')


def shutters(b,x,y,face,style,level):
    """Paired shutters with pivots on the two jambs. Opening angles and
    pigments vary from floor to floor. The lower edge clears the sill.
    """
    colors=((.836,.72,.654),(.639,.84,.864),(1.086,.847,.702),
            (.611,.785,.674),(.71,.744,.76),(.855,.675,.462))
    seed=style*7+level*31
    tone=colors[(style+level//2)%len(colors)]
    for side in (-1,1):
        tilt=(.018,.028,.141,.246,.309)[(seed*13+side+level)%5]
        co,si=math.cos(tilt),math.sin(tilt)
        yaw=-side*tilt
        def point(u,v,w):
            return x+side*(.516+co*u-si*w),y+v,face+.064+si*u+co*w
        for j in range(3):
            shade=.811+.118*((seed+side+j)%4)
            b.box(point(.077+.155*j,1.921,0),(.149,1.607,.065),'wood',yaw,tuple(v*shade for v in tone)+(1.,))
        for h in (1.332,2.481):
            b.box(point(.22,h,.046),(.452,.061,.03),'metal',yaw)
            b.box(point(.011,h,-.038),(.053,.067,.162),'metal',yaw)
            b.tube(point(.004,h-.056,.038),point(.004,h+.068,.038),.021,.021,'metal',6)
            b.tube(point(.414,h,.052),point(.414,h,.083),.034,.019,'patina',5)
        if (seed+side)%3==0:
            # Inset frame on a few of the wider shutters.
            for u in (.042,.421):
                b.box(point(u,1.918,.035),(.058,1.615,.021),'wood',yaw,.75)


def sill(b,x,y,face,style,level):
    """Deep sill stones, with small objects only where they can sit flat."""
    seed=style+level*37
    b.box((x,y+1.026,face+.052),(1.31,.128,.339),'trim')
    for side in (-1,1):
        b.box((x+side*.458,y+.887,face+.059),(.141,.156,.177),'trim',shade=.86)
    if seed%9 in (0,1):
        from street import pottery,CLAY
        pottery(b,x-.09,y+1.09,face+.114,.53,CLAY,1,10)
        pottery(b,x+.137,y+1.09,face+.121,.393,(.298,.427,.373,1.),2,10)
    elif seed%6==2:
        from street import herb_pot
        plant=type(b)()
        herb_pot(plant,0,0,0,seed)
        b.append(plant,(x+.098,y+1.09,face+.119),scale=(.37,.41,.37))


def wing_front(b, left, z, width, depth, floors, style, transform, limit):
    """Opening geometry on all three free faces. The door to the dwelling
    opens onto the court. Keep the exposed gable within the property line.
    """
    from circles import house_facade
    from street import lantern
    x, h, face = left+width*.5, kit_height(floors), z+depth
    xx = left+width
    def windows(side):
        result = []
        for k in range(floors):
            y = 0 if k==0 else GROUND+(k-1)*STOREY
            glass = 'glow' if (k+style+side)%7==0 else 'dark'
            if side>0 and k==0:
                result.append((-.59,.59,0,2.48,'wood'))
            elif side<0:
                # Narrow, high lights face the neighbouring tenement.
                if y+1.52>limit:result.append((-.255,.255,y+1.52,y+2.73,glass))
            else:
                result.append((-.47,.47,y+1.07,y+2.81,glass))
        return result

    house_facade(b,width,h,(x,0,face),0,windows(0),transform,style)
    for side in (-1,1):
        middle = z+depth*.5
        wall = left if side<0 else xx
        house_facade(b,depth,h,(wall,0,middle),side*math.pi/2,windows(side),transform,style)
    # Oak planks inside a dressed limestone doorway. Keep the hinge straps
    # on the leaf, and the two steps directly under the opening.
    for j in range(6):
        b.box((xx-.221,1.234,middle+(j-2.5)*.194),(.051,2.447,.187),'wood',shade=.75+.07*((style+j)%4))
    for dh in (.38,2.09):
        b.box((xx-.182,dh,middle+.09),(.035,.083,.942),'metal')
    b.box((xx-.139,1.105,middle-.316),(.074,.161,.092),'gold')
    for side in (-1,1):
        b.box((xx+.061,1.24,middle+.689*side),(.158,2.49,.191),'trim')
    b.box((xx+.124,0,middle),(.567,.244,1.44),'paving')
    b.box((xx-.008,.175,middle),(.334,.117,1.2),'paving')
    b.box((xx+.094,2.56,middle),(.28,.18,1.69),'trim')
    b.box((xx+.17,2.72,middle),(.39,.14,1.78),'trim',shade=.8)
    b.box((xx+.181,3.51,middle),(.446,.052,.051),'metal')
    b.tube((xx+.354,3.284,middle),(xx+.354,3.53,middle),.014,.021,'metal',6)
    lantern(b,xx+.354,3.084,middle,.131)

    for k in range(floors):
        y = 0 if not k else GROUND+(k-1)*STOREY
        b.box((x,y+.12,z+depth/2),(width+.12,.24,depth+.22),'trim',shade=.86)
        sill(b,x,y,face,style,k)
        shutters(b,x,y,face,style,k)
        b.box((x,y+1.827,face-.315),(.058,1.476,.079),'wood')
        b.box((x,y+2.131,face-.319),(.953,.061,.061),'wood')
        if k:
            b.box((xx-.32,y+2.131,middle),(.085,.071,.95),'wood')
            b.box((xx-.32,y+1.79,middle),(.085,1.44,.055),'wood')
        if not k:
            b.box((x,y+.26,face+.11),(width+.11,.205,.315),'trim',shade=.75)
    for j in range(4):
        b.box((x+(j-1.5)*width*.237,h-.343,face+.048),(.236,.46,.175),'wood',shade=.78)


def court(b, w, d, style, wing, stairs, detail, transform, limit=0, solid=False):
    """The same envelope goes to the distant mesh and collision builder."""
    z, left = d/2, -w/2
    if wing:
        a, depth, floors = wing['width'], wing['depth'], wing['floors']
        x, face, h = left+a/2, z+depth, kit_height(floors)
        b.box((x,-.072,z+depth/2),(a+.022,.151,depth+.052),'stone',shade=.77)
        if detail:
            wing_front(b,left,z,a,depth,floors,style,transform,limit)
        else:
            b.box((x,h/2,z+depth/2), (a,h,depth), 'stone', shade=.93)
            xx = left+a
            b.box((xx+.015,1.23,z+depth*.5),(.08,2.46,1.18),'wood')
            for level in range(floors):
                y = 0 if level==0 else GROUND+(level-1)*STOREY
                b.glazing([(x+dx,y+dy,face+.052) for dx,dy in
                           [(-.47,1.07),(.47,1.07),(.47,2.81),(-.47,2.81)]],
                          (style+level)%7==0)
                for side,plane in ((-1,left),(1,xx)):
                    if level==0 and side>0:continue
                    if side<0 and y+1.52<=limit:continue
                    lit=(level+style+side)%7==0
                    half=.255 if side<0 else .47
                    lo=1.52 if side<0 else 1.07
                    b.glazing([(plane+.038*side,y+dy,z+depth*.5+side*dz) for dz,dy in
                               [(half,lo),(-half,lo),(-half,2.73),(half,2.73)]],lit)
        b.box((x,h-.08,z+depth/2),(a+.28,.24,depth+.28),'trim')
        cap = type(b)()
        wing_roof(cap,a,depth,style,detail,solid)
        b.append(cap,(x,h,z+depth*.5))
    elif stairs:
        # Dogleg stair. The lower run is outside and the return reaches
        # the upper dwelling at the wall. Keep access to the shop beside it.
        n, width = 12, 1.08
        start, end, landing = left+START, left+TURN, left+RETURN
        top=left+UPPER_DOOR
        mid = GROUND*.5
        from cooperage import below_stair
        b.box((left+2.833,(FOOTING-.131)*.5,z+1.163),(5.424,FOOTING+.131,2.562),'paving',shade=.876)
        below_stair(b,landing-.049,z+1.554,style,detail,FOOTING)
        b.box((landing,mid-.12,z+1.18),(1.06,.24,2.30),'paving')
        b.box((top,GROUND-.12,z+.61),(2*(start-top),.24,1.20),'paving')
        for x, zz, rise in [(landing+.34,z+2.13,mid),(landing+.34,z+.31,mid),(top-.466,z+1.04,GROUND)]:
            b.box((x,rise/2,zz),(.22,rise,.22),'stone')
            if detail:
                landing_support(b,x,rise,zz)
        for side in range(2):
            zz = z+1.76-side*1.15
            sign = 1-2*side
            a = start if not side else end
            length = end-start
            def step(t):
                return a+sign*t*length, mid*(side+t)
            x0,y0 = step(0)
            x1,y1 = step(1)
            if detail:
                stair_flight(b,x0,y0,x1,y1,zz,width,n,style,not side)
                continue
            for edge in (-.48,.48):
                b.tube((x0,y0-.12,zz+edge),(x1,y1-.12,zz+edge),.132,.132,'wood',4)
            b.face([(x0,y0,zz-sign*.54),(x0,y0,zz+sign*.54),
                    (x1,y1,zz+sign*.54),(x1,y1,zz-sign*.54)],'paving')
            for j in range(2):
                x,y = step(j)
                b.box((x,y+.44,zz+.51),(.08,.97,.08),'wood')
            b.tube((x0,y0+.92,zz+.51),(x1,y1+.92,zz+.51),.058,.058,'wood',5)
        b.box((landing+.457,mid+.47,z+1.18),(.12,.96,2.32),'stone')
        b.box((top,GROUND+.46,z+1.18),(2*(start-top),.96,.13),'stone')
        b.box((top-.581,GROUND+.46,z+.61),(.106,.96,1.14),'stone')
        # Guard the outward end of the landing and continue the rail
        # back to the slope, leaving the turn itself open.
        b.box((landing,mid+.48,z+2.27),(1.06,.96,.12),'stone')
        if detail:
            for height,x,dz,span in ((mid,landing,z+2.27,1.073),(GROUND,top,z+1.18,2*(start-top))):
                b.box((x,height+.95,dz),(span,.096,.19),'trim')
                b.box((x,height+.122,dz),(span,.082,.165),'trim')
                b.box((x,height+.871,dz),(span,.064,.144),'trim')
            b.box((landing+.457,mid+.955,z+1.18),(.184,.095,2.304),'trim')
            b.box((top-.581,GROUND+.955,z+.61),(.163,.092,1.175),'trim')
        if not detail:
            b.box((top,GROUND+1.2,z+.02),(1.05,2.42,.075),'wood')
