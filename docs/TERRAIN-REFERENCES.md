# Mountain terrain

The [latest terrain study](DEFENCES-AND-HALLOWS.md#why-the-city-stands-clear-of-the-mountain) covers the glacial basins, beds, talus and contact of the western walls with the cliff. The [longitudinal section](comparisons/defences/mindolluin-section.webp) is drawn directly from the exported city and mountain. It includes the grade from Fen Hollen to the tombs.

## Revision 3019.17: the shoulder behind the Citadel

11 December 2026. The rock behind the Citadel now follows the book instead of the film and the Wētā collectible. ROTK V.1 joins the Hill of Guard to Mindolluin by "the narrow shoulder" that "rose to the height of the fifth wall, was hedged with great ramparts right up to the precipice that overhung its western end". The tombs stand "between the mountain and the tower". VI.5 puts "the precipice that stood behind the City" below Mindolluin's high field. The [reference specification](REFERENCE-SPECIFICATION.md#rath-dínen-fen-hollen-and-the-shoulder) maps each element to its passage.

### Changes

- **The Citadel stands free.** The closed rock mesh that met the Tower Hall's rear wall (revision 3019.10) is gone. So are the Hallows spur, its ravine and the four-arched bridge (3019.14). Behind the Citadel nothing rises above the sixth circle until the mountain.
- **The Hill of Guard.** Behind the level ends the hill meets each terrace at about its own height (`hill.cone_height`, through the circles' mid radii). The broader profile of the old 410 m city is gone. Rock relief still breaks the slope.
- **One ridge for the whole way** (`hill.lane_e`, `hill.ridge_e`, `hill.shoulder_height`). The way runs along a narrow crest, like the walled way along the sea ridge to San Juan de Gaztelugatxe. The rock is level only under it, under a small landing before Fen Hollen, under the tomb platforms and under the rock of the Houses. Elsewhere it falls in rock bands near 67°, couloirs and scree near 45°: 10–20 m within 12 m of the road and 40–70 m within 50 m of the street.
  - The first stretch follows the winding road down from the sixth wall in four bends.
  - Past the gatehouse the ridge is level at 150.64 m, the top of the fifth wall, and wanders 5 m either side of the axis.
- **Mindolluin's flank** (`hill.precipice_cap`, `hill.face_x`). Mindolluin's mass, the 3019.15 shoulder and the ridge (now terrain, `city.ridge_height`) end in a flank whose foot is about 425 m west of the city centre on the axis, about 340 m from the Citadel wall. A rock band near 68° rises about 100 m, and above it a slope near 58° reaches the mountain, ribbed by buttresses and gullies that run down it. Faint ledges come and go. This follows the film still supplied with the request. An earlier pass in this revision made the face near vertical, and the request asked for a natural slope. Rock relief reaches up the flank (`RELIEF_TOP` 820 m). The flank lowers the 3019.15 summit's eastern side; the saddle and the range behind are unchanged.
- **The lower skirts** (`hill.skirts`). East of the flank only a scree apron is left, up to about 90 m high at its foot. It falls toward the Hill of Guard, so a low valley lies on either side of the ridge.
- **The ridge's north feet** are broader (`RIDGE`), since the Hallows spur no longer stands against that flank.

### Visual review

The [comparison sheet](comparisons/hallows-comparison.jpg) shows identical cameras in revision 3019.16, served from a clean worktree of `main`, and in 3019.17. Single captures, including clay renders and the rebuilt prow (`prow-*`), are in [comparisons/hallows](comparisons/hallows/). New cameras in `scripts/capture-mountain.mjs`:

| Camera | View |
| --- | --- |
| `shoulder-north`, `shoulder-south` | Level with the Citadel, from either side, like the side render supplied with the request |
| `fen-hollen` | The door and the winding road from the north-west |
| `street` | Along the Silent Street to the mountain |
| `citadel-rear` | Back from above the ridge to the Citadel |
| `prow-south`, `prow-north`, `prow-tip`, `prow-deck` | The rock prow among the circles |
| `ends-north`, `ends-south` | Where the circles end against the Hill of Guard |

The flank is terrain sampled at 4 m, so it is fluted and ribbed rather than broken into separate blocks, and it cannot overhang. The ridge's top under the 6 m street is narrower than two grid cells, so the street's paving and walls are carried by masonry, and the rock dips slightly under the walls. The distance and the profile are parameters (`PRECIPICE_X`, `face_x`, `STREET_WANDER`, `LANE_AMP`).

## Merged revision 3019.16

11 December 2026. The two mountain revisions below were developed on a parallel branch, where they were numbered 3019.14 and 3019.15. That 3019.14 is not the circles rebuild of the same number. The merged build is revision 3019.16.

With the 280 m first wall, three things change behind and beside the city:
- The rear slope follows circles one to six beside the level ends (`hill.cone_height`).
- The plain in front of the outer wall stays open.
- Below its level top, the Hallows spur meets the level ends at the circles' slope and climbs from there at about 1.8 : 1.

The [validation report](VALIDATION.md#merged-revision--11-december-2026) gives details and checks.

## Revision 3019.15: the shoulder behind the city

10 December 2026. This revision reshapes the mountain directly behind the Citadel and the nearest part of the range. The hall contact, the ridge nose behind the hall, Rath Dínen and the bridge from 3019.14 are kept.

Before this change, the palace ridge stood as a narrow slab in the arrival view. Its south face rose 250–330 m sheer above the slope beside it, its top edge was straight, and it ended against the mountainside in a block. In the wide view the buttresses descended to the plain at similar angles from one apex, so the range looked pleated. The visual target is the [ROTK arrival still](references/film-arrival-amc.jpg): a broad shoulder beside the city, with broken, overlapping ridges behind it.

### Changes

- **A broad shoulder on the side away from the Hallows.** `citadel_shoulder()` in `city.py` raises the ground south of the palace ridge to a broken rock band 10–65 m below the ridge's south edge. The ridge now reads as the rock crest of a shoulder, not a slab standing on the hillside. Inland, the flank reaches farther south and runs into the first foothill. Gullies follow the fall line, with ribs between them, so the flank keeps its relief outside the 4 m hill patch. The shoulder fades out within 170 m of the city walls and east of X=−170. The hall contact, the nose and the north (Hallows) side are therefore unchanged.
- **A summit and a saddle.** The shoulder rises to its own summit, about 795 m high at X=−770. Behind it the ground dips about 100 m to a saddle at X=−1000 before climbing to Mindolluin. Seen from the Pelennor, the city-side shoulder, the ridge behind it and the main face now separate by outline. The palace ridge rises out of the summit's eastern flank instead of ending in a block. West of that point it stays buried, under the saddle as well.
- **A broken crest.** Knolls and saddles of up to about 60 m break the ridge's straight inland crest (`palace_crest_relief()`). Behind the hall the crest keeps its 3019.14 profile.
- **Unequal buttresses.** The nearest spur now leaves the spine east of the summit. It dips to a saddle, rises to a knoll and then runs low and long, as a rounded hogback, to the plain south of the city. The next spur stops high on the mountain in a steep nose. More than about 900 m from the city, knolls and saddles of ±7.5% of the crest height break every crest of the range. Gullies run straight down each flank inside the detailed terrain. A station's optional sixth value in `landforms.py` sets how rounded its crest is.
- **Rock and turf.** Bare rock now follows the steep faces instead of rising with altitude. Turf holds on benches and lower slopes, with darker scrub patches. Scree lies at the foot of steep ground, and bare ground and snow take over high on the mountain.
- **Review aids.** `scripts/capture-mountain.mjs` adds a `pelennor` camera framed like the film still. Two options render the same cameras differently:
  - `MINAS_SHADING=clay` renders everything in plain grey, to judge outlines alone.
  - `MINAS_TERRAIN=low` shows the 145 m terrain that is on screen until the 24 m terrain arrives.

### Visual review

The [comparison sheet](comparisons/shoulder-comparison.jpg) shows identical cameras in 3019.14 and 3019.15: the Pelennor, arrival and Mindolluin views, clay renders of the arrival and wide views, and the south patch edge. Single captures are in [comparisons/shoulder](comparisons/shoulder/).

The result is still procedural terrain. The summit, saddle and buttress ends are an interpretation of the film still, scaled to the model, not a survey. Behind the hall the nose still shows a face of about 80–100 m above the hill, as designed in 3019.14. The 145 m terrain shown for the first second after loading is coarser than the 24 m terrain. The skyline therefore still changes slightly when the detailed terrain arrives, as it did before; the buried part of the palace ridge no longer shows through it.

## Revision 3019.14: the Hill of Guard and Rath Dínen

9 December 2026. This revision reworks the rock directly behind the city, following the Wētā environment's view of the bridge to the Hallows ([brief](references/weta-rath-dinen-brief.jpg), the circled knoll and arches). The palace contact of revision 3019.10, the range layout of 3019.11 and the Citadel of 3019.13 are kept.

| Reference | What it establishes for this revision |
| --- | --- |
| [Wētā Workshop environment](https://www.wetanz.com/us/minas-tirith): [brief](references/weta-rath-dinen-brief.jpg), [oblique](references/weta-oblique.jpg), [front](references/weta-front.jpg) | The Hallows' domed tombs stand on a broken rock ridge beside the Citadel. A tall arched bridge crosses a ravine to a rocky knoll. The rock is fractured, with vertical clefts and moss on its ledges. |
| *The Return of the King*, V.1, V.4 and V.7; [Tolkien Gateway: Mindolluin](https://tolkiengateway.net/wiki/Mindolluin) | The Hallows lie behind the Citadel, in the shadow of Mindolluin, and are reached from the sixth circle through Fen Hollen. The book gives no bridge or spur dimensions. |

### Changes

- **A 4 m terrain patch around the Hill of Guard.** It covers X −574…−20 and Z ±421 and replaces the 24 m grid there. It shares its edge exactly with the coarse terrain. Patchy cliff bands, couloirs, rock ribs and outcrops break up the formerly smooth 33° slope beside the city.
- **Rath Dínen on a rock spur.** The cut terrace with vertical pedestal walls is gone. The spur's rim of pinnacles and its knoll crags frame the Hallows gate. Its faces are 40–75 m cliff bands above scree, cut by buttresses and couloirs, falling to the plain on the north.
- **A four-arched bridge from Fen Hollen.** It replaces the flat walkway over a narrow ravine and follows the established approach line from the sixth-circle wall end. The ravine descends north-west between the spur and the city's flank, and the deepest arch opens about 55 m above its floor.
- **New tombs.** Eight domed tombs with verdigris domes and the porticoed House of the Stewards line the Silent Street.
- **A fractured palace buttress.** Its flanks are cut inward by irregular columns, warped vertical clefts and short ledges, and its crest is notched. The cuts only remove rock, so the hall contact and the clearance beside the Hallows are unchanged.
- **A ridge nose that stays off the hall.** The ridge's nose now matches the Tower Hall and stays behind it ([comparison](comparisons/palace-nose-comparison.jpg)). The front crest is lowered from 279 m to 271 m and leans back above the roof, starting about 16 m behind the rear wall. Beside the hall the rock steps down below the eaves to a low bench, set back from the rear wall. The rock remains flush with the rear wall across the hall's width and below its roof.
- **Paler rock near the city.** Rock near the city shades paler, like the stone the city is built from, and fades into the darker range uphill. Moss holds on ledges and on the tops of blocks.
- **Updated Rath Dínen view.** **Places → Rath Dínen** (`?view=hallows`) now frames the bridge and the Silent Street.

`assets/source/hill.py` contains the spur outline, ravine path, bridge spans and tomb layout; `city.py` samples the patch.

### Visual review

`scripts/capture-mountain.mjs` captures fixed cameras for this area. They include `weta-south` and `weta-north`, which approximate the collectible's photographs, plus `bridge`, `hallows`, `rear`, `arrival`, `mindolluin`, `palace` and two patch-edge views. The [comparison sheet](comparisons/rath-dinen-comparison.jpg) shows identical cameras in revision 3019.12 and in 3019.14, which also contains the 3019.13 Citadel. Single captures are in [comparisons/mountain](comparisons/mountain/).

The result is still procedural terrain. The spur, ravine, bridge spans and tombs are an interpretation of the collectible and film, scaled to the model; none is a measured survey. The palace buttress's north face is in shade under the default sun, so its clefts read mainly at its edges and in evening light.

## Revision 3019.11

5 October 2026. The range placement follows Tolkien's geography; the ridge shapes and exposed rock take their visual cues from the arrival at Minas Tirith in *The Return of the King*. Heights and individual ridge coordinates remain an authored reconstruction.

## References inspected

| Reference | What it establishes for this revision |
| --- | --- |
| [ROTK arrival still, AMC](https://www.amctheatres.com/movies/lord-of-the-rings-return-of-the-king-2024-76432), saved as [film-arrival-amc.jpg](references/film-arrival-amc.jpg) | Long, overlapping mountain buttresses; broken crests; steep grey rock divided by gullies; vegetation on the lower slopes. The main mountain extends beyond the frame, so the still does not establish its summit elevation. |
| [Tolkien Estate, Map of Rohan, Gondor and Mordor](https://www.tolkienestate.com/painting/maps/), [local image](references/tolkien-gondor-original.jpg) | The White Mountains approach the city from the west and northwest. The Anduin valley remains east of the city, with the separate north–south barrier of Ephel Duath farther east. This is Tolkien's working map, later redrawn for publication by Christopher Tolkien. |
| [J.R.R. Tolkien, unfinished Minas Tirith drawing](https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Minas_Tirith.jpg), [local image](references/tolkien-minas-tirith-sketch.jpg) | An original study of the terraced city. Its incomplete, tightly cropped mountain background does not establish a detailed terrain profile; no summit dimensions are inferred from it. |
| [Wētā Workshop environment photographs](https://www.wetanz.com/us/minas-tirith), including [the rear view](references/weta-rear.jpg) | The city and rock attachment at close range. The collectible's cut-off base does not define the extent of the mountain range. |
| *The Return of the King*, V.1 and VI.5; [source-linked Mindolluin description](https://tolkiengateway.net/wiki/Mindolluin) | The city projects from the eastern side of Mindolluin, with high glens and snow above it. The book's fifth-wall saddle and the existing model's direct palace contact are distinct interpretations. This revision retains the requested palace contact. |

The film image and Tolkien drawings are private study references in `docs/references`, outside the runtime assets and `dist/`.

## Changes

- Replaced the six isolated, radially fluted mountain masses with a connected crest running west-northwest from Mindolluin. Removed the tall isolated masses beside the northern and southern approaches.
- Moved the principal summit control 900 m west and 240 m north, to X=−2250, Z=−460. Its nominal crest is 2140 m before surface deformation; this is a modeling parameter, not a published height.
- Added unequal descending buttresses, saddles, incised flanks and branching valleys. Ridge widths differ on each side, and the foot of each slope flattens into the plain.
- Extended the buried end of the palace buttress west to X=−1080 and reshaped its crest to join the new mountain. The hall contact and exposed northern Hallows approach retain their established positions.
- Replaced the eastern mountains' repeated wave profile with an irregular north–south ridge beyond Anduin.
- Added darker rock, restrained bedding, relief in world coordinates, and broken snow patches on the highest, gentler slopes. The nearby and distant terrain retain their existing 24 m and 145 m mesh spacing.
- Rebuilt the landscape, dependent planting, landmarks, structure, flight collision mesh and compressed collision index. Tree roots sample the revised ground surface.
- Added **Places → Mindolluin**, a wider view showing the city and range together.

`assets/source/landforms.py` contains the editable ridge paths. Each station is `[east, south, nominal crest elevation, left foot width, right foot width]`. The manifest records crest positions as `[east, south, nominal crest elevation]`; camera positions continue to use `[east, up, south]`.

## Visual review

The fixed arrival, frontal, palace, Hallows, overhead and river cameras support comparisons with the preceding revision. Captures and camera metadata are in `output/playwright/`. The new [Mindolluin view](../output/playwright/terrain-mindolluin.png) shows the overall placement, and the [arrival comparison](../output/playwright/terrain-comparison.jpg) uses the same camera before and after the change.

The result is still procedural terrain. Neither the film still nor Tolkien's map supplies a surveyed heightfield, exact regional distances, or the mountain's unseen elevations.
