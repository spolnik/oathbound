"""Weapons of the three sovereigns, Blender 5.3. All sockets at the origin."""

import sys
from pathlib import Path
from math import sin, cos, pi, tau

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
    leather,
    hot,
    V,
)

night = metal("Midnight enamel", (0.008, 0.045, 0.113), 0.19, 0.55)
frost = metal("Glacier silver", (0.25, 0.46, 0.61), 0.22)
ice = metal("Winterlight", (0.04, 0.53, 1), 0.15, 0.3, 1.35)
pearl = metal("Opaline ivory", (0.91, 0.79, 0.62), 0.24, 0.37)
wine = metal("Episcopal violet", (0.106, 0.018, 0.173), 0.32, 0.43)
sun = metal("Votive flame", (1, 0.59, 0.1), 0.18, 0.2, 1.82)
bile = metal("Venom", (0.33, 1, 0.045), 0.15, 0.38, 1.6)
yew = metal("Fossil yew", (0.014, 0.074, 0.045), 0.41, 0.36)
jade = metal("Verdigris", (0.075, 0.32, 0.19), 0.22)
glass = metal("Volcanic glass", (0.075, 0.038, 0.069), 0.15, 0.71)
scar = metal("Oxide", (0.47, 0.049, 0.014), 0.36, 0.65)


def panel(m, points, z=0, thickness=0.01, bevel=0.84):
    # Both faces have a raised table and a ground edge.
    cx, cy = [sum(a) / len(a) for a in zip(*points)]
    surface(
        m,
        [
            [
                (cx + (x - cx) * f, cy + (y - cy) * f, z + thickness * t)
                for x, y in points
            ]
            for f, t in [(bevel, -1), (1, -0.12), (1, 0.12), (bevel, 1)]
        ],
        False,
    )


def garniture(x, y, z, w, h, stones):
    for f in [-1, 1]:
        jewel(x, y, f * z, w, h, w * 0.66, 0.17, f, stones)


def shaft(m, low, high, width):
    tube(
        m,
        [(0, t, 0) for t in (low, low + 0.055, -0.084, 0.084, high - 0.055, high)],
        [width * 0.29, width, width * 0.8, width * 0.8, width, width * 0.52],
        12,
    )
    tube(leather, [(0, -0.091, 0), (0, 0.091, 0)], 0.020, 14)
    for i in range(-4, 5):
        tube(
            bronze,
            [
                (0.0203 * cos(a), 0.018 * i + 0.017 * a / tau, 0.0203 * sin(a))
                for a in circle(12)
            ],
            0.00165,
            5,
        )
    for t in [low + 0.037, -0.097, -0.086, 0.086, 0.097, high - 0.037]:
        tube(gold, [(0, t - 0.004, 0), (0, t + 0.004, 0)], width * 1.25, 12)
    for a in circle(4):
        for start, end in [(low + 0.072, -0.105), (0.105, high - 0.08)]:
            if end - start < 0.04:
                continue
            tube(
                bright,
                [
                    (
                        width * (0.79 + 0.18 * abs(y)) * cos(a + y * 8),
                        y,
                        width * (0.79 + 0.18 * abs(y)) * sin(a + y * 8),
                    )
                    for y in [start + (end - start) * i / 28 for i in range(29)]
                ],
                0.0023,
                6,
            )


