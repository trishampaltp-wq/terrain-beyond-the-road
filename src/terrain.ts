import { west, westOffset, saddleHeight, crestZ, crestX } from "./west.ts";
import { silkPath } from "./silk.ts";
import { massif } from "./massif.ts";
export const start = 2200,
  end = -3712,
  size = 768,
  finish = 3500;
export const forks = [
  { name: "Ibex Ridge", from: 110, to: 970, side: -1, rise: 64 },
  { name: "Eagle Traverse", from: 1280, to: 2460, side: 1, rise: 103 },
  { name: "Falcon Peak", from: 1190, to: 2390, side: -1, rise: 170 },
  { name: "Silk Pass", from: 180, to: 1060, side: 1, rise: 1000 },
];
export const stops = [
  { name: "Amber Dunes", s: -2100, id: 0 },
  { name: "Red Canyon", s: -935, id: 0 },
  { name: "Dry Wash", s: -500, id: 0 },
  { name: "Karu Pass", s: 0, id: 0 },
  { name: "Ibex Ridge", s: 230, id: 1 },
  { name: "Glacial Ford", s: 1110, id: 0 },
  { name: "Eagle Traverse", s: 1450, id: 2 },
  { name: "Snowline", s: 2725, id: 0 },
  { name: "Ice Shelf", s: 2753, id: 0 },
  { name: "Falcon Peak", s: 1320, id: 3 },
  { name: "Timberline Pass", s: 354, id: 1 },
  { name: "Pine Basin Vista", s: 1020, id: 0 },
  { name: "Silk Pass • Hairpins", s: 224, id: 4 },
  { name: "Cedar Hollow", s: 628, id: 0 },
  { name: "Rustback Ridge", s: -1610, id: 0 },
  { name: "Snow Switchbacks", s: 2910, id: 0 },
  { name: "Silk Pass • Halfway up", s: 444, id: 4 },
  { name: "Silk Pass • Summit", s: 620, id: 4 },
  { name: "Summit Road • Amber descent", s: 3494, id: 0 },
];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function hash(x: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + 875;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, z: number, scale: number) {
  x /= scale;
  z /= scale;
  const i = Math.floor(x),
    j = Math.floor(z),
    a = smooth(x - i),
    b = smooth(z - j);
  return mix(
    mix(hash(i, j), hash(i + 1, j), a),
    mix(hash(i, j + 1), hash(i + 1, j + 1), a),
    b,
  );
}
// A tangent turn at the southern boundary returns to the through road.
export const bendZ = 2140,
  bendRadius = 24,
  bendX = -34,
  mergeZ = 1880;
