"""Audit the geometry which goes to high GLB, in metres, before compression.

Run "npm run survey" after regenerating the city. A negative separating
distance means a plan overlap. A positive value is a conservative lower
bound on distance, including the widest projections of every floor.
"""
import json
from math import cos, sin, hypot, pi, tau, floor
from pathlib import Path
import sys
from itertools import combinations
from collections import Counter

import numpy as np

from housing import stock, capacity, SCENARIOS
import supports
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'assets/source'))
from city import Batch, facade, house_kit, house_layout, wards, kindreds, citadel_kit, circles as c, spire_layout
from turrets import tower


def hull(points):
    """Monotone chain. Vertical duplicates are frequent on masonry."""
    sequence=sorted(set(map(tuple,points.tolist())))
    def half(row):
        result=[]
        for x,y in row:
            while len(result)>=2:
                a,b=result[-2]
                u,v=result[-1]
                if (u-a)*(y-b)-(v-b)*(x-a)>1e-9:break
                result.pop()
            result.append((x,y))
        return result[:-1]
    return np.array(half(sequence)+half(reversed(sequence)))


def outline(plot):
    if 'kit' in plot:
        # Do not pin all 792 detailed meshes in the normal exporter's cache.
        b=house_kit.__wrapped__(tuple(plot['kit']),True,tuple(plot.get('wing',{}).items()),
                                plot.get('stairs',False),sills=plot['sillLimits'])
    else:
        b=kindreds.building(citadel_kit(),plot)
    x,y,z=np.asarray(b.v).T
    co,si=cos(plot['yaw']),sin(plot['yaw'])
    px,_,pz=plot['position']
    pts=np.column_stack((px+x*co+z*si,pz-x*si+z*co))
    return hull(pts),float(y.max())


def separation(p,q):
    directions=np.concatenate([np.roll(v,1,axis=0)-v for v in (p,q)])
    normals=directions[:,::-1]*[1,-1]/np.linalg.norm(directions,axis=1,keepdims=True)
    a,b=p@normals.T,q@normals.T
    return float(max((a.min(0)-b.max(0)).max(),(b.min(0)-a.max(0)).max()))


def radii(v):
    # The nearest point need not be a corner. Project the origin onto
    # each edge and clamp to the segment before measuring the clearance.
    line=np.roll(v,1,axis=0)-v
    t=np.clip(-(line*v).sum(1)/(line*line).sum(1),0,1)
    return float(np.linalg.norm(v+t[:,None]*line,axis=1).min()),float(np.linalg.norm(v,axis=1).max())


def tower_clearances(k, shells):
    """Only compare the solid up to the neighbouring ridge. The entire
    projecting cornice can safely pass above the next house. Include all
    vertices of every face crossing the cut, even the ones above it.
    """
    sites=[p for p in spire_layout() if p['level']==k]
    if not sites:
        return {'streetTowers':0}
    gap=float('inf')
    for site in sites:
        geometry,_=tower(Batch,facade,site)
        x,h,z=np.asarray(geometry.v).T
        co,si=cos(site['yaw']),sin(site['yaw'])
        px,_,pz=site['position']
        a=np.column_stack((px+x*co+z*si,pz-x*si+z*co))
        lo,hi=a.min(0),a.max(0)
        minimum=np.full(h.shape,np.inf)
        for face in geometry.f:
            ids=list(face)
            minimum[ids]=np.minimum(minimum[ids],h[ids].min())
        for neighbour,top,left,right in shells:
            if max(*(lo-right),*(left-hi))>min(15.,gap):
                continue
            silhouette=hull(a[minimum<=top+.08])
            gap=min(gap,separation(silhouette,neighbour))
    if gap<=0 or not np.isfinite(gap):
        raise ValueError(f'Tower touches adjacent roof on circle {k+1} or has no neighbours')
    return dict(streetTowers=len(sites),minimumTowerClearance=round(gap,4))


