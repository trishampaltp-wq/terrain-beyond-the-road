import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { road, waterY, surface } from "./terrain.ts";
import { clock, night, sunVector, tyrePositions } from "./lighting.ts";

export function river(scene: T.Scene) {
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
    textureWidth: 768,
    textureHeight: 432,
    clipBias: 0.002,
    multisample: 0,
  });
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(center, waterY, -1130);

  const m = plane.material as T.ShaderMaterial;
  m.transparent = true;
  m.depthWrite = false;
  m.side = T.DoubleSide;
  const rings = Array.from({ length: 16 }, () => new T.Vector3(0, 0, -100));
  const mirror = { value: 0 },
    waves = { value: 1 };
  Object.assign(m.uniforms, {
    clock,
    night,
    sunVector: { value: sunVector },
    mirror,
    waves,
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
 uniform float clock,night,mirror,waves;uniform vec3 sunVector,rings[16];uniform sampler2D tDiffuse;
 void main(){
 vec2 q=wp.xz;float t=clock;
 vec2 slope=vec2(.047*sin(dot(q,vec2(4.,8.))+t*2.)+.023*cos(q.x*21.+t),
 .038*cos(q.y*14.-t*1.7)+.026*sin(q.x*19.+q.y*23.-t*3.));
 for(int i=0;i<16;i++){
 float age=t-rings[i].z;if(age<0.||age>2.)continue;
 vec2 delta=q-rings[i].xy;float d=length(delta),edge=d-age*1.8;
 slope+=delta/max(.04,d)*(.14*exp(-12.*edge*edge-age)*sin(edge*19.));
 }
 vec3 n=normalize(vec3(slope.x*waves,1.,slope.y*waves));
 vec3 v=normalize(cameraPosition-wp);
 float fresnel=.025+.975*pow(1.-clamp(dot(v,n),0.,1.),5.);
 vec3 env=vec3(.34,.52,.65)*(1.-night*.91);
 if(mirror>0.)env=mix(env,texture2D(tDiffuse,clamp(uvMirror.xy/uvMirror.w+n.xz*.045,.002,.998)).rgb,mirror);
 vec3 bed=mix(vec3(.105,.16,.106),vec3(.013,.086,.076),smoothstep(.02,.42,depthM))*(1.-night*.89);
 float glint=pow(max(dot(reflect(-v,n),normalize(sunVector)),0.),340.);
 gl_FragColor=vec4(mix(bed,env,fresnel)+vec3(3.1,2.8,2.2)*glint*(1.-night),
 smoothstep(-.018,.078,depthM)*min(1.,.21+max(0.,depthM)*1.32+fresnel));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
  const render = plane.onBeforeRender.bind(plane);
  let lastReflection = -1;
  plane.onBeforeRender = (...args) => {
    if (args[2].userData.mirror) return;
    const eye = args[2].position;
    const distance = Math.hypot(
      Math.max(0, Math.abs(eye.x - center) - 60),
      eye.z + 1130,
      eye.y - waterY,
    );
    mirror.value = settings.reflect
      ? 1 - T.MathUtils.smoothstep(distance, 26, 55)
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
    update(speed: number) {
      waves.value = Number(settings.ripples);
      if (Math.abs(speed) < 0.22 || clock.value - last < 0.18) return;
      last = clock.value;
      for (const w of tyrePositions)
        if (
          Math.abs(w.z + 1130) < 10 &&
          surface(w.x, w.z) < waterY &&
          w.y - waterY < 1
        )
          rings[next++ % rings.length].set(w.x, w.z, last);
    },
  };
  return settings;
}
