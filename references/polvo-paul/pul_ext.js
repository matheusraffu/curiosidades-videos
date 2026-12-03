
// ===================================================================================================================
// Extension for "O polvo Paul" (03/12/2026): the octopus (moods, waving arms, one arm raised), the clear box with a
// mussel and a flag sticker (lid opens), waving flags (DE, ES, RS, NL, AU, GH, EN, AR, UY), a frying pan, a sushi roll,
// a coin (heads / tails / edge), the grid of 256 little animals with one golden winner, the betting slip.
// Appended after ilh_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut, rr, crPts, INK, head, caWave...).
// ===================================================================================================================
const puK = (x) => Math.max(0, Math.min(1, x));
const PU_SKIN = "#ef8a5e", PU_DARK = "#c4603e", PU_SPOT = "#f8b892", PU_SUCK = "#fde0c8", PU_RED = "#d42a2a";

/** a flat (non-waving) flag frame with the caWave interface */
const puFlat = (x0, x1, y0, y1) => {
  const at = (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v];
  const quad = (p, u0, u1, v0, v1, col, ol = 0) => p.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], col, ol);
  return { at, quad };
};
const puStar = (p, cx, cy, r, col) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.42 : r; pts.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2]); } p.poly(pts, col, 0); };
/** national flags (simplified, no coats of arms) on a frame F */
const puFlag = (p, code, F, ol = 6) => {
  const H3 = (a, b, c) => { F.quad(p, 0, 1, 0, 1 / 3, a); F.quad(p, 0, 1, 1 / 3, 2 / 3, b); F.quad(p, 0, 1, 2 / 3, 1, c); };
  if (code === "DE") H3("#1e1e22", "#d42a2a", "#f4c430");
  else if (code === "ES") { F.quad(p, 0, 1, 0, 0.25, "#c8202a"); F.quad(p, 0, 1, 0.25, 0.75, "#f4c430"); F.quad(p, 0, 1, 0.75, 1, "#c8202a"); }
  else if (code === "RS") H3("#c8202a", "#1f3f8f", "#ffffff");
  else if (code === "NL") H3("#c8202a", "#ffffff", "#1f4f9a");
  else if (code === "AR") { H3("#74b4e4", "#ffffff", "#74b4e4"); const [cx, cy] = F.at(0.5, 0.5); p.ell(cx, cy, 13, 13, "#f4c43a", 0); }
  else if (code === "EN") { F.quad(p, 0, 1, 0, 1, "#ffffff"); F.quad(p, 0.44, 0.56, 0, 1, "#c8202a"); F.quad(p, 0, 1, 0.4, 0.6, "#c8202a"); }
  else if (code === "GH") { H3("#c8202a", "#f4c430", "#1f8f3a"); const [cx, cy] = F.at(0.5, 0.5), [, y0] = F.at(0.5, 1 / 3), [, y1] = F.at(0.5, 2 / 3); puStar(p, cx, cy, (y1 - y0) * 0.55, "#1e1e22"); }
  else if (code === "AU") { F.quad(p, 0, 1, 0, 1, "#1f2f7a"); F.quad(p, 0, 0.45, 0, 0.5, "#1f2f7a"); F.quad(p, 0.19, 0.26, 0, 0.5, "#ffffff"); F.quad(p, 0, 0.45, 0.21, 0.29, "#ffffff");
    F.quad(p, 0.205, 0.245, 0, 0.5, "#c8202a"); F.quad(p, 0, 0.45, 0.225, 0.275, "#c8202a");
    for (const [u, v, s] of [[0.22, 0.75, 1], [0.75, 0.25, 0.6], [0.85, 0.5, 0.6], [0.68, 0.62, 0.6], [0.75, 0.85, 0.6]]) { const [x, y] = F.at(u, v); puStar(p, x, y, 14 * s, "#ffffff"); } }
  else if (code === "UY") { for (let i = 0; i < 9; i++) F.quad(p, 0, 1, i / 9, (i + 1) / 9, i % 2 ? "#3f7ad0" : "#ffffff"); F.quad(p, 0, 0.42, 0, 5 / 9, "#ffffff"); const [cx, cy] = F.at(0.21, 0.27); p.ell(cx, cy, 16, 16, "#f4c43a", 0); }
  else F.quad(p, 0, 1, 0, 1, "#cccccc");
  F.quad(p, 0, 1, 0, 1, null, ol);
};
/** a waving flag on a pole (450 x 320), like fxFlagBR */
export const fxBandeira = (p, code = "DE", w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const F = caWave(44, 430, 34, 234, w);
  puFlag(p, code, F, 6);
};

