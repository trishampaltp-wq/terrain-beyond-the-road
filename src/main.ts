import galaxyURL from "../assets/eso0932a.jpg?url";
import { vehicleProbe } from "./probe.ts";
import { frameMeter } from "./timing.ts";
import notices from "../THIRD_PARTY_NOTICES.md?raw";
import credits from "../assets/README.md?raw";
import { expedition } from "./expedition.ts";
import { shadowRig } from "./shadows.ts";
import { pipeline } from "./effects.ts";
import { river } from "./river.ts";
import { transmission } from "./brush.ts";
import { passAssets } from "./pass.ts";
import { roster, type GarageId } from "./fleet.ts";
import { Cycle, daylight, chassisPose, tyrePositions } from "./lighting.ts";
import { weather } from "./weather.ts";
import { navigation } from "./navigation.ts";
import { finish } from "./terrain.ts";
import WorkerTerrain from "./terrain.worker.ts?worker&inline";
import { Views, names } from "./views.ts";
import { cabin } from "./cabin.ts";
import { Engine } from "./audio.ts";
import * as T from "three";
import { Drive, dt, road } from "./drive.ts";
import { land } from "./land.ts";
import { vehicle } from "./model.ts";
const $ = (id: string) => document.getElementById(id)!;
$("licenses").textContent = notices + "\n" + credits;
function loading(n: number, label: string) {
  ($("loading") as HTMLProgressElement).value = n;
  $("phase").textContent = label;
}
window.addEventListener("error", () => {
  $("runtime").textContent = "Rendering error. Reload to try again.";
});
window.addEventListener("unhandledrejection", () => {
  $("runtime").textContent =
    "Game initialization or background task failed. Please reload.";
});
const surface = document.createElement("canvas");
const context = surface.getContext("webgl2", { antialias: true, alpha: false });
if (!context) {
  loading(
    1,
    "WebGL 2 is unavailable. Enable hardware acceleration or try another browser.",
  );
  throw new Error("WebGL2 unavailable");
}
const meter = frameMeter(context);
const renderer = new T.WebGLRenderer({
  canvas: surface,
  context,
  antialias: true,
});
loading(2, "Loading vehicle and landscape assets");
document.body.append(renderer.domElement);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.055, 1650);
scene.fog = new T.FogExp2(0xd3dce0, 0.00285);
const sun = new T.DirectionalLight(0xffe1b2, 2.65);
sun.castShadow = true;
sun.shadow.mapSize.set(1280, 1280);
Object.assign(sun.shadow.camera, {
  left: -52,
  right: 52,
  top: 52,
  bottom: -52,
  far: 265,
});
sun.shadow.normalBias = 0.016;
sun.shadow.bias = -0.00008;
const illuminate = daylight(scene, sun);
const cycle = new Cycle();
function changeBeam() {
  cycle.mode = (cycle.mode + 1) % 4;
}
$("beam").onclick = () => {
  changeBeam();
  $("beam").blur();
};
const fx = pipeline(renderer, scene, cam);
const [pass, garage] = await Promise.all([passAssets(scene), vehicle()]);
loading(3, "Growing the forest");
await new Promise<void>((resolve) => setTimeout(resolve, 16));
const d = new Drive(),
  {
    sky,
    range: mountainLight,
    update,
    brush,
    caustics,
    materials,
    layers,
  } = land(scene, d.obstacles, d.car.soil, new WorkerTerrain(), pass.maps),
  {
    repaint,
    panorama,
    g,
    wheels,
    classic,
    lights,
    selectBody,
    alignAxles,
    coat,
  } = garage;
sky.material.uniforms.horizon.value = panorama;
const galaxy = await new T.TextureLoader().loadAsync(galaxyURL);
galaxy.colorSpace = T.SRGBColorSpace;
galaxy.wrapS = T.RepeatWrapping;
sky.material.uniforms.galaxy.value = galaxy;
loading(4, "Building trails and instruments");
const soil = d.car.soil,
  storageKey = "terrain.ruts.v1";
let saved = 0;
try {
  soil.restore(localStorage.getItem(storageKey) ?? "[]");
  saved = soil.revision;
} catch {
  $("rutStatus").textContent = "Session only";
}
function saveRuts() {
  if (saved === soil.revision) return;
  try {
    localStorage.setItem(storageKey, soil.encode());
    saved = soil.revision;
    $("rutStatus").textContent = "Saved locally";
  } catch {
    $("rutStatus").textContent = "Session only";
  }
}
setInterval(saveRuts, 5000);
window.addEventListener("pagehide", saveRuts);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveRuts();
});
$("clearRuts").onclick = () => {
  soil.restore("[]");
  saveRuts();
};
const views = new Views(),
  cockpit = cabin(renderer, panorama),
  engine = new Engine();
