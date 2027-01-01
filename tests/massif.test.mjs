import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { height, silkRoute, noise } from "../src/terrain.ts";
import { massif } from "../src/massif.ts";
import { ledges, rangeLight } from "../src/rangeLight.ts";
import { sunVector } from "../src/lighting.ts";
test("Silk Pass rises 1000 metres from the lower junction and has deep flank relief", () => {
  const altitude = (m) => {
    const p = silkRoute.sample(m);
    return height(p.x, -p.s);
  };
  assert.ok(Math.abs(altitude(silkRoute.summit) - altitude(0) - 1000) < 0.05);
  assert.equal(silkRoute.bends.length, 33);
  for (const m of silkRoute.bends) {
    const a = silkRoute.sample(m - 55),
      b = silkRoute.sample(m),
      c = silkRoute.sample(m + 55);
    assert.ok((b.x - a.x) * (c.x - b.x) + (b.s - a.s) * (c.s - b.s) < 0);
  }
  let min = Infinity,
    max = -Infinity;
  for (let z = -300; z >= -990; z -= 4) {
    const v = massif(390, z, noise);
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  assert.ok(max - min > 70);
});
test("range shadows follow sun and refresh on tile exchange", () => {
  const scene = new T.Scene();
  ledges(scene, new T.MeshStandardMaterial());
  assert.ok(scene.children.length > 1);
  const r = rangeLight(scene);
  let calls = 0;
  const renderer = {
    shadowMap: { enabled: true, needsUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget() {},
    render(s) {
      assert.ok(s.children.length > 1);
      calls++;
    },
  };
  const old = sunVector.clone();
  try {
    r.draw(renderer, -408);
    const m = r.uniforms.ridgeProjection.value.clone();
    r.draw(renderer, -408);
    assert.equal(calls, 1);
    sunVector.x += 30;
    r.draw(renderer, -408);
    assert.equal(calls, 2);
    assert.ok(!m.equals(r.uniforms.ridgeProjection.value));
    r.invalidate();
    r.draw(renderer, -408);
    assert.equal(calls, 3);
    assert.ok(renderer.shadowMap.needsUpdate);
    r.draw(renderer, 2100);
    assert.equal(r.uniforms.ridgeOn.value, 0);
  } finally {
    sunVector.copy(old);
  }
});
