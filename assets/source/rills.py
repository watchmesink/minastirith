"""Minor watercourses of the Pelennor, The Return of the King V.1.

Tolkien gives the direction of flow from the uplands to Anduin. The three
channels, the routes and the little stone bridges are an interpretation.
X increases downstream. Every station has two banks and one water level.
"""
from functools import lru_cache
import json
import math
from pathlib import Path
from geography import (ease, river_centre, river_scale, north_road, east_road,
                       harbour_road, PORT_GATE)


class Brook:
    def __init__(self, spec):
        self.__dict__.update(spec)
        # Continue into the channel beneath the water of the Great River.
        self.end=next(x for x in range(0,18000,4) if self.distance(x)<144)

    @lru_cache(maxsize=65536)
    def course(self,x):
        i = self.phase
        z=(self.z0+self.slope*x+80*math.sin(x/226+i)+23*math.sin(x/71+1.45*i)
                +6.32*math.sin(x/19+i*2.3)+1.43*math.sin(x/7+i))

        # Round the last bend before crossing the outwall. Without this
        # splice the meander turns back and follows the wall for 100 m.
        if hasattr(self,'outlet'):
            a,b,x0,z0,k=self.outlet
            z+=(z0+(x-x0)*k-z)*ease(a,b,x)
        return z

    def distance(self,x):
        z=self.course(x)
        return (river_centre(z)-x)/river_scale(z)

    def level(self,x):
        t=max(0.,min(1.,(x-self.start)/(self.end-self.start)))
        upland=max(0.,(self.foot-x)/(self.foot-self.start))
        return self.rise*upland**2.19-.47-3.41*t-.83*ease(self.end-872,self.end-20,x)

    def width_at(self,x):
        i=self.phase
        normal=math.hypot(1,(self.course(x+1)-self.course(x-1))*.5)
        size=self.width*(.95+.17*math.sin(x/48.+i)+.105*math.sin(x/13.9-i))
        return (size*normal+.32*math.sin(x/4.7+i))*(.33+.67*ease(self.start,self.start+69,x))

    def margin(self,x,z):
        return abs(z-self.course(x))-self.width_at(x)

    @property
    def steps(self):
        return math.ceil((self.end-self.start)/3.35)

    def station(self,k):
        return self.start+(self.end-self.start)*k/self.steps

    @lru_cache(maxsize=4096)
    def profile(self,k,side):
        x=self.station(k)
        z,y=self.course(x),self.level(x)
        vanish=ease(self.end-119,self.end-24,x)
        rough=math.sin(.38*x+side*1.06)+.65*math.sin(.087*x-side)+.3*math.sin(.74*x)
        r=max(.47,self.width_at(x)+.19*rough)
        margin=(.39+.069*rough)*(1-vanish)
        section=[(r-.28,-.29),(r+.10,.051),(r+.76,.18+.065*rough),
                 (r+1.81,margin),(r+6.34,margin*.82),
                 (r+13.47,-.062),(r+19.52,-1.76 if x<self.foot else -.91)]
        return [(x,y+h-vanish*.52,z+side*w) for w,h in section]

    def bank(self,x,z,h):
        """Intersect the same diagonal of every bank quad as the GLB."""
        t=(x-self.start)*self.steps/(self.end-self.start)
        k=min(math.floor(t),self.steps-1)
        u=t-k
        side=1 if z>self.course(x) else -1
        old,row=self.profile(k,side),self.profile(k+1,side)
        def at(a,c):
            return tuple(a[i]+(c[i]-a[i])*u for i in (1,2))
        for i in range(6):
            p,q,r,s=old[i],old[i+1],row[i+1],row[i]
            a,c,m=at(p,s),at(q,r),at(p,r) if side>0 else at(q,s)
            if side*(z-a[1])<0:break
            if side*(z-c[1])>0:continue
            if side*(z-m[1])<0:c=m
            else:a=m
            if abs(a[1]-c[1])<1e-9:return max(h,a[0])
            return max(h,a[0]+(c[0]-a[0])*(z-a[1])/(c[1]-a[1]))
        return h

    def crossings(self):
        # Find the common stations with each road, including oblique ones.
        tests=[('north',lambda x:x-north_road(self.course(x))),
               ('east',lambda x:self.course(x)-east_road(x)),
               ('port',lambda x:self.course(x)-harbour_road(x))]
        for way,delta in tests:
            low,high=(378,self.end) if way=='east' else (0,1120) if way=='north' else (north_road(820),PORT_GATE[0])
            step=8
            for j in range(math.floor(low),math.ceil(high),step):
                a,b=j,j+step
                if delta(a)*delta(b)>=0:continue
                for _ in range(28):
                    m=(a+b)/2
                    if delta(m)*delta(b)>0:b=m
                    else:a=m
                x=(a+b)*.5
                z=self.course(x)
                yield way,x,z,self.level(x)


CHANNELS=[Brook(p) for p in json.loads(Path(__file__).with_suffix('.json').read_text())]


def near(x,z,pad=0):
    return any(b.start-7<x<b.end+7 and abs(z-b.course(x))<pad+7 for b in CHANNELS)