scene.add(g, ...wheels, cockpit.root);
const capture = vehicleProbe(renderer, scene, [g, ...wheels, cockpit.root]);
const effects = weather(scene, sun, d);
d.reset(2100, 0);

const drive = $("drive") as HTMLSelectElement,
  range = $("range") as HTMLSelectElement,
  locks = $("locks") as HTMLSelectElement;
function syncControls() {
  drive.value = d.driveMode;
  range.selectedIndex = d.crawling ? 2 : Number(d.low);
  range.options[1].textContent = "Low · " + d.car.spec.crawl + "×";
  range.options[2].disabled = !d.crawling && d.body.velocity.length() > 8/3.6;
  drive.disabled = locks.disabled = d.crawling;
  locks.selectedIndex = d.locks;
  locks.options[2].disabled = !d.four;
}
drive.onchange = () => {
  d.setDrive(drive.value);
  syncControls();
};
range.onchange = () => {
  d.setCrawl(range.selectedIndex === 2);
  if (range.selectedIndex !== 2) d.low = range.selectedIndex === 1;
  syncControls();
};
locks.onchange = () => {
  d.locks = locks.selectedIndex;
};
const bodyChoice = $("bodyChoice") as HTMLSelectElement;
let hold = true,
  finished = false;
function pickBody() {
  const id = bodyChoice.value as GarageId;
  if (id !== d.vehicle) {
    d.configure(id);
    hold = true;
    finished = false;
  }
  selectBody(id);
  cockpit.paint.color.setHex(
    {
      briar: 0x485331,
      atlas: 0xefd7a7,
      classic: 0x365b51,
      pickup: 0xe6c399,
      tempest: 0xf1e6d2,
    }[id],
  );
  cockpit.select(id);
}
bodyChoice.onchange = pickBody;
pickBody();

const select = $("views") as HTMLSelectElement;
names.forEach((name, i) => select.add(new Option(name, String(i))));
select.onchange = () => views.set(Number(select.value));
$("sensitivity").oninput = (e) => {
  d.sensitivity = Number((e.target as HTMLInputElement).value);
};
$("volume").oninput = (e) => {
  engine.volume = Number((e.target as HTMLInputElement).value);
};
function sound() {
  engine.start().catch(() => {
    $("sound").textContent = "Audio unavailable";
  });
}
window.addEventListener("pointerdown", sound);
$("sound").onclick = () => {
  engine.muted = !engine.muted;
  $("sound").textContent = engine.muted ? "Sound off" : "Sound on";
};

const levels = ["Low", "Medium", "High", "X-High", "Ultra"];
let shadowDrop = 0;
let quality = 2,
  scale = 1,
  stableSeconds = 0;
