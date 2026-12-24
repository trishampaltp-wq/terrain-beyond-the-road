import * as T from "three";
import type { Drive } from "./drive.ts";

const colors = {
  Dune: 0xc09060,
  Sand: 0xd0a375,
  Gravel: 0x947458,
  Grass: 0x69533c,
  Snow: 0xb9cbd5,
  Powder: 0xe1e9ec,
  Ford: 0x47372c,
  Ice: 0xa6bbc7,
  Rock: 0x847469,
};

export function finishPaint(materials: T.MeshPhysicalMaterial[]) {
  const tint = new T.Color(colors.Gravel),
    amount = { value: 0 },
    sample = new T.Color();
  for (const material of materials) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.film = { value: tint };
      shader.uniforms.dirt = amount;
      shader.vertexShader =
        "varying vec3 panel;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npanel=position;",
        );
      shader.fragmentShader =
        "varying vec3 panel; uniform vec3 film; uniform float dirt;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
 vec2 uvBody=vec2(panel.x+panel.z,panel.y);
 float grain=fract(52.982*fract(dot(floor(uvBody*148.),vec2(.06711,.00584))));
 float splash=.075*sin(uvBody.x*14.+2.*sin(uvBody.x*7.))+.115*grain;
 float deposit=dirt*(1.-smoothstep(-.14,.52,panel.y-splash));
 diffuseColor.rgb=mix(diffuseColor.rgb,film,deposit*(.32+.61*grain));
 `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.91,deposit);",
          );
    };
  }
  return (d: Drive, dt: number) => {
    for (const t of d.car.tyres) {
      if (!t.load) continue;
      const rate =
        Math.min(25, Math.abs(d.speed) + Math.abs(t.slip) * 3) * dt * 0.002;
      if (t.surface === "Ford") {
        amount.value *= Math.exp(-rate * 14);
        continue;
      }
      if (t.surface === "Ice" || t.surface === "Rock") continue;
      tint.lerp(sample.setHex(colors[t.surface]), Math.min(1, rate * 7));
      amount.value += (1 - amount.value) * rate;
    }
  };
}
