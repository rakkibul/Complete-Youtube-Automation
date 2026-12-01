# 06 Upload and schedule

## 1. Why this route

| Route | Result in testing |
|---|---|
| YouTube Data API | Rejected: videos uploaded from unverified API projects are locked to private |
| Operating-system file picker | An agent cannot drive it reliably |
| Browser-extension file upload tools | Capped at a few MB; Shorts here are 100+ MB |
| A separate automated Chrome profile | Works, but needs its own Google sign-in; skipped once the route below worked |
| **Local file server + JavaScript in Studio** | **Works.** The page fetches the MP4 from `localhost`, wraps it in a `File` and sets it on Studio's hidden `input[type=file]` |

## 2. Per-video settings

| Field | Value |
|---|---|
| Title | From the script file (`**Title:**`), with one emoji, under 100 characters |
| Description | From the script file (`## Description`), hashtags at the end, `#shorts` first |
| Audience | Not made for kids |
| Altered or synthetic content | No (animated, not realistic people or events) |
| Category | Per format in `config/channel.json` |
| Visibility | **Schedule** at the slot in `yt-meta.json`. "Public now" only if the owner says so |

## 3. Schedule rule

- One Short per day, Type 1 and Type 2 alternating.
- Time: the target audience's afternoon. Tested: US Eastern 2 to 4 PM, posted at 3 PM ET = **2:00 AM Dhaka** in winter. When US daylight saving starts (2nd Sunday of March) 3 PM EDT is 1:00 AM Dhaka. Recompute for the channel's timezone (`config/channel.json`).
- Studio's date picker uses the browser's local timezone. Verify against the confirmation text Studio shows.
- Before every publish, compare the current time with the window. Never reuse an old "publish now" decision later in the day (in testing this sent a video out at 2:38 AM US time).

## 4. Daily limit (new channel, no phone verification)

- At most **10 uploads per rolling 24 hours**. The 11th is refused with "Daily upload limit reached".
- Count every upload, including ones published now.
- After hitting the limit or any warning: stop. Do not retry early; an early retry once sent the page to phone verification.
- Plan big batches as 10 now, the rest 24 hours later (see docs/07 for the timer).

## 5. Steps

1. Build the list: `python uploader/add_to_schedule.py --root "<channel folder>" --dry`, check the dates, run again without `--dry`. Or edit `uploader/yt-meta.json` by hand (format in `yt-meta.example.json`).
2. Start the server in the background:
   `powershell -NoProfile -ExecutionPolicy Bypass -File uploader\serve.ps1 -Root "<channel folder>"`
   Check: `curl http://localhost:8766/__meta.json` returns 200, and one video URL returns 200.
3. Open `https://studio.youtube.com/channel/<CHANNEL_ID>/videos/short`. If a sign-in page appears, ask the owner to sign in. Keep the page visible.
4. Read the existing rows (`H.rows()` after step 5) so nothing is uploaded twice.
5. Paste `uploader/studio-helpers.js` into the page (JavaScript). It returns `ready`.
6. Test one: `H.batch(['type105'])`. Poll about every 40 s:
   `await new Promise(r=>setTimeout(r,40000)); JSON.stringify({log:LOG, warn:H.warn(), vis:document.visibilityState})`
   A good entry: `{key:"type105", want:"Dec 2026 11 2:00 AM", got:"public on December 11, 2026 at 2:00 AM"}`. Each upload takes 35 to 45 s.
7. If good, run the rest in one call: `H.batch(['type205','type106', ...])` and keep polling until the log ends with `"END"`. Never start a second batch while one runs.
8. Reload the list page and check every row: title, description start, "Scheduled", date. Update `uploader/STATUS.md` (YouTube ID, date) and report to the owner with a table of dates.

## 6. Studio page facts the helper relies on

- Everything is inside shadow DOM; the helper's `H.deep()` searches all shadow roots.
- Title and description are the first two `[contenteditable=true]` boxes; text is set with `execCommand('insertText')`.
- Radios: `VIDEO_MADE_FOR_KIDS_NOT_MFK`, `VIDEO_HAS_ALTERED_CONTENT_NO`, `PUBLIC`. Buttons: `#toggle-button` (Show more), `#next-button`, `#second-container-expand-button` (Schedule), `#datepicker-trigger`, `#done-button`.
- Dropdown items (`tp-yt-paper-item`) exist even when closed; the time list text may contain a narrow no-break space.
- Pick the calendar day first, then the time (picking a day resets the time).
- After Schedule, Studio shows "Your video will be set to public on <date> at <time>": the helper reads it as proof.
- "We're still checking your content" can appear: the helper clicks "Got it" and continues.
- JavaScript calls from the agent may be cut off after about 45 s, and every page load clears the helper: paste it again after any navigation. `H.batch` runs in the background and writes to `window.LOG`.
- Saving edits on an existing video's details page: a JavaScript `.click()` on Save does not save. Focus the Save button and send a real Enter key press, wait 5 to 7 s, then verify.

## 7. Stop conditions

`H.warn()` returns text for: upload limit reached, phone or identity verification, QR scan, suspension, strike, "try again later", leaving Studio. On any of these, stop, report in one line, and wait for the owner. If an upload is refused mid-way, leave the dialog by navigating away; nothing is saved. An interrupted upload can leave a Draft: finish it with "Edit draft", do not upload the file again.
