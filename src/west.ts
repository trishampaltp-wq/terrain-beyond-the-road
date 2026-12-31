// Northern saddle and western descent. Angles increase from Summit Road to Amber.
const blend = (u: number) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};
export const crestZ = -3560,
  turnR = 110,
  turnW = 270;
export function crestX(z: number, side = 1) {
  return (
    -turnW +
    side * turnW * Math.sqrt(Math.max(0, 1 - ((z - crestZ) / turnR) ** 2))
  );
}
export function crestAngle(x: number, z: number) {
  return Math.atan2(Math.max(0, crestZ - z) / turnR, (x + turnW) / turnW);
}
export function crestOffset(x: number, z: number) {
  const a = crestAngle(x, z);
  return Math.hypot(
    x + turnW - turnW * Math.cos(a),
    z - crestZ + turnR * Math.sin(a),
  );
}
export function west(z: number) {
  if (z < crestZ) return crestX(z, -1);
  const u = blend((z - 1300) / 740);
  return (
    -540 +
    482 * u +
    (1 - u) *
      blend((z - crestZ) / 180) *
      (37 * Math.sin(z * 0.009) +
        14 * Math.sin(z * 0.023) +
        6 * Math.sin(z * 0.042))
  );
}
export function westOffset(x: number, z: number) {
  if (z < crestZ) return crestOffset(x, z);
  const d = x - west(z);
  return Math.abs(d) / Math.hypot(1, west(z + 0.5) - west(z - 0.5));
}
export function saddleHeight(x: number, z: number, y: number) {
  const arc = z <= crestZ;
  const approach = !arc && z <= -3495 && x > -260;
  if (!arc && !approach && x > -32) return y;
  const dist = arc
    ? crestOffset(x, z)
    : approach
      ? Math.abs(x)
      : westOffset(x, z);
  if (dist > 145) return y;
  const t = Math.min(1, Math.max(0, (z - crestZ) / 5490));
  const roadbed = arc
    ? 326 + 15 * Math.sin(crestAngle(x, z)) ** 2
    : approach
      ? 326 - 0.136 * (z - crestZ)
      : 326 -
        321 * t +
        Math.sin(t * Math.PI) *
          (7 * Math.sin(0.009 * z) + 1.6 * Math.cos(0.034 * z));
  const dunes = blend((z - 1890) / 140);
  const bed =
    roadbed * (1 - dunes) +
    dunes * (5 + 0.95 * Math.sin(z * 0.075) + 1.85 * Math.sin(z * 0.029));
  const slope =
    0.026 * Math.sin(0.74 * z + 0.81 * x) +
    0.029 * Math.cos(0.56 * x - 0.06 * z);
  const side = arc ? 1 : Math.sign(west(z) - x);
  const cut = Math.max(0, dist - 5);
  const bench = bed + slope + cut * side * (0.36 + 0.13 * Math.sin(z * 0.053));
  const feather = blend((dist - 6) / (139 - 86 * blend((-z - 900) / 270) * blend((z + 2700) / 290)));
  return (
    y +
    (bench - y) *
      (1 - feather) *
      (approach ? blend((-z - 3495) / 45) : 1) *
      (1 - blend((z - 2040) / 40)) *
      (arc || approach ? 1 : blend((-x - 32) / 19))
  );
}
