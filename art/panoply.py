"""Six wearable houses of plate. Run in Blender 5.3 from the repository root.
Dimensions in millimetres. Y up, Z forward. The dorsal plate faces local +Z.
"""

from pathlib import Path
import sys
from math import sin, cos, pi, tau, sqrt

sys.path.insert(0, str(Path(__file__).parent))
from hoard import bpy, bmesh, parts, surface, tube, arc, shape, circle, bead, V, out

LINER, IRON, PLATE, EDGE, BRASS, GILT, LACQUER, GLASS, GEM = range(9)
BASTION, KITE, SPIRE, DAWN, ECLIPSE, PYRE = range(6)
houses = ["bastion", "kite", "spire", "dawn", "eclipse", "pyre"]


def forge(name):
    # One draw per articulated part. U is the inlay metal index. V encodes
    # hand-hammered variation carried through the GLB to the shader palette.
    mesh = bpy.data.meshes.new(name)
    pts, polys, smooth, keys = [], [], [], []
    for key, (p, f, s) in parts.items():
        polys.extend([[len(pts) + i for i in face] for face in f])
        pts.extend(p)
        smooth.extend(s)
        keys.extend([key] * len(p))
    mesh.from_pydata(pts, [], polys)
    mesh.polygons.foreach_set("use_smooth", smooth)
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        i = loop.vertex_index
        x, y, z = pts[i]
        uv.data[loop.index].uv = (
            keys[i],
            0.91
            + 0.065 * cos(0.097 * x + 0.19 * y) * sin(0.145 * z)
            + 0.045 * sin(0.7 * x - 0.19 * z),
        )
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    parts.clear()


def ridge(m, ps, width, depth, axis=(0, 0, 1)):
    # A folded plate with a sharp central rib and chamfered margins.
    rows = []
    for i, p in enumerate(ps):
        v = V(p)
        a = (V(ps[min(i + 1, len(ps) - 1)]) - V(ps[max(0, i - 1)])).normalized()
        b = a.cross(V(axis)).normalized()
        c = b.cross(a).normalized()
        w = width[i]
        d = depth * (0.08 + 0.92 * w / max(width))
        rows.append(
            [
                v + b * (u * w) + c * (t * d)
                for u, t in [
                    (-1, 0),
                    (-0.78, 0.42),
                    (0, 1),
                    (0.78, 0.42),
                    (1, 0),
                    (0, -0.52),
                ]
            ]
        )
    surface(m, rows, False)


def brooch(x, y, z, r, axis=(0, 0, 1)):
    a = V(axis).normalized()
    b = V((0, 1, 0))
    c = b.cross(a)
    for m, steps, n in [
        (BRASS, [(0, 1), (0.13, 1), (0.24, 0.87)], 16),
        (IRON, [(0.22, 0.91), (0.32, 0.85)], 12),
        (GILT, [(0.29, 0.72), (0.39, 0.68)], 12),
        (GEM, [(0.38, 0.6), (0.6, 0.52), (0.75, 0.29)], 8),
    ]:
        surface(
            m,
            [
                [
                    V((x, y, z)) + r * (a * d + f * (c * cos(t) + b * (1.16 * sin(t))))
                    for t in circle(n)
                ]
                for d, f in steps
            ],
            False,
        )


