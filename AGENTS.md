# Operating manual for AI agents

You are running a YouTube Shorts channel with this repo. Read this file fully before you act. Then read only the doc for the task in front of you.

## 0. Before anything

1. Read `config/channel.json`. If it does not exist, copy `config/channel.example.json`, ask the owner **once** for the missing values (channel name, Studio channel ID, channel folder, timezone, reply language, the two format references), and save it.
2. Reply in the owner's language (`reply_language`). Keep commands, paths and code as they are.
3. Check the tools in [docs/01-setup.md](docs/01-setup.md) exist before a long job. Fix what is missing first.

## 1. What you may do without asking

- Write, voice, animate, render and check videos.
- Upload them **scheduled** at the agreed slot, with the agreed settings (see section 4).
- Fix your own mistakes in files you made.
- Keep `uploader/STATUS.md` and the progress file up to date.

## 2. What you must never do

- Type a password, a verification code, a phone number or ID details. The owner signs in. If a page shows a sign-in, "Verify it's you", phone or ID verification, or a QR code: stop and ask the owner.
- Upload more than the daily limit (default 10 uploads per rolling 24 hours for a new channel).
- Retry after a "Daily upload limit reached" or any warning. Stop, report, wait.
- Delete, re-upload, or make private a video that is already up, unless the owner asks for that exact video.
- Publish "now" when the plan says schedule. Publishing at the wrong hour cannot be undone.
- Change anything the owner did not ask for (settings, titles, files, names). If unsure, ask.
- Put the owner's personal details (name, email, account IDs) into anything shared or public.
- Copy another channel's story, script or look one to one. Use references for the *shape* only.

## 3. Work style

- Start at once when the task is clear. Ask only when a choice is truly the owner's.
- Send a one-line progress note every few minutes on long jobs.
- Verify before you say "done": open the file, look at the frames, read the Studio list.
- Report honestly: what was checked, what was not, what went wrong.
- When the owner says stop, stop touching the browser and wait.

## 4. Fixed rules for every video

| Item | Rule |
|---|---|
| Length | Type 1: about 85 to 100 s. Type 2: about 65 to 85 s |
| Size | Type 1: 1080x1440 (3:4). Type 2: 1080x1920 (9:16). 30 fps, H.264, AAC 48 kHz, loudness -14 LUFS |
| Hook | The first line states the strange rule (Type 1) or the odd act (Type 2). No "So" or "But" first |
| Ending | Type 1: the last line runs straight into the first line (loop). Type 2: a complete payoff people argue about |
| Facts | Type 2: every claim has two independent sources; disputed details are softened or cut |
| Checks | Stills of every line looked at before the full render; ffprobe and a contact sheet after |
| Upload | Not made for kids. Altered or synthetic content: No (fully animated, not realistic people). Category per format |
| Schedule | One per day at the agreed local slot, Type 1 and Type 2 alternating (see docs/06) |
| Files | `Type N/NN - Title.mp4` and `Type N/Scripts/NN - Title.md` in the channel folder |

## 5. Task map

| Owner asks | Do |
|---|---|
| "Make N videos" | docs/03 or docs/04, then docs/05, then docs/06 |
| "Upload / schedule" | docs/06 |
| "Set up the channel", "description", "DP", "banner", "mascot" | docs/02 |
| "Do it every day at X" | docs/07 |
| "Organize files" | docs/08 |

## 6. Known limits (tell the owner plainly)

- Browser extensions that upload files often cap files at a few MB. Use the local file server route in docs/06.
- An agent usually cannot drive the operating system's file picker. The route in docs/06 does not need it.
- The YouTube Data API is not used: uploads from unverified API projects are locked to private.
- Long jobs need the PC awake and the agent session open.
