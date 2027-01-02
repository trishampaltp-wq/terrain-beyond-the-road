import type { Obstacles } from "./obstacles.ts";
import { fleet } from "./fleet.ts";
import { Soil } from "./soil.ts";
import {
  RaycastVehicle,
  Ray,
  RaycastResult,
  Vec3,
  ConvexPolyhedron,
  Heightfield,
  type Body,
  type WheelInfo,
} from "cannon-es";
import { compounds, type Surface } from "./surfaces.ts";
const clamp = (x: number, max: number) => Math.min(max, Math.max(-max, x));
const tyre = () => ({
  strokeRate: 0,
  sink: 0,
  rolling: 1,
  omega: 0,
  angle: 0,
  slip: 0,
  alpha: 0,
  load: 0,
  grip: 0,
  fx: 0,
  fy: 0,
  surface: "Gravel" as Surface,
});

// Height above the centre ray supported by a rounded tread envelope.
export function treadLift(
  radius: number,
  span: number,
  shoulder: number,
  end: number,
) {
  const sag = radius - Math.sqrt(radius * radius - span * span);
  return Math.min(
    radius * 0.22,
    Math.max(0, shoulder - radius * 0.023, end - sag),
  );
}

export class Chassis extends RaycastVehicle {
  condition = 1;
  crawling = false;
  crawlHold = false;
  crawlPowered = false;

