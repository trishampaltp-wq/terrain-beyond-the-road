import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { surface } from "../src/terrain.ts";
test("Red Canyon at 969 m: climb a 49 cm boulder from rest in locked high range", () => {
  const x = 3.1943963629317578,
    z = 1128.8904116996055;
  for (const offset of [-0.1, 0, 0.1]) {
    const d = new Drive();
    d.obstacles.add(
      "rock",
      x,
      6.913730169436216,
      z,
      0.6333626705461735,
      0.49429313254174634,
      3.268960907714889,
    );
    d.configure("classic");
    d.reset(z + 2.12, 0);
    const b = d.body;
    b.position.x = x + 0.84 + offset;
    b.position.y = surface(b.position.x, b.position.z) + 0.89;
    b.quaternion.setFromEuler(0, 0, 0);
    d.locks = 2;
    d.low = false;
    for (let i = 0; i < 240; i++) d.step(0, 0, true);
    let front = false,
      rear = false;
    for (let i = 0; i < 960 && b.position.z > z - 4; i++) {
      d.step(1, 0);
      front ||= d.car.tyres[0].surface === "Rock";
      rear ||= d.car.tyres[2].surface === "Rock";
    }
    assert.ok(
      front && rear && b.position.z < z - 4,
      JSON.stringify({ offset, front, rear, z: b.position.z }),
    );
  }
});
