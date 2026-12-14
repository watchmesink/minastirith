"""Northern and southern reaches of Anduin and the western chain.

The close mesh stays playable and provides the contact line. Beyond that
line a curved, increasingly coarse mesh carries the landscape towards the
horizon. Its limits never replace the navigation or collision bounds.
"""
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'assets/source'))
import arnen
from arnen import noise, smoothstep
from geography import BOUNDS, river_centre

CONFIG=json.loads((ROOT/'assets/source/outerlands.json').read_text())
EAST=json.loads((ROOT/'assets/source/ephel-duath.json').read_text())
W,H=CONFIG['size']
DX,DZ=CONFIG['step']
west,east,north,south=BOUNDS


def metres(key):
    x,z,*levels=np.array(CONFIG[key],'f').T
    unit=EAST['metresPerSquare']/EAST['squarePixels']
    a,b=EAST['originPixel']
    return (x-a)*unit,(z-b)*unit,*levels


def course(z):
    px,pz=metres('riverNorth')
    qx,qz=metres('riverSouth')
    ys=np.array([north,south])
    centres=np.concatenate((px,[river_centre(t) for t in ys],qx))
    stations=np.concatenate((pz,ys,qz))
    slope=np.diff(centres)/np.diff(stations)
    tangents=np.zeros_like(centres)
    for i,(a,b) in enumerate(zip(slope,slope[1:]),1):
        if stations[i] not in ys and a*b>0:tangents[i]=2*a*b/(a+b)
    # Match the Hermite centreline in src/renderer/country.ts. The
    # channel is tangent to the north-south axis at each survey edge.
    result=np.full_like(z,centres[0])
    for i,(a,b) in enumerate(zip(stations,stations[1:])):
        t=np.clip((z-a)/(b-a),0.,1.)
        result+=(centres[i+1]-centres[i])*t*t*(3.-2.*t)
        result+=(b-a)*t*(t-1)*((t-1)*tangents[i]+t*tangents[i+1])
    return result


def outer(x,z):
    spine,axis,summits=metres('whiteMountains')
    line=np.interp(x,spine,axis).astype('f')
    top=np.interp(x,spine,summits).astype('f')
    a=x+1170*noise(x/4830,z/8380,603)+524*noise(x/2470,z/3710,241)
    b=z+781*noise(x/5130,z/8190,528)+350*noise(x/2020,z/2720,937)
    a+=144*noise(a/675,b/727,791)
    b+=206*noise(a/831,b/782,253)
    r=b-line
    # The backbone widens westward. Offset spurs split on either side.
    spread=5200+15760*smoothstep(9800.,70500.,-x)
    rib=a+.174*r+2170*noise(a/7900,b/14100,139)
    height=top*np.exp(-np.abs(r/spread)**1.21)
    step=abs(noise(rib/7000,r/15400,144))
    spur=np.exp(-abs(r/(spread*1.76))**1.91)*(1.-step)
    alternate=abs(noise((a-.291*b)/3820,r/9310,146))
    peaks=np.maximum(height,top*spur*(.621-.29*alternate))
    peaks*=1.-smoothstep(-15100.,-1480.,x)
    peaks*=.970+.124*noise(a/5200,b/5910,239)
    # Outlying hills of Anórien and the long valleys in Lossarnach.
    foot=np.exp(-np.abs((r+spread*1.22)/12800.)**1.43)
    behind=foot*(746+618*noise(a/5770,b/6950,638)+249*noise(a/3730,b/2110,231))
    behind*=1.-smoothstep(-17600.,750.,a)
    high=np.maximum(peaks,behind)
    striation=a-.361*b
    beds=228*(.46-abs(noise(striation/4280,b/2010,746)))
    beds+=141*noise((a+b*.38)/1800,b/1074,169)
    beds+=158*(.43-abs(noise(striation/876,b/1210,511)))
    beds+=86*(.38-abs(noise((a-.46*b)/551,b/441,514)))
    beds+=48*noise(striation/319,b/304,916)+17*noise(a/228,b/205,840)
    shoulder=161+137*noise(a/11100,b/7920,837)+70*noise(a/3720,b/6310,378)
    shelf=np.maximum(31.,shoulder+.48*beds)
    height=np.maximum(shelf,high+beds*(.66+1.43*smoothstep(290.,2310.,high)))
    height=np.maximum(arnen.region(x,z),height)
    # Displace the bank around the author's control points. A thin,
    # gently inclining alluvial strip protects the river on both sides.
    centre=course(z)
    width=np.sqrt(1.+((course(z+30.)-course(z-30.))/60.)**2)
    reach=abs(x-centre)/width
    flat=7.+reach*.009+4.31*noise(x/1111,z/765,596)
    floor=flat+(height-flat)*smoothstep(579.,4810.,reach)
    return np.maximum(0.,floor*smoothstep(119.,497.,reach))


def match_region(x,z,y):
    from city import terrain_height
    # Continue the actual three exterior edges. Sample a band on both
    # sides of the contact for linear filtering and its derived normals.
    distance=np.maximum(west-x,np.maximum(north-z,z-south))
    indices=np.where((distance>=-531.)&(distance<=2250.))
    points=list(zip(x[0,indices[1]].tolist(),z[indices[0],0].tolist()))
    target=np.asarray([terrain_height(u,v) for u,v in points],dtype='f')
    t=smoothstep(102.,2190.,distance[indices])
    y[indices]=target+(y[indices]-target)*t
    # The precise longitudinal boundary of the eastern tile is a sample
    # from its height map, including the half-pixel offset at that seam.
    raster=np.asarray(Image.open(ROOT/'public/textures/ephel.webp'))
    contour=4080*(raster[:,4,0].astype('f')/255.)**2
    zs=EAST['north']+(np.arange(len(contour),dtype='f')+.5)*EAST['step'][1]
    edge=np.interp(z,zs,contour).astype('f')
    y+=smoothstep(30610.,32100.,x)*(edge-y)
    y[distance < -531.]=0.
    return y


def build():
    x=CONFIG['west']+(np.arange(W,dtype='f')[None,:]+.5)*DX
    z=CONFIG['north']+(np.arange(H,dtype='f')[:,None]+.5)*DZ
    ground=np.clip(match_region(x,z,outer(x,z)),0.,4079.).astype('f')
    dz,dx=np.gradient(ground,DZ,DX)
    norm=np.sqrt(1.+dx*dx+dz*dz)
    def encode(v):return np.rint(np.clip((1.-v)*15.5,0,31))*(255./31)
    atlas=np.stack([255*np.sqrt(ground/4080.),encode(dx/norm),encode(dz/norm)],axis=-1)
    img=Image.fromarray(np.rint(atlas).astype('uint8'))
    dest=ROOT/'public/textures/country.webp'
    img.save(dest,lossless=True,method=5)
    print('Valley',img.size,dest.stat().st_size,'bytes, highest',round(float(ground.max()),1),'m')


if __name__=='__main__':
    build()