  // Arcade traction assist. Resolve gravity against the actual supporting
  // plane, never the chassis pitch or a single wheel hitting a vertical face.
  private crawlGravity(gravity: Vec3, dt: number) {
    const normal = new Vec3();
    let count = 0;
    for (const w of this.wheelInfos) {
      if (!w.isInContact || w.suspensionForce <= 0) continue;
      normal.vadd(w.raycastResult.hitNormalWorld, normal);
      count++;
    }
    if (count < 2 || !normal.normalize()) return gravity;
    const g = gravity.length();
    const support = -gravity.dot(normal);
    if (support < g * Math.cos((75 * Math.PI) / 180) - 1e-6) return gravity;
    const tangent = gravity.vadd(normal.scale(support));
    // Keep a small downhill load and restore normal tyre loading on steep slopes.
    const correction = tangent.scale(
      -Math.max(0, 1 - (0.065 * g) / Math.max(0.001, tangent.length())),
    );
    correction.vadd(normal.scale(support - g), correction);
    const body = this.chassisBody;
    body.applyImpulse(correction.scale(body.mass * dt));
    return gravity.vadd(correction);
  }
  spec = fleet.summit;
  tyres = Array.from({ length: 4 }, tyre);
  sampleSurface: (x: number, z: number, y: number) => Surface = () => "Gravel";
  soil = new Soil();
  override castRay(w: WheelInfo) {
    const old = w.suspensionLength;
    const t = this.tyres[this.wheelInfos.indexOf(w)];
    const distance = this.rockContact(w, this.groundRay(w));
    // Implicit spring/damper integration for the unloaded wheel and hub.
    // A descending road cannot pull the wheel down faster than the shock extends.
    const h = this.stepTime,
      k = w.suspensionStiffness;
    const speed =
      (this.spec.hub * Math.max(0, t.strokeRate) +
        h * k * (w.suspensionRestLength - old)) /
      (this.spec.hub + h * w.dampingRelaxation + h * h * k);
    // Rebound valve limits oil flow on deep strokes. Compression stays free to follow impacts.
    const maxExtension =
      w.maxSuspensionTravel * (this.spec === fleet.monster ? 1.65 : 2);
    const limit = Math.min(
      w.suspensionRestLength,
      old + h * Math.min(speed, maxExtension),
    );
    if (!w.isInContact || w.suspensionLength > limit) {
      w.suspensionLength = limit;
      t.strokeRate = (limit - old) / h;
      w.isInContact = false;
      w.raycastResult.reset();
      w.suspensionRelativeVelocity = t.strokeRate;
      return -1;
    }
    // Measure shaft movement across ridges as well as chassis heave.
    const measured = clamp((w.suspensionLength - old) / h, 5);
    t.strokeRate += (measured - t.strokeRate) * (1 - Math.exp(-h / 0.022));
    w.suspensionRelativeVelocity =
      0.72 * w.suspensionRelativeVelocity + 0.28 * t.strokeRate;
    return distance;
  }
  private stepTime = 1 / 120;
  terrainBody?: Body;
  obstacles?: Obstacles;
  private rockRay = new Ray();
  private rockHit = new RaycastResult();
  private rockContact(w: WheelInfo, distance: number) {
    if (!this.obstacles?.active.size) return distance;
    const centre = w.chassisConnectionPointWorld,
      down = w.directionWorld,
      r = w.radius;
    let best = w.isInContact ? w.suspensionLength : w.suspensionRestLength;
    const prior = best;
    const support = w.isInContact
      ? w.raycastResult.hitNormalWorld.clone()
      : down.negate();
    let found = false;
    const ray = this.rockRay,
      hit = this.rockHit,
      result = w.raycastResult;
    for (const [prop, body] of this.obstacles.active) {
      if (
        prop.kind !== "rock" ||
        (centre.x - prop.x) ** 2 + (centre.z - prop.z) ** 2 >
          (prop.r + r + 0.35) ** 2
      )
        continue;
      const axis = this.chassisBody.vectorToWorldFrame(
        new Vec3(-Math.sin(w.steering), 0, -Math.cos(w.steering)),
      );
      ray.mode = Ray.CLOSEST;
      ray.skipBackfaces = true;
      for (let j = -5; j <= 5; j++) {
        const angle = j * 0.208,
          offset = r * Math.sin(angle),
          radius = r * Math.cos(angle);
        centre.addScaledVector(offset, axis, ray.from);
        ray.from.addScaledVector(radius + best, down, ray.to);
        hit.reset();
        ray.intersectBody(body, hit);
        if (!hit.hasHit || hit.hitNormalWorld.dot(down) > -0.12) continue;
        const stroke = hit.distance - radius;
        if (stroke >= best) continue;
        best = stroke;
        found = true;
        result.set(
          ray.from,
          ray.to,
          hit.hitNormalWorld,
          hit.hitPointWorld,
          hit.shape!,
          body,
          best + r,
        );
        result.hasHit = true;
        // Reaction follows the rolling radius at a convex edge.
        down.scale(-Math.cos(angle), result.hitNormalWorld);
        result.hitNormalWorld.addScaledVector(
          -Math.sin(angle),
          axis,
          result.hitNormalWorld,
        );
      }
    }
    if (!found) return distance;
    w.isInContact = true;
    w.suspensionLength = Math.max(
      w.suspensionRestLength - w.maxSuspensionTravel,
      best,
    );
    const n = result.hitNormalWorld;
    // Share the footprint with the bed until the shoulder carries the load.
    const takeup = Math.min(1, (prior - best) / (r * 0.28));
    support.lerp(n, takeup, n);
    n.normalize();
    w.clippedInvContactDotSuspension = 1 / Math.max(0.25, -n.dot(down));
    w.suspensionRelativeVelocity =
      n.dot(
        this.chassisBody.getVelocityAtWorldPoint(
          result.hitPointWorld,
          new Vec3(),
        ),
      ) * w.clippedInvContactDotSuspension;
    return best + r;
  }
  private groundRay(w: WheelInfo) {
    let distance = super.castRay(w);
    // Recover missed terrain rays by bracketing the contact on the same collision grid.
    const body = this.terrainBody;
    const floor = body?.shapes[0];
    if (!w.isInContact && body && floor instanceof Heightfield && body.world) {
      const a = w.chassisConnectionPointWorld,
        dir = w.directionWorld;
      const gap = (t: number) =>
        a.y +
        dir.y * t -
        body.position.y -
        floor.getHeightAt(
          a.x + dir.x * t - body.position.x,
          body.position.z - a.z - dir.z * t,
          true,
        );
      let lo = 0,
        hi = w.suspensionRestLength + w.radius;
      if (dir.y < 0 && gap(hi) <= 0) {
        const end = a.vadd(dir.scale(hi));
        for (let i = 0; i < 14; i++) {
          const mid = (lo + hi) * 0.5;
          if (gap(mid) > 0) lo = mid;
          else hi = mid;
        }
        const p = a.vadd(dir.scale(hi)),
          normal = new Vec3();
        floor.getNormalAt(
          p.x - body.position.x,
          body.position.z - p.z,
          true,
          normal,
        );
        body.quaternion.vmult(normal, normal);
        w.raycastResult.set(a, end, normal, p, floor, body, hi);
        w.raycastResult.hasHit = w.isInContact = true;
        w.suspensionLength = Math.max(
          w.suspensionRestLength - w.maxSuspensionTravel,
          hi - w.radius,
        );
        w.clippedInvContactDotSuspension = 1 / Math.max(0.25, -normal.dot(dir));
        w.suspensionRelativeVelocity =
          normal.dot(this.chassisBody.getVelocityAtWorldPoint(p, new Vec3())) *
          w.clippedInvContactDotSuspension;
        distance = hi;
      }
    }
    if (!w.isInContact || !(w.raycastResult.shape instanceof Heightfield))
      return distance;
    const result = w.raycastResult,
      p = result.hitPointWorld,
      n = result.hitNormalWorld;
    // The tyre bridges narrow dips. Sample across its width and along the rolling direction.
    const axle = w.axleWorld;
    const field = w.raycastResult.shape;
    const origin = result.body!.position;
    const surface = this.sampleSurface(p.x, p.z, p.y);
    const soft =
      surface === "Sand" || surface === "Dune" || surface === "Powder";
    const angle = w.steering,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const scale = 1 / Math.max(0.01, Math.hypot(axle.x, axle.z));
    const ux = (axle.x * c + axle.z * s) * scale,
      uz = (axle.z * c - axle.x * s) * scale;
    const bed = (x: number, z: number) => this.soil.depth(x, z, true);
    const patch = 0.102 * this.spec.footprint;
    const x = (soft ? axle.x : ux) * patch,
      z = (soft ? axle.z : uz) * patch;
    let lift = 0;
    if (!soft) {
      const span = w.radius * 0.41;
      const ground = (dx: number, dz: number) =>
        field.getHeightAt(p.x + dx - origin.x, origin.z - p.z - dz, true) +
        origin.y;
      const right = ground(x, z),
        left = ground(-x, -z);
      const fore = ground(uz * span, -ux * span),
        aft = ground(-uz * span, ux * span);
      const lateral = (right - left) / (2 * patch),
        longitudinal = (fore - aft) / (2 * span);
      // Blend across triangle edges, retaining part of the actual hit face.
      const blend = 0.75;
      n.set(
        ((1 - blend) * n.x) / n.y - blend * (ux * lateral + uz * longitudinal),
        1,
        ((1 - blend) * n.z) / n.y - blend * (uz * lateral - ux * longitudinal),
      );
      n.normalize();
      const tilt = axle.y * patch * scale;
      lift = treadLift(
        w.radius,
        span,
        Math.max(right - tilt, left + tilt) - p.y,
        Math.max(fore, aft) - p.y,
      );
    }
    const depth =
      bed(p.x, p.z) * 0.44 +
      0.14 *
        (bed(p.x + x, p.z + z) +
          bed(p.x - x, p.z - z) +
          bed(p.x - z, p.z + x) +
          bed(p.x + z, p.z - x));
    if (soft && !depth) return distance;
    const extra = soft
      ? depth * w.clippedInvContactDotSuspension * n.y
      : Math.max(
          w.suspensionRestLength - w.maxSuspensionTravel - w.suspensionLength,
          ((depth - lift) * n.y) / Math.max(0.25, -n.dot(w.directionWorld)),
        );
    w.suspensionLength += extra;
    if (w.suspensionLength > w.suspensionRestLength + w.maxSuspensionTravel) {
      w.isInContact = false;
      result.reset();
      w.suspensionLength = w.suspensionRestLength;
      return -1;
    }
    result.distance += extra;
    p.addScaledVector(extra, w.directionWorld, p);
    // Average the wall gradient over the tyre width to avoid point-contact chatter.
    const h = 0.2;
    n.x += ((bed(p.x + h, p.z) - bed(p.x - h, p.z)) * n.y) / (2 * h);
    n.z += ((bed(p.x, p.z + h) - bed(p.x, p.z - h)) * n.y) / (2 * h);
    n.normalize();
    w.clippedInvContactDotSuspension =
      1 / Math.max(0.25, -n.dot(w.directionWorld));
    w.suspensionRelativeVelocity =
      n.dot(this.chassisBody.getVelocityAtWorldPoint(p, new Vec3())) *
      w.clippedInvContactDotSuspension;
    return result.distance;
  }
  rearLocked = false;
  frontLocked = false;
  handbrake = false;
  private recouple = 1;
  centerLocked = false;
  couple() {
    const [fl, fr, rl, rr] = this.tyres;
    // Equal wheel inertia: constrain speed without adding angular momentum.
    if (this.frontLocked) fl.omega = fr.omega = (fl.omega + fr.omega) * 0.5;
    if (this.rearLocked) rl.omega = rr.omega = (rl.omega + rr.omega) * 0.5;
    if (this.centerLocked) {
      const delta =
        (this.recouple * (fl.omega + fr.omega - rl.omega - rr.omega)) / 4;
      fl.omega -= delta;
      fr.omega -= delta;
      rl.omega += delta;
      rr.omega += delta;
    }
  }
  resetSpin() {
    this.recouple = 1;
    this.tyres = Array.from({ length: 4 }, tyre);
  }
  override updateSuspension() {
    const wheels = this.wheelInfos;
    for (const w of wheels) {
      w.suspensionForce = 0;
      if (!w.isInContact) continue;
      const travel = w.suspensionRestLength - w.suspensionLength;
      // Rising-rate elastomer end stop; digressive dampers bleed off sharp impacts.
      const longTravel = w.maxSuspensionTravel > 0.5;
      const bump = Math.max(
        0,
        travel - w.maxSuspensionTravel * (longTravel ? 0.59 : 0.6724),
      );
      const rate = w.suspensionRelativeVelocity;
      // Low-speed compression controls pitch. The valve opens on sharp ridges.
      const lowSpeed = 1 / (1 + (rate / 0.62) ** 2);
      const damping =
        rate < 0
          ? w.dampingCompression * (1 + 0.16 * lowSpeed)
          : w.dampingRelaxation;
      const normal = Math.min(1.6, w.clippedInvContactDotSuspension);
      const force =
        (travel * w.suspensionStiffness +
          bump * bump * (longTravel ? 550000 : 1800000)) *
          normal -
        (damping * rate) / (1 + (longTravel ? 0.115 : 0.22) * Math.abs(rate));
      w.suspensionForce = Math.max(0, Math.min(w.maxSuspensionForce, force));
    }
    for (const i of [0, 2]) {
      const a = wheels[i],
        b = wheels[i + 1];
      if (!a.isInContact || !b.isInContact) continue;
      // Couple the two sides without creating net vertical force or pulling on the ground.
      // Scale roll stiffness to spring rate and allow cross-axle articulation at crawl speed.
      const speed = this.chassisBody.velocity.length();
      const road = (speed * speed) / (speed * speed + 25);
      const stiffness = this.spec.spring * (i === 0 ? 0.232 : 0.145);
      const diff =
        (b.suspensionLength - a.suspensionLength) *
        stiffness *
        (0.55 + 0.45 * road);
      const transfer = Math.max(
        -a.suspensionForce,
        Math.min(b.suspensionForce, diff),
      );
      a.suspensionForce += transfer;
      b.suspensionForce -= transfer;
    }
  }
  override updateFriction(dt: number) {
    const body = this.chassisBody;
    // Ramp centre clutch torque after a moving handbrake release.
    if (this.handbrake) this.recouple = body.velocity.length() > 1 ? 0 : 1;
    else this.recouple = Math.min(1, this.recouple + dt / 0.22);
    const impulses: { force: Vec3; arm: Vec3 }[] = [];
    const worldGravity = body.world?.gravity;
    const gravity =
      this.crawling && this.crawlPowered && worldGravity
        ? this.crawlGravity(worldGravity, dt)
        : worldGravity;
    const contacts = this.wheelInfos.map((w, i) => {
      const t = this.tyres[i];
      const { hitPointWorld: p, hitNormalWorld: n } = w.raycastResult;
      t.load = Math.min(w.maxSuspensionForce, w.suspensionForce);
      t.fx = t.fy = t.slip = t.alpha = t.grip = 0;
      t.sink = 0;
      t.rolling = 1;
      t.surface = "Gravel";
      let v = 0,
        side = 0;
      const right = w.worldTransform.quaternion.vmult(new Vec3(1, 0, 0));
      const forward = n.cross(right);
      if (t.load > 0) {
        forward.normalize();
        forward.cross(n, right);
        const velocity = new Vec3();
        body.getVelocityAtWorldPoint(p, velocity);
        v = velocity.dot(forward);
        side = velocity.dot(right);
        t.surface =
          w.raycastResult.body?.shapes[0] instanceof ConvexPolyhedron
            ? "Rock"
            : this.sampleSurface(p.x, p.z, p.y);
        // Tread bite on loose ground, with a smaller effect on exposed rock.
        const loose =
          t.surface === "Gravel" ||
          t.surface === "Dune" ||
          t.surface === "Sand" ||
          t.surface === "Powder";
        const bite = loose
          ? this.spec.looseGrip
          : t.surface === "Rock"
            ? 1 + 0.55 * (this.spec.looseGrip - 1)
            : 1;
        // Siped all-terrain tread. Small gains on ice, larger on turf and loose stone.
        const tread =
          t.surface === "Ice"
            ? 1.045
            : t.surface === "Grass"
              ? 1.25
              : t.surface === "Gravel"
                ? 1.17
                : t.surface === "Rock"
                  ? 1.125
                  : 1.15;
        // Low-pressure tread conforms to loose ground. Keep bare ice slippery.
        const crawlGrip = !this.crawling
          ? 1
          : t.surface === "Ice"
            ? 1.16
            : loose
              ? 1.28
              : 1.22;
        const mu =
          compounds[t.surface].mu * this.condition * bite * tread * crawlGrip;
        t.grip =
          mu *
          t.load *
          Math.min(1.1, ((4800 * this.spec.footprint) / t.load) ** 0.09);
        if (w.raycastResult.shape instanceof Heightfield) {
          const scrub = Math.hypot(t.omega * w.radius - v, side);
          const pack = this.soil.press(
            p.x,
            p.z,
            t.surface,
            t.load / this.spec.footprint,
            v,
            scrub,
            dt,
            this.spec.footprint,
            forward.x,
            forward.z,
            side,
          );
          t.sink = this.soil.depth(p.x, p.z);
          const digging = Math.min(1, scrub / 4);
          t.grip *= 1 + pack * (0.14 - 0.31 * digging);
          t.rolling += pack * (0.65 * digging - 0.23);
        }
        t.alpha = Math.atan2(side, Math.max(2.2, Math.abs(v)));
      }
      const compound = compounds[t.surface];
      const lateral =
        -Math.min(51000 * this.spec.footprint, 9.6 * t.load) *
        t.alpha *
        compound.stiff;
      // Static brake reaction along the contact plane, inside the friction circle.

      const hold =
        this.crawlHold && gravity && Math.abs(v) < 0.45
          ? ((-t.load * gravity.dot(forward)) /
              Math.max(1, -gravity.dot(w.raycastResult.hitNormalWorld))) *
            (1 - Math.abs(v) / 0.45)
          : 0;
      return {
        t,
        w,
        v,
        compound,
        lateral,
        hold,
        p,
        forward,
        right,
        r: w.radius,
      };
    });
    const substeps = 12,
      h = dt / substeps;
    for (let k = 0; k < substeps; k++) {
      for (const { t, w, v, compound, lateral, hold, r } of contacts) {
        const slip = (t.omega * r - v) / Math.max(2, Math.abs(v));
        const drive =
          hold +
          Math.min(50000 * this.spec.footprint, 11 * t.load) *
            slip *
            compound.stiff;
        const slideLoss =
          this.handbrake && (t === this.tyres[2] || t === this.tyres[3])
            ? 0.16 * Math.min(1, Math.abs(slip)) * Math.min(1, Math.abs(v) / 5)
            : 0;
        const scale = Math.min(
          1,
          (t.grip *
            (1 - slideLoss) *
            (1 -
              compound.fade *
                Math.min(
                  1,
                  Math.max(0, Math.hypot(slip, t.alpha) - 0.12) * 2.5,
                ))) /
            Math.max(0.001, Math.hypot(drive, lateral)),
        );
        const fx = drive * scale;
        t.slip += slip / substeps;
        t.fx += fx / substeps;
        t.fy += (lateral * scale) / substeps;
        const inertia = this.spec.inertia;
        const free = t.omega + ((w.engineForce - fx) * r * h) / inertia;
        const resistance =
          ((w.brake +
            t.load *
              r *
              (compound.roll *
                t.rolling *
                (1 +
                  (t.surface === "Dune" || t.surface === "Powder"
                    ? Math.min(0.38, Math.abs(slip) * 0.45)
                    : 0)))) *
            h) /
          inertia;
        t.omega = clamp(free - clamp(free, resistance), 125);
      }
      this.couple();
      if (this.handbrake) this.tyres[2].omega = this.tyres[3].omega = 0;
      for (const t of this.tyres) t.angle -= t.omega * h;
    }
    for (const { t, forward, right, p } of contacts) {
      if (t.load > 0) {
        const force = forward.scale(t.fx).vadd(right.scale(t.fy));
        impulses.push({ force, arm: p.vsub(body.position) });
      }
    }
    for (const { force, arm } of impulses)
      body.applyImpulse(force.scale(dt), arm);
  }
  override updateVehicle(dt: number) {
    this.stepTime = dt;
    super.updateVehicle(dt);
    // Replace Cannon's no-slip visual estimate with integrated wheel rotation.
    this.wheelInfos.forEach((w, i) => {
      w.rotation = this.tyres[i].angle;
    });
  }
}
