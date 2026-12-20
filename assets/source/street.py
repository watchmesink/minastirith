"""Street furniture and workshop details. Local +Z faces the street."""
import math
import random

import provisions
from ware import JAR
from provisions import CENTRES, TOP, SHELF, WORKSHOPS
from joinery import signboard, washing, window_shades

# Linear vertex tints on undyed flax.
DYES = ((.41, .085, .042, 1), (.085, .28, .34, 1), (.86, .51, .16, 1),
        (.31, .40, .21, 1), (.38, .16, .15, 1), (.11, .23, .42, 1))
FLAX = (.98, .93, .78, 1)
CLAY = (.53, .225, .099, 1)
BRASS = (.66, .48, .18, 1)
SQUARE = (281, .03, -5.3)


def awning(b, cx, y, z, width, reach, color, strips=9):
    """Gravity-sagged fabric on oak outriggers with a scalloped hem."""
    def point(u, v):
        return (cx+width*(u-.5), y-reach*(.19*v+.051*math.sin(math.pi*v))
                -.046*math.sin(u*math.pi*strips)**2, z+reach*v)

    for i in range(strips):
        tint = color if i % 2 == 0 else FLAX
        a, c = i/strips, (i+1)/strips
        for u, t in ((a, (a+c)/2), ((a+c)/2, c)):
            for v, w in ((0, .48), (.48, 1)):
                b.face([point(u,v), point(u,w), point(t,w), point(t,v)], 'cloth', tint)
        x1, y1, zz = point(a, 1)
        x2, y2, _ = point(c, 1)
        b.face([(x1,y1,zz), (x1,y1-.16,zz), ((x1+x2)/2,y1-.25,zz+.03),
                (x2,y2-.16,zz), (x2,y2,zz)], 'cloth', tint)
    for u in (.04, .96):
        b.tube(point(u,0), point(u,1), .047, .035, 'wood', 5)
    b.box((cx,y-reach*.19-.05,z+reach-.035), (width+.16,.075,.09), 'wood')


def pottery(b, x, y, z, scale, tint=CLAY, shape=0, sides=16):
    """Wheel-thrown jar, ewer or open bowl. Keep the mouths hollow."""
    shape %= 3
    forms=(
        [(0,.104),(.035,.115),(.05,.09),(.1,.132),(.22,.176),(.31,.169),
         (.37,.142),(.412,.092),(.453,.077),(.481,.077),(.499,.096),
         (.516,.096),(.52,.077),(.509,.066),(.435,.061),(.338,.105)],
        [(0,.088),(.029,.109),(.052,.102),(.091,.112),(.178,.152),(.257,.166),
         (.31,.158),(.364,.133),(.411,.081),(.483,.055),(.574,.064),
         (.601,.08),(.615,.079),(.618,.062),(.602,.051),(.456,.043)],
        [(0,.085),(.031,.099),(.047,.088),(.078,.12),(.139,.163),(.2,.184),
         (.226,.19),(.234,.201),(.25,.191),(.245,.173),(.19,.157),
         (.141,.13),(.092,.082),(.091,.007)])
    def turn(rings,color):
        profile(b,(x,y,z),[(h*scale,r*scale) for h,r in rings],sides,'glaze',color)
    form=forms[shape]
    # Put the slip bands into the turned profile itself. A second surface
    # less than two millimetres from the jar aliases after district-scale
    # vertex quantisation, especially on the small kitchen pieces.
    ivory=(.721,.561,.326,1.)
    band=tuple(.44*c for c in tint[:3])+(1.,)
    bands={5:ivory,6:band,(10,11,7)[shape]:ivory}
    for idx,(a,c) in enumerate(zip(form,form[1:])):
        if idx in bands:
            mid=tuple(u+.42*(v-u) for u,v in zip(a,c))
            turn([a,mid],bands[idx])
            a=mid
        turn([a,c],tint)
    h,r=form[-1]
    if shape!=2 and sides>=24:
        # Carry the bore through the shoulder and into the foot. The
        # reversed inner silhouette is visible through the mouth.
        inner=[(h,r)]+[(yy,rr-.018) for yy,rr in reversed(form[2:7]) if yy<h]
        turn(inner,band)
        h,r=inner[-1]
    b.tube((x,y+(h-.014)*scale,z),(x,y+h*scale,z),r*scale,r*scale,'glaze',sides,band)
    if shape!=2:
        for side in ((1,-1) if shape==0 else (1,)):
            provisions.handle(b,x,y,z,scale,tint,side,shape==1,sides)


