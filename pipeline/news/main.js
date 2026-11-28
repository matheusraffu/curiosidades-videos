// Boot + per-frame compositor for the news format: background (mood glow, drifting grid, particles, grain, watermark),
// the series badge, the scenes with their transitions, global shakes / flashes / glitches.
import { DURATION } from "../web/timing.js";
import { E, clamp, lerp, pr, el, box, tf, hash, MOOD, COL } from "./lib.js";
import { buildScenes } from "./story.js";

const FPS = 30;
const stage = document.getElementById("stage");
const TOTAL = Math.round(DURATION * FPS);

// ---------------------------------------------------------------- background
const bg = box(stage, 0, 0, 1080, 1920, "layer");
bg.style.background = "linear-gradient(180deg, #0A1022 0%, #070A14 45%, #05070E 100%)";
const glowA = box(bg, 0, 0, 1080, 1920, "layer"), glowB = box(bg, 0, 0, 1080, 1920, "layer");
const grid = box(bg, -200, -200, 1480, 2320, "layer");
grid.style.backgroundImage = "linear-gradient(rgba(140,170,255,0.075) 2px, transparent 2px), linear-gradient(90deg, rgba(140,170,255,0.075) 2px, transparent 2px)";
grid.style.backgroundSize = "80px 80px";
const parts = [];
for (let i = 0; i < 46; i++) {
  const p = box(bg, 0, 0, 6, 6);
  const sz = 3 + hash(i * 3.1) * 6;
  Object.assign(p.style, { width: sz + "px", height: sz + "px", borderRadius: "50%", background: "#cfe0ff" });
  parts.push({ el: p, x: hash(i) * 1080, y: hash(i + 99) * 1920, v: 18 + hash(i + 7) * 50, o: 0.08 + hash(i + 13) * 0.25, ph: hash(i + 5) * 6.28 });
}
const wm = box(bg, 0, 1460, null, null, "big outline");
wm.style.fontSize = "430px";
const vign = box(stage, 0, 0, 1080, 1920, "layer");
vign.style.background = "radial-gradient(ellipse 85% 70% at 50% 42%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.62) 100%)";
vign.style.pointerEvents = "none";

