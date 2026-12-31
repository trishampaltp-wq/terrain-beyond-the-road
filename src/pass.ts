import gravelN from "../assets/pass/gravelnor_gl.jpg";
import gravelARM from "../assets/pass/gravelarm.jpg";
import gravel from "../assets/pass/gravel.jpg";
import { blocks } from "./basin.ts";
import crag from "../assets/pass/namaqualand_cliff_01.glb?url";
import slab from "../assets/pass/namaqualand_boulder_02.glb?url";
import sandNormal from "../assets/pass/sand.webp";
import { foliageMaterial } from "./brush.ts";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clock, night } from "./lighting.ts";
import { sites } from "./sites.ts";
import spruce from "../assets/pass/norway-spruce-tree-lod.glb?url";
import pine from "../assets/pass/fir-tree-lod.glb?url";
import stone from "../assets/pass/mossy-boulder-lod.glb?url";
import fern from "../assets/pass/fern-bush-lod.glb?url";
import albedo from "../assets/pass/Diffuse.webp";
import normal from "../assets/pass/nor_gl.webp";
import arm from "../assets/pass/arm.webp";

// Independent wrap and mip chains prevent neighbouring atlas tiles bleeding at grazing angles.
function layers(source: T.Texture, extra?: T.Texture) {
  const image = source.image as HTMLImageElement;
  const w = image.width / 2,
    h = image.height / 2,
    canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const pixels = new Uint8Array(w * h * (extra ? 20 : 16));
  for (let i = 0; i < 4; i++) {
    ctx.setTransform(1, 0, 0, -1, 0, h);
    ctx.drawImage(image, (i % 2) * w, i < 2 ? h : 0, w, h, 0, 0, w, h);
    pixels.set(ctx.getImageData(0, 0, w, h).data, i * w * h * 4);
  }
  if (extra) {
    ctx.drawImage(extra.image as HTMLImageElement, 0, 0, w, h);
    pixels.set(ctx.getImageData(0, 0, w, h).data, w * h * 16);
  }
  const out = new T.DataArrayTexture(pixels, w, h, extra ? 5 : 4);
  out.wrapS = out.wrapT = T.RepeatWrapping;
  out.minFilter = T.LinearMipmapLinearFilter;
  out.magFilter = T.LinearFilter;
  out.generateMipmaps = true;
  out.colorSpace = source.colorSpace;
  out.needsUpdate = true;
  return out;
}
export async function passAssets(scene: T.Scene) {
  const loader = new GLTFLoader(),
    images = new T.TextureLoader();
  const maps = await Promise.all(
    [albedo, normal, arm, sandNormal, gravel, gravelN, gravelARM].map((src) =>
      images.loadAsync(src),
    ),
  );
  maps[3].wrapS = maps[3].wrapT = T.RepeatWrapping;
  maps[0].colorSpace = T.SRGBColorSpace;
  for (const map of maps) map.anisotropy = 4;
  const cells: { m: T.InstancedMesh; x: number; z: number; range: number }[] =
    [];
  await Promise.all(
    [spruce, pine, stone, fern].map(async (url, k) => {
      const mesh = (await loader.loadAsync(url)).scene.children[0] as T.Mesh<
        T.BufferGeometry,
        T.MeshStandardMaterial
      >;
      const geo = mesh.geometry;
      geo.center();
      geo.computeBoundingBox();
      const size = geo.boundingBox!.getSize(new T.Vector3());
      geo.scale(1 / size.x, 1 / size.y, 1 / size.z);
      if (k === 3) {
        // Omit the nursery base before instancing the fronds.
        const index = geo.getIndex()!,
          pos = geo.attributes.position,
          leaves = [];
        for (let i = 0; i < index.count; i += 3) {
          const a = index.getX(i),
            b = index.getX(i + 1),
            c = index.getX(i + 2);
          if (Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) > -0.235)
            leaves.push(a, b, c);
        }
        geo.setIndex(leaves);
      }
      const mat = mesh.material;
      mat.side = T.DoubleSide;
      mat.normalScale.set(0.5, 0.5);
      if (k !== 2) {
        mat.emissiveMap = mat.map;
        mat.emissive.setHex(0x444e36);
      }
      if (k !== 2) mat.color.setHex(k === 3 ? 0xc1caa0 : 0xe1ebd4);
      if (k === 2) {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i),
            y = pos.getY(i),
            z = pos.getZ(i);
          const factor =
            0.96 +
            0.075 * Math.sin(11 * x + 6 * z) * Math.cos(9 * y - 3 * x) +
            0.032 * Math.sin(27 * z - 19 * y);
          pos.setXYZ(
            i,
            x * factor,
            Math.min(0.415, y * factor + 0.13 * x),
            z * factor,
          );
        }
        geo.computeVertexNormals();
        mat.onBeforeCompile = (s) => {
          s.uniforms.cliff = { value: maps[0] };
          s.vertexShader =
            "varying vec3 stoneP;\n" +
            s.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nstoneP=(instanceMatrix*vec4(position,1.)).xyz;",
            );
          s.fragmentShader =
            "uniform sampler2D cliff; varying vec3 stoneP;\n" +
            s.fragmentShader.replace(
              "#include <color_fragment>",
              `#include <color_fragment>
       vec3 layers=texture2D(cliff,vec2(.005,.505)+.49*fract(stoneP.xz*.225+stoneP.y*vec2(.23,.125))).rgb;
       diffuseColor.rgb=mix(layers*1.35,diffuseColor.rgb*.25,.3)*(.73+.3*smoothstep(.0,.3,diffuseColor.g-diffuseColor.r));`,
            );
        };
      }
      mat.roughness = 1;
      mat.metalness = 0;
      if (k !== 2) {
        mat.onBeforeCompile = (shader) => {
          if (k === 3)
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              "#include <map_fragment>\nif(diffuseColor.r>.34 && diffuseColor.b>.3)discard;",
            );
          shader.uniforms.breeze = clock;
          shader.uniforms.nightLevel = night;
          shader.fragmentShader =
            "uniform float nightLevel;\n" +
            shader.fragmentShader.replace(
              "#include <emissivemap_fragment>",
              "#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-nightLevel;",
            );
          shader.vertexShader =
            "uniform float breeze;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
      transformed.x+=.009*pow(max(0.,position.y+.5),2.)*sin(breeze*1.7+instanceMatrix[3].z*.32+instanceMatrix[3].x*.17);`,
            );
        };
      }
      mat.customProgramCacheKey = () => "pass" + k;
      if (k !== 2) foliageMaterial(mat);
      const groups = new Map<number, typeof sites>();
      for (const p of sites)
        if (p.kind === k) {
          const key = Math.floor(p.z / 24) * 1000 + Math.floor(p.x / 24);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(p);
        }
      const o = new T.Object3D();
      for (const group of groups.values()) {
        const m = new T.InstancedMesh(geo, mat, group.length);
        m.castShadow = k !== 3;
        m.receiveShadow = true;
        group.forEach(({ x, y, z, w, h, yaw }, i) => {
          o.position.set(x, y, z);
          o.scale.set(w, h, k === 2 ? w * 0.85 : w);
          o.rotation.y = yaw;
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          m.setColorAt(
            i,
            new T.Color().setScalar(0.69 + 0.21 * Math.sin(x + z)),
          );
        });
        scene.add(m);
        m.computeBoundingSphere();
        const { x, z } = m.boundingSphere!.center;
        cells.push({ m, x, z, range: [72, 70, 112, 35][k] });
      }
    }),
  );
  await Promise.all(
    [slab, crag].map(async (url, index) => {
      const mesh = (await loader.loadAsync(url)).scene.children[0] as T.Mesh<
        T.BufferGeometry,
        T.MeshStandardMaterial
      >;
      const geo = mesh.geometry;
      geo.center();
      geo.computeBoundingBox();
      const size = geo.boundingBox!.getSize(new T.Vector3());
      geo.scale(2 / size.x, 1 / size.y, 1.7 / size.z);
      geo.translate(0, 0.44, 0);
      mesh.material.side = T.DoubleSide;
      for (let z = 240; z < 2160; z += 80) {
        const group = blocks.filter(
          (b) => b.cliff === !!index && b.z >= z && b.z < z + 80,
        );
        if (!group.length) continue;
        const m = new T.InstancedMesh(geo, mesh.material, group.length);
        m.castShadow = m.receiveShadow = true;
        group.forEach((b, i) => {
          const o = new T.Object3D();
          o.position.set(b.x, b.y, b.z);
          o.rotation.y = b.yaw;
          o.scale.set(b.r, b.h, b.r);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          m.setColorAt(i, new T.Color().setScalar(0.77 + 0.21 * Math.sin(b.x)));
        });
        scene.add(m);
        cells.push({ m, x: 0, z: z + 40, range: index ? 520 : 265 });
      }
    }),
  );
  return {
    maps: maps
      .slice(0, 4)
      .map((t, i) => (i === 3 ? t : layers(t, maps[4 + i]))),
    refresh(x: number, z: number, factor: number) {
      for (const c of cells)
        c.m.visible = (x - c.x) ** 2 + (z - c.z) ** 2 < (c.range * factor) ** 2;
    },
  };
}