def profile(b, centre, rings, sides, mat, shade=1, flutes=0):
    """Turn a hollow profile. Undercuts and the inner walls stay visible."""
    x,y,z=centre
    def point(i,h,r):
        a=i*math.tau/sides
        scallop=1+.022*math.cos(a*flutes) if flutes else 1
        return x+r*scallop*math.cos(a),y+h,z+r*scallop*math.sin(a)
    for (h,r),(hh,rr) in zip(rings,rings[1:]):
        for j in range(sides):
            b.quad(point(j,h,r),point(j,hh,rr),point(j+1,hh,rr),point(j+1,h,r),mat,shade)


def lantern(b,x,y,z,r=.18,fire=False):
    """A six-sided glazed lantern. Y is the centre of the light."""
    k=r/.18
    def turn(lo,hi,a,c,material='metal'):
        b.tube((x,y+lo*k,z),(x,y+hi*k,z),r*a,r*c,material,6)
    turn(-.272,-.222,.12,.55)
    turn(-.224,-.181,.57,1.03)
    turn(-.181,-.155,1.03,1.01,'patina')
    turn(-.16,.166,.79,.955,'flame' if fire else 'lamp')
    turn(.148,.181,1.17,1.18,'patina')
    turn(.18,.265,1.215,.445)
    turn(.265,.301,.43,.18,'gold')
    for j in range(6):
        a=j*math.pi/3+math.pi*.5
        def edge(yy,rad):return x+r*rad*math.cos(a),y+yy*k,z+r*rad*math.sin(a)
        b.tube(edge(-.168,.85),edge(.166,1.02),.013*k,.019*k,'metal',4)
        b.tube(edge(.176,1.21),edge(.269,.44),.008*k,.008*k,'patina',4)
        if j%2==0:
            b.tube(edge(-.216,.6),edge(-.216,1.05),.016*k,.008*k,'gold',4)
    turn(-.018,.003,.94,.95)


def herb_pot(b, x, y, z, seed, *, bloom=False):
    # Small household herbs. Keep the lower city free of garden trees.
    rng=random.Random(51317+int(seed)*27)
    tone=rng.uniform(.73,1.1)
    shade=tuple(c*tone for c in CLAY[:3])+(1.,)
    profile(b,(x,y,z),[(0,.147),(.05,.163),(.087,.147),(.35,.268),(.414,.271),
            (.431,.298),(.483,.295),(.486,.257),(.427,.247)],14,'hide',shade)
    for h,r in ((.297,.246),(.323,.259),(.407,.272)):
        profile(b,(x,y,z),[(h,r),(h+.013,r+.005)],14,'hide',(.65,.36,.185,1))
    b.tube((x,y+.422,z),(x,y+.437,z),.248,.257,'bark',14,.51)
    # Arching stems with alternate pairs of curled leaves. The pots by
    # the stone benches catch more light and occasionally flower.
    for i in range(17):
        a=i*2.4+seed
        dx,dz=math.sin(a),math.cos(a)
        spread=rng.uniform(.074,.284)
        height=rng.uniform(.19,.49)-.41*spread
        def at(t):
            s=spread*(.32+.97*t*t)
            return (x+dx*s,y+.427+height*t-.12*spread*t**4,z+dz*s)
        b.tube(at(0),at(.68),.006,.004,'leaves',3,.64)
        b.tube(at(.68),at(1),.004,.001,'leaves',3,.71)
        for j in range(6):
            lateral=-1 if j%2 else 1
            t=.19+.135*j
            bx,by,bz=at(t)
            ox,oz=dx*.56+dz*.84*lateral,dz*.56-dx*.84*lateral
            length=rng.uniform(.086,.194)*(1.16-t*.61)
            width=length*rng.uniform(.135,.29)
            v=length*.52
            half=(bx+ox*v,by+.062,bz+oz*v)
            end=(bx+ox*length,by+.071+.035*t,bz+oz*length)
            for sign in (-1,1):
                edge=(half[0]+width*oz*sign,half[1]-.018,half[2]-width*ox*sign)
                b.face([(bx,by,bz),half,end,edge],'leaves',rng.uniform(.66,1.53))
        if i%4==seed%4 and bloom:
            provisions.flower(b,at(1),a,seed)
        elif i%4==seed%4:
            tx,ty,tz=at(1)
            b.tube((tx,ty-.03,tz),(tx,ty+.043,tz),.019,.007,'hide',5,
                   (.67,.55,.41,1) if seed%3 else (.42,.32,.57,1))


