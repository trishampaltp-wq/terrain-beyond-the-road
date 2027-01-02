# PROJECT TERRAIN — Beyond the Road
## v1.5.29 — Hillside wheel contact and scenery culling

Missed suspension rays now check the active terrain grid along the wheel stroke. Chase and orbit views clear foreground ridges along wheel sight lines. Scenery sectors outside their visibility distance skip per-cell updates and rendering. Independent frustum tests remain for shadows and mirrors.
A scripted climb at Eagle Traverse station 3490 reduced worst vertical tyre intrusion from 87 cm to 5.1 cm including soil deformation. The original exact lateral position was unavailable. Next check rough bank transitions under braking.

## v1.5.28 — Headlight shadows and steep crawl assist

With shadows enabled, low and high beams each use two independently filtered 768 px depth maps. The ground reuses the geology texture for mineral grain and its PBR normals for relief to fit the 16-sampler limit.
Press K below 8 km/h for assisted crawl. With fuel and two loaded contacts, the arcade assist offsets downhill gravity and restores contact pressure through 75 degrees. It disengages above that angle. Momentum and uneven obstacles still matter. All five vehicles were tested at 75 and 76 degrees on nine simulated surfaces. Next verify irregular cliff approaches in the field.

## v1.5.27 — Snowline conifers

Snow rests along branch curves with uneven coverage, darker undersides and exposed evergreen tips. One shared winter texture serves both roadside and hillside stands. Tree locations and collision geometry are unchanged. Press 4 to visit Snowline, then K to engage Crawl.
A short Chrome drive at 1920 by 1080 averaged 104 FPS with 13.8 ms p95 frame time. This is a spot check. Next evaluate long descents and additional switchbacks in changing weather.
## v1.5.26 — Crawl mode

Press K at 8 km/h or less or select Crawl under Transfer case. Hold W to target 6 km/h or S for 4 km/h in reverse. Release for automatic braking. K restores your previous settings. G, T or F exits crawl and changes the selected setting.
First gear and 4WD with both axle locks use a 1.55x reduction on top of Low. Wheel force is limited by measured tyre contact. Available grip limits stopping and climbing, particularly on ice. All five vehicles passed simulated switchback and ice-band runs. Next refine the snowline forest.
## v1.5.25 — Sustained low-range climbing

Rolling tyres retain chassis inertia during clutch slip in low range. Above second gear, upshifts also check road speed to reduce shifting under wheelspin. Engine ratings and surface coefficients are unchanged.
In a 20-second locked 25-degree rig crossing gravel, rock, grass, sand and snow, Classic covered 210 m, Canyon 203 m, Briar 230 m, Atlas 200 m and Tempest 251 m. The test rotates gravity on a flat bed. Occasional launch downshifts remain. Next verify rolling starts on icy hairpins.

## v1.5.24 — Tyres, rack and transmissions

Briar and Classic have five forward gears. Canyon, Atlas and Tempest have six. Each uses its own ratios, load-sensitive downshifts and the original low range. The HUD scales to theoretical geared speed with a governor-relative rev arc, shift cue and L/D gear readout. Increased surface grip and low-speed steering lock with wheelbase compensation.
Gravel starts from rest in locked low range (2 m in 4 s, whole degrees): Briar 40, Atlas 43, Classic 44, Canyon 45, Tempest 47. These are simulated limits on a uniform test surface. Next check sustained climbs in mixed conditions.


## v1.5.23 — Tempest acceleration and lower mountain forest

Tempest now blends short steady engine samples with continuous firing harmonics. Pitch follows RPM through shifts without replaying throttle bursts. The local recording stays outside Git. Public builds without the recording use synthesized firing harmonics and RPM-scaled standard layers.
Lower Silk Pass gains denser groves, two crossed images per distant fir and 14-tier crowns near the road. A four-second Chrome drive at native 1080p averaged 105 FPS (104 before), with a 10.6 ms p95 frame time. Longer runs across other routes remain unverified.

## v1.5.22 — Tyre response and Silk Pass

The 33 turns now vary in approach, apex, width and exit. The pass covers 16.66 km with a 1,000 m ascent. New roadside grass follows the curved shoulders and bends down in tyre grooves. Use #silk to drive, #loops to see the route or #drive for Glacial Ford.

Rolling tyres displace grass and gravel more deeply. Ice and rocky terrain take shallow scuffs while solid boulder colliders stay rigid. Expanding the rut table to the east keeps marks visible on the upper pass. The existing terrain save format is unchanged and browser storage limits still apply.

