"""Deterministic street life and animal paths for the city scene.

Walkers follow closed out-and-back routes and keep to the right of the route
by their `lane`; standing figures and animals carry a fixed `yaw`. The herd
horses modeled in farms-and-orchards.glb are not repeated here.
"""
import math
import random
from street import WORKSHOPS, SQUARE
from citadel import PORTAL_T as CITADEL_PORTAL_T

STREET = .025      # paving surface relative to a terrace's nominal height
WALL_WALK = .78    # top of the wall's string course above its nominal height
COURT = .25        # Citadel court paving above the seventh level
GATE_COURT = .035  # paving outside the Great Gate


def out_and_back(points):
    return points+points[-2:0:-1]


def build_population(surface_height, heights, radii, gates, ramp_path, horses, farm_layout,
                     *, wall_clear=None, pasture_clear=None, market=(), stable=None,
                     street_radius=None, grand=None, extra_streets=()):
    rng = random.Random(301912)
    paths = []
    agents = []
    arc = 2.28
    # From the sixth circle up the rings are closed behind the Citadel (3019.17).
    span = lambda level: (-math.pi, math.pi) if level >= 5 else (-arc, arc)
    if street_radius is None:
        street_radius = lambda level: (radii[level]+radii[level+1])/2
    gate_x = radii[0]
    if wall_clear is None:
        wall_clear = lambda level, angle: abs(angle-gates[level])*radii[level] > 27
    if pasture_clear is None:
        pasture_clear = lambda x, z: all(
            math.hypot(x-h['position'][0], z-h['position'][2]) >= 3.5 for h in horses)

    def save_path(identifier, points, closed=True):
        clean = [[round(float(v), 3) for v in point] for point in points]
        paths.append({'id': identifier, 'points': clean, 'closed': closed})
        return identifier

    def add(kind, path, *, speed=None, scale=None, tint=None, variant=None, offset=None,
            lane=None, yaw=None):
        agent = {'kind': kind, 'path': path,
                 'offset': round(rng.random() if offset is None else offset, 5),
                 'speed': round(rng.uniform(.7, 1.3) if speed is None else speed, 3),
                 'scale': round(rng.uniform(.88, 1.12) if scale is None else scale, 3),
                 'tint': tint or [round(rng.uniform(.78, 1.12), 3) for _ in range(3)]}
        if variant is not None:
            agent['variant'] = variant
        if lane:
            agent['lane'] = round(lane, 2)
        if yaw is not None:
            agent['yaw'] = round(yaw, 4)
        agents.append(agent)

    def stand(kind, identifier, point, yaw, **options):
        add(kind, save_path(identifier, [point]), speed=0, offset=0, yaw=yaw, **options)

    # Each ring follows its paved annular street, clear of the houses.
    street_ids = []
    for level in range(6):
        radius = street_radius(level)
        lo, hi = span(level)
        steps = 108 if level >= 5 else 72
        angles = [lo+(hi-lo)*i/steps for i in range(steps+1)]
        street_ids.append(save_path(f'street-{level+1}', out_and_back(
            [[radius*math.cos(a), heights[level]+STREET, radius*math.sin(a)] for a in angles])))

    # The principal way climbs from the Great Gate to the sixth circle. From each
    # gateway it first crosses straight to the street centre, clear of the houses.
    # A caller may supply the route up to the sixth gate (revision 3019.14).
    grand = [list(p) for p in grand] if grand is not None else [[gate_x, -.1, 0], [gate_x-10, STREET, 0]]
    for level in range(5 if len(grand) <= 2 else 0):
        ramp_start = ramp_path(level+1, 0)
        ring = street_radius(level)
        last = grand[-1]
        start_angle = 0 if level == 0 else math.atan2(last[2], last[0])
        target_angle = math.atan2(ramp_start[2], ramp_start[0])
        delta = (target_angle-start_angle+math.pi) % (2*math.pi)-math.pi
        for j in range(19):
            a = start_angle+delta*j/18
            grand.append([ring*math.cos(a), heights[level]+STREET, ring*math.sin(a)])
        for j in range(49):
            point = list(ramp_path(level+1, j/48))
            point[1] += STREET
            grand.append(point)
    # Beyond the sixth circle the route climbs to the Citadel entrance, follows the
    # lamp-lit slope through the prow and passes the Seventh Gate into the court.
    sixth = street_radius(5)
    start_angle = math.atan2(grand[-1][2], grand[-1][0])
    first = ramp_path(6, 0)
    target_angle = math.atan2(first[2], first[0])
    for j in range(19):
        a = start_angle+(target_angle-start_angle)*j/18
        grand.append([sixth*math.cos(a), heights[5]+STREET, sixth*math.sin(a)])
    portal = CITADEL_PORTAL_T
    stations = [portal*j/30 for j in range(30)]+[portal+(1-portal)*j/60 for j in range(61)]
    for t in stations:
        point = list(ramp_path(6, t))
        point[1] += STREET
        grand.append(point)
    for x in (78.0, 64.0, 50.5):
        grand.append([x, heights[6]+COURT, 0.0])
    save_path('grand-route', out_and_back(grand))

    # Sentries walk each wall top between the gates, the wall ends and the prow.
    patrols = []
    for level in range(7):
        radius = radii[level]-3.6
        y = heights[level]+(15.5 if level == 0 else 8.4)+WALL_WALK
        lo, hi = span(level)
        steps = max(8, int((hi-lo)*radius/4))
        runs, run = [], []
        for step in range(steps+1):
            angle = lo+(hi-lo)*step/steps
            if wall_clear(level, angle):
                run.append(angle)
            elif run:
                runs.append(run)
                run = []
        if run:
            runs.append(run)
        for run in runs:
            if (run[-1]-run[0])*radius < 30:
                continue
            patrols.append(save_path(f'wall-patrol-{level+1}-{len(patrols)+1}', out_and_back(
                [[radius*math.cos(a), y, radius*math.sin(a)] for a in run])))

    # The east road from the Great Gate across the Pelennor.
    road = []
    x = gate_x+4.0
    while x <= 1500:
        z = -max(0, x-900)*.34
        y = surface_height(x, z)+.18
        road.append([x, max(y, GATE_COURT) if x < gate_x+53 else y, z])
        x += 18
    save_path('east-road', out_and_back(road))

    # Residents, hawkers and shoppers circulate through all six rings.
    for i in range(156):
        add('citizen', street_ids[i % 6], speed=rng.uniform(.65, 1.2),
            scale=rng.uniform(.9, 1.1), variant=i % 6, lane=rng.uniform(.3, 1.9))
    for i in range(12):
        add('merchant', 'street-3', speed=rng.uniform(.25, .6),
            scale=rng.uniform(.95, 1.08), variant=i % 5, lane=rng.uniform(.3, 1.9))
    for i in range(20):
        add('customer', 'street-3', speed=rng.uniform(.5, .9), variant=i % 6,
            lane=rng.uniform(.3, 1.9))
    # A trader stands behind every market stall with two shoppers before it.
    for j, stall in enumerate(market):
        sx, sy, sz = stall['position']
        yaw = stall['yaw']
        c, s = math.cos(yaw), math.sin(yaw)

        def at(lx, lz):
            return [sx+c*lx+s*lz, sy-.016, sz-s*lx+c*lz]

        stand('potter' if j in WORKSHOPS else 'merchant', f'stall-{j}-trader',
              at(0, -.12), yaw, scale=rng.uniform(.99, 1.02), variant=j % 5)
        for k, lx in enumerate((-.34, 1.16)):
            stand('customer', f'stall-{j}-shopper-{k}', at(lx, 1.67+.27*k), yaw+math.pi+lx*.32,
                  scale=rng.uniform(.9, 1.08), variant=(j+k) % 6)
    for i in range(54):
        add('guard', patrols[i % len(patrols)], speed=rng.uniform(.45, .85),
            scale=rng.uniform(.98, 1.1), variant=i % 3)
    # Sentries flank the Great Gate; four Guards of the Citadel face outward
    # around the White Tree, clear of its plinth, the fountain and the benches.
    for j, z in enumerate((-16.5, -9.5, 9.5, 16.5)):
        stand('guard', f'gate-sentry-{j}', [gate_x+13, GATE_COURT, z], math.pi/2, scale=1.06)
    for j in range(4):
        a = math.pi/4+j*math.pi/2
        stand('guard', f'tree-guard-{j}', [36+5*math.cos(a), heights[6]+COURT, 5*math.sin(a)],
              math.atan2(math.cos(a), math.sin(a)), scale=1.08)
    for i in range(32):
        on_road = i % 4 == 3
        add('soldier', 'east-road' if on_road else 'grand-route',
            speed=rng.uniform(.8, 1.25), variant=i % 4,
            lane=rng.uniform(.6, 4.5) if on_road else rng.uniform(.2, 1.2))
    for i in range(14):
        add('citizen', 'east-road', speed=rng.uniform(.7, 1.2), scale=rng.uniform(.9, 1.1),
            variant=i % 6, lane=rng.uniform(.6, 4.5))
    for i in range(20):
        add('child', street_ids[i % 4], speed=rng.uniform(.8, 1.4),
            scale=rng.uniform(.65, .82), variant=i % 4, lane=rng.uniform(.3, 1.9))
    for i in range(14):
        add('dog', street_ids[i % 4], speed=rng.uniform(.9, 1.5),
            scale=rng.uniform(.72, .95), variant=i % 3, lane=rng.uniform(.3, 1.9))
    for i in range(10):
        on_road = i % 2 == 1
        add('rider', 'east-road' if on_road else 'grand-route', speed=rng.uniform(1.4, 2.2),
            scale=rng.uniform(.95, 1.05), variant=i % 4,
            lane=rng.uniform(1.0, 4.0) if on_road else rng.uniform(.3, 1.0))
    for i in range(6):
        on_road = i % 2 == 1
        add('cart', 'east-road' if on_road else 'grand-route', speed=rng.uniform(.6, .9),
            scale=rng.uniform(.95, 1.05), variant=i % 3,
            lane=rng.uniform(1.5, 3.5) if on_road else rng.uniform(.3, .8))

    # Farm tracks are surface-following loops around every sixth farmstead.
    farms = []
    for j, site in enumerate(farm_layout[::6]):
        x, z = site['position'][0], site['position'][2]
        farms.append((x, z))
        save_path(f'farm-track-{j}', [
            [x+16*math.cos(i*math.tau/24),
             surface_height(x+16*math.cos(i*math.tau/24), z+12*math.sin(i*math.tau/24))+STREET,
             z+12*math.sin(i*math.tau/24)] for i in range(25)])
    for i in range(20):
        add('farmer', f'farm-track-{i % len(farms)}', speed=rng.uniform(.25, .55),
            scale=rng.uniform(.92, 1.06), variant=i % 4)

    # The roadside stable: horses circle the paddock and grooms work the apron.
    if stable is not None:
        sx, sy, sz = stable['position']
        c, s = math.cos(stable['yaw']), math.sin(stable['yaw'])

        def yard(lx, ly, lz):
            return [sx+c*lx+s*lz, sy+ly, sz-s*lx+c*lz]

        save_path('stable-paddock', [yard(11*math.cos(i*math.tau/24), 0, 6.8+6*math.sin(i*math.tau/24))
                                     for i in range(25)])
        for i in range(3):
            add('horse', 'stable-paddock', speed=rng.uniform(.7, 1.0), offset=i/3,
                scale=rng.uniform(.94, 1.04), tint=[(1, 1, 1), (.72, .6, .5), (1.25, 1.2, 1.15)][i])
        save_path('stable-apron', out_and_back([yard(lx, .1, -4.3) for lx in (-11, -4, 3, 9)]))
        for i in range(2):
            add('farmer', 'stable-apron', speed=rng.uniform(.4, .6), offset=i/2,
                scale=rng.uniform(.95, 1.05), variant=i)

    # Cattle and goats graze open pasture around the same farms.
    for i in range(52):
        fx, fz = farms[i % len(farms)]
        for attempt in range(400):
            x, z = fx+rng.uniform(-45, 45), fz+rng.uniform(-35, 35)
            if math.hypot(x-fx, z-fz) >= 13 and pasture_clear(x, z):
                break
        else:
            raise ValueError(f'no open pasture near the farm at {fx:.0f}, {fz:.0f}')
        stand('cow' if i % 4 else 'goat', f'livestock-{i}', [x, surface_height(x, z)+.02, z],
              rng.uniform(0, math.tau), scale=rng.uniform(.85, 1.1), variant=i % 4)

    # Birds circle above the city and lower slopes, independent of the ground.
    for flock in range(8):
        cx, cz = (155+flock*38, -186+flock*52)
        radius = 30+flock*3
        path = save_path(f'birds-{flock}', [
            [cx+radius*math.cos(i*math.tau/32), 225-flock*19+5*math.sin(i*math.tau/32),
             cz+radius*.64*math.sin(i*math.tau/32)] for i in range(33)])
        for bird in range(5):
            add('bird', path, speed=rng.uniform(4, 7), scale=rng.uniform(.8, 1.2),
                variant=bird, offset=bird/5)

    # Guards of the Citadel keep the entrance in the rock and the Seventh Gate.
    # Added last so the earlier agents keep their seeded tints and offsets.
    t = CITADEL_PORTAL_T-.026
    p, q = ramp_path(6, t-.002), ramp_path(6, t+.002)
    tx, tz = q[0]-p[0], q[2]-p[2]
    length = math.hypot(tx, tz)
    tx, tz = tx/length, tz/length
    x, y, z = ramp_path(6, t)
    for j, side in enumerate((-1, 1)):
        stand('guard', f'citadel-guard-{j}', [x-tz*side*2.8, y+STREET, z+tx*side*2.8],
              math.atan2(-tx, -tz), scale=1.08)
    for j, z in enumerate((-7.0, 7.0)):
        stand('guard', f'citadel-guard-{j+2}', [79.0, heights[6]+COURT, z], -math.pi/2, scale=1.08)
    # The first circle's outer street (revision 3019.17), added last so earlier
    # agents keep their seeded tints and offsets.
    for identifier, level, radius in extra_streets:
        angles = [-arc+2*arc*i/72 for i in range(73)]
        save_path(identifier, out_and_back(
            [[radius*math.cos(a), heights[level]+STREET, radius*math.sin(a)] for a in angles]))
        for i in range(30):
            add('citizen', identifier, speed=rng.uniform(.65, 1.2),
                scale=rng.uniform(.9, 1.1), variant=i % 6, lane=rng.uniform(.3, 1.9))
    # The porter of Fen Hollen stands by his little house beside the way (ROTK V.4).
    stand('citizen', 'fen-hollen-porter', [-121.0, heights[5]+STREET, -5.2], math.atan2(-9.0, 5.2),
          scale=1.0, variant=2)

    # Companions by the fountain, on the dry side of the rim, clear of the main way.
    for j, (cx,cz) in enumerate(((3.1,.4),(-3.4,-.7))):
        for k in range(3):
            a = math.tau*k/3+.21*j
            stand('citizen' if k != 2 or j else 'child', f'fountain-{j}-{k}',
                  [SQUARE[0]+cx+.74*math.cos(a), .035, SQUARE[2]+cz+.74*math.sin(a)],
                  -math.pi/2-a, scale=rng.uniform(.91,1.02), variant=j*3+k)
    # A shorter errand circuit keeps the stalls busy even when the ring traffic is far away.
    save_path('market-errands', [[(201.2+1.04*math.sin(math.tau*k/96))*math.cos(.399-.199*math.cos(math.tau*k/96)),
                                  heights[2]-.016,
                                  (201.2+1.04*math.sin(math.tau*k/96))*math.sin(.399-.199*math.cos(math.tau*k/96))]
                                 for k in range(96)])
    for i in range(17):
        add('customer' if i%3 else 'citizen', 'market-errands', offset=i/17,
            speed=.83, scale=rng.uniform(.94,1.06), variant=i%6)
    for i in range(64):
        add('citizen' if i%5 else 'farmer', street_ids[i%5], speed=rng.uniform(.71,1.32),
            scale=rng.uniform(.91,1.07), variant=i%6, lane=rng.uniform(.31,1.7))
    # Door-wardens on the landing under the front arcade (Book V.1).
    for i,z in enumerate((-3.44,3.44)):
        stand('guard', f'hall-guard-{i}', [4.55,heights[6]+.912*.8,z],math.pi/2,scale=1.07)
    counts = {}
    for agent in agents:
        counts[agent['kind']] = counts.get(agent['kind'], 0)+1
    return {'version': 1, 'paths': paths, 'agents': agents, 'counts': counts}
