import { type RangeLight, rangeGLSL } from "./rangeLight.ts";
import { fractureShader } from "./geology.ts";
import * as T from "three";
import { noise, size, start, end } from "./terrain.ts";
import { sunVector, night, dusk } from "./lighting.ts";

// A world-fixed apron outside the driveable rectangle, with a steep inner escarpment
// and a second, higher watershed. Never displace the collision height field.
export function alpine(
  scene: T.Scene,
  geology: T.Texture,
  rock: T.Texture,
  range?: RangeLight,
) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...range?.uniforms,
      solar: { value: sunVector },
      night,
      dusk,
      geology: { value: geology },
      rock: { value: rock },
    },
    vertexShader: `varying vec3 point,face;
 void main(){
 point=position;face=normal;
 // Foreshorten the remote northern alpine skyline across the open basin.
 point.y*=1.-.84*smoothstep(260.,1000.,cameraPosition.z)*smoothstep(750.,1450.,distance(cameraPosition.xz,position.xz));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
 // Compress only the backdrop depth into the space just in front of the skydome.
 float z=gl_Position.w;
 if(z>980.){float depth=980.+490.*(1.-980./z);
 gl_Position.z=z*(-projectionMatrix[2][2]+projectionMatrix[3][2]/depth);}
 }`,
    fragmentShader:
      rangeGLSL +
      fractureShader +
      `
 uniform vec3 fogColor;uniform float fogDensity;
 uniform sampler2D geology;
 uniform highp sampler2DArray rock;
 uniform vec3 solar;
 uniform float night,dusk;
 varying vec3 point,face;
 // Blend independent cliff projections to keep detail along oblique walls.
 vec3 granite(vec3 p,vec3 n){
 vec3 w=n*n;w*=w;w/=max(.001,w.x+w.y+w.z);
 return texture(rock,vec3(p.zy,2.)).rgb*w.x+
 texture(rock,vec3(p.xz,2.)).rgb*w.y+
 texture(rock,vec3(p.xy,2.)).rgb*w.z;
 }
 void main(){
 vec3 n=normalize(face); if(n.y<0.)n=-n;
 vec3 ray=point-cameraPosition;
 float dist=length(ray);
 vec2 uv=vec2(point.x+point.z,point.y+.17*point.x+.08*point.z);
 float folds=texture2D(geology,uv*vec2(.0014,.00042)).r;
 float split=texture2D(geology,uv*vec2(.007,.002)+folds*.073).r;
 vec3 stone=texture(rock,vec3(uv*vec2(.006,.004)+split*.036,2.)).rgb;
 float strata=texture2D(geology,uv*vec2(.004,.017)+folds*.12).r;
 float gullies=texture2D(geology,uv*vec2(.014,.003)+strata*.042).r;
 float fracture=smoothstep(.26,.68,stone.r*.55+gullies*.5+strata*.24);
 n=normalize(n+vec3(.53*(fracture-.5),.29*(strata-.5),.28*(gullies-.5)));
 // Vertical joint sets crossed by inclined bedding. Keep the scale fixed in metres.
 vec2 bed=vec2(uv.x*.023,point.y*.038+uv.x*.004);
 float cleft=texture2D(geology,vec2(bed.x*.42+bed.y*.027,bed.y*.047)+split*.032).r;
 float shelf=texture2D(geology,bed*vec2(.039,.29)+folds*.052).r;
 float cavity=smoothstep(.34,.59,cleft*.63+shelf*.37);
 float slab=texture(rock,vec3(bed*vec2(.64,.36)+.08*split,2.)).g;
 n=normalize(n+vec3(.48*(cleft-.5),.38*(shelf-.5),.57*(slab-.36)));
 // Long joints cut through tilted beds. Sample the rock texture obliquely
 // across exposed faces and use its fine relief for side lighting.
 vec2 jointUV=vec2(point.x*.021+point.z*.017+point.y*.003,point.y*.004);
 float flute=texture2D(geology,jointUV*.42+folds*.048).r;
 float crack=1.-smoothstep(.015,.125,abs(flute-.47));
 vec2 seamUV=vec2(uv.x*.024,point.y*.031+point.x*.004-point.z*.002);
 vec3 mineral=granite(point*.036+vec3(split,folds,cleft)*.18,n);
 float fault=texture2D(geology,seamUV*vec2(.36,.21)+vec2(shelf,split)*.17).r;
 float joint=1.-smoothstep(.018,.12+fwidth(fault),abs(fault-.48));
 float talus=smoothstep(.27,.73,n.y);
 float recess=joint*(1.-talus)*(.38+.62*crack);
 vec3 edge=normalize(cross(dFdx(point),dFdy(point)));
 n=normalize(mix(n,edge*sign(dot(edge,n)),.32*(1.-talus)));
 float outcrop=(1.-smoothstep(.36,.88,n.y));
 float occlusion=1.-outcrop*(.42*crack+.23*(1.-cavity));
 n=normalize(n+outcrop*vec3((flute-.5)*1.7,.46*(mineral.g-.38),(.5-cleft)*.63));
 float ice=smoothstep(685.,965.,point.y+270.*(folds-.5)+120.*(split-.5));
 float snow=ice*smoothstep(.53,.89,n.y+.36*(fracture-.5)+.36*(folds-.5)+.38*(split-.5));
 vec3 base=mix(vec3(.047,.051,.055),vec3(.218,.207,.19),folds)*(.48+split*.52+stone*.71);
 base*=.48+.97*smoothstep(.22,.68,split*.43+folds*.57);base=mix(base,vec3(.12,.153,.083)*(.57+folds),smoothstep(.68,.92,n.y)*(1.-ice));
 base=mix(base*(.29+.81*fracture)*(.55+.75*cavity+.44*slab),vec3(.71,.79,.85),snow);
 base*=mix(vec3(1.),vec3(.64,.58,.52)+mineral*1.42,outcrop)*occlusion;
 float desertBlend=smoothstep(105.,345.,point.z);
 float iron=smoothstep(.28,.66,shelf*.42+flute*.58);
 vec3 sandstone=mix(vec3(.128,.118,.115),vec3(.36,.263,.169),iron)*(.57+mineral.r)*occlusion;
 float bedding=point.y*.095+point.x*.008+point.z*.004+folds*5.+split*.68;
 float band=smoothstep(.35,.92,sin(bedding)+.27*sin(2.6*bedding));
 sandstone*=mix(vec3(.71,.62,.54),vec3(1.09,1.05,.98),.35*band+.65*iron);
 base=mix(base,sandstone,desertBlend);
 float highPass=smoothstep(2450.,2820.,-point.z);
 float cornice=highPass*smoothstep(180.,630.,point.y)*smoothstep(.38,.79,n.y+.36*(split-.5)-.14*n.x);
 base=mix(base,vec3(.67,.76,.83)*(.82+.28*strata),cornice);
 base*=1.-.56*recess;
 base*=.81+.39*smoothstep(.24,.72,fault*.6+strata*.4);
 // Joint shadows and staggered sandstone beds break up vertical streaks.
 float ledges=smoothstep(.23,.69,shelf*.54+fault*.46);
 float buttress=smoothstep(.15,.75,abs(n.y));
 float desertWall=desertBlend*(1.-buttress);
 base*=1.-desertWall*.30*(1.-ledges);
 base=mix(base,base*vec3(1.04,.99,.94),desertWall*band);
 float chute=smoothstep(.55,.81,split*.51+folds*.49)*highPass;
 base=mix(base,vec3(.47,.57,.68)*(.55+.62*slab),chute*buttress);
 float cut=cliffRelief(point);
 float faceMask=smoothstep(.16,.71,1.-n.y)*(1.-.82*snow);
 n=normalize(mix(n,faultNormal(point,n,cut),faceMask));
 base*=mix(1.,clamp(.68+.82*cut,.29,1.18),faceMask);
 float light=rangeVisibility(point)*max(0.,dot(n,normalize(solar))+.27*(split-.52))*(.47+.53*cavity);
 vec3 color=base*(vec3(.28,.36,.47)+light*mix(vec3(1.31,1.11,.89),vec3(1.57,.87,.46),dusk));
 float haze=clamp(.025+dist*.000047+.16*exp(-max(0.,point.y-165.)*.004),.07,.73);
 vec3 air=mix(vec3(.308,.39,.472),vec3(.87,.59,.41),dusk);
 air=mix(air,vec3(.51,.59,.67),desertBlend*.77); color=mix(color,air,haze);
 // Match the streamed terrain's exponential extinction at the foot of the range.
 float viewDepth=max(0.,-(viewMatrix*vec4(point,1.)).z);
 float optical=clamp(viewDepth*fogDensity,0.,8.);
 float altitude=max(point.y-cameraPosition.y,0.);
 float valley=1.-smoothstep(85.,480.,altitude);
 float extinction=1.-exp(-optical*optical*mix(.026,.82,valley));
 vec3 litRock=color*mix(vec3(1.),vec3(.021,.034,.066),night);
 gl_FragColor=vec4(mix(litRock,fogColor,extinction),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const edges = [
    [-size, end],
    [size, end],
    [size, start],
    [-size, start],
    [-size, end],
  ];
  const center = (end + start) / 2;
  for (let edge = 0; edge < 4; edge++) {
    const [x0, z0] = edges[edge],
      [x1, z1] = edges[edge + 1];
    const count = edge % 2 ? 420 : 240;
    const grid = new T.PlaneGeometry(1, 1, count, 74);
    const pos = grid.attributes.position;
    for (let j = 0, i = 0; j <= 74; j++)
      for (let k = 0; k <= count; k++, i++) {
        const u = k / count,
          r = j < 29 ? j * 12 : 348 + (j - 29) * 47;
        let x = (x0 + (x1 - x0) * u) * (1 + r / size);
        const z =
          center +
          (z0 + (z1 - z0) * u - center) * (1 + (2 * r) / (start - end));
        // Carry the eastern skyline around the extended Silk Pass watershed.
        if(edge===1) x+=975*T.MathUtils.smoothstep(z,-1950,-1230)*(1-T.MathUtils.smoothstep(z,0,650));
        const a = x + 122 * noise(x, z, 303),
          b = z + 155 * noise(z, x, 374);
        const ridge = (scale: number) =>
          1 - Math.abs(2 * noise(a, b, scale) - 1);
        const relief =
          0.64 * ridge(1450) +
          0.22 * ridge(580) +
          0.095 * ridge(240) +
          0.036 * ridge(104) +
          0.009 * ridge(47);
        const wall = T.MathUtils.smoothstep(
          r + 106 * (noise(x, z, 172) - 0.5),
          5,
          180,
        );
        const summit = T.MathUtils.smoothstep(r, 390, 1600);
        // Differential weathering leaves steep headwalls and talus benches.
        const ribs =
          1 - Math.abs(2 * noise(x + z * 0.24, z - x * 0.15, 116) - 1);
        const channel = Math.pow(1 - ribs, 3);
        const joint = noise(x + z * 0.13, z - x * 0.18, 79);
        const spurs =
          84 * T.MathUtils.smoothstep(joint, 0.36, 0.71) -
          63 * Math.exp(-((joint - 0.33) ** 2) / 0.005);
        const scarp = T.MathUtils.smoothstep(
          r + noise(x, z, 175) * 104,
          172,
          238,
        );
        // Retreat in broad cirques, then break the skyline with narrow aretes.
        const basin = T.MathUtils.smoothstep(noise(a, b, 610), 0.26, 0.79);
        const crest = Math.pow(ridge(372), 3) * (0.57 + 0.43 * ridge(97));
        const y =
          wall * (ridge(62) * 24 - 40 * Math.pow(1 - ridge(129), 3)) +
          summit * (186 * crest - 129 * basin) +
          wall * (1 - summit) * (63 * crest - 182 * basin) +
          scarp * (42 + 105 * ribs - 84 * channel + spurs) * (1 - summit) -
          45 +
          wall * (143 + relief * 426) +
          summit * (70 + relief * 764) +
          48 * (noise(x, z, 98) - 0.5);
        // Sink the innermost backdrop row below the streamed horizon on steep banks.
        pos.setXYZ(i, x, j === 0 ? -760 : T.MathUtils.lerp(y,-28+wall*(38+relief*78+48*T.MathUtils.smoothstep(joint,.42,.59))+summit*82*crest,T.MathUtils.smoothstep(z,35,395)), z);
      }
    grid.computeVertexNormals();
    const m = new T.Mesh(grid, material);
    m.userData.rangeCaster = true;
    m.renderOrder = 95;
    scene.add(m);
  }
}
