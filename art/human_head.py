"""Parametric head in the same X-right, Y-down, Z-forward space as knights.py.

All heads use the same loops. The only UV cut runs up the nape. Y in the
profile is a station number, before bending the jaw loops up to the ear.
"""

from math import cos, exp, pi, sin
from typing import NamedTuple


class Shape(NamedTuple):
    width: float
    jaw: float
    chin: float
    brow: float
    nose: float
    ala: float
    lips: float
    neck: float


# Cheek radius, mandibular taper, chin depth, brow relief, tip depth,
# nasal width, lip fullness and neck radius. Units are painting pixels.
SHAPES = {
    17: Shape(39, 0.96, 1.5, 3.6, 10.1, 1.04, 0.94, 26),
    18: Shape(37, 0.88, 2, 4.5, 12, 0.95, 0.76, 24),
    1: Shape(37, 0.88, 1, 2.4, 9.2, 0.95, 0.95, 23),
    2: Shape(40, 0.99, 2, 4.2, 11, 1.08, 0.84, 27),
    3: Shape(36, 0.86, 0, 2.1, 8.5, 0.93, 0.93, 22),
    4: Shape(38, 0.90, 0.5, 2.4, 9, 0.98, 0.93, 23),
    5: Shape(42, 1, 2.4, 4.5, 11.6, 1.14, 0.8, 29),
    6: Shape(38, 0.86, 1.2, 2.2, 8.4, 1.23, 1.29, 23),
    8: Shape(43, 1, 2, 4, 9.4, 1.26, 1.16, 29),
    9: Shape(37, 0.84, 0.6, 2.35, 9.2, 0.96, 1.04, 22.8),
    10: Shape(41, 1.02, 2, 4, 10.8, 1.08, 0.94, 28),
    12: Shape(38, 0.95, 1, 3.8, 9.5, 1, 0.95, 25),
    13: Shape(40, 1, 1.8, 4.3, 10.7, 1.14, 1, 28),
}

# Variable density around eyes, nostrils, lips. The last rows sit inside
# the breastplate even at full head recoil. Keep the rig pivot at 164.
STATIONS = (
    *range(51, 91, 2),
    *range(91, 104),
    103.5,
    *range(104, 120),
    119.75,
    120.5,
    121.25,
    *range(122, 140),
    140,
    142,
    144,
    146,
    148,
    150,
    151,
    152,
    153,
    154,
    156,
    159,
    163,
    168,
    174,
    181,
    190,
    202,
)
FRONT = 36  # centre to one temple
BACK = 16  # temple to nape


def section(points, t):
    """Cubic Hermite interpolation with limited tangents at each extremum."""

    def slope(i, k):
        a, b = points[i : i + 2]
        return (b[k] - a[k]) / (b[0] - a[0])

    def tangent(i, k):
        if i == 0 or i == len(points) - 1:
            return slope(min(i, len(points) - 2), k)
        l, r = slope(i - 1, k), slope(i, k)
        return 2 * l * r / (l + r) if l * r > 0 else 0

    i = next(i for i, row in enumerate(points[1:]) if t <= row[0])
    a, b = points[i : i + 2]
    h = b[0] - a[0]
    u = (t - a[0]) / h
    return tuple(
        a[k]
        + (b[k] - a[k]) * u * u * (3 - 2 * u)
        + h * u * (1 - u) * ((1 - u) * tangent(i, k) - u * tangent(i + 1, k))
        for k in range(1, len(a))
    )


