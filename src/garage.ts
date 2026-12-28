import { sculpt } from "./sculpt.ts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
// Batch the Blender panels once per material. Preserve local coordinates for the mud shader.
export function assemble(scene: T.Group, envMap: T.Texture) {
  const body = new T.Group(),
    batches = new Map<string, T.BufferGeometry[]>(),
    paints = new Map<string, T.MeshPhysicalMaterial>();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const name = o.material.name;
    if (!batches.has(name)) {
      const m = new T.MeshPhysicalMaterial({
        color: o.material.color,
        envMap,
        metalness: o.material.metalness,
        roughness: o.material.roughness,
        clearcoat: name.endsWith("Paint") ? 0.74 : name === "Glass" ? 0.92 : 0,
      });
      m.name = name;
      if (name === "Head") m.emissive.setHex(0xfff0d3);
      if (name === "Stop") m.emissive.setHex(0xff1607);
      paints.set(name, m);
      batches.set(name, []);
    }
    batches.get(name)!.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
  });
  for (const [name, parts] of batches) {
    const mesh = new T.Mesh(mergeGeometries(parts), paints.get(name)!);
    mesh.castShadow = mesh.receiveShadow = true;
    body.add(mesh);
  }
  const paintwork = [...paints.values()].find((m) => m.name.endsWith("Paint"))!;
  if (!paintwork || !paints.has("Head") || !paints.has("Stop"))
    throw Error("Missing vehicle materials");
  if (paintwork.name === "tempestPaint")
    sculpt(body, "tempest", paintwork, paints.get("Glass")!, envMap);
  if (paintwork.name !== "tempestPaint") {
    const glass = paints.get("Glass")!;
    Object.assign(glass, {
      transmission: 0.73,
      thickness: 0.015,
      ior: 1.48,
      metalness: 0.04,
      clearcoat: 1,
      roughness: 0.075,
    });
    glass.color.setHex(0x91a69e);
    const seat = new T.MeshStandardMaterial({
      color: 0x322825,
      roughness: 0.84,
    });
    for (const x of [-0.365, 0.365]) {
      const back = new T.Mesh(new T.CapsuleGeometry(0.127, 0.207, 6, 16), seat);
      back.scale.set(1.58, 1, 0.64);
      back.position.set(x, 0.713, 0.312);
      body.add(back);
    }
  }
  function light(power: number, stop: number, night: number) {
    paints.get("Head")!.emissiveIntensity = power;
    paints.get("Stop")!.emissiveIntensity = stop;
    for (const m of paints.values())
      m.envMapIntensity =
        (m.name === "Glass" ? 0.58 : 0.45) * (1 - night * 0.94);
  }
  return { body, paintwork, light };
}
