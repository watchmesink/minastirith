"""Reproducible capacity scenarios for the exported residential building stock."""
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[1]
# Assumptions only: net/gross, residential ground and upper shares, occupied
# share of the residential stock, net occupied square metres per person.
SCENARIOS = dict(spacious=(.75, .25, .80, .90, 12),
                 mixed=(.80, .35, .90, .94, 9),
                 tenements=(.80, .35, .90, .94, 6.5),
                 crowded=(.83, .50, .95, .97, 6))


def stock(houses):
    base = upper = 0
    for house in houses:
        w, d, storeys, *_ = house['kit']
        base += w*d
        upper += w*d*(storeys-1)
        wing = house.get('wing')
        if wing:
            area = wing['width'] * wing['depth']
            base += area
            upper += area * (wing['floors'] - 1)
    return dict(buildings=len(houses), footprint=round(base, 2), gross=round(base+upper, 2))


def capacity(group, assumptions):
    efficiency, ground, upper, occupied, per_person = assumptions
    net = (group['footprint']*ground+(group['gross']-group['footprint'])*upper)*efficiency*occupied
    return dict(occupiedNet=round(net, 2), residents=round(net/per_person))


def estimate(houses):
    totals = stock(houses)
    circles = []
    for level in sorted(set(h['level'] for h in houses)):
        group = stock([h for h in houses if h['level'] == level])
        circles.append(dict(circle=level+1, **group, **capacity(group, SCENARIOS['mixed'])))
    scenarios = {key: capacity(totals, values) for key, values in SCENARIOS.items()}
    net = scenarios['mixed']['occupiedNet']
    targets = {}
    for people in (25000, 30000):
        missing = people*SCENARIOS['mixed'][-1]-net
        targets[people] = dict(perBuilding=round(people/len(houses), 2),
                               netPerPerson=round(net/people, 2),
                               missingNet=round(missing),
                               extraSimilarBuildings=math.ceil(missing*len(houses)/net))
    extensions = dict(raised=sum(bool(h.get('addedFloors') or h.get('raised')) for h in houses),
                      addedFloors=sum(h.get('addedFloors',int(bool(h.get('raised')))) for h in houses),
                      courtyardWings=sum('wing' in h for h in houses),
                      outsideStairs=sum(bool(h.get('stairs')) for h in houses))
    return dict(stock=totals, circles=circles, scenarios=scenarios, targets=targets, extensions=extensions)


if __name__ == '__main__':
    data = json.loads((ROOT/'assets/source/house-layout.json').read_text())
    print(json.dumps(estimate(data), indent=2))
