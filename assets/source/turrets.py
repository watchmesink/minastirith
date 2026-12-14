"""Towers along the inner streets (Fellowship II.10, RotK V.1).

The many banners and towers are in the text. The rising drums, paired
courses, small round windows, pointed tile roofs and occasional cupolas
take their cue from Tolkien's early drawing. All individual sites, forms,
heights and colours are hypotheses. +Z is towards the street.
"""
from math import pi, cos, sin, tau


# Keyed by circle and central bearing (hundredths of a radian). A change
# in one row must not rotate the crowns on all the other streets.
# Values are head of the square shaft, type of crown, covering, clear height
# of open stage and rise of the roof. Dimensions in metres.
FORMS = {
    (1,-217): (49.1, 'cupola', 'patina', 0., 2.66),
    (1,-192): (34.6, 'court', '', 0., 0.),
    (1,-114): (32.4, 'square', 'roof', 0., 5.46),
    (1,-23): (41.5, 'lantern', 'roof_warm', 3.07, 5.272),
    (1,46): (29.66, 'cupola', 'roof', 0., 2.98),
    (2,-57): (52.11, 'stepped', 'roof', 3.85, 5.43),
    (2,-23): (47.88, 'court', '', 0., 0.),
    (2,23): (32.78, 'cupola', 'patina', 0., 2.22),
    (2,60): (55.37, 'lantern', 'verdigris', 5.96, 7.4),
    (2,210): (49.81, 'square', 'roof', 0., 5.124),
    (3,-221): (27.974, 'court', '', 0., 0.),
    (3,-99): (57.3, 'lantern', 'roof_warm', 4.18, 6.981),
    (3,-58): (49.64, 'stepped', 'roof', 3.62, 5.111),
    (3,-24): (36.3, 'court', '', 0., 0.),
    (3,22): (49.98, 'cupola', 'patina', 0., 2.73),
    (3,62): (37.68, 'lantern', 'roof_warm', 3.712, 4.382),
    (4,-49): (54.42, 'lantern', 'roof', 4.753, 7.132),
    (4,72): (50.7, 'stepped', 'verdigris', 4.17, 6.143),
    (5,-220): (51.78, 'court', '', 0., 0.),
}


def design(site):
    key = site['level']+1, round(site['angle']*100)
    h, cap, mat, stage, rise = FORMS.get(key, (site['height'], 'court', '', 0., 0.))
    return dict(site, height=h, cap=cap, covering=mat, stage=stage, rise=rise)