def audit(k,homes,silent,section=None,addresses=None):
    group=homes+silent
    shells=[]
    lane_clear=wall_clear=float('inf')
    for h in group:
        outline2d,height=outline(h)
        x,_,z=h['position']
        r=hypot(x,z)
        target=wards.street(h)
        direction=1 if target>r else -1
        alignment=(sin(h['yaw'])*x+cos(h['yaw'])*z)/r*direction
        if alignment<.99999:raise ValueError(f'Back to street: {h}')
        lo,hi=radii(outline2d)
        lane_clear=min(lane_clear,target-hi if direction>0 else lo-target)
        wall_clear=min(wall_clear,lo-c.RADII[k+1],c.RADII[k]-c.WALL_T-hi)
        shells.append((outline2d,height,outline2d.min(0),outline2d.max(0)))
    closest=[float('inf')]*len(shells)
    for (i,(p,_,lo,hi)),(j,(q,_,a,b)) in combinations(enumerate(shells),2):
        if max(*(lo-b),*(a-hi))>=max(closest[i],closest[j]):continue
        gap=separation(p,q)
        closest[i]=min(closest[i],gap)
        closest[j]=min(closest[j],gap)
    minimum=min(closest)
    if min(minimum,wall_clear,lane_clear)<=0:
        raise ValueError(f'Overlap at {k+1}: lot {minimum}, wall {wall_clear}, street {lane_clear}')
    fixed,adjoining={},{}
    if section is not None:
        for j,(plot,shell) in enumerate(zip(group,shells)):
            name=addresses[id(plot)]
            gap,neighbour=section.clearance(shell)
            if gap<=0:
                raise ValueError(f'{name} meets {neighbour} on circle {k+1} by {-gap:.4f} m')
            if j>=len(homes) and abs(shell[1]-kindreds.height(plot['style']))>.001:
                raise ValueError(f'Incorrect estate ridge at {name}')
            fixed[name]=floor(gap*100000)/100000
            adjoining[name]=floor(closest[j]*100000)/100000
    bulk=stock(homes)
    heights=[h[1] for h in shells[:len(homes)]]
    routes=Counter(name for plot in group for name,_ in wards.approaches(plot))
    roofs=Counter(c.roof_section(*plot['kit'][:4]).form for plot in homes)
    for p,h in zip(homes,heights):
        w,d,f,s,_=p['kit']
        if abs(h-c.kit_total_height(f,s,w,d))>.03:
            raise ValueError(f'Roof height mismatch on level {k+1} at {p["position"]}')
    return dict(circle=k+1,**bulk,**tower_clearances(k,shells),unoccupied=len(silent),
                estimatedPeople=capacity(bulk,SCENARIOS['tenements'])['residents'],
                rows=dict(Counter(p['row'] for p in homes)),roofs=dict(sorted(roofs.items())),
                floors=dict(sorted(Counter(p['kit'][2] for p in homes).items())),
                minimumHeight=round(min(heights),3),maximumHeight=round(max(heights),3),
                inward=sum(wards.frame(k,p['row'])[2]<0 for p in homes),
                streetFacing=len(group),entrances=dict(routes),
                separation=round(minimum,4),radialWallClearance=round(wall_clear,4),
                streetCentreClearance=round(lane_clear,4),fixedWorks=fixed,adjoining=adjoining)


def face_clearance(b, body, a, r):
    # Compare the bounds of each pair of individual faces in the house
    # frame. Reject distant pairs conservatively before the full pass.
    def ranges(verts, faces):
        # Use explicit indices even if the exporter starts sharing vertices.
        verts = verts[np.concatenate(faces)]
        counts = [len(f) for f in faces]
        starts = np.cumsum([0] + counts[:-1])
        return np.minimum.reduceat(verts,starts,axis=0),np.maximum.reduceat(verts,starts,axis=0)
    x,y,z = np.asarray(b.v).T
    local = np.column_stack((x*sin(a)-z*cos(a),y-c.HEIGHTS[5],
                             x*cos(a)+z*sin(a)-r))
    lo,hi = ranges(local,b.f)
    p,q = ranges(np.asarray(body.v),body.f)
    candidates = np.maximum(lo-q.max(axis=0),p.min(axis=0)-hi).max(axis=1)<1.5
    if not candidates.any():return 1.5
    # Gap along at least one separating axis of each pair, in metres.
    gap=min(np.maximum(ll-q,p-hh).max(axis=1).min()
            for ll,hh in zip(lo[candidates],hi[candidates]))
    return float(min(gap,1.5))


