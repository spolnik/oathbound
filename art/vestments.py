"""Sculpted tower and vault regalia. Coordinates match knights.py."""

from math import cos, pi, sin, tau
from random import Random

import numpy as np
from realms import k, solid, surfaces

# Centre, eye line and local sampling density on the two original 1254px atlases.
# Keep the sides inside the painted plates. The opening is cut out of both
# halves of the shell, so the eyes cast no reflection on the painted metal.
GUIDES = {
    60: (316, 281, 2.08, 2.02, 45, 59),
    61: (943, 281, 2.07, 1.88, 42, 59),
    62: (325, 889, 2.09, 2.01, 46, 60),
    63: (943, 895, 2.05, 1.9, 42, 57),
    65: (214, 200, 1.65, 1.55, 43, 58),
    66: (632, 189, 1.72, 1.96, 46, 60),
    67: (1048, 190, 1.66, 1.56, 49, 61),
}


def visor(m):
    """Raised brows, a hollow socket, a recessed lens and a separate bevor."""
    k.joint("Head", "Spine", (0, 164, 0))
    cx, cy, du, dv, w, d = GUIDES[m.id]
    bone = m.id == 66
    basalt = m.id == 67
    edge = m.trim
    # Narrow black lining behind the separate plates. No gold ear discs.
    k.loft(
        k.DARK,
        [
            (40, 4, 4, 0, 0),
            (62, w - 7, 37, 0, -4),
            (90, w - 3, 43, 0, -3),
            (126, w - 7, 41, 0, 0),
            (153, 27, 32, 0, 3),
            (182, 32, 31, 0, 0),
        ],
        n=40,
    )
    k.loft(
        m.alloy,
        [
            (28, 0.2, 0.2, 0, -3),
            (36, 24, 27, 0, 0),
            (50, w * 0.8, 41, 0, 0),
            (74, w * 0.92, 45, 0, 0),
        ],
        n=40,
        flute=0.03,
    )
    for i in range(5):
        k.ring(m.alloy, 0, 140 + i * 8, 0, 29 + i, 32 + i, 4, 6)
    if bone:
        edge = solid("Ossuary", "b79569", 0.32)
    if basalt:
        edge = solid("Obsidian", "362e2f", 0.58)
    glint = solid("Glint" + m.name, "ffe5ac" if m.col == 0 else "ccfaff", 0.04, 3.8)
    light = solid(
        "Sight" + m.name,
        {
            60: "ff6e08",
            61: "19beff",
            62: "7bff17",
            63: "bf55ff",
            65: "0cd4ff",
            66: "0ff64b",
            67: "ff6206",
        }[m.id],
        0.03,
        2.45,
    )
    for s in (-1, 1):
        # Longitude a (0 at the keel), t (0 at brow/lower lip, 1 at pole/jaw).
        def lens(a):
            p = min(1.0, max(0.0, (a - 0.12) / 0.74))
            y = 110 - 18 * p + (1.7 if not bone else -1) * sin(p * pi * 2)
            if bone:
                y = 103 - 6 * p
            if basalt:
                y = 109 - 15 * p
            return y, (9 if bone else 4.7 if basalt else 6.2) * sin(p * pi) ** 0.82

        def plate(a, t, jaw=False, lift=0, s=s):
            x0 = sin(a)
            c = cos(a)
            y0, gap = lens(a)
            bevel = c**16
            if jaw:
                h = 165 - 34 * x0**1.25 - (5 if bone else 0) * sin(2 * a)
                y = k.mix(y0 + gap, h, t)
                breadth = 1 - (0.095 if basalt else 0.185) * t**1.4
                depth = 1 - 0.09 * t**3
                if bone:
                    depth -= 0.17 * sin(2 * a) ** 1.6 * sin(pi * t)
            else:
                h = 38 + 12 * x0
                y = k.mix(y0 - gap, h, t)
                breadth = 1 - 0.31 * t**2.5
                depth = 1 - 0.44 * t**2
            keel = (8 if basalt else 6 if bone else 10) * bevel
            if basalt:
                lift += 1.8 * sin(14 * a + 4 * t) * sin(pi * t)
            x = (w * breadth + lift) * x0
            z = (depth * (d - 9 + keel) + lift) * c
            return (s * x, y, z, cx + s * du * x, cy + dv * (y - 101))

        angles = (
            [0.12 * j / 5 for j in range(5)]
            + [0.12 + 0.74 * j / 30 for j in range(30)]
            + [0.86 + 0.50 * j / 15 for j in range(16)]
        )
        for jaw in (False, True):
            rows = [[plate(a, j / 22, jaw) for a in angles] for j in range(23)]
            k.surface(rows[:: s if jaw else -s], k.VISAGE)
            for i in (0, -1):
                line = [p[:3] for p in rows[i]]
                k.surface(
                    [line, [(x * 0.91, y, z * 0.89) for x, y, z in line]], m.alloy
                )
                k.cord(edge, line, 1.3 if i == 0 else 0.92, 7)
            k.cord(edge, [r[-1][:3] for r in rows], 1.3)
            # Forged flanges that turn towards the central rib and echo the slits.
            if not basalt:
                for j in range(2):
                    path = []
                    for i in range(27):
                        u = i / 26
                        a = 0.10 + (1 - u) * (0.94 - 0.28 * j) + 0.042 * sin(u * 6)
                        t = 0.06 + 0.04 * j + (0.83 - 0.18 * j) * (u**2.05)
                        path.append(plate(a, t, jaw, 1.2)[:3])
                    k.cord(
                        edge,
                        path,
                        [
                            0.16 + 1.23 * max(0, sin(pi * j / 26)) ** 0.65
                            for j in range(27)
                        ],
                        7,
                    )
            if basalt:
                for j in range(3):
                    path = [
                        plate(
                            0.31 + j * 0.38 + 0.042 * sin(i * 3 + j),
                            0.06 + i * 0.088,
                            jaw,
                            0.65,
                        )[:3]
                        for i in range(11)
                    ]
                    k.cord(
                        m.inlay,
                        path,
                        [0.08 + 0.65 * sin(i * pi / 10) for i in range(11)],
                        5,
                    )
        # Recessed emission is physically behind the cut, through the whole turn.
        slit = [0.12 + 0.74 * i / 30 for i in range(31)]
        for inset, scale, mat in [
            (3.9, 1.24, k.DARK),
            (2.8, 0.56 if not bone else 0.34, light),
        ]:
            rows = []
            for j in range(9):
                u = j / 4 - 1
                row = []
                for a in slit:
                    y, gap = lens(a)
                    x, _, z = plate(a, 0, False, -inset)[:3]
                    if mat == light and bone:
                        x = s * (19 + (a - 0.49) * 16)
                        y = 100 - (a - 0.49) * 4
                        z = 53 - abs(x) * 0.25
                    row.append((x, y + scale * gap * u, z + 0.75 * (1 - u * u)))
                rows.append(row)
            k.surface(rows[::s], mat)
        # A thin hot centre set inside the lens, visible at grazing angles.
        k.surface(
            [
                [
                    tuple(v + (0.24 if i == 2 else 0) for i, v in enumerate(p))
                    for p in row[10:20]
                ]
                for row in rows[3:6]
            ],
            glint,
        )
        if bone:
            for j in range(5):
                a = 0.084 + j * 0.121
                path = [
                    plate(a + 0.02 * sin(i * 0.27), 0.25 + i * 0.041, True, 1.65)[:3]
                    for i in range(15)
                ]
                k.cord(
                    k.DARK,
                    path,
                    [0.15 + 1.95 * max(0, sin(pi * i / 14)) ** 0.63 for i in range(15)],
                    7,
                )
                k.cord(
                    edge,
                    [
                        plate(a + 0.052, 0.29 + i * 0.041, True, 2.1)[:3]
                        for i in range(15)
                    ],
                    1,
                    7,
                )
            k.cord(
                k.DARK,
                [(s * 2, 111, 59), (s * 4, 120, 59), (s * 6, 124, 57)],
                [0.3, 3, 1],
            )
        # Segmented casque and nape lames follow the curve around the skull.
        for j in range(5):

            def back(u, t, s=s, j=j):
                a = 1.11 + (pi - 1.11) * u
                y = 40 + j * 19 + 32 * t + 5 * cos(pi * u) + 5 * sin(2 * pi * u)
                bulge = (
                    1
                    - 0.51 * max(0, (67 - y) / 40) ** 2
                    - 0.22 * max(0, (y - 103) / 56) ** 2
                )
                r = bulge * (w + 2.6 * t + 1)
                return (s * r * sin(a), y, (r + 5) * cos(a) - 3)

            rows = [[back(i / 32, n / 8) for i in range(33)] for n in range(9)]
            k.surface(rows[::s], m.alloy)
            k.cord(edge, rows[-1], 1.05)
            for i in (2, 11, 22, 29):
                k.orb(edge, *rows[6][i], 1.6, 1.6, 1.6, n=7)
        # Swept ear guards hug the cheek rather than standing above the rim.
        for j in range(3):
            y = 92 + 13 * j
            line = [
                (s * (33 - j), y + 18, 33),
                (s * (45 - j), y + 8, 15),
                (s * (48 - j), y - 6, -6),
                (s * (38 - j), y - 22, -34),
            ]
            k.cord(m.alloy, line, [1, 7, 6, 0.1], 9)
            k.cord(
                edge,
                [(x + s * r, y + 2, z) for (x, y, z), r in zip(line, [1, 7, 6, 0])],
                [0.25, 1.5, 1.3, 0.15],
            )
        m.crown(s)
    k.cord(
        m.jewel if basalt else edge,
        [
            (0, 43, d - 24),
            (0, 72, d - 3),
            (0, 106, d + 2),
            (0, 129, d + 1),
            (0, 148, d),
            (0, 165, d - 5),
        ],
        [1, 1.6, 1.7, 1.1, 0.9, 0.13],
        8,
    )
    if not basalt:
        for i in range(2):
            r = 10 - i * 3
            k.loft(
                edge if not i else m.inlay,
                [
                    (48 + i * 4, 0.1, 0.1, 0, 43 + i * 3),
                    (73, r, r * 0.75, 0, 54 + i * 3),
                    (94 - i * 4, 0.1, 0.1, 0, 59 + i * 3),
                ],
                n=6,
            )
    crest(m)
    if m.female and m.id != 65:
        locks(m)


