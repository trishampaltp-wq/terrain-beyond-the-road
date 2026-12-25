import { height } from "./terrain.ts";
import * as T from "three";
import { sampleTile, span } from "./tile.ts";
export function landscape(
  scene: T.Scene,
  material: T.Material,
  worker?: Worker,
) {
  // Keep all terrain samples for seamless promotion as the camera approaches.
  // Reuse a coarse triangle list beyond the tyre and shadow region.
  const active = new Map<
    string,
    {
      mesh: T.Mesh;
      step: number;
      x: number;
      z: number;
      full?: Uint16Array;
      coarse?: boolean;
    }
  >();
  const far: number[] = [];
  const stride = span + 3;
  const rows = [
    0,
    1,
    ...Array.from({ length: span / 2 }, (_, i) => 3 + i * 2),
    span + 2,
  ];
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < rows.length; i++) {
      const a = rows[j - 1] * stride + rows[i - 1],
        b = rows[j] * stride + rows[i - 1],
        c = rows[j] * stride + rows[i],
        d = rows[j - 1] * stride + rows[i];
      far.push(b, a, d, c, b, d);
    }
  const distant = new Uint16Array(far);
  // Beyond the midground, use baked biome colour and vertex lighting.
  const horizon = new T.MeshLambertMaterial({ vertexColors: true });
  const wanted = new Map<string, number>();
  let previous = "",
    busy = false;
  const queue: [number, number, number][] = [];
  function attach(
    x: number,
    z: number,
    step: number,
    data: ReturnType<typeof sampleTile>,
  ) {
    const key = x + "," + z;
    if (wanted.get(key) !== step) return;
    const n = span / step + 2;
    const geo = new T.PlaneGeometry(span, span, n, n);
    geo.setAttribute("position", new T.BufferAttribute(data.pos, 3));
    geo.setAttribute("color", new T.BufferAttribute(data.colors, 3));
    geo.setAttribute("climate", new T.BufferAttribute(data.climate, 3));
    const index = geo.index!.array;
    for (let i = 0; i < index.length; i += 3) {
      const tmp = index[i];
      index[i] = index[i + 1];
      index[i + 1] = tmp;
    }
    geo.computeVertexNormals();
    // Skirts cover LOD gaps. Exclude skirt faces from lighting on the shared edge.
    const normal = geo.attributes.normal;
    for (let j = 1; j < n; j++)
      for (let i = 1; i < n; i++) {
        if (i !== 1 && j !== 1 && i !== n - 1 && j !== n - 1) continue;
        const index = j * (n + 1) + i,
          ax = data.pos[index * 3],
          az = data.pos[index * 3 + 2];
        const v = new T.Vector3(
          height(ax - 1, az) - height(ax + 1, az),
          2,
          height(ax, az - 1) - height(ax, az + 1),
        ).normalize();
        normal.setXYZ(index, v.x, v.y, v.z);
      }
    const mesh = new T.Mesh(geo, step >= 12 ? horizon : material);
    mesh.castShadow = mesh.receiveShadow = step === 1;
    remove(key);
    scene.add(mesh);
    active.set(key, {
      step,
      mesh,
      x: (x + 0.5) * span,
      z: (z - 0.5) * span,
      full: step === 1 ? new Uint16Array(geo.index!.array) : undefined,
    });
  }
  function remove(key: string) {
    const item = active.get(key);
    if (!item) return;
    scene.remove(item.mesh);
    item.mesh.geometry.dispose();
    active.delete(key);
  }
  if (worker)
    worker.onmessage = ({ data }) => {
      busy = false;
      attach(data.x, data.z, data.step, data);
      pump();
    };
  function pump() {
    if (!worker || busy || !queue.length) return;
    busy = true;
    worker.postMessage(queue.shift());
  }
  return (x: number, z: number) => {
    const cx = Math.floor(x / span),
      cz = Math.ceil(z / span);
    const center = cx + "," + cz;
    if (center !== previous) {
      const teleport = !active.has(center);
      previous = center;
      wanted.clear();
      queue.length = 0;
      for (let r = 0; r <= 12; r++)
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++) {
            if (
              Math.max(Math.abs(i), Math.abs(j)) !== r ||
              i * i + j * j > 13 * 13
            )
              continue;
            const a = cx + i,
              b = cz + j,
              step = r <= 1 ? 1 : r <= 3 ? 4 : r <= 7 ? 12 : 24;
            const key = a + "," + b;
            wanted.set(key, step);
            if (active.get(key)?.step === step) continue;
            if (r === 0 || (teleport && r <= 1))
              attach(a, b, step, sampleTile(a, b, step));
            else queue.push([a, b, step]);
          }
      for (const key of active.keys()) if (!wanted.has(key)) remove(key);
    }
    for (const tile of active.values()) {
      if (tile.step !== 1) continue;
      const far =
        Math.max(Math.abs(tile.x - x), Math.abs(tile.z - z)) > span / 2 + 30;
      const geo = tile.mesh.geometry;
      if (far === !!tile.coarse) continue;
      const indices = far ? distant : tile.full!;
      geo.index!.array.set(indices);
      geo.index!.needsUpdate = true;
      geo.setDrawRange(0, indices.length);
      tile.coarse = far;
    }
    if (worker) pump();
    else
      for (let i = 0; i < 6 && queue.length; i++) {
        const [a, b, step] = queue.shift()!;
        attach(a, b, step, sampleTile(a, b, step));
      }
  };
}
