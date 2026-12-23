import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
function run(d, n, ...args) {
  while (n--) d.step(...args);
}
test("settles on four springs and accelerates uphill", () => {
  const d = new Drive();
  run(d, 240, 0, 0, true);
  assert(
    d.car.wheelInfos.every((w) => w.isInContact && w.suspensionLength < 0.43),
  );
  run(d, 480, 1, 0);
  assert(d.speed > 8 && d.body.position.z < -15);
  run(d, 360, -1, 0);
  assert(d.speed < 0);
});
test("Ackermann, centering and recovery", () => {
  const d = new Drive();
  run(d, 240, 1, 1);
  const [l, r] = d.car.wheelInfos;
  assert(l.steering > r.steering && d.body.position.x < 0);
  run(d, 240, 0, 0, true);
  assert(Math.abs(d.steer) < 0.001 && Math.abs(d.speed) < 0.5);
  d.reset(0);
  assert.equal(d.body.position.x, 0);
});
