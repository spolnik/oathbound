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
        if id == 61:
            self.trim = k.IRON

    def staff(self, x, y, z):
        k.cord(self.alloy, [(x, 126, z), (x, 828, z)], 6, 12)
        for t in (133, 146, 265, 280, 369, 390, 765, 790, 812):
            k.orb(self.trim, x, t, z, 10, 9, 10, n=10)
        for s in [-1, 1]:
            k.cord(
                self.trim,
                [
                    (
                        x + 6 * cos(t * 0.078 + s * pi / 2),
                        t,
                        z + 6 * sin(t * 0.078 + s * pi / 2),
                    )
                    for t in range(145, 810, 4)
                ],
                1.35,
            )
            for i in range(2):
                k.cord(
                    self.trim if i == 0 else self.alloy,
                    [
                        (x + s * r, y, z + i * 7)
                        for r, y in [
                            (2, 149),
                            (13, 126),
                            (35 + i * 6, 110),
                            (47 + i * 6, 83),
                            (42 + i * 6, 55),
                            (24 + i * 8, 23 - i * 14),
                        ]
                    ],
                    [6, 8, 7, 5, 4, 0.1],
                    9,
                )
            k.orb(self.jewel, x + s * 33, 112, z + 6, 5, 9, 6)
        k.orb(self.jewel, x, 84, z, 24, 25, 24, n=32)
        for j in range(2):
            k.cord(
                self.trim,
                [
                    (
                        x + 28 * cos(t),
                        84 + 28 * sin(t) * 0.5,
                        z + 28 * sin(t) * (0.9 if j else -0.9),
                    )
                    for t in (i * tau / 32 for i in range(33))
                ],
                1.7,
            )
        k.part = "GripR"
        k.orb(
            self.jewel,
            k.bones[k.part][1][0],
            k.bones[k.part][1][1] + 29,
            k.bones[k.part][1][2] + 14,
            14,
            14,
            14,
            n=16,
        )
        k.part = "GripL"

    def face_mesh(self):
        k.joint("Head", "Spine", (0, 164, 0))
        k.loft(self.alloy, [(117, 28, 26, 0, 0), (181, 32, 31, 0, 0)])
        # Project the matching portrait over the cheek plates and visor.
        cx = 313 + 627 * (self.col % 2)
        cy = 282 + 627 * (self.col // 2)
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
                        cx + x * 2.8,
                        cy + (y - 101) * 2.34,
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
        hair = solid("Locks" + self.name, "b5b4cb" if self.col == 1 else "9270ab", 0.25)
        k.cord(
            self.trim,
            [(0, 53, 42), (0, 83, 54), (0, 114, 57), (0, 146, 57), (0, 163, 36)],
            [3, 2, 2, 1.8, 0.4],
        )
        k.loft(
            self.jewel,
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
            if self.col == 2:
                for j in range(2):
                    k.cord(
                        self.trim,
                        [
                            (s * x, y + j * 6, z - j * 10)
                            for x, y, z in [
                                (28, 86, 10),
                                (53, 65, 21),
                                (88, 56, 8),
                                (112, 34, -8),
                                (122, 12, -21),
                                (116, -8, -28),
                            ]
                        ],
                        [11, 8, 6, 5, 3, 0.1],
                        10,
                    )
                for x, y in [(56, 65), (89, 55), (108, 40)]:
                    k.cord(
                        self.trim,
                        [
                            (s * x, y, 10),
                            (s * (x - 9), y - 17, 4),
                            (s * (x - 10), y - 39, -11),
                            (s * x, y - 51, -8),
                        ],
                        [6, 4, 3, 0.1],
                    )
                k.cord(
                    self.trim,
                    [(s * 82, 56, 7), (s * 124, 54, 4), (s * 146, 32, -14)],
                    [6, 3, 0.1],
                )
            elif self.col == 3:
                for j in range(9):
                    points = [
                        (s * 37, 93 + j, -4 + j),
                        (s * (58 + j * 1.6), 62 + j * 5, -6 + j),
                        (s * (72 + 6 * sin(j * 0.36) + j * 3.4), -12 + 13 * j, -26 + j),
                    ]
                    k.cord(self.alloy, points, [6, 11, 0.1], 8)
                    k.cord(k.GOLD, [(x, y, z + 6) for x, y, z in points], [3, 2, 0.1])
            else:
                for j in range(5):
                    x = s * j * 10
                    tip = -12 + j * 12
                    z = 36 - j * 5
                    k.cord(
                        self.alloy if j % 2 else self.trim,
                        [
                            (x, 87, z),
                            (x * 1.12, 51, z + 2),
                            (x * 1.44, tip + 17, z),
                            (x * 1.51, tip, z - 5),
                        ],
                        [7, 10, 6, 0.1],
                        7,
                    )
                    k.cord(
                        self.jewel,
                        [
                            (x, 70, z + 9),
                            (x * 1.3, tip + 20, z + 8),
                            (x * 1.52, tip, z - 4),
                        ],
                        [1, 4, 0.1],
                        5,
                    )
            if self.female:
                for i in range(38):
                    a = i * pi / 72
                    start = 95 + 12 * sin(a * 7)
                    k.cord(
                        hair if i % 4 else self.alloy,
                        [
                            (
                                s
                                * (
                                    (34 + 19 * t) * cos(a)
                                    + 11 * sin(i * 0.27 + t * 11) * t
                                ),
                                start + t * (205 + 48 * sin(i * 1.6)),
                                -9
                                - 31 * sin(a)
                                - 106 * sin(t * 1.72) ** 2
                                - 7 * sin(i * 4),
                            )
                            for t in (j / 30 for j in range(31))
                        ],
                        [1, 4]
                        + [4.4 - 1.6 * j / 25 for j in range(25)]
                        + [2, 1.7, 0.8, 0.1],
                        7,
                    )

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
        return mark.astype(float)

    def regalia(self):
        for s in [-1, 1]:
            k.part = "Arm" + ("R" if s < 0 else "L")
            # Let the outer scales extend beyond the mantle. The secondary
            # seam follows the long edge of each overlapping plate.
            for j in range(4):
                x = k.width - 3 + j * 5
                y = 177 + j * 16
                z = 41 + j * 3
                r = 66 - 5 * j
                line = [
                    (s * (x + dx), y + dy, z + dz)
                    for dx, dy, dz in [
                        (-7, 10, 6),
                        (15, 0, 9),
                        (31, -5, 9),
                        (r - 10, -9, 4),
                        (r + 7, -14, -8),
                    ]
                ]
                k.cord(self.alloy, line, [14, 19, 15, 7, 0.1], 9)
                k.cord(
                    self.trim,
                    [
                        (a, b + 3, c + d)
                        for (a, b, c), d in zip(line, [13, 18, 14, 7, 0])
                    ],
                    [1.5, 2.1, 2.3, 1, 0.1],
                    7,
                )
                k.orb(self.jewel, s * (x + 23), y, z + 17, 4, 4, 3, n=9)
            for j in range(5):
                x = s * (k.width - 6 + 10 * j)
                y = 188 + j * 7
                k.cord(
                    self.alloy,
                    [
                        (x, y, 4),
                        (x + s * 18, y - 19, 4),
                        (x + s * 38, y - 37 + j * 4, -19),
                    ],
                    [19, 12, 0.1],
                    8,
                )
                k.cord(
                    self.jewel if self.col == 1 else self.trim,
                    [
                        (x, y, 23),
                        (x + s * 18, y - 22, 15),
                        (x + s * 38, y - 37 + j * 4, -19),
                    ],
                    [4, 3, 0.1],
                )
            if self.col == 2:
                for j in range(17):
                    k.orb(
                        "Ivy",
                        s * (80 + 4 * j),
                        165 + 0.13 * j * j + 7 * sin(j),
                        26 + 8 * cos(j),
                        8,
                        5,
                        12,
                        n=7,
                    )
        k.part = "Spine"
        for s in [-1, 1]:
            k.cord(
                self.trim,
                [
                    (s * 75, 188, 57),
                    (s * 58, 205, 74),
                    (s * 36, 211, 85),
                    (s * 14, 208, 92),
                ],
                2.3,
                8,
            )
        k.orb(self.trim, 0, 210, 90, 17, 21, 6, n=16)
        k.loft(
            self.jewel,
            [(187, 0.2, 0.1, 0, 93), (210, 12, 8, 0, 97), (231, 0.1, 0.2, 0, 93)],
            n=7,
        )
        k.part = "Hips"
        for s in [-1, 1]:
            k.cord(
                self.trim,
                [
                    (s * w, y, z)
                    for y, w, z in [
                        (382, 30, 62),
                        (490, 39, 73),
                        (634, 56, 78),
                        (771, 83, 87),
                    ]
                ],
                2.1,
            )


solid("Ivy", "6d8d27")
for i, unit in enumerate(
    [
        ("Veyr", "54251d", "711511", "ff690a"),
        ("Nivara", "94b4d7", "183572", "53dbff"),
        ("Orren", "584525", "27371a", "abff19"),
        ("Zephyra", "816394", "5b3376", "c07aff"),
    ]
):
    m = Mage(60 + i, *unit)
    m.build()
    k.bones["Root"][0].location.x = (i - 1.5) * 1.75
    image = bpy.data.images.load(str(k.BASE / "public/faces.webp"), check_existing=True)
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
bpy.ops.wm.save_as_mainfile(filepath=str(k.WORK / "Elementals.blend"), compress=True)
