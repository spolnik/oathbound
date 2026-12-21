"""Thirty campaign heirlooms. Run in Blender 5.3 with --background --python-exit-code 1.
Game coordinates are Y up, Z forward. The grip or ring bore is centred at zero.
Only the small metalwork primitives are shared with the dungeon relics.
"""

import sys
from math import sin, cos, pi, tau
from pathlib import Path
from contextlib import contextmanager

sys.path.insert(0, str(Path(__file__).parent))
from hoard import (
    bpy,
    metal,
    parts,
    surface,
    tube,
    bead,
    circle,
    arc,
    seal,
    jewel,
    links,
    gold,
    bright,
    bronze,
    edge,
    steel,
    leather,
    hot,
    garnets,
    root,
)

black = metal("Raven steel", (0.038, 0.031, 0.048), 0.30, 0.74)
iron = metal("Gunmetal", (0.115, 0.121, 0.156), 0.38)
ivory = metal("Antler", (0.88, 0.71, 0.44), 0.35, 0.27)
pearl = metal("Moon ivory", (0.86, 0.89, 0.98), 0.22, 0.36)
coal = metal("Obsidian", (0.017, 0.009, 0.012), 0.36, 0.41)
wine = metal("Oxblood lacquer", (0.255, 0.009, 0.016), 0.33, 0.53)
red = metal("Blood ruby", (0.61, 0.008, 0.016), 0.15, 0.42, 0.3)
frost = metal("Polar silver", (0.29, 0.54, 0.81), 0.24)
night = metal("Midnight enamel", (0.018, 0.069, 0.21), 0.24, 0.5)
green = metal("Malachite", (0.009, 0.122, 0.062), 0.29, 0.5)
pine = metal("Ancient yew", (0.043, 0.024, 0.014), 0.47, 0.12)
copper = metal("Red brass", (0.59, 0.192, 0.061), 0.32, 0.81)
ember = metal("Lava", (0.87, 0.046, 0.001), 0.28, 0.31, 0.71)
amber = metal("Amber", (0.98, 0.48, 0.034), 0.22, 0.33, 0.62)
violet = metal("Amethyst", (0.27, 0.025, 0.59), 0.17, 0.48, 0.35)
plum = metal("Imperial silk", (0.18, 0.021, 0.23), 0.57, 0.14)
ice = metal("Rime", (0.21, 0.7, 1), 0.2, 0.25, 0.58)
jade = metal("Heartleaf", (0.019, 0.44, 0.187), 0.21, 0.31, 0.37)
opal = metal("Sea pearl", (0.61, 0.81, 1), 0.17, 0.23, 0.26)
reds = [wine, red, red, hot]
blues = [night, frost, ice, opal]
greens = [green, jade, jade, bright]
fire = [red, ember, hot, amber]
silvers = [steel, frost, pearl, opal]


@contextmanager
def local(x=0, y=0, z=0, scale=1, angle=0, back=1, flip=1):
    """Instance a relief, converting the accumulated Blender vertices back to game space."""
    offsets = {mat: len(data[0]) for mat, data in parts.items()}
    yield
    c, s = cos(angle), sin(angle)
    for m, (vertices, _, _) in parts.items():
        for j in range(offsets.get(m, 0), len(vertices)):
            a, d, b = vertices[j]
            a *= flip
            vertices[j] = (
                x + scale * (a * c - b * s),
                -z + scale * d * back,
                y + scale * (a * s + b * c),
            )


def outline(m, ps, z, r, n=6, loop=True):
    tube(m, [(x, y, z) for x, y in ps], r, n, loop)


def plate(m, ps, z, d, bevel=0.89):
    x = sum(x for x, y in ps) / len(ps)
    y = sum(y for x, y in ps) / len(ps)
    surface(
        m,
        [
            [(x + (a - x) * f, y + (b - y) * f, z + d * t) for a, b in ps]
            for f, t in [(bevel, -1), (1, -0.28), (1, 0.28), (bevel, 1)]
        ],
        False,
    )


def oval(rx, ry=None, n=36, x=0, y=0):
    return [(x + rx * cos(a), y + (ry or rx) * sin(a)) for a in circle(n)]


def ball(m, x, y, z, w, h, d, n=12):
    surface(
        m,
        [
            [
                (x + w * cos(b) * cos(a), y + h * sin(b), z + d * cos(b) * sin(a))
                for a in circle(n)
            ]
            for b in (-1.53, -1.03, -0.52, 0, 0.52, 1.03, 1.53)
        ],
    )


def scale2(ps, k):
    return [(x * k, y * k) for x, y in ps]


def wire(m, ps, z, r, n=5):
    arc(m, [(x, y, z) for x, y in ps], r, n, 10)


def leaf(m, base, tip, width, z, ridge=0.4):
    x, y = base
    u, v = tip
    dx, dy = u - x, v - y
    denom = (dx**2 + dy**2) ** 0.5
    p, q = -dy * width / denom, dx * width / denom
    rows = []
    for t, f in [(0, 0.075), (0.32, 0.92), (0.49, 1), (0.81, 0.52), (1, 0.015)]:
        a, b = x + t * dx, y + t * dy
        rows.append(
            [
                (a + p * f, b + q * f, z),
                (a, b, z + f * width * ridge),
                (a - p * f, b - q * f, z),
                (a, b, z - f * width * 0.32),
            ]
        )
    surface(m, rows, False)


def rays(m, count, inner, outer, w, z, phase=0):
    for a in circle(count):
        c, s = cos(a + phase), sin(a + phase)
        leaf(m, (inner * c, inner * s), (outer * c, outer * s), w, z)


def rivets(m, rx, ry, z, r, n):
    for a in circle(n):
        bead(m, (rx * cos(a), ry * sin(a), z), r)


def wire_loop(m, x, y, z, rx, ry, r):
    outline(m, oval(rx, ry, 28, x, y), z, r)


def gem(x, y, z, r, stones, h=1, pear=0):
    jewel(x, y, z, r, r * h, r * 0.63, pear, 1, stones)


def scroll(m, x, y, z, size, angle=0, flip=1):
    with local(x, y, z, size, angle, flip=flip):
        t = [j / 20 for j in range(21)]
        tube(
            m,
            [((1 - 0.86 * f) * cos(8 * f), (1 - 0.86 * f) * sin(8 * f), 0) for f in t],
            [0.13 - 0.09 * f for f in t],
            5,
        )


def feather(m, x, y, u, v, r, z):
    leaf(m, (x, y), (u, v), r, z, 0.59)
    wire(
        bright if m in (gold, copper) else steel,
        [(x, y), (u * 0.78 + x * 0.22, v * 0.78 + y * 0.22)],
        z + r * 0.48,
        [0.12 * r, 0.035 * r],
    )


def wings(m, w, down):
    for s in (-1, 1):
        wire(
            gold if m != iron else steel,
            [(s * 0.06, 0.1), (s * 0.58, 0.97), (s * 0.96, 0.74), (s * 1.03, 0.22)],
            0,
            [0.18, 0.18, 0.11, 0.015],
        )
        for i in range(7):
            t = i / 6
            feather(
                m,
                s * (0.74 - 0.53 * t),
                0.57 - 0.4 * t,
                s * (w - 0.63 * t),
                0.24 - down * t,
                0.116,
                0.018 + i * 0.009,
            )
        for i in range(4):
            leaf(
                bright if m == gold else edge,
                (s * (0.22 + 0.12 * i), 0.27 + 0.11 * i),
                (s * (0.37 + 0.16 * i), -0.04 + 0.12 * i),
                0.109,
                0.112,
            )


