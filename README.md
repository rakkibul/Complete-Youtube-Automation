# Complete YouTube Automation

A tested, end-to-end kit an AI agent (Claude, or any other LLM that can run shell commands and drive a browser) can follow to run a YouTube Shorts channel almost by itself:

1. **Find and write** a story (two formats, with hook/loop rules and two-source fact checking).
2. **Voice** it (free neural TTS: edge-tts or Kokoro, with word timings).
3. **Animate** it in 3D (three.js scenes rendered frame by frame in headless Chrome, 30 fps, bloom, captions).
4. **Check** every shot and the final file.
5. **Upload and schedule** it in YouTube Studio (no API, no quota, no "private only" lock).
6. **Set up the channel**: description, mascot, profile picture, banner.
7. **Repeat** as a daily or batch job.

Nothing here is tied to one channel. Your channel's details go in `config/channel.json` (copied from `config/channel.example.json`), and your videos live in your own channel folder.

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js](https://img.shields.io/badge/three.js-r160-black) ![Node](https://img.shields.io/badge/node-20%2B-339933) ![Python](https://img.shields.io/badge/python-3.12-3776AB) ![Works with](https://img.shields.io/badge/agents-Claude%20%7C%20any%20LLM-8A2BE2)

## What the output looks like

Frames rendered straight from the two example pages in `engine/` (word-by-word captions are drawn by the engine).

**Type 1: fantasy-rule loop story** (1080x1440, blocky toy look, bloom, yellow captions)

![Type 1 example frames](docs/images/type1-example.jpg)

**Type 2: true story** (1080x1920, round-head stick figures, colorful 3D scenes, white captions)

![Type 2 example frames](docs/images/type2-example.jpg)

**Channel art: a 3D mascot, profile picture and banner** made by `channel-art/` (the name is a placeholder)

<img src="docs/images/mascot.jpg" width="200" alt="Mascot profile picture"> <img src="docs/images/banner.jpg" width="600" alt="Banner with safe-area layout">

## Pipeline

```
idea / true story ──► script (hook + loop, or 2-source fact table)
        │
        ▼
voice (edge-tts or Kokoro, word timings) ──► 3D page (three.js) ──► stills of every line ──► fixes
                                                                              │
                                                                              ▼
            YouTube Studio ◄── upload + schedule ◄── file checks ◄── full render (30 fps, NVENC, -14 LUFS)
```

## Start here

| You are | Read |
|---|---|
| An AI agent asked to run the channel | [AGENTS.md](AGENTS.md) first, then the doc for the task |
| A person setting it up | [docs/01-setup.md](docs/01-setup.md) |

## Docs

| Doc | What it covers |
|---|---|
| [01 Setup](docs/01-setup.md) | Tools to install, one-time steps, config |
| [02 Channel setup](docs/02-channel-setup.md) | Settings checklist, description, mascot, profile picture, banner |
| [03 Type 1 videos](docs/03-type1-videos.md) | Fantasy-rule loop stories: idea, hook, loop, voice, 3D page |
| [04 Type 2 videos](docs/04-type2-videos.md) | True stories: research, fact check, voice, 3D page |
| [05 Render and QC](docs/05-render-and-qc.md) | Stills, full render, file checks, contact sheets |
| [06 Upload and schedule](docs/06-upload-and-schedule.md) | Studio upload route, settings per video, schedule rules, limits |
| [07 Batch production](docs/07-batch-production.md) | Making many videos unattended, timers, resuming |
| [08 Folder layout](docs/08-folder-layout.md) | Where every file goes |
| [09 Lessons learned](docs/09-lessons-learned.md) | Mistakes already made, so you don't repeat them |

## Repo map

```
engine/        render.mjs, grab.mjs, t1engine.js, t2engine.js, voice.py, music_pluck.py,
               verify.sh, sheet.sh, example_t1.*, example_t2.*  (npm install here)
voice/kokoro/  narrate.py (Kokoro TTS with word timings), samples.py, requirements.txt
uploader/      serve.ps1 (local file server), studio-helpers.js (upload + schedule),
               studio-channel.js (description, picture, banner), add_to_schedule.py, yt-meta.example.json
channel-art/   mascot.html (3D mascot), dp-render.mjs, banner.html, banner-render.mjs
tools/         script_md.py (script file per video)
skills/        true-story-shorts/SKILL.md (story finding + fact-check skill)
config/        channel.example.json
```

## What it was tested on

Windows 11, Node 22+, Python 3.12, ffmpeg with NVIDIA NVENC, Google Chrome, YouTube Studio in a browser the agent can run JavaScript in (the Claude desktop app's built-in browser). A batch of 20 Shorts (about 65 to 100 s each) was written, voiced, rendered, checked and scheduled with this kit.
