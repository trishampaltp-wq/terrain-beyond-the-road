import * as T from "three";
import { sunVector } from "./lighting.ts";
import { hash, nearest, height } from "./terrain.ts";

// Long-range depth pass independent of the close cascades. Use the same
// world coordinates for the terrain, the recessed cliffs and the sky apron.
export function rangeLight(scene: T.Scene) {
  const depth = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
  const target = new T.WebGLRenderTarget(2048, 2048, { depthTexture: depth });
  const camera = new T.OrthographicCamera(-960, 960, 960, -960, 2, 4200);
  const casters = new T.Scene(),
    material = new T.MeshDepthMaterial({
      side: T.DoubleSide,
      colorWrite: false,
    });
  const matrix = new T.Matrix4(),
    origin = new T.Vector3(0, 210, -630),
    last = new T.Vector3();
  const uniforms = {
    ridgeDepth: { value: depth },
    ridgeProjection: { value: matrix },
    ridgeOn: { value: 0 },
  };
  const proxies = new Map<T.Mesh, T.Mesh>();
  let lastCount = -1;
  function draw(renderer: T.WebGLRenderer, z: number) {
    uniforms.ridgeOn.value = 0;
    if (!renderer.shadowMap.enabled || z > 150 || z < -1500) return;
    if (
      last.distanceToSquared(sunVector) > 0.12 ||
      lastCount !== scene.children.length
    ) {
      last.copy(sunVector);
      lastCount = scene.children.length;
      for (const [mesh, proxy] of proxies)
        if (!mesh.parent) {
          casters.remove(proxy);
          proxies.delete(mesh);
        }
      for (const mesh of scene.children) {
        if (
          !(mesh instanceof T.Mesh) ||
          proxies.has(mesh) ||
          !mesh.userData.rangeCaster
        )
          continue;
        const proxy = new T.Mesh(mesh.geometry, material);
        proxies.set(mesh, proxy);
        casters.add(proxy);
      }
      camera.position.copy(origin).addScaledVector(sunVector, 19);
      camera.lookAt(origin);
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      );
      const old = renderer.getRenderTarget(),
        dirty = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false;
      try {
        renderer.setRenderTarget(target);
        renderer.render(casters, camera);
      } finally {
        renderer.setRenderTarget(old);
        renderer.shadowMap.needsUpdate = dirty;
      }
    }
    uniforms.ridgeOn.value = 1;
  }
  return {
    draw,
    uniforms,
    invalidate: () => {
      lastCount = -1;
    },
  };
}
export type RangeLight = ReturnType<typeof rangeLight>;
export const rangeGLSL = `
uniform sampler2D ridgeDepth;
uniform mat4 ridgeProjection;
uniform float ridgeOn;
float rangeVisibility(vec3 p){
 if(ridgeOn<.5)return 1.;
 vec3 uvz=(ridgeProjection*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(uvz.x-.5),abs(uvz.y-.5));
 float weight=(1.-smoothstep(.40,.495,edge))*smoothstep(100.,285.,-p.z)*(1.-smoothstep(1010.,1210.,-p.z));
 if(weight<.001)return 1.;
 float bias=.00071;
 float d=uvz.z-bias;
 float blocker=texture2D(ridgeDepth,uvz.xy).r;
 float radius=clamp(.82+(d-blocker)*14.,.82,3.6)/2048.;
 float lit=0.;
 for(int i=0;i<8;i++){
   float a=float(i)*2.399963;
   vec2 uv=uvz.xy+vec2(cos(a),sin(a))*radius*sqrt((float(i)+.5)/8.);
   lit+=smoothstep(d-.00027,d+.00027,texture2D(ridgeDepth,uv).r);
 }
 return mix(1.,lit*.125,weight);
}
`;

