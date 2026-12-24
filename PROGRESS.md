# Progress

Current version v0.3.0. Latest tested gameplay commit 8750933. Resolve the release with git rev-list -1 v0.3.0 and compare to git ls-remote origin refs/heads/main.

## Completed

Driver and passenger views, live side mirrors, synchronized wheel, dashboard and moving gear lever. Fifteen camera modes including free flight. Adjustable keyboard steering, softer taps, quicker centering and countersteering. Two generated diesel loops mixed by RPM, throttle, shift and perspective. The original route, suspension and streamed obstacles remain in place.

All 15 automated tests passed, including camera transitions, obstruction, steering and the 680 m populated route. TypeScript and Vite passed. Headless Chrome verified driver, passenger, bonnet, free flight, chase, acceleration, audible signal, playback rate changes and mute.

## In development and known limitations

No unfinished code on main. Next objective is v0.4.0 procedural mountain terrain. Preserve the current route as a test fixture. Plan chunk boundaries, deterministic heights and collision continuity before expanding.

Side mirrors alternate at reduced resolution. The rack ratio, fuel consumption and sound are approximations. No differential lock simulation or dedicated turbo, tyre or environmental sound layers yet. Hardware performance and real vehicle calibration remain unverified.

## Resume

Inspect git status and git log -5, then read AGENTS.md, docs/DESIGN.md and README.md. Use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes and use feature branches.
Mountain world branch passes 20 tests. Navigation and environment polish in progress.
All three populated routes passed. Chrome verified navigation and trail starts.
Navigation included. Ready for milestone verification.
