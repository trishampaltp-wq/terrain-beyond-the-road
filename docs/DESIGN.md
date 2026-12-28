Act as an autonomous senior game developer, vehicle physics engineer, 3D environment artist, technical artist, and performance optimization engineer.

Build a complete, playable, high-quality, browser-based open-world off-road driving simulator from scratch.

Do not merely provide instructions, a development plan, pseudocode, or a mockup. Create the actual project files, install dependencies, implement the systems, run the application, test it, identify problems and iteratively fix them.

## 1. Core vision

Combine the best aspects of:

- https://bruno-simon.com/ — browser-based 3D interaction and polish.

- https://slowroads.io/ — seamless procedural world generation.

- SnowRunner — beautiful environments and technical off-roading.

- BeamNG.drive — realistic vehicle behaviour.

- Expeditions: A MudRunner Game — wilderness exploration.

- Pure Rock Crawling — suspension articulation and rock crawling.

- GTA V — camera freedom and immersive driving.

The result must feel like a proper 3D PC game running inside a browser, not a conventional website with a small driving minigame.

The primary gameplay loop is unrestricted wilderness exploration, hill climbing, rock crawling, and enjoying realistic vehicle mechanics.

## 2. Hardware and development environment

My computer specifications:

- AMD Ryzen 7 9700X

- NVIDIA RTX 5060 Ti 8 GB

- 16 GB DDR5 RAM

- Windows 11

- Approximately 500 GB of available SSD storage

- Blender available

- 1080p high-refresh-rate monitor

Use the available local development tools and Blender where appropriate.

Target 60 FPS at 1080p on this hardware. Implement adjustable graphics settings for weaker computers.

Do not assume performance targets are achieved until benchmarked.

## 3. Technology

Use an appropriate modern stack, preferably:

- Three.js

- WebGPU where stable and supported, with WebGL2 fallback

- Rapier physics or another suitable physics engine

- TypeScript

- Vite

- GLSL or TSL shaders

- Web Workers

- Web Audio API

- GLTF/GLB models

- Compressed textures and meshes

- Blender for asset creation and modification

You may change the stack if there is a technically superior solution, but document your reasoning.

The final game must run natively in a modern browser without requiring Unreal Engine, Unity, cloud streaming, or additional software on the player's computer.

## 4. Mandatory graphical quality

The graphics must be semi-photorealistic and cinematic.

Do NOT use:

- Low-poly cartoon terrain.

- A vehicle constructed from visible primitive boxes.

- Flat monochromatic terrain.

- Repeated obvious texture tiles.

- Floating vegetation.

- Artificial-looking randomly distributed hills.

- Empty environments.

- Excessive bloom or fog to conceal poor graphics.

- Placeholder models in the final build.

Use the attached reference images as visual targets.

Implement:

- High-quality PBR materials.

- Detailed terrain textures.

- Normal, roughness and ambient occlusion maps.

- Realistic sunlight and atmospheric scattering.

- HDR environment lighting.

- Dynamic soft shadows.

- Contact shadows.

- Distance fog.

- Detailed rocks, trees, shrubs and grass.

- Triplanar terrain texture blending.

- Natural terrain erosion patterns.

- Snow accumulation effects.

- Water reflections.

- Dust and snow particles.

- Tyre tracks.

- Cinematic day/night transitions.

- Tone mapping and color grading.

- Functional headlights that illuminate the environment.

Obtain legally usable high-quality assets from sources such as Poly Haven, ambientCG and other appropriately licensed repositories. Record all asset licenses.

Use Blender to create, modify, optimize and export models whenever necessary.

## 5. Main vehicle

Create one extremely detailed classic Land Rover Defender 90-inspired off-road SUV.

Use an original unbranded design if a suitable licensed model is unavailable.

Vehicle specifications should approximately resemble a real short-wheelbase 4×4:

- Mass: 1,850–2,100 kg.

- Wheelbase: approximately 2.36 m.

- Turbocharged diesel engine.

- Approximately 120–150 horsepower.

- Approximately 300–400 Nm peak torque.

- Five-speed manual transmission.

- Optional automatic transmission mode.

- Selectable four-wheel drive.

- High and low range transfer case.

- Lockable differentials.

- Long-travel suspension.

- Large off-road tyres.

- Realistic center of gravity.

