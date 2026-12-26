import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { sites } from "../src/sites.ts";
import { branch } from "../src/terrain.ts";

test("Canyon crawls over the inside Timberline ledge on live wheel contacts", () => {
  const d = new Drive();
  d.configure("pickup");
  for (const a of sites)
    if (a.kind === 2)
      d.obstacles.add("rock", a.x, a.y, a.z, a.w * 0.5, a.h * 0.5, a.yaw);
  d.reset(-367, 1);
  d.low = true;
  d.locks = 1;
  let hits = 0,
    travel = 0;
  for (let i = 0; i < 3000 && d.body.position.z > -389; i++) {
    const p = d.body.position,
      aim = p.clone();
    aim.set(branch(p.z - 4, 1) - 0.65, p.y, p.z - 4);
    const turn = d.body.pointToLocalFrame(aim);
    d.step(d.speed < 2.3 ? 1 : 0, Math.min(1, Math.max(-1, -0.57 * turn.x)));
    for (const t of d.car.tyres) if (t.load > 0 && t.surface === "Rock") hits++;
    const [a, b] = d.car.wheelInfos;
    travel = Math.max(
      travel,
      Math.abs(a.suspensionLength - b.suspensionLength),
    );
    assert.ok(
      Number.isFinite(d.speed) &&
        d.body.quaternion.vmult(d.body.velocity).length() < 15,
    );
  }
  console.log({ hits, travel, z: d.body.position.z });
  assert.ok(hits > 0 && travel > 0.04 && d.body.position.z <= -389);
});
