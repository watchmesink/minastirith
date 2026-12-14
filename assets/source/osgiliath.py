"""An interpretation of the two deserted halves of Osgiliath in T.A. 3019.

A town grew on both sides of an occupied bridge (Of the Rings of Power).
The last crossing is broken (Fellowship II.2). There is no standing Dome
of Stars. Block footprints, quay lengths and remaining masonry are inferred.
"""
import math
import random
from banklots import parcels
from geography import OSGILIATH
from spans import extrude, fall


def arch_fragment(b,origin,span,spring,thickness,depth,yaw=0,cut=1.,shade=.84):
    """Closed section of an extruded arch including its fractured ends."""
    steps=12
    x0,y0,z0=origin
    c,s=math.cos(yaw),math.sin(yaw)
    def at(a,r,face):
        u,w=r*math.cos(a),face*depth*.5
        return (x0+u*c+w*s,y0+spring+r*math.sin(a),z0+w*c-u*s)
    r=span*.5
    def section(t):
        return [at(t*math.pi,rr,k) for k,rr in
                [(-1,r),(-1,r+thickness),(1,r+thickness),(1,r)]]
    rings=max(1,round(cut*steps))
    last=section(0)
    b.face(last,'stone',shade)
    for i in range(rings):
        ring=section((i+1)/steps)
        for j in range(4):
            k=(j+1)%4
            b.face([last[j],ring[j],ring[k],last[k]],'trim' if j!=1 else 'stone',shade*(.94+.06*(i%2)))
        last=ring
    b.face(last[::-1],'stone',shade)


def dwelling(b,plot,index,rng):
    # Local -X faces the street. The opposite party wall is the deepest
    # footing and tends to survive several floors higher.
    w,d,h=plot.depth,plot.frontage,plot.height
    dark=rng.uniform(.49,.81)
    b.box((0,-1.41,0),(w+.84,2.82,d+.55),'stone',0,dark)
    b.box((0,.047,0),(w+.17,.095,d+.17),'paving',0,dark*.89)
    end=rng.choice((-1,1))
    u=w*.5-.59
    nz=4 if h>6 else 2
    delta=d/nz
    peak=rng.randrange(nz)
    for j in range(nz):
        v=(j-(nz-1)/2)*delta
        top=h*(1 if j==peak else rng.uniform(.26,.94))
        if top>9.4 and (j+index)%3:
            sill=top-4.69
            b.box((u,sill*.5,v),(1.2,sill,delta),'stone',0,dark)
            for side in (-1,1):
                b.box((u,sill+2.32,v+side*(delta/4+.55)),(1.23,4.68,delta/2-1.1),'stone',0,dark)
            b.box((u,top-.46,v),(1.31,.96,2.28),'trim',0,dark)
            b.box((u,sill,v),(1.59,.26,2.84),'trim',0,dark)
        else:
            b.box((u,top*.5,v),(1.2,top,delta+.014),'stone',0,dark)
        if j==peak:
            for k in range(3):
                b.box((u,top+rng.uniform(.03,.23),v+(k-1)*delta*.25),
                      (1.16,rng.uniform(.5,.94),delta*.24),'stone',rng.uniform(-.1,.1),dark*.89)
    # A shear line through the flank of a roofless room. The high corner
    # falls away to a few courses of stone at the end of the broken wall.
    for j,side in enumerate((-end,end)):
        length=w*(rng.uniform(.33,.9) if j else rng.uniform(.3,.53))
        top=h*(rng.uniform(.18,.54) if j else rng.uniform(.55,.85))
        xx=w*.5
        zz=side*(d/2-.64)
        lip=top*rng.uniform(.31,.77)
        extrude(b,[(xx-length,0.),(xx-length,lip),(xx-.24*length,top),(xx,top),(xx,0.)],
                zz-.64,zz+.64,'stone',dark*.93)
        if lip>=5.74:
            b.box((xx-length/2,5.2,zz),(length+.13,.38,1.78),'trim',0,dark)
        if j==0 and index%4!=2:
            b.box((-w*.38,h*.13,zz),(w*.21,h*.26,1.1),'stone',0,dark)
    # Surviving portico. A truncated arc is supported by its first pier.
    u=.6-w*.5
    if h>7.6 and index%4!=3:
        bays=max(2,round((d-3)/6.7))
        step=(d-3)/bays
        count=rng.randint(1,bays)
        spring=3.64+.33*(index%4)
        for j in range(count+1):
            v=(j-.5*bays)*step
            high=spring+(0 if j not in (0,count) else rng.uniform(.1,h*.59))
            b.box((u,high*.5,v),(1.48,high,1.23),'stone',0,dark)
            b.box((u,spring-.1,v),(1.85,.35,1.57),'trim',0,dark)
            if j<count or count<bays:
                cut=1 if j<count and (j or index%3) else .33
                arch_fragment(b,(u,0,v+step*.5),step-1.23,spring,.69,1.46,math.pi/2,cut,dark)
    else:
        b.box((u,.65,-.21*d),(1.18,1.43,.57*d),'stone',0,dark*.84)
    if not index%4:
        for k in range(4):
            px,pz=-2.37,(k-1.5)*(d-4)/4
            stop=rng.uniform(.95,min(9.,h))
            b.tube((px,0,pz),(px,stop,pz),.77,.59,'trim',7,dark)
            b.box((px,.21,pz),(1.97,.42,1.94),'stone',0,dark)
    for j in range(5+index%5):
        px=rng.uniform(-.37,.37)*w
        pz=rng.uniform(-.36,.36)*d
        size=rng.uniform(.64,2.7)
        if not j or (j<3 and plot.kind in ('road','wharf')):
            fall(b,rng,(px,.14,pz),(size,size*.67,size*.82),shade=dark*.95)
        else:
            b.box((px,size*.083,pz),(size,size*.51,size*.74),'stone',rng.uniform(-1.,1.),dark*.85)


