"""Kokoro suspense samples: same lines, several deep male voices and blends.
Run with the kokoro venv python:  samples.py <out_dir>
"""
import os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.path.join(HERE, "kokoro-v1.0.onnx"), os.path.join(HERE, "voices-v1.0.bin"))
print("voices:", " ".join(v for v in k.get_voices() if v[1] == "m"))

LINES = [
    "He fills a whole ship with ice... and sends it to the tropics.",
    "The whole city thinks he's lost his mind.",
    "And at first... the laughing looks right.",
]
def blend(a, b, wa):
    return k.get_voice_style(a) * wa + k.get_voice_style(b) * (1 - wa)

VARIANTS = [
    ("1-george-british-storyteller", "bm_george", 0.9),
    ("2-fenrir-deep-american", "am_fenrir", 0.9),
    ("3-onyx-dark", "am_onyx", 0.92),
    ("4-michael-documentary", "am_michael", 0.9),
    ("5-fable-british-calm", "bm_fable", 0.9),
    ("6-blend-george-onyx", ("bm_george", "am_onyx", 0.6), 0.88),
]
for name, voice, speed in VARIANTS:
    v = blend(*voice) if isinstance(voice, tuple) else voice
    parts = []
    for line in LINES:
        audio, sr = k.create(line, voice=v, speed=speed, lang="en-us")
        parts += [audio, np.zeros(int(sr * 0.45), dtype=audio.dtype)]
    wav = os.path.join(OUT, name + ".wav"); sf.write(wav, np.concatenate(parts), sr)
    # light "cinematic" polish: a touch of low end and a small room
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af",
                    "bass=g=3:f=120,aecho=0.8:0.5:35:0.12,loudnorm=I=-16:TP=-1.5",
                    "-b:a", "160k", os.path.join(OUT, name + ".mp3")], check=True)
    os.remove(wav); print("ok", name)
