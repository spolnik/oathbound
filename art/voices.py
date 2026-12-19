"""Render original calls offline. See docs/combat.md for setup and model credits."""

import json
from pathlib import Path
import subprocess
import sys
import imageio_ffmpeg
import numpy as np
import onnxruntime as rt
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt, resample_poly

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache/speech"
OUT = ROOT / "public/voices"
OUT.mkdir(exist_ok=True)
cast = json.loads((ROOT / "art/voices.json").read_text(encoding="utf-8"))
options = rt.SessionOptions()
options.intra_op_num_threads = 4
session = rt.InferenceSession(
    str(CACHE / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"]
)
tts = Kokoro.from_session(session, str(CACHE / "voices-v1.0.bin"))
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()


def render(index, take, line, style):
    primary, partner, share, pace, pitch = style.split()
    blend = int(share) / 100
    voice = tts.get_voice_style(primary) * blend + tts.get_voice_style(partner) * (
        1 - blend
    )
    rate = int(pitch) + (2 if take else 0)
    speed = np.clip(int(pace) / 100 * (100 / rate) ** 0.64 + 0.025 * take, 0.85, 1.27)
    raw, sr = tts.create(
        line, voice, speed=float(speed), lang="en-gb" if primary[0] == "b" else "en-us"
    )
    audio = resample_poly(raw, 100, rate)
    audio = sosfilt(butter(2, 72, "highpass", fs=sr, output="sos"), audio)
    # A resonating visor, a spectral double or a dragon's rumbling throat.
    if index in (0, 7, 11, 14, 52, 60, 61, 62, 63):
        audio += 0.29 * np.pad(audio, (257, 0))[:-257]
        audio += 0.16 * np.pad(audio, (401, 0))[:-401]
    if index in (11, 15, 16, 17, 18, 49, 53, 57, 59, 64):
        echo = resample_poly(audio, 100, 97 if index in (11, 17, 49) else 103)
        audio += 0.34 * np.pad(echo, (770, len(audio)))[: len(audio)]
    if index in (16, 64):
        t = np.arange(len(audio)) / sr
        audio *= 1 + 0.32 * np.sin(t * 2 * np.pi * (32 if index == 16 else 49))
        audio += 0.2 * np.tanh(7 * audio)
    audio = np.tanh(audio * min(10, 0.135 / np.sqrt(np.mean(audio**2))))
    aud = np.flatnonzero(abs(audio) > 0.009)
    audio = audio[max(0, aud[0] - 800) : aud[-1] + 2600]
    audio[:120] *= np.linspace(0, 1, 120)
    audio[-300:] *= np.linspace(1, 0, 300)
    out = OUT / f"{index}-{take}.mp3"
    subprocess.run(
        [
            ffmpeg,
            "-loglevel",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(sr),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-b:a",
            "80k",
            str(out),
        ],
        input=audio.astype("<f4").tobytes(),
        check=True,
    )
    print(out.name, round(len(audio) / sr, 2), line, flush=True)


for i in map(int, sys.argv[1:]) if len(sys.argv) > 1 else range(len(cast)):
    for take, line in enumerate(cast[i]["lines"]):
        render(i, take, line, cast[i]["voice"])
