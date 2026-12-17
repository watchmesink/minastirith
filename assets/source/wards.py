"""Developable parcels on the six inhabited circles.

Only the relative position of the principal ways and named places is
prescribed. All the plot lines, depths, subdivisions and uses are inferred.
x points east and z south. Each façade faces local +z.
"""
from functools import lru_cache
from math import pi, hypot, tan, floor, cos, sin, atan2
from random import Random

import circles as c
from dwellings import populate, START, TURN, RETURN, UPPER_DOOR, STAIR_BAY
from lodgings import inn_plot

# One silent house or court on each side of each inhabited circle.
# In the first circle both principal streets have examples. Choose two
# neighbouring plots, preserving the lanes already left between blocks.
SITES = (
    (0,'inner',-.45), (0,'mid_in',.81), (0,'mid_out',-.94), (0,'outer',1.80),
    (1,'outer',-1.04), (1,'inner',.91),
    (2,'inner',-.79), (2,'outer',.97),
    (3,'inner',.84), (3,'outer',-.44),
    (4,'inner',-.47), (4,'outer',.71),
    (5,'outer',-1.17), (5,'outer',2.61),
)
SIXTH_BACK=129.03
SIXTH_FRONT=116.31


def sixth():
    """The wall, eastern cliff, sixth gate, postern, south gardens and
    the exit to the Hallows divide the street frontage into four runs.
    A separate row of chambers and stores stands across the street.
    """
    rng=Random(32415)
    h=c.HEIGHTS[5]
    for lo,hi in ((-2.962,-1.536),(-1.374,-.446),(.417,.492),(2.186,2.965)):
        a=lo
        while True:
            w=rng.choice((7.4,8.41,9.09,9.85,10.28,11.35))
            span=w/SIXTH_FRONT
            if a+span>hi:break
            t=a+span/2
            depth=rng.choice((9.88,10.54,11.66,12.46,12.62))
            radius=SIXTH_BACK-depth/2
            n=rng.choice((3,4,4,5,5,6))
            yield dict(level=5,row='outer',angle=t,position=list(c.radial(radius,t,h)),
                       yaw=1.5*pi-t,kit=[w,depth,n,rng.randrange(24),True],
                       shade=round(rng.uniform(.88,1.04),4))
            a+=span+rng.choice((.27,.43,.54,1.87,3.42))/SIXTH_FRONT


def frame(k,row):
    if k==5:return SIXTH_BACK,SIXTH_FRONT,-1
    back,depth,sign=c.row_frame(k,row)
    return back,back+sign*depth,sign


def edges(plot):
    k,row=plot['level'],plot['row']
    _,front,_=frame(k,row)
    # The layout generator apportions angles by width on the street.
    half=.5*plot['kit'][0]/front
    return plot['angle']-half,plot['angle']+half


def court_pair(plots,level,row,angle):
    back,front,sign=frame(level,row)
    candidates=[]
    for j,(p,q) in enumerate(zip(plots,plots[1:])):
        if any(a['level']!=level or a['row']!=row or a['angle']*angle<=0
               or 'wing' in a or 'stairs' in a for a in (p,q)):continue
        lo,mid=edges(p)
        end,hi=edges(q)
        if (end-mid)*front>.81:continue
        # A rectangular return clear of the curtain even at its two
        # back corners. Both arms and the yard fit within the plot.
        width=2*min(front,back)*tan((hi-lo)/2)-.52
        if width<14.1:continue
        t=(hi+lo)*.5
        if level<5 and c.blocked(level,row,lo,hi,min(back,front),max(back,front)):continue
        retreat=(hypot(back,width*.5+.2)-back+.23) if sign<0 else .18
        depth=abs(front-back)-retreat-.21
        if depth<3.77:continue
        r=back+sign*(retreat+depth*.5)
        yaw=pi*.5-t if sign==1 else pi*1.5-t
        site=dict(level=level,row=row,angle=t,yaw=yaw,position=list(c.radial(r,t,c.HEIGHTS[level])),
                  width=round(width,3),depth=round(depth,3))
        score=abs(t-angle)+max(0,17.-width)*.031
        candidates.append((score,j,site))
    if not candidates:raise ValueError(f'No room for an ancestral home on {level+1} {row} at {angle}')
    _,index,best=min(candidates)
    del plots[index:index+2]
    return best


