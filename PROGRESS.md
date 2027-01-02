# Progress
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

Scroll over the game to zoom in Orbit. Drag down to lower the camera and keep dragging to tilt up. Press L to cycle to 22:00. The full-sky Milky Way photograph is credited to ESO/S. Brunier in the embedded asset notices.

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

Resume from v1.5.7. Check extended high-speed gravel and wet-bank runs next. Short Chrome samples only, no sustained frame-rate guarantee.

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

Resume from v1.5.2. Chrome High, native 1920 × 1080, 6.2 second drives before the last altitude adjustment averaged 115.9 FPS desert, 116.9 forest, 115.6 snow. P95 times were 11.7, 12.0 and 12.7 ms. Next check long-route frame pacing, temporal foliage stability, VRAM and cross-browser compatibility.

## Tempest 501 sound update

Press 9 to select Tempest, then accelerate with W. Two loops follow RPM and load, and three alternating throttle bursts share the existing cabin filter, limiter, mute and volume. Standard engine layers remain at 21% on Tempest and full mix on other vehicles. The optional assets/tempest.mp3 stays local. If the clip is absent or decoding fails, the standard engine remains available. The low desert camera can still reveal a distant cliff boundary.

## v1.5.1 Cinematic graphics branch (based on v1.6.0)

Temporal AA reprojects chassis and scenery separately, rejects depth changes and clips history to adjacent colours. High and above enable it with HDR. Paint captures a local cubemap one face at a time. Wet soil, moss, cooler haze and twilight lighting extend existing terrain materials. Enable Rain below snowline or Photo depth of field in settings. V enters photo mode. Auto adjusts pixel density, water updates and shadow cost. Low defaults to static paint reflections. See STRADA.md.

Resume on feature/cinematic151. Chrome switched all profiles and recovered the Ford mission after forced context loss. Remaining work includes checking long sessions, VRAM, other browsers, foliage shimmer and wheel ghosting. Glass still uses the existing environment. No new vehicle meshes or full visual parity claim.

## v1.6.0 Local landscape release

The mountains beyond the drivable map now have recessed basins, sharper ridges, slope-dependent snow and three-axis cliff projection. Conifers have tiered boughs, varied silhouettes and moisture-dependent colour. Meadow spacing, height, colour and coverage vary with moisture and grade. Driving surfaces and colliders are unchanged.

Resume from local tag v1.6.0. All 103 tests and the build passed. Chrome at native 1080p averaged 117.8, 118.6 and 120.1 FPS over short desert, forest and snow drives. Some distant cliff streaking remains. Next inspect the cliff faces in low sunlight and test longer routes. No remote deployment.

## v1.5.0 Vehicle bodywork and driver animation

Briar 70, Atlas Overland and Tempest 501 have revised Blender bodies with tapered upper panels, inset window trim and revised lamps. Atlas carries strapped luggage. The vintage cabins have analogue auxiliary gauges and pleated seats. The driver uses skinned sleeves with shoulder, elbow and wrist joints and reacts to turning, acceleration and bumps. Existing physics and cameras remain in place.

Checkpoint v1.5.0. Chrome checks covered five vehicles and steering in driver view. Short native 1080p runs averaged 118.5 FPS in Tempest and 119.9 in Canyon with 95th percentile frame times of 10.9 and 11.4 ms. These samples do not cover every biome. Models remain approximate and the driver has no facial animation. Resume by reviewing git log and testing the fleet on rough ground before the next environment pass.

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

## v1.1.8 release

Includes 7a20503. Verified both truck profiles in Chrome. Short native 1080p driving samples averaged 118.9 FPS on Tempest and 120 on Canyon. Resolve release with git rev-list -1 v1.1.8. Resume on a branch from main for extended articulation checks.

## v1.1.8 truck surfacing

Reshaped Canyon and Tempest with spline profiles, curved panels, tinted glass, clearcoat, running lights, arch liners and alloy wheels. Fixed downward-pointing driveshafts by aligning cylinder length with the differential. Added wheel diameter, material and shaft endpoint checks. Five vehicles remain. Exterior cabin details are simplified. Next step is checking full travel at maximum steering on rocky trails. Resume from main with Git LFS and npm ci.

## v1.1.7 release

Includes b8442c2. All 95 tests passed. Inspected five vehicles in Chrome at 1920 by 1080, including the driver and centred dashboard cameras. The 20-minute cycle is covered by simulation tests. Resolve the stable commit with git rev-list -1 v1.1.7. Resume on a new branch from main for interior and glazing work.

