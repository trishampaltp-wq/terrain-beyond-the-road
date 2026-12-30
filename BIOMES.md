# Route study and implementation

## Cedar Hollow
[Vale woodland](https://vale-drive.basicdough1.chatgpt.site/forest.js) separates crown shape from clear trunk height, shades crown interiors with local density, and streams vegetation near the camera with a forward preload region. TERRAIN instead generates a deterministic stand along a 390 m corridor, sharing the existing spacing index, collision registry, canopy shade map and instanced distance tiers. Each trunk has three rotated crowns. Moisture and slope control gaps. Cooler mist and darker damp ground mark the transition. Existing routes retain their spawn indices.

## Vehicle study
[Vale's drive adapter](https://vale-drive.basicdough1.chatgpt.site/alderwick-drive.js) passes contact data to Rapier-based dynamics and returns wheel travel. Its [wheel contact code](https://vale-drive.basicdough1.chatgpt.site/wheel-contact.js) handles visual gaps. The [Nissan renderer](https://vale-drive.basicdough1.chatgpt.site/car.js) groups panels by finish and separates brakes from wheels. The [garage](https://vale-drive.basicdough1.chatgpt.site/garage-fleet.js) locates model-specific steering joints. TERRAIN keeps Cannon, individual tyre rotation and physical suspension. A useful next comparison is wheel contact on articulated axles using fixed side views.

## Rustback Ridge
[Ridgeline MTB](https://ridgeline-mtb.com/) Red Ridge uses a course-relative elevation profile, changing width, camber, roughness and strata. The original TERRAIN route follows the existing desert road from z 1720 to 1190. An asymmetric raised bench tapers into the surrounding dunes. Stepped outcrops, a lower wash and mineral bands are calculated in the same coordinates as the streamed and collision surfaces. No reference game code, maps or models are bundled.
