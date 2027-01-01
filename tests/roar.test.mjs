import { test } from "node:test";
import assert from "node:assert/strict";
import { loopSamples, roarPitch } from "../src/roar.ts";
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

test("Tempest pitch rises exponentially past shift speed and falls with RPM", () => {
  assert.equal(roarPitch(700), 1);
  assert.equal(roarPitch(4400), roarPitch(4240));
  for (let rpm = 1010; rpm <= 4010; rpm += 200) {
    assert.ok(roarPitch(rpm) > roarPitch(rpm - 200));
    assert.ok(
      Math.abs(
        roarPitch(rpm) ** 2 - roarPitch(rpm - 200) * roarPitch(rpm + 200),
      ) < 1e-10,
    );
  }
});
