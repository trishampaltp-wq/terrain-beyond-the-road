import * as T from "three";
export const rainfall = { value: 0 },
  groundWater = { value: 0 };
export const sunVector = new T.Vector3(-39, 34, -31);
export const dusk = { value: 0 },
  clock = { value: 0 };
export const chassisPose = new T.Vector4();
export const contactRadius = { value: 0.405 };
export const tyrePositions = Array.from(
  { length: 4 },
  () => new T.Vector3(0, -999, 0),
);

export const night = { value: 0 };
export const beamModes = ["AUTO", "LOW", "HIGH", "OFF"];
export class Cycle {
  hour = 6;
  mode = 0;
  advance(seconds: number) {
    this.hour = (this.hour + seconds / 50) % 24;
  }
  skip() {
    this.hour = [5.8, 12, 17.6, 22].find((t) => t > this.hour + 0.1) ?? 5.8;
  }
  get elevation() {
    return Math.sin(((this.hour - 6) * Math.PI) / 12);
  }
  get darkness() {
    return 1 - T.MathUtils.smoothstep(this.elevation, -0.17, 0.12);
  }
  get beam() {
    return this.mode === 0
      ? this.elevation < 0.14
        ? 1
        : 0
      : this.mode === 3
        ? 0
        : this.mode;
  }
  get label() {
    const minutes = Math.floor(this.hour * 60);
    return (
      String(Math.floor(minutes / 60)).padStart(2, "0") +
      ":" +
      String(minutes % 60).padStart(2, "0") +
      " · " +
      beamModes[this.mode] +
      (this.mode === 0 ? (this.beam ? " LOW" : " OFF") : "")
    );
  }
}

export function daylight(scene: T.Scene, sun: T.DirectionalLight) {
  const fill = new T.HemisphereLight(0xd9ecff, 0xc39876, 1.38);
  scene.add(sun, sun.target, fill);
  const rim = new T.DirectionalLight(0xbfdfff, 0.45);
  rim.position.set(4, 3, 8);
  scene.add(rim);
  const lamps = [-1, 1].map((s) => {
    const light = new T.SpotLight(0xffebca, 0, 60, 0.41, 0.64, 1);
    // Keep the shader layout stable across beam changes. PCF filtering is
    // shared with the sun, but each lamp has its own depth and penumbra.
    light.castShadow = true;
    light.shadow.mapSize.set(768, 768);
    light.shadow.camera.near = 0.35;
    light.shadow.normalBias = 0.014;
    light.shadow.bias = -0.000025;
    scene.add(light, light.target);
    return { s, light };
  });
  const haze = new T.Color(0xffaf89),
    blue = new T.Color(0x112138),
    warm = new T.Color(0xffa463),
    moon = new T.Color(0x96bbff);
  return (
    time: number,
    cycle: Cycle,
    car: T.Group,
    length = 1.93,
    radius = 0.405,
  ) => {
    clock.value = time;
    contactRadius.value = radius;
    const e = cycle.elevation,
      n = cycle.darkness,
      twilight = 1 - T.MathUtils.smoothstep(Math.abs(e), 0.02, 0.39);
    dusk.value = twilight;
    night.value = n;
    const a = ((cycle.hour - 12) * Math.PI) / 12;
    sunVector
      .set(-Math.sin(a), Math.max(0.1, Math.abs(e) * 0.96), -0.6)
      .normalize()
      .multiplyScalar(112);
    sun.position.copy(car.position).add(sunVector);
    sun.target.position.copy(car.position);
    sun.color.lerp(warm, twilight).lerp(moon, n);
    sun.intensity = (sun.intensity + 0.42 * twilight) * (1 - n) + 0.22 * n;
    const fog = scene.fog as T.FogExp2;
    fog.color.lerp(haze, 0.56 * twilight).lerp(blue, n);
    fog.density += 0.002 * n;
    fill.color.setHex(0xd9ecff).lerp(moon, n);
    fill.intensity = (1.04 - 0.21 * twilight) * (1 - n) + 0.19 * n;
    rim.intensity = 0.26 - 0.22 * n;
    const high = cycle.beam === 2;
    for (const { s, light } of lamps) {
      light.position
        .set(0.73 * s, 0.405, -length - 0.11)
        .applyQuaternion(car.quaternion)
        .add(car.position);
      light.target.position
        .set(s * (high ? 1.6 : 2.8), high ? -0.85 : -2.3, -26)
        .applyQuaternion(car.quaternion)
        .add(car.position);
      light.shadow.autoUpdate = cycle.beam !== 0;
      light.distance = high ? 148 : 62;
      light.angle = high ? 0.31 : 0.51;
      light.intensity = cycle.beam ? (high ? 415 : 164) : 0;
      light.color.setHex(high ? 0xf0f7ff : 0xffe6bc);
    }
    return lamps;
  };
}
