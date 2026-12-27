import * as T from "three";
import { road, surface } from "./terrain.ts";
type Site = { x: number; y: number; z: number; kind: number };
export function liquidDepth(site: Site, x: number, z: number) {
  const dz = z - site.z,
    dx = x - site.x;
  if (site.kind === 2) return 0;
  if (
    site.kind === 0
      ? Math.abs(dx) >= 60.5 || Math.abs(dz + 3 * Math.sin(dx * 0.048)) >= 8
      : Math.abs(dz) >= (site.z === 480 ? 4 : 8) || Math.abs(x - road(z)) >= 8
  )
    return 0;
  return Math.max(0, site.y - surface(x, z));
}
export const sampling = `
uniform sampler2D heightField;
uniform vec4 domain;
uniform float cell;
uniform bool simulated;
float elevation(vec2 p){return texture2D(heightField,(p-domain.xy)/domain.zw+.5).r;}
`;
export function waveGrid() {
  const pushes = Array.from({ length: 4 }, () => new T.Vector4()),
    directions = pushes.map(() => new T.Vector2());
  const domain = { value: new T.Vector4() },
    cell = { value: 0.1 },
    simulated = { value: false },
    heightField = { value: null as T.Texture | null };
  const uniforms = { domain, cell, simulated, heightField };
  const mask = { value: null as T.DataTexture | null };
  const masks = new Map<Site, T.DataTexture>();
  const pass = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      mask,
      pushes: { value: pushes },
      directions: { value: directions },
    },
    vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
uniform vec4 domain,pushes[4];uniform vec2 directions[4];
uniform float cell;uniform sampler2D mask,heightField;
void main(){
 vec2 uv=gl_FragCoord.xy*cell/domain.zw;
 float wet=texture2D(mask,uv).r;
 if(wet==0.){gl_FragColor=vec4(0.);return;}
 vec2 state=texture2D(heightField,uv).rg;
 vec2 dx=vec2(cell/domain.z,0.),dz=vec2(0.,cell/domain.w);
 float lap=texture2D(heightField,uv+dx).r+texture2D(heightField,uv-dx).r+
 texture2D(heightField,uv+dz).r+texture2D(heightField,uv-dz).r-4.*state.x;
 vec2 pos=domain.xy+(uv-.5)*domain.zw;
 float force=0.;
 for(int i=0;i<4;i++){
 vec4 hit=pushes[i];if(hit.z<=0.)continue;
 vec2 offset=pos-hit.xy;
 float d2=dot(offset,offset);
 if(d2>22.)continue;
 float k=4.+5.*hit.z;
 // A compact pressure dip, outward annulus and trailing Kelvin arms.
 float radial=(d2*17.-1.)*exp(-16.*d2);
 float aft=-dot(offset,directions[i]);
 float wing=abs(dot(offset,vec2(-directions[i].y,directions[i].x)))-.353553*aft;
 float wake=smoothstep(.0,.5,aft)*exp(-wing*wing*7.-max(0.,aft)*.83)*cos(k*wing);
 force+=hit.z*(hit.w*radial+3.2*wake);
 }
 const float dt=1./60.;
 float v=state.y+dt*(6.25*lap/(cell*cell)-3.5*state.x+force);
 v*=.978*mix(.78,1.,wet);
 gl_FragColor=vec4(clamp(state.x+v*dt,-.11,.11),clamp(v,-2.,2.),0.,1.);
}`,
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  function buffer() {
    return new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      format: T.RGFormat,
      depthBuffer: false,
    });
  }
  let front = buffer(),
    back = buffer(),
    active: Site | undefined,
    acc = 0,
    remaining = 0;
  function shoreline(site: Site) {
    const w = site.kind ? 320 : 768,
      h = site.kind ? 192 : 144,
      step = site.kind ? 0.1 : 1 / 6;
    let shore = masks.get(site);
    if (!shore) {
      // Sample the static shoreline once, at a coarser resolution than the waves.
      const wMask = w / 2,
        hMask = h / 2;
      const data = new Uint8Array(wMask * hMask);
      for (let j = 0; j < hMask; j++)
        for (let i = 0; i < wMask; i++) {
          const x = site.x + (2 * i + 1 - w / 2) * step,
            z = site.z + (2 * j + 1 - h / 2) * step;
          data[j * wMask + i] = Math.min(255, liquidDepth(site, x, z) * 6000);
        }
      shore = new T.DataTexture(data, wMask, hMask, T.RedFormat);
      shore.magFilter = T.LinearFilter;
      shore.needsUpdate = true;
      masks.set(site, shore);
    }

    return shore;
  }
  return {
    shoreline,
    uniforms,
    pushes,
    directions,
    step(
      renderer: T.WebGLRenderer | undefined,
      site: Site,
      dt: number,
      enabled: boolean,
    ) {
      simulated.value = false;
      if (
        !renderer ||
        !enabled ||
        site.kind === 2 ||
        !renderer.extensions.has("EXT_color_buffer_float")
      ) {
        active = undefined;
        return;
      }
      if (active !== site) remaining = 0;
      if (pushes.some((v) => v.z > 0)) remaining = 4;
      else remaining -= dt;
      if (remaining <= 0) {
        active = undefined;
        return;
      }
      const target = renderer.getRenderTarget();
      try {
        if (active !== site) {
          active = site;
          acc = 1 / 60;
          const w = site.kind ? 320 : 768,
            h = site.kind ? 192 : 144;
          const step = (cell.value = site.kind ? 0.1 : 1 / 6);
          domain.value.set(site.x, site.z, w * step, h * step);
          const shore = shoreline(site);
          mask.value = shore;
          for (const b of [front, back]) {
            b.setSize(w, h);
            renderer.setRenderTarget(b);
            const gl = renderer.getContext() as WebGL2RenderingContext;
            gl.clearBufferfv(gl.COLOR, 0, new Float32Array(4));
          }
          heightField.value = front.texture;
        }
        acc += Math.min(0.067, Math.max(0, dt));
        while (acc >= 1 / 60) {
          renderer.setRenderTarget(back);
          renderer.render(pass, camera);
          [front, back] = [back, front];
          heightField.value = front.texture;
          acc -= 1 / 60;
          for (const push of pushes) push.w = 19;
        }
        simulated.value = true;
      } finally {
        renderer.setRenderTarget(target);
      }
    },
  };
}
