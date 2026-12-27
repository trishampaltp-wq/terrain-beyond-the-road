import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { titanFrame } from "../src/titan.ts";
import { fleet } from "../src/fleet.ts";

test("Titan springs stay seated on tilted axles and fixed towers through full articulation", () => {
  const root = new Group(),
    wheels = Array.from({ length: 4 }, () => new Group());
  const update = titanFrame(root, wheels, () => {});
  root.position.set(63, 19, -140);
  root.rotation.set(0.18, -0.87, 0.27);
  const { halfTrack, base, travel, rest } = fleet.monster;
  for (const t of [-1, -0.4, 0, 0.4, 1]) {
    const hubs = wheels.map((w, i) => {
      const v = new Vector3(
        (i % 2 ? 1 : -1) * halfTrack,
        0.02 - rest + (i % 2 ? 1 : -1) * t * travel,
        ((i < 2 ? -1 : 1) * base) / 2,
      );
      w.position.copy(root.localToWorld(v.clone()));
      return v;
    });
    update(true);
    for (let i = 0; i < 4; i++) {
      const coil = root.getObjectByName("Coil" + i);
      const side = i % 2 ? 1 : -1,
        axle = i < 2 ? 0 : 2;
      const a = hubs[axle]
        .clone()
        .lerp(hubs[axle + 1], 0.5 + (side * 0.905) / (2 * halfTrack));
      const b = new Vector3(0.74 * side, 0.247, hubs[i].z * 0.87);
      const endpoint = (y) =>
        root.worldToLocal(coil.localToWorld(new Vector3(0, y, 0)));
      assert.ok(endpoint(-0.5).distanceTo(a) < 1e-6);
      assert.ok(endpoint(0.5).distanceTo(b) < 1e-6);
      assert.ok(Math.abs(a.x) + 0.136 < halfTrack - 0.36);
    }
  }
  update(false);
  assert.equal(root.getObjectByName("Titan four-link chassis").visible, false);
});
