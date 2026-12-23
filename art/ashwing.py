"""Rebuild Ashwing from the gallery painting with Blender 5.3 in background mode.

Design coordinates are Y up, +Z forward. Embed local muzzle and horn bakes.
Three and Blender share the illustration for the remaining painted materials.
"""

from collections import defaultdict
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random

import sys
import numpy as np
import bpy
from mathutils import Quaternion, Vector as V

root = Path(__file__).resolve().parents[1]
(root / ".cache").mkdir(exist_ok=True)
(root / "public/knights").mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
sys.path.insert(0, str(root / "art"))
import flight_rig

fans = {}
random = Random(311)
wyvern = "--wyvern" in sys.argv


def blender(p):
    return V((p[0], -p[2], p[1]))


def material(name, metal=0.12, rough=0.52, color=(1, 1, 1), glow=0):
    m = bpy.data.materials.new(name)
    if not m.use_nodes:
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
brass = material("DrakeScute", 0.33, 0.49)
ruby = material("DrakeRuby", 0.16, 0.47)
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
    if mat.name == "DrakeEmbers":
        # Heat pools toward the throat, with a streaked, cooler tip.
        u = x + 0.024 * np.sin(23 * y + 16 * x) + 0.014 * np.cos(61 * y - 73 * x)
        hot = (
            0.44
            + 0.22 * np.sin(37 * u + 4 * y)
            + 0.12 * np.sin(89 * u + 3 * y)
            + 0.12 * np.sin(48 * y + 13 * x)
            + 0.09 * np.cos(173 * u)
            + noise
        )
        color = np.clip(1.05 - y**5 * 0.95, 0.11, 1)
        pigment = np.stack(
            (0.52 + hot, 0.07 + 0.5 * hot, 0.008 + 0.09 * hot**2), axis=2
        )
    elif mat == skull:
        d, h = scale_field(x, y)
        lip = np.exp(-(((d - 0.77) / 0.09) ** 2))
        color = (
            0.61 + 0.42 * h + 0.33 * lip - 0.28 * np.clip((d - 0.78) * 7, 0, 1) + noise
        )
        warm = 0.05 * np.sin(45 * y + 6 * x) + 0.07 * np.cos(57 * x + 14 * y)
        pigment = np.stack(
            (0.469 + warm, 0.14 + 0.025 * h, 0.106 + 0.032 * lip), axis=2
        )
    elif mat in (brass, ruby):
        # One strip per row of scutes. The lower edge catches the light,
        # the root stays dark under the preceding lip. Distort longitudinal
        # grain to follow wear around pits and hairline fractures.
        rng = np.random.default_rng(403 if mat == brass else 730)
        u = x + 0.007 * np.sin(y * 6 + x * 32) + 0.003 * np.sin(12 * y + 96 * x)
        v = y + 0.015 * np.cos(41 * x) + 0.007 * np.sin(125 * x + 5 * y)

        def field(n, m):
            px, py = u * (n - 1), v * (m - 1)
            i, j = np.floor(px).astype(int), np.floor(py).astype(int)
            dx, dy = px - i, py - j
            lattice = rng.normal(0, 1, (m + 3, n + 3))
            return (1 - dy) * (
                (1 - dx) * lattice[j, i] + dx * lattice[j, i + 1]
            ) + dy * ((1 - dx) * lattice[j + 1, i] + dx * lattice[j + 1, i + 1])

        mottling = field(14, 5) * 0.11 + field(56, 22) * 0.074 + field(122, 53) * 0.064
        grain = field(271, 11) * 0.058 + field(116, 5) * 0.06
        pits = np.clip(field(108, 48) - 1.36, 0, 1)
        cracks = np.zeros_like(y)
        glint = np.zeros_like(y)
        for cx in rng.uniform(0, 1, 18):
            depth = rng.uniform(0.13, 0.68)
            a = (
                (x - cx)
                + rng.uniform(-0.15, 0.15) * (y - 0.8)
                + 0.003 * np.sin(y * 31 + cx * 46)
                + 0.0015 * np.sin(y * 56)
            )
            q = np.clip(1 - (0.86 - y) / depth, 0, 1)
            cracks += q * np.exp(-((a / 0.0026) ** 2))
            glint += q * np.exp(-(((a + 0.0035) / 0.002) ** 2))
        lip = np.exp(-(((v - 0.819) / 0.045) ** 2))
        color = (
            0.53
            + 0.47 * np.clip((v - 0.09) * 2.1, 0, 1)
            + 0.42 * lip
            - 0.56 * np.clip((v - 0.835) * 6.5, 0, 1)
            + mottling
            + grain
            + noise
            - 0.55 * cracks
            + 0.28 * glint
            - 0.38 * pits
        )
        if mat == brass:
            pigment = (
                np.array([0.55, 0.367, 0.239])
                + (0.052 * lip + 0.15 * mottling)[..., None]
            )
        else:
            pigment = (
                np.array([0.439, 0.123, 0.102])
                + (0.065 * lip + 0.248 * mottling)[..., None]
            )
    else:
        u = x + 0.009 * np.sin(14 * y + 9 * x) + 0.007 * np.cos(27 * y - 5 * x)
        grain = np.interp(
            u,
            np.arange(-10, 330) / 319,
            np.random.default_rng(436).normal(0, 0.108, 340),
        )
        color = (
            0.80
            + 0.152 * np.sin(66 * y + 0.32 * np.sin(u * 39))
            + 0.09 * np.sin(225 * u)
            + grain
            + noise
        )
        pigment = np.array([0.575, 0.448, 0.379]) * (1 - 0.38 * y[..., None])
    if wyvern and mat != keratin:
        tint = {
            "DrakeFace": (0.165, 0.299, 0.191),
            "DrakeScute": (0.54, 0.565, 0.163),
            "DrakeEmbers": (0.42, 0.87, 0.025),
            "DrakeRuby": (0.198, 0.312, 0.185),
        }
        pigment = np.array(tint[mat.name])
        if mat.name == "DrakeEmbers":
            # Pool the venom in the throat folds. The darker tongue tip
            # stays visible between the teeth even under the gallery light.
            pigment = (
                pigment * np.clip(0.34 + 0.53 * hot - 0.32 * y, 0.11, 1)[..., None]
            )
            pigment[:, :, 0] += 0.11 * np.clip(hot * y, 0, 1)
        if mat == ruby:
            pigment = pigment + (0.068 * lip + 0.14 * mottling)[..., None]
            pigment[:, :, 1] += 0.067 * np.sin(8 * u - 1.54 * v)
        if mat == skull:
            pigment = (
                pigment + (0.051 * lip + 0.059 * np.cos(21 * y + 14 * x))[..., None]
            )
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

    if mat.name == "DrakeEmbers":
        shader = tree.nodes["Principled BSDF"]
        tree.links.new(tex.outputs["Color"], shader.inputs["Emission Color"])
        shader.inputs["Emission Strength"].default_value = 1.65 if wyvern else 3.2


