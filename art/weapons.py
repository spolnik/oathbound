"""The original weapons. Rig-space fittings, measured independently of texture crops."""

from math import cos, sin, pi, tau

# Blade length below the cross, width at six stations, quillon profile,
# metal, stone and lateral sweep. A positive sweep points toward the shield.
SWORDS = {
    0: (375, (18, 19, 17, 15, 11, 8), "cross", "Brass", "Ruby", 0),
    8: (363, (21, 18, 21, 18, 13, 6), "talon", "Gold", "Onyx", 0),
    14: (371, (17, 22, 14, 17, 11, 7), "thorn", "Onyx", "Ruby", 0),
    20: (369, (13, 12, 15, 19, 13, 5), "leaf", "Brass", "Jade", 0),
    23: (346, (14, 16, 13, 11, 9, 6), "swan", "Iron", "Aqua", 0),
    28: (370, (16, 22, 15, 14, 11, 5), "solar", "Gold", "Sun", 0),
    29: (326, (23, 24, 21, 19, 18, 14), "anvil", "Brass", "Onyx", 0),
    35: (361, (17, 23, 18, 17, 15, 9), "wing", "Iron", "Aqua", 0),
    37: (323, (18, 22, 16, 19, 16, 8), "peak", "Gold", "Ruby", 0),
    42: (353, (19, 19, 23, 23, 16, 8), "cleaver", "Brass", "Ember", -21),
    45: (368, (14, 15, 15, 12, 8, 4), "hook", "Brass", "Aqua", -44),
    51: (372, (21, 25, 16, 18, 11, 6), "bough", "Gold", "Jade", 0),
    52: (350, (23, 26, 22, 21, 20, 15), "gate", "Iron", "Jade", 0),
    58: (352, (16, 20, 14, 18, 14, 7), "horn", "Onyx", "Ruby", -29),
    59: (370, (23, 29, 19, 25, 18, 8), "crown", "Gold", "Ember", 0),
}
QUILLONS = {
    "cross": [(0, 0), (27, 0), (42, 3), (50, 1), (56, 1)],
    "talon": [(0, 0), (31, -5), (48, 1), (58, 12), (65, 21)],
    "thorn": [(0, 0), (28, 8), (52, 2), (61, -9), (63, -24)],
    "leaf": [(0, 0), (23, -4), (44, 4), (51, 11), (64, 11)],
    "swan": [(0, 0), (21, 4), (42, -2), (50, -11), (53, -25)],
    "solar": [(0, 0), (27, 0), (35, 5), (54, -1), (71, -2)],
    "anvil": [(0, 0), (24, -6), (46, -6), (51, 6), (52, 14)],
    "wing": [(0, 0), (29, -9), (46, -4), (57, 7), (62, 14)],
    "peak": [(0, 0), (21, -9), (32, -6), (50, 8), (55, 6)],
    "cleaver": [(0, 0), (29, -4), (37, 1), (44, 13), (54, 18)],
    "hook": [(0, 0), (21, 6), (42, 2), (54, -8), (55, -18)],
    "bough": [(0, 0), (29, -11), (45, -9), (63, 4), (76, 1)],
    "gate": [(0, 0), (29, 0), (44, -7), (52, -8), (53, 8)],
    "horn": [(0, 0), (27, 6), (47, 5), (58, -14), (57, -32)],
    "crown": [(0, 0), (31, -6), (42, 7), (61, 4), (73, -15)],
}


