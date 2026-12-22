"""Render the local battle sample bank. Run from the repository root."""

from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import subprocess

import imageio_ffmpeg
import numpy as np
from scipy import signal
import soundfile as sf

RATE = 32000
ROOT = "https://raw.githubusercontent.com/Mcamento8/open-game-sfx-index/34bbe8b525b5ceff3804915ea745532af11f6055/"
CACHE = Path(".cache/foley")
CACHE.mkdir(parents=True, exist_ok=True)
manifest = json.loads(Path("art/foley.json").read_text())
used = set()
rng = np.random.default_rng(31233)


def recording(name):
    path, digest = manifest[name]
    used.add(name)
    local = CACHE / Path(path).name
    if not local.exists():
        with urlopen(ROOT + path, timeout=40) as data:
            local.write_bytes(data.read())
    if sha256(local.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected sample {local}")
    a, sr = sf.read(local, always_2d=True)
    return a.mean(axis=1), sr


def filter_band(a, lo, hi):
    return signal.sosfilt(
        signal.butter(2, [lo, hi], fs=RATE, btype="band", output="sos"), a
    )


def normalize(a):
    return a / max(1e-6, max(abs(a)))


def render(name, i):
    # Offset, recording, gain, speed, optional treble cutoff.
    def hit(part):
        return f"impact{part}_{i:03}"

    steel = hit("Metal_medium")
    iron = hit("Metal_heavy")
    shell = hit("Plate_heavy")
    glass = hit("Glass_medium")
    wood = hit("Wood_heavy")
    thump = hit("Punch_heavy")
    soft = hit("Soft_heavy")
    hiss = f"swish_{i+2}"
    cloth = f"cloth{i+1}"
    links = f"beltHandle{1+i%2}"
    scrape = f"drawKnife{i+1}"
    # A negative speed reverses the recording for a pre-impact swell.
    layers = {
        "blade": [
            (0, hiss, 0.88, 0.92),
            (0.01, cloth, 0.27, 1.3),
            (0.039, scrape, 0.22, 1.3, 5900),
        ],
        "axe": [
            (0, cloth, 0.31, 0.89),
            (0.012, hiss, 0.92, 0.61),
            (0.038, links, 0.23, 0.87),
        ],
        "shield": [
            (0, links, 0.48, 0.7),
            (0.012, cloth, 0.66, 1.08),
            (0.024, hiss, 0.65, 0.79),
        ],
        "bow": [
            (0, "Bow", 0.95, 0.89),
            (0.009, hit("Wood_light"), 0.27, 1.35),
            (0.034, hiss, 0.47, 1.22),
        ],
        "hex": [
            (0, hiss, 0.62, 0.49),
            (0.012, glass, 0.25, -0.61),
            (0.03, links, 0.29, -0.51),
        ],
        "magic": [
            (0, hiss, 0.71, 0.76),
            (0.01, hit("Mining"), 0.38, -1.7),
            (0.02, glass, 0.32, -1.35),
        ],
        "fire": [
            (0, hiss, 0.8, 0.39),
            (0.036, cloth, 0.48, 0.47),
            (0.079, soft, 0.39, -0.74),
        ],
        "edge": [
            (0, steel, 0.74, 1.09),
            (0.005, thump, 0.58, 0.89, 2400),
            (0.012, hit("Mining"), 0.46, 0.92),
            (0.021, scrape, 0.29, 1.09),
        ],
        "cleave": [
            (0, "chop", 0.65, 0.78),
            (0.002, iron, 0.71, 0.75),
            (0.013, thump, 0.74, 0.72),
            (0.035, wood, 0.38, 0.72),
            (0.09, links, 0.2, 0.91),
        ],
        "bash": [
            (0, wood, 0.87, 0.79),
            (0.004, shell, 0.61, 0.58),
            (0.019, soft, 0.59, 0.65),
            (0.045, links, 0.43, 0.81),
        ],
        "shaft": [
            (0, hit("Wood_light"), 0.73, 0.98),
            (0.004, thump, 0.66, 1.13),
            (0.017, hit("Plank_medium"), 0.36, 1.26),
            (0.037, wood, 0.28, 1.4),
        ],
        "spark": [
            (0, glass, 0.59, 0.8),
            (0.002, iron, 0.38, 0.48),
            (0.008, thump, 0.67, 0.67),
            (0.048, hit("Glass_light"), 0.28, 0.84),
        ],
        "curse": [
            (0, soft, 0.81, 0.62),
            (0.008, wood, 0.49, 0.43),
            (0.057, glass, 0.26, -0.98),
        ],
        "boom": [
            (0, iron, 0.49, 0.51),
            (0.006, thump, 0.84, 0.48),
            (0.016, hit("Plank_medium"), 0.43, 0.45),
            (0.079, glass, 0.21, 0.56),
        ],
        "plate": [
            (0, shell, 0.76, 0.77),
            (0.011, steel, 0.36, 0.78),
            (0.036, "metalLatch", 0.31, 0.84),
            (0.082, links, 0.26, 0.95),
        ],
        "mail": [
            (0, links, 0.86, 1.23),
            (0.017, "metalLatch", 0.45, 1.35),
            (0.049, hit("Plate_light"), 0.27, 1.19),
        ],
        "leather": [
            (0, "dropLeather", 0.64, 0.85),
            (0.003, soft, 0.73, 0.92),
            (0.024, cloth, 0.37, 1.05),
        ],
        "cloth": [(0, cloth, 0.8, 0.91), (0.01, hit("Soft_medium"), 0.41, 0.84)],
        "scales": [
            (0, wood, 0.68, 0.62),
            (0.018, iron, 0.52, 0.46, 2900),
            (0.032, soft, 0.59, 0.65),
            (0.084, links, 0.19, 0.52),
        ],
        "fall": [
            (0, thump, 0.63, 0.54),
            (0.02, soft, 0.71, 0.59),
            (0.082, wood, 0.34, 0.45),
            (0.147, links, 0.27, 0.68),
            (0.205, shell, 0.24, 0.63),
        ],
    }[name]
    out = np.zeros(int(RATE * 1.48))
    t = np.arange(len(out)) / RATE
    for start, clip, weight, speed, *cutoff in layers:
        a, sr = recording(clip)
        if speed < 0:
            a = a[::-1]
        onset = np.flatnonzero(abs(a) > max(abs(a)) * 0.047)[0]
        a = a[max(0, onset - round(sr * 0.002)) :]
        a = signal.resample_poly(
            a, 100, round(100 * sr / RATE * abs(speed) * rng.uniform(0.96, 1.04))
        )
        a = normalize(filter_band(a, 42, cutoff[0] if cutoff else 10900))
        a[:32] *= np.linspace(0, 1, 32)
        offset = round(start * RATE)
        n = min(len(a), len(out) - offset)
        out[offset : offset + n] += weight * a[:n]
    # The low pressure wave arrives just behind the initial crack.
    mass = {
        "edge": 0.32,
        "shaft": 0.19,
        "cleave": 0.61,
        "bash": 0.49,
        "spark": 0.51,
        "boom": 0.9,
        "curse": 0.56,
        "fall": 0.83,
    }.get(name, 0)
    if mass:
        decay = 0.048 + mass * 0.095
        air = normalize(filter_band(rng.normal(size=len(out)), 39, 150))
        out += (
            mass
            * (air + 0.44 * np.sin(2 * np.pi * (56 * t - 1.6 * np.exp(-47 * t))))
            * (1 - np.exp(-150 * t))
            * np.exp(-t / decay)
        )
    if name in ("fire", "boom", "spark", "curse", "hex", "magic"):
        air = normalize(filter_band(rng.normal(size=len(out)), 76, 530))
        out += 0.58 * air * (1 - np.exp(-40 * t)) * np.exp(-3.9 * t)
        for k in range(25):
            width = rng.uniform(80, 740)
            pos = int(rng.exponential(0.16) * RATE) % RATE
            out[pos : pos + int(width)] += (
                rng.normal(size=int(width))
                * 0.052
                * np.exp(-5 * np.arange(int(width)) / width)
            )
    # Damped, diffuse reflections, followed by the live stereo room.
    ir = filter_band(rng.normal(size=RATE), 125, 3750)
    ir *= np.exp(-6.3 * t[:RATE])
    ir[:780] = 0
    out += signal.fftconvolve(out, 0.23 * ir / np.linalg.norm(ir))[: len(out)]
    out = filter_band(out, 38, 11600)
    # Level-match the takes without flattening the leading transient.
    out = normalize(out)
    rms = np.std(out[:5000])
    out = np.tanh(out * min(1.5, 0.23 / rms)) * 0.94
    out[-2400:] *= np.linspace(1, 0, 2400)
    end = min(len(out), np.flatnonzero(abs(out) > 0.004)[-1] + 2600)
    out = out[:end]
    out[-2000:] *= np.linspace(1, 0, 2000)
    return out


names = "blade axe shield bow hex magic fire edge cleave bash shaft spark curse boom plate mail leather cloth scales fall".split()
chunks = []
offset = 0
clips = {}
for name in names:
    clips[name] = []
    for i in range(3):
        data = render(name, i)
        chunks.extend([data, np.zeros(2048)])
        clips[name].append([offset, len(data)])
        offset += len(data) + 2048
out = Path("src/battle-foley.mp3")
subprocess.run(
    [
        imageio_ffmpeg.get_ffmpeg_exe(),
        "-v",
        "error",
        "-y",
        "-f",
        "f32le",
        "-ar",
        str(RATE),
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-c:a",
        "libmp3lame",
        "-q:a",
        "3",
        str(out),
    ],
    input=np.concatenate(chunks).astype("<f4").tobytes(),
    check=True,
)
Path("src/foleyClips.json").write_text(json.dumps(clips, indent=2) + "\n")
print(len(used), "recordings,", offset / RATE, "seconds,", out.stat().st_size, "bytes")