// Weld each projecting buttress into its parent slope. Successive rings
// move outwards and then recede to form a true undercut above the scree.
export function ledges(scene: T.Scene, mat: T.Material) {
  for (const sign of [-1, 1])
    for (let region = 0; region < 5; region++) {
      const pos: number[] = [],
        idx: number[] = [];
      for (let j = 0; j < 130; j++) {
        const seed = j + region * 173 + sign * 3701;
        const x = sign * ((sign < 0 ? 212 : 288) + hash(seed, 1) * 327),
          z = -230 - region * 159 - hash(seed, 2) * 159;
        const y = height(x, z),
          rise = y - height(x - sign * 14, z);
        if ((sign > 0 && nearest(x, z).dist < 22) || rise < 14 || y < 145)
          continue;
        const w = (6 + hash(seed, 3) * 13)*(sign>0?.46:1),
          h = (18 + hash(seed, 4) * 44)*(sign>0?.45:1);
        const base = pos.length / 3;
        const rings = [
          [-1.15, 0.36, 0],
          [-0.47, 0.78, 0.21],
          [-0.32, 0.96, 0.92],
          [0.16, 1, 0.84],
          [0.27, 0.88, 0.47],
          [0.66, 0.48, -0.18],
        ];
        for (const [r, [dy, width, lip]] of rings.entries()) {
          for (let k = 0; k < 9; k++) {
            const a = (k * 2 * Math.PI) / 9,
              radial = w * width * (0.72 + 0.4 * hash(seed, k + 25));
            pos.push(
              x + Math.cos(a) * radial - sign * lip * w,
              y + h * dy + (0.5 - hash(seed, k + 30)) * w * 0.47,
              z + Math.sin(a) * radial,
            );
            if (r) {
              const lo = base + 9 * (r - 1) + k,
                next = base + 9 * (r - 1) + ((k + 1) % 9);
              idx.push(lo, lo + 9, next, next, lo + 9, next + 9);
            }
          }
        }
        const top = base + 45;
        for (let k = 1; k < 8; k++)
          idx.push(top, top + k + 1, top + k, base, base + k, base + k + 1);
      }
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const geo = g.toNonIndexed();
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, mat);
      mesh.userData.rangeCaster = true;
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      g.dispose();
    }
}

export const strataGLSL = `
float rockZone(vec3 p){
return smoothstep(112.,171.,p.y)*smoothstep(185.,259.,abs(p.x))*(1.-smoothstep(745.,840.,abs(p.x)))*
smoothstep(160.,290.,-p.z)*(1.-smoothstep(1010.,1140.,-p.z));
}
vec3 lithology(highp sampler2DArray albedo,vec3 p,vec3 n,float relief){
 vec3 w=pow(abs(n),vec3(4.));w/=max(.001,dot(w,vec3(1.)));
 vec3 q=p*.043;
 float warp=texture(albedo,vec3((p.xz+.31*p.y)*.004,2.)).g;
 q+=.62*warp+.11*sin(q.zxy*1.17);
 vec3 rock=texture(albedo,vec3(q.zy,2.)).rgb*w.x+
 texture(albedo,vec3(q.xz,2.)).rgb*w.y+texture(albedo,vec3(q.xy,2.)).rgb*w.z;
 vec3 b=q.yzx*.79-q.zxy*.43+q*.32;
 rock=mix(rock, texture(albedo,vec3(b.zy,2.)).rgb*w.x+texture(albedo,vec3(b.xz,2.)).rgb*w.y+texture(albedo,vec3(b.xy,2.)).rgb*w.z,clamp(.27+warp,.28,.78));
 vec2 dip=vec2(.41*p.x+.73*p.z,p.y-.19*p.z-.12*p.x);
 float bed=dip.y+7.*sin(.018*dip.x)+4.6*warp+relief;
 float strata=texture(albedo,vec3(dip.x*.0019,bed*.021,2.)).r;
 float streak=texture(albedo,vec3(dip.x*.013,bed*.002,2.)).g;
 float iron=texture(albedo,vec3(dip.x*.005,bed*.052,2.)).r;
 float layer=smoothstep(.17,.52,iron*.47+warp*.54+.055*sin(bed*.49));
 vec3 mineral=mix(vec3(.085,.087,.095),vec3(.37,.287,.21),layer);
 float erosion=smoothstep(.16,.7,warp+.12*relief);
 vec3 coal=mix(mineral,vec3(.19,.177,.165),.42*erosion);
 return coal*(.48+1.23*rock)*(.76+.29*relief)*(.42+1.28*strata+.68*streak);
}
`;
