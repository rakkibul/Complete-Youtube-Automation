"""Narrate a script line by line with Kokoro and write word timings for the renderer.

Usage (kokoro venv python):
  narrate.py <lines.txt> <out_dir> <prefix> [voice=am_fenrir] [speed=0.9] [gap=0.18]
Writes <out_dir>/<prefix>narration.wav and <out_dir>/<prefix>timing.json
(same format as the edge-tts voice.py: {total, lines:[{text,start,dur,words:[{w,t,d}]}]}).
Kokoro gives no word timestamps, so each line's words are spread over its
trimmed speech span, weighted by word length plus punctuation pauses.
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
lines_file, out_dir, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
voice = sys.argv[4] if len(sys.argv) > 4 else "am_fenrir"
speed = float(sys.argv[5]) if len(sys.argv) > 5 else 0.9
GAP = float(sys.argv[6]) if len(sys.argv) > 6 else 0.18
lines = [l.strip() for l in open(lines_file, encoding="utf-8") if l.strip()]
k = Kokoro(os.path.join(HERE, "kokoro-v1.0.onnx"), os.path.join(HERE, "voices-v1.0.bin"))


def trim(a, sr, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    s = max(0, idx[0] - int(0.03 * sr)); e = min(len(a), idx[-1] + int(0.12 * sr))
    return a[s:e]


def weights(words):
    out = []
    for w in words:
        n = len(re.sub(r"[^A-Za-z0-9']", "", w)) + 2.0
        out.append(n)
    return out


def pauses(words):
    return [0.28 if re.search(r"[.!?:]$", w) else 0.14 if re.search(r"[,;]$", w) else 0.0 for w in words]


chunks, timing, t = [], [], 0.0
sr = 24000
for i, line in enumerate(lines):
    audio, sr = k.create(line, voice=voice, speed=speed, lang="en-us")
    audio = trim(audio, sr)
    d = len(audio) / sr
    words = line.split()
    wts, ps = weights(words), pauses(words)
    speak = max(0.2, d - 0.12 - sum(ps[:-1]))
    unit = speak / sum(wts)
    wt, cur = [], 0.0
    for w, ww, pp in zip(words, wts, ps):
        wd = ww * unit
        wt.append({"w": w, "t": round(t + cur, 3), "d": round(wd, 3)})
        cur += wd + pp
    gap = GAP + (0.12 if line.endswith(("?", "!")) else 0)
    timing.append({"i": i, "text": line, "start": round(t, 3), "dur": round(d + gap, 3), "words": wt})
    chunks += [audio, np.zeros(int(sr * gap), dtype=audio.dtype)]
    t += d + gap
    print(f"{i:02d} {d:5.2f}s  {line}")

raw = os.path.join(out_dir, prefix + "narration_raw.wav")
sf.write(raw, np.concatenate(chunks), sr)
# same light polish as the chosen sample: low end + small room, 48 kHz mono
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", "bass=g=3:f=120,aecho=0.8:0.5:35:0.12",
                "-ar", "48000", "-ac", "1", os.path.join(out_dir, prefix + "narration.wav")], check=True)
os.remove(raw)
with open(os.path.join(out_dir, prefix + "timing.json"), "w", encoding="utf-8") as f:
    json.dump({"voice": voice, "speed": speed, "total": round(t, 3), "lines": timing}, f, indent=1)
print(f"TOTAL {t:.2f}s")