def skull():
    # Orbit rims sit proud of the recessed black sockets and flared jaw.
    ball(steel, 0, 0.15, 0.06, 0.65, 0.63, 0.36)
    ball(edge, 0, 0.34, 0.21, 0.56, 0.45, 0.23)
    plate(steel, [(-0.54, 0.1), (0.54, 0.1), (0.35, -0.67), (-0.35, -0.67)], 0.19, 0.15)
    for s in (-1, 1):
        ball(iron, s * 0.41, -0.22, 0.285, 0.215, 0.157, 0.148)
        ball(coal, s * 0.27, 0.02, 0.405, 0.216, 0.209, 0.083)
        wire(
            edge,
            [(s * 0.056, 0.135), (s * 0.32, 0.174), (s * 0.52, 0.31)],
            0.47,
            [0.069, 0.094, 0.035],
        )
        wire(
            steel,
            [(s * 0.5, 0.11), (s * 0.54, -0.27), (s * 0.15, -0.23)],
            0.426,
            [0.04, 0.063, 0.028],
        )
        bead(red, (s * 0.257, 0.04, 0.48), 0.043)
        for i in range(3):
            ball(
                ivory,
                s * (0.053 + 0.106 * i),
                -0.52 + 0.017 * i,
                0.375,
                0.047,
                0.14 - 0.014 * i,
                0.063,
                8,
            )
    plate(
        coal, [(0, -0.093), (0.12, -0.345), (0, -0.29), (-0.12, -0.345)], 0.435, 0.032
    )


def fire_cracks(rx, ry, z, seed):
    for i, a in enumerate(circle(8)):
        pts = []
        for j in range(7):
            b = a + 0.14 * sin(j * 4 + i + seed)
            t = (j + 0.37) / 6.58
            pts.append((rx * t * cos(b), ry * t * sin(b), z))
        tube(ember, pts, [rx * (0.015 + 0.009 * cos(j * 5 + i)) for j in range(7)], 5)
        for j in (2, 4):
            x, y, _ = pts[j]
            tube(
                hot,
                [
                    (x, y, z),
                    (x + 0.1 * rx * cos(a + 1.4), y + 0.1 * ry * sin(a + 1.4), z),
                    (x + 0.2 * rx * cos(a + 0.83), y + 0.2 * ry * sin(a + 0.83), z),
                ],
                [0.011 * rx, 0.007 * rx, 0.001 * rx],
                5,
            )


def bell(depth=1):
    start = {m: len(data[0]) for m, data in parts.items()}
    profile = [
        (-0.54, 0.48),
        (-0.5, 0.51),
        (-0.42, 0.49),
        (-0.32, 0.415),
        (-0.1, 0.36),
        (0.29, 0.32),
        (0.39, 0.25),
        (0.44, 0.1),
    ]
    surface(
        gold,
        [[(r * cos(a), y, r * sin(a)) for a in circle(28)] for y, r in profile]
        + [
            [((r - 0.048) * cos(a), y, (r - 0.048) * sin(a)) for a in circle(28)]
            for y, r in profile[::-1]
        ],
        True,
        True,
    )
    bead(bronze, (0, -0.51, 0), 0.137)
    for y, r in [(-0.51, 0.5), (-0.36, 0.45), (0.19, 0.35), (0.26, 0.34)]:
        tube(bright, [(r * cos(a), y, r * sin(a)) for a in circle(24)], 0.029, 6, True)
    for a in circle(10):
        bead(bright, (0.377 * cos(a), -0.19, 0.377 * sin(a)), 0.03)
    wire_loop(gold, 0, 0.53, 0, 0.116, 0.145, 0.045)
    if depth != 1:
        for m, (vs, _, _) in parts.items():
            for i in range(start.get(m, 0), len(vs)):
                x, z, y = vs[i]
                vs[i] = (x, z * depth, y)


def cog(m, n, r, z):
    pts = [
        (r * f * cos(a + t * tau / n), r * f * sin(a + t * tau / n))
        for a in circle(n)
        for t, f in [(0, 0.82), (0.07, 1), (0.55, 1), (0.62, 0.82)]
    ]
    plate(m, pts, z, 0.105 * r, 0.962)
    wire_loop(bright, 0, 0, z + 0.11 * r, r * 0.72, r * 0.72, 0.034 * r)
    plate(iron, oval(r * 0.62, n=16), z + 0.12 * r, 0.035 * r)
    rays(gold, 6, 0, r * 0.64, 0.112 * r, z + 0.17 * r)
    bead(brass, (0, 0, z + 0.16 * r), 0.235 * r)


brass = metal("Cast brass", (0.76, 0.38, 0.096), 0.34)


def snowflake():
    for a in circle(6):
        with local(angle=a):
            leaf(edge, (0, 0), (0, 1), 0.093, 0)
            for s in (-1, 1):
                leaf(frost, (0, 0.24), (0.48 * s, 0.79), 0.085, -0.04)
                leaf(pearl, (0, 0.57), (0.205 * s, 0.76), 0.05, 0.006)
                leaf(edge, (0.19 * s, 0.49), (0.43 * s, 0.56), 0.04, 0.018)
    gem(0, 0, 0.032, 0.17, blues)


