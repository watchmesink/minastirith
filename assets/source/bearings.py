"""Masonry below the towers on the inside of the seventh wall.

The tower sites follow the diagram described in Many Partings. The shape
of the footings is inferred. Five of the tower axes continue down to the
sixth street. At the gate there is solid rock and on the south side an
arched wall carries the walk above the gardens. Local Z points outwards.
"""
from math import pi, remainder, tau

from circles import HEIGHTS, RADII, WALL_H, radial
from citadel import TOWER_ANGLES

R = RADII[6]
Y = HEIGHTS[6]
BASE = HEIGHTS[5] - .3 - Y
SITES = tuple(a for a in TOWER_ANGLES if abs(a) > .54 and not 1.2 < a < 2.)


def distance(a):
    return R * min(abs(remainder(t-a, tau)) for t in SITES)


# (height from court, half width, projection beyond parapet, corner cut,
#  stone used below the joint, shade). The deep splay is cut back to a
#  narrow rib above the lights. Separate courses tie it into the triforium.
SECTIONS = (
    (BASE, 5.92, 6.21, 2.10, 'stone', .91),
    (-34.56, 5.92, 6.21, 2.10, 'stone', .74),
    (-34.21, 5.72, 6.02, 2.04, 'trim', .92),
    (-33.76, 5.72, 6.02, 2.04, 'stone', .87),
    (-33.48, 5.78, 6.13, 2.04, 'trim', .94),
    (-33.14, 5.46, 5.79, 2.02, 'trim', .96),
    (-25.18, 5.02, 5.25, 1.92, 'stone', .86),
    (-25.06, 5.19, 5.46, 1.96, 'stone', .86),
    (-24.81, 5.19, 5.46, 1.96, 'trim', 1.),
    (-24.34, 4.83, 5.06, 1.87, 'trim', .92),
    (-17.34, 4.83, 5.06, 1.87, 'stone', .88),
    (-17.01, 4.94, 5.19, 1.87, 'trim', .95),
    (-16.65, 4.94, 5.19, 1.87, 'trim', .93),
    (-15.68, 4.26, 4.12, 1.66, 'stone', .96),
    (-9.53, 4.26, 4.12, 1.66, 'stone', .91),
    (-9.32, 4.54, 4.36, 1.68, 'trim', .93),
    (-9.09, 4.54, 4.36, 1.68, 'trim', .98),
    (-8.77, 4.37, 4.24, 1.69, 'stone', .85),
    (-6.03, 3.37, 2.66, 1.25, 'stone', .91),
    (-5.84, 3.55, 2.82, 1.31, 'trim', .98),
    (-5.49, 3.55, 2.82, 1.31, 'trim', 1.),
    (-5.09, 3.22, 2.53, 1.19, 'stone', .96),
    (-.81, 3.22, 2.53, 1.19, 'stone', .96),
    (-.56, 3.46, 2.72, 1.19, 'trim', .99),
    (-.28, 3.46, 2.72, 1.19, 'trim', .98),
    (.91, 2.42, 1.26, .71, 'stone', .95),
    (WALL_H[6]-.26, 2.42, 1.26, .71, 'stone', .94),
    (WALL_H[6]+.03, 2.56, 1.59, .81, 'trim', .97),
    (WALL_H[6]+.67, 2.56, 1.59, .81, 'trim', 1.),
)


def bearing(b):
    def courses(h, u, z, v, *_):
        return [(-u,h,-3.56),(-u,h,z-v),(-u+v,h,z),
                (u-v,h,z),(u,h,z-v),(u,h,-3.56)]
    ring = courses(*SECTIONS[0])
    for section in SECTIONS[1:]:
        upper = courses(*section)
        for p,q,c,d in zip(ring,ring[1:],upper,upper[1:]):
            b.quad(p,q,d,c,*section[-2:])
        ring = upper
    b.face(ring,'trim')


def fluting(b):
    """Small blind arcade above two orders of engaged shafts."""
    from masonry import lancet
    for low, high, x, z, d in ((-24.34,-17.34,2.48,5.06,.248),
                               (-15.68,-9.53,2.09,4.12,.216)):
        for s in (-1,1):
            b.box((s*x,low+.29,z),(.81,.59,.77),'stone',shade=.89)
            b.tube((s*x,low+.58,z+.06),(s*x,low+.79,z+.06),d*1.42,d,'trim',10)
            b.tube((s*x,low+.79,z+.06),(s*x,high-.68,z+.06),d,d*.93,'trim',10)
            b.tube((s*x,high-.68,z+.06),(s*x,high-.39,z+.06),d*.93,d*1.48,'trim',10)
            b.box((s*x,high-.21,z),(.851,.42,.819),'trim')
        b.arch((0,high-x-.35,z+.07),2*x-.438,0,.438,.34,mat='trim',steps=15)
        b.box((0,high-.317,z+.15),(.516,.71,.485),'trim')
    for j in (-1,0,1):
        lancet(b,j*1.21,-4.71,2.546,.719,3.09)
    for j in (-1.5,-.5,.5,1.5):
        x=j*1.212
        b.tube((x,-5.07,2.59),(x,-1.38,2.59),.155,.129,'trim',9)
        b.box((x,-1.139,2.56),(.424,.637,.523),'trim')
    for sign in (-1,1):
        lancet(b,sign*.768,1.76,1.28,.58,2.75)


def bracket(b):
    """A stepped corbel. Its foot is inside the uphill line of the roofs."""
    # The rear face is bedded in the escarpment, below the splayed apron.
    joints = [(-11.84,-1.86,.29),(-11.42,-1.57,.29),(-10.29,-1.57,.29),
              (-9.93,-1.38,.411),(-9.65,-1.38,.411),(-9.51,-1.26,.42),
              (-8.51,-.652,.49),(-8.39,-.48,.51),(-8.08,-.48,.51),
              (-7.07,.194,.57),(-6.66,.194,.57),(-6.41,.365,.682),
              (-5.79,.365,.682)]
    def profile(h,z,w):
        return [(-w,h,-3.33),(-w,h,z),(w,h,z),(w,h,-3.33)]
    last=profile(*joints[0])
    b.face(last[::-1],'stone',.77)
    for k,point in enumerate(joints[1:]):
        top=profile(*point)
        mat='trim' if k in (0,2,3,6,7,10,11) else 'stone'
        for p,q,u,v in zip(last,last[1:],top,top[1:]):
            b.quad(p,q,v,u,mat,.90 if mat=='stone' else .98)
        last=top
    b.face(last,'trim')


def corbels(piers,segments):
    for j in range(-segments//2,segments//2,2):
        a=tau*j/segments
        if abs(a) < .475 or 1.215<a<2.013 or distance(a)<5.13:
            continue
        if min(abs(remainder(p-a,tau))*R for p in piers) > 2.61:
            yield a


def foundation(b,solid,piers,segments):
    part=type(b)()
    bearing(part)
    detail=type(b)()
    fluting(detail)
    for t in SITES:
        origin=radial(R,t,Y)
        for mesh in (b,solid):
            mesh.append(part,origin,pi/2-t)
        b.append(detail,origin,pi/2-t)
    shoe=type(b)()
    bracket(shoe)
    for a in corbels(piers,segments):
        for mesh in (b,solid):
            mesh.append(shoe,radial(R,a,Y),pi/2-a)
