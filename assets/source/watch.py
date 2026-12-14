"""The changes of post inside the Citadel (Book V, ch. 1).

Routes follow the built street, not the centre of a regular annulus.
Positive x is east, negative z north. The names and the complement
of each round are a modelling choice. They are not historical rosters.
"""

from math import dist, ceil

# Corners of the walk, before easing. No lane offsets and no reversals.
ROUNDS = {
    'north': (
        (16.45, -9.58), (16.22, -17.06), (12, -22.28), (6.62, -26.21), (6.49, -42.47),
        (4.04, -47.15), (3.58, -49.49), (1, -52.03), (-5.7, -53.78), (-7.7, -56.1),
        (-13.7, -54.17), (-29.91, -50.4), (-34.83, -47.48), (-35.57, -37.39), (-35.46, -24.65),
        (-29.63, -23.56), (-20.26, -23.35), (-14.58, -24.8), (-7.38, -24.94), (1.2, -23.21),
        (7.45, -20.48), (12.73, -14.45), (13.73, -8.4),
    ),
    'cloister': (
        (53.48, -0.91), (53.49, 7.9), (48.94, 13.59), (30.45, 17.77), (22.08, 22.27),
        (22.08, 53.12), (-22.08, 53.12), (-22.08, 23.24), (-17.8, 21.43), (11.81, 21.27),
        (16.5, 16.24), (18.43, 2.56), (21.12, -6.6), (28.88, -13.56), (43.18, -13.84),
        (51.54, -8.22),
    ),
    'west': (
        (-27.63, 22.02), (-39.68, 21.38), (-43.86, 20.5), (-46.17, 18.51), (-46.11, 13.51),
        (-46.06, -12.71), (-49, -18.56), (-70.56, -18.83), (-73.78, -8.71), (-73.69, 17.96),
        (-64.04, 26.39), (-46.34, 29.15), (-40.65, 37.86), (-37.5, 39.99), (-28.16, 39.68),
        (-27.65, 27),
    ),
    'guard': (
        (55.68, -12.78), (53.73, -23.37), (47.85, -30.63), (47.85, -40.87), (37.84, -42.63),
        (27.47, -41.59), (26.24, -23.24), (32.61, -19.54), (46.88, -16.47),
    ),
}

# Each detachment keeps its spacing even over a prolonged visit.
DETAILS = {
    'north': (1.013, (.021, .185, .201, .473, .647, .848)),
    'cloister': (.963, (.011, .021, .429, .788)),
    'west': (1.139, (.183, .486, .913)),
    'guard': (.919, (.047, .64)),
}


def ease(points):
    """A quadratic arc tangent to both legs of every turn."""
    for i, (x, z) in enumerate(points):
        p, q = points[i-1], points[(i+1) % len(points)]
        a, b = dist(p, (x, z)), dist(q, (x, z))
        r = min(2.059, .397*a, .397*b)
        n = max(7, ceil(r/.167))
        for k in range(n+1):
            t = k/n
            u, v = (1-t)**2*r/a, t*t*r/b
            yield (x+(p[0]-x)*u+(q[0]-x)*v, z+(p[1]-z)*u+(q[1]-z)*v)


def muster(save_path, add, paving):
    for name, corners in ROUNDS.items():
        speed, stations = DETAILS[name]
        path = save_path('citadel-guard-round-' + name, [[x,paving,z] for x,z in ease(corners)])
        for i, t in enumerate(stations):
            add('guard',path,offset=t,scale=(.988,1.041,1.016,1.074)[i%4],
                speed=speed,variant=i%3)
