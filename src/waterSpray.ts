import * as T from "three";
import { night } from "./lighting.ts";
export function spray(scene: T.Scene) {
  const count = 2304,
    xyz = new Float32Array(count * 3),
    velocity = new Float32Array(count * 3),
    life = new Float32Array(count),
    size = new Float32Array(count);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(xyz, 3));
  geometry.setAttribute("radius", new T.BufferAttribute(size, 1));
  geometry.setAttribute("drift", new T.BufferAttribute(velocity, 3));
  const drops = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { night },
      vertexShader: `attribute float radius;attribute vec3 drift;varying vec2 axis;varying float stretch; varying float opacity; void main(){
vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
vec2 dir=(modelViewMatrix*vec4(drift,0.)).xy;
 axis=normalize(vec2(dir.x,-dir.y)+vec2(.0001));
 stretch=1.+min(2.3,length(dir)*.24);
 gl_PointSize=clamp(radius*890.*stretch/max(.1,-p.z),1.,22.);
opacity=radius>0.?min(1.,radius*40.):0.;}`,
      fragmentShader: `varying vec2 axis;varying float stretch;varying float opacity;uniform float night;void main(){
vec2 q=gl_PointCoord-.5;float d=length(vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x))*stretch));
gl_FragColor=vec4(vec3(.82,.94,1.)*(1.-.78*night),opacity*(1.-smoothstep(.12,.5,d))*.74);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  drops.frustumCulled = false;
  drops.renderOrder = 3;
  scene.add(drops);
  let cursor = 0,
    live = false;
  return {
    emit(
      x: number,
      y: number,
      z: number,
      dx: number,
      dz: number,
      speed: number,
      depth: number,
      entry: boolean,
    ) {
      const force = Math.min(10, speed) * Math.min(1, Math.sqrt(depth * 10));
      for (let n = 0; n < force * (entry ? 19 : 8); n++) {
        const i = cursor++ % count,
          k = i * 3,
          a =
            Math.atan2(dz, dx) +
            (Math.random() < 0.5 ? -1 : 1) * (1.08 + Math.random() * 1.34),
          out = force * (0.18 + 0.44 * Math.random());
        xyz.set([x + 0.18 * Math.cos(a), y + 0.03, z + 0.18 * Math.sin(a)], k);
        velocity.set(
          [
            out * Math.cos(a) + dx * 0.34,
            force * (0.1 + Math.random() * (entry ? 0.57 : 0.4)),
            out * Math.sin(a) + dz * 0.34,
          ],
          k,
        );
        life[i] = 0.84;
        size[i] = 0.012 + Math.random() ** 3 * 0.082;
      }
      live = true;
    },
    step(dt: number, y: number, enabled: boolean) {
      drops.visible = live && enabled;
      if (!live) return;
      live = false;
      for (let i = 0; i < count; i++)
        if (size[i]) {
          const k = i * 3;
          velocity[k + 1] -= 9.81 * dt;
          const drag = Math.exp(-dt * (0.48 + 0.017 / size[i]));
          velocity[k] *= drag;
          velocity[k + 2] *= drag;
          for (let j = k; j < k + 3; j++) xyz[j] += velocity[j] * dt;
          life[i] -= dt;
          if (!enabled || life[i] <= 0 || xyz[k + 1] < y || xyz[k + 1] > y + 5)
            size[i] = 0;
          else {
            live = true;
            size[i] *= Math.exp(-dt * 1.4);
          }
        }
      geometry.attributes.drift.needsUpdate = true;
      geometry.attributes.position.needsUpdate =
        geometry.attributes.radius.needsUpdate = true;
    },
  };
}
