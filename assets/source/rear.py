"""Westward returns of the lower five curtains, keyed to the rendered rock surface.

The road network stays in the inhabited sector. Beyond its ends the walls
continue on narrower service terraces cut into either side of the hill.
"""
import math
from functools import lru_cache
import random

from circles import ARC, RADII, HEIGHTS, WALL_T, WALL_H, FULL_RING, arc_box, radial, first_wall_tower, round_tower, street_radius
from hill import smoothstep


# Distance along the outer curtain to the end of the paved court. Shorter
# uphill, and different on either side of the shoulder. The last part of
# each return narrows into a patrol walk before meeting bedrock.
COURTS = ((108., 116.), (76., 81.), (84., 74.), (72., 86.), (86., 70.))


def court_end(i, sign):
    return COURTS[i][int(sign>0)]


def watches(i, length):
    return (23,73,118) if i==0 else (27+i*3,length-37)


def frontages(i):
    """Radius at the back and street front, in order across the terrace.

    The first level continues both streets either side of its middle
    island. Higher up, opposite rows face across the same narrow lane.
    """
    inner,r=RADII[i+1],RADII[i]
    if not i:
        return ((inner+3.38,257.17),(279.75,267.51),
                (281.66,292.93),(r-5.46,302.47))
    street=street_radius(i)
    return ((inner+(3.93 if i==4 else 3.46),street-3.51),(r-5.31,street+3.34))


def yards(surface):
    """An open route through each yard, right up to the rising rock.

    Keep arcades off the tower footings. Corners, overhangs and changes
    in bearing are included in the separation between adjacent plots.
    """
    lengths={(p['level']-1, -1 if p['angle']<0 else 1):p['length']
             for p in contacts(surface)}
    rng=random.Random(4571)
    for i in range(FULL_RING):
        limit=RADII[i]
        for sign in (-1,1):
            end=court_end(i,sign)
            for row,(back,front) in enumerate(frontages(i)):
                outward=back<front
                lo=min(back,front)
                start=1.22+rng.random()*1.31
                extent=(end-3.43)*lo/limit
                serial=0
                while extent-start>6.52:
                    w=min(extent-start,rng.uniform(8.3,14.62) if i<=1 else rng.uniform(6.74,10.93))
                    mid=start+w*.5
                    start+=w+rng.uniform(2.02,3.83)
                    angle=sign*(ARC+mid/lo)
                    stop=back
                    if row==0 and i+1<FULL_RING:
                        r=RADII[i+1]
                        if any(abs(r*(abs(angle)-ARC)-s)<w*.5+6.34
                               for s in watches(i+1,lengths[i+1,sign])):
                            stop=r+6.64
                    if abs(front-stop)<3.29:continue
                    depth=abs(front-stop)*rng.uniform(.929,1.)
                    radius=stop+depth*(.5 if outward else -.5)
                    f=rng.choice((3,4,4,5,6,7,8)) if outward else rng.choice((2,3,3,4,5))
                    if outward and serial==1 and depth>7.6:f=rng.choice((7,8,9))
                    if depth<4.38:f=min(f,3)
                    style=rng.randrange(36)
                    # Most oriels face a gabled roof across the lane.
                    if not outward and i>=2:style-=style%3
                    if depth<5.87 and style%5==0:style+=3
                    serial+=1
                    yield i,angle,radius,w,depth,f,style,1 if outward else -1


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
    from defences import battlement
    for record in contacts(surface):
        i = record['level']-1
        r,h = RADII[i],HEIGHTS[i]
        top = h+WALL_H[i]
        skin = 'wall_dark' if i == 0 else 'stone'
        end,length = record['angle'], record['length']
        sign = -1 if end<0 else 1
        n = math.ceil(length/3)
        # Tie the paving into the full width of the terrace at the bend,
        # then narrow it behind the last house. The toe of the upper wall
        # stays exposed above the stone flags.
        def shelf(s):
            close = court_end(i,sign)
            width = r-RADII[i+1]
            return r-7-(width-7)*(1-smoothstep(close,length-5,s))

        # Carry the footing below the lowest adjacent terrain triangle.
        # A common depth along each run keeps adjacent segments watertight.
        base = min(-4, h-50)
        sites = watches(i,length)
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
                arc_box(model,r-WALL_T,r+.8,lo,hi,top,top+.78,'trim',faces='oitb')
                arc_box(model,r-.34,r+.58,lo,hi,top+.78,top+1.54,skin,.91,faces='oit')
                arc_box(model,r-.4,r+.63,lo,hi,top+1.54,top+1.7,'trim',faces='oit')
                if j==n-1:
                    model.quad(radial(r-WALL_T,end,base),radial(r,end,base),
                               radial(r,end,top),radial(r-WALL_T,end,top),'stone')
            arc_box(vis,r-.1,r+.34,lo,hi,h-.53,h-.03,'trim' if i else skin,faces='otb')
            battlement(vis,solid,radial(r+.12,mid,top+1.7),yaw,1.72,skin,
                       loop=j%3==1,high=j%2==0)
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
            if any(abs(s-w)<6 for w in sites):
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
        for k,m in enumerate(sites):
            a = sign*(ARC+m/r)
            if i==0:
                first_wall_tower(vis,solid,r,a,transform)
            else:
                foot = min(surface(q*math.cos(a+off/r),q*math.sin(a+off/r))
                           for q in (r-4,r,r+5) for off in (-5,0,5))-4
                round_tower(vis,solid,r,a,foot,top,i+k)


def footing(radius, angle, elevation, sign):
    """Cut the yard into the slope, keeping rock outside the usable shelf."""
    h = bench_height(radius, angle, elevation)
    for i,limit in enumerate(RADII[:FULL_RING]):
        if RADII[i+1] <= radius <= limit:
            s=limit*(angle-ARC)
            exposed=smoothstep(court_end(i,sign)+1,court_end(i,sign)+18,s)
            cut=min(h,HEIGHTS[i]-1.35)
            return cut+(h-cut)*exposed
    return h


def bench_height(radius, angle, elevation):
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
