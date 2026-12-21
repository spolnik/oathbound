"""Karth hair, braid fittings and regalia in head-joint sculpt coordinates."""

from math import cos, sin, pi, tau
from random import Random

import knights as k

# Hair pigment, wave amplitude, jaw width and plaits (offset, half-width,
# drop, clasp heights). The side plaits form a pair at each nonzero offset.
BEARDS = {
    29: ("813d23", 4, 45, [(0, 18, 305, [258]), (32, 11, 266, [215])]),
    31: ("2a1c17", 5, 48, [(0, 16, 283, [213, 253]), (33, 11, 249, [219])]),
    34: ("ac7951", 2, 42, [(20, 17, 319, [228, 280])]),
    36: ("817873", 5, 49, [(0, 19, 326, [246]), (34, 13, 299, [211, 270])]),
    38: ("b7aea3", 4, 49, [(0, 17, 301, [218, 268]), (34, 15, 279, [200, 248])]),
    52: ("623823", 4, 45, [(0, 17, 295, [219, 258]), (32, 10, 261, [222])]),
    54: ("963818", 5, 47, [(0, 18, 281, [236]), (33, 12, 263, [206, 239])]),
    55: ("a89680", 5, 49, [(0, 22, 317, [237]), (36, 14, 304, [191, 251])]),
}


def lozenge(x, y, z, r, stone, trim="Gold"):
    # Raised bevel around a four-sided stone. Keep the table in front of the rim.
    def corners(scale, depth):
        return [
            (x + dx * r * scale, y + dy * r * scale, z + depth * r)
            for dx, dy in [(0, -1.23), (1, 0), (0, 1.23), (-1, 0)]
        ]

    k.surface([corners(1, 0), corners(0.88, 0.22), corners(0.68, 0.27)], trim, True)
    k.surface(
        [corners(0.70, 0.20), corners(0.46, 0.51), corners(0.02, 0.53)], stone, True
    )
    k.cord(trim, corners(0.96, 0.14) + corners(0.96, 0.14)[:1], 0.8, 5)


def clasp(unit, x, y, z, r):
    silver = unit.id in (38, 52)
    band, edge = ("Shadow", "Iron") if silver else ("Brass", "Gold")
    broad = unit.id in (36, 55) and not x
    h = 14 if broad else 9
    k.loft(
        band,
        [
            (y + v * h, r * s, r * s, x, z)
            for v, s in [
                (-1, 0.98),
                (-0.78, 1.05),
                (-0.58, 0.99),
                (0.58, 0.99),
                (0.78, 1.05),
                (1, 0.98),
            ]
        ],
        n=24,
        flute=0.03,
    )
    for sign in (-1, 1):
        k.ring(edge, x, y + sign * h * 0.81, z, r, r, 1.35)
    # Pair of chevrons around the barrel. Keep clear of the front bezel.
    for sign in (-1, 1):
        points = []
        for i in range(13):
            a = sign * (0.61 + 2.53 * i / 12)
            points.append(
                (
                    x + 1.018 * r * sin(a),
                    y + (1 - 2 * (i % 2)) * h * 0.47,
                    z + 1.018 * r * cos(a),
                )
            )
        k.cord(edge, points, 0.84, 5)
    if broad or unit.id in (38, 54):
        lozenge(x, y, z + r, h * 0.86, unit.jewel, edge)
    else:
        for i in (-1, 0, 1):
            k.orb(
                edge,
                x + r * sin(i * 0.36),
                y,
                z + r * cos(i * 0.36),
                1.45,
                2.4 if i == 0 else 1.45,
                1.45,
                n=7,
            )