def shield(idx):
    # Shield coordinates are normalized around the centre of the boss.
    case, base, rim, trim = [
        (0, night, steel, edge),
        (1, black, iron, steel),
        (2, night, gold, bright),
        (3, copper, iron, brass),
        (4, wine, iron, steel),
    ][idx]
    half = [
        [
            (0, 1),
            (0.38, 0.825),
            (0.73, 0.79),
            (0.7, 0.19),
            (0.58, -0.37),
            (0.33, -0.77),
            (0, -1.05),
        ],
        [(0, 1), (0.52, 0.92), (0.77, 0.3), (0.5, -0.87), (0, -1.03)],
        [
            (0, 1),
            (0.43, 0.86),
            (0.76, 0.815),
            (0.70, 0.06),
            (0.56, -0.52),
            (0.25, -0.87),
            (0, -1),
        ],
        [(0, 1), (0.74, 0.87), (0.795, 0.74), (0.795, -0.69), (0.64, -0.83), (0, -1)],
        [(0.91 * sin(a * pi / 20), 0.91 * cos(a * pi / 20)) for a in range(21)],
    ][idx]
    ps = half + [(-x, y) for x, y in reversed(half[1:-1])]
    with local(0, -0.041, 0.139, [0.385, 0.37, 0.407, 0.364, 0.384][idx]):
        plate(rim, ps, 0, 0.091, 0.93)
        plate(base, scale2(ps, 0.868), 0.068, 0.064)
        for f in (-1, 1):
            outline(trim, scale2(ps, 0.962), f * 0.065, 0.021)
            outline(trim, scale2(ps, 0.811), f * 0.11, 0.013)
        # Backplate, radial ribs and hand-forged straps.
        plate(pine, scale2(ps, 0.841), -0.088, 0.021)
        for j in range(6):
            a = pi * (j + 0.5) / 3
            leaf(rim, (0, 0), (0.51 * cos(a), 0.66 * sin(a)), 0.067, -0.111)
        wire_loop(trim, 0, 0, -0.126, 0.31, 0.31, 0.027)
        rivets(brass, 0.31, 0.31, -0.15, 0.036, 10)
        for side in (-1, 1):
            for i in range(1, len(half) - 1, 3 if idx == 4 else 1):
                x, y = half[i]
                bead(trim, (x * 0.886 * side, y * 0.886, 0.09), 0.031)
        if idx == 0:
            with local(0, 0.041, 0.19, 0.686):
                snowflake()
            for s in (-1, 1):
                scroll(steel, 0.32 * s, 0.59, 0.16, 0.118, 0.15, s)
                scroll(frost, 0.34 * s, -0.23, 0.147, 0.10, 0.76, s)
        elif idx == 1:
            for a in circle(5):
                with local(0, 0.16, 0.15, angle=a):
                    plate(
                        steel,
                        [
                            (0, 0),
                            (-0.19, 0.18),
                            (-0.224, 0.38),
                            (0, 0.475),
                            (0.219, 0.36),
                            (0.19, 0.21),
                        ],
                        0,
                        0.065,
                        0.73,
                    )
                    wire(
                        edge,
                        [(-0.2, 0.34), (0, 0.56), (0.2, 0.34)],
                        0.054,
                        [0.016, 0.031, 0.013],
                    )
            # The rose is built in nested whorls, like chased petals on a reliquary.
            for k in range(3):
                for a in circle(5):
                    with local(
                        0,
                        0.16,
                        0.224 + k * 0.037,
                        scale=0.94 - k * 0.245,
                        angle=a + 0.73 * k,
                    ):
                        wire(
                            edge,
                            [
                                (-0.246, 0.143),
                                (-0.116, 0.434),
                                (0.293, 0.327),
                                (0.126, 0.071),
                            ],
                            0,
                            [0.01, 0.041, 0.039, 0.005],
                            7,
                        )
                        leaf(iron, (-0.186, 0.151), (0.204, 0.304), 0.084, 0.008)
            scroll(edge, 0, 0.16, 0.334, 0.108)
            wire(
                steel,
                [(0, -0.14), (0.083, -0.52), (-0.21, -0.51), (0.065, -0.788)],
                0.183,
                [0.034, 0.024, 0.021, 0.004],
            )
            for s in (-1, 1):
                leaf(steel, (0, -0.47), (0.354 * s, -0.31), 0.094, 0.177)
                gem(s * 0.64, 0.30, 0.11, 0.092, reds, 1.22)
            gem(0, 0.806, 0.133, 0.125, reds, 1.38)
        elif idx == 2:
            for a in circle(10):
                leaf(
                    frost,
                    (0, 0.05),
                    (0.58 * cos(a), 0.71 * sin(a) + 0.045),
                    0.055,
                    0.132,
                )
            with local(0, -0.025, 0.164, 0.84):
                bell(0.32)
            for s in (-1, 1):
                scroll(gold, s * 0.43, 0.49, 0.167, 0.129, 0, s)
                scroll(gold, s * 0.32, -0.37, 0.165, 0.086, 0.2, s)
                leaf(bright, (0, 0.8), (0.23 * s, 0.47), 0.043, 0.18)
            gem(0, -0.606, 0.169, 0.093, blues)
        elif idx == 3:
            for x in [-0.53, -0.265, 0, 0.265, 0.53]:
                outline(
                    bronze,
                    [(x, -0.69 + abs(x) * 0.29), (x, 0.74 - abs(x) * 0.24)],
                    0.133,
                    0.012,
                    5,
                    False,
                )
            for s in (-1, 1):
                for y in (-0.6, 0, 0.6):
                    plate(
                        iron,
                        [
                            (s * x, y + t)
                            for x, t in [
                                (0.8, 0.11),
                                (0.61, 0.092),
                                (0.56, 0),
                                (0.61, -0.09),
                                (0.8, -0.11),
                            ]
                        ],
                        0.12,
                        0.052,
                    )
                    bead(steel, (s * 0.688, y, 0.18), 0.052)
            tower = [
                (-0.379, -0.394),
                (-0.29, -0.23),
                (-0.29, 0.21),
                (-0.41, 0.29),
                (-0.41, 0.49),
                (-0.25, 0.49),
                (-0.25, 0.36),
                (-0.09, 0.36),
                (-0.09, 0.49),
                (0.09, 0.49),
                (0.09, 0.36),
                (0.25, 0.36),
                (0.25, 0.49),
                (0.41, 0.49),
                (0.41, 0.29),
                (0.29, 0.21),
                (0.29, -0.23),
                (0.379, -0.394),
            ]
            plate(brass, tower, 0.185, 0.049, 0.96)
            outline(bright, tower, 0.235, 0.014)
            for i in range(7):
                y = -0.34 + i * 0.09
                xs = (
                    [-0.292, -0.148, 0, 0.148, 0.292]
                    if i % 2
                    else [-0.292, -0.207, -0.064, 0.064, 0.207, 0.292]
                )
                for x0, x1 in zip(xs, xs[1:]):
                    plate(
                        bronze if (i % 2 and x1 < 0) else brass,
                        [(x0, y), (x1, y), (x1, y + 0.089), (x0, y + 0.089)],
                        0.234,
                        0.013,
                        0.88,
                    )
            for y in [-0.363, 0.257, 0.311]:
                wire(
                    gold,
                    [(-0.372, y), (0, y - 0.046), (0.372, y)],
                    0.257,
                    [0.021, 0.027, 0.021],
                )
            for i in range(7):
                with local(0, -0.139, 0.259, angle=(i - 3) * 0.417):
                    plate(
                        brass,
                        [
                            (-0.031, 0.137),
                            (-0.04, 0.189),
                            (0.04, 0.189),
                            (0.031, 0.137),
                        ],
                        0,
                        0.032,
                    )
            for s in (-1, 1):
                leaf(bright, (s * 0.166, -0.111), (s * 0.166, -0.429), 0.036, 0.257)
                for j in range(5):
                    bead(bronze, (s * (0.071 * j + 0.027), 0.282, 0.282), 0.014)
            plate(
                black,
                [
                    (-0.137, -0.4),
                    (-0.137, -0.084),
                    (0, 0.045),
                    (0.137, -0.084),
                    (0.137, -0.4),
                ],
                0.255,
                0.021,
            )
            for s in (-1, 1):
                leaf(black, (s * 0.15, 0.04), (s * 0.15, 0.22), 0.037, 0.261)
        else:
            for a in circle(12):
                with local(angle=a):
                    plate(
                        iron,
                        [(-0.13, 0.77), (0, 1.105), (0.13, 0.77), (0, 0.61)],
                        0.155,
                        0.083,
                        0.50,
                    )
                    leaf(steel, (0, 0.69), (0, 1.09), 0.051, 0.193)
                    leaf(coal, (0.065, 0.205), (0.13, 0.64), 0.034, 0.14)
                    bead(bronze, (0, 0.73, 0.239), 0.037)
            ball(iron, 0, 0, 0.147, 0.32, 0.32, 0.22)
            wire_loop(gold, 0, 0, 0.19, 0.32, 0.32, 0.029)
            rivets(steel, 0.29, 0.29, 0.241, 0.029, 10)
    tube(leather, [(0, -0.113, 0), (0, 0.113, 0)], 0.021, 12)
    for s in (-1, 1):
        tube(
            bronze,
            [(0, s * 0.105, 0), (0, s * 0.105, 0.05), (0, s * 0.125, 0.103)],
            0.016,
            10,
        )
        tube(gold, [(0, s * 0.086, 0), (0, s * 0.097, 0)], 0.026, 12)


def hilt(low, top, m, trim, r=0.021):
    tube(
        m,
        [(0, y, 0) for y in (low, low + 0.046, -0.08, 0.08, top - 0.074, top)],
        [0.005, r * 1.12, r * 0.8, r * 0.8, r, 0.012],
        12,
    )
    tube(leather, [(0, -0.097, 0), (0, 0.093, 0)], 0.02, 12)
    tube(
        bronze,
        [
            (0.0203 * cos(a), -0.09 + 0.175 * i / 100, 0.0203 * sin(a))
            for i in range(101)
            for a in [tau * i / 11]
        ],
        0.0022,
        5,
    )
    for y in [low + 0.045, -0.1, -0.089, 0.09, 0.102, top - 0.032]:
        tube(trim, [(0, y - 0.004, 0), (0, y + 0.004, 0)], r * 1.23, 12)
    for i in range(4):
        a = i * pi / 2
        for start, end in [(low + 0.052, -0.109), (0.111, top - 0.045)]:
            if end <= start:
                continue
            pts = []
            for j in range(22):
                y = start + (end - start) * j / 21
                d = r * (0.83 + 0.185 * abs(y))
                pts.append((d * cos(a + 5 * y), y, d * sin(a + 5 * y)))
            tube(trim, pts, 0.0024, 5)


