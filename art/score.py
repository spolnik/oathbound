"""Original Oathbound score. See docs/score.md for credits and offline rendering."""

from pathlib import Path
import functools, hashlib, json, re, subprocess, sys
import imageio_ffmpeg
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, oaconvolve

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache/vsco"
MANIFEST = Path(__file__).with_name("orchestra.json")
SR = 44100
used = set()


def fetch():
    """Only for rebuilding. No network or sample library in the browser."""
    from urllib.request import urlopen
    from urllib.parse import quote
    from concurrent.futures import ThreadPoolExecutor

    manifest = json.loads(MANIFEST.read_text())
    url = (
        "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/"
        + manifest["revision"]
        + "/"
    )

    def get(entry):
        path, digest = entry
        f = CACHE / path
        f.parent.mkdir(parents=True, exist_ok=True)
        data = (
            f.read_bytes()
            if f.exists()
            else urlopen(url + quote(path), timeout=60).read()
        )
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"Check sample {path}")
        if not f.exists():
            f.write_bytes(data)

    with ThreadPoolExecutor(5) as pool:
        list(pool.map(get, manifest["files"].items()))


# Instrument, microphone position, MIDI octave convention, library take.
sections = {
    "keys": (0, 12, "UR1_"),
    "harp": (-0.43, 12, "KSHarp_"),
    "bass": (0.26, 24, "BKCtbss_SusVib_"),
    "vc": (0.32, 24, "susvib_.*v1"),
    "vcf": (0.35, 24, "susvib_.*v3"),
    "va": (0.06, 24, "ViolaEns_susvib_"),
    "vn": (-0.34, 24, "VlnEns_susVib_.*v1"),
    "vnf": (-0.39, 24, "VlnEns_susVib_.*v2"),
    "short": (-0.33, 24, "VlnEns_Spic_"),
    "bow1": (0.29, 24, "spic_.*RR1"),
    "bow2": (0.29, 24, "spic_.*RR2"),
    "flute": (-0.11, 24, "LDFlute_susvib_"),
    "horn": (-0.2, 24, "MOHorn_sus_.*v1"),
    "hornf": (-0.27, 24, "MOHorn_sus_.*v2"),
    "bone": (0.21, 24, "tenortbn_sus_"),
    "boom": (0, 0, "bdrum3"),
    "mallet": (-0.21, 0, "EthnicLargeMallet"),
    "stick1": (0.38, 0, "EthnicLargeSticks.*_1"),
    "stick2": (0.18, 0, "EthnicLargeSticks.*_2"),
    "cym": (0.41, 0, "susp_hit_softmall_mp"),
}
percussion = {"boom", "mallet", "stick1", "stick2", "cym"}
plucked = {"keys", "harp"}
detached = {"short", "bow1", "bow2"}


@functools.cache
def bank(name):
    _, octave, pattern = sections[name]
    result = {}
    for file in sorted(CACHE.rglob("*.wav")):
        if not re.match(pattern, file.stem):
            continue
        if name in percussion:
            return {60: file}
        pitch = re.search(r"_([A-G])(#?)(\d)_", file.stem)
        letter, sharp, number = pitch.groups()
        if name == "bass" and letter == "E" and number == "1":
            continue
        midi = octave + int(number) * 12 + "C D EF G A B".index(letter) + len(sharp)
        result[midi] = file
    return result


def filt(x, cutoff, kind="low"):
    return sosfilt(
        butter(2, cutoff, fs=SR, btype=kind, output="sos"), x, axis=0
    ).astype("f")


