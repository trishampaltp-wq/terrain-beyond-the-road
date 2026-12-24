# PROJECT TERRAIN — Beyond the Road

Private browser-based off-road driving simulator. The [design brief](docs/DESIGN.md) describes the intended game. See [progress](PROGRESS.md) for implemented features. v0.4.0 includes a mountain road and two technical trails.

Use Git, Git LFS and Node 24. Run `git lfs install --local` after cloning. Keep simulation and rendering in src, tests in tests and asset provenance in [assets](assets/README.md).

## Development

Review the diff for secrets and stage only completed files including CHANGELOG.md and PROGRESS.md. Run `node scripts/finish.mjs "feat: describe change"` for a feature or append a version such as `v0.1.0` on main for a milestone. Run `node scripts/finish.mjs --push` with the optional version to retry an interrupted push. The script checks visibility using Git Credential Manager, commits staged work, pushes and verifies GitHub refs. It runs at feature completion, never on a timer.

Inspect a milestone safely with `git worktree add --detach ../terrain-review v0.0.1`. Use git revert on the offending commit for shared history, then retest. Never force-push main.

## Drive Karu Pass

Run npm ci and npm run dev, then open the local URL. For offline play run npm run build and open dist/index.html in a WebGL2 browser. Run npm test for the fixed-step driving suite.

Use W to accelerate, S to brake then reverse, A/D to steer and Space for the rear handbrake. T switches 4WD and rear drive. G selects low or high range. C cycles views. Drag to orbit. R recovers on the road. Escape opens controls, detail level and restart. Follow the orange posts to the summit at the 3,500 m marker. Progress is northward displacement, not an odometer. The winding main road measures about 3.97 km along the centreline.

## Explore the mountain

Press B to toggle the north-up map. Teal trails branch left onto Ibex Ridge at 110 m and right onto Eagle Traverse at 1,280 m. Both rejoin the orange road. Use low range on steep sections. The ford is at 1,130 m. Escape opens Trail start. Select a location and press Go to trail to jump there. W or S releases the arrival brake.

The seeded region spans 1,536 by 3,840 metres with a small recovery margin. Driving past the outer bounds returns the vehicle to Karu Pass. Terrain streams in 96 m tiles with 1, 4 and 12 m sampling. The inline worker builds distant tiles. A moving 97 by 97 collision grid uses the same height function and metre spacing as the nearest mesh. The original 680 m route remains covered by a regression test.

Press I to toggle live telemetry. Bars show compression over 290 mm. Loads are in kN. Signed longitudinal slip uses a 2 m/s denominator floor at low speed. Positive steering angles turn left.

## Cockpit and audio

Press 2 for the driver seat or 1 for chase. C and Shift+C cycle the 15 views. Escape opens the camera selector and steering response and engine volume sliders. Drag to look around. V toggles free flight with WASD, Q/E for height and Shift for speed. The handbrake engages during free flight.

Press a key or click the game to start audio. M toggles mute. The original diesel loops blend with throttle and RPM and soften inside the cabin. The wheel uses a 15 to 1 ratio. Fuel is an estimated session gauge and does not disable the vehicle.

## Physics configuration

Cannon ES resolves rigid contacts at 120 Hz. src/chassis.ts replaces the default spring and friction calculations. src/drive.ts configures the 1,950 kg chassis, 2.36 m wheelbase, 1.68 m track and 405 mm tyre radius. Springs have 460 mm free length and 38/35.5 kN/m front/rear stiffness. Progressive stops engage after 195 mm. Compression and rebound start at 3,250 and 4,750 N s/m. Anti-roll coupling is 8.5/5.2 kN/m front/rear.

Wheel inertia is 3.1 kg m² with 12 substeps per tick. Longitudinal slip and lateral slip angle compete for a load-dependent friction budget. Nominal grip is 0.88 on gravel and 0.54 beyond 3.7 m from the centreline. The engine peaks at 350 Nm. Low range multiplies gearing by 2.3. These parameters are prototype estimates.

Generated trees and rocks share placement with src/obstacles.ts. A moving 3 by 3 neighbourhood of 12 m cells activates tapered trunks and convex rock proxies. Rocks with vertical radius under 18 cm and guide posts are decorative. No asset downloads are required.
