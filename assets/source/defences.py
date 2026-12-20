"""Defensive stonework in metres, reconstructed from RotK V.1 and V.4.

The two works beside the Great Gate project beyond its towers. Their rear is
open to the existing walk. Local X runs along the wall, +Z faces the plain.
Neither the number of these bastions nor the shape of the loops is specified.
"""
from math import atan2, cos, pi, sin


# Distances along the outer curtain, from the Great Gate.
FLANK = 35.25
THROAT = 5.84
FLANK_RADIUS = 6.18
FLANK_RUN = 11.6


def flank_opening(a, c, r):
    """Return the parts of this curved parapet outside both throats."""
    centre = FLANK if a+c > 0 else -FLANK
    lo, hi = (centre-THROAT)/r, (centre+THROAT)/r
    if c <= lo or a >= hi:
        return [(a, c)]
    return ([(a, lo)] if a < lo else []) + ([(hi, c)] if c > hi else [])


def merlon(b, width, material, *, loop=False, high=False):
    """Coped merlon. A deep inward splay opens into a narrow vertical slit.

    The sill and the head slope outward. There is air through the entire
    section, including the exterior lip. Origin is the top of the breastwall.
    """
    half = width/2
    if loop:
        for side in (-1, 1):
            # One cheek of the loop, in horizontal section. The outer
            # 18 cm of the arrow loop are parallel sided.
            base = [(side*x, -.027, z) for x,z in (
                (.36,-.45), (.071,.27), (.071,.45), (half,.45), (half,-.45))]
            head = [(x,.946,z) for x,_,z in base]
            for i in range(len(base)):
                face = [base[i-1], base[i], head[i], head[i-1]]
                b.face(face if side > 0 else face[::-1], material, .74 if i in (1,2) else .97)
        sill = .276 if high else .097
        rear, lip, front = [[(sign*r,sill-.115*z,z) for sign in (-1,1)]
                            for r,z in ((.36,-.45),(.071,.27),(.071,.45))]
        for a,c in ((rear,lip),(lip,front)):
            b.quad(a[0],c[0],c[1],a[1],material,.83)
        for p,q in (rear,front[::-1]):
            b.quad(p,q,(q[0],-.021,q[2]),(p[0],-.021,p[2]),material,.95)
    else:
        b.box((0,.456,0),(width,.982,.9),material)
    # A slightly pitched coping throws water clear of the vertical face.
    edge = half+.051
    front = .51
    foot = [(x,.926,z) for x,z in ((-edge,-front),(edge,-front),(edge,front),(-edge,front))]
    top = [(x,1.091-.105*z,z) for x,_,z in foot]
    b.face(top[::-1],material,1.)
    b.face(foot,material,.72)
    for k in range(4):
        b.quad(foot[k-1],top[k-1],top[k],foot[k],material,.91)


def battlement(vis, solid, centre, yaw, width, material, *, loop=False, high=False):
    """The collision envelope covers both cheeks. A loop admits no person."""
    block = type(vis)()
    merlon(block,width,material,loop=loop,high=high)
    vis.append(block,centre,yaw)
    x,y,z = centre
    solid.box((x,y+.546,z),(width+.09,1.127,.99),material,yaw)


def flank_outline(offset):
    """Two projecting flanks and a faceted rounded nose, joined to the wall."""
    r = FLANK_RADIUS+offset
    return [(-r,-.56)] + [
        (r*sin(i*pi/8),FLANK_RUN+r*cos(i*pi/8)) for i in range(-4,5)
    ] + [(r,-.56)]


