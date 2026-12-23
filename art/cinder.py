"""Anatomy, ear cartilage and regalia of the Cinderclan in head-joint space."""

from math import sin, cos, pi, tau, exp
from random import Random

import knights as k
from human_head import Shape, Expression, head_grid, eye_grid
from portrait_fit import CINDER

FACES = {
    39: Shape(43, 0.88, 2.1, 5.92, 16.9, 1.52, 0.62, 25),
    40: Shape(39.2, 0.829, 1.5, 2.97, 10.43, 1.13, 1.1, 23.8),
    41: Shape(39.4, 0.789, 1.14, 2.91, 13.63, 1.17, 0.92, 22.4),
    42: Shape(42.8, 0.955, 2.73, 5.62, 11.86, 1.26, 0.84, 30),
    43: Shape(38.9, 0.792, 1.11, 3.37, 12.76, 1.11, 0.94, 22.8),
    44: Shape(43.7, 0.963, 3.83, 6.1, 11.46, 1.37, 0.91, 32),
    45: Shape(39.3, 0.855, 1.28, 3.13, 9.95, 1.11, 1.08, 24),
    46: Shape(42.4, 0.845, 2.33, 5.16, 16.2, 1.52, 0.77, 24.5),
    47: Shape(39.6, 0.823, 1.19, 2.27, 9.41, 1.16, 1.18, 23),
    48: Shape(43, 0.971, 3.34, 5.18, 10.82, 1.34, 0.95, 30),
    56: Shape(42.1, 0.808, 2.32, 5.55, 17.4, 1.46, 0.63, 24.6),
    57: Shape(42.9, 0.84, 2.27, 5.7, 16.67, 1.45, 0.65, 25),
    58: Shape(40.4, 0.87, 1.97, 3.38, 9.46, 1.17, 1.13, 25),
    59: Shape(44, 0.983, 3.56, 6.3, 12.63, 1.48, 0.9, 32),
}
# Length and rise of each ear. Grib's cartilage droops with age.
EARS = {
    39: (57, 11),
    40: (40, 29),
    41: (52, 16),
    42: (43, 32),
    43: (51, 20),
    44: (39, 31),
    45: (42, 30),
    46: (54, -5),
    47: (49, 13),
    48: (34, 16),
    56: (62, 16),
    57: (54, 12),
    58: (43, 31),
    59: (48, 23),
}
# Base radius, exposed length, half-spacing, outward angle at the root.
TUSKS = {
    40: (1.72, 7.3, 11.9, 2),
    42: (2.39, 8.35, 13.7, 2.2),
    44: (2.91, 10.5, 14.4, 2.3),
    45: (1.86, 7.55, 12, 2.3),
    48: (2.7, 9.9, 13.9, 2.43),
    58: (2.06, 8.9, 12.6, 2.1),
    59: (3.61, 12.1, 15.2, 2.43),
}


