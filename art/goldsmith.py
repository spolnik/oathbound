"""Six cold-worked casts. Same finger bore and bail sockets as the hoard."""

import sys
from pathlib import Path
from math import sin, cos, pi

sys.path.insert(0, str(Path(__file__).parent))
from hoard import (
    metal,
    surface,
    tube,
    arc,
    bead,
    circle,
    jewel,
    seal,
    gold,
    bright,
    bronze,
    black,
    steel,
    edge,
    links,
)


def stones(name, colors):
    return [
        metal(name + str(i), c, 0.12, 0.46, 0.095 + i * 0.146)
        for i, c in enumerate(colors)
    ]


green = stones(
    "Beryl",
    [(0.002, 0.049, 0.034), (0.003, 0.22, 0.11), (0.007, 0.58, 0.24), (0.2, 1, 0.54)],
)
blue = stones(
    "Sapphire",
    [(0.003, 0.009, 0.088), (0.008, 0.082, 0.55), (0.018, 0.36, 0.95), (0.27, 0.84, 1)],
)
amber = stones(
    "Amber",
    [(0.188, 0.027, 0.001), (0.71, 0.118, 0.004), (0.95, 0.44, 0.006), (1, 0.89, 0.26)],
)
violet = stones(
    "Amethyst",
    [(0.044, 0.002, 0.088), (0.25, 0.005, 0.54), (0.55, 0.074, 0.99), (0.91, 0.42, 1)],
)
jade = metal("Malachite", (0.008, 0.115, 0.065), 0.22, 0.47)
enamel = metal("Indigo", (0.008, 0.018, 0.081), 0.23, 0.52)
wine = metal("Mulberry", (0.091, 0.009, 0.055), 0.21, 0.47)


def band(m, trim, w, n):
    def point(a, y, d):
        return (sin(a) * d, y, cos(a) * d)

    surface(
        m,
        [
            [
                point(a, y * w, r)
                for y, r in [
                    (-0.93, 0.704),
                    (-1, 0.74),
                    (-1, 0.82),
                    (-0.78, 0.86),
                    (0, 0.875),
                    (0.78, 0.86),
                    (1, 0.82),
                    (1, 0.74),
                    (0.93, 0.704),
                ]
            ]
            for a in circle(80)
        ],
        True,
        True,
    )
    for s in [-1, 1]:
        tube(trim, [point(a, s * w * 0.96, 0.844) for a in circle(80)], 0.027, 7, True)
        tube(trim, [point(a, s * w * 0.99, 0.724) for a in circle(80)], 0.013, 6, True)
        tube(
            trim,
            [
                point(a, s * w * 0.61 * cos(n * a), 0.878 + 0.009 * s * sin(n * a))
                for a in circle(16 * n)
            ],
            0.019,
            7,
            True,
        )
    for a in circle(2 * n):
        bead(trim, point(a, 0, 0.886), 0.026)


def rays(x, y, z, n, r, h, m, t, slant=0):
    for i, a in enumerate(circle(n)):
        tip = h * (0.77 if i % 2 else 1)

        def p(d, k, f):
            return (x + cos(a) * d - sin(a) * k, y + sin(a) * d + cos(a) * k, z + f)

        arc(
            m,
            [p(r, 0, 0), p(r + tip * 0.36, 0, 0.028), p(r + tip, slant, -0.042)],
            [t * 0.46, t, 0.002],
            6,
            8,
        )
        arc(
            bright,
            [p(r, 0, 0.036), p(r + tip * 0.36, 0, t), p(r + tip, slant, -0.042)],
            [0.016, 0.021, 0.001],
            5,
            8,
        )
        bead(bright, p(r + 0.025, 0, 0.047), 0.021)


def loop(m, x, y, z, w, h, r):
    tube(m, [(x + w * cos(a), y + h * sin(a), z) for a in circle(48)], r, 8, True)


def snake():
    band(jade, gold, 0.128, 9)
    for s in [-1, 1]:
        spine = [
            (s * 0.74, 0, 0.42),
            (s * 0.56, s * 0.57, 0.8),
            (-s * 0.41, s * 0.44, 1),
            (-s * 0.27, s * 0.225, 1.08),
        ]
        arc(bronze, spine, [0.078, 0.135, 0.102, 0.069])
        for k in [-1, 0, 1]:
            arc(
                gold if k else bright,
                [(x, y + k * 0.057, z + 0.063) for x, y, z in spine],
                [0.022, 0.032, 0.018],
            )
        bead(gold, spine[-1], 0.116)
        jewel(-s * 0.27, s * 0.225, 1.164, 0.056, 0.064, 0.03, stones=amber)
    jewel(0, 0, 1, 0.237, 0.386, 0.34, 0.19, stones=green)
    seal("adder")


def star():
    band(enamel, edge, 0.205, 12)
    for s in [-1, 1]:
        for k in [-1, 1]:
            arc(
                steel,
                [
                    (s * 0.74, k * 0.16, 0.41),
                    (s * 0.5, k * 0.31, 1.06),
                    (0, k * 0.46, 0.962),
                ],
                [0.056, 0.099, 0.009],
            )
        bead(edge, (s * 0.531, 0, 0.817), 0.119)
    rays(0, 0, 0.98, 8, 0.296, 0.363, edge, 0.103)
    loop(steel, 0, 0, 0.966, 0.349, 0.349, 0.045)
    jewel(0, 0, 1.017, 0.271, 0.265, 0.255, stones=blue)
    seal("polaris")