def royal_mantle(unit):
    """The king's gathered crimson pelt, with brooches at both shoulders."""
    k.part = "Spine"
    fibers = k.surfaces.fibres(10, True)
    fibers[:, :, :3] *= k.surfaces.pigment("681216") / k.surfaces.pigment("b4a08a")
    mat = k.painted_material("PeltDurgrim", k.WEAVE, fibers)
    for sign in (-1, 1):
        rand = Random(2269 + sign)

        def crest(a, t):
            reach = 39 + 16 * t + (84 + 32 * t) * sin(a)
            y = 172 + 12 * sin(a) - 27 * sin(t * pi) + 60 * t * t
            return (
                sign * (reach + 3 * sin(13 * a + t)),
                y + 4 * cos(11 * a - 4 * t),
                (61 + 28 * t) * cos(a) - 8,
            )

        hide = [
            [
                (*crest(pi * i / 48, j / 14), 1774 * i / 48, 887 * j / 14)
                for i in range(49)
            ]
            for j in range(15)
        ]
        k.surface(hide[::sign], mat)
        for j in range(12):
            for i in range(41):
                a = pi * (i + rand.random()) / 41
                t = (j + rand.random()) / 12
                x, y, z = crest(a, t)
                length = rand.uniform(19, 38)
                path = []
                for n in range(5):
                    s = n / 4
                    drift = length * s
                    path.append(
                        (
                            x + sign * drift * (0.39 + 0.38 * sin(a)),
                            y + drift * (1.49 * t - 0.44) - 9 * sin(s * pi),
                            z
                            + cos(a) * (5 * sin(pi * s) + drift * 0.52)
                            + rand.uniform(-2, 2),
                        )
                    )
                k.groom(mat, path, [3.6, 6.8, 5.9, 3.8, 0.11], 5)
        x = sign * 81
        for size, z, metal in [
            (20, 94, "Shadow"),
            (18, 97, "Brass"),
            (15, 101, "Gold"),
        ]:
            k.orb(metal, x, 197, z, size, size, 4, n=10)
        lozenge(x, 197, 103, 14, unit.jewel)
        for i in range(12):
            a = i * tau / 12
            k.orb(
                "Gold", x + 16 * sin(a), 197 + 16 * cos(a), 102, 1.66, 1.66, 1.66, n=6
            )
        k.cord("Brass", [(x, 197, 56), (x, 197, 95)], 12, 9)
        # Gold cords extend over the back of the mantle to its attachment points.
        k.cord(
            "Brass",
            [(x, 199, 78), (sign * 67, 211, 89), (sign * 34, 219, 92), (0, 222, 93)],
            2.3,
        )
        k.cord(
            "Gold",
            [
                (sign * 70, 194, -77),
                (sign * 61, 229, -91),
                (sign * 32, 248, -94),
                (0, 252, -93),
            ],
            2.65,
        )
    k.orb("Brass", 0, 250, -91, 17, 20, 6, n=8)
    k.orb(unit.jewel, 0, 250, -97, 9, 13, 5, n=8)


def braid(unit, x, w, end, stops, rng):
    # Three flattened bundles weave in front of and behind the centre.
    # Pinch the whole braid at the metalwork so no fibres pierce the cuffs.
    sign = 1 if x >= 0 else -1

    def guide(y):
        t = min(1, (y - 151) / 66)
        centre = x * (0.76 + 0.24 * t) + sign * (1 - t) * 3
        depth = 39 + 50 * t * (2 - t) - abs(x) * 0.25 - 6 * max(0, (y - 274) / 60)
        if unit.id == 55:
            depth += 17 + 6 * sin(pi * t)
            if x:
                centre += sign * (5.8 + 1.6 * sin(y / 31))
        return centre, depth

    if unit.id == 55:
        # Compact fishtail weave. Build individual overlapping bundles instead
        # of a twisted tube so each crossing casts its own crescent of shade.
        start = 151 if not x else 154
        step = 0.81 * w
        k.cord(
            unit.braid_core,
            [(guide(h)[0], h, guide(h)[1]) for h in range(start, int(end) - 7, 3)],
            w * 0.25,
            10,
        )
        for j in range(int((end - start) / step)):
            y = start + j * step
            for sign_l in (-1, 1):
                for i in range(12):
                    t = i / 11
                    path = []
                    offset = rng.uniform(-0.74, 0.74)
                    for n in range(9):
                        a = n / 8
                        h = y + (0.51 * t + 1.23 * a + 0.15 * sign_l) * step + offset
                        width = (
                            w
                            * min(1, 0.45 + min(abs(h - stop) for stop in stops) / w)
                            * min(1, 0.25 + (end - h) / w)
                        )
                        cx, z = guide(h)
                        px = cx + sign_l * width * (
                            0.69 + 0.16 * sin(pi * a) - 1.04 * a**1.49
                        )
                        pz = z + width * (
                            0.38 + 0.44 * sin(pi * a * 0.76) + 0.13 * sin(t * pi)
                        )
                        path.append((px, h, pz))
                    k.strand(path, w * (0.128 + 0.025 * sin(i)), 5, 1)
        for x0 in range(-5, 6):
            cx, z = guide(end - 13)
            k.strand(
                [
                    (cx + x0, end - 23, z + 4),
                    (cx + 1.6 * x0, end - 8, z + 5),
                    (cx + x0 * 0.85, end + 7 + 5 * cos(x0), z + 8),
                ],
                2.3,
                5,
                3,
            )
        for y in stops:
            cx, z = guide(y)
            clasp(unit, cx, y, z, w * 1.03)
        return
    for lane in range(3):
        path = []
        widths = []
        for i in range(53):
            t = i / 52
            y = 151 + (end - 151) * t
            a = sign * (y - 151) * tau / (w * 5.15) + lane * tau / 3
            cx, z = guide(y)
            size = w * (1 - 0.18 * t) * min(1, 0.17 + 5 * (1 - t))
            pinch = min(1, 0.63 + min(abs(y - stop) for stop in stops) ** 2 / 1150)
            path.append(
                (
                    cx + size * 0.51 * sin(a) * pinch,
                    y,
                    z + size * 0.36 * sin(2 * a) * pinch,
                )
            )
            widths.append(size * 0.565 * pinch)
        k.cord(unit.braid_core, path, widths, 7)
        k.groom(k.fiber_mat, path, widths, 6)
        for side in (-1, 1):
            strands = [
                (px + side * d * 0.44, py, pz + d * 0.78)
                for (px, py, pz), d in zip(path, widths)
            ]
            k.groom(k.fiber_mat, strands, [r * 0.24 for r in widths], 4)
    for y in stops:
        cx, z = guide(y)
        clasp(unit, cx if x else 0, y, z, w * 0.86)
    cx, z = guide(end)
    for i in range(12):
        dx = rng.uniform(-0.45, 0.45) * w
        k.strand(
            [
                (cx + dx * 0.5, end - 24, z),
                (cx + dx, end - 11, z + 4),
                (cx + dx * 1.35, end + 2, z + 2),
                (cx + dx * 0.87, end + rng.uniform(6, 19), z - 5),
            ],
            rng.uniform(1, 2.6),
            5,
            2,
        )


