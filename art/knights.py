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

import sys

import bmesh
import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "art"))
import surfaces
import armour
import portrait_fit
import weapons
from human_head import BACK, SHAPES, EXPRESSIONS, head_grid, eye_grid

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
    None,  # 16 is built separately in ashwing.py.
    "Flamus",
    "Malrec",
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
    None,
    (321, 76, 207, 36, 149, 322, 364, 469, 843),
    (955, 85, 214, 36, 157, 956, 986, 460, 849),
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
    None,
    (72, 754, 39, 203, 381, 697, 34, 202),
    (889, 798, 43, 210, 1008, 727, 42, 212),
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
armor.extend(
    [
        None,
        (204, 910, 160, 1146, 116, 500, 198, 275),
        (864, 961, 783, 1162, 778, 533, 836, 271),
    ]
)
RANGERS = (1, 4, 9, 12, 17)
CLERICS = (3, 6, 11, 18)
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
    ("Goose", 0xD3C4A7, 0.02, 0.84),
    ("Crimson", 0x89141D, 0.12, 0.64),
    ("Cinder", 0xF8420B, 0.3, 0.28),
    ("Ember", 0xFF7210, 0.21, 0.38),
    ("Jade", 0x378D30, 0.23, 0.18),
    ("Witchfire", 0x91FF37, 0.22, 0.29),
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
            if mat in (VISAGE, LOCK, WEAVE) or (
                idx in (17, 18) and mat in (CLOTH, METAL, SKIN)
            ):
                uv.append((p[3] / 1254, 1 - p[4] / 1254))
            else:
                uv.append((p[3] / 1774, 1 - p[4] / 887) if len(p) > 3 else (0, 0))
            if i and (j or wrap):
                a = first + (i - 1) * n + (j - 1) % n
                b = first + (i - 1) * n + j
                faces.append((a, a + n, b + n, b))


def loft(mat, sections, tex=None, n=20, flute=0, peak=0, rear=None):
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
                cx, cy, sx, sy = rear if rear and v < 0 else tex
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


