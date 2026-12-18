"""Oathbound character workshop. Build with Blender 5.3, see docs/art.md.

Dimensions use the plate paintings' pixel scale. X goes right, Y down, Z
towards the viewer. Each joint has a world-space pivot in the rest pose.
The exporter converts those pivots to local transforms in metres.
"""

from collections import defaultdict
from math import cos, exp, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parents[1]
OUT = BASE / "public" / "knights"
OUT.mkdir(exist_ok=True)
WORK = BASE / ".cache"
WORK.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
names = [
    "Aldric",
    "Rowan",
    "Gareth",
    "Elara",
    "Finn",
    "Osric",
    "Imani",
    "Corvin",
    "Darius",
    "Isolde",
    "Edric",
    "Seraph",
    "Outlaw",
    "Raider",
    "Blackguard",
    "Dread King",
]
# Texture landmarks in the full-length paintings (centre, crown, chin,
# cheek radius, eye line, nose centre, breastplate centre, belt, knee).
guides = [
    (231, 87, 187, 38, 130, 235, 241, 365, 605),
    (667, 74, 157, 31, 116, 673, 694, 363, 603),
    (1114, 69, 166, 35, 111, 1115, 1140, 349, 610),
    (1547, 73, 157, 31, 115, 1550, 1583, 358, 605),
    (225, 36, 127, 33, 90, 229, 252, 338, 598),
    (667, 43, 151, 41, 83, 676, 695, 328, 596),
    (1115, 39, 126, 32, 78, 1119, 1148, 330, 586),
    (1550, 35, 145, 44, 82, 1555, 1575, 329, 590),
    (224, 55, 144, 36, 93, 239, 257, 334, 591),
    (668, 52, 132, 31, 92, 674, 703, 323, 570),
    (1112, 56, 145, 36, 90, 1110, 1125, 311, 571),
    (1565, 56, 150, 39, 100, 1568, 1580, 328, 595),
    (231, 73, 155, 32, 106, 234, 242, 322, 588),
    (668, 46, 141, 37, 77, 671, 690, 326, 585),
    (1119, 40, 141, 39, 94, 1119, 1141, 318, 574),
    (1535, 55, 141, 34, 88, 1535, 1565, 315, 564),
]
# The cloak and the tabard use separate strips of each illustration.
drapery = [
    (69, 555, 36, 176, 248, 492, 36, 66),
    (523, 500, 40, 156, 705, 503, 32, 78),
    (963, 555, 38, 129, 1144, 495, 44, 85),
    (1436, 540, 36, 171, 1603, 554, 39, 138),
    (106, 598, 26, 100, 261, 477, 43, 83),
    (698, 525, 43, 88, 717, 498, 40, 104),
    (1007, 484, 42, 120, 1159, 548, 42, 137),
    (1696, 549, 33, 131, 1597, 535, 51, 127),
    (76, 582, 38, 136, 278, 490, 28, 110),
    (534, 552, 32, 121, 726, 510, 37, 113),
    (960, 558, 38, 119, 1141, 486, 58, 98),
    (1429, 537, 39, 120, 1603, 550, 44, 148),
    (86, 554, 21, 128, 176, 473, 37, 72),
    (491, 529, 21, 103, 698, 488, 33, 125),
    (957, 546, 20, 129, 1145, 518, 35, 141),
    (1412, 481, 22, 92, 1557, 487, 40, 129),
]
# Exposed metal, boot, vambrace and pauldron samples.
armor = [
    (144, 707, 136, 802, 127, 344, 124, 297),
    (586, 704, 574, 806, 574, 406, 615, 250),
    (1026, 699, 1017, 798, 1013, 397, 1016, 339),
    (1493, 700, 1485, 805, 1470, 394, 1490, 211),
    (157, 720, 151, 796, 147, 378, 144, 249),
    (575, 722, 564, 798, 545, 280, 583, 188),
    (1054, 696, 1053, 802, 1033, 374, 1040, 203),
    (1502, 705, 1492, 799, 1423, 368, 1476, 217),
    (160, 709, 153, 802, 143, 332, 147, 193),
    (618, 696, 608, 790, 594, 360, 608, 196),
    (1035, 669, 1030, 787, 1080, 308, 1056, 185),
    (1500, 713, 1488, 809, 1472, 391, 1493, 233),
    (133, 707, 119, 792, 111, 366, 147, 187),
    (569, 722, 543, 788, 516, 364, 569, 274),
    (1042, 705, 1032, 790, 982, 323, 1033, 192),
    (1428, 695, 1420, 788, 1491, 300, 1461, 182),
]
RANGERS = (1, 4, 9, 12)
CLERICS = (3, 6, 11)
HELMETS = (0, 7, 11)
GOLD, BRASS, IRON, DARK, WOOD = "Gold", "Brass", "Iron", "Shadow", "Leather"
METAL, CLOTH, SKIN = "Plate", "Cloth", "Portrait"
materials = {}
for key, rgb, metallic, rough in [
    (GOLD, 0xBB873F, 0.76, 0.32),
    (BRASS, 0x96673B, 0.6, 0.46),
    (IRON, 0x9CA3A9, 0.76, 0.35),
    (DARK, 0x170F10, 0.14, 0.64),
    (WOOD, 0x492C21, 0.08, 0.67),
    ("Ruby", 0x9F1323, 0.28, 0.18),
    ("Aqua", 0x1CAEAE, 0.33, 0.2),
    ("Ivory", 0xBDB6A9, 0.58, 0.38),
    ("Onyx", 0x393441, 0.69, 0.36),
    ("Crimson", 0x89141D, 0.12, 0.64),
    ("Cinder", 0xF8420B, 0.3, 0.28),
    ("Sun", 0xFFCD6A, 0.1, 0.23),
    (METAL, 0xFFFFFF, 0.29, 0.43),
    (CLOTH, 0xFFFFFF, 0.02, 0.91),
    (SKIN, 0xFFFFFF, 0, 0.78),
]:
    m = bpy.data.materials.new(key)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = tuple(
        (((rgb >> s) & 255) / 255) ** 2.2 for s in (16, 8, 0)
    ) + (1,)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    m.use_backface_culling = False
    materials[key] = m


def mix(a, b, t):
    return a + (b - a) * t


def xyz(p):
    x, y, z = p
    return Vector((x, -z, -y)) * 0.00265


def joint(name, parent, pivot):
    global part
    part = name
    o = bpy.data.objects.new(name, None)
    collection.objects.link(o)
    o.empty_display_size = 0.035
    o["rigJoint"] = name
    if parent:
        o.parent = bones[parent][0]
        o.location = xyz(pivot) - xyz(bones[parent][1])
    bones[name] = (o, pivot)


def surface(rows, mat, wrap=False):
    """Stitch a grid. UVs accompany the vertices to allow split seams."""
    verts, faces, uv = groups[part, mat]
    first = len(verts)
    n = len(rows[0])
    for i, row in enumerate(rows):
        for j, p in enumerate(row):
            verts.append(p[:3])
            uv.append((p[3] / 1774, 1 - p[4] / 887) if len(p) > 3 else (0, 0))
            if i and (j or wrap):
                a = first + (i - 1) * n + (j - 1) % n
                b = first + (i - 1) * n + j
                faces.append((a, a + n, b + n, b))


def loft(mat, sections, tex=None, n=20, flute=0, peak=0):
    """A cross-section is (height, half width, depth radius, centre X, centre Z).
    Optional last pair gives texture centre and radius for asymmetric pieces.
    """
    rows = []
    for i, (y, w, d, x, z, *extra) in enumerate(sections):
        row = []
        for j in range(n):
            a = tau * j / n
            u, v = sin(a), cos(a)
            f = 1 + flute * cos(a * 8)
            p = (x + w * u * f, y + peak * max(0, v) ** 5, z + d * v * f)
            if tex:
                cx, cy, sx, sy = tex
                if extra:
                    cx, sx = extra
                t = (y - sections[0][0]) / max(1, sections[-1][0] - sections[0][0])
                p += (cx + sx * u, cy + sy * (2 * t - 1))
            row.append(p)
        rows.append(row)
    surface(rows, mat, True)