def sword(idx):
    m, trim, base, stone = [
        (iron, steel, wine, reds),
        (gold, bright, green, greens),
        (bronze, gold, iron, fire),
    ][idx]
    hilt(-0.194, 0.153, m, trim)
    blade = [
        [
            (0.135, 0.059),
            (0.203, 0.051),
            (0.26, 0.061),
            (0.314, 0.043),
            (0.795, 0.033),
            (0.98, 0.001),
        ],
        [
            (0.133, 0.036),
            (0.236, 0.043),
            (0.451, 0.036),
            (0.78, 0.069),
            (0.91, 0.042),
            (0.998, 0.001),
        ],
        [
            (0.135, 0.076),
            (0.304, 0.056),
            (0.374, 0.071),
            (0.412, 0.054),
            (0.795, 0.049),
            (0.984, 0.001),
        ],
    ][idx]
    # Hollow-ground edge with a contrasting fuller on each face.
    surface(
        steel if idx != 1 else gold,
        [
            [
                (w * x, y, z * 0.013)
                for x, z in [
                    (-1, 0),
                    (-0.67, 1),
                    (0.67, 1),
                    (1, 0),
                    (0.67, -1),
                    (-0.67, -1),
                ]
            ]
            for y, w in blade
        ],
        False,
    )
    for f in (-1, 1):
        with local(back=f):
            plate(
                base,
                [(w * 0.68, y) for y, w in blade]
                + [(-w * 0.68, y) for y, w in blade[::-1]],
                0.013,
                0.003,
                0.98,
            )
            for s in (-1, 1):
                tube(trim, [(s * w * 0.57, y, 0.017) for y, w in blade], 0.0026, 5)
                if idx == 0:
                    wire(
                        iron,
                        [
                            (0, 0.13),
                            (s * 0.112, 0.18),
                            (s * 0.167, 0.073),
                            (s * 0.197, 0.036),
                        ],
                        0.009,
                        [0.04, 0.027, 0.014, 0.001],
                    )
                    leaf(steel, (s * 0.104, 0.122), (s * 0.17, 0.19), 0.021, 0.017)
                    leaf(black, (s * 0.039, 0.143), (s * 0.113, 0.272), 0.024, 0.022)
                    # Scalloped bat wings span the guard.
                    plate(
                        wine,
                        [
                            (s * x, y)
                            for x, y in [
                                (0.012, 0.139),
                                (0.061, 0.244),
                                (0.123, 0.205),
                                (0.176, 0.222),
                                (0.197, 0.061),
                                (0.114, 0.112),
                                (0.061, 0.069),
                            ]
                        ],
                        0.018,
                        0.009,
                    )
                    for x, y in [
                        (0.058, 0.071),
                        (0.084, 0.202),
                        (0.162, 0.233),
                        (0.197, 0.049),
                    ]:
                        wire(
                            steel,
                            [(s * 0.027, 0.145), (s * x * 0.659, 0.209), (s * x, y)],
                            0.032,
                            [0.012, 0.009, 0.001],
                        )
                    scroll(steel, s * 0.133, 0.167, 0.031, 0.023, 0.2, s)
                elif idx == 1:
                    wire(
                        gold,
                        [
                            (0, 0.14),
                            (s * 0.118, 0.19),
                            (s * 0.163, 0.185),
                            (s * 0.163, 0.272),
                        ],
                        0.006,
                        [0.035, 0.023, 0.012, 0.001],
                    )
                    for j in range(4):
                        leaf(
                            bright,
                            (s * 0.028, 0.134 + j * 0.033),
                            (s * (0.138 - j * 0.023), 0.21 + j * 0.024),
                            0.014,
                            0.016,
                        )
                    scroll(bright, s * 0.1, 0.146, 0.024, 0.029, 0.3, s)
                    leaf(gold, (s * 0.009, 0.197), (s * 0.02, 0.48), 0.007, 0.019)
                else:
                    plate(
                        brass,
                        [
                            (s * x, y)
                            for x, y in [
                                (0.012, 0.199),
                                (0.063, 0.207),
                                (0.191, 0.116),
                                (0.12, 0.103),
                                (0.072, 0.144),
                                (0.035, 0.081),
                            ]
                        ],
                        0.006,
                        0.019,
                    )
                    for j in range(3):
                        bead(
                            bright,
                            (s * (0.092 + 0.021 * j), 0.156 - j * 0.012, 0.029),
                            0.006,
                        )
                    for j in range(4):
                        leaf(
                            copper,
                            (s * 0.006, 0.248 + j * 0.116),
                            (s * 0.029, 0.326 + j * 0.116),
                            0.009,
                            0.019,
                        )
            wire(
                [red, bright, hot][idx],
                [(0, 0.173), (0, 0.83), (0, 0.954)],
                0.018,
                [0.009, 0.003, 0.0003],
            )
            gem(0, 0.146, 0.036, 0.034, stone, 1.27)
            gem(0, -0.144, 0.018, 0.024, stone, 1.16)


def pennant():
    wire_loop(brass, 0.443, -0.36, 0, 0.086, 0.116, 0.022)
    for k in (-1, 1):
        folds = []
        for i in range(17):
            t = i / 16
            x = 0.444 + 0.081 * sin(t * 7) + k * (0.025 + t * 0.078)
            y = -0.447 - t * (1.15 + 0.176 * k)
            z = 0.061 * cos(9 * t) + k * 0.034
            w = (0.042 + 0.023 * sin(t * 5)) * (1 - t**6 * 0.982)
            folds.append(
                [
                    (x + a * w, y, z + b * 0.008 + a * 0.027 * cos(t * 8))
                    for a, b in [(-1, 0), (0, 1.7), (1, 0), (0, -0.8)]
                ]
            )
        surface(plum, folds)
        tube(bronze, [row[1 + k] for row in folds], 0.004, 5)


