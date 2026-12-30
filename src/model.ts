import stepNormal from "../assets/fleet/step-NORMAL.png?url";
import stepAO from "../assets/fleet/step-AO.png?url";
import { alignShaft, alloyWheel } from "./sculpt.ts";
import { fleet, roster, type GarageId } from "./fleet.ts";
import { finishPaint } from "./finish.ts";
import hdr from "../assets/pass/dawn.hdr?url";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const metal = (color: number, metalness = 0.28, roughness = 0.48) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const trim = metal(0x24292c),
  rubber = metal(0x141619, 0, 0.89),
  silver = metal(0xa9aca5, 0.62),
  red = metal(0xd71608);
function part(
  g: T.Object3D,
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
    r && Math.min(w, h, d) > 0.026
      ? new RoundedBoxGeometry(w, h, d, r < 0.055 ? 1 : 2, r)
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
    mesh.castShadow = m !== silver && m !== red;
    mesh.receiveShadow = true;
    g.add(mesh);
  });
}
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import wheelUrl from "../assets/fleet/mud.glb?url";
import { coachwork } from "./coachwork.ts";
import { assemble } from "./garage.ts";
import briar from "../assets/fleet/briar.glb?url";
import atlas from "../assets/fleet/atlas.glb?url";
import tempest from "../assets/fleet/tempest.glb?url";
import classicUrl from "../assets/fleet/trail.glb?url";
import { trail } from "./trail.ts";

