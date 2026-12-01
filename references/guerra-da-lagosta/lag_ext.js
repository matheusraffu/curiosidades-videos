// ===================================================================================================================
// Extension for "A guerra da lagosta" (01/12/2026): the spiny lobster (walks, swims, hops, moods), the kangaroo with wings,
// the French flag, the map of the Northeast coast with the continental shelf, the 1963 paper, the 1964 agreement, the
// carnival mask, a lobster dinner plate, a bubble, a speech bubble. Appended after pm_ext.js in toonx.js.
// ===================================================================================================================
const lgK = (x) => Math.max(0, Math.min(1, x));
const lgE = (x) => 1 - (1 - lgK(x)) ** 3;
const lgRng = (seed) => { let v = seed >>> 0; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); };
const LG_SHELL = "#d9733a", LG_DARK = "#a8461f", LG_BAND = "#f0a35e", LG_PAPER = "#f6efdd", LG_RED = "#d42a2a";

/** the spiny lobster, side view facing right (640 x 420). o: mood (happy|sly|shock|smug|angry), walk (leg phase, radians),
 *  swim (0..1 curls the tail, adds motion lines), hop (0..1 arches the body), flip (face left), cooked (red, eyes closed) */
export const fxLagosta = (p, o = {}) => {
  const g = p.g, mood = o.mood ?? "happy", sw = lgK(o.swim ?? 0), hop = lgK(o.hop ?? 0);
  const shell = o.cooked ? "#e2452e" : LG_SHELL, dark = o.cooked ? "#b8301e" : LG_DARK, band = o.cooked ? "#f4876a" : LG_BAND;
  g.save();
  if (o.flip) { g.translate(640, 0); g.scale(-1, 1); }
  g.translate(320, 210 - 30 * hop); g.rotate(-0.12 * sw - 0.08 * hop); g.translate(-320, -210);
  // motion lines (swimming backwards: lines ahead of the head) and hop arcs
  if (sw > 0.05) for (let i = 0; i < 3; i++) p.stroke([[560 + i * 18, 150 + i * 40], [620 + i * 6, 150 + i * 40]], 6, "rgba(255,255,255,0.8)");
  if (hop > 0.05) for (let i = 0; i < 2; i++) p.arc(300, 380, 120 + i * 30, 26 + i * 8, 200, 340, 5, "rgba(255,255,255,0.75)");
  // legs (5 pairs, the far side darker), walking phase
  const ph = o.walk ?? 0;
  for (let i = 0; i < 5; i++) {
    const x0 = 360 + i * 30, a = (o.walk !== undefined ? Math.sin(ph + i * 1.3) * 0.35 : 0) - 0.2 * sw;
    const k1 = [x0 + 30 * Math.sin(a) + 10, 300], k2 = [x0 + 60 * Math.sin(a) - 4, 344 - 18 * sw];
    p.stroke([[x0 - 6, 252], [k1[0] - 8, k1[1]], [k2[0] - 14, k2[1]]], 8, dark);
    p.stroke([[x0, 252], k1, k2], 9, shell); p.stroke([[x0, 252], k1, k2], 2.5, INK);
  }
  // antennae (long and spiny), drawn behind the head
  const ant = (pts, w) => { p.stroke(crPts(pts, false, 8), w + 4, INK); p.stroke(crPts(pts, false, 8), w, dark);
    for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i]; p.stroke([[x, y], [x + 8, y - 12]], 3, INK); } };
  ant([[470, 176], [530, 104], [580, 58], [626, 26]], 9); ant([[486, 186], [560, 140], [610, 120], [636, 100]], 8);
  // abdomen (tail) segments, curled under when swimming
  g.save(); g.translate(340, 205); g.rotate(-0.9 * sw);
  for (let i = 0; i < 5; i++) {
    const x1 = -12 - i * 44, w = 50, h = 92 - i * 7;
    p.poly(rr(x1 - w, -h / 2, x1 + 4, h / 2, 16), i % 2 ? shell : band, 6);
    p.stroke([[x1 - w + 10, -h / 2 + 12], [x1 - 6, -h / 2 + 12]], 3, dark);
  }
  // tail fan
  for (let k = -2; k <= 2; k++) { const a = k * 0.32; p.poly(crPts([[-230, 0], [-230 - 70 * Math.cos(a) - 10, -70 * Math.sin(a) - 18], [-230 - 84 * Math.cos(a), -84 * Math.sin(a)], [-230 - 70 * Math.cos(a) + 10, -70 * Math.sin(a) + 18]], true, 6), k % 2 ? band : shell, 5); }
  g.restore();
  // carapace (head-thorax) with spines and spots
  const cara = crPts([[330, 170], [380, 140], [460, 138], [512, 168], [520, 214], [496, 254], [400, 266], [334, 250]], true, 10);
  for (let i = 0; i < 6; i++) { const x = 352 + i * 26; p.poly([[x - 9, 152 - (i % 2) * 2], [x, 126 - (i % 2) * 6], [x + 9, 152]], dark, 4); }
  p.poly(cara, shell, 7);
  for (const [x, y, r] of [[372, 200, 9], [404, 182, 7], [430, 226, 10], [462, 196, 7], [392, 236, 7]]) p.ell(x, y, r, r * 0.8, dark, 0);
  // eyes on stalks
  const lid = mood === "sly" || mood === "smug" ? 0.45 : mood === "angry" ? 0.35 : 0;
  const big = mood === "shock" ? 1.35 : 1;
  for (const [ex, ey] of [[470, 140], [496, 148]]) {
    p.stroke([[ex - 8, ey + 30], [ex, ey + 6]], 9, dark);
    if (o.cooked) { p.arc(ex, ey, 14, 10, 200, 340, 5, INK); continue; }
    p.ell(ex, ey, 17 * big, 19 * big, "#ffffff", 5);
    p.ell(ex + 4, ey + 2, 7 * big, 8 * big, INK, 0); p.ell(ex + 6, ey - 2, 2.5, 2.5, "#ffffff", 0);
    if (lid > 0) p.poly([[ex - 19, ey - 21], [ex + 19, ey - 21], [ex + 19, ey - 21 + 40 * lid], [ex - 19, ey - 21 + 40 * lid + (mood === "angry" ? -10 : 6)]], shell, 4);
  }
  // mouth
  if (mood === "shock") p.ell(506, 224, 11, 14, "#5a1f2a", 4);
  else if (mood === "sly" || mood === "smug") p.stroke(crPts([[486, 226], [502, 230], [516, 220]], false, 6), 5, INK);
  else if (mood === "angry") p.stroke(crPts([[488, 230], [502, 224], [516, 230]], false, 6), 5, INK);
  else p.stroke(crPts([[486, 222], [502, 234], [516, 222]], false, 6), 5, INK);
  if (o.blush) { g.save(); g.globalAlpha = 0.6; p.ell(470, 214, 16, 9, "#f07a8a", 0); g.restore(); }
  g.restore();
};

