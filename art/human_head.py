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
    1: Shape(37.4, 0.793, 1, 1.7, 9.35, 0.914, 0.98, 23),
    2: Shape(40, 0.99, 2, 4.2, 11, 1.08, 0.84, 27),
    3: Shape(37.1, 0.79, 0.8, 1.65, 9.18, 0.88, 1.02, 22),
    4: Shape(37.9, 0.875, 0.9, 2.3, 9.5, 0.99, 0.96, 23),
    5: Shape(42, 1, 2.4, 4.5, 11.6, 1.14, 0.8, 29),
    6: Shape(37.6, 0.798, 1.1, 1.91, 8.35, 1.16, 1.32, 23),
    8: Shape(43, 1, 2, 4, 9.4, 1.26, 1.16, 29),
    9: Shape(37.2, 0.786, 0.9, 1.53, 9.89, 0.86, 1.09, 22.8),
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
    1: Expression(0.82, 0.2, 0.7, 0.27),  # Rowan
    2: Expression(1.7, 0.65, 1.5),
    3: Expression(1.95, 0.6, 1.55, -0.22),
    4: Expression(0.85, 0.52, 2.25, -0.38),
    6: Expression(1.3, 0.5, 1.1, 0.3),
    8: Expression(1.6, 0.55, 1.3),
    9: Expression(0.36, 0.12, 0.61, -0.16),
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


def portrait_sculpt(shape, x, y, bridge, radius):
    """Continuous orbital, midface and muzzle planes for the close-up rig."""

    def oval(cx, cy, rx, ry):
        return exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

    # Roll the cheek over the zygoma towards the hollow in front of the ear.
    z = 1.87 * oval(22, 111.8, 11.6, 9.8) + 1.08 * oval(13, 118, 10, 11)
    z -= 0.33 * oval(25, 127.6, 8.8, 10.2) + 0.67 * oval(30, 95, 7.5, 10)
    z += shape.brow * oval(14, 95 - 0.1 * (x - 15), 13, 5.3)
    z -= 2.84 * oval(15, 102, 11.8, 6.7)
    z += 1.4 * oval(6, 98, 4.3, 5.5) - 0.58 * oval(10, 107.6, 4.3, 2.6)
    # Domed globe. The lip of the upper lid overhangs its crease.
    u = (x - 15) / 7.35
    v = y - 103 + 0.74 * u
    arc = max(0, 1 - u * u)
    lid = exp(-((u / 1.01) ** 6))
    z += 3.02 * oval(15, 103.15, 7.09, 4.68)
    z += lid * (
        0.82 * exp(-(((v + 2.98 * arc + 0.3) / 1.05) ** 2))
        - 0.74 * exp(-(((v + 2.98 * arc + 2.3) / 0.91) ** 2))
        + 0.48 * exp(-(((v - 2.28 * arc - 0.42) / 1.13) ** 2))
    )
    # A glabella, narrow nasal bone, lateral cartilage and turned-under tip.
    nx = x / shape.ala
    z += shape.nose * bridge * exp(-((nx / (radius + 0.45)) ** 2))
    z += 0.84 * oval(0, 111, 7, 8) + 0.5 * oval(2.2, 116.9, 2.0, 1.56)
    z += 3.79 * oval(6.39 * shape.ala, 118.45, 2.74, 3.15)
    z -= 1.36 * oval(4.36 * shape.ala, 120.45 - 0.24 * (nx - 4.4), 1.83, 0.95)
    z += 1.73 * oval(0, 120.5, 1.77, 2.26) - 0.75 * oval(9.26, 119.5, 1.56, 2.9)
    z -= 0.47 * oval(10 + 0.5 * (y - 121), 124, 1.7, 5.1)
    # Preserve the diagonal plane from the base of the nose to the upper lip.
    z += 1.48 * oval(0, 128, 13.8, 8.3) + 0.49 * oval(2.42, 125, 1.39, 3.84)
    z -= 0.36 * oval(0, 125.8, 1.87, 3.12)
    line = 131.35 + 0.52 * exp(-((x / 2.6) ** 2)) + 0.83 * (x / 12) ** 2
    fullness = exp(-((x / 10.3) ** 4))
    bow = 0.63 * exp(-(((x - 3.04) / 2.48) ** 2))
    z += (
        shape.lips
        * fullness
        * (
            1.77 * oval(0, line - 1.35 - bow, 15, 1.95)
            - 0.92 * oval(0, line, 12, 0.53)
            + 2.02 * oval(0, line + 2.08, 10.3, 2.3)
        )
    )
    z -= 0.97 * oval(12.37, 132.34, 2.22, 2.38) + 1.03 * oval(0, 138.4, 8.9, 2.47)
    if shape == SHAPES[9]:
        z += 0.61 * oval(23, 112.6, 8.2, 6.5) - 0.42 * oval(22, 126.2, 10, 7.6)
        z += 0.39 * oval(10, 96.6, 11, 3.5) - 0.37 * oval(14, 101, 12, 4.2)
    elif shape == SHAPES[3]:
        z += 0.82 * oval(20, 114, 12, 8) - 0.37 * oval(25, 129, 10, 7)
    elif shape in (SHAPES[6], SHAPES[8]):
        z += 1.12 * oval(22, 111.5, 10, 8) + 1.18 * oval(0, 128, 16, 11)
        z += 0.74 * oval(7.5, 118, 3.8, 3.2) - 0.57 * oval(0, 102, 6, 5)
    elif shape in (SHAPES[5], SHAPES[10], SHAPES[13], SHAPES[18]):
        # Lower orbital bag, nasolabial fold, corrugator and hollow temple.
        z += 0.85 * oval(15, 108.7, 8, 2.3) - 0.75 * oval(17, 111, 9, 1.38)
        z -= 0.95 * oval(11 + (y - 120) * 0.51, 125, 1.53, 8)
        z += 0.66 * oval(4.65, 94.2, 2.06, 5.79) - 0.46 * oval(1.81, 93, 1, 4)
        z -= (2.31 if shape == SHAPES[18] else 0.67) * oval(23, 124, 9, 9)
    elif shape in (SHAPES[2], SHAPES[12], SHAPES[17]):
        z += 1.21 * oval(23, 111, 10, 7) - 0.93 * oval(22, 123, 8, 9)
        z += 0.63 * oval(5.5, 96, 2.63, 6)
    else:
        z += 1.05 * oval(18, 119.7, 12, 8.2) + 0.95 * oval(0, 116.5, 4.1, 2.4)
    z += shape.chin * oval(0, 144.35, 12.35, 5.19)
    return z


