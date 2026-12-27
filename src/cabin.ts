import { driver } from "./driver.ts";
import * as T from "three";
import { box, part, disc, bake, metal } from "./model.ts";
import type { Drive } from "./drive.ts";
import { aimRear } from "./mirrors.ts";
import { night } from "./lighting.ts";
export function cabin(renderer: T.WebGLRenderer) {
  const root = new T.Group(),
    dash = new T.Group(),
    wheel = new T.Group(),
    column = new T.Group();
  const dark = metal(0x303438, 0.12, 0.68),
    edge = metal(0x52595a),
    alloy = metal(0x979b97, 0.5),
    orange = metal(0xe2601a),
    seat = metal(0x392f29);
  for (const m of [dark, edge, seat, alloy]) {
    m.emissive.copy(m.color);
    m.emissiveIntensity = 0.17;
  }
  const shell = new T.Group();
  root.add(shell, dash, column);
  // Windscreen, sill, bonnet and the inner door liners
  box(shell, orange, 0, 0.61, -1.28, 1.73, 0.18, 1.24, 0.065);
  box(dash, dark, 0, 0.536, -0.607, 1.56, 0.39, 0.32, 0.038);
  box(dash, edge, 0, 0.719, -0.607, 1.56, 0.06, 0.36, 0.024);
  box(dash, orange, 0, 0.562, -0.441, 1.55, 0.018, 0.012);
  box(shell, dark, 0, 1.35, 0.48, 1.82, 0.09, 2.67);
  box(shell, dark, 0, 1.29, -0.74, 1.8, 0.084, 0.108);
  box(dash, dark, 0, 0.091, 0.38, 1.34, 0.06, 2.78);

  const glass = new T.Group();
  root.add(glass);
  const format = renderer.extensions.has("EXT_color_buffer_float")
    ? { type: T.HalfFloatType }
    : { colorSpace: T.SRGBColorSpace };
  const mirrors = [
    new T.WebGLRenderTarget(448, 122, format),
    new T.WebGLRenderTarget(168, 240, format),
    new T.WebGLRenderTarget(168, 240, format),
  ];
  function face(
    parent: T.Group,
    index: number,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) {
    const map = mirrors[index].texture;
    map.repeat.x = -1;
    map.offset.x = 1;
    const mat = new T.MeshBasicMaterial({ map, fog: false });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.dusk = night;
      shader.fragmentShader =
        "uniform float dusk;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
vec2 corner=max(abs(vMapUv-.5)-vec2(.46,.42),0.);
if(length(corner/vec2(.04,.08))>1.)discard;
// Lift dark scenery in linear light without multiplying bright sky.
outgoingLight*=1.+dusk*8./(1.+18.*outgoingLight);
#include <opaque_fragment>`,
        );
    };
    part(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
  }
  const rear = new T.PerspectiveCamera(21, 3.65, 0.06, 2200);
  rear.userData.mirror = true;
  let index = 0,
    refresh = -100;
  function reflect(scene: T.Scene, now: number, id: Drive["vehicle"]) {
    if (now - refresh < 10) return;
    refresh = now;
    aimRear(rear, root, id, [0, 1, -1][index]);
    const target = renderer.getRenderTarget(),
      { autoUpdate, needsUpdate } = renderer.shadowMap;
    root.visible = false;
    try {
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(mirrors[index]);
      renderer.render(scene, rear);
      index = (index + 1) % 3;
    } finally {
      renderer.setRenderTarget(target);
      Object.assign(renderer.shadowMap, { autoUpdate, needsUpdate });
      root.visible = true;
    }
  }
  for (const s of [-1, 1]) {
    box(shell, orange, s * 0.68, 0.694, -1.3, 0.06, 0.02, 1.03);
    box(shell, dark, s * 0.84, 0.993, -0.74, 0.091, 0.604, 0.106).rotation.x =
      0.14;
    box(dash, dark, s * 0.678, 0.32, 0.48, 0.076, 0.58, 2.5);
    box(dash, edge, s * 0.679, 0.612, 0.41, 0.098, 0.058, 2.45);
    box(shell, dark, s * 0.84, 1, 0.52, 0.11, 0.66, 0.117);
    box(dash, seat, s * 0.38, 0.58, 0.54, 0.54, 0.74, 0.13, 0.062);
    box(dash, seat, s * 0.38, 0.24, 0.24, 0.54, 0.16, 0.65, 0.064);
    box(dash, seat, s * 0.38, 1.05, 0.57, 0.31, 0.23, 0.12, 0.056);
    box(dash, alloy, s * 0.627, 0.57, -0.235, 0.026, 0.03, 0.142);
    for (const j of [-1, 1]) {
      box(
        dash,
        seat,
        s * 0.38 + j * 0.218,
        0.544,
        0.425,
        0.094,
        0.586,
        0.145,
        0.044,
      );
      box(dash, alloy, s * 0.38 + j * 0.081, 0.936, 0.535, 0.016, 0.19, 0.016);
    }
    for (let j = 0; j < 7; j++)
      box(dash, edge, s * 0.38, 0.368 + j * 0.067, 0.466, 0.325, 0.01, 0.022);
    box(dash, seat, s * 0.613, 0.481, 0.107, 0.102, 0.067, 0.63, 0.026);
    box(dash, alloy, s * 0.62, 0.542, -0.163, 0.033, 0.029, 0.14);

    const mount = new T.Group();
    glass.add(mount);
    mount.position.set(s * 1.085, 0.869, -0.443);
    mount.rotation.y = -s * 0.44;
    box(glass, dark, s * 0.842, 0.838, -0.62, 0.055, 0.061, 0.303, 0.017);
    box(glass, dark, s * 0.957, 0.837, -0.493, 0.286, 0.043, 0.065, 0.016);
    box(mount, dark, 0, 0, 0, 0.19, 0.26, 0.094, 0.03);
    face(mount, s > 0 ? 1 : 2, 0.16, 0.228, 0, 0, 0.048);
  }
  for (const x of [-0.71, -0.132, 0.044, 0.716]) {
    disc(dash, alloy, x, 0.651, -0.419, 0.068, 0.028);
    disc(dash, dark, x, 0.651, -0.399, 0.062, 0.019);
    for (let i = -2; i <= 2; i++)
      box(
        dash,
        edge,
        x,
        0.651 + i * 0.019,
        -0.384,
        0.1 - Math.abs(i) * 0.012,
        0.007,
        0.016,
      );
  }
  box(dash, dark, 0.38, 0.674, -0.475, 0.536, 0.26, 0.17, 0.048);
  box(dash, edge, 0.38, 0.674, -0.393, 0.5, 0.219, 0.021, 0.01);
  box(dash, edge, -0.04, 0.405, -0.427, 0.366, 0.275, 0.125, 0.03);
  for (let i = -1; i <= 1; i++) {
    disc(dash, dark, -0.04 + i * 0.11, 0.431, -0.345, 0.046, 0.046);
    disc(dash, alloy, -0.04 + i * 0.11, 0.431, -0.321, 0.041, 0.013);
    disc(dash, edge, -0.04 + i * 0.11, 0.431, -0.312, 0.037, 0.009);
    box(dash, orange, -0.04 + i * 0.11, 0.452, -0.305, 0.005, 0.019, 0.004);
  }
  for (let i = -2; i <= 2; i++)
    box(
      dash,
      i === 0 ? orange : dark,
      -0.04 + i * 0.057,
      0.511,
      -0.355,
      0.045,
      0.032,
      0.041,
    );
  box(dash, edge, -0.399, 0.473, -0.444, 0.428, 0.142, 0.052);
  box(dash, dark, -0.399, 0.504, -0.412, 0.12, 0.02, 0.044);
  box(dash, dark, 0, 0.204, -0.128, 0.213, 0.2, 0.61, 0.037);
  const lever = new T.Group();
  root.add(lever);
  lever.position.set(0, 0.292, -0.18);
  box(lever, alloy, 0, 0.086, 0, 0.024, 0.172, 0.024);
  box(lever, dark, 0, 0.184, 0, 0.069, 0.071, 0.08, 0.031);
  column.position.set(0.38, 0.665, -0.155);
  wheel.scale.set(1.21, 1.21, 1);
  column.rotation.x = -0.58;
  column.add(wheel);
  disc(column, dark, 0, 0, -0.152, 0.063, 0.292);
  part(wheel, new T.TorusGeometry(0.187, 0.019, 16, 80), dark, 0, 0, 0);
  part(wheel, new T.TorusGeometry(0.171, 0.002, 6, 64), edge, 0, 0, 0.009);
  for (const a of [-0.13, Math.PI + 0.13, -Math.PI / 2]) {
    const arm = new T.Group();
    arm.rotation.z = a;
    wheel.add(arm);
    box(arm, dark, 0.11, 0, 0, 0.154, 0.057, 0.029);
    box(arm, alloy, 0.118, -0.019, 0.016, 0.107, 0.008, 0.006);
    for (let i = 0; i < 3; i++)
      box(arm, edge, 0.085 + i * 0.022, 0.004, 0.016, 0.018, 0.021, 0.006);
  }
  box(wheel, dark, 0, 0, 0.016, 0.153, 0.127, 0.067, 0.032);
  for (const s of [-1, 1])
    box(wheel, alloy, s * 0.009, 0, 0.051, 0.008, 0.031, 0.004).rotation.z =
      s * 0.59;
  box(wheel, orange, 0, 0.187, 0, 0.018, 0.042, 0.041, 0.009);
  box(dash, dark, 0.04, 1.143, -0.449, 0.37, 0.116, 0.049, 0.021);
  box(dash, alloy, 0.04, 1.219, -0.468, 0.032, 0.102, 0.044);
  face(glass, 0, 0.335, 0.092, 0.04, 1.143, -0.423);
  box(dash, edge, 0.137, 0.256, 0.099, 0.041, 0.036, 0.281).rotation.x = -0.33;
  for (let j = -1; j < 2; j++) {
    box(dash, alloy, 0.38 + j * 0.12, 0.191, -0.391, 0.019, 0.206, 0.017);
    box(dash, dark, 0.38 + j * 0.12, 0.14, -0.365, 0.075, 0.119, 0.026);
    for (let k = -2; k <= 2; k++)
      box(
        dash,
        edge,
        0.38 + j * 0.12,
        0.14 + k * 0.019,
        -0.349,
        0.062,
        0.007,
        0.008,
      );
  }
  bake(shell);
  bake(dash);
  bake(wheel);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 432;
  const ctx = canvas.getContext("2d")!,
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  part(
    root,
    new T.PlaneGeometry(0.455, 0.193),
    new T.MeshBasicMaterial({ map }),
    0.38,
    0.674,
    -0.38,
  );
  function gauge(x: number, value: number, max: number, label: string) {
    const y = 207,
      r = 176;
    const arc = (
      radius: number,
      a: number,
      b: number,
      color: string,
      width: number,
    ) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, a, b);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    arc(r, 0, 7, "#62686a", 9);
    arc(r - 16, 0.77 * Math.PI, 2.23 * Math.PI, "#eee9d7", 4);
    for (let i = 0; i <= 40; i++) {
      const a = (0.77 + (i * 1.46) / 40) * Math.PI;
      arc(
        i % (max === 5 ? 8 : 5) ? 150 : 144,
        a,
        a + 0.014,
        i > 33 ? "#ff6f38" : "white",
        i % (max === 5 ? 8 : 5) ? 12 : 24,
      );
      if (i % (max === 5 ? 8 : 5) === 0) {
        ctx.fillStyle = "white";
        ctx.font = "bold 32px Arial";
        ctx.fillText(
          String((max * i) / 40),
          x + 112 * Math.cos(a),
          y + 112 * Math.sin(a) + 10,
        );
      }
    }
    const angle = Math.PI * (0.77 + Math.min(value / max, 1) * 1.46);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#ff6528";
    ctx.beginPath();
    ctx.moveTo(-29, -8);
    ctx.lineTo(151, 0);
    ctx.lineTo(-29, 8);
    ctx.fill();
    ctx.restore();
    arc(11, 0, 7, "#c6c6c6", 18);
    ctx.fillStyle = "#f5dfb1";
    ctx.font = "bold 25px Arial";
    ctx.fillText(label, x, 303);
  }
  const pose = driver(root, column, lever);
  function update(
    d: Drive,
    blink: number,
    beam: number,
    dt: number,
    first: boolean,
  ) {
    wheel.rotation.z = d.wheelAngle;
    lever.rotation.x = d.gear < 0 ? -0.36 : 0.18 - d.gear * 0.065;
    pose(d.wheelAngle, d.gear, dt, first);
    ctx.fillStyle = "#080d11";
    ctx.fillRect(0, 0, 1024, 432);
    ctx.textAlign = "center";
    gauge(203, Math.abs(d.speed) * 3.6, 160, "km/h");
    gauge(821, d.rpm / 1000, 5, "RPM × 1000");
    ctx.fillStyle = "#fff7df";
    ctx.font = "bold 88px Arial";
    ctx.fillText(String(Math.round(Math.abs(d.speed) * 3.6)), 512, 125);
    ctx.font = "bold 55px Arial";
    ctx.fillStyle = "#ff934c";
    ctx.fillText(d.gear < 0 ? "R" : "D" + d.gear, 512, 198);
    ctx.fillStyle = "#aceab8";
    ctx.font = "bold 37px Arial";
    ctx.fillText(d.driveMode + (d.low ? " L" : " H"), 512, 256);
    ctx.fillStyle = "#dadaca";
    ctx.font = "bold 26px Arial";
    if (d.locks) ctx.fillText(d.locks === 1 ? "R LOCK" : "F+R LOCK", 512, 291);
    ctx.fillText("E    FUEL    F", 512, 325);
    ctx.fillStyle = "#434748";
    ctx.fillRect(425, 340, 174, 14);
    ctx.fillStyle = "#ffc06a";
    ctx.fillRect(425, 340, 174 * d.fuel, 14);
    ctx.font = "bold 38px Arial";
    ctx.fillStyle = "#77ff83";
    if (blink & 1) ctx.fillText("\u2190", 414, 62);
    if (blink & 2) ctx.fillText("\u2192", 610, 62);
    if (beam) {
      ctx.fillStyle = beam === 2 ? "#77adff" : "#91eaa3";
      ctx.fillText(beam === 2 ? "HIGH" : "LOW", 512, 400);
    }
    map.needsUpdate = true;
  }
  return { glass, root, shell, update, reflect, paint: orange };
}
