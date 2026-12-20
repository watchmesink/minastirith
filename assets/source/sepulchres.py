"""The burial houses of Rath Dínen in street metres, with +Z towards the door.

The chamber of the Stewards, its porch, steps, dome and contents follow
The Return of the King V.4 and V.7. The plan, dimensions, stone orders and
lighting apertures are conjectural. No part of the pyre is present.
"""
from math import cos, sin, pi, tau

from citadel import arched_wall
from monuments import table
from tracery import leaf, wheel


def column(b,x,y,z,height,r,fluted=False):
    """A monolithic shaft with a slight swelling, neck, bell and square cap."""
    for level,h,span in ((0.,.39,2.77),(height/r-.36,.36,2.57)):
        b.box((x,y+(level+h*.5)*r,z),(span*r,h*r,span*r),'marble')
    top=height/r
    profile=((.35,1.30),(.53,1.30),(.711,1.102),(.79,1.19),(.95,1.19),
             (1.07,1.),(top*.29,1.014),(top-1.6,.836),(top-1.57,.96),
             (top-1.39,.96),(top-1.32,.83),(top-.68,1.118),(top-.59,1.197),(top-.31,1.197))
    count=36 if fluted else 12
    last=None
    for k,(h,radius) in enumerate(profile):
        ring=[]
        for i in range(count):
            a=tau*i/count
            d=r*radius
            if fluted and 5<=k<=7 and i%3:d*=.923
            ring.append((x+d*cos(a),y+h*r,z+d*sin(a)))
        if last:
            for i in range(count):
                shade=.943 if not fluted or k not in (6,7) or i%3!=2 else .849
                b.quad(last[i-1],ring[i-1],ring[i],last[i],'statuary',shade)
        last=ring


def stairs(b,z,deck,n,tread,width):
    """The uppermost tread stops just short of the deep porch slab."""
    rise=deck/n
    for j in range(n):
        h=deck-rise*j
        w=width+j*.107
        b.box((0,(h-.174)*.5,z+tread*(j+.5)),(w,h+.096,tread+.003),'trim',shade=.884)
        b.box((0,h-.043,z+tread*(j+.5)+.013),(w+.074,.086,tread+.036),'marble',shade=.96)


def arch_order(b,x,y,z,r,spring,large=False):
    """Two orders, with returned jambs and separately jointed wedge stones."""
    scale=1.28 if large else 1.
    b.arch((x,y+spring,z+.038),r*2,0,.137*scale,.24,0,'marble',18)
    for j in range(17):
        a,u=(j+.017)*pi/17,(j+.983)*pi/17
        inner=r+.119*scale
        outer=r+(.685 if j==8 else .487)*scale
        face=(.48 if j==8 else .307+.016*(j%3))*scale
        def point(d,t,w):return (x+d*cos(t),y+spring+d*sin(t),z+w)
        p,q=([point(inner,a,w),point(outer,a,w),point(outer,u,w),point(inner,u,w)]
             for w in (-.019,face))
        b.face(q,'marble',.85+.043*(j%4))
        for k in range(4):
            b.quad(p[k-1],p[k],q[k],q[k-1],'trim',.891)
    for side in (-1,1):
        a=x+side*(r+.296*scale)
        b.box((a,y+spring*.5,z+.042),(.58*scale,spring,.292),'trim')
        b.box((a,y+spring-.098,z+.197),(.717*scale,.206,.647*scale),'marble')
        column(b,a,y,z+.331*scale,spring-.182,.184*scale,large)
    b.box((x,y+.033,z+.081),(2*r+.14,.079,.53),'marble')


def panels(b,x,z,deck,w,h,n):
    """A recessed blind arcade. Build the order in front of the bearing wall."""
    bay=w/n
    spring=min(h*.715,h-bay*.5-.59)
    for i in range(n+1):
        u=x+(i-.5*n)*bay
        b.box((u,deck+spring*.5,z+.083),(.429,spring,.245),'trim')
        b.box((u,deck+spring-.032,z+.16),(.621,.204,.407),'marble')
        b.box((u,deck+.213,z+.128),(.673,.441,.37),'trim')
        if i<n:
            b.arch((u+bay*.5,deck+spring,z+.094),bay-.43,0,.213,.233,0,'trim',9)
    b.box((x,deck+.148,z+.072),(w+.57,.256,.198),'trim')


