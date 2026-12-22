"""Run node scripts/story-lines.mjs first. Uses the same local weights as voices.py."""
import argparse
import json
from pathlib import Path
import subprocess
import imageio_ffmpeg
import numpy as np
import onnxruntime as rt
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt, resample_poly

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--models", type=Path, default=ROOT / ".cache/speech")
parser.add_argument("--force", action="store_true")
parser.add_argument("files", nargs="*")
args = parser.parse_args()
out = ROOT / "public/story"
out.mkdir(exist_ok=True)
lines = json.loads((ROOT / ".cache/story-lines.json").read_text(encoding="utf-8"))
cast = json.loads((ROOT / ".cache/story-cast.json").read_text(encoding="utf-8"))
actors = json.loads((ROOT / "art/voices.json").read_text(encoding="utf-8"))
options = rt.SessionOptions()
options.intra_op_num_threads = 6
session = rt.InferenceSession(str(args.models / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"])
tts = Kokoro.from_session(session, str(args.models / "voices-v1.0.bin"))
voice = .78 * tts.get_voice_style("bm_george") + .22 * tts.get_voice_style("bm_lewis")
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

def record(text, file):
    # Nudge unfamiliar names towards their English pronunciation.
    for original, reading in {"Durgrim":"Dur-grim", "Lethwyn":"Lethwin", "Mardok":"Mar-dock", "Aurelion":"Aurélion", "Orruk":"Or-ruck"}.items():
        text = text.replace(original, reading)
    style, speed, lang, rate = voice, .94, "en-gb", 95
    if file.name in cast:
        primary, partner, share, pace, pitch = actors[cast[file.name]]["voice"].split()
        blend = int(share) / 100
        style = tts.get_voice_style(primary) * blend + tts.get_voice_style(partner) * (1 - blend)
        rate = int(pitch)
        speed = float(np.clip(int(pace) / 110 * (100 / rate) ** .64, .87, 1.18))
        lang = "en-gb" if primary.startswith("b") else "en-us"
    raw, sr = tts.create(text.replace("’", "'"), style, speed=speed, lang=lang)
    wave = resample_poly(raw, 100, rate)
    wave = sosfilt(butter(2, 68, "highpass", fs=sr, output="sos"), wave)
    wave = np.tanh(wave * min(10, .145 / np.sqrt(np.mean(wave**2))))
    sound = np.flatnonzero(abs(wave) > .006)
    wave = wave[max(0, sound[0] - 1400):sound[-1]+4200]
    wave[:120] *= np.linspace(0, 1, 120)
    wave[-300:] *= np.linspace(1, 0, 300)
    assert len(wave) > .4 * sr
    subprocess.run([ffmpeg, "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0", "-b:a", "80k", str(file)],input=wave.astype("<f4").tobytes(),check=True)
    return len(wave)/sr

for i, name in enumerate(args.files or lines):
    file = out / name
    if file.exists() and not args.force:
        continue
    duration = record(lines[name],file)
    print(i+1, name, round(duration,2), lines[name],flush=True)
