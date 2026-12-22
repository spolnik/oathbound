"""Aldric’s pinned brocade. Rest coordinates are local to the existing Mantle pivot."""
import bpy
from math import radians
from mathutils import Euler


def bind_cloth(collection, anchor, cloth):
    data = bpy.data.armatures.new("Mantle frame")
    rig = bpy.data.objects.new("MantleRig", data)
    collection.objects.link(rig)
    rig.parent = anchor
    cloth.parent = rig
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    length = max(-v.co.z for v in cloth.data.vertices)
    offsets = (0, .23, .48, .73, 1)
    previous = None
    names = []
    for i, (start, end) in enumerate(zip(offsets, offsets[1:])):
        bone = data.edit_bones.new("BrocadeLink" + str(i))
        bone.head = (0, 0, -length * start)
        bone.tail = (0, 0, -length * end)
        if previous:
            bone.parent = previous
            bone.use_connect = True
        names.append(bone.name)
        previous = bone
    bpy.ops.object.mode_set(mode="OBJECT")
    groups = [cloth.vertex_groups.new(name=n) for n in names]
    for v in cloth.data.vertices:
        # Keep the upper yoke rigid and fade each successive hinge into its neighbours.
        along = min(3, max(0, (-v.co.z / length - .16) * 4))
        a = min(2, int(along))
        t = along - a
        t *= t * (3 - 2 * t)
        groups[a].add([v.index], 1 - t, "REPLACE")
        if t:
            groups[a + 1].add([v.index], t, "REPLACE")
    cloth.modifiers.new(name="Brocade skin", type="ARMATURE").object = rig
    # Authored follow-through in degrees. Each row moves the mid-fold, lower fold and hem.
    clips = {
        "MantleRest": [(2, 1, 0), (3, 3, 1), (2, 4, 4), (1, 1, 3), (2, 1, 0)],
        "MantleRun": [(6, 8, 3), (9, 5, 0), (6, 9, 5), (4, 7, 8), (6, 8, 3)],
        "MantleStrike": [(1, 2, 1), (5, 1, -2), (9, 7, 1), (4, 9, 9), (1, 2, 1)],
    }
    anim = rig.animation_data_create()
    for title, keys in clips.items():
        action = bpy.data.actions.new(title)
        anim.action = action
        for j, angles in enumerate(keys):
            for i, degrees in enumerate(angles):
                bone = rig.pose.bones[names[i + 1]]
                twist = (0, 1, 0, -1, 0)[j] * (4 if title == "MantleStrike" else 1)
                bone.rotation_quaternion = Euler((radians(-degrees), 0, radians(twist))).to_quaternion()
                bone.keyframe_insert(data_path="rotation_quaternion", frame=1 + j * 6)
        track = anim.nla_tracks.new()
        track.name = title
        track.strips.new(title, 1, action)
        anim.action = None
    bpy.context.scene.frame_set(1)


def attach_cloth(path):
    """Keep the original equipment socket contract after Blender adds its armature node."""
    import json
    import struct

    raw = path.read_bytes()
    end = 20 + struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:end])
    nodes = doc["nodes"]
    anchor = next(n for n in nodes if n.get("extras", {}).get("rigJoint") == "Mantle")
    rig = next(nodes[i] for i in anchor["children"] if nodes[i]["name"] == "MantleRig")
    cloth = next(i for i in rig["children"] if "skin" in nodes[i])
    # MantleRig has the identity transform. The mesh remains skinned to its bones.
    assert not set(rig).intersection(("matrix", "translation", "scale", "rotation"))
    rig["children"].remove(cloth)
    anchor["children"].append(cloth)
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    size = 20 + len(header) + len(raw) - end
    path.write_bytes(raw[:8] + struct.pack("<II", size, len(header)) + b"JSON" + header + raw[end:])


def knight_actions(bones):
    """Additive shoulder, spine and elbow tracks. Keep the two weapon sockets rigid.
    Angles use game axes. Contact is frame 13 of the 25-frame guard strike.
    """
    clips = {
        "ShieldMarch": {
            "Spine": [(0,-4,2),(2,0,1),(0,4,-2),(2,0,-1),(0,-4,2)],
            "ArmR": [(11,1,-2),(-2,0,0),(-15,-4,2),(-2,0,0),(11,1,-2)],
            "ElbowR": [(-16,0,0),(-9,0,0),(-3,0,0),(-9,0,0),(-16,0,0)],
            "ArmL": [(-11,0,3),(-7,0,2),(3,0,0),(-7,0,2),(-11,0,3)],
        },
        "ShieldStrike": {
            "Spine": [(0,0,0),(-5,-11,-4),(6,6,3),(3,8,2),(0,0,0)],
            "ArmR": [(0,0,0),(-8,-9,-11),(-4,7,2),(2,10,3),(0,0,0)],
            "ElbowR": [(0,0,0),(-20,0,0),(6,0,0),(-5,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-13,2,6),(3,-6,9),(-4,0,3),(0,0,0)],
        },
    }
    for title, tracks in clips.items():
        for name, keys in tracks.items():
            obj = bones[name][0]
            obj.rotation_mode = "QUATERNION"
            anim = obj.animation_data_create()
            action = bpy.data.actions.new(title + name)
            anim.action = action
            for j, (x, y, z) in enumerate(keys):
                obj.rotation_quaternion = Euler(tuple(map(radians, (x, -z, y)))).to_quaternion()
                obj.keyframe_insert(data_path="rotation_quaternion", frame=1 + j * 6)
            track = anim.nla_tracks.new()
            track.name = title
            track.strips.new(title, 1, action)
            anim.action = None
    bpy.context.scene.frame_set(1)
