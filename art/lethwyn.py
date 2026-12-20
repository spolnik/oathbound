"""Lethwyn hair guides, botanical metalwork and insignia for the realm rigs."""

from math import cos, sin, tau, pi
from random import Random

import knights as k

# Hair pigment, nape length, volume of the wave and part offset.
HAIR = {
    19: ("81371d", 158, 4.7, 6),
    20: ("392319", 145, 5.1, 7),
    21: ("c5abaf", 143, 5.6, 4),
    22: ("211817", 268, 2, 0),
    23: ("b28352", 167, 2.7, -1),
    24: ("211713", 232, 2.3, 1),
    25: ("531f23", 299, 8.5, 2),
    26: ("c4bfb1", 268, 2, 0),
    27: ("dad4cb", 263, 5.7, 0),
    28: ("ab7138", 272, 3.8, 1),
    49: ("171419", 264, 5.4, 0),
    50: ("d2c8bc", 229, 2, 0),
    51: ("cab183", 268, 3.4, 0),
}

STONES = {
    19: "899138",
    21: "9340cf",
    23: "194bb4",
    25: "9d1834",
    27: "63a7c7",
    28: "f4ac43",
    49: "209b9e",
    50: "9a2c31",
    51: "13875d",
}


def hair(unit, base):
    uid = unit.id
    _, length, wave, part = HAIR[uid]
    rng = Random(1703 + uid)
    short = length < 170
    locs = uid == 24
    swept = uid in (22, 26, 50, 51)
    w = unit.wide

    # A recessed scalp behind the strands, tapering away above the ears.
    def scalp(a, t):
        q = t * (1.38 - 0.59 * cos(a))
        return (
            w * 0.96 * sin(a) * sin(q),
            103 - 54 * cos(q),
            -6 + 46 * cos(a) * sin(q),
        )

    k.surface(
        [[scalp(tau * j / 48, i / 16) for j in range(48)] for i in range(17)],
        base,
        True,
    )
    for s in (-1, 1):
        # Start each lock at the part, then follow the contour over the
        # ear and all the way down. There is no separate nape layer.
        count = 24 if locs else 73
        for i in range(count):
            u = i / (count - 1)
            a = 1.04 + u * 2.15
            bend = rng.uniform(-0.95, 0.95)
            phase = 4.8 * a + bend
            d = rng.uniform(-2.2, 2.2)
            stop = length + rng.uniform(-11, 14 if short else 27)
            path = []
            for j, (y, x, z, back) in enumerate(
                [
                    (55, 3, 7, 11),
                    (49, 13, 18, 3),
                    (56, 25, 32, 1),
                    (70, 35, 43, -4),
                    (90, 39, 48, -7),
                    (111, 40, 49, -8),
                    (129, 42, 52, -9),
                ]
            ):
                drift = (wave * 0.55 * sin(phase + j * 1.35) + d) * min(1, j / 3)
                # The front of the ear has to stay clear when the hair is down.
                retreat = (1 - u) ** 5 * max(0, min(1, (j - 2) / 2))
                b = a + retreat * 0.59 + sin(phase + j * 0.85) * 0.065
                path.append(
                    (
                        s * (x + drift) * sin(b) + part * max(0, 1 - j / 4),
                        y + drift * 0.54,
                        back + (z + drift) * cos(b),
                    )
                )
            for j in range(1, 4 if short else 7):
                t = j / (3 if short else 6)
                y = 129 + (stop - 129) * t
                b = a + 0.55 * (1 - u) ** 5 * (1 - t) + 0.115 * sin(phase + j * 0.9)
                roll = wave * sin(phase + j * 1.49 + 1.6) + d
                x = 42 + roll + (3 if short else 21) * t
                z = -9 + (52 + roll) * cos(b) - min(40, max(0, y - 143) * 0.69)
                if uid == 25:
                    x += 5 * sin(phase + j * 1.72)
                    z += 6 * sin(phase + j * 1.98)
                if short and uid == 21:
                    x -= 9 * t * t
                    z += 6 * t * t
                path.append((s * x * sin(b), y, z))
            if locs:
                k.cord(base, path, [3.3] * (len(path) - 1) + [1.2], 6)
            k.strand(path, rng.uniform(2.4, 4.7), 6, 2)
        if not swept:
            for j in range(12):
                z = 27 - j * 3
                y = 60 - 12 * sin(pi * j / 15)
                k.strand(
                    [
                        (part - s * 6, y + 5, z - 5),
                        (part + s * 1, y, z),
                        (part + s * 9, y - 2, z + 2),
                        (s * 24, y + 4, z + 1),
                        (s * 34, 77, z - 5),
                    ],
                    2.3,
                    6,
                    2,
                )
        for i in range(42):
            t = i / 41
            q = rng.uniform(-2.1, 2.1)
            if swept:
                x = s * 34 * t
                path = [
                    (x * 0.79, 70 + 11 * t, 26 - 9 * t * t),
                    (x * 0.95, 63 + 13 * t + q, 30 - 14 * t * t),
                    (x, 53 + 14 * t + q, 29 - 16 * t * t),
                    (x * 1.1, 47 + 17 * t, 11 + q),
                    (x * 1.08, 49 + 14 * t + q, -8),
                    (x * 0.95, 59 + 12 * t, -32 + 12 * t),
                    (x * 0.98, 85, -50 + 18 * t),
                ]
            else:
                z = 33 - 58 * t
                lift = sin(t * pi)
                path = [
                    (part - s * 6, 65 - 16 * lift, z - 8),
                    (part + s * 5, 61 - 16 * lift + q, z - 1),
                    (s * (22 + q) + part * 0.5, 64 - 12 * lift + q, z - 2),
                    (s * 33, 76 - 11 * lift, z - 9),
                    (s * (37 + q), 87 - 5 * lift, z - 18),
                    (s * (38 + q), 107, z - 29),
                    (s * 34, 127, z - 39),
                ]
            k.strand(path, rng.uniform(1.7, 3.5), 6, 2)
        if uid == 20 and s < 0:
            # Oryn's short asymmetrical wave lifts over his right temple.
            for j in range(32):
                t = j / 31
                z = 34 - 19 * t
                curl = sin(13 * t)
                k.strand(
                    [
                        (9, 63, z - 7),
                        (0, 54 - 6 * t, z + 1),
                        (-17, 50 - 8 * t + curl, z + 4),
                        (-33, 57 - 6 * t, z + curl),
                        (-38 - 6 * t, 72 + curl, z - 5),
                        (-34, 88 - 7 * t, z - 10),
                        (-40 - 5 * t, 96 - 12 * t + curl, z - 18),
                    ],
                    2.8,
                    6,
                    2,
                )
        # Brush temple hair over the upper corners of the scalp.
        for i in range(17):
            t = i / 16
            q = rng.uniform(-2.2, 2.2)
            guide = [
                (s * 15, 62, 20),
                (s * 23, 55 + 7 * t, 23 + q),
                (s * (30 + q), 60 + 12 * t, 11 + 12 * t),
                (s * (35 + q), 72 + 12 * t, 3 + 14 * t),
                (s * 39, 84 + 9 * t, -14 + 15 * t),
                (s * 36, 106, -25 + 12 * t),
                (s * 33, 126, -33),
            ]
            k.strand(guide, rng.uniform(1.6, 3), 6, 2)
        # Cheek framing, from a short loose curl through to chest length.
        lock = uid in (25, 26, 27, 28, 49, 51)
        for i in range(13 if lock else 8):
            t = i / 13
            q = rng.uniform(-3.2, 3.2)
            path = [
                (part + s * 8, 62, 27),
                (s * (20 + q) + part * 0.65, 60 + q, 31),
                (s * (30 + q), 75, 25 + q),
                (s * (34 + q), 89, 21 + q),
                (s * (35 + q), 110, 20 + q),
            ]
            if uid in (20, 21) and s < 0:
                path[2] = (s * (24 + q), 74, 34 + q)
                path[3] = (s * (26 + q), 92, 33 + q)
            if lock:
                f = wave * cos(t * 4.4)
                drape = 12 if uid == 27 else 0
                path.extend(
                    [
                        (s * (37 + q + f * 0.65), 130, 21 + q),
                        (s * (36 + q - f * 0.65), 150, 21 + q),
                        (s * (42 + q + f), 168, 34 + q - drape * 0.65),
                        (s * (51 + q - f), 190, 62 + q - drape),
                        (s * (52 + q + f), 216, 76 + q - drape * 0.6),
                        (s * (49 + q), rng.uniform(231, 280), 70 + q),
                    ]
                )
            else:
                path.extend(
                    [
                        (s * (32 + q + wave), 124, 19 + q),
                        (s * (33 + q), rng.uniform(133, 155), 26 + q),
                    ]
                )
            k.strand(path, rng.uniform(0.85, 2.9), 6, 2)
        if uid in (19, 23, 26, 51):
            if uid in (26, 51) or s == -1:
                k.plait(
                    s * (w - 1),
                    94,
                    9,
                    180 if uid != 23 else 199,
                    4.6 if uid in (26, 51) else 9.5,
                    s * 16,
                )
        if locs:
            for j in range(4):
                x = s * (32 + j * 4)
                y = 187 + 17 * j
                pts = [
                    (s * 19, 61, 24),
                    (s * 31, 74, 20),
                    (s * 37, 93, 15),
                    (s * 35, 116, 20),
                    (x, 143, 23 + j),
                    (x, 162, 35 + j),
                    (x, 182, 56 + j),
                    (x, y + 34, 71),
                    (x + s * 6, y + 52, 68),
                ]
                k.cord(base, pts, [3.2] * 8 + [1.6], 7)
                k.strand(pts, 2.7, 6, 2)
                if j % 2 == 0:
                    for h in (y, y + 5):
                        z = 56 + j + (15 - j) * (h - 182) / (y + 34 - 182)
                        k.ring("Brass", x, h, z, 4.5, 4.5, 1.3)
    if uid == 22:
        unit.coiled_knot(base)
    if uid == 26:
        short_beard(unit, rng)