# The six membrane panels share a continuous UV island on each side.
# Give each bay its own worn margin, translucent center and folded root.
def membrane():
    y, x = np.mgrid[:768, :512].astype(float)
    y /= 767
    x /= 511
    u = 6 * x
    v = y + 0.024 * np.sin(u * 6 + y * 16) + 0.014 * np.cos(31 * u - 9 * y)
    span = np.abs(np.sin(u * pi))
    fold = u + span * 0.045 * np.sin(y * 11 + u * 5)
    tension = (
        0.073 * np.sin(fold * 22)
        + 0.04 * np.sin(fold * 67 + v * 4)
        + 0.032 * np.cos(fold * 134 + v * 5)
    )
    fibers = 0.022 * np.cos(fold * 211 - v * 3) + 0.014 * np.sin(92 * y + 22 * u)
    rng = np.random.default_rng(1408)
    noise = rng.normal(0, 0.035, x.shape)
    light = (0.22 + 0.92 * np.clip(v, 0, 1) ** 1.17) * (0.41 + 0.59 * span**0.51)
    light *= 0.9 + 0.08 * np.cos(u * 2.7) + 0.09 * np.sin(18 * v + u * 5.7)
    for i in range(58):
        cx = rng.uniform(0, 6)
        cy = rng.uniform(0.39, 1)
        r = rng.uniform(0.014, 0.064)
        pits = ((u - cx + 0.04 * np.sin(14 * v + cx)) / r) ** 2 + (
            (y - cy) / (0.18 * r)
        ) ** 2
        light *= 1 - 0.78 * np.exp(-pits)
    light += tension + noise + fibers - 0.36 * np.clip((v - 0.93) * 13, 0, 1)
    color = (
        np.array([0.59, 0.583, 0.174]) if wyvern else np.array([0.793, 0.217, 0.092])
    )
    dark = np.array([0.065, 0.08, 0.049]) if wyvern else np.array([0.111, 0.039, 0.037])
    rgb = dark + color * np.maximum(light[..., None], 0)
    if not wyvern:
        rgb[:, :, 1] += 0.12 * light**2
    rgba = np.ones((768, 512, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb, 0, 1)
    image = bpy.data.images.new("VenomWing" if wyvern else wing.name, width=512, height=768, alpha=False)
    image.pixels.foreach_set(rgba[::-1].copy().ravel())
    image.update()
    image.pack()
    tree = wing.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.location = (-640, 245)
    shader = tree.nodes["Principled BSDF"]
    for socket in ("Base Color", "Emission Color"):
        tree.links.new(tex.outputs["Color"], shader.inputs[socket])
    shader.inputs["Emission Strength"].default_value = 0.44


membrane()
bake(skull)
bake(keratin)
bake(brass)
bake(ruby)

fire = material("Furnace", 0, 0.5, (1, 0.061, 0.002), 2.2)
eye = material("Amber", 0, 0.27, (1, 0.38, 0.008), 1.94)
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
}
if wyvern:
    patches.update(
        {
            hide: [(320, 676, 388, 736), (444, 350, 506, 424)],
            scale: [
                (429, 343, 488, 424),
                (291, 690, 361, 773),
                (421, 616, 475, 676),
                (373, 632, 444, 679),
            ],
            crest: [(552, 215, 605, 268), (459, 294, 512, 357)],
            bone: [(648, 285, 733, 366), (650, 302, 699, 344)],
        }
    )
    for mat in (eye, fire):
        shader = mat.node_tree.nodes["Principled BSDF"]
        shader.inputs["Emission Color"].default_value = (0.53, 1, 0.028, 1)
        shader.inputs["Base Color"].default_value = (0.31, 0.86, 0.025, 1)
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
    if b.name == "Mantle" or b.name.startswith("Caudal"):
        # Compress the soft underside against the ground, preserving the
        # ridge line and keeping the tail tip and claws on the same plane.
        for row in rows:
            for p in row:
                if p.y < 0.025:
                    p.y = 0.025 * np.exp((p.y - 0.025) / 0.025)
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

    if b == tail:
        # One continuous skinned belly. Keep the original sequence of
        # material samples for the plates, face and other limbs.
        tube(tail, hide, *sections, n=14)
        for _ in vertebrae[1:]:
            random.choice(patches[hide])
    else:
        tube(b, hide, *sections, n=18)
    step = 2 * pi / count
    # The underside of a +Z tube faces down. On the upward neck this
    # same frame turns toward +Z, on the downward limbs it turns away.
    for i in range(bands):
        owner = vertebrae[min(9, i * 10 // bands)] if b == tail else b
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
            # Dark roots and polished edges on individual scales.
            # Alternate the grain across the two sides of the spine.
            if (i + j) % 4:
                dx = random.uniform(0.13, 0.87)
                span = min(dx, 1 - dx, 0.173)
                surface(
                    owner,
                    ruby,
                    rows,
                    False,
                    uv=[
                        [
                            ((dx + span * f) * 1024, v * 1536)
                            for f in (-1, -0.38, 0, 0.38, 1)
                        ]
                        for v in (0.03, 0.39, 0.78, 0.967)
                    ],
                )
            else:
                surface(owner, scale, rows, False)
        if belly:
            # The flanks of the throat curl under red marginal scales.
            # Narrow the plates near the jaw, flare the breastbone and
            # let the central point overlap the next band.
            width = 0.71 + 0.068 * sin(pi * i / bands)
            for sign in (-1, 0, 1):
                rows, uv = [], []
                off = (i * 0.371 + sign * 0.179) % 1
                for t, lift in [
                    (0, -0.017),
                    (0.23, -0.003),
                    (0.51, 0.009),
                    (0.78, 0.016),
                    (0.96, 0.021),
                    (1.05, 0.029),
                    (1.09, 0.026),
                    (1.12, 0.012),
                    (1.14, -0.008),
                ]:
                    row, tex = [], []
                    steps = 14 if sign else 48
                    for k in range(steps + 1):
                        f = 2 * k / steps - 1
                        a = abs(f)
                        # Small notches on the free edge and paired ridges
                        # bent around a shallow midline keel.
                        chipped = max(0, cos(26 * f + i * 0.71)) ** 10
                        flutes = 0.004 * cos(
                            4 * pi * a + 0.24 * sin(4 * i)
                        ) + 0.0018 * sin(43 * f + 6 * i + 3 * t)
                        tip = 0.145 * (1 - a) ** 5 - 0.31 * a - 0.049 * chipped
                        h = lift + (flutes + 0.017 * (1 - a) ** 3) * min(1, t * 1.6)
                        if sign:
                            u = 0.705 * sign + f * 0.263 * (1 - 0.26 * t)
                            h = h * 0.76 - 0.015 * a**3 + 0.012 * t
                            q = t + 0.47 * tip - 0.045
                        else:
                            u = f * width * (1 - 0.053 * t)
                            h -= 0.014 * a**6
                            q = t + tip
                        row.append(point((i + q) / bands, pi / 2 + u, h))
                        tx = (
                            0.5
                            + (0.33 if sign else 0.413) * f * (-1 if i % 2 else 1)
                            + 0.144 * (off - 0.5)
                        )
                        tex.append((tx * 1024, (t / 1.29) * 1536))
                    rows.append(row)
                    uv.append(tex)
                surface(b, ruby if sign else brass, rows, False, uv=uv)
    return point


base = joint("Root", (0, 0, 0))
hips = joint("Hips", (0, 0.69, 0), base)
body = joint("Spine", (0, 0.85, 0.12), hips)
head = joint("Head", (0, 1.825, 0.515), body)
tail = joint("Mantle", (0, 0.784, -0.571) if wyvern else (0, 0.66, -0.59), hips)
jaw = joint("GripL", (0, 1.77, 0.676), head)
# The skull and jaw are separate. GripR is the moving breath origin.
joint("GripR", (0, 1.656, 1.112), jaw)
# Chest and abdomen run from rear to front. The neck plates run from
# the nape down the breast, following the reverse curve of the throat.
plated(
    hips,
    (
        [
            (0, 0.71, -0.835, 0.122, 0.11),
            (0, 0.799, -0.616, 0.213, 0.185),
            (0, 0.874, -0.344, 0.276, 0.222),
            (0, 0.969, -0.111, 0.299, 0.236),
            (0, 1.078, 0.124, 0.262, 0.217),
            (0, 1.144, 0.257, 0.155, 0.132),
        ]
        if wyvern
        else [
            (0, 0.62, -0.91, 0.121, 0.113),
            (0, 0.67, -0.64, 0.315, 0.312),
            (0, 0.74, -0.31, 0.38, 0.378),
            (0, 0.83, 0.03, 0.399, 0.421),
            (0, 0.905, 0.271, 0.345, 0.33),
            (0, 0.92, 0.445, 0.13, 0.177),
        ]
    ),
    11,
    16,
    0.014,
)
neck = plated(
    body,
    (
        [
            (0, 1.788, 0.646, 0.102, 0.092),
            (0, 1.905, 0.457, 0.117, 0.114),
            (0, 1.907, 0.253, 0.131, 0.129),
            (0, 1.731, 0.135, 0.14, 0.129),
            (0, 1.525, 0.275, 0.157, 0.145),
            (0, 1.343, 0.407, 0.2, 0.176),
            (0, 1.177, 0.339, 0.261, 0.228),
            (0, 1.009, 0.112, 0.297, 0.239),
            (0, 0.858, -0.137, 0.215, 0.171),
            (0, 0.811, -0.315, 0.155, 0.112),
        ]
        if wyvern
        else [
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
        ]
    ),
    25 if wyvern else 21,
    16,
    0.013 if wyvern else 0.021,
    True,
)
for i in range(14):
    t = 0.07 + i * 0.041
    for side in (-1, 0, 1):
        p = neck(t, -pi / 2 + side * 0.78)
        reach = (1.1 - 0.55 * t) * (0.93 if side else 1.15)
        reach *= (1 + 0.15 * sin(i * 1.93 + side)) * (0.64 if wyvern and side else 1)
        barb(
            body,
            p,
            p + reach * V((side * 0.074, 0.124 - 0.14 * t, -0.193)),
            (0.065 if side else 0.074) * (0.67 if wyvern else 1),
            crest,
            (0, 0.032, 0),
        )
for i in range(11):
    z = -0.82 + i * 0.103
    y = 0.87 + 0.432 * (z + 0.82) if wyvern else 0.901 + 0.42 * (z + 0.82)
    barb(hips, (0, y - 0.06, z), (0, y + 0.151, z - 0.135), 0.079)

# Curl behind the far hindleg and return across the foreground.
curl = (
    [
        (0, 0.784, -0.571, 0.175),
        (-0.101, 0.575, -0.843, 0.151),
        (-0.416, 0.32, -1.056, 0.129),
        (-0.795, 0.178, -0.841, 0.113),
        (-0.911, 0.149, -0.303, 0.092),
        (-0.883, 0.129, 0.272, 0.081),
        (-0.68, 0.109, 0.799, 0.076),
        (-0.184, 0.099, 1.016, 0.062),
        (0.341, 0.128, 0.96, 0.053),
        (0.588, 0.155, 1.137, 0.039),
        (0.481, 0.167, 1.362, 0.029),
    ]
    if wyvern
    else [
        (0, 0.66, -0.59, 0.257),
        (0.03, 0.524, -0.919, 0.213),
        (0.337, 0.292, -1.16, 0.172),
        (0.797, 0.151, -0.91, 0.141),
        (0.914, 0.137, -0.313, 0.113),
        (0.92, 0.121, 0.345, 0.098),
        (0.79, 0.111, 0.863, 0.086),
        (0.43, 0.093, 1.118, 0.077),
        (-0.012, 0.081, 1.169, 0.059),
        (-0.38, 0.099, 1.25, 0.052),
        (-0.57, 0.114, 1.362, 0.022),
    ]
)
# Bake the local rotation of every link in the extended flight pose.
# Yaw aligns the centerline with -Z. Pitch lifts the heavy root level
# with the barbed tip while keeping the dorsal ridge uppermost.
vertebrae = [tail]
parent_rotation = Quaternion()
for i in range(len(curl) - 1):
    if i:
        vertebrae.append(joint(f"Caudal{i}", curl[i][:3], vertebrae[-1]))
    end = curl[i + 1][:3]
    if i == len(curl) - 2:
        end = (0.171, 0.053, 1.428) if wyvern else (-0.83, 0.068, 1.405)
    delta = V(end) - V(curl[i][:3])
    yaw = Quaternion((0, 1, 0), atan2(delta.x, -delta.z))
    pitch = Quaternion((1, 0, 0), -atan2(delta.y, (delta.x**2 + delta.z**2) ** 0.5))
    flight = pitch @ yaw
    local = parent_rotation.inverted() @ flight
    vertebrae[-1]["unwind"] = [local.x, local.y, local.z, local.w]
    parent_rotation = flight
sweep = plated(
    tail,
    curl,
    42 if wyvern else 44,
    10,
    0.012,
)
for i in range(35):
    t = 0.053 + i * 0.026
    segment = vertebrae[int(t * 10)]
    a = sweep(t, 0).lerp(sweep(t, pi), 0.5)
    nxt = sweep(t + 0.015, 0).lerp(sweep(t + 0.015, pi), 0.5)
    tangent = (nxt - a).normalized()
    r = (sweep(t, 0) - a).length
    # The dorsal keel continues in offset pairs down the exposed flanks.
    # Work in the moving tail frame so the hooks also follow the curled tip.
    if i < 29 and i % 2 == 0:
        cross = tangent.cross(V((0, 1, 0))).normalized()
        for sign in (-1, 1):
            axis = sign * cross
            root_point = a + r * (axis * 0.62 + V((0, 0.49, 0)))
            barb(
                segment,
                root_point,
                root_point + r * (axis * 0.84 + V((0, 0.5, 0)) - tangent * 0.59),
                r * 0.28,
                bone if wyvern else crest,
                (0, 0.013, 0),
            )
    p = a + V((0, 0.85 * r, 0))
    barb(
        segment,
        p,
        p - tangent * (0.127 - i * 0.001) + V((0, 0.141 - i * 0.0024, 0)),
        min(0.053, r * 0.49),
    )

# Central tail lancet flanked by two smaller hooked barbs.
for i in (-1, 0, 1):
    if wyvern:
        tube(
            vertebrae[-1],
            brass if not i else crest,
            (0.55, 0.16, 1.26, 0.033),
            (0.466, 0.169, 1.371 + i * 0.019, 0.051 if not i else 0.028),
            (0.325, 0.139, 1.429 + i * 0.052, 0.038 if not i else 0.016),
            (0.171 + abs(i) * 0.103, 0.053, 1.428 + i * 0.071, 0.001),
            steps=5,
            box=(40, 220, 932, 1294),
        )
    else:
        tube(
            vertebrae[-1],
            crest,
            (-0.465, 0.104, 1.291, 0.035),
            (-0.548, 0.118, 0.049 * i + 1.336, 0.052 if not i else 0.031),
            (-0.65, 0.134, 0.093 * i + 1.378, 0.031 if not i else 0.018),
            (-0.83 + 0.125 * abs(i), 0.068, 0.126 * i + 1.405, 0.001),
            steps=4,
        )

if wyvern:
    tube(
        vertebrae[-1],
        fire,
        (0.48, 0.2, 1.38, 0.008),
        (0.333, 0.171, 1.432, 0.013),
        (0.171, 0.055, 1.427, 0.002),
        steps=6,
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
            V(
                (
                    width + lift * u,
                    y + high + 0.011 * min(w / 0.048, 1) * max(0, q) ** 12 + lift * q,
                    z,
                )
            )
        )
        tex.append((tx * 1024, ty * 1536))
    rows.append(row)
    uv.append(tex)
# Seal the last ring. A constant ridge displacement here used to
# leave a small teardrop window through the end of the snout.
rows.append([V((0, 1.712, 1.129))] * 97)
uv.append([(512, uv[-1][48][1] + 3)] * 97)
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
    (0, 1.757, 0.68, 0.141, 0.023),
    (0, 1.693, 0.855, 0.125, 0.022),
    (0, 1.617, 1.027, 0.075, 0.021),
    (0, 1.603, 1.104, 0.003, 0.002),
    steps=3,
)
# Deep in the mouth the incandescent tongue follows the lower jaw.
# Project a low red lining beneath the palate to illuminate the teeth
# while the moving tongue drops away during a breath attack.
ember = material("DrakeEmbers", 0, 0.51)
bake(ember)
tube(
    jaw,
    ember,
    (0, 1.737, 0.74, 0.100, 0.013),
    (0, 1.723, 0.807, 0.117, 0.039),
    (0, 1.674, 0.934, 0.081, 0.037),
    (0, 1.637, 1.024, 0.047, 0.026),
    (0, 1.61, 1.063, 0.002, 0.002),
    box=(64, 0, 934, 1536),
    steps=4,
    n=20,
)
tube(
    head,
    ember,
    (0, 1.749, 0.742, 0.090, 0.013),
    (0, 1.719, 0.854, 0.093, 0.026),
    (0, 1.682, 0.962, 0.071, 0.02),
    (0, 1.664, 1.031, 0.047, 0.016),
    (0, 1.67, 1.062, 0.002, 0.002),
    box=(124, 180, 988, 1536),
    steps=3,
    n=16,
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
        radius = trace[i][3] * (1 + 0.085 * sin(f * 2 * pi * rings))
        rows.append(
            [
                p
                + radius
                * (1 + 0.063 * cos(a * 7) + 0.018 * sin(19 * a + 0.46 * i))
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
    if wyvern:
        horn(
            head,
            (s * 0.102, 1.963, 0.65, 0.071),
            (s * 0.155, 2.081, 0.557, 0.069),
            (s * 0.226, 2.194, 0.398, 0.054),
            (s * 0.25, 2.324, 0.282, 0.035),
            (s * 0.285, 2.492, 0.237, 0.001),
            rings=8,
        )
    else:
        horn(
            head,
            (s * 0.123, 1.963, 0.641, 0.101),
            (s * 0.187, 2.079, 0.535, 0.079),
            (s * 0.296, 2.124, 0.346, 0.064),
            (s * 0.353, 2.173, 0.196, 0.045),
            (s * 0.354, 2.241, 0.161, 0.023),
            (s * 0.294, 2.327, 0.194, 0.001),
        )
    for i in range(3):
        x = s * (0.084 + i * 0.062)
        barb(
            head,
            (x, 1.932, 0.7),
            (x + s * 0.083, 2.117 - i * 0.028, 0.443 - i * 0.018),
            0.044 if wyvern else 0.059,
            crest,
            (s * 0.015, 0.02, 0),
        )
    # Layered fan of temple spurs and a serrated lower jaw.
    for i in range(5):
        h = 1.925 - 0.051 * i
        z = 0.642 + i * 0.019
        p = V((s * 0.134, h, z))
        tip = p + V((s * (0.203 - i * 0.016), 0.135 - 0.051 * i, -0.309 + 0.022 * i))
        tip = p.lerp(tip, (0.61 if wyvern else 1.06) * (1 + 0.12 * cos(i * 2.7)))
        barb(head, p, tip, 0.061 if wyvern else 0.072, crest, (s * 0.031, -0.018, 0.02))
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
    # Layered limbal ring, gold radial fibers, slit and a catchlight.
    orb(head, fire, s * 0.186, 1.849, 0.823, 0.025, 0.014, 0.035, n=24)
    orb(head, eye, s * 0.193, 1.849, 0.829, 0.023, 0.014, 0.023, n=24)
    for i in range(34):
        a = i * 2 * pi / 34
        length = 0.88 + 0.082 * sin(i * 97)
        tube(
            head,
            fire,
            (s * 0.2155, 1.849 + 0.004 * cos(a), 0.829 + 0.006 * sin(a), 0.00039),
            (s * 0.213, 1.849 + 0.008 * cos(a), 0.829 + 0.012 * sin(a), 0.00087),
            (
                s * 0.207,
                1.849 + length * 0.014 * cos(a),
                0.829 + length * 0.023 * sin(a),
                0.00012,
            ),
            n=5,
        )
    orb(head, eye, s * 0.219, 1.855, 0.836, 0.0019, 0.002, 0.002)
    tube(
        head,
        crest,
        (s * 0.136, 1.837, 0.879, 0.008),
        (s * 0.194, 1.862, 0.853, 0.01),
        (s * 0.206, 1.869, 0.817, 0.012),
        (s * 0.196, 1.869, 0.768, 0.001),
        steps=4,
    )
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
    # Recessed gum behind the outer teeth. Taper into the tip of
    # the mandible to keep both canines visible in profile.
    tube(
        jaw,
        palate,
        (s * 0.153, 1.701, 0.738, 0.014),
        (s * 0.143, 1.666, 0.822, 0.018),
        (s * 0.115, 1.637, 0.93, 0.014),
        (s * 0.078, 1.593, 1.06, 0.011),
        (s * 0.017, 1.601, 1.098, 0.006),
        steps=5,
        n=9,
    )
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
        length *= 1.47 if wyvern and j in (2, 8, 10) else 1 + 0.12 * sin(j * 4.74)
        radius = min(0.012, 0.004 + length * 0.165)
        tube(
            head,
            teeth,
            (x * 0.83, y + 0.048, z - 0.007, radius * 0.86),
            (x * 0.97, y + 0.012, z, radius),
            (x * 1.01, y - length * 0.47, z + 0.001, radius * 0.68),
            (x * 0.97, y - length, z - length * 0.28, 0),
            n=8,
            steps=3,
        )
        tube(
            jaw,
            teeth,
            (x * 0.71, y - 0.084, z + 0.009, 0.008),
            (x * 0.89, y - 0.06, z + 0.013, 0.011),
            (x * 0.96, y - 0.029 + (j % 4) * 0.005, z + 0.006, 0),
            n=7,
        )
    for j in range(3):
        x = s * (0.067 - j * 0.022)
        tube(
            head,
            teeth,
            (x * 0.89, 1.698, 1.088, 0.01),
            (x, 1.663, 1.09, 0.008),
            (x, 1.626 + 0.009 * j, 1.085, 0),
            n=7,
            steps=3,
        )

    # Each cusp emerges through an individual socket in the gingiva.
    for j in range(12):
        f = j / 11
        x, y, z = s * (0.164 - 0.078 * f), 1.755 - 0.097 * f, 0.752 + 0.312 * f
        orb(head, palate, x * 0.909, y + 0.022, z, 0.019, 0.021, 0.023, n=9)
        orb(jaw, palate, x * 0.855, y - 0.066, z + 0.01, 0.016, 0.014, 0.019, n=9)

    # Shoulders and staggered stance. Forefeet stay planted while breathing.
    side = "L" if s > 0 else "R"
    leg = joint("Thigh" + ("L" if s > 0 else "R"), (s * 0.32, 0.71, -0.43), hips)
    foot = joint("Knee" + ("L" if s > 0 else "R"), (s * 0.49, 0.32, -0.565), leg)
    plated(
        leg,
        (
            [
                (s * 0.153, 0.863, -0.42, 0.107),
                (s * 0.292, 0.799, -0.334, 0.17),
                (s * 0.391, 0.752, -0.152, 0.149),
                (s * 0.434, 0.679, 0.089, 0.091),
            ]
            if wyvern
            else [
                (s * 0.275, 0.771, -0.45, 0.16),
                (s * 0.365, 0.597, -0.51, 0.252),
                (s * 0.458, 0.426, -0.348, 0.175),
                (s * 0.455, 0.355, -0.292, 0.101),
            ]
        ),
        6,
        10,
        0.019,
    )
    plated(
        foot,
        (
            [
                (s * 0.435, 0.698, 0.087, 0.096),
                (s * 0.452, 0.561, -0.073, 0.091),
                (s * 0.483, 0.37, -0.297, 0.067),
                (s * 0.521, 0.125, -0.163, 0.052),
            ]
            if wyvern
            else [
                (s * 0.433, 0.42, -0.334, 0.149),
                (s * 0.492, 0.312, -0.581, 0.119),
                (s * 0.536, 0.21, -0.701, 0.081),
                (s * 0.53, 0.072, -0.54, 0.064),
            ]
        ),
        6,
        9,
        0.012,
    )
    forward = 0.099 if s < 0 else -0.074
    front = None
    if not wyvern:
        front = joint("Forelimb" + side, (s * 0.27, 1.022, 0.247), hips)
        plated(
            front,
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
            front,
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
                front,
                (s * 0.44, 1.055 - 0.067 * j, 0.245),
                (s * (0.55 + 0.02 * j), 1.23 - 0.095 * j, 0.022 - j * 0.031),
                0.059,
            )
            barb(
                front,
                (s * 0.558, 0.641 - 0.081 * j, 0.166 + forward + 0.066 * j),
                (s * 0.646, 0.736 - 0.081 * j, 0.022 + forward + 0.077 * j),
                0.043,
            )
    if wyvern:
        for i in (-1, 1):
            barb(
                foot,
                (s * 0.494, 0.362, -0.264),
                (s * (0.53 + i * 0.06), 0.485, -0.425),
                0.035,
                crest,
            )
        tube(
            foot,
            hide,
            (s * 0.49, 0.379, -0.292, 0.047),
            (s * 0.514, 0.229, -0.219, 0.065),
            (s * 0.529, 0.104, -0.139, 0.081),
            steps=5,
        )
        horn(
            foot,
            (s * 0.504, 0.139, -0.159, 0.032),
            (s * 0.514, 0.14, -0.207, 0.026),
            (s * 0.544, 0.109, -0.313, 0.017),
            (s * 0.57, 0.049, -0.345, 0.0001),
            rings=4,
        )
    for j in range(4):
        barb(
            leg,
            (
                (s * 0.394, 0.789, -0.337 + 0.048 * j)
                if wyvern
                else (s * 0.485, 0.712 - j * 0.081, -0.522)
            ),
            (
                (s * 0.465, 0.91, -0.521 + 0.06 * j)
                if wyvern
                else (s * 0.591, 0.851 - j * 0.097, -0.72)
            ),
            0.051,
        )
    for b, x, z in [
        (front, 0.475, 0.598 + forward),
        (foot, 0.526, -0.147 if wyvern else -0.501),
    ]:
        if b is None:
            continue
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
                (px + 0.045 * t, 0.009, pz + (0.215 if wyvern else 0.177), 0),
                steps=3,
                n=12,
            )

    # A bent leading edge carries the thumb hook. Each pair of fingers
    # shares the curved boundaries of its membrane, even at the scallops.
    side = "L" if s > 0 else "R"
    hub = V((s * 0.976, 2.236 if wyvern else 2.127, 0.059))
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
        (s * 0.87, hub.y + 0.047, 0.031, 0.062),
        (s * 0.78, hub.y + 0.064, 0.098, 0.046),
        (s * 0.701, hub.y + 0.026, 0.143, 0.029),
        (s * 0.663, hub.y - 0.046, 0.167, 0.001),
        rings=6,
    )
    # Wrapping scales continue onto the knuckle below the hook.
    for i in range(3):
        for j in range(10):
            a = (j + 0.38 * i) * pi / 5
            patch = []
            for t, w, lift in (
                (0, 0.17, -0.007),
                (0.5, 0.37, 0.007),
                (0.92, 0.32, 0.011),
                (1.48, 0.024, 0.004),
            ):
                lat = -0.83 + (i + t) * 0.493
                patch.append(
                    [
                        hub
                        + (0.091 + lift - abs(u) * 0.005)
                        * V(
                            (
                                cos(lat) * cos(a + w * u),
                                sin(lat),
                                cos(lat) * sin(a + w * u),
                            )
                        )
                        for u in (-1, -0.45, 0, 0.45, 1)
                    ]
                )
            surface(
                wrist,
                ruby,
                patch,
                False,
                box=(165 + (j % 3) * 214, 7, 490 + (j % 3) * 214, 1422),
            )
    for i in range(3):
        barb(
            wrist,
            hub,
            hub + V((s * (0.154 + i * 0.052), 0.097 - i * 0.034, -0.047)),
            0.05,
        )
    tips = (
        [
            (1.463, 1.728, -0.3),
            (1.516, 1.113, -0.595),
            (1.44, 0.429, -0.842),
            (1.097, 0.613, -1.2),
            (0.676, 0.839, -1.191),
            (0.41, 0.944, -0.698),
            (0.235, 1.064, 0.026),
        ]
        if wyvern
        else [
            (1.464, 1.59, -0.17),
            (1.446, 0.917, -0.371),
            (1.28, 0.571, -0.87),
            (1.068, 0.514, -1.152),
            (0.665, 0.653, -1.096),
            (0.355, 0.824, -0.734),
            (0.235, 1.029, 0.026),
        ]
    )

    def rib(j, f, tips=tips, s=s, hub=hub):
        x, y, z = tips[j]
        bow = V((s * (0.12 - 0.021 * j), 0.135 - 0.05 * j, -0.079))
        return hub.lerp(V((s * x, y, z)), f) + bow * sin(f * pi)

    fans[wrist.name] = [
        [blender(rib(j, k / 24) - hub) for k in range(25)] for j in range(len(tips))
    ]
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
        # Raised, overlapping tapered sheaths follow the sweeping wing
        # fingers. The two outside fingers carry serrated leading edges.
        for h in range(11 if major else 6):
            f = 0.043 + h * (0.073 if major else 0.07)
            t = (rib(j, f + 0.01) - rib(j, f - 0.01)).normalized()
            a = V((0, 0, 1)).cross(t).normalized()
            u = t.cross(a)
            for phase in (0, pi):
                shell = []
                for v, spread, relief in [
                    (0, 1.43, 0.85),
                    (0.34, 1.68, 1.12),
                    (0.77, 1.15, 1.23),
                    (1, 0.061, 1.12),
                ]:
                    row = []
                    for l in range(9):
                        b = l / 4 - 1
                        q = f + v * (0.113 - 0.031 * abs(b))
                        r = (0.067 if major else 0.037) * (1 - 0.96 * q)
                        axis = phase + spread * b + 0.28 * sin(h)
                        row.append(
                            rib(j, q)
                            + (u * cos(axis) + a * sin(axis))
                            * r
                            * (relief - 0.11 * abs(b))
                        )
                    shell.append(row)
                surface(wrist, ruby, shell, False, box=(118, 18, 874, 1398))
            if major and h in (1, 4, 7):
                barb(
                    wrist,
                    rib(j, f),
                    rib(j, f + 0.13)
                    + V((s * (0.062 if not j else -0.046), 0.065, 0.025)),
                    0.029,
                    crest,
                )
        if not j:
            continue

        def web(f, u, j=j, rib=rib):
            p = rib(j - 1, f).lerp(rib(j, f), u)
            p.z -= 0.077 * sin(pi * f) * sin(pi * u)
            # The web stretches smooth near the joint and gathers into
            # ragged notches along the free edge.
            scallop = 0.208 + 0.019 * sin(2.1 * j)
            nick = max(0, cos(19 * pi * u + 3 * j)) ** 6
            p.y += sin(pi * u) * (
                scallop * f**4 + (0.044 * nick - 0.017 * sin(11 * pi * u + j)) * f**12
            )
            p.z += 0.008 * sin(12 * pi * u + j) * sin(pi * u) * f**4
            return p

        rows = []
        for i in range(19):
            rows.append([web(i / 18, k / 40) for k in range(41)])
        surface(
            wrist,
            wing,
            rows,
            False,
            box=((j - 1) * 1024 / 6, 0, j * 1024 / 6, 1536),
        )
        # A thick, tapering edge and small bone clasps complete each
        # scallop as a silhouette against the sky during the flyover.
        tube(
            wrist,
            crest,
            *[
                (*web(1, k / 40), 0.003 + 0.005 * abs(cos(pi * k / 40)))
                for k in range(41)
            ],
            n=5,
        )
        for f in (0.25, 0.43, 0.62):
            base_point = rib(j, f)
            # The scales overlap the dorsal side of the finger.
            barb(
                wrist,
                base_point,
                rib(j, f + 0.048) + V((0, 0.023, -0.052 * (1 - f))),
                0.027 * (1 - f),
                bone if wyvern else scale,
                (0, 0, -0.014),
            )
        # Veins branch toward the scalloped border. Sample the web at
        # each fork so both sides of the wing show the same vessels.
        for k in range(1, 4):

            def vessel(f):
                return (
                    k * 0.25 + 0.059 * sin(7 * f + j + k) + 0.012 * sin(22 * f + 2 * j)
                )

            tube(
                wrist,
                crest,
                *[
                    (*web(f, vessel(f)), 0.0053 * (1 - 0.89 * f))
                    for f in (0.13 + i * 0.034 for i in range(26))
                ],
                n=5,
            )
            for h in range(4):
                at = 0.43 + 0.109 * h + 0.018 * cos(j + k)
                path = []
                for i in range(8):
                    f = at + 0.025 * i
                    q = vessel(f) + (0.015 * i + 0.009 * sin(i * 2)) * (
                        -1 if h % 2 else 1
                    )
                    path.append((*web(f, q), 0.0025 - 0.00029 * i))
                tube(wrist, crest, *path, n=4)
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

if wyvern:
    # Suspend drops from the inner lip. Keep the fluid off the chin spur.
    for s in [-1, 1]:
        low = 1.478 + 0.034 * s
        tube(
            jaw,
            fire,
            (s * 0.058, 1.611, 1.054, 0.005),
            (s * 0.059, 1.569, 1.064, 0.003),
            (s * 0.053, low + 0.016, 1.075, 0.0018),
            (s * 0.053, low, 1.077, 0.007),
            (s * 0.053, low - 0.008, 1.079, 0.0001),
            n=8,
            steps=4,
        )

    # Fit the entire skull around its hinge, including the jaw and
    # projectile socket. Rotate the jaw in its own local frame in game.
    def skull_fit(p):
        return V(
            (p.x * 0.684, 1.81 + (p.y - 1.825) * 0.766, 0.59 + (p.z - 0.515) * 0.829)
        )

    # Rebase from the old rest-pose origin, so moving a hinge cannot
    # pull the limb away from its parent.
    original = origins.copy()
    for ob in (head, jaw, bpy.data.objects["GripR"]):
        origins[ob] = skull_fit(original[ob])
    for ob in origins:
        if ob.name.startswith("Knee"):
            origins[ob] = V((0.43 if ob.name.endswith("L") else -0.43, 0.69, 0.067))
    for ob in origins:
        if ob.parent:
            ob.location = blender(origins[ob] - origins[ob.parent])
    for (ob, mat), (points, _, _) in parts.items():
        if ob in (head, jaw):
            for v in points:
                v.x *= 0.684
                v.y *= 0.829
                v.z *= 0.766
        if ob.name.startswith("Knee"):
            offset = blender(original[ob] - origins[ob])
            for v in points:
                v += offset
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
    if b.name.startswith("Elbow") and m != keratin:
        # Open the trailing fingers around the wrist. Apply the same
        # material-independent deformation to the ribs, veins and web.
        side = 1 if b.name.endswith("L") else -1
        ob.shape_key_add(name="Basis")
        spread = ob.shape_key_add(name="Downstroke")
        spread.value = 0
        for pt in spread.data:
            p = pt.co
            outer = max(0, min(1, (side * p.x + 0.47) / 0.84))
            a = outer * max(0, min(1, (-p.z - 0.14) * 1.24)) * 0.74
            x, h = p.x * side, p.z
            p.x = side * (x * cos(a) - h * sin(a))
            p.z = h * cos(a) + x * sin(a)
            p.y += 0.21 * a
print("Ashwing", triangles, "triangles")
rig, unwind = flight_rig.bind(base, origins, vertebrae, fans, hide, wyvern)
path = root / ("public/knights/64.glb" if wyvern else "public/knights/16.glb")
bpy.ops.export_scene.gltf(
    filepath=str(path),
    export_animation_mode="NLA_TRACKS",
    export_optimize_animation_keep_anim_armature=False,
    export_format="GLB",
    export_extras=True,
    export_morph_normal=True,
)
flight_rig.attach(path, unwind)
painting = bpy.data.images.load(
    str(root / ("public/wyvern.webp" if wyvern else "public/ashwing-gallery.png"))
)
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

if wyvern:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(
        filepath=str(root / ".cache/Vesperwing.blend"), compress=True
    )
    sys.exit(0)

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
# Simulate the bounce of the glowing lining onto the teeth and snout.
rig.pose.bones["GripL"].rotation_quaternion = Quaternion((1, 0, 0), 0.046)
bpy.ops.object.light_add(type="POINT", location=blender((0, 1.666, 0.976)))
throat = bpy.context.object
throat.data.color = (1, 0.14, 0.024)
throat.data.energy = 3.8
throat.data.shadow_soft_size = 0.102
throat.data.use_shadow = False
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
    if "--rig-only" in sys.argv:
        continue
    bpy.ops.render.render(write_still=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(root / ".cache" / (name + ".png"))
    bpy.data.images["Render Result"].save_render(scene.render.filepath)
    scene.render.image_settings.file_format = "WEBP"
bpy.ops.wm.save_as_mainfile(filepath=str(root / ".cache/Ashwing.blend"), compress=True)