def relief(shape, x, y, bridge, radius):
    """Anatomical relief above the front plane of one horizontal loop."""

    def bell(cx, cy, rx, ry):
        return exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

    # The upper and lower lids follow an almond opening across a convex globe.
    dy = y - 103 + 0.075 * (x - 15)
    edge = 2.12 - 0.041 * (x - 15) ** 2
    lids = exp(-(((x - 15) / 7.6) ** 6))
    eye = 2.65 * bell(15, 103, 6.7, 3.8)
    eye += lids * (
        0.73 * exp(-(((dy + edge) / 0.9) ** 2))
        + 0.55 * exp(-(((dy - edge) / 1.15) ** 2))
        - 0.64 * exp(-(((dy + edge + 1.6) / 1.1) ** 2))
    )
    z = shape.brow * bell(14, 95, 12, 4.6) - 3.5 * bell(15, 102, 11, 6) + eye
    z += 3.4 * bell(21, 113, 10, 7.8) - 1.65 * bell(24, 127, 8.5, 9)

    # A continuous dorsum, paired wings and recessed nostril floor.
    z += shape.nose * bridge * exp(-((x / (shape.ala * radius)) ** 2))
    u = x / shape.ala
    z += 3.7 * exp(-(((u - 6.1) / 3.1) ** 2) - ((y - 118.2) / 3.3) ** 2)
    z -= 1.05 * exp(-(((u - 4.1) / 1.8) ** 2) - ((y - 120.4) / 1.05) ** 2)
    z += 1.3 * bell(0, 120.6, 1.9, 1.9) - 0.65 * bell(9, 119, 1.65, 3.1)
    # Philtrum, Cupid's bow, wet line, lower lip and labiomental fold.
    z += 0.76 * bell(2.4, 125, 1.55, 3.8) + 0.85 * bell(0, 130, 14, 9)
    z += shape.lips * (2.15 * bell(3, 130, 7.6, 1.95) + 2.6 * bell(0, 134, 8.5, 2.1))
    z -= (
        0.85 * bell(0, 132, 10, 0.88)
        + 1.2 * bell(0, 138, 8.7, 2.45)
        + 0.8 * bell(13, 133, 2.1, 2.4)
    )
    z += shape.chin * bell(0, 145, 12, 5.5)
    return z


class Expression(NamedTuple):
    inner_brow: float = 0
    arch: float = 0
    corner: float = 0
    smirk: float = 0


# Compensate for the upward viewing angle in the original paintings.
# Move the sculpt and its paint together. Positive brow values lower the
# inner brow, positive arch and corner values lift the outer ends.
EXPRESSIONS = {
    1: Expression(2, 0.6, 1.95, 0.29),  # Rowan
    2: Expression(1.7, 0.65, 1.5),
    3: Expression(1.95, 0.6, 1.55, -0.22),
    4: Expression(0.85, 0.52, 2.25, -0.38),
    6: Expression(1.3, 0.5, 1.1, 0.3),
    8: Expression(1.6, 0.55, 1.3),
    9: Expression(1.95, 0.87, 2, 0.4),
    10: Expression(2.85, 1.1, 1.75),
}


def expression_offset(pose, x, t):
    # Fade out completely before the corneal loops or nasal wings.
    u = abs(x)
    if 73 < t < 100:
        inner = pose.inner_brow * exp(-(((u - 7) / 8.9) ** 2))
        tail = pose.arch * exp(-(((u - 22) / 7.2) ** 2))
        weight = sin(pi / 2 * min((t - 73) / 16, (100 - t) / 11)) ** 2
        return weight * (inner - tail)
    if 122 < t < 148:
        pull = pose.corner + pose.smirk * (1 if x > 0 else -1)
        weight = sin(pi * (t - 122) / 26) ** 2
        return (
            -weight * pull * exp(-(((u - 14) / 8.2) ** 2)) * (1 - exp(-((u / 7) ** 2)))
        )
    return 0


