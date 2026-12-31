import { waveGrid, sampling, liquidDepth } from "./waveGrid.ts";
import { spray } from "./waterSpray.ts";
import { contactRadius } from "./lighting.ts";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { road, waterY, surface } from "./terrain.ts";
import { clock, night, sunVector, tyrePositions } from "./lighting.ts";

import { iceBands, iceMargin } from "./surfaces.ts";
// Use one reflection target for widely separated crossings and frozen roads.
export function reflectionSites() {
  return [
    [2082, 16, 3.125],
    [480, 8, 4.93],
    ...iceBands.map(([a, b]) => [-(a + b) / 2, b - a + 3, 0]),
  ].map(([z, length, level]) => {
    const frozen = !level,
      x = road(z),
      y = level || surface(x, z);
    const slope = frozen
      ? (surface(road(z + length / 2), z + length / 2) -
          surface(road(z - length / 2), z - length / 2)) /
        length
      : 0;
    const angle = -Math.PI / 2 + Math.atan(slope);
    const geometry = new T.PlaneGeometry(16, length, 64, Math.ceil(length * 4));
    const pos = geometry.attributes.position,
      depth = new Float32Array(pos.count);
    const point = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const dz = -pos.getY(i),
        wz = z + dz,
        dx = pos.getX(i),
        wx = road(wz) + dx,
        h = surface(wx, wz);
      const edge =
        T.MathUtils.smoothstep(1 - (Math.abs(dz) * 2) / length, 0, 0.24) *
        T.MathUtils.smoothstep(8 - Math.abs(dx), 0, 3);
      depth[i] = frozen
        ? 0.07 * T.MathUtils.smoothstep(iceMargin(wx, wz), -0.32, 0.46)
        : Math.max(0, y - h) * edge;
      point
        .set(wx - x, frozen ? h + 0.018 - y : 0, dz)
        .applyAxisAngle(axis, -angle);
      pos.setXYZ(i, point.x, point.y, point.z);
    }
    geometry.setAttribute("waterDepth", new T.BufferAttribute(depth, 1));
    return { geometry, x, y, z, angle, kind: frozen ? 2 : 1 };
  });
}
const axis = new T.Vector3(1, 0, 0);
export function river(
  scene: T.Scene,
  caustics = { value: 1 },
  renderer?: T.WebGLRenderer,
) {
  const center = road(-1130),
    geo = new T.PlaneGeometry(121, 16, 242, 40);
  const p = geo.attributes.position,
    depth = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) + 3 * Math.sin(x * 0.048);
    p.setY(i, y);
    depth[i] = waterY - surface(center + x, -1130 - y);
  }
  geo.setAttribute("waterDepth", new T.BufferAttribute(depth, 1));
  const plane = new Reflector(geo, {
    textureWidth: 1024,
    textureHeight: 576,
    clipBias: 0.002,
    multisample: 0,
  });
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(center, waterY, -1130);

  const sites = [
    ...reflectionSites(),
    {
      geometry: geo,
      x: center,
      y: waterY,
      z: -1130,
      angle: -Math.PI / 2,
      kind: 0,
    },
  ];
  let site = sites[sites.length - 1];
  const kind = { value: 0 };
  const m = plane.material as T.ShaderMaterial;
  m.transparent = true;
  m.depthWrite = false;
  m.side = T.DoubleSide;
  const rings = Array.from({ length: 16 }, () => new T.Vector3(0, 0, -100));
  const flow = Array.from({ length: 16 }, () => new T.Vector3());
  const bedView = new T.WebGLRenderTarget(640, 360, { type: T.HalfFloatType });
  const bedVP = new T.Matrix4(),
    transmit = { value: 0 };
  const grid = waveGrid();
  for (const location of sites)
    if (location.kind !== 2) grid.shoreline(location);
  const waveField =
    sampling +
    `
uniform vec3 flow[16];
// Height and analytic radial derivative of a damped travelling packet.
vec3 packet(vec2 delta,float age,vec3 motion){
 float d=length(delta),speed=motion.z;
 float k=6.+5.*speed;
 float edge=d-.15-age*(1.25+1.12*speed);
 float amp=(.009+.043*speed)*exp(-1.65*age-4.*edge*edge)*inversesqrt(1.+d);
 float h=amp*cos(k*edge);
 vec2 tilt=delta/max(.04,d)*(amp*k*sin(k*edge)+h*(8.*edge+.5/(1.+d)));
 return vec3(tilt,h);
}
vec3 wake(vec2 delta,vec3 motion,float age){
 float back=-dot(delta,motion.xy);
 if(back<=0.||motion.z<.12)return vec3(0.);
 vec2 flank=vec2(-motion.y,motion.x);
 float side=dot(delta,flank);
 float edge=abs(side)-.35355*back;
 float k=6.+3.*motion.z;
 float env=motion.z*.035*exp(-edge*edge*2.8-back*.26-age*2.)*(1.-smoothstep(.03,.17,age))*smoothstep(0.,.65,back);
 return vec3((sign(side)*flank+.35355*motion.xy)*env*k*sin(k*edge),env*cos(k*edge));
}
`;
  const mirror = { value: 0 },
    waves = { value: 1 };
  Object.assign(m.uniforms, grid.uniforms, {
    clock,
    flow: { value: flow },
    transmit,
    bedView: { value: bedView.texture },
    bedVP: { value: bedVP },
    kind,
    caustics,
    night,
    sunVector: { value: sunVector },
    mirror,
    waves,
    contacts: { value: tyrePositions },
    rings: { value: rings },
  });
  m.vertexShader =
    waveField +
    `
 uniform mat4 textureMatrix;uniform vec3 rings[16];uniform float waves,kind,clock;
 attribute float waterDepth;
 varying float depthM;varying vec3 wp;varying vec4 uvMirror;
 void main(){
 depthM=waterDepth;wp=(modelMatrix*vec4(position,1.)).xyz;
 if(kind<1.5&&waves>.5&&depthM>.012){
 float swell=.007*sin(dot(wp.xz,vec2(1.8,3.4))+clock*2.);
 if(simulated)swell+=elevation(wp.xz);else for(int i=0;i<16;i++){
 float age=clock-rings[i].z;
 if(age<0.||age>1.6)continue;
 vec2 delta=wp.xz-rings[i].xy;
 swell+=packet(delta,age,flow[i]).z;
 if(age<.17)swell+=wake(delta,flow[i],age).z;
 }
 wp.y+=clamp(swell,-.04,.085)*smoothstep(.012,.11,depthM);
 }
 uvMirror=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`;
  m.fragmentShader =
    waveField +
    `
 uniform mat4 bedVP;uniform sampler2D bedView;uniform float transmit;
 varying float depthM;varying vec3 wp;varying vec4 uvMirror;
 uniform float kind,caustics,clock,night,mirror,waves;uniform vec3 contacts[4],sunVector,rings[16];uniform sampler2D tDiffuse;
 void main(){
 vec2 q=wp.xz;float t=clock;
 // Short capillary waves ride longer swells. Filter frequencies below a pixel.
 float current=kind<.5?1.:.29;
 vec2 advect=q-vec2(.53,.08)*t*current;
 float warp=sin(dot(advect,vec2(.84,1.21)))+.5*cos(advect.y*2.7-t*.46);
 float resolved=1.-smoothstep(.018,.096,length(fwidth(q)));
 vec2 slope=current*(vec2(.013,.024)*cos(dot(q,vec2(1.8,3.4))+t*2.)+
 vec2(.027,-.012)*sin(dot(advect,vec2(7.1,-3.2))+warp)+
 resolved*(vec2(-.011,.018)*cos(dot(advect,vec2(-16.,26.))+warp*3.+t*2.1)+
 vec2(.008,.014)*sin(dot(q,vec2(31.,49.))+warp*4.-t*3.7)));
 float foam=0.;
 if(simulated){
 vec2 x=vec2(cell,0.),z=x.yx;
 vec2 gradient=vec2(elevation(q-x)-elevation(q+x),elevation(q-z)-elevation(q+z))/(2.*cell);
 slope+=gradient;
 foam=smoothstep(.09,.43,length(gradient))*(.73+.24*sin(q.x*47.+q.y*35.+t*7.));
 }else for(int i=0;i<16;i++){
 float age=t-rings[i].z;if(age<0.||age>2.)continue;
 vec2 delta=q-rings[i].xy;
 vec3 wave=packet(delta,age,flow[i]);
 if(age<.17)wave+=wake(delta,flow[i],age);
 slope+=wave.xy;
 foam+=max(0.,wave.z)*12.*(.63+.24*sin(q.x*43.+q.y*25.+t*5.)+.21*cos(q.y*47.-t*9.));
 }
 if(kind>1.5)slope=.006*vec2(sin(q.x*37.),cos(q.y*29.));else if(kind>.5)slope*=.52;
 // Depth gradients deflect the current around the bank and shallow stones.
 vec2 bedSlope=vec2(dFdx(depthM),dFdy(depthM));
 vec2 sx=dFdx(q),sy=dFdy(q);
 float det=sx.x*sy.y-sx.y*sy.x;
 vec2 bank=vec2(sy.y*bedSlope.x-sx.y*bedSlope.y,sx.x*bedSlope.y-sy.x*bedSlope.x)*sign(det)/max(.000001,abs(det));
 float eddy=smoothstep(.04,.42,length(bank))*(1.-smoothstep(.04,.39,depthM))*(1.-step(.5,kind));
 float swirl=sin(dot(advect,vec2(13.,8.))+warp*2.+depthM*22.);
 slope+=clamp(bank,vec2(-1.),vec2(1.))*.11*eddy*swirl*resolved;
 vec3 n=normalize(vec3(slope.x*waves,1.,slope.y*waves));
 vec3 v=normalize(cameraPosition-wp);
 float fresnel=.025+.975*pow(1.-clamp(dot(v,n),0.,1.),5.);
 vec3 env=vec3(.26,.31,.34)*(1.-night*.91);
 if(mirror>0.){
 vec2 uv=uvMirror.xy/uvMirror.w+n.xz*(.021+.019*fresnel);
 vec2 radius=vec2(.00045+.0023*min(1.,length(slope)*7.+eddy*.38));
 vec3 reflected=texture2D(tDiffuse,clamp(uv,.003,.997)).rgb*.5;
 reflected+=.25*(texture2D(tDiffuse,clamp(uv+radius,.003,.997)).rgb+texture2D(tDiffuse,clamp(uv-radius,.003,.997)).rgb);
 float edge=smoothstep(0.,.035,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 env=mix(env,reflected,mirror*edge);
 }
 vec3 bed=mix(vec3(.126,.114,.082),vec3(.031,.068,.062),smoothstep(.02,.42,depthM))*(1.-night*.89);
 float glint=smoothstep(.0,.14,sunVector.y)*pow(max(dot(reflect(-v,n),normalize(sunVector)),0.),190.)*(.025+.975*pow(1.-max(0.,dot(v,normalize(v+normalize(sunVector)))),5.))*22.;
 float sheen=mirror*smoothstep(.0,.13,depthM)*(1.-smoothstep(.1,.93,dot(v,n)));
 float weight=mix(fresnel,1.,.12*sheen);
 if(kind>.5){
 float ice=step(1.5,kind);
 float network=sin(9.*q.x+sin(q.y*4.+t))+cos(7.*q.y+sin(q.x*5.-t));
 bed=mix(vec3(.23,.13,.065)*(1.+caustics*.55*pow(max(0.,1.-abs(network)),6.)),vec3(.40,.53,.62),ice)*(1.-night*.94);
 weight=mix(weight,max(weight,.16+.32*mirror),ice);
 }
 if(transmit>0.&&kind<1.5&&depthM>0.){
 bool submerged=v.y<0.;
 vec3 bent=refract(-v,submerged?-n:n,submerged?1.333:.75019);
 if(dot(bent,bent)<.001)weight=1.;
 else{
 vec4 projected=bedVP*vec4(wp+bent*depthM/max(.18,abs(bent.y)),1.);
 vec2 st=.5+.5*projected.xy/max(.001,projected.w);
 float mask=smoothstep(0.,.04,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
 vec3 through=texture2D(bedView,clamp(st,.001,.999)).rgb;
 float pathM=max(0.,depthM)/max(.32,abs(bent.y));
 vec3 attenuation=exp(-pathM*mix(vec3(2.24,1.26,1.57),vec3(2.1,2.8,3.6),step(.5,kind)));
 bed=mix(bed,through,transmit*mask*attenuation);
 if(submerged)weight=.025+.975*pow(1.-clamp(dot(-v,n),0.,1.),5.);
 }
 }
 float iceFilm=.32*mirror;
 if(kind>1.5)for(int i=0;i<4;i++)iceFilm*=smoothstep(.15,1.1,distance(q,contacts[i].xz));
 gl_FragColor=vec4(mix(bed,env,weight)+vec3(1.6,1.45,1.19)*glint*(1.-night),
 smoothstep(.001,kind>.5?.058:.078,depthM)*(kind>1.5?iceFilm:min(1.,.21+max(0.,depthM)*1.32+weight)));
 float wash=.5+.5*sin(14.*q.y+sin(q.x*6.-t*2.)*2.+t*1.4);
 float shore=smoothstep(.006,.033,depthM)*(1.-smoothstep(.036,.115,depthM));
 float crest=waves*min(.87,foam*.51+eddy*.18*smoothstep(.53,.99,swirl)+shore*.065*smoothstep(.42,.95,wash))*step(kind,1.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.57,.61,.58)*(1.-.85*night),crest);
 gl_FragColor.a=max(gl_FragColor.a,crest*smoothstep(.005,.06,depthM));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
  const render = plane.onBeforeRender.bind(plane);
  let lastReflection = -1,
    lastBed = -1;
  plane.onBeforeRender = (...args) => {
    transmit.value = 0;
    if (args[2].userData.mirror) return;
    const eye = args[2].position;
    const distance = Math.hypot(
      Math.max(0, Math.abs(eye.x - site.x) - (site.kind ? 8 : 60)),
      eye.z - site.z,
      eye.y - site.y,
    );
    mirror.value = settings.reflect
      ? 1 - T.MathUtils.smoothstep(distance, 48, 95)
      : 0;
    const nearWater = site.kind !== 2 && settings.reflect && distance < 32;
    if (nearWater)
      transmit.value = 1 - T.MathUtils.smoothstep(distance, 20, 32);
    const refreshBed =
      nearWater &&
      (lastBed < 0 || clock.value - lastBed >= 1 / settings.refreshRate);
    if (refreshBed) {
      lastBed = clock.value;
      const [renderer, world, camera] = args;
      const old = renderer.getRenderTarget(),
        auto = renderer.shadowMap.autoUpdate,
        needs = renderer.shadowMap.needsUpdate;
      try {
        plane.visible = false;
        renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
        bedVP.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        );
        renderer.setRenderTarget(bedView);
        renderer.render(world, camera);
        transmit.value = 1 - T.MathUtils.smoothstep(distance, 20, 32);
      } finally {
        plane.visible = true;
        renderer.setRenderTarget(old);
        renderer.shadowMap.autoUpdate = auto;
        renderer.shadowMap.needsUpdate = needs;
      }
    }
    if (
      mirror.value &&
      (lastReflection < 0 ||
        (!refreshBed && clock.value - lastReflection >= 1 / 65))
    ) {
      render(...args);
      lastReflection = clock.value;
    }
  };
  scene.add(plane);
  const drops = spray(scene),
    previous = tyrePositions.map(() => new T.Vector3()),
    wet = [false, false, false, false],
    pulse = [-1, -1, -1, -1];
  let lastTime = -1;
  let next = 0;
  const settings = {
    reflect: true,
    refreshRate: 30,
    particles: true,
    ripples: true,
    update(speed: number, z = -1130, tyres?: { omega: number }[]) {
      const nearest = sites.reduce((a, b) =>
        Math.abs(a.z - z) < Math.abs(b.z - z) ? a : b,
      );
      if (nearest !== site) {
        site = nearest;
        kind.value = site.kind;
        plane.geometry = site.geometry;
        plane.position.set(site.x, site.y, site.z);
        plane.rotation.x = site.angle;
        lastBed = lastReflection = -1;
      }
      plane.visible = Math.abs(site.z - z) < 160;

      const dt = clock.value - lastTime;
      lastTime = clock.value;
      waves.value = Number(settings.ripples);
      drops.step(
        Math.max(0, dt),
        site.y,
        settings.particles && settings.ripples && site.kind !== 2,
      );
      for (const [i, w] of tyrePositions.entries()) {
        const prev = previous[i],
          dx = w.x - prev.x,
          dz = w.z - prev.z;
        prev.copy(w);

        const depth = Math.min(
          liquidDepth(site, w.x, w.z),
          site.y + contactRadius.value - w.y,
        );
        const peripheral =
          Math.abs(tyres?.[i]?.omega ?? 0) * contactRadius.value;
        const speedAtWheel = Math.max(
          Math.abs(speed),
          Math.min(22, peripheral),
        );
        const dir = grid.directions[i].set(dx, dz).normalize();
        const entry = !wet[i];
        wet[i] = depth > 0.005;
        const strength =
          wet[i] && speedAtWheel > 0.22
            ? Math.min(1, speedAtWheel / 12) *
              Math.min(1, Math.sqrt(depth * 12))
            : 0;
        grid.pushes[i].set(
          w.x,
          w.z,
          strength,
          entry || grid.pushes[i].w === 64 ? 64 : 19,
        );
        if (
          !wet[i] ||
          !settings.ripples ||
          speedAtWheel < 0.22 ||
          (!entry && clock.value - pulse[i] < 0.085)
        )
          continue;
        pulse[i] = clock.value;
        const index = next++ % rings.length;
        rings[index].set(w.x, w.z, clock.value);
        flow[index].set(dir.x, dir.y, strength);
        if (speedAtWheel > 1 && dt > 0 && dt < 0.25 && Math.hypot(dx, dz) < 5)
          if (settings.particles)
            drops.emit(
              w.x,
              site.y,
              w.z,
              dx / dt,
              dz / dt,
              speedAtWheel,
              depth,
              entry,
            );
      }
      grid.step(renderer, site, dt, settings.ripples && plane.visible);
    },
  };
  return settings;
}