def face(unit):
    uid = unit.id
    shape = FACES[uid]
    unit.wide = shape.width
    old = uid in (39, 46, 56, 57)
    pose = Expression(
        -0.46 if unit.female else 0.16,
        -1.34 if unit.female else -0.83,
        -1.27 if unit.female else -1.79,
        0.16 if uid in (40, 43, 56) else 0,
    )
    rows = list(head_grid(shape, pose, close=True))
    for row in rows:
        for i, (x, y, z, a, t) in enumerate(row):
            if unit.hob and not unit.female:
                # Ease the abrupt angle below the ear but keep the projecting chin.
                x *= 1 - 0.042 * exp(-(((y - 124) / 9) ** 2))
                row[i] = (x, y, z, a, t)
            if z < 15:
                continue
            u = abs(x)

            def bell(cx, cy, w, h):
                return exp(-(((u - cx) / w) ** 2) - ((t - cy) / h) ** 2)

            # Round the point and push the underside down over the lip.
            if unit.small and uid != 47:
                drop = 3.81 if old else 2
                y += min(1, max(0, (t - 106) / 5)) * drop * bell(0, 116, 7.1, 6.36)
                z += 2.13 * bell(5, 118, 3.2, 3.33) - 3.36 * bell(0, 116.3, 4.8, 4.7)
                z += 1.08 * bell(21, 112, 7, 5.3) - 1.6 * bell(23, 126, 6, 6)
            else:
                z -= 1.75 * bell(0, 116, 5.7, 5)
            if unit.hob:
                # Carry the lower canines on the jaw, above a broad chin.
                z += (1.68 if unit.female else 3.34) * bell(10, 135, 13, 7.8)
                z += 1.25 * bell(21, 114, 7.8, 6.4)
            if old or not unit.female:
                # Brow ridge, glabella furrow and folds towards the mouth.
                z += 1.86 * bell(9, 97, 8, 3.46) - 0.84 * bell(2, 94, 1.63, 4)
                z -= 1.04 * bell(10 + 0.61 * (t - 119), 126, 1.68, 7)
                for h in (77, 82, 87):
                    z -= 0.46 * bell(0, h + 0.76 * cos(x * 0.22) + 0.04 * u, 19, 1)
            row[i] = (x, y, z, a, t)
    path = k.BASE / "art" / ("cinder-ember.png" if unit.female else "cinder-ash.png")
    if uid in (56, 59):
        path = k.BASE / "public" / "realms" / "faces-3.webp"
    skin, iris = k.studio_portrait(rows, uid, shape, fit=CINDER[uid], path=path)
    for s in (-1, 1):
        lens = eye_grid(shape, s, close=True)
        k.surface(lens, iris)
        k.eyelashes(lens[0], s, iris)
        ear(unit, s, skin)
        if uid in TUSKS:
            tusk(unit, s)


def tusk(unit, s):
    r, length, span, splay = TUSKS[unit.id]
    span -= 2.34
    r *= 0.87
    length += 2.38
    # The ivory tip rolls back towards the face in profile.
    path = []
    radii = []
    for j in range(15):
        t = j / 14
        x = span + splay * sin(t * 1.43)
        y = 135.2 - length * t
        z = (38.1 if unit.female else 39.25) + 4.41 * sin(2.26 * t) + 1.64 * t
        path.append((s * x, y, z))
        radii.append(r * (0.79 + 0.36 * sin(pi * t)) * (1 - t**1.5) + 0.055)
    k.cord("Goose", path, radii, 12)


def ear(unit, s, mat):
    uid = unit.id
    length, lift = EARS[uid]
    w = unit.wide - 9
    bow = 11 if unit.small else 4
    length += 5 if unit.female else 1

    def point(t, a):
        h, c = sin(a), cos(a)
        thick = (1 - t) ** 0.76
        helix = exp(-(((abs(h) - 0.79) / 0.195) ** 2))
        ridge = exp(-(((h - 0.42 + 0.99 * t) / 0.17) ** 2))
        bowl = exp(-(((t - 0.36) / 0.23) ** 2) - ((h + 0.03) / 0.49) ** 2)
        lobe = exp(-(((t - 0.31) / 0.137) ** 2))
        x = w + length * t
        y = (
            112
            - lift * t**0.94
            - bow * sin(pi * t)
            + (18 if unit.small else 15) * h * thick
        )
        y += lobe * (3.25 + 3.46 * h)
        z = (
            10
            - 17 * t
            + 7 * t**3
            + thick
            * (7.88 * c + max(0, c) ** 0.51 * (6.55 * helix + 4.18 * ridge - 4 * bowl))
        )
        light = 0.52 + 0.19 * c + 0.19 * helix + 0.16 * ridge - 0.43 * bowl
        return s * x, y, z, 1774 * max(0.04, min(0.98, light)), 887 * 0.98

    rows = [[point(i / 42, tau * j / 44) for j in range(44)] for i in range(43)]
    k.surface(rows[::s], mat, True)
    # Piercings are attached to the curved rim, including the back loop.
    for j in range(3 if uid in (40, 42, 43, 45, 46, 47, 58) else 1):
        t = 0.35 + 0.13 * j
        x, y, z = point(t, 1.18)[:3]
        r = 5.1 if j == 0 else 3
        loop = [
            (
                x + s * r * cos(tau * i / 32),
                y + r * (0.61 + 1.23 * sin(tau * i / 32)),
                z - 4 + 5.4 * cos(tau * i / 32),
            )
            for i in range(33)
        ]
        k.cord("Gold" if unit.female else "Brass", loop, 1.01, 7)
        if not j and (unit.female or uid == 57):
            y += r * 1.83
            k.orb("Gold", x, y, z - 4, 1.7, 2.56, 1.7, n=8)
            stone = unit.jewel if uid in (41, 58, 57) else "Gold"
            k.loft(
                stone,
                [
                    (y + h, r, r, x, z - 4)
                    for h, r in [(1, 0.65), (7, 3.35), (14, 0.16)]
                ],
                n=7,
            )
            k.ring("Brass", x, y + 7, z - 4, 3.4, 3.4, 0.68)


