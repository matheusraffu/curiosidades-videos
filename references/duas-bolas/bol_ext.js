
// ===================================================================================================================
// Extension for "A final das duas bolas" (Montevidéu, 1930; 05/12/2026): the two brown leather balls of 1930 (o.kind
// "AR": the smaller one with rectangular panels; "UY": the bigger T-panel one; o.tag writes a label under it), the
// "official version" book, the map of the River Plate (Buenos Aires -> Montevideo by boat), the split card (1º TEMPO /
// 2º TEMPO), an old newspaper, the referee's memoir, a sepia match photo with the ball circled, a steamship, the Belgian
// flag. Appended after emu_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut, rr, crPts, INK, head, serif, type).
// ===================================================================================================================
const blK = (x) => Math.max(0, Math.min(1, x));
const BL_PAPER = "#f3ead2", BL_RED = "#c8242c", BL_SKY = "#6fb4e6";

/** a 1930 leather ball on a 400 x 440 canvas (ball centred at 200,200, r 170); o.kind "AR" | "UY", o.tag label, o.s scale */
export const fxBola = (p, o = {}) => {
  const g = p.g, ar = o.kind !== "UY", R = 170 * (o.s ?? (ar ? 0.9 : 1.0)), cx = 200, cy = 200;
  const base = ar ? "#c8843e" : "#8a4e24", seam = ar ? "#7a4a1e" : "#4a2a12";
  p.ell(cx, cy, R, R, base, 9);
  g.save(); g.beginPath(); g.arc(cx, cy, R - 4, 0, Math.PI * 2); g.clip();
  if (ar) { // rectangular panels in three bands
    for (const dy of [-0.36, 0.36]) p.stroke([[cx - R, cy + dy * R], [cx + R, cy + dy * R]], 6, seam);
    for (const [y0, y1, xs] of [[-1, -0.36, [-0.3, 0.3]], [-0.36, 0.36, [-0.55, 0, 0.55]], [0.36, 1, [-0.3, 0.3]]]) for (const x of xs) p.stroke([[cx + x * R, cy + y0 * R], [cx + x * R, cy + y1 * R]], 6, seam);
  } else { // T-shaped panels
    for (const a of [0, 1, 2, 3]) { const an = (a * Math.PI) / 2 + 0.4, ux = Math.cos(an), uy = Math.sin(an);
      p.stroke([[cx + ux * 0.25 * R, cy + uy * 0.25 * R], [cx + ux * R, cy + uy * R]], 6, seam);
      p.stroke([[cx + ux * 0.62 * R - uy * 0.35 * R, cy + uy * 0.62 * R + ux * 0.35 * R], [cx + ux * 0.62 * R + uy * 0.35 * R, cy + uy * 0.62 * R - ux * 0.35 * R]], 6, seam); }
    p.ell(cx, cy, 0.25 * R, 0.25 * R, null, 6);
  }
  p.ell(cx - 0.35 * R, cy - 0.4 * R, 0.28 * R, 0.16 * R, "rgba(255,240,210,0.35)", 0, 0, 360, -30);
  g.restore();
  // the lacing
  p.poly(rr(cx - 0.12 * R, cy - 0.62 * R, cx + 0.12 * R, cy - 0.1 * R, 10), "#e9c890", 4);
  for (let i = 0; i < 5; i++) { const y = cy - 0.56 * R + i * 0.1 * R; p.stroke([[cx - 0.09 * R, y], [cx + 0.09 * R, y + 0.04 * R]], 4, "#5a3214"); }
  if (o.tag) { p.poly(rr(40, 384, 360, 436, 14), ar ? "#ffffff" : BL_SKY, 5); txt(p, o.tag, 200, 412, 34, ar ? "#2a5a8a" : "#ffffff", 900); }
};

/** the official version (720 x 960): a history book open on the 1930 final */
export const fxLivroOficial = (p, k = 1) => {
  p.poly([[20, 30], [700, 22], [706, 940], [14, 948]], "#1f3f6a", 8);
  p.poly([[44, 52], [676, 46], [680, 916], [40, 922]], BL_PAPER, 5);
  txt(p, "HISTÓRIA DAS COPAS", 360, 112, 44, "#4a4450", 800, "center", serif);
  p.stroke([[80, 150], [640, 150]], 4, INK);
  txt(p, "FINAL DE 1930", 360, 232, 84, INK, 400, "center", head);
  const L = [["1º tempo:", 0], ["bola argentina", 1], ["2º tempo:", 0], ["bola uruguaia", 1]];
  const shown = Math.round(L.length * blK(k));
  L.slice(0, shown).forEach(([s, kind], i) => txt(p, s, kind ? 120 : 90, 350 + i * 86, kind ? 60 : 46, kind ? "#1f3f7a" : "#6a6070", 700, "left", kind ? serif : type));
  if (k >= 1) { p.poly(rr(430, 740, 640, 860, 16), "#ffffff", 5); txt(p, "OFICIAL", 535, 802, 40, "#2f7a3a", 900); p.stroke([[452, 800], [470, 822], [500, 780]], 8, "#2f7a3a"); }
};

