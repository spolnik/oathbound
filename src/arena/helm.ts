import * as T from "three";
import { proportions, sets, type Gear } from "../game";

type Point = [number, number, number];

// A complete bascinet and bevor in millimetres, relative to the neck pivot.
// Each strip has its own normals so rolled rims catch light at battle scale.
export function fitHelm(
  head: T.Object3D,
  id: number,
  g: Gear,
  enamel: T.Color,
  rim: number,
) {
  const title = sets[g.set] + " helm";
  const trim = new T.Color(0xd59f54).lerp(new T.Color(rim), 0.38);
  const iron = new T.Color(0x727d8a).lerp(enamel, 0.28);
  // These three already wear bespoke closed helmets. Retain the winged
  // silhouette, visor holes and recessed linings of their sculpted helms.
  if ([0, 7, 11].includes(id)) {
    head.traverse((part) => {
      if (
        !(part instanceof T.Mesh) ||
        !(part.material instanceof T.MeshStandardMaterial)
      )
        return;
      if (/^(Shadow|Leather|Hair|Flesh|Skin|Tresses)/.test(part.material.name))
        return;
      const m = part.material.clone();
      m.color.lerp(/Gold|Brass/.test(m.name) ? trim : enamel, 0.43);
      m.name = title + " " + m.name;
      part.material = m;
    });
    return;
  }
  // Only this recruit's clone changes. Cover the entire head, including
  // circlets and hair, with a continuous dark liner tucked into the gorget.
  head.children.forEach((child) => {
    if (child instanceof T.Mesh) child.visible = false;
  });
  const pos: number[] = [],
    rgb: number[] = [],
    indices: number[] = [];
  const dark = new T.Color(0x100e11),
    steel = new T.Color(0xa6a7a5),
    blue = iron.clone().multiplyScalar(0.42);
  function skin(
    c: T.Color,
    steps: number,
    rows: number,
    vertex: (u: number, t: number) => Point,
  ) {
    const base = pos.length / 3;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= steps; j++) {
        pos.push(...vertex(j / steps, i / rows));
        rgb.push(c.r, c.g, c.b);
        const n = base + i * (steps + 1) + j;
        if (j < steps && i < rows)
          indices.push(
            n,
            n + 1,
            n + steps + 1,
            n + 1,
            n + steps + 2,
            n + steps + 1,
          );
      }
  }
  const { sin, cos, abs, PI } = Math;
  const tau = PI * 2;
  function plates(
    c: T.Color,
    profile: Point[],
    start = -PI,
    end = PI,
    drop = 0,
  ) {
    skin(c, 48, profile.length - 1, (u, t) => {
      const a = start + u * (end - start);
      const [y, x, z] = profile[Math.round(t * (profile.length - 1))];
      return [x * sin(a), y - drop * cos(a), z * cos(a) - 9];
    });
  }
  plates(blue, [
    [-115, 74, 73],
    [-26, 83, 86],
    [23, 98, 97],
    [92, 92, 102],
  ]);
  plates(dark, [
    [0, 88, 92],
    [68, 124, 134],
    [168, 136, 149],
    [237, 126, 133],
  ]);
  plates(
    iron,
    [
      [184, 144, 157],
      [216, 142, 154],
      [259, 130, 142],
      [293, 111, 125],
      [325, 78, 94],
      [344, 46, 54],
      [351, 0, 0],
    ],
    -PI,
    PI,
    -7,
  );
  plates(
    trim,
    [
      [182, 145, 159],
      [187, 148, 160],
      [196, 147, 160],
      [199, 142, 155],
    ],
    -PI,
    PI,
    -7,
  );
  // Segmented nape and flared neck skirt.
  for (let i = 0; i < 4; i++) {
    const y = 142 - 40 * i,
      r = 150 - i * 5;
    plates(
      i % 2 ? iron : blue,
      [
        [y, r + 6, r + 10],
        [y + 18, r, r + 6],
        [y + 47, r - 4, r + 2],
      ],
      1.07,
      tau - 1.07,
      -17,
    );
    plates(
      i === 3 ? trim : steel,
      [
        [y - 3, r + 6, r + 9],
        [y + 3, r + 7, r + 11],
      ],
      1.07,
      tau - 1.07,
      -17,
    );
  }
  function visor(
    c: T.Color,
    y: number,
    h: number,
    offset: number,
    width = 1.34,
  ) {
    skin(c, 40, 2, (u, t) => {
      const a = (u * 2 - 1) * width;
      const ridge = 1 - abs(a) / 1.34;
      const r = 119 + (y + h * t) * 0.154 + offset;
      return [
        sin(a) * r,
        y + h * t - 14 * ridge,
        cos(a) * (r + 14) + ridge ** 3 * 44 - 9,
      ];
    });
  }
  visor(iron, 32, 132, 0);
  visor(trim, 28, 8, 2);
  visor(steel, 155, 10, 3);
  visor(trim, 47, 146, 4, 0.042);
  visor(blue, 193, 23, 1);
  visor(trim, 190, 6, 4);
  // Deep breaths on both sides of the raised central ridge.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      skin(dark, 2, 2, (u, t) => {
        const a = 0.16 + i * 0.144 + 0.057 * u,
          y = 86 - 24 * a + t * (45 - 14 * a);
        const r = 121 + y * 0.154;
        return [
          side * sin(a) * r,
          y - 14 * (1 - a / 1.34),
          cos(a) * (r + 14) + (1 - a / 1.34) ** 3 * 44 - 9,
        ];
      });
    for (const [r, d, c] of [
      [32, 145, trim],
      [24, 151, blue],
      [16, 155, enamel],
      [7, 158, trim],
    ] as const)
      skin(c, 16, 2, (u, t) => [
        side * (d + t * 5),
        179 + r * sin(u * tau) * (1 - t),
        23 + r * cos(u * tau) * (1 - t),
      ]);
  }
  // Comb, running uninterrupted from nasal to nape.
  for (const [w, r, c] of [
    [14, 0, blue],
    [6, 5, trim],
  ] as const)
    skin(c, 4, 32, (u, t) => {
      const a = PI * t,
        rise = (8 + g.rank * 4) * sin(a) ** 2;
      return [
        (u * 2 - 1) * w,
        198 + sin(a) * (160 + r + rise - 8 * abs(2 * u - 1)),
        (161 + r) * cos(a) - 9,
      ];
    });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const helm = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.64,
      roughness: 0.33,
      side: T.DoubleSide,
    }),
  );
  helm.name = title;
  helm.scale.setScalar(proportions(id).head * 0.001);
  helm.castShadow = helm.receiveShadow = true;
  head.add(helm);
}
