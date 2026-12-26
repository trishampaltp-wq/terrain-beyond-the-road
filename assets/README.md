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
