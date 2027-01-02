import { fleet } from "./fleet.ts";
// Crankshaft speed in rad/s, torque in N m. Ratios include the final drive.

const curve = [
  [700, 215],
  [1000, 264],
  [1500, 326],
  [2050, 365],
  [2600, 352],
  [3300, 316],
  [4100, 249],
  [4550, 190],
];
const unit = 30 / Math.PI;
const sat = (v: number) => Math.min(1, Math.max(0, v));
export function torqueAt(rpm: number) {
  for (let i = 1; i < curve.length; i++) {
    const [a, x] = curve[i - 1],
      [b, y] = curve[i];
    if (rpm <= b) return x + (y - x) * sat((rpm - a) / (b - a));
  }
  return 190;
}
export class Diesel {
  spec = fleet.summit;
  constructor(spec = fleet.summit) {
    this.spec = spec;
    this.omega = spec.idle / unit;
  }
  omega = 850 / unit;
  get rpm() {
    return this.omega * unit;
  }
  gear = 1;
  crawling = false;
  private reduction(low: boolean) {
    return (
      this.spec.final *
      (this.crawling ? this.spec.crawl * 1.55 : low ? this.spec.crawl : 1)
    );
  }
  boost = 0;
  shift = 0;
  private shiftDuration = 0.16;
  lockout = 0;
  cut = false;
  drag = 0;
  fuelRate = 0;
  coupling = 0;
  step(
    dt: number,
    pedal: number,
    shaft: number,
    reverse: boolean,
    low: boolean,
    park: boolean,
    fuel: boolean,
    connectedMass = 0,
    roadSpeed = Infinity,
  ) {
    const spec = this.spec,
      scale = spec.torque / 365;
    const titan = spec === fleet.monster;
    const ratios = spec.ratios;
    const range = this.reduction(low);
    this.lockout = Math.max(0, this.lockout - dt);
    this.shift = Math.max(0, this.shift - dt);
    const input = Math.abs(shaft) * range * unit;
    if (reverse !== this.gear < 0 || (this.crawling && this.gear > 1)) {
      this.gear = reverse ? -1 : 1;
      this.shift = 0;
      this.lockout = 0.25;
    }
    if (!this.crawling && !reverse && !this.lockout && !park) {
      const speed = input * ratios[this.gear];
      const up = spec.shiftAt - (1 - pedal) * 930;
      const down =
        Math.max(spec.idle * 1.55, spec.peak * 0.86) +
        pedal * (low ? 860 : 710);
      // Beyond the two launch gears, spinning tyres alone must not trigger an upshift on a loose climb.
      const roadRpm =
        (Math.max(0, roadSpeed) * range * unit * ratios[this.gear]) /
        spec.radius;
      const shiftSpeed =
        low && this.gear >= 3 ? Math.min(speed, roadRpm * 1.12) : speed;
      if (
        shiftSpeed > up &&
        this.gear < ratios.length - 1 &&
        this.rpm > up - 350
      ) {
        this.gear++;
        this.shift = this.shiftDuration = titan ? 0.21 : spec.shiftTime;
        this.lockout = 0.62;
      } else if (
        this.gear > 1 &&
        speed < down &&
        input * ratios[this.gear - 1] < up - 180
      ) {
        this.gear--;
        this.shift = this.shiftDuration = titan
          ? 0.16
          : Math.min(0.12, spec.shiftTime * 0.75);
        this.lockout = 0.43;
      }
    }
    const reduction = ratios[Math.abs(this.gear)] * range;
    const sign = reverse ? -1 : 1;
    const target = Math.max(0, shaft * sign * reduction);
    const rpm = this.rpm;
    // Feather reverse before the hard fuel cut, including on loose surfaces.
    if (reverse) {
      const fade = sat((rpm / spec.governor - 0.65) / 0.23);
      pedal *= 1 - fade * fade * (3 - 2 * fade);
    }
    this.cut = rpm > spec.governor || (this.cut && rpm > spec.governor - 300);
    // Reduce injected fuel during gear changes, then restore it with clutch take-up.

    // Smooth clutch take-up at both ends of each gear change.
    const phase = sat(1 - this.shift / this.shiftDuration);
    const takeUp = phase * phase * (3 - 2 * phase);
    pedal *= 1 - (titan ? 0.76 : 0.58) * (1 - takeUp);
    const exhaust = fuel && !this.cut ? pedal : 0;
    this.boost +=
      (sat((rpm - spec.idle + 50) / (titan ? 1440 : 1000)) * exhaust -
        this.boost) *
      (1 - Math.exp(-dt / (exhaust > 0.2 ? spec.spool : 0.19)));
    const friction = scale * (14 + 0.009 * rpm + 0.000002 * rpm * rpm);
    const idle = sat((spec.idle + 25 - rpm) / 190);
    const demand = fuel && !this.cut ? Math.max(idle, pedal) : 0;
    const combustion =
      demand *
      (scale *
        torqueAt(
          rpm < spec.peak
            ? (rpm * 2050) / spec.peak
            : 2050 + ((rpm - spec.peak) * 2400) / (spec.governor - spec.peak),
        ) *
        (titan
          ? 0.69 + 0.31 * this.boost
          : 1 - spec.turboShare * (1 - this.boost)) +
        friction);
    // Pumping loss ramps in above idle on closed-throttle overrun.
    const pumping =
      scale *
      10 *
      spec.overrun *
      sat((rpm - 1150) / 1650) *
      (1 - sat(pedal * 4)) *
      (park ? 0 : 1);
    const net = combustion - friction - pumping;
    const inertia = spec.flywheel;
    const engagement = park
      ? 0
      : takeUp *
        Math.max(
          sat((target * unit - spec.idle + 30) / 380),
          pedal * sat((rpm - spec.idle + 110) / 720),
        );
    // Solve a slipping clutch against the flywheel and reflected wheel inertia.
    const slip = this.omega - target;
    const capacity = engagement * 510 * scale;
    const reflectedMass =
      4 * spec.inertia +
      spec.mass *
        spec.radius ** 2 *
        0.97 *
        Math.max(sat(connectedMass), sat(1 - Math.abs(slip) / 85));
    const transfer =
      (slip + (net * dt) / inertia) /
      (1 / (16 * scale) + dt * (1 / inertia + reduction ** 2 / reflectedMass));
    this.coupling = Math.max(-capacity, Math.min(capacity, transfer));
    this.omega = Math.max(
      0,
      this.omega + (dt * (net - this.coupling)) / inertia,
    );
    this.drag = Math.max(0, -this.coupling);
    this.fuelRate = combustion * this.omega * 0.000081;
    return this.wheelForce(this.coupling, low);
  }
  wheelForce(torque: number, low: boolean) {
    return (
      (Math.sign(this.gear) *
        torque *
        this.spec.ratios[Math.abs(this.gear)] *
        this.reduction(low) *
        0.88) /
      this.spec.radius
    );
  }
}
