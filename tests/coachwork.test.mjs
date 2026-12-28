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
  test(id + " body follows chassis dimensions", () => {
    const { body, light } = coachwork(id, new T.Texture());
    light(1, 2, 0.5);
    const b = new T.Box3().setFromObject(body);
    assert.ok(
      Math.abs(b.max.z - fleet[id].length) < 0.25 &&
        Math.abs(b.min.z + fleet[id].length) < 0.25,
    );
    for (const mesh of body.children)
      for (const attr of ["position", "normal"])
        assert.ok(mesh.geometry.attributes[attr].array.every(Number.isFinite));
  });