def sword(k, uid, x, y, z):
    length, widths, style, trim, stone, curve = SWORDS[uid]
    broad = uid in (29, 35, 37, 52)
    dark = uid in (14, 42, 58, 59)
    edge = "Gold" if uid in (28, 51, 59) else "Iron"
    under = "Onyx" if dark or broad else "Brass" if edge == "Gold" else "Iron"
    cy = y + 60
    k.cord("Leather", [(x, y - 52, z), (x, cy, z)], 9, 10)
    for h in (-45, -36, 36, 47, 51):
        k.cord(trim, [(x, y + h, z), (x, y + h + 3, z)], 11, 10)
    # Faceted pommels and individual guard terminals.
    k.orb(trim, x, y - 54, z, 13, 16 if not broad else 11, 11, n=8 if broad else 12)
    k.orb(stone, x, y - 54, z + 9, 6, 8, 5, n=7)
    for s in (-1, 1):
        rail = [(x + s * a, cy + b, z) for a, b in QUILLONS[style]]
        blunt = broad or uid == 0
        k.cord(trim, rail, [11, 8, 9, 7, 5 if blunt else 0.2], 8 if not broad else 4)
        k.cord(edge, [(a, b - 3, c + 6) for a, b, c in rail], [2, 2, 2, 1.3, 0.1], 5)
        if blunt:
            k.orb(trim, *rail[-1], 8, 10, 9, n=8)
        if style in (
            "wing",
            "swan",
            "leaf",
            "bough",
            "talon",
            "horn",
            "crown",
            "thorn",
        ):
            for j in range(3 if style in ("wing", "swan", "bough", "crown") else 2):
                start = rail[j + 1]
                a, b, c = start
                d = -1 if style in ("wing", "swan", "bough", "crown", "horn") else 1
                k.cord(
                    edge if j == 1 else trim,
                    [
                        start,
                        (a + 6 * s, b + 10 * d, c),
                        (a + 15 * s, b + (23 - 4 * j) * d, c - 2),
                    ],
                    [5, 4, 0.1],
                    5,
                )
        if uid in (14, 51, 59):
            k.cord(
                trim,
                [
                    (x, cy, z),
                    (x + s * 29, cy + 16, z),
                    (x + s * 21, cy + 35, z),
                    (x + s * 14, cy + 57, z),
                ],
                [6, 7, 4, 0.2],
                6,
            )

    # A recessed fuller, two raised shoulders, and a separate bevel on
    # either side. Duplicate vertices at the bevel keep the highlights sharp.
    stations = list(zip([0, 0.065, 0.16, 0.53, 0.80, 0.91, 1], (*widths, 0.12)))
    if uid in (14, 59):
        stations[2:2] = [(0.09, 16), (0.12, 24 if uid == 14 else 27), (0.126, 17)]

    def path(u, depth):
        return [
            (x + curve * t * t + u * w, cy + length * t, z + depth * min(1, w / 9))
            for t, w in stations
        ]

    for f in (-1, 1):
        k.surface(
            [
                path(t, f * d)
                for t, d in [
                    (-0.68, 4),
                    (-0.28, 7),
                    (-0.19, 4),
                    (0.19, 4),
                    (0.28, 7),
                    (0.68, 4),
                ]
            ],
            under,
        )
        for s in (-1, 1):
            k.surface([path(0.68 * s, 4 * f), path(s, 0)], edge)
            k.cord(
                trim,
                path(0.33 * s, 7 * f),
                [1.4 * (1 - t) + 0.13 for t, w in stations],
                4,
            )
        # Sigils cut down the spine of the blade, visible from behind too.
        ink = stone if uid in (14, 28, 51, 52, 59) else trim
        for j in range(4 if broad or dark else 2):
            h = 31 + j * 19

            def line(a, b):
                return x + curve * ((h + b) / length) ** 2 + a, cy + h + b, z + 8 * f

            k.cord(
                ink,
                [line(a, b) for a, b in [(0, 0), (5, 7), (0, 14), (-5, 7), (0, 0)]],
                1.3,
                4,
            )
        if style == "solar":
            for j in range(12):
                a = tau * j / 12
                k.cord(
                    trim,
                    [
                        (x, cy, z + f * 10),
                        (x + 31 * cos(a), cy + 31 * sin(a), z + f * 10),
                    ],
                    [6, 0.2],
                )
        k.orb(trim, x, cy, z + 8 * f, 17, 21 if broad else 17, 8, n=8 if broad else 12)
        k.orb(stone, x, cy, z + 15 * f, 8, 11, 5, n=8)


