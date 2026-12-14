"""Gondorian wall houses and the undercrofts of the climbing roads.

All dimensions are conjectural. Keep the book's gates, roads and walks free.
Windows in the retaining walls belong to rooms on projecting corbels. Over
a climb, the lowest stone clears the highest tread beneath the entire bay.
"""
from functools import lru_cache
import math
import random

import circles as c
import rear
import oriels


def lancet(b, x, y, z, w, h, shade=1., light=False):
    """Pointed light with a stone hood, a sill and a recessed transom."""
    r = w*.5
    t = y+h
    k = t-w*.61
    poly = [(x-r,y,z),(x+r,y,z),(x+r,k,z),(x+r*.72,t-w*.27,z),
            (x,t,z),(x-r*.72,t-w*.27,z),(x-r,k,z)]
    b.glazing(poly,light,shade)
    # The upper moulding is cut as a narrow ribbon proud of the glass.
    for a, d in zip(poly[2:-1],poly[3:]):
        p = lambda v: (x+(v[0]-x)*1.19,v[1]+.14,z+.08)
        b.face([a,d,p(d),p(a)],'trim',.89)
    b.box((x,y-.064,z+.048),(w+.32,.137,.28),'trim')
    b.box((x,k-.34,z+.038),(w,.07,.07),'metal')
    if w>1.02:
        b.box((x,(t+y)*.5-.08,z+.064),(.113,h-.16,.13),'trim',shade=.82)


@lru_cache(maxsize=5)
def roof_intervals(level):
    """Height at the eaves, ridges and flues against the next wall.
    Use the same house sections as the far models and the window layout.
    """
    import wards
    houses,estates,_=wards.plan()
    for_wall=[]
    for p in houses+estates:
        if p['level']!=level-1 or p['row']!='inner':continue
        _,_,_,_,half,_,top=next(wards.obstructions(p))
        for_wall.append((p['angle'],half+.39,p['position'][1]+top))
    return for_wall


def roof_below(level,angle,half):
    """Highest neighbouring roof over the full arc of a projecting bay."""
    radius=c.RADII[level]
    return max((y for a,w,y in roof_intervals(level)
                if abs(a-angle)*radius<w+half),default=-100.)


def sprung_pier(vis,solid,level,angle,width,reach,bottom):
    """A full-height shaft on open pavement or a corbel over a roof."""
    clear=roof_below(level,angle,width*.5+.43)
    if clear<bottom:return bottom
    start=clear+3.52
    model=type(vis)()
    stepped_support(model,0.,0.,reach,width)
    origin=c.radial(c.RADII[level],angle,start)
    yaw=math.pi/2-angle
    vis.append(model,origin,yaw)
    solid.append(model,origin,yaw)
    return start


def stepped_support(b, x, y, depth, breadth):
    # Tapered limestone console. Its head receives the floor of the oriel.
    profile=[(-.26,y-3.13),(.38,y-3.13),(depth*.54,y-1.31),
             (depth-.12,y-.36),(depth-.12,y),(-.26,y)]
    for side in (-1,1):
        face=[(x+side*breadth*.5,yy,z) for z,yy in profile]
        b.face(face if side<0 else list(reversed(face)),'stone',.89)
    for (z,a),(zz,d) in zip(profile,profile[1:]):
        b.face([(x-breadth*.5,a,z),(x+breadth*.5,a,z),
                (x+breadth*.5,d,zz),(x-breadth*.5,d,zz)],'stone',.9)
    b.box((x,y-1.38,depth*.27),(breadth+.15,.21,depth*.59),'trim')


def cap(b, w, d, y, rise, kind):
    """Pyramidal slate or lead lantern with a short ridge."""
    z = d*.5-.12
    deep = d*.5+.46
    pl = [(x*(w*.5+.26),y,z+s*deep) for x,s in ((-1,-1),(1,-1),(1,1),(-1,1))]
    ridge = max(.13, (w-d)*.34)
    a, f = (-ridge,y+rise,z),(ridge,y+rise,z)
    for face in ([pl[0],a,f,pl[1]],[pl[1],f,pl[2]],[pl[2],f,a,pl[3]],[pl[3],a,pl[0]]):
        b.face(face,kind)
    b.tube(a,f,.109,.109,'metal',4)
    for p,q in zip(pl,(a,f,f,a)):
        b.tube(p,q,.055,.045,'metal',4)
    if rise>2:
        b.tube((0,y+rise-.2,z),(0,y+rise+1.07,z),.116,.039,'metal',6)