def groom(material, points, r, n):
    """Sweep a convex ribbon with tapering edges over each guide."""
    pelt = material.startswith("Pelt")
    path = list(map(Vector, points))
    mid = path[len(path) // 2]
    lane = int(abs(17 * mid.x + 5 * mid.z + mid.y)) % 4
    rows = []
    previous = None
    across = (-1, -0.48, 0, 0.48, 1) if n >= 6 else (-1, 0, 1)
    for i, pt in enumerate(path):
        t = i / (len(path) - 1)
        tangent = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        # Anchor the cards to the scalp, mandible, or rolled shoulder.
        normal = (
            (pt - Vector((0, 226, 0))) if pelt else pt - Vector((0, min(pt.y, 106), -5))
        )
        if not pelt and pt.y < 100:
            normal.y = pt.y - 100
        if pelt:
            normal.x *= 0.34
        normal.normalize()
        side = tangent.cross(normal)
        if previous is not None:
            transported = previous - tangent * previous.dot(tangent)
            if side.dot(transported) < 0:
                side = -side
            side = transported.normalized() * 0.76 + side * 0.24
        if side.length < 0.0001:
            side = tangent.orthogonal()
        side.normalize()
        previous = side
        outward = side.cross(tangent)
        if outward.dot(normal) < 0:
            outward = -outward
        width = r[i] if isinstance(r, list) else r
        row = []
        for u in across:
            arch = 0.88 - 0.52 * u * u
            pos = pt + width * (side * u * (2.08 if pelt else 1.53) + outward * arch)
            row.append(
                (*pos, 1774 * (lane + 0.5 + 0.49 * u) / 4, 887 * (0.015 + 0.97 * t))
            )
        rows.append(row)
    surface(rows, material)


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
    if (stone or gem) == "Witchfire":
        # A faceted emerald surrounds a small luminous inclusion.
        def facet(a, scale, depth):
            return (
                x + sin(a) * scale * r * 0.64,
                y + cos(a) * scale * r * 0.82,
                z + depth * r,
            )

        surface(
            [
                [facet(tau * j / 8, q, d) for j in range(8)]
                for q, d in [(1, 0.31), (0.82, 0.56), (0.43, 0.79), (0.03, 0.81)]
            ],
            "Jade",
            True,
        )
        orb("Witchfire", x, y, z + r * 0.79, r * 0.18, r * 0.27, r * 0.12, n=7)
        for j in range(4):
            px, py, pz = facet(tau * j / 4, 0.92, 0.44)
            orb(GOLD, px, py, pz, r * 0.11, r * 0.11, r * 0.13, n=6)
    else:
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


def reference_sheet(filename):
    import numpy as np

    image = bpy.data.images.load(str(BASE / "public" / filename), check_existing=True)
    pixels = np.empty(image.size[0] * image.size[1] * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    return pixels.reshape(image.size[1], image.size[0], 4)[::-1, :, :3]


# Optional fitted swatches supplied by other companies sharing these joints.
fitting = None


def dawn_fit():
    """Seraph's shoulder, sleeve, waist and leg cut, independent of weapon."""
    return fitting.female if fitting else idx in (1, 3, 6, 9, 11)


def offset_stance(p, bone):
    # Settle the weight onto the left leg. Keep the head, hands and weapons
    # rigid, with the supporting boot behind the leading foot. The same
    # profile is used for joint centres and geometry before race scaling.
    if not dawn_fit() or (not fitting and idx == 11):
        return p
    if bone == "Head" and not fitting and idx in (1, 3, 6, 9):
        # The temples, ear attachments, jewelry and groom move with the jaw.
        # Taper out at the collar so the braid and its binding retain their fit.
        x, y, z = p
        influence = min(1, max(0, (202 - y) / 43))
        outer = min(1, max(0, (abs(x) - 12) / 17))
        scale = (0.068 + 0.046 * outer) if idx == 1 else (0.063 + 0.042 * outer)
        return x * (1 - scale * influence), y, z
    if bone not in ("Hips", "Spine", "ThighL", "ThighR", "KneeL", "KneeR"):
        return p
    x, y, z = p
    weight = max(0, min((y - 224) / 162, 1, (785 - y) / 363))
    if bone.startswith(("Knee", "Thigh")):
        side_sign = 1 if bone.endswith("L") else -1
        step = min(1, max(0, (y - 452) / 304))
        z -= side_sign * step * 21
        x -= side_sign * step * 9
    return (x + 10 * weight, y, z)


def fit_rig(transform):
    for (bone, _), (verts, _, _) in groups.items():
        verts[:] = [transform(p, bone) for p in verts]
    for name, (obj, origin) in bones.items():
        p = transform(origin, name)
        if obj.parent:
            parent = bones[obj.parent["rigJoint"]][1]
            obj.location = xyz(p) - xyz(parent)
        bones[name] = (obj, p)


def breastplate():
    # The high point of each breastplate follows the keel in the painting.
    # Reduce raised chisel detail to shallow folds for quilted cloth.
    leather = idx in (4, 12, 13)
    cloth = idx == 4
    ground = surfaces.cuirass(idx)
    if fitting:
        ground, relief = fitting.plate(ground)
    elif idx in armour.BODICES:
        ground, relief = armour.breastplate(idx, reference_sheet(plate_path), ground)
    else:
        relief = None
    plate = painted_material("Cuirass" + title, CLOTH if leather else METAL, ground)
    w = width
    corslet = dawn_fit()
    sections = [
        (177, 34, 33, 0),
        (186, 36, 34, 0),
        (198, w * 0.70, 44, 0),
        (212, w * 0.93, 54, 0),
        (230, w, 65, 2),
        (247, w * 1.01, 70, 4),
        (265, w * (0.948 if corslet else 0.97), 67, 3),
        (288, w * (0.83 if corslet else 0.91), 59 if corslet else 62, 2),
        (325, w * (0.72 if corslet else 0.76), 50, 0),
        (365, w * 0.78, 52, 0),
    ]

    def point(a, y):
        t = (y - 177) / 188
        u = sin(a)
        v = cos(a)
        r, d, z = blend_rows(sections, y)
        tool = 0
        if relief is not None and v > 0:
            tool = relief[round(319 * t), round(159.5 * (1 + u))] * (
                3.2 if leather else 9.5
            )
        depth = 0.58 * cos(a * 8) + tool
        if cloth:
            depth += (2.9 * sin(a * 21 + 3 * t) + 1.2 * cos(a * 41 - 6 * t)) * sin(
                t * pi
            )
        elif not leather:
            depth += (3.4 if idx in (0, 7, 8, 14, 17) else 1.26) * max(
                0, 1 - abs(u) * 6
            )
        # Keep the crest on the front and pull the unmarked side texture
        # across the inside back, below the cloak.
        tx = u if v >= -1e-6 else (0.984 if u >= 0 else -0.984)
        return (
            u * (r + depth),
            y + 4 * max(0, v) ** 5,
            z + v * (d + depth),
            887 + 884 * tx,
            1.5 + 884 * t,
        )

    rows = [
        [point(j * tau / 96, 177 + i * 188 / 56) for j in range(96)] for i in range(57)
    ]
    surface(rows, plate, True)
    if idx == 2 and not fitting:
        # The painting shows only a sliver of mail below the blue sash.
        # Wrap interlinked rows at the same scale as the shoulder coifs.
        bib = []
        for j in range(25):
            t = j / 24
            line = []
            for i in range(33):
                u = i / 16 - 1
                a = u * (1.01 - 0.24 * t)
                x, y, z, *_ = point(a, 197 + 110 * t)
                line.append((x * 1.024, y, z + 2.7, 887 + 723 * u, 887 * t))
            bib.append(line)
        surface(bib, chain_mail())
        for edge in (0, -1):
            guide = [p[edge][:3] for p in bib]
            cord(WOOD, guide, 3.2, 7)
            for x, y, z in guide[3:-1:4]:
                orb(BRASS, x, y, z + 2, 1.7, 1.7, 1.7, n=7)
    if idx in (3, 11):
        # Fold each ray along a raised centreline. Project the base onto
        # the breastplate so no points float when seen in profile.
        for j in range(8):
            a = j * pi / 4
            r = (36 if j == 0 else 31) if j % 2 == 0 else 18

            def ray(rad, offset, h):
                y = 241 + rad * cos(a) - offset * sin(a)
                x = rad * sin(a) + offset * cos(a)
                z = point(asin(x / blend_rows(sections, y)[0]), y)[2]
                return x, y + 4, z + h

            surface(
                [
                    [
                        ray(
                            i * r / 10,
                            u * 5.2 * (1 - i / 10),
                            1.6 + (1 - abs(u)) * 4 * (1 - i / 10),
                        )
                        for u in (-1, 0, 1)
                    ]
                    for i in range(11)
                ],
                GOLD,
            )
        orb(BRASS, 0, 245, 80, 7.6, 7.6, 4.1, n=14)
        orb(GOLD, 0, 245, 82, 6, 6, 3.6, n=12)
    if idx == 9:
        # Gilded rose, with overlapping petals worked into the plate.
        def rose(x, y, h):
            a = asin(x / blend_rows(sections, y)[0])
            px, py, pz, *_ = point(a, y)
            return px, py, pz + h

        cord(BRASS, [rose(3 * sin(t / 10), 248 + t, 1.3) for t in range(35)], 1.35)
        for sign in (-1, 1):
            for start in (256, 269):
                cord(
                    GOLD,
                    [rose(sign * t, start - t * 0.68, 1.5) for t in (0, 5, 10, 16)],
                    [0.8, 3.8, 2.4, 0.2],
                )
        for k, r in enumerate((22, 15, 8)):
            for leaf in range(5):
                arc = []
                for i in range(11):
                    t = i / 10
                    a = tau * (leaf + t * 1.25) / 5 + k * 0.64
                    d = r * (0.62 + 0.38 * sin(pi * t))
                    arc.append(
                        rose(
                            d * cos(a),
                            231 + d * sin(a),
                            1.6 + k * 1.3 + 1.5 * sin(pi * t),
                        )
                    )
                cord(GOLD, arc, [0.37 + 2.25 * sin(pi * i / 10) for i in range(11)])
        orb(GOLD, *rose(0, 231, 5), 4, 4, 3, n=9)
    if idx == 4:
        for sign in (-1, 1):
            for a in (1.097, 1.17):
                cord(
                    WOOD, [point(a * sign, 206 + 4 * j)[:3] for j in range(35)], 1.9, 6
                )
    if idx in (0, 1, 3, 6, 7, 8, 9, 10, 11, 14, 17, 18):
        # Trace rolled edges over the raised central relief rather than
        # hanging straight pieces of trim across the front of the plate.
        for sign in (-1, 1):
            for delta in (0, 0.09):
                path = []
                for j in range(45):
                    f = j / 44
                    a = sign * (0.83 + 0.39 * sin(pi * f) - 0.25 * f + delta)
                    x, y, z, *_ = point(a, 204 + 132 * f)
                    path.append((x * 1.007, y, z * 1.01))
                cord(trim, path, 1.22 if delta == 0 else 0.68, 6)
                if delta:
                    for p in path[5:-2:6]:
                        orb(trim, *p, 1.9, 1.9, 1.9, n=7)


def fauld(engraving):
    """Two overlapping belly plates fitted to the waist. The upper
    edge rises into a point on the breastbone and rolls over the sides."""
    for k in (1, 0):
        rows = []
        for j in range(10):
            t = j / 9
            row = []
            for i in range(65):
                a = tau * (i / 64 - 0.5)
                peak = max(0, cos(a)) ** 4
                y = (
                    297
                    + 24 * k
                    - peak * (12 if idx in (1, 6, 9, 10) else 6) * (1 - t)
                    + 32 * t
                    + 7 * peak * t
                )
                # The high point must clear the keel under the rolled lip.
                d = (
                    60.5
                    + (10.4 if k == 0 else -1.0) * (1 - t) ** 1.45
                    - 2 * k * t
                    + 1.5 * sin(t * pi)
                )
                w = width * (0.90 - 0.087 * k - 0.066 * t)
                row.append(
                    (
                        w * sin(a),
                        y,
                        d * cos(a),
                        1774 * (1 if k else 4) * i / 64,
                        887 * (0.08 + 0.8 * t),
                    )
                )
            rows.append(row)
        surface(rows, harness if k else engraving)
        for j, r in [(0, 1.42), (1, 0.5), (9, 1.03)]:
            cord(trim, [pt[:3] for pt in rows[j]], r, 6)
        for i in range(18, 47, 4):
            orb(trim, *rows[2][i][:3], 1.53, 1.53, 1.53, n=7)


def girdle():
    w = width * 0.88
    # Buckle shape, fittings and stamp match each house.
    loft(
        WOOD,
        [
            (342, w, 63, 0, 0),
            (345, w + 1, 64, 0, 0),
            (368, w + 1, 65, 0, 0),
            (371, w, 64, 0, 0),
        ],
        n=52,
    )
    for y in (344, 369):
        ring(BRASS, 0, y, 0, w + 1, 65, 1.14)
    for sign in (-1, 1):
        for j in range(6):
            a = sign * (0.43 + 0.29 * j)
            x, z = (w + 1) * sin(a), 65 * cos(a)
            if j in (0, 3):
                cord(trim, [(x, 344, z), (x * 1.03, 356, z * 1.03), (x, 369, z)], 2, 6)
            else:
                orb(trim, x, 356, z, 2.1, 2.1, 2.1, n=7)
    if idx in (4, 10, 12):
        edge = [
            (-17, -9),
            (-14, -13),
            (13, -13),
            (17, -9),
            (17, 9),
            (13, 13),
            (-14, 13),
            (-17, 9),
            (-17, -9),
        ]
        cord(BRASS, [(x, 356 + y, 68) for x, y in edge], 2.65, 7)
        cord(trim, [(-17, 356, 69), (-6, 356, 70), (3, 356, 67)], 1.86, 7)
    else:
        orb(trim, 0, 356, 65, 20, 20, 5, n=22)
        orb("Onyx", 0, 356, 66, 17, 17, 5, n=22)
        if idx in (3, 6, 11):
            star(0, 356, 73, 16)
        elif idx in (1, 2, 5, 7, 8, 9, 13, 14, 15):
            for turn in (0, pi):
                braid = []
                for j in range(97):
                    a = tau * j / 96
                    r = 10.4 + 3.45 * cos(a * 5 + turn)
                    braid.append(
                        (r * sin(a), 356 + r * cos(a), 71 + 0.7 * sin(a * 5 + turn))
                    )
                cord(trim, braid, 1, 6)
            orb("Ruby" if idx in (9, 15) else trim, 0, 356, 72, 4.7, 4.7, 3.8, n=9)
        else:
            jewel(0, 356, 70, 12, "Witchfire" if idx == 18 else "Ruby")


def body():
    joint("Hips", "Root", (0, 411, 0))
    joint("Spine", "Hips", (0, 352, 0))
    w = width
    # Open heads have a continuous throat. Covered heads retain their lining.
    if idx == 11:
        # The painting shows skin in the shadow of the helm. Keep the
        # throat behind the raised collar without altering the head pivot.
        loft(
            VISAGE,
            [
                (125, 28, 29, 0, 1),
                (143, 28, 31, 0, 0),
                (156, 23, 23, 0, 0),
                (176, 23, 22, 0, -2),
                (194, 34, 32, 0, -1),
            ],
            (1107, 817, 12, 10),
            40,
        )
    elif idx not in SHAPES and not (
        fitting and (fitting.elf or fitting.small or fitting.hob)
    ):
        loft(
            SKIN if not helm else DARK,
            [(112, 26, 24, 0, 0), (175, 27, 27, 0, 0), (219, 38, 34, 0, 0)],
            (nose, chin + 12 if idx in (1, 3, 4, 6, 9) else chin - 6, 17, 9),
        )

    # Convex cuirass, fauld, rolled gorget and lining.
    breastplate()
    gorget = painted_material(
        "Gorget" + title,
        METAL,
        fitting.tint(surfaces.damascene(idx)) if fitting else surfaces.damascene(idx),
    )
    if idx not in (4, 12, 13, 15):
        fauld(gorget)
    rows = []
    for y, r, d, t in [
        (159, 36, 33, 0),
        (172, 38, 36, 0.48),
        (185, 40, 40, 1),
        (186, 41, 40, 1),
        (187, 42, 41, 1.01),
        (198, w * 0.81, 52, 1.48),
        (209, w * 0.95, 60, 2),
    ]:
        row = []
        for j in range(97):
            a = tau * (j / 96 - 0.5)
            row.append(
                (
                    r * sin(a),
                    y + 8 * max(0, cos(a)) ** 5,
                    d * cos(a),
                    1774 * 4 * j / 96,
                    887 * t,
                )
            )
        rows.append(row)
    surface(rows, gorget)
    # Line the opening so the viewer can't see through the armour.
    loft(DARK, [(159, 36, 33, 0, 0), (166, 20, 19, 0, 0)], n=48, peak=8)
    for j in range(16):
        a = tau * j / 16
        orb(
            trim,
            39 * sin(a),
            173 + 8 * max(0, cos(a)) ** 5,
            37 * cos(a),
            1.52,
            1.52,
            1.52,
            n=7,
        )
    for h, r, d in [(160, 36, 33), (186, 41, 40), (208, w * 0.95, 60)]:
        ring(trim, 0, h, 0, r, d, 1.7, 8)
    girdle()
    if idx == 17:
        for sign in (-1, 1):
            for k in range(3):
                cord(
                    "Ember",
                    [
                        (0, 277 - k * 10, 74),
                        (sign * 10, 257 - k * 9, 76),
                        (sign * (27 + 6 * k), 244 - k * 6, 71),
                        (sign * (44 + 4 * k), 222 - k * 6, 60),
                    ],
                    [0.4, 2.4, 1.3, 0.14],
                    6,
                )
    if idx == 18:
        jewel(0, 206, 84, 19, "Witchfire")
        for sign in (-1, 1):
            for j in range(3):
                cord(
                    GOLD,
                    [
                        (sign * 17, 206, 89),
                        (sign * (31 + 9 * j), 202 - j * 4, 63),
                        (sign * (55 + j * 6), 196 - j * 6, 39),
                    ],
                    [3.7, 2.4, 0.15],
                )
    if idx == 15:
        dread_armor()
    joint("Mantle", "Spine", (0, 190, -34))
    cloak()


def cape_material():
    """A woven back panel with a single UV island and a couched border."""
    import numpy as np

    hues = [
        "71121b",
        "174b36",
        "1d3552",
        "d5c7ac",
        "61311d",
        "493531",
        "0b5456",
        "32174b",
        "571723",
        "711220",
        "782125",
        "e1d3b4",
        "513327",
        "422520",
        "57151d",
        "211920",
        None,
        "891c0d",
        "351842",
    ]
    y, x = np.mgrid[0:1:768j, 0:1:512j]
    color = np.array(list(bytes.fromhex(fitting.cloak if fitting else hues[idx]))) / 255
    silk = np.ones((*x.shape, 4), dtype=np.float32)
    detail = np.random.default_rng(idx).normal(0, 0.034, x.shape)
    shade = (
        0.78 + 0.17 * np.sin(10 * x + 6 * y) + 0.13 * np.cos(22 * x - 3 * y) + detail
    )
    # Fine warp and weft below the main damask. Keep the pattern
    # directional so pale cloth does not show concentric moire rings.
    weave = 0.022 * np.cos(722 * x + 4 * np.sin(y * 28)) + 0.027 * np.sin(
        994 * y + 1.6 * np.cos(60 * x)
    )
    weave += 0.015 * np.cos(316 * x + 211 * y)
    if fitting and hasattr(fitting, "weave"):
        return fitting.weave(x, y, shade + weave)
    edge = np.minimum(np.minimum(x, 1 - x), 1 - y)
    stitch = np.abs(np.sin(68 * (x + y))) * 0.016 + 0.032
    thread = (
        (np.abs(edge - 0.014) < 0.003)
        | (np.abs(edge - 0.061) < 0.002)
        | (np.abs(edge - stitch) < 0.003)
    )
    embroidery = fitting.charge(x, y) if fitting else surfaces.standard(idx)
    # The upper badge can disappear behind braids or a quiver. Carry its
    # visual language down the mantle, where it reads from the battle camera.
    key = fitting.id if fitting else idx
    royal = key in (11, 15, 17, 18, 51, 55, 59)
    u, v = abs(x - 0.5) * 2, (y - 0.41) * 2.85
    sweep = 0.35 + (key % 4) * 0.045
    arc = np.sqrt((u / 0.73) ** 2 + (v / 1.14) ** 2)
    quill = np.arctan2(v, u) * (12 + key % 4)
    line = abs(arc - 0.9 + 0.055 * np.cos(quill))
    tendril = (line < 0.013) | (abs(arc - 0.99) < 0.008)
    leaf = abs(arc - 0.8) * 9 + abs(np.sin(quill)) < 0.88
    # Geometric step-work for the mountain courts, thorns for the clans.
    if fitting and fitting.dwarf:
        arc = u + abs(v) * 0.72
        tendril = (abs(arc - 0.8) < 0.018) | (abs(arc - 0.74) < 0.009)
        leaf = abs(arc - 0.635) * 10 + abs(np.sin(22 * v)) < 0.84
    elif fitting and not fitting.elf:
        leaf = (arc > 0.76) & (arc < 0.86 + 0.19 * np.sin(quill))
    wreath = (tendril | leaf) & (v > -0.4) & (edge > 0.077)
    tail = u + abs(v - 1.25) * sweep
    drops = (abs(tail - 0.16) < 0.014) | (tail < 0.084)
    chevron = y - 0.92 + u * (0.25 if royal else 0.16)
    fringe = (abs(chevron) < 0.005) | (abs(chevron + 0.023) < 0.003)
    fringe |= abs(chevron + 0.065) * 20 + abs(np.sin(30 * u)) < 0.77
    embroidery = np.maximum(
        embroidery,
        (wreath | drops | (fringe & (edge > 0.074))) * (1 if royal else 0.70),
    )
    # A quiet, tone-on-tone damask under the raised gold thread.
    damask = np.sin(28 * pi * x + 2 * np.sin(29 * y)) * np.sin(
        39 * pi * y + np.cos(21 * x)
    )
    shade += 0.055 * np.maximum(0, damask)
    if idx not in (4, 12, 13, 15):
        # A small quatrefoil runs between the two stitched borders.
        along = np.where(1 - y < np.minimum(x, 1 - x), x * 19, y * 28)
        a = along % 1 - 0.5
        b = (edge - 0.037) * 22
        rosette = 0.222 + 0.07 * np.cos(4 * np.arctan2(b, a))
        motif = np.abs(np.hypot(a, b) - rosette) < 0.047
        thread |= motif | (np.hypot(a, b) < 0.048)
        thread &= edge > 0.007

    if idx in (4, 12, 13, 15):
        # Worn linen or charred silk. Break the border and the charge
        # where the fabric has thinned away.
        wear = (
            np.sin(199 * x + 67 * y)
            + np.cos(99 * y + 87 * x)
            + np.sin(51 * y + idx + 75 * x)
        )
        worn = wear + 16 * detail > (1.45 if idx == 12 else 2.13)
        thread &= ~worn
        embroidery *= np.where(worn, 0.22, 1.0)
    silk[:, :, :3] = color * (shade + weave)[..., None]
    gold = np.array([0.78, 0.53, 0.26]) if idx != 15 else np.array([0.89, 0.23, 0.06])
    if idx in (3, 11):
        gold = np.array([0.58, 0.36, 0.15])
    if idx in (2, 4, 5, 7, 12, 13, 14):
        gold = (
            np.array([0.66, 0.57, 0.45]) if idx != 12 else np.array([0.46, 0.32, 0.19])
        )
    if fitting and (fitting.elf or fitting.dwarf):
        if fitting.trim == "Iron":
            gold = np.array([0.59, 0.57, 0.56])
        else:
            gold *= np.array([0.87, 0.82, 0.76])
        # Finer warp and weft between the raised threads on the yoke.
        silk[:, :, :3] *= (0.83 + 0.07 * np.cos(1021 * x) * np.sin(1506 * y))[..., None]
    if fitting and sum(color) > 1.85:
        gold = np.array([0.51, 0.285, 0.08])
    if idx in (1, 9) and not fitting:
        # Tarnished leaf and rose threads. Keep highlights on the folds.
        gold *= np.array([0.85, 0.79, 0.73])
    silk[thread, :3] = gold * (shade[thread, None] + 0.24)
    stitch = 0.085 * np.sin(x * 802 + y * 783)
    gilt = (
        gold
        * (shade + 0.18 + stitch + 0.3 * (np.roll(embroidery, 1, axis=0) - embroidery))[
            ..., None
        ]
    )
    silk[:, :, :3] = mix(silk[:, :, :3], gilt, embroidery[..., None])
    return painted_material("Brocade" + title, CLOTH, np.clip(silk, 0, 1))


def cloak():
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
        None,
        620,
        630,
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
        None,
        192,
        186,
    ][idx]

    def fold(u, t):
        w = mix(width * 1.17, span, t**0.64)
        hem = (
            min(633, length + 18)
            - abs(u) ** 3 * 64
            + sin(16 * u) * 8
            + 8 * cos(7 * u + idx)
        )
        if idx in (4, 12, 13, 14, 15):
            # Distressed hems have short irregular tears and occasional
            # deeper notches. Keep the two sides from repeating.
            hem += 10 * sin(15 * u + idx) + 4 * sin(45 * u - idx)
            hem -= 26 * max(0, sin(26 * u + 3 * sin(7 * u))) ** 8
            hem -= 37 * exp(-(((u + 0.38) / 0.047) ** 2))
            hem -= 28 * exp(-(((u - 0.71) / 0.05) ** 2))
        # Compress only the longest folds as they approach the sole
        # plane. Keep the ragged outline and its embroidered border.
        excess = max(0, 189 + hem + abs(u) * 15 - 811)
        y = 189 + t * hem + abs(u) * 15 - excess**2 / (excess + 21) * t**3
        z = (
            -77
            - 61 * t**1.5
            + 15 * sin(8 * t + 3 * u) * t
            + 9 * sin(idx + 5 * t + 1.8 * u) * sin(11 * u - 2 * t) * t
            + 7 * sin(3 * u + idx) * sin(14 * t + 4 * u) * t**2
            - 17 * t**2
            + (45 + 137 * t) * abs(u) ** 3
            + (7 + 12 * t)
            * (
                cos(
                    24 * u
                    + 2.7 * t
                    + 0.74 * sin(7 * u + 4 * t)
                    + 0.43 * sin(5 * t + idx)
                )
                + 0.31 * sin(47 * u - 1.6 * t)
            )
        )
        if idx in (0, 4, 7, 11, 12):
            # Leave room for the domed backs of the pauldrons under
            # the yoke, fading back into the hanging folds by the elbow.
            z -= 60 * abs(u) ** 3 * max(0, 1 - (t / 0.30) ** 2) ** 2
        return (
            u * w
            + sin(t * 3) * 11 * t
            + (19 + idx % 5 * 5) * t**2 * sin(idx * 2.1 + t * 4 + u * 1.9),
            y,
            z,
            1774 * (u + 1) / 2,
            887 * t,
        )

    brocade = cape_material()

    # Continue the back folds over both shoulders to a rolled collar.
    # The first panel shares its lower row with the rest of the cape.
    def yoke(u, t):
        x, y, z, tx, _ = fold(u, 0)
        a = u * pi * 0.69
        v = t * t * (3 - 2 * t)
        r = 39 + 4 * sin(11 * a)
        return (
            mix(x, r * sin(a), v),
            mix(y, 181 + 16 * abs(u) ** 3, t)
            - sin(t * pi) * (9 + 3 * abs(u))
            + 2.7 * sin(15 * t + 3 * u),
            mix(z, -r * cos(a), t) - 6 * sin(pi * t),
            tx,
            887 * (0.15 - 0.15 * t),
        )

    rows = [[yoke(j / 64 - 1, i / 14) for j in range(129)] for i in range(14, 0, -1)]
    for i in range(41):
        t = i / 40
        rows.append(
            [fold(j / 64 - 1, t)[:4] + (887 * (0.15 + 0.85 * t),) for j in range(129)]
        )
    surface(rows, brocade)
    # Turn the exposed edges of the yoke down into the undercoat.
    for sign in (-1, 1):
        inset = []
        for j in range(15):
            x, y, z, tx, ty = yoke(sign, j / 14)
            inset.append(
                [
                    (x, y, z, tx, ty),
                    (0.96 * x, y + 8, z + 5, tx - sign * 26, ty),
                    (x * 0.91, y + 37, z + 9, tx - sign * 132, ty),
                ]
            )
        surface(inset[::sign], brocade)
    for t in (0.33, 0.41, 0.88):
        cord(trim, [yoke(j / 64 - 1, t)[:3] for j in range(129)], 0.74, 5)
    if fitting and fitting.elf:
        fitting.leaf_mantle(fold)
    elif fitting and fitting.dwarf:
        fitting.rune_mantle(fold)
    elif fitting and (fitting.small or fitting.hob):
        fitting.solar_mantle(fold)
    if not fitting and idx not in (1, 9, 15):
        mantle_clasp(fold)
    if fitting and fitting.id >= 60:
        # The elemental courts fasten chains to the mantle itself. Follow
        # each fold to keep the fine chain visible from the back in motion.
        for depth in (0.132, 0.238):
            path = []
            for j in range(97):
                u = (j / 48 - 1) * 0.82
                x, y, z = fold(u, 0.059 + depth * (1 - (u / 0.82) ** 2))[:3]
                path.append((x, y, z - 3))
                if j % 12 == 0:
                    orb(trim, x, y, z - 4, 5.1, 6, 5.1, n=8)
                    orb(fitting.jewel, x, y, z - 8, 3.8, 5.3, 3, n=8)
            cord(trim, path, 1.9)
    # Weight the sweeping corners with a band of stitched metal and
    # alternating bosses. Work in fold space so all pieces follow the cloth.
    if idx not in (4, 12, 13, 15):
        for s in (-1, 1):

            def piping(t):
                return fold(s * (0.79 - 0.04 * sin(t * pi)), t)[:3]

            cord(trim, [piping(i / 48) for i in range(7, 47)], 1.28, 5)
            for i in range(9, 47, 4):
                orb(trim, *piping(i / 48), 3.3, 5, 3.3, n=6)
    if idx == 15:
        # A broken iron ward runs over the actual folds of the cloak.
        # Fissures under each rune glow through the black iron lattice.
        for sign in (-1, 1):
            for lane in range(2):
                start = 0.045 + 0.12 * lane

                def ward(t):
                    u = sign * ((0.73 - 0.09 * lane) * (1 - t) ** 0.86)
                    x, y, z, *_ = fold(
                        u, start + (0.196 - 0.053 * lane) * sin(t * pi / 2)
                    )
                    return x, y, z - 4

                chain = [ward(i / 52) for i in range(53)]
                cord("Onyx", chain, 2.4, 6)
                for i in range(1, 51, 3):
                    x, y, z = chain[i]
                    orb(IRON, x, y, z, 2.76, 3.54, 2.47, n=6)
                    if i % 2 == 0:
                        orb("Cinder", x, y, z - 2.36, 0.87, 1.18, 0.65, n=5)
            for i in range(6):
                u = sign * (0.71 + 0.021 * sin(7 * i))
                t = 0.31 + 0.091 * i
                rune = [
                    fold(u + sign * a, t + b)
                    for a, b in [
                        (0, -0.032),
                        (0.061, -0.007),
                        (0, 0.031),
                        (-0.066, -0.006),
                        (0, -0.032),
                    ]
                ]
                cord("Onyx", [(x, y, z - 3.1) for x, y, z, *_ in rune], 1.87, 5)
                cord(
                    "Cinder",
                    [(x, y, z - 4.9) for x, y, z, *_ in rune[1:]],
                    [0.11, 0.76, 0.52, 0.11],
                    5,
                )
        dread_mantle()
        return
    for t in (0.969, 0.992):
        cord(trim, [fold(j / 64 - 1, t)[:3] for j in range(129)], 1.15, 4)
    for s in (-1, 1):
        cord(trim, [fold(s, i / 40)[:3] for i in range(41)], 1.25, 4)
    brooch = {
        0: -39,
        1: 43,
        3: -44,
        4: 58,
        6: 32,
        7: -47,
        8: -57,
        9: 62,
        11: 43,
        12: 53,
        18: 0,
    }.get(idx, 43)
    if idx in (17, 18):
        for side in (-1, 1):
            pinned_mantle(side, brocade, fold)
        if idx == 17:
            clasp(-46, 204, 82)
            jewel(46, 205, 79, 9, "Ruby")
            cord(
                GOLD,
                [
                    (-46, 204, 79),
                    (-15, 216, 73),
                    (0, 217, 72),
                    (15, 216, 73),
                    (46, 205, 79),
                ],
                1.8,
            )
        return
    if idx == 8 and not fitting:
        # The marshal wears his cloak behind the shoulders. The painted
        # gilt rope falls across the breastplate between two medallions.
        for side in (-1, 1):
            clasp(side * 63, 203, 62)
            cord(
                GOLD,
                [(side * 62, 203, 61), (side * 73, 193, 52), (side * 92, 182, 32)],
                [5, 4, 2],
            )
        for strand_no in range(3):
            path = []
            for j in range(85):
                t = j / 84
                roll = t * tau * 12 + tau * strand_no / 3
                path.append(
                    (
                        126 * t - 63,
                        204 + 19 * sin(pi * t) + 2.4 * sin(roll),
                        63 + 11 * sin(pi * t) + 2.45 * cos(roll),
                    )
                )
            cord(GOLD if strand_no else BRASS, path, 1.87, 6)
        return
    if idx == 9 and not fitting:
        # Attach Isolde's mantle underneath the shoulder caps. Two gathered
        # loops run behind the gorget, leaving the rose on the chest exposed.
        for side in (-1, 1):
            panels = []
            for j in range(27):
                t = j / 26
                row = []
                for i in range(23):
                    u = i / 22
                    bx, by, bz = fold(side * (0.18 + u * 0.68), 0.118)[:3]
                    ridge = 3.3 * sin(21 * u + 3 * t) + 1.6 * sin(38 * u - t)
                    row.append(
                        (
                            mix(side * (32 + 56 * u), bx, t),
                            mix(195 + 14 * u, by, t) - (31 + ridge) * sin(pi * t),
                            mix(14, bz, t) + ridge,
                            1774 * (0.06 + 0.21 * u),
                            887 * (0.4 + 0.21 * t),
                        )
                    )
                panels.append(row)
            surface(panels[::side], brocade)
            cord(BRASS, [row[-1][:3] for row in panels], 1.37)
            # The pin sits in a leather tab folded over the shoulder seam.
            tab = []
            for j, (x, y, z, half) in enumerate(
                [
                    (26, 183, 25, 5),
                    (36, 192, 36, 7),
                    (47, 199, 43, 9),
                    (56, 202, 40, 7),
                    (66, 211, 29, 4),
                ]
            ):
                tab.append(
                    [
                        (
                            side * (x - 3 * u),
                            y + half * u,
                            z + 3.1 * (1 - u * u),
                            443 + u * 247,
                            887 * j / 4,
                        )
                        for u in (-1, -0.5, 0, 0.5, 1)
                    ]
                )
            surface(tab[::side], brocade)
            for lane in (0, -1):
                cord(BRASS, [p[lane][:3] for p in tab], 0.84, 5)
            jewel(side * 47, 199, 46, 6, "Ruby")
        return
    if fitting and fitting.id in (40, 42, 45, 48, 58, 59):
        fitting.gathered_mantle(brocade)
        return
    if fitting and (fitting.leaf_collar or fitting.plate_collar):
        return
    if fitting and fitting.casting_hand:
        # The mage's pauldrons sit over the cape. Leave the brooch area
        # open for the jeweled pectoral instead of wrapping a shawl over it.
        return
    # Folds of cloth gathering around the clasp.
    for s in (-1, 1):
        if idx in (2, 5, 10, 13):
            fur(s)
        else:
            shawl(s, brocade, brooch, fold)
    if idx not in (2, 5, 10, 13):
        if idx in (4, 12, 14):
            # A pierced leather strap buckles through the gathered cloth.
            cord(WOOD, [(brooch - 22, 194, 81), (brooch + 24, 222, 83)], 6)
            frame = [
                (brooch + u * 0.88 - v * 0.48, 205 + u * 0.48 + v * 0.88, 89)
                for u, v in [(-9, -7), (9, -7), (9, 7), (-9, 7), (-9, -7)]
            ]
            cord(BRASS, frame, 1.52, 6)
            cord(BRASS, [(brooch - 7, 201, 89), (brooch + 11, 211, 91)], 1, 6)
        elif idx != 18 and not (fitting and fitting.id in (41, 46, 47, 57)):
            clasp(brooch, 204, 82)
    if idx in (2, 5, 10):
        for s in (-1, 1):
            pelt_pin(s, brocade)


def mantle_clasp(fold):
    """Make each house's rear clasp follow the moving mantle and its folds."""
    rugged = idx in (2, 4, 5, 12, 13)
    red = idx in (0, 8, 10, 14, 17)
    metal = IRON if idx in (2, 5, 7, 13, 14) else BRASS if rugged else GOLD
    stone = (
        "Ruby"
        if red
        else (
            "Aqua"
            if idx == 6
            else "Jade" if idx == 18 else "Onyx" if rugged or idx == 7 else "Ivory"
        )
    )
    width = 0.76 if rugged else 0.68
    drop = {2: 0.17, 3: 0.22, 5: 0.16, 6: 0.16, 11: 0.23, 12: 0.12, 14: 0.09}.get(
        idx, 0.135
    )
    for k in range(1 if rugged else 2):
        pts = []
        for i in range(73):
            u = i / 36 - 1
            x, y, z = fold(u * width, 0.027 + (drop - 0.043 * k) * (1 - u * u))[:3]
            pts.append((x, y, z - 3))
            if i % 6 == 0:
                orb(metal, x, y, z - 4, 2.52, 3.54, 2.08, n=6)
        cord(WOOD if rugged else metal, pts, 2.54 if rugged else 1.57, 6)
    x, y, z = fold(0, 0.027 + drop)[:3]
    for layer, (r, m) in enumerate([(14, metal), (11, "Onyx"), (8, metal), (6, stone)]):
        orb(m, x, y, z - 4 - 2 * layer, r, 1.17 * r, 3.77, n=10)
    if not rugged:
        for i in range(8):
            a = tau * i / 8
            radius = 26 if i == 0 else 21 if i % 2 == 0 else 16
            cord(
                metal,
                [
                    (x + 11 * sin(a), y + 11 * cos(a), z - 6),
                    (x + radius * sin(a), y + radius * cos(a), z - 5),
                ],
                [2.4, 0.15],
            )
    if idx in (3, 6, 7, 11, 17, 18):
        for side in (-1, 1):
            for j in range(9):
                t = 0.43 + 0.045 * j
                for flip in [-1, 1]:
                    guide = []
                    for k in range(8):
                        u = k / 7
                        pos = fold(
                            side * (0.76 - 0.12 * u + flip * 0.023 * sin(pi * u)),
                            t + 0.032 * u,
                        )
                        guide.append((*pos[:2], pos[2] - 2.31))
                    cord(
                        metal,
                        guide,
                        [0.38 + 1.12 * sin(pi * k / 7) for k in range(8)],
                        4,
                    )


def pelt_pin(s, brocade):
    # Gather a strip of the mantle from beneath the rolled pelt.
    # Gareth fastens the blue silk across the chest below the wolf.
    anchor = 39 if idx == 2 else s * (48 if idx == 5 else 43)
    y0 = 204 if idx == 2 else 201
    rows = []
    for i in range(31):
        t = i / 30
        row = []
        for j in range(29):
            v = j / 28
            crease = sin(v * 18 + t * 1.3) + 0.4 * sin(v * 37 - 4 * t)
            if idx == 2:
                x = mix(anchor, s * (99 + 23 * v), t)
                y = (
                    y0
                    + t * (-22 + 86 * v)
                    + sin(t * pi) * (17 if s < 0 else -5)
                    + 5 * v
                )
                z = 90 + 5 * crease * sin(pi * t) - 29 * t**4
                if s < 0:
                    z -= 9 * sin(min(1, t * 1.65) * pi / 2) ** 2
            else:
                x = mix(anchor, s * (49 + 66 * v + 5 * crease), t)
                y = y0 + t * (147 - 63 * v) + 8 * (v - 0.5)
                z = 80 + 6 * crease * sin(pi * t) - (25 + 32 * v) * t**2
            row.append((x, y, z, 1774 * (0.22 + 0.16 * t), 887 * (0.265 + 0.12 * v)))
        rows.append(row)
    surface(rows[::s], brocade)
    for k in (0, 2):
        cord(BRASS if idx == 5 else trim, [row[k][:3] for row in rows], 0.74, 5)
    if idx == 2 and s < 0:
        return
    # Inlaid interlaced wire and raised beads on an oxidized disc.
    x, y, z = anchor, y0, 92 if idx == 2 else 86
    metal = {2: IRON, 5: BRASS, 10: GOLD}[idx]
    radius = 13 if idx == 2 else 16
    # Fold the top edge of the cloth over the backing of the pin.
    # Return it to the pauldron so even a side view shows no gap.
    roll = []
    for i in range(10):
        f = i / 9
        row = []
        for j in range(21):
            t = j / 20
            offset = (t - 0.5) * (23 + 22 * f)
            row.append(
                (
                    x + offset + 18 * s * f,
                    y + 5 - 13 * sin(pi * f) - 28 * f,
                    z - 6 - 47 * f**1.55 + 4 * sin(16 * t) * f - 18 * (t - 0.5) ** 2,
                    1774 * (0.23 + 0.15 * t),
                    887 * (0.31 + 0.12 * f),
                )
            )
        roll.append(row)
    surface(roll, brocade)
    orb(brocade, x, y, z - 8, 14, 15, 7, (542, 325, 87, 18), n=18)
    orb(metal, x, y, z, radius, radius, 5.1, n=24)
    orb(DARK, x, y, z + 1, radius * 0.92, radius * 0.92, 4.7, n=24)

    def p(a, r, h):
        return x + r * radius * sin(a), y + r * radius * cos(a), z + h

    for t in (0, pi):
        cord(
            metal,
            [
                p(a, 0.64 + 0.20 * sin(t + 6 * a), 6.1 + 0.56 * cos(t + 6 * a))
                for a in (i * tau / 96 for i in range(97))
            ],
            0.82,
            5,
        )
    cord(metal, [p(i * tau / 48, 0.95, 3.8) for i in range(49)], 0.67, 5)
    for i in range(12):
        orb(metal, *p(tau * i / 12 + pi / 12, 0.65, 5.7), 1, 1, 1, n=6)
    if idx == 10:
        jewel(x, y, z + 6, 8.4, "Ruby")
    else:
        orb(metal, x, y, z + 5, 3.4, 3.4, 2.4, n=12)


def clasp(x, y, z):
    if idx == 11:
        orb(BRASS, x, y, z, 17, 17, 6, n=28)
        orb("Ivory", x, y, z + 1, 15, 15, 5, n=28)
        star(x, y, z + 8, 15)
        return
    # A chased rosette around a cabochon, set proud of the fabric.
    orb(trim, x, y, z, 17, 17, 6, n=32)
    orb("Onyx", x, y, z + 1, 14.4, 14.4, 6, n=32)
    leaves = 6 if idx in (1, 9) else 12 if idx in CLERICS else 8
    for j in range(leaves):
        a = tau * j / leaves

        def spoke(r, d):
            return x + r * sin(a), y + r * cos(a), z + d

        cord(trim, [spoke(4, 7), spoke(10, 8), spoke(14, 6)], [0.6, 2.38, 0.22], 6)
        orb(GOLD, *spoke(15.1, 4.1), 1.25, 1.25, 1.25, n=7)
    jewel(
        x,
        y,
        z + 5,
        7.8,
        "Aqua" if idx in (1, 6) else "Ruby" if idx in (0, 8, 9, 17) else "Ivory",
    )


def pinned_mantle(s, brocade, back):
    # Gather the cloak into a pair of pins either side of Flamus's
    # breastplate, or one emerald on Malrec. Pass the silk over the
    # inner shoulder flange and behind the joint's spiked outer edge.
    archer = idx == 17
    anchor = 46 if archer else 4

    def point(u, v):
        b = back(s * (0.39 + 0.58 * v), 0.012 + 0.182 * v)
        fan = sin(pi * u) ** 0.56
        fold = fan * (5 * sin(18 * v + 4 * u) + 2.4 * sin(29 * v - 5 * u))
        profile = [
            (anchor + 3 * v, 197 + 13 * v, 76 + 2 * v),
            (43 + 36 * v, 174 + 61 * v, 52 + 28 * v),
            (50 + 54 * v, 164 + 76 * v, 26 + 55 * v),
            (54 + 73 * v, 161 + 63 * v, 2 + 61 * v),
            (56 + 75 * v, 164 + 56 * v, -19 + 29 * v),
            (56 + 69 * v, 175 + 78 * v, -41 - 22 * v),
            (abs(b[0]), b[1], b[2]),
        ]
        # Catmull-Rom interpolation through the measured contact points.
        i = min(5, int(6 * u))
        t = 6 * u - i
        a, p, q, d = [
            Vector(profile[k]) for k in (max(0, i - 1), i, i + 1, min(6, i + 2))
        ]
        x, y, z = p + 0.5 * t * (
            q - a + t * (2 * a - 5 * p + 4 * q - d + t * (3 * (p - q) + d - a))
        )
        x += fold * v
        y -= fold * (1 - v)
        z += 1.42 * fold * cos(pi * u)
        return (s * x, y, z, 1774 * (0.21 + 0.56 * u), 887 * (0.72 + 0.28 * v))

    rows = [[point(i / 60, j / 36) for i in range(61)] for j in range(37)]
    surface(rows[::s], brocade)
    for v in (0.01, 0.94, 1):
        cord(
            trim, [point(i / 60, v)[:3] for i in range(61)], 1.1 if v == 1 else 0.62, 6
        )
    # Return the cut edge into the shoulder and collar lining.
    for j in (0, 36):
        hem = rows[j]
        under = [
            (
                (s * 30, 194, z * 0.46, tx, ty - 20)
                if j == 0
                else (0.92 * x, y + 8, z * 0.68, tx, ty - 8)
            )
            for x, y, z, tx, ty in hem
        ]
        surface([hem, under], brocade)


def shawl(s, brocade, anchor, back):
    # A bias-cut panel passes over the shoulder and rolls back into the
    # cloak. The lower edge follows a longer arc, giving it a natural sag.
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
        11: 146,
        12: 92,
        14: 114,
        17: 104,
        18: 122,
    }.get(idx, 98)
    fall = reach if long else reach * 0.55
    if idx == 6 and not long:
        fall = 133

    def point(u, v):
        # Run from the brooch to the near lip, roll over the shoulder and
        # gather into the back. The lower edge spans a wider, deeper curve.
        twist = sin(14 * v + 3 * u) + 0.23 * sin(25 * v - 2 * u)
        raised = idx == 14
        if raised:
            # The spiked shoulder guards pin the cloak to the chest.
            x = mix(anchor, s * (width + 6), u)
            y = mix(200, 190, u) + (12 + 0.21 * fall * u**2) * v - 7 * sin(pi * u)
            # Seat each end inside its pauldron. The lower hem rests
            # farther forward so the copper rim does not cut through it.
            z = mix(75, 43 + 17 * v, u**6) + 3.1 * twist + 6 * sin(pi * u)
            x -= s * 6 * u**5
            y += u**3 * 3 * sin(pi * v)
        else:
            broad = idx in (0, 7, 8, 11)
            extent = 52 if dawn_fit() else 70 if broad else 61 if slender else 66
            depth = 67 if not slender else 58
            # At the neckline the inner hem follows the slope of the
            # pauldrons. Lower folds spread outside the flared rims.
            arc = min(1, v * 3.1)
            arc = 1 - (1 - arc) ** 3
            sep = 0.48 + 0.52 * arc
            high = 168 if long else 171
            if dawn_fit():
                high = 183 if long else 186
            if u <= 0.52:
                t = u / 0.52
                x = mix(anchor, s * (width + 6), t)
                y = (
                    mix(200, high, t**1.65)
                    + v * (12 + 0.67 * fall * t * t)
                    + 4 * sin(t * pi)
                )
                z = mix(75, depth * sep, t**4) + twist * (3 + 3 * t) + 6 * sin(pi * t)
                if idx == 1:
                    z -= 15 * exp(-(((x + 44) / 26) ** 2))
            else:
                t = (u - 0.52) / 0.48
                phi = t * pi
                lift = sin(phi)
                x = s * (width + 6 + ((extent + 7 * v) * sep + 3 * twist) * lift)
                y = high + v * (12 + 0.67 * fall) + lift * (9 + v * 0.26 * fall)
                z = (depth * sep + 6 * twist) * cos(phi)
                if t > 0.71:
                    wrap = (t - 0.71) / 0.29
                    q = wrap * wrap * (3 - 2 * wrap)
                    bx, by, bz, *_ = back(s * (0.78 + 0.16 * v), v * (12 + fall) / 565)
                    x = mix(x, bx, q)
                    y = mix(y, by, q)
                    z = mix(z, bz, q)
            if idx in (0, 4, 7, 11, 12):
                # Lay the upper fold on the shoulder instead of running
                # straight across the highest point of the armor.
                gather = min(1, u / 0.47) * min(1, (1 - u) / 0.19)
                y -= (9 + 3.8 * sin(21 * v + u * 9)) * gather * (1 - v) ** 2
                if u > 0.52:
                    # Keep the cloth outside the last two lame rims on
                    # the turn into the back panel.
                    bulge = sin(phi) * (1 - (q if t > 0.71 else 0))
                    x += (4 if dawn_fit() else 11) * s * bulge
                    z += (12 * cos(phi) - 10) * bulge
                z += 5 * gather * sin(v * 24 + 6 * u)
            if idx in (6, 12):
                y += 5 * sin(pi * u)
        tx = 1774 * (0.12 + 0.76 * u)
        ty = 887 * (0.71 + 0.29 * v)
        if idx == 1 and not fitting:
            tx = 1774 * (0.025 + 0.28 * u)
            ty = 887 * (0.22 + 0.34 * v)
        return x, y, z, tx, ty

    rows = [[point(j / 56, i / 22) for j in range(57)] for i in range(23)]
    surface(rows[::s], brocade)
    if idx == 14:
        # Fold the upper edge back against the flared neck plate,
        # covering the exposed space between mantle and breastplate.
        lining = []
        for i in range(13):
            q = i / 12
            row = []
            for j, (x, y, z, tx, ty) in enumerate(rows[0]):
                u = j / 56
                under = 0.68 + 0.32 * abs(sin(pi * u))
                row.append(
                    (
                        mix(x, x * 0.88, q),
                        mix(y, 198 + 6 * u, q)
                        - (13 * under + 3 * sin(7 * u)) * sin(pi * q),
                        mix(z, 19, q),
                        tx,
                        ty - 95 * q,
                    )
                )
            lining.append(row)
        surface(lining[::-s], brocade)
        # Roll the cut end away from the viewer and pin it with a stud.
        end = []
        for row in rows:
            x, y, z, tx, ty = row[-1]
            end.append(
                [
                    (x, y, z, tx, ty),
                    (x + s * 3, y + 1, z - 6, tx + 7, ty),
                    (x + s * 4, y + 2, 0, tx + 13, ty),
                ]
            )
        surface(end[::s], brocade)
        x, y, z, *_ = point(0.93, 0.54)
        orb(trim, x, y, z + 1, 3.8, 3.8, 3.5, n=10)
        orb("Onyx", x, y, z + 3.1, 2.1, 2.1, 2.6, n=8)
    else:
        # Close the roll over the shoulder, tapering into the lining at
        # the neck. Use the same border vertices as the outer panel.
        yoke = []
        for i in range(13):
            q = i / 12
            row = []
            for j in range(57):
                x, y, z, tx, ty = rows[0][j]
                start = (4 if idx in (0, 4, 7, 11, 12) else 16) if long else 0
                f = q * min(1, max(0, (j - start) / 6))
                row.append(
                    (
                        mix(x, s * 36, f),
                        mix(y, 175, f) - sin(pi * f) * (8 + 3 * sin(0.5 * j)),
                        mix(z, -3, f),
                        tx,
                        ty - 53 * f,
                    )
                )
            yoke.append(row)
        surface(yoke[::-s], brocade)
    for v in (0.04, 0.94, 0.995):
        edge = [point(j / 56, v)[:3] for j in range(57)]
        if idx in (4, 12):
            cord(WOOD, edge, 1.6, 6)
        else:
            cord(trim, edge, 1.3 if v > 0.95 else 0.65, 5)
    if long and idx in (1, 3, 9, 11):
        for j in range(15):
            u = 0.033 + 0.039 * j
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
        y = 186 + 25 * sin(a) ** 3 - 27 * sin(pi * t) + 77 * t**2
        # The undercoat rolls inward over the top plate.
        y -= 20 * sin(a) ** 2 * (1 - t * t)
        x -= s * 37 * sin(a) ** 2 * (1 - t) ** 3
        y += 3 * sin(16 * a + 2 * t) + 5 * sin(7 * a - 4 * t)
        x += s * 4 * sin(11 * a + t)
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
    backing = fitting.wolf_hide if fitting and fitting.id == 44 else WEAVE
    surface(rows[::s], backing)
    # Return the cut edge under the roll so it reads as a backed hide.
    for edge in (rows[0], rows[-1]):
        inner = [(x * 0.78, y + 18, z * 0.59, tx, ty) for x, y, z, tx, ty in edge]
        surface([edge, inner], backing)
    # Grow a staggered coat over the entire roll. Spacing follows the
    # increasing distance between the surface rows below the shoulder.
    fiber = Random(197 * idx + 18 * s)
    for j in range(16):
        for i in range(44):
            a = pi * (i + fiber.uniform(0.1, 0.84) + 0.38 * (j % 2)) / 44
            t = ((j + fiber.uniform(0.1, 0.96)) / 16) ** 0.72
            base = Vector(p(a, t))
            # The comb changes from horizontal on the crest to vertical
            # at the hem. Avoid kinks from the fine wrinkles below the fur.
            out = Vector((s * (0.44 + sin(a)), -1.7 * max(0, 0.64 - t), cos(a)))
            out.normalize()
            down = Vector(
                (s * (18 + 11 * sin(a)) * (1.15 - t), -13 + 65 * t, cos(a) * 12)
            )
            down.normalize()
            across = Vector((s * cos(a), 0, -sin(a)))
            length = fiber.uniform(18, 33) if idx != 10 else fiber.uniform(15, 26)
            rise = fiber.uniform(4.5, 10)
            shift = fiber.uniform(-8, 8) + 4 * sin(17 * a + 3 * t)
            guide = []
            for k in range(5):
                f = k / 4
                guide.append(
                    base
                    + out * (1 + rise * sin(1.95 * f))
                    + down * (length * f)
                    + across * (shift * f + 1.94 * sin(pi * f + i) * f)
                    + Vector((0, 5 * f * f, 0))
                )
            r = fiber.uniform(3.0, 4.75)
            groom(
                pelt,
                guide,
                [0.88 * r, r, 0.92 * r, 0.73 * r, 0.32 * r],
                4 if j % 3 else 6,
            )
            if (i + j) % 2 == 0:
                loose = [
                    pt + out * 2.7 + across * (3 * sin(k * 0.95 + i))
                    for k, pt in enumerate(guide)
                ]
                loose[-1] += down * fiber.uniform(2, 8)
                groom(pelt, loose, [0.69, 1.42, 1.05, 0.48, 0.06], 4)
    # Curl wisps over the inner seam where the cape meets the pelt.
    for i in range(96):
        a = pi * (i + fiber.random()) / 96
        base = Vector(p(a, 0))
        forward = Vector((s * sin(a), 0, cos(a)))
        lift = fiber.uniform(11, 19)
        guide = [
            base - forward * 7 + Vector((0, 5, 0)),
            base - forward * 6 + Vector((0, -lift * 0.49, 0)),
            base + Vector((0, -lift, 0)),
            base + forward * 11 + Vector((s * 5, -lift * 0.93, 0)),
            base + forward * 23 + Vector((s * 9, -lift * 0.56, 0)),
        ]
        groom(pelt, guide, [2.8, 5.3, 4.7, 3.8, 0.45], 4)
    # A softer guard coat extends just beyond the coarse underfur.
    # Rotate direction gradually over the shoulder, breaking up the
    # flat ledge of aligned tips at the base of the neck.
    guard = Random(idx * 633 + s)
    for i in range(148):
        a = guard.uniform(0, pi)
        t = guard.uniform(0, 0.36)
        base = Vector(p(a, t))
        sweep = Vector((s * (0.62 + sin(a)), 0, cos(a))).normalized()
        cross = Vector((s * cos(a), 0, -sin(a)))
        shift = guard.uniform(-10, 10)
        rise = guard.uniform(11, 28) * (1 - t)
        reach = guard.uniform(12, 37)
        phase = guard.uniform(0, tau)
        for j in range(2):
            guide = []
            for k in range(7):
                f = k / 6
                lift = rise * sin(2.42 * f) - f**2 * (10 + 25 * t)
                guide.append(
                    base
                    + sweep * (reach * f - 4 + j * 2)
                    + cross * (shift * f + 1.6 * sin(f * 6 + phase + j))
                    + Vector((0, -lift - j * 2, 0))
                )
            r = guard.uniform(0.52, 1.67)
            groom(
                pelt, guide, [r * k for k in (0.25, 0.88, 1, 0.82, 0.53, 0.26, 0.03)], 4
            )
    for i in range(124):
        a = rng.uniform(0, pi)
        t = rng.uniform(0.08, 0.98)
        x, y, z = p(a, t)
        length = rng.uniform(11, 33)
        dx = s * (16 + 7 * sin(a))
        dz = cos(a) * 15
        h = length * (t - 0.21) * 1.61
        for k in range(3):
            q = fiber.uniform(-4, 4)
            bend = fiber.uniform(-6, 6)
            tip = fiber.uniform(0.7, 1.23)
            guide = [
                (x + q, y + bend, z + q),
                (x + 0.43 * dx + q, y + 0.21 * h - 5 + bend, z + dz * 0.46 + q),
                (x + 0.84 * dx + q, y + 0.7 * h - 4 + bend, z + dz * 0.84 + q),
                (x + dx * tip + bend, y + h * tip + bend, z + dz * tip + q),
            ]
            groom(pelt, guide, [1.32, 1.41, 0.63, 0.04], 4)
    if idx == 13 and s < 0:
        # Weathered bone token lashed to the raider's pelt.
        bone = (402, 1162, 8, 7)
        cord(
            WOOD,
            [(-74, 195, 66), (-86, 213, 94), (-98, 231, 96), (-111, 246, 82)],
            3.3,
            7,
        )
        loft(
            WEAVE,
            [
                (202, 1, 1, -89, 94),
                (208, 16, 13, -90, 95),
                (219, 20, 20, -90, 98),
                (233, 19, 17, -88, 99),
                (247, 11, 11, -84, 105),
                (264, 7, 6, -82, 111),
                (272, 1, 2, -81, 112),
            ],
            bone,
            22,
        )
        for side in (-1, 1):
            x = -89 + side * 11
            orb(DARK, x, 230, 112, 7, 9, 5, n=12)
            cord(
                WEAVE,
                [
                    (x + 8 * side, 228, 108),
                    (x + side * 4, 220, 114),
                    (x - 4 * side, 222, 117),
                    (x - 8 * side, 233, 118),
                ],
                [1.5, 3.8, 2.1, 1],
                7,
                bone,
            )
            cord(
                WEAVE,
                [(x + 6 * side, 229, 109), (x + side * 6, 239, 111), (x + 4, 244, 115)],
                [1.3, 2.4, 1.8],
                7,
                bone,
            )
            cord(
                DARK,
                [(-83 + side * 3, 249, 116), (-81 + side * 2, 264, 117)],
                [1.8, 0.4],
                6,
            )
            cord(
                WEAVE,
                [(x + 3, 243, 109), (x + 4, 255, 114), (x + 4, 269, 116)],
                [3.3, 2.1, 0.2],
                7,
                bone,
            )
        linked_edge([(-66, 230, 94), (-57, 241, 93), (-39, 245, 88)], 5.4, 4)
    if idx == 2 and s < 0:
        wolf_pelt(pelt)


