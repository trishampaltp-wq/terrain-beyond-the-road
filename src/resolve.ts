import * as T from "three";

// Store linear view distance in alpha so depth tests remain useful at long range.
export function temporal(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  input: T.WebGLRenderTarget,
) {
  const buffers = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
      }),
  );
  const u = {
    frame: { value: input.texture },
    zMap: { value: input.depthTexture },
    past: { value: buffers[0].texture },
    inverseVP: { value: new T.Matrix4() },
    priorVP: { value: new T.Matrix4() },
    bodyToLast: { value: new T.Matrix4() },
    originCar: { value: new T.Vector3() },
    stepUV: { value: new T.Vector2() },
    offsetUV: { value: new T.Vector2() },
    valid: { value: false },
  };
  const shader = new T.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 st;
 uniform mat4 inverseVP,priorVP,bodyToLast;
 uniform vec3 originCar;
 uniform vec2 stepUV,offsetUV;
 uniform sampler2D frame,zMap,past;
 uniform bool valid;
 void main(){
 vec2 q=st-offsetUV;
 vec3 c=texture2D(frame,q).rgb;
 float z=texture2D(zMap,q).r;
 vec4 w=inverseVP*vec4(st*2.-1.,z*2.-1.,1.);
 float depth=1./max(.0001,w.w);
 w/=w.w;
 bool body=distance(w.xyz,originCar)<3.5;
 vec4 prev=priorVP*(body?bodyToLast*w:w);
 vec2 uv=.5+.5*prev.xy/max(.001,prev.w);
 vec4 old=texture2D(past,uv);
 vec3 a=texture2D(frame,q+vec2(stepUV.x,0.)).rgb;
 vec3 b=texture2D(frame,q-vec2(stepUV.x,0.)).rgb;
 vec3 d=texture2D(frame,q+vec2(0.,stepUV.y)).rgb;
 vec3 e=texture2D(frame,q-vec2(0.,stepUV.y)).rgb;
 vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
 float confidence=0.;
 if(valid && prev.w>0. && all(lessThan(abs(uv-.5),vec2(.4999)))){
 float err=abs(old.a-prev.w)/max(1.,prev.w);
 confidence=(body?.42:.83)*(1.-smoothstep(.003,.026,err))*(1.-.68*smoothstep(2.,25.,length((uv-st)/stepUV)));
 }
 vec3 resolved=mix(c,clamp(old.rgb,lo,hi),confidence);
 gl_FragColor=vec4(clamp(resolved+.105*(c-.25*(a+b+d+e)),lo,hi),depth);
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  const lastBody = new T.Matrix4(),
    inverseBody = new T.Matrix4(),
    vp = new T.Matrix4();
  let index = 0,
    mode = -1,
    live = false;
  return {
    reset() {
      if (live) buffers.forEach((b) => b.dispose());
      live = false;
      mode = -1;
      index = 0;
    },
    begin(width: number, height: number) {
      const p = camera.projectionMatrix.elements;
      u.stepUV.value.set(1 / width, 1 / height);
      u.offsetUV.value.set(
        (index % 2 ? 0.25 : -0.25) / width,
        [-0.375, 0.125, 0.375, -0.125][index % 4] / height,
      );
      p[8] += 2 * u.offsetUV.value.x;
      p[9] += 2 * u.offsetUV.value.y;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    },
    end(body: T.Object3D, view: number) {
      const p = camera.projectionMatrix.elements;
      p[8] -= 2 * u.offsetUV.value.x;
      p[9] -= 2 * u.offsetUV.value.y;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const src = buffers[index % 2],
        dest = buffers[1 - (index % 2)];
      u.valid.value =
        live &&
        mode === view &&
        src.width === input.width &&
        src.height === input.height &&
        u.originCar.value.distanceToSquared(body.position) < 25;
      mode = view;
      live = true;
      dest.setSize(input.width, input.height);
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      u.inverseVP.value.copy(vp).invert();
      u.originCar.value.copy(body.position);
      u.bodyToLast.value.multiplyMatrices(
        lastBody,
        inverseBody.copy(body.matrixWorld).invert(),
      );
      u.past.value = src.texture;
      renderer.setRenderTarget(dest);
      renderer.render(quad, camera);
      lastBody.copy(body.matrixWorld);
      u.priorVP.value.copy(vp);
      index++;
      return dest.texture;
    },
  };
}
