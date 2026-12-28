# Session workflow

Always inspect git status, PROGRESS.md and git log -5 before editing. Continue existing systems. Keep GitHub private unless the owner explicitly authorizes a change. Never expose secrets. Inspect all staged content and asset provenance.

Before major physics, rendering or architecture changes commit a tested checkpoint (an empty checkpoint commit is fine on a clean tree). Branch feature/* for experiments and wip/* for unfinished builds. Keep main stable. Revert regressions selectively.

After every completed feature save, test, fix, update both logs, stage reviewed paths and run scripts/finish.mjs as documented in README.md without waiting for another request. Use semantic tags for stable milestones. Add real build and test scripts with the first game code. Retry outstanding pushes before ending. Report version, changes, checks, issues, hash, private link and next task. Only report backup after remote verification.

## Testing and release preference
For each completed version, test locally, provide a working local play link and preserve the offline HTML. Push tested changes and milestone tags to the existing GitHub repository and verify remote hashes. The owner authorizes public GitHub pushes using --public. Leave visibility unchanged. Skip Vercel and other hosted deployments unless explicitly requested again.