def bay_depth(width):
    return min(2.27, 1.33+.39*width)


def workshop(b,x,front,width,style,lot):
    """A setback shop in the ground floor of a house. The counter or
    closed lower leaf stands on the collision line. No goods in the lane.
    """
    z=front-bay_depth(width)
    seed=style*17+round(7.*x)+round(width*11)
    dye=DYES[(seed+lot)%len(DYES)]
    rng=random.Random(72421+seed*462+lot)
    earthen=(CLAY,(.151,.221,.157,1.),(.531,.433,.293,1.),(.31,.193,.132,1.),
             (.111,.174,.194,1.),(.356,.295,.147,1.))
    tone=earthen[(lot+seed+1)%len(earthen)]
    trade=(seed+lot)%5
    def wood(dx,y,offset,w,h,d,shade=1,mat='wood'):
        b.box((x+dx,y,front+offset),(w,h,d),mat,shade=shade)
    def board(dx,y,offset,w,h,tint):
        x0,x1=x+dx-w*.5,x+dx+w*.5
        b.quad((x0,y,front+offset),(x1,y,front+offset),
               (x1,y+h,front+offset),(x0,y+h,front+offset),'wood',tint)

    if seed%5==0:
        # Closed shop. The boards are recessed below the fanlight.
        wood(0,1.19,-.179,width,2.37,.112,.74)
        for j in range(9):
            board(((j+.5)/9-.5)*width,.038,-.115,width/9-.018,2.297,.86+.106*((j+style)%4))
        for y in (.44,1.87):
            wood(0,y,-.088,width*.976,.091,.052,1,'metal')
        wood(0,1.17,-.078,.079,2.34,.069)
        wood(.123,1.08,-.054,.078,.15,.086,1,'gold')
    else:
        # A counter made of individual boards, with a deep shelf behind.
        wood(0,.469,-.108,width,.86,.186,.72)
        wood(0,.949,-.188,width+.072,.113,.537,1.21)
        for j in range(6):
            board(((j+.5)/6-.5)*width,.082,.001,width/6-.019,.79,.83+.103*((j+style)%4))
        for y in (.108,.839):
            wood(0,y,.023,width,.079,.055,1.32)
        # Support brackets, shelf returns and stock. Counter and ledges
        # have distinct depths, so the light reaches the wall between them.
        for tier in range(2+(lot%2)):
            y=.942+.591*tier
            b.box((x,y,z+.187),(width,.092,.388),'wood',shade=1.19)
            for end in (-1,1):
                u=x+end*(width*.5-.164)
                b.tube((u,y-.295,z+.013),(u,y-.05,z+.295),.049,.047,'wood',4)
            count=3+(tier+lot)%2
            for j in range(count):
                xpos=x+(j-(count-1)*.5)*width*.79/count+rng.uniform(-.048,.048)
                tt=(seed+2*tier+j)%7
                if tt==1:continue
                if trade==0 or tt==3:
                    a=.21+.084*(tt%3)
                    b.box((xpos,y+.127,z+.181),(a,.159,.277),
                          'cloth' if trade==0 else 'wood',shade=dye if trade==0 else .77)
                    b.box((xpos,y+.225,z+.181),(a+.022,.043,.306),'wood',shade=.87)
                else:
                    scale=.84+.061*tt
                    pigment=earthen[(tt+lot)%len(earthen)]
                    lip=.064+.018*(tt%3)
                    jar=[(.0,.064),(.047,.089),(.204,.111),(.298,lip-.025),
                         (.307,lip),(.328,lip),(.329,lip-.023),(.287,lip-.031)]
                    profile(b,(xpos,y+.046,z+.184),[(h*scale,r*scale) for h,r in jar],9,'glaze',pigment)
        for end in (-1,1):
            b.box((x+end*(width*.5-.061),1.275,z+.165),(.115,2.55,.334),'wood')
            b.box((x+end*(width*.5-.161),.789,front+.063),(.116,.171,.109),'metal')
        if trade==0:
            for j in range(3):
                wood(-width*.16+j*.023,1.055+.101*j,-.149,width*.396,.095,.429,
                     DYES[(seed+j)%len(DYES)],'cloth')
            wood(width*.254,1.074,-.164,width*.206,.136,.388,FLAX,'cloth')
        elif trade==4:
            # Scriveners. A writing slope, slim boards and tied scrolls.
            wood(-width*.188,1.051,-.168,width*.32,.091,.351,.9)
            wood(-width*.188,1.108,-.168,width*.29,.021,.311,FLAX,'cloth')
            for i in range(3):
                u=x+width*.194
                v=1.074+(.107 if i==2 else 0.)
                dz=front-.173+(.091*(i*2-1) if i<2 else 0.)
                b.tube((u-.267,v,dz),(u+.267,v,dz),.069,.069,'cloth',9,FLAX)
                for dx in (-.107,.107):
                    b.tube((u+dx-.023,v,dz),(u+dx+.023,v,dz),.073,.073,'hide',9,dye)
        else:
            count=2+int(width>2.23 and trade!=3)
            for j in range(count):
                shift=(j-(count-1)*.5)*width*.268
                scale=rng.uniform(.684,1.046)
                tint=tone if not j else earthen[(seed+lot+j*2)%len(earthen)]
                form=(j+lot)%3 if trade==1 else (1 if trade==2 else 2)
                pottery(b,x+shift,1.005,front-.17+rng.uniform(-.039,.049),scale,tint,form,12)
    # Hanging lamp, wood lintel, overhead joists and inner shutters.
    for dy in (0,.571):
        wood(0,2.998,-.534-dy,width,.183,.197,.86)
    if seed%5==0:
        wood(0,2.453,-.202,width,.122,.282,.8)
    else:
        b.tube((x,2.91,front-.522),(x,2.641,front-.522),.027,.027,'metal',5)
        lantern(b,x,2.451,front-.522,.123,seed%3!=2)


