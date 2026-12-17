"""Three exits from the Great Gate and the green ride (ROTK V.1).

The main paving and riders' strip share survey points with the moving
figures. Bends, wall dimensions, side gates and bridge tapers are inferred.
"""
import math
from bisect import bisect_right
from itertools import accumulate
from geography import ROAD, SOUTH_GATE, ease, harbour_road, north_road
from rills import bridges

EDGE=26.0
COURT=.035
HALF=5.
RIDE=ROAD['ride']
POST=.86     # includes the coping overhang on the sharpest turn


def paving_courses(sections, north=False):
    """Metre coordinates along a road and across each joint in its paving.

    Integrate chainage once along the centreline. Project the cut ends of
    both rows onto the path tangent. Sample at fixed distances: bridge
    abutments and the north road survey can be millimetres apart, so a
    difference across adjacent sections would invert the tiles there.
    """
    centres=[((p[0]+q[0])*.5,(p[2]+q[2])*.5) for p,q in sections]
    delta=[(b[0]-a[0],b[1]-a[1]) for a,b in zip(centres,centres[1:])]
    lengths=[math.hypot(*v) for v in delta]
    stations=list(accumulate(lengths,initial=0.))
    origin=centres[0][1 if north else 0]

    def at(t):
        j=min(len(delta)-1,max(0,bisect_right(stations,t)-1))
        f=(t-stations[j])/lengths[j]
        return centres[j][0]+f*delta[j][0],centres[j][1]+f*delta[j][1]

    def ends(i):
        distance=origin+stations[i]
        tx,tz=at(stations[i]-11.)
        ux,uz=at(stations[i]+11.)
        scale=math.hypot(ux-tx,uz-tz)
        c,s=(ux-tx)/scale,(uz-tz)/scale
        x,z=centres[i]
        uv=[]
        for px,_,pz in sections[i]:
            u=distance+(px-x)*c+(pz-z)*s
            v=(pz-z)*c-(px-x)*s
            uv.append(((centres[0][0]-v)*.25,u*.25) if north else (u*.25,v*.25))
        return uv
    return [ends(i) for i in range(len(centres))]


def carriageway(ground,z):
    """Keep the flags level across both wheel tracks by the forecourt."""
    x=north_road(z)
    y=max(0.,*(ground(x+dx,z) for dx in (-HALF,0.,HALF)))+.127
    return COURT+(y-COURT)*ease(EDGE,55.,abs(z))


def bridleway(ground,z,offset):
    height=carriageway(ground,z)
    return max(height-.022*ease(EDGE,64.,z),ground(north_road(z)+offset,z)+.051)


def wall_distance(z):
    """Distance along the highway to a bridge, crossing or farm entrance."""
    x=north_road(z)+HALF+RIDE+POST
    d=min(z-EDGE+50,SOUTH_GATE[1]-z-52)
    if z<1460:d=min(d,abs(z-harbour_road(x))-18.)
    for name,t,*_ in bridges():
        if name=='north' and t>0:d=min(d,abs(z-t)-76.)
    for t in (349,614,1487,1914,2773,3162,3560,4076,4645,4974):
        d=min(d,abs(z-t)-6.4)
    return d


def ride_edge(ground,z,p):
    """Taper in to the pavement ahead of bridge parapets."""
    length=RIDE
    for name,t,*_ in bridges():
        if name=='north' and t>0:
            length*=ease(62.,109.,abs(z-t))
    length*=ease(52,99,SOUTH_GATE[1]-z)
    if length<.01:return p
    x,y,_=p
    h=bridleway(ground,z,HALF+length)
    return x+length,y+(h-y)*min(1.,length/2),z


def south_ride(b,wall,ground,a,p,lo,hi):
    """A grass ride east of the flags, then a low wall beyond it."""
    start,end=ride_edge(ground,lo,a),ride_edge(ground,hi,p)
    if start==a and end==p:return a,p
    # Use a narrow but nonzero end on the last course before a bridge.
    if start==a:start=(a[0]+.009,a[1],a[2])
    if end==p:end=(p[0]+.009,p[1],p[2])
    b.face([start,a,p,end],'terrain')
    mid=(lo+hi)/2
    if wall is not None and min(wall_distance(t) for t in (lo,mid,hi))>=0:
        x,y,z=start
        u,v,w=end
        # Sloping courses follow the ground, including a stone drip cap.
        def course(d,e,t,s,mat,tone):
            def section(x,y,z):
                return [(x+POST+dx,y+dy,z) for dx,dy in ((-t,d),(-s,e),(s,e),(t,d))]
            A=section(x,y,z)
            B=section(u,v,w)
            for j in range(3):
                wall.face([A[j],B[j],B[j+1],A[j+1]],mat,tone)
            wall.face(A,mat,tone)
            wall.face(B[::-1],mat,tone)
        course(-.74,1.38,.51,.41,'stone',.76)
        course(1.38,1.53,.55,.449,'trim',.84)
        if wall_distance(lo)<hi-lo+1 or wall_distance(hi)<hi-lo+1 or int(lo/49)!=int(hi/49):
            t=math.atan2(u-x,w-z)
            wall.box((x+POST,y+.74,z),(1.18,2.23,1.15),'stone',t,.78)
            wall.box((x+POST,y+1.86,z),(1.39,.2,1.31),'trim',t)
    return start,end


