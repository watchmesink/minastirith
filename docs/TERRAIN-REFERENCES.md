# Mountain terrain revision 3019.11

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
