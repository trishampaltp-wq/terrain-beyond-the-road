import { hash } from "./terrain.ts";
import type { Surface } from "./surfaces.ts";
export const density = 6;
const limit: Partial<Record<Surface, number>> = {
  Sand: 0.08,
  Dune: 0.17,
  Snow: 0.065,
  Powder: 0.19,
  Grass: 0.053,
  Ford: 0.055,
};
const key = (i: number, j: number) => i * 131072 + j;
// Centimetre-scale loose stones and shallow hollows between metre-grid anchors.
export function grit(i: number, j: number) {
  if (!(i % density || j % density)) return 0;
  const amplitude =
    j > 200 * density ? 0.009 : j < -2620 * density ? 0.004 : 0.024;
  const v = hash(i, j);
  return amplitude * (v * v - 0.33);
}
export class Soil {
  forEachRut(visit: (x: number, z: number, d: number) => void) {
    for (const [k, d] of this.cells) {
      const i = Math.round(k / 131072);
      visit(i, k - i * 131072, d);
    }
  }
  onPress?: (i: number, j: number, depth: number) => void;
  onRestore?: () => void;
  cells = new Map<number, number>();
  revision = 0;
  // Aggregate physics substeps into one rectangle for the terrain renderer.
  dirty = {
    left: Infinity,
    right: -Infinity,
    top: -Infinity,
    bottom: Infinity,
  };
  takeChanges() {
    const rect = this.dirty;
    this.dirty = {
      left: Infinity,
      right: -Infinity,
      top: -Infinity,
      bottom: Infinity,
    };
    return rect;
  }
  node(i: number, j: number) {
    return this.cells.get(key(i, j)) ?? 0;
  }
  depth(x: number, z: number, relief = false) {
    const sample = (a: number, b: number) =>
      this.node(a, b) - (relief ? grit(a, b) : 0);
    const i = Math.floor(x * density),
      j = Math.ceil(z * density),
      u = x * density - i,
      v = j - z * density;
    return u + v <= 1
      ? sample(i, j) * (1 - u - v) + sample(i + 1, j) * u + sample(i, j - 1) * v
      : sample(i + 1, j - 1) * (u + v - 1) +
          sample(i, j - 1) * (1 - u) +
          sample(i + 1, j) * (1 - v);
  }
  press(
    x: number,
    z: number,
    s: Surface,
    load: number,
    speed: number,
    scrub: number,
    dt: number,
    width = 1,
    forwardX = 0,
    forwardZ = 1,
    sideSpeed = 0,
  ) {
    // Rolling loads settle loose gravel. Lateral slip cuts deeper grooves.
    const rolling = Math.min(1, (Math.abs(speed) + scrub) / 0.8);
    const max =
      s === "Ice" || s === "Rock"
        ? (s === "Ice" ? 0.004 : 0.0025) * rolling
        : s === "Gravel"
          ? (0.02 + 0.002 * Math.min(1, scrub / 2)) * rolling
          : limit[s];
    if (!max || load <= 0) return 0;
    // A loaded footprint settles toward bearing equilibrium. Shear excavates deeper soil.
    const force = Math.min(1.45, Math.sqrt(load / 4800)),
      spin = Math.min(1, scrub / 5);
    const target = max * Math.min(1, 0.64 * force + 0.56 * spin);
    const rate = 1 - Math.exp(-dt * (5 + Math.abs(speed) * 3.2 + spin * 15));
    const a = Math.round(x * density),
      b = Math.round(z * density);
    // Project a rounded contact patch into the steered tyre frame.
    const norm = Math.hypot(forwardX, forwardZ) || 1;
    const dx = forwardX / norm,
      dz = forwardZ / norm;
    const across =
      width * (0.235 + 0.072 * Math.min(1, Math.abs(sideSpeed) / 4));
    const along = width * (0.306 + 0.042 * force);
    const span = Math.ceil(density * Math.max(across, along));
    for (let i = a - span; i <= a + span; i++)
      for (let j = b - span; j <= b + span; j++) {
        const xOff = x - i / density,
          zOff = z - j / density;
        const lateral = (xOff * dz - zOff * dx) / across;
        const long = (xOff * dx + zOff * dz) / along;
        const weight = 1 - lateral * lateral - long * long;
        if (weight <= 0) continue;
        const old = this.node(i, j),
          delta = (target * weight - old) * rate;
        if (delta > 0.000003) {
          this.cells.set(key(i, j), old + delta);
          this.onPress?.(i, j, old + delta);
          const r = this.dirty;
          r.left = Math.min(r.left, i);
          r.right = Math.max(r.right, i);
          r.bottom = Math.min(r.bottom, j);
          r.top = Math.max(r.top, j);
          this.revision++;
        }
      }
    if (s === "Rock" || s === "Ice") return 0;
    return Math.min(1, this.depth(x, z) / (s === "Gravel" ? 0.022 : max));
  }
  encode() {
    const values: number[] = [];
    for (const [k, d] of this.cells)
      if (d >= 0.0005) values.push(k, Math.round(d * 1000));
    return JSON.stringify(values);
  }
  restore(raw: string) {
    const values = JSON.parse(raw);
    if (!Array.isArray(values) || values.length % 2) return;
    this.cells.clear();
    this.dirty = {
      left: -Infinity,
      right: Infinity,
      top: Infinity,
      bottom: -Infinity,
    };
    for (let i = 0; i < values.length; i += 2) {
      const k = values[i],
        mm = values[i + 1];
      if (
        Number.isSafeInteger(k) &&
        Number.isInteger(mm) &&
        mm > 0 &&
        mm <= 190
      )
        this.cells.set(k, mm / 1000);
    }
    this.revision++;
    this.onRestore?.();
  }
}