def hall(b,plot,rng):
    """Roofless assembly hall. Long aisles open onto a ruined exedra."""
    w,d,h=plot.depth,plot.frontage,plot.height
    r=.39*d
    rear=w*.5-r-1.23
    door=-w*.5+1.6
    shade=rng.uniform(.59,.72)
    b.box(((door+rear)*.5,-1.36,0),(rear-door+3.1,2.72,d),'stone',0,shade)
    b.box(((door+rear)*.5,.09,0),(rear-door+2.9,.18,d-.21),'paving',0,shade+.12)
    b.tube((rear,-2.81,0),(rear,.17,0),r+1.19,r+1.19,'stone',24,shade)
    # Assemble tapered segments around the actual chords of the exedra.
    n=14
    phase=rng.uniform(-1.,1.)
    for j in range(n):
        t=math.pi*((j+.5)/n-.5)
        step=2*r*math.sin(math.pi/(2*n))
        mid=r*math.cos(math.pi/(2*n))
        x,z=rear+math.cos(t)*mid,math.sin(t)*mid
        yaw=math.pi*.5-t
        top=h*(.41+.38*math.cos(t+phase)+rng.uniform(-.18,.16))
        top=max(.86,top)
        sill=6.9
        if top>sill+6.6 and j%2:
            b.box((x,sill/2,z),(step+.32,sill,2.17),'stone',yaw,shade)
            arch_fragment(b,(x,sill,z),step-.30,4.11,.51,2.13,yaw,1.,shade)
            start=sill+4.11+(step-.3)/2
            b.box((x,(top+start)/2,z),(step+.33,top-start,2.11),'stone',yaw,shade)
        else:
            b.box((x,top/2,z),(step+.33,top,2.12),'stone',yaw,shade)
        if top>6:
            b.box((x,5.6,z),(step+.53,.43,2.66),'trim',yaw,shade)
    stroke=rear-door
    bays=max(3,round(stroke/7.33))
    pitch=stroke/bays
    for side in (-1,1):
        behind=rng.randrange(1,bays)
        z=side*(d/2-1.17)
        for i in range(bays):
            x=door+i*pitch
            y=h*(.3+.66*abs(i-behind)/bays)*rng.uniform(.65,1.19)
            if i==behind-1:y*=.16
            b.box((x+pitch/2,y/2,z),(pitch+.073,y,1.78),'stone',0,shade*.88)
            b.box((x,y*.51,z),(1.37,y*1.04,2.36),'stone',0,shade)
            if y>7.2:b.box((x+pitch/2,6.45,z),(pitch,.5,2.16),'trim',0,shade)
        # A few broken arches rise from colonnades. Where a column is
        # lost, only the spring attached to an intact pier may survive.
        v=side*d*.249
        broken=rng.randint(1,bays-1)
        for i in range(bays+1):
            x=door+i*pitch
            spring=8.12 if i!=broken else rng.uniform(.9,4.2)
            b.box((x,.63,v),(2.74,1.04,2.74),'stone',0,shade)
            b.tube((x,.94,v),(x,spring,v),1.04,.81,'trim',10,shade)
            if i==broken:
                b.tube((x,1.36,v-side*2.7),(x-4.6,1.19,v-side*4),1.26,1.09,'trim',10,shade)
                continue
            b.box((x,spring-.28,v),(2.56,.72,2.51),'trim',0,shade)
            if i==bays:continue
            arch_fragment(b,(x+pitch*.5,.02,v),pitch-1.54,spring,.79,1.86,
                          math.pi,.28 if i+1==broken else 1.,shade)
    # An intact portal survives at one end. The roof and the other
    # monumental features are entirely lost.
    span=d*.33
    head=min(h*.55,13.43)
    for j in (-1,1):
        z=j*(span/2+1.84)
        b.box((door,head*.5,z),(3.1,head,3.68),'stone',0,shade)
        b.box((door,head-.51,z),(3.62,.68,4.1),'trim',0,shade)
    arch_fragment(b,(door,0,0),span,head,1.29,3.02,math.pi/2,1.,shade)
    for _ in range(39):
        u=rng.uniform(.71,3.15)
        x,z=rng.uniform(door+1.44,rear),rng.uniform(-d*.41,d*.41)
        fall(b,rng,(x,.23,z),(u*.94,u*.87,u*1.27),shade=shade)


