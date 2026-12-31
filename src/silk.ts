// Metres in the map's (x, -z) plane. Use true travelled distance to
// grade the pass, since one metre north can cover 50 m of traverse.
const first = 260,
  pitch = 36,
  turns = 21,
  r = 13,
  centre = 357,
  half = 273;
const k = (half - r) / (pitch / 2 - r),
  h = Math.hypot(1, k);
const clamp = (u: number) => Math.min(1, Math.max(0, u));
export function silkPath(trunk: (z: number) => number) {
  function profile(s: number) {
    if (s <= 180 || s >= 1060) return trunk(-s);
    const n = Math.max(0, Math.min(turns - 1, Math.round((s - first) / pitch)));
    const u = Math.abs(s - first - n * pitch);
    if (u > (r * k) / h && (s < first || s > 980)) {
      const edge = first - (r * k) / h;
      const t = clamp((Math.min(s, 1240 - s) - 180) / (edge - 180));
      const entry = trunk(-s);
      return (
        entry + (centre + k * (pitch / 2 - (r * k) / h) - entry) * t ** 5.6
      );
    }
    const cut =
      u < (r * k) / h ? r - Math.sqrt(r * r - u * u) : k * u - r * (h - 1);
    return centre + (n % 2 ? -1 : 1) * ((pitch * k) / 2 - r * (h - 1) - cut);
  }
  // Monotone Hermite interpolation shared with the permanent wheel paths.
  function derivative(s: number) {
    const a = profile(s) - profile(s - 1),
      b = profile(s + 1) - profile(s);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }
  function xAt(s: number) {
    if (s <= 180 || s >= 1060) return trunk(-s);
    const i = Math.floor(s),
      u = s - i,
      a = profile(i),
      b = profile(i + 1);
    return (
      a +
      (b - a) * u * u * (3 - 2 * u) +
      u * (1 - u) * ((1 - u) * derivative(i) - u * derivative(i + 1))
    );
  }
  // Rasterize the nearest centreline segment once on the shared collision grid.
  const stride = 736,
    count = stride * 881;
  const distance = new Float32Array(count).fill(1e6),
    chain = new Float32Array(count);
  const points = [{ x: xAt(180), s: 180, m: 0 }];
  let summit = 0;
  for (let i = 1; i <= 44000; i++) {
    const s = 180 + i / 50,
      x = xAt(s),
      a = points[points.length - 1];
    const dx = x - a.x,
      ds = s - a.s,
      len = Math.hypot(dx, ds);
    if (len < 0.78 && i % 22000) continue;
    points.push({ x, s, m: a.m + len });
    if (i === 22000) summit = a.m + len;
    const inv = 1 / (len * len);
    for (
      let j = Math.max(180, Math.floor(a.s) - 14);
      j <= Math.min(1060, Math.ceil(s) + 14);
      j++
    )
      for (let l = Math.floor(x) - 15; l <= Math.ceil(x) + 15; l++) {
        const key = (j - 180) * stride + l + 40;
        const t = clamp(((l - a.x) * dx + (j - a.s) * ds) * inv);
        const d = (l - a.x - t * dx) ** 2 + (j - a.s - t * ds) ** 2;
        if (d < distance[key]) {
          distance[key] = d;
          chain[key] = a.m + len * t;
        }
      }
  }
  const length = points[points.length - 1].m;
  const lookup = (x: number, s: number) =>
    x < -39 || x > 690 || s < 180 || s > 1060
      ? -1
      : (Math.round(s) - 180) * stride + Math.round(x) + 40;
  function sample(m: number) {
    let l = 0,
      h = points.length - 1;
    while (h - l > 1) {
      const i = (l + h) >> 1;
      if (points[i].m <= m) l = i;
      else h = i;
    }
    const a = points[l],
      b = points[h],
      t = clamp((m - a.m) / (b.m - a.m));
    return { x: a.x + t * (b.x - a.x), s: a.s + t * (b.s - a.s) };
  }
  // Interpolate each slope between the actual road crossings in its column.
  // Extend the last complete column around each outside bend.
  const crossGrade = new Float32Array(count);
  for (let x = 105; x <= 608; x++) {
    let start = 0,
      low = 0;
    for (let j = 1; j <= 880; j++) {
      const key = j * stride + x + 40;
      if (j < 880 && distance[key] > 0.52) continue;
      const m = j === 880 ? length : chain[key];
      const high =
        m <= summit
          ? clamp((m - 80) / (summit - 80))
          : clamp((length - m - 80) / (length - summit - 80));
      for (let i = start; i <= j; i++)
        crossGrade[i * stride + x + 40] =
          low + ((high - low) * (i - start)) / (j - start);
      start = j;
      low = high;
    }
  }
  function grade(x: number, s: number) {
    const i = Math.min(608, Math.max(105, x)),
      q = Math.floor(i),
      j = Math.floor(s);
    const k = (j - 180) * stride + q + 40;
    return (
      (1 - s + j) *
        (crossGrade[k] * (1 - i + q) + crossGrade[k + 1] * (i - q)) +
      (s - j) *
        (crossGrade[k + stride] * (1 - i + q) +
          crossGrade[k + stride + 1] * (i - q))
    );
  }
  return {
    grade,
    derivative,
    xAt,
    length,
    summit,
    sample,
    chain,
    lookup,
    distance,
  };
}
