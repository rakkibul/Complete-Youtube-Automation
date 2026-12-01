# 05 Render and QC

All commands run in `engine/`. `PAGE` is the HTML page, `PREFIX` the file prefix of its lines/timing/music, `VW`/`VH` the size (Type 1 1080x1440 is the default; Type 2 needs `VW=1080 VH=1920`).

## 1. Stills of every line (before the full render)

```bash
PAGE=t1_05.html PREFIX=t1_05_ node grab.mjs stills $(python -c "print(','.join(f'{i}.5' for i in range(36)))")
./sheet.sh t1_05_stills t1_05_sheet.jpg 8
```

`grab.mjs stills` takes items like `12` (line 12 at 30 %) or `12.8` (line 12 at 80 %). `sheet.sh` tiles them into one contact sheet. **Look at it** and fix before rendering:

| Problem seen in testing | Fix |
|---|---|
| Camera inside a wall, roof or tree; subject hidden | Move the camera or the object; raise the camera |
| Glare: a light or glow washes out the frame | Lower the emissive/bloom or the light intensity for that shot |
| Subject too small or off frame | Closer `pos`, lower `fov`, aim `look` at the subject |
| A moving object jumps between frames | Drive it with a function of time `x(t)`, not the previous frame's value |
| Sparse or flat-looking object (lattice, leaf) | Thicker parts, repeated textures, a two-sided or per-face material |
| Wrong mood for the line | Change the env preset or exposure for that shot |

Re-grab only the fixed lines, look again, then render.

## 2. Full render

```bash
PAGE=t1_05.html PREFIX=t1_05_ node render.mjs full "<channel folder>/Type 1/06 - Title.mp4" > t1_05_render.log 2>&1
PAGE=t2_05.html PREFIX=t2_05_ VW=1080 VH=1920 node render.mjs full "<channel folder>/Type 2/06 - Title.mp4" > t2_05_render.log 2>&1
```

What it does: a local web server serves `engine/`, headless Chrome renders each frame at 30 fps (`window.renderFrame(t)`), frames are piped to ffmpeg (H.264 NVENC, CQ 18, high profile, yuv420p, faststart). Audio: the narration (high-pass, gentle compressor) plus music at 32 % volume, then loudness normalized to -14 LUFS, AAC 192k 48 kHz. If `<PREFIX>music.wav` does not exist, an original low ambient drone is generated (Type 1); Type 2 uses the pizzicato loop made in docs/04. Run long renders in the background and read the log.

## 3. Check the file

```bash
./verify.sh "<channel folder>/Type 1/06 - Title.mp4" t1_05_vsheet.jpg 8
```

It prints width, height, frame rate, frame count, audio codec and rate, duration and size, and writes a contact sheet of one frame every 5 seconds. Pass when: right size, 30/1 fps, AAC 48000, duration matches the timing total, and the sheet has no black, frozen or broken frames. Look at the sheet yourself.
