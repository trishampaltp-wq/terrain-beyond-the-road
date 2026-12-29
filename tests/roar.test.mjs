import { test } from "node:test";
import assert from "node:assert/strict";
import { loopSamples } from "../src/roar.ts";
test("Tempest loop crossfades into consecutive samples at native and resampled rates", () => {
  for (const rate of [44100, 48000]) {
    const data = Float32Array.from({ length: rate * 3 }, (_, i) =>
      Math.sin(i * 0.03),
    );
    const loop = loopSamples(data, rate, 0.28, 2.96);
    const offset = Math.round(rate * 0.28) + Math.round(0.105 * rate);
    assert.equal(loop[0], data[offset]);
    assert.equal(loop.at(-1), data[offset - 1]);
    assert.ok(loop.every(Number.isFinite));
  }
});
