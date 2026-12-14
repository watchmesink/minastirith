"""Joinery for dwellings. +Z is out of the facade, Y is in metres."""
from math import cos, hypot, sin, tau


def timber(b, start, end, z, height, depth, shade=1, bevel=.008, mat='wood'):
    """Dressed stock with the long grain along the piece, including on slopes.

    Cut a rectangular prism with its four arrises planed off. The end grain
    and the sides have separate UVs so the grain follows even a narrow rail.
    """
    x,y = start
    dx,dy = end[0]-x,end[1]-y
    length = hypot(dx,dy)
    vx,vy = dx/length,dy/length
    h,d,c = height*.5,depth*.5,bevel
    section = [(-h+c,-d),(h-c,-d),(h,-d+c),(h,d-c),
               (h-c,d),(-h+c,d),(-h,d-c),(-h,-d+c)]
    def rim(cx,cy):
        return [(cx-vy*a,cy+vx*a,z+k) for a,k in section]
    p,q = rim(*start),rim(*end)
    grain = (x*.423+y*.273+z*.079)%1
    def uv(a,k):
        return (grain+a*.79,k*.79)
    b.face(p[::-1],mat,shade*.82,[uv(*s) for s in reversed(section)])
    b.face(q,mat,shade*.86,[uv(*s) for s in section])
    u = 0
    for j,(a,k) in enumerate(section):
        u1 = u+hypot(a-section[j-1][0],k-section[j-1][1])
        b.face([p[j-1],p[j],q[j],q[j-1]],mat,shade,
               [uv(u,0),uv(u1,0),uv(u1,length),uv(u,length)])
        u = u1


def tread(b,x,y,z,length,width,sign,shade):
    """Project the rounded nose beyond the riser. Top at exactly y."""
    profile = [(.011,-.185),(length+.012,-.185),(length+.012,0),
               (-.014,0),(-.029,-.012),(-.029,-.034),(.011,-.043)]
    p,q = [[(x+sign*u,y+h,z+sign*s*width/2) for u,h in profile] for s in (-1,1)]
    b.face(p[::-1],'paving',shade)
    b.face(q,'paving',shade)
    for j in range(len(profile)):
        b.quad(p[j-1],p[j],q[j],q[j-1],'paving',shade*(1.095 if j in (3,4) else .914))


def stair_flight(b,x0,y0,x1,y1,z,width,count,style,outer):
    """Sawn strings, tenoned spindles and a chamfered handrail."""
    dx,dy = x1-x0,y1-y0
    s = 1 if dx>0 else -1
    tone = (.927,.721,1.018,.826)[style%4]
    for j in range(count):
        tread(b,x0+dx*j/count,y0+dy*(j+1)/count,z,abs(dx)/count,width,s,.874+.053*(j%3))
    def point(t,offset):
        return x0+dx*t, y0+dy*t+offset
    for edge in (-1,1):
        # Recess the sawn strings 20 mm below the nose of each step.
        zz = z+edge*.48
        timber(b,point(0,-.132),point(1,-.132),zz,.236,.121,.88*tone,.012)
        if edge<0 and not outer:continue  # Wall side of the upper run.
        # The two inside rails are separate, one on each flight. Leave
        # sufficient room at the meeting point, where they cross in elevation.
        zz = z+edge*.483
        timber(b,point(-.009,.984),point(1.009,.984),zz,.084,.108,1.078*tone,.014)
        timber(b,point(0,.228),point(1,.228),zz,.057,.063,.914*tone,.006)
        rhythm = (3,4,4,3)[style%4]
        for j in range(count+1):
            if style%3==0 and j%2 and j%rhythm:continue
            post = j%rhythm==0
            r = (.118 if j in (0,count) else .087) if post else .043
            x,y = point(j/count,0)
            if not post:
                b.box((x,y+.603,zz),(r,.726,r),'wood',shade=.894*tone)
                if style%3==1:
                    b.box((x,y+.715,zz),(r+.017,.054,r+.017),'metal')
                continue
            bottom = max(y0-.018,y-.189)
            crown = y+(1.173 if j in (0,count) else .969)
            timber(b,(x,bottom),(x,crown),zz,r,r,tone)
            for lift in (.197,.831):
                b.box((x,y+lift,zz),(r+.012,.053,r+.012),'metal')
            if j in (0,count):
                b.box((x,crown-.076,zz),(r+.022,.042,r+.022),'wood',shade=tone)
                b.box((x,crown-.018,zz),(r+.029,.045,r+.029),'metal')
                b.tube((x,crown,zz),(x,crown+.047,zz),r*.72,r*.22,'patina',8)
            if j:
                b.tube((x,y-.096,zz+.053),(x,y-.096,zz+.079),.031,.024,'metal',8)


def landing_support(b,x,y,z):
    """Moulded base, cap and bearing immediately below the stone slab."""
    for cy,h,w,m in ((.102,.213,.298,'stone'),(.246,.083,.273,'trim'),
                     (.313,.064,.239,'stone'),(y-.322,.172,.308,'trim'),
                     (y-.452,.103,.269,'stone'),(y-.531,.056,.245,'trim')):
        b.box((x,cy,z),(w,h,w),m)


