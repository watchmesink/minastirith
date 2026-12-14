"""House roofs. The street is along local +z. All heights start at the wall head.

A single section drives the near model, the smaller silhouette, contact with
neighbouring windows, smoke and the flight mesh. The individual roofs and
their construction are inferred. The narrow conical and stepped heads take
their cue from the early drawing of the white city.
"""
from dataclasses import dataclass
from functools import lru_cache
from math import cos, hypot, pi, sin
from random import Random

from street import CLAY


@dataclass(frozen=True)
class Section:
    form: str
    rise: float
    tone: float
    warm: bool
    variant: int
    stack: tuple | None

    @property
    def height(self):
        return max(self.rise, self.stack[1] if self.stack else 0.)


@lru_cache(maxsize=None)
def section(w, d, floors, style, kind):
    # Stable even when the houses are generated in a different order.
    rng=Random(round(w*1000)*131071+round(d*1000)*173+floors*941+style*127)
    variant=rng.randrange(4096)
    tone=rng.uniform(.63,1.21)
    warm=rng.random()<.116
    stack=None
    if kind=='hip':
        form='hip'
        if w>=9.3 and d>=6.1 and variant%5==1:
            form='paired'
        elif w>d*1.04 and variant%4:
            form='across'
        elif variant%7 in (0,1,3):
            form='gable'
        elif variant%5==4:
            form='hipped-gable'
        span=w*.5 if form=='paired' else (w if 'gable' in form else min(w,d))
        rise=min(6.29,span*rng.uniform(.35,.594))+.377
        if floors>=3 and w>=6.8:
            stack=(w*(.23 if form!='paired' else .31),rise+rng.uniform(.44,1.15),-d*.174)
    elif kind in ('dome','turret'):
        form=rng.choice(('round','drum','drum','loggia','lantern','lantern') if kind=='dome'
                        else ('square','square','round','loft','loft','drum'))
        rise={'drum':min(w,d)*.244+3.48, 'lantern':rng.uniform(4.31,6.29),
              'round':rng.uniform(6.17,10.62),'square':rng.uniform(5.72,9.71),
              'loggia':4.44, 'loft':rng.uniform(4.21,6.38)}[form]
    else:
        form=rng.choice({'flat_dark':('slate','slate','slate','lantern','loft','walk'),
                         'flat_crenel':('screen','screen','walk','slate','loggia'),
                         'terrace':('walk','loggia','loggia','porch','porch')}[kind])
        rise={'walk':1.56,'screen':2.31,'slate':1.36,'loft':4.24,
              'lantern':4.91,'porch':3.18,'loggia':4.44}[form]
        if form not in ('lantern','loft','loggia') or w>7.7:
            stack=(-w*.287,rng.uniform(2.28,3.2),d*(.21 if form=='porch' else -.293 if form=='loggia' else -.215))
    return Section(form,rise,tone,warm,variant,stack)


def _slate(b, pts, mat, tone, along_x):
    # Place slate courses parallel to each eave even on the two hips.
    # World projection alone would turn one roof face through 90 degrees.
    i,j=(0,2) if along_x else (2,0)
    h0=min(p[1] for p in pts)
    bottom=next(p for p in pts if p[1]==h0)
    top=max(pts,key=lambda p:p[1])
    scale=hypot(top[j]-bottom[j],top[1]-h0)/(top[1]-h0)
    uv=[(p[i]*.48,(p[1]-h0)*scale*.48) for p in pts]
    b.face(pts,mat,tone,uv)


def _attic(b,x,z,base,span,rise,near,front=True):
    """Two lights in the masonry gable or a single one on a narrow house."""
    count=2 if span>5.4 and rise>2.37 else 1
    width=min(.66,span*.152,rise*.235)
    h=min(1.61,rise*.493)
    bottom=base+rise*.135
    for j in range(count):
        cx=x+(j-(count-1)*.5)*width*1.58
        left,right=cx-width/2,cx+width/2
        top=bottom+h
        spring=top-width*.53
        plane=z+(.049 if front else -.049)
        def point(u,y):
            return (u if front else 2*cx-u,y,plane)
        b.glazing([point(left,bottom),point(right,bottom),point(right,spring),
                   point(cx,top),point(left,spring)],False,.67)
        if near:
            b.box((cx,bottom-.055,plane),(width+.28,.12,.226),'trim')
            if front:
                for u in (left,right):
                    b.box((u,(bottom+spring)/2,z+.051),(.089,spring-bottom,.168),'trim')
                    b.tube((u,spring,z+.1),(cx,top+.014,z+.1),.072,.072,'trim',5)
    if near and front:
        b.box((x,base+.048,z+.053),(span,.148,.185),'trim')