def king_whiskers(unit):
    # Angle snowy brows down towards the bridge, with upturned ear-side tufts.
    rng = Random(2028)
    for s in (-1, 1):
        for j in range(26):
            t = j / 25
            h = 1.48 * sin(t * 9) + rng.uniform(-1.12, 1.12)
            k.strand(
                [
                    (s * 4, 99 + h * 0.55, 41),
                    (s * 10, 96 + h, 43),
                    (s * 19, 93 + h, 40),
                    (s * 29, 93 + h - 2 * t, 32),
                    (s * 32, 97 + h, 26),
                ],
                rng.uniform(0.34, 0.94),
                4,
                2,
            )
        for j in range(34):
            t = j / 33
            q = rng.uniform(-1.82, 1.82)
            k.strand(
                [
                    (s * 3, 123 + 3 * t, 42),
                    (s * 11, 124 + 6 * t, 51 + q),
                    (s * 22, 128 + 9 * t, 54 + q),
                    (s * 32, 137 + 10 * t, 58 + q),
                    (s * 38, 149 + 9 * t, 63 + q),
                    (s * 37, 168 + 12 * t, 85 + q),
                ],
                rng.uniform(0.44, 2.1),
                5,
                3,
            )
        # Twist small curls behind the braided lengths, including the bare cheek seam.
        for j in range(41):
            u = j / 40
            phase = rng.uniform(-pi, pi)
            path = []
            for n in range(18):
                t = n / 17
                a = phase + 12.5 * t
                path.append(
                    (
                        s * (27 + 17 * u + 10 * t + (2 + 4 * t) * sin(a)),
                        107 + 16 * (1 - u) + 101 * t,
                        26 - 18 * u + 63 * t + 5 * cos(a),
                    )
                )
            k.strand(path, rng.uniform(0.66, 2.44), 5, 2)


