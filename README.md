# PROJECT TERRAIN — Beyond the Road

Private browser-based off-road driving simulator. The [design brief](docs/DESIGN.md) describes the intended game. See [progress](PROGRESS.md) for implemented features. v0.1.0 includes a playable mountain route.

Use Git, Git LFS and Node 24. Run `git lfs install --local` after cloning. Keep simulation and rendering in src, tests in tests and asset provenance in [assets](assets/README.md).

## Development

Review the diff for secrets and stage only completed files including CHANGELOG.md and PROGRESS.md. Run `node scripts/finish.mjs "feat: describe change"` for a feature or append a version such as `v0.1.0` on main for a milestone. Run `node scripts/finish.mjs --push` with the optional version to retry an interrupted push. The script checks visibility using Git Credential Manager, commits staged work, pushes and verifies GitHub refs. It runs at feature completion, never on a timer.

Inspect a milestone safely with `git worktree add --detach ../terrain-review v0.0.1`. Use git revert on the offending commit for shared history, then retest. Never force-push main.

## Drive Karu Pass

Run npm ci and npm run dev, then open the local URL. For offline play run npm run build and open dist/index.html in a WebGL2 browser. Run npm test for the fixed-step driving suite.

Use W to accelerate, S to brake then reverse, A/D to steer and Space for the rear handbrake. T switches 4WD and rear drive. G selects low or high range. C cycles views. Drag to orbit. R recovers on the road. Escape opens controls, detail level and restart. Follow the markers to the 680 m goal.

## Physics baseline

src/drive.ts uses Cannon ES for its built-in raycast vehicle and deterministic Node tests without a separate WebAssembly loader. SI units, 120 Hz, 1,950 kg, 2.36 m wheelbase, 1.68 m track, 405 mm wheel radius. Suspension rest length is 430 mm with 230 mm travel limit. Cannon stiffness is 24 with compression and rebound damping of 3.4 and 4.5. Peak torque is 350 Nm at 2,200 rpm. Low range multiplies reduction by 2.3. The four forward ratios include final drive. These are prototype tuning values. RPM, grip and gear selection are approximations.

All scenery and meshes are generated locally. Three.js renders the same metre grid used for wheel contacts. The distant peaks and roadside objects are visual only.
