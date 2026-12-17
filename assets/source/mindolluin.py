"""The mountain above the fifth level. See The Return of the King V.1, VI.5.

A view down from a field below the snows constrains the near ridge. The
shape of the ledge and this route up from the south are interpretations.
"""
import json
import math
from functools import lru_cache
from pathlib import Path
import random
from landforms import terrain_noise
from geography import ease

HALLOW=(-1370.,1034.,498.)
AREA={'url':'assets/landscape-ascent.glb','centre':[-1150,520,1022],
      'halfSize':[270,530,553],'enter':327,'leave':496}


def outcrops(x,z,h):
    """Broken, dipping beds in the east wall and the northern cirque.

    Sample after cutting the summit and shoulder and before building the
    Hill of Guard. A joint can cross two layers, but the fractured part
    of a band dies out laterally. The steep risers cast real shadows.
    Coordinates are metres, with east and south positive.
    """
    if x<-2490 or x> -311 or z<-2100 or z>725 or h<27:return h
    front=min(x+2490,-311-x,z+2100,max(441-z,min(725-z,x+1107)))
    if front<=0:return h
    axial=ease(17.,114.,abs(z+.095*max(0.,-430.-x)))
    weight=ease(27.,132.,h)*ease(0,125,front)*axial
    if weight<=0:return h
    # Low cliffs are cut into thinner layers than the upper face.
    upper=ease(208.,614.,h)
    course=terrain_noise(x/198+6.5,z/137-.7)
    band=h+.21*x+.53*z+course*31.+8.4*terrain_noise(z/87-4,x/61)
    line=z+.167*h-.29*x+22*terrain_noise(x/123,z/118+18)
    q=band/75.3
    p=q-math.floor(q)
    joint=terrain_noise(line/82.6+9.,band/146.)
    slot=ease(.03,.31,abs(joint))
    # Let a seam break off in the next cirque. A uniform stepped
    # profile would produce a row of terraces at every elevation.
    shelf=ease(-.1,.8,terrain_noise(x/148+4,(z+.34*x)/198-2))
    step=(ease(.35,.69,p)-p)*38.*(.26+.74*slot)*shelf
    # Long cleavages along the strike. A second, oblique set intersects
    # them and cuts a slant of fresh rock through the more weathered bed.
    gap=1.-min(1.,abs(terrain_noise((line-.14*h)/53.,band/166.5+4))*2.24)
    cut=1.-min(1.,abs(terrain_noise((line+.69*h)/93.-29,band/167.))*3.7)
    dip=terrain_noise((line+.42*band)/42.-7,(x-.34*z)/28.+2)
    broken=terrain_noise((line+.23*band)/21.,band/28.5+1.6)
    ledge=step-21.*gap*gap-14.*cut*cut+13.*joint+8.5*dip+6.4*broken
    # Scree covers the mouths of the lower couloirs.
    fan=ease(-310.,-520.,x)*ease(58.,118.,abs(z))*(1.-ease(152.,293.,h))
    banks=8.-23.*max(0,terrain_noise(x/69.-12,(z+.76*x)/49.+4))
    return h+weight*((.71+.36*upper)*ledge+fan*banks)


