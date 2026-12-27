import * as T from "three";
import { hash } from "./terrain.ts";

// Rasterize many tiers of hanging branchlets once for the crossed forest cards.
export function firTexture(variant: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  let index = 0;
  const rand = () => hash(index++, variant + 810);
  ctx.lineCap = "round";
  const tone = (v: number) => "rgb(" + [v * 0.94, v, v * 0.91].join(",") + ")";
  ctx.strokeStyle = tone(97);
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(256, 994);
  ctx.lineTo(256, 35);
  ctx.stroke();
  for (let j = 0; j < 176; j++) {
    const u = 1 - j / 176;
    const y = 17 + u * (variant ? 810 : 865);
    const d = Math.sin(j * 2.39996 + variant);
    const span = (0.58 + 0.42 * rand()) * 230 * Math.pow(u, 0.73) * d;
    const fall = (0.3 + 0.62 * rand()) * (variant ? 148 : 93) * Math.sqrt(u);
    const light = 112 + 98 * rand() + 26 * (1 - u);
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
      ctx.lineWidth = 1.5 + 2 * rand();
      ctx.beginPath();
      for (let n = 0; n < 16; n++) {
        const f = n / 16,
          xx = x + dx * f,
          yy = b + dy * f;
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + (rand() - 0.42) * 15, yy + rand() * 15 - 10);
      }
      ctx.stroke();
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
        x * f + dx * side + t * t * 0.074,
        t * h - 0.5,
        z * f + dz * side,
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