/** one octopus arm along a centreline: tapered ink + colour, suckers along one side */
const puArm = (p, pts, w0, col, side = 1) => {
  const g = p.g, n = pts.length;
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [c, extra] of [[INK, 11], [col, 0]]) for (let i = 0; i < n - 1; i++) {
    const w = w0 * (1 - 0.8 * (i / (n - 1))) + extra; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
  }
  for (let i = 2; i < n - 2; i += 2) {
    const a = pts[i], b = pts[i + 1]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = w0 * (1 - 0.8 * (i / (n - 1))), r = Math.max(2.5, w * 0.2);
    p.ell(a[0] - dy * side * w * 0.3, a[1] + dx * side * w * 0.3, r, r, PU_SUCK, 2);
  }
};
/** the octopus (640 x 640, it sits on the ground at y ~600). o: mood (happy | sly | smug | shock | scared | sad | laugh | angry),
 *  t (arm wave), raise (0..1 lifts the right front arm), look (-1..1), blush, crown */
export const fxPolvo = (p, o = {}) => {
  const g = p.g, mood = o.mood ?? "happy", t = o.t ?? 0, rs = puK(o.raise ?? 0);
  g.save();
  if (o.flip) { g.translate(640, 0); g.scale(-1, 1); }
  g.save(); g.globalAlpha = 0.22; p.ell(320, 604, 230, 24, "#2a2010", 0); g.restore();
  // eight arms: back ones first (darker), front ones over them
  const ARMS = [[-0.95, 0], [0.95, 0], [-0.62, 1], [0.62, 1], [-0.32, 2], [0.32, 2], [-0.1, 3], [0.1, 3]];
  for (const [s, layer] of ARMS) {
    const sd = Math.sign(s), bx = 320 + s * 85, by = 392 + layer * 8, wv = Math.sin(t * 2.2 + s * 4 + layer) * 12;
    const R = 60 + 140 * Math.abs(s);
    let pts;
    if (s > 0.5 && layer === 1 && rs > 0) {
      // the raised arm: up and out to the right, the tip curled (pointing / opening a lid)
      const k = rs, lerp2 = (a, b) => a + (b - a) * k;
      pts = crPts([[bx, by], [lerp2(bx + R * 0.2, bx + 60), lerp2(470, by - 20)], [lerp2(bx + R * 0.55, bx + 130), lerp2(545, by - 110)], [lerp2(bx + R * 0.9, bx + 170), lerp2(580, by - 210 + wv * 0.3)],
        [lerp2(bx + R * 1.1, bx + 200), lerp2(555, by - 270)], [lerp2(bx + R * 1.05, bx + 175), lerp2(525, by - 300)], [lerp2(bx + R * 0.92, bx + 150), lerp2(540, by - 280)]], false, 6);
    } else {
      pts = crPts([[bx, by], [bx + sd * R * 0.2, 470], [bx + sd * R * 0.55, 545 + wv * 0.2], [bx + sd * R * 0.9, 582], [bx + sd * R * 1.1, 556 + wv * 0.5], [bx + sd * R * 1.04, 526 + wv * 0.6], [bx + sd * R * 0.9, 538 + wv * 0.5]], false, 6);
    }
    puArm(p, pts, 42 - layer * 2, layer < 2 ? PU_DARK : PU_SKIN, -sd);
  }
  // the mantle (head)
  const head = crPts([[320, 60], [430, 90], [478, 200], [470, 330], [420, 410], [320, 430], [220, 410], [170, 330], [162, 200], [210, 90]], true, 8);
  p.poly(head, PU_SKIN, 8);
  p.clip(head, () => { p.ell(360, 140, 70, 46, PU_SPOT, 0, 0, 360, -0.4); for (const [x, y, r] of [[240, 170, 12], [400, 230, 10], [270, 110, 8], [430, 300, 9], [230, 270, 9]]) p.ell(x, y, r, r * 0.8, PU_DARK, 0); });
  p.poly(head, null, 8);
  if (o.crown) { p.poly([[250, 78], [270, 20], [300, 60], [320, 6], [340, 60], [370, 20], [390, 78]], "#f4c43a", 6); p.dot(320, 40, 8, "#d42a2a"); }
  // eyes
  const big = mood === "shock" || mood === "scared" ? 1.3 : 1, lx = 7 * (o.look ?? 0);
  if (mood === "laugh") for (const sd of [-1, 1]) p.arc(320 + sd * 62, 300, 24, 18, 200, 340, 8, INK);
  else for (const sd of [-1, 1]) {
    const ex = 320 + sd * 62, ey = 296;
    p.ell(ex, ey, 34 * big, 38 * big, "#ffffff", 6);
    const pr = mood === "shock" || mood === "scared" ? 0.65 : 1;
    p.ell(ex + lx + sd * 3, ey + 6, 14 * pr, 17 * pr, INK, 0); p.ell(ex + lx + sd * 3 + 5, ey - 2, 4.5, 4.5, "#ffffff", 0);
    const top = ey - 38 * big;
    if (mood === "sly" || mood === "smug") p.poly([[ex - 36, top - 2], [ex + 36, top - 2], [ex + 36, ey - 6 + (sd > 0 ? 6 : -2)], [ex - 36, ey - 6 + (sd > 0 ? -2 : 6)]], PU_SKIN, 6);
    if (mood === "angry") p.poly([[ex - 36, top - 2], [ex + 36, top - 2], [ex + 36, ey - (sd > 0 ? 20 : 2)], [ex - 36, ey - (sd > 0 ? 2 : 20)]], PU_SKIN, 6);
    if (mood === "sad") p.poly([[ex - 36, top - 2], [ex + 36, top - 2], [ex + 36, ey - (sd > 0 ? 6 : 22)], [ex - 36, ey - (sd > 0 ? 22 : 6)]], PU_SKIN, 6);
    if (mood === "shock" || mood === "scared") p.stroke([[ex - 26, top - 16], [ex + 26, top - 20 + sd * 3]], 7, INK);
  }
  // mouth (a little funnel-mouth by mood)
  if (mood === "shock") p.ell(320, 380, 20, 18, "#5a1f2a", 6);
  else if (mood === "scared") p.stroke(crPts([[284, 382], [302, 374], [320, 384], [338, 374], [356, 382]], false, 6), 7, INK);
  else if (mood === "sad" || mood === "angry") p.stroke(crPts([[288, 388], [320, 374], [352, 388]], false, 6), 7, INK);
  else if (mood === "sly" || mood === "smug") p.stroke(crPts([[286, 372], [320, 382], [350, 368], [360, 360]], false, 6), 7, INK);
  else { p.poly(crPts([[282, 366], [320, 372], [358, 366], [344, 392], [320, 398], [296, 392]], true, 6), "#5a1f2a", 6); p.ell(320, 388, 13, 5, "#e2453c", 0); }
  if (o.blush) { g.save(); g.globalAlpha = 0.55; p.ell(236, 350, 22, 11, "#f07a8a", 0); p.ell(404, 350, 22, 11, "#f07a8a", 0); g.restore(); }
  g.restore();
};

