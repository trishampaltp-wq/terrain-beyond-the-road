import { alignShaft, alloyWheel } from "../src/sculpt.ts";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { assemble } from "../src/garage.ts";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { coachwork } from "../src/coachwork.ts";
import { fleet, roster } from "../src/fleet.ts";
import { readFileSync } from "node:fs";
test("garage exposes the five current vehicles", () => {
  const html = readFileSync("index.html", "utf8")
    .split('id="bodyChoice"')[1]
    .split("</select>")[0];
  assert.deepEqual(
    [...html.matchAll(/option value="([^"]+)"/g)].map((m) => m[1]),
    roster,
  );
  assert.deepEqual(roster, ["classic", "pickup", "briar", "atlas", "tempest"]);
});
for (const id of roster.slice(1))
  test(id + " body follows chassis dimensions", async () => {
    const { body, light, paintwork } =
      id === "pickup"
        ? coachwork(id, new T.Texture())
        : assemble(
            (
              await new GLTFLoader().parseAsync(
                Uint8Array.from(readFileSync("assets/fleet/" + id + ".glb"))
                  .buffer,
                "",
              )
            ).scene,
            new T.Texture(),
          );
    light(1, 2, 0.5);
    if (id === "tempest" || id === "pickup") {
      assert.equal(paintwork.clearcoat, 1);
      assert.ok(body.children.some((m) => m.material.transmission > 0));
      const wheel = alloyWheel(id, new T.Texture());
      const size = new T.Box3().setFromObject(wheel).getSize(new T.Vector3());
      assert.ok(Math.abs(size.y - 2 * fleet[id].radius) < 0.004);
      assert.ok(Math.abs(size.z - 2 * fleet[id].radius) < 0.004);
      assert.ok(wheel.getObjectByName("caliper"));
    }
    const b = new T.Box3().setFromObject(body);
    assert.ok(
      Math.abs(b.max.z - fleet[id].length) < 0.25 &&
        Math.abs(b.min.z + fleet[id].length) < 0.25,
    );
    for (const mesh of body.children)
      for (const attr of ["position", "normal"])
        assert.ok(mesh.geometry.attributes[attr].array.every(Number.isFinite));
  });

test("both prop shafts connect transfer case to moving differential", () => {
  const m = new T.Mesh(new T.CylinderGeometry(0.052, 0.052, 1, 12)),
    a = new T.Vector3(0, -0.135, 0);
  for (const sign of [-1, 1])
    for (const height of [-0.87, -0.4, -0.09]) {
      const b = new T.Vector3(0.09, height, sign * 1.725);
      alignShaft(m, a, b, new T.Vector3());
      for (const [y, target] of [
        [-0.5, a],
        [0.5, b],
      ])
        assert.ok(
          m.localToWorld(new T.Vector3(0, y, 0)).distanceTo(target) < 1e-6,
        );
    }
});