def beard(unit):
    rng = Random(4311 + unit.id)
    _, wave, width, plaits = BEARDS[unit.id]
    # Roll from the sideburn around the jaw, then gather into the plaits.
    # The return under the chin closes the silhouette seen from the side.
    k.loft(
        unit.braid_core,
        [
            (121, 31, 15, 0, 13),
            (143, width - 11, 19, 0, 14),
            (159, width - 8, 24, 0, 23),
            (176, width - 10, 23, 0, 42),
            (200, width - 17, 12, 0, 64),
        ],
        n=26,
    )
    for s in (-1, 1):
        for i in range(79):
            f = i / 78
            a = 2.14 * f
            phase = rng.uniform(-pi, pi)
            q = rng.uniform(-3, 3)
            high = f**1.55
            path = []
            for j, (y, w, z, d) in enumerate(
                [
                    (134 - 32 * high, 33, 12, 26),
                    (141 - 24 * high, 40 - 6 * high, 16, 32),
                    (148 - 20 * high, width - 7 * high, 20, 39),
                    (159 - 14 * high, width + 1 - 4 * high, 28, 40),
                    (174 - 12 * high, width - 1, 46, 34),
                    (188 - 8 * high, width - 4, 61, 24),
                    (rng.uniform(194, 213), width - 9, 75, 13),
                ]
            ):
                p = wave * sin(j * 1.8 + phase) * min(1, j / 2)
                path.append(
                    (
                        s * ((w + q + p) * sin(a) + 2 * sin(j + phase)),
                        y,
                        z + (d + p) * cos(a) + q,
                    )
                )
            k.strand(path, rng.uniform(2, 5.1), 6, 2)
        # Continue the jaw into a soft sideburn in front of the ear.
        for i in range(24):
            f = i / 23
            root = 109 + 9 * f + rng.uniform(-4, 4)
            q = rng.uniform(-2, 2)
            guide = [
                (s * 30, root, 24 - 17 * f),
                (s * (34 + q), root + 5, 23 - 15 * f),
                (s * (38 + q), 129, 25 - 17 * f),
                (s * (44 + q), 141, 29 - 20 * f),
                (s * (43 + q), 153, 40 - 24 * f),
                (s * (39 + q), 171, 50 - 18 * f),
                (s * 33, 184, 66),
            ]
            k.strand(guide, rng.uniform(1, 2.95), 5, 2)
        # Fine flyaways soften the root against the cheeks and bridge the lip.
        for i in range(24):
            t = i / 23
            q = rng.uniform(-2, 2)
            k.strand(
                [
                    (s * 31, 108 + t * 9, 15 + q),
                    (s * (34 + q), 116 + t * 8, 13 + 14 * t),
                    (s * (39 + q), 127 + t * 9, 12 + 20 * t),
                    (s * (44 + q), 142, 21 + 22 * t),
                    (s * (36 + q), 163 + t * 5, 50 + 9 * t),
                ],
                rng.uniform(0.8, 2.4),
                5,
                2,
            )
            k.strand(
                [
                    (s * 14 * t, 136 + q, 40 - 2 * t),
                    (s * 18 * t, 142 + q, 51 - t * 3),
                    (s * 20 * t, 151, 64 - t * 7 + q),
                    (s * 19 * t, 164 + q, 77 - 11 * t),
                    (s * 16 * t, 174 + t * 14, 81 + q),
                ],
                rng.uniform(1, 3),
                5,
                2,
            )
        k.cord(
            unit.braid_core,
            [
                (s * 2, 126, 42),
                (s * 13, 130, 43),
                (s * 22, 135, 39),
                (s * 29, 145, 48),
                (s * 32, 155, 53),
            ],
            [3, 5, 7, 9, 6],
            9,
        )
        for i in range(13):
            v = i / 12
            k.strand(
                [
                    (s * 20, 118, 29),
                    (s * 24, 128, 37 + v * 5),
                    (s * (21 + 9 * v), 138, 48 + v * 4),
                    (s * (22 + 7 * v), 150, 60),
                    (s * 32, 163, 66),
                ],
                2.3,
                5,
                2,
            )
        # Bind the swept moustache at the cheek corners and keep the lips clear.
        for _ in range(32):
            q = rng.uniform(-3.2, 3.2)
            drop = rng.uniform(156, 180)
            k.strand(
                [
                    (s * 1.4, 124 + q * 0.5, 42),
                    (s * 10, 125 + q, 48),
                    (s * 21, 130 + q, 45 + q),
                    (s * 31, 140 + q, 47 + q),
                    (s * (36 + q), 150, 54 + q),
                    (s * (34 + q), drop, 66 + q),
                ],
                rng.uniform(1.2, 3.6),
                6,
                2,
            )
    if unit.id == 55:
        king_whiskers(unit)
    for offset, w, end, stops in plaits:
        for s in (-1, 1) if offset else (1,):
            braid(unit, offset * s, w, end, stops, rng)