def slate_cap(b,w,d,rise,form,mat,tone,near,rear=False,solid=False):
    hx=w*.5
    front=d*.5
    back=-d*.5
    y=.21
    across=form=='across'
    gable=form in ('gable','paired')
    clipped=form=='hipped-gable'
    p=[(-hx,y,back),(hx,y,back),(hx,y,front),(-hx,y,front)]
    if across:
        end=hx-min(.205*w,d*.36)
        lo,hi=((-end,y+rise,0),(end,y+rise,0))
        faces=([p[3],lo,p[0]],[lo,hi,p[1],p[0]],[p[1],hi,p[2]],[hi,lo,p[3],p[2]])
    else:
        cut=min(.249*d,w*.37)
        lo=(0,y+rise,back+(0 if gable else cut))
        hi=(0,y+rise,front+(0 if gable else -.46*cut if clipped else -cut))
        faces=([p[3],hi,lo,p[0]],[lo,p[1],p[0]],[lo,hi,p[2],p[1]],[p[2],hi,p[3]])
    for i,pts in enumerate(faces):
        if gable and i in (1,3):
            b.face(pts,'stone')
            if not solid and (i==3 or rear):
                _attic(b,0,pts[-1][2],y,w,rise,near,front=i==3)
        else:
            _slate(b,pts,mat,tone,i%2==1)
    # A thin dark bed under the slate reads at a grazing angle.
    b.box((0,y-.13,0),(w,.26,d),'wood' if near else mat,shade=.57)
    b.tube(lo,hi,.164,.164,'trim' if gable else mat,8 if near else 4,.84)
    if gable or near:
        for k,t in enumerate((lo,hi)):
            for e in (p[2*k],p[2*k+1]) if not across else (p[k],p[3-k]):
                width=.141 if gable else .065
                b.tube(e,t,width,width,'trim' if gable else 'metal',5 if near else 4,.89)
    if near and gable:
        b.box((0,y+rise-.18,front+.053),(.26,.46,.31),'trim')


def _dormer(b,x,front,base,span,rise,run,mat,near):
    # Box the cheek down into the underlying plane. The ridge ends inside
    # the slope, behind the window. Only the weather face receives glazing.
    half=span*.5
    spring=base+rise
    ridge=spring+span*.244
    back=front-run
    b.box((x,base+rise*.46,(front+back)*.5),(span,1.08*rise,run),'stone',shade=.88)
    for sign in (1,-1):
        e=x+sign*(half+.102)
        pts=[(e,spring,front+.14),(e,spring,back),(x,ridge,back),(x,ridge,front+.14)]
        if sign<0:pts.reverse()
        _slate(b,pts,mat,.76,False)
        # From the parapet the observer sees the underside of the eaves.
        # Return each exposed edge to a boarded soffit, including the
        # bargeboard beyond the triangular stone gable. Leave the ridge
        # open only where the two pitches meet one another.
        soffit=[(u,y-.107,z) for u,y,z in pts]
        b.face(soffit[::-1],'wood',.66)
        for j,p in enumerate(pts):
            k=(j+1)%4
            if p[0]==pts[k][0]==x:continue
            b.quad(p,soffit[j],soffit[k],pts[k],'metal',.79)
    b.face([(x-half,spring,front),(x+half,spring,front),(x,ridge,front)],'stone')
    b.face([(x+half,spring,back),(x-half,spring,back),(x,ridge,back)],'stone')
    a,c=x-.303*span,x+.303*span
    low=base+rise*.24
    b.glazing([(a,low,front+.043),(c,low,front+.043),(c,spring-.06,front+.043),
               (a,spring-.06,front+.043)],False,.64)
    if near:
        b.box((x,low-.068,front+.043),(span*.83,.136,.29),'trim')
        b.box((x,spring-.054,front+.048),(.79*span,.132,.165),'trim')
        for u in (a-.037,c+.037):
            b.box((u,.5*(low+spring)-.042,front+.058),(.104,spring-low-.041,.126),'trim')
        b.tube((x,ridge,front+.148),(x,ridge,back),.061,.061,'metal',6,.894)
        b.box((x,(low+spring)*.5,front+.09),(.084,spring-low,.108),'trim')
        for side in (-1,1):
            b.tube((x+side*(half+.102),spring,front+.137),(x,ridge,front+.137),.061,.061,'trim',4)


