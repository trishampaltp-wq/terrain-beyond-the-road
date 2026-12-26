import { nearest, road, branch, surface, hash } from "./terrain.ts";
export const sites: {
  kind: number;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  yaw: number;
}[] = [];
for (let i = 0; i < 1480; i++) {
  const z = -300 - 256 * hash(i, 27),
    side = i % 2 ? 1 : -1;
  const tangent = (branch(z + 1, 1) - branch(z - 1, 1)) / 2;
  const kind = i < 120 ? 2 : i < 510 ? (hash(i, 18) > 0.53 ? 1 : 0) : 3;
  const w =
    kind === 2
      ? 1.1 + hash(i, 23) ** 2 * 5.6
      : kind === 3
        ? 0.38 + hash(i, 24) * 1.06
        : 3 + hash(i, 28) * 4;
  const h =
    kind === 2
      ? w * (0.64 + 0.54 * hash(i, 29))
      : kind === 3
        ? w * 0.68
        : w * (2.2 + hash(i, 31));
  const edge =
    kind === 2
      ? 3.3 + w * 0.5 + hash(i, 38) * 5
      : kind === 3
        ? 2.75 + hash(i, 39) ** 2 * 6
        : 5.2 + hash(i, 36) ** 2 * 25;
  if (side > 0 && z < -486 && kind !== 3) continue;
  const x = branch(z, 1) + side * edge * Math.hypot(1, tangent);
  const y = surface(x, z) + h * (kind === 2 ? 0.12 : kind === 3 ? 0.11 : 0.412);
  sites.push({ kind, x, y, z, w, h, yaw: hash(i, 9) * 6.28 });
}
// A low ledge on the inside line leaves a gentler outer line.
for (let i = 0; i < 4; i++) {
  const z = -377 - i * 0.79,
    x = branch(z, 1) - 1.68;
  sites.push({
    kind: 2,
    x,
    z,
    y: surface(x, z) - 0.085,
    w: 1.16,
    h: 0.59 + 0.09 * Math.sin(i),
    yaw: 0.22 * i,
  });
}

// Spruce, fir, ferns and mossy rock pockets flank the Pine Basin crossing.
for (let i = 0; i < 410; i++) {
  const z = -875 - hash(i, 201) * 219,
    kind = i < 76 ? (i % 5 === 0 ? 0 : 1) : i < 130 ? 2 : 3;
  const w =
    kind === 3
      ? 0.45 + hash(i, 203) * 0.85
      : kind === 2
        ? 0.77 + hash(i, 204) * 2.22
        : 3 + hash(i, 205) * 3.7;
  const x =
    road(z) +
    (hash(i, 206) > 0.5 ? 1 : -1) *
      ((kind === 3 ? 4.3 : kind === 2 ? 6.9 : 11) +
        hash(i, 207) ** 2 * (kind < 2 ? 28 : 8));
  if (nearest(x, z).dist < 3.3 + w * 0.5) continue;
  const h = w * (kind === 3 ? 0.61 : kind === 2 ? 0.78 : 2.1 + hash(i, 208));
  const y =
    surface(x, z) + h * (kind === 3 ? 0.12 : kind === 2 ? 0.035 : 0.405);
  sites.push({ kind, x, y, z, w, h, yaw: hash(i, 209) * 6.28 });
}
