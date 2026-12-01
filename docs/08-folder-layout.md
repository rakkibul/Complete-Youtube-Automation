# 08 Folder layout

The channel folder (set in `config/channel.json`) has only three folders:

```
<channel folder>/
  Type 1/
    01 - First Story Title.mp4
    02 - Second Story Title.mp4
    ...
    Scripts/
      01 - First Story Title.md
      02 - Second Story Title.md
  Type 2/
    01 - First True Story.mp4
    ...
    Scripts/
  Others/
    Engine/          (a copy or clone of this repo's engine, with npm install)
    Kokoro Voice/    (narrate.py, model files, venv)
    Uploader/        (serve.ps1, helpers, yt-meta.json, STATUS.md)
    Channel Art/     (mascot, profile picture, banner)
    batch-progress.md
```

Rules:

- Number videos in the order they were made: `NN - Title.mp4`, two digits. The script file has the same name with `.md`.
- File names: the story title without emoji or characters Windows does not allow (`\ / : * ? " < > |`).
- Never create one folder per video at the top level.
- When you move files, stop the file server first, update every path in `uploader/yt-meta.json`, restart the server and fetch every file once to prove the paths work. A background process whose working directory is inside a folder keeps that folder locked on Windows; move it out first.
- A Python venv moved to another folder still runs on Windows (`pyvenv.cfg` points at the base Python), but its `pip.exe` launcher may not; use `venv/Scripts/python -m pip`.