def axe(idx):
    m, rim, stud = [
        (iron, steel, violet),
        (black, steel, red),
        (iron, steel, brass),
        (coal, copper, hot),
    ][idx]
    hilt(-0.169, 1.002, m, brass if idx == 2 else rim, 0.022)
    for j in range(7):
        y = 0.189 + 0.097 * j
        if idx == 0:
            for a in circle(4):
                tube(
                    steel,
                    [
                        (
                            0.024 * cos(a + 0.25 * i),
                            y + 0.01 * i,
                            0.024 * sin(a + 0.25 * i),
                        )
                        for i in range(11)
                    ],
                    0.0037,
                    5,
                )
        elif idx == 1:
            for a in circle(5):
                tube(
                    iron,
                    [
                        (0.023 * cos(a), y, 0.023 * sin(a)),
                        (0.057 * cos(a), y + 0.052, 0.057 * sin(a)),
                    ],
                    [0.017, 0.001],
                    6,
                )
        elif idx == 3:
            tube(leather, [(0, y - 0.029, 0), (0, y + 0.045, 0)], 0.026, 9)
        tube(
            iron if idx == 2 else bronze,
            [(0, y - 0.022, 0), (0, y, 0), (0, y + 0.023, 0)],
            [0.023, 0.033, 0.023],
            10,
        )
        tube(rim, [(0, y, 0), (0, y + 0.007, 0)], 0.032, 10)
    for s in (-1, 1):
        with local(0, 0.81, 0, 0.341, flip=s):
            if s < 0 and idx >= 2:
                if idx == 2:
                    plate(
                        bronze,
                        [(0, 0.36), (0.46, 0.29), (0.49, -0.164), (0, -0.22)],
                        0,
                        0.154,
                    )
                    for j in (-1, 0, 1):
                        leaf(
                            steel,
                            (0.42, 0.065 + j * 0.14),
                            (0.78, 0.065 + j * 0.176),
                            0.104,
                            0,
                            0.9,
                        )
                else:
                    wire(
                        ivory,
                        [(0, 0.21), (0.43, 0.47), (0.79, 0.42), (0.91, -0.29)],
                        0,
                        [0.215, 0.146, 0.117, 0.012],
                        10,
                    )
                    for j in range(3):
                        leaf(
                            gold,
                            (0.1 + 0.14 * j, 0.27),
                            (0.24 + 0.14 * j, 0.62),
                            0.09,
                            0,
                        )
                continue
            ps = [
                [
                    (0, 0.24),
                    (0.32, 0.23),
                    (0.79, 0.64),
                    (0.93, 0.51),
                    (1, 0.19),
                    (0.96, -0.3),
                    (0.75, -0.79),
                    (0.69, -0.39),
                    (0.35, -0.18),
                    (0, -0.18),
                ],
                [
                    (0, 0.25),
                    (0.44, 0.16),
                    (0.72, 0.31),
                    (0.73, 0.62),
                    (0.96, 0.27),
                    (1, -0.14),
                    (0.84, -0.64),
                    (0.52, -0.83),
                    (0.58, -0.39),
                    (0.35, -0.19),
                    (0, -0.21),
                ],
                [
                    (0, 0.34),
                    (0.31, 0.43),
                    (0.49, 0.53),
                    (0.43, 0.71),
                    (0.8, 0.49),
                    (0.99, 0.16),
                    (0.91, -0.38),
                    (0.65, -0.69),
                    (0.35, -0.81),
                    (0.45, -0.58),
                    (0.38, -0.24),
                    (0, -0.28),
                ],
                [
                    (0, 0.21),
                    (0.37, 0.32),
                    (0.47, 0.67),
                    (0.6, 0.41),
                    (0.84, 0.24),
                    (0.96, -0.05),
                    (0.91, -0.48),
                    (0.67, -0.84),
                    (0.29, -0.98),
                    (0.47, -0.61),
                    (0.27, -0.28),
                    (0, -0.16),
                ],
            ][idx]
            plate(edge if idx != 3 else gold, ps, 0, 0.073, 0.79)
            for f in (-1, 1):
                with local(back=f):
                    plate(m, scale2(ps, 0.86), 0.063, 0.043, 0.93)
                    outline(rim, scale2(ps, 0.811), 0.111, 0.016)
                    if idx == 0:
                        for i in range(6):
                            feather(
                                steel,
                                0.19,
                                0.062,
                                0.741 + i * 0.021,
                                -0.51 + i * 0.176,
                                0.083,
                                0.118,
                            )
                        wire(
                            bright,
                            [(0.29, 0.015), (0.33, -0.42), (0.57, -0.39)],
                            0.13,
                            [0.046, 0.036, 0.006],
                        )
                    elif idx == 1:
                        for j in range(3):
                            leaf(
                                red,
                                (0.22, -0.056 + j * 0.044),
                                (0.77, -0.32 + j * 0.169),
                                0.048,
                                0.119,
                            )
                        scroll(steel, 0.576, -0.043, 0.163, 0.136, 0, s)
                    elif idx == 2:
                        for i in range(5):
                            leaf(
                                brass,
                                (0.25, 0),
                                (0.54 + 0.2 * sin(i * 0.81), -0.46 + 0.19 * i),
                                0.074,
                                0.12,
                            )
                    else:
                        with local(0.497, -0.146, 0.116):
                            fire_cracks(0.264, 0.372, 0, 3)
                        for j in range(3):
                            leaf(
                                iron,
                                (0.51 - j * 0.18, 0.28),
                                (0.56 - j * 0.13, 0.68 - j * 0.071),
                                0.092,
                                0.07,
                            )
            if idx == 0:
                pennant()
    for f in (-1, 1):
        with local(0, 0.81, f * 0.044, 0.149, back=f):
            if idx == 0:
                for s in (-1, 1):
                    for j in range(5):
                        feather(
                            steel,
                            s * 0.19,
                            0.483 - j * 0.118,
                            s * (1.106 - 0.096 * j),
                            0.354 - 0.321 * j,
                            0.141,
                            0.161,
                        )
                    leaf(edge, (s * 0.119, -0.237), (s * 0.307, -1.074), 0.124, 0.068)
                ball(edge, 0.054, 0.992, 0.147, 0.289, 0.227, 0.217)
                bead(coal, (0.142, 1.032, 0.349), 0.052)
                wire(
                    brass,
                    [(0.192, 1.023), (0.549, 1.058), (0.552, 0.867)],
                    0.26,
                    [0.121, 0.068, 0.006],
                )
                gem(0, 0, 0.179, 0.497, [black, plum, violet, pearl], 1.18)
                wire(
                    edge,
                    [(0, 0.47), (-0.38, 1.03), (0.35, 1.06), (0.41, 0.68)],
                    0.095,
                    [0.25, 0.224, 0.165, 0.012],
                )
            if idx == 1:
                skull()
            if idx == 2:
                cog(brass, 12, 1, 0)
            if idx == 3:
                gem(0, 0, 0.04, 0.48, fire, 1.12)
                rays(bronze, 7, 0.47, 0.86, 0.131, 0.104)


def staff(idx):
    trim = [gold, frost, bright][idx]
    m = [ivory, night, gold][idx]
    hilt(-1.259, 0.398, m, trim)
    for j in range(6):
        y = -1.195 + j * 0.17
        tube(
            trim,
            [(0, y - 0.012, 0), (0, y, 0), (0, y + 0.016, 0)],
            [0.021, 0.031, 0.021],
            10,
        )
    if idx == 0:
        with local(0, 0.554, 0, 0.207):
            bell()
            for s in (-1, 1):
                wire(
                    gold,
                    [(0, -0.8), (s * 0.9, -0.05), (s * 0.5, 1.05), (s * 0.07, 0.67)],
                    -0.075,
                    [0.13, 0.061, 0.079, 0.023],
                )
                wire(
                    gold,
                    [(0, 0.59), (s * 0.37, 0.31), (s * 0.57, 0.93)],
                    0,
                    [0.101, 0.069, 0.021],
                )
            with local(0, 0.19, -0.183, 1.1):
                wings(pearl, 1.42, 1.13)
            for f in (-1, 1):
                with local(0, 0.796, f * 0.049, 0.33, back=f):
                    rays(gold, 4, 0, 1.15, 0.282, 0.02)
                    gem(0, 0, 0.13, 0.376, silvers)
    elif idx == 1:
        with local(0, 0.552, 0, 0.24):
            ball(ice, 0, 0.04, 0, 0.312, 0.312, 0.312)
            for j in range(3):
                with local(angle=tau * j / 3):
                    for x, m in [(0, frost), (0.112, edge)]:
                        wire(
                            m,
                            [
                                (-0.07 + x, -0.36),
                                (0.88, -0.24),
                                (0.89, 0.64),
                                (-0.21 + x, 0.95),
                            ],
                            0,
                            [0.076, 0.246, 0.066, 0.007],
                        )
                    for f in (-1, 1):
                        wire(
                            bright,
                            [(0.17, -0.41), (0.84, 0.01), (0.69, 0.66), (0.07, 0.82)],
                            0.115 * f,
                            [0.034, 0.036, 0.023, 0.005],
                        )
            for f in (-1, 1):
                gem(0, 0.03, 0.295 * f, 0.167, blues)
    else:
        for i in range(8):
            y = 0.159 + 0.063 * i
            for s in [-1, 1]:
                a = 0.064 + 0.016 * (i % 3)
                wire(
                    gold,
                    [(0, y), (s * a, y + 0.037), (s * a, y + 0.167)],
                    0,
                    [0.018, 0.012, 0.001],
                )
                leaf(
                    bright,
                    (s * 0.014, y + 0.026),
                    (s * a * 1.52, y + 0.094),
                    0.024,
                    0.008,
                )
        ball(opal, 0, 0.615, 0, 0.119, 0.13, 0.119, 24)
        for a in circle(7):
            x, z = 0.142 * sin(a), 0.142 * cos(a)
            arc(
                gold,
                [
                    (0, 0.323, 0),
                    (x, 0.54, z),
                    (x * 1.21, 0.658, z * 1.21),
                    (x * 0.59, 0.792, z * 0.59),
                ],
                [0.026, 0.03, 0.013, 0.002],
            )
            bead(pearl, (x, 0.589, z), 0.014)


