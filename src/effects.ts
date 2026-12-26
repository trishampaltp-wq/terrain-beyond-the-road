import * as T from "three";
import { sunVector, night, clock } from "./lighting.ts";
export function pipeline(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 0,
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const settings = { ao: true, mist: true, bloom: hdr };
  const pixel = new T.Vector2(),
    size = new T.Vector2(),
    flags = new T.Vector3();
  const final = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: target.texture },
      depthTex: { value: target.depthTexture },
      pixel: { value: pixel },
      world: { value: camera.matrixWorld },
      invP: { value: camera.projectionMatrixInverse },
      sunVector: { value: sunVector },
      night,
      clock,
      flags: { value: flags },
    },
    vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D image,depthTex;uniform vec2 pixel;
 uniform vec3 sunVector,flags;uniform mat4 world,invP;uniform float night,clock;
 vec3 pointAt(vec2 st){
 vec4 p=invP*vec4(st*2.-1.,texture2D(depthTex,st).r*2.-1.,1.);
 return p.xyz/p.w;
 }
 void main(){
 vec3 c=texture2D(image,coord).rgb;
 // Filter luminance edges after resolving HDR, without multisampling every render target.
 vec3 nw=texture2D(image,coord-pixel*.5).rgb;
 vec3 se=texture2D(image,coord+pixel*.5).rgb;
 vec3 sw=texture2D(image,coord+pixel*vec2(-.5,.5)).rgb;
 vec3 ne=texture2D(image,coord+pixel*vec2(.5,-.5)).rgb;
 vec3 lum=vec3(.299,.587,.114);
 vec2 slope=vec2(dot(se+sw-nw-ne,lum),dot(nw+sw-ne-se,lum));
 float contrast=length(slope);
 if(contrast>max(.045,dot(c,lum)*.17)){
 vec2 dir=.65*pixel*slope/contrast;
 c=mix(c,.5*(texture2D(image,coord-dir).rgb+texture2D(image,coord+dir).rgb),.63);
 }
 vec3 p=pointAt(coord);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 float dist=max(.05,-p.z);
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
 if(flags.y>.5&&dist<1500.){
 vec3 ray=normalize(mat3(world)*p),origin=world[3].xyz;
 float fog=0.,span=min(length(p),260.);
 for(int i=0;i<6;i++){
 vec3 q=origin+ray*(float(i)+.5)*span/6.;
 float wisps=.59+.16*sin(q.x*.041+q.z*.052+clock*.063)+.13*sin(q.z*.088-q.y*.11-clock*.09);
 fog+=wisps*exp(-max(0.,q.y-origin.y+8.)*.048);
 }
 float forward=pow(max(dot(ray,normalize(sunVector)),0.),6.);
 vec3 haze=mix(vec3(.48,.58,.64)+forward*vec3(1.,.78,.42),vec3(.022,.038,.073),night);
 c=mix(c,haze,(1.-exp(-span*fog*.00032))*(1.-smoothstep(400.,1050.,dist)));
 }
 if(flags.z>.5){
 vec3 glow=vec3(0.);vec2 dir=vec2(1.,0.);
 for(int i=0;i<10;i++){
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 vec3 bright=texture2D(image,coord+dir*pixel*(1.+float(i)*1.42)).rgb;
 glow+=max(bright-vec3(1.25),vec3(0.))*(1.-.08*float(i));
 }
 c+=glow*.019;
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
    render() {
      flags.set(+settings.ao, +settings.mist, +(settings.bloom && hdr));
      if (!flags.lengthSq()) {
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
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(final, screen);
    },
  };
}
