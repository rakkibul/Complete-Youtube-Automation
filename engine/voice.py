"""Generate the narration line by line with edge-tts and record word timings.

Usage: python voice.py <voice> <rate> <lines.txt> <prefix>
   e.g. python voice.py en-US-AndrewNeural +6% example_t1_lines.txt example_t1
Writes <prefix>_audio/line_XX.mp3, <prefix>_narration.wav and <prefix>_timing.json (in this folder)
"""
import asyncio, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LINES = []  # read from the lines file (one spoken line per row)
GAP = 0.12  # seconds of silence after each line


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", path], capture_output=True, text=True)
    return float(out.stdout.strip())


async def one(voice, rate, text, path):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(path, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"w": chunk["text"], "t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7})
    return words


async def main():
    voice = sys.argv[1] if len(sys.argv) > 1 else "en-US-AndrewNeural"
    rate = sys.argv[2] if len(sys.argv) > 2 else "+6%"
    global LINES
    prefix = ""
    if len(sys.argv) > 4:
        LINES = [l.strip() for l in open(sys.argv[3], encoding="utf-8") if l.strip()]
        prefix = sys.argv[4] + "_"
    adir = os.path.join(HERE, prefix + "audio")
    os.makedirs(adir, exist_ok=True)
    timing, t, parts = [], 0.0, []
    for i, line in enumerate(LINES):
        p = os.path.join(adir, f"line_{i:02d}.mp3")
        words = await one(voice, rate, line, p)
        d = duration(p)
        if words:  # trim the trailing silence edge-tts adds, keep a small tail
            d = min(d, words[-1]["t"] + words[-1]["d"] + 0.22)
        timing.append({"i": i, "text": line, "start": round(t, 3), "dur": round(d + GAP, 3),
                       "words": [{"w": w["w"], "t": round(t + w["t"], 3), "d": round(w["d"], 3)} for w in words]})
        wav = p[:-4] + ".wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-t", f"{d:.3f}", "-af", "afade=t=out:st=%.3f:d=0.08" % max(0, d - 0.08),
                        "-ar", "24000", "-ac", "1", wav], check=True)
        parts.append(wav)
        t += d + GAP
        print(f"{i:02d} {d:5.2f}s {len(words):2d}w  {line}")
    # concatenate with a short silence after each line
    lst = os.path.join(HERE, prefix + "concat.txt")
    sil = os.path.join(adir, "gap.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", str(GAP), sil], check=True)
    with open(lst, "w") as f:
        for p in parts:
            f.write(f"file '{p}'\nfile '{sil}'\n")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-ar", "48000", "-ac", "1", os.path.join(HERE, prefix + "narration.wav")], check=True)
    with open(os.path.join(HERE, prefix + "timing.json"), "w", encoding="utf-8") as f:
        json.dump({"voice": voice, "rate": rate, "total": round(t, 3), "lines": timing}, f, indent=1)
    print(f"TOTAL {t:.2f}s")


asyncio.run(main())
