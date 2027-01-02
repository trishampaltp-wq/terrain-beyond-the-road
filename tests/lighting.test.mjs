import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Cycle, daylight } from "../src/lighting.ts";
test("continuous 20 minute day, midnight wrap, dawn and manual beam overrides", () => {
  const c = new Cycle();
  assert.equal(c.label, "06:00 · AUTO LOW");
  assert.equal(c.elevation, 0);
  c.hour = 16;
  assert.equal(c.beam, 0);
  c.advance(1200);
  assert.equal(c.hour, 16);
  c.skip();
  c.skip();
  assert.equal(c.hour, 22);
  assert.equal(c.beam, 1);
  assert.equal(c.darkness, 1);
  c.advance(100);
  assert.equal(c.hour, 0);
  c.mode = 3;
  assert.equal(c.beam, 0);
  c.skip();
  assert.ok(c.darkness > 0 && c.darkness < 1);
  c.skip();
  assert.equal(c.darkness, 0);
  c.mode = 2;
  assert.equal(c.beam, 2);
});
test("high beams reach farther and both cones turn with the vehicle", () => {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2();
  const car = new T.Group(),
    c = new Cycle(),
    sun = new T.DirectionalLight();
  const render = daylight(scene, sun);
  c.hour = 22;
  const lamps = render(0, c, car);
  const distance = lamps[0].light.distance;
  c.mode = 2;
  car.rotation.y = Math.PI / 2;
  car.position.set(10, 2, 45);
  render(1, c, car);
  for (const { light } of lamps) {
    assert.ok(
      light.distance > distance &&
        light.target.position.x < car.position.x - 20,
    );
    assert.ok(light.intensity > 0);
    assert.ok(light.castShadow && light.shadow.autoUpdate);
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    light.shadow.updateMatrices(light);
    assert.equal(light.shadow.camera.far, light.distance);
    assert.ok(light.shadow.camera.near < 0.5);
  }
  c.mode = 3;
  render(2, c, car);
  assert.ok(
    lamps.every(
      ({ light }) => light.intensity === 0 && !light.shadow.autoUpdate,
    ),
  );
});

test("ten minutes each from sunrise to sunset and back", () => {
  const c = new Cycle();
  c.hour = 6;
  for (const hour of [12, 18, 0, 6]) {
    c.advance(300);
    assert.equal(c.hour, hour);
  }
});
