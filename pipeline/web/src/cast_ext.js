
// ===================================================================================================================
// Cast extension for "Um dia na Serra" (appended to toon.js in the same module scope, like the skill's cast file).
// Adds long hair, two new expressions, our two characters' outfits and a few effect cards. Uses the Pen API above.
// ===================================================================================================================

/** Ele: blue jacket, dark jeans, short dark hair.
 *  Ana (from her photos): long near-black hair with curtain bangs and a centre part, warm tan skin, gold hoop earrings,
 *  lashes; a black dress under a light grey cardigan (the cardigan is the torso when she sits or walks in profile). */
export const ELE = { jacket: "#3f6fb5", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#2b1d16", skin: "#eec39d", buttons: "#e9e2d3" };
export const ANA = { jacket: "#d8d3ce", pants: "#3a3340", boots: "#3b2a22", hat: "long", hair: "#2a1a13", dress: "#2e2933", skin: "#d39670",
  hoops: "#e3b54c", lashes: true, buttons: "#b9b2ab" };

FACE.yawn = { eye: ["dash", "dash"], brow: [-2, 2], mouth: "O" };
FACE.sleepy = { eye: ["slit", "slit"], brow: [1, 1], mouth: "dash" };
FACE.dreamy = { eye: ["happy", "happy"], brow: [-1, 1], mouth: "smile" };

/** smooth curve through control points (Catmull-Rom), n samples per span */
const crPts = (P, closed = true, n = 8) => {
  const out = [], m = P.length, N = closed ? m : m - 1;
  const at = (i) => (closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))]);
  for (let i = 0; i < N; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(P[m - 1]);
  return out;
};
/** head-local points [X, Y] (units of H.a / H.b from the head centre, y down) -> canvas, tilted with the head */
const hl = (H, cx, hc, pts) => rotPts(pts.map(([X, Y]) => [cx + X * H.a, hc + Y * H.b]), H.rot, cx, hc);
const mirX = (pts) => pts.map(([X, Y]) => [-X, Y]);

/** the character being drawn right now (hatOn runs just before the face, so the face wrappers can read it) */
let CUR = null;

/** long hair, behind the head: a horseshoe from the crown down past the shoulders on both sides, open under the chin
 *  (the head is drawn over its middle, so nothing reads as a beard). Profile: the same, hanging down the back. */
const _hatBehind = hatBehind;
hatBehind = (p, o, H, cx, hc, light, thick, ow, side) => {
  if (o.tie && !side) {
    const u = (2 * H.a) / 100, ch = hc + H.b * 0.98, L = 0.95 * H.b;
    p.poly(hl(H, cx, hc, [[-0.2, 0.9], [0.2, 0.9], [0, 1.0 + 0.62]]).map(([x, y]) => [x, y]), "#f3f1ec", 1.8 * u);
    const tie = [[cx - 4.5 * u, ch], [cx + 4.5 * u, ch], [cx + 7.5 * u, ch + L * 0.82], [cx, ch + L], [cx - 7.5 * u, ch + L * 0.82]];
    p.poly(tie, o.tie, 1.8 * u);
    p.poly([[cx - 6 * u, ch - 4 * u], [cx + 6 * u, ch - 4 * u], [cx + 4.5 * u, ch + 6 * u], [cx - 4.5 * u, ch + 6 * u]], shade(o.tie, 0.8), 1.8 * u);
  }
  if (o.hat !== "long") return _hatBehind(p, o, H, cx, hc, light, thick, ow, side);
  const col = o.hair, u = (2 * H.a) / 100;
  const right = [[0, -1.12], [0.6, -1.0], [1.02, -0.62], [1.18, -0.05], [1.2, 0.55], [1.15, 1.12], [1.1, 1.58], [1.0, 1.8], [0.86, 1.74], [0.74, 1.82],
    [0.64, 1.48], [0.6, 1.02], [0.52, 0.55], [0.22, 0.3]];
  const front = [...right, ...mirX(right).reverse().slice(0, -1)];
  const prof = [[0.42, -0.98], [-0.2, -1.12], [-0.82, -0.86], [-1.12, -0.25], [-1.18, 0.45], [-1.13, 1.08], [-1.06, 1.6], [-0.92, 1.82], [-0.76, 1.72],
    [-0.6, 1.8], [-0.48, 1.4], [-0.36, 0.95], [-0.1, 0.45], [0.25, -0.05]];
  const bp = hl(H, cx, hc, crPts(side ? prof : front, true, 6));
  p.shadedFill(bp, col, mul(col, SH_FELT), light, 1.15 * H.a, 0.35);
  p.inkRing(bp, ow * 0.9, thick);
  // strand lines in the hanging locks
  const strands = side ? [[[-0.95, 0.75], [-0.88, 1.5]], [[-0.68, 0.95], [-0.7, 1.55]]]
    : [[[0.95, 0.85], [0.92, 1.55]], [[-0.95, 0.85], [-0.92, 1.55]], [[0.8, 1.05], [0.79, 1.5]], [[-0.8, 1.05], [-0.79, 1.5]]];
  for (const s of strands) p.stroke(hl(H, cx, hc, s), 1.3 * u);
};

/** gold hoop hanging from the ear at head-local (X, Y) */
const hoop = (p, H, cx, hc, X, Y, col, u, rs = 1) => {
  const [x, y] = hl(H, cx, hc, [[X, Y]])[0], r = 8.5 * u * rs;
  p.ell(x, y + r, r * 0.92, r, null, 4.4 * u);
  p.arc(x, y + r, r * 0.92, r, 0, 360, 2.2 * u, col);
  p.arc(x, y + r, r * 0.92, r, 200, 250, 0.9 * u, "#fff3c4");
};

/** curtain bangs with a centre part (front / 3-4); profile keeps the short-hair cap. Gold hoops over the hair. */
const _hatOn = hatOn;
hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side) => {
  CUR = o;
  if (o.hat !== "long") return _hatOn(p, o, hp, H, cx, hc, light, seed, facing, side);
  const W = 2 * H.a, u = W / 100, col = o.hair, ow = 0.85 * 5 * u, f = facing || 0;
  if (side) {
    _hatOn(p, { ...o, hat: "hair" }, hp, H, cx, hc, light, seed, facing, side);
    // a soft swoop of the bangs toward the temple
    p.stroke(hl(H, cx, hc, crPts([[0.62, -0.62], [0.34, -0.36], [0.05, -0.2]], false, 6)), 1.4 * u);
    if (o.hoops) hoop(p, H, cx, hc, -0.28, 0.46, o.hoops, u, 0.8); // hangs from the lobe, below the hair line
    return;
  }
  // outer edge: the head outline (scaled 1.035) above cheek level, from the left cheek over the crown to the right cheek
  const loc = hp.map(([x, y]) => { const [rx, ry] = rotPts([[x, y]], -H.rot, cx, hc)[0]; return [(rx - cx) / H.a, (ry - hc) / H.b]; });
  const n = loc.length, yCut = 0.42;
  let i0 = loc.findIndex(([X, Y], i) => Y < yCut && loc[(i + n - 1) % n][1] >= yCut && X < 0); // first point above the cut on the left
  if (i0 < 0) i0 = Math.round(n / 2);
  const outer = [];
  for (let k = 0; k < n; k++) { const q = loc[(i0 + k) % n]; if (q[1] >= yCut && outer.length > 2) break; if (q[1] < yCut) outer.push([q[0] * 1.035, q[1] * 1.035]); }
  // inner edge: right cheek -> up to the centre part -> down to the left cheek (slid toward the facing side with the face)
  const s = 0.14 * f, pk = 0.1 * f;
  const inner = [[0.99, 0.44], [0.86, 0.06], [0.68, -0.26], [0.47, -0.5], [0.22 + pk, -0.66], [pk, -0.76], [-0.22 + pk, -0.66], [-0.47, -0.5], [-0.68, -0.26], [-0.86, 0.06], [-0.99, 0.44]]
    .map(([X, Y]) => [X + s * (1 - Math.abs(X)), Y]);
  const cap = hl(H, cx, hc, [...outer, ...crPts(inner, false, 5)]);
  p.shadedFill(cap, col, mul(col, SH_FELT), light, H.a, 0.35);
  p.poly(cap, null, ow);
  // the part and a couple of strands
  p.stroke(hl(H, cx, hc, [[pk, -0.76], [pk * 0.6, -0.97]]), 1.4 * u);
  p.stroke(hl(H, cx, hc, crPts([[0.12 + pk, -0.9], [0.52 + s, -0.62], [0.78 + s, -0.12]], false, 6)), 1.2 * u);
  p.stroke(hl(H, cx, hc, crPts([[-0.12 + pk, -0.9], [-0.52 + s, -0.62], [-0.78 + s, -0.12]], false, 6)), 1.2 * u);
  if (o.hoops) {
    if (!f) { hoop(p, H, cx, hc, 0.97, 0.36, o.hoops, u); hoop(p, H, cx, hc, -0.97, 0.36, o.hoops, u); }
    else hoop(p, H, cx, hc, -0.9 * f, 0.36, o.hoops, u);
  }
};

