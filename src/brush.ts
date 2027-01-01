import { rutShader, type rutMap } from "./rutMap.ts";
import * as T from "three";
import { surface } from "./terrain.ts";
import {
  chassisPose,
  tyrePositions,
  clock,
  sunVector,
  night,
} from "./lighting.ts";
import type { Drive } from "./drive.ts";

const hull = new T.Vector4(),
  forward = new T.Vector3();
export const transmission = { value: 1 };
export function foliageMaterial(
  mat: T.MeshStandardMaterial | T.MeshLambertMaterial,
  grass = false,
  forest = false,
  shrub = false,
  tracks?: ReturnType<typeof rutMap> | null,
) {
  const before = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + "-foliage" + grass + forest + shrub;
  mat.onBeforeCompile = (s, r) => {
    before.call(mat, s, r);
    Object.assign(s.uniforms, {
      truck: { value: chassisPose },
      hull: { value: hull },
      sunDir: { value: sunVector },
      leafLight: transmission,
      phaseTime: clock,
      leafNight: night,
    });
    s.vertexShader =
      "varying float dryTip; uniform vec4 truck,hull; uniform float phaseTime;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        `
 ${grass ? "transformed.y=mix(transformed.y,-.53,smoothstep(48.,79.,distance(cameraPosition,instanceMatrix[3].xyz)));" : ""}
 ${
   forest
     ? `
 // Break up the forest edge per tree, independent of instance batching.
 vec3 stem=instanceMatrix[3].xyz;
 float seed=fract(dot(floor(stem.xz*5.),vec2(.75131,.358273)));
 float farBlend=smoothstep(480.+seed*126.,715.,distance(cameraPosition,stem));
 transformed.y=mix(transformed.y,-.52,farBlend);
 transformed.xz*=1.-farBlend;
 transformed.x+=.038*sin(transformed.y*14.+seed*15.)*(.5+transformed.y)*(1.-farBlend);
 `
     : ""
 }
 ${shrub ? "transformed*=1.-smoothstep(52.,80.,distance(cameraPosition,instanceMatrix[3].xyz));" : ""}
 vec3 leaf=(instanceMatrix*vec4(transformed,1.)).xyz;
 dryTip=smoothstep(100.,345.,leaf.z)*smoothstep(-.38,.4,transformed.y);
 vec2 delta=leaf.xz-truck.xy;
 vec2 side=truck.zw;
 float offset=dot(delta,side);
 vec2 dist=abs(vec2(offset,dot(delta,vec2(-side.y,side.x))))-hull.xy;
 float bend=(1.-smoothstep(-.12,.56,max(dist.x,dist.y)))*(1.-smoothstep(.85,1.42,abs(leaf.y-hull.z)));
 vec2 limb=leaf.xz-instanceMatrix[3].xz;
 float flex=smoothstep(.04,.42,length(limb));
 vec3 push=vec3(side.x,.18,side.y)*sign(offset)*bend*flex*.79;
 ${grass ? "push.x+=.052*smoothstep(-.44,.37,transformed.y)*sin(phaseTime*1.76+leaf.x*.71+leaf.z*1.2);" : ""}
 push.x+=.039*sin(phaseTime*1.84+leaf.z*1.2+leaf.x)*flex;
 transformed+=transpose(mat3(instanceMatrix))*push/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
 #include <project_vertex>`,
      );
    if (grass && tracks) {
      s.uniforms.rutIndex = { value: tracks.index };
      s.uniforms.rutDepth = { value: tracks.relief };
      s.vertexShader =
        rutShader +
        s.vertexShader.replace(
          "vec3 leaf=",
          `
        float crush=smoothstep(.009,.084,trackDepth(instanceMatrix[3].xz));
        transformed.y=mix(transformed.y,-.51,crush);
        transformed.x+=.21*crush*(position.y+.5);
        vec3 leaf=`,
        );
    }
    s.fragmentShader =
      "varying float dryTip; uniform vec3 sunDir;uniform float leafLight,leafNight;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 float wrap=pow(max(0.,dot(normalize(-vViewPosition),normalize(mat3(viewMatrix)*sunDir))),4.);
 vec3 lightAxis=normalize(mat3(viewMatrix)*sunDir);
 float through=max(0.,-dot(normal,lightAxis));
 vec3 scatter=mix(vec3(.91,1.,.53)*wrap*.56,vec3(1.,.71,.32)*(.19+.81*wrap)*through,dryTip);
 outgoingLight+=diffuseColor.rgb*scatter*(1.-leafNight)*leafLight;
 #include <opaque_fragment>`,
      );
  };
}

type Item = { m: T.InstancedMesh; i: number; stone: boolean };
type Motion = Item & {
  pose: T.Object3D;
  start: T.Vector3;
  velocity: T.Vector3;
  age: number;
};
const cell = (x: number, z: number) =>
  Math.floor(x / 6) * 10000 + Math.floor(z / 6);
