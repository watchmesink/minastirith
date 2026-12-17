"""Architectural variations on the unnamed houses within the seventh wall.

The house positions are in high_city. These details and the names of the
fronts are design choices. They preserve the turns in the north lane, the
processional axis, and the seven detached towers of the manuscript sketch.
"""
from math import pi

from citadel import arched_wall
from roofs import _dormer
from tracery import wheel


SITES = ('lane','north','garden','west','wall','court','yard')
RISE = {'lane':5.53,'north':3.61,'garden':3.864,'west':4.69,
        'wall':3.245,'court':6.008,'yard':3.03}
GALLERY = {'court':(14.22,3.433,True),'garden':(12.963,3.083,False)}


def front_walk(kit,w,depth,upper):
    """Three through arches carry a balcony or a second covered gallery."""
    b=kit.Batch()
    span=w/3
    spring=2.784
    width=span-.858
    for j in range(-1,2):
        x=span*j
        arched_wall(b,kit.transform,(x,.1,depth),0,span,5.063,.512,
                    width,spring-.1,'stone',0,16,'trim')
        for side in (1,-1):
            z=depth-.256+side*.266
            b.arch((x,spring,z),width,0,.173,.137,0,'trim',16)
            b.arch((x,spring,z),width+.392,0,.112,.171,0,'trim',16)
            b.box((x,spring+width*.5+.158,z),(.272,.381,.224),'trim')
    for side in (-1,1):
        x=side*(w/2+.231)
        arched_wall(b,kit.transform,(x,.107,depth*.5),side*pi/2,depth,5.059,.465,
                    depth-.968,3.207,'stone',0,14,'trim')
        b.arch((x,3.314,depth*.5),depth-.968,0,.182,.143,side*pi/2,'trim',14)
    for n in range(4):
        x=(n-1.5)*span
        b.box((x,2.598,depth-.25),(.839,5.131,.538),'stone')
        for y,dx,h,d in [(.408,1.04,.323,.93),(.611,.972,.12,.833),
                         (2.492,1.035,.224,.95),(2.72,1.121,.211,1.03)]:
            b.box((x,y,depth-.235),(dx,h,d),'trim')
        for u in (-.203,.203):
            b.tube((x+u,.658,depth+.049),(x+u,2.551,depth+.049),.162,.127,'trim',10)
            b.tube((x+u,.671,depth+.049),(x+u,.912,depth+.049),.202,.166,'trim',10)
            b.tube((x+u,2.213,depth+.049),(x+u,2.406,depth+.049),.136,.204,'trim',10)
    for y,dx,h in [(5.048,.49,.164),(5.242,.647,.241),(5.391,.613,.084)]:
        b.box((0,y,(depth+dx)*.5),(w+2*dx,h,depth+dx),'trim' if h>.1 else 'paving')
    # The central door on the next storey opens directly onto the landing.
    for n in range(6):
        x=(n-2.5)*w/5
        b.box((x,5.953,depth+.077),(.402,1.067,.474),'trim')
        b.box((x,6.483,depth+.077),(.468,.117,.514),'trim')
    for j in range(30):
        if j%6==0:continue
        x=(j-15)*w/30
        for a,c,r,s in ((5.441,5.658,.108,.085),(5.658,6.064,.087,.059),(6.064,6.284,.059,.11)):
            b.tube((x,a,depth+.085),(x,c,depth+.085),r,s,'trim',7)
    b.box((0,6.381,depth+.084),(w+.16,.215,.324),'trim')
    for sign in (-1,1):
        for k in range(1,8):
            b.tube((w*.5*sign,5.421,k*depth/8),(w*.5*sign,6.319,k*depth/8),.085,.064,'trim',8)
        b.box((w*.5*sign,6.38,depth*.5),(.312,.219,depth),'trim')
    if not upper:return b
    # More slender supports under the upper eaves.
    pitch=w/5
    for i in range(6):
        x=(i-2.5)*pitch
        b.tube((x,6.442,depth+.072),(x,7.817,depth+.072),.169,.147,'trim',12)
        for y,dx,h in ((6.614,.486,.131),(7.55,.378,.067),(7.67,.427,.166),(7.814,.54,.136)):
            b.box((x,y,depth+.072),(dx,h,dx),'trim')
        if i==5:continue
        u=x+pitch*.5
        arched_wall(b,kit.transform,(u,7.78,depth+.32),0,pitch,1.761,.502,
                    pitch-.414,.108,'stone',0,14,'trim')
        b.arch((u,7.888,depth+.322),pitch-.414,0,.19,.214,0,'trim',14)
    for k in range(17):
        x=(k-8)*w/16
        b.box((x,9.399,depth+.301),(.242,.293,.384),'trim')
    b.box((0,9.551,depth*.5+.219),(w+.88,.211,depth+.575),'wood')
    for s in (-1,1):
        x=s*(w*.5+.348)
        b.tube((x,10.228,0),(x,9.64,depth+.68),.136,.137,'trim',5)
        b.face([(x,9.57,0),(x,9.581,depth+.536),(x,10.227,0)][::s*-1],'stone')
    half=w*.5+.441
    b.face([(-half,9.643,depth+.691),(half,9.643,depth+.691),
            (half,10.264,0),(-half,10.264,0)],'roof')
    b.box((0,9.61,depth+.653),(w+.998,.115,.136),'metal')
    return b