def orb(m, x, y, z, w, h, d, tex=None, n=12):
    loft(
        m,
        [
            (y - h * cos(a), w * sin(a), d * sin(a), x, z)
            for a in (0.02, 0.51, 1.04, pi / 2, 2.1, 2.62, pi - 0.02)
        ],
        tex,
        n,
    )


def cord(m, points, r, n=6, tex=None):
    """Tapered tubes with parallel-transported cross sections."""
    path = list(map(Vector, points))
    axis = Vector((0, 0, 1))
    rows = []
    for i, pt in enumerate(path):
        tangent = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        if abs(axis.dot(tangent)) > 0.97:
            axis = Vector((1, 0, 0))
        side = tangent.cross(axis).normalized()
        axis = side.cross(tangent)
        radius = r[i] if isinstance(r, list) else r
        row = []
        for j in range(n):
            a = tau * j / n
            p = tuple(pt + radius * (axis * cos(a) + side * sin(a)))
            if tex:
                x, y, w, h = tex
                p += (x + w * sin(a), y + h * (2 * i / (len(path) - 1) - 1))
            row.append(p)
        rows.append(row)
    surface(rows, m, True)


def ring(m, x, y, z, w, d, r, peak=0):
    cord(
        m,
        [
            (x + w * sin(a), y + peak * max(0, cos(a)) ** 5, z + d * cos(a))
            for a in [tau * i / 24 for i in range(25)]
        ],
        r,
        5,
    )


def jewel(x, y, z, r, stone=None):
    orb(BRASS, x, y, z, r, r, r * 0.44)
    orb(GOLD, x, y, z + 2, r * 0.86, r * 0.86, r * 0.46)
    orb(stone or gem, x, y, z + 4, r * 0.61, r * 0.61, r * 0.54, n=8)


def star(x, y, z, r):
    for i in range(8):
        a = i * pi / 4
        size = r * (0.6 if i % 2 else 1)
        cord(
            GOLD,
            [(x, y, z), (x + sin(a) * size, y + cos(a) * size, z - 3)],
            [r * 0.14, 0.25],
            5,
        )
    jewel(x, y, z, r * 0.19, "Sun")


def body():
    joint("Hips", "Root", (0, 411, 0))
    joint("Spine", "Hips", (0, 352, 0))
    w = width
    loft(
        SKIN if not helm else DARK,
        [(112, 26, 24, 0, 0), (175, 27, 27, 0, 0), (219, 38, 34, 0, 0)],
        (nose, chin - 6, 17, 9),
    )
    # Convex cuirass, fauld, rolled gorget and lining.
    plate = CLOTH if idx == 4 else METAL
    loft(
        plate,
        [
            (177, 37, 37, 0, 0),
            (196, w * 0.88, 51, 0, 0),
            (230, w, 65, 0, 2),
            (252, w * 0.99, 70, 0, 4),
            (288, w * 0.91, 62, 0, 2),
            (325, w * 0.76, 50, 0, 0),
            (365, w * 0.78, 52, 0, 0),
        ],
        (ch, belt - 83, w * 0.7, 79),
        32,
        0.012,
        4,
    )
    if idx != 4:
        for i in range(2):
            h = 301 + i * 22
            loft(
                METAL,
                [(h, w * 0.78, 57, 0, 0), (h + 23, w * 0.8, 55, 0, 0)],
                (ch, belt - 50 + 19 * i, 50, 10),
                24,
                0,
                9,
            )
            ring(BRASS, 0, h + 23, 0, w * 0.8, 55, 1.45, 9)
        for s in [-1, 1]:
            cord(
                trim,
                [
                    (s * w * 0.49, 194, 44),
                    (s * w * 0.83, 219, 40),
                    (s * w * 0.87, 255, 42),
                    (s * w * 0.59, 296, 49),
                    (s * w * 0.48, 344, 44),
                ],
                1.5,
            )
            for i in range(4):
                orb(
                    trim,
                    s * (w * 0.59 - 3 * i),
                    291 + 14 * i,
                    51 - i * 2.7,
                    2,
                    2,
                    2,
                    n=6,
                )
    if idx == 3:
        star(0, 245, 78, 32)
    loft(
        METAL,
        [(159, 36, 33, 0, 0), (186, 40, 40, 0, 0), (209, 63, 51, 0, 0)],
        (ch, belt - 159, 34, 15),
        24,
        0,
        8,
    )
    for h, r, d in [(160, 36, 33), (186, 41, 40), (208, 63, 51)]:
        ring(trim, 0, h, 0, r, d, 1.7, 8)
    loft(
        METAL,
        [(342, w * 0.83, 57, 0, 0), (370, w * 0.85, 58, 0, 0)],
        (ch, belt, 59, 12),
    )
    for h in (342, 369):
        ring(BRASS, 0, h, 0, w * 0.85, 58, 1.4)
    orb(METAL, 0, 356, 61, 20, 20, 7, (ch, belt, 15, 14), 18)
    cord(
        trim,
        [(18 * cos(i * pi / 12), 356 + 18 * sin(i * pi / 12), 68) for i in range(25)],
        1.9,
    )
    for s in (-1, 1):
        for x in (29, 45, 59):
            orb(
                trim,
                x * s,
                356,
                58 * sqrt(max(0.02, 1 - (x / (w * 0.86)) ** 2)),
                2,
                2,
                2,
                n=6,
            )
    joint("Mantle", "Spine", (0, 190, -34))
    cloak()


def cloak():
    cx, cy, cw, cl, *_ = drapery[idx]
    length = [
        606,
        570,
        604,
        641,
        546,
        565,
        627,
        590,
        616,
        590,
        641,
        645,
        555,
        564,
        607,
        627,
    ][idx]
    span = [
        193,
        166,
        202,
        199,
        143,
        201,
        194,
        195,
        192,
        159,
        209,
        204,
        183,
        196,
        207,
        206,
    ][idx]

    def fold(u, t):
        w = mix(width * 0.96, span, t**0.62)
        hem = min(633, length + 18) - abs(u) ** 3 * 64 + sin(16 * u) * 8
        if idx == 4 or idx >= 12:
            hem += sin(u * 52) * 21
        y = 189 + t * hem + abs(u) * 15
        z = (
            -67
            - 95 * t**1.5
            + (34 + 151 * t) * abs(u) ** 3
            + (9 + 17 * t) * cos(28 * u + 1.6 * t)
        )
        return (
            u * w + sin(t * 3) * 11 * t,
            y,
            z,
            cx + cw * sin(4.5 * u),
            cy + cl * (2 * t - 1),
        )

    surface([[fold(j / 36 - 1, i / 24) for j in range(73)] for i in range(25)], CLOTH)
    for t in (0.969, 0.992):
        cord(trim, [fold(j / 36 - 1, t)[:3] for j in range(73)], 1.15, 4)
    for s in (-1, 1):
        cord(trim, [fold(s, i / 24)[:3] for i in range(25)], 1.25, 4)
    # Folds of cloth gathering around the clasp.
    for s in (-1, 1):
        if idx in (2, 5, 10, 13):
            fur(s)
        elif idx in (0, 1, 3, 7, 9, 11):
            shawl(s)
        else:
            for j in range(2):
                cord(
                    CLOTH,
                    [
                        (s * 14, 201 + 6 * j, 54),
                        (s * 58, 184 + 14 * j, 49),
                        (s * (width + 6), 188 + 19 * j, 27),
                        (s * (width + 43), 225 + 21 * j, -3),
                        (s * (width + 53), 299 + 31 * j, -17),
                        (s * (width + 52), 398 + 29 * j, -46),
                    ],
                    [9, 17, 24, 23, 17, 2],
                    10,
                    (cx, cy, cw, cl),
                )
    brooch = (-1 if idx in (0, 7, 8) else 1) * (24 if idx == 11 else 43)
    jewel(brooch, 204, 81, 16)
    if idx == 11:
        star(brooch, 204, 94, 14)