/** the clear box (480 x 440): a mussel inside, the flag sticker in front; open 0..1 lifts the lid */
export const fxCaixa = (p, code = "DE", open = 0) => {
  const g = p.g, k = puK(open);
  // back faces (glass), the mussel, the front face
  p.poly([[110, 120], [400, 120], [440, 160], [440, 400], [70, 400], [70, 160]], "rgba(200,235,250,0.35)", 0);
  p.poly([[180, 260], [250, 214], [330, 236], [340, 286], [270, 320], [196, 304]], "#2a2f4a", 6);
  p.stroke(crPts([[188, 290], [262, 262], [336, 266]], false, 6), 4, "#6a7aa8");
  p.poly([[70, 160], [400, 160], [400, 400], [70, 400]], "rgba(220,245,255,0.3)", 7);
  p.poly([[400, 160], [440, 120], [440, 360], [400, 400]], "rgba(190,225,245,0.35)", 6);
  for (const [x0, y0, x1, y1] of [[96, 190, 150, 180], [96, 214, 120, 210]]) p.stroke([[x0, y0], [x1, y1]], 6, "rgba(255,255,255,0.85)");
  // the flag sticker
  puFlag(p, code, puFlat(150, 320, 300, 380), 5);
  // the lid: closed on top, or standing open behind the box
  if (k < 0.5) { p.poly([[70, 160], [400, 160], [440, 120], [110, 120]], "#bfe6f5", 7); p.poly(rr(230, 128, 280, 152, 8), "#7ab8d0", 4); }
  else { p.poly([[110, 120], [440, 120], [452, 20], [122, 20]], "rgba(190,230,245,0.55)", 7); p.stroke([[150, 40], [200, 40]], 6, "rgba(255,255,255,0.85)"); }
};

