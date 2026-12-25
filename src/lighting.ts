import * as T from "three";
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
  hour = 16;
  mode = 0;
  advance(seconds: number) {
    this.hour = (this.hour + seconds / 60) % 24;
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
      .multiplyScalar(59);
    sun.position.copy(car.position).add(sunVector);
    sun.target.position.copy(car.position);
    sun.color.lerp(warm, twilight).lerp(moon, n);
    sun.intensity = (sun.intensity + 0.42 * twilight) * (1 - n) + 0.22 * n;
    const fog = scene.fog as T.FogExp2;
    fog.color.lerp(haze, 0.56 * twilight).lerp(blue, n);
    fog.density += 0.002 * n;
    fill.color.setHex(0xd9ecff).lerp(moon, n);
    fill.intensity = (1.38 - 0.34 * twilight) * (1 - n) + 0.19 * n;
    rim.intensity = 0.45 - 0.41 * n;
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
      light.distance = high ? 120 : 52;
      light.angle = high ? 0.31 : 0.51;
      light.intensity = cycle.beam ? (high ? 320 : 145) : 0;
      light.color.setHex(high ? 0xf0f7ff : 0xffe6bc);
    }
    return lamps;
  };
}

// HDR mountain panorama for rough metallic highlights and sharp glass reflections.
export function reflections() {
  const width = 512,
    height = 256,
    pixels = new Uint16Array(width * height * 4);
  const c = new T.Color(),
    dir = new T.Vector3(),
    light = sunVector.clone().normalize();
  for (let y = 0, k = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const a = (x * Math.PI * 2) / width - Math.PI,
        b = (y / height - 0.5) * Math.PI;
      dir.set(
        Math.cos(a) * Math.cos(b),
        Math.sin(b),
        Math.sin(a) * Math.cos(b),
      );
      const ridge =
        0.07 +
        0.08 * Math.sin(5 * a) +
        0.032 * Math.cos(17 * a) +
        0.022 * Math.sin(39 * a) +
        0.015 * Math.cos(117 * a);
      if (b < ridge)
        c.setRGB(0.085, 0.1, 0.104).multiplyScalar(
          0.85 + 0.25 * Math.sin(a * 36) + 0.1 * Math.sin(a * 156),
        );
      else {
        c.setRGB(1.3, 1.38, 1.45).lerp(
          new T.Color(0.095, 0.28, 0.6),
          Math.min(1, b * 1.41),
        );
        c.addScalar(12 * Math.pow(Math.max(0, dir.dot(light)), 390));
      }
      if (b < -0.12) c.setRGB(0.24, 0.157, 0.097);
      for (const v of [c.r, c.g, c.b, 1])
        pixels[k++] = T.DataUtils.toHalfFloat(v);
    }
  const tex = new T.DataTexture(
    pixels,
    width,
    height,
    T.RGBAFormat,
    T.HalfFloatType,
  );
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
