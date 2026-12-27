import { titanFrame } from "./titan.ts";
import { fleet, type VehicleId } from "./fleet.ts";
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
import canyonUrl from "../assets/fleet/pickup.glb?url";
import titanUrl from "../assets/fleet/monster.glb?url";
import summitUrl from "../assets/fleet/summit.glb?url";
import classicUrl from "../assets/fleet/trail.glb?url";
import { trail } from "./trail.ts";

export async function vehicle() {
  const panorama = await new HDRLoader().loadAsync(hdr);
  panorama.mapping = T.EquirectangularReflectionMapping;
  const g = new T.Group(),
    wheels = Array.from({ length: 4 }, () => new T.Group());
  const gold = metal(0xb4812a);
  const loader = new GLTFLoader();
  const urls = {
    pickup: canyonUrl,
    classic: classicUrl,
    monster: titanUrl,
    summit: summitUrl,
  };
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
  const models = await Promise.all(
    (Object.keys(urls) as VehicleId[]).map(async (id) => {
      if (id === "classic") return classic;
      const { scene } = await loader.loadAsync(urls[id]);
      const spec = fleet[id],
        body = scene.getObjectByName("Body") as T.Mesh;
      const src = body.material as T.MeshStandardMaterial;
      const paintwork = new T.MeshPhysicalMaterial({
        map: src.map,
        normalMap: src.normalMap,
        roughnessMap: src.roughnessMap,
        metalnessMap: src.metalnessMap,
        metalness: src.metalness,
        roughness: src.roughness,
        envMap: panorama,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
        side: T.DoubleSide,
      });
      const coat = finishPaint([paintwork]);
      const film = paintwork.onBeforeCompile;
      paintwork.onBeforeCompile = (s, r) => {
        film.call(paintwork, s, r);
        s.uniforms.stopPower = brake;
        s.uniforms.beamPower = beam;
        s.fragmentShader =
          "uniform float stopPower,beamPower;\n" +
          s.fragmentShader.replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
       float rear=step(panel.z,-1.25)*smoothstep(.59,.74,abs(panel.x))*smoothstep(.12,.35,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));
       float front=step(1.32,panel.z)*(1.-smoothstep(1.22,1.56,panel.y))*smoothstep(.46,.68,abs(panel.x))*smoothstep(.33,.75,min(diffuseColor.r,diffuseColor.g));
       totalEmissiveRadiance+=vec3(1.,.016,.003)*rear*stopPower+vec3(1.,.91,.72)*front*beamPower;`,
          );
      };
      body.material = paintwork;
      body.rotation.y = Math.PI;
      // Keep wheel arches at the axle centres while fitting front and rear overhangs.
      const vertices = body.geometry.attributes.position;
      body.geometry.computeBoundingBox();
      const box = body.geometry.boundingBox!;
      for (let i = 0; i < vertices.count; i++) {
        const z = vertices.getZ(i),
          end = z > 0 ? box.max.z : -box.min.z;
        if (Math.abs(z) > 1)
          vertices.setZ(
            i,
            Math.sign(z) *
              (1 +
                ((Math.abs(z) - 1) * ((2 * spec.length) / spec.base - 1)) /
                  (end - 1)),
          );
      }
      body.geometry.computeBoundingSphere();
      body.scale.set(
        spec.bodyWidth / Math.max(box.max.x, -box.min.x),
        id === "pickup" ? 0.405 : id === "monster" ? 0.73 : spec.radius,
        spec.base / 2,
      );
      body.position.y =
        0.02 -
        spec.rest +
        (spec.mass * 9.81) / (4 * spec.spring) +
        (id === "pickup" ? -0.034 : id === "monster" ? -0.12 : 0);
      body.castShadow = body.receiveShadow = true;
      g.add(body);
      const bounds = new T.Box3().setFromBufferAttribute(
        tyre.geometry.attributes.position as T.BufferAttribute,
      );
      const size = bounds.getSize(new T.Vector3());
      tyre.geometry.center();
      const tyres = wheels.map((w, i) => {
        const t = tyre.clone();
        t.scale.set(
          ((i % 2 ? -1 : 1) * (id === "monster" ? 0.72 : 0.27)) / size.x,
          (2 * spec.radius) / size.y,
          (2 * spec.radius) / size.z,
        );
        t.castShadow = t.receiveShadow = true;
        w.add(t);
        return t;
      });
      return { id, body, tyres, paintwork, coat };
    }),
  );
  let active = models[0];
  function selectBody(id: VehicleId) {
    for (const model of models) {
      model.body.visible = model.id === id;
      for (const t of model.tyres) t.visible = model.body.visible;
      if (model.body.visible) active = model;
    }
  }
  selectBody("summit");
  const coat: typeof active.coat = (d, dt) => {
    active.coat(d, dt);
    brake.value = d.braking ? 2.5 : beam.value ? 0.68 : 0.06;
  };
  function lights(mode: number, dark: number) {
    beam.value = mode === 2 ? 3 : mode ? 1.5 : 0;
    active.paintwork.envMapIntensity = 0.44 * (1 - 0.94 * dark);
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
    part(damper, new T.CylinderGeometry(0.038, 0.038, 1, 10), silver, 0, 0, 0);
    bake(damper);
    g.add(damper);
    const axis = new T.Vector3(0, 1, 0),
      a = new T.Vector3(),
      b = new T.Vector3();
    return () => {
      damper.visible = active.id !== "monster";
      if (!damper.visible) return;
      const track = fleet[active.id].halfTrack;
      const sign = i % 2 ? 1 : -1;
      b.copy(w.position);
      g.worldToLocal(b);
      b.x = sign * (track - 0.19);
      a.set(sign * (track - 0.27), 0.135, b.z * 0.83);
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
      axle.visible = active.id !== "monster";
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
    pipe = metal(0x8b7965, 0.61, 0.52);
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
      origin = new T.Vector3(0, -0.135, 0),
      forward = new T.Vector3(0, 0, 1);
    return () => {
      mesh.visible = active.id === "pickup" || active.id === "summit";
      if (!mesh.visible) return;
      end.lerpVectors(
        wheels[i].position,
        other.copy(wheels[i + 1].position),
        0.5,
      );
      g.worldToLocal(end);
      mesh.position.lerpVectors(origin, end, 0.5);
      mesh.scale.z = end.distanceTo(origin);
      mesh.quaternion.setFromUnitVectors(forward, end.sub(origin).normalize());
    };
  });
  const titan = titanFrame(g, wheels, bake);
  function alignAxles() {
    belly.visible = active.id !== "monster";
    belly.scale.z = fleet[active.id].length / 1.93;
    for (const move of shafts) move();
    titan(active.id === "monster");
    for (const update of runningGear) update();
    for (const update of shocks) update();
  }
  return { panorama, g, wheels, classic, lights, selectBody, alignAxles, coat };
}
export { box, part, disc, bake, metal };