@lru_cache(maxsize=1)
def wall_houses():
    places=[]
    for i in range(1,6):
        r,h=c.RADII[i],c.HEIGHTS[i]
        rng=random.Random(2100+i)
        towers=[a['angle'] for a in c.terrace_layout()[1] if a['level']==i-1]
        for sign in (-1,1):
            # From the root of the keel around to the rocky western end.
            travel=18+rng.random()*12
            while travel<r*c.ARC-8:
                a=sign*travel/r
                zone=c.wall_zone(i,a)
                w=rng.choice((4.34,5.2,5.5,6.8,7.25,8.05))
                travel+=w+rng.uniform(6,23) if zone in ('ramp','stair') else rng.uniform(16,34)
                if zone in ('prow','gate','tower') or any(abs(t-a)*r<w*.5+5 for t in towers):
                    continue
                stations=[a+dx/r for dx in (-w*.5-.74,0,w*.5+.74)]
                if any(c.wall_zone(i,t) in ('prow','gate','tower') for t in stations):
                    continue
                s,half=c.stair_angles(i-1)
                # Both stair flights share a postern at their highest landing.
                street=max(c.HEIGHTS[i-1],*(c.ramp_surface(i,t) or 0 for t in stations))
                stair=abs(s-a)<half+(w*.5+1)/r
                if stair:
                    street=max(street,h-max(0,abs(s-a)*r-w*.5-5)*c.STAIR_RISE/c.STAIR_TREAD)
                # The housetops stand below the main string course. Larger
                # bays and belfries rise from the curtain at unequal intervals.
                depth=rng.uniform(1.76,3.13)
                lookout=rng.random() < (.46 if zone else .34)
                eaves=h+(rng.uniform(12.8,20.7) if lookout else rng.uniform(2.4,7.4))
                if not zone and abs(a)<2.24:
                    street=max(street,h-12.6)
                lower=max(street+8.2,eaves-rng.uniform(13,25))
                floors=math.floor((eaves-lower)/oriels.FLOOR)
                if floors<1:
                    continue
                sill=max(eaves-floors*oriels.FLOOR,roof_below(i,a,w*.5+oriels.EDGE)+3.54)
                # The corbels must bear on the solid shaft, clear of the
                # parapet and the openings between the merlons.
                sill=min(sill,h+c.WALL_H[i]+c.WALL_WALK)
                places.append((i,a,w,depth,sill,floors,lookout,rng.randrange(23)))
    return places


def stair_bays():
    """Masonry below the ten great flights, in metres along the centreline.

    Keep the undersides of the stairs and top landing above every head mould.
    The upper chambers sit on a battered plinth. Its deepest projection is
    inside the strip usually occupied by a house along the inner wall.
    """
    for i in range(1,6):
        k=i-1
        angle,half=c.stair_angles(k)
        r=c.stair_radius(k)
        outer=r+c.STAIR_HALF
        for j in range(-6,7):
            # The keystone gable at the centre is flanked by two ranges.
            travel=j*6.84
            d=abs(travel)+3.32-c.TOP_RUN*.5
            # Ignore landings when bounding the last metres of a climb.
            # This is a lower bound on the elevation above the street.
            top=c.HEIGHTS[i]-max(0,d)*c.STAIR_RISE/c.STAIR_TREAD-1.17
            level=c.HEIGHTS[k]
            if top-level<4.32 or abs(travel)+3.35>=half*r:
                continue
            yield i,j,outer,angle+travel/r,level,top-level


def round_light(b,x,y,z,w,h,lit=False):
    """A round-headed light with a raised moulding and two deep reveals."""
    head=h-w*.5
    outline=[(x-w*.5,y,z),(x+w*.5,y,z)]
    outline.extend((x+w*.5*math.cos(t*math.pi/8),y+head+w*.5*math.sin(t*math.pi/8),z)
                   for t in range(9))
    b.glazing(outline,lit,.91)
    b.arch((x,y,z+.041),w,head,.148,.227,steps=8)
    for sign in (-1,1):
        b.box((x+sign*(w*.5+.072),y+head*.5,z+.063),(.158,head,.211),'trim',shade=.91)
    b.box((x,y-.105,z+.078),(w+.54,.205,.36),'trim')


def free_wall(i,a,half_width,y):
    """Check the stone from one jamb to the other against occupied bays."""
    r=c.RADII[i]
    if any(c.wall_zone(i,a+d/r) for d in (-half_width,0,half_width)):
        return False
    return not any(abs(math.remainder(t-a, math.tau))*r<half_width+w*.5+.42 and
                   y>sill-oriels.bond(k,t,w,sill,high,style)-.38
                   for k,t,w,_,sill,_,high,style in wall_houses() if k==i)


