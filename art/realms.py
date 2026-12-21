"""Blender workshop for Lethwyn, Karth Deep and the Cinderclan.
Run in background with -- followed by a list of IDs to preview a subset.
"""

import json, sys
from pathlib import Path
from math import sin, cos, pi, tau, exp, sqrt
from random import Random
from collections import defaultdict
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import knights as k
import karth
import lethwyn
import surfaces
from human_head import Shape, head_grid, eye_grid
from armour import rgb

# Horizontal spans in a 240px (320px for the kings) portrait study.
# Armor swatches below are relative to a single 160 x 320 painted panel.
# Horizontal offsets account for the original off-centre stances.
CROP = {
    19: (79, 86, 138),
    20: (78, 83, 133),
    21: (80, 82, 135),
    22: (82, 84, 135),
    23: (80, 78, 129),
    24: (80, 83, 129),
    25: (83, 81, 120),
    26: (80, 80, 135),
    27: (76, 89, 135),
    28: (79, 83, 127),
    29: (82, 87, 137),
    30: (80, 99, 145),
    31: (82, 91, 142),
    32: (83, 98, 141),
    33: (82, 93, 139),
    34: (78, 92, 140),
    35: (80, 91, 136),
    36: (82, 91, 142),
    37: (83, 88, 133),
    38: (80, 93, 145),
    39: (77, 130, 161),
    40: (74, 79, 119),
    41: (75, 116, 151),
    42: (80, 77, 121),
    43: (74, 109, 145),
    44: (76, 76, 121),
    45: (80, 83, 130),
    46: (77, 124, 159),
    47: (75, 101, 135),
    48: (77, 72, 115),
    49: (83, 85, 130),
    50: (80, 81, 128),
    51: (75, 85, 127),
    52: (83, 89, 133),
    53: (81, 87, 136),
    54: (80, 92, 132),
    55: (80, 104, 144),
    56: (78, 93, 130),
    57: (82, 119, 154),
    58: (81, 79, 122),
    59: (85, 82, 130),
}
# Centers and half-extents of the painted shields.
SHIELDS = {
    20: (124, 133, 23, 48),
    23: (124, 128, 19, 44),
    28: (123, 145, 22, 47),
    29: (128, 155, 25, 48),
    35: (128, 157, 24, 49),
    37: (124, 142, 24, 53),
    42: (122, 138, 25, 44),
    45: (120, 143, 23, 51),
    51: (122, 153, 23, 49),
    52: (131, 132, 22, 49),
    58: (127, 147, 21, 50),
    59: (124, 152, 25, 48),
}

# Compatible rest poses from the original rigid armor workshop.
POSES = {"Guardian": 8, "Ranger": 1, "Reaver": 7, "Cleric": 6}
TWO_HANDED = {38, 54}
BEARDS = {46, 57}
KING = {51, 55, 59}
GEMS = {
    **lethwyn.STONES,
    26: "2ef4a0",
    32: "43bcff",
    36: "ff4512",
    38: "2472a6",
    41: "91ef49",
    46: "ffae22",
    53: "cd6afb",
    57: "adff26",
}


def solid(key, color, metal=0, glow=0):
    m = k.materials[k.SKIN].copy()
    m.name = key
    b = m.node_tree.nodes["Principled BSDF"]
    tone = tuple(surfaces.pigment(color) ** 2.2) + (1,)
    b.inputs["Base Color"].default_value = tone
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = 0.36 if metal else 0.72
    if glow:
        b.inputs["Emission Color"].default_value = tone
        b.inputs["Emission Strength"].default_value = glow
    k.materials[m.name] = m
    return m.name