/** lashes: a small flick at the outer corner of each eye (only for characters with o.lashes) */
const lashFlick = (p, kind, x, ey, u, side, look) => {
  const lx = x + look * 3 * u, w = 2.3 * u;
  switch (kind) {
    case "dot": case "small":
      p.stroke([[lx + side * 2.6 * u, ey - 4.4 * u], [lx + side * 6.6 * u, ey - 7.6 * u]], w);
      p.stroke([[lx + side * 0.2 * u, ey - 5.4 * u], [lx + side * 2.2 * u, ey - 9.4 * u]], w); break;
    case "lid": p.stroke([[x + side * 8.6 * u, ey - u], [x + side * 12.4 * u, ey - 4.6 * u]], w); break;
    case "slit": case "dash": p.stroke([[x + side * 8.6 * u, ey], [x + side * 12.2 * u, ey - 3.6 * u]], w); break;
    case "happy": p.stroke([[x + side * 7.4 * u, ey + 0.8 * u], [x + side * 11.2 * u, ey - 2.4 * u]], w); break;
    default: break;
  }
};
const _faceFront = faceFront;
faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false) => {
  _faceFront(p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout);
  if (!CUR || !CUR.lashes) return;
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing, ex = (F.eye[0] === "shock" ? 12 : 13) * u;
  for (const side of [-1, 1]) {
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    lashFlick(p, kind, fx + side * ex, cy, u, side, look);
  }
};
const _faceSide = faceSide;
faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false) => {
  _faceSide(p, hx, hy, W, expr, lid, brim, skin, moustache, stout);
  if (!CUR || !CUR.lashes) return;
  const u = W / 100, kind = eyeKind(FACE[expr].eye[1], lid);
  lashFlick(p, kind, hx + 27 * u, hy, u, 1, 0.6);
};

/** "Zzz" rising from a sleepy head, on a 360 x 360 canvas; t in 0..1 (cartoon symbol, reads the same both ways) */
export const fxZzz = (p, t) => {
  const g = p.g;
  g.lineJoin = "round"; g.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const k = ((t + i / 3) % 1), s = 26 + 26 * k, x = 70 + i * 80 + 30 * k, y = 300 - 210 * k;
    const a = Math.min(1, Math.min(k / 0.15, (1 - k) / 0.25));
    if (a <= 0) continue;
    g.globalAlpha = a;
    const z = [[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]];
    g.beginPath(); z.forEach(([zx, zy], j) => (j ? g.lineTo(zx, zy) : g.moveTo(zx, zy)));
    g.strokeStyle = INK; g.lineWidth = 0.42 * s + 10; g.stroke();
    g.strokeStyle = "#ffffff"; g.lineWidth = 0.42 * s; g.stroke();
  }
  g.globalAlpha = 1;
};

/** steam curls over a cup, on a 300 x 420 canvas; t = seconds (loops) */
export const fxSteam = (p, t) => {
  const g = p.g;
  for (let i = 0; i < 3; i++) {
    const ph = (t / 2.2 + i * 0.33) % 1, a = Math.sin(Math.PI * ph), x0 = 80 + i * 70, y0 = 400 - ph * 120;
    const pts = [];
    for (let k = 0; k <= 16; k++) { const v = k / 16; pts.push([x0 + 18 * Math.sin(v * 6 + i * 2 + t * 2), y0 - v * 230]); }
    g.globalAlpha = 0.85 * a;
    p.stroke(pts, 16, "#ffffff");
  }
  g.globalAlpha = 1;
};

/** small red heart, on a 240 x 220 canvas */
export const fxHeart = (p) => {
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    pts.push([120 + x * 6.2, 104 - y * 6.2]);
  }
  p.poly(pts, "#e2455a", 9);
  p.ell(86, 72, 12, 18, "#ff9aa8", 0, 0, 360, -30);
};

/** phone in a hand showing the time, on a 420 x 640 canvas. Diegetic text, drawn upright (never mirrored). */
export const fxPhone = (p, text) => {
  const g = p.g;
  p.poly(rrect(60, 40, 360, 600, 46), "#23252e", 12);
  p.poly(rrect(84, 70, 336, 560, 26), "#0f1a33", 0);
  const gr = g.createLinearGradient(0, 70, 0, 560); gr.addColorStop(0, "#27407a"); gr.addColorStop(1, "#0f1a33");
  g.fillStyle = gr; p.path(rrect(84, 70, 336, 560, 26), true); g.fill();
  g.fillStyle = "#ffffff"; g.font = "700 96px 'Nunito Sans', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 210, 250);
  g.font = "600 34px 'Nunito Sans', Arial, sans-serif"; g.fillStyle = "#b9c6ea"; g.fillText("alarme", 210, 330);
  p.ell(210, 470, 46, 46, "#3dbb6a", 6); // big green answer button
  // hand: ink-dot thumb over the side
  p.dot(70, 380, 34, INK); p.dot(70, 380, 26, "#eec39d");
};

/** knock: three short impact ticks, on a 300 x 300 canvas; t in 0..1 */
export const fxKnock = (p, t) => {
  const e = 1 - (1 - Math.min(1, t)) ** 2;
  for (const a of [-40, 0, 40]) {
    const b = rad(a - 180), r0 = 40 + 30 * e, r1 = 90 + 60 * e;
    p.stroke([[150 + r0 * Math.cos(b), 150 + r0 * Math.sin(b)], [150 + r1 * Math.cos(b), 150 + r1 * Math.sin(b)]], 16);
  }
};

/** warm door-light spill / lamp glow (soft additive-looking card), on a 256 x 256 canvas */
export const fxGlow = (p, col = "255,214,150") => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${col},0.9)`); gr.addColorStop(0.35, `rgba(${col},0.35)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

export { rrect, ellPts };

/** grill flames: three flickering tongues with ink, on a 400 x 300 canvas; t = seconds */
export const fxFlame = (p, t) => {
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 85, h = 150 + 60 * Math.sin(t * 11 + i * 2.3) + 30 * Math.sin(t * 17 + i), w = 34 + 8 * Math.sin(t * 9 + i);
    const tip = [x + 14 * Math.sin(t * 13 + i), 290 - h];
    const outer = [[x - w, 290], [x - w * 0.9, 290 - h * 0.45], tip, [x + w * 0.9, 290 - h * 0.45], [x + w, 290]];
    p.poly(outer, "#ff8a2a", 7);
    p.poly([[x - w * 0.5, 290], [x - w * 0.4, 290 - h * 0.3], [tip[0] * 0.3 + x * 0.7, 290 - h * 0.62], [x + w * 0.4, 290 - h * 0.3], [x + w * 0.5, 290]], "#ffd34a", 0);
  }
};

// =====================================================================================================================
// "Tião" short: the chimpanzee (front view, all poses), suits with ties, and the story's effect cards.
// Same Pen API and design space as the people: 600 x 1000 units, soles at y = 975, ink rings, light-side shading.
// =====================================================================================================================
export const TIAO = { kind: "chimp", fur: "#4b3528", furDark: "#33241b", mask: "#d9a982", hand: "#c9946f" };
export const TIAO_STATUE = { kind: "chimp", fur: "#7a8c6c", furDark: "#5d6e54", mask: "#98a888", hand: "#8a9a7a", statue: true };

/** chimp expressions: eyes (human eye kinds), brow ridge tilt [inner, outer] (+ = down), mouth */
const CHIMP_FACE = {
  neutral: { eye: ["dot", "dot"], brow: [0.02, -0.02], mouth: "flat" },
  grumpy: { eye: ["small", "small"], brow: [0.12, -0.06], mouth: "frown" },
  smug: { eye: ["lid", "lid"], brow: [0.0, 0.0], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-0.06, -0.06], mouth: "grin" },
  shout: { eye: ["shock", "shock"], brow: [-0.1, -0.08], mouth: "O" },
  shrug: { eye: ["dot", "dot"], brow: [-0.1, -0.02], mouth: "wavy" },
  wink: { eye: ["happy", "dot"], brow: [0.02, -0.06], mouth: "smirk" },
  proud: { eye: ["happy", "happy"], brow: [-0.04, -0.04], mouth: "smile" },
  angry: { eye: ["dot", "dot"], brow: [0.16, -0.08], mouth: "teeth" },
};

const chimpMouth = (p, kind, fx, y0, H, u, dark) => {
  const w = 0.34 * H.a, b = H.b;
  switch (kind) {
    case "frown": p.stroke(curve([fx - w, y0 + 0.1 * b], [fx, y0 - 0.06 * b], [fx + w, y0 + 0.1 * b]), 3.2 * u); break;
    case "smirk": p.stroke(curve([fx - w, y0 + 0.02 * b], [fx + 0.1 * w, y0 + 0.06 * b], [fx + w, y0 - 0.12 * b]), 3.2 * u); break;
    case "smile": p.stroke(curve([fx - w, y0 - 0.04 * b], [fx, y0 + 0.16 * b], [fx + w, y0 - 0.04 * b]), 3.2 * u); break;
    case "wavy": { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([fx - w + 2 * w * t, y0 + 0.04 * b * Math.sin(t * Math.PI * 3)]); } p.stroke(pts, 3 * u); break; }
    case "O": p.ell(fx, y0 + 0.06 * b, 0.14 * H.a, 0.17 * b, "#5a1f2a", 2.6 * u); break;
    case "grin": case "teeth": {
      const top = y0 - 0.06 * b, bot = y0 + (kind === "grin" ? 0.3 : 0.16) * b;
      const pts = [[fx - w * 1.05, top]];
      for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([fx + w * 1.05 * Math.cos(Math.PI * (1 - t)), top + (bot - top) * Math.sin(Math.PI * t) * (kind === "grin" ? 1 : 0.6) + (kind === "teeth" ? 0.12 * b : 0)]); }
      p.poly(pts, "#5a1f2a", 0);
      p.clip(pts, () => { p.poly([[fx - w * 1.2, top - 10 * u], [fx + w * 1.2, top - 10 * u], [fx + w * 1.2, top + 0.09 * b], [fx - w * 1.2, top + 0.09 * b]], "#fbf6ea", 0); });
      p.poly(pts, null, 2.8 * u);
      break;
    }
    default: p.stroke([[fx - w, y0], [fx + w, y0]], 3.2 * u);
  }
};

/** the chimp, front view. opts: { expr, mode: stand|sit, arm: hang|cross|throw|wave|shrug|hold, k (throw 0 wind-up -> 1 release),
 *  wave, prop: mud|poop|cert|null, medal, sash, facing, light, blink, seed, tilt } */
