# Minas Tirith

A desktop exploration of the intact White City and the Pelennor, before the siege. The viewer is built with TypeScript, Vite, Three.js and WebGL 2. Editable geometry and surface recipes use Python, NumPy, Pillow and glTF Transform; **Blender is not a dependency**.

**3019.20 · From Lampwrights’ Street to the Citadel** — The [landmark audit and implementation notes](docs/LANDMARKS-3019.20.md) cover the city's architecture, materials and terrain. Visit the old inn at `?view=guesthouse`, the sixth-circle stables at `?view=messengers` and the carved keystone at `?view=seventh-gate`. The dark outer wall follows Book V. The comparison images below show earlier revisions.

![The White City, 3019.18](docs/comparisons/street-life/arrival.png)

**The western walls and the royal precinct in 3019.19** — Visit the ten new wall connections with `?view=west-walls` and `?view=south-walls`. Fly through the doors from `?view=high-court` or start inside with `?view=throne`. The residence is west of the Tower Hall at `?view=kings-house`. [Reconstruction notes and references](docs/CITADEL-3019.19.md) · [Housing scenarios](docs/HOUSING-3019.19.md) · [Measured district budgets](docs/VALIDATION.md)

**Street life in revision 3019.18** — Open **Places → The Potters’ Row** to see a potter at work under the market awnings or **The Fountain Square** to visit the arcaded walk just inside the Great Gate. A narrower arrival view frames all seven levels. Residents, riders and carts move along authored routes, and smoke rises from 42 hearths. See the [rendering checks and limitations](docs/VALIDATION.md#street-life-and-rendering--12-december-2026).

![The first circle fountain](docs/comparisons/street-life/fountain.png)

This is an interpreted, procedural reconstruction, not a photogrammetric model or a claim of film-miniature fidelity. Published dimensions and geography are distinguished from inferred footprints, terrain and regional distances in the [reference specification](docs/REFERENCE-SPECIFICATION.md). The model keeps more regular streets and simpler ornament than the film miniature; the [validation report](docs/VALIDATION.md) records those limits.

The [mountain revision](docs/TERRAIN-REFERENCES.md) uses film imagery and Tolkien's map to place Mindolluin at the eastern end of a continuous range, with broken ridges, descending buttresses and open approaches. Open **Places → Mindolluin** or `?view=mindolluin` for the wider landscape. [Compare the terrain before and after](output/playwright/terrain-comparison.jpg).

**The Citadel** (revision 3019.13) is now reached as Tolkien describes: the sixth-circle ramp enters a carved, lamp-lit tunnel in the rock prow that climbs to an east-facing Seventh Gate. Seven towers ring its wall, a battlement crowns the prow, and Merethrond, the King's House, guard quarters and an armoury stand around the Court of the Fountain. Open `?view=seventh-gate` or `?view=prow`, or [compare before and after](docs/comparisons/citadel/citadel-before-after.jpg). The [reference specification](docs/REFERENCE-SPECIFICATION.md#the-citadel-seventh-level) lists each element with its evidence.

**Circles one to five** (revision 3019.14) are rebuilt for accuracy against the film arrival, the Wētā collectible and Tolkien's text:

- The city is steeper: the first wall stood at 280 m instead of 410 m. Since 3019.17 it stands at 316 m, so that the first circle is the widest, as in the book.
- The gates alternate half south, then half north, as in Book V.1, and the rock prow no longer divides the first circle.
- Ramps climb against the wall faces to twin-towered gatehouses, and paired stairs climb the tier walls.
- Walls gain buttress turrets and corbel tables.
- Terraced houses with flat roofs, lead hips and grey-green domes back onto the walls.

Open `?view=approach` or `?view=paved-way`, or [compare before and after](docs/comparisons/circles/circles-before-after.jpg). The [reference specification](docs/REFERENCE-SPECIFICATION.md#circles-one-to-five) records the measurements and decisions.

**Rath Dínen and the shoulder behind the Citadel** (revision 3019.17) now follow Book V. The Citadel stands free of the rock, and the sixth circle closes behind it. Fen Hollen, the Closed Door, opens due west in the sixth wall with its leaves shut. From there one walled way runs along a narrow ridge, like the way to San Juan de Gaztelugatxe. First it winds down in four bends between walls and pillared balusters to a shut gatehouse. Beyond the gatehouse, at the height of the fifth wall, it becomes the Silent Street, with domed tombs on walled platforms that jut from the ridge and images of the dead along its walls. It ends at the House of the Kings and the Stewards' House on a broader rock under Mindolluin's steep, ribbed flank, about 340 m behind the Citadel wall. Open **Places → Rath Dínen**, **Fen Hollen** or **The Hill of Guard** (`?view=hallows`, `?view=fen-hollen`, `?view=shoulder`), or [compare before and after](docs/comparisons/hallows-comparison.jpg). The same revision widens the first circle into the widest, with two ring streets and a double row of houses between them, and rebuilds the rock prow watertight. The [reference specification](docs/REFERENCE-SPECIFICATION.md#rath-dínen-fen-hollen-and-the-shoulder) maps each element to the book.

**The mountain beyond** (mountain branch, 3019.15): behind the precipice, the mountain's broad south shoulder rises to its own summit and is divided from Mindolluin by a saddle. The nearest buttresses end differently, and rock follows the steep faces. [Compare that revision](docs/comparisons/shoulder-comparison.jpg); the [terrain notes](docs/TERRAIN-REFERENCES.md) list each change and its limits.

The circles and the mountain work were developed in parallel and merged as **revision 3019.16**. In front of the smaller first wall the plain stays open: the Hallows spur and the hill's relief fall to it beside the level ends. See the [validation report](docs/VALIDATION.md#merged-revision--11-december-2026).

Earlier revisions put the Hallows on a spur with a bridge, after the Wētā environment (3019.14), and let the rock meet the Tower Hall's rear wall (3019.10). Revision 3019.17 replaces both; the earlier comparisons are kept in [docs/comparisons](docs/comparisons/).

### Contents

- [Features and scope](#features-and-scope)
- [Requirements and quick start](#requirements-and-quick-start)
- [Controls and saved views](#controls-and-saved-views)
- [URL parameters](#url-parameters)
- [Settings and quality](#settings-and-quality)
- [Architecture and loading flow](#architecture-and-loading-flow)
- [Scene manifest](#scene-manifest)
- [Development and npm scripts](#development-and-npm-scripts)
- [Asset pipeline](#asset-pipeline)
- [Tests, captures and benchmarks](#tests-captures-and-benchmarks)
- [Static deployment](#static-deployment)
- [Troubleshooting](#troubleshooting)
- [Documentation and licenses](#documentation-and-licenses)

### Features and scope

- Seven distinct walled levels, with gates turning half south and half north as in Book V.1. Ramps climb against the walls to twin-towered gatehouses, paired stairs and posterns cross the tier walls, and five open tunnels pierce the eastern rock prow, which leaves the first circle undivided.
- Individually authored Great Gate, Tower of Ecthelion, Court of the Fountain, leafless White Tree, Healing precinct, Old Guesthouse and errand-riders’ lodgings. Also: Fen Hollen, shut, with its porter's house; a walled way along a narrow ridge, winding down to a shut gatehouse; and Rath Dínen, with six domed tombs on walled platforms, ten statues, the House of the Kings and the Stewards' House.
- 811 terraced houses across 20 streamed districts, built from modular kits: 2–6 storeys, arcaded or door fronts, balconies, loggias, and flat, lead-hipped, domed or turreted roofs, backing onto the walls along paved, kerbed streets.
- 614 animated people, vehicles and animals including residents, potters, stall traders and shoppers, wall sentries, gate and Citadel guards, soldiers, children, dogs, farmers, riders, horse-drawn carts, paddock horses, cattle, goats and birds on deterministic streets, ramps, wall walks, the east road and pasture. See the [White Tree guards](output/playwright/detail-tree-guards.png) and the [roadside stable](output/playwright/detail-stables.png).
- The Citadel: a carved entrance in the prow's south flank, a 131 m lamp-lit tunnel and walled cutting up to the twin-towered Seventh Gate, seven wall towers, a crenellated prow battlement with a processional way, a ribbed and galleried White Tower, a buttressed Merethrond, the King's House with loggia and belvedere, guard quarters, an armoury and vault stair-houses. Close views: [entrance](docs/comparisons/citadel/portal-close.jpg), [tunnel](docs/comparisons/citadel/tunnel.jpg), [Seventh Gate](docs/comparisons/citadel/seventh-gate.jpg), [prow](docs/comparisons/citadel/prow-view.jpg), [court](docs/comparisons/citadel/court-axis.jpg).
- Rebuilt Great Gate; a stepped-gable Tower Hall and a four-lawn Court of the Fountain; buttressed tier walls with corbel tables, round and square wall towers; 19 slender square towers against the tier walls; street lamps, nine market stalls and wall trebuchets; a roadside stable and paddock, seven beacon towers, two causeway forts, a Harlond quay and a broken Osgiliath bridge. Close views: [Tower Hall](output/playwright/detail-tower-hall.png), [prow and court](output/playwright/detail-prow.png), [Great Gate](output/playwright/detail-gate.png), [market](output/playwright/detail-market.png).
- Mindolluin and its foothills, multi-scale ridges and gullies, farmland, roads, Rammas Echor, the Anduin channel, and background Osgiliath and mountains.
- Mindolluin's flank some 340 m behind the Citadel wall: a rock band near 68° over the shoulder, then a ribbed slope near 58°. Below the Citadel is a hill sampled at 4 m with cliff bands and couloirs. The ridge's flanks fall to the lower skirts. Landscape trees stand in foothill groves, orchard rows, field boundaries and riverbank planting, with grazing and standing horses across the Pelennor.
- Meshopt-compressed GLBs, original WebP PBR maps, complete distant geometry, nearby detail, instanced plants, farms and horses, and an offline collision index.
- Source notes, fixed-view comparison images, automated checks and recorded performance data.

All runtime geometry, textures, fonts and decoder code are local. The application has no backend, account, remote asset dependency or analytics. Preferences are stored in browser local storage.

### Requirements and quick start

| Use | Requirements |
| --- | --- |
| Run the built viewer | Current desktop Chrome, Safari or Firefox with WebGL 2 and hardware acceleration; a static HTTP server |
| Develop and build the viewer | Node.js 22.12 or later and npm |
| Rebuild geometry and textures | Python 3.11 or later, NumPy and Pillow from `requirements.txt`, plus the Node dependencies |
| Run browser automation | Installed Google Chrome and the development server; Firefox checks additionally use GeckoDriver |

For a **single offline file**, run `npm run standalone` after installing the dependencies, then open `dist/Minas-Tirith.html` in a desktop browser. It embeds the models and textures and decodes each on demand. A new Vite production build clears `dist/`, so generate the standalone file last.

The standard streaming version loads only the resources needed as the camera moves. Serve its `index.html` over HTTP. From the workspace containing the `minas-tirith/` application directory, run

```sh
cd minas-tirith
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**. The development server binds to `127.0.0.1` by default.

To create and serve a production build locally:

```sh
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8080/**. `npm run preview` is also available for previewing a Vite build.

### Controls and saved views

| Action | Controls |
| --- | --- |
| Helicopter/orbit view | `1`; drag to orbit, right-drag or arrow keys to pan |
| Zoom | Mouse wheel, `+` / `−` |
| Change orbit altitude | `Page Up` / `Page Down` |
| Directly overhead | `O` |
| Free-flight/drone view | `2`, then click the scene to capture the mouse |
| Fly / look | `W A S D` / mouse |
| Descend / ascend | `Q` / `E` |
| Speed | Mouse wheel or speed slider; hold `Shift` for a temporary boost |
| Release the mouse | `Escape`; leaving the window also stops movement |
| Reset to arrival | `R` |
| Hide / show controls | `H` |
| Help | `?` |

**Places** opens the saved cameras listed below. The settings panel includes daylight/evening, three quality levels, rendering resolution, reduced camera motion, landmark markers and performance recording. The minimap can be collapsed.

Flight paths become available after the distant scene. Orbit is usable while the collision data loads. If an optional file fails, the distant geometry or plain surface remains visible and the notification provides a Retry action; simultaneous failures retain separate recovery actions.

Safari displays its own mouse-capture banner. While that banner is visible, the first `Escape` dismisses it and the next releases the mouse.

### URL parameters

| Parameter | Effect | Example |
| --- | --- | --- |
| `view` | Select a saved viewpoint by ID. The query parameter takes precedence over a hash. An unknown ID leaves the default camera in place. | `?view=palace` |
| `#<view-id>` | Select a saved viewpoint when `view` is not present. | `#mindolluin` |
| `stage` | Choose a diagnostic scene stage: `structure`, `landmarks` or `final`. Missing or unrecognized values use `final`. | `?stage=structure&view=front` |
| `webgl=off` | Deliberately show the WebGL 2 unavailable/recovery screen; useful for checking the fallback. | `?webgl=off` |

For example, `/minas-tirith/?view=palace` opens the palace camera under a nested static path. The default saved camera is `arrival`.

| Stage | Scene contents |
| --- | --- |
| `structure` | Structural and landmark geometry in a clay-style material, without the distant ordinary city or vegetation; landscape geometry remains. |
| `landmarks` | Structural and landmark geometry with their normal materials, without the distant ordinary city or vegetation; landscape geometry remains. |
| `final` | The complete distant city, streamed district detail, landscape refinement and vegetation. This is the default experience. |

### Views

These IDs are declared in `public/scene-manifest.json` and can be used in the Places panel, `?view=...`, or a URL hash.

| ID | View | Category |
| --- | --- | --- |
| `arrival` | The White City | Panorama |
| `mindolluin` | Mindolluin | Panorama |
| `approach` | The Road from the East | Panorama |
| `gate` | The Great Gate | Landmark |
| `terraces` | The Seven Circles | Landmark |
| `citadel` | The Court of the Fountain | Landmark |
| `palace` | The Citadel and Mindolluin | Panorama |
| `high-court` | The Hall of the Kings | Landmark |
| `throne` | The Tower Hall | Landmark |
| `kings-house` | The King’s House | Landmark |
| `tree` | The White Tree | Landmark |
| `seventh-gate` | The Seventh Gate | Landmark |
| `prow` | The Prow of the Citadel | Landmark |
| `healing` | The Houses of Healing | Landmark |
| `hallows` | Rath Dínen | Landmark |
| `fen-hollen` | Fen Hollen | Landmark |
| `shoulder` | The Hill of Guard | Panorama |
| `west-walls` | The Western Walls | Panorama |
| `south-walls` | The Southern Ramparts | Panorama |
| `pelennor` | The Pelennor Fields | Landscape |
| `anduin` | The Great River | Landscape |
| `overhead` | Seven levels of stone | Survey |
| `front` | The eastern elevation | Survey |
| `alley` | Streets of the First Circle | Street |
| `market` | The Market Street | Street |
| `potters` | The Potters’ Row | Street |
| `fountain` | The Fountain Square | Street |
| `paved-way` | The Paved Way | Street |
| `stables` | The Pelennor Stables | Landmark |

Each viewpoint stores a camera position and target in metres, a field of view, display title and subtitle, category, and reference identifier.

### Settings and quality

The settings panel controls quality, rendering resolution, daylight/evening lighting, reduced camera motion, landmark labels and performance recording. Preferences are saved under the local-storage key `minas-tirith-preferences`; storage is optional, so restricted/private browsing can use defaults without saving changes. Resolution is clamped to 65–150% (`0.65`–`1.5`). Reduced motion defaults to the browser's `prefers-reduced-motion` setting.

| Quality | Nearby district detail | Directional shadow map | Ambient occlusion |
| --- | --- | ---: | --- |
| Low | High-detail streamed districts disabled | 1024 × 1024 | Disabled |
| Balanced | 155 m radius, up to 5 districts within 24 MiB | 2048 × 2048 | Half-resolution in `final` stage |
| High | 300 m radius, up to 8 districts within 42 MiB | 4096 × 4096 | Half-resolution in `final` stage |

The detailed figures extend to 26 m on Low, 62 m on Balanced and 105 m on High. Beyond that range the renderer switches to simpler geometry. Low also halves the number of people and animals, and disables chimney smoke. Balanced is the default.

The budgets measure decoded vertex and index data for residential detail alone. The performance display shows this separately from frame timing. The Tower Hall interior loads within 155 m even on Low and releases beyond 210 m. For the lowest startup footprint, use the HTTP viewer. The optional single-file HTML embeds all compressed assets.

The complete distant city remains visible while district detail loads or if refinement fails. Quality changes detail budgets and rendering work; they do not change the underlying scene data. The distance thresholds and transition behavior are described in [Asset production](docs/ASSET-PRODUCTION.md).

### Architecture and loading flow

The application is a static client-side viewer. `index.html` provides the page shell; `src/main.ts` boots the viewer, and `src/style.css` styles the interface.

| Module | Responsibility |
| --- | --- |
| `src/main.ts` | Reads URL parameters, fetches and validates the scene manifest, creates the viewer and interface, selects the requested view, and reports fatal startup/loading errors. |
| `src/engine.ts` | Owns the Three.js renderer, scene, camera, post-processing, preferences, settings, rendering loop, load orchestration and benchmark flight. |
| `src/assets.ts` | Loads local GLBs with the Meshopt decoder and manages distance-based sector LOD loading, fades, cancellation and eviction. |
| `src/materials.ts` | Applies runtime surface materials and loads the local maps. |
| `src/life.ts`, `src/figures.ts` | Build and animate jointed actor meshes, follow population paths and update contact shadows. |
| `src/hearths.ts` | Simulates rising smoke from chimney locations in a single instanced draw. |
| `src/groves.ts` | Culls individual trees and other repeated landscape objects. |
| `src/occlusion.ts` | Uses resolved scene depth for half-resolution ambient occlusion on Balanced and High. |
| `src/atmosphere.ts` | Sets daylight/evening lighting, sky and directional shadows. |
| `src/flight.ts` | Handles helicopter/orbit and free-flight controls, pointer capture, camera transitions and movement. |
| `src/collision.ts` | Loads the offline collision hierarchy or builds a fallback from collision geometry, then resolves swept-sphere movement. |
| `src/benchmark.ts` | Defines the scripted performance route and summarizes recorded frame intervals. |
| `src/ui.ts` | Connects saved views, dialogs, settings, loading state, notices and retry actions to the viewer. |
| `src/types.ts` | Defines and validates the scene manifest and shared scene types. |

At startup, `main.ts` reads `stage`, checks the optional `webgl=off` switch, fetches `public/scene-manifest.json`, validates it and starts the requested/default view. The engine loads the initial GLBs and prepares rendering; in `final` stage the complete distant city is available before nearby districts stream in. Nearby terrain, vegetation and the optional `population.json` life layer are refined after the initial view, while collision data loads independently. Free flight waits for collision readiness; helicopter/orbit navigation remains available during that interval.

The collision index is gzip-compressed for delivery. The browser decodes a raw `.gz` response when needed; servers that send `Content-Encoding: gzip` may have the browser decode it automatically. If `DecompressionStream` is unavailable, the viewer can build the collision structure from the fallback GLB. The collision controller sweeps a sphere of radius 1.15 m in substeps to prevent tunnelling through thin walls and slides along contacts.

### Scene manifest

`public/scene-manifest.json` is the authoritative runtime scene index. It uses metres, with east `+X`, up `+Y` and north `-Z`. World bounds, camera coordinates, level heights and model positions use that same coordinate system.

The manifest includes:

- `version`, `revision`, `units` and `orientation` to identify the schema and coordinate conventions.
- `initialAssets`, `landscapeDetail`, `vegetation`, optional `population` path/counts, `collisionGeometry` and optional `collisionIndex` asset paths.
- `bounds` (`min` and `max` vectors), seven `levels` (ID, radius, height, gate angle and gate position), and `tunnels` (level, centre and clear/exit widths).
- Twelve `sectors`, each with an ID/name, level, bounds, medium/high LOD URLs and distances, collision asset, reconstruction flag and references.
- `viewpoints` with IDs, titles, subtitles, camera positions/targets, FOV, categories and reference IDs; and `landmarks` with positions, viewpoint links and reconstruction/reference metadata.
- `counts` for houses/house kits, terraces, districts, authored surface sets, landscape trees, horses and population; optional `terrain` reconstruction parameters; `sources`; and optional `assetBytes` used for weighted loading progress.

`src/types.ts` validates the manifest before scene loading, including the seven-level sequence, vectors and bounds, asset paths, unique viewpoint/sector IDs, LOD entries and landmark-to-viewpoint references.

### Development and npm scripts

Run the following from the application directory:

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked Node dependencies. |
| `npm run dev` | Start the Vite development server at `http://127.0.0.1:5173/`. |
| `npm run build` | Type-check with `tsc --noEmit`, then create the static production build in `dist/`. |
| `npm run standalone` | Bundle a self-contained offline viewer as `dist/Minas-Tirith.html`. |
| `npm run preview` | Preview the Vite build locally. |
| `npm run assets` | Run the complete Python geometry/texture and asset build pipeline. |
| `npm run assets:optimize` | Optimize delivery assets with glTF Transform/Meshopt. |
| `npm test` | Run the Vitest unit tests. |
| `npm run test:browser` | Run the Playwright browser checks. |
| `npm run benchmark` | Run the Chrome scripted-route benchmark (`node scripts/benchmark.mjs` arguments can also be supplied directly). |

Useful project locations:

| Path | Contents |
| --- | --- |
| `index.html`, `src/` | Entry point, navigation, rendering, streaming, collision and interface |
| `public/scene-manifest.json` | Typed scene data: metres, orientation, assets, bounds, levels, landmarks, views and sources |
| `assets/source/` | Editable architecture, city, terrain and population recipes, GLB writer, parameters, layouts and viewpoints |
| `assets/source/exports/` | Uncompressed editable GLB exports |
| `assets/textures/` | Original PNG surface masters |
| `public/assets/`, `public/textures/` | Optimized runtime assets |
| `dist/` | Complete static production build |
| `docs/comparisons/` | Fixed-camera captures, metadata and comparison gallery |
| `docs/validation/` | Test reports, benchmark frame times and asset audit records |

### Asset pipeline

Python 3.11 or later is needed only to rebuild assets. Install the pinned Python dependencies and Node packages, then build:

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
npm run assets
npm run build
```

The authoritative assets are Python recipes, JSON viewpoints/layouts and PNG surface masters. Edit `assets/source/city.py` for geometry and planting, `assets/source/landforms.py` for mountain ridges, `assets/source/hill.py` for the hill behind the city, the shoulder and the precipice, Fen Hollen, the winding road and Rath Dínen, `assets/source/viewpoints.json` for saved cameras, and `scripts/textures.py` for surfaces. `assets/source/mesh.py` implements geometry/export helpers. Generated `model.json`, `house-layout.json`, `planting-layout.json` and `horse-layout.json` are audit records; edit their source recipes instead. The planting and horse layouts record tree/horse positions and reconstruction assignments.

`npm run assets` generates texture masters and WebP maps, exports geometry and collision meshes, builds the offline collision BVH, writes deterministic `public/population.json`, optimizes delivery GLBs and updates the scene manifest. Meshopt compresses geometry; the vegetation/farm/horse asset uses GPU instancing. Runtime life uses a small set of instanced actor kits and is excluded from collision. WebP is transfer compression and is decoded to ordinary GPU textures with mipmaps; these are not KTX2/Basis GPU-compressed textures. Original PNG masters and uncompressed GLB exports remain available for editing. No DCC application is required.

For geometry-only incremental work, the documented example is:

```sh
python3 assets/source/city.py --only structure.glb,landmarks.glb,collision.glb
python3 scripts/build-collision.py
node scripts/optimize-assets.mjs
```

Rebuild collision data whenever collidable geometry changes, and run optimization after incremental exports so asset byte sizes in the manifest stay current. See [Asset production](docs/ASSET-PRODUCTION.md) for pipeline details, coordinate conventions and reconstruction decisions.

### Tests, captures and benchmarks

Run the unit, geometry and browser checks with:

```sh
npm test
python3 tests/test_geometry.py
npm run test:browser
```

The Python geometry checks need the dependencies in `requirements.txt`. Browser tests use installed Google Chrome and the running development server; start it with `npm run dev` in another terminal. Playwright uses a fresh browser profile and writes reports under `docs/validation/`.

| Environment variable | Used by | Meaning |
| --- | --- | --- |
| `MINAS_URL` | Browser tests, captures, benchmarks, Firefox and memory profiling | Base URL of the local viewer; defaults to `http://127.0.0.1:5173/`. Use it to point checks at another local server or a production build. |
| `MINAS_LIGHT` | `scripts/capture-views.mjs`, `scripts/capture-citadel.mjs` | Capture lighting preset, `daylight` or `evening`; defaults to `daylight`. |
| `MINAS_FIREFOX_BINARY` | `scripts/check-firefox.py` | Firefox executable path; defaults to `/Applications/Firefox.app/Contents/MacOS/firefox`. |

Capture reproducible views at a selected stage. The optional second argument is a comma-separated list of view IDs; captures and metadata are written under `docs/comparisons/`.

```sh
node scripts/capture-views.mjs structure arrival,front,overhead
node scripts/capture-views.mjs landmarks gate,citadel,palace,tree,healing,hallows
node scripts/capture-views.mjs final arrival,front,overhead,gate,terraces,citadel,palace,tree,alley,healing,hallows,pelennor,anduin
MINAS_LIGHT=evening node scripts/capture-views.mjs final arrival,citadel,palace
node scripts/capture-mountain.mjs docs/comparisons/hallows shoulder-north,shoulder-south,fen-hollen,street,citadel-rear
MINAS_SHADING=clay node scripts/capture-mountain.mjs docs/comparisons/shoulder arrival,mindolluin
MINAS_TERRAIN=low node scripts/capture-mountain.mjs docs/comparisons/shoulder pelennor,arrival
python3 scripts/build-gallery.py
```

For the circles comparison (revision 3019.14), `node scripts/capture-circles.mjs <output-folder> [camera,...]` captures the film and Wētā bearings and close cameras on gates, ramps, stairs and streets. `MINAS_OUT=<folder>` redirects `capture-views.mjs` away from `docs/comparisons/`.

`MINAS_SHADING=clay` renders every mesh in plain grey, to judge landforms by their outlines. `MINAS_TERRAIN=low` shows the 145 m terrain that is on screen until the 24 m terrain arrives.

For the Citadel close-ups used in the 3019.13 comparison, hidden interface and fixed cameras (including the tunnel interior), run `node scripts/capture-citadel.mjs <output-folder> [camera,...]`; `MINAS_LIGHT=evening` selects the evening light.

```sh
node scripts/capture-citadel.mjs output/citadel portal-close,tunnel,seventh-gate,prow-view,court-axis
```

The benchmark runs a fixed 45-second route at 2560 × 1440 and 100% rendering scale, including district streaming during travel. Run sequentially, close other GPU-heavy scene tabs, and keep the browser tab visible and at a fixed size. The default uses headless Chrome with Metal; `--headed` measures a normal Chrome window. Interrupted or resized recordings are discarded. Raw frame intervals and browser/GPU metadata are written to `docs/validation/`.

```sh
node scripts/benchmark.mjs balanced 2
node scripts/benchmark.mjs balanced 2 --headed
```

For Firefox, start GeckoDriver on port 4446 and run the isolated session check. Add `--headed` for a native window and `--benchmark` to include the performance route:

```sh
MINAS_FIREFOX_BINARY=/Applications/Firefox.app/Contents/MacOS/firefox \
  python3 scripts/check-firefox.py --headed --benchmark
```

The script closes its Firefox session after the checks. The measured headless run was much slower on this machine than the native window; see the [validation report](docs/VALIDATION.md) for dated results, methods and coverage limits. Safari can be checked manually through its normal interface; automation requires Safari's separate remote-automation setting.

Check a built deployment at one or more root or nested URLs with:

```sh
node scripts/check-production.mjs http://127.0.0.1:8080/ http://127.0.0.1:8080/minas-tirith/
```

The production check waits for both the scene and collision index, checks navigation and pointer capture/release, verifies the WebGL-unavailable screen, and reports page errors or external requests. Serve the built `dist/` contents at the tested URL(s) first. Results are saved in `docs/validation/production-tests.json`.

### Static deployment

Build with `npm run build`, then copy the **contents of `dist/`** to the destination directory. Relative asset URLs support deployment beneath a subdirectory, such as `/minas-tirith/`. Keep the path's trailing slash or serve `index.html` explicitly. No rewrite rules or server-side rendering are required.

The server must return real 404 responses for missing assets rather than an HTML fallback. Deploy a build's manifest and assets together. Use normal revalidation for the manifest and models, whose filenames are stable between builds; Vite's hashed JavaScript and CSS may use immutable caching. The scene loader accepts either the raw gzip collision-index file or an HTTP response already decoded through `Content-Encoding: gzip`.

### Troubleshooting

| Symptom | Checks and recovery |
| --- | --- |
| Blank page or manifest unavailable | Serve over HTTP rather than opening `index.html` as a file. Confirm `dist/` was built and the manifest and assets are deployed together. |
| Viewer reports WebGL 2 unavailable | Use a current desktop browser with WebGL 2 and hardware acceleration enabled. `?webgl=off` intentionally shows this fallback and is not a rendering mode. |
| Missing model or texture / 404 | Check URL casing, nested base path and server responses. Missing assets must return a real 404, not the site's HTML fallback. Use the notification's Retry action after correcting the server or file. |
| Districts appear less detailed | Nearby high-detail assets stream after the complete distant city. Move closer, use Balanced or High quality, and check network/404 errors; the distant representation remains as a fallback. |
| Free flight is not ready | Collision data loads after the initial scene. Orbit remains available until flight paths are ready; if loading fails, use the notification's Retry action. |
| Poor frame rate | Try Low or Balanced quality and reduce rendering resolution. Close other GPU-heavy tabs. The benchmark is a controlled route, not a guarantee of every frame rate on every device. |
| Pointer remains captured | Press `Escape` or leave the window. In Safari, dismiss its capture banner with the first `Escape`, then press it again to release the mouse. |
| Nested deployment loads the page but not assets | Keep the deployment URL's trailing slash or serve `index.html` explicitly; verify relative asset paths and that the server does not rewrite missing files to HTML. |

### Documentation and licenses

- [Reference specification](docs/REFERENCE-SPECIFICATION.md)
- [Asset production and reconstruction decisions](docs/ASSET-PRODUCTION.md)
- [Terrain reference notes](docs/TERRAIN-REFERENCES.md)
- [Validation, browser coverage and measured performance](docs/VALIDATION.md)
- [Performance improvement plan and measurements](docs/PERFORMANCE-IMPROVEMENT-PLAN.md)
- [Comparison gallery](docs/comparisons/index.html)
- [Licenses and attributions](THIRD-PARTY-NOTICES.md)

The notices file records third-party software and asset attributions. Runtime dependencies, fonts, textures, decoder code and models are served locally with the build; the viewer does not fetch remote assets at runtime.
