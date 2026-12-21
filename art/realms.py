"""Blender workshop for Lethwyn, Karth Deep and the Cinderclan.
Run in background with -- followed by a list of IDs to preview a subset.
"""

import json, sys
from pathlib import Path
from math import sin, cos, pi, tau
from random import Random
from collections import defaultdict
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import knights as k
import karth
import lethwyn
import surfaces
import cinder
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
KING = {51, 55, 59}
GEMS = {
    **lethwyn.STONES,
    26: "2ef4a0",
    32: "43bcff",
    35: "3284d0",
    36: "ff4512",
    38: "2472a6",
    41: "3eb961",
    58: "ab56a7",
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
    plate_collar = False
    leaf_mantle = lethwyn.mantle
    rune_mantle = karth.mantle
    solar_mantle = cinder.mantle
    gathered_mantle = cinder.gathered
    leaf_shield = lethwyn.shield

    def __init__(self, unit):
        self.__dict__.update(unit)
        self.rng = Random(586 + self.id)
        self.plate_collar = self.id in TWO_HANDED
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
        if self.id == 44:
            self.wolf_hide = solid("WolfHide", "443735")
        if i in surfaces.FUR and self.id not in TWO_HANDED:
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
        if self.id in TWO_HANDED:
            karth.spaulders(self)
        if self.id in (35, 55):
            karth.royal_mantle(self)
        if self.elf:
            if self.leaf_collar:
                k.part = "Spine"
                lethwyn.collar(self)
            lethwyn.pauldrons(self)
        if self.id in (40, 42, 45, 48, 58, 59):
            cinder.shoulder(self)
        if self.id in (41, 43, 46, 47, 57):
            cinder.collar(self)

    def face_mesh(self):
        k.joint("Head", "Spine", (0, 164, 0))
        if self.elf:
            lethwyn.face(self)
            return
        if self.dwarf:
            karth.face(self)
            return
        cinder.face(self)

    def temple_braid(self, s):
        # The shorter left braid ends at the collar. Keep the woven runs
        # beside the neck until the path rolls over the shoulder plate.
        length = 137 if s == 1 else 116
        end = 84 + length

        def centre(y):
            z = np.interp(
                y,
                [84, 105, 126, 148, 166, 185, 210, 230],
                [13, 19, 20, 23, 48, 77, 95, 98],
            )
            x = np.interp(y, [84, 101, 138, 175, 215], [38, 41, 38, 44, 55])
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
                            (s * 21, 61, 6 + d),
                            (s * 31, 74, 10 + d),
                            (s * 36, 87, 15 + d),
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
        if self.id in (33, 37):
            hair[:, :, :3] *= np.array([0.78, 0.91, 0.96])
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
        if self.dwarf and self.female:
            karth.coiffure(self, base)
            return
        if self.id == 46:
            cinder.elder(self)
            return
        if self.style == "crest":
            self.war_crest()
        elif self.id in karth.BEARDS and self.style != "bald":
            karth.mane(self, base)
        elif self.style != "bald":

            def cap(a, t):
                q = t * (1.05 + 0.86 * (1 - cos(a)) + 0.07 * sin(6 * a))
                if self.id in (41, 47, 48, 57, 58, 59):
                    q -= 0.17 * t * max(0, cos(a))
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
            if self.style == "twin":
                for s in (-1, 1):
                    k.plait(
                        s * (w - 2),
                        94,
                        6,
                        177,
                        9,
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
        elif self.id in (40, 41, 45, 47, 48, 57, 58, 59):
            cinder.forelock(self)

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
        if self.dwarf and self.female:
            karth.coronet(self)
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
            cinder.skull(self)
            return
        if uid in (47, 58):
            cinder.diadem(self)
            return
        if uid == 48:
            return
        if self.rank < 4:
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
            if uid == 54:
                karth.horn(s)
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
        if uid in (38, 54):
            karth.lozenge(0, 75, 49, 10, self.jewel if uid == 38 else "Shadow", "Iron")
            if uid == 54:
                for s in (-1, 1):
                    k.cord(
                        "Iron",
                        [(s * 5, 72, 54), (s * 2, 76, 55), (s * 5, 79, 54)],
                        1,
                        5,
                    )
                k.cord("Iron", [(0, 67, 53), (0, 84, 54)], 0.86, 5)
            return
        if king:
            k.cord(
                "Onyx",
                [(0, 86, 51), (0, 72, 54), (0, 52, 55), (0, 28, 58)],
                [0.2, 8, 6, 0.1],
                6,
            )
            k.cord(
                "Brass",
                [(0, 84, 53), (0, 72, 62), (0, 53, 61), (0, 28, 58)],
                [0.16, 1.43, 1.03, 0.15],
            )
        else:
            k.jewel(0, 77, 49, 7, self.jewel)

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
            if self.elf and bone == "Head":
                return lethwyn.contour((x, y, z), self.female)
            if self.dwarf and self.female and bone == "Head":
                x *= 1 - 0.086 * min(1, max(0, (202 - y) / 43))
            if self.id in cinder.FACES and self.female and bone == "Head":
                x *= 1 - 0.081 * min(1, max(0, (198 - y) / 44))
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
