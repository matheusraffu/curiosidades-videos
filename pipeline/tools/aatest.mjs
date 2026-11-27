import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
for (const aa of ["msaa", "smaa"]) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto("file://" + path.resolve("web/index.html") + "?aa=" + aa);
  await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
  for (const f of [299, 300, 301]) await page.evaluate(`renderFrame(${f})`);
  const t = Date.now();
  for (const f of [300, 960, 1600]) { const u = await page.evaluate(`renderFrame(${f})`); fs.writeFileSync(`/tmp/aa_${aa}_${f}.jpg`, Buffer.from(u.split(",")[1], "base64")); }
  console.log(aa, ((Date.now() - t) / 3).toFixed(0), "ms/f");
  await page.close();
}
await browser.close();
