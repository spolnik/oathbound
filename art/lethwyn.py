"""Lethwyn hair guides, botanical metalwork and insignia for the realm rigs."""

from math import cos, sin, tau, pi, exp
from random import Random

import knights as k
from human_head import Shape, Expression, eye_grid, head_grid
from portrait_fit import LETHWYN

# Origin of the eye line and head joint stay fixed through all face changes.
# Temple span, jaw taper, chin, brow, nasal bridge, nostrils, lips, neck.
FACES = {
    19: Shape(37.1, 0.784, 1.04, 1.72, 9.18, 0.89, 1.08, 22.2),
    20: Shape(38.4, 0.925, 1.6, 3.05, 10.1, 0.96, 0.91, 24.9),
    21: Shape(36.8, 0.792, 0.61, 1.37, 8.67, 0.85, 1.13, 22.1),
    22: Shape(39.2, 0.957, 2.2, 3.84, 10.65, 1, 0.86, 25.6),
    23: Shape(37.6, 0.81, 0.78, 1.44, 8.72, 0.87, 1.04, 22.4),
    24: Shape(39.4, 0.946, 1.47, 3.53, 8.78, 1.18, 1.26, 26),
    25: Shape(36.8, 0.777, 1.21, 2.11, 9.55, 0.91, 0.97, 22),
    26: Shape(38.8, 0.924, 1.46, 4.12, 11.6, 1.09, 0.76, 25),
    27: Shape(37.3, 0.802, 0.84, 1.56, 9.78, 0.88, 1.16, 22.6),
    28: Shape(39, 0.923, 1.85, 3.49, 10.55, 0.97, 0.91, 25.3),
    49: Shape(37.2, 0.795, 1.08, 2.07, 9.41, 0.87, 1.12, 22.4),
    50: Shape(38.3, 0.905, 1.8, 3.74, 10.36, 0.96, 0.92, 24.6),
    51: Shape(39.3, 0.977, 2.07, 3.96, 10.3, 1.02, 0.87, 26.1),
}
# Keep the severity of the painted expressions in the relaxed pose.
LOOKS = {
    19: Expression(-0.91, -1.7, -1.26, -0.16),
    20: Expression(-1.16, -1.6, -1.49, 0.12),
    21: Expression(-1.06, -1.19, -1.13, 0.17),
    22: Expression(-0.58, -1.64, -1.72),
    23: Expression(-0.87, -1.79, -0.98, -0.21),
    24: Expression(-0.94, -1.61, -1.72),
    25: Expression(-0.57, -1.17, -1.23, -0.14),
    26: Expression(-0.91, -1.45, -1.58),
    27: Expression(-1.03, -1.54, -1.12),
    28: Expression(-0.84, -1.56, -1.62, 0.12),
    49: Expression(-0.78, -1.37, -1.3, 0.15),
    50: Expression(-0.55, -1.32, -1.68, -0.15),
    51: Expression(-0.56, -1.27, -1.49),
}


def face(unit):
    uid = unit.id
    shape = FACES[uid]
    unit.wide = shape.width
    rows = list(head_grid(shape, LOOKS[uid], close=True))
    # Ease the abrupt transition from cheekbone to the ascending ramus
    # beneath the ear. Keep the front loops and orbital surfaces untouched.
    for row in rows:
        t = row[0][4]
        if 110 < t < 142:
            for i, (x, y, z, a, _) in enumerate(row):
                blend = sin(pi * (t - 110) / 32) ** 2 * min(1, max(0, (22 - z) / 18))
                radius = shape.width * (1 - (1 - shape.jaw * 0.918) * (t - 110) / 32)
                row[i] = (x + (radius * sin(a) - x) * blend, y, z, a, t)
    sheet = "lethwyn-dawn.png" if unit.female else "lethwyn-dusk.png"
    path = k.BASE / "art" / sheet
    if uid == 51:
        path = k.BASE / "public" / "realms" / "faces-3.webp"
    skin, iris = k.studio_portrait(rows, uid, shape, fit=LETHWYN[uid], path=path)
    for sign in (-1, 1):
        lens = eye_grid(shape, sign, close=True)
        k.surface(lens, iris)
        k.eyelashes(lens[0], sign, iris)
        ear(unit, sign, skin)


