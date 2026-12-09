# Validation and measured performance

Recorded on **25 September 2026**. Final geometry revision: **3019.8**. Chrome and Firefox checks used the production `dist/` build, served locally over HTTP. Safari's manual observations cover revision **3019.7** and are explicitly narrower in scope.

This delivery is a working, original procedural reconstruction. It is not a photogrammetric model or a faithful reproduction of every film elevation. The functional checks below pass; the visual differences and incomplete Safari coverage remain part of the acceptance record.

At 1440p, the native Chrome runs averaged **59.59–59.66 FPS**, with **48.97–49.97 FPS** in their slowest approximately one-second windows. Native Firefox averaged **59.03 FPS**, with **49.96 FPS** in its slowest window. These runs approach the 60 FPS target and exceed the 30 FPS minimum over those windows; occasional individual frames take longer.

## Automated checks

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript and Vite production build | Passed | [Build log](validation/production-build.log) |
| Vitest | 26 passed, four files | [Unit test log](validation/unit-tests.log) |
| Python geometry checks | 10 passed | [Geometry test log](validation/geometry-tests.log) |
| Chrome acceptance scenarios | 9 passed | [Browser log](validation/chrome-tests.log), [JSON report](validation/chrome-tests.json) |
| Firefox native checks | 10 passed, including performance recording | [Firefox report](validation/firefox-tests.json) |
| Root and nested static deployment | Both passed | [Production report](validation/production-tests.json) |
| Fixed camera captures | 22 completed, zero recorded page errors | [Comparison gallery](comparisons/index.html) |
| Delivery integrity | All 56 public files match `dist/`; local documentation links resolve | [Delivery audit and build hashes](validation/delivery-audit.json) |

The unit and exported-geometry checks cover:

- Seven ascending levels, alternate intermediate gate offsets, metre units and geographic axes.
- Valid local GLBs, correct manifest byte lengths and preserved UV attributes in every render GLB.
- All seven gate openings and all six tunnels through the prow using the exported collision index.
- Saved camera positions outside collision surfaces, the White Tree and Rammas Echor obstacles, and a 6,000-sample flight through the performance route.
- Swept movement, wall sliding, rapid travel and invalid collision data.
- Nonintersecting ordinary house footprints, outward roof normals, both exposed arch end faces, ground clearance and matching near/far terrain edges.
- Leafless tree geometry, riverbank/channel joins, western-bank Rammas placement and Osgiliath ruins on both banks.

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
- Rendering, district streaming and browser scheduling are included. The first route streams nearby districts; a repeat may reuse cached districts. These are not cold-network download benchmarks.
- Peak counters include all rendering passes. They are drawn-triangle counts, not unique model triangles. Up to 12 districts were resident during the route; residency does not imply they were all simultaneously visible.
- Mean FPS is frame count divided by sampled time. Median FPS is the reciprocal of median frame time. `onePercentLowFps` is the reciprocal of the 99th-percentile frame time, **not** the average of the slowest one percent of frames.
- `minimumOneSecondFps` is the slowest moving window of approximately one second, as implemented by `summarizeFrames` (windows of at least 950 ms). The longest individual frame is reported separately.

### Final route measurements

| Browser / run | Mean FPS | Median FPS | Slowest ≈1 s FPS | Reciprocal p99 FPS | Longest frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome, native window, first route | 59.59 | 59.88 | 48.97 | 56.82 | 83.40 ms |
| Chrome, native window, repeat | 59.66 | 59.88 | 49.97 | 56.50 | 83.40 ms |
| Firefox, native window, first route | 59.03 | 60.02 | 49.96 | 30.03 | 100.00 ms |
| Chrome, headless Metal, first route | 54.40 | 59.88 | 30.00 | 29.94 | 200.10 ms |
| Chrome, headless Metal, repeat | 59.03 | 59.88 | 35.00 | 59.52 | 150.00 ms |

Raw frame intervals and metadata:

- [Chrome native first route](validation/benchmark-chrome-balanced-headed-1.json)
- [Chrome native repeated route](validation/benchmark-chrome-balanced-headed-2.json)
- [Firefox native route](validation/benchmark-firefox-balanced-headed-1.json)
- [Chrome headless first route](validation/benchmark-chrome-balanced-1.json)
- [Chrome headless repeated route](validation/benchmark-chrome-balanced-2.json)

The final recorded routes reached **577 draw calls**, **11,306,362 drawn triangles** and **12 resident districts** at their respective peaks. The native runs are close to the 60 FPS target; the 30 FPS minimum is met over the approximately one-second windows in all final runs. The first headless Chrome route averages below the 60 FPS target; individual streaming/scheduling stalls in both modes also exceed a 33.3 ms frame budget. These short traces do not certify a strict per-frame minimum or every possible view. Performance/High quality, alternative rendering scales and evening lighting were not separately benchmarked. Chrome's benchmark harness requests Metal and GPU acceleration; these results cover that rendering configuration.

For diagnostic context, Firefox headless on revision 3019.7 measured 13.83 FPS mean and 12.57 FPS over its slowest second. The native browser performed much better. The [headless record](validation/benchmark-firefox-balanced-headless-1.json) is retained, but its different route and mode make it unsuitable as the final native-desktop result. The exact reason for the mode difference was not isolated. Firefox's WebGL renderer string is privacy-sanitized to “Apple M1, or similar”; it is not the actual hardware model.

