import test from "node:test";
import assert from "node:assert/strict";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { aimRear } from "../src/mirrors.ts";
import { fleet } from "../src/fleet.ts";
test("rear cameras clear each body and follow bank, pitch and yaw", () => {
  const root = new Group(),
    camera = new PerspectiveCamera();
  root.position.set(80, 4, -330);
  root.rotation.set(0.42, -2, 0.15);
  for (const [id, spec] of Object.entries(fleet))
    for (const side of [-1, 0, 1]) {
      aimRear(camera, root, id, side);
      const pos = root.worldToLocal(camera.position.clone());
      const dir = camera
        .getWorldDirection(new Vector3())
        .applyQuaternion(root.quaternion.clone().invert());
      assert.ok(side ? pos.x * side > spec.halfTrack : pos.z > spec.length);
      assert.ok(dir.z > 0.97 && dir.y < 0 && dir.y > -0.15);
      assert.ok(side ? dir.x * side > 0.1 : Math.abs(dir.x) < 1e-6);
    }
});
