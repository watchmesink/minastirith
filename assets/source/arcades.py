"""Cross-lane vaults in the widest circle.

Book V.1 mentions arched streets on the descent to Rath Celerdain. The
locations, scale and use of upper rooms as galleries are conjectural.
A bridge can only rest on a pair of facing, party-wall gables. All
occupied floors and windows belong to the houses, never to the bridges.
"""
from math import sin, cos, pi
from dataclasses import dataclass
import circles as c
from citadel import arched_wall


@dataclass(frozen=True)
class Crossing:
    angle: float
    row: str
    radius: float
    centre: float
    width: float
    depth: float
    span: float
    deck: float
    upper: int
    index: int
    ends: tuple

    @property
    def height(self):
        return self.deck+(.92 if self.upper==0 else 4.38)

    @property
    def origin(self):
        a=self.angle
        return (self.radius*cos(a)+self.centre*sin(a),0,
                self.radius*sin(a)-self.centre*cos(a))


def cheeks(houses,row,a,radius,depth):
    """Find the two extreme bearing positions along a thick wall, in
    coordinates transverse to the lane. The two gables are not parallel.
    """
    ends=[]
    facing=1 if row=='mid_out' else -1
    for s in (-1,1):
        group=[(i,p) for i,p in enumerate(houses)
               if p['row']==row and 0<(a-p['angle'])*s<.061]
        if not group:return []
        i,p=min(group,key=lambda t:abs(t[1]['angle']-a))
        x,_,z=p['position']
        w,d=p['kit'][:2]
        # Local x at this gable, projected onto the lane cross-section.
        side=-facing*s
        delta=a-p['angle']
        u=side*w*.5*facing
        # In the local frame the radial component to a point (q,r) in
        # the lane is q*sin(delta)+r*cos(delta).
        def hit(r):
            return (u+r*sin(delta))/cos(delta)
        base=x*cos(p['angle'])+z*sin(p['angle'])
        corners=[radius+offset*depth*.5 for offset in (-1,1)]
        for r in corners:
            along=hit(r)*sin(delta)+r*cos(delta)-base
            if abs(along)>d*.5-.53:return []
        ends.append((i,side,hit(radius),max(s*hit(r) for r in corners)))
    return ends


def layout(houses):
    """Return a deterministic schedule and reserve only the affected
    openings. Keep all the windows above a projecting gallery.
    """
    out=[]
    for a in c.LANES:
        if abs(a)>2.04:continue
        for row,radius in [('mid_in',275.1),('mid_out',286.44)]:
            index=len(out)
            upper=(1,0,2,1,0,1,2)[index%7]
            depth=(1.24,3.31,3.82)[upper]
            ends=cheeks(houses,row,a,radius,depth)
            if not ends:continue
            left,right=ends
            gap=right[2]-left[2]
            if gap<6.91 or gap>11.32:continue
            # The buttresses meet the ends of the neighbouring houses.
            # The middle path has at least five metres of clearance.
            centre=(right[3]-left[3])/2
            width=left[3]+right[3]+.23
            span=gap-1.948
            deck=c.GROUND+(1 if span<6.94 else 2)*c.STOREY
            if min(c.kit_height(houses[i]['kit'][2]) for i,*_ in ends)<deck+4.52:
                upper=0
            cross=Crossing(a,row,radius,centre,width,depth,span,deck,upper,index,tuple(ends))
            for i,side,_,_ in ends:
                old=list(houses[i]['sillLimits'])
                j=int(side>0)
                old[j]=max(old[j],round(cross.height+.31,3))
                houses[i]['sillLimits']=tuple(old)
            out.append(cross)
    return out


