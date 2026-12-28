import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { sleeve } from "../src/sleeve.ts";
test("sleeve joints follow articulated arm positions and preserve normalized skin weights", () => {
  const root = new T.Group(),
    pose = sleeve(root, new T.MeshStandardMaterial()),
    mesh = root.children[0];
  const w = mesh.geometry.attributes.skinWeight;
  for (let i = 0; i < w.count; i++)
    assert.ok(Math.abs(w.getX(i) + w.getY(i) - 1) < 1e-6);
  for (const side of [-1, 1]) {
    const a = new T.Vector3(0.38 + side * 0.17, 0.82, 0.3),
      b = a.clone().add(new T.Vector3(0, -0.31, 0)),
      c = b.clone().add(new T.Vector3(0.171 * side, 0, -0.228));
    pose(a, b, c);
    root.updateMatrixWorld(true);
    mesh.skeleton.bones.forEach((bone, i) =>
      assert.ok(
        bone.getWorldPosition(new T.Vector3()).distanceTo([a, b, c][i]) < 1e-6,
      ),
    );
  }
});