Peak engine torque in Nm is 483 for Classic, 428 for Briar, 626 for Atlas, 704 for Pickup and 1,402 for Tempest. Steering responds faster and allows more lock at low speed. Tread grip improves most on grass and gravel while ice remains slippery.

134 tests passed, including the full simulated pass without collisions. Chrome recorded 1,825 deformed samples on a gravel-to-grass run, up to 46 mm deep. A short 1920×1080 Silk Pass drive averaged 104.5 FPS with a 14.9 ms 95th-percentile frame time. This is not a sustained all-biome measurement. Previous checkpoint 9eedb65. Next test prolonged driving and storage use.

## v1.5.21 — Silk Pass across two ridges

The 16.48 km pass climbs 1,000 m from the lower junction. Sixteen green-to-snow hairpins lead to the summit turn, followed by sixteen bends down the other flank. The fitted hillside, wheel paths, recovery and map use the same route. The new trunk relief and higher-resolution needle textures are generated locally.

Start with #silk to drive, #loops for the complete route, #lower for the foothills or #upper for the snow line. Press O for the overhead survey, P to cycle viewpoints, or W to drive. Give the surrounding terrain time to stream after jumping.

Validation included the full 120 Hz climb and descent with scenery, recovery, tyre lanes, snow coverage, the offline production build and Chrome screenshots. All 133 tests passed. The simulated drive had no impacts and stayed within 0.57 m of the centreline. A four-second warmed 1920×1080 Chrome drive averaged 113.8 FPS with a 10.6 ms 95th-percentile frame time. This sample covers the approach only. Previous checkpoint bc7964f. Next refine distant rock and foliage detail and measure sustained 1080p frame pacing. The overview can briefly show incomplete tiles while streaming.

## v1.5.20 Summit Road to Amber Dunes

Open #summit and follow the amber posts left around the summit and down the western road. Use #silk for the 21 hairpins. The ice edge now follows distance from the road and ice bands per pixel. Tempest (9) varies the recorded engine mix with hill load, boost and engine braking. The recording stays local.

All 132 tests passed including the full crossing with scenery, Falcon Peak and the Amber loop. Chrome at native 1080p averaged 28 FPS at Ice Shelf and 37 FPS at the summit in short driving samples. Next profile the snow rendering and streaming stalls before claiming stable 60 FPS. Previous checkpoint 4beaf37.

## v1.5.19 Silk Pass • 1000 m ascent

Open #silk or choose Silk Pass • Hairpins. The 12.51 km branch climbs 1000 m from the lower junction to bend 11 over 6.26 km, then descends to the existing northern junction. There are 21 hairpins and two extra travel choices at bend 6 and the summit. Use G for low range. The climb uses distance along the road, with graded shoulders, an updated bend counter, arc-length recovery and shoulder markers. Vehicle parameters are unchanged.

The full traversal regression follows the centreline in low range and measures collisions and cross-track error. At native 1080p, short Chrome samples averaged 52 FPS during initial streaming, 120 halfway up and 117 at the summit. A cold-start frame exceeded 500 ms. Next profile startup and distant terrain transitions.

## v1.5.18 Rut shadows and rock supports

The moving tyre mesh now casts shadows. The coarse shadow caster excludes the same area as the visible terrain, preventing artificial black grooves. Reduced desert groove tint across LODs. Eight samples around each scanned rock anchor the visual and physical shape in the downslope soil or reject unsupported placements. Chrome native 1080p short runs averaged 75 FPS in Amber Dunes and 83 FPS on Rustback Ridge with p95 frame times of 21.2 and 20.2 ms. Next profile streaming spikes on longer drives and check side slopes at low camera angles.

## v1.5.17 Snow Switchbacks

Travel to Ice Shelf for the flatter ice exit or Snow Switchbacks (5010 m) for seven radius-21 m bends, hillside pines and a deep eastern valley. A flowing mountain stream follows the cut channel with Ford contacts. The foam and current are shader effects without a fluid force solver. Restored the pre-v1.5.13 orbit limits and removed scroll zoom. Vehicle tuning is unchanged.

All five playable vehicles pulled away from station 2825 in simulation. Chrome at native 1080p averaged 90 FPS on ice and 98 FPS at the bends in short 5.5 s runs. Frame times exceeded 16.7 ms on some frames. Next profile long downhill drives and refine snowbank transitions.

## v1.5.16 Desert basin

Amber Dunes and Rustback Ridge now include lower mesas, washes, scanned Namaqualand formations with simplified collisions, gravel PBR, rolling and sliding gravel compression, instanced stones following the rut bed, compacted tracks and dry scrub. Use #desert or travel to Rustback Ridge and press L for noon. Two 5.5 s Chrome drives at 1920×1080 averaged 109 and 114 FPS (p95 13.1 and 12.3 ms), previously 71 and 85. Short runs include streaming and vary with system load. Small stones are visual. Next revisit the Ice Shelf ascent.