const water = river(scene, caustics, renderer);
const rig = shadowRig(scene, cam, sun);
const controls = [
  ["shadows", "Soft shadows"],
  ["csm", "Cascaded shadows"],
  ["ao", "Ambient occlusion"],
  ["mist", "Volumetric light"],
  ["bloom", "HDR bloom"],
  ["leaves", "Subsurface scattering"],
  ["mirror", "Planar reflections"],
  ["ripples", "Waves and wakes"],
  ["touch", "Vegetation and gravel"],
  ["adaptive", "Dynamic resolution"],
  ["caustics", "River caustics"],
  ["materials", "Surface detail"],
  ["motion", "Motion blur"],
  ["temporal", "Temporal AA"],
  ["rain", "Rain below snowline"],
  ["focus", "Photo depth of field"],
  ["noise", "Procedural noise"],
  ["normals", "Normal maps"],
  ["rough", "Roughness maps"],
  ["hdri", "HDRI sky"],
  ["particles", "Particles"],
  ["grade", "Color grade"],
] as const;
const panel = $("features");
const primaryEffects: string[] = [
  "noise",
  "mirror",
  "normals",
  "particles",
  "rough",
  "leaves",
  "ao",
  "mist",
  "hdri",
  "motion",
  "shadows",
  "grade",
];
for (const [id, label] of controls) {
  const row = document.createElement("label"),
    box = document.createElement("input");
  box.type = "checkbox";
  box.id = "fx-" + id;
  row.append(box, label);
  (primaryEffects.includes(id) ? panel : $("extraEffects")).append(row);
  box.disabled = (id === "bloom" || id === "mirror") && !fx.hdr;
  box.onchange = () => {
    custom();
    applyGraphics(id === "shadows" || id === "csm");
  };
}
// Match keyboard traversal to the two-column reading order.
for (const id of primaryEffects) panel.append($("fx-" + id).parentElement!);
const option = (id: string) => $("fx-" + id) as HTMLInputElement;
const on = (id: string) => option(id).checked;
const profile = $("profile") as HTMLSelectElement;
function custom() {
  profile.value = "Custom";
  $("quality").textContent = "Detail: Custom";
}
function choice(name: string, values: number[], initial: number) {
  const label = document.createElement("label"),
    select = document.createElement("select");
  label.append(name, select);
  $("tuning").append(label);
  for (const v of values) select.add(new Option(String(v)));
  select.value = String(initial);
  select.onchange = () => {
    custom();
    applyGraphics(true);
  };
  return select;
}
const resolution = choice("Resolution %", [74, 93.5, 100, 106.7, 117], 100);
const foliage = choice("Grass %", [35, 55, 75, 100], 100);
const distance = choice("Scenery range %", [60, 80, 100, 115, 130], 100);
const shadows = choice("Shadow size", [1280, 1792, 2304, 3072, 3840], 2304);
const filtering = choice("Texture filtering", [1, 2, 4, 8, 16], 4);
const fogLevel = choice("Haze %", [50, 75, 100, 125, 150], 100);
const refraction = choice("Water refresh Hz", [10, 15, 30, 45, 60], 30);
const probeSize = choice(
  "Paint reflections",
  [0, 192, 256, 320, 384, 512],
  320,
);
probeSize.disabled = !fx.hdr;
const aa = choice("HDR MSAA", [0, 2, 4], 2);
aa.disabled = !fx.hdr;
profile.onchange = () => {
  if (profile.value === "Auto") {
    quality = 2;
    preset();
    profile.value = "Auto";
    option("adaptive").checked = true;
    $("quality").textContent = "Detail: Auto";
  } else if (profile.selectedIndex < 5) {
    quality = profile.selectedIndex;
    preset();
  } else custom();
};
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.5) * scale * (Number(resolution.value) / 100),
  );
  renderer.setSize(innerWidth, innerHeight);
}
function applyGraphics(changeShadows: boolean) {
  fx.antialias(Number(aa.value));
  water.refreshRate = Number(refraction.value) / (shadowDrop ? 2 : 1);
  for (const map of pass.maps) {
    const an = Math.min(
      Number(filtering.value),
      renderer.capabilities.getMaxAnisotropy(),
    );
    if (map.anisotropy !== an) {
      map.anisotropy = an;
      map.needsUpdate = true;
    }
  }
  fx.settings.temporal = on("temporal") && fx.hdr;
  option("temporal").disabled = !fx.hdr;
  layers.set(+on("noise"), +on("normals"), +on("rough"), +on("ao"));
  sky.material.uniforms.useHDR.value = on("hdri");
  water.particles = on("particles");
  fx.settings.grade = on("grade");
  fx.settings.motion = on("motion");
  fx.settings.ao = on("ao");
  fx.settings.mist = on("mist");
  fx.settings.bloom = on("bloom");
  brush.enabled = on("touch");
  transmission.value = Number(on("leaves"));
  caustics.value = Number(on("caustics"));
  materials.value = Number(on("materials"));
  water.reflect = on("mirror") && fx.hdr;
  water.ripples = on("ripples");
  if (!on("adaptive") && shadowDrop) {
    shadowDrop = 0;
    changeShadows = true;
  }
  if (changeShadows) {
    renderer.shadowMap.enabled = on("shadows");
    option("csm").disabled = !on("shadows");
    rig.configure(
      [1280, 1792, 2304, 3072, 3840][
        Math.max(0, shadows.selectedIndex - shadowDrop)
      ],
      on("shadows") && on("csm"),
    );
    renderer.shadowMap.needsUpdate = true;
  }
  if (!on("adaptive")) scale = 1;
  resize();
}
function preset() {
  profile.selectedIndex = quality;
  shadows.selectedIndex = quality;
  resolution.selectedIndex = quality;
  probeSize.selectedIndex = quality === 0 ? 0 : quality + 1;
  distance.selectedIndex = quality;
  filtering.selectedIndex = quality;
  refraction.selectedIndex = quality;
  fogLevel.value = "100";
  aa.value = quality < 2 ? "0" : quality === 4 ? "4" : "2";
  foliage.selectedIndex = [0, 1, 3, 3, 3][quality];

  const enabled = [
    quality > 0,
    quality >= 2,
    quality >= 2,
    quality > 0,
    quality >= 2,
    quality > 0,
    quality >= 2,
    true,
    true,
    quality < 2,
    quality > 0,
    true,
    quality >= 2,
    quality >= 2 && fx.hdr,
    false,
    false,
    true,
    quality > 0,
    quality > 0,
    quality > 0,
    quality > 0,
    quality > 0,
  ];
  controls.forEach(
    ([id], i) =>
      (option(id).checked =
        enabled[i] && (!["mirror", "bloom"].includes(id) || fx.hdr)),
  );
  shadowDrop = 0;
  scale = 1;
  stableSeconds = 0;
  $("quality").textContent = "Detail: " + levels[quality];
  applyGraphics(true);
}
$("exposure").oninput = () =>
  (renderer.toneMappingExposure = Number(
    ($("exposure") as HTMLInputElement).value,
  ));
