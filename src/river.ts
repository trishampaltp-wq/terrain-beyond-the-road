import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { road, waterY, surface } from "./terrain.ts";
import { clock, night, sunVector, tyrePositions } from "./lighting.ts";

import { iceBands, icy } from "./surfaces.ts";
// Use one reflection target for widely separated crossings and frozen roads.
export function reflectionSites() {
  return [
    [2082, 16, 3.125],
    [480, 8, 4.93],
    ...iceBands.map(([a, b]) => [-(a + b) / 2, b - a + 3, 0]),
  ].map(([z, length, level]) => {
    const frozen = !level,
      x = road(z),
      y = level || surface(x, z);
    const slope = frozen
      ? (surface(road(z + length / 2), z + length / 2) -
          surface(road(z - length / 2), z - length / 2)) /
        length
      : 0;
    const angle = -Math.PI / 2 + Math.atan(slope);
    const geometry = new T.PlaneGeometry(16, length, 64, Math.ceil(length * 4));
    const pos = geometry.attributes.position,
      depth = new Float32Array(pos.count);
    const point = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const dz = -pos.getY(i),
        wz = z + dz,
        dx = pos.getX(i),
        wx = road(wz) + dx,
        h = surface(wx, wz);
      const edge =
        T.MathUtils.smoothstep(1 - (Math.abs(dz) * 2) / length, 0, 0.24) *
        T.MathUtils.smoothstep(8 - Math.abs(dx), 0, 3);
      depth[i] = frozen ? (icy(wx, wz) ? 0.18 : 0) : Math.max(0, y - h) * edge;
      point
        .set(wx - x, frozen ? h + 0.018 - y : 0, dz)
        .applyAxisAngle(axis, -angle);
      pos.setXYZ(i, point.x, point.y, point.z);
    }
    geometry.setAttribute("waterDepth", new T.BufferAttribute(depth, 1));
    return { geometry, x, y, z, angle, kind: frozen ? 2 : 1 };
  });
}
const axis = new T.Vector3(1, 0, 0);
export function river(scene: T.Scene, caustics = { value: 1 }) {
  const center = road(-1130),
    geo = new T.PlaneGeometry(121, 16, 242, 40);
  const p = geo.attributes.position,
    depth = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) + 3 * Math.sin(x * 0.048);
    p.setY(i, y);
    depth[i] = waterY - surface(center + x, -1130 - y);
  }
  geo.setAttribute("waterDepth", new T.BufferAttribute(depth, 1));
  const plane = new Reflector(geo, {
    textureWidth: 1024,
    textureHeight: 576,
    clipBias: 0.002,
    multisample: 0,
  });
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(center, waterY, -1130);

  const sites = [
    ...reflectionSites(),
    {
      geometry: geo,
      x: center,
      y: waterY,
      z: -1130,
      angle: -Math.PI / 2,
      kind: 0,
    },
  ];
  let site = sites[sites.length - 1];
  const kind = { value: 0 };
  const m = plane.material as T.ShaderMaterial;
  m.transparent = true;
  m.depthWrite = false;
  m.side = T.DoubleSide;
  const rings = Array.from({ length: 16 }, () => new T.Vector3(0, 0, -100));
  const mirror = { value: 0 },
    waves = { value: 1 };
  Object.assign(m.uniforms, {
    clock,
    kind,
    caustics,
    night,
    sunVector: { value: sunVector },
    mirror,
    waves,
    contacts: { value: tyrePositions },
    rings: { value: rings },
  });
  m.vertexShader = `
 uniform mat4 textureMatrix;
 attribute float waterDepth;
 varying float depthM;varying vec3 wp;varying vec4 uvMirror;
 void main(){
 depthM=waterDepth;wp=(modelMatrix*vec4(position,1.)).xyz;
 uvMirror=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
  m.fragmentShader = `
 varying float depthM;varying vec3 wp;varying vec4 uvMirror;
 uniform float kind,caustics,clock,night,mirror,waves;uniform vec3 contacts[4],sunVector,rings[16];uniform sampler2D tDiffuse;
 void main(){
 vec2 q=wp.xz;float t=clock;
 vec2 slope=vec2(.047*sin(dot(q,vec2(4.,8.))+t*2.)+.023*cos(q.x*21.+t),
 .038*cos(q.y*14.-t*1.7)+.026*sin(q.x*19.+q.y*23.-t*3.));
 for(int i=0;i<16;i++){
 float age=t-rings[i].z;if(age<0.||age>2.)continue;
 vec2 delta=q-rings[i].xy;float d=length(delta),edge=d-age*1.8;
 slope+=delta/max(.04,d)*(.14*exp(-12.*edge*edge-age)*sin(edge*19.));
 }
 if(kind>1.5)slope=.006*vec2(sin(q.x*37.),cos(q.y*29.));else if(kind>.5)slope*=.52;
 vec3 n=normalize(vec3(slope.x*waves,1.,slope.y*waves));
 vec3 v=normalize(cameraPosition-wp);
 float fresnel=.025+.975*pow(1.-clamp(dot(v,n),0.,1.),5.);
 vec3 env=vec3(.34,.52,.65)*(1.-night*.91);
 if(mirror>0.)env=mix(env,texture2D(tDiffuse,clamp(uvMirror.xy/uvMirror.w+n.xz*.028,.002,.998)).rgb,mirror);
 vec3 bed=mix(vec3(.105,.16,.106),vec3(.013,.086,.076),smoothstep(.02,.42,depthM))*(1.-night*.89);
 float glint=pow(max(dot(reflect(-v,n),normalize(sunVector)),0.),340.);
 float sheen=mirror*smoothstep(.0,.13,depthM)*(1.-smoothstep(.1,.93,dot(v,n)));
 float weight=mix(fresnel,1.,.46*sheen);
 if(kind>.5){
 float ice=step(1.5,kind);
 float network=sin(9.*q.x+sin(q.y*4.+t))+cos(7.*q.y+sin(q.x*5.-t));
 bed=mix(vec3(.23,.13,.065)*(1.+caustics*.55*pow(max(0.,1.-abs(network)),6.)),vec3(.40,.53,.62),ice)*(1.-night*.94);
 weight=max(weight,.16+.32*mirror);
 }
 float iceFilm=.32*mirror;
 if(kind>1.5)for(int i=0;i<4;i++)iceFilm*=smoothstep(.15,1.1,distance(q,contacts[i].xz));
 gl_FragColor=vec4(mix(bed,env,weight)+vec3(3.1,2.8,2.2)*glint*(1.-night),
 smoothstep(.001,kind>.5?.058:.078,depthM)*(kind>1.5?iceFilm:min(1.,.21+max(0.,depthM)*1.32+weight)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
  const render = plane.onBeforeRender.bind(plane);
  let lastReflection = -1;
  plane.onBeforeRender = (...args) => {
    if (args[2].userData.mirror) return;
    const eye = args[2].position;
    const distance = Math.hypot(
      Math.max(0, Math.abs(eye.x - site.x) - (site.kind ? 8 : 60)),
      eye.z - site.z,
      eye.y - site.y,
    );
    mirror.value = settings.reflect
      ? 1 - T.MathUtils.smoothstep(distance, 48, 95)
      : 0;
    if (
      mirror.value &&
      (distance < 16 || clock.value - lastReflection >= 1 / 30)
    ) {
      render(...args);
      lastReflection = clock.value;
    }
  };
  scene.add(plane);
  let next = 0,
    last = -1;
  const settings = {
    reflect: true,
    ripples: true,
    update(speed: number, z = -1130) {
      const nearest = sites.reduce((a, b) =>
        Math.abs(a.z - z) < Math.abs(b.z - z) ? a : b,
      );
      if (nearest !== site) {
        site = nearest;
        kind.value = site.kind;
        plane.geometry = site.geometry;
        plane.position.set(site.x, site.y, site.z);
        plane.rotation.x = site.angle;
        lastReflection = -1;
      }
      plane.visible = Math.abs(site.z - z) < 160;
      if (site.kind === 2) return;
      waves.value = Number(settings.ripples);
      if (Math.abs(speed) < 0.22 || clock.value - last < 0.18) return;
      last = clock.value;
      for (const w of tyrePositions)
        if (
          Math.abs(w.z - site.z) < 10 &&
          surface(w.x, w.z) < site.y &&
          w.y - site.y < 1
        )
          rings[next++ % rings.length].set(w.x, w.z, last);
    },
  };
  return settings;
}
