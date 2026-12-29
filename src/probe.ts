import * as T from "three";

// Only publish complete captures. Three caches a GGX-prefiltered PMREM per cube.
export function vehicleProbe(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  exclude: T.Object3D[],
) {
  const cube = new T.WebGLCubeRenderTarget(1, { type: T.HalfFloatType });
  const camera = new T.CubeCamera(0.2, 1800, cube);
  camera.coordinateSystem = renderer.coordinateSystem;
  camera.updateCoordinateSystem();
  for (const face of camera.children) face.userData.mirror = true;
  let face = 0,
    last = -Infinity,
    active: T.MeshPhysicalMaterial | undefined,
    original: T.Texture | null = null;
  const windows = new Map<T.MeshPhysicalMaterial, T.Texture | null>();
  const visible = exclude.map(() => false);
  function release() {
    if (active) {
      active.envMap = original;
      active.needsUpdate = true;
      active = undefined;
      for (const [glass, texture] of windows) {
        glass.envMap = texture;
        glass.needsUpdate = true;
      }
      windows.clear();
    }
    face = 0;
    last = -Infinity;
  }
  return (
    paint: T.MeshPhysicalMaterial,
    glazing: Set<T.MeshPhysicalMaterial>,
    position: T.Vector3,
    time: number,
    size: number,
    speed: number,
  ) => {
    if (!size) {
      if (active) {
        release();
        cube.dispose();
        cube.setSize(1, 1);
      }
      return;
    }
    if (
      active !== paint ||
      cube.width !== size ||
      camera.position.distanceToSquared(position) > 900
    ) {
      release();
      active = paint;
      original = paint.envMap;
      cube.setSize(size, size);
    }
    if (time - last < (Math.abs(speed) > 1 ? 55 : 175)) return;
    last = time;
    if (!face) {
      camera.position.copy(position);
      camera.position.y += 1.24;
      camera.updateMatrixWorld(true);
    }
    const old = renderer.getRenderTarget(),
      dirty = renderer.shadowMap.needsUpdate;
    try {
      renderer.shadowMap.needsUpdate = false;
      exclude.forEach((o, i) => {
        visible[i] = o.visible;
        o.visible = false;
      });
      renderer.setRenderTarget(cube, face);
      renderer.render(scene, camera.children[face] as T.Camera);
      if (++face === 6) {
        face = 0;
        cube.texture.needsPMREMUpdate = true;
        if (paint.envMap !== cube.texture) {
          paint.envMap = cube.texture;
          for (const glass of glazing) {
            windows.set(glass, glass.envMap);
            glass.envMap = cube.texture;
            glass.needsUpdate = true;
          }
          paint.needsUpdate = true;
        }
      }
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.needsUpdate = dirty;
      exclude.forEach((o, i) => (o.visible = visible[i]));
    }
  };
}
