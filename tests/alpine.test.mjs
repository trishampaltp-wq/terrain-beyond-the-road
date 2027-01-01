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

import {
  grassClump,
  canopyField,
  crownCard,
  crownFan,
  willow,
} from "../src/foliage.ts";
test("meadow LOD keeps blade tips and shaded roots in place", () => {
  const low = grassClump(false),
    high = grassClump(true);
  assert.ok(high.index.count > low.index.count);
  for (let i = 0; i < 22; i++) {
    for (const j of [0, 1, 2]) {
      const a = i * 3 + j,
        b = i * 5 + (j === 2 ? 4 : j);
      assert.deepEqual(
        low.attributes.position.array.slice(3 * a, 3 * a + 3),
        high.attributes.position.array.slice(3 * b, 3 * b + 3),
      );
    }
    assert.ok(
      high.attributes.color.getY(5 * i) < high.attributes.color.getY(5 * i + 4),
    );
  }
});

test("tree shade is continuous at streaming boundaries and bounded under overlapping crowns", () => {
  const { map, plant } = canopyField();
  const { width, height, data } = map.image;
  const middle = (height / 2 - 48) * width + width / 2 + 48;
  plant(96, -96, 18);
  const first = data[middle];
  assert.ok(first > 0 && first < 255);
  assert.equal(first, data[middle - 1]);
  assert.equal(first, data[middle - width]);
  for (let j = 0; j < 30; j++) plant(96, -96, 18);
  assert.ok(data[middle] > first);
  assert.equal(data[middle + 8], 0);
  map.dispose();
});
test("the two conifer levels keep crown boundaries and colour gradients aligned", () => {
  const far = crownFan(2),
    near = crownFan(10);
  assert.ok(near.index.count > far.index.count);
  for (let row = 0; row <= 2; row++) {
    for (let col = 0; col < 5; col++) {
      const a = row * 5 + col,
        b = row * 25 + col;
      for (const axis of ["getX", "getY"])
        assert.equal(
          far.attributes.position[axis](a),
          near.attributes.position[axis](b),
        );
      assert.equal(far.attributes.uv.getY(a), near.attributes.uv.getY(b));
    }
  }
  for (const g of [near, far, willow()]) {
    assert.equal(g.attributes.color.count, g.attributes.position.count);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    g.dispose();
  }
});

test("distant fir image conserves the near mesh footprint at two triangles", () => {
  const g = crownCard();
  assert.equal(g.index.count, 6);
  for (const a of ["position", "uv", "color"])
    assert.equal(g.attributes[a].count, 4);
  for (const t of [g, crownFan(14)]) {
    t.computeBoundingBox();
    assert.equal(t.boundingBox.min.y, -0.5);
    assert.equal(t.boundingBox.max.y, 0.5);
  }
});
