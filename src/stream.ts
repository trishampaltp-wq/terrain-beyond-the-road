import { detailWidth } from "./detail.ts";
import { type RangeLight, rangeGLSL, strataGLSL } from "./rangeLight.ts";
import { rutShader, type rutMap } from "./rutMap.ts";
import { fractureShader } from "./geology.ts";
import * as T from "three";
import { sampleTile, span } from "./tile.ts";
export function landscape(
  scene: T.Scene,
  material: T.Material,
  worker?: Worker,
  rock?: T.Texture,
  canopy?: T.Texture,
  tracks?: ReturnType<typeof rutMap> | null,
  range?: RangeLight,
  bounds?: T.Vector2,
) {
  // Exclude the flat grid beneath the moving tyre patch in the shadow pass too.
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  depth.onBeforeCompile = (s) => {
    s.uniforms.localPatch = { value: bounds };
    s.vertexShader =
      "varying vec2 patchXZ;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npatchXZ=position.xz;",
      );
    s.fragmentShader =
      "uniform vec2 localPatch; varying vec2 patchXZ;\n" +
      s.fragmentShader.replace(
        "void main() {",
        "void main() { if(all(lessThan(abs(patchXZ-localPatch),vec2(" +
          (detailWidth / 2 - 0.1).toFixed(2) +
          ")))) discard;",
      );
  };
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
  // Retain cliff structure on the coarse meshes past the PBR range.
  if (rock && canopy)
    horizon.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, range?.uniforms);
      s.uniforms.rutDepth = { value: tracks?.relief };
      s.uniforms.rutIndex = { value: tracks?.index };
      s.uniforms.canopy = { value: canopy };
      s.uniforms.rock = { value: rock };
      s.vertexShader =
        "varying vec3 wall;varying vec2 rise;attribute vec3 field;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nwall=position;rise=field.xy;",
        );
      s.fragmentShader =
        rangeGLSL +
        strataGLSL +
        rutShader +
        fractureShader +
        "uniform sampler2D canopy;uniform highp sampler2DArray rock;varying vec3 wall;varying vec2 rise;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
    vec2 uv=vec2(wall.x+wall.z*.81,wall.y+.18*wall.x-.12*wall.z);
    vec3 cliff=texture(rock,vec3(uv*.009,2.)).rgb;
    vec3 blocks=texture(rock,vec3(uv*vec2(.034,.016)+cliff.r*.14,2.)).rgb;
    float exposure=smoothstep(.26,.97,length(rise)+blocks.g*.32);
    float fissure=smoothstep(.09,.32,cliff.r*.52+blocks.r*.48);
    vec3 bed=mix(vec3(.066,.063,.059),vec3(.382,.326,.284),fissure);
    float joints=texture(rock,vec3(uv*vec2(.052,.009)+blocks.b*.072,2.)).r; bed*=.39+1.42*joints;
    float bare=exposure*(1.-smoothstep(190.,310.,wall.y)*(1.-exposure));
    diffuseColor.rgb=mix(diffuseColor.rgb,bed,bare*.88);
    float jointDepth=cliffRelief(wall);
    diffuseColor.rgb*=mix(1.,clamp(.64+.9*jointDepth,.28,1.18),bare);
    float arid=smoothstep(100.,345.,wall.z);diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,1.,.97),arid*exposure);
    float cliffs=rockZone(wall)*bare;
    if(cliffs>.001)diffuseColor.rgb=mix(diffuseColor.rgb,lithology(rock,wall,normalize(vec3(rise.x,1.,rise.y)),jointDepth),cliffs);
    float cover=texture2D(canopy,wall.xz/vec2(2048.,8192.)+.5).r;
    float rut=trackDepth(wall.xz);diffuseColor.rgb*=1.-mix(min(.69,rut*3.95),.32*(1.-exp(-rut*4.)),arid);
    diffuseColor.rgb*=(.67+.61*fissure)*(1.-.56*cover);
   `,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <aomap_fragment>",
          `#include <aomap_fragment>
      reflectedLight.directDiffuse*=rangeVisibility(wall);
      reflectedLight.indirectDiffuse*=1.-cliffs*.23*(1.-jointDepth);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
      normal=normalize(mix(normal,faultNormal(-vViewPosition,normal,jointDepth),bare*(1.-.8*cliffs)));`,
        );
    };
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
    geo.setAttribute("field", new T.BufferAttribute(data.field, 3));
    const v = new T.Vector3();
    for (let i = 0; i < data.pos.length; i += 3) {
      v.set(data.field[i], 1, data.field[i + 1]).normalize();
      geo.attributes.normal.setXYZ(i / 3, v.x, v.y, v.z);
      geo.attributes.uv.setXY(
        i / 3,
        data.pos[i] / span,
        data.pos[i + 2] / span,
      );
    }
    const mesh = new T.Mesh(geo, step >= 12 ? horizon : material);
    mesh.userData.rangeCaster = true;
    mesh.castShadow = step <= 4;
    if (bounds) mesh.customDepthMaterial = depth;
    mesh.receiveShadow = true;
    remove(key);
    scene.add(mesh);
    range?.invalidate();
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
    range?.invalidate();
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
              (i * i + j * j > 13 * 13 &&
                !(cx === 8 && cz === -6 && Math.abs(j) <= 7))
            )
              continue;
            const a = cx + i,
              b = cz + j,
              scarp =
                Math.abs(a + 0.5) * span > 270 &&
                Math.abs(a + 0.5) * span < 780 &&
                b <= -1 &&
                b >= -11,
              step =
                r <= 1
                  ? 1
                  : a >= -2 && a <= 19 && b >= -13 && b <= 1 && r <= 11
                    ? r <= 3
                      ? 2
                      : 4
                    : r <= 3 || (scarp && r <= 6)
                      ? 4
                      : r <= 7
                        ? 12
                        : 24;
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