def elder(unit):
    """Grib's thinning temples, whiskers and tapering beard."""
    rng = Random(471)
    for s in (-1, 1):
        for i in range(84):
            a = 1.09 + 2.06 * i / 83
            phase = rng.uniform(-pi, pi)
            path = []
            for j in range(15):
                t = j / 14
                q = sin(9 * t + phase)
                r = 31 + 16 * sin(t * pi) + q * 3
                path.append(
                    (
                        s * r * sin(a),
                        64 + 53 * t + 24 * t * t + 9 * q,
                        -7 + r * cos(a) - 22 * t**2,
                    )
                )
            k.strand(path, rng.uniform(0.68, 2.7), 5, 2)
        for i in range(36):
            u = i / 35
            q = rng.uniform(-2, 2)
            k.strand(
                [
                    (s * 3, 98 + q, 42),
                    (s * 12, 94 + q, 43),
                    (s * 26, 93 + q, 37),
                    (s * 36, 101 + q, 28),
                    (s * 38, 109 + 4 * u, 19),
                ],
                rng.uniform(0.57, 2.4),
                5,
            )
            k.strand(
                [
                    (s * 4, 124 + q, 42),
                    (s * 12, 125 + q, 46),
                    (s * 20, 132 + q, 47),
                    (s * (19 + 8 * u), 143, 48 + q),
                    (s * (20 + 4 * q), 159 + u * 18, 53),
                ],
                rng.uniform(0.7, 2.65),
                6,
            )
        for j in range(68):
            u = j / 67
            q = rng.uniform(-4, 4)
            x = s * 19 * u
            k.strand(
                [
                    (x, 139 + q, 39 - u * 4),
                    (x * 1.1, 151 + q, 47 + q),
                    (x * 1.16, 163, 58 + q),
                    (x + q, 173 + q, 75),
                    (x * 0.71, 191, 87 + q),
                    (x * 0.46, 212 + q * 2, 90),
                ],
                rng.uniform(1, 4.14),
                6,
            )
    k.plait(0, 164, 72, 129, 8, 2)
    for h in (211, 222, 269):
        k.ring("Brass", 1, h, 85, 11, 12, 1.8)


