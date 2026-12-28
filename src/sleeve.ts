import * as T from "three";
export function sleeve(body: T.Group, suit: T.Material) {
  const axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  // Skin the sleeve to a shoulder/elbow/wrist chain. Cuffs narrow toward the gloves.

  const shoulder = new T.Bone(),
    elbow = new T.Bone(),
    wrist = new T.Bone();
  shoulder.add(elbow);
  elbow.add(wrist);
  elbow.position.y = 0.31;
  wrist.position.y = 0.285;
  const geo = new T.CylinderGeometry(
    0.043,
    0.072,
    0.595,
    16,
    32,
    true,
  ).translate(0, 0.2975, 0);
  const pos = geo.attributes.position,
    weights: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      bend = T.MathUtils.smootherstep(y, 0.247, 0.375);
    const seam =
      1 +
      0.061 *
        Math.sin(y * 107 + pos.getX(i) * 18) *
        Math.exp(-Math.abs(y - 0.31) * 9);
    pos.setXYZ(i, pos.getX(i) * seam, y, pos.getZ(i) * seam);
    indices.push(0, 1, 0, 0);
    weights.push(1 - bend, bend, 0, 0);
  }
  geo.computeVertexNormals();
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const mesh = new T.SkinnedMesh(geo, suit);
  mesh.add(shoulder);
  body.add(mesh);
  mesh.bind(new T.Skeleton([shoulder, elbow, wrist]));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const inverse = new T.Quaternion();
  return (a: T.Vector3, b: T.Vector3, c: T.Vector3) => {
    shoulder.position.copy(a);
    shoulder.quaternion.setFromUnitVectors(
      axis,
      delta.subVectors(b, a).normalize(),
    );
    inverse.copy(shoulder.quaternion).invert();
    elbow.position.subVectors(b, a).applyQuaternion(inverse);
    elbow.quaternion
      .setFromUnitVectors(axis, delta.subVectors(c, b).normalize())
      .premultiply(inverse);
  };
}
