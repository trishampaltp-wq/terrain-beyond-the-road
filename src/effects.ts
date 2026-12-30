import { temporal } from "./resolve.ts";
import * as T from "three";
import { sunVector, night, clock } from "./lighting.ts";
export function pipeline(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: hdr ? 2 : 0,
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const resolve = temporal(renderer, camera, target);
  const settings = {
    temporal: false,
    focus: false,
    ao: true,
    grade: true,
    motion: true,
    mist: true,
    bloom: hdr,
  };
  const pixel = new T.Vector2(),
    size = new T.Vector2(),
    flags = new T.Vector3();
  const final = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const viewRotation = new T.Matrix3();
  const lamps = scene.children
    .filter((o): o is T.SpotLight => o instanceof T.SpotLight)
    .slice(0, 2);
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      focus: { value: false },
      sunDepth: { value: null as T.Texture | null },
      sunMatrix: { value: new T.Matrix4() },
      lit: { value: false },
      lampPos: { value: lamps.map((l) => l.position) },
      lampDir: { value: lamps.map(() => new T.Vector3()) },
      power: { value: 0 },
      travel: { value: new T.Vector3() },
      carCenter: { value: new T.Vector3() },
      projection: { value: camera.projectionMatrix },
      image: { value: target.texture },
      depthTex: { value: target.depthTexture },
      pixel: { value: pixel },
      world: { value: camera.matrixWorld },
      invP: { value: camera.projectionMatrixInverse },
      sunVector: { value: sunVector },
      night,
      clock,
      grade: { value: true },
      flags: { value: flags },
    },
    vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 #include <packing>
 uniform bool grade, focus;uniform vec3 travel,carCenter; uniform mat4 projection;
 uniform sampler2D sunDepth;uniform mat4 sunMatrix;uniform bool lit; uniform vec3 lampPos[2],lampDir[2]; uniform float power;
 varying vec2 coord;
 uniform sampler2D image,depthTex;uniform vec2 pixel;
 uniform vec3 sunVector,flags;uniform mat4 world,invP;uniform float night,clock;
 vec3 pointAt(vec2 st){
 vec4 p=invP*vec4(st*2.-1.,texture2D(depthTex,st).r*2.-1.,1.);
 return p.xyz/p.w;
 }
 void main(){
 vec3 c=texture2D(image,coord).rgb;
 // Filter remaining high-contrast edges after HDR resolve.
 vec3 nw=texture2D(image,coord-pixel*.5).rgb;
 vec3 se=texture2D(image,coord+pixel*.5).rgb;
 vec3 sw=texture2D(image,coord+pixel*vec2(-.5,.5)).rgb;
 vec3 ne=texture2D(image,coord+pixel*vec2(.5,-.5)).rgb;
 vec3 lum=vec3(.299,.587,.114);
 vec2 slope=vec2(dot(se+sw-nw-ne,lum),dot(nw+sw-ne-se,lum));
 float contrast=length(slope);
 if(contrast>max(.045,dot(c,lum)*.17)){
 vec2 dir=.82*pixel*slope/contrast;
 c=mix(c,.5*(texture2D(image,coord-dir).rgb+texture2D(image,coord+dir).rgb),.63);
 }
 vec3 p=pointAt(coord);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 float dist=max(.05,-p.z);
 if(focus){
 float focal=max(1.,distance(world[3].xyz,carCenter));
 float blur=5.*smoothstep(.12,1.,abs(dist-focal)/dist);
 vec3 sum=c;float total=1.;
 for(int j=0;j<12;j++){
 float theta=float(j)*2.4;
 vec2 q=coord+vec2(cos(theta),sin(theta))*pixel*blur*sqrt(float(j+1)/12.);
 float weight=1.-smoothstep(.09,.38,abs(pointAt(q).z-p.z)/dist);
 sum+=weight*texture2D(image,q).rgb;total+=weight;
 }
 c=sum/total;
 }
 // Integrate a short shutter along projected chassis velocity. Reject silhouettes.
 if(dot(travel,travel)>0. && dist<180. && distance((world*vec4(p,1.)).xyz,carCenter)>3.55){
 vec4 earlier=projection*vec4(p+travel,1.);
 vec2 shift=(earlier.xy/max(.01,earlier.w)*.5+.5-coord)/pixel;
 float radius=length(shift);
 if(radius>1.){
 vec2 tap=shift*pixel*min(1.,24./radius)/6.;
 vec3 sum=c*2.;float weights=2.;
 for(int i=-3;i<=3;i++){
 if(i==0)continue;
 vec2 st=coord+float(i)*tap;
 float w=(1.-.14*abs(float(i)))*(1.-smoothstep(.04,.18,abs(pointAt(st).z-p.z)/dist));
 sum+=texture2D(image,st).rgb*w;weights+=w;
 }
 c=sum/weights;
 }
 }
 if(flags.x>.5&&dist<80.){
 float sum=0.;
 vec2 disk=vec2(.8,.6);
 for(int i=0;i<12;i++){
 disk=mat2(-.737,.676,-.676,-.737)*disk;
 vec3 delta=pointAt(coord+disk*pixel*min(42.,.37/(dist*pixel.y))*(.14+.077*float(i)))-p;
 float d=length(delta);
 sum+=max(dot(normal,delta)/max(.0001,d)-.08,0.)*(1.-smoothstep(.1,.85,d));
 }
 c*=1.-min(.52,sum*.122)*(1.-smoothstep(40.,80.,dist));
 }
 if(flags.y>.5){
 vec3 ray=normalize(mat3(world)*p),origin=world[3].xyz;
 float steps=clamp(ceil(length(p)*.6),4.,20.);
 float stepM=min(length(p),40.)/steps;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 float shafts=0.,beams=0.;
 if(lit||power>0.)for(int i=0;i<20;i++){
 if(float(i)>=steps)break;
 vec3 samplePos=origin+ray*(float(i)+jitter)*stepM;
 if(lit){
 vec3 uvz=(sunMatrix*vec4(samplePos,1.)).xyz;
 float margin=max(abs(uvz.x-.5),abs(uvz.y-.5));
 if(margin<.5 && uvz.z>0. && uvz.z<1.){
 float blocker=unpackRGBAToDepth(texture2D(sunDepth,uvz.xy));
 float density=.82+.18*sin(dot(samplePos,vec3(.13,.37,.27))+clock*.11);
 shafts+=density*step(uvz.z-.0002,blocker)*(1.-smoothstep(.36,.5,margin));
 }
 }
 if(power>0.)for(int j=0;j<2;j++){
 vec3 delta=samplePos-lampPos[j];
 float along=dot(delta,lampDir[j]);
 float radius=.12+max(0.,along)*(power>.7?.29:.45);
 beams+=smoothstep(0.,1.,along)*(1.-smoothstep(.15,1.,length(delta-along*lampDir[j])/radius))/(1.+.035*along*along);
 }
 }
 float fog=0.,span=min(length(p),260.);
 for(int i=0;i<6;i++){
 vec3 q=origin+ray*(float(i)+.5)*span/6.;
 float wisps=.59+.16*sin(q.x*.041+q.z*.052+clock*.063)+.13*sin(q.z*.088-q.y*.11-clock*.09);
 fog+=wisps*exp(-max(0.,q.y-origin.y+8.)*.048);
 }
 float twilight=1.-smoothstep(.02,.45,abs(normalize(sunVector).y));
 float forward=pow(max(dot(ray,normalize(sunVector)),0.),6.);
 vec3 haze=mix(mix(vec3(.42,.54,.67),vec3(.57,.48,.43),twilight)+forward*mix(vec3(.81,.85,.92),vec3(1.,.61,.29),twilight),vec3(.022,.038,.073),night);
 c=mix(c,haze,(1.-exp(-span*fog*.00032))*(1.-smoothstep(400.,1050.,dist)));
 c+=stepM*(shafts*(.00085+.004*forward)*(1.-night)*vec3(1.,.84,.59)+beams*.042*power*mix(vec3(1.,.78,.49),vec3(.92,.96,1.),power));
 }
 if(flags.z>.5){
 vec3 glow=vec3(0.);vec2 dir=vec2(1.,0.);
 for(int i=0;i<10;i++){
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 vec3 bright=texture2D(image,coord+dir*pixel*(1.+float(i)*1.42)).rgb;
 // Soft threshold on peak luminance retains the colour of saturated lamps.
 float peak=max(bright.r,max(bright.g,bright.b));
 float shoulder=clamp(peak-.85,0.,.8);
 float luminous=max(peak-1.25,shoulder*shoulder*.625);
 glow+=bright*(luminous/max(.001,peak))*(1.-.08*float(i));
 }
 c+=glow*.014;
 }
 if(grade){
   float zone=world[3].z;
   float dry=smoothstep(100.,345.,zone), snow=smoothstep(0.,185.,-zone-2540.);
   float lum=dot(c,vec3(.2126,.7152,.0722));
   vec3 balance=mix(vec3(1.012,1.,.985),vec3(1.06,1.004,.94),dry);
   balance=mix(balance,vec3(.955,1.,1.046),snow);
   c=mix(vec3(lum),c,.953)*mix(balance,vec3(1.),night);
   c*=1.+.055*(smoothstep(.045,.62,lum)-.42);
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  final.add(quad);
  let allocated = false;
  return {
    hdr,
    settings,
    antialias(samples: number) {
      const n = hdr ? Math.min(samples, renderer.capabilities.maxSamples) : 0;
      if (n !== target.samples) {
        target.dispose();
        target.samples = n;
        allocated = false;
      }
    },
    render(
      light: T.DirectionalLight,
      velocity: { x: number; y: number; z: number },
      body: T.Object3D,
      view: number,
    ) {
      flags.set(+settings.ao, +settings.mist, +(settings.bloom && hdr));
      const u = mat.uniforms,
        v = u.travel.value.copy(velocity);
      v.multiplyScalar(
        settings.motion ? 0.024 * T.MathUtils.smoothstep(v.length(), 2, 11) : 0,
      );
      u.carCenter.value.copy(body.position);
      const taa = hdr && settings.temporal;
      if (!taa) resolve.reset();
      u.grade.value = settings.grade;
      u.focus.value = settings.focus;
      if (
        !settings.grade &&
        !settings.focus &&
        !taa &&
        !flags.lengthSq() &&
        !v.lengthSq()
      ) {
        if (allocated) {
          target.dispose();
          allocated = false;
        }
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      pixel.set(1 / size.x, 1 / size.y);
      target.setSize(size.x, size.y);
      allocated = true;
      if (taa) resolve.begin(size.x, size.y);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      u.image.value = taa ? resolve.end(body, view) : target.texture;
      renderer.setRenderTarget(null);
      v.applyMatrix3(viewRotation.setFromMatrix4(camera.matrixWorldInverse));
      u.sunDepth.value = light.shadow.map?.texture ?? null;
      u.sunMatrix.value.copy(light.shadow.matrix);
      u.lit.value =
        renderer.shadowMap.enabled && !!u.sunDepth.value && night.value < 0.99;
      u.power.value = lamps.length === 2 ? lamps[0].intensity / 415 : 0;
      lamps.forEach((l, i) =>
        u.lampDir.value[i]
          .subVectors(l.target.position, l.position)
          .normalize(),
      );
      renderer.render(final, screen);
    },
  };
}
