"""Aprons and forecourts below the Citadel. Inferred service buildings.

Keep the walls of the yards clear of the doors under the loggias. All the
work is in the plan of the main building. Z points towards the street and
X runs along it. The outermost threshold stops inside the 105 m kerb.
"""
from dataclasses import dataclass
from math import cos, sin, pi

from circles import HEIGHTS, radial
from citadel import arched_wall


# Bearings follow the plots in masonry.service_courts, in hundredths of a
# radian. Zero floors denotes an open yard. Most arches are left uncovered.
# Keep the south-west corner of the healing ward free.
COURTS = {
    -370:(0,102.34,'gate'), -356:(2,102.95,'gate'), -341:(1,102.34,'wall'),
    -312:(0,103.52,'posts'), -280:(2,103.40,'wall'), -237:(0,102.17,'gate'),
    -222:(1,102.87,'posts'), -149:(2,103.42,'gate'), -133:(3,102.86,'wall'),
    -100:(1,102.98,'wall'), -65:(0,103.38,'posts'),
    78:(0,102.99,'posts'), 92:(1,103.29,'gate'), 208:(2,103.24,'wall'),
}


@dataclass(frozen=True)
class Yard:
    angle: float
    radius: float
    width: float
    depth: float
    style: int
    storeys: int
    head: float
    entry: float
    side: int
    span: float
    kind: str

    @property
    def inner(self):return self.depth*.5+.79

    @property
    def outer(self):return self.head-self.radius

    @property
    def wing(self):
        x=self.side*(self.width*.5-self.span*.5-.123)
        rear=self.depth*.5+2.394
        return x,(rear+self.outer)*.5,self.span,self.outer-rear

    @property
    def location(self):
        u,v,w,d=self.wing
        yaw=pi/2-self.angle
        x,_,z=radial(self.radius+v,self.angle,0)
        return (x+u*cos(yaw),z-u*sin(yaw),w,d,yaw)

    @property
    def passage(self):
        # The jambs are set inside the two returns. On yards with a wide
        # entry, keep a clear line to the door under the arcade.
        border=self.width*.5-.417
        half=.5*(self.span+.24) if self.storeys else 0.
        limit=border-half-1.92
        dx=max(-limit,min(limit,self.entry+self.side*half))
        return dx-self.side*half


def plan():
    from masonry import service_courts
    for i,a,r,w,d,_,k in service_courts():
        key=round(a*100)
        if i!=5 or key not in COURTS:continue
        floors,head,kind=COURTS[key]
        n=max(2,round((w-1.31)/2.63))
        entry=((k*5+1)%n-(n-1)*.5)*(w-1.31)/n
        s=-1 if entry>0 else 1
        span=min(4.36-.25*(k%4),w*.395) if floors else 0.
        yield Yard(a,r,w,d,k,floors,head,entry,s,span,kind)