def hood(b,z,deck,height,w,reach,positions):
    """Columns carry the entire entablature, raking cornice and stone pediment."""
    top=deck+height
    for x in positions:
        column(b,x,deck,z+reach-.73,height-.705,.462 if len(positions)>4 else .551,True)
    for y,h,over,mat in ((-.682,.251,.13,'marble'),(-.442,.36,.19,'trim'),
                         (-.12,.166,.359,'marble'),(.044,.109,.42,'trim')):
        b.box((0,top+y+h/2,z+reach*.49),(w+over*2,h,reach+over),mat)
    half=w*.5+.35
    rise=2.46 if len(positions)>4 else 2.26
    base=top+.147
    front,back=z+reach+.033,z-.06
    profile=[(-half,base),(half,base),(0,base+rise)]
    b.face([(x,h,front) for x,h in profile],'trim',.864)
    b.face([(x,h,back) for x,h in reversed(profile)],'stone',.873)
    for side in (-1,1):
        p=(0,base+rise+.12,front+.17)
        q=(side*half,base+.075,front+.17)
        roof=[p,q,(q[0],q[1],back),(0,p[1],back)]
        if side<0:roof.reverse()
        b.face(roof,'roof')
        for off,wide in ((-.11,.182),(.056,.118)):
            b.tube((0,base+rise+off,front+.127),(q[0],base+off,front+.127),wide,wide,'marble',8)
    wheel(b,0,base+.91,front-.048,.783)
    count=round(w/.573)
    for k in range(count):
        x=((k+.5)/count-.5)*w
        b.box((x,top-.199,front+.018),(.167,.216,.318),'marble')


