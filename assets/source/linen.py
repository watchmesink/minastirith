"""Cut and sewn linen for the two curtained recesses (RotK V.1).

All sizes in metres. The layers share a soft profile at their edges.
The blanket drops at both sides of the frame and turns back at the head.
"""
from math import sin, cos, tau, pi, copysign

from street import profile, pottery

LINEN=(.993,.978,.933,1)
BLANKET=(.535,.312,.163,1)
SEAM=(.771,.649,.454,1)


def cloth(b,rows,color):
    for a,c in zip(rows,rows[1:]):
        for u,v,p,q in zip(a,a[1:],c,c[1:]):
            quad=[u,p,q,v]
            if u==v:quad.pop()
            if p==q:quad.pop(1)
            b.face(quad,'cloth',color)


def bolster(b,x,y,z,width,height,length,colour=LINEN,*,soft=True,angle=0.):
    """A plump rounded rectangular shape, pinched at the sewn seam."""
    def power(v,k):return copysign(abs(v)**k,v) if abs(v)>1e-9 else 0.
    pinch=.464 if soft else .237
    def point(i,t):
        a=(i%44)*tau/44
        # t varies across the faces from the bottom pole to the top one.
        ease=power(cos(t),pinch)
        v=power(sin(t),.72 if soft else .521)
        u=power(cos(a),pinch)*ease
        w=power(sin(a),pinch)*ease
        ripple=sin(14*u+3*w)*cos(18*w-5*u)+.58*sin(34*u+4*w)
        if soft:
            v*=1.-.208*(1-u*u)*(1-w*w)
            v+=.112*ripple*(1-abs(v))+.062*ripple*max(abs(u),abs(w))**7
        dx,dz=width*.5*u,length*.5*w
        return x+cos(angle)*dx+sin(angle)*dz,y+v*height*.5,z+cos(angle)*dz-sin(angle)*dx
    rows=[[point(i,(j-7)*pi/14) for i in range(45)] for j in range(15)]
    cloth(b,rows,colour)
    for a,c in zip(rows[7],rows[7][1:]):
        b.tube(a,c,.007,.007,'cloth',5,colour)


def coverlet(b,x,y,z,side):
    # A quarter-round over the mattress edge, then a weighted hanging hem.
    # The leading edge, folds and the mattress share the same profile.
    def drop(a):
        p=abs(a)
        if p<=.465:return p,0.
        phi=min((p-.465)/.117,pi*.5)
        return .465+.117*sin(phi),.117*(1-cos(phi))+max(0,p-(.465+pi*.0585))
    def point(u,v,h):
        r,down=drop(u)
        t=down/.354
        a=v*20+u*3.2+side*.63
        wave=.008*cos(u*12.1+v*3.15)+.0054*sin(a)+.0032*cos(17*u-8*v)
        weave=.0185*sin(3*a+.31*sin(v*52))+.019*cos(a*1.29)
        dx=copysign(r+h*min(1,t*7)+t*weave,u)
        dy=h*(1.-min(1,t*5))+wave-down
        dz=1.454*v+.026*sin(u*6+side*2.)+.012*cos(13*u+v*6)
        return x+dx,y+.764+dy,z-.424+dz
    def layer(lo,hi,offset,colour,m):
        rows=[[point((i-20)*.044,lo+(hi-lo)*j/m,offset(j/m)) for i in range(41)]
              for j in range(m+1)]
        cloth(b,rows,colour)
    layer(0.,1.,lambda t:.014*sin(pi*t),BLANKET,29)
    for a in (.82,.861,.939):
        layer(a,a+.008,lambda t:.023,SEAM,1)
    # Fold the white sheet back. The crest of the fold turns underneath
    # so the leading edge has thickness when viewed from the foot.
    layer(-.028,.107,lambda t:.037+.018*sin(t*pi),LINEN,6)
    for v,dh in ((-.028,0),(.107,.023)):
        cloth(b,[[point((i-20)*.044,v,t) for i in range(41)] for t in (dh,.037)],LINEN)
    for v in (0,1):
        cloth(b,[[point((i-20)*.044,v,t) for i in range(41)] for t in (-.073,0.)],BLANKET)


def bed(b,x,y,z,side):
    """Posts, joined rails, mattress, head pillow and folded top sheet."""
    for s in (-1,1):
        b.box((x+s*.472,y+.447,z),(.126,.209,2.19),'wood')
        b.box((x,y+.456,z+s*1.086),(1.076,.221,.079),'wood')
        b.box((x,y+.36,z+s*1.092),(1.098,.046,.092),'wood',shade=.693)
        top=.874 if s>0 else 1.235
        b.box((x,y+(.464+top)/2,z+s*1.102),(1.08,top-.599,.05),'wood',shade=.86)
        for j in range(9):
            b.box((x+(j-4)*.108,y+(.466+top)/2,z+s*1.135),(.104,top-.616,.018),'wood',
                  shade=.815+j%3*.071)
        b.box((x,y+top-.061,z+s*1.097),(1.116,.093,.134),'wood')
        for k in (-1,1):
            at=(x+.536*k,y,z+1.096*s)
            profile(b,at,[(0,.056),(.047,.073),(.108,.066),(.159,.049),(.265,.053),
                    (.327,.069),(top-.166,.062),(top-.14,.081),(top-.097,.078),
                    (top-.052,.061),(top,.069),(top+.072,.043),
                    (top+.121,.073),(top+.182,.045),(top+.209,.002)],12,'wood')
    b.box((x,y+.523,z),(1.043,.069,2.168),'wood')
    bolster(b,x,y+.617,z,1.067,.213,2.118,soft=False)
    bolster(b,x+.03*side,y+.817,z-.739,.873,.242,.481,angle=.096*side)
    coverlet(b,x,y,z,side)


def basin(b,x,y,z,side):
    """A broad basin and a handled ewer on a small washstand."""
    for i in (-1,1):
        b.box((x,y+.814,z+i*.127),(.957,.052,.251),'wood')
        b.box((x,y+.754,z+i*.197),(.873,.108,.047),'wood')
        b.box((x+i*.401,y+.754,z),(.04,.107,.4),'wood')
        b.box((x,y+.137,z+i*.194),(.853,.044,.051),'wood')
        for s in (-1,1):
            profile(b,(x+i*.414,y,z+s*.191),[(0,.038),(.069,.049),(.142,.031),(.333,.036),
                   (.652,.042),(.671,.056),(.706,.05),(.778,.038)],10,'wood')
    pottery(b,x-side*.169,y+.84,z,1.036,(.812,.839,.757,1),2)
    pottery(b,x+side*.218,y+.84,z-.051,.791,(.756,.765,.676,1),1)