def _bastion(vis, solid, walk):
    from outer_wall import DARK, tower_light
    # The lower scarp flares into the earth. The smooth face is continuous
    # across the bend. The stone throat has no back wall above the deck.
    rows = [(-3.3,.81),(-.73,.79),(-.37,.64),(-.19,.67),(.03,.67),
            (2.43,.34),(3.16,0),(walk-2.37,0),(walk-2.08,.14),
            (walk-1.97,.14),(walk-1.86,0),(walk-1.22,0),
            (walk-.67,.52),(walk-.52,.67),(walk-.17,.67),(walk-.12,.62),(walk,.62)]
    for mesh in (vis,solid):
        profile = rows if mesh is vis else [rows[k] for k in (0,1,6,11,13,-1)]
        for (h,off),(y,reach) in zip(profile,profile[1:]):
            a = [(x,h,z) for x,z in flank_outline(off)]
            b = [(x,y,z) for x,z in flank_outline(reach)]
            mat = 'trim' if y>=walk-.52 else DARK
            for j in range(len(a)):
                mesh.quad(a[j-1],a[j],b[j],b[j-1],mat,.82 if y<0 else .98)
        # A shallow fall under the lip of the curtain keeps the two
        # stones from sharing a coplanar surface at the curved junction.
        l,r=b[0],b[-1]
        lip=[(x,walk,1.64) for x,_,_ in (l,r)]
        mesh.face([lip[0],*b[1:-1],lip[1]],'paving',.91)
        mesh.quad((l[0],walk-.016,l[2]),lip[0],lip[1],(r[0],walk-.016,r[2]),'paving',.91)
    # Breastwork with continuous returns to the mouth of the opening.
    outside, inside = flank_outline(.59), flank_outline(-.43)
    for j in range(1,len(outside)):
        a,b = outside[j-1:j+1]
        c,d = inside[j-1:j+1]
        for mesh in (vis,solid):
            for low,top,mat in ((walk-.035,walk+.74,DARK),(walk+.74,walk+.88,'trim')):
                def pt(p,h):return p[0],h,p[1]
                mesh.quad(pt(a,low),pt(b,low),pt(b,top),pt(a,top),mat)
                mesh.quad(pt(d,low),pt(c,low),pt(c,top),pt(d,top),mat)
                mesh.quad(pt(a,top),pt(b,top),pt(d,top),pt(c,top),mat,.91)
        x,z = b[0]-a[0],b[1]-a[1]
        yaw = atan2(-z,x)
        n = 5 if j in (1,10) else 1
        for k in range(n):
            t = (k+.5)/n
            X = a[0]+t*x-.524*sin(yaw)
            Z = a[1]+t*z-.524*cos(yaw)
            battlement(vis,solid,(X,walk+.88,Z),yaw,1.47 if n>1 else 1.56,DARK,
                       loop=True,high=(k+j)%2==0)
            # Pairs of stepped corbels set into the battered cornice.
            for side in (-1,1):
                u,v = X+side*.435*cos(yaw), Z-side*.435*sin(yaw)
                for h,dep,w in ((-.97,.51,.44),(-1.39,.31,.32)):
                    dist = dep*.5-.125
                    vis.box((u+dist*sin(yaw),walk+h,v+dist*cos(yaw)),(w,.476,dep),DARK,yaw)
        # The lower lights face the road and the field at different angles.
        for k in range(3 if n>1 else int(j%2==0)):
            t = (k+.5)/(3 if n>1 else 1)
            light = type(vis)()
            tower_light(light,0,0,0,.92)
            p,q = flank_outline(0)[j-1:j+1]
            vis.append(light,(p[0]+(q[0]-p[0])*t,8.48+(k%2)*.74,p[1]+(q[1]-p[1])*t),yaw)
    # The closest two cheeks continue the curtain instead of leaving a
    # narrow open seam beside it. They do not narrow the through walk.
    for sign in (-1,1):
        for mesh in (vis,solid):
            mesh.box((sign*6.18,walk+.402,.096),(1.17,.878,1.36),DARK)
    # Stone service hatch and drain at the rear, outside the patrol track.
    from outer_wall import hatch
    hatch(vis,-3.93,walk,2.88,0)
    solid.box((-3.93,walk+.17,2.88),(1.66,.35,1.94),'stone')


def gate_flanks(vis, solid, radius, walk):
    from circles import radial
    model, hull = type(vis)(), type(solid)()
    _bastion(model,hull,walk)
    for side in (-1,1):
        a = side*FLANK/radius
        vis.append(model,radial(radius,a,0),pi/2-a)
        solid.append(hull,radial(radius,a,0),pi/2-a)


# Radial position of the walk through a tower, measured from its own axis.
# The tower stands 0.60 m outside the curtain. A strip 2.64 m wide fits
# between the heel of the drum and the inner edge of the parapet.
PASSAGE = -2.38
SPAN = 1.32
SPRING = 1.82


