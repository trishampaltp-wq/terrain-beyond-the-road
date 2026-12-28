import { sculpt } from "./sculpt.ts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fleet, type GarageId } from "./fleet.ts";
type Point = [number, number, number];
type Skin = T.MeshStandardMaterial;
// Horizontal sections: elevation, half beam, nose, tail, corner radius.
type Section = [number, number, number, number, number];
export function coachwork(id: Exclude<GarageId, "classic">, envMap: T.Texture) {
  const spec = fleet[id],
    w = spec.bodyWidth,
    l = spec.length,
    a = spec.base / 2;
  const short = id === "briar",
    wagon = short || id === "atlas",
    race = id === "tempest";
  const belt = race ? 1.08 : wagon ? 0.63 : 0.665,
    top = race ? 2.16 : wagon ? 1.28 : 1.263;
  const toe = race ? 0.055 : -0.115,
    front = -l + 0.12,
    back = l - 0.102;
  const cabFront = wagon ? -0.87 : race ? front + 0.23 : -0.98,
    cabBack = wagon ? back - 0.055 : race ? -0.64 : 0.53;
  const roofFront = cabFront + (race ? 0.32 : wagon ? 0.29 : 0.46),
    roofBack = cabBack - (wagon ? 0.12 : 0.13);
  const body = new T.Group();
  const paintwork = new T.MeshPhysicalMaterial({
    color: short ? 0x485331 : wagon ? 0xefd7a7 : race ? 0xf1e6d2 : 0xe6c399,
    metalness: 0.5,
    roughness: 0.29,
    clearcoat: 0.79,
    clearcoatRoughness: 0.19,
    envMap,
  });
  function finish(color: number, metalness: number, roughness: number) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMap,
      envMapIntensity: 0.4,
    });
  }
  const dark = finish(0x181d23, 0.22, 0.6),
    alloy = finish(0xa7adb1, 0.84, 0.25),
    trim = finish(0x373e46, 0.54, 0.4);
  const smoked = new T.MeshPhysicalMaterial({
    color: 0x284056,
    roughness: 0.13,
    metalness: 0.53,
    clearcoat: 0.94,
    envMap,
    envMapIntensity: 0.25,
  });
  const rear = finish(0x8a0605, 0.2, 0.28),
    head = finish(0xd4e7f5, 0.36, 0.17),
    amber = finish(0xff7210, 0.27, 0.25);
  rear.emissive.setHex(0xff1607);
  head.emissive.setHex(0xfff0d3);
  const groups = new Map<Skin, T.BufferGeometry[]>();
  function add(m: Skin, g: T.BufferGeometry) {
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m)!.push(g);
  }
  function loft(m: Skin, rows: Section[], x = 0, segments = 8) {
    const points: number[] = [],
      indices: number[] = [],
      stride = segments + 1,
      n = 4 * stride;
    for (const [y, width, z0, z1, r] of rows) {
      for (let j = 0; j < n; j++) {
        const corner = Math.floor(j / stride),
          ang =
            (corner * Math.PI) / 2 + ((j % stride) * Math.PI) / (2 * segments);
        points.push(
          x +
            (corner === 0 || corner === 3 ? width - r : r - width) +
            r * Math.cos(ang),
          y,
          (corner < 2 ? z1 - r : z0 + r) + r * Math.sin(ang),
        );
      }
    }
    const last = (rows.length - 1) * n;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      for (let b = 0; b < last; b += n)
        indices.push(b + j, b + j + n, b + k, b + k, b + j + n, b + k + n);
      if (j > 0 && j < n - 1) indices.push(0, j, k, last, last + k, last + j);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(m, geo);
  }
  function band(
    m: Skin,
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    d: number,
    r = Math.min(width, d) * 0.33,
  ) {
    const lip = Math.min(width, h, d) * 0.16,
      half = width / 2;
    const row = (dy: number, b: number): Section => [
      y + dy,
      half - b,
      z - d / 2 + b,
      z + d / 2 - b,
      Math.max(0.001, r - b),
    ];
    loft(
      m,
      [
        row(-h / 2, lip),
        row(-h / 2 + lip, 0),
        row(h / 2 - lip, 0),
        row(h / 2, lip),
      ],
      x,
      r < 0.012 ? 1 : r < 0.06 ? 3 : 6,
    );
  }
  function tube(m: Skin, r: number, ...points: Point[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(
      m,
      new T.TubeGeometry(
        path,
        points.length === 2 ? 1 : Math.min(60, points.length * 5),
        r,
        10,
        false,
      ),
    );
  }
  // Narrow inner tub and pressed outer skins share real axle centres.
  loft(dark, [
    [toe, w * 0.63, front, back, 0.14],
    [toe + 0.08, w * 0.69, front, back, 0.14],
    [belt - 0.12, w * 0.68, front, back, 0.13],
  ]);
  const wheelArch = spec.radius + (race ? 0.15 : 0.117);
  const hub = 0.02 - spec.rest + (spec.mass * 9.81) / (4 * spec.spring);
  function arch(z: number) {
    const t = Math.abs(Math.abs(z) - a) / wheelArch;
    return Math.max(toe, hub + wheelArch * Math.sqrt(Math.max(0, 1 - t * t)));
  }
  for (const sign of [-1, 1]) {
    const pos: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= 240; i++) {
      const z = T.MathUtils.lerp(front, back, i / 240),
        low = arch(z);
      const taper =
        0.098 * T.MathUtils.smoothstep(Math.abs(z), l - 0.33, l - 0.09);
      const flare = Math.exp(-(((Math.abs(z) - a) / 0.53) ** 2));
      const outside = w - 0.052 - taper + 0.041 * flare;
      const sill: [number, number][] = [
        [w * 0.63, low],
        [outside - 0.055, low],
        [outside, low + 0.037],
        [outside - 0.014, (low + belt) * 0.48],
        [outside + 0.015, belt - 0.137 + (0.039 * z) / l],
        [outside, belt - 0.046],
        [outside - 0.05, belt - 0.007],
        [w * 0.55, belt - 0.01],
      ];
      for (const [x, y] of sill) pos.push(sign * x, y, z);
      if (i)
        for (let j = 0; j < 7; j++) {
          const k = (i - 1) * 8 + j;
          if (sign > 0) ix.push(k, k + 1, k + 8, k + 1, k + 9, k + 8);
          else ix.push(k, k + 8, k + 1, k + 1, k + 8, k + 9);
        }
    }
    const skin = new T.BufferGeometry();
    skin.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    skin.setIndex(ix);
    skin.computeVertexNormals();
    add(paintwork, skin);
    for (const axle of [-a, a]) {
      const rim: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const z = axle + wheelArch * Math.sin((i / 32 - 0.5) * Math.PI);
        if (z >= front && z <= back)
          rim.push([
            sign *
              (w -
                0.036 -
                0.098 *
                  T.MathUtils.smoothstep(Math.abs(z), l - 0.33, l - 0.09)),
            arch(z) + 0.024,
            z,
          ]);
      }
      tube(race ? paintwork : dark, race ? 0.065 : 0.047, ...rim);
    }
    tube(
      trim,
      0.045,
      [sign * (w - 0.13), toe + 0.015, -a + wheelArch],
      [sign * w, toe, -0.4],
      [sign * w, toe, 0.4],
      [sign * (w - 0.13), toe + 0.015, a - wheelArch],
    );
  }
  loft(paintwork, [
    [belt - 0.17, w - 0.09, front, back, 0.115],
    [belt - 0.065, w - 0.034, front, back, 0.125],
    [belt - 0.008, w - 0.086, front + 0.094, back - 0.046, 0.115],
    [belt + 0.008, w - 0.17, front + 0.18, back - 0.08, 0.13],
  ]);
  const glassW = w - 0.11,
    roofW = w - (race ? 0.234 : 0.205);
  loft(smoked, [
    [belt, glassW, cabFront, cabBack, 0.118],
    [belt + 0.114, glassW - 0.009, cabFront + 0.049, cabBack - 0.02, 0.124],
    [top - 0.11, roofW + 0.032, roofFront - 0.039, roofBack + 0.038, 0.118],
    [top - 0.054, roofW, roofFront, roofBack, 0.135],
  ]);
  loft(short ? dark : paintwork, [
    [top - 0.089, roofW + 0.029, roofFront - 0.035, roofBack + 0.039, 0.13],
    [top - 0.039, roofW + 0.023, roofFront - 0.036, roofBack + 0.031, 0.14],
    [top, roofW - 0.065, roofFront + 0.045, roofBack - 0.044, 0.135],
    [top + 0.022, roofW - 0.2, roofFront + 0.17, roofBack - 0.15, 0.12],
  ]);
  for (const side of [-1, 1]) {
    const x = side * (w - 0.03),
      gx = side * (glassW - 0.035),
      rx = side * (roofW - 0.028);
    tube(
      paintwork,
      0.056,
      [gx, belt, cabFront + 0.035],
      [gx, belt + 0.107, cabFront + 0.086],
      [rx, top - 0.073, roofFront + 0.036],
    );
    tube(
      paintwork,
      wagon ? 0.105 : 0.072,
      [gx, belt, cabBack - 0.056],
      [rx, top - 0.07, roofBack - 0.056],
    );
    for (const z of short
      ? [0.36]
      : wagon
        ? [0.268, 1.03]
        : [cabBack - 0.215]) {
      tube(
        dark,
        0.046,
        [side * glassW, belt, z],
        [side * (roofW + 0.025), top - 0.064, z],
      );
    }
    tube(
      alloy,
      0.012,
      [side * glassW, belt + 0.006, cabFront + 0.12],
      [side * glassW, belt + 0.006, cabBack - 0.12],
    );
    for (const z of short
      ? [0.36]
      : wagon
        ? [0.26, 1.035]
        : [cabBack - 0.176]) {
      band(trim, x, belt - 0.139, z - 0.17, 0.065, 0.055, 0.203);
      band(
        alloy,
        side * (w + 0.005),
        belt - 0.132,
        z - 0.17,
        0.022,
        0.025,
        0.143,
      );
      tube(
        dark,
        0.005,
        [x, belt - 0.043, z],
        [side * (w - 0.026), belt - 0.18, z],
        [side * (w - 0.04), Math.max(arch(z) + 0.038, toe + 0.045), z],
      );
    }
    tube(
      dark,
      0.032,
      [gx, belt + 0.077, cabFront + 0.224],
      [side * (w + 0.074), belt + 0.129, cabFront + 0.244],
    );
    band(
      dark,
      side * (w + 0.109),
      belt + 0.157,
      cabFront + 0.233,
      0.208,
      0.14,
      0.135,
    );
    band(
      alloy,
      side * (w + 0.109),
      belt + 0.157,
      cabFront + 0.3,
      0.171,
      0.104,
      0.016,
    );
    if (id === "atlas") {
      tube(
        trim,
        0.027,
        [rx * 0.87, top - 0.024, roofFront + 0.185],
        [rx * 0.87, top + 0.057, roofFront + 0.293],
        [rx * 0.87, top + 0.057, roofBack - 0.29],
        [rx * 0.87, top - 0.024, roofBack - 0.191],
      );
    } else if (id === "pickup") {
      band(
        paintwork,
        side * (w - 0.093),
        belt + 0.045,
        (cabBack + back) / 2,
        0.128,
        0.111,
        back - cabBack,
      );
      band(
        dark,
        side * (w - 0.094),
        belt + 0.11,
        (cabBack + back) / 2,
        0.139,
        0.028,
        back - cabBack,
      );
    }
  }
  // Ribbed load tray and rollover hoop for the pickup.
  if (id === "pickup") {
    band(
      dark,
      0,
      belt + 0.012,
      (cabBack + back) / 2,
      2 * w - 0.3,
      0.024,
      back - cabBack - 0.06,
    );
    for (let j = -6; j <= 6; j++)
      band(
        trim,
        j * 0.107,
        belt + 0.032,
        (cabBack + back) / 2,
        0.039,
        0.021,
        back - cabBack - 0.19,
      );
    band(paintwork, 0, belt + 0.049, back - 0.045, w * 1.72, 0.117, 0.093);
    const hoop = dark,
      x = w - 0.205,
      z = cabBack + 0.183;
    tube(
      hoop,
      0.049,
      [-x, belt, z],
      [-x, top - 0.13, z],
      [-x + 0.12, top - 0.034, z],
      [x - 0.12, top - 0.034, z],
      [x, top - 0.13, z],
      [x, belt, z],
    );
    for (const side of [-1, 1])
      tube(
        hoop,
        0.044,
        [side * x, top - 0.151, z],
        [side * x, belt + 0.08, back - 0.37],
      );
  }
  for (const side of [-1, 1]) {
    const x = side * (w - 0.272);
    tube(
      paintwork,
      0.017,
      [x * 0.79, belt + 0.006, front + 0.21],
      [x * 0.91, belt + 0.018, cabFront - 0.15],
      [x, belt + 0.009, cabFront + 0.027],
    );
    band(dark, x, belt - 0.168, front, 0.38, 0.168, 0.132);

    if (wagon) {
      add(
        alloy,
        new T.TorusGeometry(0.111, 0.016, 10, 36).translate(
          x,
          belt - 0.181,
          front - 0.079,
        ),
      );
      add(
        head,
        new T.SphereGeometry(0.106, 28, 16)
          .scale(1, 1, 0.39)
          .translate(x, belt - 0.181, front - 0.077),
      );
    } else
      for (const j of [-1, 1]) {
        const cx = x + j * 0.079;
        add(
          alloy,
          new T.TorusGeometry(0.048, 0.008, 8, 32).translate(
            cx,
            belt - 0.163,
            front - 0.071,
          ),
        );
        add(
          head,
          new T.SphereGeometry(0.043, 20, 12)
            .scale(1, 1, 0.44)
            .translate(cx, belt - 0.163, front - 0.07),
        );
      }
    if (!wagon) band(head, x, belt - 0.104, front - 0.073, 0.325, 0.013, 0.018);
    band(
      trim,
      side * (w - 0.278),
      toe + 0.153,
      front - 0.097,
      0.187,
      0.084,
      0.031,
    );
    band(
      head,
      side * (w - 0.278),
      toe + 0.153,
      front - 0.114,
      0.121,
      0.027,
      0.012,
    );
    for (let j = 0; j < 3; j++)
      band(
        trim,
        side * (w - 0.028),
        belt - 0.213 - 0.037 * j,
        -a + wheelArch + 0.072,
        0.022,
        0.014,
        0.124,
      );

    band(
      amber,
      x + side * 0.139,
      belt - 0.213,
      front - 0.067,
      0.054,
      0.033,
      0.021,
    );
    band(dark, side * (w - 0.189), belt - 0.176, back, 0.199, 0.323, 0.118);
    for (const y of [-0.115, -0.065, 0.063, 0.113])
      band(
        rear,
        side * (w - 0.189),
        belt - 0.176 + y,
        back + 0.066,
        0.153,
        0.033,
        0.021,
      );
    band(
      alloy,
      side * (w - 0.189),
      belt - 0.177,
      back + 0.065,
      0.148,
      0.027,
      0.02,
    );
  }
  for (const sign of [-1, 1]) {
    const z = sign === 1 ? back : front;
    band(
      paintwork,
      0,
      belt * 0.5,
      z - sign * 0.078,
      w * 1.795,
      belt - 0.116,
      0.19,
    );
    band(
      wagon ? alloy : race ? trim : dark,
      0,
      toe + 0.153,
      z,
      w * 1.94,
      0.19,
      0.198,
    );
    band(alloy, 0, toe + 0.083, z + sign * 0.045, w * 1.42, 0.053, 0.113);
  }
  band(dark, 0, belt - 0.248, front - 0.037, 2 * w - 0.92, 0.32, 0.102);
  if (short) {
    for (let j = -3; j <= 3; j++)
      band(
        paintwork,
        j * 0.107,
        belt - 0.244,
        front - 0.092,
        0.042,
        0.323,
        0.022,
      );
  } else
    for (let j = -2; j <= 2; j++)
      band(
        trim,
        0,
        belt - 0.242 + j * 0.056,
        front - 0.09,
        2 * w - 0.97,
        0.018,
        0.015,
      );
  band(alloy, 0, belt - 0.244, front - 0.097, 0.142, 0.079, 0.018);
  band(dark, 0, belt - 0.131, back + 0.026, w * 1.28, 0.076, 0.024);
  band(alloy, 0, belt - 0.24, back + 0.039, 0.178, 0.043, 0.021);
  band(dark, 0, belt - 0.374, back + 0.036, 0.413, 0.117, 0.048);
  band(alloy, 0, belt - 0.371, back + 0.064, 0.334, 0.073, 0.01);
  if (wagon) {
    band(dark, 0, top - 0.069, roofBack + 0.075, w * 1.58, 0.052, 0.205);
    band(rear, 0, top - 0.074, roofBack + 0.18, 0.436, 0.025, 0.015);
    tube(
      trim,
      0.013,
      [-0.36, belt + 0.091, cabBack + 0.016],
      [0.24, belt + 0.137, cabBack + 0.016],
    );
  }

  if (id === "atlas") {
    const canvas = finish(0x635935, 0.04, 0.89),
      leather = finish(0x995d31, 0.07, 0.59);
    for (const z of [0.25, 0.6, 0.95, 1.3])
      band(trim, 0, top + 0.07, z, 1.32, 0.045, 0.047);
    for (const side of [-1, 1]) {
      band(dark, side * 0.65, top + 0.142, 0.78, 0.034, 0.04, 1.15);
      for (const z of [0.23, 1.33])
        band(dark, side * 0.65, top + 0.085, z, 0.031, 0.16, 0.035);
      band(
        side < 0 ? canvas : leather,
        side * 0.292,
        top + 0.238,
        0.78,
        0.565,
        0.29,
        0.98,
        0.1,
      );
      for (const z of [0.51, 1.06])
        band(dark, side * 0.292, top + 0.24, z, 0.579, 0.303, 0.039);
    }
  }
  if (race) {
    const red = finish(0xc32216, 0.19, 0.36);
    const start = cabBack + 0.025;
    band(
      paintwork,
      0,
      (top + belt) / 2 - 0.04,
      (start + back) / 2,
      2 * w - 0.096,
      top - belt + 0.035,
      back - start,
      0.088,
    );
    band(dark, 0, top + 0.041, roofFront + 0.07, 1.68, 0.116, 0.157);
    for (let j = -3; j <= 3; j++)
      band(
        head,
        0.231 * j,
        top + 0.046,
        roofFront - 0.012,
        0.177,
        0.081,
        0.032,
      );
    // Recessed radiator, skid plate and recovery eyes inside the brush guard.
    band(dark, 0, 0.53, front - 0.038, 1.41, 0.43, 0.095);
    for (let j = 0; j < 5; j++)
      band(trim, 0, 0.38 + 0.064 * j, front - 0.09, 1.35, 0.024, 0.023);
    band(alloy, 0, 0.179, front - 0.098, 1.47, 0.181, 0.044);
    for (const sign of [-1, 1]) {
      add(
        red,
        new T.TorusGeometry(0.069, 0.019, 8, 20).translate(
          sign * 0.59,
          0.079,
          front - 0.131,
        ),
      );
      band(amber, sign * 1.068, 0.82, front - 0.031, 0.094, 0.168, 0.064);
      band(trim, sign * 0.955, 0.516, front - 0.044, 0.208, 0.21, 0.055);
      band(head, sign * 0.955, 0.516, front - 0.076, 0.163, 0.137, 0.031);
      // Cab and service panels follow the beltline above the arches.
      band(red, sign * (w - 0.018), 0.783, -1.139, 0.046, 0.393, 0.87);
      band(red, sign * (w - 0.028), 0.468, 0.079, 0.044, 0.467, 1.231);
      for (const z of [-0.604, 0.747])
        band(trim, sign * (w - 0.008), 0.549, z, 0.03, 0.811, 0.025);
      for (let i = 0; i < 5; i++)
        band(dark, sign * w, 0.49 + i * 0.055, 0.048, 0.023, 0.024, 0.631);
    }
    for (const y of [0.39, 0.86])
      tube(dark, 0.032, [-1, y, front - 0.147], [1, y, front - 0.147]);
    for (const s of [-1, 1]) {
      for (const x of [0.66, 0.99])
        tube(
          dark,
          0.034,
          [s * x, 0.17, front - 0.061],
          [s * x, 0.41, front - 0.154],
          [s * x, 0.87, front - 0.154],
        );
      band(red, s * 0.86, 1.5, back, 0.32, 0.92, 0.035);
      const stripe = (pts: number[][]) => {
        const g = new T.BufferGeometry();
        g.setAttribute(
          "position",
          new T.Float32BufferAttribute(
            pts.flatMap(([z, y]) => [s * (w - 0.046), y, z]),
            3,
          ),
        );
        g.setIndex([0, 1, 2, 0, 2, 3]);
        g.computeVertexNormals();
        add(red, g);
      };
      stripe([
        [start + 0.1, 1.04],
        [0.54, 2.01],
        [1.02, 2.01],
        [0.09, 1.04],
      ]);
      stripe([
        [1.08, 1.04],
        [back - 0.1, 1.04],
        [back - 0.1, 2.01],
        [2.21, 2.01],
      ]);
      // Stencilled race number on the side lockers.
      const digits = ["111100111001111", "111101101101111", "010110010010111"];
      digits.forEach((bits, i) =>
        [...bits].forEach((bit, k) => {
          if (bit === "1")
            band(
              dark,
              s * (w - 0.041),
              1.567 - 0.066 * Math.floor(k / 3),
              1.08 - s * ((i - 1) * 0.249 + ((k % 3) - 1) * 0.064),
              0.017,
              0.068,
              0.066,
            );
        }),
      );
    }
  }
  // Embossed tail badge.
  const glyphs = [
    "1111100100001000010000100",
    "1111110000111101000011111",
    "1111010001111101010010010",
    "1111010001111101010010010",
    "0111010001111111000110001",
    "1111100100001000010011111",
    "1000111001101011001110001",
  ];
  glyphs.forEach((bits, i) => {
    for (let k = 0; k < 25; k++)
      if (bits[k] === "1")
        band(
          alloy,
          (i - 3) * 0.097 + ((k % 5) - 2) * 0.011,
          belt - 0.13 + (2 - Math.floor(k / 5)) * 0.011,
          back + 0.041,
          0.011,
          0.011,
          0.009,
        );
  });
  for (const side of [-1, 1]) {
    tube(
      trim,
      0.013,
      [side * (w - 0.09), belt - 0.038, front + 0.16],
      [side * (w - 0.034), belt - 0.051, -a],
      [side * (w - 0.049), belt - 0.07, 0],
      [side * (w - 0.034), belt - 0.051, a],
      [side * (w - 0.09), belt - 0.042, back - 0.16],
    );
    tube(
      dark,
      0.014,
      [side * 0.52, belt + 0.026, cabFront - 0.04],
      [side * 0.35, belt + 0.066, cabFront + 0.003],
      [side * 0.06, belt + 0.071, cabFront + 0.008],
    );
  }
  for (const [material, shapes] of groups) {
    material.side = T.DoubleSide;
    const meshes = shapes.map((g) => {
      g.deleteAttribute("uv");
      return g;
    });
    const merged = mergeGeometries(meshes);
    shapes.length = 0;
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = id + " " + material.color.getHexString();
    body.add(mesh);
  }
  if (id === "pickup") sculpt(body, id, paintwork, smoked, envMap);
  return {
    body,
    paintwork,
    light: (power: number, stop: number, night: number) => {
      head.emissiveIntensity = power;
      rear.emissiveIntensity = stop;
      for (const material of groups.keys())
        material.envMapIntensity =
          (material === smoked ? 0.55 : 0.46) * (1 - night * 0.94);
    },
  };
}