def forelock(unit):
    """Fold the edges of the hairline over the temple above the ears."""
    rng = Random(1107 + unit.id)
    lifted = unit.id in (40, 45, 58)
    wind = unit.id in (47, 48)
    for s in (-1, 1):
        for i in range(47):
            t = i / 46
            q = rng.uniform(-2, 2)
            u = sin(t * pi)
            if lifted:
                x = s * 38 * t
                path = [
                    (x * 0.88, 76 + 18 * t**3 + q * 1.6, 34 - 13 * t**2),
                    (x, 68 + 21 * t * t + q, 37 - 15 * t * t),
                    (x * 1.13, 57 + 23 * t + q, 29 - 8 * t * t),
                    (x * 1.11, 47 + 14 * t + q, 11 + q),
                    (x * 0.85, 39 + 8 * t + q, -15),
                    (x * 0.5, 42 + 7 * t, -27),
                ]
            else:
                lift = 7 if wind else 0
                path = [
                    (-s * 2, 77 - 27 * t, 35 - 27 * t),
                    (s * 9, 64 - 17 * t + q, 39 - 28 * t),
                    (s * 23, 66 - 13 * t + q - lift * 0.46, 35 - 36 * t),
                    (s * (34 + q), 73 - 14 * t - lift * u, 28 - 39 * t),
                    (s * (43 + q + lift), 87 - 16 * t, 13 - 43 * t),
                    (s * (44 - 5 * t), 107, -7 - 35 * t),
                    (s * (40 - 12 * t), 139, -21 - 30 * t),
                ]
            k.strand(path, rng.uniform(1.37, 4.47), 6, 2)
        if not lifted:
            # Follow the forward rim of the scalp above the swept part.
            for j in range(27):
                t = j / 26
                q = rng.uniform(-1.6, 1.6)
                k.strand(
                    [
                        (-s * 1.5, 77 - 11 * t, 34 - 13 * t),
                        (s * 5, 72 - 14 * t + q, 38 - 9 * t),
                        (s * 14, 71 - 15 * t + q, 38 - 11 * t),
                        (s * 26, 74 - 13 * t + q, 32 - 8 * t),
                        (s * 34, 84 - 9 * t + q, 23 - 9 * t),
                        (s * 35, 100, 17),
                    ],
                    rng.uniform(0.82, 2.38),
                    6,
                    3,
                )
        if wind:
            for i in range(39):
                phase = rng.uniform(-pi, pi)
                angle = 1.18 + 1.98 * i / 38
                path = []
                for j in range(21):
                    t = j / 20
                    a = angle + t * 0.37 * sin(9 * t + phase)
                    r = 29 + 32 * sin(t * pi) + 9 * sin(17 * t + phase)
                    x = s * r * sin(a) - (27 if unit.id == 47 else -12) * t
                    path.append(
                        (
                            x,
                            63 + 163 * t - 39 * sin(pi * t),
                            -10 + r * cos(a) - 58 * t**2,
                        )
                    )
                k.strand(path, rng.uniform(0.83, 4.21), 6, 2)
        # Loose cheek strands soften the rigid part in front of the ear.
        if unit.female:
            for i in range(12):
                q = rng.uniform(-2.2, 2.2)
                k.strand(
                    [
                        (s * 27, 70, 26),
                        (s * (33 + q), 84, 30),
                        (s * (36 + q), 100, 21),
                        (s * 34, 114 + q, 25),
                        (s * 39, 128, 22 + q),
                        (s * 36, 142 + q * 3, 28),
                    ],
                    rng.uniform(0.5, 1.38),
                    5,
                )
        if unit.id in (40, 45, 48, 57, 58):
            unit.temple_braid(s)


def skull(unit):
    """Bone cap with recessed orbital plates and curved outer horns."""
    bone = k.painted_material("BoneSkrit", k.VISAGE, k.surfaces.bone())
    tile = (887, 443, 884, 441)
    k.loft(
        bone,
        [
            (36, 3, 6, 0, 9),
            (42, 17, 26, 0, 11),
            (50, 31, 34, 0, 12),
            (62, 36, 32, 0, 16),
            (73, 27, 17, 0, 30),
            (79, 15, 12, 0, 37),
            (96, 1, 1, 0, 49),
        ],
        tile,
        n=32,
        flute=0.051,
    )
    for s in (-1, 1):
        k.orb("Shadow", s * 18, 64, 43, 9.3, 8.5, 4.3, n=16)
        k.orb("Onyx", s * 18, 65, 46, 6.3, 6, 2.6, n=12)
        for path, radii in [
            (
                [(6, 67, 48), (11, 58, 50), (20, 54, 47), (29, 56, 41), (33, 68, 35)],
                [1, 3.8, 5, 4, 1],
            ),
            (
                [(11, 69, 46), (18, 73, 45), (26, 70, 43), (34, 63, 38)],
                [1, 2.7, 3.4, 1],
            ),
            (
                [(26, 51, 27), (44, 48, 24), (59, 55, 14), (70, 68, 7), (79, 82, -1)],
                [12, 10, 7, 3, 0.1],
            ),
            ([(27, 59, 23), (42, 63, 29), (53, 76, 23), (58, 89, 17)], [8, 7, 4, 0.1]),
            (
                [(28, 56, 44), (33, 68, 43), (34, 81, 39), (36, 98, 35)],
                [3.3, 3.8, 3, 0.08],
            ),
            ([(20, 55, 32), (23, 43, 32), (27, 32, 34)], [6, 4, 0.2]),
            ([(4, 45, 31), (6, 37, 29), (8, 32, 30)], [4, 2, 0.1]),
        ]:
            k.cord(bone, [(s * x, y, z) for x, y, z in path], radii, 10, tile)
        k.cord(
            "Shadow",
            [(s * 4, 77, 49), (s * 4, 81, 50), (s * 2, 89, 50)],
            [0.9, 1.65, 0.27],
        )
        for i in range(5):
            q = 9 * i
            k.cord(
                bone,
                [
                    (s * (33 + q * 0.53), 54 + q, 2),
                    (s * (54 + q * 0.4), 64 + q, -8),
                    (s * (67 + q * 0.27), 86 + q * 1.4, -12),
                ],
                [4, 6, 0.24],
                8,
                tile,
            )
        for j in range(9):
            a = j * 0.34
            x = s * 48 * cos(a * 0.48)
            z = -12 - 43 * sin(a * 0.6)
            y = 92 + 29 * sin(a)
            k.cord("Leather", [(x, y - 28, z), (x, y, z)], 1.8)
            k.orb("Brass", x, y, z, 4, 5, 4)
            k.cord(
                bone,
                [(x, y + 3, z), (x + s * 4, y + 12, z - 2), (x + s * 6, y + 25, z - 7)],
                [2.5, 3.7, 0.1],
                7,
                tile,
            )
    k.cord(
        "Shadow",
        [(0, 42, 37), (1, 52, 47), (-1, 62, 49), (0, 72, 49)],
        [0.23, 0.86, 0.54, 0.11],
        5,
    )


