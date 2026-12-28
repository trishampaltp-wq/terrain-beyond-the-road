import * as T from "three";
import { night } from "./lighting.ts";
export function spray(scene: T.Scene) {
  const count = 2304,
    xyz = new Float32Array(count * 3),
    velocity = new Float32Array(count * 3),
    birth = new Float32Array(count),
    size = new Float32Array(count);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(xyz, 3));
  geometry.setAttribute("radius", new T.BufferAttribute(size, 1));
  geometry.setAttribute("drift", new T.BufferAttribute(velocity, 3));
  const time = { value: 0 },
    level = { value: 0 };
  geometry.setAttribute("birth", new T.BufferAttribute(birth, 1));
  const drops = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { night, time, level },
      vertexShader: `uniform float time,level;attribute float birth;attribute float radius;attribute vec3 drift;varying vec2 axis;varying float stretch; varying float opacity; void main(){
float age=time-birth;
if(age<0.||age>.84||radius<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
float drag=.48+.017/radius, decay=exp(-drag*age);
vec3 pos=position+vec3(drift.x*(1.-decay)/drag,age*(drift.y-4.905*age),drift.z*(1.-decay)/drag);
if(pos.y<level){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
vec4 p=modelViewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*p;
vec2 dir=(modelViewMatrix*vec4(drift.x*decay,drift.y-9.81*age,drift.z*decay,0.)).xy;
float radiusNow=radius*exp(-1.4*age);
 axis=normalize(vec2(dir.x,-dir.y)+vec2(.0001));
 stretch=1.+min(2.3,length(dir)*.24);
 gl_PointSize=clamp(radiusNow*890.*stretch/max(.1,-p.z),1.,22.);
opacity=min(1.,radiusNow*40.)*(1.-smoothstep(.65,.84,age));}`,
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
    until = -1;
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
        birth[i] = time.value;
        size[i] = 0.012 + Math.random() ** 3 * 0.082;
      }
      until = time.value + 0.84;
      for (const attribute of Object.values(geometry.attributes))
        attribute.needsUpdate = true;
      drops.visible = true;
    },
    step(dt: number, y: number, enabled: boolean) {
      if (!enabled || Math.abs(level.value - y) > 1) {
        until = -1;
        time.value += 1;
      }
      level.value = y;
      time.value += dt;
      drops.visible = enabled && time.value < until;
    },
  };
}
