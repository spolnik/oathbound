"""Shared armature for the great wyrm and the two-legged venom drake."""
from collections import defaultdict
import json
from math import radians
import struct
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector


def web_weights(obj, wrist, ribs):
    # At every vertex find the nearest two rays of the curved wing fan.
    # Do this in rest space for all materials, including filament and bone.
    xyz = np.empty(3 * len(obj.data.vertices), dtype=np.float32)
    obj.data.vertices.foreach_get("co", xyz)
    points = xyz.reshape(-1, 3)
    distances = []
    for path in ribs:
        distance = np.full(len(points), np.inf)
        for start, end in zip(path, path[1:]):
            edge = end - start
            rel = points - start
            t = np.clip((rel @ edge) / (edge @ edge), 0, 1)
            offset = rel - t[:, None] * edge
            distance = np.minimum(distance, np.sum(offset * offset, axis=1))
        distances.append(distance)
    d = np.array(distances)
    near, far = np.argsort(d, axis=0)[:2]
    j = np.arange(len(points))
    amount = d[near, j] / np.maximum(1e-10, d[near, j] + d[far, j])
    # Pin the hook to the wrist. Flex increases gradually out to the tips.
    flex = np.clip((np.linalg.norm(points, axis=1) - .11) / .64, 0, 1)
    flex = flex * flex * (3 - 2 * flex)
    socket = obj.vertex_groups.new(name=wrist)
    rays = [obj.vertex_groups.new(name=f"Ray{wrist[-1]}{i}") for i in range(len(ribs))]
    for i, t in enumerate(flex):
        if t < 1:
            socket.add([i], float(1-t), "REPLACE")
        if t:
            rays[near[i]].add([i], float(t*(1-amount[i])), "REPLACE")
            if amount[i] > 0:
                rays[far[i]].add([i], float(t*amount[i]), "REPLACE")


def bind(root, origins, tail, fans, hide, wyvern):
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    pivots = {o.name: o.matrix_world.translation.copy() for o in origins if o != root}
    links = [o.name for o in tail]
    unwind = {o.name: list(o["unwind"]) for o in tail}
    data = bpy.data.armatures.new("Flight")
    rig = bpy.data.objects.new("FlightRig", data)
    scene.collection.objects.link(rig)
    rig.parent = root
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    def hinge(name, pivot, parent):
        b = data.edit_bones.new(name)
        b.head = pivot
        # Same Y-up local rotation frame on every exported bone.
        b.tail = pivot + Vector((0, 0, .08))
        if parent:
            b.parent = data.edit_bones[parent]

    for ob in origins:
        if ob != root:
            hinge(ob.name, pivots[ob.name], ob.parent.name if ob.parent != root else None)
    for wrist, paths in fans.items():
        for i, path in enumerate(paths):
            hinge(f"Ray{wrist[-1]}{i}", pivots[wrist] + Vector(path[4]), wrist)
    bpy.ops.object.mode_set(mode="OBJECT")
    groups = defaultdict(list)
    for name, pivot in pivots.items():
        bone = data.bones[name]
        bone["rigJoint"] = name
        if name in unwind:
            bone["unwind"] = unwind[name]
        for obj in list(bpy.data.objects[name].children):
            if obj.type != "MESH":
                continue
            obj.parent = rig
            if name in fans and obj.data.shape_keys:
                web_weights(obj, name, np.asarray(fans[name]))
            elif name in links:
                groups[obj.data.materials[0]].append(obj)
                if obj.data.materials[0] == hide:
                    # Three rings between vertebrae. Blend each hinge across
                    # the surrounding rings to keep the belly continuous.
                    assert len(obj.data.vertices) == 31 * 14
                    for i, link in enumerate(links):
                        group = obj.vertex_groups.new(name=link)
                        for ring in range(31):
                            t = min(9, max(0, ring / 3 - .5))
                            weight = 1 - abs(t - i)
                            if weight > 0:
                                group.add(list(range(ring*14, (ring+1)*14)), weight, "REPLACE")
                else:
                    # A rigid scute never stretches, even at full extension.
                    obj.vertex_groups.new(name=name).add(list(range(len(obj.data.vertices))), 1, "REPLACE")
            else:
                obj.parent_type = "BONE"
                obj.parent_bone = name
                obj.matrix_basis = Matrix.Translation((0, -bone.length, 0)) @ (
                    bone.matrix_local.to_3x3().inverted().to_4x4())
                continue
            obj.data.transform(Matrix.Translation(pivot), shape_keys=True)
            obj.modifiers.new(name="Flight skin", type="ARMATURE").object = rig
    for name in reversed(pivots):
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    for mat, parts in groups.items():
        if len(parts) > 1:
            bpy.ops.object.select_all(action="DESELECT")
            for obj in parts:
                obj.select_set(True)
            bpy.context.view_layer.objects.active = parts[0]
            bpy.ops.object.join()
        parts[0].name = "Caudal" + mat.name
    actions(rig, links, wyvern)
    return rig, unwind