def locks(m):
    surfaces.HAIR[m.id] = "b6bed4" if m.id == 61 else "aa89c2"
    hair = k.painted_material("Tresses" + m.name, k.WEAVE, surfaces.fibres(m.id))
    rng = Random(139 + m.id)
    for s in (-1, 1):
        for j in range(82):
            a = pi * (j % 40) / 80
            front = j >= 67
            length = rng.uniform(129, 243) if front else rng.uniform(254, 407)
            phase = 5 * a + 1.4 * rng.random()
            start = 94 + 7 * cos(j)

            def point(
                t, s=s, j=j, a=a, phase=phase, start=start, front=front, length=length
            ):
                if front:
                    return (
                        s * (44 + 25 * t + 10 * sin(15 * t + phase) + 0.7 * (j - 67)),
                        start + length * t,
                        -6
                        + 99 * (1 - cos(pi * min(1, t * 1.97))) * 0.5
                        + 7 * sin(11 * t + phase),
                    )
                return (
                    s
                    * (
                        (43 + 69 * t) * cos(a)
                        + 17 * sin(13 * t + phase) * t
                        + 36 * t * t
                    ),
                    start + length * t,
                    -8
                    - 42 * sin(a)
                    - 58 * (1 - cos(pi * min(1, t * 2.6)))
                    + 10 * sin(15 * t + phase + j),
                )

            guide = [point(i / 32) for i in range(33)]
            w = rng.uniform(4.5, 9)
            radii = [0.1 + w * sin(pi * (i + 4) / 36) ** 0.56 for i in range(33)]
            if j % 3 == 0:
                k.cord(m.alloy, guide, [0.49 * r for r in radii], 6)
            k.groom(hair, guide, radii, 6)