def landing_y(x,z):
    """Local height of the broken quay, including the stepped landings."""
    off=abs(x-OSGILIATH[0])
    j=round((abs(z-OSGILIATH[1])-20)/18)
    if off<181 or off>235 or not 0<=j<23:return None
    if j in (4,10,11,18,19):
        return -3.675+.78*round((off-185)/9)
    if j%4==3:return None  # fractured paving has a separate irregular profile
    return .565


def river_tower(b,x,z,r,h,key):
    """A partial curtain of stone with recessed arcades on the surviving rim."""
    rng=random.Random(719+key)
    segments=32
    phase=rng.random()*math.tau
    delta=math.tau/segments
    def lip(j):
        t=j*delta+phase
        return max(2.9,h*(.586+.319*math.sin(t)+.073*math.sin(3*t+phase)+
                       .059*math.sin(7*t)+.042*math.sin(9*t+phase)))
    for j in range(segments):
        a,c=j*delta,(j+1)*delta
        drift=rng.uniform(-.044,.038)*h
        y0=lip(j)+drift
        y1=lip(j+1)+drift
        depth=rng.uniform(1.91,2.49)
        top=min(y0,y1)
        shade=rng.uniform(.569,.748)
        def course(floor,ceiling,lo,hi,material,tint,rise=0):
            def ring(t,upper):
                return [(x+radius*math.cos(t),y,z+radius*math.sin(t))
                        for y,radius in ((floor,lo),(floor,hi),(upper,hi),(upper,lo))]
            before,after=ring(a,ceiling),ring(c,ceiling+rise)
            b.face(before[::-1],material,tint)
            b.face(after,material,tint)
            for k in range(4):
                l=(k+1)%4
                b.face([before[k],before[l],after[l],after[k]],material,tint)
        floor=-4.27
        for stage,sill in enumerate((11.41,20.68,29.95,39.22)):
            if top<sill+5.31 or (j+stage)%2==0 or j%4==0:continue
            course(floor,sill,r-depth,r,'stone',shade)
            floor=sill+4.58
            t=.5*(a+c)
            # Span the missing wedge. On the lowest tier a few openings
            # retain a sill, visible inside the cut-through wall.
            span=2*r*math.sin(delta*.5)
            ax,az=x+(r-1.)*math.cos(t),z+(r-1.)*math.sin(t)
            yaw=math.pi*.5-t
            arch_fragment(b,(ax,floor-.39-span*.5,az),span,0,.47,2.62,yaw,
                          .37 if rng.random()<.21 else 1.,shade*.93)
            if not stage:b.box((ax,sill,az),(span+.45,.28,2.83),'trim',yaw,shade)
        course(floor,y0,r-depth,r,'stone',shade,y1-y0)
        course(-4.1,1.79,r-depth-.31,r+1.3,'stone',.51)
        for y in (7.46,10.9,16.81,26.12,35.39):
            if top>y+.54 and rng.random()>.07:course(y,y+.36,r-.23,r+.46,'trim',.78)
        if j%4==0 and top>7.6:
            t=.5*(a+c)
            # A battered projecting pilaster, attached to the full sector.
            height=min(top-.25,rng.uniform(8.,42.))
            ax,az=x+r*math.cos(t),z+r*math.sin(t)
            yaw=math.pi*.5-t
            b.box((ax,height*.5,az),(1.32,height,1.58),'stone',yaw,shade)
            b.box((ax,height-.35,az),(1.62,.58,1.83),'trim',yaw,.64)
        if j%3==1:
            # Loose masonry remains on the platform and rests against
            # the widened base. The wall projects into no nearby lot.
            for _ in range(3):
                t=a+rng.random()*.77
                radius=r+rng.uniform(1.37,3.3)
                u=rng.uniform(.63,2.4)
                dx,dz=x+radius*math.cos(t),z+radius*math.sin(t)
                grade=landing_y(dx,dz)
                if grade is not None:
                    fall(b,rng,(dx,grade-.11,dz),(u*1.9,u*1.24,u),shade=.66)