def contour(p, female):
    # Fit the hair, diadem and ears with the temples. Preserve the existing
    # position of the curls and plaits where they drape over the collar.
    x, y, z = p
    top = min(1, max(0, (200 - y) / 47))
    side = min(1, max(0, (abs(x) - 12) / 17))
    taper = (0.052 + 0.051 * side) if female else (0.018 + 0.024 * side)
    # Give the lower cheek a continuous arc into the chin, avoiding a
    # hollow below the zygoma. Ease out in front of the ear.
    jaw = exp(-(((y - 135) / 11) ** 2)) * min(1, max(0, (z - 9) / 20))
    x *= (1 - top * taper) * (1 + (0.078 if female else 0.025) * jaw)
    # Round off the point in profile without changing nostril spacing.
    tip = exp(-((x / 6.5) ** 2) - ((y - 116) / 5.1) ** 2)
    if z > 42:
        z -= min(1, (z - 42) / 5) * tip * (1.12 if female else 1.8)
    return (x, y, z)


def ear(unit, s, mat):
    """Fold the helix into a swept tip. Keep the bowl in front of the hair."""
    w = unit.wide
    length = 30 if unit.female else 32
    lift = {19: 23, 21: 21, 24: 19, 27: 20, 49: 26, 51: 28}.get(unit.id, 24)

    # The complexion strip is horizontal. The old constant U discarded
    # the shadows in the concha and the highlight on the rim.
    def point(t, a):
        h, c = sin(a), cos(a)
        front = max(c, 0)
        thick = (1 - t) ** 0.74
        rim = exp(-(((abs(h) - 0.82) / 0.19) ** 2))
        inner = exp(-(((h - 0.3 + 0.71 * t) / 0.18) ** 2))
        root = exp(-(((t - 0.43) / 0.16) ** 2) - ((h + 0.03) / 0.38) ** 2)
        x = w - 9 + length * t
        y = 111 - lift * t**0.94 + 14 * h * thick - 2.6 * sin(pi * t)
        # Roll the lower rim down into the lobe where it meets the skull.
        lobe = exp(-(((t - 0.34) / 0.19) ** 2))
        y += lobe * (3.25 + 4.35 * h)
        z = (
            10
            - 16 * t
            + 3 * t**3
            + thick * (6.9 * c + (5.3 * rim + 3.1 * inner - 3.1 * root) * front**0.34)
        )
        light = 0.29 + 0.108 * c + 0.463 * rim + 0.165 * inner - 0.253 * root + 0.12 * t
        return s * x, y, z, 1774 * max(0.015, min(0.82, light)), 887 * 0.982

    rings = [[point(i / 32, tau * j / 36) for j in range(36)] for i in range(33)]
    k.surface(rings[::s], mat, True)
    if unit.female or unit.id == 24:
        # Attach the hook through the earlobe and seat a pear-cut stone below.
        x, z = w + 1.35, 9
        k.cord(
            unit.trim,
            [
                (
                    s * (x + 2.35 * cos(i * pi / 16)),
                    117 + 4.4 * sin(i * pi / 16),
                    z + sin(i * pi / 16),
                )
                for i in range(33)
            ],
            0.69,
            6,
        )
        k.orb(unit.trim, s * x, 115, z + 1, 1.3, 1.3, 1.3, n=8)
        if unit.id != 24:
            drop = 8 if unit.id in (21, 27, 49) else 5
            k.cord(unit.trim, [(s * x, 120, z), (s * x, 120 + drop, z)], 0.59, 6)
            k.orb(unit.trim, s * x, 121 + drop, z, 2.4, 3.8, 1.85, n=10)
            k.orb(unit.jewel, s * x, 121 + drop, z + 0.9, 2, 3.3, 1.4, n=10)


