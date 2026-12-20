"""Water and joint erosion on the eastern face of Mindolluin.

Authoring only. The large ridges, their passes and the terrace behind
Rath Dínen come from the city survey. Shape the smaller faces between
them once, in metres on the 8 m mountain grid. Vegetation, collision,
the two terrain meshes and the projected sunlight use that same result.
"""
from math import ceil, floor
import numpy as np
from mindolluin import old_way, HALLOW

WEST,EAST,NORTH,SOUTH=-2274.,-398.,-1510.,1280.


def ease(a,b,x):
    k=np.clip((x-a)/(b-a),0.,1.)
    return k*k*(3.-2.*k)


def noise(u,v):
    """Continuous joint map, independent of the order of the samples."""
    i=np.floor(u).astype(np.int32)
    j=np.floor(v).astype(np.int32)
    f=ease(0,1,u-i)
    g=ease(0,1,v-j)
    def lattice(dx,dz):
        k=(i+dx).astype(np.uint32)*1836311903+(j+dz).astype(np.uint32)*2971215073
        k=(k^(k>>16))*2246822519
        k=(k^(k>>13))*3266489917
        return (k^(k>>16))*(2./4294967296)-1.
    return (lattice(0,0)*(1.-f)+lattice(1,0)*f)*(1.-g)+(lattice(0,1)*(1.-f)+lattice(1,1)*f)*g


def bell(h,passes=1):
    # Do not let the southern foot receive material from the northern wall.
    for _ in range(passes):
        a=np.pad(h,((1,1),(0,0)),mode='edge')
        b=np.pad((a[:-2]+a[2:]+2.*h)*.25,((0,0),(1,1)),mode='edge')
        h=(b[:,:-2]+b[:,2:]+2.*b[:,1:-1])*.25
    return h


def catchment(h,dx,dz):
    """Follow steepest descent, accumulating the upstream area of
    each cell. Crests divide basins. Keep water in closed hollows."""
    k=np.arange(h.size).reshape(h.shape)
    slope=np.zeros_like(h)
    route=k.copy()
    for i,j in [(0,1),(1,0),(-1,0),(0,-1),(-1,1),(1,1),(-1,-1),(1,-1)]:
        other=np.roll(h,(i,j),(0,1))
        down=(h-other)/np.hypot(i*dz,j*dx)
        if i:down[0 if i==1 else -1,:]=0.
        if j:down[:,0 if j==1 else -1]=0.
        mask=down>slope
        route[mask]=k[mask]-i*h.shape[1]-j
        slope[mask]=down[mask]
    route=route.ravel()
    rain=np.ones(h.size)
    for i in np.argsort(h.ravel())[::-1]:
        j=route[i]
        if i!=j:rain[j]+=rain[i]
    return rain.reshape(h.shape),slope


def rockfall(bed,debris,dx,dz,passes=32):
    """Move a finite thickness of loose rock without cutting the bed again.

    At each pass distribute just the unstable part between lower neighbours.
    A shallow bench arrests a fall until the accumulating pile overtops it.
    Every transfer is paired, including transfers at the edge of the survey.
    The notional resting grade and duration are modelling choices.
    """
    cover=debris.astype(float,copy=True)
    slopes=[]
    for row in (-1,0,1):
        for col in (-1,0,1):
            if not (row or col):continue
            src=(slice(max(-row,0),min(bed.shape[0]-row,bed.shape[0])),
                 slice(max(-col,0),min(bed.shape[1]-col,bed.shape[1])))
            dst=(slice(src[0].start+row,src[0].stop+row),
                 slice(src[1].start+col,src[1].stop+col))
            slopes.append((src,dst,.685*np.hypot(row*dz,col*dx)))
    for _ in range(passes):
        surface=bed+cover
        weight=np.zeros_like(cover)
        height=np.zeros_like(cover)
        drops=[]
        for src,dst,rest in slopes:
            excess=np.maximum(0.,surface[src]-surface[dst]-rest)
            np.maximum(height[src],excess,out=height[src])
            fraction=(excess/rest)**2
            weight[src]+=fraction
            drops.append(fraction)
        transfer=np.minimum(cover,.385*height)
        q=np.divide(transfer,weight,out=np.zeros_like(cover),where=weight>0.)
        cover-=transfer
        for (src,dst,_),fraction in zip(slopes,drops):
            cover[dst]+=fraction*q[src]
    return cover


