# Progress

Current version v0.7.0. Latest suspension commit 4dca9a8. Latest stable commit is the target of tag v0.7.0. Resolve the release via git rev-list -1 v0.7.0 and compare with git ls-remote origin refs/heads/main.

## Completed

v0.7.0 adds daylight and sunset (L), terrain and wheel shadows, reflective SUV materials, a live rear-window view, layered forest canopies, rock strata, surface debris and right-hand drive (2). Unloaded wheels now extend progressively. All 35 tests, TypeScript and Vite passed. Chrome verified both lighting modes, driver and passenger views, travel, engine playback, drivetrain and recovery.

Amber Dunes, Red Canyon, Dry Wash, Snowline and Ice Shelf share a continuous drive with Karu Pass. Falcon Peak adds a technical ascent and descent. Press 5 for its low-range preset. AWD, coupled 4WD, rear drive, axle locks and per-contact surface forces are active. Added frost, sand ripples, snow, spray, tyre marks and uphill diesel audio.

Wheel loads and slip now change soft ground. Tracks affect suspension, grip and resistance and survive travel and local reloads. Press I for sinkage. Tests cover five routes, surface response, depth restoration and mesh agreement. Chrome checks include driving, clearing saved tracks, audio and cameras.

## In development and known limitations

No unfinished code on main. Reflections use a static panorama plus a reduced-rate tailgate camera. Shock response is an approximation without measured vehicle data. Wheel contact deforms locally while the rigid body floor stays fixed. Tracks render near the camera and browser storage limits apply. Snow and sand resistance, drivetrain constraints and diesel sounds are approximations. Off-route cliffs can be impassable. Real vehicle calibration and hardware FPS are unverified.

Next objective for v0.8.0 is audio and interface refinement. Profile high detail on the target GPU and tune tyre spray and dampers from driving feedback.

## Resume

Inspect git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, then use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes. Use feature branches and preserve the offline build.
Engine rebuilt on feature/diesel-night. Night lighting pending.