/** a kangaroo with little bird wings (520 x 620); flap 0..1 */
export const fxCanguru = (p, flap = 0) => {
  const fur = "#c9925a", belly = "#ecd2a8", dark = "#8a5a32";
  // wings behind
  for (const s of [-1, 1]) {
    const a = (s < 0 ? -1 : 1) * (0.5 + 0.5 * flap);
    const base = [290, 240], tip = [290 + s * 130 * Math.cos(a * 0.6), 240 - 130 * Math.abs(Math.sin(0.6 + 0.6 * flap))];
    const pts = [base, [base[0] + s * 60, base[1] - 70 - 30 * flap], tip, [tip[0] + s * 10, tip[1] + 40], [base[0] + s * 70, base[1] + 30]];
    p.poly(crPts(pts, true, 8), "#ffffff", 6);
    for (let k = 1; k < 4; k++) p.stroke([[base[0] + s * 20 * k, base[1] + 8 * k], [base[0] + s * (40 + 26 * k), base[1] - 30 + 10 * k]], 3, "#b9c2d0");
  }
  // tail
  p.stroke(crPts([[300, 470], [380, 520], [470, 560], [510, 580]], false, 8), 46, INK); p.stroke(crPts([[300, 470], [380, 520], [470, 560], [510, 580]], false, 8), 36, fur);
  // body, legs, feet
  p.poly(crPts([[220, 250], [300, 220], [350, 320], [350, 470], [290, 520], [210, 500], [190, 380]], true, 10), fur, 7);
  p.poly(crPts([[236, 300], [300, 290], [320, 400], [290, 480], [236, 470], [222, 380]], true, 10), belly, 0);
  p.arc(270, 430, 40, 24, 10, 170, 4, dark);
  p.poly(crPts([[230, 470], [300, 470], [310, 560], [150, 590], [140, 566], [240, 540]], true, 8), fur, 7);
  // arms
  p.stroke([[226, 300], [180, 340], [168, 330]], 12, INK); p.stroke([[226, 300], [180, 340], [168, 330]], 7, fur);
  // head with long ears
  for (const [x, a] of [[226, 0.2], [262, -0.15]]) p.poly(crPts([[x - 14, 150], [x - 22 + 40 * a, 60], [x + 6 + 40 * a, 46], [x + 16, 150]], true, 8), fur, 6);
  p.poly(crPts([[160, 200], [176, 150], [240, 126], [290, 160], [292, 222], [250, 250], [176, 246], [130, 230]], true, 10), fur, 7);
  p.ell(134, 222, 12, 9, INK, 0);
  p.ell(226, 182, 16, 18, "#ffffff", 5); p.ell(222, 184, 7, 8, INK, 0); p.ell(220, 180, 2.5, 2.5, "#ffffff", 0);
  p.stroke(crPts([[150, 240], [170, 246], [192, 238]], false, 6), 5, INK);
};