def patrol_radius(level, angle):
    """Swing both files onto the through axis before entering each drum."""
    from circles import RADII, round_towers
    r = RADII[level]
    if level == 6:
        return r-3.30
    if level == 0:
        return r-2.96
    distance = min(abs(angle-a)*r for a in round_towers(level))
    t = max(0.,min(1.,(distance-5.)/12.))
    # Keep the inside file clear of the stair piers at the back of
    # the walk. The offset includes the sagitta of a four-metre chord.
    return r+.6+PASSAGE-(2.82+.6+PASSAGE)*t*t*(3-2*t)


def sentries(stand):
    """Look inwards along both flanks, then down each approaching ramp."""
    from circles import GATES, HEIGHTS, RADII, WALL_H, WALL_WALK, side

    def at(i, a, across, forward, h):
        r = RADII[i]+forward
        return [r*cos(a)+across*sin(a),HEIGHTS[i]+h,r*sin(a)-across*cos(a)]

    for j,sign in enumerate((-1,1)):
        # Leave space for the butt of a spear on the right, including
        # the near side of the crenel where the inward turn is sharp.
        p = at(0,sign*FLANK/RADII[0],sign*5.25,8.68,WALL_H[0]+WALL_WALK)
        stand('guard',f'bastion-watch-{j}',p,atan2(RADII[0]+26-p[0],-p[2]),
              scale=1.05,variant=j,kit='watchman',
              watch=[[RADII[0]+dx,1.26,0] for dx in (24,28,26)])
    for i in range(1,6):
        a = GATES[i]
        for j,sign in enumerate((-1,1)):
            p = at(i,a,sign*4.68,1.96,0)
            stand('guard',f'gate-{i+1}-watch-{j}',p,pi/2-a-side(i)*(.94 if sign==side(i) else .43),
                  scale=1.01+.026*j,variant=(i+j)%3,kit='watchman')
    # The upper posts see the far road and fields over the first wall.
    # Position each between two merlons, leaving space for the pole.
    for j,(u,d,h) in enumerate(((-3.345,6.68,25.385),(11.15,6.92,29.756))):
        x=RADII[0]+d
        stand('guard',f'gate-roof-{j}',[x,h,-u],atan2(RADII[0]+112-x,u),
              scale=1.047+.017*j,variant=2-j,kit='watchman',tint=[.891,.961,1.034],
              watch=[[RADII[0]+dx,y,z] for dx,y,z in
                     ((81,1.67,0),(208,6.12,35-27*j),(131,3.8,-11.-17*j))])


