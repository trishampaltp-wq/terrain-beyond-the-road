import test from "node:test";
import assert from "node:assert/strict";
import { Drive } from "../src/drive.ts";
import { sampleTile, span } from "../src/tile.ts";
import {
  branch,
  forks,
  height,
  waterY,
  finish,
  nearest,
} from "../src/terrain.ts";
import { land } from "../src/land.ts";
import { landscape } from "../src/stream.ts";
import { Scene, MeshStandardMaterial } from "three";
test("overlapping tiles and streamed collision grid agree at negative coordinates", () => {
  const d = new Drive();
  for (const [tx, tz] of [
    [-2, -5],
    [1, -21],
    [0, -32],
  ]) {
    const a = sampleTile(tx, tz, 1),
      b = sampleTile(tx + 1, tz, 4);
    const x = (tx + 1) * span;
    d.syncFloor(x, tz * span - 48);
    for (let j = 0; j <= span; j += 4) {
      const y = a.pos[((j + 1) * (span + 3) + span + 1) * 3 + 1];
      assert.equal(y, b.pos[((j / 4 + 1) * (span / 4 + 3) + 1) * 3 + 1]);
      assert.equal(y, Math.fround(d.ground.shapes[0].data[48][j]));
    }
  }
});
test("ford bed is shallow and trail recovery keeps the current branch", () => {
  assert(waterY - height(branch(-1130, 0), -1130) > 0.1);
  const d = new Drive();
  d.reset(-1800, 2);
  d.body.position.x += 5;
  d.reset();
  assert.equal(nearest(d.body.position.x, -1800).id, 2);
});
const ctx = {
  fill() {},
  fillRect() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  stroke() {},
};
for (const id of [0, 1, 2, 3, -1])
  test(
    "drive " +
      (id === -1
        ? "desert approach"
        : id
          ? forks[id - 1].name
          : "full mountain road") +
      " with scenery",
    () => {
      const d = new Drive();
      globalThis.document = {
        createElement: () => ({ getContext: () => ctx }),
      };
      try {
        land(new Scene(), d.obstacles);
      } finally {
        delete globalThis.document;
      }
      const s = id === -1 ? -2100 : id ? forks[id - 1].from : 0,
        end = id === -1 ? 0 : id ? forks[id - 1].to : finish;
      const route = Math.max(id, 0);
      d.reset(-s, route);
      if (id === 3) {
        d.low = true;
        d.locks = 1;
      }
      let max = 0,
        impacts = 0;
      d.body.addEventListener("collide", () => impacts++);
      for (let n = 0; n < (end - s) * 60 && -d.body.position.z < end; n++) {
        const p = d.body.position;
        const aim = p.clone();
        aim.set(branch(p.z - 5, route), p.y, p.z - 5);
        const local = d.body.pointToLocalFrame(aim);
        d.step(
          d.speed < (id === 3 ? 3.8 : id ? 5 : 7) ? 1 : 0,
          Math.max(-1, Math.min(1, -local.x * 0.45)),
        );
        max = Math.max(max, Math.abs(p.x - branch(p.z, route)));
        if (max > 5) break;
      }
      console.log({ id, z: d.body.position.z, max, impacts });
      assert(-d.body.position.z >= end && max < 3.5 && impacts === 0);
    },
  );
test("ice tile mask and live contacts match on Ice Shelf", () => {
  const d = new Drive();
  d.reset(-2753, 0);
  for (let i = 0; i < 180; i++) d.step(0, 0, true);
  assert(d.car.tyres.every((t) => t.surface === "Ice"));
  const x = Math.round(d.body.position.x),
    z = -2753,
    tx = Math.floor(x / span),
    tz = Math.ceil(z / span);
  const tile = sampleTile(tx, tz, 1);
  assert.equal(
    tile.climate[
      3 * ((tz * span - z + 1) * (span + 3) + x - tx * span + 1) + 2
    ],
    1,
  );
});

test("outer terrain streams twelve tiles ahead and releases stale meshes", () => {
  const scene = new Scene();
  const update = landscape(scene, new MeshStandardMaterial());
  for (let i = 0; i < 100; i++) update(0, 0);
  const far = scene.children.find(
    (m) =>
      m.geometry.attributes.position.getX(0) === 12 * span &&
      m.geometry.attributes.position.getZ(0) === 0,
  );
  assert.ok(far);
  assert.equal(far.geometry.parameters.widthSegments, 6);
  let disposed = false;
  far.geometry.addEventListener("dispose", () => (disposed = true));
  update(-span * 3, 0);
  assert.ok(disposed && !scene.children.includes(far));
});

