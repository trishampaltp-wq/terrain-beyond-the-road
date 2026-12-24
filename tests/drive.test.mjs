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
import { road } from "../src/drive.ts";
import { Scene } from "three";
import { land } from "../src/land.ts";
test("complete the 680 m route with a lookahead driver", () => {
  const d = new Drive();
  // Only skip painting textures. Generate the same seeded prop positions as the browser.
  const ctx = {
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
  assert(d.obstacles.cells.size > 100);
  let contacts = 0;
  d.body.addEventListener("collide", () => contacts++);
  run(d, 180, 0, 0, true);
  let deviation = 0;
  for (let n = 0; n < 18000 && d.body.position.z > -680; n++) {
    const p = d.body.position;
    const aim = p.clone();
    aim.set(road(p.z - 6), p.y, p.z - 6);
    const local = d.body.pointToLocalFrame(aim);
    d.step(d.speed < 7 ? 1 : 0, Math.max(-1, Math.min(1, -local.x * 0.36)));
    deviation = Math.max(deviation, Math.abs(p.x - road(p.z)));
  }
  assert.equal(contacts, 0);
  assert(
    d.body.position.z <= -680 && deviation < 3.5,
    "end z " + d.body.position.z + " deviation " + deviation,
  );
});