# Single or unequal secondary blade, beard length, face radius, crown
# extension and tool finish. The shaft dimensions preserve the two-hand rig.
AXES = {
    2: (235, 87, 0, 79, 45, "beard", "Brass"),
    7: (363, 98, 0.37, 99, 73, "hook", "Iron"),
    10: (459, 100, 1, 84, 92, "royal", "Gold"),
    13: (234, 84, 0, 78, 42, "wedge", "Onyx"),
    22: (379, 106, 0.48, 96, 93, "moon", "Iron"),
    25: (366, 94, 0.81, 95, 88, "thorn", "Onyx"),
    31: (371, 104, 1, 87, 72, "square", "Brass"),
    33: (358, 111, 0, 89, 85, "anvil", "Gold"),
    38: (468, 118, 1, 99, 83, "storm", "Iron"),
    40: (360, 89, 0.44, 80, 90, "fang", "Brass"),
    44: (264, 107, 0, 91, 48, "hook", "Onyx"),
    48: (361, 98, 0.68, 87, 98, "barb", "Gold"),
    54: (470, 105, 1, 68, 86, "spike", "Brass"),
    55: (371, 103, 0.60, 94, 100, "royal", "Gold"),
}


def axe(k, uid, p):
    length, width, back, heel, top, style, trim = AXES[uid]
    mid = length - heel - (33 if style == "spike" else 6)
    stone = (
        "Aqua"
        if style == "storm"
        else "Ruby" if style in ("royal", "barb", "thorn") else k.gem
    )
    k.cord("Leather", [p(0, -68), p(0, length)], 10, 10)
    for v in [-68, -59, -38, 37, mid - 49, mid + 39, length - 20]:
        k.cord(trim, [p(0, v), p(0, v + 5)], 12, 10)
    if mid > 148:
        for i in range(2 if style != "royal" else 4):

            def flute(j):
                a = tau * i / (4 if style == "royal" else 2) + j * 0.34
                return p(10 * cos(a), 47 + (mid - 92) * j / 14, 10 * sin(a))

            k.cord(trim, [flute(j) for j in range(15)], 1.9, 5)
    k.cord(trim, [p(0, mid - 41), p(0, mid + 40)], [15, 17], 10)
    k.cord(trim, [p(0, length - 17), p(0, length + 8)], [15, 0.1], 6)
    angular = style in ("square", "anvil", "wedge")
    body = "Onyx" if style in ("barb", "hook", "thorn", "fang") else k.METAL
    for side, scale in [(-1, 1), (1, back)]:
        if not scale:
            # A hammer poll instead of a mirrored axe blade.
            k.cord(
                trim,
                [p(0, mid), p(22, mid), p(34, mid), p(37, mid)],
                [20, 15, 23, 21],
                6,
            )
            k.cord("Iron", [p(37, mid), p(38, mid)], [21, 0.01], 6)
            continue

        def arc(t, u, d):
            e = abs(t)
            # Increasing rake opens the inner crescent, so both faces
            # have solid thickness up to the polished cutting edge.
            lip = width * (
                1 - (0.16 * max(0, (e - 0.54) / 0.46) if angular else 0.27 * e * e)
            )
            if style in ("beard", "wedge", "fang"):
                lip -= 13 * t
            notch = 5 + (14 if angular else 34) * e**2.6
            h = t * (top if t < 0 else heel)
            return p(
                side * scale * (notch + (lip - notch) * u),
                mid + scale * ((1 - u) * t * 30 + u * h),
                d,
            )

        for face in (-1, 1):

            def band(u, thick):
                return [arc(t / 10, u, face * thick) for t in range(-10, 11)]

            for u, v, du, dv, alloy in [
                (0, 0.25, 9, 12, body),
                (0.25, 0.79, 12, 7, body),
                (0.79, 1, 7, 0.01, "Iron"),
            ]:

                def panel(offset, depth):
                    points = band(offset, depth)
                    if alloy == k.METAL:
                        return [
                            q
                            + (
                                k.ch + side * (4 + offset * 43),
                                k.belt - 68 + (j - 10) * 3.9,
                            )
                            for j, q in enumerate(points)
                        ]
                    return points

                k.surface([panel(u, du), panel(v, dv)], alloy)
            k.cord(trim, band(0.73, 8.1), 2.1, 5)
            if style in ("royal", "storm", "spike"):
                k.cord(trim, band(0.63, 9.3), 1.2, 5)
                for t in (-0.87, -0.37, 0.37, 0.87):
                    k.orb(trim, *arc(t, 0.55, face * 10), 3.1, 3.1, 3.1, n=6)
            if scale > 0.56:
                for t in ((-0.55, 0.55) if style == "storm" else (-0.65, 0, 0.65)):
                    k.cord(
                        trim if style != "storm" else stone,
                        [
                            arc(t + a, u, 13 * face)
                            for a, u in [
                                (0, 0.25),
                                (-0.16, 0.43),
                                (0, 0.64),
                                (0.16, 0.43),
                                (0, 0.25),
                            ]
                        ],
                        1.65,
                        5,
                    )
            if style == "storm":
                k.cord(
                    "Aqua",
                    [
                        arc(t, u, face * 13)
                        for t, u in [
                            (-0.28, 0.6),
                            (0.01, 0.29),
                            (0.01, 0.54),
                            (0.27, 0.29),
                        ]
                    ],
                    2.6,
                    5,
                )
            if side < 0:
                k.orb(trim, *p(0, mid, face * 14), 16, 21, 6, n=8)
                k.orb(stone, *p(0, mid, face * 20), 9, 12, 5, n=8)
        k.surface(
            [[arc(t / 10, 0, f * 9) for t in range(-10, 11)] for f in (-1, 1)], trim
        )
        for t in (-1, 1):
            k.surface(
                [
                    [
                        arc(t, u, f * r)
                        for u, r in [(0, 9), (0.25, 12), (0.79, 7), (1, 0)]
                    ]
                    for f in (-1, 1)
                ],
                trim,
            )
            if style in ("barb", "fang", "thorn", "hook", "moon"):
                a, b, c = arc(t, 1, 0)
                k.cord(
                    trim,
                    [
                        arc(t, 0.65, 0),
                        (a, b, c),
                        (a - side * 17, b - 13 if t < 0 else b + 7, c),
                    ],
                    [7, 4, 0.1],
                    5,
                )


