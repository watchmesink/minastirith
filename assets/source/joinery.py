"""Street signs and linen on the upper railings. All motifs are inferred."""
from math import cos, hypot, pi, sin, tau


def window_shades(b,x,y,z,width,top,style,edges):
    """Street shutters leave the arched fanlight above them uncovered.
    The pivot fixes each leaf to its jamb. Reserve any adjacent wing,
    door moulding or second opening before placing the open boards.
    """
    seed=round((x+2*y)*17)+style*19
    hue=((.71,.76,.731),(.557,.713,.839),(.836,.785,.692),
         (.547,.697,.51),(.783,.53,.364),(.59,.686,.768))[style%6]
    bottom=y+.024
    top-=.051
    height=top-bottom
    if height<.62:return
    for sign in (-1,1):
        jamb=x+sign*(width*.5+.047)
        extent=sign*((edges[0] if sign<0 else edges[1])-jamb)
        span=min(extent-.053,width*.479)
        if span<width*.421:continue
        # Window reveals carry small hinge pins. Some leaves are held
        # flat against the wall, others are slightly ajar.
        angle=(.019,.031,.106,.261,.374)[(seed+sign)%5]
        c,s=cos(angle),sin(angle)
        def point(dx,t,d):
            return jamb+sign*(dx*c-d*s),t,z+.066+dx*s+d*c
        # One continuous back face closes the three thin boards where
        # a ray can graze the outside of the shutter.
        tone=tuple(v*(.814+.089*(seed%5)) for v in hue)+(1.,)
        def field(a,r,base,high,d,mat,tint):
            left,right=(a,r) if sign>0 else (r,a)
            b.face([point(left,base,d),point(right,base,d),point(right,high,d),point(left,high,d)],
                   mat,tint,[(0,0),(r-a,0),(r-a,high-base),(0,high-base)])
        field(span,0,bottom,top,-.033,'wood',tone)
        for a in (0.,span):
            q=[point(a,bottom,-.033),point(a,bottom,.024),
               point(a,top,.024),point(a,top,-.033)]
            b.face(q if (sign==1)==(a==0) else q[::-1],'wood',.65)
        for v in (bottom,top):
            q=[point(0,v,-.033),point(0,v,.024),point(span,v,.024),point(span,v,-.033)]
            b.face(q if (sign==1)==(v==top) else q[::-1],'wood',.73)
        for k in range(3):
            a,r=k*span/3,(k+1)*span/3
            color=tuple(w*(.82+.09*((k+sign+seed)%4)) for w in tone[:3])+(1.,)
            field(a,r,bottom,top,.024,'wood',color)
        for offset in [.19,height-.19]:
            yy=bottom+offset
            b.box(point(span*.472,yy,.031),(span-.042,.068,.024),'metal',-sign*angle,.82)
            b.box(point(.023,yy,-.022),(.043,.127,.158),'metal',-sign*angle)


def badge(b,x,y,z,kind,side,scale,tone):
    """Painted ground with raised brass, in a plane normal to local x."""
    def at(p,q,depth):
        return (x+side*depth,y+q*scale,z-side*p*scale)
    def shape(verts,depth,mat='gold',shade=.96):
        area=sum(a[0]*c[1]-c[0]*a[1] for a,c in zip(verts,verts[1:]+verts[:1]))
        b.face([at(p,q,depth) for p,q in (verts if area>0 else list(reversed(verts)))],mat,shade)
    def fill(verts):
        shape(verts,.058)
    def disc(px,py,r):
        fill([(px+r*cos(j*tau/12),py+r*sin(j*tau/12)) for j in range(12)])
    def stroke(pts,thick=.033):
        for (u,v),(p,q) in zip(pts,pts[1:]):
            size=.5*thick/max(.001,hypot(p-u,q-v))
            a,c=(q-v)*size,(u-p)*size
            shape([(u-a,v-c),(u+a,v+c),(p+a,q+c),(p-a,q-c)],.059)
    if kind%3==0:
        outline=[(.395*cos(j*tau/16),.313*sin(j*tau/16)) for j in range(16)]
    elif kind%3==1:
        outline=[(-.371,.281),(.371,.281),(.371,-.162),(.163,-.284),(0,-.344),
                 (-.163,-.284),(-.371,-.162)]
    else:
        outline=[(-.39,-.174),(-.281,-.28),(.281,-.28),(.39,-.174),(.39,.174),
                 (.281,.28),(-.281,.28),(-.39,.174)]
    shape(outline,.052,'hide',tone)
    stroke(outline+outline[:1],.024)
    if kind==0:
        # A lamp on a hook.
        stroke([(-.136,.113),(0,.187),(.136,.113),(.099,-.097),(-.099,-.097),
                (-.136,.113),(.136,.113)])
        stroke([(-.136,-.134),(.136,-.134)])
        disc(0,-.016,.052)
        fill([(-.049,0),(.045,0),(.028,.089)])
        stroke([(0,.169),(0,.239)])
    elif kind==1:
        # Open book and spine.
        fill([(-.223,-.116),(-.223,.152),(-.024,.104),(-.024,-.163)])
        fill([(.223,-.116),(.223,.152),(.024,.104),(.024,-.163)])
        stroke([(-.264,-.166),(0,-.213),(.264,-.166)],.021)
    elif kind==2:
        # Ewer, foot and handle.
        fill([(-.074,-.148),(-.141,-.012),(-.065,.102),(.069,.102),
              (.151,-.012),(.077,-.148)])
        stroke([(-.071,.127),(.069,.127)],.088)
        stroke([(-.104,.168),(.104,.168)])
        stroke([(-.111,-.176),(.111,-.176)])
        stroke([(.12,-.056),(.211,.024),(.211,.113),(.101,.125),(.064,.075)])
    elif kind==3:
        stroke([(-.13,-.074),(.221,.095)],.046)
        stroke([(.208,.093),(.166,.169)],.055)
        stroke([(.136,.046),(.102,.111)],.044)
        stroke([(-.172+.083*cos(j*tau/10),-.091+.083*sin(j*tau/10)) for j in range(11)],.041)
    elif kind==4:
        # Grain.
        stroke([(0,-.224),(0,.144)])
        for k in range(3):
            v=k*.087-.115
            for e in (-1,1):
                fill([(0,v),(e*.084,v+.026),(e*.139,v+.123),(e*.046,v+.079)])
        fill([(0,.093),(.047,.158),(0,.224),(-.047,.158)])
    elif kind==5:
        # A reel of thread.
        stroke([(-.19,.147),(.19,.147)],.053)
        stroke([(-.19,-.147),(.19,-.147)],.053)
        for k in range(4):
            stroke([(-.124,-.11+k*.059),(.124,-.071+k*.059)],.039)
    elif kind==6:
        # Star compass.
        for i in range(8):
            a=i*pi/4
            u,v=cos(a),sin(a)
            r=.229 if i%2==0 else .158
            fill([(-v*.05,u*.05),(u*r,v*r),(v*.05,-u*.05)])
        disc(0,0,.066)
    else:
        # An arched bridge over two ripples.
        for shift in (-.106,.106):
            stroke([(shift+.106*cos(j*pi/9),.023+.106*sin(j*pi/9)) for j in range(10)])
        stroke([(-.25,.156),(.25,.156)])
        for v in (-.082,-.169):
            stroke([(.098*(j-2.5),v+.017*(-1)**j) for j in range(6)],.026)


