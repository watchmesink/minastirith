"""Cultivated strips across the Pelennor. Invert the same succession of
shears as the terrain shader. This puts living hedge breaks on parcel edges
in world space, preserving the relationship through all camera distances."""
import json
import math
from pathlib import Path

PLAN = json.loads(Path(__file__).with_suffix('.json').read_text())
C, S = math.cos(PLAN['angle']), math.sin(PLAN['angle'])


# Tree centres used by both the planting and the orchard boundary survey.
ORCHARDS=[(730,440),(940,-610),(1100,1020),(1330,-1140),(1910,-430),
          (2390,710),(2900,-1460),(3370,1730),(3910,-2640),(1770,2390)]


def width(row):
    return PLAN['width']+PLAN['rowVariation']*math.sin(row*34.71)


def stagger(row):
    return 523*math.sin(row*13.765+.217)


def shear(axis, value):
    return sum(a*math.sin(value/k+p) for a,k,p in PLAN['shears'][axis])


def plot_point(row, u, v):
    a, h = u*width(row)-stagger(row), (row+v)*PLAN['depth']
    a -= shear(2,h)
    h -= shear(1,a)
    a -= shear(0,h)
    return C*a-S*h, S*a+C*h


def pasture_rows(rand):
    for row in range(-53,37):
        for column in range(-6,35):
            x,z = plot_point(row,column+.5,.5)
            if x<590 or x>7230 or not -5480<z<4670:continue
            central = math.hypot(x,z)<2850
            if rand.random()>(.54 if central else .31):continue
            # Alternate long windbreaks with broken lines of coppice,
            # leaving field entrances for carts and livestock.
            end=rand.uniform(.56,1.03)
            start=rand.uniform(-.02,.4)
            lengthwise=rand.random()<.68
            length=width(row) if lengthwise else PLAN['depth']
            n=int((end-start)*length/rand.uniform(8.8,17))
            size=rand.uniform(.46,1.06)
            for j in range(n):
                if rand.random()<.14:continue
                u=start+(end-start)*(j+rand.random()*.39)/n
                x,z=plot_point(row,column+u if lengthwise else column,0 if lengthwise else u)
                yield x+rand.gauss(0,1.3),z+rand.gauss(0,1.6),size*rand.uniform(.62,1.52)

def outer_margins(rand, segments):
    """Broken shelter belts between the surveyed townlands and the Rammas.

    The two ends of the outwall return into the western mountains. Close
    the gateway gaps only for the point-in-polygon test. Road and wall
    setbacks are checked again against the individual plants in city.py.
    """
    contour=[]
    for _,a,b in segments:
        if not contour or a!=contour[-1]:contour.append(a)
        contour.append(b)
    edges={}
    for (a,b),(c,d) in zip(contour,contour[1:]+contour[:1]):
        if b==d:continue
        for k in range(math.floor(min(b,d)/256),math.floor(max(b,d)/256)+1):
            edges.setdefault(k,[]).append((a,b,c,d))

    def inside(x,z):
        crossings=0
        for a,b,c,d in edges.get(math.floor(z/256),()):
            if (b>z)!=(d>z) and a+(z-b)*(c-a)/(d-b)>x:crossings+=1
        return crossings%2==1

    for row in range(-147,42):
        for column in range(-12,120):
            x,z=plot_point(row,column+.5,.5)
            if not 510<x<16500 or not -15430<z<4710:continue
            if x<7150 and -5410<z<4630:continue
            # Follow a few contiguous parishes, leaving fields of open
            # stubble between stands. Vary the age along a hedgerow.
            parish=math.sin(x/1015+z/422)*math.cos(z/823-x/591)
            if rand.random()>.215+.209*parish or not inside(x,z):continue
            run=rand.random()<.68
            start,stop=rand.uniform(.014,.47),rand.uniform(.58,.993)
            length=width(row) if run else PLAN['depth']
            count=math.ceil((stop-start)*length/rand.uniform(9.7,18.6))
            size=rand.uniform(.67,1.36)
            cypress=rand.random()<.107
            for i in range(count):
                if rand.random()<.163:continue
                t=start+(stop-start)*(i+rand.uniform(.02,.64))/count
                u,v=plot_point(row,column+t if run else column,0 if run else t)
                u+=rand.gauss(0,1.83)
                v+=rand.gauss(0,1.69)
                if not inside(u,v):continue
                kind='cypress' if cypress or rand.random()<.046 else 'broad'
                yield u,v,kind,size*rand.uniform(.64,1.31)
