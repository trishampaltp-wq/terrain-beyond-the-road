import { finishPaint } from "./finish.ts";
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
  glass = metal(0x283e51, 0.59, 0.14),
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
    r
      ? new RoundedBoxGeometry(w, h, d, r < 0.035 ? 1 : 2, r)
      : new T.BoxGeometry(w, h, d),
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
  const o = part(
    g,
    new T.CylinderGeometry(r, r, len, r < 0.045 ? 10 : 32),
    m,
    x,
    y,
    z,
  );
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
    part(g, new T.TorusGeometry(0.22, 0.009, 6, 40), silver, 0, 0, s * 0.154);
    for (let j = 0; j < 10; j++) {
      const a = ((j + 0.5) * Math.PI) / 5;
      box(
        g,
        silver,
        0.139 * Math.sin(a),
        0.139 * Math.cos(a),
        s * 0.157,
        0.025,
        0.159,
        0.015,
        0.005,
      ).rotation.z = -a + 0.12;
    }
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
// Horizontal superellipse sections define shoulder, waist and roof lines.
function shell(g: T.Group, m: T.Material, sections: number[][]) {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = [];
  const sides = 192;
  sections.forEach(([y, width, front, back, power], row) => {
    for (let j = 0; j < sides; j++) {
      // Uniform samples around the perimeter keep long flanks and the wheel cutouts smooth.
      const angle = (j * 2 * Math.PI) / sides;
      const sx = Math.sin(angle),
        sz = Math.cos(angle);
      const norm =
        (Math.abs(sx) ** (2 / power) + Math.abs(sz) ** (2 / power)) **
        (power / 2);
      const z = (front + back) / 2 + ((back - front) * 0.5 * sz) / norm;
      const wheel = Math.hypot(Math.abs(z) - 1.18, y + 0.26);
      const inset =
        y < 0.28 ? 0.32 * (1 - T.MathUtils.smoothstep(wheel, 0.47, 0.535)) : 0;
      const contour =
        y < 0.67 ? 0.031 * Math.cos(2.7 * (Math.abs(z) - 1.18)) : 0;
      positions.push(((width - inset + contour) * sx) / norm, y, z);
      uv.push(j / sides, row / sections.length);
      if (!row) continue;
      const k = row * sides + j,
        next = row * sides + ((j + 1) % sides);
      indices.push(k - sides, next - sides, k, k, next - sides, next);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  part(g, geo, m, 0, 0, 0);
}
function summit(
  body: T.MeshPhysicalMaterial,
  lens: T.Material,
  plate: T.Material,
) {
  const g = new T.Group();
  shell(g, body, [
    [-0.13, 0.78, -1.88, 1.9, 0.28],
    [0, 0.93, -1.97, 1.99, 0.34],
    [0.07, 0.942, -2, 2, 0.32],
    [0.138, 0.936, -2.01, 2.005, 0.3],
    [0.186, 0.93, -2.014, 2.01, 0.29],
    [0.225, 0.935, -2.017, 2.015, 0.28],
    [0.247, 0.94, -2.019, 2.02, 0.27],
    [0.269, 0.952, -2.02, 2.022, 0.26],
    [0.32, 0.958, -2.02, 2.025, 0.23],
    [0.51, 0.986, -1.99, 2.02, 0.24],
    [0.58, 0.957, -1.98, 2.008, 0.22],
    [0.64, 0.94, -1.94, 1.99, 0.23],
    [0.712, 0.875, -1.73, 1.92, 0.25],
    [0.735, 0.74, -1.23, 1.68, 0.25],
    [0.736, 0.01, 0.01, 0.04, 0.25],
  ]);
  shell(g, glass, [
    [0.68, 0.912, -1.05, 1.963, 0.19],
    [0.745, 0.904, -1, 1.949, 0.19],
    [1.19, 0.797, -0.56, 1.735, 0.21],
    [1.265, 0.765, -0.44, 1.69, 0.22],
  ]);
  shell(g, trim, [
    [1.225, 0.8, -0.51, 1.78, 0.23],
    [1.28, 0.807, -0.46, 1.77, 0.23],
    [1.334, 0.731, -0.36, 1.65, 0.26],
    [1.356, 0.51, -0.2, 1.4, 0.27],
    [1.36, 0.01, 0.3, 0.36, 0.3],
  ]);
  const bar = (
    m: T.Material,
    a: number[],
    b: number[],
    w: number,
    h: number,
  ) => {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      mid = start.clone().lerp(end, 0.5);
    const mesh = box(g, m, mid.x, mid.y, mid.z, w, h, start.distanceTo(end));
    mesh.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      end.sub(start).normalize(),
    );
  };
  box(g, trim, 0, -0.1, 0, 1.29, 0.25, 3.92, 0.1);
  box(g, trim, 0, 0.051, -2.013, 1.13, 0.133, 0.088);
  box(g, silver, 0, -0.044, -2.045, 1.17, 0.067, 0.054);
  box(g, trim, 0, 0.808, 1.932, 0.53, 0.023, 0.029).rotation.z = 0.12;
  for (let j = 0; j < 6; j++)
    box(
      g,
      trim,
      0,
      0.777 + j * 0.072,
      1.946 - j * 0.0348,
      1.29,
      0.003,
      0.004,
      0,
    );
  for (const x of [-0.65, 0.65])
    box(g, trim, x, 0.315, 2.014, 0.011, 0.332, 0.017, 0);
  box(g, trim, 0, 0.585, 2.018, 0.186, 0.049, 0.042);
  disc(g, glass, 0, 0.585, 2.045, 0.017, 0.023);
  box(g, trim, 0, 1.369, 0.59, 1.09, 0.021, 1.23, 0.01);
  box(g, glass, 0, 1.378, 0.59, 1.055, 0.013, 1.198);
  box(g, trim, 0, 0.402, -2.009, 1.18, 0.386, 0.082, 0.06);
  for (let i = -7; i <= 7; i++)
    bar(
      silver,
      [i * 0.067, 0.245, -2.057],
      [i * 0.073, 0.56, -2.057],
      0.019,
      0.02,
    );
  box(g, trim, 0, 1.254, 1.78, 1.55, 0.07, 0.29, 0.034);
  box(g, red, 0, 1.245, 1.932, 0.53, 0.03, 0.018);
  box(g, trim, 0, 0.495, 2.026, 1.7, 0.159, 0.046, 0.021);
  box(g, red, 0, 0.53, 2.052, 1.605, 0.028, 0.017);
  box(g, silver, 0, 0.401, 2.039, 1.54, 0.014, 0.022);
  box(g, trim, 0, 0.269, 2.03, 0.57, 0.173, 0.04);
  part(g, new T.PlaneGeometry(0.45, 0.13), plate, 0, 0.27, 2.054);
  box(g, trim, 0, 0.047, 2.01, 1.844, 0.19, 0.144, 0.06);
  box(g, silver, 0, -0.031, 2.066, 1.12, 0.129, 0.058, 0.028);
  for (let i = -3; i <= 3; i++)
    box(g, trim, i * 0.126, -0.028, 2.096, 0.04, 0.072, 0.009);
  for (const s of [-1, 1]) {
    bar(
      body,
      [s * 0.855, 0.696, -0.95],
      [s * 0.744, 1.25, -0.45],
      0.085,
      0.081,
    );
    for (const z of [0.09, 1.03, 1.59])
      bar(
        trim,
        [s * 0.91, 0.713, z],
        [s * 0.786, 1.25, z - 0.04],
        0.045,
        z > 1.5 ? 0.175 : 0.091,
      );
    bar(
      silver,
      [s * 0.913, 0.711, -0.86],
      [s * 0.913, 0.711, 1.59],
      0.018,
      0.023,
    );
    bar(trim, [s * 0.765, 1.32, -0.31], [s * 0.765, 1.32, 1.56], 0.064, 0.065);
    bar(
      silver,
      [s * 0.765, 1.355, -0.22],
      [s * 0.765, 1.355, 1.49],
      0.044,
      0.017,
    );
    box(g, trim, s * 0.966, 0.74, -0.674, 0.201, 0.04, 0.074);
    box(g, body, s * 1.065, 0.807, -0.69, 0.212, 0.127, 0.15, 0.058);
    box(g, silver, s * 1.065, 0.807, -0.612, 0.177, 0.088, 0.014);
    for (const z of [-0.09, 0.931]) {
      box(g, silver, s * 0.99, 0.556, z, 0.027, 0.043, 0.171);
      bar(
        trim,
        [s * 0.951, 0.081, z + 0.131],
        [s * 0.989, 0.557, z + 0.131],
        0.012,
        0.012,
      );
    }
    bar(trim, [s * 0.85, 0.745, -1.04], [s * 0.02, 0.763, -1.05], 0.018, 0.017);
    bar(
      silver,
      [s * 0.013, 0.483, -2.084],
      [s * 0.106, 0.38, -2.084],
      0.026,
      0.027,
    );
    box(g, trim, s * 0.703, 0.177, -1.976, 0.298, 0.149, 0.117, 0.038);
    box(g, silver, s * 0.703, 0.167, -2.038, 0.183, 0.039, 0.016);

    bar(
      body,
      [s * 0.868, 0.689, 1.84],
      [s * 0.736, 1.236, 1.658],
      0.096,
      0.107,
    );
    box(g, trim, s * 0.955, 0.021, 0, 0.108, 0.112, 1.46);
    box(g, silver, s * 0.994, 0.045, 0, 0.04, 0.02, 1.37);
    for (const z of [-1.18, 1.18]) {
      const liner = part(
        g,
        new T.CircleGeometry(0.51, 36, 0, Math.PI),
        rubber,
        s * 0.657,
        -0.261,
        z,
      );
      liner.rotation.y = (s * Math.PI) / 2;
      const arch = part(
        g,
        new T.TorusGeometry(0.505, 0.059, 10, 42, Math.PI),
        trim,
        s * 0.942,
        -0.26,
        z,
      );
      arch.rotation.y = Math.PI / 2;
      arch.scale.z = 1.42;
    }
    bar(
      body,
      [s * 0.462, 0.713, -1.77],
      [s * 0.57, 0.75, -1.025],
      0.055,
      0.028,
    );
    bar(
      trim,
      [s * 0.065, 0.752, -1.014],
      [s * 0.695, 0.767, -0.966],
      0.013,
      0.02,
    );
    bar(
      silver,
      [s * 0.938, 0.681, 0.965],
      [s * 0.827, 0.867, 1.705],
      0.028,
      0.027,
    );
    for (const offset of [0.636, 0.752]) {
      disc(g, silver, s * offset, 0.442, -2.028, 0.054, 0.018);
      disc(g, glass, s * offset, 0.442, -2.043, 0.042, 0.022);
      disc(g, lens, s * offset, 0.442, -2.056, 0.027, 0.009);
    }
    for (let i = 0; i < 4; i++) {
      box(g, red, s * 0.769, 0.425 + i * 0.024, 2.052, 0.076, 0.011, 0.016, 0);
      box(g, trim, s * 0.975, 0.34 + i * 0.037, -0.756, 0.035, 0.017, 0.165, 0);
    }
    box(g, trim, s * 0.783, 0.046, 1.666, 0.32, 0.059, 0.05);
    box(g, rubber, s * 0.827, -0.154, 1.682, 0.29, 0.39, 0.033, 0.014);
    box(g, trim, s * 0.72, 0.478, -1.968, 0.382, 0.175, 0.125, 0.042);
    box(g, lens, s * 0.713, 0.513, -2.034, 0.336, 0.047, 0.025);
    box(g, lens, s * 0.855, 0.435, -2.027, 0.044, 0.153, 0.029);
    box(g, trim, s * 0.789, 0.446, 1.989, 0.209, 0.395, 0.111, 0.05);
    box(g, red, s * 0.825, 0.433, 2.049, 0.06, 0.325, 0.033);
    box(g, red, s * 0.751, 0.575, 2.055, 0.185, 0.045, 0.026);
    box(g, amber, s * 0.763, 0.362, 2.049, 0.034, 0.146, 0.018);
    box(g, silver, s * 0.703, 0.033, 2.089, 0.248, 0.08, 0.034);
    box(g, rubber, s * 0.703, 0.033, 2.109, 0.201, 0.049, 0.015);
    bar(silver, [0, 0.561, 2.071], [s * 0.085, 0.493, 2.071], 0.021, 0.021);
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
  const classic = new T.Group();
  classic.add(...g.children.slice());
  const pearl = paint.clone();
  pearl.color.setHex(0x9d1426);
  const rubyCoat = finishPaint([pearl]),
    classicCoat = finishPaint([paint]);
  const coat: typeof rubyCoat = (d, dt) =>
    (classic.visible ? classicCoat : rubyCoat)(d, dt);
  const sport = summit(
    pearl,
    lens,
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate) }),
  );
  g.add(classic, sport);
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
      opacity: 0.34,
      depthWrite: false,
      color: 0xabc4dc,
    }),
    0,
    0.98,
    1.949,
  );
  function selectBody(modern: boolean) {
    classic.visible = !modern;
    sport.visible = modern;
    pane.position.set(0, modern ? 0.974 : 0.98, modern ? 1.847 : 1.949);
    pane.rotation.x = modern ? -0.452 : 0;
    pane.scale.set(modern ? 0.87 : 1, modern ? 0.96 : 1, 1);
  }
  selectBody(true);
  let stamp = -Infinity,
    frames = 4;
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    time: number,
    enabled: boolean,
  ) {
    frames++;
    const eye = g.worldToLocal(camera.position.clone());
    pane.visible = enabled && eye.z > 2.5;
    if (!pane.visible || frames < 4 || time - stamp < 100) return;
    stamp = time;
    frames = 0;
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
    for (const m of [paint, pearl, silver, glass, ivory, trim, rubber])
      m.envMapIntensity =
        (m === glass ? 1.65 : m === rubber ? 0.09 : 0.55) * (1 - 0.91 * dark);
  }
  // Position the running gear between each pair of simulated wheel hubs.
  const runningGear = [0, 2].map((i) => {
    const axle = new T.Group();
    part(
      axle,
      new T.CylinderGeometry(0.062, 0.062, 1, 18),
      trim,
      0,
      0,
      0,
    ).rotation.z = Math.PI / 2;
    part(axle, new T.SphereGeometry(0.154, 20, 14), trim, 0, 0, 0).scale.set(
      1.16,
      0.91,
      1.05,
    );
    disc(axle, rubber, 0, 0, 0.109, 0.104, 0.06);
    for (const s of [-1, 1]) {
      box(axle, trim, s * 0.346, 0, 0, 0.076, 0.19, 0.166, 0.029);
      disc(axle, silver, s * 0.04, 0, 0.145, 0.009, 0.008);
    }
    bake(axle);
    g.add(axle);
    const left = new T.Vector3(),
      right = new T.Vector3(),
      across = new T.Vector3(1, 0, 0);
    return () => {
      g.worldToLocal(left.copy(wheels[i].position));
      g.worldToLocal(right.copy(wheels[i + 1].position));
      axle.position.lerpVectors(left, right, 0.5);
      axle.scale.x = left.distanceTo(right);
      axle.quaternion.setFromUnitVectors(across, right.sub(left).normalize());
    };
  });
  function alignAxles() {
    for (const update of runningGear) update();
  }
  return { g, wheels, red, reflect, lights, selectBody, alignAxles, coat };
}
export { box, part, disc, bake, metal };
