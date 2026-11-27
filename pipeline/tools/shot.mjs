// screenshot a test page: node tools/shot.mjs web/chartest.html out.png 2400 2200
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import path from "node:path";
const [page_, out, w, h] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 300)); });
await page.goto("file://" + path.resolve(page_));
await page.waitForFunction("window.done === true", null, { timeout: 60000 });
await page.screenshot({ path: out });
await browser.close();