def rimewall():
    # A ribbed cathedral window, six lancets, a snow rosette, and an
    # actual stand-off grip behind the convex shell.
    rim = [
        (0, 0.348),
        (0.099, 0.263),
        (0.242, 0.299),
        (0.275, 0.228),
        (0.369, 0.222),
        (0.349, -0.065),
        (0.29, -0.228),
        (0.159, -0.38),
        (0, -0.505),
    ]
    outline = rim + [(-x, y) for x, y in reversed(rim[1:-1])]
    panel(frost, outline, 0.132, 0.034, 0.88)
    panel(night, [(x * 0.934, y * 0.925) for x, y in outline], 0.151, 0.032)
    for z in [0.109, 0.161]:
        tube(edge, [(x * 0.967, y * 0.967, z) for x, y in outline], 0.009, 8, True)
        tube(gold, [(x * 0.925, y * 0.925, z) for x, y in outline], 0.004, 7, True)
    for side in (-1, 1):
        for j in range(3):
            a = 0.104 * j
            x = side * (0.061 + a)
            low = -0.389 + j * 0.114
            high = 0.229 - j * 0.036
            panel(
                frost,
                [
                    (x - 0.045, high - 0.094),
                    (x, high),
                    (x + 0.045, high - 0.094),
                    (x, low),
                ],
                0.185,
                0.011,
                0.59,
            )
            panel(
                night,
                [
                    (x - 0.032, high - 0.09),
                    (x, high - 0.025),
                    (x + 0.032, high - 0.09),
                    (x, low + 0.049),
                ],
                0.196,
                0.006,
            )
            for s in (-1, 1):
                arc(
                    edge,
                    [
                        (x + s * 0.047, low + 0.1, 0.194),
                        (x + s * 0.063, high - 0.083, 0.202),
                        (x, high, 0.193),
                    ],
                    [0.004, 0.013, 0.002],
                )
            tube(
                ice,
                [
                    (x, low + 0.079, 0.204),
                    (x, high - 0.101, 0.204),
                    (x, high - 0.038, 0.2),
                ],
                [0.001, 0.005, 0.0004],
            )
        for a, b in zip(rim, rim[1:]):
            for f in [0.25, 0.72]:
                bead(
                    bright,
                    (
                        side * 0.946 * (a[0] * (1 - f) + b[0] * f),
                        0.946 * (a[1] * (1 - f) + b[1] * f),
                        0.164,
                    ),
                    0.006,
                )
        for y in [-0.088, 0.088]:
            tube(bronze, [(0, y, 0), (0, y, 0.085), (side * 0.074, y, 0.112)], 0.017)
        arc(
            steel,
            [
                (side * 0.19, 0.16, 0.109),
                (side * 0.24, -0.02, 0.049),
                (side * 0.13, -0.199, 0.1),
            ],
            [0.017, 0.023, 0.017],
        )
    tube(leather, [(0, -0.1, 0), (0, 0.1, 0)], 0.022, 12)
    for f, z in [(1, 0.213), (-1, 0.091)]:
        for radius, m, r in [
            (0.159, frost, 0.013),
            (0.147, bright, 0.004),
            (0.124, ice, 0.005),
        ]:
            tube(
                m,
                [(radius * cos(a), radius * sin(a) - 0.038, z) for a in circle(52)],
                r,
                8,
                True,
            )
        for j, a in enumerate(circle(12)):

            def polar(x, y):
                return (x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - 0.038)

            length = (0.308 if j in [3, 9] else 0.231) if j % 2 else 0.124
            panel(
                edge if j % 2 else gold,
                [
                    polar(x, y)
                    for x, y in [
                        (0.036, 0),
                        (0.089, 0.035),
                        (length, 0),
                        (0.089, -0.035),
                    ]
                ],
                z + f * 0.009,
                0.019,
                0.56,
            )
            if j % 2:
                tube(
                    ice,
                    [
                        (*polar(x, 0), z + f * 0.029)
                        for x in [0.081, 0.118, length * 0.8]
                    ],
                    [0.004, 0.008, 0.001],
                )
    jewel(0, -0.038, 0.246, 0.059, 0.085, 0.044, 0.14, 1, [night, frost, ice, edge])
    seal("rimewall")


