// ===================================================================================================================
// Extension for "O vira-lata da Copa" (Viña del Mar, 1962; 06/12/2026): the black stray seen from the front (fxVira, 600 x 640:
// o.mood sly | smug | happy | innocent | shock, o.t wags the tail and flops the ears, o.tilt tilts the head, o.look moves the eyes,
// o.tag hangs a gold name tag on a red collar), the stray running in side view (fxCao, 520 x 360: o.ph run phase, o.flip faces
// left, o.tongue), the pee stream (fxXixi, 400 x 400, k 0..1), the wet stain (fxMancha, 400 x 360), stink lines with two flies
// (fxFedor, 400 x 420, t), the Chilean flag (fxFlagCL, 450 x 320, waving), the raffle hat full of folded slips (fxChapeu, 500 x 420)
// and the raffle ticket (fxBilhete, 640 x 360, o.win stamps it). Appended after bol_ext.js in toonx.js (same module scope:
// p = Pen, txt, txtOut, crPts, INK, head, serif, type).
// ===================================================================================================================
const VL_FUR = "#1d1b22", VL_FUR2 = "#2f2c38", VL_WHITE = "#f4f1ea", VL_PINK = "#e8707e", VL_GOLD = "#e9b93a";
const vlK = (x) => Math.max(0, Math.min(1, x));