def pitched(b,w,d,s,near,solid,rear):
    form=s.form
    mat='roof_warm' if s.warm else 'roof'
    width=w/2 if form=='paired' else w
    single=type(b)()
    rise=s.rise-.374
    slate_cap(single,width,d+.362,rise,form,mat,s.tone,near,rear,solid)
    if form=='paired':
        for x in (-w*.25,w*.25):b.append(single,(x,0,.164))
        if near:b.box((0,.297,.164),(.168,.11,d+.414),'metal')
    else:b.append(single,(0,0,.164))
    if form in ('hip','across') and d>=5 and rise>2.15 and s.variant%3:
        run=(d+.362)*.5 if form=='across' else min(.249*(d+.362),w*.37)
        length=min(2.29,.765*run)
        front=d*.5+.345-run*.118
        span=min(1.83,w*.29,rise*.53)
        height=min(1.34,rise*(length/run-.206))
        base=.21+rise*.103
        if height>.72:
            two=form=='across' and w>=9.16 and s.variant%2
            for x in (-w*.18,w*.18) if two else (0,):
                _dormer(b,x,front,base,span,height,length,mat,near)
    if near:
        b.box((0,.178,d*.5+.326),(w,.093,.13),'metal')


def finial(b,x,z,top,near):
    b.tube((x,top-.69,z),(x,top,z),.113,.031,'trim',6 if near else 4)
    if near:
        b.tube((x,top-.576,z),(x,top-.444,z),.123,.209,'trim',8)
        b.tube((x,top-.449,z),(x,top-.314,z),.209,.103,'trim',8)


def _openings(b,x,z,w,d,y,h,near,solid):
    """Lights set between the quoins of an elevated stair or roof chamber."""
    b.box((x,y+h*.5,z),(w,h,d),'stone',shade=.94)
    if solid:return
    for length,r,yaw in ((w,d,0),(d,w,pi/2),(w,d,pi),(d,w,1.5*pi)):
        side=type(b)()
        count=1 if length<2.27 else 2 if length<3.84 else 3
        width=min(.69,length*.438/count)
        top=y+h*.868
        sill=top-min(1.83,.59*h)
        for j in range(count):
            u=(j-(count-1)*.5)*length*.731/count
            a,c=u-width/2,u+width/2
            span=width*.641
            side.glazing([(a,sill,.026),(c,sill,.026),(c,top-span,.026),
                          (u,top,.026),(a,top-span,.026)],False,.7)
            if near:
                side.box((u,sill-.057,.038),(width+.197,.11,.154),'trim')
                for v in (a,c):
                    side.tube((v,top-span,.046),(u,top+.04,.046),.076,.076,'trim',4)
                    side.box((v,(sill+top-span)*.5,.038),(.091,top-span-sill,.126),'trim')
        b.append(side,(x+sin(yaw)*r*.5,0,z+cos(yaw)*r*.5),yaw)


def _spire(b,x,z,base,top,r,material,near):
    """A four-sided cap meeting the corners of the masonry exactly."""
    for yaw in (0,pi/2,pi,pi*1.5):
        a=(x+r*(sin(yaw)-cos(yaw)),base,z+r*(cos(yaw)+sin(yaw)))
        c=(x+r*(sin(yaw)+cos(yaw)),base,z+r*(cos(yaw)-sin(yaw)))
        p=(x,top,z)
        _slate(b,[a,c,p],material,.86,abs(cos(yaw))>.5)
        if near:b.tube(a,p,.055,.039,'metal',4)


