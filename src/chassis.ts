import { RaycastVehicle, Vec3, ConvexPolyhedron } from "cannon-es";
import { compounds, type Surface } from "./surfaces.ts";
const clamp = (x: number, max: number) => Math.min(max, Math.max(-max, x));
const tyre = () => ({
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

export class Chassis extends RaycastVehicle {
  tyres = Array.from({ length: 4 }, tyre);
  sampleSurface: (x: number, z: number, y: number) => Surface = () => "Gravel";
  rearLocked = false;
  frontLocked = false;
  centerLocked = false;
  couple() {
    const [fl, fr, rl, rr] = this.tyres;
    // Equal wheel inertia: constrain speed without adding angular momentum.
    if (this.frontLocked) fl.omega = fr.omega = (fl.omega + fr.omega) * 0.5;
    if (this.rearLocked) rl.omega = rr.omega = (rl.omega + rr.omega) * 0.5;
    if (this.centerLocked) {
      const delta = (fl.omega + fr.omega - rl.omega - rr.omega) / 4;
      fl.omega -= delta;
      fr.omega -= delta;
      rl.omega += delta;
      rr.omega += delta;
    }
  }
  resetSpin() {
    this.tyres = Array.from({ length: 4 }, tyre);
  }
  override updateSuspension() {
    const wheels = this.wheelInfos;
    for (const w of wheels) {
      w.suspensionForce = 0;
      if (!w.isInContact) continue;
      const travel = w.suspensionRestLength - w.suspensionLength;
      // Rising-rate elastomer end stop; digressive dampers bleed off sharp impacts.
      const bump = Math.max(0, travel - 0.195);
      const rate = w.suspensionRelativeVelocity;
      const damping = rate < 0 ? w.dampingCompression : w.dampingRelaxation;
      const normal = Math.min(1.6, w.clippedInvContactDotSuspension);
      const force =
        (travel * w.suspensionStiffness + bump * bump * 1800000) * normal -
        (damping * rate) / (1 + 0.22 * Math.abs(rate));
      w.suspensionForce = Math.max(0, Math.min(w.maxSuspensionForce, force));
    }
    for (const i of [0, 2]) {
      const a = wheels[i],
        b = wheels[i + 1];
      if (!a.isInContact || !b.isInContact) continue;
      // Couple the two sides without creating net vertical force or pulling on the ground.
      const diff =
        (b.suspensionLength - a.suspensionLength) * (i === 0 ? 8500 : 5200);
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
    const impulses: { force: Vec3; arm: Vec3 }[] = [];
    const contacts = this.wheelInfos.map((w, i) => {
      const t = this.tyres[i];
      const { hitPointWorld: p, hitNormalWorld: n } = w.raycastResult;
      t.load = Math.min(w.maxSuspensionForce, w.suspensionForce);
      t.fx = t.fy = t.slip = t.alpha = t.grip = 0;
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
        const mu = compounds[t.surface].mu;
        t.grip = mu * t.load * Math.min(1.1, (4800 / t.load) ** 0.09);
        t.alpha = Math.atan2(side, Math.max(2.2, Math.abs(v)));
      }
      const compound = compounds[t.surface];
      const lateral = -Math.min(48000, 9 * t.load) * t.alpha * compound.stiff;
      return { t, w, v, compound, lateral, p, forward, right, r: w.radius };
    });
    const substeps = 12,
      h = dt / substeps;
    for (let k = 0; k < substeps; k++) {
      for (const { t, w, v, compound, lateral, r } of contacts) {
        const slip = (t.omega * r - v) / Math.max(2, Math.abs(v));
        const drive = Math.min(50000, 11 * t.load) * slip * compound.stiff;
        const scale = Math.min(
          1,
          (t.grip *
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
        const inertia = 3.1;
        const free = t.omega + ((w.engineForce - fx) * r * h) / inertia;
        const resistance =
          ((w.brake +
            t.load *
              r *
              (compound.roll *
                (1 +
                  (t.surface === "Dune" || t.surface === "Powder"
                    ? Math.min(0.38, Math.abs(slip) * 0.45)
                    : 0)))) *
            h) /
          inertia;
        t.omega = clamp(free - clamp(free, resistance), 125);
      }
      this.couple();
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
    super.updateVehicle(dt);
    // Replace Cannon's no-slip visual estimate with integrated wheel rotation.
    this.wheelInfos.forEach((w, i) => {
      w.rotation = this.tyres[i].angle;
    });
  }
}
