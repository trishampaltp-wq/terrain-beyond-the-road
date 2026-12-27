import * as T from "three";
import { fleet, type VehicleId } from "./fleet.ts";
export function aimRear(
  camera: T.PerspectiveCamera,
  root: T.Object3D,
  id: VehicleId,
  side: number,
) {
  const spec = fleet[id];
  camera.aspect = side ? 0.7 : 3.65;
  camera.fov = side ? 51 : 21;
  camera.updateProjectionMatrix();
  camera.position.set(
    side * Math.max(1.13, spec.halfTrack + spec.radius * 0.56),
    side ? 0.91 : 1.14,
    side ? -0.35 : spec.length + 0.48,
  );
  root.localToWorld(camera.position);
  root.getWorldQuaternion(camera.quaternion);
  camera.rotateY(Math.PI);
  camera.rotateY(side * 0.135);
  camera.rotateX(side ? -0.13 : -0.055);
}