/** a frying pan with flames (560 x 420) */
export const fxFrigideira = (p) => {
  for (let i = 0; i < 5; i++) { const x = 140 + i * 60; p.poly(crPts([[x - 26, 400], [x - 10, 330 - (i % 2) * 30], [x + 4, 360], [x + 16, 320 - (i % 3) * 20], [x + 28, 400]], true, 6), i % 2 ? "#f4b030" : "#e8582c", 4); }
  p.ell(270, 270, 200, 70, "#3a3a44", 8); p.ell(270, 262, 170, 52, "#5a5a66", 0);
  p.poly(rr(450, 240, 556, 270, 12), "#6a4a2a", 6);
  for (let i = 0; i < 3; i++) p.arc(200 + i * 70, 180 - (i % 2) * 20, 18, 30, 200, 340, 6, "#c8c8d0");
};
/** a sushi roll with a little orange arm sticking out (420 x 320) */
export const fxSushi = (p) => {
  p.ell(210, 210, 160, 80, "#1e2a1e", 8); p.ell(210, 190, 140, 62, "#f6f2e8", 0); p.ell(210, 186, 70, 34, PU_SKIN, 5);
  p.stroke(crPts([[250, 170], [300, 110], [350, 120], [360, 80]], false, 6), 22, INK); p.stroke(crPts([[250, 170], [300, 110], [350, 120], [360, 80]], false, 6), 13, PU_SKIN);
  p.ell(172, 178, 9, 10, "#ffffff", 3); p.ell(174, 180, 4, 5, INK, 0); p.ell(206, 176, 9, 10, "#ffffff", 3); p.ell(208, 178, 4, 5, INK, 0);
};
/** a coin (400 x 400): side 0 = CARA, 1 = COROA, s (0..1) = squash for the spin */
export const fxMoeda = (p, side = 0, s = 1) => {
  const sx = Math.max(0.08, puK(s));
  p.ell(200, 200, 170 * sx, 170, "#e8b830", 8); p.ell(200, 200, 140 * sx, 140, "#f4cf5a", 4);
  if (sx > 0.5) txt(p, side ? "COROA" : "CARA", 200, 204, 64 * sx, "#8a6a1e", 400, "center", head);
};
/** the grid of 256 little animals (800 x 800): one golden winner at the end (k 0..1 greys the losers) */
export const fxGrade256 = (p, k = 0) => {
  p.poly(rr(10, 10, 790, 790, 30), "#16203c", 8);
  const WIN = 9 * 16 + 11;
  for (let i = 0; i < 256; i++) {
    const r = Math.floor(i / 16), c = i % 16, x = 40 + c * 45 + 11, y = 40 + r * 45 + 11, win = i === WIN;
    const col = win ? "#f4c43a" : k > 0.5 ? "#4a5270" : ["#ef8a5e", "#7ac0e8", "#9ad07a", "#e8a0c8"][i % 4];
    p.ell(x, y, 15, 15, col, 3);
  }
  if (k > 0.5) { const r = Math.floor(WIN / 16), c = WIN % 16, x = 40 + c * 45 + 11, y = 40 + r * 45 + 11; p.ell(x, y, 34, 34, null, 7); puStar(p, x, y - 52, 24, "#f4c43a"); }
};
/** the betting slip (600 x 780) */
export const fxBolao = (p, k = 1) => {
  p.poly([[24, 30], [576, 18], [584, 760], [16, 768]], "#fbf6e6", 7);
  txt(p, "BOLÃO DA COPA", 300, 96, 64, "#1f3f7a", 400, "center", head);
  p.stroke([[60, 140], [540, 140]], 5, INK);
  const rows = [["ALE × AUS", "DE"], ["ALE × SÉR", "RS"], ["ALE × GAN", "DE"], ["ALE × ING", "DE"], ["ALE × ARG", "DE"]];
  rows.forEach(([s, f], i) => { const y = 200 + i * 100; txt(p, s, 220, y, 44, INK, 800, "center"); puFlag(p, f, puFlat(400, 470, y - 24, y + 24), 4);
    if (i < Math.round(k * rows.length)) { p.stroke([[500, y], [520, y + 18], [556, y - 22]], 10, "#1f8f3a"); } });
  txt(p, "palpite: o polvo", 300, 720, 40, "#8a5a2a", 700, "center", serif);
};