def vesper():
    # Fan of ivory primary feathers around a suspended votive flame.
    shaft(wine, -1.288, 0.461, 0.021)
    for t in [-1.23, -1.18, -0.34, 0.19, 0.298, 0.36]:
        tube(
            gold,
            [(0, t - 0.019, 0), (0, t, 0), (0, t + 0.019, 0)],
            [0.021, 0.034, 0.021],
            10,
        )
    for r, m in [(0.138, gold), (0.119, bright), (0.101, wine)]:
        tube(
            m, [(r * cos(a), 0.574 + r * sin(a), 0) for a in circle(52)], 0.009, 8, True
        )
    for a in circle(24):
        bead(pearl, (0.129 * cos(a), 0.574 + 0.129 * sin(a), 0), 0.006)
    for s in (-1, 1):
        for i in range(5):
            x = 0.24 - 0.021 * i
            y = 0.512 + i * 0.054
            arc(
                gold,
                [
                    (0, 0.342 + i * 0.012, 0),
                    (s * (x + 0.007), 0.393 + i * 0.032, 0),
                    (s * x, y, 0),
                ],
                [0.013, 0.051, 0.001],
                9,
            )
            arc(
                pearl,
                [
                    (s * 0.055, 0.39 + i * 0.013, 0.002),
                    (s * x, 0.425 + i * 0.035, 0),
                    (s * (x + 0.019), y + 0.034, 0),
                ],
                [0.015, 0.048, 0.0005],
                10,
            )
        for f in [-1, 1]:
            arc(
                gold,
                [
                    (0, 0.281, 0),
                    (s * 0.039, 0.467, f * 0.08),
                    (s * 0.232, 0.365, f * 0.04),
                    (s * 0.249, 0.641, 0),
                ],
                [0.004, 0.028, 0.015, 0.001],
            )
            arc(
                bright,
                [
                    (0, 0.367, f * 0.021),
                    (s * 0.136, 0.434, f * 0.088),
                    (s * 0.15, 0.547, 0),
                ],
                [0.015, 0.009, 0.0001],
            )
        for i in range(5):
            x = s * (0.166 + i * 0.012)
            bead(bright, (x, 0.39 - i * 0.012, 0), 0.007)
            if i:
                tube(
                    gold,
                    [
                        (x - s * 0.012, 0.39 - (i - 1) * 0.012, 0),
                        (x, 0.39 - i * 0.012, 0),
                    ],
                    0.0025,
                )
        garniture(s * 0.214, 0.301, 0.004, 0.014, 0.032, (wine, bronze, gold, sun))
        tube(gold, [(s * 0.214, 0.327, 0), (s * 0.214, 0.349, 0)], 0.003)
    panel(gold, [(0, 0.819), (0.036, 0.711), (0, 0.66), (-0.036, 0.711)], 0, 0.019)
    garniture(0, 0.718, 0.015, 0.019, 0.027, (wine, bronze, bright, sun))
    garniture(0, 0.398, 0.039, 0.037, 0.048, (wine, bronze, bright, sun))
    for f in (-1, 1):
        arc(
            sun,
            [
                (0, 0.481, 0),
                (0.066 * f, 0.532, 0.015 * f),
                (-0.042 * f, 0.57, 0.02 * f),
                (0, 0.661, 0),
            ],
            [0.005, 0.047, 0.021, 0.0005],
        )
    garniture(0, 0.55, 0.027, 0.025, 0.054, (bronze, gold, sun, pearl))
    seal("vesper")


