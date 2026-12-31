# Asset provenance

The original cockpit, suspension and dashboard are procedural. Git LFS holds the v2 exterior models. Run git lfs pull before building. The HTML embeds all five GLBs.

## Mint fleet

[Mint catalogue](https://github.com/mintdotgg/free-3d-models) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The textured meshes are unbranded approximations.

- Canyon [1980s-square-body-pickup](https://mint.gg/free-3d-models/1980s-square-body-pickup) · [source GLB](https://cdn.mint.gg/owned-artifacts/d5a5bf68b804c7952a6bd22abb83c4557b37a3cee752c52e57a2566577d10b5a)
- Summit [blue-suv](https://mint.gg/free-3d-models/blue-suv) · [source GLB](https://cdn.mint.gg/owned-artifacts/2655f44a0005aaad374a9419f33a02503f1cc2ba95504d17b5b026adcee01e07)
- Classic [short-wheelbase-4x4](https://mint.gg/free-3d-models/short-wheelbase-4x4) · [source GLB](https://cdn.mint.gg/owned-artifacts/881712972e20371368a8a9db36337c89349008fea8a145e6e5cbe679cac8b4ca)
- Titan [blue-monster-truck](https://mint.gg/free-3d-models/blue-monster-truck) · [source GLB](https://cdn.mint.gg/owned-artifacts/d1678244a1486985f3c9f212f8151e5b0ef6e985ca95cb729951f434b53f4ea4)
- Wheel [off-road-mud-tire](https://mint.gg/free-3d-models/off-road-mud-tire) · [source GLB](https://cdn.mint.gg/owned-artifacts/1d22cf05ad21e307e599d5aa3d42cfa29ea6602db0f3c0d6c73e2f899142acef)

For regeneration save each original as its slug plus .glb. Run Blender 5.1 in background with --python scripts/prepare-fleet.py -- INPUT_DIRECTORY from the repository. Copy off-road-mud-tire.glb to assets/fleet/mud.glb. Runtime scaling uses fleet.ts for body width, longitudinal envelope, wheelbase and tyre radius.

idle.mp3, load.mp3 and climb.mp3 are original diesel engine effects generated with OpenAI Sound for this project, trimmed, crossfaded and normalized with FFmpeg. The three mono files are stored directly in Git and bundled in the standalone HTML. They are simulated engine sounds, not recordings of a particular vehicle. No music or third-party recordings are included.

## Timberline Pass

These [Mint](https://github.com/mintdotgg/free-3d-models) assets use CC0 1.0. Save each GLB under its slug before running scripts/prepare-pass.py with Blender 5.1 and a source directory after --. The script produces simplified GLBs beside the originals for assets/pass.

- [norway-spruce-tree](https://mint.gg/free-3d-models/norway-spruce-tree) · [GLB](https://cdn.mint.gg/owned-artifacts/ec53c4eb75dc9b474dc4ba5f96f6768ec432bb8ace2d03aed02521e0cb7c4508)
- [fir-tree](https://mint.gg/free-3d-models/fir-tree) · [GLB](https://cdn.mint.gg/owned-artifacts/f07443dcd18777ec271f5efe3a97ca71efd548dff625ac033a742d1b7d2d56b8)
- [fern-bush](https://mint.gg/free-3d-models/fern-bush) · [GLB](https://cdn.mint.gg/owned-artifacts/ae504be6d07c6331ad471db0494d5f0c7241994239c87eebc3d99d5ddb3bd750)
- [mossy-boulder](https://mint.gg/free-3d-models/mossy-boulder) · [GLB](https://cdn.mint.gg/owned-artifacts/f47883dcc9fa02edf1f09decf5de3aa76de17174dd4a2946852038b08f636769)

The 1536 px WebP atlases contain four 768 px tiles in image order. Diffuse uses sRGB. Normal uses OpenGL. ARM packs ambient occlusion, roughness and metallic in RGB.

- [Rock Face 03](https://polyhaven.com/a/rock_face_03) and [Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01) occupy the top row.
- [Ground037](https://ambientcg.com/view?id=Ground037) and [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) occupy the bottom row. Ground037 uses zero metallic.
- [Spruit Sunrise](https://polyhaven.com/a/spruit_sunrise) supplies the 1K HDR reflection panorama in dawn.hdr.

[Poly Haven licence](https://polyhaven.com/license) and [ambientCG licence](https://docs.ambientcg.com/license/) are CC0. All runtime files are included locally.

The sand normal map in assets/pass/sand.webp is a 768 px WebP conversion of the OpenGL 1K normal map from [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), [CC0 via Poly Haven](https://polyhaven.com/license).

## Trail Classic

Original expedition body, tread and wheel hardware in scripts/coachwork.py. Run Blender 5.1 from the project root with --background --factory-startup --python scripts/coachwork.py to regenerate assets/fleet/trail.glb. Metres, +X right, -Z forward after export. Classic now uses this original geometry. The legacy Mint Classic remains archived. No manufacturer logos or reference-image assets are used.

## Alpine v1.1.0

The alpine perimeter and wildflower clusters are original geometry. Pine Basin reuses the CC0 Norway spruce, fir, fern and mossy boulder meshes listed above. The skyline and cliff shaders use the Rock Face 03 atlas layer. Texture arrays are split locally at load time. No reference photograph or third-party game data ships with the build.

## Alpine v1.1.1

Re-exported the original Trail Classic with rounded crown sections and rolled arch profiles via Blender 5.1. Two original conifer silhouettes and two grass mesh levels are generated locally by src/foliage.ts. No external assets were added.

## Alpine v1.1.2

The folded crown meshes, canopy occlusion field and willow sprays are original runtime geometry and data in src/foliage.ts. The summit and cliff shaders reuse the existing CC0 Rock Face 03 layer. No new downloads are needed.

Titan frame rails, coilovers, mounting brackets, differential covers and articulated links are original geometry in src/titan.ts. The existing body and tyre assets are unchanged.

The v1.1.4 driver, chassis detailing, droplet pool, wave shaders and Silk Pass geometry are generated locally in project code. No new third-party assets.

v1.1.5 cabin geometry, seat weave, controls and screen artwork were authored in code with the supplied interior photograph as visual reference. No photo pixels are embedded. Trim uses the existing vehicle panorama and grain map.

## v1.1.6 vehicle artwork

Briar 70, Atlas Overland and Tempest 501 use original procedural bodywork in src/coachwork.ts, based on the user-supplied short olive SUV, ivory expedition wagon and number 501 rally truck references. No photographs, manufacturer logos or sponsor artwork are bundled. Canyon uses the same local builder. The existing mud.glb tyre and panorama are reused. Trail Classic retains trail.glb. Superseded body files are retained for history and excluded from this bundle.

## v1.1.7 Blender garage

Original meshes based on the three vehicle references supplied by the user. No external models, photographs, sponsor marks or new textures are included. Editable panels and materials are in fleet/Garage.blend. Each collection exports to its own GLB. The shared wheels, suspension and driver are fitted at runtime.

Run Blender 5.1 in background mode with --factory-startup -P scripts/garage.py from the web repository to regenerate the scene and exports. This replaces the four generated assets, so preserve hand edits separately. The scene spaces the collections along X for editing after exporting at the origin. Pull Git LFS before building. Blender is optional for playing or building from the checked-in exports.

## v1.1.8 trucks

Canyon and Tempest reuse the existing body sources and local HDR panorama. New truck wheels, liners, lenses and cabin silhouettes are original runtime geometry in src/sculpt.ts. No third-party assets were added.

## v1.1.9 steps

Original diamond tread. Run Blender 5.1 in background mode with -P scripts/bake-step.py to bake normal and ambient occlusion maps from the bevelled high-resolution mesh onto a UV plane. Both maps are embedded in the web build.

### v1.5.0
The three revised fleet models and Garage.blend were generated locally with Blender 5.1 using scripts/garage.py. The user supplied visual references for proportions and trim. No reference images were embedded. Sleeve geometry, weights and joint animation are original runtime work.

### Tempest 501 engine
Local only, excluded from Git. User-supplied engine sound, excerpt 3–19 seconds. Mono at 48 kHz, filtered at 36 Hz and 6.1 kHz, encoded as 160 kbps MP3 without source metadata. No additional redistribution license asserted.

## Milky Way panorama

ESO/S. Brunier. The Milky Way panorama, https://www.eso.org/public/images/eso0932a/ — CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ under https://www.eso.org/public/copyright/. Original publication JPEG https://cdn.eso.org/images/publicationjpg/eso0932a.jpg embedded locally. In-game projection tilts the sky and adjusts brightness and colour with cloud cover.

### Desert basin
[Cliff 01](https://polyhaven.com/a/namaqualand_cliff_01) and [Boulder 02](https://polyhaven.com/a/namaqualand_boulder_02) from Poly Haven, Namaqualand series, [CC0](https://polyhaven.com/license). Simplified 1K glTF exports using meshoptimizer to 5999 and 2399 triangles respectively, retaining supplied diffuse, OpenGL normal and ARM textures in offline GLBs.

gravel*.jpg use the [Rocky Gravel](https://polyhaven.com/a/rocky_gravel) 1K diffuse, OpenGL normal and ARM maps (Poly Haven CC0).
