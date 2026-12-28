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

export function finishPaint(
  materials: T.MeshPhysicalMaterial[],
  wheelStart = Infinity,
) {
  const tint = new T.Color(colors.Gravel),
    wet = { value: 0 },
    amount = { value: 0 },
    sample = new T.Color();
  for (const [i, material] of materials.entries()) {
    if (i < wheelStart) {
      material.clearcoat = 1;
      material.clearcoatRoughness = 0.13;
    }
    material.onBeforeCompile = (shader) => {
      shader.uniforms.film = { value: tint };
      shader.uniforms.dirt = amount;
      shader.uniforms.wetFilm = wet;
      shader.uniforms.onWheel = { value: i >= wheelStart ? 1 : 0 };
      shader.vertexShader =
        "varying vec3 panel;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npanel=position;",
        );
      shader.fragmentShader =
        "varying vec3 panel; uniform vec3 film; uniform float dirt,wetFilm,onWheel;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
 vec2 uvBody=vec2(panel.x+panel.z,panel.y);
 float grain=fract(52.982*fract(dot(floor(uvBody*148.),vec2(.06711,.00584))));
 float fade=1.-smoothstep(.002,.009,length(fwidth(uvBody)));
 float fleck=fract(43758.54*sin(dot(floor(uvBody*515.),vec2(23.4,47.8))));
 float lacquer=(1.-onWheel)*fade;
 diffuseColor.rgb*=1.+lacquer*(smoothstep(.82,.99,fleck)*.19-.016);
 float splash=.075*sin(uvBody.x*14.+2.*sin(uvBody.x*7.))+.115*grain;
 float coating=mix(1.-smoothstep(-.14,.52,panel.y-splash),.52,onWheel);float deposit=dirt*coating; diffuseColor.rgb*=1.-.26*wetFilm*coating;
 diffuseColor.rgb=mix(diffuseColor.rgb,film,deposit*(.32+.61*grain));
 `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+lacquer*(fleck-.5)*.046,.91,deposit)*(1.-.58*wetFilm*coating);",
          );
    };
  }
  return (d: Drive, dt: number) => {
    wet.value *= Math.exp(-dt / 17);
    for (const t of d.car.tyres) {
      if (!t.load) continue;
      const rate =
        Math.min(25, Math.abs(d.speed) + Math.abs(t.slip) * 3) * dt * 0.002;
      if (t.surface === "Ford") {
        wet.value = 1;
        amount.value *= Math.exp(-rate * 14);
        continue;
      }
      if (t.surface === "Ice" || t.surface === "Rock") continue;
      tint.lerp(sample.setHex(colors[t.surface]), Math.min(1, rate * 7));
      amount.value += (1 - amount.value) * rate;
    }
  };
}