def ermine(m):
    # Three overlapping rows of splayed winter fur over a continuous roll.
    # Split the outer span between arms so the collar follows a cast.
    surfaces.FUR[m.id] = "dadfec"
    pelt = k.painted_material("Pelt" + m.name, k.WEAVE, surfaces.fibres(m.id, True))
    rng = Random(1701)
    for s in (-1, 1):
        for j in range(2):
            k.part = "Spine" if j == 0 else "Arm" + ("R" if s < 0 else "L")

            def path(t, s=s, j=j):
                if not j:
                    a = t * pi * 0.75
                    return (
                        s * 64 * sin(a),
                        152 + 25 * t + 13 * sin(3 * a),
                        -66 * cos(a),
                    )
                return (
                    s * (50 + 114 * t),
                    168 + 46 * t - 21 * sin(t * pi),
                    12 + 28 * t,
                )

            k.cord(m.alloy, [path(i / 24) for i in range(25)], 22, 12)
            for i in range(146):
                t = rng.random()
                x, y, z = path(t)
                a = rng.uniform(-1.6, 1.8)
                side = sin(a)
                length = rng.uniform(26, 61)
                arc = rng.uniform(8, 21)
                pitch = rng.uniform(0.4, 0.96)
                points = []
                for l in range(10):
                    u = l / 9
                    points.append(
                        (
                            x + s * (5 + length * u) * pitch,
                            y - 23 * cos(a) + 32 * u * u - arc * sin(pi * u),
                            z + (17 + 35 * u) * side + 14 * u,
                        )
                    )
                w = rng.uniform(3.2, 7.6)
                k.groom(pelt, points, [w * (1 - l / 10) ** 0.68 for l in range(10)], 5)
        k.part = "Spine"
        k.orb(m.trim, s * 72, 208, 75, 18, 19, 7, n=18)
        k.orb(m.inlay, s * 72, 208, 82, 11, 14, 6, n=12)
        for i in range(8):
            a = i * pi / 4
            k.cord(
                m.trim,
                [
                    (s * 72 + sin(a) * 10, 208 + cos(a) * 12, 86),
                    (s * 72 + sin(a) * 23, 208 + cos(a) * 25, 79),
                ],
                [2.5, 0.1],
            )
        k.linked_edge([(s * 72, 208, 80), (s * 46, 226, 88), (0, 234, 98)], 4.7, 3.3)


def crypt(m):
    k.part = "Head"
    brocade = "Brocade" + m.name
    # Deep hood with a lined opening. The upper edge meets the crown.
    for s in (-1, 1):
        rows = []
        for i in range(31):
            t = i / 30
            row = []
            for j in range(37):
                a = j / 36
                theta = 1.03 + (pi - 1.03) * a
                r = 51 + 45 * t * t + 6 * t * sin(9 * theta + 3 * t)
                r += (5 + 6 * a) * min(1, t * 9) * (1 - t)
                row.append(
                    (
                        s * r * sin(theta),
                        65 + 155 * t + 19 * t * sin(theta * 4),
                        (r + 7) * cos(theta) + t * 11 - 6 * t * sin(16 * a),
                        1774 * a * 0.32,
                        887 * (0.13 + 0.34 * t),
                    )
                )
            rows.append(row)
        k.surface(rows[::s], brocade)
        k.cord(m.trim, [p[:3] for p in rows[0]], 2.6, 8)
        k.cord(m.trim, [p[:3] for p in rows[1]], 1.3, 8)
        for j in (0, 2, 5):
            k.cord(m.trim, [row[j][:3] for row in rows], 1.28)
        for j in range(1, 13):
            x, y, z = rows[j * 2][1][:3]
            k.orb(m.trim, x, y, z + 1, 2.1, 2.7, 2.1, n=7)
        k.part = "Arm" + ("R" if s < 0 else "L")
        for j in range(4):
            path = [
                (s * (84 + j * 12), 189 + 12 * j, 36),
                (s * (108 + j * 14), 166 + 15 * j, 40),
                (s * (134 + j * 20), 113 + 31 * j, 16),
            ]
            k.cord(m.alloy, path, [18, 12, 0.2], 7)
            k.cord(
                m.trim,
                [(x, y, z + r) for (x, y, z), r in zip(path, [17, 12, 0])],
                [2.6, 1.8, 0.1],
            )
        k.part = "Spine"
        k.orb(m.trim, s * 102, 214, 85, 22, 22, 9, n=18)
        k.orb(m.alloy, s * 102, 214, 91, 17, 17, 6, n=18)
        skull(m, s * 102, 214, 99, 10)
        k.linked_edge(
            [(s * 103, 214, 85), (s * 79, 232, 93), (s * 45, 248, 99), (0, 254, 102)],
            6.5,
            4.2,
        )
        for i in range(6):
            y = 220 + 21 * i
            w = 94 - 6 * i
            path = [
                (0, y, 93 - i * 3),
                (s * w * 0.42, y - 10, 88 - i * 3),
                (s * w * 0.78, y - 2, 71 - i * 3),
                (s * w * 0.96, y + 13, 48 - i * 3),
                (s * w, y + 21, 28 - i * 3),
            ]
            k.cord("Ossuary", path, [4, 6, 6, 4, 0.5], 8)
            k.cord(
                m.trim, [(x, y + 3, z + 2) for x, y, z in path], [1, 1.1, 1.3, 1, 0.1]
            )
        k.part = "Head"
    k.part = "Spine"
    for i in range(8):
        k.orb(m.trim, 0, 218 + i * 16, 94 - i * 2.7, 8, 11, 6, n=10)
    skull(m, 0, 364, 91, 23)


