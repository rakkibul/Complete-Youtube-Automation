# 07 Batch production

How to make and publish many videos without the owner watching.

## 1. Plan the batch

1. Agree with the owner: how many of each type, and whether uploads are included.
2. Write a progress file in the channel folder (for example `Others/batch-progress.md`) with one row per video: number, working title, status (idea, script, voice, page, stills ok, rendered, checked, filed, uploaded), notes. Update it after every step, so any agent can resume after a crash, a usage limit or a restart.

## 2. Order of work per video

idea → (Type 2: fact table) → lines file → voice → page → stills of every line → fixes → full render → verify → script file → move to `Type N/NN - Title.mp4` → progress row "filed".

Do videos one at a time end to end. Run long renders in the background and start writing the next script while one renders.

## 3. Scheduled start

If the owner wants it to start later ("at 5 AM"):

- In Claude Code, use a scheduled task / routine with the full brief (counts, formats, quality bar, "finish earlier work first", "do not stop", "no permission needed for routine steps").
- Otherwise, a background command that sleeps until the time works while the agent session stays open:
  `T=$(date -d "2027-01-05 05:00" +%s); sleep $(( T - $(date +%s) )); echo START`
  The agent is woken when it exits.

## 4. Uploads in batches of 10

After 10 uploads, set the next run 24 hours after the first upload of the batch (a sleep timer as above), and record the plan in `uploader/STATUS.md`. When woken: restart the file server if it died, reopen Studio, paste the helper, check the rows, upload the next 10, verify, update STATUS.

## 5. If you are interrupted

Read the progress file and `uploader/STATUS.md`, check what actually exists on disk and in Studio, and continue from the first unfinished step. Never redo an upload without checking the Studio list first.
