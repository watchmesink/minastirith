"""One local, wheel-thrown vessel shared by the two potters in the market.

Turn in the same frame used by the hand rig. Keeping the mesh separate from
the whole district preserves the bore and the fillets after quantisation.
"""
import json
import math
from pathlib import Path

from provisions import WORKSHOPS

JAR = json.loads(Path(__file__).with_name('jar.json').read_text())
CLAY = (.48, .176, .073, 1)
SLIP = (.742, .607, .368, 1)
INK = (.069, .088, .094, 1)
SIDES = 144


def belly(h):
    return JAR['radius']*math.sqrt(1-((h-JAR['belly'])/JAR['rise'])**2)


def strap(b, side):
    # Pull from just within the neck down into the shoulder. The strap
    # flares at the thumb marks. A flattened section turns with the curve.
    theta = .314
    c, s = side*math.cos(theta), side*math.sin(theta)
    last = first = None
    around = 16
    for j in range(37):
        t = j/36
        u = 1-t
        def point(a, m, n, d):
            return (u**3*a+3*u*u*t*m+3*u*t*t*n+t**3*d,
                    u*u*(m-a)+2*u*t*(n-m)+t*t*(d-n))
        r, dr = point(.0536, .148, .186, belly(.232)-.004)
        y, dy = point(.333, .374, .264, .232)
        scale = math.hypot(dr, dy)
        ring = []
        for k in range(around):
            a = math.tau*k/around
            foot = (2*t-1)**4
            taper = min(1.,.24+39*min(t,u))
            thick = (.0086+.0047*foot)*math.cos(a)*taper/scale
            width = (.0153+.0049*foot)*math.sin(a)*taper
            radius = r+thick*dy
            ring.append((c*radius-s*width, y-thick*dr, s*radius+c*width))
        if last:
            for k in range(around):
                b.quad(last[k-1],ring[k-1],ring[k],last[k],'glaze',CLAY)
        else:
            first = ring
        last = ring
    for end, loop in enumerate((first,last)):
        centre = tuple(sum(axis)/around for axis in zip(*loop))
        for k in range(around):
            a,c = loop[k-1],loop[k]
            b.face([a,c,centre] if not end else [c,a,centre],'glaze',CLAY)


def thrown(b):
    def ring(h, radius):
        # Turn both edges of the slip wave into the actual profile. The
        # edge follows the curve continuously even in a close photograph.
        edge = h in (.2585, .2615)
        circle = []
        for i in range(SIDES):
            a = i*math.tau/SIDES
            y = h+.0045*math.sin(9*a+.21*math.cos(3*a)) if edge else h
            r = belly(y) if edge else radius
            circle.append((r*math.cos(a), y, r*math.sin(a)))
        return circle

    # A trimmed foot, ellipsoidal body, rolled lip, then back down the bore.
    # Gently rounded transitions are formed in the clay, including on the
    # inside of the rim. The hollow returns nearly to the height of the foot.
    sections = [(0., .068), (0., .0745), (.001, .077), (.004, .079),
                (.009, .080), (.013, .0795), (.017, .077), (.019, .073),
                (.022, .07), (.026, .069), (.031, .07), (.038, .074),
                (.045, .081), (.051, .089)]
    levels = set(range(57, 294, 4))
    levels.update([63,67,71,82,85,220,224,229,232,249,252,268,270,279,284])
    levels = {i for i in levels if not 252 < i < 268}
    levels.update([258.5, 261.5])
    sections += [(i/1000, belly(i/1000)) for i in sorted(levels)]
    sections += [(.300,.084),(.306,.0775),(.313,.0696),(.32,.0631),(.326,.0595),
                 (.332,.058),(.337,.0575),(.344,.057),(.348,.058),(.352,.060),
                 (.356,.064),(.360,.0685),(.362,.0705),(.365,.072),(.369,.072),
                 (.373,.071),(.375,.068),(.3765,.063),(.3765,.059),(.375,.055),
                 (.372,.052),(.368,.051),(.36,.050),(.35,.048),(.34,.048),
                 (.33,.049),(.317,.055),(.306,.067),(.297,.076)]
    sections += [(i/1000, belly(i/1000)-.009) for i in range(292, 55, -8)]
    sections += [(.049,.073),(.041,.062),(.036,.054),(.032,.036),(.031,.016)]
    first = lower = ring(*sections[0])
    for (a, _), (h, r) in zip(sections,sections[1:]):
        upper = ring(h,r)
        # Slip bands share their edges with the body. Tiny changes of value
        # along each pass of the brush are baked into the vertex tints.
        y = (a+h)*.5
        tint = CLAY
        if h<a:
            occlusion = .18+.76*max(0.,(y-.18)/.2)**3
            tint = tuple(x*occlusion for x in CLAY[:3])+(1.,)
        elif (.063<y<.067 or .082<y<.085 or .22<y<.224 or .249<y<.252 or
              .268<y<.27 or .348<y<.352 or .369<y<.373):
            tint = SLIP
        elif .2585<y<.2615:
            tint = SLIP
        elif .224<y<.229 or .252<y<.268 or .279<y<.284 or .362<y<.365:
            tint = INK
        for k in range(SIDES):
            pigment=tint
            if tint is SLIP:
                weight=1+.029*math.cos(13*k*math.tau/SIDES+18*y)
                pigment=tuple(weight*c for c in SLIP[:3])+(1.,)
            b.quad(lower[k-1],upper[k-1],upper[k],lower[k],'glaze',pigment)
        lower = upper
    for k in range(SIDES):
        b.face([first[k],(0.,0.,0.),first[k-1]],'glaze',INK)
        b.face([lower[k-1],(0.,.031,0.),lower[k]],'glaze',INK)
    for side in (-1,1):
        strap(b,side)


def place(collection, stalls, Batch, transform):
    b = Batch()
    thrown(b)
    shared = b.object('Market · two-handled jar',collection)
    for index,i in enumerate(WORKSHOPS):
        obj = shared if not index else shared.copy()
        if index:
            collection.objects.append(obj)
        obj.yaw = stalls[i]['yaw']
        obj.position = transform((0,JAR['base'],JAR['depth']),stalls[i]['position'],obj.yaw)