def head_grid(shape, pose=None):
    w, j, n = shape.width, shape.width * shape.jaw, shape.neck
    # station, radius, front, back, plane at temples, jaw lift
    sections = [
        (51, 0, -6, -6, -6, 0),
        (53, 0.34 * w, 9, -22, -6, 0),
        (57, 0.58 * w, 20, -33, -6, 0),
        (65, 0.81 * w, 30, -43, -6, 0),
        (76, 0.95 * w, 36, -49, -6, 0),
        (89, w, 39.5, -50, -6, 0),
        (98, 0.991 * w, 40, -49, -5, 0),
        (106, 0.983 * w, 40, -47, -3, 0),
        (114, w, 41, -44, -1, 0),
        (122, 0.98 * w, 41.4, -40, 0, 1),
        (132, 0.95 * j, 41, -35, 1, 4),
        (140, 0.9 * j, 40.5, -31, 2, 8),
        (146, 0.82 * j, 42, -29, 2, 11),
        (150, 0.764 * j, 40, -28, 1, 12),
        (152, 0.73 * j, 36, -27, 0, 12),
        (154, 0.71 * j, 29, -26, -0.5, 11),
        (159, n, 24, -25, -1, 9),
        (168, n * 1.04, 23, -25, -1, 6),
        (181, n * 1.19, 26, -28, -1, 3),
        (202, n * 1.37, 30, -33, -1, 0),
    ]
    # Deliberately round off the tip in profile before turning under the nose.
    dorsum = [
        (51, 0, 6),
        (90, 0, 6),
        (99, 0.17, 5.3),
        (104, 0.33, 5.2),
        (110, 0.68, 5.1),
        (114, 0.93, 5.4),
        (116.4, 1, 5.4),
        (118, 0.94, 5),
        (119.75, 0.65, 4.1),
        (121.25, 0.25, 3),
        (123, 0, 3),
        (202, 0, 3),
    ]
    for t in STATIONS:
        width, front, back, side, lift = section(sections, t)
        bridge, radius = section(dorsum, t)
        row = []
        for i in range(-FRONT - BACK, FRONT + BACK + 1):
            a = (pi / 2) * (
                i / FRONT
                if abs(i) <= FRONT
                else (1 + (abs(i) - FRONT) / BACK) * (1 if i > 0 else -1)
            )
            s, c = sin(a), cos(a)
            x = width * s
            y = t - lift * (1 - max(c, 0) ** 3)
            if c >= 0:
                if pose:
                    y += expression_offset(pose, x, t) * min(1, c * 3)
                # The chin rounds underneath, then flows back into the throat.
                chin = exp(-(((t - 150) / 6.7) ** 2))
                z = side + (front - side) * c ** (0.84 + 0.8 * chin)
                z += relief(shape, abs(x), t, bridge, radius) * min(1, c * 4)
                tendon = exp(-(((abs(s) - (0.98 - 0.014 * (t - 146))) / 0.16) ** 2))
                z += 1.6 * tendon * exp(-(((t - 169) / 15) ** 2)) * c
            else:
                z = side + (side - back) * c
            row.append((x, y, z, a, t))
        yield row


def eye_grid(shape, sign):
    """Fit the exposed arc of each cornea to the sculpted orbital rim."""
    # Interpolate the actual rings so different head widths share the same lids.
    sockets = [row for row in head_grid(shape) if 99 <= row[0][-1] <= 107]

    def depth(row, x):
        i = next(i for i, p in enumerate(row) if p[0] >= x and p[2] > 0)
        a, b = row[i - 1], row[i]
        return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0])

    rows = []
    for i in range(13):
        v = i / 12
        row = []
        for j in range(29):
            u = j / 14 - 1
            arc = 1 - u * u
            x = sign * 15 + 7 * u
            y = 103 - sign * 0.49 * u + arc * (-2.45 + 4.49 * v)
            k = next(k for k, r in enumerate(sockets) if r[0][-1] >= y)
            a, b = sockets[k - 1], sockets[k]
            t = (y - a[0][-1]) / (b[0][-1] - a[0][-1])
            z = depth(a, x) * (1 - t) + depth(b, x) * t
            z += 0.14 + 0.31 * arc * sin(pi * v)
            row.append(
                (
                    x,
                    y,
                    z,
                    1774 * ((0.25 if sign < 0 else 0.75) + u * 0.248),
                    887 * (0.5 + (y - 103) / 28),
                )
            )
        rows.append(row)
    return rows
