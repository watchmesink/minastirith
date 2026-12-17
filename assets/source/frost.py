"""Frost splitting on the north face above the city.

The slope and protruding slabs meet in three dimensions. Subdivide both
surfaces with the same metric, then bend them with one continuous shear.
The collision export uses the resulting triangles too.
"""
from functools import lru_cache
from math import dist, hypot, sqrt

from landforms import terrain_noise

BROW=(-729.,422.,-217.)
REACH=96.
# The long outcrop under the high brow dips east-southeast towards
# the shoulder. Coordinates in this bed frame are in metres.
SPUR=(-636.,364.,-173.)
LENGTH=.53
DIP=.406
WIDTH=116.
# Broad phase around the union of the ellipsoid and the finer sphere.
COVER=tuple(max(abs(a-b)+REACH,span) for a,b,span in zip(
    BROW,SPUR,(WIDTH/LENGTH,WIDTH,WIDTH*(1.+DIP/LENGTH))))


def course(dx,dy,dz):
    return LENGTH*dx,dy,dz-DIP*dx


def radius(point):
    return hypot(*course(*(c-v for c,v in zip(SPUR,point))))


def weather(point):
    """Displace *along* the outward direction. The two coordinates used
    for the stone pattern span its perpendicular plane, so this doesn't
    crumple a thin ledge onto itself. The displacement reaches zero well
    before the last split edge.
    """
    x,y,z=point
    r=dist(point,BROW)
    flank=radius(point)
    if r>=REACH and flank>=WIDTH:return point
    u=.74*x+.675*z
    v=.828*(-.675*x+.74*z)+.56*y
    q=terrain_noise(u/7.+17.,v/6.)
    joint=terrain_noise(u/1.86+.17*q,v/3.67)
    bed=terrain_noise(u/4.72,v/1.14+.49*joint)
    cleft=max(0.,1.-abs(joint)*3.57)
    fine=clamp((REACH-r)/55.)
    fine*=fine*(3.-2.*fine)
    weight=clamp((WIDTH-flank)/58.)
    weight*=weight*(3.-2.*weight)
    # Fade to the deeper fractures on the long run of the spur. The
    # shear axis is perpendicular to both sampling axes on every slab.
    rib=terrain_noise(u/17.+.2*q,v/11.5)
    k=1.63*q+.53*joint+.427*bed-.58*cleft*cleft
    if fine>0.:
        fracture=terrain_noise(u/.84+joint,v/.53+.48*bed)
        dust=terrain_noise(u/.269+bed,v/.28)
        k+=(.147*fracture+.054*dust)*fine
    k=k*fine+(1.-fine)*weight*(1.39*k+1.51*rib)
    return x+.378*k,y+.828*k,z-.4144*k


def clamp(x):
    return min(1.,max(0.,x))


def grade(a,b):
    """The decision only uses the undirected edge. Both owners must
    insert precisely the same vertices, even at the transition."""
    if a>b:a,b=b,a
    dx,dy,dz=b[0]-a[0],b[1]-a[1],b[2]-a[2]
    x,y,z=BROW[0]-a[0],BROW[1]-a[1],BROW[2]-a[2]
    ll=dx*dx+dy*dy+dz*dz
    u=clamp((dx*x+dy*y+dz*z)/max(1.e-15,ll))
    r=hypot(x-dx*u,y-dy*u,z-dz*u)
    fine=(.227+.0228*r+.000473*r*r) if r<REACH else float('inf')
    # Minimise distance along the whole segment in the transformed
    # metric. A triangle can span a joint with both ends outside it.
    x,y,z=course(SPUR[0]-a[0],SPUR[1]-a[1],SPUR[2]-a[2])
    dx,dy,dz=course(dx,dy,dz)
    f=clamp((dx*x+dy*y+dz*z)/max(1.e-15,dx*dx+dy*dy+dz*dz))
    flank=hypot(x-f*dx,y-f*dy,z-f*dz)
    length=min(fine,1.83+.000636*flank*flank) if flank<WIDTH else fine
    return sqrt(ll)/length


def split(points,measure,deform):
    a,b,c=points
    ab,bc,ca=measure(a,b),measure(b,c),measure(c,a)
    longest=max(ab,bc,ca)
    if longest<=1.:
        yield deform(a),deform(b),deform(c)
        return
    if longest==bc:a,b,c=b,c,a
    elif longest==ca:a,b,c=c,a,b
    middle=tuple((x+y)*.5 for x,y in zip(a,b))
    yield from split((a,middle,c),measure,deform)
    yield from split((middle,b,c),measure,deform)


def refine(source):
    """Copy the untouched faces and refine just this piece of the spur.
    Cut the original polygon diagonals in the same order as mesh.py."""
    out=type(source)()
    deform=lru_cache(maxsize=None)(weather)
    measure=lru_cache(maxsize=200000)(grade)
    x0,y0,z0=SPUR
    for f,material,shade in zip(source.f,source.m,source.colors):
        # Each batch face has its own consecutive vertices. Reject a
        # face only if *all* its vertices lie beyond a common plane.
        if any(all(sign*(source.v[i][axis]-centre)>COVER[axis] for i in f)
               for axis,centre in ((0,x0),(2,z0),(1,y0)) for sign in (-1,1)):
            a,b=f[0],f[-1]+1
            k=len(out.v)
            out.v.extend(source.v[a:b])
            out.uv.extend(source.uv[a:b])
            out.f.append(tuple(range(k,k+len(f))))
            out.m.append(material)
            out.colors.append(shade)
            continue
        corners=[tuple(float(t) for t in source.v[i]) for i in f]
        for i in range(1,len(corners)-1):
            tri=(corners[0],corners[i],corners[i+1])
            for face in split(tri,measure,deform):
                out.face(face,material,shade,((0.,0.),)*3)
    return out
