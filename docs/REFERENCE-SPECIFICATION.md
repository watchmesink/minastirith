# Minas Tirith — reference specification

Established before geometry, 25 September 2026. Units are metres. The scene depicts the intact city early in T.A. 3019, before the siege: the old White Tree is dead and leafless. It is an original interpretation, not a scan or a recovered film production asset.

The [5 October mountain revision](TERRAIN-REFERENCES.md) records the additional film still and Tolkien drawing inspected for revision 3019.11. Revision 3019.12 adds a higher-detail architectural vocabulary, living-city layout and regional landmarks; it continues to treat film, Wētā photographs, Tolkien's text and maps as distinct evidence with different limits.

## Authority and evidence

1. **Architectural appearance:** Peter Jackson, *The Lord of the Rings: The Return of the King* (2003), arrival at Minas Tirith. The reference frame reproduced on [Wikipedia](https://en.wikipedia.org/wiki/Minas_Tirith#Film) is saved as `references/film-arrival.jpg`. Use the pale, densely built terraces, dark narrow roofs, carved stone, tall citadel, and sheer prow. The frame does not resolve rear streets.
2. **Supporting elevations:** [Wētā Workshop, Minas Tirith environment](https://www.wetanz.com/us/minas-tirith), product photographs 002–007 (2022 release). Wētā describes this collectible as based on the film miniature. It is a derivative sculpture, not a dimensioned survey of the shooting miniature. Use its front, side, rear, and high-angle photographs to constrain silhouettes and architectural vocabulary. Do not treat its mountain base as the extent of Mindolluin.
3. **Published geography:** J.R.R. Tolkien, *The Return of the King*, Book V, chapter 1, “Minas Tirith”; V.4, “The Siege of Gondor”; V.8, “The Houses of Healing”; VI.5, “The Steward and the King”; Christopher Tolkien's published map of Rohan, Gondor and Mordor. Chapter references are edition independent. The extract and primary-source citations in [Minas Tirith](https://en.wikipedia.org/wiki/Minas_Tirith#Description) were consulted; the working map below was inspected directly. A published map facsimile has not been independently digitized into this repository.
4. **Original working geography:** [Tolkien Estate, Maps](https://www.tolkienestate.com/painting/maps/), “Map of Rohan, Gondor and Mordor”, c.1948, saved as `references/tolkien-gondor-original.jpg`. The Estate explicitly says Christopher re-drew it for publication. Use the western bank of Anduin, White Mountains west of the city, Osgiliath to the northeast, and the eastern mountain barrier. Draft markings and annotations are not additional canonical settlements. The early bird's-eye Mordor map on the same page is an earlier conception and is not the placement authority.

The local reference images are retained for private study and comparison, outside `public/` and the production build. Their copyright remains with the respective holders. They are not original application textures or redistributed game assets.

## Coordinate system

Three.js world: +X east, +Y up, −Z north. The first-circle ground is Y=0. The city centre is near (0,0,0); the Great Gate faces east. The parametric source and GLB writer use this exact orientation without an axis conversion. All source and exported geometry use metre scale. Following the user's explicit revision, the asset pipeline is Python/NumPy plus glTF Transform, with no Blender dependency. Editable models are the geometry recipes, scene parameters, building layout, and viewpoints in `assets/source/`.

## Structural constraints and working dimensions

| Element | Model constraint | Evidence / interpretation |
| --- | --- | --- |
| Walled levels | Exactly seven, separately named | Book V.1; film and Wētā |
| Citadel court | 213.36 m above gate (700 ft) | Explicit book dimension |
| White Tower | 91.44 m from its base to pinnacle (50 fathoms / 300 ft) | Explicit book dimension |
| Total tower elevation | 304.8 m | Derived from the two published dimensions |
| First circle radius | 410 m | Reconstruction scale; no published city diameter |
| Terrace radii | 410, 352, 294, 236, 184, 134, 86 m | Proportional reconstruction from film/Wētā silhouette |
| Terrace ground heights | 0, 35.56, 71.12, 106.68, 142.24, 177.8, 213.36 m | Equal structural allocation, an interpretation; not seven independently measured canonical heights |
| Gates | East; alternating north/south offsets on intermediate levels; seventh approached through the spur | Book V.1. Precise angles and routing are reconstructed |
| Rock prow | Faces east, reaches citadel level; continuous with western rock and saddle | Book V.1 and film; individual rock facets inferred |
| Mountain | Mindolluin west, with a continuous rising shoulder joining the city's rear spur | Published geography; terrain elevations and precise mountain profile reconstructed |
| Mountain range | A connected west-northwest crest ends at Mindolluin; long descending buttresses frame open northern/eastern approaches; Ephel Duath runs north–south beyond Anduin | Tolkien's Gondor map and the film arrival silhouette; exact crest coordinates are reconstructed in `landforms.py` |
| Palace / mountain contact | Rear hall wall X=−62.5; rock contact X=−62.25; nominal front crest Y=279; ridge rises west into Mindolluin | Revision 3019.10 reconstruction requested by the user. Direct contact and exact profile are not independently established by the available film or collectible views |
| Houses of Healing | Sixth circle, southern gardens looking toward the river | Book V.8; footprints reconstructed from film vocabulary |
| Rath Dínen | Exterior tomb street behind citadel, accessed from sixth circle | Book V.1/V.7. Tomb footprints and west saddle reconstructed |
| Anduin | East of city; flows from north toward south | Original map and published geography |
| Osgiliath | Northeast, on both banks; background ruins | Published geography; placement is a schematic distance interpretation |
| Pelennor | Cultivated fields, orchards, roads, scattered farms and grazing/standing horses within Rammas Echor | Book V.1 supports cultivation; herd presence and locations are reconstruction |
| Planting | Orchard rows, field boundary trees, riverbank groves and trees on lower foothills | Orchards are supported by V.1; exact grove locations, species, density and seasonal foliage are reconstruction |
| Rammas Echor | Encloses fields, includes road gates, approaches river | Book V.1/V.4; exact outline and scale reconstructed |

Buildings use 3–3.5 m storeys, 2.4–3 m ordinary door heads, and 4–8 m local streets. Roofs, defensive structures, and monumental doors use their own larger scale. Texture coordinates are in metres, with a consistent stone course height. Streets hidden in the sources, shop fronts, stairs, ramps, small courtyards, farms, and planting are explicitly **reconstruction**.

## Film / book decisions

- Use the film's pale outer masonry. Tolkien describes the first wall as dark/black, akin to Orthanc. This deliberate film appearance choice is visible in the scene notes.
- Keep the book's cultivated Pelennor and the Rammas Echor. The film's predominantly open, empty plain is not used as the geographic specification.
- Retain the stated 700 ft court and 300 ft tower. Film perspective and the collectible cannot independently establish absolute dimensions.
- Keep the existing dead White Tree and pre-siege city. The wall trebuchets are static, uncrewed defensive emplacements; no active siege, invading army, battle damage, post-coronation sapling or modern settlement is depicted.
- The city is an exterior reconstruction. Recessed windows and doors have opaque backs; buildings are not furnished interiors.
- Regional distances are inferred, not survey data. Use the scene manifest and landscape notes to identify the actual model positions; do not describe them as authoritative mileages.
- The Rammas Echor stays on the western bank of the Anduin. Its exact line and road openings are reconstructed. Osgiliath is represented by background ruins on both banks to the northeast; no production plan or archaeological survey is implied.
- Every authored landmark remains a reconstruction. A source-linked viewpoint identifies the comparison evidence, not a claim that the full modeled footprint, ornament or unseen elevations are documented.
- Revision 3019.9 brought the main Mindolluin form 700 m east and joined the far western end of the rock spur. It retained a 412.5 m flat shelf between that end and the palace's rear wall.
- Revision 3019.10 removes that rear shelf. A separate closed cliff meets the rear hall wall with a 0.25 m overlap to avoid a seam, rises above its 252.36 m roof ridge, and merges into the main terrain westward. The hall's embedded rear facade has no windows or projecting buttresses. The narrow northern flank leaves Rath Dínen and its approach exposed. This direct palace contact implements the requested reconstruction; neither its dimensions nor the unseen rear elevation are presented as newly verified film/book evidence.
- Landscape planting uses varied broad crowns, pines and cypresses. The old White Tree in the Court of the Fountain remains leafless. The orchards and groves express an intact cultivated landscape before the siege; their precise species and distribution are inferred.
- Revision 3019.12 uses the film's pale stone, arched window rhythm, irregular lead/slate and flat roofs, domed civic roofs, and stepped wall towers as the architectural guide. Wētā's front/rear photographs support broad silhouettes and close rock-city relationships; they are derivative views, not measured elevations. Fourteen reusable house kits and the Great Gate/Citadel ornament are authored interpretations of details that the available references do not fully resolve.
- Four images supplied with the 18 November 2026 request guided the detail pass. They are not stored in this repository: a labelled plan of the city with a Citadel inset (White Tower, King's House, Great Hall of Feasts, Court of the Fountain), a Wētā collectible product photograph, a 3D render of unknown authorship showing the hall front and fountain court, and a photograph of a physical scale model. They informed the stepped hall gable between twin towers, the four quadrant lawns around the tree and fountain, the round towers and spires on every ring, and a feast hall and King's House beside the court. They are unverified secondary sources. None is dimensioned, and the plan's building positions are one interpretation of the text, so the modeled forms and positions remain reconstruction.
- The 490 visible agents in `population.json`—residents, stall traders, shoppers, wall sentries, gate and Citadel guards, soldiers, children, dogs, farmers, riders, carts, paddock horses, cattle, goats and birds—are deterministic scene dressing, not a canonical census or a claim that every figure is visible in a particular film frame. They follow reconstructed streets, ramps, wall walks, the east road, farm tracks and terrain; dynamic actors are excluded from collision. The four black-clad guards around the White Tree follow the book's Guards of the Citadel (V.1); their number, posts and box-built form are reconstruction.
- The seven beacon towers, causeway forts, Harlond quay and broken Osgiliath bridge are regional reconstructions guided by the Tolkien map and narrative geography. Their exact locations, forms and completeness are not established by the available film images or map. The beacon towers stand on the Mindolluin ridge behind the city for the skyline; the book's seven beacon-hills run far to the west toward Rohan and lie outside the modeled region. The roadside stable east of the Great Gate, the third-circle market and the wall trebuchets have no specific source and are reconstruction.

## Comparison protocol

Capture fixed views at the structure, landmark, and material stages. Record view position and target, field of view, lighting, resolution, asset revision, and differences. Frontal: seven contours and prow. Overhead: wall count, alternate gates, saddle, city footprint. Oblique: tower height, terraces, building density and mountain attachment. The `palace` camera at [120,310,170], targeting [−60,238,−5] with a 52° field of view, checks direct hall/rock contact; a distant arrival image alone cannot establish that join. At street scale inspect Great Gate, an intermediate gate, a roof alley, Court of the Fountain, and Healing gardens. Keep unresolved mismatches in `VALIDATION.md` rather than calling them verified.