def rooms(b, site, facade):
    """The entrance, split stair windows and the upper chamber.
    The side faces stand very close to the neighbours. Start those
    windows above the local roofs. The back stands against a high wall.
    """
    h, s, j = site['height'], site['size'], site['index']
    r = s/2
    band = h-5.842
    count = round((band-4.32)/5.43)
    pitch = (band-4.32)/count
    for side in range(4):
        a = side*pi/2
        recesses = []
        if not side:
            recesses.append((-.881,.881,.104,3.599,'oak'))
        if side != 2:
            for k in range(count):
                sill = 4.32+(k+.178)*pitch
                if side and sill < 27.2:
                    continue
                if not side and (k+j)%3==0:
                    for x in (-.524, .524):
                        recesses.append((x-.283,x+.283,sill,sill+pitch*.552,'dark'))
                else:
                    x = (1 if k%2 else -1)*(.372 if j%3==1 else 0.)
                    recesses.append((x-.216,x+.216,sill,sill+min(2.36,pitch*.543),'dark'))
        if not side or side != 2 and band > 26.88 or side == 2 and band > 46.87:
            for k in (-1, 0, 1):
                x = k*s*.246
                w = s*.075
                light = 'glow' if (7*j+k+side)%13==0 else 'dark'
                recesses.append((x-w,x+w,band+.48,h-(1.719 if k else 1.384),light))
        facade(b, s, h, (r*sin(a),0,r*cos(a)), a, recesses, arched=True)
    # Set the string courses below the windows, clear of the heads and
    # the public walk on the next level. Two dark courses under the cornice.
    for k in range(count+1):
        y = 4.32+k*pitch
        if (k+j)%2 or not k or k==count:
            b.box((0,y,0), (s+.214,.218,s+.26), 'trim', shade=.916)
            if k==count or k==0:
                b.box((0,y-.195,0), (s+.178,.137,s+.226), 'stone', shade=.689)
    for y in (h-1.072, h-.824):
        b.box((0,y,0), (s+.197,.146,s+.173), 'stone', shade=.482)
    # The light-coloured arrises sharpen the vertical line. The doorway
    # stays lower than the first string course even on the short towers.
    for side in (-1,1):
        for end in (-1,1):
            x, z = side*(r-.181), end*(r-.144)
            b.box((x,h*.497,z),(.579,h*.997,.535),'trim',shade=.941)
            b.box((x,.551,z),(.632,1.102,.626),'stone',shade=.874)
            b.box((x,1.174,z),(.655,.186,.643),'trim')
            b.box((x,band-.3,z),(.664,.593,.627),'trim')
        x = side*1.244
        b.box((x,.295,r+.151),(.499,.607,.41),'stone')
        b.tube((x,.484,r+.17),(x,2.704,r+.17),.163,.128,'trim',10)
        b.box((x,2.697,r+.165),(.411,.196,.475),'trim')
    b.arch((0,2.718,r+.178),2.27,0,.217,.34,steps=16)
    b.box((0,3.959,r+.174),(.291,.393,.449),'trim')
    b.box((0,.043,r+.146),(2.197,.113,.532),'trim')
    b.box((0,-.084,0),(s,.216,s),'stone')


def consoles(b, s, h):
    """Stepped supports beneath the projecting upper gallery."""
    r = s/2
    for j in range(4):
        yaw = j*pi/2
        p = type(b)()
        for k in range(-2, 3):
            x = k*(s-.455)*.25
            p.box((x,h-.697,r+.146),(.394,.633,.38),'stone')
            p.box((x,h-.456,r+.278),(.453,.217,.59),'trim')
            p.box((x,h-.254,r+.335),(.526,.195,.736),'trim')
        b.append(p, yaw=yaw)
    b.box((0,h-.061,0),(s+1.378,.242,s+1.378),'trim')
    b.box((0,h+.18,0),(s+1.178,.274,s+1.178),'stone',shade=.767)
    b.box((0,h+.402,0),(s+1.392,.217,s+1.392),'trim')


def watch(b, s, y, crenellated):
    r = (s+.916)*.5
    height = 1.07 if crenellated else .483
    for j in range(4):
        p = type(b)()
        p.box((0,y+height*.5,r),(2*r-.327,height,.327),'stone')
        p.box((0,y+height+.055,r),(2*r-.32,.126,.39),'trim')
        if crenellated:
            for k in range(4):
                u = (k-2)*r*.5
                p.box((u,y+height+.64,r),(.819,1.139,.62),'stone')
                p.box((u,y+height+1.257,r),(.894,.134,.682),'trim')
        else:
            p.box((-r,y+.661,r),(.576,1.378,.583),'stone')
            p.box((-r,y+1.354,r),(.664,.165,.666),'trim')
            p.tube((-r,y+1.423,r),(-r,y+2.38,r),.371,.035,'trim',8)
        b.append(p, yaw=j*pi/2)


