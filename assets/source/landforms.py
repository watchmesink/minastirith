"""Authored ridge networks for the White Mountains and Ephel Duath.

Tolkien's Gondor map constrains the range directions. The ROTK arrival shot
constrains the broken skyline, long buttresses and deeply incised flanks.
These metre-scale crest positions are reconstruction, not surveyed elevations.
Each station is (east, south, height, left foot width, right foot width), with
an optional sixth value from 0 (a sharp crest) to 1 (a rounded hogback).
"""
import math


def terrain_noise(x, z):
    ix, iz = math.floor(x), math.floor(z)
    u, v = x - ix, z - iz
    u, v = u*u*(3-2*u), v*v*(3-2*v)

    def hash_value(a, b):
        h = math.sin(a*127.1+b*311.7)*43758.5453
        return h-math.floor(h)

    return ((hash_value(ix, iz)*(1-u)+hash_value(ix+1, iz)*u)*(1-v)
            +(hash_value(ix, iz+1)*(1-u)+hash_value(ix+1, iz+1)*u)*v)*2-1


# The city is at the eastern END of the range. There is no matching ring of
# high summits north or south of the Pelennor. The spine recedes west-northwest.
MINDOLLUIN_PEAK = (-2250, -460, 2140, 1470, 1810)
WHITE_MOUNTAINS_SPINE = [
    (-11100, -3270, 2620, 2860, 3340),
    (-9270, -2850, 2310, 2590, 3180),
    (-7970, -2440, 2720, 2300, 2970),
    (-6590, -2110, 2110, 2130, 2660),
    (-5480, -1710, 2510, 1940, 2440),
    (-4430, -1450, 1900, 1660, 2270),
    (-3500, -1070, 2290, 1560, 2180),
    (-2870, -820, 1690, 1400, 1880),
    MINDOLLUIN_PEAK,
    (-1790, -235, 1370, 1080, 1390),
    (-1320, -105, 1130, 780, 1050),
    # A saddle divides Mindolluin from the city's own shoulder, whose summit
    # stands above the palace ridge; the ridge leaves its eastern flank.
    (-1000, -60, 700, 600, 760),
    (-770, -30, 810, 500, 660),
    (-490, -5, 390, 215, 285),
    (-290, -5, 170, 80, 100),
]

# Unequal descending spurs leave open glens between them. In the arrival view
# the southern buttresses overlap into the long diagonal foothill silhouette.
# The nearest spur leaves the spine east of the summit, dips to a saddle and
# rises to a knoll, then runs low and long to the plain south of the city. The
# next one stops high on the mountain in a steep nose, so the two do not repeat.
WHITE_MOUNTAINS_BUTTRESSES = [
    [(-1790, -235, 1370, 1080, 1390), (-1650, 140, 960, 560, 640),
     (-1420, 440, 1110, 520, 610, .15), (-1090, 800, 690, 470, 560, .5),
     (-700, 1180, 380, 420, 500, .75), (-330, 1560, 150, 360, 430, .85),
     (-150, 1790, 8, 280, 320, .85)],
    [(-3500, -1070, 2290, 1560, 2180), (-3010, -100, 1500, 660, 860),
     (-2700, 640, 1180, 560, 700), (-2490, 1040, 880, 430, 520),
     (-2400, 1230, 430, 300, 360)],
    [(-5480, -1710, 2510, 1940, 2440), (-4880, -420, 1670, 770, 1000),
     (-4130, 640, 1080, 670, 900), (-3420, 1710, 610, 560, 800),
     (-2560, 2850, 12, 460, 620)],
    [(-7970, -2440, 2720, 2300, 2970), (-7340, -590, 1850, 920, 1210),
     (-6480, 1140, 1160, 800, 1030), (-5160, 2860, 380, 650, 840),
     (-4380, 3850, 10, 540, 690)],
    [MINDOLLUIN_PEAK, (-2150, -1070, 1320, 660, 620),
     (-1740, -1610, 620, 470, 470), (-1200, -2010, 35, 330, 330)],
    [(-4430, -1450, 1900, 1660, 2270), (-3920, -2550, 1070, 690, 850),
     (-3370, -3390, 390, 520, 640), (-2800, -3960, 12, 400, 420)],
]

# The eastern barrier is across Anduin and Ithilien, running north-south.
# Its irregular saddles replace the old evenly repeated sinusoidal wall.
EPHEL_DUATH_SPINE = [
    (15300, -14300, 1630, 2050, 2400), (15160, -11500, 1890, 1910, 2280),
    (15640, -8870, 1380, 1850, 2170), (15210, -6720, 1980, 2020, 2470),
    (15580, -4570, 1490, 1770, 2210), (15820, -2520, 1780, 1980, 2310),
    (16010, -1160, 1130, 1600, 2090), (15760, 720, 1850, 2130, 2510),
    (16190, 2950, 1550, 1920, 2300), (15840, 4960, 2010, 2170, 2530),
    (16120, 7140, 1390, 1800, 2320), (15780, 9630, 1890, 2130, 2470),
    (16040, 11900, 1570, 1950, 2410), (15900, 14400, 1790, 2060, 2440),
]