Model the following components separately:

- Chassis.

- Vehicle body.

- Four wheels.

- Tyres.

- Steering wheel.

- Front and rear axles.

- Suspension springs and dampers.

- Steering linkages.

- Driveshafts.

- Differential housings.

- Interior.

- Gear lever.

- Dashboard instruments.

- Headlights.

- Brake lights.

- Reverse lights.

- Mirrors.

The vehicle must look detailed from every camera angle, including underneath.

## 6. Realistic vehicle physics — highest priority

Do not implement arcade-style movement by directly translating or rotating the vehicle mesh.

Implement a physically simulated rigid-body chassis with forces applied through wheel-ground interactions.

Include:

- Individual wheel contact detection.

- Suspension compression and rebound.

- Spring stiffness.

- Damping.

- Bump stops.

- Appropriate unsprung mass approximations.

- Suspension travel limits.

- Solid axle articulation or an accurate approximation.

- Anti-roll behaviour.

- Weight transfer.

- Body pitch and roll.

- Realistic steering geometry.

- Ackermann steering.

- Steering self-centering.

- Speed-sensitive steering.

- Tyre slip ratio.

- Lateral slip angle.

- Combined longitudinal and lateral tyre forces.

- Surface-dependent friction.

- Rolling resistance.

- Wheelspin.

- Wheel lockup.

- Engine braking.

- Clutch behaviour.

- Engine stalling.

- Gear ratios.

- Final drive ratio.

- Engine torque curve.

- Engine inertia.

- Differential torque distribution.

- Low-range gearing.

- Hill climbing.

- Gravity-induced rollback.

- Vehicle rollover.

- Chassis-ground collision.

- Ground clearance limitations.

Use a fixed physics timestep with substepping as needed.

The suspension must respond naturally to individual obstacles. When one wheel climbs a rock, the chassis and other wheels must react physically.

Wheel meshes must follow actual simulated suspension positions.

The steering wheel must visibly rotate in synchronization with steering input and front-wheel steering angles.

Do not fake suspension using arbitrary animation.

## 7. Camera system

Implement all of the following camera modes:

1. Third-person chase camera.

2. First-person driver cockpit camera.

3. Passenger-seat camera.

4. Bonnet camera.

5. Front bumper camera.

6. Rear bumper camera.

7. Front wheel camera.

8. Rear wheel camera.

9. Front-facing camera looking back at the vehicle.

10. Freely rotating orbit camera.

11. Drone camera.

12. Top-down camera.

13. Cinematic tracking camera.

14. Fixed roadside camera.

15. Free-fly camera.

Camera requirements:

- Smooth transitions.

- Adjustable field of view.

- Mouse-controlled look.

- Camera collision avoidance.

- Adjustable chase distance.

- Optional realistic camera shake.

- Cockpit head movement.

- Ability to inspect suspension articulation while driving.

- Camera position must remain stable at low speeds.

## 8. Open-world terrain

Build a seamless, explorable, procedurally generated open world.

Use deterministic seeded terrain generation, chunk streaming, multiple levels of detail and efficient background generation.

The world should initially contain a large Himalayan-inspired region with:

- Green foothills.

- Pine forests.

- Mountain valleys.

- Rocky slopes.

- Narrow mountain roads.

- Water crossings.

- High-altitude snow.

- Snow-covered mountain peaks.

- Steep technical hill climbs.

- Dangerous cliffside trails.

- Large open areas for unrestricted driving.

Also implement a desert region with:

- Sand dunes.

- Rocky canyons.

- Dry riverbeds.

- Desert plateaus.

- Steep sandy inclines.

- Scattered desert vegetation.

Biomes should transition naturally rather than through abrupt visual boundaries.

Generate terrain using coherent noise, domain warping, erosion approximations and deliberately designed landscape features.

Do not generate a landscape consisting only of random smooth hills.

Physics terrain and visible terrain must remain synchronized.

Terrain chunks must load and unload without visible gaps, major stutters or vehicle collisions with unloaded terrain.

Use floating-origin techniques if necessary.

## 9. Terrain interaction

Different surfaces must produce genuinely different driving behaviour:

- Asphalt: high grip and low rolling resistance.

- Gravel: reduced grip and loose-surface behaviour.

- Grass: moderate grip.

- Mud: increased resistance and reduced traction.