def watch(b,w,d,s,near,solid):
    m=min(w,d)
    upper=s.rise-.55
    width=min(m-1.34,m*.41+1.16)
    x=(w*.5-width*.5-.67)*(-1 if s.variant%2 else 1)
    z=(d*.5-width*.5-.68)*(-1 if s.variant%4 else 1)
    mat='roof_warm' if s.warm or s.variant%7==0 else 'roof'
    if s.form=='square':
        shoulder=upper-min(upper*.435,width*.79)
        _openings(b,x,z,width,width,.238,shoulder-.238,near,solid)
        b.box((x,shoulder-.084,z),(width+.262,.249,width+.262),'trim')
        if near:
            b.box((x,shoulder-2.9,z),(width+.143,.147,width+.143),'trim')
            for e in (-1,1):
                for f in (-1,1):
                    b.box((x+e*width*.462,shoulder*.5+.056,z+f*width*.462),
                          (.35,shoulder*.98,.35),'trim',shade=.88)
        _spire(b,x,z,shoulder,upper,width*.5+.218,mat,near)
    else:
        cone=s.form=='round'
        scallop=s.form=='drum'
        if not cone:
            x=z=0.
            if s.stack:x=w*.104
        r=min(width*.5,(w*.34 if not s.stack else w*.221),.321*d)
        shoulder=upper-(min(r*1.64,upper*.42) if cone else min(r*1.13,upper*.44))
        n=10 if cone else 12
        # A continuous drum with recessed leads between the small piers.
        b.tube((x,.203,z),(x,shoulder,z),r,r,'stone',n)
        if not solid:
            clear=r*cos(pi/n)
            width=2*r*sin(pi/n)
            for i in range(n):
                if cone and i%2:continue
                phi=(2*i+1)*pi/n
                band=type(b)()
                v=width*(.258 if cone or scallop else .328)
                top=shoulder-.327
                bottom=max(.91,top-(1.57 if cone else 1.17))
                band.glazing([(-v,bottom,.037),(v,bottom,.037),(v,top-v,.037),
                             (0,top,.037),(-v,top-v,.037)],False,.72)
                if near:
                    band.box((0,bottom-.058,.066),(v*2+.11,.121,.168),'trim')
                    for a in (-v,v):
                        band.tube((a,top-v,.074),(0,top+.024,.074),.056,.056,'trim',4)
                b.append(band,(x+clear*sin(phi),0,z+clear*cos(phi)),phi)
        # Use the same angular orientation as the circular shaft.
        b.tube((x,shoulder-.14,z),(x,shoulder+.06,z),r+.103,r+.212,'trim',n)
        if cone:
            b.tube((x,shoulder+.051,z),(x,shoulder+.28,z),r+.296,r*.89,mat,n,s.tone)
            b.tube((x,shoulder+.28,z),(x,upper,z),r*.89,.054,mat,n,s.tone)
            b.tube((x,shoulder-2.51,z),(x,shoulder-2.353,z),r+.102,r+.131,'trim',n)
        elif scallop:
            dome='patina' if s.variant%3 else 'roof_warm'
            count=7 if near else 4
            def lat(j):
                angle=j*pi*.5/count
                return (shoulder+.047+(upper-shoulder-.047)*sin(angle),
                        (r+.163)*cos(angle)+.029)
            for j in range(count):
                a,t=lat(j)
                c,u=lat(j+1)
                b.tube((x,a,z),(x,c,z),t,u,dome,n,s.tone)
                if near:
                    for k in range(0,n,2):
                        phi=k*2*pi/n
                        b.tube((x+t*sin(phi),a,z+t*cos(phi)),(x+u*sin(phi),c,z+u*cos(phi)),
                               .036,.036,'metal',4)
        else:
            b.tube((x,shoulder+.043,z),(x,upper,z),r+.254,.07,mat,n,s.tone)
    finial(b,x,z,s.rise,near)


def _loggia(b,w,d,s,near):
    # The rear shelter and street gallery leave the other end of the roof
    # clear for access, chimney and a little open court.
    porch=s.form=='porch'
    depth=min(d-1.29,d*(.393 if porch else .487))
    span=w-1.34
    z=(d-depth)*.5-.661
    if porch:z=-z
    x=0.
    if s.stack and not porch:
        # Even on the shortest lot keep a clear strip beside the flues.
        x=.098*w
        span-=2*x
    top=s.rise-(.15 if porch else 1.166)
    mat='roof_warm' if s.warm else 'roof'
    count=max(2,round(span/(2.211 if porch else 1.916)))
    pitch=(span-.34)/count
    for side in (-1,1):
        f=z+side*(depth-.292)*.5
        if side==-1:
            b.box((x,top*.5,f),(span,top,.286),'stone')
            continue
        for j in range(count+1):
            cx=x+(j-count*.5)*pitch
            b.box((cx,(top+.217)*.5,f),(.266,top-.217,.275),'wood' if porch else 'trim')
            if near and not porch:
                b.box((cx,top-.284-pitch*.5,f),(.397,.141,.409),'trim')
                if j<count:
                    b.arch((cx+pitch*.5,.38,f),pitch-.269,top-.663-pitch*.5,
                           .142,.25,steps=7)
        b.box((x,top-.094,f),(span,.197,.341),'wood' if porch else 'trim')
    if porch:
        b.box((x,top+.048,z),(span+.14,.204,depth+.14),mat,shade=s.tone)
        if near:
            for j in range(1,2*count):
                b.box((x+(j-count)*pitch*.5,top-.078,z),(.098,.145,depth+.372),'wood')
    else:
        canopy=type(b)()
        slate_cap(canopy,span+.276,depth+.286,s.rise-top-.374,'across',mat,s.tone,near)
        b.append(canopy,(x,top,z))