## v1.5.15 Silk Pass

The upper flanks now use warped ridges, fault cuts, downhill runoff and slope relaxation on a cached 4 m grid. Tyre sampling shares those heights. Separate overhanging ledges cast shadows but have no collision mesh. A filtered 2048 px sun depth map complements near shadows and refreshes on tile replacement. Rock layers reuse existing texture arrays with two projection orientations.

Test with Silk Pass Hairpins, front bumper and L for lighting. Six short stationary Chrome samples at native 1080p measured 120 FPS and 8.4 ms p95 against 120–121 FPS and 8.4–8.5 ms before. Road samples matched v1.5.14. Next check long drives and residual repetitive bedding in midday light. No new scans or additional GTAO pass.

## v1.5.14 Rock contact and steering

The five selectable diesels gain about 18% peak torque. Steering adds low-speed lock and quicker countersteer while retaining speed-dependent limits. A tapered chassis protects the transfer case while clearing the tyre paths. Arc samples against nearby boulders engage both tyre edges. The Red Canyon test drives over the 0.49 m boulder near 969 m from three offsets with 4WD High and both locks. Large obstacles still stop the body. Firm sand provides more support than loose dunes. Dry desert slopes and the southern backdrop use tawny bare stone. Next checkpoint covers Silk Pass mountain lighting.

## v1.5.13 Cold desert, orbit camera and persistent tyre relief

Orbit controls reverted in v1.5.17. Press L to cycle to 22:00. The full-sky Milky Way photograph is credited to ESO/S. Brunier in the embedded asset notices.

High enables three sun-shadow cascades with 182 m coverage. The fallback shadow box spans 104 m. More terrain levels cast and receive shadows. The cold desert uses muted stone, cooler haze and neutral daylight. World-space fractures shade the streamed cliffs and distant mountains. Additional ridges displace only the non-driveable mountain backdrop.

Tyre marks use the saved soil depths. Close geometry deforms in the 24 m patch. Beyond it the terrain uses depth-based shading and normal relief. The GPU caches up to 255 marked 32 m tiles within about 1 km and reloads others from soil on return. At high track density more distant pages may be evicted. Clearing saved ruts clears the visual cache. Tighter vegetation batches and updated bounds let Three.js cull per camera every frame. Shadows, reflections and physics still account for relevant objects outside the main view.

Next check extended driving, heavily tracked areas and night performance across more GPUs. Previous verified checkpoint v1.5.12 at dd9073f.

## v1.5.12 Map-wide graphics

Open Graphics settings in the pause menu. Select High on an HDR-capable WebGL2 device to enable all twelve switches. Changing one selects Custom. Lower presets reduce effects. These controls apply throughout the connected world.

- Procedural noise, normal maps and roughness maps control terrain and boulder detail. Surface detail controls the underlying close-range material pass. World generation, collisions and grip remain independent.
- Ambient occlusion combines screen depth with terrain cavity shading. Soft shadows control the filtered sun shadow map. The HDRI sky blends the local dawn panorama into the moving day sky. Vehicle environment maps stay active independently.
- Planar reflections use nearby water and ice when HDR targets are available. Particles control tyre spray, airborne sand, dust, snow and rain. Waves and rain have separate simulation controls.
- Subsurface scattering approximates light through foliage, thin windblown sand and powder snow. Volumetric light integrates mist and shafts. Motion blur follows speed. Color grade smoothly warms desert light and cools the snowline.
- Check Amber Dunes, Rustback Ridge, Ice Shelf and Cedar Hollow. Next compare long drives on other GPUs and browsers. No new external assets.

## v1.5.11 Amber Dunes return loop

Turn around at Amber Dunes or choose Amber Dunes - Return Loop from Trail start. Follow the orange markers around the 24 m radius bend. The return lane joins the through road before Rustback Ridge. Continue through Red Canyon, Dry Wash, Karu Pass, Cedar Hollow, Glacial Ford and Eagle Valley to Snowline and the summit. The side trails branch from and rejoin this road. Travel is optional.

Terrain, grip, tyre tracks and minimap share the new route. All five vehicles completed the loop in simulation. The maximum sampled centreline grade is 14.8% or less. The world boundary remains beyond the bend. Next check longer two-way drives and recovery on the return lane.

## v1.5.10 Desert and ridge materials

