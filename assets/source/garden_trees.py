"""Trees among the wards and cypresses on the path to the Silent Street.

The setting and green walks follow V.8 and VI.5. Species, pruning and
planting positions are interpretations. All limbs grow from the preceding
node. Join the two bent halves of a leaf spray along the same midrib.
"""
from math import sin, cos, pi, tau, hypot
import random


def tree(b,x,y,z,scale=1,kind='cypress',variant=0):
    cypress=kind=='cypress'
    r=random.Random(539+variant*191+int(x*175+z*97))
    rnd=r.random
    phi=r.uniform(0,tau)
    vigour=.92+.119*rnd()
    # Broader in the inner garden. Leave the main street, stair and
    # adjacent ward walls clear even at the tips of the moving leaves.
    span=(1.55 if cypress else 3.81 if hypot(x,z)>115 else 4.44)
    def P(p):
        dx,h,dz=p
        k=scale*min(1.,span/max(.001,hypot(dx,dz)))
        return x+k*dx,y+h*scale,z+k*dz

    def node(a,t,angle,rise):
        return (a[0]+t*cos(angle),a[1]+rise,a[2]+t*sin(angle))

    def twig(a,c,r1,r2,shade=.83,sides=5):
        b.tube(P(a),P(c),r1*scale,r2*scale,'bark',sides,shade)

    def spray(start,angle,width,lift,run,light):
        end=node(start,run,angle,lift)
        cross=angle+pi*.5+r.uniform(-.33,.33)
        roll=width*r.uniform(-.51,.51)
        u=.5 if cypress else 0
        v=.5*(rnd()>.5)
        tint=(.69,.825,.73) if not cypress else (.69,.78,.81)
        l=light*r.uniform(.68,1.22)
        droop=r.uniform(.1,.38)*width
        for s in [-1,1]:
            a=node(start,width*s,cross,roll*s-droop)
            d=node(end,width*s,cross,roll*s-droop*1.7)
            coord=[(u+.25,v+.004),(u+.25+s*.245,v+.004),
                   (u+.25+s*.245,v+.495),(u+.25,v+.495)]
            verts=[P(start),P(a),P(d),P(end)]
            if s>0:
                verts.reverse()
                coord.reverse()
            b.face(verts,'bough',tuple(c*l for c in tint)+(1,),coord)

    # Bark seams follow the twisting stem. The fluted foot widens
    # gradually into eight surface roots, buried below the turf.
    girth=.206 if cypress else .257
    prev=None
    rings=[]
    base=(0.,-.18,0.)
    for i,(h,radius) in enumerate(((-.18,1.74),(.18,1.38),(.55,1.07),(1.5,.98),
                                    (2.3,.96),(2.95,.87),(3.72,.74),(4.63,.62))):
        a=phi+.64*i
        drift=(.017 if cypress else .039)*max(0,h)
        origin=node(base,drift,a,h+.18)
        rings.append(origin)
        ring=[]
        for j in range(16):
            angle=j*tau/16+.039*i
            w=girth*radius*(1+(.051 if i>1 else .147)*cos(j*pi+.1*i)+.054*sin(5*angle+phi))
            ring.append(P(node(origin,w,angle,0.)))
        if prev is not None:
            for j in range(16):
                k=(j+1)%16
                coords=[(j/16,(rings[-2][1]+.18)*.34),(j/16,(h+.18)*.34),
                        ((j+1)/16,(h+.18)*.34),((j+1)/16,(rings[-2][1]+.18)*.34)]
                b.face((prev[j],ring[j],ring[k],prev[k]),'bark',.74+.33*rnd(),coords)
        prev=ring
    for k in range(8):
        a=phi+k*tau/8
        start=node(rings[2],girth*.59,a,-.148)
        foot=node(base,girth*(1.4+.92*rnd()),a,.29)
        tip=node(foot,.12+.54*rnd(),a+r.uniform(-.45,.45),-.157)
        twig(start,foot,.123,.099,.69)
        twig(foot,tip,.101,.025,.61)
    if cypress:
        top=node(rings[-1],.38*rnd(),phi,5.64*vigour)
        twig(rings[-1],top,.151,.028,.81,7)
        for k in range(67):
            t=k/67
            a=phi+k*2.4+r.uniform(-.4,.4)
            origin=tuple(rings[2][j]*(1-t)+top[j]*t for j in range(3))
            length=(1.-t*t*t)**.72*(1.08+.27*sin(5*t))*r.uniform(.63,1.)
            root=node(origin,.07,a,.44)
            side=node(root,length*.66,a,.72)
            if k%3==0:twig(root,side,.062*(1.-t)+.016,.017)
            for j in range(3):
                turn=a+.81*(j-1)
                pen=node(root,length*.28*j,a,.28*j)
                spray(pen,turn,.41+.19*length,.73+rnd()*.79,length*(.35+rnd()*.36),.57+.54*t)
        return

    # Open crowns on crooked leaders. Each fork carries several
    # independent sprays, rising at the top and hanging at the edge.
    crown=node(rings[-1],.4+rnd()*.46,phi,3.13*vigour)
    twig(rings[-1],crown,.164,.047,.85,8)
    for k in range(14):
        level=4+k//3
        t=k/14.
        a=phi+k*2.4+r.uniform(-.31,.31)
        along=(level-7)*.46
        origin=rings[level] if level<8 else tuple(base*(1-along)+tip*along for base,tip in zip(rings[7],crown))
        span1=r.uniform(1.43,2.18)*(1.-.44*t)
        up=1.7+.71*t+r.uniform(-.38,.51)
        crook=node(origin,span1*r.uniform(.36,.61),a+r.uniform(-.39,.39),up*r.uniform(.24,.63))
        outer=node(crook,span1*.54,a,up*.58)
        base_r=.079*(1.-.48*t)+.03
        twig(origin,crook,base_r,base_r*.65,.91,6)
        twig(crook,outer,base_r*.69,.031,.85)
        for j in range(5):
            joint=outer if j>1 else crook
            direction=a+(-1 if j%2 else 1)*(.24+rnd()*1.08)
            extent=.61+rnd()*.79
            tip=node(joint,extent,direction,.43+.84*rnd()+t*.44)
            twig(joint,tip,.035,.01,.84,4)
            for side in (-1,1):
                turn=direction+side*(.2+rnd())
                end=node(tip,.21+.49*rnd(),turn,r.uniform(-.24,.52))
                twig(tip,end,.013,.004,.71,3)
                light=(.62+.37*t+.21*j/5)*vigour
                spray(tip,turn,.49+.28*rnd(),.18+rnd(),.63+.4*rnd(),light)
                for l in range(3):
                    u=turn+r.uniform(-1.37,1.37)
                    spray(end,u,.41+.27*rnd(),.21+r.uniform(-.59,.88),.47+.43*rnd(),light*1.21)
