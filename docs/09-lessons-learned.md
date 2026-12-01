# 09 Lessons learned

Real mistakes from the tested run. Each one has a rule elsewhere in these docs.

| What happened | Rule now |
|---|---|
| A video was published "now" in the afternoon because an earlier plan said "public now" (made at the right hour). It went out at 2:38 AM US time | Always schedule; check the clock against the window right before publishing |
| An upload batch was retried before 24 hours had passed; the page went to phone verification | 10 uploads per rolling 24 h; never retry early |
| Descriptions uploaded as only hashtags because the text file had Windows line endings | Normalize `\r\n` to `\n`; read one description back in Studio after the first upload |
| A JavaScript click on "Save" in the video details page did nothing | Focus the button and send a real Enter key press, then verify |
| Uploading through a browser extension failed for files over a few MB | Local file server + `fetch` + `DataTransfer` on Studio's file input |
| The agent invented a mascot species and name the owner did not want | Ask before naming or choosing what the mascot is |
| A banner title font did not match what the owner had in mind | Ask for a reference (a channel whose logo they like), look at it, then match the style |
| Files were spread over one folder per video; the owner wanted one folder per type, numbered | See docs/08 |
| Camera shots inside walls, glare washing out frames, objects jumping between frames | Stills of every line before the full render (docs/05) |
| A title claimed more than the sources support | Titles follow the fact table too |
| The agent changed things the owner had not asked for | Change only what is asked; ask when unsure |
| A background timer's working directory locked a folder during a reorganize | Start long background commands from the channel root |