Travel to Amber Dunes and Rustback Ridge on High. A continuous world-space field varies mineral tint, UV offsets, relief and roughness at roughly one metre. Boulders vary by position, scale and orientation. Three wind-aligned noise octaves and two sand normal scales blend into exposed rock. Mapped ambient occlusion attenuates indirect lighting in crevices. Thin desert vegetation approximates subsurface scattering using sun direction and blade height. The changes reuse local textures and leave collision and vehicle handling unchanged. The fine ground pass fades out over 47–126 m. Next check longer routes at different times of day.

## v1.5.9 Wheel contact and running gear

Firm ground now supports the tyre across a steering-aligned footprint. Rounded shoulders and tread curvature limit how far a ledge compresses the suspension. Blended ground normals soften triangle transitions. Sand, dunes and powder retain deformable contact after rigid support caused a desert route regression. The hub rebound model and independent wheel spin remain active.

Briar, Atlas, Canyon and Tempest gain shaped rocker guards. The pickup and rally truck have machined rim lips, recessed fasteners and caliper details. Use 6 or 9 and orbit to inspect. Tests cover tyre curvature and a bank beneath one shoulder. A centre ray must still hit the heightfield. Separate solid obstacles retain Cannon ray contact. Next test longer mixed-surface drives and isolated rock edges.

## v1.5.8 Cedar Hollow and Rustback Ridge

Open Trail start in the pause menu to travel to the new cedar woodland and sandstone bench. Both are connected sections of the existing world. See BIOMES.md for the reference study and car findings. Vehicle models and handling are unchanged. Resume from v1.5.8 with longer collision and performance tests.

## v1.5.7 Alpine terrain, water and drift recovery

Wind exposure breaks up snowfields and exposes rock. Dunes have wind-aligned mineral deposits and layered cliff shading. Current deflection near shallow banks drives eddies and foam. Reflections soften with wave slope. Tyre footprints rotate with steering and widen with lateral slip. Gravel compaction is bounded. A moving handbrake slide reduces sliding rear grip and releases into progressive 4WD coupling. Tap Space while turning and countersteer as the rear wheels regain grip.

## v1.5.6 Reverse control

Reverse stays selected during coasting and handbrake stops. Opposite input brakes before changing direction. Reverse throttle ramps in and tapers before the hard RPM limit, reducing top reverse speed. Resume from v1.5.6 with additional hill and low-grip tests.

## v1.5.5 Snow, dunes, water and rear handbrake

Snow cover responds to wind exposure and slope. High ridges show bedrock and thinner haze. Dunes use mineral and wind masks with filtered sand ripples. Water uses depth and view angle for colour absorption, softer glints, reduced foam and overlapping currents.

Space locks the rear wheels and temporarily opens the centre coupling. Turn at speed, tap Space, then release and countersteer. HB indicates engagement. Shear displaces loose gravel up to 22 mm. Sand and snow compact faster. Ice and solid rock remain firm. Resume from v1.5.5 and check longer wet-road and drift sessions.

## v1.5.4 Sunrise start

All launch routes start at 06:00. The full cycle still takes 20 minutes.

## v1.5.3 Engine, wheel and climbing characteristics

Each vehicle has its own idle, limiter, torque delivery, boost response, overrun, sound pitch, shift calibration and low range. Briar and Atlas have different steel rims and wheel inertias. Tempest has wider tread blocks and a 16-spoke rally wheel. Existing wheel radii and mounts are unchanged. Press G for low range and F to cycle locks.

Gravel start test with gravity resolved along a test plane, locked axles and full throttle from rest. Highest whole-degree slope tested from 35–45 degrees with at least two metres of progress in four seconds. Briar 36°, Atlas 38°, Classic 39°, Canyon 41°, Tempest 43°. These are simulation benchmarks, not enforced limits. Uneven trails, tyre damage and surfaces change the result. Resume from v1.5.3 and compare loose sand and wet rock starts next.

## v1.5.2 Cinematic landscape and vehicle reflections

The distant mountains now use the scene fog colour and exponential depth at their base, easing into thinner air higher up. This addresses the bright gap across the desert without changing wheel contacts. Physical glass and paint share the same six-face local capture. Bloom now preserves lamp hue and fades in over a soft intensity threshold. The private Tempest audio remains local.

## Tempest 501 sound update

Press 9 to select Tempest, then accelerate with W. Two loops follow RPM and load, and three alternating throttle bursts share the existing cabin filter, limiter, mute and volume. Standard engine layers remain at 21% on Tempest and full mix on other vehicles. The optional assets/tempest.mp3 stays local. If the clip is absent or decoding fails, the standard engine remains available. The low desert camera can still reveal a distant cliff boundary.

## v1.5.1 Cinematic graphics branch (based on v1.6.0)