def service_street():
    """The service courts on the sixth street. Include supporting rock,
    tower footings and the overhang under the seventh wall at their real
    heights. These buildings are kept out of the population estimate.
    """
    from city import masonry, roof, lodgings
    import bearings
    from escarpment import facing
    r,y=c.RADII[6],c.HEIGHTS[6]
    segments=round(r*tau/3.5)
    piers=masonry.gallery_supports(r,segments)
    bracket,core,solid=Batch(),Batch(),Batch()
    bearings.foundation(bracket,solid,piers,segments)
    for a in piers:
        masonry.gallery_pier(core,solid,r,a,c.HEIGHTS[5]-.3,y,y+c.WALL_H[6])
    facing(core,solid,6,r-3.)
    for j in range(segments):
        masonry.gallery_base(core,solid,r,-pi+tau*j/segments,-pi+tau*(j+1)/segments,y)
    shoulders=sorted(a for a in piers if 1.2<a<2.)
    for a,b in zip(shoulders,shoulders[1:]):
        masonry.garden_arch(core,r,a,b,c.HEIGHTS[5]-.3,y)
    shells=[]
    for k,a,radius,w,d,floors,style in masonry.service_courts():
        if k!=5:continue
        part=Batch()
        masonry.storehouse(part,w,d,floors,style,roof)
        x,_,z=np.asarray(part.v).T
        outline=hull(np.column_stack(((radius+z)*cos(a)+x*sin(a),(radius+z)*sin(a)-x*cos(a))))
        shells.append((outline,face_clearance(bracket,part,a,radius),face_clearance(core,part,a,radius)))
    gap=min(separation(p[0],q[0]) for p,q in combinations(shells,2))
    foot=min(p[1] for p in shells)
    cliff=min(p[2] for p in shells)
    road=min(c.street_radius(5)-radii(p[0])[1] for p in shells)
    # Errand-riders' lodging is attached to the stalls. Leave the whole
    # assembly in world coordinates for the same pairwise test.
    riders=lodgings.messengers(Batch,facade,roof)
    riders.v=[(x,y-c.HEIGHTS[5],z) for x,y,z in riders.v]
    stable=face_clearance(bracket,riders,pi*.5,0)
    if min(gap,foot,cliff,road,stable)<=0:
        raise ValueError('No clearance for the service buildings on the sixth street')
    return dict(buildings=len(shells),buttresses=len(bearings.SITES),
                corbels=len(list(bearings.corbels(piers,segments))),
                separation=round(gap,4),streetCentreClearance=round(road,4),
                retainingWallClearance=round(cliff,4),supportClearance=round(foot,4),
                stableSupportClearance=round(stable,4))


def passage_clearance(part,endpoints):
    """Segment to face bounds in XZ. Use both box axes and the segment
    normal. Include all points between samples and the full headroom.
    """
    pts=np.array(part.v)[np.concatenate(part.f)]
    offsets=np.cumsum([0]+[len(f) for f in part.f[:-1]])
    bottom=np.minimum.reduceat(pts,offsets,axis=0)
    top=np.maximum.reduceat(pts,offsets,axis=0)
    keep=(top[:,1]>.24)&(bottom[:,1]<2.35)
    a,b=bottom[keep][:,(0,2)],top[keep][:,(0,2)]
    result=float('inf')
    for start,end in zip(endpoints,endpoints[1:]):
        u,v=np.array(start),np.array(end)
        distances=np.maximum(a-np.maximum(u,v),np.minimum(u,v)-b).max(axis=1)
        normal=(v-u)[::-1]*[1,-1]/np.linalg.norm(v-u)
        # Signed separation between the infinite line and each support box.
        lateral=np.abs(((a+b)*.5-u)@normal)-((b-a)*.5)@np.abs(normal)
        result=min(result,np.maximum(distances,lateral).min())
    return float(result)


def service_yards():
    from city import masonry, roof
    import sixth_street as s
    kit=citadel_kit()
    yards=list(s.plan())
    sites={lot[1]:lot for lot in masonry.service_courts()}
    clearance=[]
    spans=[]
    contacts=[]
    door=[]
    for y in yards:
        a=y.angle
        body,solid=Batch(),Batch()
        if y.storeys:s.annex(body,solid,y,kit)
        s.surround(body,solid,y,kit)
        _,_,r,w,d,f,k=sites[a]
        house=Batch()
        masonry.storehouse(house,w,d,f,k,roof)
        street=c.street_radius(5)-r
        # The apron ends exactly against the main step. No other
        # faces are allowed to overlap it or the arcaded store.
        world=Batch()
        world.append(body,c.radial(r,a,c.HEIGHTS[5]),pi/2-a)
        contacts.append(face_clearance(world,house,a,r))
        x,_,z=np.array(world.v).T
        spans.append(hull(np.column_stack((x,z))))
        walk=[(y.passage,street),(y.passage,y.outer+.11),
              (y.entry,y.inner-.18),(y.entry,d*.5-masonry.gallery_depth(d,k)+.813)]
        for part in (body,solid,house):
            clearance.append(passage_clearance(part,walk))
        if y.storeys:
            u=y.wing[0]
            for part in (body,solid):
                door.append(passage_clearance(part,[(u,street),(u,y.outer+.789)]))
    outer=max(radii(p)[1] for p in spans)
    gap=min(separation(p,q) for p,q in combinations(spans,2))
    if min(contacts)<-1e-6 or min(gap,105.-outer,min(clearance),min(door))<=0:
        raise ValueError('Blocked service courtyard on the sixth street')
    return dict(yards=len(yards),archedGates=sum(y.kind=='gate' for y in yards),
                annexes=sum(bool(y.storeys) for y in yards),headroom=2.35,
                apronToStreet=round(105.-outer,4),separation=round(gap,4),
                doorApproach=round(min(clearance),4),annexApproach=round(min(door),4))


