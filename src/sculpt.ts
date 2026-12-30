import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fleet } from "./fleet.ts";
type Truck = "pickup" | "tempest";
const cylinderAxis = new T.Vector3(0, 1, 0);
export function alignShaft(
  mesh: T.Mesh,
  origin: T.Vector3,
  end: T.Vector3,
  axis: T.Vector3,
) {
  mesh.position.lerpVectors(origin, end, 0.5);
  axis.subVectors(end, origin);
  mesh.scale.set(1, axis.length(), 1);
  mesh.quaternion.setFromUnitVectors(cylinderAxis, axis.normalize());
}
const smooth = T.MathUtils.smoothstep;

// Split long edges before bending a panel. Shared midpoints keep bevel seams closed.
function subdivide(g: T.BufferGeometry) {
  const p = Array.from(g.attributes.position.array),
    indices: number[] = [],
    cache = new Map<number, number>();
  const sq = (a: number, b: number) =>
    (p[3 * a] - p[3 * b]) ** 2 +
    (p[3 * a + 1] - p[3 * b + 1]) ** 2 +
    (p[3 * a + 2] - p[3 * b + 2]) ** 2;
  function split(a: number, b: number, c: number) {
    const ab = sq(a, b),
      bc = sq(b, c),
      ca = sq(c, a);
    if (Math.max(ab, bc, ca) < 0.028) {
      indices.push(a, b, c);
      return;
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b];
    const k = Math.min(a, b) * 1e7 + Math.max(a, b);
    let m = cache.get(k);
    if (m === undefined) {
      m = p.length / 3;
      cache.set(k, m);
      for (let i = 0; i < 3; i++) p.push((p[3 * a + i] + p[3 * b + i]) * 0.5);
    }
    split(a, m, c);
    split(m, b, c);
  }
  const ix = g.index!.array;
  for (let j = 0; j < ix.length; j += 3) split(ix[j], ix[j + 1], ix[j + 2]);
  const result = new T.BufferGeometry();
  result.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  result.setIndex(indices);
  return result;
}