def diadem(unit):
    """Veska's solar medallion and Vorga's amethyst fillet."""
    sun = unit.id == 47

    def point(a, y, d):
        return (
            (unit.wide + 5 + d) * sin(a),
            y + 5 * sin(a) ** 2,
            (49 + d) * cos(a) - 5,
        )

    for h in (-4, 4):
        k.cord("Gold", [point(tau * j / 96, 74 + h, 2) for j in range(97)], 1.24, 6)
    k.surface(
        [
            [point(tau * j / 96, 74 + h, d) for j in range(96)]
            for h, d in [(-4, 1), (0, 3), (4, 1)]
        ],
        "Brass",
        True,
    )
    for s in (-1, 1):
        for j in range(11):
            a = s * (0.32 + 0.17 * j)
            k.cord(
                "Gold",
                [
                    point(a + s * u, 74 + y, 3)
                    for u, y in [(-0.09, 0), (0, -4), (0.09, 0), (0, 4), (-0.09, 0)]
                ],
                0.87,
            )
            if sun:
                k.orb("Gold", *point(a, 81 + sin(a * 6) * 3, 2), 1.68, 2.4, 1.68)
        if not sun:
            k.cord(
                "Gold",
                [
                    point(s * a, y, d)
                    for a, y, d in [
                        (0.2, 75, 3),
                        (0.48, 71, 4),
                        (0.72, 65, 4),
                        (0.84, 59, 4),
                    ]
                ],
                [2, 3.2, 2.1, 0.09],
            )
    if sun:
        for i in range(18):
            a = tau * i / 18
            k.cord(
                "Gold",
                [
                    (d * sin(a), 74 + d * cos(a), 49)
                    for d in (6, 11, 16 if i % 2 else 13)
                ],
                [1.3, 2.3, 0.12],
                6,
            )
        for r, z, m in [
            (11, 48, "Brass"),
            (9, 50, "Gold"),
            (7, 51, "Brass"),
            (5, 53, "Gold"),
        ]:
            k.orb(m, 0, 74, z, r, r, 2.4, n=20)
    else:
        import karth

        karth.lozenge(0, 74, 47, 10, unit.jewel)