# Projecting bays face different streets. The side towards the guest house
# stays clear along its whole length. A bay replaces a light in each storey.
ORIEL = {'lane':(1,1,3,2.072),'west':(-1,1,2,1.817),'court':(-1,1,2,2.233),
         'yard':(-1,1,1,2.266)}


def bay(kit,w,n,r,base,rows,reach):
    """A stone oriel returned to the wall on three stepped corbels."""
    b=kit.Batch()
    h=rows*4.18
    for i in (-1,0,1):
        x=i*w*.363
        for k in range(5):
            ext=reach*(.263+.172*k)
            b.box((x,base-1.22+k*.207,ext*.5),(.39+.028*k,.28,ext),'trim')
        for u in (-1,1):
            b.tube((x+u*.165,base-1.31,.203),(x+u*.165,base-.26,reach-.111),
                   .102,.139,'stone',7)
    for j in range(rows+1):
        for dy,high,dx,mat in ((-.121,.243,.364,'trim'),(.045,.113,.219,'stone')):
            b.box((0,base+j*4.18+dy,reach*.5),(w+dx,high,reach+dx),mat)
    openings=[]
    for j in range(rows):
        y=base+j*4.18
        for i in range(n):
            x=((i+.5)/n-.5)*w
            openings.append((x-r,x+r,y+.742,y+3.578,'dark'))
    kit.facade(b,w,h,(0,base,reach),0,
               [(a,c,y-base,z-base,m) for a,c,y,z,m in openings],arched=True)
    for side in (-1,1):
        kit.facade(b,reach,h,(side*w*.5,base,reach*.5),side*pi/2,
                   [(-.372,.372,j*4.18+.731,j*4.18+3.513,'dark') for j in range(rows)],arched=True)
        for j in range(rows):
            x=side*(w*.5-.059)
            y=base+j*4.18
            b.tube((x,y+.23,reach),(x,y+3.981,reach),.132,.106,'trim',9)
            for t in (.246,3.876):
                b.box((x,y+t,reach),(.291,.237,.289),'trim')
    # A leaded hood with a short ridge set into the back wall.
    top=base+h+.156
    rise=min(.794,w*.352)
    for side in (-1,1):
        x=side*(w/2+.294)
        p=(x,top,reach+.242)
        q=(x,top,-.031)
        a=(side*.296*w,top+rise,0)
        b.face([p,q,a][::side],'roof')
        b.tube(p,a,.084,.064,'metal',6)
    b.face([(-w/2-.294,top,reach+.242),(w/2+.294,top,reach+.242),
            (.296*w,top+rise,0),(-.296*w,top+rise,0)],'roof')
    b.box((0,top-.046,reach/2),(w+.591,.109,reach+.518),'trim')
    return b