def frontage(plot):
    """Fit a rectangular house to the narrower end of its wedge.

    The street-front arc overestimates the width available at the back of an
    inward plot. Retain the street and alleys, and use that smaller chord.
    """
    k,row=plot['level'],plot['row']
    back,front,sign=frame(k,row)
    lo,hi=edges(plot)
    w,d,floors,style,_=plot['kit']
    limit=2*min(front,back)*tan((hi-lo)*.5)
    plot['kit'][0]=min(w,floor(limit*1000)/1000)
    # Add rooms in groups away from the main gates. The taller returns
    # stand amongst the lower roofs. The silent houses are excluded.
    a=plot['angle']
    x,_,z=plot['position']
    r=hypot(x,z)
    if k<2 and r*abs(a-c.GATES[k])>=22 and plot['kit'][0]>=6.5:
        district=cos(a*17+k*2+r*.33)+.6*sin(8*a-.06*r)+.42*sin(style*1.3)
        if district>=.4:
            extra=2 if district>1.28 and floors<=5 else 1
            plot['kit'][2]+=extra
            plot['addedFloors']=extra
    if plot.get('raised'):plot['addedFloors']=plot.get('addedFloors',0)+1
    return plot


def obstructions(plot):
    """Axes and roof heights of the parts which can close a light."""
    a=plot['yaw']
    u,v=cos(a),sin(a)
    x,_,z=plot['position']
    if 'size' in plot:
        yield x,z,u,v,plot['size']/2,plot['size']/2,plot['height']+4
    elif 'kit' not in plot:
        import kindreds
        yield x,z,u,v,plot['width']/2,plot['depth']/2,kindreds.height(plot['style'])
    else:
        w,d,f,s,_=plot['kit']
        yield x,z,u,v,w/2,d/2,c.kit_total_height(f,s,w,d)
        if 'wing' in plot:
            g=plot['wing']
            q=(g['width']-w)/2
            r=(d+g['depth'])/2
            yield (x+q*u+r*v,z-q*v+r*u,u,v,g['width']/2,g['depth']/2,
                   c.kit_height(g['floors'])+1.4)


def clearance(houses,estates):
    """Sill limits for left, right, rear and the outer return of a wing.
    Check a 1.2 m strip of air in front of the opening across its full span.
    An exposed gable may still have lights above the house next door.
    """
    groups={}
    for p in houses+estates+c.terrace_layout()[1]:
        groups.setdefault(p['level'],[]).append((p,list(obstructions(p))))
    for p in houses:
        k=p['level']
        x,_,z=p['position']
        w,d,n,style,rear=p['kit']
        a=p['yaw']
        cs,sn=cos(a),sin(a)
        others=[part for q,parts in groups[k] if q is not p
                for part in parts if abs(part[0]-x)<25 and abs(part[1]-z)<25]
        def neighbour(side,along):
            highest=0.
            # Rectangle against rectangle, in both sets of local axes.
            for px,pz,ux,uz,b,h,top in others:
                dx=x+side*(w/2+.6)*cs+along*sn-px
                dz=z-side*(w/2+.6)*sn+along*cs-pz
                ca,sa=abs(cs*ux+sn*uz),abs(cs*uz-sn*ux)
                if (abs(dx*ux-dz*uz)<b+.60*(ca+sa) and
                    abs(dx*uz+dz*ux)<h+.60*(ca+sa) and
                    abs(dx*cs-dz*sn)<.6+b*ca+h*sa and
                    abs(dx*sn+dz*cs)<.6+b*sa+h*ca):
                    highest=max(highest,top+.36)
            return round(highest,3)
        wing=neighbour(-1,(d+p['wing']['depth'])/2) if 'wing' in p else 0.
        back=round(c.WALL_H[k]+c.WALL_WALK+2.37,3) if rear else 0.
        p['sillLimits']=(neighbour(-1,0),neighbour(1,0),back,wing)


