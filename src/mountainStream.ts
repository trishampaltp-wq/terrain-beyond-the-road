import * as T from "three";
import { gorge } from "./terrain.ts";
import { clock } from "./lighting.ts";
// Grade the river with the valley, widening the ribbon under both banks.
export function mountainStream(scene: T.Scene) {
  const geo = new T.PlaneGeometry(1, 1, 12, 810),
    pos = geo.attributes.position;
  for (let j = 0; j <= 810; j++) {
    const s = 2810 + j,
      b = gorge(s);
    for (let i = 0; i <= 12; i++)
      pos.setXYZ(j * 13 + i, b.x + ((i - 6) * (b.width + 4)) / 6, b.y, -s);
  }
  const ids = geo.index!.array;
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i];
    ids[i] = ids[i + 1];
    ids[i + 1] = a;
  }
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    color: 0x246072,
    roughness: 0.26,
    metalness: 0,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.flow = clock;
    s.fragmentShader =
      "uniform float flow;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 vec2 p=vUv*vec2(18.,810.);
 float warp=sin(.62*p.y+2.3*sin(p.x*.87))+.46*sin(p.y*1.57+p.x); p.x+=warp*.47; p.y+=.46*sin(1.5*p.x+warp); float eddy=sin(2.9*p.x+sin(p.y*.67+flow)+warp);
 float rapid=sin(p.y*4.-flow*5.+eddy*2.);
 float froth=smoothstep(.63,.99,rapid)*smoothstep(.15,.81,eddy)*smoothstep(.3,1.,warp);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.83,.88),froth*.44+smoothstep(.22,.41,abs(vUv.x-.5))*.58);
 normal=normalize(normal+mat3(viewMatrix)*vec3(.095*eddy,0.,.155*rapid));`,
      );
  };
  Object.assign(mat, { defines: { STANDARD: "", USE_UV: "" } });
  const river = new T.Mesh(geo, mat);
  river.receiveShadow = true;
  scene.add(river);
}
