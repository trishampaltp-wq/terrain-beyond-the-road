import * as T from "three";
import { data, size, start, end, height, road } from "./drive.ts";
let seed = 875;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export function land(
  scene: T.Scene,
  obstacles: import("./obstacles.ts").Obstacles,
) {
  seed = 875;
  const sky = new T.Mesh(
    new T.SphereGeometry(1200, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
 void main(){vec3 d=normalize(dir);float s=max(0.,dot(d,normalize(vec3(-.7,.38,-1.))));
 vec3 c=mix(vec3(.96,.87,.7),vec3(.12,.4,.69),smoothstep(-.06,.55,d.y));
 gl_FragColor=vec4(c+vec3(1.,.79,.44)*(.5*pow(s,12.)+2.*pow(s,700.)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const ground = new T.PlaneGeometry(
    size * 2,
    start - end,
    size * 2,
    start - end,
  );
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, (start + end) / 2);
  const pos = ground.attributes.position,
    colors = [];
  const earth = new T.Color("#b89870"),
    grass = new T.Color("#79743e");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = data[x + size][start - z];
    pos.setY(i, y);
    const d = Math.abs(x - road(z));
    const c = earth
      .clone()
      .lerp(grass, T.MathUtils.clamp((d - 3.2) * 0.85 + rand() * 0.33, 0, 1));
    c.multiplyScalar(
      (0.76 + rand() * 0.45) *
        (d < 3 ? 1.16 : 1) *
        (0.94 + 0.14 * Math.sin(x * 0.28 + z * 0.42)),
    );
    colors.push(c.r, c.g, c.b);
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#eee";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 105000; i++) {
    const r = 0.4 + rand() ** 6 * 4;
    ctx.fillStyle = rand() < 0.65 ? "#34251866" : "#ffffffcc";
    ctx.fillRect(rand() * 1024, rand() * 1024, r, r * 0.72);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(36, 80);
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: 0.035,
    }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
  // Narrow gravel ruts use the same triangular interpolation as the collision grid.
  function surface(x: number, z: number) {
    const a = Math.floor(x),
      b = Math.ceil(z),
      u = x - a,
      v = b - z;
    return u + v <= 1
      ? height(a, b) * (1 - u - v) + height(a + 1, b) * u + height(a, b - 1) * v
      : height(a + 1, b - 1) * (u + v - 1) +
          height(a, b - 1) * (1 - u) +
          height(a + 1, b) * (1 - v);
  }
  for (const side of [-1, 1]) {
    const points = [],
      idx = [];
    for (let z = start - 1; z > end + 1; z -= 0.25) {
      const n = points.length / 3;
      for (const offset of [0.67, 1.14]) {
        const x = road(z) + side * offset;
        points.push(x, surface(x, z) + 0.024, z);
      }
      if (n) idx.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setIndex(idx);
    scene.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          color: 0x382312,
          transparent: true,
          opacity: 0.16,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
  }
  // Ridgelines
  for (let layer = 0; layer < 3; layer++) {
    const g = new T.PlaneGeometry(1, 1, 340, 68),
      p = g.attributes.position,
      cs = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 1650,
        t = p.getY(i) + 0.5;
      const h =
        150 +
        layer * 65 +
        53 * Math.sin(x * 0.012 + layer * 4) +
        35 * Math.cos(x * 0.041) +
        12 * Math.cos(x * 0.085) +
        rand() * 9;
      const y = t * h - 42;
      p.setXYZ(
        i,
        x,
        y,
        -100 -
          layer * 195 -
          t * 155 +
          17 * Math.sin(x * 0.06 + t * 5) +
          rand() * 4,
      );
      const c = new T.Color(
        y > 124 + layer * 44 + rand() * 28 ? 0xf1f3ed : 0x596877,
      ).multiplyScalar(0.78 + rand() * 0.3);
      cs.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
    );
    scene.add(m);
    m.onBeforeRender = (_r, _s, c) => {
      m.position.z = c.position.z * 0.93 - 100;
    };
    m.frustumCulled = false;
  }
  const obj = new T.Object3D();
  function batch(
    geo: T.BufferGeometry,
    count: number,
    shadow = true,
    texture: T.Texture | null = null,
  ) {
    const m = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        side: T.DoubleSide,
        map: texture,
        alphaTest: texture ? 0.42 : 0,
      }),
      count,
    );
    m.count = 0;
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      f = 1,
      angle = 0,
    ) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.y = angle;
      obj.updateMatrix();
      m.setMatrixAt(m.count, obj.matrix);
      m.setColorAt(m.count++, new T.Color(color).multiplyScalar(f));
    };
  }
  const stone = new T.DodecahedronGeometry(1, 1),
    vertices = stone.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(vertices, i);
    v.multiplyScalar(0.95 + 0.13 * Math.sin(11 * v.x + 8 * v.y - 3 * v.z));
    vertices.setXYZ(i, v.x, v.y, v.z);
  }
  stone.computeVertexNormals();
  const rock = batch(stone, 3500);
  const trunk = batch(new T.CylinderGeometry(0.65, 1, 1, 6), 1800);
  const pine = document.createElement("canvas");
  pine.width = 512;
  pine.height = 1024;
  const pen = pine.getContext("2d")!;
  for (let j = 0; j < 600; j++) {
    const y = 20 + rand() * 855,
      dx = (rand() - 0.5) * 497 * (y / 880) ** 0.72;
    const shade = Math.floor(125 + rand() * 125);
    pen.strokeStyle = "rgb(" + [shade, shade, shade].join(",") + ")";
    pen.lineWidth = 2.5;
    pen.beginPath();
    for (let k = 0; k < 85; k++) {
      const u = k / 85,
        x = 256 + dx * u,
        b = y + u * Math.abs(dx) * 0.28;
      pen.moveTo(x, b);
      pen.lineTo(x + rand() * 32 - 16, b - 38 * rand() + rand() * 45);
    }
    pen.stroke();
  }
  const needles = new T.CanvasTexture(pine);
  const foliage = batch(new T.PlaneGeometry(), 5400, true, needles);
  const stalk = batch(new T.ConeGeometry(1, 1, 3), 75000, false);
  const marker = batch(new T.BoxGeometry(), 500);
  for (let j = 0; j < 3500; j++) {
    const z = start - rand() * 800,
      x = road(z) + (rand() > 0.5 ? 1 : -1) * (4.4 + rand() ** 2 * 93);
    const y = surface(x, z),
      r = 0.11 + rand() ** 4 * Math.min(4, (Math.abs(x - road(z)) - 3) * 0.3);
    const stoneHeight = r * (0.4 + rand()),
      shade = 0.55 + rand() * 0.64,
      yaw = rand() * 6;
    obstacles.add("rock", x, y - 0.08, z, r, stoneHeight, yaw);
    rock(x, y - 0.08, z, r, stoneHeight, r * 0.85, 0x857970, shade, yaw);
    if (
      j < 1800 &&
      Math.abs(x - road(z)) > 7 &&
      Math.sin(x * 0.15 + z * 0.062) + rand() > 0.26
    ) {
      const h = 3 + rand() * 10;
      obstacles.add("tree", x, y + h * 0.4 - 0.35, z, h * 0.022, h * 0.84);
      trunk(x, y + h * 0.4 - 0.35, z, h * 0.022, h * 0.84, h * 0.022, 0x473425);
      for (let k = 0; k < 3; k++) {
        foliage(
          x,
          y + h * 0.5,
          z,
          h * 0.49,
          h,
          1,
          0x365639,
          0.8 + rand() * 0.35,
          (k * Math.PI) / 3 + x,
        );
      }
    }
    if (j < 2500)
      for (let a = 0; a < 30; a++) {
        const xx = x + rand() * 3 - 1.5,
          zz = T.MathUtils.clamp(z + rand() * 3, end + 1, start - 1);
        if (Math.abs(xx - road(zz)) < 3.9) continue;
        const h = 0.12 + rand() * 0.45;
        stalk(
          xx,
          surface(xx, zz) + h * 0.4,
          zz,
          0.06,
          h,
          0.06,
          0xb49648,
          0.5 + rand(),
          rand() * 6,
        );
      }
  }
  for (let z = 90; z > end + 5; z -= 18)
    for (const s of [-1, 1]) {
      const x = road(z) + s * 3.65,
        y = surface(x, z);
      marker(x, y + 0.39, z, 0.13, 0.98, 0.13, 0xe4d9bc);
      marker(x, y + 0.72, z, 0.14, 0.22, 0.14, 0x292a27);
      marker(x, y + 0.72, z + 0.074, 0.09, 0.115, 0.02, 0xef5821);
    }
  return sky;
}
