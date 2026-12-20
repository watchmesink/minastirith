# How the image is made · 3019.21

[Open the atlas](./seven-circles.html) · [Check the architecture against the sources](./SOURCES-3019.21.md) · [Measurements](./validation/plan-3019.21.json) · [Camera positions](./validation/views-3019.21.json)

Every city photograph in the atlas was taken inside the running scene. The upper court, northern bench, gate and Anduin belong to the same geometry. Scale, compass directions, rocks and the course of the river stay consistent as the camera travels between them. The unit of distance is one metre.

[Forest Lake](https://krasnotsvetov.github.io/ai-agents-render-samples/spruce-forest/?scene=forest-lake) served as a visual reference for small details at eye level. On the [road to the city](./comparisons/3019.21/track.webp), look for wheel tracks, gravel, grass between ruts and shadows from several layers of branches. At the [stream](./comparisons/3019.21/brook.webp), compare the reflected arch with its silhouette and look for the bed beneath the shallows. On the [evening riverbank](./comparisons/3019.21/riverbank.webp), the edges of grass and pebbles should remain legible against bright water. These are visual comparisons across different climates, terrain, solar angles and cameras.

## Building a frame

1. [CityRenderer](../src/renderer/city-renderer.ts) schedules the GPU passes for depth, shadows, reflections, exposure accumulation and lens effects. Three.js provides WebGL 2 access, cameras, scene traversal, glTF loading and draw submission. [Material and lighting hooks](../src/renderer/lighting.ts) add the project’s shaders to the GGX reflection model.
2. On drivers with reversed depth, distant surfaces map near zero in a floating-point texture. This reduces flicker on shores and masonry kilometres away. A [conventional depth path](../src/renderer/depth.ts) covers other drivers. The near plane stays close to the observer.
3. [Shadow maps](../src/renderer/secondary.ts) cover the city, the nearest 82 m and the valley. Five valley projections share a texture. Additional regions refine the crossing and harbour. Filtering accounts for surface slope, blocker distance and penumbra width. The sun matches the sky. [Clouds](../src/renderer/clouds.ts) attenuate both direct sunlight on fields and light along the camera ray.
4. The [indirect light bake](../scripts/irradiance.mjs) traces two bounces from static surfaces for morning, daylight and evening. The [city grid](../scripts/city-light.mjs) has a 2.1 m pitch. [Five finer volumes](../scripts/hall-light.mjs) cover the Tower Hall, north room, healing ward, tower top and House of the Stewards. Moving lights and figure shadows are added at runtime. In narrow passages, [screen-space occlusion](../src/occlusion.ts) grounds the stonework.
5. Stone block faces, joints and streaks have separate relief. The wood shader follows planks, end grain and fastener heads. Metal highlights depend on viewing angle, roughness and oxidation. See [limestone](../src/renderer/limestone.glsl), [marble](../src/renderer/marble.glsl), [joinery](../src/renderer/joinery.glsl), [copper](../src/renderer/copper.glsl) and [paving](../src/renderer/paving.glsl).
6. Water and prominent glass surfaces receive a second view from a reflected camera, clipped at the mirror plane. The Hall of the Kings reflects in the floor. The Tree and surrounding buildings reflect in the fountain. See [water and floor](../src/renderer/secondary.ts), [windows](../src/renderer/glass.ts) and [mirror projection](../src/renderer/mirror-view.ts). The distant Anduin uses an [angular profile](../scripts/river-light.mjs) of the actual banks, ruins, quays and trees. Near water also accounts for refraction, bed, depth, ripples and foam.
7. [Aerial perspective](../src/renderer/atmospheric-path.glsl) depends on the elevations of both eye and target. The shader integrates air density between them, including separate low layers on the slope and beside the river. They thicken in the morning. Depth of field follows the angle of view and subject distance.

### Light in the valley and under the trees

During the day the upper sky uses a panorama. Distant cumulus clouds come from a [density field](../scripts/cloud-volume.glsl). A [precomputation pass](../scripts/horizon-clouds.mjs) traces view and light rays through the volume. It stores transmittance and three lighting variants for the horizon, along with projections of cloud cover over the valley. The [cloud shader](../src/renderer/clouds.ts) uses the sun’s position and height above the ground. The same lighting informs the solar halo, reflections and air in front of distant objects. As the observer flies, the apparent direction of the clouds changes. Parallax tapers off outside the central area. The weather itself is static.

At [night](./comparisons/3019.21/night-watch.webp) a [procedural sky](../src/renderer/night-sky.glsl) keeps the stars fixed as the camera turns. The low moon over the Anduin sets the direction of shadows and reflections. Its position and phase are artistic choices. The indirect light and cloud banks reuse the morning channel, the closest of the three baked directions. The renderer gives them a cool, dim tint and disables the daytime cloud shadow projection. Street lamps, lit windows and the [market traders’ oil lamps](../src/renderer/workshop.ts) supply the warm light.

The [White Tower](../assets/source/architecture.py) has one chamber behind each ring of eight windows. In this reconstruction the three lower chambers are lit at dusk and at night. The highest glazed gallery stays dark. The [glass shader](../src/renderer/glazing.glsl) reads a shared lamp strength from the vertex colour and lets the light fall off around the octagon. Each pane still reflects its own view of the sky. Street windows retain their individual lighting.

The [forest map](../src/ithilien.ts) is shared by the distant landscape, individual trees and near-ground air. In Ithilien a [lighting pass](../src/occlusion.ts) samples gaps in the canopy along the first 41 m of the visible ray using a depth map from the sun. Integration ends at the nearest surface. The pass uses nine samples in motion and 24 or 32 at rest. A [buffer check](../tests/browser/woods.spec.ts) looks separately for light, shadow and penumbra before moving the camera to the opposite bank and back. Canopy scattering switches off outside the grove. Low quality skips this pass.

## Flight and a stationary camera

Balanced and adaptive resolution are on by default. In motion, some rays are evaluated on a smaller grid. The [resolve shader](../src/renderer/resolve.glsl) projects the visible surface into the previous camera. Signed depth identifies moving figures. At occlusion edges the shader tests parallax and depth disagreement, then bounds brightness using the local neighbourhood. Colour and history stay at output resolution.

When frames repeatedly miss the time budget, only the moving scene drops in resolution. The first step back up follows several fast batches. Accumulation at the full selected resolution begins 145 ms after camera motion subsides. Balanced converges over eight samples and High over sixteen. Both need floating-point colour buffers. Performance and devices without the required extension use a single sample.

| Mode | Initial scale in motion | Detailed housing geometry | Concurrent limit |
| --- | ---: | ---: | ---: |
| Performance | 72% | Distant mesh | 0 detailed districts |
| Balanced | 76% | 24 MiB | 5 districts |
| High | 88% | 42 MiB | 8 districts |

These limits cover decoded vertex and index data for detailed housing. The browser also holds the base city, landscape, materials, figures, collision index and GPU buffers. Unloading a district leaves the base scene in place. The [loader](../src/assets.ts) selects the nearest of 20 sectors by distance to their arcs. Detail fades in and out. The hall and mountain trail load independently.

A separate [collision model](./validation/collision-index.json) of 6,343,959 triangles supports flight along walls and through arches. A tree of 1,048,575 nodes narrows the search to faces near the camera. The [loader](../src/collision.ts) checks the header and fills the final array incrementally. The 56,154,893-byte gzip expands to 138,873,685 bytes in memory. Each group of 64 triangles shares its vertices through byte indices. The same geometry takes 270,325,540 bytes with a separate position for each corner. Both encodings preserve the same floating-point coordinates, triangle order and tree.

The camera sphere advances in steps smaller than its radius. The [flight test](../tests/unit/exported-flight.test.ts) traverses the finished tree in both directions. It checks the gate passages, five tunnels, the main wall patrols, the descent towards Rath Dínen and the open House of the Stewards. The two closed gates along the western route are checked separately.

Geometry groups have separate visibility bounds for the main camera and secondary projections. Trees, shrubs and grazing horses are tested [per instance](../src/groves.ts). A reflection can require objects behind the observer. Sunlight updates also include shadow casters outside the frame. [Near vegetation](../src/renderer/ground-view.ts) uses a compact list of visible instances that preserves colour and orientation. Shadows and reflections use the original planting.

[Each cell](../src/renderer/draw-cells.ts) of static masonry, road or slope has a bounding box. The [visibility test](../src/renderer/hill.ts) rejects cells outside the frame. Two overlapping convex volumes fit within the rock beneath streets II–VI. They leave room for uneven stone and the cut at the back. A cell is hidden only when rays to all eight corners cross the same volume. Slits, passages and gates stay open. Solar shadow updates use all masonry. Ground draws after opaque buildings. Where the depth of a distant road equals that of the soil, the road wins.

At the edge of the [grove and crop map](../src/renderer/terrain.glsl), texture gradients are computed before the branch that determines whether a grove shadow is needed. This keeps filtering stable even when part of a four-pixel group falls outside the map.

When the moving frame is at most 80% of the window width, air lighting and shadow scattering run before upscaling. At 50% scale one calculation covers four output pixels. At larger scales a single pass combines these operations with detail reconstruction.

### Preserving detail in motion

In Balanced the [sample pattern](../src/renderer/motion-jitter.ts) covers eight distinct rows and columns within a pixel over eight frames. If the camera advances by exactly half a grid step each frame, two consecutive rays may hit the same part of a pattern. To compensate, the renderer projects the central ray into the previous camera and subtracts the fractional part of the displacement. Orbit mode measures distance to the chosen subject. Free flight uses camera rotation without assuming a single depth.

A ray closer to the centre of an output pixel gets more weight. At a branch silhouette, depth alternates between the tree and the distant sky. During rotation the filter can recover a fine outline. During lateral motion the branch can uncover sky. To suppress trails, the filter multiplies the displacement due to camera translation by the difference in inverse depths in the previous camera space. The farther the projections diverge, the less weight history receives. People in motion do not use camera-only accumulation.

Under sustained load Balanced steps down from 76% to 65.36% and then 54.72% per axis. The final step targets the pixel count of 1280 × 720 for large windows, with a minimum scale of 45%. A 2560 × 1440 window can therefore fall to 1280 × 720, and a 3840 × 2160 window to 1728 × 972. The history buffer stays at output size. These limits apply only while moving with adaptation enabled.

## Light in the lens

The GPU [light meter](../src/renderer/lens.ts) tests depth at 16 points on the solar disc, samples logarithmic luminance in 96 places and selects a focus distance from three rows of measurements. Some close views specify a focus point while it remains near the centre of the frame. A wall blocking the sun extinguishes its internal lens reflections. Bright highlights on water and metal can still produce a horizontal streak.

The [anamorphic lens](../src/renderer/lens.glsl) models an elliptical circle of confusion with a 1.65 axis ratio, an f/2.8 aperture, horizontal scattering from highlights, internal reflections and a small separation of colour channels at the edges. In adaptive flight, broad halos [accumulate](../src/renderer/halation.glsl) at the first level of the luminance pyramid. Display conversion and grain follow the optical effects.

Press **P** for a separate [photographic exposure](../src/engine.ts). The camera, people and animals, water, fabric and smoke freeze at a single instant. Reflections update first. A fresh set of jittered samples then accumulates with equal weight in linear light. The previous view contributes nothing. With HDR, High takes 16 samples and Balanced eight. Low and non-HDR paths take one. A [browser test](../tests/browser/cinema.spec.ts) compares two pictures of the potter’s stall pixel by pixel at the same instant, then captures the same view at a different phase of motion.

The renderer makes approximations. Light from fixed buildings is precomputed. Only a limited number of mirror planes are active. Distant crowns and figures use lighter models. Materials repeat, and figures share basic shapes and motion cycles. The simulation depicts a subset of the people the city could house.

## Surfaces at close range

[Roof detail](../src/renderer/slate.ts) follows the slope of each face. Courses of slate, edges and run-off align with ridge and eaves. On the [standard](../src/renderer/standard.ts), hem width, weave and the shadow from a neighbouring fold affect brightness in backlight. Approach the tower to see the effect.

Mindolluin combines the main mountain, [outcrops](../assets/source/strata.py), individual stones and plants. To avoid bands of shadow on smooth rock, the slope of the receiving surface comes from derivatives of triangle coordinates. The normal from the fine crack scan controls shading. At close range [mineral relief](../src/renderer/fell.glsl) continues from cliff to stone at the same scale. This preserves detail a few metres from the eye without increasing the texture atlas resolution across the whole mountain.

A [surface index](../src/ground.ts) finds the upper face at a planting point, including overlapping strata. Stones and [grasses](../src/fell.ts) rotate to match its slope. The [contact test](../src/stone-contact.ts) transforms three points on a stem into each nearby boulder’s coordinates and checks against the upper boundary of its triangles. This removes plants embedded in stone. Flexible leaf tips can touch nearby objects in the wind.

### Edges and joints

During [mesh preparation](../scripts/arris.mjs), adjacent surfaces identify the convex sides of each face. Internal diagonals stay flat. The edge mask and one of 27 limewash tones share the alpha byte, preserving the original colour. The [GPU](../src/renderer/arris.glsl) derives bevel width in metres from coordinate derivatives. Widths are 31 mm on walls, 18 mm on pale trim, 6.8 mm on wood and 3.9 mm on iron. This affects shading. The outline remains polygonal.

Paving follows the [road arc](../assets/source/ways.py). A cross-section supplies coordinates for both adjoining segments. Where lanes cross the main square, two wheel marks on either side move with their lane. The distance from a wheel axis to the cart centre is 0.941 m. The [dirt track profile](../src/track.ts), [paving material](../src/renderer/paving.glsl) and [vehicle model](../src/figures.ts) share this value. Loose stones rest on the road surface. Away from the gate square, dusty edges diffuse the light. When several stones share a pixel, the shader reduces the combined sun highlight according to angle and image scale.

On the mountain, drainage and crack direction shape channels and scree. [Subdivision](../assets/source/frost.py) continues across shared edges between the rock and its supporting slope. [Scree stones](../src/talus.ts) sit on the resulting terrain. On the low eastern slopes a [vegetation map](../scripts/ithilien.py) replaces the altitude threshold. Near the camera, individual [curved blades of grass](../src/herbs.ts), [flowers, leaves and stems](../src/glade.ts) become visible.

## People and street movement

The ground population consists of 872 figures and groups including pedestrians, riders, carts and animals. Forty birds fly separately. Each [path](../src/population-path.ts) has lateral offsets, turning radii and support heights. The [initial arrangement](../scripts/arrange-traffic.mjs) is calculated when preparing the city. Checks cover a common 9,216-second cycle across 250 lane tracks with 19,194 segments. Near encounters use [oriented bounds](../scripts/traffic-space.ts) with allowances for pose and cargo. Characters follow repeating routes with no independent pathfinding.

At the [windlass](../src/windlass.ts) the crank, hand, drum, rope and water bucket share one rotation. A single [ball](../src/play.ts) passes between two hands, with two other children watching the flight. A [lantern or basket](../src/handheld.ts) hangs from a bar that turns with the hand. The load lags behind its handle. [Transform feedback](../tests/browser/counters.spec.ts) measures the grip at the centre and at both ends in the actual shader. Stationary groups turn towards the current speaker. The [same pose](../src/renderer/pose.ts) casts the shadow.

Each stall has separate [counters](../assets/source/street.py), [produce and wares](../assets/source/provisions.py) and vendors’ hands. Gaze follows head rotation. Skin uses dedicated [normal and reflection maps](../src/renderer/portraits.glsl). The [asset credits](../THIRD-PARTY-NOTICES.md) list nine source heads and the linen scan. [Garment construction](../src/tailoring.ts) positions sleeves and apron. Folds, [weave](../src/renderer/linen.glsl) and apron edging become visible up close. [Pose checks](../tests/browser/steps.spec.ts) run during animation.

For two potters, the same [jug profile](../assets/source/jar.json) defines both the [vessel geometry](../assets/source/ware.py) and the [curve of the fingers](../src/grip.ts). The base, hollow neck, handles and slip decoration are polygonal. The fingers slide along the glaze. Forearm position compensates for the difference in height between the two potters. Each finger has its own length, which the shader uses to locate joint creases and the nail edge. Tendons fan out from wrist to knuckles. Colour and skin relief follow the turning hand and fade below pixel scale. A [GPU test](../tests/browser/counters.spec.ts) reads vertices after shading at 48 phases per potter. Separate checks cover clearance above all nine counters.

The [glaze reflection](../src/renderer/workshop.ts) at the nearest stall combines six views of the striped awning, boards, vessels and sunlit street. Movement of the highlight accounts for the slope of the cloth and edges of the table. The map excludes moving figures. It refreshes after the camera stops if location, geometry or lighting has changed. A broad, diffuse reflection remains during flight past other counters.

Each of the nine portraits has a [separate lip seam](../src/speech.ts) with a shaded inner surface. The mouth opens only on a speaking turn. Each outfit carries the matching [hat pattern](../src/headwear.ts) through the change of detail. The hair is fitted before the [texture projection](../scripts/face-study.mjs) and simplification so that its outline and colour turn together. The [armour](../src/watchman.ts) follows the same brow and jaw as the wearer. A [GPU test](../tests/browser/headwear.spec.ts) measures the outer profiles of the face and hat in 32 directions and checks the distance above the eye line while a person turns or bows.

## Comparing the two versions

The [atlas](./seven-circles.html#compare) presents 25 pairs taken with both viewport and render buffer at 1920 × 1200. Each pair uses the position, target, field of view, lighting and High quality specified in 3019.21. The earlier scene was built from `5544384` and opened from disk in a separate Chrome context. Even new views such as the overhead court therefore have a matching picture of the previous geometry.

The [atlas builder](../scripts/plates.mjs) checks coordinates to 0.01 mm, lens angle, light preset, actual resolution and collision readiness. Pairs are kept uncropped with no further colour treatment. WebP compression is lossy. Walking phases, birds, wind and water can differ. The records also include 81 camera positions, four portraits, eleven additional lighting views and two checks at 9× magnification. Every new view accumulated 16 subframes. See the [camera and conditions table](./validation/views-3019.21.json).

### Reproduction

Install the dependencies in the [project guide](../README.md) and Google Chrome, then start `npm run dev`. Use the port printed by Vite. Captures take several hundred megabytes. Set `old` to a standalone copy of 3019.20. The following commands build it from the previous commit in a temporary directory if needed.

```sh
prior=$(mktemp -d)
git archive 5544384 | tar -xf - -C "$prior"
(cd "$prior" && npm ci && npm run standalone)
old="$prior/dist/Minas-Tirith.html"
```

In the same shell, run the following from the root of the current version.

```sh
export MINAS_URL=http://127.0.0.1:5173/
export MINAS_WIDTH=1920 MINAS_HEIGHT=1200 MINAS_QUALITY=high
out=output/plates
node scripts/capture-previous.mjs "$old" "$out/prior"
MINAS_OUT="$out/main" node scripts/capture-views.mjs final all
MINAS_OUT="$out/portrait" MINAS_LIGHT=daylight MINAS_WIDTH=1152 MINAS_HEIGHT=2592 \
  node scripts/capture-views.mjs final high-ledge,watch,ridge,arrival
MINAS_OUT="$out/morning" MINAS_LIGHT=morning \
  node scripts/capture-views.mjs final tree,watch,arrival
MINAS_OUT="$out/evening" MINAS_LIGHT=evening \
  node scripts/capture-views.mjs final tree,arrival,watch,gate,afterglow,riverbank
MINAS_OUT="$out/night" MINAS_LIGHT=night \
  node scripts/capture-views.mjs final tree,watch
MINAS_OUT="$out/tele" MINAS_LIGHT=daylight MINAS_ZOOM=9 \
  node scripts/capture-views.mjs final north-window,five-leagues
node scripts/plates.mjs "$out/main" "$out/prior" "$out/portrait" \
  "$out/morning" "$out/evening" "$out/night" "$out/tele"
node scripts/view-catalogue.mjs "$out/main"
npm run standalone
```

After city changes, rebuild the assets and run `npm run survey` first. In the HTTP build, the plan and address links open `Seven-Circles.html` beside `index.html`. For use from disk, keep both standalone files together.

## Memory over repeated flights

By the time the camera reaches the ledge, the [surface index](../src/ground.ts) holds 1,765,144 triangles in 238 layers for grass and tree placement, stone supports and water checks. Each occupied cell used to have its own array. An offset table now points to the start and end of a shared buffer range. Large faces on distant slopes share lists with a check against the original cell bounds. Traversal order is preserved even when two elevations tie.

Lists and auxiliary tables occupy 21.32 MiB, excluding face vertices and vectors. With the new terrain, an array per occupied cell uses 19,779,154 triangle references. The packed index uses 6,586,895. The checksums of the two sets of 2,857,666 samples match. Samples include boundaries and points with no covering surface. Checks include height, three components of the normal and eligibility for planting after accounting for water, paths, yards and the Hallows. See the [measurements](./validation/ground-3019.21.json) and [test method](../scripts/check-ground.mjs).

The [profiler](../scripts/profile-memory.mjs) uses an isolated, clean Chrome profile. In Balanced at 2560 × 1440, the camera returns to the panorama after each 45-second route. Required models load, accumulation finishes and garbage collection runs before measurement. Both versions ran on the same machine.

| Measurement | JS heap before, MiB | After, MiB | Combined RSS before, MiB | After, MiB |
| --- | ---: | ---: | ---: | ---: |
| Initial load | 698 | 37 | 2989 | 2658 |
| Flight 1 | 703 | 42 | 2720 | 2882 |
| Flight 2 | 703 | 42 | 2665 | 2929 |
| Flight 3 | 703 | 42 | 2756 | 2997 |

[Original index](./validation/memory-lists-3019.21.json) · [Compact index](./validation/memory-3019.21.json). The JavaScript heap excludes separate binary buffers. Chrome reports the process list via the DevTools protocol. Resident set size (RSS) is read per process. The sum counts shared pages more than once, so it cannot give the physical footprint of a tab or GPU.

At the last measurement, used JavaScript heap fell by 661 MiB. Binary buffers and external storage rose from 734 to 753 MiB. After the third flight, combined RSS was 241 MiB higher in the new build. This run gives no evidence of an overall reduction in physical browser memory.

At start-up, Chrome separately reported 753 MiB of binary buffers and external storage. After the last return to the starting point the counters showed 1,073 geometries, 87 textures and 133 GPU programs. Over three routes detailed housing peaked at 23.85 MiB of decoded vertices and indices against a 24 MiB budget.

At the Great Gate, switching to High loaded three detailed sectors at 38.35 MiB. Low released all detailed sectors. Returning to Balanced loaded two at 22.49 MiB. The test confirmed that closing the scene freed loaded objects and left no outstanding district requests.

A built version served over HTTP is sufficient to repeat the checks. `test:ground` checks a stored reference checksum. To regenerate the reference data, set `MINAS_REFERENCE` to the URL of the earlier build with matching geometry and the old index.

```sh
npm run test:ground
MINAS_HEADLESS=1 node scripts/profile-memory.mjs 3 output/memory.json
```

The index comparison predates changes to the loader. The [final build with pre-rendering](./validation/memory-flight-3019.21.json) completed three further flights, returning to the same view each time. After garbage collection, used heap was 41 / 42 / 42 MiB and combined Chrome RSS was 2979 / 3041 / 3099 MiB. After the third flight 1,087 geometries, 91 textures and 127 shader programs remained. Tests repeated the release of detailed districts on Low and scene disposal on close.

In a [longer trial](./validation/memory-extended-3019.21.json), the camera travelled the same route ten times in one session. At the panorama after flights three through ten, combined RSS ranged from 3104 to 3117 MiB. Across those eight readings the used heap was 42 MiB and binary buffers and external storage were 753 MiB. GPU programs stayed at 127. This test repeats a fixed route with garbage collection before measurement. In free flight the loaded assets depend on where the camera goes.

## Motion stability and visibility

The [flight measurement](./validation/motion-3019.21.json) covers 14 locations including the bridge, forest track, multi-storey housing, throne room and bank of the Anduin. At each location the camera records the same 33-frame pan twice. Rotation moves the centre by one pixel per frame. Light, waves and poses are fixed. The first nine frames build history. The [script](../scripts/steadiness.mjs) then compares central 352 × 232 regions offset by one column. Both passes use a 1095 × 684 grid for 1440 × 900 output.

| Method | Mean absolute brightness difference, out of 255 | Pixels differing by more than 18 | Four-neighbour local contrast |
| --- | ---: | ---: | ---: |
| One sample | 6.79 | 8.58% | 5.30 |
| Previous frame reprojected | 2.32 | 0.52% | 6.82 |

Smaller motion-compensated differences indicate steadier edges in these conditions. The last column checks whether fine variations in brightness survive. The measurement covers slow rotation near the centre. Water, flags and walking figures need separate visual review.

The [visibility check](./validation/visibility-3019.21.json) covers 20 views plus a vertical view from Mindolluin, each facing four directions. The [script](../scripts/check-visibility.mjs) fixes time, projection and exposure. It compares three versions in each direction, drawing complete groups first, then visible vegetation only, then culling hidden parts of the city and hillside as well. In all 84 triples, every RGBA channel matched at every pixel. Up to 3,391,773 triangles were removed in a single frame. For static surfaces the maximum reduction was 2,116,326. A depth bias of one unit separates the paving from its support. Removing the slope-dependent bias keeps paving behind the city hidden at grazing angles.

```sh
MINAS_OUT=docs/validation/motion-3019.21.json npm run test:motion
npm run test:visibility
```

## Comparison with a full-resolution frame

The [reconstruction check](../scripts/check-reconstruction.mjs) visits fourteen locations including the bastions, the tower passage, the well, the western ramparts and the House of the Stewards. It forces the lowest Balanced step at 2560 × 1440. Two versions of the motion algorithm use the same geometry. The control uses the previous filter at 1401 × 788. The new path uses 1280 × 720, a reduction of 16.5% in primary samples. Shadow, reflection, output and history costs do not fall proportionally. To reduce bright trails across dark doorways, the [motion filter](../src/renderer/resolve.glsl) blends the square roots of current and previous radiance, squares the result and weights it by the degree of reconstruction. A stationary camera still averages linear samples.

At each location the camera takes four 21-frame pans at different speeds and directions. The reference is the same pan at full resolution with regular temporal antialiasing. Two further 17-frame runs translate the camera sideways by one or four screen pixels per frame at subject depth. For each comparison position in these runs, a stationary reference accumulates eight fresh samples at full resolution. Figure poses, waves and light stay fixed within each sequence.

| Motion and filter | Brightness error, out of 255 | Error above 18 | Local contrast | Frame-to-frame error change |
| --- | ---: | ---: | ---: | ---: |
| Pan, previous | 5.48 | 6.36% | 3.31 | 2.09 |
| Pan, new | 4.70 | 4.44% | 4.31 | 1.86 |
| Lateral flight, previous | 6.21 | 7.51% | 3.30 | 4.82 |
| Lateral flight, new | 5.80 | 6.58% | 3.99 | 4.68 |

The first nine frames build history. Four pixels are excluded on each side of the central 448 × 256 region. The first numeric column is the mean absolute difference from the reference. The last gives mean absolute changes in that error after nominal motion compensation. Lateral displacement varies with depth, so parallax affects that metric too. Contrast is measured relative to four neighbours. The references give 5.80 and 5.82 respectively.

Mean error fell in 56 of 56 pans and 24 of 28 lateral runs. At the well, lateral motion increased error by 0.090 and 0.106 out of 255 at one and four pixels per frame respectively. At four pixels per frame it rose by 0.014 in the tower passage and 0.115 in the House of the Stewards. [Individual sequences](./validation/reconstruction-3019.21.json) are recorded separately. Results describe the central patch. Fast flight close to leaves, people and specular highlights requires additional visual assessment.

```sh
MINAS_OUT=docs/validation/reconstruction-3019.21.json npm run test:reconstruction
```

## The camera tour and the film

Press **V** to begin the [sixteen shots](../src/tour.ts). The camera travels from the stream across the Pelennor and through the Great Gate to the houses with outside stairs and the potter’s stall. The terraces and Seventh Gate lead to the fountain and the Hall of the Kings. The closing views look over the Citadel, across the mountain ledge, along the riverbank and towards the north side of the city. Space pauses the tour. Use `[` and `]` to change shots.

The [4K recording](./validation/tour-3019.21.json) uses the same camera paths. Before each shot, the [recording script](../scripts/render-film.mjs) waits for the district to load. It advances the camera and renders the scene eight times per exposure. The [shutter](../src/renderer/shutter.ts) integrates linear HDR light after highlights and defocus. Tone mapping runs once per frame. A 180° shutter at 24 fps gives a 1/48 s exposure. The recording uses High quality, lens effects and a fixed 1× scale. Its 18,432 samples produce 2,304 frames at 3840 × 2160. The silent H.264 film runs for 96 seconds in an MP4 container. The target bitrate for 4K is 80 Mbit/s. The actual average depends on motion and image complexity. Both films carry [English chapter titles](../scripts/tour-print.mjs) with a keyframe at the start of every shot. You can jump directly to the outer stair, the Seventh Gate or the Tower Hall. Offline recording time is independent of interactive playback performance.

The [film check](../scripts/check-film.py) compares presentation timestamps against 24 fps and tests access to each chapter. Both movies also decode to 192 × 108 for inspection. No repeated neighbouring frames or uniform frames were found. See the [verification report](./validation/film-3019.21.json).

Near the middle of each of the 16 shots, the [recorder](../scripts/render-film.mjs) saves a colour reference before H.264 encoding. It averages each RGB channel in a 16 × 9 grid of regions. The [decoder check](../scripts/check-film.py) compares the same regions at the corresponding timestamp. Mean absolute differences were 0.36 out of 255 for 4K and 0.39 for 1080p. The largest mean error on any sampled frame was 0.63. This can reveal an overall colour or exposure shift. It does not measure fine detail loss.

To reproduce the recording, use Chrome with WebCodecs, FFmpeg, ffprobe, Python 3 with NumPy and a running development server. Substitute the actual Vite port. The default destination is `dist/Minas-Tirith.mp4`. Move it out of `dist/` before the next build.

```sh
MINAS_URL=http://127.0.0.1:5173/ MINAS_WIDTH=3840 MINAS_HEIGHT=2160 MINAS_SHUTTER=8 MINAS_BITRATE=80000000 npm run film
ffmpeg -i dist/Minas-Tirith.mp4 -map 0:v:0 -map_metadata 0 -map_chapters 0 \
  -vf scale=1920:1080:flags=lanczos -an -c:v libx264 -preset slow -crf 15 \
  -pix_fmt yuv420p -g 48 -force_key_frames source -movflags +faststart dist/Minas-Tirith-1080p.mp4
python3 scripts/check-film.py
```

### From the Great Gate to the Hallows

The second [camera sequence](../src/tour.ts) lasts 86½ seconds and has twenty shots. Select the play button under the search box in Places, or open the viewer with `?tour=defences`. Each shot has its own starting time in the life of the city. Time stands still while a district loads or the visitor pauses. The street, weather and lights share this clock. When the visitor leaves the tour, the city continues from the last frame. The first tour keeps its original continuous clock.

To record this route set `MINAS_TOUR=defences` in the film command above. The default destination for this recording is `dist/Great-Gate-to-Hallows.mp4`. Substitute this name for the original stem when making the smaller print and pass the path to the 4K file as the first argument of `scripts/check-film.py`. At 24 fps the recording contains 2,076 frames.

The [exposure record](./validation/tour-defences.json) covers all twenty shots at eight samples per frame and a 180° shutter. The [decoder report](./validation/film-defences.json) found no consecutive repeated frames in either file. All twenty chapter starts were seekable in both. The mean RGB difference at the reference frames was 0.36 out of 255 at 4K and 0.49 at 1080p.

### The Seven Circles album

Open **Gallery.html** beside the films to browse chapters and original photographs. The cover looks over the city from the shoulder of Mindolluin. Chapter previews show a frame near the middle of each shot. Playback starts at its first timestamp. When paused, the arrows show the middle of the adjacent shot to avoid freezing on a dissolve. Switching between 4K and 1080p preserves time and pause state. **Visit in 3D** opens the selected shot’s reference view and lighting. The camera moves away from that reference during the film.

The [photograph catalogue](../scripts/album/places.mjs) contains 61 images from 54 exposures. Each exposure uses the running scene on High with 16 samples. Seven 6000 × 3375 views appear twice, as numbered landscape posters with lettering and as clean wallpapers. The fourteen 5160 × 2160 Cinema views use a wider projection during rendering. The remaining sets contain 24 landscape views at 3840 × 2160, three portraits at 1920 × 4320 and six tall posters at 2016 × 6000. Open a photograph to compare morning, daylight and evening, click to inspect at 100%, then drag to pan. Arrows change pictures. Escape closes the viewer.

The [offline album test](../scripts/album/check.mjs) in Chrome covers seven viewport sizes, all 61 originals, camera and light links, exact chapter entry for 16 shots and resolution changes while paused. The [build instructions](../README.md#offline-film-and-print-album) use a folder of extracted files. The viewer and atlas work independently of the movie and album.

The [public exhibition](https://watchmesink.github.io/minastirith/) keeps the interactive city under `city/`. It loads previews first and full-size WebP images on demand. The streaming copies use 1080p and 720p. Small screens and connections with data saving enabled start at 720p. The [release](https://github.com/watchmesink/minastirith/releases/tag/v3019.21) contains the lossless PNGs and the two higher-bitrate movie files.

## Performance

Two flights on 20 December 2026 used headless Chrome 159 on the M2 Max, Balanced at 1×. Both followed the same route for about 44.3 seconds after warmup. Each ran alone with a fresh profile. The published edition below used a different browser build and higher system load, so these flights cannot isolate a speed change caused by the new model.

| Viewport | Frames sampled | Mean fps | Median fps | Lowest one-second fps | 95th percentile, ms | Motion resolution range | Host CPU |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| [1680 × 1050](./validation/defences-1680.json) | 2276 | 51.40 | 59.88 | 30.00 | 33.4 | 920 × 575 to 1277 × 798 | 13.94% |
| [2560 × 1440](./validation/defences-2560.json) | 2463 | 55.62 | 59.88 | 44.00 | 33.3 | 1280 × 720 to 1946 × 1095 | 14.50% |

### Published edition

Measured on 14 December 2026 on an Apple M2 Max with 64 GiB of unified memory, macOS 26.7.3, headless Chrome 158.0.8127.109 and ANGLE Metal. Balanced, 1× output scale. The browser renders once per `requestAnimationFrame` callback. Times include district loading and scheduling. Each [run](../scripts/benchmark.mjs) lasts 45 seconds and passes 21 checkpoints. Frame interval statistics exclude the first 750 ms. GPU work counters span the entire flight. Each viewport ran twice in succession. Screen and window resolution, scaling and refresh rate all matter when comparing results.

| Viewport and run | Frames sampled | Mean fps | Median fps | Lowest one-second fps | 95th percentile, ms | Longest frame, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [1680 × 1050 · 1](./validation/3019.21/benchmark-chrome-balanced-1.json) | 2113 | 47.70 | 59.88 | 31.94 | 33.4 | 50.1 |
| [1680 × 1050 · 2](./validation/3019.21/benchmark-chrome-balanced-2.json) | 2130 | 48.12 | 59.88 | 34.43 | 33.4 | 50.1 |
| [2560 × 1440 · 1](./validation/3019.21-qhd/benchmark-chrome-balanced-1.json) | 1608 | 36.29 | 30.03 | 19.32 | 50.0 | 66.8 |
| [2560 × 1440 · 2](./validation/3019.21-qhd/benchmark-chrome-balanced-2.json) | 1635 | 36.91 | 30.03 | 26.56 | 49.9 | 50.1 |

Across the four flights, average utilisation of all 12 CPU cores ranged from 53.5% to 64.3% per run. One-minute system load before and after the flights ranged from 38 to 63.6. These are whole-machine figures including the browser. GPU utilisation was not measured separately.

The peak was 17,164,806 triangles in a frame including repeated draws for secondary projections. Up to four detailed districts were loaded together in the most demanding part of the route. Leave adaptive resolution enabled for smoother motion. Lower the resolution in settings if necessary.

### The first flight

The [loader](../src/engine.ts) prepares terrain, figures and vegetation in parallel with decoding the primary textures. After four seconds, late detailed models stop blocking this stage. The first frame still needs the city, materials and light. The detailed model replaces the distant terrain when it arrives. A [delayed-file test](../tests/browser/exploration.spec.ts) exercises that path. The collision index loads separately. Orbit is available while it loads.

A [preflight draw](../src/renderer/preflight.ts) uses an 8 × 8 buffer. It prepares program variants for individual and instanced objects, depth, foliage, spray, shadows and reconstruction in motion. This matters particularly for market stalls on the third circle and the throne room, both hidden at start-up. The [district loader](../src/assets.ts) keeps one material of each type alive so unloading a distant street need not force shader recompilation. The main frame with shadows and reflections completes before the splash screen disappears. On the first smooth descent, [grass placement](../src/ground.ts) and pasture buffer filling start at different heights above the local surface while both sets are still hidden.

In the earlier 3019.21 build with the same geometry, some of this work happened during the first movements. The table gives the longest intervals between frames in two consecutive flights. It excludes preparation time before the flight.

| Window | Run | Before preflight, ms | With preflight, ms | New programs at finish |
| --- | ---: | ---: | ---: | ---: |
| 1680 × 1050 | 1 | [683.2](./validation/3019.21-startup/benchmark-chrome-balanced-1.json) | [50.1](./validation/3019.21/benchmark-chrome-balanced-1.json) | 0 |
| 1680 × 1050 | 2 | [116.7](./validation/3019.21-startup/benchmark-chrome-balanced-2.json) | [50.1](./validation/3019.21/benchmark-chrome-balanced-2.json) | 0 |
| 2560 × 1440 | 1 | [633.3](./validation/3019.21-startup-qhd/benchmark-chrome-balanced-1.json) | [66.8](./validation/3019.21-qhd/benchmark-chrome-balanced-1.json) | 0 |
| 2560 × 1440 | 2 | [116.8](./validation/3019.21-startup-qhd/benchmark-chrome-balanced-2.json) | [50.1](./validation/3019.21-qhd/benchmark-chrome-balanced-2.json) | 0 |

Counts use WebGL cache snapshots at the start and end of a route. A transient program released during the flight escapes the count. Detailed layers were ready at the start of all four runs. Before the first flight the time from page open to the start of measurement was 8.6–9.2 seconds, including a 1.5-second pause after navigation was ready. CPU use averaged 81.5–84.8% in the original runs and 53.5–64.3% in the final ones. This may account for some of the difference in stalls. The set of programs and compilation times can differ on other GPUs.

```sh
MINAS_WIDTH=2560 MINAS_HEIGHT=1440 MINAS_OUT=docs/validation/3019.21-qhd npm run benchmark -- balanced 2
MINAS_WIDTH=1680 MINAS_HEIGHT=1050 MINAS_OUT=docs/validation/3019.21 npm run benchmark -- balanced 2
```

### Checks on still images

The same 33 views were taken before and after the loader changes, on High with 16 samples at 2.5 seconds. The [comparison](../scripts/album/compare.mjs) matches position, target, field of view, lighting, scale, render size and exposure time. Both runs reported zero near-plane clipping and WebGL errors. The [per-frame results and SHA-256 values](./validation/preflight-3019.21.json) describe the pictures straight from the viewer, before video compression.

Of 33 PNG files, 23 matched byte for byte. Of 296,524,800 pixels, 88,142 changed. Only 9,483 (0.0032%) differed by more than three 8-bit levels in any channel. The largest local difference was 76 levels on distant treetops behind the White Tower in the 2016 × 6000 portrait. Mean absolute error for each image stayed below 0.0031 levels per channel. This compares two start-up paths for the same model. The [source review](./SOURCES-3019.21.md) checks the architecture against Tolkien’s descriptions.

Use `node scripts/album/capture.mjs` twice with different output directories and `MINAS_URL` values to compare builds. When both runs contain the widescreen sets, the comparison includes their 21 additional camera exposures. The original 33-image report predates those sets. Lettering is added after capture.

```sh
node scripts/album/compare.mjs output/reference output/repeat output/plates.json
```

## Browser verification

The [defences and Hallows iteration](DEFENCES-AND-HALLOWS.md) passed 204 TypeScript tests, 165 Python tests and 55 Chrome checks. These cover the western route, the fit of headwear and all 32 White Tower windows after dark. The earlier test counts refer to the model used for the published film.

That preliminary suite passed 175 TypeScript tests across 30 files and 146 Python tests. These cover stairs, openings, junctions with rock, routes, Citadel layout and house placement. See the [README](../README.md#verification-and-capture) for commands.

The [current Chrome run](./validation/chrome-tests.json) completed 55 checks. They include selecting plots by map and address, entering from the atlas, all 25 comparison pairs in the atlas, the new bilingual comparisons, the cross-section at three window sizes, quality switching, free flight with pointer lock, collisions, 9× magnification, animation, pause, keyboard input, recovery after failed loads and flight with delayed terrain.

The [production check](./validation/production-tests.json) exercises the same build at the root of a local server and under a nested path. It checks texture and model URLs, return from the standalone atlas, entering and leaving flight, access to the collision index, playback from the comparison gallery and the message displayed with WebGL disabled. Run these commands from the repository root.

```sh
npm run build
python3 scripts/serve-production-check.py --port 8139
```

Run the client in a second terminal.

```sh
node scripts/check-production.mjs http://127.0.0.1:8139/ http://127.0.0.1:8139/exhibits/minas-tirith/
```

The [offline check](./validation/offline-3019.21.json) copies only the three HTML files into an empty directory with spaces and a non-ASCII character in the name. A new Chrome profile with networking disabled verifies decoding and checksums for all 78 atlas plates, the cross-section, navigation from plan to city, nine places in 3D, camera placement and both tours. It follows the tour link from the comparison gallery into the viewer and advances from the mountain to the bastions. The comparison file adds 67 images, of which 64 are used in each language. The gate study, the plan of the Hallows and the section through the hill each have a Russian and an English edition. All 22 views of the 21 locations link to the 3D viewer with the light used for the corresponding shot. No HTTP or HTTPS requests occurred. SHA-256 hashes of all five documents embedded in the atlas matched the sources. Links to publications on the web require a connection when opened.

```sh
npm run portable
npm run test:offline
```

The archive contains the scene, atlas, comparisons, keyboard guide and licences. The [packager](../scripts/portable.py) reads the archive back to verify every file’s CRC. The film and original stills are separate downloads.

### WebKit and Firefox

The [two-engine test](../scripts/check-engines.mjs) visits sixteen places in each of four configurations, then starts, pauses and exits the tour. All 64 visits completed. The close views include the gate sentry, the winged helm, a boy on the steps and the lamp shop. WebKit 26.0 used reversed depth and Firefox 141.0 conventional depth. Both supported HDR and accumulated eight samples in every settled frame. A separate check measures water brightness on the first transition from daylight in the city to the river in evening light. Both sky panoramas preload for that transition. If a network interruption prevents loading, a retry refreshes the reflection textures.

The served version uses only its own origin. Firefox opened the local copy offline. Playwright’s offline setting on WebKit blocks even local file navigation, so the test intercepted HTTP and HTTPS instead. File-based runs made no network requests. There were no WebGL errors. Firefox warned about a missing parallel compilation extension and an unused vertex shader output. The [full report](./validation/engines-3019.21.json) covers Playwright browser builds on macOS. Results may differ on other hardware.

To repeat the check, use a fresh standalone build and keep the server from the previous section running.

```sh
npx playwright install webkit firefox
MINAS_URL=http://127.0.0.1:8139/ MINAS_REPORT=docs/validation/engines-3019.21.json npm run test:engines
```
