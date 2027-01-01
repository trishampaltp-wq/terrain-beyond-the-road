import * as T from "three";
import { density, type Soil } from "./soil.ts";

// 32 m pages share their last sample with the next page. Only changed
// layers upload. The page table spans the whole driveable world.
const metres = 32,
  side = metres * density,
  width = side + 1,
  area = width * width;
const columns = 96,
  rows = 256,
  capacity = 256;
export function rutMap(soil: Soil) {
  const table = new Uint8Array(columns * rows);
  const pixels = new Uint8Array(area * capacity);
  const index = new T.DataTexture(table, columns, rows, T.RedFormat);
  const relief = new T.DataArrayTexture(pixels, width, width, capacity);
  relief.format = T.RedFormat;
  relief.unpackAlignment = 1;
  relief.magFilter = relief.minFilter = T.LinearFilter;
  index.needsUpdate = relief.needsUpdate = true;
  const pages = new Map<number, Uint8Array>();
  const dirty = new Set<number>();
  let last = -1,
    remap = true;
  function mark(i: number, j: number, depth: number) {
    const tx = Math.floor(i / side),
      tz = Math.floor(j / side);
    for (let x = tx; x >= tx - Number(i % side === 0); x--)
      for (let z = tz; z >= tz - Number(j % side === 0); z--) {
        if (x < -32 || x >= columns - 32 || z < -128 || z >= 128) continue;
        const key = x + 32 + columns * (z + 128);
        let page = pages.get(key);
        if (!page) {
          page = new Uint8Array(area);
          pages.set(key, page);
          remap = true;
        }
        page[(j - z * side) * width + i - x * side] = Math.min(
          255,
          Math.round(depth * 1300),
        );
        dirty.add(key);
      }
  }
  function reload() {
    pages.clear();
    dirty.clear();
    remap = true;
    soil.forEachRut(mark);
  }
  soil.onPress = mark;
  soil.onRestore = reload;
  reload();
  function update(x: number, z: number) {
    const cx = Math.floor(x / metres) + 32,
      cz = Math.floor(z / metres) + 128;
    const camera = cx + columns * cz;
    if (remap || camera !== last) {
      last = camera;
      remap = false;
      const distance = (k: number) =>
        ((k % columns) - cx) ** 2 + (Math.floor(k / columns) - cz) ** 2;
      const keys = [...pages.keys()].filter((k) => distance(k) < 32 ** 2);
      if (keys.length >= capacity)
        keys.sort((a, b) => distance(a) - distance(b));
      const keep = new Set(keys.slice(0, capacity - 1)),
        used = new Set<number>();
      for (let k = 0; k < table.length; k++)
        if (table[k]) {
          if (keep.has(k)) used.add(table[k]);
          else table[k] = 0;
        }
      let slot = 1;
      for (const k of keep)
        if (!table[k]) {
          while (used.has(slot)) slot++;
          table[k] = slot++;
          dirty.add(k);
        }
      index.needsUpdate = true;
    }
    let changed = false;
    for (const k of dirty) {
      const layer = table[k];
      if (!layer) continue;
      pixels.set(pages.get(k)!, layer * area);
      relief.addLayerUpdate(layer);
      changed = true;
    }
    dirty.clear();
    if (changed) relief.needsUpdate = true;
  }
  return { update, index, relief };
}
export const rutShader = `
uniform highp sampler2DArray rutDepth;
uniform sampler2D rutIndex;
float trackDepth(vec2 p){
 vec2 tile=floor(p/32.);
 float layer=floor(texture2D(rutIndex,(tile+vec2(32.5,128.5))/vec2(96.,256.)).r*255.+.5);
 if(layer<.5)return 0.;
 vec2 uv=((p-32.*tile)*6.+.5)/193.;
 return texture(rutDepth,vec3(uv,layer)).r;
}
`;
