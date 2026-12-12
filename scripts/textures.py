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
        # Smooth roughness varies more slowly than surface relief.
        # Preserve full limestone resolution for fine masonry.
        if (suffix == 'roughness' and name != 'limestone') or name == 'ground':
            im = im.resize((512,512), Image.Resampling.LANCZOS)
        im.save(PUBLIC / f'{name}-{suffix}.webp', quality=84 if suffix == 'color' else 86, method=6)
    if ao is not None:
        im = Image.fromarray(np.uint8(np.clip(ao, 0, 255)))
        im.save(MASTER / f'{name}-ao.png')
        im.save(PUBLIC / f'{name}-ao.webp', quality=84, method=6)


def field(cols, rows=None):
    """Tileable smooth value noise, including across both texture seams."""
    rows = rows or cols
    data = rng.uniform(-1, 1, (rows, cols))
    def axis(size):
        u = np.arange(N)*size/N
        i = u.astype(int)
        f = u-i
        return i, (i+1) % size, f*f*(3-2*f)
    x, x1, u = axis(cols)
    y, y1, v = axis(rows)
    band = data[:, x]*(1-u)+data[:, x1]*u
    return band[y]*(1-v[:, None])+band[y1]*v[:, None]


def masonry(name, rows, cols, base, paving=False):
    """Differently sized blocks with chipped arrises, lime joints and fine faults."""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    broad, bloom, grit, pores = field(6), field(31), field(103), field(487)
    dust = rng.normal(0, 1, (N, N))
    wear = 1.65 if paving else 1.
    x += (field(11)*1.8+field(49)*.84+field(203)*.73)*wear
    y += (field(9)*1.35+field(46)*.84+field(173)*.62)*wear
    heights = rng.uniform(.78, 1.22, rows)
    cuts = np.r_[0, np.cumsum(heights)*N/heights.sum()]
    edge = np.zeros_like(y)
    tint = np.zeros_like(y)
    warmth = np.zeros_like(y)
    for i in range(rows):
        sel = ((y % N) >= cuts[i]) & ((y % N) < cuts[i+1])
        count = cols+rng.integers(-1, 2)
        widths = rng.uniform(.63, 1.35, count)
        joints = np.r_[0, np.cumsum(widths)*N/widths.sum()]
        xp = (x[sel]+rng.uniform(0, N)) % N
        j = np.searchsorted(joints, xp, side='right')-1
        dx = np.minimum(xp-joints[j], joints[j+1]-xp)
        dy = np.minimum(y[sel] % N-cuts[i], cuts[i+1]-y[sel] % N)
        # Rounded corners on worn setts, small spalls at exposed edges.
        r = (7 if paving else 3)+3*grit[sel]
        edge[sel] = np.maximum(np.minimum(dx, dy)-r, 0)+r-np.hypot(np.maximum(r-dx, 0), np.maximum(r-dy, 0))
        tint[sel] = rng.normal(0, 10 if paving else 6.7, count)[j]
        warmth[sel] = rng.uniform(-1, 1, count)[j]
    edge -= np.maximum(0, grit+pores*.48-.45)*wear*3
    joint = np.clip((edge-.65)/(2.3 if paving else 1.85), 0, 1)
    bevel = np.clip(edge/(8 if paving else 5), 0, 1)
    fracture = np.exp(-np.abs(field(5)+bloom*.12+grit*.042+pores*.012)*88)
    fracture *= np.clip((field(7)-.32)*3, 0, 1)
    pits = np.maximum(0, pores+grit*.54+dust*.18-.73)
    staining = 9*broad+6*bloom+4*grit+3*pores+dust*3-pits*30-fracture*62
    tone = staining+tint*joint-(1-joint)*(48 if paving else 30)-(1-bevel)*13
    color = np.stack([v+tone+warmth*k for v, k in zip(base, (4, 0, -6))], axis=2)
    height = 50+joint*30+bevel*56+joint*tint+staining*.75
    rough = 197+20*bloom+16*grit+9*pores+30*(1-joint)
    save_surface(name, color, height, rough, 245-47*(1-joint)-30*(1-bevel)-36*fracture-pits*30)


def timber():
    """Quartered oak, plank seams, fine fibres and dark knot eyes."""
    y, x = np.mgrid[0:N, 0:N].astype(float)/N
    sweep = field(12, 3)*.008+field(53, 6)*.0019
    knots = field(20, 9)
    warp = x+sweep+np.maximum(0, knots-.51)*.032
    grain = np.sin(np.pi*2*(warp*135+field(128, 9)*.58))
    veins = field(369, 17)
    seam = np.exp(-np.abs(np.sin((x+sweep*.035)*np.pi*18))*10)
    plank = rng.uniform(-13, 13, 18)[(np.floor((x+sweep*.035)*18).astype(int)) % 18]
    value = 12*grain+16*veins+9*field(114, 7)+14*field(7)+plank-53*seam-92*np.maximum(knots-.68, 0)
    value += rng.normal(0, 4, (N, N))
    color = np.stack([v+value*k for v, k in [(132, 1.), (94, .84), (62, .68)]], axis=2)
    save_surface('oak', color, value*.54-seam*46, 187+veins*19+seam*35)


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
    n += field(10)*10+field(130, 32)*9
    overlap = ((np.arange(N)[:, None]*12/N) % 1)
    save_surface('slate', np.array(color).astype(float) + (n+overlap*24-14)[..., None],
                 h*.35+overlap*64+n, 180+n)


def natural(name, base):
    grain = field(5)*6+field(20)*9+field(70)*12+field(300)*13+field(N)*9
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
    relief += periodic(97)*4+periodic(306)*3
    variation=relief*.92+small*6-seam*18-layers*9
    color=np.stack([174+variation,171+variation*.98,160+variation*.93],axis=2)
    save_surface('rock',color,relief*1.6,222+small*10+seam*16,235-seam*42-layers*24)


if __name__ == '__main__':
    masonry('limestone', 10, 5, (221, 216, 202))
    masonry('paving', 17, 12, (166, 157, 141), paving=True)
    timber()
    slate()
    fractured_rock()
    natural('ground', (133, 146, 111))
    print('Authored 6 original PBR surfaces (PNG masters / WebP delivery).')
