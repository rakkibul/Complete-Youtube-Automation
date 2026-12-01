# 02 Channel setup

Do this once for a new channel, and again whenever the owner asks for a change. Change only what the owner asked for.

## 1. Settings checklist (YouTube Studio)

Check each item, report what you found, and change only what the owner approves.

| Where in Studio | Item | Recommended |
|---|---|---|
| Customization → Profile | Name, handle | The owner's choice. Changing them has limits (twice in 14 days) |
| Customization → Profile | Description | See section 2 |
| Customization → Profile | Picture | Mascot close-up, see section 4 |
| Customization → Profile | Banner | Channel name + mascot scene, see section 5 |
| Settings → Upload defaults | Category, language | The main format's category; English if the narration is English |
| Settings → Channel → Advanced | Audience | "No, set this channel as not made for kids" unless it really is for kids |
| Settings → Channel → Basic info | Country | The owner's country |
| Settings → Channel → Feature eligibility | Intermediate/advanced features | Needs phone verification: the **owner** decides and does it, never the agent |

## 2. Description

Short, plain, and it says what a viewer gets and how often. Template:

```
<CHANNEL> makes short animated stories, a new one every day.

🌕 Strange little worlds: blocky towns with rules that must never break, until one night they do.
📜 True history: real people the world laughed at, who turned out to be right. Every fact is checked against two sources.

Subscribe for a new story every day.
```

To set it: open `https://studio.youtube.com/channel/<CHANNEL_ID>/editing/profile`, click into the Description box with the browser tool and type the text (or paste `uploader/studio-channel.js` and run `C.setDescription(text)`), click **Publish**, reload, and read the box back.

## 3. Mascot

`channel-art/mascot.html` is a self-contained three.js page: a blocky storyteller character on a floating island at night, with poses (Idle, Wave, Cheer, Say hello), pointer head-tracking and a "Profile picture view" crop preview.

- Change colors in the `C = { ... }` material block (jacket, scarf, hair, skin), the props (lantern, satchel, pin) and the page text.
- Ask the owner what they want the mascot to be **before** you name it or pick an animal or person. In the tested run the owner rejected an animal mascot with an invented name and asked for a human one with no name except the channel's.
- Show it to the owner (an HTML artifact or a local preview) before using it on the channel.

## 4. Profile picture

```bash
node channel-art/dp-render.mjs                     # dp_idle.png and dp_wave.png, about 1200x1200
ffmpeg -i channel-art/dp_wave.png -vf "crop=1208:1208:0:1,scale=1024:1024:flags=lanczos" channel-art/channel-dp.png
```

YouTube needs a PNG or static GIF, at least 98x98, at most 4 MB. It is shown as a circle: keep the face in the middle.

## 5. Banner

```bash
CHANNEL_NAME="MY CHANNEL" node channel-art/banner-render.mjs guides   # banner-guides.png with safe-area boxes
CHANNEL_NAME="MY CHANNEL" node channel-art/banner-render.mjs          # channel-banner.png (2560x1440)
```

Safe areas at 2560x1440:

| Device | Visible area |
|---|---|
| TV | the whole image |
| Desktop | full width, y 508 to 931 (a 2560x423 band) |
| Every device (phones too) | x 507 to 2053, y 508 to 931 (1546x423) |

Put the channel name and the mascot inside the every-device box. The name uses a bold comic font (Bangers) with a white face, a dark outline and an offset 3D extrusion in the brand color; edit `.logo` in `banner.html` to change it. Show the guides version to yourself, then the clean version to the owner.

## 6. Upload the images without the file picker

1. Start the file server with `-Root` set to the folder that holds the PNGs (for example the repo root):
   `powershell -NoProfile -ExecutionPolicy Bypass -File uploader\serve.ps1 -Root "<repo folder>"`
2. Open `https://studio.youtube.com/channel/<CHANNEL_ID>/editing/profile`, paste `uploader/studio-channel.js` into the page.
3. `await C.uploadImage("picture", "channel-art/channel-dp.png")` → a crop dialog opens → click **Done** (real click) → click **Publish**.
4. `await C.uploadImage("banner", "channel-art/channel-banner.png")` → **Done** → **Publish**.
5. Reload the page and run `C.read()`: the picture and banner `src` should now be `yt3.ggpht.com/...` images. Open the public channel page and look.

The small avatar in Studio's top bar can show the old picture for a few minutes. That is normal.
