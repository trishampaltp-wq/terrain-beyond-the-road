import test from "node:test";
import assert from "node:assert/strict";
import { Scene, MeshBasicMaterial } from "three";
import { landscape } from "../src/stream.ts";
test("tile detail switches without resampling, losing edge coverage or replacing buffers", () => {
  const scene = new Scene();
  const update = landscape(scene, new MeshBasicMaterial());
  update(48, 48);
  const tile = scene.children.find(
    (m) =>
      m.geometry.attributes.position.getX(0) === 96 &&
      m.geometry.attributes.position.getZ(0) === 96,
  );
  const g = tile.geometry,
    indices = g.index,
    coarse = g.drawRange.count;
  assert.ok(coarse < indices.count / 2);
  assert.ok(
    indices.array.subarray(0, coarse).includes(g.attributes.position.count - 1),
  );
  update(80, 48);
  assert.equal(g.drawRange.count, indices.count);
  assert.equal(g.index, indices);
  const full = indices.array.slice();
  update(48, 48);
  assert.equal(g.drawRange.count, coarse);
  update(80, 48);
  assert.deepEqual(indices.array, full);
});
