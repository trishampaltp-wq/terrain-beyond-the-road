import * as T from "three";
import { fleet } from "./fleet.ts";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const up = v(0, 1, 0);
const steel = new T.MeshStandardMaterial({
  color: 0x86939c,
  metalness: 0.55,
  roughness: 0.42,
});
const graphite = new T.MeshStandardMaterial({
  color: 0x424d56,
  metalness: 0.38,
  roughness: 0.53,
});
const blue = new T.MeshStandardMaterial({
  color: 0x3475aa,
  metalness: 0.4,
  roughness: 0.36,
});
const alloy = new T.MeshStandardMaterial({
  color: 0xcbd0ca,
  metalness: 0.55,
  roughness: 0.32,
});
const direction = new T.Vector3();

// A unit-length link stretches between two pivots in chassis space.
export function fitLink(link: T.Object3D, a: T.Vector3, b: T.Vector3) {
  direction.subVectors(b, a);
  link.position.lerpVectors(a, b, 0.5);
  link.scale.y = direction.length();
  link.quaternion.setFromUnitVectors(up, direction.normalize());
}

export function titanFrame(
  root: T.Group,
  wheels: T.Group[],
  bake: (group: T.Group) => void,
) {
  const frame = new T.Group(),
    fixed = new T.Group();
  frame.name = "Titan four-link chassis";
  root.add(frame);
  frame.add(fixed);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 14);
  const ball = new T.SphereGeometry(1, 14, 10);
  const spans: { mesh: T.Mesh; a: T.Vector3; b: T.Vector3 }[] = [];
  function tube(
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    m: T.Material,
    moving = false,
  ) {
    const mesh = new T.Mesh(moving ? cylinder : cylinder.clone(), m);
    mesh.scale.set(r, 1, r);
    mesh.castShadow = mesh.receiveShadow = true;
    if (moving) {
      frame.add(mesh);
      spans.push({ mesh, a, b });
    } else {
      fixed.add(mesh);
      fitLink(mesh, a, b);
    }
  }
  function eye(p: T.Vector3, r: number, m: T.Material, moving = false) {
    const mesh = new T.Mesh(moving ? ball : ball.clone(), m);
    mesh.position.copy(p);
    mesh.scale.setScalar(r);
    mesh.castShadow = mesh.receiveShadow = true;
    if (moving) frame.add(mesh);
    else fixed.add(mesh);
    return mesh;
  }
  const axleZ = fleet.monster.base / 2;
  const hubs = wheels.map(() => new T.Vector3());
  const updates: (() => void)[] = [];
  const transfer = v(0, -0.235, 0);
  eye(transfer, 0.235, graphite).scale.set(0.29, 0.19, 0.37);
  for (const s of [-1, 1]) {
    tube(
      v(0.54 * s, -0.075, -2.12),
      v(0.54 * s, -0.075, 2.12),
      0.086,
      graphite,
    );
    tube(v(0.54 * s, -0.34, -0.52), v(0.54 * s, -0.34, 0.52), 0.062, blue);
    tube(v(0.54 * s, -0.34, 0), v(0.54 * s, -0.075, 0), 0.048, steel);
    tube(v(0.54 * s, -0.32, 0), transfer, 0.059, graphite);
  }
  for (const [index, sign] of [
    [0, -1],
    [2, 1],
  ]) {
    const z = sign * axleZ,
      left = hubs[index],
      right = hubs[index + 1];
    const at = (x: number) => {
      const point = new T.Vector3();
      updates.push(() =>
        point.lerpVectors(left, right, 0.5 + x / (2 * fleet.monster.halfTrack)),
      );
      return point;
    };
    const diff = at(0);
    tube(transfer, diff, 0.067, steel, true);
    // The axle tube changes length between the hubs. Keep the cast housing
    // and flange round during articulation by rotating them independently.
    tube(left, right, 0.093, graphite, true);
    const carrier = new T.Group();
    frame.add(carrier);
    const casting = new T.Mesh(ball.clone(), graphite);
    casting.scale.set(0.313, 0.231, 0.218);
    carrier.add(casting);
    function cap(
      x: number,
      y: number,
      offset: number,
      r: number,
      length: number,
      material: T.Material,
      n = 24,
    ) {
      const part = new T.Mesh(
        new T.CylinderGeometry(r, r, length, n),
        material,
      );
      part.rotation.x = Math.PI / 2;
      part.position.set(x, y, sign * offset);
      carrier.add(part);
    }
    cap(0, 0, 0.163, 0.21, 0.078, steel);
    cap(0, 0, 0.209, 0.166, 0.055, graphite);
    cap(0.07, 0, 0.241, 0.028, 0.022, alloy, 6);
    for (let j = 0; j < 10; j++) {
      const angle = (j * Math.PI) / 5;
      cap(
        0.187 * Math.cos(angle),
        0.187 * Math.sin(angle),
        0.212,
        0.014,
        0.024,
        alloy,
        6,
      );
    }
    bake(carrier);
    const lateral = v(1, 0, 0);
    updates.push(() => {
      carrier.position.copy(diff);
      carrier.quaternion.setFromUnitVectors(
        lateral,
        direction.subVectors(right, left).normalize(),
      );
    });
    tube(v(-0.54, -0.075, z), v(0.54, -0.075, z), 0.072, graphite);
    tube(
      v(-0.54, -0.34, 0.52 * sign),
      v(0.54, -0.34, 0.52 * sign),
      0.064,
      blue,
    );
    tube(v(-0.74, 0.247, z * 0.87), v(0.74, 0.247, z * 0.87), 0.061, graphite);
    for (const s of [-1, 1]) {
      const rail = v(s * 0.54, -0.075, z),
        tower = v(s * 0.74, 0.247, z * 0.87);
      const bottom = v(0.54 * s, -0.34, 0.52 * sign);
      const upper = v(0.54 * s, -0.075, 0.52 * sign);
      tube(bottom, upper, 0.056, graphite);
      tube(bottom, v(0.54 * s, -0.075, sign * 1.1), 0.049, steel);
      tube(rail, tower, 0.076, blue);
      tube(tower, v(s * 0.54, -0.075, sign * 0.95), 0.055, graphite);
      tube(rail, v(0.54 * s, 0.245, z), 0.083, graphite);
      tube(rail, v(-s * 0.54, 0.247, z * 0.87), 0.041, steel);
      eye(tower, 0.108, alloy);
      const outer = at(s * 0.905),
        lower = at(s * 0.77),
        inner = at(s * 0.245);
      const tab = new T.Vector3();
      updates.push(() => {
        tab.copy(inner);
        tab.y += 0.123;
      });
      tube(inner, tab, 0.079, blue, true);
      tube(upper, tab, 0.049, alloy, true);
      tube(bottom, lower, 0.057, blue, true);
      tube(outer, tower, 0.052, alloy, true);
      tube(outer, lower, 0.107, graphite, true);
      for (const p of [outer, lower, tab]) {
        const mount = eye(p, 0.098, steel, true);
        updates.push(() => mount.position.copy(p));
      }
      const coil = new T.Group(),
        points = [];
      coil.name = "Coil" + (index + (s > 0 ? 1 : 0));
      for (let i = 0; i <= 128; i++) {
        const phase = (i * Math.PI) / 8;
        points.push(
          v(0.107 * Math.sin(phase), i / 128 - 0.5, 0.107 * Math.cos(phase)),
        );
      }
      const spring = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 128, 0.019, 7),
        new T.MeshStandardMaterial({
          color: 0xf0a331,
          roughness: 0.36,
          metalness: 0.26,
        }),
      );
      spring.castShadow = spring.receiveShadow = true;
      coil.add(spring);
      frame.add(coil);
      const barrel = new T.Vector3();
      tube(tower, barrel, 0.071, blue, true);
      const seats = [0, 1].map(() => {
        const mesh = new T.Mesh(
          new T.CylinderGeometry(0.136, 0.136, 0.041, 20),
          steel,
        );
        frame.add(mesh);
        return mesh;
      });
      updates.push(() => {
        fitLink(coil, outer, tower);
        barrel.lerpVectors(tower, outer, 0.51);
        seats.forEach((m, i) => {
          m.position.copy(i ? tower : outer);
          m.quaternion.copy(coil.quaternion);
        });
      });
    }
  }
  bake(fixed);
  return (enabled: boolean) => {
    frame.visible = enabled;
    if (!enabled) return;
    for (let i = 0; i < 4; i++)
      root.worldToLocal(hubs[i].copy(wheels[i].position));
    for (const update of updates) update();
    for (const { mesh, a, b } of spans) fitLink(mesh, a, b);
  };
}
