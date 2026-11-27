import json, sys, glob
from PIL import Image, ImageDraw
d = sys.argv[1]; out = sys.argv[2]
info = json.load(open(f"{d}/frames.json"))
fs = sorted(glob.glob(f"{d}/f*.jpg"))
names = {}
for s in info["shots"]: names[(s["fa"]+s["fb"])//2] = f'{s["id"]}'
cols = 9; W, H = 240, 427
rows = (len(fs) + cols - 1) // cols
sh = Image.new("RGB", (cols*W, rows*H), "black")
for i, f in enumerate(fs):
    fr = int(f.split("/f")[-1][:4]); im = Image.open(f).resize((W, H)); dr = ImageDraw.Draw(im)
    dr.rectangle([0,0,70,16], fill="black"); dr.text((3,2), f"{names.get(fr,'')} {fr/30:.1f}s", fill="white")
    sh.paste(im, ((i%cols)*W, (i//cols)*H))
sh.save(out, quality=86)