def signboard(b,x,z,kind,tone):
    """A forged bracket, pair of suspension rings, pegged oak board and device."""
    def rod(a,c,rad=.021):
        b.tube((x,a[1],z+a[0]),(x,c[1],z+c[0]),rad,rad,'metal',5)
    b.box((x,3.632,z+.039),(.165,.678,.106),'metal')
    rod((0,3.77),(1.54,3.77),.033)
    rod((.047,3.385),(.671,3.77),.028)
    # Scroll on the upper arm.
    scroll=[(.804,3.77),(.944,3.922),(1.089,3.95),(1.169,3.887),
            (1.147,3.815),(1.073,3.832)]
    for a,c in zip(scroll,scroll[1:]):rod(a,c,.019)
    rod((1.487,3.77),(1.529,3.827),.044)
    scale=(.97,1.,1.065)[kind%3]
    y=3.01
    for dz in (-.296,.296):
        rod((.94+dz,3.765),(.94+dz,y+.285),.015)
    b.box((x,y,z+.94),(.096,.707*scale,.958*scale),'wood',shade=.78)
    for dz in (-.426*scale,.426*scale):
        b.box((x,y,z+.94+dz),(.138,.743*scale,.038),'metal')
        for h in (-.274,.274):
            b.tube((x-.079,y+h,z+.94+dz),(x+.079,y+h,z+.94+dz),.026,.026,'gold',7)
    for side in (-1,1):
        badge(b,x,y,z+.94,kind,side,scale,tone)


def washing(b,front,rng,count,dye,flax):
    """Linen folded around the actual top rail at y=5.17, depth=.95."""
    for j in range(count):
        x=(j-(count-1)*.5)*.682
        drop=rng.uniform(.619,1.013)
        span=rng.uniform(.409,.606)
        phase=rng.random()*tau
        tint=flax if j%2 else dye
        # A short return lies behind the balusters. Bind the middle of
        # each cloth to the rail before letting the lower hem fall free.
        def point(u,h,off,fall):
            r=2*pi*u
            wave=sin(2.17*r+phase)+.39*cos(4.13*r-.47*fall)
            return (x+(u-.5)*span+fall*(.051*sin(phase)+.031*wave),
                    5.17+h-drop*fall+fall*(.028*u+.025*cos(r+phase)),
                    front+off+fall*(.115+.032*wave+.031*sin(r)))
        rows=[(-.326,.792,0),(-.032,.827,0),(.065,.883,0),(.069,1.01,0),
              (.036,1.067,0),(0,1.092,.21),(0,1.138,.628),(0,1.139,.917),
              (0,1.145,.946),(0,1.15,1)]
        for k,(a,c) in enumerate(zip(rows,rows[1:])):
            shade=(dye if j%2 else flax) if k==7 else tint
            for n in range(8):
                u,v=n/8,(n+1)/8
                b.quad(point(u,*a),point(u,*c),point(v,*c),point(v,*a),'cloth',shade)
        for end in (-1,1):
            pos=x+end*span*.351
            b.box((pos,5.221,front+.97),(.038,.092,.194),'wood',shade=1.28)
