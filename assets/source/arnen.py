"""Emyn Arnen, the outlying group inside Anduin's bend.

Working map of Gondor, c. 1948. The contour at the west and the three
principal summits guide the composition. The levels are a reading of
relief, in metres, with no claim to be surveyed canonical heights.
A single generated field supplies the close, outer and horizon meshes.
"""
from functools import lru_cache

import numpy as np
from geography import river_centre, river_scale


# 48 m is finer than the main playable surface, even inside the hill insets.
WEST, NORTH, STEP, W, H = 0, -6912, 48, 1344, 896
# Plan positions on the author's grid. Westernmost crest, central crown,
# shorter eastern summit by the road into South Ithilien.
SUMMITS = ((13860, 13040, 571), (31340, 11510, 886), (46510, 13730, 737))


def smoothstep(lo,hi,v):
    t=np.clip((v-lo)/(hi-lo),0.,1.)
    return t*t*(3.-2.*t)


def noise(x,z,seed):
    """Smooth, independently seeded noise in two warped coordinates."""
    lx,lz=np.floor(x),np.floor(z)
    u,v=x-lx,z-lz
    u*=u*(3.-2.*u)
    v*=v*(3.-2.*v)
    a,b=int(lx.min()),int(lz.min())
    buf=np.random.default_rng(seed).uniform(-1,1,(int(lz.max())-b+2,int(lx.max())-a+2)).astype('f')
    i,j=lx.astype('i')-a,lz.astype('i')-b
    return (buf[j,i]*(1-u)+buf[j,i+1]*u)*(1-v)+(buf[j+1,i]*(1-u)+buf[j+1,i+1]*u)*v


def ravines(y):
    """Drain the slope into forks, carve tributaries and soften their lips."""
    idx=np.arange(y.size,dtype=np.int32)
    target=idx.copy()
    slope=np.zeros_like(y)
    for di in (-1,0,1):
        for dj in (-1,0,1):
            if not (di or dj):continue
            lower=np.roll(y,(-dj,-di),(0,1))
            fall=(y-lower)/np.float32(STEP*np.hypot(di,dj))
            hit=fall>slope
            target[hit.ravel()]=idx[hit.ravel()]+di+dj*W
            slope[hit]=fall[hit]
    drop=np.ones(y.size,'f')
    discharge=np.zeros_like(drop)
    for _ in range(38):
        discharge+=drop
        drop=.963*np.bincount(target,weights=drop,minlength=drop.size).astype('f')
    depth=np.log(discharge.reshape(y.shape))*(6.+13.*smoothstep(.08,.36,slope))
    for _ in range(2):
        depth=.42*depth+.145*sum(np.roll(depth,i,axis=j) for i in (-1,1) for j in (0,1))
    return y-smoothstep(12.,144.,y)*np.maximum(0.,depth-4.)


@lru_cache(maxsize=1)
def field():
    x=WEST+np.arange(W,dtype='f')[None,:]*STEP
    z=NORTH+np.arange(H,dtype='f')[:,None]*STEP
    # The west and north faces have long spurs towards the river. Break
    # their contours using smaller and increasingly local cross valleys.
    a=x+1271*noise(x/4910,z/6031,401)+362*noise(x/1350,z/1700,404)
    b=z+913*noise(x/4300,z/5410,403)+272*noise(x/1570,z/1180,414)
    a+=111*noise(a/620,b/830,533)
    b+=147*noise(a/723,b/621,343)
    def ridge(px,pz,h,rx,rz,bend,sharp):
        u=(a-px)+bend*(b-pz)
        v=(b-pz)-bend*(a-px)
        return np.float32(h)*np.exp(-((u/rx)**2+(v/rz)**2)**sharp)
    y=np.maximum.reduce([
        ridge(*SUMMITS[0],7950,5230,-.47,.68),
        ridge(*SUMMITS[1],9130,7180,.19,.61),
        ridge(*SUMMITS[2],6410,6030,-.23,.61),
        ridge(23210,14650,423,9220,3540,-.21,.69),
        ridge(34200,19330,552,8960,6100,.44,.87),
        ridge(42500,21890,381,4800,4940,-.47,.76),
    ])
    # Subsidiary ridges run obliquely down to grassy, low terraces.
    crest=np.maximum.reduce([
        ridge(8070,10760,284,2750,870,.53,.67),
        ridge(15780,7700,379,4580,1735,-.43,.67),
        ridge(20340,5230,238,4540,1270,-.34,.73),
        ridge(26800,6860,489,4460,1980,.69,.81),
        ridge(35100,5930,426,4350,1720,-.31,.68),
        ridge(47410,7620,281,6180,1850,.81,.69),
    ])
    y=np.maximum(y+.32*crest,crest+.15*y)
    # Incised faces on either side of a tilted bed of sedimentary rock.
    c=a+.31*b
    v=b-.29*a
    flanks=noise(c/5150,v/1860,673)
    valley=np.abs(noise(c/911,v/2710,384))
    forks=np.abs(noise(c/512+1.17*valley,v/1067,751))
    ribs=np.abs(noise((a-.33*b)/1710,(b+.23*a)/371,997))
    detail=124*flanks+103*(.33-valley)+59*(.39-forks)+54*(.4-ribs)
    detail+=19*noise(c/191,v/274,188)+8*noise(c/93,v/104,456)
    terrace=62+26*noise(a/2380,b/1250,352)+41*noise(a/3430,b/5910,439)
    bulk=y*(.93+.11*flanks)+detail*smoothstep(24.,244.,y)+terrace
    # The water winds around the foot of the outlier. Leave the banks
    # and the riverside grove free where they join the individual trees.
    reach=np.asarray([river_centre(t) for t in z[:,0].tolist()],'f')[:,None]
    span=np.asarray([river_scale(t) for t in z[:,0].tolist()],'f')[:,None]
    exposure=smoothstep(1150,3620,(x-reach)/span)
    exposure*=smoothstep(-6740,-460,z)*(1-smoothstep(24600,35510,z))
    exposure*=1.-smoothstep(51870,64100,x)
    relief=ravines(np.maximum(0.,bulk*exposure))
    return np.maximum(0.,relief).astype('f')


def sample(x,z):
    i=(x-WEST)/STEP
    j=(z-NORTH)/STEP
    if i<=0 or j<=0 or i>=W-1 or j>=H-1:return 0.
    a,b=int(i),int(j)
    u,v=i-a,j-b
    g=field()
    return ((float(g[b,a])*(1-u)+float(g[b,a+1])*u)*(1-v)+
            (float(g[b+1,a])*(1-u)+float(g[b+1,a+1])*u)*v)


def region(x,z):
    i=np.clip((x-WEST)/STEP,0,W-2)
    j=np.clip((z-NORTH)/STEP,0,H-2)
    a,b=i.astype('i'),j.astype('i')
    u,v=i-a,j-b
    g=field()
    return (((g[b,a]*(1-u)+g[b,a+1]*u)*(1-v)+
             (g[b+1,a]*(1-u)+g[b+1,a+1]*u)*v)).astype('f')
