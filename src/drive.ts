import { Chassis } from "./chassis.ts";
import { Obstacles } from "./obstacles.ts";
import { World, Body, Box, Vec3, Heightfield } from "cannon-es";
export const dt = 1 / 120,
  size = 180,
  start = 100,
  end = -700;
export const road = (z: number) =>
  12 * Math.sin(z * 0.028) +
  8 * Math.sin(z * 0.052) -
  0.752 * z * Math.exp((-z * z) / 500);
export function height(x: number, z: number) {
  const d = Math.abs(x - road(z)),
    t = Math.max(0, d - 4);
  return (
    -z * 0.044 +
    1.2 * Math.sin(z * 0.036) +
    0.04 * Math.sin(x * 2 + z * 0.7) +
    0.032 * Math.sin(z * 1.6) +
    Math.min(1, t / 6) *
      (0.45 * Math.sin(x * 0.42 + z * 0.19) +
        0.25 * Math.cos(z * 0.52) +
        0.12 * Math.sin(3 * x - z) +
        t * (0.21 + 0.13 * Math.sin(z * 0.041 + x * 0.024)))
  );
}
export const data = Array.from({ length: 2 * size + 1 }, (_, i) =>
  Array.from({ length: start - end + 1 }, (_, j) =>
    height(i - size, start - j),
  ),
);
export class Drive {
  obstacles = new Obstacles();
  world = new World({ gravity: new Vec3(0, -9.81, 0) });
  body = new Body({ mass: 1950, linearDamping: 0.028, angularDamping: 0.35 });
  car = new Chassis({
    chassisBody: this.body,
    indexRightAxis: 0,
    indexUpAxis: 1,
    indexForwardAxis: 2,
  });
  speed = 0;
  steer = 0;
  sensitivity = 1;
  held = 0;
  lastTurn = 0;
  fuel = 0.86;
  throttle = 0;
  get wheelAngle() {
    return this.steer * 15;
  }
  four = true;
  low = false;
  gear = 1;
  rpm = 850;
  braking = false;
  constructor() {
    const ground = new Body({
      mass: 0,
      // Cannon ray bounds use the first dimension on both axes. Pad outside the playable area.
      shape: new Heightfield(
        [...data, ...Array(data[0].length - data.length).fill(data.at(-1))],
        { elementSize: 1 },
      ),
      position: new Vec3(-size, 0, start),
    });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
    this.body.collisionFilterGroup = 2;
    this.body.addShape(
      new Box(new Vec3(0.88, 0.62, 1.93)),
      new Vec3(0, 0.36, 0),
    );
    for (const z of [-1.18, 1.18])
      for (const x of [-0.84, 0.84])
        this.car.addWheel({
          chassisConnectionPointLocal: new Vec3(x, 0.02, z),
          directionLocal: new Vec3(0, -1, 0),
          axleLocal: new Vec3(1, 0, 0),
          radius: 0.405,
          suspensionRestLength: 0.46,
          maxSuspensionTravel: 0.29,
          suspensionStiffness: z < 0 ? 38000 : 35500,
          dampingCompression: 3250,
          dampingRelaxation: 4750,

          maxSuspensionForce: 32000,
        });
    this.car.onLooseGround = (x, z) => Math.abs(x - road(z)) > 3.7;
    this.car.addToWorld(this.world);
    this.reset(0);
  }
  reset(z = this.body.position.z) {
    z = Math.max(end + 15, Math.min(start - 15, z));
    const b = this.body;
    b.position.set(road(z), height(road(z), z) + 0.9, z);
    b.quaternion.setFromEuler(0, Math.atan((road(z + 1) - road(z - 1)) / 2), 0);
    b.velocity.setZero();
    b.angularVelocity.setZero();
    b.aabbNeedsUpdate = true;
    this.steer = this.speed = 0;
    this.held = this.lastTurn = this.throttle = 0;
    this.gear = 1;
    this.car.resetSpin();
    for (const w of this.car.wheelInfos) {
      w.suspensionLength = 0.43;
      w.rotation = w.deltaRotation = 0;
    }
  }
  step(gas: number, turn: number, park = false) {
    const b = this.body,
      p = b.position;
    if (
      p.z < end + 4 ||
      p.z > start - 4 ||
      Math.abs(p.x) > size - 5 ||
      p.y < -20
    )
      this.reset(0);
    const v = (this.speed = b.vectorToLocalFrame(b.velocity).z * -1);
    const s = Math.abs(v);
    // Ease digital taps into the rack. Reverse steering immediately when countersteering.
    this.held = turn * this.lastTurn > 0 ? this.held + dt : 0;
    this.lastTurn = turn;
    const digital = Math.abs(turn) === 1;
    const response = digital
      ? Math.min(1, 0.18 + this.held * 3.2 * this.sensitivity)
      : 1;
    const target = (turn * response * 0.56) / (1 + 0.0105 * s * s);
    const rate =
      turn === 0
        ? 8 + Math.min(6, s * 0.42)
        : target * this.steer < 0
          ? 16
          : 9 * this.sensitivity;
    this.steer +=
      Math.max(-2.1, Math.min(2.1, (target - this.steer) * rate)) * dt;
    const braking = (this.braking = park || gas * v < -0.45);
    this.throttle = braking ? 0 : Math.abs(gas);
    this.fuel = Math.max(
      0,
      this.fuel - (dt * (0.9 + this.throttle * this.rpm * 0.005)) / (65 * 3600),
    );
    const ratio = this.low ? 2.3 : 1;
    const k = s * ratio;
    this.gear =
      (gas < 0 && !braking) || v < -0.45
        ? -1
        : k < 7
          ? 1
          : k < 13
            ? 2
            : k < 20
              ? 3
              : 4;
    const reduction = [0, 15, 8, 5.3, 3.9][Math.abs(this.gear)] * ratio;
    const driven = this.car.tyres.slice(this.four ? 0 : 2);
    const shaft =
      driven.reduce((sum, t) => sum + Math.abs(t.omega), 0) / driven.length;
    this.rpm = Math.min(
      4500,
      Math.max(850 + Math.abs(gas) * 400, (shaft * reduction * 30) / Math.PI),
    );
    const torque = 350 - Math.abs(this.rpm - 2200) * 0.055;
    const force =
      braking || !gas || this.rpm >= 4400
        ? 0
        : (gas * torque * reduction * 0.88) / 0.405;
    this.car.wheelInfos.forEach((w, i) => {
      const a = this.steer;
      this.car.setSteeringValue(
        i < 2
          ? Math.atan(
              Math.tan(a) /
                (1 + (w.chassisConnectionPointLocal.x * Math.tan(a)) / 2.36),
            )
          : 0,
        i,
      );
      this.car.applyEngineForce(
        (this.four ? force / 4 : i >= 2 ? force / 2 : 0) *
          Math.max(
            0,
            Math.min(
              1,
              (4500 -
                (Math.abs(this.car.tyres[i].omega) * reduction * 30) /
                  Math.PI) /
                650,
            ),
          ),
        i,
      );
      this.car.setBrake(
        park && i >= 2
          ? 3600
          : braking && !park
            ? i < 2
              ? 2350
              : 1350
            : !gas || !force
              ? this.four || i >= 2
                ? 75 * ratio
                : 0
              : 0,
        i,
      );
    });
    this.obstacles.sync(this.world, p);
    this.world.step(dt);
  }
}
