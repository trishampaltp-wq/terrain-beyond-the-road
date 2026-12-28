import test from "node:test";
import assert from "node:assert/strict";
import { weather, Spacing } from "../src/weathering.ts";
test("sediment crosses tile edges without losing mass", () => {
  const a = new Uint8Array(16).fill(80);
  a[0] = 245;
  a[3] = 30;
  const h = weather(a, 4);
  assert.ok(h[3] > 30);
  assert.ok(
    Math.abs(h.reduce((x, y) => x + y) - a.reduce((x, y) => x + y)) < 0.01,
  );
});
test("tree spacing spans negative and positive cells", () => {
  const s = new Spacing();
  assert.ok(s.accept(-0.1, 0, 3));
  assert.ok(!s.accept(1, 0, 2));
  assert.ok(s.accept(4, 0, 2));
});
