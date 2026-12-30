import { rainfall, groundWater } from "./lighting.ts";
import { spray } from "./spray.ts";
import * as T from "three";
import { hash } from "./terrain.ts";
import { desert } from "./surfaces.ts";
import type { Drive } from "./drive.ts";
export function weather(scene: T.Scene, sun: T.DirectionalLight, d: Drive) {
  const scatter = spray(scene, d);
  const flakes = new Float32Array(3600);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(flakes, 3));
  const snow = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xeefaff,
      size: 0.045,
      transparent: true,
      depthWrite: false,
    }),
  );
  snow.frustumCulled = false;
  const last = Array.from({ length: 4 }, () => new T.Vector3(0, -999, 0));

  const dustPos = new Float32Array(360 * 3),
    dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(dustPos, 3));
  const billow = document.createElement("canvas");
  billow.width = billow.height = 64;
  const ctx = billow.getContext("2d")!,
    gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(1, "transparent");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  snow.material.map = new T.CanvasTexture(billow);
  snow.material.size = 0.095;
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      map: new T.CanvasTexture(billow),
      size: 0.74,
      transparent: true,
      depthWrite: false,
      opacity: 0.21,
    }),
  );
  const dustBounds = new T.Box3(),
    point = new T.Vector3();
  dustGeo.boundingSphere = new T.Sphere();
  dustPos.fill(-9999);
  const life = new Float32Array(360);
  let cloud = 0;
  // Falling streaks wrap independently in a camera-relative volume.
  const drops = new T.BufferGeometry(),
    endpoints = [];
  for (let i = 0; i < 2400; i++)
    for (const t of [0, 1]) endpoints.push(hash(i, 991), hash(i, 992), t);
  drops.setAttribute("position", new T.Float32BufferAttribute(endpoints, 3));
  const seconds = { value: 0 };
  const shower = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      uniforms: { rainfall, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float seconds,rainfall;varying float alpha;
 void main(){
 vec3 seed=vec3(position.x,fract(position.x*103.43+position.y*47.28),position.y);
 vec3 delta=vec3(1.27,-13.-seed.x*4.,.54);
 vec3 p=mod(seed*30.+delta*seconds-cameraPosition,30.)-15.;
 alpha=rainfall*.24*(1.-smoothstep(6.,15.,length(p)))*(.36+.64*position.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition+delta*.018*position.z,1.);
 }`,
      fragmentShader: `varying float alpha;void main(){
 gl_FragColor=vec4(.51,.61,.68,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  shower.frustumCulled = false;
  scene.add(shower, snow, dust);
  return (
    cam: T.Camera,
    time: number,
    dt: number,
    rain: boolean,
    particles = true,
  ) => {
    scatter(dt, particles);
    dust.visible = particles;
    const p = cam.position;
    const cold = T.MathUtils.smoothstep(-p.z, 2540, 2720),
      warm = desert(p.z);
    seconds.value = time;
    rainfall.value = T.MathUtils.damp(
      rainfall.value,
      rain ? 1 - cold : 0,
      2,
      dt,
    );
    groundWater.value = T.MathUtils.damp(
      groundWater.value,
      rainfall.value,
      rain ? 0.85 : 0.12,
      dt,
    );
    shower.visible = particles && rainfall.value > 0.005;
    const fog = scene.fog as T.FogExp2;
    fog.color
      .setHex(0xacbfc9)
      .lerp(new T.Color(0xb2c6d7), warm)
      .lerp(new T.Color(0xb5cadc), cold);
    fog.density = 0.00069 + cold * 0.00118 - warm * 0.00012;
    const woods =
      T.MathUtils.smoothstep(-p.z, 280, 340) *
      (1 - T.MathUtils.smoothstep(-p.z, 510, 600)) *
      T.MathUtils.smoothstep(-p.x, 60, 100);
    const cedar =
      T.MathUtils.smoothstep(-p.z, 575, 620) *
      (1 - T.MathUtils.smoothstep(-p.z, 902, 958)) *
      (1 - T.MathUtils.smoothstep(Math.abs(p.x), 60, 105));
    fog.density += cedar * 0.0033;
    fog.color.lerp(new T.Color(0x869994), cedar * 0.83);
    fog.density += woods * 0.00084;
    fog.color.lerp(new T.Color(0xb0bdb3), woods * 0.78);
    sun.color
      .setHex(0xffd7a2)
      .lerp(new T.Color(0xfff3e0), warm)
      .lerp(new T.Color(0xdaebff), cold);
    fog.density += (0.002 - 0.00135 * warm) * rainfall.value;
    sun.intensity = (3.15 - 0.93 * cold) * (1 - 0.62 * rainfall.value);
    sun.intensity *= 1 - 0.32 * cedar;
    snow.visible = particles && cold > 0;
    snow.material.opacity = cold * 0.82;
    if (cold)
      for (let i = 0; i < flakes.length; i += 3) {
        flakes[i] =
          p.x +
          T.MathUtils.euclideanModulo(hash(i, 2) * 30 + time * 1.5 - p.x, 30) -
          15;
        flakes[i + 1] =
          p.y +
          T.MathUtils.euclideanModulo(
            hash(i, 3) * 16 - time * (1.4 + hash(i, 5)) - p.y,
            16,
          ) -
          8;
        flakes[i + 2] =
          p.z +
          T.MathUtils.euclideanModulo(hash(i, 4) * 30 + time * 0.65 - p.z, 30) -
          15;
      }
    geo.attributes.position.needsUpdate = true;
    dust.material.color.setHex(warm > 0.5 ? 0xb9aa94 : 0xe2efff);
    for (let n = 0; n < life.length; n++)
      if (life[n] > 0) {
        life[n] -= dt;
        dustPos[3 * n + 1] += dt * (0.46 + hash(n, 7));
        dustPos[3 * n] += dt * 0.41;
        if (life[n] <= 0) dustPos[3 * n + 1] = -9999;
      }
    d.car.tyres.forEach((t, i) => {
      const hit = d.car.wheelInfos[i].raycastResult.hitPointWorld;
      if (!t.load || !["Sand", "Dune", "Snow", "Powder"].includes(t.surface)) {
        last[i].y = -999;
        return;
      }
      const q = new T.Vector3(hit.x, hit.y, hit.z),
        dist = q.distanceTo(last[i]);
      const spinning = Math.abs(t.slip) > 0.55;
      if (dist < 0.21 && !spinning) return;
      if (dist < 2) {
        if (Math.abs(d.speed) > 2 || spinning)
          for (let j = 0; j < Math.min(6, 1 + Math.abs(t.slip) * 11); j++) {
            const n = cloud++ % 360;
            dustPos.set(
              [
                q.x + hash(n, 1) * 0.4 - 0.2,
                q.y + 0.08,
                q.z + hash(n, 2) * 0.4 - 0.2,
              ],
              3 * n,
            );
            life[n] = 0.35 + hash(n, 3) * 0.65;
          }
      }
      last[i].copy(q);
    });
    dustBounds.makeEmpty();
    for (let i = 0; i < life.length; i++)
      if (life[i] > 0)
        dustBounds.expandByPoint(point.fromArray(dustPos, 3 * i));
    dust.visible = particles && !dustBounds.isEmpty();
    if (dust.visible) {
      dustBounds.getBoundingSphere(dustGeo.boundingSphere!);
      dustGeo.boundingSphere!.radius += 2;
      dustGeo.attributes.position.needsUpdate = true;
    }
  };
}
