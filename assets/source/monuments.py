"""Carved tables in the House of the Stewards, in local metres.

The pillow is at -Z and the feet point into the aisle. The sleeping forms,
stone pillows and vacant table are from The Return of the King V.4. The
ornament, gestures within the folded hands and dress are studies in relief.
"""
from math import cos, sin, pi, tau

import sculpture

SLAB=1.0415


def join(b,previous,ring,shade,mat='statuary'):
    if previous:
        for i in range(len(ring)):
            b.quad(previous[i-1],previous[i],ring[i],ring[i-1],mat,shade)
    else:
        b.face(ring[::-1],mat,shade)
    return ring


def moulding(b,z,profile,mat='marble'):
    """Courses mitred at the corners, each given by height and half-spans."""
    last=None
    for y,x,d,shade in profile:
        ring=[(x,y,z+d),(x,y,z-d),(-x,y,z-d),(-x,y,z+d)]
        last=join(b,last,ring,shade,mat)
    b.face(last,mat)


def pillow(b):
    # Re-cut a rectangular block into a cushion. Keep a hollow for the nape.
    last=None
    for h,rx,rz,k in ((-.005,.219,.206,0),(.031,.248,.232,0),(.084,.269,.231,0),
                     (.088,.277,.236,0),(.097,.277,.236,0),(.101,.269,.232,0),
                     (.129,.26,.226,0),(.165,.23,.198,.013),(.181,.166,.164,.015),
                     (.166,.126,.112,.014),(.14,.059,.059,.007)):
        ring=[]
        for i in range(32):
            a=i*tau/32
            s,c=sin(a),cos(a)
            scale=(s**6+c**6)**(-1/6)
            ring.append((rx*scale*s,SLAB+h-k*c,-.874+rz*scale*c))
        last=join(b,last,ring,.825 if h==.097 else .945,'marble')
    b.face(last,'marble')


def shoe(b,sign,y,variant):
    # Each horizontal section runs from the vamp back to the sole. The
    # lower part projects into the robe. Set the heels down, with the feet
    # turned slightly outwards and the two toes at different inclinations.
    rows=((-.004,.026,.833,.958),(.009,.037,.823,.971),(.025,.042,.792,.974),
          (.068,.043,.764,.973),(.108,.039,.786,.962),(.139,.041,.846,.96),
          (.168,.049,.883,.966),(.202,.054,.906,.973),(.224,.052,.919,.972),
          (.242,.045,.926,.969),(.264,.028,.937,.966),(.273,.008,.947,.96))
    last=sole=None
    for h,w,back,front in rows:
        turn=.197+.06*sin(variant+sign)
        x=sign*(.091+h*turn)
        shift=h*(.046*sin(variant-sign)+.022)
        def p(u,z):return (x+w*u,y+h,z+shift)
        ring=[]
        for j in range(16):
            a=tau*j/16
            ring.append(p(sin(a),.5*(back+front)+(front-back)*.5*cos(a)))
        last=join(b,last,ring,.838)
        edge=[p(u,front+t) for u,t in ((-.88,.012),(.88,.012),(1.04,.008),
              (1.04,-.006),(.92,-.012),(-.92,-.012),(-1.04,-.006),(-1.04,.008))]
        sole=join(b,sole,edge,.713)
    b.face(last,'statuary',.84)
    b.face(sole,'statuary',.76)