def mantle(unit, fold):
    """Raised solar motif in the folds of the cloth, with a chain on officers."""

    def point(u, t):
        x, y, z = fold(u, t)[:3]
        return x, y, z - 4

    alloy = "Brass" if unit.rank < 3 else "Gold"
    if unit.rank >= 3:
        for s in (-1, 1):
            guide = [
                point(s * 0.79 * (1 - j / 24), 0.036 + 0.141 * sin(j * pi / 48))
                for j in range(25)
            ]
            k.linked_edge(guide, 6, 3.8)
        x, y, z = point(0, 0.177)
        k.orb(alloy, x, y, z, 12, 16, 6, n=12)
        k.orb(unit.jewel, x, y, z - 5, 7, 10, 4, n=9)
    for r in (0.39, 0.45):
        k.cord(
            alloy,
            [
                point(r * sin(i * tau / 96), 0.36 + 0.178 * r * cos(i * tau / 96))
                for i in range(97)
            ],
            1.26,
        )
    for i in range(12):
        a = tau * i / 12
        h = 0.76 if i % 3 == 0 else 0.58
        path = []
        for j in range(16):
            t = j / 15
            b = a + 0.12 * sin(pi * t)
            r = 0.45 + (h - 0.45) * t
            path.append(point(r * sin(b), 0.36 + 0.178 * r * cos(b)))
        k.cord(alloy, path, [2.1 * (1 - (j / 15) ** 2) + 0.07 for j in range(16)], 5)
    for s in (-1, 1):
        for t in (0.65, 0.72, 0.79):
            guide = [
                point(s * (0.19 + 0.43 * i / 24), t + 0.05 * cos(pi * i / 24))
                for i in range(25)
            ]
            k.cord(alloy, guide, [0.14 + 1.33 * sin(pi * i / 24) for i in range(25)], 5)


def reed_scarf():
    """Overlapping oiled linen wraps. Pin the knot high and pull the loose
    end across the quiver shoulder, leaving room for the string at full draw."""
    k.part = "Spine"
    flax = k.surfaces.flax()
    flax[:, :, :3] *= (0.32, 0.48, 0.64)
    cloth = k.painted_material("HomespunMire", k.CLOTH, flax)
    # Centre height, radii, vertical thickness, dip at the sternum, diagonal bias.
    for i, (y, w, d, h, drop, tilt) in enumerate((
        (177, 69, 58, 13, 45, 14),
        (169, 61, 55, 13, 34, -9),
        (158, 53, 49, 12, 21, 8),
        (149, 45, 43, 9, 12, -3),
    )):
        rows = []
        for j in range(11):
            b = tau * j / 10
            row = []
            for n in range(65):
                a = tau * (n / 64 - .5)
                ripple = 1.6 * sin(4*a + i) + .93 * cos(9*a - i)
                fold = 7 * cos(b) + ripple
                front = max(0, cos(a))
                row.append(((w + fold) * sin(a),
                            y + h*sin(b) + tilt*sin(a) + drop*front**3 + ripple,
                            (d + fold) * cos(a) + 6*front,
                            1774*n/64, 887*(j/10*.57 + .11*i)))
            rows.append(row)
        k.surface(rows, cloth)


def collar(unit):
    """Tribal pendants and the two shamans' boar-tusk necklaces."""
    k.part = "Spine"
    if unit.id in (46, 57):
        bone = k.painted_material("Enamel" + unit.name, k.VISAGE, k.surfaces.bone(True))
        tile = (887, 443, 884, 441)

        def pos(a):
            return 82 * sin(a), 178 + 88 * cos(a) ** 2, 5 + 90 * cos(a)

        k.cord("Leather", [pos(i * pi / 60) for i in range(-30, 31)], 4, 9)
        for s in (-1, 1):
            for i in range(1, 11):
                x, y, z = pos(s * i * 0.13)
                k.orb("Brass" if i % 2 else "Shadow", x, y, z, 7, 7, 7, n=10)
                if i % 2 == 0:
                    k.cord(
                        bone,
                        [
                            (x, y, z),
                            (x + s * 3, y + 8, z + 5),
                            (x + s * 4, y + 22, z + 7),
                            (x - s * 2, y + 39, z + 5),
                        ],
                        [4, 6, 4, 0.17],
                        9,
                        tile,
                    )
        k.orb("Shadow", 0, 276, 95, 21, 29, 6, n=9)
        k.orb("Brass", 0, 275, 99, 19, 26, 6, n=9)
        if unit.id == 57:
            k.orb(unit.jewel, 0, 275, 104, 14, 22, 6, n=7)
        else:
            k.loft(
                bone,
                [
                    (246, 5, 5, 0, 106),
                    (254, 22, 11, 0, 107),
                    (270, 20, 13, 0, 107),
                    (289, 8, 7, 0, 109),
                    (305, 2, 2, 0, 111),
                ],
                tile,
                18,
            )
            for s in (-1, 1):
                k.orb("Shadow", s * 10, 267, 118, 5, 7, 2, n=10)
                k.cord("Shadow", [(s * 2, 281, 118), (s * 2, 294, 116)], [2.5, 0.1])
    elif unit.id in (41, 43, 47):
        x = 0 if unit.id == 41 else -52 if unit.id == 43 else 4
        y = 215
        for r, z, m in [(17, 83, "Brass"), (14, 86, "Gold"), (12, 89, "Shadow")]:
            k.orb(m, x, y, z, r, r, 4, n=16)
        for j in range(14):
            a = tau * j / 14
            k.orb("Gold", x + 13 * sin(a), y + 13 * cos(a), 90, 1.3, 1.3, 1.3, n=7)
        k.orb(unit.jewel if unit.id == 41 else "Gold", x, y, 93, 9, 10, 4, n=9)