def wall_chambers():
    """Check every sill, including the corner of each canted projection."""
    import masonry
    import oriels
    result=[]
    for i in range(1,6):
        group=[q for q in masonry.wall_houses() if q[0]==i]
        paving=[]
        roofs=[]
        lap=[]
        corners=high=arches=0
        h=c.HEIGHTS[i]+c.WALL_H[i]
        for _,a,w,d,sill,n,lookout,style in group:
            y=sill-oriels.bond(i,a,w,sill,lookout,style)
            lap.append(h-y)
            paving.append(y-oriels.over_passage(i,a,w))
            covered=masonry.roof_below(i,a,w/2+oriels.EDGE)
            if covered>c.HEIGHTS[i-1]:
                roofs.append(y-covered)
            if lookout:
                high+=1
                if style%4==0:arches+=1
                walk=h+c.WALL_WALK
                if not sill<=walk<sill+n*oriels.FLOOR-3.4:
                    raise ValueError('Wall walk outside chamber',i,a)
            if oriels.cutback(w,d,n,lookout,style):
                corners+=1
        if min(roofs)<.35 or min(paving)<4.14 or min(lap)<2.:
            raise ValueError('Insufficient clearance for a wall chamber',i)
        result.append(dict(circle=i+1,total=len(group),canted=corners,onWalk=high,
                           openGalleries=arches,minimumHeadroom=round(min(paving),4),
                           minimumRoofGap=round(min(roofs),4),minimumVerticalLap=round(min(lap),4)))
    return dict(method='Lowest console versus the highest roof across its full width, '
                       'and an upper bound on the stair or ramp surface. Lap measured '
                       'down from the continuous wall below the parapet. Dimensions inferred.',
                housingCapacityCounted=0,levels=result)


