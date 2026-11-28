# Caption QA: burns the captions on the raw video (small) and grabs one frame per caption -> contact sheet, each tile
# labelled "<shot id> <caption #>". Look for captions on faces, name tags or document text, then move that shot's line
# in work/caption_pos.json and run captions.py again.
#   python3 tools/capsheet.py work/captions.ass out/video_raw.mp4 work/timeline.json /tmp/caps.jpg
import json, re, subprocess, sys, os, tempfile
from PIL import Image, ImageDraw
ass, raw, tlp, out = sys.argv[1:5]
shots = json.load(open(tlp))["shots"]
ts = lambda s: int(s.split(":")[0]) * 3600 + int(s.split(":")[1]) * 60 + float(s.split(":")[2])
caps = []
for line in open(ass, encoding="utf-8"):
    if line.startswith("Dialogue:"):
        f = line.split(",", 9)
        caps.append(((ts(f[1]) + ts(f[2])) / 2, re.sub(r"\{[^}]*\}", "", f[9]).strip()))
tmp = tempfile.mkdtemp()
burn = os.path.join(tmp, "burn.mp4")  # burn first, then seek: an input seek restarts the subtitle clock at 0
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-vf", f"ass={ass},scale=270:480", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "26", burn], check=True)
ims = []
for i, (t, txt) in enumerate(caps):
    p = os.path.join(tmp, f"c{i:03d}.jpg")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", burn, "-frames:v", "1", p], check=True)
    sid = next((s["id"] for s in shots if s["fa"] / 30 <= t < s["fb"] / 30), 0)
    ims.append((p, sid))
cols, W, H = 12, 180, 320
sh = Image.new("RGB", (cols * W, ((len(ims) + cols - 1) // cols) * H), "black")
for i, (p, sid) in enumerate(ims):
    im = Image.open(p).resize((W, H)); d = ImageDraw.Draw(im); d.rectangle([0, 0, 60, 14], fill="black"); d.text((2, 1), f"{sid} {i}", fill="white")
    sh.paste(im, ((i % cols) * W, (i // cols) * H))
sh.save(out, quality=82); print(len(ims), "captions ->", out)
