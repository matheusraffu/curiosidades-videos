// Framing QA without rendering: poses every shot every `step` seconds (window.__dry: no drawing) and checks, in screen
// space, what the eye catches first in a short:
//   - a face cut by the frame edge (the face disc partly outside the 1080 x 1920 frame)
//   - a card in front of a face (stamps, papers, props held too high)
//   - the caption line on a face: suggests a caption height per shot (work/caption_pos_suggest.json)
// Faces are estimated from the cast entries (head centre 1.44 m above the feet standing, 0.86 m seated, radius 0.25 m:
// the toon body card puts the sole at 975 of 1000 units and the head centre at about 309 standing).
//   node tools/framecheck.mjs [step_s=0.25]          (fast: ~1 min for a 65 s film)
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import fs from "node:fs"; import path from "node:path";
const step = Number(process.argv[2] || 0.25);
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "--host-resolver-rules=MAP * ^NOTFOUND"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("file://" + path.resolve("web/index.html"));
await page.waitForFunction("window.ready === true", null, { timeout: 120000 });
const capPos = fs.existsSync("work/caption_pos.json") ? JSON.parse(fs.readFileSync("work/caption_pos.json", "utf8")) : {};
const res = await page.evaluate(({ step }) => {
  window.__dry = true;
  const { sets, camera } = window.__dbg, TL = window.TIMELINE, Vec = camera.position.constructor, W = 1080, H = 1920;
  const proj = (p) => { const v = p.clone().project(camera); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, v.z]; };
  const inside = (poly, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % 4]; const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } } return true; };
  const issues = [], shots = {};
  for (const s of TL.shots) {
    s.name = TL.cues?.names?.[s.id - 1] ?? String(s.id);
    const frames = []; for (let f = s.fa; f < s.fb; f += Math.max(1, Math.round(step * 30))) frames.push(f);
    if (frames[frames.length - 1] !== s.fb - 1) frames.push(s.fb - 1);
    shots[s.id] = { name: s.name, faces: [], cards: [] };
    for (const f of frames) {
      window.renderFrame(f);
      camera.updateMatrixWorld();
      const S = sets[s.set], right = new Vec().setFromMatrixColumn(camera.matrixWorld, 0), up = new Vec().setFromMatrixColumn(camera.matrixWorld, 1);
      const faces = [];
      for (const a of S.cast.items) {
        const sc = a.scale ?? 1, hc = new Vec(a.x, a.y + ((a.mode ?? "stand") === "sit" ? 0.86 : 1.44) * sc, a.z);
        const c = proj(hc); if (c[2] < -1 || c[2] > 1) continue;
        const e = proj(hc.clone().addScaledVector(up, 0.25 * sc));
        faces.push({ x: c[0], y: c[1], r: Math.hypot(e[0] - c[0], e[1] - c[1]), d: hc.distanceTo(camera.position) });
      }
      const cards = [];
      for (const fx of S.cast.fxItems) {
        if ((fx.kind ?? "cut") === "blob" || fx.w * fx.h < 0.012) continue;
        const C = new Vec(fx.x, fx.y, fx.z); let ax, ay;
        if (fx.flat) { const r = fx.rot ?? 0; ax = new Vec(Math.cos(r), 0, -Math.sin(r)); ay = new Vec(-Math.sin(r), 0, -Math.cos(r)); }
        else if (typeof fx.face === "number") { const y = fx.face, t = fx.tilt ?? 0; ax = new Vec(Math.cos(y), 0, -Math.sin(y)); ay = new Vec(Math.sin(y) * Math.sin(t), Math.cos(t), Math.cos(y) * Math.sin(t)); }
        else if (fx.face === "yaw") { const y = Math.atan2(camera.position.x - fx.x, camera.position.z - fx.z); ax = new Vec(Math.cos(y), 0, -Math.sin(y)); ay = new Vec(0, 1, 0); }
        else { ax = right.clone(); ay = up.clone(); }
        const poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => proj(C.clone().addScaledVector(ax, (i * fx.w) / 2).addScaledVector(ay, (j * fx.h) / 2)));
        if (poly.some((p) => p[2] < -1 || p[2] > 1)) continue;
        cards.push({ poly, d: C.distanceTo(camera.position), key: fx.key });
      }
      for (const F of faces) {
        if (F.r < 16) continue; // tiny faces in wide shots
        let n = 0, out = 0, cov = 0, by = "";
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
          if (i * i + j * j > 9) continue; n++;
          const px = F.x + (F.r * i) / 3, py = F.y + (1.1 * F.r * j) / 3;
          if (px < 0 || px > W || py < 0 || py > H) { out++; continue; }
          const hit = cards.find((K) => K.d < F.d - 0.05 && inside(K.poly, px, py));
          if (hit) { cov++; by = hit.key; }
        }
        const centre = F.x >= 0 && F.x <= W && F.y >= 0 && F.y <= H;
        if (centre && out / n > 0.2) issues.push({ shot: s.id, name: s.name, t: f / 30, kind: "face cut by the frame edge", v: out / n });
        if (!centre && out / n < 0.75) issues.push({ shot: s.id, name: s.name, t: f / 30, kind: "face half out of frame", v: 1 - out / n });
        if (cov / n > 0.3) issues.push({ shot: s.id, name: s.name, t: f / 30, kind: `card over a face (${by.replace(/[0-9_]+$/, "")})`, v: cov / n });
        if (centre) shots[s.id].faces.push([F.x, F.y, F.r]);
      }
      for (const K of cards) { const xs = K.poly.map((p) => p[0]), ys = K.poly.map((p) => p[1]); shots[s.id].cards.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); }
    }
  }
  return { issues, shots };
}, { step });
await browser.close();