- Snow: increased resistance and reduced traction.

- Ice: extremely low grip.

- Sand: increased rolling resistance and wheelspin.

- Rock: strong traction where contact is maintained.

Implement visible tyre tracks and approximate surface deformation where practical.

Do not claim true deformable terrain unless the physical collision surface actually changes.

## 10. Cockpit

The cockpit must be fully modelled and functional.

Implement:

- Rotating steering wheel.

- Working speedometer.

- Working tachometer.

- Fuel gauge.

- Gear indicator.

- 4WD indicator.

- Differential lock indicator.

- High/low range indicator.

- Dashboard illumination.

- Animated gear lever.

- Functional mirrors if performance permits.

- Interior camera head movement.

- Windshield rain and snow effects if practical.

The first-person experience should be immersive enough to drive without the external HUD.

## 11. Audio

Implement dynamic vehicle audio driven by actual simulation data.

Include:

- Diesel engine idle.

- RPM-dependent engine sounds.

- Engine load-dependent audio.

- Turbo sound.

- Gear shifts.

- Tyre sounds for different surfaces.

- Suspension impact sounds.

- Gravel sounds.

- Water splashes.

- Wind.

- Rain.

- Environmental ambience.

Use properly licensed audio assets or original synthesized audio.

Avoid a single engine sound loop that only changes pitch without responding to load.

## 12. Controls

Keyboard:

- W: accelerator.

- S: brake/reverse.

- A/D: steering.

- Space: handbrake.

- Left Shift: clutch.

- Q/E: shift down/up.

- C: cycle camera.

- V: free camera.

- T: switch drivetrain mode.

- G: switch high/low range.

- F: differential lock.

- L: headlights.

- H: horn.

- R: recover vehicle.

- M: map.

- Escape: pause/settings.

Also support:

- Mouse camera controls.

- Gamepad input.

- Analog accelerator and brake.

- Configurable steering sensitivity.

- Configurable key bindings.

- Steering wheel controller support where browser APIs permit.

## 13. Interface

Create a premium, minimal, cinematic interface.

The game should occupy the entire browser viewport.

Include:

- Speedometer.

- Tachometer.

- Current gear.

- Drivetrain status.

- Differential status.

- Altitude.

- Compass.

- Minimap.

- Inclination and roll indicators.

- Optional suspension telemetry.

- Graphics settings.

- Camera settings.

- Controls settings.

- Fullscreen mode.

- Hide-HUD mode.

- Photo mode.

Avoid intrusive menus, excessive text, dashboard-style cards and unnecessary website elements.

## 14. Performance

Implement:

- Frustum culling.

- Instanced vegetation.

- Terrain LOD.

- Mesh LOD.

- Texture compression.

- Efficient shadow rendering.

- Chunk pooling.

- Background terrain generation.

- Limited physics simulation radius.

- Adjustable render distance.

- Adjustable shadow resolution.

- Adjustable vegetation density.

- Dynamic resolution scaling where appropriate.

- Memory management.

- Performance monitoring.

Provide Low, Medium, High and Ultra graphics presets.

Benchmark actual FPS, frame times, memory consumption and terrain streaming performance.

## 15. Development process

Work autonomously in phases.

Phase 1: Build and validate the vehicle physics test environment.

Phase 2: Implement the detailed vehicle model, suspension animation and cockpit.

Phase 3: Implement all camera perspectives.

Phase 4: Build the Himalayan open world.

Phase 5: Implement snow, desert and surface-specific physics.

Phase 6: Improve lighting, materials, vegetation and graphical quality.

Phase 7: Implement audio, interface and controls.

Phase 8: Optimize and perform extensive testing.

Phase 9: Polish and deploy a production-ready browser build.

Do not stop after the first playable prototype.

Maintain a development progress file containing completed features, outstanding work, known bugs and next steps.

Save progress regularly using Git.

## 16. Mandatory testing

Test the following scenarios:

- Flat-ground acceleration and braking.

- Maximum steering lock.

- Driving over individual rocks.

- Cross-axle articulation.

- Steep uphill starts.

- Downhill engine braking.

- Low-range rock crawling.

- Driving on ice.

- Driving through snow.

- Differential lock engagement.

- Wheelspin on loose terrain.

- Vehicle rollover.

- Vehicle recovery.