def short_beard(unit, rng):
    # Ithil's beard stops at the chin so the emerald below it is visible.
    for s in (-1, 1):
        for j in range(58):
            t = j / 57
            q = rng.uniform(-2, 2)
            x = s * 34 * t
            z = 38 - 25 * t * t
            k.strand(
                [
                    (x, 136 - 22 * t, z - 2),
                    (x * 1.02, 142 - 19 * t, z + 2),
                    (x, 150 - 17 * t, z + 5),
                    (x * 0.84, 157 - 10 * t, z + 3),
                    (x * 0.74, 161 - 8 * t + q, z - 4),
                ],
                rng.uniform(1.4, 3.6),
                6,
                2,
            )
        for j in range(23):
            q = rng.uniform(-2.1, 2.1)
            k.strand(
                [
                    (s * 1, 125 + q, 40),
                    (s * 9, 126 + q, 43),
                    (s * 16, 129 + q, 40),
                    (s * 24, 137 + q, 34),
                    (s * 25, 145 + q, 28),
                ],
                rng.uniform(1.15, 2.6),
                6,
                2,
            )


def leaf(mat, start, end, r, axis=(0, 0, 1), vein=None):
    """Fold two beveled blades around a raised midrib following the plate."""
    a, b = k.Vector(start), k.Vector(end)
    n = k.Vector(axis).normalized()
    side = (b - a).cross(n).normalized()
    rows = []
    for t in (0, 0.18, 0.42, 0.7, 1):
        p = a.lerp(b, t)
        w = r * (0.025 + sin(t * pi) ** 0.88) * (1.2 - 0.45 * t)
        rows.append(
            [
                tuple(p + side * w * u + n * w * (0.54 - 0.48 * abs(u)))
                for u in (-1, -0.77, 0, 0.77, 1)
            ]
        )
    k.surface(rows, mat)
    if vein:
        k.cord(vein, [row[2] for row in rows], [0.46, 0.92, 0.78, 0.62, 0.06], 5)


