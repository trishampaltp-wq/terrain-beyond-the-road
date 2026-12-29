# Cinematic graphics research

TERRAIN 1.5.1 is a requested parallel version based on 1.6.0. Reference [Strada](https://github.com/Leonxlnx/Strada/tree/49c6e860c5370dbeac152e8b1a59f57cb88c219a/src), MIT, © 2026 Leonxlnx and Strada contributors. Independent implementations. No source or assets imported.

| Reference files | Technique | TERRAIN integration |
|---|---|---|
| renderer, optics | Offscreen linear light, atmosphere and glare before display conversion | Keep the half float scene and single ACES output in effects.ts. |
| light, sun-cache | Snap the orthographic sun camera and publish complete cached shadows | Retain the existing cascades and stationary reuse. No split atlas refresh. |
| renderer, reflection-band | Move capture with the car, amortize cube faces, limit reflected road coverage | Local paint capture alongside the existing planar river pass. No road ribbon assumption. |
| reconstruct | Jittered samples, previous transforms for different motion classes and reduced trust during motion | Separate chassis and world motion. Reject disocclusions and limit history to local colour bounds. |
| surface, light | Terrain-specific surface layers share lighting and atmosphere | Extend world projection and packed roughness in land.ts. |
| nature | Meadow geometry, crown detail tiers and foliage assets | Keep the instanced forest and distance fading. |
| fidelity | Independent pixel and scene budgets | Adapt resolution and shadow cost without altering contacts or world geometry. |

## Chrome measurements

High at 1920 × 1080, short 6.2 second acceleration windows, same spawns. GPU figures are single telemetry samples, not run averages. The comparison predates a final backdrop skirt adjustment.

|Biome|1.6 FPS|Cinematic FPS|p95 ms|Sample GPU ms|Geometry / texture counts|
|---|---:|---:|---:|---:|---:|
|Desert|117.8|117.0|11.5|3.6|681 / 47|
|Forest|118.6|117.5|11.4|11.4|663 / 50|
|Snow|120.1|120.0|10.3|5.4|695 / 51|

The two RGBA16F temporal history textures use about 31.6 MiB at 1080p. Total VRAM was not measured. Rain is visual, with snow retained above the snowline. The driver camera, time skipping, V camera and rain control were exercised separately from the timed windows. Graphics recovery retained the Ford objective. Other browsers remain untested.