def crown(b,base,radius,rise,n,*,open_below=False):
    """A pale stone dome with recessed joints, ribs and a weather cap.
    Interior and exterior spring from the same drum. The inner shell
    actually curves up from the top of the clerestory.
    """
    count=n*4
    steps=16 if open_below else 11
    def at(j,k,d=0.):
        a=tau*(j+.5*count/n)/count
        u=1.507*k/steps
        r=(radius+d)*cos(u)
        return (r*cos(a),base+(rise+d)*sin(u),r*sin(a))
    for j in range(count):
        for k in range(steps):
            face=[at(j,k),at(j,k+1),at(j+1,k+1),at(j+1,k)]
            tone=.896+.021*((j//4*17+k//3)%5)
            b.face(face,'statuary',(tone*.951,tone*.984,tone,1.))
            if open_below:
                face=[at(j,k,-.65),at(j+1,k,-.65),at(j+1,k+1,-.65),at(j,k+1,-.65)]
                b.face(face,'statuary',.691+.04*((j//4)%4))
            if j%4==0:
                b.tube(at(j,k,.017),at(j,k+1,.017),.118-.055*k/steps,.118-.055*(k+1)/steps,
                       'marble',6,.933)
            if open_below and j%8==0:
                b.tube(at(j,k,-.712),at(j,k+1,-.712),.14,.134,'marble',7,.878)
    apex=base+rise
    if open_below:
        b.tube((0,apex-.987,0),(0,apex-.586,0),radius*.079,radius*.123,'marble',n)
    b.tube((0,apex-.146,0),(0,apex+.059,0),radius*.124,radius*.103,'marble',n)
    b.tube((0,apex+.044,0),(0,apex+.211,0),.253,.187,'patina',n)
    b.tube((0,apex+.21,0),(0,apex+.954,0),.157,.034,'trim',8)


def drum(kit,b,base,r,h,n,rise,*,open_below=False):
    """Deep arched clerestory lights, blind in the lesser houses."""
    depth=.71 if open_below else .44
    outer=r*cos(pi/n)
    bay=2*r*sin(pi/n)
    width=min(bay*.596,h*.521)
    spring=h-width*.5-.384
    for k in range(n):
        a=k*tau/n
        sector=kit.Batch()
        arched_wall(sector,kit.transform,(0,0,0),0,bay,h,depth,width,spring,
                    'trim',.312,8,soffit='marble')
        sector.arch((0,spring,.06),width,0,.122,.215,0,'marble',8)
        sector.box((0,.273,.023),(width+.457,.113,.36),'marble')
        if not open_below:
            sector.box((0,h*.5,-depth+.032),(width+.034,h-.173,.117),'dark',shade=.54)
        else:
            for side in (-1,1):
                sector.tube((side*width*.268,.311,-.185),
                            (side*width*.268,spring+width*.425,-.185),.029,.025,'patina',6)
        b.append(sector,(outer*sin(a),base,outer*cos(a)),a)
        x,z=r*sin(a+pi/n),r*cos(a+pi/n)
        b.tube((x,base,z),(x,base+h-.08,z),.129,.105,'marble',8)
    if not open_below:
        b.tube((0,base-.17,0),(0,base+.111,0),r+.38,r+.21,'trim',n*2)
    # Ring courses leave a continuous light well over the open chamber.
    for j in range(n*2):
        def p(k,d,y):return d*sin(k*pi/n),base+y,d*cos(k*pi/n)
        courses=[[(r-.85,h-.115),(r+.03,h-.115),(r+.227,h+.063),
                  (r+.227,h+.192),(r-.85,h+.192)]]
        if open_below:
            courses.append([(r-.94,-.157),(r+.24,-.157),(r+.24,.105),
                            (r-.94,.105),(r-1.024,-.006)])
        for ring in courses:
            for k in range(len(ring)):
                b.quad(p(j,*ring[k-1]),p(j+1,*ring[k-1]),p(j+1,*ring[k]),p(j,*ring[k]),
                       'marble' if k!=2 else 'trim',.949)
    crown(b,base+h+.16,r*1.013,rise,n,open_below=open_below)


def surround(b,w,d,deck,height,*,hollow=False):
    """Receding string courses beneath the parapet and a battered plinth."""
    for level,h,extra in ((deck,.176,.136),(deck+.142,.154,.081),
                         (deck+height-.331,.168,.104),(deck+height-.171,.206,.352),
                         (deck+height+.021,.278,.476),(deck+height+.294,.122,.519)):
        if not hollow and level>deck+height-.19:
            b.box((0,level+h*.5,0),(w+2*extra,h,d+2*extra),'trim')
            continue
        for side in (-1,1):
            z=side*(d*.5+extra*.5-.132)
            if level>=deck+.3 or side<0:
                b.box((0,level+h*.5,z),(w+2*extra,h,extra+.264),'trim')
            elif w<20:
                gap=2.58
                width=w/2+extra-gap
                b.box((gap+width/2,level+h*.5,z),(width,h,extra+.264),'trim')
                b.box((-gap-width/2,level+h*.5,z),(width,h,extra+.264),'trim')
            b.box((side*(w*.5+extra*.5-.13),level+h*.5,0),(extra+.26,h,d-.515),'trim')


def podium(b,w,d,deck,extension,width,steps):
    front=d*.5+extension
    for level,h,lap,mat in ((-.827,deck+.654,.312,'stone'),(deck-.239,.14,.369,'trim'),
                            (deck-.105,.105,.414,'marble')):
        rear=-d*.5-lap
        nose=front+lap-.414
        b.box((0,level+h*.5,(rear+nose)*.5),(w+2*lap,h,nose-rear),mat)
    stairs(b,front,deck,steps,.333,width)


# Width, rise, height of the lantern and order around its circumference.
# Older low roofs alternate with taller, more slender drums. They are
# individual study choices, with no sequence of kings assigned to them.
ROOFS=((.335,.89,2.14,12),(.276,1.21,1.94,10),(.367,.772,2.53,14),
       (.341,1.045,1.83,12),(.322,1.178,2.33,12),(.356,.713,2.043,10))


def memorial(b,x,y,z,width,height,number):
    """Recessed field edged with a cable moulding, raised palm or stone wheel."""
    r=width*.363
    up=height-r-.182
    b.box((x,y+height*.5,z+.068),(width,height,.172),'trim',shade=.884)
    b.box((x,y+height*.486,z+.149),(width-.33,height-.481,.08),'marble',shade=.729)
    b.arch((x,y+up,z+.192),2*r,.0,.144,.123,0,'marble',14)
    for sign in (-1,1):
        u=x+sign*(r+.069)
        b.box((u,y+up*.5,z+.197),(.114,up,.146),'marble')
        b.box((u,y+up-.106,z+.233),(.197,.212,.162),'trim')
    for h in (.172,.374):
        b.box((x,y+h,z+.201),(width-.238,.097,.171),'trim')
    if number%2==0:
        wheel(b,x,y+up-.746,z+.169,r*.617)
    # No names or dates can be assigned to these smaller houses.
    sprig(b,x,y+.713,z+.188,r,y+up-(1.811 if number%2==0 else .024))


def sprig(b,x,bottom,z,r,top):
    """Run the raised midrib to a curved point on each stone leaf."""
    length=top-bottom
    b.tube((x,bottom,z),(x,top,z),.043,.014,'statuary',10)
    for sign in (-1,1):
        for k in range(5):
            t=(k+.5)/6
            a=bottom+t*length
            reach=r*(.479+.24*sin(t*pi))
            last=None
            for j in range(11):
                u=.006+.988*j/10
                mass=sin(u*pi)**.764
                mid=x+sign*reach*u
                level=a+length*(.198*u+.021*sin(u*tau))
                row=[]
                for v in (-1.,-.39,0.,.39,1.):
                    h=mass*(.112-.057*abs(v)-.036*abs(v)**.3)
                    row.append((mid-v*.046*sign*mass,level+v*mass*min(.117,length*.044),
                                z+h+.019-.05*abs(v)**4))
                if sign<0:row.reverse()
                if last:
                    for i in range(4):
                        b.quad(last[i],row[i],row[i+1],last[i+1],'statuary',.856+.051*i)
                last=row


def rear(b,w,d,deck,h,count):
    order=type(b)()
    panels(order,0,0,deck,w-.914,h,count)
    b.append(order,(0,0,-d*.5),pi)


def tomb(kit,w,d,h,number):
    b=kit.Batch()
    deck=.674 if number%2 else .81
    front=d*.5
    podium(b,w,d,deck,.683,4.14+.23*(number%3),4 if number%2 else 5)
    r=1.135+.09*(number%3)
    spring=2.882+.145*(number%2)
    recess=1.44
    b.box((0,deck+h*.5,-recess*.5),(w,h,d-recess),'stone')
    arched_wall(b,kit.transform,(0,deck,front),0,w,h,recess,r*2,spring,soffit='trim')
    leaf(b,kit.transform,(0,deck,front),0,spring,r,1.14,fan=False,shade=.743)
    arch_order(b,0,deck,front,r,spring)
    for side in (-1,1):
        x=side*(w*.25+.62)
        memorial(b,x,deck+.213,front,w*.25,h*.831,number)
        # The order returns around each side, with a different rhythm on the wider fronts.
        order=kit.Batch()
        panels(order,0,0,deck,d-.886,h,4 if number in (2,4,5) else 3)
        b.append(order,(side*w*.5,0,0),side*pi/2)
    rear(b,w,d,deck,h,3)
    surround(b,w,d,deck,h)
    ratio,pitch,lantern,n=ROOFS[number]
    radius=ratio*min(w,d)
    top=deck+h+.405
    if number in (1,4):
        b.box((0,top+.38,0),(w*.811,.768,d*.739),'stone')
        b.box((0,top+.765,0),(w*.842,.163,d*.767),'trim')
        top+=.836
    drum(kit,b,top,radius,lantern,n,radius*pitch)
    return b


def kings(kit,w,d,h):
    b=kit.Batch()
    deck=1.036
    front=d/2
    podium(b,w,d,deck,4.35,w*.785,6)
    depth=1.63
    b.box((0,deck+h*.5,-depth*.5),(w,h,d-depth),'stone')
    for k in (-1,0,1):
        x=k*w/3
        r,spring=(1.74,4.11) if not k else (1.203,3.126)
        arched_wall(b,kit.transform,(x,deck,front),0,w/3,h,depth,r*2,spring,soffit='marble')
        leaf(b,kit.transform,(x,deck,front),0,spring,r,1.11,fan=False,shade=.797)
        arch_order(b,x,deck,front,r,spring,not k)
    for sign in (-1,1):
        side=kit.Batch()
        panels(side,0,0,deck,d-.91,h,4)
        b.append(side,(sign*w/2,0,0),sign*pi/2)
    # Leave a wider central bay before the principal arch.
    hood(b,front,deck,h,w-.608,4.,[-10.43,-7.41,-4.43,-1.84,1.84,4.43,7.41,10.43])
    rear(b,w,d,deck,h,5)
    surround(b,w,d,deck,h)
    top=deck+h+.39
    b.box((0,top+.46,0),(w*.692,1.06,11.02),'stone')
    b.box((0,top+1.,0),(w*.716,.249,11.43),'trim')
    drum(kit,b,top+1.113,5.08,2.64,16,3.89)
    return b


def transition(b,w,d,deck,r,base):
    """A square wall turning into a circular drum above the chamber."""
    n=64
    def at(j,t):
        a=tau*j/n
        x,z=cos(a),sin(a)
        width=min((w/2-1.024)/max(abs(x),.001),(d/2-1.024)/max(abs(z),.001))
        dist=width+(r-width)*(1.-cos(.5*pi*t))
        return (dist*x,deck+(base-deck)*sin(t*pi/2),dist*z)
    for j in range(n):
        for k in range(6):
            a,c=k/6,(k+1)/6
            b.quad(at(j,a),at(j+1,a),at(j+1,c),at(j,c),'statuary',.837-.032*(k%2))
            if j%8==4:b.tube(at(j,a),at(j,c),.157,.159,'marble',8)
        ray=tau*j/n
        other=tau*(j+1)/n
        def top(a,edge):
            x,z=cos(a),sin(a)
            outer=min((w/2-.271)/max(abs(x),.001),(d/2-.271)/max(abs(z),.001))
            return (x*(outer if edge else r),base-.023,z*(outer if edge else r))
        b.quad(top(ray,0),top(other,0),top(other,1),top(ray,1),'trim')


def lining(b,left,right):
    """Join a marble dado between two shafts. A shallow order carries
    the springing line around the room, with the masonry still visible."""
    width=right-left
    x=(left+right)*.5
    b.box((x,.973,.057),(width,1.237,.173),'statuary',shade=.826)
    b.box((x,.986,.144),(width-.677,.938,.023),'marble',shade=.914)
    for level,height,reach,mat in ((.475,.053,.165,'marble'),(1.47,.051,.165,'marble'),
                                  (1.526,.031,.173,'basalt'),(1.578,.074,.222,'marble'),
                                  (1.628,.035,.245,'marble')):
        b.box((x,level,reach/2),(width,height,reach),mat)
    spring=4.49
    r=(width-.67)*.5
    b.arch((x,spring,.079),2*r,0,.172,.181,0,'statuary',18)
    b.arch((x,spring,.121),2*r+.132,0,.061,.163,0,'marble',18)
    for side in (-1,1):
        u=x+side*(r+.09)
        b.box((u,3.06,.067),(.182,2.875,.179),'statuary')
        b.box((u,spring-.072,.126),(.319,.154,.242),'marble')


def stewards(kit,w,d,h):
    """One open house at the head of the street, before the siege."""
    b=kit.Batch()
    floor=1.038
    front=d/2
    podium(b,w,d,floor,4.12,10.36,6)
    h-=.48
    r,spring=2.147,4.186
    reveal=1.041
    arched_wall(b,kit.transform,(0,floor,front),0,w,h,reveal,2*r,spring,steps=24,soffit='marble')
    arch_order(b,0,floor,front,r,spring,True)
    hood(b,front,floor,h,w-1.134,3.81,[-6.08,-2.712,2.712,6.08])
    # The open leaves turn into the room. Hinge straps, bolts, stiles
    # and frame are all visible from both sides of the threshold.
    for sign in (-1,1):
        x=sign*(r-.076)
        z=front-reveal-r*.5
        b.box((x,floor+spring*.5,z),(.136,spring,r),'wood')
        for j in range(9):
            b.box((x-sign*.079,floor+spring*.5,z+(j-4)*r/9),
                  (.058,spring-.08,r/9-.015),'wood',shade=.67+.072*(j%4))
        for level in (.197,1.131,2.893,3.974):
            b.box((x,floor+level,z),(.302,.163,r+.058),'metal')
            for k in range(-2,3):
                b.tube((x-sign*.15,floor+level,z+k*.391),(x-sign*.207,floor+level,z+k*.391),
                       .043,.032,'patina',7)
        b.box((x-sign*.114,floor+1.477,z-.849),(.203,.429,.117),'patina')
        b.box((sign*(w-reveal)*.5,floor+.5*h,0),(reveal,h,d-2*reveal),'stone')
        side=kit.Batch()
        panels(side,0,0,floor,d-.82,h,3)
        b.append(side,(sign*w/2,0,0),sign*pi/2)
    b.box((0,floor+h*.5,-front+reveal*.5),(w,h,reveal),'stone')
    # The apse of the chamber is blind. Set back the slab within the
    # marble order and carry the springing line around the side walls.
    back=-front+reveal
    b.box((0,floor+1.605,back+.041),(3.88,3.21,.14),'statuary',shade=.733)
    b.face([(1.89*cos(a*pi/32),floor+3.21+1.89*sin(a*pi/32),back+.111)
            for a in range(33)],'statuary',.733)
    arch_order(b,0,floor,back+.112,1.842,3.21)
    wheel(b,0,floor+3.777,back+.082,.783)
    sprig(b,0,floor+.564,back+.12,1.351,floor+2.945)
    for sign in (-1,1):
        for base,size,over in ((0.,.291,.209),(.279,.112,.279),(6.336,.27,.325),
                               (6.59,.102,.492)):
            mid=floor+base+size/2
            b.box((sign*(w*.5-reveal),mid,0),(2*over,size,d-2*reveal),'trim')
            if sign<0 or base>1.:
                b.box((0,mid,-sign*back),(w-2*reveal,size,2*over),'trim')
    # Four corner responds and engaged shafts around a clear central nave.
    bays=(-5.53,-2.87,0.,2.87,5.53)
    side_wall=kit.Batch()
    for left,right in zip(bays,bays[1:]):
        lining(side_wall,left,right)
    end_wall=kit.Batch()
    lining(end_wall,-5.43,-3.293)
    lining(end_wall,3.293,5.43)
    for sign in (-1,1):
        b.append(side_wall,(sign*(w*.5-reveal),floor,0),-sign*pi/2)
        b.append(end_wall,(0,floor,-sign*back),pi if sign>0 else 0)
        for z in bays:
            column(b,sign*(w*.5-1.26),floor,z,6.573,.311)
        for x in (-5.43,-3.293,3.293,5.43):
            column(b,x,floor,sign*(front-1.268),6.573,.292)
        for z in (-4.105,-1.62,.406,2.421,4.33):
            j=round(z+.5)
            bier=kit.Batch()
            table(bier,j+sign,empty=sign<0 and z>4)
            b.append(bier,(sign*3.93,floor,z),-sign*pi/2)
        for x in (1.76,1.936):
            b.box((sign*x,floor+.001,0),(.061,.007,11.93),'basalt')
    rear(b,w,d,floor,h,3)
    surround(b,w,d,floor,h,hollow=True)
    drum_y=floor+h+.381
    transition(b,w,d,floor+6.414,5.14,drum_y)
    drum(kit,b,drum_y,5.907,3.1,16,6.35,open_below=True)
    return b
