"""Empty houses of old kindreds, The Return of the King V.1.

The text mentions arched gateways, lettering, wide stone paving and empty
windows. These are inferred lots, without named owners or active hearths.
+Z faces the street. The estate includes its own wings and entrance court.
"""
from math import sin, cos, pi, hypot
from random import Random

from citadel import arched_wall


def inscription(b,style,y,z,width):
    """Weathered stroke fragments. The King's Letter informs their ductus.
    These are ornaments, not a proposed reading of any family's name.
    A dark bevel on each side of the centreline catches raking light.
    """
    rng=Random(817+style)
    def line(p,q,w=.022):
        dx,dy=q[0]-p[0],q[1]-p[1]
        r=w/hypot(dx,dy)
        def foot(a,s):
            return (a[0]-dy*r*s,y+a[1]+dx*r*s,z+(.017 if s else .002))
        for t in (-1,1):
            row=[foot(p,0),foot(q,0),foot(q,t),foot(p,t)]
            b.face(row if t>0 else row[::-1],'trim',.203 if t*dx<0 else .102)
    def diamond(x,h,r):
        for t in (-1,1):
            a=(x,y+h-r,z+.016);c=(x,y+h+r,z+.016)
            b.face([a,(x+r*t,y+h,z+.004),c] if t>0 else [c,(x+r*t,y+h,z+.004),a],'trim',.132)
    for s in (-1,1):
        x=s*(width*.5-.26)
        diamond(x,0,.066)
        for a in range(4):
            diamond(x+.135*cos(a*pi/2),.135*sin(a*pi/2),.043)
    x=-width*.5+.59
    while x<width*.5-1.021:
        double=rng.random()<.392
        right=rng.random()<.543
        h=rng.choice((.081,.188,.25))
        low=rng.choice((-.083,-.083,-.262))
        w=rng.uniform(.193,.254)
        # Capitals, descending stems and one or two curved bowls.
        stem=x if right else x+w*(2 if double else 1)
        line((stem,low),(stem+.033,h),.024)
        line((stem+.023,h),(stem+.104,h+.024),.014)
        for i in range(1+int(double)):
            start=x+w*i
            last=(start,-.082)
            for k in range(1,8):
                a=pi*k/7
                p=(start+w*(1-cos(a))*.5+.024*sin(a),-.082+.166*sin(a))
                line(last,p,.019+.007*cos(a))
                last=p
            if rng.random()<.37:line((start,-.085),last,.012)
            if rng.random()<.28:
                for j,k in ((-.058,0),(.058,0),(0,.068)):
                    diamond(start+w*.5+j,.179+k,.028)
            elif rng.random()<.55:
                line((start+.074,.153),(start+.186,.224),.022)
        x+=w*(1+int(double))+rng.uniform(.06,.129)
        if rng.random()<.21:x+=.121


def lights(b,w,d,h,n,detail):
    """Empty recessed openings and closed shutters. No glowing interiors."""
    z=d/2
    for k in range(n):
        count=max(1,round(w/2.54))
        for j in range(count):
            u=w*((j+.5)/count-.5)
            base=(k+.286)*h/n
            half=.482 if w/count>2.29 else .38
            spring=base+h/n*(.364 if k or n<3 else .443)
            b.quad((u-half,base,z+.045),(u+half,base,z+.045),
                   (u+half,spring,z+.045),(u-half,spring,z+.045),'dark',.334)
            if detail:
                arc=[(u+half*cos(t*pi/10),spring+half*sin(t*pi/10),z+.044) for t in range(11)]
                b.face(arc,'dark',.32)
                b.arch((u,spring,z+.097),half*2,0,.127,.236,0,'trim',10)
                for s in (-1,1):
                    b.box((u+s*(half+.06),(base+spring)*.5,z+.094),
                          (.13,spring-base,.227),'trim',shade=.84)
                if (j+k)%3==0:
                    b.box((u,(spring+base)*.5,z+.093),(.082,spring-base,.11),'trim')
                b.box((u,base-.12,z+.127),(half*2+.57,.25,.266),'trim',shade=.86)
                if not k:
                    for k1 in range(5):
                        b.box((u+half*(k1-2)*.39,(base+spring)*.5,z+.153),
                              (half*.372,spring-base,.056),'wood',shade=.37+.058*(k1%2))
            else:
                b.quad((u-half-.14,base-.128,z+.069),(u+half+.14,base-.128,z+.069),
                       (u+half+.14,base,z+.069),(u-half-.14,base,z+.069),'trim',.83)


def storeys(style,side=0):
    main=4+int(style%3==0)
    if not side:return main
    return main+int((side+style)%4==1)-int((side+style)%5==3)


def ridge(style,side):
    return None if (style+side)%3==0 else 2.52+(style%4)*.277


def height(style):
    """Highest stone of both wings and the house at the back of the yard."""
    high=storeys(style)*4.17+1.28+2.214+.23
    for side in (-1,1):
        rise=ridge(style,side)
        cap=1.031 if rise is None else rise+.23
        high=max(high,storeys(style,side)*4.17+.3+cap)
    return high


