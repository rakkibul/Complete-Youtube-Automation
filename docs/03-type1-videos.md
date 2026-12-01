# 03 Type 1 videos: fantasy-rule loop stories

A short told by "we" or "I" about a world with one strange rule ("Every night, the moon counts us."). Something breaks the rule, it escalates, and the last line runs straight back into the first so the Short loops. Look: blocky toy-like 3D characters and towns, warm bloom, one big yellow word on screen at a time, a cut about every 2 seconds.

## 1. Idea

- One rule, said in the first line, that can be drawn in one picture.
- The narrator is inside the world and treats the rule as normal.
- Check the reference channel's titles (from `config/channel.json`) and make sure the rule is not already one of its stories. Original stories only.
- 30 to 40 lines, 85 to 100 seconds spoken.

## 2. Script rules

| Part | Rule |
|---|---|
| Line 1 (hook) | The rule itself, plain and short. No "So", no "But" |
| Lines 2 to 10 | How everyone lives with the rule (small, visual details) |
| Middle | Something goes wrong for the narrator; stakes rise each line |
| Last line | Unfinished, and it completes into line 1 when the video restarts (the loop) |
| Style | Short spoken sentences, every one grammatical, no line over about 15 words |

Save one spoken line per row in `engine/<name>_lines.txt`.

## 3. Voice

```bash
cd engine
python voice.py en-US-AndrewNeural +6% t1_05_lines.txt t1_05
```

It writes `t1_05_audio/`, `t1_05_narration.wav` and `t1_05_timing.json` (per-line start/duration and per-word timings for the captions). Keep the same voice for every Type 1 video.

## 4. The 3D page

Copy `engine/example_t1.html` to `engine/t1_05.html` and change:

1. `boot({ timing: "t1_05_timing.json", seed, sky, fog, hemi, key, exposure, bloom, shadowBox })`: the world's light and mood.
2. The world: `ground`, `house`, `pine`, `roundTree`, `rock`, `mountain`, `lamp`, `clouds`, `water`, `glowSprite`, and characters with `makeChar`, `crowd`, `grid`, `setFace`, `pose` (all from `t1engine.js`).
3. `SH`: named camera shots. Each returns `{ pos, look, fov }` for a progress `p` (0 to 1) inside its line.
4. `PLAN`: one entry per script line, each a list of shots, for example `[{ s: "crowdWide" }, { s: "frontRow" }]`. Two shots in one line = a cut halfway.
5. `update(t)`: animation per time (characters walking, the sun moving). Use time functions, not values from the previous frame, so any frame can be rendered alone.

Engine facts: 1080x1440, EffectComposer with UnrealBloom and an 8x MSAA render target, captions drawn by the engine (one yellow word at a time, Lilita-style), `prog(i, t)` and `progRange(i0, i1, t)` give a line's progress.

## 5. Check, render, file

See [05 Render and QC](05-render-and-qc.md). Then write the script file with `tools/script_md.py` (type 1: title, hook, loop, description) into `Type 1/Scripts/NN - Title.md`, and move the MP4 to `Type 1/NN - Title.mp4`.

Description pattern: the first two lines of the story, then `#shorts #story #animation` plus one topic tag.