def watch_passage(vis, solid, centre, yaw, radius):
    """Vault cut all the way through a round tower along the patrol walk.

    Sample the cylinder at the intrados stations. This gives both mouths
    the same arch, even though the outer jamb is deeper than the inner one.
    """
    from math import sqrt
    from circles import oriented
    body = type(vis)()
    low, high = PASSAGE-SPAN, PASSAGE+SPAN
    crown = 3.32

    # A squared heel, bonded to the inner edge of the curtain. A drum
    # alone would taper down to a knife edge under the inner spring.
    heel=-4.53
    def end(sign, z, y, extra=0):
        half=sqrt(max(0,radius*radius-z*z))
        if z<0:half=max(2.26,half)
        return sign*(half+extra), y, z

    # Fill the two crescents that carry the barrel. The sill is the
    # uninterrupted stone walk already built with the curved curtain.
    ordinates = [-radius*cos(k*pi/20) for k in range(21)]
    oriented(body,[end(-1,heel,-.08),end(1,heel,-.08),end(1,heel,crown),end(-1,heel,crown)],
             'stone',(0,0,-1))
    for z,side in ((crown,1),(-.08,-1)):
        oriented(body,[end(-1,heel,z),end(-1,low,z),end(1,low,z),end(1,heel,z)],
                 'stone',(0,side,0))
    for sign in (-1,1):
        for run in ([heel,low],
                    [high]+[z for z in ordinates if z > high]):
            for a,c in zip(run,run[1:]):
                oriented(body,[end(sign,a,-.08),end(sign,a,crown),
                               end(sign,c,crown),end(sign,c,-.08)],'stone',(sign,0,0))
    for z,side in ((low,1),(high,-1)):
        oriented(body,[end(-1,z,-.08),end(-1,z,SPRING),end(1,z,SPRING),end(1,z,-.08)],
                 'stone',(0,0,side),.79)
    arc = [(PASSAGE-SPAN*cos(k*pi/12),SPRING+SPAN*sin(k*pi/12)) for k in range(13)]
    for j,((a,y),(c,h)) in enumerate(zip(arc,arc[1:])):
        oriented(body,[end(-1,a,y),end(1,a,y),end(1,c,h),end(-1,c,h)],
                 'trim',(0,-1,0),.78+.04*(j%3))
        for sign in (-1,1):
            oriented(body,[end(sign,a,y),end(sign,a,crown),end(sign,c,crown),end(sign,c,h)],
                     'stone',(sign,0,0))
    solid.append(body,centre,yaw)
    # A thin raised order follows the *curved* mouths, never cutting
    # into the clear opening. The wider end rests on its own impost.
    for sign in (-1,1):
        def trim(z,h):
            return end(sign,z,h,.096)
        for j,((a,y),(c,h)) in enumerate(zip(arc,arc[1:])):
            u,v = pi*j/12,pi*(j+1)/12
            x = a-.215*cos(u)
            z = c-.215*cos(v)
            p = [trim(a,y),trim(x,y+.215*sin(u)),trim(z,h+.215*sin(v)),trim(c,h)]
            oriented(body,p,'trim',(sign,0,0),.86+.044*(j%4))
            oriented(body,[p[0],p[3],end(sign,c,h),end(sign,a,y)],'trim',(0,-1,0),.79)
        for z,delta in ((low,-.215),(high,.215)):
            oriented(body,[trim(z,0),trim(z,SPRING),trim(z+delta,SPRING),trim(z+delta,0)],
                     'trim',(sign,0,0))
            u,_,v=trim(z+delta*.78,0)
            body.box((u,SPRING-.054,v),(.387,.166,.4),'trim')
            body.box((u,.143,v),(.314,.286,.371),'trim')
            body.tube((u,.267,v),(u,SPRING-.13,v),.135,.098,'trim',8)
    vis.append(body,centre,yaw)


def landing(vis, solid, level, r0, r1, end, deck):
    """The last return on a climbing road and the protected turn at its head."""
    from circles import radial, side
    direction = side(level)
    rc = (r0+r1)*.5
    yaw = pi/2-end
    width = r1-r0
    # One formerly single-sided closing plane left a transparent edge
    # overlooking the lower circle. Turn the outer parapet into the tower.
    def place(mesh,x,y,z,w,h,d,m):
        p = radial(rc+z,end,deck+y)
        mesh.box((p[0]+x*sin(end),p[1],p[2]-x*cos(end)),(w,h,d),m,yaw)
    for mesh in (vis,solid):
        place(mesh,-direction*.318,.51,0,.65,1.08,width,'stone')
        place(mesh,-direction*.31,1.11,0,.79,.153,width+.1,'trim')
    # A guard looking down the ramp can also look over the parapet
    # through the intervals between these deeper shields.
    for x in (-5.58,-2.79,0,2.79,5.58):
        a=end+direction*(8+x)/rc
        battlement(vis,solid,radial(r1-.293,a,deck+1.1),pi/2-a,1.54,
                        'stone',loop=abs(x)>3,high=x>0)
    # The overhanging lip takes the run-off clear of the exposed flank.
    for k in range(8):
        a = end+direction*(k*2+1)/rc
        for y,w,d,h,mat in ((.987,2.11,.808,.165,'trim'),(-.24,2.12,.53,.26,'stone'),
                            (-.51,.752,.44,.37,'trim'),(-.92,.427,.32,.49,'stone')):
            vis.box(radial(r1-.114,a,deck+y),(w,h,d),mat,pi/2-a)
    for z in (-2.97,0,2.97):
        for y,w,h,d in ((.563,.978,1.22,.93),(1.146,1.073,.226,1.04)):
            place(vis,-direction*.311,y,z,w,h,d,'trim')
