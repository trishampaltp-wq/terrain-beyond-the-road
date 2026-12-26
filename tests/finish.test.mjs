import test from "node:test";
import assert from "node:assert/strict";
import { MeshPhysicalMaterial } from "three";
import { finishPaint } from "../src/finish.ts";
test("wheel loading controls surface pickup and fording removes the coating", () => {
  const m = new MeshPhysicalMaterial(),
    update = finishPaint([m]);
  const program = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  m.onBeforeCompile(program);
  const t = { surface: "Dune", slip: 0.2, load: 0 },
    d = { speed: 10, car: { tyres: [t] } };
  const drive = () => {
    for (let i = 0; i < 300; i++) update(d, 1 / 60);
  };
  drive();
  const dirt = program.uniforms.dirt;
  assert.equal(dirt.value, 0);
  t.load = 4000;
  drive();
  const sand = dirt.value;
  assert.ok(sand > 0 && sand < 1);
  t.surface = "Ford";
  drive();
  assert.ok(dirt.value < sand);
  assert.equal(program.uniforms.wetFilm.value, 1);
  t.surface = "Powder";
  drive();
  assert.ok(program.uniforms.wetFilm.value < 1);
  assert.ok(program.uniforms.film.value.b > 0.3);
});
