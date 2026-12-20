# From the Great Gate to the Hallows

[Interactive comparisons and fitting studies](comparisons/defences/index.html) · [Russian captions](comparisons/defences/index.html?lang=ru)

The first road into Minas Tirith and the last road out of it pose different problems. An approaching traveller should be visible from both flanks of the Great Gate. A visitor to the Hallows should lose sight of the city on the descent, then see the tombs against the mountain. Both journeys informed this reconstruction of the city before the siege.

[![View across the projecting hillside, the western saddle and the seven circles](comparisons/defences/outthrust.webp)](comparisons/defences/outthrust.webp)

Press **G** and choose **From the Great Gate to the Hallows** to follow the route in 3D. Twenty shots run for 86½ seconds. Space holds the action. The square bracket keys move one shot at a time. Leave the tour with Escape to continue exploring from that instant.

In the same menu, search for *The Gate Sentry*, *The Cloth Market*, *The Earthenware Seller*, *The Catch* or *The Winged Helm* to find the five street portraits. **Shift + M** opens the plan. On the sixth circle, select the western arrow to see the winding lane and the two houses at the foot of the precipice. The separate [source audit](SOURCES-3019.21.md) covers the Citadel and the earlier choices of terrace radii.

## What the sources establish

References such as V.1 mean book and chapter of J. R. R. Tolkien’s *The Lord of the Rings*. These chapters are in *The Return of the King*. The descriptions during the siege supply architectural evidence for an earlier, intact city.