def wall_panels(b,i,s,a,bottom,h):
    """Raised surrounds over the lower roofs. Wall chambers are excluded
    from the population model, along with the towers and gatehouses."""
    r=c.RADII[i]
    rng=random.Random(i*20007+s)
    for dx in (-3.33,3.33):
        angle=a-dx/r
        if abs(angle)>c.level_arc(i)[1]-2./r:
            continue
        style=rng.randrange(7)
        floors=(h-12.33,h-6.56) if style%3 else (h-9.16,)
        if abs(angle)>c.ARC and i==5:
            floors=(h-23.86,h-18.09,*floors)
        for j,y in enumerate(floors):
            paired=style in (1,3,4) or (j==1 and style==5)
            if not free_wall(i,angle,1.48 if paired else .95,y+3.84):
                continue
            w=(.744 if paired else 1.13)+rng.uniform(-.073,.145)
            height=rng.uniform(2.45,3.23)
            body=type(b)()
            if paired:
                for sign in (-1,1):
                    lancet(body,sign*(w*.5+.18),0,.028,w,height,light=rng.random()<.096)
                # Joined weathering sill and the stone between lights.
                body.box((0,-.182,.041),(2*w+1.,.178,.52),'trim')
                body.box((0,height*.405,.059),(.146,height*.862,.209),'trim',shade=.79)
                if style==3:
                    body.arch((0,height-.8,.085),w*2+.52,0,.19,.357,steps=9)
            elif style in (0,2,6):
                round_light(body,0,0,.033,w,height,rng.random()<.096)
                body.box((0,height*.58,.126),(w,.091,.11),'metal')
            else:
                lancet(body,0,0,.033,w,height,light=rng.random()<.096)
            if y>roof_below(i,angle,1.48 if paired else .95)+.67:
                b.append(body,c.radial(r,angle,y),math.pi/2-angle)


def pier_courses(b,r,a,bottom,top,width,reach):
    """A socle and offset courses relieve the long shaft of a buttress."""
    yaw=math.pi/2-a
    for y,h,dw,dz in ((bottom+1.02,2.01,.49,.26),(bottom+2.15,.28,.63,.34),
                     (top-25.57,.35,.31,.18),(top-11.19,.45,.42,.219),
                     (top-10.84,.24,.18,.11),(top-4.23,.29,.22,.17)):
        if y-h*.5<bottom-.01:continue
        depth=reach+dz+.157
        b.box(c.radial(depth*.5+r-.157,a,y),(width+dw,h,depth),'stone' if h>2 else 'trim',yaw)
    if width>3.:
        for sign in (-1,1):
            for y in (top-9.8,top-4.2,top+1.14):
                if y-2.425<bottom:continue
                p=c.radial(r+reach,a+sign*1.126/r,y)
                b.box(p,(.316,4.85,.292),'trim',yaw,.88)
                b.box((p[0],y+2.29,p[2]),(.5,.39,.47),'trim',yaw)


@lru_cache(maxsize=1)
def service_courts():
    """Uncounted civic buildings. Leave the main street, gate approaches,
    the riders' lodging, the seven tower plinths and the wards in the sun.
    Each record describes the centre of a foundation on a terrace.
    """
    from citadel import TOWER_ANGLES
    # Step up the warehouses on either side of Fen Hollen. Three
    # isolated roofs carry lanterns. Identify plots by their central
    # bearing, rounded to the nearest hundredth of a radian.
    # The last corner before the Houses of Healing uses an inset
    # hipped roof. A raised street loggia here crosses the eastern
    # sightline from the north arch of the high ward.
    designs={-356:(5,17),-341:(4,10),-237:(6,10),-149:(6,15),
             -100:(5,19),-65:(6,20),92:(3,15),105:(4,12),208:(5,29)}
    rng = random.Random(81245)
    rows = []
    # The angle intervals follow the wall from tower to tower.
    for a, end in zip((TOWER_ANGLES[-1]-math.tau, *TOWER_ANGLES[:-1]), TOWER_ANGLES):
        lo, hi = a+7.4/86, end-7.4/86
        spans = [(lo, hi)]
        for left, right in [(-.565, .565),(-2.052,-1.736),(1.117,1.998)]:
            spans = [(x,y) for u,v in spans for x,y in
                     [(u,min(v,left)), (max(right,u),v)] if y>x]
        for lo, hi in spans:
            # A yard or a passage between blocks, never a second solid ring.
            length = (hi-lo)*86
            count = math.floor(length/11.2)
            for j in range(count):
                angle = lo+(hi-lo)*(j+.5)/count
                if j and rng.random()<.15:
                    continue
                depth = rng.uniform(7.8,12.75)
                width = min(rng.uniform(8,15.5), length/count-1.36)
                floors = rng.choice((3,4,4,5,6,7))
                style=rng.randrange(32)
                floors,style=designs.get(round(angle*100),(floors,style))
                # Keep the eaves of the six- and seven-storey houses
                # clear of the overhanging gallery on the seventh wall.
                back = 87.32 if floors >= 6 else 85.37
                rows.append((5,angle,back+depth*.5,width,depth,floors,style))
    # Keep each block on a paved shelf. The exposed rock beyond the
    # last yard rises towards the Hallows on both sides of the ridge.
    return rows