# Half span and lateral deflection at each station. Horn, yew and composite
# limbs bend differently. The string is anchored at the penultimate station.
BOWS = {
    1: (294, [0, 4, 14, 16, 8, -17, -43, -45, -36], "Leather", "branch"),
    4: (277, [0, 2, 7, 9, 4, -5, -19, -31, -33], "Leather", "yew"),
    9: (305, [0, 5, 11, 18, 8, -15, -35, -42, -37], "Leather", "rose"),
    12: (319, [0, 5, 10, 12, 10, 5, -11, -32, -42], "Onyx", "barb"),
    17: (309, [0, 11, 26, 19, 1, -29, -38, -48, -20], "Gold", "ember"),
    19: (314, [0, 8, 19, 22, 13, -4, -27, -37, -28], "Brass", "leaf"),
    24: (298, [0, -3, 9, 31, 24, -3, -35, -39, -23], "Gold", "vine"),
    27: (307, [0, 1, 15, 28, 21, -12, -41, -48, -26], "Iron", "moon"),
    30: (316, [0, 10, 23, 26, 16, -7, -24, -26, -13], "Onyx", "plate"),
    34: (307, [0, 4, 21, 24, 14, -9, -37, -44, -25], "Brass", "gear"),
    39: (245, [0, -5, 9, 11, 7, -4, -20, -28, -14], "Leather", "bone"),
    43: (251, [0, 6, 26, 32, 14, -13, -22, -35, -25], "Brass", "fang"),
    47: (278, [0, -2, 14, 29, 25, -6, -32, -39, -16], "Gold", "sun"),
    50: (311, [0, 0, 13, 22, 11, -11, -40, -46, -22], "Gold", "feather"),
    56: (293, [0, 12, 16, 15, 10, -10, -20, -39, -47], "Onyx", "tooth"),
}