def bow(idx):
    m, trim = [(pine, gold), (night, edge), (gold, bright), (iron, copper)][idx]
    hilt(-0.137, 0.137, m, trim, 0.019)
    reach = [0.764, 0.744, 0.789, 0.747][idx]
    dx = [-0.181, -0.22, -0.229, -0.205][idx]
    tube(edge if idx != 3 else amber, [(dx, -reach, 0), (dx, reach, 0)], 0.00172, 6)
    for s in [-1, 1]:
        pts = [
            (0, 0.101),
            (0.04, 0.152),
            (0.041, 0.236),
            (0.014, 0.336),
            (-0.035, 0.436),
            (dx * 0.62, 0.552),
            (dx * 1.12, 0.674),
            (dx * 1.14, reach - 0.033),
            (dx, reach),
        ]
        if idx == 0:
            pts[1:4] = [(0.016, 0.154), (0.026, 0.201), (-0.006, 0.33)]
        if idx == 1:
            pts[1:4] = [(0.064, 0.143), (0.093, 0.235), (0.061, 0.337)]
        if idx == 3:
            pts[1:4] = [(0.06, 0.139), (0.113, 0.241), (0.059, 0.357)]
        pts = [(x, y * s) for x, y in pts]
        tube(
            m,
            [(x, y, 0) for x, y in pts],
            [0.02, 0.036, 0.034, 0.028, 0.022, 0.017, 0.013, 0.014, 0.006],
            10,
        )
        for f in [-1, 1]:
            tube(
                trim,
                [
                    (x, y, f * z)
                    for (x, y), z in zip(
                        pts,
                        [0.018, 0.035, 0.034, 0.027, 0.02, 0.016, 0.012, 0.013, 0.006],
                    )
                ],
                0.0042,
                6,
            )
            for j in range(1, 6):
                x, y = pts[j]
                u, v = pts[j + 1]
                leaf(trim, (x, y), (u + 0.038, v), 0.018, 0.022 * f)
                if idx == 1:
                    leaf(frost, (x, y), (u + 0.097, v), 0.031, 0.006 * f, 0.7)
                    leaf(ice, (x, y), (u - 0.045, v), 0.021, 0.009 * f)
                if idx == 3:
                    leaf(coal, (x, y), (u + 0.075, v), 0.047, 0.015 * f)
                    wire(
                        hot,
                        [(x, y), (x + 0.053, (y + v) / 2), (u, v)],
                        0.034 * f,
                        [0.009, 0.004, 0.001],
                    )
            x, y = pts[2]
            if idx == 2:
                with local(x, y, f * 0.038, 0.103, back=f):
                    rays(gold, 12, 0.295, 1.28, 0.116, 0.02)
                    ball(amber, 0, 0, 0.16, 0.506, 0.506, 0.35)
                    wire_loop(bright, 0, 0, 0.153, 0.56, 0.56, 0.071)
            else:
                with local(x, y, f * 0.041, 0.076, back=f):
                    gem(0, 0, 0, 0.48, [greens, blues, greens, fire][idx], 1.22)
        if idx == 0:
            with local(-0.169, s * 0.648, 0, 0.066):
                for f in (-1, 1):
                    with local(z=f * 0.194, back=f):
                        gem(0, 0, 0, 0.29, greens, 1.49)
            # A silver stag leaps out of the upper limb. Keep the string side open.
            for f in (-1, 1):
                for i in (2, 3, 4, 5):
                    x, y = pts[i]
                    leaf(bronze, (x, y), (x + 0.062, y + 0.078 * s), 0.016, f * 0.011)
                    leaf(gold, (x, y), (x - 0.046, y + 0.057 * s), 0.01, f * 0.009)
            if s > 0:
                with local(0.076, 0.284, 0, 0.15, angle=-0.104):
                    ball(edge, 0, 0, 0, 0.303, 0.509, 0.25)
                    ball(steel, -0.022, -0.337, 0, 0.281, 0.274, 0.197)
                    arc(
                        edge,
                        [(0, 0.04, 0), (0.09, 0.421, 0), (-0.081, 0.865, 0)],
                        [0.245, 0.203, 0.121],
                    )
                    ball(edge, -0.053, 0.793, 0, 0.224, 0.247, 0.165)
                    ball(edge, 0.164, 0.775, 0, 0.251, 0.116, 0.13)
                    bead(iron, (0.382, 0.781, 0), 0.059)
                    leaf(edge, (-0.114, -0.328), (-0.403, -0.522), 0.107, 0)
                    for f in (-1, 1):
                        bead(coal, (0.022, 0.853, 0.152 * f), 0.034)
                        leaf(steel, (-0.092, 0.798), (-0.411, 1.052), 0.076, 0.103 * f)
                        arc(
                            edge,
                            [
                                (0.069, 0.23, f * 0.119),
                                (0.474, 0.424 + 0.08 * f, f * 0.136),
                                (0.642, 0.148 + 0.128 * f, f * 0.16),
                            ],
                            [0.095, 0.056, 0.031],
                        )
                        arc(
                            steel,
                            [
                                (0, -0.268, f * 0.124),
                                (0.107, -0.542, f * 0.168),
                                (-0.321, -0.917 + 0.203 * f, f * 0.155),
                            ],
                            [0.113, 0.065, 0.016],
                        )
                        arc(
                            brass,
                            [
                                (-0.07, 0.927, 0),
                                (-0.21, 1.41, 0.481 * f),
                                (-0.558, 1.72, 0.639 * f),
                                (-0.887, 1.79, 0.627 * f),
                            ],
                            [0.058, 0.046, 0.026, 0.004],
                        )
                        for j in range(3):
                            arc(
                                gold,
                                [
                                    (
                                        -0.147 - j * 0.212,
                                        1.278 + j * 0.186,
                                        (0.354 + 0.127 * j) * f,
                                    ),
                                    (0.161 - j * 0.264, 1.52 + j * 0.152, 0.516 * f),
                                    (0.132 - j * 0.231, 1.733 + j * 0.147, 0.48 * f),
                                ],
                                [0.037, 0.028, 0.004],
                            )
        bead(trim, (dx, s * reach, 0), 0.014)