def skull(m, x, y, z, r):
    k.orb("Ossuary", x, y, z, r, r, r * 0.75, n=16)
    for s in (-1, 1):
        k.orb(
            k.DARK,
            x + s * r * 0.41,
            y,
            z + r * 0.61,
            0.32 * r,
            0.27 * r,
            0.18 * r,
            n=12,
        )
        k.orb(
            m.jewel,
            x + s * r * 0.44,
            y,
            z + r * 0.78,
            0.09 * r,
            0.09 * r,
            0.09 * r,
            n=8,
        )
        for i in range(3):
            k.cord(
                "Ossuary",
                [
                    (x + s * i * 0.19 * r, y + r * 0.49, z + 0.61 * r),
                    (x + s * i * 0.17 * r, y + 1.23 * r, z + 0.58 * r),
                ],
                [0.15 * r, 0.08 * r],
                7,
            )


def titan(m):
    # Broken basalt lames on an incandescent core, continued around the back.
    rng = Random(556)
    crust = solid("Basalt", "352e33", 0.44)
    oxide = solid("ScaleRust", "683723", 0.47)
    k.part = "Spine"
    # Fortress collar and radial throat vents wrap the pulsing core.
    for i in range(3):
        k.loft(
            crust,
            [
                (137 + 20 * i, 62 + i * 6, 51 + i * 6, 0, -6),
                (148 + 20 * i, 67 + i * 5, 58 + i * 6, 0, -6),
                (180 + 20 * i, 52 + i * 12, 47 + i * 9, 0, -5),
            ],
            n=12,
            peak=33,
        )
        k.ring(oxide, 0, 146 + 20 * i, -6, 67 + i * 5, 58 + i * 6, 3, 33)
    for side in (-1, 1):
        for s in (-1, 1):
            for j in range(5):
                rows = []
                w = 105 - j * 6
                for l in range(8):
                    t = l / 7
                    row = []
                    for i in range(15):
                        a = i * pi / 28
                        cut = cos(11 * a + j) * 2 + 3 * sin(7 * a + j)
                        x = s * ((w + 10 * t) * sin(a) + 4 + 2 * sin(5 * t + j))
                        y = 190 + 30 * j + 41 * t + 21 * cos(3 * a + 0.26 * j) + cut
                        z = side * (
                            (78 + 9 * t - abs(1 - j) * 5) * cos(a)
                            + 4
                            + 5 * sin(pi * t)
                            + cut
                        )
                        row.append(
                            (
                                x,
                                y,
                                z,
                                m.u(m.cx + s * (1 + 21 * sin(a))),
                                m.v(61 + j * 9 + t * 12),
                            )
                        )
                    rows.append(row)
                k.surface(rows[:: s * side], k.METAL)
                k.cord(m.alloy, [p[:3] for p in rows[7]], 4, 7)
                k.cord(m.jewel, [p[:3] for p in rows[0]], 2.1, 7)
                for i in (0, 5, 11):
                    path = [r[i][:3] for r in rows]
                    k.cord(m.inlay, path, [0.14, 1.1, 1.4, 1.2, 1.2, 0.9, 0.8, 0.2])
                for i in (2, 7, 13):
                    k.orb(oxide, *rows[6][i][:3], 3, 3, 3, n=8)
    k.cord(
        m.jewel,
        [(0, 216, 78), (5, 247, 90), (-5, 270, 94), (1, 295, 91), (1, 341, 73)],
        [1, 3, 5, 3, 0.6],
    )
    for s in (-1, 1):
        side = "R" if s < 0 else "L"
        k.part = "Arm" + side
        for j in range(3):
            rows = []
            for l in range(11):
                t = l / 10
                row = []
                for i in range(19):
                    a = i * pi / 18
                    d = sin(a)
                    x = s * (95 + 14 * j + (39 + 49 * t) * d)
                    y = 167 + 31 * j + 34 * t - 36 * d + 6 * cos(6 * a)
                    z = (58 + 31 * t - j * 3) * cos(a)
                    row.append(
                        (
                            x,
                            y,
                            z,
                            m.u(m.cx + s * (24 + 13 * d)),
                            m.v(52 + j * 10 + 12 * t),
                        )
                    )
                rows.append(row)
            k.surface(rows[::s], k.METAL)
            for i in (0, 9, 10):
                k.cord(
                    oxide if i != 9 else crust,
                    [p[:3] for p in rows[i]],
                    3 if i != 9 else 4,
                    8,
                )
            for i in range(1, 18, 3):
                k.orb(m.trim, *rows[8][i][:3], 3, 3, 3, n=8)
            for i in (2, 7, 14):
                k.cord(m.inlay, [row[i][:3] for row in rows], 1.2)
            for i in (4, 9, 14):
                x, y, z = rows[5][i][:3]
                k.cord(
                    crust,
                    [
                        (x, y + 8, z),
                        (x + s * 14, y - 11, z),
                        (x + s * 29, y - 37 + j * 4, z),
                    ],
                    [15, 11, 0.2],
                    7,
                )
        greaves(m, s, oxide)
        k.part = "Thigh" + side
        # Hanging skirts of hard plate rather than the tower robe.
        for j in range(4):
            rows = []
            for l in range(9):
                t = l / 8
                row = []
                for i in range(23):
                    a = 0.32 + i * 0.118
                    x = s * (22 + 12 * j + (79 + 16 * t) * sin(a))
                    y = 364 + j * 44 + 64 * t - 32 * sin(a) + 7 * sin(5 * a + j)
                    z = (77 + 14 * t) * cos(a)
                    row.append(
                        (
                            x,
                            y,
                            z,
                            m.u(m.cx + s * (13 + 18 * sin(a))),
                            m.v(120 + 13 * j + 14 * t),
                        )
                    )
                rows.append(row)
            k.surface(rows[::s], k.METAL)
            for l in (0, 8):
                k.cord(oxide, [p[:3] for p in rows[l]], 2.7, 7)
            for i in (3, 10, 19):
                k.orb(m.trim, *rows[7][i][:3], 3.7, 3.7, 3.7, n=8)
    # A torn waist pennant and a visible armored back, matching the painting.
    k.part = "Hips"
    cloth = "Brocade" + m.name
    rows = []
    for l in range(33):
        t = l / 32
        row = []
        for i in range(33):
            u = i / 16 - 1
            hem = 336 - 60 * abs(u) + rng.uniform(-20, 17) * t**8
            row.append(
                (
                    u * (48 + 24 * t),
                    362 + t * hem,
                    83 + 20 * t + 6 * cos(15 * u + t * 4),
                    887 * (1 + u),
                    887 * t,
                )
            )
        rows.append(row)
    k.surface(rows, cloth)
    # A second pennant protects the open back of the thigh armor.
    k.surface(
        [[(x * 0.9, y - 13, -z, u, v) for x, y, z, u, v in row] for row in rows[::-1]],
        cloth,
    )

    # Bake extra width into the body and pivot positions together. Preserve
    # weapon proportions by translating the whole maul and gauntlet as one.
    def mass(p, bone):
        x, y, z = p
        if bone == "Head":
            return p
        if bone.startswith("Grip"):
            pivot = k.bones[bone][1]
            return x + 0.146 * pivot[0], y, z + 0.09 * pivot[2]
        return x * 1.146, y, z * 1.09

    k.fit_rig(mass)


