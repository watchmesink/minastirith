"""Original, deterministic PBR surfaces. PNG masters + WebP delivery textures.

All pixels are generated here; no third-party surface photographs are used.
UV convention: one stone/paving repeat = 4 m; one roof repeat = 2 m.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / 'assets/textures'
PUBLIC = ROOT / 'public/textures'
MASTER.mkdir(parents=True, exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)
N = 1024
rng = np.random.default_rng(3019)


def noise(scale, strength):
    small = Image.fromarray(np.uint8(rng.uniform(0, 255, (scale, scale))))
    return (np.asarray(small.resize((N, N), Image.Resampling.BICUBIC)).astype(float) / 255 - .5) * strength


def save_surface(name, color, height, roughness, ao=None):
    color = np.clip(color, 0, 255).astype('uint8')
    height = np.asarray(height, dtype=float)
    # Periodic derivatives make the normal texture tile at its boundaries.
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * .018
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * .018
    normal = np.stack([-dx, dy, np.ones_like(dx)], axis=2)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    normal = np.uint8(np.clip((normal * .5 + .5) * 255, 0, 255))
    for suffix, arr in [('color', color), ('normal', normal), ('roughness', np.uint8(np.clip(roughness, 0, 255)))]:
        im = Image.fromarray(arr)
        im.save(MASTER / f'{name}-{suffix}.png')
        im.save(PUBLIC / f'{name}-{suffix}.webp', quality=88 if suffix == 'color' else 93, method=6)
    if ao is not None:
        im = Image.fromarray(np.uint8(np.clip(ao, 0, 255)))
        im.save(MASTER / f'{name}-ao.png')
        im.save(PUBLIC / f'{name}-ao.webp', quality=92, method=6)


def masonry(name, rows, cols, base, mortar=4):
    height = Image.new('L', (N, N), 25)
    shades = Image.new('RGB', (N, N), tuple(int(v * .6) for v in base))
    hd, cd = ImageDraw.Draw(height), ImageDraw.Draw(shades)
    rh, cw = N / rows, N / cols
    for row in range(rows):
        offset = (row % 2) * cw / 2
        for col in range(-1, cols + 1):
            x0, y0 = int(col * cw + offset), int(row * rh)
            rect = (x0 + mortar, y0 + mortar, int(x0 + cw - mortar), int(y0 + rh - mortar))
            tone = rng.uniform(-12, 11)
            cd.rounded_rectangle(rect, radius=2, fill=tuple(int(np.clip(v + tone, 0, 255)) for v in base))
            hd.rounded_rectangle(rect, radius=3, fill=int(rng.uniform(170, 210)))
    h = np.array(height.filter(ImageFilter.GaussianBlur(1.2))).astype(float)
    grain = noise(1024, 10) + noise(128, 7) + noise(16, 9)
    c = np.array(shades).astype(float) + grain[..., None]
    rough = np.full((N, N), 212.) + grain * .7
    ao = 185 + h * .34
    save_surface(name, c, h + grain, rough, ao)


def slate():
    color = Image.new('RGB', (N, N), (56, 60, 59))
    height = Image.new('L', (N, N), 80)
    cd, hd = ImageDraw.Draw(color), ImageDraw.Draw(height)
    for row in range(12):
        y0 = row * N / 12
        for col in range(-1, 9):
            x0 = col * N / 8 + (row % 2) * N / 16
            shade = rng.uniform(-16, 18)
            cd.rectangle((x0 + 2, y0 + 2, x0 + N / 8 - 2, y0 + N / 12), fill=tuple(int(v + shade) for v in (109, 114, 107)))
            hd.rectangle((x0 + 2, y0 + 2, x0 + N / 8 - 2, y0 + N / 12 - 1), fill=180)
            cd.line((x0 + 3, y0 + N / 12 - 2, x0 + N / 8 - 3, y0 + N / 12 - 2), fill=(69, 74, 73), width=3)
    n = noise(1024, 9) + noise(64, 12)
    h = np.array(height.filter(ImageFilter.GaussianBlur(.7))).astype(float)
    save_surface('slate', np.array(color).astype(float) + n[..., None], h + n, 220 + n)


def natural(name, base):
    grain = noise(5, 8) + noise(20, 12) + noise(70, 13) + noise(300, 9) + noise(N, 7)
    c = np.stack([v + grain for v in base], axis=2)
    save_surface(name, c, grain * 2.5, 235 + grain * .25)


def fractured_rock():
    """Seamless layered limestone with irregular joints, authored from noise.

    Periodic gradient fields warp the strata; periodic Voronoi joints avoid a
    masonry grid. All maps derive from the same height field at metre scale.
    """
    yy,xx=np.mgrid[0:N,0:N].astype(float)/N
    def periodic(scale):
        grid=rng.uniform(-1,1,(scale,scale))
        u,v=xx*scale,yy*scale
        ix,iy=np.floor(u).astype(int),np.floor(v).astype(int)
        u-=ix;v-=iy;u=u*u*(3-2*u);v=v*v*(3-2*v)
        return ((grid[iy%scale,ix%scale]*(1-u)+grid[iy%scale,(ix+1)%scale]*u)*(1-v)
            +(grid[(iy+1)%scale,ix%scale]*(1-u)+grid[(iy+1)%scale,(ix+1)%scale]*u)*v)
    broad=periodic(4);medium=periodic(13);small=periodic(47);grain=periodic(191)
    # Eight discontinuous strata per repeat, displaced by faulting and bedding.
    phase=yy*8+xx*2+broad*.65+medium*.16
    bedding=np.abs(np.sin(phase*np.pi))
    joint_u=xx*5+broad*.33;joint_v=yy*4+medium*.2
    cell_x=np.floor(joint_u).astype(int);cell_y=np.floor(joint_v).astype(int)
    offsets=rng.uniform(.12,.88,(4,5,2))
    closest=np.full((N,N),1e6);second=closest.copy()
    for oy in [-1,0,1]:
        for ox in [-1,0,1]:
            cx,cy=cell_x+ox,cell_y+oy
            jitter=offsets[cy%4,cx%5]
            dist=(joint_u-cx-jitter[...,0])**2+(joint_v-cy-jitter[...,1])**2
            second=np.minimum(second,np.maximum(closest,dist));closest=np.minimum(closest,dist)
    seam=np.exp(-np.maximum(0,np.sqrt(second)-np.sqrt(closest))*65)
    layers=np.exp(-bedding*19)
    relief=broad*18+medium*15+small*7+grain*2.3-layers*20-seam*29
    variation=relief*.6+small*3-seam*12-layers*6
    color=np.stack([174+variation,171+variation*.98,160+variation*.93],axis=2)
    save_surface('rock',color,relief*1.6,222+small*10+seam*16,235-seam*42-layers*24)


if __name__ == '__main__':
    masonry('limestone', 10, 5, (212, 207, 191), 3)
    masonry('paving', 7, 7, (184, 178, 158), 3)
    slate()
    fractured_rock()
    natural('ground', (133, 146, 111))
    print('Authored 5 original PBR surfaces (PNG masters / WebP delivery).')
