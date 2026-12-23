"""Shared body and mantle rigs. Preserve the authored equipment and cape pivots."""
import bpy
from math import radians
from mathutils import Euler, Vector


def bind_cloth(collection, anchor, cloth):
    data = bpy.data.armatures.new("Mantle frame")
    rig = bpy.data.objects.new("MantleRig", data)
    collection.objects.link(rig)
    rig.parent = anchor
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
    # Bind the embroidered border and its backing to the same fold weights.
    # Elara has a brass clasp and a gold hem. Only the border reaches the hem.
    # The Skulker has a raised brass sun and a separate iron border.
    borders = {"MantleBrass", "MantleGold", "MantleOnyx", "MantleIron"}
    cutoff = .8
    if cloth.name.startswith("MantleBrocadeDread King"):
        # The scorched lining, ash seams and trailing strips end at unequal heights.
        borders.update({"MantleCinder", "MantleCowlDread", "MantleMantling"})
        cutoff = .7
    trims = [obj for obj in anchor.children
             if obj.name.split(".")[0] in borders
             and min(v.co.z for v in obj.data.vertices) < -cutoff * length]
    # The elf laurel and its inlaid crystal sit high on the brocade.
    # They do not reach the hem but must deform with the panel underneath.
    name = cloth.name.removeprefix("MantleBrocade")
    trims.extend(obj for obj in anchor.children
                 if obj.name in ("MantleLaurel" + name, "MantleCrystal" + name))
    pennants = cloth.name == "HipsBrocadeMagma Titan"
    if name in ("Veyr", "Nivara", "Orren", "Zephyra", "Ice Queen", "Lich Emperor"):
        # The short enamel yoke, trailing vines and cut metal tips are all
        # modelled over the same pleats. Even the shortest trim must follow.
        trims = [obj for obj in anchor.children if obj.type == "MESH" and obj != cloth]
    if not trims and not pennants:
        raise ValueError(f"No moving border found for {cloth.name}")
    for panel in (cloth, *trims):
        panel.parent = rig
        groups = [panel.vertex_groups.new(name=n) for n in names]
        for v in panel.data.vertices:
            # Keep the upper yoke rigid and fade each successive hinge into its neighbours.
            along = min(3, max(0, (-v.co.z / length - .16) * 4))
            a = min(2, int(along))
            t = along - a
            t *= t * (3 - 2 * t)
            groups[a].add([v.index], 1 - t, "REPLACE")
            if t:
                groups[a + 1].add([v.index], t, "REPLACE")
        panel.modifiers.new(name="Brocade skin", type="ARMATURE").object = rig
    # Authored follow-through in degrees. Each row moves the mid-fold, lower fold and hem.
    clips = {
        "MantleRest": [(2, 1, 0), (3, 3, 1), (2, 4, 4), (1, 1, 3), (2, 1, 0)],
        "MantleRun": [(6, 8, 3), (9, 5, 0), (6, 9, 5), (4, 7, 8), (6, 8, 3)],
        "MantleStrike": [(1, 2, 1), (5, 1, -2), (9, 7, 1), (4, 9, 9), (1, 2, 1)],
    }
    if pennants:
        # The paired split panels swing from the waist. Let the hem overtake
        # the leg at contact, then settle back against the iron guards.
        clips = {
            "MantleRest": [(0,1,1),(1,2,1),(1,1,2),(0,-1,0),(0,1,1)],
            "MantleRun": [(1,4,3),(-4,-2,2),(-2,-5,-3),(3,2,-1),(1,4,3)],
            "MantleStrike": [(0,0,0),(2,5,4),(-4,-8,-5),(-1,-5,-8),(0,0,0)],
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


def attach_cloth(path, foci):
    """Keep the original equipment socket contract after Blender adds its armature node."""
    import json
    import struct

    raw = path.read_bytes()
    end = 20 + struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:end])
    nodes = doc["nodes"]
    # Blender doesn't propagate custom bone properties to glTF nodes.
    body = next(s for s in doc["skins"] if s["name"].split(".")[0] == "BodyRig")
    for index in body["joints"]:
        node = nodes[index]
        node.setdefault("extras", {})["rigJoint"] = node["name"]
        if node["name"] in foci:
            node["extras"]["focus"] = foci[node["name"]]
        for child in node.get("children", []):
            item = nodes[child]
            # Discard numerical noise from converting Blender's bone basis.
            if "rotation" in item and max(map(abs, item["rotation"][:3])) < 1e-6:
                del item["rotation"]
    socket = "Hips" if path.stem == "67" else "Mantle"
    anchor = next(n for n in nodes if n.get("extras", {}).get("rigJoint") == socket)
    rig = next(nodes[i] for i in anchor["children"] if nodes[i]["name"].split(".")[0] == "MantleRig")
    panels = [i for i in rig["children"] if "skin" in nodes[i]]
    # MantleRig has the identity transform. The mesh remains skinned to its bones.
    assert not set(rig).intersection(("matrix", "translation", "scale", "rotation"))
    for panel in panels:
        rig["children"].remove(panel)
        anchor["children"].append(panel)
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    size = 20 + len(header) + len(raw) - end
    path.write_bytes(raw[:8] + struct.pack("<II", size, len(header)) + b"JSON" + header + raw[end:])


def bind_body(collection, controls, mail, width=1, height=1):
    """Turn the exact fitting pivots into bones, keeping rigid plate on sockets."""
    from mathutils import Matrix

    bpy.context.view_layer.update()
    root = controls["Root"][0]
    pivots = {name: obj.matrix_world.translation.copy()
              for name, (obj, _) in controls.items() if obj != root and obj["rigJoint"] == name}
    data = bpy.data.armatures.new("Guardian")
    rig = bpy.data.objects.new("BodyRig", data)
    collection.objects.link(rig)
    rig.parent = root
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, pivot in pivots.items():
        bone = data.edit_bones.new(name)
        bone.head = pivot
        # Blender +Z points up. With this roll the exported game axes are XYZ.
        bone.tail = pivot + Vector((0, 0, .08))
        parent = controls[name][0].parent
        if parent != root:
            bone.parent = data.edit_bones[parent["rigJoint"]]
    bpy.ops.object.mode_set(mode="OBJECT")

    def skin(obj, pivot):
        obj.parent = rig
        obj.data.transform(Matrix.Translation(pivots[pivot]))
        groups = {}
        for v in obj.data.vertices:
            x, _, z = v.co
            depth = (pivots[pivot].z - z) / height
            if pivot == "Hips":
                # Belt pinned, moving from a shared centre pleat to either leg.
                amount = .78 * min(1, max(0, (depth - .02) / .4))
                left = min(1, max(0, .5 + (x - pivots[pivot].x) / (.27 * width)))
                influences = {"Hips": 1 - amount, "ThighL": amount * left,
                              "ThighR": amount * (1 - left)}
            else:
                knee = "Knee" + pivot[-1]
                waist = .42 * min(1, max(0, (.11 - depth) / .16))
                bend = .45 * min(1, max(0, ((pivots[knee].z - z) / height + .09) / .11))
                influences = {pivot: 1 - waist - bend, "Hips": waist, knee: bend}
            for joint, weight in influences.items():
                if weight > 0:
                    if joint not in groups:
                        groups[joint] = obj.vertex_groups.new(name=joint)
                    groups[joint].add([v.index], weight, "REPLACE")
        obj.modifiers.new(name="Tailoring", type="ARMATURE").object = rig

    for name in pivots:
        bone = data.bones[name]
        bone["rigJoint"] = name
        if "focus" in controls[name][0]:
            bone["focus"] = list(controls[name][0]["focus"])
        for obj in list(controls[name][0].children):
            if obj.type == "EMPTY":
                continue
            # Keep the metallic trim and lining on the same weights as the
            # two sovereigns' long brocade robes when the forward knee bends.
            robe = name == "Hips" and collection.name in ("Ice Queen", "Lich Emperor")
            if robe or obj.name.split(".")[0] in ("HipsBrass", "HipsGold", "HipsOnyx", "HipsCloth", "HipsBrocadeGareth", "ThighLCloth", "ThighRCloth"):
                skin(obj, name)
                continue
            obj.parent = rig
            obj.parent_type = "BONE"
            obj.parent_bone = name
            obj.matrix_basis = Matrix.Translation((0, -bone.length, 0)) @ (
                bone.matrix_local.to_3x3().inverted().to_4x4())
    for name in reversed(pivots):
        bpy.data.objects.remove(controls[name][0], do_unlink=True)
    sleeves(collection, rig, pivots, mail, width)
    return rig


def sleeves(collection, rig, pivots, material, width):
    """Continuous mail under each rigid pauldron, elbow cup and gauntlet."""
    from math import tau, cos, sin
    vertices, faces, coords, weights = [], [], [], []
    sides = 16
    for side in "LR":
        arm, elbow, hand = (part + side for part in ("Arm", "Elbow", "Grip"))
        shoulder = pivots[arm]
        inner = shoulder.lerp(pivots["Spine"], .32)
        # Each ring interpolates between the surrounding rigid sections.
        rows = [
            (inner, .069, "Spine", arm, .05),
            (inner.lerp(shoulder, .65), .075, "Spine", arm, .55),
            (shoulder, .074, "Spine", arm, .85),
            (shoulder.lerp(pivots[elbow], .35), .066, arm, elbow, 0),
            (shoulder.lerp(pivots[elbow], .78), .064, arm, elbow, .08),
            (pivots[elbow], .062, arm, elbow, .5),
            (pivots[elbow].lerp(pivots[hand], .23), .059, arm, elbow, .95),
            (pivots[elbow].lerp(pivots[hand], .8), .047, elbow, hand, .05),
            (pivots[hand], .039, elbow, hand, .5),
        ]
        for j, (centre, radius, a, b, t) in enumerate(rows):
            axis = (rows[min(len(rows)-1, j+1)][0] - rows[max(0, j-1)][0]).normalized()
            u = axis.cross(Vector((1, 0, 0))).normalized()
            v = axis.cross(u)
            base = len(vertices)
            for i in range(sides + 1):
                angle = tau * i / sides
                vertices.append(centre + radius * width * (u * cos(angle) + v * sin(angle)))
                coords.append((i / sides, j / 8))
                weights.append({a: 1-t, b: t})
                if j and i:
                    k = base + i
                    faces.append((k-sides-2, k-sides-1, k, k-1))
    mesh = bpy.data.meshes.new("Mail")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    mesh.uv_layers.new().data.foreach_set(
        "uv", [x for loop in mesh.loops for x in coords[loop.vertex_index]])
    mesh.materials.append(material)
    obj = bpy.data.objects.new("MailSleeves", mesh)
    collection.objects.link(obj)
    obj.parent = rig
    for name in sorted(set().union(*weights)):
        group = obj.vertex_groups.new(name=name)
        for i, row in enumerate(weights):
            if row.get(name):
                group.add([i], row[name], "REPLACE")
    obj.modifiers.new(name="Mail skin", type="ARMATURE").object = rig


def knight_actions(rig, fighter=0):
    """Additive body motion. Keep the two weapon sockets rigid.
    Angles use game axes. Contact is frame 13 of the 25-frame guard strike.
    """
    clips = {
        "ShieldGuard": {
            "Spine": [(0,0,0),(1,-2,0),(2,-3,1),(1,1,0),(0,0,0)],
            "Head": [(0,0,0),(-1,3,0),(-1,4,0),(0,-2,0),(0,0,0)],
            "ArmL": [(0,0,0),(-4,-2,1),(-7,1,2),(-2,1,1),(0,0,0)],
            "ElbowR": [(0,0,0),(-2,0,0),(1,0,0),(3,0,0),(0,0,0)],
        },
        "ShieldBrace": {
            "Spine": [(0,0,0),(3,-3,0),(-4,-6,2),(-2,2,1),(0,0,0)],
            "Head": [(0,0,0),(3,2,0),(6,3,-2),(0,-1,0),(0,0,0)],
            "ArmL": [(0,0,0),(-8,0,3),(6,-3,5),(-2,1,0),(0,0,0)],
            "ElbowL": [(0,0,0),(-4,0,0),(-11,0,0),(-2,0,0),(0,0,0)],
            "ThighR": [(0,0,0),(-2,0,0),(-6,0,0),(-3,0,0),(0,0,0)],
            "KneeR": [(0,0,0),(4,0,0),(11,0,0),(6,0,0),(0,0,0)],
        },
        "ShieldRecover": {
            "Spine": [(0,0,0),(3,5,0),(1,3,0),(-1,-2,0),(0,0,0)],
            "ArmR": [(0,0,0),(6,8,-4),(-4,4,-3),(-3,-1,0),(0,0,0)],
            "ElbowR": [(0,0,0),(-8,0,0),(-12,0,0),(-5,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-3,0,0),(-8,-3,1),(-3,0,1),(0,0,0)],
        },
        "ShieldMarch": {
            "Hips": [(0,3,-1),(0,0,0),(0,-3,1),(0,0,0),(0,3,-1)],
            "ThighR": [(-4,0,-2),(0,0,-1),(4,0,1),(0,0,0),(-4,0,-2)],
            "ThighL": [(4,0,-1),(0,0,0),(-4,0,2),(0,0,1),(4,0,-1)],
            "Spine": [(0,-4,2),(2,0,1),(0,4,-2),(2,0,-1),(0,-4,2)],
            "ArmR": [(11,1,-2),(-2,0,0),(-15,-4,2),(-2,0,0),(11,1,-2)],
            "ElbowR": [(-16,0,0),(-9,0,0),(-3,0,0),(-9,0,0),(-16,0,0)],
            "ArmL": [(-11,0,3),(-7,0,2),(3,0,0),(-7,0,2),(-11,0,3)],
        },
        "ShieldStrike": {
            "Hips": [(0,0,0),(0,-5,0),(0,6,0),(0,3,0),(0,0,0)],
            "ThighL": [(0,0,0),(-3,3,0),(-8,-4,0),(-4,-2,0),(0,0,0)],
            "KneeL": [(0,0,0),(5,0,0),(13,0,0),(7,0,0),(0,0,0)],
            "ThighR": [(0,0,0),(-6,4,0),(3,-4,0),(1,-2,0),(0,0,0)],
            "KneeR": [(0,0,0),(10,0,0),(-4,0,0),(-2,0,0),(0,0,0)],
            "Spine": [(0,0,0),(-5,-11,-4),(6,6,3),(3,8,2),(0,0,0)],
            "ArmR": [(0,0,0),(-8,-9,-11),(29,7,2),(9,10,3),(0,0,0)],
            "ElbowR": [(0,0,0),(-20,0,0),(14,0,0),(-5,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-13,2,6),(3,-6,9),(-4,0,3),(0,0,0)],
        },
    }
    if fighter != 0:
        knight_style(clips, fighter)
    actions(rig, clips)


