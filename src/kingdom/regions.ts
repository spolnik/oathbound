import * as T from "three";
import { randomFor, type Land } from "./land";
import { roadCurves, th, tw } from "./paint";

// One tile of independent channels for eddies, rough stone and gravel.
// Interpolation in the sampler smooths motion. No per-frame CPU uploads.
export function scree() {
  const random = randomFor(21391);
  const pixels = Uint8Array.from({ length: 128 * 128 * 4 }, () =>
    Math.floor(256 * random()),
  );
  const texture = new T.DataTexture(pixels, 128, 128);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The route mask follows the drawn curves, including bends past settlements.
// Concentric strokes encode distance to the centreline without a readback.
export function highway(b: Land) {
  const sheet = document.createElement("canvas");
  sheet.width = Math.min(2560, b.cols * 15);
  sheet.height = Math.round((sheet.width * b.rows * th) / (b.cols * tw));
  const pen = sheet.getContext("2d", { alpha: false })!;
  pen.scale(sheet.width / (b.cols * tw), sheet.height / (b.rows * th));
  pen.lineCap = pen.lineJoin = "round";
  const curves = new Path2D();
  for (const curve of roadCurves(b)) curves.addPath(curve);
  for (let i = 1; i <= 8; i++) {
    pen.lineWidth = (9 - i) * 5;
    pen.strokeStyle = "rgb(" + Math.min(i * 32, 255) + ",0,0)";
    pen.stroke(curves);
  }
  return new T.CanvasTexture(sheet);
}

// Soil tint, worn road and shallow water, in the same display space as
// the painted map. In particular keep snow trails darker than the drifts.
const regions = [
  [0xb2c69a, 0xd7b27c, 0x68c9af],
  [0x7ca1a9, 0xa4846a, 0x5ba79b],
  [0xd6e5fc, 0x8795a1, 0xacf3ff],
  [0x83ffa5, 0xd1c4a0, 0x50f1cd],
  [0xddb689, 0xb99068, 0x5ea6b1],
  [0xe48a72, 0xba7954, 0xffbb33],
];
export function regionPalette(chapter: number) {
  const [turf, road, shallows] = regions[chapter].map((hex) =>
    new T.Color(hex).convertLinearToSRGB(),
  );
  return {
    turf: { value: turf },
    roadTone: { value: road },
    shallows: { value: shallows },
  };
}

// The second projection breaks up mirror seams. Keep a little of the
// underlying painted variation at every scale so districts still read.
export const regionSurface = `
uniform sampler2D province, routes, grit;
uniform vec3 turf,roadTone,shallows;
uniform float localArt,lava,ice;
vec3 terrain(vec3 base, vec2 p, vec3 n){
  vec3 grainA = texture2D(grain,p/382.).rgb;
  vec3 grainB = texture2D(grain,p/87.).rgb;
  vec3 gravel=texture2D(grit,p/261.).rgb;
  vec3 loam=texture2D(grit,p/1492.).rgb;
  vec2 q = p+7.*(loam.rg-.5)+9.*sin(p.yx*.035);
  vec3 tile=texture2D(province,q/243.).rgb;
  vec3 small=texture2D(province,(q.yx+0.32*q)/108.).rgb;
  vec3 coverTile=mix(tile,small,.30);
  float relief=dot(coverTile,vec3(.30,.53,.17));
  // Shallow relief on grass, shale and ash. Use the projected slope
  // so distant fields resolve to the larger hills as the view widens.
  vec2 ridge=vec2(dFdx(relief),dFdy(relief));
  vec3 normal=normalize(n+vec3(-ridge.x,0.,ridge.y)*1.45);
  float trail=texture2D(routes,coords).r;
  float debris=gravel.g*.61+loam.r*.39-.5;
  float grainy=grainB.r*.66+grainA.r*.34;
  float verge=trail+.47*debris+.20*(grainy-.49)+.11*(relief-.38);
  float wear=smoothstep(.28,.65,verge);
  float rut=1.-smoothstep(.019,.12,abs(trail-.73+.074*debris));
  float skyLight=dot(base,vec3(.26,.64,.10));
  vec3 turfColor=(.30*base+coverTile*(.40+turf*.76))*(.48+skyLight*.96);
  vec3 field=mix(base*(.74+.63*grainy),turfColor,localArt*.78);
  vec3 path=mix(roadTone,base,.26)*(.57+grainy*.66+relief*.16-.14*rut);
  path *= .92+.47*debris+.21*gravel.b;
  path+=smoothstep(.72,.93,gravel.r)*.21;
  path-=smoothstep(.72,.95,gravel.b)*.11;
  field*=.96+.12*loam.b;
  field+=smoothstep(.84,.98,gravel.b)*.19;
  vec3 lit=daylight(mix(field,path,wear),mix(normal,n,wear*.7));
  float shine=smoothstep(.16,.29,length(ridge))*smoothstep(.66,.93,relief);
  lit+=vec3(.23,.36,.4)*shine*(ice+wet*.45);
  // Heat in the fractured clinker is independent of cloud and night.
  float seam=smoothstep(.19,.62,tile.r-tile.g);
  lit+=vec3(1.,.31,.04)*seam*(.76+.18*sin(clockTime*2.+p.x*.05))*lava*localArt*(1.-wear);
  return lit;
}
vec3 current(vec2 p,float bank, float shade){
  float t=clockTime*mix(1.,.22,lava);
  vec2 uv=vec2(p.x,p.y)*vec2(.00067,.00128);
  vec3 a=texture2D(grit,uv*.62-vec2(.001,.014)*t).rgb;
  vec3 b=texture2D(grit,uv*1.83-vec2(-.004,.044)*t+.007*a.rg).rgb;
  vec3 c=texture2D(grit,uv*3.6-vec2(.002,.092)*t+.011*b.rg).rgb;
  float eddy=1.6*(a.r+b.g-1.);
  float wave=b.r*.36+c.r*.41+a.g*.23;
  float depth=smoothstep(.0,min(47.,bed.y),bank+eddy*4.);
  float foam=1.-smoothstep(.5,8.,bank+eddy*6.);
  float sparkle=smoothstep(.68,.87,wave);
  float wake=1.-smoothstep(0.,14.,abs(bank-4.-.24*(bed.z-18.)+eddy*5.));
  sparkle+=wake*wave*smoothstep(12.,35.,bed.z)*(1.-smoothstep(40.,115.,bed.z));
  vec3 shallowsColor=shallows*(.62+eddy*.14);
  vec3 deep=mix(vec3(.026,.135,.21),vec3(.035,.31,.39),smoothstep(-1.,1.,bed.x/bed.y));
  vec3 river=mix(shallowsColor,deep,depth);
  river+=vec3(.61,.86,.98)*(foam*.60+sparkle*.81+.25*(wave-.45)+.06*eddy);
  float frost=(1.-smoothstep(.1,.77,depth))*ice;
  river=mix(river,vec3(.68,.84,.93)+.15*eddy,frost*.74);
  float rapids=1.-smoothstep(3.,25.,bed.w+eddy*8.);
  river+=vec3(.66,.93,1.)*rapids*(.08+wave*.89+sparkle*.48);
  vec3 flow=river;
  if(lava>.5){
    // Cool basalt rafts drift with the middle current. Fissures, fast
    // ripples and the slower crust travel on separate time scales.
    vec2 raft=(p+vec2(0.,-t*19.))*.005+.037*(a.rb-.5);
    vec3 crust=texture2D(province,raft).rgb;
    float heat=smoothstep(.04,.96,.25*a.r+.42*b.g+.24*c.r+.39*depth);
    float fissure=smoothstep(.07,.53,crust.r-crust.g)*localArt;
    vec3 melt=mix(vec3(.16,.035,.012),vec3(1.,.27,.012),heat);
    melt+=vec3(.36,.43,.09)*smoothstep(.7,1.,heat);
    float plates=smoothstep(.40,.74,b.b*.35+a.g*.49+c.g*.16-.17*depth);
    flow=mix(melt,crust*.59,plates*localArt)+vec3(1.,.38,.05)*fissure;
  }
  return flow*mix(.39,1.,shade);
}
`;
