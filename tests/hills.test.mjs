import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { fleet } from "../src/fleet.ts";
import { Body, Box, Vec3 } from "cannon-es";
function rig() {
  const d = new Drive();
  d.world.removeBody(d.ground);
  d.world.addBody(
    new Body({
      shape: new Box(new Vec3(200, 1, 200)),
      position: new Vec3(0, -1, 0),
    }),
  );
  d.car.sampleSurface = () => "Gravel";
  return d;
}

test("locked low-range gravel starts produce distinct climbing envelopes", () => {
  const grades = [];
  for (const id of ["briar", "atlas", "classic", "pickup", "tempest"]) {
    let best = 0;
    for (let angle = 35; angle <= 45; angle++) {
      const d = rig();
      d.configure(id);
      d.low = true;
      d.locks = 2;
      for (let i = 0; i < 240; i++) d.step(0, 0, true);
      const a = (angle * Math.PI) / 180;
      d.world.gravity.set(0, -9.81 * Math.cos(a), 9.81 * Math.sin(a));
      const z = d.body.position.z;
      for (let i = 0; i < 480; i++) d.step(1, 0, false);

      assert.ok(Number.isFinite(d.body.position.z));
      if (z - d.body.position.z >= 2) best = angle;
    }
    grades.push(best);
  }
  console.log("Gravel hill starts, degrees", grades);
  assert.ok(grades.every((n, i) => n >= 35 && (!i || n > grades[i - 1])));
});