def waterfront(Batch,surface):
    b=Batch()
    rng=random.Random(71124)
    for i,p in enumerate(parcels()):
        lot=Batch()
        site=random.Random(59931+i)
        if p.kind=='hall':hall(lot,p,site)
        else:dwelling(lot,p,i,site)
        a,c=p.axis()
        # Support the full shell, even over the junction between the
        # graded river bank and the regional surface.
        bearing=max(surface(p.x+a*u-c*v,p.z+c*u+a*v)
                    for u in (-p.depth/2,0,p.depth/2) for v in (-p.frontage/2,0,p.frontage/2))
        b.append(lot,(p.x,max(.085,bearing)+site.uniform(.09,.47),p.z),p.yaw)
    cx,cz=OSGILIATH
    for bank in (-1,1):
        for side in (-1,1):
            # Remnants of the ancient quays. Steps lead down to the water.
            for j in range(23):
                z=cz+side*(20+j*18)
                x=cx+bank*208
                if j in (4,10,11,18,19):
                    for k in range(6):
                        xx=cx+bank*(185+k*9)
                        y=-3.68+k*.78
                        b.box((xx,y-3.93,z),(9,7.87,17.98),'stone',0,.72)
                    continue
                top=rng.uniform(-1.38,.1) if j%4==3 else .26
                b.box((x,top-5.57,z),(54,11.14,18.08),'stone',0,.64)
                b.box((x,top+.14,z),(54.2,.33,18.23),'paving',0,.72)
                px=cx+bank*181
                b.tube((px,-11,z),(px,top+1.37,z),2.44,2.16,'stone',9,.63)
                b.box((cx+bank*182,top+.97,z+side*5.2),(2.31,1.67,7.51),'stone',0,.53)
            for j in range(4):
                # The two sentinels still frame the landing. Galleries
                # downriver have been dismantled to very different levels.
                tag=j+bank*36+side*19
                site=random.Random(tag+98039)
                shift=(0,3,-7,5)[j]+(site.uniform(-14,14) if j else 0)
                z=cz+side*(30+j*103+shift)
                x=cx+bank*(site.uniform(202,219) if j else 214)
                h=rng.uniform(24,45) if j else rng.uniform(43,63)
                height=h*(site.choice([.37,.54,.98,1.09]) if j else 1.05)
                river_tower(b,x,z,site.uniform(8.6,11.31) if j else 12.4,height,tag)
            # A length of a roadside colonnade still frames the crossing.
            for j in range(14):
                x=cx+bank*(252+j*7)
                z=cz+side*21.5
                top=(10.7 if j not in (1,5,11,13) else rng.uniform(1.1,6.2))
                b.box((x,-.55,z),(7.3,1.56,5.74),'paving',0,.71)
                b.tube((x,0,z),(x,top,z),1.09,.78,'trim',9,.74)
                if top>10:
                    b.box((x,top,z),(2.67,.7,2.67),'trim',0,.8)
                    if j not in (0,4,10,12):
                        b.box((x+bank*3.5,top+.99,z),(7.1,1.53,2.66),'stone',0,.71)
    return b