window.onresize = resize;
preset();
const keys = new Set<string>(),
  dialog = document.querySelector("dialog")!;
let acc = 0,
  last = performance.now();
function pause() {
  keys.clear();
  if (dialog.open) dialog.close();
  else {
    if (document.pointerLockElement) document.exitPointerLock();
    engine.quiet();
    select.value = String(views.mode);
    syncControls();
    dialog.showModal();
  }
  last = performance.now();
  samples = 0;
  windowStart = last;
  shadowTime = -Infinity;
}

if (location.hash !== "#desert") {
  bodyChoice.value = "classic";
  pickBody();
  d.reset(-1020, 0);
}
syncControls();
const career = await expedition(
  d,
  scene,
  (id) => {
    bodyChoice.value = id;
    pickBody();
  },
  (z, path) => {
    d.reset(z, path);
    hold = true;
    views.set(0);
    finished = false;
    if (dialog.open) pause();
  },
  (color) => {
    repaint(color);
    if (color) cockpit.paint.color.set(color);
  },
);
if (location.hash === "#summit") {
  career.cancel();
  d.reset(-3494, 0);
  hold = true;
}
const survey = new T.OrthographicCamera(-1, 1, 1, -1, 5, 4400);
let overlook = location.hash === "#loops";
let vista = location.hash === "#upper" ? 2 : location.hash === "#lower" ? 1 : 0;
if (vista) {
  career.cancel();
  d.reset(vista === 2 ? -563 : -306, 4);
  hold = true;
}
if (overlook) {
  career.cancel();
  d.reset(-620, 4);
  hold = true;
}
if (location.hash === "#silk") {
  career.cancel();
  d.reset(-224, 4);
  hold = true;
}
if (location.hash === "#desert") {
  career.cancel();
  d.reset(2100, 0);
}
bodyChoice.onchange = () => {
  pickBody();
  career.sync();
  career.persist();
};
const navigate = navigation(d, (s, id) => {
  overlook = false;
  vista = 0;
  career.cancel();
  if (s === 354 || s === 1020) {
    bodyChoice.value = s === 354 ? "pickup" : "classic";
    pickBody();
  }
  d.reset(-s, id);
  hold = true;
  views.set(0);
  finished = false;
  pause();
});
dialog.oncancel = (e) => e.preventDefault();
$("pause").onclick = $("resume").onclick = pause;
$("restart").onclick = () => {
  career.cancel();
  d.fuel = 0.86;
  d.reset(2100, 0);
  hold = true;
  views.set(0);
  finished = false;
  pause();
};
$("quality").onclick = () => {
  quality = (quality + 1) % levels.length;
  preset();
};
window.onblur = () => {
  keys.clear();
  if (!home && !dialog.open) pause();
};
const mapping = new Map<string, string>();
for (const [label, code, alt] of [
  ["Throttle", "KeyW", "ArrowUp"],
  ["Brake", "KeyS", "ArrowDown"],
  ["Left", "KeyA", "ArrowLeft"],
  ["Right", "KeyD", "ArrowRight"],
  ["Handbrake", "Space", "ShiftLeft"],
]) {
  const row = document.createElement("label"),
    input = document.createElement("select");
  row.append(label, input);
  $("bindings").append(row);
  for (const key of [code, alt])
    input.add(new Option(key.replace("Key", ""), key));
  try {
    if (localStorage.getItem("terrain.key." + code) === alt) input.value = alt;
  } catch {}
  const remap = () => {
    mapping.set(input.value, code);
    mapping.set(input.value === alt ? code : alt, "");
    keys.clear();
  };
  remap();
  input.onchange = () => {
    remap();
    try {
      localStorage.setItem("terrain.key." + code, input.value);
    } catch {}
  };
}
let home = false;
function landing(state: boolean) {
  home = state;
  document.body.classList.toggle("home", state);
  $("landing").hidden = !state;
  keys.clear();
  engine.quiet();
  last = performance.now();
  windowStart = last;
  samples = 0;
}
$("continue").onclick = () => landing(false);
$("home").onclick = () => {
  pause();
  landing(true);
};
for (const [id, action] of [
  ["free", "roam"],
  ["newGame", "newCareer"],
  ["garageMenu", "jobs"],
  ["optionsMenu", "graphics"],
]) {
  $(id).onclick = () => {
    landing(false);
    if (action === "jobs" || action === "graphics") {
      pause();
      const item = $(action) as HTMLDetailsElement;
      item.open = true;
      item.scrollIntoView({ block: "start" });
    } else $(action).click();
  };
}
surface.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  career.persist();
  engine.quiet();
  $("boot").hidden = false;
  loading(1, "Graphics interrupted. Waiting for recovery…");
});
surface.addEventListener("webglcontextrestored", () => location.reload());
let crawlWarning = 0;
let turnSignal = 0;
window.onkeydown = (e) => {
  if (home || e.repeat) return;
  sound();
  if (e.code === "Escape") {
    e.preventDefault();
    pause();
    return;
  }
  if (dialog.open) return;
  if (e.code === "Space") e.preventDefault();
  if (e.code === "KeyP") {
    overlook = false;
    vista = (vista + 1) % 3;
    return;
  }
  if (e.code === "KeyO") {
    vista = 0;
    overlook = !overlook;
    return;
  }
  if (["KeyW", "KeyS", "KeyC", "Digit1", "Digit2"].includes(e.code)) {
    overlook = false;
    vista = 0;
  }
  keys.add(mapping.get(e.code) ?? e.code);
  switch (e.code) {
    case "BracketLeft":
    case "BracketRight":
    case "KeyX": {
      const value = e.code === "KeyX" ? 3 : e.code === "BracketLeft" ? 1 : 2;
      turnSignal = turnSignal === value ? 0 : value;
      break;
    }
    case "KeyL":
      cycle.skip();
      break;
    case "KeyH":
      changeBeam();
      break;
    case "Digit6":
    case "Digit7":
    case "Digit8":
    case "Digit9":
      bodyChoice.value = roster[Number(e.code.slice(-1)) - 5];
      pickBody();
      views.set(0);
      break;
    case "KeyI":
      $("telemetry").hidden = !$("telemetry").hidden;
      break;
    case "KeyN":
      career.attach();
      break;
    case "Digit5":
    case "Digit3":
    case "Digit4":
      career.cancel();
      if (e.code === "Digit5") {
        d.setCrawl(false);
        d.setDrive("4WD");
        d.low = true;
        d.locks = 1;
        d.reset(-1320, 3);
      } else d.reset(e.code === "Digit3" ? 2100 : -2725, 0);
      hold = true;
      views.set(0);
      finished = false;
      break;
    case "KeyR":
      if (finished || !d.fuel) d.fuel = 0.86;
      d.reset();
      hold = true;
      finished = false;
      break;
    case "KeyK":
      crawlWarning = d.setCrawl(!d.crawling) ? 0 : performance.now()+2200;
      syncControls();
      break;
    case "KeyT":
      d.setCrawl(false);
      d.setDrive(
        d.driveMode === "4WD" ? "AWD" : d.driveMode === "AWD" ? "RWD" : "4WD",
      );
      break;
    case "KeyF":
      d.setCrawl(false);
      d.locks = (d.locks + 1) % (d.four ? 3 : 2);
      break;
    case "KeyG":
      d.setCrawl(false);
      d.low = !d.low;
      break;
    case "KeyC":
      views.set(views.mode + (e.shiftKey ? -1 : 1));
      break;
    case "Digit1":
      views.set(0);
      break;
    case "KeyJ": {
      const show = !views.showcase;
      views.set(1);
      views.showcase = show;
      break;
    }
    case "Digit2":
      views.set(1);
      break;
    case "KeyV":
      views.set(views.mode === 14 ? 0 : 14);
      break;
    case "KeyB":
      $("trailmap").hidden = !$("trailmap").hidden;
      break;
    case "KeyM":
      $("sound").click();
      break;
  }
};
window.onkeyup = (e) => keys.delete(mapping.get(e.code) ?? e.code);
const canvas = renderer.domElement;
let dragging = false,
  travelled = 0;
