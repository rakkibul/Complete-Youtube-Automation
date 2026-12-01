# 01 Setup

Tested on Windows 11. Linux and macOS work for the engine with small path changes (Chrome path, `powershell` server). Commands below are for Git Bash or PowerShell as marked.

## 1. Install

| Tool | Why | Check |
|---|---|---|
| Node.js 20+ | headless Chrome renderer (puppeteer-core) | `node -v` |
| Python 3.12 | voice, music, helper scripts | `python --version` |
| ffmpeg + ffprobe on PATH | encoding, audio, checks | `ffmpeg -version` |
| Google Chrome | WebGL rendering | default path `C:/Program Files/Google/Chrome/Application/chrome.exe`, or set env `CHROME` |
| NVIDIA GPU (optional) | `h264_nvenc` encoding and fast WebGL | without it, change `-c:v h264_nvenc ... -cq 18` in `engine/render.mjs` to `-c:v libx264 -crf 18 -preset slow` |
| Git | this repo | `git --version` |

## 2. One-time steps

```bash
# engine (three.js + puppeteer-core)
cd engine && npm install && cd ..

# Type 1 voice: Microsoft Edge neural TTS (free, needs internet)
python -m pip install edge-tts numpy

# Type 2 voice: Kokoro (offline). Create a venv next to narrate.py
python -m venv voice/kokoro/venv
voice/kokoro/venv/Scripts/python -m pip install -r voice/kokoro/requirements.txt
# model files (about 340 MB, not in git) from the kokoro-onnx releases page:
#   https://github.com/thewh1teagle/kokoro-onnx/releases  (assets kokoro-v1.0.onnx and voices-v1.0.bin)
# put both files in voice/kokoro/
```

Test the voices:

```bash
voice/kokoro/venv/Scripts/python voice/kokoro/samples.py   # writes sample clips of several Kokoro voices
python -m edge_tts --list-voices | head
```

## 3. Config

1. Copy `config/channel.example.json` to `config/channel.json` and fill it in.
2. Copy `uploader/yt-meta.example.json` to `uploader/yt-meta.json` and empty the list (`[]`), or let `uploader/add_to_schedule.py` create it.
3. Make the channel folder with `Type 1/Scripts` and `Type 2/Scripts` (see [08 Folder layout](08-folder-layout.md)).

`config/channel.json`, `uploader/yt-meta.json` and `uploader/STATUS.md` are in `.gitignore` on purpose: they hold your channel's details.

## 4. The browser the agent uses for YouTube Studio

The upload route needs a browser where the agent can (a) click and (b) run JavaScript in the page, and where the owner is signed in to YouTube Studio. The Claude desktop app's built-in browser pane works. Rules:

- The owner signs in. The agent never types a password or code.
- Keep the browser window or pane **visible** while uploading. Hidden pages throttle timers and the date picker breaks.
- The page must be allowed to fetch `http://localhost:8766` (the helpers pass `targetAddressSpace: 'loopback'`).

## 5. Keep the PC awake for long jobs

Rendering 20 videos takes hours. Turn off sleep, keep the agent session open, and keep the laptop lid open.