def wolf_pelt(pelt):
    # The pelt hangs from Gareth's right shoulder, turned in toward
    # the clasp. Elliptical sections narrow along the nasal bridge.
    guides = [
        (150, 1, 2, -69, 50),
        (156, 18, 19, -68, 58),
        (168, 30, 26, -67, 66),
        (185, 32, 28, -65, 73),
        (197, 28, 25, -63, 78),
        (207, 21, 21, -60, 83),
        (217, 15, 16, -56, 90),
        (227, 12, 11, -52, 99),
        (232, 8, 7, -51, 103),
        (234, 1, 1, -51, 103),
    ]
    rows = []
    for i in range(45):
        t = i / 44
        y = 150 + 84 * t
        w, d, x, z = blend_rows(guides, y)
        row = []
        for k in range(33):
            a = tau * k / 32
            # The core is opaque hide. Project the grey muzzle from
            # the portrait, leaving the cutout material to the tufts.
            tx = 709 + 0.94 * w * sin(a) + 0.51 * (y - 194)
            ty = max(211, 252 + (y - 194) * 1.12 - 4 * cos(a))
            row.append((x + w * sin(a), y, z + d * cos(a), tx, ty))
        rows.append(row)
    # Gareth samples his Company painting. Ghor's pelt needs its own
    # opaque backing under the cutout tufts on the realm rig.
    hide = fitting.wolf_hide if fitting and fitting.id == 44 else WEAVE
    surface(rows, hide)
    rng = Random(71230)

    def tuft(points, size):
        groom(pelt, points, [0.58 * size, size, 0.57 * size, 0.03], 4)

    for s in (-1, 1):
        # Cupped triangular ear, dark inner surface, pale rim.
        x = -69 + s * 17
        path = [
            (x, 177, 71),
            (x + s * 3, 158, 76),
            (x + s * 5, 150, 73),
            (x + s * 7, 143, 68),
        ]
        cord(hide, path, [12, 11, 7, 0.23], 9, (690, 213, 22, 22))
        cord(DARK, [(u, v, w + 5) for u, v, w in path], [6, 7, 4, 0.04], 7)
        for k in (-1, 1):
            tuft(
                [(u + k * r, v, w + r) for (u, v, w), r in zip(path, [8, 8, 5, 0.1])],
                3.7,
            )
        # Recessed eyes under a sloping brow ridge.
        x = -63 + s * 14
        orb(DARK, x, 194, 101, 5.5, 3.5, 3, n=12)
        orb(BRASS, x, 194, 103.4, 2.35, 1.96, 1.1, n=9)
        orb(DARK, x, 194, 104.1, 1.36, 1.64, 0.68, n=9)
        orb("Ivory", x - 0.64, 193.5, 104.6, 0.53, 0.53, 0.43, n=7)
        for j in range(16):
            drift = rng.uniform(-2.2, 2.2)
            tuft(
                [
                    (x - s * 12, 181 + drift, 95),
                    (x - s * 6, 190 + drift, 104),
                    (x + s * 3, 189 + drift, 104),
                    (x + s * 14, 183 + drift, 90),
                ],
                rng.uniform(1, 2.85),
            )
        for j in range(116):
            a = rng.uniform(0.7, 1.93)
            y = rng.uniform(154, 205)
            w, d, cx, cz = blend_rows(guides, y)
            base = Vector((cx + s * w * sin(a), y, cz + d * cos(a)))
            length = rng.uniform(13, 29)
            out = Vector((s * sin(a), 0, cos(a)))
            tuft(
                [
                    base - 2 * out,
                    base + 6 * out + Vector((0, 5, 0)),
                    base + 9 * out + Vector((2, length * 0.68, 0)),
                    base + 6 * out + Vector((rng.uniform(-1, 7), length, 3)),
                ],
                rng.uniform(1.3, 3.7),
            )
    for j in range(116):
        u = rng.uniform(-1, 1)
        y = rng.uniform(154, 178) if abs(u) > 0.26 else rng.uniform(155, 205)
        w, d, cx, cz = blend_rows(guides, y)
        x = cx + w * sin(u * 0.77)
        z = cz + d * cos(u * 0.77)
        tuft(
            [
                (x, y, z - 4),
                (x, y + 6, z + 5),
                (x + 1, y + 12, z + 8),
                (x + 3 + u * 5, y + rng.uniform(15, 21), z + 8),
            ],
            rng.uniform(0.7, 2.4),
        )
    for j in range(100):
        a = rng.uniform(-1.25, 1.25)
        y = rng.uniform(198, 218)
        w, d, cx, cz = blend_rows(guides, y)
        x = cx + w * sin(a)
        z = cz + d * cos(a)
        tuft(
            [
                (x, y, z - 1),
                (x + 1, y + 4, z + 2),
                (x + 2, y + 7, z + 3),
                (x + 3 + rng.uniform(-1, 1), y + 11, z + 3),
            ],
            rng.uniform(0.54, 1.45),
        )
    orb(DARK, -51, 230, 110, 9, 5.6, 5, n=14)
    for s in (-1, 1):
        orb("Onyx", -51 + s * 4.5, 229, 114, 2.1, 1.3, 0.9, n=8)


def dawn_sash():
    # The second belt slopes from her right hip, below the star clasp.
    def strap(t, v):
        a = -1.65 + 3.3 * t
        return (84 * sin(a), 351 + 64 * t + 16 * t * t + v * 8, 81 * cos(a) + 6)

    rows = [[strap(i / 48, v) for i in range(49)] for v in (-1, 0, 1)]
    surface(rows, WOOD)
    for row in (rows[0], rows[-1]):
        cord(BRASS, row, 1.5)
    for i in range(7, 44, 3):
        orb(GOLD, *rows[1][i], 1.9, 1.9, 1.9, n=7)
    x, y, z = strap(0.39, 0)
    orb(BRASS, x, y, z, 16, 16, 6, n=18)
    orb(GOLD, x, y, z + 3, 13, 13, 5, n=18)
    star(x, y, z + 9, 11)


def dawn_skirts():
    # Open, trailing side panels begin below the belt. The long back
    # edge follows the cloak and the split front clears the greaves.
    for sign in (-1, 1):
        folds = []
        for k in range(39):
            t = k / 38
            row = []
            for j in range(37):
                u = j / 36
                a = 0.34 + u * 2.15 + 0.19 * t
                r = (
                    1
                    + (0.046 + 0.067 * t) * sin(21 * u + 2 * t)
                    + 0.029 * cos(44 * u - 4 * t)
                )
                r = 1 + (r - 1) * min(1, 10 * t)
                radius = (51 + 66 * sin(min(t * 2, 1) * pi / 2) + 36 * t**2) * r
                y = 357 + t * (307 + 119 * u + 16 * sin(19 * u + 2 * sign) + 16 * t)
                z = (53 + 24 * sin(t * pi) + 28 * t + 10 * min(1, 9 * t)) * cos(
                    a
                ) * r - 19 * t
                row.append(
                    (
                        sign * radius * sin(a),
                        y,
                        z,
                        1774 * (0.01 + 0.19 * u),
                        887 * (0.16 + 0.832 * t),
                    )
                )
            folds.append(row)
        surface(folds[::sign], "Brocade" + title)
        for j in (0, 2):
            cord(GOLD, [row[j][:3] for row in folds], 1 if j == 0 else 0.63, 5)
        cord(BRASS, [p[:3] for p in folds[-1]], 1.35, 6)


def tabard():
    global part
    part = "Hips"
    _, _, _, _, x, y, w, h = drapery[idx]
    span = [
        50,
        47,
        63,
        59,
        61,
        72,
        52,
        61,
        40,
        54,
        67,
        61,
        66,
        56,
        52,
        61,
        None,
        46,
        74,
    ][idx]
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
        None,
        644,
        755,
    ][idx]

    if idx == 11:
        dawn_skirts()
        dawn_sash()
    if idx == 18:
        loft(
            CLOTH,
            [
                (358, 79, 57, 0, 0),
                (468, 102, 70, 0, 0),
                (641, 119, 81, 0, 1),
                (785, 153, 95, 0, 2),
            ],
            (952, 804, 146, 309),
            56,
            0.065,
            11,
        )
        ring(GOLD, 0, 782, 3, 155, 97, 1.9)

    def pleat(u, t):
        tip = abs(u) * (-28 if idx in (1, 5, 6, 9, 11) else 7)
        if idx == 4 or 12 <= idx <= 15:
            tip += (
                sin(u * 11 + idx) * 6 - 20 * max(0, sin(11 * u + 1.6 * sin(8 * u))) ** 8
            )
        return (
            u * span * (0.68 + 0.38 * t),
            366 + t * (end - 366 + tip),
            65
            - (11 * max(0, 1 - 18 * t) if idx == 11 else 0)
            + (49 if idx == 18 else 23) * t
            - 12 * u * u
            + (4 + 5 * t) * cos(10 * u + 1.6 * t + 0.6 * sin(5 * u))
            + 2 * sin(23 * u + t),
            x + w * u,
            y + h * (2 * t - 1),
        )

    # Gareth's axe crosses the painted skirt. Continue the blue woven
    # cloth onto the front panel instead of printing a second weapon on it.
    if idx == 2 and not fitting:
        x, y, w, h = 887, 523, 346, 327
    skirt = "Brocade" + title if idx == 2 and not fitting else CLOTH
    surface([[pleat(i / 16 - 1, j / 16) for i in range(33)] for j in range(17)], skirt)
    if idx != 4:
        for u in (-1, -0.91, 0.91, 1):
            cord(trim, [pleat(u, j / 16)[:3] for j in range(17)], 1, 4)
        cord(trim, [pleat(i / 16 - 1, 0.99)[:3] for i in range(33)], 1.5)
    loft(
        skirt,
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
    ax, ay, *_ = armor[idx]
    k = width * 0.49
    q = width * 0.8
    size = 0.81 if dawn_fit() else 0.89 if slender else 1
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
    if idx not in (4, 11):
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
                harness,
                [
                    (538 + j * 38, 28, 21, px, 29),
                    (564 + j * 38, 41 * size, 36, px, 29),
                    (593 + j * 38, 34 * size, 33, px, 29),
                    (613 + j * 38, 30 * size, 22, px, 29),
                ],
                (887, 443, 886, 442),
                16,
                0.018,
                14,
            )
            ring(trim, px, 613 + j * 38, 29, 30 * size, 22, 1.55, 14)
    loft(
        harness,
        [
            (599, 30 * size, 36, px, 9),
            (646, 38 * size, 44, mix(px, ankle, 0.25), 0),
            (683, 35 * size, 40, mix(px, ankle, 0.48), -4),
            (759, 24 * size, 27, ankle, -5),
            (798, 29 * size, 30, ankle, 0),
        ],
        (887, 443, 886, 442),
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
    if idx in (1, 4, 12, 13):
        # A continuous bent leather vamp with a toe seam and two straps.
        loft(
            harness,
            [
                (758, 25, 27, ankle, -5),
                (778, 29, 39, ankle + 3 * s, 5),
                (795, 32, 55, ankle + s * 6, 20),
                (809, 34, 68, ankle + 9 * s, 26),
                (824, 35, 69, ankle + 9 * s, 26),
                (829, 33, 66, ankle + 9 * s, 26),
            ],
            (887, 443, 884, 442),
            32,
            0.018,
        )
        for j in range(2):
            h = 777 + 12 * j
            ring(WOOD, ankle + s * 4, h, 6 + j * 11, 30 + 2 * j, 42 + 11 * j, 3.4, 6)
            orb(BRASS, ankle + s * 32, h, 17 + 12 * j, 3, 4, 4, n=8)
        return
    for i in range(4):
        x = ankle + s * i * 5
        h = 768 + 12 * i
        z = 4 + i * 21
        loft(
            harness,
            [
                (h, 21, 20, x, z),
                (h + 12, 29, 32, x, z),
                (824, 33, 37, x, z),
                (830, 31, 35, x, z),
            ],
            (887, 500, 630, 360),
            16,
        )
        ring(trim, x, h + 11, z, 29, 32, 1.3)


def shoulder_plate(p, h, r):
    # Continuous UVs across the outer face. The narrow seam faces the body.
    rows = []
    for y, width, depth in [
        (-7, 0, 0),
        (-6, 9, 12),
        (0, 0.48 * r, 0.59 * r),
        (8, 0.7 * r, 0.81 * r),
        (18, 0.87 * r, 0.96 * r),
        (29, 0.95 * r, 1.04 * r),
        (43, r, 1.08 * r),
        (49, r + 1, 1.09 * r),
        (53, r + 2, 1.11 * r),
    ]:
        row = []
        for i in range(49):
            a = tau * (i / 48 - 0.5)
            f = 1 + 0.016 * cos(8 * a) * min(1, (y + 6) / 25)
            row.append(
                (
                    p + width * sin(a) * f,
                    h + y + 6 * max(0, cos(a)) ** 5 * min(1, (y + 7) / 36),
                    depth * cos(a) * f,
                    1774 * 2 * i / 48,
                    887 * (y + 7) / 60,
                )
            )
        rows.append(row)
    surface(rows, pauldron)
    if idx == 8 and h == 172 and not fitting:
        # The silver griffin is chased into the curved cap. Use the same
        # ring sections as the shell so the feather tips stay on the dome.
        def crest(u, v):
            angle = u * 0.021
            y = max(2, min(51, v))
            k = next(k for k in range(3, 9) if rows[k][0][1] >= h + y)
            lo, hi = rows[k - 1][0], rows[k][0]
            rad = mix(-lo[2], -hi[2], (h + y - lo[1]) / (hi[1] - lo[1])) + 1.55
            return (
                p + 0.916 * rad * sin(angle),
                h + y + 6 * max(0, cos(angle)) ** 5 * min(1, (y + 7) / 36),
                rad * cos(angle),
            )

        for sign in (-1, 1):
            for i in range(6):
                a = 17 + 4 * i
                cord(
                    IRON,
                    [
                        crest(sign * x, y)
                        for x, y in [
                            (2, 25 + i),
                            (9, 20 + i * 2.7),
                            (a - 5, 10 + i * 3.4),
                            (a, 5 + i * 3.6),
                        ]
                    ],
                    [1, 2.4, 1.9, 0.18],
                    5,
                )
            cord(
                IRON,
                [
                    crest(sign * x, y)
                    for x, y in [(0, 29), (6, 34), (12, 34), (13, 42), (18, 43)]
                ],
                [3, 2, 2, 1.3, 0.22],
            )
        cord(
            IRON,
            [
                crest(u, v)
                for u, v in [(0, 35), (0, 26), (-2, 21), (1, 15), (6, 14), (8, 17)]
            ],
            [3, 4, 3.8, 3, 2, 0.4],
            7,
        )
        orb(GOLD, *crest(3, 14), 1.5, 1.5, 1.6, n=7)
    if not fitting and idx not in (2, 5, 10, 12, 13, 14, 15):
        # Raised flutes follow the exact flared cross sections of the lame.
        # Alternate coiled thorns and leaf tips down the outside and rear.
        for i in range(0, 48, 6 if idx in (1, 9, 11, 3, 6) else 8):

            def relief(row, j, raise_by):
                x, y, z = rows[row][j % 48][:3]
                a = tau * (j / 48 - 0.5)
                return (x + raise_by * sin(a), y, z + raise_by * cos(a))

            cord(
                BRASS,
                [relief(k, i, 0.82) for k in range(2, 8)],
                [0.35, 0.68, 0.93, 1.12, 1.18, 0.66],
                5,
            )
            if h == 187 or i % 12 == 0:
                for side in (-1, 1):
                    guide = [
                        relief(k, i + side * j, 1.12)
                        for k, j in [(6, 0), (5, 1), (4, 2), (3, 2), (2, 1)]
                    ]
                    cord(trim, guide, [0.44, 1.14, 1.81, 1.35, 0.19], 5)
            orb(BRASS, *relief(6, i, 1.26), 1.81, 1.76, 1.81, n=6)
        for k, radius in [(7, 0.74), (8, 1.32)]:
            cord(BRASS, [p[:3] for p in rows[k]], radius, 6)
    ring(trim, p, h + 47, 0, r + 1, r * 1.091, 0.75, 6)
    for sign in (-1, 1):
        orb(trim, p + sign * r * 1.02, h + 24, 0, 2.1, 2.25, 2.25, n=7)


def pauldron_spur(origin, offset):
    """Forged socket, stepped ridge and bent tip on a single steel plate."""
    base = Vector(origin)
    axis = Vector(offset)
    forward = axis.normalized()
    u = forward.cross(Vector((0, 0, 1))).normalized()
    v = u.cross(forward).normalized()
    rows = []
    for t, r in [
        (0, 18),
        (0.11, 20),
        (0.16, 20.5),
        (0.18, 16.3),
        (0.32, 12.7),
        (0.64, 6),
        (0.87, 2),
        (1, 0.08),
    ]:
        row = []
        p = base + t * axis + v * 6 * sin(t * pi)
        for i in range(13):
            a = i * tau / 12
            w = r * (1 + 0.135 * cos(4 * a))
            if idx == 15:
                w *= 0.76 + 0.16 * cos(3 * a) + 0.097 * sin(5 * a + 11 * t)
            row.append(
                (*tuple(p + w * (sin(a) * u + cos(a) * v)), 1774 * i / 12, 887 * t)
            )
        rows.append(row)
    surface(rows, steel)
    for j in (1, 3):
        cord("Onyx", [p[:3] for p in rows[j]], 1.54)
    for i in (0, 3, 9):
        cord(IRON, [r[i][:3] for r in rows[3:]], [0.91, 1, 0.62, 0.44, 0.06], 5)
    for i in (1, 5, 9):
        orb("Onyx", *rows[2][i][:3], 2, 2, 2, n=6)


def arm(s, casting_hand=None):
    fx, fy, sx, sy = armor[idx][4:]
    a = s * (width + 6)
    b = s * (width + (25 if dawn_fit() else 38))
    # Pin the grip in the painted rest pose. Elbows bend forward.
    hand = {
        0: (-60, 394, 123),
        5: (-109, 386, 125),
        8: (-73, 395, 118),
        2: (-129, 459, 86),
        7: (-135, 443, 92),
        10: (0, 372, 136),
        13: (-130, 446, 91),
        14: (-89, 390, 125),
        15: (0, 282, 146),
        18: (-145, 333, 121),
    }.get(idx, (a - 15, 473, 48))
    if s > 0:
        hand = (b + 4, 470, 55)
        if idx in CLERICS:
            hand = (139, 334, 99) if dawn_fit() else (156, 329, 116)
        if idx in RANGERS:
            hand = (139, 412, 100) if dawn_fit() else (154, 408, 104)
        if idx in (0, 8, 14):
            hand = (127, 399, 114)
        if idx == 15:
            hand = (0, 335, 146)
        if idx == 10:
            hand = (0, 425, 136)
    if casting_hand:
        hand = (a - 76, 310, 137)
    if s > 0 and fitting and fitting.casting_hand:
        hand = (166 if dawn_fit() else 192, 310, 140)
    joint("Arm" + side, "Spine", (a, 228, 0))
    sleeve = 0.76 if dawn_fit() else 0.86 if slender else 1
    loft(
        harness,
        [
            (206, 31 * sleeve, 39 * sleeve, a, 0),
            (273, 36 * sleeve, 41 * sleeve, a + s * 16, 0),
            (311 if idx == 15 else 344, 28 * sleeve, 30 * sleeve, b, 16),
        ],
        (887, 443, 884, 441),
    )
    if idx == 4:
        # A mail sleeve is visible under the raised edge of the scout's cloak.
        rows = []
        for k in range(21):
            t = (k / 20) ** 2
            row = []
            for j in range(33):
                angle = tau * j / 32
                cap = sqrt(1 - max(0, 1 - t * 4) ** 2)
                radius = (38 + 6 * sin(4 * t)) * cap
                row.append(
                    (
                        a + s * 21 * t + radius * sin(angle),
                        178 + 123 * t + 4 * sin(6 * angle) * t**4,
                        (radius + 6 * cap) * cos(angle) + 4 * t,
                        1774 * j / 32,
                        887 * t,
                    )
                )
            rows.append(row)
        surface(rows, mail_sleeve)
        ring(WOOD, a + s * 20, 296, 4, 36, 41, 2)
    else:
        for j in reversed(range(3)):
            h = 187 + j * 32
            r = (54 - j * 6) * (0.69 if dawn_fit() else 0.79 if slender else 1)
            p = a + j * s * 10
            if idx in (8, 9) and not fitting:
                # The round fluted cap sits higher than the cloak at rest.
                h -= 15 - 5 * j
                r += 6 - 1.5 * j
                p += s * (4 - j)
            shoulder_plate(p, h, r)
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
    if idx in (17, 18):
        for j in range(3):
            p = a + j * s * 10
            h = 193 + 17 * j
            tip = p + s * (43 + 6 * j)
            for d in (-1, 1):
                cord(
                    GOLD,
                    [
                        (p, h, d * 44),
                        (p + 25 * s, h + 5, d * 43),
                        (tip, h - 11, d * 21),
                        (tip + s * 12, h - 21, 0),
                    ],
                    [1.5, 2.1, 1.5, 0.1],
                )
            loft(
                pauldron,
                [
                    (h - 22, 1, 1, tip + s * 12, 0),
                    (h, 28, 30, p + s * 33, 0),
                    (h + 15, 42, 45, p + s * 10, 0),
                ],
                (887, 443, 883, 442),
                16,
            )
    if idx == 14:
        for x, y, z, dx, dy in [
            (0, 201, 14, 9, -78),
            (24, 210, 23, 36, -57),
            (34, 229, 17, 50, -31),
            (28, 202, -14, 34, -66),
        ]:
            pauldron_spur((a + s * x, y, z), (s * dx, dy, 13))
    if idx == 15:
        dread_pauldron(s)
    elbow_y = 304 if idx == 15 else 336

    joint("Elbow" + side, "Arm" + side, (b, elbow_y, 16))
    # Round couter with a flared lip. Fit the vambrace around the forearm
    # axis, keeping the engraved face on the outside as the elbow bends.
    cuff = 0.75 if dawn_fit() else (0.85 if idx in (1, 3, 6, 9) else 1)
    orb(
        harness,
        b,
        elbow_y,
        16,
        34 * cuff,
        37 * cuff,
        35 * cuff,
        (887, 443, 880, 440),
        24,
    )

    def wrist(t):
        return tuple(mix(u, v, t) for u, v in zip((b, elbow_y, 16), hand))

    axis = (Vector(hand) - Vector((b, elbow_y, 16))).normalized()
    outward = Vector((s, 0, 1))
    outside = (outward - axis * axis.dot(outward)).normalized()
    cross = outside.cross(axis)

    def shell(t, r, a):
        flute = 1 + 0.038 * cos(6 * a)
        return tuple(
            Vector(wrist(t)) + r * cuff * flute * (cos(a) * outside + sin(a) * cross)
        )

    rows = []
    for t, r in [
        (0.01, 24),
        (0.14, 31),
        (0.19, 36),
        (0.24, 35),
        (0.39, 32),
        (0.67, 25),
        (0.79, 22),
        (0.83, 24),
        (0.86, 23),
        (0.96, 18),
        (1, 15),
    ]:
        rows.append(
            [
                shell(t, r, tau * (j / 32 - 0.5)) + (1774 * j / 32, 887 * t)
                for j in range(33)
            ]
        )
    surface(rows, harness)
    for t, r in [(0.19, 36), (0.24, 35), (0.80, 23), (0.84, 24)]:
        cord(trim, [shell(t, r, tau * j / 32) for j in range(33)], 1.26, 6)
    for a in (-0.75, 0.75):
        for t, r in ((0.29, 34), (0.72, 24)):
            orb(trim, *shell(t, r, a), 2.4, 2.4, 2.4, n=7)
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
    x, y, z = hand
    # Thumb and individual knuckles wrap the haft. Unoccupied hands
    # hang at the hip with the fingers naturally curled.
    open_hand = (s < 0 and idx in RANGERS + CLERICS) or (s > 0 and idx in (2, 5, 7, 13))
    if idx == 18 and s < 0:
        # The upturned hand carries a second, smaller source of witchfire.
        orb(METAL, x, y, z, 21, 12, 23, (fx, fy, 15, 12))
        for i in range(4):
            q = x + (i - 1.5) * 9
            reach = 33 - 4 * abs(1 - i)
            cord(
                METAL,
                [
                    (q, y, z + 6),
                    (q, y - 3, z + reach),
                    (q, y - 16, z + reach + 6),
                    (q, y - 24, z + reach + 2),
                ],
                [6, 5, 4, 2],
                7,
                (fx, fy, 10, 14),
            )
        cord(
            METAL,
            [(x + 14, y, z), (x + 25, y - 9, z + 8), (x + 22, y - 20, z + 16)],
            [8, 6, 3],
            8,
            (fx, fy, 8, 7),
        )
        orb("Witchfire", x, y - 41, z + 12, 12, 14, 12, n=12)
        for i in range(7):
            a = tau * i / 7
            cord(
                "Witchfire",
                [
                    (x + r * sin(a + t), y - h, z + 12 + r * cos(a + t))
                    for r, t, h in [
                        (10, 0, 33),
                        (15, 0.4, 46),
                        (11, 1, 55),
                        (13, 1.3, 61 + 13 * sin(i)),
                    ]
                ],
                [3.3, 2.1, 1.7, 0.1],
                5,
            )
        return
    if casting_hand:
        casting_hand(x, y, z)
        return
    if s < 0 and idx in (2, 7, 13):
        # The grip joint carries both glove and weapon. Align the four
        # knuckles with the actual haft, with the thumb towards the head.
        gauntlet(x, y, z, s, False)
        for (bone, _), (verts, _, _) in groups.items():
            if bone == part:
                verts[:] = [
                    axe_point(x, y, z, px - x, y - py, z - pz) for px, py, pz in verts
                ]
    else:
        gauntlet(x, y, z, s, open_hand)
    if dawn_fit():
        # Keep the staff at the grip pivot. Only the glove tapers.
        for (bone, key), (verts, _, _) in groups.items():
            if bone == "Grip" + side:
                verts[:] = [
                    (x + (px - x) * 0.82, y + (py - y) * 0.91, z + (pz - z) * 0.86)
                    for px, py, pz in verts
                ]
    if open_hand:
        return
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


def gauntlet(x, y, z, s, open_hand):
    # A supple palm below separate lames across the back of the hand.
    # An open hand hangs thumb forward with a slight inward curl.
    leather = idx in (4, 12, 13)
    single_axe = idx in (2, 7, 13)

    def finger(path, size):
        cord(WOOD, path, size, 9)
        for j, (p, q) in enumerate(itertools.pairwise(path)):
            a = tuple(mix(u, v, 0.07) for u, v in zip(p, q))
            b = tuple(mix(u, v, 0.91) for u, v in zip(p, q))
            r = size[j]
            cord(
                harness, [a, b], [r + 0.6, size[j + 1] + 0.62], 9, (887, 437, 456, 308)
            )
            orb(harness, *p, r + 0.6, r + 0.6, r + 0.6, (887, 462, 589, 339), 9)
        tip = size[-1]
        orb(
            harness,
            *path[-1],
            tip + 0.55,
            tip + 0.55,
            tip + 0.55,
            (887, 446, 685, 335),
            9,
        )

    if single_axe and not open_hand:
        # Closed right glove. The hanging axe inverts Y and Z after
        # construction. Leave a channel for both the haft and a worn ring.
        steel = (887, 443, 768, 400)
        orb(harness, x + 7, y, z - 10, 12, 21, 12, steel, 18)
        orb(harness, x + 11, y + 3, z + 4, 9, 20, 13, steel, 16)
        for i, h in enumerate((-16.7, -5.6, 6, 17.1)):
            taper = (0, 0.9, 0, -1.8)[i]
            row = y + h
            slope = (-1.9, -0.8, 0, 0.7)[i]
            # Sweep each finger from its own knuckle to the far side of the
            # haft. The third finger takes Twin Adders on its straight link.
            path = [
                (x + 5, row + slope, z - 16 - taper),
                (x - 8 - taper, row + slope * 0.5, z - 17 - taper),
                (x - 18 - taper, row, z - 8),
                (x - 19 - taper, row, z + 7),
                (x - 9, row - 0.4, z + 16 + taper),
                (x + 2 + taper * 2, row - 1, z + 15 + taper),
            ]
            scale = (0.98, 1, 1, 0.9)[i]
            finger(path, [r * scale for r in (5.4, 5.6, 5.35, 5.05, 4.65, 4.15)])
            # A folded knuckle cap with a rolled lip. Sink the edges into
            # the leather, leaving the creases and ring seat exposed.
            cap = []
            for v in (-1, -0.74, 0, 0.74, 1):
                ridge = 1 - abs(v)
                cap.append([
                    (x + u, row + 5 * v * scale + slope * (u + 16) / 21,
                     z - taper - d - 2.4 * ridge)
                    for u, d in (
                        (-15 - taper - ridge, 16.8),
                        (-10 - taper, 21.7),
                        (-5, 22.8),
                        (2, 22),
                        (5 + 2 * ridge, 20.3),
                    )
                ])
            surface(cap, DARK)
            cord(trim, [edge[0] for edge in cap], 0.6)
            cord(trim, cap[2], [0.55, 0.4, 0.25, 0.3, 0.65])
            orb(trim, *cap[2][3], 1, 1, 1, n=8)
        finger(
            [
                (x + 7, y - 10, z - 11),
                (x + 16, y - 15, z - 5),
                (x + 17, y - 18, z + 9),
                (x + 11, y - 13, z + 18),
                (x + 2, y - 9, z + 20),
            ],
            [8.6, 7.5, 6.7, 6.1, 5.2],
        )
        return

    if open_hand:
        # A relaxed guard. The heel of the palm fills the flared cuff and
        # the outer two fingers fold in first. Keep a web between thumb
        # and forefinger instead of planting the thumb on the wrist.
        orb(harness, x, y + 10, z, 15, 22, 21, (887, 443, 857, 435), 16)
        for t in (0, 1):
            loft(
                harness,
                [
                    (y + h, rx, rz, x + s * dx, z)
                    for h, rx, rz, dx in [
                        (t * 10 - 5, 10, 16, 3),
                        (t * 10 + 1, 13, 22, 6),
                        (t * 10 + 11, 12, 23, 7),
                        (t * 10 + 14, 11, 21, 6),
                    ]
                ],
                (887, 443, 868, 441),
                16,
            )
        for i in range(4):
            q = z + 18.3 - 12.2 * i
            reach = (35, 39, 35, 29)[i] if single_axe else (34, 38, 35, 29)[i]
            h = y + 27 - abs(i - 1) * 1.75
            fx = x + s * (9 - i)
            # Keep the first link straight beneath the ring, then curl the
            # fingertips in sequence. Bowstrings need a shallower curl.
            bend = 1 if single_axe else 0.76
            scale = (0.96, 1, 1, 0.86)[i]
            finger(
                [
                    (fx, h, q),
                    (fx - s * (1 + i), h + reach * 0.4, q + 1),
                    (fx - s * (10 + i * 2) * bend, h + reach * 0.72, q + 0.3),
                    (fx - s * (20 + i * 2) * bend, h + reach * (0.86 - 0.05 * i), q - 1),
                    (fx - s * (26 + i) * bend, h + reach * (0.75 - 0.075 * i), q - 2),
                ],
                [r * scale for r in (5.45, 5.05, 4.65, 4.2, 3.8)],
            )
            if not leather:
                orb(trim, fx + s * 5.65, h - 1, q, 1.6, 1.6, 1.6, n=7)
        finger(
            [
                (x - s * 4, y + 11, z + 12),
                (x - s * 12, y + 20, z + 20),
                (x - s * 22, y + 29, z + 20),
                (x - s * 25, y + 37, z + 14),
            ],
            [9, 8, 6.8, 5.4],
        )
        return

    # Straight weapons. Stagger the middle knuckles and taper the little
    # finger. The third finger has a clear span between its two joints.
    orb(WOOD, x + s * 9, y, z - 6, 17, 24, 16, n=16)
    orb(harness, x + s * 16, y, z - 3, 10, 23, 18, (887, 443, 855, 442), 16)
    for i, level in enumerate((-17, -5.7, 5.9, 17.4)):
        h = y + level
        taper = (0, 0.8, 0, -1.7)[i]
        scale = (0.97, 1, 1, 0.87)[i]
        finger(
            [
                (x + s * 18, h, z + 4),
                (x + s * (13 + taper), h - 2, z + 16 + taper),
                (x - s * (3 + taper), h, z + 18 + taper),
                (x - s * (13 + taper), h + 1, z + 12),
                (x - s * (16 + taper), h + 1, z + 3 - taper),
            ],
            [r * scale for r in (5.6, 5.15, 4.9, 4.45, 3.85)],
        )
        if not leather:
            orb(trim, x + s * (19 + taper), h - 1, z + 12, 1.45, 1.5, 1.5, n=7)
    finger(
        [
            (x - s * 7, y - 10, z - 9),
            (x - s * 17, y - 15, z + 3),
            (x - s * 15, y - 17, z + 16),
            (x - s * 8, y - 15, z + 22),
            (x + s * 1, y - 9, z + 23),
        ],
        [8.6, 7.6, 6.5, 5.8, 4.85],
    )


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
            (94, 37, 39, 0, 4),
            (104, 34, 34, 0, 5),
            (129, 29, 30, 0, 0),
            (147, 28, 35, 0, 2),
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
            - 3.8 * sin(2 * a) ** 2 * max(v, 0) * t
            + crest * 4 * t**4,
            (44 * v + crest * 8) * r - 3 + 4 * t,
        )

    fragment("Crown")
    surface(
        [
            [
                dome(j * tau / 56, i / 16) + (1774 * j / 56, 887 * i / 16)
                for j in range(57)
            ]
            for i in range(17)
        ],
        steel,
    )
    for t, r in [(1, 2), (0.932, 0.68), (0.71, 1.35), (0.65, 0.46)]:
        cord(GOLD, [dome(j * tau / 56, t) for j in range(57)], r, 8)
    # Laurel stems and chased leaves continue across the back of the dome.
    for sign in (-1, 1):
        for j in range(11):
            a = sign * (0.39 + j * 0.24)
            for lane in (-1, 1):
                guide = []
                for k in range(7):
                    f = k / 6
                    x, y, z = dome(
                        a + sign * (0.19 * f + 0.034 * lane * sin(f * pi)),
                        0.91 - 0.17 * f,
                    )
                    guide.append((1.012 * x, y - 0.15, 1.012 * z))
                cord(GOLD, guide, [0.22, 0.55, 0.72, 0.83, 0.62, 0.44, 0.12], 5)
    for s in (-1, 1):
        # The cheek bows forward at the nose and rolls out at the jaw.
        fragment("Guard" + str(s))

        def visor(u, t, s=s):
            a = u * pi
            front = max(0, cos(a))
            ridge = front**12
            w = 40 - 7 * sin(pi * t) + 1.4 * t
            x = sin(a) * w + (5.2 - 3.85 * t) * front**22
            y = (
                100
                + 8 * sin(a) ** 2
                + 5 * front**24
                + 41 * t
                + 11 * ridge * t
                + 3.8 * sin(2 * a) ** 2 * front * (1 - t)
            )
            z = (w + 1) * cos(a) + ridge * (11 + 5 * t)
            return (s * x, y, z)

        rows = [
            [visor(j / 44, i / 12) + (1774 * j / 44, 887 * i / 12) for j in range(45)]
            for i in range(13)
        ]
        surface([row[::s] for row in rows], steel)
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
            start = Vector((s * (36 + j * 0.12), 92 + j * 1.16, 6 + j * 1.33))
            tip = Vector(
                (
                    s * (60 + 20 * sin(j * 0.38) - j * 0.38),
                    14 + j * 12.6,
                    -18 + j * 2.45,
                )
            )
            control = Vector(
                (
                    s * (abs(tip.x) - 7 * length + 3),
                    mix(start.y, tip.y, 0.32),
                    10 + j * 1.29,
                )
            )
            line = []
            rows = []
            for k in range(13):
                t = k / 12
                c = start * (1 - t) ** 2 + control * 2 * t * (1 - t) + tip * t * t
                axis = (control - start).lerp(tip - control, t).normalized()
                across = Vector((-axis.y, axis.x, 0)).normalized()
                r = (6.1 + 2.9 * length) * sin(pi * t) ** 0.77 + 0.16
                line.append(tuple(c + Vector((0, 0, r * 0.47))))
                rows.append(
                    [
                        tuple(c + across * r * u + Vector((0, 0, r * height)))
                        for u, height in [
                            (-1, 0),
                            (-0.86, 0.19),
                            (0, 0.48),
                            (0.86, 0.19),
                            (1, 0),
                            (0.86, -0.20),
                            (0, -0.42),
                            (-0.86, -0.20),
                        ]
                    ]
                )
            surface(rows, "Ivory", True)
            for k in (3, 4, 5, 6, 7, 8, 9):
                for edge in (0, 4):
                    cord(BRASS, [line[k], rows[k + 1][edge]], [0.33, 0.08], 4)
            cord(GOLD, line, [0.91 * (1 - k / 14) for k in range(13)], 5)
            cord(GOLD, [row[0] for row in rows], 0.48, 4)
            cord(BRASS, [row[4] for row in rows], 0.52, 4)
        # Shorter coverts overlap the roots of the flight feathers.
        for j in range(8):
            fragment(("Left" if s < 0 else "Right") + str(j))
            angle = -1.05 + j * 0.285
            line = []
            for i in range(11):
                t = i / 10
                a = angle - 0.21 * t
                line.append(
                    (
                        s * (37 + (24 + 5 * cos(angle)) * t * cos(a)),
                        99 + 36 * t * sin(a),
                        17 + 5 * sin(pi * t) + j * 0.88 - 5 * t,
                    )
                )
            cord(
                BRASS, line, [0.2 + 5 * sin(pi * k / 10) ** 0.72 for k in range(11)], 8
            )
            cord(
                "Ivory",
                [(x, y, z + 1) for x, y, z in line],
                [0.17 + 4.5 * sin(pi * k / 10) ** 0.76 for k in range(11)],
                8,
            )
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


