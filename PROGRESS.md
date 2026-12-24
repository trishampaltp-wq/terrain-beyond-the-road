# Progress

Current version v0.4.0. Latest tested gameplay commit 4e96fa4. Resolve the release with git rev-list -1 v0.4.0 and compare to git ls-remote origin refs/heads/main.

## Completed

Expanded the world to a bounded 1,536 by 3,840 metre region with three terrain detail levels, background generation, moving collision grid and grouped scenery. Main summit road, Ibex Ridge, Eagle Traverse, Glacial Ford, snowline, trail selection and map are playable. The cockpit, drivetrain, engine audio and previous handling remain available.

All 20 tests passed. Simulated drivers completed all three populated routes with zero chassis impacts. Tests also covered tile boundaries, branch recovery and the original 680 m drive. Headless Chrome verified the offline worker, five starts, map, acceleration, recovery and cockpit.

## Known limits and next development

No unfinished changes on main. Snow is visual. The ford uses reduced grip with no fluid dynamics. Off-course cliffs may be impassable and distant detail can change as tiles stream. Hardware FPS remains unmeasured. Next objective for v0.5.0 is snow and desert biomes, beginning with grip and braking tests across surface transitions.

## Resume

Inspect git status and git log -5, then read AGENTS.md, docs/DESIGN.md and README.md. Use Node 24, npm ci, npm test, npm run build and npm run dev. Checkpoint major changes, work on a feature branch, and keep route tests and the standalone file working.
Biome physics and route checks pass. Visual integration in progress.
Biome checkpoint validated with 23 tests. Summit climb and drivetrain options next.
Drivetrain tests passed. Chrome confirmed three audio sources and switching between drive modes.
Falcon Peak traversed in low range with rear lock. All 28 automated tests passed.
