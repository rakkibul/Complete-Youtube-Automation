# 04 Type 2 videos: true stories

Someone does something that looks silly; people laugh; for a while the doubters look right; a clue; a visible payoff proves the hero right; one simple true reason. Look: big white round-head stick figures in colorful 3D scenes, 9:16, white word captions with a black outline, a cut every 1 to 2 seconds.

## 1. Find and check the story

Follow `skills/true-story-shorts/SKILL.md` exactly. (In Claude Code, copy that folder to `~/.claude/skills/` so it can be called as a skill; other agents just read it.)

Must-haves:

- Search the web for every fact. Never answer from memory.
- Every claim gets **two independent sources** (encyclopedia, museum, university, newspaper of record, book). One blog copying another counts as one.
- Label each claim true, disputed or myth. Disputed numbers become the safe version ("about 100 tons") or are cut. If the central event is a myth, drop the story.
- Dialogue may be dramatized; dates, numbers and outcomes may not.
- Check that a big channel has not told the same story the same way.

Examples of careful wording from the tested run: a famous quote without a solid primary source became "reportedly"; a doctor's pump-handle story kept the fact that the outbreak was already falling; a title that claimed more than the sources ("stopped cholera") was replaced with a safe one.

## 2. Script

About 65 to 85 seconds, 22 to 30 lines, present tense, spoken. First line = the odd act. The narrator gives the reason near the end. The last line is a complete payoff people will argue about (no loop). Save in `engine/t2_05_lines.txt`.

## 3. Voice and music

```bash
cd engine
../voice/kokoro/venv/Scripts/python ../voice/kokoro/narrate.py t2_05_lines.txt . t2_05_ am_fenrir 0.9
T=$(python -c "import json;print(json.load(open('t2_05_timing.json'))['total']+1)")
python music_pluck.py $T t2_05_music.wav      # light original pizzicato loop
```

`narrate.py` trims each line, spreads word timings by word length and punctuation pauses (Kokoro gives none), adds a light bass and room echo, and writes 48 kHz mono.

## 4. The 3D page

Copy `engine/example_t2.html` to `engine/t2_05.html` and change:

1. `boot({ timing: "t2_05_timing.json", ... })`.
2. Scenes: each place is a `sceneGroup(k)` (placed at x = k·500 so scenes never see each other). Environment presets in `ENV`: winter, day, tropical, overcast, indoor, night, dusk, golden, studio. Textures in `TEX`: planks, bricks, stones, snow, sand, grass, dirt, cobble, wallpaper. Builders: `ground`, `water`, `ship`, `house`, `palm`, `pine`, `tree`, `horse`, `cow`, `paperTex` (newspaper props), `signTex`.
3. Characters: `stick(parent, x, z, options)` and `setLook(c, {pose, ...})`. Poses: down, walk, sit, cheer, point, pointL, hold, holdUp, hips, shrug, facepalm, wave, think, ear. Extras: props, dress, beard, mustache, glasses, hats.
4. `SHOT(p, sh, t)` returns `{ k, env, pos, look, fov }` per shot; `PLAN` lists shots per line; `animate(t)` moves things.

## 5. Check, render, file

See [05 Render and QC](05-render-and-qc.md) (use `VW=1080 VH=1920`). Then write the script file with `tools/script_md.py` (type 2: title, idea sentence, fact table with links, description) into `Type 2/Scripts/NN - Title.md`, and move the MP4 to `Type 2/NN - Title.mp4`.

Description pattern: one or two sentences with the year, the laugh and the payoff, then `#shorts #history #truestory #animation`.
