import * as T from "three";
import { CSM } from "three/examples/jsm/csm/CSM.js";
import { sunVector } from "./lighting.ts";

export function shadowRig(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
) {
  let cascades: CSM | undefined;
  const saved = new Map<
    T.Material,
    [T.Material["onBeforeCompile"], T.Material["customProgramCacheKey"]]
  >();
  let projection = "";
  return {
    get shaftLight() {
      return cascades?.lights[1] ?? sun;
    },
    configure(size: number, split: boolean) {
      if (cascades) {
        cascades.remove();
        for (const light of cascades.lights) light.shadow.dispose();
        cascades.dispose();
        cascades = undefined;
        for (const [m, [hook, key]] of saved) {
          m.dispose();
          m.onBeforeCompile = hook;
          m.customProgramCacheKey = key;
          m.needsUpdate = true;
        }
        saved.clear();
      }
      sun.visible = !split;
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(size, size);
      if (!split) return;
      cascades = new CSM({
        camera,
        parent: scene,
        cascades: 3,
        maxFar: 182,
        shadowMapSize: size,
        lightFar: 650,
        shadowBias: -0.00007,
        mode: "practical",
      });
      const system = cascades;
      system.fade = true;
      projection = "";
      scene.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return;
        for (const m of Array.isArray(obj.material)
          ? obj.material
          : [obj.material]) {
          if (
            saved.has(m) ||
            !(
              m.isMeshStandardMaterial ||
              m.isMeshLambertMaterial ||
              m.isMeshPhongMaterial
            )
          )
            continue;
          const hook = m.onBeforeCompile,
            cache = m.customProgramCacheKey,
            unique = m.customProgramCacheKey();
          saved.set(m, [hook, cache]);
          system.setupMaterial(m);
          const inject = m.onBeforeCompile;
          m.onBeforeCompile = (
            s: T.WebGLProgramParametersWithUniforms,
            r: T.WebGLRenderer,
          ) => {
            hook.call(m, s, r);
            inject.call(m, s, r);
          };
          m.customProgramCacheKey = () => unique + "-csm";
          m.needsUpdate = true;
        }
      });
    },
    update() {
      if (!cascades) return false;
      const stamp = camera.fov + ":" + camera.aspect;
      if (projection !== stamp) {
        cascades.updateFrustums();
        projection = stamp;
      }
      camera.updateMatrixWorld();
      cascades.lightDirection.copy(sunVector).normalize().negate();
      for (const l of cascades.lights) {
        l.color.copy(sun.color);
        l.intensity = sun.intensity;
        l.shadow.normalBias = 0.025;
      }
      cascades.update();
      return true;
    },
  };
}