No Safari benchmark result is available.

## Reference and close-view comparison

The [reference specification](REFERENCE-SPECIFICATION.md) records authority, dimensions and film/book differences. The [gallery](comparisons/index.html) contains the film frame, Wētā supporting photograph and current model views. Camera coordinates, target, field of view, resolution, lighting, quality, revision, source ID and timestamp are retained in the capture JSON files.

The 22 captures comprise three structure views, five landmark views, twelve final daylight views and two evening views. Structure/landmark stages are reproducible diagnostic render modes of the current revision, not a fabricated chronology of production milestones. A [contact sheet](comparisons/contact-sheet.jpg) provides an overview.

| Area | Findings | Remaining differences / limits |
| --- | --- | --- |
| Structure: frontal, overhead, oblique | Seven stepped walls, eastern prow, tall citadel and western saddle are visible. The court is 213.36 m and the tower pinnacle 304.8 m above the gate. | Equal terrace rises and very regular circular geometry are stronger than in the film reference. The western saddle and mountain attachment are schematic. No registered camera match or true overhead reference photograph was available. |
| Gate arrangement and routes | Intermediate gates alternate north/south; seven openings and six prow tunnels pass exported collision checks. Ramps join levels. | Precise angles, tunnel profiles, retaining structures and street routes are reconstructed. The Great Gate's carving, door decoration and flanking figures are simplified. |
| Citadel and White Tree | Tower, court, fountain and a dead, leafless tree are separately authored. The tree uses continuous tapered curved limbs. | Tower ornament, halls and court layout are interpretations. The tree is sparser and more stylized than the film prop; the water is a simple surface. |
| Healing and Rath Dínen | Healing precinct occupies the southern sixth circle; hallows occupy the rear northern shoulder with a connected approach. | Plans, garden planting and tomb elevations are inferred. The gardens are restrained and the tombs use repeated forms. |
| Streets, roofs and courtyards | Doors and windows have recesses; roofs, arches, parapets, buttresses and stairs have modeled surfaces. The close gate, alley, healing and court views show readable masonry and paving. | Houses share recurring kits and narrow footprint families. Carved ornament and small props are limited. The inspection samples selected places rather than all 680 buildings. Interiors are opaque exterior boundaries. |
| Surfaces and detail transitions | All render GLBs retain UVs; ordinary buildings and landmarks use common metre-scale maps. Higher detail dissolves over approximately 600 ms while the distant version remains available. | Repeated masonry/roof textures can be recognized at close range. Dither can be visible during replacement; collision uses massing rather than every decorative recess. No comprehensive automatic texture-stretch metric was used. |
| Landscape | Mindolluin is west; Anduin is east and runs north/south; Osgiliath sits northeast on both banks; Rammas stays west of the river. Farms and roads occupy the Pelennor. Channel banks and terrain boundaries have numerical checks. | Mountain silhouettes and farmland boundaries are conspicuously procedural. Terrain lacks reference-specific erosion and geology. Regional distances, river width and ruin layouts are inferred. |

The final views show no obvious open roof surfaces or missing arch end faces in the sampled locations. Automated normals, footprint and terrain-boundary checks provide additional evidence. This is not an exhaustive surface-by-surface survey, and the remaining visual differences prevent a claim of film-miniature fidelity.

Wētā's photographed collectible is a derivative of the film miniature, not a surveyed production model. Tolkien's c.1948 working map was inspected separately from its draft status; a published Christopher Tolkien map facsimile was not independently obtained. Regional placements are therefore qualitative and the exact model distances remain interpretations.

## Static delivery and asset audit

The production server was checked at both `/` and `/exhibits/minas-tirith/`. Each returned the complete scene with working relative URLs, ready collision data, free-flight capture/release and the WebGL fallback. No external runtime requests or page errors were recorded. The `.gz` collision response was served verbatim without `Content-Encoding`; the gzip signature `[31, 139]` and successful browser decompression were checked. The loader also handles HTTP-decoded responses, but that server configuration was not separately deployed in this check.

| Delivered component | Size / count |
| --- | --- |
| Complete `dist/` | 104,336,690 bytes; 60 files |
| Four initial scene GLBs | 9,853,744 bytes |
| Runtime surface maps | 18 WebP files; 2,600,320 bytes |
| Editable PNG masters | 18 files; 15,152,833 bytes |
| Uncompressed GLB exports | 31 files; 405,547,176 bytes |
| Collision index | 605,838 triangles; 131,071 nodes; 6,731,015 bytes gzip / 27,053,024 bytes decoded |
| Ordinary architecture | 680 houses; 12 districts; medium and high district exports plus the combined distant city |

Geometry recipes, surface generators, layouts and source exports remain editable without Blender. Meshopt compresses delivery geometry. WebP is transfer compression; textures are decoded to ordinary GPU textures, not KTX2/Basis GPU-compressed storage. Reference photos, source exports and development tools are outside `dist/`. Local font, Three.js and Meshoptimizer license notices are included in the production build.

Launch, rebuilding, recapturing and repeatable benchmark commands are in the [README](../README.md). Asset conventions and reconstruction decisions are in [Asset production](ASSET-PRODUCTION.md).
