# Housing capacity of Minas Tirith in 3019.19

> **Historical estimate for 3019.19.** Revision 3019.21 changes the house plans, storey counts, wings and external stairs. See the [current assumptions](SOURCES-3019.21.md), [six residential circles](seven-circles.html#levels) and [plot survey](validation/plan-3019.21.json).

The working estimate was **15,700 residents**. The same buildings could accommodate about 27,700 if half the ground floors and almost all upper floors were occupied as housing, with 6 m² per person. This would require many shared houses and courtyards. The project set a target of 25,000–30,000 residents. Tolkien gives no city census for this calculation.

## Measurements

The [housing plan](../assets/source/house-layout.json) at that revision had 815 individual residential buildings in circles I–VI. Width, depth and storey count came from each building module. The footprints covered 62,328 m². Gross floor area measured to the outer walls totalled 246,798 m², or about 303 m² per building before deductions. Each building counted once across both levels of detail.

Apartment plans and the number of separate households are unknown. The estimates assign no occupants to attics, cellars, barracks, palace rooms, inns or farms, and exclude temporary visitors. A large floor area alone does not establish how many rooms can have a window and a way out.

## Method

Multiply ground-floor and upper-floor areas by their respective residential shares. Sum them, apply allowances for walls, stairs and passages, subtract vacancies and divide by occupied living area per person. The shares below test the sensitivity of the model. They are hypothetical.

| Scenario | Ground floor | Upper floors | Circulation and structure | Vacant | m² per person | Residents |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Spacious | 25% | 80% | 25% | 10% | 12 | 9,178 |
| Mixed use | 35% | 90% | 20% | 6% | 9 | 15,695 |
| Dense | 50% | 95% | 17% | 3% | 6 | 27,697 |

The mixed-use scenario yields 141,254 m² of occupied living space and the dense scenario 166,181 m². With mixed use the first two circles account for about 75% of the occupied area.

| Circle | Buildings | Estimated residents |
| --- | ---: | ---: |
| I | 392 | 9,592 |
| II | 143 | 2,160 |
| III | 101 | 1,292 |
| IV | 88 | 1,060 |
| V | 68 | 656 |
| VI | 23 | 936 |

Each circle is rounded independently. Run `python3 scripts/housing.py` at the project root to inspect the [calculation](../scripts/housing.py). It reads the current export. For the historical numbers use revision 3019.19.

## Testing the target

With 815 houses the target requires an average of 30.7–36.8 occupants per building. At five people per household this means 5,000–6,000 households, or just over six to seven per building. European historical estimates sometimes use about 4–5.5 people per household or hearth. See Eltjo Buringh, [The Population of European Cities from 700 to 2000](https://brill.com/downloadpdf/view/journals/rdj/6/1/article-p1_3.pdf#page=8), p. 8. This comparison concerns household size. The area assumptions above are independent.

With the original stock and mixed-use deductions, 25,000 people would have 5.65 m² each and 30,000 would have 4.71 m² each. Keeping 9 m² would require another 83,746 or 128,746 m² of occupied space. That amounts to 484 or 743 average buildings. Inserting that many new footprints would consume passages and open spaces by the gates.

The following proposals for 3019.19 start with 25,000 residents.

1. In the first two circles 384 houses had at most four storeys. One extra residential floor apiece with the same deductions would add up to 22,074 m² of occupied space before checking roofs, daylight and access. That suggests about 25,100 residents at 6.5 m² per person, or 18,150 at 9 m². Where a new storey hides the wall, move some floor area into a courtyard wing.
2. Give shopkeepers a street entrance and a separate route to the rooms upstairs. In deep houses show stairs, galleries, multiple chimneys, washing and individual lit windows. Check the direction of windows and access to the street near the walls. Keep the estates of the upper circles less dense.
3. At 6.5 m² per person the additions leave about 31,700 m² to find for a population of 30,000. Measure service buildings and barracks first, then add wings with access and daylight. If space is short, treat 25,000 as the usual population and the higher figure as temporary overcrowding.
4. Store households, trades and schedules as data. Draw nearby people following routes from houses to the market, fountains, gates and workshops. Distant views can use silhouettes, light and smoke. Revision 3019.19 had 614 animated objects including animals and vehicles. This is a street-scene count, independent of the population estimate.

This revision kept residential building and storey counts unchanged. The two new porters belong to the Citadel revision.
