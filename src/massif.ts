// Four metre erosion grid. Each valley wall has its own watershed, independent
// of streaming order. Keep the valley floor, passes and outlying apron intact.
const stride = 145,
  rows = 257;
const walls = new Map<number, Float32Array>();
function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}
type Noise = (x: number, z: number, n: number) => number;
function carve(side: number, noise: Noise) {
  const bed = new Float32Array(stride * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < stride; i++) {
      const x = side * (192 + i * 4),
        z = -128 - j * 4;
      const u = x + 46 * noise(x, z, 122) + 9 * noise(z, x, 36),
        v = z + 29 * noise(z, x, 93);
      const fold = 1 - Math.abs(2 * noise(u, v, 152) - 1);
      const rib = 1 - Math.abs(2 * noise(u * 0.47, v + 0.29 * u, 69) - 1);
      const seam = Math.abs(noise(u * 0.63, v + 0.16 * u, 42) - 0.51);
      const fault = Math.abs(noise(u - 0.23 * v, v * 0.45, 89) - 0.51);
      const cut =
        53 * Math.exp(-seam * seam * 145) + 26 * Math.exp(-fault * fault * 510);
      const spur = 76 * fold ** 3 + 43 * rib ** 3 + 22 * noise(u, v, 22);
      bed[j * stride + i] = spur - cut + 11 * noise(x, z, 10) + 0.42 * i;
    }
  // Accumulate runoff downhill and erode channels by flow and slope.
  const order = Array.from(bed.keys()).sort((a, b) => bed[b] - bed[a]);
  const water = new Float32Array(bed.length).fill(1),
    change = new Float32Array(bed.length);
  for (const k of order) {
    if (
      k < stride ||
      k >= bed.length - stride ||
      k % stride === 0 ||
      k % stride === stride - 1
    )
      continue;
    let low = k;
    for (const d of [-1, 1, -stride, stride])
      if (bed[k + d] < bed[low]) low = k + d;
    if (low === k) continue;
    water[low] += water[k] * 0.91;
    const drop = bed[k] - bed[low];
    const incision = Math.min(9, 0.53 * Math.sqrt(drop * water[k]));
    const slide = Math.max(0, drop - 10) * 0.13;
    change[k] -= incision + slide;
    change[low] += slide + 0.19 * incision;
  }
  for (let k = 0; k < bed.length; k++)
    bed[k] += change[k] - 0.42 * (k % stride) - 22;
  walls.set(side, bed);
  return bed;
}
export function massif(x: number, z: number, noise: Noise) {
  const a = Math.abs(x);
  if (a <= (x < 0 ? 192 : 272) || a >= 764 || z >= -150 || z <= -1130) return 0;
  const side = Math.sign(x),
    bed = walls.get(side) ?? carve(side, noise);
  const u = (a - 192) * 0.25,
    v = (-z - 128) * 0.25;
  const i = Math.floor(u),
    j = Math.floor(v),
    k = j * stride + i,
    dx = u - i,
    dz = v - j;
  return (
    (x < 0 ? smooth((a - 192) / 56) : smooth((a - 272) / 41)) *
    smooth((764 - a) / 110) *
    smooth((-z - 150) / 158) *
    smooth((1130 + z) / 165) *
    ((bed[k] * (1 - dx) + bed[k + 1] * dx) * (1 - dz) +
      (bed[k + stride] * (1 - dx) + bed[k + stride + 1] * dx) * dz)
  );
}