export const chimpFront = (p, o, opts) => {
  const { expr = "neutral", mode = "stand", arm = "hang", k = 0, wave = 0, prop = null, facing = 0, light = DEF_LIGHT, blink = 0, seed = 11, tilt = 0, look = 0 } = opts;
  const F = CHIMP_FACE[expr] ?? CHIMP_FACE.neutral, f = facing, lid = lidOf(blink);
  const H = headBlob(seed, 124, f), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, thick = thickAngle(light), ow = 5 * u;
  const fur = o.fur, furD = o.furDark, mask = o.mask, handC = o.hand;
  const torsoBot = mode === "sit" ? sole - 0.3 * HH : sole - 0.62 * HH;
  const chin = torsoBot - 1.02 * HH, hc = chin - 0.8 * H.b;
  const T = { a: 0.47 * W, b: 0.5 * (torsoBot - (chin - 0.2 * HH)), nTop: 2.0, nBot: 2.6, egg: 0.2, asym: 0.04 * f, rot: 0, noise: 0.008, seed: seed + 7 };
  const tcx = 300 + 3 * u * f, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const limb = mix(furD, INK, 0.12);
  p.rot = tilt ? [rad(tilt), 300, torsoBot] : null;
  // ---- legs + feet ----
  for (const s of [-1, 1]) {
    const hip = [tcx + s * 0.32 * T.a, torsoBot - 0.12 * HH];
    const knee = mode === "sit" ? [tcx + s * 0.95 * T.a, torsoBot - 0.18 * HH] : [tcx + s * 0.66 * T.a, torsoBot + 0.3 * HH];
    const foot = mode === "sit" ? [tcx + s * 0.78 * T.a, sole - 10 * u] : [tcx + s * 0.55 * T.a, sole - 7 * u];
    p.band(curve(hip, knee, foot), limb, 14 * u, 2.2 * u, "round");
    p.ell(foot[0] + s * 6 * u, foot[1] + 2 * u, 17 * u, 8.5 * u, handC, 2.4 * u);
    for (const d of [-1, 0, 1]) p.stroke([[foot[0] + s * 6 * u + d * 6 * u + s * 9 * u, foot[1] + 4 * u], [foot[0] + s * 6 * u + d * 6 * u + s * 9 * u, foot[1] + 9 * u]], 1.4 * u);
  }
  // ---- arms: shoulder S -> elbow E -> hand Hd ----
  const S = (s) => [tcx + s * 0.8 * T.a, chin + 0.1 * HH];
  const arms = [];
  const hang = (s) => ({ pts: [S(s), [tcx + s * 1.1 * T.a, chin + 0.55 * HH], [tcx + s * 1.02 * T.a, torsoBot + 0.34 * HH]], front: false, s });
  if (arm === "cross") {
    arms.push({ pts: [S(-1), [tcx - 1.02 * T.a, chin + 0.6 * HH], [tcx + 0.48 * T.a, chin + 0.46 * HH]], front: true, s: -1 });
    arms.push({ pts: [S(1), [tcx + 1.02 * T.a, chin + 0.66 * HH], [tcx - 0.48 * T.a, chin + 0.56 * HH]], front: true, s: 1 });
  } else if (arm === "shrug") {
    for (const s of [-1, 1]) arms.push({ pts: [S(s), [tcx + s * 1.25 * T.a, chin + 0.48 * HH], [tcx + s * 1.6 * T.a, chin + 0.12 * HH]], front: false, s, palm: true });
  } else if (arm === "hold") {
    for (const s of [-1, 1]) arms.push({ pts: [S(s), [tcx + s * 1.12 * T.a, chin + 0.56 * HH], [tcx + s * 0.42 * T.a, chin + 0.5 * HH]], front: true, s });
  } else {
    arms.push(hang(-1));
    if (arm === "throw") {
      const e = clamp(k, 0, 1);
      const E = lerp2([tcx + 1.25 * T.a, chin - 0.22 * HH], [tcx + 0.85 * T.a, chin + 0.42 * HH], e);
      const Hd = lerp2([tcx + 0.95 * T.a, chin - 0.82 * HH], [tcx + 0.05 * T.a, chin + 0.7 * HH], e);
      arms.push({ pts: [S(1), E, Hd], front: e > 0.55, s: 1 });
    } else if (arm === "wave") {
      arms.push({ pts: [S(1), [tcx + 1.28 * T.a, chin - 0.04 * HH], [tcx + 1.42 * T.a + 10 * u * wave, chin - 0.62 * HH]], front: false, s: 1, palm: true });
    } else arms.push(hang(1));
  }
  const drawArm = (a) => {
    p.band(curve(a.pts[0], a.pts[1], a.pts[2]), limb, 12 * u, 2.2 * u, "round");
    const [hx, hy] = a.pts[2];
    if (a.palm) p.ell(hx, hy, 11 * u, 12.5 * u, handC, 2.4 * u);
    else p.ell(hx, hy, 10 * u, 9.5 * u, handC, 2.4 * u);
  };
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- torso: fur, a lighter belly, sash, ink ring ----
  p.gradFill(tp, fur, mul(fur, SH_FELT), light);
  p.clip(tp, () => {
    p.ell(tcx + 4 * u * f, torsoBot - 0.42 * T.b, 0.55 * T.a, 0.62 * T.b, mix(fur, mask, 0.22), 0);
    if (opts.sash) {
      const A = [tcx + 1.1 * T.a, chin - 0.12 * HH], B = [tcx - 1.1 * T.a, torsoBot - 0.18 * HH];
      p.band([A, B], "#2f9a4c", 20 * u, 1.8 * u);
      p.band([A, B], "#f4cf3a", 6 * u, 0);
    }
  });
  p.inkRing(tp, ow, thick);
  if (opts.medal) {
    const mx = tcx + 2 * u * f, my = chin + 0.42 * HH;
    p.stroke([[mx - 0.3 * T.a, chin - 0.02 * HH], [mx, my - 12 * u]], 4.5 * u, "#3a64b8");
    p.stroke([[mx + 0.3 * T.a, chin - 0.02 * HH], [mx, my - 12 * u]], 4.5 * u, "#2f55a0");
    p.ell(mx, my, 15 * u, 15 * u, opts.medal, 2.6 * u);
    p.ell(mx, my, 10 * u, 10 * u, null, 1.2 * u);
    const g = p.g; g.save(); g.fillStyle = INK; g.font = `900 ${Math.round(16 * u)}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const [px, py] = p.P(mx, my + 0.6 * u); g.fillText(String(opts.medalText ?? "3"), px, py); g.restore();
  }
  if (prop === "cert") { // certificate between the hands, gold seal
    const cx = tcx, cy = chin + 0.52 * HH, w = 0.62 * T.a, h = 0.42 * HH;
    p.poly([[cx - w, cy - h / 2], [cx + w, cy - h / 2], [cx + w, cy + h / 2], [cx - w, cy + h / 2]], "#fbf3dc", 2.4 * u);
    for (let i = 0; i < 4; i++) p.stroke([[cx - w * 0.7, cy - h * 0.22 + i * h * 0.13], [cx + w * (i === 3 ? 0.2 : 0.7), cy - h * 0.22 + i * h * 0.13]], 1.6 * u, "#b9a57a");
    p.ell(cx + w * 0.55, cy + h * 0.25, 11 * u, 11 * u, "#e6b93a", 2 * u);
    p.poly([[cx + w * 0.5, cy + h * 0.32], [cx + w * 0.44, cy + h * 0.55], [cx + w * 0.56, cy + h * 0.47]], "#c23b3b", 1.4 * u);
  }
  for (const a of arms) if (a.front) drawArm(a);
  // ---- head: ears, fur, crown tuft, face mask, features ----
  const fx = 300 + 0.12 * f * H.a;
  for (const s of [-1, 1]) {
    const ex = 300 + s * 1.0 * H.a - 0.08 * f * H.a, ey = hc - 0.02 * H.b;
    p.ell(ex, ey, 0.3 * H.a, 0.33 * H.a, mix(mask, furD, 0.15), ow * 0.8);
    p.ell(ex + s * 0.03 * H.a, ey, 0.17 * H.a, 0.2 * H.a, mul(mask, [0.86, 0.78, 0.78]), 0);
  }
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, fur, mul(fur, SH_FELT), light, H.a);
  p.poly([[300 - 0.16 * H.a, hc - 0.9 * H.b], [300 - 0.06 * H.a, hc - 1.18 * H.b], [300 + 0.02 * H.a, hc - 0.92 * H.b], [300 + 0.12 * H.a, hc - 1.12 * H.b], [300 + 0.2 * H.a, hc - 0.88 * H.b]], fur, 2.4 * u);
  p.inkRing(hp, ow, thick);
  const eyeY = hc - 0.12 * H.b, eL = [fx - 0.27 * H.a, eyeY], eR = [fx + 0.27 * H.a, eyeY];
  const muz = [fx, hc + 0.42 * H.b];
  const shapes = [ellPts(eL[0], eL[1] - 0.02 * H.b, 0.34 * H.a, 0.33 * H.b), ellPts(eR[0], eR[1] - 0.02 * H.b, 0.34 * H.a, 0.33 * H.b), ellPts(muz[0], muz[1], 0.62 * H.a, 0.42 * H.b)];
  for (const s of shapes) p.poly(s, null, 2.6 * u * 2);
  for (const s of shapes) p.poly(s, mask, 0);
  p.clip(shapes[2], () => p.ell(muz[0] - 0.2 * H.a, muz[1] - 0.18 * H.b, 0.3 * H.a, 0.16 * H.b, mix(mask, "#ffffff", 0.18), 0));
  // brow ridge, eyes, nostrils, mouth
  for (const [side, e] of [[-1, eL], [1, eR]]) {
    const [bi, bo] = F.brow, by = hc - 0.42 * H.b;
    const inner = [e[0] - side * 0.17 * H.a, by + bi * H.b], outer = [e[0] + side * 0.24 * H.a, by + bo * H.b];
    p.band([inner, outer], furD, 7 * u, 1.6 * u, "round");
    const kind = eyeKind(F.eye[side < 0 ? 0 : 1], lid);
    eye(p, kind, e[0], e[1], u, side, look, mask);
  }
  for (const s of [-1, 1]) p.ell(fx + s * 0.075 * H.a, hc + 0.2 * H.b, 2.4 * u, 1.8 * u, INK, 0);
  chimpMouth(p, F.mouth, fx, hc + 0.56 * H.b, H, u, furD);
  // ---- thrown things in the hand (before release) ----
  if ((prop === "mud" || prop === "poop") && arm === "throw" && k < 0.55) {
    const a = arms.find((x) => x.s === 1), [hx, hy] = a.pts[2];
    if (prop === "mud") ballMud(p, hx, hy - 12 * u, 13 * u, u); else poopSwirl(p, hx, hy - 10 * u, 15 * u, u);
  }
  p.rot = null;
};

const ballMud = (p, x, y, r, u) => {
  p.ell(x, y, r, r * 0.92, "#7a5232", 2.4 * u);
  p.ell(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.22, "#a07450", 0, 0, 360, -30);
};
const poopSwirl = (p, x, y, r, u) => {
  p.ell(x, y + 0.45 * r, 1.05 * r, 0.5 * r, "#6b4426", 2.2 * u);
  p.ell(x, y, 0.8 * r, 0.42 * r, "#6b4426", 2.2 * u);
  p.ell(x, y - 0.38 * r, 0.52 * r, 0.32 * r, "#6b4426", 2.2 * u);
  p.poly([[x - 0.18 * r, y - 0.6 * r], [x + 0.05 * r, y - 0.95 * r], [x + 0.2 * r, y - 0.58 * r]], "#6b4426", 2.2 * u);
  p.ell(x - 0.3 * r, y - 0.05 * r, 0.16 * r, 0.09 * r, "#9a6a44", 0);
};
/** a flying blob of mud / poop (card 200 x 200) */
export const fxMud = (p, spin = 0) => { p.rot = [spin, 100, 100]; ballMud(p, 100, 100, 62, 4.6); p.rot = null; };
export const fxPoop = (p, spin = 0) => { p.rot = [spin * 0.3, 100, 110]; poopSwirl(p, 100, 110, 70, 4.6); p.rot = null; };
/** splat (card 300 x 300), t 0..1 grows */
export const fxSplat = (p, col = "#7a5232", seed = 1) => {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = (i % 2 ? 0.55 : 0.85 + 0.25 * Math.sin(i * 7.3 + seed)) * 120;
    pts.push([150 + Math.cos(a) * r, 150 + Math.sin(a) * r]);
  }
  p.poly(crPts(pts, true, 3), col, 7);
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + seed, d = 135 + 10 * (i % 3); p.ell(150 + Math.cos(a) * d, 150 + Math.sin(a) * d, 12, 11, col, 5); }
  p.ell(120, 115, 26, 16, mix(col, "#ffffff", 0.25), 0, 0, 360, -25);
};
/** confetti burst (card 600 x 600), t 0..1 */
export const fxConfetti = (p, t, seed = 3) => {
  const cols = ["#f2c14e", "#e2455a", "#3a8fd8", "#3fae5b", "#f08a3c", "#ffffff"];
  for (let i = 0; i < 46; i++) {
    const a = rnd(seed, i) * Math.PI * 2, sp = 120 + 180 * rnd(seed, i + 50), x = 300 + Math.cos(a) * sp * Math.min(1, t * 1.6), y = 300 + Math.sin(a) * sp * Math.min(1, t * 1.6) + 260 * t * t;
    const r = 7 + 5 * rnd(seed, i + 90), ang = rnd(seed, i + 7) * 6 + t * 9 * (i % 2 ? 1 : -1);
    p.poly(rotPts([[x - r, y - r * 0.5], [x + r, y - r * 0.5], [x + r, y + r * 0.5], [x - r, y + r * 0.5]], ang, x, y), cols[i % cols.length], 2);
  }
};
const txt = (p, s, x, y, size, col = INK, weight = 900, align = "center", font = "'Nunito Sans', sans-serif") => {
  const g = p.g; g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle";
  g.fillText(s, x, y); g.restore();
};
const txtOut = (p, s, x, y, size, col, out = INK, lw = 10) => {
  const g = p.g; g.save(); g.font = `900 ${size}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.strokeStyle = out; g.lineWidth = lw; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore();
};
/** chimp head portrait for posters / covers (centre x,y, scale s of the 600-unit design) */
const chimpHead = (p, x, y, s, expr = "smug", sash = false) => {
  const g = p.g; g.save(); g.translate(x - 300 * s, y - 330 * s); g.scale(s, s);
  chimpFront(p, TIAO, { expr, arm: "wave", wave: 0.3, sash, seed: 11, light: rad(-120) });
  g.restore();
};
/** campaign poster (card 600 x 840) */
export const fxPoster = (p, line2 = "PRA PREFEITO") => {
  p.poly([[10, 10], [590, 10], [590, 830], [10, 830]], "#f4cf3a", 8);
  p.poly([[10, 600], [590, 600], [590, 830], [10, 830]], "#2f9a4c", 0);
  p.poly([[10, 10], [590, 10], [590, 830], [10, 830]], null, 8);
  chimpHead(p, 300, 330, 0.62, "smug", true);
  txtOut(p, "TIÃO", 300, 660, 120, "#ffffff", INK, 14);
  txt(p, line2, 300, 770, 54, "#ffffff", 900);
};
/** magazine cover (card 600 x 800) */
export const fxCover = (p) => {
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], "#f7f2e8", 8);
  p.poly([[8, 8], [592, 8], [592, 130], [8, 130]], "#e2455a", 0);
  txt(p, "REVISTA DE HUMOR", 300, 72, 52, "#ffffff", 900);
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], null, 8);
  chimpHead(p, 300, 345, 0.74, "grin", true);
  p.poly(rotPts([[40, 600], [560, 600], [560, 760], [40, 760]], -0.06, 300, 680), "#f4cf3a", 6);
  txt(p, "TIÃO PRA", 300, 640, 66, INK, 900);
  txt(p, "PREFEITO!", 300, 718, 74, "#c22f45", 900);
};
/** ballot paper, portrait (card 600 x 900), k 0..1 writes "TIÃO" on the blank line */
export const fxBallot = (p, k) => {
  p.poly([[10, 10], [590, 10], [590, 890], [10, 890]], "#fbf6e6", 7);
  txt(p, "ELEIÇÕES 1988", 300, 78, 52, INK, 900);
  txt(p, "PREFEITO", 300, 136, 40, "#6a5a4a", 700);
  p.stroke([[50, 176], [550, 176]], 3, "#b8ab92");
  for (let i = 0; i < 5; i++) { const y = 232 + i * 64; p.poly([[60, y - 18], [96, y - 18], [96, y + 18], [60, y + 18]], null, 3); p.stroke([[122, y], [330 + 110 * (i % 2), y]], 10, "#d9cfb8"); }
  p.stroke([[50, 560], [550, 560]], 3, "#b8ab92");
  txt(p, "OU ESCREVA UM NOME:", 300, 606, 36, "#6a5a4a", 900);
  p.stroke([[60, 790], [540, 790]], 3, "#b8ab92");
  const x1 = 70 + 470 * clamp(k, 0, 1);
  p.clip([[0, 620], [x1, 620], [x1, 880], [0, 880]], () => txt(p, "TIÃO", 300, 712, 150, "#1d3a8a", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif"));
  if (k > 0 && k < 1.02) {
    const px = Math.min(560, x1 + 4), py = 745 - 34 * Math.abs(Math.sin(k * 22));
    p.band([[px, py], [px + 110, py - 190]], "#2f55a0", 24, 3, "round");
    p.poly([[px, py], [px + 12, py - 20], [px - 7, py - 15]], "#e9e2d3", 3);
    p.ell(px + 72, py - 86, 36, 28, "#e8b48f", 4, 0, 360, -58);
  }
};
/** tally board, portrait (card 600 x 800): n votes for Tião */
export const fxBoard = (p, n, glowK = 0) => {
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], "#1f3a2e", 8);
  txt(p, "APURAÇÃO", 300, 74, 66, "#e9e2d3", 900);
  p.stroke([[40, 128], [560, 128]], 4, "#e9e2d3");
  for (let i = 0; i < 3; i++) { const y = 186 + i * 66; p.stroke([[60, y], [300 - i * 50, y]], 22, "#5f7a6a"); p.stroke([[400, y], [540 - i * 30, y]], 22, "#5f7a6a"); }
  if (glowK > 0) p.poly([[26, 400], [574, 400], [574, 760], [26, 760]], `rgba(244,207,58,${0.28 * glowK})`, 0);
  txt(p, "TIÃO", 300, 480, 120, "#f4cf3a", 900);
  const s = Math.round(n).toLocaleString("pt-BR");
  txt(p, s, 300, 650, 120, "#ffffff", 900);
};
/** red rubber stamp "NULO" (card 600 x 300) */
export const fxStamp = (p) => {
  const g = p.g; g.save(); g.globalAlpha = 0.9;
  g.strokeStyle = "#d42a2a"; g.lineWidth = 16; g.strokeRect(20, 20, 560, 260);
  txt(p, "NULO", 300, 155, 190, "#d42a2a", 900);
  g.restore();
};
/** record book, open (card 900 x 640) */
export const fxBook = (p, k = 1) => {
  p.poly([[20, 60], [880, 60], [880, 620], [20, 620]], "#7a1f2e", 7);
  const pg = (x0, x1) => [[x0, 80], [x1, 80], [x1, 600], [x0, 600]];
  p.poly(pg(40, 446), "#fbf3dc", 4); p.poly(pg(454, 860), "#fbf3dc", 4);
  txt(p, "LIVRO DOS", 243, 150, 46, "#8a6a2a", 900); txt(p, "RECORDES", 243, 205, 52, "#8a6a2a", 900);
  p.ell(243, 380, 92, 92, "#e6b93a", 5); p.ell(243, 380, 70, 70, null, 3); txt(p, "★", 243, 384, 96, "#fff3c4", 900, "center", "sans-serif");
  txt(p, "CHIMPANZÉ", 657, 170, 54, INK, 900); txt(p, "MAIS VOTADO", 657, 232, 50, INK, 900); txt(p, "DO MUNDO", 657, 292, 50, INK, 900);
  p.stroke([[520, 340], [800, 340]], 4, "#c9b27a");
  txt(p, "400.000", 657, 420, 86, "#c22f45", 900); txt(p, "VOTOS", 657, 492, 44, "#6a5a4a", 900);
  if (k < 1) p.poly([[454, 80], [454 + 406 * (1 - k), 80], [454 + 406 * (1 - k), 600], [454, 600]], "#efe3c2", 4);
};
/** simplified Brazilian flag (card 700 x 490), w = wave phase */
export const fxFlag = (p, w = 0) => {
  const Wv = (x, y) => [x, y + 10 * Math.sin(x / 90 + w)];
  const R = (x0, y0, x1, y1) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(Wv(x0 + (x1 - x0) * i / 12, y0)); for (let i = 12; i >= 0; i--) pts.push(Wv(x0 + (x1 - x0) * i / 12, y1)); return pts; };
  p.poly(R(20, 30, 680, 460), "#239b4c", 6);
  p.poly([Wv(350, 70), Wv(640, 245), Wv(350, 420), Wv(60, 245)], "#f2c81f", 4);
  const c = Wv(350, 245); p.ell(c[0], c[1], 100, 100, "#2c3f8f", 4);
  p.clip(ellPts(c[0], c[1], 100, 100), () => p.arc(c[0] + 40, c[1] + 210, 250, 250, 236, 304, 18, "#f4f1e6"));
};
/** zoo sign on a post (card 500 x 300) */
export const fxZooSign = (p, s = "TIÃO") => {
  p.poly([[20, 30], [480, 30], [480, 250], [20, 250]], "#8a5a34", 7);
  p.poly([[40, 50], [460, 50], [460, 230], [40, 230]], "#a8744a", 0);
  txt(p, s, 250, 146, 118, "#fbf3dc", 900);
};
/** stage banner (card 1200 x 300) */
export const fxBanner = (p) => {
  p.poly([[10, 10], [1190, 10], [1190, 290], [10, 290]], "#2f9a4c", 8);
  const g = p.g; g.save(); g.strokeStyle = "#f4cf3a"; g.lineWidth = 6; g.strokeRect(30, 30, 1140, 240); g.restore();
  txtOut(p, "TIÃO PREFEITO", 600, 152, 150, "#f4cf3a", INK, 14);
};
/** podium number tile (card 200 x 200) */
export const fxNum = (p, s) => txtOut(p, s, 100, 104, 160, "#ffffff", INK, 12);

