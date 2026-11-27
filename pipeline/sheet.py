#!/usr/bin/env python3
"""Contact sheet of stills: python3 sheet.py <dir> <out.jpg> [cols]"""
import glob, sys
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
fs = sorted(glob.glob(d + "/f*.jpg"))
tw, th = 270, 480
rows = (len(fs) + cols - 1) // cols
sh = Image.new("RGB", (cols * (tw + 6), rows * (th + 26)), "#222")
dr = ImageDraw.Draw(sh)
for i, f in enumerate(fs):
    x, y = (i % cols) * (tw + 6), (i // cols) * (th + 26)
    sh.paste(Image.open(f).resize((tw, th)), (x, y + 22))
    dr.text((x + 4, y + 4), f.split("/")[-1][1:-4], fill="#fff")
sh.save(out, quality=88)
print(out, len(fs))
