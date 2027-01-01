import { test } from "node:test";
import assert from "node:assert/strict";
import { Soil } from "../src/soil.ts";
import { rutMap } from "../src/rutMap.ts";

test("rut depth survives tile edges, camera travel, save and clearing", () => {
  const soil = new Soil(),
    gpu = rutMap(soil);
  const mark = () => soil.press(-32, 64, "Dune", 5000, 5, 2, 0.1);
  mark();
  gpu.update(-32, 10);
  const sample = (tx, tz, i, j) => {
    const layer =
      gpu.index.image.data[tx + 32 + (tz + 128) * gpu.index.image.width];
    return gpu.relief.image.data[layer * 193 ** 2 + j * 193 + i];
  };
  const depth = sample(-1, 2, 0, 0);
  assert.ok(depth > 0);
  assert.equal(depth, sample(-2, 1, 192, 192));
  const saved = soil.encode();
  gpu.update(0, -3000);
  assert.equal(sample(-1, 2, 0, 0), 0);
  gpu.update(-32, 64);
  assert.equal(sample(-1, 2, 0, 0), depth);
  soil.restore("[]");
  gpu.update(-32, 64);
  assert.equal(sample(-1, 2, 0, 0), 0);
  soil.restore(saved);
  gpu.update(-32, 64);
  assert.ok(Math.abs(depth - sample(-1, 2, 0, 0)) <= 1);
});
test("more than 255 marked pages reload as the camera moves", () => {
  const soil = new Soil(),
    gpu = rutMap(soil);
  for (let z = 0; z < 20; z++)
    for (let x = 0; x < 20; x++)
      soil.press(32 * x + 3, 32 * z + 3, "Snow", 5000, 5, 2, 0.1);
  gpu.update(0, 0);
  const map = gpu.index.image.data;
  assert.equal(map.filter(Boolean).length, 255);
  assert.ok(map[32 + 128 * gpu.index.image.width]);
  gpu.update(610, 610);
  assert.ok(map[51 + 147 * gpu.index.image.width]);
});

test("loaded tyres deform each surface and upload beyond the old eastern boundary", () => {
  for (const type of [
    "Gravel",
    "Grass",
    "Ice",
    "Rock",
    "Snow",
    "Powder",
    "Sand",
    "Dune",
    "Ford",
  ]) {
    const soil = new Soil(),
      gpu = rutMap(soil);
    for (let i = 0; i < 12; i++)
      soil.press(1610, -620, type, 4800, 5, 0, 1 / 120);
    gpu.update(1610, -620);
    const slot = gpu.index.image.data[82 + 108 * gpu.index.image.width];
    assert.ok(soil.depth(1610, -620) > 0 && slot > 0, type);
    assert.ok(
      gpu.relief.image.data[slot * 193 ** 2 + 120 * 193 + 60] > 0,
      type,
    );
    gpu.index.dispose();
    gpu.relief.dispose();
  }
});
