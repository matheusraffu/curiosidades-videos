// Films web/index.html with headless Chromium (CPU WebGL via SwiftShader).
//   node render.mjs stills out/stills "0,45,120"   -> JPEG stills
//   node render.mjs shots  out/shots                -> one mp4 per shot (piped JPEGs -> ffmpeg), resumable
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [mode, outDir, list] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  "--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("CONSOLE", m.type(), m.text().slice(0, 300)); });
await page.goto("file://" + path.resolve("web/index.html"));
await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
const grab = async (f) => Buffer.from((await page.evaluate(`renderFrame(${f})`)).split(",")[1], "base64");
if (mode === "stills") {
  for (const f of list.split(",").map(Number)) {
    const t = Date.now(); fs.writeFileSync(path.join(outDir, `f${String(f).padStart(4, "0")}.jpg`), await grab(f));
    console.log("still", f, Date.now() - t, "ms");
  }
} else {
  const tl = await page.evaluate("TIMELINE");
  // several workers can run this at once (one Chromium each uses one core): longest shots first, each shot claimed with
  // an exclusive lock file; finished shots are skipped
  const order = [...tl.shots].sort((a, b) => (b.fb - b.fa) - (a.fb - a.fa));
  for (const s of order) {
    const fin = path.join(outDir, `shot${String(s.id).padStart(2, "0")}.mp4`);
    if (fs.existsSync(fin)) { console.log("skip", fin); continue; }
    try { fs.closeSync(fs.openSync(fin.replace(".mp4", ".lock"), "wx")); } catch { console.log("taken", s.id); continue; }
    const tmp = fin.replace(".mp4", ".part.mp4");
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30", tmp], { stdio: ["pipe", "inherit", "inherit"] });
    const t0 = Date.now();
    for (let f = s.fa; f < s.fb; f++) {
      const buf = await grab(f);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if ((f - s.fa) % 30 === 0) console.log(`shot ${s.id} frame ${f}/${s.fb} ${((Date.now() - t0) / Math.max(1, f - s.fa)).toFixed(0)} ms/f`);
    }
    ff.stdin.end();
    const code = await new Promise((r) => ff.on("close", r));
    if (code !== 0) { console.log("ffmpeg failed", s.id); process.exit(1); }
    fs.renameSync(tmp, fin);
    console.log("done shot", s.id, s.set, s.fb - s.fa, "frames");
  }
}
await browser.close();
