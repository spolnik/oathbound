"""Small, deterministic sRGB textures. U crosses the grain, V follows the guide."""

import numpy as np


def pigment(hex_code):
    return np.array([int(hex_code[i : i + 2], 16) / 255 for i in (0, 2, 4)])


def opaque(rgb):
    pixels = np.ones((320, 320, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 1)
    return pixels


HAIR = {
    0: "941327",
    1: "60331b",
    2: "392824",
    3: "976e45",
    4: "452c1d",
    5: "776c61",
    6: "24191c",
    8: "2a1d1b",
    9: "20191b",
    10: "503526",
    11: "c79656",
    12: "442d20",
    13: "68361f",
    17: "4c211a",
}
FUR = {2: "585252", 5: "574237", 10: "b4a08a", 13: "583e31"}


def fibres(index, pelt=False):
    rng = np.random.default_rng(977 + index)
    y, x = np.mgrid[:320, :320]
    t = y / 320
    # Bundles twist together, the fine fibres wander independently.
    u = x + 2.7 * np.sin(t * 7 + x * 0.033) + 1.2 * np.sin(t * 16 + x * 0.08)
    u += 0.45 * np.cos(23 * t + x * 0.17)
    strand = np.interp(u, np.arange(-8, 328), rng.normal(0, 0.27, 336))
    grain = 0.12 * np.cos(u * 0.35) + 0.085 * np.sin(u * 0.114 + 2 * t) + strand
    glint = np.exp(-(((t - 0.37 - 0.09 * np.sin(0.052 * x)) / 0.17) ** 2))
    if pelt:
        grain += 0.17 * np.sin(0.076 * u + 8 * t)
        if index == 10:  # Charcoal ermine tips
            grain -= 0.75 * np.clip((t - 0.57) * 4, 0, 1) * (np.cos(u * 0.057) > 0.45)
    tone = (0.89 + grain + 0.17 * glint) * (0.56 + 0.48 * np.sin(t * 2.15) ** 0.6)
    rgb = tone[..., None] * pigment((FUR if pelt else HAIR)[index])
    rgb += np.maximum(grain + 0.47 * glint - 0.24, 0)[..., None] * pigment("38271f")
    # Four combs share one image. Preserve fine stray hairs with a
    # coverage channel rather than baking black onto transparent edges.
    lane = (x % 80 - 39.5) / 39.5
    thread = (u - x) / 40
    edge = np.abs(lane + thread)
    tip = np.clip((t - 0.58) * 2.4, 0, 1)
    density = 1.1 - 0.55 * tip - 0.34 * edge**2
    coverage = np.clip(
        (density - edge + 0.22 * np.sin(u * 1.41 + 4 * t) + 0.18 * strand) * 6 + 0.5,
        0,
        1,
    )
    coverage *= np.clip((1 - np.abs(lane)) * 8, 0, 1)
    rgb *= (0.91 + 0.14 * np.sin(x // 80 * 2.7))[..., None]
    if pelt:
        # Split the ends of the broad undercoat so the shorter layer
        # blends with the scattered fine hairs at the collar.
        coverage *= np.clip(
            (1.05 - t + 0.12 * np.cos(u * 0.71) + strand * 0.24) * 5, 0, 1
        )
        rgb *= (0.84 + 0.13 * np.cos(0.071 * u + t * 4) + 0.12 * t)[..., None]
    if not pelt and index == 5:
        # Salt and pepper strands emerge from a shaded grey root.
        frost = np.clip(0.5 + 0.41 * np.cos(0.35 * u) + strand, 0, 1)
        rgb *= (0.53 + 0.38 * np.clip(3 * t, 0, 1))[..., None]
        rgb += (frost * np.clip(3 * t, 0, 1))[..., None] * pigment("302e2a")
    if not pelt and index in (3, 9, 17):
        # Four independently coloured locks. Keep dark roots on the
        # blonde waves and let warm strands catch fire at Flamus's temples.
        bands = x // 80
        if index == 17:
            tint = np.array([0.87, 1.38, 1.03, 1.26])[bands]
            flare = np.clip((t - 0.44) * 2.1, 0, 1) ** 2 * np.clip(0.47 + grain, 0, 1)
            rgb = rgb * tint[..., None] + flare[..., None] * pigment("e15d15")
        else:
            strength = 1.0 if index == 3 else 0.7
            tint = np.array([0.73, 1.06, 1.17, 0.81])[bands]
            taper = 0.76 + 0.28 * np.clip((t + 0.02) * 3, 0, 1)
            rgb *= (1 + strength * (taper * tint - 1))[..., None]
            rgb += (glint * np.maximum(0, 0.67 + grain))[..., None] * pigment(
                "211d15" if index == 3 else "0e0706"
            )
    rgba = opaque(rgb)
    rgba[..., 3] = coverage
    return rgba


def battle_wear(pixels, seed):
    """Hammer marks, oxidation, fine scratches and narrow ridges of exposed metal."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[:320, :320]
    rgb = pixels[:, :, :3].copy()
    # Correlated marks at three different scales. Roughness follows the same
    # grain as the diffuse pigment, to pick out contrast in grazing light.
    patina = np.zeros_like(x, dtype=float)
    for period, intensity in ((3, 0.06), (11, 0.082), (32, 0.11)):
        noise = rng.normal(0, intensity, (2 + 320 // period, 2 + 320 // period))
        u = x // period
        v = y // period
        a = (x % period) / period
        b = (y % period) / period
        patina += ((1 - a) * noise[v, u] + a * noise[v, u + 1]) * (1 - b) + (
            (1 - a) * noise[v + 1, u] + a * noise[v + 1, u + 1]
        ) * b
    cuts = np.zeros_like(patina)
    for _ in range(82):
        cx, cy = rng.uniform(0, 320, 2)
        angle = rng.uniform(-1.5, 1.5)
        length = rng.uniform(3.2, 28)
        a, b = np.cos(angle), np.sin(angle)
        d = (x - cx) * a + (y - cy) * b
        h = (x - cx) * b - (y - cy) * a + 0.001 * d * d
        cuts += np.exp(-((d / length) ** 4) - (h / 0.61) ** 2) * rng.uniform(0.13, 0.66)
    iron = pigment("998675")
    # Keep the gold inlay warmer than the underlying blackened steel.
    soot = np.clip(0.19 + patina * 0.39, 0, 0.46)
    rgb = rgb * (1 - soot[..., None]) + 0.06 * rgb.mean(axis=2, keepdims=True)
    pits = np.clip((rng.normal(size=x.shape) - 1.5) * 0.46, 0, 1)
    rgb *= (0.93 + patina - 0.42 * pits - 0.58 * np.roll(cuts, 1, axis=0))[..., None]
    return opaque(
        rgb
        + (iron - rgb)
        * np.clip(cuts + 0.34 * np.roll(pits, 1, axis=0), 0, 1)[..., None]
    )


def damascene(index):
    """Etched vines and stippled borders. Repeat around the gorget."""
    y, x = np.mgrid[:320, :320]
    rng = np.random.default_rng(520 + index)
    u = x * np.pi / 80
    v = (y - 160) / 160
    enamel = [
        "6c6766",
        "808580",
        "484755",
        "b0a191",
        "634139",
        "666266",
        "386263",
        "484650",
        "801c24",
        "972531",
        "856044",
        "dfd2b4",
        "534339",
        "5c5044",
        "353440",
        "3b3436",
        None,
        "392629",
        "372038",
    ][index]
    metal = pigment(enamel)
    gold = pigment("b1a69a" if index in (0, 2, 4, 5, 7, 12, 13, 14, 15) else "ecb968")
    grain = rng.normal(0, 0.081, x.shape) + rng.normal(0, 0.024, (320, 1))
    grain += 0.047 * np.cos(x * 0.09 + np.sin(0.12 * y)) + 0.048 * np.sin(
        0.056 * y + 0.035 * x
    )
    # Double borders and punched diamonds with bifurcating stems.
    edge = np.abs(v)
    vine = 0.31 * np.sin(u)
    lines = np.minimum(np.abs(edge - 0.81) - 0.034, np.abs(edge - 0.71) - 0.012)
    lines = np.minimum(lines, np.abs(v - vine) - 0.026)
    lines = np.minimum(
        lines,
        np.abs(np.abs(v - 0.43 * np.sin(u)) + 0.38 * np.abs(np.cos(u)) - 0.17) - 0.026,
    )
    lines = np.minimum(
        lines,
        np.abs(np.abs(v + 0.22 * np.sin(u)) + 0.67 * np.abs(np.cos(u)) - 0.32) - 0.022,
    )
    lines = np.minimum(
        lines, np.abs(v + 0.28 * np.sin(u)) + 0.62 * np.abs(np.cos(u)) - 0.083
    )
    lines = np.minimum(
        lines, np.hypot((edge - 0.92) * 1.8, 0.4 * np.sin(8 * u)) - 0.073
    )
    height = np.clip(0.5 - 14 * lines, 0, 1)
    field = metal + (gold - metal) * height[..., None]
    shade = 0.92 + 0.12 * np.sin(v * 4) - 0.33 * edge**5 + grain
    shade += 2.2 * (np.roll(height, 2, axis=0) - height) + 0.85 * (
        np.roll(height, 1, axis=1) - height
    )
    shade -= 0.3 * np.exp(-(((lines - 0.04) / 0.028) ** 2))
    return opaque(field * shade[..., None])


def steel(index):
    """Cold rolled plate with hammer marks, pitting and glancing cuts."""
    y, x = np.mgrid[:320, :320]
    rng = np.random.default_rng(855 + index)
    color = pigment(
        {0: "52494a", 7: "39353c", 14: "332f33", 11: "beb6a9", 15: "51474a"}.get(
            index, "938d86"
        )
    )
    grain = rng.normal(0.93, 0.07, x.shape) + rng.normal(0, 0.016, (320, 1))
    for scale, depth in [(100, 0.046), (37, 0.031), (8, 0.022), (3, 0.014)]:
        for i in range(7):
            a = rng.uniform(0, 6.28)
            grain += depth * np.sin((x * np.cos(a) + y * np.sin(a)) / scale + a)
    for i in range(133):
        px, py = rng.uniform(0, 320, 2)
        angle = rng.normal(0.62, 0.85)
        s, c = np.sin(angle), np.cos(angle)
        d = (x - px) * c + (y - py) * s
        run = (y - py) * c - (x - px) * s
        weight = np.maximum(0, 1 - np.abs(run) / rng.uniform(1, 34))
        grain += weight * (
            0.4 * np.maximum(0, 1 - np.abs(d + 1)) - 0.5 * np.maximum(0, 1 - np.abs(d))
        )
    pits = rng.random(x.shape) < 0.013
    grain += 0.29 * np.roll(pits, 1, axis=0) - 0.36 * pits
    if index in (0, 7, 14):
        # Break up the milled finish with irregular patches of oxidation.
        rust = np.zeros_like(grain)
        for scale in (17, 7, 3, 1.5):
            for phase in rng.uniform(0, 6.28, 4):
                rust += np.sin((x * np.sin(phase) + y * np.cos(phase)) / scale + phase)
        patina = np.clip((rust - 1.2) / 7, 0, 1)
        tint = [0.83, 0.39, 0.19] if index == 0 else [0.44, 0.39, 0.42]
        color = color * (1 - patina[..., None] * (1 - np.array(tint)))
        grain += 0.10 * rust / 2.8
    return opaque(grain[..., None] * color)


def flax():
    """A patched hood made from two panels of waxed flax."""
    rng = np.random.default_rng(1288)
    y, x = np.mgrid[:320, :320]
    warp = x + 0.86 * np.sin(0.07 * y + 0.04 * x)
    weft = y + 0.74 * np.sin(0.056 * x + 0.02 * y)
    weave = 0.109 * np.cos(warp * 2.7) * np.sin(weft * 2.36)
    worn = (
        np.sin(x * 0.071 + y * 0.18)
        + np.sin(y * 0.037 + x * 0.16)
        + np.sin(x * 0.59 + y * 0.31)
    ) / 3
    grain = weave + rng.normal(0, 0.134, x.shape) + 0.12 * worn
    edge = np.minimum(x, 319 - x)
    # Pin holes and irregular stains fade toward the original leather.
    for j in range(72):
        px = rng.uniform(0, 320)
        py = rng.uniform(0, 320)
        r = rng.uniform(1, 21)
        grain += rng.uniform(-0.24, 0.15) * np.exp(
            -(((warp - px) / r) ** 2 + ((weft - py) / r) ** 2)
        )
    grain += 0.18 * np.exp(-(((edge - 4) / 3) ** 2)) - 0.14 * np.exp(
        -(((edge - 8) / 1.8) ** 2)
    )
    grain -= 0.16 * np.exp(-(((x - 160) / 5) ** 2))
    # Offset twill patch near the left temple.
    a = warp + 0.27 * y - 125
    b = weft - 0.27 * x - 145
    seam = np.maximum(abs(a) - 18, abs(b) - 26)
    grain -= 0.19 * (seam < 0) + 0.33 * (np.abs(seam) < 1.2)
    grain += 0.42 * (np.abs(seam + 2) < 1.28) * (np.sin((x + y) * 1.41) > 0)
    return opaque((0.91 + grain)[..., None] * pigment("684838"))


def pauldron(index):
    """Etch the house motif in one continuous field across a shoulder."""
    grounds = [
        "757071",
        "747374",
        "495061",
        "bfb7a8",
        None,
        "61544c",
        "806047",
        "444047",
        "827874",
        "812229",
        "926a37",
        "c0b9a6",
        "635855",
        "554436",
        "37323b",
        "443b41",
        None,
        "35292c",
        "302738",
    ]
    base = pigment(grounds[index])
    metal = pigment("b8a99a" if index in (0, 2, 5, 7, 12, 13, 14, 15) else "e5b266")
    pits = steel(index)[:, :, :3].mean(axis=2)
    pits = pits - pits.mean()
    y, x = np.mgrid[:320, :320] / 319
    u = 2 * x - 1
    v = 2 * y - 1
    # The radial flutes and feathered points meet a double rolled border.
    rays = {
        0: 6,
        1: 3,
        2: 4,
        3: 8,
        5: 4,
        6: 7,
        7: 3,
        8: 5,
        9: 5,
        10: 6,
        11: 8,
        12: 3,
        13: 4,
        14: 3,
        15: 3,
        17: 7,
        18: 4,
    }
    angle = np.arctan2(u, v) * rays[index]
    radius = np.hypot(u, v)
    petal = 0.21 + 0.28 * (0.5 + 0.5 * np.cos(angle)) ** 2.5
    lines = np.minimum(np.abs(radius - 0.21) - 0.014, np.abs(radius - 0.54) - 0.012)
    lines = np.minimum(lines, np.abs(radius - petal) - 0.015)
    if index in (12, 13, 14, 15):
        lines = np.abs(radius - 0.28) - 0.014
    scallops = np.cos(6 * np.pi * x)
    border = np.minimum(np.abs(y - 0.951) - 0.009, np.abs(y - 0.906) - 0.004)
    border = np.minimum(border, abs(y - 0.902 + 0.07 * scallops**2) - 0.009)
    lines = np.minimum(lines, border)
    vine = np.clip((0.006 - lines) * 74, 0, 1)
    shade = 0.92 + 0.13 * np.sin(7 * x + 1.3 * y) + 0.09 * np.cos(17 * x + 1.6 * y)
    shade += 0.24 * np.clip((y - 0.24) * 2, 0, 1) - 0.37 * np.exp(
        -(((y - 0.815) / 0.083) ** 2)
    )
    shade += pits * 1.35 + 0.042 * np.cos(14 * np.pi * x) * np.sin(2 * np.pi * y)
    shade += 0.47 * (np.roll(vine, 2, axis=0) - vine) + 0.29 * (
        np.roll(vine, 2, axis=1) - vine
    )
    return opaque((base + (metal - base) * vine[..., None]) * shade[..., None])


def cuirass(index):
    """Raised filigree on a ridged breastplate, or quilted hide for scouts."""
    base = pigment(
        [
            "81787a",
            "626668",
            "3c404b",
            "b49862",
            "70452b",
            "605550",
            "825733",
            "383543",
            "7b716b",
            "872129",
            "9c682e",
            "c0b89f",
            "4b3328",
            "593c2d",
            "39333a",
            "40343d",
            None,
            "422826",
            "322236",
        ][index]
    )
    trim = pigment("bba99e" if index in (2, 5, 7, 12, 13, 14) else "deab62")
    if index in (15, 17):
        trim = pigment("e16a2a")
    rng = np.random.default_rng(index + 310)
    y, x = np.mgrid[:320, :320] / 319
    u, v = 2 * x - 1, 2 * y - 0.84
    d = abs(u)
    # Curved stops frame the armpits and the flared waist.
    stop = d - 0.79 + 0.13 * np.cos(4 * v)
    edge = v - 0.34 + 0.38 * d**1.6
    marks = np.minimum(abs(stop) - 0.015, abs(stop + 0.052) - 0.005)
    marks = np.minimum(marks, abs(edge) - 0.012)
    wear = steel(index)[:, :, 0]
    shade = 0.92 + 1.43 * (wear - wear.mean()) + 0.16 * np.cos(4 * u)
    shade += 0.08 * np.cos(15 * u + v) - 0.27 * np.exp(-(((edge - 0.05) / 0.07) ** 2))
    if index in (4, 12, 13):
        quilt = abs(np.cos((v + u) * 10) * np.cos((v - u) * 10))
        shade += 0.24 * quilt - 0.23 * np.exp(-((quilt * 10) ** 2))
        marks = np.minimum(
            marks, np.hypot(abs(stop + 0.10), 0.065 * np.sin(29 * v)) - 0.013
        )
    elif index == 15:
        # Only the Dread King's open plate has no painted emblem.
        angle = np.arctan2(u, v)
        r = np.hypot(u, v)
        ray = (0.5 + 0.5 * np.cos(4 * angle)) ** 4
        petal = 0.085 + (0.28 + 0.083 * np.cos(angle * 2)) * ray
        marks = np.minimum(marks, abs(r - petal) - 0.013)
        marks = np.minimum(marks, abs(r - 0.71 * petal) - 0.006)
        marks = np.minimum(marks, abs(r - 0.11) - 0.013)
        marks = np.minimum(marks, abs(r - 0.058) - 0.027)
        marks = np.minimum(marks, abs(r - 0.38) - 0.008)
        marks = np.minimum(marks, np.hypot(r - 0.424, 0.12 * np.sin(angle * 4)) - 0.021)
        shade += 0.076 * np.cos(16 * angle) * np.maximum(0, 1.0 - 1.6 * r)
    else:
        # Narrow chased leaf border between the rolled edges.
        vine = stop + 0.116 + 0.035 * np.sin(28 * v)
        marks = np.minimum(marks, abs(vine) - 0.005)
        marks = np.minimum(marks, np.hypot(vine + 0.04, 0.08 * np.cos(28 * v)) - 0.015)
    relief = np.clip(0.5 - 139 * marks, 0, 1)
    shade += 0.61 * (np.roll(relief, 2, axis=0) - relief) - 0.23 * np.exp(
        -(((marks - 0.021) / 0.011) ** 2)
    )
    shade += rng.normal(0, 0.044, x.shape)
    return opaque((base + (trim - base) * relief[..., None]) * shade[..., None])


def iris(index):
    """Both eyes in one map. The same light reflects in each cornea."""
    y, x = np.mgrid[:320, :320]
    dx = (x % 160 - 79.5) * 14 / 159
    dy = (y - 159.5) * 28 / 319
    side = np.where(x < 160, -1, 1)
    r = np.hypot(dx + 0.12 * side, dy + 0.33)
    a = np.arctan2(dy + 0.33, dx + 0.12 * side)
    field = pigment(
        {
            1: "6e876a",
            2: "8894a0",
            3: "749297",
            4: "6b8c80",
            5: "7f9ca8",
            6: "a7653c",
            8: "9e6235",
            9: "84502f",
            10: "987350",
            12: "827961",
            13: "a66c3e",
            17: "ff9a19",
            18: "99f722",
        }[index]
    )
    spoke = (
        0.12 * np.sin(46 * a + r)
        + 0.085 * np.sin(67 * a - 2 * r)
        + 0.067 * np.cos(112 * a)
    )
    shade = 0.76 + spoke + 0.23 * np.sin(5.3 * r)
    pigment_ring = shade[..., None] * field
    pigment_ring += np.exp(-(((r - 1.42) / 0.38) ** 2))[..., None] * pigment("4c2b0f")
    # Dilated pupils in the dim hall. Preserve a narrow limbal ring
    # and keep the upper third of the globe in the brow's shadow.
    edge = np.clip((2.73 - r) * 3.8, 0, 1) * np.clip((r - 1.48) * 5, 0, 1)
    dark = pigment("160e0b")
    disk = dark + (pigment_ring - dark) * edge[..., None]
    if index in (17, 18):
        disk = field + np.exp(-((r / 1.53) ** 2))[..., None] * pigment("ffe375")
    sclera = (0.56 - 0.24 * (dx / 7) ** 2)[..., None] * pigment("d8c3b4")
    rgb = sclera + (disk - sclera) * np.clip((2.94 - r) * 6, 0, 1)[..., None]
    # Cast shadow under upper lid. Narrow dark rim and the lower tear line.
    upper = 2.45 * (1 - (dx / 7) ** 2)
    height = dy + 0.07 * side * dx
    shade = 0.46 + 0.54 * np.clip((height + upper) / 2.5, 0, 1)
    shade *= np.clip((height + upper - 0.18) * 1.6, 0.12, 1)
    shade *= np.clip((upper * 0.83 - height) * 2, 0.19, 1)
    if index not in (17, 18):
        # The iris and sclera share the same socket occlusion. A glint
        # on the surface of the cornea stays bright even on dark eyes.
        shade *= 0.57 + 0.36 * np.clip((height + 0.72) / 2.5, 0, 1)
        if index in (2, 5, 10, 12, 13):
            shade *= 0.78
    glint = np.exp(-((dx + 0.89) ** 2 + (dy + 0.82) ** 2) / 0.19)
    glint += 0.44 * np.exp(-((dx - 1.18) ** 2 + (dy - 0.55) ** 2) / 0.093)
    return opaque(rgb * shade[..., None] + glint[..., None] * pigment("fff9e6"))


def harness(index):
    """Distressed metal or hide. U follows a curved plate, V runs down a limb."""
    ground = pigment(
        [
            "75685a",
            "6e6561",
            "545459",
            "bc9c69",
            "432c20",
            "5c504a",
            "9f7441",
            "454150",
            "7f6d5e",
            "722529",
            "65411e",
            "91877a",
            "472e24",
            "603f2c",
            "39343b",
            "3e3439",
            None,
            "382523",
            "6c4838",
        ][index]
    )
    border = pigment("998878" if index in (2, 7, 12, 13, 14, 15) else "e3af67")
    if index in (4, 12, 13):
        border = pigment("896142")
    noise = steel(index)[:, :, 0]
    y, x = np.mgrid[:320, :320] / 319
    u = 2 * x - 1
    shade = 0.95 + 1.65 * (noise - noise.mean()) + 0.062 * np.sin(u * 19 + 1.4 * y)
    # Burnished central flute and small opposed chevrons at the cuff.
    shade += 0.12 * np.cos(5.2 * u) - 0.14 * np.sin(7.5 * y + u)
    shade += 0.15 * np.exp(-((u / 0.078) ** 2))
    if index in (4, 12, 13):
        shade += 0.074 * np.sin(y * 106 + np.cos(u * 6)) + 0.06 * np.sin(x * 531)
        # Scraped edges and irregular ankle creases in old hide.
        rng = np.random.default_rng(index + 662)
        for k in range(13):
            turn = rng.uniform(-0.15, 0.15)
            scratch = y - rng.uniform(0.13, 0.91) - turn * u - 0.013 * np.sin(7 * u + k)
            shade += np.exp(-(((scratch + 0.009) / 0.006) ** 2)) * 0.19
            shade -= np.exp(-((scratch / 0.009) ** 2)) * 0.33
        shade += rng.normal(0, 0.092, shade.shape)
    crease = np.minimum(abs(y - 0.113), abs(y - 0.895))
    lines = np.minimum(abs(crease - 0.035) - 0.011, crease - 0.006)
    bevel = abs(abs(u) - 0.63 + 0.18 * np.sin(y * np.pi))
    lines = np.minimum(lines, bevel - 0.006)
    decor = 0.16 + 0.25 * np.maximum(0, 0.44 - abs(u))
    lines = np.minimum(lines, abs(y - decor) - 0.011)
    lines = np.minimum(lines, np.hypot(u * 1.1, y - 0.207) - 0.032)
    lines = np.minimum(lines, np.hypot(bevel, y - 0.813) - 0.024)
    relief = np.clip(0.5 - 130 * lines, 0, 1)
    shade += 0.68 * (np.roll(relief, 2, axis=0) - relief)
    shade -= 0.34 * np.exp(-(((lines - 0.012) / 0.01) ** 2))
    return opaque((ground + (border - ground) * relief[..., None]) * shade[..., None])


def standard(index):
    """Stitched charges in cloak space. Points use the centre of the back
    as the origin and positive Y toward the hem. Reflect each half at X=0.
    """
    y, x = np.mgrid[0:1:768j, 0:1:512j]
    result = np.zeros_like(x)
    u = abs(x - 0.5) * 500
    v = (y - 0.395) * 775

    def line(*points, w=2):
        # Rasterize short segments only within their local bounding box.
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            dx, dy = x1 - x0, y1 - y0
            den = max(1e-6, dx * dx + dy * dy)
            top = max(0, int((min(y0, y1) - w) * 0.99 + 300))
            bottom = min(768, int((max(y0, y1) + w) * 0.99 + 311))
            left = max(0, int((min(x0, x1) - w) * 1.024) - 3)
            right = min(256, int((max(x0, x1) + w) * 1.024) + 4)
            sl = np.s_[top:bottom, 256 + left : 256 + right]
            a, b = u[sl] - x0, v[sl] - y0
            t = np.clip((a * dx + b * dy) / den, 0, 1)
            dist = np.hypot(a - t * dx, b - t * dy)
            result[sl] = np.maximum(result[sl], np.clip(w + 0.5 - dist, 0, 1))

    def diamond(cx, cy, w, h, stroke=2):
        line(
            (cx, cy - h),
            (cx + w, cy),
            (cx, cy + h),
            (cx - w, cy),
            (cx, cy - h),
            w=stroke,
        )

    def circle(cx, cy, r, stroke=1.6):
        line(
            *[
                (cx + r * np.cos(a), cy + r * np.sin(a))
                for a in np.linspace(0, 2 * np.pi, 57)
            ],
            w=stroke
        )

    def wings(n, spread):
        # Long primary feathers and shorter, swept coverts.
        for j in range(n):
            start = 11 + j * 6
            h = -32 + j * 9
            tip = spread - 6 * j
            line(
                (start, h),
                (tip * 0.68, h - 23 + j),
                (tip, h - 58 + j * 4),
                (tip - 8, h - 31 + j * 4),
                (tip * 0.7, h - 14 + j),
                (start + 6, h + 9),
                w=2.2,
            )
            line((start + 2, h + 4), (tip * 0.65, h - 17 + j), w=1)

    def arrow(h):
        line((0, -h), (18, -h + 38), (0, -h + 27), (0, h), w=2.8)
        line((0, -h + 7), (8, -h + 28), (0, -h + 20), w=2)
        for j in range(4):
            q = h - 11 * j
            line((0, q), (17, q - 13), (17, q - 20), w=2.3)

    def crown(top):
        line(
            (0, top - 13),
            (13, top + 14),
            (32, top - 2),
            (33, top + 21),
            (60, top + 3),
            (48, top + 40),
            (0, top + 40),
            w=3,
        )
        line((0, top + 49), (46, top + 49), w=1.7)
        diamond(16, top + 30, 4, 6, 2.1)
        diamond(0, top - 14, 6, 10, 2.7)
        diamond(61, top + 2, 4, 6)

    if index in (1, 4, 9, 12, 17):
        arrow(99 if index != 12 else 76)
        if index == 17:
            wings(6, 119)
            for i in range(3):
                x0 = 22 + i * 14
                line(
                    (x0, 63 + i * 9),
                    (x0 + 16, 27 + i * 8),
                    (x0 + 8, 45 + i * 7),
                    (x0, 28 + i * 7),
                    (x0, 63 + i * 9),
                )
        elif index == 1:
            # Rowan's branching antlers.
            line((7, 49), (39, 25), (77, 2), (96, -42), (89, -80), w=3)
            for j in range(3):
                line(
                    (42 + j * 18, 24 - j * 13),
                    (36 + 17 * j, -12 - j * 14),
                    (41 + 18 * j, -36 - j * 15),
                    w=2.4,
                )
            line((92, -36), (113, -59), (111, -85), w=2)
        else:
            line((0, 48), (42, 39), (69, 7), (99, -25), (116, -24), w=3)
            line((0, -8), (83, -8), (115, -24), w=1.4)
            if index == 9:
                for j in range(5):
                    a = j * np.pi / 2.5
                    circle(51 + 14 * np.cos(a), -42 + 14 * np.sin(a), 10)
                circle(51, -42, 6, 2.8)
            elif index == 4:
                line(
                    (22, -27),
                    (22, -57),
                    (34, -56),
                    (34, -68),
                    (47, -68),
                    (47, -56),
                    (60, -56),
                    (60, -27),
                    (22, -27),
                )
            else:
                for j in range(4):
                    line((31 + j * 9, 13), (37 + j * 9, 24), w=1.4)
    elif index in (0, 5, 8, 10):
        if index == 10:
            crown(-76)
        else:
            line((0, -60), (35, -49), (64, -59), (55, 12), (37, 46), (0, 70), w=3)
            line((0, -50), (34, -40), (54, -48), (46, 12), (31, 39), (0, 59), w=1.2)
        if index == 5:
            circle(0, 0, 30, 3)
            diamond(0, 0, 16, 24)
            circle(0, 0, 6, 3)
        elif index == 8:
            line((0, -32), (22, -36), (39, -27), (30, 2), (33, 19), (0, 42), w=2.4)
            line((0, -20), (26, -14), (9, -9), (6, 2), (0, 6))
            line((0, 12), (15, 4), (22, 12), (13, 19), (0, 16))
        else:
            line((0, 86), (8, 58), (8, -6), (0, -6), w=2.8)
            line((0, -8), (22, -8), (35, -14), (30, 0), (10, 0), w=2.6)
            if index == 0:
                line((0, -37), (0, -12), w=4)
                circle(0, -32, 7)
            else:
                for j in range(5):
                    line((30, 72 - j * 11), (50, 56 - j * 11), (55, 35 - j * 11), w=2)
    elif index in (3, 6, 11, 18):
        if index == 11:
            wings(6, 112)
        if index == 18:
            # An open eye within the Veilbinder's interlaced diamonds.
            line((0, -24), (28, -17), (60, 0), (35, 18), (0, 25), w=3)
            circle(0, 0, 17, 3)
            diamond(0, 0, 4, 14)
            diamond(0, 0, 98, 93)
            diamond(0, 0, 59, 101)
        else:
            n = {3: 8, 6: 12, 11: 4}[index]
            circle(0, 0, 19, 3)
            diamond(0, 0, 9, 15)
            for j in range(n // 2 + 1):
                a = j * 2 * np.pi / n
                length = 96 if j % 2 == 0 else 69
                if index == 11 and j == 1:
                    length = 51

                def ray(r, d=0):
                    return (
                        r * np.sin(a) + d * np.cos(a),
                        r * np.cos(a) - d * np.sin(a),
                    )

                line(ray(24), ray(36, 9), ray(length), ray(36, -9), ray(24), w=2.4)
                line(ray(27), ray(length * 0.7), w=1.4)
            if index == 6:
                circle(0, 0, 55)
                circle(0, 0, 61)
    elif index in (2, 7, 13):
        if index == 7:
            wings(6, 114)
            line((0, -44), (14, -22), (5, 30), (0, 59), w=3)
            line((4, 4), (38, 37), (31, 72), (10, 31), w=2)
        if index == 2:
            line(
                (0, -62),
                (40, -51),
                (79, -80),
                (66, -16),
                (83, 27),
                (57, 20),
                (46, 53),
                (26, 41),
                (0, 80),
                w=3,
            )
            line(
                (0, 47),
                (22, 50),
                (20, 19),
                (34, -8),
                (48, -13),
                (33, -23),
                (14, -5),
                (9, 18),
                (0, 21),
                w=2.4,
            )
            line((0, 33), (15, 29), (0, 41), w=3)
            line((20, -7), (58, -36), (43, -8), (29, -5), w=2.8)
        if index == 13:
            line((0, -79), (0, 29), (79, 22), (55, -46), (0, -61), w=3)
            line((0, 45), (66, 41), (101, 21), (81, 61), (0, 74), w=3.5)
            for j in range(3):
                circle(16 + j * 22, 58 - j * 2, 5)
    else:
        crown(-88)
        line((0, -25), (29, -20), (47, 7), (41, 43), (26, 49), (21, 68), (0, 75), w=3)
        line((6, 12), (37, 1), (32, 25), (11, 28), (6, 12), w=3)
        line((0, 30), (7, 45), (0, 41))
        for j in (5, 13):
            line((j, 54), (j, 69), w=2)
    # Heraldic field, lower point, leaf sprays, and stitched borders.
    if index not in (4, 12, 15):
        for j in range(9):
            a = 0.25 + j * 0.117
            px, py = 124 * np.cos(a), 122 * np.sin(a)

            def leaf(r, d):
                return px - r * np.sin(a) + d * np.cos(a), py + r * np.cos(
                    a
                ) + d * np.sin(a)

            line(leaf(-9, 0), leaf(6, 0), leaf(15, 9), leaf(5, 6), leaf(1, 0), w=1.6)
            line(leaf(-5, 0), leaf(2, -8), leaf(9, -9), w=1.6)
        diamond(0, 126, 7, 12, 2.2)
        line((0, 140), (0, 214), w=1)
        diamond(0, 169, 6, 16)
        diamond(0, 219, 3, 7, 1.5)
    result[:, :256] = result[:, :255:-1]
    return result


def cowl(index):
    """Velvet and thread for Malrec, weathered black linen for the King."""
    rng = np.random.default_rng(744 + index)
    y, x = np.mgrid[:320, :320]
    t = y / 320
    u = (x - 159.5) / 160
    d = abs(u)
    nap = rng.normal(0, 0.102, x.shape) + 0.089 * np.sin(1.71 * y + 0.24 * x) * np.sin(
        2.2 * x
    )
    grain = (
        0.89 + nap + 0.114 * np.sin(45 * u + 3 * t) + 0.088 * np.sin(12 * t - 18 * u)
    )
    if index == 15:
        # Fraying, faded crease lines and scattered embers near the torn edge.
        grain += 0.19 * np.sin(74 * u + 5 * t) * t
        rgb = grain[..., None] * pigment("322828")
        for _ in range(75):
            a, b = rng.uniform(-1, 1), rng.uniform(0.22, 1)
            crease = u - a + 0.036 * np.sin(10 * (t - b))
            scuff = np.exp(-((crease / 0.006) ** 2) - ((t - b) / 0.059) ** 2)
            rgb += scuff[..., None] * pigment("1f1712")
        soot = np.maximum(t - 0.52, 0) * rng.uniform(0, 1, x.shape) ** 45
        rgb += soot[..., None] * pigment("bc3d10")
        return opaque(rgb)
    rgb = grain[..., None] * pigment("421f4b")
    # A pointed trellis frames the back seam. The smaller diamonds are
    # carved out of the gold line to leave isolated lozenges at the joins.
    ox = d * 160
    h = np.abs((y + 6) % 54 - 27)
    border = np.abs(ox - 139)
    motif = np.abs(border - 9 * h / 27)
    rear = np.abs(ox - 14 * h / 27)
    seam = np.minimum.reduce(
        [abs(border - 11), abs(border - 13.6), abs(ox - 18), abs(ox - 21)]
    )
    stitch = np.minimum(motif, np.minimum(rear, seam))
    thread = np.clip(1.41 - stitch, 0, 1) * np.clip((t - 0.05) * 6, 0, 1)
    thread *= np.clip(0.77 + nap + 0.15 * np.sin(y * 2.7), 0, 1)
    rgb += thread[..., None] * pigment("bb8940")
    damask = (
        np.cos(61 * u + 4 * np.sin(y * 0.15)) * np.cos(y * 0.137 - 1.6 * np.cos(41 * u))
    ) ** 4
    rgb += damask[..., None] * pigment("200f14")
    return opaque(rgb)


def bone(teeth=False):
    """Weathered ivory with fine pores, stains and short hairline fractures."""
    rng = np.random.default_rng(411)
    y, x = np.mgrid[:320, :320]
    stain = rng.normal(0.74, 0.102, x.shape)
    for size, amount in [(2.1, 0.017), (7, 0.043), (16, 0.047), (36, 0.06)]:
        for i in range(5):
            phi = rng.uniform(-np.pi, np.pi)
            stain += amount * np.sin((x * np.cos(phi) + y * np.sin(phi)) / size + phi)
    if teeth:
        stain -= 0.44 * np.exp(-y / 55)
        stain -= 0.14 * np.abs(np.sin(x * np.pi / 320)) ** 9
        return opaque(stain[..., None] * pigment("b79b83"))
    for i in range(48):
        start = rng.uniform(-8, 318)
        v = rng.uniform(-15, 300)
        end = v + rng.uniform(14, 86)
        path = (
            x
            - start
            - (y - v) * rng.uniform(-1.3, 1.3)
            + 2.8 * np.sin(0.29 * y + i)
            + 0.98 * np.sin(0.67 * y + i)
        )
        stain -= (
            np.maximum(0, (1 - abs(path) * 0.89))
            * np.maximum(0, 1 - abs(y - (v + end) / 2) * 2 / (end - v))
            * 0.51
        )
    # Porous patches remain visible even after mip filtering.
    pits = np.sin(0.23 * x + 0.81 * np.sin(0.39 * y)) + np.sin(
        0.26 * y + 0.7 * np.cos(0.27 * x)
    )
    stain -= 0.42 * np.maximum(0, pits - 1.2)
    stain -= 0.3 * np.exp(-((np.minimum(x, 319 - x) / 43) ** 2))
    return opaque(stain[..., None] * pigment("917866"))