def diadem(unit):
    uid = unit.id
    if uid not in (19, 23, 27, 28, 49, 51):
        return
    trim = "Iron" if uid in (27, 49) else "Gold" if uid != 19 else "Brass"

    def band(a, y, d=0):
        return ((42 + d) * sin(a), y, (49 + d) * cos(a) - 5)

    # Leaf pins and a braided wreath in place of a rigid circlet.
    if uid in (19, 23):
        for s in (-1, 1):
            path = [
                (s * 5, 58, 27),
                (s * 19, 61, 30),
                (s * 29, 68, 25),
                (s * 36, 75, 18),
                (s * 40, 81, 4),
                (s * 38, 84, -10),
            ]
            if uid == 23:
                for j in range(3):
                    braid = []
                    for i in range(36):
                        f = i / 35
                        a = 4 * pi * f + tau * j / 3
                        braid.append(
                            (
                                s * (5 + 37 * sin(f * 1.56)),
                                54 + 27 * f + 3 * sin(a),
                                33 - 42 * f**2 + 2.6 * sin(2 * a),
                            )
                        )
                    k.cord(unit.braid_core, braid, 3.2, 7)
                    k.groom(k.fiber_mat, braid, 3.6, 6)
            elif s < 0:
                k.cord(trim, path, 1.15)
                for j, (x, y, z) in enumerate(path[1:-1]):
                    leaf(
                        unit.jewel,
                        (x, y, z),
                        (x - 7, y - 10, z + 5),
                        4,
                        (s * 0.6, 0, 1),
                        trim,
                    )
                    k.orb(trim, x, y, z + 1, 2.1, 2.1, 2.1, n=7)
        return
    royal = uid == 51
    for ring in (-1, 1):
        path = []
        for i in range(121):
            a = i * tau / 120
            y = 76 + ring * (3.6 + 2.3 * cos(8 * a)) + 4 * cos(4 * a)
            path.append(band(a, y, 2 + 1.6 * ring * sin(8 * a)))
        k.cord(trim, path, 1.45 if royal else 1.1)
    for s in (-1, 1):
        # Catch the tips above both temples. The rear sprays close the
        # wreath at the nape, independent of the parting underneath.
        for j in range(8):
            a = s * (0.39 + j * 0.34)
            n = (sin(a), 0, cos(a))
            y = 74 + 3 * cos(a * 4)
            leaf(
                trim,
                band(a, y, 3),
                band(a + s * 0.37, y - 7 - (4 if royal else 0), 6),
                4.3,
                n,
                "Brass",
            )
            if j % 2 == 0:
                k.orb(unit.jewel, *band(a, y, 5), 2, 3, 2, n=8)
        if royal:
            for j in range(3):
                # Forking branches with alternating buds and tapered twigs.
                a = s * (0.26 + 0.54 * j)
                points = [
                    band(a, 76, 3),
                    band(a + 0.13 * s, 62, 6),
                    band(a + 0.06 * s, 49, 9),
                    band(a + 0.23 * s, 39, 14),
                    band(a + 0.34 * s, 30, 17),
                    band(a + 0.24 * s, 14 + j * 6, 21),
                ]
                k.cord(trim, points, [3.9, 3.1, 2.8, 2.2, 1.5, 0.1], 8)
                for m, sign in [(1, 1), (2, -1), (3, 1)]:
                    x, y, z = points[m]
                    tip = (x + sign * s * (12 + m * 2), y - 13, z - 4)
                    k.cord(
                        trim,
                        [points[m], (x + sign * s * 12, y - 5, z), tip],
                        [2.25, 1.3, 0.1],
                    )
                    leaf(trim, points[m], (x + sign * s * 6, y - 16, z + 3), 3.1)
                k.orb(unit.jewel, *points[2], 2.65, 3.8, 2.65, n=8)
        elif uid == 49:
            for i in range(6):
                a = s * (0.14 + i * 0.36)
                k.cord(
                    "Iron",
                    [
                        band(a, 77, 2),
                        band(a + 0.12 * s, 68, 6),
                        band(a + 0.1 * s, 51 + 4 * (i % 3), 8),
                    ],
                    [2.1, 1.4, 0.06],
                )
        elif uid == 27:
            for j in range(6):
                a = s * (0.75 + j * 0.09)
                leaf(
                    "Iron",
                    band(s * 0.78, 76, 5),
                    band(a, 55 + j * 4, 11 + j),
                    3.6,
                    (s * 0.78, 0, 0.66),
                )
    if uid == 27:
        # Open crescent with two upturned horns.
        path = [
            (11 * sin(a), 74 + 10 * cos(a), 49)
            for a in (j * pi / 19 for j in range(-14, 15))
        ]
        k.cord("Iron", path, [0.17 + 3.1 * sin(pi * i / 28) for i in range(29)], 8)
        k.orb(unit.jewel, 0, 88, 48, 1.8, 3.2, 1.8, n=9)
    elif uid == 28:
        for i in range(16):
            a = tau * i / 16
            r = 20 if i % 2 == 0 else 13
            k.cord(
                "Gold",
                [
                    (0, 71, 47),
                    (8 * sin(a), 71 - 8 * cos(a), 49),
                    (r * sin(a), 71 - r * cos(a), 49),
                ],
                [2.2, 1.9, 0.13],
            )
        k.jewel(0, 71, 50, 8, unit.jewel)
    elif royal:
        for s in (-1, 1):
            k.cord(
                trim,
                [(0, 89, 47), (s * 12, 74, 47), (s * 9, 56, 46), (0, 41, 43)],
                [0.28, 2.35, 1.65, 0.17],
            )
            leaf(trim, (s * 8, 68, 46), (s * 23, 54, 46), 4.1)
        leaf(trim, (0, 65, 46), (0, 31, 43), 4.1)
        k.orb(unit.jewel, 0, 67, 48, 5.6, 10.8, 4.7, n=10)
        k.orb("Gold", 0, 84, 48, 2.8, 3, 2.8, n=7)
    else:
        k.jewel(0, 80, 47, 5, unit.jewel)


