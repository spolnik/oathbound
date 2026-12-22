"""Blender 5.3. The First King's funeral mask, with five crown points and a solar reverse."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from hoard import (
    pi,
    cos,
    sin,
    arc,
    tube,
    surface,
    circle,
    bead,
    jewel,
    links,
    seal,
    metal,
    garnets,
    black,
    bronze,
    gold,
    bright,
    hot,
    steel,
)

ash = metal("Blue-black enamel", (0.009, 0.018, 0.032), 0.22, 0.55)
sun = [
    metal("Heartfire " + str(i), c, 0.18, 0.37, l)
    for i, (c, l) in enumerate(
        [
            ((0.46, 0.01, 0.001), 0.32),
            ((0.94, 0.08, 0.001), 0.65),
            ((0.97, 0.34, 0.02), 1.25),
            ((1, 0.78, 0.26), 1.8),
        ]
    )
]


def rim(m, r, z, width):
    tube(m, [(r * cos(a), r * sin(a) - 0.045, z) for a in circle(64)], width, 8, True)


def crest(m, points, z, depth, peak):
    # A ridged repoussé face on each ray.
    x, y = peak
    surface(
        m,
        [
            [(a, b, z - depth) for a, b in points],
            [(a, b, z) for a, b in points],
            [(x + (a - x) * 0.018, y + (b - y) * 0.018, z + depth) for a, b in points],
        ],
        False,
    )


links()
tube(
    bright,
    [(0.115 * cos(a), 0.92 + 0.137 * sin(a), 0) for a in circle(32)],
    0.037,
    8,
    True,
)
tube(
    gold, [(0, 0.82 + 0.12 * cos(a), 0.11 * sin(a)) for a in circle(32)], 0.04, 8, True
)
# Annular stepped bezel with dark, recessed enamel.
surface(
    ash,
    [
        [(r * cos(a), r * sin(a) - 0.045, z) for a in circle(64)]
        for r, z in [(0.51, -0.115), (0.595, -0.065), (0.595, 0.065), (0.51, 0.115)]
    ],
)
for s in [-1, 1]:
    for r, d, w, m in [
        (0.618, 0.036, 0.048, bronze),
        (0.612, 0.078, 0.016, bright),
        (0.55, 0.103, 0.025, gold),
        (0.505, 0.12, 0.012, hot),
    ]:
        rim(m, r, s * d, w)
    for i, a in enumerate(circle(40)):
        bead(
            bright if i % 5 else hot,
            (0.58 * cos(a), 0.58 * sin(a) - 0.045, 0.09 * s),
            0.016 if i % 5 else 0.031,
        )
    # Wing-like tongues of fire sweep outwards and then back.
    for i in range(5):
        a = -1.24 + i * 0.41
        x, y = 0.6 * cos(a), 0.6 * sin(a) - 0.045
        for z in [-1, 1]:
            arc(
                gold if i % 2 else bronze,
                [
                    (s * x, y, 0.02 * z),
                    (s * (x + 0.13), y + 0.015, 0.1 * z),
                    (s * (x + 0.28), y + 0.14, 0.04 * z),
                    (s * (x + 0.14), y + 0.345, 0),
                ],
                [0.035, 0.152, 0.04, 0.001],
            )
            arc(
                bright,
                [
                    (s * x, y, 0.08 * z),
                    (s * (x + 0.18), y + 0.02, 0.13 * z),
                    (s * (x + 0.22), y + 0.20, 0.074 * z),
                    (s * (x + 0.14), y + 0.345, 0),
                ],
                [0.009, 0.024, 0.009, 0.001],
            )
            arc(
                hot,
                [
                    (s * x, y + 0.053, 0.08 * z),
                    (s * (x + 0.16), y + 0.055, 0.125 * z),
                    (s * (x + 0.17), y + 0.22, 0.046 * z),
                ],
                [0.006, 0.024, 0.002],
            )
    arc(
        gold,
        [(s * 0.26, -0.555, 0), (s * 0.22, -0.825, 0), (0, -0.96, 0)],
        [0.079, 0.054, 0.005],
    )
    jewel(0, -0.724, 0.074 * s, 0.106, 0.183, 0.081, -0.32, s)

# Faceted helm, glowing visor below the brow and chased cheek plates.
for s in [-1, 1]:
    crest(
        steel,
        [(0, -0.49), (0.301 * s, -0.218), (0.36 * s, 0.15), (0, 0.224)],
        0.15,
        0.087,
        (s * 0.12, -0.17),
    )
    crest(
        ash,
        [(0, -0.075), (s * 0.315, 0.036), (s * 0.30, -0.178), (0, -0.223)],
        0.235,
        0.018,
        (s * 0.11, -0.108),
    )
    arc(
        hot,
        [
            (0.043 * s, -0.139, 0.262),
            (0.21 * s, -0.123, 0.266),
            (0.32 * s, -0.02, 0.244),
        ],
        [0.009, 0.031, 0.003],
    )
    crest(
        black,
        [(0, -0.529), (s * 0.308, -0.238), (s * 0.32, -0.113), (0, -0.208)],
        0.232,
        0.057,
        (s * 0.11, -0.28),
    )
    tube(
        gold,
        [(0, -0.522, 0.253), (s * 0.30, -0.245, 0.24), (s * 0.328, -0.095, 0.256)],
        [0.025, 0.018, 0.009],
    )
    for i in range(4):
        x = 0.078 + i * 0.05
        tube(
            bright,
            [(x * s, -0.41 + i * 0.042, 0.272), (x * s, -0.226 + i * 0.016, 0.271)],
            [0.003, 0.009],
        )
    crest(
        gold,
        [(0, -0.084), (s * 0.382, 0.037), (s * 0.376, 0.136), (0, 0.051)],
        0.249,
        0.055,
        (s * 0.157, 0.026),
    )
    tube(bright, [(0, -0.085, 0.298), (s * 0.38, 0.038, 0.268)], [0.013, 0.007])
crest(
    bright,
    [(0, -0.405), (-0.048, -0.125), (0, 0.084), (0.048, -0.125)],
    0.28,
    0.051,
    (0, -0.093),
)
for i in [-2, -1, 0, 1, 2]:
    x = i * 0.154
    h = 0.717 - abs(i) * 0.111
    tip = x * 1.52
    crest(
        gold,
        [(x - 0.082, 0.087), (tip, h), (x + 0.082, 0.087), (x, 0.044)],
        0.196,
        0.08,
        (x * 1.20, 0.27),
    )
    tube(
        bright,
        [(x - 0.08, 0.087, 0.20), (tip, h, 0.19), (x + 0.08, 0.087, 0.20)],
        [0.012, 0.003, 0.012],
    )
    jewel(
        x * 1.12,
        0.243,
        0.277,
        0.051 if i else 0.086,
        0.082 if i else 0.158,
        0.048,
        0.22,
        1,
        sun if not i else garnets,
    )

# The back carries the sun disk of the lost kingdom.
for i, a in enumerate(circle(20)):
    r = 0.48 if i % 2 else 0.375
    pts = [
        (0.20 * cos(a - 0.17), 0.20 * sin(a - 0.17) - 0.045),
        (r * cos(a), r * sin(a) - 0.045),
        (0.20 * cos(a + 0.17), 0.20 * sin(a + 0.17) - 0.045),
    ]
    crest(
        bright if i % 2 else bronze,
        pts,
        -0.141,
        -0.046,
        (0.25 * cos(a), 0.25 * sin(a) - 0.045),
    )
jewel(0, -0.045, -0.183, 0.186, 0.186, 0.126, 0, -1, sun)
seal("ashes")
