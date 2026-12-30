import test from "node:test";
import assert from "node:assert/strict";
import { treadLift } from "../src/chassis.ts";
test("rounded shoulders support a ledge but not a hollow", () => {
  for (const r of [0.39, 0.405, 0.43, 0.452, 0.61]) {
    assert.equal(treadLift(r, r * 0.41, -0.02, -0.03), 0);
    assert.equal(treadLift(r, r * 0.41, 0, 0.02), 0);
    assert.ok(treadLift(r, r * 0.41, 0.06, 0) > 0.04);
    assert.equal(treadLift(r, r * 0.41, 1, 1), r * 0.22);
  }
});

import { Drive } from "../src/drive.ts";
import { Heightfield } from "cannon-es";
test("a shoulder on a bank compresses the spring before the centre reaches it", () => {
  const d = new Drive(),
    w = d.car.wheelInfos[0],
    floor = d.ground;
  const heights = Array.from({ length: 41 }, () => Array(41).fill(0));
  floor.removeShape(floor.shapes[0]);
  floor.addShape(new Heightfield(heights, { elementSize: 0.05 }));
  floor.position.set(-1, 0, 1);
  floor.aabbNeedsUpdate = true;
  d.body.quaternion.set(0, 0, 0, 1);
  const mount = w.chassisConnectionPointLocal;
  d.body.position.set(
    -mount.x,
    w.radius + w.suspensionRestLength - 0.09 - mount.y,
    -mount.z,
  );
  w.suspensionLength = w.suspensionRestLength;
  d.car.castRay(w);
  assert.ok(w.isInContact);
  const baseline = w.suspensionLength;
  for (let i = 21; i <= 40; i++) heights[i].fill(0.04);
  floor.shapes[0].update();
  floor.shapes[0].updateMaxValue();
  d.car.castRay(w);
  assert.ok(w.isInContact);
  assert.ok(baseline - w.suspensionLength > 0.02);
  assert.ok(w.raycastResult.hitNormalWorld.x < -0.05);
});