def hammer(m, x, y, z):
    # Each horn has a raised central fuller, hollow-ground bevels and
    # a bright narrow edge. The steel jaws leave a blunt striking face.
    edge = solid("FurnaceEdge", "cbad85", 0.84)
    steel = solid("FurnaceSteel", "4f4245", 0.77)
    heat = solid("FurnaceSlag", "ff4b08", 0.22, 3.8)

    def jaw(sections, offset):
        # x, centre height, width to either edge, and thickness at the rib
        def rail(d, a, b):
            return [
                (x + dx, cy + a * w, z + offset + d * b * depth)
                for dx, cy, w, depth in sections
            ]

        for d in (-1, 1):
            lines = [(-1, 0), (-0.68, 0.68), (0, 1), (0.68, 0.68), (1, 0)]
            for j in range(4):
                k.surface(
                    [rail(d, *lines[j]), rail(d, *lines[j + 1])],
                    edge if j in (0, 3) else steel,
                )
            k.cord(heat, rail(d, 0, 1.02), [2.4, 2.6, 1.8, 1, 0.12], 7)

    for s in (-1, 1):
        for d in (-1, 1):
            # Two hooked tusks above and below each face, with clipped heels.
            for tip in (-1, 1):
                jaw(
                    [
                        (s * dx, 144 + tip * cy, w, depth)
                        for dx, cy, w, depth in [
                            (58, 38, 21, 14),
                            (86, 47, 21, 15),
                            (108, 57, 14, 11),
                            (124, 76, 8, 6),
                            (133, 103 if tip < 0 else 90, 0.12, 0.12),
                        ]
                    ],
                    d * 32,
                )
            for i in (-1, 0, 1):
                cy = 144 + i * 22
                k.cord(
                    steel,
                    [
                        (x + s * 82, cy, z + d * 14),
                        (x + s * 100, cy, z + d * 14),
                        (x + s * 115, cy, z + d * 14),
                    ],
                    [15, 11, 0.4],
                    4,
                )
            # Heat under the end caps and along the seams of the cheeks.
            k.cord(heat, [(x + s * 77, h, z + d * 43) for h in (100, 143, 186)], 3.6)
            k.cord(
                m.trim,
                [
                    (x + s * 25, 81, z + d * 26),
                    (x + s * 38, 66, z + d * 29),
                    (x + s * 47, 43, z + d * 29),
                ],
                [14, 10, 0.35],
                5,
            )
        jaw(
            [
                (s * a, b, c, d)
                for a, b, c, d in [
                    (69, 143, 26, 13),
                    (92, 143, 21, 14),
                    (109, 143, 16, 11),
                    (127, 142, 8, 6),
                    (142, 141, 0.13, 0.13),
                ]
            ],
            0,
        )
    # Centre cap, splitting wedge and a band of exposed molten alloy.
    k.loft(m.trim, [(62, 22, 22, x, z), (66, 28, 28, x, z), (86, 29, 29, x, z)], n=8)
    k.loft(heat, [(68, 29, 29, x, z), (74, 29, 29, x, z)], n=8)
    k.cord(edge, [(x, 68, z), (x, 53, z), (x, 14, z)], [23, 18, 0.3], 6)
    for h in (216, 226, 590):
        k.orb(heat, x, h, z, 13, 3, 13, n=12)
    # Twin iron hoops and glowing maker's rune on both cheeks.
    for s in (-1, 1):
        for u in (-1, 1):
            for i in range(5):
                k.orb(m.trim, x + s * 58, 97 + i * 23, z + u * 50, 4.6, 4.6, 3, n=8)
            k.cord(
                m.trim,
                [(x + s * 52, 86, z + u * 52), (x + s * 52, 195, z + u * 52)],
                3.3,
                8,
            )
        for path in [
            [(0, 91), (32, 133), (0, 173), (-32, 133), (0, 91)],
            [(-22, 115), (0, 133), (22, 115)],
            [(0, 132), (0, 193)],
            [(-26, 181), (0, 151), (26, 181)],
        ]:
            k.cord(m.core, [(x + dx, h, z + 57 * s) for dx, h in path], 2.2, 7)
        k.cord(
            m.trim,
            [
                (x + s * 80, 88, z),
                (x + s * 92, 108, z),
                (x + s * 92, 173, z),
                (x + s * 80, 201, z),
            ],
            6,
            9,
        )