def visor_plate(rows):
    """Vent the cheeks with rolled openings. Every edge matches the
    adjacent shell or cell. Project the grooves onto the curved visor."""
    cuts = [96, 108, 130, 149]

    def shell(k, y, depth=0):
        i = next(i for i, hi in enumerate(cuts[1:]) if y <= hi + 0.0001)
        t = (y - cuts[i]) / (cuts[i + 1] - cuts[i])
        j = int(k)
        p, q = rows[i], rows[i + 1]
        x, h, z, tx, ty = [
            mix(mix(p[j][m], p[j + 1][m], k - j), mix(q[j][m], q[j + 1][m], k - j), t)
            for m in range(5)
        ]
        r = max(0.001, sqrt(x * x + z * z))
        return x * (1 + depth / r), h, z * (1 + depth / r), tx, ty

    # Match the 64-column shell and keep the rear seam at the nape.
    for sl in (slice(0, 21), slice(44, None)):
        surface([row[sl] for row in rows], steel)
    levels = (
        [96, 100, 108, 119, 130, 141, 149] if idx == 0 else [96, 99, 108, 130, 141, 149]
    )
    for k in range(20, 44, 3):
        for lo, hi in zip(levels, levels[1:]):
            if lo == 96 or hi == 149:
                surface([[shell(k + j, y) for j in range(4)] for y in (lo, hi)], steel)
        if idx == 0:
            spans = [(100, 108), (108, 119), (119, 130), (130, 141)]
        else:
            spans = [(99, 141)]
        for lo, hi in spans:
            # Traverse the rectangular cell perimeter in order. Additional
            # horizontal edges follow the bends of the underlying shell.
            ys = (
                [lo, (lo + hi) * 0.5, hi]
                if idx == 0
                else [99, 103, 108, 119, 130, 137, 141]
            )
            rim = [(k + j, lo) for j in range(3)] + [(k + 3, y) for y in ys[:-1]]
            rim += [(k + 3 - j, hi) for j in range(3)] + [(k, y) for y in ys[:0:-1]]
            boundary = [shell(a, b) for a, b in rim]
            rings = [boundary]
            for size, depth in [(1.26, 0), (1.05, 0.26), (0.94, -0.12), (0.86, -2.6)]:
                ring = []
                for a, b in rim:
                    u = (a - k) / 1.5 - 1
                    v = 2 * (b - lo) / (hi - lo) - 1
                    if idx == 0:
                        length = sqrt(u * u + v * v)
                        u = 0.55 * u / length
                        v = 2.57 * v / length
                    else:
                        # Narrow the slots toward the chin and round the corners.
                        u *= 0.56 * (1 - 0.23 * v) * (1 - 0.18 * abs(v) ** 6)
                        v *= 16.1
                    mid = k + 1.5 + (0.25 if k > 30 else -0.25)
                    ring.append(shell(mid + u * size, (lo + hi) / 2 + v * size, depth))
                rings.append(ring)
            surface(rings, steel, True)
            # Deep dark lining seen through the aperture.
            surface(
                [
                    [p[:3] for p in rings[-1]],
                    [shell(k + 1.5, (lo + hi) / 2, -4.5)[:3]] * len(rim),
                ],
                DARK,
                True,
            )


def closed_helm():
    trim = steel if idx == 7 else BRASS if idx == 0 else "Onyx"
    fragment("Shell")
    # Cut the sight through the shell, keep the sides solid and roll the
    # exposed edges in toward a recessed lining. The UV seam is at the nape.
    rows = []
    for y, w, d in [
        (49, 0, 0),
        (52, 13, 14),
        (56, 21, 23),
        (63, 29, 31),
        (70, 35, 37),
        (78, 39, 41),
        (85, 42, 45),
        (88, 44, 49),
        (96, 43, 48),
        (108, 41, 46),
        (130, 37, 43),
        (149, 42, 47),
    ]:
        row = []
        for j in range(65):
            a = tau * (j / 64 - 0.5)
            f = 1 + 0.009 * cos(a * 8)
            # Corvin's swept crown peaks well above the brow, narrowing
            # to a short crest. Follow the same section for the front rib.
            top = max(0, (78 - y) / 29) if idx == 7 else 0
            f *= 1 - 0.15 * top
            if idx == 7 and y >= 96:
                # The pointed visor is part of the perforated shell.
                f += (0.14 if y <= 130 else 0.035) * max(0, 1 - abs(a) / 0.58) ** 1.5
            row.append(
                (
                    w * sin(a) * f,
                    y + 6 * max(0, cos(a)) ** 5 - top**2 * 18,
                    d * cos(a) * f,
                    1774 * j / 64,
                    887 * (y - 49) / 100,
                )
            )
        rows.append(row)
    brow, lip = rows[7:9]
    if idx in (7, 14):
        # The eye slit descends into a sharp V at the nasal bar.
        # Taper the deflection to zero at the hinge.
        for band in (rows[6], brow, lip):
            for j in range(19, 46):
                x, y, z, tx, ty = band[j]
                fall = max(0, 1 - abs(32 - j) / 9)
                y += (
                    (8 if idx == 7 else 10) * fall**4 * (0.65 if band is rows[6] else 1)
                )
                band[j] = x, y, z, tx, ty
    surface(rows[:8], steel)
    visor_plate(rows[8:])
    # Nest the nape scales over the existing solid shell, leaving the vents
    # and recessed visor untouched. Hinge pins face sideways in profile.
    for layer in range(3):
        scales = []
        for j in range(5):
            f = j / 4
            row = []
            for k in range(37):
                a = pi + (k / 36 - 0.5) * 2.87
                bow = sin(k * pi / 36)
                y = 103 + layer * 13 + 16 * f + bow**2 * (7 if idx == 7 else 3.2)
                if idx == 14:
                    y += 5.6 * max(0, cos(8 * a)) ** 4 * f**3
                r = 41.8 + 2.25 * f + layer * 0.61
                row.append(
                    (
                        r * sin(a),
                        y,
                        (r + 5) * cos(a),
                        1774 * k / 36,
                        887 * (0.12 + layer * 0.28 + f * 0.23),
                    )
                )
            scales.append(row)
        surface(scales, steel)
        cord(trim, [pt[:3] for pt in scales[-1]], 1.28, 5)
        for k in (1, 9, 18, 27, 35):
            x, y, z = scales[3][k][:3]
            orb(
                IRON if idx == 14 else BRASS,
                x * 1.018,
                y,
                z * 1.018,
                1.64,
                1.64,
                1.64,
                n=6,
            )
    for s in (-1, 1):
        orb(trim, 42 * s, 102, -4, 4, 7, 7, n=10)
        orb(IRON, 45 * s, 102, -4, 2, 4, 4, n=9)
    for edge in (slice(0, 20), slice(45, None)):
        surface([brow[edge], lip[edge]], steel)

    def inner(row):
        return [(x * 0.88, y, z * 0.88) for x, y, z, _, _ in row]

    upper, lower = inner(brow), inner(lip)
    surface([upper, lower], DARK)
    for outer, inside in [(brow, upper), (lip, lower)]:
        surface([[p[:3] for p in outer], inside], IRON)
        cord(trim, [p[:3] for p in outer[19:46]], 1.05, 6)
    for j in (19, 45):
        surface([[brow[j][:3], upper[j]], [lip[j][:3], lower[j]]], IRON)
    # Pivot bosses, retaining pins and a back seam for the visor.
    for sign in (-1, 1):
        for size, x, material in [(8.5, 42, trim), (7, 44, "Onyx"), (4.3, 46, trim)]:
            orb(material, x * sign, 92, 7, 1.9, size, size, n=16)
        cord(IRON, [(49 * sign, 90, 5), (49 * sign, 94, 9)], 0.8)
        seam = [row[3 if sign < 0 else -4][:3] for row in rows[1:]]
        cord(trim, seam, 1)
    # A mail skirt remains visible when looking up into the helm.
    loft(
        chain_mail(),
        [
            (126, 34, 37, 0, 0),
            (141, 38, 40, 0, 0),
            (153, 33, 35, 0, 0),
            (171, 30, 30, 0, 0),
        ],
        (887, 421, 880, 156),
        40,
        0.023,
        4,
    )
    loft(DARK, [(148, 42, 47, 0, 0), (150, 32, 34, 0, 0)], n=48, peak=6)
    for j in range(24):
        a = tau * j / 24
        for y, w, d in [(74, 37, 39), (145, 41, 46)]:
            orb(
                trim,
                w * sin(a),
                y + 6 * max(0, cos(a)) ** 5,
                d * cos(a),
                1.25,
                1.25,
                1.25,
                n=7,
            )
    for h, w, d in ((77, 39, 41), (148, 42, 47)):
        ring(trim, 0, h, 0, w, d, 1.6, 6)
    # Keep the nasal flush against the cap rather than spanning its curve.
    nasal = [(r[32][0], r[32][1], r[32][2] + 0.82) for r in rows]
    if idx == 7:
        for sign in (-1, 1):
            relief = []
            for j in range(7):
                x, y, z = rows[j][32 + sign * j * 2][:3]
                relief.append((x * 1.022, y, z * 1.022))
            cord(trim, relief, [0.3, 0.7, 1.3, 1.25, 1.2, 0.95, 0.35], 6)
    cord(trim, nasal, 2.1, 8)
    for s in (-1, 1):
        for j in range(4):
            a = 0.26 + j * 0.24
            orb(trim, s * 39 * sin(a), 81, 43 * cos(a), 1.8, 1.8, 1.8, n=6)
    if idx == 7:
        for sign in (-1, 1):
            # Paired edges follow the beak around the lower sight.
            cord(
                trim,
                [lip[32 + sign * j][:3] for j in range(14)],
                [2.4 - 0.11 * j for j in range(14)],
                6,
            )
    if idx == 0:
        loft(GOLD, [(34, 7, 7, 0, 0), (50, 6, 6, 0, 0), (57, 11, 11, 0, 0)])
        for h in (34, 37, 48):
            ring(BRASS, 0, h, 0, 8, 8, 1.35)
        # Horsehair falls in staggered fans, bound by the gilt ferrule.
        brush = Random(63)
        for j in range(91):
            x = brush.uniform(-1, 1)
            y = brush.uniform(-9, 12)
            z = brush.uniform(-15, 12)
            drag = brush.uniform(-13, 15)
            length = brush.uniform(0.6, 1.2)
            plume = [
                (x * 5, 36, z * 0.22),
                (x * 12, 19 + y * 0.65, z * 0.78),
                (x * 25, 6 + y, z - 10),
                (x * 35 + 4, 7 + y, z - 38),
                (x * 43 + 10, 23 + y * 1.3, z - 63),
                (x * 45 + 14 + drag, 38 + 25 * length + y * 2, z - 80 + 5 * sin(j)),
                (x * 44 + 19 + drag, 46 + 52 * length + y * 2, z - 94 + drag),
                (x * 41 + 24 + drag, 48 + 74 * length + y * 2.7, z - 99 + drag),
            ]
            if j % 4 == 0:
                plume = plume[:4] + [
                    (x * 48 + 9, 21 + y * 2, z - 46),
                    (x * 57 + 10, 31 + y * 2, z - 59 + drag),
                ]
            strand(plume, brush.uniform(1.7, 5.9), 6, 4)
        for j in range(27):
            x = brush.uniform(-1, 1)
            z = brush.uniform(-7, 7)
            h = brush.uniform(-4, 15)
            strand(
                [
                    (x * 5, 36, z * 0.4),
                    (x * 13, 18, z + 7),
                    (x * 28, 10 + h, z + 13),
                    (x * 37, 9 + h, z + 18),
                    (x * 44, 18 + h, z + 22),
                    (x * 47, 27 + h, z + 21),
                ],
                brush.uniform(0.57, 3.8),
                6,
                4,
            )