| Passage | Visible consequence | Where the reconstruction begins |
| --- | --- | --- |
| V.1, “Minas Tirith”, the arrival from the east and the climb to the Citadel | Seven defended levels, an eastern main gate, alternating approaches to the following gates, a great stone pier crossed through arches, a separate last climb and a high lookout. [Passages collected by Acantharia](https://www.tolkien-study.org/index.php/article-collection/211-minas-thirith-acantharia) | The court is 700 feet or 213.36 m above the entrance. Equal vertical intervals, the angles of the intermediate gates and the spans of the tunnels are modelling choices. |
| V.4, “The Siege of Gondor”, the account of the main wall and the assault on the gate | A very thick and high [City Wall](https://tolkiengateway.net/wiki/City_Wall) with a smooth, dark outer face. The [Great Gate](https://tolkiengateway.net/wiki/Great_Gate_of_Minas_Tirith) has rolling iron and steel doors, steel posts, towers and bastions. | The text gives no plan of those bastions. Here two projecting works flank the two gate towers. The profile of the parapet, roof stores, handrails, stair flights and sentry positions are inferred. |
| V.1, view of the hill and the shoulder, and VI.5, “The Steward and the King”, the climb to the high field | The Hill of Guard projects from Mindolluin. A narrow shoulder connects them at the height of the fifth wall. Its ramparts reach the precipice. The mountain has dark glens and a snow-covered summit. [Geography of Mindolluin](https://tolkiengateway.net/wiki/Mindolluin) | The fifth wall is measured here to its crest. The rock strata, five upland basins, snow line and route to the high field are interpretations. |
| V.4, descent with the attendants, and V.7, “The Pyre of Denethor”, the return to the Hallows | [Fen Hollen](https://tolkiengateway.net/wiki/Fen_Hollen) is a guarded, normally closed door in the west of VI. Beyond it a steep winding way passes walls, balusters, pillars and carved figures. [Rath Dínen](https://tolkiengateway.net/wiki/Rath_Dinen) runs among pale domes and images of the dead. | The four turns, tomb plots, lamp brackets and number of columns are inferred. The additional closed gate at the bottom of the lane follows the [earlier design brief](REFERENCE-SPECIFICATION.md#rath-dínen-fen-hollen-and-the-shoulder). The two chapters establish only the upper door by name. |
| V.4 and V.7, inside and outside the [House of the Stewards](https://tolkiengateway.net/wiki/House_of_the_Stewards) | A separate house under a great dome. A porch and stone steps lead to a door. The vaulted chamber contains rows of carved marble tables, stone pillows and recumbent figures with hands folded. A place near the entrance is vacant. | The open door allows inspection. The six steps, sixteen windows, two rows of five tables, costumes, carvings and floor inlay are conjectural. No personal identities are assigned to the effigies. |

### Drawings and notes

On the October 1944 [Marquette sketch, MS Tolkien 3/2/23/5a](https://tai.tolkienists.org/tai/177/), reproduced on [page 12 of the BnF exhibition selection](https://www.bnf.fr/sites/default/files/2019-08/Fiche%20icono%20Tolkien%2C%20a%20journey%20in%20Middle-earth.pdf#page=5), the rising road changes direction between the walls. The drawing leaves the western saddle out of view. The [Stanburg / Steinborg drawing](references/tolkien-minas-tirith-sketch.jpg) gives a separate study of projecting towers and stepped works. Its lower streets remain sketchy. [Bodleian shelfmark and publication history](https://tai.tolkienists.org/tai/52/)

Christopher Tolkien discusses the development of the city in *The War of the Ring*, Part Three, chapter III, “Minas Tirith”. The [note on the name Othram](https://tolkiengateway.net/wiki/City_Wall) identifies the first wall with the City Wall. The catalogue for the [plan on the typescript, MS Tolkien 3/7/1/4b](https://tai.tolkienists.org/tai/182/), flags a transposition of west and south on its compass. The published directions in V.1 govern the east gate and the western shoulder. The [later Bodleian plan](https://tai.tolkienists.org/tai/404/) is a distinct sheet. These catalogue entries establish provenance. No dimensions were taken from the manuscripts. The new defence works use no film measurements. Some horizontal proportions inherited from the earlier city do reflect screen studies.

## The watch and the road

[![The forecourt between the gate towers and flanking works](comparisons/defences/bastions.webp)](comparisons/defences/bastions.webp)

The two bastions stand 35.25 m along the curtain on either side of the gate axis. Each deck projects about 18.4 m. The existing wall walk opens across the back of each work. This lets the guard move out to the flank without crossing the carriageway. High and low slits widen towards the inside. In the main gatehouse two flights connect the gallery at 25.385 m to the tower roofs at 29.756 m. The lateral doors and service hatches stay shut.

[![Plan and east elevation showing the four sentries, paths across the battlements and both stair flights](comparisons/defences/gate-plan.webp)](comparisons/defences/index.html#gate-plan)

Each green line runs 31.72 m from just outside a closed service door to a sentry. The two sight lines meet on the approach 26 m east of the gate axis. The red arrows mark two flights of 24 steps each. The interior route behind the closed doors is left unspecified. To reproduce the [measurements](validation/gate-3019.21.json) and both language editions of the plate, run `node scripts/gate-plate.mjs`. The [drawing script](../scripts/gate-plate.mjs) takes the guards’ positions from the population and checks the exported stonework at every tread and at intervals of at most 10 cm along the walks.

For practical comparisons, Cadw records twin gate towers, D-shaped projections and high and low loops at [Conwy town walls](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3413) and a continuous walk at [Conwy Castle](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3411&lang=en). These examples help explain how the parts can work together. They supply no evidence that Tolkien modelled Gondor on Conwy.

| [The gallery above the gate](comparisons/defences/gate-gallery.webp) | [A patrol crossing the tower](comparisons/defences/tower-passage.webp) |
| --- | --- |
| ![Steps between the gallery and the tower roofs](comparisons/defences/gate-gallery.webp) | ![A guard seen through the vault of a round tower](comparisons/defences/tower-passage.webp) |

At the next five gates the outer parapet now turns across the end of the landing. Each turn protects the edge above the lower circle. The [round towers](../assets/source/defences.py) on the intermediate walks have 2.64 m passages with a springing height of 1.82 m. The patrol eases away from the back of the walk to enter each arch. The [mesh checks](../tests/test_defences.py) trace sight lines through slits, find the tread under every step and test the headroom. The [flight checks](../tests/unit/exported-flight.test.ts) traverse the passages and test the views from the four outer posts. The collision model closes individual slits to a flying body. Rays through the narrow slits use the visible geometry.

## Why the city stands clear of the mountain

[![East–west section through the shoulder, the White Tower, five vaulted streets and the Great Gate](comparisons/defences/mindolluin-section.webp)](comparisons/defences/index.html#mindolluin-section)

The [longitudinal section](validation/shoulder-3019.21.json) looks north from the plane through the Great Gate and the White Tower. West is on the left. The roof of the pier stands level with the court. Five streets cross through it. The uppermost opening has a separate climb above it. At the other end of the drawing, the level of Rath Dínen corresponds to the crest of the fifth wall, 8.4 m above its street. The way from Fen Hollen descends 27.16 m in 165.3 m. Dashes project this whole path onto the drawing. In several places the road bends away from the section plane.

The [section program](../scripts/section.mjs) cuts the detailed meshes at Z = 0 and draws the next 60 m to the north. It pairs intersections with the rock shell to preserve the passage openings. Hatching below the cut indicates supporting mass. The drawing makes no claim about underground strata. The horizontal and vertical scales are identical. Run `node scripts/section.mjs --west` to regenerate both language editions. The [perpendicular section](comparisons/3019.21/section.webp) passes through the same tower.

The neck behind the hill is deliberately narrow. At street height the crest passes between two steep flanks. At its western end there is room for a larger court and two separate enclosures. There the northern parapet reaches the rock at X = −441.5 m and the southern one at X = −427.5 m. Cutting both off at one station left daylight under the masonry. The [abutments](../assets/source/hill.py) now follow the measured surface of each ledge.

[![Rath Dínen, its ramparts and the exposed sides of the shoulder](comparisons/defences/western-ramparts.webp)](comparisons/defences/western-ramparts.webp)

The geology is an analogy. The [British Geological Survey](https://www.bgs.ac.uk/discovering-geology/geological-processes/relief/) describes how the resistance and inclination of beds affect relief. The [Dolomites](https://www.dolomitiunesco.info/en/the-dolomites-unesco-world-heritage-site/outstanding-universal-value/landscape/dolomitic-landscape) offer examples of steep rock faces above debris slopes. The [National Park Service](https://www.nps.gov/subjects/geology/glacial-landforms.htm) illustrates the relation between glacial basins and intervening ridges. Tolkien specifies neither a rock type nor a history of glaciation here.

The [height field](../assets/source/weathering.py) gives each basin a steep headwall and a lower outlet. Water concentrates in gullies. Loose material moves downhill between neighbouring cells and collects on gentler slopes. The final relief drives the [scree mask](../scripts/scree.py), [ground material](../src/renderer/terrain.glsl) and placement of loose stone. The rock beds on the shoulder share their dip with the [exposed plates](../assets/source/strata.py). Tests cover [conservation of debris](../tests/test_weathering.py), [rock contact](../tests/test_strata.py), the protected high field and both ends of the ramparts.

## The road to the Silent Street

[![The descent from Fen Hollen, the Silent Street and two cuts through the House of the Stewards](comparisons/defences/hallows-plan.webp)](comparisons/defences/index.html#hallows-plan)

North is at the top of the plan. Follow the green line west from the sixth wall to the lower gate, then the rust line along the street. The lower drawings use the same scale as each other. The plan cuts the walls 3.45 m above the street. The section looks north through the dome. Its finial reaches 20.24 m above the chamber floor.

The [drawing program](../scripts/hallows-plate.mjs) measures the six rises along the axis of the porch, then reads the width of the doorway and the heights along both rows of tables from the exported stonework. The first table on the right rises 1.04 m above the floor. All nine occupied places reach at least 1.31 m. Run `node scripts/hallows-plate.mjs` to reproduce the [measurements](validation/hallows-3019.21.json) and both language editions of the drawing.

| [The porter of Fen Hollen](comparisons/defences/gate-porter.webp) | [Below the sixth wall](comparisons/defences/silent-way.webp) |
| --- | --- |
| ![A seated keeper and a lantern beside the door](comparisons/defences/gate-porter.webp) | ![The descending stone balustrade facing the tombs](comparisons/defences/silent-way.webp) |

The two closed entrances divide the journey into three visits. Start beside the porter, jump to `silent-way` to follow the lane, then select `hallows` for the street itself. The 165.3 m run drops 27.16 m from the sixth circle to the fifth wall crest at 150.64 m. The [surveyed line](../public/scene-manifest.json) uses 139 stations. Four images stand at the turns and fourteen shafts mark the way. The street continues west between six smaller houses to the two larger ones.

| [Under the dome](comparisons/defences/stewards.webp) | [The stone pillows](comparisons/defences/effigies.webp) |
| --- | --- |
| ![Two rows of tables beneath the open clerestory](comparisons/defences/stewards.webp) | ![The carved head, cloak and folded hands on one of the tables](comparisons/defences/effigies.webp) |

The [House of the Stewards](../assets/source/sepulchres.py) has a continuous interior from the pavement to the inner face of the dome. Six risers lead to the porch. Curved pendentives carry the square room into the round drum. Daylight enters through sixteen openings above the springing. A separate [light volume](../scripts/hall-light.mjs) lets the entrance and high windows illuminate different surfaces. The [tables](../assets/source/monuments.py) use mitred courses, low relief and individual headrests. [Checks on the exported mesh](../tests/test_hallows.py) include the contact of the heads and heels, the vacant table and rays through all sixteen windows.

## People on the street

[![Nine portrait studies in the same daylight](comparisons/defences/inhabitants.webp)](comparisons/defences/index.html#inhabitants)

Book V.1 describes play between the wings of the Old Guesthouse, the street of the lampwrights and the distinction of the Citadel guard. The ball game, stallholders, water drawer, equipment of the other guards and individual clothing are interpretations. The white device on black and winged helmets remain with the Citadel watch.

| [At a lamp shop](comparisons/defences/lamp-shop.webp) | [Drawing water](comparisons/defences/windlass.webp) |
| --- | --- |
| ![A lampwright showing the handle to a customer](comparisons/defences/lamp-shop.webp) | ![The well keeper at the winding gear](comparisons/defences/windlass.webp) |

Thirteen [conversations](../src/conversation.ts) give 37 people alternating turns. The listeners turn towards the current speaker. The [nine near head studies](../src/speech.ts) have separate upper and lower lips that meet again in a pause. A single [leather ball](../src/play.ts) follows a ballistic arc between the lawn and the porch. The two observers follow it from different heights. The [windlass](../src/windlass.ts) moves the crank, hand, rope and bucket together. The same [grip](../src/handheld.ts) supports the shop lantern and sixteen baskets. Thirty-one [porters](../src/cargo.ts) carry bound cloth.

[![The lampwright showing the lit horn lantern after dark](comparisons/defences/lamp-shop-night.webp)](comparisons/defences/index.html#lamp-shop-night)

At dusk the lampwright lights the lantern. Its [wick](../src/handheld.ts) hangs below the grip and swings with the body of the lantern. The brass hood screens the strongest upward rays. The pool fades before the back of the shop. A [pair of night exposures](../tests/browser/depth.spec.ts) switches off just this source to check the light on both people, the counter and the next bay.

The nine portraits share a [single texture](../scripts/face-study.mjs). They combine the three original head studies with [six CC0 busts](../THIRD-PARTY-NOTICES.md#mint). Each has its own pupil centres and lip line. The scale of the head, chin, cheeks and sleeves changes with age and build. Faces recur across the city. Street scenes use different combinations of age, hair, cloth, stance and movement.

These actions are deterministic. People walk scheduled routes and take turns in silent conversations. They have no spoken dialogue or independent pathfinding. The [GPU checks](../tests/browser/steps.spec.ts) read the posed vertices for lips, feet and ball contacts, and [counter checks](../tests/browser/counters.spec.ts) follow both ends of a handle. The [traffic tests](../tests/unit/traffic.test.ts) cover a complete 9,216-second cycle.

### Fitting the headwear

Book V.1 gives the [Guards of the Citadel](https://tolkiengateway.net/wiki/Guard_of_the_Citadel) tall mithril helmets. The long cheek pieces fit close to the face, with carved white seabird wings above them. In this [reconstruction](../src/watchman.ts) the wings spring from the hinges. The skull rises 89 mm higher than that of the city guard before scaling. Polished metal approximates mithril. The precise cuts, fastenings and dimensions are inferred.

Each fitting study shows the same wearer posed on the same road, with the same lens and light, before and after the final adjustment within this iteration. The close camera makes the junctions visible.

| What changed | First fitting | Final fitting |
| --- | --- | --- |
| City guard · The padded cheek pieces close round the temples. The chin strap clears the rolled collar. | ![City guard before fitting](comparisons/defences/fitting-before-guard-c-front.webp) | ![City guard after fitting](comparisons/defences/fitting-guard-c-front.webp) |
| City guard · The strap follows the jaw when he lowers his head. | ![Bowed head before fitting](comparisons/defences/fitting-before-guard-c-bow.webp) | ![Bowed head after fitting](comparisons/defences/fitting-guard-c-bow.webp) |
| Citadel guard · The hinge, cheek piece and roots of the white feathers move with the sloping rim. | ![Citadel guard before fitting](comparisons/defences/fitting-before-citadel-b-side.webp) | ![Citadel guard after fitting](comparisons/defences/fitting-citadel-b-side.webp) |
| Child · The back edge curves over the gathered plait. The peak of the cap is about 7 mm higher than the hair in the posed profile. | ![Child before fitting](comparisons/defences/fitting-before-child-x-side.webp) | ![Child after fitting](comparisons/defences/fitting-child-x-side.webp) |
| Child · Over shorter hair, the rear panels draw in by another 16 mm before scaling. | ![Short hair before fitting](comparisons/defences/fitting-before-child-youth-side.webp) | ![Short hair after fitting](comparisons/defences/fitting-child-youth-side.webp) |
| Linen veil · An under-coif supports the linen across the hairline. The shoulders carry the loose ends. | ![Linen veil before fitting](comparisons/defences/fitting-before-basket-x-front.webp) | ![Linen veil after fitting](comparisons/defences/fitting-basket-x-front.webp) |
| Linen veil in motion · The lower panel follows the hair down to the jaw, then falls back onto the shoulder. | ![Hair coming through the earlier panel when the head turns](comparisons/defences/fitting-before-basket-silver-nod.webp) | ![A wider panel clearing the lock of hair at the same instant](comparisons/defences/fitting-basket-silver-nod.webp) |
| Merchant · The band wraps round the back of the head. The fuller fabric gathers on one side. | ![Merchant before fitting](comparisons/defences/fitting-before-merchant-b-rear.webp) | ![Merchant after fitting](comparisons/defences/fitting-merchant-b-rear.webp) |
| Field worker · A sweatband seats the woven crown. A double turn of the braid binds the brim. | ![Field worker before fitting](comparisons/defences/fitting-before-farmer-c-side.webp) | ![Field worker after fitting](comparisons/defences/fitting-farmer-c-side.webp) |

The [hat blocks](../src/headwear.ts) follow six different head profiles. One block raises the front under a higher brow, another draws the veil in behind the ears. A shorter cut of hair needs less room under the back of a child’s cap than a plait. The [same choice](../tests/unit/life.test.ts) follows the wearer into the simpler mesh seen from a distance. The [GPU check](../tests/browser/headwear.spec.ts) samples the profiles in 32 directions and measures the brow and crown in a frame attached to the eyes. It covers sixteen combinations of head and headdress, including the cart driver and the seated porter. For the two caps and two veils it also casts rays from inside the posed head through every hair vertex above the closed band. This detects a stray tuft that a single section can miss.

The [measurements for each fitting](validation/fittings-3019.21.json) use a local ruler that turns with the head. On both guards the lower front edge stays 27–28 mm above the eye line. The taller crown and white feathers change the silhouette without raising the rim. On the two children the corresponding heights are 37 and 30 mm. Along the rays through the hair, the minimum distance to the outside of the cap is 2.1 mm over the plait and 5.2 mm over the shorter cut. These measurements describe the posed meshes before the final height of the wearer is applied. To repeat the measurements, start the viewer and run the following command on its port.

```sh
MINAS_URL=http://127.0.0.1:5173/ MINAS_HEADWEAR_REPORT=docs/validation/fittings-3019.21.json npx playwright test tests/browser/headwear.spec.ts --reporter=list
```

The open sides of the veil need their own check. In one early fitting the crown cleared the head but a lock came through the linen at the cheek when the wearer turned and bowed. Up to 10 mm of extra cloth on either side of the jaw and a lower turning point let the fabric move with the hair. A second test checks for intersections between the posed triangles of face, hair and open cloth in 152 positions for each of the two wearers. It includes the precise angle of the [oblique portrait](comparisons/defences/index.html#basket-silver-nod).

## Comparing the two builds

The paired views below use High, daylight, a 1,600 × 960 viewport and the same camera and animation time on both sides. The earlier build is `0f530ee`. The [interactive comparison](comparisons/defences/index.html) also places twelve new cameras in that build. Each pair uses the same light preset, including night for the porter and the second visit to the lamp shop. Inside the House of the Stewards the two images stand alone. The older building had no accessible chamber.

| Earlier | Current |
| --- | --- |
| [![Original entrance](comparisons/defences/before-gate.webp)](comparisons/defences/before-gate.webp) | [![Flanked entrance](comparisons/defences/gate.webp)](comparisons/defences/gate.webp) |
| [![Open edge of the landing](comparisons/defences/before-second-gate.webp)](comparisons/defences/before-second-gate.webp) | [![Protected turn at the Second Gate](comparisons/defences/second-gate.webp)](comparisons/defences/second-gate.webp) |
| [![Earlier mountain](comparisons/defences/before-shoulder.webp)](comparisons/defences/before-shoulder.webp) | [![Cliffs behind the city](comparisons/defences/shoulder.webp)](comparisons/defences/shoulder.webp) |
| [![Original shoulder](comparisons/defences/before-fen-hollen.webp)](comparisons/defences/before-fen-hollen.webp) | [![The descent and its new balusters](comparisons/defences/fen-hollen.webp)](comparisons/defences/fen-hollen.webp) |
| [![Original tombs](comparisons/defences/before-hallows.webp)](comparisons/defences/before-hallows.webp) | [![Paved courts and new orders](comparisons/defences/hallows.webp)](comparisons/defences/hallows.webp) |
| [![Original market well](comparisons/defences/before-well.webp)](comparisons/defences/before-well.webp) | [![Working windlass](comparisons/defences/well.webp)](comparisons/defences/well.webp) |
| [![First market](comparisons/defences/before-stalls.webp)](comparisons/defences/before-stalls.webp) | [![Shoppers carrying produce](comparisons/defences/stalls.webp)](comparisons/defences/stalls.webp) |

The [sentry on the flank](comparisons/defences/bastion-watch.webp), [game on the green](comparisons/defences/playing-green.webp) and [porch of the Stewards](comparisons/defences/stewards-porch.webp) are three more views in the city catalogue.
