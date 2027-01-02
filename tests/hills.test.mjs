import { road } from "../src/terrain.ts";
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

test("crawl interlock and drivetrain restoration", () => {
  const d = rig();
  d.setDrive("AWD");
  d.locks = 1;
  d.body.velocity.z = -3;
  assert.equal(d.setCrawl(true), false);
  d.body.velocity.setZero();
  assert.ok(d.setCrawl(true));
  assert.deepEqual([d.driveMode, d.low, d.locks], ["4WD", true, 2]);
  d.step(0, 0);
  const force = d.engine.wheelForce(100, true);
  d.setCrawl(false);
  d.step(0, 0);
  assert.deepEqual([d.driveMode, d.low, d.locks], ["AWD", false, 1]);
  assert.ok(Math.abs(force / d.engine.wheelForce(100, true) - 1.55) < 1e-6);
});
test("crawl climbs, descends, stops and reverses with all five vehicles", () => {
  for (const id of roster)
    for (const [deg, mat] of [
      [0, "Gravel"],
      [42, "Gravel"],
      [30, "Snow"],
      [24, "Sand"],
      [8, "Ice"],
      [-25, "Rock"],
      [20, "Grass"],
      [15, "Powder"],
      [12, "Dune"],
      [12, "Ford"],
    ]) {
      const d = rig();
      d.configure(id);
      d.car.sampleSurface = () => mat;
      for (let i = 0; i < 240; i++) d.step(0, 0, true);
      d.setCrawl(true);
      const start = d.body.position.z,
        a = (deg * Math.PI) / 180;
      d.world.gravity.set(0, -9.81 * Math.cos(a), 9.81 * Math.sin(a));
      let max = 0;
      for (let i = 0; i < 960; i++) {
        d.step(1, 0, false);
        max = Math.max(max, d.speed);
      }
      const end = d.body.position.z;
      assert.equal(d.gear, 1);
      assert.ok(
        start - end > 5 && max < 2.25,
        id + " " + mat + " " + (start - end) + " " + max,
      );
      for (let i = 0; i < 360; i++) d.step(0, 0, false);
      assert.ok(Math.abs(d.speed) < 0.07, id + " " + mat + " " + d.speed);
      if (!deg) {
        for (let i = 0; i < 480; i++) d.step(-1, 0);
        assert.equal(d.gear, -1);
        assert.ok(d.speed < -0.65 && d.speed > -1.35);
      }
    }
});
test("crawl negotiates the first Snowline switchback and last ice band", () => {
  for (const id of roster)
    for (const station of [2900, 3464]) {
      const d = new Drive();
      d.configure(id);
      d.reset(-station, 0);
      d.setCrawl(true);
      let k = station;
      for (let i = 0; i < 8500 && k < station + 40; i++) {
        const p = d.body.position,
          dist = (s) => Math.hypot(p.x - road(-s), p.z + s);
        while (k < station + 40 && dist(k + 1) < dist(k)) k++;
        let j = k;
        while (dist(j) < 5.5) j++;
        const target = p.clone();
        target.set(road(-j), p.y, -j);
        d.step(
          1,
          Math.max(-1, Math.min(1, -d.body.pointToLocalFrame(target).x * 0.46)),
        );
        assert.ok(dist(k) < 3, id + " " + k + " " + dist(k));
      }
      assert.equal(k, station + 40, id + " " + station);
    }
});

test("powered crawl starts on every surface at 75 degrees but cannot drive up 76", () => {
  for (const id of roster)
    for (const surface of [
      "Gravel",
      "Grass",
      "Rock",
      "Ford",
      "Ice",
      "Dune",
      "Sand",
      "Powder",
      "Snow",
    ])
      for (const degrees of [75, 76]) {
        const d = rig();
        d.configure(id);
        d.car.sampleSurface = () => surface;
        for (let i = 0; i < 240; i++) d.step(0, 0, true);
        d.setCrawl(true);
        const start = d.body.position.z,
          angle = (degrees * Math.PI) / 180;
        d.world.gravity.set(0, -9.81 * Math.cos(angle), 9.81 * Math.sin(angle));
        for (let i = 0; i < 480; i++) d.step(1, 0);
        const distance = start - d.body.position.z;
        assert.ok(
          degrees === 75 ? distance > 1.5 : distance <= 0,
          [id, surface, degrees, distance].join(" "),
        );
      }
});
