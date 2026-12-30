import { hash, height, noise, road, nearest, surface } from "./terrain.ts";
import { Spacing } from "./weathering.ts";

// Seeded gaps around the floodplain interrupt both the canopy and the shrub layer.
export function cedarStand(spacing = new Spacing()) {
  const trees = [];
  for (let i = 0; i < 6200; i++) {
    const z = -573 - 390 * hash(i, 4311);
    const x = road(z) + (i % 2 ? 1 : -1) * (5.8 + hash(i, 4312) ** 1.42 * 76);
    const verge = nearest(x, z).dist;
    if (
      verge < 5.8 ||
      nearest(x, z + 2).dist < 4.7 ||
      nearest(x, z - 2).dist < 4.7
    )
      continue;
    const fade = Math.min(1, (-z - 573) / 42, (963 + z) / 64);
    const moisture = 0.65 * noise(x, z, 43) + 0.35 * noise(x, z, 13);
    if (hash(i, 4313) > fade * (0.17 + moisture) || moisture < 0.28) continue;
    const y = surface(x, z);
    const slope = Math.hypot(height(x + 1, z) - y, height(x, z + 1) - y);
    if (slope > 0.82) continue;
    const h = (8 + hash(i, 4314) * 17) * (0.81 + 0.32 * moisture);
    const w = 3.3 + hash(i, 4315) * 3.9;
    if (!spacing.accept(x, z, 2.1 + w * 0.36)) continue;
    trees.push({
      x,
      y,
      z,
      h,
      w,
      root: h * (0.09 + 0.29 * hash(i, 4316)),
      yaw: 6.28 * hash(i, 4317),
      moisture,
    });
  }
  return trees;
}
