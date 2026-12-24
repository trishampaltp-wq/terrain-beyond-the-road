# Progress

Current version v0.6.0. Latest tested gameplay commit 13a9b99 (soil physics). Resolve the release via git rev-list -1 v0.6.0 and compare with git ls-remote origin refs/heads/main.

## Completed

Amber Dunes, Red Canyon, Dry Wash, Snowline and Ice Shelf share a continuous drive with Karu Pass. Falcon Peak adds a technical ascent and descent. Press 5 for its low-range preset. AWD, coupled 4WD, rear drive, axle locks and per-contact surface forces are active. Added frost, sand ripples, snow, spray, tyre marks and uphill diesel audio.

Wheel loads and slip now change soft ground. Tracks affect suspension, grip and resistance and survive travel and local reloads. Press I for sinkage. Tests cover five routes, surface response, depth restoration and mesh agreement. Chrome checks include driving, clearing saved tracks, audio and cameras.

## In development and known limitations

No unfinished code on main. Wheel contact deforms locally while the rigid body floor stays fixed. Tracks render near the camera and browser storage limits apply. Snow and sand resistance, drivetrain constraints and diesel sounds are approximations. Off-route cliffs can be impassable. Real vehicle calibration and hardware FPS are unverified.

Next objective for v0.7.0 is lighting and graphics. Profile mesh updates and track visibility in low sun before increasing detail.

## Resume

Inspect git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, then use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes. Use feature branches and preserve the offline build.
Tyre spray implemented on feature/lighting. Environment, shadows and vehicle finish pending.
Shock rebound and loss of contact tested over 80 physics steps. All 35 checks passed.
