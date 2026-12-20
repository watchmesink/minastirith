"""Explorer's index in world metres. East is +x, south is +z.

In the Citadel use the silhouettes of actual assemblies. For the houses
use wall lines and the upper returns instead of the eaves, so the stepped
street frontage and passages can be read at the scale of a whole circle.
"""
import json
from math import cos, pi, sin
from pathlib import Path


def outline(points):
    xy=sorted(set((round(x,2),round(z,2)) for x,y,z in points))

    def half(vertices):
        result=[]
        for x,z in vertices:
            while len(result)>1:
                (a,b),(c,d)=result[-2:]
                if (c-a)*(z-b)>(x-a)*(d-b)+.0001:break
                result.pop()
            result.append((x,z))
        return result[:-1]

    return half(xy)+half(reversed(xy))


def place(batch, name, part, *args, **kwargs):
    start=len(batch.v)
    batch.append(part,*args,**kwargs)
    if not hasattr(batch,'plan'):batch.plan={}
    batch.plan.setdefault(name,[]).append(outline(batch.v[start:]))


def defences(surface):
    """Footprints for the interactive plan, projected from the builders."""
    import circles as c
    import defences as works
    import hill

    def point(x,z):return [round(x,3),round(z,3)]
    def on_wall(r,a,u,v):
        return point((r+v)*cos(a)+u*sin(a),(r+v)*sin(a)-u*cos(a))
    radius=c.RADII[0]
    flanks=[[on_wall(radius,side*works.FLANK/radius,u,v)
             for u,v in works.flank_outline(.62)] for side in (-1,1)]
    drums=[]
    for i in range(1,6):
        for a in c.round_towers(i):
            r=c.RADII[i]+.6
            drums.append(dict(level=i+1,centre=on_wall(r,a,0,0),radius=4.2,
                              passage=[on_wall(r,a,u,works.PASSAGE) for u in (-4.2,4.2)]))
    tombs=[[*point(x,z),w,d,round(yaw,6)] for x,z,w,d,_,yaw in hill.tomb_footprints()]
    walls=[]
    for *_,(west,east,near,far) in hill.tomb_sites():
        side=1 if far>near else -1
        west+=hill.RIDGE_WALL/2
        east-=hill.RIDGE_WALL/2
        walls.append([point(west,hill.street_z(west)+side*hill.STREET_HALF),
                      point(west,far),point(east,far),
                      point(east,hill.street_z(east)+side*hill.STREET_HALF)])
    _,east,north,south=hill.WEST_ROCK
    for side,edge in ((-1,north),(1,south)):
        walls.append([point(hill.west_seat(surface,side),edge),point(east,edge),
                      point(east,side*hill.STREET_HALF)])
    return dict(flanks=flanks,drums=drums,tombs=tombs,ramparts=walls,
                stewards=point(*hill.STEWARDS[:2]))