def with_banks(x,z,height):
    if x < -1080 or x>11100 or z< -2630 or z>4820:return height
    for b in CHANNELS:
        if b.start<=x<=b.end and abs(z-b.z0-b.slope*x)<164 and abs(z-b.course(x))<28:
            return b.bank(x,z,height)
    return height


def grade(x,z,height,bank=False):
    """Cut an alluvial hollow into the 24 m and 145 m terrain meshes.

    Inside it a separate 3 m ribbon restores the banks, waterline and
    gravel lips. Do not lift the submerged bed beneath the main river.
    """
    if x < -1320 or x>11100 or z< -2630 or z>4820:return height
    for b in CHANNELS:
        if x<b.start-220 or x>b.end+330:continue
        if abs(z-b.z0-b.slope*x)>765:continue
        away=abs(z-b.course(x))
        # Reserve the knots on both grids when the channel crosses a seam.
        outer=ease(940,1270,x)
        inner=(1-outer)*74+outer*326
        # An 8 m cell at the spring resolves a much narrower notch than
        # the broad alluvial hollow. Keep both banks clear of the mesh.
        if x< -120:
            refined=ease(-465.,-616.,x)*ease(-2230.,-2070.,z)*(1.-ease(1450.,1670.,z))
            inner-=(25.+24.*refined)*(1.-ease(-435.,-120.,x))
        if bank:inner=162.
        # Let the upper glen flare out above its narrow bed. The slopes
        # are cut by runoff from the shoulder, not squared trench walls.
        outerEdge=inner+max(inner,113.*(1.-ease(-671.,-423.,x)))
        if away>=outerEdge:continue
        contact=ease(b.start-142,b.start-17,x)*(1-ease(b.end+65,b.end+318,x))
        contact*=1-ease(inner,outerEdge,away)
        bed=b.level(max(x,b.start-42))-.34
        if x<b.foot:bed-=.43
        height+=(min(bed,height)-height)*contact
    return height


@lru_cache(maxsize=1)
def bridges():
    result=[]
    for brook in CHANNELS:
        for way,x,z,y in brook.crossings():
            t=z if way=='north' else x
            road={'north':north_road,'port':harbour_road,'east':east_road}[way]
            k=(road(t+.5)-road(t-.5))
            yaw=math.atan2(k,1) if way=='north' else math.atan2(1,k)
            w={'north':5.,'east':7.,'port':4.3}[way]/math.hypot(1,k)
            result.append((way,t,x,y+3.72,z,yaw,max(3.15,w),math.hypot(1,k)))
    return result


def approach(way,t,side,x,z):
    """Rotate each road cross-section into the exact bridge frame.

    Cutting a skew crossing at constant x brings one corner of its
    embankment several metres into the channel under the arch.
    """
    for road,centre,u,_,v,yaw,w,stretch in bridges():
        if road!=way:continue
        along=(t-centre)*stretch
        if abs(along)>=45:continue
        c,s=math.cos(yaw),math.sin(yaw)
        a=u+along*s-side*w*c
        b=v+along*c+side*w*s
        blend=ease(18,45,abs(along))
        return a+(x-a)*blend,b+(z-b)*blend
    return x,z


def deck(way,t,y):
    for road,centre,_,height,_,_,_,stretch in bridges():
        if way!=road:continue
        k=abs(t-centre)*stretch
        if k<73:
            return height+(y-height)*ease(19,73,k)
    return y


def _spandrel(b,depth,t0,t1,h0,h1,top):
    """Two abutments or a portion of the arch with a horizontal cornice."""
    for side in (-1,1):
        x=side*depth
        face=[(x,h0,t0),(x,top,t0),(x,top,t1),(x,h1,t1)]
        b.face(face if side>0 else face[::-1],'stone',.82)
    b.face([(-depth,h0,t0),(depth,h0,t0),(depth,h1,t1),(-depth,h1,t1)],'stone',.65)
    b.face([(-depth,top,t0),(-depth,top,t1),(depth,top,t1),(depth,top,t0)],'stone',.87)


def stone_vault(b,depth,radius,half,top,rise):
    """A segmental opening runs along X, the causeway or wall along Z.

    The arch soffit is open and the bed is continuous. Each wedge has its
    own splay and projects a little beyond the spandrel on both faces.
    """
    spring=.13
    _spandrel(b,depth,-half,-radius,-2.2,-2.2,top)
    _spandrel(b,depth,radius,half,-2.2,-2.2,top)
    for side in (-1,1):
        for z,bottom,high,direction in ((side*radius,-2.2,spring,-side),(side*half,-2.2,top,side)):
            face=[(-depth,bottom,z),(depth,bottom,z),(depth,high,z),(-depth,high,z)]
            b.face(face if direction>0 else face[::-1],'stone',.7)
    count=2*math.ceil(radius*1.54)+1
    def curve(a,dr=0):
        return ((radius+dr)*math.sin(a),spring+(rise+dr)*math.cos(a))
    def edge(i):return math.pi*(i/count-.5)
    for j in range(count):
        t0,h0=curve(edge(j))
        t1,h1=curve(edge(j+1))
        _spandrel(b,depth,t0,t1,h0,h1,top)
        a,c=edge(j+.025),edge(j+.975)
        key=j==count//2
        w=.64 if key else .48
        poly=[curve(a,-.038),curve(a,w),curve(c,w),curve(c,-.038)]
        for side in (-1,1):
            v=[(side*(depth+(.246 if key else .157)),y,z) for z,y in poly]
            b.face(v if side>0 else v[::-1],'trim',.72+.19*math.sin(13*j+4)**2)
            for k,(z,y) in enumerate(poly):
                p,q=poly[k-1]
                face=[(side*(depth-.078),y,z),v[k],v[k-1],(side*(depth-.078),q,p)]
                b.face(face if side>0 else face[::-1],'trim',.71)