def annex(b,solid,q,kit):
    """A cart doorway facing the street. The upper lights open on the yard."""
    cx,cz,w,d=q.wing
    x,z=w*.5,d*.5
    h=4.016+(q.storeys-1)*3.649
    pitch=min(2.848,w*(.432+.076*(q.style%3)))
    side=q.side
    hip=q.style%3==1
    roof='roof_warm' if q.style%7==0 else 'roof'
    solid.box((cx,(h+.12)*.5,cz),(w,h+.29,d),'stone')
    # Both slopes are solid up to the coping at the gable.
    frame=type(b)()
    shell=type(b)()
    kit.roof(shell,w-.373,d-.363,h+.149,pitch,hip,roof)
    frame.append(shell)
    solid.append(shell,(cx,0,cz))

    for f in (-1,1):
        front=[(-.918,.918,.135,3.09,'oak')] if f>0 else []
        flank=[]
        if f==-side:
            flank=[(-.42,.42,1.46,3.05,'dark')]
        for i in range(1,q.storeys):
            y=4.001+(i-1)*3.649
            if f>0:
                for u in (-.65,.65):
                    front.append((u-.361,u+.361,y+.699,y+2.642,'dark'))
            if f==-side:
                for j in range(max(1,round(d/2.63))):
                    u=((j+.5)/max(1,round(d/2.63))-.5)*(d-.644)
                    flank.append((u-.442,u+.442,y+.801,y+2.879,'dark'))
        kit.facade(frame,w,h,(0,.012,f*z),0 if f>0 else pi,front,arched=True)
        kit.facade(frame,d,h,(f*x,.012,0),pi/2*f,flank,arched=True)
        for t in (-1,1):
            frame.box((f*(x-.129),h*.5,t*(z-.167)),(.357,h,.43),'trim',shade=.86)
        # The tops of the timber brackets sit under the stone eaves.
        for k in range(4):
            pos=z*(k/2-.75)
            frame.box((f*x,h-.266,pos),(.396,.327,.234),'trim')
            frame.box((f*x,h-.492,pos),(.231,.191,.189),'stone',shade=.82)
        if not hip:
            frame.tube((f*(x+.264),h+.15,z+.274),(0,h+pitch+.154,z+.274),
                       .118,.097,'trim',6)
    for u in (-1,1):
        # Stop the lower string course at the opening.
        frame.box((u*x,.211,0),(.146,.219,d+.14),'trim')
        dx=x-1.014
        frame.box((u*(x-.5*dx),.211,z),(dx,.219,.14),'trim')
    frame.box((0,.211,-z),(w+.139,.219,.14),'trim')
    for y,t,o in ((h-.091,.233,.23),(h+.077,.137,.426)):
        frame.box((0,y,0),(w+o,t,d+o),'trim')
    if q.storeys>1:
        frame.box((0,3.98,0),(w+.272,.235,d+.297),'trim',shade=.93)
    # The plinth ends on either side of the doorway.
    frame.box((0,.099,z+.277),(2.29,.157,.586),'paving')
    for s in (-1,1):
        frame.box((s*1.156,1.246,z+.05),(.296,2.37,.344),'stone')
        frame.box((s*1.156,.396,z+.094),(.391,.513,.451),'trim')
    if not hip and pitch>1.55:
        from masonry import lancet
        lancet(frame,0,h+.346,z+.289,.419,.968)
    # A lead rain head and pipe on the side facing the service court.
    frame.tube((-side*(x+.109),.31,-z+.548),(-side*(x+.109),h-.182,-z+.548),
               .061,.063,'metal',9,.75)
    for t in range(q.storeys):
        y=.66+3.649*t
        frame.box((-side*(x+.112),y,-z+.548),(.177,.129,.185),'metal')
    frame.tube((-side*(x+.109),h-.43,-z+.548),(-side*(x+.109),h-.139,-z+.548),
               .079,.18,'metal',9,.82)
    b.append(frame,(cx,0,cz),shade=1.-.057*(q.style%4))


def surround(b,solid,q,kit):
    from lampwrights import cage
    from masonry import delivery

    lo,hi=q.inner,q.outer
    centre=q.passage
    gate=q.kind=='gate'
    s=q.side
    boundary=q.width*.5-.253
    opening=3.122 if gate else (3.513 if q.kind=='posts' else 3.266)
    end=hi-.34

    def wall(x0,z0,x1,z1,h):
        w=x1-x0
        d=z1-z0
        if min(w,d)<.022:return
        for part in (b,solid):
            part.box(((x0+x1)/2,(h+.013)/2,(z0+z1)/2),(w,h+.138,d),'stone',shade=.86)
            part.box(((x0+x1)/2,h+.097,(z0+z1)/2),(w+.087,.146,d+.087),'trim')

    def post(x,z,h):
        w=.667
        b.box((x,h/2,z),(w,h,w),'stone')
        for y,v,r in ((.197,.292,.786),(h-.219,.158,.743),(h,.156,.858)):
            b.box((x,y,z),(r,v,r),'trim')
        solid.box((x,h*.5+.023,z),(.758,h+.12,.758),'stone')

    # Raised work apron under the yard. Leave a broad, flat stone walk
    # from the gate all the way through the loggia to the original door.
    step=q.depth*.5+.495
    lip=hi+.35
    cut=q.width*.5-.691
    for first,last,start in ((-cut,cut,step),(-q.width*.5+.244,-cut,step+.021),
                             (cut,q.width*.5-.244,step+.021)):
        b.box(((first+last)*.5,.001,(lip+start)*.5),(last-first,.113,lip-start),
              'paving',shade=.812+.054*(q.style%5))
    for sign in (-1,1):
        x=sign*boundary
        z1=hi-.212 if not q.storeys or sign!=s else q.wing[1]-q.wing[3]*.5
        height=.761+.272*((q.style+int(sign))%3)
        wall(x-.201,lo,x+.201,z1,height)
        if gate and z1-lo>4.:
            post(x,(lo+z1)/2,height+.38)
        edge=x if not q.storeys or sign!=s else x-sign*(q.span-.129)
        jamb=centre+sign*(opening*.5+.268)
        wall(min(edge,jamb),end-.172,max(edge,jamb),end+.172,height+.268)
        if not gate:
            post(jamb,end,1.572 if q.kind=='posts' else 1.927)
        if not q.storeys or sign!=s:
            if abs(jamb-edge)>.79:post(x,end,height+.574)
        if gate:
            b.box((jamb,1.19,end),(.516,2.219,.769),'stone')
            for y,t,w in ((.312,.437,.643),(2.359,.217,.652)):
                b.box((jamb,y,end),(w,t,.826),'trim')
    if gate:
        for part in (b,solid):
            arched_wall(part,kit.transform,(centre,.056,end+.31),0,opening+1.032,
                        4.307,.62,opening,2.263,'stone',steps=17,soffit='trim')
        for front in (-1,1):
            z=end+.308*front
            b.arch((centre,2.319,z),opening,0,.217,.296,steps=17)
            b.box((centre,3.99,z),(.32,.532,.36),'trim')
        b.box((centre,4.41,end),(opening+1.258,.196,.971),'trim')
        b.box((centre,4.563,end),(opening+1.35,.132,1.064),'roof')
        for dx in (-1,1):
            b.box((centre+dx*(opening/2+.27),4.731,end),(.583,.377,.709),'trim')
    elif q.kind=='wall':
        # A lamp on the inner pier faces the entrance to the stores.
        x=centre+s*(opening*.5+.268)
        cage(b,x,1.996,end,.178,q.style)
    if not q.storeys:
        # Keep the deliveries against the blind wall opposite the door.
        for i in range(1+q.style%3):
            x=s*(boundary-.764)
            supply=type(b)()
            delivery(supply,x,lo+.921+i*.892,(q.style+i)%3)
            b.append(supply,(0,-.124,0))
            solid.box((x,.54,lo+.921+i*.892),(.754,.99,.733),'wood')