def helm(h):
    # The coif, rear lames and ocular are separate layers behind the moving visor.
    point = [8, 31, 56, 17, 28, 12][h]
    flute = [8, 6, 9, 12, 5, 7][h]

    def shell(m, levels, offset=0):
        surface(
            m,
            [
                [
                    (
                        sin(a) * (x + offset),
                        y + cos(a) * bend,
                        (z + offset) * cos(a) - 8,
                    )
                    for a in circle(40)
                ]
                for y, x, z, bend in levels
            ],
        )

    shell(
        LINER,
        [
            (-115, 70, 72, 0),
            (5, 99, 104, 0),
            (98, 104, 115, 0),
            (153, 125, 131, 3),
            (225, 131, 144, 0),
        ],
    )
    for i in range(3):
        y = 9 + 45 * i
        w = 123 + 9 * i
        angles = [1.42 + j * (tau - 2.84) / 32 for j in range(33)]

        def nape(a, rise, d):
            r = w + 5 + d - rise * 0.17
            return (r * sin(a), y + rise - 24 * cos(a), (r + 5) * cos(a) - 8)

        surface(
            [IRON, PLATE, IRON][i],
            [
                [
                    nape(a, v, d)
                    for v, d in [(0, -8), (0, 1), (6, 2), (39, 0), (68, -3), (68, -10)]
                ]
                for a in angles
            ],
        )
        tube(BRASS, [nape(a, 3, 1) for a in angles], 3.7, 6)
        for a in angles[::4]:
            bead(GILT, nape(a, 14, 2), 3.6)

    def crown(a, t, off=0):
        q = cos(t * pi / 2) ** [0.43, 0.91, 1.12, 0.84, 0.83, 0.68][h]
        r = q * (141 + 5 * cos(a * flute) * sin(t * pi)) + off
        return (
            sin(a) * r,
            191 + 156 * sin(t * pi / 2) + point * t**4 + cos(a) * 9 * (1 - t),
            (r + 16 * q) * cos(a) - 8 - 34 * t**3,
        )

    surface(
        PLATE,
        [
            [crown(a, t) for a in circle(flute * 6)]
            for t in [0, 0.12, 0.23, 0.38, 0.55, 0.69, 0.8, 0.9, 0.97, 0.999]
        ],
    )
    for a in circle(flute):
        tube(
            BRASS,
            [crown(a, i / 10, 1) for i in range(10)],
            [4.5, 4, 3.8, 3.4, 2.7, 2.5, 2, 1.8, 1.2, 0.3],
            5,
        )
    shell(LACQUER, [(184, 144, 159, 9), (207, 144, 159, 9)])
    for y in (184, 206):
        shell(GILT, [(y - 3, 146, 160, 9), (y + 3, 146, 160, 9)])
    for a in circle(24):
        bead(BRASS, (145 * sin(a), 195 + cos(a) * 9, 160 * cos(a) - 8), 4.3)

    # The central keel, eye line and fluting change with each helm.
    def face(a, t, off=0):
        k = max(0, 1 - abs(a) / 1.44)
        z = [27, 68, 42, 30, 40, 44][h]
        r = 128 + 20 * t + off + 2 * cos(16 * a) * sin(t * pi)
        drop = [10, 31, 37, 18, 29, 21][h]
        return (
            r * sin(a),
            (21 + 154 * t)
            - k**2 * drop
            + 10 * t * cos(a * 2.7)
            + t * 7 * sin(abs(a) * 3.3),
            (r + 11) * cos(a) - 7 + z * k**2 * (1 + 0.31 * sin(t * pi)),
        )

    def wrap(m, start, end, lo, hi, off, n=34):
        # Wrap around the chin with real side walls and a dark inner edge.
        rows = []
        for i in range(n + 1):
            a = start + (end - start) * i / n
            rows.append(
                [
                    face(a, t, d)
                    for t, d in [
                        (lo, off - 5),
                        (lo, off),
                        (lo + 0.03 * (hi - lo), off + 2),
                        ((lo + hi) / 2, off + 2),
                        (hi, off),
                        (hi, off - 5),
                    ]
                ]
            )
        surface(m, rows)

    wrap(PLATE, -1.47, 1.47, 0, 1, 0)
    wrap(GILT, -1.47, 1.47, 0, 0.044, 2)
    wrap(EDGE, -1.47, 1.47, 0.942, 1, 2)
    wrap(BRASS, -0.05, 0.05, 0, 1, 4, 4)
    for s in (-1, 1):
        count = [6, 5, 4, 5, 4, 5][h]
        for i in range(count):
            a = 0.19 + i * 0.91 / count
            lo = 0.17 + 0.13 * abs(i - 2) / 4
            hi = [
                0.74 - i * 0.035,
                0.57 + i * 0.042,
                0.79 - i * 0.07,
                0.51 + 0.23 * sin(i * 0.58),
                0.68 - 0.14 * cos(i * 1.17),
                0.82 - i * 0.049,
            ][h]
            if h == BASTION:
                for j in range(3):
                    wrap(
                        LINER,
                        s * a,
                        s * (a + 0.081),
                        0.2 + j * 0.2,
                        0.29 + j * 0.2,
                        5,
                        3,
                    )
                continue

            def slit(t, u, off):
                slant = [0, 0.18, 0.015, 0, -0.08, -0.14][h]
                return face(s * (a + t * slant + u), lo + t * (hi - lo), off)

            widths = (
                [0.009, 0.095, 0.108, 0.086, 0.009]
                if h != ECLIPSE
                else [0.009, 0.065, 0.123, 0.14, 0.12]
            )
            surface(
                LINER,
                [
                    [
                        slit(j / 4, offset, d)
                        for offset, d in [
                            (-w / 2, -1),
                            (-w / 2, 5),
                            (w / 2, 5),
                            (w / 2, -1),
                        ]
                    ]
                    for j, w in enumerate(widths)
                ],
                False,
            )
            tube(
                GILT,
                [slit(j / 4, w / 2 + 0.011, 6) for j, w in enumerate(widths)],
                [1.3, 1.9, 2, 1.8, 1],
                5,
            )
        brooch(144 * s, 173, 10, 31, (s, 0, 0))
        for i in range(2):
            tube(
                GILT if i == 0 else BRASS,
                [
                    face(s * a, 0.091 + i * 0.037, 5)
                    for a in [0.14, 0.38, 0.66, 0.92, 1.12, 1.32]
                ],
                1.3,
                4,
            )
        # Paired brows follow the fluted dome. A gold nasal closes the eye slit in the middle.
        tube(
            IRON,
            [face(s * a, 1.04, 0) for a in (0.06, 0.26, 0.56, 0.81, 1.15, 1.38)],
            [7, 5, 4, 4, 6, 9],
            6,
        )
        for i in range(4):
            a = 0.21 + i * 0.23
            bead(GILT, face(s * a, 0.85, 3), 3.8)
        for i in range(4):
            path = [
                crown(
                    s * (0.055 + i * 0.24 + v * v * 0.46),
                    0.08 + v * (0.6 - i * 0.075),
                    3,
                )
                for v in [k / 10 for k in range(11)]
            ]
            tube(BRASS, path, [1.4 + sin(pi * t / 10) * 1.6 for t in range(11)], 5)
    ridge(
        BRASS,
        [
            (0, 101, face(0, 0.65)[2] + 1),
            (0, 159, face(0, 1)[2] + 3),
            (0, 203, 159),
            (0, 231, 144),
        ],
        [6, 12, 16, 6],
        6,
    )
    brooch(0, 209, 151, 17)
    if h == BASTION:
        # A castellated brow over a longitudinal officer's comb.
        for a in circle(10):
            ps = [
                (sin(a) * r, y, cos(a) * (r + 14) - 9)
                for r, y in [(142, 209), (144, 235), (144, 248)]
            ]
            ridge(BRASS, ps, [25, 22, 18], 6, (sin(a), 0, cos(a)))
        for s in (-1, 1):
            arc(
                GILT,
                [(0, 211, s * 147 - 8), (0, 393, s * 174 - 8), (0, 388, -20)],
                [8, 19, 10],
                9,
            )
    if h in (KITE, SPIRE, DAWN, PYRE):
        for s in (-1, 1):
            for i in range([0, 5, 3, 7, 0, 3][h]):
                if h == KITE:
                    ps = [
                        (s * 139, 174 + i * 3, 13 - i * 5),
                        (s * 162, 191 + i * 15, -42 + i * 9),
                        (s * (176 + i * 5), 206 + i * 31, -122 + i * 20),
                        (s * (180 + i * 13), 219 + i * 54, -242 + i * 37),
                    ]
                elif h == SPIRE:
                    ps = [
                        (s * (105 + i * 17), 209, 88 - i * 46),
                        (s * (123 + i * 15), 262, 75 - i * 46),
                        (s * (146 + i * 12), 315, 47 - i * 42),
                        (s * (166 + i * 12), 384 + (i % 2) * 52, 19 - i * 41),
                    ]
                elif h == DAWN:
                    a = 0.17 + i * 0.245
                    ps = [
                        (s * r * sin(a), 187 + r * cos(a), -67 - (r - 99) * 0.18)
                        for r in (99, 149, 181, 232 + 27 * (i % 2))
                    ]
                else:
                    ps = [
                        (s * (100 + i * 19), 174, 106 - i * 63),
                        (s * (122 + i * 21), 231, 88 - i * 62),
                        (s * (138 + i * 25), 283, 65 - i * 72),
                        (s * (145 + i * 46), 375 + 22 * i, -3 - i * 83),
                    ]
                ridge(
                    [EDGE, GILT][i % 2] if h == DAWN else [BRASS, EDGE, PLATE][i % 3],
                    ps,
                    [10, 22, 16, 0.4],
                    13,
                )
                tube(
                    GLASS if h in (SPIRE, PYRE) else GILT,
                    [(x, y, z + k) for (x, y, z), k in zip(ps, [6, 13, 9, 0])],
                    [2.5, 3, 2, 0.1],
                    5,
                )
        if h == DAWN:
            tube(
                GILT,
                [
                    (211 * cos(a), 187 + 211 * sin(a), -88)
                    for a in [pi * i / 40 for i in range(41)]
                ],
                6,
                7,
            )
    if h == ECLIPSE:
        for s in (-1, 1):
            ps = [
                (s * x, y, z)
                for x, y, z in [
                    (128, 183, 0),
                    (174, 219, -9),
                    (212, 261, -23),
                    (228, 328, -41),
                    (215, 384, -27),
                    (171, 429, 6),
                ]
            ]
            tube(IRON, ps, [40, 43, 38, 28, 16, 0.5], 10, False, False)
            for i, r in enumerate([45, 43, 39, 30]):
                tube(
                    GILT,
                    [ps[i], V(ps[i]).lerp(V(ps[i + 1]), 0.14)],
                    [r + 1, r],
                    10,
                    False,
                    False,
                )
    forge("Helm")