def high_crown(unit, band):
    # Durgrim wears a ring of squared gatehouses. Give each a return on
    # the inside so the silhouette holds when the camera looks down.
    for y, r in [(82, 4), (77, 4), (57, 5), (54, 5)]:
        k.cord("Gold", [band(tau * j / 96, y, r) for j in range(97)], 1.55)
    k.surface(
        [
            [band(tau * j / 96, y, r) for j in range(96)]
            for y, r in [(82, 0), (82, 4), (54, 5), (54, 1), (82, 0)]
        ],
        "Brass",
        True,
    )
    for i in range(10):
        a = i * tau / 10
        high = 31 if i == 0 else 39 if i % 2 == 0 else 43
        radius = 0.221 if i == 0 else 0.169

        def tower(u, y, r=6):
            return band(a + u * radius, y, r)

        outline = [
            (-1, 74),
            (-1, high + 5),
            (-0.69, high),
            (0.69, high),
            (1, high + 5),
            (1, 74),
            (0, 82 if i else 89),
        ]
        k.surface([[tower(u, y, r) for u, y in outline] for r in (1, 7)], "Gold", True)
        for r in (1, 7):
            k.surface(
                [
                    [tower(u, y, r) for u, y in outline],
                    [tower(0, 59, r) for _ in outline],
                ],
                "Brass",
                True,
            )
        k.cord("Gold", [tower(u, y, 7.3) for u, y in outline + outline[:1]], 1.47)
        # Recessed channels with an alternating stepped border on all ten towers.
        k.cord(
            "Shadow",
            [
                tower(0.78 * u, 60 + (y - 60) * 0.84, 7.08)
                for u, y in outline + outline[:1]
            ],
            0.93,
            5,
        )
        for sign in (-1, 1):
            k.cord(
                "Gold",
                [
                    tower(sign * u, high + y, 7.21)
                    for u, y in [(0.19, 3.3), (0.52, 5), (0.52, 9), (0.68, 10)]
                ],
                0.64,
                5,
            )
            for h in range(high + 12, 72, 5):
                k.orb("Gold", *tower(sign * 0.81, h, 7.75), 0.83, 0.97, 0.92, n=5)
        for j in range(4):
            k.cord(
                "Shadow",
                [
                    band(a + 0.31 + u, y, 5.07)
                    for u, y in [
                        (-0.094, 60 + j * 3),
                        (0, 57 + j * 3),
                        (0.094, 60 + j * 3),
                    ]
                ],
                0.68,
                4,
            )
        if i:
            k.cord(
                "Gold",
                [
                    tower(u, y, 7.75)
                    for u, y in [
                        (0, high + 5),
                        (0.62, 56),
                        (0, 69),
                        (-0.62, 56),
                        (0, high + 5),
                    ]
                ],
                1.2,
            )
            k.orb(unit.jewel, *tower(0, 56, 8.2), 3.1, 5.5, 3.1, n=9)
        for sign in (-1, 1):
            k.orb("Gold", *tower(sign * 0.73, 71, 7), 1.7, 1.7, 1.7, n=7)
        k.cord(
            "Gold",
            [
                band(a + 0.316 + t, 66 + v, 5.1)
                for t, v in [(0, -8), (0.09, 0), (0, 8), (-0.09, 0), (0, -8)]
            ],
            1.15,
        )
    lozenge(0, 57, 54, 15.2, unit.jewel)


def warden_helm():
    # Deep iron bowl with a flared rim and a bronze knot between every rib.
    for j in range(12):
        a = tau * (j + 0.5) / 12

        def point(dx, y):
            r = 47.8 + (y - 67) * (0.445 if y < 67 else 0.058)
            return (r * sin(a + dx), y, (r + 5) * cos(a + dx) - 6)

        k.cord(
            "Brass",
            [
                point(dx, y)
                for dx, y in [
                    (-0.23, 71),
                    (-0.12, 77),
                    (0.13, 63),
                    (0, 55),
                    (-0.13, 63),
                    (0.12, 77),
                    (0.23, 71),
                ]
            ],
            1.08,
        )
        for u in (-0.14, 0.14):
            k.orb("Brass", *point(u, 69), 1.35, 1.35, 1.35, n=7)
    for y, w, d in [(72, 47.5, 52), (76, 48, 53), (88, 49, 54)]:
        k.ring("Iron", 0, y, -6, w, d, 1.3)
    for s in (-1, 1):
        # Extend the lower edge around the ear and into the nape lames.
        path = [
            (s * 46, 86, 11),
            (s * 48, 103, 12),
            (s * 47, 122, 10),
            (s * 49, 131, 5),
        ]
        k.cord("Onyx", path, [8, 8, 7, 3], 8)
        k.cord("Brass", [(x, y, z + 6) for x, y, z in path], [1.8, 1.8, 1.5, 0.4])
    lozenge(0, 84, 53, 6, "Brass", "Iron")


