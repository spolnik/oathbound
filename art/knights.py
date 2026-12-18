"""Oathbound character workshop. Build with Blender 5.3, see docs/art.md.

Dimensions use the plate paintings' pixel scale. X goes right, Y down, Z
towards the viewer. Each joint has a world-space pivot in the rest pose.
The exporter converts those pivots to local transforms in metres.
"""

import itertools
from collections import defaultdict
from math import asin, cos, exp, pi, sin, sqrt, tau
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
    (1428, 695, 1420, 788, 1470, 291, 1461, 182),
]
RANGERS = (1, 4, 9, 12)
CLERICS = (3, 6, 11)
HELMETS = (0, 7, 11)
GOLD, BRASS, IRON, DARK, WOOD = "Gold", "Brass", "Iron", "Shadow", "Leather"
VISAGE, LOCK, WEAVE = "Visage", "Hair", "Mantling"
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
    (VISAGE, 0xFFFFFF, 0, 0.77),
    (LOCK, 0xFFFFFF, 0, 0.78),
    (WEAVE, 0xFFFFFF, 0, 0.92),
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
            if mat in (VISAGE, LOCK, WEAVE):
                uv.append((p[3] / 1254, 1 - p[4] / 1254))
            else:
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
    if idx in landmarks:
        # Continue the skin below the jaw, using the shadow under each chin.
        neckline = {
            1: (483, 183),
            3: (1111, 177),
            4: (167, 489),
            6: (809, 466),
            8: (161, 777),
            9: (482, 777),
            10: (799, 777),
        }
        loft(
            VISAGE,
            [
                (112, 26, 21, 0, -6),
                (134, 28, 25, 0, -3),
                (148, 25, 26, 0, 1),
                (161, 24, 24, 0, 1),
                (179, 29, 25, 0, 0),
                (218, 38, 34, 0, 0),
            ],
            (*neckline[idx], 21, 12),
            32,
        )

    else:
        loft(
            SKIN if not helm else DARK,
            [(112, 26, 24, 0, 0), (175, 27, 27, 0, 0), (219, 38, 34, 0, 0)],
            (nose, chin + 12 if idx in (1, 3, 4, 6, 9) else chin - 6, 17, 9),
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
    if idx == 15:
        dread_armor()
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
        w = mix(width * 1.17, span, t**0.64)
        hem = min(633, length + 18) - abs(u) ** 3 * 64 + sin(16 * u) * 8
        if idx == 4 or idx >= 12:
            hem += sin(u * 52) * 21
        y = 189 + t * hem + abs(u) * 15
        z = (
            -57
            - 80 * t**1.5
            + (45 + 137 * t) * abs(u) ** 3
            + (7 + 12 * t)
            * (
                cos(24 * u + 1.55 * t + 0.52 * sin(7 * u))
                + 0.31 * sin(47 * u - 1.6 * t)
            )
        )
        return (
            u * w + sin(t * 3) * 11 * t,
            y,
            z,
            cx + cw * 0.75 * sin(10 * u + 0.5 * t),
            cy + cl * (2 * t - 1),
        )

    surface([[fold(j / 36 - 1, i / 24) for j in range(73)] for i in range(25)], CLOTH)
    if idx == 15:
        dread_mantle()
        return
    for t in (0.969, 0.992):
        cord(trim, [fold(j / 36 - 1, t)[:3] for j in range(73)], 1.15, 4)
    for s in (-1, 1):
        cord(trim, [fold(s, i / 24)[:3] for i in range(25)], 1.25, 4)
    # Folds of cloth gathering around the clasp.
    for s in (-1, 1):
        if idx in (2, 5, 10, 13):
            fur(s)
        elif idx in (0, 1, 3, 4, 6, 7, 8, 9, 11, 12):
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
    brooch = {
        0: -39,
        1: 43,
        3: -44,
        4: 58,
        6: 32,
        7: -47,
        8: -57,
        9: 62,
        11: 24,
        12: 53,
    }.get(idx, 43)
    if idx not in (2, 5, 10, 13):
        px, py = {
            0: (113, 233),
            1: (545, 277),
            3: (1076, 259),
            7: (1073, 553),
            8: (120, 838),
            11: (1139, 864),
        }.get(idx, (0, 0))
        if px:
            orb(WEAVE, brooch, 204, 82, 16, 16, 7, (px, py, 15, 15), 20)
            cord(
                trim,
                [
                    (brooch + 15 * sin(i * pi / 12), 204 + 15 * cos(i * pi / 12), 86)
                    for i in range(25)
                ],
                1.35,
            )
        elif idx not in (4, 9, 12):
            jewel(brooch, 204, 79, 12)
        else:
            cord(WOOD, [(brooch - 22, 194, 81), (brooch + 24, 222, 83)], 6)
    if idx == 10:
        for s in (-1, 1):
            jewel(s * 64, 197, 72, 13, "Ruby")


def shawl(s):
    # A bias-cut panel passes over the shoulder and rolls back into the
    # cloak. The lower edge follows a longer arc, giving it a natural sag.
    anchor = {
        0: -39,
        1: 43,
        3: -44,
        4: 58,
        6: 32,
        7: -47,
        8: -57,
        9: 62,
        11: 24,
        12: 53,
    }.get(idx, 43)
    long = s * anchor < 0
    reach = {
        0: 121,
        1: 150,
        3: 166,
        4: 66,
        6: 75,
        7: 169,
        8: 51,
        9: 46,
        11: 179,
        12: 92,
    }.get(idx, 98)
    fall = reach if long else reach * 0.55
    if idx == 6 and not long:
        fall = 133
    # Portrait swatches, chosen along the actual weave of each scarf.
    patches = {
        0: (66, 253, 36, 16),
        1: (393, 256, 33, 23),
        3: (1024, 262, 29, 25),
        4: (257, 562, 17, 15),
        6: (811, 552, 34, 11),
        7: (1206, 555, 27, 19),
        8: (170, 812, 37, 9),
        9: (566, 852, 18, 18),
        11: (1039, 867, 41, 20),
        12: (130, 1145, 23, 12),
    }
    cx, cy, cw, cl = patches[idx]

    def point(u, v):
        curve = sin(u * pi * 0.64)
        drape = u * u * (3 - 2 * u)
        x = mix(anchor, s * (width + 67), curve) + s * 9 * sin(u * pi) * (1 - v)
        y = (
            200
            - (35 if idx not in (6, 12) else 6) * sin(pi * u)
            + u**3 * 101
            + (12 + fall * drape) * v
        )
        # The inside fold recedes into the clasp. Outer folds gather in
        # a deep cowl above the elbow without cutting through the cuirass.
        fold = sin(v * 14 + u * 3) + 0.24 * sin(v * 25 - u * 3)
        z = 70 + fold * (4 + 6 * drape) + 4 * sin(pi * u) - 140 * u**5
        if idx in (4, 8, 9) and long:
            z -= 12 * sin(pi * u)
        tx = cx + cw * sin(4 * u - 0.5)
        ty = cy + cl * (v * 2 - 1)
        if idx == 11:
            tx = mix(1121, 980 if long else 1216, curve)
            ty = 864 - 26 * sin(pi * u) + u * 24 + v * (4 + 33 * curve)
        return x, y, z, tx, ty

    rows = [[point(j / 36, i / 22) for j in range(37)] for i in range(23)]
    surface(rows[::s], WEAVE)
    for v in (0.04, 0.94, 0.995):
        edge = [point(j / 36, v)[:3] for j in range(37)]
        if idx in (4, 12):
            cord(WEAVE, edge, 2.4, 6, (cx, cy, cw, cl))
        else:
            cord(trim, edge, 1.3 if v > 0.95 else 0.65, 5)
    if long and idx in (1, 3, 9, 11):
        for j in range(15):
            u = 0.051 + 0.05 * j
            px, py, pz = point(u, 0.87)[:3]
            qx, qy, qz = point(u + 0.054, 0.69)[:3]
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
    swatch = {
        2: (690, 213, 29, 26),
        5: (376, 491, 34, 18),
        10: (683, 857, 38, 42),
        13: (351, 1132, 26, 34),
    }[idx]

    def p(a, t):
        x = s * (39 + (98 + 27 * t) * sin(a) + 19 * t)
        z = (57 + 23 * t) * cos(a)
        y = 184 + 39 * sin(a) ** 3 - 29 * sin(pi * t) + 73 * t**2
        return x, y, z

    rows = []
    for j in range(19):
        t = j / 18
        rows.append(
            [
                p(a * pi / 36, t)
                + (
                    swatch[0] + swatch[2] * sin(a * 0.4),
                    swatch[1] + swatch[3] * (t * 2 - 1),
                )
                for a in range(37)
            ]
        )
    surface(rows[::s], WEAVE)
    for i in range(124):
        a = rng.uniform(0, pi)
        t = rng.uniform(0.08, 0.98)
        x, y, z = p(a, t)
        length = rng.uniform(13, 40)
        dx = s * (13 + 5 * sin(a))
        dz = cos(a) * 15
        h = length * (t - 0.46) * 2
        tuft = [
            (x, y, z),
            (x + dx * 0.61, y + h * 0.32 - 5, z + dz * 0.7),
            (x + dx, y + h, z + dz),
        ]
        cord(WEAVE, tuft, [9, 7, 0.1], 5, swatch)
        if idx == 10 and i % 8 == 0:
            cord(DARK, tuft, [4, 3, 0.1], 5)
    if idx == 2 and s < 0:
        orb(WEAVE, -83, 222, 70, 34, 41, 33, (701, 237, 34, 35), 16)
        orb(WEAVE, -69, 241, 94, 17, 15, 28, (727, 251, 11, 14))
        orb(DARK, -63, 248, 118, 8, 6, 6)
        for a in (-1, 1):
            orb(DARK, -81 + a * 15, 222, 99, 5, 3, 4, n=7)
            orb(GOLD, -81 + a * 15, 222, 103, 2, 1.6, 2, n=6)
            cord(
                WEAVE,
                [(-85 + a * 20, 209, 64), (-85 + a * 30, 174, 63)],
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
            u * span * (0.68 + 0.38 * t),
            366 + t * (end - 366 + tip),
            65
            + 23 * t
            - 12 * u * u
            + (4 + 5 * t) * cos(10 * u + 1.6 * t + 0.6 * sin(5 * u))
            + 2 * sin(23 * u + t),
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
        15: (-14, 282, 146),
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
            hand = (14, 321, 146)
        if idx == 10:
            hand = (24, 379, 137)
    x, y, z = hand
    joint("Arm" + side, "Spine", (a, 228, 0))
    loft(
        CLOTH,
        [
            (206, 31, 39, a, 0),
            (273, 36, 41, a + s * 16, 0),
            (311 if idx == 15 else 344, 28, 30, b, 16),
        ],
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
    if idx == 14:
        for i in range(4):
            q = a + s * (12 * i)
            cord(
                "Onyx",
                [(q, 213, 25), (q + s * (19 + 6 * i), 138 + i * 21, 31)],
                [17, 0.3],
                7,
            )
    if idx == 15:
        dread_pauldron(s)
    elbow_y = 304 if idx == 15 else 336

    joint("Elbow" + side, "Arm" + side, (b, elbow_y, 16))
    orb(METAL, b, elbow_y, 16, 34, 37, 35, (fx, fy, 21, 23))
    path = [
        tuple(mix(u, v, t) for u, v in zip((b, elbow_y, 16), hand))
        for t in (0, 0.21, 0.53, 0.83, 1)
    ]
    cord(METAL, path, [28, 34, 27, 20, 19], 16, (fx, fy, 17, 38))
    for t, r in ((0.19, 35), (0.78, 23), (0.86, 23)):
        cord(
            trim,
            [
                tuple(mix(u, v, j) for u, v in zip((b, elbow_y, 16), hand))
                for j in (t, t + 0.025)
            ],
            r,
            16,
        )
    if idx == 15:
        for i in range(6):
            t = 0.23 + i * 0.1
            r = 35 - 17 * (t - 0.2)
            cord(
                METAL,
                [
                    tuple(mix(u, v, h) for u, v in zip((b, elbow_y, 16), hand))
                    for h in (t - 0.04, t, t + 0.016, t + 0.09)
                ],
                [r - 3, r + 1, r + 1, r - 3],
                14,
                (1472, 295, 23, 11),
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
    if idx == 15:
        fx, fy = 1543, 277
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


# Landmark positions in the larger 1254x1254 portrait atlas. The four
# vertical landmarks are eyes, underside of nose, mouth and base of chin.
# X positions track perspective in the original three-quarter paintings.
# The final three values tune cheek width, jaw width and nose projection.
likeness = {
    1: ((484, 488, 488, 486), 21, (106, 125, 141, 174), 35, 0.89, 11),
    2: ((792, 793, 793, 794), 21, (99, 120, 134, 168), 39, 0.98, 14),
    3: ((1110, 1112, 1113, 1111), 22, (101, 118, 132, 165), 34, 0.88, 10),
    4: ((164, 165, 165, 165), 22, (400, 421, 437, 476), 36, 0.91, 12),
    5: ((481, 484, 484, 482), 24, (380, 401, 417, 456), 41, 1.02, 16),
    6: ((808, 815, 815, 812), 22, (391, 408, 422, 453), 36, 0.86, 11),
    8: ((179, 188, 187, 181), 25, (700, 723, 741, 783), 41, 1.0, 13),
    9: ((488, 495, 495, 489), 21, (701, 718, 733, 765), 35, 0.85, 10),
    10: ((794, 800, 801, 798), 22, (706, 724, 738, 776), 39, 0.99, 13),
    12: ((169, 171, 170, 170), 23, (1057, 1077, 1094, 1129), 38, 0.96, 12),
    13: ((477, 483, 483, 480), 24, (1009, 1030, 1049, 1091), 40, 1.01, 15),
}
# Base colour, highlight and shadow swatches for hair, not whole faces.
hair = {
    1: (420, 122, 9, 20),
    2: (729, 123, 14, 27),
    3: (1046, 128, 9, 25),
    4: (109, 387, 13, 31),
    5: (470, 347, 14, 9),
    6: (715, 429, 11, 20),
    8: (112, 692, 6, 8),
    9: (410, 726, 16, 35),
    10: (734, 731, 12, 22),
    11: (1037, 786, 9, 16),
    12: (140, 1041, 9, 11),
    13: (455, 1087, 12, 16),
}
beards = {
    2: (791, 157, 31, 9),
    5: (481, 457, 36, 23),
    8: (177, 769, 25, 11),
    10: (798, 766, 43, 17),
    13: (487, 1082, 37, 17),
}


def blend_rows(points, y):
    for (a, *p), (b, *q) in itertools.pairwise(points):
        if y <= b:
            return tuple(mix(x, z, max(0, (y - a) / (b - a))) for x, z in zip(p, q))
    return points[-1][1:]


# Atlas coordinates at the bridge, nose tip, nostril line, pupil and
# hairline on the unobstructed side of the painted head.
landmarks = {
    1: (484, 488, 120, 461, 431),
    3: (1110, 1113, 114, 1089, 1057),
    4: (164, 165, 414, 142, 116),
    6: (810, 816, 402, 786, 752),
    8: (182, 189, 718, 156, 114),
    9: (490, 496, 713, 466, 435),
    10: (796, 801, 718, 774, 742),
}


def paint_face(x, y, angle, w, cx, cy, spacing):
    bridge, tip, nares, pupil, edge = landmarks[idx]
    u = abs(x)
    orbit = exp(-(((y - 102) / 10) ** 2))
    center = mix(mix(cx, bridge, orbit), tip, exp(-(((y - 116) / 6) ** 2)))
    span = mix(spacing, bridge - pupil, orbit)
    # The original is a three-quarter view. The distant eye ends just
    # a few pixels before the silhouette, leaving no cheek to project.
    # Unwrap both sides by arc length from the visible eye to the ear.
    if u <= 15:
        d = span * u / 15
    else:
        orbit_angle = asin(15 / w)
        fraction = max(0, (abs(angle) - orbit_angle) / (pi / 2 - orbit_angle))
        fraction *= 1 + 0.34 * (1 - fraction)
        d = mix(span, center - edge, fraction)
        # Taper the UV island under the jaw with the jaw itself.
        d = mix(d, span + (u - 15) * 1.24, min(1, max(0, (y - 125) / 19)))

    tx = center - d

    # Compress the dark underside of the nostrils onto the alar wings.
    eye, base, lip, _ = likeness[idx][2]
    (ny,) = blend_rows(
        [(103, eye), (115, nares - 6), (119.5, nares), (122, base + 1), (132, lip)], y
    )
    if 103 < y < 132:
        cy = mix(cy, ny, exp(-((u / 10) ** 4)))
    # Lift the outer cheek slightly to account for the original head tilt.
    cy += 5.5 * abs(sin(angle)) ** 3 * exp(-(((y - 112) / 26) ** 2))
    return tx, cy


def face_material(rows):
    """Bake the front grid to its own diffuse material for the turned portraits.
    Use the original central features, then blend into the better exposed
    cheek before the far eye. Keep the texture in the GLB and the .blend.
    """
    import numpy as np

    sheet = bpy.data.images.load(
        str(BASE / "public" / "knights.webp"), check_existing=True
    )
    pixels = np.empty(sheet.size[0] * sheet.size[1] * 4, dtype=np.float32)
    sheet.pixels.foreach_get(pixels)
    colors = pixels.reshape(sheet.size[1], sheet.size[0], 4)[::-1]

    def bilinear(grid, x, y):
        i = np.minimum(x.astype(int), grid.shape[1] - 2)
        j = np.minimum(y.astype(int), grid.shape[0] - 2)
        return mix(
            mix(grid[j, i], grid[j, i + 1], (x - i)[..., None]),
            mix(grid[j + 1, i], grid[j + 1, i + 1], (x - i)[..., None]),
            (y - j)[..., None],
        )

    def smooth(t):
        t = np.clip(t, 0.0, 1.0)
        return (t * t * (3 - 2 * t))[..., None]

    def sample(x, y):
        return bilinear(colors, x - 0.5, y - 0.5)

    size = 320
    height, width = len(rows), len(rows[0])
    gy, gx = np.mgrid[0:size, 0:size] / (size - 1)
    x, y, _, u, v = bilinear(
        np.array(rows), gx * (width - 1), gy * (height - 1)
    ).transpose(2, 0, 1)
    center = bilinear(
        np.array(rows), np.full_like(gx, (width - 1) / 2), gy * (height - 1)
    )[..., 3]
    skin = sample(u, v)
    if idx in (4, 10):
        # Subdue the painted rim light at the jaw. It belongs on the
        # silhouette of the illustration and moves with the camera in 3D.
        rim = smooth((abs(gx - 0.5) - 0.21) / 0.21) * smooth((y - 110) / 15)
        rgb = skin[..., :3]
        skin[..., :3] = mix(
            rgb,
            rgb / (1 + 1.65 * np.maximum(0, rgb.max(axis=2, keepdims=True) - 0.32)),
            rim,
        )
    if idx == 8:
        # Darius carries his scar only on the near side. Diffuse skin
        # tones inward from its border on the reconstructed side.
        scar = np.interp(
            v, [703, 708, 715, 723, 734, 746, 755], [170, 161, 149, 145, 141, 132, 127]
        )
        weight = (
            smooth((v - 704) / 6)
            * smooth((754 - v) / 9)
            * smooth((9 - abs(u - scar)) / 4)
            * smooth(x / 8)
        )
        sy, sx = np.where(weight[..., 0] > 0.01)
        region = np.s_[sy.min() - 1 : sy.max() + 2, sx.min() - 1 : sx.max() + 2]
        clean = skin[region].copy()
        mask = weight[region]
        for _ in range(180):
            adjacent = (
                np.roll(clean, -1, 0)
                + np.roll(clean, 1, 0)
                + np.roll(clean, -1, 1)
                + np.roll(clean, 1, 1)
            ) * 0.25
            clean = mix(skin[region], adjacent, mask)
        skin[region] = clean

    # Preserve both original eyes where the source is frontal. For the
    # turned heads keep the asymmetry at the bridge, philtrum and lips.
    frontal = idx in (1, 3, 4)
    radius = 25 if frontal else 8 + 8 * np.exp(-(((y - 130) / 8) ** 2))
    skin = mix(
        skin,
        sample(center + (center - u) * (1 if frontal else 0.87), v),
        smooth((radius + 4 - x) / 8) * (x > 0)[..., None],
    )

    # The low-angle paintings show the whole underside of the nose.
    # Rebuild its shadow on the sculpt so the nares do not stretch up
    # either flank of the bridge, particularly in three-quarter views.
    nose = smooth((12 - abs(x)) / 5) * smooth((y - 109) / 5) * smooth((127 - y) / 4)
    # Sculpt light and shade around a rounded tip, two wings and a
    # narrow columella. The source painting's foreshortening is baked
    # out here so the native lights can pick up the actual geometry.
    mid = landmarks[idx][0]
    cheek = sample(
        np.full_like(v, mid - 18),
        np.clip(v, landmarks[idx][2] - 10, landmarks[idx][2] + 4),
    )
    bridge = sample(np.full_like(v, mid), np.full_like(v, landmarks[idx][2] - 12))
    base = mix(cheek, bridge, 0.21)

    def oval(cx, cy, rx, ry):
        return np.exp(-(((abs(x) - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

    nares = oval(3.75, 120.5 - 0.25 * (abs(x) - 3.75), 1.65, 1.0)
    light = (
        1
        + 0.17 * oval(0, 114, 3.8, 6)
        + 0.17 * oval(0, 116.8, 2.95, 1.85)
        + 0.13 * oval(6, 118, 2, 1.8)
        - 0.18 * oval(5.5, 113, 2.7, 4.7)
        - 0.21 * oval(8, 119, 1.45, 3.0)
        - 0.23 * oval(0, 121, 7.8, 2.15)
        - 0.53 * nares
        + 0.05 * oval(0, 121, 1.5, 2)
    )
    base[..., :3] *= light[..., None]

    skin = mix(skin, base, nose)

    # Tint the irises under the upper lid and restore a small catchlight
    # at gallery scale. The glints face the same light on both sides.
    eye_y = {1: 103, 3: 103, 4: 102.5, 6: 102, 8: 103, 9: 102.5, 10: 102.5}[idx]
    dx = abs(x) - 15
    dy = y - eye_y - 0.18 * dx
    iris = np.hypot(dx, dy)
    opening = smooth((1.68 - abs(dy) - 0.054 * dx * dx) / 0.67)
    color = (
        np.array([0.32, 0.23, 0.17, 1.0])
        if idx in (6, 8, 9, 10)
        else np.array([0.25, 0.31, 0.29, 1.0])
    )
    skin = mix(skin, np.array([0.57, 0.49, 0.42, 1]), opening * 0.34)
    skin = mix(skin, color, opening * smooth((2.55 - iris) / 0.6))
    skin = mix(
        skin, np.array([0.055, 0.035, 0.032, 1]), opening * smooth((1.58 - iris) / 0.63)
    )
    glint = np.exp(-((dx + np.sign(x) * 0.68) ** 2 + (dy + 0.52) ** 2) / 0.26)[
        ..., None
    ]
    skin = mix(skin, np.array([1, 0.96, 0.87, 1]), glint * 0.72)

    tex = bpy.data.images.new(
        names[idx] + " complexion", width=size, height=size, alpha=False
    )
    tex.colorspace_settings.name = "sRGB"
    tex.pixels.foreach_set(np.ascontiguousarray(skin[::-1], dtype=np.float32).ravel())
    tex.update()
    tex.pack()
    mat = materials[VISAGE].copy()
    mat.name = "Complexion" + names[idx]
    tree = mat.node_tree
    node = tree.nodes.new("ShaderNodeTexImage")
    node.image = tex
    node.location = (-420, 260)
    tree.links.new(
        node.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
    )
    materials[mat.name] = mat
    surface(
        [
            [
                (
                    *p[:3],
                    1774 * (0.5 + (size - 1) * j / (width - 1)) / size,
                    887 * (0.5 + (size - 1) * i / (height - 1)) / size,
                )
                for j, p in enumerate(row)
            ]
            for i, row in enumerate(rows)
        ],
        mat.name,
    )


def face():
    mid, spacing, (eye, nostril, lip, jaw), w, square, projection = likeness[idx]
    if idx in landmarks:
        w *= 1.064
        square *= 1.035
        projection *= 0.66
    # Width, front and back depths and side seam of the skull at each height.
    profile = [
        (51, 0.01, -5, -5, -5),
        (54, 0.46, 15, -26, -5),
        (61, 0.75, 27, -40, -6),
        (74, 0.95, 35, -48, -7),
        (88, 1, 39, -50, -6),
        (98, 1, 40, -49, -5),
        (106, 0.98, 40, -46, -3),
        (113, 1, 41, -43, -2),
        (121, 0.98, 41, -37, 0),
        (132, 0.93 * square, 42, -25, 2),
        (138, 0.88 * square, 42, -14, 5),
        (144, 0.7 * square, 43, -3, 14),
        (149, 0.44, 42, 12, 27),
        (152, 0.23, 39, 23, 31),
        (153, 0.01, 32, 32, 32),
    ]
    fore = eye - (47 if idx == 5 else 43)
    mapping = [
        (51, mid[0], fore),
        (79, mid[0], eye - 29),
        (103, mid[0], eye),
        (121, mid[1], nostril),
        (132, mid[2], lip),
        (151, mid[3], jaw),
        (153, mid[3], jaw + 2),
    ]
    rows = []
    for i in range(69):
        y = 51 + 1.5 * i
        breadth, front, back, seam = blend_rows(profile, y)
        cx, cy = blend_rows(mapping, y)
        row = []
        for j in range(73):
            # A broad plane across the eyes rolls back toward the temples.
            a = pi * (j - 36) / 36
            u, v = sin(a), cos(a)
            x = w * breadth * u
            lateral = abs(x)
            if v >= 0:

                def feature(x0, y0, rx, ry, px=lateral, py=y):
                    return exp(-(((px - x0) / rx) ** 2) - ((py - y0) / ry) ** 2)

                z = seam + (front - seam) * v**0.8
                # Brow ridge, orbital cavity, lids, malar fat and cheek hollow.
                z += 3.6 * feature(14, 96, 12, 4) - 3.4 * feature(15, 103, 10, 5)
                z += 2.4 * feature(15, 103, 6, 2.4) + 1.2 * feature(15, 106, 7, 1.3)
                z += 4.5 * feature(20, 113, 10, 7) - 1.4 * feature(23, 126, 8, 7)
                # Nasal dorsum widens into the rounded tip and alar wings.
                z += projection * (
                    0.52 * feature(0, 109, 4.2, 12) + 0.86 * feature(0, 117, 5.5, 4.6)
                )
                z += 4.5 * feature(6, 119, 3, 2.6) - 1.9 * feature(4, 121, 1.9, 1.4)
                z += 0.95 * feature(2.4, 125, 1.6, 4)
                z += 2.8 * feature(3, 130, 8, 1.9) + 3.3 * feature(0, 134, 9, 2.2)
                z -= 1.4 * feature(0, 138, 8, 2.6)
                z += 2.6 * feature(0, 145, 11, 5)
                if idx in landmarks:
                    z -= 1.4 * feature(14, 96, 12, 4)
                    z += 1.25 * feature(15, 103, 10, 5)
                    # Round the alae into the cheeks and place the
                    # nostrils beneath a softly projecting tip.
                    z += (
                        2.1 * feature(0, 116, 5.3, 4.4)
                        - 1.15 * feature(0, 109, 4, 10)
                        - 2.45 * feature(6, 119, 3, 2.6)
                        + 1.55 * feature(5, 118, 4.2, 3.6)
                        + 1.35 * feature(0, 120, 1.8, 2.2)
                    )
                    z += (
                        1.4 * feature(19, 135, 12, 12)
                        - 0.8 * feature(6, 119, 3, 2.6)
                        + 1.3 * feature(4, 121, 1.9, 1.4)
                    )
                # Keep the pupils aligned with the sculpt. Pull the temples
                # inward on turned portraits to avoid painting an ear twice.
                dx = x * spacing / 15 * (1 - 0.15 * abs(u) ** 3)
                tx = cx + dx - (cx - mid[0]) * abs(u) ** 3
                if idx in landmarks:
                    tx, cy = paint_face(x, y, a, w, cx, cy, spacing)
                if idx == 13:
                    tx -= max(0, u) ** 2 * 7
                if idx == 5:
                    # His portrait is turned sharply. Mirror the visible
                    # temple across the bridge to avoid stretching the far eye.
                    tx = max(422, cx - abs(dx) - 5 * abs(u) ** 2)
                    if y < 94:
                        tx += (1 - (y - 51) / 43) * (26 * abs(u) - 12)

            else:
                z = seam + (seam - back) * v
                tx, cy2, _, _ = hair[idx]
                tx += u * 9
                cy = cy2 + 5 * sin(y * 0.08)
            row.append((x, y, z, tx, cy))
            cx, cy = blend_rows(mapping, y)
        rows.append(row)
    if idx in landmarks:
        # The back samples a separate hair swatch. Split the UVs at each
        # ear so no triangle interpolates across the portrait atlas.
        front_grid = [row[18:55] for row in rows]
        face_material(front_grid)
        rear = []
        hx, hy, _, _ = hair[idx]
        for row in rows:

            def boundary(j, hx=hx, hy=hy, row=row):
                x, y, z = row[j][:3]
                return (x, y, z, hx + 9 * (1 if x > 0 else -1), hy + 5 * sin(y * 0.08))

            rear.append([boundary(54), *row[55:72], *row[:18], boundary(18)])
        surface(rear, VISAGE)
    else:
        surface(rows, VISAGE)
    for s in (-1, 1):
        tx = mid[0] + s * (spacing + 10)
        orb(VISAGE, s * w, 114, 0, 5.5, 11, 7, (tx, eye + 19, 4, 8))
        cord(
            VISAGE,
            [
                (s * (w + 4), 119, 1),
                (s * (w + 5), 111, -5),
                (s * (w + 4), 105, 0),
                (s * (w + 3), 110, 5),
            ],
            1.5,
            6,
            (tx, eye + 15, 3, 6),
        )
        if idx in (6, 9):
            cord(GOLD, [(s * w, 120, 4), (s * (w + 2), 132, 7)], 1.1)
            jewel((w + 2) * s, 134, 7, 5.5)
            orb(gem if idx == 6 else "Ruby", (w + 2) * s, 140, 11, 3.8, 6, 3)
    if idx in beards:
        beard()
    if idx not in (5, 12, 13):
        locks(hair[idx])
    if idx == 10:
        loft(GOLD, [(64, 43, 49, 0, 0), (76, 45, 48, 0, 0), (84, 46, 49, 0, 0)])
        for h in (65, 82):
            ring(BRASS, 0, h, 0, 46, 50, 2.4)
        for j in range(12):
            a = j * tau / 12
            x, z = 44 * sin(a), 48 * cos(a)
            cord(
                GOLD, [(x, 70, z), (x * 1.07, 42 + 9 * (j % 2), z * 1.07)], [10, 0.6], 8
            )
            orb("Ruby", x * 1.06, 69, z * 1.06, 5, 6, 5, n=8)


def strand(points, size, swatch, n=6, samples=3):
    """Catmull-Rom guide with a smooth taper and an unbroken UV along it."""
    guide = list(map(Vector, points))
    path = []
    for i, (b, c) in enumerate(itertools.pairwise(guide)):
        a = guide[max(i - 1, 0)]
        d = guide[min(i + 2, len(guide) - 1)]
        for j in range(samples):
            t = j / samples
            path.append(
                b
                + (
                    (c - a) * t
                    + (2 * a - 5 * b + 4 * c - d) * t * t
                    + (3 * (b - c) + d - a) * t**3
                )
                * 0.5
            )
    path.append(guide[-1])
    widths = [
        size * (0.62 + 0.38 * sin(pi * t)) * (1 - t**3) + 0.06
        for t in (i / (len(path) - 1) for i in range(len(path)))
    ]
    cord(LOCK, path, widths, n, swatch)


def plait(x, y, z, length, w, tex, slant=0):
    for j in range(3):
        path = []
        for i in range(37):
            t = i / 36
            a = t * tau * 2.7 + j * tau / 3
            depth = min(1, t * 1.72)
            path.append(
                (
                    x + slant * t + w * sin(a) * (1 - 0.36 * t),
                    y + t * length,
                    z + (79 - z) * depth + w * 0.54 * sin(2 * a),
                )
            )
        cord(LOCK, path, [w * (0.78 - i * 0.008) for i in range(37)], 7, tex)
    for h in (length - 4, length + 1):
        ring(BRASS, x + slant, y + h, 79, w * 1.24, w, 1.8)
    for j in range(6):
        strand(
            [
                (x + slant, y + length, 79),
                (x + slant + j - 3, y + length + 10, 81),
                (x + slant + 2 * j - 7, y + length + 20 + j, 82),
            ],
            w * 0.36,
            tex,
            5,
        )


def beard():
    tex = beards[idx]
    length = {2: 29, 5: 62, 8: 20, 10: 28, 13: 47}[idx]
    for j in range(-19, 20):
        u = j / 19
        t = abs(u)
        x = 33 * u
        h = (139 if idx in landmarks else 137) - 20 * t**2
        z = 43 - 24 * t**2
        end = 138 + length * (1 - t**2 * 0.63) + rng.uniform(-4, 4)
        brush = (tex[0] + u * tex[2] * 0.74, tex[1], 6, tex[3])
        strand(
            [
                (x, h, z - 4),
                (x * 0.98, h + 6, z + 1),
                (x * 0.92, mix(h, end, 0.63), z + 4),
                (x * 0.83 + rng.uniform(-2, 2), end, z + 3),
            ],
            rng.uniform(3.2, 5.4),
            brush,
            5,
        )
    for s in (-1, 1):
        for j in range(5):
            strand(
                [
                    (s * (0 if idx in landmarks else 1.6), 124 + j * 0.6, 44),
                    (s * 10, (126 if idx in landmarks else 127) + j * 0.55, 43),
                    (s * 17, (132 if idx in landmarks else 136) + j, 40),
                    (s * 21, 142 + j * 1.6, 37),
                ],
                1.65 if idx in landmarks else 2.3,
                (798, 759, 22, 12) if idx == 10 else tex,
                5,
            )
    if idx == 5:
        plait(0, 164, 45, 68, 8, tex, 5)
        for s in (-1, 1):
            plait(s * 19, 150, 37, 44, 4, tex, s * 9)
    if idx == 13:
        for s in (-1, 1):
            plait(s * 15, 151, 43, 64, 5.7, tex, s * 23)


def locks(tex):
    # A fitted cap supports arcs from the parting, loose side locks,
    # braids and flyaways. Seraph's hair begins under her helmet.
    short = idx == 8
    curly = idx in (2, 4, 6)
    long = idx in (1, 3, 9, 11)
    if idx != 11:
        rows = []
        for i in range(16):
            t = i / 15
            row = []
            for j in range(48):
                a = tau * j / 48
                u, v = sin(a), cos(a)
                length = 1.75 - 0.62 * v - 0.12 * max(v, 0) ** 3
                r = sin(length * t)
                row.append(
                    (
                        (45 if short else 44) * u * r,
                        100 - 53 * cos(t * length),
                        -5 + 51 * v * r,
                        tex[0] + tex[2] * sin(4 * a),
                        tex[1] + tex[3] * (2 * t - 1),
                    )
                )
            rows.append(row)
        surface(rows, LOCK, True)
    if short:
        # Close curls stay above Darius's ears.
        for j in range(224):
            a = j * 2.4
            angle = sqrt((j + 0.25) / 224) * (1.71 - 0.78 * cos(a))
            x = 45 * sin(angle) * sin(a)
            y = 99 - 52 * cos(angle)
            z = -5 + 52 * sin(angle) * cos(a)
            orb(LOCK, x, y, z, 5.2, 5.5, 5.1, tex, 7)
        return
    if idx != 11:
        parting = {1: 5, 3: -2, 4: 15, 6: -16, 9: -8}.get(idx, 0)
        # Combed sections sweep from the part over the temples. Finn's
        # shorter fringe breaks across his forehead instead.
        for s in (-1, 1):
            for j in range(18):
                t = j / 17
                bias = parting * (1 - t)
                x = s * (38 + 7 * sin(4 * t) + rng.uniform(-4, 4))
                y = 57 + t * 11 + rng.uniform(-4, 4)
                z = 33 - 59 * t
                fringe = idx == 4 and j < 6
                guide = [
                    (bias, y + 5, z - 6),
                    (s * 15 + bias * 0.63, y + rng.uniform(-3, 4), z + 1),
                    (s * 30, y + rng.uniform(5, 15), z + 1),
                    (x, y + 21, z - 4),
                    (x + s * 3, y + 43, z - 9),
                    (x + s * 2, y + 59, z - 16),
                ]
                if fringe:
                    guide = [
                        (17, 58, 14),
                        (12, 57, 38),
                        (7 - j * 4, 74, 43),
                        (-j * 5, 86 + sin(j) * 7, 41),
                        (-15 - j * 4, 80 + j, 36),
                    ]
                strand(guide, rng.uniform(4.4, 7.1), tex, 7)
                if j < 9:
                    strand([(px, py - 4, pz + 4) for px, py, pz in guide], 1.2, tex, 4)
    for i in range(39):
        a = (i / 38 - 0.5) * 3.94
        s = -1 if a < 0 else 1
        length = {1: 105, 2: 92, 3: 168, 4: 57, 6: 77, 9: 136, 10: 75, 11: 85}[
            idx
        ] * rng.uniform(0.8, 1.2)
        start = 129 if idx == 11 else 54 + 8 * abs(a)
        path = []
        for j in range(12):
            t = j / 11
            curl = sin(t * (15 if curly else 8) + a * 4)
            r = (
                40
                + curl * (4 + 4 * t)
                + t**1.8 * (25 if long else 7)
                - 21 * max(0, 1 - 4 * t)
            )
            path.append(
                (
                    r * sin(a) + s * 5 * t * sin(t * 9 + i * 0.6),
                    start + t * length,
                    -r * cos(a) - 10 - t * 15 + 4 * sin(14 * t + i),
                )
            )
        strand(path, rng.uniform(5.5, 8.5), tex, 6, 2)
    if idx == 1:
        plait(-46, 132, 11, 99, 9, tex, -6)
    if idx in (1, 2, 3, 4, 6, 9, 11):
        for s in (-1, 1):
            for i in range(13):
                length = {1: 84, 2: 80, 3: 137, 4: 56, 6: 98, 9: 103, 11: 90}[
                    idx
                ] * rng.uniform(0.67, 1.17)
                start = 133 if idx == 11 else 72
                guide = []
                for j in range(12):
                    t = j / 11
                    a = t * (15 if curly else 9) + i * 0.43
                    flow = t * t * (length * 0.33 if long else 5)
                    x = s * (
                        (36 if idx in landmarks else 32)
                        + sin(a) * (4 + t * 4)
                        + i * 0.93
                        + flow
                    )
                    y = start + t * length
                    z = 26 + cos(a) * 4 - i * 2 + t * (26 if long else -3)
                    guide.append((x, y, z))
                strand(guide, 1 if i % 3 == 0 else rng.uniform(1.7, 3.8), tex, 5, 2)
    if idx == 6:
        # Imani's gathered curls cover a low, off-centre chignon.
        orb(LOCK, -21, 124, -45, 35, 34, 32, tex, 20)
        for i in range(26):
            a = i * tau / 26
            strand(
                [
                    (-24, 98, -42),
                    (-21 + 30 * sin(a), 114, -46 + 32 * cos(a)),
                    (-22 + 28 * sin(a + 0.5), 134, -46 + 31 * cos(a + 0.5)),
                    (-22, 152, -44),
                ],
                6,
                tex,
                6,
            )


def dread_head():
    """Weathered cheekbones and broken jaws. Sample bone from the portrait,
    keeping the sockets recessed behind the ridges around them."""
    bone = (1110, 1004, 6, 4)
    loft(
        VISAGE,
        [
            (48, 19, 24, 0, -1),
            (62, 36, 39, 0, 0),
            (78, 39, 44, 0, 2),
            (88, 38, 43, 0, 2),
            (96, 35, 36, 0, -1),
            (104, 34, 32, 0, -1),
            (111, 33, 37, 0, 0),
            (118, 26, 34, 0, 2),
            (124, 20, 37, 0, 6),
            (129, 18, 29, 0, 6),
            (137, 18, 28, 0, 3),
            (145, 22, 34, 0, 5),
            (154, 19, 31, 0, 3),
            (156, 9, 23, 0, 2),
        ],
        (1113, 1032, 46, 65),
        40,
    )
    orb(DARK, 0, 131, 32, 21, 10, 12)
    loft(
        VISAGE,
        [
            (133, 15, 12, 0, 31),
            (141, 21, 13, 0, 34),
            (148, 24, 13, 0, 37),
            (153, 19, 10, 0, 37),
            (155, 10, 9, 0, 32),
        ],
        (1113, 1081, 30, 12),
    )
    for s in (-1, 1):

        def ridge(path, r, tex=bone, s=s):
            cord(VISAGE, [(x * s, y, z) for x, y, z in path], r, 9, tex)

        # Angled hollow orbit, malar arch and descending ramus.
        orbit = [
            (4, 96, 46),
            (11, 93, 46),
            (22, 88, 41),
            (29, 89, 34),
            (33, 97, 28),
            (31, 104, 30),
            (25, 108, 36),
            (16, 106, 41),
            (9, 104, 45),
            (4, 99, 47),
        ]
        rows = []
        for t in (0, 0.25, 0.65, 1):
            rows.append(
                [
                    (s * mix(x, 17, t), mix(y, 99, t), mix(z, 39, t) - 2 * sin(pi * t))
                    for x, y, z in orbit
                ]
            )
        surface(rows, DARK, True)
        ridge(
            [
                (0, 87, 46),
                (5, 90, 45),
                (15, 86, 44),
                (25, 84, 38),
                (33, 89, 27),
                (35, 99, 21),
            ],
            [2, 6, 6, 5.5, 4, 1],
            (1096, 1007, 8, 4),
        )
        ridge(orbit[4:] + [orbit[0]], [1, 3, 3, 2, 2, 1.3, 1])
        ridge(
            [
                (11, 106, 42),
                (22, 111, 39),
                (31, 108, 33),
                (35, 111, 24),
                (30, 115, 16),
                (26, 120, 12),
            ],
            [1, 3, 5, 4, 3, 1],
            (1143, 1038, 6, 4),
        )
        ridge(
            [(31, 110, 33), (26, 117, 34), (24, 124, 32), (20, 128, 34)], [3, 4, 2, 1]
        )
        ridge(
            [
                (29, 113, 13),
                (27, 131, 18),
                (26, 148, 19),
                (20, 151, 35),
                (10, 149, 44),
                (0, 146, 47),
            ],
            [1, 4, 4, 5, 4, 1],
            (1126, 1082, 8, 6),
        )
        ridge(
            [(3, 92, 46), (3, 101, 49), (8, 111, 47), (8, 116, 46), (3, 119, 45)],
            [2, 2, 2.4, 2, 1],
        )
        cord(
            DARK,
            [(s * 1, 99, 48), (s * 3, 111, 46), (s * 4, 115, 46), (s * 3, 117, 46)],
            [0.6, 3.8, 4, 0.2],
            8,
        )
        ridge(
            [(0, 119, 45), (8, 120, 45), (15, 122, 41), (20, 126, 37)],
            [3.7, 4.2, 4, 2],
            (1112, 1053, 10, 3),
        )
        for i in range(5):
            x = s * (2.25 + i * 4.15)
            z = 47 - 0.027 * x * x
            h = 129 + i * 0.72 + (i == 2) * 2
            for y0, y1 in [(121 + i, h), (140 + i * 0.1, h + 1.6)]:
                loft(
                    VISAGE,
                    [
                        (y0, 2.2, 2.9, x, z - 2),
                        (mix(y0, y1, 0.5), 2, 2.7, x, z),
                        (y1, 1.5 if i != 2 else 0.6, 1.5, x + s * 0.35, z + 0.6),
                        (y1 + 0.1, 0.1, 0.1, x, z + 0.6),
                    ],
                    (1110, 1057, 2, 3),
                    8,
                )
        # Torn inner hood. Separate tapered folds drape over the jaw hinges.
        for k in range(6):
            w = 36 + 3.1 * k
            d = 35 - 7 * k
            cord(
                WEAVE,
                [
                    (s * 28, 68, 31),
                    (s * w, 91, d),
                    (s * (w + 6), 125, d + 1),
                    (s * (w + 8), 158, d + 6),
                    (s * (w + 16), 194, d + 18),
                    (s * (w + 18), 232 + 10 * sin(k), d + 25),
                ],
                [6, 7, 6, 8, 7, 0.2],
                9,
                (1054, 1083, 7, 46),
            )
    dread_crown()


def dread_crown():
    # The band scallops between the spires. Keep the diadem solid when
    # looking down into the crown from the battle camera.
    count = 14

    def band(a, y, r):
        return (r * sin(a), y + 12 * (1 - cos(a) ** 3), (r + 3) * cos(a))

    for i in range(count):
        a = tau * i / count
        rows = []
        for j in range(13):
            t = j / 12
            arc = sin(pi * t) ** 0.52
            rows.append(
                [
                    band(a + t * tau / count, y, r)
                    for y, r in [
                        (34 + 18 * arc, 56),
                        (37 + 18 * arc, 57),
                        (40 + 18 * arc, 54),
                        (61 + 5 * arc, 53),
                        (64 + 5 * arc, 55),
                        (68 + 5 * arc, 54),
                        (70 + 5 * arc, 48),
                        (35 + 18 * arc, 50),
                    ]
                ]
            )
        surface(rows, "Onyx", True)
        for k in [0, 4]:
            cord(IRON, [row[k] for row in rows], 0.85)
        y = 7 + 13 * (i % 2) + 3 * sin(3 * a)
        path = [
            band(a + da, h, r)
            for da, h, r in [
                (0, 67, 52),
                (0, 51, 54),
                (0.018, 40, 55),
                (0.024, 33, 57),
                (0.015, 30, 58),
                (0, y + 7, 59),
                (-0.012, y, 60),
            ]
        ]
        cord("Onyx", path, [4, 7, 5, 6, 4, 1.7, 0.1], 6)
        cord(
            IRON,
            [band(a, h, r) for h, r in [(67, 56), (50, 61), (35, 62), (y, 60)]],
            [0.25, 1.2, 0.9, 0.1],
        )
        if i:
            orb(BRASS, *band(a + pi / count, 61, 54), 2, 2, 2, n=7)
            orb("Ruby", *band(a + pi / count, 61, 55), 1.6, 1.6, 1.6, n=7)
    for mat, w, h, z, d in [
        ("Onyx", 15, 23, 57, 6),
        (IRON, 12, 20, 62, 2),
        ("Onyx", 10, 17, 64, 2),
        ("Ruby", 8, 14, 66, 5),
    ]:
        surface(
            [
                [
                    (x * w * t, 52 + y * h * t, z + dz)
                    for x, y in [(0, -1), (1, 0), (0, 1), (-1, 0)]
                ]
                for t, dz in [(1, 0), (0.7, d), (0.001, d + 2)]
            ],
            mat,
            True,
        )


def dread_armor():
    # Black cowl closes the space between the shoulder plates and hood.
    loft(
        WEAVE,
        [
            (103, 36, 33, 0, -12),
            (137, 59, 44, 0, -24),
            (171, 99, 51, 0, -25),
            (206, 134, 57, 0, -23),
            (248, 128, 63, 0, -16),
            (304, 94, 58, 0, -17),
        ],
        (1059, 1111, 12, 52),
        40,
        0.062,
    )
    # Cracked volcanic throat rising from the breastplate.
    loft(
        WEAVE,
        [
            (140, 29, 30, 0, 1),
            (161, 35, 36, 0, 2),
            (189, 46, 44, 0, 3),
            (211, 69, 55, 0, 4),
            (244, 91, 72, 0, 4),
            (271, 86, 67, 0, 5),
            (313, 74, 60, 0, 3),
            (364, 69, 59, 0, 1),
        ],
        (1118, 1170, 45, 79),
        40,
        0.02,
    )

    def fracture(x, y):
        # Trace the curved front of the gorget.
        w, d = next(
            (mix(w1, w2, (y - y1) / (y2 - y1)), mix(d1, d2, (y - y1) / (y2 - y1)))
            for (y1, w1, d1), (y2, w2, d2) in itertools.pairwise(
                [
                    (140, 29, 31),
                    (161, 35, 38),
                    (189, 46, 47),
                    (211, 69, 59),
                    (244, 91, 76),
                    (271, 86, 72),
                    (313, 74, 63),
                    (364, 69, 60),
                ]
            )
            if y1 <= y <= y2
        )
        return (x, y, 1 + d * sqrt(max(0.1, 1 - (x / w) ** 2)))

    for s in (-1, 1):
        for x, y in [(2, 149), (13, 175), (30, 214), (51, 234), (37, 272)]:
            p = [fracture(s * x, y)]
            for j in range(6):
                x += rng.uniform(-7, 8)
                y += rng.uniform(4, 9)
                p.append(fracture(s * x, y))
            cord("Cinder", p, [0.08, 0.56, 0.91, 0.56, 0.7, 0.41, 0.05])
            x, y, z = p[2]
            cord(
                "Cinder",
                [p[2], fracture(x + 8 * s, y + 4), fracture(x + 14 * s, y)],
                [0.74, 0.4, 0.05],
            )

    rows = []
    for i in range(25):
        t = i / 24
        x = -90 + 183 * t
        y = 164 + 119 * t
        z = 62 + 31 * sin(t * pi) - 21 * t
        rows.append(
            [
                (x + u * 7, y - u * 12, z + d, 1459 + t * 170, 145 + t * 115 - 10 * u)
                for u, d in [
                    (-1, 0),
                    (-0.95, 4),
                    (-0.65, 5),
                    (0.1, 10),
                    (0.82, 6),
                    (1, 5),
                    (1, 0),
                ]
            ]
        )
    surface(rows, METAL)
    for k in (1, 5):
        cord("Onyx", [r[k][:3] for r in rows], 2)
        cord(IRON, [(r[k][0], r[k][1], r[k][2] + 2) for r in rows], 0.62)
    for r in rows[2::4]:
        orb("Onyx", *r[3][:3], 2, 2, 2, n=7)


def dread_pauldron(s):
    # Overlapping angular plates with long hooked points.
    orb(WEAVE, s * 105, 207, 0, 56, 58, 56, (1057, 1101, 13, 38), 20)
    for i in range(3):
        h = 149 + 30 * i
        rows = []
        for j in range(31):
            a = tau * j / 30
            q = sin(a)
            rows.append(
                [
                    (
                        s * (99 + i * 10 + q * r),
                        h + v - abs(q) ** 5 * lift,
                        d * cos(a),
                        1458 - q * 47,
                        157 + v * 0.78 + i * 17,
                    )
                    for r, v, d, lift in [
                        (2, -3, 3, 0),
                        (44, 12, 53, 15),
                        (60, 44, 69, 27),
                        (65, 50, 73, 32),
                        (62, 54, 71, 31),
                        (49, 54, 54, 26),
                    ]
                ]
            )
        surface(rows[::-1] if s < 0 else rows, METAL)
        cord("Onyx", [row[3][:3] for row in rows], 2)
        cord(IRON, [row[4][:3] for row in rows], 0.8)
    for x, y, z, dx, dy in [
        (83, 176, 29, 2, -76),
        (113, 181, -4, 45, -84),
        (132, 201, 23, 51, -58),
        (145, 235, 21, 55, -32),
        (93, 193, 51, -13, -60),
        (135, 181, -26, 33, -87),
    ]:
        path = [
            (s * x, y, z),
            (s * (x + 0.17 * dx), y + 0.26 * dy, z + 7),
            (s * (x + 0.57 * dx), y + 0.65 * dy, z + 9),
            (s * (x + dx), y + dy, z + 12),
        ]
        cord(METAL, path, [22, 15, 7, 0.2], 7, (1452, 167, 16, 31))
        cord(
            IRON,
            [(u, v, w + d) for (u, v, w), d in zip(path, [22, 15, 7, 0])],
            [1.3, 1, 0.6, 0.1],
        )


def dread_mantle():
    # Slashed strips and a ragged front skirt fall at different lengths.
    for s in (-1, 1):
        for k in range(18):
            skirt = k >= 10
            a = k % 10
            start = 305 if skirt else 168 + 7 * a
            span = rng.uniform(285, 446) if skirt else rng.uniform(295, 560)
            w = rng.uniform(11, 24)
            rows = []
            for j in range(29):
                t = j / 28
                x = (
                    14 + a * 9 + t * (14 + 6 * a)
                    if skirt
                    else 73 + 7 * a + 64 * sin(t * 1.5) ** 0.5 + 3 * a * t
                )
                x += 8 * sin(k + 6 * t)
                z = (
                    74 + 20 * t - 2 * a if skirt else 49 - 7 * a + 23 * sin(5 * t)
                ) + 7 * sin(13 * t + k)
                row = []
                for l in range(7):
                    u = l / 3 - 1
                    edge = (1 - 0.92 * t**3) * (
                        1 + (0.32 * rng.uniform(-1, 1) if abs(u) == 1 else 0)
                    )
                    y = start + span * t + abs(u) * t**6 * rng.uniform(-48, 0)
                    row.append(
                        (
                            s * (x + w * u * edge),
                            y,
                            z + 6 * cos(4 * u + 6 * t),
                            1060 + 8 * u + 4 * sin(k),
                            1047 + 108 * t,
                        )
                    )
                rows.append(row)
            surface(rows, WEAVE)
            if k % 3 == 0:
                cord(WEAVE, [row[-1][:3] for row in rows], 1.3, 5, (1056, 1124, 6, 47))
        for i in range(5):
            cord(
                WEAVE,
                [
                    (s * 32, 93 + i * 9, 22),
                    (s * 50, 142 + i * 7, 40),
                    (s * 81, 175 + i * 12, 61),
                    (s * 137, 202 + i * 18, 62),
                    (s * 164, 251 + i * 32, 26),
                    (s * 188, 353 + i * 43, 22),
                ],
                [7, 13, 16, 15, 8, 0.1],
                9,
                (1059, 1092, 8, 48),
            )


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
        dread_head()

    else:
        face()
        if mail:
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


def dread_axe(z):
    """Both faces of each crescent share the engraving on the painted blade."""
    loft(
        METAL,
        [
            (250, 8, 8, 0, z),
            (277, 12, 12, 0, z),
            (347, 11, 11, 0, z),
            (373, 14, 14, 0, z),
            (395, 11, 11, 0, z),
            (577, 11, 11, 0, z),
            (621, 16, 16, 0, z),
            (660, 12, 12, 0, z),
            (733, 12, 12, 0, z),
            (772, 8, 8, 0, z),
            (783, 13, 13, 0, z),
            (836, 0.2, 0.2, 0, z),
        ],
        (1557, 556, 11, 277),
        16,
        0.07,
    )
    for y, r in [
        (357, 13),
        (370, 15),
        (382, 14),
        (576, 12),
        (610, 16),
        (623, 15),
        (778, 12),
    ]:
        ring("Onyx", 0, y, z, r, r, 2.4)
        ring(BRASS, 0, y + 3, z, r, r, 0.85)
    for i in range(9):
        h = 388 + 21 * i
        for s in (-1, 1):
            cord(
                "Onyx",
                [
                    (11 * sin(a), h + s * 7 * sin(a), z + 11 * cos(a))
                    for a in [tau * j / 16 for j in range(17)]
                ],
                1.2,
            )
    for s in (-1, 1):
        for face in (-1, 1):
            rows = []
            for j in range(49):
                # Inner hooks fall away to the haft, swept outside edge.
                v = j / 24 - 1
                end = 108 - 57 * v * v
                tip = 51 - 5 * v
                row = []
                for u, d in [
                    (0, 3),
                    (0.08, 8),
                    (0.36, 11),
                    (0.65, 10),
                    (0.78, 8),
                    (0.8, 8),
                    (0.99, 0.4),
                    (1, 0),
                ]:
                    x = s * mix(6 + (tip - 6) * abs(v) ** 2.4, end, u)
                    y = (
                        691
                        + v * (29 + u * 87)
                        + 11 * v * v
                        - 26 * v * sin(pi * u) * abs(v) ** 3
                    )
                    row.append((x, y, z + face * d, 1557 + x, y))
                rows.append(row)
            surface(rows[:: face * s], METAL)
            for k in (0, 4, 7):
                cord(
                    "Onyx" if k == 0 else IRON,
                    [row[k][:3] for row in rows],
                    1.5 if k == 0 else 0.7,
                )
            for row in rows[::48]:
                cord(IRON, [p[:3] for p in row], 1.15)
            for sign in (-1, 1):

                def engrave(points, d=12, mat=BRASS, r=1, s=s, sign=sign, face=face):
                    cord(
                        mat,
                        [(x * s, 691 + sign * y, z + face * d) for x, y in points],
                        r,
                    )

                engrave(
                    [
                        (0, 0),
                        (26, 16),
                        (47, 18),
                        (65, 29),
                        (73, 49),
                        (67, 59),
                        (58, 55),
                        (59, 48),
                        (64, 47),
                    ],
                    r=0.9,
                )
                engrave(
                    [(18, 0), (41, 7), (55, 0), (71, 9), (78, 23), (73, 31), (67, 25)],
                    r=0.85,
                )
                engrave([(0, 66), (9, 35), (30, 14), (45, 0)], 17, "Onyx", 3)
                engrave([(0, 66), (9, 35), (30, 14), (45, 0)], 20, BRASS, 1)
                engrave(
                    [(76, 60), (81, 44), (79, 41), (86, 32)],
                    8,
                    "Cinder",
                    [0.2, 0.95, 0.6, 0.1],
                )
                engrave([(0, 84), (0, 40), (23, 0)], 14, IRON, 1.3)
            cord(
                "Onyx",
                [
                    (0, 691, z + face * 19),
                    (36 * s, 691, z + face * 17),
                    (87 * s, 691, z + face * 9),
                ],
                [5, 3, 0.2],
            )
        for sign in (-1, 1):
            edge = rows[0 if sign < 0 else -1]
            surface([edge, [(x, y, 2 * z - d, u, v) for x, y, d, u, v in edge]], METAL)
    for face in (-1, 1):
        for mat, w, d in [("Onyx", 24, 18), (BRASS, 20, 20), (METAL, 18, 22)]:
            surface(
                [
                    [
                        (
                            w * x * t,
                            691 + 1.65 * w * y * t,
                            z + face * (d + dz),
                            1557 + x * w * t,
                            691 + y * w * t * 1.65,
                        )
                        for x, y in [(0, -1), (1, 0), (0, 1), (-1, 0)]
                    ]
                    for t, dz in [(1, 0), (0.7, 3), (0.001, 9)]
                ],
                mat,
                True,
            )


def axe(x, y, z):
    if idx == 15:
        dread_axe(z)
        return
    if idx == 10:
        x = 0
    length = {2: 220, 7: 372, 10: 452, 13: 242}[idx]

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
                    + ((ch + (u - 0.5) * 53, belt - 66 + r * 40))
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
        if key in (METAL, CLOTH, SKIN, VISAGE, LOCK, WEAVE) or key.startswith(
            "Complexion"
        ):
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
    portraits = bpy.data.images.load(
        str(BASE / "public" / "knights.webp"), check_existing=True
    )
    for key in (METAL, SKIN, CLOTH, VISAGE, LOCK, WEAVE):
        mat = materials[key].copy()
        nodes = mat.node_tree.nodes
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = portraits if key in (VISAGE, LOCK, WEAVE) else image
        mat.node_tree.links.new(
            tex.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"]
        )
        for obj in collection.objects:
            if obj.type == "MESH" and obj.active_material == materials[key]:
                obj.active_material = mat
    bones["Root"][0].location.x = (idx - 7.5) * 1.32
    print(title, sum(len(faces) * 2 for _, faces, _ in groups.values()), "triangles")
bpy.ops.object.select_all(action="DESELECT")
# Open the editable source facing the company, with the shared sheets and baked portraits packed.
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
