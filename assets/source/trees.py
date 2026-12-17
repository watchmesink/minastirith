"""Rooted, branching trees. The three foliage quadrants in canopy-color
are made with scripts/branches.mjs. The fourth contains low ground cover."""
import math
import random


def tree(b, x, y, z, scale=1, kind='cypress', variant=0):
    rng = random.Random(4729+variant*107+{'cypress':0,'pine':31,'broad':67}[kind])
    def point(a):
        return (x+a[0]*scale, y+a[1]*scale, z+a[2]*scale)

    def limb(root, end, a, c, steps=5):
        b.tube(point(root),point(end),a*scale,c*scale,'bark',steps)

    def spray(root, end, width, angle, cell, tone, tilt=0):
        across = (math.cos(angle)*width/2,tilt,math.sin(angle)*width/2)
        def at(p,t):
            return point([p[i]+across[i]*t for i in range(3)])
        u,v = .5*(cell % 2),.5*(1-cell//2)
        uv = [(u+.004,v+.004),(u+.496,v+.004),(u+.496,v+.496),(u+.004,v+.496)]
        tint = (tone*.82,tone,tone*.77,1) if kind == 'broad' else (tone*.78,tone*.95,tone*.94,1)
        b.face([at(root,-1),at(root,1),at(end,1),at(end,-1)],'canopy',tint,uv)

    bend = rng.uniform(-.19,.19)
    fork = (bend,3.23,.1)
    limb((0,-.46,0),fork,.31,.207,7)
    if kind == 'broad':
        crown = (-bend,7.85,-.37)
        limb(fork,crown,.23,.063)
        for k in range(9):
            a = k*2.4+variant
            length = rng.uniform(1.45,2.45)*(1-k*.049)
            root = (bend,3.23+k*.36,.1)
            knuckle = (length*math.cos(a),root[1]+1.69,length*math.sin(a))
            limb(root,knuckle,.105,.035)
            for j in range(5):
                angle = a+rng.uniform(-1.4,1.4)
                reach = rng.uniform(.96,2.43)
                end = (knuckle[0]+reach*math.cos(angle),knuckle[1]+rng.uniform(.64,3.12),
                       knuckle[2]+reach*math.sin(angle))
                shade = (.54+.54*k/8)*rng.uniform(.72,1.13)
                spray(knuckle,end,rng.uniform(2.17,3.58),angle+1.57,2*(j%2),shade,rng.uniform(-.73,.73))
        for j in range(5):
            a = j*2.4
            spray(crown,(1.5*math.cos(a),10.81,1.5*math.sin(a)),3.2,a+1.57,0,1.09)
        return
    pine = kind == 'pine'
    height = [13.1,14.4,12.7][variant%3] if pine else 10.3
    limb(fork,(-bend,height,0),.22,.034,6)
    for j in range(12):
        t = j/12
        radius = 3.75*(1-t)**.71 if pine else 1.24*(.76+.31*math.sin(t*4.4))*(1-t*t*t)**.47
        start = [1.22,4.08,2.17][variant%3]
        base = start+t*(height-start) if pine else .92+t*8.76
        for k in range(5):
            a = k*1.257+j*.62+rng.uniform(-.24,.24)
            r = radius*rng.uniform(.81,1.19)
            root = (bend*(1-2*t),base+(rng.uniform(-.47,.46) if pine else 0),.06)
            lift = rng.uniform(-1.77,1.1)*(1-t)+.54 if pine else rng.uniform(1.5,2.41)*(1-t*.54)
            tip = (math.cos(a)*r,base+lift,math.sin(a)*r)
            spray(root,tip,r*.87+(.26 if pine else .51),a+1.57,1,
                  rng.uniform(.73,1.29)*(.66+.48*t),rng.uniform(-.56,.56))
            if pine:
                # Cross the horizontal fan with a hanging spray. This keeps
                # the branch volume when seen against the sky from below.
                drape=(tip[0],tip[1]-.45-r*.28,tip[2])
                spray(root,drape,r*.44+.45,a+1.18,1,.72+.29*t,rng.choice([-.69,.74]))
            if pine and k == 1 and not j % 2:
                limb(root,tip,.073*(1-t),.012,4)
    for k in range(3):
        spray((0,height-1.12,0),(-bend,height+.48,0),.84,k*2.0944,1,1.17)