Temporal AA reprojects chassis and scenery separately, rejects depth changes and clips history to adjacent colours. High and above enable it with HDR. Paint captures a local cubemap one face at a time. Wet soil, moss, cooler haze and twilight lighting extend existing terrain materials. Enable Rain below snowline or Photo depth of field in settings. V enters photo mode. Auto adjusts pixel density, water updates and shadow cost. Low defaults to static paint reflections. See STRADA.md.

## v1.6.0 Local landscape release

The mountains beyond the drivable map now have recessed basins, sharper ridges, slope-dependent snow and three-axis cliff projection. Conifers have tiered boughs, varied silhouettes and moisture-dependent colour. Meadow spacing, height, colour and coverage vary with moisture and grade. Driving surfaces and colliders are unchanged.

## v1.5.0 Vehicle bodywork and driver animation

Briar 70, Atlas Overland and Tempest 501 have revised Blender bodies with tapered upper panels, inset window trim and revised lamps. Atlas carries strapped luggage. The vintage cabins have analogue auxiliary gauges and pleated seats. The driver uses skinned sleeves with shoulder, elbow and wrist joints and reacts to turning, acceleration and bumps. Existing physics and cameras remain in place.

Choose a vehicle from the pause menu. Press J for the cabin overview or 2 to drive from the seat.

## v1.4.0 Production optimization and browser beta

Main menu, staged startup, concurrent loading, shader warm-up, WebGL2 checks, context recovery, key alternatives, six graphics profiles and independent settings. Added runtime credits, frame and GPU timings and static hosting configuration. Chrome restored the Ford contract after forced context loss. High at native 1080p averaged 118.9 FPS on Tempest and 120 on Canyon over short runs.

Known limits and pending work. Beta. No production cutover. Firefox, WebKit, Lighthouse, extended profiling, long-session memory and independent asset rights verification remain untested. Compression codecs, physics interpolation, full controls editor and earlier open items remain pending.

Next. Run cross-browser staging and long-session validation before switching traffic. Resume from the tag on a feature branch after git lfs pull and npm ci. Resolve the release commit with git rev-list -1 v1.4.0.

## v1.3.0 Contracts and recovery

Open Escape then Contracts and garage. Choose supply, ice, ascent, survey or winch training. Drive through four orange gates. N attaches or releases a ray-tested anchor and U reels. Contract damage reduces power and grip. Repair, repaint or spend credits on torque. IndexedDB and localStorage preserve career and trail position. Verified 8.2 kN pull and contract reload in Chrome. Short 1080p samples averaged 118.2 and 119.9 FPS.

Known limits and pending work. Loads reduce available acceleration. No physical cargo pickup, stranded NPC rescue, procedural mission generation, full upgrades or save transfer across browser origins.

Next. Optimize UI and startup. Resume from the tag on a feature branch after git lfs pull and npm ci. Resolve the release commit with git rev-list -1 v1.3.0.

## v1.2.0 Environmental rendering

Periodic sediment transport on the material field, world-space rotated texture blending, rock fissures, slope moss, forest spacing, shore foam and atmospheric scattering approximation. Vintage seat ribs and rally harnesses follow the reference sheets. Matched short Chrome samples at 1080p averaged 118.7 and 120.1 FPS.

Known limits and pending work. No erosion of driving heights. Parallax occlusion, temporal AA, SSR and full biome seam certification remain pending.

Next. Build missions, saves and winching. Resume from the tag on a feature branch after git lfs pull and npm ci. Resolve the release commit with git rev-list -1 v1.2.0.

## v1.1.9 Automotive geometry and materials

Blender-baked tread plates, wheel-driven shaft rotation, moving links, telescoping shock sleeves, paint flakes, and transmissive vintage glazing. Short Chrome 1080p samples before and after averaged 118.8 to 118.0 FPS on Tempest and 120.0 to 120.1 on Canyon.

Known limits and pending work. Driver uses articulated two-link IK. Full skinning, local reflection probes, anisotropic body paint and complete body UV baking remain open.

Next. Improve environment continuity. Resume from the tag on a feature branch after git lfs pull and npm ci. Resolve the release commit with git rev-list -1 v1.1.9.


Browser-based off-road driving simulator. The [design brief](docs/DESIGN.md) describes the intended game. See [progress](PROGRESS.md) for implemented features. The map connects desert dunes, mountain trails and a snowy summit.

Use Git, Git LFS and Node 24. Run `git lfs install --local` after cloning. Keep simulation and rendering in src, tests in tests and asset provenance in [assets](assets/README.md).

## v1.1.8 truck inspection