def opening(x,z,yaw,depth,brook):
    """Minimum symmetric span, including the two long diagonal crossings."""
    c,s=math.cos(yaw),math.sin(yaw)
    width=0.
    for i in range(-128,129):
        t=i*.1
        for u in (-depth,-depth*.5,0,depth*.5,depth):
            if brook.margin(x+u*c+t*s,z-u*s+t*c)<.07:
                width=max(width,abs(t))
    return max(4.9,width+.95)


def conduit(b,x,z,xx,zz):
    """Pass the rill through a single bay of the Rammas, keeping its crest.

    Return the excluded interval measured along the parent wall length.
    """
    for brook in CHANNELS:
        if x<brook.start or x>brook.end or abs(z-brook.course(x))>126:continue
        if (z-brook.course(x))*(zz-brook.course(xx))>=0:continue
        length=math.hypot(xx-x,zz-z)
        yaw=math.atan2(xx-x,zz-z)
        a,c=0.,1.
        for _ in range(27):
            m=(a+c)*.5
            u,v=x+(xx-x)*m,z+(zz-z)*m
            if (v-brook.course(u))*(zz-brook.course(xx))>0:c=m
            else:a=m
        pos=length*m
        radius=opening(u,v,yaw,1.27,brook)
        half=radius+1.33
        assert min(pos,length-pos)>half, 'The conduit extends beyond the wall segment'
        vault=type(b)()
        height=5.66
        stone_vault(vault,1.1,radius,half,height,3.23)
        for s in (-1,1):
            vault.box((0,2.19,s*(radius+.64)),(2.81,7.,.76),'stone',shade=.8)
            vault.box((0,5.76,s*(radius+.64)),(2.92,.23,.95),'trim')
        vault.box((0,height,0),(2.51,.31,2*half+.03),'trim',shade=.93)
        b.append(vault,(u,brook.level(u),v),yaw)
        return pos-half,pos+half
    return None


def parapets(b):
    for way,t,x,y,z,yaw,w,k in bridges():
        water=next(brook for brook in CHANNELS if abs(brook.course(x)-z)<.05)
        body=type(b)()
        radius=opening(x,z,yaw,w+.85,water)
        half=max(13.7,radius+1.77)
        top=3.72
        stone_vault(body,w+.7,radius,half,top,2.67)
        body.box((0,top+.056,0),(w*2+1.45,.149,2*half+.03),'paving')
        for side in (-1,1):
            h=side*(w+.37)
            body.box((h,top+.59,0),(.55,.94,2*half),'stone')
            body.box((h,top+1.125,0),(.697,.19,2*half+.075),'trim')
            body.box((h,top-.118,0),(.886,.233,2*half+.052),'trim',shade=.77)
            for at in (-half+.54,-radius-.36,0.,radius+.36,half-.54):
                body.box((h,top+.717,at),(.835,1.47,.78),'stone')
                body.box((h,top+1.48,at),(.982,.15,.94),'trim')
            for s in (-1,1):
                foot=s*(radius+.91)
                body.box((h,top*.41,foot),(1.391,top+1.19,1.05),'stone',shade=.79)
                body.box((h,top-.54,foot),(1.55,.27,1.21),'trim',shade=.77)
                body.box((h,.24,foot),(1.64,.33,1.22),'trim',shade=.68)
        b.append(body,(x,y-top,z),yaw)


def build(b):
    """Strips follow one another along +X. Wet stone below the banks,
    earth and meadow above them and a narrow channel open to Anduin.
    """
    for brook in CHANNELS:
        previous=None
        for k in range(brook.steps+1):
            x=brook.station(k)
            y=brook.level(x)
            row=[brook.profile(k,side) for side in (-1,1)]
            water=[(x,y,points[1][2]+side*.19) for side,points in zip((-1,1),row)]
            if previous:
                old,lake=previous
                b.face([lake[0],lake[1],water[1],water[0]],'rill')
                for j in (0,1):
                    for seg,tone in enumerate((.61,.75,.94,.91,.87,.89)):
                        face=[old[j][seg],old[j][seg+1],row[j][seg+1],row[j][seg]]
                        shade=(.81,.454,.38,1.) if seg<2 else (tone*.86,tone,tone*.88,1.)
                        b.face(face if j else face[::-1],'terrain',shade)
            previous=(row,water)
