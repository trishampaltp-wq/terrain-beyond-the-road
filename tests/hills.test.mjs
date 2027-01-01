import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { fleet, roster } from "../src/fleet.ts";
import { Body, Box, Vec3 } from "cannon-es";
function rig(size = 200) {
  const d = new Drive();
  d.world.removeBody(d.ground);
  d.world.addBody(
    new Body({
      shape: new Box(new Vec3(size, 1, size)),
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
    for (let angle = 35; angle <= 55; angle++) {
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

test("handbrake locks rear wheels only and releases into a rolling recovery", () => {
  const d = rig();
  d.configure("classic");
  d.locks = 2;
  for (let i = 0; i < 240; i++) d.step(0, 0, true);
  for (let i = 0; i < 480; i++) d.step(1, 0);
  for (let i = 0; i < 45; i++) d.step(0, 0.8, true);
  const [fl, fr, rl, rr] = d.car.tyres;
  console.log("drift", fl.omega, rl.omega, rl.slip, d.body.angularVelocity.y);
  assert.equal(rl.omega, 0);
  assert.equal(rr.omega, 0);
  assert.ok(fl.omega > 3 && fr.omega > 3 && Math.abs(rl.slip) > 0.85);
  assert.ok(Math.abs(d.body.angularVelocity.y) > 0.1);
  d.step(0.5, 0);
  assert.ok(rl.omega > 0 && rl.omega < fl.omega);
  for (let i = 1; i < 60; i++) d.step(0.5, 0);
  assert.ok(rl.omega > 1 && rr.omega > 1 && d.car.centerLocked);
});

test("sustained mixed climbs avoid limiter stalls and repeated shift hunting", () => {
  for (let id of roster)
    for (let deg of [20, 25, 28, 32]) {
      const d = rig(500);
      d.configure(id);
      d.low = true;
      d.locks = 2;
      for (let i = 0; i < 240; i++) d.step(0, 0, true);
      let start = d.body.position.z,
        a = (deg * Math.PI) / 180;
      d.car.sampleSurface = (x, z) =>
        ["Gravel", "Rock", "Grass", "Sand", "Snow", "Gravel"][
          Math.max(0, Math.floor((start - z) / 14)) % 6
        ];
      d.world.gravity.set(0, -9.81 * Math.cos(a), 9.81 * Math.sin(a));
      let gears = "1";
      for (let i = 0; i < 2400; i++) {
        d.step(1, 0, false);
        if (d.gear != gears.at(-1)) gears += d.gear;
      }

      assert.ok(start - d.body.position.z > 140, id + " stalled on " + deg);
      assert.ok(
        gears.length <= fleet[id].ratios.length + 3,
        id + " hunting on " + deg,
      );
    }
});
