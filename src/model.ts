import { reflections } from "./lighting.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const metal = (color: number, metalness = 0.28, roughness = 0.48) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const paint = new T.MeshPhysicalMaterial({
    color: 0xd95212,
    metalness: 0.34,
    roughness: 0.28,
    clearcoat: 0.96,
    clearcoatRoughness: 0.17,
  }),
  trim = metal(0x24292c),
  rubber = metal(0x141619, 0, 0.89),
  silver = metal(0xa9aca5, 0.62),
  glass = metal(0x40556a, 0.64, 0.115),
  ivory = metal(0xe9e1cc),
  red = metal(0xd71608),
  amber = metal(0xff9304);
function part(
  g: T.Group,
  geo: T.BufferGeometry,
  m: T.Material,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new T.Mesh(geo, m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function box(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.012,
) {
  return part(
    g,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
function disc(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  len: number,
) {
  const o = part(g, new T.CylinderGeometry(r, r, len, 32), m, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
}
function bake(g: T.Group) {
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  for (const o of [...g.children])
    if (o instanceof T.Mesh) {
      o.updateMatrix();
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material)!.push(geo.applyMatrix4(o.matrix));
      g.remove(o);
    }
  groups.forEach((parts, m) => {
    const mesh = new T.Mesh(mergeGeometries(parts), m);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  });
}
function tyre() {
  const g = new T.Group();
  disc(g, rubber, 0, 0, 0, 0.393, 0.246);
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20;
    for (const s of [-1, 1]) {
      const b = a + 0.038 * s;
      box(
        g,
        rubber,
        0.39 * Math.sin(b),
        0.39 * Math.cos(b),
        s * 0.068,
        0.047,
        0.039,
        0.137,
        0,
      ).rotation.z = -b;
    }
  }
  for (const s of [-1, 1]) {
    part(g, new T.TorusGeometry(0.308, 0.061, 12, 40), rubber, 0, 0, s * 0.089);
    disc(g, silver, 0, 0, s * 0.125, 0.231, 0.018);
    disc(g, trim, 0, 0, s * 0.137, 0.205, 0.018);
    disc(g, silver, 0, 0, s * 0.149, 0.085, 0.032);
    disc(g, trim, 0, 0, s * 0.17, 0.055, 0.018);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      disc(
        g,
        rubber,
        0.157 * Math.sin(a),
        0.157 * Math.cos(a),
        s * 0.147,
        0.034,
        0.01,
      );
      disc(
        g,
        silver,
        0.066 * Math.sin(a),
        0.066 * Math.cos(a),
        s * 0.17,
        0.011,
        0.014,
      );
    }
  }
  bake(g);
  return g;
}
export function vehicle() {
  const lens = new T.MeshStandardMaterial({ color: 0xa7b4bc });
  const panorama = reflections();
  for (const m of [paint, silver, glass, ivory, trim, rubber]) {
    m.envMap = panorama;
    m.envMapIntensity = m === glass ? 1.65 : m === rubber ? 0.09 : 0.55;
  }
  const g = new T.Group();
  box(g, trim, 0, -0.1, 0, 1.48, 0.29, 3.66, 0.08);
  box(g, paint, 0, 0.33, 0, 1.82, 0.57, 3.81, 0.11);
  box(g, paint, 0, 0.048, 0, 1.8, 0.29, 1.42, 0.045);
  box(g, paint, 0, 0.62, -1.28, 1.73, 0.16, 1.24, 0.068);
  box(g, paint, 0, 0.925, 0.585, 1.77, 0.83, 2.62, 0.09);
  box(g, ivory, 0, 1.368, 0.59, 1.87, 0.124, 2.76, 0.052);
  box(g, glass, 0, 0.978, -0.744, 1.58, 0.623, 0.06, 0.03);
  box(g, trim, 0, 0.98, 1.9, 1.65, 0.64, 0.068, 0.032);
  box(g, glass, 0, 0.98, 1.932, 1.55, 0.552, 0.032);
  box(g, trim, 0, 0.365, -1.912, 1.17, 0.455, 0.064);
  for (let i = -5; i <= 5; i++)
    box(g, silver, i * 0.093, 0.365, -1.95, 0.023, 0.4, 0.025);
  for (const s of [-1, 1]) {
    box(g, trim, 0, -0.077, s * 1.944, 1.98, 0.19, 0.21, 0.038);
    box(g, silver, 0, -0.04, s * 2.051, 0.48, 0.128, 0.025);
    box(g, trim, s * 0.91, -0.095, 0, 0.178, 0.085, 1.49);
    for (const z of [-1.18, 1.18]) {
      const geo = new T.TorusGeometry(0.498, 0.075, 8, 32, Math.PI);
      const arch = part(g, geo, trim, s * 0.886, -0.279, z);
      arch.rotation.y = Math.PI / 2;
      arch.scale.z = 1.72;
    }
    for (const z of [-0.065, 1.16]) {
      box(g, trim, s * 0.884, 0.97, z, 0.045, 0.635, 1.155, 0.022);
      box(g, glass, s * 0.912, 0.97, z, 0.024, 0.56, 1.075);
    }
    box(g, trim, s * 0.917, 0.43, 0.36, 0.045, 0.064, 0.216);
    box(g, trim, s * 0.918, 0.338, 0.538, 0.013, 0.61, 0.011);
    box(g, trim, s * 0.996, 0.823, -0.55, 0.245, 0.053, 0.067);
    box(g, trim, s * 1.084, 0.915, -0.55, 0.126, 0.237, 0.183, 0.055);
    box(g, silver, s * 1.084, 0.915, -0.454, 0.104, 0.18, 0.018);
    disc(g, trim, s * 0.729, 0.398, -1.907, 0.158, 0.085);
    disc(g, lens, s * 0.729, 0.398, -1.957, 0.127, 0.028);
    box(g, trim, s * 0.766, 0.319, 1.917, 0.192, 0.49, 0.078, 0.038);
    for (const [y, m] of [
      [0.456, amber],
      [0.314, red],
      [0.177, ivory],
    ] as const)
      disc(g, m, s * 0.766, y, 1.97, 0.061, 0.048);
    for (const y of [0.21, 0.58, 1.176])
      box(g, trim, s * 0.573, y, 1.955, 0.138, 0.05, 0.06);
    for (const y of [1.47, 1.57])
      box(g, trim, s * 0.812, y, 0.61, 0.04, 0.043, 2.47);
    for (const z of [-0.59, 0.19, 1.02, 1.81])
      box(g, trim, s * 0.812, 1.49, z, 0.042, 0.193, 0.046);
  }
  for (let i = 0; i < 10; i++)
    box(g, trim, 0, 1.474, -0.59 + i * 0.266, 1.66, 0.047, 0.065);
  box(g, red, 0, 1.295, 1.97, 0.38, 0.049, 0.046);
  box(g, trim, -0.42, 0.216, 1.978, 0.48, 0.163, 0.035);
  // Rear glass heater, wiper, roof spoiler and recessed LED rings.
  for (let j = 0; j < 8; j++)
    box(g, trim, 0, 0.783 + j * 0.057, 1.951, 1.46, 0.003, 0.004, 0);
  box(g, trim, -0.217, 0.806, 1.977, 0.52, 0.022, 0.026).rotation.z = 0.19;
  box(g, trim, 0, 1.364, 1.991, 1.79, 0.048, 0.16);
  for (const s of [-1, 1]) {
    for (const y of [0.314, 0.456, 0.177]) {
      part(
        g,
        new T.TorusGeometry(0.066, 0.006, 6, 24),
        silver,
        s * 0.766,
        y,
        1.99,
      );
    }
    box(g, trim, s * 0.76, 0.59, 1.924, 0.206, 0.034, 0.065);
    box(g, silver, s * 0.66, -0.16, 2.04, 0.15, 0.092, 0.078, 0.03);
    box(g, trim, s * 0.66, -0.16, 2.082, 0.083, 0.048, 0.01);
    for (const z of [-0.55, 0.65])
      for (const y of [0.219, 0.53])
        box(g, trim, s * 0.922, y, z, 0.025, 0.048, 0.09);
    box(g, trim, s * 0.917, 0.095, 0, 0.033, 0.05, 1.47);
    box(g, silver, s * 0.914, 0.603, 0, 0.019, 0.013, 3.54);
    disc(g, silver, s * 0.73, 0.4, -1.969, 0.106, 0.012);
    part(
      g,
      new T.TorusGeometry(0.104, 0.013, 8, 40),
      lens,
      s * 0.73,
      0.4,
      -1.982,
    );
  }
  const plate = document.createElement("canvas");
  plate.width = 384;
  plate.height = 110;
  const c = plate.getContext("2d")!;
  c.fillStyle = "#f7ead0";
  c.font = "bold 78px Arial";
  c.textAlign = "center";
  c.fillText("TRN  01", 192, 84);
  part(
    g,
    new T.PlaneGeometry(0.44, 0.133),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate) }),
    -0.42,
    0.216,
    2,
  );
  bake(g);
  const spare = tyre();
  spare.position.set(0.22, 0.666, 2.085);
  g.add(spare);
  const wheels = Array.from({ length: 4 }, () => {
    const w = new T.Group();
    const t = spare.clone();
    t.position.setScalar(0);
    t.rotation.y = Math.PI / 2;
    w.add(t);
    return w;
  });
  // A tinted, reduced-rate view behind the SUV for the flat tailgate glass.
  const target = new T.WebGLRenderTarget(320, 112);
  target.texture.repeat.x = -1;
  target.texture.offset.x = 1;
  const rear = new T.PerspectiveCamera(31, 320 / 112, 0.1, 1200);
  const pane = part(
    g,
    new T.PlaneGeometry(1.5, 0.512),
    new T.MeshBasicMaterial({
      map: target.texture,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      color: 0xabc4dc,
    }),
    0,
    0.98,
    1.949,
  );
  let stamp = -Infinity;
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    time: number,
    enabled: boolean,
  ) {
    const eye = g.worldToLocal(camera.position.clone());
    pane.visible = enabled && eye.z > 2.5;
    if (!pane.visible || time - stamp < 100) return;
    stamp = time;
    rear.position.copy(g.localToWorld(new T.Vector3(0, 0.98, 2.6)));
    rear.up.set(0, 1, 0).applyQuaternion(g.quaternion);
    rear.lookAt(
      g.localToWorld(new T.Vector3(-eye.x, 1.08 - eye.y + 0.98, eye.z + 0.64)),
    );
    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    g.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, rear);
    renderer.setRenderTarget(null);
    g.visible = true;
    renderer.shadowMap.autoUpdate = auto;
  }
  function lights(beam: number, dark: number) {
    lens.emissive.setHex(beam === 2 ? 0xc4eaff : 0xffdda6);
    lens.emissiveIntensity = beam === 2 ? 3 : beam ? 1.5 : 0;
    for (const m of [paint, silver, glass, ivory, trim, rubber])
      m.envMapIntensity =
        (m === glass ? 1.65 : m === rubber ? 0.09 : 0.55) * (1 - 0.91 * dark);
  }
  return { g, wheels, red, reflect, lights };
}
export { box, part, disc, bake, metal };