def seventh_circle():
    """Measure the actual outer envelopes. Keep the plan origins distinct
    from the architectural centres, which include projecting porches.
    """
    import citadel, architecture, watch, city, palace, upper_details
    from math import degrees, dist
    kit=citadel_kit()
    works,record=citadel.citadel_works(kit,city.APPROACH)
    court=architecture.build_tower_and_court(Batch,facade=kit.facade,rail=kit.rail,roof=kit.roof,
            transform=city.transform,PI=pi,TAU=tau,furnishings=Batch())
    sites={**works.plan,**court.plan}
    t=record['towers']
    angles=sorted(i['angle'] for i in t)
    step=np.diff(angles+[angles[0]+tau])
    if not len(t)==7 or not np.allclose(step,tau/7) or sum(i['besideGate'] for i in t)!=1:
        raise ValueError('Arrangement of the seven wall towers')
    towers=np.array([item['position'][::2] for item in t])
    portal=hull(np.array(sites.pop('gate')[0]))
    gap=[radii(portal-centre)[0]-5.32 for centre in towers]
    if np.argmin(gap)!=next(j for j,s in enumerate(t) if s['besideGate']):
        raise ValueError('Nearest tower to the gate')
    groups={}
    for kind,items in sites.items():
        if kind=='cloister':
            groups[kind]=hull(np.vstack(items))
        else:
            for i,item in enumerate(items):
                name=kind
                if kind=='lodging':name+='-'+upper_details.SITES[i]
                elif len(items)>1:name+='-'+str(i+1)
                groups[name]=hull(np.asarray(item))
    positions=record['royalPrecinct']
    axis=[positions[k] for k in ('residence','hall','tower','whiteTree','fountain')]
    if sorted(axis)!=axis or any(z!=0 for _,z in axis):
        raise ValueError('East-facing court')
    def contains(points,point):
        # CCW hull. Positive signed area at every edge for interior points.
        x,y=(points-np.asarray(point)).T
        return bool(np.all(x*np.roll(y,-1)-y*np.roll(x,-1)>0))
    for k,l in [('feast','feastHall'),('residence','residence'),('hall','tower'),('hall','hall'),
                ('chamber','northGuestHouse'),('mess','guardMess')]:
        if not contains(groups[k],positions[l]):raise ValueError('Missing building at '+l)
    if not contains(groups['hall'],(0,0)) or np.max(groups['feast'][:,1])>=np.min(groups['hall'][:,1]):
        raise ValueError('Central hall and northern Merethrond')
    if np.max(groups['residence'][:,0])>=np.min(groups['hall'][:,0]):
        raise ValueError('House west of the hall')
    nearest=min((separation(p,q),i,j) for (i,p),(j,q) in combinations(groups.items(),2))
    clear=min((radii(p-centre)[0]-5.32,k,i) for i,centre in enumerate(towers) for k,p in groups.items())
    rim=min((c.RADII[-1]-4-radii(v)[1],k) for k,v in groups.items())
    if min(nearest[0],clear[0],rim[0])<=0 or len(groups)!=17:
        raise ValueError('Citadel footprint',nearest,clear,rim)
    top=c.HEIGHTS[6]+c.WALL_H[6]+c.WALL_WALK
    def route(k,path):
        p=list(watch.ease(path))
        return dict(id=k,guards=len(watch.DETAILS[k][1]),segments=len(p),
                    length=round(sum(dist(a,b) for a,b in zip(p,p[1:]+p[:1])),3))
    return dict(circle=7,reference='ROTK V.1, V.4, VI.5–6, HoME IX Many Partings p. 67',
        units='metres in the reconstruction, x east and z south',
        method='Convex envelopes of placed exterior meshes in plan, coordinates rounded to 1 cm. Southern walks and their house form one precinct. Gate and towers measured separately.',
        groups=len(groups),housingCapacityCounted=0,axis=axis,hallContainsOrigin=True,
        towerCount=len(t),angularStep=round(degrees(step.mean()),6),
        towerRadius=round(float(np.linalg.norm(towers,axis=1).mean()),3),
        gateTower=int(np.argmin(gap))+1,gateClearance=round(min(gap),4),
        walk=round(top,3),court=c.HEIGHTS[6],summit=round(palace.precinct()['towerHeight']+c.HEIGHTS[6],3),
        pair=list(nearest[1:]),separation=round(nearest[0],4),
        closestToTower=clear[1],towerClearance=round(clear[0],4),
        closestToWall=rim[1],wallClearance=round(rim[0],4),
        stations={key:positions[key] for key in ('tower','hall','feastHall','residence','whiteTree',
          'fountain','guardMess','northGuestHouse','northChamberFloor','northWindows','northDoor','buttery','butteryFloor')},
        circuits=[route(k,p) for k,p in watch.ROUNDS.items()])


if __name__=='__main__':
    houses,estates=house_layout(),wards.plan()[1]
    rows=[]
    addresses={id(h):f'house-{i+1:03}' for i,h in enumerate(houses)}
    addresses.update({id(e):f'estate-{i+1:02}' for i,e in enumerate(estates)})
    sections=supports.intervals(ROOT/'assets/source/exports',c.HEIGHTS)
    for k,section in enumerate(sections):
        row=audit(k,[h for h in houses if h['level']==k],[e for e in estates if e['level']==k],section,addresses)
        rows.append(row)
        print(row['circle'],row['buildings'],row['separation'],row['streetCentreClearance'],flush=True)
    dest=ROOT/'docs/validation/plan-3019.21.json'
    dest.write_text(json.dumps(dict(
        units='m', source='High geometry from assets/source/city.py before compression',
        method='Convex XZ projection of every vertex. Separation uses axes of the polygon edges.',
        scope='Occupied and vacant plots, street towers to adjoining roof heights, nominal walls and street centre lines',
        adjoiningMethod='Minimum certified plan separation from any other dwelling or estate on that circle, in metres, rounded down.',
        fixedWorksMethod='Per address, prism of the High outline against each GLB face of the fixed works. '
                         'Greatest separation on the projected edge normals or the vertical. Positive values certify a gap. '
                         'Faces below the plinth are excluded. Distant pairs use the stated cap.',
        fixedWorksAssets=list(supports.ASSETS),fixedWorksStart=supports.CURB,fixedWorksCap=supports.LIMIT,
        serviceCourtsMethod='Sixth-circle civic houses, mutually in plan and against the rock, gallery, piers and corbels by per-face bounds in house axes. Minimum axes capped at 1.5 m for distant pairs.',
        serviceRoutesMethod="Orthogonal face bounds against each segment in the plane, 24 cm step allowance. Approach to each front door, not through it.",
        sixthStreet=service_street(),serviceYards=service_yards(),wallChambers=wall_chambers(),
        circles=rows,citadel=seventh_circle()),indent=2)+'\n')
