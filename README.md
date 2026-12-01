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
