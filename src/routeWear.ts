import * as T from "three";
import {
  bendZ,
  bendRadius,
  bendX,
  mergeZ,
  branch,
  forks,
  start,
  end,
} from "./terrain.ts";
// One sample per metre, independent of tile LOD and the live rut buffer.
export function routeTable() {
  const data = new Float32Array(2048 * 3 * (forks.length + 2) * 4);
  for (let id = 0; id <= forks.length + 1; id++) {
    if (id === 4) continue; // Signed distance travels with terrain vertices.
    const sample = branch;
    let last = sample(start, id),
      length = 0;
    for (let z = start; z >= end; z--) {
      const x = sample(z, id),
        slope = sample(z + 0.5, id) - sample(z - 0.5, id);
      if (z < start) length += Math.hypot(1, x - last);
      data.set(
        [x, 1 / Math.hypot(1, slope), length, slope],
        4 * (id * 6144 + start - z),
      );
      last = x;
    }
  }
  const map = new T.DataTexture(
    data,
    2048,
    3 * (forks.length + 2),
    T.RGBAFormat,
    T.FloatType,
  );
  map.needsUpdate = true;
  return map;
}
export const wearShader = `
uniform highp sampler2D routeTable;
vec4 routeSample(int i,int id){
 return texelFetch(routeTable,ivec2(i%2048,id*3+i/2048),0);
}
float routeWear(vec2 p,int id,float fade){
 float row=clamp(2200.-p.y,0.,5911.999);
 int i=int(row);
 vec4 a=routeSample(i,id),b=routeSample(i+1,id);
 float t=fract(row);
 vec4 r=mix(a,b,t);
 // Hermite tangents follow increasing station (-Z).
 r.x+=t*(1.-t)*((1.-t)*(a.x-b.x-a.w)+t*(b.x-a.x+b.w));
 float lateral=(p.x-r.x)*r.y;
 float lane=abs(lateral)-.89;
 float station=r.z-lateral*r.w;
 float tread=.5+.5*cos(31.4*station+abs(lane)*12.);
 float width=.23+.023*sin(.81*station)+.018*sin(.28*station);
 return (.18*exp(-lane*lane/.23)+(.22+.064*tread*fade)*(1.-smoothstep(width*.5,width+.07,abs(lane))))*(.93+.07*sin(station*.46));
}
float worn(vec2 p,float fade){
 if(p.y>=${bendZ}.){
   vec2 v=p-vec2(${bendX}.,${bendZ}.);
   float lane=abs(length(v)-${bendRadius}.)-.89;
   float station=atan(v.y,v.x)*${bendRadius}.;
   return .18*exp(-lane*lane/.23)+(.22+.064*fade*cos(station*31.4))*(1.-smoothstep(.115,.30,abs(lane)));
 }
 if(p.y< -3560.){vec2 d=(p+vec2(270.,3560.))/vec2(270.,110.);float lane=length((d-normalize(d))*vec2(270.,110.))-.89;return .28*exp(-lane*lane/.087);}
 float w=routeWear(p,0,fade);
 if(p.x<0.)w=max(w,routeWear(p,5,fade));
 ${forks
   .slice(0, 3)
   .map(
     (f, i) =>
       `if(-p.y>${f.from}. && -p.y<${f.to}.)w=max(w,routeWear(p,${i + 1},fade)*smoothstep(0.,5.,min(-p.y-${f.from}.,${f.to}.+p.y)));`,
   )
   .join("\n")}
 return w;
}`;