# Base colour, highlight and shadow swatches for hair, not whole faces.
hair = {
    17: (900, 60, 38, 22),
    1: (420, 122, 9, 20),
    2: (729, 123, 14, 27),
    3: (1051, 90, 8, 24),
    4: (128, 370, 9, 14),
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


def ear(s, w, mat):
    # Recessed concha, antihelix, groove, rolled outer helix, then the
    # return into the skull. The lobule is narrower than the upper bowl.
    rings = []
    for r, depth, shade in [
        (0.02, 0.4, 0.06),
        (0.28, 1, 0.27),
        (0.44, 3.4, 0.46),
        (0.64, 2.6, 0.65),
        (0.8, 5, 0.82),
        (0.96, 4, 0.83),
        (1, 2, 0.95),
        (0.82, -3, 0.99),
    ]:
        row = []
        for j in range(32):
            a = s * tau * j / 32
            h = r * sin(a)
            d = r * cos(a) * (1 - 0.26 * h)
            # Angle the helix into the temple and tuck the front rim
            # inward over the tragus. Avoid concentric circles in profile.
            notch = exp(-(((h - 0.19) / 0.23) ** 2) - ((d - 0.7) / 0.24) ** 2)
            d -= 0.26 * notch
            d -= 0.13 * sin(3 * a * s) * r * (1 - r)
            fold = 1.7 * exp(-(((h + 0.26) / 0.26) ** 2) - ((d + 0.1) / 0.23) ** 2)
            row.append(
                (
                    s * (w - 0.6 + depth + fold - 1.8 * h - 3.4 * d),
                    113 + 11.9 * h,
                    -1 + 7 * d + 2.7 * h,
                    1774 * shade,
                    887 * 0.98,
                )
            )
        rings.append(row)
    surface(rings, mat, True)


def studio_portrait(rows, uid, shape, *, fit=None, path=None):
    """Match the frontal references to the turned sculpt and curved corneas."""
    import numpy as np

    if path is None:
        fit = portrait_fit.COMPANY.get(uid)
        if uid in (17, 18):
            path = BASE / "public" / "flame-and-shadow.webp"
        else:
            path = BASE / "art" / ("company-heads.png" if fit else "archers.png")
    source = bpy.data.images.load(str(path), check_existing=True)
    pixels = np.empty(source.size[0] * source.size[1] * 4, dtype=np.float32)
    source.pixels.foreach_get(pixels)
    colors = pixels.reshape(source.size[1], source.size[0], 4)[::-1]
    rowan = uid == 1
    stations = [
        51,
        70,
        78,
        87,
        95,
        103,
        109,
        116.5,
        120.5,
        123,
        128,
        131.7,
        136.3,
        143,
        149,
        152,
        156,
        164,
        188,
        202,
    ]
    if fit:
        marks, centers, span = portrait_fit.calibrate(fit, stations)
        if (
            uid in portrait_fit.LETHWYN
            or uid in portrait_fit.KARTH
            or uid in portrait_fit.CINDER
        ):
            # At eye level these brows sit close to the upper lid. Preserve
            # their original thickness across the curved brow ridge.
            eye = fit.lines[2]
            marks[4] = eye - fit.pupil * (0.46 if shape.jaw < 0.9 else 0.49)
            marks[3] = eye - fit.pupil * 1.04
        if uid in portrait_fit.CINDER:
            # Very broad pupil spans can push a brow guide above the
            # preceding forehead guide. Interpolate monotonically up to
            # the last visible row so no creases or scars get mirrored.
            top = fit.lines[0]
            marks[:4] = np.interp(
                stations[:4],
                [51 if uid in (39, 44, 46, 56) else 69, 95],
                [top, marks[4]],
            )
    elif rowan:
        marks = [
            10,
            92,
            167,
            245,
            323,
            384,
            433,
            496,
            532,
            557,
            605,
            646,
            691,
            754,
            797,
            818,
            842,
            884,
            938,
            950,
        ]
        centers = [
            1150,
            1152,
            1156,
            1158,
            1161,
            1163,
            1165,
            1170,
            1170,
            1171,
            1172,
            1172,
            1170,
            1169,
            1168,
            1168,
            1168,
            1168,
            1168,
            1168,
        ]
        span = [0, 38, 66, 100, 130, 165, 190, 218, 237, 251, 260]
    else:
        marks = [
            10,
            107,
            169,
            244,
            308,
            380,
            428,
            488,
            525,
            547,
            596,
            634,
            678,
            744,
            787,
            809,
            832,
            881,
            938,
            950,
        ]
        centers = [
            406,
            406,
            406,
            408,
            409,
            412,
            412,
            413,
            413,
            413,
            412,
            412,
            413,
            414,
            414,
            414,
            414,
            414,
            414,
            414,
        ]
        span = [0, 36, 62, 97, 125, 155, 184, 208, 225, 236, 241]

    def project(x, y):
        u = np.abs(x)
        dx = np.interp(u, [0, 4.24, 7.65, 11.3, 15, 18.42, 22.35, 26, 29, 33, 38], span)
        # Keep the nasal floor aligned with the actual alar wings.
        if fit:
            dx = portrait_fit.pigment(fit, shape, u, y, dx)
        else:
            dx *= 1 + (0.06 if rowan else 0.07) * np.exp(
                -(((y - 119) / 5.7) ** 2) - (u / 10) ** 4
            )
        jaw = np.clip((y - 134) / 17, 0, 1)
        lift = fit.pupil * 0.43 if fit else 54
        tx = np.interp(y, stations, centers) + np.sign(x) * dx
        ty = (
            np.interp(y, stations, marks)
            - jaw * lift * np.clip((u - 6) / 19, 0, 1) ** 1.39
        )
        ix, iy = tx.astype(int), ty.astype(int)
        fx, fy = (tx - ix)[..., None], (ty - iy)[..., None]
        return mix(
            mix(colors[iy, ix], colors[iy, ix + 1], fx),
            mix(colors[iy + 1, ix], colors[iy + 1, ix + 1], fx),
            fy,
        )

    size, strip = (768, 28) if fit else (1024, 38)
    h, w = len(rows), len(rows[0])
    col = np.arange(w)
    uv = col / (w - 1)
    uv -= 0.102 * np.sin(tau * uv)
    samples = np.arange(size) / (size - 1)
    fi = np.interp(samples, uv, col)
    fj = np.minimum(h - 1, np.arange(size) * (h - 1) / (size - 1 - strip))
    i = np.minimum(fi.astype(int), w - 2)
    j = np.minimum(fj.astype(int), h - 2)

    def grid(channel):
        a = np.asarray(rows)[:, :, channel]
        b = mix(a[:, i], a[:, i + 1], fi - i)
        return mix(b[j], b[j + 1], (fj - j)[:, None])

    x, y, a = grid(0), grid(4), grid(3)
    portrait = project(x, y)
    # Compensate for occlusion in the source where it meets the curved cheek
    # and keep the eye-socket shadow from doubling under the game lights.
    outer = np.clip((np.abs(x) - 13) / 16, 0, 1) * np.exp(-(((y - 124) / 17) ** 2))
    socket = np.exp(-(((abs(x) - 15) / 11) ** 4) - ((y - 102) / 6.7) ** 2)
    tint = np.array(fit.tone) / 255 * 1.14 if fit else np.array([0.71, 0.48, 0.37])
    weight = 0.09 + 0.29 * outer + 0.065 * socket
    portrait[:, :, :3] = mix(portrait[:, :, :3], tint, weight[..., None])

    # Fall back to the local skin tone beyond the silhouette of the face.
    # This removes the photographed hairline, jewelry and cast neck shadow.
    def smooth(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    width = np.interp(
        y,
        [60, 76, 88, 103, 117, 131, 144, 151, 154],
        [9, 17, 25, 29, 30, 29, 26, 19, 10],
    )
    if uid in portrait_fit.CINDER:
        # Keep the painted teeth off the moving silhouette. Sample skin
        # along each cheek beside the tusk, retaining the lip seam.
        if uid in (40, 42, 44, 45, 48, 58, 59):
            side = abs(x)
            area = (y > 122) & (y < 138) & (side > 7) & (side < 23)
            root = (
                smooth((side - 10.4) / 2.3)
                * smooth((22 - side) / 3)
                * smooth((y - 122) / 4)
                * smooth((137 - y) / 3)
            )
            other = project(np.sign(x[area]) * (22 + 0.34 * (side[area] - 15)), y[area])
            portrait[area] = mix(portrait[area], other, root[area, None])
        if uid in (39, 44, 46, 56):
            width += 6 * smooth((99 - y) / 21)
    if uid == 36:
        # Keep the full twin runes at the sides of the shaved forehead.
        width += 10 * smooth((98 - y) / 16)
    mask = smooth((width + 5 - abs(x)) / 9) * smooth((1.42 - abs(a)) / 0.42)
    start = {
        5: 65,
        17: 92,
        18: 85,
        51: 86,
        52: 90,
        55: 89,
        31: 58,
        36: 57,
        39: 56,
        42: 72,
        43: 75,
        44: 57,
        46: 57,
        56: 56,
        59: 87,
    }.get(uid, 69)
    mask *= smooth((y - start) / 10) * smooth((155 - y) / 6)
    neck = (
        np.array([0.57, 0.363, 0.268, 1]) if rowan else np.array([0.55, 0.35, 0.28, 1])
    )
    if fit:
        neck = np.array([*fit.tone, 255]) / 255
    shade = (
        0.98
        - 0.33 * np.exp(-(((y - 156) / 11) ** 2))
        - 0.07 * np.cos(5 * a)
        + 0.051 * np.sin(0.27 * y + 2.7 * a)
        + np.random.default_rng(uid).normal(0, 0.024, y.shape)
    )
    if fit:
        # Keep the weathering continuous over the bare scalp and nape.
        # Irregular low-frequency skin mottling avoids visible rings in profile.
        rough = np.random.default_rng(uid)
        shade = 1 - 0.34 * np.exp(-(((y - 157) / 12) ** 2)) + 0.035 * np.cos(a * 2)
        shade += 0.024 * np.sin(3 * a + y * 0.04) * np.cos(8 * a + 0.12 * y)
        shade += 0.019 * np.sin(11 * a + y * 0.36) * np.sin(17 * a - 0.25 * y)
        shade += rough.normal(0, 0.026 + (uid == 5) * 0.021, y.shape)
        if uid in (8, 17):
            shade -= 0.28 * smooth((116 - y) / 12) * smooth((abs(a) - 0.86) / 0.73)
        if uid in portrait_fit.CINDER:
            if uid in (39, 44, 46, 56):
                mask *= smooth((y - 61 - abs(x) * 0.32) / 10)
            # Fine flecks and sun spots continue across the ear roots and
            # over the crown on bald heads, where the atlas ends.
            shade += (
                0.027
                * np.sin(9 * a + 0.54 * y + 3 * np.cos(a * 11))
                * np.cos(17 * a - 0.33 * y)
            )
            shade += 0.026 * np.sin(15 * a - 0.34 * y + np.cos(0.2 * y))
            shade += rough.normal(0, 0.044, y.shape)
            if uid in (42, 43):
                side = smooth((abs(a) - 0.34) / 0.46) * smooth((119 - y) / 16)
                shade *= 1 - 0.34 * side
                line = y - 70 - 7 * np.sin(a)
                shade *= 1 - 0.37 * side * np.exp(-(((abs(line) - 3) / 1.12) ** 2))
        if uid in (31, 36):
            # Extend weathering over the bald pate without repeating scars.
            px = np.rint(fit.center[0] + 62 * np.sin(3 * a + y * 0.08)).astype(int)
            py = np.rint(fit.lines[1] - 61 + 19 * np.cos(5 * a - y * 0.12)).astype(int)
            shade += (colors[py, px, 0] - 0.53) * 0.39
        if uid == 5:
            # Stop before the background and ears in the frontal study.
            # Sample mottling from the forehead elsewhere on the shaved skull.
            mask *= smooth((32 - abs(x)) / 7)
            px = np.rint(223 + 69 * np.sin(3 * a + y * 0.04)).astype(int)
            py = np.rint(476 + 19 * np.cos(5 * a - y * 0.11)).astype(int)
            shade += (colors[py, px, 0] - 0.6) * 0.39
            shade -= 0.08 * smooth((119 - y) / 16) * smooth((abs(a) - 0.86) / 0.73)
        if uid == 18:
            shade *= 0.78
        if (
            uid in portrait_fit.LETHWYN
            or uid in portrait_fit.KARTH
            or uid in portrait_fit.CINDER
        ):
            # Fade the jaw before it wraps onto the reference's shadowed neck.
            mask *= 1 - smooth((y - 128) / 17) * smooth((abs(x) - 13) / 10)
            shade += 0.05 * np.exp(-(((y - 126) / 18) ** 2))
    base = np.broadcast_to(neck, portrait.shape).copy()
    base[:, :, :3] *= shade[..., None]
    skin = mix(base, portrait, mask[..., None])
    edge = np.interp(
        samples, [0, 0.28, 0.45, 0.65, 0.82, 1], [0.35, 0.65, 0.87, 0.61, 1.02, 0.69]
    )
    skin[-strip:, :, :3] = neck[:3] * edge[None, :, None]
    if uid in portrait_fit.CINDER:
        # Warm translucency inside the bowl, with cooler outer rim.
        skin[-strip:, :, :3] *= np.array([1.08, 0.94, 0.89]) ** np.sin(
            pi * samples[None, :, None]
        )
    mat = painted_material("Complexion" + title, VISAGE, skin.astype(np.float32))
    surface(
        [
            [
                (
                    *p[:3],
                    1774 * (0.5 + (size - 1) * uv[i]) / size,
                    887 * (0.5 + (size - 1 - strip) * j / (h - 1)) / size,
                )
                for i, p in enumerate(row)
            ]
            for j, row in enumerate(rows)
        ],
        mat,
    )
    # The curved cornea shares landmarks with the skin, including highlights
    # and the distinct pupil positions, to avoid a second painted eye.
    v, u = np.mgrid[:320, :320]
    eyes = project(
        np.where(u < 160, -15, 15) + (u % 160 - 79.5) * 7.35 / 79.36,
        102.77 + (v - 159.5) * 22 / 320,
    )
    gain = 1.34 if uid in (17, 18) else 1.48 if fit else 1.66
    eyes[:, :, :3] = np.clip(eyes[:, :, :3] * gain, 0, 1)
    # Reserve a separate UV for lashes, away from eye highlights.
    eyes[0:16, :, :3] = (0.105, 0.048, 0.036)
    return mat, painted_material("Iris" + title, VISAGE, eyes.astype(np.float32))


def eyelashes(rim, sign, eyes_material):
    """Shade the cornea under the raised lid and sweep the lashes outward."""
    hair_rng = Random(621 + sign + idx)
    shade = 887, 22

    # Use the pupil's dark pigment for the lash roots, sharing the eye draw call.
    def vertex(x, y, z):
        return x, y, z, *shade

    edge = [[], [], []]
    for j, (x, y, z, *_) in enumerate(rim):
        f = j / (len(rim) - 1)
        if sign < 0:
            f = 1 - f
        w = (0.12 + 0.69 * f) * sin(pi * f) ** 0.4
        edge[0].append(vertex(x, y - 0.56 * w, z - 0.28))
        edge[1].append(vertex(x, y + 0.16 * w, z + 0.81 * w))
        edge[2].append(vertex(x, y + 0.75 * w, z - 0.18))
        if f < 0.15 or f > 0.98:
            continue
        for lane in (0, 1):
            a = x + 0.21 * sign * lane
            length = hair_rng.uniform(1.25, 2.24) * w
            dx = sign * min(length * f, 22.35 - abs(a))
            strip = []
            for t in (0, 0.43, 0.78, 1):
                c = a + t * dx
                h = y + w * 0.31 - length * (t**2 - 0.46 * t)
                d = z + length * t + w * 0.49
                strip.append(
                    [vertex(c + side * 0.117 * (1 - t), h, d) for side in (-1, 1)]
                )
            surface(strip, eyes_material)
    surface(edge, eyes_material)


def face():
    shape = SHAPES[idx]
    w = shape.width
    rows = list(head_grid(shape, EXPRESSIONS.get(idx), close=True))
    mat, eyes_material = studio_portrait(rows, idx, shape)
    for sign in (-1, 1):
        lens = eye_grid(shape, sign, close=True)
        surface(lens, eyes_material)
        eyelashes(lens[0], sign, eyes_material)
    for s in (-1, 1):
        if idx not in (12, 13, 18):
            ear(s, w, mat)
        if idx in (6, 9):
            cord(GOLD, [(s * w, 120, 4), (s * (w + 2), 132, 7)], 1.1)
            jewel((w + 2) * s, 134, 7, 5.5)
            orb(gem if idx == 6 else "Ruby", (w + 2) * s, 140, 11, 3.8, 6, 3)
    if idx in beards:
        beard(rows)
    if idx not in (5, 12, 13, 18):
        locks(hair[idx])
    if idx == 10:
        royal_circlet()


def royal_circlet():
    """Edric's aged gold band, scalloped edge and lozenge settings."""

    def point(a, y, d=0):
        return ((48 + d) * sin(a), y, (52 + d) * cos(a))

    def arch(a):
        return ((1 + cos(8 * a)) / 2) ** 2

    angles = [tau * i / 160 for i in range(161)]
    # A continuous return over the rolled rim conceals the inside of
    # the circlet even from above. Each setting sits on a scallop.
    cross = [
        (83, -3, 0),
        (83, 0, 0),
        (82, 0.9, 0),
        (79, 0.7, 0),
        (75, 0.45, 0.3),
        (71, 1, 1),
        (70, 1.3, 1),
        (69, -3, 1),
        (83, -3, 0),
    ]
    surface(
        [[point(a, y - h * 6 * arch(a), d) for a in angles] for y, d, h in cross], BRASS
    )
    for y, h, d, r in [(82, 0, 1.1, 1.12), (79.5, 0, 1, 0.41), (71, 6, 1.5, 1.17)]:
        cord(GOLD, [point(a, y - h * arch(a), d) for a in angles], r, 6)
    for j in range(8):
        a = tau * j / 8
        scale = 1 if j == 0 else 0.68
        # The front finial is taller, with a second smaller stone above.
        for sign in (-1, 1):
            cord(
                GOLD,
                [
                    point(a + sign * u, 67 - h * scale, d)
                    for u, h, d in [
                        (0.36, -4, 1),
                        (0.23, -1, 1.4),
                        (0.16, 4, 1.8),
                        (0.085, 16, 2.8),
                        (0, 26, 4),
                    ]
                ],
                [1, 1.75, 2.1, 1.5, 0.5],
                7,
            )
            cord(
                BRASS,
                [
                    point(a + sign * u, 67 - h * scale, 2)
                    for u, h in [(0.33, -3), (0.20, 3), (0.23, 7), (0.26, 5), (0.23, 4)]
                ],
                [0.65, 1.6, 1.2, 0.86, 0.28],
                6,
            )
            for k in range(4):
                t = a + sign * (0.15 + 0.061 * k)
                cord(
                    GOLD,
                    [
                        point(t, 78, 1.1),
                        point(t + sign * 0.043, 75, 1.6),
                        point(t + sign * 0.064, 73.2, 1.2),
                    ],
                    [0.22, 0.98, 0.09],
                    5,
                )
        orb(GOLD, *point(a, 67 - 26 * scale, 4), 1.25, 1.6, 1.25, n=7)
        orb("Onyx", *point(a + tau / 16, 75, 1.1), 1.75, 1.75, 1.3, n=8)
        orb(GOLD, *point(a + tau / 16, 75, 2.2), 1.13, 1.13, 1, n=7)

        def lozenge(y, size, offset):
            def corner(k, r, d):
                u = k * pi / 4
                factor = 1 if k % 2 == 0 else 0.76
                return point(
                    a + size * r * factor * sin(u) / 49,
                    y + size * r * factor * 1.39 * cos(u),
                    offset + d,
                )

            for material, sections in [
                (BRASS, [(0.015, -3), (1.05, -2), (1.02, 0), (0.81, 0.35)]),
                (GOLD, [(1.02, 0), (0.94, 1.12), (0.81, 0.35)]),
                ("Ruby", [(0.84, 0.25), (0.68, 1.53), (0.37, 2.74), (0.01, 2.76)]),
            ]:
                surface(
                    [[corner(k, r, d) for k in range(8)] for r, d in sections],
                    material,
                    True,
                )

        lozenge(67, 8 * scale, 3.8)
        if j == 0:
            lozenge(50, 4.35, 4)
        else:
            orb(GOLD, *point(a, 57, 3.7), 1.85, 2.3, 1.7, n=8)


def royal_waves():
    """Sweep temple locks out from under the circlet into waves at the nape."""
    hair_rng = Random(5012)
    for sign in (-1, 1):
        for j in range(42):
            u = (j + 0.35) / 42
            a = 0.65 + 2.5 * u
            phase = hair_rng.uniform(-0.45, 0.45) + u * 18
            length = hair_rng.uniform(45, 69) + 21 * sin(u * 2.85)
            path = []
            for k in range(15):
                f = k / 14
                t = sin(f * pi / 2)
                b = a + 0.30 * sin(pi * f) + 0.085 * t * sin(9 * f + phase)
                r = 41 + 12 * sin(pi * f) ** 0.78 + 6 * t * sin(10 * f + phase)
                path.append(
                    (
                        sign * r * sin(b),
                        74 + length * f + 3 * t * cos(11 * f + phase),
                        -4 + (r + 6) * cos(b) - 6 * t,
                    )
                )
            strand(path, hair_rng.uniform(3.2, 6.6), 6, 2)
            for lane in (-1, 1):
                stray = [
                    (
                        x + sign * lane * 3.1 * sin(k * 0.78 + phase),
                        y + 2 * cos(k + phase),
                        z + lane * 4.8 * sin(k * 0.35 + phase),
                    )
                    for k, (x, y, z) in enumerate(path)
                ]
                strand(stray, hair_rng.uniform(0.52, 1.61), 4, 1)


def under_circlet(x, y, z):
    # Constrain the actual strip edges, including stray hairs, inside
    # the inner wall. Let them spring outward below the rolled hem.
    r = sqrt((x / 48) ** 2 + (z / 52) ** 2)
    if r < 0.91 or y > 105:
        return x, y, z
    limit = 0.91 + 0.025 * max(0, y - 83)
    scale = min(1, limit / r)
    return x * scale, y, z * scale


def strand(points, size, n=6, samples=3):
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
        size * min(1, 0.06 + t * 6) * (0.62 + 0.38 * sin(pi * t)) * (1 - t**3) + 0.06
        for t in (i / (len(path) - 1) for i in range(len(path)))
    ]
    groom(fiber_mat, path, widths, n)
    # A thin, uneven strand escapes each larger lock. Its direction is
    # stable across rebuilds and independent of the order of the clothes.
    if size > 2.65 and idx != 8:
        phase = points[0][0] * 2.37 + points[-1][1] * 1.43
        fly = []
        for i, p in enumerate(path):
            u = i / (len(path) - 1)
            w = size * (0.35 + 0.82 * sin(pi * u))
            offset = Vector(
                (cos(phase + u * 5), 0.44 * sin(u * 6 + phase), sin(phase + u * 4))
            )
            fly.append(p + offset * w)
        groom(fiber_mat, fly, [0.23 * w for w in widths], 4)


def plait(x, y, z, length, w, slant=0):
    # Build the three runs around a common curved centreline. Use
    # an inner cord as well so the crossover has thickness end-on.
    for j in range(3):
        path = []
        widths = []
        for i in range(76):
            t = i / 75
            a = (
                t * tau * (3.46 if idx == 1 else 2.28)
                + j * tau / 3
                + 0.21 * sin(11 * t)
            )
            if idx == 1:
                depth = min(1, t * 1.35)
                depth = sin(depth * pi * 0.5) ** 2.45
                sweep = -5 * sin(t * pi) + 2 * sin(t * 8)
                sweep -= 2 * sin(8) * t
            else:
                depth = sin(min(1, t * 1.25) * pi * 0.5) ** 1.45
                sweep = 2 * sin(pi * t)
            if fitting and y < 120:
                depth = sin(min(1, max(0, t - 0.15) * 1.58) * pi * 0.5) ** 2
            size = w * (1 - 0.41 * t + 0.056 * sin(17 * t + j))
            if fitting:
                size *= min(1, 0.08 + 5 * t)
            path.append(
                (
                    x + slant * t + sweep + size * sin(a),
                    y + t * length,
                    z
                    + (79 - z) * depth
                    + ((5 if y < 120 else 10) * sin(t * pi) if fitting else 0)
                    + size * 0.60 * sin(2 * a),
                )
            )
            widths.append(size * 0.81)
        cord(
            fitting.braid_core if fitting else fiber_mat,
            path,
            widths,
            8,
            (1774 * (0.125 + 0.25 * j), 399, 78, 376),
        )
        groom(fiber_mat, path, widths, 7)
        if (idx == 1 and not fitting) or (fitting and fitting.id in (19, 23)):
            # Fine, irregular filaments wrap over the plaited locks.
            for lane in range(8):
                guide = []
                for i, (px, py, pz) in enumerate(path):
                    b = lane * tau / 8 + 0.089 * i + 0.18 * sin(i * 0.68 + lane)
                    d = widths[i] * 1.12
                    guide.append(
                        (
                            px + d * cos(b),
                            py + 0.59 * sin(i * 0.29 + lane),
                            pz + d * sin(b),
                        )
                    )
                groom(fiber_mat, guide, [r * 0.126 for r in widths], 4)
        for k in (-1, 1):
            fine = []
            for i, (px, py, pz) in enumerate(path):
                q = i / 75
                d = widths[i]
                fine.append(
                    (
                        px + k * d * sin(21 * q + 0.7 * j),
                        py + 2 * sin(25 * q + k),
                        pz + 0.95 * d,
                    )
                )
            groom(fiber_mat, fine, [r * 0.16 for r in widths], 4)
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
            5,
        )


def jaw_hair(rows, length):
    # Follow the cheek to the sideburn with short, irregular roots.
    # Sample the finished head so the same stroke fits different jaws.
    brush = Random(8390 + idx)
    mid = len(rows[0]) // 2
    for side in (-1, 1):
        for j in range(89):
            a = brush.uniform(0.37, 1.30)
            h = 138 - 25 * sin(a) ** 2 + brush.uniform(-8, 5)
            col = mid + side * a * (mid - BACK) / (pi / 2)
            k = int(col)

            def on_skin(row):
                return Vector(row[k][:3]).lerp(Vector(row[k + 1][:3]), col - k)

            b = next(i for i, row in enumerate(rows) if row[k][1] > h)
            low, high = on_skin(rows[b - 1]), on_skin(rows[b])
            root = low.lerp(high, (h - low.y) / (high.y - low.y))
            normal = Vector((side * sin(a), 0, cos(a)))
            along = Vector((side * cos(a), 0, -sin(a)))
            phase = brush.uniform(0, tau)
            span = brush.uniform(8, 24) + (0.51 * length if j % 3 == 0 else 0)
            curve = []
            for n in range(8):
                t = n / 7
                lift = -0.38 + 2.8 * sin(t * pi / 2) + 1.4 * t * sin(phase + 6 * t)
                offset = 1.55 * sin(phase + 7 * t) * t - 0.18 * t * span
                curve.append(
                    root + normal * lift + along * offset + Vector((0, t * span, 0))
                )
            strand(curve, brush.uniform(0.2, 0.65), 4, 1)


def beard(rows):
    length = {2: 16, 5: 49, 8: 13, 10: 20, 13: 44}[idx]
    for j in range(-19, 20):
        u = j / 19
        t = abs(u)
        x = 33 * u
        h = 136 - 24 * t**2 + (3.4 * sin(j * 2.35))
        z = 43 - 28 * t**2
        end = 138 + length * (1 - t**2 * 0.63) + rng.uniform(-4, 4)
        strand(
            [
                (x * 0.88, h, z - 8),
                (x * 0.98, h + 6, z + 1),
                (x * 0.87 + 2.6 * sin(j * 3), mix(h, end, 0.63), z + 4 + 2 * cos(j)),
                (x * 0.73 + rng.uniform(-4, 4), end, z - 1),
            ],
            rng.uniform(3.2, 5.4),
            5,
        )
    for s in (-1, 1):
        for j in range(13):
            phase = sin(j * 2.4)
            t = j / 12
            strand(
                [
                    (s * (0.7 + 1.25 * phase), 124 + t * 4, 43),
                    (s * (8 + phase), 124 + t * 5, 43.8 + phase),
                    (s * (15 + phase), 129 + t * 7, 41 + phase),
                    (s * (22 + phase * 2), 135 + t * 13 + phase * 4, 37 + phase),
                ],
                0.78 + 0.36 * phase,
                5,
            )
    if idx in (2, 5, 8, 10, 13):
        # Break up the straight lower edge on short moustaches. Keep the
        # centre of the lip visible between the two outward sweeps.
        flyaways = Random(idx + 1209)
        for s in (-1, 1):
            for _ in range(24):
                t = flyaways.random()
                turn = flyaways.uniform(-2, 2)
                strand(
                    [
                        (s * flyaways.uniform(0, 4), 123 + 3 * t, 42),
                        (s * (5 + turn), 124 + 4.5 * t, 45.4 + turn * 0.6),
                        (s * (12 + turn), 126 + 5 * t, 44.1),
                        (s * (17 + turn), 132 + 5 * t, 42 + turn),
                        (s * (22 + turn * 2), 136 + 5 * t + turn, 37),
                    ],
                    flyaways.uniform(0.28, 0.67),
                    4,
                    1,
                )
    # Taper the whiskers around the mandibular angle into the sideburns.
    whiskers = Random(311 + idx)
    for sign in (-1, 1):
        for j in range(10):
            t = j / 9
            x = sign * (SHAPES[idx].width - 3 - 7 * t)
            z = 8 + 18 * t + whiskers.uniform(-1.6, 1.6)
            strand(
                [
                    (x * 0.92, 102 + t * 16, z - 4),
                    (x, 121 + t * 10 + whiskers.uniform(-5, 5), z),
                    (x * 0.92, 136 + t * 6, z + 3),
                    (
                        x * 0.74,
                        145 + t * length * 0.58 + whiskers.uniform(-4, 5),
                        z + 8,
                    ),
                ],
                2.3 + 1.4 * t,
                6,
            )
    # A layer of uneven whiskers fills the gap under the jaw and
    # softens the transition between the cheeks and the central beard.
    for j in range(102):
        u = whiskers.uniform(-1, 1)
        t = abs(u)
        x = 34 * u
        h = 137 - 24 * t**2 + whiskers.uniform(-6, 5)
        z = 44 - 28 * t**2 + whiskers.uniform(-2, 3)
        end = 140 + length * (1 - t * t * 0.64) + whiskers.uniform(-6, 7)
        drift = whiskers.uniform(-5, 5)
        strand(
            [
                (x * 0.87, h, z - 9),
                (x + drift, h + 7, z + 1),
                (x * 0.95, mix(h, end, 0.68), z + 6),
                (x * 0.87 - drift, end, z + 2),
            ],
            whiskers.uniform(0.63, 1.57),
            4,
            2,
        )
        if j % 2 == 0:
            strand(
                [
                    (x, h, z - 10),
                    (x, h + 7, z - 7),
                    (x * 0.9, mix(h, end, 0.66), z - 6),
                    (x * 0.79, end, z + 2),
                ],
                3.5,
                5,
                2,
            )
    for j in range(94):
        u = whiskers.uniform(-1, 1)
        x = 33 * u
        h = 137 - 18 * u * u + whiskers.uniform(-3, 3)
        z = 42 - 24 * u * u
        y = 140 + length * (1 - 0.64 * u * u) + whiskers.uniform(-6, 6)
        turn = whiskers.uniform(-1, 1)
        path = []
        for k in range(14):
            t = k / 13
            angle = j * 2.381 + 9 * t
            path.append(
                (
                    x * (1 - 0.29 * t) + sin(angle) * 2 + turn * t * 7,
                    mix(h, y, t),
                    z + 8 * sin(pi * t) + cos(angle) * 2,
                )
            )
        strand(path, whiskers.uniform(0.44, 1.14), 4, 1)
    jaw_hair(rows, length)
    if idx == 5:
        # Comb loose waves over the chin and gather the three uneven
        # sections into shorter braids beneath the jaw.
        for j in range(122):
            u = whiskers.uniform(-1, 1)
            phase = whiskers.uniform(0, tau)
            y0 = 136 - 15 * u**2 + whiskers.uniform(-1, 7)
            y1 = whiskers.uniform(174, 199) - 14 * u**2
            guide = []
            for k in range(15):
                t = k / 14
                wave = 12 * t + phase
                guide.append(
                    (
                        u * (32 + 5 * sin(pi * t) - 13 * t * t) + sin(wave) * 2.8 * t,
                        mix(y0, y1, t),
                        41
                        - 20 * u * u
                        + (11 + 7 * t) * sin(pi * t)
                        + t * 15
                        + cos(wave) * 2.6,
                    )
                )
            strand(guide, whiskers.uniform(0.42, 1.86), 4, 1)
        plait(0, 169, 47, 49, 7.4, 3)
        for s in (-1, 1):
            plait(s * 20, 154, 37, 39, 3.75, s * 8)
    if idx == 13:
        for s in (-1, 1):
            plait(s * 15, 151, 43, 64, 5.7, s * 23)


def framing_locks():
    """Short roots, broken curls and fine backlit filaments around the hairline."""
    r = Random(2781 + idx)
    archer = idx == 1
    part = 5 if archer else -3 if idx == 3 else -8
    for side in (-1, 1):
        # Grow fine, irregularly staggered locks directly from the temples
        # and frontal hairline rather than ending the cap in a straight rim.
        roots = Random(78311 + side + idx)
        for i in range(69):
            f = i / 68
            x = part + side * f * 6 + roots.uniform(-1.4, 1.4)
            y = 70.5 - 8.7 * f + roots.uniform(-1.5, 2.2)
            depth = 36.3 - 0.016 * x * x - f * 4.4
            curve = roots.uniform(-3.1, 3.8)
            path = [
                (x, y + 1.5, depth - 3),
                (x + side * 4.1, y + 0.9, depth + 1.4),
                (x + side * (9.6 + curve), y - 4.3, depth + 5.1),
                (side * 22 + curve, 69.8 - f * 5 + curve, 42 - 4 * f),
                (side * 32 + curve, 79 - f * 10, 34 - 4 * f),
                (side * 42, 89 + curve, 23 - 9 * f),
            ]
            strand(path, roots.uniform(0.29, 1.22), 5, 3)
        for i in range(32):
            u = i / 31
            lift = r.uniform(-1.5, 1.5) + 5.2 * u
            z = 42 + r.uniform(-1.5, 1.5)
            root = part + side * (i % 6) * 2.12 + r.uniform(-2.6, 2.6)
            path = [
                (root, 68 - lift, 27),
                (root + 4 * side, 65 - lift + 1.9 * sin(i), z - 6),
                (part + side * (13 + 4 * u), 65 - lift, z + 0.69),
                (side * 24, 70 - lift, z + 0.47),
                (side * 32, 77 - lift, z - 1.7),
                (side * 39, 86 - lift, 28.5),
                (side * 42, 94 - lift, 19.8),
            ]
            strand(path, r.uniform(0.3, 1.67), 4, 2)
        # Thin S curls break the temple silhouette where the paintings show
        # wisps of hair partly rolling over the cheekbone.
        for group in range(3):
            bend = 0.91 * group + 0.86 * side
            for lane in range(13):
                q = roots.uniform(-1.7, 1.7)
                phi = bend + roots.uniform(-0.15, 0.15)
                end = 50 + 10 * group + 6 * side + 2.8 * q
                path = [
                    (part + 4 * side, 71, 36),
                    (14 * side, 63, 41.5),
                    (24 * side, 66.4, 40),
                ]
                for n in range(24):
                    t = n / 23
                    oscillation = t * (9.6 if archer else 12) + phi
                    x = 26 + 2.2 * group + q + 8.5 * t + 4.3 * sin(oscillation)
                    z = 36 - 8 * t + 3.74 * cos(oscillation) + 0.61 * q
                    path.append((x * side, 71 + t * end + q, z))
                strand(path, roots.uniform(0.18, 0.89), 4, 2)
        for group in range(5):
            phi = r.uniform(0, tau)
            length = r.uniform(34, 66) + 5 * group
            for lane in range(7):
                drift = r.uniform(-1.7, 1.7)
                phi0 = phi + r.uniform(-0.2, 0.2)
                path = [
                    (part + side * 6, 66, 35),
                    (side * 19, 62 + drift, 42),
                    (side * 27, 70 + drift, 40.5),
                ]
                for j in range(18):
                    t = j / 17
                    amp = min(1, t * 4)
                    a = phi0 + t * (9.6 if archer else 13.35)
                    x = 30 + 2.7 * group + drift + t * (9 + 1.38 * group)
                    x += (3.4 + 0.84 * group) * sin(a) * amp
                    z = 39 - t * (14 + 1.23 * group) + 5 * amp * cos(a) - 1.65 * group
                    path.append((x * side, 75 + t * length + 1.5 * drift, z + drift))
                strand(path, r.uniform(0.17, 0.68), 4, 2)
        # Disrupt the straight comb lines across the part and over the nape.
        for i in range(43):
            az = r.uniform(0.02, 1.62)
            phase = r.uniform(0, tau)
            path = []
            for j in range(20):
                f = j / 19
                a = az + 0.091 * sin(phase + f * 9.5)
                radius = 46.7 + 4.1 * sin(phase + f * 10)
                t = 0.18 + (2.12 if archer else 1.65) * f
                x = side * radius * sin(t) * sin(a)
                z = -6 - (radius + 9) * sin(t) * cos(a)
                y = 100 - 56 * cos(t) + 3.14 * cos(phase + 7.8 * f)
                if archer:
                    x -= 24 * f**4
                else:
                    x += 6.7 * sin(phase + f * 12) * f**2
                path.append((x, y, z))
            if not archer:
                for j in range(1, 15):
                    f = j / 14
                    q = 11 * f + phase
                    path.append(
                        (
                            x + side * 8 * f + 6.1 * f * sin(q),
                            y + 97 * f,
                            z - 21 * f + 9 * f * cos(q),
                        )
                    )
            strand(path, r.uniform(0.28, 1.14), 4, 1)


