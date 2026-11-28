# Single-frame glitch finder: a frame that differs from BOTH neighbours while the neighbours agree with each other
# (z-fighting stripes, a card popping for one frame, a missing texture). Run after the render, before finish.sh:
#   python3 tools/flicker.py work/timeline.json out/shots        -> "single-frame glitches: N" + (shot, frame, ...) rows
# Look at every reported frame (ffmpeg -ss <frame/30> ...): fix the scene, delete that shot's mp4 and render it again.
# Known false alarms: the peak of a reaction "boing" (squash on an expression swap) or of a stamp slam in a close-up
# also differs from both neighbours for one frame. If the frame shows a character mid-squash or a stamp mid-slam, it's fine.
import subprocess, sys, json, numpy as np
tl = json.load(open(sys.argv[1])); d = sys.argv[2]
W, H = 108, 192
out = []
for s in tl["shots"]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{d}/shot{s['id']:02d}.mp4", "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
    for i in range(1, len(fr) - 1):
        a = np.abs(fr[i] - fr[i - 1]).mean(); b = np.abs(fr[i + 1] - fr[i]).mean(); c = np.abs(fr[i + 1] - fr[i - 1]).mean()
        if min(a, b) > 6 and c < 0.5 * min(a, b):
            out.append((s["id"], s["fa"] + i, round(float(a), 1), round(float(b), 1), round(float(c), 1)))
print("single-frame glitches:", len(out))
for o in out[:40]: print(o)
