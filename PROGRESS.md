# Progress

Current version v0.2.0. Latest tested gameplay commit e1b6621. Resolve the milestone with git rev-list -1 v0.2.0 and compare with git ls-remote origin refs/heads/main.

## Completed

The original Karu Pass course, SUV, cameras and controls now use progressive bump stops, asymmetric damping, coupled suspension, speed-sensitive steering, wheel inertia, combined grip and terrain-dependent rolling resistance. Nearby trees and boulders collide. Press I for wheel telemetry.

All 11 Node tests passed, including the populated 680 m route, single-wheel step, weight transfer, collisions and grip. TypeScript, production bundling and headless Chrome controls passed.

## Under development and known limitations

No open implementation work on main. The next objective is v0.3.0 cockpit and camera work. Add a driver eye point and steering wheel driven by the current steering state, then check camera clearance near colliders.

Wheel contacts are rays, axle coupling is approximate and obstacle shapes are simplified. Small pebbles and guide posts remain decorative. The tyre model has no deformable carcass or soil. Hardware FPS and correspondence to a real vehicle remain unverified. Audio and world streaming are pending.

## Resume

Read AGENTS.md, README.md and docs/DESIGN.md. Inspect git status and git log -5. Use Node 24 with npm ci, npm test, npm run build and npm run dev. Preserve the checkpoint and regression tests. Start major changes on a feature branch after a checkpoint.
Steering and full route validated. Cockpit and sound in progress.
Prepared engine audio and cabin filtering. Camera tests pass.
All 15 automated tests and Chrome cockpit and audio smoke tests passed.