/** the French flag waving on a pole (450 x 320); w = wave phase */
export const fxFlagFR = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const x0 = 44, x1 = 430, y0 = 34, y1 = 234, yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const band = (a, b, col) => { const top = [], bot = []; for (let i = 0; i <= 8; i++) { const x = a + ((b - a) * i) / 8; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); } p.poly([...top, ...bot], col, 0); };
  const t3 = (x1 - x0) / 3;
  band(x0, x0 + t3, "#1f3f9a"); band(x0 + t3, x0 + 2 * t3, "#f6f3ec"); band(x0 + 2 * t3, x1, "#d42a2a");
  const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
  p.poly([...top, ...bot], null, 6);
};

/** the Northeast coast (720 x 960): land, PERNAMBUCO, RECIFE; k shades the continental shelf and labels it; kb adds the French boats */
export const fxMapaNE = (p, k = 1, kb = 0) => {
  p.poly(rr(16, 16, 704, 944, 26), "#7ec3ee", 7);
  const coast = [[16, 60], [300, 60], [430, 150], [560, 300], [600, 380], [560, 520], [500, 700], [440, 940], [16, 944]];
  const shelf = [[300, 60], [360, 60], [500, 160], [650, 300], [690, 390], [650, 530], [590, 710], [530, 944], [440, 940], [500, 700], [560, 520], [600, 380], [560, 300], [430, 150]];
  if (k > 0) { const g = p.g; g.save(); g.globalAlpha = lgK(k); p.poly(crPts(shelf, true, 6), "#c4ecfa", 0);
    p.clip(crPts(shelf, true, 6), () => { for (let i = -10; i < 40; i++) p.stroke([[i * 34, 0], [i * 34 + 600, 960]], 3, "rgba(58,143,216,0.45)"); }); g.restore(); }
  p.poly(crPts(coast, true, 6), "#d9d29a", 6);
  p.poly(crPts([[90, 420], [400, 400], [560, 440], [560, 520], [400, 540], [90, 560]], true, 6), "#cbbf7e", 3);
  txt(p, "PERNAMBUCO", 300, 486, 50, INK, 400, "center", head);
  p.ell(560, 480, 12, 12, LG_RED, 4); txt(p, "RECIFE", 470, 600, 34, "#4a4450", 700, "center", type);
  txt(p, "BRASIL", 180, 230, 64, "#3a6a2a", 400, "center", head);
  if (k > 0.6) { txtOut(p, "PLATAFORMA", 560, 790, 40, "#ffffff", "#1f5a9a", 8); txtOut(p, "CONTINENTAL", 560, 836, 40, "#ffffff", "#1f5a9a", 8); }
  if (kb > 0) for (const [x, y, i] of [[640, 330, 0], [622, 470, 1], [586, 640, 2]]) {
    if (kb * 3 < i + 0.2) continue;
    p.poly([[x - 26, y], [x + 26, y], [x + 18, y + 14], [x - 18, y + 14]], "#2f5f9a", 3);
    p.stroke([[x, y], [x, y - 34]], 3, INK); p.poly([[x, y - 34], [x + 8, y - 34], [x + 8, y - 22], [x, y - 22]], "#1f3f9a", 0);
    p.poly([[x + 8, y - 34], [x + 16, y - 34], [x + 16, y - 22], [x + 8, y - 22]], "#f6f3ec", 0); p.poly([[x + 16, y - 34], [x + 24, y - 34], [x + 24, y - 22], [x + 16, y - 22]], LG_RED, 0);
  }
};

