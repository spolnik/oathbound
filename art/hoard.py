"""Ashwing's hoard. Blender 5.3, authored in game axes (+Y up, +Z front)."""

from math import cos, sin, tau, pi
from pathlib import Path
from collections import defaultdict
from mathutils import Vector as V
import bpy
import bmesh

root = Path(__file__).resolve().parents[1]
out = root / "public" / "hoard"
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def metal(name, rgb, rough=0.32, metallic=0.82, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    ports = m.node_tree.nodes["Principled BSDF"].inputs
    ports["Base Color"].default_value = (*rgb, 1)
    ports["Roughness"].default_value = rough
    ports["Metallic"].default_value = metallic
    if glow:
        ports["Emission Color"].default_value = (*rgb, 1)
        ports["Emission Strength"].default_value = glow
    return m


gold = metal("Honey gold", (0.62, 0.26, 0.065), 0.245)
bright = metal("Pale electrum", (0.98, 0.64, 0.27), 0.21)
bronze = metal("Aged bronze", (0.32, 0.107, 0.035), 0.37)
black = metal("Blackened iron", (0.047, 0.031, 0.034), 0.29)
steel = metal("Tempered steel", (0.32, 0.35, 0.42), 0.28)
edge = metal("Honed steel", (0.77, 0.83, 0.94), 0.21)
leather = metal("Ox blood", (0.08, 0.013, 0.008), 0.61, 0.04)
hot = metal("Fire", (0.99, 0.165, 0.003), 0.18, 0.19, 1.8)
garnets = [
    metal("Garnet " + str(i), c, 0.15, 0.55, l)
    for i, (c, l) in enumerate(
        [
            ((0.068, 0.001, 0.001), 0.065),
            ((0.28, 0.004, 0.002), 0.26),
            ((0.61, 0.025, 0.002), 0.38),
            ((0.86, 0.128, 0.008), 0.69),
        ]
    )
]
parts = defaultdict(lambda: ([], [], []))


def shape(mat, points, faces, smooth=False):
    v, f, s = parts[mat]
    first = len(v)
    v.extend((x, -z, y) for x, y, z in points)
    for face in faces:
        f.append([first + i for i in face])
        s.append(smooth)


def surface(m, rows, smooth=True, closed=False):
    n = len(rows[0])
    faces = []
    for i in range(len(rows) if closed else len(rows) - 1):
        a, b = i * n, (i + 1) % len(rows) * n
        for j in range(n):
            k = (j + 1) % n
            faces.append((a + j, a + k, b + k, b + j))
    if not closed:
        last = (len(rows) - 1) * n
        faces.extend([list(reversed(range(n))), list(range(last, last + n))])
    shape(m, [v for row in rows for v in row], faces, smooth)


def circle(n):
    return [tau * i / n for i in range(n)]


def tube(m, ps, r, n=7, loop=False, smooth=True):
    points = list(map(V, ps))
    rows = []
    for i, p in enumerate(points):
        tangent = (
            points[(i + 1) % len(ps) if loop else min(i + 1, len(ps) - 1)]
            - points[i - 1 if loop or i else 0]
        ).normalized()
        if not i:
            axis = V((0, 0, 1)) if abs(tangent.z) < 0.87 else V((0, 1, 0))
        side = tangent.cross(axis).normalized()
        axis = side.cross(tangent).normalized()
        width = r[i] if isinstance(r, list) else r
        rows.append([p + width * (side * cos(a) + axis * sin(a)) for a in circle(n)])
    surface(m, rows, smooth, loop)


def arc(m, pts, r, n=8, count=16):
    # Quadratic and cubic gold wires taper at the tips.
    def mix(seq, t):
        while len(seq) > 1:
            seq = [a * (1 - t) + b * t for a, b in zip(seq, seq[1:])]
        return seq[0]

    ts = [i / count for i in range(count + 1)]
    tube(m, [mix(list(map(V, pts)), t) for t in ts], [mix(r, t) for t in ts], n)


def bead(m, p, r):
    x, y, z = p
    surface(
        m,
        [
            [
                (x + cos(b) * r * cos(a), y + sin(b) * r, z + cos(b) * r * sin(a))
                for a in circle(8)
            ]
            for b in (-1.52, -0.96, -0.43, 0, 0.43, 0.96, 1.52)
        ],
    )


def jewel(x, y, z, w, h, d, pear=0, side=1, stones=garnets):
    # Carved collet with a scalloped seat and two concentric rows of facets.
    def cut(a, k, f):
        return (
            x + w * k * cos(a) * (1 - pear * sin(a)),
            y + h * k * sin(a),
            z + side * d * f,
        )

    for m, rows in [
        (black, [(0.79, -0.67), (1.21, -0.26), (1.19, 0.07), (1, 0.1)]),
        (gold, [(1.20, -0.12), (1.25, 0.04), (1.18, 0.19), (1.02, 0.16)]),
    ]:
        surface(m, [[cut(a, k, f) for a in circle(24)] for k, f in rows])
    tube(bright, [cut(a, 1.055, 0.16) for a in circle(36)], w * 0.047, 6, True)
    angles = circle(12)
    prev = [cut(a, 1.04, 0.13) for a in angles]
    for j, (k, f) in enumerate([(0.94, 0.43), (0.63, 0.86), (0.48, 1)]):
        row = [cut(a + (0.26 if j == 1 else 0), k, f) for a in angles]
        for i in range(12):
            idx = (i * 5 + j * 7 + i // 3) % 4
            shape(stones[idx], [prev[i - 1], prev[i], row[i], row[i - 1]], [(0, 1, 2)])
            shape(
                stones[(idx + 1 + i % 2) % 4],
                [prev[i - 1], prev[i], row[i], row[i - 1]],
                [(0, 2, 3)],
            )
        prev = row
    for i in range(12):
        shape(
            stones[(i * 3 + i // 3) % 4],
            [prev[i - 1], prev[i], cut(0, 0, 1.08)],
            [(0, 1, 2)],
        )
    for a in circle(6):
        bead(bright, cut(a + 0.26, 1, 0.4), w * 0.092)


def seal(key):
    bpy.ops.object.select_all(action="DESELECT")
    for mat, (points, faces, smooth) in parts.items():
        mesh = bpy.data.meshes.new(mat.name)
        mesh.from_pydata(points, [], faces)
        mesh.materials.append(mat)
        mesh.polygons.foreach_set("use_smooth", smooth)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(key + " " + mat.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(out / (key + ".glb")),
        use_selection=True,
        export_format="GLB",
        export_yup=True,
    )
    parts.clear()


def signet():
    # The shoulders thicken as they approach the bezel, leaving a round bore.
    def ring(a, t, offset=0):
        face = ((1 + cos(a)) / 2) ** 5
        r = 0.818 + 0.158 * face + 0.044 * (1 - t * t) + offset
        return (sin(a) * r, t * (0.164 + 0.212 * face), cos(a) * r)

    rows = []
    for a in circle(80):
        row = [ring(a, t) for t in (-1, -0.86, -0.72, 0, 0.72, 0.86, 1)]
        rows.append(
            row
            + [(0.704 * sin(a), row[-1][1] * s, 0.704 * cos(a)) for s in (0.91, -0.91)]
        )
    surface(bronze, rows, False, True)
    for s in [-1, 1]:
        for t, r, m in [(1, 0.034, gold), (0.79, 0.013, bright), (0.63, 0.019, black)]:
            tube(m, [ring(a, t * s) for a in circle(80)], r, 8, True)
        for i in range(14):
            a = s * (0.5 + i * 0.192)
            for k in [-1, 1]:
                tube(
                    gold,
                    [
                        ring(a + s * 0.142 * f, k * 0.63 * f, 0.008)
                        for f in [0, 0.3, 0.68, 1]
                    ],
                    [0.018, 0.034, 0.028, 0.004],
                )
            bead(bright, ring(a, 0, 0.025), 0.023)
        arc(
            black,
            [
                (s * 0.64, 0, 0.66),
                (s * 0.58, 0.35, 1.13),
                (s * 0.31, 0.53, 1.24),
                (s * 0.215, 0.62, 1.05),
            ],
            [0.18, 0.148, 0.055, 0.003],
            12,
        )
        arc(
            gold,
            [
                (s * 0.68, -0.08, 0.72),
                (s * 0.57, 0.28, 1.22),
                (s * 0.30, 0.51, 1.31),
                (s * 0.22, 0.61, 1.07),
            ],
            [0.066, 0.071, 0.011, 0.002],
        )
        for k in [-1, 1]:
            arc(
                gold,
                [
                    (s * 0.79, 0, 0.5),
                    (s * 0.47, k * 0.13, 1.16),
                    (s * 0.57, k * 0.53, 1),
                    (s * 0.09, k * 0.43, 1.09),
                ],
                [0.05, 0.132, 0.045, 0.009],
            )
        jewel(s * 0.47, -0.124, 1.011, 0.095, 0.123, 0.114)
        for i in range(6):
            bead(
                bright,
                (
                    s * (0.47 - 0.057 * i),
                    -0.30 - 0.079 * sin(i * 0.5),
                    1.03 + 0.014 * i,
                ),
                0.03,
            )
    jewel(0, 0, 1.035, 0.328, 0.405, 0.267)
    seal("signet")


def links():
    # Interlocking bail and short lengths of chain.
    for s in [-1, 1]:
        for i in range(7):
            x = s * (0.074 + 0.128 * i)
            y = 0.94 + i * 0.073
            tilt = 1.19 if i % 2 == 0 else 0.19
            tube(
                gold,
                [
                    (
                        x + s * (0.085 * cos(a) - 0.025 * sin(a) * cos(tilt)),
                        y + 0.049 * cos(a) + 0.045 * sin(a) * cos(tilt),
                        0.054 * sin(a) * sin(tilt),
                    )
                    for a in circle(16)
                ],
                0.016,
                6,
                True,
            )


def reliquary():
    for side in [-1, 1]:
        jewel(0, -0.018, 0.117 * side, 0.308, 0.50, 0.217, 0.43, side)
        for s in [-1, 1]:
            for i, (r, m) in enumerate(
                [(0.054, bronze), (0.036, gold), (0.011, bright)]
            ):
                arc(
                    m,
                    [
                        (0, 0.89, side * 0.046),
                        (s * (0.30 + i * 0.10), 0.35, side * 0.07),
                        (s * (0.98 - i * 0.077), -0.29, side * 0.15),
                        (0, -0.758, side * 0.052),
                    ],
                    [0.018, r * 1.35, r * 1.54, 0.013],
                )
            arc(
                gold,
                [
                    (0, 0.79, side * 0.075),
                    (s * 0.54, 0.76, side * 0.13),
                    (s * 0.39, 0.026, side * 0.26),
                    (s * 0.175, 0.09, side * 0.312),
                ],
                [0.057, 0.022, 0.053, 0.001],
            )
            for i in range(3):
                x = 0.37 + i * 0.069
                arc(
                    black,
                    [
                        (s * 0.30, -0.46, side * 0.081),
                        (s * x, -0.29, side * 0.16),
                        (s * (x + 0.035), 0.23, side * 0.13),
                        (s * (x + 0.091), 0.48 - i * 0.12, side * 0.08),
                    ],
                    [0.036, 0.094, 0.035, 0.003],
                )
                arc(
                    gold,
                    [
                        (s * 0.29, -0.46, side * 0.138),
                        (s * (x - 0.02), -0.29, side * 0.241),
                        (s * (x + 0.018), 0.23, side * 0.158),
                        (s * (x + 0.091), 0.48 - i * 0.12, side * 0.08),
                    ],
                    [0.023, 0.014, 0.015, 0.001],
                )
            for i in range(10):
                a = -1.38 + i * 0.206
                bead(
                    bright,
                    (s * 0.494 * cos(a), -0.14 + 0.478 * sin(a), side * 0.171),
                    0.022,
                )
            jewel(s * 0.413, -0.231, side * 0.173, 0.064, 0.091, 0.069, 0.17, side)
        jewel(0, 0.587, side * 0.124, 0.079, 0.114, 0.057, 0, side)
        jewel(0, -0.62, side * 0.115, 0.083, 0.086, 0.092, 0, side)
    for y, r in [(0.859, 0.106), (-0.78, 0.061)]:
        tube(
            gold, [(r * cos(a), y + r * sin(a), 0) for a in circle(24)], 0.029, 9, True
        )
    links()
    tube(
        gold,
        [(0, -0.86 + 0.069 * sin(a), 0.048 * cos(a)) for a in circle(20)],
        0.019,
        7,
        True,
    )
    tube(
        black,
        [(0, y, 0) for y in [-0.91, -0.966, -1.02, -1.216]],
        [0.018, 0.09, 0.091, 0.002],
        7,
        False,
        False,
    )
    for s in [-1, 1]:
        arc(
            bright,
            [(s * 0.018, -0.93, 0), (s * 0.096, -0.972, 0.122), (0, -1.1, 0.051)],
            [0.025, 0.012, 0.001],
        )
    seal("reliquary")


def blade():
    # Grip at origin. Steel facets surround a dark central fuller.
    levels = [
        (0.109, 0.041),
        (0.219, 0.061),
        (0.254, 0.048),
        (0.297, 0.055),
        (0.354, 0.045),
        (0.817, 0.034),
        (0.931, 0.021),
        (0.999, 0.0004),
    ]
    for s in [-1, 1]:
        for f in [-1, 1]:
            for a, b, da, db, m in [
                (0, 0.255, 0.11, 0.21, black),
                (0.255, 0.31, 0.21, 0.33, gold),
                (0.31, 0.72, 0.33, 0.23, steel),
                (0.72, 1, 0.23, 0, edge),
            ]:
                points = [
                    (s * x * w, h, f * d * w)
                    for h, w in levels
                    for x, d in [(a, da), (b, db)]
                ]
                shape(
                    m,
                    points,
                    [
                        (
                            (i, i + 1, i + 3, i + 2)
                            if s * f == 1
                            else (i, i + 2, i + 3, i + 1)
                        )
                        for i in range(0, len(points) - 2, 2)
                    ],
                )
        tube(
            hot,
            [(0, h, s * w * 0.139) for h, w in levels[:-1]],
            [0.003, 0.006, 0.003, 0.004, 0.0024, 0.0011, 0.0002],
            5,
        )
        for i in range(8):
            y = 0.285 + i * 0.043
            for f in [-1, 1]:
                tube(
                    bright,
                    [
                        (0, y, s * 0.012),
                        (f * 0.016, y + 0.022, s * 0.015),
                        (f * 0.022, y + 0.019, s * 0.015),
                    ],
                    [0.0011, 0.0017, 0.0002],
                )
        for f in [-1, 1]:
            arc(
                black,
                [
                    (0, 0.113, 0),
                    (s * 0.104, 0.097, 0),
                    (s * 0.193, 0.181, 0),
                    (s * 0.232, 0.224, 0),
                ],
                [0.064, 0.035, 0.014, 0.0008],
                10,
            )
            arc(
                gold,
                [
                    (0, 0.094, f * 0.037),
                    (s * 0.121, 0.063, f * 0.036),
                    (s * 0.177, 0.096, f * 0.021),
                    (s * 0.206, 0.158, f * 0.002),
                ],
                [0.028, 0.013, 0.012, 0.0006],
            )
            arc(
                bright,
                [
                    (0, 0.153, f * 0.04),
                    (s * 0.109, 0.12, f * 0.033),
                    (s * 0.16, 0.169, f * 0.02),
                    (s * 0.225, 0.22, 0),
                ],
                [0.015, 0.009, 0.005, 0.0004],
            )
            arc(
                bronze,
                [
                    (0, 0.085, f * 0.045),
                    (s * 0.093, 0.134, f * 0.042),
                    (s * 0.068, 0.239, f * 0.03),
                    (0, 0.31, f * 0.016),
                ],
                [0.018, 0.022, 0.012, 0.0003],
            )
            arc(
                gold,
                [
                    (0, 0.081, f * 0.052),
                    (s * 0.08, 0.14, f * 0.067),
                    (s * 0.028, 0.20, f * 0.047),
                    (s * 0.077, 0.265, f * 0.012),
                ],
                [0.018, 0.013, 0.009, 0.0001],
            )
            for i in range(5):
                x = 0.079 + 0.019 * i
                bead(
                    gold,
                    (s * x, 0.123 + i * i * 0.00157, f * (0.031 - 0.0039 * i)),
                    0.006 - 0.00037 * i,
                )
        jewel(0, 0.145, s * 0.057, 0.039, 0.061, 0.031, 0.14, s)
        jewel(0, -0.142, s * 0.026, 0.022, 0.032, 0.018, 0, s)
    tube(leather, [(0, -0.132, 0), (0, 0, 0), (0, 0.106, 0)], [0.022, 0.018, 0.024], 16)
    for i in range(23):
        y = -0.113 + i * 0.009
        tube(
            gold if i % 5 == 1 else black,
            [(0.021 * cos(a), y + 0.004 * sin(a), 0.021 * sin(a)) for a in circle(16)],
            0.0032,
            6,
            True,
        )
    tube(
        bronze,
        [(0, y, 0) for y in [-0.196, -0.152, -0.112, -0.098]],
        [0.001, 0.038, 0.03, 0.021],
        10,
        False,
        False,
    )
    for y in [-0.117, -0.102, 0.067, 0.078]:
        tube(
            bright,
            [(0.026 * cos(a), y, 0.026 * sin(a)) for a in circle(20)],
            0.005,
            7,
            True,
        )
    seal("coalheart")


if __name__ == "__main__":
    signet()
    reliquary()
    blade()
