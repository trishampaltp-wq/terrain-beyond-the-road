# Progress

Current version v0.9.0. Latest optimization commit 0d8f1d9. Resolve the latest stable commit via git rev-list -1 v0.9.0 and compare with git ls-remote origin refs/heads/main.

## Completed

v0.9.0 adds partial rut updates, simpler distant rocks, reduced reflection work, an FPS counter and optional automatic resolution control. Both vehicles accumulate surface deposits. Chrome verified mouse lock, driving, both vehicles, night cockpit and all three quality levels. In a short 14-frame 1120 × 630 High-detail Amber Dunes acceleration test after 9 warm-up frames, Chrome SwiftShader increased from 2.02 to 2.41 FPS and submitted about 587k triangles per frame versus 839k previously. This is software rendering and the test is too short to establish GPU performance.

v0.8.1 adds the Summit V exterior, the vehicle selector, moving axle visuals, road relief and five tyre contact samples. Chrome verified both bodies, driving, driver view, mouse lock and release, and low orbit. Camera tests cover a full low sweep at four starts.

v0.8.0 adds the day and night cycle, paired headlights and a rebuilt diesel drivetrain with overrun braking. L skips time and H cycles beam settings. Chrome checks covered automatic and manual beams, driver view, dawn, driving and audio. Test fixtures include simulated 6% descent, matched torque for low range, and impact-relative collision checks.

v0.7.0 adds daylight and sunset (L), terrain and wheel shadows, reflective SUV materials, a live rear-window view, layered forest canopies, rock strata, surface debris and right-hand drive (2). Unloaded wheels now extend progressively. All 35 tests, TypeScript and Vite passed. Chrome verified both lighting modes, driver and passenger views, travel, engine playback, drivetrain and recovery.

Amber Dunes, Red Canyon, Dry Wash, Snowline and Ice Shelf share a continuous drive with Karu Pass. Falcon Peak adds a technical ascent and descent. Press 5 for its low-range preset. AWD, coupled 4WD, rear drive, axle locks and per-contact surface forces are active. Added frost, sand ripples, snow, spray, tyre marks and uphill diesel audio.

Wheel loads and slip now change soft ground. Tracks affect suspension, grip and resistance and survive travel and local reloads. Press I for sinkage. Tests cover five routes, surface response, depth restoration and mesh agreement. Chrome checks include driving, clearing saved tracks, audio and cameras.

## In development and known limitations

No unfinished code on main. Both bodies share vehicle physics and cockpit geometry. Mouse lock availability depends on browser permissions. Engine and clutch parameters are estimates. Headlights use spotlights without separate beam shadow maps. Reflections use a static panorama plus a reduced-rate tailgate camera. Shock response is an approximation without measured vehicle data. Wheel contact deforms locally while the rigid body floor stays fixed. Tracks render near the camera and browser storage limits apply. Snow and sand resistance, drivetrain constraints and diesel sounds are approximations. Off-route cliffs can be impassable. Real vehicle calibration and hardware FPS are unverified.

Next objective is hardware testing before v1.0.0. Measure frame pacing in forest, snow and night scenes and tune the adaptive resolution thresholds.

## Resume

Inspect git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, then use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes. Use feature branches and preserve the offline build.
Truck engine, tyre, mass and travel profiles passed 48 tests. Bodywork pending on feature/release.