- Camera switching while moving.

- Cockpit steering synchronization.

- Long-distance terrain streaming.

- Performance after extended gameplay.

Capture actual in-game screenshots at different stages.

Compare the screenshots against the supplied graphical references and improve the environment, vehicle, lighting and materials wherever they fall short.

Do not report untested features as completed.

## 17. Final deliverables

Provide:

- Complete working source code.

- All required legally usable assets.

- A functioning local development server.

- A production build.

- Setup and launch instructions.

- Physics configuration documentation.

- Asset license documentation.

- Performance benchmark results.

- Actual gameplay screenshots.

- A deployment-ready configuration.

Deploy to Vercel when authorized.

Do not purchase assets, expose secrets, publish private repositories, or perform paid actions without my approval.

Make reasonable technical and artistic decisions independently. Ask me only when a decision is genuinely blocking progress.

Start implementing the game immediately. Prioritize physically convincing vehicle behaviour and high-quality visuals equally. Continue iterating until the result resembles a polished off-road driving simulator rather than a basic browser tech demo.

## Web v2.0 implementation notes

The original fixed-step vehicle owns the world transforms. Blender removes the baked wheels and normalizes the body around measured axle centres. Each wheel mesh follows the corresponding Cannon hub. The fleet is embedded for offline play. Verify axle clearance at full travel before release.

### Timberline Pass

The playable slice follows the existing Ibex fork from 300 to 560 m on the longitudinal map axis. Spawn at 354 m. The rocky inside line starts near 377 m, with a gentler outside option. The valley side opens near 486 m. Trail shaping, erosion cuts and crossfall feed the shared height function. src/sites.ts supplies both render placement and static obstacle registration. Grass and scree are decorative. Mesh silhouettes differ from the simplified convex rock hulls.

### External reference audit

Repository metadata, available manifests, source samples and published demo links were checked. Landing pages were fetched where available. Interactive demos were not exhaustively tested. A dash means no dependency or demo was identified in the inspected fields. No external runtime library was added. Three r180 provides GLTFLoader and HDRLoader. The existing tile worker, soil grid and Cannon ES suspension are retained. The terrain generators informed the layered relief and local influence approach. No generator code was copied. The vegetation samples informed grouped instancing. Vehicle examples were reference only. Meshopt and KTX2 decoding need a separate offline size and startup comparison. A missing repository licence is not permission to reuse code.

