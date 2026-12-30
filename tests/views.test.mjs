import assert from "node:assert/strict";
import test from "node:test";
import { Group, PerspectiveCamera } from "three";
import { Drive, dt } from "../src/drive.ts";
import { Views, names } from "../src/views.ts";
function rig() {
  const d = new Drive(),
    g = new Group(),
    cam = new PerspectiveCamera(),
    views = new Views();
  function update() {
    g.position.copy(d.body.position);
    g.quaternion.copy(d.body.quaternion);
    views.update(cam, g, d, new Set(), dt);
  }
  return { d, g, cam, views, update };
}
test("15 cameras switch while moving without changing the vehicle state", () => {
  const { d, cam, views, update } = rig();
  assert.equal(names.length, 15);
  for (let n = 0; n < 3; n++)
    for (let i = 0; i < names.length; i++) {
      for (let j = 0; j < 6; j++) d.step(1, 0);
      const before = d.body.position.clone();
      views.set(i);
      update();
      assert.deepEqual(d.body.position, before);
      assert(
        [...cam.position.toArray(), ...cam.quaternion.toArray()].every(
          Number.isFinite,
        ),
      );
      assert(Math.abs(cam.quaternion.length() - 1) < 1e-6);
    }
  assert(d.speed > 4);
});
test("right-hand driver eye stays anchored while looking around; passenger sits opposite", () => {
  const { views, cam, update, g } = rig();
  views.set(1);
  update();
  const eye = cam.position.clone(),
    q = cam.quaternion.clone();
  views.drag(60, 20);
  update();
  assert(cam.position.equals(eye) && cam.quaternion.angleTo(q) > 0.1);
  views.set(2);
  update();
  assert(
    g.worldToLocal(eye).x > 0 && g.worldToLocal(cam.position.clone()).x < 0,
  );
});
test("a trunk behind the SUV shortens the chase camera boom", () => {
  const { d, cam, update } = rig();
  update();
  assert(cam.position.z > 6);
  d.obstacles.add("tree", 0, 2.6, 4, 0.4, 6);
  d.step(0, 0, true);
  update();
  assert(cam.position.z < 4 && cam.position.z > 2);
});

import { surface } from "../src/terrain.ts";
test("low orbit clears terrain and reverses pitch without dead travel", () => {
  const { d, cam, views, update, g } = rig();
  for (const z of [0, -1320, 2100, -2725]) {
    d.reset(z, z === -1320 ? 3 : 0);
    views.set(9);
    views.drag(0, 10000);
    for (let i = 0; i < 72; i++) {
      views.drag(17.45, 2);
      update();
      assert.ok(
        cam.position.y >= surface(cam.position.x, cam.position.z) + 0.399,
      );
      assert.ok(cam.position.distanceTo(g.position) > 5);
    }
    const pitch = views.pitch;
    views.drag(0, -2);
    assert.ok(views.pitch > pitch);
  }
});

test("centred inspection fits the wheel and console and resets on camera change", () => {
  const { cam, views, g, update } = rig();
  for (const aspect of [1280 / 853, 16 / 9]) {
    views.set(1);
    views.showcase = true;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    update();
    cam.updateMatrixWorld();
    for (const [x, y, z] of [
      [0.59, 0.625, -0.155],
      [-0.672, 0.644, -0.412],
      [0.016, 0.439, 0.087],
      [0, 0.79, -0.324],
    ]) {
      const point = g
        .localToWorld(cam.position.clone().set(x, y, z))
        .project(cam);
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && point.z < 1);
    }
    views.set(1);
    update();
    assert.equal(views.showcase, false);
    assert.equal(cam.fov, 76);
  }
});

test("orbit zoom and upward look are independent of ground clearance", () => {
  const { d, cam, views, g, update } = rig();
  d.reset(2100, 0);
  views.set(9);
  update();
  const start = cam.position.distanceTo(g.position);
  views.zoom(1250);
  for (let i = 0; i < 120; i++) update();
  assert.ok(cam.position.distanceTo(g.position) > start * 2);
  views.drag(0, 9999);
  update();
  assert.ok(cam.getWorldDirection(g.position.clone()).y > 0.99);
  assert.ok(cam.position.y > surface(cam.position.x, cam.position.z) + 0.39);
});