class Fitting:
    casting_hand = None
    leaf_mantle = lethwyn.mantle
    leaf_shield = lethwyn.shield

    def __init__(self, unit):
        self.__dict__.update(unit)
        self.rng = Random(586 + self.id)
        self.dwarf = self.race == "Dwarf"
        if self.id in karth.BEARDS:
            self.hair = karth.BEARDS[self.id][0]
        self.small = self.race == "Goblin"
        self.hob = self.race == "Hobgoblin"
        self.elf = self.race == "Elf"
        self.leaf_collar = self.elf and self.id not in (21, 22, 23, 26)
        if self.elf:
            self.hair = lethwyn.HAIR[self.id][0]
            self.leaf_alloy = solid(
                "Laurel" + self.name,
                {
                    19: "566633",
                    20: "475939",
                    24: "935829",
                    25: "532337",
                    28: "427249",
                    49: "184141",
                    51: "976632",
                }.get(self.id, self.metal),
                0.63,
            )
        self.female = unit.get("stance") == "seraph"
        self.pose = (
            10
            if self.id in TWO_HANDED
            else (
                2
                if self.id == 44
                else 4 if self.id in (39, 56, 30, 43) else POSES[self.role]
            )
        )
        self.cx, self.breast, self.belt = CROP[self.id]
        page, col = self.full
        self.sheet = f"realms/company-{page}.webp"
        self.cols = 2 if page == 9 else 3 if page == 10 else 4
        self.u = lambda x: 1774 * (col + x / 160) / self.cols
        self.v = lambda y: 887 * y / 320
        self.w = lambda x: 1774 * x / (160 * self.cols)
        if self.id in SHIELDS:
            x, y, w, h = SHIELDS[self.id]
            self.shield = (self.u(x), self.v(y), self.w(w), self.v(h))
        self.jewel = solid(
            "Crystal" + self.name,
            GEMS.get(self.id, ("0db58b" if self.elf else "bd2833")),
            0.23,
            1.8 if self.role == "Cleric" else 0.09,
        )
        self.trim = (
            "Iron"
            if self.id in (21, 22, 23, 27, 32, 35, 38, 42, 45, 52, 56)
            else "Gold" if self.rank >= 2 else "Brass"
        )

    def plate(self, base):
        sheet = k.reference_sheet(self.sheet)
        h, w = sheet.shape[:2]
        t, x = np.mgrid[0:1:320j, -1:1:320j]
        # Map the keel and follow the taper to the waist.
        r = (25 if self.dwarf else 19 if self.small else 22) * (1 - 0.18 * t)
        px = self.u(self.cx + r * x) * w / 1774
        py = (
            self.v(self.breast + (t - 0.38) * (self.belt - self.breast) * 1.8) * h / 887
        )
        ink = rgb(sheet, px, py)
        value = ink.mean(axis=2)
        relief = (
            value
            - sum(np.roll(value, i, axis=j) for j in (0, 1) for i in (-6, 6, -3, 3)) / 8
        )
        edge = np.clip((abs(x) - 0.62) * 3.2, 0, 1)[..., None]
        alloy = surfaces.pigment(self.metal)
        base[:, :, :3] = np.clip(
            (ink * 1.08 + relief[..., None] * 0.26 + 0.12 * alloy) * (1 - edge)
            + edge * self.tint(base)[:, :, :3],
            0,
            1,
        )
        return base, np.clip(relief, -0.08, 0.12) * (1 - edge[:, :, 0])

    def tint(self, base):
        g = base[:, :, :3]
        lum = g.mean(axis=2, keepdims=True)
        bright = np.clip((lum - 0.53) * 6, 0, 1)
        pigment = surfaces.pigment(self.metal)
        g[:] = np.clip(
            (0.22 + 0.63 * lum / max(0.08, lum.mean())) * pigment * (1 - bright)
            + bright * g,
            0,
            1,
        )
        if self.id == 55:
            # Warm gold only at the raised edges of the blackened plate.
            g[:] *= 0.56 + 0.39 * bright
            return surfaces.battle_wear(base, 6321)
        return base

    def charge(self, x, y):
        # Embroidered house device above an individual set of rank pips.
        u, v = (x - 0.5) * 2, (y - 0.36) * 3
        r = np.hypot(u, v)
        a = np.arctan2(v, u)
        if self.elf:
            dist = np.minimum(
                abs(abs(u) - 0.22 * np.sin((v + 0.34) * 4.7)),
                abs(u + 0.048 * np.sin(v * 8)),
            )
            mark = (dist < 0.012) & (abs(v) < 0.33)
            for i in range(3):
                mark |= (abs(abs(u) - 0.11 + (v + 0.17 - 0.15 * i) * 0.78) < 0.014) & (
                    abs(v + 0.17 - 0.15 * i) < 0.092
                )
        elif self.dwarf:
            d = abs(u) + abs(v)
            mark = (
                (abs(d - 0.36) < 0.019)
                | (abs(d - 0.27) < 0.009)
                | ((abs(u) < 0.034) & (abs(v) < 0.2))
                | ((abs(v + 0.108) < 0.04) & (abs(u) < 0.145))
            )
        else:
            mark = (
                (abs(r - 0.188) < 0.02)
                | (
                    (r < 0.28 + 0.11 * np.sin(a * 9))
                    & (r > 0.21)
                    & (np.sin(a * 9) > 0.42)
                )
                | ((abs(u) < 0.09) & (abs(v) < 0.09))
            )
        for i in range(self.rank + 1):
            mark |= np.hypot(u - (i - self.rank / 2) * 0.082, v - 0.49) < 0.023
        return mark.astype(float)

    def staff(self, x, y, z):
        top = 88 if not self.small else 66
        k.cord("Leather", [(x, top + 36, z), (x, 828, z)], 6, 10)
        for t in (top + 49, top + 56, 265, 280, 369, 390, 765, 790, 812):
            k.orb(self.trim, x, t, z, 10, 9, 10, n=10)
        k.loft(
            self.jewel,
            [
                (top + t, r, r, x, z)
                for t, r in [(-52, 0.3), (-7, 21), (11, 19), (38, 0.3)]
            ],
            n=6,
        )
        for i in range(5):
            a = i * tau / 5
            k.cord(
                self.trim,
                [
                    (x + r * sin(a + t), top + v, z + r * cos(a + t))
                    for r, t, v in [
                        (5, 0, 77),
                        (13, 0.4, 32),
                        (36, 0.6, 9),
                        (33, 1, -17),
                        (20, 1.6, -40),
                    ]
                ],
                [5, 4, 5, 3, 0.1],
                7,
            )
        if self.dwarf:
            k.cord(
                self.trim,
                [
                    (x + dx, top + dy, z)
                    for dx, dy in [(0, 57), (41, 0), (0, -63), (-41, 0), (0, 57)]
                ],
                4,
                6,
            )

    def body(self):
        k.fitting = self
        i = k.idx = self.pose
        k.title = self.name
        k.rng = self.rng
        k.slender = self.female or self.small
        k.helm = False
        k.gem = self.jewel
        k.trim = self.trim
        k.width = (
            (78 if self.female else 101)
            if self.dwarf
            else (
                (71 if self.female else 90)
                if self.elf
                else (
                    (74 if self.female else 85)
                    if self.small
                    else 70 if self.female else 104
                )
            )
        )
        k.hx, k.crown, k.chin, k.radius, k.eyes, k.nose, k.ch, k.belt, k.knee = (
            k.guides[i]
        )
        k.ch, k.belt = self.u(self.cx), self.v(self.belt)
        k.armor[i] = tuple(
            a
            for dx, y in [(-19, 256), (-18, 289), (-40, 143), (-35, self.breast)]
            for a in (self.u(self.cx + dx), self.v(y))
        )
        k.drapery[i] = (
            self.u(24),
            self.v(204),
            self.w(9),
            self.v(57),
            self.u(self.cx),
            self.v((self.belt + 236) / 2),
            self.w(13),
            self.v((235 - self.belt) / 2),
        )
        if i == 4:
            k.mail_sleeve = k.chain_mail()
        else:
            k.pauldron = k.painted_material(
                "Spaulder" + k.title, k.METAL, self.tint(surfaces.pauldron(i))
            )
        k.harness = k.painted_material(
            "Harness" + k.title, k.METAL, self.tint(surfaces.harness(i))
        )
        if i in surfaces.FUR:
            k.pelt = k.painted_material(
                "Pelt" + k.title, k.WEAVE, surfaces.fibres(i, True)
            )
        k.joint("Root", None, (0, 840, 0))
        k.body()
        k.tabard()
        for k.side, sign in (("R", -1), ("L", 1)):
            k.leg(sign)
            k.arm(sign, self.casting_hand if sign < 0 else None)
        if self.role == "Cleric":
            k.part = "Hips"
            k.loft(
                k.CLOTH,
                [
                    (372, 76, 61, 0, 0),
                    (516, 99, 72, 0, 0),
                    (675, 118, 76, 0, 0),
                    (765, 142, 95, 0, 0),
                ],
                (self.u(self.cx), self.v(204), self.w(22), self.v(60)),
                64,
                0.064,
                14,
            )
            k.ring(self.trim, 0, 765, 0, 142, 95, 1.6, 14)
        if self.id == 55:
            karth.royal_mantle(self)
        if self.elf:
            if self.leaf_collar:
                k.part = "Spine"
                lethwyn.collar(self)
            lethwyn.pauldrons(self)
        if self.id in (48, 59, 58, 40):
            k.steel = k.pauldron
            for sign in (-1, 1):
                k.part = "Arm" + ("R" if sign < 0 else "L")
                for j in range(3):
                    k.pauldron_spur(
                        (sign * (k.width + 16 * j), 176 + 8 * j, 12),
                        (sign * (19 + 14 * j), -72 + 9 * j, 4),
                    )

    def face_mesh(self):
        k.joint("Head", "Spine", (0, 164, 0))
        w = 37 if self.elf else 42 if self.dwarf else 43 if self.hob else 44
        w += self.rng.uniform(-1.3, 1.3) - (1 if self.female else 0)
        jaw = 0.86 if self.female else 0.96 if self.elf else 1.02
        if self.small:
            jaw = 0.78
        shape = Shape(
            w,
            jaw,
            1.4 if self.elf else 2.4,
            2.1 if self.female else 4.1,
            9.1 if self.elf else 14.8 if self.small else 11.6,
            0.92 if self.elf else 1.46 if self.small else 1.24,
            1 if self.female else 0.88,
            24 if self.elf else 28,
        )
        if self.id == 55:
            shape = Shape(w, 1.03, 2.8, 5.3, 10.1, 1.42, 0.86, 31)
        self.wide = w
        page, cell = self.face
        atlas = k.reference_sheet(f"realms/faces-{page}.webp")
        cols = 3 if page == 3 else 4
        size = 320 if cols == 3 else 240
        ratio = atlas.shape[1] / cols / size
        cx, eye, spacing, nose, mouth, chin = self.landmarks

        def read(x, y):
            x, y = np.asarray(x), np.asarray(y)
            return rgb(
                atlas,
                (cell % cols * size + cx + x) * ratio,
                (cell // cols * size + y) * ratio,
            )

        # Bake a continuous face, stretching the cheek pigment across the
        # ear line instead of projecting hair and armor onto the far side.
        gy, gx = np.mgrid[0:1:320j, 0:1:320j]
        # Match the original company's higher texel density at the eyes,
        # nostrils and mouth. The grid already uses more columns in front.
        skull = list(head_grid(shape))
        angles = [v[3] for v in skull[0]]
        f = np.linspace(0, 1, len(angles))
        u = f - 0.077 * np.sin(tau * f)
        a = np.interp(gx, u, angles)
        px = np.sin(a) * w
        # Narrow the projected jaw below the mouth. The chin in the
        # reference is smaller than the full temple-to-temple distance.
        px *= np.interp(
            gy, [0, 0.36, 0.51, 0.58, 0.68, 1], [0.89, 1, 0.97, 0.89, 0.54, 0.51]
        )
        center = read(0, eye + 8)
        cheek = (read(-spacing, eye + 11) + read(spacing, eye + 11)) / 2
        skin = 0.36 * center + 0.64 * cheek
        if self.small:
            skin = 0.36 * skin + 0.64 * surfaces.pigment(
                "797040" if self.id not in (41, 43) else "717338"
            )
        if self.hob:
            skin *= 0.84
        py = np.interp(
            gy,
            [0, 0.23, 0.365, 0.494, 0.571, 0.704, 0.77, 1],
            [
                eye - 2.7 * spacing,
                eye - 1.6 * spacing,
                eye,
                nose,
                mouth,
                chin,
                chin + 4,
                chin + 6,
            ],
        )
        if self.style == "bald":
            # Stay inside the painted skull contour at the temples.
            px *= np.interp(gy, [0, 0.15, 0.28, 0.37, 1], [0.18, 0.40, 0.73, 1, 1])
            py = np.maximum(py, eye - spacing * 1.72)
        if self.style == "crest":
            # Use real forehead skin above the temple, never an ear or sky.
            px *= np.interp(gy, [0, 0.13, 0.29, 0.36, 1], [0.28, 0.52, 0.87, 1, 1])
            py = np.maximum(py, eye - spacing * 1.53)
        if self.elf:
            # Stay within the hairline of the painting above the outer brow.
            px *= np.interp(gy, [0, 0.24, 0.31, 0.36, 1], [0.3, 0.55, 0.80, 1, 1])
        face = read(px * spacing / 15, py)
        if self.style in ("bald", "crest"):
            # The forehead can contain runes or a helmet. Use the cheek tone
            # around the back of the skull, with a little irregular mottling.
            noise = np.random.default_rng(self.id + 1000).normal(0, 0.045, gx.shape)
            for _ in range(5):
                noise = (
                    sum(
                        np.roll(noise, shift, axis=axis)
                        for shift in (-1, 1)
                        for axis in (0, 1)
                    )
                    * 0.25
                )
            skin = skin * (1 + noise[..., None])
        shade = (
            0.70
            + 0.15 * np.cos(a)
            + 0.012 * np.sin(13 * a + gy * 13)
            + self.rng.random() * 0.05
        ) + np.random.default_rng(self.id).normal(0, 0.026, gx.shape)
        weight = (
            np.clip((1.18 - abs(a)) * 2.75, 0, 1)
            * np.clip((gy - (0.18 if self.style != "bald" else 0.05)) * 11, 0, 1)
            * np.clip((0.69 - gy) * 15, 0, 1)
        )
        if self.id in karth.BEARDS:
            # Fade the portrait rim light before it can double across the temple.
            weight *= np.clip((0.84 - abs(a)) * 4.3, 0, 1)
            if self.id in (38, 54, 55):
                # Keep the second painted brow stone off the forehead.
                weight *= np.clip((gy - 0.284) * 28, 0, 1)
        if self.id in (40, 42, 43, 45, 59):
            # In the paintings metal rings overlap the cheek silhouette.
            # Blend these pixels out before the facial UV turns past the eye.
            limit = np.interp(
                gy, [0, 0.37, 0.49, 0.62, 0.7, 1], [0.87, 0.87, 0.72, 0.73, 0.90, 0.90]
            )
            weight *= np.clip((limit - abs(a)) * 4.6, 0, 1)
        if self.elf:
            # End the projection at skin before the temple or ear picks up
            # painted rim light from adjacent hair.
            limit = np.interp(
                gy, [0, 0.33, 0.41, 0.58, 0.7, 1], [0.68, 0.77, 0.78, 0.64, 0.72, 0.85]
            )
            weight *= np.clip((limit - abs(a)) * 5, 0, 1)
            if self.id in (27, 28, 49, 51):
                weight *= np.clip((gy - 0.268) * 27, 0, 1)
        color = face * weight[..., None] + skin * shade[..., None] * (
            1 - weight[..., None]
        )
        if self.style == "crest":
            # Stubble under the raised ridge fades into skin at the ear.
            # Both edges of the texture meet on the back of the skull.
            side = np.abs(np.sin(a))
            edge = np.interp(
                gy,
                [0, 0.13, 0.23, 0.36, 0.51, 0.65, 0.71, 1],
                [1.4, 0.94, 0.72, 0.46, 0.32, 0.20, 0, 0],
            )
            fleck = 0.041 * np.sin(17 * a + 89 * gy) + 0.038 * np.sin(7 * a - 42 * gy)
            mask = np.clip((edge + fleck - side) * 4, 0, 1)
            mask *= np.clip((gy - 0.31) * -12 + (1 - np.cos(a)) * 3, 0, 1)
            mask *= np.clip((0.7 - gy) * 18, 0, 1)
            grain = np.random.default_rng(self.id).normal(0.58, 0.20, gx.shape)
            amount = np.clip(grain * mask, 0, 0.86)[..., None]
            color = color * (1 - amount) + surfaces.pigment(self.hair) * 0.48 * amount
            # Shorn hair catches the light at grazing angles. Two shaved
            # slashes run over one temple without crossing the UV seam.
            temple = np.exp(-(((a - 1.7) / 0.64) ** 4))
            stubble = np.clip((0.43 - gy) * 11, 0, 1) * np.clip(
                (abs(a) - 0.6) * 3, 0, 1
            )
            for start in (0.206, 0.251):
                line = gy - start + 0.084 * (a - 1.5)
                stubble *= 1 - 0.95 * temple * np.exp(-((line / 0.011) ** 2))
            color *= (1 - stubble * np.clip(0.46 + grain - 0.58, 0.08, 0.74))[..., None]
        color[-12:] = (
            skin.mean(axis=(0, 1)) if skin.ndim == 3 else skin
        ) * np.linspace(0.43, 1.24, 12)[:, None, None]
        mat = k.painted_material(
            "Complexion" + self.name, k.VISAGE, surfaces.opaque(color)
        )

        def vert(column, x, y, z, angle, t):
            f = np.interp(
                t,
                [51, 79, 103, 121, 132, 151, 154, 202],
                [0, 0.23, 0.365, 0.494, 0.571, 0.704, 0.744, 0.954],
            )
            return (x, y, z, 1774 * u[column], 887 * f)

        k.surface([[vert(i, *v) for i, v in enumerate(row)] for row in skull], mat)
        iris = k.painted_material(
            "Iris" + self.name,
            k.VISAGE,
            surfaces.iris(13 if self.small or self.hob else 1 if self.elf else 10),
        )
        for s in (-1, 1):
            k.surface(eye_grid(shape, s), iris)
            if self.dwarf:
                k.ear(s, w, mat)
            else:
                self.ear(s, w, mat)
            if self.hob:
                r = {42: 2.55, 59: 3.35, 40: 1.9, 45: 1.9}.get(
                    self.id, 2.5 if self.female else 3.45
                )
                k.cord(
                    "Goose",
                    [
                        (s * 12, 135, 39),
                        (s * 14, 131, 44),
                        (s * 15.3, 128, 45),
                        (s * 16, 131 - r * 3, 45),
                    ],
                    [r * 0.75, r, r * 0.75, 0.1],
                    9,
                )

    def ear(self, s, w, mat):
        length = 53 if self.small else 38 if self.hob else 32
        lift = 18 if self.small else 29 if self.hob else 28
        # Concha, outer helix, thin rim and the back of a swept point.
        rings = []
        for i in range(25):
            t = i / 24
            line = []
            for j in range(26):
                a = tau * j / 26
                h = sin(a)
                thick = (1 - t) ** 0.7
                rim = 5.2 * exp(-(((abs(h) - 0.8) / 0.16) ** 2))
                dx = w - 10 + length * t
                y = 110 - lift * t**0.86 + (16 if self.small else 13) * h * thick
                z = 10 - 18 * t + (7 * cos(a) + rim - 2) * thick
                light = 0.15 + 0.09 * cos(a) + 0.145 * rim + 0.14 * t
                if self.elf or self.id in (40, 42, 43, 45, 59):
                    # An arched upper rim with a secondary fold in the bowl.
                    y -= (8 if self.small else 4) * sin(t * pi)
                    fold = exp(-(((h - 0.36 + 0.7 * t) / 0.15) ** 2)) * max(0, cos(a))
                    z += (3.8 * fold - 2.4) * thick + 8 * t**3
                    light = 0.12 + 0.085 * cos(a) + 0.14 * rim + 0.15 * t + 0.37 * fold
                line.append((s * dx, y, z, 887, 887 * (0.965 + 0.029 * light)))
            rings.append(line)
        k.surface(rings[::s], mat, True)
        if self.female or self.small:
            k.cord(
                self.trim,
                [
                    (s * (w + 2 + 3 * cos(a * pi / 12)), 115 + 6 * sin(a * pi / 12), 5)
                    for a in range(25)
                ],
                1.2,
            )
            k.orb(self.jewel, s * (w + 3), 122, 6, 2.3, 3.8, 2.3, n=8)

    def temple_braid(self, s):
        # The shorter left braid ends at the collar. Keep the woven runs
        # beside the neck until the path rolls over the shoulder plate.
        length = 137 if s == 1 else 116
        end = 84 + length

        def centre(y):
            z = np.interp(
                y,
                [84, 105, 126, 148, 166, 185, 210, 230],
                [13, 19, 20, 23, 39, 61, 72, 75],
            )
            x = np.interp(y, [84, 101, 138, 175, 215], [38, 41, 38, 41, 45])
            return s * x, y, z

        for i in range(3):
            pts = []
            for j in range(61):
                t = j / 60
                a = t * tau * 4 + i * tau / 3
                x, y, z = centre(84 + length * t)
                pts.append((x + 3.8 * sin(a), y, z + 2.3 * sin(2 * a)))
            k.cord(self.braid_core, pts, 1.94)
            k.groom(k.fiber_mat, pts, 2.3, 6)
        for h in (112, 145, end - 6, end):
            k.ring("Gold", *centre(h), 5.2, 4.7, 1.25)
        x, y, z = centre(end)
        for j in range(-4, 5):
            k.strand(
                [
                    (x, y - 4, z),
                    (x + 0.55 * j, y + 6, z + 4),
                    (x + 1.35 * j, y + 25 - abs(j) * 2, z + 9),
                ],
                1.4,
                5,
            )

    def war_crest(self):
        """Close-cropped temples, a swept dorsal ridge and individual vanes."""
        rng = self.rng
        red = self.id == 43
        # Work from brow to nape. The embedded core is narrower than the
        # outer locks, leaving the painted shave visible above each ear.
        profile = [
            (78, 35, 3),
            (68, 32, 10),
            (57, 21, 14),
            (52, 4, 15),
            (53, -15, 15),
            (59, -33, 14),
            (70, -44, 13),
            (89, -50, 12),
            (104, -48, 10),
            (117, -43, 7),
            (128, -36, 4),
            (137, -29, 1),
        ]
        k.cord(
            self.braid_core,
            [(0, y, z) for y, z, _ in profile],
            [max(0.2, r * 0.8) for _, _, r in profile],
            12,
        )
        # Combed feathering along both sides of the raised band.
        for j in range(44):
            lane = (j - 21.5) / 21.5
            points = []
            for i, (y, z, width) in enumerate(profile):
                lift = 4.5 + 6 * (1 - abs(lane)) + rng.uniform(-1.3, 1.3)
                f = min(1, max(0, (i - 3) / 3))
                points.append((lane * width * 1.16, y - (1 - f) * lift, z - lift * f))
            k.strand(points, rng.uniform(1.7, 3.2), 6, 2)

        # Layer shorter roots across the ridge so its outline disappears
        # into the scalp rather than reading as a solid headband.
        roots = Random(self.id + 814)
        for side in (-1, 1):
            for j in range(42):
                a = 0.84 - 3.21 * j / 41
                radius = roots.uniform(12, 19)
                flow = roots.uniform(0.15, 0.41)
                pts = []
                for i in range(5):
                    t = i / 4
                    angle = a - flow * t
                    h = 40 + t * 17
                    pts.append(
                        (
                            side * (radius - 6 * t),
                            96 - h * cos(angle),
                            -6 + h * sin(angle),
                        )
                    )
                k.strand(pts, roots.uniform(1.7, 3.1), 5, 2)

        for i in range(1, len(profile) - 1):
            width = profile[i][2]
            # Strongly vertical on Korr, swept back and split on Nix.
            rise = (19, 34, 41, 38, 31, 25, 16, 11, 6, 3)[i - 1]
            sweep = (4, 8, 12, 14, 19, 23, 24, 21, 15, 10)[i - 1]
            for j in range(17):
                # Stagger the roots continuously so no transverse rows show.
                u = rng.random()
                next_y, next_z, _ = profile[i + 1]
                y = profile[i][0] * (1 - u) + next_y * u
                z = profile[i][1] * (1 - u) + next_z * u
                lane = (j - 8) / 8
                x = lane * width
                h = rise * rng.uniform(0.72, 1.18) * (1 - 0.39 * abs(lane))
                d = sweep * rng.uniform(0.7, 1.25)
                flare = x * (1.55 if red else 0.97) + rng.uniform(-5, 5)
                if red:
                    d += 13 if i > 2 else -10
                    h *= 0.91
                    flare += 5 * sin(i * 5 + j)
                if i > 5:
                    h -= (i - 5) * 5.1
                    d *= 0.83
                stem = min(1, (i - 1) / 5)
                k.strand(
                    [
                        (x * 0.85, y + 6 * (1 - stem), z + 6 * stem),
                        (x, y - 0.20 * h, z + 1 - 0.25 * d),
                        (x * 1.14, y - 0.58 * h, z - 0.48 * d),
                        (flare * 0.86, y - 0.85 * h, z - 0.79 * d),
                        (flare, y - h, z - d),
                    ],
                    rng.uniform(2.4, 5.2) if j not in (0, 16) else 1.6,
                    6,
                    2,
                )
        # Descending, uneven barbs continue down the neck instead of ending
        # in a circular rim.
        for j in range(31):
            x = rng.uniform(-11, 11)
            end = 151 - abs(x) * 1.8 + rng.uniform(-6, 6)
            k.strand(
                [
                    (x, 84, -45),
                    (x, 100, -53),
                    (x, 115, -49),
                    (0.8 * x, end - 10, -43),
                    (0.68 * x + 2, end, -36),
                ],
                rng.uniform(1.3, 3.4),
                6,
                2,
            )
        if red:
            for s in (-1, 1):
                for i in range(12):
                    d = rng.uniform(-3, 3)
                    k.strand(
                        [
                            (s * 9, 52, 8),
                            (s * 25, 57, 6 + d),
                            (s * 37, 69, 10 + d),
                            (s * 41, 85, 15 + d),
                            (s * 40, 103, 16 + d),
                        ],
                        2.9,
                        6,
                        2,
                    )
                self.temple_braid(s)
        for s in (-1, 1):
            for i in range(2 if red or s == 1 else 1):
                x = self.wide + (14 if red else 8) + 6 * i
                y = (103 if red else 97) - (3 if red else 7) * i
                z = -3 * i
                k.cord(
                    "Gold" if red else "Brass",
                    [
                        (s * (x + 4 * sin(t)), y + 7 * cos(t), z + 5 * sin(t))
                        for t in (tau * j / 18 for j in range(19))
                    ],
                    1.05,
                )

    def coiled_knot(self, base):
        # A tapered tie and overlapping turns of real strands break up the
        # silhouette from behind. Rakka wears a high twist, Zetha a lower fan.
        silver = self.id == 45
        rng = self.rng
        y, z = (41, -32) if silver else (34, -26)
        k.orb(self.braid_core, 0, y, z, 22, 17, 21, n=20)
        k.orb(base, 0, y + 19, z, 20, 15, 20, n=16)
        # Sweep from in front of each ear into the tie and curl a wisp
        # forward along the edge of the cheek.
        for s in (-1, 1):
            for j in range(18):
                t = j / 17
                k.strand(
                    [
                        (s * (27 + 8 * t), 79 + 15 * t, 18 - 6 * t),
                        (s * (34 + 9 * t), 67 + 24 * t, 13),
                        (s * (31 + 16 * t), 59 + 22 * t, -5),
                        (s * (24 + 14 * t), 54 + 19 * t, -22),
                        (s * 15, y + 17, z - 7 * t),
                        (s * 10, y + 9, z - 10),
                    ],
                    2.4 + sin(5 * j),
                    6,
                    2,
                )
            for i in range(7):
                t = i / 6
                k.strand(
                    [
                        (s * 33, 75, 12),
                        (s * (37 + t * 4), 92, 17),
                        (s * 39, 107, 21 + t * 2),
                        (s * 40, 119, 18),
                        (s * (35 + t * 2), 129 + i * 2, 24 + i),
                    ],
                    0.9 + t * 1.45,
                    6,
                    2,
                )
        for i in range(46):
            a = tau * i / 46
            radius = rng.uniform(21, 26)
            guide = []
            for j in range(12):
                t = j / 11
                b = a + t * (2.1 if silver else 1.42)
                r = 5 + radius * sin(pi * t) ** 0.68
                guide.append(
                    (
                        r * sin(b),
                        y + 20 * cos(pi * t) + 2 * sin(b * 3),
                        z + 0.93 * r * cos(b),
                    )
                )
            k.strand(guide, rng.uniform(2.5, 4.5), 6, 2)
        for h in (16, 21):
            k.ring(self.trim, 0, y + h, z, 22, 22, 1.8)
        # Hairpin seats into the coil with a chased collar and stone end.
        k.cord(
            self.trim,
            [(-36, y + 12, z), (0, y + 2, z), (34, y - 9, z)],
            [0.2, 1.7, 2],
            8,
        )
        k.orb(self.trim, 34, y - 9, z, 5, 5, 5)
        k.orb(self.jewel, 36, y - 9, z - 2, 4, 4, 4)

    def hair_mesh(self):
        rng = self.rng
        w = self.wide
        hair = surfaces.fibres(3)
        hair[:, :, :3] *= surfaces.pigment(self.hair) / surfaces.pigment("976e45")
        hair[:, :, :3] = np.clip(0.81 * hair[:, :, :3], 0, 1)
        if self.id == 55:
            hair[:, :, :3] *= np.array([0.89, 0.847, 0.81])
        self.braid_core = solid(
            "Bound" + self.name,
            bytes(int(v * 0.72) for v in bytes.fromhex(self.hair)).hex(),
        )
        k.fiber_mat = k.painted_material("Tresses" + self.name, k.LOCK, hair)
        base = solid("Roots" + self.name, self.hair)
        if self.elf:
            lethwyn.hair(self, base)
            return
        if self.style == "crest":
            self.war_crest()
        elif self.id in karth.BEARDS and self.style != "bald":
            karth.mane(self, base)
        elif self.style != "bald":

            def cap(a, t):
                q = t * (1.05 + 0.86 * (1 - cos(a)) + 0.07 * sin(6 * a))
                if self.id in (40, 45):
                    # Sink the cap under the falling hair behind the ears.
                    q *= 1 - 0.52 * max(0, -cos(a)) ** 0.5
                    q -= 0.15 * t * max(0, cos(a))
                return (
                    w * 1.065 * sin(a) * sin(q),
                    103 - 57 * cos(q),
                    -6
                    + 49 * cos(a) * sin(q)
                    + (10 * max(0, -cos(a)) * t**2 if self.id in (40, 45) else 0),
                )

            k.surface(
                [[cap(j * tau / 56, i / 18) for j in range(56)] for i in range(19)],
                base,
                True,
            )
            for i in range(116):
                a = tau * i / 116
                p = rng.uniform(-0.12, 0.12)
                tail = (
                    rng.uniform(0.94, 1.05)
                    if cos(a) > 0.52
                    else rng.uniform(0.72, 1.09)
                )
                k.strand(
                    [
                        cap(a + p + (0.48 if self.female else -0.37) * (1 - t), t)
                        for t in (
                            0.08,
                            0.29,
                            0.45,
                            0.6,
                            0.6 + (tail - 0.6) * 0.38,
                            0.6 + (tail - 0.6) * 0.74,
                            tail,
                        )
                    ],
                    rng.uniform(1.7, 4.6),
                    6,
                    2,
                )
            if self.style in (
                "waves",
                "long",
                "bob",
                "locs",
                "twin",
                "plait",
                "crown",
                "knot",
                "crop",
            ):
                end = {
                    "bob": 148,
                    "twin": 166,
                    "crop": 155,
                    "crown": 138,
                    "plait": 157,
                }.get(self.style, 262)
                for j in range(78):
                    a = 1.11 + j / 77 * (tau - 2.22)
                    q = rng.uniform(-5, 5)
                    stop = end + rng.uniform(-12, 23)
                    guide = []
                    for m in range(10):
                        t = m / 9
                        y = 75 + (stop - 75) * t
                        p = sin(t * 12 + a * 6 + q * 0.17) * (
                            8 if self.style == "waves" else 5
                        )
                        x = (w + q + p + max(0, y - 145) * 0.16) * sin(a)
                        z = (
                            -10
                            + (47 + q + p) * cos(a)
                            - min(38, max(0, y - 133) * 0.72)
                            + 4 * sin(11 * t + a * 5)
                        )
                        if m == 0:
                            x *= 0.77
                            z *= 0.79
                        guide.append((x, y, z))
                    if self.style == "locs":
                        k.cord(base, guide, [3.2] * 9 + [1.6], 6)
                    k.strand(guide, rng.uniform(2, 6), 6, 2)
            if self.style in ("plait", "twin", "locs", "crown"):
                for s in ((-1,) if self.style == "plait" else (-1, 1)):
                    k.plait(
                        s * (w - 2),
                        94,
                        6,
                        177 if self.style != "crown" else 156,
                        9 if self.style != "locs" else 5,
                        s * 14,
                    )
            if self.id in (40, 45):
                # Bridge the hair cap to the mantle with staggered locks.
                for i in range(43):
                    a = 1.58 + i / 42 * pi
                    q = rng.uniform(-3, 3)
                    guide = []
                    for y, r in [
                        (62, 16),
                        (71, 39),
                        (87, 47 + q),
                        (111 + 2 * q, 50),
                        (139, 51 - q),
                        (160, 56),
                        (rng.uniform(182, 231), 68),
                    ]:
                        guide.append(
                            (
                                (r + q) * sin(a) + 2 * sin(y * 0.08 + a),
                                y,
                                (r + 6 + q) * cos(a) - 7,
                            )
                        )
                    k.strand(guide, rng.uniform(2, 4.5), 6, 2)
                self.coiled_knot(base)
            elif self.style in ("knot", "crown"):
                k.orb(base, 0, 50, -23, 29, 25, 29, n=22)
                k.ring(self.trim, 0, 62, -18, 24, 23, 2)
                for _ in range(42):
                    x = rng.uniform(-13, 13)
                    dz = rng.uniform(-12, 12)
                    k.strand(
                        [
                            (x, 75, 29),
                            (x, 53, 22 + dz),
                            (x * 1.4, 33 + dz * 0.4, 5 + dz),
                            (x * 1.2, 22 + dz, -21),
                            (x + dz, 34 + dz, -47),
                        ],
                        rng.uniform(2, 5),
                    )
            if self.style in ("waves", "long", "bob", "locs"):
                for s in (-1, 1):
                    for j in range(17):
                        q = rng.uniform(-5, 5)
                        stop = (
                            rng.uniform(223, 294)
                            if self.style != "bob"
                            else rng.uniform(138, 162)
                        )
                        pts = [
                            (s * 21, 60, 24),
                            (s * 33, 78, 25 + q),
                            (s * (36 + q), 97, 18),
                            (s * (w + q), 119, 21),
                        ]
                        if self.style == "bob":
                            pts.extend(
                                [(s * 48, 134, 25 + q), (s * (37 + q), stop, 24)]
                            )
                        else:
                            pts.extend(
                                [
                                    (s * (41 + q), 151, 25 + q),
                                    (s * (54 + q), 175, 62),
                                    (s * (53 - q), 201, 83 + q),
                                    (s * (61 + q), 210 + 0.48 * (stop - 210), 78),
                                    (s * (54 + q * 2), stop, 66),
                                ]
                            )
                        k.strand(pts, rng.uniform(0.8, 4))
        if self.id in karth.BEARDS:
            karth.beard(self)
        elif self.id in BEARDS:
            for s in (-1, 1):
                for i in range(64):
                    f = i / 63
                    x = s * w * 0.91 * f
                    q = rng.uniform(-4, 4)
                    z = 40 - 28 * f**2
                    k.strand(
                        [
                            (x, 139 - 23 * f, z - 2),
                            (x + q, 145 - 21 * f, z + 4),
                            (x * 1.1, 155 - 12 * f, z + 15),
                            (x * 0.95 + q, 174, z + 33),
                            (x * 0.89 + q, 186 + q * 4, z + 51),
                        ],
                        rng.uniform(1.8, 5.6),
                        6,
                        2,
                    )
                for _ in range(28):
                    q = rng.uniform(-3, 3)
                    k.strand(
                        [
                            (s * 2, 124 + q, 42),
                            (s * 11, 126 + q, 48),
                            (s * 25, 134 + q, 45),
                            (s * (32 + q), 153 + q, 42),
                        ],
                        rng.uniform(1.3, 3.7),
                    )
            if self.id == 46:
                for n in (-1, 0, 1):
                    k.plait(22 * n, 150, 43, 149 - 28 * abs(n), 9 if n else 11, n * 5)
                    y = 262 - 26 * abs(n)
                    r = 13 if n else 16
                    k.loft(
                        "Brass",
                        [(y + dy, r, r, 26 * n, 84) for dy in (-7, 7)],
                        n=16,
                        flute=0.055,
                    )
                    for dy in (-7, 7):
                        k.ring("Gold", 26 * n, y + dy, 84, r, r, 1.6)
                    k.orb(self.jewel, 26 * n, y, 84 + r, 3.6, 5, 2, n=8)

    def cinder_crown(self, band, tips):
        # Riveted bronze tines in relief on the iron circlet. Each band of
        # chasing returns to the centreline of a blade, including at the back.
        for j in range(tips):
            a = tau * j / tips
            high = 25 if j == 0 else 31 if j in (2, 7) else 38
            spine = [band(a, 81, 3), band(a, 66, 6), band(a, 46, 8), band(a, high, 12)]
            k.cord("Onyx", spine, [3, 4.2, 2.8, 0.15], 7)
            k.cord(
                "Gold",
                [band(a, 72, 10), band(a, 53, 11), band(a, high + 1, 12)],
                [1.1, 0.9, 0.12],
            )
            for s in (-1, 1):
                k.cord(
                    "Brass",
                    [
                        band(a + s * 0.32, 79, 4),
                        band(a + s * 0.18, 74, 5),
                        band(a + s * 0.11, 64, 6),
                        band(a, 49, 7),
                    ],
                    [0.45, 1.65, 1.15, 0.16],
                    6,
                )
                k.orb("Gold", *band(a + s * 0.21, 78, 4), 1.55, 1.55, 1.55, n=7)
            if j:
                k.orb("Gold", *band(a, 73, 7), 3.2, 4.2, 3.2, n=8)
                k.orb(self.jewel, *band(a, 73, 9), 2.3, 3.3, 2.3, n=7)
        # Bind the long temple locks and add a pair of flanking chains.
        for s in (-1, 1):
            k.cord(
                self.braid_core,
                [
                    (s * 40, 92, 22),
                    (s * 43, 118, 22),
                    (s * 44, 134, 22),
                    (s * 45, 154, 28),
                ],
                [2, 6, 6, 0.3],
                8,
            )
            for h in (121, 127, 134):
                k.ring("Brass", s * 44, h, 22, 7, 7, 1.2)
            for i in range(8):
                t = i / 7
                k.orb(
                    "Gold",
                    s * (8 + 22 * t),
                    80 - 4 * sin(pi * t),
                    48 - 10 * t**2,
                    1.1,
                    1.1,
                    1.1,
                    n=7,
                )

    def regalia(self):
        uid = self.id
        if self.elf:
            lethwyn.diadem(self)
            return
        if uid == 52:
            karth.warden_helm()
            k.loft(
                "Onyx",
                [
                    (33, 1, 1, 0, -6),
                    (36, 19, 20, 0, -6),
                    (44, 31, 33, 0, -6),
                    (55, 42, 45, 0, -6),
                    (67, 47, 51, 0, -6),
                    (92, 48, 53, 0, -6),
                ],
                n=36,
            )
            # Raised ribs continue over the brow to a shingled nape guard.
            for j in range(12):
                a = tau * j / 12
                k.cord(
                    "Brass" if j % 3 == 0 else "Iron",
                    [
                        (w * sin(a), y, d * cos(a) - 6)
                        for w, y, d in [
                            (1, 33, 1),
                            (19, 36, 20),
                            (31, 44, 33),
                            (42, 55, 45),
                            (47, 67, 51),
                            (48, 90, 53),
                        ]
                    ],
                    [1.8, 2, 2.5, 2.5, 2.4, 2],
                )
            for i in range(3):
                rows = [
                    [
                        (
                            (49 + 2 * i + f) * sin(a),
                            86 + i * 12 + 16 * f + 7 * sin(a) ** 2,
                            -6 + (54 + 2 * i + f) * cos(a),
                        )
                        for a in [1.32 + (tau - 2.64) * j / 32 for j in range(33)]
                    ]
                    for f in (0, 1)
                ]
                k.surface(rows, "Onyx")
                k.cord("Brass", rows[1], 1.7)
            k.ring("Brass", 0, 80, -6, 48, 53, 1.7)
            for j in range(24):
                a = tau * (j + 0.5) / 24
                k.orb("Gold", 48 * sin(a), 85, -6 + 53 * cos(a), 2.1, 2.1, 2.1, n=7)
            k.ring("Brass", 0, 91, -6, 48, 53, 3)
            k.cord(
                "Iron",
                [
                    (0, 32, -4),
                    (0, 36, 15),
                    (0, 44, 28),
                    (0, 56, 40),
                    (0, 70, 46),
                    (0, 98, 49),
                ],
                5,
                6,
            )
            return
        if uid == 57:
            k.orb("Goose", 0, 66, 33, 27, 19, 14, n=16)
            for s in (-1, 1):
                k.orb("Shadow", s * 11, 70, 44, 7, 5, 4)
                k.cord(
                    "Goose",
                    [
                        (s * 19, 61, 34),
                        (s * 37, 46, 22),
                        (s * 54, 42, 18),
                        (s * 67, 54, 10),
                    ],
                    [9, 7, 4, 0.2],
                )
            k.cord("Goose", [(0, 68, 46), (0, 89, 44)], [11, 4])
            return
        if self.rank < 4 and uid != 35:
            return
        king = uid in KING
        alloy = "Onyx" if uid in (59, 54) else self.trim

        def band(a, y, d):
            return ((self.wide + 5 + d) * sin(a), y, (49 + d) * cos(a) - 3)

        if uid == 55:
            karth.high_crown(self, band)
            return
        tips = 12 if self.dwarf else 9
        if king or self.dwarf:
            rows = []
            for t in (0, 0.12, 0.8, 1):
                row = []
                for i in range(145):
                    a = tau * i / 144
                    wave = (0.5 + 0.5 * cos(tips * a)) ** (1.2 if self.dwarf else 4)
                    row.append(
                        band(a, 84 - t * (12 + wave * (34 if king else 7)), 1 + 5 * t)
                    )
                rows.append(row)
            k.surface(rows, alloy)
            if uid == 59:
                self.cinder_crown(band, tips)
            for row in (rows[0], rows[-1]):
                k.cord("Brass", row, 1.8)
        k.cord(
            alloy,
            [band(i * tau / 72, 80 + 3 * cos(i * tau / 72 * 6), 2) for i in range(73)],
            2.3,
        )
        for s in (-1, 1):
            if uid in (54, 58):
                k.cord(
                    alloy,
                    [
                        (38 * s, 78, 14),
                        (53 * s, 73, 11),
                        (64 * s, 61, 9),
                        (64 * s, 41, 12),
                    ],
                    [12, 10, 6, 0.2],
                    9,
                )
            elif uid == 38:
                for j in range(4):
                    k.cord(
                        "Iron",
                        [
                            (31 * s, 81, 35),
                            (47 * s, 71 + j * 3, 26),
                            (64 * s, 44 + j * 8, 5),
                        ],
                        [4, 6, 0.1],
                        7,
                    )
            else:
                for j in range(4):
                    a = (0.25 + j * 0.25) * s
                    k.cord(
                        alloy,
                        [
                            band(a, 80, 2),
                            band(a + 0.14 * s, 68, 5),
                            band(a + 0.27 * s, 56 + 2 * j, 9),
                        ],
                        [2.5, 3.6, 0.1],
                        6,
                    )
        if uid == 47:
            for i in range(14):
                a = tau * i / 14
                k.cord(
                    "Gold",
                    [(0, 66, 46), (22 * sin(a), 66 + 22 * cos(a), 48)],
                    [3, 0.08],
                )
        if uid in (38, 54):
            karth.lozenge(0, 75, 49, 10, self.jewel, "Iron")
            return
        k.jewel(0, 77, 49, 10 if king else 7, self.jewel)

    def build(self):
        k.collection = bpy.data.collections.new(self.name)
        bpy.context.scene.collection.children.link(k.collection)
        k.bones = {}
        k.groups = defaultdict(lambda: ([], [], []))
        self.body()
        self.face_mesh()
        self.hair_mesh()
        self.regalia()
        # Bake anatomy into both mesh coordinates and joint pivots. Never
        # put a nonuniform scale on a joint that will rotate in combat.
        width, body, head = {
            "Human": (1, 1, 1),
            "Elf": (0.94, 1, 1),
            "Dwarf": (1.08, 0.72, 1.15),
            "Goblin": (0.78, 0.68, 1.02),
            "Hobgoblin": (1.07, 1.035, 1.05),
        }[self.race]

        def transform(p, bone):
            x, y, z = k.offset_stance(p, bone)
            factor = head if bone == "Head" else width
            height = body if bone != "Head" else head
            if bone == "Head" and y > 164:
                height = body + (head - body) * 18 / (18 + y - 164)
            return (
                x * factor,
                840 - (840 - 164) * body + (y - 164) * height,
                z * factor
                + (
                    min(1, max(0, (y - 138) / 40)) * 9 * min(1, (z - 30) / 22)
                    if bone == "Head" and z > 30 and self.dwarf
                    else 0
                ),
            )

        k.fit_rig(transform)
        k.idx = 1  # Crowns are fitted here rather than to Edric's hairstyle.
        k.build_meshes()
        k.export(k.OUT / f"{self.id}.glb", k.collection.objects)
        # Bind the corresponding full painting in Blender for editing.
        image = bpy.data.images.load(
            str(k.BASE / "public" / self.sheet), check_existing=True
        )
        for key in (k.METAL, k.SKIN, k.CLOTH):
            mat = k.materials[key].copy()
            tree = mat.node_tree
            tex = tree.nodes.new("ShaderNodeTexImage")
            tex.image = image
            tree.links.new(
                tex.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"]
            )
            for obj in k.collection.objects:
                if obj.type == "MESH" and obj.active_material == k.materials[key]:
                    obj.active_material = mat
        print("Exported", self.name, self.id, flush=True)


if __name__ == "__main__":
    original = set(k.materials)
    for m in k.materials.values():
        m.use_fake_user = True
    roster = json.loads((k.BASE / "src/realms.json").read_text(encoding="utf-8-sig"))
    chosen = (
        set(map(int, sys.argv[sys.argv.index("--") + 1 :]))
        if "--" in sys.argv
        else set()
    )
    for realm, races in [
        ("Lethwyn", ("Elf",)),
        ("Karth", ("Dwarf",)),
        ("Cinderclan", ("Goblin", "Hobgoblin")),
    ]:
        group = [
            u
            for u in roster
            if u["race"] in races and (not chosen or u["id"] in chosen)
        ]
        if not group:
            continue
        for j, u in enumerate(group):
            Fitting(u).build()
            k.bones["Root"][0].location.x = (j - (len(group) - 1) / 2) * 1.33
        # A complete faction selection is sufficient to rebuild its scene.
        if len(group) == sum(u["race"] in races for u in roster):
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(
                filepath=str(k.WORK / (realm + ".blend")), compress=True
            )
        for obj in list(bpy.data.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        for collection in list(bpy.data.collections):
            bpy.data.collections.remove(collection)
        # Retain shared source materials for the next faction.
        for key in list(k.materials):
            if key not in original:
                del k.materials[key]
        bpy.ops.outliner.orphans_purge(do_recursive=True)