def frontage(b, w, d, h, style, openings, rng, court=False, wing=None):
    """Keep small joinery on the high mesh only. Front planes use two triangles."""
    z = d/2
    doors = []
    dye = DYES[(style+int(w)) % len(DYES)]
    def panel(x, y, width, height, dz, mat, shade=1):
        a, c = x-width/2, x+width/2
        b.face([(a,y,z+dz), (c,y,z+dz), (c,y+height,z+dz), (a,y+height,z+dz)], mat, shade)

    for x1,x2,y1,y2,mat in openings:
        x, width = (x1+x2)/2, x2-x1
        if y1 > 0 and mat == 'wood':
            b.box((x,y1+.035,z+.07),(width+.14,.07,.32),'paving')
            doors.append(((x,y1,z),width,y2-y1))
            for side in (-1,1):
                b.box((x+side*(width*.5+.065),(y1+y2)/2,z+.037),(.115,y2-y1,.154),'trim')
            b.box((x,y2+.08,z+.092),(width+.35,.16,.245),'trim')
            continue
        if y1 > 0:
            if width > 2:
                continue
            # Glazing bars sit between the reveals rather than on the wall.
            panel(x,y1+(y2-y1)*.64,width,.055,-.32,'wood')
            if .7 < width < 1:
                panel(x,y1,.05,y2-y1,-.31,'wood')
            if width > .84 and rng.random() < .32:
                from circles import arch_head
                left,right=-w/2,w/2
                if wing and y1<wing[1]:left=wing[0]+.174
                for a,c,lo,hi,material in openings:
                    if lo>=y2 or hi<=y1:continue
                    reserve=.13 if material=='wood' else .056
                    if c<=x1:left=max(left,c+reserve)
                    if a>=x2:right=min(right,a-reserve)
                spring=y2-arch_head(style,width,y1,y2)
                window_shades(b,x,y1,z,width,spring,style,(left,right))
            continue
        if mat == 'wood':
            # Recessed double doors with wrought straps and bronze pulls.
            for side in (-1,1):
                b.box((x+side*(width*.5+.11),y2/2,z+.065),(.22,y2,.24),'trim')
            doors.append(((x,0,z),width,y2))
            b.box((x,y2+.1,z+.13),(width+.72,.24,.42),'trim')
            b.box((x,.005,z+.2),(width+.54,.25,.56),'paving')
        else:
            # Intrados and radiating wedge stones over each covered bay.
            r = width/2
            spring = y2-r
            for k in range(8):
                a, c = math.pi*k/8, math.pi*(k+1)/8
                def arc(t, radius, depth):
                    return (x+math.cos(t)*radius,spring+math.sin(t)*radius,z+depth)
                p,q = arc(a,r,.14), arc(c,r,.14)
                b.face([q,p,arc(a,r+.2,.14),arc(c,r+.2,.14)],'trim',.84+.13*(k%2))
                b.face([p,q,arc(c,r,-.36),arc(a,r,-.36)],'trim',.78)
                b.face([arc(a,r,.01), (p[0],y2,.01+z),
                        (q[0],y2,.01+z),arc(c,r,.01)],'stone')
            for side in (-1,1):
                b.box((x+side*(r+.09),spring/2,z+.03),(.18,spring,.21),'trim')
                b.box((x+side*(r+.09),spring,z+.09),(.36,.15,.3),'trim')
            workshop(b,x,z,width,style,round(w*127)+round(d*27)+round(h*10))
    if not court and style % 6 in (0, 3):
        awning(b,0,3.54,z,w*.82,1.45,dye,7)
    if style % 5 == 1:
        b.box((w/2-.45,-.034,z+.55),(.476,.17,.453),'trim',shade=.836)
        herb_pot(b,w/2-.45,.051,z+.55,style)
    if not court and style % 3 == 2:
        motif=(round(w*19)+round(h*13)+round(d*57)+style)%8
        signboard(b,-w*.38,z,motif,tuple(.58*u for u in dye[:3])+(1.,))
    if not court and style % 4 == 1 and h>10:
        washing(b,z,rng,1+style%3,dye,FLAX)
    return doors


