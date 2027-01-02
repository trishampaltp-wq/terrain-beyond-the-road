import { roster, type GarageId } from "./fleet.ts";
import { grainMap } from "./trail.ts";
import { driver } from "./driver.ts";
import * as T from "three";
import { box, part, disc, bake, metal } from "./model.ts";
import type { Drive } from "./drive.ts";
import { aimRear } from "./mirrors.ts";
import { night } from "./lighting.ts";
export function cabin(renderer: T.WebGLRenderer, panorama: T.Texture) {
  const root = new T.Group(),
    dash = new T.Group(),
    wheel = new T.Group(),
    column = new T.Group();
  const dark = metal(0x404447, 0.12, 0.68),
    edge = metal(0x565b5d),
    alloy = metal(0x979b97, 0.5),
    orange = metal(0xe2601a),
    seat = metal(0x282c30);
  for (const m of [dark, edge, seat, alloy]) {
    m.emissive.copy(m.color);
    m.emissiveIntensity = 0.43;
  }
  const black = metal(0x0c1014, 0.12, 0.68),
    satin = metal(0xabb1b4, 0.54, 0.38),
    red = metal(0xb32b20);
  satin.emissive.setHex(0x373838);
  black.emissive.setHex(0x080a0c);
  const fabric = metal(0x46454a, 0.04, 0.9);
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const l = ((x + y * 2) % 8 < 3 ? 180 : 104) + (y % 2) * 30;
      pixels.set([l, l, l, 255], 4 * (y * 32 + x));
    }
  const cloth = new T.DataTexture(pixels, 32, 32);
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping;
  cloth.repeat.set(12, 14);
  cloth.minFilter = T.LinearMipmapLinearFilter;
  cloth.generateMipmaps = true;
  cloth.needsUpdate = true;
  fabric.map = cloth;
  fabric.emissive.setHex(0x16161a);
  const surfaces = [fabric, black, satin, dark, seat, alloy, edge, red];
  for (const m of surfaces) m.envMap = panorama;
  const hide = new T.Group();
  root.add(hide);
  const grain = grainMap();
  grain.repeat.set(5, 5);
  for (const m of [seat, dark]) {
    m.normalMap = grain;
    m.normalScale.set(0.34, 0.34);
  }
  const shell = new T.Group();
  root.add(shell, dash, column);
  // Windscreen, sill, bonnet and the inner door liners
  const bonnet = box(shell, orange, 0, 0.61, -1.28, 1.73, 0.18, 1.24, 0.065);
  box(dash, dark, 0, 0.536, -0.607, 1.56, 0.39, 0.32, 0.038);
  box(dash, edge, 0, 0.719, -0.607, 1.56, 0.06, 0.36, 0.024);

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
    if (now - refresh < 15) return;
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
    box(shell, dark, s * 0.84, 0.993, -0.74, 0.091, 0.604, 0.106).rotation.x =
      0.14;
    box(dash, dark, s * 0.678, 0.32, 0.48, 0.076, 0.58, 2.5);
    box(dash, edge, s * 0.679, 0.612, 0.41, 0.098, 0.058, 2.45);
    box(shell, dark, s * 0.84, 1, 0.52, 0.11, 0.66, 0.117);
    box(hide, seat, s * 0.38, 0.58, 0.54, 0.54, 0.74, 0.13, 0.062);
    box(dash, seat, s * 0.38, 0.24, 0.24, 0.54, 0.16, 0.65, 0.064);
    box(hide, seat, s * 0.38, 1.05, 0.57, 0.31, 0.23, 0.12, 0.056);
    box(dash, alloy, s * 0.627, 0.57, -0.235, 0.026, 0.03, 0.142);
    for (const j of [-1, 1]) {
      box(
        hide,
        seat,
        s * 0.38 + j * 0.218,
        0.544,
        0.425,
        0.094,
        0.586,
        0.145,
        0.044,
      );
      box(hide, alloy, s * 0.38 + j * 0.081, 0.936, 0.535, 0.016, 0.19, 0.016);
    }
    for (let j = 0; j < 7; j++)
      box(hide, edge, s * 0.38, 0.368 + j * 0.067, 0.466, 0.325, 0.01, 0.022);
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

  // Sculpted passenger pad and recessed pull handle.
  box(dash, dark, -0.413, 0.676, -0.47, 0.47, 0.209, 0.185, 0.054);
  box(dash, black, -0.418, 0.618, -0.375, 0.363, 0.102, 0.055, 0.026);
  box(dash, edge, -0.418, 0.591, -0.326, 0.345, 0.044, 0.061, 0.021);
  for (const x of [-0.571, -0.265])
    box(dash, edge, x, 0.59, -0.358, 0.037, 0.04, 0.069, 0.016);
  box(dash, satin, -0.635, 0.516, -0.415, 0.147, 0.051, 0.023);
  for (const x of [-0.693, -0.577])
    disc(dash, black, x, 0.516, -0.402, 0.004, 0.006);
  box(dash, dark, 0, 0.55, -0.45, 0.362, 0.49, 0.18, 0.044);
  for (const side of [-1, 1]) {
    box(dash, satin, side * 0.168, 0.545, -0.359, 0.021, 0.444, 0.033, 0.01);
    box(
      dash,
      edge,
      side * 0.162,
      0.321,
      -0.347,
      0.026,
      0.235,
      0.049,
      0.012,
    ).rotation.x = -0.12;
  }
  box(dash, black, 0, 0.704, -0.362, 0.318, 0.18, 0.072, 0.026);
  const display = document.createElement("canvas");
  display.width = 768;
  display.height = 320;
  const screen = new T.CanvasTexture(display);
  screen.colorSpace = T.SRGBColorSpace;
  screen.anisotropy = 4;
  const panel = display.getContext("2d")!;
  part(
    root,
    new T.PlaneGeometry(0.283, 0.116),
    new T.MeshBasicMaterial({ map: screen, fog: false }),
    0,
    0.719,
    -0.324,
  );
  let previous = "";
  function instruments(d: Drive) {
    const speed = Math.round(Math.abs(d.speed) * 3.6),
      gear = d.gear < 0 ? "R" : d.crawling ? "C1" : "D" + d.gear,
      fuel = Math.round(100 * d.fuel);
    const preview = !occupant.visible;
    const signature = preview
      ? "preview"
      : [
          speed,
          Math.round(d.rpm / 50),
          gear,
          fuel,
          d.driveMode,
          d.low,
          d.locks,
        ].join();
    if (previous === signature) return;
    previous = signature;
    panel.fillStyle = "#10171d";
    panel.fillRect(0, 0, 768, 320);
    if (active !== "classic") {
      const vintage = active === "atlas" || active === "briar";
      panel.fillStyle = themes[active][4];
      panel.textAlign = "center";
      panel.font = "bold 41px monospace";
      panel.fillText(
        {
          atlas: "ATLAS   OVERLAND",
          briar: "BRIAR   70",
          pickup: "CANYON   4x4",
          tempest: "TEMPEST   501",
        }[active],
        384,
        59,
      );
      if (vintage) {
        for (let i = 0; i <= 50; i++) {
          const x = 105 + i * 11;
          panel.fillRect(x, 101, 2, i % 5 ? 19 : 40);
          if (i % 10 === 0) {
            panel.font = "24px monospace";
            panel.fillText(String(88 + i * 0.4), x, 178);
          }
        }
        panel.fillStyle = "#df632e";
        panel.fillRect(321, 84, 6, 103);
      } else {
        panel.fillRect(50, 94, 668 * Math.min(1, d.rpm / 5000), 22);
        panel.font = "bold 46px monospace";
        panel.fillText(
          active === "tempest" ? Math.round(d.rpm) + " RPM" : speed + " km/h",
          384,
          185,
        );
      }
      if (vintage) {
        panel.fillStyle = "#241a11";
        panel.fillRect(0, 0, 768, 320);
        for (let j = 0; j < 80; j++) {
          panel.fillStyle = "rgba(190,114,62,.18)";
          panel.fillRect(0, 4 * j, 768, 1 + Math.sin(j * 9));
        }
        for (const [i, value] of [
          speed / 160,
          d.rpm / 5000,
          d.fuel,
        ].entries()) {
          panel.save();
          panel.translate(146 + i * 238, 155);
          for (const [r, col] of [
            [112, "#bdb8a8"],
            [106, "#514639"],
            [101, "#111415"],
          ] as const) {
            panel.fillStyle = col;
            panel.beginPath();
            panel.arc(0, 0, r, 0, Math.PI * 2);
            panel.fill();
          }
          panel.fillStyle = "#f3deb0";
          panel.font = "bold 23px Arial";
          panel.fillText(["KM/H", "RPM", "FUEL"][i], 0, 62);
          panel.rotate(-2.3);
          for (let j = 0; j <= 24; j++) {
            panel.fillRect(-2, -94, 4, j % 4 ? 9 : 18);
            panel.rotate(4.6 / 24);
          }
          panel.rotate((-4.6 * 25) / 24 + 4.6 * Math.min(1, value));
          panel.fillStyle = "#ff7030";
          panel.fillRect(-3, -75, 6, 97);
          panel.restore();
        }
        screen.needsUpdate = true;
        return;
      }
      panel.font = "bold 34px monospace";
      panel.fillText(
        d.driveMode + "   " + gear + "   " + fuel + "% FUEL",
        384,
        264,
      );
      screen.needsUpdate = true;
      return;
    }
    panel.fillStyle = "#be691c";
    panel.fillRect(0, 0, 768, 50);
    panel.font = "bold 23px Arial";
    panel.fillStyle = "#fff";
    panel.textAlign = "center";
    panel.font = "bold 23px Arial";
    panel.fillText("10:10", 75, 32);
    panel.fillText("FM", 384, 32);
    panel.fillText("♫     ⚙     ▦", 673, 32);
    const values = preview
      ? ["95.0 MHz", "No USB Device", "No Phone"]
      : [d.driveMode, speed + " km/h", fuel + "%"];
    for (let i = 0; i < 3; i++) {
      const x = 128 + 256 * i;
      panel.fillStyle = i === 1 ? "#241f1b" : "#312a25";
      panel.fillRect(x - 123, 59, 246, 250);
      panel.fillStyle = "#dbdfe1";
      panel.font = "bold 29px Arial";
      panel.fillText(
        preview
          ? ["Radio", "Media", "Phone"][i]
          : ["Drive", "Speed", "Fuel"][i],
        x,
        110,
      );
      panel.font = "bold 25px Arial";
      panel.fillStyle = "#fff";
      panel.fillText(values[i], x, 205);
      panel.fillStyle = "#ffb663";
      panel.font = "bold 22px Arial";
      panel.fillText(
        preview
          ? ["◀    ▶", "◀   ▶   ▶▶", "Add Device"][i]
          : [d.crawling ? "CRAWL" : d.low ? "LOW" : "HIGH", gear, d.locks ? "LOCKED" : "OPEN"][i],
        x,
        273,
      );
    }
    const shine = panel.createLinearGradient(0, 320, 768, 0);
    shine.addColorStop(0, "#afcdd549");
    shine.addColorStop(0.6, "#ffffff04");
    shine.addColorStop(1, "#e8c8aa22");
    panel.fillStyle = shine;
    panel.fillRect(0, 0, 768, 320);
    screen.needsUpdate = true;
  }
  for (let i = -3; i <= 3; i++) {
    box(dash, edge, 0.035 * i, 0.639, -0.323, 0.03, 0.018, 0.01);
    box(dash, satin, 0.035 * i, 0.639, -0.316, 0.008, 0.003, 0.003);
  }
  disc(dash, black, 0, 0.638, -0.315, 0.015, 0.024);
  for (const x of [-0.672, -0.092, 0.092, 0.672]) {
    const mid = Math.abs(x) < 0.2,
      y = mid ? 0.511 : 0.644,
      z = mid ? -0.334 : -0.412;
    disc(dash, black, x, y, z, 0.066, 0.081);
    part(
      dash,
      new T.TorusGeometry(0.057, 0.004, 8, 48),
      satin,
      x,
      y,
      z + 0.043,
    );
    part(dash, new T.TorusGeometry(0.051, 0.003, 8, 40), edge, x, y, z + 0.044);
    for (let i = -2; i <= 2; i++)
      box(
        dash,
        edge,
        x,
        y + i * 0.018,
        z + 0.046,
        0.094 - Math.abs(i) * 0.012,
        0.005,
        0.012,
      ).rotation.x = 0.24;
    disc(dash, black, x, y, z + 0.055, 0.013, 0.014);
    disc(dash, alloy, x, y, z + 0.063, 0.009, 0.004);
  }
  box(dash, dark, 0.38, 0.68, -0.471, 0.462, 0.258, 0.171, 0.063);
  box(dash, black, 0.38, 0.674, -0.394, 0.447, 0.216, 0.037, 0.018);
  box(dash, edge, 0, 0.367, -0.351, 0.302, 0.155, 0.071, 0.027);
  for (const x of [-0.105, 0.105]) {
    disc(dash, black, x, 0.402, -0.311, 0.033, 0.043);
    part(
      dash,
      new T.TorusGeometry(0.028, 0.003, 6, 32),
      satin,
      x,
      0.402,
      -0.288,
    );
    box(dash, orange, x, 0.421, -0.286, 0.004, 0.012, 0.004);
  }
  for (let i = -3; i <= 3; i++) {
    box(
      dash,
      i === 0 ? red : black,
      i * 0.037,
      0.332,
      -0.302,
      0.032,
      0.027,
      0.032,
      0.008,
    );
    box(dash, satin, i * 0.037, 0.335, -0.284, 0.008, 0.003, 0.003);
    if (Math.abs(i) < 2)
      box(dash, black, i * 0.042, 0.4, -0.307, 0.037, 0.023, 0.025);
  }
  box(dash, edge, -0.399, 0.473, -0.444, 0.428, 0.142, 0.052);
  box(dash, dark, -0.399, 0.504, -0.412, 0.12, 0.02, 0.044);
  box(dash, dark, 0, 0.204, -0.128, 0.213, 0.2, 0.61, 0.037);
  const lever = new T.Group();
  root.add(lever);
  for (let i = 0; i < 5; i++)
    box(
      dash,
      black,
      0,
      0.277 + i * 0.015,
      0.087,
      0.117 - i * 0.012,
      0.02,
      0.154 - i * 0.015,
      0.009,
    );
  disc(dash, black, -0.083, 0.368, -0.01, 0.024, 0.072).rotation.x = 0;
  box(dash, alloy, -0.083, 0.325, -0.01, 0.013, 0.124, 0.013);
  lever.position.set(0.016, 0.255, 0.087);
  box(lever, alloy, 0, 0.086, 0, 0.024, 0.172, 0.024);
  box(lever, dark, 0, 0.184, 0, 0.069, 0.071, 0.08, 0.031);

  box(dash, black, 0, 0.267, 0.038, 0.218, 0.043, 0.28, 0.018);
  for (const side of [-1, 1])
    box(dash, edge, side * 0.118, 0.257, 0.029, 0.021, 0.065, 0.51, 0.01);
  for (let i = 0; i < 7; i++)
    box(
      lever,
      black,
      0,
      0.035 + 0.011 * i,
      0,
      0.094 - 0.009 * i,
      0.018,
      0.109 - 0.01 * i,
      0.009,
    );
  disc(lever, satin, 0, 0.126, 0, 0.022, 0.045).rotation.x = 0;
  column.position.set(0.382, 0.622, -0.155);
  wheel.scale.set(1.035, 1.035, 1);
  column.rotation.x = -0.58;
  column.add(wheel);
  disc(column, dark, 0, 0, -0.152, 0.063, 0.292);
  part(wheel, new T.TorusGeometry(0.187, 0.019, 16, 80), dark, 0, 0, 0);
  part(wheel, new T.TorusGeometry(0.171, 0.002, 6, 64), edge, 0, 0, 0.009);
  for (const a of [-0.13, Math.PI + 0.13]) {
    const arm = new T.Group();
    arm.rotation.z = a;
    wheel.add(arm);
    box(arm, dark, 0.11, 0, 0, 0.154, 0.057, 0.029);
    box(arm, alloy, 0.118, -0.019, 0.016, 0.107, 0.008, 0.006);
    for (let i = 0; i < 3; i++)
      for (const y of [-0.007, 0.014]) {
        box(arm, black, 0.088 + i * 0.023, y, 0.019, 0.021, 0.018, 0.009);
        box(arm, satin, 0.088 + i * 0.023, y, 0.024, 0.007, 0.002, 0.001);
      }
    bake(arm);
  }
  const pad = box(wheel, dark, 0, -0.012, 0.016, 0.178, 0.148, 0.073, 0.036);
  const padPos = pad.geometry.attributes.position;
  for (let i = 0; i < padPos.count; i++) {
    const x = padPos.getX(i),
      y = padPos.getY(i);
    padPos.setX(i, x * (0.94 + y * 1.74));
    padPos.setZ(i, padPos.getZ(i) - x * x * 0.87 - y * y * 0.57);
  }
  pad.geometry.computeVertexNormals();
  for (let i = 0; i < 88; i++) {
    const a = (i * Math.PI) / 44;
    box(
      wheel,
      edge,
      0.171 * Math.cos(a),
      0.171 * Math.sin(a),
      0.011,
      0.0014,
      0.007,
      0.0013,
    ).rotation.z = a;
  }
  for (const side of [-1, 1]) {
    // Wiper blades rest against a continuous lower windscreen seal.
    box(dash, black, side * 0.358, 0.748, -0.765, 0.719, 0.029, 0.063);
    box(
      dash,
      black,
      side * 0.345,
      0.759,
      -0.771,
      0.48,
      0.011,
      0.014,
    ).rotation.z = side * 0.018;
    box(
      dash,
      black,
      0.38 + side * 0.122,
      0.594,
      -0.278,
      0.156,
      0.022,
      0.026,
    ).rotation.z = side * 0.24;
    box(
      dash,
      edge,
      0.38 + side * 0.184,
      0.61,
      -0.278,
      0.045,
      0.035,
      0.034,
      0.013,
    );
    for (let i = 0; i < 4; i++)
      box(
        dash,
        satin,
        0.38 + side * (0.172 + i * 0.006),
        0.611,
        -0.26,
        0.0015,
        0.021,
        0.002,
      );
  }
  for (const s of [-1, 1])
    box(wheel, alloy, s * 0.009, 0, 0.055, 0.008, 0.031, 0.004).rotation.z =
      s * 0.59;

  for (const side of [-1, 1]) {
    box(
      wheel,
      satin,
      0.046 * side,
      -0.115,
      0.013,
      0.008,
      0.116,
      0.009,
    ).rotation.z = -side * 0.305;
    box(wheel, dark, 0.044 * side, -0.115, 0, 0.023, 0.129, 0.019).rotation.z =
      -side * 0.305;
    box(wheel, satin, side * 0.018, 0, 0.055, 0.007, 0.032, 0.005).rotation.z =
      -side * 0.24;
  }
  box(wheel, satin, 0, -0.171, 0.017, 0.069, 0.007, 0.008);
  box(wheel, dark, 0, -0.17, 0.001, 0.085, 0.019, 0.022);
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

  for (const side of [-1, 1]) {
    box(dash, fabric, side * 0.38, 0.314, 0.216, 0.355, 0.045, 0.49, 0.021);
    for (const s of [-1, 1])
      box(
        dash,
        seat,
        side * 0.38 + s * 0.215,
        0.308,
        0.226,
        0.095,
        0.081,
        0.53,
        0.04,
      );
    box(dash, black, 0.37 * side, 0.235, -0.481, 0.535, 0.214, 0.081, 0.032);
    box(dash, black, side * 0.39, 0.767, -0.67, 0.22, 0.009, 0.049);
    for (let i = -5; i <= 5; i++)
      box(
        dash,
        edge,
        0.38 * side + i * 0.033,
        0.131,
        -0.148,
        0.011,
        0.012,
        0.328,
      );
  }
  for (let i = 0; i < 6; i++)
    box(
      dash,
      black,
      -0.084,
      0.306 + i * 0.009,
      -0.01,
      0.065 - i * 0.005,
      0.012,
      0.092 - i * 0.007,
    );
  box(dash, black, -0.415, 0.469, -0.398, 0.273, 0.125, 0.038, 0.017);
  box(dash, edge, -0.415, 0.489, -0.37, 0.093, 0.021, 0.022);
  for (let i = -4; i <= 4; i++)
    box(
      dash,
      edge,
      -0.605 + i * 0.012,
      0.41,
      -0.412,
      0.006,
      0.086,
      0.009,
    ).rotation.z = 0.28;

  for (const x of [-0.105, 0.105]) {
    part(
      dash,
      new T.TorusGeometry(0.021, 0.002, 6, 36, Math.PI * 0.7),
      red,
      x,
      0.402,
      -0.286,
    );
  }
  for (const side of [-1, 1]) {
    box(dash, red, side * 0.69, 0.309, -0.29, 0.052, 0.387, 0.046, 0.014);
    for (const y of [0.21, 0.39])
      box(dash, alloy, side * 0.68, y, -0.254, 0.041, 0.039, 0.021);
    box(dash, black, side * 0.38, 0.144, -0.096, 0.42, 0.016, 0.26);
    for (let i = -5; i <= 5; i++)
      for (const sign of [-1, 1])
        box(
          dash,
          seat,
          side * 0.38 + i * 0.028,
          0.154,
          -0.096,
          0.006,
          0.008,
          0.208,
        ).rotation.y = sign * 0.57;
  }

  for (const side of [-1, 1]) {
    box(dash, red, 0.626 * side, 0.31, -0.265, 0.043, 0.355, 0.066, 0.015);
    for (const y of [0.206, 0.355])
      box(dash, satin, 0.624 * side, y, -0.225, 0.035, 0.025, 0.021);
    for (let i = 0; i < 3; i++)
      box(
        dash,
        satin,
        side * (0.033 + i * 0.034),
        0.333,
        -0.282,
        0.006,
        0.009,
        0.004,
      );
    for (let j = 0; j < 2; j++)
      box(
        dash,
        satin,
        0.047 * side,
        0.392 + j * 0.015,
        -0.29,
        0.009,
        0.003,
        0.004,
      );
    part(
      dash,
      new T.TorusGeometry(0.017, 0.003, 8, 24),
      satin,
      0.105 * side,
      0.402,
      -0.285,
    );
  }
  bake(hide);
  shell.remove(bonnet);
  bake(shell);
  shell.add(bonnet);
  bake(dash);
  bake(wheel);
  const themes = {
    classic: [0x404447, 0x565b5d, 0x282c30, 0x46454a, "#cc3329"],
    briar: [0x252825, 0x635541, 0x17191b, 0x292a2b, "#edca82"],
    atlas: [0x422c23, 0x977452, 0x845434, 0xb79a71, "#ecad52"],
    pickup: [0x323535, 0x7a8390, 0x452c25, 0x755044, "#6bb6df"],
    tempest: [0x212327, 0x973324, 0x212222, 0x90251c, "#ffc321"],
  } as const;
  // Keep the steering pivot and grip radius shared with the hand rig.
  const clockHands: T.Group[] = [];
  const kits = roster.map((id) => {
    const trim = new T.Group(),
      rim = new T.Group();
    root.add(trim);
    column.add(rim);
    const vintage = id === "briar" || id === "atlas",
      race = id === "tempest";
    const leather = metal(id === "atlas" ? 0x874929 : 0x221f1d, 0.09, 0.48);
    leather.normalMap = grain;
    leather.envMap = panorama;
    if (id !== "classic") {
      part(
        rim,
        new T.TorusGeometry(0.193, vintage ? 0.014 : 0.021, 14, 72),
        leather,
        0,
        0,
        0,
      );
      const spokes = id === "atlas" ? 4 : 3;
      for (let i = 0; i < spokes; i++) {
        const angle =
          (i * Math.PI * 2) / spokes +
          (spokes === 4 ? 0.72 : spokes === 3 ? 0.52 : 0);
        const x = Math.cos(angle),
          y = Math.sin(angle);
        box(
          rim,
          vintage || race ? satin : dark,
          0.11 * x,
          0.11 * y,
          0,
          0.164,
          vintage ? 0.025 : 0.046,
          0.019,
        ).rotation.z = angle;
        if (vintage || race)
          for (const d of [0.08, 0.108, 0.136])
            disc(rim, black, d * x, d * y, 0.011, 0.007, 0.004);
      }
      if (id === "pickup") {
        box(rim, leather, 0, 0, 0.019, 0.194, 0.119, 0.063, 0.027);
        box(rim, alloy, 0, 0.005, 0.052, 0.092, 0.028, 0.008);
      } else {
        disc(rim, satin, 0, 0, 0.008, 0.064, 0.034);
        disc(rim, race ? red : leather, 0, 0, 0.029, 0.053, 0.018);
        part(rim, new T.TorusGeometry(0.042, 0.002, 8, 40), satin, 0, 0, 0.039);
      }
      if (race) box(rim, metal(0xffc513), 0, 0.192, 0.001, 0.022, 0.046, 0.045);
      const fascia = metal(
        id === "atlas" ? 0x794329 : id === "briar" ? 0x535d3a : 0x24272a,
        0.26,
        0.4,
      );
      fascia.envMap = panorama;
      box(trim, fascia, -0.417, 0.677, -0.325, 0.48, 0.187, 0.089, 0.023);
      if (vintage) {
        for (const y of [0.61, 0.749])
          box(trim, satin, -0.417, y, -0.277, 0.447, 0.006, 0.009);
        if (id === "atlas") {
          for (let j = 0; j < 14; j++)
            box(
              trim,
              leather,
              -0.475,
              0.614 + 0.0094 * j,
              -0.279,
              0.309,
              0.002,
              0.003,
            );
          disc(trim, satin, -0.254, 0.679, -0.269, 0.057, 0.019);
          disc(trim, black, -0.254, 0.679, -0.255, 0.049, 0.012);
          for (let j = 0; j < 12; j++) {
            const a = (j * Math.PI) / 6;
            disc(
              trim,
              alloy,
              -0.254 + 0.042 * Math.sin(a),
              0.679 + 0.042 * Math.cos(a),
              -0.248,
              0.002,
              0.003,
            );
          }
          for (const length of [0.024, 0.036]) {
            const hand = new T.Group();
            hand.position.set(-0.254, 0.679, -0.245);
            box(hand, satin, 0, length / 2, 0, 0.003, length, 0.003);
            trim.add(hand);
            clockHands.push(hand);
          }
        } else {
          for (let j = 0; j < 5; j++) {
            disc(trim, satin, -0.574 + j * 0.079, 0.676, -0.268, 0.014, 0.017);
            disc(trim, black, -0.574 + j * 0.079, 0.676, -0.252, 0.01, 0.018);
          }
        }
        for (const x of [-0.11, 0.11])
          disc(trim, satin, x, 0.632, -0.302, 0.013, 0.034);
      } else if (race) {
        for (const s of [-1, 1]) {
          part(
            trim,
            new T.CylinderGeometry(0.022, 0.022, 0.85, 14),
            red,
            s * 0.677,
            0.94,
            -0.531,
          ).rotation.x = -0.29;
          box(trim, red, s * 0.398, 0.361, 0.166, 0.059, 0.042, 0.414);
        }
        for (let j = 0; j < 6; j++) {
          const x = -0.58 + j * 0.066;
          disc(trim, j < 2 ? red : alloy, x, 0.706, -0.269, 0.013, 0.018);
          box(trim, black, x, 0.648, -0.267, 0.036, 0.042, 0.028);
        }
      } else {
        for (let j = 0; j < 7; j++)
          box(
            trim,
            satin,
            -0.417,
            0.625 + j * 0.017,
            -0.275,
            0.384,
            0.006,
            0.012,
          );
        box(trim, black, -0.417, 0.684, -0.264, 0.077, 0.128, 0.025);
      }
      if (id !== "atlas") {
        const wide = id === "pickup";
        box(trim, fascia, 0, 0.516, -0.297, 0.316, 0.147, 0.074, 0.016);
        for (const side of [-1, 1]) {
          const x = side * 0.076;
          box(trim, black, x, 0.516, -0.256, 0.139, 0.107, 0.012);
          for (let j = -2; j <= 2; j++) {
            if (wide)
              box(
                trim,
                edge,
                x + j * 0.024,
                0.516,
                -0.247,
                0.008,
                0.094,
                0.015,
              );
            else
              box(
                trim,
                vintage ? satin : edge,
                x,
                0.516 + j * 0.018,
                -0.247,
                0.124,
                0.005,
                0.014,
              );
          }
          box(trim, satin, x, 0.514, -0.235, 0.035, 0.013, 0.013);
        }
      }
      for (const side of [-1, 1]) {
        // Piped seat bolsters and individual stitched pleats.
        for (let j = -3; j <= 3; j++) {
          const x = 0.38 * side + 0.047 * j;
          box(trim, fabric, x, 0.338, 0.216, 0.046, 0.022, 0.47, 0.01);
          box(trim, leather, x - 0.022, 0.346, 0.216, 0.002, 0.003, 0.454);
        }
        for (const s of [-1, 1])
          box(
            trim,
            seat,
            0.38 * side + s * 0.211,
            0.331,
            0.22,
            0.083,
            0.094,
            0.51,
            0.039,
          );
        for (let j = 0; j < 5; j++)
          box(
            trim,
            seat,
            side * 0.631,
            0.359 + j * 0.036,
            0.061,
            0.03,
            0.033,
            0.682,
            0.014,
          );
      }
      bake(trim);
      bake(rim);
    }
    return { id, rim, trim };
  });
  let active: GarageId = "classic";
  function select(id: GarageId) {
    active = id;
    previous = "";
    lastReadout = "";
    wheel.visible = id === "classic";
    bonnet.visible = id !== "tempest";
    for (const kit of kits)
      kit.rim.visible = kit.trim.visible = kit.id === id && id !== "classic";
    const palette = themes[id];
    [dark, edge, seat, fabric].forEach((m, i) => {
      m.color.setHex(Number(palette[i]));
      if (i < 3) m.emissive.copy(m.color);
    });
    red.color.setHex(id === "tempest" ? 0xb32b20 : orange.color.getHex());
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 432;
  const ctx = canvas.getContext("2d")!,
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  part(
    root,
    new T.PlaneGeometry(0.424, 0.181),
    new T.MeshBasicMaterial({ map }),
    0.38,
    0.674,
    -0.373,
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
    arc(r, 0, 7, "#51555c", 9);
    arc(r - 8, 0.77 * Math.PI, 2.23 * Math.PI, themes[active][4], 7);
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
  const occupant = new T.Group();
  root.add(occupant);
  const pose = driver(occupant, column, lever, 0.187 * wheel.scale.x);
  let lastReadout = "";
  function update(
    d: Drive,
    blink: number,
    beam: number,
    dt: number,
    first: boolean,
    hour: number,
  ) {
    for (const m of surfaces)
      m.envMapIntensity =
        (m === satin ? 0.42 : m === black ? 0.045 : 0.132) *
        (1 - night.value * 0.94);
    if (active === "atlas") {
      clockHands[0].rotation.z = (-hour * Math.PI) / 6;
      clockHands[1].rotation.z = -hour * 2 * Math.PI;
    }
    instruments(d);
    wheel.rotation.z = d.wheelAngle;
    for (const kit of kits)
      if (kit.rim.visible) kit.rim.rotation.z = d.wheelAngle;
    lever.rotation.x = T.MathUtils.damp(
      lever.rotation.x,
      d.gear < 0 ? -0.36 : 0.18 - d.gear * 0.065,
      14,
      dt,
    );
    pose(
      d.wheelAngle,
      d.gear,
      dt,
      first,
      d.speed,
      d.body.angularVelocity.y,
      d.body.velocity.y,
    );
    const rpm = Math.round(d.rpm / 10),
      readout = [
        Math.round(Math.abs(d.speed) * 3.6),
        rpm,
        d.gear,
        d.driveMode,
        d.low,
        d.locks,
        Math.round(174 * d.fuel),
        blink,
        beam,
      ].join();
    if (readout === lastReadout) return;
    lastReadout = readout;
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
    ctx.fillText(d.driveMode + (d.crawling ? " C" : d.low ? " L" : " H"), 512, 256);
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
  const riding = new T.Group();
  root.add(riding);
  riding.add(occupant, column, lever);
  return {
    riding,
    select,
    hide,
    occupant,
    glass,
    root,
    shell,
    update,
    reflect,
    paint: orange,
  };
}
