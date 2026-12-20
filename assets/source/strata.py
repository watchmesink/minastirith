"""Jointed rock projecting from the east and north faces of Mindolluin.

Each wedge is rooted on an actual triangle of the mountain. Its long edges
follow the local intersection of a dipping bed with that triangle. This
makes the skyline and cast shadows independent of camera and texture LOD.
"""
from random import Random

import numpy as np


def anchors(triangles):
    tri=np.asarray(triangles,dtype=np.float64)
    x,y,z=tri.mean(axis=1).T
    ok=(x<-494)&(x>-2404)&(z>-1730)&(z<1012)&(y>81)&(y<1965)
    tri=tri[ok]
    x,y,z=tri.mean(axis=1).T
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    area=np.linalg.norm(n,axis=1)
    n/=np.maximum(area[:,None],1.e-9)
    # Exclude the high field and the staircase from its southern foot.
    # Position the contact of a plate inside the central part of a triangle.
    ok=(n[:,1]>.018)&(n[:,1]<.819)
    ok&=~((x>-1640)&(x<-796)&(z>258))
    near=np.clip(1.-(abs(x+628)/578)**2-(z/612)**2,0.,1.)
    aeolian=np.cos(.012*x+.023*z+np.sin(.013*y)*1.2)
    band=.029*(y+.21*x+.53*z)+.34*np.sin(x*.028-z*.02)
    joints=np.sin(band*3.42)+np.sin(1.43*band+.217*aeolian)+aeolian
    flow=np.clip(.48+.59*joints,.034,1.32)
    depth=np.clip(.73+.817*(.7-n[:,1]),.41,1.23)
    probability=area*.5*flow*depth*(.000228+.003036*near**1.83)
    seed=np.random.default_rng(109071)
    for k in np.flatnonzero(ok&(seed.uniform(size=len(tri))<probability)):
        v=seed.uniform(.43,1.15,size=3)
        x,y,z=tri[k].T@(v/v.sum())
        yield np.array([x,y,z]),n[k],near[k],band[k]


def normalize(d):
    return d/np.linalg.norm(d)


def seat(p,heel,foot,bearing):
    """Fit the entire buried side to the unweathered triangles.

    A fracture in the tangent plane can leave the mountain on the next
    turn of a couloir. Keep a single scale about the anchor for every
    corner of the solid. This also preserves the dip and the cap winding.
    """
    rim=np.array(foot)
    samples=np.concatenate(([heel],rim,(rim+heel)*.5,(rim+np.roll(rim,1,axis=0))*.5))
    radius=samples-p
    factor=min(1.,49./np.linalg.norm(radius,axis=1).max())
    while factor>.076:
        if all(y+.002<bearing(float(x),float(z)) for x,y,z in p+radius*factor):
            return factor
        factor*=.784
    # Discard slivers on the very lips of the pinnacles, where even
    # the minimum width would emerge on the other side.
    return 0.


def plate(b,p,n,u,v,w,h,depth,rng,shade,offset,bearing):
    """A buried heel, a chamfered lip and an irregular broken plane.
    Follow the same winding round each polygon on both sides of each seam.
    """
    r=rng.uniform
    s=r(-.234,.234)
    rim=[(r(-1.,-.71),r(-.97,-.26)),(r(-.64,-.11),-1.),(r(.31,.99),r(-.98,-.76)),
         (1.,r(-.61,.27)),(r(.228,.982),r(.57,.977)),(r(-.832,-.016),1.),
         (r(-1.,-.84),r(.185,.717))]
    # Break the longest joints at an off-centre notch. Keep equal
    # azimuths in the buried and exposed rings so that even a thin,
    # battered splinter has a closed side facing away from the eye.
    outline=[]
    for j,(x,y) in enumerate(rim):
        u0,v0=rim[(j+1)%len(rim)]
        outline.append((x,y))
        if (u0-x)**2+(v0-y)**2>1.37 and r(0.,1.)>.201:
            along=r(.26,.76)
            gain=r(.804,1.103)
            outline.append(((x*(1.-along)+along*u0)*gain,
                            (y*(1.-along)+along*v0)*gain))
    rim=outline
    lean=r(-.392,.38)
    drift=r(-.19,.17)
    # A cut sometimes runs along the top, sometimes down the exposed
    # edge. The heel is wholly behind the plane of the parent triangle.
    exposed=[r(.31,.686) for _ in rim]
    size=r(.485,.91)
    foot=[]
    head=[]
    cap=[]
    centre=p+offset
    for i,(dx,dy) in enumerate(rim):
        vector=u*w*(dx+lean*dy)+v*h*dy
        foot.append(p+vector*1.097-n*depth*1.207)
        head.append(p+offset*.83+vector+n*(exposed[i]+s*dx)*depth)
        cap.append(centre+vector*(size*r(.899,1.115))+n*depth*(.972+s*dx+drift*dy+r(-.141,.113)))
    heel=p-n*depth*1.207
    scale=seat(p,heel,foot,bearing)
    if not scale:return 0
    def face(points,tint):
        b.face([tuple(p+(q-p)*scale) for q in points],'rock',tint,[(0.,0.)]*len(points))
    centre=p+offset+n*depth*1.042
    for j in range(len(rim)):
        k=(j+1)%len(rim)
        face([foot[j],foot[k],head[k],head[j]],shade*.832)
        face([head[j],head[k],cap[k],cap[j]],shade*r(.87,1.03))
        face([cap[j],cap[k],centre],shade)
        face([foot[k],foot[j],heel],shade*.78)
    return 1


