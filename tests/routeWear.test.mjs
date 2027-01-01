import test from "node:test";
import assert from "node:assert/strict";
import { routeTable } from "../src/routeWear.ts";
import { branch, forks, start, end, silkRoute } from "../src/terrain.ts";
test("permanent wheel paths follow all routes through bends, chunk and texture row boundaries", () => {
  const map = routeTable(),
    data = map.image.data;
  for (let id = 0; id <= forks.length; id++) {
    if (id === 4) {
      // A switchback can cross the same latitude dozens of times.
      // Sample both wheel lanes on the signed metre grid at every bend.
      for (const m of silkRoute.bends) {
        const p = silkRoute.sample(m),
          q = silkRoute.sample(m + 0.1);
        assert.ok(
          Math.abs(silkRoute.station(silkRoute.menuStation(m)) - m) < 1e-6,
        );
        for (const sign of [-1, 1]) {
          const offset = silkRoute.signedOffset(
            p.x + sign * 9 * (q.s - p.s),
            p.s - sign * 9 * (q.x - p.x),
          );
          assert.ok(Math.abs(offset - 0.9 * sign) < 0.72);
        }
      }
      continue;
    }
    const from = id ? forks[id - 1].from : -start,
      to = id ? forks[id - 1].to : -end;
    for (let s = from; s < to; s++) {
      const i = 4 * (6144 * id + start + s);
      const x = data[i],
        scale = data[i + 1],
        distance = data[i + 2],
        slope = data[i + 3];
      assert.ok(Math.abs(x - branch(-s, id)) < 0.0001);
      assert.ok(
        Math.abs(
          (x + data[i + 4]) * 0.5 +
            (data[i + 7] - slope) * 0.125 -
            branch(-s - 0.5, id),
        ) < 0.06,
      );
      assert.ok(Math.abs(scale * Math.hypot(1, slope) - 1) < 1e-6);
      assert.ok(data[i + 6] > distance);
    }
  }
  map.dispose();
});