/** the stray, sitting, from the front (600 x 640, paws on the ground at y ~620) */
export const fxVira = (p, o = {}) => {
  const g = p.g, mood = o.mood ?? "sly", t = o.t ?? 0, look = o.look ?? (mood === "sly" ? 0.5 : 0), tilt = o.tilt ?? 0;
  // tail (behind), wagging
  const ta = Math.sin(t * Math.PI * 2) * 0.5;
  p.line(crPts([[430, 590], [500, 560], [530 + 40 * ta, 480], [520 + 70 * ta, 410]], false, 6), VL_FUR, 22);
  // body: a soft pear, white chest
  p.poly(crPts([[300, 330], [400, 360], [455, 470], [480, 600], [410, 628], [190, 628], [120, 600], [145, 470], [200, 360]], true, 8), VL_FUR, 9);
  p.poly(crPts([[300, 380], [345, 420], [350, 520], [300, 560], [250, 520], [255, 420]], true, 8), VL_WHITE, 0);
  // haunches and front legs
  for (const s of [-1, 1]) p.ell(300 + s * 150, 585, 62, 48, VL_FUR, 8);
  for (const s of [-1, 1]) {
    p.line([[300 + s * 52, 470], [300 + s * 56, 600]], VL_FUR, 50);
    p.ell(300 + s * 58, 612, 40, 22, VL_WHITE, 7);
    p.stroke([[300 + s * 58 - 12, 604], [300 + s * 58 - 12, 618]], 3, INK); p.stroke([[300 + s * 58 + 12, 604], [300 + s * 58 + 12, 618]], 3, INK);
  }
  // collar + tag
  if (o.tag) {
    p.poly(crPts([[205, 338], [300, 362], [395, 338], [398, 362], [300, 390], [202, 362]], true, 6), "#c8242c", 6);
    p.ell(300, 412, 40, 40, VL_GOLD, 6); txt(p, o.tag, 300, 414, o.tag.length > 2 ? 26 : 38, "#5a3a10", 900);
  }
  // head (tilts about the neck)
  g.save(); g.translate(300, 330); g.rotate(tilt); g.translate(-300, -330);
  const fl = 6 * Math.sin(t * Math.PI * 2 + 1);
  for (const s of [-1, 1]) {
    const X = (x) => 300 + s * (x - 300);
    p.poly(crPts([[X(205), 150], [X(150), 150 + fl], [X(105), 260 + fl], [X(118), 330 + fl], [X(160), 340 + fl], [X(200), 240]], true, 6), VL_FUR2, 8);
  }
  p.ell(300, 235, 128, 116, VL_FUR, 9);
  p.ell(300, 296, 74, 52, VL_WHITE, 7);
  // brows (lighter fur), by mood
  const bro = { sly: [10, -6], smug: [6, 6], happy: [-6, -6], innocent: [-10, -10], shock: [-20, -20] }[mood] ?? [0, 0];
  for (const s of [-1, 1]) { const b = s < 0 ? bro[0] : bro[1]; p.stroke([[300 + s * 70, 168 + b], [300 + s * 34, 162 + b + 4 * s * 0]], 9, "#8a8494"); }
  // eyes
  const ex = [245, 355], ey = 212;
  if (mood === "happy") {
    for (const x of ex) p.arc(x, ey + 10, 24, 18, 200, 340, 9, INK);
  } else {
    const big = mood === "innocent" ? 1.22 : mood === "shock" ? 1.3 : 1;
    for (const x of ex) {
      p.ell(x, ey, 27 * big, 31 * big, "#ffffff", 6);
      const pr = mood === "shock" ? 8 : mood === "innocent" ? 20 : 14;
      p.ell(x + look * 10, ey + 4, pr, pr * 1.1, "#3a2418", 0); p.dot(x + look * 10, ey + 4, pr * 0.55, INK);
      p.dot(x + look * 10 - pr * 0.35, ey - pr * 0.3, Math.max(3, pr * 0.3), "#ffffff");
      if (mood === "innocent") p.dot(x + look * 10 + pr * 0.3, ey + pr * 0.35, 3.5, "#ffffff");
      if (mood === "sly" || mood === "smug") { // heavy lids
        p.poly([[x - 32, ey - 36], [x + 32, ey - 36], [x + 32, ey + (mood === "sly" ? -2 : 4)], [x - 32, ey + (mood === "sly" ? 2 : 4)]], VL_FUR, 0);
        p.stroke([[x - 28, ey + (mood === "sly" ? 2 : 4)], [x + 28, ey + (mood === "sly" ? -2 : 4)]], 6, INK);
      }
    }
  }
  // nose
  p.ell(300, 262, 28, 19, INK, 0); p.ell(292, 256, 8, 5, "#6a6470", 0);
  p.stroke([[300, 280], [300, 300]], 5, INK);
  // mouth
  if (mood === "happy") {
    p.poly([[256, 302], [344, 302], [334, 330], [300, 342], [266, 330]], "#5a2030", 5);
    p.ell(300, 336, 22, 24, VL_PINK, 5); p.stroke([[300, 322], [300, 344]], 3, "#b8485a");
  } else if (mood === "shock") {
    p.ell(300, 326, 18, 22, "#5a2030", 5);
  } else if (mood === "innocent") {
    p.arc(282, 302, 18, 12, 10, 170, 5, INK); p.arc(318, 302, 18, 12, 10, 170, 5, INK);
  } else { // sly / smug: a lopsided smirk
    p.stroke(crPts([[262, 304], [296, 314], [330, 306], [348, 290]], false, 6), 6, INK);
    if (mood === "smug") p.ell(330, 318, 9, 10, VL_PINK, 4);
  }
  g.restore();
};