Select Canyon with 6 or Tempest with 9. Orbit low to see the shafts track the axles. Look across the front quarter in daylight to see the curved shoulders, metallic paint and tinted glazing. All five vehicle choices and driving configurations remain available.

## Alpine v1.1.2

Run git lfs pull, npm ci, npm test and npm run build. Open dist/index.html to start in the Trail Classic at Pine Basin Vista, 110 metres before the ford. Append #desert for the former Amber Dunes start. Escape opens travel, vehicle and camera settings. Use the Detail button to cycle presets. Expand Graphics settings for individual switches and exposure.

| Preset | Base resolution scale | Shadow map | Lighting |
|---|---:|---|---|
| Low | 68% | Off | Direct rendering |
| Medium | 85% | 1024 | Mist and leaf transmission |
| High | 100% | 1536 | Adds SSAO, highlight bloom and ford reflections |
| Ultra | 108% | 1792 per split | Three cascades |
| Cinematic | 120% | 2048 per split | Three cascades and extended vegetation range |

The base resolution uses device pixel ratio capped at 1.5. Low and Medium enable dynamic resolution by default. High opens at native scale with adaptive resolution off. HDR rendering combines hardware multisampling where supported with directional edge filtering. Below 57 FPS the scale drops in 10 point steps to a 70% floor, with reduced shadow resolution at 80%. Three seconds above 72 FPS allow recovery in 5 point steps. Preset selection resets individual switches.

- Sun shadows use filtered depth maps. Cascaded shadows require sun shadows.
- Ambient occlusion adds depth-based contact shade. Valley mist samples air density along each view ray. HDR bloom affects highlights above the brightness threshold. Exposure controls ACES output.
- Leaf transmission lights backlit foliage. Vegetation and gravel controls branch deflection, grass recovery and stone motion.
- Water reflection draws the reflected scene within 120 metres of Glacial Ford. Waves and wakes control ripples. River caustics brighten the shallow riverbed. The reflective pass and bloom fall back to off without floating-point render targets.
- Surface detail controls the near-ground atlas, roughness and normal variation. Toggle individual options to isolate GPU costs. Travel to Glacial Ford to test water or use L and H to test light and headlight changes.

## Development

Review the diff for secrets and stage only completed files including CHANGELOG.md and PROGRESS.md. Run `node scripts/finish.mjs "feat: describe change"` for a feature or append a version such as `v0.1.0` on main for a milestone. Run `node scripts/finish.mjs --push` with the optional version to retry an interrupted push. The script checks visibility using Git Credential Manager, commits staged work, pushes and verifies GitHub refs. It runs at feature completion, never on a timer.

Inspect a milestone safely with `git worktree add --detach ../terrain-review v0.0.1`. Use git revert on the offending commit for shared history, then retest. Never force-push main.

## Drive Karu Pass

Run npm ci and npm run dev, then open the local URL. For offline play run npm run build and open dist/index.html in a WebGL2 browser. Run npm test for the fixed-step driving suite.

Click the driving area once to lock the mouse. Move it to orbit, or look around in the cabin. Escape releases the pointer. Dragging works without pointer lock. Press 1 to return to chase. Press 6 for Canyon, 7 for Briar 70, 8 for Atlas Overland or 9 for Tempest 501. Escape > Vehicle includes Trail Classic. Switching vehicles recovers on the current trail with the brake held. Press W to start. Press J for a centred interior inspection or 2 to drive. All five use right-hand steering. Briar has a two-spoke wheel and tuning dial, Atlas a four-spoke wood wheel and working analogue clock, Tempest a rally wheel and cage, Canyon a three-spoke wheel and utility dash. Trail Classic retains its original controls.

| Vehicle | Mass | Peak torque target | Tyre diameter | Wheelbase |
| --- | --- | --- | --- | --- |
| Trail Classic | 1,950 kg | 365 Nm | 810 mm | 2.36 m |
| Canyon pickup | 2,480 kg | 530 Nm | 904 mm | 2.97 m |
| Briar 70 | 1,650 kg | 320 Nm | 780 mm | 2.22 m |
| Atlas Overland | 2,250 kg | 475 Nm | 860 mm | 2.86 m |
| Tempest 501 | 4,020 kg | 1,080 Nm | 1,220 mm | 3.45 m |

These are fictional diesel calibrations. The trucks have different turbo response, reduction ratios, suspension travel, braking and wheel inertia. Trail Classic uses the packaged mesh. Briar, Atlas and Tempest use Blender exports. Canyon is generated at startup. Engine audio uses pitch and load variants of the existing three recordings.