def split_faces(b,triangles,bearing):
    rng=Random(41318)
    total=0
    for p,n,near,band in anchors(triangles):
        u=np.cross([.21+.16*np.cos(band),1.,.53+.257*np.sin(band)],n)
        if np.dot(u,u)<.049:continue
        u=normalize(u)
        v=normalize(np.cross(n,u))
        # In a broken bed several adjacent splinters continue a single
        # structural line but die out before forming a continuous ledge.
        w=(8.17+16.86*rng.random()**1.37)*(1.-near*.431)
        h=w*rng.uniform(1.06,2.72)
        # Tall ribs shed smaller plates along the adjacent joint. On
        # bedding planes the fracture is wider than it is high instead.
        if rng.random()<.537:h*=.234
        d=min(w,h)*rng.uniform(.164,.347)
        base=rng.uniform(.79,1.025)
        drift=rng.uniform(-.346,.184)
        tangent=normalize(v+u*drift)
        across=normalize(u-v*drift)
        for j in range(1+rng.randrange(4)):
            if j==0:
                a,breadth,length,thick,offset=across,w,h,d,p*0.
            else:
                a=normalize(across+tangent*rng.uniform(-.163,.12))
                breadth=w*rng.uniform(.22,.611)
                length=h*rng.uniform(.54,1.243)
                thick=d*rng.uniform(.68,1.15)
                offset=(across*w*(-1)**j*rng.uniform(.469,.935)
                        +tangent*h*rng.uniform(-.53,.5))
            total+=plate(b,p,n,a,normalize(np.cross(n,a)),breadth,length,thick,
                         Random(rng.getrandbits(48)),base*rng.uniform(.91,1.025),offset,bearing)
    return total


def shoulder_faces(b,triangles,bearing):
    """Broken beds on the shoulder and the overhanging western headwall.

    The toes of the lower walls, the summit paving and the descent are
    clear. Near the dressed rock, reject an entire group if even its upper
    lip would protrude through the floors of the Hallows.
    """
    x,y,z=triangles.mean(axis=1).T
    use=(x>-486)&(x<-257)&(abs(z)<146)&(y>43)&(y<301)
    use&=((y<140)&((x<-338)|(abs(z)<67)) | (x<-434)&(y>171))
    site=triangles[use]
    centres=site.mean(axis=1)
    n=np.cross(site[:,1]-site[:,0],site[:,2]-site[:,0])
    area=np.linalg.norm(n,axis=1)
    n/=np.maximum(area[:,None],1.e-9)
    x,y,z=centres.T
    # Keep several beds intact between the more fractured horizons.
    seam=y+.21*x+.53*z+4.*np.sin(x/39.+z/53.)
    stress=np.clip(.54+.5*np.cos(seam*(np.pi*2./21.7))+.22*np.sin(x*.117-z*.033),.08,1.)
    rng=Random(60192)
    total=0
    for k in np.flatnonzero((n[:,1]>.076)&(n[:,1]<.81)):
        if rng.random()>.5*area[k]*stress[k]*.016:continue
        p,normal=centres[k],n[k]
        u=np.cross([.21,1.,.53],normal)
        if u@u<.06:continue
        u=normalize(u)
        v=normalize(np.cross(normal,u))
        w=rng.uniform(3.2,9.4)
        h=w*rng.uniform(.31,.77)
        depth=h*rng.uniform(.43,.88)
        tint=rng.uniform(.79,1.067)
        group=type(b)()
        number=0
        for j in range(1+rng.randrange(3)):
            drift=(v*rng.uniform(-.31,.61)*h+u*w*.84*(-1)**j) if j else p*0.
            number+=plate(group,p,normal,u,v,w,h,depth,rng,tint,drift,bearing)
            w,h,depth=w*.76,h*.65,depth*.69
        if not number:continue
        high=np.max(group.v,axis=0)
        low=np.min(group.v,axis=0)
        if high[0]>-240. or low[1]<=27.:continue
        if high[0]>-427. and high[1]>147.:continue
        if high[0]>-329. and max(abs(low[2]),abs(high[2]))>75.:continue
        b.append(group)
        total+=number
    return total


def build(terrain,bearing):
    points=np.array(terrain.v)
    faces=np.array([f for f in terrain.f if len(f)==3])
    b=type(terrain)()
    triangles=points[faces]
    split_faces(b,triangles,bearing)
    shoulder_faces(b,triangles,bearing)
    return b