canvas.onpointerdown = (event) => {
  if (event.button !== 0 || dialog.open || document.pointerLockElement) return;
  dragging = true;
  travelled = 0;
};
window.addEventListener("pointerup", () => {
  dragging = false;
});
window.addEventListener("blur", () => {
  dragging = false;
});
canvas.onclick = async (event) => {
  if (
    dialog.open ||
    travelled > 4 ||
    event.pointerType === "touch" ||
    document.pointerLockElement
  )
    return;
  try {
    await canvas.requestPointerLock();
  } catch {
    /* Drag remains available in embedded browsers. */
  }
};
window.addEventListener("mousemove", (e) => {
  if (dialog.open || (!dragging && document.pointerLockElement !== canvas))
    return;
  if (!e.movementX && !e.movementY) return;
  travelled += Math.abs(e.movementX) + Math.abs(e.movementY);
  views.drag(e.movementX, e.movementY);
});
document.addEventListener("pointerlockchange", () => {
  dragging = false;
  travelled = 0;
});
const axis = (a: string, b: string) =>
  Number(keys.has("Key" + a)) - Number(keys.has("Key" + b));

let samples = 0,
  windowStart = performance.now(),
  fps = 0;
const shadowPosition = new T.Vector3(Infinity, 0, 0);
let dialMax = 0;
function speedScale(max:number) {
  if (dialMax === max) return;
  dialMax = max;
  const marks = [];
  for(let k=0;k<=max;k+=5){
    const angle = -130 + 260*k/max;
    const rad = angle*Math.PI/180;
    const major = k%20===0;
    marks.push(`<path transform="rotate(${angle} 100 100)" d="M100 14v${major?10:k%10?4:7}" stroke="#eee" stroke-width="${major?2:1}"/>`);
    if(major) marks.push(`<text x="${100+65*Math.sin(rad)}" y="${104-65*Math.cos(rad)}">${k}</text>`);
  }
  $("speedTicks").innerHTML=marks.join("");
}
let shadowTime = -Infinity;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (dialog.open || home || context!.isContextLost()) return;
  const elapsed = Math.max(0, Math.min(0.12, (now - last) / 1000));
  acc += elapsed;
  last = now;
  while (acc >= dt) {
    career.step(dt, keys.has("KeyU"));
    if (keys.has("KeyW") || keys.has("KeyS") || keys.has("KeyU")) hold = false;
    if (views.mode === 14 || hold) d.step(0, 0, true);
    else d.step(axis("W", "S"), axis("A", "D"), keys.has("Space"));
    acc -= dt;
  }
  career.frame(elapsed);
  g.position.copy(d.body.position);
  g.quaternion.copy(d.body.quaternion);
  wheels.forEach((w, i) => {
    d.car.updateWheelTransform(i);
    const t = d.car.wheelInfos[i].worldTransform;
    w.position.copy(t.position);
    tyrePositions[i].copy(w.position);
    w.quaternion.copy(t.quaternion);
  });

  alignAxles(d.car.wheelInfos);
  const p = g.position;
  const side = new T.Vector3(1, 0, 0).applyQuaternion(g.quaternion);
  side.y = 0;
  if (side.lengthSq() < 0.001) side.set(1, 0, 0);
  side.normalize();
  chassisPose.set(p.x, p.z, side.x, side.z);
  brush.step(d, elapsed);
  const isTrail = d.vehicle === "classic",
    range = cam.position.distanceTo(g.position);
  const blink = isTrail && now % 800 < 400 ? turnSignal : 0;
  g.visible = isTrail || !views.inside;
  document.body.classList.toggle("inspect", views.showcase);
  cockpit.hide.visible = !views.showcase;
  cockpit.occupant.visible = !views.showcase;
  cockpit.glass.visible = views.inside;
  cockpit.shell.visible = !isTrail;
  const external = !views.inside && !isTrail;
  cockpit.root.visible = views.inside || (isTrail && range < 14);
  const riderParent = external ? g : cockpit.root;
  if (cockpit.riding.parent !== riderParent) riderParent.add(cockpit.riding);
  cockpit.riding.visible = !external || range < 22;
  const truck = d.vehicle === "tempest";
  cockpit.riding.scale.setScalar(external ? (truck ? 1.08 : 0.89) : 1);
  cockpit.riding.position.set(
    0,
    external ? (truck ? 0.515 : 0.027) : 0,
    external ? (truck ? -1.525 : -0.146) : 0,
  );
  document.body.classList.toggle("inside", views.inside);
  if (cockpit.root.visible || cockpit.riding.visible) {
    cockpit.root.position.copy(p);
    cockpit.root.quaternion.copy(g.quaternion);
    cockpit.update(d, blink, cycle.beam, elapsed, views.mode === 1, cycle.hour);
  }
  views.update(cam, g, d, keys, elapsed);
  if (overlook) {
    const halfHeight = Math.max(643, 1025 / cam.aspect);
    survey.top = halfHeight;
    survey.bottom = -halfHeight;
    survey.right = halfHeight * cam.aspect;
    survey.left = -survey.right;
    survey.up.set(0, 0, -1);
    survey.position.set(-210, 2500, -620);
    survey.lookAt(840, 500, -620);
    survey.updateProjectionMatrix();
    cam.position.set(840, 1750, -620);
    cam.lookAt(840, 500, -621);
  }
  const scenicZoom = vista ? 1.36 : 1;
  if(cam.zoom !== scenicZoom){
    cam.zoom = scenicZoom;
    cam.updateProjectionMatrix();
  }
  if (vista) {
    if (vista === 2) {
      cam.position.set(1010, 1070, -50);
      cam.lookAt(1190, 760, -324);
    } else {
      cam.position.set(341, 633, -42);
      cam.lookAt(490, 290, -315);
    }
  }
  engine.update(d, views.inside);
  pass.refresh(
    cam.position.x,
    cam.position.z,
    [0.48, 0.72, 1, 1.24, 1.45][quality],
  );
  update(
    cam.position.x,
    cam.position.z,
    Number(foliage.value) / 100,
    Number(distance.value) / 100,
  );
  sky.position.copy(cam.position);
  effects(cam, now * 0.001, elapsed, on("rain"), on("particles"));
  fx.settings.focus = views.mode === 14 && on("focus");
  cycle.advance(elapsed);
  illuminate(now * 0.001, cycle, g, d.car.spec.length, d.car.spec.radius);
  (scene.fog as T.FogExp2).density *= overlook
    ? 0.028
    : vista
      ? 0.16
      : Number(fogLevel.value) / 100;
  coat(d, elapsed);
  lights(cycle.beam, cycle.darkness);

  $("beam").textContent = cycle.label;
  $("beam").style.color =
    cycle.beam === 2 ? "#87cdff" : cycle.beam ? "#ffe7a8" : "white";
  if (isTrail) classic.update(d, range, blink, cycle.beam, cycle.darkness);
  if (views.inside) cockpit.reflect(scene, now, d.vehicle);
  navigate();
  finished = -p.z >= finish;
  $("distance").textContent = finished
    ? "5,600 m"
    : Math.max(0, Math.floor(2100 - p.z)) + " m";
  $("camera").textContent = overlook
    ? "Silk Pass · O to return"
    : vista
      ? "Silk Pass · P to cycle"
      : finished
        ? "Follow amber posts"
        : names[views.mode];
  $("progress").textContent = finished
    ? "SUMMIT · TO AMBER DUNES"
    : !d.fuel
      ? "R · REFUEL"
      : "OF 5,600 M";
  const kmh = Math.abs(d.speed) * 3.6;
  const spec = d.engine.spec;
  const top = spec.governor * Math.PI / 30 * spec.radius * 3.6 /
    (spec.final * spec.ratios[spec.ratios.length - 1]);
  speedScale(Math.ceil(top / 20) * 20);
  const rev = Math.min(1,d.rpm/spec.governor);
  $("rpmArc").setAttribute("stroke-dasharray", Math.round(260*rev)+" 360");
  $("rpmArc").setAttribute("stroke", d.rpm>=spec.shiftAt ? "#ff5636" : "#59e5c1");
  $("speed").textContent = String(Math.round(kmh));
  $("needle").setAttribute(
    "transform",
    "rotate(" + (-130 + 260 * Math.min(1, kmh / dialMax)) + " 100 100)",
  );
  $("mode").textContent =
    d.driveMode +
    " " +
    (d.crawling ? "CRAWL" : d.low ? "LOW" : "HIGH") +
    "   /   " +
    Math.round(d.rpm) +
    " RPM" +
    (d.engine.drag > 12 && !d.throttle && !hold ? " · ENGINE BRAKE" : "");
  $("traction").textContent =
    (d.locks === 2 ? "F+R LOCK" : d.locks ? "REAR LOCK" : "OPEN AXLES") +
    " · " +
    (d.driveMode === "AWD"
      ? Math.round(100 * d.frontShare) + "% FRONT"
      : Math.round(
          (100 * d.grade) / Math.sqrt(Math.max(0.04, 1 - d.grade ** 2)),
        ) + "% PITCH");
  if (performance.now() < crawlWarning) $("traction").textContent = "SLOW TO 8 KM/H FOR CRAWL";
  $("gear").textContent = hold
    ? "P"
    : keys.has("Space")
      ? "HB"
      : d.gear < 0
        ? "R"
        : (d.crawling ? "C" : d.low ? "L" : "D") + d.gear;
  $("bar").style.setProperty("--rpm", rev * 100 + "%");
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
      d.car.tyres.map((t) => (t.load ? t.surface : "Air")).join(" / ") +
      " · L " +
      angles[0] +
      "   /   R " +
      angles[1] +
      " · Sink " +
      d.car.tyres.map((t) => (100 * t.sink).toFixed(1)).join(" / ") +
      " cm";
  }
  // Reuse stationary shadows. Immediately refresh after movement or time jumps.
  renderer.shadowMap.autoUpdate = false;
  if (
    rig.update() ||
    cycle.beam !== 0 ||
    p.distanceToSquared(shadowPosition) > 0.001 ||
    Math.abs(cycle.hour - shadowTime) > 0.006 ||
    Math.abs(d.speed) > 0.25
  ) {
    renderer.shadowMap.needsUpdate = true;
    shadowPosition.copy(p);
    shadowTime = cycle.hour;
  }
  mountainLight.draw(renderer, cam.position.z);
  water.update(d.speed, p.z, d.car.tyres);
  meter.begin(elapsed * 1000);
  capture(
    garage.paint(),
    garage.glazing(),
    g.position,
    now,
    fx.hdr && !views.inside ? Number(probeSize.value) : 0,
    d.speed,
  );
  if (overlook) {
    sky.visible = false;
    renderer.render(scene, survey);
    sky.visible = true;
  } else fx.render(rig.shaftLight, d.body.velocity, g, views.mode);

  meter.end();
  if (firstFrame) {
    firstFrame = false;
    $("boot").hidden = true;
    landing(
      location.hash !== "#summit" &&
        location.hash !== "#upper" &&
        location.hash !== "#lower" &&
        location.hash !== "#loops" &&
        location.hash !== "#silk" &&
        location.hash !== "#drive" &&
        location.hash !== "#desert",
    );
    return;
  }
  samples++;
  if (now - windowStart >= 1000) {
    fps = Math.round((samples * 1000) / (now - windowStart));
    samples = 0;
    windowStart = now;
    const stats = meter.sample();
    $("fps").textContent =
      fps + " FPS" + ($("telemetry").hidden ? "" : " · " + stats);
    $("fps").title =
      stats +
      " · " +
      renderer.info.memory.geometries +
      " geometries · " +
      renderer.info.memory.textures +
      " textures";
    // Wait for sustained headroom before restoring pixels after a slow patch.
    if (on("adaptive")) {
      stableSeconds = fps >= 73 ? stableSeconds + 1 : 0;
      const next =
        fps < 57
          ? Math.max(0.7, scale - 0.1)
          : stableSeconds >= 3
            ? Math.min(1, scale + 0.05)
            : scale;
      if (next !== scale) {
        scale = next;
        const drop = scale <= 0.8 ? 1 : scale > 0.96 ? 0 : shadowDrop;
        if (drop !== shadowDrop) {
          shadowDrop = drop;
          applyGraphics(true);
        }
        stableSeconds = 0;
        resize();
      }
    }
  }
}
let firstFrame = true;
loading(5, "Warming up shaders");
await renderer.compileAsync(scene, cam);
last = performance.now();
requestAnimationFrame(frame);