/** the River Plate (900 x 640): Buenos Aires on the left, Montevideo on the right, little boats crossing (k moves them) */
export const fxMapaRio = (p, k = 0) => {
  p.poly(rr(10, 10, 890, 630, 30), "#a8d8f0", 8);
  p.poly(crPts([[10, 10], [380, 10], [300, 170], [180, 300], [60, 520], [10, 630]], true, 6), "#9fd08a", 0);
  p.poly(crPts([[520, 10], [890, 10], [890, 400], [760, 330], [640, 220], [560, 120]], true, 6), "#9fd08a", 0);
  p.poly(rr(10, 10, 890, 630, 30), null, 8);
  p.dot(240, 290, 16, BL_RED); txt(p, "BUENOS AIRES", 230, 350, 40, INK, 900);
  p.dot(690, 250, 16, BL_RED); txt(p, "MONTEVIDÉU", 690, 200, 40, INK, 900);
  for (let i = 0; i < 9; i++) p.dot(260 + i * 48, 330 - i * 9 + 18 * Math.sin(i * 0.9), 6, "#2a3a5a");
  for (let i = 0; i < 3; i++) { const t = blK(k * 1.2 - i * 0.15), x = 300 + 340 * t, y = 330 - 70 * t + 40 * i;
    p.poly([[x - 40, y], [x + 40, y], [x + 28, y + 22], [x - 28, y + 22]], "#ffffff", 5); p.stroke([[x, y], [x, y - 40]], 5, INK); p.poly([[x + 2, y - 40], [x + 30, y - 16], [x + 2, y - 10]], "#f4cf3a", 4); }
  txt(p, "RIO DA PRATA", 450, 560, 46, "#2a5a8a", 900);
};

/** the split (900 x 520): 1º TEMPO with the Argentine ball | 2º TEMPO with the Uruguayan ball */
export const fxDivisao = (p) => {
  p.poly(rr(10, 10, 445, 510, 28), "#ffffff", 8); p.poly(rr(455, 10, 890, 510, 28), BL_SKY, 8);
  txt(p, "1º TEMPO", 227, 70, 56, INK, 400, "center", head); txt(p, "2º TEMPO", 672, 70, 56, "#ffffff", 400, "center", head);
  const g = p.g;
  g.save(); g.translate(97, 120); g.scale(0.66, 0.66); fxBola(p, { kind: "AR" }); g.restore();
  g.save(); g.translate(542, 120); g.scale(0.66, 0.66); fxBola(p, { kind: "UY" }); g.restore();
  txt(p, "ARGENTINA", 227, 470, 42, "#2a5a8a", 900); txt(p, "URUGUAI", 672, 470, 42, "#ffffff", 900);
};

/** an old newspaper (720 x 960); i picks the masthead */
export const fxJornal30 = (p, i = 0) => {
  p.poly([[16, 16], [704, 10], [710, 950], [10, 946]], "#efe3c4", 7);
  txt(p, ["EL DIARIO", "LA MAÑANA", "EL PAÍS"][i % 3], 360, 90, 76, INK, 400, "center", head);
  txt(p, "31 DE JULHO DE 1930", 360, 150, 30, "#5a5060", 700, "center", type);
  p.stroke([[40, 176], [680, 176]], 5, INK); p.stroke([[40, 186], [680, 186]], 2, INK);
  txt(p, ["URUGUAI", "CAMPEÃO", "4 × 2"][i % 3], 360, 270, 100, INK, 400, "center", head);
  txt(p, ["CAMPEÃO DO MUNDO!", "DO MUNDO!", "NA FINAL"][i % 3], 360, 360, 50, "#3a3040", 700, "center", serif);
  p.poly(rr(50, 410, 390, 690, 8), "#c9b994", 4);
  for (const [x, y] of [[120, 520], [210, 500], [300, 540]]) { p.ell(x, y, 22, 22, "#8a7a5a", 0); p.poly(rr(x - 26, y + 26, x + 26, y + 120, 12), "#8a7a5a", 0); }
  for (let r = 0; r < 9; r++) p.stroke([[420, 430 + r * 30], [670, 430 + r * 30]], 8, "#b9ab8a");
  for (let r = 0; r < 6; r++) p.stroke([[50, 730 + r * 32], [670, 730 + r * 32]], 8, "#b9ab8a");
};

