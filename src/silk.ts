// Two adjacent watersheds, measured in world metres (x, -z). Menu stations
// stay in the original 180..1060 range, independent of the survey geometry.
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export function silkPath(trunk: (z: number) => number) {
  const turns = 33,
    stride = 1728,
    count = stride * 1241;
  const distance = new Float32Array(count).fill(1e6),
    chain = new Float32Array(count);
  const sideSign = new Int8Array(count);
  const points = [{ x: trunk(-180), s: 180, m: 0 }],
    bends: number[] = [];
  const lookup = (x: number, s: number) =>
    x < -39 || x > 1685 || s < 0 || s > 1240
      ? -1
      : Math.round(s) * stride + Math.round(x) + 40;
  function add(x: number, s: number) {
    const a = points[points.length - 1],
      dx = x - a.x,
      ds = s - a.s,
      len = Math.hypot(dx, ds);
    if (len < 0.001) return;
    points.push({ x, s, m: a.m + len });
    for (let j = Math.floor(s) - 18; j <= s + 18; j++)
      for (let i = Math.floor(x) - 18; i <= x + 18; i++) {
        const key = lookup(i, j);
        if (key < 0) continue;
        const t = clamp(((i - a.x) * dx + (j - a.s) * ds) / (len * len));
        const d = (i - a.x - t * dx) ** 2 + (j - a.s - t * ds) ** 2;
        if (d < distance[key]) {
          distance[key] = d;
          chain[key] = a.m + t * len;
          sideSign[key] = Math.sign((i - a.x) * ds - (j - a.s) * dx);
        }
      }
  }
  // Join the tangent points of each arc with a curved traverse. The lateral
  // offset vanishes with zero derivative at both ends of every traverse.
  function traverse(x: number, s: number, seed: number) {
    const a = points[points.length - 1],
      dx = x - a.x,
      ds = s - a.s;
    const n = Math.ceil(Math.hypot(dx, ds) * 1.6);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        w = Math.sin(Math.PI * t) ** 2;
      const shift =
        w *
        ((15 + 7 * Math.cos(seed)) *
          Math.sin((4 + 1.6 * Math.sin(seed)) * t + seed * 1.8) +
          8 * Math.sin(10 * t + seed * 0.75) +
          3 * Math.cos(17 * t + seed));
      add(a.x + dx * ease(t) + shift, a.s + ds * t);
    }
  }
  function corner(x: number, s: number, enter: boolean) {
    const p = points[points.length - 1];
    for (let q = 1; q <= 300; q++) {
      const t = q / 300,
        u = 1 - t;
      add(
        p.x + (x - p.x) * (enter ? t * t : 1 - u * u),
        p.s + (s - p.s) * (enter ? 1 - u * u : t * t),
      );
    }
  }
  const offsets = [
    169, 249, 353, 421, 521, 606, 719, 789, 863, 970, 1047, 1123, 1230, 1302,
    1404, 1490,
  ];
  for (let i = 0; i < 33; i++) {
    const out = i < 16,
      j = out ? i : 32 - i,
      side = (i % 2 ? -1 : 1) * (out ? 1 : -1);
    // Long, tight and off-centre tips follow different shoulders of the ridge.
    const r = [
      22, 17, 26, 18, 21, 15, 23, 17, 21, 19, 27, 16, 23, 17, 21, 18, 16, 19,
      24, 16, 20, 26, 17, 21, 15, 25, 18, 22, 17, 24, 19, 16, 22,
    ][i];
    const reach = 0.91 + 0.23 * Math.sin(2.39 * i + 0.5);
    const apex = 0.21 * Math.sin(1.84 * i + 0.36);
    const shoulder = 12 * Math.cos(i * 1.28);

    if (i === 16) {
      traverse(1510, 520, i);
      corner(1610, 620 - r, true);
      for (let q = 0; q <= 100; q++) {
        const a = (q * Math.PI) / 100;
        add(1610 + r * Math.sin(a), 620 - r * Math.cos(a));
        if (q === 50) bends.push(points[points.length - 1].m);
      }
      continue;
    }
    const x = offsets[j] + (out ? 0 : 17 * Math.cos(i * 0.77));
    const s =
      (out ? 310 : 930) +
      side * (205 + 49 * Math.sin(i * 1.43) + 24 * Math.cos(i * 0.49));
    const direction = out ? 1 : -1;
    if (i === 17) corner(1524, 752, false);
    traverse(x - direction * r, s - shoulder, i);
    for (let q = 0; q <= 100; q++) {
      const a = (q * Math.PI) / 100;
      const u = q / 100;
      // Zero transverse velocity at both joins, with independently tilted
      // entries and exits. Keep the nose of the bend clear of the next road.
      add(
        x - direction * r * (Math.cos(a) - apex * Math.sin(a) ** 2),
        s + shoulder * (2 * ease(u) - 1) + side * r * reach * Math.sin(a),
      );
      if (q === 50) bends.push(points[points.length - 1].m);
    }
  }
  traverse(trunk(-1060), 1060, 33);
  const length = points[points.length - 1].m,
    summit = bends[16];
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
  // Fit the hillside to surveyed road elevations on a 4 m grid, using
  // inverse-distance weighting of residuals from the regional gradient.
  const width = 445,
    rows = 329,
    delta = new Float32Array(width * rows),
    weights = new Float32Array(delta.length);
  const elevation = (m: number) =>
    m <= summit
      ? 1000 * clamp((m - 72) / (summit - 72))
      : 39 + 961 * clamp((length - m - 72) / (length - summit - 72));
  for (let m = 0; m < length; m += 4) {
    const p = sample(m),
      u = p.x / 4,
      v = p.s / 4,
      offset = elevation(m) - 0.62 * p.x;
    for (
      let j = Math.max(0, Math.floor(v) - 28);
      j <= Math.min(rows - 1, v + 28);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(u) - 28);
        i <= Math.min(width - 1, u + 28);
        i++
      ) {
        const d = (i - u) ** 2 + (j - v) ** 2;
        if (d > 784) continue;
        const k = j * width + i,
          w = ((1 - d / 784) / (1 + d)) ** 2;
        delta[k] += offset * w;
        weights[k] += w;
      }
    }
  }
  for (let k = 0; k < delta.length; k++) delta[k] /= weights[k] + 0.00003;
  function fit(x: number, s: number) {
    if (x < 0 || s < 0 || x >= 1776 || s >= 1312) return 0;
    const i = Math.floor(x / 4),
      j = Math.floor(s / 4),
      u = x / 4 - i,
      v = s / 4 - j,
      k = j * width + i;
    return (
      (1 - v) * ((1 - u) * delta[k] + u * delta[k + 1]) +
      v * ((1 - u) * delta[k + width] + u * delta[k + width + 1])
    );
  }
  const station = (s: number) =>
    s <= 620
      ? summit * clamp((s - 180) / 440)
      : summit + (length - summit) * clamp((s - 620) / 440);
  const menuStation = (m: number) =>
    m < summit
      ? 180 + (440 * m) / summit
      : 620 + (440 * (m - summit)) / (length - summit);
  const signedOffset = (x: number, s: number) => {
    const k = lookup(x, s);
    return k < 0 || distance[k] > 100
      ? 12
      : sideSign[k] * Math.sqrt(distance[k]);
  };
  const xAt = (s: number) =>
    s < 180 || s > 1060 ? trunk(-s) : sample(station(s)).x;
  return {
    signedOffset,
    menuStation,
    fit,
    bends,
    turns,
    station,
    xAt,
    length,
    summit,
    sample,
    chain,
    lookup,
    distance,
  };
}
