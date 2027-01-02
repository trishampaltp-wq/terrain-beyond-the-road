import { surface } from "./terrain.ts";
import * as T from "three";
import { Heightfield, Vec3, RaycastResult } from "cannon-es";
import { height, type Drive } from "./drive.ts";
export const names = [
  "Chase",
  "Driver",
  "Passenger",
  "Bonnet",
  "Front bumper",
  "Rear bumper",
  "Front wheel",
  "Rear wheel",
  "Front",
  "Orbit",
  "Drone",
  "Top-down",
  "Tracking",
  "Roadside",
  "Free flight",
];
export class Views {
  showcase = false;
  mode = 0;
  yaw = 0;
  pitch = 0;
  fixed = false;
  time = 0;
  private reach = 1;
  private clearance = 0;
  get inside() {
    return this.mode === 1 || this.mode === 2;
  }
  set(i: number) {
    this.showcase = false;
    this.mode = (i + names.length) % names.length;
    this.yaw = this.pitch = 0;
    this.fixed = false;
    this.reach = 1;
    this.clearance = 0;
  }
  drag(x: number, y: number) {
    if (!this.inside && this.mode !== 14 && this.mode !== 9) this.set(9);
    this.yaw -= x * 0.005;
    if (this.inside) this.yaw = T.MathUtils.clamp(this.yaw, -1.27, 1.27);
    this.pitch = T.MathUtils.clamp(
      this.pitch - y * 0.005,
      this.mode === 9 ? -0.47 : -1.2,
      this.mode === 9 ? 1.16 : 1.2,
    );
  }
  update(
    cam: T.PerspectiveCamera,
    g: T.Group,
    d: Drive,
    keys: Set<string>,
    dt: number,
  ) {
    const mode = this.mode,
      p = g.position;
    this.time += dt;
    const fov = this.showcase
      ? T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.338, 0.524 / cam.aspect)))
      : this.inside
        ? 76
        : mode >= 4 && mode <= 7
          ? 72
          : 55;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const local = (x: number, y: number, z: number) =>
      g.localToWorld(new T.Vector3(x, y, z));
    cam.up.set(0, 1, 0);
    if (this.inside) {
      cam.position.copy(
        this.showcase
          ? local(0, 1.03, 1.04)
          : local(mode === 1 ? 0.38 : -0.38, 1.068, 0.372),
      );
      cam.quaternion
        .copy(g.quaternion)
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(
              (this.showcase ? -0.39 : -0.26) + this.pitch,
              this.yaw,
              0,
              "YXZ",
            ),
          ),
        );
      return;
    }
    if (mode === 14) {
      if (!this.fixed) {
        cam.position.copy(local(0, 3, 6));
        this.fixed = true;
      }
      cam.rotation.set(this.pitch - 0.2, this.yaw, 0, "YXZ");
      const speed = dt * (keys.has("ShiftLeft") ? 25 : 8);
      const move = (a: string, b: string) =>
        speed * (+keys.has("Key" + a) - +keys.has("Key" + b));
      cam.translateX(move("D", "A"));
      cam.translateZ(move("S", "W"));
      cam.position.y += move("E", "Q");
      cam.position.y = Math.max(
        cam.position.y,
        height(cam.position.x, cam.position.z) + 0.5,
      );
      return;
    }
    const target = p.clone();
    target.y +=
      d.vehicle === "tempest" ? 1.02 : d.vehicle === "pickup" ? 0.37 : 0.55;
    if (mode >= 3 && mode <= 7) {
      if (mode === 3) {
        cam.position.copy(
          local(
            0,
            d.vehicle === "tempest" ? 1.62 : 1.04,
            d.vehicle === "tempest" ? -2.55 : -0.91,
          ),
        );
        target.copy(local(0, 0.35, -10));
      }
      if (mode === 4 || mode === 5) {
        const sign = mode === 4 ? -1 : 1;
        cam.position.copy(local(0, 0.2, sign * (d.car.spec.length + 0.47)));
        target.copy(local(0, 0.14, sign * 10));
      }
      if (mode === 6 || mode === 7) {
        const z = ((mode === 6 ? -1 : 1) * d.car.spec.base) / 2;
        cam.position.copy(
          local(
            -d.car.spec.halfTrack - 0.47 * d.car.spec.footprint,
            0.16,
            z + (0.78 * d.car.spec.radius) / 0.405,
          ),
        );
        target.copy(
          local(-d.car.spec.halfTrack, -d.car.spec.rest * 0.68, z - 0.3),
        );
      }
      cam.up.applyQuaternion(g.quaternion);
    } else if (mode === 13) {
      if (!this.fixed) {
        cam.position.copy(local(5, 1.8, -14));
        cam.position.y = height(cam.position.x, cam.position.z) + 1.7;
        this.fixed = true;
      }
    } else {
      const dir = new T.Vector3(0, 0, 1).applyQuaternion(g.quaternion);
      dir.y = 0;
      dir.normalize();
      const angle =
        mode === 8 ? Math.PI + 0.45 : mode === 12 ? this.time * 0.29 : this.yaw;
      const lift =
        mode === 10
          ? 1.06
          : mode === 11
            ? Math.PI / 2 - 0.001
            : mode === 12
              ? 0.21
              : T.MathUtils.clamp(
                  0.31 + this.pitch - (mode === 0 ? d.grade * 0.67 : 0),
                  -0.16,
                  1.47,
                );
      const distance =
        mode === 10
          ? 21
          : mode === 11
            ? 27
            : mode === 12
              ? 10
              : 7.05 +
                (d.car.spec.length - 1.93) * 1.5 +
                (d.car.spec.radius - 0.405) * 2;
      dir.applyAxisAngle(cam.up, angle);
      cam.position.copy(target).addScaledVector(dir, distance * Math.cos(lift));
      cam.position.y += distance * Math.sin(lift);
      // Raise the full orbit over ridges before testing the boom against trees and rocks.
      const end = cam.position;
      let liftNeeded = 0;
      for (let i = 1; i <= 14; i++) {
        const t = i / 14;
        const x = T.MathUtils.lerp(target.x, end.x, t),
          z = T.MathUtils.lerp(target.z, end.z, t);
        const floor = surface(x, z) + 0.41;
        liftNeeded = Math.max(
          liftNeeded,
          (floor - T.MathUtils.lerp(target.y, end.y, t)) / t,
        );
      }
      // A clear centre ray can still leave a bank between the camera and
      // both hubs. Trace the lower tyres in chassis space, including pitch.
      if (mode === 9 || mode === 0 || mode === 8 || mode === 12) {
        const field = d.ground.shapes[0];
        const origin = d.ground.position;
        for (const wheel of d.car.wheelInfos) {
          const mount = wheel.chassisConnectionPointLocal;
          const foot = local(
            mount.x,
            mount.y - wheel.suspensionLength - wheel.radius * 0.65,
            mount.z,
          );
          for (let i = 2; i <= 14; i++) {
            const t = i / 14;
            const x = T.MathUtils.lerp(foot.x, end.x, t);
            const z = T.MathUtils.lerp(foot.z, end.z, t);
            const floor =
              0.05 +
              (field instanceof Heightfield
                ? field.getHeightAt(x - origin.x, origin.z - z, true) + origin.y
                : surface(x, z));
            liftNeeded = Math.max(
              liftNeeded,
              (floor - T.MathUtils.lerp(foot.y, end.y, t)) / t,
            );
          }
        }
      }
      this.clearance = Math.max(
        liftNeeded,
        this.clearance * Math.exp(-dt * 10),
      );
      end.y += this.clearance;
      const boom = target.distanceTo(end);
      let allowed = 1;
      const hit = new RaycastResult();
      const v = (pt: T.Vector3) => new Vec3(pt.x, pt.y, pt.z);
      // Exclude the chassis, but keep the terrain and streamed scenery.
      if (
        d.world.raycastClosest(
          v(target),
          v(cam.position),
          { collisionFilterMask: 1 },
          hit,
        )
      ) {
        allowed = T.MathUtils.clamp((hit.distance - 0.35) / boom, 0.15, 1);
      }
      this.reach = Math.min(
        allowed,
        this.reach + (1 - this.reach) * (1 - Math.exp(-dt * 6)),
      );
      cam.position.lerp(target, 1 - this.reach);
      cam.position.y = Math.max(
        cam.position.y,
        surface(cam.position.x, cam.position.z) + 0.4,
      );
      if (mode !== 11)
        target.y +=
          (d.vehicle === "tempest" ? 0.38 : 0.62) *
          T.MathUtils.smoothstep(lift, -0.16, 0.24);
    }
    cam.lookAt(target);
  }
}