Follow the orange markers north for 5.6 km from Amber Dunes to the summit. Press R to restart after finishing.  The camera lifts over rising ground. Five contact samples per tyre follow the same fine relief rendered on the road.

One full day takes 20 minutes of running simulation (10 minutes from sunrise to sunset and 10 overnight). Press L to skip to dusk, night, dawn or noon. H or the clock button cycles Auto, Low, High and Off. Auto selects low beams at twilight. High beams are narrower with greater reach. The game starts at 16:00 in Auto.

Lift off W while moving in gear to feel engine braking. The HUD indicates substantial overrun torque. The automatic clutch releases near idle. Use G at low speed for stronger downhill control. S applies the service brakes and then selects reverse near standstill. Space applies the rear parking brake. The simulated diesel has a torque curve, flywheel inertia, idle governor, delayed boost, a rev limiter, four forward ratios and reverse. Parameters are estimates. The fuel gauge tracks simulated combustion. Restart restores starting fuel. Press R to refuel if empty. Press 2 for the right-hand driving position. For loose gravel, select Karu Pass in the Escape menu. Watch from Rear wheel or Top-down as you accelerate. Snow and sand throw lighter particles while gravel bounces. Press I to watch the suspension travel. Free extension uses 54, 74 or 235 kg equivalent unsprung mass per wheel depending on chassis.

The lower-right counter shows rendered frames per second. Press Escape and use Detail to cycle Low, Medium, High, Ultra and Cinematic. Dynamic resolution can be toggled under Graphics. Simulated tyre contacts, lighting controls and route physics stay active. Lower panels pick up dust or snow per vehicle during the session. Driving through the ford washes the paint.

High detail uses directional shadows and live mirrors. A generated mountain panorama provides paint and glass highlights. Low disables sun shadows by default.

Press 3 for Amber Dunes or 4 for Snowline. Drive forward, press I for sinkage in wheel order (front left, front right, rear left, rear right), then select Top-down under Escape > Camera. Reverse along the grooves to compare packed ground with untouched soil. Wheelspin digs deeper and increases drag. Escape > Clear ruts resets the tracks.

Wheel rays sample a 6-point-per-metre deformation grid. The 32 m square around the camera renders those same depths, fading at its edge. The underlying chassis collision mesh stays rigid. The game saves millimetre depths locally every five seconds and on page hide. Reopen the same file in the same browser profile. Storage restrictions or quota limits can prevent new saves. The pause menu reports Session only if saving fails.

Use W to accelerate, S to brake then reverse, A/D to steer and Space for the rear handbrake. T cycles 4WD, AWD and rear drive. F cycles open axles, rear lock and both axle locks. Rear drive only supports the rear lock. G selects low or high range. C cycles views. Drag to orbit. R recovers on the road. Escape opens controls, detail level and restart. The summit marker is 5,600 m north of the desert start. Progress measures northward displacement along the map.

## Explore

Press 3 for Amber Dunes, 4 for Snowline or 5 for Falcon Peak with 4WD, low range and rear lock preselected. Escape opens all ten starts and drivetrain options. Press W or S to release the arrival brake.

Press B for the north-up map. Follow orange for the main road, teal for trails. Pale blue on the snow road marks ice. The ford is at 3,230 m. Ibex Ridge branches left at 2,210 m, Falcon Peak left at 3,290 m and Eagle Traverse right at 3,380 m. All three reconnect. Falcon Peak rises about 212 m over the ascent and has tight, steep bends. Disengage axle locks for easier steering on firm surfaces.

The seeded region spans 1,536 by 5,912 metres with a small recovery margin. Driving past the outer bounds returns the vehicle to Karu Pass. Terrain streams in 96 m tiles with 1, 4 and 12 m sampling. The inline worker builds distant tiles. A moving 97 by 97 collision grid uses the same height function and metre spacing as the nearest mesh. The original 680 m route remains covered by a regression test.

Press I to toggle live telemetry. Bars show compression over 290 mm. Loads are in kN. Signed longitudinal slip uses a 2 m/s denominator floor at low speed. Positive steering angles turn left.

## Cockpit and audio

Press 2 for the driver seat or 1 for chase. C and Shift+C cycle the 15 views. Escape opens the camera selector and steering response and engine volume sliders. Drag to look around. V toggles free flight with WASD, Q/E for height and Shift for speed. The handbrake engages during free flight.

Press a key or click the game to start audio. M toggles mute. The original diesel loops blend with throttle, RPM, incline and slip and soften inside the cabin. The wheel uses a 15 to 1 ratio. Fuel consumption is estimated. An empty tank cuts combustion.

## Physics configuration

