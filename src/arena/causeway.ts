import * as T from "three";
import { Forge, joint, pi } from "./forge";
import { stonework } from "./court";
import { flame, glow, sparks } from "./effects";

// The causeway is open at the camera end. Shift the rear portal back for
// portrait formations so the rear ranks never stand inside the portcullis.
export const gateDepth = (portrait: boolean) => (portrait ? -8.45 : -4.68);

export function causeway(
  scene: T.Scene,
  halo: T.Texture,
  [paving, wall]: T.Texture[],
  friendly: boolean,
  chapter: number,
) {
  // Masonry, coping, slate, metal, banners, windows, fire and flagstones.
  const [ash, limestone, slate, gilt, banner, windowTint, fireTint, floor] = [
    [
      0x94a2bf, 0xecdbbe, 0x526581, 0xc89952, 0x961f29, 0xffbc69, 0xff822c,
      0x9caabe,
    ],
    [
      0x656870, 0xbbcab1, 0x49555e, 0x9dbc8d, 0x462054, 0x78edbd, 0x4af0c6,
      0x798985,
    ],
    [
      0xabc8e8, 0xf5faff, 0x6c80a7, 0xc6f3ff, 0x174688, 0x92dfff, 0x71a4ff,
      0xb5cce6,
    ],
    [
      0xdddbad, 0xffedb5, 0x287761, 0xedc465, 0x136754, 0xffe6a9, 0xffb345,
      0x93ad89,
    ],
    [
      0x766c75, 0xc79568, 0x58465b, 0xcd783b, 0x812d16, 0xff9439, 0xff610d,
      0x888198,
    ],
    [
      0x6e5250, 0x967064, 0x402b3c, 0xd66d37, 0x63150e, 0xff3e12, 0xff4b0d,
      0x866566,
    ],
  ][chapter];
  const iron = 0x211c23;
  const masonry = new Forge(),
    metal = new Forge(),
    lanterns = new Forge();
  const deck = joint(scene),
    rear = joint(scene);
  const ground = new T.Mesh(
    new T.PlaneGeometry(15.8, 31),
    new T.MeshStandardMaterial({
      map: paving,
      bumpMap: paving,
      bumpScale: 0.034,
      roughness: 0.69,
      color: floor,
    }),
  );
  paving.repeat.set(1.37, 2.7);
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  deck.add(ground);
  // A low curb leaves targeting unobstructed even at the shallow camera angle.
  for (const d of [-1, 1]) {
    masonry.box(ash, d * 7.9, -1.25, 0, 1.04, 3, 31);
    for (let i = -12; i <= 12; i++) {
      masonry.box(
        i % 2 ? limestone : ash,
        d * 7.7,
        0.3,
        i * 1.25,
        0.72,
        0.24,
        1.235,
      );
      masonry.box(ash, d * 7.78, 0.6, i * 1.25, 0.45, 0.42, 0.68);
      masonry.box(limestone, d * 7.78, 0.83, i * 1.25, 0.51, 0.065, 0.73);
      for (const lane of [6.8, 7.14])
        masonry.box(
          lane === 6.8 ? slate : limestone,
          d * lane,
          0.009,
          i * 1.25,
          0.31,
          0.03,
          1.226,
        );
    }
    for (const x of [6.58, 7.32])
      metal.box(gilt, x * d, 0.021, 0, 0.046, 0.02, 31);
    // Flanking towers are independent of the rear gate and flank the bridge.
    for (const z of [-3.35, 3.8]) {
      const x = d * 8.46;
      masonry.plate(ash, x, -0.79, z, 1.39, 1.68, 4.35, 1, 0, 0, 24);
      for (const y of [-1.4, 0.56, 0.84, 1.22, 1.41])
        masonry.plate(limestone, x, y, z, 1.54, 1.59, 0.15, 1, 0, 0, 24);
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6,
          dx = Math.sin(a),
          dz = Math.cos(a);
        masonry.box(
          ash,
          x + dx * 1.32,
          1.67,
          z + dz * 1.32,
          0.44,
          0.42,
          0.51,
          0,
          a,
        );
        masonry.box(
          limestone,
          x + dx * 1.32,
          1.91,
          z + dz * 1.32,
          0.48,
          0.075,
          0.54,
          0,
          a,
        );
        metal.box(
          iron,
          x + dx * 1.44,
          -0.28,
          z + dz * 1.44,
          0.14,
          0.58,
          0.08,
          0,
          a,
        );
      }
    }
  }
  stonework(masonry, deck, wall);
  const flames: {
    fire: ReturnType<typeof flame>;
    halo: ReturnType<typeof glow>;
    light: T.PointLight;
  }[] = [];
  for (const d of [-1, 1]) {
    for (const z of [-3.35, 3.8]) {
      const x = d * 8.46;
      metal.plate(iron, x, 1.81, z, 0.68, 0.31, 0.69);
      metal.plate(gilt, x, 2.12, z, 0.74, 0.72, 0.09);
      lanterns.plate(0xf05e1b, x, 2.17, z, 0.61, 0.55, 0.09);
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6;
        metal.rod(
          iron,
          [x + Math.sin(a) * 0.36, 1.62, z + Math.cos(a) * 0.36],
          [x + Math.sin(a) * 0.76, 2.39, z + Math.cos(a) * 0.76],
          0.046,
          0.028,
        );
      }
      const fire = flame(deck, 1.95, 2.68),
        light = new T.PointLight(fireTint, 25, 7.8, 2);
      fire.position.set(x, 2.83, z - 0.45);
      fire.rotation.x = -0.68;
      const aura = glow(deck, halo, fireTint, 5.1);
      aura.position.set(x, 2.56, z);
      light.position.set(x - d * 0.68, 2.97, z);
      deck.add(light);
      flames.push({ fire, halo: aura, light });
    }
  }
  lanterns.mesh(deck, new T.MeshBasicMaterial({ vertexColors: true }));
  metal.mesh(
    deck,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.55,
      roughness: 0.47,
    }),
  );
  // The compass and concentric floor bands are cut flush into the stone.
  for (const radius of [1.32, 1.39, 1.67]) {
    metal.add(
      new T.RingGeometry(radius, radius + 0.033, 72),
      gilt,
      0,
      0.011,
      0,
      -pi / 2,
    );
  }
  for (let i = 0; i < 32; i++) {
    const a = (pi * i) / 16;
    metal.box(
      gilt,
      Math.sin(a) * 1.54,
      0.01,
      Math.cos(a) * 1.54,
      0.03,
      0.017,
      i % 4 === 0 ? 0.21 : 0.1,
      0,
      a,
    );
    if (i % 4 === 0) {
      const shape = new T.Shape();
      shape.moveTo(-0.15, 0.26);
      shape.lineTo(0, i % 8 ? 0.9 : 1.28);
      shape.lineTo(0.15, 0.26);
      metal.add(new T.ShapeGeometry(shape), gilt, 0, 0.014, 0, -pi / 2, a);
    }
  }
  metal.mesh(
    scene,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.55,
      roughness: 0.47,
    }),
  );
  for (const d of [-1, 1]) {
    // Recessed windows, iron-clad shutters and layered slate roofs.
    masonry.box(ash, d * 8.1, 1.4, -3.52, 16, 3, 1.15);
    for (let j = 0; j < 16; j++) {
      const x = d * (0.62 + j * 1.05);
      masonry.box(limestone, x, 3.12, -3.06, 0.56, 0.53, 0.58);
      metal.box(iron, x, 1.71, -2.93, 0.34, 1, 0.07);
      lanterns.box(windowTint, x, 1.71, -2.87, 0.16, 0.73, 0.035);
    }
    for (const x of [d * 6.53, d * 11.36]) {
      masonry.plate(ash, x, 0.67, -0.64, 1.02, 1.37, 4.36, 1, 0, 0, 18);
      for (const y of [0.23, 1.88, 2.58, 2.74])
        masonry.plate(limestone, x, y, -0.64, 1.21, 1.22, 0.13, 1, 0, 0, 18);
      if (chapter === 4) {
        for (let i = 0; i < 5; i++) {
          const size = 2.2 - 0.31 * i;
          metal.box(
            i % 2 ? gilt : slate,
            x,
            2.95 + i * 0.37,
            -0.64,
            size,
            0.41,
            size,
            0,
            pi / 4,
          );
        }
      } else if (chapter === 5 || chapter === 1) {
        for (const j of [-1, 0, 1]) {
          const length = j === 0 ? 2.45 : 1.75;
          metal.rod(
            iron,
            [x + j * 0.6, 2.78, -0.64],
            [x + j * 1.05, 2.78 + length, -0.64],
            0.37,
            0.018,
          );
          metal.plate(gilt, x + j * 0.66, 3.01, -0.64, 0.36, 0.39, 0.16);
        }
      } else
        for (let k = 0; k < 6; k++) {
          metal.plate(
            chapter === 3
              ? k % 2
                ? gilt
                : slate
              : chapter === 2
                ? k % 2
                  ? 0xa9d2ec
                  : 0x8292b9
                : k % 2
                  ? 0x233349
                  : 0x293950,
            x,
            3.05 + k * 0.38,
            -0.64,
            1.04 - 0.19 * k,
            1.37 - 0.19 * k,
            0.51,
            1,
            0,
            0,
            12,
          );
        }
      metal.rod(gilt, [x, 5, -0.64], [x, 5.95, -0.64], 0.08, 0.006);
      metal.box(friendly ? banner : 0x2257a4, x, 1.35, 0.56, 0.78, 1.96, 0.055);
      metal.box(gilt, x, 1.53, 0.61, 0.36, 0.36, 0.05, 0, 0, pi / 4);
    }
    masonry.box(ash, d * 12, 0.68, 0, 12, 1.55, 0.72);
    for (let j = 0; j < 14; j++)
      masonry.box(limestone, d * (6 + j * 0.83), 1.68, 0, 0.46, 0.43, 0.78);
  }
  masonry.box(ash, 0, -1.23, -1.7, 34, 2.4, 4.2);
  stonework(masonry, rear, wall);
  metal.mesh(
    rear,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.25,
      roughness: 0.7,
    }),
  );
  lanterns.mesh(rear, new T.MeshBasicMaterial({ vertexColors: true }));
  // Reflected firelight breaks up in the current beneath the bridge.
  const water = new T.Mesh(
    new T.PlaneGeometry(80, 80),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, realm: { value: chapter } },
      vertexShader: `
    varying vec2 coord;
    void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 coord;uniform float time;uniform float realm;
    void main(){
      vec2 p=coord;
      float w=sin(p.x*3.+sin(p.y*8.-time*2.7)+time)+sin(p.y*14.-time*2.+cos(p.x*4.));
      float ripple=sin(p.y*31.+w*3.+sin(p.x*6.+time));
      float glint=smoothstep(.72,1.,ripple)*smoothstep(.2,1.8,w);
      vec3 blue=vec3(.039,.106,.141)+(.025*w+.014*ripple+glint*.2)*vec3(.42,.81,.97);
      float distanceToFire=length(vec2(abs(p.x)-8.46+w*.44,abs(p.y)*.65-2.26));
      vec3 fire=vec3(1.,.37,.074);
      if(realm==1. || realm==3.) {
        blue=blue*vec3(.43,1.22,.93);
        if(realm==1.) fire=vec3(.02,.85,.58);
      }
      if(realm==2.) {
        blue+=vec3(.12,.27,.39)+.14*smoothstep(1.6,2.,w);
        fire=vec3(.24,.57,1.);
      }
      if(realm>=4.) {
        vec2 q=p+vec2(.13*w,.11*sin(w+p.x*2.7)) + vec2(.1*time,.22*time);
        vec2 stone=fract(q*1.1 + .21*sin(2.4*q.yx))-.5;
        float crack=smoothstep(.35,.52,max(abs(stone.x),abs(stone.y)));
        float heat=realm==5.?1.:.6;
        float lava=smoothstep(.04,.94,.33+.17*w+.19*sin(q.y*4.+q.x)+.58*crack);
        blue=vec3(.082,.043,.052)+vec3(.99,.23,.015)*heat*lava+vec3(.05,.4,.12)*pow(lava,6.)+vec3(.25,.095,.01)*glint;
      }
      gl_FragColor=vec4(blue+fire*exp(-.51*distanceToFire)*(.47+glint+.16*ripple),1.);
    }`,
    }),
  );
  water.rotation.x = -pi / 2;
  water.position.y = -1.85;
  scene.add(water);
  const embers = sparks(deck, 104, 0xffac55, 1.67);
  return (time: number, portrait: boolean) => {
    deck.scale.x = portrait ? 0.615 : 1;
    rear.scale.x = portrait ? 0.78 : 1;
    rear.position.z = gateDepth(portrait);
    water.material.uniforms.time.value = chapter === 2 ? 0 : time;
    flames.forEach(({ fire, halo, light }, i) => {
      fire.material.uniforms.time.value = time + i;
      halo.material.opacity = 0.38 + 0.09 * Math.sin(time * 8 + i);
      light.intensity = 20 + 3 * Math.sin(time * 11 + i);
    });
    for (let i = 0; i < embers.positions.count; i++) {
      const u = (i * 0.733 + time * (0.19 + 0.024 * (i % 7))) % 1;
      embers.positions.setXYZ(
        i,
        (i % 2 ? 1 : -1) * 8.46 + Math.sin(i * 7 + u * 5) * (0.4 + u),
        2 + u * 3,
        (i % 4 < 2 ? 3.8 : -3.35) + Math.cos(i * 13 + u * 4) * (0.52 + u),
      );
    }
    embers.positions.needsUpdate = true;
  };
}
