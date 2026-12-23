import * as T from "three";
import { farmstead } from "./farmstead";
import { noise, randomFor } from "./land";
import type { pieces } from "./valleyArt";
import type { ValleyGround } from "./valleyGround";

type Place = ReturnType<typeof pieces>["place"];

// Layer the foliage from dark branches to sunlit tips. The crown and trunk
// share one instance, including at the far camera.
export function broadleaf() {
  const pos: number[] = [],
    colors: number[] = [];
  const r = randomFor(203);
  const ball = new T.IcosahedronGeometry(1, 0).getAttribute("position");
  for (let i = 0; i < 6; i++) {
    const t = i * 2.39,
      a = i === 0 ? 0 : 0.16 + r() * 0.16,
      h = i === 0 ? 0.82 : 0.49 + r() * 0.25;
    for (let n = 0; n < ball.count; n++) {
      const u = ball.getX(n),
        v = ball.getY(n),
        w = ball.getZ(n);
      const x = a * Math.cos(t) + u * 0.31,
        z = a * Math.sin(t) + w * 0.31,
        y = h + v * (i ? 0.27 : 0.31);
      const l = 0.47 + (y - 0.45) * 1.48 + Math.sin(17 * x + 12 * z) * 0.12;
      pos.push(x, y, z);
      colors.push(l * (0.57 + 0.52 * y), l, l * 0.72);
    }
  }
  const trunk = new T.CylinderGeometry(0.047, 0.079, 0.62, 5, 1, true)
    .toNonIndexed()
    .getAttribute("position");
  for (let i = 0; i < trunk.count; i++) {
    pos.push(trunk.getX(i), trunk.getY(i) + 0.29, trunk.getZ(i));
    colors.push(0.61, 0.21, 0.08);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// A single hub-centred mesh lets all four sails turn together and cast
// the same moving silhouette without a separate shader for shadows.
export function windSails() {
  const positions: number[] = [],
    colors: number[] = [];
  const box = new T.BoxGeometry().toNonIndexed(),
    p = box.attributes.position;
  function plank(
    angle: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    hex: number,
  ) {
    const color = new T.Color(hex);
    for (let j = 0; j < p.count; j++) {
      const a = x + p.getX(j) * w,
        b = y + p.getY(j) * h;
      positions.push(
        a * Math.cos(angle) - b * Math.sin(angle),
        a * Math.sin(angle) + b * Math.cos(angle),
        z + l * p.getZ(j),
      );
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    plank(angle, 0, 0.406, 0, 0.045, 0.838, 0.057, 0x542a10);
    plank(angle, 0.082, 0.508, -0.022, 0.177, 0.578, 0.024, 0xf6e3b4);
    for (const at of [0.24, 0.49, 0.79])
      plank(angle, 0.087, at, 0, 0.19, 0.018, 0.02, 0x864127);
  }
  plank(0, 0, 0, 0, 0.145, 0.145, 0.168, 0xa47439);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// A broken ridge falls into a shadowed fault on one side and a brighter
// scree slope on the other. The same profile serves broad bluffs and spires.
export function outcrop() {
  const p: number[] = [],
    c: number[] = [];
  const sides = 9;
  const ring = (i: number, j: number) => {
    const a = (2 * Math.PI * (i % sides)) / sides;
    const seam = Math.sin(3 * a + 0.7),
      ledge = Math.cos(2 * a - 0.4);
    const r =
      [0.71, 0.51, 0.395, 0.43, 0.238][j] *
      (1 + 0.21 * seam + 0.08 * Math.sin(5 * a + j * 0.9));
    const rise = 0.106 * ledge + 0.088 * Math.sin(a + 0.57) + 0.051 * seam;
    return [
      Math.sin(a) * r + 0.029 * j,
      [-0.63, -0.028, 0.105, 0.148, 0.401][j] + rise * (j === 4 ? 1.18 : 0.78),
      Math.cos(a) * r + 0.018 * j,
    ];
  };
  for (let i = 0; i < sides; i++) {
    for (let j = 0; j < 4; j++) {
      const a = ring(i, j),
        b = ring(i + 1, j),
        d = ring(i, j + 1),
        e = ring(i + 1, j + 1);
      p.push(...a, ...b, ...e, ...a, ...e, ...d);
      const l = [0.61, 0.82, 0.39, 0.98][j] + 0.14 * Math.sin(i * 1.93);
      for (const f of [0.8, 0.84, 1.08, 0.8, 1.08, 1.02])
        c.push(l * f, l * f, l * f * 1.04);
    }
    p.push(...ring(i, 4), ...ring(i + 1, 4), 0.15, 0.663, 0.089);
    for (const l of [1.01, 1.14, 1.52]) c.push(l, l * 1.02, l * 0.95);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

// All parcels use world coordinates. Boundaries, drainage and furrows stay
// aligned when adjacent chunks have different terrain resolutions.
export const cropland = `
vec2 land=q/.45;
// Bend the survey around the slopes and offset every terrace independently.
// Vary each strip's width without a cell search in the fragment shader.
vec2 survey=mat2(.978,-.208,.208,.978)*land;
survey+=.19*sin(survey.yx*1.12)+.41*sin(survey.yx*.57+survey*.31);
survey.y+=.36*country.y+.08*(tufts-.65);
vec2 lots=survey/vec2(2.84,2.25);
float tier=floor(lots.y);
lots.x+=tier*.437+.115*sin(survey.y*1.27+tier)+.069*sin(survey.x*1.06);
vec2 edge=abs(fract(lots)-.5);
float strip=max(edge.x,edge.y)+.018*smoothstep(.29,.50,min(edge.x,edge.y))+.058*(tufts-.65);
// Match crop placement across tiles, even on distant patches. Sample
// the shared grain texture's cloud channel for uneven moisture and growth.
// Offset each terrace independently. Complementary x/z steps would put
// the same crop in a continuous diagonal across the valley.
vec2 parcel=floor(lots);
float crop=fract(parcel.x*.61803+fract(parcel.y*.75488)*3.31+.081+province*.173);
float managed=smoothstep(.23,.89,country.x+.23*(tufts-.65));
float damp=texture2D(map,land*.58).a;
float footprint=max(fwidth(land.x),fwidth(land.y));
float closeCrop=1.-smoothstep(.028,.103,footprint);
if(managed>.001){
  vec2 drill=mix(survey,survey.yx,step(.52,crop));
  drill.x+=.23*crop*drill.y;
  float speck=t.r-.72;
  float patchiness=smoothstep(.29,.72,damp+.29*speck);
  float smallRows=1.-smoothstep(.024,.068,footprint);
  vec3 field;
  if(crop<.14){
    // Broken plough furrows with a dark side and a sunlit lip.
    float clod=fract(drill.x*7.+.24*speck+.15*damp);
    field=mix(vec3(.64,.36,.19),vec3(1.37,.72,.36),patchiness);
    field*=1.+smallRows*(.54*clod-.27);
  }else if(crop<.347){
    // Standing barley, with broad drifts of ripening ears and wheel lanes.
    float track=abs(fract(drill.x*1.49)-.5);
    float rut=1.-smoothstep(.02,.068,abs(track-.115));
    field=mix(vec3(1.61,.94,.22),vec3(2.82,1.56,.54),patchiness);
    field*=1.+.82*speck-.34*rut*closeCrop;
  }else if(crop<.525){
    // Leafy strips, split into individual plants close to the camera.
    vec2 bed=drill*vec2(3.55,6.1)+vec2(.13*damp,.33*speck);
    bed.y+=floor(bed.x)*.416;
    vec2 plant=fract(bed)-.5;
    float row=1.-smoothstep(.16,.42,abs(plant.x)+.73*plant.y*plant.y+.32*speck);
    float crest=1.-smoothstep(.06,.3,length(plant+vec2(.088,.09)));
    vec3 leaves=mix(vec3(.24,.56,.24),vec3(.73,1.08,.32),patchiness);
    leaves+=vec3(.57,.44,.11)*crest*smallRows;
    vec3 soil=vec3(.83,.51,.28)*(.92+.65*speck);
    field=mix(soil,leaves,mix(.64,row*(.5+.5*patchiness),closeCrop));
  }else if(crop<.68){
    // Cut hay in narrow windrows, with gaps where the wagons have passed.
    float swath=abs(fract(drill.x*3.83+.24*damp+.24*speck)-.5);
    float straw=(1.-smoothstep(.08,.207,swath))*smoothstep(.13,.41,damp);
    field=mix(vec3(1.27,.90,.38),vec3(2.17,1.47,.56),mix(.23,straw,closeCrop));
  }else if(crop<.81){
    // Grape trellises, staggered patches of leaf and a dark track downhill.
    vec2 trellis=fract(drill*vec2(2.17,3.8)+vec2(.12*speck,.32*damp))-.5;
    float canopy=abs(trellis.x)+.62*trellis.y*trellis.y+.19*speck;
    float vine=1.-smoothstep(.15,.31,canopy);
    float shadow=1.-smoothstep(.14,.37,abs(trellis.x-.18));
    vec3 earth=vec3(1.34,.88,.46)*(.69+.45*patchiness-.49*shadow);
    vec3 leaf=mix(vec3(.26,.64,.19),vec3(.95,1.35,.32),patchiness-.86*trellis.x);
    field=mix(vec3(.83,.82,.34),mix(earth,leaf,vine),closeCrop);
  }else if(crop<.9){
    // Blue flax flowers in broad beds with grassy tramlines between them.
    float blooms=smoothstep(.22,.74,damp+.78*speck);
    float bed=smoothstep(.045,.15,abs(fract(drill.x*1.65+.08*damp)-.5));
    field=mix(vec3(.44,.81,.45),vec3(1.28,1.09,3.58),blooms*mix(.78,bed,closeCrop));
  }else{
    // Ungrazed clover between lighter patches of meadow.
    field=mix(vec3(.41,.78,.32),vec3(1.07,1.29,.52),patchiness);
    field+=vec3(.68,.53,.27)*smoothstep(.19,.28,speck)*closeCrop;
  }
  field=mix(field,vec3(.83,.84,.89)+.19*(damp-.5),winter*(.76+.18*patchiness));
  field=mix(field,vec3(.31,.43,.24)*(.55+damp),smoothstep(.428,.479,strip));
  field=mix(field,vec3(1.04,.83,.57),smoothstep(.477,.498,strip));
  diffuseColor.rgb*=mix(vec3(1.),field,managed);
}
float grass=sin(land.x*1.62+sin(land.y*2.1))*cos(land.y*2.63+land.x*.89);
diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.97,.94),smoothstep(-.8,.74,grass)*(1.-managed));
float strata=smoothstep(.48,.73,fract(country.y*3.4+.12*sin(land.x*2.)+.13*tufts));
diffuseColor.rgb*=1.-.26*strata*smoothstep(.77,1.4,country.y);
`;

export function countryside(
  v: ValleyGround,
  place: Place,
  detail: boolean,
  snow: boolean,
  autumn: boolean,
) {
  const { b, seed } = v;
  const roofs = [0x90391e, 0x714523, 0x46647a, 0x466048, 0xa44b24, 0x632720];
  const timber = 0x5d351e;
  return (k: number, x: number, z: number, shade: number) => {
    const kind = b.surface[k];
    if (kind !== "grass" && kind !== "heath") return;
    if (b.finds.has(b.ids[k]) || v.places.has(b.ids[k])) return;
    const rand = randomFor((Math.imul(k, 2654435761) ^ seed) >>> 0);
    const roll = rand(),
      farms = v.harvest(x, z);
    const near = (dx: number, dz: number) => {
      const q = v.cell(x + dx, z + dz);
      return q >= 0 && v.known(q) ? b.surface[q] : undefined;
    };
    const adj = [near(-1, 0), near(1, 0), near(0, -1), near(0, 1)];
    const verge = adj.includes("road"),
      forest = adj.includes("wood");
    const r = rand(),
      sign = r > 0.5 ? 1 : -1;
    const dwelling =
      verge && !forest && !adj.includes("rock") && farms > 0.53 && roll < 0.245;
    const a = x + sign * (dwelling ? 0.093 : 0.255),
      d = z + (rand() - 0.5) * (dwelling ? 0.2 : 0.57);
    if (v.track(a, d) > 0.32) return;
    const y = v.height(a, d);
    const tint = (hex: number) => new T.Color(hex).multiplyScalar(shade);
    const tree = (u: number, t: number, h: number) => {
      if (v.track(u, t) > 0.26) return;
      const hue = snow
        ? 0x9caeaa
        : autumn
          ? roll < 0.4
            ? 0xb75c22
            : 0xdfa637
          : b.chapter === 5
            ? 0x835628
            : rand() > 0.42
              ? 0x769037
              : 0x425e25;
      place(
        "oak",
        u,
        v.height(u, t) - 0.025,
        t,
        h * (0.73 + 0.23 * sign),
        h,
        h * (0.81 + 0.19 * Math.sin(u + t)),
        tint(hue).multiplyScalar(0.79 + 0.33 * rand()),
        rand() * 6.28,
      );
    };
    if (forest || adj.includes("rock")) {
      if (roll < 0.81) tree(a, d, 0.42 + 0.64 * r);
      if (roll < 0.52) tree(x - sign * 0.32, z + 0.33, 0.34 + rand() * 0.28);
      return;
    }
    if (adj.includes("wall") && farms < 0.15) return;
    const scale = 0.74 + 0.38 * rand();
    const mill = verge && farms > 0.53 && roll < 0.023;
    const turn =
      (rand() - 0.5) * 0.54 +
      (adj[0] === "road"
        ? -1.42
        : adj[1] === "road"
          ? 1.42
          : adj[2] === "road"
            ? Math.PI
            : 0);
    const sin = Math.sin(turn),
      cos = Math.cos(turn);
    const part: Place = (shape, dx, dy, dz, w, h, l, c, yaw = 0, tilt) =>
      place(
        shape,
        a + (cos * dx + sin * dz) * scale,
        y + dy * scale,
        d + (cos * dz - sin * dx) * scale,
        w * scale,
        h * scale,
        l * scale,
        new T.Color(c).multiplyScalar(shade),
        yaw + turn,
        tilt,
      );
    if (dwelling) {
      // The last few flagstones fan out into the lane. Sample the ground
      // under each tread so a sloping verge doesn't leave a floating path.
      const gate = adj.indexOf("road");
      const dx = x + [-1, 1, 0, 0][gate] - a,
        dz = z + [0, 0, -1, 1][gate] - d;
      const start = (mill ? 0.29 : 0.25) * scale;
      const dist = Math.hypot(dx - sin * start, dz - cos * start);
      const steps = Math.max(2, Math.ceil(dist / 0.145));
      for (let j = 0; j < steps; j++) {
        const f = (j + 0.5) / steps,
          bend = 0.075 * Math.sin(f * Math.PI) * sign;
        const u = a + sin * start * (1 - f) + dx * f + cos * bend,
          t = d + cos * start * (1 - f) + dz * f - sin * bend;
        if (v.track(u, t) > 0.69) break;
        place(
          "stone",
          u,
          v.height(u, t) + 0.008,
          t,
          0.196 + 0.07 * f,
          0.047,
          0.18,
          tint(j % 3 === 0 ? 0xb99968 : 0xc9ae7e),
          turn + 0.37 * Math.sin(j),
        );
      }
      // Timber cottages and barns. Leave the gap in the fence facing the lane.
      const roof = snow
        ? 0xb1bdba
        : rand() > 0.4
          ? roofs[b.chapter]
          : rand() > 0.5
            ? 0x9b6a36
            : 0x5b4741;
      if (mill) {
        part("tower", 0, 0.48, 0, 0.51, 1.18, 0.51, 0xe6c893);
        part("tower", 0, 0.147, 0, 0.56, 0.31, 0.56, 0x947d61);
        part("tower", 0, 0.72, 0, 0.59, 0.068, 0.59, timber);
        part("tower", 0, 1.08, 0, 0.6, 0.095, 0.6, timber);
        part("spire", 0, 1.358, 0, 0.734, 0.53, 0.734, roof);
        part("block", 0, 0.16, 0.27, 0.17, 0.34, 0.06, 0x48301c);
        // The rotating cap faces the prevailing wind independently of the door.
        const yaw = (r - 0.5) * 1.12 - turn;
        const u = Math.sin(yaw),
          t = Math.cos(yaw);
        part(
          "block",
          u * 0.25,
          0.957,
          t * 0.25,
          0.115,
          0.115,
          0.31,
          timber,
          yaw,
        );
        part(
          "sails",
          u * 0.414,
          0.957,
          t * 0.414,
          1,
          1,
          1,
          0xffffff,
          yaw,
          0.61,
        );
        return;
      }
      // A lane can run in either direction. Neighbours always use
      // different silhouettes, even across streamed tile boundaries.
      farmstead(part, b.chapter, x + 2 * z + Math.abs(seed), roof, snow);
      for (let j = 0; j < 3; j++)
        part(
          "block",
          -0.43,
          0.085,
          j * 0.31 - 0.31,
          0.034,
          0.24,
          0.037,
          timber,
        );
      part("block", -0.43, 0.13, 0, 0.04, 0.047, 0.71, timber);
      tree(x - sign * 0.37, z - 0.29, 0.54 + 0.31 * r);
      return;
    }
    if (verge && farms < 0.35 && roll < 0.088) {
      if (r > 0.5) {
        // A collapsed wayside arch and a fallen lintel.
        for (const side of [-1, 1]) {
          const h = side < 0 ? 0.84 : 0.43;
          part("block", side * 0.28, h * 0.4, 0, 0.22, h, 0.24, 0x918879);
          part("block", side * 0.28, h * 0.9, 0, 0.28, 0.11, 0.29, 0xb6ab91);
        }
        part("block", -0.18, 0.84, 0, 0.38, 0.17, 0.24, 0x9e9579, 0, 0.31);
        part("block", 0.1, 0.09, 0.28, 0.61, 0.16, 0.18, 0x928571, -0.26, 0.14);
        tree(x - sign * 0.34, z + 0.36, 0.49);
      } else {
        // A weathered lean-to, cold hearth and two logs.
        for (const side of [-1, 1])
          part(
            "block",
            side * 0.14,
            0.21,
            0,
            0.5,
            0.04,
            0.6,
            0xb18a57,
            0,
            -side * 0.98,
          );
        part("block", 0, 0.4, 0, 0.045, 0.045, 0.69, timber);
        for (let j = 0; j < 6; j++)
          part(
            "stone",
            0.37 + 0.12 * Math.cos(j * 1.05),
            0.04,
            0.26 + 0.12 * Math.sin(j * 1.05),
            0.09,
            0.088,
            0.09,
            0x514539,
          );
        for (const side of [-1, 1])
          part("block", -0.37, 0.07, side * 0.15, 0.1, 0.1, 0.38, timber, 0.45);
      }
      return;
    }
    if (farms > 0.52 && roll < 0.11) {
      if (roll < 0.034) {
        part("tower", 0, 0.124, 0, 0.33, 0.32, 0.33, 0xc6932f);
        part("spire", 0, 0.37, 0, 0.41, 0.31, 0.41, 0xe0b44e);
        part("block", 0, 0.49, 0, 0.026, 0.26, 0.022, timber);
      } else tree(a, d, 0.48 + 0.4 * r);
    } else if (
      farms < 0.45 &&
      (roll < 0.044 ||
        (roll < 0.39 && noise(x * 0.84, z * 0.84, seed + 31) > 0.98))
    ) {
      tree(a, d, 0.51 + r * 0.6);
      if (roll < 0.22) tree(x - sign * 0.34, z - 0.24, 0.41 + rand() * 0.32);
    } else if (detail && verge && roll > 0.68) {
      for (let j = -1; j < 2; j++) {
        const u =
          x + (adj[0] === "road" ? 0.33 : adj[1] === "road" ? -0.33 : j * 0.27);
        const t =
          z + (adj[2] === "road" ? 0.33 : adj[3] === "road" ? -0.33 : j * 0.27);
        tree(u, t, 0.17 + rand() * 0.18);
      }
    }
  };
}

// Track intensity follows the surveyed road curves through every terrain
// tile. Keep the two wheel ruts in the dirt and fade individual stones out
// when a course would cover less than two pixels.
export const highway = `
float track=country.z;
float paving=country.w;
float daub=tufts-.65;
float lane=track+daub*.16;
float laneWidth=max(.045,fwidth(lane)*.54);
float lod=1.-smoothstep(.06,.17,fwidth(land.x)+fwidth(land.y));
if(track>.32) {
  float visibleRoad=smoothstep(.42,.82,lane);
  float verge=1.-smoothstep(.025,.12+laneWidth,abs(lane-.61));
  float wheel=1.-smoothstep(.025,.055+laneWidth,abs(lane-.876));
  float crown=smoothstep(.92,1.12,lane);
  float ash=smoothstep(.07,.80,-paving);
  float flags=smoothstep(.12,.83,paving);
  float cart=(1.-flags)*(.5+.5*lod);
  diffuseColor.rgb*=1.-.33*verge+cart*(.12*crown-.36*wheel);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.46,.39),visibleRoad*ash);
  if(flags>0. || ash>0.){
    vec2 grid=mat2(.966,.259,-.259,.966)*land*vec2(3.55,5.1);
    grid+=daub*vec2(.26,.41)+.04*sin(land.yx*6.);
    grid.x+=floor(grid.y)*.5;
    vec2 p=fract(grid)-.5;
    float hue=fract(dot(floor(grid),vec2(.5381,.3481)));
    float rim=max(abs(p.x),abs(p.y))+.19*min(abs(p.x),abs(p.y));
    float crack=smoothstep(.44,.55,rim);
    float lip=(1.-crack)*smoothstep(.32,.44,rim)*sign(p.x-p.y);
    float block=1.+lod*(.38*(hue-.5)-.45*crack+.18*lip);
    vec3 stone=vec3(.88,1.12,1.47)*block;
    diffuseColor.rgb*=mix(vec3(1.),stone,flags*visibleRoad);
    diffuseColor.rgb+=vec3(.43,.044,.002)*ash*visibleRoad*crack*lod*smoothstep(.36,.79,hue);
  }
}
`;