def shawl(s):
    # The long side of the mantle fans out from the brooch, over the
    # pauldron and down behind the arm. U follows the embroidered hem.
    left = idx in (0, 7, 8)
    anchor = -41 if left else 41
    span = width + 65
    long = (s == 1) == left
    if idx == 11:
        anchor = 24

    def point(u, v):
        fall = 141 if long else 84
        x = mix(anchor, s * span, sin(u * 1.48)) + s * 16 * sin(u * pi) * (0.45 - v)
        y = 200 - 28 * sin(u * pi) + u**3 * 91 + (10 + fall * u) * v
        z = 75 + 6 * sin(14 * v + 3 * u) + 14 * sin(pi * u) - 124 * u**5
        if idx == 11:
            tx = mix(1592, 1427 if long else 1667, u)
            ty = (
                191
                - 19 * sin(u * pi)
                + u * u * (67 if long else 17)
                + v * (15 + (92 if long else 29) * u)
            )
        else:
            cx, cy, cw, cl, *_ = drapery[idx]
            tx = cx + cw * (2 * v - 1)
            ty = cy + cl * (2 * u - 1)
        return (x, y, z, tx, ty)

    rows = [[point(j / 32, i / 18) for j in range(33)] for i in range(19)]
    surface(rows[::s], CLOTH)
    for v in (0.04, 0.56, 0.94, 0.995):
        cord(
            trim,
            [point(j / 32, v)[:3] for j in range(33)],
            1.26 if v > 0.9 else 0.72,
            5,
        )
    if long and idx in (1, 9, 11):
        for j in range(15):
            u = 0.07 + 0.051 * j
            px, py, pz = point(u, 0.81)[:3]
            qx, qy, qz = point(u + 0.057, 0.67)[:3]
            cord(
                GOLD,
                [
                    (px, py, pz + 1),
                    ((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2 + 4),
                    (qx, qy, qz + 1),
                ],
                [0.21, 2.1, 0.1],
                5,
            )


def fur(s):
    # Layered pelt and tufts over the shoulders, ermine spots for Edric.
    swatch = {
        13: (558, 178, 38, 24),
        2: (1019, 199, 41, 23),
        5: (549, 156, 34, 14),
        10: (1016, 165, 33, 16),
    }[idx]
    for i in range(20):
        a = i * pi / 19
        x = s * (62 + 75 * sin(a))
        z = 55 * cos(a)
        y = 177 + 41 * sin(a) ** 3
        orb(CLOTH, x, y, z, 30, 31, 28, swatch, 8)
        for k in range(4):
            q = x + s * rng.uniform(8, 24)
            h = y + rng.uniform(-27, 20)
            f = z + rng.uniform(-22, 22)
            cord(
                CLOTH,
                [(x, y, z), (q, h, f), (q + s * 14, h + rng.uniform(8, 41), f + 4)],
                [12, 9, 0.3],
                5,
                swatch,
            )
        if idx == 10:
            orb(DARK, x + 22 * s, y - 15, z, 4, 7, 5, n=6)
    if idx == 2 and s < 0:
        orb(CLOTH, -95, 226, 66, 33, 40, 28, (1045, 220, 25, 31))
        orb(CLOTH, -86, 243, 92, 17, 17, 22, (1061, 242, 14, 12))
        orb(DARK, -82, 249, 111, 8, 6, 6)
        for a in (-1, 1):
            orb(GOLD, -95 + a * 14, 222, 92, 3, 2, 2, n=6)
            cord(
                CLOTH,
                [(-95 + a * 19, 209, 64), (-95 + a * 29, 176, 63)],
                [12, 1],
                6,
                swatch,
            )


def tabard():
    global part
    part = "Hips"
    _, _, _, _, x, y, w, h = drapery[idx]
    span = [50, 47, 63, 59, 61, 72, 52, 61, 40, 54, 67, 61, 66, 56, 52, 61][idx]
    end = [
        577,
        593,
        615,
        722,
        590,
        626,
        703,
        698,
        605,
        667,
        610,
        705,
        604,
        662,
        686,
        635,
    ][idx]

    def pleat(u, t):
        tip = abs(u) * (-28 if idx in (1, 5, 6, 9, 11) else 7)
        if idx == 4 or idx >= 12:
            tip += sin(u * 24) * 12
        return (
            u * span * (0.71 + 0.29 * t),
            366 + t * (end - 366 + tip),
            59 + 34 * t - 15 * u * u + (4 + 5 * t) * cos(10 * u + t),
            x + w * u,
            y + h * (2 * t - 1),
        )

    surface([[pleat(i / 16 - 1, j / 16) for i in range(33)] for j in range(17)], CLOTH)
    if idx != 4:
        for u in (-1, -0.91, 0.91, 1):
            cord(trim, [pleat(u, j / 16)[:3] for j in range(17)], 1, 4)
        cord(trim, [pleat(i / 16 - 1, 0.99)[:3] for i in range(33)], 1.5)
    loft(
        CLOTH,
        [
            (361, width * 0.83, 55, 0, 0),
            (423, width, 61, 0, 0),
            (495, width * 1.04, 62, 0, 0),
        ],
        (x, y, w, h),
        24,
        0.05,
    )


def leg(s):
    ax, ay, bx, by, *_ = armor[idx]
    k = width * 0.49
    q = width * 0.8
    size = 0.89 if slender else 1
    joint("Thigh" + side, "Hips", (s * k, 402, 0))
    loft(
        CLOTH,
        [
            (381, 41, 47, s * k, 0),
            (454, 45, 49, s * (k + 4), 0),
            (549, 36, 39, s * (q - 4), 9),
            (602, 29, 33, s * q, 11),
        ],
        (ax, ay, 23, 61),
    )
    if idx != 4:
        for j in range(4):
            h = 370 + 35 * j
            px = s * (k + j * 5 + 10)
            r = (42 - j) * size
            loft(
                METAL,
                [
                    (h, r, 52, px, 0),
                    (h + 27, r + 4, 56, px, 0),
                    (h + 48, r + 5, 57, px, 0),
                ],
                (ch - 58 if idx in (0, 8) else ch + 53, belt + 57 + j * 19, 24, 20),
                20,
                0,
                13,
            )
            ring(trim, px, h + 48, 0, r + 5, 57, 1.45, 13)
            for a in (-1, 1):
                orb(trim, px + a * 24, h + 41, 49, 2.4, 2.4, 2.4, n=6)
    joint("Knee" + side, "Thigh" + side, (s * q, 594, 11))
    ankle = s * width * 1.19
    px = s * q
    if idx != 4:
        for j in (1, 0):
            loft(
                METAL,
                [
                    (538 + j * 38, 28, 21, px, 29),
                    (564 + j * 38, 41 * size, 36, px, 29),
                    (593 + j * 38, 34 * size, 33, px, 29),
                    (613 + j * 38, 30 * size, 22, px, 29),
                ],
                (ax + 9, knee, 24, 33),
                16,
                0.018,
                14,
            )
            ring(trim, px, 613 + j * 38, 29, 30 * size, 22, 1.55, 14)
    loft(
        METAL,
        [
            (599, 30 * size, 36, px, 9),
            (646, 38 * size, 44, mix(px, ankle, 0.25), 0),
            (683, 35 * size, 40, mix(px, ankle, 0.48), -4),
            (759, 24 * size, 27, ankle, -5),
            (798, 29 * size, 30, ankle, 0),
        ],
        (ax, ay, 20, 62),
        20,
        0.023,
        6,
    )
    for h in [644, 666, 724, 756, 780] if idx in (1, 2, 4) else [644, 764, 781]:
        r = (38 if h < 700 else 28) * size
        ring(
            WOOD if idx in (1, 2, 4) else trim,
            mix(px, ankle, min(1, (h - 600) / 159)),
            h,
            0,
            r,
            r + 6,
            3,
        )
    if idx == 2:
        orb(CLOTH, mix(px, ankle, 0.46), 674, 0, 46, 34, 51, (1021, 672, 30, 21))
    # Sabatons with overlapping toe plates and a separate sole.
    loft(
        DARK,
        [
            (817, 35, 68, ankle + s * 9, 26),
            (836, 35, 69, ankle + s * 9, 26),
            (839, 33, 65, ankle + s * 9, 26),
        ],
    )
    for i in range(4):
        x = ankle + s * i * 5
        h = 768 + 12 * i
        z = 4 + i * 21
        loft(
            METAL,
            [
                (h, 21, 20, x, z),
                (h + 12, 29, 32, x, z),
                (824, 33, 37, x, z),
                (830, 31, 35, x, z),
            ],
            (bx, by, 21, 23),
            16,
        )
        ring(trim, x, h + 11, z, 29, 32, 1.3)


def arm(s):
    fx, fy, sx, sy = armor[idx][4:]
    a = s * (width + 6)
    b = s * (width + 38)
    # Pin the grip in the painted rest pose. Elbows bend forward.
    hand = {
        0: (-60, 394, 123),
        5: (-109, 386, 125),
        8: (-73, 395, 118),
        2: (-129, 459, 86),
        7: (-135, 443, 92),
        10: (-23, 372, 136),
        13: (-130, 446, 91),
        14: (-89, 390, 125),
        15: (-18, 346, 146),
    }.get(idx, (a - 15, 473, 48))
    if s > 0:
        hand = (b + 4, 470, 55)
        if idx in CLERICS:
            hand = (156, 329, 116)
        if idx in RANGERS:
            hand = (154, 408, 104)
        if idx in (0, 8, 14):
            hand = (127, 399, 114)
        if idx == 15:
            hand = (17, 382, 146)
        if idx == 10:
            hand = (24, 379, 137)
    x, y, z = hand
    joint("Arm" + side, "Spine", (a, 228, 0))
    loft(
        CLOTH,
        [(206, 31, 39, a, 0), (273, 36, 41, a + s * 16, 0), (344, 28, 30, b, 16)],
        (sx, sy, 19, 30),
    )
    if idx != 4:
        for j in reversed(range(3)):
            h = 187 + j * 32
            r = (54 - j * 6) * (0.79 if slender else 1)
            p = a + j * s * 10
            loft(
                METAL,
                [
                    (h - 6, 9, 12, p, 0),
                    (h + 4, r * 0.61, r * 0.74, p, 0),
                    (h + 22, r * 0.91, r, p, 0),
                    (h + 45, r, 1.08 * r, p, 0),
                    (h + 53, r + 2, 1.11 * r, p, 0),
                ],
                (sx, sy, 31, 23),
                24,
                0.02,
                6,
            )
            ring(trim, p, h + 53, 0, r + 2, r * 1.11, 1.9, 6)
            for i in (-1, 0, 1):
                orb(
                    trim,
                    p + i * r * 0.56,
                    h + 44,
                    r * (1.09 - 0.19 * abs(i)),
                    2.5,
                    2.5,
                    2,
                    n=6,
                )
    if idx in (14, 15):
        for i in range(4):
            q = a + s * (12 * i)
            cord(
                "Onyx",
                [(q, 213, 25), (q + s * (19 + 6 * i), 138 + i * 21, 31)],
                [17, 0.3],
                7,
            )
            if idx == 15:
                cord(
                    "Cinder",
                    [(q, 212, 41), (q + s * (15 + 4 * i), 156 + i * 19, 35)],
                    [1.7, 0.1],
                )
    joint("Elbow" + side, "Arm" + side, (b, 336, 16))
    orb(METAL, b, 336, 16, 34, 37, 35, (fx, fy, 21, 23))
    path = [
        tuple(mix(u, v, t) for u, v in zip((b, 336, 16), hand))
        for t in (0, 0.21, 0.53, 0.83, 1)
    ]
    cord(METAL, path, [28, 34, 27, 20, 19], 16, (fx, fy, 17, 38))
    for t, r in ((0.19, 35), (0.78, 23), (0.86, 23)):
        cord(
            trim,
            [
                tuple(mix(u, v, j) for u, v in zip((b, 336, 16), hand))
                for j in (t, t + 0.025)
            ],
            r,
            16,
        )
    joint("Grip" + side, "Elbow" + side, hand)
    # Thumb and individual knuckles wrap the haft. Unoccupied hands
    # hang at the hip with the fingers naturally curled.
    open_hand = (s < 0 and idx in RANGERS + CLERICS) or (s > 0 and idx in (2, 5, 7, 13))
    if open_hand:
        orb(WOOD, x, y, z, 18, 23, 16)
        for i in range(4):
            q = x + s * (i - 1.5) * 8
            length = 40 - abs(i - 1) * 4
            cord(
                METAL,
                [
                    (q, y, z + 8),
                    (q, y + 20, z + 12),
                    (q - s * 3, y + length, z + 8),
                    (q - s * 6, y + length + 3, z + 1),
                ],
                [5.3, 5, 4.6, 2.4],
                7,
                (fx, fy, 9, 16),
            )
        cord(
            METAL,
            [
                (x - s * 14, y - 7, z + 5),
                (x - s * 20, y + 4, z + 12),
                (x - s * 17, y + 18, z + 16),
            ],
            [7, 6, 3],
            8,
            (fx, fy, 6, 9),
        )
        return
    orb(WOOD, x, y, z, 22, 25, 22)
    for i in range(4):
        h = y - 15 + i * 10
        cord(
            METAL,
            [
                (x + s * 18, h, z),
                (x + s * 14, h - 3, z + 15),
                (x + s * 5, h - 2, z + 21),
                (x - s * 10, h + 2, z + 18),
                (x - s * (16 - i), h + 4, z + 8),
            ],
            [6, 7, 5.8, 5.5, 4],
            7,
            (fx, fy, 12, 17),
        )
    cord(
        METAL,
        [
            (x - s * 17, y - 13, z + 9),
            (x - s * 13, y - 17, z + 21),
            (x + s * 3, y - 9, z + 25),
        ],
        [8, 8, 5],
        9,
        (fx, fy, 10, 14),
    )
    if s < 0:
        if idx in (0, 8, 14):
            sword(*hand)
        if idx in (7, 2, 10, 13, 15):
            axe(*hand)
        if idx == 5:
            shield(*hand)
    else:
        if idx in (0, 8, 14):
            shield(*hand)
        if idx in RANGERS:
            bow(*hand)
        if idx in CLERICS:
            staff(*hand)


def fragment(label):
    global part
    part = "Helm" + label
    bones[part] = bones["Head"]


def seraph_helm():
    """Ivory skull, flared cheek guards, a cut T-shaped ocular and two
    articulated tiers of chased pinions. The same parts form the relic."""
    fragment("Liner")
    loft(
        DARK,
        [
            (74, 29, 30, 0, 0),
            (94, 38, 43, 0, 0),
            (104, 35, 39, 0, 0),
            (129, 29, 30, 0, 0),
            (147, 28, 37, 0, 0),
        ],
        n=40,
    )

    def dome(a, t):
        u, v = sin(a), cos(a)
        r = sin(t * pi * 0.49) ** 0.78
        crest = max(0, v) ** 16
        return (
            42 * r * u,
            52
            + 43 * t**1.25
            + 9 * abs(u) * t**3
            - 5 * max(v, 0) * t
            + crest * 4 * t**4,
            (44 * v + crest * 8) * r - 3 + 4 * t,
        )

    fragment("Crown")
    surface(
        [[dome(j * tau / 56, i / 16) for j in range(56)] for i in range(17)],
        "Ivory",
        True,
    )
    for t, r in [(1, 2), (0.932, 0.68), (0.71, 1.35), (0.65, 0.46)]:
        cord(GOLD, [dome(j * tau / 56, t) for j in range(57)], r, 8)
    for s in (-1, 1):
        # The cheek bows forward at the nose and rolls out at the jaw.
        fragment("Guard" + str(s))

        def visor(u, t, s=s):
            a = u * pi
            front = max(0, cos(a))
            ridge = front**12
            w = 41.5 - 6 * sin(pi * t) + 1.4 * t
            x = sin(a) * w + (5.2 - 3.85 * t) * front**22
            y = 100 + 8 * sin(a) ** 2 + 5 * front**24 + 41 * t + 11 * ridge * t
            z = (w + 1) * cos(a) + ridge * (11 + 5 * t)
            return (s * x, y, z)

        rows = [[visor(j / 44, i / 12) for j in range(45)] for i in range(13)]
        surface([row[::s] for row in rows], "Ivory")
        for t, r in [(0, 1.55), (0.084, 0.59), (0.935, 0.57), (1, 1.54)]:
            cord(GOLD, [visor(i / 44, t) for i in range(45)], r, 7)
        cord(GOLD, [visor(0, i / 16) for i in range(17)], 1.48, 7)
        for u in (0.026, 0.31, 0.334, 0.68):
            cord(GOLD, [visor(u, i / 16) for i in range(17)], 0.64)
        # Gold acanthus inlays follow the actual curved plate.
        for j in range(3):
            cx = 0.105 + 0.034 * j
            cy = 0.33 + 0.185 * j
            for mirror in (-1, 1):
                leaf = [
                    visor(
                        cx + 0.012 * k + mirror * 0.021 * sin(k * pi / 6),
                        cy - 0.025 * k,
                    )
                    for k in range(7)
                ]
                cord(GOLD, leaf, [0.7, 0.98, 1.3, 1.1, 0.8, 0.51, 0.12], 6)
            orb(BRASS, *visor(cx - 0.017, cy + 0.022), 1.1, 1.1, 1.1, n=7)
        cord(
            BRASS,
            [
                visor(0.074 + 0.092 * t, 0.18 + 0.66 * t)
                for t in (0, 0.25, 0.5, 0.75, 1)
            ],
            0.65,
        )
        for j in range(3):
            for k in range(3):
                u = 0.23 + k * 0.028
                cord(
                    GOLD,
                    [
                        visor(u, 0.81 - j * 0.19),
                        visor(u + 0.018, 0.72 - j * 0.19),
                        visor(u + 0.01, 0.68 - j * 0.19),
                    ],
                    [0.3, 1.1, 0.1],
                    5,
                )
        for i in range(9):
            pt = visor(0.089 + i * 0.098, 0.914)
            orb(GOLD, *pt, 1.17, 1.17, 1.17, n=6)
        fragment("Brow" + str(s))
        for a in (0.19, 0.25, 1.29, 1.85, 2.77):
            cord(
                GOLD, [dome(s * a, i / 14) for i in range(15)], 1 if a == 0.19 else 0.66
            )
        for i in range(9):
            a = 0.32 + i * 0.113
            cord(
                GOLD,
                [
                    dome(s * a, 0.75),
                    dome(s * (a + 0.11), 0.82),
                    dome(s * (a + 0.15), 0.88),
                ],
                [0.18, 1.25, 0.12],
                6,
            )
            orb(GOLD, *dome(s * a, 0.615), 1.25, 1.25, 1.25, n=6)
        fragment("Temple" + str(s))
        orb(BRASS, 41 * s, 103, -2, 7, 17, 17)
        orb(GOLD, 46 * s, 103, -2, 4, 14, 14)
        orb("Ivory", 48 * s, 103, -2, 4, 11, 11)
        # Each pinion has a raised keel and bevelled vanes. Sweep tips back.
        for j in range(11):
            fragment(("Left" if s < 0 else "Right") + str(j))
            length = 1 - j / 12
            start = Vector((s * (36 + j * 0.12), 92 + j * 1.16, 7 + j * 0.97))
            tip = Vector(
                (
                    s * (60 + 20 * sin(j * 0.38) - j * 0.38),
                    27 + j * 10.25,
                    -22 + j * 1.6,
                )
            )
            control = Vector(
                (
                    s * (abs(tip.x) - 7 * length + 3),
                    mix(start.y, tip.y, 0.32),
                    9 + j * 0.7,
                )
            )
            line = []
            rows = []
            for k in range(13):
                t = k / 12
                c = start * (1 - t) ** 2 + control * 2 * t * (1 - t) + tip * t * t
                axis = (control - start).lerp(tip - control, t).normalized()
                across = Vector((-axis.y, axis.x, 0)).normalized()
                r = (5.1 + 2.7 * length) * sin(pi * t) ** 0.77 + 0.16
                line.append(tuple(c + Vector((0, 0, r * 0.31))))
                rows.append(
                    [
                        tuple(c + across * r * u + Vector((0, 0, r * height)))
                        for u, height in [
                            (-1, 0),
                            (-0.83, 0.08),
                            (0, 0.32),
                            (0.86, 0.06),
                            (1, 0),
                            (0, -0.22),
                        ]
                    ]
                )
            surface(rows, "Ivory", True)
            for k in (3, 5, 7, 9):
                for edge in (0, 4):
                    cord(BRASS, [line[k], rows[k + 1][edge]], [0.33, 0.08], 4)
            cord(GOLD, line, [0.91 * (1 - k / 14) for k in range(13)], 5)
            cord(GOLD, [row[0] for row in rows], 0.48, 4)
            cord(BRASS, [row[4] for row in rows], 0.52, 4)
    fragment("Spine")
    cord(
        GOLD,
        [dome(0, i / 16) for i in range(17)] + [(0, 99, 53), (0, 106, 52)],
        [2 + 1.6 * sin(i * 0.36) ** 2 for i in range(17)] + [2, 0.13],
        9,
    )
    for i in range(4):
        orb(GOLD, *dome(0, 0.35 + i * 0.175), 3.7, 3.8, 3.8, n=10)
    star(0, 77, 46, 9)


def closed_helm():
    black = idx in (7, 14)
    fragment("Shell")
    if black:
        tex = (1116, 90, 36, 47) if idx == 14 else (1552, 88, 36, 49)
    else:
        tex = (232, 137, 33, 45)
    loft(
        METAL,
        [
            (50, 2, 3, 0, -1),
            (63, 29, 31, 0, 0),
            (78, 39, 41, 0, 0),
            (96, 43, 48, 0, 0),
            (130, 37, 43, 0, 0),
            (149, 42, 47, 0, 0),
        ],
        tex,
        32,
        0.012,
        6,
    )
    for h, w, d in ((77, 39, 41), (94, 43, 48), (148, 42, 47)):
        ring(trim, 0, h, 0, w, d, 1.6, 6)
    cord(
        trim,
        [
            (0, 50, 0),
            (0, 64, 33),
            (0, 79, 43),
            (0, 100, 50),
            (0, 138, 46),
            (0, 155, 48),
        ],
        2.3,
    )
    for s in (-1, 1):
        cord(
            DARK,
            [(s * 4, 99, 49), (s * 18, 97, 45), (s * 33, 97, 32), (s * 42, 98, 12)],
            3.3,
        )
        for j in range(4):
            a = 0.26 + j * 0.24
            if black:
                cord(
                    DARK,
                    [
                        (s * 43 * sin(a), 103, 48 * cos(a)),
                        (s * 37 * sin(a), 131, 43 * cos(a)),
                        (s * 40 * sin(a), 142, 46 * cos(a)),
                    ],
                    [2.5, 2, 0.8],
                )
            else:
                for k, r in enumerate((41, 39, 38, 40)):
                    orb(
                        DARK,
                        s * r * sin(a),
                        107 + k * 10,
                        (r + 5) * cos(a),
                        2.3,
                        2.7,
                        2.4,
                        n=6,
                    )
            orb(trim, s * 39 * sin(a), 81, 43 * cos(a), 1.8, 1.8, 1.8, n=6)
    if idx == 0:
        loft(GOLD, [(34, 7, 7, 0, 0), (50, 6, 6, 0, 0), (57, 11, 11, 0, 0)])
        for j in range(37):
            x = rng.uniform(-1, 1)
            y = rng.uniform(-9, 6)
            z = rng.uniform(-16, 10)
            cord(
                CLOTH,
                [
                    (0, 37, 0),
                    (12 * x, 16 + y, z),
                    (30 * x + 7, 2 + y, z - 20),
                    (x * 39 + 12, 9 + y, z - 53),
                    (40 * x + 17, 42 + y, z - 82),
                    (x * 35 + 27, 98 + y * 3, z - 103),
                    (x * 28 + 31, 140 + y * 4, z - 110),
                ],
                [2, 6, 7, 7, 6, 3, 0.2],
                6,
                (243, 51, 21, 14),
            )


def face():
    # Cranium, mandible, orbital recesses, cheekbones, lips and nasal bridge.
    # Sample the original painted face only across the facial hemisphere.
    top = 59
    bottom = 155
    rows = []
    for i in range(41):
        t = i / 40
        y = mix(top, bottom, t)
        breadth = (40 if not slender else 35) * sin(pi * t) ** 0.38
        if t > 0.7:
            breadth *= 1 - (t - 0.7) * 0.81
        d = 43 * sin(pi * t) ** 0.43
        row = []
        for j in range(37):
            a = (j / 36 - 0.5) * pi
            u, v = sin(a), cos(a)
            x = breadth * u

            def bell(cx, cy, w, h, x=x, y=y):
                return exp(-(((abs(x) - cx) / w) ** 2) - ((y - cy) / h) ** 2)

            sculpt = (
                5 * bell(15, 100, 11, 4)
                - 4 * bell(15, 107, 9, 6)
                + 5 * bell(19, 116, 8, 7)
            )
            sculpt += (
                11 * bell(0, 118, 5, 7)
                + 6 * bell(0, 109, 4, 12)
                + 3 * bell(0, 134, 13, 5)
            )
            sculpt += 5 * bell(0, 146, 11, 7)
            z = d * v + sculpt * v + max(t - 0.6, 0) * 68 - 4
            ty = mix(crown, eyes, t * 2) if t < 0.5 else mix(eyes, chin, t * 2 - 1)
            tx = mix(hx, nose, v) + x * radius / (41 if not slender else 36)
            row.append((x, y, z, tx, ty))
        rows.append(row)
    surface(rows, SKIN)
    # Back of the skull gets hair, or clean scalp for Osric.
    swatch = hair[idx]
    surface(
        [
            [
                (-x, y, -z * 0.83, swatch[0] + x * 0.32, swatch[1] + (y - 108) * 0.24)
                for x, y, z, _, _ in row
            ]
            for row in rows
        ],
        CLOTH if idx != 5 else SKIN,
    )
    for s in (-1, 1):
        orb(SKIN, 36 * s, 114, -1, 6, 12, 8, (hx + s * radius * 0.68, eyes + 13, 4, 8))
        if idx in (6, 9):
            jewel(38 * s, 134, 6, 5)
    if idx in (2, 5, 8, 10):
        length = {2: 34, 5: 75, 8: 27, 10: 38}[idx]
        for j in range(-9, 10):
            u = j / 9
            h = abs(u)
            x = 34 * u
            z = 47 - 26 * h * h
            cord(
                CLOTH,
                [
                    (x, 137 - 14 * h, z - 5),
                    (x * 0.95, 145 - 9 * h, z - 0.4),
                    (x * 0.74, 140 + length * (1 - h * 0.48), z - 6),
                ],
                [6, 7, 0.6],
                7,
                (hx + u * 24, chin - 9, 6, 7),
            )
        if idx == 5:
            for j in range(7):
                orb(CLOTH, 4 * (-1) ** j, 179 + j * 8, 49, 10, 9, 8, (684, 134, 9, 14))
            ring(GOLD, 0, 220, 49, 11, 10, 3)
    if idx == 10:
        loft(GOLD, [(65, 43, 49, 0, 0), (79, 45, 48, 0, 0), (89, 46, 49, 0, 0)])
        for y in (67, 86):
            ring(BRASS, 0, y, 0, 46, 50, 2.4)
        for j in range(12):
            a = j * tau / 12
            x, z = 44 * sin(a), 48 * cos(a)
            cord(
                GOLD, [(x, 70, z), (x * 1.07, 42 + 9 * (j % 2), z * 1.07)], [10, 0.6], 8
            )
            orb("Ruby", x * 1.06, 72, z * 1.06, 5, 6, 5, n=8)
    if idx != 5 and idx < 12:
        locks(swatch)


hair = {
    12: (220, 82, 8, 7),
    13: (638, 69, 7, 7),
    1: (639, 122, 10, 20),
    2: (1071, 126, 9, 25),
    3: (1512, 130, 9, 21),
    4: (201, 61, 12, 15),
    5: (665, 55, 14, 7),
    6: (1070, 98, 13, 20),
    8: (200, 79, 6, 13),
    9: (626, 110, 12, 29),
    10: (1074, 105, 8, 18),
    11: (1528, 147, 7, 15),
}


def locks(tex):
    long = idx in (1, 3, 9, 11)
    if idx != 11:
        orb(CLOTH, 0, 76, -9, 42, 27, 42, tex, 24)
        for j in range(26):
            a = tau * j / 26
            curl = idx in (2, 4, 6, 9)
            x = rng.uniform(-7, 7)
            h = rng.uniform(40, 54) if curl else rng.uniform(46, 57)
            if cos(a) > 0.3:
                h -= 6
            cord(
                CLOTH,
                [
                    (x, 59, -5),
                    (x + 18 * sin(a), h, 19 * cos(a)),
                    (x + 32 * sin(a), h + 9, 29 * cos(a)),
                    (41 * sin(a) + 7 * cos(a), 74 + 6 * sin(3 * a), 34 * cos(a)),
                    (
                        38 * sin(a) + 13 * cos(a),
                        70 + 6 * sin(j) + 14 * abs(sin(a)),
                        31 * cos(a),
                    ),
                ],
                [5, 7, 10, 7, 1],
                7,
                tex,
            )
            if curl:
                orb(
                    CLOTH,
                    41 * sin(a),
                    79 + rng.uniform(-14, 10),
                    34 * cos(a) - 4,
                    10,
                    12,
                    10,
                    tex,
                    9,
                )
    orb(CLOTH, 0, 113, -23, 34, 32, 23, tex, 20)
    for i in range(40):
        a = (i / 39 - 0.5) * 3.94
        s = -1 if a < 0 else 1
        length = rng.uniform(138, 208) if long else rng.uniform(62, 95)
        if idx == 8:
            length *= 0.69
        path = []
        for j in range(10):
            t = j / 9
            r = 41 + sin(t * 16 + i) * 4 + 14 * t * long
            x = r * sin(a) + s * sin(t * 13 + i) * t * (13 if long else 9)
            z = -cos(a) * r - 8 + cos(j + i) * 4
            path.append(
                (
                    x * (0.46 + 0.54 * min(1, t * 3)),
                    (128 if idx == 11 else 56) + t * length,
                    z,
                )
            )
        cord(CLOTH, path, [6, 11, 12, 10, 9, 8, 7, 6, 4, 0.4], 6, tex)
    if idx != 11:
        for s in (-1, 1):
            for j in range(6):
                h = 54 + j * 3
                cord(
                    CLOTH,
                    [
                        (s * 3, h, 15),
                        (s * 20, h + 5, 28),
                        (s * 34, h + 14, 21),
                        (s * 40, h + 33, 17),
                        (s * 42, h + 55, 13),
                    ],
                    [5, 7, 7, 6, 0.6],
                    7,
                    tex,
                )
    if idx in (1, 3, 6, 9):
        for s in (-1, 1):
            for i in range(11):
                path = []
                for j in range(14):
                    t = j / 13
                    a = t * 11 + i * 0.5
                    x = s * (33 + 9 * sin(a) + t * (32 + i * 1.4))
                    y = 70 + t * (87 + i * 7)
                    z = 13 + cos(a) * 5 + t * (36 - i * 4)
                    path.append((x, y, z))
                cord(CLOTH, path, [5 * (1 - j / 14) for j in range(14)], 7, tex)
    if idx == 1:
        for j in range(14):
            orb(
                CLOTH,
                -43 + (-1) ** j * 5,
                130 + 8 * j,
                min(74, 8 + j * 6.4),
                11,
                11,
                12,
                tex,
            )
        ring(BRASS, -43, 233, 74, 11, 11, 3)


def enemy_head():
    if idx == 14:
        closed_helm()
        for s in (-1, 1):
            cord(
                "Cinder",
                [(s * 4, 100, 54), (s * 18, 97, 49), (s * 33, 95, 36)],
                [1, 2.4, 0.4],
            )
        for i in range(10):
            a = tau * i / 10
            cord(
                "Onyx",
                [
                    (36 * sin(a), 82, 39 * cos(a)),
                    (48 * sin(a), 48 + 12 * (i % 2), 52 * cos(a)),
                ],
                [9, 0.2],
            )
        return
    # Hood and mail coif wrap around the sides of the head, leaving the
    # eyes clear. The king's crown sits over a separate skeletal jaw.
    tex = {12: (211, 76, 15, 12), 13: (638, 67, 8, 7), 15: (1499, 132, 9, 21)}[idx]
    mail = idx == 13
    fabric = METAL if mail else CLOTH
    rows = []
    for j in range(19):
        t = j / 18
        row = []
        for i in range(41):
            u = i / 20 - 1
            a = u * (pi - 1.11 * min(1, t * 3) ** 0.5)
            r = (51 + 6 * sin(15 * u) * t + 20 * t**4) * min(1, sqrt(t * 4))
            if mail or idx == 15:
                r *= 0.82
            x = r * sin(a)
            y = 40 + 154 * t - 15 * abs(u) ** 3 + 4 * sin(11 * u) * t
            z = -r * cos(a) + abs(u) ** 5 * (18 + 22 * (1 - t))
            if mail or idx == 15:
                y += 17
                z -= 13
                if mail:
                    x *= 1.02
                    y += 5 * (1 - t)
            row.append(
                (x, y, z, tex[0] + tex[2] * sin(5 * u), tex[1] + tex[3] * (2 * t - 1))
            )
        rows.append(row)
    surface(rows, fabric)
    for k in (0, -1):
        cord(fabric, [row[k][:3] for row in rows], 4, 7, tex)
    if idx == 15:
        loft(
            SKIN,
            [
                (61, 27, 34, 0, 0),
                (86, 38, 43, 0, 0),
                (108, 34, 44, 0, 0),
                (126, 25, 36, 0, 2),
                (148, 21, 35, 0, 5),
                (153, 14, 24, 0, 6),
            ],
            (1535, 102, 25, 30),
            32,
        )
        for s in (-1, 1):
            orb(DARK, s * 16, 99, 39, 12, 10, 6)
            orb("Cinder", s * 16, 99, 45, 2, 1.3, 1)
            orb(SKIN, s * 23, 115, 31, 9, 8, 8, (1549, 103, 7, 6))
            cord(DARK, [(s * 4, 117, 43), (0, 105, 43)], [4, 0.3])
        for i in range(-4, 5):
            orb(
                SKIN,
                i * 4.5,
                131,
                43 - 0.04 * (i * 4.5) ** 2,
                2,
                5,
                4,
                (1536, 111, 3, 3),
                7,
            )
        ring(IRON, 0, 72, 0, 51, 53, 4)
        ring("Onyx", 0, 61, 0, 52, 54, 6)
        for i in range(13):
            a = tau * i / 13
            cord(
                "Onyx",
                [
                    (50 * sin(a), 73, 53 * cos(a)),
                    (59 * sin(a), 13 + 19 * (i % 2), 63 * cos(a)),
                ],
                [9, 0.25],
            )
        jewel(0, 61, 55, 11, "Ruby")
    else:
        face()
        if mail:
            for j in range(-8, 9):
                cord(
                    CLOTH,
                    [
                        (j * 4, 130, 39 - abs(j) * 2),
                        (j * 3, 147, 44 - abs(j)),
                        (j * 5, 200 - abs(j) * 6, 55),
                    ],
                    [6, 9, 1],
                    7,
                    (670 + j * 3, 132, 8, 12),
                )
            for s in (-1, 1):
                for i in range(7):
                    orb(
                        CLOTH,
                        s * (19 + 4 * i) + 3 * (-1) ** i,
                        149 + 9 * i,
                        51 + i * 3,
                        8,
                        9,
                        8,
                        (662, 142, 8, 12),
                    )
                ring(BRASS, s * 38, 192, 65, 10, 10, 3)
            for i in range(-9, 10):
                a = i * 0.125
                orb(IRON, 42 * sin(a), 70 + 12 * abs(a), 45 * cos(a), 3, 3, 4, n=6)
        else:
            for j in range(4):
                cord(
                    CLOTH,
                    [
                        (-35, 124 + j * 10, 19),
                        (0, 123 + j * 10, 52),
                        (35, 120 + j * 10, 19),
                    ],
                    [11, 10, 13],
                    10,
                    (234, 138, 20, 11),
                )


def head():
    joint("Head", "Spine", (0, 164, 0))
    if idx >= 12:
        enemy_head()
    elif idx == 11:
        locks(hair[idx])
        seraph_helm()
    elif helm:
        closed_helm()
    else:
        face()


def sword(x, y, z):
    cord(WOOD, [(x, y - 49, z), (x, y + 67, z)], 9)
    jewel(x, y - 48, z, 12, BRASS)
    cord(GOLD, [(x + v, y + 61 + v * v * 0.002, z) for v in range(-52, 53, 13)], 7, 8)
    jewel(x, y + 64, z + 2, 12)
    loft(
        IRON,
        [
            (y + 65, 17, 6, x, z),
            (y + 94, 15, 6, x, z),
            (795, 10, 5, x, z),
            (836, 0.2, 0.3, x, z),
        ],
        n=4,
    )
    cord(BRASS, [(x, y + 73, z + 6), (x, 764, z + 5)], [2.5, 0.4])


def shield(x, y, z):
    roundel = idx == 5
    if roundel:
        src = (559, 508, 98, 143)
        x, y = -121, 514
    elif idx == 14:
        src = (1247, 413, 64, 178)
        x, y = 120, 432
    elif idx == 0:
        src = (346, 430, 67, 133)
        x, y = 120, 451
    else:
        src = (350, 436, 62, 171)
        x, y = 125, 448
    cx, cy, w, h = src
    z += 34

    def point(a, r):
        v = -cos(a)
        u = sin(a)
        if not roundel:
            u *= 0.68 - 0.59 * v
            v = -0.8 + 0.2 * v if v < -0.79 else 1.08 * v - 0.08
        px = u * r
        py = v * r
        return (
            x + px * (143 if roundel else 98),
            y + py * h,
            z + 23 * (1 - r * r) - px * 25,
            cx + px * w + py * (19 if idx == 0 else 31 if idx in (8, 14) else -32),
            cy + py * h,
        )

    surface(
        [[point(j * tau / 56, i / 14) for j in range(56)] for i in range(15)],
        METAL,
        True,
    )
    for r, size in ((1, 4), (0.93, 1.8)):
        cord(trim, [point(j * tau / 56, r)[:3] for j in range(57)], size)
    for j in range(24):
        orb(GOLD, *point(j * tau / 24, 0.963)[:3], 2, 2, 2, n=6)


def axe(x, y, z):
    if idx in (10, 15):
        x = 0
    length = {2: 220, 7: 372, 10: 452, 13: 242, 15: 477}[idx]

    def p(u, v, d=0):
        if idx == 2:
            return (x + 0.36 * u + 0.93 * v, y - 0.93 * u + 0.36 * v, z + d)
        if idx == 13:
            return (x + 0.94 * u + 0.32 * v, y - 0.32 * u + 0.94 * v, z + d)
        return (x + u, y + v, z + d)

    cord(WOOD, [p(0, -68), p(0, length)], 10, 10)
    for j in range(7):
        a = j * length / 7
        cord(BRASS, [p(0, a), p(0, a + 5)], 12, 10)
    mid = length - 94 if idx != 7 else 85
    cord(BRASS, [p(0, mid - 48), p(0, mid + 48)], 15, 10)
    for s in (-1,) if idx in (2, 13) else (-1, 1):
        rows = []
        for j in range(17):
            t = j / 16
            r = 2 * t - 1
            base = length - 94 if idx != 7 else 85
            end = 88 - r * r * 27
            start = 4 + 38 * (abs(r) ** 2.4)
            row = []
            for i in range(7):
                u = i / 6
                v = base + r * (39 + u * 50)
                row.append(
                    p(mix(start, end, u) * s, v, 9 * sin(pi * u))
                    + (
                        (1556 + s * u * 90, 694 + r * 96)
                        if idx == 15
                        else (ch + (u - 0.5) * 53, belt - 66 + r * 40)
                    )
                )
            rows.append(row)
        surface(rows[::s], METAL)
        for i in (0, -1):
            cord(IRON, [row[i][:3] for row in rows], 3)
        for row in rows[::16]:
            cord(trim, [q[:3] for q in row], 2)
    jewel(*p(0, mid, 13), 11)
    cord(trim, [p(0, length - 11), p(0, length + 11)], [15, 0.1])


def bow(x, y, z):
    for s in (-1, 1):
        curve = [
            (x + u, y + s * v, z + u * 0.88)
            for u, v in [
                (0, 0),
                (6, 68),
                (17, 104),
                (15, 135),
                (4, 174),
                (-20, 211),
                (-43, 260),
                (-42, 285),
                (-35, 300),
            ]
        ]
        cord(GOLD if idx != 4 else BRASS, curve, [9, 8, 7, 7, 6, 5, 4, 3, 0.6], 9)
        cord(
            WOOD,
            [(u - 2, v, d + 3) for u, v, d in curve],
            [5, 4, 4, 4, 4, 3, 2, 2, 0.2],
        )
        cord("Ivory", [curve[-2], (x - 52, y, z - 55)], 0.75, 4)
        orb(trim, *curve[1], 11, 6, 11, n=8)
    cord(WOOD, [(x, y - 38, z), (x, y + 38, z)], 10)
    global part
    part = "Spine"
    q, r, d = (-110, 219, -67) if idx == 1 else (-147, 432, -3)
    cord(WOOD, [(q, r, d), (q + 61, r + 147, d)], [30, 20], 12)
    cord(BRASS, [(q, r, d), (q + 2, r + 6, d)], 31, 12)
    for j in range(9):
        x1 = q + rng.uniform(-18, 20)
        tip = (
            x1 + rng.uniform(-46, -17),
            r - rng.uniform(58, 91),
            d + rng.uniform(-17, 16),
        )
        cord(BRASS, [(x1, r + 6, d), tip], 2)
        cord(
            "Ivory",
            [(mix(x1, tip[0], 0.67), mix(r, tip[1], 0.67), tip[2]), tip],
            [4, 0.3],
            4,
        )


def staff(x, y, z):
    h = 178 if idx == 3 else 103
    cord(BRASS, [(x, h, z), (x, 823, z)], 6, 10)
    for j in (h + 68, h + 81, 279, 362, 396, 760, 791, 815):
        orb(GOLD, x, j, z, 10, 11, 10)
    if idx == 3:
        orb(METAL, x, h, z, 38, 43, 38, (1704, 185, 31, 36), 18)
        for i in range(12):
            a = i * tau / 12
            cord(GOLD, [(x, h, z), (x + sin(a) * 53, h + cos(a) * 53, z)], [9, 0.4])
        jewel(x, h, z + 33, 11)
    else:
        for r in (43, 49):
            cord(
                GOLD,
                [
                    (x + r * sin(a * pi / 24), h + r * cos(a * pi / 24), z)
                    for a in range(49)
                ],
                2.6,
            )
        for j in range(24):
            a = j * tau / 24
            r = 72 if j % 6 == 0 else 58
            cord(
                GOLD,
                [
                    (x + 42 * sin(a), h + 42 * cos(a), z),
                    (x + r * sin(a), h + r * cos(a), z),
                ],
                [4, 0.2],
            )
        star(x, h, z, 51)
        if idx == 6:
            jewel(x, h, z + 3, 18, "Aqua")


def build_meshes():
    for (name, key), (verts, faces, uv) in groups.items():
        parent, origin = bones[name]
        data = bpy.data.meshes.new(name + key)
        data.from_pydata([xyz(p) - xyz(origin) for p in verts], [], faces)
        data.update()
        data.polygons.foreach_set("use_smooth", [True] * len(faces))
        if key in (METAL, CLOTH, SKIN):
            channel = data.uv_layers.new()
            channel.data.foreach_set(
                "uv", [v for loop in data.loops for v in uv[loop.vertex_index]]
            )
        data.materials.append(materials[key])
        obj = bpy.data.objects.new(name + key, data)
        collection.objects.link(obj)
        obj.parent = parent


def export(path, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_format="GLB",
        export_extras=True,
        export_texcoords=True,
        export_yup=True,
        export_apply=False,
    )


for idx, title in enumerate(names):
    collection = bpy.data.collections.new(title)
    bpy.context.scene.collection.children.link(collection)
    rng = Random(153 + idx)
    hx, crown, chin, radius, eyes, nose, ch, belt, knee = guides[idx]
    helm = idx in HELMETS
    slender = idx in (1, 3, 4, 6, 9, 11)
    width = [91, 76, 103, 77, 76, 109, 78, 91, 97, 76, 106, 82, 79, 107, 94, 101][idx]
    trim = BRASS if idx in (0, 1, 2, 4, 5, 7) else GOLD
    if idx >= 12:
        trim = "Onyx" if idx >= 14 else BRASS
    gem = "Aqua" if idx == 6 else "Ruby" if idx in (8, 9, 10) else trim
    if idx >= 14:
        gem = "Ruby"
    groups = defaultdict(lambda: ([], [], []))
    bones = {}
    joint("Root", None, (0, 840, 0))
    body()
    tabard()
    for side, s in (("R", -1), ("L", 1)):
        leg(s)
        arm(s)
    head()
    build_meshes()
    export(OUT / f"{idx}.glb", collection.objects)
    if idx == 11:
        # Keep each shard's geometry in head coordinates but recenter the
        # independent relic at cheek level for the explosion and turntable.
        relic = [ob for ob in collection.objects if ob.name.startswith("Helm")]
        for ob in relic:
            ob.parent = None
            ob.location.z = -62 * 0.00265
        export(BASE / "public" / "helm.glb", relic)
        for ob in relic:
            ob.parent = bones["Head"][0]
            ob.location.z = 0
    # Link the same texture plates locally for Blender's material preview.
    # Shared GLB textures are resolved once per sheet by the browser.
    image = bpy.data.images.load(
        str(BASE / "public" / f"company-{idx // 4}.webp"), check_existing=True
    )
    for key in (METAL, SKIN, CLOTH):
        mat = materials[key].copy()
        nodes = mat.node_tree.nodes
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
        mat.node_tree.links.new(
            tex.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"]
        )
        for obj in collection.objects:
            if obj.type == "MESH" and obj.active_material == materials[key]:
                obj.active_material = mat
    bones["Root"][0].location.x = (idx - 7.5) * 1.32
    print(title, sum(len(faces) * 2 for _, faces, _ in groups.values()), "triangles")
bpy.ops.object.select_all(action="DESELECT")
# Open the editable source facing the company, with all four sheets packed.
for screen_area in bpy.context.screen.areas:
    if screen_area.type == "VIEW_3D":
        viewport = screen_area.spaces.active
        viewport.overlay.show_overlays = False
        viewport.shading.type = "MATERIAL"
        viewport.region_3d.view_perspective = "ORTHO"
        viewport.region_3d.view_rotation = (sqrt(0.5), sqrt(0.5), 0, 0)
        viewport.region_3d.view_distance = 13
        viewport.region_3d.view_location = (0, 0, 1.1)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(WORK / "Company.blend"), compress=True)