def shoulder(h):
    # Origin at the left shoulder pivot. The right shell is mirrored at runtime.
    relief = [16, 41, 29, 20, 36, 22][h]
    ribs = [8, 6, 9, 12, 5, 7][h]
    width = [1, 0.94, 1.01, 0.99, 0.97, 1.05][h]

    def ring(y, r, fall=0, turn=0):
        return [
            (
                14 + (r * width) * cos(a),
                y - fall * (0.35 + 0.65 * cos(a)) - 0.55 * fall * cos(a * ribs + turn),
                r * 0.975 * sin(a),
            )
            for a in circle(48)
        ]

    for i in range(3):
        y = -198 + 49 * i
        r = 125 + 16 * i
        fall = relief if i == 0 else 0.45 * relief
        surface(
            [IRON, PLATE, IRON][i],
            [ring(y, r, fall), ring(y + 27, r - 7, fall * 0.55), ring(y + 74, r - 16)],
        )
        tube(BRASS if i == 0 else EDGE, ring(y + 1, r, fall), 4, 5, True)
        tube(LACQUER, ring(y + 11, r - 2, fall * 0.82), 4, 5, True)
    # Fluted cup and a raised gold scallop across its hem.
    profile = [
        (-55, 172),
        (-31, 173),
        (14, 168),
        (64, 148),
        (105, 111),
        (131, 67),
        (141, 31),
        (144, 3),
    ]

    def cup(a, k, off=0):
        y, r = profile[k]
        v = 1 - k / 7
        r = r + off + 6 * sin(pi * v) * cos(a * ribs)
        return (
            14 + width * r * cos(a),
            y - relief * v**4 * (0.36 + 0.36 * cos(a) + 0.5 * cos(ribs * a)),
            r * 0.98 * sin(a),
        )

    surface(PLATE, [[cup(a, k) for a in circle(ribs * 7)] for k in range(8)])
    for k, m, r in [(0, BRASS, 6), (1, LACQUER, 8), (1, GILT, 2.4)]:
        tube(m, [cup(a, k, 7 if r < 3 else 0) for a in circle(ribs * 7)], r, 6, True)
    for a in circle(ribs):
        tube(BRASS, [cup(a, k, 2) for k in range(7)], [5, 4, 3.8, 3, 2.5, 2, 0.8], 5)
        bead(GILT, cup(a, 1, 7), 6)
    for s in (-1, 1):
        brooch(14, 9, 161 * s, 27, (0, 0, s))
        for d in (-1, 1):
            for i in range(3):
                pts = [
                    cup(s * pi / 2 + d * a, k, 6)
                    for k, a in [
                        (2, 0.16),
                        (3, 0.22 + i * 0.136),
                        (4, 0.28 + i * 0.21),
                        (5, 0.33 + i * 0.29),
                    ]
                ]
                ridge(BRASS if i % 2 else GILT, pts, [3, 10, 7, 0.2], 3, (0, 0.6, s))
                bead(GILT, cup(s * pi / 2 + d * (0.31 + i * 0.144), 2, 3), 4)
            for i in range(3):
                a = s * pi / 2 + d * (0.24 + i * 0.22)
                bead(BRASS, (14 + width * 147 * cos(a), -100, 146 * sin(a)), 5.2)
    brooch(14 + 170 * width, 6, 0, 38, (1, 0, 0))
    n = [4, 5, 4, 6, 2, 3][h]
    for i in range(n):
        t = i - (n - 1) * 0.5
        a = t * 1.72 / n

        def v(x, y, z=0):
            return (x * cos(a) + 13, y, x * sin(a) + z)

        if h == BASTION:
            ps = [v(100, 50), v(142, 78), v(157, 111), v(160, 134)]
            ws = [22, 36, 30, 26]
        elif h == KITE:
            ps = [
                v(130, 23),
                v(171, 43, -17),
                v(204, 73, -66),
                v(275, 123 + 23 * i, -155),
            ]
            ws = [16, 32, 23, 0.4]
        elif h == SPIRE:
            ps = [v(86, 78), v(114, 104), v(132, 136), v(198, 246 - 26 * abs(t))]
            ws = [20, 31, 20, 0.6]
        elif h == DAWN:
            ps = [v(76, 93), v(101, 121), v(129, 137), v(207, 153 + 62 * (i % 2))]
            ws = [12, 23, 17, 0.4]
        elif h == ECLIPSE:
            ps = [v(133, 13), v(175, 77), v(207, 138), v(151, 220)]
            ws = [36, 41, 26, 0.1]
        else:
            ps = [v(92, 54), v(144, 83), v(180, 126), v(244, 180 + 54 * (i % 2))]
            ws = [32, 47, 24, 0.4]
        normal = (cos(a), 0, sin(a))
        ridge([BRASS, EDGE, EDGE, GILT, IRON, IRON][h], ps, ws, 19, normal)
        tube(
            [GILT, BRASS, GLASS, EDGE, GILT, GLASS][h],
            [V(p) + V(normal) * d for p, d in zip(ps, [9, 19, 11, 0])],
            [3, 4, 3, 0.6],
            5,
        )
    forge("Shoulder")