/** the 1963 paper (720 x 960): A LAGOSTA NÃO SERÁ PESCADA! with a warship and a lobster */
export const fxJornalLag = (p) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "O DIÁRIO", 360, 92, 96, INK, 800, "center", serif);
  p.stroke([[50, 148], [670, 148]], 5, INK); p.stroke([[50, 160], [670, 160]], 2, INK);
  txt(p, "FEVEREIRO DE 1963", 360, 188, 28, "#4a4450", 700, "center", type);
  txt(p, "A LAGOSTA", 360, 282, 112, INK, 400, "center", head);
  txt(p, "NÃO SERÁ PESCADA!", 360, 392, 84, LG_RED, 400, "center", head);
  p.poly([[50, 450], [670, 450], [670, 700], [50, 700]], "#dfe9ee", 4);
  p.poly([[110, 640], [520, 640], [560, 600], [80, 600]], "#8d949c", 4); p.poly([[250, 600], [400, 600], [400, 556], [260, 556]], "#8d949c", 4);
  p.poly([[300, 556], [340, 556], [336, 516], [304, 516]], "#6a7078", 4); p.stroke([[370, 556], [370, 490]], 4, INK);
  g_wave(p, 60, 660, 660);
  for (let i = 0; i < 6; i++) p.stroke([[50, 740 + i * 34], [670 - (i % 3) * 40, 740 + i * 34]], 9, "#bdb4a2");
};
const g_wave = (p, x0, x1, y) => { const pts = []; for (let x = x0; x <= x1; x += 12) pts.push([x, y + 6 * Math.sin(x / 18)]); p.stroke(pts, 5, "#3a8fd8"); };

/** the agreement (720 x 960): ACORDO 1964, 26 boats, 5 years; k signs it */
export const fxAcordo = (p, k = 1) => {
  p.poly([[20, 18], [700, 12], [706, 944], [14, 948]], LG_PAPER, 7);
  txt(p, "ACORDO", 360, 130, 120, INK, 400, "center", head);
  txt(p, "BRASIL × FRANÇA · 1964", 360, 216, 34, "#4a4450", 700, "center", type);
  p.stroke([[60, 250], [660, 250]], 4, INK);
  txt(p, "26", 360, 400, 170, "#1f3f9a", 400, "center", head);
  txt(p, "barcos franceses", 360, 500, 44, INK, 700, "center", type);
  txt(p, "podem pescar por", 360, 560, 44, INK, 700, "center", type);
  txt(p, "5 ANOS", 360, 650, 90, LG_RED, 400, "center", head);
  for (const x of [80, 400]) p.stroke([[x, 860], [x + 240, 860]], 4, INK);
  const ks = lgK(k);
  if (ks > 0) { const n = Math.round(6 * ks); p.stroke(crPts([[90, 840], [120, 806], [150, 850], [180, 812], [210, 846], [250, 822], [300, 836]].slice(0, Math.max(2, n + 1)), false, 6), 5, "#1f3f7a"); }
  if (ks > 0.5) p.stroke(crPts([[410, 842], [446, 810], [470, 852], [510, 816], [540, 848], [600, 826]], false, 6), 5, "#1f3f7a");
  txt(p, "Brasil", 200, 900, 28, "#4a4450", 700, "center", type); txt(p, "França", 520, 900, 28, "#4a4450", 700, "center", type);
};