def _loft(b,w,d,s,near,solid):
    span=min(w*.494,w-1.37)
    depth=d-1.39
    x=w*.5-.681-span*.5
    z=0.
    pitch=min(.368*span,1.787)
    top=max(2.571,s.rise-.374-pitch)
    _openings(b,x,z,span,depth,.224,top-.224,near,solid)
    roof=type(b)()
    slate_cap(roof,span+.291,depth+.259,s.rise-top-.374,'gable','roof' if not s.warm else 'roof_warm',s.tone,near,solid=solid)
    b.append(roof,(x,top,z))


def terrace(b,w,d,s,near,solid):
    form=s.form
    dark=form in ('slate','square','loft') or form in ('round','lantern') and s.variant%3
    surface='roof' if dark else 'paving'
    b.box((0,.108,0),(w,.27,d),surface,shade=s.tone*.94)
    # Mitred in plan to avoid coplanar overlaps at the four corners.
    height=1.36 if form not in ('screen','walk') else (1.56 if form=='walk' else 1.254)
    cap=.129 if near else .0
    bar=.338
    half=.5*(height-cap+.163)
    for signed in (-1,1):
        z=(d-bar)*.5*signed
        b.box((0,half,z),(w,height-cap-.163,bar),'stone')
        x=(w-bar)*.5*signed
        b.box((x,half,0),(bar,height-cap-.163,d-2*bar),'stone')
        if near:
            b.box((0,height-cap*.5,z),(w,cap,.418),'trim')
            b.box((x,height-cap*.5,0),(.418,cap,d-.418),'trim')
    if form=='screen':
        count=max(2,round(w/2.16))
        for j in range(count):
            x=w*((j+.5)/count-.5)
            b.box((x,(height+2.19)*.5,d/2-.169),(w*.551/count,2.19-height,.338),'stone')
            b.box((x,2.25,d/2-.169),(w*.551/count+.104,.12,.445),'trim')
    if form in ('square','round','drum','lantern'):
        watch(b,w,d,s,near,solid)
    elif form in ('porch','loggia'):
        _loggia(b,w,d,s,near)
    elif form=='loft':
        _loft(b,w,d,s,near,solid)
    else:
        # The hatch and flue do not count as another habitable floor.
        x=w*.183
        z=d*(.169 if s.variant%2 else -.064)
        b.box((x,.357,z),(1.326,.24,1.806),'stone')
        b.box((x,.546,z),(1.183,.167,1.648),'wood',shade=.72)
        if near:
            for f in (-1,1):
                b.box((x,.65,z+f*.576),(1.157,.051,.092),'metal')
            b.tube((x+.452,.685,z-.18),(x+.452,.685,z+.11),.033,.033,'metal',5)
        if form=='walk' and near:
            for side in (-1,1):
                b.box((x+side*.79,.416,z),(.286,.394,1.926),'stone',shade=.79)
                b.box((x+side*.79,.669,z),(.31,.144,2.06),'trim')


def stack(b,s,near):
    x,y,z=s.stack
    # Start below the bed of the slate. At the ridge include a flashing,
    # flaunching and a soot-darkened lip around each flue.
    b.box((x,y*.5-.281,z),(.804,y-.562,.681),'stone',shade=.75)
    b.box((x,y-.609,z),(1.023,.17,.871),'trim',shade=.83)
    if near:
        b.box((x,y-.846,z),(.927,.118,.774),'trim',shade=.71)
        for side in (-1,1):
            q=x+side*.21
            tint=CLAY if s.warm or s.variant%2 else (.317,.262,.212,1.)
            b.tube((q,y-.524,z),(q,y-.063,z),.165,.146,'hide',8,tint)
            b.tube((q,y-.105,z),(q,y-.024,z),.183,.173,'hide',8,tint)
            b.tube((q,y-.026,z),(q,y,z),.139,.139,'dark',8,.39)
    else:
        b.box((x,y-.271,z),(.681,.542,.288),'roof_warm',shade=.68)


def build(b,w,d,h,s,near,solid=False,rear=False):
    top=type(b)()
    if s.form in ('hip','across','paired','gable','hipped-gable'):
        pitched(top,w,d,s,near,solid,rear)
    else:
        terrace(top,w,d,s,near,solid)
    if s.stack:stack(top,s,near)
    b.append(top,(0,h,0))
