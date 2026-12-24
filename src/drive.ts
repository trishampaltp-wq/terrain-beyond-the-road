import { materialAt } from "./surfaces.ts";
import { Chassis } from "./chassis.ts";
import { Obstacles } from "./obstacles.ts";
import { World, Body, Box, Vec3, Heightfield } from "cannon-es";
import { height, road, branch, nearest, start, end, size } from "./terrain.ts";
export { height, road } from "./terrain.ts";
export const dt = 1 / 120;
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
  driveMode = "4WD";
  get four() {
    return this.driveMode !== "RWD";
  }
  set four(value: boolean) {
    this.driveMode = value ? "4WD" : "RWD";
  }
  locks = 0;
  frontShare = 0.5;
  grade = 0;
  get lockLabel() {
    return ["Open", "Rear", "Both"][this.locks];
  }
  setDrive(mode: string) {
    this.driveMode = mode;
    if (!this.four) this.locks = Math.min(this.locks, 1);
  }
  low = false;
  gear = 1;
  rpm = 850;
  braking = false;
  ground = new Body({ mass: 0 });
  groundX = Infinity;
  groundZ = Infinity;
  syncFloor(x: number, z: number) {
    if (Math.abs(x - this.groundX) < 34 && Math.abs(z - this.groundZ) < 34)
      return;
    this.groundX = Math.round(x);
    this.groundZ = Math.round(z);
    const left = this.groundX - 48,
      top = this.groundZ + 48;
    const data = Array.from({ length: 97 }, (_, i) =>
      Array.from({ length: 97 }, (_, j) => height(left + i, top - j)),
    );
    const b = this.ground;
    if (b.shapes.length) b.removeShape(b.shapes[0]);
    b.position.set(left, 0, top);
    b.addShape(new Heightfield(data, { elementSize: 1 }));
    b.aabbNeedsUpdate = true;
  }
  constructor() {
    this.ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.syncFloor(0, 0);
    this.world.addBody(this.ground);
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
    this.car.sampleSurface = materialAt;
    this.car.addToWorld(this.world);
    this.reset(0);
  }
  reset(z = this.body.position.z, id = nearest(this.body.position.x, z).id) {
    z = Math.max(end + 15, Math.min(start - 15, z));
    const b = this.body;
    const x = branch(z, id);
    this.syncFloor(x, z);
    b.position.set(x, height(x, z) + 0.93, z);
    b.quaternion.setFromEuler(
      0,
      Math.atan((branch(z + 1, id) - branch(z - 1, id)) / 2),
      0,
    );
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
    const tyres = this.car.tyres;
    this.grade = b.vectorToWorldFrame(new Vec3(0, 0, -1)).y;
    this.car.frontLocked = this.four && this.locks === 2;
    this.car.rearLocked = this.locks > 0;
    this.car.centerLocked = this.driveMode === "4WD";
    const capacity = tyres.map((t) => t.grip / (1 + Math.abs(t.slip) * 1.8));
    const front = capacity[0] + capacity[1],
      rear = capacity[2] + capacity[3];
    this.frontShare =
      this.driveMode === "AWD"
        ? Math.max(0.16, Math.min(0.84, (front + 300) / (front + rear + 600)))
        : this.four
          ? 0.5
          : 0;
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
        ((force * (i < 2 ? this.frontShare : 1 - this.frontShare)) / 2) *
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
    this.syncFloor(p.x, p.z);
    this.obstacles.sync(this.world, p);
    this.world.step(dt);
  }
}
