import * as T from "three";
import { density, grit, type Soil } from "./soil.ts";
import { sampleTile, span } from "./tile.ts";

// Refine the metre grid near the camera, preserving the original triangle diagonals.
export function detail(
  scene: T.Scene,
  material: T.Material,
  soil: Soil,
  bounds: T.Vector2,
) {
  const width = 32,
    n = width * density,
    count = (n + 1) ** 2;
  const geo = new T.PlaneGeometry(width, width, n, n);
  const index = geo.index!.array;
  for (let k = 0; k < index.length; k += 3) {
    const tmp = index[k];
    index[k] = index[k + 1];
    index[k + 1] = tmp;
  }
  const pos = geo.attributes.position;
  const base = new Float32Array(count),
    rgb = new Float32Array(count * 3);
  const color = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const climate = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute("color", color);
  geo.setAttribute("climate", climate);
  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let revision = -1,
    left = Infinity,
    top = Infinity;
  return (x: number, z: number) => {
    if (
      Math.abs(x - left - width / 2) > 4 ||
      Math.abs(z - top + width / 2) > 4
    ) {
      left = Math.round(x) - width / 2;
      top = Math.round(z) + width / 2;
      bounds.set(left + width / 2, top - width / 2);
      revision = -1;
      const tile = sampleTile(left / span, top / span, 1, width);
      for (let j = 0, k = 0; j <= n; j++)
        for (let i = 0; i <= n; i++, k++) {
          const a = Math.floor(i / density),
            b = Math.floor(j / density);
          let u = i / density - a,
            v = j / density - b;
          const back = u + v > 1,
            step = back ? -3 : 3;
          const at =
            3 * ((b + 1 + Number(back)) * (width + 3) + a + 1 + Number(back));
          if (back) {
            u = 1 - u;
            v = 1 - v;
          }
          const sample = (arr: Float32Array, c: number) =>
            arr[at + c] * (1 - u - v) +
            arr[at + c + step] * u +
            arr[at + c + step * (width + 3)] * v;
          const px = left + i / density,
            pz = top - j / density;
          pos.setXYZ(k, px, 0, pz);
          geo.attributes.uv.setXY(k, px / span, pz / span);
          const grain =
            grit(left * density + i, top * density - j) *
            Math.min(
              1,
              i / density,
              j / density,
              (n - i) / density,
              (n - j) / density,
            );
          base[k] = sample(tile.pos, 1) + grain;
          for (let c = 0; c < 3; c++) {
            rgb[k * 3 + c] = sample(tile.colors, c) * (1 + grain * 9);
            climate.array[k * 3 + c] =
              sample(tile.climate, c) + (c === 0 ? 2 : 0);
          }
        }
      geo.attributes.uv.needsUpdate = climate.needsUpdate = true;
    }
    if (revision === soil.revision) return;
    revision = soil.revision;
    for (let j = 0, k = 0; j <= n; j++)
      for (let i = 0; i <= n; i++, k++) {
        const d =
          soil.node(left * density + i, top * density - j) *
          Math.min(
            1,
            i / density,
            j / density,
            (n - i) / density,
            (n - j) / density,
          );
        pos.setY(k, base[k] - d);
        const shade = 1 - Math.min(0.72, d * 19);
        color.setXYZ(
          k,
          rgb[k * 3] * shade,
          rgb[k * 3 + 1] * shade,
          rgb[k * 3 + 2] * shade,
        );
      }
    pos.needsUpdate = color.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
