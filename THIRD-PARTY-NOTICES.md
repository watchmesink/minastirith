# Licenses and provenance

## Runtime dependencies

| Component | Source | License / local notice |
| --- | --- | --- |
| Three.js 0.180.0, including its addons | https://threejs.org/ | MIT — `public/licenses/three.txt` |
| Meshoptimizer decoder | https://github.com/zeux/meshoptimizer | MIT — `public/licenses/meshoptimizer.txt` |
| Cormorant Garamond | https://github.com/CatharsisFonts/Cormorant | SIL Open Font License 1.1 — `public/fonts/CormorantGaramond-OFL.txt` |

The font notice identifies “Copyright 2015 the Cormorant Project Authors”. Runtime license files and the font notice are copied into the static build. Development dependency licenses remain in their packages and are recorded through the lockfile.

## Project assets

The city, household plans, cart, costumes, animated rigs, the landscape layout, masonry details and viewer are authored for this reconstruction. Six procedural surfaces retain their editable PNG masters. Revision 3019.21 also uses the following third-party inputs. Each source keeps its original terms.

### Poly Haven

The assets below are provided under [CC0 1.0](https://polyhaven.com/license). Scripts fetch source metadata and verify the advertised MD5 for each downloaded file. The delivered viewer uses compressed and repacked maps, two log-encoded sky hemispheres, new spray atlases, simplified meshes and crown cross-sections derived from the source geometry.

| Input | Artist | Used for |
| --- | --- | --- |
| [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal, Jarod Guest | Dawn and daytime radiance |
| [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) | Greg Zaal, Jarod Guest | Evening radiance |
| [Marble Rock 02](https://polyhaven.com/a/marble_rock_02) | Amal Kumar | Mineral veins in polished stone |
| [Marble Cliff 02](https://polyhaven.com/a/marble_cliff_02) | Amal Kumar | Cliff bedding |
| [Marble Cliff 05](https://polyhaven.com/a/marble_cliff_05) | Amal Kumar | Rock fractures and weathering |
| [White Sandstone Blocks 02](https://polyhaven.com/a/white_sandstone_blocks_02) | Rob Tuytel | Ashlar colour, normal, roughness, depth and occlusion |
| [Cobblestone Floor 07](https://polyhaven.com/a/cobblestone_floor_07) | Rob Tuytel | Worn streets |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | Meadow and rippled water detail |
| [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) | Rob Tuytel | Slate |
| [Aerial Rocks 04](https://polyhaven.com/a/aerial_rocks_04) | Rob Tuytel | Scree and river banks |
| [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass, Rico Cilliers | Linen weave, occlusion, roughness and displacement on garments and canopies |
| [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) | Rob Tuytel | Worn grain, roughness and pores on oak |
| [Rust Coarse 01](https://polyhaven.com/a/rust_coarse_01) | Dimitrios Savva, Rico Cilliers | Surface scale on forged iron |
| [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel | Bark |
| [Grass Path 3](https://polyhaven.com/a/grass_path_3) | Rob Tuytel | Tracks and verges |
| [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) | Rob Tuytel, Rico Cilliers | Conifers and needle sprays |
| [Shrub 01](https://polyhaven.com/a/shrub_01) | Rico Cilliers | Leaves |
| [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rob Tuytel, Rico Cilliers | Individual grass blades and clumps |
| [Fern 02](https://polyhaven.com/a/fern_02) | Rob Tuytel, Rico Cilliers | Ferns |
| [Shrub 02](https://polyhaven.com/a/shrub_02) | Rico Cilliers | Roadside bushes |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers | Branching of broadleaf trees |
| [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium) | Rob Tuytel, Rico Cilliers | Young conifers |
| [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen | Mossy stones |
| [Boulder 01](https://polyhaven.com/a/boulder_01) | Rico Cilliers | Angular boulders |

### ambientCG

[Grass 005](https://ambientcg.com/view?id=Grass005) from ambientCG, released under [CC0](https://docs.ambientcg.com/license/). The viewer uses the colour and OpenGL normal maps from the 1K JPG package beneath the blades of short grass. The offline preparation task records the SHA-256 digest and converts the two maps to WebP.

### Grab3D

The simplified source GLBs carry `CC0-1.0` in their node metadata. The preparation script verifies this tag and the SHA-256 of each source before remeshing. [Human Head](https://grab3d.com/models/anatomy/human-head/), [Man in T-shirt](https://grab3d.com/models/characters/man-in-t-shirt/) and [Woman in Sweater](https://grab3d.com/models/characters/woman-in-sweater/) supply cropped head studies. [Horse](https://grab3d.com/models/animals/horse/), [Goat](https://grab3d.com/models/animals/goat/), [Bull](https://grab3d.com/models/animals/bull/) and [German Shepherd](https://grab3d.com/models/animals/german-shepherd/) supply animal forms. Surface colour is resampled onto vertices. The portrait atlas combines cylindrical views, a separate top projection for the hair, and normal data from the three head studies to preserve the appearance of the eyes, mouth and hairline. The animal rigs, harness, clothing, animation and steps are authored locally.

### Mint

The following six 3D head studies are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) on their individual Mint model pages.

* [Young Woman Head](https://mint.gg/free-3d-models/young-woman-head) and [Middle Aged Woman Head](https://mint.gg/free-3d-models/middle-aged-woman-head)
* [Teenage Boy Head](https://mint.gg/free-3d-models/teenage-boy-head) and [Old Man Head](https://mint.gg/free-3d-models/old-man-head)
* [Middle Aged Man Head](https://mint.gg/free-3d-models/middle-aged-man-head) and [Middle Eastern Man Head](https://mint.gg/free-3d-models/middle-eastern-man-head)

The [preparation script](scripts/portraits.mjs) verifies each source GLB against a pinned SHA-256 digest. It scales and crops the busts, fits the hair and neck, remeshes the surfaces and resamples colour and normal data into the same atlas as the three Grab3D studies. The measured eye positions, lips, animation, dress and headwear are local work.

## Reference material

The subject, place names and architectural inspiration derive from J.R.R. Tolkien's works and Peter Jackson's film adaptation. Reference images in `docs/references/` belong to their respective rights holders, including the film's rights holders, Wētā Workshop and the Tolkien Estate. They are retained for study and comparison, outside `public/` and `dist/`; they are not application textures or original project art.

Source URLs, the distinction between Wētā's derivative collectible and the production miniature, Tolkien's working maps, published-text references and reconstruction choices are recorded in [the 3019.21 audit](docs/SOURCES-3019.21.md) and the [historical specification](docs/REFERENCE-SPECIFICATION.md). The experience is an independent reconstruction and is not affiliated with or endorsed by those rights holders.