def scree(bed,step):
    """Estimate loose surface cover from the final four-metre survey.

    Run the same transfer on the exposed faces including their projecting
    lips and the uncut shoulder. A narrow, sheltered bench can retain a
    pale fan even if the slopes above and below it are both bare. This
    pass maps the surface of the finished mesh without raising it again.
    """
    walls=bell(bed,2)
    north,east=np.gradient(walls,step)
    grade=np.hypot(north,east)
    source=ease(.63,1.36,grade)*ease(34.,107.,bed)
    source*=.19+.23*np.clip(bed-walls,0.,4.)
    loose=rockfall(bed,source,step,step,passes=36)
    # Spread the individual gully mouths over the width of the talus
    # toe. Suppress the same material on exposed vertical faces.
    cover=.31*loose+.46*bell(loose,2)+.23*bell(loose,11)
    return (1.-np.exp(-1.57*cover))*(1.-ease(.72,1.65,grade))


def hollows(x,z,slip):
    """Steep, recurved headwalls. The trough opens along the local fall line.

    These are analogues of mountain cirques and hanging valleys. No glacier
    or particular rock type is established for Mindolluin by the text.
    """
    cut=np.zeros_like(slip)
    ribs=np.zeros_like(slip)
    for cx,cz,azimuth,length,width,depth in (
            (-1654.,-704.,-.57,425.,191.,122.),
            (-1356.,-491.,-.25,348.,141.,78.),
            (-1016.,345.,.62,256.,126.,86.),
            (-771.,211.,.92,193.,105.,75.),
            (-845.,-343.,-.75,198.,97.,54.)):
        c,s=np.cos(azimuth),np.sin(azimuth)
        u=((x-cx)*c+(z-cz)*s)/length
        v=(-(x-cx)*s+(z-cz)*c+19.*slip)/width
        bend=v+.16*u*u-.17*u
        # A scalloped back, two sharp shoulders and a shallow,
        # elongated sill. Leave interlocking ribs between the cuts.
        rim=bend*bend+np.minimum(u+.04,0.)**2*1.6
        head=1.-ease(.35,1.04,rim+.08*slip)
        scoop=head*(1.-ease(-.22,1.35,u))
        wall=np.exp(-((rim-1.12)/.37)**2)*ease(1.44,.15,u)
        cut=np.maximum(cut,depth*scoop)
        ribs=np.maximum(ribs,.32*depth*wall)
    return cut-ribs


def reserve(x,z,h):
    """Protect the paved shoulder, the old way and the field below the snows."""
    along=x[1]-x[0]
    step=z[1]-z[0]
    # A thin band round actual bends keeps the old step seats.
    gap=np.full_like(h,107.)
    for a,c in old_way():
        i,j=int((a-x[0])/along),int((c-z[0])/step)
        lo,hi=max(0,i-15),i+16
        ia,ib=max(0,j-15),j+16
        k=gap[ia:ib,lo:hi]
        if k.size:
            np.minimum(k,np.hypot(x[None,lo:hi]-a,z[ia:ib,None]-c),out=k)
    x,z=x[None,:],z[:,None]
    cliff=np.minimum.reduce(np.broadcast_arrays(x-WEST,EAST-x,z-NORTH,SOUTH-z))
    w=ease(0.,82.,cliff)*ease(47.,178.,h)*(1.-ease(1095.,1746.,h))
    w*=ease(24.,84.,gap)
    w*=ease(73.,178.,np.hypot(x-HALLOW[0],z-HALLOW[2]))
    # Keep the section directly behind the Street of the Silent and
    # the nearby high-resolution rock brow under the observer.
    w*=np.maximum(ease(12.,57.,abs(z)),ease(-596.,-827.,x))
    w*=1.-ease(-626.,-496.,x)*(1.-ease(83.,168.,abs(z)))
    w*=ease(116.,216.,np.hypot(x+719.,z+219.))
    # Keep the axial divide between the forepeak and the main summit.
    # The headwalls fall away on either side of the narrow saddle.
    spine=ease(-1330.,-1090.,x)*ease(-649.,-808.,x)
    w*=1.-.81*spine*(1.-ease(14.,106.,abs(z+.095*(-x-430.))))
    return w