def ring(idx):
    base, trim, field = [
        (iron, edge, wine),
        (gold, bright, night),
        (gold, bright, green),
        (bronze, brass, black),
        (iron, brass, wine),
    ][idx]

    def band(a, t, extra=0):
        weight = ((1 + cos(a)) * 0.5) ** 4
        r = 0.812 + 0.143 * weight + 0.047 * (1 - t * t) + extra
        return (sin(a) * r, t * (0.15 + 0.27 * weight), cos(a) * r)

    rows = []
    for a in circle(64):
        strip = [band(a, t) for t in [-1, -0.77, 0, 0.77, 1]]
        strip.extend(
            [(0.704 * sin(a), strip[-1][1] * t, 0.704 * cos(a)) for t in [0.92, -0.92]]
        )
        rows.append(strip)
    surface(base, rows, True, True)
    for s in (-1, 1):
        # Distinct shoulder settings stay clear of the common finger bore.
        if idx in (0, 4):
            for i in range(5):
                a = s * (0.619 + i * 0.208)
                tube(
                    iron,
                    [
                        band(a, 0),
                        band(a, 0.083, 0.101),
                        band(a + 0.099 * s, 0.4, 0.233 if idx == 4 else 0.159),
                    ],
                    [0.087, 0.069, 0.004],
                    7,
                )
        if idx == 2:
            for t in (-1, 1):
                for i in range(5):
                    a = s * (0.697 + i * 0.236)
                    tube(
                        gold,
                        [
                            band(a, 0, 0.052),
                            band(a + 0.127 * s, 0.495 * t, 0.059),
                            band(a + 0.251 * s, 0.626 * t, 0.031),
                        ],
                        [0.01, 0.065, 0.003],
                        6,
                    )
        if idx == 3:
            for i in range(4):
                a = s * (0.651 + i * 0.231)
                tube(bronze, [band(a, t, 0.03) for t in [-0.92, 0, 0.92]], 0.049, 6)
                bead(copper, band(a, 0, 0.079), 0.044)
        for t, r in [(1, 0.035), (0.74, 0.017)]:
            tube(trim, [band(a, t * s) for a in circle(56)], r, 6, True)
        for i in range(10):
            a = s * (0.57 + i * 0.246)
            tube(
                trim,
                [
                    band(a + s * 0.14 * t, 0.68 * (1 - 2 * t), 0.021)
                    for t in (0, 0.25, 0.5, 0.75, 1)
                ],
                [0.008, 0.025, 0.023, 0.014, 0.003],
                5,
            )
            bead(trim, band(a, 0, 0.019), 0.023)
        arc(
            trim,
            [(s * 0.726, 0, 0.52), (s * 0.7, 0.04, 1.083), (s * 0.36, 0.42, 0.974)],
            [0.079, 0.146, 0.069],
        )
        with local(s * 0.631, 0, 0.808, 0.133):
            gem(0, 0, 0.11, 0.73, [reds, blues, greens, fire, reds][idx], 1.27)
    ps = [
        oval(0.552, 0.517, 8),
        [
            (-0.58, 0.255),
            (0, 0.578),
            (0.58, 0.255),
            (0.515, -0.313),
            (0, -0.477),
            (-0.515, -0.313),
        ],
        oval(0.581, 0.483, 24),
        [
            (-0.574, 0.334),
            (-0.308, 0.49),
            (0.311, 0.49),
            (0.574, 0.334),
            (0.55, -0.334),
            (0.313, -0.494),
            (-0.31, -0.494),
            (-0.55, -0.334),
        ],
        [
            (-0.576, 0.12),
            (-0.485, 0.376),
            (0, 0.486),
            (0.485, 0.376),
            (0.576, 0.12),
            (0.483, -0.334),
            (0, -0.473),
            (-0.483, -0.334),
        ],
    ][idx]
    plate(base, ps, 0.992, 0.136)
    plate(field, scale2(ps, 0.905), 1.102, 0.06)
    outline(trim, ps, 1.067, 0.032)
    outline(trim, scale2(ps, 0.861), 1.154, 0.019)
    with local(z=1.168, scale=0.525):
        if idx == 0:
            with local(scale=0.904):
                skull()
        if idx == 1:
            for x, h in [(-0.44, 0.14), (0.42, 0.201), (0, 0.564)]:
                plate(
                    frost,
                    [(x - 0.434, -0.236), (x, h), (x + 0.406, -0.236)],
                    0.056,
                    0.065,
                )
                plate(
                    pearl,
                    [
                        (x - 0.251, h - 0.43),
                        (x, h),
                        (x + 0.2, h - 0.37),
                        (x + 0.042, h - 0.252),
                    ],
                    0.151,
                    0.03,
                )
                leaf(edge, (x, h - 0.05), (x - 0.065, -0.217), 0.029, 0.2)
            for y in [-0.34, -0.481]:
                wire(
                    bright,
                    [(-0.493, y), (0, y - 0.103), (0.47, y)],
                    0.13,
                    [0.016, 0.057, 0.01],
                )
        if idx == 2:
            ball(gold, -0.203, -0.106, 0.084, 0.423, 0.271, 0.199)
            ball(bright, 0.217, 0.022, 0.15, 0.224, 0.201, 0.166)
            bead(coal, (0.292, 0.093, 0.316), 0.035)
            bead(pearl, (-0.624, -0.02, 0.148), 0.104)
            for i in range(2):
                leaf(
                    bright,
                    (0.18, 0.106),
                    (-0.236 - 0.221 * i, 0.602 - 0.23 * i),
                    0.087,
                    0.17,
                )
                leaf(gold, (0.026, -0.197), (0.695, -0.16 - 0.129 * i), 0.068, 0.13)
                leaf(bright, (-0.477, -0.194), (-0.707, -0.416 + 0.07 * i), 0.073, 0.16)
            ball(gold, -0.207, -0.166, 0.216, 0.224, 0.196, 0.137)
            for s in (-1, 1):
                wire(
                    bright,
                    [(s * 0.706, 0.259), (s * 0.667, 0.533), (s * 0.235, 0.638)],
                    0.049,
                    [0.027, 0.058, 0.005],
                )
        if idx == 3:
            with local(angle=0.43):
                plate(
                    brass,
                    [(-0.554, 0.523), (0.51, 0.523), (0.526, 0.132), (-0.54, 0.132)],
                    0.118,
                    0.128,
                    0.86,
                )
                plate(
                    gold,
                    [(-0.113, 0.2), (-0.094, -0.59), (0.107, -0.59), (0.121, 0.2)],
                    0.052,
                    0.069,
                )
                rays(bronze, 12, 0.182, 0.705, 0.082, 0.026)
                for i in range(4):
                    wire(
                        copper,
                        [(-0.105, -0.051 - 0.119 * i), (0.106, -0.119 - 0.119 * i)],
                        0.132,
                        [0.023, 0.022],
                    )
                for x in (-0.406, 0.371):
                    outline(bright, [(x, 0.18), (x, 0.48)], 0.235, 0.028, 5, False)
            for s in (-1, 1):
                bead(bright, (s * 0.692, 0.221, 0.067), 0.051)
                leaf(copper, (s * 0.6, -0.41), (s * 0.21, -0.605), 0.083, 0.116)
        if idx == 4:
            for s in (-1, 1):
                for i in range(3):
                    x = s * (0.17 + 0.28 * i)
                    y = 0.408 - 0.09 * i
                    wire(
                        ivory,
                        [(x, y), (x * 0.88, 0.06), (x * 1.12, -0.38 + 0.104 * i)],
                        0.142,
                        [0.139, 0.102, 0.008],
                        9,
                    )
                    leaf(
                        steel,
                        (x, 0.39 - 0.079 * i),
                        (x * 1.26, 0.726 - 0.114 * i),
                        0.12,
                        0.03,
                    )
                wire(
                    gold,
                    [(0, -0.64), (s * 0.37, -0.567), (s * 0.712, -0.341)],
                    0.1,
                    [0.045, 0.074, 0.01],
                )