def weave(m, x, y, shade):
    """Metals couched on shot silk. Keep thread density below one pixel."""
    silk = np.ones((*x.shape, 4), dtype=np.float32)
    u = 2 * abs(x - 0.5)
    v = (y - 0.43) * 2.65
    a = np.arctan2(v, u)
    r = np.hypot(u, v)
    rng = np.random.default_rng(m.id + 970)
    noise = rng.normal(0, 0.026, x.shape)
    edge = np.minimum((1 - u) * 0.5, 1 - y)
    # Vine-and-bud selvage with a darker band behind the threads.
    walk = np.where(1 - y < (1 - u) * 0.5, x * 22, y * 33)
    band = (edge - 0.056) * 22
    line = abs(band - 0.39 * np.sin(walk * pi))
    leaf = np.hypot(band - 0.19 * np.cos(walk * pi), walk % 1 - 0.5)
    border = (
        (abs(edge - 0.018) < 0.002)
        | (abs(edge - 0.087) < 0.003)
        | (line < 0.052)
        | (abs(leaf - 0.18) < 0.046)
    )
    rim = (abs(edge - 0.103) < 0.002) | (abs(edge - 0.008) < 0.002)
    # Small repeating Jacquard flowers and two levels of chasing around
    # a distinct heraldic device. Use no part of the face in the cloak.
    filigree = np.cos(u * 47 + np.sin(34 * y) * 2) * np.cos(92 * y + np.sin(32 * u))
    thread = surfaces.pigment(
        {
            60: "e99648",
            61: "a6c8ed",
            62: "bb9050",
            63: "ebbf7a",
            65: "d8e6ff",
            66: "b98b49",
            67: "c3723d",
        }[m.id]
    )
    if m.id == 60:
        flame = np.abs(
            u - 0.27 + 0.15 * np.sin(7 * v) - 0.05 * np.cos(v * 14)
        ) + 0.35 * np.abs(v - 0.03)
        sigil = (abs(flame - 0.39) < 0.019) | (abs(flame - 0.29) < 0.009)
        sigil |= u + 0.29 * abs(v + 0.14) < 0.115
        sigil |= abs(r - 0.78 - 0.06 * np.cos(13 * a)) < 0.011
    elif m.id in (61, 65):
        n = 6 if m.id == 61 else 8
        branch = np.remainder(a + pi / n, tau / n) - pi / n
        h = r * np.cos(branch)
        b = r * abs(np.sin(branch))
        sigil = (
            (b < 0.012) | (abs(b + h - 0.54) < 0.011) | (abs(b + h - 0.68) < 0.008)
        ) & (r < 0.79)
        sigil |= abs(b * 2.7 + abs(h - 0.64) - 0.18) < 0.024
        sigil |= (abs(r - 0.4 - 0.045 * np.cos(a * n)) < 0.012) | (
            abs(r - 0.838) < 0.009
        )
        sigil |= (abs(r - 0.88) < 0.022) & (abs(np.sin(n * 2 * a)) < 0.42)
    elif m.id == 62:
        trunk = abs(u - 0.1 * np.cos(v * 9))
        limb = (abs(v + 0.15 + u * 0.88 + 0.064 * np.sin(16 * u)) < 0.013) | (
            abs(v + 0.04 + u * 0.52) < 0.02
        )
        root = (
            abs(u - 0.35 * np.sqrt(np.maximum(0, v - 0.22)) - 0.066 * np.sin(v * 18))
            < 0.024
        )
        sigil = ((trunk < 0.017) | (root & (v > 0.24)) | limb) & (r < 0.74)
        sigil |= (abs(r - 0.68) < 0.12) & (abs(np.sin(20 * a)) < 0.56) & (v < 0.3)
        sigil |= abs(r - 0.82) < 0.009
    elif m.id == 63:
        plume = np.sin(18 * (v + u**1.5))
        sigil = (abs(plume) < 0.31) & (u > 0.1) & (r < 0.81) & (v < 0.2 - u * 0.3)
        sigil |= (abs(u + 0.43 * abs(v) - 0.31) < 0.014) | (
            abs(u + 0.3 * abs(v) - 0.142) < 0.018
        )
        sigil |= (abs(r - 0.86) < 0.009) & (v < 0.34)
    elif m.id == 66:
        sigil = (abs(u + 0.75 * abs(v) - 0.58) < 0.022) | (
            abs(u + 0.71 * abs(v) - 0.39) < 0.01
        )
        sigil |= (abs(u - 0.17) < 0.046) & (abs(v) < 0.2) | (abs(v) < 0.013) & (
            u < 0.21
        )
        sigil |= (abs(r - 0.82) < 0.015) | (abs(r - 0.74) < 0.06) & (
            np.sin(24 * a) > 0.58
        )
    else:
        sigil = (abs(u + 0.73 * abs(v) - 0.66) < 0.041) | (
            abs(u + 0.67 * abs(v) - 0.42) < 0.024
        )
        sigil |= (abs(u - 0.68 * abs(v)) < 0.028) & (abs(v) < 1)
    scallop = 0.918 - 0.1 * u + 0.014 * np.cos(34 * u)
    trail = (abs(y - scallop) < 0.005) | (abs(y - scallop + 0.026) < 0.003)
    trail |= (abs(u - 0.22 + 0.09 * np.sin(v * 10)) < 0.013) & (v > 0.81)
    mask = (sigil | trail) & (edge > 0.112)
    L = shade + 0.11 * filigree + 0.09 * np.sin(31 * x + 11 * y) - 0.19 * (edge < 0.09)
    silk[:, :, :3] = surfaces.pigment(m.cloak) * L[..., None]
    stitch = 0.09 * np.sin(996 * y + 681 * x) + noise + 0.14 * np.cos(177 * x + 261 * y)
    ink = 0.72 * mask + 0.81 * border + 0.61 * rim
    silk[:, :, :3] += (ink * (shade + 0.18 + stitch))[..., None] * thread
    return k.painted_material("Brocade" + m.name, k.CLOTH, np.clip(silk, 0, 1))


