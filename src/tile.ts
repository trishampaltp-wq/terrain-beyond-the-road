import { height, nearest, hash } from "./terrain.ts";
export const span = 96;
export function sampleTile(tx: number, tz: number, step: number) {
  const n = span / step;
  const pos = new Float32Array((n + 3) ** 2 * 3),
    colors = new Float32Array(pos.length);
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
        seed = hash(x, z);
      const slope =
        Math.hypot(height(x + step, z) - y, height(x, z + step) - y) / step;
      const mottling =
        0.79 +
        0.32 * seed +
        0.11 * Math.sin(x * 0.29 + z * 0.38) +
        0.09 * Math.cos(x * 0.062 - z * 0.071);
      const snow =
        Math.max(
          0,
          Math.min(1, (y + 6 * Math.sin(z * 0.08) + seed * 10 - 207) / 22),
        ) *
        (1 - Math.max(0, Math.min(1, slope - 1)));
      const rock = Math.max(
        0,
        Math.min(1, (slope - 0.33) * 1.9 + Math.max(0, y - 125) * 0.007),
      );
      const road = Math.min(
        1,
        Math.max(0, (id ? 3.1 : 4.2) - dist - seed * 0.25),
      );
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
        colors[k + c] = (base * (1 - road) + gravel * road) * mottling;
      }
    }
  return { pos, colors };
}
