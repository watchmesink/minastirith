"""Relief of the Ephel Dúath in the eastern sky and in reflected views.

The 1948 working map gives approximate plan positions. The heights, spurs
and erosion are interpretations. One atlas covers 98 by 295 kilometres.
Its channels encode height and horizontal normal, for linear GPU filtering.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'assets/source'))
import arnen
from arnen import smoothstep, noise
DATA = json.loads((ROOT/'assets/source/ephel-duath.json').read_text())
W,H = DATA['size']
DX,DZ = DATA['step']


def incise(ground):
    """Accumulate runoff down steepest descent on a half-resolution grid.
    The longer cuts organise the otherwise stationary detail into drainage
    basins. Deposit scree in protected hollows, cut less on the ridgelines.
    """
    def resize(a,w,h):
        return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BILINEAR))
    h,w=H//2,W//2
    reduced=resize(ground,w,h)
    y=reduced.ravel()
    order=np.arange(y.size,dtype='i')
    dest=order.copy()
    slope=np.zeros_like(reduced)
    for dz in (-1,0,1):
        for dx in (-1,0,1):
            if not dx and not dz:continue
            lower=np.roll(reduced,(-dz,-dx),(0,1))
            descent=(reduced-lower)/np.float32(2*np.hypot(dx*DX,dz*DZ))
            mask=descent>slope
            if dx:mask[:,0 if dx<0 else -1]=False
            if dz:mask[0 if dz<0 else -1]=False
            dest[mask.ravel()]=order[mask.ravel()]+dz*w+dx
            slope[mask]=descent[mask]
    water=np.full(y.shape,.8,dtype='f')
    running=np.ones(y.shape,dtype='f')
    for _ in range(24):
        running=np.bincount(dest,weights=.906*running,minlength=len(y)).astype('f')
        water+=running
    cuts=np.log1p(water.reshape(h,w))*(12+18*smoothstep(.05,.72,slope))
    return ground-(resize(cuts,W,H)-23.)*smoothstep(190.,1680.,ground)


def eastern_edge(x,z,foothill):
    """Sample the same piecewise linear edge as the regional mesh."""
    from city import BOUNDS, NEAR_BOUNDS, terrain_height
    _,east,north,south=BOUNDS
    rows=[north,*NEAR_BOUNDS[2:],south]
    knots=[np.linspace(a,b,int((b-a)/145)+1)[:-1] for a,b in zip(rows,rows[1:])]
    z0=np.concatenate([*knots,[south]])
    heights=[terrain_height(east,t) for t in z0]
    edge=np.interp(z,z0,heights).astype('f')
    # Match the existing bank in height and frequency before the spurs
    # take over. This also makes a continuous valley in the eastern view.
    ix=np.where(x[0]<38900)[0]
    iz=np.where((z[:,0]>north-2700)&(z[:,0]<south+2700))[0]
    outer=foothill.copy()
    heights=np.array([[terrain_height(float(a),float(b)) for a in x[0,ix]] for b in z[iz,0]],'f')
    band=np.ix_(iz,ix)
    blend=(1-smoothstep(33600.,38800.,x[:,ix]))*smoothstep(north-2250,north,z[iz])
    blend*=1-smoothstep(south,south+2210.,z[iz])
    outer[band]=outer[band]+(heights-outer[band])*blend
    reach=smoothstep(32100.,32390.,x)
    border=smoothstep(north-2010.,north,z)*(1.-smoothstep(south,south+2020.,z))
    return outer+(edge-outer)*border*(1.-reach)


def relief():
    x=DATA['west']+(np.arange(W,dtype='f')[None,:]+.5)*DX
    z=DATA['north']+(np.arange(H,dtype='f')[:,None]+.5)*DZ
    u,v,peak=np.array(DATA['survey']).T
    mx,mz=DATA['originPixel']
    scale=DATA['metresPerSquare']/DATA['squarePixels']
    px,pz=scale*(u-mx),scale*(v-mz)
    centre=np.interp(z,pz,px).astype('f')
    altitude=np.interp(z,pz,peak).astype('f')
    # Warp both coordinates before growing subsidiary spurs westward.
    u=x+3050*noise(x/17200,z/11230,3209)+810*noise(x/4370,z/3983,266)
    v=z+2380*noise(x/9540,z/12230,709)+637*noise(x/3910,z/3130,911)
    u+=196*noise(u/1257,v/1461,689)
    v+=224*noise(u/1219,v/1032,117)
    distance=u-centre
    serration=1610*noise(u/6060,v/5117,281)+440*noise(u/3730,v/1210,807)
    axis=distance+serration
    # Sharp watershed, a broken interior ridge, two groups of foothills.
    # Cross valleys diverge down the flanks. Preserve a deeper opening
    # through the western spurs in the direction of the Morgul Vale.
    opening=np.abs(z+39430+570*noise(x/4217,z/2361,11)+.094*distance)
    valley=1-.76*(1-smoothstep(500.,3520.,opening))*(1-smoothstep(-14540.,-5140.,distance))
    rib=v+.25*axis
    spine=np.exp(-abs(axis/8320)**1.14)
    saddle=np.exp(-abs((distance+12320+5210*noise(u/19480,v/8710,92))/5120)**1.32)
    toe=np.exp(-abs((distance+24360+6390*noise(u/16730,v/6370,377))/8080)**1.17)
    minor=np.exp(-abs((distance-6780-3554*noise(u/12060,v/3800,192))/3720)**1.19)
    envelope=np.maximum(spine,np.maximum(.61*saddle+.078*spine,.422*toe+.126*saddle))
    envelope=np.maximum(envelope,.657*minor)
    main=envelope*altitude*valley
    benches=240*noise(u/11420,v/9534,1170)+90*noise(u/5210,v/4107,2253)
    transverse=u+.18*v
    line=rib+835*noise(transverse/3730,rib/2930,852)
    faces=435*(.46-abs(noise(transverse/7950,line/2810,72)))
    faces+=305*(.46-abs(noise((u+.51*v)/3420,(v-.26*u)/1387,103)))
    faces+=144*noise((u-.71*v)/1830,(v+.42*u)/833,421)
    faces+=125*(.432-abs(noise(transverse/1290,line/582,345)))
    faces+=58*noise((v+.52*u)/607,(u-.34*v)/400,629)
    faces+=32*noise(transverse/330,line/177,312)
    faces+=15*noise(u/140,v/130,1913)
    ground=main+(benches+faces)*(.24+.91*smoothstep(40.,1970.,main))
    ground+=156*smoothstep(0.,580.,ground)
    ground=incise(ground.astype('f'))
    # Carry the foothills right up to the regional survey. At the
    # eastern boundary the field follows the coarse mesh, then rises
    # towards the rougher spurs behind Ithilien.
    broad=noise(u/5300.,v/2450.,3057)*.42+noise(u/2480.,v/1870.,6144)*.24
    foothill=(121+smoothstep(32200.,43570.,x)*268)*(1+broad)
    foothill+=(faces*.36+benches*.245)*smoothstep(31900.,42300.,x)
    foothill=np.maximum(42.,foothill)*valley
    # The easternmost summit of Emyn Arnen lies beyond the playable
    # survey. Carry the same field through the overlap with the east.
    south=smoothstep(-7140.,-1940.,z)*(1.-smoothstep(22600.,35220.,z))
    foothill*=1.-.71*south*(1.-smoothstep(50200.,62000.,x))
    foothill=np.maximum(foothill,arnen.region(x,z))
    foothill=eastern_edge(x,z,foothill)
    ground=foothill+np.maximum(0.,ground-foothill)*smoothstep(32682.,41870.,x)
    ground*=1.-smoothstep(117112.,130932.,x)
    return np.clip(ground,0.,4079.).astype('f')


def build():
    y=relief()
    dz,dx=np.gradient(y,DZ,DX)
    norm=np.sqrt(1.+dx*dx+dz*dz)
    # A quadratic height code favours the low foreground at the join.
    # Five bits of slope per axis are sufficient after linear filtering.
    def pack(t):return np.rint(np.clip(15.5*(1.-t),0,31))*(255./31)
    atlas=np.stack((255.*np.sqrt(y/4080.),pack(dx/norm),pack(dz/norm)),axis=-1)
    target=ROOT/'public/textures/ephel.webp'
    Image.fromarray(np.rint(atlas).astype(np.uint8)).save(target,lossless=True,method=5)
    print('Range',target.name,W,H,target.stat().st_size,'bytes, highest',round(float(y.max()),1),'m')


if __name__=='__main__':
    build()