def limb(k, uid, x, y, z, s):
    span, drift, metal, style = BOWS[uid]
    height = [0, 0.18, 0.31, 0.43, 0.58, 0.72, 0.86, 0.95, 1]
    curve = [(x + u, y + s * span * t, z + u * 0.88) for t, u in zip(height, drift)]
    heavy = style in ("gear", "plate", "bone", "fang")
    k.cord(
        metal,
        curve,
        [10, 9, 10 if heavy else 8, 9 if heavy else 7, 7, 5, 4, 3, 0.65],
        9,
    )
    # The original Rowan, Isolde and Flamus reliefs are fitted by bow().
    if uid in (1, 9, 17):
        return curve
    detail = (
        "Iron"
        if style in ("moon", "plate", "tooth", "barb")
        else "Brass" if style in ("yew", "bone") else "Gold"
    )
    for j in (1, 3, 6):
        a, b, c = curve[j]
        size = (12 if heavy else 10) - 0.75 * j
        k.cord(detail, [(a, b - s * 4, c), (a, b + s * 4, c)], size, 9)
        if j == 1 or (j == 3 and heavy):
            k.orb(detail, a, b, c + size * 0.6, size, size * 1.35, 5, n=8)
            k.orb(k.gem, a, b, c + size, 5, 7, 4, n=7)
    if style == "yew":
        return curve
    if style in ("gear", "plate"):
        for j in (2, 4, 5):
            a, b, c = curve[j]
            k.cord(
                detail,
                [(a + 2, b - 16, c), (a + 4, b, c), (a + 2, b + 16, c)],
                [4, 10, 4],
                5,
            )
            if style == "gear":
                k.cord(
                    detail,
                    [
                        (a + 12 * cos(i * pi / 8), b + 15 * sin(i * pi / 8), c + 7)
                        for i in range(17)
                    ],
                    2.3,
                )
                for f in (-1, 1):
                    k.cord(
                        "Iron",
                        [(a - 8, b + f * 10, c + 7), (a + 8, b - f * 10, c + 7)],
                        2,
                    )
        return curve
    if style in ("moon", "sun", "vine"):
        k.cord(
            detail,
            [
                (a + 14 * sin(pi * i / 8), b, c - 7 * sin(pi * i / 8))
                for i, (a, b, c) in enumerate(curve)
            ],
            [1, 4, 5, 4, 3, 2, 2, 1, 0.1],
            6,
        )
    for j in ((1, 2, 4) if style in ("bone", "barb", "tooth") else (1, 3, 5)):
        a, b, c = curve[j]
        up = -s if style in ("barb", "tooth", "fang") else s
        count = 3 if style in ("leaf", "feather", "sun") else 1
        for n in range(count):
            w = 13 + 5 * n if count > 1 else (22 if style in ("moon", "fang") else 15)
            h = 18 + n * 9 if count > 1 else 34
            bend = 0.44 if style in ("moon", "sun", "vine") else 1.4
            k.cord(
                "Goose" if style == "bone" else detail,
                [
                    (a, b, c),
                    (a + w * 0.76, b + up * 7, c + 2 + n * 2),
                    (a + w, b + up * h * 0.62, c + 5),
                    (a + w * bend, b + up * h, c + 8),
                ],
                [4, 5, 3, 0.12],
                5,
            )
    return curve


# Each head fits its painted crystal, including its setting and staff base.
# The centre is separate from the height of the fork around it.
STAVES = {
    21: (83, 19, 41, "lotus"),
    26: (94, 17, 50, "vine"),
    32: (89, 22, 47, "frost"),
    36: (99, 28, 55, "brazier"),
    41: (118, 23, 40, "viper"),
    46: (113, 17, 31, "mask"),
    49: (81, 18, 55, "thorn"),
    53: (87, 26, 44, "cage"),
    57: (96, 25, 48, "bone"),
}