def thornwake():
    # Black yew recurve with opposing serpent heads, fangs and venom sacs.
    shaft(yew, -0.151, 0.151, 0.02)
    tube(edge, [(-0.201, -0.763, 0), (-0.201, 0.763, 0)], 0.0017, 6)
    for s in (-1, 1):
        limb = [
            (0, 0.106, 0.022),
            (0.028, 0.171, 0.037),
            (0.088, 0.279, 0.043),
            (0.07, 0.347, 0.045),
            (0.008, 0.431, 0.033),
            (-0.129, 0.598, 0.021),
            (-0.186, 0.69, 0.014),
            (-0.205, 0.769, 0.012),
            (-0.18, 0.82, 0.001),
        ]
        tube(yew, [(x, y * s, 0) for x, y, r in limb], [r for x, y, r in limb], 10)
        for f in [-1, 1]:
            tube(gold, [(x, y * s, r * 0.91 * f) for x, y, r in limb], 0.0045, 6)
            tube(
                jade,
                [(x - 0.68 * r, y * s, r * 0.54 * f) for x, y, r in limb],
                0.008,
                6,
            )
        for i in range(7):
            x = 0.093 - i * 0.032
            y = 0.341 + 0.04 * i
            panel(
                jade if i % 2 else bronze,
                [
                    (x, s * (y - 0.055)),
                    (x + 0.032, s * y),
                    (x + 0.062, s * (y + 0.123)),
                    (x - 0.022, s * (y + 0.031)),
                ],
                0,
                0.018,
                0.55,
            )
            tube(
                bright,
                [(x + 0.031, s * y, 0.005), (x + 0.062, s * (y + 0.123), 0)],
                [0.006, 0.0001],
            )
        arc(
            pearl,
            [
                (0.079, s * 0.342, 0),
                (-0.068, s * 0.44, 0),
                (-0.236, s * 0.707, 0),
                (-0.189, s * 0.797, 0),
            ],
            [0.01, 0.021, 0.009, 0.001],
        )
        arc(
            gold,
            [
                (0.003, s * 0.122, 0),
                (-0.067, s * 0.21, 0.001),
                (-0.035, s * 0.327, 0),
                (0.09, s * 0.331, 0),
            ],
            [0.011, 0.016, 0.02, 0.031],
        )
        arc(
            bile,
            [
                (0.003, s * 0.12, 0.008),
                (-0.033, s * 0.216, 0),
                (0.01, s * 0.251, 0),
                (0.085, s * 0.318, 0),
            ],
            [0.002, 0.008, 0.004, 0.012],
        )
        for f in (-1, 1):
            arc(
                bronze,
                [
                    (0.012, s * 0.146, f * 0.016),
                    (0.049, s * 0.228, f * 0.098),
                    (0.16, s * 0.294, f * 0.054),
                    (0.048, s * 0.401, 0),
                ],
                [0.008, 0.023, 0.011, 0.0001],
            )
            arc(
                pearl,
                [
                    (0.089, s * 0.301, 0.024 * f),
                    (0.161, s * 0.257, 0.044 * f),
                    (0.107, s * 0.169, 0.017 * f),
                ],
                [0.029, 0.018, 0.0007],
            )
        garniture(0.07, 0.304 * s, 0.041, 0.032, 0.054, (yew, jade, bile, bright))
        tube(gold, [(-0.20, s * 0.752, 0), (-0.205, s * 0.779, 0)], [0.018, 0.015], 10)
        for i in range(4):
            a = 0.623 + i * 0.018
            bead(gold, (-0.144 - 0.57 * (a - 0.623), s * a, 0), 0.013)
    seal("thornwake")