## v1.1.7 vehicle and daylight update

Added three Blender vehicle bodies, distinct right-hand steering wheels and dashboard fittings, and a working Atlas clock. Removed the bonnet strips and seated the wipers on a continuous seal. Day and night each take 600 simulation seconds. Added tests for Blender geometry and the solar clock. Shared cockpit structure and opaque exterior glazing remain. Next step is fitting visible interiors to the exterior windows. Resume with git lfs pull, npm ci and npm test.

## v1.1.6 release

Includes 83ed737. All 94 tests passed. Chrome at 1920 by 1080 averaged 119 to 120 FPS on short desert, wash, ford, forest and snow drives. Occasional frames exceeded 16.67 ms. Resolve release with git rev-list -1 v1.1.6. Resume from main on a branch for cockpit alignment.

## v1.1.6 garage and rendering

Replaced Ruby and Titan in the playable roster with Briar 70, Atlas Overland and Tempest 501. Added procedural Canyon bodywork, shaded pine instances, slope-based snow, adaptive light shafts and GPU water spray. Trail Classic remains available. Tested vehicle dynamics, menu options and mesh bounds. Shared cockpit and dark exterior glass remain. Next work is vehicle-specific cockpit alignment. Resume from the tagged release with npm ci and npm test.

## v1.1.5 release

Includes b1006ff. Press J to inspect the cabin or 2 to drive. All 80 regression tests passed. See docs/DESIGN.md for the five-route benchmark. Resolve the stable commit with git rev-list -1 v1.1.5. Resume on a branch from main for extended testing and cabin material refinement.

## v1.1.5 - Cabin, driver, water and trail wear

Checkpoint 999dd1b from 0effefb. Added centred cabin inspection (J), a photo-inspired right-hand dashboard, timed steering regrips, a two-link elbow solve and directional spray. Replaced both sources of static wheel stripes with continuous route masks. Player deformation is unchanged. Browser checks covered steering, shift, splash and inspection. Native 1080p High missed stable 60 FPS while RDR2 shared the GPU. Isolated High retest averaged 119.1–120.1 FPS across five routes with 11 of 8,330 frames over 16.67 ms. Next check longer sessions. The cabin is a 3D approximation, with display-only media controls.

## v1.1.4 release

Includes a715d8d. Browser checks covered steering, D2 shift, river spray, desert puddles and Silk Pass travel. Stable revision via git rev-list -1 v1.1.4. Resume from main for extended frame-time tests at crossings and further driver work.

## v1.1.4 - Silk Pass, driver and water

From e7991ef through checkpoint b8afe81. Added eight switchbacks, articulated gloves and gear reach, underbody hardware, normalized rollover shadows, wheel-driven spray and a damped GPU heightfield. 78 tests passed. Amber Dunes GPU readback confirmed two alternating texture IDs and decaying waves. Silk Pass test completed all eight bends with no obstacle impacts. Next check long runs, external driver visibility on opaque vehicle assets and water performance on lower-end GPUs.

## v1.1.3 release

Stable graphics revision bb6c81a. Resolve release with git rev-list -1 v1.1.3. Chrome RTX 5060 Ti High native 1080p, Titan desert / forest / snow. Earlier v1.1.2 tests averaged 119.8 / 120.0 / 120.0 FPS. Shorter 125 m runs capped near 8 m/s averaged 118.6 / 120.0 / 120.0 FPS, p99 13.8 / 11.4 / 11.3 ms. Five desert frames over 16.67 ms, none elsewhere. Test suite and camera, fleet, preset and travel checks passed. Different run lengths and speeds limit comparison. Resume from main for longer runs, including faster dune handling and lamp occlusion.

## v1.1.3 - Graphics across biomes

Built on cea7133. Added shadow-aware mist, headlight scattering, two desert pools, reflective ice, snow detail, optional depth-aware motion blur and a calibrated speed dial. All 13 switches exercised in desert, forest and snow in Chrome. One fast automated desert run rolled the Titan. Retest at lower speed and check long sessions next. See README for settings and DESIGN for limitations.

## v1.1.2 Alpine release

Includes alpine cliffs and forest detail, connected Titan suspension and live mirror repairs through 3a412fd. Short High native 1080p Titan drives averaged 119.8 to 120 FPS across three biomes before the cockpit update. One frame exceeded 16.67 ms. Longer night testing remains. Resolve the release with git rev-list -1 v1.1.2 and resume from main on a feature branch.