def yoke(m):
    # A shorter overmantle with individual tails, pinned above the centre of
    # the long cape. All the hem work and metal move with the cloth hinge.
    k.part = "Mantle"
    cloth = "Brocade" + m.name
    for s in (-1, 1):
        rows = []
        for i in range(24):
            t = i / 23
            row = []
            for j in range(41):
                u = j / 40
                w = 100 if m.female else 124
                x = s * u * (w + 38 * t)
                tip = 125 + 85 * (1 - u) ** 1.5 + 17 * sin(8 * u)
                if m.id == 60:
                    tip += 65 * (0.5 + 0.5 * cos(24 * u)) ** 3
                if m.id == 63:
                    tip += 94 * u**3
                if m.id == 66:
                    tip += 55 * u + 35 * sin(16 * u) ** 4
                y = 171 + 20 * u + t * tip
                z = -68 - 52 * t**0.48 + 32 * u**2 + 9 * cos(u * 18 + 2 * t) * t
                row.append((x, y, z, 887 * (1 + s * u), 887 * (0.69 + 0.31 * t)))
            rows.append(row)
        k.surface(rows[::-s], cloth)
        for i in (0, 20, 23):
            k.cord(m.trim, [p[:3] for p in rows[i]], 1.54 if i != 20 else 0.83)
        for j in range(4, 39, 7):
            x, y, z = rows[-1][j][:3]
            k.orb(m.trim, x, y, z, 3.8, 5.4, 3.8, n=9)
            if m.id in (61, 65):
                m.shard((x, y, z), (x, y + 27, z - 4), 3.7)
            if m.id == 62:
                m.foliage(
                    [
                        (x + 5 * sin(i * 0.88), y + i * 9, z - 4 - 1.6 * i)
                        for i in range(8)
                    ]
                )
        for i in range(2):
            k.linked_edge(
                [
                    (s * 98, 185 + i * 13, -69),
                    (s * 72, 208 + i * 15, -89),
                    (s * 38, 225 + i * 16, -112),
                    (0, 236 + i * 18, -115),
                ],
                6.8,
                4.2,
            )
    k.orb(m.alloy, 0, 251, -114, 21, 28, 8, n=20)
    k.orb(m.trim, 0, 251, -120, 16, 24, 7, n=18)
    k.loft(
        m.inlay,
        [(230, 0.1, 0.1, 0, -125), (251, 12, 8, 0, -125), (273, 0.1, 0.1, 0, -125)],
        n=7,
    )


