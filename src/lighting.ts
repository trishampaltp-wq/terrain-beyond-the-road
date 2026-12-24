import * as T from "three";
export const sunVector = new T.Vector3(-39, 34, -31);
export const dusk = { value: 0 },
  clock = { value: 0 };
export const chassisPose = new T.Vector4();
export const tyrePositions = Array.from(
  { length: 4 },
  () => new T.Vector3(0, -999, 0),
);

export function daylight(scene: T.Scene, sun: T.DirectionalLight) {
  const fill = new T.HemisphereLight(0xd9ecff, 0xc39876, 1.38);
  scene.add(sun, sun.target, fill);
  const rim = new T.DirectionalLight(0xbfdfff, 0.45);
  rim.position.set(4, 3, 8);
  scene.add(rim);
  return (time: number, late: boolean, p: T.Vector3) => {
    clock.value = time;
    dusk.value = late ? 1 : 0;
    sunVector.set(-39, late ? 15 : 34, -31);
    sun.position.copy(p).add(sunVector);
    sun.target.position.copy(p);
    if (late) {
      sun.color.setHex(0xffad68);
      sun.intensity = 3.15;
      (scene.fog as T.FogExp2).color.lerp(new T.Color(0xffaf89), 0.56);
    }
    fill.color.setHex(late ? 0xa7bfea : 0xd9ecff);
    fill.intensity = late ? 1.08 : 1.38;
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
