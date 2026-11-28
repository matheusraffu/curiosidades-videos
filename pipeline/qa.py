#!/usr/bin/env python3
"""QA for the finished short: specs, duration vs the voice, loudness (ebur128 + true peak), limiter load, freeze spans
>= 0.4 s, black frames, and a contact sheet (one frame per second + the audio envelope) -> qa_sheet.jpg.
  python3 qa.py final.mp4 voice.wav timeline.json qa_sheet.jpg [master_gain_db]"""
import json
import re
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

vid, voice, tlp, sheet = sys.argv[1:5]
gain = sys.argv[5] if len(sys.argv) > 5 else "?"
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
tl = json.load(open(tlp))
R, bad = [], []

pr = json.loads(run("ffprobe", "-v", "error", "-count_frames", "-show_entries",
                    "stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,sample_rate,channels,duration:format=duration",
                    "-of", "json", vid).stdout)
v = next(s for s in pr["streams"] if s["codec_type"] == "video")
a = next(s for s in pr["streams"] if s["codec_type"] == "audio")
nf = int(v["nb_read_frames"])
vd = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voice).stdout)
R.append(f"{v['codec_name']} {v['width']}x{v['height']} {v['r_frame_rate']} fps, {nf} frames = {nf / 30:.3f} s | "
         f"{a['codec_name']} {a['sample_rate']} Hz {a['channels']} ch {float(a['duration']):.3f} s | voice {vd:.3f} s")
if (int(v["width"]), int(v["height"])) != (1080, 1920): bad.append("size")
if nf != tl["total"] or abs(nf / 30 - vd) > 1.5 / 30: bad.append(f"duration {nf} frames vs voice {vd:.3f} s")

e = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
tail = e[e.rfind("Summary:"):]
I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail).group(1))
LRA = float(re.search(r"LRA:\s+(-?[\d.]+) LU", tail).group(1))
TP = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail).group(1))
R.append(f"loudness I {I:.1f} LUFS | LRA {LRA:.1f} LU | true peak {TP:.1f} dBTP | master gain {gain} dB + -1.5 dBFS limiter")
if abs(I + 14) > 1.0: bad.append(f"loudness {I}")
if TP > -0.5: bad.append(f"true peak {TP}")

fz = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-map", "0:v:0", "-vf", "freezedetect=n=0.001:d=0.4", "-f", "null", "-").stderr
fr = re.findall(r"freeze_start: ([\d.]+).*?freeze_duration: ([\d.]+)", fz.replace("\n", " "))
R.append("freeze >= 0.4 s: " + (", ".join(f"{float(s):.2f} s ({float(d):.2f} s)" for s, d in fr) or "none"))
if fr: bad.append("freeze")
bk = run("ffmpeg", "-hide_banner", "-nostats", "-i", vid, "-map", "0:v:0", "-vf", "blackdetect=d=0.03:pix_th=0.08", "-f", "null", "-").stderr
bl = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bk)
R.append("black frames: " + (", ".join(f"{float(s):.2f}-{float(t):.2f} s" for s, t in bl) or "none"))
if bl: bad.append("black")
R.append("RESULT: " + ("OK" if not bad else "CHECK " + "; ".join(bad)))

# contact sheet: one frame per second (mid-second), with shot ids, + audio envelope strip
Wt, Ht, cols = 150, 267, 8
times = [k + 0.5 for k in range(int(nf / 30))]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"fps=1,scale={Wt}:{Ht}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                     capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, Ht, Wt, 3)
rows = (len(F) + cols - 1) // cols
head, strip = 150, 120
S = Image.new("RGB", (cols * (Wt + 4) + 4, head + rows * (Ht + 4) + 4 + strip), "#15141a")
d = ImageDraw.Draw(S)
try:
    fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
except OSError:
    fnt = ImageFont.load_default()
for i, line in enumerate(R):
    d.text((10, 10 + i * 22), line, fill="#ffd36e" if line.startswith("RESULT") else "#e8e6f0", font=fnt)
shot_of = lambda f: next((s["id"] for s in tl["shots"] if s["fa"] <= f < s["fb"]), tl["shots"][-1]["id"])
for i, fr_ in enumerate(F):
    x, y = 4 + (i % cols) * (Wt + 4), head + 4 + (i // cols) * (Ht + 4)
    S.paste(Image.fromarray(fr_), (x, y))
    d.rectangle([x, y, x + 62, y + 16], fill="#000000")
    d.text((x + 3, y + 1), f"{i}s s{shot_of(int(i * 30))}", fill="#ffffff", font=fnt)
au = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-map", "0:a:0", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(au, np.float32)
y0 = S.height - strip + 10
wpx = S.width - 8
h = max(1, len(x) // wpx)
env = np.abs(x[: h * wpx]).reshape(wpx, h).max(1)
for i, e_ in enumerate(env):
    hh = int(e_ * (strip - 25) / 2)
    d.line([(4 + i, y0 + (strip - 25) // 2 - hh), (4 + i, y0 + (strip - 25) // 2 + hh)], fill="#7fb3ff")
for s in tl["shots"]:
    xx = 4 + int(s["fa"] / nf * wpx)
    d.line([(xx, y0 - 4), (xx, S.height - 6)], fill="#ff8a8a")
S.save(sheet, quality=88)
print("\n".join(R))
print("wrote", sheet)
