// node tools/cover.mjs out/cover 0,1  -> out/cover/cover0.png ...
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
const [outDir, list] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("file://" + path.resolve("web/index.html"));
await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
for (const i of list.split(",").map(Number)) {
  const url = await page.evaluate(`renderCover(${i})`);
  fs.writeFileSync(path.join(outDir, `cover${i}.png`), Buffer.from(url.split(",")[1], "base64"));
  console.log("cover", i);
}
await browser.close();
