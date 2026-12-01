"""Add new videos to uploader/yt-meta.json with the next free daily slots.

Usage:
  python uploader/add_to_schedule.py --root "D:/Youtube/YourChannel" [--time "2:00 AM"] [--start 2027-01-05] [--dry]

It looks for "Type 1/NN - Title.mp4" and "Type 2/NN - Title.mp4" under --root that are not in yt-meta.json yet,
reads the title and description from "Type N/Scripts/NN - Title.md", alternates Type 1 and Type 2,
and gives each one the next day after the last scheduled day (one per day at --time).

Script .md format it reads (written by tools/script_md.py):
  **Title:** <YouTube title with emoji>
  ## Description
  <one paragraph with hashtags>
"""
import argparse, datetime as dt, glob, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
META = os.path.join(HERE, "yt-meta.json")
CFG = os.path.join(HERE, "..", "config", "channel.json")
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

ap = argparse.ArgumentParser()
ap.add_argument("--root", required=True)
ap.add_argument("--time", default=None)
ap.add_argument("--start", default=None, help="first date YYYY-MM-DD if the list is empty")
ap.add_argument("--dry", action="store_true")
a = ap.parse_args()

cfg = json.load(open(CFG, encoding="utf-8")) if os.path.exists(CFG) else {}
fmt = cfg.get("formats", {})
time_slot = a.time or cfg.get("schedule", {}).get("local_time", "2:00 AM")
meta = json.load(open(META, encoding="utf-8")) if os.path.exists(META) else []
known = {m["file"] for m in meta}


def read_md(md):
    s = open(md, encoding="utf-8").read() if os.path.exists(md) else ""
    t = re.search(r"^\*\*Title:\*\*\s*(.+)$", s, re.M)
    d = re.search(r"^## Description\s*\n+(.+)$", s, re.M)
    return (t.group(1).strip() if t else None), (d.group(1).strip() if d else None)


def last_date():
    days = [dt.date(int(m["month"].split()[1]), MONTHS.index(m["month"].split()[0]) + 1, int(m["day"]))
            for m in meta if m.get("vis") == "schedule"]
    return max(days) if days else None


new = {1: [], 2: []}
for n in (1, 2):
    for f in sorted(glob.glob(os.path.join(a.root, f"Type {n}", "*.mp4"))):
        rel = os.path.relpath(f, a.root).replace(os.sep, "/")
        if rel in known:
            continue
        name = os.path.splitext(os.path.basename(f))[0]
        title, desc = read_md(os.path.join(a.root, f"Type {n}", "Scripts", name + ".md"))
        if not title or not desc:
            print("SKIP (no **Title:** or ## Description in script):", rel)
            continue
        new[n].append({"rel": rel, "title": title, "desc": desc, "num": name.split(" - ")[0]})

order = []
while new[1] or new[2]:
    for n in (1, 2):
        if new[n]:
            order.append((n, new[n].pop(0)))

day = last_date()
day = day + dt.timedelta(days=1) if day else (dt.date.fromisoformat(a.start) if a.start else dt.date.today() + dt.timedelta(days=1))
for n, v in order:
    meta.append({"key": f"type{n}{v['num']}", "file": v["rel"], "title": v["title"], "desc": v["desc"],
                 "category": fmt.get(f"type{n}", {}).get("category", "Film & Animation" if n == 1 else "Education"),
                 "vis": "schedule", "month": f"{MONTHS[day.month - 1]} {day.year}", "day": day.day, "time": time_slot})
    print(f"{day}  {time_slot}  type{n}  {v['title']}")
    day += dt.timedelta(days=1)

if not order:
    print("nothing new")
elif not a.dry:
    json.dump(meta, open(META, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("saved", META)
