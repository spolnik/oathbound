"""March at the iron gates. Render a circular stereo score at 132 BPM."""

from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.fft import rfft, irfft
import subprocess, imageio_ffmpeg

root = Path(__file__).resolve().parents[1]
sr = 32000
beat = 60 / 132
length = round(sr * beat * 128)
mix = np.zeros((length, 2), np.float32)
rng = np.random.default_rng(42)


def put(at, a, pan=0):
    i = round(at * beat * sr) % length
    b = a[:, None] * np.sqrt([0.5 - 0.5 * pan, 0.5 + 0.5 * pan])
    n = min(length - i, len(a))
    mix[i : i + n] += b[:n]
    mix[: len(a) - n] += b[n:]


def noise(t, f):
    return sosfilt(
        butter(2, f, fs=sr, btype="bandpass", output="sos"), rng.standard_normal(len(t))
    )


def drum(at, level, high=False):
    t = np.arange(sr) / sr
    freq = 97 if high else 59
    wave = np.zeros_like(t)
    for m, v in [(1, 1), (1.54, 0.56), (2.11, 0.33), (2.8, 0.26), (4.13, 0.14)]:
        wave += (
            v
            * np.sin(2 * np.pi * m * (freq * t + 1.07 * (1 - np.exp(-43 * t))))
            * np.exp(-t * (6 + m * 2))
        )
    attack = noise(t, [150, 5400 if high else 1350]) * (
        np.exp(-t * 48) + 0.22 * np.exp(-t * 16)
    )
    put(at, level * (wave + attack) * (1 - np.exp(-t * 900)), 0.28 if high else -0.12)


def crash(at):
    t = np.arange(3 * sr) / sr
    put(
        at,
        noise(t, [4900, 12800]) * 0.084 * (1 - np.exp(-150 * t)) * np.exp(-t * 1.9),
        0.48,
    )


def section(at, note, dur, level, pan, brass=False):
    end = dur * beat
    t = np.arange(int((end + 0.27) * sr)) / sr
    a = np.zeros_like(t)
    for det in [-0.006, -0.002, 0.003, 0.006]:
        f = 440 * 2 ** ((note - 69) / 12) * (1 + det)
        phase = (
            2
            * np.pi
            * (f * t + 0.025 * np.sin(32 * t + rng.random() * 6) + rng.random())
        )
        for h in range(1, 14):
            strength = (1.15 if brass and h in (2, 3, 4) else 1) / h ** (
                0.95 if brass else 1.15
            )
            a += strength * np.sin(h * phase) * (1 - 0.05 * h * np.exp(-12 * t))
    env = np.minimum(1, t / (0.095 if brass else 0.022)) ** 1.3 * np.exp(
        -np.maximum(t - end, 0) * 22
    )
    if not brass:
        env *= 0.64 + 0.36 * np.exp(-10 * t)
    else:
        env *= 0.9 + 0.12 * np.sin(t * 7)
    put(at, (a * 0.36 + noise(t, [1500, 4400]) * 0.045) * env * level, pan)


bass = [
    38,
    38,
    34,
    36,
    38,
    41,
    43,
    33,
    38,
    36,
    34,
    36,
    43,
    38,
    34,
    33,
    34,
    36,
    38,
    38,
    34,
    36,
    41,
    33,
    38,
    38,
    34,
    36,
    43,
    34,
    33,
    33,
]
horns = [
    [(0, 50, 2.4), (3, 57, 0.8)],
    [(0, 57, 1.3), (1.5, 55, 0.45), (2, 53, 1.6)],
    [(0, 53, 2.4), (3, 50, 0.7)],
    [(0, 55, 2.1), (2.5, 52, 0.5), (3, 48, 0.75)],
    [(0, 50, 1.4), (1.5, 53, 0.45), (2, 57, 1.8)],
    [(0, 60, 2.6), (3, 57, 0.8)],
    [(0, 58, 1.35), (1.5, 57, 0.42), (2, 55, 1.75)],
    [(0, 52, 1.7), (2, 49, 1.6)],
]
for i, r in enumerate(bass):
    b = i * 4
    drum(b, 0.37)
    drum(b + 1.5, 0.24, True)
    drum(b + 2, 0.28)
    drum(b + 3.5, 0.19, True)
    if i % 2:
        drum(b + 2.75, 0.14, True)
    if i % 4 == 3:
        for j in range(4):
            drum(b + 3 + j * 0.25, 0.135 + 0.04 * j, j % 2 == 0)
    if i % 8 == 0:
        crash(b)
    for j, d in enumerate([0, 0, 7, 12, 0, 7, 12, 7]):
        if i % 4 == 3 and j == 7:
            continue
        section(
            b + 0.5 * j, r + d, 0.29 if j % 2 else 0.41, 0.108 if j % 2 else 0.17, -0.55
        )
        if i >= 8:
            section(b + j * 0.5, r + d + 12, 0.28, 0.057, 0.69)
    section(b, r - 12, 3.8, 0.14, 0)
    if i < 8 or i >= 24:
        for start, n, d in horns[i % 8]:
            section(b + start, n, d, 0.135, 0.14, True)
            if i >= 24:
                section(b + start, n + 12, d, 0.061, -0.27, True)
    elif i >= 16:
        for j, n in enumerate([12, 19, 24, 19]):
            section(b + j, r + n, 0.94, 0.092, 0.22, True)
    else:
        section(b, r + 7, 3.45, 0.117, 0.23, True)
# Circular convolution carries the last hall reflections across the loop point.
for ch in range(2):
    t = np.arange(sr * 2) / sr
    impulse = rng.normal(size=len(t)) * np.exp(-t * 3.1)
    impulse[:800] = 0
    impulse *= 0.32 / np.linalg.norm(impulse)
    mix[:, ch] += irfft(rfft(mix[:, ch]) * rfft(impulse, n=length), n=length)
mix = np.tanh(mix * 1.21)
out = root / "public" / "iron-gates.mp3"
subprocess.run(
    [
        imageio_ffmpeg.get_ffmpeg_exe(),
        "-v",
        "error",
        "-y",
        "-f",
        "f32le",
        "-ar",
        str(sr),
        "-ac",
        "2",
        "-i",
        "pipe:0",
        "-b:a",
        "144k",
        str(out),
    ],
    input=mix.astype("<f4").tobytes(),
    check=True,
)
print(out, length / sr, np.sqrt(np.mean(mix**2)))