| Reference | Licence metadata | Three range | Inspection | Demo |
| --- | --- | --- | --- | --- |
| [seancope357/apex-drive](https://github.com/seancope357/apex-drive) | Unconfirmed | ^0.175.0 | sample | — |
| [BinomialLLC/basis_universal](https://github.com/BinomialLLC/basis_universal) | Apache-2.0 | — | sample | link |
| [mintdotgg/free-3d-models](https://github.com/mintdotgg/free-3d-models) | CC0-1.0 | — | index | landing page |
| [KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) | Unconfirmed | — | index | landing page |
| [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | MIT | — | sample | landing page |
| [mesqme/infinite-terrain](https://github.com/mesqme/infinite-terrain) | MIT | — | sample | — |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT | — | sample | landing page |
| [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Zlib | >= 0.168.0 < 0.188.0 | sample | link |
| [icurtis1/raycast-vehicle](https://github.com/icurtis1/raycast-vehicle) | MIT | ^0.185.1 | sample | — |
| [Jaagrav/raycast-vehicle-engine](https://github.com/Jaagrav/raycast-vehicle-engine) | Unconfirmed | ^0.124.0 | sample | landing page |
| [iruizsalinas/tevy](https://github.com/iruizsalinas/tevy) | MIT | — | sample | landing page |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | — | sample | landing page |
| [IceCreamYou/THREE.Terrain](https://github.com/IceCreamYou/THREE.Terrain) | MIT | >=0.160.0 | sample | landing page |
| [HackettYam/threejs-terrain-generator](https://github.com/HackettYam/threejs-terrain-generator) | Unconfirmed | >=0.150.0 | sample | — |
| [yomotsu/vegetation](https://github.com/yomotsu/vegetation) | MIT | >=0.170.0 | sample | — |
| [maxliebscher/WeedsJS](https://github.com/maxliebscher/WeedsJS) | MIT | >=0.185.1 <0.188.0 | sample | landing page |

### Web preview lighting and contact

The game keeps the 120 Hz drivetrain and Cannon collision path. The shared height function warps mountain ridges and cuts branching gullies. All terrain tiles and tyre samples use the same elevation. A six-metre spatial index restricts cosmetic contact work to nearby instance groups. Wheel hits release small stones down the sampled grade and compress grass. Vegetation vertex shaders test a car-oriented envelope and apply a flexible response. Tree trunks and large rock colliders stay fixed.

High uses a linear half-float target with scene depth. A fullscreen pass estimates ambient occlusion from twelve neighbouring depths, integrates six mist samples and gathers HDR highlights before ACES and sRGB conversion. Low can skip the offscreen pass. Ultra and Cinematic use the Three.js CSM addon and restore custom material hooks on preset changes. The reflection plane is clipped by the ford bed, with depth sampled from the shared elevation, wind normals, sixteen transient wave fronts and view-dependent Fresnel. Caustics are analytic. They do not simulate full underwater light transport.

Validation uses Chrome with ANGLE D3D11 at 1920 × 1080. For the paired drive, open the offline build with #desert, wait 1.5 seconds after the HUD loads, hold W for 600 animation frames and measure frame intervals. Test each toggle with the pause dialog reopened between changes. Enter the ford, toggle waves and reflections and cycle all four times of day. Check both the console and output frames. The short run is browser-frame timing, not a GPU timer or a sustained worst-case guarantee.

## Alpine rendering in v1.1.0

Pine Basin Vista at station 1020 is the initial web start. Timberline remains available with Canyon via Travel. Main and fork road geometry, tyre contact and the simulation timestep remain unchanged. New solid trees and rock pockets use the existing obstacle index. Distant mountain meshes meet at the four corners outside the playable rectangle. The shader compresses their depth behind local terrain. These peaks are scenery only.

The stream worker samples world gradients and signed verge distance. Shared gradients feed slope blending at every LOD and the near mesh adds rut gradients. Repeating texture array layers isolate mipmaps for soil, foliage, mud and granite. Near-ground triplanar projections use one coverage vector across colour, normal and ARM. GPU grass instances fade from 48 to 79 metres. The ford fades planar reflections between 26 and 55 metres, retaining a sky approximation at distance.

## Alpine v1.1.1

Cliff buttresses use an extra weathered rock step on the outer apron. Foliage uses two generated branch textures with the existing three-dimensional conifers. Near grass uses three triangles per blade, switching to one beyond 43 metres and returning inside 36 metres. The plant roots and tips stay fixed between levels. Grass and branch generation are independent of the legacy obstacle seed. High defaults to native resolution.

## Alpine v1.1.2

Forest crowns use crossed, folded meshes with 10 vertical sections near the camera and two farther away. The switch uses a 145 to 168 metre hysteresis band. Each stand fades by individual tree distance before its 815 metre batch limit. A 1024 by 4096 single-channel canopy field records cumulative shade in world space at two metres per texel, shared by near and distant ground. Rock joints and terrace erosion affect only the outlying mountain apron. The road and surface physics are unchanged. New trees register in the existing obstacle index.

### Titan running gear

The original shared strut mounts fell inside the wider Titan tyres and outside its body. The Titan now has braced towers on two frame rails, four locating links per axle, a transfer case, prop shafts and seated coilovers. The axle endpoints are the actual transformed wheel hubs. Each bottom seat lies 0.905 m from the centreline, interpolated on the line between hubs. Its upper mount is fixed to the tower at 0.74 m. The differential rotates with the axle without stretching. This is a visual linkage driven by existing wheel motion. It adds no separate physics constraints.

### Live mirrors in v1.1.2

Press 2 for Driver and look to either side. The centre camera clears the tail, while door cameras follow the track width. The three views share a staggered render budget, use half-float targets with an sRGB fallback and lift shadows after dusk. River reflections reuse the main view.

### v1.1.3 cross-biome rendering

The post pass reconstructs world samples from resolved depth. Twenty jittered samples test the sun shadow map (middle cascade in CSM mode) and integrate both lamp cones up to 40 metres. Scattering follows visible depth. Light shafts require enabled shadows. The cones stop at camera depth but do not cast additional lamp shadows. Motion blur projects 24 ms of vehicle velocity, rejects depth jumps and protects a 3.55 m region around the chassis. It approximates translation only.

A single 1024 by 576 reflection target serves the nearest water or ice site. Liquid depths use existing terrain heights. The ice mesh follows the road and reflects about its average slope, so reflections on curved stretches are approximate. Ice attenuates the reflection at tyre contacts. Snow uses anisotropic multiscale grain from the existing normal texture. No changes to collision, surface classes or tyre forces.

### v1.1.4 water, vehicles and route

Two alternating WebGL2 RG16F targets store height in metres and vertical velocity. A fixed 60 Hz damped wave equation uses a five-point Laplacian, local restoring force and shoreline damping. Grid spacing is 10 cm for pools and about 17 cm for the ford. Inputs use the greater of chassis speed and tyre peripheral speed, scaled by immersion. A travelling pressure dip and paired oblique forcing terms approximate a Kelvin wake at a 19.47 degree half angle. This is a shallow surface approximation, without fluid forces on the car. Simulation sleeps after four seconds of inactivity. Unsupported floating-point rendering uses analytic packets.

Vertex displacement and central-difference normals share the field. A separate 640 × 360 render without the water provides the actual bed for screen-space Snell refraction, with Schlick reflectance and sunlight highlights. The normal routes keep the camera above water. Off-screen samples fade to bed colour. Ice rejects liquid impulses. A fixed pool of 2,304 ballistic droplets handles splash and spray.

The procedural helmeted driver uses staggered regrips, a half-second left-hand reach and articulated sleeves. The driver camera omits head and torso to prevent clipping. The close exterior cabin is only shown on Trail Classic. Underbody additions are visual and use existing axle endpoints. The ground contact projection normalizes the horizontal axis for tipped vehicles.

Silk Pass uses eight tangent circular fillets of radius 12 m and alternating traverses. Road mask, map and recovery use the same branch. Terrain samples feed both streamed collision and rendering. A low-range regression follows the bends with obstacles loaded.

### v1.1.5 map tracks, animation and cockpit

The previous static track colour was baked at terrain vertices and a second local shader assumed one road width. A float texture now stores centre, reciprocal tangent length, arc length and slope at metre intervals for five routes. The shader interpolates centre lines with cubic Hermite tangents, estimates cross-track distance and merges overlapping masks by maximum coverage. The tyre contact, height, live deformation and save paths are unchanged.

The steering rig uses timed, staggered regrips and a two-link elbow solve. Hands share the new wheel radius. The selector and glove ease toward the active gear. The wrist tracks the glove orientation. Helmet yaw follows steering. The inspection composition uses a centred camera within the existing cockpit mode. Shared trim uses the vehicle environment panorama. Instrument textures redraw only when the displayed state changes.

Spray uses projected ballistic velocity to stretch droplets and size-dependent drag. The shoreline masks are prepared during setup. Water reflection and refraction passes are staggered during crossings and the 60 Hz ripple simulation retains its original timestep.

#### v1.1.5 measurements

Chrome on RTX 5060 Ti, High preset, native 1920 × 1080 drawing buffer, dynamic resolution disabled. An instrumented copy of the offline build supplied steering and throttle to the normal physics step. Driver view, Trail Classic, target 8 m/s. Short runs after a three-second warmup. One frame over 16.67 ms across 727 frames in the three 14 m crossing windows.

| Route | Metres | Average FPS | p99 ms | Frames over 16.67 ms |
| --- | ---: | ---: | ---: | ---: |
| Amber Dunes | 106 | 119.6 | 12.4 | 2 |
| Dry Wash | 46 | 120.1 | 12.0 | 0 |
| Glacial Ford | 46 | 120.0 | 12.1 | 0 |
| Pine Basin | 106 | 119.1 | 13.0 | 8 |
| Snowline | 106 | 120.0 | 13.5 | 1 |

These isolated results describe short scripted runs. With another demanding game running, High averaged 43–97 FPS. A lighter native run with shadows, occlusion, mist, motion blur and bloom off measured 50 and 47 FPS in the first two desert drives. The competing workload ended during that run, so the remaining lighter tests are unsuitable for comparison.

## v1.1.6 garage and renderer

The playable roster in fleet.ts excludes Ruby and Titan. Their old dynamics remain available to regression tests. Wheel arches use axle centres, tyre radii and estimated static compression. Rounded body sections, glazing, trim and lamps are merged by material. The spare is body-mounted. Tempest uses a taller collision box. The cockpit remains shared and exterior glazing is opaque.

The near pine instances cast filtered sun shadows within 146 m. Snow coverage uses terrain slope and a separate upward-facing mask on high rocks. Existing environment lighting feeds the clear-coat and metal materials. Fog uses 4 to 20 depth-dependent ray samples. Water spray uses GPU ballistic motion and drag from wheel launch data. The simulation still runs at 120 Hz.

Instrumented Chrome runs at native 1920 by 1080 with scripted road following targeted 8 m/s. Average FPS and p95 frame times in ms were 119.6 / 9.5 in desert, 120.1 / 10.4 in wash, 119.9 / 10.5 in forest. After the final truck collider and trim edits, Tempest repeated the 46 m ford at 119.0 / 10.7 and 106 m snow route at 120.0 / 10.2. Occasional frames exceeded 16.67 ms. Short runs do not establish sustained minimums.

## v1.1.7 cabin and solar timing

Blender produces Briar, Atlas and Tempest in metres. GLB panels are grouped by material at load. Paint receives the existing wet and dirt shader. Named Head and Stop materials track the lighting and braking systems. Body and wheels remain separate. The truck has no bonnet in driver view. The three external shells still have dark opaque glass.

The cockpit reuses seat positions, wheel pivot, gauges, controls, mirrors and hand animation. Each selection changes steering geometry, fascia, trim and instruments. Centre displays and the Atlas analogue clock follow simulation data. The solar clock advances one hour per 50 seconds of unpaused simulation, with sunrise at 06:00 and sunset at 18:00. Twilight and automatic headlights remain gradual.

## v1.1.8 truck surfacing

The existing Canyon procedural body and Tempest Blender export pass through a shared, one-time Catmull-Rom profile deformation in src/sculpt.ts. Indexed panels are adaptively subdivided on long edges before shaping. Material boundaries follow the same profile. Normals are rebuilt on the resulting geometry. This is an adaptive triangle split, not Catmull-Clark subdivision. Source chassis dimensions and steering limits are unchanged.

Three.js filters the existing HDR panorama for physical clearcoat and transmissive glass. Exterior seats and dashboard are simplified for distant viewing. Head and brake emitters retain their original controls. A separate running strip and lens layer are fitted over the front housings. Terrain contact shading follows the projected track and wheelbase.

The tread and alloy meshes rotate with the Cannon wheel. The caliper cancels local wheel spin while retaining steering. Prop shafts now use the unit cylinder's Y axis for both length and orientation. Endpoint tests cover front and rear articulation.

## Roadmap audit and publishing

At 079e23c the web project includes five vehicle configurations, 120 Hz Cannon physics, two-link driver IK, an offline Vite build, streaming terrain workers, instanced forests, shadow and water passes. It lacks mission progression and save storage. The only authorized remote is trishampaltp-wq/terrain-beyond-the-road. For the owner-authorized public repository append --public to the finish command. The default remains private. Both paths verify visibility before and after pushing. Never stage credentials or local builds.

## v1.4.0 browser beta

Use the main menu or append #drive for immediate play. The player can continue at the nearest trail point, open contracts, choose free roam, or confirm a career reset. Press Escape to pause and I to see frame timing. W/S/A/D and Space have optional arrow and left Shift alternatives. Local save keys are scoped to browser storage. File URLs may not share saves across file paths. Browser storage removal can erase progress.

The loader reflects initialization stages and waits for shader compilation. Context restoration reloads the page using the saved trail position. The HDR pass uses selectable multisampling when available. The scenery slider changes culling of instanced clusters. Grass density excludes collision obstacles. Texture filtering adjusts anisotropy. Haze, adaptive scaling, water refraction refresh, shadows, AO and reflections are individually adjustable. GPU queries sample the main render pass every 20 frames when available. The frame percentile uses active simulation intervals capped at 120 ms.

Build with Node 24 and hydrated Git LFS assets. The static hosting configuration publishes dist. Serve with HTTPS, compression, and revalidation for index.html. Keep the previous deployment accessible and verify clean load, saved career migration, a wet crossing, pause, and recovery on staging before switching traffic. No production host was changed as part of this release.
