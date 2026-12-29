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
for (const id of [
  "classic",
  "pickup",
  "monster",
  "briar",
  "atlas",
  "tempest",
]) {
  test(
    id + " carries static weight, shifts, coasts, brakes and reverses",
    () => {
      const d = rig();
      d.configure(id);
      const run = (n, p, park = false) => {
        while (n--) d.step(p, 0, park);
      };
      run(300, 0, true);
      const load = d.car.tyres.reduce((a, t) => a + t.load, 0);
      assert.ok(Math.abs(load / (fleet[id].mass * 9.81) - 1) < 0.02);
      run(540, 1);
      const speed = d.speed;
      console.log(id, speed, d.engine.rpm, d.gear);
      assert.ok(speed > 10 && d.gear >= 2 && d.rpm < 4800);
      run(120, 0);
      assert.ok(d.speed < speed && d.engine.drag > 0);
      run(600, -1);
      assert.ok(d.speed < 0 && d.gear === -1);
      d.reset(0);
      assert.equal(d.engine.spec, fleet[id]);
      assert.equal(d.speed, 0);
    },
  );
}
test("switching body replaces one collider and retains ruts", () => {
  const d = new Drive();
  const soil = d.car.soil;
  for (const id of ["pickup", "monster", "classic", "summit"]) {
    d.configure(id);
    assert.equal(d.body.shapes.length, 1);
    assert.equal(d.car.soil, soil);
    assert.equal(d.car.wheelInfos[0].radius, fleet[id].radius);
    assert.equal(d.body.mass, fleet[id].mass);
  }
});

import { branch } from "../src/terrain.ts";
for (const id of ["pickup", "monster"]) {
  test(
    id +
      " handles a low-range climb and returns to the same truck after recovery",
    () => {
      const d = new Drive();
      d.configure(id);
      d.low = true;
      d.locks = 1;
      d.reset(-1320, 3);
      for (let i = 0; i < 5400 && d.body.position.z > -1420; i++) {
        const p = d.body.position,
          aim = p.clone();
        aim.set(branch(p.z - 5, 3), p.y, p.z - 5);
        const local = d.body.pointToLocalFrame(aim);
        d.step(
          d.speed < 3.8 ? 1 : 0,
          Math.max(-1, Math.min(1, -local.x * 0.45)),
        );
      }
      assert.ok(d.body.position.z <= -1420);
      d.reset();
      assert.equal(d.vehicle, id);
      assert.equal(d.engine.spec, fleet[id]);
    },
  );
}

test("Titan absorbs a metre drop and settles without a second bounce", () => {
  const d = rig();
  d.configure("monster");
  const step = () => d.step(0, 0, true);
  for (let i = 0; i < 400; i++) step();
  const rest = d.body.position.y;
  d.body.position.y += 1;
  let peak = 0,
    bottom = 0,
    rebound = 0;
  for (let i = 0; i < 480; i++) {
    step();
    const displacement = d.body.position.y - rest;
    bottom = Math.min(bottom, displacement);
    if (bottom < -0.05) rebound = Math.max(rebound, displacement);
    peak = Math.max(peak, ...d.car.tyres.map((t) => t.load));
    if (i >= 130) assert.ok(Math.abs(displacement) < 0.02);
  }
  assert.ok(bottom < -0.2 && bottom > -0.3 && rebound < 0.012 && peak < 39000);
});
test("Titan turbo loses boost when fuel runs out even at full pedal", () => {
  const d = rig();
  d.configure("monster");
  d.engine.omega = 240;
  d.engine.boost = 0.6;
  d.engine.step(1 / 120, 1, 0, false, false, true, false);
  assert.ok(d.engine.boost < 0.6);
});

for (const id of Object.keys(fleet))
  test(id + " meters rebound from full compression over a ledge", () => {
    const d = rig();
    d.configure(id);
    d.body.position.y += 50;
    const w = d.car.wheelInfos[0],
      travel = w.maxSuspensionTravel;
    w.suspensionLength = w.suspensionRestLength - travel;
    for (let i = 1; i <= 180; i++) {
      const before = w.suspensionLength;
      d.step(0, 0, true);
      const remaining = (w.suspensionRestLength - w.suspensionLength) / travel;
      assert.ok(
        w.suspensionLength >= before &&
          w.suspensionLength - before <= (travel * 2.01) / 120 &&
          remaining >= 0,
      );
      if (i === 24) assert.ok(remaining > 0.55 && remaining < 0.8);
      if (i === 180) assert.ok(remaining < 0.01);
    }
  });

test("downhill overrun cuts fuel and low range multiplies braking at matched rpm", () => {
  for (const id of Object.keys(fleet)) {
    const probe = (low) => {
      const d = rig();
      d.configure(id);
      const engine = d.engine;
      engine.omega = 260;
      const shaft = 280 / (15 * fleet[id].final * (low ? fleet[id].crawl : 1));
      let force = 0;
      for (let tick = 0; tick < 120; tick++)
        force = engine.step(1 / 120, 0, shaft, false, low, false, true);
      assert.equal(engine.fuelRate, 0);
      assert.ok(force < 0);
      return -force;
    };
    assert.ok(probe(true) > probe(false) * 1.9);
  }
});

for (const id of Object.keys(fleet))
  test(
    id + " decouples the crank on downshift and progressively reconnects",
    () => {
      const d = rig();
      d.configure(id);
      const e = d.engine;
      e.gear = 2;
      e.omega = 145;
      const tick = () =>
        e.step(1 / 120, 0.4, 16 / fleet[id].final, false, false, false, true);
      tick();
      assert.equal(e.gear, 1);
      assert.equal(Math.abs(e.coupling), 0);
      tick();
      assert.ok(Math.abs(e.coupling) < fleet[id].torque * 0.04);
      for (let i = 0; i < 24; i++) tick();
      assert.equal(e.shift, 0);
      assert.ok(Math.abs(e.coupling) > 5);
    },
  );

test("active vehicles settle at separate idle speeds and respect their governors", () => {
  const speeds = new Set();
  for (const id of ["classic", "pickup", "briar", "atlas", "tempest"]) {
    const d = rig();
    d.configure(id);
    const motor = d.engine;
    for (let i = 0; i < 360; i++)
      motor.step(1 / 120, 0, 0, false, false, true, true);
    assert.ok(Math.abs(motor.rpm - fleet[id].idle) < 25);
    speeds.add(Math.round(motor.rpm));
    for (let i = 0; i < 480; i++)
      motor.step(1 / 120, 1, 0, false, false, true, true);
    assert.ok(
      motor.rpm > fleet[id].governor - 350 &&
        motor.rpm < fleet[id].governor + 100,
    );
  }
  assert.equal(speeds.size, 5);
});

for (const id of ["classic", "pickup", "atlas", "briar", "tempest"]) {
  test(
    id + " holds reverse through braking and avoids repeated fuel cuts",
    () => {
      const d = rig();
      d.configure(id);
      for (let i = 0; i < 1300; i++) {
        d.step(-1, 0);
        assert.equal(d.gear, -1);
        assert.equal(d.engine.cut, false);
      }
      assert.ok(d.speed < -5);
      d.step(1, 0);
      assert.equal(d.gear, -1);
      assert.equal(d.throttle, 0);
      for (let i = 0; i < 350; i++) {
        d.step(0, 0, true);
        assert.equal(d.gear, -1);
      }
      assert.ok(Math.abs(d.speed) < 0.14);
      d.step(0, 0);
      assert.equal(d.gear, -1);
      for (let i = 0; i < 240; i++) d.step(1, 0);
      assert.ok(d.gear > 0 && d.speed > 0);
    },
  );
}