def flanks(x,z,h):
    """Erode the upper slopes and fracture the brow over the precipice.

    Local coordinates run along the spill of the ridges, away from their
    respective crests. On a steep face the same fissure forks downhill.
    Never displace the feet of the walls, the shoulder or its approach.
    """
    if h<53 or x> -480 or x< -2540 or z>1700 or z< -2150:return h
    border=min(x+2540,-480-x,z+2150,1700-z)
    gain=ease(0.,180.,border)*ease(53.,270.,h)
    # The first fold faces mostly east, the longer flanks face N or S.
    east=ease(-1190.,-775.,x)*(1-ease(121.,527.,abs(z)))
    along=x+.38*z
    # Use real longitudinal coordinates for both systems. Interpolating
    # the coordinates themselves over transition zones compresses the ridges.
    def groove(a,b,s):
        a+=39*terrain_noise(a/184.+s,b/213.)+12*terrain_noise(a/51.+s,b/102.)
        cut=(1-abs(terrain_noise(a/104.+s,b/375.+2)))**4
        shaft=abs(terrain_noise(a/62.+18,b/209.-s))
        minor=(1-abs(terrain_noise(a/33.+3*s+shaft*.34,b/105.)))**3
        return 15.-44.*cut+27.*(shaft-.32)-14.*minor
    g=0.
    if east<1:g+=(1.-east)*groove(along,z,15)
    if east>0:g+=east*groove(z-.16*x,x,9)
    # Preserve the skyline of the named summit above the shoulder. Vary
    # the width of the ravines below the upper saddles, on both sides.
    crest=abs(z+.095*(-x-430))
    gain*=1.-.91*(1.-ease(8,80,crest))*ease(-1415,-1060,x)
    bench=h+.32*z+.25*x+17*terrain_noise(x/123,z/91)
    step=bench/46
    t=step-math.floor(step)
    ledge=(ease(.56,.94,t)-t)*17.
    lip=terrain_noise((x-.29*z)/25.,(z+.46*x)/33.)
    h+=gain*(g*(.74+.55*ease(280.,875.,h))+ledge+lip*6.5)

    # A shelf, a chipped brink to the east and a patch of broken stones
    # on the west side. Fade sideways into the natural southern buttress.
    dx,dz=x-HALLOW[0],z-HALLOW[2]
    if abs(dx)<185 and abs(dz)<175:
        u,v=.936*dx-.352*dz,.352*dx+.936*dz
        drift=terrain_noise(x*.049,z*.068)
        r=math.hypot(u/57.,v/(35.-.082*u))+.141*drift
        r+=.049*terrain_noise(u/8.,v/7.)
        shelf=HALLOW[1]-.026*u+.013*v+.39*drift+.14*terrain_noise(x/8,z/10)
        wall=shelf-109*max(0.,r-.81)-.137*max(0.,u)**1.36
        rock=max(h,wall)
        h=h+(rock-h)*ease(0,32,min(185-abs(dx),175-abs(dz)))
        h=shelf+(h-shelf)*ease(.57,1.15,r)
    return h


# VI.5 locates the field below the snow and the ascent on the southern
# foot. Stations were chosen over a two-metre sampling of the rendered
# surface, penalising cross-slopes, descents and uphill grades over .54.
WAY=json.loads(Path(__file__).with_name('ascent.json').read_text())
SEEDLING=WAY['seedling']
ASCENT=WAY['stations']


@lru_cache(maxsize=1)
def old_way():
    """Round the switchbacks, preserving the ends and the rocky spurs."""
    line=[ASCENT[0]]
    for (x,z),(a,c) in zip(ASCENT,ASCENT[1:]):
        distance=math.hypot(a-x,c-z)
        n=math.ceil(distance/4.5)
        for j in range(1,n+1):
            line.append((x+(a-x)*j/n,z+(c-z)*j/n))
    for _ in range(2):
        curved=[line[0]]
        for (x,z),(a,c) in zip(line,line[1:]):
            curved.append((.75*x+.25*a,.75*z+.25*c))
            curved.append((.25*x+.75*a,.25*z+.75*c))
        line=curved+[line[-1]]
    result=[line[0]]
    for x,z in line[1:]:
        a,c=result[-1]
        if math.hypot(a-x,c-z)>.33:result.append((x,z))
    return result


def worn_steps(b,height):
    """The old climb has short flights of stone interspersed with scree."""
    rng=random.Random(9991)
    points=old_way()
    path=[]
    def segment(a,q):
        x,y,z=a
        u,h,v=q
        # A long chord can cross a sharp crest or hollow even when its
        # endpoints are level. Subdivide using the actual intermediate grade.
        cx,cz=(u+x)/2,(v+z)/2
        mid=height(cx,cz)
        d=math.hypot(u-x,v-z)
        if d>.047 and (abs(h-y)>.238 or d>1.14 or abs(mid-(h+y)/2)>.056):
            p=(cx,mid,cz)
            segment(a,p)
            segment(p,q)
        else:
            path.append(a)
    track=[(x,height(x,z),z) for x,z in points]
    for a,c in zip(track,track[1:]):segment(a,c)
    path.append(track[-1])

    def direction(j):
        i=max(0,min(len(path)-2,j))
        x,_,z=path[i]
        dx,_,dz=path[i+1]
        dx-=x;dz-=z
        distance=math.hypot(dx,dz)
        return dx/distance,dz/distance,distance

    def station(i):
        x,y,z=path[i]
        a,c,_=direction(i-1)
        u,v,_=direction(i)
        # Use the bisector even if the two adjacent steps differ in
        # length. Clip the mitre before either end can reverse a tread.
        norm=math.hypot(a+u,c+v)
        dx,dz=(c+v)/norm,-(a+u)/norm
        w=.483+.092*terrain_noise(x/7,z/7)+rng.uniform(-.039,.047)
        return [x,y,z,dx,dz,w]
    stations=[station(i) for i in range(len(path))]
    for p,q in zip(stations,stations[1:]):
        x,y,z,dx,dz,w=p
        a,h,c,u,v,t=q
        turn=abs(dx*v-dz*u)
        if turn<1.e-8:continue
        # Both ends of a tread must lie strictly on their own side of
        # the next station's cross-section. This matters on hairpins
        # where adjacent steps can differ in length by a factor of ten.
        p[5]=min(p[5],.937*((c-z)*u-(a-x)*v)/turn)
        q[5]=min(q[5],.937*((c-z)*dx-(a-x)*dz)/turn)
    edges=[(x,y,z,w*dx,w*dz) for x,y,z,dx,dz,w in stations]
    for p,q in zip(edges,edges[1:]):
        x,y,z,dx,dz=p
        a,h,c,u,v=q
        t=terrain_noise(x*.14,z*.14)
        # Let the uphill edge disappear into the rock. The exposed lip
        # is roughly level with the stone behind it, with a slight pitch.
        bias=.067+rng.uniform(0,.021)
        rise=max(h,y)+bias
        rolled=.11+.18*abs(t)
        color=rng.uniform(.65,.98)*(.81+.26*t)
        fall=rng.uniform(-.024,.021)
        maxHeight=max(h,y)
        def top(base,side):
            x,y,z,dx,dz=base
            return x+dx*side,rise+fall*side+(y-maxHeight)*rolled,z+dz*side
        ring=[top(p,1),top(p,-1),top(q,-1),top(q,1)]
        b.face(ring,'high_track',color)
        bed=[(ex,min(y,h,height(ex,ez))-.084,ez) for ex,_,ez in ring]
        for j in range(4):
            b.quad(ring[j],ring[j-1],bed[j-1],bed[j],'high_track',color*.685)


    return [(x,y,z) for x,y,z,dx,dz,w in stations if w<.30]


