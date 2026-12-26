import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Texture } from "three";
import { alpine } from "../src/alpine.ts";
import { start, end, size, nearest, stops } from "../src/terrain.ts";
import { sites } from "../src/sites.ts";

test("the alpine backdrop stays outside the driving world and closes at the corners", () => {
  const scene = new Scene();
  alpine(scene, new Texture(), new Texture());
  assert.equal(scene.children.length, 4);
  for (const [i, m] of scene.children.entries()) {
    const g = m.geometry,
      pos = g.attributes.position;
    const next = scene.children[(i + 1) % 4].geometry;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        z = pos.getZ(j);
      assert.ok(
        Number.isFinite(pos.getY(j)) &&
          (Math.abs(x) >= size || z >= start || z <= end),
      );
    }
    for (let row = 0; row <= g.parameters.heightSegments; row++) {
      const k = (row + 1) * (g.parameters.widthSegments + 1) - 1;
      const j = row * (next.parameters.widthSegments + 1);
      assert.deepEqual(
        pos.array.slice(k * 3, k * 3 + 3),
        next.attributes.position.array.slice(j * 3, j * 3 + 3),
      );
    }
  }
});
test("Pine Basin Vista has a clear centre line", () => {
  assert.ok(stops.some((p) => p.s === 1020 && p.id === 0));
  for (const a of sites)
    if (a.z < -875 && a.kind < 3)
      assert.ok(nearest(a.x, a.z).dist - a.w * (a.kind === 2 ? 0.5 : 0.05) > 3);
});