def approach_stations(way,start,stop):
    # Denser sampling near the square. Half the common width of a house
    # is ample in the fields, where the course has little curvature.
    if way!='north':return set()
    return {i for i in range(-800,829,4) if start<i<stop}


def routes(save,add,ground,rand):
    """Through traffic is densest just outside the gate. The wide ride
    carries horsemen on their own surface, east of the loaded wains."""
    points=[[north_road(z),carriageway(ground,z),z] for z in range(26,798,4)]
    riders=[[x+HALF+.5*RIDE,bridleway(ground,z,HALF+.5*RIDE),z] for x,_,z in points]
    # Turn through a semicircle at both ends. Equal speeds keep each
    # convoy's spacing stable as it returns on the other side.
    def loop(name,path,r):
        out=[]
        for part in (path,list(reversed(path))):
            for i,(x,y,z) in enumerate(part):
                u,v,w=part[min(i+1,len(part)-1)]
                a,_,c=part[max(0,i-1)]
                angle=math.atan2(u-a,w-c)
                out.append([x-r*math.cos(angle),y,z+r*math.sin(angle)])
            for i in range(1,10):
                t=angle+math.pi*i/10
                out.append([x-r*math.cos(t),y,z+r*math.sin(t)])
        return save(name,out)
    route=loop('south-road',points,2.42)
    green=loop('green-ride',riders,1.59)
    north=loop('north-way',[[north_road(-z),carriageway(ground,-z),-z]
                             for z in range(26,798,4)],2.)
    for j in range(25):
        add('wain',route,speed=1.07,scale=rand.uniform(.96,1.04),variant=j%3,
            offset=.017+.016*j+rand.uniform(-.002,.002) if j<20 else .56+.084*(j-20))
    for j in range(16):
        add('rider',green,speed=3.61,scale=rand.uniform(.94,1.08),variant=j%4,
            offset=.044+j*.0625+rand.uniform(-.015,.013))
    for j in range(11):
        add('cart' if j%3==1 else 'rider',north,speed=1.64,
            variant=j%4,offset=.019+j/11+rand.uniform(-.009,.011))

def east_paving(x,y):
    """Ease the short slope from the square onto the eastern carriageway.

    The lower layer of the terrain dips under the square. It is not the
    surface a team should follow as it leaves the last row of flags.
    """
    if x<=369:return max(COURT,y)
    if x>=520:return y
    return max(y,COURT+.145*ease(369,396,x)-ease(450,520,x))


def deliveries(ground,radius):
    """Through lanes across the Great Gate, with space to turn outside.

    The first bend is tangent to the paved avenue and the circle. Place
    both return arcs on open stretches of paving. A six-metre team cannot
    turn inside the gatehouse. Measurements and lane choices are inferred.
    """
    from geography import east_road, OSGILIATH
    far=672.
    inner=3.45
    end=1.554  # turning place clear of the stair landings
    outer=4.08
    spacing=1.472
    bend=9.6
    alpha=math.asin(bend/(radius+bend))
    cx=(radius+bend)*math.cos(alpha)
    # The eastern road uses the same 9 m stations as roads_and_verges.
    stop=OSGILIATH[0]-300
    step=(stop-369)/math.ceil((stop-369)/9)
    def road_height(x,z):
        return east_paving(x,ground(x,z)+.18)
    def line(sign):
        points=[]
        for i in range(65):
            x=cx+(369-cx)*i/64
            y=.025+.01*ease(309,321,x)
            offset=spacing+.98*ease(319,369,x)
            points.append([x,y,-sign*offset])
        for i in range(1,math.ceil((far-369)/step)+1):
            x=min(far,369+i*step)
            z=east_road(x)-sign*(spacing+.98+(outer-spacing-.98)*ease(far-66,far,x))
            points.append([x,road_height(x,z),z])
        points.reverse()
        for j in range(1,41):
            theta=math.pi/2+(math.pi/2-alpha)*j/40
            r=bend-sign*spacing
            points.append([cx+r*math.cos(theta),.025,-bend+r*math.sin(theta)])
        for j in range(1,241):
            a=alpha+(end-alpha)*j/240
            d=spacing+(inner-spacing)*ease(0,25,25-(end-a)*radius)
            r=radius+sign*d
            points.append([r*math.cos(a),.025,-r*math.sin(a)])
        return points
    out=line(1)
    for j in range(1,72):
        a=math.pi*j/72
        out.append([radius*math.cos(end)+inner*math.cos(a+end),.025,
                    -radius*math.sin(end)-inner*math.sin(a+end)])
    out.extend(reversed(line(-1)))
    for j in range(1,72):
        a=math.pi*j/72
        x=far+outer*math.sin(a)
        z=east_road(far)+outer*math.cos(a)
        out.append([x,road_height(x,z),z])
    return out
