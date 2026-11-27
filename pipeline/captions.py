#!/usr/bin/env python3
"""Word-by-word captions (like the reference shorts): one word at a time, a short function word rides with the next
word ("no Pico", "a Ana"), trailing punctuation kept, white bold text with a dark outline at ~70 % of the height.
Times come from work/phrases.json (the narration timing the picture uses); each caption appears 2 frames before its word.
  python3 captions.py work/phrases.json work/captions.ass [work/caption_pos.json]
caption_pos.json moves the captions of chosen shots off the default height, where a face or a shirt number sits on
the caption line: {"<shot id>": y, ...}, shots as in timeline.json next to phrases.json."""
import json
import os
import sys

src, out = sys.argv[1], sys.argv[2]
POS = {int(k): v for k, v in json.load(open(sys.argv[3])).items()} if len(sys.argv) > 3 else {}
SHOTS = json.load(open(os.path.join(os.path.dirname(src), "timeline.json")))["shots"] if POS else []
def cap_y(t):
    for s in SHOTS:
        if s["fa"] / 30 <= t < s["fb"] / 30:
            return POS.get(s["id"], 1350)
    return 1350
doc = json.load(open(src, encoding="utf-8"))
DUR = doc["duration"]
LEAD = 2 / 30
SHORT = {"o", "a", "os", "as", "e", "é", "de", "da", "do", "no", "na", "em", "um", "pra", "às", "com", "que", "eu", "lá", "se", "ver"}

# words with their phrase-final punctuation
W = []
PH = doc["phrases"]
for pi, p in enumerate(PH):
    end = p["text"][-1] if p["text"][-1] in ".,:;!?" else ""
    nx = PH[pi + 1] if pi + 1 < len(PH) else None
    if end == "." and nx is not None and nx["text"][:1].islower():
        end = "..."   # the phrase trails off into the next one ("prejudicado... tinha um plano")
    for i, w in enumerate(p["words"]):
        W.append({"t": w["w"] + (end if i == len(p["words"]) - 1 else ""), "a": w["a"], "b": w["b"], "ph": id(p), "last": i == len(p["words"]) - 1})

short = lambda w: w["t"].lower().strip(".,:;!?") in SHORT
# key words in yellow: the shouted words (CAPS in the script), the numbers, and a few punchlines
import os as _os
# palavras destacadas em amarelo: uma por linha em work/keywords.txt (fallback: exemplo da Torre Eiffel)
_kw = _os.path.join("work", "keywords.txt")
KEY = ({l.strip().lower() for l in open(_kw, encoding="utf-8") if l.strip()} if _os.path.exists(_kw)
       else {"vendeu", "sucata", "propina", "alcatraz", "vendedor", "falsifica"})
YEL, WHT = "{\\c&H3ACFF4&}", "{\\c&HFFFFFF&}"
def hl(w):
    t, core = w["t"], w["t"].strip(".,:;!?")
    key = (core.isupper() and len(core) > 1) or core.isdigit() or core.lower() in KEY or w.get("own", False)
    return YEL + t + WHT if key else t
for j in range(1, len(W)):  # "contra" only when it is an own goal ("gol contra", "gols são contra")
    if W[j]["t"].lower().strip(".,:;!?") == "contra" and W[j - 1]["t"].lower().strip(".,:;!?") in ("gol", "gols", "são"):
        W[j]["own"] = True
FINAL = len(W) - 1  # the punchline word ("senhor.") always lands alone, on its own beat
groups, i = [], 0
while i < len(W):
    w, take = W[i], 1
    same = lambda j: j < len(W) and W[j]["ph"] == w["ph"] and j != FINAL
    if short(w) and not w["last"] and same(i + 1):
        n = W[i + 1]
        if not short(n) or n["last"]:
            take = 2 if len(w["t"]) + 1 + len(n["t"]) <= 13 else 1
        elif same(i + 2) and not short(W[i + 2]) and len(w["t"]) + len(n["t"]) + len(W[i + 2]["t"]) + 2 <= 13:
            take = 3          # "de um mar", "com o sol", "lá em cima,"
        else:
            take = 2 if len(w["t"]) + 1 + len(n["t"]) <= 13 else 1
    g = W[i:i + take]
    groups.append({"t": " ".join(hl(x) for x in g), "a": g[0]["a"], "b": g[-1]["b"]})
    i += take


def ts(t):
    t = max(0.0, t)
    h, m = int(t // 3600), int(t % 3600 // 60)
    s = t - 60 * m - 3600 * h
    return f"{h}:{m:02d}:{s:05.2f}"


ev = []
for k, g in enumerate(groups):
    a = g["a"] - LEAD
    nxt = groups[k + 1]["a"] - LEAD if k + 1 < len(groups) else DUR
    b = nxt if nxt - g["b"] < 0.45 else g["b"] + 0.22     # stay up until the next word, clear in real pauses
    b = min(b, DUR)
    # tiny pop: 108 % -> 100 % over 80 ms
    ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\an5\\pos(540,{cap_y(g['a'])})\\fscx108\\fscy108\\t(0,80,\\fscx100\\fscy100)}}{g['t']}")

head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Poppins,132,&H00FFFFFF,&H00FFFFFF,&H00261724,&H78000000,-1,0,0,0,100,100,0.5,0,1,8,3,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open(out, "w", encoding="utf-8").write(head + "\n".join(ev) + "\n")
print(len(groups), "captions ->", out)
print(" | ".join(g["t"] for g in groups))
