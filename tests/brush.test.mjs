import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Brush } from "../src/brush.ts";
import { Drive } from "../src/drive.ts";
import { tyrePositions } from "../src/lighting.ts";
import { surface } from "../src/terrain.ts";
test("tyres roll loose debris and flatten grass before it springs back", () => {
  const brush = new Brush(),
    d = new Drive();
  const y = surface(0, 0);
  d.body.position.set(0, y + 0.7, 0);
  d.speed = 3;
  tyrePositions[0].set(0, y + 0.4, 0);
  const make = (stone) => {
    const m = new T.InstancedMesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial(),
      1,
    );
    m.setMatrixAt(
      0,
      new T.Matrix4().makeScale(0.1, 0.1, 0.1).setPosition(0.1, y, 0),
    );
    brush.register(m, stone);
    return m.instanceMatrix.array;
  };
  const grass = make(false),
    rock = make(true);
  for (let i = 0; i < 15; i++) brush.step(d, 1 / 120);
  assert.ok(grass[5] < 0.025 && Math.abs(rock[12] - 0.1) > 0.05);
  tyrePositions[0].y = -999;
  tyrePositions[0].x = 100;
  d.speed = 0;
  for (let i = 0; i < 700; i++) brush.step(d, 1 / 60);
  assert.equal(brush.moving.size, 0);
  assert.ok(Math.abs(grass[5] - 0.1) < 0.0001);
});
