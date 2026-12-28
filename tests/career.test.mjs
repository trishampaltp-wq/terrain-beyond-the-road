import test from "node:test";
import assert from "node:assert/strict";
import { fresh, advance, decode, target, tension } from "../src/career.ts";
test("ordered delivery pays exactly once across a reload", () => {
  let s = fresh();
  s.job = 0;
  for (let i = 0; i < 4; i++) {
    const t = target(s);
    advance(s, t.x, t.z, 0.1);
    s = decode(JSON.stringify(s));
  }
  advance(s, 0, 0, 1);
  assert.equal(s.completed, 1);
  assert.equal(s.credits, 240);
});
test("timeout and winch gate prevent unearned payout", () => {
  const s = fresh();
  s.job = 1;
  advance(s, 0, 0, 66);
  assert.equal(s.job, -1);
  s.job = 4;
  const t = target(s);
  advance(s, t.x, t.z, 1);
  assert.equal(s.stage, 0);
  assert.equal(s.credits, 0);
});
test("cable is unilateral, damped and limited", () => {
  assert.equal(tension(4, 5, -8, 2000), 0);
  assert.equal(tension(12, 2, 0, 2000), 16000);
  assert.ok(tension(6, 5, 3, 2000) < tension(6, 5, 0, 2000));
});
test("invalid saves are rejected", () => {
  assert.throws(() => decode(JSON.stringify({ ...fresh(), job: 31 })));
});