# Hair pigment, nape length, volume of the wave and part offset.
HAIR = {
    19: ("81371d", 158, 4.7, 6),
    20: ("392319", 145, 5.1, 7),
    21: ("c5abaf", 143, 5.6, 4),
    22: ("211817", 268, 2, 0),
    23: ("b28352", 167, 2.7, -1),
    24: ("281911", 232, 2.3, 1),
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


def accents(unit, base):
    """Raise the gathered locks from the cap and braid them behind the ears."""
    rng = Random(4560 + unit.id)
    uid = unit.id
    _, length, wave, part = HAIR[uid]
    for s in (-1, 1):
        # Pin back the outer locks with a low twist. Its tail follows the
        # fall of the hair, keeping clear of the mantle when the head turns.
        if length > 170 and uid != 24:
            for j in range(3):
                path = []
                widths = []
                for i in range(53):
                    t = i / 52
                    a = tau * (j / 3 + 3.26 * t)
                    h = sin(t * pi / 2)
                    x = (43 - (28 if uid in (49, 51) else 18) * h**2) + 3.3 * sin(a)
                    y = 78 + 82 * t + 1.98 * cos(2 * a)
                    z = (
                        -11
                        - 46 * sin(2 * t if t < 0.7 else 1.4)
                        - max(0, y - 131) * 0.56
                        + 4 * cos(a)
                    )
                    if uid in (49, 51):
                        z -= 4
                    path.append((s * x, y, z))
                    widths.append(3.2 * min(1, 0.24 + 9 * t, 7 * (1 - t) + 0.3))
                k.cord(base, path, widths, 6)
                k.groom(k.fiber_mat, path, [1.15 * r for r in widths], 6)
                if j == 0:
                    x, y, z = path[-3]
                    k.orb(unit.trim, x, y, z, 5.6, 3.8, 5.1, n=10)
                    if uid != 50:
                        k.orb(unit.jewel, x, y, z - 4, 2.38, 3.94, 1.81, n=8)
        # Individually wound, gold-bound locks from Faelar's hairline.
        if uid == 24:
            for i in range(7):
                t = i / 6
                x = s * (4 + 28 * t)
                guide = [
                    (x, 75 + 10 * t * t, 30 - 16 * t * t),
                    (x, 70 + 11 * t * t, 38 - 17 * t * t),
                    (x * 1.25, 56 + 15 * t * t, 36 - 11 * t * t),
                    (x * 1.35, 47 + 17 * t * t, 19),
                    (x * 1.43, 50 + 24 * t * t, -4),
                    (x * 1.4, 62 + 18 * t, -26),
                    (x * 1.39, 88, -57 + 36 * t * t),
                    (x * 1.45, 127, -61 + 35 * t * t),
                    (x * 1.56, 168, -82 + 32 * t * t),
                    (x * 1.89, 215 + 17 * sin(i * 7), -109 + 26 * t * t),
                ]
                k.cord(base, guide, [1.3, 3.2, 3.8, 4, 4, 4, 4, 4, 3.7, 1.34], 8)
                k.strand(guide, 3.78, 6, 3)
                for d in (-1, 1):
                    tip = [
                        (x + 1.76 * d * sin(i * 4), y, z + 3.75 * d * cos(i * 4))
                        for i, (x, y, z) in enumerate(guide)
                    ]
                    k.strand(tip, 1.13, 4, 3)
                if i in (0, 4):
                    x, y, z = guide[7]
                    for dh in (0, 3, 6):
                        k.ring("Brass", x, y + dh, z - dh * 0.49, 5, 5, 0.9)
        # Wisps with irregular spacing cross the otherwise hard part line.
        for j in range(22):
            t = j / 21
            jitter = rng.uniform(-2.2, 2.2)
            if uid in (22, 24, 26, 50, 51):
                x = s * (4 + t * 26)
                z = 36 - 14 * t * t
                y = 74 + 7 * t * t + 2 * cos(t * tau)
                guide = [
                    (x, y + 3, z - 3),
                    (x + 1, y + jitter, z + 2),
                    (x + 3, y - 9, z + 4 + jitter),
                    (x * 1.15 + 5, y - 21 + jitter, z - 3),
                    (x * 1.23, y - 24, z - 21),
                    (x, y - 13, -28),
                ]
            else:
                lift = rng.uniform(-6, 4)
                guide = [
                    (part - s * 6, 68 + jitter, 26),
                    (part - s, 65 + lift, 37 + jitter),
                    (part + s * 10, 66 + lift, 42 + jitter),
                    (s * (19 + t * 7) + part * 0.45, 74 + lift, 38 + jitter),
                    (s * (26 + t * 8), 86 + jitter, 30 + lift * 0.36),
                    (s * (32 + t * 5), 93 + 8 * t, 23 + jitter),
                    (s * 36, 107 + 14 * t, 15 + jitter),
                ]
            k.strand(guide, rng.uniform(0.25, 1.09), 4, 3)


def hairline(unit, base):
    """Cover the temple with swept sections rooted in the frontal hairline."""
    uid = unit.id
    _, length, wave, part = HAIR[uid]
    rng = Random(5501 + uid)
    short = length < 170
    swept = uid in (22, 26, 50, 51)
    for s in (-1, 1):
        # The first layer lies against the brow. The close-packed second
        # row leaves a broken fringe with individual hairs over the temple.
        for j in range(32):
            t = j / 31
            q = rng.uniform(-1.6, 1.6)
            a = t * pi / 2
            x = s * (30 * sin(a) + q * 0.32)
            y = 74 + 10 * t * t + 2.7 * cos(2 * pi * t) + q
            z = 36.8 - 17.8 * sin(a) ** 2 + q * 0.5
            if swept:
                y += 4 * t * t - 1 + sin(13 * t) * 1.5
                guide = [
                    (x, y + 1, z - 3),
                    (x * 1.03, y - 2, z + 2),
                    (x * 1.12 + 2 * sin(9 * t), y - 11, z + 1.4 + q),
                    (x * 1.05 + 3 * sin(8 * t), y - 21 + q, z - 7),
                    (x * 1.12, y - 27, z - 25),
                    (x * 1.13, 55 + 19 * t, -29),
                    (x, 74 + 24 * t, -45),
                ]
            else:
                lift = sin(t * pi)
                guide = [
                    (part - s * 2, 76 - 18 * t, 29 - 10 * t),
                    (part + s * 3, 73 - 17 * t + q, 38 - 10 * t),
                    (part * 0.8 + s * (13 + 2 * lift), 69 - 19 * t + q, 39 - 9 * t),
                    (s * (24 + 5 * t) + part * 0.55, 70 - 15 * t + q, 34 - 4 * t),
                    (s * (31 + 9 * t), 80 - 12 * t + q, 27 - 8 * t),
                    (s * (37 + 8 * t), 86 - 5 * t + q, 15 - 17 * t),
                    (s * (40 + 5 * t), 97 + 8 * lift, -9 - 16 * t),
                    (s * 37, 121 + q, -20),
                ]
            if uid != 24:
                k.strand(guide, rng.uniform(1.3, 2.83), 6, 3)
        # Fill behind the ear, then break the outline over the jaw with fine
        # sideburns. Leave enough clearance for the hooked earrings.
        for j in range(24):
            t = j / 23
            q = rng.uniform(-2, 2)
            guide = [
                (s * 25, 71, 16),
                (s * 33, 78 + q, 15 - 10 * t),
                (s * (36 + q), 87, 10 - 16 * t),
                (s * (37 + q), 102, -2 - 18 * t),
                (s * (35 + q + 4 * t), 120, -6 - 19 * t),
                (s * (34 + q + 7 * t), 140, -3 - 21 * t),
                (s * (32 + q), 159 + q, -15 - 28 * t),
            ]
            k.strand(guide, 2.72, 6, 2)
        # Fine locks descend behind the lobes along the jaw hinge.
        for j in range(12):
            q = rng.uniform(-1.6, 1.6)
            f = j / 11
            guide = [
                (s * 33, 78, 5),
                (s * (36 + q), 97, -4 - 7 * f),
                (s * (38 + q), 112, -3 - 10 * f),
                (s * (37 + q), 126, 1 - 9 * f),
                (s * (32 + q), 135 + 6 * f, 4 - 13 * f),
                (s * 30, 140 + 13 * f, -7 - 12 * f),
            ]
            k.strand(guide, rng.uniform(1, 2.4), 6, 2)
        for j in range(18):
            t = j / 17
            q = rng.uniform(-1.8, 1.8)
            guide = [
                (s * 29, 75, 18),
                (s * (32 + q), 84 + t * 8, 22 - t * 5),
                (s * (33 + q), 96, 17 + q),
                (s * (34 + q), 105 + t * 7, 16 + q),
                (s * (34 + q - 4 * t), 116 + 9 * t, 14 + t * 7),
            ]
            k.strand(guide, rng.uniform(0.49, 1.71), 6, 2)
        # Nimue wears her bob swept across her right brow. Sylra and Naeris
        # wear long waves, Lethiel and Eirwen have loose curls off the braid.
        if swept or uid == 24:
            continue
        curl = uid in (19, 21, 23, 25, 27, 49)
        fan = uid in (21, 20, 19, 23) and s < 0
        count = 31 if curl else 16
        for j in range(count):
            u = j / (count - 1)
            q = rng.uniform(-2.2, 2.2)
            phi = 5 * u + q * 0.22
            sweep = 9 if fan else 2
            start = part + s * 2
            guide = [
                (start, 67, 30),
                (start + s * 7, 64 + q + u * 5, 36),
                (part * 0.7 + s * (15 + u * 10), 67 + q + 6 * u, 39 - 3 * u),
                (s * (27 - sweep + 10 * u), 80 + q, 36 + q - 8 * u),
                (s * (33 - sweep * 0.47 + 5 * u + q), 94 + q, 28 + q - 6 * u),
            ]
            end = rng.uniform(134, 165) if short else rng.uniform(170, 223)
            if j % 5 == 1:
                end -= 24
            for i in range(1, 10):
                t = i / 9
                y = 94 + (end - 94) * t
                r = 3 + wave * 0.6 if curl else 2
                x = 33 + u * 8 + q + max(0, y - 135) * 0.24 + r * sin(phi + t * 7.9) * t
                z = (
                    24
                    - 6 * u
                    + q
                    + r * cos(phi + t * 7.9)
                    + min(43, max(0, y - 140) * 0.88)
                )
                if uid == 21:
                    x += 5 * sin(pi * t)
                    z -= 13 * t
                guide.append((s * x, y, z))
            k.strand(guide, rng.uniform(0.52, 2.53), 6, 2)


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
            if uid in (26, 51) or s == (1 if uid == 19 else -1):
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
    hairline(unit, base)
    accents(unit, base)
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
    # Tie a second, smaller device to the embroidered folds. The center
    # carries the same gem as the wearer's circlet or staff.
    if not royal:
        x, y, z = pos(0, 0.35)
        n = 8 if unit.id in (27, 28, 49) else 5
        for j in range(n):
            a = tau * j / n
            leaf(
                unit.leaf_alloy,
                (x, y, z - 8),
                pos(0.16 * sin(a), 0.35 + 0.042 * cos(a)),
                5,
                (0, 0, -1),
                unit.trim,
            )
        k.orb(unit.trim, x, y, z - 7, 8, 11, 5, n=10)
        k.orb(unit.jewel, x, y, z - 10, 5.5, 8, 4, n=10)
        for s in (-1, 1):
            guide = [
                pos(s * 0.17 * (1 - i / 12), 0.307 + 0.045 * sin(i * pi / 24))
                for i in range(13)
            ]
            k.cord(unit.trim, guide, 1.1, 6)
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