def pauldrons(unit):
    # Layered scales pinned to the arm joint. Each blade rolls over the
    # actual shoulder radius and projects past the outer rim.
    scale = 0.69 if unit.female else 1
    radius = 54 * scale
    metal = unit.leaf_alloy
    edge = unit.trim
    wild = unit.id in (19, 20, 24, 25, 50)
    for s in (-1, 1):
        k.part = "ArmR" if s < 0 else "ArmL"
        shoulder = s * (k.width + 6)
        for tier in range(2 if wild else 1):
            for i in range(-3, 4):
                a = i * 0.47
                length = radius + 9 + (7 if abs(i) < 2 else 1) + tier * 3
                rows = []
                for j, (r, y, w) in enumerate(
                    [
                        (6, 181, 1),
                        (radius * 0.52, 183, 11),
                        (radius * 0.85, 193, 15),
                        (radius * 1.03, 207, 14),
                        (length - 4, 222, 9),
                        (length, 237, 0.2),
                    ]
                ):
                    tip = 0 if wild else j**2 * 1.28
                    line = []
                    for v in (-1, -0.72, 0, 0.72, 1):
                        height = 1 - abs(v)
                        x = r + 3 * height
                        z = v * w * scale
                        line.append(
                            (
                                shoulder + s * (x * cos(a) - z * sin(a) + tier * 9),
                                y - tip + tier * 23 - 4 * height + abs(i) * 2,
                                x * sin(a) + z * cos(a),
                            )
                        )
                    rows.append(line)
                k.surface(rows, metal)
                for side in (0, 2, 4):
                    k.cord(
                        edge,
                        [r[side] for r in rows],
                        [0.3, 0.96, 1.3, 1.4, 1.05, 0.14],
                        5,
                    )
                if i % 2 == 0 and not tier:
                    k.orb(edge, *rows[2][2], 2.65, 2.65, 2.65, n=7)
        # Jewel clasps anchor each front fan to the leaf-scale collar.
        x = shoulder * 0.79
        z = radius * 0.90 + 7
        k.orb(metal, x, 198, z, 13, 13, 6, n=16)
        k.jewel(x, 198, z + 4, 10, unit.jewel)
        for j in range(3):
            leaf(
                metal,
                (x, 198, z + 1),
                (x + s * (18 + j * 11), 168 + j * 10, z - 17),
                7,
                (s * 0.4, -0.52, 1),
                edge,
            )