/** the stray running, side view facing right (520 x 360); o.ph 0..1 run phase, o.flip faces left, o.tongue */
export const fxCao = (p, o = {}) => {
  const g = p.g, ph = o.ph ?? 0, e = Math.sin(ph * Math.PI * 2), bob = -10 * Math.abs(Math.cos(ph * Math.PI * 2));
  g.save();
  if (o.flip) { g.translate(520, 0); g.scale(-1, 1); }
  g.translate(0, bob);
  const leg = (hx, hy, a, far) => { const L = 92, k = [hx + Math.sin(a) * L * 0.55, hy + Math.cos(a) * L * 0.55], f = [k[0] + Math.sin(a * 0.4) * L * 0.5, k[1] + L * 0.48];
    p.line([[hx, hy], k, f], far ? VL_FUR2 : VL_FUR, 20); p.ell(f[0] + 6, f[1] + 2, 13, 8, VL_WHITE, 4); };
  // far legs first
  leg(178, 200, -0.55 * e - 0.15, true); leg(330, 205, 0.6 * e + 0.2, true);
  // tail
  const tw = Math.sin(ph * Math.PI * 4) * 0.4;
  p.line(crPts([[140, 170], [100, 150], [70, 120 + 30 * tw]], false, 5), VL_FUR, 15);
  // body
  p.ell(250, 190, 128, 60, VL_FUR, 8);
  p.ell(330, 214, 44, 30, VL_WHITE, 0);
  // near legs
  leg(195, 205, -0.55 * e + 0.25, false); leg(345, 210, 0.6 * e - 0.25, false);
  // neck + head
  p.line([[330, 170], [380, 128]], VL_FUR, 52);
  p.poly(crPts([[352, 96], [330, 104], [316, 170], [338, 178], [360, 120]], true, 5), VL_FUR2, 6); // ear
  p.ell(392, 126, 56, 46, VL_FUR, 8);
  p.poly(crPts([[400, 128], [470, 132], [478, 150], [440, 166], [402, 158]], true, 6), VL_WHITE, 6);
  p.ell(474, 136, 11, 9, INK, 0);
  p.ell(408, 112, 10, 11, "#ffffff", 4); p.dot(412, 113, 5, INK);
  if (o.tongue ?? true) { p.ell(446, 176, 14, 18, VL_PINK, 5); p.stroke([[446, 166], [446, 184]], 3, "#b8485a"); }
  p.arc(440, 160, 22, 8, 10, 150, 5, INK);
  g.restore();
};

