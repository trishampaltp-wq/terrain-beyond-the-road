import { iceBands } from "./surfaces.ts";
import { mountainStream } from "./mountainStream.ts";
import { gorge, winterScale } from "./terrain.ts";
import { scree as gravelWindow } from "./scree.ts";
import { blocks } from "./basin.ts";
import { rangeLight, rangeGLSL, ledges, strataGLSL } from "./rangeLight.ts";
import { rutMap, rutShader } from "./rutMap.ts";
import { fractureShader } from "./geology.ts";
// Smooth metre-scale changes in mineral composition. The rotated field also
// varies vertically on cliff faces and stays fixed when terrain tiles unload.
const mineralField = `
vec2 mineralSeed(vec2 cell){
 vec3 a=fract(cell.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.xx+a.yz)*a.zy);
}
vec2 minerals(vec3 world){
 vec2 uv=mat2(.8,.6,-.6,.8)*world.xz+world.y*vec2(.47,-.84);
 uv+=.21*sin(uv.yx*1.73);
 vec2 i=floor(uv),f=fract(uv);
 f=f*f*(3.-2.*f);
 return mix(mix(mineralSeed(i),mineralSeed(i+vec2(1,0)),f.x),
            mix(mineralSeed(i+vec2(0,1)),mineralSeed(i+1.),f.x),f.y)-.5;
}
`;
import { cedarStand } from "./cedar.ts";
import { weather, Spacing } from "./weathering.ts";
import { routeTable, wearShader } from "./routeWear.ts";
import {
  willow,
  canopyField,
  crownFan,
  crownCard,
  grassClump,
  pineBark,
  firTexture,
} from "./foliage.ts";
import { alpine } from "./alpine.ts";
import { transmission, Brush, foliageMaterial } from "./brush.ts";
import { sites } from "./sites.ts";
import {
  contactRadius,
  night,
  clock,
  dusk,
  rainfall,
  groundWater,
  sunVector,
  chassisPose,
  tyrePositions,
} from "./lighting.ts";
import { detail, detailWidth } from "./detail.ts";
import * as T from "three";
import {
  hash,
  noise,
  bendX,
  bendRadius,
  bendZ,
  returnLane,
  start,
  end,
  road,
  height,
  silkRoute,
  branch,
  nearest,
  waterY,
  surface,
  forks,
} from "./terrain.ts";
import { landscape } from "./stream.ts";
let seed = 875;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export function land(
  scene: T.Scene,
  obstacles: import("./obstacles.ts").Obstacles,
  soil: import("./soil.ts").Soil,
  worker?: Worker,
  maps?: T.Texture[],
) {
  seed = 875;
  for (const b of blocks) obstacles.add("rock", b.x, b.y, b.z, b.r, b.h, b.yaw);
  const gravelCells = gravelWindow(scene, soil);
  mountainStream(scene);
  const shadeField = canopyField();
  for (const a of sites) {
    if (a.kind < 2) shadeField.plant(a.x, a.z, a.h);
    if (a.kind === 2)
      obstacles.add("rock", a.x, a.y, a.z, a.w * 0.5, a.h * 0.5, a.yaw);
    else if (a.kind !== 3)
      obstacles.add("tree", a.x, a.y, a.z, a.h * 0.014, a.h);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(1510, 48, 32),
    new T.ShaderMaterial({
      uniforms: {
        rainfall,
        galaxy: { value: null as T.Texture | null },
        horizon: { value: null as T.Texture | null },
        useHDR: { value: true },
        solar: { value: sunVector },
        time: clock,
        dusk,
        night,
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D horizon,galaxy;uniform bool useHDR;uniform vec3 solar;uniform float rainfall,time,dusk,night;varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float s=max(0.,dot(d,normalize(solar)));
 vec3 c=mix(vec3(.695,.743,.764),vec3(.124,.298,.462),smoothstep(-.06,.55,d.y));
 c=mix(c,mix(vec3(1.,.44,.19),vec3(.053,.11,.24),smoothstep(.0,.52,d.y)),dusk);
 if(useHDR){
   vec2 skyUV=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
   vec3 hd=texture2D(horizon,skyUV).rgb;
   c=mix(c,hd/(1.+hd*.43),.37*smoothstep(.012,.21,d.y)*(1.-rainfall*.65));
 }
 vec2 q=d.xz/max(.07,d.y)*2.+vec2(time*.009,0.);
 float basinSky=smoothstep(160.,510.,cameraPosition.z)*(1.-rainfall)*(1.-dusk);c=mix(c,mix(vec3(.49,.64,.79),vec3(.042,.155,.43),smoothstep(.01,.47,d.y)),basinSky*.85);float cloud=-.141*basinSky+noise(q)*.54+noise(q*2.1)*.26+noise(q*5.)*.13+noise(q*13.)*.07;
 cloud+=rainfall*.32+.048*noise(q*27.)+.021*noise(q*62.)+.012*noise(q*133.);
 vec3 vapor=mix(vec3(.95,.94,.92),vec3(.99,.55,.35),dusk)*(1.-smoothstep(.57,.85,cloud)*.38);
 float mu=dot(d,normalize(solar));
 float air=1.-smoothstep(.0,.62,d.y);
 float phase=.36/pow(max(.045,1.64-1.6*mu),1.5);
 c+=vec3(.095,.151,.22)*air*.36*(1.+mu*mu)+vec3(1.,.844,.656)*min(.49,phase*.021);
 c=mix(c,vapor*(1.-.62*rainfall),smoothstep(.495,.65,cloud)*smoothstep(.04,.24,d.y)*.91);
 c+=vec3(1.,.92,.74)*smoothstep(.9997,.99989,s);
 c+=vec3(1.,.79,.44)*(.5*pow(s,12.)+2.*pow(s,700.));
 // Rotate the equatorial band above the mountains. One projection for the whole sphere.
 vec3 skyNight=mix(vec3(.013,.026,.061),vec3(.001,.003,.014),smoothstep(0.,.55,d.y));
 if(night>.001){
   vec3 gal=d;
   gal.xy=mat2(.64,-.768375,.768375,.64)*d.xy;
   vec2 skyCoord=vec2(atan(gal.z,gal.x)*.15915494+.5,asin(clamp(gal.y,-1.,1.))*.31830989+.5);
   vec3 milky=texture2D(galaxy,skyCoord).rgb;
   float visibility=smoothstep(.012,.32,d.y)*(1.-smoothstep(.47,.74,cloud));
   skyNight+=visibility*milky*vec3(1.08,1.25,1.55);
 }
 skyNight+=vec3(.67,.82,1.)*(.15*pow(s,86.)+smoothstep(.99972,.99985,s));
 skyNight=mix(skyNight,vec3(.023,.034,.06),smoothstep(.56,.79,cloud)*.67);
 gl_FragColor=vec4(mix(c,skyNight,night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = 100;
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
  map.repeat.set(10, 10);
  map.anisotropy = 4;
  // Seamless fractal grain, generated once. Random stream is independent of obstacle placement.
  const side = 256,
    field = new Uint8Array(side * side);
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      let sum = 0;
      for (let f = 4, amp = 0.51; f <= 128; f *= 2, amp *= 0.62) {
        const u = (i * f) / side,
          v = (j * f) / side,
          x = Math.floor(u),
          y = Math.floor(v);
        const a = T.MathUtils.smoothstep(u - x, 0, 1),
          b = T.MathUtils.smoothstep(v - y, 0, 1);
        const at = (dx: number, dy: number) =>
          hash(((x + dx) % f) + f, (y + dy) % f);
        sum +=
          amp *
          ((1 - b) * ((1 - a) * at(0, 0) + a * at(1, 0)) +
            b * ((1 - a) * at(0, 1) + a * at(1, 1)) -
            0.5);
      }
      field[j * side + i] = Math.min(255, Math.max(0, 128 + sum * 330));
    }
  const drift = weather(field, side);
  for (let i = 0; i < field.length; i++)
    field[i] = Math.round(field[i] * 0.32 + drift[i] * 0.68);
  const strataMap = new T.DataTexture(field, side, side, T.RedFormat);
  strataMap.wrapS = strataMap.wrapT = T.RepeatWrapping;
  strataMap.magFilter = T.LinearFilter;
  strataMap.minFilter = T.LinearMipmapLinearFilter;
  strataMap.generateMipmaps = true;
  strataMap.needsUpdate = true;
  const range = rangeLight(scene);
  if (maps) {
    alpine(scene, strataMap, maps[0], range);
    const wall = new T.MeshStandardMaterial({ roughness: 0.86, metalness: 0 });
    wall.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, range.uniforms, {
        outcrop: { value: maps[0] },
      });
      s.vertexShader =
        "varying vec3 ledgePoint;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nledgePoint=position;",
        );
      s.fragmentShader =
        rangeGLSL +
        strataGLSL +
        fractureShader +
        "uniform highp sampler2DArray outcrop; varying vec3 ledgePoint;\n" +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
      vec3 planeN=normalize(cross(dFdx(ledgePoint),dFdy(ledgePoint)));
      float rib=cliffRelief(ledgePoint);
      diffuseColor.rgb=lithology(outcrop,ledgePoint,planeN,rib);
      `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
      normal=faultNormal(-vViewPosition,normal,rib*.42);`,
          )
          .replace(
            "#include <aomap_fragment>",
            `#include <aomap_fragment>
      reflectedLight.directDiffuse*=rangeVisibility(ledgePoint);
      reflectedLight.indirectDiffuse*=.69+.29*max(0.,planeN.y)+.16*rib;`,
          );
    };
    ledges(scene, wall);
  }
  const ground = new T.MeshStandardMaterial({
    vertexColors: true,
    // The PBR layers supply detail normals. Reserve two samplers for headlights.
  });
  ground.shadowSide = T.DoubleSide;
  const bounds = new T.Vector2();
  const tracks = soil ? rutMap(soil) : null;
  const refine = detail(scene, ground, soil, bounds);
  const layers = new T.Vector4(1, 1, 1, 1);
  const caustics = { value: 1 },
    materials = { value: 1 };
  const routeMap = routeTable();
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.rutDepth = { value: tracks?.relief };
    shader.uniforms.rutIndex = { value: tracks?.index };
    Object.assign(shader.uniforms, range.uniforms);
    shader.uniforms.groundWater = groundWater;
    shader.uniforms.routeTable = { value: routeMap };
    shader.uniforms.canopy = { value: shadeField.map };
    shader.uniforms.geology = { value: strataMap };
    shader.uniforms.wheelRadius = contactRadius;
    shader.uniforms.carPose = { value: chassisPose };
    shader.uniforms.wheels = { value: tyrePositions };
    shader.uniforms.wind = clock;
    shader.uniforms.caustics = caustics;
    shader.uniforms.layers = { value: layers };
    shader.uniforms.sunAxis = { value: sunVector };
    shader.uniforms.scatterLight = transmission;
    shader.uniforms.materials = materials;
    shader.uniforms.night = night;
    shader.uniforms.patchCenter = { value: bounds };
    shader.vertexShader =
      "attribute vec3 climate,field; varying float refined;varying vec3 biome;varying vec3 terrainPoint,landField;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrefined=step(1.5,climate.x);biome=climate;biome.x-=2.*refined;terrainPoint=position;landField=field;",
      );
    shader.fragmentShader =
      rangeGLSL +
      strataGLSL +
      fractureShader +
      mineralField +
      rutShader +
      wearShader +
      "\n" +
      "uniform vec4 layers;uniform vec3 sunAxis;uniform float scatterLight;uniform float groundWater,wheelRadius;uniform sampler2D canopy,geology;uniform vec4 carPose;uniform vec3 wheels[4];uniform float wind,night,caustics,materials; uniform vec2 patchCenter;varying float refined;varying vec3 biome;varying vec3 terrainPoint,landField;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float glazing=0.;
 if(terrainPoint.z< -2742. && terrainPoint.z> -3496.){
 vec2 iceP=terrainPoint.xz;
 float ib=-iceP.y+.84*sin(iceP.x*1.4);
 float bandEdge=-9999.;
 ${iceBands.map(([a, b]) => "bandEdge=max(bandEdge,min(ib-" + a + ".," + b + ".-ib));").join("\n")}
 float row=2200.-iceP.y;
 int idx=int(row);
 float centre=mix(routeSample(idx,0).x,routeSample(idx+1,0).x,fract(row));
 float edge=min(bandEdge,3.42+.37*cos(iceP.y*.73)-abs(iceP.x-centre));
 float feather=max(.36,.82*fwidth(edge));
 float chip=(texture2D(geology,iceP*.44).r-.5)*.18;
 glazing=smoothstep(-feather,feather,edge+chip);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.245,.34)*(.82+.24*texture2D(geology,iceP*.1).r),glazing);
 }
 if(refined<.5&&all(lessThan(abs(terrainPoint.xz-patchCenter),vec2(${(detailWidth / 2 - 0.1).toFixed(2)})))) discard;
 diffuseColor.rgb*=1.-.56*texture2D(canopy,terrainPoint.xz/vec2(2048.,8192.)+.5).r;
 vec2 delta=terrainPoint.xz-carPose.xy;
 if(dot(delta,delta)<12.){
 vec2 local=vec2(dot(delta,carPose.zw),dot(delta,vec2(-carPose.w,carPose.z)));
 float separation=abs(terrainPoint.y-.25*(wheels[0].y+wheels[1].y+wheels[2].y+wheels[3].y));
 vec2 footprint=vec2(length(wheels[0].xz-wheels[1].xz),length(wheels[0].xz-wheels[2].xz));
 diffuseColor.rgb*=1.-.47*(1.-smoothstep(.38,1.35,length(local*vec2(1.65,1.23)/max(footprint,vec2(1.)))))*(1.-smoothstep(.65,1.9,separation));
 for(int i=0;i<4;i++){
 vec3 r=terrainPoint-wheels[i];
 diffuseColor.rgb*=1.-.65*(1.-smoothstep(.09,.53,length(r.xz)*.405/wheelRadius))*(1.-smoothstep(wheelRadius+.045,wheelRadius+.415,abs(r.y)));
 }
 }
 vec2 shadePos=terrainPoint.xz*.022+vec2(wind*.018,0.);
 diffuseColor.rgb*=.87+.13*smoothstep(-.8,.6,sin(shadePos.x+sin(shadePos.y))+sin(1.7*shadePos.y));
 vec3 eye=normalize(cameraPosition-terrainPoint);
 float closeUp=1.-smoothstep(7.,50.,length(cameraPosition-terrainPoint));
 // Small mineral flecks, stratified exposed faces and wind-scoured sand.
 vec2 groundUV=terrainPoint.xz+terrainPoint.y*vec2(.35,.18);
 float stoneGrain=closeUp>0.?(.88+.24*(texture2D(geology,groundUV*.86).r-.5)):.88;
 float breakup=mix(.5,texture2D(geology,groundUV*.033).r,layers.x);
 float channel=mix(.5,texture2D(geology,groundUV*.19+breakup*.095).r,layers.x);
 float mottling=.89+.52*(breakup-.5)+.28*(channel-.5);
 vec3 hillNormal=normalize(vec3(landField.x,1.,landField.y));float incline=1.-hillNormal.y;
 float strata=sin(terrainPoint.y*2.74+sin(terrainPoint.x*.34)+breakup*12.+channel*5.);
 float erosion=texture2D(geology,terrainPoint.xz*.014+terrainPoint.y*vec2(.009,.004)).r;
 float crags=smoothstep(.22,.78,erosion*.65+channel*.35);
 float lee=dot(hillNormal.xz,vec2(.84,-.54));
 float windLoad=.19*(erosion-.5)+.13*(channel-.5)+.14*lee;
 float cover=biome.y*smoothstep(.56,.91,hillNormal.y+windLoad);
 float alpineMask=smoothstep(165.,236.,terrainPoint.y)*(1.-biome.x);
 float bluff=alpineMask*smoothstep(.085,.32,incline+.12*(channel-.5))*(1.-cover);
 vec3 shale=mix(vec3(.076,.079,.086),vec3(.29,.267,.239),crags)*(.83+.14*strata);
 diffuseColor.rgb=mix(diffuseColor.rgb,shale,bluff);
 float crust=smoothstep(.27,.75,.54*breakup+.28*erosion+.18*channel);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.71,.81,.91),vec3(1.04,1.03,1.),crust),cover);
 // Broken snow ribbons settle in lee pockets above the treeline.
 float snowPocket=smoothstep(.29,.73,erosion*.48+channel*.32+breakup*.2-.27*lee);
 float rockEdge=smoothstep(.07,.31,incline+.16*(.52-snowPocket));
 float scour=rockEdge*(1.-snowPocket)*cover;
 cover*=1.-.83*scour;
 float shed=biome.y-cover;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.178,.168,.163)*mottling,shed);
 float exposed=smoothstep(.09,.34,incline)*(1.-cover);
 diffuseColor.rgb*=1.+(stoneGrain-.88)*.69*closeUp+(mottling-.91)*.43+exposed*(.085*strata-.22+.19*crags);
 // Weathered ledges and broad bands of dry and green meadow beyond the detail LOD.
 vec2 slopeUV=terrainPoint.xz*.006+vec2(channel,erosion)*.067;
 float drainage=texture2D(geology,slopeUV).r;
 float pasture=smoothstep(.36,.68,.52*drainage+.29*breakup+.19*channel);
 float upland=(1.-biome.x)*(1.-biome.y)*smoothstep(.55,3.3,landField.z);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.17,1.01,.77),vec3(.72,.87,.79),pasture),upland*(1.-exposed));
 float ledge=smoothstep(.12,.31,incline+.11*(drainage-.5)+.056*(channel-.5));
 diffuseColor.rgb*=1.-.22*ledge*(1.-cover)*smoothstep(.35,.7,erosion);
 float patina=smoothstep(.28,.69,breakup*.64+channel*.36);
 diffuseColor.rgb*=mix(vec3(.94,.88,.81),vec3(1.05,1.045,1.04),patina);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.114,.089,.071),vec3(.39,.318,.241),crags)*(.52+.82*channel+.16*strata),exposed*.7);
 diffuseColor.rgb*=1.+(erosion-.5)*.24*(1.-biome.y);
 diffuseColor.rgb+=biome.y*vec3(.035,.05,.085)*(1.-crags);
 float wet=(1.-smoothstep(4.,15.,abs(terrainPoint.z+1130.+sin((terrainPoint.x - ${road(-1130).toFixed(4)})*.048)*3.)))*(1.-biome.y);
 float absorbed=groundWater*(1.-biome.y)*(.38+.59*drainage)*(1.-.58*exposed);
 diffuseColor.rgb*=1.-.32*wet-.31*absorbed;
 if(biome.x>.01&&closeUp>0.){ float windPhase=dot(terrainPoint.xz,vec2(17.,5.))+breakup*14.+channel*4.;
 float ripple=sin(windPhase+sin(terrainPoint.z*1.3)*2.)*.74+sin(windPhase*.48+erosion*16.)*.26;
 ripple*=1.-smoothstep(.65,2.6,fwidth(windPhase));
 // Windward sand picks up highlights while leeward pockets collect dark grains.
 float drift=smoothstep(.22,.73,breakup*.6+erosion*.4);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.08,1.04,.98),vec3(.88,.80,.73),drift),biome.x*closeUp);
 diffuseColor.rgb*=1.+biome.x*closeUp*(ripple*.046-.015);}
 float slipFace=smoothstep(-.38,.43,lee+.19*(drainage-.5));
 float oxide=smoothstep(.29,.72,.44*drainage+.31*breakup+.25*erosion);
 vec3 ochre=mix(vec3(.78,.77,.75),vec3(1.04,1.,.96),oxide);
 diffuseColor.rgb*=mix(vec3(1.),ochre*(.88+.17*slipFace),biome.x);
 // Fine windblown deposits break up the hard boundary between bedrock and soil.
 float sediment=smoothstep(.48,.75,.5*erosion+.35*breakup+.15*channel)*(1.-exposed);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.87,.82,.74),vec3(1.16,1.12,1.04),biome.x),sediment*(1.-biome.y));
 float seam=1.-smoothstep(.0,.18,abs(strata+.65));
 diffuseColor.rgb*=1.-.23*seam*exposed*(1.-crags);
 diffuseColor.rgb+=biome.y*(.5-channel)*vec3(.095,.08,.05);
 float grove=smoothstep(575.,620.,-terrainPoint.z)*(1.-smoothstep(902.,958.,-terrainPoint.z))*(1.-smoothstep(60.,105.,abs(terrainPoint.x)));
 float ridge=smoothstep(1190.,1300.,terrainPoint.z)*(1.-smoothstep(1595.,1720.,terrainPoint.z));
 vec2 strataUV=vec2(terrainPoint.z+.48*terrainPoint.x,terrainPoint.y+.046*terrainPoint.z);
 float beddingNoise=texture2D(geology,strataUV*vec2(.017,.119)+erosion*.095).r;
 float beds=smoothstep(.24,.76,.61*beddingNoise+.24*channel+.15*breakup);
 float fractureMap=texture2D(geology,strataUV*vec2(.31,.058)+beds*.13).r;
 vec3 sandstone=mix(vec3(.107,.094,.086),vec3(.38,.272,.17),.52*crags+.48*beds);
 diffuseColor.rgb=mix(diffuseColor.rgb,sandstone*(.49+.68*fractureMap+.34*beds),ridge*smoothstep(.035,.24,incline)*.92);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.96,.95),ridge);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.48,.46,.37),vec3(.49,.65,.48),pasture),grove);
 float moss=upland*ledge*(1.-smoothstep(.28,.54,incline))*smoothstep(.48,.74,drainage*.58+channel*.42);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.077,.096,.039)*(.58+.78*channel),.68*moss);
 float ford=wet*(1.-smoothstep(-.025,.025,terrainPoint.y-${waterY.toFixed(4)}));
 vec2 causticUV=terrainPoint.xz*6.;
 float caustic=sin(causticUV.x+sin(causticUV.y*.7+wind)+wind*.87)+cos(causticUV.y+cos(causticUV.x*.46-wind*.75));
 diffuseColor.rgb*=1.+caustics*ford*(1.-night)*.55*pow(max(0.,1.-abs(caustic)),7.);
 // Wind scours ridges and leaves dark mineral grit in sheltered dune troughs.

 vec2 windCoord=vec2(dot(terrainPoint.xz,vec2(.84,-.54)),dot(terrainPoint.xz,vec2(.54,.84)));
 float deposit=texture2D(geology,windCoord*vec2(.024,.128)+vec2(.09*channel,.21*breakup)).r;
 float gravelPocket=smoothstep(.46,.75,deposit*.57+.43*erosion-.12*slipFace);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.63,.62),biome.x*gravelPocket);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.75,.84,.93),vec3(1.08,1.065,1.03),smoothstep(.23,.73,deposit)),cover*(1.-glazing));
 diffuseColor.rgb=mix(diffuseColor.rgb,shale*(.62+.8*deposit),bluff*.63);
 float trailDepth=trackDepth(terrainPoint.xz);
 float splitDepth=cliffRelief(terrainPoint);
 float steep=smoothstep(.08,.38,incline)*(1.-cover);
 diffuseColor.rgb*=mix(1.,clamp(.7+.74*splitDepth,.32,1.15),steep);

 if(glazing>.001){float fissure=abs(sin(terrainPoint.x*1.8+terrainPoint.z*.53+sin(terrainPoint.z*2.1)*.47+sin(terrainPoint.x*9.)*.043));
 float vein=(1.-smoothstep(.0,.046,fissure))*closeUp;
 diffuseColor.rgb*=1.-.4*glazing;
 diffuseColor.rgb+=vec3(.15,.22,.28)*vein*glazing;

 float shine=pow(1.-abs(eye.y),3.);
 diffuseColor.rgb+=vec3(.11,.21,.28)*shine*glazing;}
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          "outgoingLight/=1.+night*.82*outgoingLight;\n#include <opaque_fragment>",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.26,wet);roughnessFactor=mix(roughnessFactor,.12,glazing);float lanes=worn(terrainPoint.xz,1.-smoothstep(7.,24.,length(cameraPosition-terrainPoint)))*(1.-glazing*.76);diffuseColor.rgb*=1.-lanes;roughnessFactor*=1.-.32*lanes;",
        );
    if (maps) {
      shader.uniforms.sandDetail = { value: maps[3] };
      shader.uniforms.soilColor = { value: maps[0] };
      shader.uniforms.soilNormal = { value: maps[1] };
      shader.uniforms.soilARM = { value: maps[2] };
      shader.fragmentShader =
        `
uniform sampler2D sandDetail;
uniform highp sampler2DArray soilColor,soilNormal,soilARM;
vec3 projected(highp sampler2DArray tex,vec3 p,vec3 w,float slice,vec3 dx,vec3 dy){
 vec3 ground=textureGrad(tex,vec3(p.xz,slice),dx.xz,dy.xz).rgb;
 if(w.y>.994)return ground;return ground*w.y+textureGrad(tex,vec3(p.zy,slice),dx.zy,dy.zy).rgb*w.x+textureGrad(tex,vec3(p.xy,slice),dx.xy,dy.xy).rgb*w.z;
}
vec3 blendGround(highp sampler2DArray tex, vec3 p,vec3 w,vec4 coverage){
 vec3 result=vec3(0.),dx=dFdx(p),dy=dFdy(p);
 if(coverage.x>.001)result+=projected(tex,p*.83,w,0.,dx*.83,dy*.83)*coverage.x;
 if(coverage.y>.001)result+=projected(tex,p,w,1.,dx,dy)*coverage.y;
 if(coverage.z>.001)result+=projected(tex,p,w,2.,dx,dy)*coverage.z;
 if(coverage.w>.001)result+=projected(tex,p,w,3.,dx,dy)*coverage.w;
 return result;
}
` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
 float detailFade=materials*(1.-smoothstep(47.,126.,length(cameraPosition-terrainPoint)));
 float snowDetail=detailFade*cover;
 float localDetail=detailFade*(1.-cover);
 vec3 soilBump=vec3(0.);
 float soilRough=.94;
 float aridAO=1.;
 float bedrock=biome.x*smoothstep(.034,.215,incline+.043*(fractureMap-.5)+ridge*.022);
 // Warp successive octaves along the wind without restarting at tile boundaries.
 vec2 mineral=minerals(terrainPoint)*layers.x;
 diffuseColor.rgb*=1.+detailFade*(1.-cover)*(mineral.x*vec3(.29,.23,.16)+mineral.y*vec3(.07,.01,-.09));
 float grains=.5;
 if(biome.x>.001 && detailFade>.001){
 vec2 aeolian=windCoord*vec2(.075,.23)+vec2(erosion,breakup)*.36;
 grains=texture2D(geology,aeolian).r;
 grains=.55*grains+.3*texture2D(geology,aeolian*2.17+grains*.18).r+
        .15*texture2D(geology,aeolian*4.63+channel*.24).r;
 diffuseColor.rgb*=1.+biome.x*detailFade*.24*(grains-.5)*layers.x;
 }
 if(localDetail>.001){
  vec3 p=vec3(mineral.x,mineral.y,mineral.x)*.046+terrainPoint*.338+breakup*.053+vec3(erosion,channel,breakup)*.12;
  vec3 weights=pow(abs(hillNormal),vec3(5.));
  weights/=max(.001,weights.x+weights.y+weights.z);
  float moisture=.38+.74*(drainage-.5)+.47*(breakup-.5)+.21*(channel-.5);
  float verge=smoothstep(-.72,1.14,landField.z+1.25*(channel-.5)+.91*(breakup-.5));
  float leaf=verge*smoothstep(.04,.48,moisture)*(1.-smoothstep(140.,218.,terrainPoint.y));
  float stoneMix=smoothstep(.073,.32,incline+.105*(erosion-.5)+.09*(channel-.5))*verge;
  float mud=smoothstep(.04,.85,wet);
  vec4 coverage=vec4(leaf,(1.-leaf)*(1.-mud),0.,(1.-leaf)*mud)*(1.-stoneMix);
  coverage=mix(coverage,vec4(0.,0.,1.,0.),bedrock);
  coverage.z+=stoneMix*(1.-bedrock);
  vec3 detailColor=blendGround(soilColor,p,weights,coverage)*mix(vec3(1.23,1.14,1.08),vec3(.72,.87,.68),coverage.x);
  // Rotate the second sample continuously across world-space patches.
  vec3 alt=vec3(.8*p.x-.6*p.z,p.y,.6*p.x+.8*p.z)*.719+vec3(12.81,0.,9.47);
  float variation=.46*smoothstep(.24,.76,erosion*.62+channel*.38);
  detailColor=mix(detailColor,blendGround(soilColor,alt,weights,coverage)*mix(vec3(1.23,1.14,1.08),vec3(.72,.87,.68),coverage.x),variation);
  vec3 channels=blendGround(soilARM,p,weights,coverage);
  grains=mix(.5,grains,layers.x);
  float loose=biome.x-bedrock;
  soilRough=mix(channels.g,.62+.22*grains+.12*channel,loose);
  soilRough+=.15*mineral.y;
  soilBump*=1.+.53*mineral.x;
  float cracks=(1.-smoothstep(.18,.5,fractureMap))*(1.-beds*.55);
  aridAO=1.-localDetail*(bedrock*(.55*(1.-channels.r)+.28*cracks)+loose*.17*(1.-grains));
  diffuseColor.rgb*=1.-.13*cracks*bedrock*localDetail;
  soilBump=blendGround(soilNormal,p,weights,coverage)*2.-1.;
  soilBump=vec3(soilBump.x*(weights.y+weights.z),soilBump.y*(weights.x+weights.z),soilBump.y*weights.y+soilBump.x*weights.x);
  if(biome.x>.01){
    vec2 dunes=texture2D(sandDetail,groundUV*.29+mineral*.087+breakup*.09).xy*2.-1.;
    vec2 fine=texture2D(sandDetail,windCoord*.81+grains*.035).xy*2.-1.;
    dunes+=.37*vec2(.84*fine.x+.54*fine.y,-.54*fine.x+.84*fine.y);
    soilBump=mix(soilBump,vec3(dunes.x,0.,dunes.y),loose);
    vec2 gritUV=groundUV*.52+mineral*.029;
    vec3 grit=mix(texture(soilColor,vec3(gritUV,4.)).rgb,texture(soilColor,vec3(mat2(.62,.78,-.78,.62)*gritUV*.81,4.)).rgb,smoothstep(.34,.65,breakup+.26*(channel-.5)));
    vec3 pavement=mix(mix(grit,vec3(dot(grit,vec3(.3,.6,.1))),.64)*vec3(1.45,1.23,1.03),detailColor*.95,smoothstep(.028,.18,incline));
    float trackDist=landField.z+3.7;
    float wear=worn(terrainPoint.xz,0.);
    float edge=trackDist+.53*(breakup-.5)+.39*(channel-.5)+.24*(grit.r-.4);
    float shoulder=1.-smoothstep(1.32,2.21,edge);
    float compacted=clamp(.32*shoulder+1.68*wear,0.,1.);
    vec3 chalk=vec3(.46,.376,.282)*(.74+.43*channel+.27*grit.g);
    pavement=mix(pavement*vec3(.74,.70,.65),chalk,compacted);
    diffuseColor.rgb=mix(diffuseColor.rgb,pavement,biome.x*detailFade*.97);
    vec3 sediment=texture(soilARM,vec3(gritUV,4.)).rgb;
    vec2 ridges=texture(soilNormal,vec3(gritUV,4.)).xy*2.-1.;
    float gritWeight=loose*(1.-.92*compacted);
    soilBump=mix(soilBump,vec3(ridges.x,0.,ridges.y),gritWeight);
    aridAO*=mix(1.,sediment.r,gritWeight);
    soilRough=mix(soilRough,sediment.g,gritWeight);
  }
  vec3 tint=clamp(diffuseColor.rgb/max(vColor.rgb,vec3(.025)),vec3(.1),vec3(1.42));
  diffuseColor.rgb=mix(diffuseColor.rgb,detailColor*tint*(.55+.45*channels.r),.89*localDetail*(1.-biome.x));
 }
 #include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,clamp(soilRough,.35,.97),localDetail);
 if(snowDetail>.001){
 vec2 frostUV=groundUV*vec2(.32,.083)+breakup*.19;
 vec2 frost=texture2D(sandDetail,frostUV).xy*2.-1.;
 frost+=.37*(texture2D(sandDetail,frostUV.yx*3.7).yx*2.-1.);
 soilBump+=vec3(frost.x,0.,frost.y)*snowDetail*mix(.47,.063,glazing);
 }
 // Wind-packed snow collects in troughs and transmits light at thin crests.
 vec2 driftUV=windCoord*vec2(.42,.105)+.25*mineral+.13*breakup;
 float driftGrain=0.;
 if(snowDetail>.001) driftGrain=(texture2D(geology,driftUV).r-.5)*layers.x;
 float highWall=rockZone(terrainPoint)*smoothstep(.033,.23,incline)*(1.-cover);
 if(highWall>.001)diffuseColor.rgb=mix(diffuseColor.rgb,lithology(soilColor,terrainPoint,hillNormal,splitDepth),highWall);
 float silica=texture(soilARM,vec3(terrainPoint.zy*.041,2.)).g;
 roughnessFactor=mix(roughnessFactor,clamp(.55+.38*silica,.62,.97),highWall);
 float powderMask=snowDetail*(1.-glazing);
 float pocket=smoothstep(.24,.68,1.-deposit-.25*driftGrain);
 aridAO*=1.-.19*powderMask*pocket;
 diffuseColor.rgb*=1.+powderMask*(.19*driftGrain-.075*pocket);
 soilBump+=vec3(.54,0.,.84)*driftGrain*powderMask*.34;
 // Transfer close-range vertex shading to the continuous depth field.
 float patchEdge=max(abs(terrainPoint.x-patchCenter.x),abs(terrainPoint.z-patchCenter.y));
 float farTrack=smoothstep(10.8,12.,patchEdge);
 // Exposed switchback cuts, sheltered scrub and wind-scoured high rock.
 float silk=smoothstep(65.,120.,terrainPoint.x)*(1.-smoothstep(1660.,1790.,terrainPoint.x))
   *smoothstep(-60.,20.,-terrainPoint.z)*(1.-smoothstep(1200.,1270.,-terrainPoint.z));
 if(silk>.001){
   float gradeMask=smoothstep(570.,766.,terrainPoint.y+70.*(erosion-.5)+26.*(channel-.5));
   float soilEdge=smoothstep(-.32,.84,landField.z+.32*(channel-.5));
   float plant=smoothstep(.26,.73,.53*erosion+.29*channel+.18*breakup+.17*hillNormal.y);
   vec3 turf=mix(vec3(.088,.106,.045),vec3(.169,.222,.09),plant);
   vec3 rockFace=mix(vec3(.066,.067,.075),vec3(.24,.212,.171),crags);
   vec3 hillside=mix(rockFace,turf,(1.-smoothstep(370.,660.,terrainPoint.y))*plant);
   float powder=smoothstep(.2,.68,.63*hillNormal.y+.65*erosion+.22*channel-.11);
   hillside=mix(hillside,vec3(.70,.78,.88),gradeMask*powder);
   vec3 lane=mix(vec3(.415,.339,.226),vec3(.058,.063,.072),gradeMask);
   lane*=1.-.34*exp(-pow(abs(abs(biome.z)-.9)*3.7,2.))*(1.-smoothstep(.1,1.3,landField.z));
   vec3 alpine=mix(lane,hillside,soilEdge)*(.65+.7*channel)*(.74+.5*breakup);
   diffuseColor.rgb=mix(diffuseColor.rgb,alpine,silk*mix(.81,.55,closeUp));
 }
 float compression=mix(.57*(1.-exp(-trailDepth*12.)),.42*(1.-exp(-trailDepth*6.)),biome.x);
 diffuseColor.rgb*=1.-compression*mix(.86,1.,farTrack);
 aridAO*=1.-compression*.31;
 float sandMask=biome.x*localDetail;
 soilBump+=vec3(.84,0.,-.54)*(deposit-.5)*(.33*sandMask+.19*snowDetail*(1.-glazing));
 roughnessFactor=mix(roughnessFactor,.29+.39*channel,grove*(1.-exposed));
 roughnessFactor=mix(roughnessFactor,.27+.27*channel,absorbed);
 roughnessFactor=mix(roughnessFactor,.29+.31*channel,wet*(1.-ford));
 roughnessFactor=mix(roughnessFactor,mix(.68+.24*channel+.11*driftGrain,.11+.13*breakup,glazing),snowDetail);
 roughnessFactor=mix(.83,clamp(roughnessFactor,.07,1.),layers.z);
 `,
        )
        .replace(
          "#include <aomap_fragment>",
          `#include <aomap_fragment>
 float terrainSun=rangeVisibility(terrainPoint);
 reflectedLight.directDiffuse*=terrainSun;
 reflectedLight.directSpecular*=terrainSun;
 aridAO*=1.-highWall*.31*clamp(1.-splitDepth,0.,1.);
 aridAO=mix(1.,aridAO,layers.w);
 reflectedLight.indirectDiffuse*=aridAO;
 vec3 axis=normalize(sunAxis);
 float grazing=pow(max(0.,dot(normalize(terrainPoint-cameraPosition),axis)),4.);
 float thin=powderMask*(1.-pocket)*.24+sandMask*(1.-bedrock)*.087;
 reflectedLight.directDiffuse+=diffuseColor.rgb*scatterLight*thin*grazing*(1.-night)*smoothstep(-.12,.32,dot(axis,hillNormal));
 reflectedLight.indirectSpecular*=mix(1.,aridAO,.54);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 normal=normalize(mix(normal,faultNormal(-vViewPosition,normal,-trailDepth*.195),farTrack));
 vec3 facets=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition)));
 normal=normalize(mix(normal,facets,.43*highWall));
 normal=normalize(mix(normal,faultNormal(-vViewPosition,normal,splitDepth),steep*layers.y*(1.-.79*highWall)));
 vec3 grainWorld=soilBump-hillNormal*dot(hillNormal,soilBump);
 normal=normalize(normal+mat3(viewMatrix)*grainWorld*detailFade*.65*layers.y);
 `,
        );
    }
  };
  const update = landscape(
    scene,
    ground,
    worker,
    maps?.[0],
    shadeField.map,
    tracks,
    range,
    bounds,
  );
  // Fixed mountain skyline around the perimeter, independent of camera motion.
  const distantRock = new T.IcosahedronGeometry(1, 1);
  const clusters: {
    mesh: T.InstancedMesh;
    x: number;
    z: number;
    limit: number;
    capacity: number;
    rock: boolean;
  }[] = [];
  const batches: T.InstancedMesh[] = [];
  const obj = new T.Object3D();
  const tuft = grassClump(false),
    closeGrass = grassClump(true);
  const barkMap = pineBark();
  function batch(
    geo: T.BufferGeometry,
    count: number,
    shadow = true,
    texture: T.Texture | null = null,
  ) {
    const Surface =
      !shadow && (texture || geo === tuft)
        ? T.MeshLambertMaterial
        : T.MeshStandardMaterial;
    const m = new T.InstancedMesh(
      geo,
      new Surface({
        side: T.DoubleSide,
        map: texture,
        vertexColors: geo.hasAttribute("color"),
        alphaTest: texture ? 0.31 : 0,
      }),
      count,
    );
    if (
      geo instanceof T.CylinderGeometry &&
      m.material instanceof T.MeshStandardMaterial
    ) {
      m.material.map = barkMap;
      m.material.bumpMap = barkMap;
      m.material.bumpScale = 0.034;
      m.material.roughness = 0.94;
      m.material.color.setScalar(1.52);
    }
    if (geo === stone) {
      m.material.onBeforeCompile = (shader) => {
        if (maps) {
          shader.uniforms.layers = { value: layers };
          shader.uniforms.boulderColor = { value: maps[0] };
          shader.uniforms.boulderNormal = { value: maps[1] };
        }
        shader.vertexShader =
          "varying vec3 rockPoint; varying float rockHeight,rockUp,rockSeed;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nrockUp=normalize(transpose(inverse(mat3(instanceMatrix)))*normal).y;rockSeed=fract(dot(instanceMatrix[3].xz,vec2(.731,.217)));rockHeight=position.y;rockPoint=(instanceMatrix*vec4(position,1.)).xyz;",
          );
        shader.fragmentShader =
          mineralField +
          "uniform vec4 layers;uniform highp sampler2DArray boulderColor,boulderNormal;varying vec3 rockPoint; varying float rockHeight,rockUp,rockSeed;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
 vec3 r=rockPoint;
 float grain=texture2D(map,r.xz*.11+r.y*.08).r;
 float layer=r.y+.09*sin(r.x*2.+r.z)+.08*r.x+grain*.12;
 float seam=smoothstep(.78,1.,sin(layer*21.+grain*3.));
 diffuseColor.rgb*=mix(vec3(.46,.39,.35),vec3(1.05,1.02,.98),smoothstep(-.24,.58,rockHeight));
 diffuseColor.rgb*=(.76+grain*.41)*(.94+.12*sin(layer*6.)-.12*seam);
 vec2 cliffUV=vec2(r.x*.28+r.z*.22,r.y*.38-r.z*.18+r.x*.16);
 vec2 vein=minerals(r)*layers.x;
 float angle=rockSeed*3.14159*layers.x;
 vec2 u=vec2(cos(angle),sin(angle));
 cliffUV=mat2(u,vec2(-u.y,u.x))*cliffUV*(.76+.68*rockSeed)+vein*.062;
 vec3 graniteColor=texture(boulderColor,vec3(cliffUV,2.)).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb,graniteColor*mix(vec3(.71,.79,.86),vec3(1.11,.91,.73),smoothstep(100.,345.,r.z))*(.96+.39*vein.x+.27*(rockSeed-.5))*(.58+.51*grain),.83);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.61,.275),smoothstep(.42,.85,grain*.44+rockHeight*.6)*smoothstep(.0,.82,sin(r.x+r.z)));
 float fault=abs(sin(dot(r,vec3(.73,1.63,.57))+grain*1.22+.44*sin(r.z*2.)));
 float fissure=(1.-smoothstep(.012,.096+fwidth(fault),fault))*smoothstep(.24,.63,grain);
 float moss=smoothstep(.24,.74,rockUp)*smoothstep(.33,.64,grain+.13*sin(.41*r.z+.54*r.x))*smoothstep(-80.,120.,-r.z);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.104,.043)*(.6+grain),.46*moss)*(1.-.37*fissure);
 float cap=smoothstep(2500.,2630.,-r.z)*smoothstep(.47,.89,rockUp+.21*(grain-.5));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.79,.88)*(.87+.19*grain),cap);
 `,
          );
      };
    }
    if (geo === stone && maps) {
      const hook = m.material.onBeforeCompile;
      m.material.customProgramCacheKey = () => "cliff";
      m.material.onBeforeCompile = (s, r) => {
        hook.call(m.material, s, r);
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=mix(.83,clamp(.77+.26*vein.y+.12*rockSeed+.09*fissure,.54,.98),layers.z);",
          )
          .replace(
            "#include <normal_fragment_maps>",
            "#include <normal_fragment_maps>\n vec2 cracks=texture(boulderNormal,vec3(cliffUV,2.)).xy-.5; normal=normalize(normal+layers.y*mat3(viewMatrix)*vec3(cracks.x,cracks.y,.6*cracks.x));",
          );
      };
    }
    m.count = 0;
    m.castShadow = shadow;
    m.receiveShadow = true;
    batches.push(m);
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
  const stone = new T.IcosahedronGeometry(1, 3),
    vertices = stone.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(vertices, i);
    v.multiplyScalar(
      0.95 +
        0.085 * Math.sin(7 * v.x + 5 * v.y - 3 * v.z) +
        0.047 * Math.cos(11 * v.z - 3 * v.y),
    );
    vertices.setXYZ(i, v.x, v.y, v.z);
  }
  stone.computeVertexNormals();
  const normal = stone.attributes.normal;
  for (let i = 0; i < vertices.count; i++) {
    const v = new T.Vector3()
      .fromBufferAttribute(normal, i)
      .lerp(new T.Vector3().fromBufferAttribute(vertices, i).normalize(), 0.59)
      .normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  const rock = batch(stone, 14200, true, map);
  const trunk = batch(new T.CylinderGeometry(0.65, 1, 1, 10), 7500);
  // Preserve the exact v1.1.0 placement stream after retiring the old needle painter.
  seed = 1411461646; // Park-Miller state after 574800 draws from seed 875.
  const needles = firTexture(0),
    spruce = firTexture(1);
  const foliage = batch(new T.PlaneGeometry(), 22500, true, needles);
  // Staggered whorls around each trunk add volume viewed from above and below.
  const boughs = new T.BufferGeometry(),
    points: number[] = [],
    uv: number[] = [];
  for (let j = 0; j < 46; j++) {
    const u = j / 46,
      a = j * 2.4,
      len = (0.08 + 0.2 * u) * (0.86 + 0.15 * Math.sin(7 * j));
    const y = 0.45 - u * 0.73,
      dx = Math.cos(a),
      dz = Math.sin(a);
    for (const [out, side] of [
      [0, -1],
      [1, -1],
      [0, 1],
      [0, 1],
      [1, -1],
      [1, 1],
    ]) {
      points.push(
        len * (dx * out - dz * side * 0.26),
        y - out * 0.085 - 0.018 * side,
        len * (dz * out + dx * side * 0.26),
      );
      uv.push(0.5 + side * 0.44, 0.16 + out * 0.79);
    }
  }
  boughs.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  boughs.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  boughs.computeVertexNormals();
  const canopy = batch(boughs, 8500, true, needles);
  const stalk = batch(tuft, 75000, false);
  const marker = batch(new T.BoxGeometry(), 4000);
  for (let j = 0; j < 13500; j++) {
    const z = 128 - rand() * (128 - end);
    const route = forks.findIndex((f) => -z > f.from && -z < f.to) + 1;
    const x =
      branch(z, rand() < 0.4 ? route : 0) +
      (rand() > 0.5 ? 1 : -1) * (4.5 + rand() ** 2 * 220);
    const { dist } = nearest(x, z);
    if (dist < 4.5 || Math.abs(z + 1130) < 8) continue;
    const y = surface(x, z),
      r = 0.1 + rand() ** 4 * Math.min(4, (dist - 3.2) * 0.26);
    const stoneHeight = r * (0.4 + rand()),
      shade = 0.55 + rand() * 0.64,
      yaw = rand() * 6;
    obstacles.add("rock", x, y - 0.08, z, r, stoneHeight, yaw);
    rock(
      x,
      y - 0.08,
      z,
      r,
      stoneHeight,
      r * 0.85,
      y > 210 ? 0x818486 : 0x857970,
      shade,
      yaw,
    );
    if (
      j < 7500 &&
      y < 181 + rand() * 17 &&
      dist > 6 &&
      Math.abs(x - road(z)) > 7 &&
      Math.sin(x * 0.15 + z * 0.062) + rand() > 0.26
    ) {
      const h = 3 + rand() * 10;
      if (z < -2800 && Math.abs(x - gorge(-z).x) < gorge(-z).width + 3) {
        rand();
        continue;
      }
      shadeField.plant(x, z, h);
      obstacles.add("tree", x, y + h * 0.4 - 0.35, z, h * 0.022, h * 0.84);
      trunk(x, y + h * 0.4 - 0.35, z, h * 0.022, h * 0.84, h * 0.022, 0x473425);
      canopy(
        x,
        y + h * 0.5,
        z,
        h,
        h,
        h,
        0x638453,
        0.88 + Math.sin(x) * 0.17,
        x,
      );
      for (let k = 0; k < 3; k++) {
        foliage(
          x,
          y + h * 0.5,
          z,
          h * 0.48,
          h,
          1,
          0x426342,
          0.8 + rand() * 0.35,
          (k * Math.PI) / 3 + x,
        );
      }
    }
    if (j < 12500 && y < 204 && dist < 36)
      for (let a = 0; a < 6; a++) {
        const xx = x + rand() * 3 - 1.5,
          zz = T.MathUtils.clamp(z + rand() * 3, end + 1, start - 1);
        if (nearest(xx, zz).dist < 3.9) continue;
        const h = 0.12 + rand() * 0.45;
        stalk(
          xx,
          surface(xx, zz) + h * 0.4,
          zz,
          0.49,
          h,
          0.49,
          0xb2a355,
          0.5 + rand(),
          rand() * 6,
        );
      }
  }
  for (let m = 85; m < silkRoute.length - 60; m += 30) {
    const a = silkRoute.sample(m),
      b = silkRoute.sample(m + 1);
    const x = a.x + 4.1 * (b.s - a.s),
      z = -a.s + 4.1 * (b.x - a.x),
      y = surface(x, z);
    marker(x, y + 0.54, z, 0.14, 1.08, 0.14, 0xd8d0ad);
    marker(x, y + 0.94, z, 0.15, 0.22, 0.15, 0xd14c1b);
  }
  for (const id of [0, 1, 2, 3])
    for (
      let z = id ? -forks[id - 1].from - 12 : 90;
      z > (id ? -forks[id - 1].to : end + 5);
      z -= id ? 28 : 36
    )
      if (z >= -3560)
        for (const s of id ? [forks[id - 1].side] : [-1, 1]) {
          const x =
              branch(z, id) +
              s *
                (id === 4
                  ? 4.3 *
                    Math.hypot(1, (branch(z + 1, id) - branch(z - 1, id)) * 0.5)
                  : id
                    ? 2.9
                    : 3.65 * winterScale(z)),
            y = surface(x, z);
          marker(x, y + 0.39, z, 0.13, 0.98, 0.13, 0xe4d9bc);
          marker(x, y + 0.72, z, 0.14, 0.22, 0.14, 0x292a27);
          marker(
            x,
            y + 0.72,
            z + 0.074,
            0.09,
            0.115,
            0.02,
            id ? 0x35e5d3 : 0xef5821,
          );
        }

  for (let z = -3669; z < 2035; z += z < -3559 ? 5 : 29) {
    for (const id of z < -3560 ? [6, 5] : [5]) {
      const x =
        branch(z, id) +
        (id === 5 ? -1 : 1) *
          5.5 *
          Math.hypot(1, (branch(z + 1, id) - branch(z - 1, id)) * 0.5);
      marker(x, surface(x, z) + 0.61, z, 0.23, 1.32, 0.23, 0xf5a13d);
    }
  }
  // Reflective stakes mark the desert track through the dune field.
  for (let z = 150; z < 2160; z += 180) {
    const x = road(z) + 4.5,
      y = surface(x, z);
    marker(x, y + 0.65, z, 0.085, 1.35, 0.085, 0x5b4436);
    marker(x, y + 1.22, z, 0.236, 0.29, 0.104, 0xf06112);
    marker(x, y + 1.22, z, 0.238, 0.092, 0.105, 0xffefc2);
  }
  for (let i = 0; i <= 20; i++) {
    const a = (Math.PI * Math.min(i, 8)) / 8;
    const z =
      i <= 8 ? bendZ + (bendRadius + 4.8) * Math.sin(a) : bendZ - 17 * (i - 8);
    const x =
      i <= 8 ? bendX + (bendRadius + 4.8) * Math.cos(a) : returnLane(z) - 4.8;
    const y = surface(x, z);
    marker(x, y + 0.6, z, 0.1, 1.2, 0.1, 0x533728);
    marker(x, y + 1.13, z, 0.25, 0.31, 0.18, 0xff7314);
    marker(x, y + 1.13, z, 0.26, 0.1, 0.19, 0xfff4cc);
  }
  // Exposed river stones on either bank leave a clear lane for the crossing.
  for (let i = 0; i < 580; i++) {
    const offset = (rand() > 0.5 ? 1 : -1) * (5 + rand() * 47);
    const x = road(-1130) + offset,
      z =
        -1130 -
        3 * Math.sin(offset * 0.048) +
        (rand() > 0.5 ? 1 : -1) * (3.7 + rand() * 4.8);
    const r = 0.045 + rand() ** 4 * 0.69,
      y = surface(x, z) - 0.05,
      yaw = rand() * 6;
    if (nearest(x, z).dist < 4.6) continue;
    rock(x, y, z, r, r * 0.73, r * 0.85, 0x6d746f, 0.6 + rand() * 0.48, yaw);
    obstacles.add("rock", x, y, z, r, r * 0.73, yaw);
  }
  // Patches of grass, scree and gravel collect near the shoulders.
  const scree = batch(new T.IcosahedronGeometry(1, 0), 28000, false);
  for (let i = 0; i < 28000; i++) {
    const z = 90 - rand() * 3630,
      id = forks.findIndex((f) => -z > f.from && -z < f.to) + 1;
    const route = rand() < 0.42 ? id : 0;
    const x =
      branch(z, route) +
      (rand() > 0.5 ? 1 : -1) * ((route ? 2.1 : 2.8) + rand() ** 2 * 4);
    const y = surface(x, z),
      r = 0.022 + rand() ** 3 * 0.135;
    scree(
      x,
      y,
      z,
      r,
      r * 0.45,
      r * 0.74,
      y > 210 ? 0x919699 : 0x8a745a,
      0.45 + rand(),
      rand() * 6,
    );
    if (y > 200 || Math.abs(z + 1130) < 7 || nearest(x, z).dist < 3.85)
      continue;
    for (let k = 0; k < 3; k++) {
      const xx = x + rand() - 0.5,
        zz = z + rand() - 0.5,
        h = 0.15 + rand() * 0.35;
      stalk(
        xx,
        surface(xx, zz) + h * 0.39,
        zz,
        0.4,
        h,
        0.4,
        0xa5a14f,
        0.52 + rand() * 0.7,
        rand() * 6,
      );
    }
  }
  // Tawny scrub and eroded boulders in the southern basin.
  const talus = batch(new T.IcosahedronGeometry(1, 0), 13200, false);
  const rust = batch(stone, 3400, true, map),
    scrub = batch(tuft, 15000, false);
  for (let j = 0; j < 3300; j++) {
    const z = 140 + rand() * 2050,
      x = road(z) + (rand() > 0.5 ? 1 : -1) * (5 + rand() ** 2 * 200);
    if (z > 1220 && rand() < 0.72) continue;
    const y = surface(x, z),
      r =
        0.08 + rand() ** 4 * Math.min(3.8, (Math.abs(x - road(z)) - 4) * 0.32);
    const h = r * (0.35 + rand() * 0.7),
      yaw = rand() * 6;
    const clear = z <= 1880 || nearest(x, z).dist > 4.2 + r;
    if (clear && nearest(x, z).dist > r + 3.7)
      obstacles.add("rock", x, y - 0.045, z, r, h, yaw);
    // Scatter small fragments without advancing the obstacle random stream.
    if (clear && r > 0.44)
      for (let i = 0; i < 4; i++) {
        const a = hash(j, i) * 6.28,
          radius = r * (1 + hash(i + 5, j) * 0.52),
          size = 0.048 + 0.125 * hash(j + 12, i);
        const px = x + Math.sin(a) * radius,
          pz = z + Math.cos(a) * radius;
        talus(
          px,
          surface(px, pz),
          pz,
          size,
          size * 0.63,
          size * 0.83,
          0x995b42,
          0.6 + hash(j, i + 6) * 0.53,
          a,
        );
      }
    const shade = 0.55 + rand() * 0.46;
    if (clear && nearest(x, z).dist > r + 3.7)
      rust(x, y - 0.045, z, r, h, r * 0.85, 0x89796e, shade, yaw);
    for (let k = 0; k < 5; k++) {
      const xx = x + rand() * 4 - 2,
        zz = z + rand() * 4 - 2;
      if (Math.abs(xx - road(zz)) < 4) continue;
      if (zz > 1880 && nearest(xx, zz).dist < 4) {
        rand();
        rand();
        rand();
        continue;
      }
      scrub(
        xx,
        surface(xx, zz) + 0.13,
        zz,
        0.74,
        0.31 + rand() * 0.52,
        0.74,
        0xbfa05b,
        0.45 + rand() * 0.48,
        rand() * 6,
      );
    }
  }
  // Snow-dusted conifers below the highest ridge.
  const snowNeedles = firTexture(1, true);
  const frosted = batch(new T.PlaneGeometry(), 3000, true, snowNeedles);
  const winterTrunks = batch(new T.CylinderGeometry(0.65, 1, 1, 7), 1000);
  for (let i = 0; i < 1000; i++) {
    const z = -2560 - rand() * 580,
      x = road(z) + (rand() > 0.5 ? 1 : -1) * (7 + rand() ** 1.6 * 95);
    const y = surface(x, z),
      h = 3.2 + rand() * 7;
    if (y > 255 || Math.sin(x * 0.14 + z * 0.09) + rand() < 0.1) continue;
    shadeField.plant(x, z, h);
    obstacles.add("tree", x, y + h * 0.36, z, h * 0.019, h * 0.86);
    canopy(x, y + h * 0.49, z, h, h, h, 0xb6cfda, 0.95, x);
    winterTrunks(x, y + h * 0.36, z, h * 0.019, h * 0.86, h * 0.019, 0x534641);
    for (let k = 0; k < 3; k++)
      frosted(
        x,
        y + h * 0.49,
        z,
        h * 0.58,
        h,
        1,
        0xf2f7ff,
        0.82 + rand() * 0.32,
        (k * Math.PI) / 3 + x,
      );
  }
  // Patchy understory along the road verge. Keep the collider seed independent.
  seed = 4521;
  const verge = batch(tuft, 90000, false);
  for (let j = 0; j < 3300; j++) {
    const z = 2140 - rand() * 4700,
      x = road(z) + (rand() < 0.5 ? -1 : 1) * (4.6 + rand() ** 2 * 18);
    const arid = z > 185;
    if ((arid && rand() < 0.74) || Math.abs(z + 1130) < 9) continue;
    const y = surface(x, z);
    if (y > 204) continue;
    for (let i = 0; i < 6; i++) {
      const px = x + rand() * 1.55 - 0.77,
        pz = z + rand() * 1.7 - 0.85;
      const h = 0.07 + rand() ** 2 * (arid ? 0.29 : 0.39);
      verge(
        px,
        surface(px, pz) + h * 0.41,
        pz,
        0.22 + h,
        h,
        0.22 + h,
        arid ? 0xc39f54 : rand() < 0.47 ? 0x84853c : 0x616734,
        0.56 + rand() * 0.65,
        rand() * 6,
      );
    }
  }
  // Crossed needle cards keep the forest skyline when the mesh clusters fade.
  const silhouettes = batch(new T.PlaneGeometry(), 1300, false, needles);
  for (const a of sites)
    if (a.kind < 2) {
      for (const angle of [a.yaw, a.yaw + Math.PI / 2])
        silhouettes(
          a.x,
          a.y,
          a.z,
          a.w * (a.kind === 0 ? 1.19 : 0.97),
          a.h * 0.96,
          1,
          0x51683c,
          0.85,
          angle,
        );
    }
  // Cluster roadside grasses and scree outside the running line.
  const bank = batch(tuft, 18000, false);
  const chips = batch(new T.IcosahedronGeometry(1, 0), 4500, false);
  for (let i = 0; i < 18000; i++) {
    const z = -302 - hash(i, 88) * 249,
      t = (branch(z + 1, 1) - branch(z - 1, 1)) * 0.5;
    const edge =
      i < 4500 ? 0.32 + hash(i, 78) * 4.3 : 2.12 + hash(i, 78) ** 2 * 3.6;
    const x = branch(z, 1) + (i % 2 ? 1 : -1) * edge * Math.hypot(1, t);
    const y = surface(x, z),
      shade = 0.52 + 0.31 * Math.sin(z * 0.4) + 0.36 * hash(i, 45);
    if (i < 4500) {
      const size = 0.022 + hash(i, 97) ** 4 * 0.099;
      chips(x, y, z, size, size * 0.48, size * 0.81, 0x978678, shade, i);
    } else if (Math.sin(z * 0.79 + x * 0.37) + hash(i, 95) > 0.05) {
      const h = 0.18 + hash(i, 99) * 0.43;
      bank(x, y + h * 0.37, z, 0.46, h, 0.45, 0x869343, shade + 0.14, i);
    }
  }
  // Plant in irregular drifts on both sides of the existing trail network.
  const meadow = batch(tuft, 215000, false);
  const blossom = new T.OctahedronGeometry(1);
  const flowers = blossom.attributes.position;
  for (let i = 0; i < flowers.count; i++)
    if (flowers.getY(i) < 0) flowers.setY(i, -9);
  const flower = batch(blossom, 9600, false);
  for (let i = 0; i < 43000; i++) {
    const z = i < 28000 ? 56 - hash(i, 41) * 2270 : -835 - hash(i, 41) * 436;
    const route = forks.findIndex((f) => -z > f.from && -z < f.to) + 1;
    const id = hash(i, 42) < 0.36 ? route : 0;
    const x =
      branch(z, id) +
      (i % 2 ? 1 : -1) * ((id ? 2.63 : 3.6) + hash(i, 43) ** 1.8 * 11);
    if (Math.abs(z + 1130) < 9 || noise(x, z, 5) < 0.3) continue;
    const moisture = 0.65 * noise(x, z, 18) + 0.35 * noise(x, z, 4);
    const grade = Math.hypot(
      height(x + 1, z) - height(x, z),
      height(x, z + 1) - height(x, z),
    );
    if (grade > 0.48 + 0.42 * hash(i, 73)) continue;
    const spread = 0.66 + 1.18 * hash(i, 74);
    const hue = hash(i, 46) * 0.55 + 0.45 * (1 - moisture);
    for (let j = 0; j < 5; j++) {
      const u = x + spread * (hash(i, 47 + j) - 0.5),
        v = z + spread * (hash(i, 57 + j) - 0.5);
      if (nearest(u, v).dist < (id ? 2.12 : 3.05)) continue;
      const y = surface(u, v),
        h =
          (0.14 + 0.51 * hash(i, 67 + j)) *
          (0.54 + moisture) *
          Math.max(0.42, 1 - grade * 0.67);
      if (y > 190) continue;
      meadow(
        u,
        y + 0.34 * h,
        v,
        0.52,
        h,
        0.52,
        hue > 0.68 ? 0xbba36a : hue > 0.48 ? 0x939151 : 0x697941,
        0.83 + 0.47 * hash(i, 87 + j),
        hash(i, 97 + j) * 6.28,
      );
      if (
        j < 2 &&
        hue > 0.73 &&
        y < 151 &&
        Math.abs(height(u + 1, v) - y) < 0.4
      ) {
        flower(
          u,
          y + h * 0.42,
          v,
          0.022,
          h * 0.061,
          0.022,
          hue > 0.95 ? 0xffce4e : 0xeee7cd,
        );
      }
    }
  }
  // Clustered stands beyond the shoulders. Trunk obstacles use the existing spatial index.
  const woodsGeometry = crownCard(),
    nearFir = crownFan(14),
    barkGeometry = new T.CylinderGeometry(0.35, 1, 1, 9);
  const woods = batch(woodsGeometry, 260000, false, spruce);
  const bark = batch(barkGeometry, 130000, false);
  const spacing = new Spacing();
  for (let i = 0; i < 128000; i++) {
    const z =
        i >= 63000
          ? -hash(i, 166) * 2500
          : i < 40500
            ? 78 - hash(i, 166) * 2520
            : -636 - hash(i, 166) * 804,
      x =
        road(z) +
        (i % 2 ? 1 : -1) *
          (i >= 63000 ? 52 + hash(i, 172) * 357 : 18 + hash(i, 172) * 312);
    if (Math.abs(z + 1130) < 14 || nearest(x, z).dist < 16) continue;
    const humidity = 0.68 * noise(x, z, 56) + 0.32 * noise(x, z, 15);
    if (humidity < (i >= 63000 ? 0.37 : 0.35) + 0.14 * hash(i, 171)) continue;
    const y = surface(x, z);
    if (
      y > 182 + hash(i, 173) * 23 ||
      Math.hypot(height(x + 1, z) - y, height(x, z + 1) - y) > 0.84
    )
      continue;
    const h = (5 + hash(i, 174) * 11) * (0.68 + humidity * 0.57);
    if (!spacing.accept(x, z, 1.2 + 0.128 * h)) continue;
    const angle = hash(i, 175) * Math.PI,
      w = h * (0.23 + 0.18 * hash(i, 176));
    shadeField.plant(x, z, h);
    obstacles.add("tree", x, y + h * 0.37 - 0.31, z, h * 0.012, h * 0.79);
    bark(x, y + h * 0.37 - 0.31, z, h * 0.012, h * 0.79, h * 0.012, 0x43362e);
    for (const turn of [angle, angle + Math.PI / 2])
      woods(
        x,
        y + h * 0.43,
        z,
        w,
        h,
        w,
        humidity > 0.63 ? 0x3d5749 : i % 3 ? 0x536344 : 0x787e4f,
        0.68 + hash(i, 177) * 0.52,
        turn,
      );
  }
  const thorns = willow(),
    sage = batch(thorns, 12000, false);
  for (let j = 0; j < 4400; j++) {
    const z = 305 + hash(j, 819) * 1820,
      x =
        road(z) +
        (hash(j, 262) > 0.5 ? -1 : 1) * (2.5 + hash(j, 599) ** 2 * 53);
    if (
      nearest(x, z).dist < 2.55 ||
      noise(x, z, 8) < 0.43 ||
      Math.abs(surface(x + 1, z) - surface(x, z)) > 0.56
    )
      continue;
    const w = 0.35 + hash(j, 33) * 0.85;
    for (let i = 0; i < 3; i++) {
      const u = x + hash(j, i) * w,
        v = z + hash(i, j) * w;
      sage(
        u,
        surface(u, v) - 0.04,
        v,
        w,
        w * (0.44 + 0.49 * hash(i + 21, j)),
        w,
        i === 0 ? 0x565530 : i === 1 ? 0x777345 : 0x978359,
        0.78 + hash(i, j) * 0.34,
        hash(j, i) * 6.28,
      );
    }
  }
  const twigs = thorns,
    shrubs = batch(twigs, 20400, false);
  for (let i = 0; i < 5100; i++) {
    const z = 720 - 3050 * hash(i, 280),
      x = road(z) + (i % 2 ? 1 : -1) * (4.75 + hash(i, 281) ** 1.6 * 33);
    const arid = z > 175;
    if (noise(x, z, 17) < (arid ? 0.62 : 0.435) || Math.abs(z + 1130) < 11)
      continue;
    const size = (0.36 + hash(i, 283) * 0.72) * (arid ? 0.6 : 1);
    for (let j = 0; j < 4; j++) {
      const u = x + 2.4 * (hash(i, 284 + j) - 0.5),
        v = z + 2.4 * (hash(i, 289 + j) - 0.5);
      if (nearest(u, v).dist < 4) continue;
      const y = surface(u, v);
      if (y > 192 || Math.abs(height(u + 1, v) - y) > 0.53) continue;
      const h = size * (0.6 + 0.52 * hash(i, 299 + j));
      shrubs(
        u,
        y - 0.055,
        v,
        h,
        h,
        h,
        arid ? 0xad915d : i % 3 ? 0x7f8e43 : 0x9a9e4e,
        0.74 + hash(i, 312 + j) * 0.38,
        i + j * 2.4,
      );
    }
  }
  const snowFans = crownFan(4),
    snowFir = batch(snowFans, 9000, false, snowNeedles);
  const snowBarkGeometry = new T.CylinderGeometry(0.35, 1, 1, 5),
    snowBark = batch(snowBarkGeometry, 4500, false);
  for (let i = 0; i < 4500; i++) {
    const z = -2490 - hash(i, 841) * 1050,
      x =
        road(z) +
        (i % 3 ? -1 : 1) *
          (z < -2830
            ? 7 * winterScale(z) + hash(i, 842) ** 2 * 91
            : 27 + hash(i, 842) * 140);
    if (
      noise(x, z, 33) < 0.51 ||
      (z < -2830 && x > road(z) && x < gorge(-z).x && i % 5)
    )
      continue;
    const y = surface(x, z);
    if (
      (z > -2800 && y > 253) ||
      Math.abs(height(x + 1, z) - y) > 1.12 ||
      (z < -2800 && (Math.abs(x - gorge(-z).x) < 12 || nearest(x, z).dist < 6))
    )
      continue;
    const h =
      (4 + hash(i, 846) * 9) * (1 - 0.44 * T.MathUtils.smoothstep(y, 191, 253));
    shadeField.plant(x, z, h);
    obstacles.add("tree", x, y + h * 0.39, z, h * 0.014, h * 0.81);
    snowBark(x, y + h * 0.39, z, h * 0.014, h * 0.81, h * 0.014, 0x594d46);
    for (const a of [i, i + Math.PI / 2])
      snowFir(
        x,
        y + h * 0.475,
        z,
        h * 0.43,
        h,
        h * 0.43,
        z < -2800 ? 0xf3f8ff : 0xc1d4d3,
        0.73 + hash(i, 847) * 0.39,
        a,
      );
  }
  // Downhill drainage pockets retain denser fir stands. Reduce crown height
  // through the frost line and leave exposed ridges and switchbacks clear.
  for (let i = 0; i < 132000; i++) {
    const x = 105 + hash(i, 2811) * 1250,
      z = -35 - hash(i, 2812) * 1175;
    const pocket = noise(x, z, 63) * 0.67 + noise(x, z, 19) * 0.33;
    if (pocket < 0.29 + 0.22 * hash(i, 2813) || nearest(x, z).dist < 7)
      continue;
    const y = surface(x, z);
    if (
      y < 38 ||
      y > 740 + 110 * pocket ||
      Math.hypot(height(x + 1, z) - y, height(x, z + 1) - y) > 1.32
    )
      continue;
    const frost = T.MathUtils.smoothstep(y + 36 * hash(i, 2814), 555, 760);
    const h = (6 + hash(i, 2815) * 10) * (1 - 0.55 * frost),
      w = h * (0.27 + 0.15 * hash(i, 2816));
    if (!spacing.accept(x, z, 1.1 + h * 0.14)) continue;
    shadeField.plant(x, z, h);
    const yaw = hash(i, 2817) * Math.PI;
    const tint = new T.Color(i % 3 ? 0x465b38 : 0x596b43)
      .lerp(new T.Color(0xd3dfe9), frost)
      .getHex();
    obstacles.add("tree", x, y + h * 0.37 - 0.31, z, h * 0.014, h * 0.79);
    bark(x, y + h * 0.37 - 0.31, z, h * 0.014, h * 0.79, h * 0.014, 0x594337);
    for (const a of [yaw, yaw + Math.PI / 2])
      woods(x, y + h * 0.43, z, w, h, w, tint, 0.7 + 0.35 * hash(i, 2818), a);
  }
  const grove = cedarStand(spacing);
  const trunks = batch(barkGeometry, grove.length, false);
  const crowns = batch(woodsGeometry, grove.length * 3, false, needles);
  const bracken = batch(twigs, grove.length * 3, false);
  const litter = batch(tuft, grove.length * 12, false);
  grove.forEach(({ x, y, z, h, w, root, yaw, moisture }, i) => {
    const radius = 0.12 + h * 0.008;
    shadeField.plant(x, z, h);
    obstacles.add("tree", x, y + h * 0.39 - 0.25, z, radius, h * 0.78);
    trunks(
      x,
      y + h * 0.39 - 0.25,
      z,
      radius,
      h * 0.78,
      radius,
      0x584334,
      0.75 + 0.4 * moisture,
      yaw,
    );
    for (let j = 0; j < 3; j++) {
      const crown = h - root;
      crowns(
        x,
        y + root + crown * 0.5,
        z,
        w * (0.88 + j * 0.1),
        crown,
        w,
        moisture > 0.56 ? 0x375844 : 0x56663d,
        0.82 + 0.23 * hash(i, 511 + j),
        yaw + (j * Math.PI) / 3,
      );
      const a = yaw + j * 2.4;
      const u = x + 2.1 * Math.cos(a),
        v = z + 2.1 * Math.sin(a);
      if (nearest(u, v).dist < 4.3) continue;
      const size = 0.28 + 0.77 * hash(i, 520 + j);
      bracken(
        u,
        surface(u, v) - 0.06,
        v,
        size * 1.5,
        size,
        size * 1.5,
        0x647336,
        0.67 + moisture * 0.53,
        a,
      );
      for (let k = 0; k < 4; k++) {
        const tx = u + hash(i, 600 + j * 4 + k) - 0.5,
          tz = v + hash(i, 620 + j * 4 + k) - 0.5;
        litter(
          tx,
          surface(tx, tz) + 0.085,
          tz,
          0.55,
          0.31,
          0.55,
          0x798444,
          0.73,
          a + k,
        );
      }
    }
  });
  // Follow the surveyed tangent rather than offsetting by world X on hairpins.

  function plantEdge(
    x: number,
    z: number,
    nx: number,
    nz: number,
    i: number,
    edge: number,
  ) {
    const side = i % 2 ? 1 : -1;
    const r = side * (edge + 0.25 + 1.7 * hash(i, 801) ** 2);
    const a = x + nx * r,
      b = z + nz * r;
    const damp = noise(a, b, 9) * 0.7 + noise(a, b, 2.5) * 0.3;
    if (damp < 0.24 || nearest(a, b).dist < edge - 0.25) return;
    const y = surface(a, b);
    if (y > 610 || Math.abs(height(a + 0.7, b) - y) > 0.91) return;
    const dry = b > 200;
    const h = (0.12 + 0.32 * hash(i, 802)) * (0.55 + damp) * (dry ? 0.58 : 1);
    verge(
      a,
      y + h * 0.36,
      b,
      0.47,
      h,
      0.47,
      dry ? 0xb9a66d : i % 3 ? 0x879344 : 0x9b9849,
      0.7 + hash(i, 803) * 0.42,
      i * 2.4,
    );
  }
  for (let i = 0; i < 68000; i++) {
    if (i < 46500) {
      const m = hash(i, 805) * silkRoute.length;
      const a = silkRoute.sample(m),
        b = silkRoute.sample(m + 1);
      plantEdge(a.x, -a.s, b.s - a.s, b.x - a.x, i, 3.15);
    } else {
      const z = 2070 - hash(i, 806) * 4650,
        t = road(z + 0.5) - road(z - 0.5),
        k = Math.hypot(1, t);
      plantEdge(road(z), z, 1 / k, -t / k, i, 3.85);
    }
  }
  // Split instancing by position so the GPU can skip whole valleys.
  const brush = new Brush();
  for (const batch of batches) {
    if (
      batch.geometry === tuft ||
      batch.geometry === twigs ||
      (batch.material as T.MeshStandardMaterial).map === snowNeedles ||
      batch.geometry === woodsGeometry ||
      (batch.material as T.MeshStandardMaterial).map === needles
    )
      foliageMaterial(
        batch.material as T.MeshStandardMaterial | T.MeshLambertMaterial,
        batch.geometry === tuft,
        batch.geometry === woodsGeometry,
        batch.geometry === twigs,
        tracks,
      );
    const cellSize =
      batch.geometry === tuft || batch.geometry === twigs
        ? 24
        : batch.geometry === boughs || batch.geometry === stone
          ? 48
          : 96;
    const groups = new Map<string, number[]>();
    const matrix = new T.Matrix4(),
      color = new T.Color();
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, matrix);
      if (batch.geometry === tuft) {
        const x = matrix.elements[12],
          z = matrix.elements[14];
        if (
          z < 90 &&
          !(
            x > 105 &&
            z > -1240 &&
            matrix.elements[13] < 610 &&
            nearest(x, z).dist < 6
          )
        ) {
          const moisture =
            0.52 +
            0.22 * Math.sin(x * 0.24 + z * 0.37) +
            0.17 * Math.cos(z * 0.63 - x * 0.21);
          const slope =
            Math.hypot(
              height(x + 1, z) - height(x - 1, z),
              height(x, z + 1) - height(x, z - 1),
            ) * 0.5;
          const chance =
            T.MathUtils.smoothstep(moisture, 0.02, 0.45) *
            (1 - T.MathUtils.smoothstep(slope, 0.39, 0.88)) *
            (1 - T.MathUtils.smoothstep(matrix.elements[13], 145, 210));
          if (hash(Math.floor(x * 20), Math.floor(z * 20)) > chance) continue;
          batch.getColorAt(i, color);
          color.lerp(new T.Color(0x596529), 0.18 + 0.42 * noise(x, z, 5));
          batch.setColorAt(i, color);
        }
      }
      const key =
        Math.floor(matrix.elements[12] / cellSize) +
        "," +
        Math.floor(matrix.elements[14] / cellSize);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(i);
    }
    for (const [key, indices] of groups) {
      const [a, b] = key.split(",").map(Number);
      const mesh = new T.InstancedMesh(
        batch.geometry,
        batch.material,
        indices.length,
      );
      mesh.castShadow = batch.castShadow;
      mesh.receiveShadow = true;
      indices.forEach((index, i) => {
        batch.getMatrixAt(index, matrix);
        batch.getColorAt(index, color);
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      // Compute bounds with every instance present before density controls
      // reduce the count. Three tests this sphere for each camera and light.
      mesh.computeBoundingSphere();
      mesh.boundingSphere!.radius += 2;
      if (
        mesh.geometry === tuft ||
        (mesh.geometry instanceof T.IcosahedronGeometry && !mesh.castShadow)
      )
        brush.register(mesh, mesh.geometry !== tuft);
      clusters.push({
        capacity: mesh.count,
        mesh,
        x: (a + 0.5) * cellSize,
        z: (b + 0.5) * cellSize,
        rock: mesh.geometry === stone,
        limit:
          batch.geometry === twigs
            ? 105
            : batch.geometry === snowFans || batch.geometry === snowBarkGeometry
              ? 410
              : batch.geometry === tuft
                ? 101
                : batch.geometry === woodsGeometry
                  ? 815
                  : batch.geometry === barkGeometry
                    ? 315
                    : mesh.geometry === boughs
                      ? 141
                      : mesh.castShadow
                        ? 620
                        : 172,
      });
    }
    batch.dispose();
  }
  // Cull whole sectors before per-cell LOD work and scene traversal. Each
  // render pass retains its own frustum, including mirrors and shadow maps.
  const sectors = new Map<
    string,
    {
      group: T.Group;
      cells: typeof clusters;
      x: number;
      z: number;
      limit: number;
    }
  >();
  const size = 192;
  for (const cell of clusters) {
    const a = Math.floor(cell.x / size),
      b = Math.floor(cell.z / size);
    const key = [a, b, cell.limit].join(",");
    let sector = sectors.get(key);
    if (!sector) {
      const group = new T.Group();
      group.matrixAutoUpdate = false;
      scene.add(group);
      sector = {
        group,
        cells: [],
        x: (a + 0.5) * size,
        z: (b + 0.5) * size,
        limit: cell.limit,
      };
      sectors.set(key, sector);
    }
    sector.cells.push(cell);
    cell.mesh.matrixAutoUpdate = false;
    sector.group.add(cell.mesh);
  }
  return {
    sky,
    range,
    caustics,
    layers,
    materials,
    brush,
    update: (x: number, z: number, density = 1, reach = 1) => {
      update(x, z);
      gravelCells(x, z, density);
      tracks?.update(x, z);
      refine(x, z);
      for (const sector of sectors.values()) {
        const dx = Math.max(0, Math.abs(x - sector.x) - size / 2);
        const dz = Math.max(0, Math.abs(z - sector.z) - size / 2);
        sector.group.visible = dx * dx + dz * dz < (sector.limit * reach) ** 2;
        if (!sector.group.visible) continue;
        for (const cell of sector.cells) {
          const dist = (cell.x - x) ** 2 + (cell.z - z) ** 2;
          cell.mesh.visible = dist < (cell.limit * reach) ** 2;
          if (!cell.mesh.visible) continue;
          if (
            cell.mesh.geometry === tuft ||
            cell.mesh.geometry === closeGrass ||
            cell.mesh.geometry === twigs
          )
            cell.mesh.count = Math.floor(cell.capacity * density);
          if (cell.mesh.geometry === tuft && dist < 36 ** 2)
            cell.mesh.geometry = closeGrass;
          else if (cell.mesh.geometry === closeGrass && dist > 43 ** 2)
            cell.mesh.geometry = tuft;
          // Reuse the same instanced groups for nearby sun shadow passes.
          if (
            cell.mesh.geometry === woodsGeometry ||
            cell.mesh.geometry === nearFir ||
            cell.mesh.geometry === snowFans ||
            cell.mesh.geometry === snowBarkGeometry ||
            cell.mesh.geometry === barkGeometry
          )
            cell.mesh.castShadow = dist < 146 ** 2;
          if (cell.mesh.geometry === woodsGeometry && dist < 145 ** 2)
            cell.mesh.geometry = nearFir;
          else if (cell.mesh.geometry === nearFir && dist > 168 ** 2)
            cell.mesh.geometry = woodsGeometry;
          if (cell.rock)
            cell.mesh.geometry = dist > 122 ** 2 ? distantRock : stone;
        }
      }
    },
  };
}