def arcade(b, width, y, z, count):
    """Open upper loggia with shafts, imposts and a shadow under the eaves."""
    pitch = (width-.61)/count
    radius = (pitch-.33)/2
    spring = 3.54-radius
    b.box((0,y+.05,z-.55),(width+.29,.32,1.99),'trim')
    b.box((0,y+.49,z),(width,.59,.29),'stone',shade=.78)
    b.box((0,y+.83,z),(width+.06,.13,.37),'trim')
    for j in range(count+1):
        x = (j-count*.5)*pitch
        b.box((x,y+spring*.5,z),(.33,spring,.32),'trim')
        b.box((x,y+spring,z),(.54,.21,.51),'trim')
        if j:
            b.arch((x-pitch*.5,y,z),radius*2,spring,.19,.31,steps=7)
    b.box((0,y+3.79,z-.54),(width+.52,.37,1.97),'stone')
    b.box((0,y+4.065,z-.52),(width+.82,.22,2.32),'trim')


def gallery_depth(depth,style):
    return min(depth*.526,1.76+(style%4)*.357)


def delivery(b,x,z,kind):
    """Hooped casks and packed goods, in the shade of a single bay."""
    if kind==0:
        from street import profile
        profile(b,(x,.181,z),[(0,.287),(.064,.302),(.463,.35),(.887,.306),(.945,.284)],12,'wood',.92)
        for t,r in ((.068,.314),(.242,.339),(.706,.337),(.868,.318)):
            b.tube((x,t+.181,z),(x,t+.224,z),r,r,'metal',12)
        b.tube((x,1.078,z),(x,1.114,z),.291,.293,'wood',12,.76)
    else:
        for k in range(kind):
            y=.181+k*.545
            b.box((x,y+.269,z),(.762,.517,.642),'wood',shade=.78+.13*k)
            for side in (-1,1):
                b.box((x+side*.304,y+.273,z),(.091,.546,.711),'wood',shade=1.25)
                b.box((x,y+.274+side*.213,z+.342),(.536,.058,.052),'wood',shade=.63)
            b.tube((x-.27,y+.047,z+.354),(x+.266,y+.489,z+.354),.04,.04,'wood',5,1.21)