def market_stall(Batch, index, detail=True):
    """Counter at human elbow level, a covered work aisle and stocked shelves."""
    b = Batch()
    rng = random.Random(4601+index)
    color = DYES[(index*5+1) % len(DYES)]
    h = rng.uniform(3.21,3.56)
    if detail:provisions.canopy(b,h,color,FLAX)
    else:awning(b,0,h,-1.62,5.56,3.4,color,5)
    for x in (-2.41,2.41):
        for z,top in ((-1.42,h),(1.44,h-.6)):
            b.box((x,top*.5-.04,z),(.125,top+.08,.125),'wood')
        if not detail:b.tube((x,1.85,1.44),(x,h-.51,.73),.061,.05,'wood',5)
    b.box((0,.45,.69),(4.65,.99,.97),'wood',shade=.72)
    b.box((0,.97,.69),(4.88,.085,1.12),'wood')
    if not detail:
        return b
    # Individual front boards and the turned iron fasteners of the stand.
    for k in range(23):
        x=(k-11)*.201
        b.box((x,.5,1.185),(.197,.83,.022),'wood',shade=rng.uniform(.585,.92))
    for x in (-2.1,-.76,.76,2.1):
        b.box((x,.46,1.199),(.085,.97,.056),'wood')
        for y in (.31,.828):
            b.tube((x,y,1.226),(x,y,1.236),.013,.011,'metal',8)
    b.box((0,.13,1.229),(4.7,.12,.07),'wood')
    b.box((0,SHELF-.055,-1.36),(4.86,.11,.44),'wood')
    for sign in (-1,1):
        x=sign*2.35
        b.box((x,SHELF-.152,-1.361),(.112,.085,.461),'wood')
        b.tube((x,.762,-1.42),(x,SHELF-.19,-1.203),.051,.042,'wood',6)
    # Stops keep the jars from sliding off the back of the shelf.
    b.box((0,SHELF+.027,-1.563),(4.75,.054,.032),'wood')
    for j in range(7):
        scale=rng.uniform(.64,1.115)
        if index in WORKSHOPS and 2<=j<=5:
            # Keep the space immediately behind a worker open. The low
            # shelf is for mixing bowls. Ewers stand by the end posts.
            pottery(b,(j-3)*.59,SHELF,-1.342,min(scale,.762),
                    CLAY if j%2 else (.074,.181,.198,1.),2,24)
        else:
            pottery(b,(j-3)*.59,SHELF,-1.342,scale,CLAY if j%3 else BRASS,j+index,24)
    for j,cx in enumerate(CENTRES):
        if provisions.display(index,j):
            provisions.tray(b,cx)
        elif index in WORKSHOPS and j==1:
            # The vessel itself is a separate, local-space mesh. Its
            # curved foot rests on the board, level with the artisan.
            b.tube((0,TOP,JAR['depth']),(0,JAR['base'],JAR['depth']),.3,.3,'wood',64)
        else:
            for k in range(3):
                pottery(b,cx+.428*(k-1),TOP,.834+.047*(k%2),rng.uniform(.63,.983),
                        CLAY if k%2 else (.083,.204,.217,1),j+index+k,24)
    herb_pot(b,(-1 if index%2 else 1)*2.78,-.016,1.23,index,bloom=True)
    return b