def build(b,solid,kit):
    for q in plan():
        vis=type(b)()
        mesh=type(b)()
        if q.storeys:annex(vis,mesh,q,kit)
        surround(vis,mesh,q,kit)
        base=radial(q.radius,q.angle,HEIGHTS[5])
        b.append(vis,base,pi/2-q.angle)
        solid.append(mesh,base,pi/2-q.angle)


def access(inside):
    """Allow pushcarts to cross the drain without a step, in both rows.
    The bend below the viaduct, the stables and the grass walks have
    their own surfacing. Open the line at Fen Hollen on the western end.
    """
    from math import atan2, remainder, tau
    from masonry import service_courts
    import wards
    kerb=105.141 if inside else 114.859
    entries=[(0.,.478), (pi,.09),(-pi,.09), (1.535,.478),(.66,.068)]
    if inside:
        entries.append((-1.90,.12))
        courts={q.angle:q for q in plan()}
        for i,a,r,w,d,_,k in service_courts():
            if i!=5:continue
            n=max(2,round((w-1.31)/2.63))
            entry=((k*5+1)%n-(n-1)*.5)*(w-1.31)/n
            q=courts.get(a)
            a=remainder(a,tau)
            if q and q.storeys:
                entries.append((a-atan2(q.wing[0],kerb),1.26/kerb))
            entries.append((a-atan2(q.passage if q else entry,kerb),1.626/kerb))
    else:
        entries.append((.91,.281))
        for _,_,(x,y,z),*_ in wards.routes():
            if abs(y-HEIGHTS[5])<.01:
                entries.append((atan2(z,x),1.36/kerb))
    return kerb,sorted(entries)


def edges(inside):
    """Return single courses, subdivided at the laid stones."""
    from math import ceil
    r,entries=access(inside)
    a=-pi
    for middle,half in entries:
        end=middle-half
        if end-a>.391/r:
            count=ceil((end-a)*r/1.59)
            for j in range(count):
                yield r,a+(end-a)*j/count,a+(end-a)*(j+1)/count
        a=max(a,middle+half)


def channels(b):
    """Low limestone kerbs and a covered channel on the road side."""
    h=HEIGHTS[5]
    for inside in (True,False):
        sign=1 if inside else -1
        for k,(r,a,t) in enumerate(edges(inside)):
            yaw=pi/2-(a+t)*.5
            length=(t-a)*r
            def stone(offset,y,w,rise,depth,mat,tone):
                b.box(radial(r+sign*offset,(a+t)/2,h+y),(w,rise,depth),mat,yaw,tone)
            stone(0.,.054,length-.006,.172,.28,'trim',.89+.058*(k%4))
            stone(.326,.021,length+.003,.043,.367,'paving',.66)
            if k%7==3 and length>1.11:
                stone(.326,.053,.719,.024,.347,'dark',.61)
                for i in range(9):
                    angle=(a+t)*.5+(i-4)*.081/r
                    b.box(radial(r+sign*.326,angle,h+.07),(.035,.036,.355),'metal',yaw)