def rowan_hair():
    """The long strands gather behind Rowan's ear into a loose plait."""
    waved = Random(161)
    for sign in (-1, 1):
        for j in range(32):
            f = j / 31
            q = waved.uniform(-4, 4)
            z = 36 - 72 * f
            rise = -9 * sin(f * pi)
            # Follow the convex cranium, peeling off the cheek just
            # over the ear, then sweep to the nape under the braid.
            path = [
                (3 + q + sign * (j % 3) * 3, 64 + rise + q, z - 5),
                (sign * 10 + q, 56 + rise + q, z),
                (sign * 26, 61 + rise + q, z + 1),
                (sign * (36 + 7 * sin(pi * f)), 76 + q, z - 2),
                (sign * (39 + 6 * sin(pi * f)) + q, 93 + q, z - 11),
                (sign * 44 + q, 106 + q, z - 21),
                (sign * 36 + q, 122 + q, z - 26),
                (sign * 20 + q, 133 + q, -30 + 13 * f),
                (-18 + q, 135 + q, -25 + 14 * f),
            ]
            # Keep the far ends of the part within the skull.
            path = [
                (x * (1 - 0.26 * f**3), y + 9 * f * f, zp + 17 * f * f)
                for x, y, zp in path
            ]
            strand(path, waved.uniform(2.5, 4.76), 7, 4)
            if j < 12:
                strand([(x, y - 3, zp + 3) for x, y, zp in path], 0.9, 5, 4)
        for j in range(16):
            q = waved.uniform(-5, 5)
            path = [
                (sign * 26, 69 + q, 31),
                (sign * 35 + q, 80 + q, 34),
                (sign * 43, 95 + q, 21 + q),
                (sign * 49 + q, 105 + q, 14),
                (sign * 48 + q, 120 + q, 7 + q),
                (sign * 53 + q, 133 + q, 6),
                (sign * 47 + q, 148 + q, 14 + q),
                (sign * 45 + q, 158 + q, 10),
            ]
            strand(path, waved.uniform(0.33, 1.3), 4, 4)
        for j in range(22):
            a = sign * 1.49 * j / 21
            path = []
            for k in range(15):
                f = k / 14
                t = 0.23 + 2.18 * f
                r = 46 + waved.uniform(-0.6, 0.6) + 3 * sin(7 * f + j)
                path.append(
                    (
                        r * sin(t) * sin(a) - 16 * f**4,
                        100 - 55 * cos(t),
                        -5 - (r + 8) * sin(t) * cos(a),
                    )
                )
            strand(path, waved.uniform(3, 5.6), 6, 2)
    # Give the loose ends a path from the nape into the braid.
    for j in range(34):
        a = j / 33
        q = waved.uniform(-5, 5)
        path = [
            (38 - 61 * a, 89, -36 + q),
            (29 - 54 * a, 113, -48 + q),
            (15 - 50 * a, 127 + q, -44 + q),
            (-19 - 21 * a, 137 + q, -32),
            (-39, 136 + q, -14),
            (-44, 142 + q, 4),
        ]
        strand(path, waved.uniform(1.6, 4.7), 6, 3)
    for sign in (-1, 1):
        for j in range(11):
            a = j / 11
            q = waved.uniform(-4, 4)
            path = [
                (q, 64, 28 - q),
                (sign * 16, 58 + q + a * 9, 39 - q),
                (sign * 34, 74 + q, 39 - 14 * a),
                (sign * 39, 84 + q, 32 - 9 * a),
                (sign * 49, 88 + q, 20 - 14 * a),
                (sign * 53, 100 + q, 22 - 14 * a),
                (sign * 56, 114 + q, 18 - 21 * a),
                (sign * 51, 131 + q, 22 - 23 * a),
            ]
            strand(path, waved.uniform(0.31, 1.22), 5, 3)
    # Spiral loose curls around the temple, then tuck them beneath
    # the plait. Keep the opposite side lighter above the quiver.
    curl = Random(72)
    for side in (-1, 1):
        for j in range(32 if side == -1 else 21):
            phase = side * 0.52 + (j // 8) * 1.5 + curl.uniform(-0.49, 0.49)
            guide = [(side * 9, 61, 32), (side * 27, 68, 34)]
            drift = curl.uniform(-2.2, 2.2)
            drop = curl.uniform(54, 81)
            for k in range(22):
                t = k / 21
                a = phase + t * 12
                guide.append(
                    (
                        side * (34 + 12 * t + drift + 5.8 * sin(a) * min(1, t * 3)),
                        76 + t * drop,
                        35 - 21 * t + 6 * cos(a) + drift,
                    )
                )
            strand(guide, curl.uniform(0.65, 2.2), 5, 1)
    plait(-40, 120, -11, 126, 9.1, 2)


def waves():
    """Part-to-tip guides so long hair flows in one direction over the nape."""
    rand = Random(1073 + idx)
    light = idx == 3
    part = -3 if light else -9
    for side in (-1, 1):
        for i in range(56):
            # Two staggered layers fan out over the back of the skull.
            u = (i + rand.uniform(-0.45, 0.45)) / 55
            a = u * 2.03
            phase = sin(a * 5) * 1.7 + 4 * side + rand.uniform(-0.88, 0.88)
            depth = rand.uniform(-2, 3) + 2.4 * (i % 2)
            guide = []
            for j in range(8):
                t = j / 7
                b = pi * (t * 0.53 - 0.03)
                az = a + 0.085 * sin(5 * t + phase) * (1 - t)
                r = 44 + depth + 1.5 * cos(4 * t + phase) * (1 - t)
                guide.append(
                    (
                        part * (1 - t) + side * r * sin(az) * sin(b),
                        100 - (r + 8) * cos(b),
                        -6
                        - (r + 8) * cos(az) * sin(b)
                        + 32 * (1 - t) ** 2 * (u - 0.27),
                    )
                )
            # Allow the tips to fan over the collar and mantle.
            length = rand.uniform(104, 158) if light else rand.uniform(78, 123)
            for j in range(1, 13):
                t = j / 12
                angle = t * (9 if light else 14) + phase
                curve = (5.7 if light else 6.8) * sin(min(1, t * 3.1) * pi / 2) ** 2
                r = 44 + depth + 22 * t * t + curve * sin(angle)
                guide.append(
                    (
                        side * (r * sin(a) + 5 * t * cos(angle * 0.65 + phase)),
                        100 + t * length,
                        -6 - (r + 8) * cos(a) - 25 * t + curve * sin(angle + 0.7),
                    )
                )
            strand(guide, rand.uniform(3.1, 5.7), 6, 2)
            if i % 2:
                strand(
                    [
                        (x + side * 3 * sin(j * 0.68 + phase), y - 2, z - 5)
                        for j, (x, y, z) in enumerate(guide)
                    ],
                    rand.uniform(0.42, 1.22),
                    4,
                    2,
                )
        # Sweep from the forehead, then behind the ear, keeping the cheek clear.
        for i in range(33):
            u = i / 32
            q = rand.uniform(-2.2, 2.2)
            peak = 54 + q - 6 * u
            guide = [
                (part + q, (68 if idx == 9 else 74) - 21 * u, 40 - 31 * u),
                (part + side * 9, peak + 7, 45 - 30 * u),
                (side * 24, peak + 11, 42 - 27 * u),
                (side * (34 + 7 * u + q), 74 - 9 * u, 33 - 21 * u),
                (side * (39 + 6 * u + q), 91 - 8 * u, 24 - 24 * u),
                (side * (43 + 6 * u), 105, 15 - 27 * u),
                (side * (41 + 5 * u + q), 121, -4 - 23 * u),
                (side * (46 + 4 * u), 140 + q, -8 - 29 * u),
                (side * 48, 163 + q, -21 - 30 * u),
            ]
            strand(guide, rand.uniform(2.4, 4.7) if i % 3 else 0.75, 6, 3)
        for i in range(22):
            strand(
                [
                    (
                        part + rand.uniform(-4, 4),
                        (68 if idx == 9 else 74) + rand.uniform(-3, 2),
                        35 + rand.uniform(-4, 7),
                    ),
                    (
                        part + side * 9,
                        67 + rand.uniform(-5, 5),
                        47 + rand.uniform(-5, 2),
                    ),
                    (side * 24, 69 + rand.uniform(-5, 6), 40 + rand.uniform(-4, 4)),
                    (side * 34, 78 + rand.uniform(-3, 6), 37 + rand.uniform(-3, 4)),
                    (side * 38, 96 + rand.uniform(-3, 8), 29 + rand.uniform(-5, 5)),
                    (side * (44 + 4 * sin(i)), 124 + 10 * cos(i), 19 + 8 * sin(i)),
                ],
                rand.uniform(0.38, 2.1),
                5,
                3,
            )
        # Cover the part with a soft sweep, breaking up the hairline.
        for i in range(22):
            p = i / 21
            jitter = rand.uniform(-2.8, 2.8)
            strand(
                [
                    (part - 6 * side, 55 + (7 if idx == 9 else 12) * p, 10 + 28 * p),
                    (part + 5 * side, 45 + 14 * p + jitter, 14 + 27 * p),
                    (part + 16 * side, 48 + 18 * p + jitter, 14 + 28 * p),
                    (26 * side, 55 + 14 * p + jitter, 14 + 27 * p),
                    (38 * side, 71 + 11 * p + jitter, 8 + 24 * p),
                    (44 * side, 95 + 12 * p, 4 + 20 * p),
                ],
                rand.uniform(1, 3),
                5,
                4,
            )
        # A few fine tendrils emerge at the temple on the side of the part.
        if side < 0:
            for i in range(4):
                offset = i * 0.83
                strand(
                    [
                        (part, 66, 34),
                        (side * 20, 64 + offset, 44),
                        (side * 32, 77 + offset, 39),
                        (side * (30 + offset), 91, 38),
                        (side * (34 + offset), 100, 39),
                        (side * (32 + offset), 111 + i, 39),
                        (side * (25 + offset), 124 + i * 1.6, 39 - 0.8 * i),
                    ],
                    0.23 + i * 0.055,
                    5,
                    4,
                )
        # Break up the apex of the part with a few off-centre flyaways.
        ruffle = Random(311 * idx + side)
        for k in range(24):
            phase = ruffle.uniform(0, tau)
            height = ruffle.uniform(-2, 4)
            depth = ruffle.uniform(1, 9)
            tendril = []
            for j in range(19):
                t = j / 18
                tendril.append(
                    (
                        part * (1 - t)
                        + side * (3 + 39 * sin(t * 1.8) + 2.3 * sin(8 * t + phase)),
                        69
                        - 18 * sin(pi * t)
                        + t**2 * 43
                        + height
                        + sin(t * 12 + phase),
                        33 + depth + 2 * sin(6 * t + phase) - 22 * t**2,
                    )
                )
            strand(tendril, ruffle.uniform(0.25, 1.08), 4, 1)
        # Fine locks comb back over the ear. Offset the root and tip
        # of each wave to avoid a straight cut against the mantle.
        winds = Random(9337 + side + idx)
        for group in range(5):
            phase = side * 0.52 + group * 1.41
            length = ([102, 68, 82, 107, 94] if light else [59, 54, 69, 64, 78])[
                group
            ] + 5 * side
            for lock in range(9):
                f = lock / 8
                radius = winds.uniform(0.45, 1.95) if lock < 6 else 0.39
                drift = winds.uniform(-2.2, 2.2)
                start = winds.uniform(-1, 1)
                guide = [(part + side * 7, 60 + group, 38), (side * 22, 61 + f * 7, 42)]
                for j in range(26):
                    t = j / 25
                    q = phase + t * (11 if light else 14) + 0.63 * f
                    reach = t * (length + drift * 4)
                    x = (
                        30
                        + 12 * sin(min(1, t * 3.1) * pi / 2)
                        + group * 1.1
                        + (4.6 * sin(q) + drift + f * 4) * min(1, t * 7)
                        + (4 + group * 1.5) * t**2
                    )
                    z = (
                        38
                        - (8 + group * 3.3) * sin(pi * t / 2)
                        + 4.7 * cos(q) * min(1, t * 7)
                        + f * 3
                    )
                    guide.append(
                        (
                            side * (x + start * sin(20 * t)),
                            72 + reach,
                            z + drift + 2 * sin(12 * t + f),
                        )
                    )
                strand(guide, radius, 5, 1)
        # Loose waves at the temple frame the face and catch the rim light.
        for i in range(14):
            phase = i / 14 * 2.9 - 0.8 + sin(i) * 0.38
            path = [(side * 26, 68, 31), (side * 34, 77, 32)]
            for j in range(18):
                t = j / 17
                a = (11 if light else 15) * t + phase + side * 0.7
                path.append(
                    (
                        side
                        * (35 + i * 0.65 + 6 * sin(a) + (19 if light else 12) * t**2),
                        82 + t * ((81 if light else 68) + 20 * cos(i)),
                        30 + 5 * cos(a) - 0.82 * i - 16 * t**3,
                    )
                )
            strand(path, rand.uniform(0.4, 2.5), 5, 2)


def locks(tex):
    # A fitted cap supports arcs from the parting, loose side locks,
    # braids and flyaways. Seraph's hair begins under her helmet.
    short = idx == 8
    curly = idx in (2, 4, 6)
    long = idx == 11
    if idx != 11:
        rows = []
        for i in range(16):
            t = i / 15
            row = []
            for j in range(48):
                a = tau * j / 48
                u, v = sin(a), cos(a)
                length = 1.75 - 0.62 * v - 0.12 * max(v, 0) ** 3
                if short:
                    length -= 0.14 - 0.045 * sin(11 * a)
                if idx in (3, 9):
                    length -= 0.15 * max(v, 0) ** 2
                if idx == 1:
                    length -= 0.16 + 0.035 * sin(8 * a)
                r = sin(length * t)
                row.append(
                    (
                        44 * u * r,
                        100 - 53 * cos(t * length),
                        -5 + (53 if short and v < 0 else 51) * v * r,
                        tex[0] + tex[2] * sin(4 * a),
                        tex[1] + tex[3] * (2 * t - 1),
                    )
                )
            rows.append(row)
        surface(rows, LOCK, True)
    if idx == 11:
        # Long honey-blond waves break over the front edge of the white
        # mantle. Sweep away from the pin on her staff side.
        waves_rng = Random(708)
        for sign in (-1, 1):
            for j in range(28):
                f = j / 27
                wave = waves_rng.uniform(-4, 4)
                pin = 7 if sign > 0 else 0
                end = waves_rng.uniform(267, 315) - 21 * f
                strand(
                    [
                        (sign * 33, 126, 6 + f * 10),
                        (sign * (36 + wave), 145, 14 + f * 7),
                        (sign * (42 + wave + 4 * f), 159, 24 + f * 14),
                        (sign * (48 + 8 * f), 166 + wave, 51 + f * 14),
                        (sign * (57 + f * 11 + pin + wave), 180 + wave, 64 + f * 9),
                        (sign * (62 + f * 12 + pin - wave), 201 + wave, 73 + f * 8),
                        (sign * (54 + f * 18 + pin + wave), 220 + wave, 79 - 6 * f),
                        (
                            sign * (53 + f * 16 + pin + 7 * cos(5 * f)),
                            219 + 0.46 * (end - 219),
                            84 - 7 * f + wave,
                        ),
                        (
                            sign * (62 + f * 12 + pin + wave),
                            219 + 0.76 * (end - 219),
                            72 - 10 * f,
                        ),
                        (sign * (56 + f * 19 + pin - 2 * wave), end, 65 - 13 * f),
                    ],
                    waves_rng.uniform(0.5, 3.8),
                    6,
                    3,
                )
        # Vary the length and phase of the locks at the nape, fanning
        # them out from under the helmet onto the pleated mantle.
        for j in range(57):
            u = j / 28 - 1
            q = waves_rng.uniform(-4, 4)
            end = 292 - 44 * abs(u) + waves_rng.uniform(-18, 20)
            p = 9 * u + q * 0.17
            strand(
                [
                    (30 * u, 124, -32 + 10 * u * u),
                    (36 * u + q, 149, -47 + 11 * u * u),
                    (46 * u, 166 + q, -67 + 14 * u * u),
                    (53 * u + q, 187 + q, -88 + 10 * u * u),
                    (54 * u + 7 * cos(p), 207 + q, -90 + 9 * u * u + q),
                    (
                        55 * u + 8 * sin(p),
                        212 + 0.33 * (end - 212),
                        -91 + 6 * u * u - 4 * cos(p),
                    ),
                    (
                        53 * u - 7 * cos(p),
                        212 + 0.71 * (end - 212),
                        -94 + 5 * u * u + q,
                    ),
                    (65 * u + 9 * cos(p + 1), end, -92 + 4 * u * u + q),
                ],
                waves_rng.uniform(1.3, 5.6),
                6,
                3,
            )
    if idx == 10:
        royal_waves()
        return
    if idx in (1, 3, 9):
        framing_locks()
    if idx == 1:
        rowan_hair()
        return
    if idx in (3, 9):
        waves()
        return
    if short:
        # Close curls stay above Darius's ears.
        # A second staggered layer of small curls softens the cap silhouette.
        small = Random(91)
        for j in range(725):
            a = j * 2.4 + small.uniform(-0.13, 0.13)
            angle = min(1.0, sqrt((j + 0.25) / 725) + small.uniform(-0.027, 0.027)) * (
                1.64 - 0.72 * cos(a) + 0.045 * sin(17 * a)
            )
            x = 44 * sin(angle) * sin(a)
            y = 99 - 55 * cos(angle)
            z = -5 + 52 * sin(angle) * cos(a)
            size = small.uniform(2.8, 4.86)
            orb(LOCK, x, y, z, size, size * 0.89, size, tex, 5)
        for j in range(450):
            a = j * 2.4 + rng.uniform(-0.045, 0.045)
            angle = min(1.0, sqrt((j + 0.25) / 450) + small.uniform(-0.038, 0.038)) * (
                1.62 - 0.72 * cos(a) + 0.071 * sin(14 * a)
            )
            x = 44 * sin(angle) * sin(a)
            y = 99 - 55 * cos(angle)
            z = -5 + 52 * sin(angle) * cos(a)
            size = rng.uniform(2.95, 5.5)
            orb(LOCK, x, y, z, size, size * 0.84, size * 0.95, tex, 6)
            # Wind the coils around the local scalp normal. Vary pitch,
            # diameter and elevation to break up parallel rows at the nape.
            center = Vector((x, y, z))
            axis = Vector((x / 44**2, (y - 99) / 55**2, (z + 5) / 52**2)).normalized()
            tangent = Vector((cos(a), 0, -sin(a)))
            other = axis.cross(tangent).normalized()
            twist = small.uniform(0, tau)
            pitch = small.uniform(0.74, 1.14)
            arc = []
            for k in range(13):
                phi = twist + k * pitch
                radius = size * (0.78 + 0.25 * sin(2 * phi + twist))
                pt = (
                    center
                    + axis * (0.6 + 0.94 * size * sin(k * pi / 12))
                    + radius * (sin(phi) * tangent + cos(phi) * other)
                )
                arc.append(tuple(pt))
            strand(arc, small.uniform(0.6, 1.4), 4, 1)
        return
    if idx == 4:
        taper = Random(8924)
        for i in range(85):
            a = (i / 84 - 0.5) * 3.95
            start = 115 - 11 * abs(a)
            phase = i * 2.15
            length = taper.uniform(22, 39)
            path = []
            for j in range(10):
                u = j / 9
                r = 46 + 3 * sin(9 * u + phase) - 14 * u**2
                path.append(
                    (
                        r * sin(a) + 2.5 * cos(9 * u + phase),
                        start + length * u,
                        -6 - (r + 4) * cos(a),
                    )
                )
            strand(path, taper.uniform(0.9, 3.8), 5, 2)
        # Short irregular corkscrews grow forward from the crown and curl back.
        curls = Random(384)
        for j in range(131):
            a = (j / 130 - 0.5) * 3.95
            start = curls.uniform(0.19, 1.02)
            extent = 1.32 - 0.22 * cos(a) + curls.uniform(-0.11, 0.16)
            phase = curls.uniform(0, tau)
            path = []
            for step in range(15):
                t = step / 14
                roll = phase + t * 11.6
                b = mix(start * 0.7, extent, t) + 0.09 * cos(roll)
                r = 45 + 6 * sin(roll)
                path.append(
                    (
                        r * sin(a) * sin(b) + 4 * cos(roll),
                        100 - (54 + 6 * sin(roll)) * cos(b),
                        -5 + (r + 8) * cos(a) * sin(b) + 6 * cos(roll),
                    )
                )
            strand(path, curls.uniform(1.7, 3.8), 5, 2)
        for j in range(31):
            x = curls.uniform(-32, 32)
            y = curls.uniform(65, 79)
            z = 45 - 0.013 * x * x
            turn = 1 if j % 2 == 0 else -1
            r = curls.uniform(4.5, 8)
            path = [(x, 57, z - 15)]
            for k in range(16):
                a = k / 15 * pi * 1.58
                path.append(
                    (x + turn * r * sin(a), y - r * cos(a), z - 4 + 4 * sin(1.3 * a))
                )
            strand(path, curls.uniform(0.6, 2.1), 5, 2)
    if idx not in (4, 11):
        parting = -16 if idx == 6 else 0
        # Combed sections sweep from the part over the temples. Finn's
        # shorter fringe breaks across his forehead instead.
        for s in (-1, 1):
            for j in range(18):
                t = j / 17
                bias = parting * (1 - t)
                x = s * (38 + 7 * sin(4 * t) + rng.uniform(-4, 4))
                y = 57 + t * 11 + rng.uniform(-4, 4)
                z = 33 - 59 * t
                guide = [
                    (bias, y + 5, z - 6),
                    (s * 15 + bias * 0.63, y + rng.uniform(-3, 4), z + 1),
                    (s * 30, y + rng.uniform(5, 15), z + 1),
                    (x, y + 21, z - 4),
                    (x + s * 3, y + 43, z - 9),
                    (x + s * 2, y + 59, z - 16),
                ]
                if idx == 17:
                    # Sweep the crown back, breaking up the silhouette in curls.
                    guide = [
                        (s * 2 - 7, 68 + 5 * sin(j), z + 3),
                        (s * 9 - 5, y + 2, z + 6),
                        (s * 23 - 5, y - 2 + 3 * sin(j), z + 4),
                        (x, y + 6, z - 3),
                        (x + s * 7, y + 16, z - 10),
                        (x + s * 3, y + 22, z - 18),
                        (x + s * 10, y + 30, z - 24),
                    ]
                strand(guide, rng.uniform(4.4, 7.1), 7)
                if j < 9:
                    strand([(px, py - 4, pz + 4) for px, py, pz in guide], 1.2, 4)
    for i in range(39):
        a = (i / 38 - 0.5) * 3.94
        s = -1 if a < 0 else 1
        length = {2: 92, 4: 57, 6: 77, 11: 85, 17: 69}[idx] * rng.uniform(0.8, 1.2)
        start = 140 if idx == 11 else 54 + 8 * abs(a)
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
        if idx == 4:
            path = [
                (x * 0.88, y, z + 12 * t)
                for t, (x, y, z) in zip((i / 11 for i in range(12)), path)
            ]
        strand(path, rng.uniform(5.1, 7.9), 6, 2)
        # Loose, fine outer strands interrupt the highlights on the broad locks.
        for phase in (0, pi):
            outer = []
            for j, (px, py, pz) in enumerate(path):
                t = j / 11
                offset = (3.4 + 3.1 * sin(pi * t)) * (1 - t**4)
                wind = 3 * sin(6 * t + phase + i * 2.7)
                outer.append(
                    (
                        px + sin(a) * offset + wind,
                        py + wind,
                        pz - cos(a) * offset + wind,
                    )
                )
            strand(
                outer,
                1.2 if phase else 1.75,
                4,
                1,
            )
    if idx == 17:
        for i in range(12):
            q = i / 11
            strand(
                [
                    (-12, 73, 36 - q * 21),
                    (-5, 58 + 4 * cos(i), 39 - q * 25),
                    (7 + q * 7, 53 + 4 * sin(i), 39 - q * 30),
                    (21, 59 - 6 * q, 36 - q * 25),
                    (30, 62 + 4 * sin(i), 34 - q * 24),
                    (36 + q * 8, 59 + 5 * q, 29 - q * 24),
                ],
                1.4 + 3 * q,
                6,
            )
        for sign in (-1, 1):
            for i in range(16):
                p = i / 15
                x = sign * (34 + 7 * p)
                z = 24 - 54 * p
                jitter = rng.uniform(-6, 6)
                strand(
                    [
                        (x, 69 + jitter, z),
                        (x + sign * 6, 84, z + 4),
                        (x + sign * 2, 93 + jitter, z - 3),
                        (x + sign * 5, 98 + jitter, z - 8),
                        (x + sign * 6, 108 + jitter, z - 16),
                        (x + sign * 11, 101 + jitter, z - 22),
                    ],
                    rng.uniform(2.4, 4.2),
                )
    if idx not in (4, 11):
        # Overlap the cap all the way from forehead to nape.
        crown = Random(625 + idx)
        for j in range(47):
            q = j / 46
            side = (-1) ** j
            angle = q * 2.85 - 1.11
            start = parting if idx != 4 else 12
            path = []
            for k in range(11):
                t = k / 10
                a = angle + t * 0.39 + 0.06 * sin(t * 7 + j)
                b = t * 1.72
                x = start * (1 - t) + side * 46 * sin(b)
                y = 100 - (56 + 3 * sin(j)) * cos(b) * cos(a)
                z = -5 - (55 + 3 * cos(j)) * cos(b) * sin(a)
                path.append((x, y, z))
            strand(path, crown.uniform(2.4, 4.7), 6, 2)
    if idx in (2, 6, 17):
        # Break the straight cap edge with offset roots and wisps that
        # sweep away from the brows. Follow each character's parting.
        stray = Random(892 + idx)
        for side in (-1, 1):
            for i in range(21):
                u = i / 21
                d = side
                q = stray.uniform(-3, 3)
                bias = parting + q * 2
                fall = 9 if idx == 17 else 25 if idx in (2, 6) else 42
                guide = [
                    (bias, 71 + q, 32 - 9 * u),
                    (bias + d * 10, 58 + q + u * 7, 38 - 11 * u),
                    (d * 24, 61 + q + u * 12, 36 - 7 * u),
                    (d * 34, 74 + q + u * 5, 32 - 6 * u),
                    (d * (41 + q), 84 + u * 12, 20 + q),
                    (d * (43 + 6 * u + q), 92 + fall * u, 16 + q - 16 * u),
                ]
                if idx in (2, 6):
                    guide[2:] = [
                        (x + 5 * sin(q + j * 2.7), y, z + 6 * cos(q + j * 2.7))
                        for j, (x, y, z) in enumerate(guide[2:])
                    ]
                strand(guide, stray.uniform(0.38, 1.42), 5, 4)
    if idx in (4, 17):
        # Taper the crop over the occipital bone and cover the exposed
        # dark band on the nape, staying clear of the collar.
        crop = Random(170 + idx)
        for j in range(49):
            a = (j / 48 - 0.5) * 2.19
            length = 76 - 19 * abs(a) + crop.uniform(-8, 7)
            path = []
            for k in range(15):
                t = k / 14
                sway = j * 2.39 + t * (11 if idx == 4 else 6)
                radius = 42 + (6 if idx == 4 else 12) * sin(pi * t) + 3.6 * sin(sway)
                path.append(
                    (
                        radius * sin(a) + 3 * cos(sway),
                        65 + length * t,
                        -6 - radius * cos(a) + 6 * t**3,
                    )
                )
            strand(path, crop.uniform(2.4, 4.35), 5, 1)
    if idx == 17:
        # Loose, flame-shaped waves lift from a broken part. Their tips
        # face away from the head, clear of the circlet and quiver.
        flame = Random(1706)
        for j in range(52):
            sign = 1 if j % 2 else -1
            q = j / 52
            wave = flame.uniform(-7, 7)
            z = 36 - q * 63
            path = [
                (-7 + wave, 68 + wave, z - 4),
                (sign * 5 + wave, 54 + wave, z + 5),
                (sign * 19 + wave, 47 + wave, z + 4),
                (sign * (33 + wave), 51 - wave, z - 6),
                (sign * (41 + wave), 55 + wave, z - 9),
                (sign * (46 + wave), 48 + wave + 14 * q, z - 16),
                (sign * (43 + wave), 40 + wave + 23 * q, z - 24),
            ]
            strand(path, flame.uniform(0.58, 2.94), 5, 4)
    if idx in (2, 4, 6, 11):
        for s in (-1, 1):
            for i in range(13):
                length = {2: 80, 4: 33, 6: 98, 11: 90}[idx] * rng.uniform(0.67, 1.17)
                start = 148 if idx == 11 else 72
                guide = []
                for j in range(12):
                    t = j / 11
                    a = t * (12 if curly else 9) + i * (2.4 if curly else 0.43)
                    flow = t * t * (length * 0.33 if long else 5)
                    x = s * (36 + sin(a) * (4 + t * 4) + i * 0.93 + flow)
                    y = start + t * length
                    z = 24 + cos(a) * 4 - i * 2 + t * (9 if long else -3)
                    guide.append((x, y, z))
                strand(
                    guide,
                    1 if i % 3 == 0 else rng.uniform(1.7, 3.8),
                    5,
                    4 if curly else 2,
                )
    if idx in (2, 6):
        # Spring curls interrupt the swept-back profile.
        wave = Random(184 + idx)
        for i in range(36):
            sign = 1 if i % 2 else -1
            a = wave.uniform(-1.04, 0.85 if idx == 6 else 1.02)
            length = wave.uniform(41, 81)
            path = []
            for j in range(25):
                t = j / 24
                angle = tau * t * (1.9 + i % 3 * 0.57) + i
                width = 38 + 13 * sin(pi * t * 0.8) + 5 * cos(angle)
                path.append(
                    (
                        sign * width * cos(a),
                        61 + t * length + 3 * sin(angle),
                        width * sin(a) - 6 + 5 * sin(angle),
                    )
                )
            strand(path, wave.uniform(0.55, 2.17), 5, 1)
    if idx == 6:
        # Tight spirals at the temple taper into separate tendrils.
        ringlets = Random(6391)
        for side in (-1, 1):
            for i in range(32):
                u = i / 31
                turn = ringlets.uniform(-0.7, 0.7)
                height = ringlets.uniform(62, 93) if i < 6 else ringlets.uniform(29, 58)
                path = []
                for j in range(33):
                    f = j / 32
                    theta = turn + f * height * 0.22 + u * 7
                    rad = 4.2 + 1.35 * sin(5 * f + turn)
                    x = 30 + 17 * u + 13 * sin(f * 2.1) + rad * sin(theta)
                    path.append(
                        (
                            x * side,
                            72 + height * f + 6 * sin(3 * u),
                            33 - 42 * u + rad * cos(theta) - 9 * f,
                        )
                    )
                strand(path, ringlets.uniform(0.63, 1.52), 5, 1)
    if idx == 6:
        # Imani's gathered curls cover a low, off-centre chignon.
        orb(LOCK, -21, 118, -45, 35, 34, 32, tex, 20)
        for i in range(26):
            a = i * tau / 26 + 0.054 * sin(i * 3.1)
            strand(
                [
                    (-24, 98, -42),
                    (-21 + 34 * sin(a), 114, -46 + 34 * cos(a)),
                    (-22 + 35 * sin(a + 0.5), 134, -46 + 34 * cos(a + 0.5)),
                    (-22 + 24 * sin(a + 0.9), 149, -46 + 26 * cos(a + 0.9)),
                    (-22 + 13 * sin(a + 1.3), 157, -46 + 14 * cos(a + 1.3)),
                    (-22, 158, -44),
                ],
                6,
                6,
            )

        # Shorter twists turn back into the knot instead of following
        # the same broad curve all the way around it.
        twist = Random(6008)
        for i in range(56):
            a = tau * i / 56
            start = twist.uniform(-0.45, 0.38)
            span = twist.uniform(1.33, 2.01)
            phase = twist.uniform(0, tau)
            path = []
            for j in range(20):
                f = j / 19
                loop = phase + 12 * f
                lat = start + span * f
                lon = a + 0.53 * f + 0.126 * sin(loop)
                r = 31 + 12 * sin(pi * f) + 4.7 * cos(loop)
                path.append(
                    (
                        -21 + r * cos(lat) * sin(lon),
                        122 + 0.9 * r * sin(lat) + 2 * sin(loop),
                        -46 + r * cos(lat) * cos(lon),
                    )
                )
            strand(path, twist.uniform(0.45, 2.6), 5, 1)


def dread_head():
    """Cracked orbital ridges surround deep sockets and a separate jaw."""
    bone = painted_material("BoneDread", VISAGE, surfaces.bone())
    enamel = painted_material("EnamelDread", VISAGE, surfaces.bone(True))
    tile = (887, 443, 885, 441)
    loft(
        bone,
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
        tile,
        40,
    )
    orb(DARK, 0, 131, 32, 21, 10, 12)
    # Keystone between the arched brows.
    loft(
        bone,
        [(78, 4, 3, 0, 45), (83, 8, 4, 0, 45), (90, 6, 6, 0, 45), (96, 2, 2, 0, 47)],
        tile,
        14,
    )
    loft(
        bone,
        [
            (133, 15, 12, 0, 31),
            (141, 21, 13, 0, 34),
            (148, 24, 13, 0, 37),
            (153, 19, 10, 0, 37),
            (155, 10, 9, 0, 32),
        ],
        tile,
    )
    for s in (-1, 1):

        def ridge(path, r, s=s):
            # Curved bony ridges with slight left/right differences and
            # tapered transitions into the maxilla and the mandible.
            points = list(map(Vector, path))
            centre = []
            radii = []
            for j, (p, q) in enumerate(itertools.pairwise(points)):
                a = points[max(0, j - 1)]
                d = points[min(j + 2, len(points) - 1)]
                for i in range(5):
                    t = i / 5
                    x, y, z = (
                        p.lerp(q, t)
                        + t
                        * (1 - t)
                        * ((2 * p - a - q) * (1 - t) + (2 * q - d - p) * t)
                        * 0.5
                    )
                    centre.append(
                        (s * x, y + s * 0.43 * sin(x * 0.59), z + 0.21 * cos(y * 0.81))
                    )
                    radii.append(
                        mix(r[j], r[j + 1], t) * (1 + 0.058 * sin(y * 1.6 + x))
                    )
            centre.append((s * q.x, q.y, q.z))
            radii.append(r[-1])
            cord(bone, centre, radii, 12, (850 + 25 * s, 415 + 10 * s, 815, 406))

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
        # Recessed embers deep in the two sockets. A dark inner rim leaves
        # only a small, broken point of light from the side.
        cord(
            "Cinder",
            [(s * 14.1, 99.4, 39.2), (s * 16.4, 98.8, 39.86), (s * 19.2, 98.1, 39.32)],
            [0.07, 0.78, 0.09],
            6,
        )
        orb("Ember", s * 16.4, 98.8, 40.31, 0.5, 0.49, 0.22, n=7)
        ridge(
            [
                (0, 86, 45),
                (5, 90, 45),
                (15, 86, 44),
                (25, 84, 38),
                (33, 89, 27),
                (35, 99, 21),
            ],
            [4, 6, 5.2, 5, 4.5, 1],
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
        )
        for i in range(5):
            x = s * (2.25 + i * 4.15)
            z = 47 - 0.027 * x * x
            h = 129 + i * 0.72 + (i == 2) * 2 + sin(i * 3.2 + s) * 0.71
            for y0, y1 in [
                (121 + i, h - 1.9 * (s == 1 and i == 1)),
                (140 + i * 0.1, h + 1.6),
            ]:
                upper = y0 < y1
                sections = [
                    (y0, 2.2, 2.9, x, z - 2),
                    (mix(y0, y1, 0.5), 2, 2.7, x, z),
                    (
                        y1,
                        1.5 if i != 2 else 0.6,
                        1.5,
                        x + s * 0.35 + sin(x) * 0.21,
                        z + 0.6,
                    ),
                    (y1 + (0.1 if upper else -0.1), 0.1, 0.1, x, z + 0.6),
                ]
                loft(
                    enamel,
                    sections if upper else sections[::-1],
                    (887, 443, 881, 441 if upper else -441),
                    10,
                )
        # Recessed fractures from the orbit to the zygomatic arch.
        for line in [
            [(13, 85, 49), (15, 88, 48), (19, 86, 47), (21, 88, 45)],
            [(23, 107, 39), (21, 110, 43), (24, 111, 43), (21, 113, 42)],
            [(4, 143, 47), (8, 145, 49), (7, 149, 50), (11, 151, 47)],
        ]:
            cord(DARK, [(s * x, y, z) for x, y, z in line], [0.06, 0.61, 0.44, 0.09], 5)
        # The split veil follows the jaw before tearing away at the collar.
        for k in range(3):
            strip = []
            for j in range(21):
                t = j / 20
                row = []
                for l in range(13):
                    u = l / 12
                    a = (k + u) * 0.67 + 0.11 * sin(4 * t + k)
                    ripple = 3.9 * sin(10 * a + 2 * t) + 2.2 * sin(17 * a + 3 * t)
                    ripple += 1.12 * sin(42 * a - 7 * t) * t
                    r = 42 + 7 * t + 21 * t * t + ripple
                    x = s * (r * sin(a + 0.79) + 3 * sin(6 * t + k) * t)
                    y = (
                        64
                        + 158 * t
                        + t**4 * (13 * sin(17 * a) + 8 * cos(39 * a) + 6 * sin(8 * a))
                    )
                    z = r * cos(a + 0.79) + t * t * 21 + 5.3 * sin(7 * t + 2 * a) * t
                    row.append((x, y, z, 1774 * u, 887 * t))
                strip.append(row)
            surface(strip, shroud)
            if k == 0:
                cord(shroud, [p[0][:3] for p in strip], 1.9, 6, tile)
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
        inlaid = [
            [pt + (1774 * k / 8, 887 * j / 12) for k, pt in enumerate(line)]
            for j, line in enumerate(rows)
        ]
        surface(inlaid, steel, True)
        for k in [0, 4]:
            cord(IRON, [row[k] for row in rows], 0.85)
        y = 5 + 15 * (i % 2) + 4.5 * sin(3 * a)
        # Dark triangular recesses, narrow inset ember channels and fluted backs.
        for sign in (-1, 1):
            channel = [
                band(a + sign * dx, h, r)
                for dx, h, r in [
                    (0.007, 67, 55),
                    (0.105, 61, 55),
                    (0.126, 56, 55),
                    (0.155, 59, 54),
                ]
            ]
            cord("Onyx", channel, [1.27, 1.51, 1.02, 0.12], 5)
            cord("Cinder", channel, [0.25, 0.43, 0.29, 0.07], 4)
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
    # Dusty folds bridge the back of the crown and the torn cloak.
    rows = []
    for j in range(34):
        t = j / 33
        row = []
        for i in range(97):
            a = tau * i / 96
            fold = sin(9 * a + 4 * t) + 0.43 * sin(19 * a - 6 * t)
            spread = sin(min(1, t * 1.14) * pi / 2) ** 1.27
            radius = 33 + 93 * spread + 7 * fold * t
            x = radius * sin(a)
            y = 99 + 162 * t + 5 * fold * t + 19 * sin(15 * a) * t**5
            z = (
                (35 + 30 * spread + 6 * fold) * cos(a)
                - 13
                - 19 * t
                + 19 * max(0, -cos(a)) * (1 - t)
            )
            row.append((x, y, z, 1774 * i / 96, 887 * t))
        rows.append(row)
    surface(rows, shroud)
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
                (x + u * 7, y - u * 12, z + d, 1774 * t, 443 + 420 * u)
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
    surface(rows, steel)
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
                        1774 * j / 30,
                        887 * (v + 3) / 57,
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
        surface(rows[::-1] if s < 0 else rows, pauldron)
        cord("Onyx", [row[3][:3] for row in rows], 2)
        cord(IRON, [row[4][:3] for row in rows], 0.8)
        # Ragged saw-toothed lower lip and individually chased plates.
        for j in range(0, 30, 3):
            a = tau * j / 30
            q, c = sin(a), cos(a)
            if q >= -0.5:
                start = rows[j][3][:3]
                end = (
                    start[0] + s * (5 + 14 * q),
                    start[1] + 13 + 7 * sin(6 * a + i),
                    start[2] + c * 12,
                )
                tip = tuple(mix(x, y, 0.45) for x, y in zip(start, end))
                cord("Onyx", [start, tip, end], [7.6, 4.68, 0.07], 5)
                cord(
                    IRON,
                    [(x, y, z + 1) for x, y, z in (start, tip, end)],
                    [0.54, 0.71, 0.01],
                    4,
                )
                orb("Onyx", *rows[j][2][:3], 2.96, 2.96, 2.96, n=6)
                fracture = []
                for l in range(5):
                    b, c1 = rows[j][1], rows[j][2]
                    f = l / 4
                    x, y, z = (mix(p, r, f) for p, r in zip(b[:3], c1[:3]))
                    fracture.append(
                        (x + s * (q * 2 + 2.6 * sin(i + j + l * 2.7)), y, z + 2 * c)
                    )
                cord("Cinder", fracture, [0.07, 0.51, 0.76, 0.41, 0.06], 4)
    for x, y, z, dx, dy in [
        (83, 176, 29, 15, -72),
        (113, 181, -4, 49, -106),
        (132, 201, 23, 63, -49),
        (145, 235, 21, 46, -26),
        (93, 193, 51, -8, -56),
        (135, 181, -26, 28, -91),
        (121, 186, -48, 36, -46),
        (88, 178, -32, 2, -64),
    ]:
        pauldron_spur((s * x, y, z), (s * dx, dy, 12))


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
                            887 + 887 * u,
                            887 * t,
                        )
                    )
                rows.append(row)
            surface(rows, shroud)
            if k % 3 == 0:
                cord(WEAVE, [row[-1][:3] for row in rows], 1.3, 5, (1056, 1124, 6, 47))
        # Narrow strips gather underneath the shoulder guards.
        for k in range(3):
            strip = []
            for j in range(21):
                t = j / 20
                row = []
                for l in range(9):
                    u = l / 8
                    angle = 3 * t + 0.38 * k
                    x = 72 + 92 * sin(angle * 0.42) + u * 16 - 7 * sin(6 * t + u)
                    y = (
                        231
                        + 21 * k
                        + 197 * t
                        + 11 * u
                        + 22 * t**4 * sin(11 * u + 2 * k)
                    )
                    z = 47 + 42 * sin(1.37 * pi * t) + 6 * cos(9 * u + 3 * t) + 6 * k
                    row.append((s * x, y, z, 1774 * u, 887 * t))
                strip.append(row)
            surface(strip, shroud)