def mantle(unit, fold):
    # Place both laurel sprays directly on the folds. Aurelion carries
    # a larger wreath and a green stone at the base of the branches.
    royal = unit.id == 51

    def pos(u, t):
        x, y, z = fold(u, t)[:3]
        return (x, y, z - 4)

    for s in (-1, 1):

        def stem(t):
            return s * (0.68 - 0.54 * t * t), 0.078 + (0.37 if royal else 0.24) * t

        k.cord(unit.trim, [pos(*stem(i / 24)) for i in range(25)], 1.65, 6)
        for j in range(8 if royal else 5):
            t = 0.97 - j * (0.11 if royal else 0.18)
            u, v = stem(t)
            for sign in (-1, 1):
                leaf(
                    unit.leaf_alloy,
                    pos(u, v),
                    pos(u + s * (0.13 * sign + 0.05 * t), v - 0.048),
                    6,
                    (0, 0, -1),
                    unit.trim,
                )
    if royal:
        k.cord(
            "Gold",
            [
                pos(0.14 * j / 12, 0.448 + 0.024 * cos(j * pi / 24))
                for j in range(-12, 13)
            ],
            1.8,
        )
        x, y, z = pos(0, 0.472)
        k.orb("Gold", x, y, z, 9, 15, 7)
        k.orb(unit.jewel, x, y, z - 5, 6.7, 11, 6)


