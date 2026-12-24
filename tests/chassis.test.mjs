import test from "node:test";
import assert from "node:assert/strict";
import { Body, Box, Vec3 } from "cannon-es";
import { Drive } from "../src/drive.ts";
function advance(d, n, ...input) {
  while (n--) d.step(...input);
}
function rig() {
  const d = new Drive();
  d.world.removeBody(d.world.bodies.find((b) => b.mass === 0));
  const floor = new Body({
    shape: new Box(new Vec3(100, 1, 100)),
    position: new Vec3(0, -1, 0),
  });
  d.world.addBody(floor);
  d.car.sampleSurface = () => "Gravel";
  advance(d, 300, 0, 0, true);
  return d;
}
const loads = (d) => d.car.tyres.map((t) => Math.round(t.load));
test("static corner loads, acceleration squat and brake dive", () => {
  const d = rig();
  assert(Math.abs(loads(d).reduce((a, b) => a + b) - 1950 * 9.81) < 100);
  advance(d, 140, 1, 0);
  const [front, , rear] = loads(d);
  assert(rear > front + 1000);
  advance(d, 42, -1, 0);
  const [f, , r] = loads(d);
  assert(f > r + 1000);
  console.log(
    "front/rear N per wheel under power",
    front,
    rear,
    "braking",
    f,
    r,
  );
});
test("one wheel on a 14 cm step articulates and settles", () => {
  const d = rig();
  const pad = new Body({
    shape: new Box(new Vec3(0.35, 0.07, 0.4)),
    position: new Vec3(-0.84, 0.07, -1.18),
  });
  d.world.addBody(pad);
  advance(d, 1, 0, 0, true);
  const [l, r] = d.car.wheelInfos;
  assert(r.suspensionLength - l.suspensionLength > 0.12);
  advance(d, 240, 0, 0, true);
  assert(r.suspensionLength - l.suspensionLength > 0.02);
  assert(
    Math.abs(d.body.velocity.y) < 0.015 &&
      Math.abs(d.body.angularVelocity.z) < 0.015,
  );
  d.world.removeBody(pad);
  advance(d, 240, 0, 0, true);
  assert(Math.abs(l.suspensionLength - r.suspensionLength) < 0.004);
});
test("turning left loads outside tyres without exceeding friction circle", () => {
  const d = rig();
  advance(d, 186, 1, 0);
  advance(d, 86, 0.4, 0.68);
  const [l, r, lr, rr] = loads(d);
  assert(r + rr > l + lr + 1000);
  for (const t of d.car.tyres) assert(Math.hypot(t.fx, t.fy) <= t.grip + 0.001);
});
test("loose surface increases wheelspin and reduces acceleration", () => {
  const drive = (loose) => {
    const d = rig();
    d.low = true;
    d.four = false;
    d.car.sampleSurface = () => (loose ? "Grass" : "Gravel");
    advance(d, 100, 1, 0);
    return [d.speed, d.car.tyres[2].slip];
  };
  const [a, b] = drive(false),
    [c, e] = drive(true);
  console.log("firm/loose m/s", a, c, "slip", b, e);
  assert(a > c && e > b);
});
test("high speed limits steering and release recentres", () => {
  const d = rig();
  advance(d, 90, 0, 1, true);
  const lock = d.steer;
  d.reset(0);
  d.body.velocity.z = -22;
  advance(d, 60, 1, 1);
  assert(d.steer < lock * 0.35);
  advance(d, 80, 1, 0);
  assert(Math.abs(d.steer) < 0.002);
});
for (const kind of ["rock", "tree"])
  test(kind + " stops a direct impact and streams out after recovery", () => {
    const d = rig();
    d.obstacles.add(
      kind,
      0,
      kind === "tree" ? 2 : 0,
      -12,
      kind === "tree" ? 0.17 : 1.2,
      kind === "tree" ? 5 : 1.4,
    );
    let impact = false;
    d.body.addEventListener("collide", (e) => {
      if (e.body === Array.from(d.obstacles.active.values())[0]) impact = true;
    });
    for (let i = 0; i < 480 && !impact; i++) d.step(1, 0);
    advance(d, 24, 1, 0);
    assert(impact && d.body.position.z > -12 && Math.abs(d.speed) < 1);
    d.reset(-70);
    d.step(0, 0);
    assert.equal(d.obstacles.active.size, 0);
    d.reset(0);
    d.step(0, 0);
    assert.equal(d.obstacles.active.size, 1);
  });
