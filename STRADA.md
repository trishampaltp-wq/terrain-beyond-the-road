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
