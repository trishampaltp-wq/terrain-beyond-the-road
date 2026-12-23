# Progress

Current version v0.1.0. The latest tested gameplay commit is 1f95ee7. Resolve the release commit with git rev-list -1 v0.1.0 and verify against origin/main.

## Completed

- Fixed 120 Hz rigid chassis, four independent suspension rays, Ackermann steering, automatic gears, reverse, transfer case and recovery.
- Procedural Karu Pass, 680 m goal, four cameras, orbit, instruments and two detail levels.
- TypeScript and standalone production build passed. Three physics tests include full-route driving. Headless Chrome verified acceleration, camera, drivetrain, pause and restart.

## Under development and known issues

Next work is suspension tuning and steering validation. Tyres and drivetrain use simplified forces. Scenery props have no colliders. The terrain is bounded, and crossing its outer limit returns the vehicle to spawn. No cockpit, sound or streaming yet. Hardware FPS remains unmeasured.

## Resume

Inspect git status, git log -5 and AGENTS.md. Read docs/DESIGN.md and README.md. Run npm ci, npm test and npm run dev with Node 24. Preserve the full-route test. Checkpoint before changing physics and work on a feature branch. Add a split-height wheel test and measure damping over bumps before expanding the world.
Suspension branch passes eight tests including the full route. Obstacle work is next.
Eleven tests pass, including populated route and obstacle impacts.
Headless Chrome verified the production telemetry panel and controls.
