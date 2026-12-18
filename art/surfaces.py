"""Small, deterministic sRGB textures. U crosses the grain, V follows the guide."""

import numpy as np


def pigment(hex_code):
    return np.array([int(hex_code[i : i + 2], 16) / 255 for i in (0, 2, 4)])


def opaque(rgb):
    pixels = np.ones((320, 320, 4), dtype=np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 1)
    return pixels


HAIR = {
    1: "68381f",
    2: "392824",
    3: "b38a58",
    4: "452c1d",
    5: "92867b",
    6: "24191c",
    8: "2a1d1b",
    9: "2e1d20",
    10: "503526",
    11: "f1d89e",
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
    grain = 0.18 * np.cos(u * 0.35) + 0.12 * np.sin(u * 0.114 + 2 * t) + strand
    glint = np.exp(-(((t - 0.37 - 0.09 * np.sin(0.052 * x)) / 0.17) ** 2))
    if pelt:
        grain += 0.17 * np.sin(0.076 * u + 8 * t)
        if index == 10:  # Charcoal ermine tips
            grain -= 0.75 * np.clip((t - 0.57) * 4, 0, 1) * (np.cos(u * 0.057) > 0.45)
    tone = (0.89 + grain + 0.17 * glint) * (0.56 + 0.48 * np.sin(t * 2.15) ** 0.6)
    rgb = tone[..., None] * pigment((FUR if pelt else HAIR)[index])
    rgb += np.maximum(grain + 0.47 * glint - 0.24, 0)[..., None] * pigment("38271f")
    return opaque(rgb)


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
        "6b3422",
        "432340",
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
        {0: "747171", 7: "4c494f", 14: "433d40", 11: "beb6a9", 15: "51474a"}.get(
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
    return opaque(grain[..., None] * color)
