import * as T from "three";
import { grade } from "./contours";
import { randomFor, type Land } from "./land";
import { position } from "./paint";
import { home } from "./realms";
import { letters } from "./letterStories";
import { episodes } from "./valleys";

// Body length, half span, sweep, fan, wing beats per second and plumage.
// Small mounted units stay on the separate interactive layer above the birds.
const flight = [
  [9, 10, 2, 2.4, 3.8, 0xfff0d7], // Ironhold doves
  [10, 13, 4, 1.9, 2.8, 0x353544], // forest ravens
  [11, 18, 3, 2, 1.6, 0x735447], // mountain eagles
  [13, 15, 2, 5.6, 2.5, 0xa8e9da], // court birds
  [9, 14, 6, 2.5, 2.9, 0xc0ad8e], // copper falcons
  [8, 12, 5, 1.2, 4.2, 0x481d17], // ash bats
];
export function flocks(b: Land) {
  const [length, wing, sweep, fan, rate, plumage] = flight[b.chapter];
  const rng = randomFor(541 + b.chapter);
  const sites = [
    ...home,
    ...Array.from(b.extras)
      .filter(([, v]) => v.kind === "P")
      .map(([i]) => i),
  ];
  if (b.grand && b.chapter === 0) {
    // The White Post begins above the abbey district.
    sites.push(
      episodes.find((e) => e.key === "abbey")!.home,
      letters.find((e) => e.id === "doves")!.from,
    );
  }
  const birds = sites.flatMap((id, k) => {
    const { x, y } = position(b, id),
      start = rng() * Math.PI * 2;
    return Array.from({ length: 3 + Number(k % 2 === 0) }, (_, i) => ({
      x,
      z: y / grade,
      arc: start - i * 0.24,
      radius: 112 + 35 * rng() + i * 9,
      elevation: 96 + rng() * 21,
      speed: 0.37 + rng() * 0.012,
      phase: rng() * 7,
      size: 0.75 + rng() * 0.36,
    }));
  });
  const mesh = new T.BufferGeometry();
  const verts: number[] = [],
    colors: number[] = [],
    ids: number[] = [];
  const feather = new T.Color(plumage).convertLinearToSRGB();
  for (const _ of birds) {
    const first = verts.length / 3;
    // Beak, shoulders, rump and a tapered tail, followed by two wings.
    for (const brightness of [
      1, 0.69, 0.87, 0.85, 0.55, 0.62, 0.91, 0.74, 1.09, 0.57, 0.99, 0.87, 1.18,
      0.69,
    ]) {
      verts.push(0, 0, 0);
      colors.push(
        feather.r * brightness,
        feather.g * brightness,
        feather.b * brightness,
      );
    }
    for (const i of [
      0, 1, 2, 1, 2, 3, 3, 4, 5, 1, 6, 7, 6, 7, 8, 7, 8, 9, 1, 3, 7, 2, 10, 11,
      10, 11, 12, 11, 12, 13, 2, 3, 11,
    ])
      ids.push(first + i);
  }
  const points = new T.Float32BufferAttribute(verts, 3).setUsage(
    T.DynamicDrawUsage,
  );
  mesh.setAttribute("position", points);
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.setIndex(ids);
  const plumageMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
    attribute vec3 color; varying vec3 tint;
    void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
    fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
  });
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
     void main(){
       vec3 ground=vec3(position.x+position.y*.43,1.4,position.z+position.y*.16);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(ground,1.);
     }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.02,.04,.06,.24);}`,
  });
  const flock = new T.Mesh(mesh, plumageMat);
  const shadows = new T.Mesh(mesh, shade);
  // Two small draws across the whole realm. No bounds recompute per flap.
  flock.frustumCulled = shadows.frustumCulled = false;
  flock.add(shadows);
  function fly(clock: number) {
    let i = 0;
    for (const bird of birds) {
      const t = clock * bird.speed + bird.arc;
      const c = Math.cos(t),
        s = Math.sin(t);
      const x = bird.x + c * bird.radius,
        z = bird.z + s * bird.radius;
      const beat = clock * rate * 2 * Math.PI + bird.phase;
      const glide = Math.max(0, Math.sin(clock * 1.35 + bird.phase));
      const flap = Math.sin(beat) * glide;
      const y =
        bird.elevation + 9 * Math.sin(t * 2) + glide * Math.cos(beat) * 0.85;
      // Local +Z follows the tangent. The inside wing drops into each turn.
      function vertex(u: number, v: number, w: number) {
        points.setXYZ(
          i++,
          x + bird.size * (u * c - w * s),
          y + bird.size * (v + 0.23 * u),
          z + bird.size * (u * s + w * c),
        );
      }
      vertex(0, 0, length * 0.68);
      vertex(-1.5, 0, 1);
      vertex(1.5, 0, 1);
      vertex(0, 0, -length * 0.28);
      vertex(-fan, 0.8, -length * 0.71);
      vertex(fan, 0.8, -length * 0.71);
      for (const sign of [-1, 1]) {
        const elbow = sign * wing * 0.51,
          tip = sign * wing * (1 - 0.26 * flap * flap);
        const rise = wing * (0.14 + flap * 0.67);
        vertex(elbow, rise * 0.55, 2.1);
        vertex(elbow, rise * 0.45, -2.5);
        vertex(tip, rise, -sweep * 0.54);
        vertex(tip * 0.8, rise * 0.71, -sweep);
      }
    }
    points.needsUpdate = true;
  }
  fly(0);
  return {
    flock,
    fly,
    dispose() {
      mesh.dispose();
      plumageMat.dispose();
      shade.dispose();
    },
  };
}
