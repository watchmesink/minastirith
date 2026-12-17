# Validation and measured performance

> [3019.21 · Current measurements](RENDERER-3019.21.md) · [All 806 plots and the Citadel](SOURCES-3019.21.md) · [Illustrated comparison](seven-circles.html#compare). The entries below are records of earlier builds. Their frame rates, counts and test environments apply to those builds.

## Western walls, the Tower Hall and streamed districts — 12 December 2026

Revision **3019.19** passed 39 Python geometry checks and 50 Vitest checks. All ten rear wall ends meet the sampled terrain across their full width. Collision checks cover the western curtains, both thresholds of the Tower Hall, the seats, the two additional door guards and all 29 saved starts. Tests exercise stale responses, failed retries, proximity changes, quality switches and streams split into single bytes with or without gzip.

[The 29-view comparison](validation/streaming-3019.19.json) used the same camera coordinates for both revisions, a fresh sector selector per view, immediate stand-in groups and 24 steps spaced 600 ms apart. It adds the decoded buffer-view lengths for the selected detailed district files. At the Great Gate, Balanced changed from 75.12 to 18.79 MiB. At Market Street it changed from 75.12 to 23.32 MiB. The four initial compressed GLBs grew from 14,450,224 to 16,150,632 bytes with the new architecture. The separate hall interior adds 330,168 bytes to transfer only when nearby.

A browser check of the built viewer at 1280 × 720, Balanced, showed four sectors and 18.8 MiB at the Great Gate, five and 23.3 MiB on Market Street, zero and 0.0 MiB at the Southern Ramparts, then two and 3.9 MiB at the Citadel panorama. Returning to the Tower Hall restored the throne, statues, columns and vault ribs. Short HUD samples ranged from 22 to 27 fps on this run. They are individual observations on the test browser, without a matched frame-rate baseline.

These comparisons measure the allocation policy for residential mesh data. Total browser memory, graphics driver allocations and frame rate require separate profiling. The historical workload and frame-rate captures below refer to earlier revisions.

## Street life and rendering — 12 December 2026

Revision **3019.18** passed 37 Python geometry checks and 41 Vitest checks. These include the seven gateways, five tunnels, all saved viewpoints, the benchmark flight, counter clearances, actor detail changes, per-instance vegetation culling and half-resolution ambient occlusion. Type-checking and the production and standalone builds passed. The 43 embedded runtime files in the HTML, the font and the icon were compared byte for byte with their sources.

The four initial GLBs fell from 14,981,384 to 14,450,224 bytes. WebP textures fell from 2,600,320 to 1,870,834 bytes. These figures apply to the streaming deployment. The standalone HTML packages every district up front for offline use.

### Geometry workload

For both revisions, the comparison loads the exported GLBs with Three.js, selects Balanced at 16∶9, places the camera at the 3019.18 viewpoint and allows sector transitions to finish. For each visible mesh passing Three.js frustum tests, the estimate counts indexed triangles multiplied by visible instances. It includes the previous normal pass, which redrew the geometry for ambient occlusion. It excludes the sky, screen quads and cached shadow maps. A shadow refresh, movement across districts and transparent or double-sided materials can add work.

- Arrival fell from 4.21 million triangles to 1.12 million.
- Market Street fell from 5.73 million to 2.14 million.
- The Great Gate fell from 6.15 million to 2.26 million.
- The first-circle street fell from 5.07 million to 1.62 million.
- The Citadel fell from 4.95 million to 1.42 million.

These are estimates of geometry submitted per settled frame. Browser frame times depend on the GPU, shader cost, screen resolution and streaming. Live browser performance and pointer capture could not be verified in this environment. The earlier Chrome measurements below belong to their respective revisions.

The [panorama](comparisons/street-life/arrival.png), [potters](comparisons/street-life/potters.png) and [fountain](comparisons/street-life/fountain.png) show the scene and materials rendered offscreen in software through an OpenGL adapter without the interface or browser multisampling. The reconstruction remains procedural. Residents use scheduled paths and gestures. Their interactions, contact shadows and material reflections are approximations, and nearby people can overlap.

## Rath Dínen on the ridge — 11 December 2026

Geometry revision **3019.17** rebuilds everything behind the Citadel against Book V, then follows later requests in the same revision:

- **Closed rings.** The Citadel and the sixth circle are closed rings, and the Citadel stands free of the rock.
- **Fen Hollen**, shut, opens due west in the sixth wall.
- **One walled way along a narrow ridge**, like the way to San Juan de Gaztelugatxe. It winds down in four bends to a shut gatehouse. It then runs on as the Silent Street at the height of the fifth wall, past tombs on walled platforms, to the rock of the Houses.
- **Mindolluin's flank** rises behind as a ribbed slope (about 68° and then 58°), not a sheer face.
- **The first circle** is the widest: 72 m, two ring streets and a double row of houses. The first wall now stands at 316 m.
- **The rock prow** is rebuilt watertight, with no cracks between its strips, and carries clefts and ledges.

The [reference specification](REFERENCE-SPECIFICATION.md#rath-dínen-fen-hollen-and-the-shoulder) and the [terrain notes](TERRAIN-REFERENCES.md#revision-301917-the-shoulder-behind-the-citadel) give the evidence and the forms.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 36 passed. New checks: the Citadel stands free of the mountain; the flank rises 250 m within 150 m but under 75° over any 8 m; the sixth circle and the Citadel close behind the Citadel; the road from Fen Hollen winds down westward at under 19% on its own ridge; Fen Hollen and the gatehouse are shut; the Silent Street keeps to a narrow crest with the rock falling away beside it, and the tombs stand level on their platforms; the first circle is the widest, with several streets. Updated: wall patrols (closed rings), standing figures (with the porter), Citadel towers (one behind the Tower Hall), house rows (the double row), first-circle terrain and apron. Removed: the eight checks on the hall contact, the palace cliff, the spur and the bridge | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 38 passed in five files, against the rebuilt collision index. New: free flight behind the Tower Hall; the mountain blocks flight; a walk along the winding Silent Street, whose walls close it; the shut gatehouse; the road's walls. These replace the hall, rear-shelf and bridge cases | `npm test` |
| Chrome scenarios | 9 passed against the development server. The Great Gate camera moved out with the first wall | `npm run test:browser` |
| Production build served from `dist/` | Passed at `/`: scene and collision index ready, flight available, WebGL fallback shown, no external requests or page errors | `node scripts/check-production.mjs` |
| Chrome visual inspection | Before and after captures from twelve cameras, clay renders of two, and close cameras on the prow and the level ends. No page or console errors | [Comparison sheet](comparisons/hallows-comparison.jpg), [captures](comparisons/hallows/) |
| Delivery | Initial GLBs 14,981,384 bytes (13,339,828 in 3019.16): the rebuilt prow and the larger first circle add to them, and the palace cliff is gone. Nearby terrain 1,647,932 bytes. Collision index 6,040,284 bytes, with 614,936 triangles and 131,071 BVH nodes. 815 houses (224 more, mostly the first circle's double row), 19 square towers, 2,106 landscape trees and 525 actors (with the porter and 30 walkers on the new street). `dist/` is 60,321,896 bytes in 61 files | [Asset sizes](validation/asset-sizes.json), [collision index](validation/collision-index.json) |
| Performance | Back-to-back headless Chrome, balanced quality, two runs each, against `main` served from a clean worktree (load average 6–8). Both held the 30 fps headless cap throughout: 3019.16 recorded 1,329 frames with a longest frame of 33.5 ms; 3019.17 recorded 1,327, with one 66.7 ms frame. The cap hides any difference below it, so this is not a measure of headroom | [Runs](validation/iterations/3019.17/) |

A bug found by the wall-patrol check is fixed. Generalising the walls to closed rings reused the names `lo` and `hi`, which the postern loop already used, so wall segments after each postern were placed wrongly.

Limits:

- The book gives the arrangement, not dimensions. The ridge's width, the gap to the mountain, the bends, the platforms and the tombs are reconstruction.
- The gatehouse is not in the book.
- The flank is 4 m terrain and cannot overhang.
- Circles one to five still end against the Hill of Guard; the labelled plan supplied with the request closes all seven rings.

## Merged revision — 11 December 2026

Geometry revision **3019.16** merges two lines of work. One is the circles rebuild, revision 3019.14 below. The other is the mountain work developed in parallel on the `mountains-behind-city` branch: the Hill of Guard, Rath Dínen and its bridge (numbered 3019.14 on that branch), and the shoulder behind the city (3019.15). Both branches share the 3019.13 Citadel.

The mountain work was laid out around the 410 m city. Three changes fit it to the 280 m first wall:

- **Rear slope.** Beside the level ends, the hill module's envelope now follows circles one to six, as the 3019.14 terrain did (`hill.cone_height`). Further round it returns to the 410 m profile. The apron flattening, the slope beside the outer wall and the shoulder's fade now use the new wall radius (`CLEARING`, 322 m) instead of 411–452 m.
- **Front apron.** In front of the outer wall the plain stays open. The hill's relief and the Hallows spur now fall to it within about 45–60 m of the line of the level ends. Without this, the spur's lower cliffs spread up to 80 m along the outside of the north-west first wall.
- **Spur beside the level ends.** Below its level top, the spur's cliffs and scree now meet the level ends at the circles' slope and climb from there at about 1.8 : 1. Without this, they stood 30–100 m above the first three circles and ended in flat vertical faces along the line of the level ends. The Silent Street, the tomb plinths, the bridge and the spur's top are unchanged.

The terrain knoll that 3019.14 added under the old Hallows terrace is removed; the mountain branch's spur replaces it. Both copper materials are kept: `patina` on the circles' domes and `verdigris` on the tombs.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 39 passed: the 32 circles checks and the 7 mountain checks. The first-circle terrain check now also requires an open apron beside the outer wall, except within 60 m of the level ends | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 38 passed in five files, against the rebuilt collision index | `npm test` |
| Chrome scenarios | 9 passed against the development server | `npm run test:browser` |
| Production build served from `dist/` | Passed at `/` and `/exhibits/minas-tirith/`: scene and collision index ready, flight available, WebGL fallback shown, no external requests or page errors | `node scripts/check-production.mjs` |
| Chrome visual inspection | Mountain cameras `weta-north`, `weta-south`, `bridge`, `hallows`, `rear` and `pelennor`, and circles cameras `film`, `weta` and `oblique`. Three close cameras show where the spur meets the north-west level ends, before and after the last terrain change. No page or console errors | [Merged views](comparisons/merge/merged-views.jpg), [spur junction](comparisons/merge/spur-junction-before-after.jpg) |
| Delivery | Initial GLBs 13,339,828 bytes, against 12,786,356 for the 3019.14 circles and 14,151,552 for the mountain branch's 3019.15. Nearby terrain 1,765,216 bytes. Collision index 6,488,253 bytes, with 654,277 triangles and 131,071 BVH nodes. 580 houses, 19 square towers, 2,106 landscape trees and 494 actors. `dist/` is 51,195,179 bytes in 61 files | [Asset sizes](validation/asset-sizes.json), [collision index](validation/collision-index.json) |
| Performance | Not re-measured. The 4 m hill terrain adds terrain triangles to the circles build | — |

Limits: the spur, ravine and bridge keep their positions from the mountain branch; only the ground below the spur's top was reshaped. With the smaller circles, the spur's north-eastern cliffs stand about 45 m from the end of the first wall, where the 410 m city had its lower circles. The slope between them is smoother than the rest of the hill. The rock prow's flat flank, visible from the east, is unchanged from 3019.14.

## Circles one to five — 10 December 2026

Geometry revision **3019.14** rebuilds the first five circles, their walls, gates, ramps, stairs, streets and houses. It also rebuilds the sixth wall and its gate, which the fifth-circle ramp reaches. The [reference specification](REFERENCE-SPECIFICATION.md#circles-one-to-five) maps each change to its evidence. The new [circles module](../assets/source/circles.py) holds the layout and geometry.

- **Proportions.** The first wall moves from 410 m to 280 m. Diameter to court height was 3.84 : 1; it is now 2.62 : 1. The film arrival frame measures about 1.8–1.9 : 1 and the Wētā front photograph about 2.1 : 1.
- **Gates and prow.** The gates follow Book V.1: the second gate faces half south, the third half north, and so on. The prow now stops at the second wall, so the first circle is undivided and five tunnels remain.
- **Ramps.** They hug the face of the wall they climb instead of crossing the terrace below.
- **Stairs.** Paired flights climb each tier wall to a postern, and short flights rise to every wall walk.
- **Walls.** They gain buttress turrets, pilasters, corbel tables, casement windows, square towers on the first wall, and domed round towers.
- **Gatehouses.** Gates two to six become twin-towered gatehouses with open doors. The Great Gate loses its slate cones.
- **Houses.** They are now terraced rows backing onto the walls, built from modular kits: 2–6 storeys, mostly flat roofs, low lead hips and small grey-green domes.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 32 passed. New checks: the book's gate sides; the prow divides circles 2–6 but not the first; each ramp keeps its inner edge on the wall face and its parapet on the terrace, rises from one circle to the next and stays under 19% grade; stairs and wall-walk flights stay clear of ramps, towers, gates and posterns; houses stay on their terrace, outside every reservation, and keep the street open; wall towers stand in the inner rows. Updated for the new layout: streets, the main route (monotonic, up each ramp and through each gate on its axis), market stalls, sentries clear of round towers, house footprints | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 37 passed in five files. The seven gate passages, five prow tunnels, every saved viewpoint (including the new `approach` and `paved-way`), square towers, standing figures, the Citadel route and the revised benchmark route all pass against the rebuilt collision index | `npm test` |
| Chrome scenarios | 9 passed against the development server, with the Great Gate fly-through and wall-contact checks moved to the new first wall | `npm run test:browser` |
| Chrome visual inspection | 14 fixed cameras for the circles, and before/after pairs from the 3019.13 build at identical poses; no page or console errors | [Before/after](comparisons/circles/circles-before-after.jpg), [reference bearings](comparisons/circles/circles-references.jpg), [gate and street](comparisons/circles/circles-close-before-after.jpg), `node scripts/capture-circles.mjs <folder>` |
| Headless Chrome route, 2560 × 1440, Balanced, production builds, alternating A/B | 3019.13: 59.32 and 59.19 mean FPS, slowest one-second windows 47 and 45 FPS, longest frames 99.9 and 100 ms. 3019.14: 59.84 and 59.96 mean FPS, 57 and 58 FPS, 50 and 33.4 ms | [Runs](validation/iterations/3019.14/), files `ab-…` |

**Workload on the route** peaks at 850 draw calls and 8,005,048 triangles, against 785 and 15,199,127 for 3019.13.

**Delivery sizes**

| | 3019.13 | 3019.14 |
| --- | ---: | ---: |
| Four initial GLBs (bytes) | 13,599,252 | 12,786,356 |
| `structure.glb` (bytes) | 4,689,064 | 7,037,412 |
| `city-distant.glb` (bytes) | 4,594,900 | 1,556,188 |
| Twelve high-detail district files (bytes) | 78,516,684 | 19,703,840 |
| Collision triangles | 841,030 | 555,562 |
| Gzip collision index (bytes) | 8,229,399 | 5,669,379 |
| `dist/` | 116,001,767 bytes in 61 files | 48,605,275 bytes in 61 files |

`structure.glb` grows because the walls, gatehouses, ramps, stairs and wall towers carry the new detail. `city-distant.glb` and the district files shrink because the terraced kits are leaner than the 3019.12 houses.

**Counts:** 580 houses (551 before) from 551 distinct modular kits, 19 square wall towers (29 free-standing towers before), 494 actors and `population.json` at 198,610 bytes.

**Benchmark caveats**

- The load average was 4–9, much quieter than the 3019.13 session.
- Each revision flew its own built-in route. The 3019.14 route is redrawn for the smaller city and enters the Great Gate at X=280, so this is a comparison of revisions, not a same-path geometry A/B.
- Medians are capped at 59.88 FPS by vsync in both builds.

**Limits**

- *Proportions.* The fit keeps the sixth circle (134 m) and the Citadel (86 m), so the city remains wider than the film and collectible silhouettes. Matching them fully would require shrinking the Citadel too.
- *Ramps.* The upper ramps are steep: 13.9%, 15.8% and 18.1% for gates four to six. They are built as stepped ramps (cordonata). Ramp grades, gate angles, the stair pairs, posterns, wall-walk flights, square towers, the market square and every house kit are reconstruction.
- *Houses.* Their fronts vary in width, storeys, set-back, ground floor, balcony, loggia and roof, but they remain procedural and exterior-only. There are no arches over streets.
- *Wall motif.* The Wētā wall faces show a strong zigzag band under the parapets. The corbel tables suggest it at close range but read weakly from a distance.
- *Rath Dínen.* It was hidden behind the larger city and is now visible from the east, so a terrain knoll was added under its terrace.
- *Gallery.* The September captures in `docs/comparisons/` (3019.10) were not regenerated.
- *Browsers.* No Firefox, Safari or native-window run was made.

## Shoulder behind the city (mountain branch 3019.15) — 10 December 2026

Geometry revision **3019.15** turns the palace ridge into the crest of a broad shoulder on its south side. The shoulder rises to its own summit with a saddle behind it. The two nearest buttresses now end differently, crests break into knolls, and rock follows the steep faces. The hall contact, the ridge nose, Rath Dínen and the bridge are unchanged. The [terrain notes](TERRAIN-REFERENCES.md#revision-301915-the-shoulder-behind-the-city) describe the changes, and the [comparison sheet](comparisons/shoulder-comparison.jpg) uses fixed cameras from `scripts/capture-mountain.mjs`.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 35 passed. The backdrop check now expects the ground to rise west to the shoulder's summit, dip at least 60 m to a saddle (about 100 m as built) and climb to Mindolluin. New checks: (1) south of the ridge the ground stays within 75 m of its edge, while the Hallows cliff on the north still drops more than 110 m; (2) the inland crest is broken, while the crest behind the hall and the ground east of X=−170 are unchanged; (3) the nearest spur runs low to the plain south of the city, and the next ends in a high nose | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 38 passed in five files, unchanged | `npm test` |
| Chrome scenarios | 9 passed against the development server | `npm run test:browser` |
| Production build served from `dist/` | Passed at `/` and `/exhibits/minas-tirith/`: scene and collision index ready, flight available, WebGL fallback shown, no external requests or page errors | `node scripts/check-production.mjs` |
| Chrome visual inspection | Before and after: Pelennor, arrival, Mindolluin, clay arrival and Mindolluin, south patch edge, Wētā south. Checked, unchanged except for the new shoulder rock: palace, Hallows, bridge, south and rear ridge views. In the 145 m terrain shown before the 24 m terrain arrives, the buried part of the palace ridge no longer shows through. No page or console errors | [Comparison sheet](comparisons/shoulder-comparison.jpg), [captures and cameras](comparisons/shoulder/captures.json) |
| Delivery | Initial GLBs 14,151,552 bytes (14,134,204 in 3019.14). Nearby terrain 1,761,712 bytes (+35,212). Collision index 9,018,435 bytes, 939,745 triangles (939,665 before). The landscape trees follow the new ground: 2,106 instead of 2,102 | [Asset sizes](validation/asset-sizes.json), [collision index](validation/collision-index.json) |
| Performance | Not re-measured. Terrain triangle counts are unchanged, since both grids keep their spacing. The terrain shader gains a few noise lookups per fragment | — |

Limits: behind the hall the nose still shows a face of about 80–100 m above the hill, as designed in 3019.14. The 145 m terrain on screen for the first second after loading is coarser than the 24 m terrain, so the skyline still changes slightly when the detailed terrain arrives. The summit, saddle and buttress ends are reconstruction, not a survey.

## Hill of Guard and Rath Dínen (mountain branch 3019.14) — 10 December 2026

Geometry revision **3019.14** adds a 4 m terrain patch behind the city, Rath Dínen on a rock spur with a four-arched bridge from Fen Hollen, and a fractured palace buttress; it keeps the 3019.13 Citadel. The [terrain notes](TERRAIN-REFERENCES.md) describe the changes, and the [comparison sheet](comparisons/rath-dinen-comparison.jpg) uses fixed cameras from `scripts/capture-mountain.mjs`.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 32 passed. New: the 4 m patch meets the 24 m terrain exactly on all four edges; the bridge deck clears the ground from Fen Hollen to the knoll, every arch is open and one stands more than 50 m above the ravine; the Silent Street and every tomb plinth are level; the spur falls more than 80 m to the plain on the north | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 38 passed in five files. New: a flight sphere passes beneath an arch of the bridge 60 m above the ravine floor and is stopped at the adjacent pier. The palace-roof check now expects flight above the roof to be turned up the leaning rock, never entering it, instead of stopping at the rear wall | `npm test` |
| Chrome scenarios | 9 passed against the development server. In the first full run the unchanged Great Gate flight scenario failed once; it passed on its own and in a second full run | `npm run test:browser` |
| Production build served from `dist/` | Passed: scene and collision index ready, flight available, WebGL fallback shown, no external requests or page errors | `node scripts/check-production.mjs` |
| Delivery | Initial GLBs 14,134,204 bytes (13,599,252 in 3019.13). Collision index 9,019,919 bytes, 939,665 triangles. Nearby terrain 1.66 MiB | [Asset sizes](validation/asset-sizes.json), [collision index](validation/collision-index.json) |
| Performance | Not re-measured. The machine was under load from other work, as for 3019.13 | — |

## Citadel revision — 9 December 2026

Geometry revision **3019.13** rebuilds the seventh level against the Citadel description supplied with the request; the [reference specification](REFERENCE-SPECIFICATION.md#the-citadel-seventh-level) maps each element to its evidence. A new [Citadel module](../assets/source/citadel.py) adds the carved entrance in the prow's south flank, a lamp-lit vaulted tunnel and open cutting up to an east-facing Seventh Gate, seven wall towers, a crenellated battlement and processional way along the prow, and rebuilt Merethrond and King's House, plus guard quarters, an armoury and vault stair-houses. The White Tower gains face lancets, corner ribs, flying buttresses, a gallery, an open lantern and silver crown bands. The fountain gains a tiered bowl and a water curtain. Before this revision the sixth-circle ramp ran into blank rock: the Citadel had no reachable entrance.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 28 passed. New: the seventh ramp is continuous and never descends, meets the portal and the gate exactly, keeps its vault under the deck, both walls inside the prow and its floor above the sixth-circle tunnel, and the rock opening lies behind the frontispiece; seven towers clear the wall walk, prow, ramp, Houses of Healing and sixth-circle towers; the court paving stays inside the wall. The standing-figure count now includes the four Citadel guards | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 37 passed in five files. New: a 1.15 m flight sphere follows the soldiers' route from below the portal, through the tunnel, the cutting and the Seventh Gate to the fountain with under 0.12 m obstruction; the gatehouse towers and the cutting walls block flight; the Citadel guards stand on solid ground. The existing gate-7 passage, six prow tunnels, viewpoint and benchmark-route checks pass unchanged | `npm test` |
| Chrome scenarios | 9 passed against the development server | `npm run test:browser` |
| Chrome visual inspection | 12 fixed close-up cameras captured before and after the change, plus 5 new close-ups and evening captures afterwards; no page or console errors | [Before/after sheet](comparisons/citadel/citadel-before-after.jpg), [captures and cameras](comparisons/citadel/captures.json), `node scripts/capture-citadel.mjs <folder>` |
| Headless Chrome route, 2560 × 1440, Balanced, production build | 3019.13: 59.19, 58.08, 57.86 and 54.36 mean FPS in four consecutive runs. Back-to-back A/B under identical load, same bundle: 3019.12 55.30 and 56.82, 3019.13 57.34 and 56.82 mean FPS | [Runs](validation/iterations/3019.13/), files `benchmark-…` and `ab-…` |

Workload on the route peaks at 785 draw calls and 15,199,127 triangles, against 749 and 15,116,294 for 3019.12. The four initial GLBs grew from 12,954,448 to 13,599,252 bytes (+5.0%): `landmarks.glb` went from 1,972,076 to 2,650,892 bytes. The collision mesh has 841,030 triangles (813,771 before) and the gzip index is 8,229,399 bytes. `population.json` is 211,071 bytes for 494 actors, and `dist/` is 116,001,767 bytes in 61 files. House, free-standing-tower, planting and horse layouts are byte-identical to 3019.12.

The benchmark was not controlled. The machine was running unrelated builds throughout (load average above 350), and each successive run was slower on unchanged content. The 3019.12 record of 59.3 FPS mean was taken on a quieter machine, so it is not comparable with these numbers. Long frames fall at the same route times in both revisions (about 4–6 s, 9.5 s, 23 s, 27 s and 31–34 s). These are district-streaming points, not the Citadel segment. Within this noise the A/B shows no measurable difference. A quiet-machine rerun is still needed for a figure comparable with earlier revisions.

Limits: everything above the court is exterior; the throne hall, vaults, guard quarters and tunnel beyond the modeled vault are not furnished interiors, and the vault stair-houses end at dark doorways. The seven-star reliefs on the entrance and gate are low-contrast white on white and barely read beyond close range. The book's dead tree "drooping over the pool" is not reproduced, because the existing layout keeps the basin beside the plinth. The entrance faces its ramp (south); only the Seventh Gate faces east. Seven wall towers come from the supplied summary, not from Tolkien's text. No Firefox, Safari or native-window run was made for this revision.

## Higher-fidelity city revision — 18 November 2026

Geometry revision **3019.12** rebuilds the close architecture and adds a living city, following a request for a far more detailed model and the four reference images supplied with it (described in the [reference specification](REFERENCE-SPECIFICATION.md)). A reusable [architecture module](../assets/source/architecture.py) provides fourteen house kits (arched window reveals with keystones, dormers, oriel bays, corner turrets, chimneys, eaves and crow-stepped, domed, flat or cupola roofs), a stepped-gable Tower Hall with twin lantern towers and an arcaded gallery, a Court of the Fountain with four quadrant lawns, and a Great Gate with capped flanking towers, open bronze-banded doors, king statues, banners and a White Tree relief. The walls gain round towers under domes, battlements or tapered caps, a corbel course and arrow loops; 29 free-standing towers stand in the courtyards between houses; streets gain lamps and benches, and the third circle gains nine market stalls; the mountains gain multi-scale ridges and gullies. A deterministic [population layer](../assets/source/population.py) adds 490 instanced actors — residents, a trader behind each stall with shoppers before it, sentries on the wall walks, guards at the Great Gate and around the White Tree, soldiers, children, dogs, farmers, riders, horse-drawn carts, paddock horses, cattle, goats and bird flocks — on reconstructed streets, ramps, wall walks, the east road, farm tracks and pasture. The 64 herd horses remain modeled in the vegetation asset and are not repeated as actors. A roadside stable with a paddock, seven beacon towers, two causeway forts, a Harlond quay and a broken Osgiliath bridge were added to the regional landscape.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | `npm run build` |
| Geometry constraints | 25 passed. New checks cover population paths (streets on their rings, the main route on each ramp, farm tracks on the terrain), the 14-kit footprint range, free-standing tower clearance from houses, streets, ramps and gates, sentries standing on the wall-walk surface clear of gates and the prow, livestock clear of the modeled herd, farms, trees and roads, and the siting of the stable, forts and market stalls | `python3 tests/test_geometry.py` |
| Unit and exported-flight checks | 35 passed in five files. New checks cover instanced actors, the optional population entry in the manifest, flight being blocked by every free-standing tower and by the stable, and standing figures and street walkers resting on solid ground in open space. The tower check failed against the earlier collision index and passes now that each tower has a collision shaft | `npm test` |
| Chrome scenarios | 9 passed against the production build served by `vite preview`. The list reporter was used, so the September JSON report was not regenerated | `npm run test:browser` |
| Chrome visual inspection | 12 fixed captures: eleven daylight views and one evening view; zero recorded page or console errors; all 14 actor kits present | [Camera metadata](../output/playwright/detail-captures.json), [Tower Hall](../output/playwright/detail-tower-hall.png), [White Tree guards](../output/playwright/detail-tree-guards.png), [prow and court](../output/playwright/detail-prow.png), [Great Gate](../output/playwright/detail-gate.png), [market](../output/playwright/detail-market.png), [walls](../output/playwright/detail-walls.png), [stables](../output/playwright/detail-stables.png) |
| Headless Chrome route, 2560 × 1440, Balanced | 59.32 and 59.44 mean FPS; 49 FPS in the slowest ≈1 s window of each run; longest frame 83.3 ms in each | [First route](validation/iterations/3019.12/benchmark-chrome-balanced-headless-1.json), [repeat](validation/iterations/3019.12/benchmark-chrome-balanced-headless-2.json) |

Fixed constraints were kept and rechecked: seven ascending circles, alternating gates, the 213.36 m court and 304.8 m tower pinnacle, the White Tree's position, the palace rear and cliff contact, all seven gate openings, all six prow tunnels, every saved viewpoint and the benchmark route. Wall towers, the gate towers and statues, the Tower Hall and the court lawns belong to collision through their wall and landmark meshes; each free-standing tower has a plain collision shaft and the stable has plain collision massing. Trebuchets, lamps, benches, market stalls and props, the paddock rails, the beacons, forts, quay and broken bridge, and all population actors are visual only: the camera passes through them.

Current delivery: 551 houses from 14 kits, 29 free-standing towers, 2,102 landscape trees, 64 modeled herd horses, 490 actors, 813,771 collision triangles, 7,965,848 bytes for the compressed collision index, 12,954,448 bytes for the four initial scene GLBs, 205,053 bytes for `population.json` and 114,941,329 bytes in 61 files for `dist/`. The route peaked at 749 draw calls and 15,116,294 drawn triangles, against 634 and 14,758,760 recorded for revision 3019.10. The 99th-percentile frame time was 16.8 ms in both headless runs; 10 and 8 frames exceeded 33.4 ms, so occasional streaming stalls remain. Both runs were recorded in one page session, the second with districts already cached. These figures are not a controlled comparison with the earlier native-window runs.

Limits: the request asked for roughly five times the detail, and no such ratio was measured. The four initial GLBs grew by about 29% in bytes and `dist/` by about 9%; the added geometry is ornament on houses, walls, towers, the gate and the citadel. Houses still recur from fourteen kits on regular rings, districts beyond roughly 210 m in Balanced quality use simpler massing, and the figures are built from boxes: they read as people, riders and animals at street distance but are not character models. Actors do not avoid one another or the camera, stalls and lamps have no collision, and only the third circle has a market. Ornament, actor placement and the regional landmark forms are reconstruction. No Firefox, Safari or native-window benchmark was run for this revision.

## Current mountain revision — 5 October 2026

Geometry revision **3019.11** updates the mountain placement, ridge shapes and rock shading described in the [terrain reference notes](TERRAIN-REFERENCES.md). The source and compressed runtime geometry, dependent planting, flight collision mesh/index and `dist/` were rebuilt together.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and production build | Passed | [Build log](validation/terrain-production-build.log) |
| Geometry constraints | 18 passed, including palace contact, buried western cap, Hallows clearance, terrain seams and grounded planting | [Geometry log](validation/terrain-geometry-tests.log) |
| Unit and exported flight checks | 30 passed in four files | [Unit log](validation/terrain-unit-tests.log) |
| Chrome visual inspection | 11 fixed captures: nine daylight views and two evening views; zero recorded page or console errors | [Camera metadata](../output/playwright/terrain-captures.json), [arrival comparison](../output/playwright/terrain-comparison.jpg) |
| Delivery consistency | All 56 public files match the production copies | [Revision audit](validation/terrain-validation.json) |

The range now runs west-northwest from Mindolluin, with unequal descending buttresses and an open northern approach. The palace connection and Hallows remain exposed in their close views. The corrected rock shading avoids the speckled ridge artifacts found during the first visual pass. A wider **Mindolluin** viewpoint shows the overall terrain placement.

Current delivery: 2,108 landscape trees, 688,956 collision triangles, 7,136,523 bytes for the compressed collision index, 10,015,396 bytes for the four initial scene GLBs, and 105,483,759 bytes for `dist/`. Exact terrain elevations remain reconstructed; no new Firefox/Safari coverage or performance benchmark is claimed for this terrain revision.

## Earlier full acceptance record — 25 September 2026

The remainder of this document records geometry revision **3019.10**. Its Chrome and Firefox checks used the production `dist/` build, served locally over HTTP. Safari's manual observations cover revision **3019.7** and are explicitly narrower in scope.

The shadow-update optimization and rebuilt production bundle from **5 October 2026** are documented in the [performance improvement plan](PERFORMANCE-IMPROVEMENT-PLAN.md). The checks and bundle hashes below describe the September build; the October build completed TypeScript and Vite compilation, and its matched headless performance runs are recorded in that plan.

This delivery is a working, original procedural reconstruction. It is not a photogrammetric model or a faithful reproduction of every film elevation. The functional checks below pass; the visual differences and incomplete Safari coverage remain part of the acceptance record.

At 1440p, native Chrome averaged **59.68 FPS**, with **49.00 FPS** in its slowest approximately one-second window. Native Firefox averaged **59.89 FPS**, with **56.00 FPS** in its slowest window. These runs approach the 60 FPS target and exceed the 30 FPS minimum over those windows; occasional individual frames take longer.

## Automated checks

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and Vite production build | Passed | [Build log](validation/production-build.log) |
| Vitest | 30 passed, four files | [Unit test log](validation/unit-tests.log) |
| Python geometry checks | 18 passed | [Geometry test log](validation/geometry-tests.log) |
| Chrome acceptance scenarios | 9 passed | [Browser log](validation/chrome-tests.log), [JSON report](validation/chrome-tests.json) |
| Firefox native checks | 10 passed, including performance recording | [Firefox report](validation/firefox-tests.json) |
| Root and nested static deployment | Both passed | [Production report](validation/production-tests.json) |
| Fixed camera captures | 25 completed, zero recorded page errors | [Comparison gallery](comparisons/index.html) |
| Delivery integrity | All 56 public files match `dist/`; local documentation links resolve | [Delivery audit and build hashes](validation/delivery-audit.json) |

The unit and exported-geometry checks cover:

- Seven ascending levels, alternate intermediate gate offsets, metre units and geographic axes.
- Valid local GLBs, correct manifest byte lengths and preserved UV attributes in every render GLB.
- All seven gate openings and all six tunnels through the prow using the exported collision index.
- Saved camera positions outside collision surfaces, the White Tree and Rammas Echor obstacles, and a 6,000-sample flight through the performance route.
- Swept movement, wall sliding, rapid travel and invalid collision data.
- Nonintersecting ordinary house footprints, outward roof normals, both exposed arch end faces, ground clearance and matching near/far terrain edges.
- Leafless tree geometry, riverbank/channel joins, western-bank Rammas placement and Osgiliath ruins on both banks.
- A closed cliff touching the palace rear up to its roof, the removal of the long flat rear shelf, a rising profile and a western cap buried in Mindolluin; clearance along the northern Hallows terrace; collision against the new face and ridge and passage along the exterior Hallows approach.
- Visible nearby planting; landscape tree roots on the rendered terrain and clear of the city and main roads; collision against an orchard trunk.

These tests establish specific geometric properties. They do not establish that every building, ornament or landscape surface matches the films.

## Browser coverage

| Browser | Version and method | Covered |
| --- | --- | --- |
| Google Chrome | 152.0.7977.85; Playwright with Metal | Scene loading; places; orbit/overhead; keyboard controls; drone flight through the gate and against walls; Escape; focus loss; reset; lighting; resize; preferences; reduced motion; loading errors and retries; benchmark interruption; graphics context loss and reload; WebGL unavailable fallback |
| Mozilla Firefox | 156.0.1; native window through GeckoDriver 0.37.1 | WebGL 2 and assets; places; overhead; lighting; gate flight; Escape; focus loss; reset; reduced motion; resize; performance route; WebGL unavailable fallback |
| Apple Safari | 26.5.2, build 21624.2.5.11.8; manual native interface | Scene rendering; places; pointer capture; Escape; tab focus loss; overhead and reduced motion; lighting/reset; fullscreen/resize; exposed accessible controls |

Chrome failures were injected for an essential GLB, a district GLB, the collision index and four simultaneous surface files. Repeated district failures retain Retry, and simultaneous errors keep their separate recovery actions. The distant district remains visible when refinement fails. Collision failure leaves helicopter navigation available. Graphics context loss exposes a reload action, verified by successful recovery.

Benchmark interruption checks cover hidden tabs, resize, navigation/settings changes and graphics context loss. Interrupted recordings reject instead of exporting partial measurements, and the saved camera is restored.

**Safari limits:** remote automation was disabled. No valid Safari performance recording, sustained WASD/collision sequence or injected loading-failure check was completed. The nine manual observations and observed viewport sizes are in [safari-manual.json](validation/safari-manual.json). Safari consumes the first Escape to dismiss its native pointer-capture banner while that banner is visible; the next Escape releases capture. Full cross-browser acceptance therefore remains incomplete.

## Performance method

Hardware: **Apple M2 Max, 64 GiB unified memory, macOS 26.5.2**. Hardware values were read from this Mac using `sysctl` and `sw_vers`; [hardware record](validation/hardware.json).

- Viewport and render buffer: **2560 × 1440**, rendering scale **1.0**, Balanced quality, daylight.
- A fixed 45-second, 21-waypoint route passes the Great Gate, first-circle streets, dense middle terraces, citadel and overhead view. The first 750 ms are excluded, leaving approximately 44.27 seconds of samples.
- The expanded route in `src/benchmark.ts` is shared by Chrome and Firefox. Revision 3019.7 used a shorter 19-waypoint route, so older results are not substituted for the final measurements.
- Rendering, district streaming and browser scheduling are included. Chrome starts at the arrival view. Firefox is measured after its navigation checks and may retain districts from those visits. These are not cold-network download benchmarks.
- Native pointer and keyboard events are isolated in the benchmark harness during recording; visibility and resize cancellation remain active. The production viewer retains its normal controls and interruption handling.
- Peak counters include all rendering passes. They are drawn-triangle counts, not unique model triangles. Up to 12 districts were resident during the route; residency does not imply they were all simultaneously visible.
- Mean FPS is frame count divided by sampled time. Median FPS is the reciprocal of median frame time. `onePercentLowFps` is the reciprocal of the 99th-percentile frame time, **not** the average of the slowest one percent of frames.
- `minimumOneSecondFps` is the slowest moving window of approximately one second, as implemented by `summarizeFrames` (windows of at least 950 ms). The longest individual frame is reported separately.

### Final route measurements (3019.10)

| Browser / run | Mean FPS | Median FPS | Slowest ≈1 s FPS | Reciprocal p99 FPS | Longest frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome, native window, completed first route | 59.68 | 59.88 | 49.00 | 56.82 | 83.30 ms |
| Firefox, native window, completed route | 59.89 | 60.02 | 56.00 | 56.82 | 50.00 ms |

Raw frame intervals and metadata:

- [Chrome native first route](validation/benchmark-chrome-balanced-headed-1.json)
- [Firefox native route](validation/benchmark-firefox-balanced-headed-1.json)

The final recorded routes reached **634 draw calls**, **14,758,760 drawn triangles** and **12 resident districts** at their respective peaks. The native runs approach the 60 FPS target and meet the 30 FPS minimum over the approximately one-second windows. Individual streaming/scheduling stalls exceed a 33.3 ms frame budget. These short traces do not certify a strict per-frame minimum or every possible view. Performance/High quality, alternative rendering scales and evening lighting were not separately benchmarked. Chrome's benchmark harness requests Metal and GPU acceleration; these results cover that rendering configuration.

Two Chrome repeat attempts were interrupted by a [camera-mode change](validation/iterations/3019.10/chrome-interrupted-repeat.log) and a [hidden tab](validation/iterations/3019.10/chrome-interrupted-hidden.log). Neither partial repeat was accepted. An earlier complete first route measured 59.55 FPS mean / 46.95 FPS in its slowest second; its [raw record](validation/iterations/3019.10/chrome-first-before-interruption.json) is retained. The table uses the later completed first route with native input isolated. No completed warm Chrome repeat is claimed for this revision.

The first Firefox attempt lost its browser window during recording. Its [interruption report](validation/iterations/3019.10/interrupted-firefox-tests.json) is retained; a fresh session completed all ten checks and the flight reported above. The production application's interactive cancellation behavior is unchanged.

### Earlier diagnostic measurements

Revision 3019.9 native Chrome measured 59.57 / 59.59 FPS mean, with 47.95 / 49.96 FPS in its slowest seconds; Firefox measured 58.46 / 39.98. These [Chrome first](validation/iterations/3019.9/benchmark-chrome-balanced-headed-1.json), [Chrome repeat](validation/iterations/3019.9/benchmark-chrome-balanced-headed-2.json) and [Firefox](validation/iterations/3019.9/benchmark-firefox-balanced-headed-1.json) records predate the direct palace contact.

Revision 3019.8 headless Chrome measured 54.40 FPS mean / 30.00 FPS in its slowest second on the first route, and 59.03 / 35.00 on the repeat. These [first](validation/iterations/3019.8/benchmark-chrome-balanced-1.json) and [repeated](validation/iterations/3019.8/benchmark-chrome-balanced-2.json) records predate the mountain and tree update and are not final revision measurements.

Firefox headless on revision 3019.7 measured 13.83 FPS mean and 12.57 FPS over its slowest second. The native browser performed much better. The [headless record](validation/benchmark-firefox-balanced-headless-1.json) is retained, but its different route and mode make it unsuitable as the final native-desktop result. The exact reason for the mode difference was not isolated. Firefox's WebGL renderer string is privacy-sanitized to “Apple M1, or similar”; it is not the actual hardware model.

No Safari benchmark result is available.

## Reference and close-view comparison

The [reference specification](REFERENCE-SPECIFICATION.md) records authority, dimensions and film/book differences. The [gallery](comparisons/index.html) contains the film frame, Wētā supporting photograph and current model views. Camera coordinates, target, field of view, resolution, lighting, quality, revision, source ID and timestamp are retained in the capture JSON files.

The 25 captures comprise three structure views, six landmark views, thirteen final daylight views and three evening views. Structure/landmark stages are reproducible diagnostic render modes of the current revision, not a fabricated chronology of production milestones. A [contact sheet](comparisons/contact-sheet.jpg) provides an overview.

The [palace comparison](comparisons/palace-mountain-comparison.jpg) shows revisions 3019.9 and 3019.10 from the same close camera and crop. The 412.5 m flat shelf behind the hall is replaced by a rising rock face at its rear wall. Close palace, courtyard, overhead, arrival and Hallows views were inspected. The embedded rear windows and buttresses have been removed; the Hallows terrace remains exposed. The exact direct contact is a reconstruction decision, not independently verified film geometry.

The [earlier landscape comparison](comparisons/mountain-and-trees-comparison.jpg) shows revisions 3019.8 and 3019.9. That change joined the far western spur to the mountain and added visible nearby groves, but retained the palace shelf corrected in 3019.10. Exact mountain forms and planting locations remain reconstructed. The [3019.9 capture archive](comparisons/iterations/3019.9/final-captures.json) preserves the preceding evidence.

| Area | Findings | Remaining differences / limits |
| --- | --- | --- |
| Structure: frontal, overhead, oblique | Seven stepped walls, eastern prow, tall citadel and western saddle are visible. The court is 213.36 m and the tower pinnacle 304.8 m above the gate. The flat platform now ends at the citadel and a rising cliff abuts the palace rear. | Equal terrace rises and very regular circular geometry are stronger than in the film reference. The mountain profile and direct palace contact are interpreted. No registered camera match or true overhead reference photograph was available. |
| Gate arrangement and routes | Intermediate gates alternate north/south; seven openings and six prow tunnels pass exported collision checks. Ramps join levels. | Precise angles, tunnel profiles, retaining structures and street routes are reconstructed. The Great Gate's carving, door decoration and flanking figures are simplified. |
| Citadel and White Tree | Tower, court, fountain and a dead, leafless tree are separately authored. The tree uses continuous tapered curved limbs. The rear hall wall meets the cliff at X=−62.5, with rock above the roof; the dedicated palace view makes the join visible. | Tower ornament, halls, court layout and the exact cliff contact are interpretations. The tree is sparser and more stylized than the film prop; the water is a simple surface. |
| Healing and Rath Dínen | Healing precinct occupies the southern sixth circle; hallows occupy the rear northern shoulder with a connected approach. | Plans, garden planting and tomb elevations are inferred. The gardens are restrained and the tombs use repeated forms. |
| Streets, roofs and courtyards | Doors and windows have recesses; roofs, arches, parapets, buttresses and stairs have modeled surfaces. The close gate, alley, healing and court views show readable masonry and paving. | Houses share recurring kits and narrow footprint families. Carved ornament and small props are limited. The inspection samples selected places rather than all 680 buildings. Interiors are opaque exterior boundaries. |
| Surfaces and detail transitions | All render GLBs retain UVs; ordinary buildings and landmarks use common metre-scale maps. Higher detail dissolves over approximately 600 ms while the distant version remains available. | Repeated masonry/roof textures can be recognized at close range. Dither can be visible during replacement; collision uses massing rather than every decorative recess. No comprehensive automatic texture-stretch metric was used. |
| Landscape | Mindolluin is west and now directly adjoins the city's rear; Anduin is east and runs north/south; Osgiliath sits northeast on both banks; Rammas stays west of the river. Farms, roads, orchard rows and groves occupy the Pelennor. Channel banks and terrain boundaries have numerical checks. | Mountain silhouettes and farmland boundaries are conspicuously procedural. Terrain lacks reference-specific erosion and geology. Regional distances, river width and ruin layouts are inferred. |
| Planting | 2,084 instanced landscape trees use broad crowns, pine and cypress variants; 440 lie within 1 km of the city centre. The same arrival view now shows nearby groves and the field views show orchard rows. | Exact species, grove outlines and seasonal foliage are reconstructed. Leaf clusters remain simplified; landscape collision covers trunks, not the complete canopy. |

The final views show no obvious open roof surfaces or missing arch end faces in the sampled locations. Automated normals, footprint and terrain-boundary checks provide additional evidence. This is not an exhaustive surface-by-surface survey, and the remaining visual differences prevent a claim of film-miniature fidelity.

Wētā's photographed collectible is a derivative of the film miniature, not a surveyed production model. Tolkien's c.1948 working map was inspected separately from its draft status; a published Christopher Tolkien map facsimile was not independently obtained. Regional placements are therefore qualitative and the exact model distances remain interpretations.

## Static delivery and asset audit

The production server was checked at both `/` and `/exhibits/minas-tirith/`. Each returned the complete scene with working relative URLs, ready collision data, free-flight capture/release and the WebGL fallback. No external runtime requests or page errors were recorded. The `.gz` collision response was served verbatim without `Content-Encoding`; the gzip signature `[31, 139]` and successful browser decompression were checked. The loader also handles HTTP-decoded responses, but that server configuration was not separately deployed in this check.

| Delivered component | Size / count |
| --- | --- |
| Complete `dist/` | 105,827,946 bytes; 60 files |
| Four initial scene GLBs | 10,043,752 bytes |
| Runtime surface maps | 18 WebP files; 2,600,320 bytes |
| Editable PNG masters | 18 files; 15,152,833 bytes |
| Uncompressed GLB exports | 31 files; 413,912,580 bytes |
| Collision index | 672,236 triangles; 131,071 nodes; 7,300,248 bytes gzip / 29,443,352 bytes decoded |
| Ordinary architecture | 680 houses; 12 districts; medium and high district exports plus the combined distant city |
| Landscape vegetation | 2,084 trees; nine shared tree variants; ten GPU instance nodes including farms |

Geometry recipes, surface generators, layouts and source exports remain editable without Blender. Meshopt compresses delivery geometry. WebP is transfer compression; textures are decoded to ordinary GPU textures, not KTX2/Basis GPU-compressed storage. Reference photos, source exports and development tools are outside `dist/`. Local font, Three.js and Meshoptimizer license notices are included in the production build.

Launch, rebuilding, recapturing and repeatable benchmark commands are in the [README](../README.md). Asset conventions and reconstruction decisions are in [Asset production](ASSET-PRODUCTION.md).
