import {
  Body,
  Cylinder,
  Vec3,
  RaycastResult,
  type ContactEquation,
} from "cannon-es";
import * as T from "three";
import { advance, jobs, storage, target, tension, fresh } from "./career.ts";
import { road, height, nearest, silkRoute } from "./terrain.ts";
import type { Drive } from "./drive.ts";
import type { GarageId } from "./fleet.ts";
export async function expedition(
  d: Drive,
  scene: T.Scene,
  choose: (id: GarageId) => void,
  recover: (z: number, path: number) => void,
  paint: (color: string) => void,
) {
  const store = await storage(),
    s = store.save;
  const el = (id: string) => document.getElementById(id)!;
  const select = el("contract") as HTMLSelectElement;
  jobs.forEach((j, i) =>
    select.add(new Option(j.name + " · " + j.pay + " cr", String(i))),
  );
  const color = el("enamel") as HTMLInputElement;
  const z = -1029,
    x = road(z) + 5;
  const bollard = new Body({
    mass: 0,
    position: new Vec3(x, height(x, z) + 0.72, z),
    shape: new Cylinder(0.146, 0.18, 1.56, 16),
  });
  const post = new T.Group();
  for (const [y, r, h, c] of [
    [0, 0.16, 1.56, 0x4c5157],
    [0.51, 0.168, 0.16, 0xff882a],
    [0.74, 0.207, 0.086, 0xb9c0be],
  ]) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(r, r, h, 18),
      new T.MeshStandardMaterial({
        color: c,
        metalness: 0.44,
        roughness: 0.41,
      }),
    );
    mesh.position.y = y;
    mesh.castShadow = true;
    post.add(mesh);
  }
  post.position.copy(bollard.position);
  scene.add(post);
  d.world.addBody(bollard);
  const marker = new T.Mesh(
    new T.TorusGeometry(3, 0.086, 8, 48),
    new T.MeshBasicMaterial({ color: 0xff9839 }),
  );
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({ color: 0xffb351 }),
  );
  line.frustumCulled = false;
  scene.add(marker, line);
  let anchor: Vec3 | null = null,
    rest = 0,
    pull = 0,
    notice = "",
    ttl = 0,
    timer = 0,
    stuck = 0;
  const hook = new Vec3(),
    delta = new Vec3();
  function tell(msg: string) {
    notice = msg;
    ttl = 4;
  }
  function sync() {
    s.vehicle = d.vehicle as GarageId;
    color.value = s.paint[s.vehicle] ?? "#677f72";
    paint(s.paint[s.vehicle] ?? "");
    el("wallet").textContent =
      s.credits +
      " cr · " +
      s.completed +
      " completed · " +
      (s.meters / 1000).toFixed(1) +
      " km";
    el("tune").textContent = s.upgrades.includes(s.vehicle)
      ? "Torque kit fitted"
      : "Torque kit +8% · 200 cr";
  }
  function persist() {
    s.z = d.body.position.z;
    s.path = nearest(d.body.position.x, s.z).id;
    if (s.path === 4) {
      const k = silkRoute.lookup(d.body.position.x, -s.z);
      s.z = -silkRoute.menuStation(silkRoute.chain[k]);
    }
    store.write();
  }
  function cancel() {
    anchor = null;
    s.job = -1;
    s.stage = 0;
    s.elapsed = 0;
    s.pulled = false;
  }
  function resume() {
    choose(s.vehicle);
    recover(s.z, s.path);
    sync();
  }
  resume();
  el("accept").onclick = () => {
    cancel();
    s.job = Number(select.value);
    const j = jobs[s.job];
    recover(-j.start, j.path);
    sync();
    persist();
  };
  el("roam").onclick = () => {
    cancel();
    persist();
    recover(s.z, s.path);
  };
  el("newCareer").onclick = () => {
    if (confirm("Reset career, credits and garage?")) {
      cancel();
      Object.assign(s, fresh());
      resume();
      persist();
    }
  };
  el("repair").onclick = () => {
    s.damage.fill(0);
    persist();
    el("repair").textContent = "Repaired";
  };
  el("tune").onclick = () => {
    if (s.upgrades.includes(s.vehicle)) return;
    if (s.credits < 200) {
      el("tune").textContent = "Earn 200 cr first";
      return;
    }
    s.credits -= 200;
    s.upgrades.push(s.vehicle);
    sync();
    persist();
  };
  color.onchange = () => {
    s.paint[s.vehicle] = color.value;
    paint(color.value);
    persist();
  };
  window.addEventListener("pagehide", persist);
  d.body.addEventListener("collide", (event: { contact: ContactEquation }) => {
    if (s.job < 0) return;
    const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
    if (hit < 5) return;
    const component =
      Math.abs(event.contact.ni.y) > 0.65
        ? 1
        : Math.abs(event.contact.ni.x) > 0.66
          ? 2
          : 0;
    s.damage[component] = Math.min(1, s.damage[component] + (hit - 5) * 0.029);
    el("repair").textContent = "Repair";
  });
  function attach() {
    if (anchor) {
      anchor = null;
      return;
    }
    d.body.pointToWorldFrame(new Vec3(0, 0.07, -d.car.spec.length), hook);
    let best = 25;
    if (hook.distanceTo(bollard.position) < best) {
      const ray = new RaycastResult();
      d.world.raycastClosest(
        hook,
        bollard.position,
        { collisionFilterMask: 1 },
        ray,
      );
      if (ray.body === bollard && ray.distance > 1) {
        anchor = ray.hitPointWorld.clone();
        rest = best = ray.distance;
      }
    }
    for (const [prop, b] of d.obstacles.active) {
      const aim = new Vec3(
        prop.x,
        Math.min(b.position.y, hook.y + 0.28),
        prop.z,
      );
      if (prop.kind === "rock") aim.y = b.position.y;
      aim.vsub(hook, delta);
      if (delta.length() > best || d.body.vectorToLocalFrame(delta).z > 0)
        continue;
      const ray = new RaycastResult();
      d.world.raycastClosest(hook, aim, { collisionFilterMask: 1 }, ray);
      if (ray.body !== b || ray.distance < 1) continue;
      best = ray.distance;
      anchor = ray.hitPointWorld.clone();
      rest = best;
    }
    pull = 0;
    if (!anchor) tell("Aim at a nearby tree or rock");
  }
  function step(dt: number, reel: boolean) {
    const job = jobs[s.job];
    d.power =
      (s.upgrades.includes(s.vehicle) ? 1.08 : 1) *
      (job ? (1 - 0.44 * s.damage[0]) / (1 + job.load / d.body.mass) : 1);
    d.car.condition = job ? 1 - 0.31 * s.damage[2] - 0.18 * s.damage[1] : 1;
    if (!anchor) return;
    d.body.pointToWorldFrame(new Vec3(0, 0.07, -d.car.spec.length), hook);
    anchor.vsub(hook, delta);
    const length = delta.normalize();
    if (length < 0.9 || length > 26) {
      anchor = null;
      return;
    }
    if (reel)
      rest = Math.max(0.8, rest - dt * 1.65 * Math.max(0.13, 1 - pull / 40000));
    pull = tension(length, rest, d.body.velocity.dot(delta), d.body.mass);
    if (pull > 1200 && reel) s.pulled = true;
    d.body.applyForce(delta.scale(pull), hook.vsub(d.body.position));
  }
  function frame(dt: number) {
    const p = d.body.position;
    if (d.vehicle !== s.vehicle) {
      anchor = null;
      sync();
    }
    s.meters += Math.abs(d.speed) * dt;
    stuck = d.throttle > 0.65 && Math.abs(d.speed) < 0.45 ? stuck + dt : 0;
    const msg = advance(s, p.x, p.z, dt);
    if (msg) {
      tell(msg);
      sync();
      persist();
    }
    const t = target(s),
      job = jobs[s.job];
    marker.visible = !!t;
    let label = "";
    if (t) {
      marker.position.set(t.x, t.y + 2, t.z);
      label =
        job.name +
        " · " +
        (s.stage + 1) +
        "/4 · " +
        Math.round(Math.hypot(p.x - t.x, p.z - t.z)) +
        " m" +
        (job.limit ? " · " + Math.ceil(job.limit - s.elapsed) + " s" : "") +
        (s.job === 4 && !s.pulled ? " · N attach / U reel" : "");
    }
    line.visible = !!anchor;
    if (anchor) {
      const points = line.geometry.attributes.position;
      points.setXYZ(0, hook.x, hook.y, hook.z);
      points.setXYZ(1, anchor.x, anchor.y, anchor.z);
      points.needsUpdate = true;
      label += " · U reel " + (pull / 1000).toFixed(1) + " kN";
    } else if (stuck > 3) label += " · N winch";
    if (job && s.damage.some((v) => v > 0.01))
      label +=
        " · Damage % E/S/T " +
        s.damage.map((v) => Math.round(v * 100)).join("/");
    ttl -= dt;
    el("tracker").textContent = ttl > 0 ? notice : label;
    if ((timer += dt) > 4) {
      timer = 0;
      persist();
      sync();
    }
  }
  return { step, frame, attach, cancel, sync, persist };
}
