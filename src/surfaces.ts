import { gorge, noise, height, nearest, road, waterY } from "./terrain.ts";
// Nominal friction, rolling resistance, slip stiffness and loss after peak adhesion.
export const compounds = {
  Gravel: { mu: 0.88, roll: 0.016, stiff: 1, fade: 0 },
  Grass: { mu: 0.54, roll: 0.042, stiff: 0.73, fade: 0.04 },
  Ford: { mu: 0.49, roll: 0.065, stiff: 0.6, fade: 0.06 },
  Rock: { mu: 1.03, roll: 0.019, stiff: 1, fade: 0.05 },
  Snow: { mu: 0.49, roll: 0.043, stiff: 0.61, fade: 0.11 },
  Powder: { mu: 0.36, roll: 0.089, stiff: 0.4, fade: 0.16 },
  Ice: { mu: 0.145, roll: 0.009, stiff: 0.26, fade: 0.24 },
  Sand: { mu: 0.62, roll: 0.066, stiff: 0.49, fade: 0.1 },
  Dune: { mu: 0.43, roll: 0.134, stiff: 0.38, fade: 0.15 },
};
export type Surface = keyof typeof compounds;
export const desert = (z: number) => Math.min(1, Math.max(0, (z - 100) / 245));
export const iceBands = [
  [2747, 2783],
  [2818, 2827],
  [3467, 3491],
];
export function iceMargin(x: number, z: number) {
  const s = -z + Math.sin(x * 1.4) * 0.84;
  let inside = -Infinity;
  for (const [a, b] of iceBands)
    inside = Math.max(inside, Math.min(s - a, b - s));
  return Math.min(
    inside,
    3.42 + 0.37 * Math.cos(z * 0.73) - Math.abs(x - road(z)),
  );
}
export function icy(x: number, z: number) {
  return iceMargin(x, z) > 0;
}
export function materialAt(x: number, z: number, y = height(x, z)): Surface {
  const { dist, id } = nearest(x, z);
  if (id === 3 && dist < 3.75 && y < 244) return "Rock";
  if (z > 245 + Math.sin(x * 0.12) * 18) {
    if (z > 585 && z < 1700 && noise(x, z, 28) > 0.37) return "Gravel";
    return dist > 3.5 ? "Dune" : "Sand";
  }
  if (Math.abs(z + 1130) < 10 && y < waterY) return "Ford";
  if (
    z < -2800 &&
    z >= -3620 &&
    y < gorge(-z).y &&
    Math.abs(x - gorge(-z).x) < gorge(-z).width + 4
  )
    return "Ford";
  if (icy(x, z)) return "Ice";
  if (
    z < -2650 + 5 * Math.sin(x * 0.3) ||
    y > (id === 4 || (x > 105 && z < 0 && z > -1240) ? 675 : 215)
  )
    return dist < 3.75 ? "Snow" : "Powder";
  return dist > 3.7 ? "Grass" : "Gravel";
}
