import * as T from "three";
import { hash, noise, nearest, surface } from "./terrain.ts";
// Recycle 8 m patches, only resample the leading edge of the moving window.
export function scree(scene: T.Scene, soil: import("./soil.ts").Soil) {
  const cells = new Map<string, T.InstancedMesh>(),
    pool: T.InstancedMesh[] = [];
  const geo = new T.DodecahedronGeometry(1),
    mat = new T.MeshStandardMaterial({ roughness: 0.94 });
  const o = new T.Object3D(),
    c = new T.Color();
  let last = "";
  let revision = -1;
  return (x: number, z: number, density: number) => {
    const X = Math.floor(x / 8),
      Z = Math.floor(z / 8),
      radius = z < 240 ? -1 : density < 0.6 ? 2 : 3,
      key = X + ":" + Z + ":" + radius;
    if (revision !== soil.revision) {
      revision = soil.revision;
      for (const m of cells.values()) {
        if (
          Math.abs(m.position.x + 4 - x) > 10 ||
          Math.abs(m.position.z + 4 - z) > 10
        )
          continue;
        const arr = m.instanceMatrix.array;
        for (let k = 12; k < m.count * 16; k += 16) {
          arr[k + 1] =
            m.userData.bed[(k - 12) / 16] -
            soil.depth(m.position.x + arr[k], m.position.z + arr[k + 2]);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    }
    if (last === key) return;
    last = key;
    for (const [id, m] of cells)
      if (
        Math.max(
          Math.abs(m.position.x / 8 - X),
          Math.abs(m.position.z / 8 - Z),
        ) > radius
      ) {
        cells.delete(id);
        pool.push(m);
        m.visible = false;
      }
    for (let i = X - radius; i <= X + radius; i++)
      for (let j = Z - radius; j <= Z + radius; j++) {
        const id = i + ":" + j;
        if (cells.has(id)) continue;
        let m = pool.pop();
        if (!m) {
          m = new T.InstancedMesh(geo, mat, 156);
          m.userData.bed = new Float32Array(156);
          m.receiveShadow = true;
          scene.add(m);
        }
        cells.set(id, m);
        m.position.set(i * 8, 0, j * 8);
        m.visible = true;
        let n = 0;
        for (let k = 0; k < 156; k++) {
          const seed = i * 371 + k,
            u = 8 * hash(seed, j + 97),
            v = 8 * hash(j - 77, seed),
            a = i * 8 + u,
            b = j * 8 + v;
          const d = nearest(a, b).dist,
            patch = noise(a, b, 3.2);
          if (
            hash(seed, j + 236) >
            (Math.abs(d - 0.92) < 0.38
              ? 0.073
              : d < 1.65
                ? 0.34
                : 0.38 + patch * 0.83)
          )
            continue;
          const r =
            (0.014 + 0.13 * hash(seed, j - 18) ** 4) * (d < 1.65 ? 0.42 : 1);
          o.position.set(u, surface(a, b) - 0.08 * r, v);
          m.userData.bed[n] = o.position.y;
          o.position.y -= soil.depth(a, b);
          o.scale.set(r, r * 0.54, r * 0.77);
          o.rotation.set(hash(j, seed) * 0.62, seed * 4.19, v * 0.12);
          o.updateMatrix();
          m.setMatrixAt(n, o.matrix);
          m.setColorAt(
            n++,
            c
              .setHex(k % 3 ? 0x91775e : 0xaaa398)
              .multiplyScalar(0.33 + hash(seed, j + 48) * 0.99),
          );
        }
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.computeBoundingSphere();
      }
  };
}
