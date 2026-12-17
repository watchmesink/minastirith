"""The trade counters in circle III. All dimensions are in metres.

These are perishable goods that might plausibly survive in a winter store.
Their varieties and the fitted boards are a reconstruction. Only the nearest
street model shows them. Reuse whole trays in local space so the fruit keeps
millimetre detail under mesh quantisation.
"""
import math
import random

TOP = 1.0125
SHELF = 1.285
CENTRES = (-1.47, 0., 1.47)
# The rear pair of feet raises a slatted board towards the street.
TILT = .174
S, C = math.sin(TILT), math.cos(TILT)
LIFT = .106
DEPTH = .73
WORKSHOPS = (2, 6)


def display(stall, slot):
    if stall in WORKSHOPS or (stall + slot) % 7 == 0:
        return None
    return ('pippin', 'russet', 'pear', 'onion')[(stall + slot) % 4]


def on_board(x, y, z):
    return x, LIFT + y*C - z*S, DEPTH + z*C + y*S


def tray(b, cx):
    """An inclined fruit board with two rails, raised ends and iron pins."""
    def board(x, y, z, w, h, d, shade):
        pts = []
        for u,v,t in ((-1,-1,-1), (1,-1,-1), (1,1,-1), (-1,1,-1),
                      (-1,-1,1), (1,-1,1), (1,1,1), (-1,1,1)):
            a,e,r = on_board(x+u*w/2, y+v*h/2, z+t*d/2)
            pts.append((cx+a, TOP+e, r))
        for indices in ((0,3,2,1),(1,2,6,5),(4,5,6,7),(0,4,7,3),(3,7,6,2),(0,1,5,4)):
            b.face([pts[i] for i in indices], 'wood', shade)
    for i in range(6):
        board(0, -.011, (i-2.5)*.115, 1.238, .022, .112, .83+.073*(i%3))
    for sign in (-1, 1):
        for j in range(2):
            board(sign*.635, .003+.053*j, 0, .032, .047, .706, .84+.137*j)
        board(0, .009, sign*.364, 1.302, .065, .038, .88)
        for side in (-1, 1):
            x = side*.564
            z = sign*.311
            _,h,p = on_board(0, -.022, z)
            b.box((cx+x,TOP+h/2,p), (.068,h+.011,.078), 'wood', shade=.76)
            a,c,d = on_board(side*.631, .012, sign*.381)
            b.tube((cx+a,TOP+c,d),(cx+a,TOP+c,d+sign*.007),.008,.008,'metal',7)


# Profile around the stem. Widths are radii in units of one equatorial
# radius. The first and last rings meet the axis without an exposed hole.
FORMS = {
    'pippin': ((.14,0),(.0,.46),(.19,.75),(.55,.968),(.98,1.),
               (1.37,.9),(1.58,.73),(1.72,.42),(1.69,.25),(1.51,0)),
    'russet': ((.16,0),(.0,.405),(.13,.658),(.57,.91),(1.,1.),
               (1.35,.962),(1.66,.76),(1.79,.57),(1.81,.332),(1.622,0)),
    'pear': ((.034,0),(0.,.371),(.202,.742),(.493,.96),(.854,1.),
             (1.21,.91),(1.836,.595),(2.247,.45),(2.59,.405),(2.76,.252),(2.74,0)),
    'onion': ((.0,0),(.054,.35),(.243,.727),(.567,.968),(.89,1.),
              (1.257,.845),(1.535,.492),(1.749,.212),(1.986,.102),(2.143,0)),
}
# Linear albedos on the shade and sun faces of each variety.
COLOURS = {
    'pippin': ((.131,.205,.018),(.56,.416,.063)),
    'russet': ((.137,.023,.009),(.677,.122,.022)),
    'pear': ((.145,.17,.026),(.465,.349,.046)),
    'onion': ((.212,.063,.011),(.681,.339,.118)),
}


