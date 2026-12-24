# Progress

Current version v0.5.0. Latest tested gameplay commit 9438138. Resolve the release via git rev-list -1 v0.5.0 and compare with git ls-remote origin refs/heads/main.

## Completed

Amber Dunes, Red Canyon, Dry Wash, Snowline and Ice Shelf share a continuous drive with Karu Pass. Falcon Peak adds a technical ascent and descent. Press 5 for its low-range preset. AWD, coupled 4WD, rear drive, axle locks and per-contact surface forces are active. Added frost, sand ripples, snow, spray, tyre marks and uphill diesel audio.

All 28 tests passed, including five populated route runs, split traction, braking, lock coupling, low range, ice rendering and AWD bias. TypeScript and Vite passed. Chrome verified offline terrain, camera, shortcuts, drive mode, ice contacts and three-source audio playback.

## In development and known limitations

No unfinished code on main. The tyre marks are visual and fade out of the finite trail buffer. Snow and sand resistance, drivetrain constraints and diesel sounds are approximations. Off-route cliffs can be impassable. Real vehicle calibration and hardware FPS are unverified.

Next objective for v0.6.0 is terrain interaction. Test tyre sinkage and rut persistence against the existing braking and route fixtures before adding dynamic ground deformation.

## Resume

Inspect git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, then use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes. Use feature branches and preserve the offline build.
Feature branch has wheel sinkage and travel persistence. Rendering and browser saves pending.