## v1.1.2 - Live mirrors

Following 333c93d, adjusted rear sight lines and mounted glass, improved night exposure and staggered updates. Checked Eagle Traverse at 19:30 and noon. Titan cockpit averaged 118.3 FPS in a short 1080p run. Next run extended night routes.

## v1.1.2 - Titan suspension

After 8adde60 the Titan now has a braced frame, seated coilovers, triangulated links and articulated driveshafts. Checked rear, side and moving views and full suspension travel. Physics unchanged. Next check cockpit mirrors.

## v1.1.2 - landscape milestone

From checkpoint aa8a3cf, added folded conifer crowns with distance fading, forest floor shade, willows, snowy tree clusters and eroded cliff spurs with sandstone in the desert. On Chrome High at native 1080p the v1.1.1 and v1.1.2 automated drives averaged 119.7 / 119.7 FPS in the desert, 118.6 / 120.0 in forest and 119.7 / 120.0 on snow. The forest and desert drives each covered 202 m. The snow run covered 189 m in 26 seconds. Three desert frames exceeded 16.67 ms. Next correct the exposed Titan axle and suspension mounts. Run git log -1 and read the current branch before resuming.

## v1.1.1 Alpine release

Stable v1.1.1 includes feature commit feefd3c. Use git rev-list -1 v1.1.1 for the tagged release commit. Resume from main on a feature branch. Next test long drives through desert, forest and snow and refine distant vegetation transitions.

## v1.1.1 - Alpine detail

From checkpoint b255130, rounded Trail Classic roof, bonnet, flared arches and bumper edges in Blender. Added HDR multisampling, stepped alpine rock formations, clustered forest stands, two conifer silhouettes and curved grass with distance-based detail. High now defaults to full resolution. Original road height and driving systems are unchanged. Additional trees use the obstacle index.

Chrome High on RTX 5060 Ti, native 1920 x 1080. Same 600-frame throttle test on v1.1.0 and v1.1.1 measured 118.9 FPS in both runs. Frame time p95 improved from 9.3 to 8.9 ms. A separate automated 215 m route through the ford averaged 119.8 FPS across 2685 frames, p95 10 ms and p99 12.2 ms. These are short, refresh-limited results. Earlier sessions with v1.1.0 recorded much lower results. Check git log -1 and run git lfs pull, npm ci, npm test and npm run build to resume. Next examine distant tree transitions and long-run performance across biomes.

## v1.1.0 Alpine release

Stable web release v1.1.0 combines the verified terrain fix 8b7bcf4, Trail Classic 653c3a3 and alpine landscape cd8ed36. Resolve the release commit with git rev-list -1 v1.1.0. Resume on a new feature branch from main after reading the latest log. The next priority is stable native 60 FPS, followed by richer cliff faces and conifer silhouettes.

## v1.1.0 Alpine - Pine Basin Vista

After checkpoint 653c3a3, added a perimeter mountain range, distant rock texturing, clustered fir and spruce stands, meadow flowers, trail wear and a Pine Basin start. Improved reflection culling and replaced multisampled HDR targets with directional edge filtering. Preserved the 120 Hz driving model and playable elevations. Captures at stations 960 and 1020 exposed excessive snow spires in the first pass. Broader ridges and less snow improved the skyline. Cliffs and vegetation remain more uniform than the reference. Two 600-frame Chrome runs on RTX 5060 Ti High measured 56.7 FPS native 1080p (31 ms p95) and 58.1 FPS adaptive (28.7 ms p95). These short straight throttle tests included leaving the road. Next refine distant geology and frame pacing. Check git log -1, run git lfs pull and npm ci, then npm test and npm run build.

## Web v2.0 preview - Trail Classic and alpine checkpoint

After terrain commit 8b7bcf4, added an original Blender shell, tread, hubs, brake hardware, articulated steering and axle links, rooftop cases, transparent glazing, signals, mirrors and drying surface deposits. All eight comparison views captured in Chrome. Night run at 1080p averaged 63 FPS over 180 frames. Mirrors refresh sequentially. Use git log -1 for the checkpoint on feature/visual-overhaul. Next improve alpine vistas without moving driving surfaces.

## Web v2.0 preview - continuous hillsides

