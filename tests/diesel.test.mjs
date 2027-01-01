import { fleet, roster } from "../src/fleet.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { Diesel, torqueAt } from "../src/diesel.ts";
function run(e, shaft, pedal = 0, low = false, n = 360) {
  let force;
  while (n--) force = e.step(1 / 120, pedal, shaft, false, low, false, true);
  return force;
}
test("a downhill driveline back-drives the engine, cuts fuel and retards harder in low range", () => {
  const a = new Diesel(),
    b = new Diesel();
  const high = run(a, 8),
    low = run(b, 8, 0, true);
  assert.ok(high < 0 && low < high);
  assert.equal(a.fuelRate, 0);
  assert.equal(b.fuelRate, 0);
  assert.ok(b.rpm > a.rpm);
  assert.equal(run(a, 0), 0);
  assert.ok(a.rpm > 800 && a.rpm < 900 && a.fuelRate > 0);
});
test("turbo builds under load, automatic upshifts and downshifts, reverse changes force sign", () => {
  const e = new Diesel();
  assert.ok(torqueAt(2100) > torqueAt(4100));
  run(e, 28, 1);
  assert.ok(e.gear > 1 && e.boost > 0.4);
  run(e, 5);
  assert.equal(e.gear, 1);
  assert.ok(e.step(1 / 120, 1, -1, true, false, false, true) < 0);
});
test("flywheel inertia and overspeed fuel cut", () => {
  const e = new Diesel();
  run(e, 20, 1, false, 1);
  assert.ok(e.rpm < 1100);
  e.omega = (4600 * Math.PI) / 30;
  run(e, 32, 1, false, 1);
  assert.ok(e.cut);
  assert.equal(e.fuelRate, 0);
});

test("each gearbox reaches its own top gear and holds it under load", () => {
  for (const id of roster) {
    const spec = fleet[id],
      motor = new Diesel(spec);
    const top = spec.ratios.length - 1;
    assert.equal(top, id === "classic" || id === "briar" ? 5 : 6);
    for (let gear = 1; gear < top; gear++) {
      motor.omega = (spec.shiftAt * Math.PI) / 30;
      const shaft =
        ((spec.shiftAt + 50) * Math.PI) / 30 / spec.final / spec.ratios[gear];
      run(motor, shaft, 1, false, 80);
      assert.equal(motor.gear, gear + 1, id);
    }
    run(
      motor,
      (spec.shiftAt * Math.PI) / 30 / spec.final / spec.ratios[top],
      1,
      false,
      120,
    );
    assert.equal(motor.gear, top);
  }
});
