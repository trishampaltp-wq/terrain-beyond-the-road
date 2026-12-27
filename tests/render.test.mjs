import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { river } from "../src/river.ts";
import { road, waterY } from "../src/terrain.ts";
import { clock, tyrePositions } from "../src/lighting.ts";
import { shadowRig } from "../src/shadows.ts";

test("the ford emits a wake only when a moving wheel touches water", () => {
  const scene = new T.Scene(),
    water = river(scene);
  const { rings, waves } = scene.children[0].material.uniforms;
  const tyre = tyrePositions[0];
  tyre.set(road(-1130), waterY + 0.24, -1130);
  clock.value = 3;
  water.update(0);
  assert.ok(rings.value.every((r) => r.z < 0));
  water.update(3);
  assert.equal(rings.value[0].z, 3);
  clock.value += 0.5;
  tyre.y += 10;
  water.update(3);
  assert.equal(rings.value[1].z, -100);
  water.ripples = false;
  water.update(0);
  assert.equal(waves.value, 0);
});
test("changing cascades preserves terrain shader hooks and releases lights", () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    camera = new T.PerspectiveCamera();
  const material = new T.MeshStandardMaterial(),
    hook = () => {};
  material.onBeforeCompile = hook;
  scene.add(sun, new T.Mesh(new T.BoxGeometry(), material));
  const rig = shadowRig(scene, camera, sun);
  for (let i = 0; i < 3; i++) {
    rig.configure(1024, true);
    assert.equal(
      scene.children.filter((c) => c.isDirectionalLight && c.visible).length,
      3,
    );
    rig.update();
    rig.configure(512, false);
    assert.equal(scene.children.length, 2);
    assert.equal(material.onBeforeCompile, hook);
    assert.ok(sun.visible);
  }
});

test("one planar target follows desert pools, the river and frozen roads", () => {
  const scene = new T.Scene(),
    water = river(scene),
    plane = scene.children[0];
  const target = plane.getRenderTarget();
  for (const [z, kind] of [
    [2082, 1],
    [480, 1],
    [-1130, 0],
    [-2765, 2],
    [-2822, 2],
    [-3479, 2],
  ]) {
    water.update(0, z);
    assert.equal(plane.material.uniforms.kind.value, kind);
    assert.equal(plane.getRenderTarget(), target);
    assert.ok(
      plane.geometry.attributes.waterDepth.array.some((v) => v > 0.025),
    );
  }
  water.update(0, 0);
  assert.equal(plane.visible, false);
});

test("puddle impulses follow tyre rotation and stop at dry or frozen ground", () => {
  const scene = new T.Scene(),
    water = river(scene);
  const { flow, rings } = scene.children[0].material.uniforms;
  const w = tyrePositions[0],
    tyres = [{ omega: 4 }];
  w.set(road(2082), 3.45, 2082);
  clock.value = 20;
  water.update(0, 2082, tyres);
  const slow = flow.value[0].z;
  assert.ok(slow > 0);
  w.z -= 0.15;
  clock.value += 0.12;
  tyres[0].omega = 23;
  water.update(0, 2082, tyres);
  assert.ok(flow.value[1].z > slow && flow.value[1].y < 0);
  w.x += 30;
  clock.value += 0.12;
  water.update(9, 2082, tyres);
  w.set(road(-2760), 209, -2760);
  clock.value += 0.12;
  water.update(9, -2760, tyres);
  assert.equal(rings.value[2].z, -100);
});