def back(h):
    # Broad overlapping lames. The slightly hollow underside is fitted
    # to the garment in three.js so the crest moves with the cloth.
    widths = [
        [157, 180, 167, 122],
        [100, 143, 173, 196],
        [112, 145, 185, 159],
        [98, 138, 169, 193],
        [106, 175, 158, 181],
        [149, 158, 172, 212],
    ][h]
    for j, w in enumerate(widths):
        y = -414 + 89 * j

        def course(t, dy, d):
            p = abs(t)
            v = [
                18 + 30 * (1 - p),
                74 * (1 - p),
                62 * (1 - p) + 13 * cos(p * pi * 4),
                50 * (1 - p * p),
                65 * p * p,
                41 * (1 - p) + 13 * cos(p * pi * 3),
            ][h]
            return (
                t * w,
                y + dy - v * (1 - dy / 157),
                11 + d + 19 * (1 - p * p) + dy * 0.085,
            )

        rows = [
            [
                course(t / 12, dy, d)
                for dy, d in [
                    (0, -24),
                    (0, 0),
                    (9, 2),
                    (66, -3),
                    (131, -10),
                    (131, -28),
                ]
            ]
            for t in range(-12, 13)
        ]
        surface(PLATE if j % 2 else IRON, rows)
        for k, r, m in [(0, 5, BRASS), (14, 2, EDGE)]:
            tube(m, [course(t / 12, k, 2) for t in range(-12, 13)], r, 6)
        for s in (-1, 1):
            tube(BRASS, [course(s, k, 0) for k in (0, 40, 90, 130)], 4, 6)
            for i in (0, 1, 2):
                bead(GILT, course(s * 0.91, 22 + 35 * i, 2), 5)
    # Folded leather lining and two pairs of riveted straps bite into the
    # curved garment. This closes the side gap at the bottom of the plate.
    for s in (-1, 1):
        for y in (-83, -360):
            x = s * (76 if y == -83 else 54)
            tube(IRON, [(x, y, -94), (x, y, -12), (x, y, 16)], [13, 17, 14], 8)
            tube(BRASS, [(x, y, 14), (x, y, 34)], [13, 9], 8)
            bead(GILT, (x, y, 35), 6)
    # A different heraldic charge on each spine, held with two pins.
    y = -202
    if h in (BASTION, SPIRE):
        for i in (-1, 0, 1):
            x = i * 74
            ridge(
                BRASS if h == BASTION else EDGE,
                [
                    (x, y - 162 + 56 * abs(i), 32),
                    (x, y - 55, 39),
                    (x, y + 56, 41),
                    (x, y + 139 - 27 * abs(i), 33),
                ],
                [1, 24, 24, 1 if h else 20],
                13,
            )
    if h == ECLIPSE:
        for s in (-1, 1):
            ridge(
                GILT,
                [
                    (0, y - 109, 33),
                    (104 * s, y - 70, 36),
                    (116 * s, y + 32, 36),
                    (48 * s, y + 112, 35),
                ],
                [23, 28, 21, 0.2],
                21,
            )
    if h in (KITE, PYRE):
        for s in (-1, 1):
            for i in range(4):
                ps = [
                    (s * 15, y + 22 - 40 * i, 43),
                    (s * 77, y + 33 - 45 * i, 49),
                    (s * 112, y + 72 - 57 * i, 43),
                    (s * (172 - 14 * i), y + 125 - 63 * i, 29),
                ]
                ridge(BRASS if h == KITE else IRON, ps, [9, 24, 16, 0.6], 14)
                tube(
                    EDGE if h == KITE else GLASS,
                    [(a, b, c + f) for (a, b, c), f in zip(ps, (5, 14, 9, 1))],
                    [4, 3, 2, 0.3],
                    5,
                )
    if h == DAWN:
        for a in circle(16):
            ridge(
                GILT,
                [
                    (r * cos(a), y + r * sin(a), 37)
                    for r in (38, 81, 137 + 15 * cos(8 * a))
                ],
                [7, 14, 0.2],
                10,
            )
    tube(BRASS, [(71 * cos(a), y + 71 * sin(a), 47) for a in circle(32)], 6, 6, True)
    ridge(EDGE, [(0, -400, 26), (0, y, 48), (0, -70, 27)], [0.3, 25, 0.3], 9)
    brooch(0, y, 48, 52)
    forge("Dorsal")


for house, name in enumerate(houses):
    bpy.ops.object.select_all(action="DESELECT")
    helm(house)
    shoulder(house)
    back(house)
    bpy.ops.export_scene.gltf(
        filepath=str(out / (name + ".glb")),
        use_selection=True,
        export_format="GLB",
        export_yup=True,
    )