def lantern(b, base, r, height):
    """Eight free-standing piers under a common stone spring.
    Both sides of the soffit are visible from above the walls.
    """
    y = base+.666
    b.tube((0,base,0),(0,y,0),r+.243,r+.112,'stone',16)
    b.tube((0,y-.133,0),(0,y+.025,0),r+.239,r+.235,'trim',16)
    d = tau/8
    pitch = 2*r*sin(d/2)
    spring = y+height-pitch*.5
    for i in range(8):
        a = i*d
        def p(t):return r*sin(a),t,r*cos(a)
        b.tube(p(y),p(y+.243),.293,.269,'stone',8)
        b.tube(p(y+.237),p(spring-.156),.19,.158,'trim',10)
        b.tube(p(spring-.236),p(spring-.076),.169,.272,'trim',8)
        b.tube(p(spring-.086),p(spring+.022),.276,.273,'trim',8)
        angle = a+d*.5
        z = r*cos(d*.5)
        b.arch((z*sin(angle),spring,z*cos(angle)),pitch-.436,0,.227,.356,angle,'trim',12)
    top = y+height
    b.tube((0,top-.047,0),(0,top+.209,0),r+.31,r+.19,'stone',16)
    b.tube((0,top+.181,0),(0,top+.414,0),r+.24,r+.34,'trim',16)
    return top+.406


def crown(b, site):
    h, s = site['height'], site['size']
    cap, roof, rise = site['cap'], site['covering'], site['rise']
    y = h+.484
    consoles(b,s,h)
    if cap == 'court':
        watch(b,s,y,True)
        return y
    if cap == 'square':
        # A square hip sits over all four corners. A four-sided cone of
        # the same radius would leave half the masonry exposed.
        r = s*.5+.836
        b.box((0,y+.136,0),(2*r,.287,2*r),'wood')
        tip = (0,y+rise,0)
        eaves=[(a*r,y+.254,c*r) for a,c in ((-1,-1),(-1,1),(1,1),(1,-1))]
        for a,c in zip(eaves,eaves[1:]+eaves[:1]):
            b.face([a,c,tip],roof)
            b.tube(a,tip,.065,.051,'metal',5)
        top = tip[1]
    else:
        watch(b,s,y,False)
        r = s*.323
        if cap == 'cupola':
            y += .18
            b.tube((0,y-.221,0),(0,y+.953,0),r+.24,r+.143,'stone',16)
            b.tube((0,y+.857,0),(0,y+1.151,0),r+.255,r+.286,'trim',16)
            y += 1.124
            profile=[(y+rise*sin(k*pi/18), (r+.143)*cos(k*pi/18)) for k in range(10)]
        else:
            y = lantern(b,y,r,site['stage'])
            if cap == 'stepped':
                b.tube((0,y,0),(0,y+1.23,0),r+.312,r*.674,roof,16)
                b.tube((0,y+1.186,0),(0,y+2.73,0),r*.69,r*.665,'stone',16)
                for t in (1.456,2.384,2.614):
                    b.tube((0,y+t,0),(0,y+t+.133,0),r*.721,r*.715,'trim',16)
                y += 2.731
                r *= .738
            profile=[(y,r+.48),(y+.195,r+.505),(y+rise*.174,r*.827),
                     (y+rise*.764,r*.206),(y+rise,.024)]
        for (a,ra),(c,rc) in zip(profile, profile[1:]):
            b.tube((0,a,0),(0,c,0),ra,max(.012,rc),roof,16)
            for k in range(8):
                t=k*pi/4
                b.tube((ra*sin(t),a,ra*cos(t)),(rc*sin(t),c,rc*cos(t)),.039,.028,'metal',5)
        top = profile[-1][0]
    b.tube((0,top-.062,0),(0,top+.425,0),.177,.071,'trim',10)
    b.tube((0,top+.373,0),(0,top+.643,0),.159,.074,'gold',10)
    b.tube((0,top+.609,0),(0,top+1.541,0),.086,.012,'metal',8)
    return top+1.541


def tower(Batch, facade, site):
    b = Batch()
    rooms(b,site,facade)
    apex = crown(b,site)
    # The rear is keyed to the retaining face. Keep its full thickness
    # under a short tower. Adjacent lots begin within 20 cm of the sides.
    r = site['size']*.5
    def moulding(value):
        t = value-r-.073
        return value if t <= 0. else r+.073+.077*t/(t+.077)
    def fitted(x,y,z):
        if y < 46.647:
            z = -moulding(-z)
        if y < 27.29:
            x = moulding(x) if x>0 else -moulding(-x)
        return x,y,z
    b.v = [fitted(*p) for p in b.v]
    return b,apex