def shoulder(unit):
    """Raised steel lames over the biceps. Leave the neck and ears clear."""
    edge = unit.trim
    k.steel = k.pauldron
    for s in (-1, 1):
        k.part = "ArmR" if s < 0 else "ArmL"
        shoulder = s * (k.width + 6)
        if unit.id in (48, 59):
            for j in range(3):
                k.pauldron_spur(
                    (shoulder + s * 17 * j, 183 + 8 * j, 8),
                    (s * (15 + 14 * j), -42 + 7 * j, 4),
                )
        for tier in range(3 if unit.id in (40, 45, 58) else 2):
            rows = []
            for j in range(13):
                t = j / 12
                row = []
                for i in range(33):
                    u = i / 32
                    a = (u - 0.5) * pi * 1.16
                    r = (13 + 44 * (t**0.67)) * (0.87 if unit.female else 1)
                    x = shoulder + s * (r * cos(a) + tier * 10)
                    y = (
                        167
                        + tier * 25
                        + 37 * t * t
                        + 13 * sin(a) ** 2
                        + 5 * t**4 * cos(a * 7)
                    )
                    z = r * 1.07 * sin(a)
                    row.append((x, y, z, 1774 * u, 887 * t))
                rows.append(row)
            k.surface(rows, k.pauldron)
            for j in (9, 12):
                k.cord(edge, [p[:3] for p in rows[j]], 1.61, 6)
            for i in range(0, 33, 4):
                k.cord(edge, [row[i][:3] for row in rows], 1.13, 5)
                k.orb(edge, *rows[10][i][:3], 2.42, 2.4, 2.42, n=7)


def gathered(unit, cloth):
    # Draw the cloak up from the shoulder blades into a diagonal fold.
    # This leaves the forward arm and the upper lames visible during attacks.
    s = -1 if unit.id in (40, 45, 59) else 1
    rows = []
    for j in range(19):
        t = j / 18
        path = []
        for i in range(51):
            u = i / 50
            a = pi * (1 - u)
            ripple = sin(15 * t + 3 * u) + 0.56 * sin(29 * t - 7 * u)
            x = s * (38 + (k.width - 38) * sin(a) ** 2 + (t - 0.5) * (28 - 17 * u**4))
            y = 178 - 19 * sin(a) + 40 * t + (43 - 33 * t) * u**4 + 2.8 * ripple
            z = 84 * cos(a) + 6 * ripple * sin(t * pi) * sin(a) + 3 * u
            path.append((x, y, z, 1774 * (0.15 + 0.71 * u), 887 * (0.12 + 0.55 * t)))
        rows.append(path)
    k.surface(rows[::s], cloth)
    for index in (0, -1):
        k.cord(unit.trim, [r[index][:3] for r in rows], 1.2, 5)
    for row in (rows[0], rows[-1]):
        k.cord(unit.trim, [p[:3] for p in row], 1.28, 5)
    x = s * 38
    y = 225
    k.orb("Brass", x, y, 87, 15, 16, 6, n=16)
    for i in range(12):
        a = tau * i / 12
        k.orb(unit.trim, x + 12 * sin(a), y + 12 * cos(a), 92, 1.63, 1.63, 1.8, n=7)
    k.orb("Shadow", x, y, 92, 9.3, 10, 3, n=12)
    k.orb(unit.jewel, x, y, 95, 6.6, 7.7, 3, n=8)