// ---- report: merge repeats per shot/kind
const merged = new Map();
for (const i of res.issues) { const k = `${i.shot}|${i.kind}`; const m = merged.get(k); if (!m) merged.set(k, { ...i, t0: i.t, t1: i.t }); else { m.t1 = i.t; m.v = Math.max(m.v, i.v); } }
const list = [...merged.values()].sort((a, b) => a.t0 - b.t0);
console.log(list.length ? `${list.length} framing issue(s):` : "framing: no issues");
for (const m of list) console.log(`  shot ${m.shot} ${m.name} ${m.t0.toFixed(1)}-${m.t1.toFixed(1)} s: ${m.kind} (${Math.round(m.v * 100)} %)`);

// ---- caption heights: the line (x 280-800, +-55 px) must not cross a face; cards with text are a softer penalty
const CAND = [1350, 1450, 1250, 1150, 1050, 950, 850, 760, 660, 560, 460];
const sugg = {};
for (const [id, S] of Object.entries(res.shots)) {
  const nFrames = Math.max(1, S.faces.length ? new Set(S.faces.map((f) => f.join())).size : 1);
  const hits = (y) => {
    let face = 0, card = 0;
    for (const [x, fy, r] of S.faces) { const dx = Math.max(280 - x, 0, x - 800), dy = Math.max(y - 55 - fy, 0, fy - (y + 55)); if (Math.hypot(dx, dy) < 0.85 * r) face++; }
    for (const [x0, y0, x1, y1] of S.cards) if (x1 > 280 && x0 < 800 && y1 > y - 55 && y0 < y + 55) card++;
    return { face, card };
  };
  const cur = Number(capPos[id] ?? 1350), hc = hits(cur);
  if (!hc.face) continue; // cards under a caption are allowed when no better line exists; faces are not
  let best = cur, bk = [Infinity];
  for (const y of CAND) { const h = hits(y), k = [h.face, h.card / Math.max(1, S.cards.length), Math.abs(y - 1350)]; if (k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] - 1e-9 || (k[1] === bk[1] && k[2] < bk[2])))) { bk = k; best = y; } }
  void nFrames;
  if (best !== cur) { sugg[id] = best; console.log(`  captions: shot ${id} ${S.name}: y ${cur} crosses a face -> suggest ${best}${bk[0] ? " (still touches a face)" : ""}`); }
}
fs.writeFileSync("work/framecheck.json", JSON.stringify({ issues: list }, null, 1));
fs.writeFileSync("work/caption_pos_suggest.json", JSON.stringify({ ...capPos, ...sugg }));
console.log("wrote work/framecheck.json, work/caption_pos_suggest.json");