test("a small rock compresses only the tyre directly over it", () => {
  const d = rig();
  d.obstacles.add("rock", -0.84, -0.08, -1.18, 0.38, 0.22);
  advance(d, 1, 0, 0, true);
  const [l, r] = d.car.wheelInfos;
  assert(r.suspensionLength - l.suspensionLength > 0.1);
});
test("short steering taps are gentle and countersteering crosses centre quickly", () => {
  const d = rig();
  advance(d, 12, 0, 1, true);
  assert(d.steer > 0.05 && d.steer < 0.16);
  assert.equal(d.wheelAngle, d.steer * 15);
  advance(d, 90, 0, 1, true);
  assert(d.steer > 0.53);
  advance(d, 35, 0, -1, true);
  assert(d.steer < 0);
  advance(d, 100, 0, 0, true);
  assert(Math.abs(d.wheelAngle) < 0.01);
});
test("braking and coasting differ by contact material", () => {
  const stop = {},
    coast = {};
  for (const name of ["Gravel", "Ice", "Snow", "Sand", "Powder", "Dune"]) {
    for (const brake of [true, false]) {
      const d = rig();
      d.car.sampleSurface = () => name;
      d.body.velocity.z = -10;
      d.car.tyres.forEach((t) => (t.omega = 10 / 0.405));
      for (let i = 0; i < (brake ? 1800 : 120); i++) {
        d.step(brake ? -1 : 0, 0);
        if (d.speed < 0.45) break;
      }
      if (brake) {
        assert(d.speed < 0.45);
        stop[name] = Number((-d.body.position.z).toFixed(2));
      } else coast[name] = d.speed;
    }
  }
  console.log("Stopping distance from 10 m/s (m)", stop);
  assert(stop.Ice > stop.Snow * 2 && stop.Snow > stop.Gravel);
  assert(coast.Dune < coast.Sand && coast.Sand < coast.Gravel);
  assert(coast.Powder < coast.Snow);
});
test("split traction allows different forces on each side of the axle", () => {
  const d = rig();
  d.car.sampleSurface = (x) => (x < 0 ? "Ice" : "Gravel");
  advance(d, 50, 1, 0);
  const [a, b] = d.car.tyres;
  assert.equal(a.surface, "Ice");
  assert(a.grip < b.grip * 0.35 && a.slip > b.slip);
});
test("AWD shifts torque away from a slipping rear axle", () => {
  const d = rig();
  d.setDrive("AWD");
  d.car.sampleSurface = (x, z) => (z > 0 ? "Ice" : "Gravel");
  advance(d, 45, 1, 0);
  assert(d.frontShare > 0.6);
  assert(d.car.wheelInfos[0].engineForce > d.car.wheelInfos[2].engineForce);
  d.setDrive("RWD");
  d.step(1, 0);
  assert.equal(d.car.wheelInfos[0].engineForce, 0);
});
test("rear lock couples just the rear axle; both locks couple both axles", () => {
  const d = rig();
  d.car.sampleSurface = (x) => (x < 0 ? "Ice" : "Gravel");
  d.locks = 1;
  advance(d, 40, 1, 0);
  const [fl, fr, rl, rr] = d.car.tyres;
  assert(Math.abs(fl.omega - fr.omega) > 0.1);
  assert.equal(rl.omega, rr.omega);
  d.locks = 2;
  advance(d, 20, 1, 0);
  assert.equal(fl.omega, fr.omega);
  assert.equal(rl.omega, rr.omega);
  assert(Math.abs(fl.omega - rl.omega) < 1e-7);
  d.setDrive("RWD");
  assert.equal(d.locks, 1);
});
test("low range multiplies first gear tractive effort by 2.3", () => {
  const d = rig();
  const high = d.engine.wheelForce(250, false);
  const low = d.engine.wheelForce(250, true);
  assert(Math.abs(low / high - 2.3) < 0.01);
});

test("unloaded shocks extend progressively and recover without overshoot", () => {
  const d = rig(),
    w = d.car.wheelInfos[0],
    start = w.suspensionLength;
  d.body.position.y += 6;
  advance(d, 1, 0, 0, false);
  assert.ok(w.suspensionLength > start && w.suspensionLength < start + 0.015);
  assert.equal(d.car.tyres[0].load, 0);
  advance(d, 14, 0, 0, false);
  assert.ok(
    w.suspensionLength > start + 0.04 &&
      w.suspensionLength < w.suspensionRestLength - 0.01,
  );
  advance(d, 65, 0, 0, false);
  assert.ok(
    w.suspensionLength <= w.suspensionRestLength &&
      w.suspensionLength > w.suspensionRestLength - 0.003,
  );
});

test("gravity on a descent drives the crank without service brakes", () => {
  const d = rig();
  // Resolve gravity into slope coordinates on a six percent grade.
  d.world.gravity.set(0, -9.792, -0.588);
  d.body.velocity.z = -6;
  for (const t of d.car.tyres) t.omega = 6 / 0.405;
  advance(d, 120, 0, 0, false);
  assert.ok(d.engine.drag > 10 && d.rpm > 1200);
  assert.equal(d.engine.fuelRate, 0);
  assert.ok(d.car.wheelInfos.every((w) => w.brake === 0 && w.engineForce < 0));
  assert.ok(d.speed < 6);
});
