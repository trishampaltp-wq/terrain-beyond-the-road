// Periodic sediment transport on the material field only. Each pass conserves mass.
export function weather(field: Uint8Array, n: number, passes = 8) {
  if (field.length !== n * n) throw RangeError("square field required");
  const h = Float32Array.from(field),
    delta = new Float32Array(h.length),
    water = new Float32Array(h.length),
    flow = new Float32Array(h.length);
  for (let pass = 0; pass < passes; pass++) {
    delta.fill(0);
    flow.fill(0);
    for (let i = 0; i < h.length; i++) {
      const x = i % n,
        y = Math.floor(i / n);
      let j = i;
      for (const k of [
        i + (x === 0 ? n - 1 : -1),
        i + (x === n - 1 ? 1 - n : 1),
        i + (y === 0 ? n * (n - 1) : -n),
        i + (y === n - 1 ? -n * (n - 1) : n),
      ])
        if (h[k] < h[j]) j = k;
      if (j === i) continue;
      const drop = h[i] - h[j],
        run = (water[i] + 1) * 0.66;
      const load = Math.min(
        drop * 0.19,
        Math.max(0, drop - 22) * 0.12 + run * drop * 0.012,
      );
      delta[i] -= load;
      delta[j] += load;
      flow[j] += run;
    }
    for (let i = 0; i < h.length; i++) {
      h[i] += delta[i];
      water[i] = flow[i];
    }
  }
  return h;
}
export class Spacing {
  private bins = new Map<number, number[][]>();
  accept(x: number, z: number, r: number) {
    const a = Math.floor(x / 6),
      b = Math.floor(z / 6);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        const points = this.bins.get(i * 8192 + j);
        if (points)
          for (const [px, pz, pr] of points)
            if ((x - px) ** 2 + (z - pz) ** 2 < Math.max(r, pr) ** 2)
              return false;
      }
    const k = a * 8192 + b;
    if (!this.bins.has(k)) this.bins.set(k, []);
    this.bins.get(k)!.push([x, z, r]);
    return true;
  }
}