export function sculpt(
  body: T.Group,
  id: Truck,
  paint: T.MeshPhysicalMaterial,
  glass: T.MeshPhysicalMaterial,
  envMap: T.Texture,
) {
  const truck = id === "tempest",
    spec = fleet[id],
    w = spec.bodyWidth,
    l = spec.length;
  Object.assign(paint, {
    clearcoat: 1,
    clearcoatRoughness: 0.102,
    metalness: 0.52,
    roughness: 0.267,
  });
  Object.assign(glass, {
    metalness: 0.06,
    roughness: 0.087,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transmission: 0.69,
    thickness: 0.018,
    ior: 1.49,
    side: T.FrontSide,
  });
  glass.color.setHex(0x708994);
  // Longitudinal stations give beam, shoulder rise and roof sweep in metres.
  const curve = new T.CatmullRomCurve3(
    (truck
      ? [
          [-0.143, -0.104, 0.17],
          [-0.021, 0.018, 0.067],
          [0.038, 0.021, 0],
          [-0.009, 0, 0],
          [-0.017, 0.01, 0],
          [0.004, 0.019, 0],
          [0.026, 0.008, 0],
          [0.002, -0.02, 0],
          [-0.134, -0.1, -0.12],
        ]
      : [
          [-0.16, -0.147, 0.16],
          [0.003, -0.047, 0.074],
          [0.067, 0.018, 0.016],
          [-0.008, 0.02, 0.032],
          [-0.021, 0.037, 0],
          [0.003, 0.009, -0.02],
          [0.062, 0.012, -0.042],
          [0.006, -0.006, -0.06],
          [-0.14, -0.079, -0.08],
        ]
    ).map((a) => new T.Vector3(...a)),
    false,
    "catmullrom",
    0.48,
  );
  const belt = truck ? 1.04 : 0.665,
    roof = truck ? 2.15 : 1.32;
  const dark = new T.MeshStandardMaterial({ color: 0x12151a, roughness: 0.81 });
  const drl = new T.MeshStandardMaterial({
    color: 0xe7eef1,
    emissive: 0xfff4df,
    emissiveIntensity: 1.48,
  });
  const lens = new T.MeshPhysicalMaterial({
    envMap,
    roughness: 0.085,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    clearcoat: 1,
  });
  function panel(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    b: number,
    h: number,
    d: number,
    r: number,
  ) {
    const geo = new RoundedBoxGeometry(b, h, d, 2, r).translate(x, y, z);
    const o = new T.Mesh(geo, m);
    body.add(o);
    return o;
  }
  for (const s of [-1, 1]) {
    const x = s * (truck ? 0.838 : 0.688),
      z = -l + (truck ? 0.026 : 0.017);
    panel(
      lens,
      x,
      truck ? 0.55 : 0.5,
      z,
      truck ? 0.28 : 0.373,
      truck ? 0.246 : 0.174,
      0.039,
      0.016,
    );
    panel(
      drl,
      x,
      truck ? 0.681 : 0.567,
      z - 0.013,
      truck ? 0.292 : 0.325,
      0.016,
      0.016,
      0.007,
    );
    panel(
      lens,
      s * (w - (truck ? 0.157 : 0.189)),
      truck ? 0.352 : 0.49,
      l - 0.027,
      0.157,
      0.32,
      0.032,
      0.012,
    );
    const seatZ = truck ? -0.984 : 0.314;
    panel(dark, s * 0.39, belt + 0.073, seatZ, 0.424, 0.443, 0.135, 0.052);
    panel(dark, s * 0.39, belt + 0.328, seatZ, 0.27, 0.144, 0.117, 0.044);
  }
  panel(
    dark,
    0,
    belt + 0.015,
    truck ? -2.13 : -0.69,
    w * 1.48,
    0.109,
    0.337,
    0.04,
  );
  const section = new T.Vector3();
  for (const o of body.children) {
    if (!(o instanceof T.Mesh)) continue;
    const g = o.geometry.index ? subdivide(o.geometry) : o.geometry;
    const pos = g.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      let x = pos.getX(j),
        y = pos.getY(j),
        z = pos.getZ(j);
      curve.getPoint(T.MathUtils.clamp((z / l + 1) * 0.5, 0, 1), section);
      const side = Math.min(1, Math.abs(x) / w),
        rise = smooth(y, belt - 0.065, roof),
        crown = side ** 4;
      const waist = Math.sin(Math.PI * smooth(y, -0.11, belt));
      const fender = Math.exp(-(((Math.abs(z) - spec.base / 2) / 0.49) ** 2));
      x *=
        1 +
        (section.x +
          0.045 * waist +
          0.071 * fender * (1 - rise) -
          rise * (truck ? 0.128 : 0.04) -
          0.048 * smooth(y, roof - 0.132, roof)) /
          w;
      y +=
        section.y * smooth(y, -0.12, belt) -
        crown * (0.055 + 0.036 * rise) +
        0.027 * waist +
        0.028 * fender;
      z +=
        rise * section.z +
        Math.sign(-z) * smooth(Math.abs(z), l - 0.67, l) * crown * 0.12;
      if (truck && z < -0.59) z += 0.139 * rise * smooth(-z, 1.3, 2.46);
      pos.setXYZ(j, x, y, z);
    }
    g.computeVertexNormals();
    o.geometry = g;
  }
  // Recessed dark tubs sit behind the flared arch lips.
  const tubs: T.BufferGeometry[] = [];
  for (const sign of [-1, 1])
    for (const a of [-1, 1]) {
      const y = truck ? -0.51 : -0.355,
        r = spec.radius + (truck ? 0.154 : 0.109);
      const geo = new T.CylinderGeometry(
        r,
        r,
        0.4,
        44,
        1,
        true,
        -Math.PI / 2,
        Math.PI,
      );
      geo.rotateZ(Math.PI / 2);
      geo.rotateX(-Math.PI / 2);
      geo.translate(sign * (w - 0.19), y, (a * spec.base) / 2);
      tubs.push(geo);
    }
  dark.side = T.DoubleSide;
  body.add(new T.Mesh(mergeGeometries(tubs), dark));
}