/** a carnival mask with feathers and confetti (560 x 420); t moves the confetti */
export const fxCarnaval = (p, t = 0) => {
  const r = lgRng(5);
  for (let i = 0; i < 40; i++) { const x = r() * 560, y = (r() * 420 + t * 160 * (0.5 + r())) % 420, c = ["#e2455a", "#f4cf3a", "#3a8fd8", "#2fa35a", "#f08a3c", "#b05ad8"][i % 6]; p.poly([[x, y], [x + 10, y + 3], [x + 8, y + 12], [x - 2, y + 9]], c, 0); }
  for (const [a, c] of [[-0.5, "#2fa35a"], [-0.2, "#f4cf3a"], [0.1, "#e2455a"], [0.4, "#3a8fd8"]]) p.poly(crPts([[280, 180], [280 + 220 * Math.sin(a) - 20, 30], [280 + 220 * Math.sin(a) + 20, 30]], true, 6), c, 5);
  p.poly(crPts([[90, 200], [200, 160], [280, 196], [360, 160], [470, 200], [440, 270], [350, 300], [280, 260], [210, 300], [120, 270]], true, 10), "#8a3ac8", 7);
  for (const x of [200, 360]) { p.ell(x, 226, 42, 26, "#2b1d36", 4); }
  for (let i = 0; i < 9; i++) p.ell(110 + i * 42, 200 + 30 * Math.sin(i * 0.8), 6, 6, "#f4cf3a", 0);
  p.stroke(crPts([[470, 230], [520, 300], [500, 380]], false, 6), 6, "#f4cf3a");
};

/** dinner: a lobster on a plate with lemon (600 x 420) */
export const fxPrato = (p) => {
  p.ell(300, 230, 280, 170, "#f4f1ea", 7); p.ell(300, 230, 230, 132, "#ffffff", 4);
  p.ell(300, 230, 280, 170, null, 0);
  const g = p.g; g.save(); g.translate(300, 236); g.scale(0.62, 0.62); g.translate(-330, -220); fxLagosta(p, { cooked: true }); g.restore();
  p.ell(470, 300, 40, 26, "#f4e04a", 5); p.stroke([[440, 300], [500, 300]], 3, "#e0c030");
  for (const [x, y] of [[150, 300], [175, 318], [130, 322]]) p.ell(x, y, 14, 10, "#3f9a4a", 3);
};

/** a bubble (120 x 120) */
export const fxBolha = (p) => { p.ell(60, 60, 50, 50, "rgba(200,240,255,0.35)", 5); p.ell(42, 40, 12, 8, "rgba(255,255,255,0.9)", 0, 0, 360, -0.5); };

/** speech bubble with one big word (560 x 320); tail on the left or the right */
export const fxFala = (p, s = "ANDA!", col = "#d93b3b", right = false) => {
  const pts = right ? [[40, 40], [520, 30], [532, 230], [380, 236], [440, 300], [300, 240], [36, 226]] : [[40, 40], [520, 30], [532, 230], [260, 240], [120, 300], [180, 236], [36, 226]];
  p.poly(crPts(pts, true, 6), "#ffffff", 7);
  txt(p, s, 284, 140, s.length > 6 ? 96 : 120, col, 400, "center", head);
};