def sun():
    band(bronze, bright, 0.249, 7)
    for s in [-1, 1]:
        for j in [-1, 0, 1]:
            arc(
                gold,
                [
                    (s * 0.797, j * 0.15, 0.263),
                    (s * 0.607, j * 0.36, 1),
                    (0, j * 0.355, 0.987),
                ],
                [0.045, 0.108, 0.068],
            )
    rays(0, 0, 1, 18, 0.312, 0.238, gold, 0.064, 0.105)
    loop(bright, 0, 0, 1.024, 0.36, 0.36, 0.023)
    jewel(0, 0, 1.05, 0.259, 0.259, 0.192, stones=amber)
    seal("solstice")


def bail(m):
    links()
    loop(m, 0, 0.849, 0, 0.092, 0.116, 0.031)
    bead(m, (0, 0.748, 0), 0.078)


def moon():
    bail(edge)
    # Crescent with a captive stone suspended from an interior bridge.
    for m, z, r in [(wine, 0, 0.21), (bright, 0.048, 0.025), (edge, -0.048, 0.025)]:
        path = [
            (0.08 + 0.636 * cos(a), -0.014 + 0.751 * sin(a), z)
            for a in [1.035 + i * 4.205 / 48 for i in range(49)]
        ]
        tube(m, path, [0.004 + r * sin(pi * i / 48) ** 0.77 for i in range(49)], 10)
    for s in [-1, 1]:
        arc(
            edge,
            [(0, 0.73 * s, 0), (0.077, 0.43 * s, 0), (0.097, 0.3 * s, 0)],
            [0.044, 0.016, 0.046],
        )
        for i in range(15):
            a = 1.19 + i * 0.277
            bead(
                bright,
                (
                    0.08 + 0.636 * cos(a),
                    -0.014 + 0.751 * sin(a),
                    s * (0.203 * sin(pi * (i + 1) / 16)),
                ),
                0.035,
            )
        jewel(0.097, 0, s * 0.044, 0.247, 0.321, 0.176, 0.23, s, violet)
        jewel(-0.551, 0, s * 0.201, 0.083, 0.15, 0.07, 0, s, violet)
        rays(0.097, 0, s * 0.014, 8, 0.29, 0.176, steel, 0.037)
    loop(edge, 0, -0.8, 0, 0.062, 0.1, 0.019)
    jewel(0, -1, 0, 0.091, 0.15, 0.073, 0.22, stones=violet)
    seal("lunette")


def sword():
    bail(gold)
    for s in [-1, 1]:
        arc(
            steel,
            [(0, 0.267, 0), (s * 0.344, 0.146, 0), (s * 0.751, 0.436, 0)],
            [0.176, 0.126, 0.003],
        )
        for j in range(5):
            x = 0.14 + j * 0.108
            arc(
                edge,
                [
                    (s * x, 0.23 + 0.027 * j, 0.039),
                    (s * (x + 0.066), -0.31 + 0.09 * j, 0.024),
                    (s * (x + 0.237), 0.025 + 0.109 * j, 0),
                ],
                [0.056, 0.132, 0.002],
            )
        arc(
            gold,
            [(0, 0.2, s * 0.114), (s * 0.441, 0.176, s * 0.126), (s * 0.731, 0.419, 0)],
            [0.046, 0.028, 0.003],
        )
    tube(gold, [(0, 0.754, 0), (0, 0.28, 0)], [0.109, 0.088], 8)
    for i in range(6):
        tube(
            edge,
            [(0.109 * cos(a), 0.363 + 0.057 * i, 0.109 * sin(a)) for a in circle(18)],
            0.014,
            6,
            True,
        )
    tube(
        edge,
        [(0, 0.19, 0), (0, -0.392, 0), (0, -1.152, 0)],
        [0.188, 0.143, 0.001],
        4,
        False,
        False,
    )
    for s in [-1, 1]:
        tube(
            enamel,
            [(0, 0.18, s * 0.172), (0, -0.398, s * 0.131), (0, -1.094, s * 0.009)],
            [0.047, 0.042, 0.001],
            5,
        )
        jewel(0, 0.154, s * 0.182, 0.162, 0.232, 0.111, 0.152, s, blue)
        jewel(0, 0.676, s * 0.095, 0.079, 0.089, 0.056, 0, s, blue)
    seal("vigil")


def leaf():
    bail(bright)
    for s in [-1, 1]:
        arc(
            gold,
            [
                (0, 0.761, 0),
                (s * 0.43, 0.649, 0),
                (s * 0.608, -0.424, 0),
                (0, -0.995, 0),
            ],
            [0.047, 0.036, 0.034, 0.002],
        )
        for i in range(5):
            y = 0.584 - i * 0.254
            d = [0.586, 0.758, 0.729, 0.532, 0.316][i]
            points = [
                (0, y, 0),
                (s * d * 0.49, y - 0.186, 0),
                (s * d * 0.781, y + 0.068, 0),
                (s * d, y + 0.123, 0),
            ]
            arc(jade, points, [0.088, 0.236, 0.109, 0.002], 9)
            for k in [-1, 1]:
                arc(
                    bright,
                    [
                        (x, h, z + k * v)
                        for (x, h, z), v in zip(points, [0.096, 0.244, 0.114, 0])
                    ],
                    [0.028, 0.013, 0.012, 0.001],
                )
                bead(gold, (s * d * 0.5, y - 0.044, k * 0.122), 0.036)
    for s in [-1, 1]:
        jewel(0, 0.068, s * 0.124, 0.219, 0.463, 0.152, -0.23, s, green)
        jewel(0, -0.64, s * 0.028, 0.105, 0.268, 0.086, -0.36, s, green)
        jewel(0, 0.642, s * 0.067, 0.083, 0.097, 0.063, 0, s, amber)
    seal("laurel")


for build in (snake, star, sun, moon, sword, leaf):
    build()
