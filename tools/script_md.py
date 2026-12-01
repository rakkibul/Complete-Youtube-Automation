"""Write the script file that sits next to every finished video.

Usage: python tools/script_md.py spec.json
spec.json:
{
  "out": "D:/Youtube/YourChannel/Type 2/Scripts/02 - The Ditch.md",
  "type": 2,
  "title": "They Laughed at His Ditch 🚣",          <- the YouTube title (uploader/add_to_schedule.py reads it)
  "alt_titles": ["Jefferson Called This Canal Madness"],
  "lines_file": "engine/example_t2_lines.txt",
  "timing_file": "engine/example_t2_timing.json",   <- optional, for the length
  "hook": "why the first line stops the scroll",     <- Type 1
  "loop": "how the last line runs into the first",   <- Type 1
  "idea_sentence": "one sentence, at most 400 chars", <- Type 2
  "facts": [["claim", "true|disputed|myth", [["Source name", "https://..."], ["Source 2", "https://..."]]]],  <- Type 2
  "description": "One paragraph. #shorts #history #truestory #animation"
}
"""
import json, os, sys

s = json.load(open(sys.argv[1], encoding="utf-8"))
lines = [l.strip() for l in open(s["lines_file"], encoding="utf-8") if l.strip()]
length = ""
if s.get("timing_file") and os.path.exists(s["timing_file"]):
    length = f"{json.load(open(s['timing_file']))['total']:.1f} s · "
o = [f"# {s['title']}", "", f"**Title:** {s['title']}"]
if s.get("alt_titles"):
    o.append("**Other title ideas:** " + " / ".join(s["alt_titles"]))
o.append(f"**Length:** {length}{len(lines)} lines · {sum(len(l.split()) for l in lines)} words")
if s["type"] == 1:
    o += ["", "## Hook", s.get("hook", ""), "", "## Loop", s.get("loop", "")]
o += ["", "## Script"] + lines
if s["type"] == 2:
    idea = s.get("idea_sentence", "")
    o += ["", f"## Idea sentence ({len(idea)} chars)", idea, "", "## Fact check", "| Claim | Status | Sources |", "|---|---|---|"]
    for claim, status, src in s.get("facts", []):
        o.append(f"| {claim} | {status} | " + (", ".join(f"[{n}]({u})" for n, u in src) or "—") + " |")
o += ["", "## Description", s["description"], ""]
os.makedirs(os.path.dirname(s["out"]), exist_ok=True)
open(s["out"], "w", encoding="utf-8").write("\n".join(o))
print("wrote", s["out"])
