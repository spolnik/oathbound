import * as T from "three";
import { grade } from "./contours";
import { randomFor, type Land } from "./land";
import { channel, th } from "./paint";

// The gameplay crossing is a horizontal line of road cells. The deck
// crowns gently so it stays under the hooves of riders at both pitches.
export function spanAt(chapter: number, cols: number, row: number) {
  const y = (row + 0.5) * th;
  const { x, radius } = channel(chapter, cols, y);
  return { x, y, half: radius + 24 };
}

const halls = [
  // Stone, deck, metalwork, roof, light
  [0x948170, 0xb19879, 0xd1a251, 0x354b73, 0xff9a32],
  [0x60524a, 0x8c6441, 0x94846c, 0x283b3c, 0x9bfd83],
  [0x566981, 0x91a3ae, 0xa5c7d7, 0xf2fbff, 0x63eaff],
  [0xeed4a2, 0xd5c199, 0xe5ae42, 0x237877, 0xffa4bd],
  [0x594a44, 0x877465, 0xe19343, 0x843d21, 0xffac37],
  [0x40353a, 0x694e4a, 0xb66a3a, 0x8c241b, 0xff480d],
];

// Build local masonry once per crossing. Keep all the pieces in a single
// mesh so the dozens of blocks, rivets and railings cost one draw call.
function span(
  chapter: number,
  half: number,
  bank: (dz: number) => { offset: number; radius: number },
) {
  const [stone, paving, metal, roof, fire] = halls[chapter];
  const r = randomFor(Math.round(1000 * half));
  const position: number[] = [],
    normals: number[] = [],
    color: number[] = [],
    lamps: number[] = [],
    indices: number[] = [];
  const cube = new T.BoxGeometry(),
    pillar = new T.CylinderGeometry(0.5, 0.5, 1, 8),
    point = new T.ConeGeometry(0.5, 1, 8),
    gem = new T.OctahedronGeometry(0.5);
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    n = new T.Vector3(),
    rot = new T.Quaternion(),
    scale = new T.Vector3(),
    normal = new T.Matrix3();
  function piece(
    shape: T.BufferGeometry,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const start = position.length / 3;
    rot.setFromAxisAngle(new T.Vector3(0, 0, 1), angle);
    m.compose(v.set(x, y, z), rot, scale.set(w, h, d));
    normal.getNormalMatrix(m);
    const c = new T.Color(tint)
      .convertLinearToSRGB()
      .multiplyScalar(0.85 + r() * 0.24);
    const { position: p, normal: a } = shape.attributes;
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).applyMatrix4(m);
      n.fromBufferAttribute(a, j).applyNormalMatrix(normal);
      position.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      color.push(c.r, c.g, c.b, tint === fire ? 2 : tint === metal ? 1 : 0);
    }
    if (shape.index)
      for (const id of shape.index.array) indices.push(start + id);
    else for (let j = 0; j < p.count; j++) indices.push(start + j);
  }
  const dark = 0x33262a,
    snow = chapter === 2,
    fen = chapter === 1,
    elf = chapter === 3,
    dwarf = chapter === 4,
    ash = chapter === 5;
  const crown = (x: number) => 3 + (elf ? 10 : 6) * (1 - (x / half) ** 2);
  const slope = (x: number) => Math.atan((-2 * (elf ? 10 : 6) * x) / half ** 2);
  const link = (
    x: number,
    y: number,
    x2: number,
    y2: number,
    z: number,
    size: number,
    tint: number,
  ) => {
    piece(
      cube,
      tint,
      (x + x2) / 2,
      (y + y2) / 2,
      z,
      Math.hypot(x - x2, y - y2) + 0.55,
      size,
      size,
      Math.atan2(y2 - y, x2 - x),
    );
  };
  const lamp = (x: number, y: number, z: number) => {
    piece(pillar, dark, x, y, z, 8, 2, 8);
    piece(gem, fire, x, y + 5, z, 7, 12, 7);
    lamps.push(x, y + 11, z + 2);
  };
  const count = Math.ceil((half * 2) / (fen ? 6 : dwarf ? 15 : 11)),
    pitch = (half * 2) / count;
  for (let i = 0; i < count; i++) {
    const x = -half + pitch * (i + 0.5),
      y = crown(x),
      angle = slope(x);
    piece(cube, dark, x, y - 4, 0, pitch + 0.6, 6, 44, angle);
    const rows = fen ? 1 : dwarf ? 3 : 4;
    for (let j = 0; j < rows; j++) {
      const z = ((j + 0.5) / rows - 0.5) * 40;
      piece(
        cube,
        paving,
        x,
        y - 1.6,
        z,
        pitch - 0.32,
        3.2,
        40 / rows - 0.42,
        angle,
      );
    }
    for (const side of [-1, 1]) {
      const z = 21 * side;
      piece(cube, stone, x, y - 2, z, pitch - 0.25, 9, 5, angle);
      if (!fen)
        piece(
          cube,
          snow ? roof : metal,
          x,
          y + 2.6,
          z,
          pitch + 0.14,
          1.3,
          5.2,
          angle,
        );
      if (ash || dwarf || fen) {
        piece(
          cube,
          dark,
          x,
          y + 0.05,
          side * 11,
          pitch + 0.14,
          0.9,
          2.4,
          angle,
        );
        piece(
          cube,
          ash ? fire : metal,
          x,
          y + 0.46,
          side * 11,
          pitch + 0.15,
          0.66,
          1.2,
          angle,
        );
      }
      if (snow && r() > 0.28)
        piece(
          point,
          0xbfeafd,
          x,
          y - 7,
          z + side * 2,
          3,
          6 + 9 * r(),
          3,
          Math.PI,
        );
      if (!fen && !elf && !ash)
        piece(cube, stone, x, y + 5, z, pitch - 0.35, 5, 4, angle);
      if (chapter === 0 && i % 2 === 0)
        piece(cube, stone, x, y + 10, z, pitch * 0.68, 6, 5, angle);
      if (ash && i % 2 === 1)
        piece(point, metal, x, y + 8, z, 4, 13, 4, Math.sign(x) * 0.24);
    }
  }
  for (const side of [-1, 1]) {
    const z = side * 21;
    // Slack chains across the marsh, swept gilded branches in the court.
    const rail = (x: number) =>
      crown(x) +
      (fen || ash
        ? 7 + 23 * (x / half) ** 4
        : elf
          ? 13 + 5 * Math.cos((2 * Math.PI * x) / half)
          : 9);
    for (let i = 0; i < 16; i++) {
      const x = half * (i / 8 - 1),
        nx = x + half / 8;
      link(
        x,
        rail(x),
        nx,
        rail(nx),
        z,
        fen ? 1.7 : 2.5,
        snow ? roof : fen ? 0xb99c67 : metal,
      );
      if (i % 2 === 0) {
        piece(
          cube,
          stone,
          x,
          (rail(x) + crown(x)) / 2,
          z,
          3.1,
          rail(x) - crown(x) + 1,
          3.1,
        );
        piece(pillar, metal, x, rail(x) + 1, z, 4.4, 2, 4.4);
        if (elf) piece(gem, roof, x, rail(x) + 4, z, 4, 7, 4);
      }
      if (elf || ash)
        link(x, crown(x) + 3, nx, rail(nx), z, 1.5, elf ? stone : dark);
    }
    for (const end of [-1, 1]) {
      const x = (half - 6) * end,
        h = crown(x);
      const tall = side < 0;
      const wall = fen ? roof : stone;
      const radius = fen ? 12 : elf ? 13 : 19;
      const shape = dwarf || fen || ash ? cube : pillar;
      const height = fen ? 34 : elf ? 28 : tall ? 34 : 16;
      const top = height + h;
      piece(shape, dark, x, h - 1, z, radius + 4, 10, radius + 4);
      for (let j = 0; j < 5; j++)
        piece(
          shape,
          wall,
          x,
          h + ((j + 0.5) * height) / 5,
          z,
          radius,
          height / 5 - 0.18,
          radius,
        );
      for (const dy of [4, height - 5, height]) {
        piece(shape, metal, x, h + dy, z, radius + 2, 1.7, radius + 2);
      }
      if (tall && chapter === 0) {
        for (const off of [-3, 3])
          piece(
            cube,
            0x211c24,
            x + off,
            top - 10,
            z + radius * 0.46,
            1.8,
            7,
            1.3,
          );
        piece(pillar, stone, x, top + 2, z, radius + 5, 4, radius + 5);
        piece(point, roof, x, top + 17, z, radius + 6, 30, radius + 6);
        piece(gem, metal, x, top + 34, z, 4, 10, 4);
      } else if (dwarf) {
        piece(cube, roof, x, top + 3, z, 21, 6, 21);
        // Gear teeth and a square drive on the lift housing.
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          piece(
            cube,
            metal,
            x + Math.cos(a) * 7,
            top + 7,
            z + Math.sin(a) * 7,
            3.4,
            3.2,
            3.4,
          );
        }
        piece(pillar, metal, x, top + 7, z, 13, 3, 13);
        lamp(x, top + 9, z);
      } else if (elf) {
        for (const d of [-1, 1]) {
          piece(point, metal, x + 5 * d, top + 7, z, 5, 22, 6, d * 0.24);
          piece(point, roof, x + d * 7, top + 3, z, 4, 19, 4, -d * 0.37);
        }
        lamp(x, top + 4, z);
        piece(gem, fire, x, top + 11, z, 6, 18, 6);
      } else {
        if (ash || snow) {
          for (const d of [-1, 1])
            piece(
              point,
              snow ? 0xb3e0fa : dark,
              x + d * 7,
              top + 5,
              z,
              7,
              15 + (tall ? 9 : 0),
              7,
              -d * 0.25,
            );
        }
        if (fen || ash) {
          piece(cube, metal, x, top - 9, z, 5, 4, radius + 1, Math.PI / 4);
          piece(point, roof, x, top - 4, z + radius / 2, 8, 15, 2, Math.PI);
        }
        if (snow) piece(pillar, roof, x, top + 1, z, radius, 2.5, radius);
        lamp(x, top + 2, z);
      }
    }
  }
  const basalt = new T.DodecahedronGeometry(1);
  // Raised rocks follow the actual meander at the foaming shoal.
  for (let i = 0; i < 36; i++) {
    const dz = 3.5 * th + 10 * (r() - 0.5);
    const { offset, radius } = bank(dz);
    const x =
      offset +
      radius *
        (i < 15 ? (r() - 0.5) * 1.84 : (i % 2 ? 1 : -1) * (0.78 + r() * 0.21));
    const size = 2 + r() * 4;
    piece(
      basalt,
      snow ? 0xa2bdcc : ash ? 0x422227 : 0x585852,
      x,
      -2,
      dz / grade,
      size * 1.25,
      size * 0.94,
      size,
      r() * Math.PI,
    );
  }
  for (const base of [cube, pillar, point, gem, basalt]) base.dispose();
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("finish", new T.Float32BufferAttribute(color, 4));
  const halos = new T.BufferGeometry();
  halos.setAttribute("position", new T.Float32BufferAttribute(lamps, 3));
  return { geometry, halos };
}

