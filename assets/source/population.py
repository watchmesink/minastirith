"""Deterministic street life and animal paths for the city scene.

Walkers follow closed out-and-back routes and keep to the right of the route
by their `lane`; standing figures and animals carry a fixed `yaw`. The herd
horses modeled in farms-and-orchards.glb are not repeated here.
"""
import math
import json
from pathlib import Path
import ways
from upper_way import street_shift
from geography import HARLOND, PORT_YAW, east_road
import random
from street import WORKSHOPS, SQUARE
from citadel import COURT_RADIUS, PORTAL_T as CITADEL_PORTAL_T, prow_walk

STREET = .025      # paving surface relative to a terrace's nominal height
COURT = .25        # Citadel court paving above the seventh level
GATE_COURT = .035  # paving outside the Great Gate


def out_and_back(points):
    return points+points[-2:0:-1]


def build_population(surface_height, heights, radii, gates, ramp_path, horses, farm_layout,
                     *, wall_clear=None, pasture_clear=None, market=(), stable=None,
                     street_radius=None, grand=None, extra_streets=(),cross_lanes=()):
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
        # Sampled terrain heights must refer to the same horizontal
        # position after serialisation, including on steeper field tracks.
        decimals=5 if identifier.startswith(('farm-track-','livestock-')) else 3
        clean = [[round(float(v), decimals) for v in point] for point in points]
        paths.append({'id': identifier, 'points': clean, 'closed': closed})
        return identifier

    def add(kind, path, *, speed=None, scale=None, tint=None, variant=None, offset=None,
            lane=None, yaw=None, group=None, kit=None, watch=None):
        agent = {'kind': kind, 'path': path,
                 'offset': round(rng.random() if offset is None else offset, 5),
                 'speed': round(rng.uniform(.7, 1.3) if speed is None else speed, 3),
                 'scale': round(rng.uniform(.88, 1.12) if scale is None else scale, 3),
                 'tint': tint or [round(rng.uniform(.78, 1.12), 3) for _ in range(3)]}
        if kit is not None:
            agent['kit']=kit
        if group is not None:
            agent['group']=group
        if watch is not None:
            agent['watch']=watch
        if variant is not None:
            agent['variant'] = variant
        if lane:
            # Keep shoulders clear of the inward curb on the narrower
            # streets, including the chord error in the sampled route.
            reach={'street-3':1.82,'street-4':1.62,'street-5':1.166}.get(path,1.9)
            if path in ('street-3','street-4','street-5'):lane=lane*reach/1.9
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
        steps = 216 if level >= 5 else 72
        angles = [lo+(hi-lo)*i/steps for i in range(steps+1)]
        def walk(a):
            r=radius+(street_shift(a) if level==5 else 0)
            return [r*math.cos(a),heights[level]+STREET,r*math.sin(a)]
        street_ids.append(save_path(f'street-{level+1}',out_and_back([walk(a) for a in angles])))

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
    # Horses are not admitted through the Seventh Gate (V.1).
    # The errand-riders leave the ascent at the sixth and follow the
    # street across the rock to their stables. Trade carts turn back
    # on the lowest street, which is wide enough to pass another cart.
    from lodgings import STABLE_ANGLE
    def ring_arc(radius,y,a,c):
        n=math.ceil(abs(c-a)*radius/3.0)
        line=[]
        for j in range(n+1):
            angle=a+(c-a)*j/n
            r=radius+(street_shift(angle) if radius==sixth else 0.)
            line.append([r*math.cos(angle),y+STREET,r*math.sin(angle)])
        return line
    save_path('errand-riders',out_and_back(grand+ring_arc(sixth,heights[5],start_angle,STABLE_ANGLE)))
    save_path('deliveries',ways.deliveries(surface_height,street_radius(0)))
    first = ramp_path(6, 0)
    target_angle = math.atan2(first[2], first[0])
    for j in range(19):
        a = start_angle+(target_angle-start_angle)*j/18
        grand.append([sixth*math.cos(a), heights[5]+STREET, sixth*math.sin(a)])
    # Turn into the foot of the outer viaduct without walking through
    # its parapet. The half circle stays inside the end of the garden.
    dx,dz=math.cos(target_angle),math.sin(target_angle)
    r=(math.hypot(first[0],first[2])-sixth)*.5
    for j in range(1,13):
        a=math.pi*j/13
        u,v=sixth+r*(1-math.cos(a)),r*math.sin(a)
        grand.append([u*dx-v*dz,heights[5]+STREET,u*dz+v*dx])
    portal = CITADEL_PORTAL_T
    stations = [portal*j/92 for j in range(92)]+[portal+(1-portal)*j/125 for j in range(126)]
    for t in stations:
        point = list(ramp_path(6, t))
        point[1] += STREET
        grand.append(point)
    for x in (COURT_RADIUS, 78.0, 64.0, 56.0):
        grand.append([x, heights[6]+COURT, 0.0])
    save_path('grand-route', out_and_back(grand))

    # Sentries walk each wall top between the gates, the wall ends and the prow.
    from circles import WALL_H, WALL_WALK, round_towers
    from defences import patrol_radius, sentries
    patrols = []
    posts = []
    for level in range(7):
        # Centre both lanes on the deck. The inner 40 cm on the old
        # centre line did not suffice for a pair of passing guards.
        # The Citadel has a deeper coping and a wider inner ledge.
        radius = radii[level]-(3.30 if level==6 else 2.96)
        y = heights[level]+WALL_H[level]+WALL_WALK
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
            route = []
            for a in run:
                track = patrol_radius(level,a)
                route.append([track*math.cos(a),y,track*math.sin(a)])
            patrols.append(save_path(f'wall-patrol-{level+1}-{len(patrols)+1}',out_and_back(route)))
            # A second pair shares the long beat across the forward
            # tower. The rear drum is already near a turn in the patrol.
            half_lane=.53 if level in range(1,6) else .45
            posts.append((patrols[-1],half_lane))
            if level in range(1,6) and run[0]<round_towers(level)[0]<run[-1]:
                posts.append((patrols[-1],half_lane))

    # The east road from the Great Gate across the Pelennor.
    road = []
    for x in [gate_x+4,gate_x+25,gate_x+50,*range(int(gate_x)+53,1501,9)]:
        z = east_road(x)
        y = surface_height(x, z)+.18
        road.append([x,ways.east_paving(x,y),z])
    save_path('east-road', out_and_back(road))

    # Residents, hawkers and shoppers circulate through all six rings.
    for i in range(156):
        add('citizen', street_ids[i % 6], speed=rng.uniform(.65, 1.2),
            scale=rng.uniform(.9, 1.1), variant=i % 6, lane=rng.uniform(.3, 1.9),
            kit='carrier' if i%11==3 else None)
    for i in range(12):
        add('merchant', 'street-3', speed=rng.uniform(.25, .6),
            scale=rng.uniform(.95, 1.08), variant=i % 5, lane=rng.uniform(.3, 1.9))
    for i in range(20):
        # Loaded buyers keep to the wide return lane of the ring road.
        speed,across = rng.uniform(.5, .9),rng.uniform(.3, 1.9)
        add('customer', 'street-3', speed=speed, variant=i % 6, lane=across,
            kit='basket' if across>1.2 else None)
    # A trader stands behind every market stall with two shoppers before it.
    for j, stall in enumerate(market):
        sx, sy, sz = stall['position']
        yaw = stall['yaw']
        c, s = math.cos(yaw), math.sin(yaw)

        def at(lx, lz):
            return [sx+c*lx+s*lz, sy-.016, sz-s*lx+c*lz]

        stand('potter' if j in WORKSHOPS else 'merchant', f'stall-{j}-trader',
              at(0, -.12), yaw, scale=rng.uniform(.99, 1.02), variant=j % 5, group=f'stall-{j}')
        # Scatter companions in pairs without closing the path along the stalls.
        offset=.156*math.sin(1.916*j)
        for k,lx in enumerate((-.46+offset,1.231+offset+.093*math.cos(3.88*j))):
            # Leave room for the fingertips during the upswing of the
            # greeting. The nearer shopper can still reach the front rail.
            stand('customer', f'stall-{j}-shopper-{k}', at(lx, 1.833+.057*k+.025*math.sin(2.616*j+k)),
                  yaw+math.pi+lx*.37, scale=rng.uniform(.9, 1.08),
                  variant=(j+k) % 6, group=f'stall-{j}',
                  kit='basket' if not k and j%2==0 else None)
    for i in range(2*len(posts)):
        path,lane=posts[i % len(posts)]
        add('guard', path, speed=rng.uniform(.45, .85), lane=lane,
            scale=rng.uniform(.98, 1.1), variant=i % 3)
    # Sentries flank the Great Gate; four Guards of the Citadel face outward
    # at the four sides of the greensward, clear of the fountain and paving.
    for j, z in enumerate((-16.5, -9.5, 9.5, 16.5)):
        stand('guard', f'gate-sentry-{j}', [gate_x+13, GATE_COURT, z], math.pi/2, scale=1.06, kit='watchman')
    for j in range(4):
        a = math.pi/4+j*math.pi/2
        stand('guard', f'tree-guard-{j}', [38.5+12.5*math.cos(a), heights[6]+COURT, 9.35*math.sin(a)],
              math.atan2(math.cos(a), math.sin(a)), scale=1.08)
    for i in range(32):
        on_road = i % 4 == 3
        add('soldier', 'east-road' if on_road else 'grand-route',
            speed=rng.uniform(.8, 1.25), variant=i % 4,
            lane=rng.uniform(.6, 4.5) if on_road else rng.uniform(.2, 1.2))
    for i in range(14):
        add('citizen', 'east-road', speed=rng.uniform(.7, 1.2), scale=rng.uniform(.9, 1.1),
            variant=i % 6, lane=rng.uniform(.6, 4.5),kit='carrier' if i%3==2 else None)
    for i in range(20):
        add('child', street_ids[i % 4], speed=rng.uniform(.8, 1.4),
            scale=rng.uniform(.65, .82), variant=i % 4, lane=rng.uniform(.3, 1.9))
    for i in range(14):
        add('dog', street_ids[i % 4], speed=rng.uniform(.9, 1.5),
            scale=rng.uniform(.72, .95), variant=i % 3, lane=rng.uniform(.3, 1.9))
    for i in range(10):
        on_road = i % 2 == 1
        add('rider', 'east-road' if on_road else 'errand-riders', speed=rng.uniform(1.4, 2.2),
            scale=rng.uniform(.95, 1.05), variant=i % 4,
            lane=rng.uniform(1.0, 4.0) if on_road else rng.uniform(.3, 1.0))
    # One circuit serves the road and the first circle. Teams keep
    # their spacing across the gate, through the curve and on return.
    for i,phase in enumerate((.204,.249,.415,.574,.709,.907)):
        speed=.866
        rng.random()  # keep the town's seeded sequence stable
        scale=rng.uniform(.95,1.05)
        rng.random()
        add('cart','deliveries',speed=speed,scale=scale,variant=i%3,
            offset=phase+rng.uniform(-.003,.003))

    # Farm tracks are surface-following loops around every sixth farmstead.
    farms = []
    for j, site in enumerate(farm_layout[::6]):
        x, z = site['position'][0], site['position'][2]
        farms.append((x, z))
        save_path(f'farm-track-{j}', [
            [x+21*math.cos(i*math.tau/24),
             surface_height(x+21*math.cos(i*math.tau/24), z+21*math.sin(i*math.tau/24))+STREET,
             z+21*math.sin(i*math.tau/24)] for i in range(25)])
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
            add('farmer', 'stable-apron', speed=rng.uniform(.4, .6), offset=i/2, lane=.523,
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
        stand('guard', f'citadel-guard-{j}', [x-tz*side*2.28, y+STREET, z+tx*side*2.28],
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
    # The porter's chair inside the arch, beside his lantern (RotK V.4).
    stand('citizen', 'fen-hollen-porter', [-122.543, heights[5]+.121, -8.063], 0,
          scale=1.0, variant=2, kit='seated')

    # Companions by the fountain, on the dry side of the rim, clear of the main way.
    for j, (cx,cz) in enumerate(((3.1,.4),(-3.4,-.7))):
        for k in range(3):
            a = math.tau*k/3+.21*j
            stand('citizen' if k != 2 or j else 'child', f'fountain-{j}-{k}',
                  [SQUARE[0]+cx+.86*math.cos(a), .035, SQUARE[2]+cz+.86*math.sin(a)],
                  -math.pi/2-a, scale=rng.uniform(.91,1.02), variant=j*3+k, group=f'fountain-{j}')
    # Both files walk on the apron outside the raised kerb at r=200.5.
    # Turn in the gaps beside the customers at the first and last stands.
    angles=[.217+.391*i/40 for i in range(41)]
    lane_radius=201.742
    save_path('market-errands', out_and_back([
        [lane_radius*math.cos(a),heights[2]-.016,lane_radius*math.sin(a)] for a in angles]))
    for i in range(17):
        add('customer' if i%3 else 'citizen', 'market-errands', offset=i/17,
            speed=.83, scale=rng.uniform(.94,1.06), variant=i%6, lane=.64,
            kit='basket' if i%3==1 else 'carrier' if i in (0,9) else None)
    for i in range(64):
        add('citizen' if i%5 else 'farmer', street_ids[i%5], speed=rng.uniform(.71,1.32),
            scale=rng.uniform(.91,1.07), variant=i%6, lane=rng.uniform(.31,1.7))
    # Door-wardens on the landing under the front arcade (Book V.1).
    for i,z in enumerate((-3.23,3.23)):
        stand('guard', f'hall-guard-{i}', [9.38,heights[6]+.912*.8,z],math.pi/2,scale=1.07)
    # The working apron is at +.205. Walk between the lofts and cargo
    # lanes, clear of hoists, mooring bollards and stair openings.
    def quay(x,z):
        c,s=math.cos(PORT_YAW),math.sin(PORT_YAW)
        return [HARLOND[0]+c*x+s*z,.207,HARLOND[1]-s*x+c*z]
    save_path('harlond-wharf',[quay(-10.62,-72),quay(-10.62,72)])
    for i in range(22):
        add('merchant' if i%4==0 else 'farmer' if i%3==0 else 'citizen',
            'harlond-wharf',speed=.93,lane=.71,offset=(i+.26)/22,variant=i%7,
            kit='carrier' if i%2 else None)
    # Book V.1 puts a lookout at the eastern end of the rock pier.
    # This is a duty watch, not a civilian gathering inside the Citadel.
    # Two short shifts move along the flanks, clear of the open cutting,
    # its lamps, the south portal and the stone seat at the very tip.
    deck = heights[6]+.07
    for side in (-1,1):
        for k,(x,z) in enumerate(((118.,22.),(146.,26.4),(180.,20.1),(206.,15.5),
                                  (224.5,9.35),(238.1,3.87))):
            stand('guard',f'pier-guard-post-{side}-{k}',[x,deck,side*z],
                  math.atan2(.58 if k<4 else 1,side*(.73 if k<4 else .24)),scale=1.04)
        # Leave the south end of the cutting clear for messengers
        # turning from the postern onto the central processional way.
        start=145. if side>0 else 111.
        walk=save_path(f'pier-guard-round-{side}',[[start,deck,side*8.7],[217.,deck,side*8.7]])
        for k,t in enumerate((.07,.081,.35,.53,.539,.81)):
            add('guard',walk,offset=(t+.18*(side>0))%1,speed=.84,lane=.68,variant=k%3,scale=1.04)
    save_path('pier-guard-messages',out_and_back(prow_walk()))
    for t in (.07,.175,.402,.627,.879):
        add('guard','pier-guard-messages',offset=t,speed=1.15,lane=.82,scale=1.025)
    # The fold turns with each yard. The grazing loop leaves a margin at
    # the open gate and a clear lane past the trough along the far rail.
    for j,site in enumerate(farm_layout):
        if j>=4 and j%3!=0:continue
        x,y,z=site['position']
        yaw=site['yaw'];c,s=math.cos(yaw),math.sin(yaw)
        side=1 if site['variant']%2==0 else -1
        path=[]
        for k in range(33):
            a=math.tau*k/32
            u,v=side*(4.79+3.63*math.cos(a)),7.31+2.51*math.sin(a)
            path.append([x+c*u+s*v,y+.168,z-s*u+c*v])
        save_path(f'fold-{j}',path)
        for k,t in enumerate((.12,.29,.66)):
            add('goat',f'fold-{j}',speed=.18+.047*(j%3),offset=t,variant=k,
                scale=rng.uniform(.76,1.05))
    ways.routes(save_path,add,surface_height,rng)

    # Quiet passages beyond the last houses. Keep the middle of the
    # delivery lane free and turn short of the unpaved rock at either end.
    from rear import court_end
    for i in range(5):
        for side in (-1,1):
            for index,r in enumerate([street_radius(i)]+[radius for _,level,radius in extra_streets if level==i]):
                start=arc+3.2/r
                end=arc+(court_end(i,side)-6.)/radii[i]
                n=math.ceil((end-start)*r/3.)
                angles=[side*(start+(end-start)*j/n) for j in range(n+1)]
                path=save_path(f'yard-{i+1}-{side}-{index}',out_and_back([
                    [r*math.cos(a),heights[i]-.078,r*math.sin(a)] for a in angles]))
                count=4 if i==0 else 3 if i<3 else 2
                speed=rng.uniform(.78,1.06)
                for j in range(count):
                    kind=('porter','artisan','citizen','merchant')[(i+j+index)%4]
                    add(kind,path,speed=speed,scale=rng.uniform(.91,1.07),lane=rng.uniform(.62,.95),
                        offset=(.126+j/count+rng.uniform(-.067,.067))%1,variant=rng.randrange(5))
    # Local errands through paired cross lanes. Turn onto each of the
    # two streets, walk one block, then come back through a different arch.
    # No reversal of the tangent in a doorway, even at the join.
    if cross_lanes and extra_streets:
        inner,outer=street_radius(0),extra_streets[0][2]
        corners=sorted(set(cross_lanes))
        for number,(a,b) in enumerate(zip(corners[::2],corners[1::2])):
            if a*b<=0:continue
            def circuit(sense):
                path=[]
                def pt(r,g,dx=0):
                    path.append([r*math.cos(g)-dx*math.sin(g),heights[0]+.041,
                                 r*math.sin(g)+dx*math.cos(g)])
                for g,opposite,s in [(a,b,1),(b,a,-1)]:
                    # Cross the street to stay with its direction of travel
                    # on the return loop. The two arcs run outside the
                    # through lanes, clear of both doors and delivery teams.
                    outside,inside=(2.834,2.834) if sense>0 else (-2.65,-3.11)
                    rr=outer-outside if s>0 else inner+inside
                    face=s*sense*.57
                    # Quadratic corners, tangent to the axis of each vault.
                    for j in range(8):
                        t=j/8
                        pt(rr-s*2.74*(1-t)**2,g,face+s*2.74*t*t)
                    start=g+(face+s*2.74)/rr
                    stop=opposite-(face+s*2.74)/rr
                    n=round(abs(stop-start)*rr/2.38)
                    for j in range(n+1):pt(rr,start+(stop-start)*j/n)
                    for j in range(1,9):
                        t=1-j/8
                        pt(rr-s*2.74*(1-t)**2,opposite,-face-s*2.74*t*t)
                return path if sense>0 else path[::-1]
            for sign in (-1,1):
                path=save_path(f'cross-lane-{number}-{sign+1}',circuit(sign))
                count=4+(1 if b-a>.3 else 0)
                speed=rng.uniform(.813,1.239)
                for i in range(count):
                    who=('citizen','farmer','artisan','merchant','porter','customer')[(number+sign+i*3)%6]
                    add(who,path,speed=speed,offset=(i+rng.uniform(.12,.89))/count,
                        scale=rng.uniform(.913,1.07),variant=rng.randrange(6))
    # Slow circuit of the inner lawn at the Houses of Healing. Both
    # people follow the paving through semicircular turns beyond the beds.
    inner, outer = 115.99, 120.846
    start, end = 1.1145, 1.6535
    reach = (outer-inner)*.5
    promenade = []
    def garden_point(r, angle):
        promenade.append([r*math.cos(angle),heights[5]+.04,r*math.sin(angle)])
    for side in (1,-1):
        a, b, radius = (start,end,outer) if side>0 else (end,start,inner)
        for j in range(48):
            garden_point(radius,a+(b-a)*j/48)
        for j in range(14):
            t = math.pi*j/14
            garden_point(radius-side*reach*(1-math.cos(t)),
                         b+side*reach*math.sin(t)/((inner+outer)*.5))
    path=save_path('healing-garden',promenade)
    # Their different positions on this narrow path stay separated.
    add('customer',path,speed=.78,scale=.966,offset=.118,variant=0,tint=[1.13,1.044,1.063])
    add('citizen',path,speed=.78,scale=1.019,offset=.619,variant=3,tint=[.84,.936,1.051])
    # V.1 describes the movement of the watch in the streets at the
    # striking of the hour, including the lane to the north lodging.
    from watch import muster
    muster(save_path, add, heights[6]+COURT)
    sentries(stand)
    from cooperage import water_carrier
    water_carrier(stand)
    celerdain(stand)
    counts = {}
    for agent in agents:
        counts[agent['kind']] = counts.get(agent['kind'], 0)+1
    return {'version': 1, 'paths': paths, 'agents': agents, 'counts': counts}


def celerdain(stand):
    """Only the street, guesthouse and boys at play are explicit in V.1."""
    from lampwrights import FLOOR
    stand('citizen','seat-arcade',(274.41,FLOOR,-8.972),math.pi-.128,
          scale=1.,variant=3,group='arcade',kit='seated')
    stand('citizen','arcade-friend',(274.846,FLOOR,-10.521),-.239,
          scale=.978,variant=4,group='arcade')
    stand('lampwright','show-lamp',(286.326,FLOOR,-10.483),1.396,
          scale=1.014,variant=0,group='oil-lamps')
    stand('customer','choose-lamp',(287.967,FLOOR,-10.116),-1.868,
          scale=.978,variant=2,group='oil-lamps')
    # A pass from the grass goes through a clear bay between the columns.
    game=json.loads(Path(__file__).with_name('green.json').read_text())
    for i,where in enumerate(('grass','porch')):
        stand('child',f'play-{where}',(game['x'],game[where+'Floor'],game[where]),
              i*math.pi,scale=game['scale'],variant=5-i,kit='catcher' if i else 'pitcher')
    stand('child','play-watching',(281.643,.75,16.934),-1.963,scale=.884,variant=2)
    stand('child','play-friend',(280.712,.118,12.262),-1.162,scale=.862,variant=0)
