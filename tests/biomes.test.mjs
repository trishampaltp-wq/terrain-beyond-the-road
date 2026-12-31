import test from "node:test";
import assert from "node:assert/strict";
import { cedarStand } from "../src/cedar.ts";
import { stops, nearest, road, surface } from "../src/terrain.ts";
test("Cedar Hollow is reproducible and keeps all trail centres clear", () => {
  const trees = cedarStand();
  assert.deepEqual(trees, cedarStand());
  assert.ok(trees.length > 400);
  for (const t of trees) {
    assert.ok(nearest(t.x, t.z).dist >= 5.8);
    assert.equal(surface(t.x, t.z), t.y);
    assert.ok(t.h > t.root);
  }
});
test("Rustback Ridge has a continuous driveable bench with elevated walls", () => {
  assert.deepEqual(
    stops.slice(13, 15).map((s) => s.name),
    ["Cedar Hollow", "Rustback Ridge"],
  );
  let high = 0;
  for (let z = 1190; z < 1720; z++) {
    const x = road(z),
      y = surface(x, z);
    assert.ok(Math.abs(surface(road(z + 1), z + 1) - y) < 0.65);
    if (surface(x - 52, z) > y + 30) high++;
  }
  assert.ok(high > 200);
});

import { blocks } from "../src/basin.ts";
test("scanned formations stay embedded on the downslope and clear of the route", () => {
  assert.ok(blocks.some((b) => b.cliff && b.r > 5));
  for (const { x, y, z, r, h } of blocks) {
    assert.ok(nearest(x, z).dist >= r + 3.6);
    assert.ok(y + h * 0.94 > surface(x, z));
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      assert.ok(
        y < surface(x + 0.78 * r * Math.cos(a), z + 0.78 * r * Math.sin(a)),
      );
    }
  }
});
