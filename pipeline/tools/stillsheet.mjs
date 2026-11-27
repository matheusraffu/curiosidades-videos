import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("file://" + path.resolve("web/index.html"));
await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
const tl = await page.evaluate("TIMELINE");
const extra = (process.argv[3] || "").split(",").filter(Boolean).map(Number);
const frames = [...tl.shots.map((s) => Math.round((s.fa + s.fb) / 2)), ...extra].sort((a, b) => a - b);
fs.writeFileSync(path.join(out, "frames.json"), JSON.stringify({ frames, shots: tl.shots }));
for (const f of frames) {
  const b = Buffer.from((await page.evaluate(`renderFrame(${f})`)).split(",")[1], "base64");
  fs.writeFileSync(path.join(out, `f${String(f).padStart(4, "0")}.jpg`), b);
}
console.log("shots", tl.shots.length, "frames", frames.length);
await browser.close();