def drinking_fountain(Batch):
    b=Batch()
    origin=(0,0,0)
    # A turned limestone bowl and a separate water plane. Leaving the
    # bowls hollow avoids a second, opaque disc just below the surface.
    b.tube((0,-.12,0),(0,.091,0),1.62,1.62,'paving',48)
    profile(b,origin,[(.089,1.52),(.136,1.52),(.16,1.44),(.227,1.32),(.243,1.24),
                      (.302,1.19),(.48,1.27),(.643,1.39),(.731,1.39)],48,'trim',.84)
    profile(b,origin,[(.717,1.394),(.738,1.45),(.771,1.51),(.816,1.52),(.859,1.45),
                      (.896,1.425),(.93,1.42),(.96,1.398),(.96,1.301),
                      (.928,1.253),(.713,1.214)],64,'trim')
    profile(b,origin,[(.265,1.245),(.302,1.238),(.32,1.192)],48,'black_marble')
    profile(b,origin,[(.812,1.523),(.828,1.508)],64,'patina')
    b.tube((0,.837,0),(0,.886,0),1.269,1.269,'water',64)
    profile(b,origin,[(.816,.501),(.93,.471),(.984,.39),(1.019,.403),(1.054,.34),
                      (1.127,.308),(1.24,.279),(1.58,.207),(1.792,.234),(1.88,.325)],
            48,'trim',.92,12)
    for h,r in ((1.045,.386),(1.154,.313),(1.723,.247),(1.785,.279),(1.852,.325)):
        profile(b,origin,[(h,r),(h+.017,r+.008),(h+.031,r)],32,'patina')
    profile(b,origin,[(1.85,.303),(1.926,.299),(2.02,.55),(2.139,.683),
                      (2.17,.68),(2.208,.754),(2.251,.759),(2.265,.677),(2.19,.66)],48,'trim')
    b.tube((0,2.218,0),(0,2.29,0),.683,.683,'water',48)
    b.tube((0,2.283,0),(0,2.35,0),.119,.075,'patina',12)
    for j in range(36):
        a=j*math.tau/36
        p=lambda r,h: (math.cos(a)*r,h,math.sin(a)*r)
        # Reed mouldings under the coping, then under the raised cup.
        b.tube(p(1.215,.317),p(1.402,.685),.023,.039,'trim',6,.88)
        b.tube(p(1.402,.685),p(1.401,.735),.041,.015,'trim',6)
        if j%2==0:b.tube(p(.249,1.852),p(.657,2.125),.024,.078,'trim',7,.82)
        if j%6==0:
            # The GPU emitter shares this radius and water level.
            b.tube(p(.59,2.255),p(.75,2.293),.064,.04,'patina',12)
            b.tube(p(.735,2.289),p(.758,2.293),.053,.051,'gold',12)
    return b