/** the referee's memoir (720 x 960): his book and the line about the coin */
export const fxMemorias = (p, k = 1) => {
  p.poly([[20, 30], [700, 22], [706, 940], [14, 948]], "#5a2a1e", 8);
  p.poly([[44, 52], [676, 46], [680, 916], [40, 922]], BL_PAPER, 5);
  txt(p, "MEMÓRIAS DO JUIZ", 360, 112, 50, INK, 400, "center", head);
  p.stroke([[80, 150], [640, 150]], 4, INK);
  txt(p, "Capítulo: a final", 360, 214, 40, "#6a6070", 700, "center", serif);
  const L = ["\"A bola do jogo", "foi escolhida", "no cara ou coroa.\""];
  const shown = Math.round(L.length * blK(k));
  L.slice(0, shown).forEach((s, i) => txt(p, s, 360, 340 + i * 80, 58, "#1f3f7a", 700, "center", serif));
  if (k >= 1) p.poly(crPts([[80, 300], [640, 296], [648, 560], [84, 566]], true, 4), null, 0);
  for (let r = 0; r < 5; r++) p.stroke([[90, 640 + r * 46], [630, 640 + r * 46]], 7, "#d8cba8");
};

/** a sepia match photo (600 x 460): players and the ball, the ball circled in red; o.tag in the corner */
export const fxFoto30 = (p, o = {}) => {
  p.poly(rr(10, 10, 590, 450, 6), "#f4ecd8", 6);
  p.poly(rr(34, 34, 566, 380, 4), "#b9a27a", 0);
  p.poly([[34, 250], [566, 230], [566, 380], [34, 380]], "#9f8a62", 0);
  for (const [x, y, s] of [[120, 250, 1], [250, 236, 0.9], [420, 244, 1.05], [500, 230, 0.85]]) {
    p.ell(x, y - 70 * s, 16 * s, 16 * s, "#5a4a32", 0); p.poly(rr(x - 22 * s, y - 52 * s, x + 22 * s, y + 10 * s, 10), "#5a4a32", 0);
    p.stroke([[x - 10 * s, y + 8 * s], [x - 16 * s, y + 60 * s]], 9 * s, "#5a4a32"); p.stroke([[x + 10 * s, y + 8 * s], [x + 18 * s, y + 58 * s]], 9 * s, "#5a4a32"); }
  p.ell(330, 312, 20, 20, "#6a4a2a", 3);
  p.arc(330, 312, 46, 46, 0, 360, 7, BL_RED);
  p.poly(rr(34, 34, 566, 380, 4), null, 4);
  if (o.tag) txt(p, o.tag, 300, 420, 40, INK, 900);
};

/** a steamship (900 x 520) */
export const fxNavio = (p) => {
  p.poly([[60, 330], [840, 330], [780, 470], [130, 470]], "#2a2f3a", 8);
  p.poly([[60, 330], [840, 330], [828, 360], [72, 360]], BL_RED, 0);
  p.poly(rr(180, 230, 720, 330, 10), "#f4f1ea", 7);
  p.poly(rr(280, 160, 620, 230, 10), "#f4f1ea", 7);
  for (let i = 0; i < 8; i++) p.ell(220 + i * 64, 280, 14, 14, "#2a3a5a", 4);
  for (const x of [380, 520]) { p.poly(rr(x - 34, 60, x + 34, 160, 6), "#c8392f", 7); p.poly(rr(x - 34, 60, x + 34, 84, 4), INK, 0); }
  for (const [x, y, r] of [[400, 40, 24], [430, 18, 18], [540, 36, 22], [575, 12, 16]]) p.ell(x, y, r, r * 0.8, "#d8d4cc", 4);
  p.stroke(crPts([[20, 490], [220, 470], [450, 494], [680, 472], [880, 490]], false, 6), 10, "#4a8ac8");
};

/** the Belgian flag on a pole (480 x 340, same layout as the other waving flags) */
export const fxFlagBE = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const cols = ["#1e1e22", "#f4cf3a", "#d42a2a"];
  for (let i = 0; i < 3; i++) { const x0 = 44 + i * 129, x1 = x0 + 129, dy = (x) => 8 * Math.sin(w * 6 + x * 0.02);
    p.poly([[x0, 34 + dy(x0)], [x1, 34 + dy(x1)], [x1, 234 + dy(x1)], [x0, 234 + dy(x0)]], cols[i], 0); }
  p.poly([[44, 34 + 8 * Math.sin(w * 6 + 0.88)], [431, 34 + 8 * Math.sin(w * 6 + 8.62)], [431, 234 + 8 * Math.sin(w * 6 + 8.62)], [44, 234 + 8 * Math.sin(w * 6 + 0.88)]], null, 6);
};
