import test from "node:test";
import assert from "node:assert/strict";
import { debris, spray } from "../src/spray.ts";
import { Drive } from "../src/drive.ts";
import { Scene } from "three";
test("gravel bounces, snow drifts and sand is finer", () => {
  assert.ok(debris("Gravel").bounce > 0);
  assert.ok(debris("Snow").drag > debris("Sand").drag);
  assert.ok(debris("Sand").radius < debris("Gravel").radius);
  assert.equal(debris("Dune"), debris("Sand"));
  assert.equal(debris("Powder"), debris("Snow"));
  assert.equal(debris("Ice"), undefined);
});
test("loaded wheels throw material, airborne wheels stop, particles expire", () => {
  const d = new Drive(),
    step = spray(new Scene(), d);
  assert.equal(step(0.1), 0);
  for (let i = 0; i < 260; i++) d.step(1, 0, false);
  assert.ok(step(0.1) > 0);
  for (const t of d.car.tyres) t.load = 0;
  for (let i = 0; i < 15; i++) step(0.1);
  assert.equal(step(0.1), 0);
});