Replaced per-face slopes and hard PBR switches with shared world-space gradients, soft triplanar weights and independent repeating mip layers. Instanced grass now follows moisture, elevation and slope and fades with distance. After checkpoint bc112bc, Chrome High at 1080p on the RTX 5060 Ti crossed 96 and 192 metres from Karu Pass in a 215 m run at 119.8 FPS (8.35 ms mean, 8.4 ms p95). Check git log -1 for the latest commit. Next continue Trail Classic on feature/visual-overhaul. Remaining coverage includes distant snow transitions.

## Web v2.0 preview · lighting and water

Added depth-based ambient occlusion, six-sample valley mist, HDR bloom, shadow cascades, surface variation, dynamic ford reflections, caustics, wakes, exposure and per-effect controls. See README.md for presets. The latest verified contact update was ddc5d93. Resolve the current work with git log -1 on feature/visual-overhaul. Stable main remains v1.0.3.

Chrome at 1080p High on an RTX 5060 Ti measured 119.1 FPS and 8.9 ms p95 before changes versus 119.3 FPS and 8.8 ms p95 after changes on the 600-frame desert test. Timberline averaged 120 FPS over 180 frames. The runs are short and likely refresh limited. All five presets and twelve switches were exercised. The tests cover wheel contact, wake emission and shadow rig disposal. Next verify longer wet-weather runs and refine the foliage, glass and vehicle interiors.

### Web preview · vegetation and gravel

Vehicle envelopes deflect foliage. Wheel contact flattens grass before a gradual recovery and rolls loose stones with downhill acceleration. These reactions are session-local. Large rocks and trunks retain Cannon collision. Private remote verified at e8a46d1.

## Web v2.0 in development

Stable Web v1.0.3 remains on main. Worktree terrain-web-v2 uses feature/visual-overhaul. Last validated fleet commit 7e9728f. Resolve the current preview with git log -1. Repository privacy restored and verified. No release tag.

Timberline Pass includes the Canyon spawn, shared rutted height grid, an optional rock line, instanced trees, shrubs, ground cover and rocks, PBR atlases, HDR reflections and distance fog. In Chrome on the RTX 5060 Ti at 1920 × 1080 High, 180 frames averaged 120 FPS at Timberline. A 600-frame Amber Dunes run averaged 118 FPS on Web v1.0.3 and 119 FPS here. Short runs do not establish sustained frame pacing. All 64 tests passed. Smoke checks covered all camera selections, vehicle switching, presets and travel.

Remaining work includes the unavailable screenshot comparison, higher fidelity trees, exterior glass, separate interiors, lamp masks, wet rock contacts, accurate full-travel arch clearance, asset compression and other biomes. Resume with git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, run git lfs fsck and the test suite.

Replaced the four body shells and tyres with rigged CC0 GLBs. Preserved physics, running gear, soil deposits and driver controls. Exterior glass is baked, lights are texture masked and the RHD cabin remains shared. The flat rear camera reflection was retired with the old tailgate. Next is visual comparison and refinement of the showcase.

Stable version v1.0.3. Latest tested physics commit efb88b3. Resolve the release with git rev-list -1 v1.0.3 and compare against git ls-remote origin refs/heads/main.

## Completed

v1.0.3. Extended terrain streaming from 8 to 12 rings, lowered daytime haze and increased main rock and tree cluster range from 430 to 620 m. Added simpler horizon lighting, lighter wheel shadows, paired wheel paths, wind-sculpted sand, shaped truck bed arches and a curved Classic roof. Reduced low-speed anti-roll stiffness and smoothed clutch take-up on every vehicle. Chrome checked all four vehicles, both truck drives, high beams, snow and pointer lock. The 14-frame Amber Dunes High run at 1120 x 630 measured 3.01 FPS for v1.0.2 and 3.60 FPS here in Chrome SwiftShader. Triangles fell from 422k to 397k, draw calls rose from 186 to 255. Software results vary. Next, profile distant tile batching and frame pacing on hardware.

v1.0.2. Revised low-speed compression damping, rut sampling by tyre width, shift torque and downhill engine braking. Added fuller fenders, brake rotors, swept spokes, sidewall rings, sediment shading and debris at desert boulders. Reduced the full-resolution rut region from 32 m to 24 m and shadow maps from 1536 to 1280 pixels per side. Distant terrain switches detail earlier. In a paired 14-frame Amber Dunes High run at 1120 x 630, Chrome SwiftShader measured 2.68 FPS for v1.0.1 and 3.09 FPS here. Triangles fell from 445k to 413k per frame. The software test is short and does not establish hardware FPS. Check shadow sharpness and distant track transitions during GPU testing.