def enemy_head():
    if idx == 14:
        closed_helm()
        for s in (-1, 1):
            cord(
                "Cinder",
                [
                    (s * 4, 104.2, 45),
                    (s * 12, 99.3, 43),
                    (s * 18, 96.6, 40),
                    (s * 33, 92, 26),
                ],
                [0.85, 2.1, 2.2, 0.4],
            )
        # A scalloped iron brow forms the roots of the ten spines.
        rows = []
        for t in (0, 0.12, 0.26, 0.7, 0.86, 1):
            row = []
            for j in range(121):
                a = tau * j / 120
                notch = 0.5 + 0.5 * cos(a * 10)
                y = 94 - 6 * abs(sin(a)) - t * (19 + notch * (29 + 9 * cos(5 * a)))
                r = 44 - 4 * t + t**3 * (8 * notch - 5) + 0.6 * sin(t * pi)
                row.append((r * sin(a), y, (r + 5) * cos(a), 1774 * j / 120, 887 * t))
            rows.append(row)
        surface(rows[::-1], steel)
        cord("Onyx", [p[:3] for p in rows[-1]], 1.3, 6)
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
    if idx in (12, 13):
        face()
        if idx == 13:
            coif()
        else:
            head_covering()
        return
    fabric = shroud
    rows = []
    for j in range(34):
        t = j / 33
        row = []
        for i in range(97):
            u = i / 48 - 1
            a = u * (pi - 1.11 * min(1, t * 3) ** 0.5)
            bend = sin(21 * a + 6 * t)
            pleat = 5 * bend + 3 * cos(14 * a - 5 * t) + 1.4 * sin(45 * a + t)
            r = (42 + pleat * t + 20 * t**4) * min(1, sqrt(t * 4))
            x = r * sin(a)
            y = (
                56
                + 157 * t
                - 15 * abs(u) ** 3
                + 4 * sin(11 * u) * t
                + (8 * cos(21 * a) + 7 * sin(31 * a)) * t**6
            )
            z = (
                -r * cos(a)
                + abs(u) ** 5 * (18 + 22 * (1 - t))
                - 13
                - 53 * t**1.3 * max(0, cos(a))
            )
            row.append((x, y, z, 887 * (1 + u), 887 * t))
        rows.append(row)
    surface(rows, fabric)
    for k in (0, -1):
        cord(WEAVE, [row[k][:3] for row in rows], 3.7, 7, (1054, 1083, 7, 46))
    dread_head()


def chain_mail():
    """Bake alternating rows of interlocking rings onto the coif."""
    import numpy as np

    y, x = np.mgrid[:320, :320] / 320
    value = np.full_like(x, 0.12)
    for parity in (0, 1):
        a = (x * (44 if idx == 13 else 32) + parity * 0.5) % 1 - 0.5
        b = ((y * (36 if idx == 13 else 26) + parity) % 2 - 1) * 0.52
        radius = np.hypot(a + 0.23 * b * (1 - 2 * parity), 1.25 * b)
        glint = np.clip(0.44 - 0.64 * b + 0.31 * a, 0.17, 0.89)
        link = np.exp(-(((radius - 0.372) / 0.093) ** 2))
        value = mix(value, glint, link)
    pixels = np.ones((320, 320, 4), dtype=np.float32)
    pixels[:, :, :3] = value[..., None] * np.array([0.97, 0.94, 0.92])
    return painted_material("Chainmail", METAL, pixels)


def painted_material(name, base, pixels):
    if (
        not fitting
        or fitting.elf
        or (fitting.dwarf and fitting.id != 55)
        or fitting.hob
        or fitting.small
    ) and name.startswith(("Cuirass", "Gorget", "Spaulder", "Harness", "Honed")):
        pixels = surfaces.battle_wear(pixels, 127 * idx + sum(map(ord, name)))
    masked = name.startswith(("Tresses", "Pelt"))
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, width=w, height=h, alpha=masked)
    if masked:
        image.alpha_mode = "STRAIGHT"
    image.pixels.foreach_set(pixels[::-1].copy().ravel())
    image.update()
    image.pack()
    mat = materials[base].copy()
    mat.name = name
    tree = mat.node_tree
    node = tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    node.location = (-420, 260)
    tree.links.new(
        node.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
    )
    if masked:
        tree.links.new(
            node.outputs["Alpha"], tree.nodes["Principled BSDF"].inputs["Alpha"]
        )
    materials[mat.name] = mat
    return mat.name


def linked_edge(points, spacing=5.1, radius=3.45):
    """Alternate the tilt of adjoining steel links along a curved edge."""
    path = list(map(Vector, points))
    total = sum((b - a).length for a, b in itertools.pairwise(path))
    count = max(1, round(total / spacing))
    arc = 0
    i = 0
    for p, q in itertools.pairwise(path):
        span = (q - p).length
        if span < 0.001:
            continue
        tangent = (q - p).normalized()
        while i < count and (i + 0.5) * total / count < arc + span:
            centre = p.lerp(q, ((i + 0.5) * total / count - arc) / span)
            normal = Vector((centre.x, 0, centre.z)).normalized()
            cross = normal.cross(tangent).normalized()
            tilt = (1 if i % 2 else -1) * 0.68
            width = cross * cos(tilt) + tangent.cross(cross) * sin(tilt)
            ring = [
                centre
                + radius
                * (1.16 * cos(j * tau / 12) * tangent + sin(j * tau / 12) * width)
                for j in range(13)
            ]
            cord(IRON, ring, 0.84, 5)
            i += 1
        arc += span


def coif():
    """Model the coif and its loose aventail separately from the face."""
    fabric = chain_mail()
    rows = []
    for y, w, d, gap in [
        (42, 0.08, 0.08, 0),
        (44, 14, 16, 0),
        (49, 24, 29, 0),
        (56, 33, 38, 0),
        (65, 40, 45, 0),
        (73, 44, 50, 0),
        (77, 45, 51, 0.38),
        (82, 46, 52, 0.65),
        (91, 47, 53, 0.81),
        (103, 47, 54, 0.88),
        (115, 47, 54, 0.9),
        (126, 47, 51, 0.89),
        (139, 46, 47, 0.84),
        (148, 46, 46, 0.82),
        (156, 48, 48, 0.79),
        (164, 55, 49, 0.76),
        (174, 58, 56, 0.74),
        (186, 65, 68, 0.67),
        (201, 72, 76, 0.61),
        (214, 83, 84, 0.55),
        (229, 91, 87, 0.49),
    ]:
        row = []
        fall = max(0, (y - 94) / 135)
        neck = exp(-(((y - 154) / 24) ** 2))
        for i in range(97):
            a = (i / 48 - 1) * (pi - gap)
            front = max(0, -cos(a))
            ripple = sin(8 * a + fall * 2) + 0.48 * sin(13 * a - fall * 3)
            pleat = (fall * 6 + neck * 1.7) * ripple
            x = (w + pleat) * sin(a)
            z = -5 - (d + pleat) * cos(a) + fall**2 * (6 * front + 5 * front**2)
            # Fold the lower back edge inside the cloak at the nape.
            rear = max(0, cos(a))
            z += rear * max(0, (y - 162) / 67) * (d - 31)
            v = y + fall * (5 * sin(6 * a - 2 * fall) + 4 * sin(3 * a + fall))
            v += neck * 3 * sin(6 * a) + fall**2 * (
                7 * front - 22 * sin(a) ** 2 - 30 * rear
            )
            row.append((x, v, z, 887 * (1 + a / pi), 887 * (y - 42) / 187))
        rows.append(row)
    surface(rows, fabric)
    edge = [r[0][:3] for r in reversed(rows[5:])] + [r[-1][:3] for r in rows[6:]]
    cord(WOOD, edge, 2.4, 8)
    linked_edge([(x, y, z + 1.9) for x, y, z in edge], 5.05, 3.55)
    linked_edge([(x, y + 1, z) for x, y, z, *_ in rows[-1]], 5.8, 3.9)
    # A loose crescent of links closes the opening below the beard.
    bib = []
    for j in range(9):
        t = j / 8
        arc = []
        for i in range(41):
            u = i / 20 - 1
            arc.append(
                (
                    (54 + 3 * t) * u,
                    190 + 48 * t - 28 * u * u + 4 * u + 2 * sin(6 * u + 3 * t),
                    59 + 34 * t - (22 + 3 * t) * u * u + 2.6 * sin(14 * u + 1.9 * t),
                    887 + 432 * u,
                    65 + 382 * t,
                )
            )
        bib.append(arc)
    surface(bib, fabric)
    for row in [bib[2], bib[-1]]:
        linked_edge([(x, y, z + 1.4) for x, y, z, *_ in row], 5.25, 3.65)


def neckerchief():
    """Three overlapping linen turns with one end tucked into the cloak."""
    mask = surfaces.flax()
    mask[:, :, :3] *= [0.69, 0.65, 0.75]
    linen = painted_material("Neckerchief", CLOTH, mask)
    for band in range(3):
        rows = []
        for j in range(17):
            t = j / 16
            row = []
            for i in range(57):
                u = i / 28 - 1
                a = u * 1.52
                ridge = exp(-(((t - 0.18) / 0.16) ** 2))
                tuck = sin(6 * u + band * 2.35)
                z = (
                    55
                    + band * 4.3
                    + 3.1 * ridge
                    + 2.4 * sin(10 * t + 2.1 * u + 0.9 * tuck)
                )
                z += 1.3 * sin(9 * u + 3 * t) + 1.4 * tuck - 3 * t
                x = (44 + band * 3.0 + 2.2 * ridge + 1.4 * tuck) * sin(a)
                y = [
                    114 + 15 * abs(u) ** 1.43 - 3 * u,
                    133 + 11 * u - 3 * u * u,
                    147 - 14 * u + 7 * u * u,
                ][band]
                y += t * (46 + 4 * tuck) + 1.6 * tuck + 1.3 * sin(7 * u + 2 * t)
                if band == 2:
                    z += t * t * 10
                row.append((x, y, z * cos(a) + 2, 887 + 820 * u, 30 + 735 * t))
            rows.append(row)
        surface(rows, linen)
        lip = [p[:3] for p in rows[0]]
        # Snagged threads at the folded edge of the Outlaw's wrap.
        fray = Random(935 + band)
        for i in range(9, 47):
            start = Vector(lip[i]).lerp(Vector(lip[i + 1]), fray.random())
            out = Vector(((i - 28) / 21, 0, 1)).normalized()
            direction = fray.uniform(-1, 1)
            sag = fray.uniform(0.15, 0.7) if band == 0 else fray.uniform(0.2, 1.3)
            path = [
                start + out * 0.3,
                start + out * 1.7 + Vector((direction, -sag, 0)),
                start + out * 3.1 + Vector((direction * 2, sag, 0)),
                start + out * 4.4 + Vector((3 * direction, sag * 5, 0)),
            ]
            cord(WEAVE, path, [0.25, 0.31, 0.15, 0.025], 4, (170, 1078, 15, 5))
        cord(WEAVE, lip, 1.08, 6, (169, 1079, 12, 4))
        for p, q in itertools.pairwise(lip[::2]):
            a, b = Vector(p), Vector(q)
            offset = Vector((0, 2.2, 0.92))
            cord(WOOD, [a + offset, a.lerp(b, 0.53) + offset], 0.26, 4)


def head_covering():
    # A closed dome opens from the brow and falls past the collar.
    # Ring dimensions are height, radius, depth and half-opening angle.
    fabric = (
        painted_material("Homespun", CLOTH, surfaces.flax())
        if idx == 12
        else painted_material("CowlMalrec", CLOTH, surfaces.cowl(idx))
    )
    rows = []
    for y, w, d, gap in [
        (42, 0.1, 0.1, 0),
        (44, 14, 16, 0),
        (49, 24, 29, 0),
        (56, 33, 38, 0),
        (65, 40, 45, 0),
        (73, 44, 50, 0),
        (77, 45, 51, 0.38),
        (82, 46, 52, 0.65),
        (91, 47, 53, 0.81),
        (103, 47, 54, 0.88),
        (119, 47, 54, 0.9),
        (134, 48, 53, 0.87),
        (150, 49, 53, 0.84),
        (167, 52, 54, 0.82),
        (185, 61, 60, 0.78),
        (202, 74, 68, 0.71),
    ]:
        row = []
        t = (y - 42) / 160
        for i in range(65):
            u = i / 32 - 1
            a = u * (pi - gap)
            f = 0.064 * sin(a * 9 + 3 * t) * t
            x = w * sin(a) * (1 + f) * 1.16
            height = y + 3 * t * sin(7 * a)
            z = -5 - d * cos(a) * (1 + f)
            # Deep overhang around the eyes, with folds along the opening.
            z += abs(u) ** 5 * min(1, t * 5) * (33 - 13 * t) - 6 * cos(a) * sin(pi * t)
            height -= 7 * (1 - t) + 12 * abs(u) ** 5 * min(1, t * 5)
            if idx == 12:
                uv = (1774 * i / 64, 887 * t)
                height += abs(u) ** 4 * min(1, t * 5) * (15 + 14 * gap + 1.4 * sin(y))
                z -= abs(u) ** 4 * min(1, t * 5) * 13
                # Pin the linen at one shoulder and break the arch
                # with a dropped point, wind-folds and an asymmetric lip.
                x *= 1 + (1.32 * t - 0.53) * abs(u) ** 3
                hood = abs(u) ** 5 * min(1, gap / 0.38)
                peak = exp(-(((y - 77) / 22) ** 2))
                x += 7 * peak + 4 * sin(8 * t + 2 * a) * t
                height += hood * (u * 6 + sin(0.38 * y + 3 * u) * 2.1 + 5.2 * peak)
                z += hood * (5 * cos(0.17 * y + 3 * a) - 6 * peak)
                z -= sin(17 * a + 9 * t) * 5 * t
                x += hood * t * (6 * sin(0.29 * y + u) + 4 * sin(0.17 * y - 3 * u))

                x += sin(17 * a + 5 * t) * 3.3 * t
                height += 2.6 * sin(14 * a - 3 * t) * t
                z += 6 * sin(13 * a + 5 * t) * t

            if idx == 18:
                uv = (1774 * i / 64, 887 * t)
                # The velvet pools in folds below the temples.
                gather = t**2 * (1 - abs(u) ** 3)
                z -= (
                    cos(a)
                    * (5 * sin(9 * a + 4 * t) + 3 * cos(18 * a + 2 * t) + 41)
                    * gather
                )
                x += sin(a) * gather * (4 * sin(10 * a + 2 * t) + 2 * cos(16 * a))
                height += gather * (4 * sin(8 * a) + 11 * cos(3 * a))
                # The cowl peaks over the brow, then sweeps away from the jaw.
                front = abs(u) ** 3 * min(1, t * 5)
                height += (8 + 14 * sin(min(1, gap / 0.91) * pi * 0.55)) * front
                z -= 14 * front
                x *= 1 + (1.05 * t - 0.38) * front
                z += 4 * sin(11 * a + 6 * t) * t
            # A higher seam from the nape into the peak pulls the cloth
            # above the head. Leave the eye aperture anchored at the brow.
            hood_tip = max(0, 1 - (y - 42) / 35) ** 1.35
            height -= (16 if idx == 12 else 13) * hood_tip
            x += (7 if idx == 12 else -4) * hood_tip
            z += (15 if idx == 12 else 11) * hood_tip
            row.append((x, height, z, *uv))
        rows.append(row)
    if idx == 12:
        # A raised centre seam is picked out with spaced running stitches.
        ridge = [(x, y, z - 1.6) for x, y, z, *_ in (r[32] for r in rows)]
        cord(WOOD, ridge, 1.74, 7)
        for p, q in itertools.pairwise(ridge):
            for j in range(3):
                pt = Vector(p).lerp(Vector(q), j / 3)
                cord(
                    WEAVE,
                    [pt + Vector((-1.7, -0.5, -1.7)), pt + Vector((1.7, 0.34, -1.7))],
                    0.58,
                    4,
                    (169, 974, 13, 9),
                )
        # Uneven torn selvage at the opening. The underlying teeth of
        # cloth and the frayed threads below follow the same cut edge.
        for k in (0, -1):
            fold = []
            for j, r in enumerate(rows[5:]):
                x, y, z = r[k][:3]
                fold.append(
                    [
                        (x, y, z + 1, 60, 55 * j),
                        (x + (5 if k == 0 else -5), y + 3, z - 3, 0, 55 * j),
                    ]
                )
            surface(fold, fabric)
    surface(rows, fabric)
    edge = [r[0][:3] for r in reversed(rows[5:])] + [r[-1][:3] for r in rows[6:]]
    if idx == 18:
        cord(BRASS, [p[:3] for p in rows[-1]], 1.3, 6)
        inner = [(x * 0.91, y - 1.6, z * 0.91, tx, ty) for x, y, z, tx, ty in rows[-1]]
        surface([rows[-1], inner], fabric)
        cord(WEAVE, edge, 6, 10, (968, 673, 19, 17))
        for sign in (-1, 1):
            # Two narrow scrolls sit on the outer face of the hood binding.
            path = []
            for n, (p, q) in enumerate(itertools.pairwise(edge)):
                for j in range(8):
                    t = j / 8
                    a = tau * (n + t)
                    x, y, z = Vector(p).lerp(Vector(q), t)
                    path.append(
                        (x + sign * 2.7 * sin(a), y + sign * 1.6 * cos(a), z + 5.9)
                    )
            cord(GOLD, path, 0.48, 5)
        for dz in (-5, 5):
            cord(GOLD, [(x, y, z + dz) for x, y, z in edge], 1.3, 6)
        for k, pt in enumerate(edge):
            if k % 2 == 0:
                jewel(pt[0], pt[1], pt[2] + 6, 3.8, "Onyx")
        return
    if idx == 12:
        cord(WEAVE, edge, 1.18, 8, (169, 974, 13, 9))
        # Flyaway hair along the shadowed brow.
        for j in range(18):
            x = -22 + j * 2.7
            z = 36 - x * x * 0.013
            strand(
                [
                    (x + 3, 64, z - 3),
                    (x, 75, z + 3),
                    (x - 4, 85, z + 5),
                    (x + 3 * sin(j), 96 + 6 * sin(3 * j), z + 7),
                ],
                0.6 + 0.47 * cos(j),
                4,
                3,
            )
        # A frayed hem made from short irregular threads.
        fray = Random(72)
        for p, q in itertools.pairwise(edge):
            for j in range(11):
                x, y, z = Vector(p).lerp(Vector(q), j / 11)
                cord(
                    WEAVE,
                    [
                        (x, y, z),
                        (
                            x + fray.uniform(-2.2, 2.2),
                            y + fray.uniform(0.5, 6),
                            z + fray.uniform(1, 3),
                        ),
                    ],
                    [0.73, 0.12],
                    4,
                    (169, 974, 13, 9),
                )
        neckerchief()


def head():
    joint("Head", "Spine", (0, 164, 0))
    if idx == 18:
        face()
        head_covering()
    elif idx == 17:
        face()
        for sign in (-1, 1):
            for k in range(4):
                cord(
                    GOLD,
                    [
                        (0, 88, 41),
                        (sign * 14, 86 - 2 * k, 40),
                        (sign * 29, 84 - 3 * k, 33),
                        (sign * 41, 80 - 4 * k, 19),
                    ],
                    [2.4, 2, 1.7, 0.12],
                    7,
                )
        for s in (-1, 1):
            cord(GOLD, [(0, 96, 44), (s * 8, 86, 44), (0, 75, 42)], [0.4, 1.3, 0.5], 7)
        jewel(0, 86, 42, 7, "Ruby")
    elif idx >= 12:
        enemy_head()
    elif idx == 11:
        locks(hair[idx])
        seraph_helm()
    elif helm:
        closed_helm()
    else:
        face()


def sword(x, y, z):
    weapons.sword(sys.modules[__name__], fitting.id if fitting else idx, x, y, z)