import { silkRoute } from "../src/terrain.ts";
test("Silk Pass climbs 1000 m and completes 33 bends with scenery", () => {
  const d = new Drive();
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    land(new Scene(), d.obstacles);
  } finally {
    delete globalThis.document;
  }
  assert.equal(silkRoute.turns, 33);
  d.reset(-180, 4);
  d.low = true;
  d.locks = 1;
  let impacts = 0,
    max = 0,
    station = 0,
    peak = -Infinity;
  d.body.addEventListener("collide", () => impacts++);
  for (let n = 0; n < 750000 && station < silkRoute.length - 3; n++) {
    const p = d.body.position;
    const distance = (m) => {
      const pt = silkRoute.sample(m);
      return Math.hypot(p.x - pt.x, p.z + pt.s);
    };
    while (
      station < silkRoute.length &&
      distance(station + 0.15) < distance(station)
    )
      station += 0.15;
    max = Math.max(max, distance(station));
    peak = Math.max(peak, p.y);
    if (max > 4) break;
    const dest = silkRoute.sample(station + 5.2);
    const aim = p.clone();
    aim.set(dest.x, p.y, -dest.s);
    const local = d.body.pointToLocalFrame(aim);
    d.step(
      d.speed < 5 ? 1 : d.speed > 6 ? -1 : 0,
      Math.max(-1, Math.min(1, -local.x * 0.52)),
    );
  }
  console.log({
    station,
    max,
    impacts,
    peak,
    p: d.body.position,
    speed: d.speed,
  });
  assert.ok(
    station >= silkRoute.length - 4 &&
      peak > 1007 &&
      max < 3.5 &&
      impacts === 0,
  );
});
import { roster } from "../src/fleet.ts";
import {
  road,
  returnLane,
  bendZ,
  bendX,
  bendRadius,
  mergeZ,
} from "../src/terrain.ts";
test("Amber loop rejoins main road with all vehicles and scenery", () => {
  const path = [];
  function point(x, z) {
    path.push(new Vec3(x, height(x, z), z));
  }
  for (let z = 2100; z < bendZ; z++) point(road(z), z);
  for (let j = 0; j < 76; j++) {
    let a = (Math.PI * j) / 76;
    point(bendX + bendRadius * Math.cos(a), bendZ + bendRadius * Math.sin(a));
  }
  for (let z = bendZ; z >= mergeZ - 12; z--) point(returnLane(z), z);
  let grade = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i],
      b = path[i - 1];
    grade = Math.max(
      grade,
      Math.abs(a.y - b.y) / Math.hypot(a.x - b.x, a.z - b.z),
    );
    assert.ok(nearest(a.x, a.z).dist < 0.001);
  }
  console.log({ grade });
  assert.ok(grade < 0.2);
  const d = new Drive();
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    land(new Scene(), d.obstacles);
  } finally {
    delete globalThis.document;
  }
  for (const id of roster) {
    d.configure(id);
    d.reset(2100, 0);
    d.body.quaternion.setFromEuler(
      0,
      Math.PI + Math.atan((road(2101) - road(2099)) / 2),
      0,
    );
    let i = 0,
      max = 0;
    for (let n = 0; n < 24000 && i < path.length - 2; n++) {
      const b = d.body,
        p = b.position;
      const gap = (j) => Math.hypot(p.x - path[j].x, p.z - path[j].z);
      while (i < path.length - 1 && gap(i + 1) < gap(i)) i++;
      max = Math.max(max, gap(i));
      if (max > 4) break;
      const aim = b.pointToLocalFrame(path[Math.min(i + 5, path.length - 1)]);
      d.step(d.speed < 4.5 ? 1 : 0, Math.max(-1, Math.min(1, -aim.x * 0.45)));
    }
    console.log({ id, i, max });
    assert.ok(i >= path.length - 2 && max < 3.5, id);
  }
});
import { Vec3 } from "cannon-es";

import { gorge, surface } from "../src/terrain.ts";
test("the ice exit pulls away from rest and feeds seven traverses above a continuous stream", () => {
  const d = new Drive();
  d.reset(-2825, 0);
  for (let i = 0; i < 460; i++) {
    const p = d.body.position,
      a = p.clone();
    a.set(road(p.z - 5), p.y, p.z - 5);
    d.step(
      d.speed < 5 ? 1 : 0,
      Math.max(-1, Math.min(1, -d.body.pointToLocalFrame(a).x * 0.45)),
    );
  }
  assert.ok(-d.body.position.z > 2830);
  for (let i = 0; i < 7; i++)
    assert.ok(road(-2920 - i * 84) * (i % 2 ? -1 : 1) > 40);
  for (let s = 2866; s < 3500; s++) {
    const g = gorge(s),
      y = surface(road(-s), -s);
    assert.ok(y > g.y + 55 && surface(g.x, -s) < g.y);
    for (const dir of [-1, 1])
      assert.ok(surface(g.x + dir * (g.width + 4), -s) > g.y);
  }
});

test("Silk recovery stays on the current traverse after lateral drift", () => {
  const d = new Drive();
  const pt = silkRoute.sample(3360);
  d.reset(-180 - (440 * 3360) / silkRoute.summit, 4);
  const tangent = silkRoute.sample(3361);
  d.body.position.x += 2 * (tangent.s - pt.s);
  d.body.position.z += 2 * (tangent.x - pt.x);
  d.reset();
  assert.ok(Math.abs(d.body.position.x - pt.x) < 2);
  assert.ok(Math.abs(-d.body.position.z - pt.s) < 1);
});

test("Silk Pass crosses the treeline and keeps snow on high shoulders", async () => {
  const { materialAt } = await import("../src/surfaces.ts");
  for (const [bend, surfaceType, snow] of [
    [3, "Gravel", 0],
    [13, "Snow", 1],
  ]) {
    const p = silkRoute.sample(silkRoute.bends[bend]);
    assert.equal(materialAt(p.x, -p.s), surfaceType);
    const x = Math.round(p.x),
      z = Math.round(-p.s) - 6;
    const tx = Math.floor(x / span),
      tz = Math.ceil(z / span);
    const tile = sampleTile(tx, tz, 1);
    const index = (tz * span - z + 1) * (span + 3) + x - tx * span + 1;
    assert.equal(tile.climate[index * 3 + 1], snow);
  }
});