def fruit_plan(kind):
    """Centres in the plane of the board, radius and upright aspect."""
    rng = random.Random(831 + tuple(FORMS).index(kind))
    # Lay out the lower layer in a staggered bed. Use each specimen's
    # footprint as its spacing constraint rather than a fixed grid.
    pieces = []
    for row in range(7):
        z = (row-3)*.093
        x = -.564+rng.uniform(0,.033)+.031*(row%2)
        while x<.567:
            r = rng.uniform(.036,.049)
            footprint = r*1.076
            v = z+rng.uniform(-.017,.017)
            # Walk along the row until all neighbouring lobes clear.
            obstacles = []
            for a,d,rr,_ in pieces:
                span = footprint+rr*1.076
                if abs(d-v)<span:
                    gap = math.sqrt(span**2-(d-v)**2)
                    obstacles.append((a-gap,a+gap))
            for lo,hi in sorted(obstacles):
                if lo<x<hi:x = hi
            if abs(v)+footprint<=.344 and x+footprint<.613:
                pieces.append((x,v,r,rng.uniform(.88,1.105)))
            x += rng.uniform(.078,.104)
    return pieces


def harvest(b, kind):
    rng = random.Random(732 + tuple(FORMS).index(kind))
    form = FORMS[kind]
    dark,light = COLOURS[kind]
    for x,z,r,aspect in fruit_plan(kind):
        phase = rng.uniform(0, math.tau)
        colour = rng.uniform(.12,.82)
        bend = rng.uniform(-.193,.193) if kind=='pear' else rng.uniform(-.036,.036)
        n = 12
        def at(h, radius, k):
            a = math.tau * (k%n)/n
            # Uneven lobes, a curved neck and a dimple at the stem.
            radius *= r*(1+.025*math.sin(a*5+phase)+.012*math.cos(3*a-phase))
            drift = r*bend*max(0.,h-.82)**2*.74
            return on_board(x+radius*math.cos(a)+drift*math.cos(phase),
                            h*r*aspect, z+radius*math.sin(a)+drift*math.sin(phase))
        rings = [[at(h,d,k) for k in range(n)] for h,d in form]
        for i,(bottom,top) in enumerate(zip(rings,rings[1:])):
            for k in range(n):
                a = math.tau*(k+.5)/n
                blush = max(0.,min(1.,colour+.344*math.cos(a-phase)+.061*math.sin(4*a+phase)))
                # The underside is in contact with the crate. Keep the
                # mouth dark even in direct light from overhead.
                ao = min(1.,.31+i*.247)*(.55 if i==len(form)-2 else 1.)
                shade = tuple(ao*(u+blush*(v-u)) for u,v in zip(dark,light))+(1.,)
                l = (k+1)%n
                face = [bottom[k],top[k],top[l],bottom[l]]
                if i==0:face.pop()
                if i==len(form)-2:face.pop(1)
                b.face(face, 'produce', shade)
        h = form[-1][0]
        dx,dy,dz = at(h,0,0)
        shift = rng.uniform(.009,.024)
        tip = dx+math.cos(phase)*.009,dy+shift,dz+math.sin(phase)*.009
        if kind!='onion':
            b.tube((dx,dy-.003,dz),tip,.0029,.0019,'produce',5,(.057,.032,.011,1.))
        else:
            for side in (-1,1):
                b.tube((dx+side*.0024,dy-.012,dz),tip,.0029,.0016,'produce',4,(.45,.245,.082,1.))


def stock(collection, stalls, Batch, transform):
    trays = {}
    for i,stall in enumerate(stalls):
        for slot,cx in enumerate(CENTRES):
            kind = display(i,slot)
            if kind is None:continue
            if kind not in trays:
                b = Batch()
                harvest(b,kind)
                obj = b.object('Market · '+kind,collection,True)
                trays[kind] = obj
            else:
                obj = trays[kind].copy()
                collection.objects.append(obj)
            obj.yaw = stall['yaw']
            obj.position = transform((cx,TOP,0),stall['position'],obj.yaw)


def handle(b, x, y, z, scale, tint, side, tall, sides):
    """A pulled clay strap. Sweep a flattened oval from neck to shoulder."""
    theta = .29+math.sin(x*14+z*17)*.19
    c,s = side*math.cos(theta),side*math.sin(theta)
    upper = .526 if tall else .441
    # Cubic Bézier. The ends are embedded in the glaze, with no cap
    # crossing the hollow mouth.
    control = [(.05,upper),(.211,upper+.064),(.254,.346),(.142,.301)]
    last = None
    long,across = (13,8) if sides>=24 else (7,6) if sides>=16 else (5,5)
    for i in range(long+1):
        t,u = i/long,1-i/long
        def point(k):
            a,m,n,d = (v[k] for v in control)
            return (u**3*a+3*u*u*t*m+3*u*t*t*n+t**3*d,
                    u*u*(m-a)+2*u*t*(n-m)+t*t*(d-n))
        radius,dr = point(0)
        height,dh = point(1)
        thick = (.0113+.0072*(2*t-1)**4)/math.hypot(dr,dh)
        ring = []
        for k in range(across):
            a = math.tau*k/across
            r = scale*(radius+math.cos(a)*dh*thick)
            h = scale*(height-math.cos(a)*dr*thick)
            w = scale*math.sin(a)*(.021+.006*(2*t-1)**6)
            ring.append((x+c*r-s*w, y+h, z+s*r+c*w))
        if last:
            for k in range(across):
                b.quad(last[k-1],ring[k-1],ring[k],last[k],'glaze',tint)
        last = ring


