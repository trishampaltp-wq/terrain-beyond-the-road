import { hash, nearest, road, surface } from "./terrain.ts";
// Share the placement records between the scanned rocks and collision world.
export const blocks: {
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  yaw: number;
  cliff: boolean;
}[] = [];
for (let j = 0; j < 130; j++) {
  const z0 = 340 + j * 13.5,
    sign = hash(j, 26) < 0.5 ? -1 : 1;
  const exposed = (z0 > 680 && z0 < 1090) || (z0 > 1330 && z0 < 1620);
  const x0 =
    road(z0) +
    sign * (exposed ? 12 + hash(j, 72) * 17 : 17 + hash(j, 71) * 105);
  for (let i = 0; i < (exposed ? 9 : 4); i++) {
    const k = j * 13 + i,
      cliff = exposed && i < 2;
    const x = x0 + (hash(k, 39) - 0.5) * 21,
      z = z0 + (hash(k, 79) - 0.5) * 18;
    const r = cliff ? 4 + hash(k, 92) * 7 : 0.32 + hash(k, 94) ** 2 * 3.7;
    if (nearest(x, z).dist < r + 3.6) continue;
    const h =
      r * (cliff ? 1.05 + hash(k, 82) * 0.85 : 0.52 + 0.4 * hash(k, 81));
    const yaw = cliff
      ? sign * 1.56 + (hash(k, 68) - 0.5) * 1.56
      : hash(k, 56) * 6.28;
    // Sample the footprint in eight directions. Sink both render and collision
    // shapes into the downhill shoulder and reject unsupported shelves.
    const bed = surface(x, z);
    let support = bed;
    for (let t = 0; t < 8; t++) {
      const a = (t * Math.PI) / 4;
      support = Math.min(
        support,
        surface(x + 0.78 * r * Math.cos(a), z + 0.78 * r * Math.sin(a)),
      );
    }
    if (bed - support > h * 0.53) continue;
    blocks.push({ x, z, r, h, yaw, cliff, y: support - h * 0.1 });
  }
}