Cannon ES resolves rigid contacts at 120 Hz. src/chassis.ts replaces the default spring and friction calculations. The default SUV in src/drive.ts uses a 1,950 kg chassis, 2.36 m wheelbase, 1.68 m track and 405 mm tyre radius. Springs have 460 mm free length and 38/35.5 kN/m front/rear stiffness. Progressive stops engage after 195 mm. Compression and rebound start at 3,250 and 4,750 N s/m. Anti-roll coupling is 8.5/5.2 kN/m front/rear.

Default SUV wheel inertia is 3.1 kg m² with 12 substeps per tick. Longitudinal slip and lateral slip angle compete for a load-dependent friction budget. Each contact samples src/surfaces.ts for grip, rolling resistance, slip stiffness and post-peak sliding. AWD apportions torque according to estimated axle grip and slip. 4WD couples the axle averages and each lock synchronizes its axle during wheel substeps. The SUV engine targets 365 Nm. Low range multiplies gearing by 2.3. These parameters are prototype estimates.

Generated trees and rocks share placement with src/obstacles.ts. A moving 3 by 3 neighbourhood of 12 m cells activates tapered trunks and convex rock proxies. Rocks with vertical radius under 18 cm and guide posts are decorative. No asset downloads are required.

### Trail Classic

The game opens with the Alpine Green SUV. Use [ and ] for the left and right indicators, X for hazards, H for the headlight cycle and 2 for the driver seat. The side and centre mirrors refresh in rotation. Detailed hardware drops out beyond 17 m and the cockpit beyond 14 m.

### Archived Titan suspension inspection (through v1.1.5)

Press 7 to select Titan. Use Orbit and lower the camera behind the truck to view both shocks, spring seats, axle and four-link mounts. Drive slowly over uneven ground to watch the axle tilt between the simulated hubs.

### Live mirrors in v1.1.2

Press 2 for Driver and look to either side. The centre camera clears the tail, while door cameras follow the track width. The three views share a staggered render budget, use half-float targets with an sRGB fallback and lift shadows after dusk. River reflections reuse the main view.

## v1.1.3 graphics across the route

Press Escape to adjust graphics. High uses native resolution at 1080p with dynamic resolution off. Ultra and Cinematic add cascades and supersampling. Low and Medium trade detail for speed. Individual switches apply throughout the world. Choosing another preset resets the switches.

- Sun shadows and Cascaded shadows control sunlight occlusion. Use both with Volumetric light to see shafts between trees. Press L to change the time and H to cycle headlights.
- Ambient occlusion darkens contacts. HDR bloom softens bright highlights. Adjust exposure for the display.
- Planar water & ice shows reflections at Amber Dunes (drive forward about 18 m), Dry Wash, Glacial Ford and the three frozen road segments starting near Ice Shelf. Waves and wakes and River caustics affect liquid water. Bloom and planar rendering require floating-point colour support.
- Leaf transmission affects backlit foliage. Vegetation and gravel controls local interaction. Surface detail governs close material normals and roughness.
- Dynamic resolution adjusts rendering cost. Motion blur follows driving speed and direction. It fades in above 7 km/h and excludes the HUD.
- The exterior speedometer reads longitudinal speed in km/h with a 0–160 dial, numeric readout, gear and RPM strip.

## v1.1.4 driving and water

- Press Escape, select Silk Pass • Hairpins and travel. Use G for low range. The marked spur climbs through eight tight bends and reconnects to the trunk.
- Press 2 to watch the right-hand-drive driver's gloves follow steering. The left hand reaches for the selector during automatic gear changes. Passenger view shows the driver when looking right. The Trail Classic also has a visible driver through its transparent windows.
- Drive into Glacial Ford, Amber Dunes or Dry Wash. Enable Waves and wakes for tyre splashes, propagating ripples and foam. Enable Planar water & ice for refracted terrain and reflections on capable GPUs.
- Summit, Canyon and Trail Classic gain chassis rails, underbody armour, a strapped fuel tank and exhaust. Titan retains its dedicated frame.

## v1.1.5 cabin and trail wear

Press **J** for a centred cabin inspection with the driver and front backrests hidden. Press **J** again or **2** to drive from the right seat. Inspection shows a media display mock-up based on the reference. Driver view shows live drive mode, speed, fuel, range, gear and locks. The media and climate controls are visual details only. The existing camera list and controls remain available.

Permanent pairs of worn lanes follow the main route and all four branches before you drive them. Player ruts still use the original deformation system and storage key. Browser storage for separate local HTML files may be isolated by the browser.

Try Silk Pass for alternating hand grips and Glacial Ford for directional spray. Select High for native 1080p at 100% display scaling, then disable dynamic resolution if previously enabled.