// ================================================================ football short (149 x 0)
// extra faces (brow = [inner, outer] drop in u; + = down)
Object.assign(FACE, {
  sad: { eye: ["lid", "lid"], brow: [-4, 2], mouth: "frown" },
  angry: { eye: ["dot", "dot"], brow: [5, -3], mouth: "teeth" },
  smug: { eye: ["lid", "lid"], brow: [1, -2], mouth: "smirk" },
  wink: { eye: ["happy", "dot"], brow: [-2, -3], mouth: "smirk" },
  confused: { eye: ["dot", "small"], brow: [-5, 1], mouth: "wave" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [-2, 1], mouth: "O" },
  bored: { eye: ["slit", "slit"], brow: [1, 1], mouth: "dash" },
  cheer: { eye: ["happy", "happy"], brow: [-4, -4], mouth: "laugh" },
});

/** shirt details, drawn inside the torso clip: stripes / hoops, V collar, number */
const kitTorso = (p, K, cx, chin, bot, Ta, HH, u) => {
  if (K.stripe) for (let i = -3; i <= 3; i++) { const x = cx + i * 0.44 * Ta; p.stroke([[x, chin - 0.3 * HH], [x, bot + 0.1 * HH]], 0.18 * Ta, K.stripe); }
  if (K.hoops) for (let i = 0; i < 6; i++) { const y = chin + i * 0.22 * HH; p.stroke([[cx - 1.4 * Ta, y], [cx + 1.4 * Ta, y]], 0.09 * HH, K.hoops); }
  if (K.band) p.stroke([[cx - 1.4 * Ta, chin + 0.36 * HH], [cx + 1.4 * Ta, chin + 0.36 * HH]], 0.2 * HH, K.band);
  const col = K.collar ?? shade(K.shirt, 0.7);
  p.poly([[cx - 9 * u, chin - 0.04 * HH], [cx + 9 * u, chin - 0.04 * HH], [cx, chin + 0.15 * HH]], col, 1.4 * u);
  if (K.num != null) {
    const g = p.g, [nx, ny] = p.P(cx, chin + 0.56 * HH);
    g.save(); g.translate(nx, ny); if (p.rot) g.rotate(p.rot[0]);
    g.font = `900 ${0.36 * HH}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = 2.6 * u; g.strokeStyle = INK; g.strokeText(String(K.num), 0, 0);
    g.fillStyle = K.numCol ?? "#ffffff"; g.fillText(String(K.num), 0, 0); g.restore();
  }
};

/** a gold cup trophy centred at (cx, cy), total height h */
const trophyArt = (p, cx, cy, h, gold = "#f2c14e") => {
  const s = h / 100, top = cy - 50 * s, ol = Math.max(2, 2.2 * s), dk = shade(gold, 0.78);
  // handles
  for (const sd of [-1, 1]) {
    p.line(crPts([[cx + sd * 22 * s, top + 12 * s], [cx + sd * 36 * s, top + 10 * s], [cx + sd * 37 * s, top + 26 * s], [cx + sd * 20 * s, top + 40 * s]], false, 6), gold, 4.5 * s);
  }
  // bowl
  const bowl = crPts([[cx - 27 * s, top + 4 * s], [cx + 27 * s, top + 4 * s], [cx + 24 * s, top + 30 * s], [cx + 10 * s, top + 50 * s], [cx - 10 * s, top + 50 * s], [cx - 24 * s, top + 30 * s]], true, 6);
  p.poly(bowl, gold, ol);
  p.clip(bowl, () => p.poly([[cx + 6 * s, top], [cx + 30 * s, top], [cx + 30 * s, top + 60 * s], [cx + 4 * s, top + 60 * s]], dk, 0));
  p.ell(cx, top + 4 * s, 27 * s, 5 * s, shade(gold, 1.08), ol);
  p.ell(cx - 12 * s, top + 20 * s, 4 * s, 9 * s, "rgba(255,255,255,0.75)", 0, 0, 360, -12);
  // stem + base
  p.poly([[cx - 5 * s, top + 49 * s], [cx + 5 * s, top + 49 * s], [cx + 7 * s, top + 66 * s], [cx - 7 * s, top + 66 * s]], gold, ol);
  p.ell(cx, top + 67 * s, 15 * s, 4.5 * s, gold, ol);
  p.poly([[cx - 22 * s, top + 72 * s], [cx + 22 * s, top + 72 * s], [cx + 24 * s, top + 100 * s], [cx - 24 * s, top + 100 * s]], "#5a3a22", ol);
  p.poly([[cx - 12 * s, top + 80 * s], [cx + 12 * s, top + 80 * s], [cx + 12 * s, top + 92 * s], [cx - 12 * s, top + 92 * s]], gold, ol * 0.6);
};
export const fxTrophy = (p) => trophyArt(p, 150, 205, 380);

const rr = (x0, y0, x1, y1, r) => rrect(x0, y0, x1, y1, r);
/** stadium scoreboard face (card 1000 x 640): o = { head, l, r, clock, flash } */
export const fxScore = (p, o) => {
  p.poly(rr(10, 10, 990, 630, 40), "#f4cf3a", 9);
  p.poly(rr(34, 34, 966, 606, 26), "#16203c", 5);
  p.poly(rr(56, 54, 944, 150, 16), "#0b1128", 0);
  const g = p.g;
  if (o.flash) { g.save(); g.globalAlpha = 0.35 * o.flash; p.poly(rr(34, 34, 966, 606, 26), "#f4cf3a", 0); g.restore(); }
  txt(p, o.head ?? "", 500, 104, o.head && o.head.length > 10 ? 62 : 80, "#ffd15a", 900);
  // team chips (o.cl / o.cr: colours; o.nl / o.nr: short names next to them)
  for (const [x, c, n] of [[250, o.cl ?? "#2fa35a", o.nl], [750, o.cr ?? "#d93b3b", o.nr]]) {
    p.ell(n ? x - 70 : x, 214, 40, 40, c, 6); p.ell(n ? x - 70 : x, 214, 22, 22, null, 3);
    if (n) txt(p, n, x + 40, 216, 64, "#ffffff", 900);
  }
  if (o.l == null) { // clock mode: a big game clock instead of the score
    p.poly(rr(170, 290, 830, 520, 24), "#0b1128", 0);
    txt(p, o.clock ?? "", 500, 410, 190, "#ffd15a", 900);
    return;
  }
  const sz = (s) => (String(s).length >= 3 ? 178 : 240);
  txt(p, String(o.l), 250, 388, sz(o.l), "#ffffff", 900);
  txt(p, String(o.r ?? 0), 750, 388, sz(o.r ?? 0), "#ffffff", 900);
  txt(p, "×", 500, 380, 110, "#8a93b0", 900);
  if (o.clock) { p.poly(rr(360, 512, 640, 586, 14), "#0b1128", 0); txt(p, o.clock, 500, 551, 54, "#ffd15a", 900); }
};

// ---------------- map: Africa + Madagascar (lon, lat) ----------------
const AFRICA = [[-5.8, 35.8], [-1, 35.3], [3, 36.8], [8.5, 36.9], [10.2, 37.2], [11, 36.8], [10.3, 34.2], [11.5, 33.1], [13.2, 32.9], [15.2, 32.3], [19, 30.3],
  [20.1, 32.1], [23, 32.6], [25, 31.6], [29.9, 31.2], [32.3, 31.3], [32.6, 29.9], [33.5, 27.5], [35.5, 24], [37.2, 21], [38.5, 18], [39.5, 15.5], [42.4, 12.6],
  [43.1, 11.6], [45, 10.4], [48, 11.2], [51.2, 11.8], [50.8, 9.5], [49.5, 6.5], [48, 4.5], [46, 2.5], [45.3, 2], [42.5, -0.4], [40.9, -2.3], [39.7, -4.1],
  [39.3, -6.8], [40.4, -10.5], [40.6, -14.5], [39.5, -16.5], [36.9, -17.9], [34.8, -19.8], [35.5, -22], [35.5, -24], [32.6, -25.9], [31, -29.9], [27.9, -33],
  [25.6, -34], [20, -34.8], [18.4, -34.1], [17.9, -32], [15, -27], [14.5, -22.9], [12, -18], [11.8, -16], [13, -12.5], [13.2, -8.8], [12.3, -6], [9.3, -1],
  [9, 0.5], [9.7, 4], [6, 4.3], [3.4, 6.4], [0, 5.6], [-4, 5.2], [-7.5, 4.4], [-13.2, 8.5], [-14.6, 10.6], [-17.4, 14.7], [-16, 18], [-17, 21], [-15, 24.5],
  [-14, 26], [-13, 27.5], [-9.6, 30.4], [-7.6, 33.6], [-6.8, 34]];
const MADA = [[49.25, -11.95], [49.7, -12.8], [50.1, -13.9], [50.3, -14.9], [50.5, -15.4], [49.8, -16.6], [49.4, -18.15], [48.9, -19.5], [48.4, -20.9],
  [48, -22.15], [47.5, -23.5], [47, -25], [46, -25.3], [45.1, -25.6], [44, -25], [43.65, -23.35], [43.3, -22], [43.8, -20.6], [44.3, -20.3], [44.45, -19],
  [44.1, -17.6], [44.5, -16.2], [46.3, -15.7], [47.1, -15.1], [47.9, -14.3], [48.3, -13.4], [48.9, -12.5]];
/** map card (700 x 960): k = Madagascar highlight 0..1, kA = "ÁFRICA" label 0..1, t = time (pulse) */
export const fxMap = (p, k = 0, kA = 0, t = 0, kY = 0) => {
  const X = (lon) => 92 + (lon + 18) * 7.2, Y = (lat) => 70 + (38 - lat) * 7.2;
  const P = (pts) => pts.map(([lo, la]) => [X(lo), Y(la)]);
  p.poly(rr(14, 14, 686, 946, 34), "#fbf3dc", 8);
  p.poly(rr(40, 40, 660, 750, 22), "#9fd6ea", 4);
  const g = p.g; g.save(); p.path(rr(40, 40, 660, 750, 22), true); g.clip();
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3;
  for (let y = 70; y < 760; y += 46) for (let x = 60 + ((y / 46) % 2) * 40; x < 660; x += 90) { g.beginPath(); g.arc(x, y, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  g.restore();
  p.poly(crPts(P(AFRICA), true, 3), "#f2d27a", 6);
  p.clip(crPts(P(AFRICA), true, 3), () => { p.poly(crPts(P([[-18, 15], [52, 15], [52, -4], [-18, -4]]), true, 2), "#9bcf6a", 0); p.poly(crPts(P([[-18, -4], [52, -4], [52, -40], [-18, -40]]), true, 2), "#b8d77a", 0); });
  p.poly(crPts(P(AFRICA), true, 3), null, 6);
  if (kA > 0) { g.save(); g.globalAlpha = Math.min(1, kA * 1.5); txtOut(p, "ÁFRICA", X(17), Y(6), 64 * (0.7 + 0.3 * Math.min(1, kA)), "#ffffff", INK, 12); g.restore(); }
  // Madagascar: pulses red, grows a little
  const c = [X(46.9), Y(-19)], sc = 1 + 0.55 * k + 0.06 * k * Math.sin(t * 8);
  const mp = crPts(P(MADA), true, 3).map(([x, y]) => [c[0] + (x - c[0]) * sc, c[1] + (y - c[1]) * sc]);
  if (k > 0) { p.ell(c[0], c[1], 58 * sc, 80 * sc, `rgba(255,255,255,${0.55 * k})`, 0); }
  p.poly(mp, k > 0 ? "#e2453c" : "#f2d27a", 5);
  if (k > 0) {
    const pin = [c[0] + 6, c[1] - 18 - 120 * (1 - Math.min(1, k * 1.4)) ** 2];
    p.poly([[pin[0], pin[1] + 8], [pin[0] - 22, pin[1] - 40], [pin[0] + 22, pin[1] - 40]], "#c22f45", 5);
    p.ell(pin[0], pin[1] - 52, 30, 30, "#e2453c", 6); p.ell(pin[0], pin[1] - 52, 12, 12, "#ffffff", 0);
  }
  p.poly(rr(40, 40, 660, 750, 22), null, 4);
  // label under the map
  if (k > 0) { const s = 0.6 + 0.4 * Math.min(1, k * 1.3); txtOut(p, "MADAGASCAR", 350, 850, 80 * s, "#e2453c", INK, 14); }
  // the year, a red badge in the top-left of the sea
  if (kY > 0) {
    const s = 0.5 + 0.5 * Math.min(1, kY) + 0.12 * Math.sin(Math.min(1, kY) * Math.PI), g2 = p.g;
    g2.save(); g2.translate(178, 150); g2.rotate(-0.1); g2.scale(s, s);
    p.poly(rr(-118, -56, 118, 56, 22), "#c22f45", 6); txt(p, "2002", 0, 4, 84, "#ffffff", 900);
    g2.restore();
  }
};

/** tactics board on an easel (card 720 x 980): k 0..1 draws the plan (arrows to their own goal) */
export const fxTactic = (p, k = 1) => {
  p.poly(rr(16, 16, 704, 964, 26), "#d9dde3", 8);
  p.poly(rr(40, 40, 680, 940, 16), "#fbfbf7", 4);
  txt(p, "PLANO", 360, 112, 96, "#d42a2a", 900, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  p.stroke([[120, 160], [600, 160]], 8, "#d42a2a");
  // pitch, portrait: their own goal at the bottom
  const L = 110, R = 610, T = 210, B = 900, gr = "#2f8a4c";
  p.poly([[L, T], [R, T], [R, B], [L, B]], null, 0);
  const g = p.g; g.save(); g.strokeStyle = gr; g.lineWidth = 6; g.lineJoin = "round";
  g.strokeRect(L, T, R - L, B - T); g.beginPath(); g.moveTo(L, (T + B) / 2); g.lineTo(R, (T + B) / 2); g.stroke();
  g.beginPath(); g.arc(360, (T + B) / 2, 70, 0, Math.PI * 2); g.stroke();
  g.strokeRect(240, T, 240, 90); g.strokeRect(240, B - 90, 240, 90);
  g.lineWidth = 10; g.strokeRect(310, B - 6, 100, 26); g.strokeRect(310, T - 20, 100, 26);
  g.restore();
  // our players (X) around the centre circle, all facing their own goal
  const xs = [[250, 520], [470, 520], [360, 600], [200, 650], [520, 650], [360, 470]];
  for (const [x, y] of xs) { p.stroke([[x - 18, y - 18], [x + 18, y + 18]], 9, "#d42a2a"); p.stroke([[x + 18, y - 18], [x - 18, y + 18]], 9, "#d42a2a"); }
  // the arrows: drawn progressively
  const goal = [360, B - 10];
  xs.forEach(([x, y], i) => {
    const kk = Math.max(0, Math.min(1, k * 1.6 - i * 0.12));
    if (kk <= 0) return;
    const mid = [(x + goal[0]) / 2 + (x < 360 ? -40 : x > 360 ? 40 : 0), (y + goal[1]) / 2];
    const c = crPts([[x, y + 26], mid, goal], false, 10), n = Math.max(2, Math.round(c.length * kk)), part = c.slice(0, n);
    p.stroke(part, 7, "#1d3a8a");
    if (kk >= 1) { const a = part[part.length - 2], b = part[part.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      p.poly([[b[0] + Math.cos(ang) * 6, b[1] + Math.sin(ang) * 6], [b[0] + Math.cos(ang + 2.5) * 30, b[1] + Math.sin(ang + 2.5) * 30], [b[0] + Math.cos(ang - 2.5) * 30, b[1] + Math.sin(ang - 2.5) * 30]], "#1d3a8a", 0); }
  });
  if (k >= 0.9) { const s = Math.min(1, (k - 0.9) * 10);
    p.poly(rr(360 - 150 * s, B - 168 - 34 * s, 360 + 150 * s, B - 168 + 34 * s, 14), "#fff3b0", 4 * s);
    txt(p, "NOSSO GOL", 360, B - 166, 52 * s, "#d42a2a", 900, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif"); }
};

/** stopwatch (card 720 x 900): sec = hand position, k = label pop */
export const fxWatch = (p, sec = 0, k = 1) => {
  const cx = 360, cy = 500, R = 270;
  p.poly(rr(320, 120, 400, 210, 14), "#c9ccd2", 6); p.ell(360, 112, 64, 34, "#d9dde3", 6);
  for (const sd of [-1, 1]) { const a = -Math.PI / 2 + sd * 0.75; p.ell(cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26), 30, 22, "#c9ccd2", 6, 0, 360, (a * 180) / Math.PI + 90); }
  p.ell(cx, cy, R + 34, R + 34, "#d9dde3", 9); p.ell(cx, cy, R, R, "#ffffff", 6);
  // the 36-second wedge
  const g = p.g, a0 = -Math.PI / 2, a1 = a0 + (36 / 60) * Math.PI * 2;
  g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 14, a0, a1); g.closePath(); g.fillStyle = "rgba(226,69,60,0.22)"; g.fill(); g.restore();
  for (let i = 0; i < 60; i++) { const a = a0 + (i / 60) * Math.PI * 2, r0 = i % 5 ? R - 26 : R - 46; p.stroke([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)]], i % 5 ? 4 : 9, INK); }
  const ah = a0 + (sec / 60) * Math.PI * 2;
  p.stroke([[cx - Math.cos(ah) * 40, cy - Math.sin(ah) * 40], [cx + Math.cos(ah) * (R - 40), cy + Math.sin(ah) * (R - 40)]], 10, "#e2453c");
  p.ell(cx, cy, 20, 20, "#e2453c", 5);
  const s = 0.5 + 0.5 * Math.min(1, k);
  txtOut(p, "36s", cx, cy + 120, 120 * s, "#e2453c", INK, 12);
};

/** the morning-after newspaper (card 720 x 960) */
export const fxNews = (p) => {
  p.poly([[20, 20], [700, 30], [690, 940], [24, 930]], "#f4efe2", 7);
  txt(p, "O DIÁRIO", 360, 96, 84, INK, 900, "center", "Georgia, 'Times New Roman', serif");
  p.stroke([[60, 140], [660, 142]], 4, INK); p.stroke([[60, 152], [660, 154]], 2, INK);
  txt(p, "1º DE NOVEMBRO DE 2002", 360, 178, 30, "#4a4450", 700);
  txt(p, "149 × 0", 360, 300, 180, INK, 900);
  txt(p, "PLACAR HISTÓRICO!", 360, 420, 58, "#c22f45", 900);
  // photo: a goal stuffed with balls
  p.poly([[70, 470], [650, 470], [650, 720], [70, 720]], "#cfd6c8", 5);
  p.poly([[70, 640], [650, 640], [650, 720], [70, 720]], "#8fbf6a", 0);
  const g = p.g; g.save(); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.strokeRect(160, 520, 400, 160); g.restore();
  for (let i = 0; i < 46; i++) { const x = 180 + (i * 53) % 360 + 8 * Math.sin(i), y = 668 - Math.floor(i / 7) * 22 - 10 * Math.sin(i * 1.7); p.ell(x, y, 15, 15, "#ffffff", 3); p.ell(x - 3, y - 2, 5, 5, INK, 0); }
  p.poly([[70, 470], [650, 470], [650, 720], [70, 720]], null, 5);
  for (let c = 0; c < 3; c++) for (let i = 0; i < 7; i++) p.stroke([[70 + c * 200, 760 + i * 24], [240 + c * 200 - (i === 6 ? 60 : 0), 760 + i * 24]], 9, "#bdb6a6");
};

/** framed world-record plaque (card 720 x 900): crack 0..1 shatters the glass from (cx, cy) */
export const fxPlaque = (p, crack = 0) => {
  p.poly(rr(10, 10, 710, 890, 18), "#6e4a30", 8);
  p.poly(rr(50, 50, 670, 850, 10), "#1f3a2e", 5);
  txt(p, "RECORDE", 360, 150, 104, "#f4cf3a", 900); txt(p, "MUNDIAL", 360, 250, 78, "#f4cf3a", 900);
  p.stroke([[150, 310], [570, 310]], 5, "#c9a24a");
  txt(p, "MAIOR GOLEADA", 360, 370, 58, "#e9e2d3", 900); txt(p, "DO FUTEBOL", 360, 432, 58, "#e9e2d3", 900);
  // a little sepia team photo
  p.poly([[200, 500], [520, 500], [520, 760], [200, 760]], "#e8d2a8", 6);
  p.poly([[222, 522], [498, 522], [498, 738], [222, 738]], "#b8915e", 0);
  for (let i = 0; i < 4; i++) { const x = 262 + i * 66; p.ell(x, 600, 22, 25, "#8a6a42", 3); p.poly(rrect(x - 30, 628, x + 30, 738, 12), i % 2 ? "#6e5232" : "#7a5c38", 3); }
  // glass glare
  const g = p.g; g.save(); g.globalAlpha = 0.16; p.poly([[60, 60], [300, 60], [120, 840], [60, 840]], "#ffffff", 0); g.restore();
  if (crack > 0) {
    const cx = 420, cy = 330, k = Math.min(1, crack);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45 + 0.3 * Math.sin(i * 7.1), L = (180 + 260 * rnd(5, i)) * k, pts = [[cx, cy]];
      for (let j = 1; j <= 4; j++) pts.push([cx + Math.cos(a + 0.18 * Math.sin(i + j * 3)) * L * j / 4, cy + Math.sin(a + 0.18 * Math.cos(i * 2 + j)) * L * j / 4]);
      p.stroke(pts, 5, "rgba(255,255,255,0.9)"); p.stroke(pts, 2, "rgba(60,70,90,0.6)");
    }
    for (let r = 1; r <= 3; r++) { const pts = []; for (let i = 0; i <= 14; i++) { const a = i * 0.45 + 0.3 * Math.sin(i * 7.1), L = r * 55 * k * (0.8 + 0.3 * rnd(9, i + r * 20)); pts.push([cx + Math.cos(a) * L, cy + Math.sin(a) * L]); } p.stroke(pts, 4, "rgba(255,255,255,0.85)"); }
    p.ell(cx, cy, 14 * k, 14 * k, "#ffffff", 0);
  }
};

const SEPIA = { bg: "#c9a979", dark: "#5a4226", mid: "#8a6a42", light: "#e8d2a8", skin: "#d6b088", hair: "#3a2a1a" };
/** 1885 team photo (card 760 x 980), drawn with the cast in sepia; k = year stamp */
export const fx1885 = (p, k = 0) => {
  p.poly(rr(14, 14, 746, 966, 10), "#f2e6cc", 7);
  p.poly([[54, 54], [706, 54], [706, 760], [54, 760]], SEPIA.bg, 5);
  const g = p.g;
  p.clip([[54, 54], [706, 54], [706, 760], [54, 760]], () => {
    p.poly([[54, 560], [706, 560], [706, 760], [54, 760]], "#a88a5c", 0);
    const kit = { shirt: "#7a5c38", shorts: "#efe0c0", socks: "#5a4226", hoops: "#efe0c0", collar: "#efe0c0", longSleeve: true };
    const men = [[150, 0.5, "#3a2a1a", 1], [300, 0.5, "#2a1e12", 2], [450, 0.5, "#4a3420", 3], [600, 0.5, "#3a2a1a", 4], [225, 0.42, "#2a1e12", 5], [525, 0.42, "#4a3420", 6]];
    for (const [x, sc, m, seed] of men.slice(4).concat(men.slice(0, 4))) {
      g.save(); g.translate(x - 300 * sc, (sc < 0.5 ? 330 : 280) + 0 - 0 * sc); g.scale(sc, sc);
      bodyFront(p, { jacket: kit.shirt, pants: kit.shorts, boots: "#2a1e12", hat: "hair", hair: SEPIA.hair, skin: SEPIA.skin, moustache: m, kit }, { mode: "stand", expr: seed % 3 ? "stern" : "neutral", arms: seed === 2 ? "cross" : "hips", seed: seed * 7, light: rad(-120) });
      g.restore();
    }
    // the ball at their feet
    p.ell(380, 712, 34, 34, "#7a5c38", 5); p.stroke([[352, 700], [408, 724]], 4, SEPIA.light);
    // vignette
    const vg = g.createRadialGradient(380, 400, 200, 380, 400, 520); vg.addColorStop(0, "rgba(60,40,20,0)"); vg.addColorStop(1, "rgba(60,40,20,0.55)");
    g.fillStyle = vg; g.fillRect(54, 54, 652, 706);
  });
  p.poly([[54, 54], [706, 54], [706, 760], [54, 760]], null, 5);
  if (k > 0) { const s = 1 + 0.6 * (1 - Math.min(1, k)); g.save(); g.translate(380, 868); g.scale(s, s); g.rotate(-0.04); txt(p, "1885", 0, 0, 150, "#7a1f2e", 900, "center", "Georgia, 'Times New Roman', serif"); g.restore(); }
};

/** record book page (card 760 x 980); k 0..1 swings the cover open */
export const fxRecord = (p, k = 1) => {
  p.poly(rr(10, 30, 750, 970, 18), "#7a1f2e", 7);
  p.poly(rr(40, 50, 720, 950, 8), "#fbf3dc", 4);
  txt(p, "LIVRO DOS", 380, 136, 56, "#8a6a2a", 900); txt(p, "RECORDES", 380, 200, 70, "#8a6a2a", 900);
  p.stroke([[150, 250], [610, 250]], 5, "#c9b27a");
  p.ell(380, 360, 76, 76, "#e6b93a", 6); p.ell(380, 360, 56, 56, null, 3); txt(p, "★", 380, 364, 80, "#fff3c4", 900, "center", "sans-serif");
  txt(p, "149 × 0", 380, 540, 160, "#c22f45", 900);
  txt(p, "MAIOR PLACAR", 380, 668, 62, INK, 900); txt(p, "DA HISTÓRIA", 380, 734, 62, INK, 900); txt(p, "DO FUTEBOL", 380, 800, 62, INK, 900);
  txt(p, "MADAGASCAR · 2002", 380, 884, 40, "#6a5a4a", 900);
  if (k < 1) { // the cover, hinged on the left edge, foreshortened as it opens
    const w = 680 * Math.cos(Math.min(1, k) * Math.PI / 2);
    p.poly([[40, 40], [40 + w, 50 + 30 * k], [40 + w, 950 - 30 * k], [40, 960]], "#8a2535", 6);
    if (w > 200) { txt(p, "RECORDES", 40 + w / 2, 500, 70 * (w / 680), "#e6b93a", 900); }
  }
};

/** Scotland 1885 chalkboard (card 760 x 980): w = flag wave phase, k = "ESCÓCIA" label */
export const fxScot = (p, w = 0, k = 0, kn = 1) => {
  // saltire flag at the top
  const Wv = (x, y) => [x, y + 9 * Math.sin(x / 70 + w)];
  const R = []; for (let i = 0; i <= 12; i++) R.push(Wv(140 + 480 * i / 12, 40)); for (let i = 12; i >= 0; i--) R.push(Wv(140 + 480 * i / 12, 330));
  p.poly(R, "#1f5fb0", 6);
  p.clip(R, () => { p.stroke([Wv(140, 40), Wv(380, 185), Wv(620, 330)], 52, "#ffffff"); p.stroke([Wv(620, 40), Wv(380, 185), Wv(140, 330)], 52, "#ffffff"); });
  p.poly(R, null, 6);
  p.stroke([[132, 30], [132, 380]], 12, "#6e4a30");
  // chalkboard
  p.poly(rr(40, 390, 720, 900, 14), "#8a5a34", 7);
  p.poly(rr(70, 420, 690, 870, 6), "#2f3d34", 0);
  const g = p.g; g.save(); g.globalAlpha = 0.9;
  txt(p, "1885", 380, 490, 64, "#e9e6dc", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  const s = 0.6 + 0.4 * Math.min(1, kn);
  txt(p, "36 × 0", 380, 650, 190 * s, "#f4f1e6", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  p.stroke([[150, 760], [610, 770]], 5, "#e9e6dc");
  g.restore();
  if (k > 0) { const kk = Math.min(1, k); txtOut(p, "ESCÓCIA", 380, 940, 86 * (0.6 + 0.4 * kk), "#ffffff", INK, 14); }
};

/** rubber stamp (card 760 x 380): two lines. The words are shrunk to fit the inner frame (long ones like "PRA SEMPRE!" ran
 *  over it). bg: an optional backing colour (e.g. "#fbf6ea") for a stamp over busy print, which otherwise shows through the
 *  letters ("FAKE NEWS" on a front page read "FAK PANIC! EWS"). */
export const fxStamp2 = (p, l1 = "SUSPENSO", l2 = "", col = "#d42a2a", bg = "") => {
  const g = p.g; g.save(); g.globalAlpha = 0.92;
  if (bg) { g.fillStyle = bg; g.fillRect(24, 24, 712, 332); }
  const fit = (s, size, maxW) => { g.font = `900 ${size}px 'Nunito Sans', sans-serif`; const w = g.measureText(s).width; return w > maxW ? Math.floor((size * maxW) / w) : size; };
  g.strokeStyle = col; g.lineWidth = 18; g.lineJoin = "round"; g.strokeRect(24, 24, 712, 332); g.lineWidth = 6; g.strokeRect(46, 46, 668, 288);
  txt(p, l1, 380, l2 ? 150 : 192, fit(l1, l1.length >= 7 ? 116 : 150, 610), col, 900);
  if (l2) txt(p, l2, 380, 270, fit(l2, l2.length > 14 ? 46 : 76, 610), col, 900);
  g.restore();
};

/** ribbon banner (card 1000 x 320) */
export const fxRibbon = (p, s = "CAMPEÃO!", fill = "#f4cf3a", ink = "#1f6a3a") => {
  p.poly([[20, 90], [130, 90], [100, 160], [130, 230], [20, 230], [60, 160]], shade(fill, 0.75), 6);
  p.poly([[980, 90], [870, 90], [900, 160], [870, 230], [980, 230], [940, 160]], shade(fill, 0.75), 6);
  p.poly([[100, 50], [900, 50], [900, 270], [100, 270]], fill, 7);
  txt(p, s, 500, 164, s.length > 7 ? 124 : 150, ink, 900);
};

/** comic "?" (card 220 x 300) */
export const fxQ = (p, col = "#f4cf3a") => txtOut(p, "?", 110, 160, 260, col, INK, 16);
/** whistle blast text (card 600 x 280) */
export const fxPriii = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 110 : 150; pts.push([300 + Math.cos(a) * r * 1.8, 140 + Math.sin(a) * r * 0.8]); }
  p.poly(pts, "#fff3b0", 6);
  txtOut(p, "PRIII!", 300 + 3 * Math.sin(t * 60), 146, 120, "#e2453c", INK, 12);
};
/** "GOL CONTRA!" burst (card 960 x 400) */
export const fxGolContra = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 125 : 168; pts.push([480 + Math.cos(a) * r * 2.6, 200 + Math.sin(a) * r * 1.0]); }
  p.poly(pts, "#e2453c", 7);
  txtOut(p, "GOL CONTRA!", 480 + 2 * Math.sin(t * 50), 206, 132, "#ffffff", INK, 16);
};
/** "GOL!" burst (card 700 x 360) */
export const fxGol = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 120 : 165; pts.push([350 + Math.cos(a) * r * 1.9, 180 + Math.sin(a) * r * 0.95]); }
  p.poly(pts, "#f4cf3a", 7);
  txtOut(p, "GOL!", 350, 186, 170, "#ffffff", INK, 16);
};
/** popcorn bits flying up (card 400 x 400), t 0..1 */
export const fxPopcorn = (p, t = 0, seed = 2) => {
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + (rnd(seed, i) - 0.5) * 2.2, sp = 120 + 120 * rnd(seed, i + 40), x = 200 + Math.cos(a) * sp * t, y = 260 + Math.sin(a) * sp * t + 320 * t * t;
    const r = 13 + 6 * rnd(seed, i + 80);
    p.poly(crPts([[x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.8], [x + r, y], [x + r * 0.3, y + r * 0.8], [x - r * 0.6, y + r * 0.7]], true, 3), "#fff6d6", 3);
  }
};
/** Madagascar flag (card 700 x 470): white hoist band, red over green; w = wave phase */
export const fxMGFlag = (p, w = 0) => {
  const Wv = (x, y) => [x, y + 10 * Math.sin(x / 90 + w)];
  const R = (x0, y0, x1, y1) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(Wv(x0 + (x1 - x0) * i / 12, y0)); for (let i = 12; i >= 0; i--) pts.push(Wv(x0 + (x1 - x0) * i / 12, y1)); return pts; };
  p.poly(R(240, 30, 680, 245), "#e2453c", 0); p.poly(R(240, 245, 680, 450), "#1f9a52", 0); p.poly(R(20, 30, 240, 450), "#ffffff", 0);
  p.poly(R(20, 30, 680, 450), null, 6);
};
/** soccer ball sprite (card 200 x 200), spin = rotation */
export const fxBall = (p, spin = 0) => {
  p.ell(100, 100, 84, 84, "#ffffff", 6);
  p.rot = [spin, 100, 100];
  const pent = (cx, cy, r, a0) => { const pts = []; for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; };
  p.poly(pent(100, 100, 24, -Math.PI / 2), INK, 0);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2 + Math.PI / 5; p.clip(ellPts(100, 100, 84, 84), () => p.poly(pent(100 + Math.cos(a) * 74, 100 + Math.sin(a) * 74, 22, a + Math.PI), INK, 0)); }
  p.rot = null;
  p.ell(72, 70, 16, 10, "rgba(255,255,255,0.8)", 0, 0, 360, -30);
};
/** white cartoon "poof" (card 400 x 400), t 0..1 */
export const fxPoof = (p, t = 0) => {
  const k = Math.min(1, t), a = 1 - Math.max(0, (t - 0.55) / 0.45), g = p.g;
  g.save(); g.globalAlpha = Math.max(0, a);
  for (let i = 0; i < 9; i++) { const ang = i * 0.7 + 0.3, d = 30 + 105 * k, r = (58 - 22 * k) * (0.8 + 0.2 * (i % 3)); p.ell(200 + Math.cos(ang) * d, 200 + Math.sin(ang) * d * 0.8, r, r * 0.9, "#ffffff", 5); }
  p.ell(200, 200, 72 * (1 - 0.5 * k), 62 * (1 - 0.5 * k), "#ffffff", 5);
  g.restore();
};
/** four-point twinkle (card 200 x 200), k = size */
export const fxSpark = (p, k = 1) => {
  const pts = []; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = (i % 2 ? 20 : 88) * k; pts.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
  p.poly(pts, "#fff6c8", 4);
};
/** blank cover sheet for the tactics board (card 720 x 980) */
export const fxSheet = (p) => { p.poly(rr(20, 20, 700, 960, 10), "#f2efe6", 6); p.stroke([[90, 300], [630, 300]], 6, "#d9d4c4"); p.stroke([[90, 420], [520, 420]], 6, "#d9d4c4"); txt(p, "?", 360, 640, 260, "#c9c2b0", 900); };