def gather(layout,works,tower,record,surface):
    import circles as c
    import citadel, healing, loggias, masonry, rear, upper_way, wards
    from dwellings import STAIR_BAY
    import kindreds

    def box(x,z,w,d,yaw):
        return [round(x,3),round(z,3),round(w,3),round(d,3),round(yaw,6)]

    entries=[(a[0],a[2],b[0],b[2]) for i,name,a,b,*_ in wards.routes() if name in ('front','vacant')]

    def plot(p,index):
        x,_,z=p['position']
        k=p['level']
        w,d,f,s=p['kit'][:4] if 'kit' in p else (p['width'],p['depth'],0,None)
        data=dict(level=k+1,box=box(x,z,w,d,p['yaw']),floors=f,entry=entries[index])
        if f:
            data.update(roof=c.roof_section(w,d,f,s).form,raised=p.get('addedFloors',0),
                        height=round(c.kit_total_height(f,s,w,d),3))
        else:
            # Use the same opening as the recessed entrance on a silent court.
            data.update(height=round(kindreds.height(p['style']),3),court=[6.18 if w>17 else 5.71,
                        round(min(d-.9,max(2.61,d*.407)) if d>=6.2 else d-1.78,3)])
        if 'wing' in p:
            g=p['wing']
            data['wing']=[g['width'],g['depth'],g['floors']]
        if p.get('stairs'):data['stair']=[STAIR_BAY,2.33]
        return data

    def arc(radius,a,b,count=86):
        return [[round(radius*cos(t),2),round(radius*sin(t),2)]
                for t in (a+(b-a)*i/count for i in range(count+1))]

    def xy(radius,a):
        return [round(radius*cos(a),2),round(radius*sin(a),2)]

    def way(k):
        if k<5:
            f,_,_=c.ramp_angles(k+1)
            a=c.GATES[k+1]
            # Continue across the landing and through the next gate.
            return arc(c.ramp_radius(k+1),f,a)+[xy(c.RADII[k+1],a)]
        return [[round(v,2) for v in upper_way.plan(upper_way.LENGTH*j/80)[:2]] for j in range(81)]

    def polar(r,a,w,d,direction):
        return box(r*cos(a),r*sin(a),w,d,direction*pi*.5-a)

    sites=dict(works.plan,**tower.plan)
    wards6=[polar(r,a,24,9,f) for r,a,f,_ in healing.WARDS]
    ring=[dict(level=k+1,walk=round(c.street_radius(k),3),
               outer=c.outer_streets(k),climb=way(k),stores=[],spires=[]) for k in range(6)]
    for k in range(5):
        a,half=c.stair_angles(k)
        ring[k]['stair']=arc(c.stair_radius(k),a-half,a+half,42)
    lo,hi=c.level_arc(5)
    ring[5]['road']=[xy(c.street_radius(5)+upper_way.street_shift(t),t)
                     for t in (lo+(hi-lo)*i/210 for i in range(211))]
    ring[0]['lanes']=[[xy(r,a) for r in [c.street_radius(0),c.outer_streets(0)[0][0]]]
                      for a in c.LANES if abs(a)<=2.16]
    ring[0]['arches']=[box(x,z,p.width,p.depth,pi*.5-p.angle)
                       for p in wards.plan()[2] for x,_,z in [p.origin]]
    for k,a,r,w,d,_,_,side in [(*lot,1) for lot in masonry.service_courts()]+list(rear.yards(surface)):
        ring[k]['stores'].append(polar(r,a,w,d,side))
    import sixth_street
    ring[5]['annexes']=[[round(v,5) for v in yard.location] for yard in sixth_street.plan() if yard.storeys]
    for p in c.terrace_layout()[1]:
        x,_,z=p['position']
        ring[p['level']]['spires'].append(box(x,z,p['size'],p['size'],p['yaw']))
    for k in range(5):
        ring[k]['vaults']=[polar(bay.radius+bay.depth/2,bay.angle,bay.width,bay.depth,1)
                           for bay in loggias.ramp_bays(k+1)]
    path=citadel.ApproachPath()
    def bend(start,end):
        return [[round(u,3) for u in path.plan(start+(end-start)*j/105)[:2]] for j in range(106)]
    return dict(arc=c.ARC,tunnel=bend(0,path.covered),cut=bend(path.covered,path.length),
                homes=[plot(p,i) for i,p in enumerate(layout)],
                vacant=[plot(p,len(layout)+i) for i,p in enumerate(wards.plan()[1])],
                tiers=ring,sites=sites,wards=wards6,spur=c.SPUR_SECTIONS,defences=defences(surface),
                towers=[[round(p['position'][0],2),round(p['position'][2],2),p['radius']] for p in record['towers']],
                lane=record['royalPrecinct']['northLane'],
                prowWalk=[[round(x,3),round(z,3)] for x,_,z in citadel.prow_walk()])


def save(data):
    output=Path(__file__).with_name('ward-plan.json')
    fields=[]
    for key,value in data.items():
        rendered=('[\n    '+',\n    '.join(json.dumps(p,separators=(',',':')) for p in value)+'\n  ]'
                  if key in ('homes','vacant') else json.dumps(value,separators=(',',':')))
        fields.append(json.dumps(key)+': '+rendered)
    output.write_text('{\n  '+',\n  '.join(fields)+'\n}\n')
