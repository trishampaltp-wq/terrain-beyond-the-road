import { icy, desert } from "./surfaces.ts";
import { height, nearest, noise, silkRoute } from "./terrain.ts";
export const span = 96;
export function sampleTile(tx: number, tz: number, step: number, width = span) {
  const n = width / step;
  const pos = new Float32Array((n + 3) ** 2 * 3),
    field = new Float32Array(pos.length),
    colors = new Float32Array(pos.length),
    climate = new Float32Array(pos.length);
  for (let j = -1, k = 0; j <= n + 1; j++)
    for (let i = -1; i <= n + 1; i++, k += 3) {
      const x = tx * span + Math.max(0, Math.min(n, i)) * step,
        z = tz * span - Math.max(0, Math.min(n, j)) * step;
      const y = height(x, z);
      const skirt = i < 0 || i > n || j < 0 || j > n;
      pos[k] = x;
      pos[k + 1] = y - (skirt ? step * 4 : 0);
      pos[k + 2] = z;
      const { id, dist } = nearest(x, z),
        seed = noise(x, z, 6);
      // Use a fixed world-space stencil for every mesh resolution.
      const dx = (height(x - 1, z) - height(x + 1, z)) * 0.5,
        dz = (height(x, z - 1) - height(x, z + 1)) * 0.5,
        slope = Math.hypot(dx, dz);
      field[k] = dx;
      field[k + 1] = dz;
      field[k + 2] = Math.min(12, dist) - (id ? 2.6 : 3.7);
      const mottling =
        0.79 +
        0.32 * seed +
        0.11 * Math.sin(x * 0.29 + z * 0.38) +
        0.09 * Math.cos(x * 0.062 - z * 0.071);
      const snow =
        id === 4 || (x > 105 && z < 0 && z > -1240)
          ? Math.min(
              1,
              Math.max(0, (y + 55 * (noise(x, z, 34) - 0.5) - 570) / 195),
            ) * Math.min(1, Math.max(0.09, (dist - 2.35) / 1.95))
          : (1 - desert(z)) *
            Math.max(
              Math.min(1, Math.max(0, (-z - 2550) / 105)),
              Math.max(
                0,
                Math.min(
                  1,
                  (y + 6 * Math.sin(z * 0.08) + seed * 10 - 207) / 22,
                ),
              ) *
                (1 - Math.max(0, Math.min(1, slope - 1))),
            );
      const rock = Math.max(
        0,
        Math.min(1, (slope - 0.33) * 1.9 + Math.max(0, y - 125) * 0.007),
      );
      const road = Math.min(
        1,
        Math.max(0, (id ? 3.1 : 4.2) - dist - seed * 0.25),
      );
      const sand = desert(z),
        ice = icy(x, z) ? 1 : 0;
      climate[k] = sand;
      climate[k + 1] = snow;
      // The ice channel is unused here. Store signed lateral distance so
      // tyre tracks interpolate continuously across the road centre.
      climate[k + 2] = id === 4 ? silkRoute.signedOffset(x, -z) : ice;
      const wet = Math.abs(z + 1130) < 9 && y < 55;
      for (let c = 0; c < 3; c++) {
        const grass = [0.155, 0.193, 0.059][c];
        const stone = [0.23, 0.205, 0.182][c];
        const base =
          (grass * (1 - rock) + stone * rock) * (1 - snow) +
          [0.77, 0.85, 0.91][c] * snow;
        const gravel =
          (wet ? 0.39 : 1) *
            (id ? [0.31, 0.212, 0.135] : [0.54, 0.384, 0.238])[c] +
          snow * 0.16;
        const alpine =
          (base * (1 - road) +
            (gravel * (1 - snow) + [0.47, 0.58, 0.69][c] * snow) * road) *
          (mottling * (1 - snow * 0.78) + snow * 0.78);
        const canyon = Math.min(1, Math.max(0, (slope - 0.36) * 2.4));
        const wash = Math.max(
          0,
          1 - Math.abs(z - 477 - 13 * Math.sin(x * 0.036)) / 24,
        );
        const dune =
          ([0.49, 0.354, 0.219][c] * (1 - canyon) +
            [0.29, 0.197, 0.137][c] * canyon) *
          (0.96 +
            0.04 * seed +
            0.046 * Math.sin(y * 1.3) +
            canyon * 0.095 * Math.sin(y * 5.1)) *
          (1 - road * 0.18) *
          (1 - wash * 0.26);
        colors[k + c] =
          id === 3 && dist < 3.75 && y < 244
            ? [0.29, 0.245, 0.19][c] * mottling
            : alpine * (1 - sand) + sand * dune;
      }
    }
  return { pos, colors, climate, field };
}
