"""Westward returns of the lower five curtains, keyed to the rendered rock surface.

The road network stays in the inhabited sector. Beyond its ends the walls
continue on narrower service terraces cut into either side of the hill.
"""
import math
from functools import lru_cache

from circles import ARC, RADII, HEIGHTS, WALL_T, WALL_H, FULL_RING, arc_box, radial, first_wall_tower, round_tower
from hill import smoothstep


@lru_cache(maxsize=2)
def contacts(surface):
    """Stop only where the entire section, including the coping, is buried."""
    result = []
    for i in range(FULL_RING):
        r, h = RADII[i], HEIGHTS[i]
        crest = h + WALL_H[i] + 2.73
        for sign in (-1, 1):
            for length in range(12, math.ceil((math.pi-ARC)*r)):
                a = sign*(ARC+length/r)
                depths = [surface(q*math.cos(a),q*math.sin(a))-crest
                          for q in (r+1,r+.6,r,r-1,r-2,r-3,r-4.5,r-5.5,r-7)]
                if min(depths) > 1.5:
                    break
            else:
                raise ValueError(f'Exposed western wall end at level {i+1}, side {sign}')
            result.append(dict(level=i+1,side='north' if sign<0 else 'south',
                               length=length,angle=a,cover=round(min(depths),3)))
    return result


def build(vis, solid, transform, surface):
    for record in contacts(surface):
        i = record['level']-1
        r,h = RADII[i],HEIGHTS[i]
        top = h+WALL_H[i]
        skin = 'wall_dark' if i == 0 else 'stone'
        end,length = record['angle'], record['length']
        sign = -1 if end<0 else 1
        n = math.ceil(length/3)
        # Match the full width of the existing terrace at the springing.
        # Taper to a three metre path behind the 4 m curtain as rock takes over.
        def shelf(s):
            width = r-RADII[i+1]
            return r-7-(width-7)*(1-smoothstep(12, min(77,length*.7),s))

        # Carry the footing below the lowest adjacent terrain triangle.
        # A common depth along each run keeps adjacent segments watertight.
        base = min(-4, h-50)
        watches = (23, 73, 118) if i == 0 else (27+i*3, length-37)
        for j in range(n):
            s,t = j*length/n,(j+1)*length/n
            a,c = sign*(ARC+s/r),sign*(ARC+t/r)
            lo,hi = sorted((a,c))
            mid = (a+c)/2
            yaw = math.pi/2-mid
            left,right = (s,t) if sign>0 else (t,s)
            u,v = shelf(left),shelf(right)
            edges = [radial(u,lo,h-.08),radial(v,hi,h-.08)]
            for model in (vis,solid):
                # Full retaining face down to bedrock. The inner face only
                # shows above the service terrace.
                arc_box(model,r-WALL_T,r,lo,hi,base,top,skin,.96,faces='ot')
                arc_box(model,r-WALL_T,r,lo,hi,h-.08,top,'stone',.92,faces='i')
                model.quad(*edges,radial(r-WALL_T,hi,h-.08),radial(r-WALL_T,lo,h-.08),'paving')
                model.quad(edges[1],edges[0],radial(u,lo,base),radial(v,hi,base),'rock',.81)
                arc_box(model,r-4.4,r+.8,lo,hi,top,top+.78,'trim',faces='oitb')
                arc_box(model,r-.34,r+.58,lo,hi,top+.78,top+1.54,skin,.91,faces='oit')
                if j==n-1:
                    model.quad(radial(r-WALL_T,end,base),radial(r,end,base),
                               radial(r,end,top),radial(r-WALL_T,end,top),'stone')
            arc_box(vis,r-.4,r+.63,lo,hi,top+1.54,top+1.7,'trim',faces='oit')
            arc_box(vis,r-.1,r+.34,lo,hi,h-.53,h-.03,'trim' if i else skin,faces='otb')
            if j%2==0:
                vis.box(radial(r+.35,mid,top+2.21),(1.67,1.05,.7),skin,yaw)
            for dy,w,d in ((.62,1.28,.72),(1.12,.84,.48),(1.62,.45,.26)):
                vis.box(radial(r+d/2,mid,top-dy),(w,.5,d),'trim',yaw)
            # A battered stone plinth is cut into the graded ledge. Carry
            # its lower edge below both ends even on a steep cross slope.
            foot = min(surface((r+1)*math.cos(a0),(r+1)*math.sin(a0)) for a0 in (lo,mid,hi))
            if foot < top-6:
                start = max(base,foot-2.8)
                sill = min(top-4,(HEIGHTS[i-1] if i else 0)+3.6+(1.12 if i else .24)*int(s/13))
                if sill > start:
                    arc_box(vis,r-.11,r+.83,lo,hi,start,sill,skin,.79,faces='oet')
                    arc_box(vis,r-.11,r+.92,lo,hi,sill,sill+.28,'trim',.83,faces='oet')
                    arc_box(solid,r-.11,r+.9,lo,hi,start,sill+.28,'stone',faces='oet')
            if any(abs(s-w)<6 for w in watches):
                continue
            if j%4==1:
                floor = min(surface(q*math.cos(mid),q*math.sin(mid)) for q in (r,r+1.55))-4
                if floor<top-4:
                    vis.box(radial(r+.44,mid,(floor+top-2)/2),(1.54,top-2-floor,1.13),skin,yaw,.92)
                    vis.box(radial(r+.5,mid,top-2.1),(1.95,.49,1.55),'trim',yaw)
                    vis.box(radial(r+.58,mid,floor+(top-floor)*.31),(2.07,(top-floor)*.62,1.63),skin,yaw,.84)
                    solid.box(radial(r+.5,mid,(floor+top-2)/2),(1.55,top-2-floor,1.22),'stone',yaw)
            elif j%2 and s<length-15:
                vis.box(radial(r+.045,mid,top-4.3),(.33,1.86,.13),'dark',yaw)
        for k,m in enumerate(watches):
            a = sign*(ARC+m/r)
            if i==0:
                first_wall_tower(vis,solid,r,a,transform)
            else:
                foot = min(surface(q*math.cos(a+off/r),q*math.sin(a+off/r))
                           for q in (r-4,r,r+5) for off in (-5,0,5))-4
                round_tower(vis,solid,r,a,foot,top,i+k)


def footing(radius, angle, elevation):
    """Dress a narrow rock bench along the toe, fading into the natural slope.

    The section below each masonry face starts at the preceding street level.
    Preserve the final climb of the ridge across the curtain and its coping.
    """
    s = radius*(angle-ARC)
    if s <= 0 or s >= 112 or not (144 < radius < 331):
        return elevation
    i = min(range(FULL_RING),key=lambda j:abs(RADII[j]-radius+1))
    r, h = RADII[i], HEIGHTS[i]
    offset = radius-r
    influence = (1-smoothstep(5,13,abs(offset)))*(1-smoothstep(66,109,s))
    if not influence:
        return elevation
    # The ledge ascends gently toward the shoulder. Keep some exposed
    # broken stone at its edges, beyond the dressed footings.
    low = HEIGHTS[i-1]-.45 if i else -1.7
    rise = (11+2*math.cos(r)) if i else 1.8
    bench = low+rise*smoothstep(9,99,s)
    bench += (h-1.6-bench)*smoothstep(3,10,-offset)
    irregular = min(3,max(-3,elevation-bench))*.32*smoothstep(10,55,s)
    return elevation+(bench+irregular-elevation)*influence
