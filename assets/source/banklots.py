"""An inferred street survey for the ruined town on both banks of Anduin.

The quay and the approach to the crossing are primary alignments. Side
streets follow short runs of frontage between junctions. Plots are laid
out in the local frame of each run, then tested against the existing
masonry, roads and quays in the coordinates of the world. Nothing here
specifies the site or the shape of the lost Dome of Stars.
"""
from dataclasses import dataclass
from functools import lru_cache
import math
import random

from geography import OSGILIATH, east_road


@dataclass(frozen=True)
class Plot:
    x: float
    z: float
    depth: float
    frontage: float
    height: float
    yaw: float
    kind: str

    def axis(self):
        return math.cos(self.yaw), -math.sin(self.yaw)

    def half(self, u, v):
        """Half the projected footprint on the given axis, in metres."""
        a,b=self.axis()
        return .5*(self.depth*abs(u*a+v*b)+self.frontage*abs(v*a-u*b))

    def envelope(self):
        return self.x,self.z,2*self.half(1,0),2*self.half(0,1),self.height

    def gap(self,other):
        """Separation on the best of the four face normals."""
        dx,dz=self.x-other.x,self.z-other.z
        return max(abs(u*dx+v*dz)-self.half(u,v)-other.half(u,v)
                   for a,b in (self.axis(),other.axis()) for u,v in ((a,b),(-b,a)))

    def distance(self,x,z):
        a,b=self.axis()
        dx,dz=x-self.x,z-self.z
        return math.hypot(max(0,abs(a*dx+b*dz)-self.depth/2),
                          max(0,abs(a*dz-b*dx)-self.frontage/2))


# Individual enclosed halls surviving at the heads of different streets.
# Positions are relative to the river axis and the crossing. The shell
# consists of surviving apses, walls, arcades and fallen column drums.
HALLS=(
    (-350,-146,59,32,31,-.27),(-484,126,42,27,19,.61),
    (-502,-273,53,31,24,.34),(-337,285,38,27,17,1.37),
    (379,-191,48,29,25,.07),(440,87,63,38,34,.31),
    (521,-94,32,24,16,.47),(296,265,50,27,16,1.50),
    (458,318,51,31,22,-.64),
)


