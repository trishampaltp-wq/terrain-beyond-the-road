import test from "node:test";
import assert from "node:assert/strict";
import { Soil } from "../src/soil.ts";
import { Drive } from "../src/drive.ts";
function pass(s, load = 4800, spin = 0) {
  const soil = new Soil();
  for (let i = 0; i < 30; i++) soil.press(-3, 2020, s, load, 0, spin, 1 / 120);
  return soil.depth(-3, 2020);
}
test("bearing strength, load and excavation", () => {
  for (const s of ["Ice", "Rock", "Gravel"]) assert.equal(pass(s), 0);
  assert.ok(pass("Powder") > pass("Snow"));
  assert.ok(pass("Dune") > pass("Sand"));
  assert.ok(pass("Sand", 6500) > pass("Sand", 2500));
  assert.ok(pass("Dune", 4800, 6) > pass("Dune"));
  assert.equal(pass("Sand", 0), 0);
});
test("revisiting a rut compresses it further and restores to millimetre precision", () => {
  const soil = new Soil();
  const mark = () => soil.press(-0.07, -22.05, "Powder", 5000, 6, 1, 1 / 120);
  const first = mark();
  assert.ok(mark() > first);
  for (let i = 0; i < 600; i++) mark();
  const copy = new Soil();
  copy.restore(soil.encode());
  assert.ok(
    Math.abs(copy.depth(-0.07, -22.05) - soil.depth(-0.07, -22.05)) < 0.001,
  );
  assert.equal(copy.depth(0.6, -22.05), 0);
  assert.ok(copy.depth(-0.07, -22.05) < 0.19);
});
test("wheel contact settles into sand and survives travel", () => {
  const d = new Drive();
  d.reset(2100, 0);
  for (let i = 0; i < 300; i++) d.step(0, 0, true);
  assert.ok(d.car.tyres.every((t) => t.sink > 0.012));
  const p = d.car.wheelInfos[0].raycastResult.hitPointWorld.clone();
  const depth = d.car.soil.depth(p.x, p.z);
  d.reset(0, 0);
  d.reset(2100, 0);
  assert.equal(d.car.soil.depth(p.x, p.z), depth);
});

import * as T from "three";
import { detail } from "../src/detail.ts";
import { density } from "../src/soil.ts";
import { surface } from "../src/terrain.ts";
test("near field mesh follows wheel depths across streaming, reload and clear", () => {
  const soil = new Soil(),
    scene = new T.Scene();
  soil.press(-2, 2010, "Sand", 5000, 5, 1, 0.1);
  const copy = new Soil();
  copy.restore(soil.encode());
  const update = detail(
    scene,
    new T.MeshBasicMaterial(),
    copy,
    new T.Vector2(),
  );
  const y = () =>
    scene.children[0].geometry.attributes.position.getY(
      Math.floor(scene.children[0].geometry.attributes.position.count / 2),
    );
  update(0, -2000);
  update(-2, 2010);
  assert.ok(copy.depth(-2, 2010) > 0.01);
  assert.ok(Math.abs(y() - surface(-2, 2010) + copy.depth(-2, 2010)) < 0.0001);
  copy.restore("[]");
  update(-2, 2010);
  assert.ok(Math.abs(y() - surface(-2, 2010)) < 0.0001);
});
test("small terrain relief reaches wheel contacts and the rendered ground", () => {
  const soil = new Soil(),
    scene = new T.Scene();
  const update = detail(
    scene,
    new T.MeshBasicMaterial(),
    soil,
    new T.Vector2(),
  );
  update(0, 0);
  const index =
    Math.floor(scene.children[0].geometry.attributes.position.count / 2) + 1;
  const y = scene.children[0].geometry.attributes.position.getY(index);
  const x = 1 / density;
  assert.ok(Math.abs(soil.depth(x, 0, true)) > 1e-6);
  assert.ok(Math.abs(y - surface(x, 0) + soil.depth(x, 0, true)) < 0.0001);
  assert.equal(soil.depth(x, 0), 0);
});

test("local rut updates match a fresh mesh and upload only the changed strip", () => {
  const soil = new Soil(),
    scene = new T.Scene(),
    mat = new T.MeshBasicMaterial();
  const draw = detail(scene, mat, soil, new T.Vector2());
  draw(0, 0);
  for (let n = 0; n < 12; n++)
    soil.press(0.13, -0.24, "Dune", 5000, 5, 2, 0.01);
  draw(0, 0);
  const a = scene.children[0].geometry.attributes;
  assert.ok(a.position.updateRanges[0].count < a.position.array.length * 0.1);
  const other = new T.Scene();
  detail(other, mat, soil, new T.Vector2())(0, 0);
  const b = other.children[0].geometry.attributes;
  for (const name of ["position", "normal", "color"])
    assert.deepEqual(a[name].array, b[name].array);
  soil.restore("[]");
  draw(0, 0);
  assert.equal(a.position.updateRanges[0].count, a.position.array.length);
});

test("sliding tyres cut shallow gravel tracks", () => {
  const soil = new Soil();
  for (let i = 0; i < 10; i++) soil.press(0, 0, "Gravel", 4800, 8, 8, 1 / 120);
  assert.ok(soil.depth(0, 0) > 0.01 && soil.depth(0, 0) <= 0.022);
});

test("steering rotates tyre footprints and old gravel ruts cannot amplify grip", () => {
  const soil = new Soil();
  soil.press(0, 0, "Sand", 4800, 5, 0, 0.1, 1, 1, 0);
  assert.ok(soil.depth(1 / 6, 0) > soil.depth(0, 1 / 6));
  soil.press(2, 0, "Gravel", 4800, 8, 8, 0.1);
  const pack = soil.press(2, 0, "Gravel", 4800, 8, 0.001, 0.01);
  assert.ok(pack > 0 && pack <= 1);
});

test("rolling gravel settles without slip and wheelspin excavates deeper, within the crust", () => {
  const soil = new Soil();
  for (let i = 0; i < 35; i++) soil.press(0, 0, "Gravel", 4800, 6, 0, 1 / 120);
  const roll = soil.depth(0, 0);
  assert.ok(roll > 0.005 && roll < 0.014);
  for (let i = 0; i < 35; i++) soil.press(0, 0, "Gravel", 4800, 0, 5, 1 / 120);
  assert.ok(soil.depth(0, 0) > roll && soil.depth(0, 0) <= 0.022);
});