def mantle(b,y,variant):
    """The back lies on the slab. Fold the hem over the two shins."""
    # Distance along the slab, breadth, crest, and height left at the edge.
    rows=((-.636,.119,.242,.121),(-.571,.171,.245,.097),(-.515,.223,.275,.064),
          (-.446,.244,.292,.034),(-.388,.248,.301,.014),(-.297,.257,.293,.003),
          (-.211,.269,.279,.002),(-.149,.284,.272,.003),(-.089,.259,.26,.002),
          (-.044,.223,.252,.002),(-.011,.209,.266,.003),(.059,.212,.282,.003),
          (.131,.227,.294,.002),(.227,.23,.288,.002),(.304,.235,.268,.003),
          (.389,.246,.25,.002),(.454,.254,.246,.003),(.507,.261,.248,.003),
          (.553,.262,.241,.001),(.591,.26,.22,.002),(.686,.26,.201,.002),
          (.744,.264,.188,.002),(.792,.274,.19,.003),(.805,.277,.196,.003),
          (.82,.281,.195,.003),(.828,.279,.169,.003),(.813,.258,.126,.002))
    last=None
    for i,(z,radius,h,rim) in enumerate(rows):
        ring=[]
        for j in range(49):
            a=pi*j/48
            s,c=sin(a),cos(a)
            k=min(1.,max(0.,2*z))
            phase=.38*sin(variant+z*4.85)+.32*sin(a*3+variant)
            fold=(15+variant%3)*a+phase+.517*cos(a*5+z*6.1)
            flute=.016*cos(fold)+.004*cos(fold*2-.48)
            # Fine pleats run into a girdle at the waist, then open out
            # around the knees. The mantle pools at the sides of each elbow.
            depth=flute*(.447+.553*min(1.,abs(z+.064)*3.))
            split=k*s**3*(.014-.04*max(0.,cos(c*5.58)))
            v=rim+(h-rim)*s**1.25+split+depth*s
            x=c*(radius+depth)+.007*s*sin(variant+z*6)
            hem=k*(.014*cos(5*a+variant)+.012*cos(fold)+.021*c**4)
            ring.append((x,y+v,z+hem+.006*cos(4*a+variant)))
        ring.extend([(ring[-1][0]*.97,y-.004,ring[-1][2]),
                     (ring[0][0]*.97,y-.004,ring[0][2])])
        shade=.758 if i in (23,25) else .85+.027*(variant%4)
        last=join(b,last,ring,shade)
    # The return of the hem is concave. Close it in strips onto the slab.
    for j in range(48):
        p,q=last[j:j+2]
        b.quad(p,q,(q[0],y-.003,q[2]),(p[0],y-.003,p[2]),'statuary',.733)
    # The belt holds the narrower robe in the middle of the spread cloak.
    last=None
    for z,lip in ((-.091,-.019),(-.088,.009),(-.081,.01),(-.077,.006),
                  (-.048,.006),(-.044,.01),(-.036,.01),(-.033,-.019)):
        ring=[]
        for j in range(32):
            a=tau*j/32
            ring.append(((.193+lip)*cos(a),y+.136+(.132+lip)*sin(a),z+.009*cos(a+.4*variant)))
        last=join(b,last,ring,.828 if lip==.01 else .741)
    b.face(last,'statuary',.827)


def effigy(b,variant):
    y=SLAB
    mantle(b,y,variant)
    head=type(b)()
    sculpture.head(head,(variant%3-1)*.056,variant,crown=False,resting=True)
    head.v=[(x,y+.244+z,.776-h) for x,h,z in head.v]
    b.append(head)
    b.tube((0,y+.171,-.537),(0,y+.24,-.752),.071,.066,'statuary',16)
    # A high collar between the fall of the hair and the mantle.
    last=None
    for z,rx,h in ((-.706,.068,.297),(-.679,.085,.319),(-.649,.094,.317),
                   (-.64,.092,.308),(-.627,.093,.306),(-.586,.13,.299),
                   (-.567,.134,.303),(-.553,.142,.296),(-.519,.171,.207)):
        ring=[]
        for j in range(28):
            a=tau*j/28
            ring.append((rx*cos(a),y+.189+(h-.189)*sin(a),z+.018*sin(a)**3))
        last=join(b,last,ring,.81 if z in (-.64,-.567) else .939)
    b.face(last,'statuary',.85)
    arms=type(b)()
    # Each chain is cut in one pass, with a continuous tangent at its low
    # point. Bury its ends in the two clasps on the shoulders.
    for k in range(3):
        chain=[]
        for i in range(-7,8):
            u=i/7
            chain.append((.159*u,1.327-.026*k+(.055+.013*k)*u*u,
                          .177-.072*u*u,.01+.006*u*u))
        sculpture.carving(arms,chain,.89+.026*k)
    for sign in (-1,1):
        shoe(b,sign,y,variant)
        sculpture.carved_arm(arms,sign,sign==(1 if variant%2 else -1),variant,resting=True)
        x=sign*.157
        for z,r,z2,r2 in ((.075,.04,.143,.037),(.143,.04,.151,.039),
                           (.151,.031,.155,.029),(.155,.019,.167,.011)):
            arms.tube((x,1.367,z),(x,1.367,z2),r,r2,'trim',16,.934)
    arms.m=['statuary']*len(arms.f)
    arms.v=[(x,y+.14+z,.924-h) for x,h,z in arms.v]
    b.append(arms)


