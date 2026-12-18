"""Rebuild Ashwing from the gallery painting with Blender 5.3 in background mode.

Design coordinates are Y up, +Z forward. Embed local muzzle and horn bakes.
Three and Blender share the illustration for the remaining painted materials.
"""

from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path
from random import Random

import numpy as np
import bpy
from mathutils import Vector as V

root = Path(__file__).resolve().parents[1]
(root / ".cache").mkdir(exist_ok=True)
(root / "public/knights").mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random = Random(311)


def blender(p):
    return V((p[0], -p[2], p[1]))


def material(name, metal=0.12, rough=0.52, color=(1, 1, 1), glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    return m


# Pixel rectangles within the painted scales, throat, horns and right wing.
hide = material("WyrmHide")
scale = material("WyrmScale", 0.22, 0.44)
crest = material("WyrmCrest", 0.25, 0.51)
brass = material("WyrmBronze", 0.28, 0.54)
bone = material("WyrmHorn", 0.18, 0.51)
wing = material("WyrmWing", 0, 0.71)
skull = material("DrakeFace", 0.14, 0.55)
keratin = material("DrakeIvory", 0.14, 0.49)


def scale_field(u, v):
    # Stagger the roots, and cup the outer edge of each scale.
    x = 27 * u + 0.22 * np.sin(21 * v + 11 * u) + 0.07 * np.cos(87 * u - 9 * v)
    y = 22 * v + 0.15 * np.sin(14 * u + 9 * v) + 0.07 * np.cos(47 * u)
    # Use distance to the nearest shared border rather than stamped dots.
    s = x + 0.18 * np.sin(2 * y)
    x0 = s % 1 - 0.5
    x1 = (s + 0.5) % 1 - 0.5
    d0 = np.hypot(x0, (y % 2 - 1) * 0.84)
    d1 = np.hypot(x1, ((y + 1) % 2 - 1) * 0.84)
    border = np.minimum(
        np.abs(d1 - d0), np.where(d0 < d1, 1 - 2 * np.abs(x0), 1 - 2 * np.abs(x1))
    )
    depth = np.clip(border * 2.35, 0, 1)
    return 1 - depth, depth**0.66


def bake(mat):
    y, x = np.mgrid[:320, :320] / 319
    noise = np.random.default_rng(216).normal(0, 0.044, x.shape)
    if mat == skull:
        d, h = scale_field(x, y)
        lip = np.exp(-(((d - 0.77) / 0.09) ** 2))
        color = (
            0.61 + 0.42 * h + 0.33 * lip - 0.28 * np.clip((d - 0.78) * 7, 0, 1) + noise
        )
        warm = 0.05 * np.sin(45 * y + 6 * x) + 0.07 * np.cos(57 * x + 14 * y)
        pigment = np.stack(
            (0.469 + warm, 0.14 + 0.025 * h, 0.106 + 0.032 * lip), axis=2
        )
    else:
        u = x + 0.009 * np.sin(14 * y + 9 * x) + 0.007 * np.cos(27 * y - 5 * x)
        grain = np.interp(
            u,
            np.arange(-10, 330) / 319,
            np.random.default_rng(436).normal(0, 0.108, 340),
        )
        color = 0.77 + 0.13 * np.sin(66 * y) + 0.07 * np.sin(225 * u) + grain + noise
        pigment = np.array([0.486, 0.361, 0.32]) * (1 - 0.38 * y[..., None])
    pixels = np.ones((*x.shape, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(color[..., None] * pigment, 0, 1)
    image = bpy.data.images.new(mat.name, width=320, height=320, alpha=False)
    image.pixels.foreach_set(pixels[::-1].copy().ravel())
    image.update()
    image.pack()
    tree = mat.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.location = (-640, 245)
    tree.links.new(
        tex.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
    )


bake(skull)
bake(keratin)

fire = material("Furnace", 0, 0.5, (1, 0.061, 0.002), 2.2)
eye = material("Amber", 0, 0.27, (1, 0.38, 0.008), 3.8)
black = material("Obsidian", 0.05, 0.48, (0.008, 0.002, 0.001))
teeth = material("Enamel", 0.08, 0.34, (0.35, 0.205, 0.104), 0.04)
palate = material("Palate", 0, 0.72, (0.054, 0.005, 0.003), 0.25)
patches = {
    hide: [(265, 740, 382, 873), (296, 795, 382, 948), (362, 919, 415, 995)],
    scale: [
        (353, 527, 452, 604),
        (322, 835, 391, 900),
        (419, 418, 494, 476),
        (245, 740, 324, 801),
    ],
    crest: [(293, 174, 372, 206), (371, 151, 430, 185), (419, 159, 462, 191)],
    bone: [(393, 83, 446, 127), (359, 90, 405, 123)],
    brass: [(534, 485, 599, 547), (522, 436, 568, 476), (550, 560, 610, 599)],
    wing: [(834, 314, 963, 641)],
}
origins = {}
parts = defaultdict(lambda: ([], [], []))


def joint(name, p, parent=None):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    ob["rigJoint"] = name
    ob.empty_display_size = 0.035
    ob.parent = parent
    origins[ob] = V(p)
    ob.location = blender(origins[ob] - origins[parent] if parent else p)
    return ob


def surface(b, m, rows, wrap=True, box=None, uv=None):
    verts, faces, coords = parts[b, m]
    start = len(verts)
    if box is None and m in patches:
        box = random.choice(patches[m])
    n = len(rows[0])
    for i, row in enumerate(rows):
        verts.extend(blender(pt - origins[b]) for pt in row)
        for j in range(n):
            if uv:
                x, y = uv[i][j]
            elif box:
                u = (1 - cos(2 * pi * j / n)) * 0.5 if wrap else j / (n - 1)
                x = box[0] + u * (box[2] - box[0])
                y = box[1] + i * (box[3] - box[1]) / (len(rows) - 1)
            else:
                continue
            coords.append((x / 1024, 1 - y / 1536))
        if i:
            a = start + (i - 1) * n
            for j in range(n if wrap else n - 1):
                k = (j + 1) % n
                faces.append((a + j, a + k, a + n + k, a + n + j))


# Interpolate section radius and position with the same cubic curve.
def smooth(path, steps):
    for i in range(len(path) - 1):
        p, q = path[i : i + 2]
        before, after = path[max(i - 1, 0)], path[min(i + 2, len(path) - 1)]
        for j in range(steps):
            t = j / steps
            yield tuple(
                b
                + 0.5
                * t
                * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
                for a, b, c, d in zip(before, p, q, after)
            )
    yield path[-1]


def frames(path):
    pts = [V(p[:3]) for p in path]
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if i == 0:
            right = V((1, 0, 0)) if abs(tangent.x) < 0.92 else V((0, 1, 0))
        up = tangent.cross(right).normalized()
        right = up.cross(tangent).normalized()
        yield p, right, up, tangent


def tube(b, m, *path, n=9, steps=1, box=None, flute=0):
    path = list(smooth(path, steps)) if steps > 1 else path
    rows = []
    for section, (p, right, up, _) in zip(path, frames(path)):
        rx = section[3]
        ry = section[-1]
        rows.append(
            [
                p
                + (right * (rx * cos(a)) + up * (ry * sin(a)))
                * (1 + flute * cos(6 * a))
                for a in (2 * pi * j / n for j in range(n))
            ]
        )
    surface(b, m, rows, box=box)


def orb(b, m, x, y, z, w, h, d, n=12):
    tube(
        b,
        m,
        *[
            (x, y, z - d * cos(a), w * sin(a), h * sin(a))
            for a in (i * pi / 8 for i in range(9))
        ],
        n=n,
    )


def barb(b, start, tip, r, m=crest, bend=(0, 0.015, 0)):
    end = V(tip)
    mid = V(start).lerp(end, 0.51) + V(bend)
    tube(b, m, (*start, r), (*mid, r * 0.57), (*end, 0.0004), steps=3, n=8)


# Curved, pointed plates. The root tucks under the preceding row, while
# the central keel lifts out at the tip. Use the same parametrization along
# the tail, shoulders and neck so the pattern follows the underlying muscle.
def plated(b, path, bands, count, depth=0.016, belly=False):
    sections = list(smooth(path, 3))
    axes = list(frames(sections))

    def point(t, a, lift=0):
        k = max(0, min(t, 1)) * (len(axes) - 1)
        i = min(int(k), len(axes) - 2)

        def radial(j):
            p, r, u, _ = axes[j]
            return (
                p
                + cos(a) * (sections[j][3] + lift) * r
                + sin(a) * (sections[j][-1] + lift) * u
            )

        return radial(i).lerp(radial(i + 1), k - i)

    tube(b, hide, *sections, n=18)
    step = 2 * pi / count
    # The underside of a +Z tube faces down. On the upward neck this
    # same frame turns toward +Z, on the downward limbs it turns away.
    for i in range(bands):
        for j in range(count):
            if belly and abs(j - count // 4) <= 1:
                continue
            angle = (j + (0.35 if i % 2 else 0) + random.uniform(-0.06, 0.06)) * step
            if belly and j in [count // 4 - 2, count // 4 + 2]:
                angle = j * step
            height = depth * random.uniform(0.75, 1.3)
            rows = []
            for t, span, h in [
                (0, 0.36, -0.45),
                (0.45, 0.62, 0.48),
                (0.94, 0.48, 0.87),
                (1.38, 0.03, 1.12),
            ]:
                rows.append(
                    [
                        point(
                            (i + t - 0.28) / bands,
                            angle + f * span * step,
                            height * (h - 0.55 * abs(f)),
                        )
                        for f in [-1, -0.38, 0, 0.38, 1]
                    ]
                )
            surface(b, scale, rows, False)
        if belly:
            rows = []
            # Paired flutes and a raised lip break the reflection across
            # each scute as the breast rises during the idle animation.
            for t, h in [
                (0, -0.013),
                (0.32, 0.009),
                (0.64, 0.016),
                (0.88, 0.02),
                (1, 0.024),
                (1.05, 0.019),
                (1.16, 0.004),
            ]:
                row = []
                for k in range(33):
                    f = k / 16 - 1
                    ridge = 0.005 * cos(6 * pi * f + 0.22 * sin(i)) + 0.0015 * sin(
                        5 * i + 13 * f + 4 * t
                    )
                    row.append(
                        point(
                            (i + t - 0.34 * abs(f)) / bands,
                            pi / 2 + f * 0.81,
                            h + 0.022 * (1 - abs(f)) + ridge * min(t * 2, 1),
                        )
                    )
                rows.append(row)
            surface(b, brass, rows, False)
    return point


base = joint("Root", (0, 0, 0))
hips = joint("Hips", (0, 0.69, 0), base)
body = joint("Spine", (0, 0.85, 0.12), hips)
head = joint("Head", (0, 1.825, 0.515), body)
tail = joint("Mantle", (0, 0.625, -0.57), hips)
jaw = joint("GripL", (0, 1.77, 0.676), head)
# The skull and jaw are separate. GripR is the moving breath origin.
joint("GripR", (0, 1.656, 1.112), jaw)
# Chest and abdomen run from rear to front. The neck plates run from
# the nape down the breast, following the reverse curve of the throat.
plated(
    hips,
    [
        (0, 0.62, -0.91, 0.121, 0.113),
        (0, 0.67, -0.64, 0.315, 0.312),
        (0, 0.74, -0.31, 0.38, 0.378),
        (0, 0.83, 0.03, 0.399, 0.421),
        (0, 0.905, 0.271, 0.345, 0.33),
        (0, 0.92, 0.445, 0.13, 0.177),
    ],
    11,
    16,
    0.014,
)
neck = plated(
    body,
    [
        (0, 1.81, 0.59, 0.137, 0.127),
        (0, 1.805, 0.404, 0.18, 0.17),
        (0, 1.687, 0.31, 0.217, 0.202),
        (0, 1.5, 0.394, 0.225, 0.203),
        (0, 1.27, 0.493, 0.287, 0.241),
        (0, 1.04, 0.446, 0.379, 0.313),
        (0, 0.856, 0.331, 0.392, 0.324),
        (0, 0.655, 0.19, 0.319, 0.27),
        (0, 0.49, -0.048, 0.207, 0.139),
        (0, 0.45, -0.29, 0.102, 0.069),
    ],
    18,
    16,
    0.021,
    True,
)
for i in range(14):
    t = 0.07 + i * 0.041
    for side in (-1, 0, 1):
        p = neck(t, -pi / 2 + side * 0.78)
        reach = (1.1 - 0.55 * t) * (0.93 if side else 1.15)
        barb(
            body,
            p,
            p + reach * V((side * 0.074, 0.124 - 0.14 * t, -0.193)),
            0.065 if side else 0.074,
            crest,
            (0, 0.032, 0),
        )
for i in range(11):
    z = -0.82 + i * 0.103
    y = 0.901 + 0.42 * (z + 0.82)
    barb(hips, (0, y - 0.06, z), (0, y + 0.151, z - 0.135), 0.079)

# Curl behind the far hindleg and return across the foreground.
sweep = plated(
    tail,
    [
        (0, 0.66, -0.59, 0.257),
        (0.03, 0.524, -0.919, 0.213),
        (0.337, 0.292, -1.16, 0.172),
        (0.797, 0.151, -0.91, 0.141),
        (0.914, 0.122, -0.313, 0.113),
        (0.92, 0.107, 0.345, 0.098),
        (0.79, 0.095, 0.863, 0.086),
        (0.43, 0.079, 1.118, 0.077),
        (-0.012, 0.07, 1.169, 0.059),
        (-0.38, 0.099, 1.25, 0.052),
        (-0.57, 0.114, 1.362, 0.022),
    ],
    39,
    9,
    0.012,
)
for i in range(35):
    t = 0.053 + i * 0.026
    a = sweep(t, 0).lerp(sweep(t, pi), 0.5)
    nxt = sweep(t + 0.015, 0).lerp(sweep(t + 0.015, pi), 0.5)
    tangent = (nxt - a).normalized()
    r = (sweep(t, 0) - a).length
    p = a + V((0, 0.85 * r, 0))
    barb(
        tail,
        p,
        p - tangent * (0.127 - i * 0.001) + V((0, 0.141 - i * 0.0024, 0)),
        min(0.053, r * 0.49),
    )

# Central tail lancet flanked by two smaller hooked barbs.
for i in (-1, 0, 1):
    tube(
        tail,
        crest,
        (-0.465, 0.104, 1.291, 0.035),
        (-0.548, 0.118, 0.049 * i + 1.336, 0.052 if not i else 0.031),
        (-0.65, 0.134, 0.093 * i + 1.378, 0.031 if not i else 0.018),
        (-0.83 + 0.125 * abs(i), 0.068, 0.126 * i + 1.405, 0.001),
        steps=4,
    )

# Wrap one continuous island around the snout, with its seam along the
# palate. The tessellated ridges break up the surface even in silhouette.
sections = [
    (0.38, 1.836, 0.068, 0.07),
    (0.504, 1.868, 0.185, 0.16),
    (0.636, 1.874, 0.206, 0.161),
    (0.767, 1.856, 0.185, 0.132),
    (0.819, 1.842, 0.171, 0.112),
    (0.88, 1.806, 0.14, 0.088),
    (0.994, 1.765, 0.107, 0.079),
    (1.065, 1.735, 0.095, 0.075),
    (1.102, 1.724, 0.071, 0.061),
    (1.121, 1.718, 0.042, 0.044),
    (1.128, 1.712, 0.003, 0.006),
]
rows = []
uv = []
for z, y, w, h in smooth(sections, 6):
    row = []
    tex = []
    for j in range(97):
        a = (0.5 - j / 96) * 2 * pi
        u, q = sin(a), cos(a)
        width = w * (abs(u) ** 0.92) * (1 if u >= 0 else -1)
        high = h * (q if q >= 0 else -(abs(q) ** 0.54))
        # Narrower rings at the very tip share a patch of scale texture.
        tx = 0.5 + a / (2 * pi) * min(1, (w / 0.119) ** 0.55)
        ty = 0.03 + (z - 0.38) * 1.13 + 0.078 * (1 - min(1, w / 0.078))
        _, relief = scale_field(tx, ty)
        lift = 0.005 * relief * min(1, w / 0.038)
        row.append(
            V((width + lift * u, y + high + 0.011 * max(0, q) ** 12 + lift * q, z))
        )
        tex.append((tx * 1024, ty * 1536))
    rows.append(row)
    uv.append(tex)
surface(head, skull, rows, False, uv=uv)
tube(
    jaw,
    scale,
    (0, 1.802, 0.511, 0.123, 0.082),
    (0, 1.735, 0.705, 0.177, 0.088),
    (0, 1.662, 0.865, 0.141, 0.064),
    (0, 1.594, 1.054, 0.085, 0.043),
    (0, 1.603, 1.103, 0.004, 0.009),
    n=20,
    steps=4,
)
tube(
    jaw,
    palate,
    (0, 1.774, 0.68, 0.145, 0.028),
    (0, 1.712, 0.855, 0.132, 0.033),
    (0, 1.653, 1.027, 0.084, 0.032),
    (0, 1.633, 1.1, 0.033, 0.021),
    steps=3,
)
barb(jaw, (0, 1.599, 1.042), (0, 1.487, 1.081), 0.049, crest, (0, -0.011, 0.012))
for j in range(6):
    z = 0.65 + j * 0.066
    y = 2.027 - 0.58 * (z - 0.65)
    barb(
        head,
        (0, y - 0.024, z),
        (0, y + 0.112 - j * 0.012, z - 0.092 + j * 0.007),
        0.048,
        crest,
        (0, 0.022, 0),
    )


def horn(b, *path, rings=11):
    trace = list(smooth(path, 9))
    axes = list(frames(trace))
    rows = []
    for i, (p, right, up, _) in enumerate(axes):
        f = i / (len(axes) - 1)
        radius = trace[i][3] * (1 + 0.074 * sin(f * 2 * pi * rings))
        rows.append(
            [
                p
                + radius
                * (1 + 0.041 * cos(a * 7) + 0.018 * sin(19 * a + 0.46 * i))
                * (right * cos(a) + up * sin(a))
                for a in (2 * pi * k / 21 for k in range(21))
            ]
        )
    surface(
        b,
        keratin,
        [row + [row[0]] for row in rows],
        False,
        uv=[
            [(1024 * j / 21, 1536 * i / (len(rows) - 1)) for j in range(22)]
            for i in range(len(rows))
        ],
    )
    for j in range(2, rings - 1):
        i = int(j / rings * (len(axes) - 1))
        p, _, _, t = axes[i]
        r = trace[i][3]
        tube(
            b,
            crest,
            (*(p - t * 0.005), r * 0.992),
            (*p, r * 1.065),
            (*(p + t * 0.005), r * 0.97),
            n=14,
        )


for s in (-1, 1):
    horn(
        head,
        (s * 0.123, 1.963, 0.641, 0.101),
        (s * 0.187, 2.079, 0.535, 0.083),
        (s * 0.26, 2.136, 0.336, 0.064),
        (s * 0.314, 2.167, 0.215, 0.047),
        (s * 0.316, 2.245, 0.205, 0.026),
        (s * 0.282, 2.319, 0.276, 0.001),
    )
    for i in range(3):
        x = s * (0.084 + i * 0.062)
        barb(
            head,
            (x, 1.932, 0.7),
            (x + s * 0.083, 2.117 - i * 0.028, 0.443 - i * 0.018),
            0.059,
            crest,
            (s * 0.015, 0.02, 0),
        )
    # Layered fan of temple spurs and a serrated lower jaw.
    for i in range(5):
        h = 1.925 - 0.051 * i
        z = 0.642 + i * 0.019
        p = V((s * 0.134, h, z))
        tip = p + V((s * (0.203 - i * 0.016), 0.135 - 0.051 * i, -0.309 + 0.022 * i))
        barb(head, p, tip, 0.077, crest, (s * 0.031, -0.018, 0.02))
        barb(
            head,
            p + V((s * 0.034, 0.005, 0.046)),
            tip + V((s * 0.028, 0.031, 0.098)),
            0.047,
            bone if i == 2 else scale,
        )
    for i in range(5):
        z = 0.697 + i * 0.065
        y = 1.723 - 0.386 * (z - 0.697)
        x = s * (0.139 - 0.013 * i)
        barb(jaw, (x, y, z), (x + s * 0.043, y - 0.084, z - 0.081), 0.039, crest)
    # Almond-shaped sockets, slit pupils, overhanging ridged brows.
    orb(head, black, s * 0.17, 1.849, 0.821, 0.036, 0.029, 0.061)
    orb(head, fire, s * 0.186, 1.849, 0.823, 0.027, 0.016, 0.041)
    orb(head, eye, s * 0.193, 1.849, 0.829, 0.023, 0.013, 0.023)
    orb(head, black, s * 0.215, 1.849, 0.831, 0.004, 0.013, 0.005)
    tube(
        head,
        scale,
        (s * 0.104, 1.85, 0.94, 0.03),
        (s * 0.174, 1.889, 0.835, 0.036),
        (s * 0.215, 1.956, 0.726, 0.044),
        (s * 0.284, 2.018, 0.478, 0.001),
        steps=5,
        box=(451, 153, 512, 186),
    )
    tube(
        head,
        crest,
        (s * 0.105, 1.825, 0.918, 0.012),
        (s * 0.185, 1.815, 0.813, 0.012),
        (s * 0.196, 1.843, 0.728, 0.024),
        (s * 0.233, 1.85, 0.61, 0.001),
        steps=3,
    )
    tube(
        head,
        scale,
        (s * 0.036, 1.783, 1.094, 0.018),
        (s * 0.059, 1.846, 0.959, 0.029),
        (s * 0.08, 1.93, 0.817, 0.032),
        (s * 0.109, 2.059, 0.658, 0.001),
        steps=4,
    )
    barb(head, (s * 0.061, 1.741, 1.087), (s * 0.094, 1.809, 1.111), 0.023)
    # Raised nostril rims curl up into the dorsal ridge.
    tube(
        head,
        scale,
        (s * 0.052, 1.759, 1.105, 0.004),
        (s * 0.074, 1.781, 1.079, 0.012),
        (s * 0.09, 1.778, 1.05, 0.013),
        (s * 0.094, 1.766, 1.021, 0.001),
        steps=4,
        box=patches[scale][1],
    )
    orb(head, black, s * 0.079, 1.757, 1.063, 0.014, 0.014, 0.032)
    # Tuck small overlapping scales under the brow. Follow the
    # actual skull cross-section so no plate floats off the muzzle.
    for j in range(8):
        for k in range(3):
            strip = []
            for dz, span, h in [
                (0.014, 0.54, -0.003),
                (0.0, 1, 0.008),
                (-0.014, 0.72, 0.011),
                (-0.027, 0.1, 0.007),
            ]:
                z = 0.852 + j * 0.029 + dz + 0.007 * k
                left, right = next(
                    (a, b) for a, b in zip(sections, sections[1:]) if a[0] <= z <= b[0]
                )
                t = (z - left[0]) / (right[0] - left[0])
                y, w, r = [a + t * (b - a) for a, b in zip(left[1:4], right[1:4])]
                line = []
                for l in (-1, 0, 1):
                    q = 0.21 - k * 0.29 + l * 0.21 * span
                    x = w * (1 - q * q) ** 0.46 + h - abs(l) * 0.002
                    high = r * (q if q >= 0 else -abs(q) ** 0.54)
                    line.append(V((s * x, y + high, z)))
                strip.append(line[::s])
            surface(head, scale, strip, False, box=patches[scale][(j + k) % 4])
    for j in range(12):
        f = j / 11
        x = s * (0.164 - 0.078 * f)
        y = 1.755 - 0.097 * f
        z = 0.752 + 0.312 * f
        # Separate hooked canines from the small rear teeth. Keep the
        # lower row staggered so the tips interlock in the rest pose.
        length = (
            0.021,
            0.029,
            0.047,
            0.018,
            0.024,
            0.032,
            0.023,
            0.019,
            0.053,
            0.022,
            0.036,
            0.021,
        )[j]
        radius = min(0.014, 0.006 + length * 0.17)
        tube(
            head,
            teeth,
            (x, y + 0.011, z, radius),
            (x * 1.01, y - length * 0.47, z + 0.001, radius * 0.68),
            (x * 0.97, y - length, z - length * 0.28, 0),
            n=8,
            steps=3,
        )
        tube(
            jaw,
            teeth,
            (x, y - 0.068, z + 0.013, 0.009),
            (x * 0.94, y - 0.05 + (j % 4) * 0.004, z + 0.006, 0),
            n=7,
        )
    for j in range(3):
        x = s * (0.067 - j * 0.022)
        tube(
            head, teeth, (x, 1.681, 1.092, 0.01), (x, 1.637 + 0.009 * j, 1.085, 0), n=7
        )

    # Shoulders and staggered stance. Forefeet stay planted while breathing.
    leg = joint("Thigh" + ("L" if s > 0 else "R"), (s * 0.32, 0.71, -0.43), hips)
    foot = joint("Knee" + ("L" if s > 0 else "R"), (s * 0.49, 0.32, -0.565), leg)
    plated(
        leg,
        [
            (s * 0.275, 0.771, -0.45, 0.16),
            (s * 0.365, 0.597, -0.51, 0.252),
            (s * 0.458, 0.426, -0.348, 0.175),
            (s * 0.455, 0.355, -0.292, 0.101),
        ],
        6,
        10,
        0.019,
    )
    plated(
        foot,
        [
            (s * 0.433, 0.42, -0.334, 0.149),
            (s * 0.492, 0.312, -0.581, 0.119),
            (s * 0.536, 0.21, -0.701, 0.081),
            (s * 0.53, 0.072, -0.54, 0.064),
        ],
        6,
        9,
        0.012,
    )
    forward = 0.099 if s < 0 else -0.074
    plated(
        hips,
        [
            (s * 0.206, 1.137, 0.234, 0.099),
            (s * 0.317, 1.007, 0.275, 0.205),
            (s * 0.405, 0.894, 0.272, 0.18),
            (s * 0.461, 0.712, 0.154, 0.139),
            (s * 0.473, 0.623, 0.117, 0.127),
        ],
        7,
        12,
        0.022,
    )
    plated(
        hips,
        [
            (s * 0.474, 0.699, 0.125, 0.109),
            (s * 0.473, 0.593, 0.189, 0.137),
            (s * 0.475, 0.468, 0.316 + forward, 0.132),
            (s * 0.458, 0.258, 0.481 + forward, 0.091),
            (s * 0.473, 0.107, 0.558 + forward, 0.079),
        ],
        8,
        11,
        0.015,
    )
    for j in range(4):
        barb(
            hips,
            (s * 0.44, 1.055 - 0.067 * j, 0.245),
            (s * (0.55 + 0.02 * j), 1.23 - 0.095 * j, 0.022 - j * 0.031),
            0.059,
        )
        barb(
            hips,
            (s * 0.558, 0.641 - 0.081 * j, 0.166 + forward + 0.066 * j),
            (s * 0.646, 0.736 - 0.081 * j, 0.022 + forward + 0.077 * j),
            0.043,
        )
        barb(
            leg,
            (s * 0.485, 0.712 - j * 0.081, -0.522),
            (s * 0.591, 0.851 - j * 0.097, -0.72),
            0.051,
        )
    for b, x, z in [(hips, 0.475, 0.598 + forward), (foot, 0.526, -0.501)]:
        orb(b, hide, s * x, 0.094, z, 0.14, 0.093, 0.162)
        for t in [-1.5, -0.5, 0.5, 1.5]:
            px = s * x + 0.079 * t
            pz = z + 0.116 - 0.03 * abs(t)
            tube(
                b,
                scale,
                (s * x + 0.048 * t, 0.115, z - 0.016, 0.057),
                (px, 0.104, pz, 0.056),
                (px + 0.015 * t, 0.076, pz + 0.066, 0.033),
                steps=3,
            )
            for k in range(2):
                tube(
                    b,
                    crest,
                    (px, 0.145, pz - 0.032 * k, 0.021),
                    (px + 0.011 * t, 0.138, pz + 0.031 - 0.031 * k, 0.018),
                    n=7,
                )
            tube(
                b,
                bone,
                (px, 0.092, pz + 0.03, 0.034),
                (px + 0.015 * t, 0.1, pz + 0.074, 0.038),
                (px + 0.026 * t, 0.071, pz + 0.128, 0.027),
                (px + 0.034 * t, 0.009, pz + 0.164, 0),
                steps=3,
                n=12,
            )

    # A bent leading edge carries the thumb hook. Each pair of fingers
    # shares the curved boundaries of its membrane, even at the scallops.
    side = "L" if s > 0 else "R"
    hub = V((s * 0.966, 2.127, 0.059))
    arm = joint("Arm" + side, (s * 0.221, 1.022, 0.0), body)
    wrist = joint("Elbow" + side, hub, arm)
    plated(
        arm,
        [
            (s * 0.185, 1.014, 0.133, 0.123),
            (s * 0.408, 1.13, -0.111, 0.123),
            (s * 0.659, 1.29, -0.327, 0.09),
            (s * 0.823, 1.541, -0.236, 0.059),
            (s * 0.875, 1.873, -0.163, 0.057),
            (*hub, 0.075),
        ],
        13,
        8,
        0.009,
    )
    orb(wrist, crest, *hub, 0.096, 0.092, 0.091)
    horn(
        wrist,
        (*hub, 0.071),
        (s * 0.87, 2.174, 0.031, 0.062),
        (s * 0.78, 2.191, 0.098, 0.046),
        (s * 0.701, 2.153, 0.143, 0.029),
        (s * 0.663, 2.081, 0.167, 0.001),
        rings=6,
    )
    for i in range(3):
        barb(
            wrist,
            hub,
            hub + V((s * (0.154 + i * 0.052), 0.097 - i * 0.034, -0.047)),
            0.05,
        )
    tips = [
        (1.464, 1.59, -0.17),
        (1.446, 0.917, -0.371),
        (1.28, 0.571, -0.87),
        (1.068, 0.514, -1.152),
        (0.665, 0.653, -1.096),
        (0.355, 0.824, -0.734),
        (0.235, 1.029, 0.026),
    ]

    def rib(j, f, tips=tips, s=s, hub=hub):
        x, y, z = tips[j]
        bow = V((s * (0.12 - 0.021 * j), 0.135 - 0.05 * j, -0.079))
        return hub.lerp(V((s * x, y, z)), f) + bow * sin(f * pi)

    for j in range(len(tips)):
        major = j == 0 or j == len(tips) - 1
        tube(
            wrist,
            crest,
            *[
                (*rib(j, i / 14), (0.067 if major else 0.037) * (1 - 0.96 * i / 14))
                for i in range(15)
            ],
            n=10,
        )
        if not j:
            continue

        def web(f, u, j=j, rib=rib):
            p = rib(j - 1, f).lerp(rib(j, f), u)
            p.z -= 0.077 * sin(pi * f) * sin(pi * u)
            p.y += sin(pi * u) * (0.231 * f**4 - 0.007 * sin(15 * pi * u) * f**7)
            return p

        rows = []
        for i in range(21):
            rows.append([web(i / 20, k / 16) for k in range(17)])
        surface(
            wrist,
            wing,
            rows,
            False,
            box=(833 + 4 * j, 302, 936 + 6 * j, 608 if j < 6 else 536),
        )
        for k in range(1, 4):
            path = []
            for h in range(9):
                f = 0.24 + h * 0.092
                p = web(f, k * 0.25 + 0.061 * sin(7 * f + j + k))
                p.z += 0.002
                path.append((*p, 0.0034 * (1 - 0.82 * f)))
            tube(wrist, hide, *path, n=4)
        if j < 6:
            p = rib(j, 1)
            barb(
                wrist,
                rib(j, 0.94),
                p + V((-s * 0.045, -0.1, -0.052)),
                0.014,
                crest,
                (s * 0.018, 0, 0),
            )

triangles = 0
for (b, m), (vertices, faces, coords) in parts.items():
    data = bpy.data.meshes.new(b.name + m.name)
    data.from_pydata(vertices, [], faces)
    triangles += len(faces) * 2
    data.materials.append(m)
    data.polygons.foreach_set("use_smooth", [True] * len(faces))
    if coords:
        assert len(coords) == len(vertices)
        uv = data.uv_layers.new()
        uv.data.foreach_set(
            "uv", [x for loop in data.loops for x in coords[loop.vertex_index]]
        )
    ob = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(ob)
    ob.parent = b
print("Ashwing", triangles, "triangles")
bpy.ops.export_scene.gltf(
    filepath=str(root / "public/knights/16.glb"),
    export_format="GLB",
    export_extras=True,
)
painting = bpy.data.images.load(str(root / "public/ashwing-gallery.png"))
painting.pack()
for mat in patches:
    tree = mat.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = painting
    tex.location = (-640, 245)
    shader = tree.nodes.get("Principled BSDF")
    tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    tree.links.new(tex.outputs["Color"], shader.inputs["Emission Color"])
    shader.inputs["Emission Strength"].default_value = 0.85 if mat == wing else 0.19
    bump = tree.nodes.new("ShaderNodeBump")
    bump.location = (-415, -166)
    bump.inputs["Strength"].default_value = 0.27
    bump.inputs["Distance"].default_value = 0.006
    tree.links.new(tex.outputs["Color"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])

scene.render.engine = "CYCLES"
scene.cycles.samples = 6
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 93
scene.render.image_settings.color_mode = "RGBA"
scene.world = bpy.data.worlds.new("Ash")
scene.world.color = (0.23, 0.15, 0.14)


def aim(ob, at):
    ob.rotation_euler = (blender(at) - ob.location).to_track_quat("-Z", "Y").to_euler()


for pos, color, w in [
    ((-3, 5, 4), (1, 0.7, 0.48), 410),
    ((2, 3, -3), (1, 0.155, 0.023), 890),
    ((4, 2, 2), (0.46, 0.61, 1), 280),
]:
    bpy.ops.object.light_add(type="AREA", location=blender(pos))
    light = bpy.context.object
    light.data.energy = w
    light.data.color = color
    light.data.size = 2
    aim(light, (0, 1, 0))
bpy.ops.object.camera_add()
cam = bpy.context.object
scene.camera = cam
cam.data.type = "ORTHO"
for name, size, pos, target, span in [
    ("ashwing", 1000, (-4.5, 2.35, 6), (0, 1.115, -0.134), 3.35),
    ("ashwing-face", 384, (-5, 2.32, 4), (0, 1.85, 0.604), 1.258),
]:
    cam.location = blender(pos)
    aim(cam, target)
    cam.data.ortho_scale = span
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = str(root / "public" / (name + ".webp"))
    bpy.ops.render.render(write_still=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(root / ".cache" / (name + ".png"))
    bpy.data.images["Render Result"].save_render(scene.render.filepath)
    scene.render.image_settings.file_format = "WEBP"
bpy.ops.wm.save_as_mainfile(filepath=str(root / ".cache/Ashwing.blend"), compress=True)