def ridge_segments(paths, knolls=0.0, gullies=0.0):
    """Segments with their run along the path, so crest relief is continuous.

    `knolls` is the fractional height of the knolls and saddles along each crest;
    `gullies` the fractional depth of the channels cut down each flank.
    """
    segments = []
    for k, path in enumerate(paths):
        run = 0.0
        for a, b in zip(path, path[1:]):
            dx, dz = b[0]-a[0], b[1]-a[1]
            length2 = dx*dx+dz*dz
            reach = max(a[3], a[4], b[3], b[4])
            bounds = (min(a[0], b[0])-reach, max(a[0], b[0])+reach,
                      min(a[1], b[1])-reach, max(a[1], b[1])+reach)
            round_a, round_b = (a[5] if len(a) > 5 else 0), (b[5] if len(b) > 5 else 0)
            segments.append((a, b, dx, dz, 1/length2, bounds, run, math.sqrt(length2), k,
                             knolls, gullies, round_a, round_b))
            run += math.sqrt(length2)
    return segments


WESTERN_SEGMENTS = ridge_segments([WHITE_MOUNTAINS_SPINE, *WHITE_MOUNTAINS_BUTTRESSES],
                                  knolls=.075, gullies=.13)
EASTERN_SEGMENTS = ridge_segments([EPHEL_DUATH_SPINE])


def ridge_height(x, z, segments):
    """Compact, asymmetric ridge flanks with sharp crests and flatter scree feet."""
    height = 0
    # Near the city the crests keep their authored profile (the shoulder's
    # summit and saddle); farther out they break into knolls and saddles.
    radius = math.hypot(x, z)
    near = max(0, min(1, (radius-900)/900))
    # Flank gullies stay inside the detailed terrain, where the 24 m grid
    # resolves them, and leave the Hill of Guard to its own couloirs.
    edge = min(x+3800, 1400-x, z+2800, 2800-z)
    channels = max(0, min(1, (edge-150)/450))*max(0, min(1, (radius-500)/300))
    for a, b, dx, dz, inverse_length2, bounds, run, length, k, knolls, gullies, round_a, round_b in segments:
        if not (bounds[0] < x < bounds[1] and bounds[2] < z < bounds[3]):
            continue
        t = max(0, min(1, ((x-a[0])*dx+(z-a[1])*dz)*inverse_length2))
        rx, rz = x-a[0]-dx*t, z-a[1]-dz*t
        side = 3 if dx*rz-dz*rx < 0 else 4
        width = a[side]+(b[side]-a[side])*t
        q = math.hypot(rx, rz)/width
        if q < 1:
            crest = a[2]+(b[2]-a[2])*t
            along = run+t*length
            if knolls and near > 0:
                crest *= 1+knolls*near*(terrain_noise(along/330+17*k, 3.1+k)
                                       +.45*terrain_noise(along/115+5*k, 7.3-k))
            # Linear slope at the crest, progressively gentler at the foot; low
            # spurs round off into hogbacks.
            sharp = (1-q)**1.42
            roundness = round_a+(round_b-round_a)*t
            if roundness:
                sharp += ((1-q*q)**1.9-sharp)*roundness
            if gullies and channels > 0 and .05 < q < 1:
                # Channels run straight down each flank, square to the crest,
                # wandering a little as they descend; ribs stand between them.
                flank = 1 if side == 3 else -1
                across = along/150+.9*terrain_noise(along/520+7*k+flank, q*1.6+2)
                major = (1-abs(terrain_noise(across+31*flank, q*1.25+k)))**3
                minor = (1-abs(terrain_noise(across*2.1+13*flank+5, q*2.6-k)))**4
                ramp = min(1, (q-.05)/.25)*min(1, (1-q)/.28)
                sharp *= 1-gullies*channels*ramp*ramp*(3-2*ramp)*(.75*major+.35*minor)
            height = max(height, crest*sharp)
    return height


def white_mountains_height(x, z):
    # East of the city only the nearest spur's tail reaches the plain.
    if x > 400 or z < -7400 or z > 5300:
        return 0
    # Warp the geology at two scales without wandering into the city.
    inland = max(0, min(1, (-x-400)/1100))
    wx = x+inland*(95*terrain_noise(x/630, z/590)+29*terrain_noise(x/210+8, z/240))
    wz = z+inland*(105*terrain_noise(x/570-13, z/690)+31*terrain_noise(x/250, z/190+6))
    height = ridge_height(wx, wz, WESTERN_SEGMENTS)
    if height < 2:
        return height
    # Folded rock bands, ridged shoulders, and branching gullies at several
    # scales, fading near the palace contact to preserve its measured profile.
    fold = terrain_noise((wx+wz*.32)/340, wz/810)
    ravine = abs(terrain_noise((wx+wz*.24)/118+23, wz/410-11))
    ridge = 1-abs(terrain_noise((wx-wz*.18)/205-7, (wz+wx*.12)/285+3))
    fine_ridge = 1-abs(terrain_noise(wx/83-5, wz/109+19))
    gully = max(0, abs(terrain_noise((wx+wz*.4)/67+13, wz/93-8))-.35)
    detail = .98+.055*fold+.055*ridge+.025*fine_ridge-.09*ravine-.07*gully
    far_slope = max(0, min(1, (-x-260)/850))
    return height*(1+(detail-1)*min(1, height/230)*(.28+.72*far_slope))


def eastern_mountains_height(x, z):
    if x < 12300:
        return 0
    wx = x+130*terrain_noise(x/950, z/1150)
    wz = z+160*terrain_noise(x/720+7, z/680)
    height = ridge_height(wx, wz, EASTERN_SEGMENTS)
    folds=terrain_noise(x/370,z/540)
    ridges=1-abs(terrain_noise(x/185+4,z/260-7))
    gullies=max(0,abs(terrain_noise(x/72-9,z/105+12))-.32)
    detail=.97+.06*folds+.05*ridges-.12*abs(terrain_noise(x/145,z/185))-.065*gullies
    return height*(1+(detail-1)*min(1,height/260))