def undercroft(b,w,d,style,n,pitch):
    """Open stone arcade facing the lane. Doors at the back of the passage."""
    from citadel import arched_wall
    from street import lantern,awning,DYES,pottery
    z=.5*d
    recess=gallery_depth(d,style)
    inner=z-recess
    front=z+.083
    soffit=4.14
    # The upper walls are carried by a back wall and piers, not a slab
    # through the openings. The doorstep is above a single low tread.
    b.box((0,2.,-recess*.5),(w,4.23,d-recess),'stone',shade=.68)
    b.box((0,.1,z-recess*.5),(w+.26,.162,recess+.42),'paving',shade=.87)
    b.box((0,.016,z+.342),(w+.39,.14,.306),'paving')
    b.box((0,soffit-.059,z-recess*.5),(w,.19,recess+.07),'stone',shade=.63)
    span=pitch-.45
    spring=min(2.84,soffit-span*.5-.24)
    entry=(style*5+1)%n
    def local(p,t,_):return p[0]+t[0],p[1]+t[1],p[2]+t[2]
    for s in (-1,1):
        x=s*(w*.5-.33)
        b.box((x,2.,z-recess*.5),(.66,4.21,recess+.02),'stone',shade=.81)
    for j in range(n):
        x=(j-(n-1)*.5)*pitch
        arched_wall(b,local,(x,.04,front),0,pitch,soffit,.535,span,spring,'stone',steps=9)
        b.arch((x,spring+.04,front+.02),span,0,.209,.247,steps=9)
        b.box((x,spring+.178+span*.5,front+.074),(.26,.331,.29),'trim',shade=.93)
        q=inner+.063
        if j==entry:
            wide=min(1.43,span-.07)
            b.box((x,1.361,q),(wide,2.36,.184),'wood',shade=.87)
            b.box((x,2.623,q),(wide+.4,.164,.29),'trim')
            for side in (-1,1):
                b.box((x+side*(wide*.5+.056),1.37,q),(.151,2.38,.29),'trim',shade=.74)
                for y in (.431,1.959):
                    b.box((x+side*wide*.291,y,q+.112),(wide*.429,.093,.072),'metal')
            b.box((x,1.35,q+.111),(.035,2.34,.038),'metal',shade=.67)
            b.tube((x-.145,1.22,q+.086),(x-.145,1.22,q+.193),.045,.065,'gold',6)
        else:
            round_light(b,x,1.08,inner+.038,min(span-.253,1.44),2.16,(style+j)%3==1)
            if (j+style)%4==0:
                # A serving shelf beneath the window.
                b.box((x,.553,inner+.36),(span,.74,.648),'wood')
                b.box((x,.951,inner+.373),(span+.16,.099,.773),'wood',shade=1.36)
                if style%2:
                    pottery(b,x-.23,1.,inner+.42,.86,shape=style)
            elif (j+style)%4==1:
                # Braced oak shutters in the shade.
                b.box((x,1.876,inner+.186),(min(span-.154,1.51),1.582,.116),'wood',shade=.69)
                for y in (1.316,2.373):
                    b.box((x,y,inner+.241),(min(span-.11,1.57),.116,.136),'wood',shade=1.14)
            elif (j+style)%4==2 and recess>1.985:
                delivery(b,x,inner+.66,(j+style//3)%3)
    for j in range(n+1):
        x=(j-n*.5)*pitch
        b.box((x,spring*.5,front-.149),(.477,spring,.819),'stone',shade=.87)
        b.box((x,.291,front-.176),(.649,.489,.943),'stone')
        b.box((x,spring-.042,front-.145),(.608,.228,.946),'trim')
        if style%3!=2 and j==int(n*.5):
            b.tube((x,3.07,front+.139),(x,3.07,front+.691),.042,.035,'metal',6)
            b.tube((x,3.07,front+.657),(x,2.719,front+.657),.021,.019,'metal',5)
            lantern(b,x,2.5,front+.657,.157,style%5==1)
    if style%5 in (2,3) and d>5.64:
        awning(b,(entry-(n-1)*.5)*pitch,3.815,z+.024,min(pitch+.42,3.23),1.07,DYES[style%6],7)


def storehouse(b, w, d, floors, style, roof):
    """Arcaded undercroft, shutters, upper gallery and a slate or lead cap."""
    h = 4.23+3.96*(floors-1)
    z = .5*d
    b.box((0,(h+4.07)*.5,0),(w,h-4.07,d),'stone',shade=.77+.047*(style%6))
    for sign in (-1,1):
        # Through-stones knit the corner into the side elevation.
        x = sign*(w*.5-.26)
        b.box((x,h*.5,z),(.69,h,.47),'trim',shade=.89)
        b.box((x,1.76,z+.22),(.85,3.51,.59),'stone',shade=.81)
        b.box((x,3.55,z+.23),(1.02,.25,.76),'trim')
        side = type(b)()
        for level in range(1,floors):
            for xx in (-d*.2,d*.2):
                lancet(side,xx,1+level*3.96,.032,.86,2.15,light=(level+style)%17==0)
        b.append(side,(sign*.5*w,0,0),sign*math.pi/2)
    columns = max(2, round((w-1.31)/2.63))
    pitch = (w-1.31)/columns
    undercroft(b,w,d,style,columns,pitch)
    for j in range(columns):
        x = (j+.5-columns*.5)*pitch
        for level in range(1,floors):
            y = 4.23+3.96*(level-1)
            light = (j+7*level+style)%19==0
            lancet(b,x,y+.825,z+.051,min(1.41,pitch-.65),2.41,light=light)
            if level==floors-1 and style%3:
                continue
            if (j+style+level)%4==1:
                for sign in (-1,1):
                    b.box((x+sign*.82,y+1.84,z+.081),(.36,1.96,.11),'wood',shade=.66)
    for level in sorted({1,floors-1}):
        y = 4.23+3.96*(level-1)
        b.box((0,y,0),(w+.35,.21,d+.47),'trim')
    if style%3:
        arcade(b,w,h-3.96,z+1.12,columns)
        for j in range(columns+1):
            b.box(((j-columns*.5)*pitch,h-4.31,z+.57),(.315,.58,1.35),'trim')
    b.box((0,h,0),(w+.53,.41,d+.65),'trim')
    # The uphill gable is sometimes visible from the next circle.
    # Narrow clerestory openings keep this side distinct from the loggia.
    if d>6.6:
        backside=type(b)()
        for level in range(max(1,floors-3),floors):
            for j in range(columns-1):
                x=(j-(columns-2)*.5)*pitch
                lancet(backside,x,1.32+level*3.96,z+.045,.88,1.87)
        b.append(backside,(0,0,0),math.pi)
    if style%5==0:
        b.box((0,h+.23,0),(w+.16,.21,d+.16),'roof')
        for sign in (-1,1):
            b.box((sign*(w*.5-.19),h+.69,0),(.39,1.08,d),'stone')
            b.box((0,h+.69,sign*(d*.5-.18)),(w,1.08,.38),'stone')
            b.box((0,h+1.27,sign*(d*.5-.18)),(w+.08,.14,.51),'trim')
        if floors>=6 and min(w,d)>6.78:
            # Recessed lantern over a flat-roofed watch room.
            drum=min(w,d)*.265
            for k in range(2):
                t=drum*(1.-k*.27)
                low=h+.22+k*3.39
                b.tube((0,low,0),(0,low+3.21,0),t,t*.997,'stone',18)
                for j in range(6):
                    light=type(b)()
                    lancet(light,0,.52,t+.034,min(.92,t*.61),2.23)
                    b.append(light,(0,low,0),math.tau*j/6)
                b.tube((0,low+3.16,0),(0,low+3.4,0),t+.16,t+.24,'trim',18)
            b.tube((0,h+6.99,0),(0,h+10.6,0),drum*.88,.073,'patina' if style%2 else 'roof',18)
            b.tube((0,h+10.41,0),(0,h+11.88,0),.097,.028,'metal',6)
    else:
        rise = min(w,d)*(.31+.061*(style%4))
        roof(b,w+.09,d+.16,h+.22,rise,style%4!=1,'roof')
        if style%4==1:
            # Coping over a stone gable.
            for sign in (-1,1):
                base = (sign*(w*.5+.5),h+.23,z+.58)
                b.tube(base,(0,h+.22+rise,z+.58),.154,.154,'trim',5)
            lancet(b,0,h+.41,z+.579,.79,1.55)
        x = w*.197
        b.box((x,h+rise*.492,-d*.24),(.71,rise+.49,.81),'stone')
        b.box((x,h+rise+.34,-d*.24),(.92,.29,1.02),'trim')
        # Paired dormers cut into the slopes. The sill reaches back
        # through the slate, so the little roof cannot float above it.
        if d>=8.3 and w>=7.1 and rise>2.4 and style%4!=0:
            for side in (-1,1):
                for z0 in (-d*.18,d*.18):
                    if side==1 and z0<0:continue
                    pod=type(b)()
                    pod.box((0,.73,-1.06),(1.48,1.62,2.12),'stone',shade=.88)
                    lancet(pod,0,.13,.046,.73,1.23)
                    pod.box((0,1.56,-1.01),(1.72,.13,2.33),'trim')
                    hood=type(b)()
                    roof(hood,1.03,1.58,1.61,.83,False,'roof')
                    pod.append(hood,(0,0,-.92))
                    b.append(pod,(side*(w*.5-.57),h+.53,z0),side*math.pi/2)
    return h


def build_courts(vis,solid,roof,surface,collection):
    blocks={}
    plots=[(*lot,1) for lot in service_courts()]
    plots.extend(rear.yards(surface))
    for i,a,r,w,d,floors,style,facing in plots:
        body=type(vis)()
        y=c.HEIGHTS[i]
        h=storehouse(body,w,d,floors,style,roof)
        # Pin foundations to the retaining wall and the rock below the
        # thinning shelf. No inhabited space is counted below the paving.
        if i<5:
            body.box((0,-6.9,0),(w+.13,14,d+.12),'stone',shade=.65)
        yaw=facing*math.pi/2-a
        model=vis
        if collection is not None:
            key='Sixth circle' if i==5 else ('North' if a<0 else 'South')+' western courts'
            if key not in blocks:blocks[key]=type(vis)()
            model=blocks[key]
        model.append(body,c.radial(r,a,y),yaw)
        bottom=y-(13.8 if i<5 else .12)
        top=y+h+1.32
        # The navigable space follows the actual recess. The collision
        # lintel is horizontal just below the curve of the stone arch.
        recess=gallery_depth(d,style)
        def extent(x,z,base,end,width,depth):
            origin=c.radial(r+facing*z,a,(base+end)*.5)
            point=(origin[0]+x*math.cos(yaw),origin[1],origin[2]-x*math.sin(yaw))
            solid.box(point,(width,end-base,depth),'stone',yaw)
        extent(0,-recess*.5,bottom,top,w,d-recess)
        extent(0,(d-recess)*.5,bottom,y+.181,w,recess+.32)
        extent(0,(d-recess)*.5,y+4.06,top,w,recess+.17)
        extent(0,d*.5-.128,y+2.89,y+4.11,w,.77)
        n=max(2,round((w-1.31)/2.63))
        for j in range(n+1):
            extent((j/n-.5)*(w-1.31),d*.5-.086,y+.15,y+2.91,.51,.81)
        for side in (-1,1):
            extent(side*(w*.5-.33),(d-recess)*.5,y+.15,y+4.1,.66,recess)
        if style%5 and min(w,d)>3.7:
            # Inset approximation of the sloping planes at flight height.
            rise=min(w,d)*(.31+.061*(style%4))
            solid.box(c.radial(r,a,y+h+rise*.42),(w*.6,rise*.84,d*.85),'stone',yaw)
        elif not style%5 and floors>=6 and min(w,d)>6.78:
            solid.box(c.radial(r,a,y+h+3.54),(min(w,d)*.48,7.08,min(w,d)*.48),'stone',yaw)
        if style%3:
            solid.box(c.radial(r+facing*(d*.5+.67),a,y+h-2.1),(w,4.6,1.64),'stone',yaw)

    for key,mesh in blocks.items():
        mesh.object(key,collection)


def gallery_supports(radius, segments):
    """Place each full-height pilaster between yards and tower foundations."""
    from citadel import TOWER_ANGLES
    def distance(a,b):
        return abs(math.remainder(a-b, math.tau))*radius
    yards=[(a,w) for i,a,r,w,*_ in service_courts() if i==5]
    def free(a):
        return (abs(a)>.55 and
                all(distance(a,t)>7.9 for t in TOWER_ANGLES) and
                all(distance(a,t)>w*.5+2.3 for t,w in yards))
    # Pick a clear bay near the division of each aisle. Tie the
    # buttress head into a solid panel between the lights.
    occupied=[]
    for j in range(0,segments,6):
        for d in (0,1,-1,2,-2):
            a=-math.pi+math.tau*((j+d)%segments)/segments
            if free(a) and all(distance(a,t)>12 for t in occupied):
                occupied.append(a)
                break
    return occupied


def gallery_pier(b,solid,r,a,y0,h,top):
    """Stepped bearing from the sixth street up to the parapet."""
    yaw=math.pi/2-a
    foot=r-3.29
    for low,high,reach,w,kind,shade in (
            (y0,y0+1.06,2.36,2.72,'stone',.78),
            (y0+1.06,y0+1.42,2.46,2.86,'trim',.91),
            (y0+1.42,h-17.3,2.1,2.36,'stone',.87),
            (h-17.3,h-16.92,2.23,2.51,'trim',.97),
            (h-16.92,h-6.21,1.71,1.91,'stone',.91),
            (h-6.21,h-5.83,1.89,2.21,'trim',1.),
            (h-5.83,h-.72,1.53,1.57,'stone',.86),
            (h-.72,h-.16,1.62,1.84,'trim',1.),
            (h-.16,top,1.35,1.53,'stone',.94),
            (top,top+1.,1.91,2.26,'trim',1.)):
        outer=r+reach
        inner=foot if low<h else r-1
        b.box(c.radial((inner+outer)*.5,a,(low+high)*.5),(w,high-low,outer-inner),kind,yaw,shade)
    # The coping projects above the thickness of the walk only on the
    # outside of the parapet. Extending the full shaft through the deck
    # leaves a 17 cm invisible step in the middle of each sentry route.
    for bottom,end,inner,reach,w in ((y0,h-17.,foot,2.18,2.48),
                                     (h-17.,top,foot,1.65,1.95),
                                     (top,top+1.,r-1,1.91,2.26)):
        outer=r+reach
        solid.box(c.radial((inner+outer)*.5,a,(bottom+end)*.5),(w,end-bottom,outer-inner),'stone',yaw)
    # Paired ribs carry the last cornice.
    for s in (-1,1):
        p=c.radial(r+1.49,a+s*.49/r,0)
        for y,z,u,v in ((h-5.9,h-5.43,.28,.2),(h-5.43,h-.99,.18,.19),(h-.99,h-.65,.19,.29)):
            b.tube((p[0],y,p[2]),(p[0],z,p[2]),u,v,'trim',8)


def garden_arch(b,r,a,c,y0,h):
    """Shallow relieving arches above the wards on the three clear
    spans of the gallery. Follow the actual arc of the retaining wall.
    """
    core=r-3
    mid=(a+c)/2
    span=(c-a)*core
    rx=span*.5-1.989
    ry=rx*.876
    crown=h-10.28
    spring=crown-ry
    def at(x,y,z):
        return (math.cos(mid-x/core)*(core+z),y,math.sin(mid-x/core)*(core+z))
    def ashlar(x,y,z,sizes,mat):
        b.box(at(x,y,z),sizes,mat,math.pi/2-mid+x/core)
    for s in (-1,1):
        x=s*(rx+.483)
        for lo,hi,w,d in [(y0,y0+1.33,1.56,1.52),(y0+1.33,y0+1.62,1.676,1.683),
                          (y0+1.62,y0+2.19,1.361,1.227),
                          (spring-1.06,spring-.712,1.214,1.235),
                          (spring-.306,spring,1.544,1.533)]:
            ashlar(x,(lo+hi)/2,(d-.18)/2,(w,hi-lo,d+.18),'trim')
        for lo,hi,r1,r2 in [(y0+2.19,y0+2.579,.646,.491),
                            (y0+2.579,spring-1.06,.491,.41),
                            (spring-.712,spring-.306,.467,.68)]:
            b.tube(at(x,lo,.597),at(x,hi,.597),r1,r2,'trim',16)
    segments=31 if rx>8 else 23
    for j in range(segments):
        def point(k,offset,z):
            phi=math.pi*k/segments
            return at((rx+offset)*math.cos(phi),spring+(ry+offset)*math.sin(phi),z)
        for inner,outer,d,material in ((0.,.175,1.279,'trim'),(.175,.817,1.009,'stone'),
                                       (.817,.924,1.114,'trim'),(.924,1.157,.731,'trim')):
            key=(j==segments//2)
            face=d+(.264 if key else .044*(j%2))
            def ring(z):
                return [point(k,t,z) for k,t in ((j,inner),(j+1,inner),(j+1,outer),(j,outer))]
            pts=ring(-.185)+ring(face)
            b.face([pts[q] for q in (7,6,5,4)],'trim' if key else material,1.-.037*(j%3))
            for seq in ((0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)):
                b.face([pts[q] for q in reversed(seq)],material)
    ashlar(0,crown+.442,.81,(1.196,1.831,1.231),'trim')
    # One band at the head of the masonry anchors the arched bays into
    # the rising stone below the narrow clerestory.
    for j in range(segments):
        ashlar(span*((j+.5)/segments-.5),crown+1.383,.143,(span/segments+.031,.23,.562),'trim')


def gallery_base(b,solid,r,a,d,h):
    """The round core is 3 m behind the parapet. Bond both radii with
    a battered wall below the windows, including under the gate sill."""
    # The last two metres of the sloping road enter the footing before
    # reaching court level. Drop only the concealed blocks under it.
    top=h-.61 if abs((a+d)*.5)*r<5.8 else h
    for mesh in (b,solid):
        c.arc_box(mesh,r-3.28,r,a,d,h-5.96,top,'stone',.93,faces='ot')
        mesh.quad(c.radial(r-3.18,a,h-9.1),c.radial(r,a,h-5.96),
                  c.radial(r,d,h-5.96),c.radial(r-3.18,d,h-9.1),'stone',.77)


def high_gallery(b, a, length, index, radius, y, start_pier=False, end_pier=False):
    """A blind triforium and moulded band below the Citadel parapet."""
    from bearings import distance
    body=type(b)()
    for j in (-1,0,1):
        if (j==1 and start_pier) or (j==-1 and end_pier):
            continue
        x=j*(length/3)
        if distance(a-x/radius)<3.834:
            continue
        width=length/3-.254
        lancet(body,x,y-4.91,.064,width,2.89,light=((index*3+j)%29==1))
        body.box((x,y-1.14,.27),(.42,.75,.68),'trim')
        body.box((x,y-1.62,.116),(.295,.36,.39),'stone',shade=.81)
    for height,depth in ((-5.3,.55),(-5.69,.26),(-.65,.72)):
        body.box((0,y+height,.106),(length+.045,.26,depth),'trim')
    b.append(body,c.radial(radius,a,0),math.pi/2-a)


def slit(level, a, end, j):
    """Where the upper retaining wall has room for a deep-set light."""
    if not level or j%3!=1:
        return False
    r = c.RADII[level]
    mid = .5*(a+end)
    if (end-a)*r<1.53 or abs(mid-c.postern_angle(level))*r<2.66:
        return False
    zone=c.wall_zone(level,mid)
    if zone in ('gate','tower','prow'):
        return False
    if not zone and abs(math.remainder(mid*r-6.7,13.4))<2.45:
        return False
    return all(k!=level or abs(t-mid)*r>w*.5+1.01
               for k,t,w,*_ in wall_houses())


def curtain_light(b, i, start, end, j):
    """Cut through the outward course, with stone reveals down to the pane."""
    r, h = c.RADII[i], c.HEIGHTS[i]
    angle = .5*(start+end)
    yaw = math.pi*.5-angle
    mark = (j*17+i*31)%13
    mid = h+4.31+.048*(mark-6)
    half = .293+.033*(mark%4)
    tall = .957+.059*(mark%5)
    low,high = mid-tall,mid+tall
    left,right = angle-math.asin(half/r),angle+math.asin(half/r)
    # The sealed slit is narrower than the flying camera. The full
    # inside course and its collision face remain intact.
    for a,z,y0,y1 in ((start,left,h-.1,h+c.WALL_H[i]),(right,end,h-.1,h+c.WALL_H[i]),
                     (left,right,h-.1,low),(left,right,high,h+c.WALL_H[i])):
        c.arc_box(b,r-c.WALL_T,r,a,z,y0,y1,'stone',faces='o')
    def edge(width,length,depth):
        return [c.radial(r-depth,angle-math.asin(x/(r-depth)),mid+y)
                for x,y in ((-width,-length),(width,-length),(width,length),(-width,length))]
    rims=[edge(half,tall,0),edge(half-.08,tall-.125,.192),edge(half-.118,tall-.237,.624)]
    for inner,outer in zip(rims,rims[1:]):
        for k in range(4):
            b.quad(inner[k-1],inner[k],outer[k],outer[k-1],'trim',.916)
    b.glazing(rims[-1],lit=mark==7,shade=.824)
    for y,width,height,depth in ((low-.094,half*2+.307,.198,.465),
                                 (high+.059,half*2+.223,.145,.231)):
        b.box(c.radial(r+.051,angle,y),(width,height,depth),'trim',yaw,shade=.96)
    b.box(c.radial(r-.412,angle,mid+.32),(2*half-.19,.063,.071),'metal',yaw)
