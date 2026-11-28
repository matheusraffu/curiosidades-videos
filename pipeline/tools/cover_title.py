# Cover: lays the headline over out/cover/cover0.png (from `node tools/cover.mjs out/cover 0`) in HTML - a navy box with
# LINE 1 in white and LINE 2 in yellow (Anton) at y 250, a yellow tag with SUB at y 1500, both inside the Instagram grid
# crop (240-1680) - and screenshots it to a 1080x1920 JPG with tools/shot.mjs. Keep the plate's subject clear of both.
# usage (from anywhere): python3 tools/cover_title.py <shortdir> "<LINE 1>" "<LINE 2 (yellow)>" "<SUB>" <out.jpg>
import sys, os, shutil, subprocess
d, l1, l2, sub, out = sys.argv[1:6]
h = os.path.join(d, "out/coverhtml"); os.makedirs(h, exist_ok=True)
shutil.copy(os.path.join(d, "out/cover/cover0.png"), os.path.join(h, "plate.png"))
shutil.copy(os.path.join(d, "web/fonts/Anton-Regular.ttf"), h)
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Anton;src:url(Anton-Regular.ttf)}}
html,body{{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}}
.bg{{position:absolute;inset:0;background:url(plate.png) center/cover}}
.box{{position:absolute;left:60px;right:60px;top:250px;background:#1f2c52;border:10px solid #111;border-radius:26px;padding:26px 30px 30px;box-shadow:0 14px 0 #111;transform:rotate(-2deg);text-align:center}}
.l1{{font-family:Anton;font-size:{108 if len(l1) < 14 else 92}px;line-height:1.04;color:#fff;letter-spacing:2px}}
.l2{{font-family:Anton;font-size:{140 if len(l2) < 12 else 112}px;line-height:1.0;color:#f4cf3a;letter-spacing:3px;-webkit-text-stroke:4px #111}}
.sub{{position:absolute;left:0;right:0;top:1500px;text-align:center}}
.sub span{{font-family:Anton;font-size:80px;color:#111;background:#f4cf3a;padding:6px 30px;border:8px solid #111;border-radius:18px;display:inline-block;transform:rotate(1.5deg)}}
</style></head><body><div class="bg"></div><div class="box"><div class="l1">{l1}</div><div class="l2">{l2}</div></div>
<div class="sub"><span>{sub}</span></div><script>document.fonts.ready.then(()=>{{window.done=true}})</script></body></html>"""
open(os.path.join(h, "cover.html"), "w").write(html)
subprocess.run(["node", "tools/shot.mjs", "out/coverhtml/cover.html", "out/coverhtml/cover.png", "1080", "1920"], cwd=d, check=True)
from PIL import Image
Image.open(os.path.join(h, "cover.png")).convert("RGB").save(out, quality=90)
print("cover", out)
