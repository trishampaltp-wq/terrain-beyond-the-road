import { fleet, type VehicleId } from "./fleet.ts";
import { Diesel } from "./diesel.ts";
import { materialAt } from "./surfaces.ts";
import { Chassis } from "./chassis.ts";
import { Obstacles } from "./obstacles.ts";
import { World, Body, ConvexPolyhedron, Vec3, Heightfield } from "cannon-es";
import {
  silkRoute,
  height,
  road,
  branch,
  nearest,
  start,
  end,
  size,
} from "./terrain.ts";
export { height, road } from "./terrain.ts";
export const dt = 1 / 120;
// Preserve the chassis extents and belly, but sweep up toward both bumpers.
function chassisHull(w: number, h: number, l: number, base: number) {
  const vertices: Vec3[] = [],
    faces: number[][] = [
      [3, 2, 1, 0],
      [8, 9, 10, 11],
    ];
  // Central transfer case sits below the sills. Taper the lower corners
  // longitudinally and laterally so the wheel openings stay clear.
  for (const [width, y, length] of [
    [w * 0.48, -0.26, base * 0.5 - 0.31],
    [w, 0.034, l],
    [w, 2 * h - 0.26, l],
  ]) {
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ])
      vertices.push(new Vec3(x * width, y, z * length));
  }
  for (let k = 0; k <= 4; k += 4)
    for (let i = 0; i < 4; i++) {
      const a = k + i,
        b = k + ((i + 1) % 4);
      faces.push([a, b, b + 4, a + 4]);
    }
  return new ConvexPolyhedron({ vertices, faces });
}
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
  power = 1;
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
  private previousRange?: { mode: string; low: boolean; locks: number };
  get crawling() {
    return !!this.previousRange;
  }
  setCrawl(on: boolean) {
    if (on === this.crawling) return true;
    if (on) {
      if (this.body.velocity.length() > 8 / 3.6) return false;
      this.previousRange = {
        mode: this.driveMode,
        low: this.low,
        locks: this.locks,
      };
      this.driveMode = "4WD";
      this.locks = 2;
      this.low = true;
    } else {
      const saved = this.previousRange!;
      this.driveMode = saved.mode;
      this.locks = saved.locks;
      this.low = saved.low;
      this.previousRange = undefined;
    }
    return true;
  }
  engine = new Diesel();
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
    this.car.terrainBody = this.ground;
    this.body.collisionFilterGroup = 2;
    this.body.addShape(chassisHull(0.88, 0.62, 1.93, 2.36));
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
          dampingRelaxation: 3250 * 1.98,

          maxSuspensionForce: 32000,
        });
    this.car.obstacles = this.obstacles;
    this.car.sampleSurface = materialAt;
    this.car.addToWorld(this.world);
    this.reset(0);
  }
  vehicle: VehicleId = "classic";
  configure(id: VehicleId) {
    const s = fleet[id],
      b = this.body;
    this.vehicle = id;
    this.car.spec = s;
    b.mass = s.mass;
    b.removeShape(b.shapes[0]);
    const halfHeight = id === "tempest" ? 1.13 : 0.62;
    b.addShape(chassisHull(s.bodyWidth, halfHeight, s.length, s.base));
    b.updateMassProperties();
    this.car.wheelInfos.forEach((w, i) => {
      w.chassisConnectionPointLocal.set(
        (i % 2 ? 1 : -1) * s.halfTrack,
        0.02,
        ((i < 2 ? -1 : 1) * s.base) / 2,
      );
      Object.assign(w, {
        radius: s.radius,
        suspensionRestLength: s.rest,
        maxSuspensionTravel: s.travel,
        suspensionStiffness: s.spring * (i < 2 ? 1 : 35500 / 38000),
        dampingCompression: s.damper,
        dampingRelaxation: s.damper * (s === fleet.monster ? 1.76 : 1.98),
        maxSuspensionForce: (32000 * s.mass) / 1950,
      });
    });
    this.reset();
  }
  reset(
    station?: number,
    id = nearest(this.body.position.x, station ?? this.body.position.z).id,
  ) {
    let z = station ?? this.body.position.z;
    if (id === 5 || id === 6) z = Math.max(-3669.99, z);
    z = Math.max(end + 15, Math.min(start - 15, z));
    const b = this.body;
    let x = branch(z, id);
    let yaw = Math.atan((branch(z + 1, id) - branch(z - 1, id)) / 2);
    if (id === 4) {
      const k = silkRoute.lookup(b.position.x, -z);
      const m =
        station === undefined && k >= 0 && silkRoute.distance[k] < 324
          ? silkRoute.chain[k]
          : silkRoute.station(-z);
      const pt = silkRoute.sample(m),
        a = silkRoute.sample(m - 1),
        c = silkRoute.sample(m + 1);
      x = pt.x;
      z = -pt.s;
      yaw = Math.atan2(a.x - c.x, c.s - a.s);
    }
    this.syncFloor(x, z);
    b.position.set(
      x,
      height(x, z) + this.car.spec.radius + this.car.spec.rest + 0.065,
      z,
    );
    b.quaternion.setFromEuler(0, (id === 5 ? Math.PI : 0) + yaw, 0);
    b.velocity.setZero();
    b.angularVelocity.setZero();
    b.aabbNeedsUpdate = true;
    this.steer = this.speed = 0;
    this.held = this.lastTurn = this.throttle = 0;
    this.engine = new Diesel(this.car.spec);
    this.rpm = this.engine.rpm;
    this.gear = 1;
    this.car.resetSpin();
    for (const w of this.car.wheelInfos) {
      w.suspensionLength = w.suspensionRestLength - 0.03;
      w.rotation = w.deltaRotation = 0;
    }
  }
  step(gas: number, turn: number, park = false) {
    const b = this.body,
      p = b.position;
    if (
      p.z < end + 4 ||
      p.z > start - 4 ||
      p.x < -size + 5 ||
      p.x > (p.z < 200 && p.z > -1490 ? 1680 : size - 5) ||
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
      ? Math.min(
          1,
          0.105 +
            this.held *
              (3.65 + Math.min(1.25, this.held * 7)) *
              this.sensitivity,
        )
      : 1;
    const lock =
      0.57 + (0.104 + 0.036 * (this.car.spec.base - 2.22)) / (1 + (s / 5) ** 2);
    const target = (turn * response * lock) / (1 + 0.0093 * s * s);
    const rate =
      turn === 0
        ? 10.5 + Math.min(6, s * 0.42)
        : target * this.steer < 0
          ? 24
          : 10 * this.sensitivity;
    this.steer +=
      Math.max(-3.05, Math.min(3.05, (target - this.steer) * rate)) * dt;
    // Keep the selected direction through coasting, rollback and handbrake stops.
    const wasReverse = this.gear < 0;
    const change = !park && gas !== 0 && gas < 0 !== wasReverse;
    const braking = (this.braking = park || (change && gas * v < -0.14));
    const reverse = change && !braking ? gas < 0 : wasReverse;
    this.engine.crawling = this.car.crawling = this.crawling;
    this.car.crawlPowered = this.fuel > 0;
    this.car.crawlHold = this.crawling && !park && gas === 0;
    const targetSpeed = ((reverse ? 4 : 6) / 3.6) * Math.abs(gas);
    const along = reverse ? -v : v;
    const demand = braking
      ? 0
      : this.crawling
        ? Math.abs(gas) * Math.min(1, Math.max(0, (targetSpeed - along) * 2.8))
        : Math.abs(gas);
    const assistBrake =
      !this.crawling || park || braking
        ? 0
        : gas === 0
          ? 2350
          : Math.max(0, Math.min(2100, (along - targetSpeed) * 1800));
    if (assistBrake > 0) this.braking = true;
    this.throttle = reverse
      ? Math.min(demand, this.throttle + dt * 3.5)
      : demand;
    const tyres = this.car.tyres;
    this.grade = b.vectorToWorldFrame(new Vec3(0, 0, -1)).y;
    this.car.frontLocked = this.four && this.locks === 2;
    this.car.rearLocked = this.locks > 0;
    this.car.handbrake = park;
    this.car.centerLocked = !park && this.driveMode === "4WD";
    const capacity = tyres.map((t) => t.grip / (1 + Math.abs(t.slip) * 1.8));
    const front = capacity[0] + capacity[1],
      rear = capacity[2] + capacity[3];
    this.frontShare =
      this.driveMode === "AWD"
        ? Math.max(0.16, Math.min(0.84, (front + 300) / (front + rear + 600)))
        : this.four
          ? 0.5
          : 0;
    const shaft =
      ((tyres[0].omega + tyres[1].omega) * this.frontShare +
        (tyres[2].omega + tyres[3].omega) * (1 - this.frontShare)) /
      2;

    // Rolling contact still reflects chassis inertia while the clutch slips.
    // Unload each axle progressively as wheels spin or lift.
    let connectedMass = 0;
    if (this.low && !reverse && demand > 0 && v > 0) {
      for (let i = 0; i < tyres.length; i++) {
        const tyre = tyres[i];
        if (tyre.load <= 0) continue;
        const share = i < 2 ? this.frontShare : 1 - this.frontShare;
        connectedMass +=
          0.5 * share * Math.max(0, 1 - Math.abs(tyre.slip) / 0.32);
      }
      connectedMass *= Math.min(1, v / 3) * demand;
    }
    const force = this.engine.step(
      dt,
      this.throttle,
      shaft,
      reverse,
      this.low,
      park,
      this.fuel > 0,
      connectedMass,
      v,
    );
    this.gear = this.engine.gear;
    this.rpm = this.engine.rpm;
    this.fuel = Math.max(
      0,
      this.fuel - (dt * this.engine.fuelRate) / (this.car.spec.tank * 3600),
    );
    this.car.wheelInfos.forEach((w, i) => {
      const a = this.steer;
      this.car.setSteeringValue(
        i < 2
          ? Math.atan(
              Math.tan(a) /
                (1 +
                  (w.chassisConnectionPointLocal.x * Math.tan(a)) /
                    this.car.spec.base),
            )
          : 0,
        i,
      );
      const share = i < 2 ? this.frontShare : 1 - this.frontShare;
      // Limit wheelspin against each contact's measured load, including split grip.
      const wheelForce = (force * this.power * share) / 2;
      const limit = tyres[i].grip * 1.03;
      this.car.applyEngineForce(
        this.crawling
          ? Math.max(-limit, Math.min(limit, wheelForce))
          : wheelForce,
        i,
      );
      this.car.setBrake(
        ((park && i >= 2
          ? 3600
          : braking && !park
            ? i < 2
              ? 2350
              : 1350
            : assistBrake) *
          this.car.spec.mass *
          this.car.spec.radius) /
          (1950 * 0.405),
        i,
      );
    });
    this.syncFloor(p.x, p.z);
    this.obstacles.sync(this.world, p);
    this.world.step(dt);
  }
}