export function alloyWheel(id: Truck, envMap: T.Texture) {
  const r = fleet[id].radius,
    h = id === "tempest" ? 0.197 : 0.135,
    rad = r * (id === "tempest" ? 0.529 : 0.591);
  const unit = new T.Group();
  const steel = new T.MeshStandardMaterial({
    color: id === "tempest" ? 0xc2ac84 : 0x969fa7,
    envMapIntensity: 0.41,
    roughness: 0.238,
    metalness: 0.83,
    envMap,
  });
  const rubber = new T.MeshStandardMaterial({
    color: 0x1e2022,
    metalness: 0,
    roughness: 0.85,
  });
  const rotor = new T.MeshStandardMaterial({
    color: 0x43474b,
    envMapIntensity: 0.22,
    roughness: 0.49,
    metalness: 0.69,
    envMap,
  });
  const ring = (profile: number[][]) =>
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      64,
    ).rotateZ(-Math.PI / 2);
  const tread: T.BufferGeometry[] = [
    ring([
      [rad, -h],
      [r * 0.79, -h],
      [r * 0.91, -h * 0.93],
      [r * 0.968, -h * 0.74],
      [r * 0.969, h * 0.74],
      [r * 0.91, h * 0.93],
      [r * 0.79, h],
      [rad, h],
      [rad, -h],
    ]),
  ];
  const blocks = id === "tempest" ? 42 : 54;
  for (let i = 0; i < blocks; i++)
    for (const s of [-1, 1]) {
      const a = (Math.PI * 2 * (i + s * 0.13)) / blocks;
      tread.push(
        new T.BoxGeometry(
          h * 0.91,
          0.044 * r,
          (id === "tempest" ? 0.108 : 0.082) * r,
        )
          .rotateY(s * 0.22)
          .translate(s * h * 0.48, r * (id === "tempest" ? 0.975 : 0.978), 0)
          .rotateX(a),
      );
    }
  const spokes: T.BufferGeometry[] = [
    ring([
      [rad, -h],
      [rad, h],
      [rad * 0.93, h],
      [rad * 0.92, -h],
      [rad, -h],
    ]),
    new T.CylinderGeometry(rad * 0.27, rad * 0.31, 0.056, 32)
      .rotateZ(-Math.PI / 2)
      .translate(h * 0.69, 0, 0),
  ];
  const count = id === "tempest" ? 16 : 10;
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    spokes.push(
      new RoundedBoxGeometry(0.036, rad * 0.787, 0.039, 1, 0.008)
        .rotateZ(-0.24)
        .translate(h * 0.76, rad * 0.583, 0)
        .rotateX(a),
    );
    if (i % 2 === 0)
      spokes.push(
        new T.CylinderGeometry(0.012, 0.012, 0.022, 6)
          .rotateZ(Math.PI / 2)
          .translate(h * 0.69 + 0.032, 0.185 * rad, 0)
          .rotateX(a),
      );
  }
  function batch(parts: T.BufferGeometry[], material: T.Material) {
    const mesh = new T.Mesh(
      mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))),
      material,
    );
    mesh.castShadow = mesh.receiveShadow = true;
    unit.add(mesh);
  }
  rubber.side = steel.side = T.DoubleSide;

  // Machined lip and recessed fasteners share the existing material batches.
  spokes.push(
    ring([
      [rad * 0.89, h],
      [rad * 0.93, h + 0.008],
      [rad * 1.04, h + 0.008],
      [rad * 1.06, h - 0.01],
      [rad, h - 0.018],
    ]),
  );
  for (let j = 0; j < count * 2; j++) {
    const a = (j * Math.PI) / count;
    tread.push(
      new T.CylinderGeometry(0.007, 0.007, 0.004, 8)
        .rotateZ(Math.PI / 2)
        .translate(h + 0.009, rad * 0.975, 0)
        .rotateX(a),
    );
  }
  batch(tread, rubber);
  batch(spokes, steel);
  batch(
    [
      new T.CylinderGeometry(rad * 0.787, rad * 0.787, 0.028, 48)
        .rotateZ(Math.PI / 2)
        .translate(h * 0.31, 0, 0),
    ],
    rotor,
  );
  const caliper = new T.Mesh(
    new RoundedBoxGeometry(0.039, rad * 0.68, rad * 0.248, 2, 0.012),
    new T.MeshStandardMaterial({ color: 0xac2717, roughness: 0.38 }),
  );
  caliper.position.set(h * 0.36, 0, rad * 0.692);
  const brake = new T.Group();
  brake.add(caliper);
  for (const sign of [-1, 1]) {
    const piston = new T.Mesh(
      new T.CylinderGeometry(rad * 0.108, rad * 0.108, 0.011, 16),
      steel,
    );
    piston.rotation.z = Math.PI / 2;
    piston.position.set(h * 0.36 + 0.02, sign * rad * 0.145, rad * 0.692);
    brake.add(piston);
  }
  unit.add(brake);
  brake.name = "caliper";
  return unit;
}