/** a yellow pee stream from the top-left, k 0..1 grows it and splashes at the end (400 x 400) */
export const fxXixi = (p, k = 1) => {
  const n = 18, s1 = vlK(k), pts = [];
  for (let i = 0; i <= n; i++) { const s = (s1 * i) / n; pts.push([40 + 300 * s, 50 + 40 * s + 230 * s * s]); }
  if (pts.length > 1) { p.stroke(pts, 26, INK); p.stroke(pts, 15, "#f2d23c"); p.stroke(pts.slice(0, Math.max(2, n - 3)), 5, "#fff3a8"); }
  if (k > 0.55) {
    const e = pts[pts.length - 1], a = vlK((k - 0.55) / 0.45);
    for (const [dx, dy, r] of [[-40, -30, 11], [30, -44, 9], [55, -10, 12], [-62, 4, 8], [8, -60, 7]]) p.ell(e[0] + dx * a, e[1] + dy * a, r, r * 1.25, "#f2d23c", 4);
  }
};
/** a wet yellow stain with drips (400 x 360) */
export const fxMancha = (p, k = 1) => {
  const a = vlK(k), s = 0.4 + 0.6 * a;
  const P = [[200, 60], [280, 80], [330, 150], [300, 230], [250, 250], [240, 320], [215, 250], [160, 260], [150, 330], [130, 240], [80, 190], [90, 110]].map(([x, y]) => [200 + (x - 200) * s, 60 + (y - 60) * s]);
  p.poly(crPts(P, true, 8), "rgba(214,176,40,0.62)", 0);
  p.poly(crPts(P.map(([x, y]) => [200 + (x - 200) * 0.6, 120 + (y - 120) * 0.6]), true, 8), "rgba(196,150,20,0.45)", 0);
};
/** stink: three wavy green lines rising and two flies circling (400 x 420), t = time */
export const fxFedor = (p, t = 0) => {
  for (let i = 0; i < 3; i++) {
    const x0 = 110 + i * 90, ph = t * 5 + i * 1.7, pts = [];
    for (let j = 0; j <= 12; j++) { const y = 400 - j * 28; pts.push([x0 + 22 * Math.sin(ph + j * 0.9), y]); }
    p.stroke(pts, 20, INK); p.stroke(pts, 11, i === 1 ? "#8ac24a" : "#6aa83a");
  }
  for (let i = 0; i < 2; i++) {
    const a = t * (7 + i * 2) + i * 3, x = 200 + 120 * Math.cos(a), y = 120 + 60 * Math.sin(a * 1.3);
    p.ell(x - 10, y - 10, 12, 8, "rgba(220,235,255,0.85)", 3, 0, 360, -0.5); p.ell(x + 10, y - 10, 12, 8, "rgba(220,235,255,0.85)", 3, 0, 360, 0.5);
    p.ell(x, y, 10, 8, INK, 0);
  }
};
/** the Chilean flag on a pole (450 x 320), w waves it */
export const fxFlagCL = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const x0 = 44, x1 = 430, y0 = 34, y1 = 234, ym = (y0 + y1) / 2, yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const band = (ya, yb, col) => { const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, ya + yo(x)]); bot.unshift([x, yb + yo(x)]); } p.poly([...top, ...bot], col, 0); };
  band(y0, ym, "#f7f5ee"); band(ym, y1, "#d52b1e");
  const xs = x0 + (x1 - x0) / 3, sq = [];
  for (let i = 0; i <= 6; i++) { const x = x0 + ((xs - x0) * i) / 6; sq.push([x, y0 + yo(x)]); }
  for (let i = 6; i >= 0; i--) { const x = x0 + ((xs - x0) * i) / 6; sq.push([x, ym + yo(x)]); }
  p.poly(sq, "#1f3f9a", 0);
  const cx = (x0 + xs) / 2, cy = (y0 + ym) / 2 + yo(cx), star = [];
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 34, a = -Math.PI / 2 + (i * Math.PI) / 5; star.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  p.poly(star, "#ffffff", 0);
  const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
  p.poly([...top, ...bot], null, 6);
};
/** an upside-down hat full of folded paper slips (500 x 420) */
export const fxChapeu = (p) => {
  p.ell(250, 120, 210, 60, "#5a4436", 8);                      // brim seen from above-front
  p.ell(250, 118, 150, 40, "#3a2c24", 0);                      // the opening
  const slips = [[170, 100, -0.4], [220, 84, 0.2], [270, 96, -0.1], [320, 86, 0.5], [200, 120, 0.7], [300, 118, -0.6], [250, 70, 0]];
  for (const [x, y, a] of slips) { const c = Math.cos(a), s = Math.sin(a), w = 36, h = 22;
    p.poly([[x - w * c + h * s, y - w * s - h * c], [x + w * c + h * s, y + w * s - h * c], [x + w * c - h * s, y + w * s + h * c], [x - w * c - h * s, y - w * s + h * c]], "#f6f1e2", 4); }
  p.poly(crPts([[100, 140], [400, 140], [372, 380], [128, 380]], true, 4), "#6a5244", 8); // crown of the hat (upside down)
  p.poly([[112, 200], [388, 200], [382, 248], [118, 248]], "#2a201a", 0);                   // band
  txt(p, "SORTEIO", 250, 316, 54, "#f6f1e2", 400, "center", head);
};
/** a raffle ticket (640 x 360); o.win stamps GANHOU! and writes the name */
export const fxBilhete = (p, o = {}) => {
  p.poly([[20, 30], [620, 22], [626, 334], [14, 340]], "#f3e7c4", 7);
  for (let y = 48; y < 320; y += 22) p.dot(168, y, 5, "#b8a880");
  txt(p, "Nº", 92, 120, 44, "#7a5a3a", 900); txt(p, o.num ?? "07", 92, 190, 72, INK, 400, "center", head);
  txt(p, "SORTEIO", 400, 84, 66, "#c8242c", 400, "center", head);
  txt(p, "PRÊMIO: UM CACHORRO", 400, 150, 30, INK, 900);
  p.stroke([[220, 250], [590, 250]], 3, "#8a7a5a");
  if (o.win) {
    txt(p, o.win, 405, 222, 52, "#1f2c52", 700, "center", serif);
    const g = p.g; g.save(); g.translate(430, 285); g.rotate(-0.12);
    p.poly([[-150, -40], [150, -40], [150, 40], [-150, 40]], null, 0);
    g.strokeStyle = "#2f8a3a"; g.lineWidth = 8; g.strokeRect(-140, -36, 280, 72);
    txt(p, "GANHOU!", 0, 2, 52, "#2f8a3a", 400, "center", head); g.restore();
  }
};
