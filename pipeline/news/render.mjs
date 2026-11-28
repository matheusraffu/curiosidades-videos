// Films news/index.html with headless Chromium.
//   node news/render.mjs timeline                  -> work/timeline.json (shots + cues)
//   node news/render.mjs stills out/stills "0,45"   -> JPEG stills of those frames
//   node news/render.mjs shots out/shots            -> one mp4 per scene (JPEG q92 piped to ffmpeg), resumable, lock per shot
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [mode, outDir, list] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND", "--disable-lcd-text", "--font-render-hinting=none"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("CONSOLE", m.type(), m.text().slice(0, 300)); });
await page.goto("file://" + path.resolve("news/index.html"));
await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
const grab = async (f) => { await page.evaluate((f) => window.drawFrame(f), f); return page.screenshot({ type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: 1080, height: 1920 } }); };
const tl = await page.evaluate("TIMELINE");
if (mode === "timeline") {
  fs.mkdirSync("work", { recursive: true });
  fs.writeFileSync("work/timeline.json", JSON.stringify(tl, null, 1));
  console.log(tl.total, "frames;", tl.shots.map((s) => `${s.id}:${s.set}:${s.fa}-${s.fb}`).join(" "));
} else if (mode === "stills") {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "frames.json"), JSON.stringify(tl));
  for (const f of list.split(",").map(Number)) {
    const t = Date.now(); fs.writeFileSync(path.join(outDir, `f${String(f).padStart(4, "0")}.jpg`), await grab(f));
    console.log("still", f, Date.now() - t, "ms");
  }
} else {
  fs.mkdirSync(outDir, { recursive: true });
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
    }
    ff.stdin.end();
    const code = await new Promise((r) => ff.on("close", r));
    if (code !== 0) { console.log("ffmpeg failed", s.id); process.exit(1); }
    fs.renameSync(tmp, fin);
    console.log("done shot", s.id, s.set, s.fb - s.fa, "frames", ((Date.now() - t0) / (s.fb - s.fa)).toFixed(0), "ms/f");
  }
}
await browser.close();
