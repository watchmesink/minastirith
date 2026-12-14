"""The hill inside the walls, in metres.

Each circle is cut into the hill (RotK V.1). The exposed faces of the
rock, the formations in it and the height of the dressed stone footings
are an interpretation. The upper gallery starts 3 m beyond its core.
Elsewhere backs of houses can be as close as 20 cm to the next terrace,
so those cuts must stay inside the original envelope.
"""
from math import pi, sin, cos
from functools import lru_cache
from landforms import terrain_noise as noise


def ease(a,b,x):
    u=max(0.,min(1.,(x-a)/(b-a)))
    return u*u*(3-2*u)


def seam(level,r,a):
    """The natural outcrop dies down into a dressed plinth at intervals.
    Work in world coordinates so that the western closure is continuous.
    """
    x,z=r*cos(a),r*sin(a)
    macro=noise(x*.028+1.193,z*.028-7.811)
    flake=noise(x*.077+26.,z*.077)
    seam=noise(x*.29,z*.29+18.)
    joint=sin((x*.61+z*.474)*.764+macro*3.)
    extent=abs(a)
    if level==6:
        value=20.58+5.67*macro+5.02*flake+2.94*seam+1.534*joint
        # The great pier covers the junction to the east. Keep a broad
        # pale contact above the green of the Houses of Healing.
        value+=3.79*ease(2.13,2.96,extent)
        court=ease(1.118,1.279,a)*ease(2.075,1.954,a)
        return min(26.21,max(0.,value))*ease(.33,.55,extent)*(1.-court)
    value=9.4+11.7*macro+6.4*flake+2.06*seam+.79*joint
    return min(21.8,max(0.,value))


def fracture(x,z,y):
    """Tilted splits, short horizontal beds and fractured edges.
    Flutes shear slightly on the way up. The cut never doubles back.
    """
    u=x+z*.46+.099*y
    v=z-x*.16-.061*y
    strike=noise(u*.22-2.,v*.22)
    notch=abs(noise(.554*u,.592*v+.088*y)-.03)
    stratum=noise(.119*x+.042*z,y*.235+.079*z)
    crack=abs(noise(.262*u-.223*v,y*.14+x*.026))
    fragment=noise(.913*x+z*.47,v*.91+y*.83)
    relief=.532+.196*strike+.115*stratum+.111*fragment+.119*notch
    relief-=.317*ease(.18,0.,crack)+.188*ease(.15,0.,notch)
    return min(1.,max(.0,relief))


@lru_cache(maxsize=12)
def course(level,r,a0,a1,segments):
    """Return the vertical profiles. The top points follow the exact
    original chords, so there is no narrow ledge or split under the flags.
    """
    from circles import HEIGHTS,wall_zone
    base=HEIGHTS[level-1]-.3
    high=HEIGHTS[level]-.08
    upper=level==6
    divisions=5 if upper else 4
    rows=28 if upper else 15
    profiles=[]
    for j in range(segments*divisions+1):
        k=min(j//divisions,segments-1)
        a=a0+(a1-a0)*k/segments
        c=a0+(a1-a0)*(k+1)/segments
        t=j/divisions-k
        angle=a*(1-t)+c*t
        x=r*(cos(a)*(1-t)+cos(c)*t)
        z=r*(sin(a)*(1-t)+sin(c)*t)
        nx,nz=cos(angle),sin(angle)
        rise=seam(level,r,angle)
        if not upper:
            # Keep the full thickness of the retaining wall in the gate
            # approaches and where a stair, tower or ramp bears on it.
            for distance in (0.,1.76,3.4,5.03,6.67,8.31):
                if wall_zone(level,angle+distance/r) or wall_zone(level,angle-distance/r):
                    rise*=ease(1.76,9.,distance)
                    break
            rise*=ease(.087,0.,max(0.,abs(angle)-2.176))
            # Square and round piers sit on undisturbed courses.
            gap=abs((angle*r)%13.4-6.7)
            pier=1.88 if int(angle*r//13.4)%3==0 else 1.028
            rise*=ease(pier,pier+3.37,gap)
        # The colour transition follows the height of the cut, including
        # the returns to continuous masonry. Keep a non-degenerate edge
        # for the last triangles before it runs out at street level.
        if rise <= .12:
            profiles.append(([(x,base,z), (x,base+.12,z), (x,high,z)],rise))
            continue
        h=rise
        column=[]
        for i in range(rows+1):
            v=i/rows
            y=base+v*h
            value=fracture(x,z,y)
            noise_y=(value-.5)*min(.86,h*.023)*sin(pi*v)
            y+=noise_y
            if upper:
                # The buildings of the sixth circle start at 85.37 m,
                # the gallery piers at 82.71. Preserve the full bearing.
                offset=(.12+1.462*value+.158*(1.-v))*ease(1.,.934,v)
            else:
                offset=(-.096-.932*value)*ease(1.,.766,v)*ease(0.,.191,v)
            offset*=ease(.12,3.,rise)
            column.append((x+nx*offset,y,z+nz*offset))
        column.append((x,high,z))
        profiles.append((column,rise))
    return profiles


def facing(b,solid,level,r,a0=-pi,a1=pi,segments=176):
    """One two-material surface, shared by the renderer and collision BVH."""
    sections=course(level,r,a0,a1,segments)
    for (left,a),(right,c) in zip(sections,sections[1:]):
        material = 'rock' if max(a,c)>.29 else 'stone'
        def emit(face, mat):
            b.face(face,mat,.91 if mat=='stone' else 1.)
            solid.face(face,mat)
        # An uninterrupted course has only three vertices. Close
        # the transition with a fan so even the shortest edges match
        # exactly on both sides of a change in tessellation.
        if len(left)==len(right):
            for p,q,s,t in zip(left,left[1:-1],right,right[1:-1]):
                emit([p,q,t,s],material)
        elif len(left)==3:
            for p,q in zip(right,right[1:-1]):
                emit([left[0],q,p],material)
            emit([left[0],left[1],right[-2]],material)
        else:
            for p,q in zip(left,left[1:-1]):
                emit([p,q,right[0]],material)
            emit([left[-2],right[-2],right[0]],material)
        emit([left[-2],left[-1],right[-1],right[-2]],'stone')
