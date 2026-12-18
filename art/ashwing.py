"""Ashwing, articulated dragon boss. Run with Blender in background mode."""

from collections import defaultdict
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def v(p):
    x, y, z = p
    return Vector((x, -z, y))


def material(name, rgb, metal=0.16, fire=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = 0.43
    if fire:
        shader.inputs["Emission Color"].default_value = (*rgb, 1)
        shader.inputs["Emission Strength"].default_value = fire
    return m


hide = material("Basalt", (0.052, 0.026, 0.036))
scale = material("Garnet", (0.24, 0.027, 0.019), 0.41)
red = material("Bloodstone", (0.49, 0.062, 0.015), 0.3)
horn = material("Horn", (0.5, 0.27, 0.12), 0.37)
teeth = material("Fangs", (0.8, 0.62, 0.35))
wing = material("Wing", (0.245, 0.014, 0.006), 0.07)
fire = material("Flame", (1, 0.17, 0.002), 0, 3.8)
eye = material("Eye", (1, 0.68, 0.04), 0, 7)
black = material("Obsidian", (0.01, 0.004, 0.01))


def joint(name, p, parent=None):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    ob["rigJoint"] = name
    ob.empty_display_size = 0.065
    ob.parent = parent
    ob.location = v(p) - (origins[parent] if parent else Vector((0, 0, 0)))
    origins[ob] = v(p)
    return ob


origins = {}
parts = defaultdict(lambda: ([], []))


def surface(b, m, rows, wrap=True):
    verts, faces = parts[b, m]
    start = len(verts)
    n = len(rows[0])
    for i, row in enumerate(rows):
        verts.extend(pt - origins[b] for pt in row)
        if i:
            a = start + (i - 1) * n
            for j in range(n if wrap else n - 1):
                k = (j + 1) % n
                faces.append((a + j, a + k, a + n + k, a + n + j))


def tube(b, m, *path, n=12):
    pts = [v(p[:3]) for p in path]
    rows = []
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if i == 0:
            right = Vector((1, 0, 0)) if abs(tangent.x) < 0.9 else Vector((0, 1, 0))
        up = tangent.cross(right).normalized()
        right = up.cross(tangent).normalized()
        rx = path[i][3]
        ry = path[i][4] if len(path[i]) > 4 else rx
        rows.append(
            [
                p + right * rx * cos(j * 2 * pi / n) + up * ry * sin(j * 2 * pi / n)
                for j in range(n)
            ]
        )
    surface(b, m, rows)


def orb(b, m, x, y, z, w, h, d):
    tube(
        b,
        m,
        *[
            (x, y, z - d * cos(i * pi / 10), w * sin(i * pi / 10), h * sin(i * pi / 10))
            for i in range(11)
        ],
        n=16,
    )


base = joint("Root", (0, 0, 0))
hips = joint("Hips", (0, 0.69, 0), base)
body = joint("Spine", (0, 0.78, 0.08), hips)
head = joint("Head", (0, 1.43, 0.69), body)
tail = joint("Mantle", (0, 0.63, -0.57), hips)
orb(hips, hide, 0, 0.68, -0.25, 0.43, 0.42, 0.67)
orb(body, scale, 0, 0.86, 0.12, 0.445, 0.495, 0.59)
tube(
    body,
    hide,
    (0, 0.73, 0.11, 0.44),
    (0, 1.08, 0.32, 0.35),
    (0, 1.35, 0.43, 0.25),
    (0, 1.54, 0.56, 0.235),
    (0, 1.51, 0.79, 0.19),
)
for i in range(8):
    f = i / 8
    orb(body, horn, 0, 0.6 + 0.91 * f, 0.52 + 0.20 * f, 0.245 - f * 0.11, 0.111, 0.113)
    for s in (-1, 1):
        tube(
            body,
            red if i % 2 else scale,
            (s * (0.22 - 0.08 * f), 0.66 + f * 0.92, 0.53 + f * 0.15, 0.065),
            (s * (0.39 - 0.17 * f), 0.76 + f * 0.86, 0.31 + f * 0.2, 0.125),
            (s * (0.45 - 0.18 * f), 0.83 + f * 0.88, 0.04 + f * 0.36, 0),
            n=7,
        )
for i in range(11):
    f = i / 10
    y = 1.02 + 0.56 * f
    z = -0.71 + 1.12 * f
    tube(
        body,
        scale,
        (0, y - 0.11, z, 0.108),
        (0, y + 0.14, z - 0.087, 0.058),
        (0, y + 0.23, z - 0.2, 0),
        n=6,
    )
tube(
    tail,
    scale,
    (0, 0.68, -0.52, 0.305),
    (0.03, 0.54, -0.95, 0.238),
    (0.24, 0.29, -1.34, 0.154),
    (0.64, 0.19, -1.57, 0.097),
    (1.02, 0.24, -1.46, 0.06),
    (1.18, 0.39, -1.2, 0.03),
    (1.14, 0.55, -1.07, 0),
)
orb(head, hide, 0, 1.53, 0.825, 0.283, 0.245, 0.35)
tube(
    head,
    scale,
    (0, 1.54, 0.83, 0.26, 0.2),
    (0, 1.5, 1.09, 0.205, 0.135),
    (0, 1.46, 1.3, 0.16, 0.098),
    (0, 1.46, 1.37, 0.12, 0.08),
    (0, 1.46, 1.39, 0),
)
jaw = joint("GripL", (0, 1.36, 0.94), head)
tube(
    jaw,
    hide,
    (0, 1.37, 0.88, 0.22, 0.11),
    (0, 1.285, 1.14, 0.16, 0.055),
    (0, 1.274, 1.32, 0.128, 0.045),
    (0, 1.29, 1.36, 0),
)
orb(jaw, fire, 0, 1.34, 1.129, 0.117, 0.034, 0.19)
for s in (-1, 1):
    side = "L" if s == 1 else "R"
    arm = joint("Arm" + side, (s * 0.28, 1.09, 0.06), body)
    wrist = joint("Elbow" + side, (s * 1.06, 2.025, -0.03), arm)
    if s < 0:
        joint("GripR", (s * 1.06, 2.025, -0.03), wrist)
    leg = joint("Thigh" + side, (s * 0.32, 0.71, -0.43), hips)
    foot = joint("Knee" + side, (s * 0.59, 0.37, -0.43), leg)
    orb(leg, scale, s * 0.4, 0.54, -0.41, 0.295, 0.355, 0.343)
    tube(
        foot,
        hide,
        (s * 0.55, 0.6, -0.38, 0.166),
        (s * 0.62, 0.305, -0.68, 0.125),
        (s * 0.65, 0.1, -0.44, 0.104),
    )
    tube(
        body,
        scale,
        (s * 0.27, 0.98, 0.18, 0.186),
        (s * 0.52, 0.67, 0.29, 0.145),
        (s * 0.49, 0.54, 0.18, 0.118),
        (s * 0.49, 0.177, 0.56, 0.086),
        (s * 0.51, 0.093, 0.65, 0.1),
    )
    for b, x, z in [(body, 0.51, 0.68), (foot, 0.65, -0.4)]:
        orb(b, hide, s * x, 0.094, z, 0.175, 0.094, 0.21)
        for t in [-1, 0, 1]:
            tube(
                b,
                teeth,
                (s * x + t * 0.079, 0.093, z + 0.093, 0.058),
                (s * x + t * 0.112, 0.08, z + 0.184, 0.044),
                (s * x + t * 0.146, 0.018, z + 0.264, 0),
                n=7,
            )
    for i in range(3):
        tube(
            head,
            horn if i == 0 else scale,
            (s * 0.17, 1.65 - i * 0.122, 0.83, 0.103),
            (s * 0.33, 1.79 - i * 0.155, 0.6, 0.073),
            (s * 0.385, 1.9 - i * 0.185, 0.45, 0.041),
            (s * 0.41, 2.014 - i * 0.195, 0.24, 0),
        )
    orb(head, fire, s * 0.204, 1.571, 1.013, 0.064, 0.039, 0.061)
    orb(head, eye, s * 0.218, 1.575, 1.05, 0.029, 0.026, 0.029)
    orb(head, black, s * 0.105, 1.536, 1.3, 0.03, 0.019, 0.052)
    tube(
        head,
        red,
        (s * 0.083, 1.574, 1.137, 0.029),
        (s * 0.207, 1.63, 1.018, 0.066),
        (s * 0.306, 1.729, 0.748, 0),
        n=7,
    )
    for j in range(6):
        x = s * (0.166 - 0.009 * j)
        z = 1.06 + 0.05 * j
        tube(
            head,
            teeth,
            (x, 1.399, z, 0.024),
            (x, 1.29 if j == 3 else 1.323, z - 0.01, 0),
            n=6,
        )
    # Wing fingers radiate from the carpal joint. Each panel bows between them.
    tube(
        arm,
        hide,
        (s * 0.26, 1.06, 0.07, 0.155),
        (s * 0.665, 1.41, -0.43, 0.087),
        (s * 1.06, 2.025, -0.03, 0.071),
        (s * 1.14, 2.22, 0.04, 0),
    )
    ends = [
        (1.86, 1.81, -0.49),
        (1.75, 1.16, -0.95),
        (1.36, 0.82, -1.16),
        (0.88, 0.7, -1.25),
        (0.44, 0.67, -0.82),
        (0.32, 1.02, 0.05),
    ]
    hub = Vector((s * 1.06, 2.025, -0.03))
    for j, (x, y, z) in enumerate(ends):
        tip = Vector((s * x, y, z))
        mid = hub.lerp(tip, 0.52) + Vector((0.075 * s, 0.127, -0.025))
        tube(wrist, scale, (*hub, 0.057), (*mid, 0.04), (*tip, 0), n=8)
        if not j:
            continue
        x0, y0, z0 = ends[j - 1]
        prev = Vector((s * x0, y0, z0))
        rows = []
        for i in range(13):
            f = i / 12
            row = []
            for k in range(10):
                u = k / 9
                p = hub.lerp(prev.lerp(tip, u), f)
                p += Vector((0.075 * s, 0.127, -0.025)) * (1 - abs(2 * f - 1))
                p += sin(pi * u) * Vector((0, 0.12 * f * f, -0.12 * sin(pi * f)))
                row.append(v(p))
            rows.append(row)
        surface(wrist, wing, rows, False)

for (b, m), (vertices, faces) in parts.items():
    data = bpy.data.meshes.new(b.name + m.name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(m)
    data.polygons.foreach_set("use_smooth", [True] * len(faces))
    ob = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(ob)
    ob.parent = b
bpy.ops.export_scene.gltf(
    filepath=str(root / "public/knights/16.glb"),
    export_format="GLB",
    export_extras=True,
)
scene.render.engine = "CYCLES"
scene.cycles.samples = 6
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 93
scene.render.image_settings.color_mode = "RGBA"
scene.world = bpy.data.worlds.new("Ash")
scene.world.color = (0.23, 0.15, 0.14)


def aim(ob, at):
    ob.rotation_euler = (v(at) - ob.location).to_track_quat("-Z", "Y").to_euler()


for pos, color, w in [
    ((-3, 5, 4), (1, 0.74, 0.5), 650),
    ((2, 3, -3), (1, 0.155, 0.023), 1200),
    ((4, 2, 2), (0.46, 0.61, 1), 280),
]:
    bpy.ops.object.light_add(type="AREA", location=v(pos))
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
    ("ashwing", 1000, (-5, 2.4, 6), (0, 1, 0), 3.7),
    ("ashwing-face", 384, (-3, 2.4, 5), (0, 1.52, 0.88), 1.08),
]:
    cam.location = v(pos)
    aim(cam, target)
    cam.data.ortho_scale = span
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = str(root / "public" / (name + ".webp"))
    bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root / ".cache/Ashwing.blend"), compress=True)
