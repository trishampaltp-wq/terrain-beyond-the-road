import * as T from "three";
import {start,end,road,height,branch,nearest,waterY,surface,forks} from "./terrain.ts";import {landscape} from "./stream.ts"
let seed = 875;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export function land(
  scene: T.Scene,
  obstacles: import("./obstacles.ts").Obstacles,worker?:Worker,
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
  map.repeat.set(10,10);
  map.anisotropy = 8;
  const update=landscape(scene,new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.048}),worker)
 const stream=new T.Mesh(new T.PlaneGeometry(121,12,100,12),new T.MeshStandardMaterial({color:0x328c97,transparent:true,opacity:.78,roughness:.18,metalness:.22,side:T.DoubleSide}))
 stream.geometry.rotateX(-Math.PI/2)
 const xyz=stream.geometry.attributes.position
 for(let i=0;i<xyz.count;i++)xyz.setY(i,.026*Math.sin(xyz.getX(i)*3+xyz.getZ(i)*4))
 for(let i=0;i<xyz.count;i++)xyz.setZ(i,xyz.getZ(i)-3*Math.sin(xyz.getX(i)*.048))
 stream.geometry.computeVertexNormals();stream.position.set(road(-1130),waterY,-1130);scene.add(stream)
 for(const id of [0,1,2])for (const side of [-1, 1]) {
    const points = [],
      idx = [];
    for (let z = id?-forks[id-1].from:start-1; z > (id?-forks[id-1].to:end+1); z -= .4) {
      const n = points.length / 3;
      for (const offset of [0.67, 1.14]) {
        const x = branch(z,id) + side * offset;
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
  // Fixed mountain skyline around the perimeter, independent of camera motion.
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
  const rock = batch(stone, 13500);
  const trunk = batch(new T.CylinderGeometry(0.65, 1, 1, 6), 7500);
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
  const foliage = batch(new T.PlaneGeometry(), 22500, true, needles);
  const stalk = batch(new T.ConeGeometry(1, 1, 3), 75000, false);
  const marker = batch(new T.BoxGeometry(), 1200);
  for(let j=0;j<13500;j++){
 const z=start-rand()*(start-end)
 const route=forks.findIndex(f=>-z>f.from&&-z<f.to)+1
 const x=branch(z,rand()<.4?route:0)+(rand()>.5?1:-1)*(4.5+rand()**2*220)
 const {dist}=nearest(x,z)
 if(dist<4.5||Math.abs(z+1130)<8)continue
 const y=surface(x,z),r=.1+rand()**4*Math.min(4,(dist-3.2)*.26)
 const stoneHeight = r * (0.4 + rand()),
      shade = 0.55 + rand() * 0.64,
      yaw = rand() * 6;
    obstacles.add("rock", x, y - 0.08, z, r, stoneHeight, yaw);
    rock(x, y - 0.08, z, r, stoneHeight, r * 0.85, 0x857970, shade, yaw);
    if (
      j < 7500 && y<181+rand()*17 && dist>6 &&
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
    if (j < 12500 && y<204 && dist<36)
      for (let a = 0; a < 6; a++) {
        const xx = x + rand() * 3 - 1.5,
          zz = T.MathUtils.clamp(z + rand() * 3, end + 1, start - 1);
        if (nearest(xx,zz).dist < 3.9) continue;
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
  for (const id of [0,1,2])for (let z = id?-forks[id-1].from-12:90; z > (id?-forks[id-1].to:end+5); z -= id?28:36)
    for (const s of (id?[forks[id-1].side]:[-1,1])) {
      const x = branch(z,id) + s * (id?2.9:3.65),
        y = surface(x, z);
      marker(x, y + 0.39, z, 0.13, 0.98, 0.13, 0xe4d9bc);
      marker(x, y + 0.72, z, 0.14, 0.22, 0.14, 0x292a27);
      marker(x, y + 0.72, z + 0.074, 0.09, 0.115, 0.02, id?0x35e5d3:0xef5821);
    }
  return {sky,update};
}