// ---------------------------------------------------------------- content + overlays
const content = box(stage, 0, 0, 1080, 1920, "layer");
const flashL = box(stage, 0, 0, 1080, 1920, "layer"); flashL.style.background = "#fff"; flashL.style.opacity = 0;
const glitchL = box(stage, 0, 0, 1080, 1920, "layer");
const gbars = [];
for (let i = 0; i < 9; i++) { const b = box(glitchL, 0, 0, 1080, 40); b.style.mixBlendMode = "screen"; gbars.push(b); }
const grain = el("canvas", "layer", stage);
grain.width = 540; grain.height = 960;
Object.assign(grain.style, { width: "1080px", height: "1920px", opacity: 0.07, mixBlendMode: "overlay", imageRendering: "pixelated" });
const gctx = grain.getContext("2d");
const noiseFrames = [];
for (let k = 0; k < 6; k++) {
  const img = gctx.createImageData(540, 960);
  for (let i = 0; i < img.data.length; i += 4) { const v = Math.floor(hash(i * 0.37 + k * 1000.1) * 255); img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  noiseFrames.push(img);
}
// series badge
const badge = box(stage, 60, 198, null, null, "tag");
Object.assign(badge.style, { background: "rgba(10,14,28,0.78)", color: "#fff", fontSize: "30px", border: "2px solid rgba(255,255,255,0.14)", padding: "12px 24px 11px" });
badge.innerHTML = `<span class="tdot" style="background:${COL.red}"></span>IA EM 1 MINUTO`;
const bdot = badge.querySelector(".tdot");

// ---------------------------------------------------------------- scenes
const fx = { shakes: [], flashes: [], glitches: [] };
const ctx = {
  shake: (t, amp = 20, d = 0.38) => fx.shakes.push({ t, amp, d }),
  flash: (t, a = 0.8, d = 0.28) => fx.flashes.push({ t, a, d }),
  glitch: (t, d = 0.2) => fx.glitches.push({ t, d }),
  cues: {},
};
const SC = buildScenes(ctx, DURATION);
for (const s of SC) { s.root = box(content, 0, 0, 1080, 1920, "scene"); s.build(s.root); }
for (let i = 0; i < SC.length; i++) { SC[i].t1 = i + 1 < SC.length ? SC[i + 1].t0 : DURATION; }
const TD = { cut: 0, flash: 0, glitch: 0, whip: 0.2, zoom: 0.22, dissolve: 0.1, spin: 0.3, slide: 0.24 };

function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const s of fx.shakes) {
    const k = t - s.t; if (k < 0 || k > s.d) continue;
    const e = Math.exp(-k / (s.d * 0.32));
    x += s.amp * e * Math.sin(k * 2 * Math.PI * 21 + 1.3); y += s.amp * e * Math.sin(k * 2 * Math.PI * 27 + 0.4); r += s.amp * 0.03 * e * Math.sin(k * 2 * Math.PI * 15);
  }
  return { x, y, r };
}
const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function draw(t) {
  const f = Math.round(t * FPS);
  // current scene
  let cur = SC.length - 1;
  for (let i = 0; i < SC.length; i++) if (t >= SC[i].t0 && t < SC[i].t1) { cur = i; break; }
  const S = SC[cur], P = SC[cur - 1];
  // ---- background mood
  const k = E.smooth(pr(t, S.t0 - 0.05, 0.4));
  const endMood = (x) => MOOD[x.mood2 || x.mood];
  const mA = P ? endMood(P) : MOOD[S.mood];
  let mB = MOOD[S.mood];
  if (S.mood2 && S.moodT !== undefined) { const k2 = E.smooth(pr(t, S.moodT, 0.35)); mB = [0, 1, 2].map((i) => lerp(MOOD[S.mood][i], MOOD[S.mood2][i], k2)); }
  const m = [0, 1, 2].map((i) => Math.round(lerp(mA[i], mB[i], k)));
  const breathe = 0.85 + 0.15 * Math.sin(t * 1.7);
  glowA.style.background = `radial-gradient(circle 760px at 540px ${720 + 40 * Math.sin(t * 0.5)}px, ${rgb(m, 0.34 * breathe)} 0%, ${rgb(m, 0.1)} 45%, rgba(0,0,0,0) 72%)`;
  glowB.style.background = `radial-gradient(circle 620px at ${200 + 120 * Math.sin(t * 0.33)}px 1650px, ${rgb(m, 0.12)} 0%, rgba(0,0,0,0) 70%)`;
  grid.style.transform = `translate(${(-(t * 26) % 80).toFixed(1)}px, ${(-(t * 14) % 80).toFixed(1)}px)`;
  for (const p of parts) {
    const y = ((p.y - t * p.v) % 1920 + 1920) % 1920, x = p.x + 18 * Math.sin(t * 0.6 + p.ph);
    p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; p.el.style.opacity = (p.o * (0.6 + 0.4 * Math.sin(t * 2 + p.ph))).toFixed(3);
  }
  // watermark: the scene's word, sliding left
  if (wm.textContent !== S.wm) wm.textContent = S.wm || "";
  const lt = t - S.t0;
  tf(wm, { x: 1100 - lt * 120 - 300 * E.outCubic(pr(lt, 0, 0.6)), o: 1 });
  gctx.putImageData(noiseFrames[f % noiseFrames.length], 0, 0);
  bdot.style.opacity = (0.55 + 0.45 * Math.sin(t * 6)).toFixed(2);

  // ---- scenes + transitions
  for (const s of SC) s.root.style.display = "none";
  const kind = S.tin || "cut", D = TD[kind] ?? 0;
  const inT = D > 0 ? clamp((t - S.t0) / D) : 1;
  const show = (s, o = {}) => {
    const lt = t - s.t0, dur = s.t1 - s.t0;
    const push = s.still ? 1 : 1 + 0.035 * E.smooth(clamp(lt / Math.max(dur, 0.5)));
    s.root.style.display = "block";
    const st = { s: push * (o.s ?? 1), x: o.x ?? 0, y: o.y ?? 0, r: o.r ?? 0, o: o.o ?? 1, blur: o.blur ?? 0 };
    tf(s.root, st);
    s.draw(t, lt, s.root);
  };
  if (P && inT < 1 && kind !== "cut" && kind !== "flash" && kind !== "glitch") {
    const e = E.outCubic(inT), b = 34 * Math.sin(Math.PI * inT);
    if (kind === "whip") { show(P, { x: -1080 * e, blur: b }); show(S, { x: 1080 * (1 - e), blur: b }); }
    else if (kind === "slide") { show(P, { y: -1920 * e * 0.5, o: 1 - e }); show(S, { y: 900 * (1 - e) }); }
    else if (kind === "zoom") { show(P, { s: 1 + 0.5 * e, o: 1 - e, blur: 18 * e }); show(S, { s: 0.72 + 0.28 * e, o: e, blur: 16 * (1 - e) }); }
    else if (kind === "spin") { show(P, { r: -180 * e, s: 1 - 0.4 * e, o: 1 - e }); show(S, { r: 120 * (1 - e), s: 0.6 + 0.4 * e, o: e }); }
    else { show(P, { o: 1 }); show(S, { o: inT }); }
  } else show(S);

  // ---- global fx
  const sh = shakeAt(t);
  const drift = { x: 3 * Math.sin(t * 1.3) + 2 * Math.sin(t * 2.9), y: 3 * Math.sin(t * 1.1 + 1) + 2 * Math.sin(t * 2.3) };
  content.style.transform = `translate(${(sh.x + drift.x).toFixed(2)}px, ${(sh.y + drift.y).toFixed(2)}px) rotate(${sh.r.toFixed(3)}deg)`;
  let fl = 0;
  for (const q of fx.flashes) { const k = t - q.t; if (k >= -1 / 30 && k < q.d) fl = Math.max(fl, q.a * (k < 0 ? 0.5 : Math.pow(1 - k / q.d, 2))); }
  flashL.style.opacity = fl.toFixed(3);
  let gl = 0;
  for (const g of fx.glitches) { const k = t - g.t; if (k >= -0.05 && k < g.d) gl = Math.max(gl, 1 - Math.max(0, k) / g.d); }
  glitchL.style.visibility = gl > 0 ? "visible" : "hidden";
  content.style.filter = gl > 0 ? `hue-rotate(${(40 * gl * Math.sin(f * 2.1)).toFixed(0)}deg) saturate(${(1 + gl).toFixed(2)})` : "none";
  if (gl > 0) gbars.forEach((b, i) => {
    const y = hash(f * 9.1 + i) * 1920, h = 8 + hash(f * 3.3 + i) * 70;
    Object.assign(b.style, { top: y + "px", height: h + "px", background: i % 3 === 0 ? "rgba(255,40,90,0.5)" : i % 3 === 1 ? "rgba(40,220,255,0.45)" : "rgba(255,255,255,0.35)", transform: `translateX(${((hash(f + i * 7) - 0.5) * 160).toFixed(0)}px)`, opacity: gl });
  });
}

window.drawFrame = (f) => { draw(f / FPS); return true; };
window.TIMELINE = {
  fps: FPS, total: TOTAL,
  shots: SC.map((s, i) => ({ id: i + 1, set: s.name, fa: Math.round(s.t0 * FPS), fb: i + 1 < SC.length ? Math.round(SC[i + 1].t0 * FPS) : TOTAL })),
  cues: { ...ctx.cues, cuts: SC.map((s) => s.t0), sets: SC.map((s) => s.name), starts: SC.map((s) => [s.name, s.t0]) },
};
await document.fonts.load('100px "Anton"');
await document.fonts.load('900 100px "Inter"');
await document.fonts.load('600 100px "Inter"');
await document.fonts.ready;
draw(0);
window.ready = true;
