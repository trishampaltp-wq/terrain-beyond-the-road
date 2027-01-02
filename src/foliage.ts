import * as T from "three";
import { hash } from "./terrain.ts";

// Rasterize many tiers of hanging branchlets once for the crossed forest cards.
export function firTexture(variant: number, winter = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  ctx.scale?.(2, 2);
  let index = 0;
  const rand = () => hash(index++, variant + 810);
  ctx.lineCap = "round";
  const tone = (v: number) =>
    "rgb(" +
    (winter ? [v * 0.24, v * 0.39, v * 0.34] : [v * 0.94, v, v * 0.91]).join(
      ",",
    ) +
    ")";
  ctx.strokeStyle = winter ? "#392f29" : tone(97);
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(256, 994);
  ctx.lineTo(256, 35);
  ctx.stroke();
  for (let j = 0; j < 176; j++) {
    const u = 1 - j / 176;
    const y = 17 + u * (variant ? 810 : 865);
    const d = Math.sin(j * 2.39996 + variant);
    const whorl =
      0.77 + 0.17 * Math.cos(97 * u + variant) + 0.09 * Math.sin(43 * u);
    const span =
      (0.53 + 0.47 * rand()) *
      252 *
      Math.pow(u, variant ? 0.86 : 0.65) *
      d *
      whorl;
    const fall = (0.3 + 0.62 * rand()) * (variant ? 148 : 93) * Math.sqrt(u);
    const light = 78 + 95 * rand() + 46 * (1 - u) + 29 * Math.abs(d);
    const at = (t: number) => [
      256 + t * span,
      y + fall * t * (1.36 - 0.64 * t) - 13 * t * t + 5 * Math.sin(t * 9 + j),
    ];
    ctx.strokeStyle = tone(light * 0.72);
    ctx.lineWidth = 2 + u * 4;
    ctx.beginPath();
    ctx.moveTo(256, y);
    for (let k = 1; k <= 20; k++) {
      const [x, b] = at(k / 20);
      ctx.lineTo(x, b);
    }
    ctx.stroke();
    for (let k = 0; k < 35; k++) {
      const t = rand(),
        [x, b] = at(t);
      const len = (0.38 + 0.62 * rand()) * (1.3 - t * 0.83) * (15 + 35 * u);
      const dx = (rand() - 0.42) * len + span * 0.056,
        dy = len * (rand() - 0.38);
      ctx.strokeStyle = tone(light * (0.63 + 0.5 * rand()));
      ctx.lineWidth = 0.7 + 1.25 * rand();
      ctx.beginPath();
      for (let n = 0; n < 16; n++) {
        const f = n / 16,
          xx = x + dx * f,
          yy = b + dy * f;
        const angle =
          Math.atan2(dy, dx) + (n % 2 ? 1 : -1) * (0.55 + rand() * 0.64);
        const size = (4 + rand() * 7) * (1 - 0.42 * f);
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + Math.cos(angle) * size, yy + Math.sin(angle) * size);
        if (n === 11) {
          ctx.stroke();
          ctx.beginPath();
          ctx.strokeStyle = winter
            ? tone(light * 1.45)
            : "rgb(" +
              [light * 1.11, light * 1.17, light * 0.88].join(",") +
              ")";
          ctx.lineWidth = 0.86;
        }
      }
      ctx.stroke();
    }
    // Wind-scoured ends and broken snow shelves follow each branch's own curve.
    // Independent hash values preserve the original needle silhouette and RNG.
    if (winter && hash(j, 702) > 0.14 && Math.abs(span) > 8) {
      const depth = (3 + 9 * hash(j, 703)) * (0.57 + 0.43 * u);
      for (const top of [false, true]) {
        const value = (top ? 215 : 113) + 39 * hash(j, 704);
        ctx.strokeStyle =
          "rgb(" + [value * 0.87, value * 0.95, value].join(",") + ")";
        for (let k = 1; k < 20; k++) {
          if (hash(j, k + 710) < 0.16) continue;
          const t = k / 21;
          const [x0, y0] = at(t),
            [x1, y1] = at(t + 0.055);
          const h = depth * (1 - 0.48 * t) * (0.65 + 0.55 * hash(j, k + 750));
          const lift = h * (top ? 0.78 : 0.38);
          ctx.beginPath();
          ctx.lineWidth = h * (top ? 0.78 : 1.25);
          ctx.moveTo(x0, y0 - lift);
          ctx.lineTo(x1, y1 - lift);
          ctx.stroke();
        }
      }
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 2;
  return tex;
}

// Curved two-segment blades with shaded bases. A cheaper single triangle takes over in the distance.
export function grassClump(detailed: boolean) {
  const pos: number[] = [],
    rgb: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < 22; i++) {
    const theta = 2.4 * i,
      r = 0.48 * Math.sqrt(hash(i, 13)),
      x = r * Math.cos(theta),
      z = r * Math.sin(theta);
    const h = 0.46 + 0.54 * hash(i, 14),
      lean = 0.25 + 0.69 * hash(i, 15),
      width = 0.012 + 0.014 * hash(i, 16);
    const a = hash(i, 17) * Math.PI,
      dx = width * Math.cos(a),
      dz = width * Math.sin(a);
    const first = pos.length / 3;
    function vertex(t: number, side: number) {
      const f = 1 + lean * t * t;
      pos.push(
        x * f + dx * side + t * t * (0.025 + 0.11 * hash(i, 27)),
        t * h - 0.5,
        z * f + dz * side + t * t * 0.13 * (hash(i, 28) - 0.5),
      );
      const shade = (0.39 + t * 0.91) * (0.78 + 0.32 * hash(i, 18));
      rgb.push(shade * (0.87 + t * 0.24), shade, shade * 0.79);
    }
    vertex(0, -1);
    vertex(0, 1);
    if (detailed) {
      vertex(0.56, -0.68);
      vertex(0.56, 0.68);
      vertex(1, 0);
      for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) indices.push(first + k);
    } else {
      vertex(1, 0);
      indices.push(first, first + 1, first + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A folded fan follows each side of the trunk. Tier depth varies down the crown.
// Crossing two fans keeps coverage when viewing a stand along either axis.
// One alpha-tested image per plane. Pairs share the near crown's footprint.
export function crownCard() {
  const g = new T.PlaneGeometry();
  g.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      [1, 1, 1, 1, 1, 1, 0.59, 0.62, 0.64, 0.59, 0.62, 0.64],
      3,
    ),
  );
  return g;
}
export function crownFan(layers: number) {
  const pos: number[] = [],
    uv: number[] = [],
    tint: number[] = [],
    indices: number[] = [];
  for (let tier = 0; tier <= layers; tier++) {
    const v = tier / layers;
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.25;
      const curl = (1 - v) * Math.sin(tier * 2.39 + j) * 0.072;
      pos.push(
        x,
        v - 0.5,
        Math.abs(x) * (0.18 + 0.32 * (1 - v)) + curl * Math.abs(j),
      );
      uv.push(x + 0.5, v);
      const shade =
        0.47 +
        v * 0.69 +
        Math.abs(x) * 0.42 +
        0.09 * Math.sin(tier * 2.39 + j * 0.4);
      tint.push(shade * (0.94 + 0.09 * v), shade, shade * (1.02 - 0.17 * v));
      if (tier && j > -2) {
        const k = pos.length / 3 - 1;
        indices.push(k - 6, k - 5, k, k - 6, k, k - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
// Canopy occlusion is baked once in world metres, independent of streaming
// and solar direction. Overlapping trees darken the forest floor gradually.
export function canopyField() {
  const width = 1024,
    height = 4096;
  const data = new Uint8Array(width * height);
  const map = new T.DataTexture(data, width, height, T.RedFormat);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  function plant(x: number, z: number, h: number) {
    const cx = x * 0.5 + 512,
      cy = z * 0.5 + 2048,
      r = Math.max(1.35, h * 0.23);
    for (
      let j = Math.max(0, Math.floor(cy - r));
      j < Math.min(height, cy + r);
      j++
    )
      for (
        let i = Math.max(0, Math.floor(cx - r));
        i < Math.min(width, cx + r);
        i++
      ) {
        const t = Math.max(
          0,
          1 - ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (r * r),
        );
        const k = j * width + i;
        data[k] += Math.round((255 - data[k]) * 0.71 * t * t);
      }
  }
  return { map, plant };
}

// Small woody sprays with paired lanceolate leaves and lighter terminal shoots.
export function willow() {
  const pos: number[] = [],
    rgb: number[] = [];
  const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function tri(a: T.Vector3, b: T.Vector3, c: T.Vector3, shade: number) {
    for (const v of [a, b, c]) {
      pos.push(v.x, v.y, v.z);
      const q = (0.45 + 0.72 * v.y) * shade;
      rgb.push(q * 0.91, q, q * 0.73);
    }
  }
  for (let i = 0; i < 13; i++) {
    const t = i * 2.39996,
      spread = 0.22 + 0.41 * hash(i, 55);
    const axis = vec(Math.cos(t), 0, Math.sin(t)),
      side = vec(-axis.z, 0, axis.x);
    const tip = axis.clone().multiplyScalar(spread);
    tip.y = 0.95 - spread * 0.77 + hash(i, 62) * 0.29;
    tri(
      side.clone().multiplyScalar(0.015),
      side.clone().multiplyScalar(-0.015),
      tip,
      0.62,
    );
    for (let j = 0; j < 10; j++) {
      const root = tip.clone().multiplyScalar(0.19 + j * 0.081);
      const length = 0.115 + hash(i, j) * 0.127;
      const end = root
        .clone()
        .addScaledVector(side, length * (j % 2 ? 1 : -1))
        .addScaledVector(axis, 0.113);
      end.y += 0.04 + 0.095 * hash(i + 14, j);
      const mid = root.clone().lerp(end, 0.47);
      mid.y += 0.036;
      const a = mid.clone().addScaledVector(axis, 0.047),
        b = mid.clone().addScaledVector(axis, -0.047);
      tri(root, a, end, 0.86);
      tri(root, end, b, 1.13);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return g;
}

// Periodic, vertically split bark plates. One shared relief map for every trunk.
export function pineBark() {
  const w = 256,
    h = 512,
    data = new Uint8Array(w * h * 4);
  function grain(u: number, v: number, n: number, m: number) {
    const x = u * n,
      y = v * m,
      i = Math.floor(x),
      j = Math.floor(y);
    const at = (a: number, b: number) => hash((a + n) % n, (b + m) % m);
    const row = (b: number) => at(i, b) * (1 - x + i) + at(i + 1, b) * (x - i);
    return row(j) * (1 - y + j) + row(j + 1) * (y - j);
  }
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k += 4) {
      const v = j / h,
        u =
          i / w +
          0.039 * grain(i / w, v, 8, 7) +
          0.012 * grain(i / w, v, 19, 26);
      const split = Math.abs(grain(u, v, 39, 12) - 0.48);
      const plate = Math.min(1, split * 6);
      const fine = grain(u, v, 104, 53);
      const a = 67 + plate * 97 + fine * 53 + hash(i, j) * 31;
      data[k] = a;
      data[k + 1] = a * (0.84 + 0.14 * fine);
      data[k + 2] = a * 0.83;
      data[k + 3] = 255;
    }
  const tex = new T.DataTexture(data, w, h);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