def canopy(b, height, dye, flax):
    """Nine sewn widths of linen pulled over rafters, with a bound valance."""
    width,reach = 5.56,3.4
    def point(u,v):
        # Keep the fixing points straight. The sag and the fine puckering
        # develop between the beams. The hem ends are pinned to a rail.
        sag = math.sin(math.pi*v)
        flutes = .049*math.sin(u*9*math.pi)**2
        wrinkles = .013*math.sin(121*u+v*3+.51*math.sin(u*9*math.pi))
        over_rail = max(0.,1-abs(abs(u-.5)*width-2.41)*3.55)
        y = height-reach*.19*v - (flutes+wrinkles+.164)*sag*(1-over_rail)
        return (u-.5)*width, y, -1.62+reach*v

    for i in range(9):
        tint = dye if i%2==0 else flax
        for j in range(6):
            a,c = (i+j/6)/9,(i+(j+1)/6)/9
            for k in range(7):
                v,w = k/7,(k+1)/7
                b.quad(point(a,v),point(a,w),point(c,w),point(c,v),'cloth',tint)
                if not j:
                    p,q = point(a,v),point(a,w)
                    b.tube(p,q,.006,.006,'cloth',4,tuple(e*.722 for e in flax[:3])+(1.,))
            def valance(t,d):
                x,y,z = point(t,1.)
                q = math.sin(t*9*math.pi)**2
                return x,y-d*(.143+.103*q),z+d*(.021*q+.014*math.sin(87*t))
            b.quad(valance(a,0),valance(a,.88),valance(c,.88),valance(c,0),'cloth',tint)
            b.quad(valance(a,.88),valance(a,1),valance(c,1),valance(c,.88),'cloth',dye)
    for v in (0,1):
        x,y,z = point(.5,v)
        b.box((x,y-.047,z+.048-.096*v),(width+.136,.092,.098),'wood')
    for x in (-2.41,2.41):
        b.tube((x,height-.107,-1.588),(x,height-.743,1.745),.048,.051,'wood',8)
        for v in (0,1):
            end = 1 if v else -1
            z = 1.44 if v else -1.42
            y = height-.19*reach*v
            for j in range(3):
                h = y-.247+j*.026
                b.box((x,h,z),(.146,.024,.146),'hide',shade=(.221,.127,.052,1.))
            dz=z-end*.486
            # Set the tenon into the actual pitched rafter, including
            # the overhang beyond the post, at either end of the stand.
            joint=height-.107-.636*(dz+1.588)/3.333
            b.tube((x,y-.542,z),(x,joint,dz),.039,.04,'wood',6)


def flower(b, origin, angle, seed):
    """Drooping pale flowers by the stands. Each petal folds over the cup."""
    x,y,z = origin
    petals = (.693,.61,.495,1) if seed%3 else (.449,.378,.509,1)
    lean = math.sin(3*angle)*.62
    def point(r,h,a):
        d = math.sin(a)*r
        return (x+math.cos(a)*r, y+math.cos(lean)*h-d*math.sin(lean), z+h*math.sin(lean)+d*math.cos(lean))
    for j in range(6):
        a = angle+math.tau*j/6
        bottom = point(.002,-.007,a)
        mid = point(.014,.021,a)
        tip = point(.032,.036+.009*math.sin(a*3),a)
        for sign in (-1,1):
            edge = point(.017,.015,a+sign*.704)
            outer = point(.029,.031,a+sign*.26)
            tint = tuple(v*(.87+.096*sign) for v in petals[:3])+(1.,)
            b.face([bottom,mid,edge],'cloth',tint)
            b.face([mid,tip,outer,edge],'cloth',tint)
        b.tube(point(.004,0,a),point(.009,.027,a),.0018,.0029,'hide',4,(.624,.331,.057,1))