export function crossings(
  b: Land,
  uniforms: Record<string, T.IUniform>,
  sun: string,
) {
  const group = new T.Group();
  const light = new T.Color(halls[b.chapter][4]).convertLinearToSRGB();
  const surface = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    varying vec3 world,angle; varying vec4 coat;
    attribute vec4 finish;
    void main(){
      coat=finish;angle=normal;
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:
      sun +
      `
    varying vec3 angle; varying vec4 coat;
    uniform sampler2D grit;
    void main(){
      vec3 n=normalize(angle);
      vec2 uv=world.xz+world.y*vec2(.5,.87);
      float pit=texture2D(grit,uv*.0026).r;
      float joint=texture2D(grit,uv*.0067).r;
      vec3 lit=daylight(coat.rgb,n)*(.66+.51*pit+.35*joint);
      vec3 h=normalize(normalize(cameraPosition-world)+normalize(vec3(-.72,.92,.28)));
      float gleam=pow(max(0.,dot(n,h)),mix(9.,38.,coat.w));
      lit+=gleam*vec3(1.,.86,.6)*(.11+coat.w*.57+wet*.2);
      if(coat.w>1.5)lit=coat.rgb*(1.44+.17*sin(clockTime*6.+world.x*.15))+.16;
      gl_FragColor=vec4(lit,1.);
    }`,
  });
  const glow = new T.ShaderMaterial({
    uniforms: { clockTime: uniforms.clockTime, light: { value: light } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
   uniform float clockTime;
   void main(){
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_PointSize=44.+4.*sin(position.x+clockTime*7.);
   }`,
    fragmentShader: `
   uniform vec3 light;
   void main(){
     float d=length(gl_PointCoord-.5);
     gl_FragColor=vec4(light,pow(max(0.,1.-2.*d),3.)*.86);
   }`,
  });
  for (const row of b.crossings) {
    const { x, y, half } = spanAt(b.chapter, b.cols, row);
    const { geometry, halos } = span(b.chapter, half, (dz) => {
      const shore = channel(b.chapter, b.cols, y + dz);
      return { offset: shore.x - x, radius: shore.radius };
    });
    const deck = new T.Mesh(geometry, surface),
      sparks = new T.Points(halos, glow);
    deck.position.set(x, 0, y / grade);
    deck.add(sparks);
    group.add(deck);
  }
  return {
    group,
    dispose() {
      group.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) o.geometry.dispose();
      });
      glow.dispose();
      surface.dispose();
    },
  };
}
