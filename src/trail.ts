import * as T from "three";
import type { Drive } from "./drive.ts";
import { finishPaint } from "./finish.ts";
import { box, metal } from "./model.ts";

export function grainMap() {
  const data = new Uint8Array(64 * 64 * 4);
  let seed = 719;
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    data.set(
      [96 + ((seed >>> 23) & 63), 96 + ((seed >>> 12) & 63), 251, 255],
      i,
    );
  }
  const tex = new T.DataTexture(data, 64, 64);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function trail(
  scene: T.Group,
  g: T.Group,
  wheels: T.Group[],
  envMap: T.Texture,
) {
  const body = new T.Group(),
    wheel = new T.Group();
  const grain = grainMap();
  const make = (color: number, roughness: number, metalness = 0, detail = 0) =>
    new T.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      envMap,
      normalMap: detail ? grain : null,
      normalScale: new T.Vector2(detail, detail),
    });
  const lamp = (color: number) => {
    const m = make(color, 0.2, 0.12);
    m.emissive.setHex(color);
    m.emissiveIntensity = 0;
    return m;
  };
  const paintwork = make(0x284b42, 0.32, 0.34, 0.043);
  paintwork.clearcoat = 0.83;
  paintwork.clearcoatRoughness = 0.17;
  const mats: Record<string, T.MeshPhysicalMaterial> = {
    Enamel: paintwork,
    Ivory: make(0xebe1c6, 0.36, 0.23, 0.06),
    Glass: make(0x819c9d, 0.085),
    Mirror: make(0xe5e8e9, 0.08, 0.97),
    Lens: make(0xf9fafa, 0.12),
    Seal: make(0x151618, 0.8, 0, 0.35),
    Trim: make(0x282e30, 0.56, 0.06, 0.23),
    Fastener: make(0xb0aaa1, 0.32, 0.76),
    Hardware: make(0x545a5a, 0.42, 0.64, 0.11),
    Alloy: make(0xc5c1b5, 0.31, 0.74, 0.09),
    Tyre: make(0x16191a, 0.8, 0, 0.48),
    Tread: make(0x121414, 0.88, 0, 0.65),
    Rim: make(0x88877e, 0.42, 0.61, 0.08),
    Stud: make(0xe1dfda, 0.19, 0.8),
    Rotor: make(0x999b96, 0.38, 0.77, 0.19),
    Hub: make(0x373c3e, 0.38, 0.55),
    Left: lamp(0xff7607),
    Right: lamp(0xff7607),
    Beam: lamp(0xfff1d6),
    Stop: lamp(0xe21a0c),
    Reverse: lamp(0xfff9f1),
  };
  for (const m of [mats.Glass, mats.Lens]) {
    m.transparent = true;
    m.depthWrite = false;
    m.opacity = m === mats.Glass ? 0.134 : 0.105;
    m.side = T.DoubleSide;
    m.ior = 1.51;
  }
  const coat = finishPaint(
    [paintwork, mats.Trim, mats.Tyre, mats.Tread, mats.Rim],
    2,
  );
  for (const obj of [...scene.children] as T.Mesh[]) {
    const m = mats[obj.name];
    obj.material = m;
    obj.castShadow = !m.transparent;
    obj.receiveShadow = true;
    (["Tyre", "Tread", "Rim", "Stud", "Rotor", "Hub"].includes(obj.name)
      ? wheel
      : body
    ).add(obj);
  }
  g.add(body);
  const spare = wheel.clone();
  spare.rotation.y = -Math.PI / 2;
  spare.position.set(0, 0.614, 1.984);
  body.add(spare);
  const tyres = wheels.map((w, i) => {
    const t = wheel.clone();
    t.scale.x = i % 2 ? 1 : -1;
    w.add(t);
    return t;
  });
  const badge = document.createElement("canvas");
  badge.width = 512;
  badge.height = 128;
  const ctx = badge.getContext("2d")!;
  ctx.font = "bold 73px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#d6d5c9";
  ctx.fillText("T E R R A I N", 256, 91);
  const map = new T.CanvasTexture(badge);
  map.colorSpace = T.SRGBColorSpace;
  const plate = new T.Mesh(
    new T.PlaneGeometry(0.349, 0.09),
    new T.MeshStandardMaterial({ map, alphaTest: 0.44 }),
  );
  plate.position.set(0, 0.324, -1.933);
  plate.rotation.y = Math.PI;
  body.add(plate);
  const links: T.Mesh[] = [];
  const axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  function rod(radius: number, mat: T.Material) {
    const r = new T.Mesh(new T.CylinderGeometry(radius, radius, 1, 12), mat);
    body.add(r);
    links.push(r);
    return (a: T.Vector3, b: T.Vector3) => {
      r.position.lerpVectors(a, b, 0.5);
      r.scale.y = a.distanceTo(b);
      r.quaternion.setFromUnitVectors(axis, delta.subVectors(b, a).normalize());
    };
  }
  const arms = wheels.map((_, i) => {
    const pivot = new T.Group(),
      s = i % 2 ? 1 : -1;
    const caliper = box(
      pivot,
      metal(0x963f25),
      0,
      0.026,
      0.141,
      0.092,
      0.136,
      0.063,
      0.022,
    );
    caliper.position.x = -s * 0.013;
    body.add(pivot);
    const pin = new T.Vector3(-s * 0.171, 0, 0.164);
    const anchor = new T.Vector3(s * 0.424, -0.121, i < 2 ? -0.438 : 0.438);
    const arm = rod(0.035, mats.Hardware),
      knuckle = rod(0.026, mats.Alloy),
      joint = new T.Vector3();
    return {
      pivot,
      joint,
      move(d: Drive) {
        const center = g.worldToLocal(pivot.position.copy(wheels[i].position));
        pivot.rotation.y = d.car.wheelInfos[i].steering;
        joint.copy(pin).applyQuaternion(pivot.quaternion).add(center);
        knuckle(center, joint);
        arm(anchor, delta.copy(center).setX(s * 0.47));
      },
    };
  });
  const tie = rod(0.021, mats.Alloy);
  const shafts = [0, 2].map((i) => {
    const shaft = rod(0.047, mats.Hardware),
      origin = new T.Vector3(0, -0.106, 0),
      end = new T.Vector3();
    return () =>
      shaft(
        origin,
        end.lerpVectors(
          arms[i].pivot.position,
          arms[i + 1].pivot.position,
          0.5,
        ),
      );
  });
  const tail = new T.PointLight(0xff210a, 0, 3.1);
  tail.position.set(0, -0.23, 2.4);
  body.add(tail);
  const flash = [-1, 1].map((s) => {
    const l = new T.PointLight(0xff7708, 0, 2.5);
    l.position.set(0.94 * s, 0.26, 1.96);
    body.add(l);
    return l;
  });
  const fine = [body, ...tyres, spare].flatMap((o) =>
    o.children.filter((c) =>
      ["Stud", "Fastener", "Rotor", "Hardware"].includes(c.name),
    ),
  );
  let lastNear = true;
  function update(
    d: Drive,
    distance: number,
    signal: number,
    beam: number,
    dark: number,
  ) {
    const near = distance < 17;
    if (near !== lastNear) {
      for (const o of [...fine, ...links, ...arms.map((a) => a.pivot)])
        o.visible = near;
      lastNear = near;
    }
    if (near) {
      for (const a of arms) a.move(d);
      tie(arms[0].joint, arms[1].joint);
      for (const move of shafts) move();
    }
    for (const m of Object.values(mats))
      m.envMapIntensity = (m === mats.Mirror ? 1 : 0.58) * (1 - 0.94 * dark);
    mats.Beam.emissiveIntensity = beam === 2 ? 6 : beam ? 2.8 : 0;
    mats.Stop.emissiveIntensity = d.braking ? 3.8 : beam ? 0.57 : 0;
    mats.Reverse.emissiveIntensity = d.gear < 0 ? 2.7 : 0;
    tail.color.setHex(d.gear < 0 ? 0xffefd1 : 0xff2007);
    tail.intensity =
      (0.04 + 0.96 * dark) *
      (d.gear < 0 ? 2 : d.braking ? 1.15 : beam ? 0.18 : 0);
    [mats.Left, mats.Right].forEach((m, i) => {
      m.emissiveIntensity = signal & (1 << i) ? 3 : 0;
      flash[i].intensity = m.emissiveIntensity * 0.64;
    });
  }
  return { id: "classic" as const, body, tyres, paintwork, coat, update };
}
