import * as T from "three";
import { hash, surface } from "./terrain.ts";
import { desert } from "./surfaces.ts";
import type { Drive } from "./drive.ts";
export function weather(scene: T.Scene, sun: T.DirectionalLight, d: Drive) {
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
  const strip = new T.PlaneGeometry(0.24, 0.38);
  strip.rotateX(-Math.PI / 2);
  const tracks = new T.InstancedMesh(
    strip,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -2,
      side: T.DoubleSide,
    }),
    1800,
  );
  tracks.frustumCulled = false;
  tracks.count = 0;
  const last = Array.from({ length: 4 }, () => new T.Vector3(0, -999, 0));
  const dummy = new T.Object3D();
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
  dust.frustumCulled = false;
  dustPos.fill(-9999);
  const life = new Float32Array(360);
  let index = 0,
    cloud = 0;
  scene.add(snow, tracks, dust);
  return (cam: T.Camera, time: number, dt: number) => {
    const p = cam.position;
    const cold = T.MathUtils.smoothstep(-p.z, 2540, 2720),
      warm = desert(p.z);
    const fog = scene.fog as T.FogExp2;
    fog.color
      .setHex(0xd3dce0)
      .lerp(new T.Color(0xffd69e), warm)
      .lerp(new T.Color(0xb5cadc), cold);
    fog.density = 0.00285 + cold * 0.0019 - warm * 0.00065;
    sun.color
      .setHex(0xffe1b2)
      .lerp(new T.Color(0xffcd97), warm)
      .lerp(new T.Color(0xdaebff), cold);
    sun.intensity = 2.65 - 0.62 * cold;
    snow.visible = cold > 0;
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
    dust.material.color.setHex(warm > 0.5 ? 0xe0b076 : 0xe2efff);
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
      if (dist < 0.21) return;
      if (dist < 2 && Math.abs(surface(q.x, q.z) - q.y) < 0.12) {
        dummy.position.lerpVectors(last[i], q, 0.5);
        dummy.position.y += 0.025;
        dummy.scale.z = (dist + 0.035) / 0.38;
        const forward = q.clone().sub(last[i]).normalize();
        const right = new T.Vector3(forward.z, 0, -forward.x).normalize();
        right.y =
          surface(q.x + right.x * 0.5, q.z + right.z * 0.5) -
          surface(q.x - right.x * 0.5, q.z - right.z * 0.5);
        const up = forward.clone().cross(right).normalize();
        dummy.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(up.clone().cross(forward), up, forward),
        );
        dummy.updateMatrix();
        tracks.setMatrixAt(index, dummy.matrix);
        tracks.setColorAt(index, new T.Color(warm > 0.5 ? 0x633014 : 0x436079));
        tracks.count = Math.min(tracks.count + 1, 1800);
        index = (index + 1) % 1800;
        tracks.instanceMatrix.needsUpdate = true;
        tracks.instanceColor!.needsUpdate = true;
        if (Math.abs(d.speed) > 2)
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
    dustGeo.attributes.position.needsUpdate = true;
  };
}
