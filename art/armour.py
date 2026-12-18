"""Fit the painted company to the front of the articulated suits in Blender."""

import numpy as np

# Four horizontal cuts between the gorget and the waist. Each marks the
# left edge, keel, right edge and height in the original full body art.
# Stop short of the painted hands, mantle, weapons and shield rims.
BODICES = {
    0: [
        (214, 243, 259, 232),
        (196, 247, 284, 264),
        (187, 249, 280, 304),
        (198, 246, 274, 343),
    ],
    1: [
        (667, 692, 704, 241),
        (645, 699, 731, 265),
        (635, 699, 723, 300),
        (633, 698, 722, 340),
    ],
    2: [
        (1130, 1139, 1144, 248),
        (1115, 1137, 1147, 273),
        (1087, 1129, 1148, 298),
        (1080, 1128, 1147, 329),
    ],
    3: [
        (1540, 1570, 1594, 214),
        (1535, 1580, 1607, 241),
        (1524, 1586, 1623, 285),
        (1535, 1592, 1610, 326),
    ],
    4: [
        (227, 251, 260, 204),
        (207, 254, 279, 221),
        (206, 259, 297, 267),
        (211, 261, 290, 319),
    ],
    5: [
        (643, 671, 704, 209),
        (611, 677, 730, 223),
        (599, 680, 737, 251),
        (605, 679, 729, 275),
    ],
    6: [
        (1121, 1157, 1173, 221),
        (1097, 1164, 1189, 240),
        (1092, 1167, 1190, 276),
        (1097, 1170, 1186, 309),
    ],
    7: [
        (1545, 1565, 1572, 215),
        (1520, 1565, 1592, 237),
        (1512, 1563, 1603, 268),
        (1525, 1562, 1602, 307),
    ],
    8: [
        (224, 274, 291, 210),
        (209, 279, 302, 229),
        (207, 279, 296, 256),
        (208, 270, 276, 280),
    ],
    9: [
        (666, 705, 730, 186),
        (649, 715, 746, 209),
        (650, 721, 747, 244),
        (665, 726, 741, 291),
    ],
    10: [
        (1092, 1128, 1158, 181),
        (1090, 1127, 1164, 204),
        (1093, 1128, 1162, 242),
        (1088, 1136, 1169, 281),
    ],
    11: [
        (1571, 1595, 1606, 215),
        (1555, 1597, 1619, 235),
        (1532, 1597, 1625, 264),
        (1544, 1599, 1613, 309),
    ],
    12: [
        (217, 243, 268, 202),
        (210, 245, 273, 224),
        (194, 243, 288, 259),
        (186, 247, 285, 299),
    ],
    13: [
        (657, 687, 710, 224),
        (625, 681, 728, 241),
        (606, 677, 730, 260),
        (610, 676, 729, 287),
    ],
    14: [
        (1103, 1138, 1168, 194),
        (1087, 1136, 1173, 214),
        (1087, 1133, 1175, 246),
        (1092, 1131, 1166, 287),
    ],
    17: [
        (324, 370, 392, 279),
        (286, 375, 429, 307),
        (271, 375, 432, 362),
        (299, 374, 418, 425),
    ],
    18: [
        (958, 985, 1003, 308),
        (947, 986, 1020, 343),
        (936, 987, 1030, 378),
        (937, 987, 1031, 418),
    ],
}


def rgb(sheet, x, y):
    """Sample Blender's linear pixel buffer at fractional coordinates."""
    i, j = x.astype(int), y.astype(int)
    dx, dy = (x - i)[..., None], (y - j)[..., None]
    return (sheet[j, i] * (1 - dx) + sheet[j, i + 1] * dx) * (1 - dy) + (
        sheet[j + 1, i] * (1 - dx) + sheet[j + 1, i + 1] * dx
    ) * dy


def breastplate(index, sheet, ground):
    cuts = BODICES[index]
    v, u = np.mgrid[0:1:320j, -1:1:320j]
    left, center, right, y = [
        np.interp(v, [0.17, 0.31, 0.55, 0.89], values) for values in zip(*cuts)
    ]
    # Allow for foreshortening. Preserve round marks at the breastbone.
    span = {10: 0.46, 4: 0.99, 9: 0.96, 17: 0.98, 18: 0.95}.get(index, 0.87)
    scale = np.minimum(0.995, abs(u) / span)
    x = center + scale * np.where(u < 0, left - center, right - center)
    paint = rgb(sheet, x, y)
    # Retain brush detail while letting the real moving light take over
    # the broadest highlights. Keep the processed edges on the side seams.
    tone = np.maximum(0.006, paint.mean(axis=2))
    highlight = (
        sum(np.roll(tone, k, axis=d) for d in (0, 1) for k in (-8, -4, 4, 8)) / 8
    )
    paint *= np.clip((0.095 / (0.019 + highlight)) ** 0.24, 0.56, 1.76)[..., None]
    relief = np.clip(tone - highlight, -0.064, 0.13)
    # Carry the underlying steel or weave through the design.
    grain = ground[:, :, :3]
    flecks = grain - grain.mean(axis=2, keepdims=True)
    paint = np.clip(
        paint * 1.17 + flecks * 0.055 + relief[..., None] * 0.26, 0.002, 0.93
    )
    alpha = np.minimum(
        np.clip((span - abs(u)) * 8, 0, 1), np.clip((v - 0.09) * 12, 0, 1)
    )
    alpha *= np.clip((1 - v) * 10, 0, 1)
    # Preserve the legibility of the painted emblem between the modelled
    # armholes. Give worn metal a fine directional brushed grain.
    rng = np.random.default_rng(3492 + index)
    patina = rng.normal(0.0, 0.085, u.shape) + rng.normal(0.0, 0.037, (320, 1))
    pattern = np.clip(0.98 - 0.21 * (abs(u) ** 3) + patina, 0.46, 1.3)
    # Lift shadows toward the surrounding steel without bleaching the
    # colored cloth, etched gold or the dark leather under the buckles.
    lift = {4: 0.21, 9: 0.18, 10: 0.14, 17: 0.09, 18: 0.12}.get(index, 0.44)
    paint += lift * (np.sqrt(paint) - paint)
    if index == 10:
        paint = np.clip(paint + 0.76 * relief[..., None], 0.015, 0.95)
    blend = {
        3: 0.72,
        11: 0.74,
        4: 0.06,
        9: 0.25,
        10: 0.12,
        17: 0.07,
        8: 0.22,
        18: 0.15,
    }.get(index, 0.27)
    paint = grain * blend + paint * (1 - blend)
    if index in (4, 12, 13):
        pattern += 0.064 * np.cos(353 * u) * np.cos(240 * v)
    ground[:, :, :3] = (
        grain * (1 - alpha[..., None]) + paint * pattern[..., None] * alpha[..., None]
    )
    return ground, relief * alpha