def bridge(kit,p,detail=True):
    """A through vault. The two fronts share the same curved soffit and
    springing. The roof of an enclosed link never clips a neighbour's eaves.
    """
    from street import lantern
    b=kit.Batch()
    w,d,h=p.width,p.depth,p.deck
    r=p.span/2
    spring=h-.91-r
    arched_wall(b,kit.transform,(0,-.06,d/2),0,w,h+.05,d,2*r,spring+.06,
                'stone',0,20)
    b.box((0,h-.061,0),(w,.193,d+.34),'paving')
    for s in (-1,1):
        z=s*d/2
        if detail:
            for delta,lip,reach in [(0,.423,.219),(.434,.124,.301)]:
                b.arch((0,spring,z+.042*s),p.span+2*delta,0,lip,reach,0,'trim',20)
            # Alternate light and dark stones and a slightly proud key.
            for j in range(17):
                def at(i,over):
                    a=pi*i/17
                    return (r+over)*cos(a),spring+(r+over)*sin(a),z+s*.163
                pts=[at(j+.025,.013),at(j+.025,.411),at(j+.975,.411),at(j+.975,.013)]
                b.face(pts[::s],'trim',.736+.061*((j+p.index*2)%6))
            b.box((0,h-.621,z+s*.113),(.635,.659,.32),'trim')
            for side in (-1,1):
                x=side*(r+.418)
                for i in (-1,1):
                    b.tube((x+i*.159,.529,z+s*.059),(x+i*.159,spring-.275,z+s*.059),
                           .146,.12,'trim',8)
                for y,width,dy in [(.243,.856,.496),(spring-.247,.824,.177),(spring-.079,.959,.163)]:
                    b.box((x,y,z+s*.077),(width,dy,.331),'trim',shade=.9)
        if not p.upper:
            b.box((0,h+.314,z-s*.119),(w,.704,.236),'stone')
            b.box((0,h+.769,z-s*.097),(w,.203,.317),'trim')
            continue
        # Low stone parapets between slender shafts.
        b.box((0,h+.424,z-s*.151),(w,.805,.302),'stone',shade=.9)
        b.box((0,h+.883,z-s*.14),(w,.132,.436),'trim')
        bays=round((w-.55)/(1.84 if p.upper==1 else 2.41))
        step=(w-.55)/bays
        for i in range(bays+1):
            x=(i-bays*.5)*step
            if p.upper==1:
                b.tube((x,h+.914,z-s*.146),(x,h+2.269,z-s*.146),.145,.116,'trim',9 if detail else 5)
                if i<bays:
                    arched_wall(b,kit.transform,(x+step/2,h+2.271,z+s*.015),
                                0,step,1.22,.335,step-.239,.095,'stone',0,8)
                if detail:
                    for y,dy,dx in [(.997,.087,.41),(2.215,.142,.379),(2.311,.088,.426)]:
                        b.box((x,h+y,z-s*.138),(dx,dy,dx),'trim')
                    if i<bays:
                        b.arch((x+step/2,h+2.366,z+.026*s),step-.239,0,.116,.15,0,'trim',8)
            else:
                b.box((x,h+2.164,z-s*.151),(.293,2.47,.273),'wood')
                if detail:
                    for side in (-1,1):
                        if i==0 and side<0 or i==bays and side>0:continue
                        b.tube((x,h+2.58,z-s*.139),(x+.702*side,h+3.339,z-s*.139),.083,.094,'wood',5)
                    for y in (1.013,3.271):
                        b.box((x,h+y,z-s*.139),(.344,.12,.316),'metal')
        if p.upper==2:b.box((0,h+3.418,z-s*.122),(w,.213,.362),'wood')
        if detail:
            for i in range(bays):
                b.box(((i+.5-bays*.5)*step,h-.251,z+s*.073),(.256,.344,.364),'trim')
    if p.upper:
        # Two-sided pitch along the passage. The high ends sit in the
        # gables, with the slate projecting over the loggia on either side.
        roof='roof' if p.upper==1 else 'roof_warm'
        b.box((0,h+3.517,0),(w,.147,d+.532),'wood')
        for s in (-1,1):
            u,z=w/2,s*(d/2+.387)
            points=[(-u,h+3.559,z),(u,h+3.559,z),(u,h+4.31,0),(-u,h+4.31,0)]
            b.face(points[::s],roof)
            b.box((0,h+3.518,z),(w,.156,.124),'trim')
            if detail:
                for j in range(9):
                    x=(j-4)*w/9
                    b.tube((x,h+3.35,z-s*.513),(x,h+3.475,z),.062,.063,'wood',5)
        b.box((0,h+4.319,0),(w,.118,.195),roof)
        for i,side,x,_ in p.ends:
            direction=1 if x<p.centre else -1
            u=x-p.centre
            b.box((u+.046*direction,h+1.27,0),(.164,2.48,1.42),'wood',shade=.715)
            if detail:
                for s in (-1,1):
                    b.box((u+.14*direction,h+1.31,s*.79),(.282,2.62,.189),'trim')
                b.box((u+.12*direction,h+2.64,0),(.318,.225,1.89),'trim')
                b.box((u+.157*direction,h+1.191,.453),(.122,.142,.091),'gold')
    if detail:
        # Hang one light clear of all traffic, even on the lower bridges.
        y=h-1.641
        b.tube((0,y+.299,0),(0,h-.873,0),.031,.028,'metal',6)
        lantern(b,0,y,0,.21,p.index%3==1)
    return b
