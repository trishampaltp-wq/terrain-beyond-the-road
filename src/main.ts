import * as T from "three";
import { Drive, dt, height, road } from "./drive.ts";
import { land } from "./land.ts";
import { vehicle } from "./model.ts";
const $ = (id: string) => document.getElementById(id)!;
const renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.055, 1450);
scene.fog = new T.FogExp2(0xd3dce0, 0.00245);
const sun = new T.DirectionalLight(0xffe1b2, 2.65);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -25,
  right: 25,
  top: 25,
  bottom: -25,
  far: 130,
});
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.0002;
scene.add(sun, sun.target, new T.HemisphereLight(0xe4f1ff, 0xb5a38e, 1.88));
const d = new Drive(),
  sky = land(scene, d.obstacles),
  { g, wheels, red } = vehicle();
scene.add(g, ...wheels);
let low = false;
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(low ? 0.7 : Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
}
window.onresize = resize;
resize();
const keys = new Set<string>(),
  dialog = document.querySelector("dialog")!;
let view = 0,
  orbit = 0,
  lift = 0.31,
  acc = 0,
  last = performance.now(),
  finished = false;
function pause() {
  keys.clear();
  if (dialog.open) dialog.close();
  else dialog.showModal();
  last = performance.now();
}
dialog.oncancel = (e) => e.preventDefault();
$("pause").onclick = $("resume").onclick = pause;
$("restart").onclick = () => {
  d.reset(0);
  finished = false;
  pause();
};
$("quality").onclick = () => {
  low = !low;
  renderer.shadowMap.enabled = !low;
  resize();
  $("quality").textContent = "Detail: " + (low ? "Low" : "High");
};
window.onblur = () => {
  keys.clear();
  if (!dialog.open) pause();
};
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === "Escape") {
    e.preventDefault();
    pause();
    return;
  }
  if (dialog.open) return;
  if (e.code === "Space") e.preventDefault();
  keys.add(e.code);
  switch (e.code) {
    case "KeyI":
      $("telemetry").hidden = !$("telemetry").hidden;
      break;
    case "KeyR":
      d.reset(finished ? 0 : undefined);
      finished = false;
      break;
    case "KeyT":
      d.four = !d.four;
      break;
    case "KeyG":
      d.low = !d.low;
      break;
    case "KeyC":
      view = (view + 1) % 4;
      orbit = 0;
      lift = 0.31;
      break;
  }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onpointermove = (e) => {
  if (e.buttons === 1 && !dialog.open) {
    view = 0;
    orbit -= e.movementX * 0.007;
    lift = T.MathUtils.clamp(lift + e.movementY * 0.005, 0.08, 1.33);
  }
};
const axis = (a: string, b: string) =>
  Number(keys.has("Key" + a)) - Number(keys.has("Key" + b));
const up = new T.Vector3(0, 1, 0);
function frame(now: number) {
  requestAnimationFrame(frame);
  if (dialog.open) return;
  acc += Math.min(0.12, (now - last) / 1000);
  last = now;
  while (acc >= dt) {
    d.step(axis("W", "S"), axis("A", "D"), keys.has("Space"));
    acc -= dt;
  }
  g.position.copy(d.body.position);
  g.quaternion.copy(d.body.quaternion);
  wheels.forEach((w, i) => {
    d.car.updateWheelTransform(i);
    const t = d.car.wheelInfos[i].worldTransform;
    w.position.copy(t.position);
    w.quaternion.copy(t.quaternion);
  });
  red.emissive.setHex(d.braking ? 0xff1705 : 0x440000);
  const p = g.position;
  sun.position.copy(p).add(new T.Vector3(-34, 42, -18));
  sun.target.position.copy(p);
  const back = new T.Vector3(0, 0, 1).applyQuaternion(g.quaternion);
  back.y = 0;
  back.normalize();
  const target = p.clone().addScaledVector(up, 0.55);
  if (view === 1) {
    cam.position.copy(g.localToWorld(new T.Vector3(0, 1.24, -0.91)));
    target.copy(g.localToWorld(new T.Vector3(0, 0.75, -10)));
  } else {
    const angle = view === 2 ? Math.PI + 0.45 : orbit;
    back.applyAxisAngle(up, angle);
    cam.position
      .copy(target)
      .addScaledVector(back, view === 3 ? 6 : 7.05 * Math.cos(lift));
    cam.position.y += view === 3 ? 18 : 7.05 * Math.sin(lift);
    cam.position.y = Math.max(
      cam.position.y,
      height(cam.position.x, cam.position.z) + 0.6,
    );
    target.y += view === 3 ? 0 : 0.62;
  }
  cam.lookAt(target);
  sky.position.copy(cam.position);
  if (-p.z >= 680 && Math.abs(p.x - road(p.z)) < 5) finished = true;
  $("distance").textContent = finished
    ? "Pass reached"
    : Math.max(0, Math.floor(-p.z)) + " m";
  $("camera").textContent = finished
    ? "R · Restart"
    : ["Chase", "Bonnet", "Front", "Aerial"][view];
  $("speed").textContent = String(Math.round(Math.abs(d.speed) * 3.6)).padStart(
    3,
    "0",
  );
  $("mode").textContent =
    (d.four ? "4WD" : "2WD") +
    " " +
    (d.low ? "LOW" : "HIGH") +
    "   /   " +
    Math.round(d.rpm) +
    " RPM";
  $("gear").textContent = keys.has("Space")
    ? "P"
    : d.gear < 0
      ? "R"
      : "D" + d.gear;
  $("bar").style.setProperty("--rpm", d.rpm / 45 + "%");
  if (!$("telemetry").hidden) {
    d.car.tyres.forEach((t, i) => {
      const w = d.car.wheelInfos[i];
      const row = $("telemetry").children[2 + i] as HTMLElement;
      row.style.setProperty(
        "--travel",
        (100 * (w.suspensionRestLength - w.suspensionLength)) /
          w.maxSuspensionTravel +
          "%",
      );
      row.children[1].textContent = (t.load / 1000).toFixed(1) + " kN";
      row.children[2].textContent = t.load
        ? Math.round(100 * t.slip) + "%"
        : "Air";
    });
    const angles = d.car.wheelInfos
      .slice(0, 2)
      .map((w) => ((w.steering * 180) / Math.PI).toFixed(1) + "°");
    $("steering").textContent =
      "Steering   ·   L " + angles[0] + "   /   R " + angles[1];
  }
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