def shield(unit, point):
    # Trace the curved shield itself so gold relief turns with the left grip.
    def pos(a, r):
        x, y, z = point(a, r)[:3]
        return (x, y, z + 3.6)

    if unit.id == 51:
        for s in (-1, 1):
            k.cord("Gold", [pos(s * (0.19 + j * 0.105), 0.81) for j in range(26)], 1.8)
            for j in range(10):
                a = s * (0.25 + j * 0.24)
                leaf(
                    unit.leaf_alloy,
                    pos(a, 0.81),
                    pos(a + 0.23 * s, 0.67),
                    5.4,
                    (0.2, 0, 1),
                    "Gold",
                )
        for a in (-0.77, 0, 0.77):
            k.cord(
                "Gold",
                [pos(a * t / 12, 0.51 * t / 12) for t in range(13)],
                [4.4 - i * 0.29 for i in range(13)],
            )
            for j in range(2, 5):
                leaf(
                    unit.leaf_alloy,
                    pos(a, 0.1 * j),
                    pos(a + 0.24, 0.1 * j + 0.115),
                    4.3,
                    (0.2, 0, 1),
                    "Gold",
                )
        x, y, z = pos(0, 0)
        k.jewel(x, y, z, 10, unit.jewel)


def collar(unit):
    # Fasten the mantle to the gorget, leaving the shoulder scales visible.
    w = k.width
    for s in (-1, 1):
        for j in range(3):
            x = s * (w * 0.72 - j * 9)
            leaf(
                unit.leaf_alloy,
                (s * 4, 223 + j * 9, 70 + j * 3),
                (x, 176 + j * 9, 33 + j * 10),
                12 - j,
                (s * 0.3, -0.4, 1),
                unit.trim,
            )
        k.cord(
            unit.trim,
            [
                (0, 239, 78),
                (s * 20, 226, 68),
                (s * 42, 211, 57),
                (s * (w * 0.74), 198, 41),
            ],
            [1.2, 1.8, 2, 2],
        )
    k.jewel(0, 224, 70, 12, unit.jewel)
