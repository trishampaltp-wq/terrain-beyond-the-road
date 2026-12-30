import * as T from "three";
import type { Drive } from "./drive.ts";
import type { Surface } from "./surfaces.ts";
import { surface } from "./terrain.ts";

const gravel = {
  color: 0x88745e,
  radius: 0.036,
  rate: 1.6,
  bounce: 0.39,
  drag: 0.4,
};
const sand = { color: 0xe3a357, radius: 0.018, rate: 5, bounce: 0, drag: 2 };
const snow = { color: 0xe3f5ff, radius: 0.044, rate: 4, bounce: 0, drag: 3 };
export function debris(s: Surface) {
  switch (s) {
    case "Gravel":
      return gravel;
    case "Dune":
    case "Sand":
      return sand;
    case "Snow":
    case "Powder":
      return snow;
  }
}

export function spray(scene: T.Scene, d: Drive) {
  const pool = Array.from({ length: 480 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    size: 0,
    bounce: 0,
    kind: gravel,
    tint: new T.Color(),
  }));
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true }),
    pool.length,
  );
  mesh.frustumCulled = true;
  mesh.receiveShadow = true;
  mesh.count = 0;
  scene.add(mesh);
  const carry = [0, 0, 0, 0],
    obj = new T.Object3D(),
    axis = new T.Vector3();
  let cursor = 0;
  return (dt: number, enabled = true) => {
    mesh.visible = enabled;
    for (const a of pool) {
      if (a.life <= 0) continue;
      a.life -= dt;
      a.v.multiplyScalar(Math.exp(-dt * a.kind.drag));
      a.v.y -= 9.81 * dt;
      a.p.addScaledVector(a.v, dt);
      if (a.v.y < 0) {
        const floor =
          surface(a.p.x, a.p.z) - d.car.soil.depth(a.p.x, a.p.z) + a.size;
        if (a.p.y < floor) {
          if (a.bounce) {
            a.p.y = floor;
            a.v.y *= -a.bounce;
            a.bounce = 0;
          } else a.life = 0;
        }
      }
    }
    d.car.tyres.forEach((t, i) => {
      const kind = debris(t.surface);
      if (!kind || !t.load) return;
      const w = d.car.wheelInfos[i],
        hit = w.raycastResult.hitPointWorld;
      const spin = Math.abs(t.omega * w.radius);
      const energy = Math.min(
        24,
        Math.abs(d.speed) + Math.min(12, spin * Math.abs(t.slip)),
      );
      if (energy < 1.2) return;
      carry[i] += kind.rate * energy * dt;
      axis.set(1, 0, 0).applyQuaternion(w.worldTransform.quaternion);
      const dir = Math.sign(spin > 1 ? t.omega : d.speed);
      while (carry[i] >= 1) {
        carry[i]--;
        const a = pool[cursor++ % pool.length];
        const side = (i % 2 ? 1 : -1) * (0.25 + Math.random() * 1.65);
        const rear = dir * (1 + Math.random() * energy * 0.34);
        a.kind = kind;
        a.bounce = kind.bounce;
        a.size = kind.radius * (0.52 + Math.random() * 0.68);
        a.tint.setHex(kind.color).multiplyScalar(0.48 + Math.random() * 0.84);
        a.life = 1.25;
        a.p.set(hit.x, hit.y + 0.09, hit.z).addScaledVector(axis, side * 0.07);
        a.v.set(
          side * axis.x - rear * axis.z,
          1 + Math.random() * (1.2 + energy * 0.13),
          side * axis.z + rear * axis.x,
        );
      }
    });
    mesh.count = 0;
    for (const a of pool)
      if (a.life > 0) {
        obj.position.copy(a.p);
        obj.rotation.set(a.life * 17, a.p.x, a.life * 9);
        obj.scale.set(a.size, a.size * 0.62, a.size * 0.84);
        obj.updateMatrix();
        mesh.setMatrixAt(mesh.count, obj.matrix);
        mesh.setColorAt(mesh.count++, a.tint);
      }
    mesh.visible = enabled && mesh.count > 0;
    if (mesh.visible) mesh.computeBoundingSphere();
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh.count;
  };
}
