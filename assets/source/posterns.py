"""Small passages at the heads of the five paired stairs and onto the prow.

Their existence, siting and decoration are a reconstruction. Each
intrados is part of the wall itself, on the same curve as the street.
The major alternating gates are separate structures in inner_gates.py.
"""
from math import asin, cos, pi, sin, sqrt, tau

import circles as c

HALF, SPRING = 1.30, 2.295
DIVISIONS = 18


def offset(level, half_width=HALF):
    return asin(half_width/(c.RADII[level]-c.WALL_T))


def masonry(b, i, start, end, *, angle=None, half_width=HALF, spring=SPRING):
    """The curtain and soffit use the same opening in both meshes.

    A common angular span gives the passage a slight outward flare.
    The clear width is measured at the inner face of the wall.
    """
    r, h = c.RADII[i], c.HEIGHTS[i]
    inner = r-c.WALL_T
    mid = c.postern_angle(i) if angle is None else angle
    half = offset(i,half_width)
    top = h+c.WALL_H[i]
    for a,z in ((start,min(end,mid-half)), (max(start,mid+half),end)):
        if a<z:
            c.arc_box(b,inner,r,a,z,h-.1,top,'stone',faces='oit')
    a,z = max(start,mid-half),min(end,mid+half)
    marks = [mid+asin(half_width*sin(pi*(j/DIVISIONS-.5))/inner) for j in range(1,DIVISIONS)]
    edges = [a]+[t for t in marks if a<t<z]+[z]
    def height(t):
        return h+spring+sqrt(max(0.,half_width**2-(inner*sin(t-mid))**2))
    def face(radius, u, v):
        repeat = round(tau*radius/4)
        vertices = [(u,height(u)),(u,top),(v,top),(v,height(v))]
        b.face([c.radial(radius,t,y) for t,y in vertices],'stone',1.,
               [(t*repeat/tau,y/4) for t,y in vertices])
    for u,v in zip(edges,edges[1:]):
        face(r,u,v)
        face(inner,v,u)
        c.arc_box(b,inner,r,u,v,h,top,'stone',faces='t')
        # Looking up from inside the barrel.
        b.quad(c.radial(inner,u,height(u)),c.radial(r,u,height(u)),
               c.radial(r,v,height(v)),c.radial(inner,v,height(v)),'trim',.89)
    for sign in (-1,1):
        angle = mid+sign*half
        if start<=angle<end:
            row=[c.radial(inner,angle,h-.1),c.radial(r,angle,h-.1),
                 c.radial(r,angle,h+spring),c.radial(inner,angle,h+spring)]
            b.face(row if sign<0 else row[::-1],'trim',.92)


def arch_stones(b,at,radius,spring,z,s,level):
    """Seventeen tapered voussoirs, with a longer key at the crown."""
    def point(a, width, depth):
        return at(cos(a)*width,spring+sin(a)*width,z+s*depth)
    for j in range(17):
        a,d = pi*j/17,pi*(j+1)/17
        key = j==8
        rim = radius+(.492 if key else .362)
        depth = (.344 if key else .235) + .008*(j%3)
        quad = [(a,radius),(a,rim),(d,rim),(d,radius)]
        rear=[point(t,u,-.091) for t,u in quad]
        front=[point(t,u,depth) for t,u in quad]
        b.face(front if s==1 else front[::-1],'trim',.867+.032*((j*7+level)%6))
        for k in range(4):
            face=[rear[k-1],rear[k],front[k],front[k-1]]
            b.face(face if s==1 else face[::-1],'trim',.929)


def portal(b,solid,level,transform):
    """Dressed facing on both fronts, level with the stair landing."""
    r, h = c.RADII[level], c.HEIGHTS[level]
    angle = c.postern_angle(level)
    centre = c.radial(r,angle,h)
    yaw = pi/2-angle
    def at(x,y,z):
        return transform((x,y,z),centre,yaw)
    # The walking surface slopes to meet the paving 80 mm below the
    # landing. Both lap the sill so the interior has no floating lip.
    for batch in (b,solid):
        batch.quad(at(-1.37,.003,.172),at(1.37,.003,.172),
                   at(1.37,-.081,-4.33),at(-1.37,-.081,-4.33),'paving')
    for s in (-1,1):
        z = 0 if s==1 else -c.WALL_T
        radius = (r+z)*sin(offset(level))
        arch_stones(b,at,radius,SPRING,z,s,level)
        for side in (-1,1):
            x = side*(radius+.186)
            # Five stone courses with a broad base and projecting impost.
            for j in range(5):
                step=SPRING/5
                dx=.106 if j==0 else .03*(j%2)
                b.box(at(x+side*dx*.5,(j+.5)*step,z+s*.082),
                      (.374+dx,step,.345+dx),'stone',yaw,.91+.034*((j+level)%4))
            b.box(at(x,SPRING-.089,z+s*.112),(.594,.185,.446),'trim',yaw)
            b.box(at(x+side*.193,SPRING*.5,z+s*.212),(.116,SPRING,.227),'trim',yaw)
        # Only the solid doorway trim occupies the passage. Keep the
        # walking and head clearances identical to the dressed reveals.
        for batch in (b,solid):
            for side in (-1,1):
                batch.box(at(side*(radius+.145),1.081,z+s*.117),
                          (.298,2.185,.238),'trim',yaw,.969)
        solid.arch(at(0,0,z+s*.081),radius*2,SPRING,.365,.346,yaw,'trim',18)