def head_grid(shape, pose=None, *, close=False):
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
    stations, front_count = STATIONS, FRONT
    if close and shape.jaw < 0.9:
        # Ease from the cheekbone into the masseter before tapering to the chin.
        sections[9:16] = [
            (119, 0.969 * w, 41.3, -42, -0.5, 0.61),
            (126, 0.887 * w, 41.35, -38, 0.5, 2.55),
            (134, 0.99 * j, 40.94, -34, 1, 6.3),
            (140, 0.908 * j, 40.65, -31, 2, 8.9),
            (146, 0.836 * j, 41.6, -29, 2, 10.1),
            (150, 0.786 * j, 39.9, -28, 1, 11),
            (152, 0.761 * j, 36, -27, 0, 11.6),
            (154, 0.76 * j, 29, -26, -0.5, 11.5),
        ]
    elif close:
        # Blend the underside of the jaw into the sternomastoid at the ear.
        sections[9:16] = [
            (120, 0.985 * w, 41.31, -41, -0.5, 0.51),
            (127, 0.968 * j, 41.35, -38, 0.5, 2.91),
            (135, 0.941 * j, 40.86, -34, 1, 6.17),
            (141, 0.896 * j, 40.8, -31, 2, 8.52),
            (146, 0.826 * j, 41.76, -29, 1.72, 10.64),
            (150, 0.758 * j, 40, -28, 1, 11),
            (152, 0.739 * j, 36, -27, 0, 11.38),
            (154, 0.72 * j, 29, -26, -0.5, 11.5),
        ]
    if close:
        # Keep every original ring, then subdivide the facial mask.
        stations = sorted(set(STATIONS).union(i / 2 for i in range(184, 279)))
        front_count = 64
    for t in stations:
        width, front, back, side, lift = section(sections, t)
        bridge, radius = section(dorsum, t)
        row = []
        for i in range(-front_count - BACK, front_count + BACK + 1):
            a = (pi / 2) * (
                i / front_count
                if abs(i) <= front_count
                else (1 + (abs(i) - front_count) / BACK) * (1 if i > 0 else -1)
            )
            s, c = sin(a), cos(a)
            x = width * s
            y = t - lift * (1 - max(c, 0) ** 3)
            if c >= 0:
                if pose:
                    y += expression_offset(pose, x, t) * min(1, c * 3)
                # The chin rounds underneath, then flows back into the throat.
                chin = exp(-(((t - 150) / 6.7) ** 2))
                plane = 0.84 + 0.8 * chin
                if close:
                    # Blend the angle of the jaw into the cheek and support
                    # the wider chin without adding volume below the ear.
                    plane = 0.84 + 0.47 * chin - 0.111 * exp(-(((t - 144) / 9) ** 2))
                z = side + (front - side) * c**plane
                sculpt = portrait_sculpt if close else relief
                z += sculpt(shape, abs(x), t, bridge, radius) * min(1, c * 4)
                tendon = exp(-(((abs(s) - (0.98 - 0.014 * (t - 146))) / 0.16) ** 2))
                z += 1.6 * tendon * exp(-(((t - 169) / 15) ** 2)) * c
            else:
                z = side + (side - back) * c
            row.append((x, y, z, a, t))
        yield row


def eye_grid(shape, sign, *, close=False):
    """Fit the exposed arc of each cornea to the sculpted orbital rim."""
    # Interpolate the actual rings so different head widths share the same lids.
    sockets = [row for row in head_grid(shape, close=close) if 98 <= row[0][-1] <= 107]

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
            if close:
                x = sign * 15 + 7.35 * u
                y = 103 - sign * 0.74 * u + arc * (-3.05 + 5.26 * v)
            k = next(k for k, r in enumerate(sockets) if r[0][-1] >= y)
            a, b = sockets[k - 1], sockets[k]
            t = (y - a[0][-1]) / (b[0][-1] - a[0][-1])
            z = depth(a, x) * (1 - t) + depth(b, x) * t
            z += 0.14 + (0.78 if close else 0.31) * arc * sin(pi * v)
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