export async function vehicle() {
  const panorama = await new HDRLoader().loadAsync(hdr);
  panorama.mapping = T.EquirectangularReflectionMapping;
  const g = new T.Group(),
    wheels = Array.from({ length: 4 }, () => new T.Group());
  const gold = metal(0xb4812a);
  const loader = new GLTFLoader();
  const brake = { value: 0 },
    beam = { value: 0 };
  const tread = await loader.loadAsync(wheelUrl);
  const tyre = tread.scene.children[0] as T.Mesh;
  const classic = trail(
    (await loader.loadAsync(classicUrl)).scene,
    g,
    wheels,
    panorama,
  );
  const bounds = new T.Box3().setFromBufferAttribute(
    tyre.geometry.attributes.position as T.BufferAttribute,
  );
  const size = bounds.getSize(new T.Vector3());
  tyre.geometry.center();
  const [normalMap, aoMap] = await Promise.all(
    [stepNormal, stepAO].map((url) => new T.TextureLoader().loadAsync(url)),
  );
  for (const t of [normalMap, aoMap]) {
    t.wrapT = T.RepeatWrapping;
    t.repeat.y = 7;
    t.anisotropy = 4;
  }
  const treadPlate = new T.MeshStandardMaterial({
    color: 0x898987,
    roughnessMap: aoMap,
    roughness: 0.63,
    metalness: 0.69,
    normalMap,
    aoMap,
    envMap: panorama,
  });
  function collectGlass(body: T.Group) {
    const glazing = new Set<T.MeshPhysicalMaterial>();
    body.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        o.material instanceof T.MeshPhysicalMaterial &&
        (o.material.name === "Glass" || o.material.transmission > 0)
      )
        glazing.add(o.material);
    });
    return glazing;
  }
  const models = await Promise.all(
    roster.map(async (id) => {
      if (id === "classic")
        return { ...classic, glazing: collectGlass(classic.body) };

      const spec = fleet[id],
        { body, paintwork, light } =
          id === "pickup"
            ? coachwork(id, panorama)
            : assemble(
                (await loader.loadAsync({ briar, atlas, tempest }[id])).scene,
                panorama,
              );
      // Rolled rocker guards turn back into the step mounts at each end.
      const rails = new T.Group();
      const span = spec.base - 2 * spec.radius - 0.48;
      for (const side of [-1, 1]) {
        const x = side * (spec.bodyWidth - 0.03),
          y = id === "tempest" ? -0.13 : -0.155;
        const path = new T.CatmullRomCurve3(
          [-1, -0.9, -0.72, 0, 0.72, 0.9, 1].map(
            (t) =>
              new T.Vector3(
                x +
                  side * (0.124 - 0.25 * Math.max(0, (Math.abs(t) - 0.8) * 5)),
                y - 0.019,
                t * span * 0.48,
              ),
          ),
        );
        part(
          rails,
          new T.TubeGeometry(
            path,
            32,
            id === "tempest" ? 0.046 : 0.032,
            10,
            false,
          ),
          id === "briar" || id === "atlas" ? silver : trim,
          0,
          0,
          0,
        );
        for (const t of [-0.35, 0.35])
          box(
            rails,
            silver,
            x + side * 0.121,
            y - 0.018,
            t * span,
            0.078,
            0.078,
            0.064,
            0.024,
          );
        box(body, trim, x, y, 0, 0.199, 0.053, span, 0.018);
        for (const z of [-span * 0.35, span * 0.35])
          box(body, trim, x * 0.78, y + 0.026, z, 0.48, 0.05, 0.086);
        part(
          body,
          new T.PlaneGeometry(0.177, span - 0.044).rotateX(-Math.PI / 2),
          treadPlate,
          x,
          y + 0.027,
          0,
        );
      }
      bake(rails);
      body.add(rails);
      if (id === "briar" || id === "atlas" || id === "tempest") {
        const cabinDetail = new T.Group();
        const upholstery = metal(
          id === "atlas" ? 0x633b24 : 0x17191c,
          0.04,
          0.72,
        );
        const truck = id === "tempest",
          y = truck ? 1.1 : 0.658,
          z = truck ? -1.06 : 0.302;
        for (const s of [-1, 1]) {
          for (let k = -3; k <= 3; k++)
            box(
              cabinDetail,
              upholstery,
              s * 0.37 + 0.049 * k,
              y + 0.064,
              z - 0.072,
              0.048,
              0.356,
              0.036,
              0.014,
            );
          if (truck)
            for (const offset of [-0.097, 0.097])
              box(
                cabinDetail,
                red,
                s * 0.37 + offset,
                y + 0.075,
                z - 0.094,
                0.042,
                0.391,
                0.019,
              );
          else {
            box(
              cabinDetail,
              upholstery,
              s * 0.297,
              0.687,
              id === "atlas" ? 1.32 : 1.109,
              0.588,
              0.384,
              0.129,
              0.054,
            );
            const x = s * (spec.bodyWidth - 0.111);
            box(cabinDetail, trim, x, 0.937, -0.19, 0.044, 0.549, 0.033);
          }
        }
        bake(cabinDetail);
        body.add(cabinDetail);
      }
      const coat = finishPaint([paintwork]);
      g.add(body);

      const width = id === "tempest" ? 0.4 : 0.27;
      const vintage = id === "atlas" || id === "briar";
      const rim = new T.MeshStandardMaterial({
        color: id === "atlas" ? 0xbab5a4 : 0xf6e2b7,
        metalness: 0.48,
        roughness: 0.37,
        envMap: panorama,
      });
      const chrome = new T.MeshStandardMaterial({
        color: 0xdce0e1,
        metalness: 0.86,
        roughness: 0.2,
        envMap: panorama,
      });
      const alloy =
        id === "pickup" || id === "tempest" ? alloyWheel(id, panorama) : null;
      const tyres = wheels.map((w, i) => {
        if (alloy) {
          const unit = alloy.clone();
          unit.scale.x = i % 2 ? 1 : -1;
          w.add(unit);
          return unit;
        }
        const t = tyre.clone();
        t.scale.set(
          ((i % 2 ? -1 : 1) * width) / size.x,
          (2 * spec.radius) / size.y,
          (2 * spec.radius) / size.z,
        );
        t.castShadow = t.receiveShadow = true;
        const unit = new T.Group();
        unit.add(t);
        if (vintage) {
          for (const side of [-1, 1]) {
            const cap = new T.Mesh(
              new T.SphereGeometry(spec.radius * 0.201, 24, 12),
              chrome,
            );
            cap.scale.x = 0.45;
            cap.position.x = side * 0.149;
            const lip = new T.Mesh(
              new T.TorusGeometry(
                spec.radius * 0.38,
                spec.radius * 0.103,
                12,
                36,
              ),
              rim,
            );
            lip.rotation.y = Math.PI / 2;
            lip.position.x = side * 0.13;
            unit.add(cap, lip);
            const fittings = new T.Group();
            const slots = id === "atlas" ? 12 : 10;
            for (let j = 0; j < slots; j++) {
              const a = (j * Math.PI * 2) / slots;
              const radial = (r: number) => [r * Math.cos(a), r * Math.sin(a)];
              const [y, z] = radial(spec.radius * 0.36);
              part(
                fittings,
                new T.CylinderGeometry(0.019, 0.019, 0.009, 12),
                rubber,
                side * (0.13 + spec.radius * 0.102),
                y,
                z,
              ).rotation.z = Math.PI / 2;
              if (j % 2 === 0)
                part(
                  fittings,
                  new T.CylinderGeometry(0.012, 0.012, 0.025, 6),
                  chrome,
                  side * 0.176,
                  y * 0.675,
                  z * 0.675,
                ).rotation.z = Math.PI / 2;
            }
            bake(fittings);
            unit.add(fittings);
          }
        }
        w.add(unit);
        return unit;
      });
      if (vintage || id === "tempest") {
        const spare = tyres[0].clone();
        spare.rotation.y = Math.PI / 2;
        spare.position.set(
          0,
          id === "tempest" ? 1.19 : 0.59,
          spec.length + width / 2 - 0.047,
        );
        body.add(spare);
      }
      return {
        id,
        body,
        tyres,
        paintwork,
        coat,
        light,
        glazing: collectGlass(body),
      };
    }),
  );
  const originals = models.map((m) => m.paintwork.color.clone());
  let active = models[0];
  function repaint(color: string) {
    if (color) active.paintwork.color.set(color);
    else active.paintwork.color.copy(originals[models.indexOf(active)]);
  }
  function selectBody(id: GarageId) {
    for (const model of models) {
      model.body.visible = model.id === id;
      for (const t of model.tyres) t.visible = model.body.visible;
      if (model.body.visible) active = model;
    }
  }
  selectBody("classic");
  const coat: typeof active.coat = (d, dt) => {
    active.coat(d, dt);
    brake.value = d.braking ? 2.5 : beam.value ? 0.68 : 0.06;
  };
  function lights(mode: number, dark: number) {
    beam.value = mode === 2 ? 3 : mode ? 1.5 : 0;
    if (active.id !== "classic") active.light(beam.value, brake.value, dark);
    active.paintwork.envMapIntensity =
      (active.id === "tempest" || active.id === "pickup" ? 0.81 : 0.44) *
      (1 - 0.94 * dark);
  }

  // Position the running gear between each pair of simulated wheel hubs.
  // Coil-over units track both ends of each live axle.
  const shocks = wheels.map((w, i) => {
    const damper = new T.Group(),
      turns = [];
    for (let j = 0; j <= 96; j++) {
      const phase = (j * Math.PI) / 6;
      turns.push(
        new T.Vector3(
          0.072 * Math.sin(phase),
          j / 96 - 0.5,
          0.072 * Math.cos(phase),
        ),
      );
    }
    part(
      damper,
      new T.TubeGeometry(new T.CatmullRomCurve3(turns), 96, 0.013, 5, false),
      gold,
      0,
      0,
      0,
    );
    part(damper, new T.CylinderGeometry(0.021, 0.021, 1, 12), silver, 0, 0, 0);
    const sleeve = part(
      g,
      new T.CylinderGeometry(0.043, 0.043, 0.217, 16),
      trim,
      0,
      0,
      0,
    );
    const link = part(
      g,
      new T.CylinderGeometry(0.025, 0.025, 1, 12),
      trim,
      0,
      0,
      0,
    );
    const mount = new T.Vector3(),
      dir = new T.Vector3();
    bake(damper);
    g.add(damper);
    const axis = new T.Vector3(0, 1, 0),
      a = new T.Vector3(),
      b = new T.Vector3();
    return () => {
      if (!damper.visible) return;
      const track = fleet[active.id].halfTrack;
      const sign = i % 2 ? 1 : -1;
      b.copy(w.position);
      g.worldToLocal(b);
      b.x = sign * (track - 0.19);
      a.set(sign * (track - 0.27), 0.135, b.z * 0.83);
      mount.set(sign * 0.47, -0.13, b.z * 0.48);
      alignShaft(link, mount, b, dir);
      sleeve.scale.y = Math.min(1, a.distanceTo(b) / 0.225);
      sleeve.position
        .copy(b)
        .addScaledVector(
          dir.subVectors(a, b).normalize(),
          0.108 * sleeve.scale.y,
        );
      sleeve.quaternion.setFromUnitVectors(axis, dir);
      damper.position.lerpVectors(a, b, 0.5);
      damper.scale.y = a.distanceTo(b);
      damper.quaternion.setFromUnitVectors(axis, a.sub(b).normalize());
    };
  });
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
      if (!axle.visible) return;
      g.worldToLocal(left.copy(wheels[i].position));
      g.worldToLocal(right.copy(wheels[i + 1].position));
      axle.position.lerpVectors(left, right, 0.5);
      axle.scale.x = left.distanceTo(right);
      axle.quaternion.setFromUnitVectors(across, right.sub(left).normalize());
    };
  });

  const belly = new T.Group(),
    iron = metal(0x34393c, 0.38, 0.74),
    guard = metal(0x697173, 0.56, 0.58),
    pipe = metal(0xaaa9a2, 0.79, 0.29);
  pipe.envMap = panorama;
  pipe.envMapIntensity = 0.38;
  g.add(belly);
  // Ladder rails, flanged crossmembers, riveted sump guard and strapped fuel cell.
  for (const side of [-1, 1]) {
    box(belly, iron, side * 0.465, -0.112, 0, 0.107, 0.163, 3.54, 0.023);
    box(belly, guard, side * 0.465, -0.194, 0, 0.122, 0.014, 3.5);
    for (const z of [-1.48, -0.86, -0.41, 0.21, 0.77, 1.48]) {
      disc(belly, trim, side * 0.465, -0.21, z, 0.024, 0.018).rotation.x = 0;
    }
  }
  for (const z of [-1.48, -0.78, -0.31, 0.31, 0.81, 1.51])
    box(belly, iron, 0, -0.116, z, 1.24, 0.117, 0.088, 0.018);
  box(belly, iron, 0, -0.139, 0, 0.425, 0.185, 0.47, 0.075);
  box(belly, guard, 0, -0.226, -0.47, 0.81, 0.055, 0.67, 0.026);
  for (let j = -3; j <= 3; j++)
    box(belly, iron, j * 0.101, -0.255, -0.47, 0.044, 0.016, 0.453);
  for (const x of [-0.355, 0.355])
    for (const z of [-0.72, -0.22])
      disc(belly, silver, x, -0.257, z, 0.019, 0.014).rotation.x = 0;
  box(belly, iron, -0.268, -0.142, 0.562, 0.317, 0.153, 0.682, 0.051);
  for (const z of [0.37, 0.75])
    box(belly, guard, -0.268, -0.222, z, 0.312, 0.018, 0.047);
  disc(belly, pipe, 0.317, -0.183, 0.53, 0.086, 0.508).scale.y = 0.88;
  disc(belly, pipe, 0.317, -0.177, 0.236, 0.036, 1.12);
  const exhaust = new T.CatmullRomCurve3(
    [
      [0.317, -0.177, 0.78],
      [0.339, -0.102, 1.09],
      [0.347, -0.092, 1.34],
      [0.59, -0.19, 1.64],
      [0.61, -0.19, 1.93],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  part(belly, new T.TubeGeometry(exhaust, 24, 0.036, 12, false), pipe, 0, 0, 0);
  disc(belly, rubber, 0.61, -0.19, 1.935, 0.03, 0.012);
  bake(belly);
  const shafts = [0, 2].map((i) => {
    const mesh = disc(g, iron, 0, 0, 0, 0.052, 1),
      end = new T.Vector3(),
      other = new T.Vector3(),
      origin = new T.Vector3(0, -0.135, 0);
    part(mesh, new T.BoxGeometry(0.007, 0.85, 0.015), silver, 0.051, 0, 0);
    return (rotations: { rotation: number }[]) => {
      mesh.visible = active.id !== "classic";
      if (!mesh.visible) return;
      end.lerpVectors(
        wheels[i].position,
        other.copy(wheels[i + 1].position),
        0.5,
      );
      g.worldToLocal(end);
      alignShaft(mesh, origin, end, other);
      mesh.rotateY(
        (rotations[i].rotation + rotations[i + 1].rotation) *
          0.5 *
          3.9 *
          fleet[active.id].final,
      );
    };
  });
  function alignAxles(rotations: { rotation: number }[]) {
    if (active.id === "pickup" || active.id === "tempest")
      active.tyres.forEach((unit, i) => {
        unit.getObjectByName("caliper")!.rotation.x = -rotations[i].rotation;
      });
    belly.scale.z = fleet[active.id].length / 1.93;
    for (const move of shafts) move(rotations);
    for (const update of runningGear) update();
    for (const update of shocks) update();
  }
  return {
    paint: () => active.paintwork,
    glazing: () => active.glazing,
    repaint,
    panorama,
    g,
    wheels,
    classic,
    lights,
    selectBody,
    alignAxles,
    coat,
  };
}
export { box, part, disc, bake, metal };
