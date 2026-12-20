# Minas Tirith

[**Visit Minas Tirith**](https://watchmesink.github.io/minastirith/) · [Open the 3D city](https://watchmesink.github.io/minastirith/city/) · [Guided flight](https://watchmesink.github.io/minastirith/city/?tour=1&hud=off) · [Interactive atlas](https://watchmesink.github.io/minastirith/city/Seven-Circles.html) · [Offline viewer, original film and posters](https://github.com/watchmesink/minastirith/releases/latest)

**3019.21 · Early March, before the siege.** Explore the seven circles, follow the road to the Citadel and look out across the Pelennor. A custom WebGL 2 rendering pipeline uses Three.js for scene traversal, GPU resources and draws. The city, crops, river, vegetation, figures and interior lighting are local assets. The viewer runs without an account or a backend.

[![The Citadel and the Pelennor seen from the west](docs/comparisons/3019.21/watch.webp)](https://watchmesink.github.io/minastirith/)

[Landscape posters](https://watchmesink.github.io/minastirith/?series=posters#stills) · [Cinema stills](https://watchmesink.github.io/minastirith/?series=cinema#stills) · [Clean 6K wallpapers](https://watchmesink.github.io/minastirith/?series=wallpapers#stills) · [All 28 widescreen PNGs](https://github.com/watchmesink/minastirith/releases/download/v3019.21/Minas-Tirith-widescreen.zip)

[Illustrated survey](https://watchmesink.github.io/minastirith/city/Seven-Circles.html) · [Sources and interpretation](docs/SOURCES-3019.21.md) · [Rendering and performance](docs/RENDERER-3019.21.md) · [Measurements](docs/validation/plan-3019.21.json) · [Credits and licences](THIRD-PARTY-NOTICES.md) · [MIT License](LICENSE)

### The Great Gate and the western shoulder

[![The road between the two bastions and the Great Gate](docs/comparisons/defences/bastions.webp)](docs/DEFENCES-AND-HALLOWS.md)

Compare the [same views before and after the changes](docs/comparisons/defences/index.html) with the divider, or inspect the nine headwear fittings side by side. Open the comparison file locally, in [English](http://127.0.0.1:5173/docs/comparisons/defences/?lang=en) or in [Russian](http://127.0.0.1:5173/docs/comparisons/defences/?lang=ru).

Read the [illustrated reconstruction notes](docs/DEFENCES-AND-HALLOWS.md) for the passages in Book V, drawings and measurements behind the new works. In a local build, look down on the [bastions](http://127.0.0.1:5173/?view=bastions), follow the [tower patrol](http://127.0.0.1:5173/?view=tower-passage) and watch [the well keeper](http://127.0.0.1:5173/?view=windlass). On the [sixth-circle plan](http://127.0.0.1:5173/?plan=6) follow the descent to [Rath Dínen](http://127.0.0.1:5173/?view=silent-way) and enter the [House of the Stewards](http://127.0.0.1:5173/?view=stewards). The published film and release photographs show the earlier model.

## Start here

The [online exhibition](https://watchmesink.github.io/minastirith/) opens on the Citadel. Choose **Explore in 3D** for the interactive model, **Play film** for the 96-second movie, or **Stills** for the photographs. The film and photographs link back to the corresponding camera and time of day. The page loads the 3D assets only after you enter the city.

Download the [offline edition](https://github.com/watchmesink/minastirith/releases/tag/v3019.21) to use the project without a server. For the complete exhibition, extract the viewer and album ZIPs into the same parent folder, put both MP4s beside `Gallery.html` inside `Minas-Tirith/` and open the gallery. The viewer ZIP also works on its own.

### Local development

Use a desktop browser with WebGL 2 and hardware acceleration. For development, install Node.js 22.12 or later. The runtime assets are already built. Run these commands in the repository root.

```sh
npm ci
npm run dev
```

Follow the local URL printed by Vite. The examples below assume the default port.

- [Arrival](http://127.0.0.1:5173/) opens the interactive model. [Guided flight](http://127.0.0.1:5173/?tour=1&hud=off) follows sixteen shots over 96 seconds, from the surrounding countryside to the court and the mountain.
- [From the Great Gate to the Hallows](http://127.0.0.1:5173/?tour=defences) shows the wall walks, people at work, the saddle and the tombs in twenty shots. Press Space to hold a gesture, or use `[` and `]` to change shots. For individual portraits visit [the gate sentry](http://127.0.0.1:5173/?view=gate-roof), [the cloth market](http://127.0.0.1:5173/?view=cloth-market), [the seller](http://127.0.0.1:5173/?view=pottery), [the catch](http://127.0.0.1:5173/?view=guesthouse-steps) and [the winged helm](http://127.0.0.1:5173/?view=winged-helm).
- [View from Mindolluin](http://127.0.0.1:5173/?view=high-ledge&light=morning&hud=off) works in landscape or portrait. [Looking west](http://127.0.0.1:5173/?view=palace) shows the Great Hall and the buildings behind the White Tower.
- [Night over the Citadel](http://127.0.0.1:5173/?view=watch&light=night) looks east across the lit windows to the moon above the Anduin. [From the riverbank](http://127.0.0.1:5173/?view=riverbank&light=night) you can see its reflection.
- [Plan of the Citadel](http://127.0.0.1:5173/?plan=7) and the [annotated view of the Citadel](http://127.0.0.1:5173/docs/seven-circles.html?scheme=1&site=merethrond#citadel) distinguish the textual constraints from the inferred footprints.
- [Cross-section through the White Tower](http://127.0.0.1:5173/docs/seven-circles.html#profile) shows both flanks of every terrace. The drawing preserves the same horizontal and vertical scale.
- [Section from Mindolluin to the Great Gate](docs/comparisons/defences/mindolluin-section.webp) follows the east–west axis. Compare the road to the tombs with the five bores through the prow. Regenerate it with `node scripts/section.mjs --west`.
- [Rath Dínen and the House of the Stewards](docs/comparisons/defences/hallows-plan.webp) shows the whole descent, the plan beneath the dome and a section through the grave tables. Rebuild both editions with `node scripts/hallows-plate.mjs`.
- [Plan and east elevation of the Great Gate](docs/comparisons/defences/gate-plan.webp) show the four sentries, the two routes to the bastions and the stairs above the arch. Run `node scripts/gate-plate.mjs` to measure them and redraw the plate from the exported city.
- [Inspect a plot](http://127.0.0.1:5173/docs/seven-circles.html?plot=house-294#plots), then go to its [entrance](http://127.0.0.1:5173/?view=house-294) or [roof](http://127.0.0.1:5173/?view=house-294-roof). Every occupied or vacant plot has both views.

### Desktop and offline builds

```sh
npm run build
npm run preview
```

Serve the contents of `dist/` under any static path. Keep the directory structure and the file names. Serve `.glb` and `.bin` as binary data and `.wasm` as `application/wasm`. The collision index is a gzip file the viewer decompresses. Leave its bytes intact and omit a second `Content-Encoding: gzip` header. Relative URLs allow deployment under a prefix. When updating a site, replace the matching assets and manifest together.

For a portable copy run `npm run standalone`. Double-click `dist/Minas-Tirith.html` in Chrome. It includes the scene, shaders, textures, fonts and decoders. Allow more memory and initial loading time for the single file. `dist/Seven-Circles.html` is the illustrated companion. Open `dist/Great-Gate-to-Hallows.html` for 20 comparisons, two interior views, the plans of the gate and the Hallows, the longitudinal section, nine portraits and nine headwear studies. Keep the three files together so that links from the survey and comparisons open the 3D model at the right address. With Python 3 available, `npm run portable` produces a verified `dist/Minas-Tirith-offline.zip` containing the three HTML files, notices and a [quick guide](docs/START.txt). Vite clears `dist/` when rebuilding. Save any exported videos you want to keep elsewhere.

## Explore

| Action | Desktop controls |
| --- | --- |
| Orbit and inspect | `1`, drag to orbit, right drag or arrows to pan, wheel or `+` and `−` to zoom, Page Up and Page Down to change altitude |
| Fly freely | `2`, click to capture the mouse, `W A S D` and mouse to fly, `Q` down, `E` up, wheel for speed, hold Shift to accelerate or `X` for walking pace |
| Release cursor | Escape |
| Run or leave the tour | `V`, Space to pause or resume, `[` and `]` to change shot |
| Play From the Great Gate to the Hallows | `G`, then the play button below the search field |
| Explore by name | `G` for Places, `[` and `]` for adjacent views |
| Read the map | `M` toggles the inset, Shift + `M` opens the detailed plan, `O` looks down on the whole city |
| Inspect a distant landmark | Hold `Z` for 9× magnification |
| Change the light | Press `L` or click the light button to cycle through Morning, Daylight, Evening and Night. Choose a time directly in Settings. |
| Photograph | `H` hides or restores the controls, `P` saves a clean PNG |
| Return and get help | `R` returns to Arrival, `?` opens help |

The default is Balanced with adaptive resolution in motion. The renderer tracks the subject, combines samples across frames and limits the contribution of old geometry when the camera moves past an edge. Stop to let the scene refine at native resolution with eight samples per pixel. High uses sixteen samples. Both require floating-point colour buffers. The viewer keeps a distant version of the city while it streams detailed districts. Collision data loads separately. Free flight becomes available once the index is ready. Preferences are stored locally. Settings include quality, resolution, optics, reduced camera motion, markers and performance statistics.

`?view=` accepts the 100 IDs in [the manifest](public/scene-manifest.json). A hash such as `#north-window` takes precedence over the view query. Per-address IDs are `house-001` through `house-792` and `estate-01` through `estate-14`. Append `-roof` for the elevated view. Use `?plan=1` through `?plan=7` for a particular circle. `?tour=1` takes precedence over opening the plan. For isolation checks use `stage=structure`, `stage=landmarks`, `stage=final` or `webgl=off`.

To reach the prow from the Court of the Fountain, follow the dark paving bands through [the small arch south of the Seventh Gate](http://127.0.0.1:5173/?view=prow-passage). Beyond the gatehouse, bear left around the cutting and follow the pale stone walk to the seat. The Citadel plan shows the watch’s route as a dotted line.

Select Night to keep the moonlight as you browse places or fly the guided tour. The tour normally runs from morning to sunset. A link can set one time for the whole visit with `light=morning`, `daylight`, `evening` or `night`. For example, [fly at night with the controls hidden](http://127.0.0.1:5173/?tour=1&light=night&hud=off).

## Working on the model

Book V, chapter 1 of *The Return of the King* is the main constraint. The later plan, the Citadel sketch and Christopher Tolkien’s account in *Sauron Defeated* guide the upper court. The model uses metres, with east along +X, up along +Y and north along −Z. The seventh court is 213.36 m above the plain. The 91.44 m White Tower rises over the Hall of Kings. The King’s House lies to the west and Merethrond to the north. Seven towers follow the inner rim of the Citadel wall. The exact footprints and inferred elevations are documented in the [source audit](docs/SOURCES-3019.21.md).

The lower six circles contain 792 occupied houses and 14 vacant compounds across 20 districts. The housing revision raises 408 buildings by 556 storeys in total, adds 125 wings and 46 external stairs, and keeps the service courts open. A dense reconstruction gives 25,582 places at 6.5 m² of occupied living space per person. At 9 m² the same model accommodates about 18,500. These are scenarios, separate from the 912 animated figures and animals. Most private interiors are outside the scope of the reconstruction.

| Start with | To change |
| --- | --- |
| [City exporter](assets/source/city.py), [circles](assets/source/circles.py), [districts](assets/source/wards.py), [Citadel](assets/source/palatine.py) | Walls, gates, dwellings and important buildings |
| [City Wall](assets/source/defences.py), [Great Gate](assets/source/threshold.py), [western shoulder](assets/source/hill.py), [tombs](assets/source/sepulchres.py) | Defensive walks, watch stations, funerary road and chambers |
| [Population](assets/source/population.py), [figures](src/figures.ts), [poses](src/renderer/pose.ts), [attention](src/conversation.ts) | Routes, clothing, hand contacts and shared actions |
| [Elevation](assets/source/mindolluin.py), [rock strata](assets/source/strata.py), [geography](assets/source/geography.json) | Mountain, river and surveyed countryside |
| [City plan](src/city-plan.ts), [per-plot cameras](src/districts.ts), [view catalogue](assets/source/viewpoints.json) | Inspectable sites, descriptions and saved views |
| [Application](src/engine.ts), [assets](src/assets.ts), [materials](src/materials.ts) | Streaming, collision readiness, quality and texture binding |
| [Renderer](src/renderer/city-renderer.ts), [lighting](src/renderer/lighting.ts), [lens](src/renderer/lens.glsl) | Frame passes, GGX materials, shadows, reflections, air and optics |
| [Tour](src/tour.ts), [recording](scripts/render-film.mjs) | Camera choreography and offline video |
| [Housing](scripts/housing.py), [survey](scripts/survey.py), [fixed geometry checks](scripts/supports.py) | Capacity, paired clearances, height limits and measured plans |

For a geometry rebuild use Python 3.11 or 3.12 with the pinned packages and the Node dependencies. The exporter writes uncompressed GLBs under `assets/source/exports/`. Keep the runtime models, baked fields and matching manifest together.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run assets
npm run survey
python3 scripts/housing.py
```

[The asset pipeline](scripts/build-assets.py) regenerates terrain, masonry, housing, the relief drawing, pavement, illumination, collision, lights and optimized models. If a scan recipe changes, `npm run assets:scans` downloads the required CC0 sources, prepares texture maps and geometry and runs the optimizer. That step needs network access on a cold cache. To regenerate the distant cumulus volume and its three shadow fields, run `npm run assets:clouds` with hardware-accelerated Chrome. This optional step uses [a separate offline WebGL pass](scripts/horizon-clouds.mjs). The resulting browser assets are self-contained. See [credits](THIRD-PARTY-NOTICES.md) for the original scans, sky photographs, fonts and libraries.

## Verification and capture

```sh
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
npm run build
npm run standalone
npm run test:offline
```

For browser and GPU checks, keep the Vite development server running in another terminal. Set `MINAS_URL` if its address differs. The harness uses an installed Google Chrome. Video recording also uses `ffmpeg` and `ffprobe` on the path.

```sh
export MINAS_URL=http://127.0.0.1:5173/
npm run test:browser
MINAS_OUT=docs/validation/motion-3019.21.json npm run test:motion
MINAS_OUT=docs/validation/reconstruction-3019.21.json npm run test:reconstruction
npm run test:visibility
npm run test:ground
MINAS_HEADLESS=1 node scripts/profile-memory.mjs 3 output/memory.json
MINAS_OUT=output/performance npm run benchmark -- balanced 2
MINAS_OUT=output/photos MINAS_WIDTH=1920 MINAS_HEIGHT=1200 MINAS_QUALITY=high npm run views:capture
MINAS_WIDTH=3840 MINAS_HEIGHT=2160 MINAS_SHUTTER=8 npm run film
```

The MP4 carries a seekable chapter for each shot, including the first-circle housing and the seventh gate. To make a smaller copy with the same access points and verify both prints, follow the [film export instructions](docs/RENDERER-3019.21.md#the-camera-tour-and-the-film). The [film check](scripts/check-film.py) tests timestamps, keyframes, chapter intervals and decoded images.

`P` holds the current pose, water, smoke and cloth while the renderer takes a fresh set of samples. The catalogue uses this same shutter. `MINAS_MOMENT` selects the time in seconds within the 9,216-second street cycle. The default is 2.5 seconds, except on the east approach where 31 seconds puts the nearest horse and walker fully in frame. `MINAS_HUD=on` records a live screenshot with controls.

To check the standalone and served viewer with two other engines, run `npx playwright install webkit firefox` once, then `npm run test:engines` with the same `MINAS_URL` and a fresh standalone build. The check covers sixteen viewpoints per engine and delivery method, including both guards’ helmets, the children, the Hallows, the well and the transition from evening to night on the river. The file test blocks network requests.

[The reproduction notes](docs/RENDERER-3019.21.md) cover the fixed-camera pairs, exposure times, 4K export, GPU measurements and their limits. To rebuild only the offline survey after editing a caption or a linked document, run `npm run atlas`.

### Offline film and print album

The optional **Gallery.html** page lets you start any chapter of the film, switch between the two movie sizes in place and inspect full-resolution photographs. While paused, use the arrows to see each shot at the instant shown in its thumbnail. During playback the arrows seek to the beginning of the dissolve. The location link opens the live viewer at the corresponding named camera and time of day. The album is separate from the portable viewer ZIP. It embeds its cover, previews and font. Keep the two MP4s, all three standalone HTML files and the folders `Stills` and `Posters` beside it.

After creating the portable ZIP, both films and the corresponding `dist/Minas-Tirith.json`, run the following from the project root. Keep the development server running for the first command. The first step captures 54 original views and typesets seven landscape posters. [The builder](scripts/album/build.mjs) checks each image against its capture data, matches the chapter offsets to both movies, reads the thumbnails from the 1080p print and copies the full-size files into the album.

```sh
MINAS_URL=http://127.0.0.1:5173/ node scripts/album/capture.mjs output/album
python3 -m zipfile -e dist/Minas-Tirith-offline.zip output/album
node scripts/album/build.mjs dist/Minas-Tirith.json output/album/stills output/album/posters output/album/Minas-Tirith
node scripts/album/check.mjs output/album/Minas-Tirith
python3 scripts/album/package.py output/album/Minas-Tirith
```

| Series | Count | Pixel dimensions |
| --- | ---: | --- |
| Numbered posters | 7 | 6000 × 3375 |
| Cinema stills | 14 | 5160 × 2160 |
| Wallpapers without lettering | 7 | 6000 × 3375 |
| City, Citadel and Countryside | 24 | 3840 × 2160 |
| Portraits | 3 | 1920 × 4320 |
| Tall posters | 6 | 2016 × 6000 |

The [poster script](scripts/album/posters.mjs) places the title, White Tree and caption on the seven 6K renders. The wallpapers retain the original pixels. The cinema stills are separate camera exposures at 2.39:1. The [packager](scripts/album/package.py) verifies the PNG sizes and archive entries, then writes a 28-image widescreen ZIP and a complete 61-image album ZIP. Movies and the offline viewer are distributed separately.

To measure whether a change affects the finished photographs, run `scripts/album/capture.mjs` once for each build with separate output folders. [The comparison](scripts/album/compare.mjs) verifies the camera, light, animation time and render size before it checks the file hashes and counts changed RGB pixels.

```sh
node scripts/album/compare.mjs output/reference output/repeat output/plates.json
```

## GitHub Pages

With the unpacked exhibition above and FFmpeg on the path, build a static site in a new directory. Its parent must already exist.

```sh
npm run pages -- output/album/Minas-Tirith output/site
```

[The site builder](scripts/pages.mjs) keeps the film and photographs at the root and builds the WebGL viewer and atlas in `city/`. It generates responsive covers, preview images, full-resolution WebP photographs and chaptered MP4 streams at 1080p and 720p. To reuse previously encoded streams, pass a third directory containing `film-1080p.mp4` and `film-720p.mp4`. Both files must match the gallery’s frame counts, chapter titles and timings.

Only the generated site tree, including `.nojekyll`, belongs at the root of `gh-pages`. The branch is independent of `main`. Keep the lossless prints, offline builds and higher-bitrate movies in the release. The site uses relative asset URLs under `/minastirith/`. Social previews, repository links and downloads use the project URLs defined in the builder.

## Troubleshooting

- For a blank canvas, check WebGL 2 availability and hardware acceleration. Use a 64-bit desktop browser for the large standalone file. After a GPU reset reload the viewer.
- For missing assets on HTTP, check the network panel for 404s and HTML responses on binary paths. Use the complete static build, including the manifest and the texture and model directories.
- If flight is slow, keep adaptive resolution enabled, reduce resolution or choose Performance. Large retina windows can involve several times as many pixels as their CSS dimensions suggest.
- If a saved link seems to open the wrong view, check the URL hash. For a close comparison, match camera, light, aspect ratio and quality and wait for the image to settle.

Older implementation notes and measurements are preserved in [Asset production](docs/ASSET-PRODUCTION.md), [Reference specification](docs/REFERENCE-SPECIFICATION.md), [Terrain references](docs/TERRAIN-REFERENCES.md) and [Validation history](docs/VALIDATION.md).