export class Brush {
  bins = new Map<number, Item[]>();
  moving = new Set<Motion>();
  busy = new Set<Item>();
  enabled = true;
  register(m: T.InstancedMesh, stone: boolean) {
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) {
      const key = cell(a[16 * i + 12], a[16 * i + 14]);
      let list = this.bins.get(key);
      if (!list) this.bins.set(key, (list = []));
      list.push({ m, i, stone });
    }
  }
  step(d: Drive, dt: number) {
    const p = d.body.position,
      s = d.car.spec;
    hull.set(this.enabled ? s.bodyWidth : -100, s.length, p.y + 0.15, 0);
    if (!this.enabled || !dt) return;
    const speed = Math.abs(d.speed);
    forward
      .set(chassisPose.w, 0, -chassisPose.z)
      .multiplyScalar(Math.sign(d.speed));
    if (speed > 0.15)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const objects = this.bins.get(cell(p.x + 6 * j, p.z + 6 * k));
          if (!objects) continue;
          for (const item of objects) {
            const { m, i, stone } = item,
              a = m.instanceMatrix.array,
              h = i * 16;
            const x = a[h + 12],
              y = a[h + 13],
              z = a[h + 14];
            if (
              Math.abs(p.x - x) > 4 ||
              Math.abs(p.z - z) > 4 ||
              Math.abs(p.y - y) > 2.2 ||
              this.busy.has(item)
            )
              continue;
            const hit = tyrePositions.find(
              (t) =>
                Math.abs(y - t.y) < s.radius + 0.35 &&
                Math.hypot(t.x - x, t.z - z) <
                  (stone ? 0.34 : 0.5) + 0.24 * s.radius,
            );
            if (!hit) continue;
            const pose = new T.Object3D();
            m.getMatrixAt(i, pose.matrix);
            pose.matrix.decompose(pose.position, pose.quaternion, pose.scale);
            const velocity = new T.Vector3(x - hit.x, 0, z - hit.z)
              .normalize()
              .addScaledVector(forward, 0.72)
              .normalize()
              .multiplyScalar(Math.min(4, 0.65 + speed * 0.48));
            this.moving.add({
              ...item,
              pose,
              start: pose.position.clone(),
              velocity,
              age: 0,
            });
            this.busy.add(item);
          }
        }
    const axis = new T.Vector3();
    for (const o of this.moving) {
      const { pose, m, i, start, velocity: v } = o,
        a = pose.position;
      o.age += dt;
      let done = false;
      if (o.stone) {
        const r = Math.max(0.02, pose.scale.x);
        const gx = (surface(a.x + 0.12, a.z) - surface(a.x - 0.12, a.z)) / 0.24;
        const gz = (surface(a.x, a.z + 0.12) - surface(a.x, a.z - 0.12)) / 0.24;
        v.x -= gx * 6.8 * dt;
        v.z -= gz * 6.8 * dt;
        v.setLength(
          Math.max(0, Math.min(5, v.length() - (1.27 + v.length() * 0.9) * dt)),
        );
        a.addScaledVector(v, dt);
        pose.rotateOnWorldAxis(
          axis.set(v.z, 0, -v.x).normalize(),
          (v.length() * dt) / r,
        );
        a.y = surface(a.x, a.z) + r * 0.45;
        done = v.length() < 0.018 || o.age > 4;
      } else {
        if (
          tyrePositions.some(
            (w) =>
              Math.abs(w.y - start.y) < s.radius + 0.4 &&
              Math.hypot(w.x - start.x, w.z - start.z) < 0.47,
          )
        )
          o.age = Math.min(o.age, 1);
        const amount =
          Math.min(1, o.age * 14) * Math.exp(-Math.max(0, o.age - 1.4) * 0.62);

        if (o.pose.userData.height === undefined)
          o.pose.userData.height = pose.scale.y;
        pose.scale.y = pose.userData.height * (1 - 0.88 * amount);
        a.copy(start).addScaledVector(v, 0.055 * amount);
        a.y -= pose.userData.height * 0.41 * amount;
        done = o.age > 10;
        if (done) {
          a.copy(start);
          pose.scale.y = pose.userData.height;
        }
      }
      pose.updateMatrix();
      m.setMatrixAt(i, pose.matrix);
      if (o.stone && m.boundingSphere) m.boundingSphere.expandByPoint(a);
      m.instanceMatrix.needsUpdate = true;
      if (done) {
        this.moving.delete(o);
        const list = this.bins.get(cell(start.x, start.z))!;
        const item = list.find((e) => e.m === m && e.i === i)!;
        this.busy.delete(item);
        if (cell(start.x, start.z) !== cell(a.x, a.z)) {
          list.splice(list.indexOf(item), 1);
          const key = cell(a.x, a.z),
            next = this.bins.get(key) ?? [];
          next.push(item);
          this.bins.set(key, next);
        }
      }
    }
  }
}