def pull(b,x,y,z,finish):
    """Backplate, hanging D ring and pivot, in the door plane."""
    # Each post meets the strap and the ring in depth.
    b.tube((x,y,z-.011),(x,y,z+.017),.061,.049,'metal',8)
    b.tube((x,y,z+.014),(x,y,z+.069),.026,.023,finish,7)
    def ring(i):
        a = i*tau/20
        pts = []
        for j in range(8):
            q = tau*j/8
            r = .0105*cos(q)
            pts.append((x+sin(a)*(.047+r), y-.067+cos(a)*(.067+r),
                        z+.053-.011*cos(a)+.0105*sin(q)))
        return pts
    prev = ring(0)
    for i in range(1,21):
        edge=ring(i)
        for j in range(8):
            b.quad(prev[j-1],prev[j],edge[j],edge[j-1],finish)
        prev=edge


def leaves(b,x,y,z,width,rise,style,pair=True):
    """Frame the threshold with oak leaves and hand-worked metal straps.

    The back face at -250 mm closes the reveal. All the joinery remains
    shy of the front, keeping the narrowest stair landing clear.
    """
    tone=((1.,.78,.65),(.894,.928,1.07),(.46,.687,.94),(.954,.97,.809),
          (.827,.53,.415),(.53,.84,.793),(.768,.728,.582),(.968,.89,.774))[style%8]
    stud = ('patina','metal','gold','patina')[style%4]
    low = y+(.134 if pair else .076)
    high = y+rise-.023
    span = width*.5 if pair else width
    gap = .014
    post = .068 if pair else .053
    length = span-2*post-gap
    count = max(3,round(length/.153))
    for side in ((-1,1) if pair else (1,)):
        cx=x+side*span*.5 if pair else x
        # Sawn boards, narrow stiles and a worn bottom rail above the sill.
        for j in range(count):
            q = cx+length*((j+.5)/count-.5)
            tint = .914+.193*((j*9+style*7+side)%5)
            b.box((q,(low+high)*.5,z-.232),(length/count-.008,high-low,.039),
                  'wood',shade=tuple(tint*c for c in tone)+(1.,))
        for sign in (-1,1):
            b.box((cx+sign*(span-post-gap)*.5,(high+low)*.5,z-.221),
                  (post,high-low,.054),'wood',shade=1.08)
        for y0,w in ((low+.09,.18),(high-.074,.148)):
            timber(b,(cx-length*.5,y0),(cx+length*.5,y0),z-.208,w,.035,.934,.006)
        for q in (low+.356,high-.376):
            pivot=cx+side*(span*.5-.061)
            end=cx-side*span*(.211+.057*(style%3))
            b.box(((pivot+end)*.5,q,z-.185),(abs(end-pivot),.074,.026),'metal')
            b.tube((pivot,q-.124,z-.163),(pivot,q+.123,z-.163),.023,.026,'metal',7)
            b.tube((end,q,z-.204),(end,q,z-.164),.072,.052,'metal',4)
            for frac in (.17,.59,1.):
                vx=pivot+frac*(end-pivot)
                b.tube((vx,q,z-.176),(vx,q,z-.149),.021,.012,stud,5)
        pull(b,cx-side*(span*.5-.147),y+1.244,z-.209,stud)
    if pair:
        # A stop behind the meeting line reads as a single dark joint.
        b.box((x,(low+high)*.5,z-.219),(.012,high-low,.032),'metal')


def add_doors(collection,houses,Batch,transform):
    """Share each door mesh within a district, in local coordinates.

    Quantizing a ten-millimetre ring together with an entire circuit of
    masonry distorts the ring. The six door sizes have their own small
    coordinate frames. GLB instances retain their precise thresholds.
    """
    models = {}
    for position,yaw,openings in houses:
        for origin,width,height in openings:
            size = (round(width,4), round(height,4))
            model = models.get(size)
            if model is None:
                style = {1.7:0, 1.64:7, 2.9:6, 1.52:5, 1.052:2, .986:4}.get(size[0],1)
                leaf = Batch()
                leaves(leaf,0,0,0,width,height,style,pair=width>1.14)
                model = leaf.object(f'Oak door {size[0]} × {size[1]}',collection)
                models[size] = model
            else:
                model = model.copy()
                collection.objects.append(model)
            model.yaw = yaw
            model.position = transform(origin,position,yaw)


def board_uv(points):
    """Use worked length, not world Y, for the grain of a timber face.

    This also covers rails, tilted braces and the curved segments of wheel
    rims. The rings and joints on individually carved pieces keep their
    own UVs. End faces take the shorter of the two possible repeats.
    """
    from math import sqrt
    x,y,z=points[0]
    a,b=points[1],points[3]
    u,v,w=a[0]-x,a[1]-y,a[2]-z
    i,j,k=b[0]-x,b[1]-y,b[2]-z
    first=u*u+v*v+w*w
    last=i*i+j*j+k*k
    if first<last:
        u,v,w,i,j,k=i,j,k,u,v,w
        first,last=last,first
    if min(first,last)<1e-11:return None
    length=sqrt(first)
    u/=length;v/=length;w/=length
    along=i*u+j*v+k*w
    i-=u*along;j-=v*along;k-=w*along
    width=sqrt(i*i+j*j+k*k)
    if width<1e-7:return None
    # Stable board-to-board offsets survive translations of the entire
    # building. Keep them small to conserve texture-coordinate precision.
    s=(.3127*x+.7571*y-.56183*z)%1
    t=(.781*x-.428*y+.601*z)%1
    return [(s+((a-x)*i+(b-y)*j+(c-z)*k)*.819/width,
             t+((a-x)*u+(b-y)*v+(c-z)*w)*.784) for a,b,c in points]