def lit_street(level,sites):
    """Nudge the standards along the curb between doors. The housing plan
    comes first. Omit a standard where it would obstruct a narrow approach.
    """
    def distance(x,z,a,b):
        dx,dz=b[0]-a[0],b[2]-a[2]
        t=max(0.,min(1.,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)))
        return hypot(x-a[0]-t*dx,z-a[2]-t*dz)
    lots=[h for row in plan()[:2] for h in row if h['level']==level]
    walks=[path for i,name,*path in routes() if abs(path[0][1]-c.HEIGHTS[level])<.01]
    for px,y,pz in sites:
        radius=hypot(px,pz)
        a=atan2(pz,px)
        nearby=[h for h in lots if hypot(px-h['position'][0],pz-h['position'][2])<19.]
        ways=[p for p in walks if hypot(px-p[0][0],pz-p[0][2])<15]
        def safe(x,z):
            for path in ways:
                for start,end in zip(path,path[1:]):
                    if distance(x,z,start,end)<.846:return False
            for p in nearby:
                bx,_,bz=p['position']
                u,v=cos(p['yaw']),sin(p['yaw'])
                dx=(x-bx)*u-(z-bz)*v
                dz=(x-bx)*v+(z-bz)*u
                if 'kit' not in p:
                    if abs(dx)<p['width']/2+.45 and abs(dz)<p['depth']/2+1.21:return False
                    continue
                w,d,n,s,_=p['kit']
                if abs(dx)>w/2+.53 or dz<0:continue
                over=1.
                if 'wing' in p:
                    if dx+w/2<p['wing']['width']+.544:over=p['wing']['depth']+.57
                elif 'stairs' in p:
                    if dx+w/2<STAIR_BAY+.512:over=2.99
                elif s%6 in (0,3):over=1.936
                elif s%3==2 and abs(dx+w*.38)<.57:over=1.927
                elif s%4==1 and n>=3:over=1.54
                if dz<d/2+over:return False
            return True
        for offset in (0,.94,-.94,1.76,-1.76,2.63,-2.63,3.51,-3.51,4.29,-4.29):
            phi=a+offset/radius
            if abs(phi-c.GATES[level])*radius<13.5:continue
            if level==0 and any(abs(phi-lane)*radius<3.39 for lane in c.LANES):continue
            if 0<level<5 and abs(phi-c.postern_angle(level))*radius<3.3:continue
            x,_,z=c.radial(radius,phi,y)
            if c.in_prow(x,z,y+3.,4.) or not safe(x,z):continue
            yield x,y,z
            break


def street(plot):
    k=plot['level']
    if not k and plot['row'] in ('mid_out','outer'):
        return c.outer_streets(0)[0][0]
    return c.street_radius(k)


def approaches(plot):
    """Walk from a street centreline to a door, in local (x,y,z).
    Ground points at the thresholds, including a trip up each folding stair.
    """
    x,_,z=plot['position']
    r=hypot(x,z)
    lane=street(plot)
    sign=frame(plot['level'],plot['row'])[2]

    def road(x):
        depth=sign*((lane*lane-x*x)**.5-r)
        assert depth>0
        return x,0,depth

    if 'kit' not in plot:
        d=plot['depth']
        rear=min(d-.9,max(2.61,d*.407)) if d>=6.2 else d-1.78
        yield 'vacant',[road(0),(0,0,rear-d/2+1.05)]
        return
    w,d,n,style,_=plot['kit']
    g=plot.get('wing')
    stairs=plot.get('stairs',False)
    entries=c.doors(w,style,g,stairs)
    a,= [a for a,y,span in entries if y==0 and span>=1.1]
    yield 'front',[road(a),(a,0,d/2+.66)]
    if g:
        b=g['width']-w/2+.72
        yield 'wing',[road(b),(b,0,(d+g['depth'])/2)]
    if stairs:
        a,b=START-w/2,TURN-w/2
        t,dest=RETURN-w/2,UPPER_DOOR-w/2
        y=c.GROUND/2
        z=d/2
        yield 'stair',[road(dest),(dest,0,z+1.76),(a,0,z+1.76),(b,y,z+1.76),
                       (t,y,z+1.76),(t,y,z+.61),(b,y,z+.61),(a,2*y,z+.61),(dest,2*y,z+.61)]


def routes():
    houses,estates,_=plan()
    for i,p in enumerate(houses+estates):
        u,v=cos(p['yaw']),sin(p['yaw'])
        px,py,pz=p['position']
        for name,line in approaches(p):
            yield [i,name,*[[round(px+x*u+z*v,4),round(py+y,4),round(pz-x*v+z*u,4)]
                            for x,y,z in line]]
    # The towers share the residential lanes. Keep the path to each
    # door free of standards without adding these sites to the housing.
    for j,site in enumerate(c.terrace_layout()[1]):
        a=site['angle']
        k=site['level']
        x,y,z=site['position']
        r=hypot(x,z)+site['size']*.5+.765
        def point(radius):
            return [round(v,4) for v in c.radial(radius,a,y)]
        yield [len(houses)+len(estates)+j,'tower',point(c.street_radius(k)),point(r)]


@lru_cache(maxsize=1)
def plan():
    houses,_=c.terrace_layout()
    plots=[populate(p) for p in houses if not inn_plot(p)]+list(sixth())
    estates=[court_pair(plots,*site) for site in SITES]
    for j,estate in enumerate(estates):
        estate['style']=j
    plots=[frontage(p) for p in plots]
    clearance(plots,estates)
    from arcades import layout
    return plots,estates,layout(plots)
