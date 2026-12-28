import { sleeve } from "./sleeve.ts";
import * as T from "three";
import { part, bake, metal } from "./model.ts";
const V = T.Vector3;
export function driver(
  root: T.Group,
  column: T.Group,
  lever: T.Group,
  rim: number,
) {
  const body = new T.Group(),
    head = new T.Group();
  root.add(body);
  body.add(head);
  const suit = metal(0x354556, 0.04, 0.83),
    leather = metal(0x24282a, 0.05, 0.66),
    stripe = metal(0xbb6935, 0.08, 0.59),
    shell = metal(0xc6c4bb, 0.21, 0.41),
    visor = metal(0x182331, 0.5, 0.18);
  for (const m of [suit, leather, stripe, shell, visor]) {
    m.emissive.copy(m.color);
    m.emissiveIntensity = 0.21;
  }
  function oval(
    group: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    const mesh = part(group, new T.SphereGeometry(1, 20, 14), m, x, y, z);
    mesh.scale.set(a, b, c);
    return mesh;
  }
  oval(body, suit, 0.38, 0.716, 0.342, 0.215, 0.338, 0.139);
  oval(body, leather, 0.38, 0.939, 0.349, 0.103, 0.105, 0.095);
  oval(head, shell, 0.38, 1.079, 0.344, 0.134, 0.154, 0.149);
  oval(head, visor, 0.38, 1.086, 0.285, 0.139, 0.085, 0.119);
  oval(head, leather, 0.38, 1.002, 0.258, 0.109, 0.047, 0.092);
  for (const s of [-1, 1]) {
    oval(body, suit, 0.38 + s * 0.102, 0.39, 0.124, 0.093, 0.095, 0.254);
    oval(
      body,
      leather,
      0.38 + s * 0.12,
      0.235,
      -0.064,
      0.071,
      0.195,
      0.076,
    ).rotation.x = 0.43;
    oval(
      body,
      leather,
      0.38 + s * 0.099,
      0.722,
      0.221,
      0.026,
      0.265,
      0.023,
    ).rotation.z = -s * 0.21;
  }
  bake(body);
  const torso = body.children.filter((c) => c !== head);
  for (const side of [-1, 1]) {
    oval(head, leather, 0.38 + side * 0.129, 1.065, 0.336, 0.012, 0.043, 0.04);
    oval(head, stripe, 0.38 + side * 0.14, 1.065, 0.336, 0.006, 0.022, 0.022);
  }
  bake(head);
  const pivot = new T.Group();
  body.add(pivot);
  pivot.position.set(0.38, 0.97, 0.346);
  pivot.add(head);
  head.position.copy(pivot.position).negate();

  let lean = 0,
    nod = 0,
    bounce = 0,
    previousSpeed = 0;
  const arms = [-1, 1].map((side) => {
    const glove = new T.Group();
    body.add(glove);
    oval(glove, leather, 0, 0, 0.017, 0.045, 0.063, 0.039);
    oval(glove, stripe, 0.003, 0, 0.053, 0.023, 0.035, 0.004);
    for (let i = 0; i < 4; i++)
      oval(
        glove,
        leather,
        side * 0.009,
        0.034 - i * 0.022,
        -0.013,
        0.04,
        0.012,
        0.024,
      );
    oval(
      glove,
      leather,
      -side * 0.032,
      0.029,
      0.008,
      0.017,
      0.039,
      0.022,
    ).rotation.z = -side * 0.54;
    oval(glove, leather, 0, -0.018, 0.069, 0.043, 0.043, 0.029);
    for (let i = 0; i < 4; i++) {
      const y = 0.035 - 0.022 * i;
      oval(glove, leather, -side * 0.022, y, -0.034, 0.021, 0.01, 0.017);
      oval(glove, suit, side * 0.017, y, 0.044, 0.016, 0.01, 0.009);
    }
    oval(glove, suit, 0, -0.018, 0.082, 0.052, 0.05, 0.023);
    oval(glove, stripe, 0, -0.018, 0.089, 0.052, 0.05, 0.009);
    bake(glove);
    const shoulder = new V(0.382 + side * 0.172, 0.824, 0.304),
      elbow = new V(),
      wrist = new V(),
      knob = new V(),
      flex = sleeve(body,suit);
    const axisArm = new V(),
      pole = new V(),
      rotation = new T.Quaternion();
    return (angle: number, reach: number) => {
      const turn = grips[side < 0 ? 0 : 1].turn;
      const lift = grips[side < 0 ? 0 : 1].lift;
      shoulder.x = 0.382 + side * 0.172 + lean;
      shoulder.z =
        nod + 0.304 - side * 0.022 * Math.tanh(angle * 0.48) - 0.037 * reach;
      shoulder.y = bounce + 0.824 - 0.015 * reach;
      const a = turn + side * 0.16;
      glove.position
        .set(side * rim * Math.cos(a), side * rim * Math.sin(a), 0.047 * lift)
        .applyQuaternion(column.quaternion)
        .add(column.position);
      glove.quaternion
        .copy(column.quaternion)
        .multiply(rotation.setFromAxisAngle(zAxis, turn));
      if (side < 0 && reach > 0) {
        knob
          .set(0, 0.193, 0)
          .applyQuaternion(lever.quaternion)
          .add(lever.position);
        glove.position.lerp(knob, reach);
        glove.position.y += 0.084 * Math.sin(Math.PI * reach);
        glove.quaternion.slerp(rest, reach);
      }
      wrist
        .set(0, -0.018, 0.071)
        .applyQuaternion(glove.quaternion)
        .add(glove.position);

      // Two-link solve with a downward, outboard elbow pole.
      axisArm.subVectors(wrist, shoulder);
      const length = Math.max(0.001, axisArm.length());
      axisArm.divideScalar(length);
      pole.set(side * 0.36, -1, 0.48);
      pole.addScaledVector(axisArm, -pole.dot(axisArm)).normalize();
      const along =
        (length * length + 0.31 * 0.31 - 0.285 * 0.285) / (2 * length);
      elbow
        .copy(shoulder)
        .addScaledVector(axisArm, along)
        .addScaledVector(
          pole,
          Math.sqrt(Math.max(0, 0.31 * 0.31 - along * along)),
        );
      flex(shoulder, elbow, wrist);
    };
  });
  const zAxis = new V(0, 0, 1),
    rest = new T.Quaternion();
  const grips = [-1, 1].map((side) => ({
    turn: 0,
    lift: 0,
    side,
    phase: 1,
    from: 0,
    to: 0,
    offset: 0,
  }));
  let last = 0,
    time = 1;
  return (
    angle: number,
    gear: number,
    dt: number,
    firstPerson: boolean,
    speed = 0,
    yaw = 0,
    vertical = 0,
  ) => {
    const accel = T.MathUtils.clamp(
      (speed - previousSpeed) / Math.max(0.008, dt),
      -8,
      6,
    );
    previousSpeed = speed;
    lean = T.MathUtils.damp(
      lean,
      T.MathUtils.clamp(speed * yaw * 0.006, -0.056, 0.056),
      6,
      dt,
    );
    nod = T.MathUtils.damp(nod, accel * 0.005, 7, dt);
    bounce = T.MathUtils.damp(
      bounce,
      T.MathUtils.clamp(-vertical * 0.006, -0.021, 0.021),
      12,
      dt,
    );
    pivot.position.set(0.38 + lean, 0.97 + bounce, 0.346 + nod);
    pivot.rotation.z = -lean * 1.6;
    for (const piece of torso)
      piece.position.set(lean * 0.6, bounce, nod * 0.6);

    head.visible = !firstPerson;
    for (const piece of torso) piece.visible = !firstPerson;
    if (last && gear !== last) time = 0;
    last = gear;
    time += dt;
    const reach =
      T.MathUtils.smootherstep(time, 0, 0.19) *
      (1 - T.MathUtils.smootherstep(time, 0.31, 0.56));
    pivot.rotation.y = T.MathUtils.damp(
      pivot.rotation.y,
      0.24 * Math.tanh(angle * 0.52) + 0.09 * reach,
      5,
      dt,
    );
    pivot.rotation.x = T.MathUtils.damp(
      pivot.rotation.x,
      nod * 1.6 - 0.14 * reach,
      8,
      dt,
    );
    for (const g of grips) {
      const target = angle - g.offset;
      if (
        g.phase === 1 &&
        Math.abs(target) > (g.side * target > 0 ? 0.98 : 1.34) &&
        reach < 0.02 &&
        grips.every((other) => other.phase === 1)
      ) {
        g.phase = 0;
        g.from = g.turn;
        g.to = -Math.sign(target) * 0.49;
      }
      if (g.phase < 1) {
        g.phase = Math.min(1, g.phase + dt / 0.205);
        g.lift = Math.sin(Math.PI * g.phase);
        g.turn = T.MathUtils.lerp(
          g.from,
          g.to,
          T.MathUtils.smootherstep(g.phase, 0, 1),
        );
        g.offset = angle - g.turn;
      } else {
        g.turn = T.MathUtils.clamp(target, -1.4, 1.4);
        g.offset = angle - g.turn;
        if (
          Math.abs(angle) < 0.09 &&
          Math.abs(g.offset) > 0.12 &&
          reach < 0.02 &&
          grips.every((other) => other.phase === 1)
        ) {
          g.phase = 0;
          g.from = g.turn;
          g.to = angle;
        }
      }
    }
    for (const move of arms) move(angle, reach);
  };
}
