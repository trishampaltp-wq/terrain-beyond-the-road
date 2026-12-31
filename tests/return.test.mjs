import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { west } from "../src/west.ts";
import { road } from "../src/terrain.ts";
import { land } from "../src/land.ts";
import { Scene } from "three";
test("drive from the last ice band around the summit down to Amber Dunes", () => {
  const d = new Drive(),
    ctx = {
      fill() {},
      fillRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
    };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    land(new Scene(), d.obstacles);
  } finally {
    delete globalThis.document;
  }
  const pts = [];
  for (let z = -3460; z >= -3560; z--) pts.push([road(z), z]);
  for (let j = 1; j <= 900; j++)
    pts.push([
      -270 + 270 * Math.cos((Math.PI * j) / 900),
      -3560 - 110 * Math.sin((Math.PI * j) / 900),
    ]);
  for (let z = -3559; z <= 2100; z++) pts.push([west(z), z]);
  d.reset(-3460, 0);
  let k = 0,
    max = 0,
    hits = 0;
  d.body.addEventListener("collide", () => hits++);
  for (let i = 0; i < 190000 && k < pts.length - 3; i++) {
    const p = d.body.position,
      dist = (j) => Math.hypot(pts[j][0] - p.x, pts[j][1] - p.z);
    while (k < pts.length - 1 && dist(k + 1) < dist(k)) k++;
    max = Math.max(max, dist(k));
    if (max > 4) break;
    let j = k;
    while (j < pts.length - 1 && dist(j) < 5.5) j++;
    const a = p.clone();
    a.set(pts[j][0], p.y, pts[j][1]);
    d.step(
      d.speed < 6 ? 1 : d.speed > 7 ? -1 : 0,
      Math.max(-1, Math.min(1, -d.body.pointToLocalFrame(a).x * 0.46)),
    );
  }
  console.log({ k, max, hits, p: d.body.position, speed: d.speed });
  assert.ok(k >= pts.length - 3 && hits === 0 && max < 4);
});
