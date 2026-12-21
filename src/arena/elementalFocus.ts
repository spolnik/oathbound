import * as T from "three";
import { glow, haze } from "./effects";
import { focusElement } from "../game";

export const elementalColors = [0xff5311, 0x55cdff, 0xa0f619, 0xbc69ff];
const tau = 2 * Math.PI;
const { sin, cos } = Math;

export function focusColor(id: number) {
  return id === 66 ? 0x25ec8a : elementalColors[focusElement(id)];
}

// Local normals keep the plasma on the actual sphere under every viewing
// angle. Each instance has its own clock, independent of other casters.
function plasma(color: number) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) }, clock: { value: 0 } },
    vertexShader: `
 varying vec3 vSurface, vViewNormal;
 void main(){
   vSurface = normal;
   vViewNormal = normalMatrix * normal;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
 }`,
    fragmentShader: `
 uniform vec3 tint;
 uniform float clock;
 varying vec3 vSurface, vViewNormal;
 void main(){
   vec3 p=normalize(vSurface);
   float t=clock*1.6;
   vec3 q=p*4. + sin(p.yzx*3.-t) + .55*sin(6.*p.zxy+t);
   float flow=sin(q.x+t)+cos(q.y-t)+sin(q.z+t);
   float vein=pow(max(0.,1.-abs(flow)*.75),3.);
   float rim=1.-abs(normalize(vViewNormal).z);
   float heart=pow(1.-rim,5.);
   gl_FragColor=vec4(tint*(.42+.2*flow+1.9*rim+1.6*heart)+vec3(.87*vein+heart*.65+pow(rim,4.)),1.);
   #include <colorspace_fragment>
 }`,
  });
}

// A single dynamic mesh per source. Reuse its buffers for the entire
// lifetime of the rig, including when a skill rotates the wrist.
function filaments(parent: T.Group, element: number, color: number) {
  const sides = 5,
    capacity = 192;
  const geometry = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(
    new Float32Array(capacity * sides * 6),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(
    new Float32Array(capacity * sides * 6),
    3,
  );
  const indices = [];
  const tint = new T.Color(color);
  for (let i = 0; i < capacity; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * 2 * sides + j,
        b = i * 2 * sides + ((j + 1) % sides);
      indices.push(a, b, a + sides, b, b + sides, a + sides);
      const v = tint
        .clone()
        .lerp(new T.Color(0xffffff), j === 0 ? 0.31 : 0.005);
      colors.setXYZ(a, v.r, v.g, v.b);
      colors.setXYZ(a + sides, v.r, v.g, v.b);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", vertices);
  geometry.setAttribute("color", colors);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.64,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  let count = 0;
  const from = new T.Vector3(),
    to = new T.Vector3(),
    axis = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3();
  function segment(start: number, end: number) {
    axis.subVectors(to, from).normalize();
    if (Math.abs(axis.y) < 0.9) u.set(0, 1, 0);
    else u.set(1, 0, 0);
    v.crossVectors(axis, u).normalize();
    u.crossVectors(v, axis);
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides,
        x = u.x * cos(a) + v.x * sin(a),
        y = u.y * cos(a) + v.y * sin(a),
        z = u.z * cos(a) + v.z * sin(a);
      const i = count * 2 * sides + j;
      vertices.setXYZ(
        i,
        from.x + start * x,
        from.y + start * y,
        from.z + start * z,
      );
      vertices.setXYZ(
        i + sides,
        to.x + end * x,
        to.y + end * y,
        to.z + end * z,
      );
    }
    count++;
    from.copy(to);
  }
  return (t: number) => {
    count = 0;
    if (element === 1) {
      // A revolving sixfold ice crystal, with split tips on each arm.
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6 + t * 0.7;
        from.set(0, 0, 0);
        to.set(0.122 * cos(a), 0.122 * sin(a), 0);
        segment(0.009, 0.002);
        for (const sign of [-1, 1])
          for (const d of [0.069, 0.091]) {
            from.set(d * cos(a), d * sin(a), 0);
            to.copy(from);
            to.x += 0.035 * cos(a + 0.84 * sign);
            to.y += 0.035 * sin(a + 0.84 * sign);
            segment(0.005, 0.0008);
          }
      }
      mesh.rotation.y = 0.72 * sin(t * 1.5);
    } else if (element === 3) {
      // Branching discharges crawl from the core to the two prongs.
      const flash = Math.floor(t * 13);
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5 + t * 1.7;
        from.set(0, 0, 0);
        for (let i = 1; i <= 12; i++) {
          const f = i / 12,
            n = sin(77 * flash + 9 * j + 14.76 * i);
          to.set(
            f * 0.135 * cos(a) + n * 0.018,
            f * (0.085 + 0.1 * sin(a)) + 0.019 * cos(16 * n),
            f * 0.102 * sin(a * 2) + n * 0.021,
          );
          segment(0.004 * (1 - f) + 0.002, 0.004 * (1 - f) + 0.001);
          if (i === 7) {
            to.x += n * 0.037;
            to.y += 0.044;
            segment(0.002, 0.0002);
            from.copy(to);
            from.x -= n * 0.037;
            from.y -= 0.044;
          }
        }
      }
    } else {
      // Rising, tapering flame tongues or slower helices of venom.
      const fire = element === 0;
      for (let j = 0; j < (fire ? 7 : 5); j++) {
        const a = (j * tau) / 8 + (fire ? 1.4 : 2.1) * t;
        const height =
          (fire ? 0.185 : 0.137) + 0.064 * sin(4 * j + t * (fire ? 6 : 2));
        let width = 0;
        for (let i = 0; i <= 18; i++) {
          const f = i / 18;
          const r = fire
            ? 0.053 * (1 - 0.82 * f) + 0.018 * sin(f * 8 - t * 5 + j)
            : 0.067 + 0.028 * sin(8 * f + j + t);
          const b = a + f * (fire ? 2 : 6);
          to.set(
            r * cos(b) + 0.03 * f * sin(9 * f - t * 3),
            height * f - 0.027,
            r * sin(b),
          );
          const w = (fire ? 0.014 : 0.009) * sin(f * Math.PI) ** 0.72;
          if (i) segment(width, w);
          else from.copy(to);
          width = w;
        }
      }
    }
    geometry.setDrawRange(0, count * 6 * sides);
    vertices.needsUpdate = true;
  };
}