def rail(vis, solid, rim, side, a, end, low, high, first=False):
    """Coping along the open edge, including the horizontal landings.

    A flight to the next circle is exposed on its outer edge. A stair
    to the walk of this circle has its exposed edge towards the city.
    """
    def point(t,y,dx,dy):
        return c.radial(rim+side*dx,t,y+dy)
    def span(batch,p,q,mat):
        dx,dy=q[0]-p[0],q[1]-p[1]
        towards=(side*dy*cos(a),-dx,side*dy*sin(a))
        c.oriented(batch,[point(a,low,*p),point(a,low,*q),
                          point(end,high,*q),point(end,high,*p)],mat,towards)
    outer=0.178 if side==1 else .131
    foot=-.523 if side==1 else -.253
    sections=[(0,foot),(outer,foot),(outer,.933),
              (outer+.063,.933),(outer+.063,1.1),(-.39,1.1),(-.39,.933),
              (-.325,.933),(-.325,-.026)]
    for j,(p,q) in enumerate(zip(sections,sections[1:])):
        span(vis,p,q,'stone' if j in (1,7) else 'trim')
    for p,q in [((0,foot),(outer,foot)),((outer,foot),(outer,1.1)),
                ((outer,1.1),(-.39,1.1)),((-.39,1.1),(-.39,-.026))]:
        span(solid,p,q,'stone')
    if first or abs(high-low)<.0001:
        # A dressed end post hides the open return of the coping.
        for batch in (vis,solid):
            centre=rim-side*.082
            batch.box(c.radial(centre,a,low+.587),(.496,1.23,.663),'stone',pi/2-a)
            batch.box(c.radial(centre,a,low+1.231),(.581,.147,.708),'trim',pi/2-a)


TURN = 1.172


def return_landing(vis, solid, level, r0, r1, stop, direction):
    """Right-angle turn at the end of the shorter stairs to the wall walk."""
    base=c.HEIGHTS[level]-.2
    y=c.HEIGHTS[level]+c.WALL_H[level]+c.WALL_WALK
    end=stop+direction*TURN/((r0+r1)*.5)
    a,z=sorted((stop,end))
    for batch in (vis,solid):
        c.arc_box(batch,r0,r1,a,z,base,y,'stone',faces='i')
        c.arc_box(batch,r0,r1,a,z,base,y,'paving',faces='t')
        # End face turns back into the outer wall, leaving the side open.
        toward=(-sin(end)*direction,0,cos(end)*direction)
        c.oriented(batch,[c.radial(r0,end,base),c.radial(r1,end,base),
                          c.radial(r1,end,y),c.radial(r0,end,y)],'stone',toward)
        r=(r0+r1)*.5
        batch.box(c.radial(r,end,y+.496),(.256,1.034,r1-r0+.063),'stone',pi/2-end)
        batch.box(c.radial(r,end,y+1.041),(.323,.164,r1-r0+.217),'trim',pi/2-end)
    # The rail ends on the return. Put the end post there, leaving the
    # whole inner corner clear to step from the stair to the wall walk.
    rail(vis,solid,r0,-1,end,stop,y,y)



def schedule(level):
    """Expose the actual runs, heights and landings for the route check."""
    centre,half=c.stair_angles(level)
    wall=c.RADII[level]-c.WALL_T+.147-c.WALK_STAIR_HALF
    walk=c.WALL_H[level]+c.WALL_WALK
    rise=c.HEIGHTS[level+1]-c.HEIGHTS[level]
    return dict(level=level+1,centre=centre,posternLevel=level+2,
                startOffset=half,radius=c.stair_radius(level),halfLanding=c.TOP_RUN/2,
                width=2*HALF,spring=SPRING,steps=round(rise/c.STAIR_RISE),
                landings=c.STAIR_LANDINGS,landingRun=c.LANDING_RUN,
                walkRadius=wall,walkHeight=round(c.HEIGHTS[level]+walk,3),
                walkSteps=round(walk/c.STAIR_RISE),walkTurn=TURN,
                walkRun=c.walk_stair_run(level),walkStart=c.WALK_STAIR_ANGLE)
