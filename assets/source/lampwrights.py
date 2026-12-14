"""Three lampmakers' bays on the north side of Rath Celerdain.

V.1 gives the street's craft name and position, and places the Old
Guesthouse there. These particular displays in the portico are inferred.
Local +z points south into the street. The portico's rear wall is z=0.
"""
from math import sin, cos, tau

from joinery import signboard

BAYS=(284.2,287.4,290.6)
WALL=-12.055
FLOOR=.176


def cage(b,x,y,z,r,style,lit=False,emitter='flame'):
    """Folded foot, translucent panes, crown vents, bail and hoop."""
    n=(6,8,5,6)[style%4]
    metal=('patina','gold','metal','verdigris')[style%4]
    glass=((.61,.397,.139,1),(.308,.473,.455,1),(.598,.538,.39,1),(.394,.201,.128,1))[style%4]
    def turn(a,c,u,v,m,tint=1):
        b.tube((x,y+a*r,z),(x,y+c*r,z),u*r,v*r,m,n,tint)
    def point(i,h,rad):
        # Match the corners of the sheet metal produced by Batch.tube.
        a=tau*i/n
        return (x-rad*r*sin(a),y+h*r,z-rad*r*cos(a))
    top=2.813+.172*(style%3)
    turn(0,.154,.939,.872,metal)
    turn(.154,.386,.776,.859,metal)
    turn(.354,.503,1.,1.01,'metal')
    turn(.486,top,.834,.954,emitter if lit else 'glaze',1 if lit else glass)
    turn(top-.025,top+.108,1.124,1.141,metal)
    turn(top+.102,top+.725,1.148,.364,metal)
    turn(top+.722,top+.977,.296,.329,'metal')
    turn(top+.977,top+1.13,.448,.276,metal)
    for i in range(n):
        b.tube(point(i,.466,.882),point(i,top,.991),r*.067,r*.051,metal,5)
        b.tube(point(i,top+.109,1.137),point(i,top+.747,.342),r*.047,r*.032,'metal',4)
        if style%2:
            b.tube(point(i,.699,.913),point(i+1,1.069,.941),r*.038,r*.043,metal,4)
    # Bail hinged to the band above the panes.
    for side in (-1,1):
        # Seat the handle on a pivot through the rolled lip. The handle
        # spans the outside diameter even on the flatter hexagonal faces.
        b.tube((x+side*.83*r,y+(top+.059)*r,z),
               (x+side*1.182*r,y+(top+.151)*r,z),.097*r,.075*r,metal,8)
        b.tube((x+side*1.16*r,y+(top+.151)*r,z),
               (x+side*1.246*r,y+(top+.151)*r,z),.088*r,.063*r,'metal',8)
    def bail(j):
        a=tau*j/24
        return (x+1.182*r*cos(a),y+(top+.151+1.746*sin(a))*r,z)
    for j in range(12):
        b.tube(bail(j),bail(j+1),.044*r,.044*r,'metal',5)
    return y+(top+1.897)*r


def oil_flask(b,x,y,z,r,style):
    pigment=((.35,.179,.091,1),(.212,.274,.179,1),(.209,.298,.331,1))[style%3]
    rings=[(.01,.714),(.11,.831),(.27,.751),(1.44,1.),(1.83,.884),(2.19,.421),
           (2.61,.374),(2.64,.449),(2.791,.452),(2.81,.323)]
    for (a,c),(d,f) in zip(rings,rings[1:]):
        b.tube((x,y+r*a,z),(x,y+r*d,z),c*r,f*r,'glaze',12,pigment)
    b.tube((x,y+2.81*r,z),(x,y+3.03*r,z),r*.299,r*.353,'wood',9)


def shop(model,solid):
    for j,cx in enumerate(BAYS):
        for target in (model,solid):
            target.box((cx,FLOOR+.432,WALL+.393),(2.431,.86,.755),'wood',shade=.9)
            target.box((cx,FLOOR+.884,WALL+.418),(2.536,.091,.835),'wood',shade=1.24)
            target.box((cx,FLOOR+2.048,WALL+.139),(2.513,2.24,.271),'wood',shade=.66)
            target.box((cx,FLOOR+3.204,WALL+.358),(2.549,.125,.671),'trim')
        b=model
        for side in (-1,1):
            x=cx+side*1.196
            b.box((x,FLOOR+2.049,WALL+.313),(.122,2.218,.598),'wood')
            b.box((x,FLOOR+3.101,WALL+.323),(.217,.122,.651),'trim')
            for dx in (.32,.884):
                b.box((cx+side*dx,FLOOR+.439,WALL+.801),(.509,.58,.059),'wood',shade=1.24)
                b.box((cx+side*dx,FLOOR+.551,WALL+.85),(.139,.061,.067),'gold')
            for dy in (.11,.804):
                b.box((cx+side*.607,FLOOR+dy,WALL+.795),(1.212,.077,.082),'metal')
        for k in range(11):
            x=cx+(k-5)*.212
            b.box((x,FLOOR+2.031,WALL+.277),(.198,2.165,.023),'wood',shade=.943+.137*((j+k)%3))
        shelf=FLOOR+1.838
        b.box((cx,shelf-.04,WALL+.426),(2.296,.081,.362),'wood')
        for k in range(5):
            x=cx+(k-2)*.427
            r=.11+.016*((k+2*j)%4)
            if j==2 or k%2==0:
                cage(b,x,FLOOR+.929,WALL+.584,r,j+k)
            else:
                oil_flask(b,x,FLOOR+.929,WALL+.59,.108+(j+1)*.008,k+j)
        for k in range(7):
            x=cx+(k-3)*.293
            if j==1:
                oil_flask(b,x,shelf,WALL+.463,.097+.012*(k%3),k+j)
            else:
                cage(b,x,shelf,WALL+.456,.081+.009*(k%2),k+j)
        # Working lights hang clear of the unlit wares and the counter.
        for k in range(3):
            x=cx+(k-1)*.711
            z=WALL+.556
            y=shelf+.528+.072*((j+k)%2)
            end=cage(b,x,y,z,.126+.012*(k%2),j+k+3,k==1 and j!=1)
            b.tube((x,end-.009,z),(x,FLOOR+3.176,z),.013,.014,'metal',5)
    # Distinctive brass lamp sign at the end where the public walk is clear.
    signboard(model,BAYS[-1]+1.282,WALL+.206,0,(.073,.125,.127,1.))
