# PROJECT TERRAIN — Beyond the Road

Private browser-based off-road driving simulator. The [design brief](docs/DESIGN.md) describes the intended game. See [progress](PROGRESS.md) for implemented features. No playable build yet.

Use Git, Git LFS and Node 22 or newer. Run `git lfs install --local` after cloning. Keep simulation and rendering in src, tests in tests and asset provenance in [assets](assets/README.md).

## Development

Review the diff for secrets and stage only completed files including CHANGELOG.md and PROGRESS.md. Run `node scripts/finish.mjs "feat: describe change"` for a feature or append a version such as `v0.1.0` on main for a milestone. Run `node scripts/finish.mjs --push` with the optional version to retry an interrupted push. The script checks visibility using Git Credential Manager, commits staged work, pushes and verifies GitHub refs. It runs at feature completion, never on a timer.

Inspect a milestone safely with `git worktree add --detach ../terrain-review v0.0.1`. Use git revert on the offending commit for shared history, then retest. Never force-push main.