def wing(kit,w,d,h,n,side,style,detail):
    b=kit.Batch()
    base=(1.0,.926,.812)[(side+style)%3]
    b.box((0,h/2,0),(w,h,d),'stone',shade=base)
    lights(b,w,d,h,n,detail)
    if detail:
        # The return faces into the yard, never through the next plot.
        inset=kit.Batch()
        lights(inset,d,w,h,n,True)
        b.append(inset,yaw=-side*pi/2)
    for y in (h-.28,h-.596,.38):
        b.box((0,y,.011),(w+.123,.213,d+.21),'trim',shade=.87)
    if detail:
        for s in (-1,1):
            b.box((s*(w/2-.15),h/2,d/2),(.363,h,.229),'trim',shade=.87)
        b.box((0,4.12,d/2),(w,.22,.442),'trim')
        b.box((0,h-3.93,d/2),(w,.192,.3),'trim',shade=.94)
    rise=ridge(style,side)
    if rise is None:
        b.box((0,h+.077,0),(w+.1,.154,d+.12),'roof')
        for s in (-1,1):
            b.box((s*(w/2-.201),h+.511,0),(.365,1.04,d),'stone')
            b.box((0,h+.511,s*(d/2-.201)),(w-.74,1.04,.365),'stone')
        if detail:
            for x in range(-2,3):
                b.box((x*w*.192,h+.583,d/2),(.12,.754,.11),'dark')
    else:
        kit.roof(b,w-.612,d-.49,h,rise,True,'roof' if style%5 else 'roof_warm')
    return b


def building(kit,site,detail=True):
    b=kit.Batch()
    w,d,style=site['width'],site['depth'],site['style']
    z=d/2
    b.box((0,-.068,0),(w+.014,.145,d+.013),'stone',shade=.74)
    yard=d>=6.2
    arcade=6.18 if w>17 else 5.71
    arm=(w-arcade)/2
    levels=storeys(style)
    # Opposed returns surround a recess or a paved court. Leave its centre
    # unroofed. Both principal and collision meshes have the actual opening.
    for side in (-1,1):
        n=storeys(style,side)
        h=4.17*n+.3
        body=wing(kit,arm,d,h,n,side,style,detail)
        b.append(body,(side*(arm+arcade)*.5,0,0))
    rear=min(d-.9,max(2.61,d*.407)) if yard else d-1.78
    x0=z-d+rear
    height=levels*4.17+1.28
    b.box((0,height*.5,x0-rear*.5),(arcade-.01,height,rear),'stone')
    b.box((0,height-.242,x0-rear*.5),(arcade,.424,rear+.243),'trim')
    kit.roof(b,arcade-.45,rear-.21,height,2.214,False,'roof')
    if detail:
        from tracery import leaf
        leaf(b,kit.transform,(0,.284,x0),0,2.992,1.262,-.068,fan=False,shade=.56)
    else:
        b.box((0,1.643,x0+.063),(2.52,3.286,.123),'wood',shade=.523)
        b.face([(1.262*cos(i*pi/12),3.276+1.262*sin(i*pi/12),x0+.123) for i in range(13)],
               'wood',.523)
    b.arch((0,3.276,x0+.117),2.524,0,.291,.291,0,'trim',16)
    for s in (-1,1):
        b.box((s*1.407,1.64,x0+.124),(.29,3.28,.32),'trim')
    if detail:
        for s in (-1,1):
            for j in range(1,levels):
                y=j*4.15+1.87
                b.box((s*1.37,y,x0+.019),(1.12,2.15,.043),'dark')
                b.arch((s*1.37,y+1.07,x0+.07),1.13,0,.206,.217,steps=10)
                b.tube((s*1.37,y+1.07,x0+.01),(s*1.37,y+1.07,x0+.08),.565,.565,'dark',10)
    # Cut voussoirs, projecting jambs, stepped imposts and a weathered
    # band of lettering. A few courts retain a low gallery over the arch.
    clear=3.86+.13*(style%3)
    spring=2.92+.18*(style%2)
    course=spring+clear*.5+.93
    arched_wall(b,kit.transform,(0,0,z),0,arcade,course+.676,.604,clear,spring,'stone',0,16)
    b.arch((0,spring,z+.13),clear,0,.283,.314,0,'trim',16)
    b.arch((0,spring,z+.029),clear+.627,0,.113,.221,0,'trim',16)
    for s in (-1,1):
        u=s*(clear/2+.274)
        b.box((u,spring*.5,z+.082),(.572,spring,.532),'trim')
        b.box((u,.262,z+.157),(.851,.51,.567),'stone')
        b.box((u,spring,z+.163),(.856,.231,.63),'trim')
        if detail:
            for j in range(3):
                x=u+(j-1)*.145
                b.tube((x,.508,z+.367),(x,spring,z+.367),.081,.081,'trim',7)
    b.box((0,course,z+.091),(arcade,.737,.185),'trim',shade=.83)
    for y in (course-.438,course+.429):
        b.box((0,y,z+.127),(arcade+.04,.121,.364),'trim')
    if detail:inscription(b,style,course,z+.185,arcade)
    b.box((0,course+.698,z-.3),(arcade+.16,.219,1.021),'trim')
    b.box((0,.035,(z+x0)*.5),(arcade,.09,z-x0+.018),'paving',shade=1.15)
    for j in range(2):
        b.box((0,.094+j*.078,x0+.647-j*.225),(3.69-.26*j,.136,.462),'trim')
    if yard and style%3==0:
        for i in (-1,0,1):
            arched_wall(b,kit.transform,(i*arcade/3,course+.801,z-.017),0,arcade/3,3.41,
                        .288,arcade/3-.476,2.034,steps=8)
        b.box((0,course+4.248,z-.633),(arcade,.14,1.69),'trim')
    for i,mat in enumerate(b.m):
        if mat=='stone':b.colors[i]=(*b.colors[i][:3],.82)
    return b