@functools.cache
def sample(name, base):
    f = bank(name)[base]
    used.add(f)
    x, rate = sf.read(f, dtype="float32", always_2d=True)
    # Trim studio silence but preserve the front of the bow.
    onset = np.flatnonzero(np.max(np.abs(x), axis=1) > np.max(np.abs(x)) * 0.012)[0]
    x = x[max(0, onset - round(rate * 0.012)) : int(rate * 8)]
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    if name not in percussion:
        x = 0.53 * x + 0.47 * x.mean(axis=1, keepdims=True)
    frames = len(x) // 1024
    energy = np.mean(x[: frames * 1024].reshape(frames, -1) ** 2, axis=1)
    rms = np.sqrt(np.mean(np.sort(energy)[-max(2, min(22, frames // 8)) :]))
    return x / max(rms, 0.00001), rate


class Score:
    def __init__(self, bars):
        self.rng = np.random.default_rng(1802)
        self.time = np.cumsum([0] + bars)
        self.mix = np.zeros((round(self.time[-1] * SR), 2), dtype="f")

    def add(self, name, pitch, bar, start, length, level, swell=0):
        if level <= 0 or not pitch:
            return
        rng = self.rng
        width = self.time[bar + 1] - self.time[bar]
        at = self.time[bar] + start * width
        dur = length * width
        base = min(bank(name), key=lambda k: abs(k - pitch))
        raw, sr = sample(name, base)
        rate = sr / SR * 2 ** ((pitch - base + rng.normal(0, 0.026)) / 12)
        pan = sections[name][0] + rng.normal(0, 0.045)
        fast = name in percussion | detached | plucked
        attack = 0.003 if fast else min(0.23, dur * 0.32)
        lead = 0.015 if fast else attack * 0.68
        release = (0.13 if name in detached else 0.6) if fast else min(0.42, dur * 0.5)
        begin = round((at - lead + rng.normal(0, 0.012 if fast else 0.024)) * SR)
        count = min(int((dur + lead + release) * SR), int((len(raw) - 1) / rate))
        src = np.arange(count) * rate
        a = src.astype(int)
        x = raw[a] + (raw[a + 1] - raw[a]) * (src - a).astype("f")[:, None]
        t = np.arange(count, dtype="f") / SR
        env = (
            np.minimum(1, t / attack)
            * np.minimum(1, (count / SR - t) / release) ** 1.55
        )
        if swell:
            env *= 1 - swell * np.cos(t * np.pi * 1.6 / (dur + release))
        if name in plucked:
            x = filt(x, 2950 if name == "keys" else 4500)
        elif name not in percussion:
            x = filt(x, 7200 if name.endswith("f") else 5100)
        x *= (
            env[:, None]
            * level
            * rng.uniform(0.94, 1.055)
            * np.sqrt([1 - pan, 1 + pan])
        )
        begin %= len(self.mix)
        n = min(count, len(self.mix) - begin)
        self.mix[begin : begin + n] += x[:n]
        self.mix[: count - n] += x[n:]

    def finish(self, title, hall, target):
        dry = filt(self.mix, 31, "high")
        # A circular convolution carries the previous phrase's decay across the loop.
        out = dry.copy()
        for i in range(2):
            t = np.arange(round(SR * hall)) / SR
            ir = (
                self.rng.normal(size=len(t))
                * np.exp(-6.5 * t / hall)
                * np.clip((t - 0.029) * 19, 0, 1)
            )
            ir = filt(ir, 7100)
            ir *= 0.41 / np.linalg.norm(ir)
            for delay, level in [(0.043, 0.16), (0.071, 0.12), (0.119, 0.08)]:
                ir[round((delay + i * 0.003) * SR)] += level
            send = filt(0.72 * dry[:, i] + 0.28 * dry[:, 1 - i], 155, "high")
            tail = oaconvolve(send, ir)
            out[:, i] += tail[: len(out)]
            out[: len(tail) - len(out), i] += tail[len(out) :]
        out *= target / np.sqrt(np.mean(out**2))
        out = 0.89 * np.tanh(out / 0.89)
        print(
            title,
            len(out) / SR,
            "seconds",
            round(abs(out).max(), 3),
            "peak",
            flush=True,
        )
        dest = ROOT / "public" / (title + ".mp3")
        subprocess.run(
            [
                imageio_ffmpeg.get_ffmpeg_exe(),
                "-loglevel",
                "error",
                "-y",
                "-f",
                "f32le",
                "-ar",
                str(SR),
                "-ac",
                "2",
                "-i",
                "pipe:0",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "144k",
                str(dest),
            ],
            input=out.astype("<f").tobytes(),
            check=True,
        )


# Bass, tenor, alto, soprano. Hold common tones across the changes.
voicing = {
    "d": (38, 45, 53, 64),
    "b": (34, 41, 53, 62),
    "f": (41, 48, 57, 65),
    "c": (36, 43, 52, 62),
    "g": (31, 43, 58, 65),
    "a": (33, 45, 55, 61),
    "s": (33, 45, 52, 62),
    "e": (40, 48, 55, 64),
    "i": (33, 45, 53, 60),
    "j": (36, 48, 55, 64),
    "m": (34, 46, 57, 62),
    "r": (38, 50, 53, 62),
}
# A rising fifth, a suspension, then the falling answer. Each entry is one
# phrase in eighth notes. The longer notes leave room for the countermelody.
home = [
    [(57, 2), (64, 3), (65, 2), (69, 1)],
    [(67, 2), (65, 4), (62, 2)],
    [(60, 3), (57, 1), (60, 2), (65, 2)],
    [(64, 5), (62, 1), (60, 2)],
    [(58, 2), (62, 3), (65, 1), (69, 2)],
    [(67, 3), (64, 1), (60, 2), (55, 2)],
    [(57, 2), (62, 3), (64, 1), (65, 2)],
    [(64, 4), (62, 4)],
]
reply = [
    [(65, 3), (69, 1), (72, 3), (69, 1)],
    [(67, 5), (64, 1), (65, 1), (67, 1)],
    [(69, 4), (65, 2), (62, 2)],
    [(65, 3), (62, 2), (60, 1), (57, 2)],
    [(58, 3), (62, 1), (67, 3), (65, 1)],
    [(60, 3), (57, 1), (53, 4)],
    [(55, 2), (60, 3), (62, 1), (64, 2)],
    [(61, 5), (57, 2), (0, 1)],
]
horizon = [
    [(62, 4), (65, 3), (67, 1)],
    [(69, 3), (72, 1), (74, 4)],
    [(72, 3), (67, 1), (64, 2), (62, 2)],
    [(65, 5), (64, 1), (60, 2)],
    [(62, 3), (65, 1), (70, 2), (69, 2)],
    [(67, 3), (65, 1), (62, 2), (58, 2)],
    [(57, 2), (64, 2), (62, 4)],
    [(61, 3), (57, 3), (0, 2)],
]


def melody(s, bar, phrase, name, transpose, gain):
    at = 0
    for p, n in phrase:
        if p:
            s.add(
                name,
                p + transpose,
                bar,
                at / 8,
                n / 8 * (1.15 if name in plucked else 0.97),
                gain * (1.08 if not at else 0.95 if n >= 2 else 0.72),
                0.18 if name not in plucked and n >= 3 else 0,
            )
        at += n
    assert at == 8


def journey():
    # 48 bars. Breathe at the cadences and press forward in the reprise.
    s = Score(
        [
            v * r
            for v in (3.44, 3.25, 3.28, 3.56, 3.10, 3.58)
            for r in (1, 0.99, 0.99, 1.04, 1, 0.97, 1.01, 1.11)
        ]
    )
    for i, chord in enumerate(
        "dbfcgcdr" + "fedbgica" + "mfjdbgsa" + "dbfcgcdr" + "mfjdbgsa" + "dbfcgcdr"
    ):
        part, k = divmod(i, 8)
        bass, low, mid, high = voicing[chord]
        volume = (0.52, 0.75, 0.93, 0.47, 1.08, 0.61)[part] * (
            1 if i < 44 else (48 - i) / 5
        )
        strength = volume * (1 - 0.09 * np.cos(k * 1.6))
        s.add("vc", bass + 12, i, 0, 0.98, 0.46 * strength, 0.36)
        s.add("va", mid, i, 0.02, 0.94, 0.33 * strength, 0.44)
        if i > 1:
            s.add("bass", bass, i, 0, 0.94, 0.54 * strength, 0.28)
        if part != 3 and i > 3:
            s.add("vn", high, i, 0.035, 0.94, 0.26 * strength, 0.54)
        if part in (1, 2, 4):
            s.add("horn", low, i, 0.015, 0.94, 0.34 * strength, 0.49)
            if k in [0, 2, 5]:
                s.add("horn", bass + 12, i, 0.03, 0.81, 0.21 * strength, 0.47)
        # Sparse broken chords, with a higher harp response off the beat.
        if i < 47:
            s.add("keys", bass + 12, i, 0, 0.68, 0.39)
            s.add("keys", low + 12, i, 0.018, 0.61, 0.27)
        if part in (2, 3, 4) or k % 2:
            for j, p in enumerate(
                [low, mid, high, mid + 12, high + 12, mid + 12, high, mid]
            ):
                if (part == 3 and j in [3, 4, 5]) or (part == 0 and j < 4) or i > 45:
                    continue
                s.add(
                    "harp",
                    p,
                    i,
                    j / 8,
                    0.49,
                    (0.27 if j % 2 == 0 else 0.19) * (0.65 if part == 3 else 1),
                )
        if part == 0:
            melody(s, i, home[k], "keys", 12, 0.77)
            if k >= 4:
                melody(s, i, home[k], "vc", 0, 0.43)
        elif part == 1:
            melody(s, i, reply[k], "vc", 0, 0.72)
            if k < 4:
                melody(s, i, reply[k], "keys", 12, 0.39)
            else:
                s.add("flute", high + 12, i, 0.12, 0.76, 0.23, 0.55)
        elif part in [2, 4]:
            melody(s, i, horizon[k], "vnf" if part == 4 else "vn", 12, 0.57)
            melody(s, i, horizon[k], "horn" if part == 4 else "vc", 0, 0.60)
            if part == 4:
                s.add("vcf", low + 12, i, 0.02, 0.94, 0.34, 0.38)
                s.add("vn", mid + 12, i, 0.13, 0.8, 0.28, 0.46)
                if k in (0, 3, 4):
                    s.add("boom", 57, i, 0, 0.8, 0.56)
        elif part == 3:
            melody(s, i, home[k], "flute" if k < 6 else "keys", 12, 0.45)
            s.add("harp", high + 12, i, 0.63, 0.36, 0.25)
        else:
            melody(s, i, home[k], "keys", 12, 0.64 if k < 6 else 0.40)
            if k < 6:
                melody(s, i, home[k], "vc", 0, 0.46)
    s.finish("the-long-road", 4.9, 0.112)


def battle():
    # An uneven 3 + 3 + 2 pulse beneath the same air, a half-time funeral
    # march for the middle eight and a final brass restatement.
    s = Score([60 / 112 * 4] * 48)
    for i, chord in enumerate(
        "dbfcgcdr" + "fedbgica" + "mfjdbgsa" + "dbfcgcdr" + "mfjdbgsa" + "fedbgica"
    ):
        part, k = divmod(i, 8)
        bass, low, mid, high = voicing[chord]
        quiet = part == 3
        highpoint = part in [2, 4, 5]
        power = 0.56 if quiet else 0.79 if part == 0 else 1
        s.add("bass", bass, i, 0, 0.98, 0.78, 0.21)
        s.add("vcf", bass + 12, i, 0.01, 0.95, 0.48 * power, 0.31)
        s.add("va", mid, i, 0.02, 0.95, 0.36 * power, 0.46)
        if highpoint:
            s.add("bone", bass + 12, i, 0, 0.84, 0.42, 0.3)
            s.add("vn", high, i, 0, 0.91, 0.29, 0.48)
        phrase = [home, reply, horizon, home, horizon, reply][part][k]
        melody(s, i, phrase, "vc" if quiet else "hornf", 0, 0.70)
        if highpoint or (part == 1 and k >= 4):
            melody(s, i, phrase, "vnf", 12, 0.54)
        elif quiet:
            melody(s, i, phrase, "keys", 12, 0.61)
        if not quiet or k >= 6:
            for j, p in enumerate([bass + 12, low, mid, bass + 12, low, mid, low, mid]):
                strong = j in (0, 3, 6)
                s.add(
                    "bow" + str(1 + j % 2), p, i, j / 8, 0.105, 0.69 if strong else 0.39
                )
                if highpoint or strong:
                    s.add(
                        "short",
                        high if strong else mid + 12,
                        i,
                        j / 8,
                        0.10,
                        0.41 if strong else 0.26,
                    )
        if k in (0, 4) and not quiet:
            s.add("cym", 57, i, 0, 1.6, 0.19)
        for j in ([0, 6] if quiet else [0, 3, 6] if k % 2 == 0 else [0, 3, 5, 6, 7]):
            v = (1.03 if j == 0 else 0.79 if j in [3, 6] else 0.49) * power
            if j == 0 or j == 6 and highpoint:
                s.add("boom", 58 if j == 0 else 61, i, j / 8, 0.8, 1.12 * v)
            s.add("mallet", 56 if j == 0 else 59, i, j / 8, 0.27, 0.87 * v)
            if j and not quiet:
                s.add(
                    "stick" + str(1 + (j + i) % 2), 58 + j % 4, i, j / 8, 0.22, 0.59 * v
                )
        if k in (3, 7):
            for j in range(3):
                s.add(
                    "stick" + str(1 + j % 2),
                    57 + j,
                    i,
                    (13 + j) / 16,
                    0.17,
                    0.28 + j * 0.11,
                )
    s.finish("the-broken-gate", 3.7, 0.126)


if __name__ == "__main__":
    if "--fetch" in sys.argv:
        fetch()
    journey()
    battle()
