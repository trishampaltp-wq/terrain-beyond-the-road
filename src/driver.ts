import * as T from "three";
import { part, bake, metal } from "./model.ts";
const V = T.Vector3;
export function driver(root: T.Group, column: T.Group, lever: T.Group) {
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
  bake(head);
  const axis = new V(0, 1, 0),
    delta = new V();
  function sleeve(r: number) {
    const mesh = part(
      body,
      new T.CapsuleGeometry(r, 0.16, 5, 14),
      suit,
      0,
      0,
      0,
    );
    return (a: T.Vector3, b: T.Vector3) => {
      mesh.position.lerpVectors(a, b, 0.5);
      mesh.scale.y = (a.distanceTo(b) + 0.046) / (0.16 + 2 * r);
      mesh.quaternion.setFromUnitVectors(
        axis,
        delta.subVectors(b, a).normalize(),
      );
    };
  }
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
    bake(glove);
    const shoulder = new V(0.38 + side * 0.172, 0.824, 0.304),
      elbow = new V(),
      wrist = new V(),
      knob = new V(),
      upper = sleeve(0.066),
      lower = sleeve(0.051);
    return (angle: number, reach: number) => {
      // Hands regrip in staggered intervals on multi-turn steering.
      const phase = (angle + side * 0.19) / 1.75;
      const base = Math.floor(phase);
      const turn =
        angle -
        1.75 * (base + T.MathUtils.smoothstep(phase - base, 0.39, 0.61));
      const lift = T.MathUtils.smoothstep(
        Math.abs(phase - Math.round(phase)),
        0.34,
        0.5,
      );
      const a = turn + side * 0.16;
      glove.position
        .set(
          side * 0.226 * Math.cos(a),
          side * 0.226 * Math.sin(a),
          0.047 * lift,
        )
        .applyQuaternion(column.quaternion)
        .add(column.position);
      glove.quaternion
        .copy(column.quaternion)
        .multiply(new T.Quaternion().setFromAxisAngle(zAxis, turn));
      if (side < 0 && reach > 0) {
        knob
          .set(0, 0.193, 0)
          .applyQuaternion(lever.quaternion)
          .add(lever.position);
        glove.position.lerp(knob, reach);
        glove.position.y += 0.084 * Math.sin(Math.PI * reach);
        glove.quaternion.slerp(rest, reach);
      }
      wrist.copy(glove.position);
      wrist.z += 0.063;
      elbow.lerpVectors(shoulder, wrist, 0.54);
      elbow.y -= Math.sqrt(
        Math.max(0.007, 0.091 - shoulder.distanceToSquared(wrist) * 0.25),
      );
      elbow.x += side * 0.044;
      elbow.z += 0.053;
      upper(shoulder, elbow);
      lower(elbow, wrist);
    };
  });
  const zAxis = new V(0, 0, 1),
    rest = new T.Quaternion();
  let last = 0,
    time = 1;
  return (angle: number, gear: number, dt: number, firstPerson: boolean) => {
    head.visible = !firstPerson;
    for (const piece of torso) piece.visible = !firstPerson;
    if (last && gear !== last) time = 0;
    last = gear;
    time += dt;
    const reach =
      T.MathUtils.smoothstep(time, 0, 0.17) *
      (1 - T.MathUtils.smoothstep(time, 0.27, 0.49));
    for (const move of arms) move(angle, reach);
  };
}