@lru_cache(maxsize=1)
def parcels():
    cx,cz=OSGILIATH
    sites=[]
    def place(p):
        x,z,width,length,_=p.envelope()
        # The quay ends at 235.10. On the first 350 m keep space for
        # the colonnade, then follow the actual turn in the raised road.
        bank=abs(x-cx)-width/2
        if bank<240 or abs(z-cz)+length/2>472:return False
        if bank<353 and abs(z-cz)-length/2<27:return False
        # east_road is monotone across both banks.
        if min(abs(z-east_road(x+t*width/2)) for t in (-1,1))<length/2+12:return False
        if abs(z-east_road(x))<length/2+12:return False
        if math.hypot(abs(x-cx)-280,(z-cz)*.88)>441:return False
        for other in sites:
            if abs(x-other.x)<66 and abs(z-other.z)<66 and p.gap(other)<1.86:return False
        sites.append(p)
        return True
    for x,z,w,d,h,yaw in HALLS:
        if not place(Plot(cx+x,cz+z,w,d,h,yaw+(math.pi if x<0 else 0),'hall')):
            raise ValueError(f'Obstructed hall at {x}, {z}')

    for bank in (-1,1):
        for side in (-1,1):
            rng=random.Random(9217+bank*237+side*155)
            def point(u,v):
                x=cx+bank*u
                return x,east_road(x)+side*v

            def row(start,end,kind,sign=1,remove=.065):
                """Line of thresholds. Local -X always faces the lane."""
                x,z=point(*start)
                xe,ze=point(*end)
                run=math.hypot(xe-x,ze-z)
                ux,uz=(xe-x)/run,(ze-z)/run
                nx,nz=uz*sign,-ux*sign
                yaw=math.atan2(-nz,nx)
                pos=rng.uniform(.4,4.7)
                while pos<run-14:
                    d=min(run-pos,rng.uniform(14,29) if kind!='wharf' else rng.uniform(19,38))
                    w=rng.uniform(14,25) if kind!='wharf' else rng.uniform(26,35)
                    s=pos+d*.5
                    pos+=d+rng.uniform(1.95,3.8)
                    if rng.random()<.14:pos+=rng.uniform(4.5,9.3)
                    if rng.random()<remove:continue
                    y=rng.uniform(6.7,16.9)
                    if kind=='wharf':y+=5.4
                    if rng.random()<.092:y+=rng.uniform(6,15)
                    if rng.random()<remove+.11:y*=rng.uniform(.19,.51)
                    setback=rng.uniform(.4,2.1)
                    # A blocked corner can take a shallower house. Keep
                    # the front edge aligned with its two neighbours.
                    for width in (w,w*.75):
                        k=width/2+setback
                        plot=Plot(x+nx*k+ux*s,z+nz*k+uz*s,width,d,y,yaw,kind)
                        if place(plot):break

            row((241,28),(241,435+rng.uniform(-37,28)),'wharf',bank*side)
            row((282,28),(354,28),'road',-bank*side,0)
            for u,v in ((354,422),(426,528),(532,617),(619,702)):
                row((u,18),(v,18),'road',-bank*side,.06)

            # The old inland ways branch at different points along the
            # waterfronts. Draw both sides of each broken street before
            # assigning the irregular residual plots.
            a,b=rng.uniform(.12,.29),rng.uniform(.17,.43)
            for i,v in enumerate((65,133,203,274,341,413)):
                degree=(v-51)/374
                bend=rng.uniform(-21,22)
                start=282+rng.uniform(0,9)
                elbow=384+rng.uniform(-22,26)+37*degree
                end=686-198*degree**1.7+rng.uniform(-22,22)
                shift=v+rng.uniform(-7,7)
                junction=(elbow,shift+bend+degree*7)
                tail=(end,v+degree*35+bend*1.35+(a-b)*226)
                for first,last in [((start,shift),junction),(junction,tail)]:
                    for sign in (-1,1):
                        clear=rng.uniform(2.9,5.4)*sign
                        row((first[0],first[1]+clear),(last[0],last[1]+clear),'house',
                            -sign*bank*side,.058+i*.026)

            # Short returns off secondary ways and the backs of deeper
            # courts. Repair no gaps after this pass. Most of the far
            # perimeter has collapsed entirely.
            for j in range(260):
                u,v=rng.uniform(291,679),rng.uniform(41,426)
                x,z=point(u,v)
                turn=rng.choice((0.,math.pi/2))+.28*math.sin(v*.022)+.14*side
                if bank<0:turn+=math.pi
                h=rng.uniform(2.1,13.07)
                place(Plot(x,z,rng.uniform(12.4,24),rng.uniform(12.8,24),h,turn,'court'))
    return tuple(sites)


@lru_cache(maxsize=1)
def town_plan():
    """Axis-aligned outer bounds for regional road and river checks."""
    return tuple(p.envelope() for p in parcels())


def volunteers():
    """Succession in the unbuilt gaps after centuries of abandonment.

    Root spacing, the actual soil height and larger obstacles outside the
    two quarters are checked by the regional planter. An older tree needs
    space for its crown on every side of a ruin, a sapling needs less.
    """
    rng=random.Random(34793)
    cx,cz=OSGILIATH
    nearby={}
    for p in parcels():
        i,j=int(p.x//64),int(p.z//64)
        for u in range(i-1,i+2):
            for v in range(j-1,j+2):nearby.setdefault((u,v),[]).append(p)
    for bank in (-1,1):
        for _ in range(99):
            u,v=rng.uniform(268,681),rng.uniform(-447,469)
            for k in range(rng.randrange(7,27)):
                x=cx+bank*(u+rng.gauss(0,21))
                z=cz+v+rng.gauss(0,14)
                if abs(x-cx)<245 or abs(z-cz)>485:continue
                if math.hypot(abs(x-cx)-244,z-cz) > 485:continue
                if abs(z-east_road(x))<31:continue
                size=rng.triangular(.43,1.31,.66)
                if any(p.distance(x,z)<1.1+size*5.2
                       for p in nearby.get((int(x//64),int(z//64)),())):continue
                yield x,z,'broad',size
