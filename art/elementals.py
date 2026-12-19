"""Blender workshop for the four elemental wardens of the Tower."""

from pathlib import Path
import sys
from math import sin, cos, pi, tau
import bpy

sys.path.insert(0, str(Path(__file__).parent))
from realms import Fitting, k, solid, CROP, GEMS


class Mage(Fitting):
    def __init__(self, id, name, metal, cloak, gem):
        self.col = id - 60
        CROP[id] = [(84, 79, 111), (83, 80, 115), (86, 84, 114), (84, 80, 114)][
            self.col
        ]
        GEMS[id] = gem
        super().__init__(
            dict(
                id=id,
                name=name,
                role="Cleric",
                rank=5,
                metal=metal,
                cloak=cloak,
                race="Human",
                stance="seraph" if id % 2 else "",
                full=[0, self.col],
            )
        )
        self.sheet = "mages.webp"
        self.alloy = solid("Enamel" + name, metal, 0.65)
        self.inlay = solid(
            "Encrusted" + name,
            ["c43b07", "0c86c6", "62921a", "7825b0"][self.col],
            0.41,
            0.49,
        )
        self.core = solid("Focus" + name, gem, 0.1, 2.2)
        self.facet = solid(
            "Facet" + name, ["c4560b", "5085bc", "97a838", "afa0ce"][self.col], 0.45
        )
        if id == 61:
            self.trim = k.IRON

    def focus(self, x, y, z, radius):
        # The renderer uses the same local centre in metres as the baked
        # jewel. Keep the centre on the grip, even in a rotated casting pose.
        obj, pivot = k.bones[k.part]
        obj["focus"] = [
            (x - pivot[0]) * 0.00265,
            (pivot[1] - y) * 0.00265,
            (z - pivot[2]) * 0.00265,
        ]
        k.loft(
            self.core,
            [
                (y - radius * cos(a), radius * sin(a), radius * sin(a), x, z)
                for a in (pi * i / 24 for i in range(25))
            ],
            n=32,
        )

    def casting_hand(self, x, y, z):
        # An open, supinated gauntlet, including the inside of the thumb.
        k.orb(k.WOOD, x, y, z + 9, 23, 12, 24, n=20)
        k.orb(self.alloy, x, y + 6, z + 7, 24, 10, 23, n=20)
        for i in range(5):
            if i == 4:
                path = [(-14, 0, 0), (-26, -4, 6), (-33, -16, 9), (-31, -27, 11)]
                widths = [9, 7, 6, 4]
            else:
                u = i - 1.5
                d = 49 - 4 * abs(i - 1)
                path = [
                    (u * 10, 3, 18),
                    (u * 13, -2, d - 9),
                    (u * 16, -14, d),
                    (u * 17, -34 + 4 * abs(i - 1), d - 2),
                ]
                widths = [6, 6, 5, 3.6]
            path = [(x + a, y + b, z + c) for a, b, c in path]
            k.cord(k.WOOD, path, widths, 10)
            for j in range(3):
                a, b = path[j : j + 2]
                k.cord(self.alloy, [a, b], [widths[j] + 0.6, widths[j + 1]], 9)
                r = widths[j] + 0.7
                k.orb(self.trim, *a, r, r, r, n=10)
            k.orb(self.alloy, *path[-1], 3.6, 4, 3.6, n=10)
        self.focus(x, y - 58, z + 21, 17)

    def staff(self, x, y, z):
        k.cord(self.alloy, [(x, 126, z), (x, 828, z)], 6, 14)
        k.loft(
            self.trim,
            [(106, 0.1, 0.1, x, z), (128, 13, 12, x, z), (168, 5, 6, x, z)],
            n=7,
        )
        k.orb(self.jewel, x, 130, z + 11, 5, 9, 4)

        k.cord(self.trim, [(x, 756, z), (x, 783, z), (x, 835, z)], [6, 12, 0.1], 10)
        for t in (140, 153, 193, 258, 279, 373, 386, 592, 755, 767):
            k.orb(self.trim, x, t, z, 10, 6, 10, n=12)
        for s in (-1, 1):
            k.cord(
                self.trim,
                [
                    (x + s * 6 * cos(t * 0.064), t, z + s * 6 * sin(t * 0.064))
                    for t in range(157, 760, 4)
                ],
                1.25,
            )
            # Curved openwork leaves frame the core without crossing it.
            for j, shape in enumerate(
                (
                    [
                        (0, 195),
                        (10, 162),
                        (25, 143),
                        (41, 126),
                        (51, 101),
                        (55, 75),
                        (50, 56),
                        (37, 35),
                        (28, 17),
                        (31, 4),
                    ],
                    [
                        (2, 162),
                        (10, 135),
                        (24, 130),
                        (41, 120),
                        (44, 104),
                        (39, 90),
                        (29, 86),
                        (32, 99),
                    ],
                    [
                        (10, 136),
                        (25, 112),
                        (31, 93),
                        (30, 78),
                        (24, 67),
                        (26, 54),
                        (32, 50),
                    ],
                )
            ):
                points = [(x + s * a, b, z + j * 6) for a, b in shape]
                radii = [
                    0.2 + 7.7 * sin(pi * i / (len(shape) - 1)) ** 0.72
                    for i in range(len(shape))
                ]
                k.cord(self.alloy, points, radii, 9)
                for side in (-1, 1):
                    k.cord(
                        self.trim,
                        [
                            (a + side * r * 0.59, b, c + r * 0.76)
                            for (a, b, c), r in zip(points, radii)
                        ],
                        1.35,
                    )
            for t in (172, 414, 627, 728):
                k.cord(
                    self.trim,
                    [(x, t - 18, z), (x + 12 * s, t, z + 5), (x, t + 21, z)],
                    [1, 4, 1],
                )
                k.orb(self.jewel, x, t, z + 6, 3, 7, 3)
            k.orb(self.jewel, x + s * 41, 105, z + 12, 4, 7, 4)
        self.focus(x, 82, z, 22)

    def shard(self, start, end, size):
        # Alternating mirrored facets and a bright seam down one edge.
        a, b, c = start
        dx, dy, dz = (u - v for u, v in zip(end, start))

        def point(t, u, v):
            return a + dx * t + u * size, b + dy * t, c + dz * t + v * size

        for i in range(6):

            def face(j):
                ang = j * pi / 3
                return [
                    start,
                    point(0.36, sin(ang), cos(ang)),
                    point(0.69, 0.86 * sin(ang), 0.86 * cos(ang)),
                    end,
                ]

            k.surface(
                list(zip(face(i), face(i + 1))),
                [self.facet, self.jewel, self.alloy][i % 3],
            )
        k.cord(
            self.trim,
            [start, point(0.36, 0, 1), point(0.69, 0, 0.86), end],
            [1.4, 1.1, 0.7, 0.08],
        )

    def feather(self, s, x, y, z, dx, dy, span, bright):
        def quill(t, edge=0):
            w = edge * span * sin(pi * t) ** 0.78
            return (
                s
                * (
                    x
                    + dx * (t + 0.13 * sin(t * pi) - 0.055 * sin(t * tau))
                    - w * dy / 105
                ),
                y + dy * t + 11 * sin(t * pi) + w * dx / 105,
                z - 18 * t + 8 * sin(t * pi) - abs(w) * 0.55,
            )

        k.surface(
            [[quill(i / 16, side) for side in (-1, 0, 1)] for i in range(17)],
            self.trim if bright else self.facet,
        )
        k.cord(
            self.alloy if bright else self.trim,
            [quill(i / 16) for i in range(17)],
            [1.9 - i * 0.11 for i in range(17)],
        )
        for j in range(3, 14, 2):
            for side in (-1, 1):
                k.cord(
                    self.trim,
                    [quill((j - 2) / 16), quill(j / 16, side)],
                    [0.64, 0.2],
                    4,
                )

    def foliage(self, path):
        k.cord("Ivy", path, 1.35)
        for j, (x, y, z) in enumerate(path):
            for s in (-1, 1):
                r = 9 + 4 * sin(j * 7.5 + s)
                tip = (x + s * r, y + 1.18 * r, z + 6 + 4 * sin(j))
                middle = (x + s * r * 0.6, y + 5, z + 8)
                k.surface(
                    [
                        [(x, y, z)] * 3,
                        [
                            (middle[0] + dx, middle[1] - dx * s, middle[2] - abs(dx))
                            for dx in (-5, 0, 5)
                        ],
                        [tip] * 3,
                    ],
                    "Ivy" if j % 3 else self.facet,
                )
                k.cord(self.facet, [(x, y, z), middle, tip], [0.85, 0.7, 0.1], 4)

    def crown(self, s):
        if self.col == 0:
            # Tapered flame horns, swept away from the luminous centreline.
            if s > 0:
                self.shard((0, 73, 52), (0, -26, 19), 9)
            for j in range(4):
                curve = [
                    (
                        s * (10 + 5 * j + (19 + j * 7) * t + 6 * sin(8 * t + j)),
                        86 - (90 + 15 * sin(3 * j + 0.8)) * t,
                        45 - 12 * j - 18 * t + 4 * sin(6 * t),
                    )
                    for t in (i / 20 for i in range(21))
                ]
                width = [9.5 * (1 - i / 20) ** 0.74 + 0.05 for i in range(21)]
                k.cord(self.alloy, curve, width, 9)
                k.cord(
                    self.jewel,
                    [(a, b, c + r) for (a, b, c), r in zip(curve, width)],
                    [r * 0.21 for r in width],
                    6,
                )
                k.cord(
                    self.trim,
                    [(a + s * r, b, c) for (a, b, c), r in zip(curve, width)],
                    [r * 0.19 for r in width],
                )
        elif self.col == 1:
            if s > 0:
                self.shard((0, 72, 53), (0, -33, 22), 14)
            for j in range(5):
                self.shard(
                    (s * (9 + j * 6), 82 + j, 48 - j * 9),
                    (s * (18 + j * 10), [-8, 8, -9, 28, 44][j], 19 - j * 8),
                    11 - j * 0.8,
                )
                self.shard(
                    (s * (14 + j * 6), 84 + j * 3, 53 - j * 8),
                    (s * (30 + j * 9), 43 + j * 7, 45 - j * 8),
                    6,
                )
        elif self.col == 2:
            path = [
                (21, 81, 26),
                (45, 62, 20),
                (76, 56, 10),
                (107, 43, 0),
                (119, 21, -8),
                (114, 4, -18),
                (95, -9, -18),
                (90, -24, -17),
            ]
            for j in range(2):
                k.cord(
                    self.alloy if not j else self.trim,
                    [(s * x, y + j * 4, z + j * 8) for x, y, z in path],
                    [r * (0.39 if j else 1) for r in (12, 11, 9, 8, 7, 5, 3, 0.12)],
                    10,
                )
            for x, y, z, dx, dy in [
                (48, 62, 20, 7, -54),
                (69, 56, 11, -4, -42),
                (89, 51, 7, 2, -33),
                (101, 45, 0, 45, -54),
                (115, 35, 0, 40, -23),
                (112, 6, -14, 8, -27),
            ]:
                k.cord(
                    self.trim,
                    [
                        (s * (x + dx * t - 8 * sin(t * 5)), y + dy * t, z - 6 * t)
                        for t in (i / 10 for i in range(11))
                    ],
                    [6.5 - i * 0.64 for i in range(11)],
                    8,
                )
            self.foliage([(s * (41 + 5 * j), 57 - j * 2, 29) for j in range(4)])
            for j in range(0 if s > 0 else 1, 3):
                k.cord(
                    self.trim,
                    [
                        (s * 2, 75, 50),
                        (s * j * 9, 45 + j * 4, 50),
                        (s * j * 13, 12 + j * 12, 32),
                    ],
                    [3, 2, 0.2],
                )
                k.orb(self.jewel, s * j * 12, 29 + j * 10, 41, 2, 5, 2)
        else:
            for j in range(9):
                self.feather(
                    s,
                    34,
                    73 + j * 3,
                    14 + j * 2,
                    43 + 8 * sin(j * 0.43) + j * 4,
                    -102 + j * 10,
                    12,
                    j < 3,
                )
            for j in range(5):
                self.feather(
                    s, 32, 82 + j * 3, 32 + j * 2, 28 + j * 4, -53 + 9 * j, 8, j < 2
                )
            k.cord(
                self.trim,
                [(s * 5, 75, 56), (s * 22, 48, 46), (s * 20, 33, 35), (0, 12, 23)],
                [2, 3, 2, 0.3],
            )
            if s > 0:
                self.shard((0, 77, 52), (0, 17, 41), 6)

    def locks(self, s, hair):
        # Long waves pass behind the mantle. A smaller section falls over
        # the near shoulder and follows the outside of the breastplate.
        for j in range(78):
            a = (j % 39) * pi / 78
            reach = (
                (340 if self.col == 1 else 286) + 65 * sin(j * 0.66) + 17 * sin(j * 4)
            )

            def strand(t):
                return (
                    s
                    * (
                        (37 + 47 * t) * cos(a)
                        + 17 * sin(j * 0.17 + t * 15) * (0.33 + t)
                        + 49 * t * t
                    ),
                    91 + 11 * sin(8 * a) + reach * t,
                    -12
                    - 37 * sin(a)
                    - 107 * (1 - cos(pi * min(1, t * 2.92))) * 0.5
                    - 9 * sin(j * 4)
                    - 7 * sin(t * 10),
                )

            k.cord(
                hair if j % 4 else self.facet,
                [strand(i / 30) for i in range(31)],
                [0.25 + 4.6 * sin(pi * (i + 3) / 33) ** 0.54 for i in range(31)],
                6,
            )
        for j in range(23):
            path = []
            for i in range(36):
                t = i / 35
                path.append(
                    (
                        s * (33 + 34 * t + 9 * sin(15 * t + j * 0.055) + j * 0.58),
                        94 + t * (184 + 45 * sin(j * 0.17)),
                        6 + 80 * min(1, t * 2.9) + 5 * sin(t * 14 + j * 2.4),
                    )
                )
            k.cord(
                hair if j % 3 else self.facet,
                path,
                [0.12 + 3.3 * (1 - i / 35) ** 0.62 for i in range(36)],
                6,
            )

    def face_mesh(self):
        k.joint("Head", "Spine", (0, 164, 0))
        k.loft(self.alloy, [(117, 28, 26, 0, 0), (181, 32, 31, 0, 0)])
        # Project the matching portrait over the cheek plates and visor.
        cx = 313 + 627 * (self.col % 2)
        cy = 282 + 627 * (self.col // 2)
        if self.id >= 65:
            cx = 209 + (self.id - 65) * 418
            cy = [199, 189, 190][self.id - 65]
        rows = []
        for y, w, d, z in [
            (36, 1, 1, 0),
            (43, 27, 30, -3),
            (57, 38, 44, -2),
            (78, 45, 47, -2),
            (96, 44, 48, 0),
            (108, 42, 47, 1),
            (122, 38, 47, 3),
            (144, 29, 44, 7),
            (157, 16, 29, 13),
            (163, 2, 2, 31),
        ]:
            row = []
            for j in range(64):
                a = tau * j / 64
                x = w * sin(a)
                ridge = max(0, cos(a)) ** 20
                row.append(
                    (
                        x,
                        y + ridge * 3,
                        z + d * cos(a) + ridge * 7,
                        cx + x * (1.92 if self.id >= 65 else 2.8),
                        cy + (y - 101) * (1.8 if self.id >= 65 else 2.34),
                    )
                )
            rows.append(row)
        # Limit the portrait projection to the visor. Separate metal plates
        # and a ridged rear shell hide the lining around the temples.
        k.surface([row[-10:] + row[:11] for row in rows], k.VISAGE)
        k.surface([row[10:55] for row in rows], self.alloy)
        for j in [10, 14, 20, 26, 32, 38, 44, 50, 54]:
            k.cord(
                self.trim if j in (10, 32, 54) else self.alloy,
                [row[j][:3] for row in rows],
                [0.2, 1.3, 1.7, 2.1, 2.3, 2, 2, 1.7, 1, 0.4],
                7,
            )
        for j in [3, 6, 7]:
            k.cord(self.trim, [p[:3] for p in rows[j][10:55]], 1.35, 7)
        for s in [-1, 1]:
            k.orb(self.trim, s * 43, 97, 1, 6, 20, 16, n=20)
            k.orb(self.alloy, s * 46, 97, 1, 5, 17, 13, n=20)
            k.orb(self.jewel, s * 51, 97, 1, 2, 7, 5, n=10)
            # Radial temple studs, vent grooves, overlapping rear lames.
            for j in range(9):
                a = tau * j / 9
                k.orb(
                    self.trim,
                    s * 50,
                    97 + 13 * sin(a),
                    1 + 10 * cos(a),
                    1.6,
                    1.8,
                    1.8,
                    n=7,
                )
            for i in range(4):
                k.cord(
                    k.DARK,
                    [
                        (s * (36 - i * 2), 105 + i * 3, 31 + i * 3),
                        (s * (32 - i * 2), 127 + i * 3, 31 + i * 3),
                        (s * (25 - i * 2), 144, 31 + i * 3),
                    ],
                    [1.5, 1.95, 0.22],
                )
            for i in (0, 1, 2):
                k.cord(
                    self.trim,
                    [
                        (s * 45, 79 + 12 * i, -14),
                        (s * 37, 68 + 14 * i, -34),
                        (s * 22, 78 + 15 * i, -46),
                        (0, 94 + 15 * i, -52),
                    ],
                    [1, 1.7, 1.38, 0.33],
                )
            if self.id == 60:
                for j in range(3):
                    self.shard(
                        (s * (18 + 9 * j), 84, 40 - j * 15),
                        (s * (37 + 13 * j), 18 - j * 5, -2 - j * 17),
                        7,
                    )
        hair = solid("Locks" + self.name, "b5b4cb" if self.col == 1 else "9270ab", 0.25)
        k.cord(
            self.trim,
            [(0, 53, 42), (0, 83, 54), (0, 114, 57), (0, 146, 57), (0, 163, 36)],
            [3, 2, 2, 1.8, 0.4],
        )
        k.loft(
            self.inlay,
            [(54, 0.3, 1, 0, 47), (69, 7, 6, 0, 52), (85, 0.1, 1, 0, 55)],
            n=6,
        )
        for s in [-1, 1]:
            k.cord(
                self.jewel,
                [
                    (s * x, y, z)
                    for x, y, z in [
                        (7, 108, 55),
                        (14, 103, 50),
                        (23, 98, 43),
                        (30, 94, 37),
                    ]
                ],
                [0.3, 3.8, 3, 0.1],
                9,
            )
            for dy in [-5, 5]:
                k.cord(
                    self.trim,
                    [
                        (s * x, y + dy, z)
                        for x, y, z in [
                            (3, 111, 57),
                            (11, 103, 53),
                            (22, 98, 44),
                            (31, 91, 36),
                            (42, 71, 20),
                        ]
                    ],
                    [1, 2.4, 1.8, 1, 0.1],
                )
            k.cord(
                self.trim,
                [
                    (s * x, y, z)
                    for x, y, z in [
                        (32, 90, 35),
                        (30, 122, 36),
                        (24, 146, 39),
                        (3, 163, 38),
                    ]
                ],
                [2, 1.7, 1.6, 0.6],
            )
            self.crown(s)
            if self.female:
                self.locks(s, hair)

    def hair_mesh(self):
        pass

    def charge(self, x, y):
        import numpy as np

        u, v = (x - 0.5) * 2, (y - 0.35) * 2
        a = np.arctan2(v, u)
        d = np.hypot(u, v)
        petals = [7, 6, 4, 8][self.col]
        mark = (abs(d - 0.238 - 0.066 * np.cos(petals * a)) < 0.021) | (
            abs(d - 0.12) < 0.016
        )
        if self.col == 0:
            mark |= (abs(v + 0.07 - np.abs(u) * 1.5) < 0.027) & (abs(u) < 0.19)
        elif self.col == 1:
            mark |= (abs(np.sin(3 * a)) < 0.115) & (d < 0.4)
        elif self.col == 2:
            mark |= (abs(u) < 0.024) & (v > 0.04) & (v < 0.51)
        else:
            mark |= (abs(u + 0.5 * v - 0.058 * np.sign(v)) < 0.028) & (abs(v) < 0.37)
        # A repeating gold vine on the two selvages follows every fold.
        border = 1 - abs(u)
        winding = 0.23 + 0.046 * np.sin(21 * v)
        mark |= (abs(border - winding) < 0.008) | (abs(border - 0.146) < 0.005)
        mark |= (
            abs(np.hypot((border - winding) * 1.6, (v % 0.15) - 0.075) - 0.049) < 0.009
        )
        return mark.astype(float)

    def regalia(self):
        for s in (-1, 1):
            k.part = "Arm" + ("R" if s < 0 else "L")
            # Overlapping dished pauldrons. Pick out the chased edge of
            # each plate with a second, narrower seam of coloured enamel.
            for j in reversed(range(3)):

                def scale(t, a):
                    r = (31 + 43 * t - j * 5) * (0.83 if self.female else 1)
                    x = k.width - 8 + 14 * j + r * sin(a)
                    y = (
                        154
                        + 24 * j
                        + 32 * t
                        + 24 * (1 - sin(a))
                        - 16 * t**3
                        + 5 * cos(4 * a) * t
                    )
                    z = 4 + (57 + 33 * t - 6 * j) * cos(a)
                    return (s * x, y, z)

                rows = []
                for i in range(13):
                    t = i / 12
                    row = []
                    for l in range(41):
                        a = -0.54 + 4.22 * l / 40
                        x, y, z = scale(t, a)
                        row.append(
                            (
                                x,
                                y,
                                z,
                                self.u(self.cx + s * (25 + 23 * sin(a))),
                                self.v(51 + 17 * t + 6 * j),
                            )
                        )
                    rows.append(row)
                k.surface(rows, k.METAL)
                for i in (0, 10, 12):
                    k.cord(
                        self.trim if i != 10 else self.alloy,
                        [p[:3] for p in rows[i]],
                        2 if i == 12 else 1.15,
                        7,
                    )
                for l in range(3, 40, 5):
                    k.orb(self.trim, *rows[11][l][:3], 2, 2, 2, n=8)
                for l in (5, 10, 15, 20, 25, 30, 35):
                    x, y, z = rows[9][l][:3]
                    k.cord(
                        self.trim,
                        [(x, y, z), (x + s * 6, y - 9, z + 2), (x + s * 15, y - 13, z)],
                        [2, 1.3, 0.12],
                    )
            if self.col == 0:
                for j in range(4):
                    x, y = k.width - 8 + 16 * j, 192 + 6 * j
                    for d in (-1, 1):
                        path = [
                            (s * x, y, d * 40),
                            (s * (x + 10), y - 23, d * 41),
                            (s * (x + 27), y - 49, d * 29),
                            (s * (x + 43), y - 64 + j * 7, d * 18),
                        ]
                        k.cord(self.alloy, path, [14, 15, 8, 0.1], 9)
                        k.cord(
                            self.jewel,
                            [
                                (a, b, c + v * d)
                                for (a, b, c), v in zip(path, [14, 15, 8, 0])
                            ],
                            [1, 1.4, 1, 0.15],
                        )
            elif self.col == 1:
                for j in range(7):
                    x = k.width + 6 * j
                    self.shard(
                        (s * x, 194 + j * 4, 51),
                        (s * (x + 40), 143 + j * 11, 48 - 6 * j),
                        9,
                    )
            elif self.col == 2:
                for j in range(4):
                    self.foliage(
                        [
                            (
                                s * (89 + j * 17 + i * 3),
                                155 + 3 * j + i * i * 1.35,
                                67 + 18 * sin(i * 0.57 + j),
                            )
                            for i in range(9)
                        ]
                    )
            else:
                for j in range(11):
                    self.feather(
                        s, 68, 181 + 5 * j, 61, 72 - j * 2, -45 + 7 * j, 14, j % 4 == 0
                    )
            # Cascading, fluted outer robe panels. Their open fronts leave
            # space for the greaves as the legs spread in battle stance.
            k.part = "Hips"
            rows = []
            for i in range(38):
                t = i / 37
                row = []
                for l in range(41):
                    u = l / 40
                    a = 0.28 + 1.84 * u + (0.22 + 0.065 * sin(4 * t)) * t
                    fold = sin(u * 43 + t * 5) * 9 + cos(u * 71 - 6 * t) * 4
                    w = (89 if self.female else 103) + t * 84 + t * t * 55 + fold
                    d = 81 + t * 78 + fold + 31 * sin(pi * t) ** 2
                    y = 362 + t * (405 + 53 * sin(pi * u) + 10 * sin(u * 22))
                    x = s * w * sin(a)
                    z = d * cos(a) - 10 * t * t
                    row.append(
                        (
                            x,
                            y,
                            z,
                            1774 * u * 0.55,
                            887 * t,
                        )
                    )
                rows.append(row)
            k.surface(rows, "Brocade" + self.name)
            for l in (0, 2, 39):
                k.cord(
                    self.trim,
                    [row[l][:3] for row in rows],
                    1.28,
                )
            for i in (35, 37):
                k.cord(self.trim, [p[:3] for p in rows[i]], 1.37)
            if self.col == 2:
                for j in range(3):
                    self.foliage(
                        [
                            rows[i][2 + j * 5 + round(1.7 * sin(i * 0.39))][:3]
                            for i in range(j, 24 + j * 4)
                        ]
                    )
            if self.col == 3:
                for j in range(6):
                    # Follow the ridges of the skirt with slender curved plumes.
                    row_index = 10 + j * 3
                    col = 3 + j % 3 * 3
                    x, y, z = rows[row_index][col][:3]
                    self.feather(
                        s,
                        abs(x),
                        y,
                        z + 3,
                        46 + 18 * sin(j * 1.35),
                        104 + 22 * sin(j * 2.7),
                        7,
                        False,
                    )
            if self.col == 0:
                for j in range(4):
                    k.cord(
                        self.jewel,
                        [
                            (
                                s * (34 + 7 * j + 5 * sin(q * 2)),
                                367 + q * 7,
                                84 + q * 0.5,
                            )
                            for q in range(8 + 2 * j)
                        ],
                        [1.2] * (7 + 2 * j) + [0.1],
                        5,
                    )
            # Layered hip armor fans out across the sides of the robe.
            for j in range(3):
                panels = []
                for i in range(10):
                    t = i / 9
                    row = []
                    for l in range(17):
                        a = 0.33 + l * 0.09 + 0.1 * j
                        r = (98 if self.female else 111) + 14 * j + t * 25
                        row.append(
                            (
                                s * r * sin(a),
                                367
                                + j * 42
                                + t * 72
                                + 22 * sin(a)
                                + 8 * cos(4 * a)
                                - 50 * cos(a) * t,
                                (95 + j * 7 + 10 * t) * cos(a),
                                self.u(self.cx + s * (14 + 21 * sin(a))),
                                self.v(114 + j * 19 + t * 26),
                            )
                        )
                    panels.append(row)
                k.surface(panels, k.METAL)
                if self.col == 0:
                    for m in (3, 7, 10):
                        path = [
                            panels[i][m + round(sin(i * 2 + m + j))][:3]
                            for i in range(10)
                        ]
                        k.cord(
                            self.jewel,
                            path,
                            [0.15, 1, 1.3, 1.1, 1, 0.6, 1.1, 0.96, 0.6, 0.1],
                            6,
                        )
                if self.col == 1:
                    self.shard(panels[0][3][:3], panels[9][6][:3], 6)
                for i in (0, 8, 9):
                    k.cord(self.trim, [p[:3] for p in panels[i]], 1.4, 7)
                k.cord(self.trim, [row[0][:3] for row in panels], 1.4)
            # Two narrow trails of embroidery run down the central stole.
            k.cord(
                self.trim,
                [
                    (s * w, y, z)
                    for y, w, z in [
                        (376, 26, 78),
                        (476, 34, 88),
                        (617, 50, 94),
                        (715, 55, 104),
                        (766, 0, 108),
                    ]
                ],
                1.55,
            )
            k.part = "Spine"
            # Engraved, raised rim around the throat and the two gorget wings.
            for i in range(3):
                k.cord(
                    self.trim,
                    [
                        (s * 37, 164 + i * 6, 7),
                        (s * 26, 170 + i * 7, 34),
                        (s * 13, 181 + i * 7, 50),
                        (0, 188 + i * 8, 57),
                    ],
                    [1, 2.1, 1.55, 1],
                )
            k.cord(
                self.alloy,
                [
                    (s * 62, 204, 49),
                    (s * 57, 175, 40),
                    (s * 49, 149, 28),
                    (s * 54, 122, 12),
                ],
                [12, 9, 6, 0.2],
            )
            k.cord(
                self.trim,
                [
                    (s * 60, 204, 62),
                    (s * 57, 175, 50),
                    (s * 49, 149, 34),
                    (s * 54, 122, 12),
                ],
                [2, 2, 1.5, 0.1],
            )
            for j in range(3):
                y = 210 + j * 44
                w = (68 if self.female else 86) - j * 5
                d = [91, 85, 72][j]
                path = [
                    (0, y + 42, d),
                    (s * w * 0.42, y + 9, d - 9),
                    (s * w * 0.76, y, d - 23),
                    (s * w, y - 16, d - 48),
                ]
                k.cord(self.alloy, path, [1, 5, 4, 0.2], 9)
                k.cord(
                    self.trim,
                    [(a, b - 2, c + v) for (a, b, c), v in zip(path, [2, 5, 4, 1])],
                    [1.7, 2.4, 2, 0.1],
                )
                if self.col == 0:
                    k.cord(self.jewel, [(a, b + 4, c + 3) for a, b, c in path], 1.14)
            k.cord(
                self.trim,
                [
                    (0, 359, 78),
                    (s * 26, 345, 74),
                    (s * 45, 350, 68),
                    (s * 68, 338, 44),
                    (s * 74, 325, 20),
                ],
                [2, 4, 3, 2, 0.1],
            )
        for y, z, r in [(219, 97, 13), (353, 79, 16)]:
            for j in range(10):
                a = tau * j / 10
                k.cord(
                    self.trim,
                    [
                        (r * sin(a), y + r * cos(a), z),
                        (r * 1.6 * sin(a + 0.26), y + r * 1.8 * cos(a + 0.26), z - 5),
                        (r * 2.7 * sin(a), y + r * 2.8 * cos(a), z - 18),
                    ],
                    [3.1, 2.1, 0.08],
                )
            k.orb(self.alloy, 0, y, z - 6, r + 4, r + 11, 8, n=18)
            for ratio in (1, 1.32):
                k.cord(
                    self.trim,
                    [
                        (r * ratio * sin(a), y + 1.54 * r * ratio * cos(a), z)
                        for a in (i * tau / 32 for i in range(33))
                    ],
                    1.48,
                )
            for j in range(8):
                a = tau * j / 8
                k.orb(
                    self.trim,
                    r * 1.14 * sin(a),
                    y + 1.67 * r * cos(a),
                    z + 1,
                    2,
                    2,
                    2,
                    n=8,
                )
            k.loft(
                self.inlay,
                [
                    (y - r * 1.5, 0.1, 0.1, 0, z),
                    (y - 3, r * 0.73, 9, 0, z + 4),
                    (y, r, 10, 0, z + 4),
                    (y + 5, r * 0.61, 8, 0, z + 4),
                    (y + r * 1.5, 0.1, 0.1, 0, z),
                ],
                n=7,
            )


class Sovereign(Mage):
    """Body and face samples both reference the three columns of sovereigns.webp."""

    def __init__(self, id, name, metal, cloak, gem):
        super().__init__([61, 62, 60][id - 65], name, metal, cloak, gem)
        self.id = id
        self.sheet = "sovereigns.webp"
        self.cx, self.breast, self.belt = [(88, 81, 109), (84, 80, 110), (92, 83, 111)][
            id - 65
        ]
        self.u = lambda x: 1774 * (id - 65 + x / 160) / 3
        self.v = lambda y: 887 * (1 + y / 160) / 3
        self.w = lambda x: 1774 * x / 480
        if id == 67:
            self.casting_hand = None
            self.trim = solid("Hematite", "814735", 0.7)
            self.role = "Reaver"
        if id == 66:
            self.facet = solid("Malachite", "14ab65", 0.4)
            self.inlay = solid("Onyx", "0c4436", 0.3)

    def crown(self, s):
        if self.id == 65:
            super().crown(s)
            for i in range(3):
                x = s * (39 + i * 5)
                k.cord(
                    self.trim, [(x, 80, -6 * i), (x + s * 3, 122 + i * 8, -7 * i)], 0.8
                )
                self.shard(
                    (x + s * 3, 122 + i * 8, -7 * i),
                    (x + s * 3, 148 + i * 8, -8 * i),
                    4,
                )
        elif self.id == 66:
            for j in range(8):
                a = (j + 0.5) * pi / 8
                x = s * sin(a)
                z = cos(a)
                h = 54 - (j % 2) * 18
                k.cord(
                    self.trim,
                    [
                        (45 * x, 78, 48 * z),
                        (49 * x, 53, 52 * z),
                        (55 * x, 53 - h, 57 * z),
                    ],
                    [7, 4, 0.2],
                    9,
                )
                k.orb(self.jewel, 48 * x, 62, 53 * z, 3, 7, 3)
            for h in (59, 66, 74):
                k.ring(self.trim, 0, h, 0, 47, 51, 2.4)
            for i in range(5):
                x = s * (3 + 5 * i)
                k.cord(
                    k.DARK,
                    [(x, 119, 57 - i * 2), (x * 0.82, 145 - 2 * i, 55 - i * 2)],
                    [2, 1.3],
                    7,
                )
            k.cord(
                self.trim, [(s * 45, 78, 15), (s * 58, 156, 18), (s * 63, 226, 56)], 1.9
            )
            k.orb(self.jewel, s * 63, 226, 56, 4, 10, 5)
        else:
            curve = [
                (s * (37 + 53 * sin(2.6 * t)), 85 - 96 * t**1.55, 3 - 18 * t)
                for t in (i / 20 for i in range(21))
            ]
            k.cord(
                self.alloy,
                curve,
                [19 * (1 - i / 20) ** 0.7 + 0.2 for i in range(21)],
                12,
            )
            for j in range(1, 18, 3):
                r = 19 * (1 - j / 20) ** 0.7 + 1
                k.cord(self.trim, curve[j : j + 2], r, 12)
            k.cord(
                self.jewel,
                [(0, 61, 45), (s * 6, 85, 54), (s * 2, 111, 58), (s * 3, 151, 53)],
                [1.3, 1, 2, 0.8],
            )

    def staff(self, x, y, z):
        if self.id != 67:
            super().staff(x, y, z)
            return
        k.cord(self.alloy, [(x, 112, z), (x, 625, z)], 11, 14)
        for t in range(240, 630, 32):
            k.orb(self.trim, x, t, z, 13, 6, 13, n=14)
        for h, w, d in [(145, 92, 47), (142, 76, 51), (141, 48, 54)]:
            k.loft(
                self.alloy if w != 76 else self.trim,
                [
                    (h - 62, w - 10, d - 9, x, z),
                    (h - 50, w, d, x, z),
                    (h + 50, w, d, x, z),
                    (h + 62, w - 10, d - 9, x, z),
                ],
                n=8,
            )
        for s in (-1, 1):
            k.cord(
                self.jewel,
                [
                    (x, 81, z + 48 * s),
                    (x + 18, 125, z + 55 * s),
                    (x - 12, 158, z + 55 * s),
                    (x + 7, 200, z + 51 * s),
                ],
                2.3,
            )
            for side in (-1, 1):
                k.cord(
                    self.jewel,
                    [
                        (x + 38 * side, 100, z + 51 * s),
                        (x + 28 * side, 122, z + 55 * s),
                        (x + 4, 131, z + 56 * s),
                    ],
                    1.5,
                )

    def regalia(self):
        if self.id != 67:
            super().regalia()
            return
        for s in (-1, 1):
            k.part = "Arm" + ("R" if s < 0 else "L")
            for j in range(3):
                self.shard(
                    (s * (103 + 18 * j), 190 + j * 8, 0),
                    (s * (142 + 32 * j), 126 + j * 24, 3),
                    17,
                )
            k.part = "Spine"
            k.cord(
                self.jewel,
                [(s * 62, 210, 56), (s * 29, 240, 74), (s * 38, 252, 76), (0, 275, 79)],
                2.1,
            )
            k.cord(
                self.jewel,
                [(s * 41, 272, 73), (s * 10, 301, 72), (s * 16, 312, 71), (0, 334, 69)],
                1.6,
            )


bosses = "--sovereigns" in sys.argv
sovereigns = [
    ("Ice Queen", "aec6e8", "163467", "38dfff"),
    ("Lich Emperor", "594839", "0e4939", "39ff89"),
    ("Magma Titan", "3e3030", "711817", "ff5609"),
]
solid("Ivy", "6d8d27")
for i, unit in enumerate(
    sovereigns
    if bosses
    else [
        ("Veyr", "321d1c", "711511", "ff690a"),
        ("Nivara", "8d9fbd", "183572", "53dbff"),
        ("Orren", "594529", "27371a", "abff19"),
        ("Zephyra", "766287", "5b3376", "c07aff"),
    ]
):
    m = Sovereign(65 + i, *unit) if bosses else Mage(60 + i, *unit)
    m.build()
    k.bones["Root"][0].location.x = (i - 1.5) * 1.75
    image = bpy.data.images.load(
        str(k.BASE / ("public/sovereigns.webp" if bosses else "public/faces.webp")),
        check_existing=True,
    )
    for obj in k.collection.objects:
        if obj.type == "MESH" and obj.active_material == k.materials[k.VISAGE]:
            mat = obj.active_material.copy()
            tree = mat.node_tree
            tex = tree.nodes.new("ShaderNodeTexImage")
            tex.image = image
            tree.links.new(
                tex.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
            )
            obj.active_material = mat
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(
    filepath=str(k.WORK / ("Sovereigns.blend" if bosses else "Elementals.blend")),
    compress=True,
)