# Half-width, half-height, centre, depth and the right edge, crest to foot.
# Dimensions are in rig units. The atlas crop never determines armour size.
SHIELD_FORMS = {
    # Aldric's short heater, Osric's round wolf board, Darius's long kite.
    0: (
        90,
        133,
        420,
        22,
        [
            (0, -100),
            (68, -89),
            (97, -90),
            (100, -41),
            (95, 1),
            (82, 33),
            (61, 60),
            (34, 82),
            (0, 100),
        ],
    ),
    5: (144, 144, 448, 35, None),
    8: (
        104,
        183,
        421,
        29,
        [
            (0, -100),
            (38, -85),
            (100, -78),
            (95, -38),
            (84, 1),
            (70, 33),
            (48, 62),
            (20, 87),
            (0, 100),
        ],
    ),
    # Blackguard's barbed cross.
    14: (
        111,
        178,
        412,
        25,
        [
            (0, -100),
            (49, -72),
            (100, -87),
            (83, -47),
            (99, -49),
            (74, 20),
            (46, 53),
            (17, 80),
            (0, 100),
        ],
    ),
    # The leaf, the silver spear, the sun fan and the branching crown.
    20: (
        98,
        164,
        408,
        27,
        [
            (0, -100),
            (21, -79),
            (75, -66),
            (100, -65),
            (94, -19),
            (81, 16),
            (55, 51),
            (19, 83),
            (0, 100),
        ],
    ),
    23: (
        79,
        148,
        409,
        26,
        [
            (0, -100),
            (54, -74),
            (98, -59),
            (82, -53),
            (100, -41),
            (90, -3),
            (63, 41),
            (24, 77),
            (0, 100),
        ],
    ),
    28: (
        118,
        166,
        419,
        38,
        [
            (0, -100),
            (26, -73),
            (76, -89),
            (71, -71),
            (100, -64),
            (96, -20),
            (81, 11),
            (54, 53),
            (0, 100),
        ],
    ),
    51: (
        122,
        191,
        419,
        30,
        [
            (0, -100),
            (33, -68),
            (92, -86),
            (78, -63),
            (100, -69),
            (81, 6),
            (55, 39),
            (23, 72),
            (0, 100),
        ],
    ),
    # Karth. Clipped corners, square shoulders and folded steel.
    29: (
        110,
        155,
        417,
        25,
        [
            (0, -100),
            (66, -77),
            (100, -67),
            (100, -6),
            (86, 1),
            (86, 49),
            (64, 74),
            (33, 89),
            (0, 100),
        ],
    ),
    35: (
        112,
        195,
        420,
        35,
        [
            (0, -100),
            (46, -83),
            (100, -86),
            (89, -68),
            (89, -4),
            (76, 39),
            (50, 75),
            (20, 92),
            (0, 100),
        ],
    ),
    37: (
        89,
        134,
        409,
        31,
        [
            (0, -100),
            (40, -83),
            (93, -65),
            (100, -21),
            (94, 26),
            (77, 58),
            (51, 80),
            (24, 93),
            (0, 100),
        ],
    ),
    52: (
        114,
        191,
        423,
        32,
        [
            (0, -100),
            (79, -81),
            (100, -71),
            (100, -38),
            (87, -29),
            (87, 55),
            (59, 82),
            (22, 83),
            (0, 100),
        ],
    ),
    # Cinderclan. Split teeth, swept hooks and blades.
    42: (
        114,
        151,
        413,
        23,
        [
            (0, -100),
            (55, -82),
            (100, -57),
            (87, -40),
            (99, -34),
            (80, 21),
            (76, 53),
            (41, 72),
            (0, 100),
        ],
    ),
    45: (
        88,
        174,
        419,
        27,
        [
            (0, -100),
            (50, -75),
            (100, -67),
            (79, -44),
            (100, -48),
            (73, 13),
            (51, 40),
            (19, 76),
            (0, 100),
        ],
    ),
    58: (
        99,
        164,
        411,
        35,
        [
            (0, -100),
            (29, -76),
            (74, -77),
            (100, -99),
            (91, -32),
            (70, -17),
            (92, -14),
            (41, 53),
            (0, 100),
        ],
    ),
    59: (
        129,
        188,
        425,
        31,
        [
            (0, -100),
            (44, -76),
            (86, -90),
            (82, -62),
            (100, -54),
            (68, 10),
            (83, 14),
            (33, 71),
            (0, 100),
        ],
    ),
}


def shield(hx, hy, hz):
    uid = fitting.id if fitting else idx
    width, height, y, depth, edge = SHIELD_FORMS[uid]
    x = -127 if uid == 5 else 127
    z = hz + 48
    cx, cy, w, h = (
        fitting.shield
        if fitting
        else {
            0: (346, 430, 67, 133),
            5: (559, 508, 98, 143),
            8: (350, 436, 62, 171),
            14: (1247, 413, 64, 178),
        }[idx]
    )
    shear = {0: 19, 5: -32, 8: 31, 14: 31}.get(uid, 0)
    karth = uid in (29, 35, 37, 52)
    thorn = uid in (14, 42, 45, 58, 59)
    samples = 64

    def point(a, r):
        if not edge:
            u, v = sin(a), -cos(a)
        else:
            t = abs((a + pi) % tau - pi) * 8 / pi
            j = min(7, int(t))
            f = t - j
            u, v = [(b * f + c * (1 - f)) / 100 for b, c in zip(edge[j + 1], edge[j])]
            if sin(a) < 0:
                u = -u
        u *= r
        v *= r
        # The central keel is a fold in the board. The other shields are
        # dished and swept back at the outside to wrap around the arm.
        bulge = 1 - (
            abs(u) * 0.83 + v * v * 0.17 if karth else 0.7 * u * u + 0.3 * v * v
        )
        pz = z + depth * bulge - u * (24 if uid != 5 else -16)
        # Sample the original heraldry in painting space, tapering the
        # lower field to avoid picking up the cloak beside the shield.
        du = u if not edge else u * (0.83 - 0.42 * v - 0.11 * v * v)
        dv = v if not edge else v * 0.90
        return x + u * width, y + v * height, pz, cx + du * w + dv * shear, cy + dv * h

    def ring_at(r, offset=0):
        points = [point(tau * j / samples, r) for j in range(samples)]
        if offset:
            return [(a, b, c + offset) for a, b, c, *_ in points]
        return points

    surface([ring_at(i / 14) for i in range(15)], METAL, True)
    thick = 13 if karth else 9
    surface([ring_at(i / 6, -thick) for i in range(6, -1, -1)], WOOD, True)
    surface([ring_at(1), ring_at(1, -thick)], trim, True)
    # A bent enarme passes through the fist. Two riveted feet attach to
    # the leather back, including Osric's offset, right-handed grip.
    for sign in (-1, 1):
        a = hy + sign * 42
        back = z + depth - thick - 4
        cord(WOOD, [(hx, hy, hz), (hx, a, hz), (hx, a, back)], 6, 8)
        orb(trim, hx, a, back, 11, 12, 8, n=9)
    if fitting and fitting.elf:
        fitting.leaf_shield(point)

    def pin(a, r, lift=0):
        px, py, pz = point(a, r)[:3]
        return px, py, pz + lift

    accent = IRON if uid == 14 else BRASS if trim == IRON else GOLD
    for r, size, alloy, lift in (
        (1, 5 if karth else 4, trim, 0),
        (0.89, 2, accent, 1),
        (1, 3, trim, -thick),
    ):
        cord(alloy, [pin(j * tau / samples, r, lift) for j in range(samples + 1)], size)
    for j in range(0, samples, 2 if uid == 5 else 4):
        orb(accent, *pin(j * tau / samples, 0.946, 1), 3, 3, 3, n=6)

    if karth or thorn:
        # Projecting steel shoes on corners and reinforced tips.
        for j in (0, 8, 24, 32, 40, 56):
            a = tau * j / samples
            cord(trim, [pin(a, r, 2) for r in (0.64, 0.81, 0.9, 1)], [0.3, 5, 9, 6], 5)
            orb(accent, *pin(a, 0.9, 10), 3.3, 3.3, 2, n=6)
    if thorn:
        for j in (0, 8, 32, 56) if uid != 58 else (0, 12, 32, 52):
            a = tau * j / samples
            p = Vector(pin(a, 1, -2))
            length = 28 if uid in (14, 59) else 17
            tip = p + Vector((sin(a) * 0.67, -cos(a), 0.31)) * length
            cord(trim, [pin(a, 0.85, 3), p, tip], [2, 11, 0.2], 5)
            cord(
                accent,
                [pin(a, 0.88, 12), tuple(p + Vector((0, 0, 9))), tip],
                [1.3, 2, 0.1],
                4,
            )
    if uid == 5:
        for j in range(12):
            cord(
                GOLD,
                [
                    pin((j + t / 12) * tau / 12, 0.79 + 0.055 * sin(t * pi / 6), 2)
                    for t in range(13)
                ],
                2,
            )
    if uid in (14, 28, 59):
        center = 0.37 if uid == 28 else 0.12 if uid == 59 else 0
        orb(trim,*pin(0,center,3),18,21,8,n=12)
        orb({14:"Ruby",28:"Sun",59:"Cinder"}[uid],*pin(0,center,11),10,14,7,n=8)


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


def axe_point(x, y, z, u, v, d=0):
    if idx == 2:
        return (x + 0.36 * u + 0.93 * v, y - 0.93 * u + 0.36 * v, z + d)
    if idx == 13:
        return (x + 0.94 * u + 0.32 * v, y - 0.32 * u + 0.94 * v, z + d)
    return (x + u, y + v, z + d)


def axe(x, y, z):
    if idx == 15:
        dread_axe(z)
        return

    def p(u, v, d=0):
        return axe_point(x, y, z, u, v, d)

    weapons.axe(sys.modules[__name__], fitting.id if fitting else idx, p)
    if idx == 10:
        # A capped and twisted gilt ferrule above Edric's gauntlets.
        orb(BRASS, *p(0, -68), 13, 6, 13, n=16)
        for i in range(6):
            a = tau * i / 6
            cord(
                GOLD,
                [
                    p(10 * cos(a + t / 16), -67 + t, 10 * sin(a + t / 16))
                    for t in range(0, 55, 3)
                ],
                1.45,
            )
        for offset in (-64, -59, -20):
            cord(GOLD, [p(0, offset), p(0, offset + 3)], 12, 16)


def bow(x, y, z):
    uid = fitting.id if fitting else idx
    for s in (-1, 1):
        curve = weapons.limb(sys.modules[__name__], uid, x, y, z, s)
        wood_limb = uid in (1, 9)
        if wood_limb:
            # Laminate the horn belly, bind the tips and attach a pair of
            # branch-shaped inlays on each limb. Keep the rigged grip clear.
            for face in (-1, 1):
                line = [
                    (u + face * b, v, d - face * b)
                    for (u, v, d), b in zip(curve, [6, 6, 5, 5, 4, 3.8, 3, 2, 0.5])
                ]
                cord(
                    BRASS,
                    line,
                    [1.44, 1.81, 1.62, 1.73, 1.41, 1.23, 1.08, 0.76, 0.29],
                    5,
                )
                for i in (1, 2, 4):
                    u, v, d = line[i]
                    if idx == 1:
                        for k in range(3):
                            cord(
                                trim,
                                [
                                    (u, v + s * k * 6, d),
                                    (u + 6, v + s * (6 + k * 6), d - 4),
                                    (u + 7, v + s * (12 + k * 6), d - 5),
                                ],
                                [0.59, 2.1, 0.16],
                                5,
                            )
                    else:
                        cord(
                            GOLD,
                            [
                                (u, v, d),
                                (u + face * 8, v + s * 8, d - 3 * face),
                                (u + face * 11, v + s * 17, d - 5 * face),
                                (u + face * 6, v + s * 24, d - 4 * face),
                            ],
                            [1.32, 2.72, 1.65, 0.31],
                            6,
                        )
            for i in (1, 3, 5, 7):
                u, v, d = curve[i]
                size = 10.4 - 0.91 * i
                ring(BRASS, u, v, d, size, size, 1.64)
                if i < 4:
                    jewel(u, v, d + size, 5.6, "Ruby" if idx == 9 else "Jade")
        cord(
            WOOD,
            [(u - 2, v, d + 3) for u, v, d in curve],
            [5, 4, 4, 4, 4, 3, 2, 2, 0.2],
        )
        if idx == 17:
            cord(
                "Ember",
                [(u + 3, v, d + 5) for u, v, d in curve],
                [3, 4, 4, 3, 2, 2, 1.8, 1, 0.3],
                7,
            )
            for k in range(1, 7):
                u, v, d = curve[k]
                for sign in (-1, 1):
                    cord(
                        GOLD,
                        [
                            (u, v, d),
                            (u + sign * 13, v + 14 * s, d + 3),
                            (u + sign * 19, v + 42 * s, d + 3),
                        ],
                        [6, 4, 0.1],
                    )
                for j in range(4):
                    length = rng.uniform(24, 62)
                    drift = rng.uniform(-13, 15)
                    cord(
                        "Ember",
                        [
                            (
                                u + drift + 6 * sin(h * 1.6 + k),
                                v - length * h / 5,
                                d + 4 * cos(j * 2 + h),
                            )
                            for h in range(6)
                        ],
                        [1.1, 2.6, 2.2, 1.4, 0.86, 0.06],
                        5,
                    )
        cord("Ivory", [curve[-2], (curve[-2][0], y, curve[-2][2])], 0.85, 4)
        orb(trim, *curve[1], 11, 6, 11, n=8)
    cord(WOOD, [(x, y - 38, z), (x, y + 38, z)], 10)
    global part
    part = "Spine"
    q, r, d = (-110, 219, -67) if idx in (1, 17) else (-147, 432, -3)
    # A recessed quiver mouth, fitted brass bands and two rows of flights.
    lip = Vector((q, r, d))
    axis = Vector((61, 147, 0)).normalized()
    side = Vector((axis.y, -axis.x, 0))
    depth = Vector((0, 0, 1))
    cord(WOOD, [lip, lip + 158 * axis], [30, 20], 20)
    cord(DARK, [lip, lip + axis * 6, lip + axis * 7], [28, 27, 0.1], 20)
    for along, radius, length in [(0, 31, 5), (11, 30, 2), (135, 23, 3), (152, 22, 7)]:
        cord(BRASS, [lip + along * axis, lip + (along + length) * axis], radius, 20)
    for j in range(9):
        a = tau * j / 7
        offset = (side * cos(a) + depth * sin(a)) * (19 if j < 7 else 6)
        start = lip + offset + axis * 9
        tip = lip + offset * 1.52 - axis * rng.uniform(62, 90)
        shaft = (tip - start).normalized()
        cord(WOOD, [start, tip], 1.65, 7)
        for t in (4, 38):
            cord(trim, [tip - shaft * t, tip - shaft * (t + 2)], 1.9, 6)
        # Each vane stands off the shaft and curves into the binding.
        normal = depth.cross(shaft).normalized()
        across = shaft.cross(normal)
        for k in range(3):
            angle = a + tau * k / 3
            vane = normal * cos(angle) + across * sin(angle)
            rows = []
            for t, w in [
                (6, 1.3),
                (10, 6),
                (15, 6.6),
                (16, 5.1),
                (17, 6.3),
                (25, 5.1),
                (36, 1.3),
            ]:
                base = tip - shaft * t
                rows.append([base + vane, base + vane * w - shaft * (w - 1) * 0.46])
            surface(rows, "Crimson" if not k and idx in (9, 17) else "Goose")


def staff(x, y, z):
    if fitting:
        fitting.staff(x, y, z)
        return
    h = 178 if idx == 3 else 103
    cord(BRASS, [(x, h, z), (x, 823, z)], 6, 10)
    for j in (h + 68, h + 81, 279, 362, 396, 760, 791, 815):
        orb(GOLD, x, j, z, 10, 11, 10)
    if idx == 18:
        loft(
            "Witchfire",
            [(h - 46, 0.15, 0.15, x, z), (h, 16, 16, x, z), (h + 30, 0.15, 0.15, x, z)],
            n=7,
        )
        for j in range(4):
            a = pi * 0.5 * j + 0.41
            cord(
                "Onyx",
                [
                    (x + 0.81 * r * sin(a), h + y, z + 0.81 * r * cos(a))
                    for r, y in [(0, 69), (21, 43), (42, 20), (39, -18), (13, -59)]
                ],
                [7, 7, 5, 4, 0.1],
                8,
            )
            cord(
                GOLD,
                [
                    (x + 0.81 * r * sin(a), h + y, z + 0.81 * r * cos(a))
                    for r, y in [(0, 69), (28, 43), (47, 20), (44, -18), (13, -59)]
                ],
                [2, 2.7, 2.8, 2, 0.1],
            )
        jewel(x, h + 52, z + 7, 10, "Witchfire")
        for r in (25, 29):
            cord(
                GOLD,
                [
                    (x + r * sin(i * pi / 24), h + r * cos(i * pi / 24), z)
                    for i in range(49)
                ],
                1.8,
            )
        for i in range(12):
            a = i * tau / 12
            orb(GOLD, x + 27 * sin(a), h + 27 * cos(a), z, 4, 4, 4, n=7)
            if i % 2:
                orb(
                    "Witchfire",
                    x + 27 * sin(a),
                    h + 27 * cos(a),
                    z + 3,
                    2.5,
                    2.5,
                    2.5,
                    n=6,
                )
        for i in range(4):
            a = i * pi / 2
            cord(
                GOLD,
                [
                    (
                        x + 10 * sin(a + t * 0.35),
                        h + 66 + t * 6,
                        z + 10 * cos(a + t * 0.35),
                    )
                    for t in range(29)
                ],
                1.55,
            )

    elif idx == 3:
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
            for s in (-1, 1):
                cord(
                    BRASS,
                    [(x, h + 92, z), (x + s * 14, h + 61, z), (x + s * 37, h + 30, z)],
                    [6, 5, 3],
                    6,
                )
                cord(
                    GOLD,
                    [
                        (x + s * 54, h, z),
                        (x + s * 64, h + 52, z),
                        (x + s * 62, h + 75, z),
                    ],
                    1.5,
                    5,
                )
                orb("Aqua", x + s * 62, h + 75, z, 5, 11, 5, n=8)
        elif idx == 11:
            # The winged sun echoes Seraph's helmet.
            for s in (-1, 1):
                for i in range(5):
                    cord(
                        GOLD,
                        [
                            (x + s * 31, h + 36, z),
                            (x + s * 59, h + 25 - i * 4, z),
                            (x + s * (82 + i * 4), h + 9 - 13 * i, z),
                            (x + s * (86 + 4 * i), h - 9 - 15 * i, z),
                        ],
                        [3, 6, 4, 0.1],
                        6,
                    )
            orb("Sun", x, h, z + 9, 13, 13, 10, n=10)


def build_meshes():
    for (name, key), (verts, faces, uv) in groups.items():
        parent, origin = bones[name]
        data = bpy.data.meshes.new(name + key)
        if idx == 10 and name == "Head" and key in (LOCK, fiber_mat):
            verts = [under_circlet(*p) for p in verts]
        data.from_pydata([xyz(p) - xyz(origin) for p in verts], [], faces)
        data.update()
        data.polygons.foreach_set("use_smooth", [True] * len(faces))
        # Embedded materials and externally bound atlases both need UVs.
        if any(u or v for u, v in uv):
            channel = data.uv_layers.new()
            channel.data.foreach_set(
                "uv", [v for loop in data.loops for v in uv[loop.vertex_index]]
            )

        if key.startswith(("Complexion", "Gorget", "Honed", "Spaulder", "Homespun")):
            # Weld the pole and back seam after assigning loop UVs so
            # Blender shades the skull continuously across the UV cut.
            bm = bmesh.new()
            bm.from_mesh(data)
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-6)
            bm.normal_update()
            bm.to_mesh(data)
            bm.free()
            data.update()
        data.materials.append(materials[key])
        obj = bpy.data.objects.new(name + key, data)
        collection.objects.link(obj)
        obj.parent = parent


# A single registry keeps the editable .blend and the GLB export in sync.
import mantle_rig

BODY_ACTIONS = {
    0: mantle_rig.knight_actions,
    1: mantle_rig.ranger_actions,
    2: mantle_rig.axe_actions,
    3: mantle_rig.cleric_actions,
    4: lambda rig: mantle_rig.company_ranger(rig, 4),
    5: lambda rig: mantle_rig.knight_actions(rig, 5),
    6: lambda rig: mantle_rig.cleric_actions(rig, 6),
    7: lambda rig: mantle_rig.axe_actions(rig, 7),
    8: lambda rig: mantle_rig.knight_actions(rig, 8),
    9: lambda rig: mantle_rig.company_ranger(rig, 9),
    17: lambda rig: mantle_rig.company_ranger(rig, 17),
    10: lambda rig: mantle_rig.great_axe_actions(rig, 10),
    11: lambda rig: mantle_rig.cleric_actions(rig, 11),
    12: mantle_rig.outlaw_actions,
    13: mantle_rig.raider_actions,
    14: mantle_rig.blackguard_actions,
    15: lambda rig: mantle_rig.great_axe_actions(rig, 15),
    18: lambda rig: mantle_rig.cleric_actions(rig, 18),
    19: lambda rig: mantle_rig.elf_ranger(rig, 19),
    20: lambda rig: mantle_rig.knight_actions(rig, 20),
    21: lambda rig: mantle_rig.cleric_actions(rig, 21),
    22: lambda rig: mantle_rig.axe_actions(rig, 22),
    23: lambda rig: mantle_rig.knight_actions(rig, 23),
    24: lambda rig: mantle_rig.elf_ranger(rig, 24),
    25: lambda rig: mantle_rig.axe_actions(rig, 25),
    26: lambda rig: mantle_rig.cleric_actions(rig, 26),
    27: lambda rig: mantle_rig.elf_ranger(rig, 27),
    28: lambda rig: mantle_rig.knight_actions(rig, 28),
    29: lambda rig: mantle_rig.knight_actions(rig, 29),
    30: lambda rig: mantle_rig.karth_ranger(rig, 30),
    31: lambda rig: mantle_rig.axe_actions(rig, 31),
    32: lambda rig: mantle_rig.cleric_actions(rig, 32),
    33: lambda rig: mantle_rig.axe_actions(rig, 33),
    34: lambda rig: mantle_rig.karth_ranger(rig, 34),
    35: lambda rig: mantle_rig.knight_actions(rig, 35),
    36: lambda rig: mantle_rig.cleric_actions(rig, 36),
    37: lambda rig: mantle_rig.knight_actions(rig, 37),
    38: lambda rig: mantle_rig.great_axe_actions(rig, 38),
    39: lambda rig: mantle_rig.cinder_ranger(rig, 39),
    40: lambda rig: mantle_rig.axe_actions(rig, 40),
    41: lambda rig: mantle_rig.cleric_actions(rig, 41),
    42: lambda rig: mantle_rig.knight_actions(rig, 42),
    43: lambda rig: mantle_rig.cinder_ranger(rig, 43),
    44: lambda rig: mantle_rig.axe_actions(rig, 44),
    45: lambda rig: mantle_rig.knight_actions(rig, 45),
    46: lambda rig: mantle_rig.cleric_actions(rig, 46),
    47: lambda rig: mantle_rig.cinder_ranger(rig, 47),
    48: lambda rig: mantle_rig.axe_actions(rig, 48),
    49: lambda rig: mantle_rig.cleric_actions(rig, 49),
    50: lambda rig: mantle_rig.elf_ranger(rig, 50),
    51: lambda rig: mantle_rig.knight_actions(rig, 51),
    52: lambda rig: mantle_rig.knight_actions(rig, 52),
    53: lambda rig: mantle_rig.cleric_actions(rig, 53),
    54: lambda rig: mantle_rig.great_axe_actions(rig, 54),
    55: lambda rig: mantle_rig.axe_actions(rig, 55),
    56: mantle_rig.skulker_actions,
    57: lambda rig: mantle_rig.cleric_actions(rig, 57),
    58: mantle_rig.vorga_actions,
    59: lambda rig: mantle_rig.knight_actions(rig, 59),
    **{i: lambda rig, uid=i: mantle_rig.mage_actions(rig, uid) for i in range(60, 64)},
    65: lambda rig: mantle_rig.mage_actions(rig, 65),
    66: lambda rig: mantle_rig.mage_actions(rig, 66),
    67: mantle_rig.titan_actions,
}


def export(path, objects):
    animated = path.stem.isdecimal() and int(path.stem) in BODY_ACTIONS
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    # Keep the running game on a complete asset while Blender writes.
    # Avoid touching unchanged files that Vite or a viewer may have open.
    from tempfile import TemporaryDirectory
    from filecmp import cmp

    with TemporaryDirectory(dir=WORK) as tmp:
        staged = Path(tmp) / path.name
        result = bpy.ops.export_scene.gltf(
            filepath=str(staged),
            use_selection=True,
            export_format="GLB",
            export_extras=True,
            export_texcoords=True,
            export_yup=True,
            export_apply=False,
            **({
                "export_animation_mode": "NLA_TRACKS",
                "export_optimize_animation_keep_anim_armature": False,
                # Rowan's face needs the lossless board-models Meshopt pass.
                "export_meshopt_compression_enable": path.stem == "0",
            } if animated else {}),
        )
        if "FINISHED" not in result or not staged.is_file():
            raise RuntimeError(f"GLB export failed for {path.name}")
        if animated:
            mantle_rig.attach_cloth(staged, {
                bone.name: list(bone["focus"]) for obj in objects
                if obj.type == "ARMATURE" for bone in obj.data.bones if "focus" in bone
            })
        if not path.exists() or not cmp(staged, path, shallow=False):
            try:
                staged.replace(path)
            except PermissionError:
                # A Windows dev server may permit writing but deny renames
                # for a file it still has open. Retain the old bytes for
                # recovery and truncate only after writing the complete GLB.
                if sys.platform != "win32" or not path.is_file():
                    raise
                payload = staged.read_bytes()
                with path.open("r+b") as output:
                    old = output.read()
                    try:
                        output.seek(0)
                        output.write(payload)
                        output.truncate()
                        output.flush()
                    except OSError:
                        output.seek(0)
                        output.write(old)
                        output.truncate()
                        raise


if __name__ == "__main__":
    # Pass -- 9 1 to iterate on individual models without replacing the packed company.
    selected = (
        set(map(int, sys.argv[sys.argv.index("--") + 1 :]))
        if "--" in sys.argv
        else set()
    )
    if not selected.issubset(i for i, name in enumerate(names) if name):
        raise ValueError("Expected IDs from the original company")
    solo = len(selected) == 1 and selected.issubset(BODY_ACTIONS)
    for idx, title in enumerate(names):
        if title is None or (selected and idx not in selected):
            continue
        atlas = "flame-and-shadow.webp" if idx in (17, 18) else "knights.webp"
        plate_path = (
            "flame-and-shadow-full.webp"
            if idx in (17, 18)
            else f"company-{idx//4}.webp"
        )
        collection = bpy.data.collections.new(title)
        bpy.context.scene.collection.children.link(collection)
        rng = Random(153 + idx)
        hx, crown, chin, radius, eyes, nose, ch, belt, knee = guides[idx]
        helm = idx in HELMETS
        slender = idx in (1, 3, 4, 6, 9, 11)
        width = [
            91,
            69,
            103,
            68,
            76,
            109,
            69,
            91,
            97,
            69,
            106,
            68,
            79,
            107,
            94,
            101,
            None,
            91,
            83,
        ][idx]
        trim = BRASS if idx in (0, 1, 2, 4, 5, 7) else GOLD
        if 12 <= idx <= 15:
            trim = "Onyx" if idx >= 14 else BRASS
        gem = "Aqua" if idx == 6 else "Ruby" if idx in (8, 9, 10) else trim
        if idx >= 14:
            gem = "Ruby"
        if idx == 18:
            gem = "Witchfire"
        if idx in (0, 7, 11, 14, 15):
            steel = painted_material("Honed" + title, METAL, surfaces.steel(idx))
        if idx == 4:
            mail_sleeve = chain_mail()
        else:
            pauldron = painted_material(
                "Spaulder" + title, METAL, surfaces.pauldron(idx)
            )
        harness = painted_material("Harness" + title, METAL, surfaces.harness(idx))
        if idx in surfaces.HAIR:
            fiber_mat = painted_material("Tresses" + title, LOCK, surfaces.fibres(idx))
        if idx == 15:
            shroud = painted_material("CowlDread", CLOTH, surfaces.cowl(idx))
        if idx in surfaces.FUR:
            pelt = painted_material("Pelt" + title, WEAVE, surfaces.fibres(idx, True))
        groups = defaultdict(lambda: ([], [], []))
        bones = {}
        joint("Root", None, (0, 840, 0))
        body()
        tabard()
        for side, s in (("R", -1), ("L", 1)):
            leg(s)
            arm(s)
        head()
        if dawn_fit() and idx != 11:
            fit_rig(offset_stance)
        build_meshes()
        if idx == 11:
            # Keep each shard's geometry in head coordinates but recenter the
            # independent relic at cheek level for the ceremony and turntable.
            relic = [ob for ob in collection.objects if ob.name.startswith("Helm")]
            for ob in relic:
                ob.parent = None
                ob.location.z = -62 * 0.00265
            export(BASE / "public" / "helm.glb", relic)
            for ob in relic:
                ob.parent = bones["Head"][0]
                ob.location.z = 0
        if idx in BODY_ACTIONS:
            mantle_rig.bind_cloth(collection, bones["Mantle"][0], collection.objects["MantleBrocade" + title])
            lining = materials["Chainmail" if idx in (0, 4, 7, 13, 14) else "Leather"]
            rig = mantle_rig.bind_body(collection, bones, lining)
            BODY_ACTIONS[idx](rig)
        export(OUT / f"{idx}.glb", collection.objects)
        # Link the same texture plates locally for Blender's material preview.
        # Shared GLB textures are resolved once per sheet by the browser.
        image = bpy.data.images.load(
            str(BASE / "public" / plate_path), check_existing=True
        )
        portraits = bpy.data.images.load(
            str(BASE / "public" / atlas), check_existing=True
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
        bones["Root"][0].location.x = 0 if solo else (idx - 9) * 1.32
        print(
            title, sum(len(faces) * 2 for _, faces, _ in groups.values()), "triangles"
        )
    bpy.ops.object.select_all(action="DESELECT")
    # Open the editable source facing the company, with the shared sheets and baked portraits packed.
    for screen_area in bpy.context.screen.areas:
        if screen_area.type == "VIEW_3D":
            viewport = screen_area.spaces.active
            viewport.overlay.show_overlays = False
            viewport.shading.type = "MATERIAL"
            viewport.region_3d.view_perspective = "ORTHO"
            viewport.region_3d.view_rotation = (sqrt(0.5), sqrt(0.5), 0, 0)
            viewport.region_3d.view_distance = 3 if solo else 16
            viewport.region_3d.view_location = (0, 0, 1.1)
    if not selected or solo:
        bpy.ops.file.pack_all()
        scene_name = (names[next(iter(selected))] if selected else "Company") + ".blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK / scene_name), compress=True)