def fountain_court(Batch):
    """Covered walk and shaded benches along the north edge of the gate avenue."""
    b, solid = Batch(), Batch()
    for model in (b, solid):
        model.box((281,.031,-10.16),(22.7,.29,4.59),'paving')
        model.box((281,5.08,-10.16),(23.1,.38,4.78),'trim')
        model.box((281,2.52,-12.22),(22.7,4.92,.33),'stone')
    b.box((281,5.34,-10.16),(23.3,.15,4.98),'roof')
    b.box((281,.045,-7.65),(22.87,.11,.41),'trim')
    for j in range(8):
        x=269.8+3.2*j
        for model in (b, solid):
            model.tube((x,.16,-8.26),(x,3.32,-8.26),.246,.188,'trim',10)
        for y,r,t in ((.17,.41,.29),(.46,.3,.11),(2.93,.245,.09),(3.02,.315,.12),(3.14,.36,.19)):
            b.box((x,y+t/2,-8.26),(2*r,t,2*r),'trim')
        b.box((x,2.5,-11.94),(.57,4.92,.24),'trim')
        b.box((x,4.81,-10.22),(.26,.26,4.16),'wood')
        if j==7:
            break
        b.arch((x+1.6,0,-8.26),2.72,3.32,.235,.49,0,'trim',14)
        b.box((x+1.6,4.94,-8.26),(3.2,.12,.65),'trim')
        b.tube((x+1.6,4.58,-10.57),(x+1.6,4.89,-10.57),.022,.024,'metal',6)
        lantern(b,x+1.6,4.29,-10.57,.178)
        # A narrow, dark coping around the fountain and the shaded seats.
        if j in (0,3,6):
            for model in (b,solid):
                model.box((x+1.6,.25,-7.18),(1.6,.55,1.24),'stone')
            b.box((x+1.6,.58,-7.18),(1.67,.13,1.31),'trim')
            herb_pot(b,x+1.6,.65,-7.18,j)
        else:
            # The planks bear on the piers, 469 mm above the paving.
            solid.box((x+1.6,.585,-8.97),(2.17,.12,.57),'wood')
            for k in (-1,0,1):
                b.box((x+1.6,.585,-8.97+k*.191),(2.17,.12,.183),'wood',shade=.936+.13*k)
            for dx in (.72,2.48):
                b.box((x+dx,.344,-8.97),(.22,.39,.48),'stone')
                for i in (-1,1):
                    b.tube((x+dx,.644,-8.97+i*.19),(x+dx,.65,-8.97+i*.19),.018,.016,'metal',7)
            herb_pot(b,x+.28,.17,-9.41,j)
    from lampwrights import shop
    shop(b,solid)
    for k in range(40):
        a,c = math.tau*k/40, math.tau*(k+1)/40
        def p(angle,r):
            return (SQUARE[0]+math.cos(angle)*r,.049,SQUARE[2]+math.sin(angle)*r)
        for lo,hi,mat in ((1.64,1.79,'roof'),(1.79,1.99,'trim'),(1.99,2.04,'roof')):
            b.quad(p(a,lo),p(c,lo),p(c,hi),p(a,hi),mat)
    return b,solid