def mane(unit, base):
    # The long hair on these dwarves sweeps straight into the mantle.
    # Run continuous guides from the part all the way down each side.
    rng = Random(unit.id + 141)
    width = unit.wide
    swept = unit.id in (29, 34)

    def scalp(a, t):
        q = t * (1.55 - 0.69 * cos(a))
        return (width * sin(a) * sin(q), 103 - 54 * cos(q), -6 + 46 * cos(a) * sin(q))

    k.surface(
        [[scalp(tau * j / 48, i / 15) for j in range(48)] for i in range(16)],
        base,
        True,
    )
    for s in (-1, 1):
        if swept:
            # Comb the forelock away from the face and curl it into the mane.
            for j in range(30):
                t = j / 29
                q = rng.uniform(-2.2, 2.2) + 2 * sin(t * 9 + s)
                x = s * 36 * t
                k.strand(
                    [
                        (x * 0.83, 66 + 13 * t + q, 24 - 10 * t * t),
                        (x * 0.99, 60 + 12 * t + q, 31 - 17 * t * t + q * 0.6),
                        (x + s * q, 52 + 14 * t + q, 30 - 17 * t * t),
                        (x * 1.1, 46 + 14 * t, 19 + q),
                        (x * 1.14, 46 + 18 * t + q, -2),
                        (x * 1.08, 58 + 14 * t, -33 + q + 9 * t),
                        (x * 1.04, 81 + 9 * t, -50 + 18 * t),
                    ],
                    rng.uniform(1.7, 3.8),
                    6,
                    2,
                )
        for i in range(25):
            a = s * (i / 24 * 1.41 + rng.uniform(-0.05, 0.05))
            d = rng.uniform(-2, 3)
            path = []
            for j in range(10):
                t = j / 9
                x, y, z = scalp(a + s * 0.37 * t, t)
                # Pull the front line off the brow as the hair sweeps back.
                path.append((x * 1.065, y - (5 + d) * sin(pi * t), z + (1 + d) * t))
            k.strand(path, rng.uniform(1.7, 3.8), 6, 2)
        for i in range(67):
            a = 1.02 + 2.17 * i / 66
            phase = rng.uniform(-pi, pi)
            d = rng.uniform(-3, 3)
            path = []
            length = rng.uniform(227, 296)
            for j, (y, w, depth, bend) in enumerate(
                [
                    (52, 4, 8, 2),
                    (49, 16, 19, 3),
                    (58, 29, 33, 1),
                    (73, 40, 44, -4),
                    (93, 44, 50, -7),
                    (115, 45, 51, -8),
                    (137, 46, 54, -8),
                    (157, 49, 59, -11),
                    (177, 55, 67, -16),
                    (202, 54, 76, -21),
                    (219, 58, 77, -23),
                    (length, 58, 82, -23),
                ]
            ):
                shift = (0.15 * sin(phase + j * 1.52) + 0.07) * min(1, j / 6)
                wave = (4 if swept else 3) * sin(phase + j * 1.96) + d
                if unit.id == 55:
                    wave += min(1, j / 6) * 5.31 * sin(phase + j * 2.7)
                    y -= max(0, y - 185) * 0.29
                q = a + shift
                x = (w + wave) * sin(q)
                z = bend + (depth + wave) * cos(q)
                if j >= 6 and cos(a) > 0:
                    z += min(1, (j - 6) / 2) * cos(a) * 89
                path.append((s * x, y + wave * 0.6, z))
            k.strand(path, rng.uniform(2, 5.3), 6, 2)
            if unit.id == 55:
                curl = [
                    (
                        x + 3.46 * sin(j * 1.53 + phase),
                        y,
                        z + 3.27 * cos(phase - j * 1.3),
                    )
                    for j, (x, y, z) in enumerate(path)
                ]
                k.strand(curl, 1.64, 5, 3)
