import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { vehicleProbe } from "../src/probe.ts";
test("paint and glass share only complete probes and release on disable", () => {
  const car = new T.Group(),
    scene = new T.Scene();
  let target = null;
  const renderer = {
    coordinateSystem: T.WebGLCoordinateSystem,
    shadowMap: { needsUpdate: true },
    getRenderTarget: () => target,
    setRenderTarget: (t) => (target = t),
    render: () => assert.equal(car.visible, false),
  };
  const tick = vehicleProbe(renderer, scene, [car]);
  const a = new T.Texture(),
    b = new T.Texture();
  const paint = new T.MeshPhysicalMaterial({ envMap: a }),
    window = new T.MeshPhysicalMaterial({ envMap: b });
  const run = (t, size = 192) =>
    tick(paint, new Set([window]), car.position, t, size, 10);
  for (let i = 0; i < 5; i++) run(i * 100);
  assert.equal(window.envMap, b);
  run(500);
  assert.equal(window.envMap, paint.envMap);
  assert.ok(window.envMap.isCubeTexture);
  assert.equal(car.visible, true);
  assert.equal(renderer.shadowMap.needsUpdate, true);
  assert.equal(target, null);
  run(600, 0);
  assert.equal(window.envMap, b);
  assert.equal(paint.envMap, a);
});