export function animateFoci(
  id: number,
  arms: { hand: T.Object3D }[],
  map: T.Texture = haze(),
) {
  const element = focusElement(id);
  const color = focusColor(id);
  const updates = arms.map(({ hand }, index) => {
    const anchor = hand.userData.focus;
    const source = hand.children.find(
      (o): o is T.Mesh =>
        o instanceof T.Mesh && o.material.name.startsWith("Focus"),
    );
    if (!source || !anchor) return;
    const core = plasma(color);
    // Assign a material to the cloned mesh, never mutate its template.
    source.material = core;
    const group = new T.Group();
    group.position.fromArray(anchor);
    hand.add(group);
    const aura = glow(group, map, color, 0.45);
    const strands = filaments(group, element, color);
    const positions = new T.BufferAttribute(
      new Float32Array(36 * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    const sparks = new T.Points(
      new T.BufferGeometry().setAttribute("position", positions),
      new T.PointsMaterial({
        color,
        map,
        transparent: true,
        blending: T.AdditiveBlending,
        size: 0.023,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    sparks.frustumCulled = false;
    group.add(sparks);
    return (time: number, cast: number, down: number) => {
      group.visible = down < 0.96;
      source.visible = group.visible;
      if (!group.visible) return;
      const t = time + index * 1.8;
      core.uniforms.clock.value = t;
      group.scale.setScalar(
        (index ? 1 : 0.76) * (1 + 0.17 * cast) * (1 - down),
      );
      aura.material.opacity = 0.76 + 0.12 * sin(5 * t) + 0.18 * cast;
      aura.scale.setScalar(0.55 + 0.055 * cos(6 * t));
      strands(t);
      for (let j = 0; j < positions.count; j++) {
        const f = (t * (element === 0 ? 0.93 : 0.51) + j * 0.618) % 1;
        const a = t * (1 + (j % 3)) + j * 2.39;
        const r = 0.045 + 0.092 * f;
        positions.setXYZ(
          j,
          r * cos(a),
          element === 1 ? 0.156 - f * 0.3 : f * 0.25 - 0.041,
          r * sin(a),
        );
      }
      positions.needsUpdate = true;
    };
  });
  return (time: number, cast: number, down: number) => {
    for (const update of updates) update?.(time, cast, down);
  };
}