def sunderspark():
    # Split basalt blade. The deep channel exposes a second incandescent core.
    shaft(black, -0.167, 1.005, 0.023)
    tube(
        bronze,
        [(0, 0.139, 0), (0, 0.278, 0), (0, 0.439, 0), (0, 0.628, 0)],
        [0.022, 0.028, 0.026, 0.031],
        10,
    )
    for t in range(6):
        a = t * pi / 3
        tube(
            scar,
            [
                (0.028 * cos(a), 0.265, 0.028 * sin(a)),
                (0.026 * cos(a), 0.524, 0.026 * sin(a)),
            ],
            0.005,
            6,
        )
    for y in [0.158, 0.237, 0.516, 0.579, 0.647, 0.787, 0.922]:
        tube(
            scar,
            [(0, y - 0.018, 0), (0, y, 0), (0, y + 0.018, 0)],
            [0.028, 0.04, 0.028],
            10,
        )
        tube(gold, [(0, y - 0.008, 0), (0, y + 0.008, 0)], 0.039, 10)
    for s, w in [(1, 1), (-1, 0.74)]:

        def path(ps):
            return [(s * w * x, y) for x, y in ps]

        contour = [
            (0.002, 0.661),
            (0.108, 0.636),
            (0.174, 0.54),
            (0.203, 0.616),
            (0.294, 0.467),
            (0.327, 0.706),
            (0.301, 0.818),
            (0.348, 1.012),
            (0.191, 0.912),
            (0.08, 0.942),
            (0.101, 0.864),
            (0.012, 0.868),
        ]
        panel(edge, path(contour), 0, 0.021, 0.78)
        body = path(
            [
                (0.002, 0.67),
                (0.116, 0.65),
                (0.173, 0.563),
                (0.196, 0.641),
                (0.279, 0.53),
                (0.297, 0.716),
                (0.277, 0.826),
                (0.314, 0.966),
                (0.175, 0.884),
                (0.08, 0.923),
                (0.011, 0.854),
            ]
        )
        panel(glass, body, 0, 0.043, 0.75)
        for f in [-1, 1]:
            arc(
                scar,
                [
                    (x, y, f * 0.046)
                    for x, y in path(
                        [(0.013, 0.762), (0.19, 0.674), (0.27, 0.612), (0.29, 0.531)]
                    )
                ],
                [0.057, 0.042, 0.018, 0.001],
            )
            arc(
                bronze,
                [
                    (x, y, f * 0.046)
                    for x, y in path(
                        [(0.021, 0.755), (0.194, 0.742), (0.246, 0.907), (0.337, 0.981)]
                    )
                ],
                [0.055, 0.052, 0.016, 0.0001],
            )
            panel(
                black,
                path(
                    [
                        (0.03, 0.694),
                        (0.116, 0.672),
                        (0.25, 0.627),
                        (0.285, 0.748),
                        (0.256, 0.85),
                        (0.149, 0.86),
                        (0.02, 0.837),
                    ]
                ),
                f * 0.041,
                0.016,
            )
            crack = path(
                [
                    (0.015, 0.756),
                    (0.099, 0.793),
                    (0.126, 0.753),
                    (0.172, 0.793),
                    (0.261, 0.757),
                    (0.294, 0.715),
                ]
            )
            tube(
                hot,
                [(x, y, f * 0.057) for x, y in crack],
                [0.015, 0.009, 0.011, 0.007, 0.004, 0.0002],
                6,
                False,
                False,
            )
            for i, (x, y) in enumerate(crack[1:4]):
                t = 1 if i % 2 == 0 else -1
                tube(
                    hot,
                    [
                        (x, y, f * 0.057),
                        (x + s * 0.017, y + t * 0.044, f * 0.058),
                        (x + s * 0.052, y + t * 0.092, f * 0.034),
                    ],
                    [0.006, 0.004, 0.0003],
                )
            for i in range(5):
                bead(
                    gold,
                    (s * w * (0.085 + 0.029 * i), 0.83 - 0.009 * sin(i), f * 0.057),
                    0.009,
                )
        arc(
            steel,
            [(0, 0.614, 0), (s * 0.058, 0.613, 0), (s * 0.092, 0.493, 0)],
            [0.017, 0.026, 0.0003],
        )
    panel(
        steel,
        [(0, 1.118), (0.048, 0.951), (0.001, 0.877), (-0.048, 0.951)],
        0,
        0.037,
        0.5,
    )
    garniture(0, 0.751, 0.079, 0.05, 0.077, (black, scar, hot, bright))
    for f in [-1, 1]:
        tube(
            hot,
            [(0, 0.88, 0.041 * f), (0, 0.96, 0.04 * f), (0, 1.08, 0.006 * f)],
            [0.003, 0.009, 0.0001],
        )
    seal("sunderspark")


for build in (rimewall, vesper, thornwake, sunderspark):
    build()
