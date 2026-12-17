# The western walls and the Citadel

Revision 3019.19 shows the city before the siege, with the old White Tree and the Stewards’ white standard. Five new viewpoints appear in **Places**. The links below use the local preview server on port 4173. See [the current source survey](SOURCES-3019.21.md) for subsequent revisions.

## Where the walls end

In “Minas Tirith”, the western slope of the hill meets Mindolluin at a narrow saddle level with the fifth wall. The sixth circle and the Citadel rise above this connection. The road from Fen Hollen crosses the saddle on its way to Rath Dínen. Extending all seven walls to the mountain would put the palace inside the rock and leave no reason for the road to the tombs.

The five lower walls used to stop at the same angle on both sides. In this revision they continue around the hill. The terrace starts at full width and narrows to a service path behind the wall. Plinths, buttresses, towers, parapets and battlements follow the slope. The rock is levelled at the foot of the wall and rises over the crest at the end of each run. See the [northern slope](http://127.0.0.1:4173/?view=west-walls) and [southern slope](http://127.0.0.1:4173/?view=south-walls).

The following lengths are measured in metres along the outside of the modelled walls. Tolkien gives no corresponding dimensions.

| Circle | North extension | South extension |
| --- | ---: | ---: |
| I | 149 | 149 |
| II | 112 | 116 |
| III | 120 | 120 |
| IV | 124 | 138 |
| V | 135 | 116 |

The extensions total 1,279 m. The [junction generator](../assets/source/rear.py) looks for the point at which the terrain covers the back of the wall, the walkway and the outer edge. It tests against the triangles seen at close range. An automated check samples 33 points across each end, measures the cover above the crest and checks for camera collisions. The sixth and seventh circles already closed to the west.

## Changes at the summit

In the [overall view](http://127.0.0.1:4173/?view=palace), east is +X and north is −Z. The court is 213.36 m above the Great Gate and the stone tip of the White Tower another 91.44 m higher. The flagstaff and standard rise above it.

- **White Tower and Hall of the Kings.** The tower formerly stood beside the main hall, with the steps and side arches out of alignment. The axis now passes through the White Tree and fountain, and the tower rises from the roof above the nave. The main block measures about 34.4 × 45 m, excluding its buttresses and portico.
- **[Ceremonial entrance](http://127.0.0.1:4173/?view=high-court).** Three arches on stone columns overlook steps guarded by two porters. The open central doorway leads to a paved passage about 10 m long. Open metal doors frame the second threshold. Free flight allows passage from the steps to the dais.
- **[Tower Hall](http://127.0.0.1:4173/?view=throne).** Dark columns with gilded capitals and stone figures of kings flank the nave. Daylight enters through deep windows in the aisles. Gilded ribs follow the vault. On the high dais an empty throne stands under a canopy shaped like a crowned helm, with a relief of the Tree behind it. The Steward’s black chair stands on the lower step.
- **[King’s House](http://127.0.0.1:4173/?view=kings-house).** The residence moved from the south-east corner by the Citadel gate to the west behind the hall. Its loggia faces the tower. It has outside steps, lamps, a balcony door and window surrounds. Merethrond, the separate feast hall, lies north of the tower. The north wall has guest lodgings, and the south side has a garden and a covered gallery.

The visitor can enter the throne room. The King’s House, Merethrond and ordinary dwellings were modelled from the outside. The spans, statue count, garden, roofs and ornament are interpretations. The written account guides the vault, columns and furniture. The dimensions are model choices.

## Written and visual sources

1. J. R. R. Tolkien, *The Return of the King*, Book V, “Minas Tirith” and “The Siege of Gondor”, and Book VI, chapters 5–6, give the terrain, court, tower height, route to the throne and position of the Steward’s chair. [Hill of Guard](https://tolkiengateway.net/wiki/Hill_of_Guard), [Tower Hall](https://tolkiengateway.net/wiki/Tower_Hall) and [Tower of Ecthelion](https://tolkiengateway.net/wiki/Tower_of_Ecthelion) list the relevant passages.
2. [Tolkien Art Index 441](https://tai.tolkienists.org/tai/441/) identifies the Citadel sketch as Marquette MS. Tolkien 3/8/16/1a. It appears in Wayne G. Hammond and Christina Scull, *The Art of The Lord of the Rings by J.R.R. Tolkien*, 2015, p. 196, figure 154. The catalogue supplies the bibliography. The relative positions come from the account in [Citadel of Gondor](https://tolkiengateway.net/wiki/Citadel_of_Gondor), which cites *Sauron Defeated*, “Many Partings”, p. 67, and the entry on [Merethrond](https://tolkiengateway.net/wiki/Great_Hall_of_Feasts).
3. [Wētā Workshop](https://www.wetanz.com/us/minas-tirith), the [side view](references/weta-002.jpg), [western slope](references/weta-rear.jpg), [front view](references/weta-front.jpg) and [city sketch](references/tolkien-minas-tirith-sketch.jpg) helped assess the outline, relative scale and contrast between limestone and roofs. The book governs the western saddle. The city sketch and the plan of the Citadel are separate works.
4. Earlier views of the [court](comparisons/citadel/court-axis.jpg) and [summit](comparisons/citadel/crown.jpg) predate the separation of the Citadel from the mountain mass.

## Memory and streaming

The detailed housing meshes were divided into 20 sectors, up from 12. The first circle has eight, the second four and the others two each. Base silhouettes remain visible. The viewer loads one detailed sector at a time, cancels distant requests and frees meshes. Balanced allows up to five sectors and 24 MiB of decoded residential geometry. High allows eight and 42 MiB. Low uses the distant meshes. The performance display reports the current figure.

In matching Balanced views, retained residential geometry fell from 75.12 to 18.79 MiB at the Great Gate, from 75.12 to 23.32 MiB at the market and from 74.14 to 23.49 MiB in the first circle street. These figures measure decoded buffers held after the camera settles. They exclude the base city, terrain, figures, textures, temporary copies and GPU memory. Browser memory and frame rate require separate measurements.

A live trial went from the throne room to the Great Gate, market, southern slope and Citadel panorama, then back inside. The residential counter read 18.8 MiB at the gate, 23.3 MiB at the market and 0 MiB on the southern slope. The interior returned on re-entry. Individual observations at 1280 × 720 in Balanced ranged from 22 to 27 fps. No equivalent earlier frame-rate run was available.

Furnishings load within 155 m and leave memory beyond 210 m. The gap prevents rapid swapping at the boundary. Direct links to the hall wait for its interior. Free flight uses a separate collision index decompressed in chunks into its working buffer.

The four startup geometry files grew from 13.78 to 15.40 MiB compressed and load in sequence. The [web build](http://127.0.0.1:4173/) has the smaller initial transfer. The single HTML version reads the whole file before decoding objects in stages.

[Measurements for 29 views](validation/streaming-3019.19.json) · [Housing capacity](HOUSING-3019.19.md)