def finial(m, x, z):
    # The staff is built around the existing animated centre. Keep at least
    # a full core radius between the anchor and the inner edge of the frame.
    for s in (-1, 1):
        if m.id == 65:
            for j in range(4):
                m.shard(
                    (x + s * (22 + 7 * j), 115 - 9 * j, z - 9),
                    (x + s * (65 + 11 * j), [6, 34, 72, 111][j], z - 16),
                    10 - j,
                )
            m.shard((x + s * 28, 46, z), (x + s * 10, -19, z - 4), 9)
        elif m.id == 66:
            for j in range(3):
                path = [
                    (x + s * 15, 146 - j * 25, z),
                    (x + s * 54, 157 - j * 30, z - 8),
                    (x + s * 66, 142 - j * 31, z - 6),
                    (x + s * 73, 115 - j * 31, z - 3),
                ]
                k.cord(m.trim, path, [5, 6, 3, 0.1], 8)
            m.shard((x + s * 30, 68, z - 2), (x + s * 4, -16, z - 10), 10)
        elif m.id == 60:
            for i in range(3):
                curve = [
                    (
                        x + s * (30 + i * 8 + 23 * t + 8 * sin(i + 8 * t)),
                        131 - 16 * i - (85 + 8 * i) * t,
                        z - 12,
                    )
                    for t in (l / 16 for l in range(17))
                ]
                k.cord(m.alloy, curve, [9 * (1 - l / 16) + 0.1 for l in range(17)], 8)
                k.cord(
                    m.inlay,
                    [(x, y, z + 6 * (1 - l / 16)) for l, (x, y, z) in enumerate(curve)],
                    [3.7 * (1 - l / 16) + 0.1 for l in range(17)],
                    7,
                )
        elif m.id == 61:
            for i in range(4):
                m.shard(
                    (x + s * 38, 140 - i * 19, z),
                    (x + s * (65 + 6 * i), 90 - i * 26, z + 7),
                    6,
                )
        elif m.id == 62:
            for i in range(3):
                k.cord(
                    m.alloy,
                    [
                        (x + s * 40, 133 - i * 24, z),
                        (x + s * (64 + i * 6), 102 - i * 24, z - 5),
                        (x + s * (57 + 7 * i), 58 - i * 21, z),
                    ],
                    [6, 4, 0.2],
                    7,
                )
            m.foliage(
                [(x + s * (44 + 4 * cos(i)), 114 + i * 9, z - 2) for i in range(13)]
            )
        else:
            for i in range(7):
                path = [
                    (
                        x + s * (30 + 64 * t),
                        139 - i * 5 - 97 * t + i * 14 * t + 17 * sin(pi * t),
                        z + 8 * sin(t * pi),
                    )
                    for t in (j / 18 for j in range(19))
                ]
                k.cord(
                    m.trim if i % 2 else m.facet,
                    path,
                    [0.05 + 5 * sin(pi * t / 18) for t in range(19)],
                    7,
                )


def greaves(m, s, oxide):
    k.part = "Knee" + ("R" if s < 0 else "L")
    for j in range(5):
        h = 553 + 44 * j
        x = s * (83 + 10 * j)
        r = 49 - 3 * j
        k.loft(
            k.METAL,
            [
                (h, r - 8, r, x, 7),
                (h + 14, r, r + 6, x, 7),
                (h + 48, r - 2, r + 4, x + 7 * s, 3),
                (h + 53, r - 6, r, x + 7 * s, 2),
            ],
            (m.u(121), m.v(210 + 9 * j), m.w(10), m.w(8)),
            12,
            0.03,
            14,
        )
        k.ring(oxide, x + 7 * s, h + 48, 3, r - 1, r + 5, 3, 14)
        k.cord(
            m.inlay,
            [
                (x - 8, h + 4, r + 12),
                (x + 8, h + 23, r + 14),
                (x + 3, h + 35, r + 13),
                (x + 8, h + 52, r + 10),
            ],
            [0.2, 1.8, 1, 0.1],
            6,
        )
    k.orb(m.alloy, 83 * s, 583, 57, 38, 47, 19, n=9)
    for d in (-1, 1):
        k.cord(
            oxide,
            [(83 * s, 556, 74), (83 * s + d * 24, 580, 74), (83 * s, 610, 74)],
            3,
            7,
        )
        k.cord(
            m.jewel,
            [(83 * s, 565, 77), (83 * s + d * 11, 581, 78), (83 * s, 596, 77)],
            1.2,
            6,
        )


def crest(m):
    # The clasp sits over the rear seam. At a steep viewing angle the crown
    # itself is foreshortened, so repeat its shape along the rear plates.
    if m.id == 66:
        return
    w = GUIDES[m.id][4]

    def shell(x, y, extra=0):
        r = (
            w
            + 2
            - w
            * (0.51 * max(0, (67 - y) / 40) ** 2 + 0.22 * max(0, (y - 103) / 56) ** 2)
        )
        return x, y, -3 - (r + 5) * max(0, 1 - (x / r) ** 2) ** 0.5 - extra

    height = 72 if m.id in (61, 63) else 108 if m.id == 67 else 132
    for s in (-1, 1):
        for j in range(2):
            line = []
            for l in range(29):
                t = l / 28
                x = s * ((17 if not j else 9) * sin(t * pi) + 3 * sin(4 * pi * t))
                y = 48 + (height - 48) * t
                line.append(shell(x, y, 1.3))
            k.cord(m.alloy, line, [0.1 + 2.6 * sin(pi * l / 28) for l in range(29)], 7)
            k.cord(
                m.inlay if j or m.id == 67 else m.trim,
                [
                    (x, y, z - 2.2 * sin(pi * i / 28))
                    for i, (x, y, z) in enumerate(line)
                ],
                0.94,
                6,
            )
    x, y, z = shell(0, 0.5 * (height + 48), 3.7)
    k.orb(m.trim, x, y, z, 8, 13, 4, n=12)
    k.loft(
        m.inlay,
        [
            (y - 11, 0.1, 0.1, x, z - 3),
            (y, 6, 4, x, z - 4),
            (y + 11, 0.1, 0.1, x, z - 3),
        ],
        n=7,
    )
    if m.id in (60, 67):
        for s in (-1, 1):
            for j in range(3):
                path = [
                    shell(s * (12 + 4 * l), 61 + 18 * j + 3 * sin(j + l * 2), 1.6)
                    for l in range(7)
                ]
                k.cord(m.inlay, path, [0.2, 0.95, 0.8, 1.3, 0.8, 0.41, 0.13])