v1.0.1. All four vehicles have slower, rate-limited shock extension, tapered bodywork and lower-cost wheel details. Titan gets progressive stops, revised turbo response and reduced fuelling during shifts. Added swept truck bed braces, sand drifts, rock seams and snow shading. Simplified rock meshes. Full compression to half extension takes 0.25 s on both SUVs and Canyon, 0.31 s on Titan. Titan peak wheel load fell from 45.4 to 36.8 kN on a 1 m flat drop. The 14-frame High Amber Dunes benchmark in Chrome SwiftShader at 1120 x 630 rose from 2.62 to 3.00 FPS with 495k to 445k triangles per frame. Short software runs vary.

v1.0.0 adds the Canyon pickup (6) and Titan monster truck (7), separate engine and chassis profiles, revised SUV rooflines, size-aware cameras, fuel recovery and terrain detail switching. All 51 automated tests passed, including a 100 m Falcon Peak climb for each truck. Chrome verified all four exteriors, truck shortcuts, acceleration, recovery, the night cockpit and low-angle mouse look. A 14-frame High preset comparison at 1120 × 630 in Chrome SwiftShader measured 2.37 FPS on v0.9.0 and 2.70 on v1.0.0. Triangles per frame fell from 587k to 495k. The short software benchmark does not predict GPU performance.

v0.9.0 adds partial rut updates, simpler distant rocks, reduced reflection work, an FPS counter and optional automatic resolution control. Both vehicles accumulate surface deposits. Chrome verified mouse lock, driving, both vehicles, night cockpit and all three quality levels. In a short 14-frame 1120 × 630 High-detail Amber Dunes acceleration test after 9 warm-up frames, Chrome SwiftShader increased from 2.02 to 2.41 FPS and submitted about 587k triangles per frame versus 839k previously. This is software rendering and the test is too short to establish GPU performance.

v0.8.1 adds the Summit V exterior, the vehicle selector, moving axle visuals, road relief and five tyre contact samples. Chrome verified both bodies, driving, driver view, mouse lock and release, and low orbit. Camera tests cover a full low sweep at four starts.

v0.8.0 adds the day and night cycle, paired headlights and a rebuilt diesel drivetrain with overrun braking. L skips time and H cycles beam settings. Chrome checks covered automatic and manual beams, driver view, dawn, driving and audio. Test fixtures include simulated 6% descent, matched torque for low range, and impact-relative collision checks.

v0.7.0 adds daylight and sunset (L), terrain and wheel shadows, reflective SUV materials, a live rear-window view, layered forest canopies, rock strata, surface debris and right-hand drive (2). Unloaded wheels now extend progressively. All 35 tests, TypeScript and Vite passed. Chrome verified both lighting modes, driver and passenger views, travel, engine playback, drivetrain and recovery.

Amber Dunes, Red Canyon, Dry Wash, Snowline and Ice Shelf share a continuous drive with Karu Pass. Falcon Peak adds a technical ascent and descent. Press 5 for its low-range preset. AWD, coupled 4WD, rear drive, axle locks and per-contact surface forces are active. Added frost, sand ripples, snow, spray, tyre marks and uphill diesel audio.

Wheel loads and slip now change soft ground. Tracks affect suspension, grip and resistance and survive travel and local reloads. Press I for sinkage. Tests cover five routes, surface response, depth restoration and mesh agreement. Chrome checks include driving, clearing saved tracks, audio and cameras.

## In development and known limitations

No unfinished code on main. The SUVs share a chassis. All vehicles use the same cockpit layout and diesel source recordings. The trucks have distinct tuning. Mouse lock availability depends on browser permissions. Engine and clutch parameters are estimates. Headlights use spotlights without separate beam shadow maps. Reflections use a static panorama plus a reduced-rate tailgate camera. Shock response is an approximation without measured vehicle data. Wheel contact deforms locally while the rigid body floor stays fixed. Tracks render near the camera and browser storage limits apply. Snow and sand resistance, drivetrain constraints and diesel sounds are approximations. Off-route cliffs can be impassable. Real vehicle calibration and hardware FPS are unverified.

Next objective is hardware testing and rebound calibration. Profile frame pacing on a gaming GPU, then refine truck suspension and steering from driving feedback.

## Resume

Inspect git status and git log -5, read AGENTS.md, README.md and docs/DESIGN.md, then use Node 24 with npm ci, npm test, npm run build and npm run dev. Checkpoint before major changes. Use feature branches and preserve the offline build.
