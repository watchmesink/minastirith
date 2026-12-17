"""Reconstructed woodland distribution in the Anduin valley (TT IV.4).

Cell centres are 16 m apart. Both the placement of individual trees and
the distant canopy shader read the same density and tree-type channels.
The river and road come from the layout used for terrain and collision.
"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'assets/source'))
from geography import OSGILIATH, river_centre, river_scale, east_road

SIZE=2048
STEP=16
NORTH=-20480


def smooth(lo,hi,v):
    t=np.clip((v-lo)/(hi-lo),0.,1.)
    return t*t*(3.-2.*t)


def woodland():
    rng=np.random.default_rng(121219)
    def noise(scale,stretch=1.):
        h,w=round(SIZE*STEP/scale),round(SIZE*STEP/(stretch*scale))
        grid=Image.fromarray(rng.uniform(-1,1,(h,w)).astype(np.float32))
        return np.asarray(grid.resize((SIZE,SIZE),Image.Resampling.BICUBIC))
    grid=(np.arange(SIZE,dtype=np.float32)+.5)*STEP
    x,z=grid[None,:],(grid+NORTH)[:,None]
    river=np.array([river_centre(t+NORTH) for t in grid.tolist()],np.float32)[:,None]
    scale=np.array([river_scale(t+NORTH) for t in grid.tolist()],np.float32)[:,None]
    road=np.array([east_road(t) for t in grid.tolist()],np.float32)[None,:]
    reach=(x-river)/scale
    # Keep the quay and the ruin fields open. Along the bend thin into
    # the clumps and scattered willows already planted at the waterline.
    shelf=smooth(432,1350,reach)*smooth(660,1440,np.hypot(x-OSGILIATH[0],z-OSGILIATH[1]))
    shelf*=np.maximum(smooth(43,193,abs(z-road)),smooth(23500,25800,x))
    shelf*=smooth(NORTH,NORTH+1500,z)*(1-smooth(10500,12288,z))*(1-smooth(29300,32040,x))

    # Broad changes in vegetation along the slope, then separate wooded
    # fingers and grass glades. A distinct seed sets the mix of species.
    climate=noise(1820,.82)*.62+noise(845)*.38
    stands=.24*climate+.28*noise(492,1.46)+.20*noise(282,.68)
    stands+=.17*noise(136,1.66)+.123*noise(79,1.46)+.128*noise(42,.92)+.076*noise(22)
    cover=smooth(-.104,.266,stands+.049*smooth(1960,3380,reach))*shelf
    pine=smooth(-.44,.56,.49*noise(1100)+.31*noise(463)+.2*noise(199)+.26*noise(109))*.92
    age=np.clip(.53+.25*climate+.17*noise(176,1.37)+.28*noise(63)+.175*noise(24),0,1)
    return np.rint(np.stack([cover,pine*shelf,age*shelf],axis=-1)*255).astype('uint8')


# A second 2048-square chart shares this sampler. It covers the small
# crowns visible from the Citadel at 5 m per pixel. Red and green store
# cover in two height bands. Blue describes the ground below the crops.
WEST, TOP, PITCH = -2816, -5376, 5


def resample(grid,width):
    return np.asarray(Image.fromarray(grid).resize((width,width),Image.Resampling.BICUBIC))


def drainage(height):
    """Route a pulse of rainfall downslope over the actual terrain.
    Split by grade between lower neighbours. Some moisture stays behind
    in each cell, giving a short reach in the permeable valley soils.
    """
    n=len(height)
    terrain=.72*height+.28*resample(resample(height,n//2),n)
    rain=np.ones_like(terrain)
    exits=[]
    weight=np.zeros_like(terrain)
    for dz in (-1,0,1):
        for dx in (-1,0,1):
            if not (dx or dz):continue
            neighbour=np.roll(terrain,(-dz,-dx),(0,1))
            grade=np.maximum(0.,(terrain-neighbour)/(dx*dx+dz*dz)**.5)
            if dz:grade[-1 if dz>0 else 0,:]=0.
            if dx:grade[:,-1 if dx>0 else 0]=0.
            cost=grade*grade
            exits.append(((dz,dx),cost))
            weight+=cost
    for _,cost in exits:cost/=.0002+weight
    water=rain.copy()
    for _ in range(32):
        incoming=rain.copy()
        for direction,fraction in exits:
            incoming+=.924*np.roll(fraction*water,direction,(0,1))
        water=incoming
    hollow=resample(resample(terrain,n//8),n)-terrain
    return np.clip(.386+.23*np.tanh(.19*hollow)+.132*np.log(water)-.087,0,1)


def western_crowns(pixels):
    """Reuse empty cells west of the river for the outlying shelter belts.

    The atlas is 16 m per cell here. Report integrated cover and two age
    bands to the shader. Dense local orchards retain their finer survey.
    """
    import city
    trees=city.vegetation_layout()
    stamps=np.zeros((SIZE,SIZE,2),np.float32)
    u,v=np.meshgrid(np.arange(-2,3,dtype=np.float32),np.arange(-2,3,dtype=np.float32))
    for tree in trees:
        x,_,z=tree['position']
        if x<32 or x>river_centre(z)-394*river_scale(z):continue
        if x<5900 and -3620<z<3350:continue
        i,j=x/STEP-.5,(z-NORTH)/STEP-.5
        col,row=round(i),round(j)
        if min(row,col)<2 or max(row,col)>=SIZE-2:continue
        r=(4.47 if tree['kind']=='broad' else 2.1)*tree['scale']
        high=np.clip((tree['scale']-.73)*1.53,0.,1.)
        spread=(.62*r)**2+STEP**2/12
        dist2=(u+(col-i))**2+(v+(row-j))**2
        density=(.81*r*r/spread)*np.exp(-dist2*(.5*STEP**2/spread))
        block=stamps[row-2:row+3,col-2:col+3]
        block[:,:,0]+=density*(1.-high)
        block[:,:,1]+=density*high
    pixels[:,:,:2]=np.maximum(pixels[:,:,:2],np.rint(255*(1.-np.exp(-stamps))).astype('uint8'))


def townlands():
    import city
    sample=SIZE//4
    xz=(np.arange(sample)+.5)*(SIZE//sample*PITCH)
    land=np.array([[city.surface_height(x,z) for x in (WEST+xz).tolist()]
                   for z in (TOP+xz).tolist()],dtype=np.float32)
    sites=city.vegetation_layout()
    cover=np.zeros((2,SIZE,SIZE),dtype=np.float32)
    # Use a footprint large enough to integrate the slender cypresses.
    # Deposit crown density, then convert the combined area to opacity.
    u,v=np.meshgrid(np.arange(-5,6,dtype=np.float32),np.arange(-5,6,dtype=np.float32))
    for tree in sites:
        x,_,z=tree['position']
        i,j=(x-WEST)/PITCH-.5,(z-TOP)/PITCH-.5
        col,row=round(i),round(j)
        if min(row,col)<5 or max(row,col)>=SIZE-5:continue
        kind=tree['kind']
        s=tree['scale']
        radius={'broad':4.47,'pine':3.57,'cypress':2.06}[kind]*s
        h={'broad':7.84,'pine':10.27,'cypress':8.76}[kind]*s
        # Add the variance of a single cell's footprint to the crown.
        variance=(.63*radius)**2+PITCH**2/12
        dist2=(u+(col-i))**2+(v+(row-j))**2
        stamp=(.74*radius*radius/variance)*np.exp(-dist2*(.5*PITCH**2/variance))
        high=min(1.,max(0.,(h-5.8)/6.8))
        patch=cover[:,row-5:row+6,col-5:col+6]
        patch[0]+=stamp*(1-high)
        patch[1]+=stamp*high
    # At a distance low thorns merge with the dark soil along each
    # verge. Integrate their footprint into the lower canopy layer.
    for bush in city.field_edges()[1]:
        i,j=(bush.x-WEST)/PITCH-.5,(bush.z-TOP)/PITCH-.5
        col,row=round(i),round(j)
        if min(row,col)<5 or max(row,col)>=SIZE-5:continue
        radius=1.04*bush.width
        variance=(.67*radius)**2+PITCH**2/12
        distance=(u+(col-i))**2+(v+(row-j))**2
        stamp=(.44*radius**2/variance)*np.exp(-distance*(.5*PITCH**2/variance))
        cover[0,row-5:row+6,col-5:col+6]+=stamp
    low,high=1-np.exp(-cover)
    soil=np.clip(resample(drainage(land),SIZE),0,1)
    return np.rint(255*np.stack([low,high,soil],axis=-1)).astype('uint8')


if __name__=='__main__':
    pixels=woodland()
    area=round(np.sum(pixels[:,:,0]/255)*STEP**2/1e6,2)
    western_crowns(pixels)
    dest=ROOT/'public/textures/ithilien.webp'
    # Quantise each signal separately. Chroma subsampling would bleed
    # water retention into the heights, creating shadows on bare ground.
    def encode(p,levels):
        steps=np.asarray(levels,dtype=np.float32)
        return np.rint(np.rint(p/255.*steps)*255./steps).astype(np.uint8)
    atlas=np.concatenate([encode(pixels,[255,31,31]),encode(townlands(),[63,63,31])],axis=1)
    temp=dest.with_suffix('.tmp.webp')
    Image.fromarray(atlas).save(temp,lossless=True,method=5)
    temp.replace(dest)
    print('Ithilien canopy',area,'km²,',dest.stat().st_size,'bytes')