def pendant(idx):
    links()
    trim, base, field = [
        (bright, gold, wine),
        (edge, iron, black),
        (brass, frost, night),
        (bright, gold, pearl),
        (steel, iron, steel),
        (copper, iron, coal),
    ][idx]
    # The same two chain endpoints meet the live links on a moving torso.
    wire_loop(trim, 0, 0.782, 0, 0.119, 0.209, 0.041)
    wire_loop(base, 0, 0.77, 0, 0.071, 0.174, 0.022)
    tube(base, [(0, 0.52, 0), (0, 0.734, 0)], [0.106, 0.068])
    if idx == 2:
        ps = [
            (
                0.822 * sin(a) ** 3,
                0.051 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))
                + 0.034,
            )
            for a in circle(48)
        ]
    elif idx == 0:
        ps = [(0.541 * cos(a), 0.634 * sin(a) - 0.045) for a in circle(28)]
    else:
        ps = oval(0.805, n=[36, 32, 36, 12, 48, 8][idx])
    plate(base, ps, 0, 0.135, 0.91)
    plate(field, scale2(ps, 0.846), 0.107, 0.043, 0.945)
    for f in (-1, 1):
        outline(trim, scale2(ps, 0.916), 0.122 * f, 0.028)
        outline(base, ps, 0.043 * f, 0.023)
    with local(z=-0.149, back=-1):
        rays(trim, idx + 5, 0.106, 0.431, 0.046, 0.006, 0.42)
        wire_loop(trim, 0, 0, 0.013, 0.235, 0.235, 0.019)
        bead(field, (0, 0, 0.006), 0.115)
    if idx != 2:
        rivets(trim, 0.681 if idx else 0.46, 0.681 if idx else 0.528, 0.148, 0.019, 28)
    with local(z=0.151):
        if idx == 0:
            for s in (-1, 1):
                for i in range(8):
                    t = i / 7
                    x = 0.321 + 0.724 * cos(t * 1.41)
                    y = -0.301 + 1.12 * t
                    feather(
                        copper, s * 0.123, 0.014, s * x, y, 0.134, 0.076 + t * 0.063
                    )
                    feather(
                        gold, s * 0.101, 0.023, s * (x - 0.052), y + 0.138, 0.094, 0.185
                    )
                    leaf(
                        ember,
                        (s * 0.133, 0.021),
                        (s * (x - 0.167), y + 0.058),
                        0.047,
                        0.203,
                    )
                gem(s * 0.526, -0.312, 0.051, 0.081, fire)
                wire(
                    gold,
                    [(s * 0.127, -0.34), (s * 0.781, -0.596), (s * 0.809, 0.074)],
                    0.061,
                    [0.047, 0.033, 0.016],
                )
            ball(gold, 0, 0.132, 0.231, 0.188, 0.226, 0.122)
            wire(
                bright,
                [(0, 0.126), (-0.097, 0.363), (0.072, 0.55), (0.254, 0.533)],
                0.277,
                [0.14, 0.093, 0.083, 0.008],
            )
            for i in range(3):
                leaf(bright, (0.042, 0.502), (-0.316, 0.371 + 0.124 * i), 0.045, 0.289)
            bead(coal, (0.073, 0.554, 0.355), 0.021)
            for s in (-1, 1):
                for j in range(3):
                    leaf(
                        bright,
                        (0, 0.24 - j * 0.086),
                        (s * 0.16, 0.091 - j * 0.084),
                        0.048,
                        0.334,
                    )
            gem(0, -0.357, 0.227, 0.216, fire, 1.44, 0.18)
            for s in (-1, 1):
                for i in range(3):
                    leaf(
                        bright,
                        (s * 0.194, -0.167),
                        (s * (0.53 - 0.109 * i), -0.573 - 0.133 * i),
                        0.079,
                        0.064,
                    )
        if idx == 1:
            for s in (-1, 1):
                scroll(wine, s * 0.388, 0.257, 0.038, 0.193, 0.18, s)
                leaf(steel, (s * 0.499, -0.02), (s * 0.229, -0.55), 0.037, 0.057)
            ball(iron, -0.098, 0.159, 0.119, 0.334, 0.267, 0.127)
            plate(
                iron,
                [
                    (-0.392, 0.239),
                    (0.146, 0.12),
                    (0.092, -0.302),
                    (-0.162, -0.488),
                    (-0.51, -0.283),
                ],
                0.12,
                0.102,
            )
            wire(
                steel,
                [(0.063, 0.249), (0.507, 0.303), (0.562, -0.114)],
                0.182,
                [0.149, 0.093, 0.008],
            )
            for i in range(6):
                feather(
                    iron,
                    -0.383 + i * 0.081,
                    0.107,
                    -0.564 + i * 0.104,
                    -0.331 - 0.17 * sin(i * 0.58),
                    0.067,
                    0.211,
                )
            wire(
                edge,
                [(-0.399, 0.24), (-0.061, 0.509), (0.192, 0.302)],
                0.212,
                [0.015, 0.057, 0.004],
            )
            gem(0.054, 0.211, 0.242, 0.062, reds)
            for s in (-1, 1):
                gem(0, s * 0.715, 0.004, 0.098, reds, 1.35)
        if idx == 2:
            for k, f in enumerate((0.821, 0.59, 0.31)):
                plate([frost, ice, opal][k], scale2(ps, f), 0.079 * k, 0.062, 0.7)
            outline(bright, scale2(ps, 0.814), 0.056, 0.021)
            for s in (-1, 1):
                for a in (0.6, 1.17, 1.63, 2.1, 2.56):
                    x, y = ps[round(a * 48 / tau)]
                    leaf(
                        pearl,
                        (s * x * 0.3, y * 0.3),
                        (s * x * 0.8, y * 0.8),
                        0.049,
                        0.135,
                    )
                bead(opal, (s * 0.32, 0.249, 0.129), 0.092)
        if idx == 3:
            for s in (-1, 1):
                for j in (0, 1):
                    end = (s * (0.593 - 0.054 * j), 0.353 - 0.416 * j)
                    leaf(opal, (0, 0.032), end, 0.13, 0.073)
                    wire(
                        gold,
                        [(s * 0.071, 0.03), (s * 0.529, 0.628 - 0.627 * j), end],
                        0.13,
                        [0.018, 0.032, 0.016],
                    )
                    leaf(
                        bright,
                        (s * 0.066, -0.017),
                        (s * 0.419, -0.348 + 0.097 * j),
                        0.024,
                        0.11,
                    )
                wire(
                    gold,
                    [(0, 0.172), (s * 0.088, 0.461), (s * 0.229, 0.37)],
                    0.106,
                    [0.021, 0.021, 0.009],
                )
            ball(black, 0, -0.167, 0.134, 0.14, 0.269, 0.132)
            for y in (-0.284, -0.162, -0.053):
                tube(
                    gold,
                    [(0, y - 0.023, 0.132), (0, y + 0.016, 0.132)],
                    0.145 - abs(y + 0.14) * 0.126,
                    12,
                )
            bead(bright, (0, 0.081, 0.162), 0.151)
            bead(black, (0, 0.254, 0.123), 0.086)
            gem(0, -0.644, 0.018, 0.087, greens)
        if idx == 4:
            plate(iron, oval(0.607, n=40), 0.01, 0.021)
            plate(
                edge,
                [
                    (-0.43, -0.397),
                    (-0.18, -0.21),
                    (-0.18, 0.161),
                    (0.189, 0.162),
                    (0.2, -0.228),
                    (0.434, -0.42),
                    (0, -0.54),
                ],
                0.046,
                0.065,
            )
            ball(steel, 0, 0.137, 0.077, 0.291, 0.342, 0.108)
            leaf(edge, (0.149, 0.206), (0.426, 0.061), 0.086, 0.16)
            bead(black, (0.151, 0.131, 0.189), 0.033)
            ball(steel, 0.166, 0.004, 0.137, 0.116, 0.101, 0.079)
            for s in (-1, 1):
                wire(
                    edge,
                    [(0.212, -0.014), (0.102, -0.043), (0.073 + s * 0.213, -0.247)],
                    0.251,
                    [0.048, 0.073, 0.019],
                )
            for i in range(6):
                leaf(
                    edge,
                    (-0.25 + i * 0.098, 0.029),
                    (-0.08 + i * 0.073, -0.421 - 0.073 * sin(i)),
                    0.08,
                    0.156,
                )
            plate(
                steel,
                [
                    (-0.405, 0.137),
                    (-0.289, 0.404),
                    (0.101, 0.537),
                    (0.378, 0.273),
                    (0.081, 0.277),
                    (-0.115, 0.141),
                ],
                0.183,
                0.061,
            )
            wire(
                edge,
                [(-0.39, 0.133), (-0.003, 0.382), (0.419, 0.239)],
                0.24,
                [0.02, 0.073, 0.014],
            )
            bead(brass, (-0.208, 0.219, 0.246), 0.065)
            for i in range(5):
                wire(
                    steel,
                    [
                        (-0.281 + 0.094 * i, -0.041),
                        (-0.142 + 0.14 * i, -0.142),
                        (-0.117 + 0.081 * i, -0.414 - 0.072 * sin(i)),
                    ],
                    0.231,
                    [0.034, 0.052, 0.009],
                )
            for i in range(7):
                x = -0.261 + 0.086 * i
                bead(bronze, (x, 0.254 - 0.081 * (x / 0.29) ** 2, 0.294), 0.024)
            for a in circle(23):
                leaf(
                    edge,
                    (0.514 * cos(a), 0.514 * sin(a)),
                    (0.581 * cos(a + 0.028), 0.581 * sin(a + 0.028)),
                    0.017,
                    0.043,
                )
        if idx == 5:
            fire_cracks(0.647, 0.647, 0.008, 2)
            for a in circle(8):
                leaf(
                    copper,
                    (0.596 * cos(a), 0.596 * sin(a)),
                    (0.888 * cos(a), 0.888 * sin(a)),
                    0.067,
                    0.013,
                )
            gem(0, 0, 0.026, 0.067, fire)


def build(key):
    kind, idx = plans[key]
    kind(idx)
    seal("heirloom-" + str(key).zfill(2))


plans = [
    (staff, 0),
    (bow, 0),
    (axe, 0),
    (shield, 0),
    (pendant, 0),
    (ring, 0),
    (sword, 0),
    (pendant, 1),
    (shield, 1),
    (axe, 1),
    (ring, 1),
    (bow, 1),
    (pendant, 2),
    (shield, 2),
    (staff, 1),
    (ring, 2),
    (sword, 1),
    (pendant, 3),
    (bow, 2),
    (staff, 2),
    (ring, 3),
    (shield, 3),
    (pendant, 4),
    (axe, 2),
    (sword, 2),
    (ring, 4),
    (shield, 4),
    (pendant, 5),
    (bow, 3),
    (axe, 3),
]

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    for key in map(int, args or range(len(plans))):
        build(key)
    if not args:
        (root / ".cache").mkdir(exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(root / ".cache" / "heirlooms.blend"))