def staff(k, unit, x, y, z):
    uid = unit.id
    h, r, length, style = STAVES[uid]
    metal = unit.trim
    gem = unit.jewel
    iron = "Onyx" if uid in (41, 46, 49, 53, 57) else "Brass"
    shaft = "Leather" if style in ("vine", "viper", "mask", "bone") else metal
    foot = 824 if not unit.small else 801
    k.cord(
        shaft, [(x, h + length - 6, z), (x, foot, z)], [8 if unit.dwarf else 6, 6], 12
    )
    k.cord(metal, [(x, foot - 53, z), (x, foot - 23, z), (x, 836, z)], [7, 13, 0.4], 7)
    k.cord("Leather", [(x, y - 41, z), (x, y + 41, z)], 9, 9)
    for v in (h + length + 5, h + length + 14, y - 46, y + 42, foot - 54, foot - 38):
        k.cord(metal, [(x, v, z), (x, v + 5, z)], 11, 10)
    # Cut crystal with hard edges and a smaller gem below the ferrule.
    sides = 5 if unit.small else 4 if unit.dwarf else 6
    for j in range(sides):

        def facet(i):
            a = tau * i / sides + 0.24
            return [
                (x + sin(a) * d * r, h + length * t, z + cos(a) * d * r)
                for d, t in [(0.01, -1), (1, -0.12), (0.85, 0.28), (0.01, 1)]
            ]

        k.surface([facet(j), facet(j + 1)], gem)
    k.orb(iron, x, h + length + 23, z, 14, 15, 14, n=9)
    k.orb(gem, x, h + length + 23, z + 11, 7, 9, 5, n=7)
    if style in ("vine", "viper", "thorn"):
        for face in (-1, 1):
            k.cord(
                metal,
                [
                    (
                        x + face * (12 + 6 * sin(i * 0.27)) * sin(i * 0.33),
                        h + length + 3 * i,
                        z + face * 12 * cos(i * 0.33),
                    )
                    for i in range(56)
                ],
                3.3,
                6,
            )
            if style == "viper":
                for j in range(3):
                    a = x + face * (13 + j * 3)
                    b = h + 46 + j * 36
                    k.cord(
                        "Gold",
                        [
                            (a, b, z),
                            (a + face * 11, b + 8, z),
                            (a, b + 21, z),
                            (a - face * 10, b + 8, z),
                            (a, b, z),
                        ],
                        2,
                        5,
                    )
    for s in (-1, 1):

        def prong(path, mat=metal, thick=6, depth=0):
            k.cord(
                mat,
                [(x + s * a, h + b, z + depth) for a, b in path],
                [thick * (1 - 0.38 * j / len(path)) for j in range(len(path) - 1)]
                + [0.1],
                6,
            )

        if style in ("frost", "cage"):
            span = 43 if style == "frost" else 51
            prong([(0, 62), (span, 0), (0, -64)], metal, 7)
            for i in range(3):
                prong(
                    [(9, 52), (26 + 7 * i, 36), (32 + 11 * i, -22 + 12 * i)],
                    gem if i == 1 else metal,
                    6,
                    3 * i,
                )
            if style == "cage":
                prong([(0, 56), (42, 23), (42, -23), (24, -54)], iron, 5, -9)
        elif style in ("lotus", "vine", "thorn"):
            for j in range(2 if style == "vine" else 3):
                prong(
                    [
                        (0, length + 8),
                        (24 + j * 5, 19 + 7 * j),
                        (30 + j * 9, -3 + 7 * j),
                        (21 + j * 16, -37 + j * 12),
                    ],
                    iron if style == "thorn" and j == 1 else metal,
                    6,
                    4 * j - 5,
                )
                if style == "thorn":
                    prong(
                        [(0, length + j * 24), (28, 64 + j * 25), (45, 39 + j * 27)],
                        metal,
                        4,
                    )
        elif style == "brazier":
            for j in range(3):
                prong(
                    [(0, 64), (28 + j * 6, 33), (42 + j * 7, 4), (30 + j * 12, -32)],
                    metal,
                    9,
                    9 * j - 9,
                )
            prong([(14, 26), (48, 31), (58, 3), (43, 9)], "Gold", 7, 7)
            k.orb("Ember", x + s * 44, h + 19, z + 9, 7, 9, 5, n=7)
        elif style == "mask":
            prong([(0, 42), (29, 17), (39, -6), (35, -25)], "Brass", 8)
            k.orb(iron, x + s * 15, h + 22, z + 10, 21, 18, 15, n=9)
            k.orb(gem, x + s * 18, h + 18, z + 23, 9, 5, 5, n=7)
            prong([(5, 28), (22, 49), (39, 52), (45, 35)], "Goose", 6)
            prong([(23, 26), (32, 64), (31, 95)], metal, 3)
            k.orb(gem, x + s * 31, h + 96, z, 4, 11, 4, n=7)
        else:
            for j in range(2):
                prong(
                    [(0, 53), (26 + 9 * j, 28), (41 + 7 * j, 5), (21 + 18 * j, -36)],
                    "Goose" if style == "bone" else metal,
                    8,
                    4 * j - 2,
                )
            if style == "bone":
                for j in range(3):
                    prong(
                        [(0, 58 + j * 18), (26, 60 + j * 18), (35, 43 + j * 18)],
                        "Goose",
                        5,
                    )
            else:
                prong([(0, 49), (35, 2), (0, -56)], metal, 5)