def attach(path, unwind):
    # Preserve the original gameplay sockets and local flight axes, which
    # Blender's glTF writer otherwise drops when exporting edit bones.
    raw = path.read_bytes()
    end = 20 + struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:end])
    assert len(doc["skins"]) == 1
    for idx in doc["skins"][0]["joints"]:
        node = doc["nodes"][idx]
        name = node["name"]
        if not name.startswith("Ray"):
            node.setdefault("extras", {})["rigJoint"] = name
        if name in unwind:
            node["extras"]["unwind"] = unwind[name]
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    size = 20 + len(header) + len(raw) - end
    path.write_bytes(raw[:8] + struct.pack("<II", size, len(header)) + b"JSON" + header + raw[end:])


def actions(rig, links, venom):
    # Local rotations in degrees, sampled against the combat clock. Fold and
    # roll travel from the leading spar to the trailing edge a beat later.
    anim = rig.animation_data_create()
    bones = rig.pose.bones

    def clip(title, rows, step=4):
        for bone in bones:
            bone.rotation_quaternion.identity()
        action = bpy.data.actions.new(title)
        anim.action = action
        for frame, poses in enumerate(rows):
            for name, angles in poses.items():
                bone = bones[name]
                q = Euler(tuple(map(radians, angles))).to_quaternion()
                q.make_compatible(bone.rotation_quaternion)
                bone.rotation_quaternion = q
                bone.keyframe_insert(data_path="rotation_quaternion", frame=1 + step*frame)
        track = anim.nla_tracks.new()
        track.name = title
        track.strips.new(title, 1, action)
        anim.action = None

    def fan(lift, twist, fold, trail):
        keys = {}
        for side, sign in (("L", 1), ("R", -1)):
            keys["Arm"+side] = (0, 0, sign*lift)
            keys["Elbow"+side] = (0, sign*twist, 0)
            for i in range(7):
                t = i / 6
                f = (1-t)*fold + t*trail
                keys[f"Ray{side}{i}"] = (f*t*.69, sign*f*(.4-t), sign*f*(.87-.68*t))
        return keys

    idle = []
    flick = (0, .63, 1, .74, .13, -.48, -.82, -.55)
    for i, pulse in enumerate((0, .52, .94, 1, .44, -.25, -.6, -.45, 0)):
        pose = fan(pulse*2.1, flick[i%8]*2.4, pulse*1.7, flick[(i-2)%8]*2.7)
        for j, link in enumerate(links):
            pose[link] = (0, flick[(i-j)%8]*(.4 + (4 if venom else 2.8)*(j/9)**2), 0)
        idle.append(pose)
    clip("Roost", idle, 8)
    # Wing up, catch air, power stroke, fold the tips under on the return.
    base = -15 if venom else -22
    beats = [(0, 6, 6, -6), (17, 4, 9, 2), (23, -1, 3, 10),
             (16, -5, -4, 8), (-3, -7, -9, 1), (-19, -4, -7, -7),
             (-23, 1, -3, -10), (-15, 5, 1, -9), (0, 6, 6, -6)]
    clip("Wingbeat", [fan(base+y, r, a, b) for y, r, a, b in beats],
         2 if venom else 3)
    clip("Brake", [fan(*row) for row in (
        (0,0,0,0), (5,4,2,-2), (16,9,6,0), (12,6,4,5), (-4,-1,-3,3), (0,0,0,0))])
    tuck = []
    for t in (0, .16, .76, 1):
        keys = {}
        for side in "LR":
            keys["Thigh"+side] = ((-14 if venom else 30)*t, 0, 0)
            keys["Knee"+side] = (25*t, 0, 0)
            if not venom:
                keys["Forelimb"+side] = (67*t, 0, 0)
        tuck.append(keys)
    clip("Tuck", tuck)
    strike = []
    for arch, aim, gape, roll in ((0,0,0,0), (-3,-6,2,-3), (-9,-17,7,-9),
                                   (-6,-12,12,-4), (3,10,9,5), (1,4,3,7), (0,0,0,0)):
        strike.append({"Spine": (arch,0,0), "Head": (aim*(.74 if venom else 1),roll, -roll if venom else 0),
                       "GripL": (gape,0,0)})
    clip("VenomSnap" if venom else "FurnaceRoar", strike)
    for bone in bones:
        bone.rotation_quaternion.identity()
    bpy.context.scene.frame_set(1)
