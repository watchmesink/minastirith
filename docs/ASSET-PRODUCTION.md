# Asset production

> For 3019.21 use the [current build sequence](../README.md#working-on-the-model), [source notes and dimensions](SOURCES-3019.21.md) and [GPU pipeline](RENDERER-3019.21.md). The earlier production notes below document the stages of the project. Regenerate the pavement, light fields, city plan, collision and optimized meshes together after a geometry change.

### Defences, terrain and actors

The initial scene includes `defences.glb` alongside the landscape, structure, courts, landmarks and distant city. The [exporter](../assets/source/city.py) puts the Great Gate, square watch towers and the Hallows in this additional file so that each original GLB stays below 100 MiB. The flanking works and the round towers belong to the continuous curtain in `structure.glb`. Both files contribute to the light and survey passes. Use `npm run assets` to update the interdependent geometry, lighting, paths, plan and index. The partial rebuild below is for local geometry inspection.

The v2 [flight index](validation/collision-index.json) keeps the bounding volumes and triangle order. Each group of 64 triangles shares its own table of full-precision positions. A byte selects one of at most 192 entries. The browser reads the compressed stream into a single buffer, checks the dimensions and local indices and resolves vertices during traversal. The lighting pass still uses flat v1 triangles. [Python](../tests/test_spatial.py) checks round trips and [TypeScript](../tests/unit/collision.test.ts) tests the two readers.

After adjusting cameras, run `npm run views:capture` with `MINAS_OUT` set to a fresh directory, a running development server in `MINAS_URL` and no light override. Then run `node scripts/view-catalogue.mjs "$MINAS_OUT"` to update the Places preview sheet.

## Editable source

The authoritative assets are the Python recipes, JSON viewpoints and PNG surface masters. No DCC application is required. The pipeline uses Python 3.11, NumPy, Pillow, Node.js and glTF Transform. `package-lock.json` and `requirements.txt` record the dependencies.

| Source | What to edit |
| --- | --- |
| `assets/source/city.py` | Terrace dimensions, staggered gates, architecture kits, individual landmarks, rock, terrain and landscape |
| `assets/source/circles.py` | Circles one to five (revision 3019.14): radii, gate angles, prow sections, terrace cross-section, ramps, paired stairs and wall-walk flights, walls with buttresses and towers, gatehouses, streets, modular terraced house kits and square wall towers, and the reservations they share |
| `assets/source/architecture.py` | Great Gate, Tower Hall and White Tower, court, farmstead and regional structure kits; the 3019.12 house kits remain for reference |
| `assets/source/citadel.py` | Seventh level: the approach path and lamp-lit tunnel, carved entrance, Seventh Gate, seven wall towers, prow battlement, Merethrond, the King's House, guard quarters, armoury and vault stair-houses |
| `assets/source/street.py` | Shopfronts, joinery, stock, awnings, pottery, counters, fountain and covered walk |
| `assets/source/population.py` | Deterministic resident, patrol, traveler, livestock and bird paths exported as JSON |
| `assets/source/landforms.py` | Connected White Mountains and Ephel Duath crest paths, asymmetric buttresses, gullies and terrain deformation |
| `assets/source/mesh.py` | Geometry containers, normals, metre-scale UVs and standards-based GLB export |
| `assets/source/viewpoints.json` | Camera position, look target, field of view, source reference and display name |
| `public/population.json` | Generated actor counts and route coordinates; edit the population recipe instead |
| `scripts/textures.py` | Original limestone, paving, slate, fractured rock, oak and ground PBR surfaces |
| `scripts/build-collision.py` | Offline triangle BVH and gzip delivery |
| `scripts/optimize-assets.mjs` | Mesh welding, deduplication, instancing and Meshopt compression |

`model.json`, `house-layout.json`, `spire-layout.json`, `citadel-layout.json`, `planting-layout.json`, `horse-layout.json` and `population.json` are generated audit/runtime records. Edit the recipe or layout function rather than these generated records. `assets/source/exports/` retains uncompressed GLBs so another glTF-capable editor can inspect and modify the result. If editing a GLB directly, preserve material names and custom `extras`; record that edit separately because a recipe rebuild replaces generated exports.

## Coordinate and scale conventions

- Metres; +X east, +Y up, −Z north.
- The Great Gate faces east. The first-circle pavement is Y=0.
- Court elevation: 213.36 m. Tower pinnacle: 304.8 m, with the pennant staff extending above it.
- All levels, gates, camera locations and world bounds are recorded in the scene manifest.
- Limestone and paving repeat over 4 m; slate over 2 m. The same maps are used across ordinary buildings and landmarks. UVs are retained during optimization even though the application assigns textures at runtime.
- Window reveals and door recesses are geometry. Ordinary buildings have opaque backs. The Tower Hall has two open thresholds and a navigable interior. Roofs, gate arches, parapets, stairs and buttresses are modeled geometry; stone courses and slate tiles use PBR maps.

## Pipeline

`npm run assets` performs these steps in order:

1. Generate 1024×1024 PNG masters and WebP albedo, normal, roughness and applicable AO maps.
2. Export the structure, landmarks, distant landscape, near terrain, distant city and medium/high district GLBs, plus the deterministic `public/population.json`. Terrain and the White Tree receive appropriate smoothed normals; masonry retains hard edges.
3. Write the explicit collision mesh and build an offline BVH. The runtime decodes a gzip binary index instead of constructing a large spatial tree during startup.
4. Optimize delivery GLBs. Meshopt compresses mesh buffers; the vegetation/farm file uses `EXT_mesh_gpu_instancing`. The terrain and collision meshes keep floating-point positions so shared boundaries do not diverge through quantization.
5. Write actual byte sizes, population path/counts and scene revision into `public/scene-manifest.json` for validation and weighted loading progress.

The WebP textures are compressed for transfer and decoded to ordinary GPU textures with mipmaps. They are not KTX2/Basis GPU-compressed textures. The source PNGs remain lossless.

Incremental geometry export is available:

```sh
python3 assets/source/city.py --only structure.glb,defences.glb,landmarks.glb,collision.glb
python3 scripts/build-collision.py
node scripts/optimize-assets.mjs
```

The recipe still evaluates the whole model to preserve deterministic layout and writes the manifest. Always run the optimizer afterwards to restore asset byte sizes. Its timestamp check resumes unchanged exports; use `--force` after changing optimization rules. Rebuild `collision.glb` whenever walls, roofs, landmarks, ground, roads or landscape obstacles move.

## Rendering and streaming

Revision 3019.19 loads four initial GLBs sequentially (16,150,632 bytes total). The first view needs the regional landscape, structure, exterior landmarks and distant city. The near terrain replaces the coarse mesh, followed by vegetation and the 230,849-byte population file with 614 actors. The collision stream writes the 29,963,264-byte index directly into its final typed-array buffer. The world becomes navigable in free flight when that hierarchy is ready.

The first circle has eight angular sectors, the second has four and circles three to six have two each. Distances include sector angles and altitude. One detail file decodes at a time. Balanced selects up to five sectors within 155 m and 24 MiB decoded. High allows eight within 300 m and 42 MiB. A 12 m retention margin, a 120 ms delay outside the immediate 24 m area and complementary 480 ms dithering limit churn. The manifest records compressed file lengths and the sum of decoded GLB buffer views per file. District figures exclude base meshes, temporary copies, textures and GPU resources.

The tower shell stays in landmarks. The furnishings in `tower-hall.glb` load independently within 155 m, release beyond 210 m and remain available on Low. A direct link inside waits for the furnishings. The collision hierarchy includes the entire hall even while the detail mesh is absent. See [the reconstruction notes](CITADEL-3019.19.md).

The combined distant city contains the same massing as the separate `-mid.glb` files. These separate files are delivered as reusable sector LODs; the runtime uses the combined version to provide the whole city promptly. Low uses the distant city without high district details or SSAO. Balanced and High use 10 and 16 samples respectively for half-resolution SSAO, with 2048 and 4096 pixel shadow maps. They reuse the depth from the colour pass and composite during tone mapping. Rendering resolution is independent of device pixel ratio so a Retina display does not silently quadruple the default workload.

## Collision

The flight controller sweeps a sphere of radius 1.15 m in steps shorter than its radius, resolves the deepest triangle contact and slides along surfaces. The collision asset includes city walls with their round towers, roofs, ramps, gate/tunnel surfaces, landmark exteriors, the White Tree, terrain, field walls, Rammas Echor, landscape tree trunks, farm buildings and background ruin geometry. Ordinary window and trim details use building massing colliders; walls, gatehouses, stairs and ramps contribute plain massing (faces, parapets, buttresses, towers, sloped flight and ramp surfaces) rather than their ornament; each square wall tower uses a plain box shaft; and the roadside stable uses two plain boxes. Population actors, street lamps, benches, market stalls and props, paddock rails, wall trebuchets and the distant beacons/quays/forts/bridge are visual-only and do not enter collision.

The index is independent of visible LODs. Rapid travel never waits for a streamed building before its wall can block the camera. Revision 3019.16 contains 654,277 collision triangles and 131,071 BVH nodes; the gzip index is 6,488,253 bytes. Before the merge, the circles (3019.14) had 555,562 triangles and a 5,669,379-byte index, and the mountain branch's 3019.15, with the 4 m hill terrain, had 939,745 triangles and 9,018,435 bytes; 3019.13 had 841,030 triangles and 8,229,399 bytes. The Citadel approach, the Seventh Gate, the seven towers, the prow parapets and the new halls are collidable through the landmark mesh; their lanterns, lamp standards, banners and pennants are geometry inside that mesh but small enough not to obstruct the tested routes. A glTF/Octree fallback exists for environments without `DecompressionStream`; current validated browsers use the offline index.

## Reconstruction decisions

Revision **3019.12** builds on the connected mountain forms from 3019.11 with multi-scale ridges/gullies, a varied fourteen-kit house catalogue, arched window panels, a rebuilt Great Gate and expanded Citadel, market/street props, regional landmarks and 490 actors. Revision 3019.11's [terrain reference notes](TERRAIN-REFERENCES.md) document the film/map comparison; the detailed 3019.9 and 3019.10 notes below describe earlier geometry revisions. The palace buttress still begins at X=−1080 and its western nominal crest is Y=710.

The population recipe takes its sites from the tested layouts. `market_layout()` places the stalls that `population.py` staffs; `wall_walk_clear()` limits sentries to open wall walk; `pasture_checker()` keeps cattle and goats off roads, farms, field walls, trunks and the modeled herd; `stable_site()` founds the stable on the highest ground under its footprint. Moving actors carry a `lane` offset to the right of their route so opposing flows pass; standing actors carry a fixed `yaw` and do not animate. Both house rows face outward, so the inner row's doors open onto the street between the rows.

The [reference specification](REFERENCE-SPECIFICATION.md) establishes evidence and authority. Published dimensions constrain the high court and tower. All geometry is an original interpretation, including landmarks linked to a source; those links do not imply that their complete elevations or plans are documented. The 820 m first-circle diameter, equal 35.56 m rises, exact gate angles, ordinary streets, building footprints, tombs, gardens and regional distances are interpretations. The film's pale outer wall and the book's cultivated fields are combined deliberately.

The rock shell is a tapered east-facing prow with five open vaulted crossings (since 3019.14 its keel ends at the second wall), the Citadel entrance in its south flank and, since 3019.13, a battlement round its flat top. That top ends at the citadel; a separately authored rising cliff connects the palace rear to Mindolluin. Fractured limestone maps and irregular surface geometry distinguish it from masonry. Rath Dínen stands on a reconstructed rock spur on the rear northern shoulder, reached from the sixth circle by a four-arched bridge over a ravine (mountain branch). Since the merge (3019.16) the spur's lower cliffs and the hill's relief fall to the plain within about 45–60 m of the line of the level ends, so the ground in front of the smaller first wall stays open. The old White Tree is leafless, built from continuous curved tapered limbs and original bark relief.

Mindolluin, foothills and eastern mountains are deterministic terrain meshes. The Anduin follows a north/south channel east of the city, with a recessed coarse channel and separate graded banks joining the regional terrain. Its modeled water surface is Y=−4.7 m and approximately 382 m wide; these are reconstruction parameters. The Rammas Echor follows the western side and leaves openings for the modeled east, north and south roads. Osgiliath uses broken walls, arches and column stumps on both banks to the northeast. Farm and ruin placement samples the actual terrain grid. No unavailable production mesh, photogrammetry, downloaded environment kit or unlicensed surface image is part of the application.

### Mountain connection and trees, revision 3019.9

`MINDOLLUIN_PEAK` places the dominant mountain form at X=−1350, Z=−220, 700 m nearer the city along the east/west axis than revision 3019.8. `mountain_shoulder()` joined the former spur's western end at X=−475. This broader landscape adjustment left the palace's rear shelf in place; the next revision below corrects that local gap. Radiating gullies and buttresses articulate the mountain face; darker rock separates it visually from the pale city.

`vegetation_layout()` places **2,108 landscape trees**, including **448 within 1 km of the city centre**: 840 in foothill groves, 555 in orchard rows, 231 along field boundaries, 249 scattered through pasture and 233 near the riverbank. Their broad crowns, pine tiers and slender cypress forms share nine original mesh variants. `horse_layout()` adds reconstructed grazing and standing herds across the Pelennor, including two near the city; the optimized vegetation/farm/horse GLB shares its tree, farm and coat/pose kits through GPU instancing. Horses use vertex-coloured coats and simple body collision boxes; `horse-layout.json` records their placements.

The placement recipe samples the exact triangulated ground surface, reserves a 470 m radius around the city centre, leaves at least 25 m from the main road centrelines and excludes steep slopes, farm buildings, field walls and the river channel. The detailed city districts and Healing gardens retain their smaller planted courtyards. Orchard and grove positions, species and density remain reconstruction decisions; Tolkien's cultivated Pelennor supports the inclusion of orchards.

### Palace against the mountain, revision 3019.10

The great hall's rear wall is X=−62.5, 412.5 m east of the former flat spur end. `SPUR_SECTIONS` now ends the western flat platform at X=−70. `PALACE_RIDGE`, `palace_ridge_point()` and `palace_cliff()` define a closed rock volume from X=−740 to a contact face at X=−62.25. Its nominal front crest is Y=271, above the hall's Y=252.36 roof ridge; it rises westward until the main Mindolluin terrain encloses it. Since revision 3019.14 the nose matches the hall: the face is flush only across the hall's 43 m width and below its roof ridge. Above the roof the face leans back 0.8 m per metre, so the crest starts about 16 m behind the rear wall. Toward the hall's side walls the rock drops below the eaves to a low bench, set 4–6 m back from the rear wall, so the hall's rear corners stand free. The hill relief is faded out within 135 m of the centre, so the Citadel's rear corners stay level with the court. The 0.25 m overlap seals the hidden rear wall junction. The rear facade is blind and has no buried buttresses.

Shared section vertices close the top, flanks, base and end caps. The top is rounded and uneven, and exposed parts of the front face retreat into shallow crags. Since revision 3019.14 the flanks are cut inward by irregular columns, warped vertical clefts and short ledges, and the crest is notched; the cuts only remove rock, so the hall contact and the northern clearance are unchanged. The northern flank stays south of Z=−79 alongside Rath Dínen, preserving its terrace and exterior approach. The cliff is present in both `structure.glb` and `collision.glb`, so it is visible from the first distant load and protects flight independently of district streaming. Its material shares the surrounding terrain's world-space rock colour and macro variation.

### The shoulder behind the city (revision 3019.15)

`citadel_shoulder()` in `city.py` adds ground on the palace ridge's south side, the side away from the Hallows, between X=−1060 and X=−170 (`CITADEL_SHOULDER_WEST`, `CITADEL_SHOULDER_EAST`). Its height comes from the ridge section: `palace_ridge_section()` interpolates `PALACE_RIDGE`, and `palace_crest_relief()` adds the crest's knolls and saddles.

- **Near the face.** The ground meets the south face a varying 10–65 m band below the ridge's south edge.
- **Down the flank.** The flank's reach grows inland, from about 250 m near the city to about 800 m, so its foot meets the first foothill. Fall-line gullies, minor channels and ribs break it up.
- **Fades.** The shoulder fades out toward X=−170 and within 170 m of the walled sector (`city_clearance()`).
- **Where the ridge is buried.** West of X=−560 the ground follows the ridge's rounded top 10 m above it, so the ridge stays buried until it leaves the shoulder's summit. West of X=−830 the buried ridge dives 150 m, under the saddle. The terrain is combined with the other landforms by `max`, before `hill_relief()`, so inside the 4 m patch the shoulder also receives cliff bands and couloirs.

The spine in `landforms.py` gains a summit station at X=−770 and a saddle at X=−1000; `mountain_shoulder()`'s profile follows them. `ridge_segments()` now records each segment's run along its path. `ridge_height()` uses that run for three effects:

- crest knolls and saddles more than about 900 m from the city;
- fall-line gullies inside the detailed terrain;
- an optional per-station roundness (sixth value) that turns a sharp crest into a hogback.

The white mountains now stop at X=400 instead of X=−200, so the nearest spur's tail can reach the plain south of the city.

In `materials.ts` the terrain's rock cover follows slope, with altitude adding bare ground only above about 900 m. Scrub darkens the lower slopes, and scree covers moderate slopes below steep faces. The palace cliff material is unchanged.

### The Hill of Guard and Rath Dínen (revision 3019.14)

`assets/source/hill.py` holds the relief directly behind the city. Inside a 554 × 841 m patch (`HILL_BOUNDS` in `city.py`, X −574…−20, Z ±421), the near terrain is sampled at about 4 m instead of 24 m. The patch consists of whole 24 m cells, and its edge vertices are interpolated along the coarse triangle edges, so the two meshes share their boundary without cracks or skirts. Each 4 m cell is split along the diagonal that keeps crests and clefts sharp; `surface_height()` reproduces the same triangles for planting and checks. The relief fades out over the last 70 m inside the patch, leaving the coarse terrain outside unchanged.

`hill_relief()` adds patchy cliff bands, couloirs falling straight down the slope, rock ribs and outcrops to the hill envelope. It also adds three features:

- **Rath Dínen spur.** A flat-topped rock spur north of the palace buttress, at the sixth circle's 177.8 m level. Its rim carries pinnacles, and its faces are 40–75 m cliff bands above scree, broken by buttresses, couloirs and ledges.
- **Ravine.** A ravine descends north-west between the spur and the city's flank.
- **Bridge cutting.** A cutting keeps the bridge deck clear at the city end.

The street, the bridge landing and every tomb plinth stand on level pads. `rath_dinen()` builds a four-arched bridge from Fen Hollen at the sixth-circle wall end to a gate on the knoll, eight domed tombs along the Silent Street and the House of the Stewards closing its west end. The arched openings rise up to about 55 m above the ravine floor. The tomb domes use a new `verdigris` material. The paler rock and ledge moss near the city are shading in `src/materials.ts`, not geometry. The positions, heights and forms are reconstruction from the Wētā environment and the film; the book gives only the Hallows' existence and approach.

The source geometry checks cover the palace contact, rising profile, buried western cap, northern clearance and a closed mesh. Exported collision checks cover rapid travel toward the face above the hall, descent onto the former shelf and the exterior Hallows approach. `?view=palace` selects the close inspection camera; the [matching before/after images](comparisons/palace-mountain-comparison.jpg) use this identical pose. The direct rear contact is an explicit reconstruction decision. Revision 3019.14 adds checks that the 4 m patch meets the coarse terrain exactly, that the bridge deck clears the ground with at least one arch more than 50 m tall, that the Silent Street and tomb plinths are level, and that the spur falls to the plain in cliffs. The exported collision checks fly beneath an arch and stop at a pier.

### The Citadel approach and defences, revision 3019.13

`ramp_path(6, t)` keeps the sixth-circle ramp's former plan up to `PORTAL_T` = 0.715, so house, tower and lamp reservations are unchanged; it now rises to the portal floor at Y=200 m instead of running into the prow. Beyond the portal, `citadel.ApproachPath` continues by arc length: a straight north into the rock, an 11 m right turn to an eastward leg at Z=18, a 9 m hairpin round to the prow's axis, then a straight climb west to the former ramp end at [84, 213.36, 0]. The first 83.4 m are covered. Their vault springs 3.6 m above the floor and its crown is capped 0.9 m below the deck. The last 48 m form an open cutting. The route stays at least 0.75 m inside the prow's rock surface and more than 8 m above the sixth-circle street tunnel.

`make_spur()` opens the south flank only behind the 18 m frontispiece and cuts the deck along the cutting. `ramps()` builds the open part of the seventh ramp; `citadel.approach_tunnel()` builds the floor, walls, vault, ribs, kerbs and lanterns inside. The generic gateway piers and wall towers are omitted on the seventh wall, where the authored gatehouse and the seven towers stand. The High Court paving is a polygon clipped to the wall's inner face and to X=−60. The former rectangular slab projected past the wall at its corners. The rails at Z=±49 that crossed the wall have been removed.

Two runtime materials were added. `flame` is emissive by day and brighter by night, because the tunnel lamps burn in the rock; `glow` and `lamp` remain night-only. `silver` is metallic for the tower's crown. The population recipe adds the four Citadel guards after every other agent, so earlier agents keep their seeded tints and offsets, and extends the main route through the approach to the fountain.

### Circles one to five, revision 3019.14

`circles.py` is the source of truth for `RADII`, `HEIGHTS`, `GATES`, `ARC` and `SPUR_SECTIONS`; `city.py` imports them.

**Terrace cross-section.** Each terrace k (0–4) has, from the outside in:

- the 4 m parapet of wall k;
- a house row backing onto it, `D_OUT` = 9, 8, 7, 6, 5 m deep;
- a street with kerbs and a central gutter;
- a row backing onto the face of wall k+1, `D_IN` = 12, 10, 9, 9, 9 m deep.

**Ramps.** Ramp i is 8 m wide, with its inner edge on wall i's face (`ramp_radius(i) = RADII[i]+4.05`). It runs from its foot at ±2.14 rad to a 16 m landing centred on gate i. The three ramps steeper than 12% are cordonata with 0.16 m risers. `ramp_path(i, t)` for i ≤ 5 follows the ramp centreline; the sixth-circle climb and the Citadel approach are unchanged.

**Reservations.** `spans_for(k, row)` gives each row's reserved angles: the ramp and its foot, the stair pair, round towers, the gate square, the postern, wall-walk flights and the market. `blocked()` adds the prow. Every reservation is tested.

**Houses.** Kits are keyed by (width, depth, storeys, style, back). `city.house_kit()` caches them, and the high and distant LODs share each key. The collision mesh uses the distant massing.

**Collision batch.** Walls, gatehouses, stairs, ramps and towers come with a lean collision batch, so ornament stays out of the BVH.

**Route.** `city.grand_route()` builds the main way up to the sixth gate for `population.py`.

**Terrain.** `terrain_height` scales the city clearing, the gate apron and the hill behind the circles from `RADII[0]`. It blends to the 3019.13 slope further round and raises a knoll under Rath Dínen.

**Citadel.** `citadel.PROW_END` and `PROW_TIP` follow the shortened prow.

## Visual comparison

Use the fixed cameras from `viewpoints.json` for repeated captures. `?stage=structure` shows the structural shell and fixed landmark silhouettes in clay, with ordinary housing omitted. `?stage=landmarks` shows those landmarks with their exterior materials; the default stage adds ordinary districts and final materials. Stage images are reproducible diagnostic views of the current revision, not a claim that every image was taken at a different historical production date.

Record the asset revision, source reference, camera/target/FOV, viewport, rendering size, lighting and quality alongside every image. Compare front, overhead and oblique silhouettes before accepting detailed changes. Inspect the gates, narrow streets, court, tree, gardens, roofs and terrain junctions at close range. Keep remaining differences in [Validation](VALIDATION.md).