def ranger_actions(rig):
    """Rowan plants her left shoulder, draws to the cheek and follows through.
    The combat solver finishes the wrists against the equipped bow's string.
    """
    actions(rig, {
        "RangerMarch": {
            "Hips": [(0,3,-1),(0,0,0),(0,-3,1),(0,0,0),(0,3,-1)],
            "Spine": [(0,-6,2),(2,0,1),(0,6,-2),(2,0,-1),(0,-6,2)],
            "ArmR": [(18,1,-2),(-3,0,0),(-19,-4,2),(-3,0,0),(18,1,-2)],
            "ArmL": [(-7,1,3),(-5,0,2),(3,0,0),(-5,0,2),(-7,1,3)],
        },
        "RangerGuard": {
            "Spine": [(0,0,0),(0,1,0),(1,3,-1),(1,-1,0),(0,0,0)],
            "Head": [(0,0,0),(-2,-3,0),(-2,-5,1),(-1,4,0),(0,0,0)],
            "ArmL": [(0,0,0),(-3,0,1),(-6,0,3),(-4,0,1),(0,0,0)],
            "ElbowR": [(0,0,0),(1,0,0),(4,0,0),(2,0,0),(0,0,0)],
        },
        "RangerDraw": {
            "Hips": [(0,0,0),(0,-4,0),(0,-9,0),(0,-12,0),(0,-12,0)],
            "Spine": [(0,0,0),(-2,-9,-1),(-6,-18,-2),(-8,-27,-3),(-8,-27,-3)],
            "Head": [(0,0,0),(1,9,0),(3,20,1),(5,30,3),(5,30,3)],
            "ArmL": [(0,0,0),(-10,0,3),(-16,0,6),(-19,0,7),(-19,0,7)],
            "ArmR": [(0,0,0),(-12,0,-5),(-21,0,-13),(-24,0,-21),(-24,0,-21)],
            "ThighL": [(0,0,0),(-2,3,0),(-4,6,0),(-5,9,0),(-5,9,0)],
            "KneeL": [(0,0,0),(3,0,0),(6,0,0),(9,0,0),(9,0,0)],
        },
        "RangerRelease": {
            "Spine": [(0,0,0),(-2,-3,-2),(-1,-5,0),(1,0,1),(0,0,0)],
            "Head": [(0,0,0),(1,2,1),(0,4,0),(0,1,0),(0,0,0)],
            "ArmR": [(0,0,0),(3,-11,-24),(7,-5,-16),(4,1,-5),(0,0,0)],
            "ElbowR": [(0,0,0),(-7,-12,0),(-10,-5,0),(-3,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(1,1,2),(6,2,1),(3,0,0),(0,0,0)],
        },
    })


def axe_actions(rig, fighter=2):
    """Gareth coils on the back foot, leads with his elbow, then arrests
    the chop with the front knee. The wrist follows the fitted axe in game.
    """
    clips = {
        "AxeMarch": {
            "Hips": [(0,4,-1),(0,0,0),(0,-4,1),(0,0,0),(0,4,-1)],
            "Spine": [(1,-8,3),(4,0,1),(1,8,-3),(4,0,-1),(1,-8,3)],
            "ArmR": [(11,0,-4),(0,0,-3),(-13,0,-1),(1,0,-2),(11,0,-4)],
            "ElbowR": [(3,0,0),(-1,0,0),(-9,0,0),(-3,0,0),(3,0,0)],
            "ArmL": [(-28,0,5),(0,0,4),(25,0,1),(1,0,3),(-28,0,5)],
            "ElbowL": [(-30,0,0),(-22,0,0),(-8,0,0),(-19,0,0),(-30,0,0)],
        },
        "AxeGuard": {
            "Spine": [(0,0,0),(-2,2,1),(1,4,0),(2,-2,-1),(0,0,0)],
            "Head": [(0,0,0),(1,-5,-1),(-1,-6,0),(-2,4,2),(0,0,0)],
            "ArmR": [(0,0,0),(-3,0,-3),(-5,0,-2),(2,0,0),(0,0,0)],
            "ElbowR": [(0,0,0),(-5,0,0),(-2,0,0),(3,0,0),(0,0,0)],
        },
        "AxeChop": {
            "Hips": [(0,0,0),(0,-6,0),(0,-13,1),(0,-9,1),(0,11,0),(0,15,0),(0,8,0),(0,3,0),(0,0,0)],
            "Spine": [(0,0,0),(-5,-9,-3),(-13,-18,-6),(-10,-13,-5),(15,12,4),(19,18,6),(9,8,3),(3,1,1),(0,0,0)],
            "Head": [(0,0,0),(3,13,1),(9,26,4),(7,17,3),(-10,-19,-2),(-12,-27,-4),(-6,-14,-2),(-1,-4,0),(0,0,0)],
            "ArmR": [(0,0,0),(-20,-2,-10),(-56,-7,-21),(-74,-6,-26),(-73,0,-13),(-46,4,-5),(-23,1,-1),(-5,0,0),(0,0,0)],
            "ElbowR": [(0,0,0),(-12,0,0),(-24,8,7),(-19,18,14),(7,22,18),(14,10,14),(-1,5,11),(-3,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-15,0,2),(-32,-12,8),(-22,-7,7),(27,9,13),(36,10,14),(14,4,7),(3,0,2),(0,0,0)],
            "ElbowL": [(0,0,0),(-7,0,0),(-14,0,0),(-11,0,0),(-4,0,0),(-6,0,0),(-8,0,0),(-3,0,0),(0,0,0)],
            "ThighR": [(0,0,0),(-5,2,0),(-13,8,-2),(-9,6,-1),(-2,-6,0),(1,-8,0),(0,-4,0),(0,-2,0),(0,0,0)],
            "KneeR": [(0,0,0),(8,0,0),(21,0,0),(15,0,0),(5,0,0),(1,0,0),(0,0,0),(0,0,0),(0,0,0)],
            "ThighL": [(0,0,0),(-4,2,0),(-7,6,0),(-9,4,0),(-19,-8,2),(-21,-10,3),(-10,-4,1),(-2,-1,0),(0,0,0)],
            "KneeL": [(0,0,0),(5,0,0),(9,0,0),(13,0,0),(28,0,0),(34,0,0),(18,0,0),(4,0,0),(0,0,0)],
        },
        "AxeRecover": {
            "Spine": [(0,0,0),(2,0,1),(-3,-4,-1),(-1,-2,0),(0,0,0)],
            "ArmL": [(0,0,0),(4,2,6),(-6,0,4),(-3,0,1),(0,0,0)],
            "ElbowR": [(0,0,0),(3,0,0),(-10,0,0),(-8,0,0),(0,0,0)],
        },
    }
    if fighter != 2:
        axe_style(clips, fighter)
    actions(rig, clips)


def outlaw_actions(rig):
    """Crouch at the knees and draw across the hood. The string solver
    takes the last few centimetres of hand travel on the actual bow.
    """
    actions(rig, {
        "RangerMarch": {
            "Hips": [(0,6,-3),(0,2,0),(0,-6,3),(0,-2,0),(0,6,-3)],
            "Spine": [(8,-12,4),(12,-4,2),(7,10,-4),(11,1,-1),(8,-12,4)],
            "Head": [(-4,6,-2),(-7,1,-1),(-3,-5,2),(-6,1,1),(-4,6,-2)],
            "ArmR": [(28,-6,-5),(2,-3,-4),(-26,5,-9),(-4,-2,-6),(28,-6,-5)],
            "ElbowR": [(-12,0,0),(-19,0,0),(-32,0,0),(-22,0,0),(-12,0,0)],
            "ArmL": [(-12,1,8),(-8,1,5),(9,2,3),(-7,1,4),(-12,1,8)],
        },
        "RangerGuard": {
            "Spine": [(0,0,0),(4,-4,-1),(7,-6,-3),(3,2,0),(0,0,0)],
            "Head": [(0,0,0),(-5,12,1),(-4,16,2),(-3,-10,-1),(0,0,0)],
            "ArmL": [(0,0,0),(-3,0,5),(-10,1,7),(-8,2,5),(0,0,0)],
            "ElbowR": [(0,0,0),(-7,5,-3),(-14,6,-6),(-3,2,-1),(0,0,0)],
            "ThighR": [(0,0,0),(-3,0,0),(-7,1,0),(-4,0,0),(0,0,0)],
            "KneeR": [(0,0,0),(5,0,0),(12,0,0),(7,0,0),(0,0,0)],
        },
        "RangerDraw": {
            "Hips": [(0,0,0),(0,-7,0),(0,-14,0),(0,-17,0),(0,-17,0)],
            "Spine": [(0,0,0),(4,-13,1),(3,-24,-1),(1,-29,-3),(1,-29,-3)],
            "Head": [(0,0,0),(-4,13,0),(-3,25,1),(-2,34,2),(-2,34,2)],
            "ArmL": [(0,0,0),(-16,1,7),(-23,2,9),(-24,1,10),(-24,1,10)],
            "ArmR": [(0,0,0),(-15,0,-9),(-28,-3,-15),(-33,-6,-26),(-33,-6,-26)],
            "ThighL": [(0,0,0),(-5,6,0),(-11,10,0),(-14,12,0),(-14,12,0)],
            "KneeL": [(0,0,0),(9,0,0),(18,0,0),(24,0,0),(24,0,0)],
            "ThighR": [(0,0,0),(-4,2,-1),(-8,5,-2),(-9,6,-2),(-9,6,-2)],
            "KneeR": [(0,0,0),(7,0,0),(15,0,0),(17,0,0),(17,0,0)],
        },
        "RangerRelease": {
            "Spine": [(0,0,0),(-4,-6,-3),(2,5,0),(4,7,2),(0,0,0)],
            "Head": [(0,0,0),(1,3,1),(-1,-5,0),(-3,-4,-1),(0,0,0)],
            "ArmR": [(0,0,0),(4,-18,-31),(12,-8,-21),(7,4,-8),(0,0,0)],
            "ElbowR": [(0,0,0),(-15,-18,0),(-12,-7,0),(-6,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(2,1,4),(10,4,3),(7,2,1),(0,0,0)],
        },
    })


def blackguard_actions(rig):
    """March behind the tower shield, take the blow in the left shoulder,
    then drive the sword forward with the weight of the rear leg.
    """
    actions(rig, {
        "ShieldGuard": {
            "Spine": [(0,0,0),(3,-4,1),(5,-6,3),(3,-2,2),(0,0,0)],
            "Head": [(0,0,0),(-4,6,-1),(-3,9,-2),(0,-3,0),(0,0,0)],
            "ArmL": [(0,0,0),(-8,-4,4),(-11,-5,6),(-6,-3,4),(0,0,0)],
            "ElbowL": [(0,0,0),(-4,2,0),(-7,3,1),(-4,2,0),(0,0,0)],
            "ArmR": [(0,0,0),(-4,-2,-5),(-2,0,-3),(2,1,-2),(0,0,0)],
            "ElbowR": [(0,0,0),(-5,0,0),(-9,0,0),(-3,0,0),(0,0,0)],
        },
        "ShieldBrace": {
            "Hips": [(0,0,0),(0,-5,0),(0,-9,0),(0,-4,0),(0,0,0)],
            "Spine": [(0,0,0),(6,-6,1),(-7,-8,3),(-1,2,1),(0,0,0)],
            "Head": [(0,0,0),(2,9,-2),(9,12,-2),(1,1,0),(0,0,0)],
            "ArmL": [(0,0,0),(-14,-4,3),(16,-4,6),(-6,-3,3),(0,0,0)],
            "ElbowL": [(0,0,0),(-2,0,0),(-5,1,1),(-4,1,0),(0,0,0)],
            "ThighR": [(0,0,0),(-5,0,0),(-12,2,-1),(-4,0,0),(0,0,0)],
            "KneeR": [(0,0,0),(9,0,0),(22,0,0),(8,0,0),(0,0,0)],
        },
        "ShieldRecover": {
            "Spine": [(0,0,0),(6,8,2),(1,2,-1),(-3,-6,-1),(0,0,0)],
            "ArmR": [(0,0,0),(7,10,-5),(1,5,-7),(-6,-1,-4),(0,0,0)],
            "ElbowR": [(0,0,0),(-5,0,0),(-15,0,0),(-10,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-8,-2,1),(-16,-4,3),(-9,-2,1),(0,0,0)],
        },
        "ShieldMarch": {
            "Hips": [(0,5,-2),(0,0,0),(0,-5,2),(0,0,0),(0,5,-2)],
            "ThighR": [(-7,0,-2),(-2,0,-1),(5,0,1),(0,0,0),(-7,0,-2)],
            "ThighL": [(5,0,-1),(0,0,0),(-7,0,2),(-2,0,1),(5,0,-1)],
            "Spine": [(6,-9,3),(9,-5,1),(5,1,-3),(8,-6,-1),(6,-9,3)],
            "Head": [(-3,4,-1),(-6,5,-1),(-4,5,2),(-6,4,0),(-3,4,-1)],
            "ArmR": [(17,2,-5),(1,0,-4),(-19,-4,-2),(-2,0,-4),(17,2,-5)],
            "ElbowR": [(-17,0,0),(-12,0,0),(-8,0,0),(-11,0,0),(-17,0,0)],
            "ArmL": [(-21,-3,4),(-17,-2,5),(-11,-3,3),(-16,-2,5),(-21,-3,4)],
        },
        "ShieldStrike": {
            "Hips": [(0,0,0),(0,-11,0),(0,9,0),(0,6,0),(0,0,0)],
            "ThighL": [(0,0,0),(-6,5,1),(-16,-7,2),(-9,-3,1),(0,0,0)],
            "KneeL": [(0,0,0),(10,0,0),(26,0,0),(13,0,0),(0,0,0)],
            "ThighR": [(0,0,0),(-13,6,-2),(2,-7,0),(0,-4,0),(0,0,0)],
            "KneeR": [(0,0,0),(23,0,0),(-2,0,0),(3,0,0),(0,0,0)],
            "Spine": [(0,0,0),(-4,-18,-5),(10,7,4),(8,12,3),(0,0,0)],
            "Head": [(0,0,0),(6,20,2),(-4,-10,-2),(-6,-12,0),(0,0,0)],
            "ArmR": [(0,0,0),(-13,-12,-17),(20,9,2),(8,13,1),(0,0,0)],
            "ElbowR": [(0,0,0),(-28,0,0),(19,1,0),(2,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-20,-2,5),(25,-9,6),(-7,-5,3),(0,0,0)],
        },
    })


def raider_actions(rig):
    """The Raider shields his chin with the free fist and cuts from outside
    the fur collar. Catch the weight in the left leg, then pull the axe
    back with the elbow. Frame 25 is the blade contact on the shared clock.
    """
    actions(rig, {
        "AxeMarch": {
            "Hips": [(0,6,-2),(0,1,0),(0,-6,2),(0,-1,0),(0,6,-2)],
            "Spine": [(5,-11,5),(8,-1,1),(4,10,-4),(8,1,0),(5,-11,5)],
            "Head": [(-3,6,-2),(-5,1,0),(-2,-5,2),(-5,-1,0),(-3,6,-2)],
            "ArmR": [(9,2,-9),(-3,1,-7),(-18,-1,-5),(-3,1,-7),(9,2,-9)],
            "ElbowR": [(4,0,0),(-5,0,0),(-12,0,0),(-4,0,0),(4,0,0)],
            "ArmL": [(-20,1,8),(3,2,6),(26,4,3),(4,1,7),(-20,1,8)],
            "ElbowL": [(-41,0,0),(-30,0,0),(-13,0,0),(-29,0,0),(-41,0,0)],
        },
        "AxeGuard": {
            "Spine": [(0,0,0),(3,-3,-1),(5,-4,-2),(1,3,1),(0,0,0)],
            "Head": [(0,0,0),(-3,4,2),(-2,7,0),(1,-4,-2),(0,0,0)],
            "ArmR": [(0,0,0),(3,0,-6),(1,0,-8),(-4,0,-3),(0,0,0)],
            "ElbowR": [(0,0,0),(-7,1,1),(-10,1,2),(-5,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-6,-3,4),(-8,-5,6),(-3,-2,3),(0,0,0)],
            "ElbowL": [(0,0,0),(-13,0,0),(-19,0,0),(-6,0,0),(0,0,0)],
        },
        "AxeChop": {
            "Hips": [(0,0,0),(0,-8,-1),(0,-17,-2),(0,-12,-1),(0,13,0),(0,19,1),(0,14,1),(0,4,0),(0,0,0)],
            "Spine": [(0,0,0),(-4,-10,1),(-9,-21,4),(-7,-16,3),(16,13,3),(22,21,6),(15,12,4),(5,3,0),(0,0,0)],
            "Head": [(0,0,0),(2,15,-2),(5,30,-3),(5,21,-2),(-10,-21,-1),(-15,-32,-4),(-10,-21,-3),(-4,-5,0),(0,0,0)],
            "ArmR": [(0,0,0),(-17,-2,-16),(-51,-5,-34),(-71,-6,-37),(-74,1,-15),(-49,6,-3),(-20,4,-3),(-7,0,-2),(0,0,0)],
            "ElbowR": [(0,0,0),(-14,1,2),(-25,7,9),(-21,15,12),(7,22,18),(14,10,16),(-2,7,10),(-5,1,1),(0,0,0)],
            "ArmL": [(0,0,0),(-8,0,6),(-24,-12,9),(-14,-10,9),(23,11,15),(35,9,16),(18,5,11),(2,0,5),(0,0,0)],
            "ElbowL": [(0,0,0),(-20,0,-5),(-36,1,-8),(-31,0,-7),(-10,0,0),(-5,0,0),(-13,0,0),(-9,0,-2),(0,0,0)],
            "ThighR": [(0,0,0),(-6,2,-2),(-14,9,-3),(-10,8,-2),(-2,-5,0),(0,-9,0),(-2,-4,0),(-2,-1,0),(0,0,0)],
            "KneeR": [(0,0,0),(10,0,0),(24,0,0),(17,0,0),(6,0,0),(3,0,0),(6,0,0),(3,0,0),(0,0,0)],
            "ThighL": [(0,0,0),(-4,2,1),(-6,6,1),(-8,4,0),(-21,-10,3),(-25,-11,4),(-16,-5,2),(-4,-1,1),(0,0,0)],
            "KneeL": [(0,0,0),(6,0,0),(8,0,0),(10,0,0),(33,0,0),(39,0,0),(25,0,0),(8,0,0),(0,0,0)],
        },
        "AxeRecover": {
            "Spine": [(0,0,0),(3,1,2),(-5,-4,-2),(-3,-3,-1),(0,0,0)],
            "ArmL": [(0,0,0),(2,2,6),(-9,-3,6),(-5,-1,2),(0,0,0)],
            "ElbowR": [(0,0,0),(4,0,0),(-15,0,0),(-11,0,0),(0,0,0)],
        },
    })


def cleric_actions(rig, fighter=3):
    """Elara keeps the sun staff in her left hand. The second beat is release,
    the fourth beat is contact, then the gesture unwinds to the standing pose.
    """
    clips = {
        "ClericMarch": {
            "Hips": [(0,3,-1),(0,0,0),(0,-3,1),(0,0,0),(0,3,-1)],
            "Spine": [(0,-6,2),(2,0,1),(0,6,-2),(2,0,-1),(0,-6,2)],
            "ArmR": [(19,0,-4),(-2,0,-3),(-25,0,-1),(-1,0,-4),(19,0,-4)],
            "ElbowR": [(1,0,0),(-6,0,0),(-19,0,0),(-8,0,0),(1,0,0)],
            "ArmL": [(-12,0,4),(-8,0,4),(-2,0,4),(-5,0,4),(-12,0,4)],
        },
        "ClericGuard": {
            "Spine": [(0,0,0),(-2,1,-1),(0,3,-1),(1,-1,0),(0,0,0)],
            "Head": [(0,0,0),(-2,-4,1),(0,-6,1),(2,3,0),(0,0,0)],
            "ArmL": [(0,0,0),(-2,0,2),(-5,0,0),(-2,0,-1),(0,0,0)],
            "ElbowR": [(0,0,0),(-5,0,0),(-8,0,0),(-3,0,0),(0,0,0)],
        },
        "ClericBolt": {
            "Hips": [(0,0,0),(0,6,0),(0,-8,0),(0,-9,0),(0,-7,0),(0,-4,0),(0,-2,0),(0,0,0),(0,0,0)],
            "Spine": [(0,0,0),(-7,12,3),(10,-17,-4),(12,-19,-5),(7,-14,-3),(3,-9,-2),(0,-3,0),(-1,1,1),(0,0,0)],
            "Head": [(0,0,0),(4,-12,-1),(-8,18,3),(-9,20,3),(-5,16,2),(-3,10,1),(0,4,0),(1,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-7,-12,14),(-48,3,8),(-44,2,7),(-32,0,6),(-19,0,6),(-8,0,4),(-3,0,2),(0,0,0)],
            "ElbowL": [(0,0,0),(-11,0,0),(48,0,0),(46,0,0),(34,0,0),(17,0,0),(4,0,0),(-2,0,0),(0,0,0)],
            "ArmR": [(0,0,0),(-15,0,-7),(18,0,-18),(23,3,-16),(12,0,-10),(3,0,-5),(-1,0,-3),(-3,0,0),(0,0,0)],
            "ThighL": [(0,0,0),(-2,0,0),(-14,6,2),(-16,7,2),(-11,5,1),(-6,2,0),(-2,0,0),(0,0,0),(0,0,0)],
            "KneeL": [(0,0,0),(4,0,0),(23,0,0),(25,0,0),(18,0,0),(11,0,0),(4,0,0),(0,0,0),(0,0,0)],
        },
        "ClericChorus": {
            "Hips": [(0,0,0),(0,4,0),(0,0,0),(0,-3,0),(0,-5,0),(0,-4,0),(0,-2,0),(0,0,0),(0,0,0)],
            "Spine": [(0,0,0),(7,10,-2),(-6,4,1),(-9,-2,2),(-10,-5,2),(-6,-4,2),(-1,-2,0),(2,0,0),(0,0,0)],
            "Head": [(0,0,0),(9,-5,0),(-9,8,2),(-14,4,1),(-11,-6,0),(-5,-4,0),(1,0,0),(4,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-12,-16,5),(-21,21,38),(-20,34,52),(-14,41,64),(-12,33,54),(-8,18,33),(-5,0,8),(0,0,0)],
            "ElbowL": [(0,0,0),(-16,0,0),(14,12,0),(16,24,0),(19,29,0),(14,24,0),(6,12,0),(0,0,0),(0,0,0)],
            "ArmR": [(0,0,0),(-12,10,-4),(-28,2,-44),(-30,-4,-63),(-23,-8,-76),(-22,-7,-61),(-19,0,-29),(-6,0,-9),(0,0,0)],
            "ElbowR": [(0,0,0),(-25,10,8),(-34,4,-4),(-21,0,-5),(-12,0,-5),(-8,0,-4),(-5,0,0),(-3,0,0),(0,0,0)],
            "GripR": [(0,0,0),(-5,0,0),(-11,0,-13),(-14,0,-18),(-12,0,-29),(-6,0,-17),(-3,0,-8),(0,0,0),(0,0,0)],
        },
        "ClericBlessing": {
            "Hips": [(0,0,0),(0,3,0),(0,6,0),(0,6,0),(0,5,0),(0,3,0),(0,2,0),(0,1,0),(0,0,0)],
            "Spine": [(0,0,0),(4,5,1),(-10,9,4),(-11,11,4),(-6,9,3),(-1,5,2),(3,2,1),(2,0,0),(0,0,0)],
            "Head": [(0,0,0),(10,0,0),(-14,2,-3),(-11,1,-4),(-4,-6,-2),(2,-5,0),(5,-1,0),(3,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-5,0,7),(-79,0,22),(-85,0,23),(-72,0,23),(-46,0,20),(-21,0,13),(-4,0,6),(0,0,0)],
            "ElbowL": [(0,0,0),(-3,0,0),(11,0,0),(13,0,0),(9,0,0),(6,0,0),(3,0,0),(0,0,0),(0,0,0)],
            "ArmR": [(0,0,0),(-5,13,-5),(-32,9,-26),(-45,6,-30),(-55,4,-21),(-44,0,-17),(-21,0,-9),(-5,0,-3),(0,0,0)],
            "ElbowR": [(0,0,0),(-30,20,18),(-18,10,0),(-22,5,0),(-26,5,0),(-19,3,0),(-10,0,0),(-3,0,0),(0,0,0)],
            "GripR": [(0,0,0),(-4,0,0),(-12,0,-23),(-16,0,-34),(-12,0,-38),(-8,0,-27),(-4,0,-9),(0,0,0),(0,0,0)],
        },
    }
    if fighter != 3:
        cleric_style(clips, fighter)
    actions(rig, clips)


def skulker_actions(rig):
    """Short steps with a low trailing hand. Snap to the cheek from a
    side-on lean, then tuck the shoulder under the bow on recovery."""
    actions(rig, {
        "RangerMarch": {
            "Hips": [(0,9,-4),(0,-2,-1),(0,-9,4),(0,1,1),(0,9,-4)],
            "Spine": [(13,-15,2),(17,-8,4),(11,11,-4),(16,6,-3),(13,-15,2)],
            "Head": [(-9,9,3),(-11,6,0),(-8,-8,-2),(-10,-5,1),(-9,9,3)],
            "ArmR": [(34,-9,-11),(4,1,-7),(-31,5,-12),(6,-3,-9),(34,-9,-11)],
            "ElbowR": [(-20,0,-8),(-34,3,-7),(-41,0,-4),(-26,0,-3),(-20,0,-8)],
            "ArmL": [(-16,1,14),(-10,1,11),(6,2,7),(-9,1,9),(-16,1,14)],
        },
        "RangerGuard": {
            "Spine": [(0,0,0),(6,11,3),(10,-9,4),(5,-4,1),(0,0,0)],
            "Head": [(0,0,0),(-6,-19,-3),(-7,21,-4),(-3,6,1),(0,0,0)],
            "ArmL": [(0,0,0),(-12,3,7),(-15,1,9),(-4,-2,3),(0,0,0)],
            "ArmR": [(0,0,0),(6,9,-6),(11,11,-8),(3,3,-5),(0,0,0)],
            "ElbowR": [(0,0,0),(-19,3,-3),(-29,4,-3),(-9,-1,-1),(0,0,0)],
            "ThighL": [(0,0,0),(-7,0,0),(-11,3,0),(-4,1,0),(0,0,0)],
            "KneeL": [(0,0,0),(14,0,0),(21,0,0),(7,0,0),(0,0,0)],
        },
        "RangerDraw": {
            "Hips": [(0,0,0),(0,-5,1),(0,-19,1),(0,-21,0),(0,-21,0)],
            "Spine": [(0,0,0),(8,-17,2),(5,-25,2),(3,-30,-1),(3,-30,-1)],
            "Head": [(0,0,0),(-9,18,-2),(-6,29,-1),(-4,37,2),(-4,37,2)],
            "ArmL": [(0,0,0),(-21,2,9),(-32,1,13),(-34,1,14),(-34,1,14)],
            "ArmR": [(0,0,0),(-23,2,-14),(-36,-3,-22),(-42,-5,-26),(-42,-5,-26)],
            "ThighL": [(0,0,0),(-9,4,0),(-17,11,0),(-19,13,0),(-19,13,0)],
            "KneeL": [(0,0,0),(8,0,0),(16,0,0),(19,0,0),(19,0,0)],
            "ThighR": [(0,0,0),(-4,1,-2),(-10,4,-3),(-13,6,-3),(-13,6,-3)],
            "KneeR": [(0,0,0),(9,0,0),(19,0,0),(24,0,0),(24,0,0)],
        },
        "RangerRelease": {
            "Spine": [(0,0,0),(-5,-9,-4),(6,8,2),(9,6,3),(0,0,0)],
            "Head": [(0,0,0),(1,5,2),(-4,-4,-1),(-6,-5,-3),(0,0,0)],
            "ArmR": [(0,0,0),(9,-14,-32),(19,6,-17),(11,5,-6),(0,0,0)],
            "ElbowR": [(0,0,0),(-21,-12,0),(-17,-2,-4),(-9,3,0),(0,0,0)],
            "ArmL": [(0,0,0),(-3,1,6),(15,6,7),(9,1,2),(0,0,0)],
        },
    })


def vorga_actions(rig):
    """Hold the sun shield high, then pivot off the rear leg for a
    descending cut. Absorb the counter with the shield close to the ribs."""
    actions(rig, {
        "ShieldMarch": {
            "Hips": [(0,7,-2),(0,0,1),(0,-7,2),(0,-2,-1),(0,7,-2)],
            "Spine": [(4,-11,2),(7,-4,1),(3,8,-2),(5,3,-1),(4,-11,2)],
            "Head": [(-2,8,1),(-4,3,0),(-2,-6,0),(-3,-2,-1),(-2,8,1)],
            "ArmR": [(21,0,-7),(4,-4,-4),(-15,-6,-4),(-2,-4,-5),(21,0,-7)],
            "ElbowR": [(-11,-1,0),(-16,0,0),(-24,0,0),(-18,1,0),(-11,-1,0)],
            "ArmL": [(-17,2,5),(-13,1,3),(-9,2,2),(-15,3,4),(-17,2,5)],
        },
        "ShieldGuard": {
            "Spine": [(0,0,0),(1,6,-1),(3,-6,1),(1,-4,2),(0,0,0)],
            "Head": [(0,0,0),(-3,-11,1),(-5,9,-1),(-1,6,-2),(0,0,0)],
            "ArmL": [(0,0,0),(-3,-6,3),(-10,-8,4),(-4,-5,2),(0,0,0)],
            "ElbowL": [(0,0,0),(-4,1,0),(-6,1,0),(-2,0,0),(0,0,0)],
            "ArmR": [(0,0,0),(-7,5,-7),(-10,8,-9),(-3,4,-4),(0,0,0)],
            "ElbowR": [(0,0,0),(-10,0,0),(-15,0,0),(-9,0,0),(0,0,0)],
        },
        "ShieldBrace": {
            "Hips": [(0,0,0),(0,-4,0),(0,-7,0),(0,-3,0),(0,0,0)],
            "Spine": [(0,0,0),(3,-4,-2),(-5,-6,2),(2,5,3),(0,0,0)],
            "Head": [(0,0,0),(3,7,-1),(6,11,-2),(-2,-1,0),(0,0,0)],
            "ArmL": [(0,0,0),(-11,-2,3),(13,-2,4),(-8,-2,1),(0,0,0)],
            "ElbowL": [(0,0,0),(-3,0,0),(-7,1,0),(-4,1,0),(0,0,0)],
            "ThighL": [(0,0,0),(-7,1,0),(-13,3,0),(-5,0,0),(0,0,0)],
            "KneeL": [(0,0,0),(11,0,0),(24,0,0),(10,0,0),(0,0,0)],
        },
        "ShieldStrike": {
            "Hips": [(0,0,0),(0,-15,0),(0,13,0),(0,9,0),(0,0,0)],
            "ThighL": [(0,0,0),(-7,4,2),(-20,-8,2),(-10,-4,1),(0,0,0)],
            "KneeL": [(0,0,0),(14,0,0),(32,0,0),(19,0,0),(0,0,0)],
            "ThighR": [(0,0,0),(-12,5,-3),(3,-5,0),(-3,-1,0),(0,0,0)],
            "KneeR": [(0,0,0),(19,0,0),(-3,0,0),(4,0,0),(0,0,0)],
            "Spine": [(0,0,0),(-9,-17,6),(11,5,-4),(12,17,-6),(0,0,0)],
            "Head": [(0,0,0),(6,19,-3),(-5,-11,2),(-7,-16,3),(0,0,0)],
            "ArmR": [(0,0,0),(-22,-17,-24),(19,7,-4),(14,15,2),(0,0,0)],
            "ElbowR": [(0,0,0),(-32,0,0),(26,1,0),(7,0,0),(0,0,0)],
            "ArmL": [(0,0,0),(-16,-4,4),(23,-11,8),(-5,-5,5),(0,0,0)],
        },
        "ShieldRecover": {
            "Spine": [(0,0,0),(10,11,-5),(3,4,-3),(-4,-8,2),(0,0,0)],
            "ArmR": [(0,0,0),(16,11,4),(9,-7,-6),(-3,-5,-2),(0,0,0)],
            "ElbowR": [(0,0,0),(10,0,-2),(-4,0,-5),(-16,0,-4),(0,0,0)],
            "ArmL": [(0,0,0),(-14,-4,3),(-18,0,2),(-9,-3,1),(0,0,0)],
        },
    })


def actions(rig, clips):
    for title, tracks in clips.items():
        anim = rig.animation_data_create()
        action = bpy.data.actions.new(title)
        anim.action = action
        for name, keys in tracks.items():
            obj = rig.pose.bones[name]
            obj.rotation_mode = "QUATERNION"
            for j, angles in enumerate(keys):
                obj.rotation_quaternion = Euler(tuple(map(radians, angles))).to_quaternion()
                obj.keyframe_insert(data_path="rotation_quaternion", frame=1 + j * 6)
        track = anim.nla_tracks.new()
        track.name = title
        track.strips.new(title, 1, action)
        anim.action = None
        for bone in rig.pose.bones:
            bone.rotation_quaternion.identity()
    bpy.context.scene.frame_set(1)


def great_axe_actions(rig, fighter):
    """The rear foot bears the lift, the front knee catches the head.
    Both shoulders guide a single haft. Runtime IK closes the two grips
    after the additive body keys have blended with stance and foot planting.
    """
    # Turn at the shoulders, lift, depth of crouch, side, recovery lean.
    turn, raise_by, dip, side, drag = {
        10: (22, 55, 14, 1, 8),    # Edric lifts high then stands his ground.
        15: (36, 44, 11, -1, 15),  # The Dread King reaps from the opposite side.
        38: (17, 40, 23, 1, 6),    # Thorek drives up from a low, wide stance.
        54: (30, 50, 19, -1, 11),  # Vorn rolls through, leading with the shoulder.
    }[fighter]
    rest = (0,0,0)

    def cut(heavy):
        # Frame 25 is the damage sample. Hold just before dropping the edge.
        t = side * turn * (1 if heavy else .65)
        lift = raise_by * (1.13 if heavy else .78)
        depth = dip * (1.12 if heavy else .77)
        stop = drag * (1.25 if heavy else .65)
        arc = [0,.28,.91,1,.47,.14,.08,.04,0]
        tracks = {
            "Hips": [rest,(0,-.15*t,0),(0,-.41*t,0),(0,-.22*t,0),(0,.31*t,0),(0,.44*t,0),(0,.22*t,0),(0,.06*t,0),rest],
            "Spine": [rest,(-4,-.33*t,-side*2),(-12,-t,-side*6),(-16,-.74*t,-side*4),(10,.26*t,side*3),(11+stop,.52*t,side*6),(stop,.37*t,side*4),(2,.08*t,0),rest],
            "Head": [rest,(2,.36*t,0),(9,1.08*t,side*4),(10,.77*t,side*3),(-7,-.41*t,-side*2),(-7-stop*.6,-.69*t,-side*5),(-stop*.6,-.49*t,-side*2),(-1,-.09*t,0),rest],
            "ThighR": [rest,(-.35*depth,0,0),(-depth,.18*t,-3),(-.74*depth,.1*t,-2),(-3,-.17*t,0),(1,-.24*t,0),(0,-.08*t,0),rest,rest],
            "KneeR": [(depth*v,0,0) for v in (0,.55,1.6,1.17,.25,.08,0,0,0)],
            "ThighL": [rest,(-2,0,0),(-3,.26*t,1),(-6,.22*t,1),(-depth,-.2*t,2),(-1.22*depth,-.22*t,3),(-.68*depth,-.12*t,2),(-.18*depth,0,0),rest],
            "KneeL": [(depth*v,0,0) for v in (0,.18,.3,.64,1.57,1.85,1.15,.22,0)],
        }
        for arm, sign in (("R",-1),("L",1)):
            tracks["Arm"+arm] = [(-lift*v,0,(sign*9-.42*t)*v) for v in arc]
            tracks["Elbow"+arm] = [(-.42*lift*v,0,sign*8*v) for v in arc]
        return tracks

    sway = side * turn / 6
    actions(rig, {
        "AxeMarch": {
            "Hips": [(0,4,-1),rest,(0,-4,1),rest,(0,4,-1)],
            "Spine": [(1,-7,sway),(4,0,1),(1,7,-sway),(4,0,-1),(1,-7,sway)],
            "Head": [(-1,4,-sway),(-2,0,0),(-1,-4,sway),(-2,0,0),(-1,4,-sway)],
            "ArmR": [(-9,0,-4),(-4,0,0),(-11,0,4),(-4,0,0),(-9,0,-4)],
            "ArmL": [(-11,0,-4),(-4,0,0),(-9,0,4),(-4,0,0),(-11,0,-4)],
        },
        "AxeGuard": {
            "Spine": [rest,(-2,sway,1),(-1,1.5*sway,0),(1,-sway,-1),rest],
            "Head": [rest,(2,-2*sway,-1),(1,-2*sway,0),(-1,sway,1),rest],
            "ArmR": [rest,(-5,0,2),(-7,0,4),(-2,0,2),rest],
            "ArmL": [rest,(-5,0,2),(-7,0,4),(-2,0,2),rest],
        },
        "AxeChop": cut(False),
        "GreatCleave": cut(True),
        "AxeRecover": {
            "Hips": [rest,(0,side*3,0),(0,side*2,0),rest,rest],
            "Spine": [rest,(drag*.3,side*3,1),(-4,-side*4,-1),(-2,0,0),rest],
            "ArmR": [rest,(6,0,0),(-10,0,side*6),(-5,0,side*3),rest],
            "ArmL": [rest,(6,0,0),(-10,0,side*6),(-5,0,side*3),rest],
        },
    })


def company_ranger(rig, fighter):
    """Finn ducks into the string, Isolde holds high, Flamus sweeps up from the hip.

    Angles are in game axes. The string solver takes over both wrists as the
    draw settles, then yields the right hand to the authored release.
    """
    rest = (0, 0, 0)

    def cycle(a, b, c, d):
        return [a, b, c, d, a]

    def beat(a, b, c):
        return cycle(rest, a, b, c)

    def draw(a, b, anchor):
        return [rest, a, b, anchor, anchor]

    if fighter == 4:
        # A low, quick stalk. Lead with the left foot and tuck the draw
        # elbow back down beside the ribs as the arrow clears.
        march = {
            "Hips": cycle((0,5,-2),(0,0,0),(0,-5,2),(0,0,0)),
            "Spine": cycle((5,-9,3),(8,0,1),(4,9,-3),(8,0,-1)),
            "Head": cycle((-4,4,0),(-6,0,0),(-4,-4,0),(-6,0,0)),
            "ArmR": cycle((18,0,-4),(-4,0,-5),(-27,-3,-1),(-2,0,-3)),
            "ElbowR": cycle((-17,0,0),(-9,0,0),(-4,0,0),(-7,0,0)),
            "ArmL": cycle((-14,1,6),(-9,0,4),(1,0,2),(-9,0,4)),
        }
        guard = {
            "Spine": beat((3,4,1),(5,5,0),(2,-2,-1)),
            "Head": beat((-3,-7,-1),(-4,-9,0),(-2,4,1)),
            "ArmL": beat((-4,1,2),(-8,0,3),(-3,0,1)),
            "ElbowR": beat((-3,-2,0),(-7,0,0),(-1,1,0)),
        }
        wind = {
            "Hips": draw((0,-6,0),(0,-10,0),(0,-14,0)),
            "Spine": draw((6,-11,2),(4,-22,2),(3,-27,1)),
            "Head": draw((-4,9,-1),(-4,21,-1),(-3,31,-1)),
            "ThighL": draw((-4,3,0),(-7,5,0),(-9,7,0)),
            "KneeL": draw((5,0,0),(10,0,0),(14,0,0)),
            "ArmL": draw((-7,0,4),(-12,0,7),(-20,0,9)),
            "ArmR": draw((-10,-2,-4),(-23,-2,-9),(-26,0,-14)),
        }
        loose = {
            "Spine": beat((3,-4,2),(5,-1,2),(2,2,1)),
            "Head": beat((-2,3,0),(-3,1,-1),(-1,-1,0)),
            "ArmR": beat((1,-14,-13),(14,-13,-10),(8,-4,-1)),
            "ElbowR": beat((-11,-8,0),(-19,-7,0),(-6,-3,0)),
            "ArmL": beat((3,1,3),(12,4,6),(4,1,3)),
        }
    elif fighter == 9:
        # Isolde watches over a still bow. Lift the chin and open the
        # chest before the shot. Leave the bow up after release.
        march = {
            "Hips": cycle((0,2,-1),(0,0,0),(0,-2,1),(0,0,0)),
            "Spine": cycle((-1,-4,1),(1,0,0),(-1,4,-1),(1,0,0)),
            "ArmR": cycle((12,2,-3),(-1,1,-2),(-16,0,-3),(-2,0,-1)),
            "ElbowR": cycle((-11,0,0),(-5,0,0),(-2,0,0),(-6,0,0)),
            "ArmL": cycle((-4,2,2),(-1,1,1),(4,0,1),(-1,1,1)),
        }
        guard = {
            "Spine": beat((-1,-1,0),(-2,2,-1),(0,2,0)),
            "Head": beat((-3,2,0),(-2,-6,1),(0,-3,0)),
            "ArmL": beat((-2,0,0),(-5,0,2),(-4,0,1)),
            "ElbowR": beat((2,0,0),(5,0,0),(1,0,0)),
        }
        wind = {
            "Hips": draw((0,-3,0),(0,-7,0),(0,-11,0)),
            "Spine": draw((-4,-5,-2),(-8,-17,-3),(-9,-25,-4)),
            "Head": draw((1,6,0),(4,18,2),(7,28,4)),
            "ThighL": draw((-1,2,0),(-2,4,0),(-3,6,0)),
            "KneeL": draw((2,0,0),(4,0,0),(6,0,0)),
            "ArmL": draw((-16,0,5),(-24,0,6),(-26,0,6)),
            "ArmR": draw((-14,1,-8),(-20,1,-16),(-23,1,-23)),
        }
        loose = {
            "Spine": beat((-3,-3,-1),(-4,-6,-2),(-2,-3,-1)),
            "Head": beat((2,3,1),(3,5,1),(1,3,0)),
            "ArmR": beat((1,-7,-22),(4,-10,-20),(2,-3,-6)),
            "ElbowR": beat((-8,-14,0),(-9,-8,0),(-3,0,0)),
            "ArmL": beat((-4,0,1),(-6,0,3),(-3,0,1)),
        }
    else:
        assert fighter == 17
        # Flamus drives through the rear leg, snaps the draw shoulder
        # open and throws the free hand wide as the feathers fly.
        march = {
            "Hips": cycle((0,6,-2),(0,0,0),(0,-6,2),(0,0,0)),
            "Spine": cycle((1,-8,3),(4,0,1),(2,8,-3),(4,0,-1)),
            "ArmR": cycle((23,2,-5),(-6,0,-4),(-28,-3,-4),(-4,0,-4)),
            "ElbowR": cycle((-20,0,0),(-7,0,0),(-4,0,0),(-7,0,0)),
            "ArmL": cycle((-10,2,7),(-3,0,5),(6,0,3),(-5,1,4)),
        }
        guard = {
            "Spine": beat((2,-4,1),(0,-5,2),(-2,3,-1)),
            "Head": beat((-1,5,0),(2,7,-1),(1,-5,1)),
            "ArmL": beat((3,0,1),(-6,0,4),(-3,0,2)),
            "ArmR": beat((1,1,-2),(-5,2,-4),(-2,0,-2)),
        }
        wind = {
            "Hips": draw((0,-2,0),(0,-8,0),(0,-16,0)),
            "Spine": draw((4,-6,4),(-1,-19,1),(-6,-29,-3)),
            "Head": draw((-2,8,-3),(1,20,-1),(4,32,2)),
            "ThighR": draw((-5,-2,0),(-4,-5,0),(-2,-7,0)),
            "KneeR": draw((8,0,0),(6,0,0),(3,0,0)),
            "ArmL": draw((5,1,6),(-9,0,13),(-24,0,8)),
            "ArmR": draw((-7,0,-4),(-16,0,-12),(-24,0,-27)),
        }
        loose = {
            "Spine": beat((-4,-8,-3),(-2,-12,-4),(2,-3,-2)),
            "Head": beat((3,7,2),(1,10,3),(-1,2,0)),
            "ArmR": beat((0,-16,-33),(9,-14,-32),(6,-3,-11)),
            "ElbowR": beat((-4,-10,0),(-3,-8,0),(-2,-2,0)),
            "ArmL": beat((2,1,4),(9,3,6),(2,1,2)),
        }
    actions(rig, {
        "RangerMarch": march, "RangerGuard": guard,
        "RangerDraw": wind, "RangerRelease": loose,
    })


def beat(a, b, c):
    return [(0,0,0), a, b, c, (0,0,0)]


def cast(load, release, reach, peak, fall, draw, settle):
    return [(0,0,0), load, release, reach, peak, fall, draw, settle, (0,0,0)]


def cleric_style(clips, fighter):
    """Keep the contact keys and planted legs. Shape each spell around the free hand."""
    walk, guard, bolt, heal, choir = (clips["Cleric" + key] for key in
                                      ("March", "Guard", "Bolt", "Blessing", "Chorus"))
    if fighter in (21, 26, 32, 36, 41, 46, 49, 53, 57):
        # Carry the long ferrule clear of the leading foot on the downstep.
        walk["ElbowL"] = [(-13,0,0),(-19,0,0),(-18,0,0),(-16,0,0),(-13,0,0)]
    if fighter == 6:
        # Imani catches the rain in her palm and sweeps it down across the line.
        walk["ArmR"] = [(11,0,-8),(-8,0,-6),(-22,3,-4),(-6,0,-5),(11,0,-8)]
        guard["ArmR"] = beat((-5,0,-3),(-9,5,-6),(-3,1,-2))
        guard["Head"] = beat((3,4,0),(6,2,-3),(-2,-6,0))
        bolt["ArmR"] = cast((-24,12,-7),(-42,14,-38),(-34,3,-45),(-18,0,-44),
                            (1,0,-28),(5,0,-14),(3,0,-6))
        bolt["ArmL"] = cast((-13,-9,16),(-42,2,17),(-40,4,16),(-29,4,11),
                            (-17,0,7),(-9,0,4),(-4,0,2))
        heal["ArmR"] = cast((-16,10,-7),(-69,6,-34),(-83,0,-26),(-69,2,-13),
                            (-41,0,-10),(-13,0,-5),(-3,0,-3))
        heal["Head"] = cast((4,1,1),(-17,11,-4),(-17,7,-4),(-2,3,-1),
                            (7,-2,0),(6,-6,0),(2,-2,0))
        choir["ArmR"] = cast((-36,8,-9),(-67,2,-21),(-58,0,-42),(-34,-6,-64),
                             (-17,-4,-57),(-6,-3,-35),(-2,0,-12))
    elif fighter == 11:
        # Seraph opens both arms like wings, holding the high point through contact.
        walk["Spine"] = [(-3,-4,1),(0,0,0),(-3,4,-1),(0,0,0),(-3,-4,1)]
        guard["ArmL"] = beat((-4,1,4),(-8,1,7),(-6,0,3))
        guard["Head"] = beat((-4,-5,1),(-6,-3,1),(-2,5,0))
        bolt["ArmR"] = cast((-8,0,-26),(8,0,-59),(14,0,-54),(9,2,-47),
                            (6,2,-32),(2,0,-17),(0,0,-5))
        bolt["Spine"] = cast((-12,7,0),(6,-12,-2),(7,-14,-2),(4,-10,-1),
                             (2,-6,0),(-1,-3,0),(-2,0,0))
        heal["ArmL"] = cast((-19,0,10),(-90,0,31),(-97,0,34),(-92,0,35),
                            (-72,0,31),(-38,0,22),(-11,0,10))
        heal["ArmR"] = cast((-7,2,-15),(-29,0,-50),(-38,0,-57),(-44,2,-53),
                            (-31,0,-39),(-14,0,-20),(-4,0,-8))
        choir["ArmR"] = cast((-11,0,-9),(-18,4,-66),(-20,0,-87),(-15,-4,-94),
                             (-13,-5,-78),(-12,-2,-49),(-7,0,-19))
        choir["ArmL"] = cast((-11,0,9),(-18,21,52),(-20,31,69),(-15,36,77),
                             (-13,32,63),(-12,21,41),(-7,7,15))
    elif fighter == 18:
        # Malrec hooks the witchfire back to his chest before returning it to an ally.
        walk["Spine"] = [(8,-7,3),(10,0,2),(7,7,-2),(10,0,0),(8,-7,3)]
        guard["Spine"] = beat((4,3,1),(6,6,2),(3,1,2))
        guard["ElbowR"] = beat((-12,0,0),(-21,0,0),(-16,0,0))
        bolt["Spine"] = cast((1,15,4),(16,-20,-6),(18,-22,-5),(14,-17,-4),
                             (9,-12,-2),(4,-6,-1),(2,0,0))
        bolt["ArmR"] = cast((-36,4,-11),(26,4,-22),(35,1,-19),(21,0,-10),
                            (8,0,-5),(-5,0,-3),(-4,0,0))
        heal["ArmR"] = cast((-23,4,-23),(-72,8,-17),(-66,5,-15),(-38,12,-11),
                            (-22,12,-7),(-13,5,-3),(-4,0,-1))
        heal["ElbowR"] = cast((-10,0,0),(-8,5,0),(-23,9,0),(-54,24,18),
                              (-61,26,19),(-42,18,9),(-18,7,0))
        heal["Spine"] = cast((9,4,0),(7,16,6),(3,16,5),(-8,11,3),
                             (-9,4,0),(-3,0,0),(3,-3,0))
        # The palm is sculpted cupped around a flame. Unfold the elbow
        # on the downbeat to clear the hood without turning the palm over.
        choir["ElbowR"] = cast((-16,10,5),(-12,5,0),(7,0,0),(25,0,0),
                               (15,0,-3),(5,0,-2),(-2,0,0))
        choir["Spine"] = cast((11,9,0),(14,2,-3),(7,-8,-2),(-5,-14,3),
                              (-6,-9,3),(2,-4,2),(5,0,0))
        choir["ArmR"] = cast((-17,4,-8),(-38,0,-16),(-58,2,-28),(-19,-34,-76),
                             (-29,0,-68),(-25,0,-40),(-8,0,-16))
    elif fighter == 21:
        # Nimue floats the lotus up from the hip and scatters dew from her fingers.
        walk["ArmR"] = [(10,0,-6),(-2,0,-8),(-14,0,-10),(-1,0,-7),(10,0,-6)]
        guard["ArmL"] = beat((-5,0,3),(-10,1,7),(-3,0,2))
        guard["Head"] = beat((4,3,-4),(6,2,-5),(0,-5,2))
        bolt["ArmR"] = cast((-34,3,-12),(-57,4,-21),(-44,3,-33),(-19,0,-49),
                            (-2,0,-32),(4,1,-17),(2,0,-7))
        bolt["Spine"] = cast((-6,14,2),(7,-11,-4),(8,-16,-4),(2,-9,-3),
                             (-1,-5,-1),(-2,-3,0),(-1,1,0))
        heal["ArmR"] = cast((-8,4,-4),(-61,4,-18),(-66,3,-34),(-47,3,-56),
                            (-29,0,-47),(-12,0,-28),(-6,0,-10))
        choir["ArmR"] = cast((-13,4,-12),(-50,4,-39),(-58,3,-61),(-37,1,-83),
                             (-26,0,-64),(-8,0,-37),(-4,0,-15))
    elif fighter == 26:
        # Ithil sends the current forward, then follows the receding tide back.
        walk["Spine"] = [(6,-3,2),(5,0,0),(6,3,-2),(5,0,0),(6,-3,2)]
        guard["Spine"] = beat((3,4,0),(5,7,2),(3,3,1))
        guard["ElbowR"] = beat((-9,0,0),(-16,4,0),(-9,0,0))
        bolt["ArmR"] = cast((-12,0,-8),(-48,9,-14),(-54,8,-17),(-42,2,-21),
                            (-18,0,-15),(-4,0,-10),(3,0,-4))
        bolt["Spine"] = cast((-10,10,1),(14,-16,-4),(17,-17,-3),(8,-17,-2),
                             (2,-6,-2),(-2,-1,0),(-3,1,0))
        heal["ArmR"] = cast((-20,4,-12),(-42,3,-54),(-58,0,-46),(-71,2,-28),
                            (-44,0,-16),(-28,0,-10),(-14,0,-3))
        choir["ArmR"] = cast((-10,2,-8),(-5,2,-38),(-8,1,-62),(-16,1,-72),
                             (-37,1,-51),(-32,0,-23),(-11,0,-7))
    elif fighter == 49:
        # Naeris snaps out the thorn wand and closes her free arm like a snare.
        walk["ArmL"] = [(-12,0,4),(-8,0,2),(-3,0,1),(-9,0,2),(-12,0,4)]
        guard["Head"] = beat((4,-6,3),(7,-10,5),(2,-4,1))
        guard["ArmR"] = beat((-5,0,-4),(-12,4,-10),(-6,1,-5))
        bolt["ArmR"] = cast((-13,0,-23),(7,0,-40),(22,0,-33),(8,1,-20),
                            (-15,3,-14),(-24,2,-12),(-7,1,-5))
        bolt["Spine"] = cast((-7,17,5),(12,-23,-5),(15,-26,-6),(9,-14,-2),
                             (1,-7,-1),(-3,0,0),(-1,4,0))
        heal["ArmR"] = cast((-27,0,-7),(-48,0,-48),(-47,0,-31),(-40,4,-17),
                            (-27,3,-14),(-13,0,-8),(-4,0,-3))
        heal["ElbowR"] = cast((-5,0,0),(-9,2,1),(-15,8,6),(-39,8,7),
                              (-43,12,10),(-28,5,4),(-9,3,2))
        choir["ArmR"] = cast((-22,0,-18),(-39,2,-63),(-20,0,-87),(-13,1,-72),
                             (-30,3,-48),(-24,4,-23),(-8,1,-11))
    elif fighter == 32:
        # Helvi brings the lantern up, then lets the light spill down the steps.
        walk["Spine"] = [(1,-5,2),(4,0,1),(1,5,-2),(4,0,-1),(1,-5,2)]
        guard["ArmL"] = beat((-7,2,3),(-13,4,6),(-6,1,3))
        guard["Head"] = beat((3,4,-2),(7,6,-5),(1,-4,1))
        bolt["ArmR"] = cast((-13,2,-6),(-41,1,-17),(-62,2,-28),(-42,2,-42),
                            (-28,0,-26),(-14,0,-16),(-5,0,-7))
        bolt["Spine"] = cast((-5,11,1),(6,-13,-4),(11,-16,-4),(9,-14,-2),
                             (5,-7,-1),(0,-4,0),(-2,1,0))
        heal["ArmR"] = cast((-22,2,-14),(-67,5,-25),(-74,7,-46),(-43,2,-49),
                            (-18,0,-37),(-4,0,-24),(1,0,-10))
        choir["ArmR"] = cast((-24,2,-18),(-68,5,-42),(-60,4,-69),(-25,0,-86),
                             (-9,0,-58),(-3,0,-28),(1,0,-14))
    elif fighter == 36:
        # Ormund thrusts the brazier out like a smith feeding the fire.
        walk["ArmR"] = [(13,0,-10),(-1,0,-7),(-22,0,-5),(-4,0,-6),(13,0,-10)]
        guard["Spine"] = beat((3,4,1),(7,6,3),(4,-4,1))
        guard["ArmR"] = beat((-7,-3,-5),(-11,-5,-11),(-4,-2,-5))
        bolt["ArmR"] = cast((-25,0,-7),(-6,1,-25),(16,2,-38),(18,1,-27),
                            (13,0,-17),(6,0,-8),(1,0,-3))
        bolt["Spine"] = cast((-9,15,4),(12,-9,-5),(16,-14,-6),(9,-11,-4),
                             (5,-6,-2),(0,-2,-1),(-1,0,0))
        heal["ArmR"] = cast((-7,0,-15),(-25,5,-34),(-56,7,-38),(-60,1,-26),
                            (-42,1,-16),(-26,0,-14),(-11,0,-9))
        choir["ArmR"] = cast((-11,0,-13),(-21,5,-53),(-42,7,-83),(-56,1,-62),
                             (-49,1,-43),(-30,0,-24),(-9,0,-10))
    elif fighter == 53:
        # Haldra hooks the violet flame inward before flinging it to the line.
        walk["ArmR"] = [(7,0,-9),(-3,0,-12),(-16,1,-15),(-4,0,-11),(7,0,-9)]
        guard["ArmR"] = beat((-12,2,-10),(-21,6,-17),(-8,2,-7))
        guard["Head"] = beat((4,-3,1),(8,-8,4),(2,5,-2))
        bolt["ArmR"] = cast((-54,2,-14),(-46,2,-51),(-25,3,-73),(-7,1,-55),
                            (7,0,-35),(4,0,-14),(0,0,-4))
        bolt["Spine"] = cast((-6,18,3),(10,-16,-5),(13,-19,-6),(6,-11,-4),
                             (2,-6,-2),(0,-2,0),(-1,2,0))
        heal["ArmR"] = cast((-31,1,-32),(-60,5,-23),(-52,3,-18),(-36,2,-44),
                            (-19,1,-37),(-11,0,-26),(-2,0,-11))
        choir["ArmR"] = cast((-33,1,-44),(-56,5,-28),(-49,3,-56),(-24,1,-91),
                             (-16,0,-71),(-8,0,-41),(-2,0,-19))
    elif fighter == 41:
        # Mizzi flicks venom off her fingers, then opens the healing palm.
        walk["Spine"] = [(7,-10,3),(10,-2,2),(5,9,-3),(9,2,-1),(7,-10,3)]
        guard["Head"] = beat((3,8,-4),(-4,-12,6),(4,-4,3))
        guard["ArmR"] = beat((-10,0,-12),(-20,5,-18),(-7,1,-9))
        bolt["ArmR"] = cast((-32,-4,-12),(-51,2,-48),(-22,5,-66),(-5,1,-42),
                            (1,0,-21),(-5,0,-11),(-3,0,-6))
        bolt["Spine"] = cast((-5,12,4),(12,-12,-6),(10,-20,-6),(4,-14,-4),
                             (1,-5,-2),(0,1,1),(-1,3,2))
        heal["ArmR"] = cast((-7,0,-6),(-38,6,-13),(-59,8,-25),(-60,4,-47),
                            (-28,0,-43),(-9,0,-22),(-4,0,-8))
        choir["ArmR"] = cast((-15,0,-17),(-54,5,-42),(-60,3,-73),(-38,0,-97),
                             (-26,0,-64),(-19,0,-42),(-6,0,-22))
    elif fighter == 46:
        # Grib stirs the embers with a round, low sweep before the reach.
        walk["ArmR"] = [(14,0,-11),(-5,0,-8),(-34,3,-6),(-8,0,-7),(14,0,-11)]
        guard["Spine"] = beat((6,-4,3),(11,-8,6),(4,6,2))
        guard["ElbowR"] = beat((-11,0,0),(-27,4,-3),(-7,1,-2))
        bolt["ArmR"] = cast((-14,2,-18),(-6,4,-34),(12,4,-54),(16,2,-31),
                            (7,0,-16),(1,0,-8),(-3,0,-5))
        bolt["Spine"] = cast((4,16,2),(15,-9,-3),(17,-16,-4),(11,-11,-3),
                             (7,-6,-2),(3,-1,0),(2,2,1))
        heal["ArmR"] = cast((6,0,-29),(-19,3,-41),(-46,6,-39),(-58,2,-24),
                            (-39,0,-18),(-17,0,-11),(-6,0,-6))
        choir["ArmR"] = cast((-3,0,-24),(-21,4,-51),(-36,6,-72),(-53,2,-88),
                             (-40,0,-61),(-21,0,-38),(-8,0,-16))
    elif fighter == 57:
        # Skrit calls up the drowned, then draws a fist toward his chest.
        walk["Spine"] = [(4,-7,-3),(6,-1,-1),(3,7,3),(5,0,1),(4,-7,-3)]
        guard["ArmL"] = beat((-8,1,5),(-15,3,12),(-10,1,6))
        guard["Head"] = beat((-3,-9,4),(-6,-14,6),(4,7,-2))
        bolt["ArmR"] = cast((-44,-5,-11),(-32,-2,-51),(-11,1,-64),(4,1,-39),
                            (8,0,-24),(3,0,-17),(-3,0,-9))
        bolt["Spine"] = cast((-7,16,4),(9,-14,-4),(12,-17,-5),(8,-9,-3),
                             (2,-6,-1),(1,-1,0),(-1,3,1))
        heal["ArmR"] = cast((-13,0,-22),(-53,4,-47),(-75,5,-41),(-54,3,-23),
                            (-46,0,-15),(-28,0,-9),(-16,0,-5))
        choir["ArmR"] = cast((-12,2,-37),(-32,3,-69),(-56,4,-96),(-31,0,-91),
                             (-37,0,-54),(-29,0,-29),(-14,0,-13))
    else:
        raise ValueError(f"No staff style for {fighter}")


def knight_style(clips, fighter):
    walk, guard, strike, brace, reset = (clips["Shield" + key] for key in
                                        ("March", "Guard", "Strike", "Brace", "Recover"))
    if fighter == 5:
        # Osric carries his only weapon on the right. Drive the boss straight
        # through contact and keep its face vertical as the shoulder extends.
        walk["ArmR"] = [(-6,0,-5),(-12,0,-7),(-19,0,-8),(-10,0,-7),(-6,0,-5)]
        walk["ArmL"] = [(-23,2,4),(-4,0,5),(21,0,3),(1,0,5),(-23,2,4)]
        guard["ArmR"] = beat((-5,0,-2),(-10,0,-4),(-6,0,-2))
        guard["Spine"] = beat((3,4,0),(5,8,2),(2,3,1))
        strike["Spine"] = beat((-4,-13,-5),(13,19,6),(6,11,3))
        strike["Head"] = beat((2,12,2),(-8,-20,-4),(-4,-13,-2))
        strike["ArmR"] = beat((13,-12,-14),(-53,7,-7),(-24,4,-4))
        strike["ElbowR"] = beat((-24,0,0),(-5,0,0),(-15,0,0))
        strike["GripR"] = beat((15,2,0),(45,-15,0),(33,-6,0))
        strike["ArmL"] = beat((-20,0,6),(33,0,14),(12,0,8))
        for joint in ["Arm", "Elbow", "Thigh", "Knee"]:
            side = "L" if joint in ("Arm", "Elbow") else "R"
            opposite = "R" if side == "L" else "L"
            brace[joint + opposite] = [(x,-y,-z) for x,y,z in brace.pop(joint + side)]
        brace["Spine"] = beat((5,4,0),(-5,10,-3),(-2,-2,0))
        reset["ArmR"] = beat((-7,2,-3),(-13,0,-5),(-7,0,-4))
    elif fighter == 8:
        # Darius presents the shield, then cuts over its rim with the sword.
        walk["ArmL"] = [(-17,0,7),(-12,0,6),(-6,0,5),(-11,0,6),(-17,0,7)]
        guard["ArmL"] = beat((-9,-3,3),(-14,-4,4),(-6,-2,2))
        guard["Head"] = beat((2,-5,-1),(0,-9,0),(-3,4,0))
        strike["ArmL"] = beat((-26,-4,6),(6,-11,15),(-11,-3,9))
        strike["ArmR"] = beat((-23,-13,-19),(21,12,-2),(14,18,8))
        strike["ElbowR"] = beat((-24,0,0),(19,0,0),(-4,0,0))
        strike["Spine"] = beat((-6,-16,-7),(8,13,5),(6,17,5))
        brace["ArmL"] = beat((-17,0,6),(-8,-3,9),(-14,1,6))
        reset["Spine"] = beat((7,9,3),(4,6,2),(-2,-3,-1))
    elif fighter == 20:
        # Oryn stays behind the elm shield, then steps into a short low cut.
        walk["ArmL"] = [(-12,0,4),(-8,0,3),(-9,0,4),(-14,0,4),(-12,0,4)]
        guard["Spine"] = beat((4,2,2),(6,3,1),(3,-3,1))
        guard["ArmL"] = beat((-10,0,4),(-17,2,7),(-8,1,6))
        strike["ArmL"] = beat((-19,1,5),(-8,-9,16),(-12,-4,9))
        strike["ArmR"] = beat((4,-10,-15),(25,8,-3),(12,11,4))
        strike["Spine"] = beat((3,-8,-2),(12,10,2),(8,12,4))
        brace["ElbowL"] = beat((-8,0,0),(-18,1,3),(-7,1,0))
        reset["ArmL"] = beat((-8,-2,4),(-15,0,5),(-6,1,2))
    elif fighter == 23:
        # Eirwen turns the shield aside like a mirror and answers across its rim.
        walk["Spine"] = [(0,-6,1),(1,0,0),(0,6,-1),(1,0,0),(0,-6,1)]
        guard["Head"] = beat((-1,6,-2),(2,9,-3),(2,-3,1))
        guard["ArmL"] = beat((-5,-9,7),(-9,-12,6),(-3,4,0))
        strike["ArmR"] = beat((-25,-8,-23),(16,14,-4),(11,19,6))
        strike["ElbowR"] = beat((-18,3,0),(30,1,4),(-7,5,0))
        strike["Spine"] = beat((-9,-15,-6),(5,14,4),(1,19,3))
        brace["ArmL"] = beat((-14,3,9),(3,-11,6),(-7,0,5))
        reset["Spine"] = beat((1,12,3),(-4,5,-2),(-2,-5,-1))
    elif fighter == 28:
        # Caladren raises the blade in challenge before the descending stroke.
        walk["ArmR"] = [(-3,2,-11),(-14,-4,-7),(-26,-6,-9),(-12,-3,-9),(-3,2,-11)]
        guard["ArmR"] = beat((-6,-3,-4),(-15,2,-7),(-8,5,-3))
        guard["Head"] = beat((-4,-5,2),(-7,-8,3),(-3,3,1))
        strike["ArmR"] = beat((-37,-7,-9),(30,2,4),(20,13,9))
        strike["ElbowR"] = beat((-32,-3,3),(16,0,1),(8,0,0))
        strike["Spine"] = beat((-9,-7,-4),(9,7,5),(10,12,2))
        brace["Spine"] = beat((2,0,0),(-9,-8,1),(-4,1,0))
        reset["ArmR"] = beat((10,7,2),(-8,-1,-5),(-11,-3,-4))
    elif fighter == 51:
        # Aurelion carries the crown level. The shoulders drive the wide sweep.
        walk["Spine"] = [(0,-3,1),(-2,0,0),(0,3,-1),(-2,0,0),(0,-3,1)]
        guard["Spine"] = beat((-2,4,0),(-4,7,1),(-1,5,0))
        guard["ArmL"] = beat((-5,0,6),(-6,-4,9),(-3,1,6))
        strike["Spine"] = beat((-5,-19,-3),(4,16,2),(4,22,2))
        strike["Head"] = beat((4,16,2),(-4,-17,-1),(-3,-19,-1))
        strike["ArmL"] = beat((-13,-3,9),(4,-11,17),(-5,0,11))
        strike["ArmR"] = beat((-12,-21,-28),(33,14,-2),(10,22,9))
        brace["ArmL"] = beat((-9,0,4),(-3,0,7),(-11,-1,2))
        reset["Spine"] = beat((2,13,2),(0,7,0),(-3,-4,0))
    elif fighter == 29:
        # Borin absorbs the first blow on the dent, punching out from his squat.
        walk["Spine"] = [(4,-7,4),(9,0,1),(4,7,-4),(9,0,-1),(4,-7,4)]
        guard["Head"] = beat((1,5,0),(-5,9,3),(-1,-6,0))
        guard["ArmL"] = beat((-9,0,4),(-16,1,7),(-8,0,5))
        brace["Spine"] = beat((6,2,2),(11,6,3),(3,3,1))
        strike["ArmL"] = beat((-16,2,9),(-7,-3,19),(-14,1,7))
        strike["ArmR"] = beat((1,-14,-13),(22,7,-1),(15,12,4))
        strike["Spine"] = beat((4,-9,0),(15,13,3),(8,15,4))
        reset["ElbowL"] = beat((-8,0,0),(-16,0,0),(-9,0,0))
    elif fighter == 35:
        # Magna turns a heavy pelt into the blow and chops over the rim.
        walk["ArmR"] = [(6,0,-5),(-8,0,-3),(-24,0,-5),(-11,0,-5),(6,0,-5)]
        guard["Spine"] = beat((2,-4,-1),(7,-8,-3),(2,3,1))
        guard["ElbowL"] = beat((-5,0,0),(-11,0,0),(-5,0,0))
        brace["ArmL"] = beat((-9,0,3),(-21,-3,8),(-17,0,7))
        strike["ArmR"] = beat((-14,-6,-22),(29,9,2),(10,15,8))
        strike["Spine"] = beat((-7,-14,-5),(12,12,4),(11,16,6))
        strike["ArmL"] = beat((-22,0,7),(4,-5,13),(-4,-2,7))
        reset["Spine"] = beat((5,11,4),(2,2,1),(-3,-8,-3))
    elif fighter == 37:
        # Brynja lifts the garnet toward the line, then cuts across at waist height.
        walk["ArmL"] = [(-13,0,4),(-8,0,6),(-3,0,7),(-9,0,6),(-13,0,4)]
        guard["ArmL"] = beat((-5,2,3),(-13,5,9),(-11,2,4))
        guard["Head"] = beat((-2,6,0),(-4,10,3),(1,-6,-1))
        brace["ElbowL"] = beat((-5,0,0),(-21,2,0),(-11,0,0))
        strike["ArmR"] = beat((7,-17,-24),(36,7,0),(16,19,6))
        strike["ArmL"] = beat((-17,4,8),(-9,-12,16),(-12,-7,11))
        strike["Spine"] = beat((0,-17,-7),(10,9,2),(6,23,4))
        reset["ArmR"] = beat((11,16,3),(-6,4,-5),(-4,-6,-2))
    elif fighter == 52:
        # A vault door. Hold the shield square and stab through a narrow opening.
        walk["Spine"] = [(2,-3,1),(4,0,0),(2,3,-1),(4,0,0),(2,-3,1)]
        guard["Spine"] = beat((2,0,0),(5,2,1),(2,0,0))
        guard["ArmL"] = beat((-11,0,3),(-16,2,5),(-13,1,4))
        brace["ArmL"] = beat((-15,0,5),(-23,1,7),(-18,1,6))
        strike["ArmR"] = beat((5,-3,-5),(21,4,0),(2,2,-2))
        strike["ArmL"] = beat((-17,1,3),(-12,-5,11),(-18,2,5))
        strike["Spine"] = beat((-2,-6,-1),(16,10,0),(5,5,1))
        reset["ArmL"] = beat((-13,-1,2),(-17,0,4),(-6,0,2))
    elif fighter == 42:
        # Korr sets the shield like a ferry ramp. Short returning chop.
        walk["Spine"] = [(7,-7,4),(10,1,1),(6,7,-4),(9,-1,-1),(7,-7,4)]
        guard["ArmL"] = beat((-12,2,4),(-19,3,7),(-8,0,3))
        guard["Head"] = beat((3,8,2),(5,12,4),(-2,-6,-2))
        guard["Spine"] = beat((2,6,2),(6,9,3),(3,2,1))
        strike["ArmL"] = beat((-18,1,4),(-4,-4,14),(-11,1,5))
        strike["ArmR"] = beat((-12,-12,-15),(25,8,-2),(8,15,6))
        strike["Spine"] = beat((-4,-13,-3),(8,9,4),(9,14,6))
        brace["ArmL"] = beat((5,-2,-4),(28,-6,-14),(9,-1,-5))
        brace["ElbowL"] = beat((-8,0,0),(-17,2,0),(-12,0,0))
        reset["ArmR"] = beat((7,13,5),(-8,3,-4),(-5,0,-2))
    elif fighter == 45:
        # Zetha lifts the rim like a canopy before a raking cut.
        walk["ArmL"] = [(-19,1,6),(-12,0,3),(-7,1,4),(-15,0,5),(-19,1,6)]
        guard["ArmL"] = beat((-7,2,3),(-14,4,11),(-11,1,7))
        guard["Head"] = beat((-3,-7,2),(-5,-10,5),(2,6,-1))
        strike["Spine"] = beat((2,-15,-6),(11,12,5),(7,22,6))
        strike["ArmR"] = beat((3,-16,-23),(28,10,-3),(17,19,7))
        strike["ArmL"] = beat((-24,-2,7),(-12,-9,21),(-16,1,8))
        brace["ArmL"] = beat((-11,0,4),(9,6,-10),(-8,0,2))
        reset["Spine"] = beat((6,12,4),(-1,4,1),(-4,-8,-2))
    elif fighter == 59:
        # Mardok draws the blade high. The iron crown stays almost level.
        walk["ArmR"] = [(8,0,-9),(-5,0,-6),(-20,1,-7),(-8,0,-8),(8,0,-9)]
        guard["Spine"] = beat((1,-3,-1),(4,-6,-2),(1,4,1))
        guard["Head"] = beat((-2,5,1),(-6,11,2),(-1,-6,-1))
        strike["ArmR"] = beat((-19,-6,-21),(24,7,0),(12,11,4))
        strike["ArmL"] = beat((-8,0,4),(-1,-7,13),(-9,-5,9))
        strike["Spine"] = beat((-7,-12,-3),(14,22,3),(8,19,4))
        strike["Head"] = beat((6,8,2),(-10,-19,-3),(-5,-13,-3))
        brace["ArmL"] = beat((-8,0,3),(6,3,-6),(-7,0,5))
        reset["Spine"] = beat((5,8,2),(-3,-8,-3),(-2,-4,-1))
    else:
        raise ValueError(f"No shield style for {fighter}")


def axe_style(clips, fighter):
    if fighter in (40, 44, 48):
        walk, guard, cut, reset = (clips["Axe" + key] for key in
                                   ("March", "Guard", "Chop", "Recover"))
        if fighter == 40:
            # Rakka hooks across the outside shoulder, snatching the axe back.
            walk["ArmR"] = [(7,0,-13),(-4,1,-9),(-19,4,-6),(-6,1,-8),(7,0,-13)]
            guard["ArmL"] = beat((-5,-2,6),(-17,-8,14),(-10,1,7))
            guard["Spine"] = beat((3,-8,2),(7,-14,6),(4,-4,2))
            cut["ArmR"] = cast((-17,-4,-10),(-52,-9,-18),(-77,-7,-24),(-65,2,-11),
                               (-34,8,-4),(-21,3,1),(-7,1,-1))
            cut["Spine"] = cast((-6,-13,-5),(-8,-21,-8),(-7,-16,-6),(13,15,4),
                                (15,27,6),(7,14,4),(2,5,1))
            cut["ArmL"] = cast((-19,1,9),(-29,-10,18),(-15,-6,9),(31,8,17),
                               (44,14,26),(21,9,13),(6,3,6))
            reset["ArmR"] = beat((11,5,-4),(-11,-3,-9),(-8,-3,-4))
        elif fighter == 44:
            # Ghor grips the short axe diagonally. Drop the wolf pelt forward
            # over the lead knee, then pull the other elbow against the ribs.
            walk["Spine"] = [(9,-11,5),(12,-1,2),(7,11,-4),(11,2,-2),(9,-11,5)]
            guard["Head"] = beat((5,7,3),(10,9,4),(3,-5,1))
            guard["ArmR"] = beat((-5,-3,-6),(-11,1,-11),(-3,1,-5))
            cut["ArmR"] = cast((-22,-4,-12),(-61,-9,-24),(-81,-6,-27),(-72,0,-13),
                               (-44,4,-6),(-18,1,-3),(-7,0,-2))
            cut["Spine"] = cast((-3,-7,-2),(-9,-16,-4),(-6,-12,-4),(17,12,4),
                                (24,17,7),(14,7,2),(5,3,1))
            cut["ArmL"] = cast((-14,0,6),(-30,-9,10),(-22,-7,8),(23,6,12),
                               (34,10,16),(15,5,8),(4,1,3))
            reset["ElbowL"] = beat((-11,0,0),(-24,4,0),(-15,1,0))
        else:
            # Rhaz lifts a standard with the free hand before the descending cut.
            walk["ArmL"] = [(-21,1,11),(-7,0,8),(14,1,10),(-6,0,9),(-21,1,11)]
            guard["Spine"] = beat((2,6,-2),(5,9,-3),(1,-4,-1))
            guard["ArmL"] = beat((-12,2,10),(-26,5,18),(-14,2,13))
            cut["ArmR"] = cast((-26,-3,-10),(-70,-5,-16),(-86,-4,-18),(-67,1,-12),
                               (-32,5,-9),(-16,3,-4),(-7,0,-2))
            cut["Spine"] = cast((-6,-11,-4),(-11,-14,-5),(-7,-9,-3),(13,12,4),
                                (17,20,6),(8,9,4),(3,2,1))
            cut["ArmL"] = cast((-33,0,12),(-57,-6,21),(-29,-6,11),(20,6,11),
                               (32,9,13),(12,6,7),(3,1,3))
            reset["Spine"] = beat((4,9,2),(-3,-8,-2),(-1,-6,-1))
        return
    if fighter in (31, 33, 55):
        walk, guard, cut, reset = (clips["Axe" + key] for key in
                                   ("March", "Guard", "Chop", "Recover"))
        if fighter == 31:
            # Durgan calls the miners back, then drops a square vertical blow.
            walk["ArmR"] = [(8,0,-9),(-3,0,-7),(-14,1,-9),(-2,0,-7),(8,0,-9)]
            guard["ArmL"] = beat((-5,0,9),(-13,-3,19),(-8,0,10))
            guard["Spine"] = beat((3,-3,-1),(7,-5,-2),(3,2,1))
            cut["ArmR"] = cast((-20,-3,-11),(-65,-6,-18),(-87,-3,-18),(-67,1,-12),
                               (-32,5,-8),(-12,3,-4),(-4,1,-1))
            cut["Spine"] = cast((-4,-8,-2),(-10,-13,-4),(-7,-8,-3),(15,12,4),
                                (19,17,5),(11,6,3),(3,2,1))
            cut["ArmL"] = cast((-11,0,21),(-26,-3,43),(-18,-5,24),(24,7,17),
                               (32,10,19),(10,4,9),(3,0,4))
            reset["Spine"] = beat((6,7,2),(2,-3,-1),(-3,-6,-2))
        elif fighter == 33:
            # Runa cuts diagonally from the outside and catches her weight low.
            walk["ArmL"] = [(-21,0,7),(-6,0,6),(15,0,7),(-3,0,8),(-21,0,7)]
            guard["ArmR"] = beat((-5,2,-3),(-15,3,-8),(-9,0,-3))
            guard["Head"] = beat((3,-7,2),(7,-10,4),(1,4,0))
            cut["ArmR"] = cast((-16,-4,-12),(-53,-8,-20),(-79,-6,-24),(-65,2,-12),
                               (-35,7,-4),(-16,4,1),(-3,1,1))
            cut["Spine"] = cast((-4,-14,-4),(-8,-20,-6),(-6,-15,-4),(16,14,5),
                                (22,25,9),(10,17,6),(3,6,2))
            cut["ArmL"] = cast((-16,1,9),(-26,-9,16),(-13,-6,9),(32,7,17),
                               (43,16,24),(22,9,15),(9,2,5))
            reset["ArmL"] = beat((16,3,13),(-5,0,12),(-9,-1,5))
        else:
            # Durgrim holds the axe aloft at the top. Keep the crown upright.
            walk["Spine"] = [(1,-5,2),(4,0,0),(1,5,-2),(4,0,0),(1,-5,2)]
            guard["Head"] = beat((-3,5,0),(-5,9,1),(-1,-6,0))
            guard["ArmR"] = beat((-10,0,-3),(-17,2,-7),(-12,0,-3))
            cut["ArmR"] = cast((-29,-4,-11),(-82,-3,-18),(-89,-2,-19),(-68,0,-13),
                               (-34,5,-9),(-16,3,-5),(-8,0,-2))
            cut["Spine"] = cast((-8,-10,-2),(-10,-14,-4),(-8,-11,-4),(14,11,3),
                                (16,18,4),(6,10,2),(2,3,1))
            cut["Head"] = cast((6,8,2),(9,11,3),(6,9,3),(-10,-9,-3),
                               (-12,-15,-4),(-5,-7,-2),(-1,-2,0))
            cut["ArmL"] = cast((-13,0,8),(-18,-1,18),(-19,-1,19),(17,3,12),
                               (27,7,18),(13,4,9),(6,1,4))
            reset["ArmR"] = beat((9,4,-3),(-7,1,-8),(-13,-2,-5))
        return
    if fighter in (22, 25):
        walk, guard, cut, reset = (clips["Axe" + key] for key in
                                   ("March", "Guard", "Chop", "Recover"))
        if fighter == 22:
            # Talan draws the crescent in a tight arc and catches it on the lead leg.
            walk["ArmR"] = [(4,0,-8),(-7,0,-6),(-16,2,-7),(-8,0,-6),(4,0,-8)]
            guard["Head"] = beat((3,4,-1),(5,7,-2),(0,-5,1))
            guard["ArmR"] = beat((-5,0,-1),(-12,3,-4),(-4,-2,-2))
            cut["ArmR"] = cast((-17,-2,-8),(-65,-6,-15),(-85,-4,-16),(-65,1,-11),
                               (-33,6,-6),(-13,5,-2),(-5,0,0))
            cut["Spine"] = cast((-5,-6,-1),(-9,-12,-4),(-6,-9,-3),(12,11,3),
                                (14,17,5),(5,7,3),(2,0,1))
            cut["ArmL"] = cast((-11,-2,6),(-27,-3,15),(-20,-2,8),(20,6,9),
                               (24,10,14),(12,6,4),(1,0,0))
            reset["Spine"] = beat((3,7,1),(-1,-5,-3),(-3,-4,0))
        else:
            # Sylra feints high and whips the blade down from outside the shoulder.
            walk["ArmL"] = [(-19,0,8),(-2,0,6),(17,0,8),(1,0,7),(-19,0,8)]
            guard["Spine"] = beat((3,-6,2),(4,-11,4),(-1,-2,1))
            guard["ArmL"] = beat((-7,2,6),(-15,-3,14),(-7,0,7))
            cut["ArmR"] = cast((-18,-2,-7),(-53,-8,-11),(-76,-4,-20),(-67,0,-12),
                               (-37,5,-4),(-19,1,1),(-7,0,0))
            cut["Spine"] = cast((-7,-12,-4),(-9,-18,-5),(-8,-14,-4),(14,12,5),
                                (17,24,7),(8,15,4),(4,5,2))
            cut["ArmL"] = cast((-25,0,9),(-32,-12,19),(-14,-4,12),(30,6,19),
                               (40,14,23),(17,8,13),(4,0,6))
            reset["ArmL"] = beat((14,2,12),(-8,-2,9),(-12,0,3))
        return
    if fighter != 7:
        raise ValueError(f"No axe style for {fighter}")
    # Corvin's straight grip allows a broad outside hook across the target.
    clips["AxeMarch"]["ArmR"] = [(7,0,-7),(-3,0,-6),(-20,0,-5),(-4,0,-6),(7,0,-7)]
    clips["AxeGuard"]["ArmL"] = beat((-7,0,6),(-11,0,10),(-5,0,6))
    clips["AxeGuard"]["Head"] = beat((3,-8,-2),(4,-4,-1),(-2,6,1))
    cut = clips["AxeChop"]
    cut["ArmR"] = cast((-13,-4,-18),(-47,-14,-44),(-68,-5,-38),(-68,0,-10),
                       (-44,8,-7),(-8,4,-12),(-6,0,-3))
    cut["Spine"] = cast((-4,-12,-2),(-10,-23,-5),(-6,-18,-4),(13,13,4),
                        (20,22,6),(9,14,4),(4,5,2))
    cut["ElbowR"] = cast((-12,0,0),(-24,8,7),(-20.4,14.4,13.4),(6,23,20),
                         (16,10,14),(21,5,11),(4,0,0))
    cut["ArmL"] = cast((-18,0,5),(-41,-7,11),(-29,-4,8),(21,6,20),
                       (31,13,22),(19,6,12),(6,0,4))
    clips["AxeRecover"]["ArmL"] = beat((8,2,11),(-9,0,7),(-5,0,2))


def elf_ranger(rig, fighter):
    """Keep the arrow on the shelf while weight and shoulders tell the shot apart.

    The real-time solver takes both hands at full draw. Hold the last two
    draw keys as it takes over, then ease the free wrist out past the ear.
    """
    def stride(a, b, c, d):
        return [a, b, c, d, a]

    def aim(a, b, anchor):
        return [(0,0,0), a, b, anchor, anchor]

    if fighter == 19:
        # Lethiel scouts from a crouch. Drop the leading shoulder, fire
        # along the opening and slip back behind the bow.
        march = {
            "Hips": stride((0,5,-2),(0,1,0),(0,-5,2),(0,-1,0)),
            "Spine": stride((7,-9,3),(10,-1,1),(6,9,-3),(9,2,-1)),
            "Head": stride((-5,7,0),(-7,1,0),(-4,-7,0),(-7,-2,0)),
            "ArmR": stride((16,0,-6),(-6,0,-7),(-32,-2,-3),(-7,0,-4)),
            "ElbowR": stride((-26,0,0),(-18,0,0),(-8,0,0),(-17,0,0)),
            "ArmL": stride((-19,2,8),(-12,0,5),(2,0,4),(-9,0,5)),
        }
        guard = {
            "Spine": beat((3,4,0),(6,6,-2),(3,-1,-1)),
            "Head": beat((-1,-9,-1),(-5,-12,2),(-2,5,0)),
            "ElbowR": beat((-4,1,0),(-10,3,0),(-6,0,0)),
            "ArmL": beat((-4,1,3),(-7,1,6),(-1,0,2)),
        }
        wind = {
            "Hips": aim((0,-5,0),(0,-9,0),(0,-12,0)),
            "ThighL": aim((-4,1,0),(-8,4,1),(-10,5,1)),
            "KneeL": aim((5,0,0),(9,0,0),(10,0,0)),
            "Spine": aim((7,-6,-2),(10,-15,-5),(7,-23,-6)),
            "Head": aim((-5,7,0),(-7,17,3),(-6,25,4)),
            "ArmL": aim((-5,0,6),(-11,0,9),(-18,2,12)),
            "ArmR": aim((-11,0,-4),(-24,1,-8),(-23,1,-13)),
        }
        loose = {
            "Spine": beat((5,-9,-4),(9,-5,-3),(4,5,1)),
            "Head": beat((-4,9,3),(-5,5,1),(-2,-4,-1)),
            "ArmR": beat((4,-9,-19),(17,-8,-14),(9,-4,-6)),
            "ElbowR": beat((-12,-9,0),(-25,-4,0),(-11,0,0)),
            "ArmL": beat((4,1,4),(17,4,9),(7,0,4)),
        }
    elif fighter == 24:
        # Faelar strides under the bow, opens the ribs and pulls the elbow
        # out in a broad arc. The bow arm drops late.
        march = {
            "Hips": stride((0,6,-1),(0,0,0),(0,-6,1),(0,0,0)),
            "Spine": stride((1,-9,3),(4,0,2),(1,9,-3),(4,0,-2)),
            "ArmR": stride((24,3,-6),(0,0,-5),(-28,-4,-1),(-3,1,-4)),
            "ElbowR": stride((-18,0,0),(-10,0,0),(-6,0,0),(-12,0,0)),
            "ArmL": stride((-9,0,4),(-3,1,3),(5,1,2),(-2,0,3)),
        }
        guard = {
            "Spine": beat((-2,4,1),(-3,5,2),(1,-3,1)),
            "Head": beat((2,-5,-1),(4,-8,-2),(0,6,0)),
            "ArmR": beat((-4,1,-3),(-6,0,-5),(1,0,-2)),
            "ArmL": beat((-3,-2,2),(-11,-1,4),(-4,2,2)),
        }
        wind = {
            "Hips": aim((0,-4,0),(0,-11,0),(0,-16,0)),
            "ThighR": aim((-4,0,0),(-7,-4,0),(-6,-6,0)),
            "KneeR": aim((6,0,0),(11,0,0),(9,0,0)),
            "Spine": aim((2,-9,4),(-3,-18,5),(-6,-26,3)),
            "Head": aim((-2,10,-3),(2,18,-3),(4,31,-2)),
            "ArmL": aim((-9,1,11),(-17,0,15),(-25,0,11)),
            "ArmR": aim((-9,-3,-9),(-14,0,-18),(-23,0,-26)),
        }
        loose = {
            "Spine": beat((-3,-6,3),(-5,-11,6),(-2,-5,3)),
            "Head": beat((2,6,-2),(4,10,-4),(2,4,-2)),
            "ArmR": beat((1,-13,-30),(12,-19,-37),(6,-8,-15)),
            "ElbowR": beat((-8,-14,0),(-16,-11,0),(-6,-3,0)),
            "ArmL": beat((-5,0,2),(5,4,4),(9,2,4)),
        }
    elif fighter == 27:
        # Vaelis holds the high line after release and watches the flight.
        march = {
            "Hips": stride((0,2,0),(0,0,0),(0,-2,0),(0,0,0)),
            "Spine": stride((-3,-4,1),(-1,0,0),(-3,4,-1),(-1,0,0)),
            "Head": stride((1,2,0),(0,0,0),(1,-2,0),(0,0,0)),
            "ArmR": stride((9,0,-4),(-4,0,-3),(-18,1,-2),(-4,0,-3)),
            "ElbowR": stride((-12,0,0),(-9,0,0),(-4,0,0),(-7,0,0)),
            "ArmL": stride((-13,0,6),(-9,0,5),(-6,0,4),(-8,0,5)),
        }
        guard = {
            "Spine": beat((-1,-2,-1),(-3,-2,-1),(-2,1,0)),
            "Head": beat((-4,6,1),(-6,3,1),(-2,-4,0)),
            "ArmL": beat((-6,0,3),(-9,1,4),(-5,0,2)),
            "ElbowR": beat((-2,1,0),(4,-3,0),(2,-2,0)),
        }
        wind = {
            "Hips": aim((0,-2,0),(0,-6,0),(0,-9,0)),
            "ThighL": aim((-2,2,0),(-3,3,0),(-4,6,0)),
            "KneeL": aim((3,0,0),(4,0,0),(6,0,0)),
            "Spine": aim((-6,-6,-1),(-10,-16,-2),(-8,-27,-2)),
            "Head": aim((1,6,1),(2,19,1),(5,29,2)),
            "ArmL": aim((-20,0,7),(-31,0,9),(-32,0,8)),
            "ArmR": aim((-17,2,-8),(-24,2,-14),(-25,0,-20)),
        }
        loose = {
            "Spine": beat((-6,-5,-2),(-8,-6,-3),(-5,-4,-1)),
            "Head": beat((-2,3,2),(-4,3,1),(-2,1,0)),
            "ArmR": beat((-6,-7,-24),(-8,-9,-29),(-5,-4,-16)),
            "ElbowR": beat((-5,-13,0),(-11,-11,0),(-7,-3,0)),
            "ArmL": beat((-9,0,3),(-18,0,6),(-10,0,3)),
        }
    elif fighter == 50:
        # Aelthorn leans into the draw. Pull the upper limb across the
        # body after firing, then return to a narrow watch.
        march = {
            "Hips": stride((0,4,-2),(0,0,0),(0,-4,2),(0,0,0)),
            "Spine": stride((4,-7,2),(7,0,1),(4,7,-2),(6,0,-1)),
            "ArmR": stride((13,1,-7),(-9,0,-4),(-26,0,-8),(-8,1,-4)),
            "ElbowR": stride((-23,0,0),(-14,0,0),(-7,0,0),(-12,0,0)),
            "ArmL": stride((-16,3,10),(-13,2,7),(-1,0,4),(-9,1,8)),
        }
        guard = {
            "Spine": beat((2,-4,-1),(5,-7,-2),(2,2,0)),
            "Head": beat((1,7,1),(-2,11,2),(0,-5,0)),
            "ArmR": beat((-3,2,-2),(-6,3,-6),(-2,0,-1)),
            "ArmL": beat((-8,0,6),(-12,0,9),(-3,1,4)),
        }
        wind = {
            "Hips": aim((0,-6,0),(0,-13,0),(0,-18,0)),
            "ThighR": aim((-6,-2,0),(-9,-4,0),(-10,-5,0)),
            "KneeR": aim((9,0,0),(14,0,0),(17,0,0)),
            "Spine": aim((8,-12,4),(6,-21,6),(4,-25,6)),
            "Head": aim((-6,13,-3),(-4,23,-4),(-3,29,-5)),
            "ArmL": aim((-12,1,8),(-20,1,13),(-24,0,15)),
            "ArmR": aim((-8,-1,-11),(-18,-1,-21),(-26,0,-25)),
        }
        loose = {
            "Spine": beat((4,-8,3),(7,-14,6),(4,-5,3)),
            "Head": beat((-3,7,-2),(-5,11,-4),(-2,4,-2)),
            "ArmR": beat((8,-12,-29),(20,-8,-21),(11,-2,-7)),
            "ElbowR": beat((-4,-9,0),(-13,-6,0),(-4,-3,0)),
            "ArmL": beat((6,-4,2),(15,-12,1),(11,-6,1)),
        }
    else:
        raise ValueError(f"No elven bow style for {fighter}")

    actions(rig, {
        "RangerMarch": march, "RangerGuard": guard,
        "RangerDraw": wind, "RangerRelease": loose,
    })


def karth_ranger(rig, fighter):
    """Short steps and a wide draw. The string takes over at the two held keys."""
    def stride(a, b, c, d):
        return [a, b, c, d, a]

    def aim(a, b, c):
        return [(0,0,0), a, b, c, c]

    if fighter == 30:
        # Svala ducks her leading shoulder, listens and shoots into the shaft.
        march = {
            "Hips": stride((0,5,-2),(0,1,0),(0,-5,2),(0,-1,0)),
            "Spine": stride((9,-8,3),(12,-1,1),(8,8,-3),(10,2,-1)),
            "Head": stride((-7,5,-1),(-9,0,0),(-6,-5,1),(-8,0,0)),
            "ArmR": stride((14,1,-7),(-4,0,-6),(-25,-2,-5),(-8,0,-5)),
            "ElbowR": stride((-20,0,0),(-17,0,0),(-10,0,0),(-18,0,0)),
            "ArmL": stride((-23,2,9),(-14,0,8),(-5,0,6),(-11,1,7)),
        }
        guard = {
            "Spine": beat((4,2,1),(7,4,0),(4,-3,-1)),
            "Head": beat((-3,-7,4),(-4,-10,8),(-2,5,-2)),
            "ArmL": beat((-5,0,3),(-9,3,7),(-4,1,4)),
            "ElbowR": beat((-3,0,0),(-12,2,0),(-6,0,0)),
        }
        draw = {
            "Hips": aim((0,-4,0),(0,-8,0),(0,-11,0)),
            "ThighL": aim((-3,1,0),(-7,3,1),(-9,4,1)),
            "KneeL": aim((4,0,0),(7,0,0),(9,0,0)),
            "Spine": aim((7,-9,-3),(10,-17,-5),(8,-24,-6)),
            "Head": aim((-5,8,2),(-7,16,4),(-6,22,6)),
            "ArmR": aim((-9,1,-6),(-23,1,-10),(-27,1,-16)),
            "ArmL": aim((-7,0,4),(-13,0,7),(-18,3,11)),
        }
        loose = {
            "Spine": beat((7,-12,-4),(11,-6,-2),(6,3,2)),
            "Head": beat((-5,9,3),(-8,5,1),(-4,-2,0)),
            "ArmR": beat((3,-8,-21),(16,-6,-16),(8,-2,-7)),
            "ElbowR": beat((-14,-7,0),(-22,-6,0),(-8,0,0)),
            "ArmL": beat((4,0,5),(12,4,8),(5,0,4)),
        }
    elif fighter == 34:
        # Keld sights over the brass bracer and opens his elbow past the braid.
        march = {
            "Hips": stride((0,3,-1),(0,0,0),(0,-3,1),(0,0,0)),
            "Spine": stride((2,-6,2),(5,0,1),(2,6,-2),(5,0,-1)),
            "Head": stride((-2,4,0),(-3,0,0),(-2,-4,0),(-3,0,0)),
            "ArmR": stride((17,2,-8),(-3,0,-7),(-20,-2,-10),(-4,0,-7)),
            "ElbowR": stride((-22,0,0),(-13,0,0),(-7,0,0),(-12,0,0)),
            "ArmL": stride((-17,2,10),(-8,1,8),(1,0,6),(-7,0,8)),
        }
        guard = {
            "Spine": beat((1,-3,1),(3,-5,3),(1,2,0)),
            "Head": beat((2,6,-1),(3,11,-4),(-1,-4,1)),
            "ArmL": beat((-8,1,4),(-13,2,8),(-4,2,5)),
            "ArmR": beat((-4,-1,-5),(-8,-2,-9),(-4,0,-3)),
        }
        draw = {
            "Hips": aim((0,-2,0),(0,-6,0),(0,-9,0)),
            "ThighL": aim((-2,0,0),(-4,2,1),(-6,4,1)),
            "KneeL": aim((2,0,0),(4,0,0),(6,0,0)),
            "Spine": aim((1,-7,2),(-1,-14,4),(-2,-21,5)),
            "Head": aim((1,6,-1),(3,12,-2),(4,20,-4)),
            "ArmR": aim((-8,-2,-9),(-19,-3,-15),(-24,0,-21)),
            "ArmL": aim((-6,1,6),(-12,1,10),(-17,1,14)),
        }
        loose = {
            "Spine": beat((1,-16,5),(5,-9,3),(2,3,-1)),
            "Head": beat((-2,14,-4),(-3,7,-2),(-2,-3,0)),
            "ArmR": beat((5,-12,-30),(21,-9,-24),(13,-5,-9)),
            "ElbowR": beat((-7,-7,0),(-16,-4,0),(-8,-2,0)),
            "ArmL": beat((3,1,7),(14,-8,12),(9,-5,5)),
        }
    else:
        raise ValueError(f"No Karth bow style for {fighter}")
    actions(rig, {
        "RangerMarch": march, "RangerGuard": guard,
        "RangerDraw": draw, "RangerRelease": loose,
    })


def cinder_ranger(rig, fighter):
    """Hold the last two draw keys for hand IK. The flight arc starts after recoil."""
    def stride(a, b, c, d):
        return [a, b, c, d, a]

    def aim(a, b, c):
        return [(0,0,0), a, b, c, c]

    if fighter == 39:
        # Pik winds up low, then lets the recoil carry him into a hop.
        march = {
            "Hips": stride((0,8,-3),(0,0,0),(0,-8,3),(0,0,0)),
            "Spine": stride((11,-14,4),(16,-3,2),(9,14,-4),(14,3,-2)),
            "Head": stride((-7,8,-2),(-12,2,-1),(-6,-9,2),(-10,1,1)),
            "ArmR": stride((24,0,-13),(1,0,-8),(-34,4,-11),(1,0,-7)),
            "ElbowR": stride((-19,0,-4),(-26,0,-3),(-32,0,-2),(-22,0,-2)),
            "ArmL": stride((-21,1,14),(-12,1,10),(4,1,8),(-8,1,11)),
        }
        guard = {
            "Spine": beat((3,7,3),(8,-8,-2),(5,-4,1)),
            "Head": beat((-4,-13,-2),(-5,17,3),(-2,6,2)),
            "ThighL": beat((-5,0,0),(-8,0,0),(-4,0,0)),
            "KneeL": beat((9,0,0),(15,0,0),(7,0,0)),
            "ArmR": beat((-6,3,-10),(-13,-3,-16),(-7,1,-7)),
        }
        draw = {
            "Hips": aim((0,-6,0),(0,-13,0),(0,-17,0)),
            "ThighL": aim((-6,2,0),(-11,6,1),(-13,9,1)),
            "KneeL": aim((7,0,0),(12,0,0),(13,0,0)),
            "Spine": aim((11,-12,-4),(15,-20,-6),(10,-24,-5)),
            "Head": aim((-9,10,3),(-13,18,3),(-8,22,4)),
            "ArmR": aim((-17,0,-11),(-31,0,-18),(-38,1,-22)),
            "ArmL": aim((-9,2,8),(-18,1,12),(-24,1,14)),
        }
        loose = {
            "Spine": beat((-6,-12,-3),(4,-3,2),(11,6,4)),
            "Head": beat((3,9,2),(-2,2,-1),(-8,-4,-3)),
            "ArmR": beat((7,-12,-39),(22,-6,-27),(13,2,-12)),
            "ElbowR": beat((-22,-11,0),(-19,-5,0),(-10,1,0)),
            "ArmL": beat((-8,2,14),(6,3,17),(14,2,8)),
        }
    elif fighter == 43:
        # Nix slips to the side and folds the drawing hand under her ear.
        march = {
            "Hips": stride((0,6,-3),(0,1,-1),(0,-6,3),(0,-1,1)),
            "Spine": stride((7,-10,5),(12,-4,2),(9,9,-4),(12,4,-2)),
            "Head": stride((-5,6,-4),(-9,2,-1),(-6,-5,2),(-8,-2,1)),
            "ArmR": stride((13,-2,-9),(-7,1,-11),(-26,2,-7),(-8,0,-10)),
            "ElbowR": stride((-24,0,-2),(-16,0,0),(-8,0,0),(-14,0,-2)),
            "ArmL": stride((-24,1,9),(-14,0,7),(-3,1,8),(-16,0,8)),
        }
        guard = {
            "Spine": beat((4,-6,4),(8,-13,6),(4,3,2)),
            "Head": beat((-3,10,-4),(-5,18,-6),(-2,-6,-1)),
            "ArmR": beat((-8,2,-8),(-17,5,-12),(-7,2,-4)),
            "ElbowR": beat((-12,2,-3),(-24,5,-4),(-8,1,-2)),
            "ArmL": beat((-8,2,4),(-17,4,9),(-9,0,4)),
        }
        draw = {
            "Hips": aim((0,-4,0),(0,-10,0),(0,-14,0)),
            "ThighL": aim((-3,1,0),(-6,4,1),(-9,6,1)),
            "KneeL": aim((4,0,0),(7,0,0),(9,0,0)),
            "Spine": aim((6,-14,4),(8,-19,8),(5,-28,9)),
            "Head": aim((-4,11,-3),(-6,17,-6),(-4,24,-7)),
            "ArmR": aim((-11,-2,-8),(-23,-5,-14),(-31,-7,-18)),
            "ArmL": aim((-8,2,5),(-15,3,11),(-21,2,14)),
        }
        loose = {
            "Spine": beat((6,-16,9),(12,-7,7),(7,5,3)),
            "Head": beat((-5,13,-7),(-9,7,-4),(-4,-3,-1)),
            "ArmR": beat((2,-9,-18),(13,-7,-12),(6,-3,-7)),
            "ElbowR": beat((-22,-8,-4),(-33,-6,-5),(-14,0,-2)),
            "ArmL": beat((4,2,8),(18,6,11),(9,2,6)),
        }
    elif fighter == 47:
        # Veska keeps her golden crest high and holds the bow up after release.
        march = {
            "Hips": stride((0,4,-2),(0,0,0),(0,-4,2),(0,0,0)),
            "Spine": stride((2,-8,1),(4,-1,0),(3,7,-2),(6,1,-1)),
            "Head": stride((-1,6,0),(-3,1,0),(-2,-5,1),(-4,0,1)),
            "ArmR": stride((12,0,-10),(-4,0,-7),(-21,1,-6),(-4,0,-7)),
            "ElbowR": stride((-19,0,0),(-11,0,0),(-4,0,0),(-10,0,0)),
            "ArmL": stride((-19,2,11),(-9,1,9),(-3,0,7),(-10,1,8)),
        }
        guard = {
            "Spine": beat((1,4,1),(3,9,2),(2,-3,-1)),
            "Head": beat((-2,-7,1),(-4,-13,-2),(1,6,0)),
            "ArmL": beat((-9,0,6),(-16,2,12),(-12,0,8)),
            "ElbowR": beat((-6,2,-2),(-14,4,-3),(-9,1,-2)),
        }
        draw = {
            "Hips": aim((0,-3,0),(0,-8,0),(0,-11,0)),
            "ThighL": aim((-2,2,0),(-5,3,1),(-7,4,1)),
            "KneeL": aim((3,0,0),(6,0,0),(7,0,0)),
            "Spine": aim((1,-9,-2),(-2,-17,-3),(-4,-23,-4)),
            "Head": aim((-1,7,1),(2,15,2),(4,21,3)),
            "ArmR": aim((-9,-3,-8),(-21,-4,-15),(-27,-5,-23)),
            "ArmL": aim((-8,1,7),(-17,0,12),(-23,2,16)),
        }
        loose = {
            "Spine": beat((-3,-18,-4),(1,-12,-2),(4,-2,1)),
            "Head": beat((3,14,2),(1,9,2),(-2,1,0)),
            "ArmR": beat((4,-13,-27),(21,-9,-22),(14,-3,-11)),
            "ElbowR": beat((-10,-7,-2),(-16,-4,0),(-7,-1,0)),
            "ArmL": beat((-10,1,8),(-6,2,6),(7,2,5)),
        }
    else:
        raise ValueError(f"No Cinderclan bow style for {fighter}")
    actions(rig, {
        "RangerMarch": march, "RangerGuard": guard,
        "RangerDraw": draw, "RangerRelease": loose,
    })


def mage_actions(rig, fighter):
    """The first two keys gather power. Keys 2 and 4 release and land it.
    The staff and cupped hand are levelled after the stance and guard in game.
    """
    # Body pitch, twist, bank, then upper arm, elbow and spread for
    # the staff and the palm. Separate poses at launch and at contact.
    if fighter == 60:
        # Veyr lifts both hands from the furnace, then throws the coals down.
        nod, scan, lift, sway = 4, 8, 12, 4
        gather = (9,12,3, -6,-8,4, 11,6,-3)
        bolt = ((-4,17,5, -12,4,5, -52,7,-9), (9,20,1, -8,6,6, -36,26,-6))
        pierce = ((4,-15,-3, -59,42,9, 3,-8,-21), (11,-19,-6, -47,43,9, 10,4,-17))
        wave = ((-10,-9,4, -54,11,24, -45,-9,-28), (10,-15,-6, -32,26,13, -29,17,-20))
        seal = ((-14,4,1, -71,3,22, -68,2,-26), (-8,-8,-4, -59,7,33, -55,6,-39))
    elif fighter == 61:
        # Nivara draws a crescent with her palm. Still tide freezes in place.
        nod, scan, lift, sway = -3, -12, 7, -3
        gather = (-5,-9,-2, -16,5,12, -9,-14,-16)
        bolt = ((1,9,2, -18,2,4, -33,1,-17), (4,16,5, -9,1,6, -40,17,-5))
        pierce = ((-4,-23,-7, -58,29,15, -11,10,-16), (4,-25,-4, -46,29,9, -17,19,-29))
        wave = ((-5,13,6, -24,-9,21, -28,-12,-29), (-3,-23,-6, -43,12,34, -22,8,-17))
        seal = ((-2,14,2, -45,-4,14, -53,13,-4), (0,15,2, -44,-2,14, -52,16,-4))
    elif fighter == 62:
        # Orren plants the ferrule and pulls the root wall up with his free hand.
        nod, scan, lift, sway = 7, -6, 4, 2
        gather = (8,-8,-4, -18,6,5, -3,16,-8)
        bolt = ((5,10,6, -7,7,6, -32,18,-6), (12,15,4, -6,5,7, -24,23,-12))
        pierce = ((-6,-10,2, -49,12,5, -6,4,-21), (14,-13,-5, -29,28,8, -14,23,-11))
        wave = ((-4,7,6, -18,7,7, -44,14,-20), (7,-8,-5, -25,20,21, -12,16,-31))
        seal = ((12,3,0, -13,14,8, -12,13,-7), (-8,7,1, -12,7,9, -66,5,-11))
    elif fighter == 65:
        # The Queen holds a high sceptre and cuts down with the ice lance.
        # Winter edict brings an open hand to shoulder height in judgement.
        nod, scan, lift, sway = -5, 6, 9, -2
        gather = (-4,7,3, -23,3,9, -11,-7,-9)
        bolt = ((-3,6,2, -24,-4,12, -43,7,-9), (3,15,2, -19,0,8, -31,23,-7))
        pierce = ((-7,-11,-4, -68,16,15, -13,5,-11), (8,-14,-2, -42,35,13, -5,9,-14))
        wave = ((-9,-6,-2, -48,7,18, -33,1,-17), (2,7,1, -22,14,32, -25,8,-40))
        seal = ((-8,-2,3, -59,-2,7, -9,-11,-12), (-3,5,2, -56,3,12, -42,8,-10))
    elif fighter == 66:
        # The Emperor gathers close, then opens both arms over the crypt.
        # On Pale harvest he hooks the palm back toward his breastplate.
        nod, scan, lift, sway = 9, 14, 8, 3
        gather = (13,5,4, -9,9,5, -12,6,-5)
        bolt = ((6,19,3, -11,9,6, -37,12,-8), (9,12,-2, -13,6,6, -21,8,-18))
        pierce = ((6,-14,-7, -41,26,17, -17,11,-18), (14,-16,-4, -36,36,13, -11,2,-20))
        wave = ((5,-1,2, -29,12,14, -25,8,-6), (-9,6,0, -43,-2,30, -40,9,-39))
        seal = ((6,12,5, -18,13,13, -37,18,-22), (-8,-8,-5, -38,4,8, -8,-23,-5))
    else:
        # Zephyra banks into the arc, spreading her arms with the wing crests.
        nod, scan, lift, sway = -6, 16, 15, -6
        gather = (5,16,8, -15,6,6, -22,3,-4)
        bolt = ((-6,21,9, -15,4,15, -42,10,-13), (3,12,4, -18,5,22, -27,13,-22))
        pierce = ((-6,-20,-8, -63,31,16, -24,5,-26), (3,-26,-9, -51,34,10, -14,8,-34))
        wave = ((-7,-14,-11, -38,4,31, -23,10,-45), (-5,22,10, -21,8,38, -40,12,-42))
        seal = ((-11,-9,-6, -70,3,19, -18,5,-28), (5,16,8, -29,19,36, -56,10,-29))

    clips = {
        "MageMarch": {
            "Hips": [(0,sway,0),(0,0,0),(0,-sway,0),(0,0,0),(0,sway,0)],
            "Spine": [(1,-scan,2),(0,0,0),(1,scan,-2),(0,0,0),(1,-scan,2)],
            "ArmR": [(lift,0,-6),(-1,0,-4),(-lift,0,-5),(-1,0,-6),(lift,0,-6)],
            "ArmL": [(-17,0,7),(-12,0,5),(-8,0,4),(-13,0,6),(-17,0,7)],
        },
        "MageGuard": {
            "Spine": beat((1,2,sway/3),(-2,scan/2,-sway/2),(-1,-3,0)),
            "Head": beat((nod/2,-scan/2,1),(nod,-scan,0),(0,scan/2,-2)),
            "ArmR": beat((-3,0,-4),(-lift,0,-lift/2),(-4,0,-2)),
            "ElbowR": beat((-3,0,0),(-lift/2,0,0),(1,0,0)),
            "ArmL": beat((-3,0,1),(-lift/2,0,3),(-2,0,1)),
        },
    }

    def mix(a, b, t):
        return tuple(x + (y - x) * t for x, y in zip(a, b))

    zero = (0,) * 9
    for name, (launch, impact) in (("Bolt", bolt), ("Pierce", pierce),
                                   ("Wave", wave), ("Seal", seal)):
        hold = name == "Seal" and fighter == 61
        keys = cast(gather, launch, mix(launch,impact,.52), impact,
                    mix(impact,zero,.04 if hold else .22), mix(impact,zero,.6),
                    mix(zero,gather,.18))
        tracks = {key: [] for key in ("Hips","Spine","Head","ArmL","ElbowL",
                                      "ArmR","ElbowR","ThighR","KneeR")}
        for key in keys:
            pitch, turn, bank, staff, bend, spread, palm, curl, open_hand = key if len(key) == 9 else zero
            flex = max(0, pitch) * (.82 if fighter == 62 else .46)
            tracks["Hips"].append((0,turn*.23,0))
            tracks["Spine"].append((pitch,turn*.77,bank))
            tracks["Head"].append((-pitch*.78,-turn*.77,-bank*.65))
            tracks["ArmL"].append((staff,0,spread))
            tracks["ElbowL"].append((bend,0,0))
            tracks["ArmR"].append((palm,0,open_hand))
            tracks["ElbowR"].append((curl,0,0))
            tracks["ThighR"].append((-flex,0,0))
            tracks["KneeR"].append((2*flex,0,0))
        clips["Mage" + name] = tracks
    actions(rig, clips)


def titan_actions(rig):
    """The maul hangs above the left fist. GripL keys specify the world-facing
    haft pitch and bank. In battle the wrist removes the shoulder turn once
    the ready pose has been applied. The fourth beat is always contact.
    """
    clips = {
        "MaulMarch": {
            "Hips": [(0,6,-3),(0,0,0),(0,-6,3),(0,0,0),(0,6,-3)],
            "Spine": [(1,-8,3),(4,1,-1),(0,9,-3),(6,-1,1),(1,-8,3)],
            "ArmL": [(-17,0,5),(-13,0,4),(-4,0,7),(-8,0,6),(-17,0,5)],
            "ArmR": [(18,1,-6),(-7,0,-8),(-34,4,-5),(-8,0,-7),(18,1,-6)],
            "ElbowR": [(-3,0,0),(-12,0,0),(-19,0,0),(-9,0,0),(-3,0,0)],
        },
        "MaulGuard": {
            "Head": beat((3,-6,1),(7,-11,2),(-2,3,-2)),
            "Spine": beat((3,4,0),(-3,9,-2),(0,-4,1)),
            "ArmR": beat((-8,0,-3),(-17,0,-6),(-2,0,0)),
            "ElbowL": beat((-6,0,0),(-11,0,0),(-2,0,0)),
            "GripL": beat((-4,0,-3),(-9,0,-4),(2,0,2)),
        },
    }
    # Torso pitch, turn, bank, leading shoulder and elbow, arm spread,
    # shaft pitch, shaft bank, balancing fist and back knee.
    for name, lift, mid, hit, follow in (
        ("Sledge", (-6,12,2,-44,-6,13,-21,-8,-24,5),
         (1,-5,0,-59,6,9,20,-7,-13,6),
         (13,-20,-6,-44,27,6,90,3,7,10),
         (14,-22,-7,-32,23,7,102,5,11,12)),
        ("Anvil", (-5,24,7,-31,5,37,8,-13,-43,10),
         (1,11,4,-52,17,32,55,-14,-23,10),
         (8,-21,-6,-51,32,7,90,7,18,8),
         (9,-32,-9,-39,23,5,94,17,23,11)),
        ("Suns", (-14,9,4,-78,-8,18,-41,-3,-46,3),
         (-6,3,5,-86,4,13,8,-3,-29,4),
         (18,-14,-4,-42,25,11,90,1,16,15),
         (21,-17,-6,-33,24,10,109,4,18,16)),
        ("Shatter", (-8,17,3,-65,-4,26,-32,-16,-32,6),
         (0,7,0,-70,8,22,32,-10,-14,8),
         (15,-24,-9,-49,36,9,90,5,10,13),
         (16,-28,-10,-34,29,8,101,12,17,14)),
    ):
        keys = [(0,)*10, (4,8,-2,-18,-8,8,-7,0,-20,8), lift, mid, hit, follow,
                (8,-11,-4,-21,14,9,59,3,0,7), (0,3,1,-11,1,5,8,1,-9,2), (0,)*10]
        tracks = {key: [] for key in ("Hips","Spine","Head","ArmL","ElbowL",
                                      "GripL","ArmR","ElbowR","ThighR","KneeR")}
        for lean, turn, bank, arm, elbow, spread, pitch, roll, fist, knee in keys:
            tracks["Hips"].append((0,turn*.28,0))
            tracks["Spine"].append((lean,turn*.72,bank))
            tracks["Head"].append((-lean*.67,-turn*.82,-bank*.68))
            tracks["ArmL"].append((arm,0,spread))
            tracks["ElbowL"].append((elbow,0,0))
            tracks["GripL"].append((pitch,0,roll))
            tracks["ArmR"].append((fist,0,-spread*.76))
            tracks["ElbowR"].append((-abs(fist)*.34,0,0))
            tracks["ThighR"].append((-knee,0,0))
            tracks["KneeR"].append((knee*2,0,0))
        clips["Maul"+name] = tracks
    actions(rig, clips)