export function returnLane(z: number) {
  return mix(road(z), bendX - bendRadius, smooth((z - mergeZ) / 150));
}
export function loopDistance(x: number, z: number) {
  if (z >= bendZ)
    return Math.abs(Math.hypot(x - bendX, z - bendZ) - bendRadius);
  return Math.min(Math.abs(x - road(z)), Math.abs(x - returnLane(z)));
}
export function road(z: number): number {
  if (z < crestZ) return 0;
  if (z < -3500) return road(-3500) * (1 - smooth((-z - 3500) / 47));
  if (z > 2105) {
    const t = Math.min(1, (z - 2105) / 35);
    const slope = (road(2105) - road(2104.99)) * 100;
    return (
      mix(road(2105), bendX + bendRadius, smooth(t)) +
      35 * slope * t * (1 - t) ** 2
    );
  }
  const s = -z;
  const old =
    12 * Math.sin(z * 0.028) +
    8 * Math.sin(z * 0.052) -
    0.752 * z * Math.exp((-z * z) / 500) +
    smooth((s - 720) / 370) *
      (58 * Math.sin(s * 0.009) + 19 * Math.cos(s * 0.019));
  if (s < 2830) return old;
  // Seven rounded switchbacks. Extend the last tangent into the finish meadow.
  const n = Math.max(0, Math.min(6, Math.round((s - 2920) / 84)));
  const u = Math.abs(s - 2920 - 84 * n),
    k = 1.72,
    r = 21,
    h = Math.hypot(1, k);
  const cut =
    u < (r * k) / h ? r - Math.sqrt(r * r - u * u) : k * u - r * (h - 1);
  const turn =
    s > 3450
      ? 4 + 16 * k - 34 * (1 - Math.exp((-(s - 3450) * k) / 34))
      : 4 + (n % 2 ? -1 : 1) * (42 * k - r * (h - 1) - cut);
  return mix(
    old,
    turn,
    smooth((s - 2830) / 86) * (1 - smooth((s - 3510) / 100)),
  );
}
export function gorge(s: number) {
  const x = 118 + 13 * Math.sin(s * 0.024) + 6 * Math.sin(s * 0.051);
  const width = 7.8 + 1.6 * Math.cos(s * 0.068);
  return { x, width, y: 143 + (s - 2800) * 0.117 + 1.1 * Math.sin(s * 0.041) };
}
export function winterScale(z: number) {
  return z < -2829 ? Math.hypot(1, (road(z + 1) - road(z - 1)) * 0.5) : 1;
}
export const silkRoute = silkPath(road);
function silkDistance(x: number, s: number) {
  const key = silkRoute.lookup(x, s);
  return key < 0 ? Infinity : Math.sqrt(silkRoute.distance[key]);
}
export function branch(z: number, id: number) {
  if (!id) return road(z);
  if (id === 5) return west(z);
  if (id === 6) return crestX(z);
  if (id === 4) return silkRoute.xAt(-z);
  const f = forks[id - 1],
    u = clamp((-z - f.from) / (f.to - f.from));
  if (id === 3)
    return (
      road(z) -
      290 * Math.sin(Math.PI * u) +
      Math.sin(Math.PI * u) ** 2 *
        (23 * Math.sin(z * 0.036) + 6 * Math.sin(z * 0.056))
    );
  return (
    road(z) +
    f.side * Math.sin(Math.PI * u) * (id === 1 ? 155 : 205) +
    Math.sin(Math.PI * u) ** 2 *
      (16 * Math.sin(z * 0.031) + 4 * Math.cos(z * 0.063))
  );
}
export function nearest(x: number, z: number) {
  let id = 0,
    dist =
      z > mergeZ ? loopDistance(x, z) : Math.abs(x - road(z)) / winterScale(z);
  for (let i = 0; i < forks.length; i++) {
    const f = forks[i];
    if (i !== 3 && (-z <= f.from || -z >= f.to)) continue;
    const d = i === 3 ? silkDistance(x, -z) : Math.abs(x - branch(z, i + 1));
    if (d < dist) {
      id = i + 1;
      dist = d;
    }
  }
  if (z < crestZ) return { id: x < -270 ? 5 : 6, dist: westOffset(x, z) };
  if (z < 2140 && x < 0) {
    const d = westOffset(x, z);
    if ((d < dist || (z > 2030 && d <= dist)) && d < 26)
      return { dist: d, id: 5 };
  }
  return { dist, id };
}
function base(s: number) {
  return (
    s * 0.044 -
    1.2 * Math.sin(s * 0.036) +
    Math.max(0, s - 1530) * 0.078 +
    smooth((s - 1450) / 500) * 12 * Math.sin(s * 0.006)
  );
}
export const waterY = base(1130) - 1.02;
export function height(x: number, z: number) {
  const s = -z,
    dx = x - road(z),
    a = Math.abs(dx);
  const rough = 0.04 * Math.sin(x * 2 + z * 0.7) + 0.032 * Math.sin(z * 1.6);
  // Give the tyres a nearly level run across both glacial bands and a gradual exit.
  const iceBench = smooth((s - 2690) / 54) * (1 - smooth((s - 2832) / 87));
  const valley =
    mix(base(s), 210 + 0.011 * (s - 2750), iceBench) -
    5.6 * smooth((s - 2833) / 75) * (1 - smooth((s - 2930) / 370));

  let y = valley + rough * (1 - 0.85 * iceBench);
  if (a > 4) {
    const t = a - 4;
    const low =
      0.45 * Math.sin(x * 0.42 + z * 0.19) +
      0.25 * Math.cos(z * 0.52) +
      0.12 * Math.sin(3 * x - z) +
      t * (0.21 + 0.13 * Math.sin(z * 0.041 + x * 0.024));
    // Warp the ridge field away from the road. All collision and draw LODs use the same elevation.
    const warp = 29 * (noise(x, z, 127) - 0.5);
    const drainage = Math.abs(noise(x + warp, z, 43) - 0.5);
    const gully = Math.exp(-drainage * drainage * 230) * smooth((t - 25) / 75);
    const broad = noise(x + warp, z - warp, 210),
      ridge = 1 - Math.abs(noise(x, z, 96) * 2 - 1);
    const relief =
      (0.18 + broad * 0.66 + ridge * 0.21) * Math.min(540, t) +
      (noise(x + warp, z, 33) - 0.5) * 15 -
      gully * (3 + noise(x, z, 14) * 5) +
      (noise(x, z, 8) - 0.5) * 2.8 +
      (noise(x, z, 3) - 0.5) * 0.54;
    const meadow = smooth((s - 750) / 170) * (1 - smooth((s - 1250) / 160));
    y += smooth(t / 6) * mix(low, relief * (1 - 0.82 * meadow), smooth(t / 90));
  }
  // Feather the lower approach into an open spur instead of leaving a
  // second cliff at the boundary of the original branch.
  if (s > 60 && s < 270 && dx > 4) {
    const approach =
      (1 - smooth((s - 227) / 43)) *
      smooth((s - 60) / 103) *
      smooth((dx - 4) / 36) *
      smooth((755 - x) / 119);
    y = mix(y, valley + noise(x, s, 42) * 5, approach);
  }
  for (let i = 0; i < forks.length; i++) {
    const f = forks[i];
    if (s <= f.from || s >= f.to) continue;
    if (dx * f.side < 4) continue;
    if (i === 3) continue;
    const d = Math.abs(x - branch(z, i + 1));
    if (d > 126 && a > Math.abs(branch(z, i + 1) - road(z))) continue;
    const u = (s - f.from) / (f.to - f.from);
    const climb = Math.sin(Math.PI * u) ** 2;
    let bed =
      valley +
      climb * (f.rise + 5 * Math.sin(s * 0.024) + 1.6 * Math.sin(s * 0.057)) +
      rough * 1.5 +
      0.052 * Math.cos(x * 1.4 - z * 1.83);
    const offset = Math.abs(branch(z, i + 1) - road(z));
    const outer = (x - branch(z, i + 1)) * f.side > 0;
    // Measure usable width perpendicular to the centreline on diagonal traverses.
    const tangent = (branch(z + 1, i + 1) - branch(z - 1, i + 1)) * 0.5;
    if (i === 0 && s > 300 && s < 560) {
      // Paired washouts, drainage and alternating crossfall share the collision grid.
      const across = (x - branch(z, 1)) / Math.hypot(1, tangent);
      const fade =
        smooth((s - 300) / 22) *
        smooth((560 - s) / 25) *
        (1 - smooth((d - 3) / 5));
      const rut = Math.exp(-(((Math.abs(across) - 0.92) / 0.51) ** 2));
      const ledge = smooth((s - 374) / 4) * (1 - smooth((s - 381) / 10));
      bed +=
        fade *
        (0.067 * across * Math.sin(s * 0.086) -
          0.155 * rut +
          0.36 * ledge -
          0.22 * Math.exp(-(((s - 419 + 0.51 * across) / 2) ** 2)) +
          0.062 * (noise(x, z, 2.4) - 0.5));
    }
    if (i === 2) {
      // Grade the summit shelf along its tangent to avoid unintended crossfall.
      const slope =
        0.044 +
        0.078 * smooth((s - 1520) / 30) +
        (f.rise * Math.PI * Math.sin(2 * Math.PI * u)) / (f.to - f.from);
      const shift =
        ((x - branch(z, i + 1)) * tangent) / (1 + tangent * tangent);
      bed -= slope * shift * (1 - smooth((d - 7) / 22));
    }
    const width = (i === 2 ? 3.45 : 2.65) * Math.hypot(1, tangent);
    const cut = Math.max(0, d - width);
    const roughness =
      (noise(x, z, 13) - 0.5) * 4 + (noise(x, z, 4) - 0.5) * 0.86;
    const hillside =
      bed + cut * (0.4 + noise(x, z, 31) * 0.59) + roughness * smooth(cut / 5);
    const valleyFloor = mix(
      valley + rough,
      bed,
      Math.pow(clamp((a - 4) / Math.max(1, offset - 4 - width)), 1.65),
    );
    const shelf = outer
      ? mix(hillside, y, smooth((cut - 18) / 95))
      : valleyFloor + roughness * smooth(cut / 8) * smooth((a - 4) / 12);
    y = mix(
      y,
      shelf,
      smooth((offset - 5) / 15) *
        smooth((a - 4) / 4) *
        smooth((dx * f.side) / 5),
    );
  }
  // Shallow channel cuts through the meadow from west to east.
  const channel = Math.abs(s - 1130 - 3 * Math.sin(dx * 0.048));
  if (channel < 19)
    y = mix(
      y,
      waterY - 0.24 + rough + 0.2 * (channel / 6) ** 2,
      (1 - smooth((channel - 4) / 15)) * (1 - smooth((a - 45) / 35)),
    );
  if (z > 80) {
    // Wind-shaped ridges, steep lee faces, and a lower, firmer track through the sand.
    const phase =
      z * 0.083 +
      x * 0.039 +
      1.8 * Math.sin(x * 0.028) +
      1.23 * Math.cos(z * 0.033 + x * 0.017);
    const wave = Math.sin(phase) + 0.25 * Math.sin(2 * phase - 0.65);
    const ridges =
      wave * (2.8 + noise(x, z, 91) * 3.4) +
      2.2 * Math.cos(x * 0.09 - z * 0.033) +
      noise(x, z, 44) * 6;
    const canyon = smooth((z - 540) / 250) * (1 - smooth((z - 990) / 260));
    const wall = smooth((a - 16 - 14 * noise(x, z, 24)) / 32);
    const rock = wall * (24 + noise(x, z, 46) * 23) + Math.sin(wall * 28) * 1.3;
    const mesa =
      smooth((noise(x, z, 155) - 0.49) * 9) *
      smooth((a - 65) / 52) *
      (29 + noise(x, z, 30) * 9);
    const wash = 1 - smooth(Math.abs(z - 477 - 13 * Math.sin(x * 0.036)) / 28);
    const track =
      5 +
      0.95 * Math.sin(z * 0.075) +
      1.85 * Math.sin(z * 0.029) +
      rough * 0.54;
    const fan = noise(x + 24 * noise(z, x, 80), z, 94);
    const drainage = Math.abs(
      z -
        88 * Math.floor((z + 44) / 88) +
        21 * (fan - 0.5) +
        8 * Math.sin(x * 0.047),
    );
    const incision =
      (1 - smooth(drainage / 7)) * (0.09 + 0.76 * smooth((a - 3) / 16));
    const sand =
      track +
      smooth((a - 4) / 37) *
        (ridges * (0.15 + 0.21 * fan) +
          (fan - 0.5) * 6 +
          mesa * (0.38 + 0.46 * canyon)) +
      rock * canyon * 0.69 -
      0.048 * Math.exp(-((a - 0.91) ** 2) / 0.22) +
      0.025 * dx * Math.sin(z * 0.081) * (1 - smooth((a - 2) / 2)) -
      incision +
      0.17 * smooth((a - 3) / 7) * noise(x, z, 3);
    const dry = 5 + rough + 0.28 * Math.sin(z * 0.52) + Math.min(8, a * 0.05);
    y = mix(y, mix(sand, dry, wash), smooth((z - 80) / 280));
  }
  // The access road climbs onto a tilted bench above a dry wash.
  if (z > 1190 && z < 1720) {
    const gate = smooth((1720 - z) / 125) * smooth((z - 1190) / 105);
    const width = 4.6 + 1.3 * Math.sin(z * 0.041) + 0.65 * Math.cos(z * 0.078);
    const cross =
      dx * (0.049 * Math.sin(z * 0.058) + 0.027 * Math.cos(z * 0.11));
    const shelf = smooth((a - width) / 12);
    const wallSide = dx < 0 ? 1 : 0;
    const relief = 13 + 4 * Math.sin(z * 0.029) + 2 * Math.sin(z * 0.063);
    const fault = noise(x + z * 0.15, z, 23);
    const ledge =
      23 * smooth((a - 14 - 9 * fault) / 9) +
      17 * smooth((a - 32 - 14 * fault) / 12);
    const scree =
      (noise(x, z, 5) - 0.5) * 2.2 +
      1.1 * Math.sin(a * 0.61 + fault * 6 + z * 0.153);
    y +=
      gate *
      (1 - smooth((a - 65) / 56)) *
      (relief +
        cross * (1 - shelf) +
        shelf *
          (wallSide * ledge - (1 - wallSide) * (0.88 * relief + 4) + scree));
  }

  if (s > 2800) {
    const river = gorge(s),
      bank = Math.abs(x - river.x) - river.width;
    const tangent = (road(z - 1) - road(z + 1)) * 0.5;
    const d = dx / Math.hypot(1, tangent);
    const bench =
      valley +
      0.32 * rough * (1 - 0.85 * iceBench) +
      ((0.14 * dx * tangent) / (1 + tangent * tangent)) *
        (1 - smooth((Math.abs(d) - 4) / 9));
    const stone = noise(x, z, 27) - 0.5;
    const east =
      river.y +
      Math.min(350, Math.max(0, bank) * (0.72 + noise(x, z, 91) * 0.55));
    const slope =
      river.y +
      (valley - river.y) *
        smooth((bank + 1) / Math.max(19, river.x - road(z) - river.width - 7));
    const west =
      valley + Math.max(0, -dx - 5) * (0.46 + 0.48 * noise(x, z, 92));
    const wall = x > river.x ? east : dx < 0 ? west : slope;
    const face =
      wall + (stone * 13 + 3 * (noise(x, z, 7) - 0.5)) * smooth(bank / 14);
    const bed = mix(
      river.y - 1.5 + bank * 0.22,
      Math.max(face, river.y + bank * 0.51),
      smooth((bank + 2) / 5),
    );
    const shelf = mix(bench, bed, smooth((Math.abs(d) - 4.65) / 10));
    y = mix(y, shelf, smooth((s - 2800) / 66));
  }
  const rim = Math.max(s - 3590, z - 2130, Math.abs(x) - 680);
  if (rim > 0)
    y +=
      Math.min(460, rim) *
      (0.32 + noise(x, z, 130) * 0.8 + noise(x, z, 40) * 0.19);
  if (z > mergeZ && x < -32 && z < 2080) y = saddleHeight(x, z, y);
  if (z > mergeZ && z < 2184) {
    const d = loopDistance(x, z);
    const roadbed =
      5 +
      0.95 * Math.sin(z * 0.075) +
      1.85 * Math.sin(z * 0.029) +
      rough * 0.36;
    const crown =
      roadbed +
      0.058 * smooth((z - 2100) / 30) * (z - 2100) -
      0.006 * Math.min(5, d) ** 2;
    const cut = Math.max(smooth((a - 4) / 6), smooth((z - 2105) / 18));
    y = mix(
      y,
      crown,
      cut * smooth((z - mergeZ) / 36) * (1 - smooth((d - 5) / 15)),
    );
  }
  const original = y + massif(x, z, noise) * smooth((y - 115) / 55);
  // Broad eastern spur. Drainage divides run downhill across the road,
  // and only a narrow cut follows the actual driving surface.
  if (x > -40 && s > -200 && s < 1490) {
    const key = silkRoute.lookup(x, s);
    const dist = key < 0 ? Infinity : Math.sqrt(silkRoute.distance[key]);
    const weight =
      smooth((x - 24) / 112) *
      smooth((s + 200) / 240) *
      smooth((1280 - s) / 72);
    const fold = noise(x, s, 150) - 0.5;
    const creek = Math.abs(noise(x + 75 * fold, s, 82) - 0.49);
    const slope =
      base(180) + 0.62 * x + silkRoute.fit(x, s) - 1.08 * Math.max(0, x - 1594);
    const relief = smooth((dist - 5) / 12);
    const ridge =
      slope +
      relief *
        (fold * 15 +
          7 * (noise(x, s, 35) - 0.5) +
          3 * (noise(x, s, 9) - 0.5) -
          6 * Math.exp(-creek * creek * 140) +
          2 * Math.sin(0.1 * x + 0.035 * s));
    const natural = mix(original, ridge, weight);
    if (dist < 17) {
      const m = silkRoute.chain[key],
        up = m <= silkRoute.summit;
      const len = up ? silkRoute.summit : silkRoute.length - silkRoute.summit;
      const travel = up ? m : silkRoute.length - m;
      const peak =
        base(180) +
        0.04 * Math.sin(road(-180) * 2 - 126) +
        0.032 * Math.sin(-288) +
        1000;
      const bed = mix(
        base(up ? 180 : 1060),
        peak,
        clamp((travel - 72) / (len - 72)),
      );
      const shelf =
        mix(valley, bed, smooth((travel - 35) / 74)) +
        rough * 0.24 * smooth((len - travel) / 16);
      return mix(shelf, natural, smooth((dist - 4.9) / 11.8));
    }
    if (weight > 0) return natural;
  }
  return z < -3495 || (x < -32 && z <= mergeZ)
    ? saddleHeight(x, z, original)
    : original;
}
export function surface(x: number, z: number) {
  const a = Math.floor(x),
    b = Math.ceil(z),
    u = x - a,
    v = b - z;
  return u + v <= 1
    ? height(a, b) * (1 - u - v) + height(a + 1, b) * u + height(a, b - 1) * v
    : height(a + 1, b - 1) * (u + v - 1) +
        height(a, b - 1) * (1 - u) +
        height(a + 1, b) * (1 - v);
}