def frieze(b,w,variant):
    """A low relief of leaves to either side of a circular boss."""
    y=.91
    for z,r,depth,r2,shade in ((1.268,.079,1.287,.077,.775),(1.287,.072,1.296,.063,.952),
                                (1.296,.053,1.3,.049,.71),(1.3,.028,1.314,.018,.973)):
        b.tube((0,y,z),(0,y,depth),r,r2,'statuary',20,shade)
    n=6+variant%3
    for j in range(n):
        a=tau*j/n
        b.tube((.012*cos(a),y+.012*sin(a),1.299),(.049*cos(a),y+.049*sin(a),1.302),
               .012,.008,'statuary',7)
    for sign in (-1,1):
        end=w*.5-.062
        b.tube((sign*.053,y,1.271),(sign*end,y,1.281),.011,.005,'statuary',8,.892)
        for j in range(5):
            x=.066+j*(end-.12)/5
            for side in (-1,1):
                def p(dx,dy,z):return (sign*(x+dx),y+side*dy,1.269+z)
                mid=p(.047,.024,.024)
                rim=[p(0.,0.,.008),p(.045,.008,.009),p(.09,.046,.006),
                     p(.052,.045,.013),p(.018,.029,.009)]
                if sign*side<0:rim.reverse()
                for k,point in enumerate(rim):
                    b.face((mid,rim[k-1],point),'statuary',.964)


def table(b,variant,empty=False):
    """The wider table nearest the door is bare."""
    w=1.643 if empty else 1.176
    r=w*.5
    for z in (-.844,.844):
        moulding(b,z,[(0.,r*.974,.347,.756),(.099,r*.974,.347,.892),
                      (.164,r*.92,.29,.93),(.18,r*.92,.29,.827),(.224,r*.746,.214,.74),
                      (.598,r*.746,.214,.835),(.638,r*.852,.252,.791),
                      (.676,r*.918,.288,.915),(.712,r*.918,.288,.952)])
        for side in (-1,1):
            x=side*r*.746
            b.tube((x,.173,z),(x,.673,z),.086,.096,'statuary',16,.933)
            for k in (.207,.579,.631):
                b.tube((x,k,z),(x,k+.029,z),.104,.108,'marble',16,.875)
    b.box((0,.384,0),(.125,.21,1.84),'trim')
    moulding(b,0,[(.692,r-.069,1.231,.76),(.761,r-.069,1.231,.936),(.795,r,1.304,.89),
                  (.82,r,1.304,.945),(.841,r-.028,1.27,.949),(.848,r-.033,1.27,.718),
                  (.971,r-.033,1.27,.861),(.988,r-.029,1.281,.726),
                  (1.006,r+.018,1.318,.889),(1.017,r+.022,1.322,.984),
                  (1.032,r+.022,1.322,.99),(SLAB,r+.012,1.312,.974)])
    frieze(b,w,variant)
    if not empty:
        pillow(b)
        effigy(b,variant)