def turns(b,tight,height):
    """Fan-shaped slabs preserve standing room on the tightly cut turns."""
    rng=random.Random(32147)
    last=None
    for x,y,z in tight:
        if last and math.hypot(x-last[0],z-last[2])<.31 and abs(y-last[1])<.127:continue
        last=(x,y,z)
        rise=y+.114
        start=rng.random()*math.tau
        rim=[];bed=[]
        for i in range(9):
            r=rng.uniform(.469,.584)
            a=start-i*math.tau/9
            u,v=x+r*math.cos(a),z+r*math.sin(a)
            rim.append((u,rise+rng.uniform(-.026,.018),v))
            bed.append((u,min(y-.34,height(u,v)-.07),v))
        shade=rng.uniform(.58,.86)
        b.face(rim,'high_track',shade)
        for i in range(len(rim)):
            b.quad(rim[i],rim[i-1],bed[i-1],bed[i],'high_track',shade*.72)


@lru_cache(maxsize=1)
def path_cells():
    cells={}
    for x,z in old_way():
        for i in range(math.floor((x-5)/12),math.floor((x+5)/12)+1):
            for j in range(math.floor((z-5)/12),math.floor((z+5)/12)+1):
                cells.setdefault((i,j),[]).append((x,z))
    return cells


def on_path(x,z):
    return any((x-u)**2+(z-v)**2<3.8**2 for u,v in path_cells().get((math.floor(x/12),math.floor(z/12)),()))


def young_tree(b):
    """A single young tree below the snows. The flowering is still to come.

    A dark upper surface and silver backs on the few long, folding leaves
    distinguish it from the trees of the inhabited plain (VI.5).
    """
    rng=random.Random(33191)
    def leaf(p,a,elevation):
        length=rng.uniform(.067,.118)
        w=length*rng.uniform(.131,.19)
        u,v=math.cos(a),math.sin(a)
        sag=rng.uniform(.014,.045)
        def point(t,side):
            x,y,z=p
            profile=math.sin(math.pi*t)**.75
            return (x+u*length*t+v*w*side*profile,
                    y+elevation*t-.65*sag*t*t+(.011-.007*abs(side))*profile,
                    z+v*length*t-u*w*side*profile)
        for i in range(5):
            for side in [-1,1]:
                t,q=i/5,(i+1)/5
                pts=[point(t,0),point(q,0),point(q,side),point(t,side)]
                if i==0:pts.pop()
                if i==4:pts.pop(1)
                if side<0:pts.reverse()
                b.face(pts,'young_leaf',(.032,rng.uniform(.078,.118),.048,1.))
                b.face(pts[::-1],'young_leaf',(.59,.615,.52,1.))
    def limb(p,a,d,r,n):
        x,y,z=p
        forked=n>0
        nextPoint=p
        for k in range(1,6):
            t=k/5
            angle=a+rng.uniform(-.12,.12)
            side=(.38 if n==2 else .78)*t
            q=(x+d*side*math.cos(angle),y+d*(.93 if n==2 else .618)*(t+.167*t**2),
               z+d*side*math.sin(angle))
            b.tube(nextPoint,q,r*(1-.162*(k-1)),r*(1-.162*k),'white_bark',7,.98)
            if k>2 and not forked:
                leaf(q,angle+(1 if k%2 else -1)*1.25,rng.uniform(-.01,.051))
            if forked and k in (2,3,5):
                limb(q,angle+2.41*k,d*rng.uniform(.457,.589),r*.426,n-1)
            nextPoint=q
        if not forked:leaf(nextPoint,a,rng.uniform(.012,.058))
    b.tube((0,-.084,0),(-.033,.195,.01),.027,.016,'white_bark',10)
    limb((-.033,.184,.01),.366,.413,.017,2)
    limb((-.017,.081,.005),3.51,.194,.009,1)
    limb((-.029,.19,.009),5.522,.15,.008,1)