def gablet(kit,span,depth,base,rise,yaw,offset,hall):
    """A projecting stone front with two louvres at the foot of the roof."""
    b=kit.Batch()
    h=1.927
    width=span*.5
    peak=min(rise*.932,h+span*.384)
    run=depth*.52
    for s in (-1,1):
        x=s*width
        b.face([(x,-.13,-run),(x,h,-run),(x,h,0),(x,-.13,0)][::s],'stone')
        b.tube((x,-.16,.078),(x,h+.062,.078),.133,.097,'trim',8)
        b.tube((x,h,.086),(0,peak,.086),.173,.129,'trim',8)
        b.face([(x+s*.164,h,.202),(x+s*.164,h,-run),
                (0,peak+.106,-run),(0,peak+.106,.202)][::s],'roof',shade=.82)
        b.box((x,h,.046),(.422,.293,.384),'trim')
        b.box((x,-.135,.046),(.489,.274,.438),'trim')
    b.face([(-width,h-.002,0),(width,h-.002,0),(0,peak,.001)],'stone')
    kit.facade(b,span,h,(0,0,0),0,[(-1.012,-.348,.256,1.631,'dark'),(.348,1.012,.256,1.631,'dark')],arched=True)
    if peak>3.39:wheel(b,0,h+.51,.002,.414)
    b.box((0,.123,.039),(span+.156,.21,.241),'trim')
    b.tube((0,peak+.112,.163),(0,peak+.112,-run),.102,.108,'metal',7)
    hall.append(b,(offset,base,depth/2+.272),yaw)


def detail(house,kit,site,w,d,h,style):
    """Cornices follow the pitch. Vary which façades have a gallery or bay."""
    if site in GALLERY:
        house.append(front_walk(kit,*GALLERY[site]),(0,0,d/2))
    if site in ORIEL:
        side,row,rows,reach=ORIEL[site]
        count=max(2,round(d/3.3))
        width=d/count*(1 if count%2 else 2)-.35
        window_count=3 if width>5 else 2
        house.append(bay(kit,width,window_count,.449,4.18*row+.962,rows,reach),
                     (side*w/2,0,0),side*pi/2)
    rise=RISE.get(site,3.98)
    if site in ('garden','court'):
        gablet(kit,5.158 if site=='court' else 4.236,d,h,rise,0,0,house)
    # Small openings to the attic behind the upper moulding.
    for sign in (-1,1):
        face=kit.Batch()
        front=d*.5+.451
        if site in ('lane','north','wall','yard','west','garden','court'):
            locations=((-w*.236,w*.236) if site in ('lane','north','west') else (0,))
            if site in ('garden','court') and sign==1:locations=(-w*.267,w*.267)
            if site=='yard' and sign==1:locations=(-w*.15,)
            for x in locations:
                span=min(2.23,rise*.511)
                _dormer(face,x,front-.432,h+.122*rise,span,.292*rise,front*.617,
                         'roof_warm' if style==2 else 'roof',True)
        if not site:
            # Along the range south of the cloister, on both pitches.
            for k in (-3,-2,-1,0,1,2,3):
                _dormer(face,5.71*k,front-.486,h+.49,1.644,1.085,front*.609,'roof',True)
        # Projecting eaves and the dark return below the slate.
        face.box((0,h-.073,front-.081),(w+.824,.176,.134),'wood',shade=.721)
        face.box((0,h+.01,front-.019),(w+.918,.084,.147),'metal',shade=.805)
        house.append(face,yaw=0 if sign>0 else pi)

    if site in ('wall','north','yard'):return
    # Narrow stone buttresses taper to the first deep string course.
    for side in (-1,1):
        for sign in (-1,1):
            x=side*(w*.5-.24)
            z=sign*(d*.5+.216)
            for low,high,span,reach in ((.32,.758,.834,.672),(.758,4.896,.692,.594),
                    (4.896,5.129,.773,.706),(5.129,9.051,.527,.405),(9.051,9.309,.648,.452)):
                house.box((x,(low+high)/2,z),(span,high-low,reach),'trim' if high-low<.55 else 'stone')
            if site=='west':continue
            house.tube((x,9.31,z),(x,h-.074,z),.169,.136,'trim',8)
            for k in range(3):
                house.box((x,h-1.133+.309*k,z),(.394+.073*k,.318,.498+.056*k),'trim')
