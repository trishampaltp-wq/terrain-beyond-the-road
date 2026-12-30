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
    const layer = gpu.index.image.data[tx + 32 + (tz + 128) * 64];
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
  assert.ok(map[32 + 128 * 64]);
  gpu.update(610, 610);
  assert.ok(map[51 + 147 * 64]);
});
