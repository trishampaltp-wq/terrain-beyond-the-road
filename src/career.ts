import { branch, height, silkRoute } from "./terrain.ts";
import { roster, type GarageId } from "./fleet.ts";
export const jobs = [
  {
    name: "Ford supply run",
    start: 1020,
    end: 1180,
    path: 0,
    limit: 0,
    pay: 240,
    load: 180,
  },
  {
    name: "Ice express",
    start: 2725,
    end: 2945,
    path: 0,
    limit: 65,
    pay: 420,
    load: 110,
  },
  {
    name: "Falcon ascent",
    start: 1320,
    end: 1680,
    path: 3,
    limit: 0,
    pay: 520,
    load: 0,
  },
  {
    name: "Silk Pass survey",
    start: 345,
    end: 625,
    path: 4,
    limit: 0,
    pay: 380,
    load: 0,
  },
  {
    name: "Winch training",
    start: 1020,
    end: 1090,
    path: 0,
    limit: 0,
    pay: 150,
    load: 0,
  },
];
export function fresh() {
  return {
    version: 1,
    vehicle: "classic" as GarageId,
    credits: 0,
    completed: 0,
    meters: 0,
    job: -1,
    stage: 0,
    elapsed: 0,
    damage: [0, 0, 0],
    paint: {} as Record<string, string>,
    upgrades: [] as string[],
    routes: [] as number[],
    z: -1020,
    path: 0,
    pulled: false,
  };
}
export type Save = ReturnType<typeof fresh>;
export function decode(raw: string): Save {
  const a = JSON.parse(raw);
  const finite = (n: number) => Number.isFinite(n) && n >= 0;
  if (
    !a ||
    a.version !== 1 ||
    !roster.includes(a.vehicle) ||
    !Number.isInteger(a.job) ||
    a.job < -1 ||
    a.job >= jobs.length ||
    !Number.isInteger(a.stage) ||
    a.stage < 0 ||
    a.stage > 3 ||
    !Array.isArray(a.damage) ||
    a.damage.length !== 3 ||
    !a.damage.every((v: number) => finite(v) && v <= 1) ||
    ![a.credits, a.completed, a.elapsed, a.meters].every(finite) ||
    !Number.isFinite(a.z) ||
    a.z < -3700 ||
    a.z > 2200 ||
    !Number.isInteger(a.path) ||
    a.path < 0 ||
    a.path > 6 ||
    !Array.isArray(a.routes) ||
    !Array.isArray(a.upgrades) ||
    !a.paint ||
    typeof a.paint !== "object" ||
    !Object.values(a.paint).every(
      (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v),
    )
  )
    throw Error("Invalid career");
  return a;
}
export function target(s: Save) {
  const j = jobs[s.job];
  if (!j) return null;
  const z = -(j.start + ((j.end - j.start) * (s.stage + 1)) / 4),
    x = branch(z, j.path);
  if (j.path === 4) {
    const p = silkRoute.sample(silkRoute.station(-z));
    return { x: p.x, y: height(p.x, -p.s), z: -p.s };
  }
  return { x, y: height(x, z), z };
}
export function advance(s: Save, x: number, z: number, dt: number) {
  const j = jobs[s.job];
  if (!j) return;
  s.elapsed += dt;
  if (j.limit && s.elapsed > j.limit) {
    s.job = -1;
    return "Time expired";
  }
  const p = target(s)!;
  if (Math.hypot(x - p.x, z - p.z) > 9) return;
  if (s.job === 4 && !s.pulled) return;
  if (s.stage < 3) {
    s.stage++;
    return "Checkpoint";
  }
  s.credits += j.pay;
  s.completed++;
  s.job = -1;
  if (!s.routes.includes(j.path)) s.routes.push(j.path);
  return "Delivered +" + j.pay + " cr";
}
export function tension(
  length: number,
  rest: number,
  closing: number,
  mass: number,
) {
  return length <= rest
    ? 0
    : Math.max(
        0,
        Math.min(38000, mass * 8, (length - rest) * 13500 - closing * 2800),
      );
}
const key = "terrain.career.v1";
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("terrain-career", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("saves");
    req.onsuccess = () => resolve(req.result);
    req.onerror = req.onblocked = () => reject(Error("Storage unavailable"));
  });
}
export async function storage() {
  const db = await database().catch(() => null);
  let save = fresh(),
    stamp = 0;
  const restore = (raw: string) => {
    try {
      const data = JSON.parse(raw);
      if (data.time > stamp) {
        save = decode(data.raw);
        stamp = data.time;
      }
    } catch {}
  };
  try {
    restore(localStorage.getItem(key) ?? "");
  } catch {}
  if (db)
    await new Promise<void>((done) => {
      const req = db.transaction("saves").objectStore("saves").get(key);
      req.onsuccess = () => {
        restore(req.result);
        done();
      };
      req.onerror = () => done();
    });
  return {
    save,
    write() {
      const data = JSON.stringify({
        time: Date.now(),
        raw: JSON.stringify(save),
      });
      try {
        localStorage.setItem(key, data);
      } catch {}
      if (db)
        try {
          db.transaction("saves", "readwrite")
            .objectStore("saves")
            .put(data, key);
        } catch {}
    },
  };
}