def bank(u,v):
    """The sapling roots in a crack on a small, wind-sheltered bank."""
    x,z=SEEDLING
    dx,dz=u-x,v-z
    t=.843*dx+.538*dz
    d=.843*dz-.538*dx
    r=math.hypot((t-.77)/2.26,d/2.074)
    rough=terrain_noise(dx*2.83+1.31,dz*2.83+1.66)
    profile=.554-.332*math.tanh((-t-.55)*4.34)+.118*rough
    profile+=.096*terrain_noise(d*3.23+1.32,dx*4.13+8.)-.076*math.exp(-305*(dx*dx+dz*dz))
    return profile*(1.-ease(.36,1.15,r+.06*rough))


def bank_stones(b,height):
    x,z=SEEDLING
    n=76
    def row(i):
        u=x+4.03*(2*i/n-1)
        points=[]
        for j in range(n+1):
            v=z+3.446*(2*j/n-1)
            points.append((u,height(u,v)+bank(u,v)-.026,v))
        return points
    f=row(0)
    for i in range(n):
        q=row(i+1)
        for j in range(n):
            b.quad(f[j],f[j+1],q[j+1],q[j],'rock',.863)
        f=q


def scree(b,height):
    """Slivers of rock, partly buried throughout the wind-scoured patch."""
    rng=random.Random(39673)
    x,z=SEEDLING
    for k in range(863):
        a=rng.random()*math.tau
        d=.036+3.58*rng.random()**1.64
        u,v=x+math.cos(a)*d,z+math.sin(a)*d
        if rng.random()<.254+.23*math.sin(6*u-9*v):continue
        y=height(u,v)+max(0.,bank(u,v)-.024)
        w=min(.59*d,.013+.154*rng.random()**3)
        h=w*rng.uniform(.16,.85)
        r=rng.uniform(.44,.997)*w
        slope=rng.uniform(-.47,.42)
        angle=.5+.15*math.sin(u+v)+rng.uniform(-.79,.79)
        c,t=math.cos(angle),math.sin(angle)
        rim=[];edge=[];bed=[]
        albedo=rng.uniform(.373,1.094)
        n=rng.randint(5,7)
        for j in range(n):
            a=-math.tau*j/n
            a+=rng.uniform(-.163,.169)
            dx=w*math.cos(a);dz=r*math.sin(a)
            ex=dx*c+dz*t;ez=-dx*t+dz*c
            k=rng.uniform(.685,.794)
            rim.append((u+ex*k,y+h+dx*slope,v+ez*k))
            edge.append((u+ex,y+.26*h+dx*slope*.36,v+ez))
            bed.append((u+.873*ex,y-.82*h-.66*w-.04,v+.873*ez))
        b.face(rim,'high_track',albedo)
        for j in range(n):
            b.quad(edge[j-1],edge[j],rim[j],rim[j-1],'high_track',albedo*.894)
            b.quad(bed[j-1],bed[j],edge[j],edge[j-1],'high_track',albedo*.63)


def populate(Batch,collection,height):
    route=Batch()
    tight=worn_steps(route,height)
    turns(route,tight,height)
    trail=route.object('Forgotten way from the southern foot of Mindolluin',collection)
    trail['highPath']=True
    bank_mesh=Batch()
    bank_stones(bank_mesh,height)
    bank_mesh.object('Wind-sheltered bank',collection,True)
    stone=Batch()
    scree(stone,height)
    stone.object('Shattered stone below the snow',collection)
    sprig=Batch()
    young_tree(sprig)
    x,z=SEEDLING
    tree=sprig.object('Single sapling in the stony field',collection)
    tree.position=x,height(x,z)+bank(x,z)-.028,z
    tree['highField']=True
    return route,bank_mesh