def folds(xs,zs,h):
    weight=reserve(xs,zs,h)
    dx,dz=xs[1]-xs[0],zs[1]-zs[0]
    x,z=xs[None,:],zs[:,None]
    mid=bell(h,5)
    field=bell(mid,35)
    # Inclined faults intersect broad gullies along the flanks, with
    # a separate system of much harder projecting, discontinuous beds.
    slip=noise((x-.59*z)/173.,(z+field*.48)/143.)
    cut=noise((z-.53*x)/62.+5.,(field+.37*z)/146.)
    u=z+.169*x+.37*field+31.*slip
    v=field+.34*x-.33*z+43.*slip+14.*cut
    j=noise(u/104.+7.1,v/176.-4.7)
    a=noise((u-.35*v)/43.,(v+.39*u)/98.+1)
    q=noise((v+.19*u)/47.,(u-.11*v)/284.)
    drive=noise((v+.63*u)/255.+6.2,(u-.32*v)/275.)
    notch=1.-ease(.026,.35,abs(a+.21*j+.113*q))
    step=ease(-.1,.19,q-.26*j)
    k=noise((z-.32*x+17.*j)/85.,(x+.23*z+6*slip)/51.)
    weak=ease(-.42,.51,noise((x-.46*z)/174.,(z+.21*x)/169.))
    planes=47.*drive+26.*j+17.*k+(step-.49)*(17.+18.*weak)+11.*q
    rock=mid*.37+field*.28+h*.35
    basin=hollows(x,z,slip)
    # Resistant layers stand proud across an entire face. The same
    # dip controls the smaller projecting rock plates and the shader.
    bed=field+.21*x+.53*z+32.*slip
    ledge=noise((x-.3*z)/271.,bed/46.+7.)
    strata=(ease(-.22,.19,ledge)-.5)*(12.+20.*(1.-weak))
    heights=rock+planes-18*notch+strata-basin
    # Feed the channel solver the broad slope, not individual chips.
    # Hard rock breaks into shelves. Softer beds yield to runoff.
    rain,grade=catchment(bell(heights,4),dx,dz)
    spill=np.log(np.maximum(1.,rain*.71))**1.17
    wet=bell(spill,1)*.52+bell(spill,6)*.48
    shear=11.*(grade-.47)*wet
    loss=np.clip(shear,0,55)*(.42+.75*weak)
    fine=noise((u+v*.49)/18.,(v-u*.34)/27.)
    scab=noise((u-v*.17)/22.-19.,(v+.22*u)/16.)
    cracks=5.1*scab+6.6*fine-4.9*(1.-abs(scab))**5
    rim=5.6*(1.-abs(q))**5-3.1*notch
    # Rock torn from exposed ridges and runoff channels comes to rest
    # below the cliff. Some of the fines are carried out of the survey.
    detached=np.maximum(0.,heights-bell(heights,4))*.61
    elevation=heights-loss-detached
    talus=rockfall(elevation,(.39*loss+detached)*weight,dx,dz)
    apron=1.-ease(2.,11.,talus)
    change=elevation+talus-h+(cracks+rim)*apron+9.
    return h+weight*96.*np.tanh(change/105.)


def contains(x,z,margin=0.):
    return WEST-margin<x<EAST+margin and NORTH-margin<z<SOUTH+margin


def channels(sample,x0,z0,sx,sz,split):
    """Sample the original grid including a 160 m apron around the mask.
    Interpolate its change in elevation on the adjacent 4 m and 24 m
    surveys. The interpolation vanishes before the outermost grid cell.
    """
    def axis(start,end,origin,step):
        lo=floor((start-160.-origin)*split/step)
        hi=ceil((end+160.-origin)*split/step)
        return [origin+step*(k/split) for k in range(lo,hi+1)]
    x=axis(WEST,EAST,x0,sx)
    z=axis(NORTH,SOUTH,z0,sz)
    h=np.array([[sample(a,c) for a in x] for c in z])
    shift=folds(np.array(x),np.array(z),h)-h
    def displacement(a,c):
        if not contains(a,c):return 0.
        f=(a-x[0])*split/sx
        g=(c-z[0])*split/sz
        i,j=int(f),int(g)
        u,v=f-i,g-j
        t=shift[j,i]*(1.-u)+shift[j,i+1]*u
        b=shift[j+1,i]*(1.-u)+shift[j+1,i+1]*u
        return float(t*(1.-v)+b*v)
    return displacement
